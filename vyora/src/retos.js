// Copa de Lumia: reglas de las tres pruebas. Funciones puras que usan el juego y el servidor.
import { PIEZAS } from './story.js';

export const PRUEBAS = {
  oido: { n: 'Oído', d: 'La campana tararea cinco melodías. Repítelas sin verlas.' },
  taller: { n: 'Taller', d: 'Cinco pistas y pocas piezas. Decide qué invento va a cada una.' },
  ruta: { n: 'Ruta', d: 'Ocho luces repartidas por Lumia. Tú eliges el camino.' },
};
export const MEDALLAS = [[850, 'oro'], [650, 'plata'], [400, 'bronce']];
export const medalla = p => MEDALLAS.find(([m]) => p >= m)?.[1] || null;

const DIA = 864e5, HUSO = 5 * 36e5; // la semana cambia el lunes a medianoche en Colombia (UTC−5)
/** Lunes de la semana en curso, como AAAA-MM-DD. */
export function semanaDe(ms) { const d = new Date(ms - HUSO), l = d.getTime() - ((d.getUTCDay() + 6) % 7) * DIA; return new Date(l).toISOString().slice(0, 10); }
export const cierreDe = semana => Date.parse(semana + 'T00:00:00Z') + 7 * DIA + HUSO;
export const semanaAnterior = semana => new Date(Date.parse(semana + 'T00:00:00Z') - 7 * DIA).toISOString().slice(0, 10);

