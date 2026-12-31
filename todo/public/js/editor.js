'use strict';
/* ---------- avisos y cuadros ---------- */
let tt, und; const TO = $('toast');
// El aviso va siempre en el cuadro que esté encima
const arriba = () => [$('visor'), $('box'), $('foco'), $('sheet')].find(d => d.open) || document.body;
function toast(t, f, l = 'Deshacer') { und = f; clearTimeout(tt); arriba().append(TO); TO.innerHTML = `<span>${esc(t)}</span>${f ? `<button data-a="und">${l}</button>` : ''}`; TO.hidden = false; tt = setTimeout(() => TO.hidden = true, 6500); }
let boxFn = {};
function caja(html, fn = {}) { boxFn = fn; const av = $('box').contains(TO); document.body.append(TO); $('box').innerHTML = `<div class="in">${html}</div>`; if (!$('box').open) $('box').showModal(); ponMinis($('box')); if (av) $('box').append(TO); $('box').querySelector('[autofocus]')?.focus(); }
const cerrar = () => { $('box').close(); arriba().append(TO); };
function preguntar(q, ops, inp) { caja(`<h2>${esc(q)}</h2>${inp ? `<input id="bx" autofocus aria-label="${esc(q)}" placeholder="${esc(inp.ph)}" value="${esc(inp.v)}">` : ''}<div class="row" style="margin-top:14px">${ops.map((o, i) => `<button class="${i ? 'sec' : 'pri'}" data-a="bop" data-i="${i}">${esc(o[0])}</button>`).join('')}</div>`, { op: i => { const v = $('bx')?.value.trim(); if (inp && !v && !inp.op) return $('bx').focus(); cerrar(); ops[i][1](v); } }); }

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
const BT = [['p', 'Texto'], ['todo', 'Tarea'], ['chk', 'Casilla de lista'], ['h1', 'Título'], ['h2', 'Subtítulo'], ['ul', 'Lista'], ['ol', 'Lista numerada'], ['q', 'Cita'], ['hr', 'Separador'], ['pred', 'Prédica'], ['reu', 'Reunión']];
const PL = { pred: [['h2', 'Prédica'], ['p', 'Predicador: '], ['p', 'Pasaje: '], ['h2', 'Apuntes'], ['p', ''], ['h2', 'Para poner en práctica'], ['todo', '']], reu: [['h2', 'Reunión'], ['p', 'Asistentes: '], ['h2', 'Puntos'], ['ul', ''], ['h2', 'Compromisos'], ['todo', '']] };
const eds = new Set(); let act = null;
function Editor(root, id, mk, ph) {
  // Las casillas cuya tarea está borrada, o aún no baja de la nube, no se muestran pero se conservan en su lugar
  let oc = []; const lee = () => { oc = []; const r = []; for (const b of M.get(id)?.blocks || []) { if (b.ref && (!M.get(b.ref) || M.get(b.ref).del)) oc.push([b, r.at(-1)?.i]); else r.push({ ...b }); } return r; };
  let bl = lee(), tm, pop, pi = 0, cur, dirty = 0;
  if (!bl.length) bl = [{ i: uid(), t: 'p', x: '' }];
  root.innerHTML = '<div class="ed"></div>'; const ed = root.firstChild, D = new Map();
  const at = i => bl.findIndex(b => b.i === i), ce = i => D.get(i).querySelector('.c');
  const pos = () => { const s = getSelection(); if (!s.rangeCount) return 0; const r = s.getRangeAt(0).cloneRange(); r.selectNodeContents(ce(cur)); r.setEnd(s.focusNode, s.focusOffset); return r.toString().length; };
  const foco = (i, p) => { const c = ce(i), n = c.firstChild, s = getSelection(), r = document.createRange(); c.focus(); if (n) r.setStart(n, Math.min(p ?? n.length, n.length)); else r.setStart(c, 0); s.removeAllRanges(); s.addRange(r); cur = i; };
  function pinta(b) {
    let d = D.get(b.i); if (!d) { d = document.createElement('div'); D.set(b.i, d); d.dataset.i = b.i; }
    const e = b.ref && M.get(b.ref), on = e ? e.st === 'done' : b.on; d.className = 'bl' + (on ? ' done' : ''); d.dataset.t = b.t;
    d.innerHTML = `${b.t === 'todo' || b.t === 'chk' ? `<button class="ck ${e?.p ? 'p' + e.p : ''}" role="checkbox" aria-checked="${!!on}" aria-label="Completar"></button>` : ''}<div class="c" contenteditable="${b.t === 'hr' ? 'false' : 'plaintext-only'}" role="textbox" aria-label="${BT.find(x => x[0] === b.t)?.[1] || 'Texto'}" data-ph="${{ p: bl.length === 1 ? ph || 'Escribe, o usa / para insertar' : '', todo: 'Tarea', chk: 'Elemento', h1: 'Título', h2: 'Subtítulo' }[b.t] || ''}"></div>${b.t === 'todo' ? '<button class="go" aria-label="Abrir tarea">Abrir</button>' : ''}`;
    const c = d.querySelector('.c'); if (c.contentEditable !== 'plaintext-only' && b.t !== 'hr') c.contentEditable = 'true'; c.textContent = e ? e.title : b.x; return d;
  }
  bl.forEach(b => ed.append(pinta(b)));
  const txt = b => ce(b.i).textContent.replace(/\n/g, ' ');
  // Una casilla con texto es una tarea; al salir de la línea se leen fecha, etiqueta y prioridad
  function tareaDe(b, fin) {
    const x = b.x.trim(); if (b.t !== 'todo' || !x) return; const host = M.get(id) || mk(), base = { area: ar(host) || S.mode, proj: host.proj || '', origin: id };
    if (!b.ref) { const e = nueva({ ...base, title: x, st: base.proj ? 'next' : 'in' }); b.ref = e.id; b.raw = 1; }
    if (M.get(b.ref).title !== x) { P(b.ref, { title: x }); b.raw = 1; }
    if (fin && b.raw) { delete b.raw; const o = leer(x); if (o.due || o.p || o.min || o.tags.length || o.proj) { const e = M.get(b.ref); P(b.ref, { title: o.title, due: o.due || e.due || '', time: o.time || e.time || '', min: o.min || e.min, rep: o.rep || e.rep, p: o.p || e.p || '', tags: [...new Set([...(e.tags || []), ...o.tags])], proj: o.proj || e.proj || '', st: o.p === 'D' ? 'wait' : (o.due || o.proj) && e.st === 'in' ? 'next' : e.st }); b.x = o.title; ce(b.i).textContent = o.title; toast('Tarea: ' + [o.title, o.due && cerca(o.due), o.time && hora(o.time)].filter(Boolean).join(', ')); } }
  }
  const guarda = () => { dirty = 1; clearTimeout(tm); tm = setTimeout(flush, 350); };
  function flush(fin) {
    clearTimeout(tm); if (!dirty && !(fin && bl.some(b => b.raw))) return; dirty = 0;
    for (const b of bl) if (b.t !== 'hr' && D.has(b.i)) { b.x = txt(b); if (b.t === 'todo') tareaDe(b, fin && (fin === true || fin === b.i)); }
    if (!M.has(id) && !bl.some(b => b.x.trim() || b.ref)) return;
    const o = M.get(id) || mk(), l = bl.map(({ raw, ...b }) => ({ ...b }));
    for (const [b, tras] of [...oc].reverse()) if (!l.some(x => x.i === b.i)) l.splice(tras ? l.findIndex(x => x.i === tras) + 1 || l.length : 0, 0, b);
    put({ ...o, blocks: l }, 1); luego();
  }
  const nuevo = (t, x, tras) => { const b = { i: uid(), t, x }; const n = tras ? at(tras) + 1 : bl.length; bl.splice(n, 0, b); const d = pinta(b); tras ? D.get(tras).after(d) : ed.append(d); return b; };
  const quita = i => { const b = bl[at(i)]; D.get(i).remove(); D.delete(i); bl.splice(at(i), 1); if (b.ref) paso('Tarea a la papelera', () => P(b.ref, { del: Date.now() })); };
  function tipo(i, t) {
    const b = bl[at(i)]; if (!b) return; cierra();
    if (PL[t]) { let l = i; for (const [k, x] of PL[t]) l = nuevo(k, x, l).i; if (!b.x) quita(i); foco(bl[at(l)].i); return guarda(); }
    if (b.ref && t !== 'todo') { P(b.ref, { del: Date.now() }); delete b.ref; }
    b.t = b.t === t && t !== 'hr' ? 'p' : t; pinta(b); if (t === 'hr') { b.x = ''; foco(nuevo('p', '', i).i); } else foco(i); guarda();
  }
  function parte(p) {
    const b = bl[at(cur)], s = txt(b); b.x = s;
    if (!s && b.t !== 'p') return tipo(cur, 'p');
    const a = s.slice(0, p), z = s.slice(p); b.x = a; ce(b.i).textContent = a; if (b.t === 'todo') { dirty = 1; flush(b.i); }
    const n = nuevo(['todo', 'chk', 'ul', 'ol'].includes(b.t) ? b.t : 'p', z, b.i); foco(n.i, 0); guarda();
  }
  const cierra = () => { pop?.remove(); pop = null; };
  function menu(ops, el) { cierra(); if (!ops.length) return; pi = 0; pop = document.createElement('div'); pop.className = 'pop'; ops.forEach((o, n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o[0]; b.className = n ? '' : 'on'; b.onpointerdown = e => e.preventDefault(); b.onclick = o[1]; pop.append(b); }); pop.ops = ops; el.append(pop); pop.scrollIntoView({ block: 'nearest' }); }
  let vn = 0;
  async function versiculo(i) {
    const n = ++vn, p = pos(), s = txt(bl[at(i)]).slice(0, p), m = s.match(RC), b = m && libro(m[1]); if (!b) return false;
    let r; try { r = await pasaje(b, +m[2], +m[3] || 0, +m[4] || 0); } catch (e) { if (n === vn && m[3]) menu([[e === 404 ? 'Ese capítulo no existe' : 'Sin conexión: el pasaje aparecerá cuando haya red', cierra]], D.get(i)); return true; }
    if (n !== vn || !D.has(i) || (!m[3] && !r.tx)) return true;
    if (r.err) { menu([[r.err, cierra]], D.get(i)); return true; }
    menu([[`${r.cita}: ${r.tx.length > 170 ? r.tx.slice(0, 170) + '…' : r.tx}`, () => { cierra(); const x = bl[at(i)], t = txt(x), a = p - m[0].length; ce(i).textContent = x.x = t.slice(0, a) + r.cita + t.slice(p); const q = nuevo('q', `${r.tx} — ${r.cita} (RV1909)`, i); foco(nuevo('p', '', q.i).i); guarda(); }], ['Solo la cita', cierra]], D.get(i)); return true;
  }
  ed.addEventListener('focusin', e => { const d = e.target.closest('.bl'); if (d && e.target.classList.contains('c')) { cur = d.dataset.i; act = api; } });
  ed.addEventListener('focusout', e => { const d = e.target.closest('.bl'); if (d && !d.contains(e.relatedTarget)) { dirty = 1; const i = d.dataset.i; setTimeout(() => { if (D.has(i)) flush(i); if (!ed.contains(document.activeElement)) cierra(); }, 120); } });
  ed.addEventListener('input', () => {
    if (!cur || !D.has(cur)) return; const b = bl[at(cur)], s = txt(b); guarda();
    const sm = s.match(/^\/([\p{L} ]*)$/u); if (sm) return menu(BT.filter(x => norm(x[1]).includes(norm(sm[1]))).map(x => [x[1], () => { b.x = ''; ce(b.i).textContent = ''; tipo(b.i, x[0]); }]), D.get(cur));
    const at0 = b.t === 'p' && [[/^# /, 'h1'], [/^## /, 'h2'], [/^[-*] /, 'ul'], [/^1[.)] /, 'ol'], [/^\[ ?\] /, 'todo'], [/^> /, 'q'], [/^---$/, 'hr']].find(x => x[0].test(s.replace(/\u00a0/g, ' ')));
    if (at0) { b.x = s.replace(/\u00a0/g, ' ').replace(at0[0], ''); return tipo(b.i, at0[1]); }
    if (/\d$/.test(s.slice(0, pos()))) versiculo(cur); else { vn++; cierra(); }
  });
  ed.addEventListener('beforeinput', e => { if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { e.preventDefault(); pop?.ops?.length && txt(bl[at(cur)])[0] === '/' ? pop.ops[pi][1]() : (cierra(), parte(pos())); } });
  ed.addEventListener('keydown', e => {
    if (!cur || !D.has(cur) || e.isComposing) return; const n = at(cur), b = bl[n];
    if (pop) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return cierra(); } if (e.key === 'Tab') { e.preventDefault(); return pop.ops[pi][1](); } if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); pop.children[pi].className = ''; pi = (pi + (e.key === 'ArrowDown' ? 1 : -1) + pop.ops.length) % pop.ops.length; pop.children[pi].className = 'on'; return pop.children[pi].scrollIntoView({ block: 'nearest' }); } }
    if (e.key === 'Backspace' && getSelection().isCollapsed && pos() === 0) {
      if (b.t !== 'p') { e.preventDefault(); if (!txt(b) && b.ref) { delete b.x; const r = b.ref; delete b.ref; paso('Tarea a la papelera', () => P(r, { del: Date.now() })); b.x = ''; } else b.x = txt(b); return tipo(cur, 'p'); }
      if (n) { e.preventDefault(); const a = bl[n - 1], x = txt(b); if (a.t === 'hr') { quita(a.i); return guarda(); } const l = txt(a).length; a.x = txt(a) + x; ce(a.i).textContent = a.x; quita(b.i); foco(a.i, l); guarda(); }
    }
    if (e.key === 'ArrowUp' && n && pos() === 0) { e.preventDefault(); foco(bl[n - 1].i); } if (e.key === 'ArrowDown' && n < bl.length - 1 && pos() === txt(b).length) { e.preventDefault(); foco(bl[n + 1].i, 0); }
  });
  ed.addEventListener('paste', e => {
    const t = e.clipboardData.getData('text/plain'); e.preventDefault(); if (!t) return; const l = t.replace(/\r/g, '').split('\n').filter((x, i, a) => x.trim() || a.length === 1);
    document.execCommand('insertText', false, l[0]); let k = cur; for (const x of l.slice(1)) { const [ty, tx] = md(x); k = nuevo(ty, tx, k).i; } if (l.length > 1) { foco(k); dirty = 1; flush(true); } guarda();
  });
  ed.addEventListener('click', e => {
    const d = e.target.closest('.bl'), b = d && bl[at(d.dataset.i)];
    if (!d) { if (e.target === ed) { const u = bl[bl.length - 1]; foco(txt(u) || u.t === 'hr' ? nuevo('p', '').i : u.i); } return; }
    if (e.target.classList.contains('ck')) { dirty = 1; flush(b.i); if (b.t === 'chk') { b.on = !b.on; pinta(b); guarda(); } else if (b.ref) completar(b.ref); }
    if (e.target.classList.contains('go')) { dirty = 1; flush(b.i); b.ref ? hoja(b.ref) : foco(b.i); }
  });
  // Trae lo que cambió desde otro dispositivo sin mover el cursor
  function recarga() {
    const nb = lee(), f = ed.contains(document.activeElement); if (!nb.length) return; const c = cur, p = f && D.has(cur) ? pos() : 0, ids = new Set(nb.map(b => b.i)); let ant = null, re = 0;
    for (const b of bl) if (!ids.has(b.i)) { D.get(b.i)?.remove(); D.delete(b.i); }
    for (const b of nb) { const v = bl.find(x => x.i === b.i), d = D.get(b.i); if (!d || !v || v.t !== b.t || v.x !== b.x || v.ref !== b.ref || !!v.on !== !!b.on) { pinta(b); if (f && b.i === c) re = 1; } const n = D.get(b.i), q = ant ? ant.nextSibling : ed.firstChild; if (q !== n) ed.insertBefore(n, q); ant = n; }
    bl = nb; if (!D.has(c)) { cur = null; if (f) foco(bl[bl.length - 1].i); } else if (re) foco(c, p);
  }
  const api = {
    root, id, recarga, guarda: () => flush(), flush: () => flush(true), tipo: t => { if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); if (txt(bl[at(cur)]) && (t === 'todo' || PL[t])) { if (bl[at(cur)].t !== t && PL[t]) return tipo(cur, t); if (bl[at(cur)].t === 'p') { bl[at(cur)].x = txt(bl[at(cur)]); return tipo(cur, t); } foco(nuevo(t, '', cur).i); return guarda(); } bl[at(cur)].x = txt(bl[at(cur)]); tipo(cur, t); },
    voz: s => {
      if (!cur || !D.has(cur)) foco(bl[bl.length - 1].i); const n = norm(s).replace(/[.,]$/, '');
      if (/^(nueva linea|punto y aparte)$/.test(n)) return parte(txt(bl[at(cur)]).length); if (/^nueva (casilla|tarea)$/.test(n)) return foco(nuevo('todo', '', cur).i); if (n === 'titulo') return foco(nuevo('h2', '', cur).i);
      const b = bl[at(cur)], x = txt(b); ce(cur).textContent = x + (x && !/\s$/.test(x) ? ' ' : '') + (x ? s : cap(s)); foco(cur); guarda(); versiculo(cur);
    },
    sync: () => { for (const b of [...bl]) if (b.ref) { const e = M.get(b.ref), d = D.get(b.i); if (!e || e.del) { if (d.contains(document.activeElement)) continue; d.hidden = true; continue; } d.hidden = false; d.classList.toggle('done', e.st === 'done'); const k = d.querySelector('.ck'); k?.setAttribute('aria-checked', e.st === 'done'); k && (k.className = 'ck' + (e.p ? ' p' + e.p : '')); const c = ce(b.i); if (c !== document.activeElement && c.textContent !== e.title) { c.textContent = b.x = e.title; } } }
  };
  eds.add(api); return api;
}
const md = l => { const r = [[/^\s*[-*] \[( |x)?\] /i, 'todo'], [/^\s*#{2,} /, 'h2'], [/^\s*# /, 'h1'], [/^\s*[-*•] /, 'ul'], [/^\s*\d+[.)] /, 'ol'], [/^\s*> /, 'q']].find(x => x[0].test(l)); return r ? [r[1], l.replace(r[0], '')] : ['p', l]; };
const barra = () => `<div class="tools">${[['todo', '☐ Tarea'], ['h2', 'Título'], ['ul', '• Lista'], ['chk', 'Casillas'], ['q', 'Cita'], ['pred', 'Prédica']].map(x => `<button data-a="blk" data-t="${x[0]}">${x[1]}</button>`).join('')}<button data-a="imas">Imagen</button><button data-a="dic">Dictar</button></div>`;
