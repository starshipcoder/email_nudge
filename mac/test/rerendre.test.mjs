// EW-95 : un modèle d'e-mail changé refait le texte des e-mails déjà préparés, sauf ceux modifiés à la main.
// Base en mémoire, données inventées, sans réseau : rien n'est envoyé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire, suivi } from '../suivi.mjs';
import { MODELES, rendre } from '../modeles.mjs';
import { actionDe, actionBienvenue } from '../preparer.mjs';
import { remettreAJour, texteDuModele } from '../rerendre.mjs';

const T = new Date('2026-12-07T10:00:00Z');
const SIG = 'Signature inventée';
const reglages = { id: 'general', signature: SIG, envois_coupes: true, a_blanc: true };

// Change un modèle le temps d'un test, puis le remet.
async function avecModele(nom, langue, nouveau, f) {
  const avant = MODELES[nom][langue];
  MODELES[nom][langue] = nouveau;
  try { await f(); } finally { MODELES[nom][langue] = avant; }
}

function bienvenueLivreur(id, langue = 'fr') {
  const { id: cle, ...champs } = actionBienvenue({ id, locale: langue, role: 'livreur', created_at: T.toISOString() }, { signature: SIG, maintenant: T });
  return { id: cle, ...champs };
}

test('un modèle change : la bienvenue prête suit, sa traduction française aussi', async () => {
  const fr = bienvenueLivreur('livreur1@exemple.test');
  const de = bienvenueLivreur('livreur2@exemple.test', 'de');
  assert.equal(fr.modele, 'bienvenue_livreur');
  const db = baseEnMemoire({ crm_reglages: [reglages], crm_actions: [fr, de] });
  const nouveau = ['Sujet corrigé', 'Bonjour,\n\nTexte corrigé.\n\n{{signature}}'];
  await avecModele('bienvenue_livreur', 'fr', nouveau, async () => {
    const r = await remettreAJour({ db, maintenant: T });
    assert.equal(r.refaites, 2);
    const a = db.donnees.crm_actions.get(fr.id);
    assert.equal(a.sujet, 'Sujet corrigé');
    assert.equal(a.corps, `Bonjour,\n\nTexte corrigé.\n\n${SIG}`);
    assert.equal(a.statut, 'prete');
    // L'allemand garde son texte, sa relecture française suit le nouveau modèle.
    const b = db.donnees.crm_actions.get(de.id);
    assert.equal(b.corps, de.corps);
    assert.equal(b.traduction_fr.corps, `Bonjour,\n\nTexte corrigé.\n\n${SIG}`);
    // Le journal dit combien, sans adresse.
    const journal = [...db.donnees.crm_journal.values()];
    assert.equal(journal.length, 1);
    assert.match(journal[0].quoi, /^2 e-mails préparés remis au texte actuel/);
    assert.doesNotMatch(JSON.stringify(journal), /exemple\.test/);
    // Une seconde passe ne refait rien.
    assert.equal((await remettreAJour({ db, maintenant: T })).refaites, 0);
  });
});

test('une action modifiée à la main, envoyée, ignorée ou expirée ne bouge pas', async () => {
  const base = bienvenueLivreur('a@exemple.test');
  const prete = { ...base, id: 'p' };
  const reportee = { ...base, id: 'r', statut: 'reportee' };
  const actions = [prete, reportee, ...['envoyee', 'ignoree', 'expiree', 'sans_envoi'].map((statut) => ({ ...base, id: statut, statut }))];
  const db = baseEnMemoire({ crm_reglages: [reglages], crm_actions: actions });
  // Le fondateur corrige le texte d'une action par la page : elle est marquée et la passe la laisse.
  const s = suivi(db, { maintenant: () => T });
  await s.modifierTexte('p', 'Mon sujet', 'Mon texte à moi');
  await avecModele('bienvenue_livreur', 'fr', ['Sujet corrigé', 'Neuf.\n\n{{signature}}'], async () => {
    const r = await remettreAJour({ db, maintenant: T });
    assert.equal(r.refaites, 1);
    assert.equal(db.donnees.crm_actions.get('p').corps, 'Mon texte à moi');
    assert.equal(db.donnees.crm_actions.get('r').corps, `Neuf.\n\n${SIG}`);
    for (const statut of ['envoyee', 'ignoree', 'expiree', 'sans_envoi']) assert.equal(db.donnees.crm_actions.get(statut).corps, base.corps);
  });
});

