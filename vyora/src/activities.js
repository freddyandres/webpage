import { THREE, S, G, Builder, always, glowMat, lam, halo, mesh, lerp, smooth, clamp, paint } from './core.js';
import { audio, NOTES, now, fx, play, STEP } from './audio.js';
import { Vocal, invento } from './avatar.js';
import { CAMPANA, coincide, probarInvento, PIEZAS } from './story.js';

const PITCH = ['#8f6bff', '#5cc8ff', '#4fe0b8', '#ffd36a', '#ff7fc0'];

/* ===== 1. El Jardín que Canta ===== */
export class Jardin {
  constructor(game) {
    this.g = game; this.inst = 'campana'; this.on = false; this.queue = []; this.col = -1; this.fl = new Map(); this.rings = []; this.demo = [];
    const B = new Builder(); B.add(G.box(18, .3, 11.6), '#34207a', [-42, 1.0, -4]);
    for (let c = 0; c < 8; c++) for (let r = 0; r < 5; r++) B.add(G.box(1.7, .3, 1.7), (c + r) % 2 ? '#7a4fae' : '#6a429c', [this.x(c), 1.2, this.z(r)]);
    for (let r = 0; r < 5; r++) B.add(G.ico(.35), PITCH[r], [-51.6, 1.5, this.z(r)]);
    B.add(G.box(.4, 5.4, .4), '#8f6bff', [-44.2, 3.6, -12]).add(G.box(.4, 5.4, .4), '#8f6bff', [-39.8, 3.6, -12]).add(G.box(5.6, .5, .6), '#ff9ad0', [-42, 6.3, -12]);
    game.scene.add(B.mesh(always)); for (const x of [-44.2, -39.8]) game.W.cols.push({ x, z: -12, r: .4, top: 9, bottom: -9 });
    this.bell = new THREE.Group(); this.bell.position.set(-42, 6, -12); this.bell.add(new Builder().add(G.cyl(.5, 1.35, 1.9, 12), '#ffd36a', [0, -1.2, 0]).add(G.tor(1.35, .16, 6, 18), '#ffb03a', [0, -2.15, 0], [1.57, 0, 0]).add(G.ico(.35), '#ff5fa8', [0, -2.4, 0]).mesh(always)); game.scene.add(this.bell);
    this.fly = halo('#ffe27a', 2.2, .9); this.fly.position.set(-49, 2.4, -4); game.scene.add(this.fly);
    this.bar = new THREE.Mesh(G.box(1.75, .06, 9.8), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .2, depthWrite: false })); this.bar.position.set(-49, 1.42, -4); game.scene.add(this.bar);
    this.ok = [...Array(8)].map((_, c) => { const m = mesh(G.oct(.3), new THREE.MeshBasicMaterial({ color: '#4b3d80' }), [this.x(c), 1.6, 1.9], game.scene); return m; });
    S.melody.forEach(f => this.sprout(f)); this.check(true);
  }
  x(c) { return -49 + c * 2; } z(r) { return -r * 2; }
  sprout([c, r, inst]) {
    const g = new THREE.Group(), B = new Builder(), k = PITCH[r]; B.add(G.cyl(.07, .1, .8, 5), '#4fd0b8', [0, .4, 0]);
    if (inst === 'campana') B.add(G.cone(.42, .7, 7), k, [0, 1.1, 0]).add(G.ico(.13), '#fff1f8', [0, .72, 0]);
    else if (inst === 'flauta') for (let i = 0; i < 6; i++) B.add(G.cap(.09, .42), k, [Math.cos(i * 1.05) * .28, 1.1, Math.sin(i * 1.05) * .28], [Math.sin(i * 1.05) * .6, 0, -Math.cos(i * 1.05) * .6]);
    else B.add(G.tor(.38, .09, 6, 14), k, [0, 1.15, 0]).add(G.tor(.2, .06, 6, 12), '#fff1f8', [0, 1.15, 0]);
    g.add(B.mesh(always)); g.position.set(this.x(c), 1.3, this.z(r)); g.pop = 0; g.scale.setScalar(.01); this.g.scene.add(g); this.fl.set(c + ',' + r, g);
  }
  toggle(c, r) {
    const i = S.melody.findIndex(f => f[0] === c && f[1] === r), k = c + ',' + r;
    if (i >= 0 && S.melody[i][2] === this.inst) { S.melody.splice(i, 1); this.g.scene.remove(this.fl.get(k)); this.fl.delete(k); fx.nota(r, 'cuerda', .08); }
    else { if (i >= 0) { S.melody.splice(i, 1); this.g.scene.remove(this.fl.get(k)); } const f = [c, r, this.inst]; S.melody.push(f); this.sprout(f); fx.nota(r, this.inst, .2); }
    this.check();
  }
  clear() { S.melody = []; this.fl.forEach(m => this.g.scene.remove(m)); this.fl.clear(); this.check(); }
  check(quiet) {
    const n = CAMPANA.map((_, i) => coincide(S.melody, i)), played = S.melody.length > 0;
    this.ok.forEach((m, i) => { m.visible = !S.done.jardin; m.material.color.set(n[i] && (played || CAMPANA[i] !== null) ? '#ffe27a' : '#4b3d80'); });
    if (!quiet && !S.done.jardin && n.every(Boolean)) { S.done.jardin = 1; this.win = 2.6; this.ok.forEach(m => { m.visible = false; }); }
  }
  pista() { // siembra bien la primera columna que no coincide
    const i = CAMPANA.findIndex((_, c) => !coincide(S.melody, c)), inst = this.inst; if (i < 0 || this.win) return; for (const f of S.melody.filter(x => x[0] === i && x[1] !== CAMPANA[i])) { this.inst = f[2]; this.toggle(f[0], f[1]); } this.inst = inst;
    if (CAMPANA[i] !== null && !coincide(S.melody, i)) this.toggle(i, CAMPANA[i]); this.g.ui.shopMsg(CAMPANA[i] === null ? 'Ahí la campana calla: quité la flor que sobraba.' : 'Planté una nota por ti. Los rombos encendidos ya están bien.');
  }
  hum() { // la campana tararea: sonido y altura visible de los anillos
    const t0 = now() + .5; this.demo = CAMPANA.map((r, i) => ({ r, i, t: t0 + i * STEP * 1.35 })); this.demo.forEach(d => { if (d.r !== null) play('campana', NOTES[d.r], d.t, .3); }); audio.grid = () => []; this.demoEnd = t0 + 8 * STEP * 1.35 + .3;
  }
  enter() {
    this.on = true; audio.mode = 'jardin'; audio.grid = () => S.melody; this.g.ui.garden(true, this);
    if (!S.done.jardin) this.hum();
  }
  exit() { this.on = false; this.demo = []; this.demoEnd = 0; this.clearRings(); audio.mode = 'mundo'; this.g.ui.garden(false); this.g.leaveActivity(); }
  clearRings() { this.rings.forEach(r => this.g.scene.remove(r)); this.rings = []; }
  tap(ray) { const p = new THREE.Vector3(); if (!ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.35), p)) return; const c = Math.round((p.x + 49) / 2), r = Math.round(-p.z / 2); if (c >= 0 && c < 8 && r >= 0 && r < 5) this.toggle(c, r); }
  step(s, t) { this.queue.push([s, t]); if (this.queue.length > 6) this.queue.shift(); }
  update(dt) {
    const t = now(); while (this.queue.length && this.queue[0][1] <= t) { const [s] = this.queue.shift(); if (!this.demo.length) { this.col = s; S.melody.forEach(f => { if (f[0] === s) { const m = this.fl.get(f[0] + ',' + f[1]); if (m) m.pop = 1; } }); } }
    while (this.demo.length && this.demo[0].t <= t) { const d = this.demo.shift(); this.col = d.i; if (d.r !== null) { const m = new THREE.Mesh(G.tor(.75, .14, 6, 20), glowMat(PITCH[d.r])); m.position.set(this.x(d.i), 2.2, this.z(d.r)); m.rotation.x = 1.57; m.life = 1.6; this.g.scene.add(m); this.rings.push(m); this.bell.rotation.z = .22; } }
    if (this.demoEnd && t > this.demoEnd) { this.demoEnd = 0; audio.grid = () => S.melody; }
    this.rings = this.rings.filter(m => { m.life -= dt; m.scale.setScalar(1 + (1.6 - m.life) * .35); if (m.life < 0) { this.g.scene.remove(m); return false; } return true; });
    this.fl.forEach(m => { m.pop = Math.max(0, m.pop - dt * 3.5); m.scale.setScalar(lerp(m.scale.x, 1 + m.pop * .45, Math.min(1, dt * 14))); });
    this.bell.rotation.z = lerp(this.bell.rotation.z, S.done.jardin ? Math.sin(t * 2.6) * .16 : 0, dt * 3);
    const cx = this.x(Math.max(0, this.col)); this.fly.position.x = lerp(this.fly.position.x, cx, Math.min(1, dt * 12)); this.fly.position.y = 2.5 + Math.sin(t * 5) * .2; this.bar.position.x = cx; this.bar.visible = this.on;
    if (this.win) { this.win -= dt; if (this.win <= 0) { this.win = 0; this.g.finishActivity('jardin'); } }
  }
  cam() { return { c: [-42, 1.2, -5.2], w: 21.5, h: 17, d: [0, 1, .62] }; }
}

