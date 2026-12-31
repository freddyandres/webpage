'use strict';
/* ---------- historial de versiones: almacén ---------- */
// Vive en su propia base de datos, solo en este dispositivo. Cada versión es cómo estaba el texto antes de un cambio: {id, t: cuándo se escribió, title, blocks}.
let verDB; const abreVer = () => verDB ||= new Promise((ok, no) => { const r = indexedDB.open('todo-ver', 1); r.onupgradeneeded = () => r.result.createObjectStore('v', { keyPath: ['id', 't'] }); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); verDB = null; }; ok(r.result); }; r.onerror = () => { verDB = null; no(r.error); }; });
const enVer = async (modo, f) => { const d = await abreVer(); return new Promise((ok, no) => { const t = d.transaction('v', modo), q = f(t.objectStore('v')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('historial')); }); };
const suyas = id => IDBKeyRange.bound([id], [id, []]);
// Dos versiones son iguales si dicen lo mismo, aunque sus líneas se hayan vuelto a crear
const firmaV = o => canon([(o.title || '').trim(), (o.blocks || []).map(b => [b.t, b.x, b.on])]);
const verU = new Map(), CADA = 6e5;
// a: como estaba; o: como queda. Se guarda la primera vez que se toca, cada diez minutos mientras se escribe, y siempre que se borra mucho de una vez
function anotaVer(a, o, ya) {
  if (a.k !== 'e' || (a.title === o.title && a.blocks === o.blocks) || !(notaTx(a) || (!a.st && a.title))) return;
  if (!ya && Date.now() - (verU.get(a.id) || 0) < CADA) { const x = notaTx(a).length, y = notaTx(o).length; if (x - y < 30 || y > x * .7) return; }
  if (firmaV(a) === firmaV(o)) return; verU.set(a.id, Date.now()); const v = { id: a.id, t: a.up || Date.now(), title: a.title || '', blocks: (a.blocks || []).map(b => { const e = b.ref && M.get(b.ref); return e ? { ...b, x: e.title, h: e.st === 'done' } : { ...b }; }) };
  return enVer('readwrite', s => { const q = s.openCursor(suyas(a.id), 'prev'); q.onsuccess = () => { if (!q.result || firmaV(q.result.value) !== firmaV(v)) s.put(v); }; return q; }).catch(() => {});
}
// Todas las del último día, una por hora la última semana y una por día hasta 90 días; máximo 60 por nota. t: de la más nueva a la más vieja
function sobran(t, T = Date.now()) {
  const ya = new Set(), van = [];
  for (const x of t) { const e = (T - x) / 864e5, k = e < 1 ? x : e < 7 ? 'h' + Math.floor(x / 36e5) : e < 90 ? iso(new Date(x)) : ''; if (!k || ya.has(k) || ya.size >= 60) van.push(x); else ya.add(k); } return van;
}
async function limpiaVer() {
  const m = new Map(); for (const [id, t] of await enVer('readonly', s => s.getAllKeys())) m.has(id) ? m.get(id).push(t) : m.set(id, [t]);
  const van = [...m].flatMap(([id, l]) => (M.has(id) ? sobran(l.sort((a, b) => b - a)) : l).map(t => [id, t])); if (van.length) await enVer('readwrite', s => { for (const k of van) s.delete(k); });
}
const traeVer = l => enVer('readwrite', s => { for (const v of l) if (v && /^[\w-]+$/.test(v.id) && M.has(v.id) && v.t > 0 && Array.isArray(v.blocks)) s.put({ id: v.id, t: +v.t, title: String(v.title ?? ''), blocks: v.blocks }); });

