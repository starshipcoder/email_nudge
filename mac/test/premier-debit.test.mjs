// Q-EW-69 (fondateur, 23/11) : résilié juste après son 1er débit sans avoir utilisé l'app pendant l'essai, rien ne
// lui est écrit ; s'il l'a utilisée, il reçoit le même e-mail que les autres. Données inventées, base en mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { aUtiliseEssai, departApresPremierDebit, dossierDe } from '../dossier.mjs';
import { baseEnMemoire, suivi } from '../suivi.mjs';
import { preparer } from '../preparer.mjs';

const H = 3600000;
const T = new Date('2026-11-22T10:00:00Z');
const t = (heures) => T.getTime() + heures * H;
const jour = (ms) => new Date(ms).toISOString().slice(0, 10);

// Une personne : essai il y a 8 jours, débit il y a 30 h, arrêt `arretH` heures après le débit ; usage pendant l'essai.
function sources({ arretH = 6, usage = [], renouvele = false, sansEssai = false } = {}) {
  const mp = new DatabaseSync(':memory:');
  mp.exec(`CREATE TABLE evenements (id TEXT, proprietes TEXT);
    CREATE TABLE propres (id TEXT, nom TEXT, temps INT, jour TEXT, utilisateur TEXT, a_exclure TEXT, formule TEXT);`);
  let n = 0;
  const ev = (nom, ms, props = {}, utilisateur = 'p1') => {
    n += 1;
    mp.prepare('INSERT INTO evenements VALUES (?, ?)').run(`e${n}`, JSON.stringify(props));
    mp.prepare('INSERT INTO propres VALUES (?, ?, ?, ?, ?, ?, ?)').run(`e${n}`, nom, Math.floor(ms / 1000), jour(ms), utilisateur, '', 'mensuel');
  };
  const rc = { original_app_user_id: 'rcA', original_transaction_id: 'P1' };
  const debit = t(-30);
  if (sansEssai) ev('rc_initial_purchase_event', debit, rc, 'rcA');
  else { ev('rc_trial_started_event', t(-8 * 24), rc, 'rcA'); ev('rc_trial_converted_event', debit, rc, 'rcA'); }
  if (renouvele) ev('rc_renewal_event', debit + 2 * H, rc, 'rcA');
  ev('rc_cancellation_event', debit + arretH * H, { ...rc, cancel_reason: 'UNSUBSCRIBE' }, 'rcA');
  for (const [nom, heures] of usage) ev(nom, t(heures));
  // Usage après le débit : il ne compte pas pour l'essai.
  ev('Action-startRoute', t(-1));
  // Une base à jour : un événement d'une autre personne il y a une heure.
  ev('Screen-ContactMap', t(-1), {}, 'quelqu_un_d_autre');
  const fin = Math.floor(t(-1) / 1000);
  return { mixpanel: mp, utilisateurs: null, liens: new Map([['rcA', 'p1']]), zones: new Map(), fin, arret: debit + arretH * H };
}

const installe = [['Screen-Onboarding', -8 * 24 + 1]];
const deuxJours = [['Screen-Onboarding', -8 * 24 + 1], ['Screen-ContactMap', -5 * 24]];
const tournee = [['Action-startRoute', -8 * 24 + 2]];

test('la mesure : jours actifs et tournées entre le début de l’essai et le 1er débit, seuil 48 h', () => {
  const s = sources({ usage: deuxJours });
  const d = dossierDe({ rc: 'rcA', sources: s, maintenant: T });
  assert.deepEqual(d.essai, { jours_actifs: 2, tournees: 0 });
  assert.equal(departApresPremierDebit(d.abonnement, s.arret), true);
  assert.equal(aUtiliseEssai(d.essai), true);
  assert.equal(aUtiliseEssai({ jours_actifs: 1, tournees: 0 }), false, 'le jour de l’installation seul ne compte pas');
  assert.equal(aUtiliseEssai({ jours_actifs: 1, tournees: 1 }), true, 'une tournée lancée suffit');
  assert.equal(aUtiliseEssai(null), false);
});

test('« juste après » : moins de 48 h après un seul débit, venu d’un essai', () => {
  const lire = (o) => { const s = sources(o); return departApresPremierDebit(dossierDe({ rc: 'rcA', sources: s, maintenant: T }).abonnement, s.arret); };
  assert.equal(lire({ arretH: 47 }), true);
  assert.equal(lire({ arretH: 49 }), false);
  assert.equal(lire({ arretH: 6, renouvele: true }), false, 'deux débits : pas le premier');
  assert.equal(lire({ arretH: 6, sansEssai: true }), false, 'un achat sans essai : pas d’essai oublié');
});

