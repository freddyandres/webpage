import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { validarPartida } from './partida.js';
export { THREE };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- Guardado ---------- */
export const KEY = 'vyora.save.v1'; const SET = 'vyora.ajustes.v1';
const fresh = () => ({
  v: 1, started: false, pos: [0, 24], quest: 0, done: {}, ecos: [], badges: [], melody: [], voices: {}, pocket: null,
  inventos: [], compa: null, choice: null, seen: {}, mask: null, percent: 0,
  sitio: 'lumia', mundos: {}, mapas: {}, retos: '', isla: [], fin: 0,
  look: { piel: '#c98a63', pelo: 'rizos', peloColor: '#2a1740', cara: 'feliz', ojos: '#1a1030', detalle: 'nada', cuerpo: 'media', estatura: 'media', ropa: 'chaqueta', estampado: 'liso', abajo: 'pantalon', zapato: 'tenis', lentes: 'nada', cuello: 'nada', espalda: 'nada', ropaColor: '#ff5fa8', ropaColor2: '#34207a', zapatos: '#5cc8ff', acc: 'audifonos', gesto: 'saludo' },
});
export const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const old = validarPartida(read(KEY)) ?? read(KEY), base = fresh();
export const S = old?.v === 1 ? { ...base, ...old, look: { ...base.look, ...old.look } } : base;
// Las gafas y la bufanda eran accesorios de cabeza; ahora cada una tiene su lugar y se combinan.
for (const [k, d] of [['gafas', 'lentes'], ['bufanda', 'cuello']]) if (S.look.acc === k) { S.look[d] = k; S.look.acc = 'ninguno'; }
export const cfg = { musica: .7, efectos: .8, camara: 1, calidad: 'alta', ...read(SET) };
export const saveCfg = () => write(SET, cfg);
// La cuenta escucha aquí; «quieto» evita que esta página pise una partida recién descargada.
export const nube = { cambio() {}, quieto: false };
export function save() { if (nube.quieto) return true; volcar(); const ok = write(KEY, S); nube.cambio(); return ok; }
export function wipe() { const look = S.look; Object.assign(S, fresh(), { look }); lugar.id = 'lumia'; mask.fill(0); maskTex.needsUpdate = true; write(KEY, S); nube.cambio(); }

/* ---------- Mapa de despertar: una textura que el juego "pinta" ---------- */
export const SIZE = 160, N = 128;
const mask = new Uint8Array(N * N);
export const maskTex = new THREE.DataTexture(mask, N, N, THREE.RedFormat);
maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;
export const U = { uMask: { value: maskTex }, uAll: { value: 1 }, uTime: { value: 0 }, uBeat: { value: 0 } };
export function paint(x, z, r, power = 1) {
  const c = v => (v / SIZE + .5) * N, cx = c(x), cz = c(z), cr = r / SIZE * N;
  let ch = false;
  for (let j = Math.max(0, Math.floor(cz - cr)); j <= Math.min(N - 1, cz + cr); j++) for (let i = Math.max(0, Math.floor(cx - cr)); i <= Math.min(N - 1, cx + cr); i++) {
    const v = smooth(cr, cr * .55, Math.hypot(i + .5 - cx, j + .5 - cz)) * 255 * power, k = j * N + i;
    if (v > mask[k]) { mask[k] = v; ch = true; }
  }
  if (ch) maskTex.needsUpdate = true;
}
export function awakeAt(x, z) {
  const i = Math.floor((x / SIZE + .5) * N), j = Math.floor((z / SIZE + .5) * N);
  return i < 0 || j < 0 || i >= N || j >= N ? 0 : mask[j * N + i] / 255;
}
export function awakePercent() {
  let s = 0, n = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(i - N / 2, j - N / 2) < N * .44) { n++; if (mask[j * N + i] > 110) s++; }
  return Math.round(s / n * 100);
}
function packMask() { let s = ''; for (let i = 0; i < mask.length; i++) s += String.fromCharCode(mask[i]); return btoa(s); }
if (S.mask) try { const b = atob(S.mask); if (b.length === mask.length) for (let i = 0; i < b.length; i++) mask[i] = b.charCodeAt(i); maskTex.needsUpdate = true; } catch { /* guardado ilegible: el mundo empieza dormido */ }

