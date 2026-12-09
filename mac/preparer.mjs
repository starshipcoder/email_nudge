// Prépare les actions du jour à partir de la base Mixpanel du Mac (événements que RevenueCat y envoie)
// et des inscrits d'email_nudge. Rien ne part d'ici : la porte d'envoi relit RevenueCat avant chaque e-mail.
import { adressesArretees, cleAdresse, cleUtilisateur, rattraperArrets } from './envoi.mjs';
import { jourFin, rendre, rendreAvecTraduction } from './modeles.mjs';
import { aUtiliseEssai, ancienUtilisateur, departApresPremierDebit, resumer } from './dossier.mjs';
import { estLivreur, suiteDepart, suiteEssai, texteDepart, texteEssaiAnnule } from './brouillons.mjs';
import { langueDePersonne } from './langues.mjs';
import { AGE_J2, AVANT_FIN_ESSAI, ECHEANCE_J2, EXPERIENCE, aDejaDesClients, dansLExperience, groupeDe } from './premiers-clients.mjs';

const H = 3600 * 1000;
// Fin d'essai entre 26 h et 60 h d'ici : Apple peut prélever dans les 24 h avant la fin (bilan du 25/11), le rappel doit
// donc partir avant ; 34 h de fenêtre couvrent une passe par jour.
const FENETRE_J2 = [26 * H, 60 * H];
export const AVANT_PRELEVEMENT = 24 * H;
const FENETRE_RESILIATION = 7 * 24 * H;
// L'e-mail aux abonnés payés qui résilient se prépare 24 h après l'arrêt, pas avant (choix du fondateur, 23/11, Q-EW-63).
export const DELAI_RESILIATION = 24 * H;

// Les faits utiles, lus dans la base Mixpanel (lecture seule). `base` répond à all(sql, ...params).
export function lireFaits(base, depuisMs) {
  const evts = base.all(
    `SELECT p.nom, p.temps, e.proprietes FROM propres p JOIN evenements e ON e.id = p.id
     WHERE p.nom IN ('rc_trial_started_event','rc_trial_cancelled_event','rc_trial_converted_event','rc_expiration_event',
                     'rc_cancellation_event','rc_uncancellation_event','rc_renewal_event','rc_initial_purchase_event')
       AND p.a_exclure = '' AND p.temps >= ? ORDER BY p.temps`, Math.floor(depuisMs / 1000));
  return evts.map((e) => {
    const p = JSON.parse(e.proprietes);
    return { nom: e.nom, temps: e.temps * 1000, ids: [p.original_app_user_id, p.app_user_id, ...(p.aliases ?? [])].filter(Boolean).map(String),
      transaction: String(p.original_transaction_id ?? ''), fin: p.expiration_at ?? null, type: p.period_type ?? null,
      raison: p.cancel_reason ?? null, store: p.store ?? null };
  });
}

// Nombre de tournées démarrées par identifiant RevenueCat, par la table de liens du Mac.
export function tourneesPar(base, liens) {
  const parPersonne = new Map(base.all(`SELECT utilisateur, count(*) n FROM propres WHERE nom = 'Action-startRoute' AND a_exclure = '' AND utilisateur IS NOT NULL GROUP BY utilisateur`)
    .map((r) => [r.utilisateur, r.n]));
  // null : la personne n'est pas reliée à Mixpanel, on ne sait pas si elle a lancé des tournées.
  const connues = new Set(base.all(`SELECT DISTINCT utilisateur FROM propres WHERE utilisateur IS NOT NULL`).map((r) => r.utilisateur));
  return (rc) => {
    const p = liens.get(rc) ?? rc;
    if (!connues.has(p)) return null;
    return parPersonne.get(p) ?? 0;
  };
}

