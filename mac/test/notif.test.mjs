import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { creerSujet, envoyerNtfy, lireSujet, texteActions, veilleur } from '../notif.mjs';

test('le sujet se tire une fois, au hasard, dans un fichier lisible par le seul fondateur', () => {
  const f = path.join(mkdtempSync(path.join(os.tmpdir(), 'iris-')), 'sous', 'ntfy-sujet');
  assert.equal(lireSujet(f), null);
  const s = creerSujet(f);
  assert.match(s, /^iris-[\w-]{27}$/);
  assert.equal(creerSujet(f), s, 'pas de nouveau sujet si le fichier existe');
  assert.equal(statSync(f).mode & 0o777, 0o600);
});

test('la notification ne porte ni adresse ni nom : le type, la langue, le nombre', () => {
  const t = texteActions([{ id: 'a', type: 'essai_annule', langue: 'it', user_id: 'x@exemple.fr', corps: 'Bonjour Ana' },
    { id: 'b', type: 'resiliation', langue: 'de' }]);
  assert.equal(t, '2 actions à relire : essai annulé (it), résiliation (de)');
  assert.doesNotMatch(t, /@|Ana/);
});

test('envoi vers ntfy.sh, titre accentué encodé ; sans sujet, rien ne part', async () => {
  const appels = [];
  const fetcher = async (url, o) => { appels.push({ url, o }); return { ok: true }; };
  assert.deepEqual(await envoyerNtfy({ titre: 'Iris CRM : réponse', texte: '1 réponse', sujet: 'iris-abcdefghijklmnopqrstuvwxyz', fetcher }), { envoye: true });
  assert.equal(appels[0].url, 'https://ntfy.sh/iris-abcdefghijklmnopqrstuvwxyz');
  assert.match(appels[0].o.headers.Title, /^=\?UTF-8\?B\?/);
  assert.deepEqual(await envoyerNtfy({ titre: 't', texte: 'x', sujet: null, fetcher }), { envoye: false, raison: 'pas de sujet ntfy' });
});

test('le veilleur : rien au démarrage, puis seulement le nouveau ; une suite d’échecs ne sonne qu’une fois ; coupé, il se tait', async () => {
  const envois = [];
  const v = veilleur({ envoyer: async (m) => { envois.push(m); return { envoye: true }; } });
  await v({ actions: [{ id: 'a', type: 'essai_j2', langue: 'fr' }], reponses: [{ id: 'm1' }] });
  assert.equal(envois.length, 0);
  await v({ actions: [{ id: 'a' }, { id: 'b', type: 'essai_annule', langue: 'en' }], reponses: [{ id: 'm1' }, { id: 'm2' }] });
  assert.deepEqual(envois.map((m) => m.texte), ['1 action à relire : essai annulé (en)', '1 réponse reçue, à lire dans Iris CRM']);
  const alertes = () => envois.filter((m) => m.priorite === 'high' && /échoué/.test(m.texte)).length;
  // Une passe ratée seule (une coupure réseau) se tait ; la deuxième de suite sonne, une fois pour toute la suite.
  await v({ actions: [], reponses: [], echec: 'la passe a échoué' });
  assert.equal(alertes(), 0);
  await v({ actions: [], reponses: [] });
  await v({ actions: [], reponses: [], echec: 'la passe a échoué' });
  assert.equal(alertes(), 0);
  await v({ actions: [], reponses: [], echec: 'la passe a échoué' });
  await v({ actions: [], reponses: [], echec: 'la passe a échoué' });
  assert.equal(alertes(), 1);
  await v({ actions: [{ id: 'c', type: 'essai_annule' }], reponses: [], actif: false });
  assert.equal(envois.length, 3);
});

test('une annulation d’une personne absente d’email_nudge sonne une fois, sans adresse (BUG-EW-6)', async () => {
  const { annulationsSansInscrit } = await import('../preparer.mjs');
  const T = new Date('2026-12-02T10:00:00Z');
  const faits = [{ nom: 'rc_trial_cancelled_event', temps: T.getTime() - 3600000, ids: ['rcX'], transaction: 'E1' },
    { nom: 'rc_cancellation_event', temps: T.getTime() - 3600000, ids: ['rcA'], transaction: 'P1' }];
  const orph = annulationsSansInscrit(faits, [{ id: 'a@exemple.fr', revenuecat_id: 'rcA' }], T);
  assert.deepEqual(orph, [{ id: 'rc_trial_cancelled_event:E1', essai: true }]);
  const envois = [];
  const v = veilleur({ envoyer: async (m) => { envois.push(m); return { envoye: true }; } });
  await v({ orphelines: [] });
  await v({ orphelines: orph });
  await v({ orphelines: orph });
  await v({ orphelines: null, echec: 'x' });
  await v({ orphelines: orph });
  const ghost = envois.filter((m) => /absente d'email_nudge/.test(m.texte));
  assert.equal(ghost.length, 1);
  assert.match(ghost[0].texte, /^1 annulation .*\(1 essai, 0 abonnement\)/);
  assert.doesNotMatch(ghost[0].texte, /rcX|@/);
});

test('INT-EW-94 : une action d’une sorte en essai ne sonne pas, les autres oui', async () => {
  const { actionsQuiSonnent } = await import('../sortes.mjs');
  const actions = [{ id: 'b', type: 'bienvenue' }, { id: 'e', type: 'essai_j2' }];
  assert.deepEqual(actionsQuiSonnent(actions, {}).map((a) => a.id), ['e']);
  assert.deepEqual(actionsQuiSonnent(actions, { en_essai: ['essai_j2'] }).map((a) => a.id), ['b']);
  const envoyes = [];
  const veille = veilleur({ envoyer: async (m) => { envoyes.push(m); return m; } });
  await veille({ actions: [] });
  await veille({ actions: actionsQuiSonnent(actions, {}) });
  assert.equal(envoyes.length, 1);
  assert.doesNotMatch(envoyes[0].texte, /bienvenue/);
});

test('envoi automatique allumé : ce qui part seul ne sonne pas ; ce qui attend le fondateur sonne encore', async () => {
  const { actionsQuiSonnent } = await import('../sortes.mjs');
  const ids = (actions, reglages) => actionsQuiSonnent(actions, { en_essai: [], ...reglages }).map((a) => a.id);
  const actions = [{ id: 'b', type: 'bienvenue', statut: 'prete' }, { id: 'r', type: 'resiliation', statut: 'prete' },
    { id: 'v', type: 'bienvenue', statut: 'prete', a_verifier: 'la langue' }, { id: 't', type: 'essai_j2', statut: 'prete', a_retraduire: true },
    { id: 'p', type: 'bienvenue', statut: 'reportee' }, { id: 'g', type: 'bug_corrige', statut: 'prete' }, { id: 'c', type: 'campagne_relance', statut: 'prete' }];
  assert.deepEqual(ids(actions, { envoi_auto: true, envois_coupes: false }), ['v', 't', 'p', 'g', 'c']);
  // Éteint, coupé après une plainte, ou envois coupés : rien ne part seul, tout sonne.
  assert.deepEqual(ids(actions, { envoi_auto: false, envois_coupes: false }), ['b', 'r', 'v', 't', 'p', 'g', 'c']);
  assert.deepEqual(ids(actions, { envoi_auto: true, envois_coupes: true }), ['b', 'r', 'v', 't', 'p', 'g', 'c']);
});
