// EW-72 : l'e-mail des premiers clients à J2, le groupe sans e-mail et la mesure. Base en mémoire, adresses inventées
// (@exemple.fr), sans réseau : rien n'est envoyé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { baseEnMemoire, suivi } from '../suivi.mjs';
import { cleUtilisateur, porteEnvoi } from '../envoi.mjs';
import { MODELES, rendre } from '../modeles.mjs';
import { preparer } from '../preparer.mjs';
import { enEssai } from '../sortes.mjs';
import { texteDe } from '../modeles.mjs';
import { EVENEMENTS_CLIENT, MESURE, groupeDe, lecteurClients, mesurer } from '../premiers-clients.mjs';

const T = new Date('2026-12-07T10:00:00Z');
const H = 3600000;
const il_y_a = (h) => new Date(T.getTime() - h * H).toISOString();
const SIG = 'Signature inventée';

// Des adresses inventées, choisies par le vrai tirage pour tomber dans le groupe voulu.
function adresses(groupe, n, prefixe) {
  const l = [];
  for (let i = 0; l.length < n; i += 1) { const a = `${prefixe}${i}@exemple.fr`; if (groupeDe(cleUtilisateur(a)) === groupe) l.push(a); }
  return l;
}
const [E1, E2, E3, E4, E5, E6] = adresses('email', 6, 'e');
const [S1] = adresses('sans_email', 1, 's');

// Personne n'a de client, sauf qui est dans `avec` ; `illisibles` ne se lit pas dans Mixpanel.
const lecteur = ({ avec = [], illisibles = [] } = {}) => (rc) => (illisibles.includes(rc) ? null : avec.includes(rc));

async function passe(users, { reglages = {}, actions = [], fiches = [], clients = lecteur(), maintenant = T } = {}) {
  const db = baseEnMemoire({ users, crm_reglages: [{ id: 'general', signature: SIG, ...reglages }], crm_actions: actions, crm_fiches: fiches });
  const r = await preparer({ db, faits: [], tournees: () => 0, maintenant, clientsEntre: clients });
  return { db, r, pc: (await db.lister('crm_actions')).filter((a) => a.type === 'premiers_clients') };
}

test('le tirage est stable et coupe en deux', () => {
  const cles = Array.from({ length: 2000 }, (_, i) => cleUtilisateur(`n${i}@exemple.fr`));
  assert.deepEqual(cles.map(groupeDe), cles.map(groupeDe));
  const email = cles.filter((c) => groupeDe(c) === 'email').length;
  assert.ok(email > 900 && email < 1100, `${email} sur 2000 dans le groupe e-mail`);
});

test('seuls les nouveaux du groupe e-mail sans aucun client, à partir de J2, le reçoivent', async () => {
  const users = [
    { id: E1, revenuecat_id: 'r1', locale: 'fr', created_at: il_y_a(49) }, // reçoit
    { id: E2, revenuecat_id: 'r2', locale: 'en', created_at: il_y_a(30) }, // trop tôt
    { id: E3, revenuecat_id: 'r3', locale: 'fr', created_at: il_y_a(50) }, // client vu dans Mixpanel
    { id: E4, revenuecat_id: 'r4', locale: 'fr', created_at: il_y_a(50), contacts_total: 3 }, // client vu sur la fiche
    { id: E5, revenuecat_id: 'r5', locale: 'fr', created_at: il_y_a(50) }, // illisible dans Mixpanel
    { id: E6, revenuecat_id: 'r6', locale: 'fr', created_at: il_y_a(50), is_test_user: true }, // compte de test
    { id: S1, revenuecat_id: 's1', locale: 'fr', created_at: il_y_a(50) }, // groupe sans e-mail
    { id: 'v@exemple.fr', revenuecat_id: 'v', locale: 'fr', created_at: il_y_a(24 * 5) }, // trop vieux
  ];
  const { db, r, pc } = await passe(users, { clients: lecteur({ avec: ['r3'], illisibles: ['r5'] }) });
  assert.deepEqual(pc.map((a) => a.user_id), [E1]);
  assert.equal(r.evitees['ajout de clients illisible'], 1);
  const a = { ...pc[0], ...texteDe(pc[0], SIG) };
  assert.equal(a.statut, 'prete');
  assert.equal(a.sujet, MODELES.premiers_clients.fr[0]);
  assert.equal(a.corps, rendre('premiers_clients', 'fr', { signature: SIG }).corps);
  // Échéance à J4 sans essai.
  assert.equal(new Date(a.echeance).getTime(), new Date(users[0].created_at).getTime() + 4 * 24 * H);
  // Le groupe de chaque nouveau est gardé, sans adresse ; le compte de test n'en a pas.
  const groupes = await db.lister('crm_groupes');
  assert.equal(groupes.find((g) => g.id === cleUtilisateur(S1)).groupe, 'sans_email');
  assert.equal(groupes.find((g) => g.id === cleUtilisateur(E1)).groupe, 'email');
  assert.ok(!groupes.some((g) => g.id === cleUtilisateur(E6)));
  assert.ok(!JSON.stringify(groupes).includes('@'));
});

