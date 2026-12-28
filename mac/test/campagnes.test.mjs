import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnMemoire } from '../suivi.mjs';
import { cleUtilisateur, porteEnvoi } from '../envoi.mjs';
import { campagnes, verifierCampagne } from '../campagnes.mjs';
import { CAMPAGNE_PARTIS, TEXTES_PARTIS } from '../campagne-partis.mjs';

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

// EW-98 : les commerciaux partis, chacun dans sa langue, sans e-mail d'Iris depuis 14 jours.
test('les commerciaux partis : une tournée, plus rien depuis 30 jours, pas payants, pas d’e-mail depuis 14 jours ; chacun dans sa langue', async () => {
  const parti = { lie: true, tournees: 2, payeur: false, dernier_jour: '2026-10-01', jours_4_semaines: 0 };
  const users = [
    { id: 'p1@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r1' },
    { id: 'p2@exemple.de', locale: 'de-DE', role: 'sales_director', revenuecat_id: 'r2' },
    { id: 'p3@exemple.es', locale: '', role: 'field_sales', revenuecat_id: 'r3' },
    { id: 'p4@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r4' },
    { id: 'p5@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r5' },
    { id: 'p6@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r6' },
    { id: 'p7@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r7' },
    { id: 'p8@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r8' },
    { id: 'p9@exemple.fr', locale: 'fr', role: 'delivery', revenuecat_id: 'r9' },
    { id: 'p10@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r10', subscription_active: true, plan: 'annual' },
    { id: 'p11@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r11' },
    { id: 'p12@exemple.com', locale: 'en', role: 'field_sales', revenuecat_id: 'r12' },
    { id: 'p13@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r13' },
    { id: 'p14@exemple.fr', locale: 'fr', role: 'field_sales', revenuecat_id: 'r14', is_test_user: true },
  ];
  const usage = {
    r1: parti, r2: parti, r3: { ...parti, pays: 'ES' },
    r4: { ...parti, dernier_jour: '2026-11-20' }, // ouvert il y a 12 jours
    r5: { ...parti, tournees: 0 }, // jamais de tournée
    r6: { ...parti, payeur: true },
    r7: { ...parti, lie: false }, // pas retrouvé dans Mixpanel : son usage est inconnu
    r8: parti, r9: parti, r10: parti, r11: parti, r12: parti, r13: parti, r14: parti,
  };
  const fiches = [
    { id: cleUtilisateur('p8@exemple.fr'), dernier_envoi_le: jours(-5).toISOString() },
    { id: cleUtilisateur('p11@exemple.fr'), desinscrit: true },
    { id: cleUtilisateur('p12@exemple.com'), dernier_envoi_le: jours(-20).toISOString() },
  ];
  const actions = [{ id: 'x', type: 'bienvenue', user_id: 'p13@exemple.fr', statut: 'envoyee', maj_le: jours(-3).toISOString() }];
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES], crm_fiches: fiches, crm_actions: actions });
  const essai = { subscriber: { subscriptions: { p: { period_type: 'trial', expires_date: jours(5).toISOString() } } } };
  const envoyes = [];
  const porte = porteEnvoi({ db, maintenant: () => T0, lireRevenueCat: async (rc) => (rc === 'r2' ? essai : {}), envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, usage[rc] ?? null])) });

  assert.deepEqual(await c.apercuDe(CAMPAGNE_PARTIS), { membres: 4, langues: { fr: 1, de: 1, es: 1, en: 1 }, ecartes: { questionnaire: 0, repondu: 0 } });
  assert.equal((await db.lister('crm_campagnes')).length, 0, 'compter n’écrit rien');
  const id = await c.creer(CAMPAGNE_PARTIS);
  assert.deepEqual((await c.apercu(id)).ids, ['p12@exemple.com', 'p1@exemple.fr', 'p2@exemple.de', 'p3@exemple.es']);
  assert.deepEqual(await c.preparer(id), { membres: 4 });
  const parId = Object.fromEntries((await db.lister('crm_actions')).filter((a) => a.type === 'campagne').map((a) => [a.user_id, a]));
  assert.equal(parId['p1@exemple.fr'].langue, 'fr');
  assert.equal(parId['p1@exemple.fr'].traduction_fr, undefined);
  assert.equal(parId['p2@exemple.de'].sujet, TEXTES_PARTIS.de.sujet);
  assert.match(parId['p2@exemple.de'].corps, /Einen schönen Tag,\nPrénom$/);
  assert.equal(parId['p2@exemple.de'].traduction_fr.sujet, TEXTES_PARTIS.fr.sujet);
  assert.equal(parId['p3@exemple.es'].langue, 'es');
  assert.equal(parId['p12@exemple.com'].langue, 'en');
  // Rien n'est parti à la préparation : seul « Envoyer les prêtes » appelle la porte.
  assert.equal(envoyes.length, 0);
  assert.deepEqual(await c.envoyer(id), { envoyes: 3, bloques: 1, restants: 0 });
  assert.equal((await db.lire('crm_actions', parId['p2@exemple.de'].id)).raison, 'abonné entre-temps');
  assert.deepEqual(envoyes.map((m) => m.to).sort(), ['p12@exemple.com', 'p1@exemple.fr', 'p3@exemple.es']);
});