// EW-55 : les annulations vues dans l'heure. Le webhook RevenueCat de Firebase pose `churned_at` sur la fiche en temps
// réel ; la fiche ne dit pas sûrement si c'était un essai ou un abonnement (`plan` est souvent faux), donc RevenueCat est
// relu pour chaque fiche annulée depuis moins de 7 jours. Une carte refusée (billing issue) n'est pas un départ.
export async function faitsDesFiches(users, lireRevenueCat, maintenant) {
  const t = maintenant.getTime();
  const recents = users.filter((u) => u.revenuecat_id && u.churned_at && t - new Date(u.churned_at).getTime() <= FENETRE_RESILIATION);
  const faits = [];
  for (const u of recents) {
    let abonne;
    try { abonne = await lireRevenueCat(u.revenuecat_id); } catch { continue; }
    const subs = Object.values(abonne?.subscriber?.subscriptions ?? {})
      .filter((s) => s.unsubscribe_detected_at && !s.billing_issues_detected_at && !s.refunded_at && t - new Date(s.unsubscribe_detected_at).getTime() <= FENETRE_RESILIATION);
    for (const s of subs) {
      const essai = s.period_type === 'trial';
      const temps = new Date(s.unsubscribe_detected_at).getTime();
      faits.push({ nom: essai ? 'rc_trial_cancelled_event' : 'rc_cancellation_event', temps, ids: [String(u.revenuecat_id)],
        transaction: `fiche-${u.revenuecat_id}-${temps}`, fin: s.expires_date ?? null, type: essai ? 'TRIAL' : 'NORMAL', raison: 'UNSUBSCRIBE',
        store: s.store ? String(s.store).toUpperCase() : null, source: 'fiche' });
    }
  }
  return faits;
}

// Les annulations des 7 derniers jours d'une personne inconnue d'email_nudge : le fondateur en est prévenu par ntfy
// (BUG-EW-6, à la place de l'alerte du webhook), sans adresse ni nom.
export function annulationsSansInscrit(faits, inscrits, maintenant) {
  const connus = new Set(inscrits.map((u) => u.revenuecat_id).filter(Boolean));
  return faits.filter((f) => ['rc_cancellation_event', 'rc_trial_cancelled_event'].includes(f.nom) && maintenant.getTime() - f.temps <= FENETRE_RESILIATION)
    .filter((f) => !f.ids.some((i) => connus.has(i)))
    .map((f) => ({ id: `${f.nom}:${f.transaction || f.temps}`, essai: f.nom === 'rc_trial_cancelled_event' }));
}

export function candidats(faits, inscrits, maintenant) {
  const parRc = new Map();
  // Un compte de test (celui du fondateur, 24/11 : « c'est moi ») ne donne aucune action.
  for (const u of inscrits) if (u.revenuecat_id && !u.is_test_user) parRc.set(u.revenuecat_id, u);
  const inscritDe = (f) => f.ids.map((i) => parRc.get(i)).find(Boolean);
  const apres = (f, noms) => faits.some((g) => g.transaction === f.transaction && g.temps > f.temps && noms.includes(g.nom));
  const t = maintenant.getTime();
  // Un essai annulé puis repris sera prélevé : il garde son rappel (carte des e-mails, 25/11). Seule compte la dernière annulation.
  const annuleSansReprise = (f) => {
    const annulations = faits.filter((g) => g.transaction === f.transaction && g.temps > f.temps && g.nom === 'rc_trial_cancelled_event');
    if (!annulations.length) return false;
    const derniere = Math.max(...annulations.map((g) => g.temps));
    return !faits.some((g) => g.transaction === f.transaction && g.temps > derniere && g.nom === 'rc_uncancellation_event');
  };
  const essais = faits.filter((f) => f.nom === 'rc_trial_started_event' && f.fin)
    .filter((f) => { const reste = new Date(f.fin).getTime() - t; return reste >= FENETRE_J2[0] && reste <= FENETRE_J2[1]; })
    .filter((f) => !apres(f, ['rc_trial_converted_event', 'rc_expiration_event']) && !annuleSansReprise(f))
    .map((f) => ({ type: 'essai_j2', fait: f, user: inscritDe(f) })).filter((c) => c.user);
  // Seul un arrêt par la personne : pas un remboursement (CUSTOMER_SUPPORT), une décision du développeur ou un défaut de carte.
  // Il se prépare 24 h après l'arrêt, et jusqu'à 7 jours.
  const resiliations = faits.filter((f) => f.nom === 'rc_cancellation_event' && f.type === 'NORMAL' && f.raison === 'UNSUBSCRIBE')
    .filter((f) => t - f.temps >= DELAI_RESILIATION && t - f.temps <= FENETRE_RESILIATION)
    .filter((f) => !apres(f, ['rc_uncancellation_event', 'rc_renewal_event']))
    .map((f) => ({ type: 'resiliation', fait: f, user: inscritDe(f) })).filter((c) => c.user);
  // L'annulation d'un essai (EW-52) : sauf si la personne a payé ou repris ensuite, quel que soit l'abonnement.
  const paieEnsuite = (f) => faits.some((g) => g.temps > f.temps && g.ids.some((i) => f.ids.includes(i))
    && ['rc_initial_purchase_event', 'rc_trial_converted_event', 'rc_uncancellation_event', 'rc_renewal_event'].includes(g.nom));
  // Pas une carte refusée, un remboursement ou une décision du développeur : « vous avez annulé » y serait faux (bilan du 25/11).
  const subi = (f) => ['BILLING_ERROR', 'CUSTOMER_SUPPORT', 'DEVELOPER_INITIATED'].includes(f.raison);
  const essaisAnnules = faits.filter((f) => f.nom === 'rc_trial_cancelled_event' && !subi(f) && t - f.temps <= FENETRE_RESILIATION && !paieEnsuite(f))
    .map((f) => ({ type: 'essai_annule', fait: f, user: inscritDe(f) })).filter((c) => c.user);
  return [...essais, ...resiliations, ...essaisAnnules];
}

