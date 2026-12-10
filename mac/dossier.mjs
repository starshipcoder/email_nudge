// Le dossier d'une personne : tout ce que le Mac sait d'elle, pour écrire un vrai e-mail (tâche EW-50).
// Sources, toutes en lecture seule : la base Mixpanel (questionnaire de départ, usage jour par jour, événements
// RevenueCat), la table par utilisateur d'utilisateurs.py (hephaistos), la table des liens RevenueCat.
// Le dossier ne contient ni e-mail, ni nom, ni téléphone : la personne y est son identifiant RevenueCat.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { direParcours, parcoursDe } from './parcours.mjs';
import { direEcart, ecartsDe } from './reperes.mjs';

const JOUR = 86400000;
const DOSSIER_MIXPANEL = path.join(os.homedir(), '.local/share/starshipcoder/mixpanel');
// Ce qui n'est pas de l'usage : l'abonnement et le questionnaire lui-même.
export const PAS_USAGE =`nom NOT LIKE 'rc\\_%' ESCAPE '\\' AND nom <> 'Action-churn'`;
export const ZONES = ['Carte', 'Compte et synchronisation', 'Contacts', 'Import de contacts', 'Prospection', "Recherche d'adresse",
  'Scanner', 'Tournée : optimiser', 'Tournée : préparer', 'Tournée : sur la route'];
export const RAISONS = { tooExpensive: 'trop cher', dontNeedAnymore: "plus besoin de l'app", noNeedOfPremiumFeature: 'les fonctions payantes ne lui servent pas',
  missingFeatures: 'il manque des fonctions', tooBuggy: 'trop de bugs', tooSlow: 'trop lente', difficultToUse: 'difficile à utiliser', other: 'autre raison' };

const date = (ms) => new Date(ms).toISOString().slice(0, 10);
const jj = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');

// Les sources du Mac, ouvertes en lecture seule ; null pour celle qui manque.
// BUG-EW-19 : l'index des identifiants se construit dans un fil à part (worker), jamais dans celui du serveur, qui
// se figeait plus de 3 minutes après chaque relevé de nuit. attendreIndex (la passe, les scripts) attend l'index à
// jour sans bloquer la page ; sinon (une route de la page), on lit l'index prêt, ou en attendant le dernier gardé, et
// sa construction part en arrière-plan.
export async function ouvrirSources(dossier = DOSSIER_MIXPANEL, { attendreIndex = true, dictionnaire = DICTIONNAIRE } = {}) {
  const { DatabaseSync } = await import('node:sqlite');
  const ouvrir = (nom) => { const f = path.join(dossier, nom); return existsSync(f) ? new DatabaseSync(f, { readOnly: true }) : null; };
  const liensBase = ouvrir('easyway-liens-revenuecat.sqlite');
  const liens = new Map(liensBase ? liensBase.prepare('SELECT abonne, personne FROM liens').all().map((r) => [r.abonne, r.personne]) : []);
  liensBase?.close();
  const fichierBase = path.join(dossier, 'easyway.sqlite');
  let ids = new Map();
  if (existsSync(fichierBase)) ids = attendreIndex ? await construireIndex(fichierBase) : indexDisponible(fichierBase);
  const mixpanel = ouvrir('easyway.sqlite');
  return { mixpanel, utilisateurs: ouvrir('easyway-utilisateurs.sqlite'), liens, zones: lireZones(dictionnaire), ids,
    // La fin de la base, en secondes : le dossier dit jusqu'à quand vont ses données (INT-EW-68). Gardée tant que la
    // base ne change pas : sans index sur le temps, la lire parcourt toute la base.
    fin: mixpanel ? finDeBase(mixpanel, fichierBase) : null };
}

const finsLues = new Map();
function finDeBase(mixpanel, fichierBase) {
  const version = versionIndex(fichierBase);
  const gardee = finsLues.get(fichierBase);
  if (gardee?.version === version) return gardee.fin;
  const fin = mixpanel.prepare('SELECT max(temps) t FROM evenements').get()?.t ?? null;
  finsLues.set(fichierBase, { version, fin });
  return fin;
}

