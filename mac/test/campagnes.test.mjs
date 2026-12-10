import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire } from '../suivi.mjs';
import { cleUtilisateur, porteEnvoi } from '../envoi.mjs';
import { campagnes } from '../campagnes.mjs';

const T0 = new Date('2026-12-02T10:00:00Z');
const jours = (n) => new Date(T0.getTime() + n * 86400000);
const REGLAGES = { id: 'general', envois_coupes: false, a_blanc: false, expediteur: 'P <p@exemple.fr>', repondre_a: 'moi@exemple.fr', adresse_test: 'test@exemple.fr', signature: 'Prénom' };
const recent = jours(-2).toISOString();
const USERS = [
  { id: 'a@exemple.fr', is_test_user: true, locale: 'fr', trial_active: true, last_action_at: recent },
  { id: 'b@exemple.fr', is_test_user: true, locale: 'fr', trial_active: true, last_action_at: recent },
  { id: 'c@exemple.fr', is_test_user: true, locale: 'fr-FR', subscription_active: true, plan: 'annual', last_action_at: recent },
  { id: 'd@exemple.fr', locale: 'fr', subscription_active: true, plan: 'annual' },
  { id: 'e@exemple.com', locale: 'en', trial_active: true },
  { id: 'f@exemple.fr', locale: 'fr', trial_active: true },
];
const BRUT = { nom: 'TEST bêta', filtre: 'actifs_30j', langue: 'fr', sujet: 'Tester ?', corps: 'Bonjour,\n\nRépondez oui.\n\n{{signature}}',
  relance_apres_jours: 3, relance_sujet: 'Re : Tester ?', relance_corps: 'Une seule relance.\n\n{{signature}}' };

function monter({ reglages = REGLAGES, fiches = [] } = {}) {
  let t = T0;
  const db = baseEnMemoire({ users: USERS, crm_reglages: [reglages], crm_fiches: fiches });
  const envoyes = [];
  const maintenant = () => t;
  const porte = porteEnvoi({ db, maintenant, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant });
  return { db, c, envoyes, avancer: (n) => { t = new Date(t.getTime() + n * 86400000); } };
}

test('une campagne de test de 3 personnes : envoyée, une répond, seules les deux autres ont la relance au jour prévu', async () => {
  const { db, c, avancer } = monter();
  const id = await c.creer(BRUT);
  assert.equal((await c.apercu(id)).membres, 3);
  assert.deepEqual(await c.preparer(id), { membres: 3 });
  const envoi = await c.envoyer(id);
  assert.deepEqual(envoi, { envoyes: 3, bloques: 0, restants: 0 });
  assert.equal((await db.lister('crm_envois')).filter((e) => e.statut === 'envoye').length, 3);
  await c.repondu(id, 'b@exemple.fr');

  avancer(2);
  assert.equal(await c.relances(), 0);
  avancer(1);
  assert.equal(await c.relances(), 2);
  assert.equal(await c.relances(), 0);
  const relances = (await db.lister('crm_actions')).filter((a) => a.type === 'campagne_relance');
  assert.deepEqual(relances.map((a) => a.user_id).sort(), ['a@exemple.fr', 'c@exemple.fr']);
  assert.match(relances[0].corps, /Une seule relance\.\n\nPrénom$/);
  const vue = await c.une(id);
  assert.deepEqual(Object.fromEntries(['envoye', 'repondu'].map((s) => [s, vue.membres.filter((m) => m.statut === s).length])), { envoye: 2, repondu: 1 });
});

test('les relances arrivent dans Aujourd’hui et partent par la porte ; le membre passe en relancé', async () => {
  const { db, c, avancer } = monter();
  const id = await c.creer(BRUT);
  await c.preparer(id);
  await c.envoyer(id);
  avancer(3);
  await c.relances();
  const r = (await db.lister('crm_actions')).find((a) => a.type === 'campagne_relance' && a.user_id === 'a@exemple.fr');
  assert.equal((await c.envoyerUne(r.id)).statut, 'envoye');
  assert.equal((await c.une(id)).membres.find((m) => m.user_id === 'a@exemple.fr').statut, 'relance');
});