test('une campagne dans toutes les langues demande ses six textes, sans relance ; la page ne les efface pas', async () => {
  const sansAllemand = Object.fromEntries(Object.entries(TEXTES_PARTIS).filter(([l]) => l !== 'de'));
  assert.throws(() => verifierCampagne({ ...CAMPAGNE_PARTIS, textes: sansAllemand }), /en de/);
  assert.throws(() => verifierCampagne({ ...CAMPAGNE_PARTIS, relance_apres_jours: 5, relance_sujet: 'Re', relance_corps: 'x' }), /sans relance/);
  assert.throws(() => verifierCampagne({ ...CAMPAGNE_PARTIS, textes: { ...TEXTES_PARTIS, it: { sujet: 'x', corps: 'Ciao {{prenom}}' } } }), /Variable inconnue/);
  for (const t of Object.values(TEXTES_PARTIS)) {
    assert.ok(t.sujet.length < 60);
    assert.match(t.corps, /\n\{\{signature\}\}$/);
    assert.doesNotMatch(`${t.sujet} ${t.corps}`, /—|https?:|%|€/);
  }
  const db = baseEnMemoire({ users: [], crm_reglages: [REGLAGES] });
  const c = campagnes(db, { porte: null, maintenant: () => T0 });
  const id = await c.creer(CAMPAGNE_PARTIS);
  // La page renvoie le formulaire sans les textes par langue : ils restent.
  await c.modifier(id, { nom: CAMPAGNE_PARTIS.nom, filtre: 'commerciaux_partis', langue: 'toutes', relance_apres_jours: '', hypothese: 'h', mesure: 'm', seuil: 's', lecture: '2026-12-20' });
  assert.equal((await db.lire('crm_campagnes', id)).textes.pt.sujet, TEXTES_PARTIS.pt.sujet);
});

