import { THREE, S, U, G, Builder, solid, always, wakeable, lam, glowMat, halo, mesh, rng, clamp, smooth, lerp, awakeAt } from './core.js';
import { NPC, lumino, gigante, Vocal } from './avatar.js';
import { MUNDOS } from './story.js';

const ZONES = [[0, 0, 13, .6], [-42, -4, 12, 1], [42, 14, 15, 1], [30, -38, 7, 1.6], [0, 24, 5, .6], [-36, 40, 5, 7]];
export const PATHS = [[0, 24, 0, 0], [0, 0, -30, -3], [0, 0, 32, 12], [6, -6, 28, -33], [-8, 8, -32, 35]];
const seg = (x, z, [a, b, c, d]) => { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a - dx * t, z - b - dz * t); };
const bump = (x, z, a, b, r, h) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));
export function height(x, z) {
  let y = .7 + Math.sin(x * .09 + 1) * Math.cos(z * .075) * 1.1 + Math.sin(x * .21 + z * .17) * .35;
  y += bump(x, z, -36, 40, 13, 6) + bump(x, z, 4, -62, 15, 3) + bump(x, z, 58, -24, 11, 4) + bump(x, z, -22, -34, 8, -3.4);
  for (const [a, b, r, h] of ZONES) y = lerp(y, h, smooth(r + 8, r, Math.hypot(x - a, z - b)));
  const e = Math.hypot(x, z) - 68; return e > 0 ? y - e * e * .11 : y;
}
export const ECO_POS = [[0, 1.6, -8], [-22, 0, -34], [-13, 7.2, -17], [-41, 0, 45], [50, 15.4, 53], [12, 0, -58], [58, 0, -24], [-60, 0, -22], [-8, 0, -56], [6, 0, 36]];