// L'e-mail de bienvenue (INT-EW-9) : chaque inscrit qui a donné une adresse, dans les 72 h après son inscription. La
// fenêtre courte évite qu'ouvrir le réglage prépare un e-mail pour tous les anciens inscrits.
export const FENETRE_BIENVENUE = 72 * H;
const ADRESSE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export function bienvenues(inscrits, maintenant) {
  const t = maintenant.getTime();
  // Un compte de test (le fondateur) ne donne aucune action, comme dans `candidats`.
  return inscrits.filter((u) => ADRESSE.test(String(u.id)) && u.created_at && !u.is_test_user)
    .filter((u) => { const age = t - new Date(u.created_at).getTime(); return age >= 0 && age <= FENETRE_BIENVENUE; });
}

// EW-91 : le livreur (métier de l'onboarding) reçoit `bienvenue_livreur` ; un autre métier, inconnu ou absent, `bienvenue`.
export function actionBienvenue(u, { signature, maintenant, pays = null, choix = null, dossier = null }) {
  const l = langueDePersonne({ locale: u.locale, pays, choix });
  const modele = estLivreur(dossier, u) ? 'bienvenue_livreur' : 'bienvenue';
  const { sujet, corps, traduction_fr } = rendreAvecTraduction(modele, l.langue, () => ({ signature }));
  return { id: `bienvenue__${cleUtilisateur(u.id)}`, type: 'bienvenue', modele, user_id: u.id, statut: 'prete', sujet, corps, langue: l.langue,
    langue_source: l.source, ...(l.pays ? { pays: l.pays } : {}), ...(traduction_fr ? { traduction_fr } : {}),
    echeance: new Date(new Date(u.created_at).getTime() + FENETRE_BIENVENUE), cree_le: maintenant };
}

// BUG-EW-18 (07/12) : une bienvenue après un autre e-mail, ou après l'annulation de son essai, contredit ce qui est déjà
// parti et revient dans « Aujourd'hui » comme un doublon. Déjà contacté : une action envoyée (hors bienvenue) ou un
// dernier envoi noté sur sa fiche (un envoi à blanc ne compte pas). Parti : un arrêt sur la fiche Firebase (`churned_at`,
// essai annulé ou abonnement arrêté), ou un e-mail d'essai annulé ou de résiliation déjà préparé pour lui.
export function raisonSansBienvenue(u, { fiche = {}, actions = [] }) {
  const cle = cleUtilisateur(u.id);
  const siens = actions.filter((a) => a.user_id && cleUtilisateur(a.user_id) === cle && a.type !== 'bienvenue');
  if (fiche.dernier_envoi_le || siens.some((a) => a.statut === 'envoyee')) return 'déjà contacté';
  if (u.churned_at || siens.some((a) => ['essai_annule', 'resiliation'].includes(a.type))) return 'parti';
  return null;
}

