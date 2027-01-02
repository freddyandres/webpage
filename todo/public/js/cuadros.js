'use strict';
/* ---------- capturar y aclarar ---------- */
let ca = '';
const lineas = () => $('ct').value.split('\n').filter(x => x.trim());
let tb; const guB = () => { clearTimeout(tb); tb = setTimeout(guS, 400); };
function captura(v = '', x) {
  ca = S.mode; x ||= (R[0] === 'dia' || CAL.includes(R[0])) && R[1] !== hoy() && R[0] !== 'trimestre' ? { due: R[1] } : {};
  caja(`<div class="row cah"><h2 class="sp">Capturar</h2><button class="soft" data-a="bx">Cerrar</button></div><textarea id="ct" rows="2" autofocus placeholder="Llamar a Ana mañana 3 pm, 15 min" aria-label="Qué quieres capturar" enterkeyhint="done">${esc(v || S.borr || '')}</textarea><p id="cp" class="mt pre" role="status"></p><ul id="cl"></ul><div class="chips" id="cc"></div><div id="cal"></div><div id="crp"></div><div id="ci"></div><div class="row" style="margin-top:16px"><button class="pri" data-a="cok" id="cok">Guardar</button><button class="sec" data-a="cuna" id="cuna" hidden>Como una sola</button><button class="sec" data-a="imas" data-id="cap">Imagen</button><button class="sec" data-a="cdic">Dictar</button><select id="cpl" class="psel" aria-label="Plantilla para el contenido">${opP()}</select></div>`, { x, x0: x, ver: capCal, dia: v => { capDia(v); capCal(null); (lineas().length ? $('cok') : $('ct')).focus(); } });
  capImgs(); const t = $('ct'); t.setSelectionRange(t.value.length, t.value.length);
}
// El botón encendido es siempre la fecha con la que se va a guardar, venga del texto, de un toque o del día que se está viendo
function capCh(d, rp) {
  const T = hoy(), c = (a, v, t, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`, h = [...new Set([T, add(T, 1), d].filter(Boolean))].map(x => c('cdu', x, cerca(x) + (x === d ? ' <span aria-hidden="true">✕</span>' : ''), x === d)).join('') + `<button class="chip con" data-a="ccal" aria-expanded="${!!boxFn.cal}">${ico('plan')}Otra fecha</button><button class="chip con" data-a="crep" aria-pressed="${!!rp}" aria-expanded="${!!boxFn.er}">${ico('rep')}${rp ? cap(repTx(rp)) : 'Repetir'}</button>` + Object.entries(AR).map(([k, n]) => c('cca', k, n, ca === k)).join('');
  if ($('cc')._h !== h) cambia($('cc'), h);
}
function pre() {
  if (!$('ct')) return; S.borr = $('ct').value; guB(); const l = lineas(), x = boxFn.x, n = l.length, im = lim('cap').length, o = n === 1 ? leeCon(l[0], x) : null, due = o?.due || x.due || '', h = o ? o.time || x.time : '', pl = modelo($('cpl').value); $('cpl').hidden = n > 1;
  const rp = (o ? o.rep : x.f?.rep?.v) || null, rs = rp && sp(cap(repTodo(rp))); if (boxFn.er && !$('rp')?.contains(document.activeElement)) { boxFn.er.d = due || hoy(); boxFn.er.r = rp; pintaRep(); }
  $('cp').innerHTML = n > 1 ? sp(`Son ${n} tareas`, 'tt') + (im ? sp(`${im === 1 ? 'La imagen va' : 'Las imágenes van'} en la primera`) : '') : !o && im ? sp(im === 1 ? 'Revisar imagen' : `Revisar ${im} imágenes`, 'tt') + sp(due ? cerca(due) : 'A la Bandeja') : !o && pl ? sp(esc(campos(pl.title || pl.name, due || hoy())), 'tt') + sp(due ? cerca(due) : 'A la Bandeja') : !o ? sp('Escribe el día, la hora, cuánto dura, cada cuánto se repite o «poca energía». # para un proyecto, @ para una etiqueta.') : [sp(esc(o.title), 'tt'), sp(due ? cerca(due) : o.proj || o.np ? 'Sin fecha' : 'A la Bandeja'), h && sp(hora(h)), o.min && sp(dura(o.min)), o.en && sp(EN[o.en] + ' energía'), rs, o.proj ? sp(esc(M.get(o.proj).name)) : o.np && sp('Proyecto nuevo: ' + esc(cap(o.np))), o.p && sp(PR[o.p], 'p' + o.p), ...o.tags.map(t => sp('@' + esc(t)))].filter(Boolean).join('');
  $('cl').innerHTML = n > 1 ? l.slice(0, 6).map(t => { const o = leeCon(t, x, 0), d = o.due || x.due; return `<li><span class="un">${esc(o.title)}</span><small>${d ? cerca(d) : 'Bandeja'}${o.time ? ', ' + hora(o.time) : ''}</small></li>`; }).join('') + (n > 6 ? `<li><small>y ${n - 6} más</small></li>` : '') : '';
  $('cok').textContent = n > 1 ? `Guardar ${n} tareas` : 'Guardar'; $('cuna').hidden = n < 2; if (n > 1 && rs) $('cp').innerHTML += rs; capCh(n > 1 ? x.due : due, rp);
}
async function capOk(una) {
  if (IMG.oc) await IMG.oc; if (!$('ct')) return; const l = lineas(), im = lim('cap'), x = boxFn.x, n = una ? 1 : l.length, pl = n < 2 && modelo($('cpl').value); if (!n && !im.length && !pl) return $('ct').focus();
  const a = { ...x, area: ca }, con = im.length ? { imgs: im, imd: S.bid || {} } : {};
  paso(n > 1 ? `${n} tareas guardadas` : 'Guardada', () => { if (n > 1) l.forEach((t, i) => guardar(t, i ? a : { ...a, ...con }, 0)); else { const e = guardar(l[0] || (pl ? campos(pl.title || pl.name, x.due || hoy()) : im.length > 1 ? `Revisar ${im.length} imágenes` : 'Revisar imagen'), { ...a, ...con, ...(l.length > 1 ? { blocks: aBloques(l.slice(1)) } : {}) }); if (pl) llena(e.id, pl); } }); if (pl) $('cpl').value = '';
  // La fecha elegida era para esta tarea; la siguiente vuelve a empezar desde el día que se está viendo
  const { time, ...x0 } = boxFn.x0; boxFn.x = x0; boxFn.cal = boxFn.er = null; $('cal').innerHTML = $('crp').innerHTML = ''; $('ct').value = S.borr = ''; S.bim = []; S.bid = {}; guS(); capImgs(); $('ct').focus();
}

/* ---------- elegir el día en un calendario ---------- */
// boxFn.cal guarda el día señalado. Si cae en las próximas seis semanas se ven esas, desde la semana actual; si no, el mes de ese día.
const cerca6 = d => { const a = lunes(hoy()); return d >= a && d <= add(a, 41) ? a : ''; };
function capDia(v) {
  const x = boxFn.x, t = lineas(), p = {}, o = t.length === 1 ? leer(t[0], p) : {}; if (v) boxFn.x = { ...x, due: v, f: { ...(x.f?.rep ? { rep: x.f.rep } : {}), el: { esc: p.esc } } }; else { const { time, ...r } = x; boxFn.x = { ...r, due: '', f: { sin: { due: o.due || '' } } }; } pre();
}
function capCal(d, foco) {
  if (d && boxFn.er) capRepe(0); boxFn.cal = d; pre(); if (d) pintaCal(d, $('cc').querySelector('[data-a=cdu][aria-pressed=true]')?.dataset.v, foco); else $('cal').innerHTML = '';
}
// d: el día señalado; el: el que ya está elegido
function pintaCal(d, el, foco) {
  const e = $('cal'), T = hoy(), m = d.slice(0, 7), r = cerca6(d), a = r || lunes(m + '-01'), c = new Map(); for (const x of evs(a, add(a, 41))) if (!x.ok) c.set(x.d, (c.get(x.d) || 0) + 1);
  e.innerHTML = `<div class="row"><b class="sp" role="status">${r ? 'Próximas seis semanas' : cap(fmt(m + '-01', { month: 'long', year: 'numeric' }))}</b><button class="fl" data-a="cmes" data-v="-1" aria-label="Antes">‹</button><button class="fl" data-a="cmes" data-v="1" aria-label="Después">›</button></div><div class="mc">${[...'LMMJVSD'].map(x => `<i aria-hidden="true">${x}</i>`).join('')}${Array.from({ length: 42 }, (_, i) => { const x = add(a, i), n = c.get(x) || 0; return `<button data-a="cdia" data-v="${x}" class="${x < T || (!r && x.slice(0, 7) !== m) ? 'out ' : ''}${x === T ? 'hoy' : ''}" tabindex="${x === d ? 0 : -1}" aria-pressed="${x === el}" aria-label="${largo(x)}${n ? `, ${n === 1 ? 'una tarea' : n + ' tareas'}` : ''}"${x.endsWith('-01') || !i ? ` data-m="${fmt(x, { month: 'short' }).replace('.', '')}"` : ''}>${+x.slice(8)}<span class="pts">${'<i></i>'.repeat(Math.min(n, 3))}</span></button>`; }).join('')}</div>`;
  if (foco) { e.querySelector(`[data-v="${d}"]`).focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); }
}
const pasaMes = n => { const r = cerca6(boxFn.cal); return r ? add(r, n < 0 ? -1 : 42) : otroMes(boxFn.cal, n); };
const otroMes = (d, n) => { const x = day(d); return iso(new Date(x.getFullYear(), x.getMonth() + n, Math.min(x.getDate(), new Date(x.getFullYear(), x.getMonth() + n + 1, 0).getDate()))); };
$('box').addEventListener('keydown', e => {
  if (e.key === 'Escape' && boxFn.er && $('crp')) { e.preventDefault(); capRepe(0); return $('cc').querySelector('[data-a=crep]').focus(); }
  if (!boxFn.cal || !$('cal')) return; if (e.key === 'Escape' && boxFn.ver === capCal) { e.preventDefault(); capCal(null); return $('cc').querySelector('[data-a=ccal]').focus(); }
  if (!e.target.closest('.mc')) return; const d = boxFn.cal, v = { ArrowLeft: () => add(d, -1), ArrowRight: () => add(d, 1), ArrowUp: () => add(d, -7), ArrowDown: () => add(d, 7), PageUp: () => otroMes(d, -1), PageDown: () => otroMes(d, 1), Home: () => lunes(d), End: () => add(lunes(d), 6) }[e.key]; if (v) { e.preventDefault(); boxFn.ver(v(), 1); }
});

/* ---------- cambiar la fecha sin abrir la tarea ---------- */
function cuando(ids) {
  const l = ids.map(i => M.get(i)).filter(e => e && !e.del); if (!l.length) return; const T = hoy(), M1 = add(T, 1), w = day(T).getDay(), ya = l.every(e => (e.due || '') === (l[0].due || '')) ? l[0].due || (l.every(e => e.st === 'some') ? 'some' : '') : null;
  const ops = [[T, 'Hoy'], [M1, 'Mañana'], ...(w > 0 && w < 5 ? [[add(lunes(T), 5), 'El sábado']] : []), ...(w ? [[add(lunes(T), 7), 'El lunes']] : []), ['some', 'Algún día'], ['', 'Sin fecha']];
  const pon = v => {
    const d = v === 'some' ? '' : v, n = l.length; cerrar(); if (v === ya) return;
    paso((n > 1 ? `${n} tareas ` : '') + (v === 'some' ? (n > 1 ? 'en' : 'En') + ' Algún día' : !v ? (n > 1 ? 'sin' : 'Sin') + ' fecha' : (n > 1 ? 'para ' : 'Para ') + (v === T ? 'hoy' : v === M1 ? 'mañana' : 'el ' + cerca(v)) + (n < 2 && d && l[0].rep && movida({ ...l[0], due: d }) ? `. Después sigue ${repTx(l[0].rep)}` : '')), () => l.forEach(e => P(e.id, { due: d, ...(d ? {} : { time: '' }), ...(e.frog && e.frog !== d ? { frog: '' } : {}), st: v === 'some' ? 'some' : d && (e.st === 'in' || e.st === 'some') ? 'next' : !d && e.st === 'some' ? 'next' : e.st })));
  };
  caja(`<div class="row cah"><h2 class="sp">¿Para cuándo?</h2><button class="soft" data-a="bx">Cerrar</button></div><p class="soft cuq">${l.length > 1 ? `${l.length} tareas` : esc(l[0].title)}</p><div class="cu">${ops.map(([v, t], i) => `<button data-a="cdia" data-v="${v}" aria-pressed="${v === ya}" ${i ? '' : 'autofocus'}>${t}${v && v !== 'some' ? `<small>${fmt(v, i < 2 ? { weekday: 'long' } : { day: 'numeric', month: 'short' })}</small>` : ''}</button>`).join('')}</div>${l.length === 1 ? `<div class="chips cur"><button class="chip con" data-a="repe" data-id="${l[0].id}">${ico('rep')}${l[0].rep ? cap(repTx(l[0].rep)) : 'Repetir'}</button>${l[0].rep && vuelve(l[0]) ? `<button class="chip" data-a="salta" data-id="${l[0].id}">Saltar esta vez</button>` : ''}</div>` : ''}<div id="cal"></div>`, { dia: pon, ver: (d, foco) => { boxFn.cal = d; pintaCal(d, ya, foco); } });
  boxFn.ver(ya && ya !== 'some' && ya >= T ? ya : T);
}
function aclarar() {
  const q = enBandeja(), n = q.length, e = q[0]; if (!e) { cerrar(); toast('Bandeja vacía'); return go('dia-' + hoy()); }
  const T = hoy(), b = (a, t, c = 'sec') => `<button class="${c}" data-a="ac" data-v="${a}">${t}</button>`;
  caja(`<p class="soft">${n === 1 ? 'Es el último' : `Quedan ${n}`} por aclarar</p><h2 class="ac">${esc(e.title)}</h2>${tira(e.id, 'v')}<div class="chips">${Object.entries(AR).map(([k, n]) => `<button class="chip" data-a="acar" data-v="${k}" aria-pressed="${ar(e) === k}">${n}</button>`).join('')}</div><h3>Requiere una acción</h3><div class="row">${b('ya', 'Ya la hice (menos de 2 min)')}${b('hoy', 'Hoy')}${b('man', 'Mañana')}${b('fecha', 'Otra fecha')}${b('next', 'Sin fecha')}${b('dele', 'Delegar')}${b('proy', 'Es un proyecto')}</div><h3>No requiere acción</h3><div class="row">${b('nota', 'Guardar como nota')}${b('some', 'Algún día')}${b('drop', 'Descartar')}</div><div class="row" style="margin-top:14px"><button class="soft" data-a="bx">Terminar después</button></div>`, {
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
const aBloques = l => agrupa(l.filter(x => x.trim())).map(({ l: x, t, ...b }) => { if (t) return { i: uid(), t, x: b.x, on: b.on }; if (/^-{3,}$/.test(x.trim())) return { i: uid(), t: 'hr', x: '' }; const [ty, tx] = md(x); return { i: uid(), t: ty === 'todo' ? 'chk' : ty, x: tx, on: /\[x\]/i.test(x.slice(0, 8)) }; });
const aMd = (e, n = 0) => { const p = '  '.repeat(n), t = x => { const i = [x.due && `📅 ${x.due}${x.time ? ' ' + x.time : ''}`, x.p && '!' + x.p, ...(x.tags || []).map(g => '@' + g.replace(/ /g, '_'))].filter(Boolean).join(' '); return `${p}- [${x.st === 'done' ? 'x' : ' '}] ${x.title}${i ? ' ' + i : ''}`; }; const b = (e.blocks || []).map(b => { const x = b.ref ? M.get(b.ref) : null; if (b.ref) return x && !x.del ? t(x) : null; if (b.t === 'tab') return '\n' + mdT(b.x, b.on).map(x => p + x).join('\n') + '\n'; return p + { p: '', h1: '## ', h2: '### ', h3: '#### ', ul: '- ', ol: '1. ', q: '> ', chk: `- [${b.on ? 'x' : ' '}] `, todo: '- [ ] ', hr: '---' }[b.t] + (b.t === 'hr' ? '' : b.x); }).filter(x => x !== null).join('\n'); return { t, b }; };
const texto = e => { const { b } = aMd(e), h = hijos(e.id).map(x => aMd(x).t(x)).join('\n'); return [`# ${e.day ? largo(e.day) : e.title || 'Nota'}`, b, h].filter(Boolean).join('\n\n'); };
function bajar(n, t, tp) { const a = document.createElement('a'); a.href = URL.createObjectURL(t instanceof Blob ? t : new Blob([t], { type: tp })); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); }
// Ajustes que viajan en la copia, con lo que se acepta en cada uno. Lo de la cuenta y lo del momento (foco, borradores) no sale
const hhmm = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v), AJ_OK = {
  avm: v => v === '' || hhmm(v), avc: v => v === '' || hhmm(v), des: v => [0, 5, 10, 15].includes(v), mode: v => ['', 't', 'p'].includes(v), ini: hhmm, fin: hhmm, avi: v => ['', '0', '5', '10', '15'].includes(String(v)), vt: v => typeof v === 'boolean',
  sinsec: v => Array.isArray(v) && v.every(x => /^\w{2}$/.test(x)), poc: v => Array.isArray(v) && v.length === 4 && v.every(x => Number.isInteger(x) && x > 0 && x < 241), cal: v => CAL.includes(v)
};
const ajustesDe = o => Object.fromEntries(Object.entries(Object(o)).filter(([k, v]) => Object.hasOwn(AJ_OK, k) && AJ_OK[k](v)));
const KS = ['e', 'p', 'h', 'g', 'f'], deCopia = j => j.datos.filter(o => o && typeof o.id === 'string' && /^[\w-]+$/.test(o.id) && KS.includes(o.k));
// «12 tareas, 3 notas y 1 proyecto»
function cuentaC(l, im) {
  const v = l.filter(o => !o.del), n = f => v.filter(f).length, t = [[n(o => o.k === 'e' && o.st), 'tarea', 'tareas'], [n(o => o.k === 'e' && !o.st), 'nota', 'notas'], [n(o => o.k === 'p' && !o.l), 'proyecto', 'proyectos'], [n(o => o.k === 'p' && o.l), 'lista', 'listas'], [n(o => o.k === 'h'), 'hábito', 'hábitos'], [n(o => o.ob), 'objetivo', 'objetivos'], [n(o => o.k === 'f' && o.tp), 'plantilla', 'plantillas'], [im, 'imagen', 'imágenes'], [l.length - v.length, 'elemento en la papelera', 'elementos en la papelera']].filter(x => x[0]).map(x => `${x[0]} ${x[0] === 1 ? x[1] : x[2]}`);
  return t.length > 1 ? t.slice(0, -1).join(', ') + ' y ' + t.at(-1) : t[0] || 'nada todavía';
}
async function expJ() {
  eds.forEach(e => e.flush()); let im = [], ver = [], no = 0; toast('Preparando tu copia…'); try { im = await copiaImgs(); } catch { no = 1; } try { ver = await enVer('readonly', s => s.getAll()); } catch {}
  const datos = [...M.values()].filter(o => o.k !== 's'), t = JSON.stringify({ app: 'todo', v: 1, fecha: Date.now(), ajustes: ajustesDe(S), datos, ver }), n = `todo-${hoy()}.json`, b = new Blob([t.slice(0, -1), ',"imgs":[', ...im.flatMap((x, i) => i ? [',', x] : [x]), ']}'], { type: 'application/json' });
  const ya = () => { if (!no) { S.copia = Date.now(); guS(); luego(); } toast(no ? 'La copia salió sin las imágenes: no se pudieron leer.' : `Copia exportada: ${cuentaC(datos, im.length)}`); }, a = new File([b], n, { type: 'application/json' });
  // En iPhone, la app instalada guarda archivos desde el menú Compartir, que pide un toque propio
  if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare?.({ files: [a] })) return caja(`<h2>Tu copia está lista</h2><p>${cuentaC(datos, im.length)}. ${peso(b.size)}.</p><p class="soft">Toca «Guardar o enviar» y elige «Guardar en Archivos».</p><div class="row"><button class="pri" data-a="bop" data-i="0">Guardar o enviar</button><button class="soft" data-a="bx">Cancelar</button></div>`, { op: async () => { try { await navigator.share({ files: [a] }); } catch (x) { if (x.name === 'AbortError') return; bajar(n, b); } cerrar(); ya(); } });
  bajar(n, b); ya();
}
// Muestra qué trae el archivo antes de tocar nada
function confirmaCopia(j, nom) {
  const l = deCopia(j), nu = l.filter(o => !M.has(o.id) && !o.del).length, ca = l.filter(o => M.has(o.id) && (o.up || 0) > (M.get(o.id).up || 0)).length, bo = l.filter(o => !o.del && M.get(o.id)?.del).length, aj = Object.keys(ajustesDe(j.ajustes)).length, f = +j.fecha > 0 && +j.fecha < 864e13 ? new Date(+j.fecha).toLocaleString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '', ck = (i, t, on) => `<label class="row ckl"><input type="checkbox" id="${i}"${on ? ' checked' : ''}> ${t}</label>`;
  return new Promise(ok => {
    const fin = v => { $('box').removeEventListener('close', no); ok(v); }, no = () => fin(null);
    caja(`<h2>Importar esta copia</h2><p class="soft">${esc(nom)}${f ? `, del ${f}` : ''}</p><p>Trae ${cuentaC(l, Array.isArray(j.imgs) ? j.imgs.length : 0)}.</p><p>${nu || ca ? [nu && `${nu === 1 ? 'Se agrega 1 elemento' : `Se agregan ${nu} elementos`}`, ca && `${nu ? 'se' : 'Se'} ${ca === 1 ? 'actualiza 1 más antiguo' : `actualizan ${ca} más antiguos`}`].filter(Boolean).join(' y ') + '. ' : 'Ya tienes todo lo que trae, igual o más reciente. '}Lo demás que tienes aquí no cambia.</p>${bo ? ck('ic-b', `Recuperar también ${bo === 1 ? '1 elemento que borraste' : `${bo} elementos que borraste`}`) : ''}${aj ? ck('ic-a', 'Usar los ajustes de la copia: jornada, avisos, secciones de Hoy y Pomodoro') : ''}<div class="row" style="margin-top:14px"><button class="pri" data-a="bop" data-i="0">Importar</button><button class="soft" data-a="bx">Cancelar</button></div>`, { op: () => { const v = { bo: !!$('ic-b')?.checked, aj: !!$('ic-a')?.checked }; fin(v); cerrar(); } });
    $('box').addEventListener('close', no);
  });
}
async function traeCopia(j, { bo, aj }) {
  let n = 0; if (Array.isArray(j.imgs)) await traeImgs(j.imgs);
  for (const o of deCopia(j)) {
    const a = M.get(o.id), re = bo && a?.del && !o.del; if (a && !re && (o.up || 0) <= (a.up || 0)) continue;
    put({ ...o, ...(re ? { del: 0 } : {}), ...(o.k === 'e' ? { title: String(o.title ?? '') } : o.k === 'f' && !o.ob ? {} : { name: String(o.name ?? '') }), tags: Array.isArray(o.tags) ? o.tags.map(String) : [], ...(o.imgs ? { imgs: deImgs(o), imd: Object.fromEntries(Object.entries(Object(o.imd)).filter(x => esImg(x[0])).map(x => [x[0], String(x[1])])) } : {}) }, 1); n++;
  }
  if (Array.isArray(j.ver)) await traeVer(j.ver).catch(() => {}); if (aj) { Object.assign(S, ajustesDe(j.ajustes)); guS(); } return n;
}
function expM() { eds.forEach(e => e.flush()); const n = all(e => e.k === 'e' && !e.st && vis(e)).sort((a, b) => (a.day || '').localeCompare(b.day || '')), t = tareas(e => !e.parent); bajar(`todo-${hoy()}.md`, [`# Tareas\n\n${t.map(e => [aMd(e).t(e), ...hijos(e.id).map(h => aMd(h, 1).t(h))].join('\n')).join('\n')}`, ...n.map(texto)].join('\n\n---\n\n') + '\n', 'text/markdown'); toast('Notas exportadas'); }
const csv = s => { const r = [[]]; let c = '', q = 0; s = s.replace(/^\ufeff/, ''); for (let i = 0; i < s.length; i++) { const x = s[i]; if (q) { if (x === '"') { if (s[i + 1] === '"') { c += x; i++; } else q = 0; } else c += x; } else if (x === '"') q = 1; else if (x === ',') { r.at(-1).push(c); c = ''; } else if (x === '\n') { r.at(-1).push(c.replace(/\r$/, '')); c = ''; r.push([]); } else c += x; } r.at(-1).push(c); return r.filter(x => x.some(Boolean)); };
async function importar(fs) {
  let n = 0, mal = [], can = 0, aj = 0;
  for (const f of fs) try {
    const t = await f.text();
    if (/\.json$/i.test(f.name)) { const j = JSON.parse(t); if (j?.app !== 'todo' || !Array.isArray(j.datos)) throw 0; const v = await confirmaCopia(j, f.name); if (!v) { can = 1; continue; } n += await traeCopia(j, v); aj ||= v.aj; }
    else if (/\.csv$/i.test(f.name)) { const [h, ...r] = csv(t), c = k => h.findIndex(x => x.trim().toUpperCase() === k), ct = c('CONTENT'); if (ct < 0) throw 0; const p = put({ id: uid(), k: 'p', name: f.name.replace(/\.csv$/i, '').replace(/ \[.*$/, ''), area: S.mode, at: Date.now(), tags: [] }), pl = []; for (const x of r) if (/^task$/i.test(x[c('TYPE')] || 'task') && x[ct]) { const lv = +x[c('INDENT')] || 1, g = [], tl = x[ct].replace(/(?:^|\s)@([\p{L}\d_-]+)/gu, (m, q) => (g.push(tagOf(q)), '')).trim(), d = leer('x ' + (x[c('DATE')] || '')); pl[lv] = nueva({ title: tl, st: 'next', proj: p.id, tags: g, p: { 1: 'A', 2: 'B', 3: 'C' }[x[c('PRIORITY')]] || '', due: d.due || '', time: d.time || '', min: d.min, rep: d.rep, parent: lv > 1 ? pl[lv - 1]?.id || '' : '', at: Date.now() + n }).id; pl[lv] = { id: pl[lv] }; n++; } }
    else { const l = t.replace(/\r/g, '').split('\n'), i = l.findIndex(x => /^# /.test(x)), e = nueva({ st: '', title: i >= 0 ? l.splice(i, 1)[0].slice(2) : f.name.replace(/\.\w+$/, '') }); P(e.id, { blocks: aBloques(l) }, 1); n++; }
  } catch { mal.push(f.name); }
  if (can && !n && !mal.length) return toast('No se importó nada'); toast(mal.length ? `No se pudo leer: ${mal.join(', ')}` : n === 1 ? '1 elemento importado' : `${n} elementos importados`); diasANotas(); luego(); if (aj) ir();
}
function compartir(id) { eds.forEach(e => e.flush()); if (!M.has(id)) return toast('Escribe algo antes de compartir.'); const n = lim(id).length, fs = n && navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }) ? [[`Enviar con ${n === 1 ? 'su imagen' : 'sus imágenes'}`, () => comoTexto(id, 1)]] : []; if ((!C.u || C.exp) && !fs.length) return comoTexto(id); if (!C.u || C.exp) return preguntar('Compartir', [...fs, ['Enviar solo el texto', () => comoTexto(id)]]); preguntar('Compartir', [...fs, ['Enviar como texto', () => comoTexto(id)], [enlaceDe(id) ? 'Ver el enlace' : 'Crear un enlace', () => crearEnlace(id)]]); }
async function comoTexto(id, con) { const e = M.get(id), t = texto(e), files = con ? await archivos(id) : []; if (navigator.share) try { return await navigator.share({ title: e.title || 'Nota', text: t, ...(files.length ? { files } : {}) }); } catch (x) { if (x.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t); toast('Copiada. Pégala donde quieras.'); } catch { bajar('nota.md', t, 'text/markdown'); } }

/* ---------- buscar, ir y crear ---------- */
const IRA = [['Hoy', 'dia-'], ['Bandeja', 'bandeja'], ['Calendario', 'cal'], ['Planes', 'planes'], ['Proyectos', 'proyectos'], ['Notas', 'notas'], ['Plantillas', 'plantillas'], ['Hábitos', 'habitos'], ['Pomodoro', 'pomodoro'], ['Se repiten', 'repiten'], ['Importantes', 'lista-imp'], ['Siguientes acciones', 'lista-next'], ['En espera', 'lista-wait'], ['Algún día', 'lista-some'], ['Hechas', 'lista-done'], ['Actualidad', 'actualidad'], ['Papelera', 'papelera'], ['Cuenta y ajustes', 'datos']];
function buscador() { caja('<h2 class="oc">Buscar</h2><input id="pq" type="text" autofocus role="combobox" aria-expanded="true" aria-controls="pl" aria-autocomplete="list" aria-label="Buscar tareas, notas y listas, o crear una tarea" placeholder="Buscar, ir a una lista o crear una tarea" autocomplete="off" enterkeyhint="go"><div class="res" id="pl" role="listbox" aria-label="Resultados"></div>', { n: 0 }); pBusca(); }
function pBusca() {
  const t = $('pq').value.trim(), q = norm(t), si = s => norm(s).includes(q), l = [], op = (n, d, f) => l.push([n, d, f]);
  for (const [n, h] of IRA) if (si(n)) op(n, 'Ir', () => go(ruta(h)));
  if (q) {
    for (const o of objs(o => si(o.name)).slice(0, 4)) op(o.name, cap(perN(o.per)), () => go('objetivo-' + o.id));
    for (const p of all(p => p.k === 'p' && si(p.name)).slice(0, 6)) op(p.name, p.l ? 'Lista' : 'Proyecto', () => go('proyecto-' + p.id));
    for (const e of all(e => tarea(e) && e.st !== 'drop' && si(e.title + ' ' + (e.tags || []).join(' ') + ' ' + imTx(e) + ' ' + notaTx(e))).sort((a, b) => (a.st === 'done') - (b.st === 'done') || orden(a, b)).slice(0, 14)) op(e.title, e.st === 'done' ? 'Hecha' : e.due ? cerca(e.due) : ES[e.st], () => { hallar = t; hoja(e.id); });
    for (const e of all(e => e.k === 'e' && !e.st && si((e.title || '') + ' ' + notaTx(e) + ' ' + imTx(e))).slice(0, 8)) op(notaNm(e), 'Nota', () => { hallar = t; go(e.day ? 'dia-' + e.day : 'nota-' + e.id); });
    for (const m of modelos().filter(m => si(m.name)).slice(0, 4)) op(m.name, 'Nota con plantilla', () => creaCon(m, '', { area: S.mode }));
    op(`Crear «${t}»`, 'Tarea', () => captura(t));
  }
  boxFn.l = l; boxFn.n = 0; $('pl').innerHTML = l.map((x, i) => `<button role="option" tabindex="-1" id="po${i}" data-a="pir" data-i="${i}" aria-selected="${!i}"><span>${esc(x[0])}</span><small>${esc(x[1])}</small></button>`).join(''); $('pq').setAttribute('aria-activedescendant', 'po0');
}
function pMueve(d) { const n = boxFn.l.length; if (!n) return; $('po' + boxFn.n).setAttribute('aria-selected', 'false'); boxFn.n = (boxFn.n + d + n) % n; const b = $('po' + boxFn.n); b.setAttribute('aria-selected', 'true'); b.scrollIntoView({ block: 'nearest' }); $('pq').setAttribute('aria-activedescendant', b.id); }
const pIr = i => { const f = boxFn.l[i]?.[2]; if (!f) return; cerrar(); f(); };