// EW-98 (fondateur, 08/12) : « attention à pas envoyer à ceux qui ont répondu au sondage ».
test('les commerciaux partis : jamais à qui a répondu au questionnaire de départ ou à un e-mail d’Iris, même après la préparation', async () => {
  const parti = { lie: true, tournees: 2, payeur: false, dernier_jour: '2026-10-01', jours_4_semaines: 0 };
  const commercial = (n, plus = {}) => ({ id: `q${n}@exemple.fr`, locale: 'fr', role: 'field_sales', revenuecat_id: `s${n}`, ...plus });
  const users = [
    commercial(1, { churn_survey_reason: '_MainChurnReason.tooExpensive', churn_survey_answered_at: jours(-40).toISOString() }), // questionnaire, sur la fiche
    commercial(2), // questionnaire vu dans Mixpanel seulement
    commercial(3), // a répondu à un e-mail d'Iris (fiche)
    commercial(4), // une réponse reçue par Gmail
    commercial(5), // « a répondu » à une autre campagne
    commercial(6), commercial(7), commercial(8),
  ];
  const usage = Object.fromEntries(users.map((u) => [u.revenuecat_id, u.revenuecat_id === 's2' ? { ...parti, questionnaire: true } : parti]));
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES],
    crm_fiches: [{ id: cleUtilisateur('q3@exemple.fr'), a_repondu_le: jours(-60).toISOString() }],
    crm_messages: [{ id: 'g1', cle: cleUtilisateur('q4@exemple.fr'), user_id: 'q4@exemple.fr', sens: 'recu', source: 'gmail', le: jours(-50).toISOString() }],
    crm_membres: [{ id: 'vieille__q5', campagne_id: 'vieille', user_id: 'q5@exemple.fr', statut: 'repondu' }] });
  const envoyes = [];
  const porte = porteEnvoi({ db, maintenant: () => T0, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, usage[rc] ?? null])) });

  assert.deepEqual(await c.apercuDe(CAMPAGNE_PARTIS), { membres: 3, langues: { fr: 3 }, ecartes: { questionnaire: 2, repondu: 3 } });
  const id = await c.creer(CAMPAGNE_PARTIS);
  assert.deepEqual((await c.apercu(id)).ids, ['q6@exemple.fr', 'q7@exemple.fr', 'q8@exemple.fr']);
  assert.deepEqual(await c.preparer(id), { membres: 3 });
  // Après la préparation : q6 répond à un e-mail d'Iris, q7 remplit le questionnaire de l'app. La porte les refuse.
  await c.repondu(id, 'q6@exemple.fr');
  await db.ecrire('users', 'q7@exemple.fr', { churn_survey_reason: '_MainChurnReason.other' });
  assert.deepEqual(await c.envoyer(id), { envoyes: 1, bloques: 2, restants: 0 });
  assert.deepEqual(envoyes.map((m) => m.to), ['q8@exemple.fr']);
  const raisons = Object.fromEntries((await db.lister('crm_actions')).filter((a) => a.campagne_id === id).map((a) => [a.user_id, a.raison ?? null]));
  assert.equal(raisons['q6@exemple.fr'], 'a déjà répondu');
  assert.equal(raisons['q7@exemple.fr'], 'a répondu au questionnaire de départ');
});

test('les commerciaux partis relisent leur public avant l’envoi : revenu dans l’app ou devenu payant, l’action expire avec sa raison (EW-98, EW-104)', async () => {
  const parti = { lie: true, tournees: 2, payeur: false, dernier_jour: '2026-10-01', jours_4_semaines: 0, lisible: true };
  const users = [1, 2, 3].map((n) => ({ id: `z${n}@exemple.fr`, locale: 'fr', role: 'field_sales', revenuecat_id: `z${n}` }));
  const usage = { z1: parti, z2: parti, z3: parti };
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const envoyes = [];
  const porte = porteEnvoi({ db, maintenant: () => T0, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m.to); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, usage[rc] ?? null])) });
  const id = await c.creer(CAMPAGNE_PARTIS);
  assert.deepEqual(await c.preparer(id), { membres: 3 });
  usage.z2 = { ...parti, dernier_jour: T0.toISOString().slice(0, 10) };
  usage.z3 = { ...parti, payeur: true };
  assert.deepEqual(await c.envoyer(id), { envoyes: 1, bloques: 2, restants: 0, hors_public: 2 });
  assert.deepEqual(envoyes, ['z1@exemple.fr']);
  const raison = async (qui) => (await db.lister('crm_actions')).find((a) => a.user_id === `${qui}@exemple.fr`).raison;
  assert.equal(await raison('z2'), 'plus dans le public : revenu dans l’app depuis moins de 30 jours');
  assert.equal(await raison('z3'), 'plus dans le public : payant');
});

