// EW-64 : « Arrêter les e-mails » d'une adresse collée. Chaque chemin d'envoi d'Iris refuse ensuite cette adresse.
// Données inventées seulement (domaine exemple.fr), base en mémoire, sans réseau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { baseEnMemoire, suivi } from '../suivi.mjs';
import { cleAdresse, cleUtilisateur, normaliserAdresse, porteEnvoi, rattraperArrets } from '../envoi.mjs';
import { campagnes } from '../campagnes.mjs';
import { bugs } from '../bugs.mjs';
import { preparerAvis } from '../avis.mjs';
import { preparer } from '../preparer.mjs';
import { preparerContacts } from '../contacter.mjs';
import { relireLivraisons } from '../livraison.mjs';
import { application } from '../serveur.mjs';

const T = new Date('2026-12-02T10:00:00Z');
const jours = (n) => new Date(T.getTime() + n * 86400000).toISOString();
const REGLAGES = { id: 'general', envois_coupes: false, a_blanc: false, expediteur: 'P <p@exemple.fr>', repondre_a: 'moi@exemple.fr', adresse_test: 'test@exemple.fr', signature: 'Prénom' };
const action = (id, user_id, plus = {}) => ({ id, type: 'libre', user_id, statut: 'prete', sujet: 's', corps: 'c', ...plus });

