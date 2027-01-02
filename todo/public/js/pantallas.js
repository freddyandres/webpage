'use strict';
/* ---------- piezas ---------- */
const sp = (t, c = '') => t ? `<span${c && ` class="${c}"`}>${t}</span>` : '';
// den: se está viendo dentro de su propia tarea principal, así que no hace falta repetir cuál es
const meta = (e, sin) => { const T = hoy(), den = e.parent && (e.parent === R[1] || e.parent === H), h = hijos(e.id), ab = e.st !== 'done', pr = M.get(e.proj); return [
  ab && e.frog && e.frog === (e.due || T) && sp('La más importante', 'pA'), e.due && e.due !== sin && sp(cerca(e.due), ab && e.due < T ? 'late' : ''), e.time && sp(hora(e.time)), e.min && sp(dura(e.min)), ab && EN[e.en] && sp(EN[e.en] + ' energía'), ab && PR[e.p] && sp(PR[e.p], 'p' + e.p),
  e.rep && sp(cap(repTx(e.rep))), e.st === 'wait' && sp(`Espera a ${esc(e.wait || 'alguien')}${e.since && diff(T, e.since) > 0 ? ` hace ${diff(T, e.since)} d` : ''}`), h.length > 0 && sp(`${h.filter(x => x.st === 'done').length} de ${h.length} pasos`),
  !den && e.parent && M.get(e.parent) && sp('En ' + esc(M.get(e.parent).title)), e.proj !== R[1] && pr?.name && !pr.del && sp(esc(pr.name)), !S.mode && !den && sp(AR[ar(e)]), (e.blocks || []).some(b => b.ref ? M.get(b.ref) && !M.get(b.ref).del : b.x?.trim()) && sp('Con nota'), deImgs(e).length > 0 && sp(nImg(deImgs(e).length)), ...(e.tags || []).map(t => sp('@' + esc(t)))].filter(Boolean).join(''); };
