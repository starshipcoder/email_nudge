// Les campagnes : écrire à un groupe d'utilisateurs de l'app, noter qui a répondu, relancer les autres
// (spec : hephaistos, notes/spec-crm-2026-11-21.md, § 3.2 et § 3.6, E6 et E7). Tout envoi passe par la porte d'envoi.
// Une campagne ne vise que des inscrits de l'app (essais, payants, actifs), jamais une liste venue d'ailleurs.
import { randomBytes } from 'node:crypto';
import { adressesArretees, cleUtilisateur } from './envoi.mjs';
import { HORS_PUBLIC, peutRecevoir, personne } from './regle.mjs';
import { CHAMPS_USERS, ligneUtilisateur } from './suivi.mjs';
import { LANGUES, langueCampagne, langueDePersonne } from './langues.mjs';

const JOUR = 86400000;
export const MAX_MEMBRES = 300;
const ARRETS = new Set(['envois coupés', 'plafond du jour', 'trop tôt']);

export const FILTRES_CAMPAGNE = {
  payants: (l) => l.etat === 'payant',
  essais: (l) => l.etat === 'essai',
  actifs_30j: (l, t) => ['payant', 'essai'].includes(l.etat) || Boolean(l.dernier_signe && t - new Date(l.dernier_signe).getTime() <= 30 * JOUR),
  // Les dix conversations (stratégie, 04/12) : les commerciaux arrivés depuis 6 mois qui paient ou sont restés.
  commerciaux_recents: (l, t) => ['field_sales', 'sales_director'].includes(l.role)
    && Boolean(l.inscrit_le && t - new Date(l.inscrit_le).getTime() <= 183 * JOUR)
    && (l.etat === 'payant' || Boolean(l.dernier_signe && t - new Date(l.dernier_signe).getTime() <= 30 * JOUR)),
  // Les commerciaux qui se servent vraiment de l'app (04/12) : la fiche Firebase ne le dit pas (son dernier signe est
  // souvent l'inscription, ses compteurs sont vides) ; l'usage vient de Mixpanel, par usageDe.
  commerciaux_actifs: (l) => ['field_sales', 'sales_director'].includes(l.role) && Boolean(l.rc),
  actifs_mixpanel: (l) => Boolean(l.rc),
  commerciaux_partis_essai: (l) => ['field_sales', 'sales_director'].includes(l.role) && Boolean(l.rc),
  // EW-98 (fondateur, 07/12) : les commerciaux qui ont lancé une tournée puis sont partis, pour leur demander pourquoi.
  commerciaux_partis: (l) => ['field_sales', 'sales_director'].includes(l.role) && Boolean(l.rc) && l.etat !== 'payant',
  // La version Entreprise (stratégie, rang 1 ; fondateur, 27/12) : les responsables commerciaux, pour trouver une équipe.
  responsables: (l) => l.role === 'sales_director',
  // Sa relance : les membres de la campagne aux responsables qui ont reçu l'e-mail et n'ont pas répondu (concernes).
  responsables_relance: (l) => l.role === 'sales_director',
};
// EW-104 : « commerciaux actifs » vise ce que son texte suppose, quelqu'un qui tourne en ce moment. Seuils réglés ensuite
// sur le rejeu de la vraie base (cadrage hephaistos research/etudes/cadrage-iris-email-contre-statut-2026-12-09.md).
export const ACTIF_DEPUIS_JOURS = 7;
export const TOURNEES_MIN = 1;
const actifDepuis = (jour, t, n) => Boolean(jour) && t - new Date(`${jour}T12:00:00Z`).getTime() <= n * JOUR;
// Les filtres qui demandent l'usage de Mixpanel : 2 jours actifs sur les 4 dernières semaines, ou payant et actif.
const FILTRES_USAGE = {
  commerciaux_actifs: (u, t) => Boolean(u) && (u.jours_4_semaines >= 2 || (u.payeur && u.jours_4_semaines >= 1))
    && actifDepuis(u.dernier_jour, t, ACTIF_DEPUIS_JOURS) && (u.tournees ?? 0) >= TOURNEES_MIN,
  // Tous métiers : au moins un jour actif sur 4 semaines, ou payant (la fiche Firebase sous-compte les deux).
  actifs_mixpanel: (u) => Boolean(u) && (u.jours_4_semaines >= 1 || u.payeur),
  // La seconde vague des dix conversations : un essai depuis 6 mois, pas payant, plus aucun jour actif sur 4 semaines.
  commerciaux_partis_essai: (u, t) => Boolean(u?.essai_le) && !u.payeur && u.jours_4_semaines === 0
    && t - new Date(`${u.essai_le}T12:00:00Z`).getTime() <= 183 * JOUR,
  // Au moins une tournée lancée, plus aucune ouverture depuis 30 jours, pas payant ; reliés à Mixpanel seulement.
  commerciaux_partis: (u, t) => Boolean(u) && u.lie !== false && u.tournees >= 1 && !u.payeur && Boolean(u.dernier_jour)
    && t - new Date(`${u.dernier_jour}T12:00:00Z`).getTime() > 30 * JOUR,
};
// Les filtres qui écartent qui a reçu un e-mail d'Iris depuis peu (en jours).
const SANS_EMAIL_DEPUIS = { commerciaux_partis: 14, responsables: 45 };
// Les filtres qui n'écrivent pas à qui a déjà répondu (fondateur, 08/12, EW-98) : ni à qui a rempli le questionnaire
// de départ de l'app (fiche users, sinon Mixpanel par usageDe), ni à qui a répondu à un e-mail d'Iris (fiche, message
// reçu, membre d'une campagne). La porte le relit avant l'envoi (envoi.mjs, envoyerAction).
export const SANS_REPONSE = new Set(['commerciaux_partis', 'responsables', 'responsables_relance']);
// Les filtres qui n'écrivent pas à qui attend déjà un e-mail d'une autre campagne (prêt ou reporté) : deux e-mails d'Iris
// à la suite (relecture du 27/12).
const SANS_AUTRE_CAMPAGNE = new Set(['responsables', 'responsables_relance']);
// La relance des responsables vise les membres envoyés depuis 7 jours au moins, sans réponse, de la campagne `responsables`.
export const RELANCE_RESPONSABLES_JOURS = 7;
export const CHAMPS_QUESTIONNAIRE = ['churn_survey_reason', 'churn_survey_answered_at'];
export const aReponduQuestionnaire = (u) => Boolean(u?.churn_survey_reason || u?.churn_survey_answered_at);