test('sans lecteur des clients, rien n’est préparé : on ne sait pas qui n’a aucun client', async () => {
  const db = baseEnMemoire({ users: [{ id: E1, revenuecat_id: 'r1', created_at: il_y_a(50) }], crm_reglages: [{ id: 'general', signature: SIG }] });
  await preparer({ db, faits: [], tournees: () => 0, maintenant: T });
  assert.ok(!(await db.lister('crm_actions')).some((a) => a.type === 'premiers_clients'));
});

test('une seule fois : une deuxième passe ne refait rien, même après l’envoi', async () => {
  const users = [{ id: E1, revenuecat_id: 'r1', locale: 'fr', created_at: il_y_a(49) }];
  const { db } = await passe(users);
  await db.ecrire('crm_actions', `premiers_clients__${cleUtilisateur(E1)}`, { statut: 'envoyee' });
  await preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + 5 * H), clientsEntre: lecteur() });
  const pc = (await db.lister('crm_actions')).filter((a) => a.type === 'premiers_clients');
  assert.equal(pc.length, 1);
  assert.equal(pc[0].statut, 'envoyee');
});

test('le groupe reste celui du premier tirage, gardé dans Iris', async () => {
  const users = [{ id: E1, revenuecat_id: 'r1', created_at: il_y_a(10) }];
  const { db } = await passe(users);
  const avant = await db.lire('crm_groupes', cleUtilisateur(E1));
  await preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + 40 * H), clientsEntre: lecteur() });
  assert.deepEqual(await db.lire('crm_groupes', cleUtilisateur(E1)), avant);
});

const bienvenuesDe = async (db) => (await db.lister('crm_actions')).filter((a) => a.type === 'bienvenue').map((a) => a.user_id);

test('la bienvenue va à tous, sans tirage (EW-156) ; le groupe sans e-mail n’a jamais l’e-mail des premiers clients', async () => {
  const users = [{ id: S1, revenuecat_id: 's1', locale: 'fr', created_at: il_y_a(2) }, { id: E1, revenuecat_id: 'r1', locale: 'fr', created_at: il_y_a(2) }];
  // Mesure pas commencée, commencée avant l'inscription, ou après : les deux groupes la reçoivent.
  for (const reglages of [{}, { experience_premiers_clients_debut: il_y_a(5) }, { experience_premiers_clients_debut: il_y_a(1) }]) {
    const { db } = await passe(users, { reglages });
    assert.deepEqual(await bienvenuesDe(db), [S1, E1]);
  }
  // À J2, rien pour le groupe sans e-mail.
  const j2 = await passe(users.map((u) => ({ ...u, created_at: il_y_a(50) })), { reglages: { experience_premiers_clients_debut: il_y_a(60) } });
  assert.deepEqual(j2.pc.map((a) => a.user_id), [E1]);
});