const conAlgo = e => (e.blocks || []).some(b => b.ref ? M.get(b.ref) && !M.get(b.ref).del : b.x?.trim()) || deImgs(e).length > 0;
// En el día va solo lo que ayuda a decidir: si venció, la hora, los pasos y si hay algo adentro
const metaC = (e, sin) => { if (e.st === 'done') return ''; const T = hoy(), h = hijos(e.id); return [e.frog && e.frog === (e.due || T) && sp('La más importante', 'pA'), conAlgo(e) && `<span class="nt" role="img" aria-label="Con nota o imágenes">${ico('nota')}</span>`, h.length > 0 && sp(`${h.filter(x => x.st === 'done').length}/${h.length}<span class="ocu"> pasos</span>`), e.st === 'wait' && sp(`Espera a ${esc(e.wait || 'alguien')}`), e.due && e.due !== sin && sp(e.due < add(T, -1) ? fmt(e.due, { day: 'numeric', month: 'short' }) : cerca(e.due), e.due < T ? 'late' : ''), e.time && sp(hora(e.time)), PR[e.p] && sp(PR[e.p], 'ocu')].filter(Boolean).join(''); };
const pjDe = e => { const p = M.get(e.proj), l = [p?.name && !p.del && esc(p.name), EN[e.en] && EN[e.en] + ' energía'].filter(Boolean); return l.length ? `<small class="pj">${l.length > 1 ? l[0] + ', ' + l[1].toLowerCase() : l[0]}</small>` : ''; };
const fila = (e, sin, cor) => { const m = cor ? metaC(e, sin) : meta(e, sin), ok = e.st === 'done'; return `<li class="t ${ok ? 'done' : ''}" data-id="${e.id}"><button class="ck ${e.p ? 'p' + e.p : ''}" role="checkbox" aria-checked="${ok}" aria-label="Completar ${esc(e.title)}" data-a="ok" data-id="${e.id}"></button><button class="tx" data-a="abrir" data-id="${e.id}"><span>${esc(e.title)}${cor && !ok ? pjDe(e) : ''}</span>${m ? `<small class="mt">${m}</small>` : ''}</button><button class="cf" data-a="cuando" data-id="${e.id}" aria-label="Cambiar la fecha: ${esc(e.title)}" title="Cambiar la fecha">${ico('plan')}</button><button class="st" data-a="imp" data-id="${e.id}" aria-pressed="${imp(e)}" aria-label="Importante: ${esc(e.title)}" title="${imp(e) ? 'Quitar de importantes' : 'Marcar como importante'}">${imp(e) ? '★' : '☆'}</button></li>`; };
const lista = (l, sin, cor) => `<ul class="ls">${l.map(e => fila(e, sin, cor)).join('')}</ul>`;
const lnk = (h, t, s = '') => `<button class="lnk" data-go="${esc(h)}"><span>${esc(t)}</span><small>${esc(s)}</small></button>`;
const AREAS = [['', 'Todo'], ['t', 'Trabajo'], ['p', 'Personal']];
const area = () => `<div class="seg" role="group" aria-label="Área">${AREAS.map(x => `<button data-a="area" data-v="${x[0]}" aria-pressed="${S.mode === x[0]}">${x[1]}</button>`).join('')}</div>`;
const est = (id, on) => `<button class="chip" data-a="pin" data-id="${id}" aria-pressed="${!!on}">${on ? '★ Favorito' : '☆ Favorito'}</button>`;
const filaP = p => {
  if (p.l) return lnk('proyecto-' + p.id, p.name, tareas(e => e.proj === p.id && !M.get(e.parent)).length || '');
  const [h, n] = avance(p.id), T = hoy(), s = all(e => abierta(e) && e.proj === p.id && e.st === 'next').sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || ORD(a, b))[0]; let w;
  return `<button class="lnk prj" data-go="proyecto-${p.id}"><span class="sp"><span>${esc(p.name)}</span><small>${p.st === 'fin' ? 'Terminado' : s ? `Sigue: ${esc(s.title)}${s.due ? `, <span class="${s.due < T ? 'late' : ''}">${cerca(s.due).toLowerCase()}</span>` : ''}` : (w = all(e => abierta(e) && e.proj === p.id && e.st === 'wait')[0]) ? `Espera a ${esc(w.wait || 'alguien')}: ${esc(w.title)}` : n > h ? 'Falta elegir la próxima acción' : n ? 'Todo hecho. Ya lo puedes terminar' : 'Sin tareas todavía'}</small>${n ? `<span class="bar"><i style="width:${h / n * 100}%"></i></span>` : ''}</span><small class="prd">${n ? `${h} de ${n}<span class="ocu"> hechas</span>` : ''}${p.due ? `<span class="${p.due < T && p.st !== 'fin' ? 'late' : ''}">${p.due < T ? 'Venció el' : 'Para el'} ${fmt(p.due, { day: 'numeric', month: 'short' })}</span>` : ''}</small></button>`;
};
const arbol = () => { const l = proys(), c = new Set(S.cerr || []); return grupos().map(g => { const h = l.filter(p => gde(p) === g.id), ab = !c.has(g.id); if (!h.length && all(p => p.k === 'p' && p.g === g.id).length) return ''; return `<div class="gr"><button data-a="gver" data-id="${g.id}" aria-expanded="${ab}"><i>${ab ? '▾' : '▸'}</i>${esc(g.name)} <small>${h.length}</small></button><button class="soft" data-a="ged" data-id="${g.id}" aria-label="Editar el grupo ${esc(g.name)}">Editar</button></div>${ab ? `<div class="hj">${h.map(filaP).join('') || '<p class="soft sm">Vacío. Toca Editar para elegir qué incluye.</p>'}</div>` : ''}`; }).join('') ; };
const notaTx = e => (e.blocks || []).map(b => (b.ref ? M.get(b.ref)?.title : b.x && limpio(b.x)) || '').join(' ').replace(/\s+/g, ' ').trim();
const notaNm = e => e.day ? largo(e.day) + (S.mode ? '' : `, ${AR[e.area].toLowerCase()}`) : e.title || notaTx(e).slice(0, 60) || 'Sin título';
const fecha = d => cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'long', ...(d.slice(0, 4) === hoy().slice(0, 4) ? {} : { year: 'numeric' }) }));
const cab = (t, x = '', sub = '', sin, fin = '') => `<div class="tit"><div class="sp"><h1>${t}</h1>${sub}</div>${x}${sin ? '' : `<select class="ars" id="ars" aria-label="Área">${AREAS.map(a => `<option value="${a[0]}" ${S.mode === a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>`}${fin}</div>`;
const fSub = id => `<form class="inl" data-f="sub" data-id="${id}"><input name="t" aria-label="Nueva subtarea" placeholder="El primer paso, por ejemplo" autocomplete="off" enterkeyhint="done"><button class="sec">Agregar</button></form>`;
// Las direcciones que vienen en el nombre de una tarea, listas para tocar
const dirs = t => { const l = [...(t || '').matchAll(/https?:\/\/[^\s<>]+/gi)].map(m => sinCola(m[0])); return l.length ? `<p class="dirs">${l.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Abrir ${esc(u.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 44))}</a>`).join('')}</p>` : ''; };
let esT = false, nFil = '';
const cb = (t, x = '') => `<div class="cb"><h2>${t}</h2>${x}</div>`;
// Lo pone ir() en todas las pantallas menos en Hoy, que es el inicio. Dice a dónde regresa
const volver = () => `<button class="volver" data-a="atras">‹ ${esc(nomR(atras()))}</button>`;
const paso_ = (v, d, a, b) => `<div class="dn"><button class="fl" data-go="${v}-${a}" aria-label="Anterior">‹</button><button class="fl" data-go="${v}-${b}" aria-label="Siguiente">›</button>${d !== hoy() ? `<button data-go="${v}-${hoy()}">Hoy</button>` : ''}</div>`;
const mini = (ph, x) => `<form class="inl qu" data-f="mini" data-x="${esc(JSON.stringify(x))}">${ico('add')}<input name="t" aria-label="${ph}" placeholder="${ph}" autocomplete="off" enterkeyhint="done"><button class="sec">Agregar</button></form>`;
const enBandeja = () => all(e => tarea(e) && e.st === 'in' && (!ar(e) || vis(e))).sort((a, b) => a.at - b.at);
const vacio = (t, p) => `<div class="card"><p><b>${t}</b></p><p>${p}</p></div>`;

/* ---------- hábitos ---------- */
const habs = () => all(h => h.k === 'h' && !h.pause && vis(h)).sort((a, b) => a.at - b.at);
const falla = (h, d) => h.at < day(d).getTime() && !h.log?.[add(d, -1)];
const cons = h => { let n = 0, t = 0; for (let i = 0; i < 30; i++) { const d = add(hoy(), -i); if (day(d).getTime() + 864e5 < h.at) break; t++; if (h.log?.[d]) n++; } return [n, t]; };
const pHab = d => { const l = habs(); if (!l.length || d > hoy()) return ''; return cb('Hábitos') + `<div class="chips">${l.sort((a, b) => falla(b, d) - falla(a, d)).map(h => `<button class="chip hb" role="checkbox" aria-checked="${!!h.log?.[d]}" data-a="hab" data-id="${h.id}" data-d="${d}"${h.mini ? ` title="Mínimo: ${esc(h.mini)}"` : ''}>${esc(h.name)}</button>`).join('')}</div>`; };

