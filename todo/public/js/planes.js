'use strict';
/* ---------- planes: año, semestre y mes, con sus cierres ---------- */
// Un objetivo es {k: 'f', ob: 1, name, why, per, sobre, med, meta, va, uni, st, sig, area}. per: '2027', '2027-S1' o '2027-01'; los cierres usan también '2027-T1'.
// sobre: el objetivo más grande al que aporta. med: '' se mide con sus tareas y metas; 'n', con una cantidad.
// Van como k 'f', igual que las plantillas, porque el servidor solo sincroniza los tipos que conoce.
// st: '' abierto, 'ok' logrado, 'no' soltado, 'mov' pasado a otro periodo, que queda en sig. Tareas, proyectos y hábitos se unen con obj.
const PLA = { a: [12, 'Año', 5, 'objetivos del año'], s: [6, 'Semestre', 5, 'metas del semestre'], t: [3, 'Trimestre'], m: [1, 'Mes', 3, 'prioridades del mes'] };
const perOk = p => /^\d{4}(-(S[12]|T[1-4]|0[1-9]|1[0-2]))?$/.test(p || ''), perT = p => p.length === 4 ? 'a' : p[5] === 'S' ? 's' : p[5] === 'T' ? 't' : 'm';
const perDe = (t, d) => { const y = d.slice(0, 4), m = +d.slice(5, 7); return t === 'a' ? y : t === 's' ? `${y}-S${m < 7 ? 1 : 2}` : t === 't' ? `${y}-T${Math.ceil(m / 3)}` : d.slice(0, 7); };
// Primer y último día
const perR = p => { const t = perT(p), n = PLA[t][0], y = +p.slice(0, 4), m = t === 'a' ? 1 : t === 'm' ? +p.slice(5) : (+p[6] - 1) * n + 1, c = (a, b) => `${a}-${String(b).padStart(2, '0')}-01`; return [c(y, m), add(m + n > 12 ? c(y + 1, 1) : c(y, m + n), -1)]; };
const perSig = p => perDe(perT(p), add(perR(p)[1], 1)), perAnt = p => perDe(perT(p), add(perR(p)[0], -1)), cubre = (a, b) => perR(a)[0] <= perR(b)[0] && perR(a)[1] >= perR(b)[1];
const perN = p => { const t = perT(p), y = p.slice(0, 4); return t === 'a' ? y : t === 'm' ? `${MES[+p.slice(5) - 1]} de ${y}` : `${['primer', 'segundo', 'tercer', 'cuarto'][+p[6] - 1]} ${t === 's' ? 'semestre' : 'trimestre'} de ${y}`; };
const perDel = p => (['s', 't'].includes(perT(p)) ? 'del ' : 'de ') + perN(p), perAl = p => (['s', 't'].includes(perT(p)) ? 'al ' : 'a ') + perN(p);
const objs = f => all(o => o.ob && perOk(o.per) && f(o)).sort((a, b) => a.per.localeCompare(b.per) || a.at - b.at), objAb = o => o?.ob && !o.del && !o.st;
const padreO = o => { const p = M.get(o.sobre); return p?.ob && !p.del ? p : null; }, kidsO = id => objs(o => o.sobre === id);
// «12.000.000», «12,5» o «12.5»
const numDe = s => { s = String(s ?? '').trim().replace(/\s/g, ''); const n = Number(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.')); return s && Number.isFinite(n) ? n : null; }, numTx = n => (+n || 0).toLocaleString('es-CO', { maximumFractionDigits: 2 });
const llevaO = (o, n = 0) => (+o.va || 0) + (n > 3 ? 0 : kidsO(o.id).filter(k => k.med === 'n' && norm(k.uni || '') === norm(o.uni || '')).reduce((s, k) => s + llevaO(k, n + 1), 0));
function avO(o) {
  if (o.med === 'n') { const v = llevaO(o), t = +o.meta || 0; return { v, t, p: t > 0 ? Math.max(0, Math.min(1, v / t)) : 0, x: `${numTx(v)} de ${numTx(t)}${o.uni ? ' ' + o.uni : ''}` }; }
  const ps = new Set(all(p => p.k === 'p' && p.obj === o.id).map(p => p.id)), l = all(e => tarea(e) && e.st !== 'drop' && !e.rep && (e.obj === o.id || (e.proj && ps.has(e.proj)))), k = kidsO(o.id).filter(x => !['no', 'mov'].includes(x.st)), v = l.filter(e => e.st === 'done').length + k.filter(x => x.st === 'ok').length, t = l.length + k.length;
  return { v, t, p: t ? v / t : 0, x: t ? `${v} de ${t} ${t === 1 ? 'paso' : 'pasos'}` : 'Sin pasos todavía' };
}
const EO = { ok: 'Lograda', no: 'La soltaste' }, estO = o => o.st === 'mov' ? `Pasó ${M.get(o.sig) && !M.get(o.sig).del ? perAl(M.get(o.sig).per) : 'a otro periodo'}` : EO[o.st] || '';
const barO = a => `<span class="bar"><i style="width:${Math.round(a.p * 100)}%"></i></span>`;
const filaO = (o, con) => { const a = avO(o), p = con && con < 3 && padreO(o); return `<button class="lnk ob" data-go="objetivo-${o.id}"><span class="sp">${esc(o.name)}<small class="ob-s">${estO(o) || a.x}${con > 1 ? `, ${perN(o.per)}` : ''}${p ? `. Aporta a ${esc(p.name)}` : ''}</small>${o.st ? '' : barO(a)}</span><small>${o.st === 'ok' ? '✓' : o.st ? '' : Math.round(a.p * 100) + ' %'}</small></button>`; };

/* ---------- crear y editar ---------- */
function fObj(o) {
  const nu = !o.id, t = perT(o.per), ps = objs(x => x.id !== o.id && cubre(x.per, o.per) && perT(x.per) !== t && (!x.st || x.id === o.sobre)), op = (v, n, s) => `<option value="${v}"${v === (s || '') ? ' selected' : ''}>${n}</option>`, pers = [...new Set([perAnt(o.per), o.per, perSig(o.per)])];
  caja(`<h2>${nu ? { a: 'Objetivo para', s: 'Meta para el', m: 'Prioridad para' }[t] + ' ' + perN(o.per) : 'Editar'}</h2><label><span class="lbl">Qué quieres lograr</span><input id="ob-n" autofocus value="${esc(o.name || '')}" placeholder="${{ a: 'Ahorrar para la cuota de la casa', s: 'Reunir la primera mitad', m: 'Abrir la cuenta de ahorro' }[t]}"></label><label><span class="lbl">Por qué te importa (opcional)</span><input id="ob-w" value="${esc(o.why || '')}"></label>${ps.length ? `<label><span class="lbl">Aporta a</span><select id="ob-s">${op('', 'Ninguno', o.sobre)}${ps.map(x => op(x.id, `${esc(x.name)} (${perN(x.per)})`, o.sobre)).join('')}</select></label>` : ''}${nu ? '' : `<label><span class="lbl">Cuándo</span><select id="ob-p">${pers.map(x => op(x, cap(perN(x)), o.per)).join('')}</select></label>`}<label><span class="lbl">Cómo lo mides</span><select id="ob-m">${op('', 'Con las tareas y metas que le unas', o.med)}${op('n', 'Con una cantidad', o.med)}</select></label><div class="g2 ob-c"${o.med === 'n' ? '' : ' hidden'}><label><span class="lbl">Cantidad</span><input id="ob-t" inputmode="decimal" value="${o.meta ? numTx(o.meta) : ''}" placeholder="12"></label><label><span class="lbl">De qué</span><input id="ob-u" value="${esc(o.uni || '')}" placeholder="millones, libros, kilos"></label></div><p class="soft sm" id="ob-e" role="alert"></p><div class="row" style="margin-top:14px"><button class="pri" data-a="bop" data-i="0">${nu ? 'Crear' : 'Guardar'}</button><button class="soft" data-a="bx">Cancelar</button></div>`, { op: () => {
    const v = k => $('ob-' + k)?.value.trim() || '', mal = (k, x) => { $('ob-e').textContent = x; $('ob-' + k).focus(); }, meta = numDe(v('t')), c = { name: v('n'), why: v('w'), sobre: $('ob-s') ? v('s') : o.sobre || '', per: v('p') || o.per, med: v('m'), meta: 0, uni: '' };
    if (!c.name) return mal('n', 'Escribe qué quieres lograr.'); if (c.med) { if (!(meta > 0)) return mal('t', 'Escribe una cantidad mayor que cero.'); c.meta = meta; c.uni = v('u'); }
    const su = M.get(c.sobre); if (su && !cubre(su.per, c.per)) c.sobre = '';
    cerrar(); if (!nu) return P(o.id, c);
    const mx = PLA[t][2], si = () => put({ id: uid(), k: 'f', ob: 1, va: 0, st: '', area: su?.area || S.mode, at: Date.now(), tags: [], ...c });
    objs(x => x.per === c.per && !x.st).length >= mx ? preguntar(`Ya tienes ${mx} ${PLA[t][3]}. Con menos es más fácil cumplirlas.`, [['No agregar', () => {}], ['Agregar de todos modos', si]]) : si();
  } });
}
document.addEventListener('change', e => {
  if (e.target.id === 'ob-m') { document.querySelector('.ob-c').hidden = e.target.value !== 'n'; if (e.target.value) $('ob-t').focus(); }
  if (e.target.id === 'obj-u' && e.target.value) { const [id, x] = e.target.value.split('|'); P(x, { obj: id }); ir(); }
});

/* ---------- cierres ---------- */
// Lo que entra en cada cierre: el trimestre recoge sus meses, y el semestre cuando termina con él; el año, todo
const inclO = per => { const [a, z] = perR(per), t = perT(per); return objs(o => { const [x, y] = perR(o.per); return y >= a && y <= z && x >= (t === 'a' ? a : '') && (t !== 'm' || perT(o.per) === 'm') && (t !== 't' || perT(o.per) !== 'a'); }); };
const notaCi = per => all(e => e.k === 'e' && !e.st && e.ci === per)[0], cerrado = per => !!notaCi(per)?.cf, desdeCi = per => add(perR(per)[1], -2);
const enPer = (per, ms) => { const d = ms && iso(new Date(ms)), [a, z] = perR(per); return d && d >= a && d <= z; };
const hechasP = per => [...M.values()].reduce((s, e) => s + (e.del || !tarea(e) ? 0 : (e.hist || []).filter(h => enPer(per, h[1])).length + (e.st === 'done' && enPer(per, e.doneAt) ? 1 : 0)), 0);
const habP = (h, per) => { const [a, z] = perR(per), T = hoy(), c = iso(new Date(h.at)), i = c > a ? c : a, f = T < z ? T : z, n = Object.keys(h.log || {}).filter(d => h.log[d] && d >= a && d <= z).length, t = f < i ? 0 : Math.round((day(f) - day(i)) / 864e5) + 1; return [n, Math.max(n, t)]; };
const resumenP = per => { const n = hechasP(per), l = inclO(per), ok = l.filter(o => o.st === 'ok').length, hb = all(h => h.k === 'h').map(h => [h, ...habP(h, per)]).filter(x => x[2]); return [`${n} ${n === 1 ? 'tarea hecha' : 'tareas hechas'}`, l.length && `${ok} de ${l.length} ${l.length === 1 ? 'meta lograda' : 'metas logradas'}`, ...hb.map(([h, a, b]) => `${h.name}: ${a} de ${b} días`)].filter(Boolean); };
// Crea la continuación con lo que falta y se lleva lo que sigue abierto. Las metas de adentro que ya son del periodo nuevo cambian de madre
function pasaO(id, per) {
  const o = M.get(id), pd = padreO(o), resto = o.med === 'n' ? Math.max(0, (+o.meta || 0) - llevaO(o)) : 0, sg = pd && (cubre(pd.per, per) ? pd : M.get(pd.sig)), nid = uid();
  put({ id: nid, k: 'f', ob: 1, name: o.name, why: o.why || '', per, sobre: sg && !sg.del && cubre(sg.per, per) ? sg.id : '', med: o.med || '', meta: resto || +o.meta || 0, uni: o.uni || '', va: 0, st: '', area: o.area || '', at: Date.now(), tags: o.tags || [], de: id });
  for (const e of all(x => x.obj === id && (x.k === 'h' || (x.k === 'p' && x.st !== 'fin') || abierta(x)))) P(e.id, { obj: nid });
  for (const k of kidsO(id)) if (cubre(per, k.per)) P(k.id, { sobre: nid }); P(id, { st: 'mov', sig: nid });
}
const destO = (o, per) => perDe(perT(o.per), add(perR(per)[1], 1)), TEMASC = ['Qué logré', 'Qué no salió y por qué', 'Qué aprendí', 'Qué sigo y qué suelto'];
function creaCi(per) { return notaCi(per) || nueva({ st: '', area: '', title: `Cierre ${perDel(per)}`, ci: per, blocks: TEMASC.flatMap(x => [{ i: uid(), t: 'h2', x }, { i: uid(), t: 'li', x: '' }]) }); }
function terminaCi(per) {
  eds.forEach(e => e.flush()); const q = inclO(per).filter(objAb), fin = pasa => {
    paso(`Cierre ${perDel(per)} guardado en Notas`, () => {
      if (pasa) q.sort((a, b) => PLA[perT(b.per)][0] - PLA[perT(a.per)][0]).forEach(o => pasaO(o.id, destO(o, per)));
      const n = creaCi(per), bl = (M.get(n.id).blocks || []).filter(b => !String(b.i).startsWith('rs')), l = inclO(per);
      P(n.id, { cf: Date.now(), blocks: [{ i: 'rs0', t: 'h2', x: 'Resumen' }, ...resumenP(per).map((x, i) => ({ i: 'rs' + (i + 1), t: 'li', x })), ...l.map((o, i) => ({ i: 'rsm' + i, t: 'li', x: `${o.name}: ${avO(o).x}. ${estO(o) || 'Sigue abierta'}` })), ...bl] });
    });
    const t = perT(per) === 't' ? 'm' : perT(per); go('planes-' + perDe(t, add(perR(per)[1], 1)));
  };
  q.length ? preguntar(q.length === 1 ? 'Queda una meta sin decidir' : `Quedan ${q.length} metas sin decidir`, [[q.length === 1 ? `Pasarla ${perAl(destO(q[0], per))}` : 'Pasarlas al periodo que sigue', () => fin(1)], ['Terminar y dejarlas abiertas', () => fin(0)]]) : fin(0);
}
// En Hoy sale una sola línea, y solo si usas Planes: primero el cierre más grande que toque; si no, planear el mes
function avisoPl() {
  const T = hoy(); if (!objs(() => 1).length) return '';
  for (const t of ['a', 't', 'm']) { const c = perDe(t, T), a = perAnt(c), per = T >= desdeCi(c) ? c : T <= add(perR(a)[1], 7) ? a : ''; if (per && !cerrado(per) && inclO(per).length) return lnk('cierre-' + per, `Cierra ${['s', 't'].includes(perT(per)) ? 'el ' : ''}${perN(per)}`, 'Unos 10 minutos'); }
  const m = perDe('m', T); return +T.slice(8) <= 7 && !objs(o => o.per === m).length && objs(o => !o.st && perT(o.per) !== 'm' && cubre(o.per, m)).length ? lnk('planes-' + m, `Planea ${MES[+m.slice(5) - 1]}`, 'Elige hasta 3 prioridades') : '';
}
const filaC = per => { const T = hoy(), n = notaCi(per), ya = n?.cf, ab = T >= desdeCi(per), t = `<span class="sp">Cierre ${perDel(per)}</span>`; return ya || ab ? `<button class="lnk" data-go="cierre-${per}">${t}<small>${ya ? 'Hecho' : n ? 'Empezado' : 'Pendiente'}</small></button>` : `<div class="lnk soft">${t}<small>Desde el ${fmt(desdeCi(per), { day: 'numeric', month: 'long' })}</small></div>`; };
const cierresDe = per => perT(per) === 's' ? [perDe('t', perR(per)[0]), perDe('t', perR(per)[1])] : [per];

/* ---------- pantallas ---------- */
const Wpla = {
  planes(per) {
    const T = hoy(); if (!perOk(per) || perT(per) === 't') per = perDe('m', T); const t = perT(per), [a, z] = perR(per), d = T >= a && T <= z ? T : a, ahora = perDe(t, T);
    partes.x = () => {
      const l = objs(o => o.per === per && vis(o)), ab = l.filter(o => !o.st), arr = z < T ? [] : objs(o => !o.st && vis(o) && perT(o.per) !== t && cubre(o.per, per)), cer = arr.filter(o => t === 's' || perT(o.per) === 's' || !kidsO(o.id).some(k => perT(k.per) === 's' && cubre(k.per, per))), falta = cer.filter(o => !kidsO(o.id).some(k => k.per === per));
      return `${l.length ? l.map(o => filaO(o, 1)).join('') : vacio(...{ a: ['¿Qué quieres lograr este año?', 'Elige entre tres y cinco objetivos. Después los divides en metas de semestre y de mes.'], s: ['Una meta por objetivo', 'Escribe qué parte de cada objetivo del año quieres tener lista al terminar el semestre.'], m: ['Hasta tres prioridades', 'Lo que más acerca tus metas este mes. El resto va en tus tareas de siempre.'] }[t])}${z < T ? '' : `<div class="row" style="margin:14px 0 4px"><button class="${ab.length ? 'sec' : 'pri'}" data-a="onue" data-per="${per}">${{ a: 'Agregar un objetivo', s: 'Agregar una meta', m: 'Agregar una prioridad' }[t]}</button></div>`}${falta.length ? `${cb(t === 's' ? 'Objetivos del año sin meta este semestre' : 'Sin prioridad este mes')}${falta.map(o => `<div class="lnk"><span class="sp">${esc(o.name)}<small class="ob-s">${cap(perN(o.per))}</small></span><button class="sec" data-a="onue" data-per="${per}" data-id="${o.id}">Dividir</button></div>`).join('')}` : ''}${cb(t === 's' ? 'Cierres de trimestre' : t === 'm' ? 'Cierre del mes' : 'Cierre del año')}${cierresDe(per).map(filaC).join('')}`;
    };
    return cab('Planes') + `<div class="herr"><div class="seg" role="group" aria-label="Periodo">${['a', 's', 'm'].map(k => `<button data-go="planes-${perDe(k, d)}" aria-pressed="${k === t}">${PLA[k][1]}</button>`).join('')}</div><div class="dn"><button class="fl" data-go="planes-${perAnt(per)}" aria-label="Anterior">‹</button><button class="fl" data-go="planes-${perSig(per)}" aria-label="Siguiente">›</button>${per === ahora ? '' : `<button data-go="planes-${ahora}">Ahora</button>`}</div></div><h2 class="pl-h">${cap(perN(per))}</h2><div data-p="x"></div>`;
  },
  objetivo(id) {
    const o = M.get(id); if (!o || o.del || !o.ob || !perOk(o.per)) return '<h1>Ya no está</h1><p><button class="sec" data-go="planes">Ver planes</button></p>';
    partes.x = () => {
      const o = M.get(id), a = avO(o), p = padreO(o), t = perT(o.per), ch = (ac, n, x = '') => `<button class="chip" data-a="${ac}" data-id="${id}"${x}>${n}</button>`, sg = o.st === 'mov' && M.get(o.sig);
      return `<div class="chips" style="margin:6px 0 14px"><button class="chip" data-go="planes-${o.per}">${cap(perN(o.per))}</button>${ch('oedi', 'Editar')}${o.st ? ch('oest', 'Reabrir', ' data-v=""') : ch('oest', 'Lograda', ' data-v="ok"') + ch('oest', 'Soltar', ' data-v="no"')}${ch('odel', 'Borrar')}</div>${o.why ? `<p>${esc(o.why)}</p>` : ''}${p ? `<p class="soft">Aporta a <button class="inl-b" data-go="objetivo-${p.id}">${esc(p.name)}</button></p>` : ''}${o.st ? `<div class="card"><p><b>${estO(o)}</b></p><p>${a.x}</p>${sg && !sg.del ? `<button class="sec" data-go="objetivo-${sg.id}">Ver la que sigue</button>` : ''}</div>` : `<p class="ob-g"><b>${a.x}</b>${barO(a)}</p>${o.med === 'n' ? `<button class="pri" data-a="oava" data-id="${id}">Registrar avance</button>` : ''}`}`;
    };
    partes.k = () => { const o = M.get(id), t = perT(o.per), k = kidsO(id), T = hoy(), [a, z] = perR(o.per), d = T >= a && T <= z ? T : a; return `${t === 'm' ? '' : cb('Metas dentro') + (k.map(x => filaO(x, 3)).join('') || '<p class="soft">Divídelo para saber qué toca ahora.</p>') + (o.st || z < T ? '' : `<div class="row" style="margin-top:10px">${t === 'a' ? `<button class="sec" data-a="onue" data-per="${perDe('s', d)}" data-id="${id}">Meta de semestre</button>` : ''}<button class="sec" data-a="onue" data-per="${perDe('m', d)}" data-id="${id}">Prioridad del mes</button></div>`)}${cb('Tareas')}${lista(all(e => tarea(e) && e.st !== 'drop' && e.obj === id).sort((a, b) => (a.st === 'done') - (b.st === 'done') || orden(a, b)))}`; };
    partes.u = () => { const o = M.get(id), l = all(x => ['p', 'h'].includes(x.k) && x.obj === id).sort(abc), li = all(x => !x.obj && ((x.k === 'p' && x.st !== 'fin') || (x.k === 'h' && !x.pause) || (abierta(x) && !x.parent && !x.proj))), g = (n, f) => { const q = li.filter(f); return q.length ? `<optgroup label="${n}">${q.slice(0, 150).map(x => `<option value="${id}|${x.id}">${esc((x.name || x.title || '').slice(0, 60))}</option>`).join('')}</optgroup>` : ''; }; return `${l.length ? cb('Proyectos y hábitos') : ''}${l.map(x => { const [n, t] = x.k === 'h' ? habP(x, o.per) : avance(x.id); return `<div class="lnk"><button class="sp un" data-go="${x.k === 'h' ? 'habitos' : 'proyecto-' + x.id}">${esc(x.name)}<small class="ob-s">${x.k === 'h' ? `${n} de ${t} días en este periodo` : t ? `${n} de ${t} tareas` : 'Sin tareas'}</small></button><button class="soft" data-a="oqui" data-id="${x.id}" aria-label="Quitar ${esc(x.name)} de esta meta">Quitar</button></div>`; }).join('')}${li.length && !o.st ? `<label><span class="lbl">Unir algo que ya tienes (opcional)</span><select id="obj-u"><option value="">Elige un proyecto, un hábito o una tarea</option>${g('Proyectos y listas', x => x.k === 'p')}${g('Hábitos', x => x.k === 'h')}${g('Tareas', x => x.k === 'e')}</select></label>` : ''}`; };
    return `<h1 class="ocu">Objetivo</h1><textarea class="ti gra" rows="1" data-pn="${id}" aria-label="Nombre">${esc(o.name)}</textarea><div data-p="x"></div><div data-p="k"></div>${o.st ? '' : mini('Agregar una tarea', { obj: id, st: 'next', area: o.area || '' })}<div data-p="u"></div>`;
  },
  cierre(per) {
    if (!perOk(per) || perT(per) === 's') per = perDe('m', hoy()); const n = notaCi(per);
    partes.x = () => `<ul class="res-c">${resumenP(per).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    partes.m = () => { const l = inclO(per); return l.length ? cb('Decide qué pasa con cada meta') + l.map(o => { const b = (v, t) => `<button class="sec" data-a="ocie" data-id="${o.id}" data-per="${per}" data-v="${v}">${t}</button>`; return `<div class="ob-d">${filaO(o, 2)}${o.st ? '' : `<div class="row">${b('ok', 'Lograda')}${b('mov', `Pasar ${perAl(destO(o, per))}`)}${b('no', 'Soltar')}</div>`}</div>`; }).join('') : ''; };
    partes.f = () => { const n = notaCi(per); return `<div class="row pie"><button class="${n?.cf ? 'sec' : 'pri'}" data-a="cter" data-per="${per}">${n?.cf ? 'Actualizar el cierre' : 'Terminar el cierre'}</button></div>`; };
    return cab(`Cierre ${perDel(per)}`, '', `<p class="soft">${hoy() < perR(per)[1] ? `El periodo termina el ${fmt(perR(per)[1], { day: 'numeric', month: 'long' })}.` : 'Mira lo que pasó, decide y sigue.'}</p>`, 1) + `<div data-p="x"></div><div data-p="m"></div>${cb('Tu revisión', n ? `<button class="chip" data-go="nota-${n.id}">Abrir como nota</button>` : '')}${n ? `${barra()}<div data-ed="${n.id}"></div>` : `<p class="soft">Cuatro preguntas cortas. Queda guardada como nota.</p><button class="sec" data-a="cesc" data-per="${per}">Escribir la revisión</button>`}<div data-p="f"></div>`;
  }
};
const plaA = {
  onue: b => { const p = M.get(b.dataset.id); fObj({ per: b.dataset.per, sobre: p?.id || '', why: '', med: p?.med || '', uni: p?.uni || '' }); }, oedi: b => fObj(M.get(b.dataset.id)),
  oest: b => { const v = b.dataset.v; paso({ ok: 'Lograda', no: 'La soltaste. También es avanzar' }[v] || 'Abierta otra vez', () => P(b.dataset.id, { st: v, sig: '' })); },
  odel: b => { const o = M.get(b.dataset.id); go('planes-' + o.per); paso('A la papelera. Sus tareas siguen en tus listas', () => P(o.id, { del: Date.now() })); },
  oqui: b => paso('Ya no está unido a esta meta', () => P(b.dataset.id, { obj: '' })),
  oava: b => { const o = M.get(b.dataset.id), f = s => v => { const n = numDe(v); if (n == null) return toast('Escribe solo la cantidad, por ejemplo 1,5'); paso('Avance registrado', () => P(o.id, { va: Math.round((s ? (+o.va || 0) + n : n - (llevaO(o) - (+o.va || 0))) * 100) / 100 })); }; preguntar(`¿Cuánto${o.uni ? `, en ${o.uni}` : ''}?`, [['Sumar', f(1)], ['Es el total que llevo', f(0)]], { ph: 'Por ejemplo, 1,5' }); },
  ocie: b => { const { id, per, v } = b.dataset, o = M.get(id), d = destO(o, per); v === 'mov' ? paso(`Pasó ${perAl(d)}`, () => pasaO(id, d)) : paso(v === 'ok' ? 'Lograda' : 'La soltaste', () => P(id, { st: v })); },
  cesc: b => { creaCi(b.dataset.per); ir(); document.querySelectorAll('#view .ed .c')[1]?.focus(); }, cter: b => terminaCi(b.dataset.per), vpla: () => go('planes')
};