// EW-72 : l'e-mail des premiers clients. Les nouveaux (adresse donnée, ni test) inscrits depuis moins de 4 jours : ceux
// qui reçoivent un groupe, et parmi eux, à partir de J2, ceux à qui l'e-mail est préparé.
export function nouveauxPremiersClients(inscrits, maintenant) {
  const t = maintenant.getTime();
  return inscrits.filter((u) => ADRESSE.test(String(u.id)) && u.created_at && !u.is_test_user)
    .filter((u) => { const age = t - new Date(u.created_at).getTime(); return age >= 0 && age <= ECHEANCE_J2; });
}

// L'échéance : J4, ou plus tôt si l'essai finit : il doit partir 60 + 72 h avant la fin, pour que le rappel de fin
// d'essai (qui part dès 60 h avant et ne retient pas l'écart de 72 h) ne tombe jamais dans ses 72 h.
export function echeancePremiersClients(u) {
  const j4 = new Date(u.created_at).getTime() + ECHEANCE_J2;
  const fin = u.trial_end_date ? new Date(u.trial_end_date).getTime() : NaN;
  return new Date(Number.isFinite(fin) ? Math.min(j4, fin - AVANT_FIN_ESSAI) : j4);
}

// Pourquoi l'e-mail des premiers clients n'est pas préparé (ou expire) pour cette personne ; null s'il l'est.
// clients : aDejaDesClients (true, false, ou null quand on ne sait pas).
export function raisonSansPremiersClients(u, { fiche = {}, actions = [], clients, maintenant }) {
  const cle = cleUtilisateur(u.id);
  if (groupeDe(cle) !== 'email') return 'groupe sans e-mail';
  if (fiche.desinscrit || fiche.adresse_invalide) return 'ne reçoit plus';
  if (clients === true) return 'a déjà ajouté un client';
  if (clients !== false) return 'ajout de clients illisible';
  const siens = actions.filter((a) => a.user_id && cleUtilisateur(a.user_id) === cle);
  if (u.churned_at || siens.some((a) => ['essai_annule', 'resiliation'].includes(a.type))) return 'parti';
  // Le rappel de fin d'essai est déjà là : l'e-mail des premiers clients lui laisse la place.
  if (siens.some((a) => a.type === 'essai_j2' && ['prete', 'reportee', 'envoyee'].includes(a.statut))) return 'rappel de fin d\'essai proche';
  if (echeancePremiersClients(u) <= maintenant) return 'rappel de fin d\'essai proche';
  return null;
}

export function actionPremiersClients(u, { signature, maintenant, pays = null, choix = null }) {
  const l = langueDePersonne({ locale: u.locale, pays, choix });
  const { sujet, corps, traduction_fr } = rendreAvecTraduction('premiers_clients', l.langue, () => ({ signature }));
  return { id: `premiers_clients__${cleUtilisateur(u.id)}`, type: 'premiers_clients', user_id: u.id, statut: 'prete', sujet, corps, langue: l.langue,
    langue_source: l.source, ...(l.pays ? { pays: l.pays } : {}), ...(traduction_fr ? { traduction_fr } : {}), groupe: 'email',
    echeance: echeancePremiersClients(u), cree_le: maintenant };
}