// EW-104 : le public d'une campagne se relit avant sa relance, avant chaque envoi et à chaque passe. Seul l'état se relit
// (abonnement, usage récent, métier), jamais la date d'entrée : `commerciaux_recents` ne fait sortir personne par l'âge
// de son inscription, `commerciaux_partis_essai` n'est pas relu sur l'usage (revenu dans l'app, il garde sa relance).
// L'abonnement des campagnes `payants` et `essais` reste relu par la porte, chez RevenueCat (envoi.mjs, gardeFouType).
const commercial = (l) => ['field_sales', 'sales_director'].includes(l.role);
const RELECTURE_ETAT = {
  actifs_30j: (l, t) => (FILTRES_CAMPAGNE.actifs_30j(l, t) ? null : 'ni abonné ni actif depuis 30 jours'),
  commerciaux_recents: (l, t) => (!commercial(l) ? 'plus commercial'
    : l.etat === 'payant' || Boolean(l.dernier_signe && t - new Date(l.dernier_signe).getTime() <= 30 * JOUR) ? null : 'ni payant ni actif depuis 30 jours'),
  commerciaux_actifs: (l) => (commercial(l) ? null : 'plus commercial'),
  commerciaux_partis_essai: (l) => (commercial(l) ? null : 'plus commercial'),
  // EW-98 : le texte suppose quelqu'un parti, qui ne paie pas.
  commerciaux_partis: (l) => (!commercial(l) ? 'plus commercial' : l.etat === 'payant' ? 'payant' : null),
  responsables: (l) => (l.role === 'sales_director' ? null : 'plus responsable commercial'),
  responsables_relance: (l) => (l.role === 'sales_director' ? null : 'plus responsable commercial'),
};
const RELECTURE_USAGE = {
  commerciaux_actifs: (u, t) => {
    if (!actifDepuis(u.dernier_jour, t, ACTIF_DEPUIS_JOURS)) return `aucun jour actif depuis ${ACTIF_DEPUIS_JOURS} jours`;
    if ((u.tournees ?? 0) < TOURNEES_MIN) return 'aucune tournée lancée';
    return FILTRES_USAGE.commerciaux_actifs(u, t) ? null : 'moins de 2 jours actifs sur 4 semaines';
  },
  actifs_mixpanel: (u, t) => (FILTRES_USAGE.actifs_mixpanel(u, t) ? null : 'aucun jour actif sur 4 semaines'),
  // EW-98 : revenu dans l'app ou devenu payant depuis la préparation, « Ça n'a pas collé » serait faux.
  commerciaux_partis: (u, t) => (u.payeur ? 'payant' : actifDepuis(u.dernier_jour, t, 30) ? 'revenu dans l’app depuis moins de 30 jours' : null),
};
// Usage illisible (personne non reliée, base Mixpanel en retard ou absente) : jamais d'expiration, un point à vérifier,
// que la porte retient ; la passe le lève seule quand l'usage redevient lisible, le fondateur par « C'est vérifié ».
export const RAISON_ILLISIBLE = 'usage illisible dans Mixpanel : le public de la campagne n’a pas pu être relu';
export { HORS_PUBLIC };
const usageLisible = (u) => Boolean(u) && u.lisible !== false;