test('une relance ne part pas à qui a répondu entre-temps', async () => {
  const { db, c, avancer } = monter();
  const id = await c.creer(BRUT);
  await c.preparer(id);
  await c.envoyer(id);
  avancer(3);
  await c.relances();
  await c.repondu(id, 'a@exemple.fr');
  const r = (await db.lister('crm_actions')).find((a) => a.type === 'campagne_relance' && a.user_id === 'a@exemple.fr');
  assert.equal(r.statut, 'ignoree');
  await db.ecrire('crm_actions', r.id, { statut: 'prete' });
  assert.equal((await c.envoyerUne(r.id)).raison, 'a répondu');
});

test('hors TEST : jamais les tests ni les désinscrits, la langue choisie, le filtre', async () => {
  const { c } = monter({ fiches: [{ id: cleUtilisateur('f@exemple.fr'), desinscrit: true }] });
  const essais = await c.creer({ ...BRUT, nom: 'Bêta', filtre: 'essais' });
  assert.deepEqual((await c.apercu(essais)).ids, []);
  const en = await c.creer({ ...BRUT, nom: 'Beta', filtre: 'essais', langue: 'en' });
  assert.deepEqual((await c.apercu(en)).ids, ['e@exemple.com']);
  const payants = await c.creer({ ...BRUT, nom: 'Payants', filtre: 'payants' });
  assert.deepEqual((await c.apercu(payants)).ids, ['d@exemple.fr']);
});

test('le plafond du jour laisse des restantes, qui partent au prochain envoi', async () => {
  const { c, avancer } = monter({ reglages: { ...REGLAGES, plafond_jour: 2 } });
  const id = await c.creer(BRUT);
  await c.preparer(id);
  assert.deepEqual(await c.envoyer(id), { envoyes: 2, bloques: 0, restants: 1 });
  avancer(1);
  assert.deepEqual(await c.envoyer(id), { envoyes: 1, bloques: 0, restants: 0 });
});

test('coupe-circuit : rien ne part, tout reste à envoyer', async () => {
  const { c, envoyes } = monter({ reglages: { ...REGLAGES, envois_coupes: true } });
  const id = await c.creer(BRUT);
  await c.preparer(id);
  assert.deepEqual(await c.envoyer(id), { envoyes: 0, bloques: 0, restants: 3 });
  assert.equal(envoyes.length, 0);
});

test('une campagne mal remplie est refusée ; préparée deux fois, rien ne double', async () => {
  const { c, db } = monter();
  await assert.rejects(c.creer({ ...BRUT, filtre: 'liste_achetee' }), /filtre/);
  await assert.rejects(c.creer({ ...BRUT, relance_apres_jours: 2 }), /relance/);
  await assert.rejects(c.creer({ ...BRUT, corps: 'Bonjour {{prenom}}' }), /prenom/);
  const id = await c.creer(BRUT);
  await c.preparer(id);
  await assert.rejects(c.preparer(id), /brouillon/);
  assert.equal((await db.lister('crm_actions')).length, 3);
});

test('sans relance prévue, aucune relance', async () => {
  const { c, avancer } = monter();
  const id = await c.creer({ ...BRUT, relance_apres_jours: null, relance_sujet: '', relance_corps: '' });
  await c.preparer(id);
  await c.envoyer(id);
  avancer(10);
  assert.equal(await c.relances(), 0);
});

test('une réponse arrivée par Gmail après l’envoi arrête la relance', async () => {
  const { db, c, avancer } = monter();
  const id = await c.creer(BRUT);
  await c.preparer(id);
  await c.envoyer(id);
  avancer(1);
  await db.ecrire('crm_fiches', cleUtilisateur('a@exemple.fr'), { a_repondu_le: jours(1) });
  avancer(2);
  await c.relances();
  const r = (await db.lister('crm_actions')).find((a) => a.type === 'campagne_relance' && a.user_id === 'a@exemple.fr');
  assert.equal((await c.envoyerUne(r.id)).raison, 'a répondu');
});

