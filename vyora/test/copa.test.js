import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { crearPerfiles } from '../server/perfiles.js';
import * as R from '../src/retos.js';

let pg, atender, reloj = Date.parse('2026-12-23T15:00:00Z'), ip = 0;
before(async () => { pg = new PGlite(); for (const f of ['schema', 'schema-copa']) await pg.exec(await readFile(new URL(`../server/${f}.sql`, import.meta.url), 'utf8')); atender = crearPerfiles({ query: async (q, p) => (await pg.query(q, p)).rows }, 'x', () => reloj); });
async function pedir(accion, datos, cookie) {
  const r = await atender(new Request('https://j.test/api/perfil', { method: 'POST', body: JSON.stringify({ ...datos, accion }), headers: { host: 'j.test', origin: 'https://j.test', 'content-type': 'application/json', 'x-real-ip': 'i' + ip++, ...(cookie && { cookie }) } }));
  return { s: r.status, c: r.headers.get('set-cookie')?.split(';')[0], ...await r.json() };
}
const alta = async apodo => (await pedir('crear', { apodo, clave: 'tres gatos azules' })).c;
const oido = (semilla, fallos = 0) => ({ rondas: R.melodias(semilla).map(m => ({ notas: m.map(([k]) => fallos-- > 0 ? (k + 1) % 5 : k), oidas: 0, luces: 0 })) });
function correr(semilla, v = 6.2) { const t = R.ruta(semilla), q = t.map((_, i) => i), pasos = []; let en = R.SALIDA, s = 0; while (q.length) { q.sort((a, b) => Math.hypot(t[a][0] - en[0], t[a][1] - en[1]) - Math.hypot(t[b][0] - en[0], t[b][1] - en[1])); const i = q.shift(); s += Math.hypot(t[i][0] - en[0], t[i][1] - en[1]) / v; pasos.push([i, s]); en = t[i]; } return { pasos }; }
async function jugar(c, prueba, hacer, seg = 90) { const e = await pedir('empezar', { prueba }, c); reloj += seg * 1000; return pedir('terminar', { intento: e.intento, datos: hacer(e.semilla) }, c); }