test('aucun rattrapage (EW-156) : qui a été écarté avant le changement ne reçoit pas de bienvenue, à aucune passe', async () => {
  const [, S2, S3] = adresses('sans_email', 3, 's');
  // Les groupes gardés par l'ancien code, sans la marque. S2, inscrit avant la mesure, n'avait pas été écarté ; S3 est nouveau.
  const garde = (a, h) => ({ id: cleUtilisateur(a), experience: 'premiers_clients', groupe: 'sans_email', inscrit_le: il_y_a(h) });
  const db = baseEnMemoire({
    crm_reglages: [{ id: 'general', signature: SIG, experience_premiers_clients_debut: il_y_a(40) }],
    users: [{ id: S1, revenuecat_id: 's1', created_at: il_y_a(20) }, { id: S2, revenuecat_id: 's2', created_at: il_y_a(50) }, { id: S3, revenuecat_id: 's3', created_at: il_y_a(1) }],
    crm_groupes: [garde(S1, 20), garde(S2, 50)],
  });
  const une = (h) => preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + h * H), clientsEntre: lecteur() });
  assert.equal((await une(0)).evitees['écarté avant la bienvenue pour tous'], 1);
  assert.deepEqual(await bienvenuesDe(db), [S2, S3]);
  await une(1);
  assert.deepEqual(await bienvenuesDe(db), [S2, S3]);
});

test('une bienvenue dont l’écriture échoue se refait à la passe suivante, groupe sans e-mail compris (EW-156)', async () => {
  const db = baseEnMemoire({ crm_reglages: [{ id: 'general', signature: SIG, experience_premiers_clients_debut: il_y_a(40) }], users: [{ id: S1, revenuecat_id: 's1', created_at: il_y_a(1) }] });
  const creer = db.creer;
  db.creer = async (c, ...reste) => { if (c === 'crm_actions') throw new Error('Firestore 503'); return creer(c, ...reste); };
  assert.equal((await preparer({ db, faits: [], tournees: () => 0, maintenant: T })).erreurs, 1);
  db.creer = creer;
  await preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + H) });
  assert.deepEqual(await bienvenuesDe(db), [S1]);
});

test('la bienvenue pour tous garde ses gardes (EW-156) : désinscrit, rebond, compte de test, adresse invalide, plus de 72 h', async () => {
  const [A, B, C, D] = adresses('sans_email', 4, 'g');
  const users = [A, B, C, D, 'pas-une-adresse'].map((id, i) => ({ id, revenuecat_id: `g${i}`, created_at: il_y_a(id === D ? 73 : 2), is_test_user: id === C }));
  const { db } = await passe(users, { reglages: { experience_premiers_clients_debut: il_y_a(100) },
    fiches: [{ id: cleUtilisateur(A), desinscrit: true }, { id: cleUtilisateur(B), adresse_invalide: true }] });
  assert.deepEqual(await bienvenuesDe(db), []);
});

test('le rappel de fin d’essai passe avant : pas d’e-mail à moins de 60 + 72 h de la fin de l’essai', async () => {
  const fin = (h) => new Date(T.getTime() + h * H).toISOString();
  const users = [
    { id: E1, revenuecat_id: 'r1', created_at: il_y_a(50), trial_end_date: fin(118) }, // essai de 7 jours : fin à J7, trop proche
    { id: E2, revenuecat_id: 'r2', created_at: il_y_a(50), trial_end_date: fin(24 * 12) }, // essai de 14 jours : il a le temps
    { id: E3, revenuecat_id: 'r3', created_at: il_y_a(50) }, // un rappel est déjà préparé
  ];
  const { pc } = await passe(users, { actions: [{ id: 'essai_j2__x', type: 'essai_j2', user_id: E3, statut: 'prete' }] });
  assert.deepEqual(pc.map((a) => a.user_id), [E2]);
  // Son échéance est J4, bien avant fin - 132 h.
  assert.ok(new Date(pc[0].echeance).getTime() <= new Date(users[1].trial_end_date).getTime() - 132 * H);
});

