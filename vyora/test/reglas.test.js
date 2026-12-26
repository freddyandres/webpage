import test from 'node:test';
import assert from 'node:assert/strict';
import { PIEZAS, probarInvento, coincide, CAMPANA, ECOS } from '../src/story.js';

const todos = Object.keys(PIEZAS.cuerpo).flatMap(cuerpo => Object.keys(PIEZAS.paso).flatMap(paso => Object.keys(PIEZAS.corazon).map(corazon => ({ cuerpo, paso, corazon }))));
test('hay 27 inventos y exactamente once cruzan, como dice el juego', () => {
  assert.equal(todos.length, 27);
  assert.equal(todos.filter(i => probarInvento(i).ok).length, 11);
});
test('cada pieza sirve en al menos una solución', () => {
  for (const k in PIEZAS) for (const v in PIEZAS[k]) assert.ok(todos.some(i => i[k] === v && probarInvento(i).ok), `${k}: ${v}`);
});
test('los tres obstáculos detienen a alguien', () => {
  assert.deepEqual([...new Set(todos.map(probarInvento).filter(r => !r.ok).map(r => r.etapa))].sort(), [0, 1, 2]);
});
test('la campana reconoce su melodía y rechaza notas de más', () => {
  const bien = CAMPANA.flatMap((r, c) => r === null ? [] : [[c, r, 'campana']]);
  assert.ok(CAMPANA.every((_, i) => coincide(bien, i)));
  assert.equal(coincide([...bien, [1, 0, 'flauta']], 1), false);
  assert.equal(coincide([], 0), false);
});
test('hay diez Ecos', () => assert.equal(ECOS.length, 10));
