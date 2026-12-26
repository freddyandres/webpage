// Copa de Lumia: el escenario, las tres pruebas y la pantalla de campeonatos.
import { THREE, S, G, Builder, always, glowMat, lam, halo, mesh, lerp, clamp } from './core.js';
import { audio, NOTES, now, fx, play, atenuar } from './audio.js';
import { lumino, invento } from './avatar.js';
import { height } from './world.js';
import { PIEZAS } from './story.js';
import { cuenta, pedir } from './cuenta.js';
import { PRUEBAS, LARGOS, OBSTACULOS, TIPOS, SALIDA, LUCES, LIMITE, RADIO, melodias, pistas, ruta, avance, puntuar, medalla, semanaDe, mostrable } from './retos.js';

const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const COLOR = ['#8f6bff', '#5cc8ff', '#4fe0b8', '#ffd36a', '#ff7fc0'], NOTA = ['Do', 'Re', 'Mi', 'Sol', 'La'], ANONIMO = 'Viajero sin nombre';
const ESC = new THREE.Vector3(0, 62, 0); // el escenario flota muy por encima de la plaza
const reloj = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const NOMBRE_MEDALLA = { oro: 'Medalla de oro', plata: 'Medalla de plata', bronce: 'Medalla de bronce' };

export function trofeo() {
  const b = new Builder().add(G.cyl(.75, .95, .35, 8), '#34207a', [0, .18, 0]).add(G.cyl(.55, .7, .3, 8), '#8f6bff', [0, .5, 0]).add(G.cyl(.12, .3, .75, 8), '#ffb03a', [0, .98, 0]).add(G.cyl(.85, .25, 1.15, 10), '#ffd36a', [0, 1.85, 0]).add(G.tor(.85, .1, 6, 18), '#fff0c0', [0, 2.42, 0], [1.57, 0, 0]);
  for (const s of [-1, 1]) b.add(G.tor(.38, .08, 6, 14, Math.PI), '#ffb03a', [s * .72, 1.95, 0], [0, 0, -s * 1.57]);
  return b.add(G.tor(.2, .06, 6, 14), '#ff5fa8', [0, 1.85, .72]);
}

