/**
 * Copa de Lumia: clasificación semanal, equipos por código y trofeos.
 * El navegador manda lo que la persona hizo; los puntos los calcula siempre el servidor.
 */
import crypto from 'node:crypto';
import { PRUEBAS, semanaDe, semanaAnterior, cierreDe, puntuar, mostrable, LIMITE, minimoOido, EQUIPO_A, EQUIPO_B } from '../src/retos.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CUPO = 5, CUENTAN = 3, VIGENCIA = 40 * 60;
const TOTALES = `SELECT s.player_id, sum(s.points)::int AS total, max(s.at) AS at FROM samsy.scores s WHERE s.week = $1 GROUP BY s.player_id`;

export function accionesCopa({ db, uno, quien, intento, Aviso }) {
  const nombreDe = (p, soyYo) => (soyYo || (p.visible && mostrable(p.nick)) ? p.nick : null);
  const ms = d => d.ahora ?? Date.now();
  const miembro = token => (token ? quien(token).catch(e => { if (e instanceof Aviso) return null; throw e; }) : null);

  async function individual(semana, yo, cuantos) {
    const filas = await db.query(`WITH t AS (${TOTALES}), r AS (SELECT t.*, (row_number() OVER (ORDER BY total DESC, at, player_id))::int AS puesto FROM t)
      SELECT r.puesto, r.total, r.player_id, p.nick, p.visible FROM r JOIN samsy.players p ON p.id = r.player_id WHERE r.puesto <= $2 OR r.player_id = $3 ORDER BY r.puesto`, [semana, cuantos, yo?.id ?? null]);
    return filas.map(f => ({ puesto: f.puesto, puntos: f.total, apodo: nombreDe(f, f.player_id === yo?.id), yo: f.player_id === yo?.id }));
  }
  // Un equipo suma sus tres mejores totales, para que uno grande no gane solo por tamaño.
  async function porEquipos(semana, yo, cuantos) {
    const filas = await db.query(`WITH t AS (SELECT team_id, player_id, sum(points)::int AS total, max(at) AS at FROM samsy.scores WHERE week = $1 AND team_id IS NOT NULL GROUP BY team_id, player_id),
      o AS (SELECT *, row_number() OVER (PARTITION BY team_id ORDER BY total DESC, at) AS n FROM t),
      e AS (SELECT team_id, sum(total)::int AS total, max(at) AS at FROM o WHERE n <= ${CUENTAN} GROUP BY team_id),
      r AS (SELECT *, (row_number() OVER (ORDER BY total DESC, at, team_id))::int AS puesto FROM e)
      SELECT r.puesto, r.total, r.team_id, m.name FROM r JOIN samsy.teams m ON m.id = r.team_id WHERE r.puesto <= $2 OR r.team_id = $3 ORDER BY r.puesto`, [semana, cuantos, yo?.team_id ?? null]);
    return filas.map(f => ({ puesto: f.puesto, puntos: f.total, nombre: f.name, mio: !!yo && f.team_id === yo.team_id }));
  }
  async function dejarEquipo(p, semana) {
    if (!p.team_id) return;
    await db.query('UPDATE samsy.players SET team_id = NULL WHERE id = $1', [p.id]);
    await db.query('UPDATE samsy.scores SET team_id = NULL WHERE player_id = $1 AND week = $2', [p.id, semana]);
    await db.query('DELETE FROM samsy.teams t WHERE t.id = $1 AND NOT EXISTS (SELECT 1 FROM samsy.players WHERE team_id = t.id) AND NOT EXISTS (SELECT 1 FROM samsy.scores WHERE team_id = t.id)', [p.team_id]);
  }
  const sumarse = async (p, id, semana) => {
    // El cupo se comprueba en la misma orden que ocupa el lugar, con el equipo bloqueado.
    const r = await uno(`WITH e AS (SELECT id FROM samsy.teams WHERE id = $2 FOR UPDATE) UPDATE samsy.players SET team_id = e.id FROM e
      WHERE players.id = $1 AND (SELECT count(*) FROM samsy.players q WHERE q.team_id = e.id) < ${CUPO} RETURNING players.id`, [p.id, id]);
    if (!r) throw new Aviso(409, `Ese equipo ya tiene ${CUPO} personas.`);
    await db.query('UPDATE samsy.scores SET team_id = $1 WHERE player_id = $2 AND week = $3', [id, p.id, semana]);
  };

  return {
    async copa(d, { token }) {
      const yo = await miembro(token), semana = semanaDe(ms(d)), pasada = semanaAnterior(semana);
      const [ind, eq, pInd, pEq] = [await individual(semana, yo, 20), await porEquipos(semana, yo, 10), await individual(pasada, yo, 3), await porEquipos(pasada, yo, 3)];
      const r = { semana, cierra: cierreDe(semana), individual: ind, equipos: eq, pasada: { individual: pInd, equipos: pEq }, yo: null };
      if (!yo) return [r];
      const mias = await db.query('SELECT event, points FROM samsy.scores WHERE player_id = $1 AND week = $2', [yo.id, semana]);
      const trofeos = await db.query(`WITH t AS (SELECT week, player_id, sum(points) AS total, max(at) AS at FROM samsy.scores WHERE week < $2 AND week IN (SELECT week FROM samsy.scores WHERE player_id = $1) GROUP BY week, player_id),
        r AS (SELECT *, (row_number() OVER (PARTITION BY week ORDER BY total DESC, at, player_id))::int AS puesto FROM t) SELECT week, puesto FROM r WHERE player_id = $1 AND puesto <= 3 ORDER BY week DESC LIMIT 60`, [yo.id, semana]);
      let equipo = null;
      if (yo.team_id) {
        const e = await uno('SELECT name, code FROM samsy.teams WHERE id = $1', [yo.team_id]);
        const m = await db.query(`SELECT p.id, p.nick, coalesce((SELECT sum(points) FROM samsy.scores s WHERE s.player_id = p.id AND s.week = $2), 0)::int AS total FROM samsy.players p WHERE p.team_id = $1 ORDER BY total DESC, p.nick_key`, [yo.team_id, semana]);
        equipo = { nombre: e.name, codigo: e.code, miembros: m.map(x => ({ apodo: x.id === yo.id || mostrable(x.nick) ? x.nick : null, puntos: x.total, yo: x.id === yo.id })) };
      }
      r.yo = { visible: yo.visible, elegido: yo.visible !== null, mostrable: mostrable(yo.nick), mejores: Object.fromEntries(mias.map(x => [x.event, x.points])), trofeos: trofeos.map(x => ({ semana: x.week, puesto: x.puesto })), equipo };
      return [r];
    },
    async mostrar({ visible }, { token }) {
      const p = await quien(token); await db.query('UPDATE samsy.players SET visible = $1 WHERE id = $2', [visible === true, p.id]); return [{ ok: true }];
    },
    async empezar(d, { token }) {
      const p = await quien(token); if (!Object.hasOwn(PRUEBAS, d.prueba)) throw new Aviso(400, 'Esa prueba no existe.');
      // «Oído» cambia en cada intento para que no se pueda memorizar. Las otras dos son iguales para todos durante la semana.
      const semana = semanaDe(ms(d)), semilla = d.prueba === 'oido' ? crypto.randomBytes(9).toString('base64url') : semana;
      const { id } = await uno(`INSERT INTO samsy.attempts (player_id, event, id, week, seed, at) VALUES ($1, $2, gen_random_uuid(), $3, $4, to_timestamp($5::double precision / 1000))
        ON CONFLICT (player_id, event) DO UPDATE SET id = excluded.id, week = excluded.week, seed = excluded.seed, at = excluded.at RETURNING id`, [p.id, d.prueba, semana, semilla, ms(d)]);
      return [{ intento: id, semilla, semana }];
    },
    async terminar(d, { token }) {
      const p = await quien(token), semana = semanaDe(ms(d));
      const a = await uno('SELECT event, week, seed, (extract(epoch FROM at) * 1000)::float8 AS ms FROM samsy.attempts WHERE player_id = $1 AND id::text = $2', [p.id, String(d.intento ?? '').slice(0, 40)]);
      const seg = a ? (ms(d) - a.ms) / 1000 : 0;
      if (!a || seg > VIGENCIA) throw new Aviso(410, 'Este intento ya no vale. Empieza otro.');
      if (a.week !== semana) throw new Aviso(410, 'La copa de esa semana cerró mientras jugabas. Ya empezó una nueva.');
      const puntos = puntuar(a.event, a.seed, d.datos, seg), pasos = d.datos?.pasos;
      const rapido = a.event === 'oido' ? seg < minimoOido && puntos > 0 : a.event === 'ruta' ? puntos > 0 && (seg > LIMITE + 60 * 10 || pasos.at(-1)[1] > seg + 2) : false;
      if (puntos === null || rapido) throw new Aviso(400, 'No pudimos comprobar este intento, así que no cuenta.');
      // Cada intento se gasta al usarlo.
      if (!await uno('DELETE FROM samsy.attempts WHERE player_id = $1 AND id::text = $2 RETURNING id', [p.id, d.intento])) throw new Aviso(410, 'Este intento ya se usó.');
      const antes = (await uno('SELECT points FROM samsy.scores WHERE player_id = $1 AND week = $2 AND event = $3', [p.id, semana, a.event]))?.points ?? null;
      if (puntos > 0) await db.query(`INSERT INTO samsy.scores (player_id, week, event, points, team_id, at) VALUES ($1, $2, $3, $4, (SELECT team_id FROM samsy.players WHERE id = $1), to_timestamp($5::double precision / 1000))
        ON CONFLICT (player_id, week, event) DO UPDATE SET points = excluded.points, at = excluded.at WHERE excluded.points > scores.points`, [p.id, semana, a.event, puntos, ms(d)]);
      const mia = (await individual(semana, p, 0))[0];
      return [{ puntos, antes, mejor: Math.max(puntos, antes ?? 0), puesto: mia?.puesto ?? null, total: mia?.puntos ?? 0 }];
    },
    async formar(d, { token, ip }) {
      const p = await quien(token); if (p.team_id) throw new Aviso(409, 'Ya estás en un equipo. Sal de él antes de formar otro.');
      await intento([[`formar|${p.id}`, 6, 60], [`formar|ip|${ip}`, 30, 60]]);
      const codigo = Array.from({ length: 6 }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join('');
      const nombre = `${EQUIPO_A[crypto.randomInt(EQUIPO_A.length)]} ${EQUIPO_B[crypto.randomInt(EQUIPO_B.length)]}`; // nadie escribe nombres: no hay nada que moderar
      const e = await uno('INSERT INTO samsy.teams (name, code) VALUES ($1, $2) RETURNING id', [nombre, codigo]);
      await sumarse(p, e.id, semanaDe(ms(d))); return [{ nombre, codigo }];
    },
    async unirse(d, { token, ip }) {
      const p = await quien(token); if (p.team_id) throw new Aviso(409, 'Ya estás en un equipo. Sal de él antes de entrar a otro.');
      const bien = await intento([[`unirse|${p.id}`, 8, 15], [`unirse|ip|${ip}`, 40, 15]]);
      const e = await uno('SELECT id, name FROM samsy.teams WHERE code = $1', [String(d.codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)]);
      if (!e) throw new Aviso(404, 'Ningún equipo tiene ese código. Revísalo con quien te invitó.');
      await sumarse(p, e.id, semanaDe(ms(d))); await bien(); return [{ nombre: e.name }];
    },
    async dejar(d, { token }) { await dejarEquipo(await quien(token), semanaDe(ms(d))); return [{ ok: true }]; },
  };
}
