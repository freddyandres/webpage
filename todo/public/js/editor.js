'use strict';
/* ---------- avisos y cuadros ---------- */
let tt, und; const TO = $('toast');
// El aviso va siempre en el cuadro que esté encima
const arriba = () => [$('visor'), $('box'), $('foco'), $('sheet')].find(d => d.open) || document.body;
function toast(t, f, l = 'Deshacer') { und = f; clearTimeout(tt); arriba().append(TO); TO.innerHTML = `<span>${esc(t)}</span>${f ? `<button data-a="und">${l}</button>` : ''}`; TO.hidden = false; tt = setTimeout(() => TO.hidden = true, 6500); }
let boxFn = {};
function caja(html, fn = {}) { boxFn = fn; $('box').className = fn.cl || ''; const av = $('box').contains(TO); document.body.append(TO); $('box').innerHTML = `<div class="in">${html}</div>`; if (!$('box').open) $('box').showModal(); ponMinis($('box')); if (av) $('box').append(TO); $('box').querySelector('[autofocus]')?.focus(); }
const cerrar = () => { $('box').close(); arriba().append(TO); };
function preguntar(q, ops, inp) { caja(`<h2>${esc(q)}</h2>${inp ? `<input id="bx" autofocus aria-label="${esc(q)}" placeholder="${esc(inp.ph)}" value="${esc(inp.v)}">` : ''}<div class="row" style="margin-top:14px">${ops.map((o, i) => `<button class="${i ? 'sec' : 'pri'}" data-a="bop" data-i="${i}">${esc(o[0])}</button>`).join('')}</div>`, { op: i => { const v = $('bx')?.value.trim(); if (inp && !v && !inp.op) return $('bx').focus(); cerrar(); ops[i][1](v); } }); }

// Una lista de opciones, una por renglón. Las vacías se saltan
function opciones(t, l) { l = l.filter(Boolean); caja(`<div class="row cah"><h2 class="sp">${esc(t)}</h2><button class="soft" data-a="bx">Cerrar</button></div><div class="men">${l.map((o, i) => `<button data-a="bop" data-i="${i}"${o[2] ? ' class="mal"' : ''}>${esc(o[0])}</button>`).join('')}</div>`, { op: i => { cerrar(); l[i][1](); } }); }

