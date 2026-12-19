// Prépare les actions du jour à partir de la base Mixpanel du Mac (événements que RevenueCat y envoie)
// et des inscrits d'email_nudge. Rien ne part d'ici : la porte d'envoi relit RevenueCat avant chaque e-mail.
// Qui reçoit quoi se décide par la règle unique (regle.mjs, `peutRecevoir`) ; délais et échéances : la table des sortes.
import { adressesArretees, cleUtilisateur, rattraperArrets } from './envoi.mjs';
import { estLivreur, suiteDepart, suiteEssai } from './modeles.mjs';
import { aUtiliseEssai, departApresPremierDebit, resumer } from './dossier.mjs';
import { langueDePersonne } from './langues.mjs';
import { AGE_J2, AVANT_FIN_ESSAI, BIENVENUE_POUR_TOUS, ECHEANCE_J2, EXPERIENCE, aDejaDesClients, ecarteeDeLaBienvenue, groupeDe } from './premiers-clients.mjs';
import { issue, lecteurs, peutRecevoir, personne } from './regle.mjs';
import { SORTES } from './sortes.mjs';

// Fin d'essai entre 26 h et 60 h d'ici : Apple peut prélever dans les 24 h avant la fin (bilan du 25/11), le rappel doit
// donc partir avant ; 34 h de fenêtre couvrent une passe par jour.
const FENETRE_J2 = SORTES.essai_j2.fenetre;
export const AVANT_PRELEVEMENT = -SORTES.essai_j2.echeance;
const FENETRE_RESILIATION = SORTES.resiliation.echeance;
// L'e-mail aux abonnés payés qui résilient se prépare 24 h après l'arrêt, pas avant (choix du fondateur, 23/11, Q-EW-63).
export const DELAI_RESILIATION = SORTES.resiliation.delai;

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
  for (const u of inscrits) if (u.revenuecat_id) parRc.set(u.revenuecat_id, u);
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
export const FENETRE_BIENVENUE = SORTES.bienvenue.echeance;
const ADRESSE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export function bienvenues(inscrits, maintenant) {
  const t = maintenant.getTime();
  return inscrits.filter((u) => ADRESSE.test(String(u.id)) && u.created_at)
    .filter((u) => { const age = t - new Date(u.created_at).getTime(); return age >= 0 && age <= FENETRE_BIENVENUE; });
}