export class Copa {
  constructor(game) {
    this.g = game; this.prueba = null; this.ver = 'individual';
    const E = this.root = new THREE.Group(); E.position.copy(ESC); E.visible = false; game.scene.add(E);
    const B = new Builder().add(G.cyl(8.5, 7.6, .7, 12), '#6a429c', [0, -.35, 0]).add(G.cyl(7.6, 7.6, .12, 12), '#7f6bf0', [0, .04, 0]).add(G.tor(8.2, .16, 6, 36), '#ffd36a', [0, .02, 0], [1.57, 0, 0]).add(G.cone(6.4, 5, 9), '#4a2f8c', [0, -3.2, 0], [Math.PI, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; B.add(G.cyl(.16, .24, 3 + Math.sin(i * Math.PI / 8) * 2.4, 6), i % 2 ? '#ff9ad0' : '#8f6bff', [Math.cos(a) * 7.4, 1.4 + Math.sin(i * Math.PI / 8) * 1.2, Math.sin(a) * 5.6]); }
    E.add(B.mesh(always, false));
    this.focos = [-1, 0, 1].map(s => { const h = halo(['#ff5fa8', '#ffe27a', '#5cc8ff'][s + 1], 9, .35); h.position.set(s * 4.6, 4.6, -5); E.add(h); return h; });
    // Coro de Luminos para la prueba de oído
    this.coro = COLOR.map((c, i) => { const m = lumino(i, c); m.traverse(o => { if (o.isMesh && o.material.onBeforeCompile && o.material.vertexColors) o.material = always; }); m.position.set((i - 2) * 1.75, .1, -Math.abs(i - 2) * -.35 - 1.2); m.scale.setScalar(1.15); m.luz = halo(c, 3.4, 0); m.luz.position.y = .8; m.add(m.luz); m.base = m.position.y; m.canta = 0; mesh(G.cyl(.75, .85, .18, 10), glowMat(c), [m.position.x, .1, m.position.z], this.pies ||= new THREE.Group()); E.add(m); return m; }); E.add(this.pies);
    // Trofeo de la plaza
    const t = this.copa = new THREE.Group(); t.position.set(-6.5, height(-6.5, 11.5), 11.5); t.add(trofeo().mesh(always)); const h = halo('#ffe27a', 4.5, .4); h.position.y = 2; t.add(h); game.scene.add(t); game.W.cols.push({ x: -6.5, z: 11.5, r: .95, top: 99, bottom: -99 });
    // Luces de la ruta
    this.luces = [...Array(LUCES)].map((_, i) => { const l = new THREE.Group(), c = COLOR[i % 5]; l.add(mesh(G.oct(.55), glowMat(c), [0, 1.3, 0])); const r = mesh(G.tor(RADIO * .85, .09, 6, 26), glowMat(c), [0, .18, 0], l); r.rotation.x = 1.57; const hz = new THREE.Mesh(new THREE.CylinderGeometry(.5, .9, 26, 10, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .32, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); l.add(hz); const k = halo(c, 3.6, .7); k.position.y = 1.3; l.add(k); l.visible = false; game.scene.add(l); return l; });
  }

  /* ---------- Empezar y terminar ---------- */
  async jugar(prueba) {
    if (this.cargando) return; this.cargando = true; const g = this.g; if (g.room) g.leaveRoom(true); g.viajar('lumia', true); S.sitio = 'lumia'; const err = $('#panel .err');
    let int = null, semilla = prueba === 'oido' ? String(Math.random()) : semanaDe(Date.now());
    try { if (cuenta.yo) { const r = await pedir('empezar', { prueba }); int = r.intento; semilla = r.semilla; } } catch (e) { this.cargando = false; if (err) { err.textContent = e.message; err.scrollIntoView({ block: 'nearest' }); } return; }
    this.cargando = false; g.ui.close(); this.desde ??= g.mode; this.prueba = prueba; this.intento = int; this.semilla = semilla; this.t0 = performance.now(); this.enviado = false; document.body.classList.add('compite');
    if (prueba === 'ruta') return this.iniciarRuta();
    g.mode = 'copa'; g.act = this; $('#menu').hidden = true; $('#hud').hidden = true; this.root.visible = true; g.camSalto(); g.empezarActo();
    this.coro.forEach(m => { m.visible = prueba === 'oido'; }); this.pies.visible = prueba === 'oido';
    prueba === 'oido' ? this.iniciarOido() : this.iniciarTaller();
  }
  /** Deja todo como estaba. Lo llaman también Escape y «salir al menú». */
  limpiar() {
    const g = this.g; clearTimeout(this.espera); this.cola = []; this.sonando = false; this.prueba = null; this.carrera = null; atenuar(1); audio.fuerza = 0; this.root.visible = false; this.luces.forEach(l => { l.visible = false; }); if (this.maq) { this.root.remove(this.maq); this.maq = null; } if (this.pista) { this.root.remove(this.pista); this.pista = null; }
    document.body.classList.remove('compite', 'acting'); $('#activity').hidden = true; $('#marcador').hidden = true; $('#cuenta').hidden = true; if (g.act === this) g.act = null; const d = this.desde; this.desde = null; return d;
  }
  exit() { const d = this.limpiar(); this.g.volver(d); }
  salir() { this.exit(); this.g.ui.panel('campeonatos'); }
  async terminar(datos) {
    const prueba = this.prueba, int = this.intento, seg = (performance.now() - this.t0) / 1000, r = { prueba, int, datos, puntos: puntuar(prueba, this.semilla, datos, seg) ?? 0, oficial: false };
    this.enviado = true; if (int) await this.enviar(r); return r;
  }
  async enviar(r) { r.error = ''; try { Object.assign(r, await pedir('terminar', { intento: r.int, datos: r.datos }), { oficial: true }); } catch (e) { r.error = e.message; r.reintentar = e.status === 0 || e.status === 503; } }
  resultado(r) {
    const d = this.limpiar(); this.r = r; this.g.volver(d); audio.mode = 'copa'; const m = medalla(r.puntos); fx.fanfarria(m);
    if (m === 'oro' && !S.seen.laurel) { S.seen.laurel = 1; S.look.acc = 'laurel'; this.g.relook(); this.g.guardarPremio(); r.premio = 1; } if (m && S.started) this.g.badge('copa');
    this.g.ui.panel('resultado');
  }
  tick(dt, t) {
    this.copa.rotation.y = t * .5; this.copa.children[1].material.opacity = .35 + Math.sin(t * 2) * .12;
    if (this.root.visible) { this.root.position.y = ESC.y + Math.sin(t * .7) * .12; this.focos.forEach((h, i) => { h.material.opacity = .28 + Math.sin(t * 1.7 + i * 2) * .12; }); }
    if (this.prueba === 'oido') this.tickOido(dt, t); else if (this.prueba === 'taller') this.tickTaller(dt, t); else if (this.carrera) this.tickRuta(dt, t);
  }
  update() {}
  cam() { return this.prueba === 'taller' ? { c: [ESC.x + .2, ESC.y + 1.5, ESC.z], w: 13.5, h: 6.5, d: [0, .32, 1] } : { c: [ESC.x, ESC.y + 1.3, ESC.z - 1], w: 10.5, h: 5.5, d: [0, .24, 1] }; }

  /* ---------- 1. Oído ---------- */
  iniciarOido() { this.mel = melodias(this.semilla); this.ronda = 0; this.rondas = LARGOS.map(() => ({ notas: [], oidas: 0, luces: 0 })); audio.mode = 'silencio'; this.cola = []; this.pintarOido('Escucha a la campana.'); this.espera = setTimeout(() => this.tararear(false), 900); }
  tararear(luces) {
    if (this.sonando || this.prueba !== 'oido') return; this.sonando = true; const m = this.mel[this.ronda], v = .44 - this.ronda * .025; let t = now() + .35; this.cola = [];
    // La armonía de fondo da un punto de apoyo: siempre es Do.
    play('colchon', 130.81, t - .1, .1, undefined, -.3, m.reduce((s, x) => s + x[1], 0) * v + 1); play('colchon', 196, t - .1, .07, undefined, .3, m.reduce((s, x) => s + x[1], 0) * v + 1);
    for (const [k, d] of m) { play('campana', NOTES[k], t, .3); play('marimba', NOTES[k], t, .12); this.cola.push([t, luces ? k : -1]); t += d * v; } this.finCola = t + .25; this.pintarOido(luces ? 'Mira quién canta.' : 'Escucha…');
  }
  tocar(k) {
    const R = this.rondas[this.ronda], m = this.mel[this.ronda]; if (this.sonando || !R || R.notas.length >= m.length) return; R.notas.push(k); fx.nota(k, 'flauta', .24); play('marimba', NOTES[k], now(), .12); this.coro[k].canta = 1;
    if (R.notas.length < m.length) return this.pintarOido();
    const bien = m.filter(([q], i) => R.notas[i] === q).length, todo = bien === m.length; this.sonando = true; this.pintarOido(todo ? ['¡Tal cual!', '¡La clavaste!', '¡Perfecta!', '¡Qué oído!', '¡Hasta la última nota!'][this.ronda] : `${bien} de ${m.length} notas en su lugar.`, 1);
    this.espera = setTimeout(() => { todo ? [0, 2, 4].forEach((q, i) => play('campana', NOTES[q] * 2, now() + i * .07, .13)) : 0; this.espera = setTimeout(async () => { this.sonando = false; if (++this.ronda < 5) { this.pintarOido(`Melodía ${this.ronda + 1}: ${LARGOS[this.ronda]} notas.`); this.espera = setTimeout(() => this.tararear(false), 800); } else { this.ronda = 4; this.sonando = true; this.pintarOido('Contando tus puntos…', 1); this.resultado(await this.terminar({ rondas: this.rondas })); } }, todo ? 1000 : 1700); }, 380);
  }
  pintarOido(msg, final) {
    const e = $('#activity'), R = this.rondas[this.ronda], m = this.mel[this.ronda], q = this.sonando; e.hidden = false; document.body.classList.add('acting'); if (msg) this.msg = msg;
    e.innerHTML = `<p id="amsg" aria-live="polite">${this.msg}</p><div class="notas" aria-label="Tus notas">${m.map(([k], i) => { const x = R.notas[i]; return `<i style="--c:${x === undefined ? 'transparent' : COLOR[x]}" class="${final && x !== undefined ? (x === k ? 'si' : 'no2') : ''}"></i>`; }).join('')}<span>Melodía ${this.ronda + 1} de 5</span></div><div class="teclas">${NOTA.map((n, i) => `<button data-n="${i}" style="--c:${COLOR[i]}" ${q ? 'disabled' : ''}>${n}</button>`).join('')}</div><div class="chips"><button id="otra" ${q ? 'disabled' : ''}>Oír otra vez <small>−10</small></button><button id="mirar" ${q ? 'disabled' : ''}>Ver quién canta <small>−20</small></button><button id="quitar" ${q || !R.notas.length ? 'disabled' : ''}>Borrar nota</button><button id="salir">Salir</button></div>`;
    e.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => this.tocar(+b.dataset.n); });
    e.querySelector('#otra').onclick = () => { R.oidas++; this.tararear(false); }; e.querySelector('#mirar').onclick = () => { R.luces++; this.tararear(true); }; e.querySelector('#quitar').onclick = () => { R.notas.pop(); fx.ui(); this.pintarOido('Sigue desde ahí.'); }; e.querySelector('#salir').onclick = () => this.salir();
  }
  tap(ray) { if (this.prueba !== 'oido') return; const c = new THREE.Raycaster(ray.origin, ray.direction); let d = 1e9, k = -1; this.coro.forEach((m, i) => { const h = c.intersectObject(m.children[0], false)[0]; if (h && h.distance < d) { d = h.distance; k = i; } }); if (k >= 0) this.tocar(k); }
  tickOido(dt, t) {
    const a = now(); while (this.cola.length && this.cola[0][0] <= a) { const [, k] = this.cola.shift(); if (k >= 0) this.coro[k].canta = 1; }
    if (this.finCola && a > this.finCola && !this.cola.length) { this.finCola = 0; if (this.sonando) { this.sonando = false; this.pintarOido(this.rondas[this.ronda].notas.length ? 'Sigue donde ibas.' : 'Ahora tú: repite la melodía.'); } }
    this.coro.forEach((m, i) => { m.canta = Math.max(0, m.canta - dt * 2.4); const c = m.canta; m.position.y = m.base + .18 + Math.sin(c * Math.PI) * .55; m.scale.y = 1.15 * (1 + Math.sin(c * 9) * .06 * c); m.rotation.z = Math.sin(t * 1.6 + i) * .04; m.luz.material.opacity = c * .9; m.eyes.forEach(e => { e.scale.y = lerp(e.scale.y, this.sonando && c === 0 ? .25 : 1.4, dt * 10); }); m.arms.forEach((x, j) => { x.rotation.z = (j ? 1 : -1) * (.35 + c * 2); }); });
  }