/* ---------- dictado ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec;
function dictar(btn, on) {
  if (rec) { const r = rec; rec = null; r.stop(); return; }
  if (!SR) return toast('Este navegador no dicta dentro de la app. Usa el micrófono de tu teclado.');
  if (!S.voz) { S.voz = 1; put({ ...S }, 1); toast('Tu dispositivo puede enviar el audio a su proveedor para reconocerlo. La app no lo guarda.'); }
  const r = rec = new SR(); r.lang = 'es-CO'; r.continuous = true; r.interimResults = false; btn.classList.add('rec'); btn.setAttribute('aria-pressed', 'true');
  r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) on(e.results[i][0].transcript.trim()); };
  r.onerror = e => { if (['no-speech', 'aborted'].includes(e.error)) return; rec = null; toast(e.error === 'not-allowed' ? 'Falta el permiso del micrófono. Actívalo en los ajustes del navegador.' : 'No se pudo dictar. Usa el micrófono de tu teclado.'); };
  r.onend = () => { if (rec === r) { try { return r.start(); } catch { rec = null; } } btn.classList.remove('rec'); btn.removeAttribute('aria-pressed'); };
  r.start();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { rec?.stop(); rec = null; eds.forEach(e => e.flush()); } });

/* ---------- editor por bloques ---------- */
const BT = [['p', 'Texto'], ['todo', 'Tarea'], ['chk', 'Casilla de lista'], ['h1', 'Título'], ['h2', 'Subtítulo'], ['h3', 'Título pequeño'], ['pleg', 'Sección plegable'], ['ul', 'Lista'], ['ol', 'Lista numerada'], ['tab', 'Tabla'], ['q', 'Cita'], ['hr', 'Separador'], ['nota', 'Nota dentro de esta'], ['plan', 'Plantilla']];
const NIV = { h1: 1, h2: 2, h3: 3 };
const esTab = b => b?.t === 'tab';
const eds = new Set(); let act = null;
function Editor(root, id, mk, ph) {
  // Las casillas cuya tarea está borrada, o aún no baja de la nube, no se muestran pero se conservan en su lugar
  let oc = []; const lee = () => { oc = []; const r = []; for (const b of M.get(id)?.blocks || []) { if (b.ref && (!M.get(b.ref) || M.get(b.ref).del)) oc.push([b, r.at(-1)?.i]); else r.push({ ...b }); } return r; };
  // mold: se está editando una plantilla, así que sus casillas todavía no son tareas
  const mold = M.get(id)?.k === 'f'; const tipos = mold ? BT.filter(x => x[0] !== 'nota') : BT; let bl = lee(), tm, pop, pi = 0, cur, dirty = 0;
  if (!bl.length) bl = [{ i: uid(), t: 'p', x: '' }];
  root.innerHTML = '<div class="ed"></div>'; const ed = root.firstChild, D = new Map();
  const at = i => bl.findIndex(b => b.i === i), ce = i => { const d = D.get(i); return d.cel?.isConnected && d.contains(d.cel) ? d.cel : d.querySelector('.c'); };
  const pos = () => { const s = getSelection(); if (!s.rangeCount) return 0; const r = s.getRangeAt(0).cloneRange(); r.selectNodeContents(ce(cur)); r.setEnd(s.focusNode, s.focusOffset); return r.toString().length; };
  // El texto de una línea puede estar repartido en varios nodos; las posiciones siempre se cuentan sobre el texto plano
  const cae = (c, p) => { const w = document.createTreeWalker(c, 4); let n, u; while ((n = w.nextNode())) { if (p != null) { if (p <= n.length) return [n, p]; p -= n.length; } u = n; } return u ? [u, u.length] : [c, 0]; };
  const foco = (i, p, z = p) => { if (ple.size) despliega(i); const c = ce(i), s = getSelection(), r = document.createRange(); c.focus(); r.setStart(...cae(c, p)); r.setEnd(...cae(c, z)); s.removeAllRanges(); s.addRange(r); cur = i; su = [p ?? c.textContent.length, z ?? c.textContent.length]; };
  // Fuera de la línea que se escribe, los enlaces no son editables: así se abren con un toque
  function viste(c, t, x) { if (t === 'todo' || t === 'hr' || !conMarca.test(x)) { c.textContent = x; return; } c.innerHTML = rica(x, aDonde); if (c !== document.activeElement) for (const a of c.querySelectorAll('a')) a.contentEditable = 'false'; }
  const pone = (i, x) => { const b = bl[at(i)]; viste(ce(i), b.t, x); b.x = esTab(b) ? txt(b) : x; };
  let su = [0, 0]; const prueba = document.createElement('div');
  function linea(b) {
    let d = D.get(b.i); if (!d) { d = document.createElement('div'); D.set(b.i, d); d.dataset.i = b.i; }
    const e = b.ref && M.get(b.ref), on = e ? e.st === 'done' : b.on && !esTab(b); d.className = 'bl' + (on ? ' done' : ''); d.dataset.t = b.t;
    if (esTab(b)) {
      const p = d.cel?.isConnected && d.contains(d.cel) ? rc(d) : [0, 0]; d.innerHTML = tablaH(b.x, b.on, null, 1) + '<button class="mf" data-tb="f" tabindex="-1" aria-hidden="true" title="Agregar fila">+</button><button class="mf mc" data-tb="c" tabindex="-1" aria-hidden="true" title="Agregar columna">+</button>';
      for (const c of d.querySelectorAll('.c')) { c.contentEditable = 'plaintext-only'; if (c.contentEditable !== 'plaintext-only') c.contentEditable = 'true'; viste(c, 'p', c.textContent); } d.cel = celda(d, ...p); return d;
    }
    delete d.cel; d.innerHTML = `${b.t === 'todo' || b.t === 'chk' ? `<button class="ck ${e?.p ? 'p' + e.p : ''}" role="checkbox" aria-checked="${!!on}" aria-label="Completar"></button>` : ''}<div class="c" contenteditable="${b.t === 'hr' ? 'false' : 'plaintext-only'}" role="textbox" aria-label="${BT.find(x => x[0] === b.t)?.[1] || 'Texto'}" data-ph="${{ p: bl.length === 1 ? ph || 'Escribe, o usa / para insertar' : '', todo: 'Tarea', chk: 'Elemento', h1: 'Título', h2: 'Subtítulo', h3: 'Título pequeño' }[b.t] || ''}"></div>${b.t === 'todo' && !mold ? '<button class="go" aria-label="Abrir tarea">Abrir</button>' : ''}`;
    const c = d.querySelector('.c'); if (c.contentEditable !== 'plaintext-only' && b.t !== 'hr') c.contentEditable = 'true'; viste(c, b.t, e ? e.title : b.x); return d;
  }
  const pinta = b => { const d = linea(b); d.insertAdjacentHTML('beforeend', `${NIV[b.t] ? '<button class="pg" hidden></button>' : ''}<button class="mv" tabindex="-1" aria-label="Mover esta línea" title="Arrastra para mover. Toca para ver opciones">${ico('mv')}</button>`); if (!pend) { pend = 1; queueMicrotask(secciones); } return d; };
  /* secciones: bajo un título va todo hasta otro igual o mayor, o hasta un separador.
     Plegar es una forma de ver y no un cambio de la nota: se guarda aparte, en los ajustes */
  const ple = new Set(S.ple?.[id]); let pend = 0;
  const finSec = n => { const v = NIV[bl[n].t]; do n++; while (n < bl.length && bl[n].t !== 'hr' && !(NIV[bl[n].t] <= v)); return n; };
  const ocultas = () => { const s = new Set(); for (let n = 0; n < bl.length; n++) if (NIV[bl[n].t] && ple.has(bl[n].i)) { const z = finSec(n); while (++n < z) s.add(bl[n].i); n--; } return s; };
  const aLaVista = (n, d) => { const s = ocultas(); do n += d; while (bl[n] && s.has(bl[n].i)); return bl[n]; };
  function secciones() { pend = 0; const s = ocultas(); bl.forEach((b, n) => { const d = D.get(b.i), g = d.querySelector(':scope > .pg'); d.classList.toggle('ple', s.has(b.i)); if (!g) return; const k = finSec(n) - n - 1, c = ple.has(b.i); g.hidden = !k; g.dataset.n = c ? k : ''; g.setAttribute('aria-expanded', !c); g.setAttribute('aria-label', c ? `Mostrar la sección, ${k === 1 ? 'una línea' : k + ' líneas'}` : 'Plegar la sección'); }); }
  function guardaPle() { const g = { ...S.ple }, l = [...ple].filter(i => at(i) >= 0); if (l.length) g[id] = l; else delete g[id]; S.ple = g; guS(); }
  const pliega = i => { ple.delete(i) || ple.add(i); secciones(); guardaPle(); if (cur && ocultas().has(cur)) { document.activeElement?.blur(); cur = null; } };
  function despliega(i) { const n = at(i); let si; bl.slice(0, n).forEach((b, k) => { if (ple.has(b.i) && NIV[b.t] && finSec(k) > n) si = ple.delete(b.i); }); if (si) { secciones(); guardaPle(); } }
  // Mover o borrar una línea nunca deja otra escondida sin querer: si queda en una sección plegada, la abre
  const sinEsconder = f => { const an = ocultas(); f(); for (const i of ocultas()) if (!an.has(i)) despliega(i); secciones(); guarda(); };
  /* mover: un título plegado viaja con toda su sección */
  const grupos_ = () => { const s = ocultas(), g = []; for (const b of bl) s.has(b.i) ? g.at(-1).push(b) : g.push([b]); return g; }, enG = i => grupos_().findIndex(x => x[0].i === i);
  function coloca(i, n) {
    const g = grupos_(), a = enG(i); if (a < 0 || n < 0 || n > g.length || n === a || n === a + 1) return;
    sinEsconder(() => { const [q] = g.splice(a, 1); if (n > a) n--; const sig = g[n]?.[0]; g.splice(n, 0, q); bl = g.flat(); for (const b of q) ed.insertBefore(D.get(b.i), sig ? D.get(sig.i) : null); });
  }
  const mueve = d => { const i = cur, p = pos(), a = enG(i); coloca(i, d < 0 ? a - 1 : a + 2); foco(i, p); D.get(i).scrollIntoView({ block: 'nearest' }); };
  function duplica(i) { const b = bl[at(i)], g = grupos_()[enG(i)], n = nuevo(b.t, txt(b), g.at(-1).i, !b.ref && b.on); dirty = 1; flush(); guarda(); D.get(n.i).scrollIntoView({ block: 'nearest' }); }
  function borraL(i) {
    const n = at(i), b = bl[n], sig = bl[n + 1]?.i; if (b.ref) { dirty = 1; flush(); return paso('Tarea a la papelera', () => P(b.ref, { del: Date.now() })); }
    b.x = txt(b); sinEsconder(() => { if (bl.length === 1) nuevo('p', ''); quita(i); });
    toast('Línea borrada', () => {
      if (!eds.has(api)) { const l = [...(M.get(id)?.blocks || [])], k = l.findIndex(x => x.i === sig); l.splice(k < 0 ? l.length : k, 0, b); return P(id, { blocks: l }); }
      const k = at(sig) < 0 ? bl.length : at(sig); bl.splice(k, 0, b); ed.insertBefore(pinta(b), bl[k + 1] ? D.get(bl[k + 1].i) : null); guarda();
    });
  }
  function menuLinea(i) { const a = enG(i), n = grupos_().length; if (a < 0) return; opciones('Opciones de la línea', [a > 0 && ['Subir', () => coloca(i, a - 1)], a < n - 1 && ['Bajar', () => coloca(i, a + 2)], ['Duplicar', () => duplica(i)], ['Borrar', () => borraL(i), 1]]); }
  let arr = null; const sinMarca = () => ed.querySelectorAll('.dst,.dsf').forEach(d => d.classList.remove('dst', 'dsf'));
  function destino() {
    const g = grupos_(), a = enG(arr.i), v = g.map((x, k) => [D.get(x[0].i), k]).filter(x => x[0].offsetHeight), q = v.find(([d]) => { const r = d.getBoundingClientRect(); return arr.v < r.top + r.height / 2; }); sinMarca(); arr.n = q ? q[1] : g.length;
    if (arr.n !== a && arr.n !== a + 1) q ? q[0].classList.add('dst') : v.at(-1)[0].classList.add('dsf');
  }
  function rueda() { if (!arr?.on) return; const sc = root.closest('dialog') || document.scrollingElement, d = arr.v < 110 ? -9 : arr.v > innerHeight - 120 ? 9 : 0; if (d) { sc.scrollTop += d; destino(); } requestAnimationFrame(rueda); }
  const suelta = si => { const z = arr; arr = null; if (!z) return; sinMarca(); ed.querySelectorAll('.arr').forEach(d => d.classList.remove('arr')); if (!si) return; if (!z.on) menuLinea(z.i); else coloca(z.i, z.n); };
  ed.addEventListener('pointerdown', e => { const m = e.target.closest('.mv'); if (!m || e.button) return; e.preventDefault(); m.setPointerCapture(e.pointerId); arr = { i: m.parentNode.dataset.i, y: e.clientY, v: e.clientY }; });
  ed.addEventListener('pointermove', e => { if (!arr) return; arr.v = e.clientY; if (!arr.on) { if (Math.abs(arr.v - arr.y) < 6) return; arr.on = 1; cierra(); D.get(arr.i).classList.add('arr'); rueda(); } destino(); });
  // Sin esto el navegador toma el arrastre por un deslizamiento y a veces se traga el siguiente toque
  ed.addEventListener('touchstart', e => { if (e.target.closest('.mv')) e.preventDefault(); }, { passive: false });
  ed.addEventListener('pointerup', () => suelta(1)); ed.addEventListener('pointercancel', () => suelta());
  // lin: lo que se está escribiendo, sea una línea o la celda activa. txt: la línea entera, o toda la tabla
  const lin = b => ce(b.i).textContent.replace(/\n/g, ' '), celdas = d => [...d.querySelectorAll('tr')].map(r => [...r.querySelectorAll('.c')]), celda = (d, r, c) => { const g = celdas(d), f = g[Math.min(r, g.length - 1)]; return f[Math.min(c, f.length - 1)]; };
  const rc = d => [d.cel.closest('tr').rowIndex, d.cel.parentNode.cellIndex], txt = b => esTab(b) ? textoT(celdas(D.get(b.i)).map(r => r.map(c => c.textContent))) : lin(b);
  bl.forEach(b => ed.append(pinta(b)));
  // Una casilla con texto es una tarea; al salir de la línea se leen fecha, etiqueta y prioridad
  function tareaDe(b, fin) {
    const x = b.x.trim(); if (b.t !== 'todo' || !x || mold) return; const host = M.get(id) || mk(), base = { area: ar(host) || S.mode, proj: host.proj || '', origin: id };
    if (!b.ref) { const e = nueva({ ...base, title: x, st: base.proj ? 'next' : 'in' }); b.ref = e.id; b.raw = 1; }
    if (M.get(b.ref).title !== x) { P(b.ref, { title: x }); b.raw = 1; }
    if (fin && b.raw) { delete b.raw; const o = leer(x); if (o.due || o.p || o.min || o.tags.length || o.proj) { const e = M.get(b.ref); P(b.ref, { title: o.title, due: o.due || e.due || '', time: o.time || e.time || '', min: o.min || e.min, rep: o.rep || e.rep, p: o.p || e.p || '', tags: [...new Set([...(e.tags || []), ...o.tags])], proj: o.proj || e.proj || '', st: o.p === 'D' ? 'wait' : (o.due || o.proj) && e.st === 'in' ? 'next' : e.st }); b.x = o.title; ce(b.i).textContent = o.title; toast('Tarea: ' + [o.title, o.due && cerca(o.due), o.time && hora(o.time)].filter(Boolean).join(', ')); } }
  }
  const guarda = () => { dirty = 1; clearTimeout(tm); tm = setTimeout(flush, 350); };
  function flush(fin) {
    // Un editor ya cerrado guardó al cerrarse: si escribiera después, pisaría cambios más nuevos
    clearTimeout(tm); if (!eds.has(api)) return; if (!dirty && !(fin && bl.some(b => b.raw))) return; dirty = 0;
    for (const b of bl) if (b.t !== 'hr' && D.has(b.i)) { b.x = txt(b); if (b.t === 'todo') tareaDe(b, fin && (fin === true || fin === b.i)); }
    if (!M.has(id) && !bl.some(b => b.x.trim() || b.ref)) return;
    const o = M.get(id) || mk(), l = bl.map(({ raw, ...b }) => ({ ...b }));
    for (const [b, tras] of [...oc].reverse()) if (!l.some(x => x.i === b.i)) l.splice(tras ? l.findIndex(x => x.i === tras) + 1 || l.length : 0, 0, b);
    put({ ...o, blocks: l }, 1); luego();
  }
  const nuevo = (t, x, tras, on) => { const b = { i: uid(), t, x, ...(on ? { on: true } : {}) }; const n = tras ? at(tras) + 1 : bl.length; bl.splice(n, 0, b); const d = pinta(b); tras ? D.get(tras).after(d) : ed.append(d); return b; };
  const quita = i => { const b = bl[at(i)]; D.get(i).remove(); D.delete(i); bl.splice(at(i), 1); secciones(); if (b.ref) paso('Tarea a la papelera', () => P(b.ref, { del: Date.now() })); };
  function tipo(i, t) {
    const b = bl[at(i)]; if (!b) return; cierra();
    if (t === 'nota') return api.dentro(); const pl = t === 'pleg'; if (pl) t = 'h2';
    if (t === 'plan') { foco(i); return eligeModelo(api); } if (t === 'tab') return ponTabla(i, Array.from({ length: 3 }, () => Array(ancho.matches ? 3 : 2).fill('')), true);
    if (b.ref && t !== 'todo') { P(b.ref, { del: Date.now() }); delete b.ref; }
    b.t = b.t === t && t !== 'hr' && !pl ? 'p' : t; pinta(b); if (pl && finSec(at(i)) === at(i) + 1) nuevo('p', '', i); if (t === 'hr') { b.x = ''; foco(nuevo('p', '', i).i); } else foco(i); guarda();
  }
  function parte(p) {
    const b = bl[at(cur)], s = txt(b); b.x = s;
    if (!s && b.t !== 'p') return tipo(cur, 'p');
    const a = s.slice(0, p), z = s.slice(p); pone(b.i, a); if (b.t === 'todo') { dirty = 1; flush(b.i); }
    const n = nuevo(['todo', 'chk', 'ul', 'ol'].includes(b.t) ? b.t : 'p', z, b.i); foco(n.i, 0); guarda();
  }
  /* tablas */
  const enCelda = (i, r, c, p) => { const d = D.get(i); d.cel = celda(d, r, c); foco(i, p); d.cel.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  const va = (i, fin) => esTab(bl[at(i)]) ? enCelda(i, fin ? 1e9 : 0, 0, fin ? undefined : 0) : foco(i, fin ? undefined : 0);
  const tras = i => { const n = bl[at(i) + 1]; return n && n.t !== 'hr' ? n.i : nuevo('p', '', i).i; };
  const pasaT = (b, f, r, c) => { b.x = textoT(f); pinta(b); if (r != null) enCelda(b.i, r, c); guarda(); };
  // Si la línea está vacía se vuelve la tabla; si no, la tabla va debajo. Siempre queda dónde seguir escribiendo
  function ponTabla(i, f, on) {
    let b = bl[at(i)]; if (!esTab(b) && !lin(b).trim() && !b.ref && b.t !== 'hr') { b.t = 'tab'; b.x = textoT(f); b.on = !!on; pinta(b); } else b = nuevo('tab', textoT(f), i, on);
    if (at(b.i) === bl.length - 1) nuevo('p', '', b.i); enCelda(b.i, 0, 0, 0); guarda(); return b;
  }
  // Enter baja una fila. En la última agrega otra, y si esa ya estaba vacía, sale de la tabla
  function baja() {
    const b = bl[at(cur)], [r, c] = rc(D.get(cur)), f = filasT(txt(b)); if (r < f.length - 1) return enCelda(cur, r + 1, c);
    if (r > (b.on ? 1 : 0) && f[r].every(x => !x.trim())) { f.pop(); pasaT(b, f); return va(tras(b.i)); } f.push(f[0].map(() => '')); pasaT(b, f, r + 1, 0);
  }
  const orilla = arr => { const c = ce(cur), s = getSelection().getRangeAt(0).getClientRects()[0], k = c.getBoundingClientRect(); return !s || (arr ? s.top - k.top < 16 : k.bottom - s.bottom < 16); };
  function teclaT(e, b) {
    const d = D.get(cur), [r, c] = rc(d), f = celdas(d), n = f[0].length, k = e.key, fija = () => { e.preventDefault(); cierra(); }, i = cur, pi = at(i), sin = getSelection().isCollapsed;
    if (k === 'Tab') { if (e.shiftKey) { if (!r && !c) return; fija(); return enCelda(i, c ? r : r - 1, c ? c - 1 : n - 1); } fija(); if (c < n - 1) return enCelda(i, r, c + 1); if (r < f.length - 1) return enCelda(i, r + 1, 0); const g = filasT(txt(b)); g.push(Array(n).fill('')); return pasaT(b, g, r + 1, 0); }
    if (k === 'ArrowDown' && !e.shiftKey && orilla()) { fija(); return r < f.length - 1 ? enCelda(i, r + 1, c) : va(tras(i)); } if (k === 'ArrowUp' && !e.shiftKey && orilla(1)) { fija(); return r ? enCelda(i, r - 1, c) : pi && va(bl[pi - 1].i, 1); }
    if (k === 'ArrowRight' && sin && !e.shiftKey && pos() === lin(b).length && (c < n - 1 || r < f.length - 1)) { fija(); return c < n - 1 ? enCelda(i, r, c + 1, 0) : enCelda(i, r + 1, 0, 0); } if (k === 'ArrowLeft' && sin && !e.shiftKey && !pos() && (c || r)) { fija(); return c ? enCelda(i, r, c - 1) : enCelda(i, r - 1, n - 1); }
    if (k === 'Backspace' && sin && !pos() && !txt(b).trim()) { fija(); b.t = 'p'; b.x = ''; delete b.on; pinta(b); foco(i); guarda(); }
  }
  // Cada cambio de forma se puede deshacer; agregar no lo necesita
  function tabla(k) {
    const b = bl[at(cur)]; if (!esTab(b)) return; cierra(); const [r, c] = rc(D.get(cur)), f = filasT(txt(b)), h = b.on ? 1 : 0, i = b.i, mc = (g, a, z) => g.forEach(l => l.splice(z, 0, ...l.splice(a, 1))), que = (m, fn) => { dirty = 1; flush(); pasoEd(m, id, () => { fn(); dirty = 1; flush(); }); };
    if (k === 'f') { f.splice(r + 1, 0, f[0].map(() => '')); return pasaT(b, f, r + 1, 0); } if (k === 'c' || k === 'ci') { const n = c + (k === 'c' ? 1 : 0); f.forEach(l => l.splice(n, 0, '')); return pasaT(b, f, h ? 0 : r, n); }
    if (k === 'fs' || k === 'fb') { const z = r + (k === 'fs' ? -1 : 1); f.splice(z, 0, ...f.splice(r, 1)); return pasaT(b, f, z, c); } if (k === 'cs' || k === 'cd') { const z = c + (k === 'cs' ? -1 : 1); mc(f, c, z); return pasaT(b, f, r, z); }
    if (k === 'cab') { b.on = !b.on; return pasaT(b, f, r, c); } if (k === 'cop') return navigator.clipboard.writeText(textoT(f)).then(() => toast('Tabla copiada. Pégala en Excel o donde quieras.'), () => toast('No se pudo copiar'));
    if (k === 'fx') return que('Fila borrada', () => { f.splice(r, 1); pasaT(b, f, Math.min(r, f.length - 1), c); }); if (k === 'cx') return que('Columna borrada', () => { f.forEach(l => l.splice(c, 1)); pasaT(b, f, r, Math.min(c, f[0].length - 1)); });
    if (k === 'x') return que('Tabla borrada', () => { const n = tras(i); D.get(i).remove(); D.delete(i); bl.splice(at(i), 1); va(n); });
    if (k === 'az' || k === 'za') return que('Tabla ordenada', () => { const t = h ? f.splice(0, 1) : [], nu = f.every(l => !l[c].trim() || esNum(l[c])), s = k === 'az' ? 1 : -1; f.sort((x, y) => { const p = x[c].trim(), q = y[c].trim(); return !p || !q ? !p - !q : s * (nu ? valor(p) - valor(q) : limpio(p).localeCompare(limpio(q), 'es', { numeric: true })); }); pasaT(b, [...t, ...f], h, c); });
    const nu = numericas(f, b.on)[c], o = (v, t, si = 1) => si ? [[t, () => tabla(v)]] : []; menu([...o('fs', 'Subir la fila', r > h), ...o('fb', 'Bajar la fila', r >= h && r < f.length - 1), ...o('fx', 'Borrar la fila', f.length > 1), ...o('ci', 'Columna a la izquierda'), ...o('cs', 'Mover la columna a la izquierda', c > 0), ...o('cd', 'Mover la columna a la derecha', c < f[0].length - 1), ...o('az', nu ? 'Ordenar de menor a mayor' : 'Ordenar de la A a la Z', f.length > h + 1), ...o('za', nu ? 'Ordenar de mayor a menor' : 'Ordenar de la Z a la A', f.length > h + 1), ...o('cx', 'Borrar la columna', f[0].length > 1), ...o('cab', h ? 'Quitar la fila de títulos' : 'Usar la primera fila como títulos'), ...o('cop', 'Copiar la tabla'), ...o('x', 'Borrar la tabla')], D.get(i));
  }
  // La barra de arriba ofrece las opciones de tabla mientras se escribe en una
  const barraT = on => { for (const t of document.querySelectorAll('.tools')) if (t.parentNode.contains(root)) { if (on && !t.classList.contains('entab')) t.scrollLeft = 0; t.classList.toggle('entab', on); } };
  const cierra = () => { pop?.remove(); pop = null; };
  // ent: Enter elige la opción marcada en vez de partir la línea
  function menu(ops, el, ent) { cierra(); if (!ops.length) return; pi = 0; pop = document.createElement('div'); pop.className = 'pop'; ops.forEach((o, n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o[0]; b.className = n ? '' : 'on'; b.onpointerdown = e => e.preventDefault(); b.onclick = o[1]; pop.append(b); }); pop.ops = ops; pop.ent = ent; el.append(pop); if (el.cel?.isConnected) { const a = el.cel.getBoundingClientRect(), z = el.getBoundingClientRect(); pop.style.top = a.bottom - z.top + 4 + 'px'; pop.style.left = Math.max(0, Math.min(a.left - z.left, z.width - pop.offsetWidth)) + 'px'; } pop.scrollIntoView({ block: 'nearest' }); }
  let vn = 0;
  async function versiculo(i) {
    const n = ++vn, p = pos(), s = txt(bl[at(i)]).slice(0, p), m = s.match(RC), b = m && libro(m[1]); if (!b) return false;
    let r; try { r = await pasaje(b, +m[2], +m[3] || 0, +m[4] || 0); } catch (e) { if (n === vn && m[3]) menu([[e === 404 ? 'Ese capítulo no existe' : 'Sin conexión: el pasaje aparecerá cuando haya red', cierra]], D.get(i)); return true; }
    if (n !== vn || !D.has(i) || (!m[3] && !r.tx)) return true;
    if (r.err) { menu([[r.err, cierra]], D.get(i)); return true; }
    menu([[`${r.cita}: ${r.tx.length > 170 ? r.tx.slice(0, 170) + '…' : r.tx}`, () => { cierra(); const x = bl[at(i)], t = txt(x), a = p - m[0].length; pone(i, t.slice(0, a) + r.cita + t.slice(p)); const q = nuevo('q', `${r.tx} — ${r.cita} (RV1909)`, i); foco(nuevo('p', '', q.i).i); guarda(); }], ['Solo la cita', cierra]], D.get(i)); return true;
  }
  ed.addEventListener('focusin', e => { const d = e.target.closest('.bl'); if (d && e.target.classList.contains('c')) { cur = d.dataset.i; act = api; d.cel = esTab(bl[at(cur)]) ? e.target : null; barraT(!!d.cel); for (const a of e.target.querySelectorAll('a')) a.removeAttribute('contenteditable'); } });
  ed.addEventListener('focusout', e => { const d = e.target.closest('.bl'), k = e.target; if (d?.dataset.t === 'tab') setTimeout(() => { if (k.isConnected && k !== document.activeElement) viste(k, 'p', k.textContent.replace(/\n/g, ' ')); if (d.isConnected && !d.contains(document.activeElement)) { const f = filasT(txt(bl[at(d.dataset.i)])), nu = numericas(f, bl[at(d.dataset.i)].on); celdas(d).forEach(r => r.forEach((c, j) => c.parentNode.classList.toggle('nu', nu[j]))); } if (!ed.contains(document.activeElement)) barraT(false); }, 120); if (d && !d.contains(e.relatedTarget)) { dirty = 1; const i = d.dataset.i; setTimeout(() => { if (D.has(i)) { flush(i); const b = bl[at(i)], c = b && !esTab(b) && ce(i); if (c && c !== document.activeElement) viste(c, b.t, txt(b)); } if (!ed.contains(document.activeElement)) cierra(); }, 120); } });
  ed.addEventListener('input', ev => {
    if (!cur || !D.has(cur)) return; const b = bl[at(cur)], s = lin(b), enT = esTab(b); guarda();
    if (!ev.isComposing && b.t !== 'todo' && (conMarca.test(s) || ce(cur).firstElementChild)) { prueba.innerHTML = rica(s, aDonde); if (prueba.innerHTML !== ce(cur).innerHTML) { const p = pos(); viste(ce(cur), b.t, s); foco(cur, p); } }
    const en = b.t !== 'todo' && s.slice(0, pos()).match(/\[\[([^[\]]{0,80})$/); if (en) return sugiere(en[1]);
    const sm = !enT && s.match(/^\/([\p{L} ]*)$/u), q = sm && norm(sm[1]), vac = () => { b.x = ''; ce(b.i).textContent = ''; }; if (sm) return menu([...tipos.filter(x => norm(x[1]).includes(q)).map(x => [x[1], () => { vac(); tipo(b.i, x[0]); }]), ...(q ? modelos().filter(m => norm(m.name).includes(q)).slice(0, 6).map(m => [`Plantilla ${m.name}`, () => { cierra(); vac(); foco(b.i); usaAqui(api, m); }]) : [])], D.get(cur), 1);
    const at0 = b.t === 'p' && [[/^# /, 'h1'], [/^## /, 'h2'], [/^### /, 'h3'], [/^[-*] /, 'ul'], [/^1[.)] /, 'ol'], [/^\[ ?\] /, 'todo'], [/^> /, 'q'], [/^---$/, 'hr']].find(x => x[0].test(s.replace(/\u00a0/g, ' ')));
    if (at0) { b.x = s.replace(/\u00a0/g, ' ').replace(at0[0], ''); return tipo(b.i, at0[1]); }
    if (!enT && /\d$/.test(s.slice(0, pos()))) versiculo(cur); else { vn++; cierra(); }
  });
  ed.addEventListener('beforeinput', e => { if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { e.preventDefault(); pop?.ent ? pop.ops[pi][1]() : (cierra(), cur && D.has(cur) && esTab(bl[at(cur)]) ? baja() : parte(pos())); } });
  ed.addEventListener('keydown', e => {
    if (!cur || !D.has(cur) || e.isComposing) return; const n = at(cur), b = bl[n];
    if ((e.metaKey || e.ctrlKey) && !e.altKey) { const k = e.key.toLowerCase(), m = { b: '**', i: '_' }[k] || (e.shiftKey && k === 'h' && '=='); if (m) { e.preventDefault(); return marca(m); } if (k === 'k') { const [a, z] = rango(); if (z > a) { e.preventDefault(); e.stopPropagation(); return api.enlace(); } } }
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); cierra(); return mueve(e.key === 'ArrowUp' ? -1 : 1); }
    if (pop) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return cierra(); } if (e.key === 'Tab') { e.preventDefault(); return pop.ops[pi][1](); } if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); pop.children[pi].className = ''; pi = (pi + (e.key === 'ArrowDown' ? 1 : -1) + pop.ops.length) % pop.ops.length; pop.children[pi].className = 'on'; return pop.children[pi].scrollIntoView({ block: 'nearest' }); } }
    if (esTab(b)) return teclaT(e, b);
    if (e.key === 'Backspace' && getSelection().isCollapsed && pos() === 0) {
      if (b.t !== 'p') { e.preventDefault(); if (!txt(b) && b.ref) { delete b.x; const r = b.ref; delete b.ref; paso('Tarea a la papelera', () => P(r, { del: Date.now() })); b.x = ''; } else b.x = txt(b); return tipo(cur, 'p'); }
      if (n) { e.preventDefault(); const a = bl[n - 1], x = txt(b); if (a.t === 'hr') { quita(a.i); return guarda(); } if (esTab(a)) { if (!x) { quita(b.i); guarda(); } return va(a.i, 1); } const l = txt(a).length; pone(a.i, txt(a) + x); quita(b.i); foco(a.i, l); guarda(); }
    }
    const ot = e.key === 'ArrowUp' && pos() === 0 ? aLaVista(n, -1) : e.key === 'ArrowDown' && pos() === txt(b).length && aLaVista(n, 1); if (ot) { e.preventDefault(); va(ot.i, e.key === 'ArrowUp'); }
  });
  ed.addEventListener('paste', e => {
    const t = e.clipboardData.getData('text/plain'); e.preventDefault(); if (!t) return; const [a, z] = rango(), dir = /^https?:\/\/\S+$/.test(t.trim());
    if (dir && z > a && bl[at(cur)].t !== 'todo') return enlaza(a, z, t.trim());
    const html = pegado(e.clipboardData.getData('text/html')), hj = deHoja(t), it = agrupa(html || (hj ? mdT(hj.x, hj.on) : t.replace(/\r/g, '').split('\n'))).filter(x => x.t || x.l.trim());
    // Dentro de una tabla, lo copiado de otra llena las celdas desde donde está el cursor
    if (esTab(bl[at(cur)])) { const b = bl[at(cur)], q = it.find(x => x.t); if (!q) return void document.execCommand('insertText', false, t.replace(/\s*\n\s*/g, ' ').trim()); const g = filasT(q.x), f = filasT(txt(b)), [r, c] = rc(D.get(cur)), n = Math.max(f[0].length, c + g[0].length); f.forEach(l => { while (l.length < n) l.push(''); }); while (f.length < r + g.length) f.push(Array(n).fill('')); g.forEach((l, y) => l.forEach((v, x) => { f[r + y][c + x] = v; })); return pasaT(b, f, r + g.length - 1, c + g[0].length - 1); }
    if (it.some(x => x.t)) { let k = cur; const vac = !lin(bl[at(cur)]).trim() && !bl[at(cur)].ref; for (const [n, x] of it.entries()) { if (x.t && !n) { k = ponTabla(cur, filasT(x.x), x.on).i; continue; } const [ty, tx] = x.t ? ['tab', x.x] : /^-{3,}$/.test(x.l) ? ['hr', ''] : md(x.l); k = nuevo(ty, tx, k, x.on).i; if (!n && vac) quita(cur); } cur = k; foco(tras(k), 0); dirty = 1; flush(true); return guarda(); }
    const l = (!dir && bl[at(cur)].t !== 'todo' && html) || t.replace(/\r/g, '').split('\n').filter((x, i, a) => x.trim() || a.length === 1); if (l.length > 1 && !txt(bl[at(cur)]).trim()) { const [ty, tx] = md(l[0]); if (ty !== 'p' && ty !== 'todo') { bl[at(cur)].t = ty; bl[at(cur)].x = ''; pinta(bl[at(cur)]); foco(cur); l[0] = tx; } }
    document.execCommand('insertText', false, l[0]); let k = cur; for (const x of l.slice(1)) { const [ty, tx] = md(x); k = nuevo(ty, tx, k).i; } if (l.length > 1) { foco(k); dirty = 1; flush(true); } guarda();
  });
  ed.addEventListener('click', e => {
    const d = e.target.closest('.bl'), b = d && bl[at(d.dataset.i)];
    // El toque con el dedo o el mouse ya se atendió al soltar; este clic es de teclado o de un lector de pantalla
    if (e.target.closest('.pg')) return pliega(b.i); if (e.target.closest('.mv')) return e.detail ? null : menuLinea(b.i); if (ed.classList.contains('ord')) return;
    const a = e.target.closest('a'); if (a?.isContentEditable && a.closest('.c') === document.activeElement) return menu([['Abrir ' + (a.dataset.l ? `«${a.dataset.l}»` : a.host), () => { cierra(); a.dataset.l ? abreEnl(a.dataset.l) : window.open(a.href, '_blank', 'noopener'); }]], d);
    if (e.target.dataset.tb) { cur = b.i; d.cel = celda(d, 1e9, e.target.dataset.tb === 'c' ? 1e9 : 0); return tabla(e.target.dataset.tb); } if (esTab(b)) { const k = e.target.closest('td,th'); if (k && !e.target.closest('.c')) enCelda(b.i, k.parentNode.rowIndex, k.cellIndex); return; }
    if (!d) { if (e.target === ed) { const u = bl[bl.length - 1]; foco(txt(u) || u.t === 'hr' || esTab(u) ? nuevo('p', '').i : u.i); } return; }
    if (e.target.classList.contains('ck')) { dirty = 1; flush(b.i); if (b.t === 'chk') { b.on = !b.on; pinta(b); guarda(); } else if (b.ref) completar(b.ref); }
    if (e.target.classList.contains('go')) { dirty = 1; flush(b.i); b.ref ? hoja(b.ref) : foco(b.i); }
  });
  // Trae lo que cambió desde otro dispositivo sin mover el cursor
  function recarga() {
    const nb = lee(), f = ed.contains(document.activeElement); if (!nb.length) return; const c = cur, p = f && D.has(cur) ? pos() : 0, ids = new Set(nb.map(b => b.i)); let ant = null, re = 0;
    for (const b of bl) if (!ids.has(b.i)) { D.get(b.i)?.remove(); D.delete(b.i); }
    for (const b of nb) { const v = bl.find(x => x.i === b.i), d = D.get(b.i); if (!d || !v || v.t !== b.t || v.x !== b.x || v.ref !== b.ref || !!v.on !== !!b.on) { pinta(b); if (f && b.i === c) re = 1; } const n = D.get(b.i), q = ant ? ant.nextSibling : ed.firstChild; if (q !== n) ed.insertBefore(n, q); ant = n; }
    bl = nb; secciones(); if (!D.has(c)) { cur = null; if (f) foco(bl[bl.length - 1].i); } else if (re) foco(c, p);
  }
  // Lo seleccionado en la línea actual, o donde quedó el cursor si el toque en la barra lo quitó
  const rango = () => { api.sel(); return [Math.min(...su), Math.max(...su)]; };
  const cambio = (x, a, z) => { pone(cur, x); foco(cur, a, z); guarda(); };
  // Pone o quita negrita, cursiva o resaltado; sin selección, en la palabra donde está el cursor
  function marca(m) {
    if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); const b = bl[at(cur)]; if (b.t === 'todo') return toast('El nombre de una tarea va sin formato'); if (b.t === 'hr') return;
    const s = lin(b), n = m.length; let [a, z] = rango(); if (a === z) { while (letra.test(s[a - 1] || '')) a--; while (letra.test(s[z] || '')) z++; } while (a > 0 && letra.test(s[a - 1]) && letra.test(s[a] || '')) a--; while (z < s.length && letra.test(s[z]) && letra.test(s[z - 1] || '')) z++; while (z > a && /\s/.test(s[a])) a++; while (z > a && /\s/.test(s[z - 1])) z--;
    if (s.slice(a - n, a) === m && s.slice(z, z + n) === m) return cambio(s.slice(0, a - n) + s.slice(a, z) + s.slice(z + n), a - n, z - n);
    if (z - a > 2 * n && s.slice(a, a + n) === m && s.slice(z - n, z) === m) return cambio(s.slice(0, a) + s.slice(a + n, z - n) + s.slice(z), a, z - 2 * n);
    cambio(s.slice(0, a) + m + s.slice(a, z) + m + s.slice(z), a + n, z + n);
  }
  const enlaza = (a, z, u) => { const s = lin(bl[at(cur)]), x = `[${s.slice(a, z).replace(/[[\]]/g, '')}](${u.replace(/\(/g, '%28').replace(/\)/g, '%29')})`; cambio(s.slice(0, a) + x + s.slice(z), a + x.length); };
  function sugiere(q) {
    const i = cur, l = tituladas(q, id).slice(0, 7), pon = t => { cierra(); const s = lin(bl[at(i)]), p = pos(), a = s.lastIndexOf('[[', p), f = s.slice(p).replace(/^\]{1,2}/, ''), x = `[[${t}]]`; cur = i; cambio(s.slice(0, a) + x + f, a + x.length); };
    const nv = q.trim(); menu([...l.map(e => [`${e.title || e.name}, ${e.k === 'p' ? (e.l ? 'lista' : 'proyecto') : e.st ? 'tarea' : 'nota'}`, () => pon(e.title || e.name)]), ...(nv && !l.some(e => norm(e.title || e.name) === norm(nv)) ? [[`Crear la nota «${nv}»`, () => { const h = M.get(id) || mk(); put({ id: uid(), k: 'e', title: nv, st: '', area: ar(h) || S.mode, proj: h.proj || '', at: Date.now(), tags: [] }, 1); pon(nv); }]] : [])], D.get(i), 1);
  }
  const api = {
    marca, sel: () => { const s = getSelection(), c = cur && D.has(cur) && ce(cur); if (!c || !s.rangeCount || !c.contains(s.anchorNode) || !c.contains(s.focusNode)) return; const o = (n, k) => { const r = document.createRange(); r.selectNodeContents(c); r.setEnd(n, k); return r.toString().length; }; su = [o(s.anchorNode, s.anchorOffset), o(s.focusNode, s.focusOffset)]; },
    enlace: () => { if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); const b = bl[at(cur)]; if (b.t === 'todo') return toast('El nombre de una tarea va sin enlaces. Ponlo en otra línea.'); const [a, z] = rango(), s = lin(b), i = cur; if (z > a) return preguntar('¿A qué dirección lleva?', [['Enlazar', v => { cur = i; enlaza(a, z, /^https?:/i.test(v) ? v : 'https://' + v); }]], { ph: 'https://', v: '' }); const e = a && !/\s/.test(s[a - 1]) ? ' ' : ''; cambio(s.slice(0, a) + e + '[[' + s.slice(a), a + e.length + 2); sugiere(''); },
    mas: () => { if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); else foco(cur, ...su); menu(tipos.map(x => [x[1], () => { cierra(); api.tipo(x[0]); }]), D.get(cur)); },
    root, id, recarga, tabla, despliega, dentro: () => { flush(); if (!M.has(id)) put(mk(), 1); nuevaDentro(id); },
    ordena: b => { const on = ed.classList.toggle('ord'); if (on) document.activeElement?.blur(); b.textContent = on ? 'Listo' : 'Ordenar'; b.setAttribute('aria-pressed', on); }, guarda: () => flush(), flush: () => flush(true), olvida: () => { clearTimeout(tm); dirty = 0; },
    // Pone varias líneas donde está el cursor. Las tareas que traiga se crean de una vez
    mete: l => { if (!cur || !D.has(cur)) cur = bl[bl.length - 1].i; const i = cur, b = bl[at(i)], vac = !esTab(b) && b.t !== 'hr' && !b.ref && !lin(b).trim(); let k = i; const n = l.map(x => (k = nuevo(x.t, x.x, k, x.on).i)); if (vac) quita(i); dirty = 1; flush(true); const v = n.find(j => bl[at(j)].t !== 'hr' && !esTab(bl[at(j)]) && /(^|[:*])\s*$/.test(txt(bl[at(j)]))); va(v || n[0], 1); },
    escribe: t => { if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); const [a, z] = rango(), s = lin(bl[at(cur)]); cambio(s.slice(0, a) + t + s.slice(z), a + t.length); },
    tipo: t => { if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); if (t === 'plan' || t === 'nota') return tipo(cur, t); if (esTab(bl[at(cur)])) { cur = nuevo('p', '', cur).i; if (t === 'p') return foco(cur); return tipo(cur, t); } if (t === 'tab') return tipo(cur, t); if (txt(bl[at(cur)]) && t === 'todo') { if (bl[at(cur)].t === 'p') { bl[at(cur)].x = txt(bl[at(cur)]); return tipo(cur, t); } foco(nuevo(t, '', cur).i); return guarda(); } bl[at(cur)].x = txt(bl[at(cur)]); tipo(cur, t); },
    voz: s => {
      if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); const n = norm(s).replace(/[.,]$/, '');
      const enT = esTab(bl[at(cur)]); if (enT && /^(nueva linea|punto y aparte|siguiente celda)$/.test(n)) { if (n !== 'siguiente celda') return baja(); const [r, c] = rc(D.get(cur)), g = celdas(D.get(cur)); return c < g[0].length - 1 ? enCelda(cur, r, c + 1) : r < g.length - 1 ? enCelda(cur, r + 1, 0) : baja(); }
      if (/^(nueva linea|punto y aparte)$/.test(n)) return parte(txt(bl[at(cur)]).length); if (/^nueva (casilla|tarea)$/.test(n)) return foco(nuevo('todo', '', cur).i); if (n === 'titulo') return foco(nuevo('h2', '', cur).i);
      const b = bl[at(cur)], x = lin(b); pone(cur, x + (x && !/\s$/.test(x) ? ' ' : '') + (x ? s : cap(s))); foco(cur); guarda(); if (!enT) versiculo(cur);
    },
    sync: () => { for (const b of [...bl]) if (b.ref) { const e = M.get(b.ref), d = D.get(b.i); if (!e || e.del) { if (d.contains(document.activeElement)) continue; d.hidden = true; continue; } d.hidden = false; d.classList.toggle('done', e.st === 'done'); const k = d.querySelector('.ck'); k?.setAttribute('aria-checked', e.st === 'done'); k && (k.className = 'ck' + (e.p ? ' p' + e.p : '')); const c = ce(b.i); if (c !== document.activeElement && c.textContent !== e.title) { c.textContent = b.x = e.title; } } }
  };
  eds.add(api); return api;
}
const md = l => { const r = [[/^\s*[-*] \[( |x)?\] /i, 'todo'], [/^\s*#{3,} /, 'h3'], [/^\s*## /, 'h2'], [/^\s*# /, 'h1'], [/^\s*[-*•] /, 'ul'], [/^\s*\d+[.)] /, 'ol'], [/^\s*> /, 'q']].find(x => x[0].test(l)); return r ? [r[1], l.replace(r[0], '')] : ['p', l]; };
// mold: en una plantilla no van imágenes ni otra plantilla
const barra = mold => { const b = l => l.map(x => `<button data-a="blk" data-t="${x[0]}">${x[1]}</button>`).join(''); return `<div class="tools"><span class="tbo"><button data-a="tab" data-t="f">+ Fila</button><button data-a="tab" data-t="c">+ Columna</button><button data-a="tab" data-t="mas">Opciones de tabla</button></span><button data-a="bmas" aria-label="Insertar" title="Insertar">${ico('add')}</button>${b([['todo', '☐ Tarea'], ['ul', '• Lista'], ['chk', 'Casillas']])}<button data-a="mar" data-t="**" aria-label="Negrita" title="Negrita"><b>N</b></button><button data-a="mar" data-t="_" aria-label="Cursiva" title="Cursiva"><em>C</em></button><button data-a="mar" data-t="==" aria-label="Resaltar" title="Resaltar"><mark>R</mark></button><button data-a="ord" aria-pressed="false">Ordenar</button><button data-a="enl">Enlace</button>${b([['h2', 'Título'], ['tab', 'Tabla'], ...(mold ? [] : [['plan', 'Plantilla']])])}${mold ? '' : '<button data-a="blk" data-t="nota">Nota dentro</button><button data-a="imas">Imagen</button>'}<button data-a="dic">Dictar</button>${b([['q', 'Cita']])}</div>`; };

/* ---------- enlaces entre notas, tareas y proyectos ---------- */
const enlazable = e => !e.del && ((e.k === 'e' && !e.day && e.title && e.st !== 'drop') || (e.k === 'p' && e.name));
const nomE = e => norm(e.title || e.name);
const tituladas = (q, yo) => { const n = norm(q), l = []; for (const e of all(e => e.id !== yo && enlazable(e) && !/[[\]]/.test(e.title || e.name))) { const t = nomE(e); if (t.includes(n)) l.push([n && t.startsWith(n) ? 0 : 1, e.st === 'done' ? 1 : 0, -(e.up || 0), e]); } return l.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(x => x[3]); };
// Si varias se llaman igual, gana la nota, luego lo pendiente, y luego lo más reciente. Se recuerda la última respuesta y se comprueba antes de usarla
const visto = new Map(), porNombre = t => { const n = norm(t), v = M.get(visto.get(n)); if (v && enlazable(v) && nomE(v) === n) return v; const e = all(e => enlazable(e) && nomE(e) === n).sort((a, b) => !!a.st - !!b.st || (a.st === 'done') - (b.st === 'done') || (b.up || 0) - (a.up || 0))[0]; if (e) visto.set(n, e.id); return e; };
const aDonde = t => { const e = porNombre(t); return e ? (e.k === 'p' ? '#proyecto-' : '#nota-') + e.id : ''; };
function abreEnl(t) { eds.forEach(e => e.flush()); const h = aDonde(t); if (h) { if ($('sheet').open) $('sheet').close(); return go(h.slice(1)); } preguntar(`No hay nada que se llame «${t}»`, [['Crear la nota', () => { const e = put({ id: uid(), k: 'e', title: t, st: '', area: S.mode, at: Date.now(), tags: [] }); if ($('sheet').open) $('sheet').close(); go('nota-' + e.id); }], ['Cancelar', () => {}]]); }
const llama = (e, t) => (e.blocks || []).some(b => b.x?.includes('[[') && [...b.x.matchAll(/\[\[([^[\]]+)\]\]/g)].some(m => norm(m[1]) === t));
const desdeDonde = e => { const t = nomE(e); return t ? all(x => x.k === 'e' && x.id !== e.id && llama(x, t)) : []; };
// Al cambiar un título, los enlaces que lo nombran cambian con él
let antesTi = null;
function renombra() {
  if (!antesTi) return; const [id, v] = antesTi, e = M.get(id), n = (e?.title || e?.name || '').trim(), t = norm(v); antesTi = null; if (!e || !n || !t || n === v.trim() || !enlazable(e) || /[[\]]/.test(n) || all(x => x.id !== id && enlazable(x) && nomE(x) === t).length) return;
  for (const x of all(x => x.k === 'e' && llama(x, t))) { eds.forEach(o => o.id === x.id && o.flush()); P(x.id, { blocks: M.get(x.id).blocks.map(b => b.x?.includes('[[') ? { ...b, x: b.x.replace(/\[\[([^[\]]+)\]\]/g, (m, y) => norm(y) === t ? `[[${n}]]` : m) } : b) }); eds.forEach(o => o.id === x.id && o.recarga()); }
}
document.addEventListener('selectionchange', () => act?.root.isConnected && act.sel());