test('une campagne envoyée à blanc ne fait aucune relance, et repart pour de vrai ensuite (audit du 22/11)', async () => {
  const { db, c, envoyes, avancer } = monter({ reglages: { ...REGLAGES, a_blanc: true } });
  const id = await c.creer(BRUT);
  await c.preparer(id);
  await c.envoyer(id);
  assert.equal(envoyes.length, 0);
  assert.ok((await c.une(id)).membres.every((m) => m.statut === 'a_envoyer'));
  avancer(5);
  assert.equal(await c.relances(), 0, 'pas de relance après un envoi à blanc');
  await db.ecrire('crm_reglages', 'general', { a_blanc: false });
  assert.equal((await c.envoyer(id)).envoyes, 3);
  assert.equal(envoyes.length, 3);
});

test('une campagne aux essais n’atteint pas qui a payé depuis la préparation', async () => {
  let t = T0;
  const db = baseEnMemoire({ users: USERS.map((u) => ({ ...u, revenuecat_id: `rc_${u.id}` })), crm_reglages: [REGLAGES] });
  const envoyes = [];
  const paye = { subscriber: { subscriptions: { p: { period_type: 'normal', expires_date: jours(20).toISOString() } } } };
  const essai = { subscriber: { subscriptions: { p: { period_type: 'trial', expires_date: jours(2).toISOString() } } } };
  const porte = porteEnvoi({ db, maintenant: () => t, lireRevenueCat: async (rc) => (rc === 'rc_a@exemple.fr' ? paye : essai),
    envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant: () => t });
  const id = await c.creer({ ...BRUT, filtre: 'essais' });
  await c.preparer(id);
  const r = await c.envoyer(id);
  assert.equal(r.envoyes, 1);
  const a = (await db.lister('crm_actions')).find((x) => x.user_id === 'a@exemple.fr');
  assert.equal(a.raison, 'plus en essai');
});

test('une préparation coupée en route se reprend sans doubler', async () => {
  const { db, c } = monter();
  const id = await c.creer(BRUT);
  await db.creer('crm_membres', `${id}__${cleUtilisateur('a@exemple.fr')}`, { campagne_id: id, user_id: 'a@exemple.fr', statut: 'a_envoyer' });
  await db.ecrire('crm_campagnes', id, { statut: 'en_preparation' });
  assert.deepEqual(await c.preparer(id), { membres: 3 });
  assert.equal((await db.lister('crm_membres')).length, 3);
});

test('une campagne ne se prépare ni ne part sans son hypothèse, sa mesure, son seuil et sa date ; une campagne TEST en est dispensée (INT-EW-75)', async () => {
  const { c } = monter();
  const vraie = await c.creer({ ...BRUT, nom: 'Bêta-testeurs' });
  await assert.rejects(c.preparer(vraie), /l’hypothèse, la mesure, le seuil, la date de lecture/);
  await c.modifier(vraie, { ...BRUT, nom: 'Bêta-testeurs', hypothese: 'Des payants actifs acceptent de tester', mesure: 'réponses en 7 jours', seuil: 'au moins 5 oui sur 50' });
  await assert.rejects(c.preparer(vraie), /la date de lecture/);
  await assert.rejects(c.modifier(vraie, { ...BRUT, nom: 'Bêta-testeurs', lecture: 'fin janvier' }), /2027-01-31/);
  await c.modifier(vraie, { ...BRUT, nom: 'Bêta-testeurs', hypothese: 'h', mesure: 'm', seuil: 's', lecture: '2027-01-31' });
  assert.ok((await c.preparer(vraie)).membres >= 1, 'les quatre champs remplis : elle se prépare');
  const test = await c.creer(BRUT);
  assert.deepEqual(await c.preparer(test), { membres: 3 }, 'TEST : dispensée');
});

test('les commerciaux récents qui paient ou sont restés : commercial ou directeur commercial, inscrit depuis 6 mois, payant ou actif sur 30 jours (dix conversations, 04/12)', async () => {
  const vieux = jours(-400).toISOString();
  const neuf = jours(-60).toISOString();
  const users = [
    { id: 'p@exemple.fr', locale: 'fr', role: 'field_sales', created_at: neuf, subscription_active: true, plan: 'monthly' },
    { id: 'r@exemple.fr', locale: 'fr', role: 'sales_director', created_at: neuf, last_action_at: recent },
    { id: 'l@exemple.fr', locale: 'fr', role: 'delivery', created_at: neuf, subscription_active: true, plan: 'monthly' },
    { id: 'v@exemple.fr', locale: 'fr', role: 'field_sales', created_at: vieux, subscription_active: true, plan: 'annual' },
    { id: 'x@exemple.fr', locale: 'fr', role: 'field_sales', created_at: neuf, last_action_at: jours(-45).toISOString() },
  ];
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const c = campagnes(db, { porte: null, maintenant: () => T0 });
  const id = await c.creer({ ...BRUT, nom: 'Dix conversations', filtre: 'commerciaux_recents' });
  assert.deepEqual((await c.apercu(id)).ids, ['p@exemple.fr', 'r@exemple.fr']);
});