  /* ---------- 2. Taller ---------- */
  iniciarTaller() { Object.assign(this, pistas(this.semilla)); this.sel = this.lista.map(() => [null, null, null]); this.k = 0; this.corre = null; audio.mode = 'taller'; this.verPista(); this.pintarTaller('Cinco pistas, una sola caja de piezas. Reparte bien.'); }
  verPista() {
    if (this.pista) this.root.remove(this.pista); const g = this.pista = new THREE.Group(), B = new Builder().add(G.box(13, .4, 1.9), '#ffc2dc', [0, .3, 0]).add(G.box(13, .16, 2.2), '#8f6bff', [0, .1, 0]);
    this.lista[this.k].forEach((o, i) => { MODELOS[o](B, -2 + i * 3); }); B.add(G.cyl(.08, .08, 2, 6), '#34207a', [6, 1.5, -.6]).add(G.box(.9, .55, .06), '#ff5fa8', [6.42, 2.2, -.6]); g.add(B.mesh(always, false)); g.aros = this.lista[this.k].map((_, i) => { const m = mesh(G.oct(.26), new THREE.MeshBasicMaterial({ color: '#5a4a9a' }), [-2 + i * 3, 3.9, 0], g); return m; }); this.root.add(g); this.verMaquina();
  }
  verMaquina() { if (this.maq) this.root.remove(this.maq); this.maq = null; const s = this.sel[this.k]; if (s.some(x => !x)) return; this.maq = invento({ cuerpo: s[0], paso: s[1], corazon: s[2] }); this.maq.position.set(-5.4, .5, 0); this.root.add(this.maq); }
  quedan(i, v) { return this.piezas[i][v] - this.sel.filter(s => s[i] === v).length; }
  poner(i, v) { const s = this.sel[this.k]; if (this.corre) return; if (s[i] === v) s[i] = null; else if (this.quedan(i, v) > 0) s[i] = v; else return; fx.nota(i * 2 - 1 + Object.keys(PIEZAS[TIPOS[i]]).indexOf(v), 'marimba', .22); this.verMaquina(); this.pintarTaller(s.every(Boolean) ? 'Invento listo. Puedes cambiarlo cuando quieras.' : null); }
  pintarTaller(msg) {
    const e = $('#activity'), s = this.sel[this.k], T = ['Cuerpo', 'Movimiento', 'Corazón'], listos = this.sel.filter(x => x.every(Boolean)).length, c = !!this.corre; e.hidden = false; document.body.classList.add('acting'); if (msg) this.msg = msg; audio.fuerza = listos / 5;
    e.innerHTML = `<p id="amsg" aria-live="polite">${this.msg}</p><div class="pistas">${this.lista.map((_, i) => `<button data-p="${i}" aria-pressed="${i === this.k}" ${c ? 'disabled' : ''}>Pista ${i + 1}${this.sel[i].every(Boolean) ? ' ✓' : ''}</button>`).join('')}</div>${c ? '' : `<ol class="obs">${this.lista[this.k].map(o => `<li><b>${OBSTACULOS[o][0]}</b><small>${OBSTACULOS[o][1]}</small></li>`).join('')}</ol><div class="parts">${TIPOS.map((t, i) => `<fieldset><legend>${T[i]}</legend><div class="chips">${Object.entries(PIEZAS[t]).map(([v, [n]]) => { const q = this.quedan(i, v), on = s[i] === v; return `<button data-i="${i}" data-v="${v}" aria-pressed="${on}" ${!on && q < 1 ? 'disabled' : ''}><b>${n}</b><small>${q === 0 ? 'No quedan' : q === 1 ? 'Queda 1' : `Quedan ${q}`}</small></button>`; }).join('')}</div></fieldset>`).join('')}</div>`}<div class="chips">${c ? '<button id="saltar" class="main">Ver el resultado</button>' : `<button id="soltar" class="main" ${listos < 5 ? 'disabled' : ''}>${listos < 5 ? `${listos} de 5 inventos` : 'Soltar los cinco'}</button><button id="salir">Salir</button>`}</div>`;
    e.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { this.k = +b.dataset.p; fx.ui(); this.verPista(); this.pintarTaller(`Pista ${this.k + 1}`); }; }); e.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => this.poner(+b.dataset.i, b.dataset.v); });
    if (c) e.querySelector('#saltar').onclick = () => this.finTaller(); else { e.querySelector('#soltar').onclick = () => this.soltar(); e.querySelector('#salir').onclick = () => this.salir(); }
  }
  soltar() { this.espera2 = this.terminar({ maquinas: this.sel }); this.k = 0; this.corre = { x: -5.4, fin: 0, n: avance(this.lista[0], this.sel[0]) }; this.verPista(); this.pintarTaller('¡Allá van!'); audio.fuerza = 1; fx.salto(); }
  async finTaller() { if (this.acabando) return; this.acabando = true; const p = this.prueba, r = await this.espera2; this.acabando = false; if (p === this.prueba && this.corre) this.resultado(r); }
  tickTaller(dt, t) {
    const m = this.maq, c = this.corre; if (!m) return; m.tick(t, c && !c.fin ? 3 : .2); if (!c) { m.rotation.set(0, Math.sin(t) * .3, 0); m.position.y = .5 + Math.abs(Math.sin(t * 2.6)) * .07; return; }
    const meta = c.n === 3 ? 5.6 : -3.1 + c.n * 3;
    if (!c.fin) { c.x += dt * 5.2; const u = ((c.x + 3.5) / 3 % 1 + 1) % 1; m.position.set(c.x, .5 + (c.x > -3.5 && c.x < 5.5 ? Math.sin(u * Math.PI) * (m.kind === 'alas' ? 1.3 : .8) : 0), 0); m.rotation.set(0, 0, 0); this.pista.aros.forEach((a, i) => { if (!a.ok && i < c.n && c.x > -1.4 + i * 3) { a.ok = 1; a.material.color.set('#ffe27a'); fx.nota(this.k + i, 'campana', .2); } }); if (c.x >= meta) { c.fin = .001; if (c.n === 3) [0, 2, 4].forEach((k, i) => play('marimba', NOTES[k] * 2, now() + i * .06, .25)); else { this.pista.aros[c.n].material.color.set('#ff5c7c'); fx.mal(); } this.pintarTaller(c.n === 3 ? `Pista ${this.k + 1}: ¡llegó!` : `Pista ${this.k + 1}: se quedó en ${OBSTACULOS[this.lista[this.k][c.n]][0].toLowerCase()}.`); } return; }
    c.fin += dt; if (c.n === 3) { m.position.y = .5 + Math.abs(Math.sin(c.fin * 9)) * .5; m.rotation.y = c.fin * 5; } else { m.rotation.z = -Math.min(1.4, c.fin * 5); m.position.y = Math.max(.45, .9 - c.fin * 2); }
    if (c.fin > 1.15) { if (this.k === 4) return void this.finTaller(); this.k++; this.corre = { x: -5.4, fin: 0, n: avance(this.lista[this.k], this.sel[this.k]) }; this.verPista(); this.pintarTaller('…'); }
  }

  /* ---------- 3. Ruta ---------- */
  iniciarRuta() {
    const g = this.g; this.puntosRuta = ruta(this.semilla); this.antes = g.prepararRuta(SALIDA, Math.PI); this.luces.forEach((l, i) => { const [x, z] = this.puntosRuta[i]; l.position.set(x, height(x, z), z); l.visible = true; l.scale.setScalar(1); l.va = 0; });
    this.carrera = { pasos: [], t: -3, dicho: 4 }; audio.mode = 'ruta'; audio.fuerza = 0; $('#marcador').hidden = false; $('#cuenta').hidden = false; $('#marcador button').onclick = () => this.finRuta(); g.busy = true;
  }
  tickRuta(dt, t) {
    const c = this.carrera, P = this.g.pos(); this.luces.forEach((l, i) => { l.children[0].rotation.y = t * 2; l.children[0].position.y = 1.3 + Math.sin(t * 3 + i) * .15; if (l.va) { l.va += dt; l.scale.set(1 + l.va * 2, Math.max(.01, 1 - l.va * 1.6), 1 + l.va * 2); if (l.va > .6) l.visible = false; } });
    if (c.fin) return;
    if (c.t < 0) { c.t += dt; const k = Math.ceil(-c.t); if (k !== c.dicho) { c.dicho = k; $('#cuenta').textContent = k > 0 ? k : '¡Ya!'; fx.cuenta(k <= 0); } if (c.t >= 0) { c.t = 0; c.ini = performance.now(); this.g.busy = false; setTimeout(() => { $('#cuenta').hidden = true; }, 700); } this.marcador(0); return; }
    const s = (performance.now() - c.ini) / 1000 + (c.extra || 0); this.marcador(s);
    this.puntosRuta.forEach(([x, z], i) => { if (this.luces[i].va || Math.hypot(P.x - x, P.z - z) > RADIO) return; this.luces[i].va = .01; c.pasos.push([i, Math.round(s * 100) / 100]); fx.luz(c.pasos.length); this.g.despertar(x, z); audio.fuerza = c.pasos.length / LUCES; });
    if (c.pasos.length === LUCES || s >= LIMITE) this.finRuta();
  }
  marcador(s) { const t = `${reloj(s)}|${this.carrera.pasos.length}`; if (t === this.mt) return; this.mt = t; $('#marcador b').textContent = reloj(s); $('#marcador span').textContent = `${this.carrera.pasos.length} de ${LUCES} luces`; }
  /** Luz pendiente más cercana, para la flecha. */
  cerca(P) { let b = null, d = 1e9; this.puntosRuta.forEach((p, i) => { if (this.luces[i].va) return; const q = Math.hypot(p[0] - P.x, p[1] - P.z); if (q < d) { d = q; b = p; } }); return b; }
  async finRuta() { const c = this.carrera; if (!c || c.fin) return; c.fin = 1; this.g.busy = true; const r = await this.terminar({ pasos: c.pasos }); if (this.carrera !== c) return; r.nota = `${c.pasos.length} de ${LUCES} luces${c.pasos.length ? ` en ${reloj(c.pasos.at(-1)[1])}` : ''}`; this.resultado(r); }
}