// Q-EW-69 (fondateur, 23/11, redit le 06/12) : parti juste après son 1er débit sans avoir utilisé l'app pendant l'essai,
// il a oublié l'essai, on ne lui écrit rien ; s'il l'a utilisée, le même e-mail que les autres, sans phrase sur le
// remboursement. Un doute (usage illisible, débit pas encore dans la base) devient un point à vérifier avant l'envoi.
const INCONNU_ESSAI = "partie juste après son 1er débit, et on ne sait pas si elle a utilisé l'app pendant l'essai (données Mixpanel absentes ou en retard) : si elle ne l'a pas utilisée, ne rien envoyer";
const DEBIT_INCONNU = "son débit n'est pas encore dans la base Mixpanel : si elle est partie dans les 48 h de son 1er débit sans avoir utilisé l'app pendant l'essai, ne rien envoyer";
const ESSAI_OUBLIE = "partie juste après son 1er débit sans avoir utilisé l'app pendant l'essai : pas d'e-mail (Q-EW-69)";
// L'usage ne se lit pas : personne non reliée à Mixpanel, ou base de plus d'un jour et demi.
const usageIllisible = (dossier) => dossier.lie === false || Boolean(dossier.a_jour?.en_retard);
function premierDebitDe(dossier, tempsArret) {
  if (!dossier) return { sansEnvoi: false, aVerifier: null };
  if (departApresPremierDebit(dossier.abonnement, tempsArret)) {
    if (usageIllisible(dossier)) return { sansEnvoi: false, aVerifier: INCONNU_ESSAI };
    return { sansEnvoi: !aUtiliseEssai(dossier.essai), aVerifier: null };
  }
  // La base Mixpanel s'arrête à la veille, l'arrêt vu par la fiche arrive dans l'heure : un débit du jour n'y est pas
  // encore. Sans aucun débit dans la base, on ne sait pas si c'était le premier.
  return { sansEnvoi: false, aVerifier: dossier.abonnement?.premier_paiement_t ? null : DEBIT_INCONNU };
}

export function actionDe(c, { tournees, signature, maintenant, dossierPour = null, choixLangue = () => null }) {
  const cle = cleUtilisateur(c.user.id);
  // Le dossier de la personne, s'il se lit : son pays (pour la langue), son usage et sa réponse au questionnaire.
  const dossier = dossierPour?.(c.user.revenuecat_id, c.user) ?? null;
  const l = langueDePersonne({ locale: c.user.locale, pays: dossier?.pays, choix: choixLangue(cle) });
  const langue = l.langue;
  const source = { langue_source: l.source, ...(l.pays ? { pays: l.pays } : {}) };
  if (c.type === 'essai_j2') {
    // Le texte est le même pour tous ; la variante garde seulement l'usage, pour lire la mesure (§ 5 de la spec).
    const n = tournees(c.user.revenuecat_id) ?? 0;
    const { sujet, corps, traduction_fr } = rendreAvecTraduction('essai_j2', langue, (lg) => ({ jour_fin: jourFin(c.fait.fin, lg, dossier?.pays), signature }));
    // `fin` et `fuseau_pays` gardent les variables du texte : la passe le refait si le modèle change (EW-95).
    return { id: `essai_j2__${cle}__${c.fait.transaction}`, type: 'essai_j2', variante: n > 0 ? 'usage' : 'peu_usage', user_id: c.user.id,
      statut: 'prete', sujet, corps, langue, ...source, ...(traduction_fr ? { traduction_fr } : {}), fin: c.fait.fin, fuseau_pays: dossier?.pays ?? null,
      echeance: new Date(new Date(c.fait.fin).getTime() - AVANT_PRELEVEMENT), cree_le: maintenant };
  }
  if (c.type === 'essai_annule') {
    // Une suite par réponse au questionnaire, sinon une ligne pour tous (fondateur, 26/11). Le texte ne cite que sa
    // raison, jamais son usage : rien à vérifier. Le résumé de son dossier reste joint, pour le fondateur.
    // La suite choisie est gardée sur l'action (`aucune` : la ligne pour tous) : la passe refait le texte si le modèle change (EW-95).
    const suite = suiteEssai(dossier, c.fait.store);
    const { sujet, corps, traduction_fr } = texteEssaiAnnule(suite, langue, signature);
    return { id: `essai_annule__${cle}__${c.fait.transaction}`, type: 'essai_annule', user_id: c.user.id, statut: 'prete', sujet, corps, langue, ...source, store: c.fait.store ?? null,
      suite: suite ?? 'aucune',
      ...(traduction_fr ? { traduction_fr } : {}),
      ...(dossier ? { variante: 'dossier', resume: resumer(dossier, maintenant) } : {}),
      echeance: new Date(c.fait.temps + FENETRE_RESILIATION), cree_le: maintenant };
  }
  const id = `resiliation__${cle}__${c.fait.transaction}`;
  const echeance = new Date(c.fait.temps + FENETRE_RESILIATION);
  const { sansEnvoi, aVerifier } = premierDebitDe(dossier, c.fait.temps);
  // La décision « rien » est gardée : une action close, jamais montrée ni envoyée, que la passe suivante ne rejuge pas.
  if (sansEnvoi) return { id, type: 'resiliation', user_id: c.user.id, statut: 'sans_envoi', raison: ESSAI_OUBLIE, echeance, cree_le: maintenant };
  // La suite de sa réponse au questionnaire, sinon une ligne (fondateur, 26/11) : le texte ne cite ni son usage ni ce
  // qu'on voit de notre côté. Le résumé de son dossier reste joint, pour le fondateur.
  // Jamais d.offre (EW-105) : suiteDepart remplace la suite Boxy par la version gratuite.
  const suite = suiteDepart(dossier, c.fait.store);
  const { sujet, corps, traduction_fr } = texteDepart(suite, langue, signature);
  // Une seule résiliation par personne (Q-EW-63) : preparer ne la crée pas si la personne en a déjà une.
  return { id, type: 'resiliation', user_id: c.user.id, statut: 'prete', sujet, corps, langue, ...source, store: c.fait.store ?? null,
    suite: suite ?? 'aucune', ...(traduction_fr ? { traduction_fr } : {}), ...(aVerifier ? { a_verifier: aVerifier } : {}),
    ...(dossier ? { variante: 'dossier', resume: resumer(dossier, maintenant) } : {}),
    echeance, cree_le: maintenant };
}

