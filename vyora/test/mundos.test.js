import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarPartida } from '../src/partida.js';
import { compas, LARGO_CANCION } from '../src/musica.js';
import { ECOS_DE, VIAJES, abiertoMundo } from '../src/cuentos.js';
const H = { hecho: { a: 1, b: 1, c: 1 }, ecos: [0, 1], visto: { intro: 1 } };
test('la partida con todos los mundos es válida y cabe en el servidor', () => {
  const s = { v: 1, started: true, sitio: 'obsyra', mundos: { aquora: { ...H, marea: 3, campana: { 0: 1 }, carta: 2 }, nexora: { ...H, regla: [2, 1], museo: { 1: 1 } }, solara: H, obsyra: { ...H, sil: 3, puestos: [[-17.2, 21.5], [0, -23]], pares: { 1: 1 } } }, mapas: Object.fromEntries(['aquora', 'nexora', 'solara', 'obsyra', 'isla'].map(k => [k, 'A'.repeat(684)])), retos: 'f'.repeat(92), isla: Array.from({ length: 60 }, () => ['carrusel', -12.3, 10.4, 3.142, 5]), fin: 3, mask: 'A'.repeat(21848) };
  assert.deepEqual(validarPartida(s), s); assert.ok(JSON.stringify(s).length < 50000);
});
test('rechaza mundos, retos e islotes mal formados', () => {
  for (const x of [{ mundos: [] }, { mundos: { aquora: 3 } }, { mundos: { aquora: { ecos: ['x'] } } }, { retos: 'zz' }, { retos: 'f'.repeat(93) }, { isla: Array(81).fill(['arbol', 0, 0, 0, 0]) }, { isla: [['<b>', 0, 0, 0, 0]] }, { mapas: { aquora: '<script>' } }, { sitio: 5 }]) assert.equal(validarPartida({ v: 1, ...x }), null, JSON.stringify(x).slice(0, 60));
});
test('los mundos se abren en orden y cada uno tiene cinco Ecos', () => {
  const S = { choice: null, mundos: {} }, abiertos = () => Object.keys(VIAJES).filter(k => abiertoMundo(S, k)).join();
  assert.equal(abiertos(), 'lumia,isla'); S.choice = 'cantar'; assert.equal(abiertos(), 'lumia,aquora,isla'); for (const [k, n] of [['aquora', 4], ['nexora', 5], ['solara', 6]]) { S.mundos[k] = H; assert.equal(abiertos().split(',').length, n); }
  for (const k in ECOS_DE) assert.equal(ECOS_DE[k].length, 5);
});
test('los mundos nuevos y la canción final suenan con notas válidas', () => {
  for (const m of ['aquora', 'nexora', 'solara', 'obsyra', 'isla', 'cancion', 'acertijo']) { let c = 0; for (let n = 0; n < LARGO_CANCION; n++) for (const [i, f, v, p = 0] of compas(m, n, { S: { done: {}, percent: 0, melody: [] }, fuerza: 1, capas: { tambor: 1, cuerda: 1, flauta: 1, campana: 1 }, nota: 2 })) { c++; assert.ok(typeof i === 'string' && f >= 0 && f < 5000 && v > 0 && v < .45 && Math.abs(p) <= 1, `${m} ${n} ${i} ${f} ${v} ${p}`); } assert.ok(c > 100, `${m} ${c}`); }
});
