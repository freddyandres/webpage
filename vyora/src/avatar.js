import { THREE, G, Builder, lam, glowMat, halo, mesh, always, wakeable, lerp } from './core.js';
import { VOCES } from './story.js';

export const OPC = {
  piel: ['#f6cfb2', '#e2a77e', '#c98a63', '#9a6243', '#6d4230', '#8f7bff', '#62cfe0'],
  peloColor: ['#2a1740', '#5b3322', '#d89a4a', '#ff5fa8', '#5cc8ff', '#8f6bff', '#f2eafc'],
  color: ['#ff5fa8', '#ffb3d6', '#5cc8ff', '#2f6bff', '#8f6bff', '#34207a', '#191430', '#ffd36a', '#f7f1ff'],
  pelo: { rizos: 'Rizos', corto: 'Corto', largo: 'Largo', monos: 'Moños', cresta: 'Cresta', trenza: 'Trenza', nada: 'Sin pelo' },
  cara: { feliz: 'Feliz', serena: 'Serena', picara: 'Pícara', asombrada: 'Asombrada' },
  ropa: { chaqueta: 'Chaqueta', tunica: 'Túnica', overol: 'Overol', capa: 'Capa' },
  acc: { ninguno: 'Ninguno', audifonos: 'Audífonos', gafas: 'Gafas', bufanda: 'Bufanda', antenas: 'Antenas', corona: 'Corona lunar', laurel: 'Laurel de la Copa' },
  gesto: { saludo: 'Saludo', giro: 'Giro', baile: 'Baile', festejo: 'Festejo' },
};

