import { S, cfg, saveCfg, awakeAt, clamp } from './core.js';
import { volumes, fx } from './audio.js';
import { OPC, CONJUNTOS, cerrada } from './avatar.js';
import { VOCES, ECOS, INSIGNIAS, PIEZAS, totalInventos } from './story.js';
import { PATHS, ECO_POS, height } from './world.js';

import { panelCampeonatos, panelResultado } from './copa.js';
import { panelDesafios, panelReto, pararMesa } from './desafios.js';
import { SUJETOS, VERBOS } from './mundos.js';
import { ECOS_DE, VIAJES, abiertoMundo, hecho } from './cuentos.js';
import { cuenta, panelPerfil, panelConflicto, panelPrivacidad } from './cuenta.js';

const $ = s => document.querySelector(s);
const ic = { pista: 'M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 4H9c0-2 0-3-1-4z', x: 'M5 5l14 14M19 5L5 19', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14', pausa: 'M8 5v14M16 5v14', salto: 'M12 20V5M5 11l7-7 7 7', gesto: 'M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z', play: 'M7 4l13 8-13 8z' };
export const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[k]}"/></svg>`;
document.querySelectorAll('[data-ic]').forEach(e => { e.innerHTML = icon(e.dataset.ic) + e.innerHTML; });

export class UI {
  constructor(game) {
    this.g = game; this.talk = null;
    $('#dlg').addEventListener('click', e => { if (!e.target.closest('.choices')) this.next(); });
    document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; fx.ui(); const k = b.dataset.go; if (k === 'cerrar') this.close(); else if (k === 'jugar') game.newGame(); else if (k === 'continuar') game.resume(); else if (k === 'menu') game.toMenu(); else if (k === 'espacio' && S.started) game.irIsla(); else this.panel(k); });
    addEventListener('keydown', e => { if (this.talk && ['Space', 'Enter', 'KeyE'].includes(e.code) && !e.target.closest('.choices')) { e.preventDefault(); this.next(); } else if (e.code === 'Escape') { if ($('#panel').open) this.close(); else if (game.act) game.act.exit(); else if (game.mode === 'juego') this.panel('pausa'); } });
    $('#panel').addEventListener('cancel', e => { e.preventDefault(); this.close(); });
  }
  /* ---- Menú ---- */
  menu(on) { $('#menu').hidden = !on; $('#hud').hidden = on; $('#continuar').hidden = !S.started; $('#jugar').textContent = S.started ? 'Empezar de nuevo' : 'Jugar'; $('#jugar').className = S.started ? '' : 'main'; $('#pct').textContent = S.started ? (S.fin ? 'La canción está completa' : `Lumia está despierta al ${S.percent} %`) : 'Un universo por descubrir'; this.perfilBoton(); }
  perfilBoton() { $('#perfil').textContent = cuenta.yo ? `Perfil: ${cuenta.yo.apodo}` : 'Crear perfil o entrar'; }
  /* ---- HUD ---- */
  goal(t) { if (this.gt !== t) { this.gt = t; $('#goal span').textContent = t; } }
  compass(a, d) { const e = $('#goal svg'); e.style.display = a === null ? 'none' : ''; if (a !== null) e.style.transform = `rotate(${a}rad)`; $('#goal small').textContent = a === null ? '' : `${Math.round(d)} m`; }
  action(l) { if (this.al === l) return; this.al = l; const b = $('#act'); b.hidden = !l; b.querySelector('span').textContent = l || ''; }
  pocket() { const v = VOCES[S.pocket], b = $('#voz'); b.hidden = !v || !!this.g.sitio; if (v) { b.style.setProperty('--c', v.c); b.querySelector('b').textContent = v.n; b.querySelector('small').textContent = v.d; } }
  stat(p, s) { $('#stat').textContent = s?.id === 'isla' ? '' : `${p} % ${s ? 'despierto' : 'despierta'} · ${s ? `${s.m.ecos.length}/5` : `${S.ecos.length}/10`} ecos`; }
  util(u) { const k = u ? u.t + u.d + u.c : ''; if (k === this.uk) return; this.uk = k; const b = $('#util'); b.hidden = !u; if (u) { b.style.setProperty('--c', u.c); b.querySelector('b').textContent = u.t; b.querySelector('small').textContent = u.d; } }
  toast(t, title, ms = 4600) { const d = document.createElement('div'); if (title === 'Pista') { document.querySelector('#toasts .pista')?.remove(); d.className = 'pista'; } if (title) { const b = document.createElement('b'); b.textContent = title; d.append(b); } d.append(t); $('#toasts').append(d); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 500); }
  /* ---- Diálogo ---- */
  say(name, lines, choices) {
    return new Promise(res => { this.talk = { name, lines: [...lines], choices, res }; $('#dlg').hidden = false; document.body.classList.add('talking'); this.line(); });
  }
  line() { const t = this.talk; $('#dlg h2').textContent = t.name; $('#dlg h2').hidden = !t.name; const p = $('#dlg p'), full = t.lines.shift(); t.full = full; t.i = 0; $('#dlg .choices').innerHTML = ''; clearInterval(this.ty); p.textContent = ''; const fin = () => { clearInterval(this.ty); t.i = full.length; p.textContent = full; if (!t.lines.length && t.choices) this.choices(); }; t.fin = fin; this.ty = setInterval(() => { t.i += 2; p.textContent = full.slice(0, t.i); if (t.i % 8 === 0) fx.habla(full.charCodeAt(t.i % full.length)); if (t.i >= full.length) fin(); }, 28); }
  choices() { const c = $('#dlg .choices'); if (c.children.length) return; this.talk.choices.forEach((x, i) => { const b = document.createElement('button'); b.textContent = x; b.onclick = ev => { ev.stopPropagation(); fx.ui(); this.end(i); }; c.append(b); }); c.firstChild.focus({ preventScroll: true }); }
  next() { const t = this.talk; if (!t) return; if (t.i < t.full.length) t.fin(); else if (t.lines.length) this.line(); else if (!t.choices) this.end(); }
  end(i) { const t = this.talk; this.talk = null; clearInterval(this.ty); $('#dlg').hidden = true; document.body.classList.remove('talking'); t.res(i); }
  /* ---- Paneles ---- */
  close() { if (this.fijo) return; const p = $('#panel'); if (p.open) p.close(); this.kind = null; pararMesa(); this.g.panelClosed(); }
  panel(k) {
    const p = $('#panel'), T = { mapa: 'Mapa', personaje: 'Personaje', colecciones: 'Colecciones', ajustes: 'Configuración', campeonatos: 'Copa de Lumia', resultado: 'Resultado', espacio: 'Espacio personal', desafios: 'Los 365 desafíos', reto: this.mesa ? (this.mesa.historia ? this.mesa.q.f.n : `${this.mesa.q.n} · ${this.mesa.q.f.n}`) : '', regla: 'Escribe una regla', viajar: '¿A dónde vamos?', pausa: 'Pausa', nuevo: '¿Empezar de nuevo?', perfil: 'Perfil', conflicto: '¿Con cuál sigues?', privacidad: 'Privacidad' };
    pararMesa(); this.kind = k; p.className = k; p.innerHTML = `<header><h2>${T[k]}</h2><button class="round" data-go="cerrar" aria-label="Cerrar">${icon('x')}</button></header><div class="body"></div>`; this[k](p.querySelector('.body')); if (!p.open) p.showModal(); this.g.panelOpen(k);
  }
  perfil(b) { panelPerfil(b, this); }
  conflicto(b) { panelConflicto(b, this); }
  privacidad(b) { panelPrivacidad(b, this); }
  pausa(b) { b.innerHTML = '<nav class="list"><button class="main" data-go="cerrar">Seguir jugando</button><button data-go="mapa">Mapa</button><button data-go="personaje">Personaje</button><button data-go="colecciones">Colecciones</button><button data-go="desafios">Los 365 desafíos</button><button data-go="campeonatos">Campeonatos</button><button data-go="viajar">Viajar a otro mundo</button><button data-go="perfil">Perfil</button><button data-go="ajustes">Configuración</button><button data-go="menu">Guardar y salir al menú</button></nav>'; }
  campeonatos(b) { if (this.g.copa.prueba) { b.innerHTML = '<p>Termina o abandona la prueba en curso para ver la Copa.</p><nav class="list"><button class="main" data-go="cerrar">Seguir</button><button id="dejarla">Abandonar la prueba</button></nav>'; b.querySelector('#dejarla').onclick = () => { this.close(); this.g.copa.salir(); }; return; } panelCampeonatos(b, this.g.copa); }
  resultado(b) { panelResultado(b, this.g.copa); }
  espacio(b) { b.innerHTML = '<p>Tienes un islote propio para decorar. Se abre en cuanto empiezas la aventura, y cada mundo y cada tanda de desafíos te da adornos nuevos.</p><nav class="list"><button class="main" data-go="jugar">Empezar la aventura</button></nav>'; }
  desafios(b) { panelDesafios(b, this); }
  reto(b) { panelReto(b, this); }
  regla(b) { const r = this.g.sitio.m.regla || [0, 0], v = [...r]; const pinta = () => { b.innerHTML = `<p>Solo puede haber una regla escrita a la vez.</p><div class="chips">${SUJETOS.map(([n, c], i) => `<button data-s="${i}" aria-pressed="${v[0] === i}" style="border-bottom:5px solid ${c}">${n}</button>`).join('')}</div><div class="chips">${VERBOS.map((n, i) => `<button data-v="${i}" aria-pressed="${v[1] === i}">${n}</button>`).join('')}</div><button class="main" id="escribir">Escribir: «${SUJETOS[v[0]][0]} ${VERBOS[v[1]]}»</button><button id="borrarla">Borrar la regla</button>`; b.querySelectorAll('[data-s]').forEach(x => { x.onclick = () => { v[0] = +x.dataset.s; fx.nota(v[0], 'marimba'); pinta(); }; }); b.querySelectorAll('[data-v]').forEach(x => { x.onclick = () => { v[1] = +x.dataset.v; fx.nota(v[1] + 2, 'marimba'); pinta(); }; }); b.querySelector('#escribir').onclick = () => { this.g.sitio.escribir([...v]); this.close(); }; b.querySelector('#borrarla').onclick = () => { this.g.sitio.escribir(null); this.close(); }; }; pinta(); }
  mundosLista() { const aqui = this.g.mode === 'menu' ? S.sitio : this.g.sitio?.id || 'lumia'; return `<ul class="worlds">${Object.entries(VIAJES).map(([id, [n, c, d, falta]]) => { const a = S.started && abiertoMundo(S, id); return `<li style="--c:${c}" class="${a ? '' : 'no'}"><i></i><div><b>${n}${hecho(S, id) ? ' ✓' : ''}</b><p>${a || !falta ? d : falta}</p>${id === aqui ? '<small>Estás aquí</small>' : a ? `<button data-w="${id}">Viajar</button>` : ''}</div></li>`; }).join('')}</ul>`; }
  viajes(b) { b.querySelectorAll('[data-w]').forEach(x => { x.onclick = () => { const g = this.g; if (g.copa.prueba) return this.toast('Termina primero la prueba de la Copa.'); this.close(); if (g.mode === 'menu') { S.sitio = x.dataset.w; g.resume(); } else g.viajar(x.dataset.w); }; }); }
  viajar(b) { b.innerHTML = this.mundosLista(); this.viajes(b); }
  nuevo(b) { b.innerHTML = '<p>Se borrará lo que despertaste, tu melodía, tus inventos y tus Ecos. Tu personaje se conserva.</p><nav class="list"><button class="main" data-go="cerrar">Conservar mi partida</button><button id="borrar">Borrar y empezar de nuevo</button></nav>'; b.querySelector('#borrar').onclick = () => this.g.startFresh(); }
  ajustes(b) {
    const sl = [['musica', 'Música'], ['efectos', 'Efectos'], ['camara', 'Velocidad de cámara']];
    b.innerHTML = sl.map(([k, n]) => `<label class="slide">${n}<input type="range" id="r-${k}" min="${k === 'camara' ? .3 : 0}" max="${k === 'camara' ? 2 : 1}" step=".05" value="${cfg[k]}"></label>`).join('') + `<fieldset><legend>Calidad gráfica</legend><div class="chips">${['alta', 'baja'].map(q => `<button data-q="${q}" aria-pressed="${cfg.calidad === q}">${q === 'alta' ? 'Alta' : 'Ligera'}</button>`).join('')}</div></fieldset><p class="note"><b>Celular:</b> mueve con el lado izquierdo de la pantalla y gira la cámara con el derecho.<br><b>Teclado:</b> WASD o flechas, espacio para saltar, E para actuar, G para el gesto, M para el mapa. Arrastra con el ratón para girar.</p><p class="note">${cuenta.yo ? `Tu progreso se guarda en el perfil ${cuenta.yo.apodo}.` : 'Tu progreso se guarda solo en este dispositivo. Con un perfil puedes seguir en otro.'}</p><button data-go="privacidad">Privacidad</button>`;
    sl.forEach(([k]) => { b.querySelector('#r-' + k).oninput = e => { cfg[k] = +e.target.value; volumes(); saveCfg(); }; });
    b.querySelectorAll('[data-q]').forEach(q => { q.onclick = () => { cfg.calidad = q.dataset.q; saveCfg(); this.g.quality(); this.panel('ajustes'); }; });
  }
  personaje(b) {
    const L = S.look, P = { Conjuntos: 0, Cuerpo: [['piel', 'Piel'], ['cuerpo', 'Complexión'], ['estatura', 'Estatura']], Cara: [['cara', 'Expresión'], ['ojos', 'Color de ojos'], ['detalle', 'Detalle']], Cabello: [['pelo', 'Peinado'], ['peloColor', 'Color de cabello']], Ropa: [['ropa', 'Prenda'], ['ropaColor', 'Color principal'], ['ropaColor2', 'Color secundario'], ['estampado', 'Estampado'], ['abajo', 'Parte de abajo'], ['zapato', 'Calzado'], ['zapatos', 'Color del calzado']], Accesorios: [['acc', 'Cabeza'], ['lentes', 'Lentes'], ['cuello', 'Cuello'], ['espalda', 'Espalda']], Gestos: [['gesto', 'Gesto']] };
    let p = 'Conjuntos'; const grupo = ([k, n]) => { const o = OPC[k] || OPC.color; return `<fieldset><legend>${n}</legend>${Array.isArray(o) ? `<div class="sw">${o.map(c => `<button style="--c:${c}" data-k="${k}" data-v="${c}" aria-pressed="${L[k] === c}" aria-label="${n} ${c}"></button>`).join('')}</div>` : `<div class="chips">${Object.entries(o).map(([v, t]) => { const x = cerrada(k, v, S.seen); return `<button data-k="${k}" data-v="${v}" aria-pressed="${L[k] === v}" ${x ? 'disabled' : ''}>${t}${x ? ` · ${x}` : ''}</button>`; }).join('')}</div>`}</fieldset>`; };
    b.innerHTML = `<div class="fijas"><div class="tabs" role="group" aria-label="Partes del personaje">${Object.keys(P).map(k => `<button data-p="${k}">${k}</button>`).join('')}</div></div><div class="parte"></div><div class="pie"><button id="azar">Sorpréndeme</button><button class="main wide" data-go="cerrar">Listo</button></div>`;
    const c = b.querySelector('.parte'), pinta = () => { b.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', x.dataset.p === p)); c.innerHTML = p === 'Conjuntos' ? `<p>Empieza con un conjunto y luego cambia lo que quieras.</p><div class="chips">${Object.entries(CONJUNTOS).map(([n, q]) => `<button data-j="${n}"><i style="background:linear-gradient(135deg,${q.ropaColor} 50%,${q.ropaColor2} 50%)"></i>${n}</button>`).join('')}</div>` : P[p].map(grupo).join(''); }; pinta();
    b.onclick = e => {
      const t = e.target.closest('[data-p]'), j = e.target.closest('[data-j]'), x = e.target.closest('[data-k]'); if (t) { this.g.deEspaldas = false; p = t.dataset.p; fx.ui(); pinta(); b.scrollTop = 0; } if (j) { Object.assign(L, CONJUNTOS[j.dataset.j]); fx.voz(); this.g.relook(); }
      if (e.target.closest('#azar')) { for (const k of Object.values(P).flatMap(q => (q || []).map(y => y[0]))) { const o = OPC[k] || OPC.color, v = (Array.isArray(o) ? o : Object.keys(o)).filter(y => !cerrada(k, y, S.seen)); L[k] = v[Math.random() * v.length | 0]; } fx.eco(); this.g.relook(true); pinta(); }
      if (x) { L[x.dataset.k] = x.dataset.v; this.g.deEspaldas = x.dataset.k === 'espalda'; fx.nota(Math.random() * 5 | 0); c.querySelectorAll(`[data-k=${x.dataset.k}]`).forEach(o => o.setAttribute('aria-pressed', o === x)); this.g.relook(x.dataset.k === 'gesto'); }
    };
  }
  colecciones(b) {
    b.innerHTML = `<h3>Ecos <small>${S.ecos.length} de 10</small></h3><ol class="ecos">${ECOS.map(([n, t], i) => S.ecos.includes(i) ? `<li><b>${n}</b><p>${t}</p></li>` : `<li class="no"><b>Eco sin encontrar</b><p>${i < 5 ? 'Se ve a simple vista, si sabes mirar.' : i === 9 ? 'Cae del cielo, cuando el jardín canta.' : 'Se esconde hasta que lleves la voz justa.'}</p></li>`).join('')}</ol>${['aquora', 'nexora', 'solara', 'obsyra'].filter(k => S.mundos[k]).map(k => { const e = S.mundos[k].ecos; return `<h3>Ecos de ${VIAJES[k][0]} <small>${e.length} de 5</small></h3><ol class="ecos">${ECOS_DE[k].map(([n, t], i) => e.includes(i) ? `<li><b>${n}</b><p>${t}</p></li>` : '<li class="no"><b>Eco sin encontrar</b></li>').join('')}</ol>`; }).join('')}<h3>Inventos que cruzaron la pista <small>${S.inventos.length} de ${totalInventos()}</small></h3><p>${S.inventos.length ? S.inventos.map(k => { const [c, p, z] = k.split('-'); return `${PIEZAS.cuerpo[c][0]} + ${PIEZAS.paso[p][0].toLowerCase()} + ${PIEZAS.corazon[z][0].toLowerCase()}`; }).join(' · ') : 'Todavía ninguno. Ovo te espera en su taller.'}</p><h3>Insignias <small>${S.badges.length} de ${Object.keys(INSIGNIAS).length}</small></h3><ul class="ins">${Object.entries(INSIGNIAS).map(([k, [n, d]]) => `<li class="${S.badges.includes(k) ? '' : 'no'}"><b>${n}</b><p>${d}</p></li>`).join('')}</ul>`;
  }
  mapa(b) {
    const st = this.g.sitio; b.innerHTML = `<div class="mapw"><canvas width="640" height="640" role="img" aria-label="Mapa de ${st ? VIAJES[st.id][0] : 'Lumia'}"></canvas></div><div><h3>${st ? VIAJES[st.id][0] : 'Lumia'} <small>${st ? '' : `${S.percent} % despierta`}</small></h3><p>El color muestra lo que ya despertaste.</p><h3>Los mundos</h3>${this.mundosLista()}</div>`; this.viajes(b); if (st) return this.mapaDe(b.querySelector('canvas'), st);
    const c = b.querySelector('canvas'), x = c.getContext('2d'), n = 160, im = x.createImageData(n, n), K = 640 / 156, X = v => (v + 78) * K;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const wx = (i / n - .5) * 156, wz = (j / n - .5) * 156, r = Math.hypot(wx, wz), k = (j * n + i) * 4; if (r > 73) { im.data[k + 3] = 0; continue; }
      const h = height(wx, wz), lit = 1 + (h - height(wx - 1.5, wz - 1.5)) * .35, a = clamp(awakeAt(wx, wz) * 1.3); let q = h < -.75 ? [110, 215, 255] : r > 67 ? [255, 170, 150] : [96 + h * 12, 100 + h * 9, 224];
      for (const [x0, z0, x1, z1] of PATHS) { const dx = x1 - x0, dz = z1 - z0, t = clamp(((wx - x0) * dx + (wz - z0) * dz) / (dx * dx + dz * dz)); if (Math.hypot(wx - x0 - dx * t, wz - z0 - dz * t) < 1.8) q = [255, 194, 220]; } if (r < 12.5) q = [255, 170, 210];
      const l = (q[0] * .3 + q[1] * .55 + q[2] * .15) * .42; for (let m = 0; m < 3; m++) im.data[k + m] = (l * (m === 2 ? 1.35 : 1) * (1 - a) + q[m] * a) * lit; im.data[k + 3] = 255;
    }
    const o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(o, 0, 0, 640, 640);
    x.textAlign = 'center'; x.lineJoin = 'round'; const pin = (px, pz, t, col, dy = -14) => { x.fillStyle = col; x.strokeStyle = '#0d0a1f'; x.lineWidth = 6; x.beginPath(); x.arc(X(px), X(pz), 9, 0, 7); x.stroke(); x.fill(); x.font = '600 21px Figtree, sans-serif'; const w = x.measureText(t).width / 2 + 6, tx = clamp(X(px), w, 640 - w); x.strokeText(t, tx, X(pz) + dy); x.fillStyle = '#fff1f8'; x.fillText(t, tx, X(pz) + dy); };
    pin(0, 0, 'Diapasón', '#ff5fa8'); pin(-42, -4, 'Jardín que Canta', S.done.jardin ? '#ffe27a' : '#fff'); pin(30, -38, 'Habitación Imposible', S.done.casa ? '#ffe27a' : '#fff'); pin(42, 12, 'Taller de Ovo', S.done.taller ? '#ffe27a' : '#fff'); pin(-36, 42, 'Faro de Sereno', '#fff'); pin(-6.5, 13, 'Copa', '#ffd36a', 26); if (S.quest > 0) pin(-26, -26, 'Laguna', '#7fdcff');
    S.ecos.forEach(i => { x.fillStyle = '#ff9ad5'; const [a, , d] = ECO_POS[i]; x.save(); x.translate(X(a), X(d)); x.rotate(.785); x.fillRect(-6, -6, 12, 12); x.restore(); });
    const P = this.g.mapPos(); x.save(); x.translate(X(P.x), X(P.z)); x.rotate(-P.a); x.fillStyle = '#fff'; x.strokeStyle = '#ff2f8a'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 17); x.lineTo(12, -11); x.lineTo(0, -5); x.lineTo(-12, -11); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
  mapaDe(c, st) {
    const x = c.getContext('2d'), n = 160, im = x.createImageData(n, n), L = st.R + 4, K = 320 / L, X = v => (v + L) * K, q = document.createElement('canvas'); q.width = q.height = 1; const lee = {}, col = h => { if (!lee[h]) { const v = parseInt(h.slice(1), 16); lee[h] = [v >> 16, v >> 8 & 255, v & 255]; } return lee[h]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = (i / n * 2 - 1) * L, wz = (j / n * 2 - 1) * L, r = Math.hypot(wx, wz), k = (j * n + i) * 4; if (r > st.R) continue; const h = st.y(wx, wz), a = clamp(awakeAt(wx, wz) * 1.3), lit = 1 + (h - st.y(wx - 1.2, wz - 1.2)) * .3; let p = col(st.suelo(wx, wz, r, .5)); if (st.agua !== undefined && h < st.agua) p = p.map((v, m) => v * .45 + [79, 200, 240][m] * .55); const l = (p[0] * .3 + p[1] * .55 + p[2] * .15) * .42; for (let m = 0; m < 3; m++) im.data[k + m] = (l * (m === 2 ? 1.35 : 1) * (1 - a) + p[m] * a) * lit; im.data[k + 3] = 255; }
    q.width = q.height = n; q.getContext('2d').putImageData(im, 0, 0); x.drawImage(q, 0, 0, 640, 640); x.textAlign = 'center'; x.lineJoin = 'round'; x.font = '600 21px Figtree, sans-serif';
    const pin = (a, b2, t, f) => { x.fillStyle = f; x.strokeStyle = '#0d0a1f'; x.lineWidth = 6; x.beginPath(); x.arc(X(a), X(b2), 9, 0, 7); x.stroke(); x.fill(); const w = x.measureText(t).width / 2 + 6, tx = clamp(X(a), w, 640 - w); x.strokeText(t, tx, X(b2) - 14); x.fillStyle = '#fff1f8'; x.fillText(t, tx, X(b2) - 14); };
    for (const k in st.npcs) pin(st.npcs[k].position.x, st.npcs[k].position.z, k, '#ffe27a'); const [t, p] = st.meta(); if (p) pin(p[0], p[1], Object.values(st.npcs).some(g => Math.hypot(g.position.x - p[0], g.position.z - p[1]) < 5) ? '' : 'Aquí', '#ff5fa8'); void t; if (st.id !== 'isla') pin(-14, 39, 'Portal', '#b9a6ff'); st.m.ecos.forEach(i => { const e = st.ecos[i].position; x.fillStyle = '#ff9ad5'; x.fillRect(X(e.x) - 5, X(e.z) - 5, 10, 10); });
    const P = this.g.mapPos(); x.save(); x.translate(X(P.x), X(P.z)); x.rotate(-P.a); x.fillStyle = '#fff'; x.strokeStyle = '#ff2f8a'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 17); x.lineTo(12, -11); x.lineTo(0, -5); x.lineTo(-12, -11); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
  /* ---- Actividades ---- */
  garden(on, a) {
    const e = $('#activity'); e.hidden = !on; document.body.classList.toggle('acting', on); if (!on) return;
    const free = S.done.jardin; e.innerHTML = `<p id="amsg">${free ? 'El jardín es tuyo. Lo que dejes sembrado sonará en toda Lumia.' : 'Toca la tierra para sembrar. Haz que el jardín repita lo que tararea la campana.'}</p><div class="chips">${[['campana', 'Campana'], ['flauta', 'Flauta'], ['cuerda', 'Cuerda']].map(([k, n]) => `<button data-i="${k}" aria-pressed="${a.inst === k}">${n}</button>`).join('')}</div><div class="chips">${free ? '' : '<button id="oir" class="main">Oír la campana</button><button id="pis">Pista</button>'}<button id="limpiar">Limpiar</button><button id="salir">Salir</button></div>`;
    e.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { a.inst = b.dataset.i; fx.nota(2, a.inst); e.querySelectorAll('[data-i]').forEach(o => o.setAttribute('aria-pressed', o === b)); }; });
    if (!free) { e.querySelector('#oir').onclick = () => a.hum(); e.querySelector('#pis').onclick = () => a.pista(); } e.querySelector('#limpiar').onclick = () => a.clear(); e.querySelector('#salir').onclick = () => a.exit();
  }
  shop(on, a) {
    const e = $('#activity'); e.hidden = !on; document.body.classList.toggle('acting', on); if (!on) return; const msg = $('#amsg')?.textContent || '', N = { cuerpo: 'Cuerpo', paso: 'Movimiento', corazon: 'Corazón' };
    e.innerHTML = `<p id="amsg" aria-live="polite"></p><div class="parts">${Object.entries(PIEZAS).map(([k, o]) => `<fieldset><legend>${N[k]}</legend><div class="chips">${Object.entries(o).map(([v, [n, d]]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${a.sel[k] === v}"><b>${n}</b><small>${d}</small></button>`).join('')}</div></fieldset>`).join('')}</div><div class="chips"><button id="soltar" class="main">Soltar en la pista</button><button id="pis">Pista</button><button id="salir">Salir</button><span>${S.inventos.length} de ${totalInventos()} inventos logrados</span></div>`; $('#amsg').textContent = msg;
    e.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => a.pick(b.dataset.k, b.dataset.v); }); e.querySelector('#soltar').onclick = () => a.go(); e.querySelector('#pis').onclick = () => a.pista(); e.querySelector('#salir').onclick = () => a.exit(); this.shopBusy(!!a.run);
  }
  shopMsg(t) { const e = $('#amsg'); if (e) e.textContent = t; }
  shopBusy(b) { document.querySelectorAll('#activity button').forEach(x => { x.disabled = b; }); }
}
