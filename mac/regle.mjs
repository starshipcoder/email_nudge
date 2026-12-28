// « Faut-il écrire à cette personne ? » : une seule règle, jugée à chaque regard (bilan des e-mails d'Iris, 09/12, étape 1).
// `peutRecevoir` est appelée à la préparation (preparer.mjs, contacter.mjs, bugs.mjs, campagnes.mjs), à chaque passe sur
// les e-mails déjà prêts, à l'affichage d'« Aujourd'hui » (suivi.mjs) et à la porte d'envoi (envoi.mjs). Elle rend une
// raison, ou null. Elle juge avec ce qu'on sait à ce moment-là : une donnée absente (`undefined`) ne fait rien dire.
// Ce qu'une sorte vérifie en plus est dans sa ligne de `SORTES` (sortes.mjs).
import { SORTES } from './sortes.mjs';
import { cleAdresse, cleUtilisateur as cle } from './envoi.mjs';
import { ancienUtilisateur, ANCIEN_JOURS } from './dossier.mjs';

const H = 3600000;
const JOUR = 24 * H;
export const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const ECART_HEURES = 72;
// Le rappel de fin d'essai part dès 60 h avant la fin et ne retient pas l'écart de 72 h : l'e-mail des premiers clients
// doit partir au moins 60 + 72 h avant la fin d'un essai (EW-72).
export const AVANT_FIN_ESSAI = (60 + ECART_HEURES) * H;
export const RAISON_ONBOARDING_FINI = 'onboarding fini entre-temps';
// EW-104 : une campagne sortie de son public expire avec cette raison (campagnes.mjs, `relirePublic`).
export const HORS_PUBLIC = 'plus dans le public : ';

// Ce que RevenueCat dit de l'abonnement, réduit à ce qui décide un envoi.
export function lireAbonne(abonne, maintenant) {
  const subs = Object.values(abonne?.subscriber?.subscriptions ?? {});
  const actifs = subs.filter((s) => s.expires_date && new Date(s.expires_date) > maintenant && !s.refunded_at);
  const essai = actifs.find((s) => s.period_type === 'trial');
  // Après un changement d'offre, deux abonnements payés coexistent : un seul qui court suffit à le dire payant (bilan du 25/11).
  const payants = actifs.filter((s) => s.period_type !== 'trial');
  const payant = payants.find((s) => !s.unsubscribe_detected_at) ?? payants[0];
  return {
    aucun: subs.length === 0,
    // Un abonnement payé arrêté par la personne et déjà échu : toujours un résilié (l'e-mail garde ses 7 jours).
    payant_parti: !payant && subs.some((s) => s.period_type !== 'trial' && s.unsubscribe_detected_at && !s.refunded_at),
    essai_en_cours: Boolean(essai && !essai.unsubscribe_detected_at),
    essai_fin: essai?.expires_date ?? null,
    payant_annule: Boolean(payant && payant.unsubscribe_detected_at),
    payant_actif: Boolean(payant && !payant.unsubscribe_detected_at),
  };
}

// Ce que l'abonnement relu juste avant l'envoi interdit, sorte par sorte.
export function gardeFouType(type, ab, maintenant, filtre = null) {
  if (type === 'essai_j2') {
    if (!ab.essai_en_cours || ab.payant_actif) return 'déjà payé ou annulé';
    // Apple peut prélever dans les 24 h avant la fin : après, le rappel ne sert plus (bilan du 25/11).
    if (new Date(ab.essai_fin).getTime() - maintenant.getTime() < 24 * H) return 'trop tard';
  }
  if (type === 'resiliation' && !ab.payant_annule && !ab.payant_parti) return 'plus résilié';
  if (type === 'essai_annule' && (ab.essai_en_cours || ab.payant_actif)) return 'a repris son essai ou payé';
  if (type === 'onboarding' && !ab.aucun) return 'déjà abonné';
  // EW-72 : l'e-mail des premiers clients laisse la place au rappel de fin d'essai.
  if (type === 'premiers_clients' && ab.essai_en_cours && new Date(ab.essai_fin).getTime() - maintenant.getTime() < AVANT_FIN_ESSAI) return "rappel de fin d'essai proche";
  // Une campagne visait un public à sa préparation : il est relu avant chaque envoi (audit du 22/11).
  if (['campagne', 'campagne_relance'].includes(type) && filtre === 'payants' && !ab.payant_actif) return 'plus payant';
  if (['campagne', 'campagne_relance'].includes(type) && filtre === 'essais' && !ab.essai_en_cours) return 'plus en essai';
  // Les commerciaux partis (EW-98) : pas à qui a repris un essai ou paie depuis la préparation.
  if (['campagne', 'campagne_relance'].includes(type) && filtre === 'commerciaux_partis' && (ab.payant_actif || ab.essai_en_cours)) return 'abonné entre-temps';
  return null;
}