const estTest = (nom) => /^TEST\b/.test(nom);
const membreId = (campagneId, userId) => `${campagneId}__${cleUtilisateur(userId)}`;

// Seule {{signature}} se remplace : un texte qui en attend une autre ne passe pas.
function rendreTexte(texte, signature) {
  const reste = String(texte).match(/\{\{(?!signature\}\})(\w*)\}\}/);
  if (reste) throw new Error(`Variable inconnue dans le texte : ${reste[1]} (seule {{signature}} existe).`);
  return String(texte).replaceAll('{{signature}}', signature);
}

export function verifierCampagne(brut) {
  const nom = String(brut.nom ?? '').trim();
  if (!nom || nom.length > 80) throw new Error('Le nom fait de 1 à 80 caractères.');
  if (!(brut.filtre in FILTRES_CAMPAGNE)) throw new Error('Choisir un filtre de la liste.');
  if (!['fr', 'en', 'toutes'].includes(brut.langue)) throw new Error('Choisir la langue du texte : fr ou en.');
  // « toutes » : un texte par langue de l'app, chacun reçoit le sien (EW-98) ; le français sert de sujet et de texte.
  const textes = brut.langue === 'toutes' ? verifierTextes(brut.textes) : null;
  const sujet = textes ? textes.fr.sujet : String(brut.sujet ?? '').trim();
  const corps = textes ? textes.fr.corps : String(brut.corps ?? '');
  if (!sujet || sujet.length > 150 || !corps.trim() || corps.length > 5000) throw new Error('Sujet (150 caractères) et texte (5 000) requis.');
  const avecRelance = brut.relance_apres_jours !== null && brut.relance_apres_jours !== undefined && brut.relance_apres_jours !== '';
  const relance = avecRelance ? Number(brut.relance_apres_jours) : null;
  // 3 jours au moins : la porte refuse deux e-mails à la même personne en moins de 72 h.
  if (avecRelance && (!Number.isInteger(relance) || relance < 3 || relance > 30)) throw new Error('La relance part de 3 à 30 jours après l’envoi.');
  const relanceSujet = String(brut.relance_sujet ?? '').trim();
  const relanceCorps = String(brut.relance_corps ?? '');
  if (avecRelance && (!relanceSujet || !relanceCorps.trim())) throw new Error('Une relance prévue demande son sujet et son texte.');
  if (avecRelance && textes) throw new Error('Une campagne dans toutes les langues part sans relance.');
  for (const t of [corps, relanceCorps, sujet, relanceSujet]) rendreTexte(t, 'x');
  // L'hypothèse de la campagne (INT-EW-75) : libre au brouillon, obligatoire pour préparer et envoyer (manqueHypothese).
  const hypo = Object.fromEntries(CHAMPS_HYPOTHESE.map(([k]) => [k, String(brut[k] ?? '').trim().slice(0, 500)]));
  if (hypo.lecture && !/^\d{4}-\d{2}-\d{2}$/.test(hypo.lecture)) throw new Error('La date de lecture s’écrit 2027-01-31.');
  return { nom, filtre: brut.filtre, langue: brut.langue, sujet, corps, relance_apres_jours: relance, relance_sujet: relanceSujet, relance_corps: relanceCorps, ...hypo, ...(textes ? { textes } : {}) };
}

function verifierTextes(brut) {
  if (!brut || typeof brut !== 'object') throw new Error('Une campagne dans toutes les langues demande un texte par langue.');
  return Object.fromEntries(LANGUES.map((l) => {
    const sujet = String(brut[l]?.sujet ?? '').trim();
    const corps = String(brut[l]?.corps ?? '');
    if (!sujet || sujet.length > 150 || !corps.trim() || corps.length > 5000) throw new Error(`Sujet (150 caractères) et texte (5 000) requis en ${l}.`);
    rendreTexte(sujet, 'x'); rendreTexte(corps, 'x');
    return [l, { sujet, corps }];
  }));
}

// Fondateur, 22/11 : chaque campagne écrit son hypothèse, sa mesure, son seuil et sa date de lecture avant de partir.
// Une campagne TEST en est dispensée.
export const CHAMPS_HYPOTHESE = [['hypothese', 'l’hypothèse'], ['mesure', 'la mesure'], ['seuil', 'le seuil'], ['lecture', 'la date de lecture']];
export function manqueHypothese(c) {
  if (estTest(c.nom ?? '')) return [];
  return CHAMPS_HYPOTHESE.filter(([k]) => !String(c[k] ?? '').trim()).map(([, nom]) => nom);
}
const exigerHypothese = (c) => {
  const manque = manqueHypothese(c);
  if (manque.length) throw new Error(`Avant de partir, la campagne doit écrire ${manque.join(', ')}.`);
};

