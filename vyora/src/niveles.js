// Los 365 desafíos: siete familias, una por día, que se complican a lo largo del año. Reglas puras y con solución comprobable.
import { azar, melodia, pistas, avance } from './retos.js';
export const TOTAL = 365;
export const FAMILIAS = [
  { id: 'oido', n: 'Oído', mundo: 'Lumia', c: '#ff7fc0', d: 'Escucha la melodía y repítela.' },
  { id: 'marea', n: 'Mareas', mundo: 'Aquora', c: '#35c4f0', d: 'Lleva la barca a la perla y al puerto. En las boyas cambias la marea.' },
  { id: 'regla', n: 'Regla secreta', mundo: 'Nexora', c: '#a48bff', d: 'La máquina sigue una regla. Descúbrela y di qué hará con las figuras nuevas.' },
  { id: 'compas', n: 'Compás', mundo: 'Solara', c: '#ffb03a', d: 'Escucha el ritmo y repítelo a tiempo.' },
  { id: 'silencio', n: 'Silencios', mundo: 'Obsyra', c: '#8f9be0', d: 'Cada piedra calla o despierta a sus vecinas. Déjalas todas en silencio.' },
  { id: 'taller', n: 'Taller', mundo: 'Lumia', c: '#ffe27a', d: 'Reparte las piezas para que cada invento cruce su pista.' },
  { id: 'camino', n: 'Camino corto', mundo: 'Lumia', c: '#4fe0b8', d: 'Pasa por todas las luces sin gastar más camino del que tienes.' },
];
const r3 = (r, n) => r() * n | 0;
const mezclar = (r, l) => { const a = [...l]; for (let i = a.length; i > 1;) { const j = r3(r, i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** El desafío n (1 a 365): familia, grado de 0 a 1 y sus datos. */
export function nivel(n) {
  const f = FAMILIAS[(n - 1) % 7], paso = (n - 1) / 7 | 0, g = paso / 52, r = azar(`nivel${n}`);
  return { n, f, g, ...CREAR[f.id](r, g, n) };
}
const CREAR = {
  oido: (r, g) => ({ melodia: melodia(r, 3 + Math.round(g * 6)), oidas: g < .3 ? 4 : g < .7 ? 3 : 2, tempo: .46 - g * .16 }),
  compas(r, g) {
    const largo = g < .35 ? 8 : 16, dos = g > .15; let p; do { p = Array.from({ length: largo }, (_, i) => (i === 0 ? 1 : r() < (i % 4 === 0 ? .55 : i % 2 === 0 ? .42 : g * .42) ? (dos && r() < .45 ? 2 : 1) : 0)); } while (p.filter(Boolean).length < 3 + Math.round(g * 5) || p.filter(Boolean).length > 5 + Math.round(g * 5));
    return { patron: p, tempo: .3 - g * .1, margen: .17 - g * .05 };
  },
  taller(r, g, n) { const c = g < .15 ? 1 : g < .4 ? 2 : g < .75 ? 3 : 4; return { ...pistas(`n${n}`, c) }; },
  marea(r, g) {
    const a = g < .3 ? 5 : 6, meta = [5 + g * 9, 9 + g * 13]; let mejor = null, dif = 1e9;
    for (let k = 0; k < 1500; k++) {
      const m = Array.from({ length: a * a }, () => { const x = r(); return x < .3 + g * .05 ? ['r2', 'r3', 'r2'][r3(r, 3)] : x < .44 + g * .08 ? ['a1', 'a2'][r3(r, 2)] : x < .49 + g * .06 ? 'x' : '.'; });
      const p = mezclar(r, m.map((_, i) => i)); const [ini, fin] = p, perlas = p.slice(2, 3 + (g > .3) + (g > .7)), boyas = p.slice(6, 8 + (g < .5)); for (const i of [ini, fin, ...perlas]) m[i] = '.'; for (const i of boyas) m[i] = 'b';
      const q = { a, m, ini, fin, perlas, marea: 1 + r3(r, 3) }, s = resolverMarea(q); if (!s) continue; const cambios = s.filter(x => x[0] === 'm').length; if (!cambios) continue; const d = (g > .4 && cambios < 2 ? 3 : 0) + Math.max(0, meta[0] - s.length, s.length - meta[1]);
      if (d < dif) { dif = d; mejor = { ...q, minimo: s.length }; if (!d) break; }
    }
    return { ...mejor, tope: mejor.minimo + Math.round(6 - g * 4) };
  },
  silencio(r, g) {
    const a = g < .2 ? 3 : g < .65 ? 4 : 5, k = Math.min(a * a - 2, 2 + Math.round(g * 7)), e = Array(a * a).fill(0), sol = mezclar(r, e.map((_, i) => i)).slice(0, k); for (const i of sol) for (const j of vecinas(a, i)) e[j] ^= 1;
    if (!e.some(Boolean)) for (const j of vecinas(a, sol[0])) e[j] ^= 1; return { a, piedras: e, solucion: e.some(Boolean) ? sol : [], tope: k + Math.round(8 - g * 4) };
  },
  regla(r, g) {
    const tipo = g < .2 ? 1 : g < .45 ? 2 : g < .7 ? 3 : 4, todas = REGLAS.filter(x => x.t <= tipo), objetivo = todas.filter(x => x.t === tipo);
    for (let k = 0; ; k++) {
      const regla = objetivo[r3(r, objetivo.length)], fs = mezclar(r, FIGURAS), nEj = 7 + tipo, ej = fs.slice(0, nEj), si = ej.filter(regla.f).length; if (si < 2 || si > nEj - 2) continue;
      const vivas = todas.filter(q => ej.every(x => q.f(x) === regla.f(x))), ex = fs.slice(nEj).filter(x => vivas.every(q => q.f(x) === regla.f(x))), A = ex.filter(regla.f), Z = ex.filter(x => !regla.f(x)); if (A.length < 2 || Z.length < 2) continue;
      return { tipo, ejemplos: ej.map(x => [x, regla.f(x)]), examen: mezclar(r, [...A.slice(0, 2), ...Z.slice(0, 2)]), respuestas: null, regla: regla.n, juzgar: regla.f };
    }
  },
  camino(r, g) {
    const n = 5 + Math.round(g * 4), p = []; while (p.length < n + 1) { const q = [8 + r() * 84, 8 + r() * 84]; if (p.every(x => Math.hypot(x[0] - q[0], x[1] - q[1]) > 17)) p.push(q); }
    const minimo = masCorto(p); return { puntos: p, minimo, tope: minimo * (1.14 - g * .115) };
  },
};
export const vecinas = (a, i) => { const x = i % a, y = i / a | 0; return [i, x > 0 && i - 1, x < a - 1 && i + 1, y > 0 && i - a, y < a - 1 && i + a].filter(v => v !== false); };
/* ---------- Mareas ---------- */
/** ¿Se puede estar en la casilla con esta marea? Las rocas piden agua; los arcos piden marea baja. */
export const cabe = (c, marea) => c === 'x' ? false : c[0] === 'r' ? marea >= +c[1] : c[0] === 'a' ? marea <= +c[1] : true;
export function resolverMarea({ a, m, ini, fin, perlas, marea }) {
  const todo = (1 << perlas.length) - 1, k0 = `${ini},${marea},0`, de = new Map([[k0, null]]), cola = [[ini, marea, 0]];
  for (let q = 0; q < cola.length; q++) {
    const [i, t, b] = cola[q], k = `${i},${t},${b}`; if (i === fin && b === todo) { const s = []; for (let x = k; de.get(x); x = de.get(x)[0]) s.unshift(de.get(x)[1]); return s; }
    const ir = (j, nt, paso) => { const pj = perlas.indexOf(j), nb = pj >= 0 ? b | 1 << pj : b, nk = `${j},${nt},${nb}`; if (!de.has(nk)) { de.set(nk, [k, paso]); cola.push([j, nt, nb]); } };
    for (const j of vecinas(a, i)) if (j !== i && cabe(m[j], t)) ir(j, t, ['v', j]); if (m[i] === 'b') for (const nt of [1, 2, 3]) if (nt !== t) ir(i, nt, ['m', nt]);
  }
  return null;
}
/* ---------- Regla secreta ---------- */
const COL = ['rosa', 'azul', 'amarilla'], FOR = ['círculo', 'triángulo', 'cuadrado'], TAM = ['pequeña', 'grande'];
export const FIGURAS = []; for (const c of [0, 1, 2]) for (const f of [0, 1, 2]) for (const t of [0, 1]) for (const p of [1, 2, 3]) FIGURAS.push({ c, f, t, p });
export const nombrar = x => `${FOR[x.f]} ${COL[x.c].replace('amarilla', 'amarillo').replace('rosa', 'rosado')} ${x.t ? 'grande' : 'pequeño'} con ${x.p} ${x.p === 1 ? 'punto' : 'puntos'}`;
const BASE = [...COL.map((n, v) => ({ k: 'c', v, n: `es ${n}` })), ...FOR.map((n, v) => ({ k: 'f', v, n: `es ${n}` })), ...TAM.map((n, v) => ({ k: 't', v, n: `es ${n}` })), ...[1, 2, 3].map(v => ({ k: 'p', v, n: `tiene ${v} ${v === 1 ? 'punto' : 'puntos'}` }))];
const REGLAS = [...BASE.map(b => ({ t: 1, n: `acepta la figura si ${b.n}`, f: x => x[b.k] === b.v })), ...BASE.filter(b => b.k !== 't').map(b => ({ t: 2, n: `acepta la figura si no ${b.n}`, f: x => x[b.k] !== b.v }))];
for (const [i, a] of BASE.entries()) for (const b of BASE.slice(i + 1)) if (a.k !== b.k) { REGLAS.push({ t: 3, n: `acepta la figura si ${a.n} y ${b.n}`, f: x => x[a.k] === a.v && x[b.k] === b.v }); REGLAS.push({ t: 4, n: `acepta la figura si ${a.n} o ${b.n}`, f: x => x[a.k] === a.v || x[b.k] === b.v }); }
/* ---------- Camino corto ---------- */
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const largo = (p, orden) => orden.slice(1).reduce((s, x, i) => s + d2(p[orden[i]], p[x]), 0);
/** Camino mínimo que sale del punto 0 y pasa por todos. */
export function masCorto(p) {
  const n = p.length - 1, M = 1 << n, D = Array.from({ length: M }, () => Array(n).fill(Infinity)); for (let i = 0; i < n; i++) D[1 << i][i] = d2(p[0], p[i + 1]);
  for (let m = 1; m < M; m++) for (let i = 0; i < n; i++) if (D[m][i] < Infinity) for (let j = 0; j < n; j++) if (!(m >> j & 1)) D[m | 1 << j][j] = Math.min(D[m | 1 << j][j], D[m][i] + d2(p[i + 1], p[j + 1]));
  return Math.min(...D[M - 1]);
}
export const cruzan = (nv, maquinas) => maquinas.every((m, i) => m.every(Boolean) && avance(nv.lista[i], m) === 3);
/** Compara los toques [segundo, tecla] con el patrón. Devuelve cuántos golpes acertó, cuántos había y cuántos sobraron. */
export function juzgarCompas({ patron, tempo, margen }, toques) {
  const libres = [...toques]; let bien = 0, total = 0; patron.forEach((x, i) => { if (!x) return; total++; let b = -1, d = margen; libres.forEach(([t, k], j) => { const e = Math.abs(t - i * tempo); if (k === x && e <= d) { d = e; b = j; } }); if (b >= 0) { bien++; libres.splice(b, 1); } });
  return { bien, total, sobran: libres.length, ok: bien === total && libres.length <= (total > 6 ? 1 : 0) };
}
/* ---------- Avance guardado: 365 marcas en 92 letras ---------- */
export const hechos = t => { const s = new Set(); [...(t || '')].forEach((c, i) => { const v = parseInt(c, 16) || 0; for (let b = 0; b < 4; b++) if (v >> b & 1) s.add(i * 4 + b + 1); }); return s; };
export const empacar = s => Array.from({ length: 92 }, (_, i) => { let v = 0; for (let b = 0; b < 4; b++) if (s.has(i * 4 + b + 1)) v |= 1 << b; return v.toString(16); }).join('');
/** Se abren los siete siguientes al primero que falta: si uno se resiste, se puede seguir con otros. */
export const abierto = (n, s) => { let p = 1; while (s.has(p)) p++; return n < p + 7 || s.has(n); };
export const deHoy = (d = new Date()) => Math.min(365, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1);
