'use strict';
/* ---------- pomodoro ---------- */
// S.po: el que está en marcha {f: 'w' trabajo, 'b' descanso, 'e' espera; de: desde cuándo corre; ac: ms ya corridos; pau; n: hechos en esta tanda; lar: descanso largo; id: tarea; cr: ms ya sumados a otra tarea}
// S.poc: [trabajo, descanso, descanso largo] en minutos y cada cuántos toca el largo. S.pod: [día, cuántos]
const poC = () => S.poc || [25, 5, 15, 4], poMs = () => S.po.ac + (S.po.pau ? 0 : Date.now() - S.po.de), poDur = () => { const c = poC(); return 6e4 * (S.po.f === 'w' ? c[0] : S.po.lar ? c[2] : c[1]); };
const poHoy = () => S.pod?.[0] === hoy() ? S.pod[1] : 0; let poT;
function poSuma(ms) { const n = Math.round(ms / 6e4); if (!n) return; S.fd = [hoy(), focHoy() + n]; const e = M.get(S.po.id); if (e && !e.del) P(e.id, { foc: (e.foc || 0) + n }, 1); }
function poEmpieza(id) {
  if (S.foco) sumaFoco(); try { chispa ||= new (window.AudioContext || window.webkitAudioContext)(); chispa.resume?.(); } catch {}
  const e = M.get(id); if (e?.st === 'in') P(id, { st: 'next' }); S.po = { f: 'w', de: Date.now(), ac: 0, pau: 0, n: S.po?.n || 0, id: id || '' }; guS(); despierta(); poTic(); luego();
}
// Al terminar el trabajo empieza solo el descanso; al terminar el descanso espera a que toques «Empezar»
function poAvanza() {
  let cambio = ''; while (S.po && S.po.f !== 'e' && !S.po.pau && poMs() >= poDur()) {
    const p = S.po, d = poDur(), fin = p.de + d - p.ac;
    if (p.f === 'w') { poSuma(d - (p.cr || 0)); S.pod = [hoy(), poHoy() + 1]; const n = p.n + 1; S.po = { ...p, f: 'b', de: fin, ac: 0, cr: 0, n, lar: n % poC()[3] === 0 }; cambio = ['Pomodoro terminado', `Descansa ${dura(poDur() / 6e4)}`]; }
    else { S.po = { ...p, f: 'e', de: 0, ac: 0 }; cambio = ['Terminó el descanso', 'Cuando quieras, empieza el siguiente']; }
  }
  if (cambio) { guS(); suena(); avisa(...cambio); if (R[0] !== 'pomodoro') toast(cambio.join('. '), () => go('pomodoro'), 'Ver'); luego(); }
}
const poFase = p => p.pau ? 'En pausa' : p.f === 'w' ? 'Concentración' : p.f === 'e' ? 'Listo para el siguiente' : p.lar ? 'Descanso largo' : 'Descanso';
function poTic() {
  poAvanza(); const p = S.po, b = $('pop'); if (!p) { clearInterval(poT); poT = 0; b.hidden = true; return; } poT ||= setInterval(poTic, 1000);
  const t = reloj(p.f === 'e' ? poC()[0] * 6e4 : Math.max(0, poDur() - poMs()) + 999), aqui = R[0] === 'pomodoro'; if ($('pon')) $('pon').textContent = t;
  b.hidden = aqui || p.f === 'e'; if (!b.hidden) { const h = `<b>${t}</b><span>${poFase(p)}${M.get(p.id) ? ': ' + esc(M.get(p.id).title) : ''}</span>`; if (b._h !== h) b.innerHTML = b._h = h; }
}
function poFin() { if (S.po?.f === 'w') poSuma(poMs() - (S.po.cr || 0)); delete S.po; guS(); try { luz?.release(); } catch {} luz = null; poTic(); luego(); }
const Wpom = { pomodoro() {
  partes.x = () => {
    const p = S.po, c = poC(), e = p && M.get(p.id), viva = e && !e.del && abierta(e), n = p ? p.n % c[3] || (p.f !== 'w' && p.n ? c[3] : 0) : 0, ini = !p || p.f === 'e', b = (a, t, k = 'li') => `<button class="${k}" data-a="${a}">${t}</button>`;
    return `<section class="mo pom" data-h="${p && p.f === 'b' ? 'ma' : franja()}" aria-label="Pomodoro"><p class="mo-t"><b>${p ? poFase(p) : 'Listo para empezar'}</b></p><p class="fo-n" id="pon" role="timer">${reloj(ini ? c[0] * 6e4 : Math.max(0, poDur() - poMs()) + 999)}</p>${!ini ? `<h2>${viva ? esc(e.title) : p.f === 'w' ? 'Una sola cosa a la vez' : 'Levántate y descansa la vista'}</h2>` : ''}<p class="pop-p" role="img" aria-label="${n} de ${c[3]} antes del descanso largo">${Array.from({ length: c[3] }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</p><div class="row">${ini ? b('poi', 'Empezar', 'sol') : p.f === 'w' ? b('pop', p.pau ? 'Seguir' : 'Pausar', 'sol') + (viva ? b('pok', 'Completar tarea') : '') : b('poi', 'Saltar descanso', 'sol')}${p ? b('pox', 'Terminar', 'lt') : ''}</div></section>`;
  };
  partes.y = () => {
    const p = S.po, c = poC(), e = p && M.get(p.id), viva = e && !e.del && abierta(e), T = hoy(), l = tareas(x => activa(x) && (x.due ? x.due <= T : x.st === 'next')).sort((x, y) => (y.frog === T) - (x.frog === T) || ORD(x, y)).slice(0, 40), sel = viva ? e.id : p ? '' : l[0]?.id || '', ta = viva && !l.includes(e) ? [e, ...l] : l;
    return `<label><span class="lbl">¿En qué vas a trabajar?</span><select id="po-t"><option value="">Sin tarea</option>${ta.map(x => `<option value="${x.id}"${x.id === sel ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
<p class="soft" style="margin-top:12px">${!poHoy() ? 'Hoy aún no completas ninguno' : 'Hoy: ' + (poHoy() === 1 ? 'un pomodoro' : poHoy() + ' pomodoros')}${focHoy() ? `, ${dura(focHoy())} de concentración` : ''}.</p>
<details class="pod"${poAb ? ' open' : ''}><summary>Cambiar los tiempos</summary><div class="g2">${[['Trabajo, minutos', 1, 180], ['Descanso, minutos', 1, 60], ['Descanso largo, minutos', 1, 120], ['Pomodoros antes del largo', 2, 12]].map(([t, a, z], i) => `<label><span class="lbl">${t}</span><input type="number" inputmode="numeric" min="${a}" max="${z}" data-poc="${i}" value="${c[i]}"></label>`).join('')}</div></details>`;
  };
  return volver() + cab('Pomodoro', '', '<p class="soft">Trabaja en una sola cosa, descansa un poco y repite.</p>') + '<div data-p="x"></div><div data-p="y"></div>';
} }; let poAb = 0;
document.addEventListener('toggle', e => { if (e.target.matches?.('.pod')) poAb = e.target.open; }, true);
document.addEventListener('change', e => {
  const t = e.target; if (t.id === 'po-t' && S.po) { if (S.po.f === 'w') { poSuma(poMs() - (S.po.cr || 0)); S.po.cr = poMs(); } S.po.id = t.value; guS(); luego(); }
  if (t.dataset.poc) { const c = [...poC()], i = +t.dataset.poc; c[i] = Math.min(+t.max, Math.max(+t.min, Math.round(+t.value) || c[i])); S.poc = c; guS(); luego(); }
});
// Una tarea completada deja el pomodoro andando, listo para la siguiente
const pomA = { poi: () => poEmpieza($('po-t')?.value || ''), pop() { const p = S.po; if (!p) return; if (p.pau) { p.de = Date.now(); p.pau = 0; despierta(); } else { p.ac = poMs(); p.pau = 1; } guS(); poTic(); luego(); }, pok() { const p = S.po, id = p?.id; if (!id) return; poSuma(poMs() - (p.cr || 0)); p.cr = poMs(); p.id = ''; guS(); completar(id); luego(); }, pox: poFin, pov: () => go('pomodoro'), pot(b) { if ($('sheet').open) $('sheet').close(); poEmpieza(b.dataset.id); go('pomodoro'); }, impo: eligeImp };
