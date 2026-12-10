// EW-105 (fondateur, 09/12) : « un seul e-mail, sans offre, à chaque abonné payé qui résilie ». La suite Boxy (une autre
// app, moins chère) ne s'écrit plus dans l'e-mail de résiliation ; l'essai annulé la garde. Données inventées, sans réseau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire } from '../suivi.mjs';
import { suiteDepart, suiteEssai, texteDe, texteDepart, texteEssaiAnnule } from '../modeles.mjs';
import { LANGUES as LANGUES_DEPART } from '../langues.mjs';
import { actionDe } from '../preparer.mjs';
import { cleUtilisateur, offreDansDepart, porteEnvoi } from '../envoi.mjs';

const T = new Date('2026-12-09T10:00:00Z');
const SIG = 'Signature inventée';
const OFFRE = /boxy|apps\.apple\.com/i;
// Ce que la passe et la page rendent pour une résiliation et un essai annulé (le texte se rend depuis le modèle).
const brouillonDepart = (d, l, sig, { store }) => texteDepart(suiteDepart(d, store), l, sig);
const brouillonEssaiAnnule = (d, l, sig, { store }) => texteEssaiAnnule(suiteEssai(d, store), l, sig);
const livreurTropCher = { questionnaire: { raison: 'tooExpensive', texte: '', le: '2026-12-05' }, calcule_le: '2026-12-08', pays: 'FR',
  usage: { metier: 'livreur', tournees: 4, zones: [], zones_jamais: [], signaux: [], jours_actifs: 5, semaines: Array(12).fill(0), premier_jour: '2026-11-01', dernier_jour: '2026-12-05' },
  abonnement: { paiements: 3, premier_paiement_t: 1 } };

test('un livreur de l’App Store qui résilie parce que c’est trop cher ne reçoit aucune offre, dans aucune langue', () => {
  assert.equal(suiteDepart(livreurTropCher, 'APP_STORE'), 'gratuit');
  for (const l of LANGUES_DEPART) {
    const b = brouillonDepart(livreurTropCher, l, SIG, { store: 'APP_STORE' });
    assert.doesNotMatch(`${b.sujet}\n${b.corps}\n${b.traduction_fr?.corps ?? ''}`, OFFRE, l);
  }
  assert.match(brouillonDepart(livreurTropCher, 'fr', SIG, { store: 'APP_STORE' }).corps, /La version gratuite reste à vous/);
  // L'essai annulé n'est pas une résiliation payée : sa suite Boxy reste.
  assert.match(brouillonEssaiAnnule(livreurTropCher, 'fr', SIG, { store: 'APP_STORE' }).corps, /Boxy/);
});

test('aucune suite possible ne met d’offre dans la résiliation', () => {
  for (const suite of [null, 'boxy', 'gratuit', 'dontNeedAnymore', 'missingFeatures', 'tooBuggy', 'tooSlow', 'difficultToUse']) {
    for (const l of LANGUES_DEPART) assert.doesNotMatch(JSON.stringify(texteDepart(suite, l, SIG)), OFFRE, `${suite} ${l}`);
  }
});

test('la passe prépare la résiliation sans offre et garde la suite « gratuit »', () => {
  const user = { id: 'livreur@exemple.test', revenuecat_id: 'rcL', locale: 'fr' };
  const action = actionDe({ type: 'resiliation', fait: { temps: T.getTime() - 30 * 3600000, transaction: 'P1', store: 'APP_STORE' }, user },
    { tournees: () => 4, maintenant: T, dossierPour: () => livreurTropCher });
  assert.equal(action.suite, 'gratuit');
  assert.doesNotMatch(texteDe(action, SIG).corps, OFFRE);
});

