'use strict';
/* ---------- plantillas ---------- */
// Las tuyas se guardan como {k: 'f', tp: 1, name, title, blocks, subs, min, tags}. Las de la app van aquí, en texto:
// «+» crea una tarea de verdad al usarla, «- [ ]» es una casilla, y {fecha}, {semana}, {mes}, {dia} y {hora} se llenan solos.
const BASE = [
  ['reunion', 'Reunión', 'Puntos, decisiones y compromisos', 't', 'Reunión del {fecha}', 'Asistentes: \n## Puntos\n- \n## Decisiones\n- \n## Compromisos\n+ '],
  ['proyecto', 'Proyecto', 'Resultado, pasos y riesgos', 't', '', 'Resultado que busco: \nFecha límite: \n## Pasos\n- [ ] \n- [ ] \n- [ ] \n## Riesgos\n| Qué puede salir mal | Qué haré |\n|---|---|\n| | |\n| | |\n## Enlaces\n- '],
  ['semana', 'Semana', 'Lo importante y un plan por día', 't', 'Semana del {semana}', '## Lo más importante\n- [ ] \n- [ ] \n- [ ] \n## Plan\n| Día | Trabajo | Personal |\n|---|---|---|\n| Lunes | | |\n| Martes | | |\n| Miércoles | | |\n| Jueves | | |\n| Viernes | | |\n## Al cerrar la semana\nQué salió bien: \nQué voy a cambiar: '],
  ['decision', 'Decisión', 'Opciones lado a lado', 't', '', 'Qué tengo que decidir: \n| Opción | A favor | En contra | Costo |\n|---|---|---|---|\n| | | | |\n| | | | |\n## Lo que decidí\nPorque: '],
  ['segui', 'Seguimiento', 'Quién, qué y para cuándo', 't', '', '| Tema | Responsable | Fecha | Estado |\n|---|---|---|---|\n| | | | |\n| | | | |\n| | | | |\n## Notas\n'],
  ['pasos', 'Paso a paso', 'Casillas para no olvidar nada', 't', '', '- [ ] \n- [ ] \n- [ ] \n## Queda lista cuando\n- '],
  ['apuntes', 'Apuntes', 'Ideas, preguntas y qué hacer', 'p', 'Apuntes del {fecha}', '## Ideas\n- \n## Preguntas\n- \n## Qué voy a hacer con esto\n+ '],
  ['predica', 'Prédica', 'Pasaje, apuntes y práctica', 'p', 'Prédica del {fecha}', 'Predicador: \nPasaje: \n## Apuntes\n\n## Para poner en práctica\n+ '],
  ['presu', 'Presupuesto', 'Lo planeado y lo gastado', 'p', 'Presupuesto de {mes}', '| Concepto | Presupuesto | Gastado |\n|---|---|---|\n| Vivienda | | |\n| Mercado | | |\n| Transporte | | |\n| Servicios | | |\n| Ahorro | | |\n## Notas\n'],
  ['viaje', 'Viaje', 'Itinerario y maleta', 'p', '', 'Fechas: \n| Día | Plan | Reserva |\n|---|---|---|\n| | | |\n| | | |\n| | | |\n## Maleta\n- [ ] Documentos\n- [ ] Cargador\n- [ ] Medicinas\n- [ ] Ropa'],
  ['mercado', 'Mercado', 'Lista por secciones', 'p', 'Mercado del {fecha}', '### Frutas y verduras\n- [ ] \n### Carnes y lácteos\n- [ ] \n### Despensa\n- [ ] \n### Aseo\n- [ ] '],
  ['libro', 'Libro', 'Ideas, citas y qué aplicar', 'p', '', 'Autor: \n## Ideas que me quedan\n- \n## Citas\n> \n## Qué voy a aplicar\n+ '],
  ['diario', 'Diario', 'Cierre corto del día', 'p', 'Diario del {fecha}', 'Cómo estuvo el día: \nAgradezco: \nAprendí: \nMañana, lo primero: ']
];
const deTexto = s => agrupa(s.split('\n')).map(({ l, t, x, on }) => { if (t) return { t, x, on }; const m = l.match(/^(\+|- \[ \]) ?(.*)$/); if (m) return { t: m[1] === '+' ? 'todo' : 'chk', x: m[2] }; const [a, b] = md(l); return { t: a, x: b }; });
const deBase = BASE.map(([id, name, des, gr, title, s]) => ({ id: 'b-' + id, name, des, gr, title, base: 1, blocks: deTexto(s).map((b, n) => ({ i: 'b' + n, ...b })) }));
// Una de la app que personalizaste se reemplaza por la tuya; si la borras, vuelve la original
const mias = () => all(f => f.k === 'f' && f.tp).sort(abc), modelos = () => { const l = mias(), de = new Set(l.map(f => f.de)); return [...l, ...deBase.filter(m => !de.has(m.id))]; }, modelo = id => modelos().find(m => m.id === id);
const GR = [['', 'Tuyas'], ['t', 'Trabajo'], ['p', 'Personal']], porGrupo = () => { const l = modelos(); return GR.map(([g, n]) => [n, l.filter(m => m.base ? m.gr === g : !g)]).filter(x => x[1].length); };
const CAMPOS = { fecha: d => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' }), dia: d => cap(fmt(d, { weekday: 'long' })), semana: d => { const a = lunes(d), z = add(a, 6); return `${fmt(a, { day: 'numeric', ...(a.slice(0, 7) === z.slice(0, 7) ? {} : { month: 'long' }) })} al ${fmt(z, { day: 'numeric', month: 'long' })}`; }, mes: d => fmt(d, { month: 'long', year: 'numeric' }), hora: () => hora(aHora(ahoraM())) };
const campos = (s, d = hoy()) => String(s || '').replace(/\{(\p{L}+)\}/gu, (t, k) => CAMPOS[norm(k)]?.(d) ?? t);
const rellena = (m, d) => (m.blocks || []).map(b => ({ i: uid(), t: b.t, x: campos(b.x, d), ...(b.t === 'tab' && b.on ? { on: true } : {}) }));
// Las que más usas, aparte en notas (plu) y en tareas (plt)
const usada = (m, st) => { const k = st ? 'plt' : 'plu'; S[k] = [m.id, ...(S[k] || []).filter(x => x !== m.id)].slice(0, 6); guS(); };
// Lo que una plantilla trae además del texto: nombre, duración, etiquetas y subtareas
function extras(id, m, d) {
  const e = M.get(id), c = {}; if (!e.day && !(e.title || '').trim() && (m.title || e.st)) c.title = campos(m.title || m.name, d); if (e.st && m.min && !e.min) c.min = m.min; if (m.tags?.length) c.tags = [...new Set([...(e.tags || []), ...m.tags])]; if (Object.keys(c).length) P(id, c, 1);
  if (!e.day) (m.subs || []).forEach((t, n) => nueva({ title: campos(t, d), st: 'next', parent: id, area: '', proj: e.proj || '', at: Date.now() + n }));
}
// Llena una nota o tarea que no está abierta en el editor; aquí se crean sus tareas
function llena(id, m, d = M.get(id).due || hoy()) {
  const e = M.get(id), bl = rellena(m, d).map(b => { if (b.t !== 'todo' || !b.x.trim()) return b; const { np, ...o } = leer(b.x), pr = o.proj || e.proj || ''; return { ...b, x: o.title, ref: nueva({ ...o, due: o.due || '', proj: pr, area: ar(e) || S.mode, origin: id, st: o.due || pr ? 'next' : 'in' }).id }; });
  P(id, { blocks: [...(e.blocks || []).filter(b => b.ref || b.t !== 'p' || b.x?.trim()), ...bl] }, 1); extras(id, m, d); usada(m, e.st);
}
function creaCon(m, st = '', x = {}, d) { const e = nueva({ ...x, st, ...(st ? { due: x.due || '' } : {}) }); llena(e.id, m, d); go('nota-' + e.id); setTimeout(() => V.querySelector('[data-ti]')?.focus(), 60); }
const vaciaN = e => !e || !(e.blocks || []).some(b => b.ref || b.t === 'hr' || b.t === 'tab' || b.x?.trim());
// En una nota o tarea abierta: donde está el cursor. En los apuntes del día crea una nota aparte: así Hoy queda limpio
const diaDe = ed => ed && (M.get(ed.id)?.day || ed.root.dataset.day);
function usaAqui(ed, m) {
  if (!ed || !m) return; ed.flush(); if (diaDe(ed)) { creaCon(m, '', { area: ed.root.dataset.area || S.mode }, diaDe(ed)); return toast('La plantilla quedó en una nota nueva'); } const e = M.get(ed.id), v = vaciaN(e), d = e?.due || hoy(), l = rellena(m, d); if (!l.length) return toast('Esa plantilla está vacía');
  pasoEd(`Plantilla «${m.name}» agregada`, ed.id, () => { ed.mete(l); if (v && M.has(ed.id)) { extras(ed.id, m, d); refrescar(new Set([ed.id])); } }); usada(m, e?.st); luego();
}

// Los apuntes de un día pasan a una nota con nombre, con sus imágenes y sus tareas
function pasaNota(id) {
  const e = M.get(id), n = uid(), { day: d, up, ...o } = e, [a, ...r] = e.blocks || [], t = a && /^h\d$/.test(a.t) && limpio(a.x).trim(), title = t || `Apuntes del ${campos('{fecha}', d)}`;
  eds.forEach(x => x.id === id && eds.delete(x)); $('apu')?.replaceChildren();
  paso(`«${title.slice(0, 40)}» está en Notas`, () => { put({ ...o, id: n, title, st: '', blocks: t ? r : e.blocks || [], at: Date.now() }); P(id, { blocks: [], imgs: [], imd: {} }); all(h => h.origin === id).forEach(h => P(h.id, { origin: n })); }); luego();
}

// Una sola vez: la plantilla Prédica que las versiones anteriores escribían en los apuntes del día. Vacía se quita; con algo escrito pasa a una nota
function sacaPred() {
  const tx = b => norm(limpio(b.x || '')).trim(), DE = ['predica', 'apuntes', 'para poner en practica'], VA = ['', 'predicador:', 'pasaje:', ...DE], quita = [], pasan = [];
  for (const e of all(e => e.day && e.blocks?.length)) {
    const l = e.blocks, i = l.findIndex(b => (/^h\d$/.test(b.t) && tx(b) === 'predica') || /^predicador:/.test(tx(b))); if (i < 0) continue;
    let j = i + 1; while (j < l.length && !(/^h[12]$/.test(l[j].t) && !DE.includes(tx(l[j])))) j++;
    const s = l.slice(i, j); if (!s.some(b => /^(predicador|pasaje):/.test(tx(b)))) continue;
    (s.every(b => !b.ref && b.t !== 'hr' && b.t !== 'tab' && VA.includes(tx(b))) ? quita : pasan).push([e, [...l.slice(0, i), ...l.slice(j)], s]);
  }
  for (const [e, r] of quita) P(e.id, { blocks: r }, 1);
  if (pasan.length) paso(pasan.length === 1 ? 'La prédica de tus apuntes está ahora en Notas' : `${pasan.length} prédicas de tus apuntes están ahora en Notas`, () => { for (const [e, r, s] of pasan) {
    const n = nueva({ st: '', area: e.area, title: campos('Prédica del {fecha}', e.day), blocks: tx(s[0]) === 'predica' ? s.slice(1) : s }); P(e.id, { blocks: r }, 1); s.forEach(b => b.ref && M.get(b.ref)?.origin === e.id && P(b.ref, { origin: n.id }, 1));
  } });
}

/* ---------- plantillas: elegir ---------- */
const hojaM = m => `<span class="tp-h" aria-hidden="true" inert><span class="ed ver">${(m.blocks || []).slice(0, 9).map(b => soloB(b)).join('').replace(/ tabindex="0" role="region" aria-label="Tabla"/g, '')}</span></span>`;
const carta = (m, a) => `<button class="tp" ${a}>${hojaM(m)}<b>${esc(m.name)}</b><small>${esc(m.des || (m.subs?.length ? `Con ${m.subs.length === 1 ? 'una subtarea' : m.subs.length + ' subtareas'}` : (m.blocks || []).map(b => b.t === 'tab' ? 'una tabla' : limpio(b.x || '').trim()).filter(Boolean).slice(0, 3).join(', ').slice(0, 70)))}</small></button>`;
const cartas = (a, h = 'h3') => porGrupo().map(([n, l]) => `<${h}>${n}</${h}><div class="tps">${l.map(m => carta(m, a(m))).join('')}</div>`).join('');
function eligeModelo(ed) { caja(`<div class="row cah"><h2 class="sp">Elige una plantilla</h2><button class="soft" data-a="bx">Cerrar</button></div>${diaDe(ed) ? '<p class="soft">Se abre en una nota nueva.</p>' : ''}${cartas(m => `data-a="tpon" data-id="${m.id}"`)}`, { cl: 'anc', pon: id => { cerrar(); usaAqui(ed, modelo(id)); } }); }
function verModelo(id) {
  const m = modelo(id); if (!m) return; const x = m.subs?.length ? `<p class="soft">Crea también ${m.subs.length === 1 ? 'una subtarea' : m.subs.length + ' subtareas'}: ${esc(m.subs.join(', '))}.</p>` : '';
  caja(`<div class="row cah"><h2 class="sp">${esc(m.name)}</h2><button class="soft" data-a="bx">Cerrar</button></div><div class="tp-g">${m.title ? `<p class="ti">${esc(campos(m.title))}</p>` : ''}<div class="ed ver">${rellena(m).map(b => soloB(b)).join('')}</div></div>${x}<div class="row"><button class="pri" data-a="bop" data-i="0">Crear una nota</button><button class="sec" data-a="bop" data-i="1">Crear una tarea</button><button class="soft" data-a="bop" data-i="2">${m.base ? 'Personalizar' : 'Editar'}</button></div>`, { op: i => { cerrar(); if (i < 2) return creaCon(m, i ? 'next' : ''); go('plantilla-' + (m.base ? personaliza(m) : m.id)); } });
}
const personaliza = m => put({ id: uid(), k: 'f', tp: 1, de: m.id, name: m.name, des: m.des || '', title: m.title || '', blocks: m.blocks.map(b => ({ ...b, i: uid() })), at: Date.now(), tags: [] }).id;
const nuevaP = () => preguntar('Nombre de la plantilla', [['Crear', v => go('plantilla-' + put({ id: uid(), k: 'f', tp: 1, name: v, title: '', blocks: [], at: Date.now(), tags: [] }).id)]], { ph: 'Visita, informe, clase…', v: '' });
// Lo escrito en una nota o tarea, listo para repetirlo: sin fechas, sin marcar y sin sus tareas ya creadas
function guardaP(id) {
  eds.forEach(e => e.flush()); const e = M.get(id); if (!e || (vaciaN(e) && !hijos(id).length)) return toast('Escribe algo antes de guardarla como plantilla');
  preguntar('Guardar como plantilla', [['Guardar', v => {
    const o = { name: v, title: e.title || '', blocks: deHoy(e).blocks.map(({ ref, on, raw, ...b }) => ({ ...b, i: uid(), ...(b.t === 'tab' && on ? { on: true } : {}) })), subs: hijos(id).filter(h => !(e.blocks || []).some(b => b.ref === h.id)).map(h => h.title), min: e.min || 0, tags: e.tags || [] };
    const ya = mias().find(m => norm(m.name) === norm(v)), si = () => paso('Plantilla guardada. Está en Plantillas.', () => ya ? P(ya.id, { ...o, des: '' }) : put({ id: uid(), k: 'f', tp: 1, at: Date.now(), ...o }));
    ya ? preguntar(`Ya tienes una plantilla «${ya.name}»`, [['Reemplazarla', si], ['Cancelar', () => {}]]) : si();
  }]], { ph: 'Nombre de la plantilla', v: (e.title || '').slice(0, 60) });
}
// En una nota vacía, tres para empezar: primero las que más usas
function sugP(id) {
  const e = M.get(id); if (!vaciaN(e)) return ''; const l = [...new Set([...((e?.st ? S.plt : S.plu) || []), ...mias().map(m => m.id), ...(e?.st ? ['b-pasos', 'b-reunion', 'b-segui'] : ['b-apuntes', 'b-reunion', 'b-predica'])])].map(modelo).filter(Boolean).slice(0, 3);
  return `<div class="chips sug"><span class="soft">Empieza con</span>${l.map(m => `<button class="chip" data-a="tusa" data-id="${m.id}" data-v="${id}">${esc(m.name)}</button>`).join('')}<button class="chip" data-a="tver" data-v="${id}">Ver plantillas</button></div>`;
}
const opP = () => `<option value="">Sin plantilla</option>${porGrupo().map(([n, l]) => `<optgroup label="${n}">${l.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</optgroup>`).join('')}`;
const edDe = id => [...eds].find(e => e.id === id && e.root.isConnected);
const Wplan = {
  plantillas() {
    partes.x = () => cartas(m => `data-a="tver" data-id="${m.id}"`, 'h2');
    return volver('notas', 'Notas') + cab('Plantillas', '', '<p class="soft">Notas y tareas que ya vienen armadas. También puedes elegirlas al escribir, con / o con el botón Plantilla.</p>', 1) + '<div class="row" style="margin-bottom:4px"><button class="pri" data-a="tnueva">Nueva plantilla</button></div><div data-p="x"></div>';
  },
  plantilla(id) {
    const m = M.get(id); if (!m || m.del || !m.tp) return '<h1>Esta plantilla ya no está</h1><p><button class="sec" data-go="plantillas">Ver plantillas</button></p>';
    return `${volver('plantillas', 'Plantillas')}<h1 class="ocu">Plantilla</h1><textarea class="ti gra" rows="1" data-pn="${id}" aria-label="Nombre de la plantilla">${esc(m.name)}</textarea><label><span class="lbl">Título de la nota o tarea que crea</span><input data-pt="${id}" value="${esc(m.title)}" placeholder="${esc(m.name)} del {fecha}"></label><div class="chips cam"><span class="soft">Se llenan al usarla</span>${Object.keys(CAMPOS).map(k => `<button class="chip" data-a="tcam" data-v="${k}">{${k}}</button>`).join('')}</div>${barra(1)}<div data-ed="${id}"></div>${m.subs?.length ? `<label><span class="lbl">Subtareas que crea, una por línea</span><textarea data-ps="${id}" rows="${m.subs.length + 1}">${esc(m.subs.join('\n'))}</textarea></label>` : ''}<div class="row pie"><button class="pri" data-a="tver" data-id="${id}">Usarla</button><button class="soft" data-a="tdel" data-id="${id}" style="color:var(--bad)">Borrar</button></div>`;
  }
};