// « Ancien » se lit chez RevenueCat dès l'inscription (09/12 : la personne avait gardé son identifiant, connu depuis
// janvier 2025) : sa première apparition ou un achat au moins ANCIEN_JOURS jours avant l'inscription de la fiche.
// null : RevenueCat ne dit rien (pas lu, identifiant neuf) ; Mixpanel sert alors de secours.
export function ancienChezRevenueCat(brut, user) {
  const inscrit = new Date(user?.created_at ?? NaN).getTime();
  const s = brut?.subscriber;
  if (!s || !Number.isFinite(inscrit)) return null;
  const dates = [s.first_seen, ...Object.values(s.subscriptions ?? {}).flatMap((x) => [x.original_purchase_date, x.purchase_date]),
    ...Object.values(s.non_subscriptions ?? {}).flat().map((x) => x?.purchase_date)]
    .map((d) => new Date(d ?? NaN).getTime()).filter(Number.isFinite);
  return dates.some((x) => inscrit - x >= ANCIEN_JOURS * JOUR) ? true : null;
}

// Une valeur de la personne qui se lit tard (dossier Mixpanel, RevenueCat) : lue une fois, à la première règle qui la demande.
const lu = (p, champ) => {
  const v = p[champ];
  if (typeof v !== 'function') return v;
  let r;
  try { r = v(); } catch { r = null; }
  p[champ] = r;
  return r;
};

const enCours = (a) => ['prete', 'reportee', 'envoyee'].includes(a.statut);

