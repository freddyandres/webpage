'use strict';
/* ---------- qué hacer ahora ---------- */
// Una tarea sin duración cuenta como media hora
// animo: la energía que la persona dijo tener; como los minutos, dura hasta que la quite o cierre la app
let tengo = 0, animo = '', salta = new Set(), verH = 0;
const guS = () => put({ ...S }, 1);
const dur = e => e.min || 30;
const jor = () => { const a = aMin(S.ini || '08:00'), z = aMin(S.fin || '18:00'); return z > a ? [a, z] : [480, 1080]; };
const laboral = () => { const d = new Date().getDay(), m = ahoraM(), [a, z] = jor(); return d > 0 && d < 6 && m >= a && m < z; };
const activa = e => abierta(e) && e.st !== 'wait' && e.st !== 'some';
const sigueH = () => all(e => activa(e) && e.due === hoy() && e.time && aMin(e.time) > ahoraM() + 10).sort((a, b) => a.time.localeCompare(b.time))[0];
function elegir() {
  const T = hoy(), m = ahoraM(), sg = sigueH(), hueco = sg ? aMin(sg.time) - m : 0, zona = laboral() ? 't' : 'p', l = [];
  for (const e of all(e => activa(e) && vis(e) && !hijos(e.id).some(abierta))) {
    // Una subtarea hereda la fecha, la prioridad y la marca de más importante de su tarea
    const pa = e.parent && M.get(e.parent), due = e.due || pa?.due || '', p = e.p || pa?.p, t = due === T && e.time ? aMin(e.time) : -1, en = e.en || pa?.en || '', pide = ' bma'.indexOf(en || ' '), hay = ' bma'.indexOf(animo || ' ');
    if (due ? due > T : e.st !== 'next' || enLista(e)) continue;
    if (t > m + 10 || (tengo && dur(e) > tengo) || (hay > 0 && pide > hay && t < 0)) continue;
    let s = 0, w = 'Es una siguiente acción';
    if (due === T) { s += 26; w = 'Es para hoy'; }
    if (due && due < T) { s += 34 + Math.min(diff(T, due), 10); w = 'Venció ' + (diff(T, due) === 1 ? 'ayer' : 'el ' + fmt(due, { day: 'numeric', month: 'long' })); }
    if (e.foc) { s += 8; w = 'Ya la empezaste'; }
    s += { A: 40, B: 22, C: 6 }[p] || 0; if (p === 'A') w = due && due < T ? w : 'Es obligatoria';
    if (e.frog === T || pa?.frog === T) { s += 70; w = 'Es la más importante de hoy'; }
    else if (e.top === T || pa?.top === T) { s += 50; w = 'Es prioridad de hoy'; }
    if (t >= 0) { if (m < t + dur(e)) { s += 200; w = (t > m ? 'Es a las ' : 'Empezó a las ') + hora(e.time); } else w = 'Era a las ' + hora(e.time); }
    // Lo que pide justo la energía que hay va primero; lo que no la dice queda después
    if (animo && en === animo) { s += 60; if (e.frog !== T && e.top !== T && p !== 'A' && !(due && due < T)) w = 'Va con tu energía de ahora'; }
    if (ar(e) === zona) s += 10;
    if (hueco && dur(e) > hueco && t < 0) s -= 60;
    l.push({ e, w, s });
  }
  l.sort((a, b) => b.s - a.s || orden(a.e, b.e));
  if (l.length && l.every(x => salta.has(x.e.id))) salta.clear();
  return { ...l.find(x => !salta.has(x.e.id)), n: l.length, sg, hueco };
}