async function passe(s, db = null) {
  db ??= baseEnMemoire({ users: [{ id: 'inscrit@exemple.fr', revenuecat_id: 'rcA', locale: 'fr' }], crm_reglages: [{ id: 'general', signature: 'Prénom' }] });
  const faits = [{ nom: 'rc_cancellation_event', temps: s.arret, ids: ['rcA'], transaction: 'P1', type: 'NORMAL', raison: 'UNSUBSCRIBE' }];
  const dossierPour = (rc, user) => dossierDe({ rc, sources: s, maintenant: T, user });
  // La résiliation se prépare 24 h après l'arrêt : la passe a lieu au plus tôt à ce moment ; le dossier reste lu à T.
  const maintenant = new Date(Math.max(T.getTime(), s.arret + 25 * H));
  const r = await preparer({ db, faits, tournees: () => 0, maintenant, dossierPour });
  return { r, actions: await db.lister('crm_actions'), db };
}

test('sans usage pendant l’essai, rien à envoyer : une action close, hors d’Aujourd’hui ; la passe le compte', async () => {
  const { r, actions, db } = await passe(sources({ usage: installe }));
  assert.equal(r.creees, 0);
  assert.equal(r.essai_oublie, 1);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].statut, 'sans_envoi');
  assert.equal(actions[0].corps, undefined, 'aucun texte préparé');
  assert.equal((await suivi(db).aujourdhui()).length, 0);
});

test('la décision « rien » est gardée : une passe suivante, base en retard, ne crée pas d’e-mail', async () => {
  const s = sources({ usage: installe });
  const { db } = await passe(s);
  const { r, actions } = await passe({ ...s, fin: Math.floor(t(-48) / 1000) }, db);
  assert.equal(r.creees, 0);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].statut, 'sans_envoi');
});

test('arrêt vu par la fiche le jour du débit, que la base (arrêtée à la veille) n’a pas encore : un doute, pas un e-mail sûr', async () => {
  // L'essai est dans la base, le débit et l'arrêt sont d'aujourd'hui : la base ne les montre pas.
  const mp = new DatabaseSync(':memory:');
  mp.exec(`CREATE TABLE evenements (id TEXT, proprietes TEXT);
    CREATE TABLE propres (id TEXT, nom TEXT, temps INT, jour TEXT, utilisateur TEXT, a_exclure TEXT, formule TEXT);`);
  const ev = (id, nom, ms, props, u) => { mp.prepare('INSERT INTO evenements VALUES (?, ?)').run(id, JSON.stringify(props));
    mp.prepare('INSERT INTO propres VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, nom, Math.floor(ms / 1000), jour(ms), u, '', 'mensuel'); };
  ev('e1', 'rc_trial_started_event', t(-8 * 24), { original_app_user_id: 'rcA', original_transaction_id: 'P1' }, 'rcA');
  ev('e2', 'Screen-Onboarding', t(-8 * 24 + 1), {}, 'p1');
  ev('e3', 'Screen-ContactMap', t(-12), {}, 'quelqu_un_d_autre');
  const s = { mixpanel: mp, utilisateurs: null, liens: new Map([['rcA', 'p1']]), zones: new Map(), fin: Math.floor(t(-12) / 1000), arret: t(-1) };
  const { r, actions } = await passe(s);
  assert.equal(r.essai_oublie, undefined);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].statut, 'prete');
  assert.match(actions[0].a_verifier, /débit n'est pas encore dans la base.*ne rien envoyer/);
});

test('avec usage pendant l’essai, le même e-mail que les autres résiliés, sans point à vérifier de plus', async () => {
  for (const usage of [deuxJours, tournee]) {
    const { r, actions } = await passe(sources({ usage }));
    assert.equal(actions.length, 1);
    assert.equal(actions[0].type, 'resiliation');
    assert.equal(actions[0].a_verifier, undefined);
    assert.equal(r.essai_oublie, undefined);
  }
});

test('un arrêt plus de 48 h après le débit reçoit l’e-mail, même sans usage pendant l’essai', async () => {
  const { actions } = await passe(sources({ arretH: 60, usage: installe }));
  assert.equal(actions.length, 1);
});

test('usage illisible (base en retard) : l’action est préparée, avec le point à vérifier qui dit quoi faire', async () => {
  const s = { ...sources({ usage: installe }), fin: Math.floor(t(-48) / 1000) };
  const { actions } = await passe(s);
  assert.equal(actions.length, 1);
  assert.match(actions[0].a_verifier, /juste après son 1er débit.*ne rien envoyer/);
});