export function azar(texto) { let h = 2166136261; for (const c of String(texto)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const elegir = (r, l) => l[r() * l.length | 0];
const entre = v => Math.min(1, Math.max(0, v));

/* ---------- Oído ---------- */
export const LARGOS = [3, 4, 5, 6, 7];
/** Cinco melodías cantables: [nota 0-4, duración en pulsos]. Avanzan por grados cercanos y terminan en reposo. */
export function melodias(semilla) {
  const r = azar('oido' + semilla);
  return LARGOS.map(n => melodia(r, n));
}
export function melodia(r, n) {
    const m = []; let k = elegir(r, [0, 2, 3]);
    for (let i = 0; i < n; i++) {
      m.push([k, i === n - 1 ? 2 : elegir(r, [1, 1, 1, 1.5, .5, 2])]);
      let s = elegir(r, [-1, 1, 1, -1, 2, -2, 0]); if (s === 0 && i && m[i - 1][0] === k) s = 1; if (k + s < 0 || k + s > 4) s = -s;
      k += s; if (i === n - 2) k = k <= 2 ? (m[i][0] === 0 ? 2 : 0) : (m[i][0] === 4 ? 2 : 4);
    }
    return m;
}
export function puntuarOido(semilla, { rondas } = {}) {
  if (!Array.isArray(rondas) || rondas.length > 5) return null;
  const ms = melodias(semilla); let total = 0;
  for (let i = 0; i < rondas.length; i++) {
    const { notas, oidas = 0, luces = 0 } = rondas[i] || {};
    if (!Array.isArray(notas) || notas.length > ms[i].length || ![oidas, luces].every(n => Number.isInteger(n) && n >= 0 && n < 100)) return null;
    const bien = ms[i].filter(([k], j) => notas[j] === k).length;
    total += Math.max(0, bien * 36 + (bien === ms[i].length ? 20 : 0) - oidas * 10 - luces * 20);
  }
  return total;
}
export const minimoOido = 12; // segundos: menos que eso no alcanza ni para escuchar

/* ---------- Taller ---------- */
const alado = (c, p) => p === 'alas' && c !== 'piedra';
export const OBSTACULOS = {
  grieta: ['Grieta', 'Hay que saltarla, planearla o treparla', (c, p) => c === 'resorte' || alado(c, p) || p === 'patas'],
  viento: ['Vendaval', 'Pide peso o algo a qué aferrarse', (c, p, z) => c === 'piedra' || z === 'iman' || (c === 'resorte' && p !== 'alas')],
  tunel: ['Túnel oscuro', 'Alumbrar, oír el eco o tantear', (c, p, z) => z !== 'iman' || p !== 'ruedas'],
  rio: ['Río', 'Flotar, volar o caminar por el fondo', (c, p) => c === 'esponja' || alado(c, p) || (c === 'piedra' && p === 'patas')],
  hielo: ['Cuesta helada', 'Garras, o un riel de hierro al lado', (c, p, z) => p === 'patas' || z === 'iman'],
  nido: ['Nido dormido', 'Ni tambores ni piedras rodando', (c, p, z) => z !== 'tambor' && !(c === 'piedra' && p === 'ruedas')],
  chatarra: ['Chatarra suelta', 'Se le pega todo a un imán', (c, p, z) => z !== 'iman'],
  niebla: ['Niebla espesa', 'La luz no sirve: guíate por el eco o vuela por encima', (c, p, z) => z === 'tambor' || alado(c, p)],
  muro: ['Muro alto', 'Rebotar, volar o trepar siendo liviano', (c, p) => c === 'resorte' || alado(c, p) || (p === 'patas' && c === 'esponja')],
  zarzas: ['Zarzas', 'Se abren a empujones: peso, o ruedas con impulso', (c, p) => c === 'piedra' || (p === 'ruedas' && c !== 'esponja')],
};
export const TIPOS = ['cuerpo', 'paso', 'corazon'];
const OPCIONES = TIPOS.map(t => Object.keys(PIEZAS[t]));
const MAQUINAS = OPCIONES[0].flatMap(c => OPCIONES[1].flatMap(p => OPCIONES[2].map(z => [c, p, z])));
/** Cuántos de los tres obstáculos supera antes de quedarse. */
export function avance(pista, maquina) { let n = 0; while (n < 3 && OBSTACULOS[pista[n]][2](...maquina)) n++; return n; }
/** Cinco pistas y las piezas disponibles. Nace de una solución, así que siempre se puede completar. */
export function pistas(semilla, cuantas = 5) {
  const r = azar('taller' + semilla), K = Object.keys(OBSTACULOS), sol = [], lista = [], vistas = new Set();
  while (sol.length < cuantas) {
    const m = elegir(r, MAQUINAS), pasa = K.filter(k => OBSTACULOS[k][2](...m)); if (sol.some(s => s.join() === m.join()) || pasa.length < 4) continue;
    let mejor = null, nota = 99;
    for (let i = 0; i < 14; i++) { const p = [...pasa].map(k => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]), n = MAQUINAS.filter(q => avance(p, q) === 3).length + r() * 2; if (n < nota && !vistas.has([...p].sort().join())) { nota = n; mejor = p; } }
    if (!mejor) continue; vistas.add([...mejor].sort().join()); sol.push(m); lista.push(mejor);
  }
  const piezas = TIPOS.map((_, i) => { const o = Object.fromEntries(OPCIONES[i].map(k => [k, 0])); sol.forEach(m => { o[m[i]]++; }); o[elegir(r, OPCIONES[i])]++; return o; });
  return { lista, piezas, solucion: sol };
}
export function puntuarTaller(semilla, { maquinas } = {}, segundos = 0) {
  if (!Array.isArray(maquinas) || maquinas.length !== 5) return null;
  const { lista, piezas } = pistas(semilla), usa = piezas.map(o => ({ ...o }));
  for (const m of maquinas) { if (!Array.isArray(m) || m.length !== 3) return null; for (let i = 0; i < 3; i++) if (!Object.hasOwn(usa[i], m[i]) || --usa[i][m[i]] < 0) return null; }
  const n = maquinas.reduce((s, m, i) => s + avance(lista[i], m), 0);
  return n * 60 + (n === 15 ? Math.round(100 * entre((360 - segundos) / 300)) : 0);
}

/* ---------- Ruta ---------- */
export const SALIDA = [0, 9], LUCES = 8, LIMITE = 180, RADIO = 2, RAPIDO = 6.6;
export const LUGARES = [[-20, 4], [-24, 14], [-8, 28], [10, 24], [24, 22], [28, 2], [20, -8], [16, -24], [40, -28], [46, -8], [4, -28], [-10, -32], [-36, -20], [-48, -16], [-54, 6], [-46, 24], [-22, 46], [2, 48], [20, 48], [32, 36], [56, 6], [58, 26], [24, -52], [-24, -52], [2, -46], [-40, -40]];
export function ruta(semilla) {
  const r = azar('ruta' + semilla); let mejor, dif = 1e9;
  for (let i = 0; i < 40; i++) { // se queda con el reparto cuyo recorrido se acerca a 260 metros
    const l = [...LUGARES].map(p => [r(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]), t = []; for (const p of l) if (t.length < LUCES && t.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 15)) t.push(p);
    if (t.length === LUCES) { const d = Math.abs(recorrido(t) - 260); if (d < dif) { dif = d; mejor = t; } }
  }
  return mejor;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Longitud del mejor camino posible (exacta, por subconjuntos). */
export function recorrido(t) {
  const n = t.length, M = 1 << n, D = Array.from({ length: M }, () => new Array(n).fill(Infinity)); for (let i = 0; i < n; i++) D[1 << i][i] = dist(SALIDA, t[i]);
  for (let m = 1; m < M; m++) for (let i = 0; i < n; i++) if (D[m][i] < Infinity) for (let j = 0; j < n; j++) if (!(m >> j & 1)) D[m | 1 << j][j] = Math.min(D[m | 1 << j][j], D[m][i] + dist(t[i], t[j]));
  return Math.min(...D[M - 1]);
}
export function puntuarRuta(semilla, { pasos } = {}) {
  const t = ruta(semilla); if (!Array.isArray(pasos) || pasos.length > LUCES) return null;
  let en = SALIDA, antes = 0; const vistos = new Set();
  for (const p of pasos) {
    const [i, s] = Array.isArray(p) ? p : []; if (!Number.isInteger(i) || !t[i] || vistos.has(i) || typeof s !== 'number' || !(s >= antes) || s > LIMITE + 1) return null;
    if (s - antes < (dist(en, t[i]) - RADIO * 2 - 1.5) / (RAPIDO * 1.04) - .3) return null; // más rápido de lo que se puede correr
    vistos.add(i); en = t[i]; antes = s;
  }
  const par = recorrido(t) / RAPIDO;
  return pasos.length * 60 + (pasos.length === LUCES ? Math.round(520 * entre((par * 3 - antes) / (par * 1.85))) : 0);
}

export function puntuar(prueba, semilla, datos, segundos) {
  const d = datos && typeof datos === 'object' ? datos : {};
  return prueba === 'oido' ? puntuarOido(semilla, d) : prueba === 'taller' ? puntuarTaller(semilla, d, segundos) : prueba === 'ruta' ? puntuarRuta(semilla, d) : null;
}

/* ---------- Nombres ---------- */
export const EQUIPO_A = ['Faroles', 'Ballenas', 'Campanas', 'Cometas', 'Mareas', 'Ecos', 'Luciérnagas', 'Tambores', 'Nubes', 'Brújulas'];
export const EQUIPO_B = ['de Medianoche', 'del Alba', 'sin Mapa', 'en Voz Baja', 'de Papel', 'del Revés', 'con Prisa', 'de Azúcar', 'a Contraluz', 'de Bolsillo'];
const FEAS = ['puto', 'mierda', 'verga', 'vagina', 'marica', 'gonorrea', 'malparid', 'hijueput', 'hpta', 'pendej', 'cabron', 'zorra', 'sexo', 'sexy', 'porn', 'nazi', 'hitler', 'violador', 'fuck', 'shit', 'bitch', 'pussy', 'nigg', 'faggot', 'cunt', 'whore', 'slut', 'chingad', 'carepicha', 'mongolic', 'suicid'];
const FEAS_SOLAS = ['puta', 'putas', 'pene', 'penes', 'culo', 'culos', 'cono', 'polla', 'perra', 'perras', 'dick', 'cock', 'rape', 'xxx', 'teta', 'tetas', 'joder', 'jodete', 'retrasado', 'negrata'];
/** Un apodo se muestra solo si no contiene groserías ni parece un teléfono. */
export function mostrable(apodo) {
  if (/(?:\d[_-]?){7}/.test(apodo)) return false;
  const base = apodo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), leet = [['0', 'o'], ['1', 'i'], ['3', 'e'], ['4', 'a'], ['5', 's'], ['7', 't']].reduce((x, [d, l]) => x.replaceAll(d, l), base).replace(/[_-]/g, '');
  const formas = [leet, leet.replace(/(.)\1+/g, '$1')], solas = [...formas, base.replace(/[^a-z]/g, ''), ...base.split(/[^a-z]+/)];
  return !FEAS.some(f => formas.some(t => t.includes(f))) && !FEAS_SOLAS.some(f => solas.includes(f)) && !/puta/.test(leet.replace(/(com|dis|re|im|di|am)puta/g, ''));
}
