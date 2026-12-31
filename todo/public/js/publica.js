'use strict';
const v = document.getElementById('view'), el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };
fetch('/datos/nota/' + encodeURIComponent(location.pathname.split('/').pop())).then(async r => {
  if (r.status === 404) return v.replaceChildren(el('h1', 'Este enlace ya no funciona'), el('p', 'Quien compartió la nota quitó el enlace o la borró.', 'soft')); if (!r.ok) throw 0;
  const n = await r.json(), d = n.dia && new Date(n.dia + 'T12:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), t = n.titulo || (d && d[0].toUpperCase() + d.slice(1)) || 'Nota';
  document.title = t; const c = el('div', '', 'ed ver'); c.innerHTML = n.bloques.map(b => soloB(b)).join('');
  v.replaceChildren(el('h1', t), c, el('p', 'Compartida desde Todo. Solo lectura.', 'soft sm'));
}).catch(() => v.replaceChildren(el('h1', 'No se pudo abrir la nota'), el('p', 'Revisa la conexión y recarga la página.', 'soft')));
