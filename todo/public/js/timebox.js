'use strict';
/* ---------- bloques de tiempo (timebox) ---------- */
// S.des: minutos libres entre un bloque y otro. e.tr: [[día, minutos planeados, minutos con reloj]], uno por cada vez que se completó; e.fb: foco ya contado en las veces anteriores
const desca = () => S.des ?? 5;
const sinHora = () => tareas(e => activa(e) && e.due && (e.due < hoy() || (e.due === hoy() && !e.time))).sort((x, y) => rango(y) - rango(x) || ORD(x, y));
// Busca un espacio para cada tarea, en orden. Devuelve {id: minuto en que empieza}; la que no cabe no aparece
function encaja(l, min, des) {
  const T = hoy(), [a, z] = jor(), pa = des % 15 ? 5 : 15, t0 = Math.ceil((ahoraM() + 1) / pa) * pa, fin = t0 < z ? z : 1320, hab = new Date().getDay() % 6 > 0, r = {};
  const oc = all(e => activa(e) && e.due === T && e.time).map(e => [aMin(e.time), aMin(e.time) + dur(e)]);
  for (const e of l) {
    // Entre semana, lo personal que toma más de un cuarto de hora va después de la jornada
    const d = min(e), tarde = hab && ar(e) === 'p' && S.mode !== 'p' && d > 15 && t0 < z, hasta = tarde ? 1320 : fin;
    for (let s = Math.ceil(Math.max(tarde ? z : a, t0) / pa) * pa; s + d <= hasta; s += pa) if (oc.every(([x, y]) => s + d + des <= x || s >= y + des)) { oc.push([s, s + d]); r[e.id] = s; break; }
  }
  return r;
}
// Cuánto más tarda la persona de lo que planea: 1,3 es un 30 % más. Necesita al menos cinco tareas medidas en dos meses
function tarda() { const d = add(hoy(), -60); let p = 0, r = 0, n = 0; for (const e of all(e => e.tr)) for (const [x, a, b] of e.tr) if (x >= d) { p += a; r += b; n++; } return n > 4 ? r / p : 0; }
const medidas = () => all(e => e.tr && vis(e) && (e.rep || e.st === 'done')).flatMap(e => e.tr.filter(x => x[0] === hoy()).map(x => [e, x[1], x[2]]));
const compara = (a, b) => `Planeaste ${dura(a)} y tomó ${dura(b)}`;
const resMed = () => { const l = medidas(); if (!l.length) return ''; const s = i => l.reduce((n, x) => n + x[i], 0); return `<div class="tbr"><p><b>${compara(s(1), s(2))}</b>${l.length > 1 ? `, en ${l.length} tareas con reloj` : ''}.</p>${l.length > 1 ? `<ul>${l.slice(0, 6).map(([e, a, b]) => `<li><span>${esc(e.title)}</span><span class="${b > a * 1.1 ? 'mas' : 'soft'}">${dura(a)}, tomó ${dura(b)}</span></li>`).join('')}</ul>` : ''}</div>`; };
// Lo que se guarda al completar una tarea con duración y tiempo de reloj
function mide(e) { const real = (e.foc || 0) - (e.fb || 0); if (!e.min || real < 1) return e.rep ? { fb: e.foc || 0 } : e.tr ? { tr: null } : {}; const x = [hoy(), e.min, real]; return e.rep ? { tr: [...(e.tr || []), x].slice(-30), fb: e.foc } : { tr: [x] }; }
// Suma lo que lleve el reloj de una tarea antes de completarla desde cualquier pantalla
function cortaReloj(id) { if (S.foco?.id === id) sumaFoco(); const p = S.po; if (p?.id === id) { if (p.f === 'w') { poSuma(poMs() - (p.cr || 0)); p.cr = poMs(); } p.id = ''; guS(); } }