test('la semana va de lunes a domingo en hora de Colombia', () => {
  assert.equal(R.semanaDe(Date.parse('2026-12-28T04:59:00Z')), '2026-12-21'); assert.equal(R.semanaDe(Date.parse('2026-12-28T05:00:00Z')), '2026-12-28');
  assert.equal(R.cierreDe('2026-12-21'), Date.parse('2026-12-28T05:00:00Z')); assert.equal(R.semanaAnterior('2026-01-05'), '2025-12-29');
});
test('durante tres años, cada semana se puede completar y repartir', () => {
  for (let i = 0, d = Date.parse('2026-12-21T12:00:00Z'); i < 156; i++, d += 7 * 864e5) {
    const s = R.semanaDe(d), p = R.pistas(s); assert.equal(R.puntuarTaller(s, { maquinas: p.solucion }, 50), 1000);
    const t = R.ruta(s); assert.equal(t.length, 8); const pts = R.puntuarRuta(s, correr(s)); assert.ok(pts > 700 && pts <= 1000, `${s} ${pts}`);
  }
});
test('las melodías se mantienen en las cinco notas y puntúan bien', () => {
  for (let i = 0; i < 300; i++) for (const m of R.melodias(i)) for (const [k, d] of m) assert.ok(Number.isInteger(k) && k >= 0 && k < 5 && d > 0);
  assert.equal(R.puntuarOido('a', oido('a')), 1000); assert.equal(R.puntuarOido('a', oido('a', 2)), 908); assert.equal(R.puntuarOido('a', {}), null);
});
test('un campeonato completo', async () => {
  const [a, b] = [await alta('Marta'), await alta('Pendejo1')];
  assert.equal((await jugar(a, 'oido', s => oido(s))).puntos, 1000);
  assert.equal((await jugar(a, 'oido', s => oido(s, 4))).mejor, 1000);
  assert.ok((await jugar(a, 'ruta', s => correr(s))).puntos > 700);
  const t = await jugar(b, 'taller', s => ({ maquinas: R.pistas(s).solucion }), 40); assert.equal(t.puntos, 1000); assert.equal(t.puesto, 2);
  let r = await pedir('copa', {}); assert.deepEqual(r.individual.map(x => x.apodo), [null, null]); assert.equal(r.yo, null);
  await pedir('mostrar', { visible: true }, a); await pedir('mostrar', { visible: true }, b);
  r = await pedir('copa', {}); assert.deepEqual(r.individual.map(x => x.apodo), ['Marta', null]); assert.ok(!JSON.stringify(r).includes('Pendejo'));
  const e = await pedir('formar', {}, a); assert.match(e.codigo, /^\w{6}$/);
  assert.equal((await pedir('unirse', { codigo: 'ZZZZZZ' }, b)).s, 404); assert.equal((await pedir('unirse', { codigo: ' ' + e.codigo.toLowerCase() }, b)).s, 200);
  r = await pedir('copa', {}, b); assert.equal(r.equipos[0].puntos, r.individual[0].puntos + r.individual[1].puntos); assert.equal(r.yo.equipo.miembros.length, 2);
  await pedir('dejar', {}, b); r = await pedir('copa', {}, a); assert.equal(r.equipos[0].puntos, r.individual[0].puntos);
  reloj += 7 * 864e5; r = await pedir('copa', {}, a);
  assert.equal(r.individual.length, 0); assert.equal(r.pasada.individual[0].apodo, 'Marta'); assert.deepEqual(r.yo.trofeos.map(x => x.puesto), [1]);
});
test('un equipo no pasa de cinco', async () => {
  const cs = []; for (let i = 0; i < 6; i++) cs.push(await alta('Socio' + i)); const e = await pedir('formar', {}, cs[0]);
  const r = await Promise.all(cs.slice(1).map(c => pedir('unirse', { codigo: e.codigo }, c))); assert.deepEqual(r.map(x => x.s).sort(), [200, 200, 200, 200, 409]);
});
test('no acepta trampas', async () => {
  const c = await alta('Tramposa'), e = await pedir('empezar', { prueba: 'oido' }, c);
  assert.equal((await pedir('terminar', { intento: e.intento, datos: oido(e.semilla), ahora: reloj + 9e4 }, c)).s, 400, 'demasiado rápido');
  reloj += 60000; assert.equal((await pedir('terminar', { intento: e.intento, datos: oido(e.semilla) }, c)).s, 200);
  assert.equal((await pedir('terminar', { intento: e.intento, datos: oido(e.semilla) }, c)).s, 410, 'intento repetido');
  assert.equal((await jugar(c, 'ruta', s => correr(s, 30))).s, 400, 'corre demasiado');
  assert.equal((await jugar(c, 'ruta', s => correr(s), 5)).s, 400, 'reloj adelantado');
  assert.equal((await jugar(c, 'taller', s => ({ maquinas: Array(5).fill(R.pistas(s).solucion[0]) }))).s, 400, 'piezas de más');
  assert.equal((await jugar(c, 'oido', () => ({ rondas: [{ notas: 'x' }] }))).s, 400); assert.equal((await pedir('empezar', { prueba: 'constructor' }, c)).s, 400);
  assert.equal((await pedir('empezar', { prueba: 'oido' })).s, 401);
  const v = await pedir('empezar', { prueba: 'taller' }, c); reloj += 7 * 864e5; assert.equal((await pedir('terminar', { intento: v.intento, datos: {} }, c)).s, 410);
});
test('qué apodos se muestran', () => {
  for (const n of ['Marta', 'Peralta', 'Penélope', 'Conor', 'Computadora', 'Luna_7', 'Sebastián', 'Esperanza']) assert.ok(R.mostrable(n), n);
  for (const n of ['p3nd3jo', 'Puta', 'la_puta', 'MIERDA99', '300-123-4567', 'xXfuckXx', 'culo22']) assert.ok(!R.mostrable(n), n);
});
