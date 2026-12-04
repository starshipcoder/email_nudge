import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire } from '../suivi.mjs';
import { envoisAuto } from '../auto.mjs';

const T0 = new Date('2026-12-04T10:00:00Z');
const OK = { plaintes: 0, rebonds: 0 };
const ACTIONS = [
  { id: 'a1', type: 'essai_annule', statut: 'prete', echeance: '2026-12-05' },
  { id: 'a2', type: 'resiliation', statut: 'prete', echeance: '2026-12-04' },
  { id: 'a3', type: 'gros', statut: 'prete', a_verifier: 'usage inconnu' },
  { id: 'a4', type: 'avis', statut: 'prete' },
  { id: 'a5', type: 'campagne', statut: 'prete' },
  { id: 'a6', type: 'campagne_relance', statut: 'prete' },
  { id: 'a7', type: 'essai_annule', statut: 'envoyee' },
];
const monter = (reglages) => {
  const db = baseEnMemoire({ crm_reglages: [{ id: 'general', ...reglages }], crm_actions: ACTIONS });
  const vus = [];
  const envoyer = async (a) => { vus.push(a.id); return { statut: 'envoye' }; };
  return { db, vus, envoyer };
};

test('éteint par défaut : rien ne part', async () => {
  const { db, vus, envoyer } = monter({});
  assert.deepEqual(await envoisAuto({ db, envoyer, maintenant: () => T0 }), { actif: false });
  assert.deepEqual(vus, []);
});

test('allumé : les sortes automatiques prêtes partent, par échéance ; ni l’avis, ni la campagne ni sa relance, ni ce qui est à vérifier', async () => {
  const { db, vus, envoyer } = monter({ envoi_auto: true });
  const r = await envoisAuto({ db, envoyer, maintenant: () => T0, livraison: OK });
  assert.deepEqual(vus, ['a2', 'a1']);
  assert.equal(r.envoyes, 2);
});

test('une plainte ou trois rebonds coupent l’envoi automatique, et le disent', async () => {
  const { db, vus, envoyer } = monter({ envoi_auto: true });
  const r = await envoisAuto({ db, envoyer, maintenant: () => T0, livraison: { plaintes: 1, rebonds: 0 } });
  assert.equal(r.actif, false);
  assert.match(r.coupe, /plainte/);
  assert.deepEqual(vus, []);
  assert.equal((await db.lire('crm_reglages', 'general')).envoi_auto, false);
  assert.equal((await db.lister('crm_journal')).length, 1);
});

test('le plafond du jour arrête la boucle ; le reste partira à la passe suivante', async () => {
  const { db } = monter({ envoi_auto: true });
  const vus = [];
  const envoyer = async (a) => { vus.push(a.id); return vus.length === 1 ? { statut: 'envoye' } : { statut: 'bloquee', raison: 'plafond du jour' }; };
  const r = await envoisAuto({ db, envoyer, maintenant: () => T0, livraison: OK });
  assert.deepEqual(vus, ['a2', 'a1']);
  assert.deepEqual([r.envoyes, r.restants], [1, 1]);
});

test('l’heure de Paris se lit en nombre, été comme hiver ; la fenêtre va de 8 h à 20 h', async () => {
  const { heureParis, dansLaFenetre } = await import('../auto.mjs');
  assert.equal(heureParis(new Date('2026-12-04T07:30:00Z')), 8);
  assert.equal(heureParis(new Date('2026-07-04T06:30:00Z')), 8);
  assert.equal(heureParis(new Date('2026-12-04T23:10:00Z')), 0);
  assert.equal(dansLaFenetre(new Date('2026-12-04T06:59:00Z')), false);
  assert.equal(dansLaFenetre(new Date('2026-12-04T07:00:00Z')), true);
  assert.equal(dansLaFenetre(new Date('2026-12-04T18:59:00Z')), true);
  assert.equal(dansLaFenetre(new Date('2026-12-04T19:00:00Z')), false);
});

test('sans retours de livraison lisibles, rien ne part cette passe', async () => {
  const { db, vus, envoyer } = monter({ envoi_auto: true });
  const r = await envoisAuto({ db, envoyer, maintenant: () => T0, livraison: { erreur: 'illisible' } });
  assert.equal(r.saute, 'retours de livraison illisibles');
  assert.deepEqual(vus, []);
});

test('ce qui part seul est noté au journal', async () => {
  const { db, envoyer } = monter({ envoi_auto: true });
  await envoisAuto({ db, envoyer, maintenant: () => T0, livraison: { plaintes: 0, rebonds: 0 } });
  assert.match((await db.lister('crm_journal')).map((j) => j.quoi).join(' '), /envoi automatique : 2 envoyé/);
});