export class Avatar {
  constructor(look) { this.root = new THREE.Group(); this.phase = 0; this.t = 0; this.emote = null; this.set(look); }
  set(l) {
    this.look = { ...l }; this.root.clear();
    const b = this.body = new THREE.Group(); this.root.add(b);
    const piel = lam(l.piel), r1 = lam(l.ropaColor), r2 = lam(l.ropaColor2), pelo = lam(l.peloColor), zap = lam(l.zapatos), ink = lam('#1a1030');
    // torso
    const tun = l.ropa === 'tunica';
    mesh(G.cyl(.2, tun ? .42 : .29, tun ? .74 : .56, 16), r1, [0, tun ? .74 : .82, 0], b);
    if (!tun) mesh(G.cyl(.27, .25, .16, 16), r2, [0, .52, 0], b);
    if (l.ropa === 'chaqueta') { mesh(G.box(.13, .5, .05), lam('#fff1f8'), [0, .82, .25], b); mesh(G.tor(.2, .06, 8, 18), r2, [0, 1.09, 0], b).rotation.x = Math.PI / 2; }
    if (l.ropa === 'overol') { mesh(G.box(.3, .3, .06), r2, [0, .84, .245], b); for (const s of [-1, 1]) mesh(G.box(.06, .4, .5), r2, [s * .13, .92, 0], b); }
    if (tun) { mesh(G.tor(.3, .045, 8, 20), r2, [0, .72, 0], b).rotation.x = Math.PI / 2; }
    if (l.ropa === 'capa') { this.cape = mesh(G.box(.62, .85, .05), r2, [0, .72, -.3], b); this.cape.rotation.x = .16; mesh(G.oct(.07), glowMat('#ffe27a'), [0, 1.04, .24], b); } else this.cape = null;
    // brazos y piernas
    this.arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .3, 1.02, 0); b.add(g); mesh(G.cap(.085, .3), r1, [s * .03, -.17, 0], g); mesh(G.sph(.1, 10, 8), piel, [s * .04, -.4, 0], g); return g; });
    this.legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .14, .5, 0); b.add(g); mesh(G.cap(.1, .24), r2, [0, -.18, 0], g); mesh(G.sph(.15, 12, 8), zap, [0, -.4, .05], g, [.95, .7, 1.4]); return g; });
    // cabeza
    const h = this.head = new THREE.Group(); h.position.y = 1.44; b.add(h);
    mesh(G.sph(.42, 24, 18), piel, [0, 0, 0], h, [1, .93, .95]);
    for (const s of [-1, 1]) {
      mesh(G.sph(.075, 10, 8), piel, [s * .42, -.04, 0], h);
      const big = l.cara === 'asombrada' ? 1.25 : 1, slim = l.cara === 'serena' ? .35 : l.cara === 'picara' && s > 0 ? .28 : 1;
      mesh(G.sph(.072, 12, 10), ink, [s * .16, .02, .365], h, [big, 1.35 * slim * big, .5]);
      if (slim === 1) mesh(G.sph(.024, 8, 6), glowMat('#ffffff'), [s * .16 + .025, .06, .405], h);
      mesh(G.sph(.06, 8, 6), lam('#ff7fa8'), [s * .27, -.11, .3], h, [1, .6, .4]);
      if (l.cara === 'picara') { const c = mesh(G.box(.13, .03, .03), pelo, [s * .16, .17, .38], h); c.rotation.z = s * .3; }
    }
    if (l.cara === 'asombrada') mesh(G.sph(.055, 10, 8), ink, [0, -.17, .365], h, [1, 1.2, .5]);
    else { const m = mesh(G.tor(l.cara === 'serena' ? .06 : .085, .017, 6, 14, Math.PI), ink, [0, -.12, .378], h); m.rotation.z = Math.PI + (l.cara === 'picara' ? .3 : 0); }
    this.hair(l.pelo, pelo, h); this.accessory(l.acc, r1, r2, h, b);
    this.root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  }
  hair(k, m, h) {
    if (k === 'nada') return;
    const cap = new THREE.SphereGeometry(.455, 22, 12, 0, Math.PI * 2, 0, Math.PI * .47), c = mesh(cap, m, [0, .035, -.045], h); c.rotation.x = -.3;
    if (k === 'corto') { for (let i = 0; i < 5; i++) mesh(G.cone(.1, .24, 6), m, [-.22 + i * .11, .37, .2], h).rotation.set(1.1, 0, -.35 + i * .15); }
    if (k === 'largo') { mesh(G.cap(.33, .5), m, [0, -.24, -.2], h, [1.15, 1, .6]); for (const s of [-1, 1]) mesh(G.cap(.075, .42), m, [s * .4, -.16, .1], h); }
    if (k === 'monos') for (const s of [-1, 1]) { mesh(G.sph(.21), m, [s * .32, .4, -.06], h); mesh(G.tor(.1, .035), lam('#ffd36a'), [s * .25, .3, -.05], h).rotation.set(1.2, s * .6, 0); }
    if (k === 'cresta') for (let i = 0; i < 6; i++) mesh(G.cone(.12, .38, 7), m, [0, .5 - Math.abs(i - 1.5) * .07, .26 - i * .14], h).rotation.x = .5 - i * .32;
    if (k === 'trenza') { for (let i = 0; i < 6; i++) mesh(G.sph(.13 - i * .012, 10, 8), m, [.26 + Math.sin(i) * .03, -.12 - i * .15, -.28], h); mesh(G.tor(.07, .03), lam('#ff5fa8'), [.26, -.97, -.28], h).rotation.x = 1.5; }
    if (k === 'rizos') for (let i = 0; i < 20; i++) { const a = i * 2.4, y = .1 + (i / 20) * .36, r = Math.sqrt(Math.max(.02, .235 - y * y * .8)); mesh(G.ico(.15), m, [Math.cos(a) * r, y, Math.sin(a) * r - .1], h); }
  }
  accessory(k, r1, r2, h, b) {
    if (k === 'audifonos') { mesh(G.tor(.47, .035, 8, 22, Math.PI), lam('#191430'), [0, .02, 0], h); for (const s of [-1, 1]) { mesh(G.cyl(.14, .14, .1, 16), r1, [s * .46, -.02, 0], h).rotation.z = 1.57; mesh(G.cyl(.08, .08, .12, 14), glowMat('#7fdcff'), [s * .47, -.02, 0], h).rotation.z = 1.57; } }
    if (k === 'gafas') { for (const s of [-1, 1]) mesh(G.tor(.115, .022, 8, 20), lam('#ffd36a'), [s * .16, .02, .41], h); mesh(G.box(.1, .025, .02), lam('#ffd36a'), [0, .03, .42], h); }
    if (k === 'bufanda') { mesh(G.tor(.24, .095, 8, 18), r2, [0, 1.12, 0], b).rotation.x = 1.57; mesh(G.box(.15, .5, .07), r2, [.15, .88, .3], b).rotation.z = .12; }
    if (k === 'antenas') for (const s of [-1, 1]) { mesh(G.cyl(.018, .018, .36, 6), lam('#191430'), [s * .18, .55, 0], h).rotation.z = -s * .3; mesh(G.sph(.07), glowMat('#ff7fc0'), [s * .24, .74, 0], h); }
    if (k === 'laurel') { for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, a = .35 + (i >> 1) * .36; const f = mesh(G.oct(.11), lam(i % 4 < 2 ? '#ffd36a' : '#ffe9a0'), [s * Math.sin(a) * .47, .24 + (i >> 1) * .012, Math.cos(a) * .47], h, [.5, 1.5, .8]); f.rotation.set(.5, s * a, s * .7); } mesh(G.sph(.06), glowMat('#ff5fa8'), [0, .26, .47], h); }
    if (k === 'corona') { mesh(G.tor(.33, .035, 8, 24), lam('#ffe9b0'), [0, .36, -.02], h).rotation.x = 1.5; const m = mesh(G.tor(.16, .045, 8, 18, 4.2), glowMat('#fff0c0'), [0, .64, 0], h); m.rotation.z = -.5; const g = halo('#ffe27a', 1.1, .5); g.position.y = .64; h.add(g); }
  }
  gesture(k) { this.emote = k; this.t = 0; }
  update(dt, { speed = 0, air = false, vy = 0, beat = 0, sleepy = false } = {}) {
    this.phase += dt * (3 + speed * 1.75); this.t += dt;
    const w = Math.min(1, speed / 3.5), s = Math.sin(this.phase), [L, R] = this.arms, [l, r] = this.legs, b = this.body, k = Math.min(1, dt * 14);
    let aL = s * .85 * w, aR = -aL, zL = -.12, zR = .12, by = Math.abs(Math.cos(this.phase)) * .07 * w + Math.sin(this.phase * .8) * .012 * (1 - w), ry = 0, rz = 0;
    l.rotation.x = -s * .95 * w; r.rotation.x = s * .95 * w;
    if (air) { l.rotation.x = -.5; r.rotation.x = .35; zL = -1 - (vy < 0 ? .6 : 0); zR = -zL; }
    if (this.emote) {
      const t = this.t;
      if (this.emote === 'saludo') { zR = 2.5 + Math.sin(t * 12) * .35; rz = Math.sin(t * 6) * .04; }
      if (this.emote === 'giro') { ry = Math.min(1, t / 1.1) * Math.PI * 4; zL = -1.5; zR = 1.5; by += Math.sin(Math.min(1, t / 1.1) * Math.PI) * .5; }
      if (this.emote === 'baile') { rz = Math.sin(t * 7) * .16; by += Math.abs(Math.sin(t * 7)) * .14; zL = -1.4 - Math.sin(t * 7) * .9; zR = 1.4 - Math.sin(t * 7) * .9; ry = Math.sin(t * 3.5) * .5; }
      if (this.emote === 'festejo') { by += Math.abs(Math.sin(t * 8)) * .4; zL = -2.6; zR = 2.6; }
      if (t > (this.emote === 'baile' ? 4 : 2) || (speed > .5 && t > .2)) this.emote = null;
    }
    L.rotation.x = lerp(L.rotation.x, aL, k); R.rotation.x = lerp(R.rotation.x, aR, k); L.rotation.z = lerp(L.rotation.z, zL, k); R.rotation.z = lerp(R.rotation.z, zR, k);
    b.position.y = by; b.rotation.y = ry; b.rotation.z = rz; b.rotation.x = w * .08; this.head.rotation.x = sleepy ? .3 + Math.sin(this.t * 1.5) * .1 : -w * .05;
    if (this.cape) this.cape.rotation.x = .16 + w * .55 + s * .06 * w;
  }
}

