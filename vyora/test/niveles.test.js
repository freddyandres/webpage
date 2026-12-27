import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../src/niveles.js';
import { melodias, pistas } from '../src/retos.js';
const T = Array.from({ length: 365 }, (_, i) => N.nivel(i + 1)), de = id => T.filter(x => x.f.id === id);
test('hay 365 desafíos y son siempre los mismos', () => { assert.equal(T.length, 365); assert.deepEqual(JSON.stringify(N.nivel(200)), JSON.stringify(N.nivel(200))); const u = new Set(T.map(({ n, f, g, ...x }) => f.id + JSON.stringify(x))); assert.ok(u.size > 363, u.size); });
test('la música es la minoría: dos de cada doce', () => { const m = T.filter(q => ['oido', 'compas'].includes(q.f.id)).length; assert.ok(m <= 62, m); assert.ok(!['oido', 'compas'].includes(T[0].f.id)); });
test('cada marea se resuelve siguiendo las reglas, también desde cualquier punto', () => {
  for (const q of de('marea')) { const s = N.resolverMarea(q); let i = q.ini, t = q.marea; const p = new Set(); for (const [k, v] of s) { if (k === 'm') { assert.equal(q.m[i], 'b'); t = v; } else { assert.ok(N.vecinas(q.a, i).includes(v) && N.cabe(q.m[v], t)); i = v; if (q.perlas.includes(v)) p.add(v); } assert.ok(N.resolverMarea({ ...q, ini: i, marea: t, perlas: q.perlas.filter(x => !p.has(x)) })); } assert.equal(i, q.fin); assert.equal(p.size, q.perlas.length); assert.ok(s.some(x => x[0] === 'm')); }
});
test('cables, frascos, jardines y parejas tienen solución', () => {
  for (const q of de('conexion')) { assert.equal(N.encendidas(q, q.solucion).size, q.a * q.a); assert.ok(N.encendidas(q, q.piezas).size < q.a * q.a); q.piezas.forEach((m, i) => assert.ok([m, N.giro(m), N.giro(N.giro(m)), N.giro(N.giro(N.giro(m)))].includes(q.solucion[i]))); }
  for (const q of de('frascos')) { let f = q.frascos; for (const [i, j] of N.resolverFrascos(f, q.alto)) { assert.ok(N.cabeEn(f, q.alto, i, j)); f = N.verter(f, q.alto, i, j); } assert.ok(N.ordenados(f, q.alto)); }
  for (const q of de('colores')) { assert.ok(q.solucion.every((_, i) => !N.choca(q.a, q.solucion, i))); assert.ok(q.dado.every((v, i) => !v || v === q.solucion[i])); assert.ok(q.dado.includes(0)); }
  for (const q of de('memoria')) { assert.equal(q.cartas.length, q.figuras.length * 2); assert.ok(q.figuras.length >= 4); }
});
test('cada fila tiene un solo orden posible', () => { for (const q of de('fila')) { const v = N.permutar(q.gente).filter(o => q.claves.every(c => c.f(o))); assert.equal(v.length, 1); assert.deepEqual(v[0], q.solucion); } });
test('los silencios se apagan con su solución', () => { for (const q of de('silencio')) { const e = [...q.piedras]; assert.ok(e.some(Boolean), q.n); for (const i of q.solucion) for (const j of N.vecinas(q.a, i)) e[j] ^= 1; assert.ok(!e.some(Boolean)); } });
test('las reglas se deducen sin adivinar', () => { for (const q of de('regla')) { assert.ok(q.ejemplos.every(([x, v]) => q.juzgar(x) === v)); assert.equal(q.examen.filter(q.juzgar).length, 2); assert.match(q.mira, /^[cftp]{1,2}$/); } });
test('talleres, caminos, ritmos y melodías se pueden completar', () => {
  for (const q of de('taller')) assert.ok(N.cruzan(q, q.solucion), q.n);
  for (const q of de('camino')) { const o = [0]; while (o.length < q.puntos.length) { const j = N.siguiente(q, o); assert.ok(j); o.push(j); } assert.ok(N.largo(q.puntos, o) <= q.tope + 1e-6); }
  for (const q of de('compas')) { const t = q.patron.map((x, i) => [i * q.tempo + .03, x]).filter(x => x[1]); assert.ok(N.juzgarCompas(q, t).ok); assert.ok(!N.juzgarCompas(q, []).ok); }
  for (const q of de('oido')) assert.ok(q.melodia.length >= 3 && q.melodia.length <= 6);
});
test('el avance se guarda y se recupera', () => { const s = new Set([1, 2, 5, 364, 365]); assert.deepEqual(N.hechos(N.empacar(s)), s); assert.ok(N.abierto(9, s) && !N.abierto(16, s) && N.abierto(364, s)); assert.equal(N.deHoy(new Date(2026, 11, 31)), 365); });
test('los retos de la semana en curso no cambiaron', () => { assert.deepEqual(pistas('2026-12-21').solucion[0], ['esponja', 'alas', 'luz']); assert.equal(JSON.stringify(melodias('a')[0]), '[[2,1],[0,0.5],[2,2]]'); });