// Les règles, chacune dit sa raison ou rien. p : { id (l'adresse), user, fiche, arretee, actions (les autres actions de
// la personne), action (celle qu'on juge, si elle existe), dossier, revenuecat (brut), abonne, clients, membre, recus (ses
// messages reçus, Gmail ou WhatsApp, lus par la porte), public (le public de sa campagne relu juste avant l'envoi) }.
const REGLES = {
  arret: (p) => (p.arretee || p.fiche?.desinscrit ? 'désinscrit' : null),
  rebond: (p) => (p.fiche?.adresse_invalide ? 'adresse en rebond' : null),
  adresse: (p) => (p.user === null || (p.user && !EMAIL.test(String(p.user.id))) ? "pas d'adresse" : null),
  // Un compte de test (celui du fondateur, 24/11 : « c'est moi ») ne reçoit pas les e-mails automatiques.
  test: (p) => (p.user?.is_test_user ? 'compte de test' : null),
  // BUG-EW-18 : une bienvenue après un autre e-mail d'Iris (un envoi à blanc ne compte pas).
  deja_contacte: (p) => (p.fiche?.dernier_envoi_le || (p.actions ?? []).some((a) => a.type !== 'bienvenue' && a.statut === 'envoyee') ? 'déjà contacté' : null),
  // Parti : un arrêt sur la fiche Firebase, ou un e-mail d'essai annulé ou de résiliation préparé pour lui.
  parti: (p) => (p.user?.churned_at || (p.actions ?? []).some((a) => ['essai_annule', 'resiliation'].includes(a.type)) ? 'parti' : null),
  // BUG-EW-15 : un ancien utilisateur qui recrée un compte n'est pas un nouveau venu. RevenueCat d'abord, Mixpanel en secours.
  ancien: (p) => {
    if (!p.user) return null;
    if (ancienChezRevenueCat(lu(p, 'revenuecat'), p.user)) return 'ancien utilisateur';
    return ancienUtilisateur(lu(p, 'dossier'), p.user) ? 'ancien utilisateur' : null;
  },
  // Une seule résiliation par personne (Q-EW-63), même si elle revient puis repart ; l'ancien nom compte aussi.
  // À la préparation, toute résiliation existante l'empêche. Pour une action déjà prête, seule une autre envoyée, ou une
  // autre encore prête plus ancienne, la retient : une seule part, jamais aucune (relecture Codex, 12/12).
  une_resiliation: (p) => {
    const autres = (p.actions ?? []).filter((a) => a.type === 'resiliation');
    if (!p.action) return autres.length ? 'déjà écrit à son départ' : null;
    return autres.some((a) => a.statut === 'envoyee' || (['prete', 'reportee'].includes(a.statut) && String(a.id) < String(p.action.id)))
      ? 'déjà écrit à son départ' : null;
  },
  // BUG-EW-14 : la relance dit « sans aller jusqu'au bout » ; fiche Firebase, puis Mixpanel.
  onboarding_fini: (p) => (p.user?.onboarding_complete === true || lu(p, 'dossier')?.parcours?.onboarding?.fini ? RAISON_ONBOARDING_FINI : null),
  // EW-72 : ajout de clients lu dans la fiche Firebase ou la base Mixpanel (true, false, null : on ne sait pas).
  clients: (p) => {
    if (p.user?.contacts_total > 0) return 'a déjà ajouté un client';
    const c = lu(p, 'clients');
    if (c === true) return 'a déjà ajouté un client';
    // Une lecture illisible empêche la préparation, pas un e-mail préparé sur une lecture sûre.
    return c === null && !p.action ? 'ajout de clients illisible' : null;
  },
  // EW-72 : le rappel de fin d'essai est préparé, ou l'essai finit trop tôt pour laisser 72 h avant lui.
  rappel_proche: (p, maintenant) => {
    if ((p.actions ?? []).some((a) => a.type === 'essai_j2' && enCours(a))) return "rappel de fin d'essai proche";
    const fin = new Date(p.user?.trial_end_date ?? NaN).getTime();
    return Number.isFinite(fin) && fin - AVANT_FIN_ESSAI <= maintenant.getTime() ? "rappel de fin d'essai proche" : null;
  },
  // EW-104, BUG-EW-25 : le public d'une campagne, relu juste avant chaque envoi, pas une fois par lot.
  public: (p) => (p.public?.hors ? `${HORS_PUBLIC}${p.public.hors}` : null),
  // Une relance de campagne ne part jamais à qui a répondu, ni à qui a répondu par Gmail après l'envoi : la fiche, ou un
  // message reçu, même rangé seulement dans les messages (BUG-EW-25).
  repondu: (p) => {
    if (p.membre === undefined) return null;
    if (!p.membre || ['repondu', 'exclu'].includes(p.membre.statut)) return 'a répondu';
    if (!p.membre.envoye_le) return null;
    const envoi = new Date(p.membre.envoye_le);
    return [p.fiche?.a_repondu_le, ...(p.recus ?? []).map((m) => m.le)].some((le) => le && new Date(le) > envoi) ? 'a répondu' : null;
  },
  // Les commerciaux partis (fondateur, 08/12, EW-98) : jamais à qui a déjà répondu, à un e-mail d'Iris (fiche, membre)
  // ou au questionnaire de départ de l'app (fiche `users`), même après la préparation de la campagne.
  deja_repondu: (p) => {
    // Les responsables commerciaux (27/12) aussi : une réponse arrivée après la préparation arrête l'envoi.
    if (!['commerciaux_partis', 'responsables', 'responsables_relance'].includes(p.action?.filtre)) return null;
    // BUG-EW-25 : une réponse rangée seulement dans les messages reçus compte aussi.
    if (p.fiche?.a_repondu_le || p.membre?.statut === 'repondu' || p.recus?.length) return 'a déjà répondu';
    return p.user?.churn_survey_reason || p.user?.churn_survey_answered_at ? 'a répondu au questionnaire de départ' : null;
  },
  // L'abonnement relu chez RevenueCat juste avant l'envoi.
  abonnement: (p, maintenant, sorte) => (p.abonne ? gardeFouType(sorte, p.abonne, maintenant, p.action?.filtre ?? null) : null),
};

