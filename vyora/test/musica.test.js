import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compas, TEMA, PASO } from '../src/musica.js';
const S = { done: { jardin: 1, casa: 1, taller: 1 }, percent: 80, compa: { corazon: 'tambor' }, melody: [[0, 1, 'campana'], [4, 4, 'flauta']] };
test('todas las músicas producen notas válidas', () => {
  for (const m of ['menu', 'mundo', 'cuarto', 'copa', 'taller', 'ruta']) for (const zona of ['plaza', 'jardin', 'taller', 'casa', 'faro', 'laguna', 'campo', 'x']) for (let n = 0; n < 128; n++) for (const [i, f, v, p] of compas(m, n, { S, zona, fuerza: 1 })) assert.ok(typeof i === 'string' && f >= 0 && f < 5000 && v > 0 && v < .4 && Math.abs(p) <= 1, `${m} ${i} ${f} ${v} ${p}`);
  assert.equal(compas('silencio', 0).length, 0); for (const b of TEMA) for (const [s] of b) assert.ok(s < 8); assert.ok(PASO.ruta < PASO.copa);
});
const cuenta = (m, o) => { let n = 0; for (let i = 0; i < 128; i++) n += compas(m, i, o).length; return n; };
test('la música crece con lo que se logra', () => {
  assert.ok(cuenta('ruta', { fuerza: 1 }) > cuenta('ruta', { fuerza: 0 }) * 2); assert.ok(cuenta('mundo', { S }) > cuenta('mundo', { S: { done: {}, percent: 0, melody: [] } }) * 2);
  assert.ok(cuenta('mundo', { S: { done: {}, percent: 0, melody: [] } }) > 60);
});
