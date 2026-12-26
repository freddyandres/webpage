// El espacio personal: un islote que se decora con lo que se descubre en cada mundo.
import { THREE, S, G, Builder, always, glowMat, halo, mesh } from './core.js';
import { Sitio } from './sitio.js';
import { fx } from './audio.js';
import { hecho } from './cuentos.js';
import { PREMIOS } from './desafios.js';
import { hechos } from './niveles.js';

const $ = s => document.querySelector(s), arbol = (b, c, d) => { b.add(G.cyl(.16, .24, 1.8, 6), '#5a3a8a', [0, .9, 0]); for (let i = 0; i < 3; i++) b.add(G.cyl(1.1 - i * .3, 1.3 - i * .3, .5, 8), i % 2 ? d : c, [i * .08, 2 + i * .55, 0]); };
/** [nombre, radio, altura, de dónde sale, dibujo(b, color), sonido] */
export const MUEBLES = {
  arbol: ['Árbol lazo', .5, 9, '', (b, c) => arbol(b, c, '#fff1f8')], flores: ['Flores', 0, 0, '', (b, c) => { for (let i = 0; i < 6; i++) b.add(G.cyl(.03, .03, .5, 4), '#4fd0b8', [Math.cos(i) * .5, .25, Math.sin(i * 2) * .5]).add(G.oct(.17), c, [Math.cos(i) * .5, .55, Math.sin(i * 2) * .5]); }],
  banca: ['Banca', .8, .6, '', (b, c) => b.add(G.box(1.8, .15, .6), c, [0, .5, 0]).add(G.box(1.8, .5, .12), c, [0, .85, -.3]).add(G.box(.15, .5, .5), '#34207a', [-.7, .25, 0]).add(G.box(.15, .5, .5), '#34207a', [.7, .25, 0])], farol: ['Farol', .2, 9, '', (b, c) => b.add(G.cyl(.07, .12, 2.2, 6), '#34207a', [0, 1.1, 0]).add(G.cone(.35, .3, 7), '#34207a', [0, 2.75, 0]).add(G.sph(.26, 10, 8), c, [0, 2.4, 0]), 0, 1],
  casa: ['Casita', 1.7, 2.4, '', (b, c) => b.add(G.box(2.6, 2.2, 2.4), '#fff1f8', [0, 1.1, 0]).add(G.cone(2.3, 1.5, 4), c, [0, 2.95, 0], [0, .785, 0]).add(G.box(.7, 1.3, .1), '#34207a', [0, .65, 1.22]).add(G.cyl(.25, .25, .1, 10), '#ffe9a0', [.8, 1.3, 1.22], [1.57, 0, 0])], cerca: ['Cerca', .55, .9, '', (b, c) => { for (const s of [-.7, 0, .7]) b.add(G.box(.14, .9, .14), c, [s, .45, 0]); b.add(G.box(1.8, .1, .08), '#fff1f8', [0, .65, 0]); }],
  tambor: ['Hongo tambor', .9, 1, '', (b, c) => b.add(G.cyl(.28, .4, .7, 7), '#fff1f8', [0, .35, 0]).add(G.sph(.95, 12, 6), c, [0, .7, 0], [0, 0, 0], [1, .5, 1]), () => fx.boing(1)],
  coral: ['Coral', .5, 1.2, 'aquora', (b, c) => { for (let k = 0; k < 6; k++) b.add(G.cyl(.08, .16, 1 + k % 3 * .5, 5), c, [Math.cos(k) * .35, .6, Math.sin(k) * .35], [Math.sin(k) * .35, 0, -Math.cos(k) * .35]); }], campana: ['Campana de Nácar', .6, 9, 'aquora', (b, c) => b.add(G.box(.12, 2.4, .12), '#5a4fc0', [-.8, 1.2, 0]).add(G.box(.12, 2.4, .12), '#5a4fc0', [.8, 1.2, 0]).add(G.box(1.9, .15, .2), '#5a4fc0', [0, 2.4, 0]).add(G.cyl(.2, .55, .8, 10), c, [0, 1.85, 0]), () => fx.nota(0, 'campana', .3)],
  bloque: ['Bloque de Nexora', 0, 1.2, 'nexora', (b, c) => b.add(G.box(1.2, 1.2, 1.2), c, [0, .6, 0]), 0, 0, .6], marimba: ['Escalera sonora', .9, .8, 'nexora', (b, c) => { for (let i = 0; i < 5; i++) b.add(G.box(.3, .12, 1.4 - i * .18), i % 2 ? '#fff1f8' : c, [-.8 + i * .4, .7, 0]); b.add(G.box(2.1, .6, .3), '#34207a', [0, .3, 0]); }, () => [0, 1, 2, 3, 4].forEach(i => setTimeout(() => fx.nota(i, 'marimba', .25), i * 110))],
  sombrilla: ['Sombrilla de feria', .3, 9, 'solara', (b, c) => { b.add(G.cyl(.06, .08, 2.6, 6), '#7a2f8f', [0, 1.3, 0]).add(G.cone(1.6, .8, 10), c, [0, 2.8, 0]).add(G.cyl(.7, .7, .1, 12), '#fff1f8', [0, .9, 0]); }], bandera: ['Guirnalda', .2, 9, 'solara', (b, c) => { b.add(G.cyl(.06, .08, 3, 6), '#7a2f8f', [0, 1.5, 0]); for (let k = 0; k < 4; k++) b.add(G.cone(.35, .6, 3), k % 2 ? '#fff1f8' : c, [.35, 2.8 - k * .5, 0], [0, 0, -1.57]); }],
  luna: ['Luna de Velo', .5, 9, 'obsyra', (b, c) => b.add(G.tor(.8, .26, 7, 18, 4.1), c, [0, 2.2, 0], [0, 0, -.45]).add(G.cyl(.05, .3, 1.4, 6), '#1d1845', [0, .7, 0]), 0, 1], silencio: ['Silencio', 0, 0, 'obsyra', (b, c) => b.add(G.sph(.4, 14, 10), c, [0, 1, 0]), 0, 1],
  cometa: ['Cometa', 0, 0, 7, (b, c) => b.add(G.oct(.8), c, [0, 4, 0], [0, 0, 0], [1, 1.4, .15]).add(G.cyl(.015, .015, 3, 3), '#fff1f8', [0, 1.6, 0])], fuente: ['Fuente', 1.4, .7, 30, (b, c) => b.add(G.cyl(1.4, 1.6, .6, 14), c, [0, .3, 0]).add(G.cyl(1.2, 1.2, .1, 14), '#8fe8ff', [0, .6, 0]).add(G.cyl(.15, .25, 1.4, 7), '#fff1f8', [0, 1.1, 0]).add(G.sph(.4, 10, 7), '#8fe8ff', [0, 1.9, 0])],
  carrusel: ['Carrusel', 1.9, 9, 60, (b, c) => { b.add(G.cyl(2, 2.1, .3, 14), c, [0, .15, 0]).add(G.cyl(.2, .2, 3, 8), '#ffd36a', [0, 1.6, 0]).add(G.cone(2.2, 1.1, 14), c, [0, 3.5, 0]); for (let k = 0; k < 5; k++) b.add(G.cyl(.04, .04, 2.7, 4), '#ffd36a', [Math.cos(k * 1.257) * 1.5, 1.6, Math.sin(k * 1.257) * 1.5]).add(G.ico(.36), '#fff1f8', [Math.cos(k * 1.257) * 1.5, 1.2 + k % 2 * .4, Math.sin(k * 1.257) * 1.5]); }, () => fx.triunfo()],
  cristal: ['Cristal cantor', .7, 2, 120, (b, c) => { for (let k = 0; k < 5; k++) b.add(G.oct(.5), k % 2 ? '#fff1f8' : c, [Math.cos(k * 1.3) * .45, .9, Math.sin(k * 1.3) * .45], [Math.sin(k) * .4, k, Math.cos(k) * .4], [.7, 2.2, .7]); }, () => fx.eco()], cohete: ['Cohete de papel', .8, 4, 200, (b, c) => { b.add(G.cyl(.5, .6, 2.4, 9), '#fff1f8', [0, 1.7, 0]).add(G.cone(.52, 1.1, 9), c, [0, 3.45, 0]); for (let k = 0; k < 3; k++) b.add(G.box(.1, 1, .7), c, [Math.sin(k * 2.09) * .65, .8, Math.cos(k * 2.09) * .65], [0, k * 2.09, 0]); }], corona: ['Corona de los 365', 1, 1.5, 365, (b, c) => { b.add(G.cyl(1, 1, .6, 16), '#ffd36a', [0, .9, 0]).add(G.cyl(.7, .9, .6, 10), '#34207a', [0, .3, 0]); for (let k = 0; k < 8; k++) b.add(G.cone(.2, .7, 4), '#ffd36a', [Math.cos(k * .785) * .85, 1.5, Math.sin(k * .785) * .85]).add(G.ico(.12), c, [Math.cos(k * .785) * .85, 1.95, Math.sin(k * .785) * .85]); }, () => fx.fanfarria('oro')],
};
export const COLORES = ['#ff5fa8', '#5cc8ff', '#ffd36a', '#8f6bff', '#4fe0b8', '#ff8a5c', '#fff1f8', '#34207a'];
export const tengo = k => { const d = MUEBLES[k][3]; return d === '' ? true : typeof d === 'number' ? hechos(S.retos).size >= d : hecho(S, d); };
const deDonde = k => { const d = MUEBLES[k][3]; return typeof d === 'number' ? `${d} desafíos` : { aquora: 'Voz de Aquora', nexora: 'Voz de Nexora', solara: 'Voz de Solara', obsyra: 'Voz de Obsyra' }[d]; };
export const TOPE = 60, RADIO_ISLA = 18;
void PREMIOS;
export class Isla extends Sitio {
  constructor(game) {
    super(game, 'isla', { R: RADIO_ISLA, cielo: ['#ffc0d8', '#a48bff', '#2a1a70', .9], niebla: '#b090e0', luz: ['#ffe6f2', '#6a4a9a'], ini: [0, 5], suelo: (x, z, r) => r > 15.5 ? '#ffd9b8' : Math.sin(x * .8) * Math.cos(z * .7) > .1 ? '#5fd8b0' : '#4fc8a8', semilla: 51 });
    this.portal(0, 15.4); this.B.add(G.cone(17, 16, 9), '#8a63c9', [0, -9, 0], [Math.PI, 0, 0]); this.cerrar(); this.cosas = []; S.isla.forEach(c => this.poner(c)); this.tipo = 'arbol'; this.color = COLORES[0];
    this.punto(0, 0, 0, () => null);
  }
  y(x, z) { return 1 + Math.cos(Math.min(Math.hypot(x, z) / 18, 1) * 3.14) * .25; }
  poner(c) {
    const [k, x, z, a, i] = c, M = MUEBLES[k]; if (!M) { this.cosas.push(null); return; } const b = new Builder(); M[4](b, COLORES[i] || COLORES[0]); const g = new THREE.Group(); g.position.set(x, this.y(x, z), z); g.rotation.y = a; g.add(b.mesh(always)); if (M[6]) { const h = halo(COLORES[i], 4, .6); h.position.y = k === 'silencio' ? 1 : 2.4; g.add(h); } this.g.add(g); const y = g.position.y, col = M[7] ? { box: 1, x, z, hw: M[7], hd: M[7], top: y + M[2], bottom: -9 } : M[1] ? { x, z, r: M[1], top: y + M[2], bottom: -9 } : null; if (col) this.cols.push(col); this.cosas.push({ g, col, c });
  }
  sacar(i) { const o = this.cosas[i]; this.cosas.splice(i, 1); S.isla.splice(i, 1); if (!o) return; this.g.remove(o.g); o.g.traverse(q => q.geometry?.dispose()); if (o.col) this.cols.splice(this.cols.indexOf(o.col), 1); }
  cerca(r = 3.2) { let b = -1, d = r; this.cosas.forEach((o, i) => { if (!o) return; const q = Math.hypot(o.c[1] - this.P.x, o.c[2] - this.P.z); if (q < d) { d = q; b = i; } }); return b; }
  util() { return this.obra ? null : { t: 'Decorar', d: `${S.isla.length} de ${TOPE} adornos`, c: '#4fe0b8' }; }
  usar() { this.obra = true; document.body.classList.add('obrando'); this.barra(); }
  dejar() { this.obra = false; document.body.classList.remove('obrando'); $('#obra').hidden = true; this.game.persist(); }
  barra(msg) {
    const e = $('#obra'), x = e.querySelector('.fila')?.scrollLeft || 0; e.hidden = false; e.innerHTML = `<p aria-live="polite">${msg || `Se coloca frente a ti. ${S.isla.length} de ${TOPE}.`}</p><div class="fila chips" style="flex-wrap:nowrap">${Object.entries(MUEBLES).map(([k, M]) => `<button data-t="${k}" aria-pressed="${k === this.tipo}" ${tengo(k) ? '' : 'disabled'}>${M[0]}${tengo(k) ? '' : `<small> · ${deDonde(k)}</small>`}</button>`).join('')}</div><div class="fila sw">${COLORES.map(c => `<button style="--c:${c}" data-c="${c}" aria-pressed="${c === this.color}" aria-label="Color ${c}"></button>`).join('')}</div><div class="fila"><button class="main" id="pon">Colocar</button><button id="gira">Girar</button><button id="quita">Quitar</button><button id="listo">Listo</button></div>`; e.querySelector('.fila').scrollLeft = x;
    e.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { this.tipo = b.dataset.t; fx.ui(); this.barra(); }; }); e.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { this.color = b.dataset.c; fx.ui(); this.barra(); }; });
    $('#pon').onclick = () => this.colocar(); $('#gira').onclick = () => { const i = this.cerca(); if (i < 0) return this.barra('Acércate a un adorno para girarlo.'); const o = this.cosas[i]; o.c[3] = Math.round((o.c[3] + .5236) % 6.2832 * 1e3) / 1e3; o.g.rotation.y = o.c[3]; fx.nota(1, 'marimba'); }; $('#quita').onclick = () => { const i = this.cerca(); if (i < 0) return this.barra('Acércate a un adorno para quitarlo.'); this.sacar(i); fx.nota(0, 'marimba'); this.barra(); }; $('#listo').onclick = () => this.dejar();
  }
  colocar() {
    if (S.isla.length >= TOPE) return this.barra('El islote está lleno. Quita algo para poner otra cosa.'); const M = MUEBLES[this.tipo], a = this.game.giro(), d = 1.5 + Math.max(M[1], M[7] || 0), x = Math.round((this.P.x + Math.sin(a) * d) * 10) / 10, z = Math.round((this.P.z + Math.cos(a) * d) * 10) / 10; if (Math.hypot(x, z) > 16.5 || Math.hypot(x, z - 15.4) < 4.2) { fx.mal(); return this.barra('Ahí no cabe. Prueba más hacia el centro.'); }
    const c = [this.tipo, x, z, Math.round((a + Math.PI) % 6.2832 * 1e3) / 1e3, COLORES.indexOf(this.color)]; S.isla.push(c); this.poner(c); fx.nota(S.isla.length, 'marimba', .22); this.game.sparkle(x, this.y(x, z) + 1, z, this.color, 8); if (S.isla.length >= 5) this.game.badge('isla'); this.barra(); this.game.persist();
  }
  inter() { const a = super.inter(); if (a || this.obra) return a; const i = this.cerca(2.6), f = i >= 0 && MUEBLES[this.cosas[i].c[0]][5]; return f ? { label: 'Hacer sonar', act: f } : null; }
  meta() { return [S.isla.length ? 'Tu espacio' : 'Toca «Decorar» para empezar', null]; }
  salir() { this.dejar(); }
}
void mesh; void glowMat;