function monter(collections = {}) {
  const db = baseEnMemoire({ crm_reglages: [REGLAGES], ...collections });
  const envoyes = [];
  const porte = porteEnvoi({ db, maintenant: () => T, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  return { db, porte, envoyes, s: suivi(db, { maintenant: () => T }) };
}

test('l’adresse se compare sans casse ni espaces, et une adresse invalide est refusée', async () => {
  assert.equal(normaliserAdresse('  Ana@Exemple.FR '), 'ana@exemple.fr');
  assert.equal(normaliserAdresse('Ana <ana@exemple.fr>'), 'ana@exemple.fr');
  const { s } = monter();
  await assert.rejects(s.apercuArret('pas une adresse'), /invalide/);
  await assert.rejects(s.arreterEmails(''), /invalide/);
});

test('l’aperçu dit combien de fiches portent l’adresse, sans rien écrire', async () => {
  const { db, s } = monter({ users: [{ id: 'ana@exemple.fr' }, { id: 'Ana@Exemple.fr' }, { id: 'bob@exemple.fr' }] });
  assert.deepEqual(await s.apercuArret(' ANA@exemple.fr'), { adresse: 'ana@exemple.fr', fiches: 2, deja: false });
  assert.equal(db.donnees.crm_desinscrits?.size ?? 0, 0);
  assert.equal(db.donnees.crm_fiches?.size ?? 0, 0);
});

test('arrêter une adresse connue : ses fiches désinscrites, ses e-mails en attente retirés, la porte refuse tout', async () => {
  const { db, porte, envoyes, s } = monter({
    users: [{ id: 'ana@exemple.fr', revenuecat_id: 'rcA' }, { id: 'Ana@Exemple.fr', revenuecat_id: 'rcA2' }, { id: 'bob@exemple.fr' }],
    crm_actions: [action('x1', 'ana@exemple.fr'), action('x2', 'Ana@Exemple.fr', { statut: 'reportee' }), action('x3', 'bob@exemple.fr')],
  });
  assert.deepEqual(await s.arreterEmails('ana@EXEMPLE.fr'), { fiches: 2, actions_retirees: 2 });
  assert.equal(db.donnees.crm_fiches.get(cleUtilisateur('ana@exemple.fr')).desinscrit, true);
  assert.equal(db.donnees.crm_fiches.get(cleUtilisateur('Ana@Exemple.fr')).desinscrit, true);
  assert.equal(db.donnees.crm_actions.get('x1').statut, 'bloquee');
  assert.equal(await s.desinscrit('Ana@Exemple.fr'), true);
  // Une action remise à prête à la main, ou créée plus tard, ne part pas davantage.
  await db.ecrire('crm_actions', 'x1', { statut: 'prete' });
  await db.ecrire('crm_actions', 'x4', action('x4', 'ana@exemple.fr', { type: 'bug_corrige' }));
  for (const id of ['x1', 'x4']) assert.equal((await porte.envoyerAction(id)).raison, 'désinscrit');
  // Bob n'est pas touché.
  assert.equal((await porte.envoyerAction('x3')).statut, 'envoye');
  assert.deepEqual(envoyes.map((m) => m.to), ['bob@exemple.fr']);
  // Le journal ne porte pas l'adresse.
  assert.ok(!JSON.stringify(await db.lister('crm_journal')).includes('exemple.fr'));
});

test('une adresse inconnue d’Iris est gardée bloquée, sans être écrite en clair, et bloque l’inscrit qui arrive ensuite', async () => {
  const { db, porte, envoyes, s } = monter({ users: [] });
  assert.deepEqual(await s.arreterEmails('Zoe@Exemple.fr'), { fiches: 0, actions_retirees: 0 });
  const [garde] = await db.lister('crm_desinscrits');
  assert.equal(garde.id, cleAdresse('zoe@exemple.fr'));
  assert.ok(!JSON.stringify(garde).includes('exemple.fr'));
  assert.deepEqual(await s.apercuArret('zoe@exemple.fr'), { adresse: 'zoe@exemple.fr', fiches: 0, deja: true });
  // Elle s'inscrit plus tard, avec une autre casse : la porte refuse quand même.
  await db.ecrire('users', 'zoe@exemple.fr', { id: 'zoe@exemple.fr' });
  await db.ecrire('crm_actions', 'z1', action('z1', 'zoe@exemple.fr'));
  assert.equal((await porte.envoyerAction('z1')).raison, 'désinscrit');
  assert.equal(db.donnees.crm_actions.get('z1').statut, 'bloquee');
  assert.equal(envoyes.length, 0);
});

test('désinscrire depuis la fiche garde aussi l’adresse bloquée, quelle que soit sa casse', async () => {
  const { db, porte, s } = monter({ users: [{ id: 'ana@exemple.fr' }] });
  await s.desinscrire('ana@exemple.fr');
  await db.ecrire('users', 'ANA@exemple.fr', { id: 'ANA@exemple.fr' });
  await db.ecrire('crm_actions', 'y1', action('y1', 'ANA@exemple.fr'));
  assert.equal((await porte.envoyerAction('y1')).raison, 'désinscrit');
});

// Les filtres par adresse. Chaque test arrête une adresse qu'Iris ne connaît pas encore, puis l'inscrit sous une autre
// casse : sa fiche n'est donc pas désinscrite, et seul le filtre par adresse peut la retenir. Un témoin, inscrit à côté,
// prouve que le chemin prépare bien quelque chose.
test('campagnes : une adresse arrêtée n’est jamais membre, même sans fiche désinscrite, et un membre déjà figé n’est pas envoyé', async () => {
  const users = [{ id: 'F@Exemple.fr', locale: 'fr', trial_active: true }, { id: 'g@exemple.fr', locale: 'fr', trial_active: true }, { id: 'h@exemple.fr', locale: 'fr', trial_active: true }];
  const { db, porte, envoyes, s } = monter({ users });
  const c = campagnes(db, { porte, maintenant: () => T });
  const brut = { nom: 'Bêta', filtre: 'actifs_30j', langue: 'fr', sujet: 'Tester ?', corps: 'Bonjour\n\n{{signature}}', hypothese: 'h', mesure: 'm', seuil: 's', lecture: jours(10).slice(0, 10) };
  const figee = await c.creer(brut);
  await c.preparer(figee);
  // « h » est arrêtée par sa fiche (connue), « f » seulement par son adresse : aucune fiche n'est écrite pour elle.
  await s.arreterEmails('h@exemple.fr');
  await db.ecrire('crm_desinscrits', cleAdresse('f@exemple.fr'), { desinscrit: true });
  assert.equal(db.donnees.crm_fiches.get(cleUtilisateur('F@Exemple.fr'))?.desinscrit, undefined);
  const nouvelle = await c.creer({ ...brut, nom: 'Bêta 2' });
  assert.deepEqual((await c.apercu(nouvelle)).ids, ['g@exemple.fr']);
  await c.envoyer(figee);
  assert.deepEqual(envoyes.map((m) => m.to), ['g@exemple.fr']);
});

test('la passe de chaque heure : ni fin d’essai ni bienvenue pour une adresse arrêtée sans fiche désinscrite', async () => {
  const cree = new Date(T.getTime() - 5 * 3600000).toISOString();
  const { db } = monter({ users: [{ id: 'Ana@Exemple.fr', revenuecat_id: 'rcA', locale: 'fr', created_at: cree }, { id: 'bob@exemple.fr', revenuecat_id: 'rcB', locale: 'fr', created_at: cree }],
    crm_desinscrits: [{ id: cleAdresse('ana@exemple.fr'), desinscrit: true }] });
  const essai = (rc, tr) => ({ nom: 'rc_trial_started_event', temps: T.getTime() - 120 * 3600000, ids: [rc], transaction: tr, fin: new Date(T.getTime() + 40 * 3600000).toISOString(), type: 'TRIAL', store: 'APP_STORE' });
  await preparer({ db, faits: [essai('rcA', 'T1'), essai('rcB', 'T2')], tournees: () => 0, maintenant: T });
  const actions = await db.lister('crm_actions');
  // Le témoin a sa fin d'essai et sa bienvenue ; l'adresse arrêtée, rien.
  assert.deepEqual(actions.map((a) => `${a.type} ${a.user_id}`).sort(), ['bienvenue bob@exemple.fr', 'essai_j2 bob@exemple.fr']);
});

test('onboarding abandonné : rien pour une adresse arrêtée sans fiche désinscrite', async () => {
  const cree = new Date(T.getTime() - 3 * 86400000).toISOString();
  const { db } = monter({ users: [{ id: 'Ana@Exemple.fr', created_at: cree, locale: 'fr' }, { id: 'bob@exemple.fr', created_at: cree, locale: 'fr' }],
    crm_desinscrits: [{ id: cleAdresse('ana@exemple.fr'), desinscrit: true }] });
  const r = await preparerContacts({ db, dossierPour: () => null, maintenant: T });
  assert.equal(r.onboarding, 1);
  assert.deepEqual((await db.lister('crm_actions')).map((a) => a.user_id), ['bob@exemple.fr']);
});

test('bugs corrigés et demandes d’avis : rien pour une adresse arrêtée sans fiche désinscrite', async () => {
  const { db } = monter({ users: [{ id: 'Ana@Exemple.fr', revenuecat_id: 'rcA', locale: 'fr' }, { id: 'bob@exemple.fr', revenuecat_id: 'rcB', locale: 'fr' }],
    crm_desinscrits: [{ id: cleAdresse('ana@exemple.fr'), desinscrit: true }] });
  const retour = (id, rc) => ({ issue: { id, firstSeen: '2026-11-20T08:00:00Z', metadata: { message: 'Bug' } },
    event: { release: { version: 'com.starshipcoder.contactonmap@7.6.8+812' }, contexts: { feedback: { name: rc, message: 'Bug' }, os: { name: 'iOS' } } } });
  const b = bugs(db, { maintenant: () => T, lireRetours: async () => [retour('111', 'rcA'), retour('222', 'rcB')], lireVersions: async () => ({ ios: { version: '8.0.0' }, android: { version: '8.0.0' } }) });
  for (const n of ['111', '222']) await b.noter(n, { titre: 'la carte', version_corrigee: '7.6.9' });
  assert.equal((await b.preparer()).creees, 1);
  assert.deepEqual((await db.lister('crm_actions')).map((a) => a.user_id), ['bob@exemple.fr']);

  // Les demandes d'avis, une semaine après un « bug corrigé » envoyé aux deux.
  for (const [k, u] of [['a', 'Ana@Exemple.fr'], ['b', 'bob@exemple.fr']]) {
    await db.ecrire('crm_actions', `bug_corrige__${k}__7.6.9`, { type: 'bug_corrige', user_id: u, statut: 'envoyee', langue: 'fr', bug: 'B1' });
    await db.ecrire('crm_envois', `bug_corrige__${k}__7.6.9`, { statut: 'envoye', le: jours(-8) });
  }
  await db.ecrire('crm_bugs', 'B1', { version_corrigee: '7.6.9', plateforme: 'ios' });
  assert.equal((await preparerAvis({ db, revenuDepuis: async () => true, maintenant: T })).creees, 1);
  assert.deepEqual((await db.lister('crm_actions')).filter((a) => a.type === 'demande_avis').map((a) => a.user_id), ['bob@exemple.fr']);
});

test('une plainte arrête l’adresse elle-même : la porte la refuse aussi sous une autre casse', async () => {
  const { db, porte, envoyes } = monter({ users: [{ id: 'ana@exemple.fr' }, { id: 'ANA@exemple.fr' }],
    crm_actions: [action('p1', 'ana@exemple.fr', { statut: 'envoyee' }), action('p2', 'ANA@exemple.fr')],
    crm_envois: [{ id: 'p1', statut: 'envoye', resend_id: 'r1', le: jours(-1) }] });
  await relireLivraisons({ db, lireEmail: async () => ({ last_event: 'complained' }), maintenant: T, attente: async () => {} });
  assert.equal(db.donnees.crm_desinscrits.get(cleAdresse('ana@exemple.fr')).desinscrit, true);
  assert.equal((await porte.envoyerAction('p2')).raison, 'désinscrit');
  assert.equal(envoyes.length, 0);
});

test('un « STOP » lu par le relais Gmail (la fiche seule est écrite) : la passe garde l’adresse arrêtée, et rien ne se prépare d’ici là', async () => {
  const cree = new Date(T.getTime() - 5 * 3600000).toISOString();
  const { db, porte, envoyes } = monter({ users: [{ id: 'ana@exemple.fr', created_at: cree }, { id: 'ANA@exemple.fr', created_at: cree, locale: 'fr', trial_active: true }],
    crm_fiches: [{ id: cleUtilisateur('ana@exemple.fr'), user_id: 'ana@exemple.fr', desinscrit: true }] });
  // Avant toute passe : une campagne ne prend pas l'autre fiche de la même adresse.
  const c = campagnes(db, { porte, maintenant: () => T });
  const id = await c.creer({ nom: 'Bêta', filtre: 'actifs_30j', langue: 'fr', sujet: 'Tester ?', corps: 'Bonjour\n\n{{signature}}', hypothese: 'h', mesure: 'm', seuil: 's', lecture: jours(10).slice(0, 10) });
  assert.deepEqual((await c.apercu(id)).ids, []);
  // La passe : aucune bienvenue pour l'autre fiche, et l'adresse est gardée (empreinte seule).
  assert.equal(await rattraperArrets(db, T), 1);
  assert.equal(await rattraperArrets(db, T), 0);
  assert.equal((await preparer({ db, faits: [], tournees: () => 0, maintenant: T })).creees, 0);
  assert.ok(!JSON.stringify(await db.lister('crm_desinscrits')).includes('exemple.fr'));
  await db.ecrire('crm_actions', 's1', action('s1', 'ANA@exemple.fr'));
  assert.equal((await porte.envoyerAction('s1')).raison, 'désinscrit');
  assert.equal(envoyes.length, 0);
});

test('un « STOP » lu par le relais Gmail : la porte refuse l’autre fiche de la même adresse, en majuscules, avant toute passe', async () => {
  const { db, porte, envoyes } = monter({ users: [{ id: 'ana@exemple.fr' }, { id: 'ANA@Exemple.FR' }],
    crm_fiches: [{ id: cleUtilisateur('ana@exemple.fr'), user_id: 'ana@exemple.fr', desinscrit: true }] });
  // Aucune passe de rattrapage : crm_desinscrits est vide, seule la fiche exacte est désinscrite.
  assert.equal(db.donnees.crm_desinscrits?.size ?? 0, 0);
  await db.ecrire('crm_actions', 'g1', action('g1', 'ANA@Exemple.FR'));
  assert.equal((await porte.envoyerAction('g1')).raison, 'désinscrit');
  assert.equal(envoyes.length, 0);
});

test('un collage imparfait est refusé, pas deviné : il arrêterait une autre adresse que celle de la personne', async () => {
  const { db, s } = monter({ users: [{ id: 'ana@exemple.fr' }] });
  for (const colle of ['ana@exemple.fr,', 'ana@exemple.fr.', 'mailto:ana@exemple.fr', 'ana@exemple.fr bob@exemple.fr', 'ana@exemple.fr;bob@exemple.fr', '"ana@exemple.fr"', 'ana@@exemple.fr', 'ana@exemple']) {
    await assert.rejects(s.apercuArret(colle), /une seule adresse/, colle);
    await assert.rejects(s.arreterEmails(colle), /une seule adresse/, colle);
  }
  assert.equal(db.donnees.crm_desinscrits?.size ?? 0, 0);
  // L'aperçu rend l'adresse telle qu'elle a été lue, pour la relire avant de confirmer.
  assert.equal((await s.apercuArret('  Ana <ANA@Exemple.fr> ')).adresse, 'ana@exemple.fr');
});

test('la route de la page : sans confirmer, l’aperçu ; avec, l’arrêt ; écriture refusée hors de la page', async () => {
  const { db, s } = monter({ users: [{ id: 'ana@exemple.fr' }] });
  const serveur = http.createServer(application(s, { port: 0, db }));
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
  const { port } = serveur.address();
  const route = application(s, { port, db });
  serveur.removeAllListeners('request');
  serveur.on('request', route);
  const appeler = (corps, entetes = { 'x-crm': '1' }) => fetch(`http://127.0.0.1:${port}/api/arreter-emails`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${port}`, ...entetes }, body: JSON.stringify(corps) });
  try {
    assert.equal((await appeler({ adresse: 'ana@exemple.fr' }, {})).status, 403);
    assert.deepEqual(await (await appeler({ adresse: 'ana@exemple.fr' })).json(), { adresse: 'ana@exemple.fr', fiches: 1, deja: false });
    assert.equal(db.donnees.crm_desinscrits?.size ?? 0, 0);
    assert.deepEqual(await (await appeler({ adresse: 'ana@exemple.fr', confirme: true })).json(), { fiches: 1, actions_retirees: 0 });
    assert.equal(await s.desinscrit('ana@exemple.fr'), true);
    assert.equal((await appeler({ adresse: 'nimporte' })).status, 400);
  } finally {
    serveur.close();
  }
});
