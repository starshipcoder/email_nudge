// Piste 4 du chantier « Communication avec les utilisateurs » (EW-46) : la relance d'un onboarding abandonné, et les
// questions tirées de l'usage, montrées sur la fiche (plus d'e-mail aux gros utilisateurs depuis le 09/12, fondateur :
// une campagne ciblée fait ce travail). Rien ne part d'ici : la passe crée des actions « prêtes », envoyées par la porte
// d'envoi (envoi.mjs). Aucune coordonnée dans les textes ni dans les questions : des comptes d'événements.
import { adressesArretees, cleUtilisateur } from './envoi.mjs';
import { langueDePersonne } from './langues.mjs';
import { resumer } from './dossier.mjs';
import { NOMS_IMPORT, QUESTIONS } from './modeles.mjs';
import { IMPORTS } from './parcours.mjs';
import { lecteurs, personne } from './regle.mjs';
import { SORTES } from './sortes.mjs';

// L'onboarding : inscrit depuis plus d'un jour sans l'avoir fini. Au-delà de 14 jours, la relance arrive trop tard
// (et la première passe ne réveille pas tout l'historique des inscrits).
export const ONBOARDING_FENETRE = SORTES.onboarding.fenetre;
// Un gros utilisateur : au moins 12 jours actifs sur les 4 dernières semaines et au moins 10 tournées démarrées.
// Il est signalé sur sa fiche, avec les questions tirées de son usage.
export const GROS = { jours_4_semaines: 12, tournees: 10 };
export const MAX_QUESTIONS = 5;

const ts = (v) => (v ? new Date(v).getTime() : NaN);

export function onboardingsAbandonnes(users, maintenant) {
  const t = maintenant.getTime();
  return users.filter((u) => u.onboarding_complete !== true && !u.trial_active && !u.subscription_active)
    .filter((u) => { const age = t - ts(u.created_at); return age >= ONBOARDING_FENETRE[0] && age <= ONBOARDING_FENETRE[1]; });
}

const sur = (d) => Boolean(d && d.lie !== false && !d.a_jour?.en_retard && d.parcours);
const demarrees = (d) => d.parcours?.tournees?.demarrees ?? d.usage?.tournees ?? 0;
const jours4 = (d) => (d.usage?.semaines ?? []).slice(-4).reduce((a, b) => a + b, 0);

// Sans données sûres (personne non reliée à Mixpanel, base en retard), on ne dit pas qu'elle utilise beaucoup l'app.
export function estGros(d) {
  return sur(d) && jours4(d) >= GROS.jours_4_semaines && demarrees(d) >= GROS.tournees;
}

// Le nom d'une source d'import (parcours.mjs) vers la clé de ses événements.
const CLE_IMPORT = Object.fromEntries(Object.entries(IMPORTS).map(([cle, nom]) => [nom, cle]));

const lg = (langue) => (QUESTIONS[langue] ? langue : 'en');

