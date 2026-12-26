/**
 * Perfiles de SAMSY WORLD: apodo + clave, sin correo ni datos personales.
 * - Clave y código de recuperación: scrypt con sal; nunca se guardan legibles.
 * - Sesión: token aleatorio en cookie HttpOnly; la base solo guarda su huella.
 * - Cada intento se anota ANTES de comprobar la clave, para que no se cuelen intentos simultáneos.
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { validarPartida } from '../src/partida.js';
import { accionesCopa } from './copa.js';

const scrypt = promisify(crypto.scrypt);
const DIAS = 30, MAX_CUERPO = 60_000, MAX_PERFILES = 5000;
const COOKIE = '__Host-samsy';
const COMUNES = new Set(['12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'password', 'contraseña', 'contrasena', 'qwertyui', 'qwerty123', 'samsyworld', 'abcd1234', 'abc12345', 'password1', 'iloveyou', 'teamomucho']);

class Aviso extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
const sha = v => crypto.createHash('sha256').update(v).digest('hex');

async function cifrar(texto) {
  const sal = crypto.randomBytes(16), [N, r, p] = [32768, 8, 3];
  const h = await scrypt(texto, sal, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return ['scrypt', N, r, p, sal.toString('base64'), h.toString('base64')].join('$');
}
async function coincide(texto, guardado) {
  const [, N, r, p, sal, h] = guardado.split('$'), e = Buffer.from(h, 'base64');
  return crypto.timingSafeEqual(e, await scrypt(texto, Buffer.from(sal, 'base64'), e.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 }));
}
let falso; // para que un apodo inexistente tarde lo mismo que uno real
const hashFalso = () => (falso ||= cifrar(crypto.randomBytes(12).toString('hex')));

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const nuevoCodigo = () => Array.from({ length: 16 }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join('').match(/.{4}/g).join('-');
const normCodigo = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
export const claveApodo = n => n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function leerApodo(v) {
  const n = String(v ?? '').normalize('NFC').trim();
  if (!/^[\p{Script=Latin}0-9_-]{3,16}$/u.test(n)) throw new Aviso(400, 'El apodo lleva de 3 a 16 letras o números, sin espacios.');
  return n;
}
function leerClaveNueva(v, apodo) {
  if (typeof v !== 'string' || v.length < 8) throw new Aviso(400, 'La clave necesita al menos 8 caracteres.');
  if (v.length > 100) throw new Aviso(400, 'La clave es demasiado larga.');
  const c = v.toLowerCase();
  if (COMUNES.has(c) || /^(.)\1+$/.test(c) || claveApodo(c).includes(claveApodo(apodo))) throw new Aviso(400, 'Esa clave es muy fácil de adivinar. Prueba con dos o tres palabras juntas que no incluyan tu apodo.');
  return v;
}

/** db = { query(sql, params) → filas }. secreto: valor del servidor para ocultar las direcciones IP. */
export function crearPerfiles(db, secreto, reloj) { // «reloj» solo lo usan las pruebas
  const uno = async (q, p) => (await db.query(q, p))[0];
  const huella = v => crypto.createHmac('sha256', secreto).update(v).digest('hex');

  // Anota el intento y falla si se pasó del límite. Devuelve cómo borrarlo si salió bien.
  async function intento(limites) {
    const cubos = limites.map(([n]) => huella(n));
    const filas = await db.query('INSERT INTO samsy.rate_events (bucket) SELECT unnest($1::text[]) RETURNING id', [cubos]);
    const borrar = () => db.query('DELETE FROM samsy.rate_events WHERE id = ANY($1::bigint[])', [filas.map(f => f.id)]);
    for (let i = 0; i < limites.length; i++) {
      const { n } = await uno('SELECT count(*)::int AS n FROM samsy.rate_events WHERE bucket = $1 AND at > now() - make_interval(mins => $2)', [cubos[i], limites[i][2]]);
      if (n > limites[i][1]) { await borrar(); throw new Aviso(429, limites[i][2] > 60 ? 'Se crearon muchos perfiles desde esta conexión. Prueba mañana.' : 'Demasiados intentos. Espera unos minutos y prueba otra vez.'); }
    }
    return borrar;
  }
  const limitesClave = (tipo, apodo, ip) => [[`${tipo}|${apodo}|${ip}`, 5, 15], [`${tipo}|ip|${ip}`, 30, 15], [`${tipo}|apodo|${apodo}`, 60, 60]];

  async function abrir(id) {
    const token = crypto.randomBytes(32).toString('base64url');
    await db.query(`DELETE FROM samsy.sessions WHERE expires_at < now()`);
    await db.query(`DELETE FROM samsy.rate_events WHERE at < now() - interval '24 hours'`);
    await db.query('INSERT INTO samsy.sessions (token_hash, player_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))', [sha(token), id, DIAS]);
    return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}`;
  }
  const CERRAR = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
  const publico = p => ({ id: p.id, apodo: p.nick, rev: p.rev, partida: p.save ?? null });
  async function quien(token) {
    const p = token && await uno('SELECT p.* FROM samsy.sessions s JOIN samsy.players p ON p.id = s.player_id WHERE s.token_hash = $1 AND s.expires_at > now()', [sha(token)]);
    if (!p) throw new Aviso(401, 'Tu sesión terminó. Entra otra vez.');
    return p;
  }
  async function exigirClave(p, clave, ip) {
    const bien = await intento(limitesClave('clave', p.nick_key, ip));
    if (!await coincide(String(clave ?? '').slice(0, 100), p.password_hash)) throw new Aviso(403, 'La clave no es correcta.');
    await bien();
  }
  function leerPartida(s) { const r = validarPartida(s); if (!r) throw new Aviso(400, 'La partida no se pudo leer.'); return JSON.stringify(r); }

  const acciones = {
    ...accionesCopa({ db, uno, quien, intento, Aviso }),
    async crear({ apodo, clave, partida }, { ip }) {
      const nick = leerApodo(apodo); leerClaveNueva(clave, nick);
      const save = partida ? leerPartida(partida) : null;
      if (await uno('SELECT 1 FROM samsy.players WHERE nick_key = $1', [claveApodo(nick)])) throw new Aviso(409, 'Ese apodo ya está ocupado. Prueba con otro.');
      await intento([[`crear|${ip}`, 20, 1440]]);
      if ((await uno('SELECT count(*)::int AS n FROM samsy.players')).n >= MAX_PERFILES) throw new Aviso(503, 'Por ahora no caben más perfiles. Puedes seguir jugando sin uno.');
      const codigo = nuevoCodigo();
      const p = await uno(`INSERT INTO samsy.players (nick, nick_key, password_hash, recovery_hash, save, rev, saved_at)
        VALUES ($1, $2, $3, $4, $5::jsonb, CASE WHEN $5::jsonb IS NULL THEN 0 ELSE 1 END, CASE WHEN $5::jsonb IS NULL THEN NULL ELSE now() END)
        ON CONFLICT (nick_key) DO NOTHING RETURNING *`, [nick, claveApodo(nick), await cifrar(clave), await cifrar(normCodigo(codigo)), save]);
      if (!p) throw new Aviso(409, 'Ese apodo ya está ocupado. Prueba con otro.');
      return [{ perfil: publico(p), codigo }, await abrir(p.id)];
    },
    async entrar({ apodo, clave }, { ip }) {
      const k = claveApodo(String(apodo ?? '').trim()).slice(0, 40), bien = await intento(limitesClave('entrar', k, ip));
      const p = await uno('SELECT * FROM samsy.players WHERE nick_key = $1', [k]);
      const ok = await coincide(String(clave ?? '').slice(0, 100), p ? p.password_hash : await hashFalso());
      if (!p || !ok) throw new Aviso(403, 'El apodo o la clave no coinciden.');
      await bien(); return [{ perfil: publico(p) }, await abrir(p.id)];
    },
    async recuperar({ apodo, codigo, nueva }, { ip }) {
      const k = claveApodo(String(apodo ?? '').trim()).slice(0, 40), bien = await intento(limitesClave('recuperar', k, ip));
      const p = await uno('SELECT * FROM samsy.players WHERE nick_key = $1', [k]);
      const ok = await coincide(normCodigo(codigo), p ? p.recovery_hash : await hashFalso());
      if (!p || !ok) throw new Aviso(403, 'El apodo o el código no coinciden.');
      leerClaveNueva(nueva, p.nick);
      const otro = nuevoCodigo();
      // La condición sobre el código anterior impide usarlo dos veces a la vez.
      if (!await uno('UPDATE samsy.players SET password_hash = $1, recovery_hash = $2 WHERE id = $3 AND recovery_hash = $4 RETURNING id', [await cifrar(nueva), await cifrar(normCodigo(otro)), p.id, p.recovery_hash])) throw new Aviso(403, 'Ese código ya se usó.');
      await db.query('DELETE FROM samsy.sessions WHERE player_id = $1', [p.id]);
      await bien(); return [{ perfil: publico(p), codigo: otro }, await abrir(p.id)];
    },
    async yo(_, { token }) { return [{ perfil: publico(await quien(token)) }]; },
    async guardar({ partida, rev }, { token }) {
      const p = await quien(token), save = leerPartida(partida);
      const r = Number.isInteger(rev) && await uno('UPDATE samsy.players SET save = $1::jsonb, rev = rev + 1, saved_at = now() WHERE id = $2 AND rev = $3 RETURNING rev', [save, p.id, rev]);
      if (!r) throw new Aviso(409, 'Hay una partida más nueva de otro dispositivo.', { perfil: publico(await quien(token)) });
      return [{ rev: r.rev }];
    },
    async cambiar({ clave, nueva }, { token, ip }) {
      const p = await quien(token); leerClaveNueva(nueva, p.nick); await exigirClave(p, clave, ip);
      await db.query('UPDATE samsy.players SET password_hash = $1 WHERE id = $2', [await cifrar(nueva), p.id]);
      await db.query('DELETE FROM samsy.sessions WHERE player_id = $1', [p.id]);
      return [{ ok: true }, await abrir(p.id)];
    },
    async salir(_, { token }) { if (token) await db.query('DELETE FROM samsy.sessions WHERE token_hash = $1', [sha(token)]); return [{ ok: true }, CERRAR]; },
    async borrar({ clave }, { token, ip }) {
      const p = await quien(token); await exigirClave(p, clave, ip);
      await db.query('DELETE FROM samsy.players WHERE id = $1', [p.id]);
      return [{ ok: true }, CERRAR];
    },
  };

  return async function atender(req) {
    const responder = (status, datos, cookie) => new Response(JSON.stringify(datos), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...(cookie && { 'Set-Cookie': cookie }) } });
    try {
      // Solo peticiones de la propia página.
      let origen; try { origen = new URL(req.headers.get('origin')).host; } catch { /* sin origen válido */ }
      if (!origen || origen !== req.headers.get('host') || !req.headers.get('content-type')?.startsWith('application/json')) throw new Aviso(403, 'Petición no permitida.');
      if (+req.headers.get('content-length') > MAX_CUERPO) throw new Aviso(413, 'La partida es demasiado grande.');
      const texto = await req.text(); if (texto.length > MAX_CUERPO) throw new Aviso(413, 'La partida es demasiado grande.');
      let datos; try { datos = JSON.parse(texto); } catch { /* se rechaza abajo */ }
      if (!datos || typeof datos !== 'object' || !Object.hasOwn(acciones, datos.accion)) throw new Aviso(400, 'Petición no válida.');
      if (reloj) datos.ahora = reloj(); else delete datos.ahora;
      const token = req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-samsy=([\w-]{43})(?:;|$)/)?.[1];
      const [r, cookie] = await acciones[datos.accion](datos, { token, ip: req.headers.get('x-real-ip') || 'local' });
      return responder(200, r, cookie);
    } catch (e) {
      if (e instanceof Aviso) return responder(e.status, { error: e.message, ...e.extra });
      console.error('[perfiles]', e.code || '', e.message);
      return responder(503, { error: 'Los perfiles no responden ahora. Tu partida sigue guardada en este dispositivo.' });
    }
  };
}