test('préparé, il expire si la personne ajoute un client ou part avant l’envoi', async () => {
  const users = [{ id: E1, revenuecat_id: 'r1', created_at: il_y_a(49) }, { id: E2, revenuecat_id: 'r2', created_at: il_y_a(49) }, { id: E3, revenuecat_id: 'r3', created_at: il_y_a(49) }];
  const { db } = await passe(users);
  await db.ecrire('users', E2, { contacts_total: 1 });
  await db.ecrire('users', E3, { churned_at: T.toISOString() });
  await preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + H), clientsEntre: lecteur({ avec: ['r1'] }) });
  const statut = async (u) => (await db.lire('crm_actions', `premiers_clients__${cleUtilisateur(u)}`)).statut;
  assert.equal(await statut(E1), 'expiree');
  assert.equal(await statut(E2), 'expiree');
  assert.equal(await statut(E3), 'expiree');
  assert.match((await db.lire('crm_actions', `premiers_clients__${cleUtilisateur(E1)}`)).raison, /a déjà ajouté un client/);
});

test('coupé dans Iris : en essai par défaut, même dans une base dont les réglages datent d’avant', async () => {
  assert.ok(enEssai({}, 'premiers_clients'));
  assert.ok(enEssai({ en_essai: ['bienvenue'] }, 'premiers_clients'));
  assert.ok(enEssai({ en_essai: [] }, 'premiers_clients'));
  assert.ok(!enEssai({ en_essai: [], rendues: ['premiers_clients'] }, 'premiers_clients'));
  // Le fondateur le rend aux utilisateurs : la mesure commence ce jour-là, une fois.
  const db = baseEnMemoire({ crm_reglages: [{ id: 'general', en_essai: ['bienvenue'] }] });
  const s = suivi(db, { maintenant: () => T });
  assert.deepEqual((await s.reglages()).en_essai, ['bienvenue', 'premiers_clients']);
  const r = await s.changerReglage('en_essai', { type: 'premiers_clients', essai: false });
  assert.deepEqual(r.en_essai, ['bienvenue']);
  assert.deepEqual(r.rendues, ['premiers_clients']);
  const debut = r.experience_premiers_clients_debut;
  assert.ok(debut);
  await s.changerReglage('en_essai', { type: 'premiers_clients', essai: true });
  const r2 = await s.changerReglage('en_essai', { type: 'premiers_clients', essai: false });
  assert.equal(String(r2.experience_premiers_clients_debut), String(debut));
});

// La porte : envois ouverts, une action prête.
function porte({ reglages = {}, abonne = { subscriber: { subscriptions: {} } }, fiche = null, autres = [] } = {}) {
  const action = { id: `premiers_clients__${cleUtilisateur(E1)}`, type: 'premiers_clients', user_id: E1, statut: 'prete', sujet: 'S', corps: 'C', echeance: new Date(T.getTime() + 24 * H) };
  const db = baseEnMemoire({
    crm_reglages: [{ id: 'general', envois_coupes: false, a_blanc: false, expediteur: 'X <x@exemple.fr>', repondre_a: 'y@exemple.fr', adresse_test: 't@exemple.fr', ...reglages }],
    users: [{ id: E1, revenuecat_id: 'r1', locale: 'fr' }], crm_actions: [action, ...autres], crm_fiches: fiche ? [{ id: cleUtilisateur(E1), ...fiche }] : [],
  });
  const envoyes = [];
  const p = porteEnvoi({ db, maintenant: () => T, lireRevenueCat: async () => abonne, envoyerResend: async (m) => { envoyes.push(m); return { id: 'r' }; } });
  return { envoyer: () => p.envoyerAction(action.id), envoyes, db };
}
const RENDU = { en_essai: [], rendues: ['premiers_clients'] };

test('la porte : rien ne part tant qu’il est en essai', async () => {
  const p = porte({ reglages: { en_essai: ['bienvenue'] } });
  assert.deepEqual(await p.envoyer(), { statut: 'bloquee', raison: 'en essai : ne part pas aux utilisateurs' });
  assert.equal(p.envoyes.length, 0);
});

test('la porte : rendu aux utilisateurs, il garde l’écart de 72 h avec l’e-mail d’avant', async () => {
  const tot = porte({ reglages: RENDU, fiche: { dernier_envoi_le: new Date(T.getTime() - 50 * H) } });
  assert.deepEqual(await tot.envoyer(), { statut: 'bloquee', raison: 'trop tôt' });
  const ok = porte({ reglages: RENDU, fiche: { dernier_envoi_le: new Date(T.getTime() - 73 * H) } });
  assert.deepEqual(await ok.envoyer(), { statut: 'envoye' });
  assert.equal(ok.envoyes.length, 1);
});