/* ---------- pantallas ---------- */
let R = ['dia', hoy()], partes = {}, montados = [], buscado = '';
const ORD = (a, b) => (a.p || 'X').localeCompare(b.p || 'X') || (a.time || '99').localeCompare(b.time || '99') || a.at - b.at;
// Para qué sirve cada parte de Hoy. Se pueden ocultar todas menos las tareas
const SEC = [['pl', 'Planes', 'Una línea cuando toca cerrar un periodo o planear el mes. Sale si tienes objetivos.'], ['ah', 'Ahora', 'Una sola tarea para este momento, según la hora, tu próximo compromiso y la prioridad.'], ['pp', 'Prioridades principales', 'Hasta tres cosas que harían bueno el día. Van primero en «Ahora» y al acomodar el día.'], ['ta', 'Tareas', 'Todo lo de hoy en una sola lista: lo vencido, lo que tiene hora y el resto.'], ['hb', 'Hábitos', 'Lo que quieres repetir cada día. Sale cuando creas tu primer hábito.'], ['ap', 'Nota de hoy', 'Una nota con la fecha de hoy, para lo que surja en el día.'], ['fr', 'Versículo', 'Una lectura corta, en Motivación.'], ['fz', 'Frase', 'Una idea sobre el buen uso del tiempo, en Motivación.']];
// Todas se ven; en la lista quedan las que se ocultaron
const conSec = k => !(S.sinsec || []).includes(k);
const secciones = () => caja(`<div class="row cah"><h2 class="sp">Secciones de Hoy</h2><button class="soft" data-a="bx">Cerrar</button></div>${SEC.map(([k, n, p]) => `<label class="sec-l">${k === 'ta' ? '<input type="checkbox" checked disabled>' : `<input type="checkbox" data-sec="${k}" ${conSec(k) ? 'checked' : ''}>`}<span><b>${n}</b><small>${p}${k === 'ta' ? ' Siempre visible.' : ''}</small></span></label>`).join('')}`);
/* ---------- la nota del día ---------- */
// Es una nota como cualquiera: «fe» dice de qué día es, y su título empieza siendo la fecha
const notasDe = d => all(e => e.k === 'e' && !e.st && e.fe === d && vis(e)).sort((a, b) => a.at - b.at);
const irN = e => e.day ? 'dia-' + e.day : 'nota-' + e.id;
// Cada nota debajo de la que la contiene. Si esa no está en la lista, va suelta y dice dónde está
function arbolN(l) {
  const s = new Set(l.map(e => e.id)), hs = new Map(), r = [], vi = new Set(), de = e => !e.st && e.den !== e.id && s.has(e.den); for (const e of l) if (de(e)) hs.set(e.den, [...(hs.get(e.den) || []), e]);
  const q = (e, n) => { if (vi.has(e.id)) return; vi.add(e.id); r.push([e, n]); (hs.get(e.id) || []).forEach(h => q(h, n + 1)); }; l.forEach(e => de(e) || q(e, 0)); l.forEach(e => q(e, 0)); return r;
}
const sinUso = e => e.fe && !e.st && e.title === largo(e.fe) && vaciaN(e) && !deImgs(e).length;
function pNotaD(d) {
  const l = notasDe(d), n = d === hoy() ? 'Nota de hoy' : 'Nota del día';
  if (!l.length) return `<button class="lnk" data-a="nhoy" data-d="${d}"><span>${n}</span><small>Escribir</small></button>`;
  return l.map(e => lnk('nota-' + e.id, l.length > 1 ? `${n}, ${AR[ar(e)]?.toLowerCase() || 'general'}` : n, (e.title !== largo(d) && e.title) || limpio(notaTx(e)).slice(0, 60) || (deImgs(e).length ? nImg(deImgs(e).length) : 'Escribir'))).join('');
}
function abreNotaD(d) { const e = notasDe(d)[0] || nueva({ st: '', fe: d, title: largo(d), area: S.mode || (laboral() ? 't' : 'p') }); go('nota-' + e.id); setTimeout(() => V.querySelector('.ed .c')?.focus(), 60); }
// Los apuntes por día de las versiones anteriores pasan a ser notas; conservan su contenido, sus imágenes y su historial
function diasANotas() {
  const l = [...M.values()].filter(e => e.k === 'e' && e.day && !e.del && (!vaciaN(e) || deImgs(e).length)); if (!l.length) return; const t = db.transaction('x', 'readwrite').objectStore('x');
  for (const { day, ...e } of l) { const o = { ...e, st: '', fe: day, title: e.title || largo(day) }; if (C.u) put({ ...o, day: '' }, 1); else { M.set(o.id, o); t.put(o); } }
}
const W = { ...Wcal, ...Wplan, ...Wrep, ...Wpom, ...Wpla,
  dia(d) {
    const T = hoy(), es = d === T, ve = k => !es || conSec(k); enAhora = '';
    const ab = () => all(e => abierta(e) && vis(e) && e.due === d), ven = () => es ? tareas(e => e.due && e.due < T && e.st !== 'some') : [], tar = n => n === 1 ? 'una tarea' : n + ' tareas';
    if (es && ve('ah')) partes.ah = pAhora;
    partes.su = () => { const n = ab().length + ven().length; return es ? fecha(T) + (n ? ', ' + tar(n) : '') : n ? cap(tar(n)) : 'Sin tareas'; };
    if (es && ve('fr')) partes.fr = () => '<p class="vs" id="vs">…</p>';
    if (es && ve('fz')) partes.ci = () => { const f = FR[nDia(d) % FR.length]; return `<p class="vs">${esc(f[0])}<small class="soft">${esc(f.slice(1).join(', '))} <button data-a="otra">Otra frase</button></small></p>`; };
    if (es && ve('pp')) partes.pp = pPrio;
    // Una sola lista: lo vencido, lo que tiene hora y el resto. Lo que ya está en «Ahora» no se repite
    partes.ta = () => {
      const pp = es && ve('pp') ? new Set(prios().map(e => e.id)) : 0, q = e => e.id !== enAhora && !(pp && pp.has(e.id)), l = ab().filter(q), v = ven(), vl = v.filter(q), h = l.filter(e => e.time).sort((a, b) => a.time.localeCompare(b.time)), s = l.filter(e => !e.time).sort((a, b) => (b.frog === d) - (a.frog === d) || ORD(a, b));
      return vl.length + l.length ? (es ? cb(enAhora || pp?.size ? 'Después' : 'Tareas de hoy', vl.length ? `<button class="soft" data-a="reprog">Reprogramar ${v.length === 1 ? 'la vencida' : 'vencidas'}</button>` : '') : '') + lista([...vl, ...h, ...s], d, 1) : es && !ve('ah') ? '<p class="soft">Nada pendiente para hoy.</p>' : '';
    };
    partes.he = () => {
      const ok = es ? hechasHoy() : all(e => tarea(e) && vis(e) && e.st === 'done' && e.doneAt && iso(new Date(e.doneAt)) === d);
      return ok.length ? `<button class="hec" data-a="verh" aria-expanded="${!!verH}">${ok.length === 1 ? 'Una hecha' : ok.length + ' hechas'}<i>${verH ? '▾' : '▸'}</i></button>${verH ? lista(ok, d, 1) : ''}` : '';
    };
    // Al terminar la jornada se ofrece cerrar el día; antes está en el menú
    partes.pi = () => es ? (ahoraM() >= jor()[1] && ab().length + ven().length ? '<div class="row pie"><button class="sec" data-a="cierre">Cerrar el día</button></div>' : '') : `<div class="row pie"><button class="soft" data-go="horas-${d}">Ver por horas</button></div>`;
    if (ve('hb')) partes.hb = () => pHab(d); partes.cp = () => es && !C.u && M.size > 25 && Date.now() - (S.copia || S.desde || Date.now()) > 14 * 864e5 ? lnk('datos', 'Tus notas viven solo en este dispositivo', 'Guardar una copia') : '';
    if (es && conSec('pl')) partes.av = avisoPl;
    if (ve('ap')) partes.ap = () => pNotaD(d);
    return cab(es ? 'Hoy' : fecha(d), es ? '' : paso_('dia', d, add(d, -1), add(d, 1)), '<p class="soft" data-p="su"></p>', 0, es ? `<button class="mh po-i" data-a="vproy" aria-label="Proyectos" title="Proyectos">${ico('carp')}</button><button class="mh po-i" data-a="vnot" aria-label="Notas" title="Notas">${ico('nota')}</button><button class="mh po-i" data-a="pov" aria-label="Pomodoro" title="Pomodoro">${ico('pomo')}</button><button class="mh" data-a="mhoy" aria-label="Opciones de Hoy">${ico('pts')}</button>` : '') + `<div class="cols hoy"><div>${es ? '<div data-p="av"></div><div data-p="ah"></div>' + (ve('pp') ? `<section aria-label="Prioridades principales"><div data-p="pp"></div><form class="inl ppf" id="ppf" data-f="mini" data-x="{}"><input name="t" aria-label="Escribe una prioridad" placeholder="Escribe una prioridad" autocomplete="off" enterkeyhint="done"><button class="sec">Agregar</button></form></section>` : '') + '' : ''}<div data-p="cp"></div><div data-p="ta"></div>${mini('Agregar una tarea', { due: d })}<div data-p="he"></div><div data-p="pi"></div></div><div><div data-p="hb"></div><div data-p="ap"></div>${es ? '<section class="mot" aria-labelledby="mot"><h2 id="mot">Motivación</h2><div data-p="fr"></div><div data-p="ci"></div></section>' : ''}</div></div>`;
  },
  bandeja() {
    partes.x = () => { const l = enBandeja(); return l.length ? `<div class="row" style="margin:14px 0 6px"><button class="pri" data-a="aclarar">Aclarar ${l.length === 1 ? 'el pendiente' : `los ${l.length}`}</button></div>${lista(l)}` : vacio('Bandeja vacía', 'Lo que captures sin fecha ni proyecto llega aquí para decidir qué hacer con ello.'); };
    return cab('Bandeja') + `${mini('¿Qué tienes en la cabeza?', {})}<div data-p="x"></div>`;
  },
  notas() {
    // Todo lo escrito en un solo lugar: notas sueltas, lo anotado dentro de las tareas y la nota de cada día
    const T = [['', 'Todo'], ['n', 'Notas'], ['t', 'En tareas'], ['d', 'Días']], es = e => e.st ? 't' : e.fe ? 'd' : 'n';
    partes.f = () => `<div class="chips" style="margin:0 0 8px">${T.map(([v, t]) => `<button class="chip" data-a="nfil" data-v="${v}" aria-pressed="${nFil === v}">${t}</button>`).join('')}</div>`;
    partes.x = () => { const l = all(e => e.k === 'e' && e.st !== 'drop' && vis(e) && !sinUso(e) && (!nFil || es(e) === nFil) && (e.st ? notaTx(e) : e.title || notaTx(e) || deImgs(e).length)).sort((a, b) => (b.pin || 0) - (a.pin || 0) || b.up - a.up); return l.length ? arbolN(l).slice(0, 200).map(([e, n]) => { const pa = !n && !e.st && rutaN(e).at(-1), x = lnk(irN(e), (e.pin ? '★ ' : '') + notaNm(e), pa ? 'En ' + notaNm(pa) : e.day ? 'Día' : e.st ? (e.st === 'done' ? 'Tarea hecha' : 'Tarea') : fmt(iso(new Date(e.up)), { day: 'numeric', month: 'short' })); return n ? `<div class="sn" style="--n:${Math.min(n, 4)}">${x}</div>` : x; }).join('') : nFil === 't' ? vacio('Ninguna tarea tiene nota', 'Abre una tarea y escribe debajo del nombre. Con «Ampliar» la ves a página completa.') : vacio('Aún no hay notas', 'Aquí aparecen tus notas, lo que anotes en las tareas y la nota de cada día.'); };
    return cab('Notas') + '<div class="row" style="margin-bottom:12px"><button class="pri" data-a="nnota">Nueva nota</button><button class="sec" data-go="plantillas">Plantillas</button></div><div data-p="f"></div><div data-p="x"></div>';
  },
  nota(id) {
    const e = M.get(id); if (!e || e.del) return '<h1>Esta nota ya no está</h1><p><button class="sec" data-go="notas">Ver notas</button></p>';
    // Una tarea se abre aquí a página completa, sin dejar de ser tarea
    esT = !!e.st;
    partes.ac = () => { const e = M.get(id); return e.st ? `${abierta(e) ? `<button class="pri" data-a="foco" data-id="${id}">${S.foco?.id === id ? 'Volver al foco' : 'Empezar'}</button>` : ''}<button class="sec" data-a="nok" data-id="${id}">${abierta(e) ? 'Completar' : 'Reabrir'}</button>` : ''; };
    partes.en = () => { const l = desdeDonde(M.get(id)); return l.length ? cb('La mencionan') + l.map(x => lnk(x.day ? 'dia-' + x.day : 'nota-' + x.id, notaNm(x), x.day ? 'Día' : x.st ? 'Tarea' : 'Nota')).join('') : ''; };
    partes.ru = () => { const l = esT ? [] : rutaN(M.get(id)); return l.length ? `<nav class="ruta" aria-label="Dentro de">${l.map(x => `<button data-go="${irN(x)}">${esc(notaNm(x))}</button>`).join('<span aria-hidden="true">›</span>')}</nav>` : ''; };
    partes.de = () => { const l = dentro(id); return (l.length ? cb('Notas dentro') + l.map(x => { const k = dentro(x.id).length; return lnk(irN(x), notaNm(x), k ? (k === 1 ? 'Una nota' : k + ' notas') : ''); }).join('') : '') + (esT && !l.length ? '' : `<button class="soft" data-a="ndentro" data-id="${id}" style="margin-top:8px">Agregar una nota dentro</button>`); };
    partes.su = () => { const l = hijos(id); return l.length ? (esT ? '' : cb('Subtareas')) + lista(l) : ''; };
    partes.m = () => {
      const e = M.get(id), T = hoy(), co = `<button class="chip" data-a="cproj" data-id="${id}">${esc(M.get(e.proj)?.name || 'Lista o proyecto')}</button><button class="chip" data-a="etq" data-id="${id}">${(e.tags || []).map(t => '@' + esc(t)).join(' ') || 'Etiquetas'}</button>${est(id, e.pin)}<button class="chip" data-a="masop" data-id="${id}">Más</button></div>`;
      return `<div class="chips" style="margin:6px 0 0">${e.st ? `<button class="chip con${abierta(e) && e.due && e.due < T ? ' late' : ''}" data-a="cuando" data-id="${id}">${ico('plan')}${e.due ? [cap(cerca(e.due)), e.time && hora(e.time), e.rep && repTx(e.rep)].filter(Boolean).join(', ') : e.st === 'some' ? 'Algún día' : 'Fecha'}</button><button class="chip" data-a="cpr" data-id="${id}">${PR[e.p] || 'Prioridad'}</button><button class="chip" data-a="cen" data-id="${id}">${EN[e.en] ? EN[e.en] + ' energía' : 'Energía'}</button>` : ''}${co}${notaTx(e) || e.title ? `<button class="soft edi" data-a="hist" data-id="${id}"><span>Editada ${editada(e)}</span> <u>Ver historial</u></button>` : ''}`;
    };
    partes.pl = () => sugP(id);
    partes.im = () => tira(id, 'n'); return `<div class="row nca">${volver()}<span class="sp"></span><span class="gu soft sm">Se guarda solo</span><span data-p="ac" class="row"></span></div><h1 class="ocu">${esT ? 'Tarea' : 'Nota'}</h1><div data-p="ru"></div><textarea class="ti gra" rows="1" data-ti="${id}" aria-label="${esT ? 'Tarea' : 'Título'}" placeholder="${esT ? 'Tarea' : 'Título'}">${esc(e.title)}</textarea>${dirs(e.title)}<div data-p="m"></div>${barra()}<div data-ed="${id}"></div><div data-p="pl"></div><div data-p="im"></div>${esT ? cb('Subtareas') : ''}<div data-p="su"></div>${esT ? fSub(id) : ''}<div data-p="de"></div><div data-p="en"></div>`;
  },
  explorar() {
    partes.x = () => {
      const q = norm(buscado);
      if (q) { const l = all(e => e.k === 'e' && vis(e) && e.st !== 'drop' && norm(e.title + ' ' + notaTx(e) + ' ' + imTx(e) + ' ' + (e.tags || []).join(' ')).includes(q)).slice(0, 80); return `<p class="soft" style="margin-top:12px">${l.length === 1 ? 'Un resultado' : l.length + ' resultados'}</p>` + l.map(e => e.st ? `<ul class="ls">${fila(e)}</ul>` : lnk(e.day ? 'dia-' + e.day : 'nota-' + e.id, notaNm(e), notaTx(e).slice(Math.max(0, norm(notaTx(e)).indexOf(q) - 15)).slice(0, 34))).join(''); }
      const c = f => tareas(f).length, fv = favs();
      return `<div style="margin-top:14px">${lnk('planes', 'Planes', 'Año, semestre y mes')}${lnk('proyectos', 'Proyectos y listas', proys().length || '')}${lnk('notas', 'Notas')}${lnk('plantillas', 'Plantillas', modelos().length)}${lnk('habitos', 'Hábitos', habs().length + ' de 5')}${lnk('pomodoro', 'Pomodoro', poHoy() ? poHoy() + ' hoy' : `${poC()[0]} min y descanso`)}${lnk('actualidad', 'Actualidad', 'Cali, Colombia y el mundo')}</div>${fv.length ? `${cb('Favoritos')}${fv.map(x => lnk(...x)).join('')}` : ''}${cb('Vistas')}${lnk('repiten', 'Se repiten', c(e => e.rep))}${lnk('lista-imp', 'Importantes', c(imp))}${lnk('lista-next', 'Siguientes acciones', c(sig))}${lnk('lista-wait', 'En espera', c(e => e.st === 'wait'))}${lnk('lista-some', 'Algún día', c(e => e.st === 'some'))}${lnk('lista-done', 'Hechas')}${lnk('papelera', 'Papelera')}${cb('Etiquetas')}<div class="chips">${etiquetas().map(([t, n]) => `<button class="chip" data-go="etiqueta-${encodeURIComponent(t)}">@${esc(t)} ${n}</button>`).join('') || '<p class="soft">Escribe @ y una palabra en cualquier tarea.</p>'}</div>${cb('Cuenta y ajustes')}${lnk('datos', C.u ? C.correo : 'Jornada, avisos y copias', estadoNube())}`;
    };
    return cab('Explorar') + `<input type="search" id="q" aria-label="Buscar en tareas y notas" placeholder="Buscar en tareas y notas" value="${esc(buscado)}"><div data-p="x"></div>`;
  },
  lista(s) {
    partes.x = () => { const l = s === 'done' ? all(e => tarea(e) && e.st === 'done' && vis(e)).sort((a, b) => b.doneAt - a.doneAt).slice(0, 200) : tareas(s === 'imp' ? imp : s === 'next' ? sig : e => e.st === s).sort(s === 'imp' ? ORD : orden); return l.length ? lista(l) : `<p class="soft">${{ imp: 'Toca la estrella de una tarea para verla aquí.', next: 'Al aclarar la Bandeja, lo que elijas sin fecha llega aquí.', wait: 'Cuando delegues algo, aquí verás a quién esperas.', some: 'Guarda aquí las ideas que no son para ahora.', done: 'Aquí queda lo que vas completando.' }[s] || 'Nada por aquí.'}</p>`; };
    return cab({ imp: 'Importantes', next: 'Siguientes acciones', wait: 'En espera', some: 'Algún día', done: 'Hechas' }[s] || 'Lista') + '<div data-p="x"></div>';
  },
  proyectos() {
    partes.x = () => {
      const l = proys().filter(p => !gde(p)), pr = l.filter(p => !p.l), li = l.filter(p => p.l), g = arbol(), f = all(p => p.k === 'p' && p.st === 'fin' && vis(p)).sort(abc), b = (t, l) => l.length ? cb(t) + l.map(filaP).join('') : '';
      return !g && !l.length && !f.length ? vacio('Aún no hay proyectos', 'Un proyecto reúne las tareas de algo que termina, como una mudanza, y muestra cuánto llevas. Una lista no termina, como Mercado.') : (g ? cb('Grupos') + g : '') + b('Proyectos', pr) + b('Listas', li) + b('Terminados', f);
    };
    return cab('Proyectos') + '<div class="row" style="margin-bottom:4px"><button class="pri" data-a="nproy">Nuevo proyecto</button><button class="sec" data-a="nlista">Nueva lista</button></div><div data-p="x"></div><div class="row" style="margin-top:14px"><button class="soft" data-a="ged">Nuevo grupo</button></div>';
  },
  proyecto(id) {
    const p = M.get(id); if (!p || p.del) return '<h1>Ya no está</h1><p><button class="sec" data-go="proyectos">Ver proyectos</button></p>';
    partes.x = () => { const p = M.get(id), [hn, tot] = avance(id), t = tareas(e => e.proj === id && !e.parent), h = all(e => tarea(e) && e.proj === id && e.st === 'done').sort((a, b) => b.doneAt - a.doneAt), n = all(e => e.k === 'e' && !e.st && e.proj === id); return `<div class="chips" style="margin:6px 0 14px">${est(id, p.pin)}<button class="chip" data-a="cgrupo" data-id="${id}">${gde(p) ? 'Grupo: ' + esc(M.get(p.g).name) : 'Grupo'}</button><button class="chip" data-a="carea" data-id="${id}">${AR[p.area] || 'Área'}</button>${p.l ? '' : `<button class="chip" data-a="plim" data-id="${id}">${p.due ? 'Límite: ' + fmt(p.due) : 'Fecha límite'}</button>`}<button class="chip" data-a="etq" data-id="${id}">${(p.tags || []).map(t => '@' + esc(t)).join(' ') || 'Etiquetas'}</button>${p.l ? '' : `<button class="chip" data-a="pfin" data-id="${id}">${p.st === 'fin' ? 'Reabrir' : 'Terminar'}</button>`}<button class="chip" data-a="pobj" data-id="${id}">${M.get(p.obj)?.ob && !M.get(p.obj).del ? 'Aporta a ' + esc(M.get(p.obj).name) : 'Unir a una meta'}</button><button class="chip" data-a="ptipo" data-id="${id}">Convertir en ${p.l ? 'proyecto' : 'lista'}</button><button class="chip" data-a="pdel" data-id="${id}">Borrar</button></div>${!p.l && tot ? `<p class="soft sm">${hn} de ${tot} hechas<span class="bar"><i style="width:${hn / tot * 100}%"></i></span></p>` : ''}${!p.l && t.length && !t.some(e => e.st === 'next') ? '<div class="card">¿Cuál es la próxima acción concreta?</div>' : ''}${lista(t)}${n.length ? `${cb('Notas')}${n.map(e => lnk('nota-' + e.id, notaNm(e))).join('')}` : ''}${h.length ? `${cb('Hechas')}${lista(h.slice(0, 30))}` : ''}`; };
    return `<h1 class="ocu">${p.l ? 'Lista' : 'Proyecto'}</h1><textarea class="ti gra" rows="1" data-pn="${id}" aria-label="Nombre">${esc(p.name)}</textarea><div data-p="x"></div>${mini(p.l ? 'Agregar a la lista' : 'Agregar una tarea', { proj: id })}<button class="soft" data-a="nnota" data-proj="${id}">Agregar una nota</button>`;
  },
  etiqueta(t) {
    t = decodeURIComponent(t); partes.f = () => { const on = favT().includes(t); return `<div class="row" style="margin-bottom:10px"><button class="chip" data-a="pint" data-t="${esc(t)}" aria-pressed="${on}">${on ? '★' : '☆'} Favorito</button><button class="chip" data-a="rentag" data-t="${esc(t)}">Renombrar o unir</button></div>`; }; const f = e => (e.tags || []).includes(t) && vis(e);
    partes.x = () => { const n = all(e => e.k === 'e' && !e.st && f(e)), p = all(e => e.k === 'p' && f(e)); return lista(tareas(f)) + (p.length ? `${cb('Listas y proyectos')}${p.map(x => lnk('proyecto-' + x.id, x.name)).join('')}` : '') + (n.length ? `${cb('Notas')}${n.map(e => lnk('nota-' + e.id, notaNm(e))).join('')}` : ''); };
    return cab('@' + esc(t)) + '<div data-p="f"></div><div data-p="x"></div>';
  },
  habitos() {
    partes.x = () => all(h => h.k === 'h' && vis(h)).map(h => { const [n, t] = cons(h), T = hoy(); return `<button class="lnk" data-a="ehab" data-id="${h.id}"><span class="sp">${esc(h.name)}${h.pause ? ', en pausa' : ''}<span class="dias" aria-hidden="true">${Array.from({ length: 21 }, (_, i) => `<i class="${h.log?.[add(T, i - 20)] ? 'si' : ''}"></i>`).join('')}</span></span><small>${n} de ${t} días</small></button>`; }).join('') || vacio('Empieza con uno pequeño', 'Una señal clara y una versión de dos minutos.');
    return cab('Hábitos', '', '<p class="soft">Hasta cinco a la vez. Si fallas un día, lo importante es no fallar dos seguidos.</p>') + '<div class="row" style="margin-bottom:10px"><button class="pri" data-a="ehab">Nuevo hábito</button></div><div data-p="x"></div>';
  },
  papelera() {
    // Lo que se borró junto con un proyecto o una tarea se restaura con él, así que no se lista aparte
    partes.x = () => { const l = [...M.values()].filter(e => (['e', 'p', 'h', 'g'].includes(e.k) || e.tp || e.ob) && (e.del || (e.k === 'e' && e.st === 'drop')) && (e.name || e.title || notaTx(e) || deImgs(e).length) && (e.k === 'g' || e.tp || vis(e)) && !conQuien(e)).sort((a, b) => (b.del || b.doneAt) - (a.del || a.doneAt)); return l.map(e => { const n = conEl(e).length, q = { p: e.l ? 'Lista' : 'Proyecto', h: 'Hábito', g: 'Grupo', f: e.ob ? 'Objetivo' : 'Plantilla' }[e.k] || (e.st ? 'Tarea' : 'Nota'); return `<div class="lnk"><span class="sp">${esc(e.name || e.title || notaTx(e).slice(0, 60) || nImg(deImgs(e).length))}<small style="display:block">${q}${n ? ` con ${n === 1 ? 'un elemento' : n + ' elementos'}` : ''}</small></span><button class="soft" data-a="rest" data-id="${e.id}">Restaurar</button></div>`; }).join('') || '<p class="soft">Está vacía.</p>'; };
    return cab('Papelera', '', '<p class="soft">Se borra sola a los 30 días.</p>') + '<div data-p="x"></div>';
  },
  datos() {
    const op = (l, v) => l.map(x => `<option value="${x[0]}" ${String(v ?? '') === x[0] ? 'selected' : ''}>${x[1]}</option>`).join(''), inst = !matchMedia('(display-mode:standalone)').matches && !navigator.standalone;
    partes.nu = pCuenta; partes.yo = pYo; partes.av = pAvisos; partes.ah = () => avHora('avm', 'Recordarme el plan del día', S.avm, S.ini || '08:00') + avHora('avc', 'Recordarme cerrar el día', S.avc, S.fin || '18:00'); partes.bo = () => C.u && !C.exp ? '<button class="soft sm" data-a="borrarc" style="padding-left:0;color:var(--bad)">Borrar mi cuenta</button>' : ''; partes.sc = () => `<p>${{ si: 'Lista. Puedes abrir la app, escribir, completar y usar el calendario sin internet.', no: 'Este navegador no guarda la app para usarla sin internet.', '': 'Guardando la app en este dispositivo…' }[sinRed]}</p>${inst ? `<p class="soft">${/iP(hone|ad|od)/.test(navigator.userAgent) ? 'Agrégala a la pantalla de inicio: toca Compartir y luego «Agregar a inicio». Así Safari no borra tus datos por falta de uso.' : 'Instálala desde el menú del navegador para abrirla como una app.'}</p>` : ''}`;
    partes.co = () => `<p class="soft">${S.copia ? 'Última copia: ' + new Date(S.copia).toLocaleString('es-CO', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : 'Aún no has exportado ninguna copia'}.${IMG.n ? ` Tienes ${nImg(IMG.n)}, ${peso(IMG.b)}${C.u ? '; todavía no se suben a tu cuenta, así que solo están en este dispositivo y en la copia' : ''}.` : ''}</p>`;
    if (!N.listo && (!C.u || C.exp)) conectar(); revisaSinRed(); pesaImgs();
    return `${cab('Cuenta y ajustes', '', '', 1)}<div data-p="yo"></div><div data-p="nu"></div>${cb('Tus datos')}<p>Guarda todo lo que tienes en Todo en un solo archivo, para tener un respaldo o pasarlo a otro dispositivo.</p><p class="soft">Incluye tareas, notas, proyectos, hábitos, plantillas, imágenes, el historial de versiones y tus ajustes. El archivo no lleva contraseña: guárdalo en un lugar seguro.</p><div data-p="co"></div><div class="row"><button class="pri" data-a="expj">Exportar todos mis datos</button><button class="sec" data-a="traer">Importar datos</button></div><input type="file" id="imp" accept=".json,.md,.txt,.csv,application/json,text/*" multiple hidden aria-label="Importar datos"><p class="soft sm" style="margin-top:12px">Al importar una copia ves qué trae antes de aceptar, y nada de lo que tienes se borra. También recibe notas en Markdown o texto (.md, .txt) y el CSV de Todoist.</p><button class="soft sm" data-a="expm" style="padding-left:0">Exportar solo el texto, en Markdown</button>${cb('Tu jornada')}<p class="soft">«Acomodar mi día» pone lo de trabajo entre estas horas.</p><div class="g2"><label><span class="lbl">Empieza</span><input type="time" id="a-ini" value="${S.ini || '08:00'}"></label><label><span class="lbl">Termina</span><input type="time" id="a-fin" value="${S.fin || '18:00'}"></label></div>${cb('Avisos')}<div data-p="av"></div><label><span class="lbl">Tareas con hora</span><select id="a-avi">${op([['', 'No avisar'], ['0', 'A la hora de la tarea'], ['5', '5 minutos antes'], ['10', '10 minutos antes'], ['15', '15 minutos antes']], S.avi)}</select></label><div data-p="ah"></div><p class="soft sm">Por ahora llegan mientras Todo está abierta. Para que el teléfono te avise con la app cerrada, abre una tarea y toca «Llevar a mi calendario».</p>${cb('Sin conexión')}<div data-p="sc"></div>${cb('Frase del día')}<label class="row"><input type="checkbox" id="vt" ${S.vt ? 'checked' : ''}> Ocultar el versículo cuando estoy en Trabajo</label><div class="tec">${cb('Atajos de teclado')}<p>${[['N', 'capturar'], ['/', 'buscar'], ['H', 'hoy'], ['C', 'calendario'], ['B', 'bandeja'], ['F', 'empezar lo que toca'], ['T', 'cambiar la fecha de la tarea señalada']].map(x => `<span><kbd>${x[0]}</kbd> ${x[1]}</span>`).join(' ')}</p></div><p class="soft sm" style="margin-top:24px">Texto bíblico: Reina-Valera 1909, de dominio público, vía getbible.net.</p><div data-p="bo"></div>`;
  },
  actualidad() {
    const hr = h => new Date(h).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
    partes.x = () => { const n = S.news; return !n ? '<p class="soft">Buscando titulares…</p>' : n.err ? `<div class="card"><p>${navigator.onLine ? 'No se pudieron traer las noticias.' : 'Estás sin conexión. Los titulares aparecerán cuando vuelva la red.'}</p><button class="sec" data-a="news">Reintentar</button></div>` : `<p class="soft sm">Titulares de Google News, actualizados ${iso(new Date(n.hora)) === hoy() ? 'a las' : 'el ' + fmt(iso(new Date(n.hora)), { day: 'numeric', month: 'long' }) + ' a las'} ${hr(n.hora)}</p>` + n.temas.map(t => `${cb(esc(t.nombre))}${t.items.map(i => `<div class="nw"><a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.titulo)}<small>${esc(i.fuente)}, ${hr(i.hora)}</small></a><button class="soft sm" data-a="leer" data-u="${esc(i.url)}" data-t="${esc(i.titulo)}">Guardar</button></div>`).join('') || '<p class="soft">Sin titulares recientes.</p>'}`).join(''); };
    noticias(); return `${cab('Actualidad', '', '', 1)}<div data-p="x"></div>`;
  }
};
// Con quién se borró algo: su proyecto o su tarea, si se fueron en el mismo momento
const junto = (a, b) => a?.del && b?.del && Math.abs(a.del - b.del) < 4000;
const conQuien = e => [M.get(e.parent), M.get(e.den), M.get(e.proj)].find(x => junto(x, e));
const conEl = o => o.del ? [...M.values()].filter(e => e.k === 'e' && e.id !== o.id && (e.parent === o.id || e.den === o.id || e.proj === o.id) && junto(o, e)) : [];
async function noticias(f) { if (!f && S.news?.hora > Date.now() - 9e5) return; try { const r = await fetch('/api/noticias'); if (!r.ok) throw 0; const j = await r.json(); S.news = { temas: j.temas.map(t => ({ nombre: t.nombre, items: t.items.filter(i => /^https:\/\//.test(i.url)) })), hora: j.hora }; } catch { if (!S.news?.temas) S.news = { err: 1 }; } if (R[0] === 'actualidad') pintar(); }
