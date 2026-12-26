import { S, cfg } from './core.js';
/* Toda la música y los efectos se sintetizan aquí: no hay grabaciones. */
export const NOTES = [261.63, 293.66, 329.63, 392, 440];
export const STEP = .3;
const CH = [[130.81, 196, 329.63], [110, 164.81, 261.63], [87.31, 174.61, 261.63], [98, 196, 293.66]];
let ctx, master, mus, sfx, rev, next = 0, n = 0;
export const audio = { mode: 'menu', grid: null, onStep: null };
export const now = () => ctx && ctx.state === 'running' ? ctx.currentTime : performance.now() / 1000;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    mus = ctx.createGain(); sfx = ctx.createGain(); mus.connect(master); sfx.connect(master); volumes();
    rev = ctx.createConvolver(); const L = ctx.sampleRate * 1.8 | 0, b = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3; }
    rev.buffer = b; const w = ctx.createGain(); w.gain.value = .22; rev.connect(w); w.connect(master);
    ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function volumes() { if (mus) { mus.gain.value = cfg.musica * .8; sfx.gain.value = cfg.efectos * .9; } }
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

function osc(type, f, t, dur, v, out, att = .005, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); if (out !== rev) g.connect(rev); o.start(t); o.stop(t + dur + .05);
}
export function play(inst, f, t, v = .2, bus) {
  if (!ctx || ctx.state !== 'running') return; const out = bus || mus; t = Math.max(t, ctx.currentTime);
  if (inst === 'campana') { osc('sine', f * 2, t, 1.1, v, out); osc('sine', f * 5.4, t, .3, v * .25, out); }
  else if (inst === 'flauta') { osc('triangle', f * 2, t, .5, v * 1.1, out, .05); osc('sine', f * 4, t, .4, v * .15, out, .06); }
  else if (inst === 'cuerda') { osc('sawtooth', f, t, .35, v * .4, out); osc('triangle', f, t, .7, v * .8, out); }
  else if (inst === 'bombo') osc('sine', 130, t, .22, v * 1.6, out, .003, 45);
  else if (inst === 'clic') osc('square', 2100, t, .03, v * .18, out, .001);
}
export const fx = {
  nota: (i = 0, inst = 'campana', v = .15) => play(inst, NOTES[((i % 5) + 5) % 5], now(), v, sfx),
  salto: () => ctx?.state === 'running' && osc('sine', 260, ctx.currentTime, .16, .12, sfx, .005, 520),
  boing: i => ctx?.state === 'running' && (osc('sine', NOTES[i % 5], ctx.currentTime, .35, .25, sfx, .005, NOTES[i % 5] * 2.4)),
  ui: () => play('cuerda', 659, now(), .1, sfx),
  mal: () => ctx?.state === 'running' && osc('triangle', 220, ctx.currentTime, .35, .2, sfx, .01, 110),
  voz: () => [0, 2, 4].forEach((k, i) => play('flauta', NOTES[k], now() + i * .07, .14, sfx)),
  eco: () => [0, 2, 3, 4].forEach((k, i) => play('campana', NOTES[k], now() + i * .09, .18, sfx)),
  triunfo: () => [0, 2, 4, 2, 4, 4].forEach((k, i) => { play('campana', NOTES[k] * (i === 5 ? 2 : 1), now() + i * .13, .22, sfx); play('cuerda', NOTES[k] / 2, now() + i * .13, .2, sfx); }),
  habla: i => play('cuerda', NOTES[i % 5] * 1.5, now(), .05, sfx),
};
function melody(list, step, t, v) { for (const [c, r, inst] of list) if (c === step) play(inst, NOTES[r], t, v); }
/* La música se arma con lo que la persona ha hecho en el mundo. */
export function tickAudio() {
  const t0 = now(); if (Math.abs(next - t0) > 1) next = t0 + .05;
  while (next < t0 + .14) {
    const st = n % 8, bar = (n / 8 | 0) % 4, t = next;
    if (audio.mode === 'jardin') { if (audio.grid) melody(audio.grid(), st, t, .22); }
    else {
      if (st === 0) CH[bar].forEach((f, i) => ctx?.state === 'running' && osc(i ? 'sine' : 'triangle', f, t, STEP * 8.4, .07, mus, .7));
      if (audio.mode === 'mundo' || audio.mode === 'menu') {
        if (S.done.casa && (st === 0 || st === 3 || st === 6)) play('cuerda', CH[bar][0], t, .22);
        if (S.compa?.corazon === 'tambor') { if (st % 4 === 0) play('bombo', 0, t, .2); play('clic', 0, t, st % 2 ? .25 : .12); }
        if (S.done.jardin) { if (bar !== 3) melody(S.melody, st, t, .13); }
        else if (n % 16 === 5) play('campana', NOTES[(n / 16 | 0) * 3 % 5], t, .06);
      }
    }
    audio.onStep?.(st, t); next += STEP; n++;
  }
}