test('la porte : relu chez RevenueCat, il ne part pas à moins de 132 h de la fin d’un essai, ni si un rappel est préparé', async () => {
  const essai = (h) => ({ subscriber: { subscriptions: { p: { period_type: 'trial', expires_date: new Date(T.getTime() + h * H).toISOString(), unsubscribe_detected_at: null } } } });
  assert.deepEqual(await porte({ reglages: RENDU, abonne: essai(120) }).envoyer(), { statut: 'bloquee', raison: "rappel de fin d'essai proche" });
  assert.deepEqual(await porte({ reglages: RENDU, abonne: essai(140) }).envoyer(), { statut: 'envoye' });
  const avecRappel = porte({ reglages: RENDU, autres: [{ id: 'essai_j2__z', type: 'essai_j2', user_id: E1, statut: 'prete' }] });
  assert.deepEqual(await avecRappel.envoyer(), { statut: 'bloquee', raison: "rappel de fin d'essai proche" });
});

test('le texte (fondateur, 08/12) : 6 langues, aucun lien ni liste, des adresses et jamais des clients, l’aide en fin, aucune question, un seul emoji, différent de la bienvenue', () => {
  assert.equal(MODELES.premiers_clients.fr[0], 'Quelques adresses suffisent pour démarrer');
  for (const [lg, [sujet, corps]] of Object.entries(MODELES.premiers_clients)) {
    const texte = rendre('premiers_clients', lg, { signature: SIG });
    assert.ok(!/[?¿]/.test(sujet + corps), `${lg} : pas de question`);
    assert.equal((corps.match(/https:\/\//g) ?? []).length, 0, `${lg} : pas de lien, la bienvenue l’a déjà`);
    assert.equal((corps.match(/^- /gm) ?? []).length, 0, `${lg} : pas de liste`);
    assert.doesNotMatch(sujet + corps, /client|customer|Kunde|cliente/i, `${lg} : livreurs compris, des adresses`);
    assert.equal([...(sujet + corps).matchAll(/\p{Extended_Pictographic}/gu)].length, 1, `${lg} : un seul emoji`);
    assert.ok(texte.corps.endsWith(`\n\n${SIG}`), lg);
    assert.notEqual(sujet, MODELES.bienvenue[lg][0], lg);
  }
});

test('un modèle changé vaut tout de suite pour l’e-mail des premiers clients déjà préparé', async () => {
  const users = [{ id: E1, revenuecat_id: 'r1', locale: 'fr', created_at: il_y_a(49) }];
  const { db } = await passe(users);
  const avant = MODELES.premiers_clients.fr;
  MODELES.premiers_clients.fr = ['Nouveau sujet', 'Nouveau corps\n\n{{signature}}'];
  try {
    // Le texte se rend depuis le modèle à l'affichage et à l'envoi : rien à refaire.
    assert.equal(texteDe(await db.lire('crm_actions', `premiers_clients__${cleUtilisateur(E1)}`), SIG).sujet, 'Nouveau sujet');
  } finally { MODELES.premiers_clients.fr = avant; }
});

test('la mesure : part des nouveaux avec un client en 7 jours (Q-EW-72), e-mail face à sans e-mail, seuil +10 points, lecture à 6 semaines', () => {
  assert.equal(MESURE.jours, 7, 'mesure à 7 jours : l’e-mail J2 part à J3 au plus tôt (fondateur, 08/12)');
  const debut = new Date('2026-10-01T00:00:00Z');
  const reglages = { experience_premiers_clients_debut: debut.toISOString() };
  const g = (i, groupe, jours) => ({ id: `k${i}`, experience: 'premiers_clients', groupe, rc: `rc${i}`, inscrit_le: new Date(debut.getTime() + jours * 24 * H) });
  const groupes = [
    g(1, 'email', 1), g(2, 'email', 2), g(3, 'email', 3), g(4, 'email', 4),
    g(5, 'sans_email', 1), g(6, 'sans_email', 2), g(7, 'sans_email', 3), g(8, 'sans_email', 4),
    g(9, 'email', -2), // inscrit avant le début : pas compté
    g(10, 'email', 5), // illisible
    g(11, 'sans_email', 40), // ses 7 jours ne sont pas passés
  ];
  const ajoutes = new Set(['rc1', 'rc2', 'rc3', 'rc5']);
  const clientsEntre = (rc, depuis, jusqua) => {
    assert.equal(jusqua - depuis, MESURE.jours * 24 * H);
    return rc === 'rc10' ? null : ajoutes.has(rc);
  };
  const avant = mesurer({ groupes, reglages, clientsEntre, maintenant: new Date(debut.getTime() + 41 * 24 * H) });
  assert.deepEqual([avant.email, avant.sans_email], [{ n: 4, ajoutes: 3, part: 75 }, { n: 4, ajoutes: 1, part: 25 }]);
  assert.equal(avant.ecart_points, 50);
  assert.equal(avant.illisibles, 1);
  assert.equal(avant.en_cours, 1);
  assert.equal(avant.verdict, 'en cours');
  assert.equal(avant.seuil_points, 10);
  assert.equal(avant.lecture_le, new Date(debut.getTime() + 42 * 24 * H).toISOString());
  const apres = mesurer({ groupes, reglages, clientsEntre, maintenant: new Date(debut.getTime() + 43 * 24 * H) });
  assert.equal(apres.verdict, 'seuil atteint');
  assert.equal(mesurer({ groupes, reglages: {}, clientsEntre }).verdict, 'pas commencée');
});

test('le lecteur des clients lit la base Mixpanel du Mac : un ajout compte, rien n’est sûr au-delà de la base', () => {
  const mp = new DatabaseSync(':memory:');
  mp.exec("CREATE TABLE propres (utilisateur TEXT, nom TEXT, temps INTEGER, a_exclure TEXT)");
  const jour = (j) => Math.floor((T.getTime() + j * 24 * H) / 1000);
  mp.prepare('INSERT INTO propres VALUES (?, ?, ?, ?)').run('p1', EVENEMENTS_CLIENT[0], jour(-3), '');
  mp.prepare('INSERT INTO propres VALUES (?, ?, ?, ?)').run('p2', 'Action-startRoute', jour(-3), '');
  mp.prepare('INSERT INTO propres VALUES (?, ?, ?, ?)').run('p3', 'Action-createContact', jour(-3), 'robot');
  const sources = { mixpanel: mp, liens: new Map(), ids: new Map([['r1', 'p1'], ['r2', 'p2'], ['r3', 'p3']]), fin: jour(-0.5) };
  const lire = lecteurClients(sources, T);
  assert.equal(lire('r1', 0, T.getTime()), true);
  assert.equal(lire('r2', 0, T.getTime()), false);
  assert.equal(lire('r3', 0, T.getTime()), false);
  assert.equal(lire('inconnu', 0, T.getTime()), null);
  // Une période qui finit après la base : on ne sait pas encore.
  assert.equal(lire('r2', 0, T.getTime() + 3 * 24 * H), null);
  mp.close();
});

// Comme la bienvenue (09/12) : préparé avant que le relevé de nuit relie la personne à un historique ancien, il expire.
test('préparé, il expire si la personne se révèle ancienne utilisatrice', async () => {
  const users = [{ id: E1, revenuecat_id: 'r1', locale: 'fr', created_at: il_y_a(49) }];
  const db = baseEnMemoire({ users, crm_reglages: [{ id: 'general', signature: SIG }] });
  await preparer({ db, faits: [], tournees: () => 0, maintenant: T, clientsEntre: lecteur(), dossierPour: () => null });
  assert.equal((await db.lister('crm_actions')).filter((a) => a.type === 'premiers_clients').length, 1);
  const ancien = (rc) => ({ rc, lie: true, usage: { premier_jour: '2026-01-05' } });
  await preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + H), clientsEntre: lecteur(), dossierPour: ancien });
  const [a] = (await db.lister('crm_actions')).filter((x) => x.type === 'premiers_clients');
  assert.equal(a.statut, 'expiree');
  assert.match(a.raison, /ancien/);
});
