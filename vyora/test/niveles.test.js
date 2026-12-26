import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../src/niveles.js';
import { melodias, pistas } from '../src/retos.js';
const T = Array.from({ length: 365 }, (_, i) => N.nivel(i + 1)), de = id => T.filter(x => x.f.id === id);
test('hay 365 desafíos y son siempre los mismos', () => { assert.equal(T.length, 365); assert.deepEqual(JSON.stringify(N.nivel(200)), JSON.stringify(N.nivel(200))); const u = new Set(T.map(({ n, f, g, ...x }) => f.id + JSON.stringify(x))); assert.ok(u.size > 363, u.size); });
test('cada marea se resuelve dentro del tope siguiendo las reglas', () => {
  for (const q of de('marea')) { const s = N.resolverMarea(q); assert.ok(s && s.length <= q.tope); let i = q.ini, t = q.marea; const p = new Set(); for (const [k, v] of s) { if (k === 'm') { assert.equal(q.m[i], 'b'); t = v; } else { assert.ok(N.vecinas(q.a, i).includes(v) && N.cabe(q.m[v], t)); i = v; if (q.perlas.includes(v)) p.add(v); } } assert.equal(i, q.fin); assert.equal(p.size, q.perlas.length); assert.ok(s.some(x => x[0] === 'm'), 'usa la marea'); }
  const d = de('marea').map(q => q.minimo); assert.ok(d.slice(-15).reduce((a, b) => a + b) > d.slice(0, 15).reduce((a, b) => a + b) * 1.3);
});
test('los silencios se apagan con su solución', () => { for (const q of de('silencio')) { const e = [...q.piedras]; assert.ok(e.some(Boolean), q.n); for (const i of q.solucion) for (const j of N.vecinas(q.a, i)) e[j] ^= 1; assert.ok(!e.some(Boolean)); assert.ok(q.solucion.length <= q.tope); } });
test('las reglas se deducen sin adivinar', () => { for (const q of de('regla')) { assert.ok(q.ejemplos.every(([x, v]) => q.juzgar(x) === v)); assert.equal(q.examen.length, 4); assert.equal(q.examen.filter(q.juzgar).length, 2); } });
test('talleres y caminos tienen solución', () => {
  for (const q of de('taller')) assert.ok(N.cruzan(q, q.solucion), q.n);
  for (const q of de('camino')) { assert.ok(q.minimo <= q.tope); assert.ok(q.puntos.length >= 6); }
  for (const q of de('compas')) assert.ok(N.juzgarCompas(q, q.patron.map((x, i) => [i * q.tempo + .03, x]).filter(x => x[1])).ok); for (const q of de('oido')) assert.ok(q.melodia.length >= 3 && q.melodia.length <= 9);
});
test('el avance se guarda y se recupera', () => { const s = new Set([1, 2, 5, 364, 365]); assert.deepEqual(N.hechos(N.empacar(s)), s); assert.ok(N.abierto(9, s) && !N.abierto(10, s) && N.abierto(364, s)); assert.equal(N.deHoy(new Date(2026, 11, 31)), 365); });
test('los retos de la semana en curso no cambiaron', () => { assert.deepEqual(pistas('2026-12-21').solucion[0], ['esponja', 'alas', 'luz']); assert.equal(JSON.stringify(melodias('a')[0]), '[[2,1],[0,0.5],[2,2]]'); });