const COMMUNES = ['arret', 'rebond', 'adresse'];

// La raison de ne pas écrire à cette personne pour cette sorte d'e-mail, ou null.
export function peutRecevoir(p, sorte, maintenant = new Date()) {
  for (const nom of [...COMMUNES, ...(SORTES[sorte]?.regles ?? [])]) {
    const raison = REGLES[nom](p, maintenant, sorte);
    if (raison) return raison;
  }
  return null;
}

// Ce que devient un e-mail déjà prêt qui ne passe plus la règle : bloqué si la personne ne reçoit plus rien ou si son
// abonnement l'interdit, expiré si la situation a changé depuis sa préparation. Il sort d'« Aujourd'hui » avec sa raison.
const BLOQUANTES = new Set(['désinscrit', 'adresse en rebond', "pas d'adresse", 'compte de test', 'a répondu', 'déjà écrit à son départ',
  'déjà payé ou annulé', 'plus résilié', 'a repris son essai ou payé', 'déjà abonné', 'plus payant', 'plus en essai', 'trop tard',
  'abonné entre-temps', 'a déjà répondu', 'a répondu au questionnaire de départ']);
export const issue = (raison) => (BLOQUANTES.has(raison) ? 'bloquee' : 'expiree');

// Pour une passe : le dossier Mixpanel et RevenueCat lus une fois par personne ; une lecture en échec ne dit rien.
// `juger` lit RevenueCat seulement si la règle passe sans lui et que la sorte juge « ancien ».
export function lecteurs({ dossierPour = null, lireRevenueCat = null, maintenant }) {
  const dossiers = new Map(); const comptes = new Map();
  const dossier = (u) => {
    if (!u?.revenuecat_id || !dossierPour) return null;
    if (!dossiers.has(u.id)) { let d = null; try { d = dossierPour(u.revenuecat_id, u) ?? null; } catch { d = null; } dossiers.set(u.id, d); }
    return dossiers.get(u.id);
  };
  const revenuecat = async (u) => {
    if (!lireRevenueCat || !u?.revenuecat_id) return undefined;
    if (!comptes.has(u.revenuecat_id)) comptes.set(u.revenuecat_id, await Promise.resolve().then(() => lireRevenueCat(u.revenuecat_id)).catch(() => null));
    return comptes.get(u.revenuecat_id);
  };
  const juger = async (p, sorte) => {
    const raison = peutRecevoir(p, sorte, maintenant);
    if (raison || !SORTES[sorte]?.regles.includes('ancien') || !p.user) return raison;
    p.revenuecat = await revenuecat(p.user);
    return peutRecevoir(p, sorte, maintenant);
  };
  const ancien = async (u) => Boolean(REGLES.ancien({ user: u, dossier: () => dossier(u), revenuecat: await revenuecat(u) }));
  return { dossier, revenuecat, juger, ancien };
}

// Ce qu'on sait d'une personne, depuis ce qui est déjà lu : ses actions (sans celle jugée) et son adresse arrêtée.
export function personne({ userId, user, fiches, arretees, actions = [], action = null, ...plus }) {
  const c = cle(userId);
  return { id: userId, user, fiche: fiches?.get?.(c) ?? {}, arretee: Boolean(arretees && (arretees.has(cleAdresse(userId)) || (user && arretees.has(cleAdresse(user.id))))),
    actions: actions.filter((a) => a.id !== action?.id && ((a.user_id && cle(a.user_id) === c) || a.id === `resiliation__${c}`)), action, ...plus };
}
