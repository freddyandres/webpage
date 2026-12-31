'use strict';
/* ---------- capturar y aclarar ---------- */
let ca = '';
function captura(v = '', x) {
  ca = S.mode; x ||= (R[0] === 'dia' || CAL.includes(R[0])) && R[1] !== hoy() && R[0] !== 'trimestre' ? { due: R[1] } : {};
  caja(`<h2>Capturar</h2><textarea id="ct" rows="2" autofocus placeholder="Llamar a Ana mañana 3 pm, 15 min" aria-label="Qué quieres capturar" enterkeyhint="done">${esc(v || S.borr || '')}</textarea><p id="cp" class="mt pre" role="status"></p><div class="chips" id="cc"></div><div class="row" style="margin-top:16px"><button class="pri" data-a="cok">Guardar</button><button class="sec" data-a="cdic">Dictar</button><span class="sp"></span><button class="soft" data-a="bx">Cerrar</button></div>`, { x });
  capCh(); pre(); const t = $('ct'); t.setSelectionRange(t.value.length, t.value.length);
}
function capCh() { const T = hoy(), d = boxFn.x.due || '', c = (a, v, t, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`; $('cc').innerHTML = [...new Set([T, add(T, 1), d].filter(Boolean))].map(x => c('cdu', x, cerca(x), x === d)).join('') + Object.entries(AR).map(([k, n]) => c('cca', k, n, ca === k)).join(''); }
function pre() {
  const t = $('ct').value; S.borr = t; const l = t.split('\n').filter(x => x.trim()), o = l.length === 1 ? leer(l[0]) : null, x = boxFn.x, due = o?.due || x.due, h = o?.time || x.time;
  $('cp').innerHTML = l.length > 1 ? sp(`Se crearán ${l.length} tareas`) : !o ? sp('Escribe el día, la hora y cuánto dura; yo lo ubico. # para un proyecto, @ para una etiqueta.') : [sp(esc(o.title), 'tt'), due ? sp(cerca(due)) : sp('A la Bandeja'), h && sp(hora(h)), o.min && sp(dura(o.min)), o.rep && sp(cap(repTx(o.rep))), o.proj ? sp(esc(M.get(o.proj).name)) : o.np && sp('Proyecto nuevo: ' + esc(cap(o.np))), o.p && sp(PR[o.p], 'p' + o.p), ...o.tags.map(t => sp('@' + esc(t)))].filter(Boolean).join('');
}
function capOk() { const l = $('ct').value.split('\n').filter(x => x.trim()); if (!l.length) return $('ct').focus(); paso(l.length > 1 ? `${l.length} tareas guardadas` : 'Guardada', () => l.forEach(t => guardar(t, { ...boxFn.x, area: ca }))); $('ct').value = S.borr = ''; pre(); $('ct').focus(); }
function aclarar() {
  const q = enBandeja(), n = q.length, e = q[0]; if (!e) { cerrar(); toast('Bandeja vacía'); return go('dia-' + hoy()); }
  const T = hoy(), b = (a, t, c = 'sec') => `<button class="${c}" data-a="ac" data-v="${a}">${t}</button>`;
  caja(`<p class="soft">${n === 1 ? 'Es el último' : `Quedan ${n}`} por aclarar</p><h2 class="ac">${esc(e.title)}</h2><div class="chips">${Object.entries(AR).map(([k, n]) => `<button class="chip" data-a="acar" data-v="${k}" aria-pressed="${ar(e) === k}">${n}</button>`).join('')}</div><h3>Requiere una acción</h3><div class="row">${b('ya', 'Ya la hice (menos de 2 min)')}${b('hoy', 'Hoy')}${b('man', 'Mañana')}${b('fecha', 'Otra fecha')}${b('next', 'Sin fecha')}${b('dele', 'Delegar')}${b('proy', 'Es un proyecto')}</div><h3>No requiere acción</h3><div class="row">${b('nota', 'Guardar como nota')}${b('some', 'Algún día')}${b('drop', 'Descartar')}</div><div class="row" style="margin-top:14px"><button class="soft" data-a="bx">Terminar después</button></div>`, {
    ac: v => { const s = () => aclarar(), id = e.id; if (v === 'ya') P(id, { st: 'done', doneAt: Date.now() }); if (v === 'hoy') P(id, { st: 'next', due: T }); if (v === 'man') P(id, { st: 'next', due: add(T, 1) }); if (v === 'next') P(id, { st: 'next' }); if (v === 'some') P(id, { st: 'some' }); if (v === 'nota') P(id, { st: '' }); if (v === 'drop') P(id, { st: 'drop', doneAt: Date.now() }); if (v === 'dele') return delegar(id, s); if (v === 'fecha') return caja(`<h2>¿Para cuándo?</h2><input type="date" id="bd" autofocus aria-label="Fecha" min="${T}"><div class="row" style="margin-top:14px"><button class="pri" data-a="bop" data-i="0">Guardar</button></div>`, { op: () => { const d = $('bd').value; if (!d) return; P(id, { st: 'next', due: d }); s(); } }); if (v === 'proy') return preguntar('¿Cuál es el primer paso concreto?', [['Crear proyecto', x => { const { np, ...o } = leer(x), p = put({ id: uid(), k: 'p', name: e.title, area: ar(e), at: Date.now(), tags: e.tags || [] }); P(id, { ...o, proj: p.id, st: 'next' }); s(); }]], { ph: 'Primera acción', v: '' }); s(); },
    area: v => { P(e.id, { area: v }); aclarar(); }
  });
}

/* ---------- hábitos: formulario ---------- */
function fHab(id) {
  const h = M.get(id) || {}; if (!id && all(x => x.k === 'h' && !x.pause).length >= 5) return toast('Ya tienes cinco hábitos activos. Pausa uno antes de agregar otro.');
  const c = (k, l, ph) => `<label><span class="lbl">${l}</span><input id="h-${k}" value="${esc(h[k])}" placeholder="${ph}"></label>`;
  caja(`<h2>${id ? 'Editar hábito' : 'Nuevo hábito'}</h2>${c('name', 'Hábito', 'Leer')}${c('yo', '¿En quién te quieres convertir?', 'Soy alguien que lee todos los días')}${c('cue', 'Hazlo obvio: después de…', 'tomar el café')}${c('gusto', 'Hazlo atractivo: lo uno con…', 'mi música favorita')}${c('mini', 'Hazlo fácil: versión de dos minutos', 'dos páginas')}<div class="chips" style="margin-top:14px">${Object.entries(AR).map(([k, n]) => `<button class="chip" data-a="har" data-v="${k}" aria-pressed="${(h.area || S.mode || 'p') === k}">${n}</button>`).join('')}</div><div class="row" style="margin-top:16px"><button class="pri" data-a="hsave">Guardar</button>${id ? `<button class="sec" data-a="hpau">${h.pause ? 'Reactivar' : 'Pausar'}</button><button class="soft" data-a="hdel" style="color:var(--bad)">Borrar</button>` : ''}<button class="soft" data-a="bx">Cancelar</button></div>`, { id, area: h.area || S.mode || 'p' }); $('h-name').focus();
}

/* ---------- grupos ---------- */
function fGrupo(id) {
  const g = M.get(id), l = all(p => p.k === 'p' && p.st !== 'fin' && vis(p)).sort(abc), sel = new Set(l.filter(p => id && gde(p) === id).map(p => p.id));
  caja(`<h2>${g ? 'Editar grupo' : 'Nuevo grupo'}</h2><input id="bx" autofocus aria-label="Nombre del grupo" placeholder="Casa, Iglesia, Trabajo…" value="${esc(g?.name)}">${l.length ? `<span class="lbl">Qué incluye</span><div class="chips">${l.map(p => `<button class="chip" data-a="gsel" data-id="${p.id}" aria-pressed="${sel.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>` : ''}<div class="row" style="margin-top:14px"><button class="pri" data-a="bop" data-i="0">Guardar</button>${g ? '<button class="sec" data-a="bop" data-i="1">Deshacer el grupo</button>' : ''}<button class="soft" data-a="bx">Cancelar</button></div>`, { sel, op: i => {
    if (i) { cerrar(); return paso('Grupo deshecho. Las listas siguen ahí.', () => P(id, { del: Date.now() })); }
    const n = $('bx').value.trim(); if (!n) return $('bx').focus(); const o = g ? P(id, { name: n }) : put({ id: uid(), k: 'g', name: n, at: Date.now() });
    for (const p of l) { const en = gde(p) === o.id; if (sel.has(p.id) !== en) P(p.id, { g: en ? '' : o.id }); } cerrar();
  } });
}