export function buildWorld(scene) {
  const W = { cols: [], npcs: {}, lum: [], voc: [], bounce: [], R: rng(7) }, R = W.R;
  const y = height, solidCyl = (x, z, r, top = 99, bottom = -99) => { const c = { x, z, r, top, bottom }; W.cols.push(c); return c; };

  /* Cielo con los otros mundos a la vista */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uCol: W.aurora = { value: new THREE.Color('#ff5fa8') }, uAur: W.aur = { value: .15 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float uTime,uAur;uniform vec3 uCol;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){vec3 n=normalize(d);float y=n.y;
        vec3 c=mix(vec3(.98,.42,.62),vec3(.42,.2,.66),smoothstep(-.04,.2,y));c=mix(c,vec3(.09,.06,.28),smoothstep(.12,.5,y));c=mix(c,vec3(.02,.015,.09),smoothstep(.45,1.,y));
        c+=vec3(1.,.55,.4)*pow(max(0.,dot(n,normalize(vec3(-.75,.06,-.55)))),24.)*.7;
        vec3 g=floor(n*150.);float s=step(.9965,h(g))*smoothstep(.12,.5,y);c+=s*(.5+.5*sin(uTime*2.+h(g+3.)*40.));
        float a=atan(n.z,n.x),w=sin(a*5.+uTime*.12+sin(a*11.-uTime*.2)*.6);float b=.8*smoothstep(.16,0.,abs(y-.42-w*.07))*(.6+.4*sin(a*60.+uTime));c+=uCol*b*uAur;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; scene.add(sky); W.sky = sky;
  W.moons = MUNDOS.slice(1).map(([n, c], i) => {
    const g = new THREE.Group(), a = -2.35 + i * .52, r = 330, m = new THREE.MeshLambertMaterial({ color: c, fog: false, flatShading: true });
    g.position.set(Math.cos(a) * r, 95 + [30, 78, 22, 66][i], Math.sin(a) * r); g.add(new THREE.Mesh(G.ico([20, 15, 24, 13][i], 3), m));
    if (i !== 2) { const t = new THREE.Mesh(G.tor([32, 23, 0, 21][i], .7, 4, 60), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: .7 })); t.rotation.set(1.2, .3 * i, 0); g.add(t); }
    else { const h = halo(c, 90, .45); h.material.fog = false; g.add(h); } scene.add(g); return g;
  });

  /* Terreno */
  const tg = new THREE.PlaneGeometry(SZ, SZ, 116, 116).rotateX(-Math.PI / 2), p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i), p.getZ(i)));
  const t2 = tg.toNonIndexed(), tp = t2.attributes.position, tc = new Float32Array(tp.count * 3), C = new THREE.Color(), D = new THREE.Color();
  for (let i = 0; i < tp.count; i += 3) {
    const x = (tp.getX(i) + tp.getX(i + 1) + tp.getX(i + 2)) / 3, z = (tp.getZ(i) + tp.getZ(i + 1) + tp.getZ(i + 2)) / 3, h = y(x, z), r = Math.hypot(x, z);
    const n = Math.sin(x * .13) * Math.sin(z * .11 + 2) + (R() - .5) * .35; C.set('#3d6fe0').lerp(D.set('#6a4fd8'), smooth(-.5, .5, n)); if (n > .55) C.lerp(D.set('#d565c0'), .55);
    if (Math.min(...PATHS.map(q => seg(x, z, q))) < 1.7) C.set('#ffc2dc').offsetHSL(0, 0, (R() - .5) * .04);
    if (r < 13.5) C.set('#8f6bff'); if (h < -.7 || r > 66) C.set('#ffb48f').lerp(D.set('#e0709a'), R() * .5);
    if (r > 74) C.set('#5b3b8f'); for (let k = 0; k < 3; k++) { tc[(i + k) * 3] = C.r; tc[(i + k) * 3 + 1] = C.g; tc[(i + k) * 3 + 2] = C.b; }
  }
  t2.setAttribute('color', new THREE.BufferAttribute(tc, 3)); t2.computeVertexNormals(); const ter = new THREE.Mesh(t2, solid); ter.receiveShadow = true; scene.add(ter);

  /* Mar de nubes y laguna */
  const cl = new THREE.InstancedMesh(G.ico(7, 1), new THREE.MeshLambertMaterial({ color: '#8a63c9', flatShading: true }), 150), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = (a, b, c) => new THREE.Vector3(a, b, c);
  for (let i = 0; i < 150; i++) { const a = R() * 6.28, r = 82 + R() * R() * 130, s = 1 + R() * 1.7; cl.setMatrixAt(i, M.compose(V(Math.cos(a) * r, -15 - R() * 5, Math.sin(a) * r), Q, V(s * 1.5, s * .6, s * 1.3))); } scene.add(cl);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(400, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6d3f9e' })); sea.position.y = -17; scene.add(sea);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(9.5, 28).rotateX(-Math.PI / 2), wakeable(new THREE.MeshLambertMaterial({ color: '#7fe0ff', transparent: true, opacity: .72 }))); pond.position.set(-22, -.75, -34); scene.add(pond);

  /* Hierba y flores que crecen al despertar */
  const free = (x, z, m = 0) => Math.hypot(x, z) > 13.5 + m && Math.hypot(x, z) < 67 && y(x, z) > -.5 && PATHS.every(q => seg(x, z, q) > 2 + m) && !(Math.abs(x + 42) < 10 + m && Math.abs(z + 4) < 8 + m) && !(Math.abs(x - 42) < 13 + m && Math.abs(z - 16) < 9 + m) && Math.hypot(x - 30, z + 38) > 6 + m && Math.hypot(x, z - 24) > 3 + m && Math.hypot(x + 36, z - 40) > 4 + m;
  const grow = pw => `#ifdef USE_INSTANCING
    vec2 ig=(instanceMatrix*vec4(0.,0.,0.,1.)).xz; float gk=max(texture2D(uMask,ig/${SZ}.+.5).r,uAll);
    transformed*=${pw}; transformed.x+=sin(uTime*1.6+ig.x*.4+ig.y*.3)*.16*transformed.y;
    #endif`;
  const gr = new Builder(); for (let i = 0; i < 3; i++) gr.add(G.cone(.07, .55, 3), ['#54a8ff', '#7f7bff', '#4fd0e8'][i], [(i - 1) * .16, .26, (i % 2) * .12], [0, i, (i - 1) * .25]);
  const scatter = (geo, mat, n, mk) => { const im = new THREE.InstancedMesh(geo, mat, n); let k = 0, g = 0; while (k < n && g++ < n * 8) { const a = R() * 6.28, r = Math.sqrt(R()) * 67, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z)) continue; const s = mk(); im.setMatrixAt(k++, M.compose(V(x, y(x, z) - .03, z), Q.setFromEuler(E.set(0, R() * 6, 0)), V(s, s, s))); } im.count = k; im.frustumCulled = false; scene.add(im); return im; };
  W.grass = scatter(gr.geo(), wakeable(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), grow('vec3(1.,mix(.25,1.,gk),1.)')), 7000, () => .6 + R() * .8);
  [['#ff7fc0', '#ffe27a'], ['#fff1f8', '#ff9ad5'], ['#ffd36a', '#ff7a5c']].forEach(([a, b]) => { const f = new Builder().add(G.cyl(.025, .03, .5, 3), '#4fd0b8', [0, .25, 0]); for (let i = 0; i < 5; i++) { const t = i * 1.257; f.add(G.oct(.15), a, [Math.cos(t) * .16, .52, Math.sin(t) * .16], [0, 0, 0], [1, .45, 1]); } f.add(G.oct(.12), b, [0, .57, 0]); scatter(f.geo(), wakeable(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), grow('smoothstep(.45,.95,gk)')), 420, () => .7 + R() * .8); });

  /* Vegetación: árboles-lazo, coral de aire y cristales */
  const B = new Builder(), nearVoice = (x, z) => [[-26, -24], [16, 32], [-31, 9], [-41, 45], [12, -58], [58, -24], [-60, -22], [-8, -60], [6, 36], [-13, -17]].some(([a, b]) => Math.hypot(x - a, z - b) < 6);
  let made = 0; for (let g = 0; g < 900 && made < 78; g++) {
    const a = R() * 6.28, r = 15 + Math.sqrt(R()) * 50, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 1.4) || nearVoice(x, z) || W.cols.some(c => Math.hypot(c.x - x, c.z - z) < 4)) continue; made++;
    const h = y(x, z), k = made % 4, s = .8 + R() * .7, pal = [['#ff7fc0', '#ff5fa8'], ['#8f6bff', '#6f4df0'], ['#5cc8ff', '#38a4f0']][(R() * 3) | 0];
    if (k < 2) { let px = x, pz = z; for (let i = 0; i < 4; i++) { B.add(G.cyl(.2 * s - i * .03, .26 * s - i * .03, 1.15 * s, 6), '#5a3a8a', [px, h + (.5 + i) * s, pz], [0, 0, Math.sin(i + a) * .15]); px += Math.sin(i + a) * .16; } for (let i = 0; i < 3; i++) B.add(G.cyl((1.75 - i * .45) * s, (2 - i * .45) * s, .55 * s, 8), pal[i % 2], [px + i * .15, h + (3.7 + i * .85) * s, pz], [.1 * Math.sin(a + i), i, .12 * Math.cos(i * 2 + a)]); solidCyl(x, z, .55); }
    else if (k === 2) { for (let i = 0; i < 6; i++) { const t = i * 1.05, l = (1.2 + R() * 1.6) * s; B.add(G.cyl(.09, .17, l, 5), pal[0], [x + Math.cos(t) * .45, h + l / 2, z + Math.sin(t) * .45], [Math.sin(t) * .35, 0, -Math.cos(t) * .35]); B.add(G.ico(.27 * s), pal[1], [x + Math.cos(t) * (.45 + l * .17), h + l, z + Math.sin(t) * (.45 + l * .17)]); } solidCyl(x, z, .8, h + 2); }
    else { for (let i = 0; i < 4; i++) B.add(G.oct(.5 * s), i % 2 ? '#a9e8ff' : '#d3b4ff', [x + Math.cos(i * 1.7) * .5, h + .6 * s, z + Math.sin(i * 1.7) * .5], [Math.sin(i) * .4, i, Math.cos(i) * .4], [.7, 1.8 + R(), .7]); solidCyl(x, z, .9, h + 1.4); }
  }

  /* Casas: cada una con forma de instrumento distinto */
  const houses = [[-13, -17, 0], [14, 20, 1], [-19, 12, 2], [20, -14, 1], [12, -22, 2], [-15, 26, 0]];
  houses.forEach(([x, z, k], i) => {
    const h = y(x, z) - .2, c = ['#ff9ad0', '#7fc6ff', '#b6a0ff'][i % 3], d = ['#8f3f9e', '#3a3fae', '#d9447f'][i % 3], f = Math.atan2(-x, -z), dx = Math.sin(f), dz = Math.cos(f);
    if (k === 0) { B.add(G.cyl(3, 3.3, 4.6, 10), c, [x, h + 2.3, z]).add(G.cyl(3.4, 3.4, .5, 10), d, [x, h + 4.8, z]).add(G.cyl(2.9, 2.9, .3, 10), '#fff1f8', [x, h + 5.1, z]); for (let j = 0; j < 10; j++) B.add(G.cyl(.07, .07, 4.6, 4), d, [x + Math.cos(j * .628) * 3.25, h + 2.4, z + Math.sin(j * .628) * 3.25]); solidCyl(x, z, 3.3, h + 5.25); }
    if (k === 1) { B.add(G.cyl(2.3, 3, 3.6, 7), c, [x, h + 1.8, z]).add(G.cone(3.4, 3.8, 7), d, [x, h + 5.3, z]); for (let j = 0; j < 4; j++) B.add(G.cyl(.22, .22, 1.4 + j * .5, 6), '#ffd36a', [x - 1 + j * .6, h + 6 + j * .25, z - dz * 1.2]); solidCyl(x, z, 2.9, h + 3.6); }
    if (k === 2) { B.add(G.ico(3, 1), c, [x, h + 2.3, z], [0, i, 0], [1, .95, 1]).add(G.tor(2.2, .35, 6, 14), d, [x, h + 4.4, z], [1.57, 0, 0]).add(G.cyl(1.2, 2, .9, 9), d, [x, h + 5.2, z]); solidCyl(x, z, 2.9, h + 5.5); }
    const o = k === 0 ? 3.15 : k === 1 ? 2.75 : 2.6; B.add(G.cyl(.85, .85, .25, 12), '#34207a', [x + dx * o, h + 1.2, z + dz * o], [1.57, 0, -f]).add(G.box(1.7, 1.2, .25), '#34207a', [x + dx * o, h + .6, z + dz * o], [0, f, 0]);
    for (const s of [-1, 1]) B.add(G.cyl(.36, .36, .2, 8), '#ffe9a0', [x + dx * (o - .3) + dz * s * 1.6, h + 2.7, z + dz * (o - .3) - dx * s * 1.6], [1.57, 0, -f]);
  });

  /* El Diapasón */
  B.add(G.cyl(3.4, 4, .6, 12), '#6a4fd8', [0, .7, 0]).add(G.cyl(2.4, 2.8, .5, 12), '#ff9ad0', [0, 1.2, 0]); solidCyl(0, 0, 2.5, 1.5); W.cols.push({ x: 0, z: 0, r: 3.6, top: 1.0, bottom: -9 }, { x: 0, z: 0, r: .8, top: 99, bottom: -9 });
  const fork = W.fork = new THREE.Group(); fork.position.y = 1.4; scene.add(fork); const fb = new Builder().add(G.cyl(.4, .5, 3.4, 8), '#e6dcff', [0, 1.7, 0]).add(G.tor(1.5, .42, 8, 18, Math.PI), '#e6dcff', [0, 5, 0], [0, 0, Math.PI]);
  for (const s of [-1, 1]) fb.add(G.cyl(.42, .42, 7, 8), '#e6dcff', [s * 1.5, 8.4, 0]); fork.add(fb.mesh(solid));
  W.lights = ['#ff5fa8', '#5cc8ff', '#ffe27a'].map((c, i) => { const g = new THREE.Group(); g.position.set([-1.5, 1.5, 0][i], [12.6, 12.6, 9][i], 0); mesh(G.ico(.55, 1), glowMat(c), [0, 0, 0], g); g.add(halo(c, 5, .8)); g.visible = false; fork.add(g); return g; });
  for (let i = 6; i > 0; i--) B.add(G.cyl(i * 2.05, i * 2.05, .1, 48), i % 2 ? '#ffd0e4' : '#f59ac6', [0, .585 + (6 - i) * .012, 0]);
  /* Portal de Aquora */
  B.add(G.tor(3, .5, 7, 20), '#7fc6ff', [0, 4, -11.5]).add(G.cyl(3.4, 3.8, .5, 10), '#5a7bf0', [0, .75, -11.5]).add(G.cyl(.7, .9, 1, 6), '#ff9ad0', [-2.6, 1.3, -11.5]).add(G.cyl(.7, .9, 1, 6), '#ff9ad0', [2.6, 1.3, -11.5]); solidCyl(-3.1, -11.5, .9); solidCyl(3.1, -11.5, .9); W.cols.push({ x: 0, z: -11.5, r: 3.4, top: 1, bottom: -9 });
  W.portal = new THREE.Mesh(new THREE.CircleGeometry(2.75, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...U, uOn: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uTime,uOn;void main(){float r=length(v)*2.,a=atan(v.y,v.x);float w=sin(a*3.+r*12.-uTime*2.5)*.5+.5;vec3 c=mix(vec3(.03,.1,.4),vec3(.25,.85,1.),w*w);c+=vec3(1.)*smoothstep(.93,1.,w)*.4;gl_FragColor=vec4(c,uOn*smoothstep(1.,.9,r)*.95);}' })); W.portal.position.set(0, 4, -11.5); scene.add(W.portal);

  /* Faro */
  { const x = -36, z = 44, h = y(x, z) - .4; for (let i = 0; i < 5; i++) B.add(G.cyl(2 - i * .22, 2.22 - i * .22, 2.2, 9), i % 2 ? '#fff1f8' : '#ff5fa8', [x, h + 1.1 + i * 2.2, z]); B.add(G.cyl(1.9, 1.5, .5, 9), '#34207a', [x, h + 11.2, z]).add(G.cone(1.7, 1.6, 9), '#34207a', [x, h + 14, z]); solidCyl(x, z, 2.3); mesh(G.cyl(.9, .9, 1.8, 10), glowMat('#ffe9a0'), [x, h + 12.3, z], scene); const g = halo('#ffe27a', 12, .6); g.position.set(x, h + 12.3, z); scene.add(g); W.beam = new THREE.Mesh(new THREE.ConeGeometry(4, 36, 14, 1, true).translate(0, -18, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); W.beam.position.set(x, h + 12.3, z); scene.add(W.beam); }

  /* Casa Imposible: la casa está al revés, apoyada en su techo */
  { const x = 30, z = -38, h = 1.6; B.add(G.cone(3.6, 3, 4), '#ff5fa8', [x, h + 1.4, z - 1], [Math.PI, .78, 0]).add(G.box(5, 4.4, 5), '#7f6bf0', [x, h + 5, z - 1], [.04, 0, .06]).add(G.box(5.6, .4, 5.6), '#ffd36a', [x, h + 7.3, z - 1], [.04, 0, .06]).add(G.box(1, .2, 2.4), '#ff9ad0', [x + 3.2, h + 5.5, z - .5], [0, 0, 1.2]).add(G.box(1, 1, .3), '#ffe9a0', [x - 1.3, h + 5.7, z + 1.55]).add(G.box(1, 1, .3), '#ffe9a0', [x + 1.3, h + 4.6, z + 1.6]); B.add(G.box(2.3, 3.4, .4), '#34207a', [x, h + 1.6, z + 2.2]).add(G.box(1.8, 2.9, .5), '#fff1f8', [x, h + 1.45, z + 2.25]).add(G.ico(.14), '#ff5fa8', [x + .6, h + 2.3, z + 2.55]); solidCyl(x, z - 1, 3); }

  /* Taller y pista */
  { const x = 42, z = 6, h = 1; B.add(G.box(9, 4, 5), '#5a7bf0', [x, h + 2, z - 1]).add(G.cyl(2.6, 2.6, 9.4, 10), '#ff9ad0', [x, h + 4, z - 1], [0, 0, 1.57]).add(G.box(3, 2.6, .3), '#34207a', [x, h + 1.3, z + 1.6]).add(G.tor(1.3, .3, 6, 10), '#ffd36a', [x + 3.2, h + 3.4, z + 1.7]).add(G.tor(.8, .25, 6, 8), '#ff5fa8', [x + 1.4, h + 4.3, z + 1.7]).add(G.cyl(.6, .8, 3.5, 7), '#fff1f8', [x - 3, h + 7.2, z - 1.5]); W.cols.push({ box: 1, x, z: z - 1, hw: 4.7, hd: 2.7, top: h + 5, bottom: -9 });
    const T = 20, pl = (a, b, c = '#ffc2dc') => { B.add(G.box(b - a, 1.2, 3), c, [(a + b) / 2, 1.5, T]).add(G.box(b - a, .15, 3.3), '#8f6bff', [(a + b) / 2, .98, T]); W.cols.push({ box: 1, x: (a + b) / 2, z: T, hw: (b - a) / 2, hd: 1.5, top: 2.1, bottom: -9 }); };
    pl(32, 36); pl(38.6, 52.5); B.add(G.box(4.4, .12, .3), '#ff5c5c', [41.6, 2.15, T + 1.1]); for (const i of [0, 1, 2]) B.add(G.cyl(.14, .2, 2, 5), '#34207a', [40.3 + i * 1.3, 3, T - 2.1]).add(G.box(1, .22, .1), '#fff1f8', [40.3 + i * 1.3, 4, T - 1.95], [0, 0, .5]).add(G.box(.22, 1, .1), '#fff1f8', [40.3 + i * 1.3, 4, T - 1.95], [0, 0, .5]);
    for (let i = 0; i < 6; i++) { const o = G.tor(1.75, .3, 6, 12, Math.PI); B.add(o, i % 2 ? '#3a2a7a' : '#4b38a0', [45.3 + i * .75, 2, T], [0, 1.57, 0]); } mesh(G.cyl(.18, .26, 1.6, 7), lam('#34207a'), [51.3, 2.9, T], scene); W.lamp = mesh(G.ico(.45, 1), new THREE.MeshBasicMaterial({ color: '#4a4170' }), [51.3, 4, T], scene); W.lampH = halo('#ffe27a', 7, 0); W.lampH.position.set(51.3, 4, T); scene.add(W.lampH); }

  /* Islotes que flotan */
  [[41, 34, 3.2, 1.7], [45, 38, 5.6, 1.6], [42, 43, 8, 1.6], [47, 46, 10.4, 1.6], [50, 53, 13.4, 4]].forEach(([x, z, t, r], i) => { t += height(41, 34) - .6; B.add(G.cyl(r, r * .75, .7, 8), i === 4 ? '#6a4fd8' : '#ff9ad0', [x, t - .35, z]).add(G.cone(r * .75, r * 1.5, 7), '#5a3a8a', [x, t - .7 - r * .75, z], [Math.PI, 0, 0]); solidCyl(x, z, r, t, t - 1.2); if (i === 4) { W.isle = t; B.add(G.tor(1.6, .22, 6, 14, Math.PI), '#ffd36a', [x, t, z + 1.6]); } });

  /* Hongos tambor */
  [[-9, -13], [22, 30], [-46, 14], [-14, -50], [36, -18], [-26, 24]].forEach(([x, z], i) => { const h = y(x, z), g = new Builder().add(G.cyl(.32, .45, .9, 7), '#fff1f8', [0, .4, 0]).add(G.sph(1.15, 12, 6), ['#ff5fa8', '#5cc8ff', '#a48bff'][i % 3], [0, .85, 0], [0, 0, 0], [1, .5, 1]).add(G.ico(.18), '#fff1f8', [.4, 1.33, .2], [0, 0, 0], [1, .4, 1]).add(G.ico(.14), '#fff1f8', [-.4, 1.33, -.2], [0, 0, 0], [1, .4, 1]).mesh(solid); g.position.set(x, h, z); scene.add(g); const c = solidCyl(x, z, 1.15, h + 1.35); c.bounce = i; c.mesh = g; W.bounce.push(c); });

  /* Secretos */
  { const [x, , z] = ECO_POS[5], h = y(x, z); W.plate = new Builder().add(G.cyl(2, 2.2, .7, 10), '#8f94c4', [0, .1, 0]).add(G.tor(1.4, .12, 5, 16), '#a48bff', [0, .47, 0], [1.57, 0, 0]).mesh(solid); W.plate.position.set(x, h, z); scene.add(W.plate); W.plateCol = solidCyl(x, z, 2, h + .45); }
  { const [x, , z] = ECO_POS[6], h = y(x, z); for (let i = 0; i < 7; i++) { const a = -.6 + i * .72; B.add(G.ico(1.5, 0), i % 2 ? '#6067ad' : '#7f86c9', [x + Math.cos(a) * 3, h + 1.1, z + Math.sin(a) * 3], [i, i, 0], [1, 1.9, 1]); solidCyl(x + Math.cos(a) * 3, z + Math.sin(a) * 3, 1.2); } B.add(G.ico(3.2, 0), '#6067ad', [x, h + 4.2, z], [.3, 0, 0], [1, .4, 1]); W.shadow = new THREE.Mesh(G.ico(2.1, 2), new THREE.MeshBasicMaterial({ color: '#05030f', transparent: true, opacity: .97 })); W.shadow.position.set(x, h + 1.3, z); scene.add(W.shadow); W.shadowCol = solidCyl(x, z, 2.1); }
  { const [x, , z] = ECO_POS[7], h = y(x, z); B.add(G.cyl(1.3, 1.6, .7, 8), '#6067ad', [x - 2, h + .2, z]).add(G.cyl(.7, 1.1, 2.4, 7), '#9aa0dc', [x - 2, h + 1.7, z]).add(G.ico(.95, 1), '#9aa0dc', [x - 2, h + 3.5, z]).add(G.tor(.7, .25, 6, 12), '#ff9ad0', [x - 2, h + 3.6, z + 1], [0, .2, 0]).add(G.tor(.7, .25, 6, 12), '#ff9ad0', [x - 2, h + 3.6, z - 1], [0, -.2, 0]); solidCyl(x - 2, z, 1.4); W.statue = new THREE.Vector3(x - 2, h, z); }
  scene.add(B.mesh(solid));

  /* Personajes */
  const npc = (n, x, z, f) => { const g = NPC[n](); g.position.set(x, y(x, z), z); g.rotation.y = f; scene.add(g); W.npcs[n] = g; solidCyl(x, z, .6); };
  npc('Nim', 3.2, 15, -.2); npc('Tula', -32, 1.5, 1.2); npc('Ovo', 35, 12.5, -.6); npc('Sereno', -32, 38, 2);
  [[7, 9], [-8, 7], [-10, -5], [9, -7], [16, 14], [-14, 19], [-29, -8], [35, -8], [30, 20], [-20, 36]].forEach(([x, z], i) => { const g = lumino(i); g.position.set(x, y(x, z), z); g.rotation.y = R() * 6; g.base = g.position.y; g.wake = 0; scene.add(g); W.lum.push(g); });
  const gi = W.giant = gigante(); gi.position.set(-8, y(-8, -60) - .4, -60); scene.add(gi); W.giantCol = solidCyl(-8, -60, 3.2);

  /* Objetos con voz */
  const voc = (id, b, v, x, z, name, opt) => { const o = new Vocal(id, b, v, [x, y(x, z), z], name, opt); if (id in S.voices) o.setVoice(S.voices[id]); scene.add(o.root); W.voc.push(o); if (id !== 'gigante') solidCyl(x, z, .7, y(x, z) + 1.6); return o; };
  voc('pez', new Builder().add(G.sph(.7, 12, 9), '#7fdcff', [0, .8, 0]).add(G.cone(.4, .6, 5), '#ff9ad0', [-.85, .8, 0], [0, 0, -1.57]).add(G.cone(.2, .4, 4), '#ff9ad0', [0, 1.55, 0]).add(G.ico(.1), '#1a1030', [.45, .95, .45]).add(G.ico(.1), '#1a1030', [.45, .95, -.45]).mesh(always), 'flota', -26, -24, 'pez globo');
  voc('ancla', new Builder().add(G.cyl(.14, .14, 1.7, 7), '#8f94c4', [0, 1, 0]).add(G.tor(.7, .14, 6, 14, Math.PI), '#8f94c4', [0, .85, 0], [0, 0, Math.PI]).add(G.tor(.25, .09, 6, 12), '#a48bff', [0, 2, 0]).add(G.box(.9, .15, .15), '#a48bff', [0, 1.6, 0]).mesh(always), 'pesa', 16, 32, 'ancla');
  voc('farol', new Builder().add(G.cyl(.35, .5, .3, 7), '#34207a', [0, .15, 0]).add(G.cyl(.3, .3, .8, 7), '#ffe9a0', [0, .7, 0]).add(G.cone(.5, .5, 7), '#34207a', [0, 1.35, 0]).mesh(always), 'brilla', -31, 33, 'farol', { gy: .8 });
  { const b = new Builder(); for (let i = 0; i < 6; i++) b.add(G.cyl(.05, .07, 1.6 + i * .1, 5), '#4fd0b8', [Math.cos(i) * .3, .8, Math.sin(i) * .3], [Math.sin(i) * .15, 0, Math.cos(i) * .15]).add(G.cap(.11, .3), '#ff9ad5', [Math.cos(i) * .45, 1.75 + i * .08, Math.sin(i) * .45]); voc('juncos', b.mesh(always), 'susurra', -31, 9, 'juncos'); }
  W.giantV = voc('gigante', new THREE.Group(), 'duerme', -4, -56.5, 'sueño de Bostezo', { oy: 1.6, r: 3 });

  /* Ecos */
  W.ecos = ECO_POS.map(([x, dy, z], i) => { const g = new THREE.Group(); g.position.set(x, i === 4 ? W.isle + 1.2 : y(x, z) + 1.2 + (dy ? dy - .9 : 0), z); if (i === 0) g.position.y = 2.3; if (i === 2) g.position.y = y(x, z) + 6; mesh(G.oct(.32), glowMat('#fff1f8'), [0, 0, 0], g, [1, 1.5, 1]); mesh(G.tor(.55, .035, 5, 20), glowMat('#ff9ad0'), [0, 0, 0], g).rotation.x = 1.3; g.add(halo('#ff9ad5', 2.8, .7)); g.visible = false; g.base = g.position.y; scene.add(g); return g; });

  /* La ballena de nube */
  { const b = new Builder().add(G.sph(5, 14, 10), '#b6a0ff', [0, 0, 0], [0, 0, 0], [2, .85, 1]).add(G.sph(4.6, 14, 8), '#ffd0e4', [.8, -.9, 0], [0, 0, 0], [1.85, .7, .9]).add(G.cone(2.2, 6, 6), '#b6a0ff', [-10.5, .8, 0], [0, 0, 1.45]).add(G.box(2.4, .5, 7), '#8f6bff', [-13.4, 1.4, 0], [0, 0, .3]); for (const s of [-1, 1]) b.add(G.box(2.6, .4, 5), '#8f6bff', [2, -2, s * 6], [s * .4, s * .4, 0]).add(G.ico(.45), '#1a1030', [7.6, .3, s * 2.9]); W.whale = new THREE.Group(); W.whale.add(b.mesh(always, false)); W.whale.visible = false; scene.add(W.whale); }
  return W;
}
const SZ = 160;
export function giantAwake(W) { return W.giantV.voice !== 'duerme'; }

export function updateWorld(W, dt, t, beat, P) {
  W.sky.position.set(P.x, 0, P.z); W.beam.rotation.y = t * .35; W.moons.forEach((m, i) => { m.rotation.y = t * .03 * (i + 1); });
  W.fork.rotation.z = Math.sin(t * 30) * .006 * (Object.keys(S.done).length) * beat; W.lights.forEach((l, i) => { l.visible = !!S.done[['jardin', 'casa', 'taller'][i]]; l.scale.setScalar(1 + beat * .2); });
  W.portal.material.uniforms.uOn.value = lerp(W.portal.material.uniforms.uOn.value, S.choice ? 1 : 0, dt);
  for (const v of W.voc) v.update(dt);
  W.lum.forEach((g, i) => { const on = awakeAt(g.position.x, g.position.z) > .5; g.wake = lerp(g.wake, on ? 1 : 0, dt * 2); const k = g.wake, d = S.compa?.corazon === 'tambor' ? 1.6 : 1; g.position.y = g.base + beat * .28 * k * d; g.scale.y = lerp(.86, 1, k) - beat * .05 * k; g.rotation.z = Math.sin(t * 5.2 + i) * .09 * k; g.eyes.forEach(e => { e.scale.y = lerp(.2, 1.4, k); }); g.echo = Math.max(0, (g.echo || 0) - dt); g.arms.forEach((a, j) => { const s = j ? 1 : -1; a.rotation.z = s * (g.echo ? 2.4 + Math.sin(t * 14) * .4 : .35 + beat * .5 * k); a.position.y = g.echo ? .95 : .7; }); if (g.echo) g.rotation.y += dt * 5; });
  const aw = giantAwake(W); W.giant.scale.y = lerp(W.giant.scale.y, aw ? 1.15 : .97 + Math.sin(t * 1.1) * .03, dt * 2); W.giant.lids.forEach(e => { e.scale.y = lerp(e.scale.y, aw ? 1.3 : .16, dt * 3); }); W.giant.position.x = lerp(W.giant.position.x, aw ? -15 : -8, dt * .8); W.giantCol.x = W.giant.position.x;
  W.lampH.material.opacity = lerp(W.lampH.material.opacity, S.done.taller ? .8 : 0, dt * 2); if (S.done.taller) W.lamp.material.color.set('#ffe9a0');
  for (const c of W.bounce) c.mesh.scale.y = lerp(c.mesh.scale.y, 1, dt * 8);
  W.ecos.forEach((g, i) => { g.rotation.y = t * 1.5; g.position.y = g.base + Math.sin(t * 2 + i) * .12; });
}