// L'identifiant RevenueCat d'un inscrit vers sa personne dans Mixpanel, comme liens_revenuecat.py et absents_mixpanel.py :
// l'id RevenueCat vu par l'app (rc.user_id), l'id RevenueCat qui servait d'identifiant Mixpanel (avant la 7.3.8), ou
// l'id envoyé par l'app ($user_id). La table de liens, elle, ne relie que les abonnés. De 40 s à plus de 3 min à
// construire : gardé dans un fichier à côté de la base (hors git), refait seulement quand la base change, et hors du
// fil du serveur (construireIndex, BUG-EW-19).
// BUG-EW-15 : un ancien utilisateur qui recrée un compte a un nouvel id RevenueCat, que l'app cite dans les propriétés
// de ses événements sous un autre distinct_id (« d:… ») ; tout id « $RCAnonymousID:… » cité dans un événement de
// l'app relie donc aussi à sa personne, en dernier recours. Le format de l'index entre dans sa version : un index
// gardé d'avant ce changement se refait.
const FORMAT_INDEX = 2;
const ID_RC = /\$RCAnonymousID:[0-9A-Za-z]+/g;
const cacheDe = (fichierBase) => path.join(path.dirname(fichierBase), 'iris-index-ids.json');
export const versionIndex = (fichierBase) => (existsSync(fichierBase) ? `${FORMAT_INDEX}:${statSync(fichierBase).mtimeMs}` : '');

// L'index lu une fois par processus tant que son fichier ne change pas : la page ne relit pas le fichier à chaque
// fiche (BUG-EW-19).
const indexEnMemoire = new Map();
function lireCache(fichierBase) {
  const garde = indexEnMemoire.get(fichierBase);
  const cache = cacheDe(fichierBase);
  if (!existsSync(cache)) return garde ?? null;
  const mtime = statSync(cache).mtimeMs;
  if (garde?.mtime === mtime) return garde;
  try {
    const c = JSON.parse(readFileSync(cache, 'utf8'));
    const lu = { version: c.version, mtime, ids: new Map(c.ids) };
    indexEnMemoire.set(fichierBase, lu);
    return lu;
  } catch { return garde ?? null; }
}
const retenir = (fichierBase, version, ids) => {
  const cache = cacheDe(fichierBase);
  indexEnMemoire.set(fichierBase, { version, mtime: existsSync(cache) ? statSync(cache).mtimeMs : -1, ids });
};

export function indexIds(mixpanel, fichierBase) {
  const cache = cacheDe(fichierBase);
  const version = versionIndex(fichierBase);
  const garde = lireCache(fichierBase);
  if (garde?.version === version) return garde.ids;
  const ids = new Map();
  const ajouter = (rows) => { for (const r of rows) if (r.x && r.x !== 'unknown' && !ids.has(String(r.x))) ids.set(String(r.x), r.u); };
  ajouter(mixpanel.prepare(`SELECT DISTINCT json_extract(e.proprietes, '$."rc.user_id"') x, p.utilisateur u FROM propres p JOIN evenements e ON e.id = p.id
    WHERE p.nom = 'Event-RevenueCat-CustomerInfo' AND p.utilisateur IS NOT NULL AND p.a_exclure = ''`).all());
  ajouter(mixpanel.prepare(`SELECT DISTINCT e.distinct_id x, p.utilisateur u FROM evenements e JOIN propres p ON p.id = e.id
    WHERE p.utilisateur IS NOT NULL AND e.distinct_id IS NOT NULL AND p.nom NOT LIKE 'rc\\_%' ESCAPE '\\'`).all());
  ajouter(mixpanel.prepare(`SELECT DISTINCT json_extract(e.proprietes, '$."$user_id"') x, p.utilisateur u FROM evenements e JOIN propres p ON p.id = e.id
    WHERE p.utilisateur IS NOT NULL AND p.a_exclure = '' AND p.nom NOT LIKE 'rc\\_%' ESCAPE '\\'`).all());
  for (const r of mixpanel.prepare(`SELECT e.proprietes x, p.utilisateur u FROM evenements e JOIN propres p ON p.id = e.id
    WHERE p.utilisateur IS NOT NULL AND p.a_exclure = '' AND p.nom NOT LIKE 'rc\\_%' ESCAPE '\\' AND instr(e.proprietes, '$RCAnonymousID:') > 0`).iterate()) {
    for (const x of String(r.x).match(ID_RC) ?? []) if (!ids.has(x)) ids.set(x, r.u);
  }
  try { writeFileSync(cache, JSON.stringify({ version, ids: [...ids] }), { mode: 0o600 }); } catch { /* sans cache, on refera */ }
  retenir(fichierBase, version, ids);
  return ids;
}