/* Los obstáculos del taller, en pequeño. x es el centro de cada uno. */
const MODELOS = {
  grieta: (b, x) => { b.add(G.box(1.3, .5, 2.3), '#1a1030', [x, .32, 0]); for (const s of [-1, 1]) b.add(G.oct(.3), '#8f6bff', [x + s * .75, .5, .8], [s, 0, 0]); },
  viento: (b, x) => { b.add(G.cyl(.12, .2, 2.2, 6), '#34207a', [x, 1.5, -1.1]); for (let i = 0; i < 4; i++) b.add(G.box(.28, 1.1, .08), '#d8f5ff', [x + Math.cos(i * 1.57 + .4) * .6, 2.6 + Math.sin(i * 1.57 + .4) * .6, -1], [0, 0, i * 1.57 - 1.17]); },
  tunel: (b, x) => { for (let i = 0; i < 4; i++) b.add(G.tor(1.15, .2, 6, 12, Math.PI), i % 2 ? '#3a2a7a' : '#241850', [x - .75 + i * .5, .5, 0], [0, 1.57, 0]); },
  rio: (b, x) => { b.add(G.box(1.9, .5, 2.3), '#35b4f0', [x, .32, 0]); for (let i = 0; i < 3; i++) b.add(G.cap(.06, .4), '#fff1f8', [x - .5 + i * .5, .58, (i % 2) * .7 - .3], [0, 0, 1.57]); },
  hielo: (b, x) => { b.add(G.box(1.9, .25, 1.8), '#c8f2ff', [x, .75, 0], [0, 0, .28]).add(G.oct(.4), '#8fe0ff', [x + .7, .9, -.9], [0, .5, 0], [.7, 1.8, .7]).add(G.box(1.9, .1, .12), '#6b6f8f', [x, 1, -1], [0, 0, .28]); },
  nido: (b, x) => { b.add(G.cyl(.09, .12, 1.7, 6), '#8a5a3a', [x, 1.2, -1]).add(G.tor(.5, .2, 6, 12), '#b0764a', [x, 2.1, -1], [1.57, 0, 0]).add(G.sph(.34, 10, 8), '#ff9ad0', [x, 2.35, -1]).add(G.cone(.09, .22, 4), '#ffd36a', [x, 2.35, -.62], [1.57, 0, 0]); },
  chatarra: (b, x) => { for (let i = 0; i < 6; i++) b.add(i % 2 ? G.box(.3, .3, .3) : G.tor(.2, .08, 5, 8), i % 3 ? '#9aa0c0' : '#ff7a5c', [x - .7 + i * .28, .65, i % 2 ? .75 : -.75], [i, i * 2, 0]); },
  niebla: (b, x) => { for (let i = 0; i < 6; i++) b.add(G.ico(.5, 1), i % 2 ? '#d9cdf5' : '#c3b3ec', [x - .8 + (i % 3) * .8, .9 + (i % 2) * .6, i % 2 ? -.8 : .9], [0, 0, 0], [1.2, .7, .8]); },
  muro: (b, x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.add(G.box(.5, .42, 1.02), (i + j) % 2 ? '#e0709a' : '#c65588', [x, .72 + i * .44, -.52 + j * 1.04]); },
  zarzas: (b, x) => { for (let i = 0; i < 5; i++) b.add(G.tor(.42, .07, 5, 9), '#2fb08a', [x - .6 + i * .3, .85, (i % 2 ? -.6 : .6)], [i, i * .7, 0]).add(G.cone(.07, .3, 4), '#ff5fa8', [x - .6 + i * .3, 1.35, (i % 2 ? -.6 : .6)], [i, 0, 0]); },
};

