// BUG-EW-15 : un ancien utilisateur qui recrée un compte (nouvel identifiant RevenueCat, nouvelle fiche) n'est pas un
// nouveau venu : ni bienvenue, ni relance d'onboarding. Données inventées, sans réseau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { baseEnMemoire } from '../suivi.mjs';
import { cleUtilisateur } from '../envoi.mjs';
import { ANCIEN_JOURS, ancienUtilisateur, indexIds, personneDe } from '../dossier.mjs';
import { preparer } from '../preparer.mjs';
import { preparerContacts } from '../contacter.mjs';
import { ancienChezRevenueCat } from '../regle.mjs';

const T = new Date('2026-12-02T10:00:00Z');
const H = 3600000;
const avant = (heures) => new Date(T.getTime() - heures * H).toISOString();
const jourDe = (iso) => iso.slice(0, 10);
const REGLAGES = { id: 'general', signature: 'Prénom, créateur d’Easy Way', en_essai: ['bienvenue'] };
const PAS_FINI = { onboarding: { metier: null, besoins: [], source: null, fini: false, abandonne: false }, imports: [],
  tournees: { creees: 0, optimisees: 0, optimisations_ratees: 0, demarrees: 0, arrets_max: null } };
// Un dossier comme dossierDe le rend, réduit à ce qui compte ici.
const dossier = (rc, premierJour, plus = {}) => ({ rc, personne: `p-${rc}`, lie: true, pays: 'FR', questionnaire: null, calcule_le: jourDe(T.toISOString()),
  a_jour: { base_jusqu_a: avant(10), en_retard: false }, abonnement: {}, parcours: PAS_FINI,
  usage: { metier: null, premier_jour: premierJour, dernier_jour: premierJour, jours_actifs: 1, tournees: 0, semaines: Array(12).fill(0), signaux: [], zones: [], zones_jamais: [] },
  ...plus });

test('l’id RevenueCat cité dans les propriétés d’un événement, sous un autre distinct_id, relie à sa personne', () => {
  const mp = new DatabaseSync(':memory:');
  mp.exec(`CREATE TABLE evenements (id TEXT, distinct_id TEXT, proprietes TEXT);
    CREATE TABLE propres (id TEXT, nom TEXT, utilisateur TEXT, a_exclure TEXT);`);
  const ev = (id, distinct, props, nom, utilisateur, exclure = '') => {
    mp.prepare('INSERT INTO evenements VALUES (?, ?, ?)').run(id, distinct, JSON.stringify(props));
    mp.prepare('INSERT INTO propres VALUES (?, ?, ?, ?)').run(id, nom, utilisateur, exclure);
  };
  ev('1', 'd:ancien', { identite: { rc: '$RCAnonymousID:abc123' } }, 'Screen-ContactMap', 'pAncien');
  ev('2', 'd:exclu', { x: '$RCAnonymousID:def456' }, 'Screen-ContactMap', 'pExclu', 'test');
  ev('3', 'd:rc', { app_user_id: '$RCAnonymousID:fff999' }, 'rc_renewal_event', 'pRc');
  const dossierBase = mkdtempSync(join(tmpdir(), 'iris-'));
  const base = join(dossierBase, 'easyway.sqlite');
  writeFileSync(base, 'x');
  const ids = indexIds(mp, base);
  assert.equal(personneDe({ liens: new Map(), ids }, '$RCAnonymousID:abc123'), 'pAncien');
  // Un événement exclu (appareil de test) ou envoyé par RevenueCat ne relie personne.
  assert.equal(ids.has('$RCAnonymousID:def456'), false);
  assert.equal(ids.has('$RCAnonymousID:fff999'), false);
});

test(`ancien utilisateur : usage ou abonnement au moins ${ANCIEN_JOURS} jours avant l’inscription de la fiche`, () => {
  const fiche = { created_at: '2026-12-02T09:00:00Z' };
  assert.equal(ancienUtilisateur(dossier('r', '2025-07-10'), fiche), true);
  assert.equal(ancienUtilisateur(dossier('r', null, { abonnement: { premier_paiement: '2026-02-01' } }), fiche), true);
  // Un nouveau : son usage commence le jour de l'inscription, ou quelques jours avant (installé, revenu plus tard).
  assert.equal(ancienUtilisateur(dossier('r', '2026-12-02'), fiche), false);
  assert.equal(ancienUtilisateur(dossier('r', '2026-11-28'), fiche), false);
  // Sans lien à Mixpanel, sans dossier ou sans date d'inscription, on ne sait pas : rien ne change.
  assert.equal(ancienUtilisateur(dossier('r', '2025-07-10', { lie: false }), fiche), false);
  assert.equal(ancienUtilisateur(null, fiche), false);
  assert.equal(ancienUtilisateur(dossier('r', '2025-07-10'), {}), false);
});

