// EW-72 (fondateur, 04/12) : une campagne, un seul objectif, que les nouveaux ajoutent leurs premiers clients.
// - L'e-mail des premiers clients, à J2, une seule fois, seulement à qui n'a encore ajouté aucun client (preparer.mjs).
// - Un groupe sans e-mail : une personne sur deux, tirée au hasard et de façon stable, ne reçoit pas cet e-mail ; Iris
//   garde qui est dans quel groupe (`crm_groupes`). La bienvenue part à tout le monde (fondateur, 18/12, EW-156).
// - La mesure : la part des nouveaux qui ajoutent au moins un client dans les 7 jours après l'inscription (fondateur, 08/12, Q-EW-72 : l'e-mail J2 part à J3 au plus tôt), groupe e-mail
//   face au groupe sans e-mail ; seuil +10 points ; lecture après 6 semaines d'envoi (`crm_mesures/premiers_clients`).
// Rien ne part d'ici. Aucune adresse dans ce qui est écrit : la clé de la fiche et l'identifiant RevenueCat.
import { createHash } from 'node:crypto';
import { personneDe } from './dossier.mjs';

const H = 3600000;
const JOUR = 24 * H;

// « Client ajouté », la définition de T1916 (un import réussi), plus un client saisi à la main.
export const EVENEMENTS_CLIENT = ['Event-onboardingSourceImportSuccess', 'Event-ahaFirstImportCompleted', 'Event-ImportCsvSuccess',
  'Event-ImportExcelSuccess', 'Event-ImportGsheetSuccess', 'Event-ImportNativeSuccess', 'Action-createContact', 'Event-visitAdded'];

export const EXPERIENCE = 'premiers_clients';
// Préparé à J2 ; il expire à J4, ou plus tôt s'il tomberait à moins de 72 h du rappel de fin d'essai.
export const AGE_J2 = 48 * H;
export const ECHEANCE_J2 = 4 * JOUR;
// Le rappel de fin d'essai peut partir dès 60 h avant la fin (preparer.mjs, FENETRE_J2) et ne retient pas l'écart de
// 72 h (envoi.mjs) : l'e-mail des premiers clients doit donc partir au moins 60 + 72 h avant la fin de l'essai.
export const AVANT_FIN_ESSAI = (60 + 72) * H;
export const MESURE = { jours: 7, seuil_points: 10, semaines: 6 };

// Le tirage : stable (la même clé donne toujours le même groupe), une chance sur deux, indépendant de tout le reste.
export function groupeDe(cle) {
  const octet = createHash('sha256').update(`${EXPERIENCE}:${cle}`).digest()[0];
  return octet % 2 === 0 ? 'email' : 'sans_email';
}

// La mesure a commencé (le fondateur a rendu l'e-mail aux utilisateurs) et la personne s'est inscrite depuis.
export function dansLExperience(reglages, inscritLe) {
  const debut = reglages?.experience_premiers_clients_debut;
  if (!debut || !inscritLe) return false;
  return new Date(inscritLe).getTime() >= new Date(debut).getTime();
}

// EW-156 (fondateur, 18/12) : plus de tirage pour la bienvenue. Les groupes gardés depuis portent cette marque ; un groupe
// « sans e-mail » gardé sans elle dit une personne écartée avant ce changement : elle n'est pas rattrapée.
export const BIENVENUE_POUR_TOUS = { bienvenue: 'tous' };
export const ecarteeDeLaBienvenue = (garde, reglages, inscritLe) => garde?.groupe === 'sans_email'
  && garde.bienvenue !== BIENVENUE_POUR_TOUS.bienvenue && dansLExperience(reglages, inscritLe);