// L'index à jour, construit dans un worker (index-ids-travail.mjs) qui ouvre la base en lecture seule et écrit le
// fichier gardé ; une seule construction à la fois par base et par version. lenteurMs ne sert qu'aux tests : le
// worker tient d'abord son fil occupé, comme une vraie base de 6 millions d'événements.
const constructions = new Map();
export function construireIndex(fichierBase, { lenteurMs = 0 } = {}) {
  const version = versionIndex(fichierBase);
  const garde = lireCache(fichierBase);
  if (garde?.version === version) return Promise.resolve(garde.ids);
  const cle = `${fichierBase}|${version}`;
  if (constructions.has(cle)) return constructions.get(cle);
  const promesse = new Promise((resoudre, rejeter) => {
    const w = new Worker(new URL('./index-ids-travail.mjs', import.meta.url), { workerData: { fichier: fichierBase, lenteurMs } });
    let fini = false;
    w.once('message', (m) => {
      fini = true;
      if (m?.erreur) return rejeter(new Error(m.erreur));
      const ids = new Map(m.ids);
      retenir(fichierBase, m.version, ids);
      resoudre(ids);
    });
    w.once('error', (e) => { fini = true; rejeter(e); });
    w.once('exit', (code) => { if (!fini) rejeter(new Error(`construction de l'index arrêtée (${code})`)); });
  }).finally(() => constructions.delete(cle));
  constructions.set(cle, promesse);
  return promesse;
}
export const indexEnConstruction = () => constructions.size > 0;

// Sans attendre : l'index à jour s'il est prêt ; sinon sa construction part en arrière-plan et l'on rend le dernier
// index gardé (celui d'une base d'avant), ou un index vide : le dossier se lit alors par la table des liens, comme
// avant l'index.
export function indexDisponible(fichierBase) {
  const garde = lireCache(fichierBase);
  if (garde?.version === versionIndex(fichierBase)) return garde.ids;
  construireIndex(fichierBase).catch((e) => console.error('index des identifiants', e.message));
  return garde?.ids ?? new Map();
}
export const personneDe = (sources, rc) => sources.liens.get(rc) ?? sources.ids?.get(rc) ?? rc;

// Le dictionnaire des événements d'hephaistos : la zone de l'app de chaque événement.
export const DICTIONNAIRE = path.join(os.homedir(), 'workspace/starshipcoder/hephaistos/research/donnees/dictionnaire-evenements.csv');
export function lireZones(fichier = DICTIONNAIRE) {
  if (!existsSync(fichier)) return new Map();
  const lignes = readFileSync(fichier, 'utf8').split('\n').filter(Boolean);
  const champs = (l) => { const sortie = []; let cur = ''; let q = false;
    for (const c of l) { if (c === '"') q = !q; else if (c === ',' && !q) { sortie.push(cur); cur = ''; } else cur += c; }
    sortie.push(cur); return sortie; };
  const tete = champs(lignes[0]); const iNom = tete.indexOf('nom'); const iZone = tete.indexOf('zone');
  return new Map(lignes.slice(1).map(champs).map((c) => [c[iNom], c[iZone]]));
}
export function fermerSources(s) { s?.mixpanel?.close(); s?.utilisateurs?.close(); }

// La réponse au questionnaire que l'app envoie à syncUser dès qu'elle est donnée (INT-EW-79), rangée dans users.
// La raison a le même vocabulaire que l'événement Mixpanel Action-churn (« _MainChurnReason.tooExpensive »).
export function questionnaireDeFiche(user) {
  if (!user?.churn_survey_reason) return null;
  const le = user.churn_survey_answered_at ? new Date(user.churn_survey_answered_at) : null;
  return { raison: String(user.churn_survey_reason).split('.').pop() || 'other', texte: String(user.churn_survey_text ?? '').trim(),
    le: le && !Number.isNaN(le.getTime()) ? date(le.getTime()) : null, source: 'app' };
}