test('le texte des commerciaux partis : le français du fondateur mot pour mot, un seul emoji par langue, vouvoiement', () => {
  assert.equal(TEXTES_PARTIS.fr.sujet, "Ça n'a pas collé avec Easy Way ?");
  assert.equal(TEXTES_PARTIS.fr.corps, "Bonjour,\n\nJe suis Harold, le créateur d'Easy Way. Il y a quelque temps, vous avez essayé l'app sans la garder.\n\nL'app, le prix, autre chose ? J'aimerais savoir pourquoi, même en deux mots 🙂\n\nBonne journée,\n{{signature}}");
  for (const [l, t] of Object.entries(TEXTES_PARTIS)) {
    assert.equal([...`${t.sujet} ${t.corps}`.matchAll(/\p{Extended_Pictographic}/gu)].length, 1, `un seul emoji en ${l}`);
    assert.equal(t.corps.split('\n\n').length, 4, `même découpage en ${l}`);
  }
  assert.match(TEXTES_PARTIS.de.corps, /\bSie\b/);
  assert.doesNotMatch(TEXTES_PARTIS.de.corps, /\b(du|dich|dir)\b/i);
  assert.match(TEXTES_PARTIS.es.sujet, /le convenció/);
  assert.doesNotMatch(TEXTES_PARTIS.es.corps, /\b(tú|te|tu|tienes|probaste)\b/i);
  assert.doesNotMatch(TEXTES_PARTIS.pt.corps, /\btu\b/);
});

// BUG-EW-25 (relecture Codex, 12/12) : le public était relu une fois par lot ; qui en sort pendant le lot ne reçoit rien.
test('le public se relit juste avant chaque envoi : sorti pendant le lot, l’e-mail ne part pas', async () => {
  const parti = { lie: true, tournees: 2, payeur: false, dernier_jour: '2026-10-01', jours_4_semaines: 0, lisible: true };
  const users = [1, 2, 3].map((n) => ({ id: `y${n}@exemple.fr`, locale: 'fr', role: 'field_sales', revenuecat_id: `y${n}` }));
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const envoyes = [];
  // Pendant l'envoi au premier du lot : des deux autres, l'un change de métier, l'autre s'abonne (fiche Firebase).
  const sorties = {};
  const envoyerResend = async (m) => {
    envoyes.push(m.to);
    if (envoyes.length === 1) {
      const [metier, abonne] = users.map((u) => u.id).filter((u) => u !== m.to);
      sorties[metier] = 'plus dans le public : plus commercial';
      sorties[abonne] = 'plus dans le public : payant';
      await db.ecrire('users', metier, { role: 'delivery' });
      await db.ecrire('users', abonne, { subscription_active: true, plan: 'annual' });
    }
    return { id: 'r' };
  };
  const porte = porteEnvoi({ db, maintenant: () => T0, lireRevenueCat: async () => ({}), envoyerResend });
  const c = campagnes(db, { porte, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, parti])) });
  const id = await c.creer(CAMPAGNE_PARTIS);
  assert.deepEqual(await c.preparer(id), { membres: 3 });
  assert.deepEqual(await c.envoyer(id), { envoyes: 1, bloques: 2, restants: 0, hors_public: 2 });
  assert.equal(envoyes.length, 1);
  for (const [qui, raison] of Object.entries(sorties)) {
    const a = (await db.lister('crm_actions')).find((x) => x.user_id === qui);
    assert.equal(a.raison, raison);
    assert.equal(a.statut, 'expiree');
    assert.equal((await c.une(id)).membres.find((x) => x.user_id === qui).statut, 'exclu');
  }
});

