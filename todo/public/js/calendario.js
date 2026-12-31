'use strict';
/* ---------- calendario ---------- */
const ALT = 56, ancho = matchMedia('(min-width:900px)'), CAL = ['horas', 'semana', 'mes', 'trimestre'];
ancho.addEventListener('change', () => { if (R[0] === 'semana') ir(); });
// Lo que cae entre dos días: pendientes, hechas y las próximas repeticiones
function evs(a, z) {
  const r = [];
  for (const e of all(e => tarea(e) && vis(e) && e.st !== 'drop' && e.st !== 'some')) {
    const ok = e.st === 'done', d = e.due || (ok && e.doneAt ? iso(new Date(e.doneAt)) : ''); if (!d) continue;
    if (d >= a && d <= z) r.push({ e, d, ok });
    if (e.rep && !ok) for (const x of futuras(e, d, z)) if (x >= a) r.push({ e, d: x, gh: 1 });
  }
  return r.sort((a, b) => a.d.localeCompare(b.d) || (a.e.time || '').localeCompare(b.e.time || '') || ORD(a.e, b.e));
}
const ev = (x, est = '', cl = '') => { const e = x.e, p = ar(e) === 'p'; return `<button class="ev${p ? ' per' : ''}${x.ok ? ' hecha' : ''}${x.gh ? ' gh' : ''} ${cl}" data-a="abrir" data-id="${e.id}" data-d="${x.d || ''}"${est && ` style="${est}"`}><b>${esc(e.title)}</b>${x.sub || ''}<span class="ocu">, ${[!x.sub && e.time && hora(e.time), e.time && dura(dur(e)), AR[ar(e)], x.ok && 'hecha', x.gh && 'se repite'].filter(Boolean).join(', ')}</span></button>`; };
// Las que se cruzan se reparten el ancho
function columna(d, l) {
  const v = l.filter(x => x.d === d && x.e.time).map(x => { const i = aMin(x.e.time), m = Math.min(dur(x.e), 1440 - i); return { ...x, i, m, f: i + Math.max(m, 28) }; }).sort((a, b) => a.i - b.i || b.f - a.f); let h = '', g = [], c = [], fin = -1;
  const cierra = () => { for (const x of g) { const w = 100 / c.length; h += ev({ ...x, sub: `<small>${hora(x.e.time)}</small>${x.gh || x.ok ? '' : '<i class="tir"></i>'}` }, `top:${x.i / 60 * ALT}px;height:${Math.max(x.m / 60 * ALT, 25)}px;--l:${Math.max(1, Math.floor((x.m / 60 * ALT - 8) / 17.5))};left:${x.c * w}%;width:calc(${w}% - 3px)`, x.m < 45 ? 'corta' : ''); } g = []; c = []; };
  for (const x of v) { if (x.i >= fin) { cierra(); fin = -1; } let k = c.findIndex(f => f <= x.i); if (k < 0) k = c.length; c[k] = x.f; x.c = k; g.push(x); fin = Math.max(fin, x.f); } cierra(); return h;
}
const horasTx = Array.from({ length: 23 }, (_, i) => i + 1).map(h => `<span style="top:${h * ALT}px">${h % 12 || 12} ${h < 12 ? 'a. m.' : 'p. m.'}</span>`).join('');
const ley = () => S.mode ? '' : '<p class="soft sm ley"><i class="ev"></i>Trabajo <i class="ev per"></i>Personal</p>';
const herr = (v, d, a, b, x = '') => `<div class="herr"><div class="seg" role="group" aria-label="Periodo">${[['horas', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['trimestre', 'Trimestre']].map(y => `<button data-go="${y[0]}-${d}" aria-pressed="${v === y[0]}">${y[1]}</button>`).join('')}</div>${paso_(v, d, a, b)}<span class="sp"></span>${x}</div>`;
function rejilla(dias) {
  const a = dias[0], z = dias.at(-1), T = hoy(), uno = dias.length === 1;
  partes.pu = () => { const l = tareas(e => activa(e) && (e.due ? e.due < T : sig(e)) && !dias.includes(e.due)).slice(0, 16); return l.length ? `<div class="cb"><h2>Por ubicar</h2><small class="soft">${matchMedia('(hover:none)').matches ? 'Mantén presionada y arrastra' : 'Arrastra una a su hora'}</small></div><div class="pu">${l.map(e => ev({ e, sub: `<small>${e.due ? 'Venció ' + cerca(e.due).toLowerCase() : e.min ? dura(e.min) : 'Sin fecha'}</small>` })).join('')}</div>` : ''; };
  partes.rt = () => { const l = evs(a, z).filter(x => !x.e.time); return (uno ? '' : '<span></span>' + dias.map(d => `<button data-go="horas-${d}" class="${d === T ? 'hoy' : ''}">${cap(fmt(d, { weekday: 'short' }))}<b>${+d.slice(8)}</b><span class="ocu"> ${fmt(d, { month: 'long' })}</span></button>`).join('')) + '<span>Sin hora</span>' + dias.map(d => `<div class="sh" data-d="${d}">${l.filter(x => x.d === d).map(x => ev(x)).join('')}</div>`).join(''); };
  partes.rg = () => { const l = evs(a, z); return `<div class="hs" aria-hidden="true">${horasTx}</div>` + dias.map(d => `<div class="co ${d === T ? 'hoy' : ''}" data-d="${d}">${d === T ? '<i class="aho"></i>' : ''}${columna(d, l)}</div>`).join(''); };
  return `<div data-p="pu"></div><div class="rj" style="--n:${dias.length}" tabindex="0" role="region" aria-label="Horas del ${uno ? 'día' : 'periodo'}"><div class="rj-t" data-p="rt"></div><div class="rj-g" data-p="rg"></div></div>${ley()}`;
}
const aLaHora = () => { const r = V.querySelector('.rj'); if (!r) return; const m = R[1] === hoy() || R[0] === 'semana' ? ahoraM() : jor()[0]; r.scrollTop = Math.max(0, (Math.min(m, 1200) - 75) / 60 * ALT); };
const btAco = d => d === hoy() ? '<button class="sec" data-a="acomodar">Acomodar mi día</button>' : '';
const Wcal = {
  horas(d) {
    partes.ti = () => { const l = lunes(d), x = evs(l, add(l, 6)); return Array.from({ length: 7 }, (_, i) => { const y = add(l, i), t = x.filter(v => v.d === y && !v.ok); return `<button data-go="horas-${y}" data-d="${y}" class="${y === hoy() ? 'hoy' : ''}" aria-pressed="${y === d}">${cap(fmt(y, { weekday: 'short' })).slice(0, 2)}<b>${+y.slice(8)}</b><span class="ocu"> ${fmt(y, { month: 'long' })}, ${t.length === 1 ? 'una tarea' : t.length + ' tareas'}</span><span class="pts">${[...new Set(t.map(v => ar(v.e) === 'p'))].map(p => `<i class="${p ? 'per' : ''}"></i>`).join('')}</span></button>`; }).join(''); };
    return cab(fecha(d)) + herr('horas', d, add(d, -1), add(d, 1), btAco(d) + `<button class="soft" data-go="dia-${d}">Ver apuntes</button>`) + '<div class="tira" data-p="ti"></div>' + rejilla([d]);
  },
  semana(d) {
    const l = lunes(d), f = add(l, 6), dias = Array.from({ length: 7 }, (_, i) => add(l, i)), T = hoy(), t = `${fmt(l, { day: 'numeric', month: 'short' })} a ${fmt(f, { day: 'numeric', month: 'short' })}`, k = cab(t) + herr('semana', d, add(d, -7), add(d, 7), dias.includes(T) ? btAco(T) : '');
    if (ancho.matches) return k + rejilla(dias);
    partes.x = () => { const x = evs(l, f); return dias.map(y => { const t = x.filter(v => v.d === y && !v.gh && !v.ok), g = x.filter(v => v.d === y && v.gh); return `<div class="sem"><h2><button data-go="horas-${y}" class="${y === T ? 'hoy' : ''}">${cap(fmt(y, { weekday: 'long', day: 'numeric' }))}</button>${t.length || g.length ? '' : '<small class="soft">Libre</small>'}</h2>${t.length ? lista(t.map(v => v.e), y) : ''}${g.map(v => ev(v)).join('')}</div>`; }).join(''); };
    return k + '<div data-p="x"></div>';
  },
  mes(d) {
    const x = day(d), a = iso(new Date(x.getFullYear(), x.getMonth(), 1)), z = iso(new Date(x.getFullYear(), x.getMonth() + 1, 0)), i0 = lunes(a), n = Math.ceil((diff(z, i0) + 1) / 7) * 7, mv = k => iso(new Date(x.getFullYear(), x.getMonth() + k, 1));
    partes.x = () => {
      const m = {}, T = hoy(); for (const v of evs(i0, add(i0, n - 1))) (m[v.d] ||= []).push(v); const s = (m[d] || []).filter(v => !v.gh), g = (m[d] || []).filter(v => v.gh);
      return `<div class="mes">${['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(s => `<b>${s}</b>`).join('')}${Array.from({ length: n }, (_, i) => { const y = add(i0, i), t = m[y] || [], q = t.filter(v => !v.ok), nt = ['t', 'p'].some(k => (!S.mode || S.mode === k) && M.get(`d-${k}-${y}`)?.blocks?.some(b => b.x || b.ref)); return `<div class="cel ${y < a || y > z ? 'out' : ''} ${y === T ? 'hoy' : ''} ${y === d ? 'sel' : ''}" data-d="${y}"><button class="num" data-go="mes-${y}"${y === T ? ' aria-current="date"' : ''} aria-label="${largo(y)}, ${q.length} tareas${nt ? ', con apuntes' : ''}">${+y.slice(8)}</button><span class="pts">${q.slice(0, 4).map(v => `<i class="${ar(v.e) === 'p' ? 'per' : ''}"></i>`).join('')}</span>${t.slice(0, t.length > 4 ? 3 : 4).map(v => ev(v)).join('')}${t.length > 4 ? `<span class="mas">${t.length - 3} más</span>` : ''}</div>`; }).join('')}</div>${ley()}<div class="cb"><h2>${fecha(d)}</h2><button class="soft" data-go="horas-${d}">Ver por horas</button></div>${s.length ? lista(s.map(v => v.e), d) : ''}${g.map(v => ev(v)).join('')}${s.length || g.length ? '' : '<p class="soft">Nada para este día.</p>'}`;
    };
    return cab(cap(fmt(d, { month: 'long', year: 'numeric' }))) + herr('mes', d, mv(-1), mv(1)) + `<div data-p="x"></div>${mini('Agregar una tarea para ese día', { due: d })}`;
  },
  trimestre(d) {
    const [a, z] = trim(d);
    partes.x = () => { const T = hoy(), ps = proys().filter(p => !p.l), L = [], av = (h, n) => `<span class="bar"><i style="width:${n ? h / n * 100 : 0}%"></i></span>`; for (let w = lunes(a); w <= z; w = add(w, 7)) { const f = add(w, 6), t = all(e => tarea(e) && vis(e) && e.st !== 'drop' && e.due >= w && e.due <= f), h = t.filter(e => e.st === 'done').length, ac = T >= w && T <= f; L.push(`<button class="lnk" data-go="semana-${w < a ? a : w}" ${ac ? 'aria-current="date"' : ''}><span class="sp">${fmt(w, { day: 'numeric', month: 'short' })} a ${fmt(f, { day: 'numeric', month: 'short' })}${ac ? ', esta semana' : ''}${t.length ? av(h, t.length) : ''}</span><small>${t.length ? `${h} de ${t.length}` : 'Libre'}</small></button>`); } return `<h2>Proyectos activos</h2>${ps.map(p => { const t = all(e => tarea(e) && e.proj === p.id && e.st !== 'drop'), h = t.filter(e => e.st === 'done').length; return `<button class="lnk" data-go="proyecto-${p.id}"><span class="sp">${esc(p.name)}${t.length ? av(h, t.length) : ''}</span><small>${p.due ? 'Límite ' + fmt(p.due, { day: 'numeric', month: 'short' }) + ', ' : ''}${h} de ${t.length}</small></button>`; }).join('') || '<p class="soft">Crea proyectos en Explorar para verlos aquí.</p>'}<h2>Semanas</h2>${L.join('')}`; };
    return cab(`${cap(fmt(a, { month: 'long' }))} a ${fmt(z, { month: 'long', year: 'numeric' })}`) + herr('trimestre', d, add(a, -1), add(z, 1)) + '<div data-p="x"></div>';
  }
};