test('pas de bienvenue à un ancien utilisateur qui recrée un compte', async () => {
  const users = [
    { id: 'ancien@exemple.fr', locale: 'fr', created_at: avant(2), revenuecat_id: 'rcAncien' },
    { id: 'nouveau@exemple.fr', locale: 'fr', created_at: avant(2), revenuecat_id: 'rcNouveau' },
  ];
  const dossierPour = (rc) => dossier(rc, rc === 'rcAncien' ? '2024-08-15' : jourDe(avant(2)));
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const r = await preparer({ db, faits: [], tournees: () => 0, maintenant: T, dossierPour });
  assert.equal(r.creees, 1);
  assert.equal(r.evitees['ancien utilisateur'], 1);
  assert.deepEqual((await db.lister('crm_actions')).map((a) => a.user_id), ['nouveau@exemple.fr']);
});

// 09/12 : « ancien » se lit chez RevenueCat dès l'inscription (première apparition, achats), Mixpanel en secours.
test('RevenueCat dit l’ancien dès l’inscription, sans attendre le relevé de nuit', async () => {
  const users = [
    { id: 'ancien@exemple.fr', locale: 'fr', created_at: avant(2), revenuecat_id: 'rcAncien' },
    { id: 'nouveau@exemple.fr', locale: 'fr', created_at: avant(2), revenuecat_id: 'rcNouveau' },
  ];
  const comptes = { rcAncien: { subscriber: { first_seen: '2025-01-01T10:00:00Z', subscriptions: {} } },
    rcNouveau: { subscriber: { first_seen: avant(30), subscriptions: {} } } };
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  const r = await preparer({ db, faits: [], tournees: () => 0, maintenant: T, dossierPour: () => null, lireRevenueCat: async (rc) => comptes[rc] });
  assert.equal(r.evitees['ancien utilisateur'], 1);
  assert.deepEqual((await db.lister('crm_actions')).map((a) => a.user_id), ['nouveau@exemple.fr']);
  // Un achat ancien suffit aussi ; RevenueCat en panne ne bloque rien (Mixpanel en secours).
  assert.equal(ancienChezRevenueCat({ subscriber: { subscriptions: { m: { original_purchase_date: '2025-03-01T00:00:00Z' } } } }, users[0]), true);
  const db2 = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  assert.equal((await preparer({ db: db2, faits: [], tournees: () => 0, maintenant: T, dossierPour: () => null, lireRevenueCat: async () => { throw new Error('panne'); } })).creees, 2);
});

// 09/12 : la bienvenue préparée avant que le relevé de nuit relie le compte à son historique expire à la passe suivante.
test('une bienvenue déjà prête expire quand la personne se révèle ancienne', async () => {
  const users = [{ id: 'ancien@exemple.fr', locale: 'fr', created_at: avant(10), revenuecat_id: 'rcAncien' }];
  const db = baseEnMemoire({ users, crm_reglages: [REGLAGES] });
  // Première passe : pas encore relié (pas de dossier) ; la bienvenue se prépare.
  assert.equal((await preparer({ db, faits: [], tournees: () => 0, maintenant: T, dossierPour: () => null })).creees, 1);
  // Passe suivante : le relevé l'a relié à un usage depuis janvier.
  const r = await preparer({ db, faits: [], tournees: () => 0, maintenant: new Date(T.getTime() + H), dossierPour: (rc) => dossier(rc, '2026-01-05') });
  assert.equal(r.expirees, 1);
  const [a] = await db.lister('crm_actions');
  assert.equal(a.statut, 'expiree');
  assert.match(a.raison, /ancien/);
});

test('pas de relance d’onboarding à un ancien utilisateur qui recrée un compte', async () => {
  const inscrit = (id) => ({ id, revenuecat_id: `rc-${id}`, locale: 'fr', created_at: avant(48), onboarding_complete: false });
  const db = baseEnMemoire({ crm_reglages: [REGLAGES], users: [inscrit('ancien@exemple.fr'), inscrit('nouveau@exemple.fr')] });
  const dossierPour = (rc) => dossier(rc, rc === 'rc-ancien@exemple.fr' ? '2025-07-10' : jourDe(avant(48)));
  const r = await preparerContacts({ db, dossierPour, maintenant: T });
  assert.equal(r.onboarding, 1);
  assert.equal(r['ancien utilisateur'], 1);
  assert.equal(db.donnees.crm_actions.has(`onboarding__${cleUtilisateur('ancien@exemple.fr')}`), false);
  assert.ok(db.donnees.crm_actions.has(`onboarding__${cleUtilisateur('nouveau@exemple.fr')}`));
});