test('les commerciaux qui se servent vraiment de l’app, d’après Mixpanel : 2 jours actifs sur 4 semaines, ou payant actif (04/12)', async () => {
  const users = [
    { id: 'a@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'ra' },
    { id: 'p@exemple.fr', locale: 'fr', role: 'sales_director', revenuecat_id: 'rp' },
    { id: 'n@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'rn' },
    { id: 'l@exemple.fr', locale: 'fr', role: 'delivery', revenuecat_id: 'rl' },
    { id: 's@exemple.fr', locale: 'fr', role: 'field_sales' },
  ];
  const vu = { dernier_jour: '2026-12-01', tournees: 2 };
  const usage = { ra: { jours_4_semaines: 3, payeur: false, ...vu }, rp: { jours_4_semaines: 1, payeur: true, ...vu }, rn: { jours_4_semaines: 1, payeur: false, ...vu }, rl: { jours_4_semaines: 9, payeur: true, ...vu } };
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const c = campagnes(db, { porte: null, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, usage[rc] ?? null])) });
  const id = await c.creer({ ...BRUT, nom: 'Commerciaux actifs', filtre: 'commerciaux_actifs' });
  assert.deepEqual((await c.apercu(id)).ids, ['a@exemple.fr', 'p@exemple.fr']);
  const sans = campagnes(db, { porte: null, maintenant: () => T0 });
  await assert.rejects(() => sans.apercu(id), /Mixpanel/);
});

test('les actifs selon Mixpanel, tous métiers, et les commerciaux partis après un essai de moins de 6 mois (04/12)', async () => {
  const users = [
    { id: 'a@exemple.fr', locale: 'fr', role: 'delivery', revenuecat_id: 'ra' },
    { id: 'b@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'rb' },
    { id: 'c@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'rc' },
    { id: 'd@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'rd' },
    { id: 'e@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 're' },
  ];
  const usage = {
    ra: { jours_4_semaines: 1, payeur: false, essai_le: null },
    rb: { jours_4_semaines: 0, payeur: false, essai_le: '2026-10-01' },
    rc: { jours_4_semaines: 0, payeur: false, essai_le: '2026-03-01' },
    rd: { jours_4_semaines: 0, payeur: true, essai_le: '2026-10-01' },
    re: { jours_4_semaines: 3, payeur: false, essai_le: '2026-11-01' },
  };
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const c = campagnes(db, { porte: null, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, usage[rc] ?? null])) });
  const actifs = await c.creer({ ...BRUT, nom: 'Actifs', filtre: 'actifs_mixpanel' });
  assert.deepEqual((await c.apercu(actifs)).ids, ['a@exemple.fr', 'd@exemple.fr', 'e@exemple.fr']);
  const partis = await c.creer({ ...BRUT, nom: 'Partis', filtre: 'commerciaux_partis_essai' });
  assert.deepEqual((await c.apercu(partis)).ids, ['b@exemple.fr']);
});

// EW-104 : une campagne relit son public (cadrage hephaistos research/etudes/cadrage-iris-email-contre-statut-2026-12-09.md).
const HYPO = { hypothese: 'h', mesure: 'm', seuil: 's', lecture: '2027-01-31' };
const ACTIF = (jour, tournees = 4) => ({ jours_4_semaines: 3, payeur: false, essai_le: null, dernier_jour: jour, tournees, lisible: true });
function monterCommerciaux() {
  let t = T0;
  const users = ['a', 'b', 'c', 'd'].map((k) => ({ id: `${k}@exemple.fr`, locale: 'fr', role: 'field_sales', revenuecat_id: `r${k}` }));
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const envoyes = [];
  const usage = { ra: ACTIF('2026-12-01'), rb: ACTIF('2026-12-01'), rc: ACTIF('2026-12-01'), rd: ACTIF('2026-12-01') };
  let base = true;
  const usageDe = async (rcs) => { if (!base) throw new Error('Base Mixpanel absente.'); return new Map(rcs.map((rc) => [rc, usage[rc] ?? null])); };
  const porte = porteEnvoi({ db, maintenant: () => t, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m.to); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant: () => t, usageDe });
  return { db, c, usage, envoyes, couperBase: (b) => { base = !b; }, avancer: (n) => { t = new Date(t.getTime() + n * 86400000); } };
}
const actionDe = async (db, type, qui) => (await db.lister('crm_actions')).find((a) => a.type === type && a.user_id === `${qui}@exemple.fr`);
const DIX = { ...BRUT, ...HYPO, nom: 'Dix conversations', filtre: 'commerciaux_actifs' };