// Les questions tirées de l'usage, la plus parlante d'abord. Chacune dit sur quel événement elle s'appuie (appui), pour
// que le fondateur sache d'où elle vient. Rien sans données sûres : on ne pose pas de question sur ce qu'on ne sait pas.
export function questionsDe(d, langue = 'fr') {
  if (!sur(d)) return [];
  const l = lg(langue);
  const sortie = [];
  const ajoute = (id, appui, args) => { if (appui.n > 0) sortie.push({ id, appui, texte: QUESTIONS[l][id](...args(l)), texte_fr: QUESTIONS.fr[id](...args('fr')) }); };
  const t = d.parcours.tournees ?? {};
  const n = demarrees(d);
  ajoute('tournees', { evenement: 'Action-startRoute', n }, () => [n, t.arrets_max > 1 ? t.arrets_max : null]);
  const rate = [...(d.parcours.imports ?? [])].filter((i) => i.echecs > 0 && CLE_IMPORT[i.source]).sort((a, b) => b.echecs - a.echecs)[0];
  if (rate) ajoute('import_rate', { evenement: `Event-Import${CLE_IMPORT[rate.source]}Error`, n: rate.echecs }, (x) => [rate.echecs, NOMS_IMPORT[rate.source][x]]);
  if (t.optimisations_ratees) ajoute('optimisation_ratee', { evenement: 'Action-optimizeRoute (échec)', n: t.optimisations_ratees }, () => [t.optimisations_ratees]);
  const geo = (d.usage?.signaux ?? []).find((s) => s.nom === 'Event-geocoderError');
  if (geo) ajoute('adresses', { evenement: 'Event-geocoderError', n: geo.n }, () => [geo.n]);
  const prospection = (d.usage?.zones ?? []).find((z) => z.zone === 'Prospection');
  if (prospection) ajoute('prospection', { evenement: 'événements de la zone Prospection', n: prospection.n }, () => []);
  else if ((d.usage?.zones_jamais ?? []).includes('Prospection')) ajoute('prospection_jamais', { evenement: 'aucun événement de la zone Prospection', n: d.usage?.jours_actifs || 1 }, () => []);
  const importes = [...(d.parcours.imports ?? [])].filter((i) => i.contacts > 0 && CLE_IMPORT[i.source]).sort((a, b) => b.contacts - a.contacts)[0];
  if (importes && importes.contacts >= 20) ajoute('import_reussi', { evenement: `Event-Import${CLE_IMPORT[importes.source]}Success`, n: importes.reussis }, () => [importes.contacts]);
  const j = jours4(d);
  ajoute('regulier', { evenement: 'jours actifs sur 4 semaines', n: j }, () => [j]);
  return sortie.slice(0, MAX_QUESTIONS);
}

// Une passe : la relance d'onboarding (une fois par personne, pour toujours), si la règle unique le permet (regle.mjs) ;
// la passe de preparer.mjs la rejuge ensuite chaque heure. Le même identifiant ne se crée jamais deux fois.
// dossierPour(rc, fiche) : dossierDe ; lireRevenueCat(rc) : « ancien » s'y lit dès l'inscription.
export async function preparerContacts({ db, dossierPour, maintenant = new Date(), lireRevenueCat = null }) {
  const { signature } = (await db.lire('crm_reglages', 'general')) ?? {};
  if (!signature) return { onboarding: 0, raison: 'signature à régler' };
  const users = await db.lister('users', ['revenuecat_id', 'locale', 'created_at', 'onboarding_complete', 'trial_active', 'subscription_active',
    'routes_created', 'last_action_at', 'is_test_user', 'churn_survey_reason', 'churn_survey_text', 'churn_survey_answered_at']);
  const fiches = new Map((await db.lister('crm_fiches')).map((f) => [f.id, f]));
  const actions = await db.lister('crm_actions');
  const existantes = new Set(actions.map((a) => a.id));
  const arretees = await adressesArretees(db, fiches.values());
  const regard = lecteurs({ dossierPour, lireRevenueCat, maintenant });
  const sortie = { onboarding: 0 };
  let erreurs = 0;
  for (const u of onboardingsAbandonnes(users, maintenant)) {
    const cle = cleUtilisateur(u.id);
    const id = `onboarding__${cle}`;
    if (existantes.has(id)) continue;
    const raison = await regard.juger(personne({ userId: u.id, user: u, fiches, arretees, actions, dossier: () => regard.dossier(u) }), 'onboarding');
    if (raison) { sortie[raison] = (sortie[raison] ?? 0) + 1; continue; }
    const d = regard.dossier(u);
    const l = langueDePersonne({ locale: u.locale, pays: d?.pays, choix: fiches.get(cle)?.langue ?? null });
    try {
      await db.creer('crm_actions', id, { type: 'onboarding', user_id: u.id, statut: 'prete', langue: l.langue, langue_source: l.source,
        ...(l.pays ? { pays: l.pays } : {}), ...(d ? { resume: resumer(d, maintenant) } : {}),
        echeance: new Date(maintenant.getTime() + SORTES.onboarding.echeance), cree_le: maintenant });
      existantes.add(id); sortie.onboarding += 1;
    } catch (e) { if (!/existe déjà/.test(String(e?.message))) erreurs += 1; }
  }
  return { ...sortie, ...(erreurs ? { erreurs } : {}) };
}
