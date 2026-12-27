import { THREE, G, Builder, lam, glowMat, halo, mesh, always, wakeable, lerp } from './core.js';
import { VOCES } from './story.js';

export const OPC = {
  piel: ['#fde3d0', '#f6cfb2', '#e2a77e', '#d1925f', '#c98a63', '#a86f48', '#9a6243', '#6d4230', '#472a20', '#8f7bff', '#62cfe0', '#7fd8a0', '#ff9ec4'],
  peloColor: ['#15101c', '#2a1740', '#5b3322', '#8a4b2a', '#c0572b', '#d89a4a', '#f3d58a', '#b9b4c8', '#f2eafc', '#ff5fa8', '#ff5c5c', '#5cc8ff', '#8f6bff', '#4fe0b8'],
  color: ['#ff5fa8', '#ffb3d6', '#ff5c5c', '#ff8a3d', '#ffd36a', '#fff0b8', '#7fe08a', '#1f9d7a', '#4fe0d0', '#5cc8ff', '#2f6bff', '#1f2f7a', '#8f6bff', '#d3b4ff', '#34207a', '#7a4a34', '#191430', '#8b88a3', '#f7f1ff'],
  ojos: ['#1a1030', '#5b3322', '#2f6bff', '#1f8a5a', '#7a4fd8', '#d0458a', '#b8791f'],
  cuerpo: { media: 'Medio', delgada: 'Delgado', robusta: 'Robusto' },
  estatura: { baja: 'Baja', media: 'Media', alta: 'Alta' },
  pelo: { rizos: 'Rizos', corto: 'Corto', largo: 'Largo', monos: 'Moños', cresta: 'Cresta', trenza: 'Trenza', afro: 'Afro', hongo: 'Hongo', coleta: 'Coleta', coletas: 'Dos coletas', ondas: 'Ondas', puas: 'Púas', rapado: 'Rapado', lado: 'De lado', trenzas: 'Trencitas', copete: 'Copete', nada: 'Sin pelo' },
  cara: { feliz: 'Feliz', serena: 'Serena', picara: 'Pícara', asombrada: 'Asombrada', risa: 'Risa', guino: 'Guiño', decidida: 'Decidida', timida: 'Tímida', juguetona: 'Juguetona' },
  detalle: { nada: 'Ninguno', pecas: 'Pecas', lunar: 'Lunar', corazon: 'Corazón', estrella: 'Estrella', bigote: 'Bigote', barba: 'Barba', rayas: 'Rayas' },
  ropa: { chaqueta: 'Chaqueta', tunica: 'Túnica', overol: 'Overol', capa: 'Capa', camiseta: 'Camiseta', sueter: 'Suéter', vestido: 'Vestido', chaleco: 'Chaleco', deportiva: 'Deportiva', kimono: 'Kimono', espacial: 'Traje espacial', gala: 'Gala' },
  estampado: { liso: 'Liso', rayas: 'Rayas', puntos: 'Puntos', cuadros: 'Cuadros', estrellas: 'Estrellas', zigzag: 'Zigzag', degradado: 'Degradado' },
  abajo: { pantalon: 'Pantalón', corto: 'Pantalón corto', falda: 'Falda', ancho: 'Pantalón ancho' },
  zapato: { tenis: 'Tenis', botas: 'Botas', sandalias: 'Sandalias', patines: 'Patines', resortes: 'Resortes' },
  acc: { ninguno: 'Nada', audifonos: 'Audífonos', antenas: 'Antenas', gorra: 'Gorra', gorro: 'Gorro de lana', boina: 'Boina', copa: 'Sombrero de copa', paja: 'Sombrero de paja', flores: 'Corona de flores', orejas: 'Orejas de gato', conejo: 'Orejas de conejo', lazo: 'Lazo', vincha: 'Vincha', corona: 'Corona lunar', laurel: 'Laurel de la Copa', mago: 'Sombrero de mago', perla: 'Tiara de perlas' },
  lentes: { nada: 'Nada', gafas: 'Redondas', sol: 'De sol', cuadradas: 'Cuadradas', corazones: 'Corazones', antifaz: 'Antifaz', monoculo: 'Monóculo' },
  cuello: { nada: 'Nada', bufanda: 'Bufanda', collar: 'Collar', corbatin: 'Corbatín', medalla: 'Medalla', panuelo: 'Pañuelo' },
  espalda: { nada: 'Nada', mochila: 'Mochila', guitarra: 'Guitarra', globo: 'Globo', mariposa: 'Alas de mariposa', sol: 'Alas de sol', constelacion: 'Constelación' },
  gesto: { saludo: 'Saludo', giro: 'Giro', baile: 'Baile', festejo: 'Festejo', aplauso: 'Aplauso', reverencia: 'Reverencia', robot: 'Robot', pose: 'Pose', molino: 'Molino' },
};
/** Lo que se gana jugando: marca que lo abre y cómo se consigue. */
export const GANADO = { corona: ['corona', 'te la da Sereno'], laurel: ['laurel', 'gana un oro en la Copa'], mago: ['baul_lumia', 'baúl de Lumia'], perla: ['baul_aquora', 'baúl de Aquora'], monoculo: ['baul_nexora', 'baúl de Nexora'], sol: ['baul_solara', 'baúl de Solara'], constelacion: ['baul_obsyra', 'baúl de Obsyra'] };
export const cerrada = (k, v, visto) => { const g = (k !== 'lentes' || v !== 'sol') && GANADO[v]; return g && !(g[0].startsWith('baul') ? visto[g[0]] >= 3 : visto[g[0]]) ? g[1] : null; };
/** Conjuntos para vestirse de un toque. No cambian la cara ni el pelo. */
export const CONJUNTOS = {
  Explorar: { ropa: 'chaleco', estampado: 'liso', abajo: 'corto', zapato: 'botas', acc: 'paja', lentes: 'nada', cuello: 'panuelo', espalda: 'mochila', ropaColor: '#ff8a3d', ropaColor2: '#7a4a34', zapatos: '#7a4a34' },
  Escenario: { ropa: 'gala', estampado: 'estrellas', abajo: 'pantalon', zapato: 'botas', acc: 'copa', lentes: 'nada', cuello: 'corbatin', espalda: 'guitarra', ropaColor: '#34207a', ropaColor2: '#191430', zapatos: '#ff5fa8' },
  Cosmos: { ropa: 'espacial', estampado: 'liso', abajo: 'ancho', zapato: 'resortes', acc: 'antenas', lentes: 'nada', cuello: 'nada', espalda: 'nada', ropaColor: '#f7f1ff', ropaColor2: '#5cc8ff', zapatos: '#2f6bff' },
  Jardín: { ropa: 'vestido', estampado: 'puntos', abajo: 'falda', zapato: 'sandalias', acc: 'flores', lentes: 'nada', cuello: 'collar', espalda: 'mariposa', ropaColor: '#7fe08a', ropaColor2: '#ffb3d6', zapatos: '#fff0b8' },
  Calle: { ropa: 'sueter', estampado: 'rayas', abajo: 'ancho', zapato: 'patines', acc: 'gorra', lentes: 'sol', cuello: 'nada', espalda: 'nada', ropaColor: '#ff5c5c', ropaColor2: '#1f2f7a', zapatos: '#ffd36a' },
  Invierno: { ropa: 'chaqueta', estampado: 'cuadros', abajo: 'pantalon', zapato: 'botas', acc: 'gorro', lentes: 'nada', cuello: 'bufanda', espalda: 'nada', ropaColor: '#1f9d7a', ropaColor2: '#34207a', zapatos: '#8b88a3' },
  Medianoche: { ropa: 'kimono', estampado: 'degradado', abajo: 'ancho', zapato: 'sandalias', acc: 'lazo', lentes: 'antifaz', cuello: 'nada', espalda: 'globo', ropaColor: '#8f6bff', ropaColor2: '#191430', zapatos: '#d3b4ff' },
  Cancha: { ropa: 'deportiva', estampado: 'liso', abajo: 'corto', zapato: 'tenis', acc: 'vincha', lentes: 'nada', cuello: 'medalla', espalda: 'nada', ropaColor: '#5cc8ff', ropaColor2: '#f7f1ff', zapatos: '#ff5c5c' },
};
/** Tela con dibujo: se pinta una vez por combinación y se reutiliza. */
const telas = new Map();
function tela(tipo, a, b) {
  if (!tipo || tipo === 'liso') return lam(a); const k = tipo + a + b; if (telas.has(k)) return telas.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.fillStyle = x.strokeStyle = b;
  if (tipo === 'rayas') for (const y of [8, 40]) x.fillRect(0, y, 64, 13); if (tipo === 'puntos') for (const [u, v] of [[16, 16], [48, 48]]) { x.beginPath(); x.arc(u, v, 9, 0, 7); x.fill(); }
  if (tipo === 'cuadros') { x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32); } if (tipo === 'zigzag') { x.lineWidth = 9; for (const y of [18, 50]) { x.beginPath(); x.moveTo(-4, y + 10); [16, 32, 48, 68].forEach((u, i) => x.lineTo(u, i % 2 ? y + 10 : y - 10)); x.stroke(); } }
  if (tipo === 'estrellas') for (const [u, v] of [[16, 18], [48, 48]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const q = i * .628 - 1.57, l = i % 2 ? 5 : 12; x.lineTo(u + Math.cos(q) * l, v + Math.sin(q) * l); } x.fill(); }
  if (tipo === 'degradado') { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (tipo !== 'degradado') { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); } const m = new THREE.MeshLambertMaterial({ map: t }); if (telas.size > 40) { telas.forEach(q => { q.map.dispose(); q.dispose(); }); telas.clear(); } telas.set(k, m); return m;
}

