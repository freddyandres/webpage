import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { crearPerfiles } from '../server/perfiles.js';
import { validarPartida } from '../src/partida.js';

let pg, atender, ip = 0;
before(async () => { pg = new PGlite(); await pg.exec(await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8')); atender = crearPerfiles({ query: async (q, p) => (await pg.query(q, p)).rows }, 'prueba'); });
async function pedir(accion, datos = {}, o = {}) {
  const r = await atender(new Request('https://j.test/api/perfil', { method: 'POST', body: o.cuerpo ?? JSON.stringify({ accion, ...datos }), headers: { host: 'j.test', origin: o.origen ?? 'https://j.test', 'content-type': 'application/json', 'x-real-ip': o.ip ?? `ip${ip++}`, ...(o.cookie && { cookie: o.cookie }) } }));
  const set = r.headers.get('set-cookie');
  return { s: r.status, set, cookie: set?.split(';')[0], ...await r.json() };
}
const P = { v: 1, started: true, quest: 2, ecos: [1, 2], done: { casa: true }, percent: 30, mask: 'AAAA' };

test('crear, guardar y seguir en otro dispositivo', async () => {
  const a = await pedir('crear', { apodo: 'Luna_7', clave: 'tres gatos azules', partida: P });
  assert.equal(a.s, 200); assert.match(a.codigo, /^(\w{4}-){3}\w{4}$/); assert.match(a.set, /HttpOnly; Secure; SameSite=Strict/);
  assert.equal(a.perfil.rev, 1);
  assert.equal((await pedir('guardar', { partida: { ...P, quest: 3 }, rev: 1 }, a)).rev, 2);
  const b = await pedir('entrar', { apodo: 'LUNA_7', clave: 'tres gatos azules' });
  assert.equal(b.perfil.partida.quest, 3);
  const c = await pedir('guardar', { partida: P, rev: 1 }, b);
  assert.equal(c.s, 409); assert.equal(c.perfil.rev, 2);
});
test('la base no guarda nada legible', async () => {
  const p = (await pg.query('SELECT * FROM samsy.players')).rows[0], t = JSON.stringify([p, (await pg.query('SELECT * FROM samsy.sessions')).rows, (await pg.query('SELECT * FROM samsy.rate_events')).rows]);
  assert.match(p.password_hash, /^scrypt\$32768\$8\$3\$/); assert.ok(!t.includes('gatos') && !t.includes('ip0'));
});
test('rechaza apodos repetidos, claves débiles y formatos raros', async () => {
  assert.equal((await pedir('crear', { apodo: 'lúna_7', clave: 'otra clave buena' })).s, 409);
  for (const clave of ['corta', '12345678', 'aaaaaaaaaa', 'soymarte99', 5]) assert.equal((await pedir('crear', { apodo: 'marte', clave })).s, 400);
  for (const apodo of ['ab', 'con espacio', '<b>hola', 'x'.repeat(17), null]) assert.equal((await pedir('crear', { apodo, clave: 'otra clave buena' })).s, 400);
});
test('bloquea tras cinco fallos, aunque lleguen juntos', async () => {
  const r = await Promise.all(Array.from({ length: 9 }, () => pedir('entrar', { apodo: 'Luna_7', clave: 'nop' }, { ip: 'x' })));
  assert.ok(r.filter(x => x.s === 403).length <= 5); assert.ok(r.every(x => x.s === 403 || x.s === 429));
  for (let i = 0; i < 5; i++) await pedir('entrar', { apodo: 'Luna_7', clave: 'nop' }, { ip: 'x' });
  assert.equal((await pedir('entrar', { apodo: 'Luna_7', clave: 'tres gatos azules' }, { ip: 'x' })).s, 429);
  assert.equal((await pedir('entrar', { apodo: 'Luna_7', clave: 'tres gatos azules' }, { ip: 'y' })).s, 200);
});
test('el código sirve una vez y cierra las sesiones', async () => {
  const a = await pedir('crear', { apodo: 'Sol', clave: 'primera clave' });
  assert.equal((await pedir('recuperar', { apodo: 'Sol', codigo: 'AAAA', nueva: 'segunda clave' })).s, 403);
  const b = await pedir('recuperar', { apodo: 'sol', codigo: a.codigo.toLowerCase().replaceAll('-', ' '), nueva: 'segunda clave' });
  assert.equal(b.s, 200); assert.notEqual(b.codigo, a.codigo);
  assert.equal((await pedir('yo', {}, a)).s, 401); assert.equal((await pedir('yo', {}, b)).s, 200);
  assert.equal((await pedir('recuperar', { apodo: 'Sol', codigo: a.codigo, nueva: 'tercera clave' })).s, 403);
  assert.equal((await pedir('entrar', { apodo: 'Sol', clave: 'primera clave' })).s, 403);
});
test('cambiar clave, salir y borrar', async () => {
  const a = await pedir('crear', { apodo: 'Mar', clave: 'primera clave' });
  assert.equal((await pedir('cambiar', { clave: 'mala', nueva: 'segunda clave' }, a)).s, 403);
  const b = await pedir('cambiar', { clave: 'primera clave', nueva: 'segunda clave' }, a);
  assert.equal((await pedir('yo', {}, a)).s, 401);
  assert.equal((await pedir('borrar', { clave: 'mala' }, b)).s, 403);
  assert.equal((await pedir('borrar', { clave: 'segunda clave' }, b)).s, 200);
  assert.equal((await pedir('yo', {}, b)).s, 401);
  assert.equal((await pg.query("SELECT count(*)::int n FROM samsy.players WHERE nick = 'Mar'")).rows[0].n, 0);
  const c = await pedir('entrar', { apodo: 'Luna_7', clave: 'tres gatos azules' }); await pedir('salir', {}, c);
  assert.equal((await pedir('yo', {}, c)).s, 401);
});
test('rechaza otros sitios, cuerpos rotos, enormes o sin sesión', async () => {
  assert.equal((await pedir('yo', {}, { origen: 'https://malo.test' })).s, 403);
  assert.equal((await pedir('yo', {}, { cuerpo: '{' })).s, 400);
  assert.equal((await pedir('constructor')).s, 400);
  assert.equal((await pedir('yo', {}, { cuerpo: 'x'.repeat(70000) })).s, 413);
  assert.equal((await pedir('guardar', { partida: P, rev: 1 })).s, 401);
});
test('la partida solo admite datos del juego', () => {
  assert.deepEqual(validarPartida({ ...P, extra: 1 }), P);
  for (const m of [{ look: { piel: '"><img>' } }, { percent: '<b>' }, { mask: '<' }, { mask: 'A'.repeat(23000) }, { ecos: 'x' }, { v: 2 }]) assert.equal(validarPartida({ ...P, ...m }), null);
});
