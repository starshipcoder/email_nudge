// BUG-EW-16 : « Aujourd'hui » ne lit plus que les actions prêtes ou reportées et les messages reçus, et montre la même liste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire, suivi } from '../suivi.mjs';
import { clientFirestore } from '../firestore.mjs';
import { cleUtilisateur } from '../envoi.mjs';

const T = new Date('2026-12-07T12:00:00Z');
const STATUTS = ['prete', 'reportee', 'envoyee', 'a_blanc', 'ignoree', 'expiree', 'bloquee', 'erreur', 'sans_envoi'];
const TYPES = ['bienvenue', 'fin_essai', 'resiliation', 'campagne', 'campagne_relance', 'bug_corrige'];

// Une base inventée : 400 actions de tous statuts et 120 messages, envoyés, reçus, lus ou non.
function baseInventee() {
  const actions = Array.from({ length: 400 }, (_, i) => ({
    id: `act${i}`, user_id: `u${i % 37}@exemple.test`, type: TYPES[i % TYPES.length], statut: STATUTS[i % STATUTS.length],
    echeance: new Date(T.getTime() + ((i * 7919) % 200 - 100) * 3600000).toISOString(),
    ...(i % 3 === 0 ? { reporter_au: new Date(T.getTime() + ((i % 5) - 2) * 86400000).toISOString() } : {}),
  }));
  const messages = Array.from({ length: 120 }, (_, i) => ({
    id: `msg${i}`, user_id: `u${i % 11}@exemple.test`, source: i % 2 ? 'gmail' : 'whatsapp', sens: i % 4 ? 'recu' : 'envoye',
    le: new Date(T.getTime() - i * 3600000).toISOString(), extrait: `texte ${i}`, ...(i % 3 === 0 ? { lu: true } : i % 5 === 0 ? { lu: false } : {}),
  }));
  return { crm_actions: actions, crm_messages: messages };
}

// L'ancienne lecture : toute la collection, filtrée en mémoire.
const sansRequete = (db) => ({ ...db, chercher: undefined });

test('la liste d’Aujourd’hui et les réponses sont identiques à l’ancienne lecture complète', async () => {
  const db = baseEnMemoire(baseInventee());
  const avant = suivi(sansRequete(db), { maintenant: () => T });
  const apres = suivi(db, { maintenant: () => T });
  const actionsAvant = await avant.aujourdhui();
  assert.ok(actionsAvant.length > 20);
  assert.deepEqual(await apres.aujourdhui(), actionsAvant);
  const reponsesAvant = await avant.reponses();
  assert.ok(reponsesAvant.length > 20);
  assert.deepEqual(await apres.reponses(), reponsesAvant);
});

test('Aujourd’hui ne lit que ce qu’il montre, jamais toute la collection', async () => {
  const db = baseEnMemoire(baseInventee());
  const lus = [];
  const espion = { ...db, lister: async (c) => { lus.push(`tout ${c}`); return db.lister(c); }, chercher: async (c, champ, v) => { lus.push(`${c}.${champ}=${[v].flat().join(',')}`); return db.chercher(c, champ, v); } };
  const s = suivi(espion, { maintenant: () => T });
  await s.aujourdhui();
  await s.reponses();
  assert.deepEqual(lus, ['crm_actions.statut=prete,reportee', 'crm_messages.sens=recu']);
});

test('le client Firestore envoie une requête filtrée et décode les documents', async () => {
  const appels = [];
  const fetcher = async (url, o) => {
    appels.push({ url, corps: JSON.parse(o.body) });
    return { ok: true, json: async () => [
      { document: { name: 'projects/p/databases/b/documents/crm_actions/x1', fields: { statut: { stringValue: 'prete' }, type: { stringValue: 'bienvenue' } } } },
      { readTime: '2026-12-07T12:00:00Z' },
    ] };
  };
  const db = clientFirestore({ fetcher, jeton: async () => 'jeton-invente' });
  assert.deepEqual(await db.chercher('crm_actions', 'statut', ['prete', 'reportee']), [{ id: 'x1', statut: 'prete', type: 'bienvenue' }]);
  assert.match(appels[0].url, /\/documents:runQuery$/);
  assert.deepEqual(appels[0].corps.structuredQuery, {
    from: [{ collectionId: 'crm_actions' }],
    where: { fieldFilter: { field: { fieldPath: 'statut' }, op: 'IN', value: { arrayValue: { values: [{ stringValue: 'prete' }, { stringValue: 'reportee' }] } } } },
  });
  await db.chercher('crm_messages', 'sens', 'recu');
  assert.deepEqual(appels[1].corps.structuredQuery.where, { fieldFilter: { field: { fieldPath: 'sens' }, op: 'EQUAL', value: { stringValue: 'recu' } } });
});

test('une requête refusée par Firestore remonte une erreur', async () => {
  const db = clientFirestore({ fetcher: async () => ({ ok: false, status: 403 }), jeton: async () => 'j' });
  await assert.rejects(db.chercher('crm_actions', 'statut', ['prete']), /Firestore 403/);
});

// Refactor étapes 1 et 2 : la règle unique juge chaque e-mail affiché ; une bienvenue devenue fausse sort seule, avec sa raison.
test('une bienvenue préparée puis devenue fausse sort seule d’Aujourd’hui, avec sa raison', async () => {
  const cree = '2026-12-06T10:00:00Z';
  const bienvenue = (n) => ({ id: `bienvenue__p${n}`, user_id: `p${n}@exemple.test`, type: 'bienvenue', statut: 'prete', langue: 'fr', echeance: '2026-12-08T10:00:00Z', cree_le: cree });
  const db = baseEnMemoire({
    users: [1, 2, 3].map((n) => ({ id: `p${n}@exemple.test`, created_at: cree, trial_active: true, ...(n === 3 ? { churned_at: '2026-12-07T08:00:00Z' } : {}) })),
    crm_fiches: [{ id: cleUtilisateur('p2@exemple.test'), dernier_envoi_le: '2026-12-07T09:00:00Z' }],
    crm_actions: [bienvenue(1), bienvenue(2), bienvenue(3)],
    crm_reglages: [{ id: 'general', signature: 'Signature inventée' }],
  });
  const vues = await suivi(db, { maintenant: () => T }).aujourdhui();
  assert.deepEqual(vues.map((a) => a.id), ['bienvenue__p1']);
  assert.ok(vues[0].corps);
  const p2 = await db.lire('crm_actions', 'bienvenue__p2');
  const p3 = await db.lire('crm_actions', 'bienvenue__p3');
  assert.deepEqual([p2.statut, p2.raison], ['expiree', 'déjà contacté']);
  assert.deepEqual([p3.statut, p3.raison], ['expiree', 'parti']);
});
