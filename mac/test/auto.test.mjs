import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire } from '../suivi.mjs';
import { envoisAuto } from '../auto.mjs';

const T0 = new Date('2026-12-04T10:00:00Z');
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

test('allumé : les sortes automatiques prêtes partent, par échéance ; ni l’avis, ni la campagne, ni ce qui est à vérifier', async () => {
  const { db, vus, envoyer } = monter({ envoi_auto: true });
  const r = await envoisAuto({ db, envoyer, maintenant: () => T0 });
  assert.deepEqual(vus, ['a2', 'a1', 'a6']);
  assert.equal(r.envoyes, 3);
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
  const r = await envoisAuto({ db, envoyer, maintenant: () => T0 });
  assert.deepEqual(vus, ['a2', 'a1']);
  assert.deepEqual([r.envoyes, r.restants], [1, 2]);
});
