// Base de los mundos nuevos: terreno, cielo, portal, personajes, Ecos y puntos con los que se interactúa.
import { THREE, S, U, G, Builder, solid, wakeable, always, glowMat, halo, mesh, rng, lerp, smooth, damp, estado } from './core.js';
import { eyes } from './avatar.js';
import { fx } from './audio.js';
import { ECOS_DE } from './cuentos.js';
import { BAULES, modeloBaul, rotuloBaul, abrirBaul } from './baules.js';

export const cartel = (g, texto, color = '#fff1f8', w = 4.2) => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.font = '700 60px Unbounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = '#120c2b'; x.strokeText(texto, 256, 66, 490); x.fillStyle = color; x.fillText(texto, 256, 66, 490); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(w, w / 4, 1); g.add(s); return s; };

export class Sitio {
  constructor(game, id, { R = 50, cielo, niebla, luz, suelo, ini = [0, 40], semilla = 5 }) {
    Object.assign(this, { game, id, R, niebla, luz, suelo, ini, r: rng(semilla), g: new THREE.Group(), cols: [], npcs: {}, puntos: [], ecos: [], B: new Builder(), anim: [], cola: [] });
    this.m = estado(id); this.domo(cielo); game.raiz.add(this.g);
  }
  y() { return 1; }
  alto(x, z) { return this.y(x, z); }
  get P() { return this.game.pos(); }
  get hechos() { return ['a', 'b', 'c'].filter(k => this.m.hecho[k]).length; }
  domo([a, b, c, estrellas = 1]) {
    this.cielo = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, c: { value: new THREE.Color(c) }, e: { value: estrellas }, k: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 a,b,c;uniform float e,k,uTime;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
        void main(){vec3 n=normalize(d);float y=n.y;vec3 q=mix(a,b,smoothstep(-.05,.28,y));q=mix(q,c,smoothstep(.22,.85,y));vec3 g=floor(n*150.);q+=e*step(.9962,h(g))*smoothstep(.05,.4,y)*(.5+.5*sin(uTime*2.+h(g+3.)*40.));
        float t=atan(n.z,n.x);q+=k*mix(vec3(1.,.4,.7),vec3(.3,.8,1.),.5+.5*sin(t*3.+uTime*.3))*.7*smoothstep(.2,0.,abs(y-.45-sin(t*4.+uTime*.2)*.08));gl_FragColor=vec4(q,1.);
        #include <colorspace_fragment>
        }` })); this.cielo.frustumCulled = false; this.g.add(this.cielo);
  }
  caja(x, y, z, w, h, d, c, o = {}) { if (c) this.B.add(G.box(w, h, d), c, [x, y, z]); const k = { box: 1, x, z, hw: w / 2, hd: d / 2, top: y + h / 2, bottom: y - h / 2, ...o }; this.cols.push(k); return k; }
  tubo(x, z, r, top = 99, bottom = -99) { const k = { x, z, r, top, bottom }; this.cols.push(k); return k; }
  punto(x, z, r, label, act, y, dy = 1.4) { const p = { x, z, r, label: typeof label === 'function' ? label : () => label, act, y, dy }; this.puntos.push(p); return p; }
  npc(n, g, x, z, giro, charla) { g.position.set(x, this.y(x, z), z); g.rotation.y = giro; this.g.add(g); this.npcs[n] = g; this.tubo(x, z, .6); this.punto(x, z, 2.7, 'Hablar con ' + n, () => this.hablar(n, charla)); return g; }
  async hablar(n, f) { const g = this.npcs[n], P = this.P; this.game.mirar(g.position); g.rotation.y = Math.atan2(P.x - g.position.x, P.z - g.position.z); await this.escena(() => f((l, c) => this.game.ui.say(n, l, c))); }
  async escena(f) { const G2 = this.game; G2.busy = true; try { await f(); } finally { G2.busy = false; G2.persist(); } }
  eco(x, y, z) {
    const i = this.ecos.length, g = new THREE.Group(); g.position.set(x, y ?? this.y(x, z) + 1.2, z); mesh(G.oct(.32), glowMat('#fff1f8'), [0, 0, 0], g, [1, 1.5, 1]); mesh(G.tor(.55, .035, 5, 20), glowMat('#ff9ad0'), [0, 0, 0], g).rotation.x = 1.3; g.add(halo('#ff9ad5', 2.8, .7)); g.base = g.position.y; g.visible = !this.m.ecos.includes(i); this.g.add(g); this.ecos.push(g); return g;
  }
  portal(x, z) {
    const y = this.y(x, z), a = Math.atan2(-x, -z), gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = a; gr.add(new Builder().add(G.tor(2.6, .42, 7, 20), '#b9a6ff', [0, 3.1, 0]).add(G.cyl(3, 3.4, .4, 10), '#5a4fc0', [0, .1, 0]).mesh(always));
    const d = new THREE.Mesh(new THREE.CircleGeometry(2.35, 28), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uTime;void main(){float r=length(v)*2.,a=atan(v.y,v.x),w=sin(a*3.+r*12.-uTime*2.5)*.5+.5;gl_FragColor=vec4(mix(vec3(.25,.1,.55),vec3(1.,.55,.85),w*w),smoothstep(1.,.9,r)*.92);}' })); d.position.y = 3.1; gr.add(d); this.anim.push(() => { const c = this.game.cam.position; d.visible = Math.hypot(c.x - x, c.z - z) > 5.5; }); // no tapa la vista cuando la cámara pasa por delante
    this.g.add(gr);
    this.cols.push({ x, z, r: 3, top: y + .3, bottom: -99 }); this.punto(x, z, 3.4, 'Viajar a otro mundo', () => this.game.ui.panel('viajar')); if (BAULES[this.id]) this.baul(...(this.id === 'solara' ? [9, 29] : [-6, 32]));
  }
  baul(x, z) { const g = modeloBaul(), y = this.y(x, z); g.position.set(x, y, z); g.rotation.y = .5; this.g.add(g); this.tubo(x, z, .95, y + 1.1); this.punto(x, z, 2.6, () => rotuloBaul(this.id), () => abrirBaul(this.game, this.id)); this.anim.push((dt, t) => g.mover(this.id, t)); }
  /** Reparte adornos donde no estorban. mk(B, x, y, z, s, i) */
  bosque(n, r0, r1, mk, radio = .6) { for (let i = 0, k = 0; i < n && k < n * 12; k++) { const a = this.r() * 6.283, d = Math.sqrt(this.r() * (r1 * r1 - r0 * r0) + r0 * r0), x = Math.cos(a) * d, z = Math.sin(a) * d; if (this.puntos.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 2.2) || this.ecos.some(e => Math.hypot(e.position.x - x, e.position.z - z) < 3) || this.cols.some(c => c.box ? Math.abs(c.x - x) < c.hw + 2 && Math.abs(c.z - z) < c.hd + 2 : Math.hypot(c.x - x, c.z - z) < c.r + 2) || Math.hypot(this.ini[0] - x, this.ini[1] - z) < 6) continue; const s = .75 + this.r() * .7; mk(this.B, x, this.y(x, z), z, s, i++); if (radio) this.tubo(x, z, radio * s); } }
  /** Terreno y todo lo que se fue juntando en el constructor. */
  cerrar() {
    const L = this.R * 2 + 16, tg = new THREE.PlaneGeometry(L, L, 88, 88).rotateX(-Math.PI / 2), p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.hypot(x, z) - this.R; p.setY(i, this.y(x, z) - (e > 0 ? e * e * .35 + e * .8 : 0)); }
    const t = tg.toNonIndexed(), q = t.attributes.position, c = new Float32Array(q.count * 3), C = new THREE.Color(); for (let i = 0; i < q.count; i += 3) { const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3; C.set(this.suelo(x, z, Math.hypot(x, z), this.r())).offsetHSL(0, 0, (this.r() - .5) * .035); for (let k = 0; k < 3; k++) C.toArray(c, (i + k) * 3); }
    t.setAttribute('color', new THREE.BufferAttribute(c, 3)); t.computeVertexNormals(); const m = new THREE.Mesh(t, solid); m.receiveShadow = true; this.g.add(m, this.B.mesh(solid)); this.B = null;
    const n = new THREE.InstancedMesh(G.ico(6, 1), new THREE.MeshLambertMaterial({ color: this.niebla, flatShading: true }), 70), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < 70; i++) { const a = this.r() * 6.283, d = this.R + 14 + this.r() * 70, s = 1 + this.r() * 1.6; n.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * d, -15 - this.r() * 5, Math.sin(a) * d), Q, new THREE.Vector3(s * 1.5, s * .6, s * 1.3))); } n.frustumCulled = false; this.g.add(n);
  }
  inter() { const P = this.P; let b = null, d = 1e9; for (const p of this.puntos) { const q = Math.hypot(P.x - p.x, P.z - p.z); if (q > p.r || q >= d || (p.y !== undefined && Math.abs(P.y - p.y) > p.dy)) continue; const l = p.label(); if (l) { d = q; b = { label: l, act: p.act }; } } return b; }
  logro(k, x, z) { this.m.hecho[k] = 1; const y = this.y(x, z); fx.triunfo(); this.game.wake(x, z, 26); this.game.sparkle(x, Math.max(y, this.P.y) + 3, z, '#ffe27a', 24); }
  tick(dt, t, beat) {
    this.cielo.position.set(this.P.x, 0, this.P.z); for (const f of this.anim) f(dt, t, beat);
    this.ecos.forEach((g, i) => { if (!g.visible) return; g.rotation.y = t * 1.5; if (g.sigue) g.base = g.sigue(); g.position.y = g.base + Math.sin(t * 2 + i) * .12; const P = this.P; if (this.game.busy || g.cerrado?.() || Math.hypot(g.position.x - P.x, g.position.z - P.z) > 1.7 || Math.abs(g.position.y - P.y - .8) > 2) return; g.visible = false; this.m.ecos.push(i); fx.eco(); this.game.sparkle(g.position.x, g.position.y, g.position.z, '#ff9ad5', 18); this.game.wake(g.position.x, g.position.z, 11); const [n, x] = ECOS_DE[this.id][i]; this.escena(() => this.game.ui.say('Eco: ' + n.toLowerCase(), [x])).then(() => { if (['aquora', 'nexora', 'solara', 'obsyra'].every(k => S.mundos[k]?.ecos.length >= 5)) this.game.badge('archivo'); }); });
  }
  paso() {} util() { return null; } usar() {} meta() { return ['Explora a tu manera', null]; } entrar() {} salir() {}
}
export const ser = (f, ojos) => { const g = new THREE.Group(), B = new Builder(); f(B); g.add(B.mesh(always)); eyes(g, ...ojos); return g; };
export { damp, lerp, smooth, wakeable };