export function campagnes(db, { porte, maintenant = () => new Date(), usageDe = null }) {
  async function lireCampagne(id) {
    const c = await db.lire('crm_campagnes', id);
    if (!c) throw new Error('Campagne introuvable.');
    return c;
  }
  async function membresDe(id) {
    return (await db.lister('crm_membres')).filter((m) => m.campagne_id === id);
  }
  // Qui a déjà répondu à un e-mail d'Iris, par clé d'utilisateur : la fiche, un message reçu, un membre « a répondu ».
  async function ontRepondu(fiches) {
    const cles = new Set([...fiches.values()].filter((f) => f.a_repondu_le).map((f) => f.id));
    for (const m of await db.lister('crm_messages')) if (m.sens === 'recu' && (m.cle || m.user_id)) cles.add(m.cle ?? cleUtilisateur(m.user_id));
    for (const m of await db.lister('crm_membres')) if (m.statut === 'repondu' && m.user_id) cles.add(cleUtilisateur(m.user_id));
    return cles;
  }
  // Les personnes visées, avec la langue de chacune : [{ id, langue }], triées. ecartes compte, à leur étape, ceux
  // qu'écarte une réponse déjà donnée (SANS_REPONSE).
  async function concernes(c, ecartes = { questionnaire: 0, repondu: 0 }) {
    const t = maintenant().getTime();
    const fiches = new Map((await db.lister('crm_fiches')).map((f) => [f.id, f]));
    const arretees = await adressesArretees(db, fiches.values());
    const toutes = c.langue === 'toutes';
    const sansReponse = SANS_REPONSE.has(c.filtre);
    const users = await db.lister('users', sansReponse ? [...CHAMPS_USERS, ...CHAMPS_QUESTIONNAIRE] : CHAMPS_USERS);
    const questionnaire = new Set(sansReponse ? users.filter(aReponduQuestionnaire).map((u) => u.id) : []);
    // La règle unique (regle.mjs) : ni désinscrit, ni adresse arrêtée, ni rebond, une adresse.
    let lignes = users.filter((u) => !peutRecevoir(personne({ userId: u.id, user: u, fiches, arretees }), 'campagne', maintenant())).map(ligneUtilisateur)
      .filter((l) => (estTest(c.nom) ? l.test : !l.test))
      .filter((l) => FILTRES_CAMPAGNE[c.filtre](l, t) && (toutes || langueCampagne(l.langue) === c.langue));
    if (sansReponse) {
      const repondus = await ontRepondu(fiches);
      lignes = lignes.filter((l) => {
        if (repondus.has(cleUtilisateur(l.id))) { ecartes.repondu += 1; return false; }
        if (questionnaire.has(l.id)) { ecartes.questionnaire += 1; return false; }
        return true;
      });
    }
    if (SANS_AUTRE_CAMPAGNE.has(c.filtre)) {
      const enAttente = new Set((await db.lister('crm_actions')).filter((a) => ['campagne', 'campagne_relance'].includes(a.type)
        && ['prete', 'reportee'].includes(a.statut) && a.user_id && a.campagne_id !== c.id).map((a) => cleUtilisateur(a.user_id)));
      lignes = lignes.filter((l) => !enAttente.has(cleUtilisateur(l.id)));
    }
    if (c.filtre === 'responsables_relance') {
      // La première campagne se retrouve par son filtre, pas par son nom ; une relance ne repart pas à qui l'a déjà eue ;
      // elle attend RELANCE_RESPONSABLES_JOURS après l'envoi (relecture du 27/12).
      const camps = await db.lister('crm_campagnes');
      const premiere = new Set(camps.filter((x) => x.filtre === 'responsables').map((x) => x.id));
      const relances = new Set(camps.filter((x) => x.filtre === 'responsables_relance' && x.id !== c.id).map((x) => x.id));
      const membres = await db.lister('crm_membres');
      const dejaRelances = new Set(membres.filter((m) => relances.has(m.campagne_id) && m.user_id).map((m) => cleUtilisateur(m.user_id)));
      const envoyes = new Set(membres.filter((m) => premiere.has(m.campagne_id) && m.statut === 'envoye' && m.user_id && m.envoye_le
        && t - new Date(m.envoye_le).getTime() >= RELANCE_RESPONSABLES_JOURS * JOUR).map((m) => cleUtilisateur(m.user_id)));
      lignes = lignes.filter((l) => envoyes.has(cleUtilisateur(l.id)) && !dejaRelances.has(cleUtilisateur(l.id)));
    }
    const delai = SANS_EMAIL_DEPUIS[c.filtre];
    if (delai) {
      // Un e-mail d'Iris parti depuis peu : la fiche garde le dernier envoi, les actions envoyées le confirment.
      const envoyees = new Map();
      for (const a of await db.lister('crm_actions')) {
        if (a.statut !== 'envoyee' || !a.user_id) continue;
        const le = new Date(a.envoye_le ?? a.maj_le ?? 0).getTime();
        const cle = cleUtilisateur(a.user_id);
        envoyees.set(cle, Math.max(envoyees.get(cle) ?? 0, le));
      }
      const recent = (l) => {
        const cle = cleUtilisateur(l.id);
        const dernier = Math.max(new Date(fiches.get(cle)?.dernier_envoi_le ?? 0).getTime() || 0, envoyees.get(cle) ?? 0);
        return dernier > 0 && t - dernier < delai * JOUR;
      };
      lignes = lignes.filter((l) => !recent(l));
    }
    let usage = new Map();
    if (FILTRES_USAGE[c.filtre]) {
      if (!usageDe) throw new Error('Ce filtre lit l’usage dans Mixpanel, absent ici.');
      usage = await usageDe(lignes.map((l) => l.rc));
      lignes = lignes.filter((l) => FILTRES_USAGE[c.filtre](usage.get(l.rc), t));
      // Le questionnaire que seul Mixpanel a vu (réponse d'avant l'envoi par l'app à la fiche).
      if (sansReponse) {
        lignes = lignes.filter((l) => {
          if (!usage.get(l.rc)?.questionnaire) return true;
          ecartes.questionnaire += 1;
          return false;
        });
      }
    }
    return lignes.map((l) => ({ id: l.id, langue: toutes
      ? langueDePersonne({ locale: l.langue, pays: usage.get(l.rc)?.pays, choix: fiches.get(cleUtilisateur(l.id))?.langue ?? null }).langue
      : c.langue })).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }
  // EW-104 : le verdict de chaque action (ou membre à relancer) : { hors: raison }, { illisible: true } ou null (dans le
  // public). lignes : les inscrits déjà lus, sinon chacun est lu. Un usage qui ne se lit pas ne fait jamais tomber l'appel.
  // usages : l'usage Mixpanel déjà lu pendant ce lot, par identifiant RevenueCat (la base ne change qu'au relevé de nuit) ;
  // l'inscrit, lui, est toujours relu.
  async function relirePublic(actions, lignes = null, usages = new Map()) {
    const t = maintenant().getTime();
    const filtres = new Map();
    for (const a of actions) {
      if (a.filtre || filtres.has(a.campagne_id)) continue;
      filtres.set(a.campagne_id, (await db.lire('crm_campagnes', a.campagne_id))?.filtre ?? null);
    }
    const filtreDe = (a) => a.filtre ?? filtres.get(a.campagne_id) ?? null;
    const lus = new Map();
    for (const a of actions) {
      if (lus.has(a.user_id)) continue;
      const u = lignes ? null : await db.lire('users', a.user_id);
      lus.set(a.user_id, lignes ? lignes.get(a.user_id) ?? null : u ? ligneUtilisateur(u) : null);
    }
    const rcs = [...new Set(actions.filter((a) => RELECTURE_USAGE[filtreDe(a)]).map((a) => lus.get(a.user_id)?.rc).filter(Boolean))];
    const manquants = rcs.filter((rc) => !usages.has(rc));
    if (manquants.length && usageDe) {
      try { const lu = await usageDe(manquants); for (const rc of manquants) usages.set(rc, lu.get(rc) ?? null); } catch { /* illisible */ }
    }
    const verdicts = new Map();
    for (const a of actions) {
      const filtre = filtreDe(a); const l = lus.get(a.user_id);
      // Inscrit introuvable ou filtre inconnu : la porte décide, comme avant.
      if (!l || !filtre) { verdicts.set(a, null); continue; }
      const etat = RELECTURE_ETAT[filtre]?.(l, t) ?? null;
      if (etat) { verdicts.set(a, { hors: etat }); continue; }
      if (!RELECTURE_USAGE[filtre]) { verdicts.set(a, null); continue; }
      const u = l.rc ? usages.get(l.rc) ?? null : null;
      if (!usageLisible(u)) { verdicts.set(a, { illisible: true }); continue; }
      const raison = RELECTURE_USAGE[filtre](u, t);
      verdicts.set(a, raison ? { hors: raison } : null);
    }
    return verdicts;
  }
  // Applique un verdict à une action prête ou reportée : expirée avec sa raison, un point à vérifier, ou ce point levé.
  async function appliquer(a, v) {
    const t = maintenant();
    if (v?.hors) {
      const raison = `${HORS_PUBLIC}${v.hors}`;
      await db.ecrire('crm_actions', a.id, { statut: 'expiree', raison, maj_le: t });
      await suivreMembre(a, { statut: 'bloquee', raison });
      return 'expiree';
    }
    if (v?.illisible) {
      // Déjà un point à vérifier, ou le fondateur a déjà vérifié ce point-là : rien ne change.
      if (a.a_verifier || a.verifie === RAISON_ILLISIBLE) return null;
      await db.ecrire('crm_actions', a.id, { a_verifier: RAISON_ILLISIBLE, maj_le: t });
      return 'a_verifier';
    }
    if (a.a_verifier === RAISON_ILLISIBLE) {
      await db.ecrire('crm_actions', a.id, { a_verifier: null, maj_le: t });
      return 'levee';
    }
    return null;
  }
  // Après un envoi : le membre suit l'action.
  async function suivreMembre(action, r) {
    const id = membreId(action.campagne_id, action.user_id);
    const t = maintenant();
    // Seul un vrai envoi compte : un envoi à blanc ne fait pas un membre « envoyé », donc pas de relance (audit du 22/11).
    if (r.statut === 'envoye') {
      await db.ecrire('crm_membres', id, action.type === 'campagne' ? { statut: 'envoye', envoye_le: t } : { statut: 'relance', relance_le: t });
    } else if (r.statut === 'bloquee' && !ARRETS.has(r.raison) && !/^(réglage manquant|à vérifier)/.test(r.raison) && action.type === 'campagne') {
      await db.ecrire('crm_membres', id, { statut: 'exclu', raison_exclusion: r.raison });
    }
  }

  return {
    async liste() {
      const membres = await db.lister('crm_membres');
      return (await db.lister('crm_campagnes')).map((c) => {
        const ms = membres.filter((m) => m.campagne_id === c.id);
        const n = (s) => ms.filter((m) => s.includes(m.statut)).length;
        return { ...c, nb_membres: ms.length, nb_envoyes: n(['envoye', 'repondu', 'relance']), nb_repondus: n(['repondu']), nb_relances: n(['relance']) };
      }).sort((a, b) => String(b.cree_le ?? '').localeCompare(String(a.cree_le ?? '')));
    },
    async une(id) {
      const membres = (await membresDe(id)).sort((a, b) => a.user_id.localeCompare(b.user_id));
      const n = (st) => membres.filter((m) => st.includes(m.statut)).length;
      return { ...(await lireCampagne(id)), membres, nb_envoyes: n(['envoye', 'repondu', 'relance']), nb_repondus: n(['repondu']) };
    },
    async creer(brut) {
      const champs = verifierCampagne(brut);
      const t = maintenant();
      const id = `c${t.getTime().toString(36)}${randomBytes(3).toString('hex')}`;
      await db.creer('crm_campagnes', id, { ...champs, statut: 'brouillon', cree_le: t, maj_le: t });
      return id;
    },
    async modifier(id, brut) {
      const c = await lireCampagne(id);
      if (c.statut !== 'brouillon') throw new Error('Seul un brouillon se modifie.');
      // Les textes par langue ne s'écrivent pas dans la page : ils sont gardés.
      await db.ecrire('crm_campagnes', id, { ...verifierCampagne({ ...brut, textes: brut.textes ?? c.textes }), maj_le: maintenant() });
      return this.une(id);
    },
    // Le même compte pour une campagne pas encore écrite dans la base (script de comptage, en lecture seule).
    // ecartes : combien une réponse déjà donnée a retirés (questionnaire de départ, réponse à un e-mail d'Iris).
    async apercuDe(brut) {
      const ecartes = { questionnaire: 0, repondu: 0 };
      const vises = await concernes(verifierCampagne(brut), ecartes);
      const langues = {};
      for (const v of vises) langues[v.langue] = (langues[v.langue] ?? 0) + 1;
      return { membres: vises.length, langues, ecartes };
    },
    async apercu(id) {
      const vises = await concernes(await lireCampagne(id));
      const langues = {};
      for (const v of vises) langues[v.langue] = (langues[v.langue] ?? 0) + 1;
      return { membres: vises.length, ids: vises.map((v) => v.id), langues };
    },
    // Fige les membres et crée une action par membre, avec la signature des réglages.
    async preparer(id) {
      const c = await lireCampagne(id);
      if (!['brouillon', 'en_preparation'].includes(c.statut)) throw new Error('Seul un brouillon se prépare.');
      exigerHypothese(c);
      await db.ecrire('crm_campagnes', id, { statut: 'en_preparation', maj_le: maintenant() });
      const { signature } = (await db.lire('crm_reglages', 'general')) ?? {};
      if (!signature) throw new Error('Régler la signature d’abord.');
      const vises = await concernes(c);
      const ids = vises.map((v) => v.id);
      if (!ids.length) throw new Error('Personne n’est concerné.');
      if (ids.length > MAX_MEMBRES) throw new Error(`Plus de ${MAX_MEMBRES} personnes : trop pour l’offre gratuite de Resend.`);
      const t = maintenant();
      const rendu = { sujet: rendreTexte(c.sujet, signature), corps: rendreTexte(c.corps, signature),
        relance_sujet: c.relance_apres_jours ? rendreTexte(c.relance_sujet, signature) : null, relance_corps: c.relance_apres_jours ? rendreTexte(c.relance_corps, signature) : null,
        ...(c.textes ? { textes: Object.fromEntries(Object.entries(c.textes).map(([l, x]) => [l, { sujet: rendreTexte(x.sujet, signature), corps: rendreTexte(x.corps, signature) }])) } : {}) };
      // Reprenable : une préparation coupée en route se relance, ce qui existe déjà est gardé tel quel.
      const deja = (erreur) => { if (!/existe déjà/.test(String(erreur?.message))) throw erreur; };
      for (const { id: userId, langue } of vises) {
        const cle = cleUtilisateur(userId);
        // Dans toutes les langues : le texte de la sienne, et la traduction française pour relire.
        const texte = rendu.textes ? rendu.textes[langue] : rendu;
        const traduction = rendu.textes && langue !== 'fr' ? { traduction_fr: rendu.textes.fr } : {};
        await db.creer('crm_membres', membreId(id, userId), { campagne_id: id, user_id: userId, statut: 'a_envoyer' }).catch(deja);
        await db.creer('crm_actions', `campagne__${cle}__${id}`, { type: 'campagne', campagne_id: id, user_id: userId, statut: 'prete', filtre: c.filtre,
          sujet: texte.sujet, corps: texte.corps, langue, ...traduction, echeance: new Date(t.getTime() + 30 * JOUR), cree_le: t }).catch(deja);
      }
      await db.ecrire('crm_campagnes', id, { statut: 'preparee', rendu, prepare_le: t, maj_le: t });
      return { membres: ids.length };
    },
    // Envoie les prêtes jusqu'au plafond ; le reste partira au prochain clic.
    async envoyer(id) {
      const c = await lireCampagne(id);
      if (!['preparee', 'en_cours'].includes(c.statut)) throw new Error('Campagne ni préparée ni en cours.');
      exigerHypothese(c);
      const pretes = (await db.lister('crm_actions')).filter((a) => a.campagne_id === id && a.type === 'campagne' && a.statut === 'prete')
        .sort((a, b) => a.id.localeCompare(b.id));
      let envoyes = 0; let bloques = 0; let restants = 0; let horsPublic = 0;
      // EW-104 : le public est relu avant d'envoyer ; hors public, l'action expire ; usage illisible, elle attend sa vérification.
      // BUG-EW-25 : il se relit encore juste avant chaque envoi, dans la porte : qui en sort pendant le lot ne reçoit rien.
      const usages = new Map();
      const verdicts = await relirePublic(pretes, null, usages);
      for (const [i, a] of pretes.entries()) {
        const v = verdicts.get(a);
        if (v?.hors) { await appliquer(a, v); bloques += 1; horsPublic += 1; continue; }
        if (v?.illisible && a.verifie !== RAISON_ILLISIBLE) { await appliquer(a, v); bloques += 1; continue; }
        if (!v && a.a_verifier === RAISON_ILLISIBLE) await appliquer(a, null);
        const r = await porte.envoyerAction(a.id, { relirePublic: async () => (await relirePublic([a], null, usages)).get(a) });
        await suivreMembre(a, r);
        if (String(r.raison ?? '').startsWith(HORS_PUBLIC)) horsPublic += 1;
        if (r.statut === 'envoye') envoyes += 1;
        else if (r.statut === 'a_blanc') { envoyes += 1; continue; }
        else if (r.statut === 'bloquee' && (ARRETS.has(r.raison) || /^réglage manquant/.test(r.raison))) {
          if (r.raison === 'trop tôt') { restants += 1; continue; }
          restants += pretes.length - i;
          break;
        } else bloques += 1;
      }
      await db.ecrire('crm_campagnes', id, { statut: 'en_cours', maj_le: maintenant() });
      return { envoyes, bloques, restants, ...(horsPublic ? { hors_public: horsPublic } : {}) };
    },
    // Envoi d'une relance (depuis Aujourd'hui) : son public relu, par la porte, puis le membre suit. L'essai à l'adresse
    // de test ne touche pas la personne : il ne relit rien.
    async envoyerUne(actionId, options) {
      const a = await db.lire('crm_actions', actionId);
      const usages = new Map();
      const relire = a?.campagne_id && options?.canal !== 'test_moi';
      if (relire && ['prete', 'reportee'].includes(a.statut)) {
        const v = (await relirePublic([a], null, usages)).get(a);
        if (v?.hors) { await appliquer(a, v); return { statut: 'bloquee', raison: `${HORS_PUBLIC}${v.hors}` }; }
        await appliquer(a, v);
      }
      const r = await porte.envoyerAction(actionId, relire ? { ...options, relirePublic: async () => (await relirePublic([a], null, usages)).get(a) } : options);
      if (a?.campagne_id && options?.canal !== 'test_moi') await suivreMembre(a, r);
      return r;
    },
    async repondu(id, userId) {
      const m = await db.lire('crm_membres', membreId(id, userId));
      if (!m) throw new Error('Pas membre de cette campagne.');
      const t = maintenant();
      await db.ecrire('crm_membres', membreId(id, userId), { statut: 'repondu', repondu_le: t });
      await db.ecrire('crm_fiches', cleUtilisateur(userId), { user_id: userId, a_repondu_le: t, maj_le: t });
      const relance = await db.lire('crm_actions', `campagne_relance__${cleUtilisateur(userId)}__${id}`);
      if (relance && ['prete', 'reportee'].includes(relance.statut)) await db.ecrire('crm_actions', relance.id, { statut: 'ignoree', raison: 'a répondu', maj_le: t });
      return true;
    },
    async clore(id) {
      await lireCampagne(id);
      await db.ecrire('crm_campagnes', id, { statut: 'close', maj_le: maintenant() });
      return true;
    },
    // À chaque passe : une relance par membre envoyé depuis le délai, sans réponse. Rend le nombre créé.
    async relances() {
      const t = maintenant();
      const ouvertes = (await db.lister('crm_campagnes')).filter((c) => c.statut === 'en_cours' && c.relance_apres_jours && c.rendu?.relance_corps);
      if (!ouvertes.length) return 0;
      const membres = await db.lister('crm_membres');
      const existantes = new Set((await db.lister('crm_actions')).filter((a) => a.type === 'campagne_relance').map((a) => a.id));
      let n = 0;
      for (const c of ouvertes) {
        const dus = membres.filter((x) => x.campagne_id === c.id && x.statut === 'envoye' && x.envoye_le
          && t.getTime() - new Date(x.envoye_le).getTime() >= c.relance_apres_jours * JOUR
          && !existantes.has(`campagne_relance__${cleUtilisateur(x.user_id)}__${c.id}`));
        if (!dus.length) continue;
        // EW-104 : hors public, pas de relance ; usage illisible, elle se crée avec un point à vérifier.
        const verdicts = await relirePublic(dus.map((m) => ({ campagne_id: c.id, user_id: m.user_id, filtre: c.filtre })));
        for (const [m, v] of verdicts) {
          if (v?.hors) continue;
          try {
            await db.creer('crm_actions', `campagne_relance__${cleUtilisateur(m.user_id)}__${c.id}`, { type: 'campagne_relance', campagne_id: c.id,
              user_id: m.user_id, statut: 'prete', filtre: c.filtre, sujet: c.rendu.relance_sujet, corps: c.rendu.relance_corps, langue: c.langue,
              echeance: new Date(t.getTime() + 7 * JOUR), cree_le: t, ...(v?.illisible ? { a_verifier: RAISON_ILLISIBLE } : {}) });
            n += 1;
          } catch { /* déjà là */ }
        }
      }
      return n;
    },
    // EW-104 : à chaque passe, après les relances, le public des actions de campagne prêtes ou reportées est relu.
    // simuler : le rejeu, qui compte ce que la passe ferait sans rien écrire (rejouer-public.mjs).
    async relire({ simuler = false } = {}) {
      const ouvertes = (await db.lister('crm_actions'))
        .filter((a) => ['campagne', 'campagne_relance'].includes(a.type) && ['prete', 'reportee'].includes(a.statut));
      const sortie = { relues: ouvertes.length, expirees: 0, a_verifier: 0, levees: 0 };
      if (!ouvertes.length) return sortie;
      const lignes = new Map((await db.lister('users', CHAMPS_USERS)).map(ligneUtilisateur).map((l) => [l.id, l]));
      const raisons = {};
      const aBlanc = (a, v) => (v?.hors ? 'expiree' : v?.illisible ? (a.a_verifier || a.verifie === RAISON_ILLISIBLE ? null : 'a_verifier')
        : a.a_verifier === RAISON_ILLISIBLE ? 'levee' : null);
      for (const [a, v] of await relirePublic(ouvertes, lignes)) {
        const fait = simuler ? aBlanc(a, v) : await appliquer(a, v);
        if (fait === 'expiree') { sortie.expirees += 1; raisons[v.hors] = (raisons[v.hors] ?? 0) + 1; }
        if (fait === 'a_verifier') sortie.a_verifier += 1;
        if (fait === 'levee') sortie.levees += 1;
      }
      return { ...sortie, ...(sortie.expirees ? { raisons } : {}) };
    },
  };
}