// EW-91 : le livreur (métier de l'onboarding) reçoit `bienvenue_livreur` ; un autre métier, inconnu ou absent, `bienvenue`.
export function actionBienvenue(u, { maintenant, pays = null, choix = null, dossier = null }) {
  const l = langueDePersonne({ locale: u.locale, pays, choix });
  const modele = estLivreur(dossier, u) ? 'bienvenue_livreur' : 'bienvenue';
  return { id: `bienvenue__${cleUtilisateur(u.id)}`, type: 'bienvenue', modele, user_id: u.id, statut: 'prete', langue: l.langue,
    langue_source: l.source, ...(l.pays ? { pays: l.pays } : {}),
    echeance: new Date(new Date(u.created_at).getTime() + FENETRE_BIENVENUE), cree_le: maintenant };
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

export function actionPremiersClients(u, { maintenant, pays = null, choix = null }) {
  const l = langueDePersonne({ locale: u.locale, pays, choix });
  return { id: `premiers_clients__${cleUtilisateur(u.id)}`, type: 'premiers_clients', user_id: u.id, statut: 'prete', langue: l.langue,
    langue_source: l.source, ...(l.pays ? { pays: l.pays } : {}), groupe: 'email', echeance: echeancePremiersClients(u), cree_le: maintenant };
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

// L'action garde ses variables (langue, fin d'essai, suite de sa réponse), jamais son texte : il se rend depuis le modèle
// à l'affichage et à l'envoi (modeles.mjs, `texteDe`).
export function actionDe(c, { tournees, maintenant, dossierPour = null, choixLangue = () => null }) {
  const cle = cleUtilisateur(c.user.id);
  // Le dossier de la personne, s'il se lit : son pays (pour la langue), son usage et sa réponse au questionnaire.
  const dossier = dossierPour?.(c.user.revenuecat_id, c.user) ?? null;
  const l = langueDePersonne({ locale: c.user.locale, pays: dossier?.pays, choix: choixLangue(cle) });
  const langue = l.langue;
  const source = { langue_source: l.source, ...(l.pays ? { pays: l.pays } : {}) };
  if (c.type === 'essai_j2') {
    // Le texte est le même pour tous ; la variante garde seulement l'usage, pour lire la mesure (§ 5 de la spec).
    const n = tournees(c.user.revenuecat_id) ?? 0;
    return { id: `essai_j2__${cle}__${c.fait.transaction}`, type: 'essai_j2', variante: n > 0 ? 'usage' : 'peu_usage', user_id: c.user.id,
      statut: 'prete', langue, ...source, fin: c.fait.fin, fuseau_pays: dossier?.pays ?? null,
      echeance: new Date(new Date(c.fait.fin).getTime() - AVANT_PRELEVEMENT), cree_le: maintenant };
  }
  // Une suite par réponse au questionnaire, sinon une ligne pour tous (fondateur, 26/11), gardée sur l'action (`aucune` :
  // la ligne pour tous). Le texte ne cite ni son usage ni ce qu'on voit de notre côté ; le résumé de son dossier reste
  // joint, pour le fondateur.
  // Jamais d'offre à qui résilie (EW-105) : suiteDepart remplace la suite Boxy par la version gratuite ; l'essai annulé la garde.
  const suite = (c.type === 'resiliation' ? suiteDepart : suiteEssai)(dossier, c.fait.store) ?? 'aucune';
  const resume = dossier ? { variante: 'dossier', resume: resumer(dossier, maintenant) } : {};
  const echeance = new Date(c.fait.temps + FENETRE_RESILIATION);
  if (c.type === 'essai_annule') {
    return { id: `essai_annule__${cle}__${c.fait.transaction}`, type: 'essai_annule', user_id: c.user.id, statut: 'prete', langue, ...source,
      store: c.fait.store ?? null, suite, ...resume, echeance, cree_le: maintenant };
  }
  const id = `resiliation__${cle}__${c.fait.transaction}`;
  const { sansEnvoi, aVerifier } = premierDebitDe(dossier, c.fait.temps);
  // La décision « rien » est gardée : une action close, jamais montrée ni envoyée, que la passe suivante ne rejuge pas.
  if (sansEnvoi) return { id, type: 'resiliation', user_id: c.user.id, statut: 'sans_envoi', raison: ESSAI_OUBLIE, echeance, cree_le: maintenant };
  return { id, type: 'resiliation', user_id: c.user.id, statut: 'prete', langue, ...source, store: c.fait.store ?? null,
    suite, ...(aVerifier ? { a_verifier: aVerifier } : {}), ...resume, echeance, cree_le: maintenant };
}

// Une passe : crée les actions qui n'existent pas encore (le même identifiant ne se crée jamais deux fois), puis rejuge
// chaque e-mail prêt ou reporté avec la règle unique (regle.mjs) : celui qui ne la passe plus sort d'« Aujourd'hui » avec
// sa raison ; celui dont l'échéance est passée expire.
// clientsEntre(rc, depuisMs, jusquaMs) : a-t-il ajouté un client (premiers-clients.mjs, lecteurClients) ; sans lui,
// l'e-mail des premiers clients ne se prépare pas (on ne sait pas qui n'a aucun client). lireRevenueCat(rc) : « ancien »
// s'y lit dès l'inscription ; sans lui, ou s'il échoue, Mixpanel en secours.
export async function preparer({ db, faits, tournees, maintenant = new Date(), dossierPour = null, clientsEntre = null, lireRevenueCat = null }) {
  const reglages = (await db.lire('crm_reglages', 'general')) ?? {};
  if (!reglages.signature) return { creees: 0, expirees: 0, raison: 'signature à régler' };
  // Les champs du questionnaire : la réponse envoyée par l'app passe avant Mixpanel dans le dossier (INT-EW-79).
  const inscrits = await db.lister('users', ['revenuecat_id', 'locale', 'role', 'is_test_user', 'created_at', 'churn_survey_reason', 'churn_survey_text',
    'churn_survey_answered_at', 'churned_at', 'contacts_total', 'trial_end_date', 'onboarding_complete']);
  // Une fiche désinscrite ailleurs (plainte, « STOP » du relais Gmail) : son adresse est gardée arrêtée à chaque passe.
  await rattraperArrets(db, maintenant);
  const fiches = new Map((await db.lister('crm_fiches')).map((f) => [f.id, f]));
  const choixLangue = (cle) => fiches.get(cle)?.langue ?? null;
  const existantes = new Map((await db.lister('crm_actions')).map((a) => [a.id, a]));
  const arretees = await adressesArretees(db, fiches.values());
  const parCle = new Map(inscrits.map((u) => [cleUtilisateur(u.id), u]));
  const regard = lecteurs({ dossierPour, lireRevenueCat, maintenant });
  const sesClients = (u) => aDejaDesClients(u, clientsEntre, maintenant);
  const personneDe = (userId, user, plus = {}) => personne({ userId, user, fiches, arretees, actions: [...existantes.values()],
    dossier: () => regard.dossier(user), ...plus });
  let creees = 0; let erreurs = 0; let sansEcrire = 0;
  const evitees = {};
  const eviter = (raison) => { evitees[raison] = (evitees[raison] ?? 0) + 1; };
  const creer = async ({ id, ...champs }) => {
    try {
      await db.creer('crm_actions', id, champs); existantes.set(id, { id, ...champs });
      if (champs.statut === 'sans_envoi') sansEcrire += 1; else creees += 1;
    } catch (erreur) { if (!/existe déjà/.test(String(erreur?.message))) erreurs += 1; }
  };
  for (const c of candidats(faits, inscrits, maintenant)) {
    // Un même départ vu par la fiche Firebase puis par la base Mixpanel (EW-55) : une action de ce type pour cette
    // personne dans les 7 jours suffit.
    if (['resiliation', 'essai_annule'].includes(c.type) && [...existantes.values()].some((a) => a.type === c.type && a.user_id === c.user.id
      && Math.abs(new Date(a.cree_le).getTime() - c.fait.temps) <= FENETRE_RESILIATION)) continue;
    const raison = peutRecevoir(personneDe(c.user.id, c.user), c.type, maintenant);
    if (raison) { eviter(raison); continue; }
    const action = actionDe(c, { tournees, maintenant, dossierPour, choixLangue });
    if (!existantes.has(action.id)) await creer(action);
  }
  // La bienvenue se prépare toujours, une par personne ; tant qu'elle est en essai (INT-EW-94, par défaut), elle ne part
  // qu'à l'adresse de test du fondateur.
  for (const u of bienvenues(inscrits, maintenant)) {
    const cle = cleUtilisateur(u.id);
    if (existantes.has(`bienvenue__${cle}`)) continue;
    // EW-156 : plus de tirage, la bienvenue va à tous ; seul qui a été écarté avant ce changement n'est pas rattrapé.
    if (groupeDe(cle) === 'sans_email' && ecarteeDeLaBienvenue(await db.lire('crm_groupes', cle), reglages, u.created_at)) { eviter('écarté avant la bienvenue pour tous'); continue; }
    const raison = await regard.juger(personneDe(u.id, u), 'bienvenue');
    if (raison) { eviter(raison); continue; }
    const dossier = regard.dossier(u);
    await creer(actionBienvenue(u, { maintenant, pays: dossier?.pays ?? null, dossier, choix: choixLangue(cle) }));
  }
  // EW-72 : chaque nouveau reçoit son groupe, gardé une fois pour toutes ; à J2, l'e-mail des premiers clients est préparé
  // pour le groupe e-mail, s'il n'a encore ajouté aucun client.
  for (const u of nouveauxPremiersClients(inscrits, maintenant)) {
    const cle = cleUtilisateur(u.id);
    // Un ancien utilisateur qui a recréé un compte n'est pas un nouveau : ni groupe, ni e-mail.
    if (await regard.ancien(u)) continue;
    const groupe = groupeDe(cle);
    try { await db.creer('crm_groupes', cle, { experience: EXPERIENCE, groupe, ...BIENVENUE_POUR_TOUS, inscrit_le: new Date(u.created_at), rc: u.revenuecat_id ?? null, cree_le: maintenant }); }
    catch (erreur) { if (!/existe déjà/.test(String(erreur?.message))) erreurs += 1; }
    const id = `premiers_clients__${cle}`;
    if (groupe !== 'email' || existantes.has(id) || maintenant.getTime() - new Date(u.created_at).getTime() < AGE_J2) continue;
    const raison = await regard.juger(personneDe(u.id, u, { clients: () => sesClients(u) }), 'premiers_clients');
    if (raison) { eviter(raison); continue; }
    await creer(actionPremiersClients(u, { maintenant, pays: regard.dossier(u)?.pays ?? null, choix: choixLangue(cle) }));
  }
  // Chaque e-mail prêt ou reporté est rejugé : la situation a pu changer depuis sa préparation (une autre action, un
  // départ, le relevé de nuit qui relie la personne à un historique ancien). Les campagnes se jugent à leur envoi.
  let expirees = 0; let retirees = 0;
  for (const a of [...existantes.values()]) {
    if (!['prete', 'reportee'].includes(a.statut) || a.type === 'campagne') continue;
    if (a.echeance && new Date(a.echeance) < maintenant) {
      await db.ecrire('crm_actions', a.id, { statut: 'expiree', maj_le: maintenant });
      expirees += 1;
      continue;
    }
    if (!a.user_id) continue;
    const u = parCle.get(cleUtilisateur(a.user_id));
    const raison = await regard.juger(personneDe(a.user_id, u, { action: a, clients: () => (u ? sesClients(u) ?? false : false) }), a.type);
    if (!raison) continue;
    await db.ecrire('crm_actions', a.id, { statut: issue(raison), raison, maj_le: maintenant });
    if (issue(raison) === 'expiree') expirees += 1; else retirees += 1;
  }
  return { creees, expirees, ...(retirees ? { retirees } : {}), ...(Object.keys(evitees).length ? { evitees } : {}),
    ...(erreurs ? { erreurs } : {}), ...(sansEcrire ? { essai_oublie: sansEcrire } : {}), sans_inscrit: annulationsSansInscrit(faits, inscrits, maintenant) };
}