// Une passe : crée les actions qui n'existent pas encore (le même identifiant ne se crée jamais deux fois),
// et passe en « expirée » celles dont l'échéance est passée.
// clientsEntre(rc, depuisMs, jusquaMs) : a-t-il ajouté un client (premiers-clients.mjs, lecteurClients) ; sans lui,
// l'e-mail des premiers clients ne se prépare pas (on ne sait pas qui n'a aucun client).
export async function preparer({ db, faits, tournees, maintenant = new Date(), dossierPour = null, clientsEntre = null }) {
  const reglages = (await db.lire('crm_reglages', 'general')) ?? {};
  if (!reglages.signature) return { creees: 0, expirees: 0, raison: 'signature à régler' };
  // Les champs du questionnaire : la réponse envoyée par l'app passe avant Mixpanel dans le dossier (INT-EW-79).
  const inscrits = await db.lister('users', ['revenuecat_id', 'locale', 'role', 'is_test_user', 'created_at', 'churn_survey_reason', 'churn_survey_text', 'churn_survey_answered_at', 'churned_at',
    'contacts_total', 'trial_end_date']);
  // Une fiche désinscrite ailleurs (plainte, « STOP » du relais Gmail) : son adresse est gardée arrêtée à chaque passe.
  await rattraperArrets(db, maintenant);
  const fiches = new Map((await db.lister('crm_fiches')).map((f) => [f.id, f]));
  const choixLangue = (cle) => fiches.get(cle)?.langue ?? null;
  let creees = 0; let erreurs = 0; let sansEcrire = 0; let anciens = 0; let dejaContactes = 0; let sansEmail = 0;
  const existantes = new Map((await db.lister('crm_actions')).map((a) => [a.id, a]));
  const arretees = await adressesArretees(db, fiches.values());
  for (const c of candidats(faits, inscrits, maintenant)) {
    // Désinscrit, ou adresse arrêtée (EW-64) : rien n'est préparé pour lui.
    if (fiches.get(cleUtilisateur(c.user.id))?.desinscrit || arretees.has(cleAdresse(c.user.id))) continue;
    // Une seule résiliation par personne, quel que soit le départ (Q-EW-63, 23/11) : une personne qui revient puis
    // repart n'a pas de second e-mail. L'ancien nom (avant le 22/11, sans user_id) compte aussi.
    if (c.type === 'resiliation' && (existantes.has(`resiliation__${cleUtilisateur(c.user.id)}`)
      || [...existantes.values()].some((a) => a.type === 'resiliation' && a.user_id === c.user.id))) continue;
    // Un même départ vu par la fiche Firebase puis par la base Mixpanel (EW-55) : une action de ce type pour cette
    // personne dans les 7 jours suffit.
    if (['resiliation', 'essai_annule'].includes(c.type) && [...existantes.values()].some((a) => a.type === c.type && a.user_id === c.user.id
      && Math.abs(new Date(a.cree_le).getTime() - c.fait.temps) <= FENETRE_RESILIATION)) continue;
    const { id, ...champs } = actionDe(c, { tournees, signature: reglages.signature, maintenant, dossierPour, choixLangue });
    try {
      await db.creer('crm_actions', id, champs); existantes.set(id, { id, ...champs });
      if (champs.statut === 'sans_envoi') sansEcrire += 1; else creees += 1;
    } catch (erreur) {
      if (!/existe déjà/.test(String(erreur?.message))) erreurs += 1;
    }
  }
  // La bienvenue se prépare toujours, une par personne ; tant qu'elle est en essai (INT-EW-94, par défaut), elle ne part
  // qu'à l'adresse de test du fondateur.
  {
    for (const u of bienvenues(inscrits, maintenant)) {
      const fiche = fiches.get(cleUtilisateur(u.id)) ?? {};
      // Un désinscrit ou une adresse en rebond : pas d'action (la porte l'aurait bloquée, mais elle s'affichait et sonnait).
      if (existantes.has(`bienvenue__${cleUtilisateur(u.id)}`) || fiche.desinscrit || fiche.adresse_invalide || arretees.has(cleAdresse(u.id))) continue;
      // EW-72 : une fois la mesure commencée, le groupe sans e-mail ne reçoit pas de bienvenue.
      if (dansLExperience(reglages, u.created_at) && groupeDe(cleUtilisateur(u.id)) === 'sans_email') { sansEmail += 1; continue; }
      // Déjà contacté ou parti : pas de bienvenue (BUG-EW-18).
      if (raisonSansBienvenue(u, { fiche, actions: [...existantes.values()] })) { dejaContactes += 1; continue; }
      // Un dossier illisible ne casse pas la passe (expiration comprise), comme `dossierSur` dans contacter.mjs.
      let dossier = null;
      if (u.revenuecat_id) { try { dossier = dossierPour?.(u.revenuecat_id, u) ?? null; } catch { dossier = null; } }
      // Un ancien utilisateur qui a recréé un compte n'est pas un nouveau venu : pas de bienvenue (BUG-EW-15).
      if (ancienUtilisateur(dossier, u)) { anciens += 1; continue; }
      const { id, ...champs } = actionBienvenue(u, { signature: reglages.signature, maintenant, pays: dossier?.pays ?? null, dossier, choix: choixLangue(cleUtilisateur(u.id)) });
      try { await db.creer('crm_actions', id, champs); existantes.set(id, { id, ...champs }); creees += 1; } catch (erreur) {
        if (!/existe déjà/.test(String(erreur?.message))) erreurs += 1;
      }
    }
  }
  // EW-72 : chaque nouveau reçoit son groupe, gardé une fois pour toutes ; à J2, l'e-mail des premiers clients est préparé
  // pour le groupe e-mail, s'il n'a encore ajouté aucun client.
  const sesClients = (u) => aDejaDesClients(u, clientsEntre, maintenant);
  let premiersClients = 0; let premiersIllisibles = 0;
  for (const u of nouveauxPremiersClients(inscrits, maintenant)) {
    const cle = cleUtilisateur(u.id);
    let dossier = null;
    if (u.revenuecat_id) { try { dossier = dossierPour?.(u.revenuecat_id, u) ?? null; } catch { dossier = null; } }
    // Un ancien utilisateur qui a recréé un compte n'est pas un nouveau : ni groupe, ni e-mail.
    if (ancienUtilisateur(dossier, u)) continue;
    const groupe = groupeDe(cle);
    try { await db.creer('crm_groupes', cle, { experience: EXPERIENCE, groupe, inscrit_le: new Date(u.created_at), rc: u.revenuecat_id ?? null, cree_le: maintenant }); }
    catch (erreur) { if (!/existe déjà/.test(String(erreur?.message))) erreurs += 1; }
    const id = `premiers_clients__${cle}`;
    if (groupe !== 'email' || existantes.has(id) || arretees.has(cleAdresse(u.id))) continue;
    if (maintenant.getTime() - new Date(u.created_at).getTime() < AGE_J2) continue;
    const clients = sesClients(u);
    const raison = raisonSansPremiersClients(u, { fiche: fiches.get(cle) ?? {}, actions: [...existantes.values()], clients, maintenant });
    if (raison) { if (raison === 'ajout de clients illisible') premiersIllisibles += 1; continue; }
    const { id: _id, ...champs } = actionPremiersClients(u, { signature: reglages.signature, maintenant, pays: dossier?.pays ?? null, choix: choixLangue(cle) });
    try { await db.creer('crm_actions', id, champs); existantes.set(id, { id, ...champs }); creees += 1; premiersClients += 1; } catch (erreur) {
      if (!/existe déjà/.test(String(erreur?.message))) erreurs += 1;
    }
  }
  let expirees = 0;
  const actions = await db.lister('crm_actions');
  const parCle = new Map(inscrits.map((u) => [cleUtilisateur(u.id), u]));
  for (const a of actions) {
    if (!['prete', 'reportee'].includes(a.statut)) continue;
    if (a.echeance && new Date(a.echeance) < maintenant) {
      await db.ecrire('crm_actions', a.id, { statut: 'expiree', maj_le: maintenant });
      expirees += 1;
      continue;
    }
    // L'e-mail des premiers clients expire si la personne a ajouté un client ou est partie depuis (EW-72). Un ajout
    // illisible ne le fait pas expirer : il a été préparé sur une lecture sûre.
    if (a.type === 'premiers_clients' && a.user_id) {
      const cle = cleUtilisateur(a.user_id);
      const u = parCle.get(cle) ?? { id: a.user_id };
      const clients = sesClients(u);
      let raison = raisonSansPremiersClients({ ...u, created_at: u.created_at ?? a.cree_le }, { fiche: fiches.get(cle) ?? {}, actions: actions.filter((x) => x.id !== a.id), clients: clients ?? false, maintenant });
      // Comme la bienvenue (09/12) : le relevé de nuit a pu relier la personne à un historique ancien depuis la préparation.
      if (!raison && u.revenuecat_id) {
        let dossier = null;
        try { dossier = dossierPour?.(u.revenuecat_id, u) ?? null; } catch { dossier = null; }
        if (ancienUtilisateur(dossier, u)) raison = 'ancien utilisateur';
      }
      if (raison && raison !== 'groupe sans e-mail') {
        await db.ecrire('crm_actions', a.id, { statut: 'expiree', raison: `pas d'e-mail des premiers clients : ${raison}`, maj_le: maintenant });
        expirees += 1;
      }
      continue;
    }
    // Une bienvenue déjà prête expire si la personne a été contactée ou est partie depuis (BUG-EW-18), ou si le relevé
    // de nuit l'a reliée depuis à un historique ancien (09/12 : préparée à 23 h 41, reliée à 0 h 53).
    if (a.type === 'bienvenue' && a.user_id) {
      const cle = cleUtilisateur(a.user_id);
      const u = parCle.get(cle) ?? { id: a.user_id };
      let raison = raisonSansBienvenue(u, { fiche: fiches.get(cle) ?? {}, actions });
      if (!raison && u.revenuecat_id) {
        let dossier = null;
        try { dossier = dossierPour?.(u.revenuecat_id, u) ?? null; } catch { dossier = null; }
        if (ancienUtilisateur(dossier, u)) raison = 'ancien utilisateur';
      }
      if (raison) {
        await db.ecrire('crm_actions', a.id, { statut: 'expiree', raison: `pas de bienvenue : ${raison}`, maj_le: maintenant });
        expirees += 1;
      }
    }
  }
  return { creees, expirees, ...(dejaContactes ? { bienvenues_evitees: dejaContactes } : {}),
    ...(premiersClients ? { premiers_clients: premiersClients } : {}), ...(premiersIllisibles ? { premiers_clients_illisibles: premiersIllisibles } : {}),
    ...(sansEmail ? { groupe_sans_email: sansEmail } : {}), ...(erreurs ? { erreurs } : {}), ...(sansEcrire ? { essai_oublie: sansEcrire } : {}), ...(anciens ? { anciens } : {}), sans_inscrit: annulationsSansInscrit(faits, inscrits, maintenant) };
}
