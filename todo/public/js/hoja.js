'use strict';
/* ---------- pintar ---------- */
let cola; const luego = () => { cola ||= requestAnimationFrame(() => { cola = 0; pintar(); }); };
// Al repintar se conserva el foco del teclado; si el botón ya no está, pasa al primero que quede
const llave = n => ['a', 'id', 'v', 'go', 'i', 'd', 't'].map(k => n.dataset[k] || '').join('|');
function cambia(e, h) {
  const n = document.activeElement, on = n && n !== e && e.contains(n) && n.matches('button'), k = on && llave(n), kv = on && n.matches(':focus-visible'); e.innerHTML = e._h = h; ponMinis(e); if (!on) return;
  const b = [...e.querySelectorAll('button')]; (b.find(x => llave(x) === k) || (kv && b[0]))?.focus?.({ preventScroll: true });
}
function pintar() { if (!db) return;
  if (arr?.on || des?.on) return; if (R[0] === 'nota' && M.get(R[1]) && !M.get(R[1]).del && !!M.get(R[1]).st !== esT) return ir();
  for (const e of V.querySelectorAll('[data-p]')) { const h = partes[e.dataset.p]?.() ?? ''; if (e._h !== h) { cambia(e, h); if (e.dataset.p === 'fr' && h) ponVerso(); } }
  eds.forEach(e => e.root.isConnected ? e.sync() : (e.flush(), eds.delete(e))); lado(); if ($('sheet').open) hojaPartes(); if (FO.open && $('fn')) pintaFoco(); if (VI.open) pintaVisor();
}
async function ponVerso() {
  const e = $('vs'); if (!e) return; if (S.vt && S.mode === 't') return e.remove();
  const k = VS[nDia(hoy()) % VS.length], [b, c, v, w] = k.split('/').map(Number), s = document.createElement('small'); e.textContent = VT[k]; s.className = 'soft'; s.textContent = `${LB[b - 1].n} ${c}:${v}${w ? '-' + w : ''} (RV1909)`; e.append(s);
}
const DEST = [['dia-', 'Hoy', 'sol'], ['bandeja', 'Bandeja', 'in'], null, ['cal', 'Calendario', 'plan'], ['explorar', 'Explorar', 'mas']];
// cam: por dónde se llegó a esta pantalla, sin contar Hoy, que es donde empieza todo. También queda en el
// historial del navegador: así el botón de la app, el «atrás» del celular y recargar coinciden
let cam = []; const ys = new Map(); history.scrollRestoration = 'manual';
const esHoy = r => r[0] === 'dia' && r[1] === hoy();
const atras = () => cam.findLast(h => { const [k, v] = parteR(h); return !['nota', 'proyecto', 'objetivo'].includes(k) || (M.has(v) && !M.get(v).del); }) || 'dia-' + hoy();
const regresa = () => { const h = atras(); history.state?.de === h ? history.back() : go(h); };
const lugar = () => cam.findLast(h => !h.startsWith('nota-')) || 'dia-' + hoy();
const parteR = h => { const i = h.indexOf('-'); return i < 0 ? [h] : [h.slice(0, i), h.slice(i + 1)]; };
const nomR = h => { const [k, v] = parteR(h), e = M.get(v), c = t => t.length > 24 ? t.slice(0, 23).trim() + '…' : t; return k === 'dia' ? (v === hoy() ? 'Hoy' : cap(cerca(v))) : CAL.includes(k) ? 'Calendario' : k === 'nota' && e ? c(notaNm(e)) : (k === 'proyecto' || k === 'objetivo') && e ? c(e.name) : k === 'etiqueta' ? c('@' + decodeURIComponent(v)) : { bandeja: 'Bandeja', planes: 'Planes', cierre: 'Cierre', proyectos: 'Proyectos', notas: 'Notas', plantillas: 'Plantillas', repiten: 'Se repiten', explorar: 'Explorar', habitos: 'Hábitos', pomodoro: 'Pomodoro', actualidad: 'Actualidad', papelera: 'Papelera', datos: 'Ajustes', lista: 'Lista' }[k] || 'Volver'; };
const donde = () => { const [k, v] = R[0] === 'nota' ? parteR(lugar()) : R; return k === 'dia' ? (v === hoy() ? 'dia-' : 'cal') : CAL.includes(k) ? 'cal' : k === 'bandeja' ? 'bandeja' : 'explorar'; };
const rutaCal = () => `${CAL.includes(S.cal) ? S.cal : ancho.matches ? 'semana' : 'horas'}-${hoy()}`;
const ruta = k => k === 'dia-' ? k + hoy() : k === 'cal' ? rutaCal() : k;
function lado() { if (!db) return;
  const n = enBandeja().length, aq = donde(), h = DEST.map(x => x ? `<button data-go="${ruta(x[0])}" ${x[0] === aq ? 'aria-current="page"' : ''}>${ico(x[2])}${x[1]}${x[2] === 'in' && n ? ` ${n}` : ''}</button>` : `<button class="add" data-a="cap" aria-label="Capturar">${ico('add')}</button>`).join('');
  if ($('nav')._h !== h) cambia($('nav'), h);
  if (ancho.matches) {
    const ps = proys(), fv = favs(), yo = R.filter(Boolean).join('-'), it = (g, t, i = '', x = '', on = g === yo) => `<button data-go="${esc(g)}" ${on ? 'aria-current="page"' : ''}>${i && ico(i)}<span class="un">${t}</span>${x ? `<span class="n">${x}</span>` : ''}</button>`, b = p => it('proyecto-' + p.id, esc(p.name));
    const s = `<p class="lg"><img src="/icon.svg" alt="">Todo</p>${area()}<button class="pri" data-a="cap">${ico('add')}Capturar</button><button data-a="buscar">${ico('bus')}<span class="un">Buscar</span><span class="n"><kbd>/</kbd></span></button>` + it(ruta('dia-'), 'Hoy', 'sol', '', aq === 'dia-') + it('bandeja', 'Bandeja', 'in', n) + it(rutaCal(), 'Calendario', 'plan', '', aq === 'cal') + it('planes', 'Planes', 'plan', '', ['planes', 'objetivo', 'cierre'].includes(R[0])) + it('proyectos', 'Proyectos', 'carp') + it('notas', 'Notas', 'nota', '', R[0] === 'notas' || (R[0] === 'nota' && lugar() === 'notas')) + it('explorar', 'Explorar', 'mas') + (fv.length ? '<h3>Favoritos</h3>' + fv.map(x => it(x[0], esc(x[1]))).join('') : '') + grupos().map(g => { const h = ps.filter(p => gde(p) === g.id); return h.length ? `<h3>${esc(g.name)}</h3>` + h.map(b).join('') : ''; }).join('') + '<h3>Listas y proyectos</h3>' + ps.filter(p => !gde(p)).map(b).join('') + '<button class="soft" data-a="nuevo">Crear lista o proyecto</button>' + (etiquetas().length ? '<h3>Etiquetas</h3>' + etiquetas().slice(0, 12).map(([t]) => it('etiqueta-' + encodeURIComponent(t), '@' + esc(t))).join('') : '') + '<span class="sp"></span>' + it('datos', 'Cuenta y ajustes');
    if ($('side')._h !== s) cambia($('side'), s);
  }
}
const titulo_ = () => { document.title = (V.querySelector('h1')?.textContent || V.querySelector('.ti')?.value || 'Nota') + ' · Todo'; };
function ir() { if (!db) return;
  renombra(); eds.forEach(e => e.flush()); eds.clear(); act = null; if (rec) { rec.stop(); rec = null; }
  if (location.hash === '#cal') history.replaceState(null, '', '#' + rutaCal());
  const h = location.hash.slice(1); let r = parteR(h);
  if (!Object.hasOwn(W, r[0]) || (['dia', ...CAL].includes(r[0]) && !(/^\d{4}-\d\d-\d\d$/.test(r[1] || '') && iso(day(r[1])) === r[1]))) r = ['dia', hoy()];
  const misma = R[0] === r[0], de = R.filter(Boolean).join('-'), a = r.filter(Boolean).join('-'); const st = history.state?.cam, vino = de !== a && (st || cam.includes(a));
  ys.set(de, scrollY);
  // Cambiar de fecha dentro del calendario, o de un día a otro, no es entrar a otro lugar
  if (st) cam = st; else { const paso = r[0] === 'dia' ? R[0] === 'dia' : (r[0] === 'planes' && R[0] === 'planes') || (CAL.includes(r[0]) && CAL.includes(R[0])); cam = esHoy(r) ? [] : cam.includes(a) ? cam.slice(0, cam.indexOf(a)) : de === a || paso || esHoy(R) ? cam : [...cam, de].slice(-30); history.replaceState({ cam, de }, ''); }
  R = r; partes = {}; if (CAL.includes(r[0]) && S.cal !== r[0]) { S.cal = r[0]; guS(); }
  const ht = W[r[0]](r[1]); V.innerHTML = (esHoy(r) || ht.includes('class="volver"') ? '' : volver()) + ht; montar(V); tic(); pintar(); aLaHora(); if (!misma || !CAL.includes(r[0])) scrollTo(0, vino && ys.get(a) || 0); titulo_(); if (hallar) { muestra(hallar, V); hallar = ''; } if (h === 'cap') { history.replaceState(null, '', '#dia-' + hoy()); captura(); }
}
function montar(n) { for (const e of n.querySelectorAll('[data-ed]')) { const { ed: id, day: d, area: a } = e.dataset; Editor(e, id, () => M.get(id) || { id, k: 'e', title: '', st: '', day: d, area: a, at: Date.now(), tags: [] }, M.get(id)?.k === 'f' ? 'Escribe lo que siempre se repite' : d ? 'Escribe tus apuntes del día' : M.get(id)?.st ? 'Escribe pasos, enlaces o acuerdos' : 'Escribe aquí'); } }
// Lleva a la línea donde está lo que se buscó
let hallar = '';
function muestra(q, n) { q = norm(q); if (!q) return; const d = [...n.querySelectorAll('.bl')].find(d => [...d.querySelectorAll('.c')].some(c => norm(limpio(c.textContent)).includes(q))); if (!d) return; eds.forEach(e => e.root.contains(d) && e.despliega(d.dataset.i)); d.scrollIntoView({ block: 'center' }); d.classList.add('hal'); setTimeout(() => d.classList.remove('hal'), 2600); }
const go = h => { if (location.hash === '#' + h) ir(); else location.hash = h; };