test('une traduction corrigée par le fondateur bloque la remise à jour, comme le texte', async () => {
  const de = { ...bienvenueLivreur('b@exemple.test', 'de'), a_retraduire: true };
  const db = baseEnMemoire({ crm_reglages: [reglages], crm_actions: [de] });
  await avecModele('bienvenue_livreur', 'de', ['Neu', 'Neu.\n\n{{signature}}'], async () => {
    assert.equal((await remettreAJour({ db, maintenant: T })).refaites, 0);
    assert.equal(db.donnees.crm_actions.get(de.id).corps, de.corps);
  });
});

test('le rappel de fin d’essai et la résiliation gardent leurs variables et suivent leur modèle', async () => {
  const user = { id: 'c@exemple.test', revenuecat_id: 'rcC', locale: 'fr' };
  const fin = new Date(T.getTime() + 40 * 3600000).toISOString();
  const { id: idE, ...essai } = actionDe({ type: 'essai_j2', fait: { fin, transaction: 'T1' }, user }, { tournees: () => 0, signature: SIG, maintenant: T });
  const dossier = { pays: 'FR', questionnaire: { raison: 'tooBuggy', texte: '', le: '2026-12-05' }, calcule_le: '2026-12-07',
    usage: { tournees: 0, zones: [], zones_jamais: [], signaux: [], jours_actifs: 3, semaines: Array(12).fill(0), premier_jour: '2026-11-28', dernier_jour: '2026-12-05' },
    abonnement: { paiements: 1, premier_paiement_t: 1 } };
  const { id: idR, ...resil } = actionDe({ type: 'resiliation', fait: { temps: T.getTime() - 30 * 3600000, transaction: 'P1', store: 'APP_STORE' }, user },
    { tournees: () => 0, signature: SIG, maintenant: T, dossierPour: () => dossier });
  assert.equal(essai.fin, fin);
  assert.equal(resil.suite, 'tooBuggy');
  // Sans changement de modèle, le texte refait est le même : rien n'est réécrit.
  assert.deepEqual(texteDuModele({ id: idE, ...essai }, SIG), { sujet: essai.sujet, corps: essai.corps });
  assert.equal(texteDuModele({ id: idR, ...resil }, SIG).corps, resil.corps);
  const db = baseEnMemoire({ crm_reglages: [reglages], crm_actions: [{ id: idE, ...essai }, { id: idR, ...resil, a_verifier: 'un point inventé' }] });
  assert.equal((await remettreAJour({ db, maintenant: T })).refaites, 0);
  await avecModele('essai_j2', 'fr', ['Fin {{jour_fin}}', 'Votre essai finit {{jour_fin}}.\n\n{{signature}}'], async () => {
    assert.equal((await remettreAJour({ db, maintenant: T })).refaites, 1);
    const a = db.donnees.crm_actions.get(idE);
    assert.equal(a.corps, `${rendre('essai_j2', 'fr', { jour_fin: a.sujet.slice(4), signature: SIG }).corps}`);
    // La résiliation garde son point à vérifier : seul le texte peut changer, jamais ce qui bloque l'envoi.
    assert.equal(db.donnees.crm_actions.get(idR).a_verifier, 'un point inventé');
  });
});

test('une action créée avant EW-95, sans ses variables, n’est pas touchée', async () => {
  const ancienne = { id: 'resiliation__x__P0', type: 'resiliation', statut: 'prete', langue: 'fr', sujet: 'Ancien', corps: 'Ancien texte' };
  const db = baseEnMemoire({ crm_reglages: [reglages], crm_actions: [ancienne] });
  const r = await remettreAJour({ db, maintenant: T });
  assert.deepEqual(r, { refaites: 0, sans_variables: 1 });
  assert.equal(db.donnees.crm_actions.get(ancienne.id).corps, 'Ancien texte');
});

test('rien sans signature, et aucun réglage n’est écrit', async () => {
  const db = baseEnMemoire({ crm_reglages: [{ id: 'general' }], crm_actions: [bienvenueLivreur('d@exemple.test')] });
  assert.equal((await remettreAJour({ db, maintenant: T })).refaites, 0);
  assert.deepEqual(db.donnees.crm_reglages.get('general'), { id: 'general' });
});