/* ---------- el cielo: a qué altura va el día, de 6 a. m. a 10 p. m. ---------- */
const DE = 360, HA = 1320, frac = m => Math.min(1, Math.max(0, (m - DE) / (HA - DE))), alto = f => 84 * Math.sin(Math.PI * f);
const ARCO = 'M' + Array.from({ length: 33 }, (_, i) => `${(i / 32 * 100).toFixed(1)} ${(100 - alto(i / 32)).toFixed(1)}`).join('L');
const cielo = () => `<div class="ci" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${ARCO}"/></svg><i class="so"></i></div>`;
const franja = () => { const m = ahoraM(); return m < 300 || m >= 1140 ? 'no' : m < 660 ? 'ma' : m >= 930 ? 'ta' : 'me'; };
function tic() { const r = document.documentElement.style, f = frac(ahoraM()); r.setProperty('--m', ahoraM()); r.setProperty('--x', f * 100 + '%'); r.setProperty('--y', alto(f) + '%'); }
// La tarea que está en la tarjeta no se repite en la lista de abajo
let enAhora = '';
const aLas = t => (/^1:/.test(hora(t)) ? 'la ' : 'las ') + hora(t);
function pAhora() {
  const T = hoy(), r = elegir(), { e, sg } = r, f = S.foco && M.get(S.foco.id), nb = enBandeja().length, enf = f && abierta(f); enAhora = enf ? f.id : e?.id || '';
  const lib = enf ? '' : tengo || animo ? [tengo && `Tienes ${dura(tengo)}`, animo && `${EN[animo]} energía`].filter(Boolean).join(', ') : sg ? (r.hueco < 60 ? `Te quedan ${dura(r.hueco)}, hasta ${aLas(sg.time)}` : `Libre hasta ${aLas(sg.time)}`) : '';
  let c;
  if (enf) c = `<h2>${esc(f.title)}</h2><p class="po">${S.foco.pau ? 'En pausa' : 'En curso'}</p><div class="row"><button class="sol" data-a="fvol">Volver al foco</button></div>`;
  else if (e) c = `<h2><button data-a="abrir" data-id="${e.id}">${esc(e.title)}</button></h2><p class="po">${[r.w, e.min && dura(e.min), EN[e.en] && e.en !== animo && EN[e.en].toLowerCase() + ' energía', M.get(e.parent) && 'en ' + esc(M.get(e.parent).title), M.get(e.proj)?.name && !M.get(e.proj).del && esc(M.get(e.proj).name)].filter(Boolean).join(', ')}</p><div class="row"><button class="sol" data-a="foco" data-id="${e.id}">Empezar</button><button class="li" data-a="ok" data-id="${e.id}">Completar</button>${r.n > 1 ? `<button class="lt" data-a="otrat" data-id="${e.id}">Otra</button>` : ''}</div>`;
  else {
    const h = habs().find(h => !h.log?.[T]);
    if (tengo) c = `<h2>Nada de ${dura(tengo)}${animo ? ` con ${EN[animo].toLowerCase()} energía` : ''}</h2><p class="po">Las tareas sin duración cuentan como media hora.</p>`;
    else if (animo) c = `<h2>Nada para ${EN[animo].toLowerCase()} energía</h2><p class="po">Lo que queda hoy pide más. Descansa un momento o pásalo a otro día.</p>`;
    else if (h) c = `<h2>${esc(h.name)}</h2><p class="po">${h.mini ? 'La versión corta: ' + esc(h.mini) : 'Un hábito que falta hoy'}</p><div class="row"><button class="sol" data-a="hab" data-id="${h.id}" data-d="${T}">Hecho</button></div>`;
    else c = `<h2>${tareas(x => activa(x) && x.due === T).length ? 'Un respiro' : 'Todo al día'}</h2><p class="po">${nb ? 'Buen momento para ordenar la Bandeja.' : 'Anota lo que tengas en mente o adelanta algo de mañana.'}</p><div class="row">${nb ? `<button class="sol" data-a="aclarar">Aclarar la Bandeja</button>` : '<button class="sol" data-a="cap">Capturar</button>'}<button class="lt" data-go="dia-${add(T, 1)}">Ver mañana</button></div>`;
  }
  return `<section class="mo" data-h="${franja()}" aria-label="Qué hacer ahora"><p class="mo-t"><b>Ahora</b>${sp(lib)}${(tengo || animo) && !enf ? '<button data-a="tengo">Quitar</button>' : ''}</p>${c}</section>`;
}
// Lo que se usa de vez en cuando va en un solo menú
const energia = () => opciones('¿Cuánta energía tienes?', Object.entries(EN).map(([k, v]) => [v, () => { animo = k; salta.clear(); pintar(); }]));
const minutos = () => opciones('¿Cuánto tiempo tienes?', [5, 15, 30, 60].map(n => [n === 60 ? 'Una hora' : n + ' minutos', () => { tengo = n; salta.clear(); pintar(); }]));
// La más importante del día: una sola. «Ahora» la propone primero y queda señalada en la lista
const impHoy = () => all(e => tarea(e) && vis(e) && e.frog === hoy())[0], paraImp = () => tareas(e => activa(e) && e.due && e.due <= hoy()).sort(ORD);
function eligeImp() {
  const T = hoy(), y = impHoy(), l = paraImp(); if (!l.length) return toast('Primero agrega una tarea para hoy'); const quita = cede => all(x => x.frog === T && vis(x)).forEach(x => P(x.id, { frog: '', ...(cede ? { top: '' } : {}) })), llenas = prios().length >= PMAX;
  opciones('¿Cuál es la más importante hoy?', [...l.slice(0, 15).map(e => [(e === y ? '✓ ' : '') + e.title, () => paso('Es la más importante de hoy', () => { quita(llenas && e !== y && !esPrio(e)); P(e.id, { frog: T, top: T, due: T, st: e.st === 'in' ? 'next' : e.st }); salta.clear(); })]), y && ['Quitar la marca', () => paso('Marca quitada', () => quita())]]);
}
// Prioridades principales: hasta tres por día. e.top es el día; la más importante (frog) es la primera de ellas
const PMAX = 3, esPrio = e => e.top === hoy() || e.frog === hoy(), rango = e => e.frog === hoy() ? 2 : e.top === hoy() ? 1 : 0;
const prios = () => all(e => tarea(e) && vis(e) && esPrio(e) && (e.st === 'done' ? iso(new Date(e.doneAt || 0)) === hoy() : activa(e) && e.due && e.due <= hoy())).sort((a, b) => rango(b) - rango(a) || ORD(a, b));
function pPrio() {
  const l = prios(), T = hoy(), f = $('ppf'), h = l.filter(e => e.st === 'done').length; if (f) { f.hidden = l.length >= PMAX; f.dataset.x = JSON.stringify({ due: T, top: T, ...(impHoy() ? {} : { frog: T }) }); }
  return cb('Prioridades principales', `<button class="soft" data-a="eprio">${l.length ? 'Cambiar' : 'Elegir'}</button>`) + (l.length ? lista(l, T, 1) + (h === l.length ? '<p class="soft pp-n">Cumpliste tus prioridades de hoy.</p>' : '') : '<p class="soft pp-n">Hasta tres cosas que harían bueno este día.</p>');
}
function eligePrio() {
  const T = hoy(), y = prios(), l = [...y, ...tareas(e => activa(e) && !esPrio(e) && (!e.due || e.due <= T)).sort((a, b) => !!b.due - !!a.due || ORD(a, b))].slice(0, 40); if (!l.length) return $('ppf')?.elements.t.focus();
  caja(`<h2>Prioridades principales</h2><p class="soft">Elige hasta tres. Pasan a ser de hoy.</p><div class="tbl">${l.map(e => `<div class="tb"><label><input type="checkbox" data-pp="${e.id}"${y.includes(e) ? ' checked' : ''}><span><b>${esc(e.title)}</b><small>${e.due ? (e.due < T ? 'Vencida' : 'Hoy') : 'Sin fecha'}</small></span></label></div>`).join('')}</div><div class="row"><button class="pri" data-a="bop" data-i="0">Guardar</button><button class="soft" data-a="bx">Cancelar</button></div>`, {
    sel: y.map(e => e.id), tope() { $('box').querySelectorAll('[data-pp]').forEach(i => { i.disabled = !i.checked && boxFn.sel.length >= PMAX; }); },
    op() {
      const s = boxFn.sel.filter(i => M.get(i) && !M.get(i).del); cerrar(); if (s.join() === y.map(e => e.id).join()) return;
      paso('Prioridades guardadas', () => { y.filter(e => !s.includes(e.id)).forEach(e => P(e.id, { top: '', frog: '' })); const una = s.some(i => M.get(i).frog === T) ? '' : s.find(i => M.get(i).st !== 'done'); s.forEach(i => { const e = M.get(i); P(i, { top: T, ...(i === una ? { frog: T } : {}), ...(e.st === 'done' ? {} : { due: T, st: e.st === 'in' ? 'next' : e.st }) }); }); salta.clear(); });
    }
  }); boxFn.tope();
}
document.addEventListener('change', e => { const i = e.target.dataset.pp, f = boxFn; if (!i || !f?.tope) return; f.sel = e.target.checked ? [...f.sel, i] : f.sel.filter(x => x !== i); f.tope(); });
function menuHoy() {
  const T = hoy(), l = tareas(e => e.due && e.due <= T && e.st !== 'some'), v = l.filter(e => e.due < T).length;
  opciones('Opciones de Hoy', [l.length > 0 && [impHoy() ? 'Cambiar la más importante' : 'Elegir la más importante', eligeImp], (v || l.some(e => !e.time)) && ['Acomodar mi día', acomodar], conSec('ah') && ['Tengo poco tiempo', minutos], conSec('ah') && ['¿Cuánta energía tengo?', energia], v && [v === 1 ? 'Reprogramar la vencida' : 'Reprogramar vencidas', () => A.reprog()], ['Ver mis planes', () => go('planes')], ['Cerrar el día', cerrarDia], ['Elegir qué secciones ver', secciones]]);
}