// BUG-EW-25 : une réponse rangée seulement dans les messages reçus (relais Gmail), sans fiche ni membre « a répondu ».
test('une réponse rangée seulement dans les messages reçus arrête l’envoi et la relance', async () => {
  const parti = { lie: true, tournees: 2, payeur: false, dernier_jour: '2026-10-01', jours_4_semaines: 0, lisible: true };
  const users = [1, 2].map((n) => ({ id: `x${n}@exemple.fr`, locale: 'fr', role: 'field_sales', revenuecat_id: `x${n}` }));
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const envoyes = [];
  const porte = porteEnvoi({ db, maintenant: () => T0, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m.to); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant: () => T0, usageDe: async (rcs) => new Map(rcs.map((rc) => [rc, parti])) });
  const id = await c.creer(CAMPAGNE_PARTIS);
  assert.deepEqual(await c.preparer(id), { membres: 2 });
  // Après la préparation, une réponse de x1 arrive par Gmail : seul un message reçu est écrit, par sa clé.
  await db.ecrire('crm_messages', 'g1', { cle: cleUtilisateur('x1@exemple.fr'), sens: 'recu', source: 'gmail', le: T0.toISOString() });
  assert.deepEqual(await c.envoyer(id), { envoyes: 1, bloques: 1, restants: 0 });
  assert.deepEqual(envoyes, ['x2@exemple.fr']);
  assert.equal((await db.lister('crm_actions')).find((a) => a.user_id === 'x1@exemple.fr').raison, 'a déjà répondu');

  // La relance d'une campagne ordinaire : une réponse reçue après l'envoi, rangée seulement dans les messages.
  const m = monter();
  const autre = await m.c.creer(BRUT);
  await m.c.preparer(autre);
  await m.c.envoyer(autre);
  m.avancer(1);
  await m.db.ecrire('crm_messages', 'g2', { user_id: 'a@exemple.fr', sens: 'recu', source: 'gmail', le: jours(1).toISOString() });
  // Un message envoyé par le fondateur ne compte pas comme une réponse.
  await m.db.ecrire('crm_messages', 'w1', { user_id: 'b@exemple.fr', sens: 'envoye', source: 'whatsapp', le: jours(1).toISOString() });
  m.avancer(2);
  await m.c.relances();
  const relance = async (qui) => (await m.db.lister('crm_actions')).find((a) => a.type === 'campagne_relance' && a.user_id === qui);
  assert.equal((await m.c.envoyerUne((await relance('a@exemple.fr')).id)).raison, 'a répondu');
  assert.equal((await m.c.envoyerUne((await relance('b@exemple.fr')).id)).statut, 'envoye');
});

// La version Entreprise (stratégie, rang 1 ; fondateur, 27/12 : « prépare l'envoi aux 30 pour le 05/01 ») : les
// responsables commerciaux, sauf qui a déjà répondu à Iris ou reçu un e-mail d'elle depuis 45 jours.
test('les responsables commerciaux : seulement eux, ni tests, ni qui a répondu, ni qui a reçu un e-mail d’Iris depuis 45 jours', async () => {
  const { CAMPAGNE_RESPONSABLES, TEXTES_RESPONSABLES } = await import('../campagne-responsables.mjs');
  const r = (n, plus = {}) => ({ id: `r${n}@exemple.fr`, locale: 'fr', role: 'sales_director', ...plus });
  const users = [
    r(1), r(2, { locale: 'de' }), r(3, { locale: '' }),
    r(4, { is_test_user: true }),
    r(5), // a répondu à un e-mail d'Iris
    r(6), // un e-mail d'Iris il y a 20 jours
    r(7), // un e-mail d'Iris il y a 60 jours : visé
    { id: 'c1@exemple.fr', locale: 'fr', role: 'field_sales' },
  ];
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES],
    crm_fiches: [{ id: cleUtilisateur('r5@exemple.fr'), a_repondu_le: jours(-90).toISOString() },
      { id: cleUtilisateur('r6@exemple.fr'), dernier_envoi_le: jours(-20).toISOString() },
      { id: cleUtilisateur('r7@exemple.fr'), dernier_envoi_le: jours(-60).toISOString() }] });
  const c = campagnes(db, { porte: null, maintenant: () => T0 });
  const id = await c.creer(CAMPAGNE_RESPONSABLES);
  assert.deepEqual(await c.preparer(id), { membres: 4 });
  const parId = Object.fromEntries((await db.lister('crm_actions')).filter((a) => a.type === 'campagne').map((a) => [a.user_id, a]));
  assert.deepEqual(Object.keys(parId).sort(), ['r1@exemple.fr', 'r2@exemple.fr', 'r3@exemple.fr', 'r7@exemple.fr']);
  assert.equal(parId['r2@exemple.fr'].sujet, TEXTES_RESPONSABLES.de.sujet);
  assert.equal(parId['r3@exemple.fr'].langue, 'en');
  for (const t of Object.values(TEXTES_RESPONSABLES)) {
    assert.ok(t.sujet.length < 60);
    assert.match(t.corps, /\n\{\{signature\}\}$/);
    assert.doesNotMatch(`${t.sujet} ${t.corps}`, /—|https?:|%|€/);
  }
});

