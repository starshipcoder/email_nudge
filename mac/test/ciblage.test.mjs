// EW-104 : le tableau des e-mails contre le statut réel, sur des données inventées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abonnementDe, POUR_QUI, tableauEmails, tableauStatuts, texteCiblage, usageAu } from '../ciblage.mjs';
import { SORTES_AUTO } from '../sortes.mjs';
import { FILTRES_CAMPAGNE } from '../campagnes.mjs';

const QUAND = '2026-12-10T10:00:00Z';
const s = (abonnement, usage) => ({ abonnement, usage });

test('le statut : abonnement d’abord lu sur la fiche puis Mixpanel, usage du premier qui va', () => {
  assert.equal(abonnementDe('payant', null), 'payant');
  assert.equal(abonnementDe('gratuit', { premier_paiement: '2026-10-01', resilie_le: null }), 'payant');
  assert.equal(abonnementDe('gratuit', { premier_paiement: '2026-10-01', resilie_le: '2026-11-01' }), 'parti');
  assert.equal(abonnementDe('essai', null), 'essai');
  assert.equal(abonnementDe('gratuit', {}), 'aucun');
  const base = { lisible: true, inscrit_le: '2026-09-01T00:00:00Z', tournees: 3, quand: QUAND };
  assert.equal(usageAu({ ...base, inscrit_le: '2026-12-08T00:00:00Z', lisible: false }), 'nouveau');
  assert.equal(usageAu({ ...base, lisible: false }), 'illisible');
  assert.equal(usageAu({ ...base, tournees: 0, dernier_jour: '2026-12-09' }), 'jamais_servi');
  assert.equal(usageAu({ ...base, dernier_jour: '2026-12-04' }), 'regulier');
  assert.equal(usageAu({ ...base, dernier_jour: '2026-11-20' }), 'en_pause');
  assert.equal(usageAu({ ...base, dernier_jour: '2026-10-01' }), 'endormi');
});

test('chaque sorte automatique et chaque filtre de campagne dit pour qui son texte est écrit', () => {
  for (const sorte of [...SORTES_AUTO, 'bug_corrige']) assert.ok(POUR_QUI[sorte], sorte);
  for (const f of Object.keys(FILTRES_CAMPAGNE)) assert.ok(POUR_QUI[`campagne:${f}`], f);
});

test('les deux tableaux : relances mal ciblées marquées, trous et silences à part, sans rien d’une personne', () => {
  const emails = tableauEmails([
    { type: 'campagne_relance', filtre: 'commerciaux_actifs', campagne: 'Dix conversations', moment: 'prêt', statut: s('aucun', 'endormi') },
    { type: 'campagne_relance', filtre: 'commerciaux_actifs', campagne: 'Dix conversations', moment: 'prêt', statut: s('aucun', 'jamais_servi') },
    { type: 'campagne_relance', filtre: 'commerciaux_actifs', campagne: 'Dix conversations', moment: 'prêt', statut: s('payant', 'regulier') },
    { type: 'campagne_relance', filtre: 'commerciaux_actifs', campagne: 'Dix conversations', moment: 'prêt', statut: s('aucun', 'illisible') },
    { type: 'essai_j2', moment: 'envoyé', statut: s('essai', 'regulier') },
    { type: 'sorte_inconnue', moment: 'prêt', statut: s('aucun', 'regulier') },
  ]);
  const relance = emails.find((e) => e.nom === 'relance « Dix conversations »');
  assert.deepEqual({ pret: relance.pret, mal: relance.mal_cible, illisible: relance.illisible }, { pret: 4, mal: 2, illisible: 1 });
  assert.equal(emails.find((e) => e.nom === 'essai_j2').mal_cible, 0);
  assert.equal(emails.find((e) => e.nom === 'sorte_inconnue').pour, 'non déclaré');
  const statuts = tableauStatuts([
    { statut: s('aucun', 'endormi'), silence: null }, { statut: s('aucun', 'endormi'), silence: null },
    { statut: s('essai', 'regulier'), silence: null }, { statut: s('aucun', 'nouveau'), silence: 'désinscrits ou adresse arrêtée' },
  ], [{ statut: s('essai', 'regulier') }]);
  assert.deepEqual(statuts.lignes.map((l) => [l.statut, l.personnes, l.emails, l.trou]), [['aucun · endormi', 2, 0, true], ['essai · regulier', 1, 1, false]]);
  assert.deepEqual(statuts.silences, { 'désinscrits ou adresse arrêtée': 1 });
  const texte = texteCiblage({ emails, statuts, baseJusqua: '2026-12-09T23:00:00Z', le: new Date(QUAND) });
  assert.match(texte, /!aucun · endormi 1/);
  assert.match(texte, /TROU \? aucun · endormi : 2 personne\(s\), 0 e-mail\(s\)/);
  assert.match(texte, /En tout : 2 e-mail\(s\) mal ciblé\(s\), 1 trou\(s\) possible\(s\)/);
  assert.doesNotMatch(texte, /@/);
});