/* ---------- foco ---------- */
const FO = $('foco'); let fTic, chispa;
const fMs = () => { const f = S.foco; return f ? f.ac + (f.pau ? 0 : Date.now() - f.de) : 0; };
const reloj = ms => { const s = Math.abs(Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const focHoy = () => S.fd?.[0] === hoy() ? S.fd[1] : 0;
function enfoca(id) {
  const e = M.get(id); if (!e || !abierta(e)) return; if (S.po) poFin(); if (S.foco && S.foco.id !== id) sumaFoco();
  if (!S.foco) { S.foco = { id, min: tengo || e.min || 25, de: Date.now(), ac: 0, pau: 0 }; guS(); if (e.st === 'in') P(id, { st: 'next' }); }
  try { chispa ||= new (window.AudioContext || window.webkitAudioContext)(); chispa.resume?.(); } catch {}
  if ($('sheet').open) $('sheet').close(); abreFoco();
}
// Guarda en la tarea los minutos trabajados; un cronómetro olvidado suma como mucho cuatro horas
function sumaFoco() {
  const f = S.foco; if (!f) return 0; const n = Math.min(240, Math.round(fMs() / 6e4)); delete S.foco;
  if (n) { S.fd = [hoy(), focHoy() + n]; const e = M.get(f.id); if (e && !e.del) P(f.id, { foc: (e.foc || 0) + n }, 1); } guS(); return n;
}
function abreFoco() { if (!S.foco || !M.get(S.foco.id)) return; if (!FO.open) FO.showModal(); pintaFoco(); ticFoco(); despierta(); }
let luz; async function despierta() { try { luz = await navigator.wakeLock?.request('screen'); } catch {} }
function pintaFoco(fin) {
  if (!FO.open) return; let c;
  if (fin) {
    const r = elegir();
    c = `<div class="fo" data-h="${franja()}"><div class="row"><button class="li" data-a="fsal">Volver a hoy</button></div><div class="fo-c"><p>Completaste «${esc(fin.t)}»${fin.n ? ` en ${dura(fin.n)} de foco` : ''}.${fin.r ? ` ${compara(fin.r[1], fin.r[2])}.` : ''}${focHoy() > fin.n ? ` Hoy llevas ${dura(focHoy())}.` : ''}</p>${r.e ? `<h1>${esc(r.e.title)}</h1><p>Es lo que sigue. ${r.w}${r.e.min ? ', dura ' + dura(r.e.min) : ''}.${fin.n >= 45 ? ' Antes, levántate cinco minutos.' : ''}</p><div class="row" style="margin-top:22px"><button class="sol" data-a="foco" data-id="${r.e.id}">Empezar</button></div>` : '<h1>No queda nada para este momento</h1><p>Descansa. Te lo ganaste.</p>'}</div></div>`;
  } else {
    const e = M.get(S.foco?.id); if (!e) return FO.close(); const h = hijos(e.id);
    c = `<div class="fo" data-h="${franja()}"><div class="row" style="justify-content:space-between"><button class="li" data-a="fsal">Minimizar</button><button class="li" data-a="fdej">Dejarla por ahora</button></div><div class="fo-c">${cielo()}<p class="fo-n" id="fn" role="timer"></p><h1>${esc(e.title)}</h1>${tira(e.id, 'v')}${h.length ? lista(h) : ''}<div class="row"><button class="sol" data-a="fok">Completar</button><button class="li" data-a="fpau">${S.foco.pau ? 'Seguir' : 'Pausar'}</button><button class="li" data-a="fmas">5 min más</button><button class="li" data-a="fnota">${notaTx(e) ? 'Ver la nota' : 'Tomar nota'}</button></div></div><form class="fo-i" data-f="foco"><input name="t" aria-label="Anotar algo en la Bandeja sin salir del foco" placeholder="Anota una distracción" autocomplete="off" enterkeyhint="done"><button class="li">Guardar</button><p id="fi" role="status"></p></form></div>`;
  }
  if (FO._h === c) return; const i = FO.querySelector('.fo-i input'), v = i?.value, on = i && i === document.activeElement; cambia(FO, c); const n = FO.querySelector('.fo-i input'); if (n && v) n.value = v; if (n && on) n.focus();
}
function ticFoco() {
  const f = S.foco, e = f && M.get(f.id), b = $('fop');
  if (f && (!e || e.del || !abierta(e))) { sumaFoco(); if (FO.open && $('fn')) FO.close(); return ticFoco(); }
  if (!f) { b.hidden = true; clearInterval(fTic); fTic = 0; return; }
  fTic ||= setInterval(ticFoco, 1000);
  const q = f.min * 6e4 - fMs(), t = q >= -999 ? reloj(Math.max(0, q) + 999) : '+' + reloj(q); b.hidden = FO.open;
  if (FO.open) { if ($('fn')) { $('fn').textContent = t; const p = Math.min(1, fMs() / (f.min * 6e4)), s = FO.querySelector('.so'); s.style.left = p * 100 + '%'; s.style.bottom = alto(p) + '%'; } } else { const h = `<b>${t}</b><span>${f.pau ? 'En pausa: ' : ''}${esc(e.title)}</span>`; if (b._h !== h) b.innerHTML = b._h = h; b.setAttribute('aria-label', 'Volver al foco: ' + e.title); }
  document.title = `${t} ${e.title}`;
  if (q <= 0 && !f.av && !f.pau) { f.av = 1; guS(); suena(); avisa('Se cumplió el tiempo', e.title); if ($('fi')) $('fi').textContent = 'Se cumplió el tiempo. Completa la tarea o suma cinco minutos.'; }
}
function suena() { try { const a = chispa, t = a.currentTime; [[660, 0], [880, .18]].forEach(([h, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = h; o.connect(g).connect(a.destination); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.16, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .7); o.start(t + d); o.stop(t + d + .75); }); } catch {} navigator.vibrate?.([120, 80, 120]); }
FO.addEventListener('close', () => { if (FO.open) return; try { luz?.release(); } catch {} luz = null; arriba().append(TO); FO._h = ''; FO.innerHTML = ''; ticFoco(); titulo_(); luego(); });

/* ---------- avisos ---------- */
// Funcionan mientras la app está abierta; con la app cerrada avisa el calendario del teléfono (ver «Llevar a mi calendario»)
const avisadas = new Set();
async function avisa(t, b) { if (!('Notification' in window) || Notification.permission !== 'granted') return; try { const r = await navigator.serviceWorker?.getRegistration(); r ? await r.showNotification(t, { body: b, icon: '/icon.png', tag: 'todo' }) : new Notification(t, { body: b, icon: '/icon.png' }); } catch {} }
function revisaAvisos() {
  if (S.avi == null || S.avi === '') return; const T = hoy(), m = ahoraM();
  for (const e of all(e => activa(e) && e.due === T && e.time)) { const f = aMin(e.time) - +S.avi, k = e.id + T + e.time; if (m >= f && m - f < 3 && !avisadas.has(k)) { avisadas.add(k); const t = +S.avi && m < aMin(e.time) ? `En ${dura(aMin(e.time) - m)}` : 'Es la hora'; toast(`${t}: ${e.title}`, () => hoja(e.id), 'Abrir'); suena(); avisa(t, e.title); } }
}

/* ---------- cerrar el día ---------- */
const hechasHoy = () => all(e => tarea(e) && vis(e) && e.k === 'e' && ((e.st === 'done' && e.doneAt && iso(new Date(e.doneAt)) === hoy()) || e.hist?.some(h => iso(new Date(h[1])) === hoy()))).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
function cerrarDia() {
  const T = hoy(), M1 = add(T, 1), q = tareas(e => activa(e) && e.due && e.due <= T), man = () => [...q.filter(e => boxFn.sel.has(e.id)), ...tareas(e => activa(e) && e.due === M1)], h = hechasHoy().length, f = focHoy();
  caja(`<h2>Cerrar el día</h2><p>${h ? `Hiciste ${h === 1 ? 'una tarea' : h + ' tareas'}${f ? ` y ${dura(f)} de foco` : ''}.` : f ? `Trabajaste ${dura(f)} con foco.` : 'Hoy no completaste tareas. Mañana empieza con una sola.'}</p>${resMed()}${q.length ? `<span class="lbl">Pasan a mañana. Quita las que no.</span><div class="chips">${q.map(e => `<button class="chip" data-a="csel" data-id="${e.id}" aria-pressed="true">${esc(e.title)}</button>`).join('')}</div>` : ''}<div id="cm"></div><div class="row" style="margin-top:20px"><button class="pri" data-a="bop" data-i="0">Cerrar el día</button><button class="soft" data-a="bx">Todavía no</button></div>`, {
    sel: new Set(q.map(e => e.id)), pri: '', man() { const l = man().slice(0, 8); if (!l.some(e => e.id === boxFn.pri)) boxFn.pri = (l.find(e => e.frog === M1) || {}).id || ''; $('cm').innerHTML = l.length ? `<span class="lbl">¿Con cuál empiezas mañana?</span><div class="chips">${l.map(e => `<button class="chip" data-a="cpri" data-id="${e.id}" aria-pressed="${e.id === boxFn.pri}">${esc(e.title)}</button>`).join('')}</div>` : ''; },
    op() { const { sel, pri } = boxFn; cerrar(); if (S.foco) sumaFoco(); S.cie = T; guS(); if (sel.size || pri) paso(sel.size ? (sel.size === 1 ? 'Una tarea pasó a mañana' : sel.size + ' tareas pasaron a mañana') : 'Mañana ya tiene su primera tarea', () => { sel.forEach(id => P(id, { due: M1, frog: '', time: M.get(id).due === T ? M.get(id).time || '' : '' })); if (pri) { all(x => x.frog === M1 && x.id !== pri).forEach(x => P(x.id, { frog: '' })); P(pri, { frog: M1 }); } }); else toast('Día cerrado'); }
  }); boxFn.man();
}