/* Cada mundo tiene su propio mapa. El de Lumia se guarda entero; los demás, en 64 × 64 puntos de sí o no. */
export const lugar = { id: 'lumia', pct: 0, R: 50 };
function volcar() {
  if (lugar.id === 'lumia') { S.mask = packMask(); S.percent = awakePercent(); return; }
  let s = '', n = 0, on = 0; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i += 8) { let b = 0; for (let k = 0; k < 8; k++) { const v = mask[j * 2 * N + (i + k) * 2] > 110; if (v) b |= 1 << k; if (Math.hypot(i + k - 32, j - 32) < lugar.R / SIZE * 64 * .92) { n++; on += v; } } s += String.fromCharCode(b); }
  S.mapas[lugar.id] = btoa(s); lugar.pct = Math.round(on / n * 100);
}
export function cambiarMapa(id, R = 50) {
  volcar(); lugar.id = id; lugar.R = R; mask.fill(0);
  try {
    if (id === 'lumia') { if (S.mask) { const b = atob(S.mask); if (b.length === mask.length) for (let i = 0; i < b.length; i++) mask[i] = b.charCodeAt(i); } }
    else if (S.mapas[id]) { const b = atob(S.mapas[id]); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (b.charCodeAt((j >> 1) * 8 + (i >> 4)) >> ((i >> 1) & 7) & 1) mask[j * N + i] = 255; }
  } catch { /* mapa ilegible: ese mundo empieza dormido */ }
  maskTex.needsUpdate = true; volcar();
}
/* Lo que se ha hecho en cada mundo. */
export const estado = id => (S.mundos[id] ||= { hecho: {}, ecos: [], visto: {} });

/* ---------- Material que recupera su color donde el mundo despierta ---------- */
export function wakeable(mat, vertexExtra = '') {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform sampler2D uMask;uniform float uAll,uTime,uBeat;varying vec2 vWk;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertexExtra)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wkp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wkp=instanceMatrix*wkp;
        #endif
        vWk=(modelMatrix*wkp).xz/${SIZE}.+.5;`);
    s.fragmentShader = 'uniform sampler2D uMask;uniform float uAll;varying vec2 vWk;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wk=max(texture2D(uMask,vWk).r,uAll);
        float wl=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        diffuseColor.rgb=mix(vec3(wl)*vec3(.5,.5,.66)+vec3(.03,.03,.06),diffuseColor.rgb,wk);
        diffuseColor.rgb+=vec3(.9,.35,.7)*smoothstep(.08,.4,wk)*smoothstep(.8,.4,wk)*.35*(1.-uAll);`);
  };
  mat.customProgramCacheKey = () => 'wake' + vertexExtra;
  return mat;
}

/* ---------- Constructor de geometría facetada con color por vértice ---------- */
const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
export class Builder {
  constructor() { this.g = []; }
  add(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const sc = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(...sc)));
    col.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 1 + ((((i / 3) | 0) * 7919) % 13 - 6) * .008; c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.g.push(g); return this;
  }
  geo() { return mergeGeometries(this.g); }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
export const G = {
  box: (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl: (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n),
  ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d), sph: (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b),
  cone: (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), tor: (r, t, a = 6, b = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), oct: r => new THREE.OctahedronGeometry(r),
};
export const solid = wakeable(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
export const always = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const mats = new Map();
export const lam = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };
export const glowMat = c => { const k = 'g' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c })); return mats.get(k); };
let haloTex;
export function halo(color, size = 2, opacity = .7) {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); haloTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}
export function mesh(geo, mat, p = [0, 0, 0], parent, s) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (s) Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); m.castShadow = true; parent?.add(m); return m; }