/* ---------- Pantallas ---------- */
const med = m => `<i class="med ${m || 'sin'}" aria-hidden="true"></i>`;
const faltan = ms => { const h = Math.max(1, Math.ceil(ms / 36e5)); return h > 47 ? `${Math.floor(h / 24)} días` : h === 1 ? '1 hora' : `${h} horas`; };
export function panelCampeonatos(b, copa) {
  const ui = copa.g.ui; audio.mode = copa.g.mode === 'menu' || copa.g.mode === 'juego' ? 'copa' : audio.mode;
  const pruebas = (m = {}) => `<ul class="pruebas">${Object.entries(PRUEBAS).map(([k, p]) => `<li>${med(medalla(m[k] || 0))}<div><b>${p.n}</b><p>${p.d}</p><small>${m[k] ? `Tu mejor marca: ${m[k]} de 1000` : cuenta.yo ? 'Sin jugar esta semana' : 'Hasta 1000 puntos'}</small></div><button class="main" data-j="${k}" aria-label="Jugar ${p.n}">Jugar</button></li>`).join('')}</ul><p class="err" role="alert"></p>`;
  const atar = () => b.querySelectorAll('[data-j]').forEach(x => { x.onclick = () => copa.jugar(x.dataset.j); });
  const pinta = (r, error) => {
    const Y = r?.yo; let h = `<p>Tres pruebas distintas cada semana. Repítelas cuanto quieras: cuenta tu mejor marca en cada una.${r ? ` <b>Cierra en ${faltan(r.cierra - Date.now())}.</b>` : ''}</p>`;
    if (Y && !Y.elegido) h += Y.mostrable ? `<section class="aviso"><b>¿Mostramos tu apodo en la clasificación?</b><p>Cualquiera que abra el juego podrá verlo junto a tus puntos. Si prefieres que no, sales como «${ANONIMO}».</p><div class="chips"><button class="main" data-m="1">Mostrar ${esc(cuenta.yo.apodo)}</button><button data-m="0">No mostrarlo</button></div></section>` : '';
    h += pruebas(Y?.mejores);
    if (!cuenta.yo) h += '<section class="aviso"><b>Estás practicando</b><p>Con un perfil, tus puntos entran en la clasificación y puedes formar equipo.</p><button data-go="perfil">Crear perfil o entrar</button></section>';
    if (error) h += `<section class="aviso"><b>No pudimos cargar la clasificación</b><p>${esc(error)} Mientras tanto puedes practicar.</p><button id="otra">Probar otra vez</button></section>`;
    else if (!r) h += '<p class="note">Cargando la clasificación…</p>';
    else {
      const eq = copa.ver === 'equipos', L = eq ? r.equipos : r.individual;
      h += `<section><h3>Clasificación</h3><div class="chips"><button data-t="individual" aria-pressed="${!eq}">Individual</button><button data-t="equipos" aria-pressed="${eq}">Equipos</button></div>${L.length ? `<ol class="tabla">${L.map((f, i) => `${i && f.puesto > L[i - 1].puesto + 1 ? '<li class="corte" aria-hidden="true">···</li>' : ''}<li class="${f.yo || f.mio ? 'yo' : ''}"><i>${f.puesto}</i><b>${esc(f.nombre || f.apodo || ANONIMO)}${f.yo ? ' <small>(tú)</small>' : f.mio ? ' <small>(tu equipo)</small>' : ''}</b><span>${f.puntos}</span></li>`).join('')}</ol>` : `<p class="note">${eq ? 'Ningún equipo ha puntuado esta semana.' : 'Nadie ha puntuado esta semana. El primer puesto está libre.'}</p>`}${eq ? '<p class="note">Cada equipo suma los puntos de sus tres mejores integrantes.</p>' : ''}</section>`;
      if (Y) h += `<section><h3>Tu equipo</h3>${Y.equipo ? `<p><b>${esc(Y.equipo.nombre)}</b> · ${Y.equipo.miembros.length} de 5</p><ol class="tabla">${Y.equipo.miembros.map((m, i) => `<li class="${m.yo ? 'yo' : ''}"><i>${i + 1}</i><b>${esc(m.apodo || ANONIMO)}</b><span>${m.puntos}</span></li>`).join('')}</ol><p>Para invitar a alguien, dale este código. Dentro del equipo todos ven tu apodo.</p><p class="codigo">${Y.equipo.codigo}</p><button id="dejar">Salir del equipo</button>` : `<p>De 2 a 5 personas que ya se conocen. Se entra con un código y dentro del equipo todos ven tu apodo.</p><form id="unirse"><label>Código del equipo<input name="codigo" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><button>Entrar al equipo</button></form><button id="formar">Formar un equipo nuevo</button>`}<p class="err" id="errq" role="alert"></p></section>`;
      const p = r.pasada; if (p.individual.length) h += `<section><h3>La semana pasada</h3><ol class="tabla">${p.individual.map(f => `<li class="${f.yo ? 'yo' : ''}">${med(['oro', 'plata', 'bronce'][f.puesto - 1])}<b>${esc(f.apodo || ANONIMO)}</b><span>${f.puntos}</span></li>`).join('')}</ol>${p.equipos[0] ? `<p>Mejor equipo: <b>${esc(p.equipos[0].nombre)}</b>, ${p.equipos[0].puntos} puntos.</p>` : ''}</section>`;
      if (Y) h += `<section><h3>Tus trofeos <small>${Y.trofeos.length}</small></h3>${Y.trofeos.length ? `<ul class="copas">${Y.trofeos.map(t => `<li>${med(['oro', 'plata', 'bronce'][t.puesto - 1])}<div><b>${['Primer', 'Segundo', 'Tercer'][t.puesto - 1]} puesto</b><small>Semana del ${new Date(t.semana + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long' })}</small></div></li>`).join('')}</ul>` : '<p class="note">Los tres primeros de cada semana ganan un trofeo.</p>'}</section>${Y.elegido && Y.mostrable ? `<button class="link" data-m="${Y.visible ? 0 : 1}">${Y.visible ? 'Dejar de mostrar mi apodo' : 'Mostrar mi apodo en la clasificación'}</button>` : !Y.mostrable ? `<p class="note">Tu apodo no se puede mostrar en público, así que sales como «${ANONIMO}».</p>` : ''}`;
    }
    const y = b.scrollTop; b.innerHTML = h; b.scrollTop = y; atar();
    b.querySelector('#otra')?.addEventListener('click', cargar);
    b.querySelectorAll('[data-t]').forEach(x => { x.onclick = () => { copa.ver = x.dataset.t; pinta(r); }; });
    const hacer = async (el, accion, d, donde = '.err') => { el.disabled = true; try { await pedir(accion, d); await cargar(); } catch (e) { const q = b.querySelector(donde); if (q) q.textContent = e.message; el.disabled = false; } };
    b.querySelectorAll('[data-m]').forEach(x => { x.onclick = () => hacer(x, 'mostrar', { visible: x.dataset.m === '1' }); });
    const f = b.querySelector('#formar'), u = b.querySelector('#unirse'), q = b.querySelector('#dejar'); if (f) f.onclick = () => hacer(f, 'formar', {}, '#errq'); if (q) q.onclick = () => { if (q.dataset.ok) return hacer(q, 'dejar', {}, '#errq'); q.dataset.ok = 1; q.textContent = 'Toca otra vez para salir'; };
    if (u) u.onsubmit = e => { e.preventDefault(); hacer(u.querySelector('button'), 'unirse', { codigo: u.codigo.value }, '#errq'); };
  };
  const cargar = async () => { try { const r = await pedir('copa'); if (b.isConnected && ui.kind === 'campeonatos') pinta(r); } catch (e) { if (b.isConnected && ui.kind === 'campeonatos') pinta(null, e.message); } };
  pinta(null); cargar();
}
export function panelResultado(b, copa) {
  const r = copa.r; if (!r) return copa.g.ui.panel('campeonatos'); const m = medalla(r.puntos), sig = [[400, 'bronce'], [650, 'plata'], [850, 'oro']].find(([n]) => r.puntos < n);
  const estado = r.oficial ? `<p>${r.antes === null ? 'Tu primera marca de la semana.' : r.puntos > r.antes ? `¡Mejoraste tu marca por ${r.puntos - r.antes}!` : `Tu mejor marca sigue siendo ${r.mejor}.`}${r.puesto ? ` Vas en el puesto ${r.puesto} con ${r.total} puntos en total.` : ''}</p>` : r.error ? `<p class="err">${esc(r.error)}</p>${r.reintentar ? '<button id="reenviar" class="main">Enviar otra vez</button>' : ''}` : '<p>Fue una práctica: con un perfil entraría en la clasificación.</p>';
  b.innerHTML = `<div class="marca">${med(m)}<div><strong>${r.puntos}</strong><p>${m ? NOMBRE_MEDALLA[m] : 'Sin medalla todavía'}</p></div></div>${r.nota ? `<p>${r.nota}</p>` : ''}${estado}${sig ? `<p class="note">Te faltan ${sig[0] - r.puntos} puntos para la medalla de ${sig[1]}.</p>` : ''}${r.premio ? '<section class="aviso"><b>Ganaste el Laurel de la Copa</b><p>Tu personaje ya lo lleva puesto. Cámbialo en Personaje.</p></section>' : ''}<nav class="list"><button class="${r.reintentar ? '' : 'main'}" id="repetir">Jugar otra vez</button><button data-go="campeonatos">Ver la clasificación</button></nav><p class="err" id="e2" role="alert"></p>`;
  b.querySelector('#repetir').onclick = () => copa.jugar(r.prueba); const e = b.querySelector('#reenviar'); if (e) e.onclick = async () => { e.disabled = true; await copa.enviar(r); if (b.isConnected) panelResultado(b, copa); };
}