// Relecture du 27/12 : une réponse arrivée après la préparation arrête l'envoi ; qui attend un e-mail d'une autre
// campagne n'est pas visé ; la relance vise les envoyés sans réponse de la première campagne.
test('les responsables : réponse après la préparation, autre campagne en attente, puis relance des seuls envoyés sans réponse', async () => {
  const { CAMPAGNE_RESPONSABLES, CAMPAGNE_RELANCE, TEXTES_RELANCE } = await import('../campagne-responsables.mjs');
  const r = (n) => ({ id: `r${n}@exemple.fr`, locale: 'fr', role: 'sales_director' });
  let t = T0;
  const db = baseEnMemoire({ users: [r(1), r(2), r(3), r(4)], crm_reglages: [REGLAGES],
    crm_actions: [{ id: 'campagne__x__vieille', type: 'campagne', campagne_id: 'vieille', user_id: 'r4@exemple.fr', statut: 'reportee' }] });
  const envoyes = [];
  const maintenant = () => t;
  const porte = porteEnvoi({ db, maintenant, lireRevenueCat: async () => ({}), envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  const c = campagnes(db, { porte, maintenant });
  const id = await c.creer(CAMPAGNE_RESPONSABLES);
  assert.deepEqual(await c.preparer(id), { membres: 3 }); // r4 attend déjà un e-mail d'une autre campagne
  assert.equal((await c.apercu(id)).membres, 3); // ses propres actions prêtes ne l'écartent pas
  // r2 répond par Gmail entre la préparation et l'envoi.
  await db.creer('crm_messages', 'g1', { cle: cleUtilisateur('r2@exemple.fr'), user_id: 'r2@exemple.fr', sens: 'recu', source: 'gmail', le: T0.toISOString() });
  const envoi = await c.envoyer(id);
  assert.equal(envoi.envoyes, 2);
  assert.deepEqual(envoyes.map((m) => m.to).sort(), ['r1@exemple.fr', 'r3@exemple.fr']);
  // Le lendemain, trop tôt pour la relance.
  t = jours(1);
  assert.equal((await c.apercuDe(CAMPAGNE_RELANCE)).membres, 0);
  // Une semaine plus tard, r3 a répondu : la relance ne vise que r1.
  t = jours(7);
  await c.repondu(id, 'r3@exemple.fr');
  const idRelance = await c.creer(CAMPAGNE_RELANCE);
  assert.deepEqual(await c.preparer(idRelance), { membres: 1 });
  const relance = (await db.lister('crm_actions')).find((a) => a.campagne_id === idRelance);
  assert.equal(relance.user_id, 'r1@exemple.fr');
  assert.equal(relance.sujet, TEXTES_RELANCE.fr.sujet);
  // Une seconde relance ne repart pas aux mêmes.
  assert.equal((await c.apercuDe({ ...CAMPAGNE_RELANCE, nom: 'Autre relance' })).membres, 0);
  assert.deepEqual(Object.keys(TEXTES_RELANCE).sort(), ['de', 'en', 'es', 'fr', 'it', 'pt']);
  for (const x of Object.values(TEXTES_RELANCE)) {
    assert.ok(x.sujet.length < 60);
    assert.doesNotMatch(x.sujet, /^Re ?:/);
    assert.match(x.corps, /\n\{\{signature\}\}$/);
    assert.doesNotMatch(`${x.sujet} ${x.corps}`, /—|https?:|%|€/);
  }
});