function acomodar() {
  const l = sinHora(); if (!l.length) return toast('No hay tareas de hoy sin hora');
  const k = tarda(), T = hoy(), DU = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180];
  caja(`<h2>Acomodar mi día</h2><p class="soft">Elige qué entra hoy y cuánto tiempo le das a cada tarea.</p>${k >= 1.15 ? `<p class="tbk">Sueles tardar un ${Math.round((k - 1) * 20) * 5} % más de lo que planeas. Date un poco más de tiempo.</p>` : ''}<div class="tbl">${l.map(e => `<div class="tb"><label><input type="checkbox" data-tb="${e.id}" checked><span><b>${esc(e.title)}</b><small data-tbh="${e.id}"></small></span></label><select data-tbm="${e.id}" aria-label="Duración de ${esc(e.title)}">${[...new Set([...DU, dur(e)])].sort((a, b) => a - b).map(m => `<option value="${m}"${m === dur(e) ? ' selected' : ''}>${dura(m)}</option>`).join('')}</select></div>`).join('')}</div><span class="lbl">Descanso entre tareas</span><div class="chips">${[0, 5, 10, 15].map(m => `<button class="chip" data-a="tbd" data-v="${m}" aria-pressed="${m === desca()}">${m ? m + ' min' : 'Sin descanso'}</button>`).join('')}</div><p id="tbt" role="status"></p><div class="row"><button class="pri" data-a="bop" data-i="0">Poner las horas</button><button class="soft" data-a="bx">Cancelar</button></div>`, {
    des: desca(), no: new Set(), min: {}, van: {},
    pon() {
      const f = boxFn, si = l.filter(e => !f.no.has(e.id)), du = e => f.min[e.id] || dur(e); f.van = encaja(si, du, f.des); const d = si.filter(e => e.id in f.van), n = si.length - d.length;
      for (const e of l) { const x = $('box').querySelector(`[data-tbh="${CSS.escape(e.id)}"]`), h = f.van[e.id]; x.textContent = f.no.has(e.id) ? 'Se queda sin hora' : h == null ? 'No cabe hoy' : `${hora(aHora(h))} a ${hora(aHora(h + du(e)))}`; x.className = h == null && !f.no.has(e.id) ? 'mal' : ''; }
      $('tbt').textContent = d.length ? `${dura(d.reduce((a, e) => a + du(e), 0))} de trabajo. Terminas a ${aLas(aHora(Math.max(...d.map(e => f.van[e.id] + du(e)))))}${n ? ` ${n === 1 ? 'Una no cabe' : n + ' no caben'}: acórtala${n > 1 ? 's' : ''} o déjala${n > 1 ? 's' : ''} para otro día.` : ''}` : si.length ? 'Hoy no queda espacio. Acorta una tarea o pásala a otro día.' : 'Elige al menos una tarea.'; $('box').querySelector('.pri').disabled = !d.length;
    },
    op() {
      boxFn.pon(); const { van, min, des } = boxFn, l = Object.entries(van).filter(([id]) => { const e = M.get(id); return e && !e.del && activa(e); }); if (!l.length) return; cerrar(); S.des = des; guS();
      paso(l.length === 1 ? 'Una tarea quedó con hora' : l.length + ' tareas quedaron con hora', () => l.forEach(([id, h]) => { const e = M.get(id); P(id, { due: T, time: aHora(h), min: min[id] || dur(e), st: e.st === 'in' ? 'next' : e.st }); }));
      if (R[0] !== 'horas') go('horas-' + T);
    }
  }); boxFn.pon();
}
document.addEventListener('change', e => { const { tb, tbm } = e.target.dataset, f = boxFn; if (!f?.pon || !(tb || tbm)) return; if (tb) e.target.checked ? f.no.delete(tb) : f.no.add(tb); else f.min[tbm] = +e.target.value; f.pon(); });
const tbA = { eprio: eligePrio, tbd(b) { boxFn.des = +b.dataset.v; b.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b)); boxFn.pon(); } };
