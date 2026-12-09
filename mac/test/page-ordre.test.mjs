// EW-72 (vérificateur, 09/12) : « Aujourd'hui » ne montre que les types de ORDRE ; tout type nommé dans TYPES doit y être.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');

test('chaque type d’action nommé par la page a sa place dans « Aujourd’hui »', () => {
  const types = Object.keys(Function(`return (${/const TYPES = (\{[^\n]*\});/.exec(page)[1]})`)());
  const ordre = Function(`return (${/const ORDRE = (\[[^\n]*\]);/.exec(page)[1]})`)();
  assert.deepEqual(types.filter((type) => !ordre.includes(type)), []);
  assert.ok(ordre.includes('premiers_clients'));
});
