// Los 365 desafíos: doce familias que se turnan y se complican poco a poco. Diez son acertijos y dos son de música.
// Reglas puras y con solución comprobable. Ninguna castiga por equivocarse y todas tienen pistas.
import { azar, melodia, pistas, avance } from './retos.js';
export const TOTAL = 365;
export const FAMILIAS = [
  { id: 'conexion', n: 'Cables de luz', c: '#ffd36a', d: 'Gira las piezas hasta que la luz llegue a todas las lámparas.' },
  { id: 'memoria', n: 'Parejas', c: '#ff9ad0', d: 'Destapa las cartas de dos en dos y encuentra las que son iguales.' },
  { id: 'frascos', n: 'Frascos', c: '#ff8a5c', d: 'Pasa los colores de un frasco a otro hasta que cada frasco tenga uno solo.' },
  { id: 'oido', n: 'Oído', c: '#ff7fc0', d: 'Escucha la melodía y repítela.' },
  { id: 'colores', n: 'Jardín ordenado', c: '#7fe08a', d: 'Llena el jardín sin repetir una flor en la misma fila ni en la misma columna.' },
  { id: 'marea', n: 'Mareas', c: '#35c4f0', d: 'Lleva la barca a la perla y al puerto. En las boyas cambias la marea.' },
  { id: 'fila', n: 'La fila', c: '#c7b2ff', d: 'Lee las pistas y descubre el orden de la fila.' },
  { id: 'silencio', n: 'Silencios', c: '#8f9be0', d: 'Cada piedra calla o despierta a sus vecinas. Déjalas todas en silencio.' },
  { id: 'regla', n: 'Regla secreta', c: '#a48bff', d: 'La máquina sigue una regla. Descúbrela y di qué hará con las figuras nuevas.' },
  { id: 'compas', n: 'Compás', c: '#ffb03a', d: 'Escucha el ritmo y repítelo a tiempo.' },
  { id: 'taller', n: 'Taller', c: '#ffe27a', d: 'Reparte las piezas para que cada invento cruce su pista.' },
  { id: 'camino', n: 'Camino corto', c: '#4fe0b8', d: 'Pasa por todas las luces sin gastar más camino del que tienes.' },
];
const r3 = (r, n) => r() * n | 0;
const mezclar = (r, l) => { const a = [...l]; for (let i = a.length; i > 1;) { const j = r3(r, i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const familiaDe = n => FAMILIAS[(n - 1) % FAMILIAS.length];
/** Una mesa suelta de cualquier familia, para la historia y los baúles. g va de 0 (fácil) a 1. */
export const crear = (id, semilla, g) => ({ n: 0, f: FAMILIAS.find(f => f.id === id), g, ...CREAR[id](azar(semilla), g, semilla) });
/** El desafío n (1 a 365). La dificultad sube despacio y nunca llega al máximo. */
export const nivel = n => ({ ...crear(familiaDe(n).id, `nivel${n}`, ((n - 1) / FAMILIAS.length | 0) / 30 * .75), n });
const CREAR = {
  conexion(r, g) {
    const a = g < .12 ? 3 : g < .5 ? 4 : 5, fuente = (a >> 1) * a + (a >> 1), sol = Array(a * a).fill(0), en = [fuente], dentro = new Set(en);
    while (dentro.size < a * a) { const i = en[r() < .55 ? en.length - 1 : r3(r, en.length)], v = vecinas(a, i).filter(j => !dentro.has(j)); if (!v.length) { en.splice(en.indexOf(i), 1); continue; } const j = v[r3(r, v.length)], d = lado(a, i, j); sol[i] |= 1 << d; sol[j] |= 1 << (d + 2) % 4; dentro.add(j); en.push(j); }
    let p; do { p = sol.map(m => { for (let k = r3(r, 4); k--;) m = giro(m); return m; }); } while (encendidas({ a, fuente }, p).size > a * a / 2); return { a, fuente, solucion: sol, piezas: p };
  },
  memoria(r, g) { const n = g < .12 ? 4 : g < .35 ? 6 : 8, f = []; for (const x of mezclar(r, FIGURAS)) if (f.length < n && (g > .55 || f.every(y => (y.c !== x.c || y.f !== x.f) && x.p + y.p < 7))) f.push(x); return { figuras: f, cartas: mezclar(r, [...f.keys(), ...f.keys()]) }; },
  frascos(r, g) {
    const c = g < .12 ? 3 : g < .45 ? 4 : 5, alto = g < .3 ? 3 : 4;
    for (;;) { const b = mezclar(r, Array.from({ length: c * alto }, (_, i) => i % c)), f = Array.from({ length: c }, (_, i) => b.slice(i * alto, i * alto + alto)).concat([[], []]); if (f.some(x => x.length && x.every(v => v === x[0]))) continue; if (resolverFrascos(f, alto)) return { alto, frascos: f }; }
  },
  colores(r, g) {
    const a = g < .5 ? 4 : 5, F = mezclar(r, [...Array(a).keys()]), C = mezclar(r, [...Array(a).keys()]), V = mezclar(r, [...Array(a).keys()]), sol = Array.from({ length: a * a }, (_, i) => V[(F[i / a | 0] + C[i % a]) % a] + 1), d = [...sol], quiere = a === 4 ? 10 - Math.round(g * 8) : 15 - Math.round((g - .5) * 12);
    let quedan = a * a; for (const i of mezclar(r, [...d.keys()])) { if (quedan <= quiere) break; const v = d[i]; d[i] = 0; if (cuantos(a, d) === 1) quedan--; else d[i] = v; } return { a, dado: d, solucion: sol };
  },
  fila(r, g) {
    const n = g < .12 ? 3 : g < .5 ? 4 : 5, q = mezclar(r, [...GENTE.keys()]).slice(0, n), sol = mezclar(r, q), todas = permutar(q), C = [];
    for (const a of q) { C.push({ t: `${GENTE[a][0]} ocupa un extremo de la fila.`, f: o => o.indexOf(a) % (n - 1) === 0 }, { t: `${GENTE[a][0]} no ocupa el primer puesto.`, f: o => o[0] !== a }, { t: `${GENTE[a][0]} no ocupa el último puesto.`, f: o => o[n - 1] !== a }); for (const b of q) if (a !== b) { C.push({ t: `${GENTE[a][0]} va antes que ${GENTE[b][0]}.`, f: o => o.indexOf(a) < o.indexOf(b) }, { t: `${GENTE[a][0]} va justo antes que ${GENTE[b][0]}.`, f: o => o.indexOf(b) - o.indexOf(a) === 1 }); if (a < b) C.push({ t: `${GENTE[a][0]} y ${GENTE[b][0]} están lado a lado.`, f: o => Math.abs(o.indexOf(a) - o.indexOf(b)) === 1 }, { t: `${GENTE[a][0]} y ${GENTE[b][0]} no se tocan.`, f: o => Math.abs(o.indexOf(a) - o.indexOf(b)) > 1 }); } }
    let vivas = todas, usa = []; for (const c of mezclar(r, C.filter(c => c.f(sol)))) { const v = vivas.filter(c.f); if (v.length < vivas.length) { usa.push(c); vivas = v; } if (vivas.length === 1) break; }
    for (const c of [...usa]) { const o = usa.filter(x => x !== c); if (todas.filter(p => o.every(x => x.f(p))).length === 1) usa = o; } return { gente: q, solucion: sol, claves: usa };
  },
  oido: (r, g) => ({ melodia: melodia(r, 3 + Math.round(g * 4)), tempo: .5 - g * .1 }),
  compas(r, g) {
    const dos = g > .2, max = 4 + Math.round(g * 2); let p; do { p = Array.from({ length: 8 }, (_, i) => (i === 0 ? 1 : r() < (i % 4 === 0 ? .6 : i % 2 === 0 ? .45 : g * .3) ? (dos && r() < .45 ? 2 : 1) : 0)); } while (p.filter(Boolean).length < 3 || p.filter(Boolean).length > max);
    return { patron: p, tempo: .36 - g * .1, margen: .24 - g * .05 };
  },
  taller: (r, g, semilla) => ({ ...pistas(semilla, g < .3 ? 1 : g < .6 ? 2 : 3) }),
  marea(r, g) {
    const a = g < .2 ? 4 : g < .55 ? 5 : 6, meta = [4 + g * 8, 9 + g * 11]; let mejor = null, dif = 1e9;
    for (let k = 0; k < 1500; k++) {
      const m = Array.from({ length: a * a }, () => { const x = r(); return x < .3 + g * .05 ? ['r2', 'r3', 'r2'][r3(r, 3)] : x < .42 + g * .08 ? ['a1', 'a2'][r3(r, 2)] : x < .46 + g * .06 ? 'x' : '.'; });
      const p = mezclar(r, m.map((_, i) => i)); const [ini, fin] = p, perlas = p.slice(2, 3 + (g > .4)), boyas = p.slice(6, 8 + (g < .5)); for (const i of [ini, fin, ...perlas]) m[i] = '.'; for (const i of boyas) m[i] = 'b';
      const q = { a, m, ini, fin, perlas, marea: 1 + r3(r, 3) }, s = resolverMarea(q); if (!s) continue; const cambios = s.filter(x => x[0] === 'm').length; if (!cambios) continue; const d = (g > .5 && cambios < 2 ? 3 : 0) + Math.max(0, meta[0] - s.length, s.length - meta[1]);
      if (d < dif) { dif = d; mejor = { ...q, minimo: s.length }; if (!d) break; }
    }
    return mejor;
  },
  silencio(r, g) {
    const a = g < .35 ? 3 : 4, k = 2 + Math.round(g * 4);
    for (;;) { const e = Array(a * a).fill(0), sol = mezclar(r, e.map((_, i) => i)).slice(0, k); for (const i of sol) for (const j of vecinas(a, i)) e[j] ^= 1; if (e.some(Boolean)) return { a, piedras: e, solucion: sol }; }
  },
  regla(r, g) {
    const tipo = g < .25 ? 1 : g < .5 ? 2 : 3, todas = REGLAS.filter(x => x.t <= tipo), objetivo = todas.filter(x => x.t === tipo);
    for (let k = 0; ; k++) {
      const regla = objetivo[r3(r, objetivo.length)], fs = mezclar(r, FIGURAS), nEj = 8 + tipo, ej = fs.slice(0, nEj), si = ej.filter(regla.f).length; if (si < 2 || si > nEj - 2) continue;
      const vivas = todas.filter(q => ej.every(x => q.f(x) === regla.f(x))), ex = fs.slice(nEj).filter(x => vivas.every(q => q.f(x) === regla.f(x))), A = ex.filter(regla.f), Z = ex.filter(x => !regla.f(x)); if (A.length < 2 || Z.length < 2) continue;
      return { tipo, ejemplos: ej.map(x => [x, regla.f(x)]), examen: mezclar(r, [...A.slice(0, 2), ...Z.slice(0, 2)]), regla: regla.n, mira: regla.k, juzgar: regla.f };
    }
  },
  camino(r, g) {
    const n = 4 + Math.round(g * 4), p = []; while (p.length < n + 1) { const q = [8 + r() * 84, 8 + r() * 84]; if (p.every(x => Math.hypot(x[0] - q[0], x[1] - q[1]) > 17)) p.push(q); }
    const minimo = masCorto(p); return { puntos: p, minimo, tope: minimo * (1.22 - g * .14) };
  },
};
/* ---------- Cables de luz: cada pieza es una máscara (1 arriba, 2 derecha, 4 abajo, 8 izquierda) ---------- */
export const giro = m => (m << 1 | m >> 3) & 15;
const lado = (a, i, j) => (j === i - a ? 0 : j === i + 1 ? 1 : j === i + a ? 2 : 3);
export function encendidas({ a, fuente }, p) { const s = new Set([fuente]), c = [fuente]; for (const i of c) for (const j of vecinas(a, i)) if (j !== i && !s.has(j)) { const d = lado(a, i, j); if (p[i] >> d & 1 && p[j] >> (d + 2) % 4 & 1) { s.add(j); c.push(j); } } return s; }
/* ---------- Frascos ---------- */
export const cabeEn = (f, alto, i, j) => i !== j && f[i].length > 0 && f[j].length < alto && (!f[j].length || f[j].at(-1) === f[i].at(-1));
/** Vierte todo lo que sea del mismo color y quepa. Devuelve frascos nuevos. */
export function verter(f, alto, i, j) { const n = f.map(x => [...x]), c = n[i].at(-1); while (n[i].length && n[i].at(-1) === c && n[j].length < alto) n[j].push(n[i].pop()); return n; }
export const ordenados = (f, alto) => f.every(x => !x.length || (x.length === alto && x.every(v => v === x[0])));
export function resolverFrascos(f0, alto) {
  const visto = new Set(); let nodos = 0; const ir = (f, pasos) => {
    if (ordenados(f, alto)) return pasos; if (++nodos > 20000 || pasos.length > 80) return null; const k = f.map(x => x.join('')).sort().join('|'); if (visto.has(k)) return null; visto.add(k);
    const M = []; let vacio = false; for (let j = 0; j < f.length; j++) { if (!f[j].length) { if (vacio) continue; vacio = true; } for (let i = 0; i < f.length; i++) if (cabeEn(f, alto, i, j) && !(!f[j].length && f[i].every(v => v === f[i][0]))) M.push([f[j].length ? 0 : 1, i, j]); }
    for (const [, i, j] of M.sort((a, b) => a[0] - b[0])) { const s = ir(verter(f, alto, i, j), [...pasos, [i, j]]); if (s) return s; } return null;
  }; return ir(f0, []);
}
/* ---------- Jardín ordenado ---------- */
export const choca = (a, d, i) => d[i] > 0 && d.some((v, j) => j !== i && v === d[i] && (j % a === i % a || (j / a | 0) === (i / a | 0)));
function cuantos(a, d0) { const d = [...d0]; let n = 0; const ir = () => { let m = -1, ops = null; for (let i = 0; i < d.length; i++) if (!d[i]) { const o = []; for (let v = 1; v <= a; v++) { d[i] = v; if (!choca(a, d, i)) o.push(v); } d[i] = 0; if (!ops || o.length < ops.length) { ops = o; m = i; } } if (m < 0) { n++; return; } for (const v of ops) { d[m] = v; ir(); d[m] = 0; if (n > 1) return; } }; ir(); return n; }
/* ---------- La fila ---------- */
export const GENTE = [['Nim', '#fff1f8'], ['Tula', '#4fe0b8'], ['Ovo', '#ffd36a'], ['Sereno', '#8f9be0'], ['Bruma', '#ff9ad0'], ['Chispa', '#ff7a3a'], ['Regla', '#c7b2ff'], ['Velo', '#5cc8ff']];
export const permutar = l => (l.length < 2 ? [l] : l.flatMap((x, i) => permutar([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p])));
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
const REGLAS = [...BASE.map(b => ({ t: 1, k: b.k, n: `acepta la figura si ${b.n}`, f: x => x[b.k] === b.v })), ...BASE.filter(b => b.k !== 't').map(b => ({ t: 2, k: b.k, n: `acepta la figura si no ${b.n}`, f: x => x[b.k] !== b.v }))];
for (const [i, a] of BASE.entries()) for (const b of BASE.slice(i + 1)) if (a.k !== b.k) { REGLAS.push({ t: 3, k: a.k + b.k, n: `acepta la figura si ${a.n} y ${b.n}`, f: x => x[a.k] === a.v && x[b.k] === b.v }); }
/* ---------- Camino corto ---------- */
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const largo = (p, orden) => orden.slice(1).reduce((s, x, i) => s + d2(p[orden[i]], p[x]), 0);
/** Camino mínimo que sale del punto 0 y pasa por todos. */
export function masCorto(p) {
  const n = p.length - 1, M = 1 << n, D = Array.from({ length: M }, () => Array(n).fill(Infinity)); for (let i = 0; i < n; i++) D[1 << i][i] = d2(p[0], p[i + 1]);
  for (let m = 1; m < M; m++) for (let i = 0; i < n; i++) if (D[m][i] < Infinity) for (let j = 0; j < n; j++) if (!(m >> j & 1)) D[m | 1 << j][j] = Math.min(D[m | 1 << j][j], D[m][i] + d2(p[i + 1], p[j + 1]));
  return Math.min(...D[M - 1]);
}
/** La siguiente luz del mejor camino que continúa lo ya recorrido, o null si por ahí ya no alcanza. */
export function siguiente({ puntos: p, tope }, o) {
  let mejor = tope + 1e-6, sale = null; const ir = (i, libres, l, primero) => { if (l >= mejor) return; if (!libres.length) { mejor = l; sale = primero; return; } for (const j of libres) ir(j, libres.filter(x => x !== j), l + d2(p[i], p[j]), primero ?? j); }; ir(o.at(-1), p.map((_, i) => i).filter(i => !o.includes(i)), largo(p, o), null); return sale;
}
export const cruzan = (nv, maquinas) => maquinas.every((m, i) => m.every(Boolean) && avance(nv.lista[i], m) === 3);
/** Compara los toques [segundo, tecla] con el patrón. Devuelve cuántos golpes acertó, cuántos había y cuántos sobraron. */
export function juzgarCompas({ patron, tempo, margen }, toques) {
  const libres = [...toques]; let bien = 0, total = 0; patron.forEach((x, i) => { if (!x) return; total++; let b = -1, d = margen; libres.forEach(([t, k], j) => { const e = Math.abs(t - i * tempo); if (k === x && e <= d) { d = e; b = j; } }); if (b >= 0) { bien++; libres.splice(b, 1); } });
  return { bien, total, sobran: libres.length, ok: bien >= Math.ceil(total * .75) && libres.length <= 2 };
}
/* ---------- Avance guardado: 365 marcas en 92 letras ---------- */
export const hechos = t => { const s = new Set(); [...(t || '')].forEach((c, i) => { const v = parseInt(c, 16) || 0; for (let b = 0; b < 4; b++) if (v >> b & 1) s.add(i * 4 + b + 1); }); return s; };
export const empacar = s => Array.from({ length: 92 }, (_, i) => { let v = 0; for (let b = 0; b < 4; b++) if (s.has(i * 4 + b + 1)) v |= 1 << b; return v.toString(16); }).join('');
/** Se abren los doce siguientes al primero que falta: si uno se resiste, se puede seguir con otros. */
export const abierto = (n, s) => { let p = 1; while (s.has(p)) p++; return n < p + 12 || s.has(n); };
export const deHoy = (d = new Date()) => Math.min(365, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1);