// Lit dans la base Mixpanel du Mac (lecture seule) si une personne a ajouté un client entre deux instants.
// Rend true, false, ou null quand on ne sait pas : personne non reliée à Mixpanel, ou base qui ne couvre pas la période.
export function lecteurClients(sources, maintenant = new Date()) {
  const mp = sources?.mixpanel;
  const fin = sources?.fin ? sources.fin * 1000 : null;
  const marques = EVENEMENTS_CLIENT.map(() => '?').join(',');
  return (rc, depuisMs, jusquaMs) => {
    if (!mp || !rc || !fin) return null;
    const p = personneDe(sources, rc);
    if (p === rc && !sources.ids?.has(rc)) return null;
    const trouve = Boolean(mp.prepare(`SELECT 1 FROM propres WHERE utilisateur = ? AND a_exclure = '' AND nom IN (${marques}) AND temps >= ? AND temps <= ? LIMIT 1`)
      .get(p, ...EVENEMENTS_CLIENT, Math.floor(depuisMs / 1000), Math.floor(jusquaMs / 1000)));
    if (trouve) return true;
    // Sans client vu, « aucun » n'est sûr que si la base va jusqu'au bout de la période (elle s'arrête à la veille), à
    // 36 h près pour une question sur « jusqu'à maintenant ».
    const tolere = jusquaMs >= maintenant.getTime() - H ? 36 * H : 0;
    return fin + tolere >= jusquaMs ? false : null;
  };
}

// A déjà un client, jusqu'à maintenant : la fiche Firebase (`contacts_total`, poussé par l'app en temps réel) ou la base
// Mixpanel. null : on ne sait pas, rien n'est préparé.
export function aDejaDesClients(u, clientsEntre, maintenant) {
  if (Number(u?.contacts_total) > 0) return true;
  if (!clientsEntre || !u?.revenuecat_id) return null;
  return clientsEntre(u.revenuecat_id, 0, maintenant.getTime());
}

const part = (g) => (g.n ? Math.round((g.ajoutes / g.n) * 1000) / 10 : null);

// La mesure, à partir des groupes gardés. Seuls comptent les inscrits depuis le début de la mesure dont les 7 jours sont
// passés et lus dans la base ; ceux qu'on ne sait pas lire sont comptés à part.
export function mesurer({ groupes, reglages, clientsEntre, maintenant = new Date(), finBaseMs = null }) {
  const debut = reglages?.experience_premiers_clients_debut ? new Date(reglages.experience_premiers_clients_debut) : null;
  const sortie = { jours: MESURE.jours, seuil_points: MESURE.seuil_points, semaines: MESURE.semaines,
    debut: debut ? debut.toISOString() : null, lecture_le: debut ? new Date(debut.getTime() + MESURE.semaines * 7 * JOUR).toISOString() : null,
    email: { n: 0, ajoutes: 0, part: null }, sans_email: { n: 0, ajoutes: 0, part: null }, illisibles: 0, en_cours: 0,
    ecart_points: null, verdict: debut ? 'en cours' : 'pas commencée', calcule_le: maintenant.toISOString() };
  if (!debut) return sortie;
  for (const g of groupes) {
    if (g.experience !== EXPERIENCE || !sortie[g.groupe] || !dansLExperience(reglages, g.inscrit_le)) continue;
    const t0 = new Date(g.inscrit_le).getTime();
    const t1 = t0 + MESURE.jours * JOUR;
    // Les 7 jours ne sont pas passés, ou pas encore dans la base (elle s'arrête à la veille) : en cours.
    if (t1 > maintenant.getTime() || (finBaseMs !== null && t1 > finBaseMs)) { sortie.en_cours += 1; continue; }
    const ajoute = clientsEntre?.(g.rc, t0, t1) ?? null;
    if (ajoute === null) { sortie.illisibles += 1; continue; }
    sortie[g.groupe].n += 1;
    if (ajoute) sortie[g.groupe].ajoutes += 1;
  }
  sortie.email.part = part(sortie.email);
  sortie.sans_email.part = part(sortie.sans_email);
  if (sortie.email.part !== null && sortie.sans_email.part !== null) sortie.ecart_points = Math.round((sortie.email.part - sortie.sans_email.part) * 10) / 10;
  if (maintenant.getTime() >= new Date(sortie.lecture_le).getTime()) {
    sortie.verdict = sortie.ecart_points === null ? 'illisible' : sortie.ecart_points >= MESURE.seuil_points ? 'seuil atteint' : 'seuil pas atteint';
  }
  return sortie;
}

// La passe : la mesure recalculée et gardée, pour la page.
export async function garderMesure({ db, clientsEntre, maintenant = new Date(), finBaseMs = null }) {
  const reglages = (await db.lire('crm_reglages', 'general')) ?? {};
  const groupes = await db.lister('crm_groupes');
  const m = mesurer({ groupes, reglages, clientsEntre, maintenant, finBaseMs });
  await db.ecrire('crm_mesures', EXPERIENCE, m);
  return m;
}