const PAIEMENTS = ['rc_trial_converted_event', 'rc_initial_purchase_event', 'rc_renewal_event'];
// L'abonnement d'un identifiant RevenueCat, lu dans les événements que RevenueCat envoie à Mixpanel.
// Les noms entre « rc_ » et « rc` » (le caractère après « _ ») : la même chose que LIKE 'rc\\_%', mais par l'index
// propres_nom_jour ; LIKE parcourait les 2 millions d'événements à chaque fiche (4,5 s, 22/11).
export function abonnementDe(mp, rc) {
  const rcEvts = mp?.prepare(`SELECT p.nom, p.jour, p.temps, p.formule FROM propres p JOIN evenements e ON e.id = p.id
    WHERE p.nom >= 'rc_' AND p.nom < 'rc\`' AND instr(e.proprietes, ?) > 0 ORDER BY p.temps`).all(JSON.stringify(String(rc))) ?? [];
  const paiements = rcEvts.filter((e) => PAIEMENTS.includes(e.nom));
  const essai = rcEvts.find((e) => e.nom === 'rc_trial_started_event');
  return {
    formule: rcEvts.map((e) => e.formule).filter(Boolean).at(-1) ?? null,
    essai_le: essai?.jour ?? null,
    premier_paiement: paiements[0]?.jour ?? null, paiements: paiements.length,
    resilie_le: rcEvts.filter((e) => e.nom === 'rc_cancellation_event').at(-1)?.jour ?? null,
    // En millisecondes, pour « parti juste après son 1er débit » (Q-EW-69).
    essai_t: essai ? essai.temps * 1000 : null,
    premier_paiement_t: paiements[0] ? paiements[0].temps * 1000 : null,
    premier_paiement_apres_essai: paiements[0]?.nom === 'rc_trial_converted_event',
    paiements_t: paiements.map((e) => e.temps * 1000),
  };
}

// L'usage pendant l'essai, du début de l'essai au premier débit : jours actifs et tournées lancées, dans Mixpanel.
// null sans essai suivi d'un débit.
export function usagePendantEssai(mp, personne, a) {
  if (!mp || !a?.essai_t || !a.premier_paiement_t || !a.premier_paiement_apres_essai) return null;
  const debut = Math.floor(a.essai_t / 1000); const fin = Math.floor(a.premier_paiement_t / 1000);
  const r = mp.prepare(`SELECT count(DISTINCT jour) jours, sum(nom = 'Action-startRoute') tournees FROM propres
    WHERE utilisateur = ? AND a_exclure = '' AND ${PAS_USAGE} AND temps >= ? AND temps <= ?`).get(personne, debut, fin);
  return { jours_actifs: r?.jours ?? 0, tournees: r?.tournees ?? 0 };
}

// Q-EW-69 (fondateur, 23/11) : celui qui résilie juste après son 1er débit sans avoir utilisé l'app pendant l'essai a
// oublié l'essai ; on ne lui écrit rien. Celui qui l'a utilisée reçoit le même e-mail que les autres.
// « Juste après » : un seul débit, venu d'un essai, et l'arrêt moins de 48 h après lui.
export const SEUIL_PREMIER_DEBIT_H = 48;
export function departApresPremierDebit(a, tempsArret) {
  if (!a?.essai_t || !a.premier_paiement_t || !a.premier_paiement_apres_essai || !Number.isFinite(tempsArret)) return false;
  const ecart = tempsArret - a.premier_paiement_t;
  return a.paiements_t.filter((t) => t <= tempsArret).length === 1 && ecart >= 0 && ecart <= SEUIL_PREMIER_DEBIT_H * 3600000;
}
// « A utilisé l'app pendant l'essai » : au moins une tournée lancée, ou des événements d'usage sur 2 jours au moins
// (le jour de l'installation seul ne compte pas).
export const aUtiliseEssai = (essai) => Boolean(essai) && (essai.tournees >= 1 || essai.jours_actifs >= 2);