/* ---------- arrastrar ---------- */
// Con mouse arranca al mover; con el dedo, al mantener presionado, para no estorbar el desplazamiento
let arr = null, finA = 0;
const q15 = m => Math.round(m / 15) * 15;
function levanta() {
  const a = arr; if (!a || a.on) return; a.on = 1; clearTimeout(a.t); a.b.classList.add('lev'); navigator.vibrate?.(12);
  if (a.tir) return; const v = a.v = a.b.cloneNode(true); v.removeAttribute('style'); v.className = 'ev vuela' + (a.b.classList.contains('per') ? ' per' : ''); v.querySelector('.tir')?.remove(); if (!v.querySelector('small')) v.append(document.createElement('small')); document.body.append(v); mueve();
}
function mueve() {
  const a = arr; if (!a?.on) return; const r = V.querySelector('.rj');
  if (r) { const k = r.getBoundingClientRect(), y = a.y, t = r.firstElementChild.getBoundingClientRect().bottom, z = y > k.bottom - 40 && y < k.bottom + 40 ? 8 : y > t && y < t + 32 ? -8 : 0;
    // Solo se desplaza si el dedo se queda en el borde: pasar por ahí no mueve nada
    if (z !== a.z) { a.z = z; a.vz = Date.now(); clearTimeout(a.tz); if (z) a.tz = setTimeout(mueve, 320); } a.vel = z && Date.now() - a.vz > 300 ? z : 0; if (a.vel && !a.raf) { const p = () => { if (!arr?.on || !arr.vel) { if (arr) arr.raf = 0; return; } r.scrollTop += arr.vel; arr.raf = requestAnimationFrame(p); mueve(); }; a.raf = requestAnimationFrame(p); } }
  if (a.tir) { const top = a.b.getBoundingClientRect().top; a.m = Math.max(15, Math.min(1440 - a.i, q15((a.y - top) / ALT * 60))); a.b.style.height = a.m / 60 * ALT + 'px'; const s = a.b.querySelector('small'); if (s) s.textContent = dura(a.m); return; }
  a.v.style.left = Math.min(a.x + 10, innerWidth - a.v.offsetWidth - 6) + 'px'; a.v.style.top = a.y - 34 + 'px';
  const n = document.elementsFromPoint(a.x, a.y).find(n => n.matches('.co,.sh,.cel,.tira button')) || null; if (n !== a.n) { a.n?.classList.remove('sobre'); n?.classList.add('sobre'); a.n = n; }
  const e = M.get(a.id); a.d = n?.dataset.d; a.h = !n ? null : n.matches('.co') ? aHora(Math.max(0, Math.min(1425, q15((a.y - a.dy - n.getBoundingClientRect().top) / ALT * 60)))) : n.matches('.sh') ? '' : e.time || '';
  a.v.querySelector('small').textContent = !n ? 'Suéltala en un día' : [cerca(a.d), a.h && hora(a.h)].filter(Boolean).join(', ');
}
function suelta(ok) {
  const a = arr; if (!a) return; arr = null; clearTimeout(a.t); clearTimeout(a.tz); if (!a.on) return; finA = Date.now(); a.v?.remove(); a.n?.classList.remove('sobre'); a.b.classList.remove('lev'); const e = M.get(a.id);
  if (ok && a.tir && a.m) paso('Dura ' + dura(a.m), () => P(a.id, { min: a.m }));
  else if (ok && a.n && (a.d !== e.due || a.h !== (e.time || ''))) paso(`Movida: ${[cerca(a.d), a.h && hora(a.h)].filter(Boolean).join(', ')}`, () => P(a.id, { due: a.d, time: a.h, frog: e.frog && e.frog === e.due ? a.d : e.frog || '', st: e.st === 'in' || e.st === 'some' ? 'next' : e.st }));
  for (const p of V.querySelectorAll('[data-p]')) p._h = null; pintar();
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('.ev[data-id]'); if (!b || e.button || arr || b.matches('.gh,.hecha')) return; const t = M.get(b.dataset.id), enG = !!b.closest('.co');
  arr = { b, id: t.id, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dy: enG ? e.clientY - b.getBoundingClientRect().top : 10, i: t.time ? aMin(t.time) : 0, tir: e.target.matches('.tir'), toq: e.pointerType !== 'mouse' }; if (arr.toq) arr.t = setTimeout(levanta, 360);
});
document.addEventListener('pointermove', e => { const a = arr; if (!a) return; a.x = e.clientX; a.y = e.clientY; if (!a.on) { const d = Math.hypot(a.x - a.x0, a.y - a.y0); if (a.toq ? d > 9 : false) return suelta(0); if (!a.toq && d > 4) levanta(); return; } mueve(); });
document.addEventListener('pointerup', () => suelta(1)); document.addEventListener('pointercancel', () => suelta(0));
document.addEventListener('touchmove', e => { if (arr?.on || des?.on) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (arr?.toq) e.preventDefault(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && arr?.on) { e.preventDefault(); suelta(0); } });
document.addEventListener('click', e => { if (Date.now() - finA < 350) { e.preventDefault(); e.stopPropagation(); return; } if (e.target.classList?.contains('co')) { const m = Math.floor((e.clientY - e.target.getBoundingClientRect().top) / ALT * 2) * 30; captura('', { due: e.target.dataset.d, time: aHora(Math.max(0, Math.min(1410, m))) }); } }, true);