test('une résiliation déjà prête avec l’offre se rend sans elle, sauf si le fondateur l’a modifiée', () => {
  const ancienCorps = `Bonjour,\n\nmerci.\n\nNotre app Boxy, faite pour les livreurs : https://apps.apple.com/app/id0\n\n${SIG}`;
  const prete = { id: 'resiliation__a__P1', type: 'resiliation', statut: 'prete', langue: 'de', suite: 'boxy', sujet: 'Ihr Easy Way Abo', corps: ancienCorps,
    traduction_fr: { sujet: 'Votre abonnement Easy Way', corps: ancienCorps } };
  const a = texteDe(prete, SIG);
  assert.doesNotMatch(`${a.corps}\n${a.traduction_fr.corps}`, OFFRE);
  assert.match(a.traduction_fr.corps, /La version gratuite reste à vous/);
  assert.equal(offreDansDepart({ ...prete, ...a }), false);
  const main = { ...prete, id: 'resiliation__b__P2', modifie_a_la_main: true };
  assert.equal(texteDe(main, SIG).corps, ancienCorps);
  assert.equal(offreDansDepart({ ...main, ...texteDe(main, SIG) }), true);
});

test('la porte refuse une résiliation qui porte encore l’offre, sans la fermer : corrigée, elle repart', async () => {
  const REGLAGES = { id: 'general', envois_coupes: false, a_blanc: false, expediteur: 'Iris <bonjour@exemple.test>', repondre_a: 'moi@exemple.test', adresse_test: 'test@exemple.test' };
  const u = { id: 'ana@exemple.test', revenuecat_id: 'rcA', locale: 'fr' };
  const corps = 'Bonjour,\n\nNotre app Boxy fait les mêmes tournées pour moins cher.\n\nS';
  const db = baseEnMemoire({ crm_reglages: [REGLAGES], users: [u], crm_fiches: [{ id: cleUtilisateur(u.id) }],
    crm_actions: [{ id: 'resiliation__a', type: 'resiliation', user_id: u.id, statut: 'prete', sujet: 's', corps, modifie_a_la_main: true }] });
  const envoyes = [];
  const futur = new Date(T.getTime() + 10 * 86400000).toISOString();
  const porte = porteEnvoi({ db, maintenant: () => T,
    lireRevenueCat: async () => ({ subscriber: { subscriptions: { p: { period_type: 'normal', expires_date: futur, unsubscribe_detected_at: T.toISOString() } } } }),
    envoyerResend: async (m) => { envoyes.push(m); return { id: 'r1' }; } });
  assert.equal(offreDansDepart({ type: 'resiliation', corps }), true);
  assert.equal(offreDansDepart({ type: 'essai_annule', corps }), false);
  assert.deepEqual(await porte.envoyerAction('resiliation__a'), { statut: 'bloquee', raison: 'offre dans l’e-mail de départ' });
  assert.equal(envoyes.length, 0);
  assert.equal(db.donnees.crm_actions.get('resiliation__a').statut, 'prete');
  await db.ecrire('crm_actions', 'resiliation__a', { corps: 'Bonjour,\n\nQu’est-ce qui vous a fait arrêter ?\n\nS' });
  assert.equal((await porte.envoyerAction('resiliation__a')).statut, 'envoye');
});

test('deux résiliations prêtes pour la même personne : une seule part, jamais aucune (relecture du 12/12)', async () => {
  const { peutRecevoir, personne } = await import('../regle.mjs');
  const u = { id: 'ana@exemple.test', revenuecat_id: 'rcA' };
  const a1 = { id: 'resiliation__x__P1', type: 'resiliation', user_id: u.id, statut: 'prete' };
  const a2 = { id: 'resiliation__x__P2', type: 'resiliation', user_id: u.id, statut: 'prete' };
  const juger = (action, actions) => peutRecevoir(personne({ userId: u.id, user: u, fiches: new Map(), arretees: new Set(), actions, action }), 'resiliation', T);
  assert.equal(juger(a1, [a1, a2]), null);
  assert.equal(juger(a2, [a1, a2]), 'déjà écrit à son départ');
  assert.equal(juger(a1, [a1, { ...a2, statut: 'expiree' }]), null);
  assert.equal(juger(a2, [{ ...a1, statut: 'envoyee' }, a2]), 'déjà écrit à son départ');
  // À la préparation, une résiliation existante suffit (Q-EW-63).
  assert.equal(juger(null, [{ ...a1, statut: 'expiree' }]), 'déjà écrit à son départ');
});