export class Avatar {
  constructor(look) { this.root = new THREE.Group(); this.phase = 0; this.t = 0; this.emote = null; this.set(look); }
  set(l) {
    this.look = { ...l }; this.root.clear();
    const b = this.body = new THREE.Group(); this.root.add(b); const e = { baja: .88, alta: 1.12 }[l.estatura] || 1, an = { delgada: .88, robusta: 1.16 }[l.cuerpo] || 1; b.scale.set(e * an, e, e * an);
    const piel = lam(l.piel), r1 = tela(l.estampado, l.ropaColor, l.ropaColor2), r2 = lam(l.ropaColor2), liso = lam(l.ropaColor), pelo = lam(l.peloColor), zap = lam(l.zapatos), ink = lam('#1a1030'), ojo = lam(l.ojos || '#1a1030'), oro = lam('#ffd36a'), claro = lam('#fff1f8'), R = l.ropa, corta = ['camiseta', 'deportiva', 'chaleco', 'vestido'].includes(R);
    // torso
    const largo = R === 'tunica' || R === 'vestido' || R === 'kimono';
    mesh(G.cyl(.2, R === 'vestido' ? .5 : largo ? .42 : R === 'espacial' ? .33 : .29, largo ? .74 : .56, 18), r1, [0, largo ? .74 : .82, 0], b);
    if (!largo) mesh(G.cyl(.27, .25, .16, 16), r2, [0, .52, 0], b);
    if (l.abajo === 'falda' && !largo) mesh(G.cyl(.26, .46, .3, 18), r2, [0, .47, 0], b);
    const aro = (rad, g, y, m) => { mesh(G.tor(rad, g, 8, 20), m, [0, y, 0], b).rotation.x = Math.PI / 2; };
    if (R === 'chaqueta') { mesh(G.box(.13, .5, .05), claro, [0, .82, .25], b); aro(.2, .06, 1.09, r2); }
    if (R === 'overol') { mesh(G.box(.3, .3, .06), r2, [0, .84, .245], b); for (const s of [-1, 1]) mesh(G.box(.06, .4, .5), r2, [s * .13, .92, 0], b); }
    if (R === 'tunica') aro(.3, .045, .72, r2);
    if (R === 'vestido') { aro(.27, .05, .86, r2); aro(.49, .04, .39, r2); }
    if (R === 'kimono') { mesh(G.cyl(.31, .34, .2, 18), r2, [0, .76, 0], b); mesh(G.box(.3, .22, .1), r2, [0, .78, -.33], b); for (const s of [-1, 1]) mesh(G.box(.07, .32, .05), r2, [s * .06, .98, .22], b).rotation.z = s * .4; }
    if (R === 'sueter') { aro(.19, .075, 1.1, r2); aro(.28, .05, .57, r2); }
    if (R === 'chaleco') { for (const s of [-1, 1]) { mesh(G.box(.17, .46, .07), r2, [s * .14, .83, .235], b); mesh(G.box(.11, .1, .04), liso, [s * .14, .72, .285], b); } }
    if (R === 'deportiva') { mesh(G.box(.2, .2, .04), r2, [0, .86, .255], b); aro(.2, .04, 1.09, r2); for (const s of [-1, 1]) mesh(G.box(.04, .46, .16), r2, [s * .255, .82, 0], b); }
    if (R === 'espacial') { aro(.24, .08, 1.1, r2); mesh(G.box(.26, .2, .07), r2, [0, .84, .28], b); ['#ff5fa8', '#ffe27a', '#4fe0b8'].forEach((c, i) => mesh(G.sph(.03, 8, 6), glowMat(c), [-.07 + i * .07, .84, .325], b)); aro(.31, .05, .6, r2); }
    if (R === 'gala') { mesh(G.box(.16, .44, .05), claro, [0, .86, .245], b); for (const s of [-1, 1]) { mesh(G.box(.09, .4, .06), r2, [s * .12, .9, .25], b).rotation.z = s * .22; mesh(G.box(.16, .42, .05), r1, [s * .1, .44, -.25], b); } mesh(G.sph(.025, 8, 6), oro, [0, .74, .28], b); }
    if (R === 'capa') { this.cape = mesh(G.box(.62, .85, .05), r2, [0, .72, -.3], b); this.cape.rotation.x = .16; mesh(G.oct(.07), glowMat('#ffe27a'), [0, 1.04, .24], b); } else this.cape = null;
    // brazos y piernas
    this.arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .3, 1.02, 0); b.add(g); mesh(G.cap(corta ? .072 : .085, .3), corta ? piel : r1, [s * .03, -.17, 0], g); if (corta) mesh(G.cap(.1, .07), r1, [s * .015, -.05, 0], g); if (R === 'kimono') mesh(G.cone(.17, .36, 12), r1, [s * .035, -.22, 0], g); if (R === 'sueter' || R === 'espacial') mesh(G.tor(.085, .035, 6, 14), r2, [s * .04, -.31, 0], g).rotation.x = 1.57; mesh(G.sph(.1, 10, 8), R === 'espacial' ? r2 : piel, [s * .04, -.4, 0], g); return g; });
    const falda = l.abajo === 'falda', desnuda = falda || l.abajo === 'corto' || R === 'vestido';
    this.legs = [-1, 1].map(s => {
      const g = new THREE.Group(); g.position.set(s * .14, .5, 0); b.add(g); mesh(G.cap(desnuda ? .08 : l.abajo === 'ancho' ? .125 : .1, .24), desnuda ? piel : r2, [0, -.18, 0], g); if (l.abajo === 'corto' && R !== 'vestido') mesh(G.cyl(.12, .135, .2, 12), r2, [0, -.08, 0], g);
      const z = l.zapato; if (z === 'sandalias') { mesh(G.sph(.12, 12, 8), piel, [0, -.4, .05], g, [.85, .6, 1.4]); mesh(G.box(.22, .05, .4), zap, [0, -.47, .05], g); mesh(G.tor(.1, .025, 6, 12, Math.PI), zap, [0, -.42, .1], g); } else mesh(G.sph(.15, 12, 8), zap, [0, z === 'resortes' ? -.33 : -.4, .05], g, [.95, .7, 1.4]);
      if (z === 'botas') { mesh(G.cyl(.125, .13, .22, 12), zap, [0, -.3, 0], g); mesh(G.tor(.125, .03, 6, 14), claro, [0, -.2, 0], g).rotation.x = 1.57; } if (z === 'tenis' || !z) mesh(G.box(.24, .045, .4), claro, [0, -.475, .06], g); if (z === 'patines') { mesh(G.box(.07, .05, .42), claro, [0, -.47, .05], g); for (const w of [-.1, .05, .2]) mesh(G.cyl(.05, .05, .06, 10), lam('#ff5fa8'), [0, -.5, w], g).rotation.z = 1.57; } if (z === 'resortes') for (let i = 0; i < 3; i++) mesh(G.tor(.1, .02, 6, 14), oro, [0, -.42 - i * .035, .04], g).rotation.x = 1.5; return g;
    });
    // cabeza
    const h = this.head = new THREE.Group(); h.position.y = 1.44; b.add(h);
    mesh(G.sph(.42, 24, 18), piel, [0, 0, 0], h, [1, .93, .95]);
    const C = l.cara, arco = (x, y, rad, g, m, giro = 0, z = .378) => { const q = mesh(G.tor(rad, g, 6, 14, Math.PI), m, [x, y, z], h); q.rotation.z = giro; return q; };
    for (const s of [-1, 1]) {
      mesh(G.sph(.075, 10, 8), piel, [s * .42, -.04, 0], h);
      if (C === 'risa' || (C === 'guino' && s > 0)) arco(s * .16, 0, .06, .018, ink, 0, .385);
      else {
        const big = C === 'asombrada' ? 1.25 : 1, slim = C === 'serena' ? .35 : C === 'picara' && s > 0 ? .28 : C === 'decidida' ? .75 : 1, baja = C === 'timida' ? -.02 : 0;
        mesh(G.sph(.072, 12, 10), ink, [s * .16, .02 + baja, .365], h, [big, 1.35 * slim * big, .5]);
        if (slim > .5) { if (l.ojos && l.ojos !== '#1a1030') { mesh(G.sph(.058, 12, 10), ojo, [s * .16, .005 + baja, .378], h, [big, 1.25 * slim * big, .5]); mesh(G.sph(.028, 8, 6), ink, [s * .16, .012 + baja, .402], h, [1, 1.2, .4]); } mesh(G.sph(.024, 8, 6), glowMat('#ffffff'), [s * .16 + .025, .06 + baja, .405], h); }
      }
      mesh(G.sph(.06, 8, 6), lam(C === 'timida' ? '#ff5c8a' : '#ff7fa8'), [s * .27, -.11, .3], h, C === 'timida' ? [1.3, .85, .45] : [1, .6, .4]);
      if (C === 'picara' || C === 'decidida') { const c = mesh(G.box(.13, .03, .03), pelo, [s * .16, .17, .38], h); c.rotation.z = s * .3; } if (C === 'timida') { const c = mesh(G.box(.1, .025, .03), pelo, [s * .17, .16, .38], h); c.rotation.z = -s * .35; }
      if (l.detalle === 'pecas') for (const [x, y] of [[.2, -.06], [.26, -.045], [.23, -.1]]) mesh(G.sph(.014, 6, 5), lam('#8a4b2a'), [s * x, y, .385 - (x - .2) * .8], h);
      if (l.detalle === 'rayas') for (const y of [-.07, -.12]) mesh(G.box(.11, .022, .02), glowMat('#ffe27a'), [s * .27, y, .335], h).rotation.y = s * .65;
      if (l.detalle === 'bigote') mesh(G.cap(.03, .1), pelo, [s * .065, -.09, .4], h).rotation.z = s * 1.2;
      if (l.detalle === 'barba') mesh(G.sph(.12, 10, 8), pelo, [s * .16, -.25, .24], h, [1, .9, .8]);
    }
    if (l.detalle === 'barba') mesh(G.sph(.14, 10, 8), pelo, [0, -.3, .27], h, [1.1, .85, .8]);
    if (l.detalle === 'lunar') mesh(G.sph(.017, 6, 5), ink, [.13, -.15, .383], h);
    if (l.detalle === 'estrella') { const q = mesh(G.oct(.05), glowMat('#ffe27a'), [.25, -.08, .345], h, [1, 1, .3]); q.rotation.y = .6; }
    if (l.detalle === 'corazon') { for (const s of [-1, 1]) mesh(G.sph(.026, 8, 6), glowMat('#ff2f7a'), [.25 + s * .018, -.07, .345], h); mesh(G.cone(.042, .06, 8), glowMat('#ff2f7a'), [.25, -.105, .342], h).rotation.x = Math.PI; }
    if (C === 'asombrada') mesh(G.sph(.055, 10, 8), ink, [0, -.17, .365], h, [1, 1.2, .5]);
    else if (C === 'risa' || C === 'juguetona') { mesh(G.sph(.085, 14, 8), ink, [0, -.15, .355], h, [1, .72, .5]); mesh(G.sph(.055, 10, 8), lam('#ff5c7c'), [0, C === 'risa' ? -.175 : -.2, .382], h, [.9, C === 'risa' ? .5 : 1, .5]); }
    else if (C === 'decidida') mesh(G.box(.12, .02, .02), ink, [0, -.15, .39], h);
    else arco(0, -.12, C === 'serena' ? .06 : C === 'timida' ? .04 : .085, .017, ink, Math.PI + (C === 'picara' ? .3 : 0));
    { const n = h.children.length; this.hair(l.pelo, pelo, h); if (['gorra', 'gorro', 'boina', 'copa', 'paja', 'mago'].includes(l.acc)) { h.children.slice(n).forEach(q => { if (q.position.y > .17) q.visible = false; }); if (l.pelo === 'afro') for (const s of [-1, 1]) mesh(G.sph(.24, 12, 10), pelo, [s * .43, -.02, -.12], h); } } this.accessory(l.acc, liso, r2, h, b); this.extras(l, liso, r2, h, b);
    this.root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  }
  hair(k, m, h) {
    if (k === 'nada') return;
    if (k === 'rapado') { const c = mesh(new THREE.SphereGeometry(.432, 22, 12, 0, Math.PI * 2, 0, Math.PI * .45), m, [0, .02, -.03], h); c.rotation.x = -.32; return; }
    const cap = new THREE.SphereGeometry(.455, 22, 12, 0, Math.PI * 2, 0, Math.PI * .47), c = mesh(cap, m, [0, .035, -.045], h); c.rotation.x = -.3;
    if (k === 'corto') { for (let i = 0; i < 5; i++) mesh(G.cone(.1, .24, 6), m, [-.22 + i * .11, .37, .2], h).rotation.set(1.1, 0, -.35 + i * .15); }
    if (k === 'largo') { mesh(G.cap(.33, .5), m, [0, -.24, -.2], h, [1.15, 1, .6]); for (const s of [-1, 1]) mesh(G.cap(.075, .42), m, [s * .4, -.16, .1], h); }
    if (k === 'monos') for (const s of [-1, 1]) { mesh(G.sph(.21), m, [s * .32, .4, -.06], h); mesh(G.tor(.1, .035), lam('#ffd36a'), [s * .25, .3, -.05], h).rotation.set(1.2, s * .6, 0); }
    if (k === 'cresta') for (let i = 0; i < 6; i++) mesh(G.cone(.12, .38, 7), m, [0, .5 - Math.abs(i - 1.5) * .07, .26 - i * .14], h).rotation.x = .5 - i * .32;
    if (k === 'afro') { mesh(G.sph(.6, 18, 14), m, [0, .24, -.13], h, [1.08, .95, .95]); for (let i = 0; i < 16; i++) { const a = i * 2.4; mesh(G.ico(.15, 1), m, [Math.cos(a) * .52, .2 + (i % 4) * .13, Math.sin(a) * .42 - .17], h); } }
    if (k === 'hongo') { mesh(new THREE.SphereGeometry(.5, 24, 12, 0, Math.PI * 2, 0, Math.PI * .52), m, [0, .13, -.06], h, [1, .86, 1]); mesh(G.tor(.45, .06, 8, 26), m, [0, .17, -.06], h).rotation.x = 1.45; for (const s of [-1, 1]) mesh(G.cap(.1, .16), m, [s * .4, -.06, -.08], h); mesh(G.sph(.3), m, [0, -.05, -.26], h); }
    if (k === 'coleta') { mesh(G.tor(.09, .04), lam('#ff5fa8'), [0, .5, -.26], h).rotation.x = .9; mesh(G.sph(.19), m, [0, .6, -.4], h); mesh(G.cap(.14, .4), m, [.05, .28, -.62], h).rotation.x = .3; }
    if (k === 'coletas') for (const s of [-1, 1]) { mesh(G.tor(.07, .035), lam('#ffd36a'), [s * .43, .16, -.08], h).rotation.y = 1.57; mesh(G.sph(.14), m, [s * .54, .12, -.08], h); mesh(G.cap(.1, .3), m, [s * .58, -.12, -.08], h).rotation.z = s * .18; }
    if (k === 'ondas') { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(G.sph(.14 - i * .008, 10, 8), m, [s * (.4 + (i % 2) * .06), .08 - i * .17, -.06], h); for (let i = 0; i < 4; i++) for (const s of [-1, 0, 1]) mesh(G.sph(.17, 10, 8), m, [s * .22, .02 - i * .17, -.34 - (i % 2) * .05], h); }
    if (k === 'puas') for (let i = 0; i < 15; i++) { const a = i * 2.4, q = .12 + (i / 15) * .3, y = .5 - q * .75, c2 = mesh(G.cone(.1, .34, 6), m, [Math.cos(a) * q, y, Math.sin(a) * q - .08], h); c2.rotation.set(Math.sin(a) * q * 2.6, 0, -Math.cos(a) * q * 2.6); }
    if (k === 'lado') { const c2 = mesh(G.sph(.3, 14, 10), m, [.16, .27, .16], h, [1.15, .55, .85]); c2.rotation.z = -.45; mesh(G.cap(.09, .24), m, [.4, .02, .1], h); }
    if (k === 'trenzas') for (let i = 0; i < 9; i++) { const a = Math.PI + .1 + i * .37, x = Math.cos(a) * .4, z = Math.sin(a) * .36; for (let j = 0; j < 4; j++) mesh(G.sph(.06, 8, 6), m, [x, .02 - j * .12, z], h); mesh(G.sph(.035, 8, 6), glowMat(['#ffe27a', '#ff7fc0', '#7fdcff'][i % 3]), [x, -.47, z], h); }
    if (k === 'copete') { mesh(G.sph(.22, 14, 10), m, [0, .42, .16], h, [1.3, .85, 1.1]); mesh(G.sph(.17, 12, 8), m, [0, .54, .06], h, [1.2, .8, 1.2]); }
    if (k === 'trenza') { for (let i = 0; i < 6; i++) mesh(G.sph(.13 - i * .012, 10, 8), m, [.26 + Math.sin(i) * .03, -.12 - i * .15, -.28], h); mesh(G.tor(.07, .03), lam('#ff5fa8'), [.26, -.97, -.28], h).rotation.x = 1.5; }
    if (k === 'rizos') for (let i = 0; i < 20; i++) { const a = i * 2.4, y = .1 + (i / 20) * .36, r = Math.sqrt(Math.max(.02, .235 - y * y * .8)); mesh(G.ico(.15), m, [Math.cos(a) * r, y, Math.sin(a) * r - .1], h); }
  }
  accessory(k, r1, r2, h, b) {
    if (k === 'audifonos') { mesh(G.tor(.47, .035, 8, 22, Math.PI), lam('#191430'), [0, .02, 0], h); for (const s of [-1, 1]) { mesh(G.cyl(.14, .14, .1, 16), r1, [s * .46, -.02, 0], h).rotation.z = 1.57; mesh(G.cyl(.08, .08, .12, 14), glowMat('#7fdcff'), [s * .47, -.02, 0], h).rotation.z = 1.57; } }
    if (k === 'antenas') for (const s of [-1, 1]) { mesh(G.cyl(.018, .018, .36, 6), lam('#191430'), [s * .18, .55, 0], h).rotation.z = -s * .3; mesh(G.sph(.07), glowMat('#ff7fc0'), [s * .24, .74, 0], h); }
    if (k === 'laurel') { for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, a = .35 + (i >> 1) * .36; const f = mesh(G.oct(.11), lam(i % 4 < 2 ? '#ffd36a' : '#ffe9a0'), [s * Math.sin(a) * .47, .24 + (i >> 1) * .012, Math.cos(a) * .47], h, [.5, 1.5, .8]); f.rotation.set(.5, s * a, s * .7); } mesh(G.sph(.06), glowMat('#ff5fa8'), [0, .26, .47], h); }
    if (k === 'corona') { mesh(G.tor(.33, .035, 8, 24), lam('#ffe9b0'), [0, .36, -.02], h).rotation.x = 1.5; const m = mesh(G.tor(.16, .045, 8, 18, 4.2), glowMat('#fff0c0'), [0, .64, 0], h); m.rotation.z = -.5; const g = halo('#ffe27a', 1.1, .5); g.position.y = .64; h.add(g); }
  }
  extras(l, r1, r2, h, b) {
    const k = l.acc, oro = lam('#ffd36a'), claro = lam('#fff1f8'), ink = lam('#191430'), v = l.lentes, c = l.cuello, e = l.espalda;
    if (k === 'gorra') { mesh(new THREE.SphereGeometry(.475, 22, 10, 0, Math.PI * 2, 0, Math.PI * .42), r1, [0, .1, -.03], h).rotation.x = -.12; mesh(G.cyl(.3, .3, .04, 18), r2, [0, .24, .4], h, [1, 1, .8]).rotation.x = .12; mesh(G.sph(.045, 8, 6), r2, [0, .57, -.05], h); }
    if (k === 'gorro') { mesh(new THREE.SphereGeometry(.48, 22, 10, 0, Math.PI * 2, 0, Math.PI * .45), r1, [0, .1, -.04], h, [1, 1.12, 1]).rotation.x = -.18; const a = mesh(G.tor(.45, .075, 8, 24), r2, [0, .19, -.05], h); a.rotation.x = 1.38; mesh(G.ico(.13, 1), claro, [0, .68, -.12], h); }
    if (k === 'boina') { const a = mesh(G.sph(.44, 20, 12), r1, [.1, .38, -.05], h, [1.12, .36, 1.1]); a.rotation.z = -.22; mesh(G.cyl(.02, .03, .1, 6), r1, [.13, .58, -.05], h); }
    if (k === 'copa') { mesh(G.cyl(.52, .52, .04, 24), ink, [0, .36, -.04], h); mesh(G.cyl(.34, .3, .46, 22), ink, [0, .6, -.04], h); mesh(G.cyl(.312, .306, .09, 22), r1, [0, .43, -.04], h); }
    if (k === 'paja') { mesh(G.cyl(.72, .76, .05, 26), lam('#f3d58a'), [0, .31, -.05], h).rotation.x = -.1; mesh(G.sph(.36, 18, 12), lam('#f3d58a'), [0, .36, -.05], h, [1, .75, 1]); mesh(G.tor(.35, .045, 8, 22), r1, [0, .37, -.05], h).rotation.x = 1.5; }
    if (k === 'flores') for (let i = 0; i < 11; i++) { const a = i * .571, q = [Math.sin(a) * .44, .27 + Math.cos(a) * -.03, Math.cos(a) * .43 - .02], f = ['#ff7fc0', '#ffd36a', '#b9a6ff', '#ffffff'][i % 4]; for (let j = 0; j < 5; j++) mesh(G.sph(.042, 7, 5), lam(f), [q[0] + Math.cos(j * 1.257) * .055 * Math.cos(a), q[1] + Math.sin(j * 1.257) * .055, q[2] - Math.cos(j * 1.257) * .055 * Math.sin(a)], h); mesh(G.sph(.032, 6, 5), oro, [q[0] * 1.06, q[1], q[2] * 1.06], h); }
    if (k === 'orejas' || k === 'conejo') for (const s of [-1, 1]) { if (k === 'orejas') { mesh(G.cone(.15, .3, 4), r1, [s * .26, .48, 0], h).rotation.set(0, .78, -s * .3); mesh(G.cone(.08, .19, 4), lam('#ff9ec4'), [s * .26, .46, .06], h).rotation.set(0, .78, -s * .3); } else { mesh(G.cap(.09, .42), claro, [s * .17, .74, -.02], h, [1, 1, .6]).rotation.z = -s * .16; mesh(G.cap(.045, .34), lam('#ff9ec4'), [s * .17, .74, .035], h, [1, 1, .6]).rotation.z = -s * .16; } }
    if (k === 'lazo') { for (const s of [-1, 1]) mesh(G.cone(.15, .26, 10), r1, [s * .15, .52, .06], h, [1, 1, .55]).rotation.z = s * 1.57; mesh(G.sph(.07, 10, 8), r2, [0, .52, .07], h); }
    if (k === 'vincha') { const a = mesh(G.tor(.43, .055, 8, 26), r1, [0, .2, -.02], h, [1, 1, 1.4]); a.rotation.x = 1.45; }
    if (k === 'mago') { mesh(G.cyl(.62, .66, .05, 24), lam('#34207a'), [0, .31, -.04], h); const a = mesh(G.cone(.38, .95, 18), lam('#34207a'), [0, .78, -.08], h); a.rotation.x = -.14; mesh(G.tor(.36, .045, 8, 20), oro, [0, .37, -.04], h).rotation.x = 1.57; for (const [x, y, z] of [[.14, .6, .22], [-.16, .72, .13], [.04, .92, .04]]) mesh(G.oct(.05), glowMat('#ffe27a'), [x, y, z], h); }
    if (k === 'perla') { mesh(G.tor(.44, .025, 8, 28), oro, [0, .25, -.02], h).rotation.x = 1.4; for (let i = -3; i < 4; i++) mesh(G.sph(.075 - Math.abs(i) * .011, 12, 9), glowMat(i ? '#f4fbff' : '#8fe8ff'), [Math.sin(i * .3) * .45, .37 - Math.abs(i) * .035, Math.cos(i * .3) * .43 - .02], h); }
    if (v && v !== 'nada') {
      const M = v === 'gafas' ? oro : ink; if (v !== 'monoculo' && v !== 'antifaz') mesh(G.box(.1, .025, .02), M, [0, .03, .42], h);
      for (const s of [-1, 1]) {
        if (v === 'gafas') mesh(G.tor(.115, .022, 8, 20), oro, [s * .16, .02, .41], h); if (v === 'sol') mesh(G.cyl(.125, .125, .035, 20), lam('#191430'), [s * .16, .02, .41], h).rotation.x = 1.57;
        if (v === 'cuadradas') { for (const y of [-.09, .13]) mesh(G.box(.23, .028, .03), r2, [s * .16, y, .41], h); for (const x of [-.11, .11]) mesh(G.box(.028, .23, .03), r2, [s * .16 + x, .02, .41], h); }
        if (v === 'corazones') { for (const q of [-1, 1]) mesh(G.sph(.075, 12, 8), glowMat('#ff4f92'), [s * .16 + q * .052, .05, .41], h, [1, 1, .35]); mesh(G.cone(.12, .15, 12), glowMat('#ff4f92'), [s * .16, -.045, .41], h, [1, 1, .3]).rotation.x = Math.PI; }
        if (v === 'antifaz') { mesh(G.tor(.105, .045, 8, 18), r1, [s * .16, .02, .39], h, [1.12, 1, .6]); mesh(G.cone(.07, .2, 6), r1, [s * .33, .13, .3], h, [1, 1, .5]).rotation.z = -s * .9; }
        if (v !== 'monoculo') mesh(G.box(.02, .025, .4), v === 'antifaz' ? r1 : M, [s * .36, .04, .2], h).rotation.y = -s * .35;
      }
      if (v === 'monoculo') { mesh(G.tor(.125, .024, 8, 22), oro, [.16, .02, .41], h); for (let i = 0; i < 6; i++) mesh(G.sph(.014, 6, 5), oro, [.29 + i * .012, -.04 - i * .05, .36 - i * .015], h); const x = halo('#d3b4ff', .5, .5); x.position.set(.16, .02, .46); h.add(x); }
    }
    if (c === 'bufanda') { mesh(G.tor(.24, .095, 8, 18), r2, [0, 1.12, 0], b).rotation.x = 1.57; mesh(G.box(.15, .5, .07), r2, [.15, .88, .3], b).rotation.z = .12; }
    if (c === 'collar') for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; mesh(G.sph(.04, 8, 6), glowMat(['#ff7fc0', '#ffe27a', '#7fdcff'][i % 3]), [Math.sin(a) * .25, 1.02 - Math.cos(a) * .07, Math.cos(a) * .26], b); }
    if (c === 'corbatin') { for (const s of [-1, 1]) mesh(G.cone(.075, .13, 8), r1, [s * .08, 1.04, .26], b, [1, 1, .6]).rotation.z = s * 1.57; mesh(G.sph(.035, 8, 6), oro, [0, 1.04, .28], b); }
    if (c === 'medalla') { for (const s of [-1, 1]) mesh(G.box(.045, .26, .02), r1, [s * .055, .95, .27], b).rotation.z = -s * .4; mesh(G.cyl(.085, .085, .03, 18), oro, [0, .8, .295], b).rotation.x = 1.57; }
    if (c === 'panuelo') { mesh(G.tor(.22, .06, 8, 18), r1, [0, 1.1, 0], b).rotation.x = 1.57; mesh(G.cone(.17, .24, 3), r1, [0, .98, .24], b, [1, 1, .3]).rotation.x = Math.PI; }
    if (e === 'mochila') { mesh(G.box(.42, .46, .22), r1, [0, .86, -.34], b); mesh(G.box(.3, .2, .08), r2, [0, .76, -.48], b); mesh(G.cap(.08, .34), r2, [0, 1.14, -.33], b).rotation.z = 1.57; }
    if (e === 'guitarra') { const g = new THREE.Group(); g.position.set(0, .82, -.34); g.rotation.z = .7; b.add(g); mesh(G.sph(.22, 14, 10), lam('#c0572b'), [0, -.18, 0], g, [1, 1, .32]); mesh(G.sph(.165, 14, 10), lam('#c0572b'), [0, .06, 0], g, [1, 1, .4]); mesh(G.box(.07, .6, .05), lam('#5b3322'), [0, .44, -.01], g); mesh(G.box(.13, .15, .05), r1, [0, .78, -.01], g); mesh(G.cyl(.07, .07, .03, 14), ink, [0, -.05, -.07], g).rotation.x = 1.57; }
    if (e === 'globo') { mesh(G.cyl(.008, .008, 1.3, 4), claro, [.32, 1.5, -.3], b); mesh(G.sph(.28, 16, 12), r1, [.32, 2.35, -.3], b, [1, 1.18, 1]); mesh(G.cone(.05, .08, 6), r1, [.32, 2.0, -.3], b); }
    this.alas = []; if (e === 'mariposa' || e === 'sol') for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .06, .95, -.27); b.add(g); if (e === 'mariposa') { mesh(G.sph(.3, 14, 10), r1, [s * .34, .22, 0], g, [1.05, 1.2, .12]); mesh(G.sph(.2, 12, 8), r2, [s * .26, -.2, 0], g, [1, 1.1, .14]); mesh(G.sph(.1, 10, 8), glowMat('#fff1f8'), [s * .4, .26, -.02], g, [1, 1, .5]); } else for (let i = 0; i < 5; i++) { const q = mesh(G.cap(.055, .5 - i * .06), glowMat(['#fff0b8', '#ffd36a', '#ffb03a', '#ff8a3d', '#ff5fa8'][i]), [s * (.34 - i * .02), .3 - i * .14, 0], g, [1, 1, .5]); q.rotation.z = -s * (.75 + i * .28); } this.alas.push([g, s]); }
    this.orbita = null; if (e === 'constelacion') { const g = this.orbita = new THREE.Group(); g.position.y = 1.05; b.add(g); for (let i = 0; i < 7; i++) { const a = i * .898, m = mesh(G.oct(.06), glowMat(['#e6eaff', '#b9c4ff', '#ffe27a'][i % 3]), [Math.cos(a) * .8, Math.sin(i * 2.1) * .4, Math.sin(a) * .8], g), q = halo('#b9c4ff', .5, .6); m.add(q); } }
  }
  gesture(k) { this.emote = k; this.t = 0; }
  update(dt, { speed = 0, air = false, vy = 0, beat = 0, sleepy = false } = {}) {
    this.phase += dt * (3 + speed * 1.75); this.t += dt;
    const w = Math.min(1, speed / 3.5), s = Math.sin(this.phase), [L, R] = this.arms, [l, r] = this.legs, b = this.body, k = Math.min(1, dt * 14);
    let aL = s * .85 * w, aR = -aL, zL = -.12, zR = .12, by = Math.abs(Math.cos(this.phase)) * .07 * w + Math.sin(this.phase * .8) * .012 * (1 - w), ry = 0, rz = 0, rx = 0;
    l.rotation.x = -s * .95 * w; r.rotation.x = s * .95 * w;
    if (air) { l.rotation.x = -.5; r.rotation.x = .35; zL = -1 - (vy < 0 ? .6 : 0); zR = -zL; }
    if (this.emote) {
      const t = this.t;
      if (this.emote === 'saludo') { zR = 2.5 + Math.sin(t * 12) * .35; rz = Math.sin(t * 6) * .04; }
      if (this.emote === 'giro') { ry = Math.min(1, t / 1.1) * Math.PI * 4; zL = -1.5; zR = 1.5; by += Math.sin(Math.min(1, t / 1.1) * Math.PI) * .5; }
      if (this.emote === 'baile') { rz = Math.sin(t * 7) * .16; by += Math.abs(Math.sin(t * 7)) * .14; zL = -1.4 - Math.sin(t * 7) * .9; zR = 1.4 - Math.sin(t * 7) * .9; ry = Math.sin(t * 3.5) * .5; }
      if (this.emote === 'festejo') { by += Math.abs(Math.sin(t * 8)) * .4; zL = -2.6; zR = 2.6; }
      if (this.emote === 'aplauso') { const q = Math.abs(Math.sin(t * 11)); aL = aR = -1.35; zL = .15 + q * .4; zR = -.15 - q * .4; by += q * .04; }
      if (this.emote === 'reverencia') { rx = Math.sin(Math.min(1, t / 1.8) * Math.PI) * .75; zL = -1.1; aR = -.9; }
      if (this.emote === 'robot') { const q = Math.floor(t * 4); aL = [-1.57, 0, -1.57, -.8][q % 4]; aR = [0, -1.57, -.8, -1.57][q % 4]; ry = [-.4, 0, .4, 0][q % 4]; }
      if (this.emote === 'pose') { zL = -2.7; zR = .9; rz = -.12; ry = .35; }
      if (this.emote === 'molino') { by += Math.sin(Math.min(1, t / 1) * Math.PI) * .9; rx = Math.min(1, t) * Math.PI * 2; zL = -.6; zR = .6; }
      if (t > (this.emote === 'baile' || this.emote === 'robot' ? 4 : 2) || (speed > .5 && t > .2)) this.emote = null;
    }
    L.rotation.x = lerp(L.rotation.x, aL, k); R.rotation.x = lerp(R.rotation.x, aR, k); L.rotation.z = lerp(L.rotation.z, zL, k); R.rotation.z = lerp(R.rotation.z, zR, k);
    b.position.y = by; b.rotation.y = ry; b.rotation.z = rz; b.rotation.x = w * .08 + rx; this.head.rotation.x = sleepy ? .3 + Math.sin(this.t * 1.5) * .1 : -w * .05;
    this.alas.forEach(([g, s]) => { g.rotation.y = s * (.35 + Math.sin(this.t * (air ? 16 : 4)) * (air ? .5 : .22)); }); if (this.orbita) this.orbita.rotation.y = this.t * .5;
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
