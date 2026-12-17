// INT-EW-144 : le compte des envois d'Iris par sorte et par jour, sans aucune donnée personnelle. Données inventées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAMPS, compter, enCsv, enMarkdown } from '../compter-envois.mjs';

const envoi = (type, le, plus = {}) => ({ id: `${type}__claire.martin@exemple.fr`, type, le, statut: 'envoye', destinataire_reel: 'utilisateur',
  rc: 'rc-secret-1', sujet: 'Bonjour Claire', texte: 'Claire Martin, 06 00 00 00 00', ...plus });

test('un envoi compte au jour de Paris, sous sa sorte', () => {
  const lignes = compter([
    envoi('bienvenue', '2026-12-01T09:00:00Z'), envoi('bienvenue', '2026-12-01T10:00:00Z'),
    envoi('bienvenue', '2026-12-01T23:30:00Z'), envoi('resiliation', '2026-12-01T09:00:00Z'),
  ]);
  assert.deepEqual(lignes, [
    { jour: '2026-12-01', sorte: 'bienvenue', envois: 2 },
    { jour: '2026-12-01', sorte: 'resiliation', envois: 1 },
    { jour: '2026-12-02', sorte: 'bienvenue', envois: 1 },
  ]);
});

test('ni un essai, ni un envoi à blanc, en erreur ou coupé ne compte', () => {
  assert.deepEqual(compter([
    envoi('bienvenue', '2026-12-01T09:00:00Z', { destinataire_reel: 'adresse_test' }),
    ...['a_blanc', 'erreur', 'en_cours'].map((statut) => envoi('bienvenue', '2026-12-01T09:00:00Z', { statut })),
  ]), []);
});

test('une sorte inconnue se compte sous « autre », une date illisible arrête tout', () => {
  assert.deepEqual(compter([envoi('claire.martin@exemple.fr', '2026-12-01T09:00:00Z')]), [{ jour: '2026-12-01', sorte: 'autre', envois: 1 }]);
  assert.throws(() => compter([envoi('bienvenue', null)]), /sans date lisible/);
});

test('aucune donnée personnelle ne sort, et le script ne demande que quatre champs', () => {
  assert.deepEqual(CHAMPS, ['le', 'statut', 'type', 'destinataire_reel']);
  const lignes = compter([envoi('bienvenue', '2026-12-01T09:00:00Z'), envoi('claire.martin@exemple.fr', '2026-12-01T09:00:00Z')]);
  const sortie = enCsv(lignes) + enMarkdown(lignes, new Date('2026-12-02T09:00:00Z'));
  assert.doesNotMatch(sortie, /@|claire|martin|rc-secret|06 00/i);
  assert.equal(enCsv(lignes), 'jour,sorte,envois\n2026-12-01,autre,1\n2026-12-01,bienvenue,1\n');
  assert.match(sortie, /\| Bienvenue \| `bienvenue` \| 1 \| 2026-12-01 \| 2026-12-01 \|/);
});
