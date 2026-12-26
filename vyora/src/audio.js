import { S, cfg } from './core.js';
import { compas, PASO, STEP, NOTES } from './musica.js';
/* Toda la música y los efectos se sintetizan aquí: no hay grabaciones. La partitura está en musica.js. */
export { NOTES, STEP };
let ctx, master, mus, sfx, rev, eco, ruido, next = 0, n = 0, viejo = '', bajo = 1, fuera = false;
/** mode: menu, mundo, cuarto, jardin, silencio, copa, taller, ruta. zona: lugar de Lumia. fuerza: 0 a 1, cuánto crece el tema. */
export const audio = { capas: {}, nota: 0, paso: 0, mode: 'menu', zona: 'campo', fuerza: 0, grid: null, onStep: null };
const vivo = () => ctx && (ctx.state === 'running' || fuera);
export const now = () => ctx && ctx.state === 'running' ? ctx.currentTime : performance.now() / 1000;

function montar(c) {
  ctx = c; master = ctx.createDynamicsCompressor(); master.threshold.value = -16; master.ratio.value = 5; master.attack.value = .004; master.release.value = .2;
  const fin = ctx.createGain(); fin.gain.value = .82; master.connect(fin); fin.connect(ctx.destination);
  mus = ctx.createGain(); sfx = ctx.createGain(); mus.connect(master); sfx.connect(master); volumes();
  // Reverberación con cola que se oscurece, como un valle abierto
  rev = ctx.createConvolver(); const L = ctx.sampleRate * 2.4 | 0, b = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c2 = 0; c2 < 2; c2++) { const d = b.getChannelData(c2); let y = 0; for (let i = 0; i < L; i++) { const u = i / L, k = .75 - u * .62; y += ((Math.random() * 2 - 1) - y) * k; d[i] = y * (1 - u) ** 3.2; } }
  rev.buffer = b; const w = ctx.createGain(); w.gain.value = .3; rev.connect(w); w.connect(mus);
  // Eco al compás para las melodías
  eco = ctx.createDelay(1); eco.delayTime.value = STEP * 1.5; const f = ctx.createGain(), l = ctx.createBiquadFilter(), v = ctx.createGain(); f.gain.value = .34; l.type = 'lowpass'; l.frequency.value = 2400; v.gain.value = .32; eco.connect(l); l.connect(f); f.connect(eco); l.connect(v); v.connect(mus); v.connect(rev);
  const R = ctx.createBuffer(1, ctx.sampleRate / 2 | 0, ctx.sampleRate), d = R.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido = R;
}
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try { montar(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); ctx.resume().catch(() => {}); } catch { ctx = null; }
}
export function volumes() { if (mus) { mus.gain.value = cfg.musica * .95 * bajo; sfx.gain.value = cfg.efectos * .9; } }
/** Baja la música mientras hay que escuchar otra cosa. */
export function atenuar(v = 1) { bajo = v; if (mus) mus.gain.setTargetAtTime(cfg.musica * .95 * v, ctx.currentTime, .15); }
document.addEventListener('visibilitychange', () => { if (ctx && !fuera) document.hidden ? ctx.suspend() : ctx.resume(); });

