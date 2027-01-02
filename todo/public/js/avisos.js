'use strict';
/* ---------- avisos ---------- */
// S.avi: minutos antes de la hora de una tarea ('' es ninguno). S.avm y S.avc: a qué hora avisar del plan del día y del cierre ('' es nunca)
// Salen mientras la app está abierta; con la app cerrada avisa el calendario del teléfono (ver «Llevar a mi calendario»)
const avisadas = new Set(), puedeA = () => 'Notification' in window ? Notification.permission : 'no', esIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), instalada = () => matchMedia('(display-mode:standalone)').matches || !!navigator.standalone;
async function avisa(t, b, ir = '', tag = 'todo') {
  if (puedeA() !== 'granted') return false; const o = { body: b, icon: '/icon.png', tag, data: ir };
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.showNotification(t, o); else new Notification(t, o).onclick = () => { focus(); if (ir) go(ir); }; return true; } catch { return false; }
}
const contar = (n, una, varias) => n === 1 ? una : `${n} ${varias}`;
// Lo que toca avisar hoy: [clave, minuto del aviso, título, texto, a dónde lleva, qué tarea]
function avisosHoy() {
  const T = hoy(), m = ahoraM(), r = [];
  if (S.avi != null && S.avi !== '') for (const e of all(e => activa(e) && e.due === T && e.time)) { const h = aMin(e.time); r.push([e.id + T + e.time, h - +S.avi, +S.avi && m < h ? `En ${dura(h - m)}` : 'Es la hora', e.title, 'dia-' + T, e.id]); }
  if (S.avm) { const l = tareas(e => activa(e) && e.due && e.due <= T), x = prios()[0] || l[0]; r.push(['avm' + T, aMin(S.avm), 'Tu día', l.length ? `${cap(contar(l.length, 'una tarea', 'tareas'))} para hoy. Empieza con «${x.title}».` : 'No tienes tareas para hoy. Elige tus prioridades.', 'dia-' + T]); }
  if (S.avc && S.cie !== T) { const n = tareas(e => activa(e) && e.due && e.due <= T).length, h = habs().filter(h => !h.log?.[T]).length, q = [n && contar(n, 'una tarea', 'tareas'), h && contar(h, 'un hábito', 'hábitos')].filter(Boolean).join(' y '); r.push(['avc' + T, aMin(S.avc), 'Cierra el día', q ? `Te ${n + h === 1 ? 'queda' : 'quedan'} ${q}.` : 'Todo hecho. Elige con qué empiezas mañana.', 'dia-' + T]); }
  return r;
}
function revisaAvisos() {
  const m = ahoraM(); for (const [k, f, t, b, ir, id] of avisosHoy()) if (m >= f && m - f < 3 && !avisadas.has(k)) { avisadas.add(k); toast(`${t}: ${b}`, () => id ? hoja(id) : k.startsWith('avc') ? cerrarDia() : go(ir), id ? 'Abrir' : 'Ver'); suena(); avisa(t, b, ir, k); }
}
async function activaAvisos() {
  if (puedeA() === 'default') { try { await Notification.requestPermission(); } catch {} }
  if (puedeA() === 'granted') { if (S.avi == null || S.avi === '') S.avi = '10'; S.avm ??= S.ini || '08:00'; S.avc ??= S.fin || '18:00'; guS(); toast('Notificaciones activadas'); if (R[0] === 'datos') ir(); } luego();
}
function pAvisos() {
  const p = puedeA(), t = p === 'granted' ? '<p><b>Notificaciones activadas</b> en este dispositivo.</p><button class="sec" data-a="avprueba">Enviar una de prueba</button>' : p === 'denied' ? '<p><b>Están bloqueadas.</b> Permítelas en los ajustes del teléfono o del navegador, en Notificaciones, y vuelve a abrir Todo.</p>'
    : p === 'no' ? (esIOS() && !instalada() ? '<p><b>En iPhone hay que instalar la app primero.</b> En Safari toca Compartir y luego «Agregar a inicio». Abre Todo desde ese ícono y vuelve aquí.</p>' : '<p>Este navegador no permite notificaciones. Los avisos salen dentro de la app.</p>') : '<p>Te avisa la hora de cada tarea, el plan del día y el cierre.</p><button class="pri" data-a="avactiva">Activar notificaciones</button>';
  return `<div class="card">${t}</div>`;
}
const avHora = (id, t, v, d) => `<label class="row ckl"><input type="checkbox" data-avh="${id}" data-d="${d}"${v ? ' checked' : ''}> ${t}</label>${v ? `<input type="time" data-avt="${id}" value="${v}" aria-label="Hora: ${t}">` : ''}`;
document.addEventListener('change', e => { const t = e.target, { avh, avt } = t.dataset; if (avh) { S[avh] = t.checked ? t.dataset.d : ''; guS(); luego(); } if (avt && t.value) { S[avt] = t.value; guS(); } });
const avA = { avactiva: activaAvisos, avprueba: async () => { if (!await avisa('Todo', 'Así te llegarán los avisos.')) toast('No se pudo mostrar. Revisa los ajustes de notificaciones del teléfono.'); } };
navigator.serviceWorker?.addEventListener('message', e => { const r = e.data?.ir; if (db && typeof r === 'string' && /^dia-\d{4}-\d\d-\d\d$/.test(r)) go(r); });
