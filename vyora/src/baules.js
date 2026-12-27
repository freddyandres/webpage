// Un baúl de acertijos en cada mundo: tres mesas seguidas y, al final, algo para ponerse.
import { S, G, Builder, always, halo, THREE } from './core.js';
import { crear } from './niveles.js';
import { fx } from './audio.js';
export const BAULES = {
  lumia: { pide: [['conexion', 0], ['memoria', .1], ['colores', .1]], slot: 'acc', da: 'mago', n: 'Sombrero de mago' },
  aquora: { pide: [['frascos', .1], ['fila', .1], ['marea', .15]], slot: 'acc', da: 'perla', n: 'Tiara de perlas' },
  nexora: { pide: [['fila', .2], ['regla', .1], ['colores', .25]], slot: 'lentes', da: 'monoculo', n: 'Monóculo' },
  solara: { pide: [['conexion', .3], ['frascos', .2], ['camino', .2]], slot: 'espalda', da: 'sol', n: 'Alas de sol' },
  obsyra: { pide: [['silencio', .25], ['memoria', .4], ['fila', .4]], slot: 'espalda', da: 'constelacion', n: 'Constelación' },
};
export const llevaBaul = id => S.seen['baul_' + id] || 0;
export function modeloBaul() {
  const g = new THREE.Group(); g.add(new Builder().add(G.box(1.5, .75, 1), '#7a4fd8', [0, .4, 0]).add(G.box(1.62, .12, 1.12), '#ffd36a', [0, .76, 0]).add(G.box(.14, .8, 1.06), '#ffd36a', [-.5, .4, 0]).add(G.box(.14, .8, 1.06), '#ffd36a', [.5, .4, 0]).mesh(always));
  const t = new THREE.Group(); t.position.set(0, .8, -.5); t.add(new Builder().add(G.cyl(.5, .5, 1.5, 14), '#8f6bff', [0, 0, .5], [0, 0, 1.57], [.7, 1, 1]).add(G.cyl(.52, .52, .14, 14), '#ffd36a', [-.5, 0, .5], [0, 0, 1.57], [.7, 1, 1]).add(G.cyl(.52, .52, .14, 14), '#ffd36a', [.5, 0, .5], [0, 0, 1.57], [.7, 1, 1]).add(G.box(.26, .32, .1), '#fff1f8', [0, -.05, 1.04]).mesh(always)); g.add(t); const h = halo('#ffe27a', 3.4, .55); h.position.y = 1.2; g.add(h);
  g.mover = (id, x) => { const n = llevaBaul(id); t.rotation.x = n >= 3 ? -1.25 : -Math.abs(Math.sin(x * 1.6)) * .07; h.material.opacity = n >= 3 ? .2 : .45 + Math.sin(x * 2) * .15; }; return g;
}
export const rotuloBaul = id => { const n = llevaBaul(id); return n >= 3 ? 'Baúl abierto' : n ? `Baúl de acertijos (${n} de 3)` : 'Baúl de acertijos'; };
export function abrirBaul(game, id) {
  const q = BAULES[id], k = 'baul_' + id, n = llevaBaul(id), ui = game.ui; if (n >= 3) return ui.toast(`Ya tienes: ${q.n}. Póntelo en Personaje.`);
  const [f, g] = q.pide[n]; ui.mesa = { q: crear(f, `${k}-${n}`, g), historia: () => {
    S.seen[k] = n + 1; ui.close(); const P = game.pos(); game.wake(P.x, P.z, 10); game.sparkle(P.x, P.y + 2.5, P.z, '#ffe27a', 18); fx.eco();
    if (n < 2) { ui.toast('Un cerrojo menos. Ábrelo otra vez para seguir.', `${n + 1} de 3`); return game.persist(); }
    S.look[q.slot] = q.da; game.relook(); fx.fanfarria('plata'); ui.toast('Ya lo llevas puesto. Cámbialo en Personaje.', q.n); if (Object.keys(BAULES).every(x => llevaBaul(x) >= 3)) game.badge('baules'); game.persist();
  } }; ui.panel('reto');
}