/* ---------- Personajes ---------- */
export const eyes = (g, y, z, d = .15, r = .06, c = '#1a1030') => [-1, 1].map(s => mesh(G.sph(r, 10, 8), glowMat(c), [s * d, y, z], g, [1, 1.4, .5]));
export const NPC = {
  Nim() { // papel doblado con sombrero-mapa
    const g = new THREE.Group(), B = new Builder();
    B.add(G.cone(.5, 1.15, 5), '#fff1f8', [0, .72, 0]).add(G.cone(.56, .5, 5), '#ff8fc4', [0, .45, 0]).add(G.oct(.42), '#ffffff', [0, 1.5, 0], [0, .78, 0], [1, .85, .9]);
    B.add(G.cone(.72, .5, 4), '#5cc8ff', [0, 1.95, 0], [0, .78, 0]).add(G.cone(.4, .5, 4), '#2f6bff', [.12, 2.2, 0], [0, .78, -.3]).add(G.box(.9, .05, .5), '#ffe9b0', [.05, .95, .5], [.5, 0, .1]).add(G.box(.7, .06, .05), '#ff5fa8', [.05, .97, .52], [.5, 0, .1]);
    g.add(B.mesh(always)); eyes(g, 1.5, .3, .13, .055); return g;
  },
  Tula() { // maceta por cabeza
    const g = new THREE.Group(), B = new Builder();
    B.add(G.cyl(.34, .62, 1.1, 9), '#8f6bff', [0, .6, 0]).add(G.cyl(.5, .52, .12, 9), '#5cc8ff', [0, .55, 0]).add(G.cyl(.52, .36, .66, 10), '#ff8f6b', [0, 1.5, 0]).add(G.cyl(.58, .58, .16, 10), '#ff7a5c', [0, 1.86, 0]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + i * .035; B.add(G.cone(.13, .75, 4), i % 2 ? '#3fd6b0' : '#2fb0a8', [Math.cos(a) * r, 2.2, Math.sin(a) * r], [Math.sin(a) * .6, 0, -Math.cos(a) * .6]); if (i % 3 === 0) B.add(G.ico(.13), '#ffd36a', [Math.cos(a) * r * 2.2, 2.55, Math.sin(a) * r * 2.2]); }
    for (const s of [-1, 1]) B.add(G.cap(.1, .45), '#8f6bff', [s * .5, .8, .1], [-.3, 0, s * .5]);
    g.add(B.mesh(always)); eyes(g, 1.52, .43, .16); return g;
  },
  Ovo() { // huevo de una rueda
    const g = new THREE.Group(), B = new Builder();
    B.add(G.sph(.62, 12, 10), '#ffd36a', [0, 1.35, 0], [0, 0, 0], [1, 1.25, 1]).add(G.tor(.6, .07, 6, 16), '#ff5fa8', [0, 1.15, 0], [1.57, 0, 0]).add(G.tor(.32, .12, 6, 14), '#34207a', [0, .36, 0], [0, 1.57, 0]).add(G.cyl(.08, .08, .4, 6), '#8f7bd8', [0, .5, 0]);
    B.add(G.cyl(.03, .03, .5, 5), '#34207a', [0, 2.3, 0]).add(G.ico(.12), '#5cc8ff', [0, 2.58, 0]); for (const s of [-1, 1]) B.add(G.tor(.17, .045, 6, 14), '#34207a', [s * .19, 1.6, .53]).add(G.cap(.07, .5), '#ffb03a', [s * .72, 1.15, .1], [0, 0, s * .7]);
    g.add(B.mesh(always)); eyes(g, 1.6, .56, .19, .075); return g;
  },
  Sereno() { // farero con cabeza de luna
    const g = new THREE.Group(), B = new Builder();
    B.add(G.cyl(.2, .55, 2.1, 7), '#34207a', [0, 1.05, 0]).add(G.cyl(.36, .44, .1, 7), '#ffd36a', [0, .95, 0]).add(G.tor(.5, .2, 7, 16, 4.1), '#fff0c0', [0, 2.62, 0], [0, 0, -.45]).add(G.cap(.08, .7), '#34207a', [.4, 1.45, .25], [-.6, 0, .5]);
    g.add(B.mesh(always)); const h = halo('#ffe27a', 2.6, .35); h.position.y = 2.6; g.add(h); eyes(g, 2.66, .22, .38, .05); return g;
  },
};
const lumMat = wakeable(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
export function lumino(i, color) {
  const g = new THREE.Group(), B = new Builder(), c = color || ['#ff7fc0', '#5cc8ff', '#a48bff', '#ffd36a'][i % 4], t = ['#8f6bff', '#ff5fa8', '#ffd36a', '#2f6bff'][i % 4];
  const f = [() => B.add(G.cyl(.18, .5, 1.1, 7), c, [0, .62, 0]), () => B.add(G.ico(.52, 1), c, [0, .62, 0]), () => B.add(G.box(.75, .95, .6), c, [0, .6, 0], [0, .1, 0])][i % 3]; f();
  B.add(G.cone(.2, .55, 5), t, [0, 1.35, 0], [0, 0, .2]).add(G.ico(.12), '#fff1f8', [-.06, 1.65, 0]); for (const s of [-1, 1]) B.add(G.box(.2, .14, .32), t, [s * .2, .07, .06]);
  const m = B.mesh(lumMat); g.add(m); g.eyes = eyes(g, .78, i % 3 === 1 ? .48 : i % 3 ? .3 : .35, .14, .055); g.arms = [-1, 1].map(s => { const a = new Builder().add(G.cap(.06, .3), t).mesh(lumMat); a.position.set(s * .48, .7, 0); g.add(a); return a; }); return g;
}
export function gigante() {
  const g = new THREE.Group(), B = new Builder(), m = '#7f86c9', d = '#6067ad';
  B.add(G.ico(2.6, 1), m, [0, 1.7, 0], [0, .3, 0], [1.25, .9, 1]).add(G.ico(1.5, 1), m, [2.6, 1.6, 1], [0, 1, 0]).add(G.ico(.8, 0), d, [1, .6, 2.4]).add(G.ico(.8, 0), d, [-1.6, .6, 2.2]).add(G.ico(1, 0), d, [-2.8, .8, -.6]);
  for (let i = 0; i < 8; i++) B.add(G.cone(.35, .9, 5), i % 2 ? '#ff8fc4' : '#5cc8ff', [-1.6 + i * .5, 3.7 + Math.sin(i) * .3, Math.cos(i * 2) * .9]);
  g.add(B.mesh(always)); g.lids = [-1, 1].map(s => mesh(G.sph(.2, 12, 8), glowMat('#1a1030'), [2.75 + s * .5, 1.85, 2.38], g, [1, .16, .5])); return g;
}

/* ---------- Inventos ---------- */
export function invento({ cuerpo, paso, corazon }) {
  const g = new THREE.Group(), B = new Builder();
  if (cuerpo === 'esponja') { B.add(G.box(.8, .62, .6), '#ffd36a', [0, .75, 0]); for (let i = 0; i < 9; i++) B.add(G.ico(.07, 0), '#e8a93a', [-.3 + (i % 3) * .3, .6 + (i / 3 | 0) * .16, .3]); }
  if (cuerpo === 'piedra') B.add(G.ico(.5, 0), '#8f94c4', [0, .78, 0], [.3, .4, 0], [1.1, .85, .9]).add(G.ico(.2, 0), '#a9aedd', [.3, 1.1, 0]);
  if (cuerpo === 'resorte') { for (let i = 0; i < 5; i++) B.add(G.tor(.32, .055, 6, 14), i % 2 ? '#ff5fa8' : '#ff9ad0', [0, .45 + i * .14, 0], [1.4, 0, 0]); B.add(G.sph(.34, 10, 7), '#ff9ad0', [0, 1.12, 0], [0, 0, 0], [1, .55, 1]); }
  g.parts = [];
  if (paso === 'ruedas') for (const [x, z] of [[-.3, .34], [.3, .34], [-.3, -.34], [.3, -.34]]) { const w = new Builder().add(G.cyl(.22, .22, .13, 9), '#34207a', [0, 0, 0], [1.57, 0, 0]).add(G.cyl(.1, .1, .15, 6), '#5cc8ff', [0, 0, 0], [1.57, 0, 0]).mesh(always); w.position.set(x, .22, z); g.add(w); g.parts.push(w); }
  if (paso === 'patas') for (const [x, z] of [[-.28, .22], [.28, .22], [-.28, -.22], [.28, -.22]]) { const w = new THREE.Group(); w.position.set(x, .5, z); mesh(G.cap(.07, .26), lam('#8f6bff'), [0, -.2, 0], w); mesh(G.sph(.12, 8, 6), lam('#ff5fa8'), [.04, -.4, 0], w, [1.2, .6, 1]); g.add(w); g.parts.push(w); }
  if (paso === 'alas') for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(0, .95, s * .28); w.add(new Builder().add(G.box(.42, .05, .7), '#7fdcff', [0, 0, s * .4]).add(G.box(.28, .05, .4), '#d8f5ff', [-.08, 0, s * .85]).mesh(always)); g.add(w); g.parts.push(w); }
  const h = { luz: ['#ffe27a', G.sph(.15)], tambor: ['#ff5fa8', G.cyl(.17, .17, .2, 12)], iman: ['#ff5c5c', G.tor(.14, .055, 8, 12, Math.PI)] }[corazon];
  g.heart = mesh(h[1], glowMat(h[0]), [.2, 1.4, 0], g); if (corazon === 'luz') { const l = halo('#ffe27a', 1.8, .6); l.position.copy(g.heart.position); g.add(l); }
  g.add(B.mesh(always)); for (const s of [-1, 1]) mesh(G.sph(.075, 10, 8), glowMat('#1a1030'), [.42, cuerpo === 'resorte' ? 1.12 : .85, s * .15], g, [.5, 1.3, 1]);
  g.kind = paso; g.tick = (t, sp) => { g.parts.forEach((p, i) => { if (paso === 'ruedas') p.rotation.z -= sp * .08; else if (paso === 'patas') p.rotation.z = Math.sin(t * 12 + (i % 3 ? 0 : Math.PI)) * .6 * Math.min(1, sp); else p.rotation.x = Math.sin(t * 16) * .5 * (i ? 1 : -1); }); g.heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 10.47)) * .2); };
  return g; // mira hacia +x
}

