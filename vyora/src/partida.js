// Reglas de una partida guardada. Las usan el juego y el servidor: nada entra sin pasar por aquí.
const CAMPOS = ['started', 'pos', 'quest', 'done', 'ecos', 'badges', 'melody', 'voices', 'pocket', 'inventos', 'compa', 'choice', 'seen', 'mask', 'percent', 'look'];
const TEXTO = /^[\p{L}\p{N}#_.\- ]{0,40}$/u;
function limpio(v, nivel = 0) {
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v) < 1e6;
  if (typeof v === 'string') return TEXTO.test(v);
  if (typeof v !== 'object' || nivel > 3) return false;
  const e = Object.entries(v);
  return e.length <= 300 && e.every(([k, x]) => /^[\w-]{1,40}$/.test(k) && k !== '__proto__' && limpio(x, nivel + 1));
}
const lista = (v, tipo) => v === undefined || (Array.isArray(v) && v.every(x => typeof x === tipo));
const mapa = v => v === undefined || (!!v && typeof v === 'object' && !Array.isArray(v));
/** Devuelve la partida solo con campos conocidos, o null si algo no cuadra. */
export function validarPartida(s) {
  if (!mapa(s) || s?.v !== 1) return null;
  const r = { v: 1 };
  for (const k of CAMPOS) {
    if (s[k] === undefined) continue;
    if (k === 'mask' ? !(s.mask === null || (typeof s.mask === 'string' && s.mask.length <= 22000 && /^[A-Za-z0-9+/]*={0,2}$/.test(s.mask))) : !limpio(s[k])) return null;
    r[k] = s[k];
  }
  if (![r.quest, r.percent].every(n => n === undefined || typeof n === 'number')) return null;
  if (!lista(r.pos, 'number') || !lista(r.ecos, 'number') || !lista(r.badges, 'string') || !lista(r.inventos, 'string') || !lista(r.melody, 'object')) return null;
  if (![r.done, r.voices, r.seen, r.look].every(mapa)) return null;
  return r;
}