// BUG-EW-15 : un ancien utilisateur qui recrée un compte (nouvelle fiche, onboarding « pas fini ») n'est pas un nouveau
// venu : ni bienvenue, ni relance d'onboarding. Ancien = de l'usage, un essai ou un paiement au moins ANCIEN_JOURS jours
// avant l'inscription de la fiche (un nouveau peut installer l'app et ne donner son adresse que quelques jours après).
// Sans lien à Mixpanel ni date d'inscription, on ne sait pas : false, rien ne change.
export const ANCIEN_JOURS = 7;
export function ancienUtilisateur(d, user) {
  if (!d || d.lie === false || !user?.created_at) return false;
  const inscrit = new Date(user.created_at).getTime();
  if (!Number.isFinite(inscrit)) return false;
  return [d.usage?.premier_jour, d.abonnement?.essai_le, d.abonnement?.premier_paiement].filter(Boolean)
    .map((j) => new Date(`${j}T00:00:00Z`).getTime()).some((x) => inscrit - x >= ANCIEN_JOURS * JOUR);
}

// user : la fiche users de la personne, si on l'a ; sa réponse au questionnaire passe avant celle de Mixpanel.
export function dossierDe({ rc, sources, maintenant = new Date(), user = null }) {
  const personne = personneDe(sources, rc);
  const mp = sources.mixpanel;
  const t = maintenant.getTime();

  let questionnaire = questionnaireDeFiche(user);
  if (!questionnaire) {
    // Mixpanel en secours : la réponse d'avant l'envoi par l'app, ou une fiche sans elle (relevé de la nuit).
    const churn = mp?.prepare(`SELECT e.proprietes, p.jour FROM propres p JOIN evenements e ON e.id = p.id
      WHERE p.nom = 'Action-churn' AND p.a_exclure = '' AND p.utilisateur = ? ORDER BY p.temps DESC LIMIT 1`).get(personne);
    if (churn) {
      const p = JSON.parse(churn.proprietes);
      questionnaire = { raison: String(p.reason ?? '').split('.').pop() || 'other', texte: String(p.text ?? '').trim(), le: churn.jour, source: 'Mixpanel' };
    }
  }

  const ligne = sources.utilisateurs?.prepare('SELECT * FROM utilisateurs WHERE utilisateur = ?').get(personne) ?? null;
  const jours = (mp?.prepare(`SELECT DISTINCT jour FROM propres WHERE utilisateur = ? AND a_exclure = '' AND ${PAS_USAGE} ORDER BY jour`).all(personne) ?? []).map((r) => r.jour);
  const tournees = mp?.prepare(`SELECT count(*) n FROM propres WHERE utilisateur = ? AND a_exclure = '' AND nom = 'Action-startRoute'`).get(personne)?.n ?? 0;
  // Jours actifs par semaine, sur les 12 dernières semaines, la plus ancienne d'abord.
  const semaines = Array.from({ length: 12 }, (_, k) => {
    const debut = t - (12 - k) * 7 * JOUR; const fin = debut + 7 * JOUR;
    return jours.filter((j) => { const x = new Date(`${j}T12:00:00Z`).getTime(); return x >= debut && x < fin; }).length;
  });
  // Tout l'historique de la personne, rangé par zone de l'app (la table d'utilisateurs.py ne lit que six mois).
  const parNom = mp?.prepare(`SELECT nom, count(*) n FROM propres WHERE utilisateur = ? AND a_exclure = '' AND ${PAS_USAGE} GROUP BY nom`).all(personne) ?? [];
  const parZone = new Map();
  for (const { nom, n } of parNom) { const z = sources.zones?.get(nom); if (z) parZone.set(z, (parZone.get(z) ?? 0) + n); }
  const zones = ZONES.map((z) => ({ zone: z, n: parZone.get(z) ?? 0 }));
  const signaux = Object.entries(SIGNAUX).map(([nom, s]) => ({ nom, n: parNom.find((x) => x.nom === nom)?.n ?? 0, ...s }))
    .filter((x) => x.n >= x.min).map(({ nom, n, resume }) => ({ nom, n, resume }));
  const usage = {
    metier: ligne?.metier ?? null, premier_jour: jours[0] ?? ligne?.premier_jour ?? null,
    jours_actifs: jours.length, dernier_jour: jours.at(-1) ?? null, tournees, semaines, signaux,
    zones: zones.filter((z) => z.n > 0).sort((a, b) => b.n - a.n), zones_jamais: zones.filter((z) => z.n === 0).map((z) => z.zone),
  };

  const abonnement = abonnementDe(mp, rc);
  const essai = usagePendantEssai(mp, personne, abonnement);
  const pays = mp?.prepare(`SELECT json_extract(e.proprietes, '$.mp_country_code') c, count(*) n FROM propres p JOIN evenements e ON e.id = p.id
    WHERE p.utilisateur = ? AND c IS NOT NULL GROUP BY c ORDER BY n DESC LIMIT 1`).get(personne)?.c ?? null;
  // Jusqu'où vont les données : la passe de nuit ajoute la veille ; plus d'un jour et demi de retard, elle a cassé.
  const a_jour = { base_jusqu_a: sources.fin ? new Date(sources.fin * 1000).toISOString() : null,
    en_retard: !sources.fin || t - sources.fin * 1000 > 36 * 3600000 };
  // lie : la personne est retrouvée dans Mixpanel (sinon son usage est vide parce qu'inconnu, pas parce qu'elle n'a rien fait).
  // Le parcours : onboarding, imports, tournées (INT-EW-69).
  const parcours = parcoursDe(mp, personne);
  return { rc, personne, lie: personne !== rc || jours.length > 0, pays, questionnaire, usage, abonnement, essai, parcours, a_jour, calcule_le: date(t) };
}