test('commerciaux actifs : un dernier jour actif depuis 7 jours au plus et au moins une tournée (EW-104)', async () => {
  const { c, usage } = monterCommerciaux();
  usage.rb = ACTIF('2026-11-12');
  usage.rc = ACTIF('2026-12-01', 0);
  usage.rd = ACTIF('2026-11-25');
  const id = await c.creer(DIX);
  assert.deepEqual((await c.apercu(id)).ids, ['a@exemple.fr', 'd@exemple.fr']);
});

test('la relance ne se crée pas pour qui est sorti du public ; usage illisible : créée avec un point à vérifier (EW-104)', async () => {
  const { db, c, usage, avancer } = monterCommerciaux();
  const id = await c.creer(DIX);
  await c.preparer(id);
  assert.equal((await c.envoyer(id)).envoyes, 4);
  avancer(3);
  usage.ra = ACTIF('2026-12-04');
  usage.rb = ACTIF('2026-11-20');
  usage.rc = ACTIF('2026-12-04', 0);
  usage.rd = { ...ACTIF('2026-12-04'), lisible: false };
  assert.equal(await c.relances(), 2);
  assert.equal(await actionDe(db, 'campagne_relance', 'b'), undefined, 'plus actif depuis 7 jours : pas de relance');
  assert.equal(await actionDe(db, 'campagne_relance', 'c'), undefined, 'aucune tournée : pas de relance');
  assert.equal((await actionDe(db, 'campagne_relance', 'a')).a_verifier, undefined);
  assert.match((await actionDe(db, 'campagne_relance', 'd')).a_verifier, /usage illisible/);
});

test('« Envoyer les prêtes » n’envoie pas à qui est sorti du public : l’action expire avec sa raison, le membre est exclu (EW-104)', async () => {
  const { db, c, usage, envoyes, avancer } = monterCommerciaux();
  const id = await c.creer(DIX);
  await c.preparer(id);
  avancer(10);
  for (const k of ['ra', 'rb', 'rc']) usage[k] = ACTIF('2026-12-11');
  usage.rd = ACTIF('2026-12-01');
  assert.deepEqual(await c.envoyer(id), { envoyes: 3, bloques: 1, restants: 0, hors_public: 1 });
  assert.ok(!envoyes.includes('d@exemple.fr'));
  const d = await actionDe(db, 'campagne', 'd');
  assert.equal(d.statut, 'expiree');
  assert.equal(d.raison, 'plus dans le public : aucun jour actif depuis 7 jours');
  assert.equal((await c.une(id)).membres.find((m) => m.user_id === 'd@exemple.fr').statut, 'exclu');
});

