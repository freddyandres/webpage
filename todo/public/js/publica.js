'use strict';
const v = document.getElementById('view'), el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };
fetch('/datos/nota/' + encodeURIComponent(location.pathname.split('/').pop())).then(async r => {
  if (r.status === 404) return v.replaceChildren(el('h1', 'Este enlace ya no funciona'), el('p', 'Quien compartió la nota quitó el enlace o la borró.', 'soft')); if (!r.ok) throw 0;
  const n = await r.json(), d = n.dia && new Date(n.dia + 'T12:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), t = n.titulo || (d && d[0].toUpperCase() + d.slice(1)) || 'Nota';
  document.title = t; const c = el('div', '', 'ed'); c.style.cursor = 'auto';
  for (const b of n.bloques) { const f = el('div', '', 'bl' + (b.on ? ' done' : '')); f.dataset.t = b.t === 'todo' ? 'chk' : b.t; if (f.dataset.t === 'chk') { const k = el('span', '', 'ck'); k.setAttribute('role', 'img'); k.setAttribute('aria-label', b.on ? 'Hecha' : 'Pendiente'); k.setAttribute('aria-checked', b.on); f.append(k); } if (b.t !== 'hr') { const x = el('div', b.x || '\u00a0', 'c'); if (b.x && b.t !== 'todo') x.innerHTML = rica(b.x); f.append(x); } c.append(f); }
  v.replaceChildren(el('h1', t), c, el('p', 'Compartida desde Todo. Solo lectura.', 'soft sm'));
}).catch(() => v.replaceChildren(el('h1', 'No se pudo abrir la nota'), el('p', 'Revisa la conexión y recarga la página.', 'soft')));