/* ---------- comparar con lo actual ---------- */
// Parejas [línea de la versión, línea actual]. Con null al lado: solo está en una de las dos
function parejas(v, a) {
  const q = new Map(a.map(b => [b.i, b])), r = v.map(b => { const c = q.get(b.i); q.delete(b.i); return [b, c || null]; });
  for (const p of r) if (!p[1]) for (const c of q.values()) if (c.t === p[0].t && c.x === p[0].x) { p[1] = c; q.delete(c.i); break; }
  a.forEach((b, n) => { if (!q.has(b.i)) return; let k = n, p = -1; while (p < 0 && --k >= 0) p = r.findIndex(x => x[1]?.i === a[k].i); r.splice(p + 1, 0, [null, b]); }); return r;
}
// Palabra por palabra: lo que vuelve y lo que se quita
function palabras(x, y) {
  const a = limpio(x).split(/(\s+)/), b = limpio(y).split(/(\s+)/), n = a.length, m = b.length; if (n * m > 4e5) return `<ins>${esc(limpio(x))}</ins><del>${esc(limpio(y))}</del>`;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const l = []; let i = 0, j = 0; const e = (k, t) => { const u = l.at(-1); u?.[0] === k ? u[1] += t : l.push([k, t]); };
  while (i < n || j < m) if (i < n && j < m && a[i] === b[j]) { e('', a[i++]); j++; } else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) e('ins', a[i++]); else e('del', b[j++]);
  return l.map(([k, t]) => k ? `<${k}>${esc(t)}</${k}>` : esc(t)).join('');
}
const lineaV = ([b, c]) => {
  if (!b) return `<div class="va-q">${soloB(c)}</div>`; if (!c) return `<div class="va-v">${soloB(b)}</div>`;
  if (b.t === 'tab' && c.t === 'tab') { const f = filasT(c.x); return soloB(b, tablaH(b.x, b.on, null, 0, (i, j, x) => f[i]?.[j] !== x)); }
  if (b.t !== c.t || (b.t === 'chk' && !b.on !== !c.on)) return `<div class="va-v">${soloB(b)}</div>`; return b.x === c.x || b.t === 'hr' ? soloB(b) : soloB(b, palabras(b.x || '', c.x || ''));
};