/* ---------- exportar, importar, compartir ---------- */
const aMd = (e, n = 0) => { const p = '  '.repeat(n), t = x => { const i = [x.due && `📅 ${x.due}${x.time ? ' ' + x.time : ''}`, x.p && '!' + x.p, ...(x.tags || []).map(g => '@' + g.replace(/ /g, '_'))].filter(Boolean).join(' '); return `${p}- [${x.st === 'done' ? 'x' : ' '}] ${x.title}${i ? ' ' + i : ''}`; }; const b = (e.blocks || []).map(b => { const x = b.ref ? M.get(b.ref) : null; if (b.ref) return x && !x.del ? t(x) : null; return p + { p: '', h1: '## ', h2: '### ', ul: '- ', ol: '1. ', q: '> ', chk: `- [${b.on ? 'x' : ' '}] `, todo: '- [ ] ', hr: '---' }[b.t] + (b.t === 'hr' ? '' : b.x); }).filter(x => x !== null).join('\n'); return { t, b }; };
const texto = e => { const { b } = aMd(e), h = hijos(e.id).map(x => aMd(x).t(x)).join('\n'); return [`# ${e.day ? largo(e.day) : e.title || 'Nota'}`, b, h].filter(Boolean).join('\n\n'); };
function bajar(n, t, tp) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: tp })); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); }
function expJ() { eds.forEach(e => e.flush()); bajar(`todo-${hoy()}.json`, JSON.stringify({ app: 'todo', v: 1, fecha: Date.now(), datos: [...M.values()].filter(o => o.k !== 's') }), 'application/json'); S.copia = Date.now(); put({ ...S }, 1); toast('Copia exportada'); }
function expM() { eds.forEach(e => e.flush()); const n = all(e => e.k === 'e' && !e.st && vis(e)).sort((a, b) => (a.day || '').localeCompare(b.day || '')), t = tareas(e => !e.parent); bajar(`todo-${hoy()}.md`, [`# Tareas\n\n${t.map(e => [aMd(e).t(e), ...hijos(e.id).map(h => aMd(h, 1).t(h))].join('\n')).join('\n')}`, ...n.map(texto)].join('\n\n---\n\n') + '\n', 'text/markdown'); toast('Notas exportadas'); }
const csv = s => { const r = [[]]; let c = '', q = 0; s = s.replace(/^\ufeff/, ''); for (let i = 0; i < s.length; i++) { const x = s[i]; if (q) { if (x === '"') { if (s[i + 1] === '"') { c += x; i++; } else q = 0; } else c += x; } else if (x === '"') q = 1; else if (x === ',') { r.at(-1).push(c); c = ''; } else if (x === '\n') { r.at(-1).push(c.replace(/\r$/, '')); c = ''; r.push([]); } else c += x; } r.at(-1).push(c); return r.filter(x => x.some(Boolean)); };
async function importar(fs) {
  let n = 0, mal = [];
  for (const f of fs) try {
    const t = await f.text();
    if (/\.json$/i.test(f.name)) { const j = JSON.parse(t); if (j.app !== 'todo' || !Array.isArray(j.datos)) throw 0; for (const o of j.datos) { if (!o || typeof o.id !== 'string' || !/^[\w-]+$/.test(o.id) || !['e', 'p', 'h', 'g', 'f'].includes(o.k)) continue; const a = M.get(o.id); if (!a || (o.up || 0) > (a.up || 0)) { put({ ...o, ...(o.k === 'e' ? { title: String(o.title ?? '') } : o.k === 'f' ? {} : { name: String(o.name ?? '') }), tags: Array.isArray(o.tags) ? o.tags.map(String) : [] }, 1); n++; } } }
    else if (/\.csv$/i.test(f.name)) { const [h, ...r] = csv(t), c = k => h.findIndex(x => x.trim().toUpperCase() === k), ct = c('CONTENT'); if (ct < 0) throw 0; const p = put({ id: uid(), k: 'p', name: f.name.replace(/\.csv$/i, '').replace(/ \[.*$/, ''), area: S.mode, at: Date.now(), tags: [] }), pl = []; for (const x of r) if (/^task$/i.test(x[c('TYPE')] || 'task') && x[ct]) { const lv = +x[c('INDENT')] || 1, g = [], tl = x[ct].replace(/(?:^|\s)@([\p{L}\d_-]+)/gu, (m, q) => (g.push(tagOf(q)), '')).trim(), d = leer('x ' + (x[c('DATE')] || '')); pl[lv] = nueva({ title: tl, st: 'next', proj: p.id, tags: g, p: { 1: 'A', 2: 'B', 3: 'C' }[x[c('PRIORITY')]] || '', due: d.due || '', time: d.time || '', min: d.min, rep: d.rep, parent: lv > 1 ? pl[lv - 1]?.id || '' : '', at: Date.now() + n }).id; pl[lv] = { id: pl[lv] }; n++; } }
    else { const l = t.replace(/\r/g, '').split('\n'), i = l.findIndex(x => /^# /.test(x)), e = nueva({ st: '', title: i >= 0 ? l.splice(i, 1)[0].slice(2) : f.name.replace(/\.\w+$/, '') }); P(e.id, { blocks: l.filter(x => x.trim()).map(x => { if (/^-{3,}$/.test(x.trim())) return { i: uid(), t: 'hr', x: '' }; const [ty, tx] = md(x); return { i: uid(), t: ty === 'todo' ? 'chk' : ty, x: tx, on: /\[x\]/i.test(x.slice(0, 8)) }; }) }, 1); n++; }
  } catch { mal.push(f.name); }
  toast(mal.length ? `No se pudo leer: ${mal.join(', ')}` : `${n} elementos importados`); luego();
}
function compartir(id) { eds.forEach(e => e.flush()); if (!M.has(id)) return toast('Escribe algo antes de compartir.'); if (!C.u || C.exp) return comoTexto(id); preguntar('Compartir', [['Enviar como texto', () => comoTexto(id)], [enlaceDe(id) ? 'Ver el enlace' : 'Crear un enlace', () => crearEnlace(id)]]); }
async function comoTexto(id) { const e = M.get(id), t = texto(e); if (navigator.share) try { return await navigator.share({ title: e.title || 'Nota', text: t }); } catch (x) { if (x.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t); toast('Copiada. Pégala donde quieras.'); } catch { bajar('nota.md', t, 'text/markdown'); } }

/* ---------- buscar, ir y crear ---------- */
const IRA = [['Hoy', 'dia-'], ['Calendario', 'cal'], ['Bandeja', 'bandeja'], ['Notas', 'notas'], ['Hábitos', 'habitos'], ['Importantes', 'lista-imp'], ['Siguientes acciones', 'lista-next'], ['En espera', 'lista-wait'], ['Algún día', 'lista-some'], ['Hechas', 'lista-done'], ['Actualidad', 'actualidad'], ['Papelera', 'papelera'], ['Cuenta y ajustes', 'datos']];
function buscador() { caja('<h2 class="oc">Buscar</h2><input id="pq" type="text" autofocus role="combobox" aria-expanded="true" aria-controls="pl" aria-autocomplete="list" aria-label="Buscar tareas, notas y listas, o crear una tarea" placeholder="Buscar, ir a una lista o crear una tarea" autocomplete="off" enterkeyhint="go"><div class="res" id="pl" role="listbox" aria-label="Resultados"></div>', { n: 0 }); pBusca(); }
function pBusca() {
  const t = $('pq').value.trim(), q = norm(t), si = s => norm(s).includes(q), l = [], op = (n, d, f) => l.push([n, d, f]);
  for (const [n, h] of IRA) if (si(n)) op(n, 'Ir', () => go(ruta(h)));
  if (q) {
    for (const p of all(p => p.k === 'p' && si(p.name)).slice(0, 6)) op(p.name, p.l ? 'Lista' : 'Proyecto', () => go('proyecto-' + p.id));
    for (const e of all(e => tarea(e) && e.st !== 'drop' && si(e.title + ' ' + (e.tags || []).join(' '))).sort((a, b) => (a.st === 'done') - (b.st === 'done') || orden(a, b)).slice(0, 14)) op(e.title, e.st === 'done' ? 'Hecha' : e.due ? cerca(e.due) : ES[e.st], () => hoja(e.id));
    for (const e of all(e => e.k === 'e' && !e.st && si((e.title || '') + ' ' + notaTx(e))).slice(0, 8)) op(notaNm(e), 'Nota', () => go(e.day ? 'dia-' + e.day : 'nota-' + e.id));
    op(`Crear «${t}»`, 'Tarea', () => captura(t));
  }
  boxFn.l = l; boxFn.n = 0; $('pl').innerHTML = l.map((x, i) => `<button role="option" tabindex="-1" id="po${i}" data-a="pir" data-i="${i}" aria-selected="${!i}"><span>${esc(x[0])}</span><small>${esc(x[1])}</small></button>`).join(''); $('pq').setAttribute('aria-activedescendant', 'po0');
}
function pMueve(d) { const n = boxFn.l.length; if (!n) return; $('po' + boxFn.n).setAttribute('aria-selected', 'false'); boxFn.n = (boxFn.n + d + n) % n; const b = $('po' + boxFn.n); b.setAttribute('aria-selected', 'true'); b.scrollIntoView({ block: 'nearest' }); $('pq').setAttribute('aria-activedescendant', b.id); }
const pIr = i => { const f = boxFn.l[i]?.[2]; if (!f) return; cerrar(); f(); };
