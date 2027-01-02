'use strict';
/* ---------- utilidades ---------- */
const $ = i => document.getElementById(i), V = $('view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const day = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a, b) => Math.round((day(a) - day(b)) / 864e5), hoy = () => iso(new Date());
const fmt = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => day(s).toLocaleDateString('es-CO', o).replace(',', '');
const cap = s => s[0].toUpperCase() + s.slice(1);
const largo = s => cap(fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
const cerca = s => { const n = diff(s, hoy()); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : fmt(s); };
const hora = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
const aMin = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), aHora = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const ahoraM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const dura = m => !m ? '' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
const lunes = s => add(s, -((day(s).getDay() + 6) % 7));
const trim = s => { const d = day(s), q = Math.floor(d.getMonth() / 3) * 3; return [iso(new Date(d.getFullYear(), q, 1)), iso(new Date(d.getFullYear(), q + 3, 0))]; };
const EN = { b: 'Poca', m: 'Media', a: 'Mucha' }, AR = { t: 'Trabajo', p: 'Personal' }, PR = { A: 'Obligatoria', B: 'Importante', C: 'Opcional', D: 'Delegar', E: 'Eliminar' };
const ES = { in: 'Bandeja', next: 'Siguiente acción', wait: 'En espera', some: 'Algún día' };
const I = { mv: '<path stroke-width="3" d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>', carp: '<path d="M3 6.5h6l2 2.5h10V19H3z"/>', pomo: '<path d="M12 8c-2-1.6-8-1.6-8 4.6C4 17.500 7.500 20.500 12 20.500s8-3 8-7.900C20 6.400 14 6.400 12 8z"/><path d="M12 8c-.2-2 .6-3.600 2.200-4.800M12 8c-1.400-.3-3-1.200-3.800-2.800M12 8c1.400 0 3-.5 4-1.600"/>', rep: '<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>', pts: '<path stroke-width="3.4" d="M5 12h.01M12 12h.01M19 12h.01"/>', sol: '<circle cx="12" cy="13" r="4.5"/><path d="M12 3v2M4.9 6.1l1.4 1.4M19.1 6.1l-1.4 1.4M2 13h2M20 13h2M4 21h16"/>', bus: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', plan: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', in: '<path d="M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5"/>', nota: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>', mas: '<path d="M4 6h16M4 12h16M4 18h16"/>', add: '<path d="M12 5v14M5 12h14"/>', amp: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>', foto: '<path d="M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 5"/><circle cx="15.5" cy="9" r="1.3"/>', news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7"/>', hab: '<path d="M4 12a8 8 0 1 0 3-6M7 2v4h4M12 8v4l3 2"/>' };
const ico = k => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

/* ---------- datos: memoria + IndexedDB ---------- */
// M: todo lo guardado. Y: qué versión de cada cosa está en la nube (n), si falta subirla (d) y de cuál partió (b). C: cuenta.
const M = new Map(), Y = new Map(); let db, J = null, S = { id: 'ajustes', k: 's', mode: '' }, C = { id: '#' };
const canon = v => v == null || v === '' || v === 0 || v === false ? '' : typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? '[' + v.map(canon).join() + ']' : '{' + Object.keys(v).sort().map(k => [k, canon(v[k])]).filter(x => x[1]).map(x => x.join(':')).join() + '}';
const firma = o => canon({ ...o, up: 0 });
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('todo') : null;
const abrir = () => new Promise((ok, no) => { const r = indexedDB.open('todo', 2); r.onupgradeneeded = () => { for (const s of ['x', 'y']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); }; r.onblocked = () => { V.innerHTML = '<h1>Hay una versión nueva</h1><p>Cierra las otras pestañas de Todo para continuar.</p>'; }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); location.reload(); }; ok(r.result); }; r.onerror = () => no(r.error); });
function put(o, quiet) {
  const a = M.get(o.id), y = Y.get(o.id), nb = o.k !== 's';
  if (J && !J.has(o.id)) J.set(o.id, a);
  if (nb && a && a !== o && firma(a) === firma(o)) return a;
  if (a && a !== o) anotaVer(a, o); o.up = Math.max(Date.now(), (a?.up || 0) + 1); M.set(o.id, o);
  const t = db.transaction(['x', 'y'], 'readwrite'); t.objectStore('x').put(o);
  if (nb && y?.d !== 1) { const v = { id: o.id, n: y?.n || 0, d: 1, b: y ? y.b || a : null }; Y.set(o.id, v); t.objectStore('y').put(v); }
  t.onerror = t.onabort = () => { falloG = 1; toast('No se pudo guardar. Exporta una copia y revisa el espacio del dispositivo.'); };
  t.oncomplete = () => bc?.postMessage(o.id); if (nb) prog(); if (!quiet) luego(); return o;
}
const P = (id, c, q) => M.has(id) && put({ ...M.get(id), ...c }, q);
let falloG = 0;
function paso(msg, fn) { J = new Map(); fn(); const j = J; J = null; toast(msg, () => { for (const [id, o] of j) put(o ? { ...o } : { ...M.get(id), del: Date.now() }); }); }
bc && (bc.onmessage = e => { if (e.data === '!') return location.reload(); const t = db.transaction(['x', 'y']); let y; t.objectStore('y').get(e.data).onsuccess = r => { y = r.target.result; }; t.objectStore('x').get(e.data).onsuccess = r => { const o = r.target.result; if (!o) return; if (e.data === 'ajustes') { S = o; M.set('ajustes', o); return luego(); } eds.forEach(x => x.id === e.data && x.guarda()); if ((o.up || 0) < (M.get(e.data)?.up || 0)) return; M.set(e.data, o); if (y) Y.set(e.data, y); refrescar(new Set([e.data])); }; });
const all = f => { const r = []; for (const o of M.values()) if (!o.del && f(o)) r.push(o); return r; };
const ar = e => e.area || (e.parent && M.get(e.parent) ? ar(M.get(e.parent)) : '') || M.get(e.proj)?.area || '';
const vis = e => !S.mode || ar(e) === S.mode;
const tarea = e => e.k === 'e' && e.st, abierta = e => tarea(e) && e.st !== 'done' && e.st !== 'drop';
const tareas = (f = () => 1) => all(e => abierta(e) && vis(e) && f(e)).sort(orden);
// Notas dentro de otra: la de adentro guarda en den cuál la contiene
const dentro = id => all(e => e.k === 'e' && !e.st && e.den === id).sort((a, b) => a.at - b.at);
const rutaN = e => { const l = []; let x = M.get(e.den); while (x && !x.del && x !== e && !l.includes(x)) { l.unshift(x); x = M.get(x.den); } return l; };
const dentroTodas = id => { const l = new Set(), q = i => dentro(i).forEach(h => { if (h.id !== id && !l.has(h.id)) { l.add(h.id); q(h.id); } }); q(id); return [...l]; };
const hijos = id => all(e => e.k === 'e' && e.parent === id && e.st !== 'drop').sort((a, b) => a.at - b.at);
const orden = (a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.p || 'X').localeCompare(b.p || 'X') || (a.time || '99').localeCompare(b.time || '99') || a.at - b.at;
const nueva = o => put({ id: uid(), k: 'e', title: '', st: 'in', at: Date.now(), tags: [], area: S.mode, ...o });
const etiquetas = () => { const m = new Map(); for (const e of all(e => (e.k === 'e' || e.k === 'p') && e.tags?.length && vis(e))) for (const t of e.tags) m.set(t, (m.get(t) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const tagOf = t => { t = t.replace(/^@/, '').trim(); let r = t; for (const e of M.values()) for (const x of e.tags || []) if (norm(x) === norm(t)) r = x; return r; };
const abc = (a, b) => a.name.localeCompare(b.name, 'es', { numeric: true });
const proys = () => all(p => p.k === 'p' && p.st !== 'fin' && vis(p)).sort((a, b) => (b.l || 0) - (a.l || 0) || abc(a, b));
// Una lista (l) no termina ni pide siguiente acción; un proyecto sí. Los grupos (k: 'g') reúnen ambos.
// Cuánto va de un proyecto: cuentan sus tareas, no los pasos de cada una
const avance = id => { const l = all(e => tarea(e) && e.proj === id && e.st !== 'drop' && !M.get(e.parent)); return [l.filter(e => e.st === 'done').length, l.length]; };
const grupos = () => all(g => g.k === 'g').sort(abc), gde = p => { const g = M.get(p.g); return g && !g.del ? g.id : ''; };
const enLista = e => !!M.get(e.proj)?.l, sig = e => e.st === 'next' && !enLista(e), imp = e => e.p === 'A' || e.p === 'B';
const favT = () => M.get('favs')?.tags || [];
const favs = () => [...proys().filter(p => p.pin).map(p => ['proyecto-' + p.id, p.name, p.l ? 'Lista' : 'Proyecto']), ...all(e => e.k === 'e' && (!e.st || abierta(e)) && e.pin && vis(e)).map(e => [e.day ? 'dia-' + e.day : 'nota-' + e.id, notaNm(e), e.st ? 'Tarea' : 'Nota']), ...favT().map(t => ['etiqueta-' + encodeURIComponent(t), '@' + t, 'Etiqueta'])];

/* ---------- completar ---------- */
function completar(id) {
  const e = M.get(id);
  if (e.st === 'done') { P(id, { st: 'next', doneAt: 0 }); return; }
  eds.forEach(x => x.id === id && x.flush());
  cortaReloj(id); const v = e.rep ? vuelve(M.get(id)) : '', md = mide(M.get(id));
  paso(!e.rep ? 'Completada' : v ? `Completada. Vuelve ${elDia(v)}` : 'Completada. Era la última vez', () => { P(id, md); v ? avanza(id, v, 1) : P(id, { st: 'done', doneAt: Date.now() }); });
  const p = e.parent && M.get(e.parent);
  if (p && abierta(p) && hijos(p.id).every(h => h.st === 'done')) preguntar(`¿Terminó también «${p.title}»?`, [['Sí, completarla', () => completar(p.id)], ['Todavía no', () => {}]]);
}
function prioridad(id, p) {
  const e = M.get(id); if (e.p === p) return P(id, { p: '' });
  if (p === 'E') return paso('Eliminada', () => P(id, { p, st: 'drop', doneAt: Date.now() }));
  P(id, { p }); if (p === 'D') delegar(id);
}
const delegar = (id, fin) => preguntar('¿De quién depende?', [['Guardar', v => { P(id, { st: 'wait', wait: v, since: hoy() }); fin?.(); }]], { ph: 'Nombre o equipo', v: M.get(id).wait });