/* ---------- historial: verlo y restaurar ---------- */
let hi = null; const nPal = o => { const n = (notaTx({ blocks: o.blocks.map(({ ref, ...b }) => b) }).match(/\S+/g) || []).length; return n === 1 ? 'Una palabra' : n + ' palabras'; };
const horaV = t => new Date(t).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }), diaV = t => cap(cerca(iso(new Date(t))));
const editada = e => (d => d === hoy() ? 'hoy a las ' + horaV(e.up) : d === add(hoy(), -1) ? 'ayer a las ' + horaV(e.up) : 'el ' + fmt(d, { day: 'numeric', month: 'long', ...(d.slice(0, 4) === hoy().slice(0, 4) ? {} : { year: 'numeric' }) }))(iso(new Date(e.up)));
// Lo actual con el nombre de cada tarea al día, para comparar bien
const deHoy = e => ({ ...e, blocks: (e.blocks || []).filter(b => !b.ref || (M.get(b.ref) && !M.get(b.ref).del)).map(b => b.ref ? { ...b, x: M.get(b.ref).title } : b) });
async function historial(id) {
  eds.forEach(e => e.id === id && e.flush()); const e = M.get(id); if (!e) return toast('Todavía no hay nada escrito'); let l;
  try { l = await enVer('readonly', s => s.getAll(suyas(id))); } catch { return toast('No se pudo abrir el historial en este dispositivo'); }
  l.reverse(); const f = firmaV(deHoy(e)); while (l.length && firmaV(l[0]) === f) l.shift(); hi = { id, l, n: ancho.matches && l.length ? 0 : -2 };
  caja('<div class="row cah"><h2 class="sp">Historial de versiones</h2><button class="soft" data-a="bx">Cerrar</button></div><div id="hi"></div>', { cl: 'anc' }); pintaHi();
}
function pintaHi() {
  const { id, l, n } = hi, e = deHoy(M.get(id)), v = l[n]; let d = '';
  const it = (i, t, s) => `<button data-a="hver" data-i="${i}" aria-pressed="${n === i}"><span>${t}</span><small>${s}</small></button>`;
  const li = `<div class="hi-l">${it(-1, 'Versión actual', horaV(e.up))}${l.map((x, i) => { const y = diaV(x.t), c = y !== d; d = y; return (c ? `<h3>${y}</h3>` : '') + it(i, horaV(x.t), nPal(x)); }).join('')}<p class="soft sm">${l.length ? 'Se guardan hasta 90 días, solo en este dispositivo. No incluyen las imágenes.' : 'Aún no hay versiones anteriores. Desde ahora se guarda una cuando cambias el texto, y cada diez minutos mientras escribes.'}</p></div>`;
  let ve = ''; if (n > -2) {
    const o = v || e, p = v ? parejas(v.blocks, e.blocks) : null, ti = v && !e.day && (v.title || '') !== (e.title || '');
    ve = `<div class="hi-v">${ancho.matches ? '' : '<button class="volver" data-a="hver" data-i="-2">‹ Versiones</button>'}${v ? `<div class="row"><p class="sp"><b>${diaV(v.t)}, ${horaV(v.t)}</b></p><button class="pri" data-a="hres">Restaurar</button><button class="sec" data-a="hcop">Copiar a una nota nueva</button></div><p class="ley2 soft sm"><ins>Vuelve</ins> <del>Se quita</del> si la restauras</p>` : ''}<div class="hi-t" tabindex="0" role="region" aria-label="Contenido de la versión">${e.day ? '' : `<p class="ti">${ti ? palabras(v.title, e.title || '') : esc(o.title) || '<span class="soft">Sin título</span>'}</p>`}<div class="ed ver">${(p ? p.map(lineaV) : o.blocks.map(b => soloB(b))).join('')}</div></div></div>`;
  }
  const c = $('hi'), k = document.activeElement?.dataset?.i, s = c.querySelector('.hi-l')?.scrollTop || 0; c.className = n > -2 ? 'hi ve' : 'hi'; c.innerHTML = li + ve; c.querySelector('.hi-l').scrollTop = s;
  (ancho.matches || n === -2 ? c.querySelector(`.hi-l [data-i="${k ?? n}"]`) || c.querySelector('.hi-l button') : c.querySelector('.volver'))?.focus({ preventScroll: true });
}
// Un cambio hecho desde un botón dentro del editor, con su Deshacer. Lo que se escribió antes ya quedó guardado
function pasoEd(msg, id, fn) {
  const a = M.get(id)?.blocks; J = new Map(); fn(); const j = J; J = null;
  toast(msg, () => { eds.forEach(e => e.id === id && e.olvida()); for (const [i, o] of j) if (o) put({ ...o }); else if (i !== id) P(i, { del: Date.now() }); if (!j.get(id)?.blocks?.length) P(id, { blocks: a?.length ? a : [{ i: uid(), t: 'p', x: '' }] }); refrescar(new Set([id])); });
}
function restaura() {
  const { id, l, n } = hi, v = l[n], e = M.get(id); cerrar(); eds.forEach(x => x.id === id && x.flush());
  pasoEd(`Versión de ${cerca(iso(new Date(v.t))).toLowerCase()}, ${horaV(v.t)}, restaurada`, id, () => {
    // Si una línea era una tarea que se borró, la tarea vuelve; si ya no existe, queda como casilla
    const bl = v.blocks.map(({ h, ...b }) => { if (!b.ref) return b; const t = M.get(b.ref); if (t) { if (t.del) P(t.id, { del: 0 }); return b; } const { ref, ...c } = b; return { ...c, t: 'chk', on: !!h }; });
    anotaVer(e, v, 1); P(id, { title: e.st && !v.title.trim() ? e.title : v.title, blocks: bl }); refrescar(new Set([id]));
  });
}
const copiaV = () => { const { id, l, n } = hi, v = l[n], e = M.get(id); cerrar(); if ($('sheet').open) $('sheet').close(); const c = nueva({ st: '', title: `${v.title || notaNm(e)}, versión del ${fmt(iso(new Date(v.t)), { day: 'numeric', month: 'long' })}`, area: ar(e), proj: e.proj || '', blocks: v.blocks.map(({ ref, h, ...b }) => ref ? { ...b, i: uid(), t: 'chk', on: !!h } : { ...b, i: uid() }) }); go('nota-' + c.id); };