/* ---------- hoja de tarea ---------- */
let H = null, pila = [];
// Cada grupo de opciones muestra lo ya elegido y se abre al tocarlo
const grupoH = (k, t, ab) => `<details class="opc"${ab ? ' open' : ''}><summary><b>${t}</b><span data-h="r${k}"></span></summary><div data-h="${k}"></div></details>`;
function hoja(id, atras) {
  const e = M.get(id); if (!e) return; renombra(); const pag = R[0] === 'nota' && R[1] === id; eds.forEach(x => $('sheet').contains(x.root) && (x.flush(), eds.delete(x))); if (!$('sheet').open) pila = []; else if (!atras && H) pila.push(H); H = id; const av = $('sheet').contains(TO); document.body.append(TO);
  $('sheet').innerHTML = `<div class="in"><div class="row nca"><button class="volver" data-a="hback">${pila.length ? '‹ ' + esc(M.get(pila.at(-1))?.title.slice(0, 26)) : 'Cerrar'}</button><span class="sp"></span><span class="gu soft sm">Se guarda solo</span><span data-h="ac" class="row"></span></div><textarea class="ti" rows="1" data-ti="${id}" aria-label="Tarea" placeholder="Tarea">${esc(e.title)}</textarea>${dirs(e.title)}${grupoH('cu', 'Fecha', pag)}${grupoH('pr', 'Prioridad y energía', pag)}${grupoH('do', 'Proyecto y etiquetas', pag)}${pag ? '' : `<div class="hno">${cb('Nota', `<button class="chip con" data-a="amplia" data-id="${id}">${ico('amp')}Ampliar</button>`)}${barra()}<div data-ed="${id}"></div><div data-h="pl"></div></div>`}<div data-h="im"></div>${pag ? '' : `${cb('Subtareas')}<div data-h="su"></div>${fSub(id)}`}<div class="row" style="margin-top:18px"><button class="sec" data-a="masop" data-id="${id}">Más opciones</button><button class="soft" data-a="del" data-id="${id}" style="color:var(--bad)">Borrar</button></div></div>`;
  if (!$('sheet').open) $('sheet').showModal(); if (av) $('sheet').append(TO); $('sheet').scrollTop = 0; montar($('sheet')); hojaPartes(); if (R[0] === 'explorar' && buscado) hallar = buscado; if (hallar) { muestra(hallar, $('sheet')); hallar = ''; }
}
function hojaPartes() {
  const e = M.get(H); if (!e || e.del) return $('sheet').close(); const T = hoy(), sel = document.activeElement?.id, DU = [5, 15, 30, 45, 60, 90, 120];
  const chip = (a, v, t, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${t}</button>`, opt = (l, v) => l.map(x => `<option value="${x[0]}" ${v === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('');
  const o = {
    ac: `${abierta(e) ? `<button class="pri" data-a="foco" data-id="${e.id}">${S.foco?.id === e.id ? 'Volver al foco' : 'Empezar'}</button>` : ''}<button class="sec" data-a="hok">${e.st === 'done' ? 'Reabrir' : 'Completar'}</button>`,
    rcu: [e.due && cap(cerca(e.due)), e.due && e.time && hora(e.time), e.rep && repTx(e.rep)].filter(Boolean).join(', ') || (e.st === 'some' ? 'Algún día' : 'Sin fecha'),
    rpr: ([e.frog && e.frog === (e.due || T) && 'la más importante', PR[e.p]?.toLowerCase(), EN[e.en] && EN[e.en].toLowerCase() + ' energía', e.min && dura(e.min)].filter(Boolean).join(', ') || 'sin definir').replace(/^./, c => c.toUpperCase()),
    rdo: [esc(M.get(e.proj)?.name || ''), objAb(M.get(e.obj)) && esc(M.get(e.obj).name), e.st !== 'next' && e.st !== 'some' && e.st !== 'done' && ES[e.st], !M.get(e.proj) && AR[ar(e)], ...(e.tags || []).map(t => '@' + esc(t))].filter(Boolean).join(', ') || 'Ninguno',
    cu: `<div class="chips" style="margin-top:4px">${[[T, 'Hoy'], [add(T, 1), 'Mañana'], [add(lunes(T), 7), 'Próxima semana'], ['', 'Sin fecha']].map(x => chip('due', x[0], x[1], (e.due || '') === x[0])).join('')}</div><div class="g2"><label><span class="lbl">Fecha</span><input type="date" id="f-due" data-c="due" value="${e.due || ''}"></label><label><span class="lbl">Hora</span><input type="time" id="f-time" data-c="time" value="${e.time || ''}"></label></div><span class="lbl">Repetir</span><button class="fld" id="f-rep" data-a="repe">${ico('rep')}<span>${e.rep ? cap(repTodo(e.rep, e.hist?.length)) : 'No se repite'}</span></button>${repInfo(e)}${e.due && abierta(e) ? `<button class="sec" data-a="ics" data-id="${e.id}" style="margin-top:14px">Llevar a mi calendario</button>` : ''}`,
    pr: `<span class="lbl" style="margin-top:4px">Prioridad</span><div class="chips">${Object.entries(PR).map(([k, v]) => chip('pri', k, `<b>${k}</b> ${v}`, e.p === k)).join('')}<button class="chip" data-a="sapo" aria-pressed="${!!e.frog && e.frog === (e.due || T)}" title="Lo primero que harás ese día">La más importante</button></div><span class="lbl">Energía que pide</span><div class="chips">${Object.entries(EN).map(([k, v]) => chip('ener', k, v, e.en === k)).join('')}</div><span class="lbl">Cuánto dura${e.foc ? ` <span class="soft">(llevas ${dura(e.foc)} de foco)</span>` : ''}</span><div class="chips">${[...new Set([...DU, ...(e.min ? [e.min] : [])])].sort((a, b) => a - b).map(m => chip('dur', m, dura(m), e.min === m)).join('')}</div>`,
    do: `<div class="g2 pri0"><label><span class="lbl">Estado</span><select id="f-st" data-c="st">${opt(Object.entries(e.st === 'done' ? { done: 'Hecha', ...ES } : ES), e.st)}</select></label><label><span class="lbl">Lista o proyecto</span><select id="f-proj" data-c="proj"><option value="">Ninguno</option>${[[1, 'Listas'], [0, 'Proyectos']].map(([l, n]) => { const o = all(p => p.k === 'p' && !!p.l === !!l && (p.st !== 'fin' || p.id === e.proj)).sort(abc); return o.length ? `<optgroup label="${n}">${o.map(p => `<option value="${p.id}" ${p.id === e.proj ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label></div>${(l => l.length ? `<label><span class="lbl">Aporta a la meta</span><select id="f-obj" data-c="obj"><option value="">Ninguna</option>${l.map(x => `<option value="${x.id}" ${x.id === e.obj ? 'selected' : ''}>${esc(x.name)} (${perN(x.per)})</option>`).join('')}</select></label>` : '')(objs(x => !x.st || x.id === e.obj))}<span class="lbl">Etiquetas</span><div class="chips">${(e.tags || []).map(t => `<button class="chip" aria-pressed="true" data-a="tag" data-t="${esc(t)}">@${esc(t)} ✕</button>`).join('')}${etiquetas().filter(x => !(e.tags || []).includes(x[0])).slice(0, 5).map(x => `<button class="chip" data-a="tag" data-t="${esc(x[0])}">@${esc(x[0])}</button>`).join('')}<button class="chip" data-a="etq" data-id="${e.id}">Agregar etiqueta</button></div><span class="lbl">Área</span><div class="chips">${Object.entries(AR).map(([k, v]) => chip('tar', k, v, ar(e) === k)).join('')}</div>`,
    im: tira(e.id), pl: sugP(e.id, 1), su: hijos(e.id).length ? lista(hijos(e.id)) : ''
  };
  for (const n of $('sheet').querySelectorAll('[data-h]')) if (n._h !== o[n.dataset.h]) cambia(n, o[n.dataset.h]); if (sel) $(sel)?.focus();
}
// El aviso de cierre llega un instante después: si ya se abrió otra tarea, no es para ella
$('sheet').addEventListener('close', () => { if ($('sheet').open) return; renombra(); eds.forEach(x => $('sheet').contains(x.root) && (x.flush(), eds.delete(x))); arriba().append(TO); H = null; pila = []; $('sheet').innerHTML = ''; luego(); });
$('box').addEventListener('close', () => { if (boxFn.borr != null) { S.borr = boxFn.borr; delete boxFn.borr; guS(); } if (rec) { rec.stop(); rec = null; } if ($('box').contains(TO)) arriba().append(TO); });