/* ---------- Instrumentos ---------- */
function osc(type, f, t, dur, v, out, att = .005, f2, det = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); return o;
}
/** Canal corto con paneo, filtro y envíos; se suelta solo cuando termina la nota. */
function canal(out, pan = 0, reverb = .5, delay = 0, corte = 0) {
  const g = ctx.createGain(); let u = g;
  if (corte) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = corte; l.Q.value = .6; u.connect(l); u = l; }
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; u.connect(p); u = p; }
  u.connect(out); if (reverb) { const s = ctx.createGain(); s.gain.value = reverb; u.connect(s); s.connect(rev); } if (delay) { const s = ctx.createGain(); s.gain.value = delay; u.connect(s); s.connect(eco); } return g;
}
function soplo(t, dur, v, tipo, f, out, q = .8, att = .002) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .3); s.stop(t + dur + .03);
}
const voces = {
  campana: (f, t, v, o, p) => { const c = canal(o, p, .6, .5); osc('sine', f * 2, t, 1.3, v, c); osc('sine', f * 5.4, t, .32, v * .22, c); osc('sine', f * 2, t, 1.1, v * .3, c, .01, 0, 7); },
  flauta: (f, t, v, o, p, d = .5) => { const c = canal(o, p, .6, .35, 3200), a = osc('triangle', f * 2, t, d, v, c, .06), l = ctx.createOscillator(), m = ctx.createGain(); l.frequency.value = 5.2; m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(f * .014, t + d * .6); l.connect(m); m.connect(a.frequency); l.start(t); l.stop(t + d + .05); osc('sine', f * 4, t, d * .8, v * .15, c, .07); soplo(t, .09, v * .12, 'bandpass', f * 4, c, 2, .02); },
  cuerda: (f, t, v, o, p) => { const c = canal(o, p, .45, .25, 2600); osc('sawtooth', f, t, .38, v * .45, c); osc('triangle', f, t, .8, v * .8, c); osc('sawtooth', f, t, .3, v * .2, c, .004, 0, 9); },
  marimba: (f, t, v, o, p) => { const c = canal(o, p, .35, .15); osc('sine', f, t, .42, v * 1.2, c, .003); osc('sine', f * 4, t, .09, v * .4, c, .002); },
  bajo: (f, t, v, o, p, d = .5) => { const c = canal(o, 0, .06, 0, 700); osc('triangle', f, t, d, v * 1.3, c, .012); osc('sawtooth', f, t, d * .7, v * .35, c, .01); osc('sine', f, t, d, v * .7, c, .01); },
  colchon: (f, t, v, o, p, d = 2) => { const c = canal(o, p, .7, 0, 1100); for (const k of [-6, 6]) osc('sawtooth', f, t, d, v * .32, c, d * .28, 0, k); osc('triangle', f, t, d, v * .6, c, d * .22); },
  metal: (f, t, v, o, p, d = .6) => { const c = canal(o, p, .5, .25, 2100); for (const k of [-8, 8]) osc('sawtooth', f, t, d, v * .5, c, .03, 0, k); osc('square', f, t, d * .8, v * .12, c, .04); },
  bombo: (f, t, v, o) => { const c = canal(o, 0, .08); osc('sine', 135, t, .24, v * 1.7, c, .003, 44); osc('triangle', 900, t, .02, v * .2, c, .001); },
  caja: (f, t, v, o) => { const c = canal(o, .05, .3); soplo(t, .15, v, 'bandpass', 1900, c, .7); osc('triangle', 210, t, .09, v * .6, c, .002, 150); },
  semilla: (f, t, v, o, p = .3) => soplo(t, .055, v, 'highpass', 6200, canal(o, p, .1), .7, .008),
  tictac: (f, t, v, o, p = -.3) => { const c = canal(o, p, .25); osc('sine', f || 1500, t, .04, v, c, .001, (f || 1500) * .7); },
  palma: (f, t, v, o, p = .15) => { const c = canal(o, p, .5); for (const d of [0, .012, .026]) soplo(t + d, d === .026 ? .13 : .02, v, 'bandpass', 1300, c, 1.2, .001); },
};
voces.clic = voces.semilla;
export function play(inst, f, t, v = .2, bus, pan = 0, dur) { if (!vivo() || !voces[inst]) return; voces[inst](f, Math.max(t, ctx.currentTime), v, bus || mus, pan, dur); }
export const fx = {
  nota: (i = 0, inst = 'campana', v = .15) => play(inst, NOTES[((i % 5) + 5) % 5], now(), v, sfx),
  salto: () => vivo() && osc('sine', 260, ctx.currentTime, .16, .12, sfx, .005, 520),
  boing: i => vivo() && (osc('sine', NOTES[i % 5], ctx.currentTime, .35, .25, sfx, .005, NOTES[i % 5] * 2.4)),
  ui: () => { play('marimba', 659, now(), .1, sfx); play('marimba', 988, now() + .05, .07, sfx); },
  mal: () => { play('cuerda', 220, now(), .16, sfx); play('cuerda', 174.61, now() + .13, .18, sfx); },
  voz: () => [0, 2, 4].forEach((k, i) => play('flauta', NOTES[k], now() + i * .07, .14, sfx)),
  eco: () => [0, 2, 3, 4].forEach((k, i) => play('campana', NOTES[k], now() + i * .09, .18, sfx)),
  triunfo: () => [0, 2, 4, 2, 4, 4].forEach((k, i) => { play('campana', NOTES[k] * (i === 5 ? 2 : 1), now() + i * .13, .22, sfx); play('cuerda', NOTES[k] / 2, now() + i * .13, .2, sfx); }),
  habla: i => play('marimba', NOTES[i % 5] * 1.5, now(), .045, sfx),
  cuenta: fin => { play('marimba', fin ? 1046.5 : 523.25, now(), .3, sfx); play('tictac', fin ? 2100 : 1050, now(), .2, sfx); },
  /** Cada luz de la ruta suena un grado más arriba que la anterior. */
  luz: i => [0, 2].forEach((k, j) => play('campana', NOTES[(i + k) % 5] * 2 ** ((i + k) / 5 | 0), now() + j * .08, .2, sfx)),
  /** Fanfarria según la medalla: cuanto mejor, más larga y más llena. */
  fanfarria: m => {
    const t = now() + .05, C = 523.25, F = { oro: [[1, 0], [1, .15], [1, .3], [1.335, .45], [1.5, .75], [1.335, 1.05], [1.5, 1.2], [2, 1.35]], plata: [[1, 0], [1.26, .18], [1.5, .36], [2, .6]], bronce: [[1, 0], [1.122, .2], [1.5, .4]] }[m] || [[.75, 0], [1, .22]];
    F.forEach(([r, d], i) => { const u = i === F.length - 1; play('metal', C * r, t + d, .13, sfx, -.15, u ? 1.5 : .22); if (m) play('metal', C * r * .75, t + d, .08, sfx, .2, u ? 1.5 : .2); play('campana', C * r / 2, t + d, .1, sfx, .1); if (u && m) { [.5, .63, .75, 1].forEach((k, j) => play('colchon', C * k, t + d, .06, sfx, j * .25 - .4, 2)); play('bombo', 0, t + d, .3, sfx); play('palma', 0, t + d, .15, sfx); } else if (m === 'oro') play('caja', 0, t + d, .1, sfx); });
  },
};
/* La música se arma con lo que la persona ha hecho en el mundo. */
export function tickAudio() {
  const t0 = now(); if (audio.mode !== viejo) { viejo = audio.mode; n = viejo === 'cancion' ? 0 : Math.ceil(n / 8) * 8; next = Math.max(next, t0 + .06); }
  if (Math.abs(next - t0) > 1) next = t0 + .05;
  while (next < t0 + .16) paso(next);
}
function paso(t) {
  const m = audio.mode, st = n % 8, dur = PASO[m] || STEP;
  if (vivo()) for (const [inst, f, v, pan = 0, tarde = 0, d] of compas(m, n, { S, zona: audio.zona, fuerza: audio.fuerza, grid: audio.grid, capas: audio.capas, nota: audio.nota })) play(inst, f, t + tarde * dur, v * (.92 + Math.random() * .16), mus, pan, d);
  audio.onStep?.(st, t); next = t + dur; audio.paso = ++n;
}
/** Solo para pruebas: dibuja unos segundos de música sin altavoz y devuelve las muestras. */
export async function grabar(modo, segundos, ajustes = {}) {
  const antes = [ctx, master, mus, sfx, rev, eco, ruido, next, n], a = { ...audio }, c = new OfflineAudioContext(2, segundos * 44100, 44100);
  try { fuera = true; montar(c); Object.assign(audio, { mode: modo, onStep: null, ...ajustes }); n = 0; for (let t = .05; t < segundos - .5;) { paso(t); t = next; } const b = await c.startRendering(); return [b.getChannelData(0), b.getChannelData(1)]; }
  finally { [ctx, master, mus, sfx, rev, eco, ruido, next, n] = antes; Object.assign(audio, a); fuera = false; }
}