const depuis = (d, maintenant) => (d.usage.dernier_jour ? Math.round((maintenant - new Date(`${d.usage.dernier_jour}T12:00:00Z`).getTime()) / JOUR) : null);

function tendance(s) {
  const actives = s.filter((n) => n > 0).length;
  const fin = s.slice(-3).reduce((a, b) => a + b, 0);
  if (!actives) return 'aucune activité sur 12 semaines';
  if (!fin) return `actif ${actives} semaine${actives > 1 ? 's' : ''} sur 12, puis plus rien`;
  return `actif ${actives} semaine${actives > 1 ? 's' : ''} sur 12, encore actif ces 3 dernières semaines`;
}

// La piste de question du résumé, pour le fondateur (en français) : celle de sa réponse au questionnaire, sinon celle du
// problème vu, sinon la question ouverte.
const QUESTIONS = { tooExpensive: "Pour quel prix, ou avec quoi de plus, l'app vous aurait-elle paru valoir le coup ?",
      dontNeedAnymore: "Est-ce votre façon de travailler qui a changé, ou l'app qui ne collait plus à vos tournées ?",
      noNeedOfPremiumFeature: "Qu'est-ce qui vous aurait fait garder l'abonnement ?", missingFeatures: 'Quelle fonction vous a le plus manqué ?',
      tooBuggy: 'Quel problème vous a le plus gêné ? Je veux le corriger.', tooSlow: "À quel moment l'app était-elle trop lente ?",
      difficultToUse: "À quel moment l'app vous a-t-elle paru compliquée ?", other: "Si vous avez une minute : qu'est-ce qui vous a fait partir ?",
      probleme: 'Est-ce ce problème qui vous a arrêté, ou autre chose ?',
      jamais_demarre: "Qu'est-ce qui vous a manqué pour partir en tournée avec l'app ?" };
// Les erreurs qui disent quelque chose de son expérience, et à partir de combien de fois.
export const SIGNAUX = {
  'Event-ImportExcelError': { min: 1, resume: 'import d’un fichier en échec' },
  'Event-ImportCsvError': { min: 1, resume: 'import d’un fichier en échec' },
  'Event-ImportGsheetError': { min: 1, resume: 'import de Google Sheets en échec' },
  'Event-geocoderError': { min: 5, resume: 'adresses non trouvées' },
  'contacts.contactbookIssue': { min: 3, resume: 'contacts du téléphone illisibles' },
  'Event-emptyMapState': { min: 3, resume: 'carte restée vide' },
};

// La question : celle de sa réponse au questionnaire, sinon celle du problème vu, sinon la question ouverte.
// Une réponse au questionnaire de plus de 60 jours ne parle plus de ce départ : elle n'est pas citée.
export const QUESTIONNAIRE_JOURS = 60;
export const reponseRecente = (d) => Boolean(d.questionnaire) && (!d.questionnaire.le || !d.calcule_le
  || (new Date(d.calcule_le) - new Date(d.questionnaire.le)) <= QUESTIONNAIRE_JOURS * JOUR);