/* ===== 2. La Habitación Imposible ===== */
const O = [600, 0, 600];
export class Cuarto {
  constructor(game) {
    this.g = game; const R = this.root = new THREE.Group(); R.position.set(...O); R.visible = false; game.scene.add(R); const B = new Builder();
    B.add(G.box(15, .4, 15), '#3b2a86', [0, -.2, 0]); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) B.add(G.box(2, .06, 2), '#ff9ad0', [-6 + i * 2, .01, -6 + j * 2]);
    B.add(G.box(15, 10, .3), '#6d56e0', [0, 5, -7.4]).add(G.box(.3, 10, 15), '#5a46c8', [-7.4, 5, 0]).add(G.box(.3, 10, 15), '#5a46c8', [7.4, 5, 0]);
    B.add(G.box(15, 4.4, 2.5), '#8f6bff', [0, 2.2, -6.1]).add(G.box(15, .2, 2.7), '#ffd36a', [0, 4.32, -6.1]);
    // escaleras que no llevan a ninguna parte, muebles en las paredes
    for (let i = 0; i < 9; i++) B.add(G.box(1.6, .25, .7), '#5cc8ff', [-7, 1 + i * .8, 4.6 - i * .95], [0, 0, 1.57]).add(G.box(1.6, .25, .7), '#ff7fc0', [7, 8.6 - i * .8, 4.6 - i * .95], [0, 0, 1.57]);
    B.add(G.box(.2, 2, 1.6), '#ffe9b0', [7.1, 3, 5]).add(G.cyl(.7, .7, .2, 10), '#ffe9b0', [6.6, 6.4, 2.4], [0, 0, 1.57]).add(G.cyl(.1, .1, 1, 6), '#ffe9b0', [7, 6.4, 2.4], [0, 0, 1.57]);
    B.add(G.tor(1.3, .2, 6, 20), '#ffd36a', [-4.5, 7, -7.2]).add(G.cyl(1.2, 1.2, .1, 20), '#0b0730', [-4.5, 7, -7.2], [1.57, 0, 0]); for (let i = 0; i < 4; i++) B.add(G.ico(.09), '#fff1f8', [-5.1 + i * .4, 6.6 + (i * 7 % 4) * .3, -7.08]);
    B.add(G.box(2.2, 3.2, .3), '#34207a', [0, 1.6, 7.3]).add(G.cyl(.12, .3, .8, 6), '#ffd36a', [4.6, .4, 1]); R.add(B.mesh(always)); mesh(G.box(1.7, 2.7, .3), glowMat('#ffd0e4'), [0, 1.4, 7.2], R);
    this.cols = [{ box: 1, x: 0, z: -6.1, hw: 7.5, hd: 1.25, top: 4.4, bottom: -9 }]; this.voc = [];
    const V = (id, b, v, p, n, o) => { const k = new Vocal(id, b, v, p, n, o); R.add(k.root); this.voc.push(k); return this[id] = k; };
    V('globo', new Builder().add(G.sph(.8, 12, 10), '#ff5fa8', [0, 1, 0], [0, 0, 0], [1, 1.15, 1]).add(G.cone(.18, .25, 6), '#ff5fa8', [0, .05, 0]).add(G.cyl(.02, .02, .7, 4), '#fff1f8', [0, -.3, 0]).mesh(always), 'flota', [-4.4, .2, 3.4], 'globo', { oy: 2.6 });
    V('losa', new Builder().add(G.box(3, .5, 3), '#8f94c4', [0, .25, 0]).add(G.box(2.4, .06, 2.4), '#c3c7ee', [0, .52, 0]).mesh(always), 'pesa', [0, 0, -3.2], 'losa', { stiff: 1, sink: 0, oy: 1.6, r: 2.7, gy: .5, lift: t => { const p = t % 10; return 4.15 * smooth(.6, 3.6, p) * (1 - smooth(6.6, 9.2, p)); } });
    V('pluma', new Builder().add(G.cyl(.7, .5, .18, 10), '#ffd36a', [0, .9, 0]).add(G.cap(.2, 1), '#fff1f8', [.1, 1.7, 0], [0, 0, -.35], [1, 1, .3]).add(G.cyl(.03, .03, 1.7, 4), '#ff9ad0', [.05, 1.6, 0], [0, 0, -.35]).mesh(always), 'susurra', [4.6, 0, 1], 'pluma', { sink: -.55, high: .8, oy: 3, gy: 1.5 });
    V('lampara', new Builder().add(G.cyl(.35, .5, .2, 8), '#34207a', [0, .1, 0]).add(G.cyl(.06, .06, 1.6, 6), '#ffd36a', [0, .9, 0]).add(G.cyl(.3, .65, .7, 8), '#5cc8ff', [0, 1.9, 0]).mesh(always), 'brilla', [-4.6, 0, -1.6], 'lámpara', { oy: 3, gy: 1.8, glow: 6 });
    V('puerta', new Builder().add(G.box(1.7, 2.8, .25), '#ff9ad0', [0, 1.4, 0]).add(G.box(1.2, .9, .3), '#ff5fa8', [0, .8, 0]).add(G.ico(.12), '#ffd36a', [.6, 1.3, .2]).mesh(always), 'duerme', [0, 4.42, -7], 'puerta', { stiff: 1, high: 0, sink: 0, oy: 3.3, gy: 1.4 });
    this.lids = [-1, 1].map(s => mesh(G.sph(.14, 12, 8), glowMat('#1a1030'), [s * .35, 2.1, .14], this.puerta.inner, [1, .15, .5]));
    this.bars = new Builder(); for (let i = 0; i < 6; i++) this.bars.add(G.cyl(.07, .07, 2.8, 6), '#ffd36a', [-1.25 + i * .5, 1.4, 0]); this.bars.add(G.box(2.8, .12, .14), '#ffd36a', [0, 2.7, 0]).add(G.box(2.8, .12, .14), '#ffd36a', [0, 1.3, 0]); this.bars = this.bars.mesh(always); this.bars.position.set(0, 4.4, -6); R.add(this.bars);
    this.lCol = { box: 1, x: 0, z: -3.2, hw: 1.5, hd: 1.5, top: .55, bottom: 0 }; this.bCol = { box: 1, x: 0, z: -6, hw: 7.5, hd: .15, top: 9, bottom: 4.3 }; this.cols.push(this.lCol, this.bCol);
    this.cols.forEach(c => { c.x += O[0]; c.z += O[2]; });
    this.fence = new Builder(); for (let i = 0; i < 14; i++) if (Math.abs(-6.5 + i) > 1.4) this.fence.add(G.cyl(.05, .05, 1.1, 5), '#ffd36a', [-6.5 + i, 4.95, -6]); R.add(this.fence.mesh(always));
  }
  reset() { for (const v of this.voc) v.setVoice(v.home); }
  enter() { this.root.visible = true; this.reset(); this.outside = S.pocket; S.pocket = null; this.g.teleport(O[0], .1, O[2] + 1.6, Math.PI); audio.mode = 'cuarto'; }
  exit() { this.root.visible = false; S.pocket = this.outside; audio.mode = 'mundo'; this.g.teleport(30, 1.7, -31.5, 0); }
  get open() { return this.pluma.voice === 'pesa'; }
  inter(P) {
    const x = P.x - O[0], z = P.z - O[2];
    if (z > 5.4 && Math.abs(x) < 1.6 && P.y < 1) return { label: 'Volver a Lumia', act: () => this.g.leaveRoom() };
    if (P.y > 3.8 && z < -4.4 && Math.abs(x) < 2) { if (!this.open) return { label: 'La reja estorba', act: () => { fx.mal(); this.g.ui.toast('Los barrotes cuelgan de una balanza. ¿Qué habrá en el otro plato?'); } }; if (this.puerta.voice === 'brilla') return { label: 'Cruzar la puerta', act: () => this.g.finishActivity('casa') }; return this.puerta; }
    let best = null, bd = 9; for (const v of this.voc) { if (v === this.puerta) continue; const p = v.root.position, d = Math.hypot(p.x - x, p.z - z), top = v === this.losa ? P.y < this.lCol.top + 1 : P.y < 3; if (d < v.r && d < bd && top) { bd = d; best = v; } } return best;
  }
  update(dt) {
    if (!this.root.visible) return; for (const v of this.voc) v.update(dt);
    this.lCol.top = .55 + this.losa.y; this.lCol.bottom = this.losa.y; const o = this.open; this.bars.position.y = lerp(this.bars.position.y, o ? 1.4 : 4.4, dt * 3); this.bCol.off = o;
    const w = this.puerta.voice !== 'duerme'; this.lids.forEach(e => { e.scale.y = lerp(e.scale.y, w ? 1.4 : .15, dt * 5); }); this.puerta.inner.rotation.y = lerp(this.puerta.inner.rotation.y, this.puerta.voice === 'brilla' && o ? -.5 : 0, dt * 3);
  }
}