/* ---------- Objetos con voz ---------- */
export class Vocal {
  constructor(id, inner, voice, pos, name, opt = {}) {
    Object.assign(this, { id, home: voice, voice, name, r: opt.r || 2.4, high: opt.high ?? 1.8, y: 0, t: Math.random() * 9, opt });
    this.root = new THREE.Group(); this.root.position.set(...pos); this.inner = inner; this.root.add(inner);
    this.glow = halo('#ffe27a', opt.glow || 5, 0); this.glow.position.y = opt.gy || 1; inner.add(this.glow);
    this.orb = new THREE.Group(); this.orb.position.y = opt.oy || 2.6; this.root.add(this.orb); this.orbM = mesh(G.oct(.15), new THREE.MeshBasicMaterial(), [0, 0, 0], this.orb); this.orbM.castShadow = false; this.orbH = halo('#fff', 1.1, .6); this.orb.add(this.orbH); this.show();
  }
  show() { const v = VOCES[this.voice]; this.orb.visible = !!v; if (v) { this.orbM.material.color.set(v.c); this.orbH.material.color.set(v.c); } }
  setVoice(v) { this.voice = v; this.t = 0; this.show(); }
  update(dt) {
    this.t += dt; const v = this.voice, t = this.t, i = this.inner, k = Math.min(1, dt * 3);
    const wave = this.opt.lift ? this.opt.lift(t) : this.high * (1 + Math.sin(t * 1.3) * .12);
    const ty = v === 'flota' ? wave : v === 'pesa' ? (this.opt.sink ?? -.12) : 0;
    this.y = this.opt.lift && v === 'flota' ? ty : lerp(this.y, ty, k); i.position.y = this.y;
    i.rotation.z = lerp(i.rotation.z, this.opt.stiff ? 0 : v === 'duerme' ? .3 + Math.sin(t) * .05 : v === 'susurra' ? Math.sin(t * 22) * .035 : v === 'flota' ? Math.sin(t) * .08 : 0, k * 2);
    const sy = v === 'pesa' ? .82 : v === 'duerme' ? .93 + Math.sin(t * 1.4) * .04 : 1; i.scale.y = lerp(i.scale.y, this.opt.stiff ? 1 : sy, k);
    this.glow.material.opacity = lerp(this.glow.material.opacity, v === 'brilla' ? .8 : 0, k); this.orb.rotation.y += dt * 2; this.orb.position.y = (this.opt.oy || 2.6) + this.y + Math.sin(t * 2) * .1;
  }
}