/* ---------- deslizar una tarea: derecha completa, izquierda pregunta para cuándo ---------- */
let des = null;
document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || arr || e.clientX < 22) return; const t = e.target.closest?.('.t[data-id]'); if (t && !t.matches('.done') && !t.closest('.fo')) des = { t, x: e.clientX, y: e.clientY, dx: 0 }; });
document.addEventListener('pointermove', e => { const d = des; if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.on) { if (Math.abs(y) > 12) return des = null; if (Math.abs(x) < 14 || Math.abs(x) < Math.abs(y) * 1.6) return; d.on = 1; d.t.classList.add('dz'); } d.dx = Math.max(-150, Math.min(150, x)); d.t.style.translate = d.dx + 'px 0'; });
const finD = ok => { const d = des; des = null; if (!d?.on) return; finA = Date.now(); d.t.classList.remove('dz'); d.t.style.translate = ''; const id = d.t.dataset.id; if (ok && d.dx > 84) hecha(d.t, id); if (ok && d.dx < -84) cuando([id]); };
document.addEventListener('pointerup', () => finD(1)); document.addEventListener('pointercancel', () => finD(0));

/* ---------- llevar una tarea al calendario del teléfono ---------- */
function rrule(e) {
  const r = e.rep, D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], l = [`FREQ=${{ d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' }[r.u]}`, `INTERVAL=${r.n}`];
  if (!r.base && r.u === 'w' && r.dias?.length) l.push(`BYDAY=${r.dias.map(x => D[x]).join()}`, 'WKST=MO');
  // El 29, 30 o 31 cae el último día de los meses más cortos
  if (!r.base && r.u === 'm') l.push(...(r.pos ? [`BYDAY=${r.pos}${D[r.dsem]}`] : r.doms ? [`BYMONTHDAY=${r.doms.join()}`] : r.dom > 30 ? ['BYMONTHDAY=-1'] : r.dom > 28 ? [`BYMONTHDAY=${[28, 29, 30].filter(x => x <= r.dom).join()}`, 'BYSETPOS=-1'] : []));
  if (r.hasta) l.push(`UNTIL=${r.hasta.replace(/-/g, '')}${e.time ? 'T235959' : ''}`); else if (r.veces) l.push(`COUNT=${r.veces}`); return 'RRULE:' + l.join(';');
}
function icsDe(e) {
  const x = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), f = e.due.replace(/-/g, ''), av = `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${x(e.title)}\r\nTRIGGER:${e.time ? '-PT10M' : 'PT8H'}\r\nEND:VALARM`;
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Todo//ES', 'BEGIN:VEVENT', `UID:${e.id}@todo.bacania.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, ...(e.time ? [`DTSTART:${f}T${e.time.replace(':', '')}00`, `DURATION:PT${dur(e)}M`] : [`DTSTART;VALUE=DATE:${f}`]), ...(e.rep ? [rrule(e)] : []), `SUMMARY:${x(e.title)}`, av, 'END:VEVENT', 'END:VCALENDAR'];
  return l.join('\r\n').split('\r\n').map(s => s.match(/.{1,36}/gu).join('\r\n ')).join('\r\n') + '\r\n';
}
