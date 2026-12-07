// BUG-EW-19 : l'index des identifiants se construit hors du fil du serveur, et « Aujourd'hui » lit ses deux listes en même
// temps. Une base Mixpanel inventée, sans réseau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { construireIndex, fermerSources, indexDisponible, indexEnConstruction, ouvrirSources } from '../dossier.mjs';
import { application, usageDe } from '../serveur.mjs';
import { jetonGcloud } from '../firestore.mjs';

// Une base inventée sur disque : rcX vu par l'app, rcY ancien identifiant Mixpanel.
function baseInventee() {
  const dossier = mkdtempSync(join(tmpdir(), 'iris-index-'));
  const fichier = join(dossier, 'easyway.sqlite');
  const mp = new DatabaseSync(fichier);
  mp.exec(`CREATE TABLE evenements (id TEXT, distinct_id TEXT, proprietes TEXT, temps INTEGER);
    CREATE TABLE propres (id TEXT, nom TEXT, utilisateur TEXT, a_exclure TEXT, temps INTEGER);
    INSERT INTO evenements VALUES ('1', 'dev1', '{"rc.user_id":"rcX"}', 100), ('2', 'rcY', '{}', 200);
    INSERT INTO propres VALUES ('1', 'Event-RevenueCat-CustomerInfo', 'pX', '', 100), ('2', 'Screen-ContactMap', 'pY', '', 200);`);
  mp.close();
  return { dossier, fichier };
}

// Un serveur de la page, avec une lecture d'« Aujourd'hui » et des réponses qui prennent chacune `delai` ms.
async function serveur(delai = 0) {
  const attendre = (v) => new Promise((ok) => setTimeout(() => ok(v), delai));
  const s = { aujourdhui: () => attendre([{ id: 'a1' }]), reponses: () => attendre([{ id: 'm1' }]) };
  const srv = http.createServer();
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const { port } = srv.address();
  srv.on('request', application(s, { port }));
  return { srv, url: `http://127.0.0.1:${port}` };
}
const SANS_DICO = join(tmpdir(), 'iris-sans-dictionnaire.csv');
const chrono =async (f) => { const t = Date.now(); const r = await f(); return { r, ms: Date.now() - t }; };

test('le serveur répond pendant que l’index se construit', async () => {
  const { fichier, dossier } = baseInventee();
  const { srv, url } = await serveur();
  try {
    // Le fil de construction reste occupé 1,5 s, comme une vraie base : dans le fil du serveur, il le figerait.
    const construction = construireIndex(fichier, { lenteurMs: 1500 });
    for (let i = 0; i < 5; i += 1) {
      const { r, ms } = await chrono(() => fetch(`${url}/api/aujourdhui`).then((x) => x.json()));
      assert.deepEqual(r, { actions: [{ id: 'a1' }], reponses: [{ id: 'm1' }] });
      assert.ok(ms < 1000, `appel ${i + 1} : ${ms} ms`);
    }
    assert.ok(indexEnConstruction(), 'la construction tournait encore pendant les appels');
    const ids = await construction;
    assert.equal(ids.get('rcX'), 'pX');
    assert.equal(ids.get('rcY'), 'pY');
    assert.ok(existsSync(join(dossier, 'iris-index-ids.json')));
    assert.ok(!indexEnConstruction());
  } finally { srv.close(); }
});

test('sans attendre, la page lit le dernier index gardé, puis le nouveau une fois construit', async () => {
  const { fichier, dossier } = baseInventee();
  await construireIndex(fichier);
  // La base change (un relevé de nuit) : l'index gardé est périmé.
  const db = new DatabaseSync(fichier);
  db.exec(`INSERT INTO evenements VALUES ('3', 'dev3', '{"$user_id":"rcZ"}', 300); INSERT INTO propres VALUES ('3', 'Screen-ContactMap', 'pZ', '', 300);`);
  db.close();
  const plusTard = new Date(Date.now() + 5000);
  utimesSync(fichier, plusTard, plusTard);
  const { r: sources, ms } = await chrono(() => ouvrirSources(dossier, { attendreIndex: false, dictionnaire: SANS_DICO }));
  try {
    assert.ok(ms < 500, `${ms} ms`);
    assert.equal(sources.ids.get('rcX'), 'pX');
    assert.equal(sources.ids.get('rcZ'), undefined);
    assert.equal(sources.fin, 300);
  } finally { fermerSources(sources); }
  assert.ok(indexEnConstruction(), 'la construction est partie en arrière-plan');
  const neuf = await construireIndex(fichier);
  assert.equal(neuf.get('rcZ'), 'pZ');
  assert.equal(indexDisponible(fichier).get('rcZ'), 'pZ');
  // La passe attend l'index à jour.
  const passe = await ouvrirSources(dossier, { dictionnaire: SANS_DICO });
  try { assert.equal(passe.ids.get('rcZ'), 'pZ'); } finally { fermerSources(passe); }
});

test('sans index gardé, la page lit un index vide en attendant : le dossier passe par la table des liens', async () => {
  const { fichier, dossier } = baseInventee();
  const sources = await ouvrirSources(dossier, { attendreIndex: false, dictionnaire: SANS_DICO });
  try { assert.equal(sources.ids.size, 0); } finally { fermerSources(sources); }
  assert.equal((await construireIndex(fichier)).get('rcX'), 'pX');
});

test('les filtres de campagne attendent l’index à jour, jamais un index périmé', async () => {
  const { fichier, dossier } = baseInventee();
  await construireIndex(fichier);
  const db = new DatabaseSync(fichier);
  db.exec(`INSERT INTO evenements VALUES ('3', 'dev3', '{"$user_id":"rcZ"}', 300); INSERT INTO propres VALUES ('3', 'Screen-ContactMap', 'pZ', '', 300);`);
  db.close();
  const plusTard = new Date(Date.now() + 5000);
  utimesSync(fichier, plusTard, plusTard);
  await usageDe(['rcZ'], new Date(), { dossier, dictionnaire: SANS_DICO }).catch(() => null);
  // usageDe a attendu la construction : l'index gardé est celui de la base du jour, qui connaît rcZ.
  assert.ok(!indexEnConstruction(), 'usageDe a rendu la main avant la fin de la construction');
  assert.equal(indexDisponible(fichier).get('rcZ'), 'pZ');
});

test('« Aujourd’hui » lit les actions et les réponses en même temps', async () => {
  const { srv, url } = await serveur(300);
  try {
    const { r, ms } = await chrono(() => fetch(`${url}/api/aujourdhui`).then((x) => x.json()));
    assert.equal(r.actions.length, 1);
    assert.equal(r.reponses.length, 1);
    assert.ok(ms < 550, `${ms} ms : les deux lectures se suivent encore`);
  } finally { srv.close(); }
});

test('deux requêtes en même temps ne demandent le jeton à gcloud qu’une fois', async () => {
  let appels = 0;
  const jeton = jetonGcloud({ executer: async () => { appels += 1; await new Promise((ok) => setTimeout(ok, 20)); return { stdout: 'jeton-invente\n' }; } });
  assert.deepEqual(await Promise.all([jeton(), jeton(), jeton()]), ['jeton-invente', 'jeton-invente', 'jeton-invente']);
  assert.equal(appels, 1);
  assert.equal(await jeton(), 'jeton-invente');
  assert.equal(appels, 1);
});
