'use strict';
// Google vuelve aquí con la ficha en la dirección. Se borra de la barra antes de usarla.
const q = new URLSearchParams(location.hash.slice(1)), dato = i => document.getElementById(i);
history.replaceState(null, '', '/entrar.html');
const no = m => { dato('t').textContent = 'No se pudo entrar'; dato('m').textContent = m; };
const MSG = { 'no-autorizado': 'Ese correo no está autorizado en esta app. Prueba con otra cuenta de Google.', vencido: 'Pasó mucho tiempo o abriste el ingreso en otro navegador. Vuelve e inténtalo otra vez.', 'no-valido': 'Google no confirmó la cuenta. Vuelve e inténtalo otra vez.' };
if (q.get('error')) no(q.get('error') === 'access_denied' ? 'Cancelaste el ingreso.' : 'Google devolvió un error: ' + q.get('error'));
else if (!q.get('id_token')) location.replace('/#datos');
else fetch('/datos/entrar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id_token: q.get('id_token'), state: q.get('state') }) })
  .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) return no(MSG[j.error] || 'El servidor no respondió. Inténtalo otra vez.'); try { localStorage.setItem('todo-entro', '1'); } catch {} location.replace('/#datos'); })
  .catch(() => no('Revisa la conexión e inténtalo otra vez.'));