// Sans réponse, la question part du plus grand écart aux gens du même métier (INT-EW-71) : un import raté, le problème ;
// une tournée jamais démarrée, ce qui a manqué pour partir.
const QUESTION_ECART = { import: 'probleme', demarrage_payant: 'jamais_demarre', demarrage_essai: 'jamais_demarre' };
export function cleQuestion(d) {
  if (d.questionnaire && reponseRecente(d)) return QUESTIONS[d.questionnaire.raison] ? d.questionnaire.raison : 'other';
  const ecart = ecartsDe(d).find((e) => QUESTION_ECART[e.id] && (e.id !== 'import' || d.usage.signaux.length));
  if (ecart) return QUESTION_ECART[ecart.id];
  return d.usage.signaux.length ? 'probleme' : 'other';
}


// Le résumé pour écrire, en français pour le fondateur, sans aucune coordonnée.
export function resumer(d, maintenant = new Date(`${d.calcule_le}T12:00:00Z`)) {
  const faits = [];
  const u = d.usage; const a = d.abonnement;
  const etapes = direParcours(d.parcours);
  if (u.metier && !d.parcours?.onboarding?.metier) faits.push(`Métier déclaré : ${u.metier}.`);
  faits.push(...etapes);
  // Les écarts aux gens du même métier, le plus grand d'abord, chacun avec sa source (INT-EW-71).
  const ecarts = ecartsDe(d);
  if (a.premier_paiement) faits.push(`Abonné ${a.formule ?? ''} depuis le ${jj(a.premier_paiement)} : ${a.paiements} paiement${a.paiements > 1 ? 's' : ''}${a.resilie_le ? `, résilié le ${jj(a.resilie_le)}` : ''}.`.replace('  ', ' '));
  if (u.jours_actifs || u.tournees) faits.push(`${u.tournees} tournées lancées, ${u.jours_actifs} jours actifs depuis le ${jj(u.premier_jour)}${u.zones.length ? ` ; surtout ${u.zones.slice(0, 3).map((z) => z.zone).join(', ')}` : ''}.`);
  if (u.zones_jamais.length) faits.push(`Jamais utilisé : ${u.zones_jamais.join(', ')}.`);
  if (u.signaux.length) faits.push(`Problèmes vus : ${u.signaux.map((x) => `${x.resume} (${x.n} fois)`).join(', ')}.`);
  if (a.paiements >= 2 && u.dernier_jour && a.resilie_le && (new Date(a.resilie_le) - new Date(u.dernier_jour)) > 45 * JOUR) {
    faits.push(`A continué de payer sans ouvrir l'app : dernier jour actif le ${jj(u.dernier_jour)}, résilié le ${jj(a.resilie_le)}.`);
  }
  const j = depuis(d, maintenant.getTime());
  faits.push(`Activité : ${tendance(u.semaines)}${j !== null ? ` (plus rien depuis ${j} jours)` : ''}.`.replace(' (plus rien depuis 0 jours)', ''));
  if (d.questionnaire) faits.push(`Questionnaire de départ (${[jj(d.questionnaire.le), d.questionnaire.source ? `source : ${d.questionnaire.source}` : ''].filter(Boolean).join(', ')}) : ${RAISONS[d.questionnaire.raison] ?? d.questionnaire.raison}${d.questionnaire.texte ? ` ; il a écrit « ${d.questionnaire.texte} »` : ''}.`);
  else faits.push('Pas de réponse au questionnaire de départ.');
  faits.push(...ecarts.map(direEcart));
  return { faits, ecarts: ecarts.map((e) => ({ id: e.id, ecart: e.ecart, source: `${e.repere.brique} ${e.repere.conclusion}` })), question: QUESTIONS[cleQuestion(d)], semaines: u.semaines, pays: d.pays, a_jour: direAJour(d.a_jour) };
}

const heureParis = (iso) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  .format(new Date(iso)).replace(' ', ' à ').replace(':', ' h ');
// Ce que le fondateur lit en tête du dossier.
export function direAJour(a) {
  if (!a?.base_jusqu_a) return { texte: 'Base Mixpanel absente : dossier vide.', en_retard: true };
  return { texte: `Données jusqu'au ${heureParis(a.base_jusqu_a)}${a.en_retard ? ' : la mise à jour de nuit est en retard.' : '.'}`, en_retard: Boolean(a.en_retard) };
}