/* ===== 3. El Taller de Ovo ===== */
export class Taller { 
  constructor(game) { this.g = game; this.on = false; this.sel = S.compa ? { ...S.compa } : { cuerpo: 'esponja', paso: 'ruedas', corazon: 'luz' }; this.run = null; this.model = null; }
  build() { if (this.model) this.g.scene.remove(this.model); this.model = invento(this.sel); this.model.position.set(33.4, 2.1, 20); this.g.scene.add(this.model); }
  pick(k, v) { if (this.run) return; this.sel[k] = v; this.build(); fx.nota(Object.keys(PIEZAS[k]).indexOf(v) * 2, 'cuerda', .2); this.g.ui.shop(true, this); }
  enter() { this.on = true; this.build(); this.g.ui.shop(true, this); this.g.ui.shopMsg('Elige un cuerpo, una forma de moverse y un corazón. Luego suéltalo en la pista.'); }
  exit() { this.on = false; this.run = null; if (this.model) this.g.scene.remove(this.model); this.model = null; this.g.ui.shop(false); this.g.leaveActivity(); }
  pista() { // cambia una sola pieza hacia el invento más parecido que sí llega
    if (this.run) return; const T = Object.keys(PIEZAS); let m = null, d = 9; for (const cuerpo in PIEZAS.cuerpo) for (const paso in PIEZAS.paso) for (const corazon in PIEZAS.corazon) { const q = { cuerpo, paso, corazon }, n = T.filter(k => q[k] !== this.sel[k]).length; if (probarInvento(q).ok && n < d) { d = n; m = q; } }
    if (!d) return this.g.ui.shopMsg('Este invento ya puede cruzar. ¡Suéltalo!'); const falla = probarInvento(this.sel).texto, k = T.find(x => m[x] !== this.sel[x]); this.pick(k, m[k]); this.g.ui.shopMsg(`${falla} Prueba con esta pieza: ${PIEZAS[k][m[k]][0].toLowerCase()}.`);
  }
  go() { if (this.run) return; this.build(); this.run = { x: 33.4, t: 0, r: probarInvento(this.sel), end: 0 }; this.g.ui.shopBusy(true); this.g.ui.shopMsg('¡Allá va!'); fx.salto(); }
  y(x) {
    const { cuerpo: c, paso: p } = this.sel, u = clamp((x - 35.6) / 3.4), a = Math.sin(u * Math.PI); let y = 2.1;
    if (c === 'resorte') y += u > 0 && u < 1 ? a * 2.4 : Math.abs(Math.sin(x * 2.6)) * .28; else if (p === 'alas') y += u > 0 && u < 1 ? a * 1.1 : .25; else if (p === 'patas' && c === 'piedra') y -= Math.min(1, a * 1.5) * 1; else if (p === 'patas') y += a * 1.2; return y;
  }
  update(dt, t) {
    if (!this.model) return; const m = this.model, r = this.run; m.tick(t, r && !r.end ? 3 : .2);
    if (!r) { m.rotation.y = Math.sin(t) * .3; m.position.y = 2.1 + Math.abs(Math.sin(t * 2.6)) * .08; return; }
    m.rotation.y = 0; r.t += dt; const stop = [37.2, 41.8, 47.2, 50.1][r.r.etapa];
    if (!r.end) { const wind = r.x > 39.8 && r.x < 44; r.x += dt * (this.sel.cuerpo === 'piedra' ? 2.2 : 3.2) * (wind ? .6 : 1); m.position.set(r.x, this.y(r.x), 20 + (wind ? Math.sin(t * 20) * .06 : 0)); m.rotation.z = wind ? .15 : 0; if (r.x >= stop) { r.end = .001; r.r.ok ? fx.triunfo() : fx.mal(); this.g.ui.shopMsg(r.r.texto, r.r.ok); if (r.r.ok) this.success(); } return; }
    r.end += dt; const e = r.end;
    if (r.r.ok) { m.position.y = 2.1 + Math.abs(Math.sin(e * 8)) * .5; m.rotation.y = e * 4; }
    else if (r.r.etapa === 0) { m.position.y = Math.max(1.1, this.y(r.x) - e * e * 9); m.rotation.z = -e * 2; }
    else if (r.r.etapa === 1) { m.position.set(41.8 + e * 1.5, 2.3 + e * 2.4, 20 + e * 5); m.rotation.set(e * 4, e * 3, 0); }
    else m.position.x = 47.2 + Math.sin(e * 25) * .05;
    if (e > 2.4) { this.run = null; this.g.ui.shopBusy(false); if (r.r.ok && !S.done.taller) { S.done.taller = 1; this.g.finishActivity('taller'); } else this.build(); }
  }
  success() { const s = this.sel, k = [s.cuerpo, s.paso, s.corazon].join('-'); S.compa = { ...s }; if (!S.inventos.includes(k)) S.inventos.push(k); this.g.newCompa(); this.g.ui.shop(true, this); if (S.inventos.length >= 3) this.g.badge('inventor'); this.g.persist(); paint(42, 20, 14); }
  cam() { return { c: [42.6, 2.6, 20], w: 23, h: 9, d: [0, .42, 1] }; }
}