test('le clic d’une relance dans Aujourd’hui relit le public : sortie, elle ne part pas ; l’essai à l’adresse de test ne relit rien (EW-104)', async () => {
  const { db, c, usage, envoyes, avancer } = monterCommerciaux();
  const id = await c.creer(DIX);
  await c.preparer(id);
  await c.envoyer(id);
  avancer(3);
  for (const k of ['ra', 'rb', 'rc', 'rd']) usage[k] = ACTIF('2026-12-05');
  await c.relances();
  const relance = await actionDe(db, 'campagne_relance', 'b');
  usage.rb = ACTIF('2026-12-05', 0);
  assert.equal((await c.envoyerUne(relance.id, { canal: 'test_moi' })).statut, 'envoye');
  assert.equal(envoyes.at(-1), 'test@exemple.fr');
  const avant = envoyes.length;
  assert.deepEqual(await c.envoyerUne(relance.id, { canal: 'email' }), { statut: 'bloquee', raison: 'plus dans le public : aucune tournée lancée' });
  assert.equal(envoyes.length, avant, 'rien n’est parti');
  assert.equal((await db.lire('crm_actions', relance.id)).statut, 'expiree');
  const a = await actionDe(db, 'campagne_relance', 'a');
  assert.equal((await c.envoyerUne(a.id, { canal: 'email' })).statut, 'envoye');
});

test('la passe relit les actions de campagne prêtes : hors public, expirée ; base absente ou usage illisible, à vérifier sans rien expirer, puis levé (EW-104)', async () => {
  const { db, c, usage, couperBase } = monterCommerciaux();
  const id = await c.creer(DIX);
  await c.preparer(id);
  couperBase(true);
  assert.deepEqual(await c.relire(), { relues: 4, expirees: 0, a_verifier: 4, levees: 0 });
  assert.ok((await db.lister('crm_actions')).every((a) => a.statut === 'prete' && /usage illisible/.test(a.a_verifier)));
  assert.equal((await c.envoyer(id)).envoyes, 0, 'à vérifier : rien ne part');
  couperBase(false);
  usage.rb = ACTIF('2026-11-01');
  usage.rc = { ...ACTIF('2026-12-01'), lisible: false };
  usage.rd = null;
  const attendu = { relues: 4, expirees: 1, a_verifier: 0, levees: 1, raisons: { 'aucun jour actif depuis 7 jours': 1 } };
  const avant = JSON.stringify(await db.lister('crm_actions'));
  assert.deepEqual(await c.relire({ simuler: true }), attendu, 'le rejeu compte la même chose');
  assert.equal(JSON.stringify(await db.lister('crm_actions')), avant, 'le rejeu n’écrit rien');
  assert.deepEqual(await c.relire(), { relues: 4, expirees: 1, a_verifier: 0, levees: 1, raisons: { 'aucun jour actif depuis 7 jours': 1 } });
  assert.equal((await actionDe(db, 'campagne', 'a')).a_verifier, null);
  assert.equal((await actionDe(db, 'campagne', 'b')).statut, 'expiree');
  for (const k of ['c', 'd']) {
    const a = await actionDe(db, 'campagne', k);
    assert.equal(a.statut, 'prete');
    assert.match(a.a_verifier, /usage illisible/);
  }
  // Le fondateur a vérifié ce point : la passe ne le remet pas.
  const cc = await actionDe(db, 'campagne', 'c');
  await db.ecrire('crm_actions', cc.id, { a_verifier: null, verifie: cc.a_verifier });
  await c.relire();
  assert.equal((await db.lire('crm_actions', cc.id)).a_verifier, null);
});

test('seul l’état se relit, jamais la date d’entrée : un commercial récent devenu ancien reste ; plus commercial, il sort (EW-104)', async () => {
  let t = T0;
  const users = ['p', 'q'].map((k) => ({ id: `${k}@exemple.fr`, locale: 'fr', role: 'field_sales', created_at: jours(-170).toISOString(), subscription_active: true, plan: 'monthly' }));
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const porte = porteEnvoi({ db, maintenant: () => t, lireRevenueCat: async () => ({}), envoyerResend: async () => ({ id: 'r' }) });
  const c = campagnes(db, { porte, maintenant: () => t });
  const id = await c.creer({ ...DIX, filtre: 'commerciaux_recents' });
  await c.preparer(id);
  t = jours(30);
  await db.ecrire('users', 'q@exemple.fr', { role: 'delivery' });
  assert.equal((await c.relire()).expirees, 1);
  assert.equal((await actionDe(db, 'campagne', 'p')).statut, 'prete', 'inscrit depuis plus de 6 mois : reste');
  assert.equal((await actionDe(db, 'campagne', 'q')).raison, 'plus dans le public : plus commercial');
});
