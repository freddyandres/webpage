'use strict';
/* ---------- cuenta en este dispositivo ---------- */
// S.yo: {n: nombre, s: sal, h: contraseña, r: código de recuperación, t: sesión, f: intentos fallidos, hasta}. Ni la contraseña ni el código se guardan, solo su huella.
// Impide abrir la app aquí; no cifra lo guardado. No se sincroniza ni sale en la copia.
const VUE = 6e5, b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function llaveYo(x, sal) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(x.normalize('NFC')), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deb64(sal), iterations: VUE }, k, 256)); }
// Sin letras ni números que se confundan
const LET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789', codYo = () => [...crypto.getRandomValues(new Uint32Array(16))].map((x, i) => (i && i % 4 === 0 ? '-' : '') + LET[x % LET.length]).join(''), limpiaCod = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const sesYo = (t, deja) => { try { localStorage.removeItem('todo-yo'); sessionStorage.removeItem('todo-yo'); if (t) (deja ? localStorage : sessionStorage).setItem('todo-yo', t); } catch {} };
const entroYo = y => { try { return [localStorage, sessionStorage].some(s => s.getItem('todo-yo') === y.t); } catch { return false; } };
const dejaYo = () => { try { return !!localStorage.getItem('todo-yo'); } catch { return false; } };
async function claveNueva(x) { const s = b64(crypto.getRandomValues(new Uint8Array(16))), c = codYo(), [h, r] = await Promise.all([llaveYo(x, s), llaveYo(limpiaCod(c), s)]); return [{ s, h, r, t: uid() + uid(), f: 0, hasta: 0 }, c]; }
const campoC = (id, t, ac, x = '') => `<label><span class="lbl">${t}</span><span class="clv"><input type="password" id="${id}" autocomplete="${ac}" autocapitalize="off" spellcheck="false" maxlength="200" ${x}><button type="button" class="soft" data-a="yojo" data-v="${id}" aria-label="Mostrar la contraseña">Mostrar</button></span></label>`;
const errYo = x => { const n = [...document.querySelectorAll('.yo-e')].at(-1); if (n) n.textContent = x; }, pocoC = x => x.length < 8 ? 'Usa al menos 8 caracteres.' : '';
// Evita enviar dos veces mientras se calcula la huella
async function ocupa(f, fn) { const b = f.querySelector('.pri'); if (b.disabled) return; b.disabled = true; errYo(''); try { await fn(); } catch (e) { console.error(e); errYo('No se pudo completar. Inténtalo otra vez.'); } finally { b.disabled = false; } }

// Pantalla de entrada: corre antes de leer los datos y solo termina al entrar
const leeYo = d => new Promise((ok, no) => { const r = d.transaction('x').objectStore('x').get('ajustes'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const escribeYo = (d, c) => new Promise((ok, no) => { const t = d.transaction('x', 'readwrite'), s = t.objectStore('x'); s.get('ajustes').onsuccess = e => { const a = e.target.result; s.put({ ...a, yo: { ...a.yo, ...c } }); }; t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
let enYo = null;
async function entradaYo(d) {
  const a = await leeYo(d); if (!a?.yo || entroYo(a.yo)) return; document.body.classList.add('ent');
  await new Promise(ok => {
    enYo = { d, olv: 0, ok }; pintaYo(a.yo.n);
  });
  enYo = null; document.body.classList.remove('ent'); V.innerHTML = '';
}
function pintaYo(n) {
  const o = enYo.olv; V.innerHTML = `<form class="ent-f" data-ya="${o ? 'olv' : 'in'}"><img src="/icon.svg" alt="" width="52" height="52"><h1>${o ? 'Recuperar el acceso' : `Hola, ${esc(n)}`}</h1><input type="text" autocomplete="username" value="${esc(n)}" hidden>${o ? `<label><span class="lbl">Código de recuperación</span><input id="yo-r" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label>${campoC('yo-c', 'Contraseña nueva', 'new-password')}` : `${campoC('yo-c', 'Contraseña', 'current-password')}<label class="row ckl"><input type="checkbox" id="yo-d" checked> Mantener la sesión abierta en este dispositivo</label>`}<p class="mal yo-e" role="alert"></p><button class="pri">${o ? 'Cambiar la contraseña y entrar' : 'Entrar'}</button><button type="button" class="soft" data-a="yolv">${o ? 'Volver' : 'Olvidé mi contraseña'}</button>${o ? '<button type="button" class="soft" data-a="yborra">No tengo el código</button>' : ''}</form>`;
  $(o ? 'yo-r' : 'yo-c').focus(); document.title = 'Entrar · Todo';
}
async function pruebaYo(d, x, k) {
  const y = (await leeYo(d)).yo, q = (y.hasta || 0) - Date.now(); if (q > 0) { errYo(`Demasiados intentos. Espera ${Math.ceil(q / 1e3)} segundos.`); return null; }
  if (await llaveYo(x, y.s) === y[k]) { if (y.f) await escribeYo(d, { f: 0, hasta: 0 }); return y; }
  const f = (y.f || 0) + 1, e = f >= 5 ? Math.min(300, 30 * 2 ** (f - 5)) : 0; await escribeYo(d, { f, hasta: e ? Date.now() + e * 1e3 : 0 });
  errYo((k === 'h' ? 'La contraseña no es correcta.' : 'El código no es correcto.') + (e ? ` Espera ${e} segundos para volver a intentar.` : '')); return null;
}
const muestraCod = (c, t, fin) => caja(`<h2>${t}</h2><p>Si olvidas la contraseña, este código es la única forma de volver a entrar sin borrar tus datos. No se vuelve a mostrar.</p><p class="cod" translate="no">${c}</p><p class="soft">Guárdalo fuera de este dispositivo.</p><div class="row"><button class="pri" data-a="bop" data-i="0">Ya lo guardé</button><button class="sec" data-a="bop" data-i="1">Copiar</button></div>`, { op: async i => { if (i) { try { await navigator.clipboard.writeText(c); toast('Código copiado'); } catch { toast('No se pudo copiar. Escríbelo a mano.'); } return; } cerrar(); fin?.(); } });

/* ---------- crear, cambiar y quitar ---------- */
const ponYo = y => { S.yo = y; if (!y) delete S.yo; guS(); luego(); };
const fYo = (k, t, h, b) => caja(`<form data-ya="${k}"><h2>${t}</h2>${h}<p class="mal yo-e" role="alert"></p><div class="row"><button class="pri">${b}</button><button type="button" class="soft" data-a="bx">Cancelar</button></div></form>`);
const pYo = () => S.yo ? `<div class="card"><p><b>${esc(S.yo.n)}</b><br><span class="soft">Cuenta en este dispositivo</span></p><div class="row"><button class="sec" data-a="ysal">Cerrar sesión</button><button class="soft" data-a="yclave">Cambiar contraseña</button><button class="soft" data-a="yquita">Quitar cuenta</button></div></div>` : `<div class="card"><p><b>Protege tu Todo con una contraseña</b></p><p>Crea una cuenta en este dispositivo. Lo que ya tienes se queda igual.</p><button class="pri" data-a="ycrea">Crear mi cuenta</button></div>`;
const yoA = {
  yojo: b => { const i = $(b.dataset.v), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Ocultar' : 'Mostrar'; b.setAttribute('aria-label', (v ? 'Ocultar' : 'Mostrar') + ' la contraseña'); i.focus(); },
  ycrea: () => fYo('crea', 'Crear mi cuenta', `<label><span class="lbl">Tu nombre</span><input id="yo-n" autofocus autocomplete="username" maxlength="60"></label>${campoC('yo-c', 'Contraseña, de 8 caracteres o más', 'new-password')}<p class="soft sm">Impide que otra persona abra tu Todo en este dispositivo. No cifra los datos ni los lleva a otros dispositivos; eso llegará con Google.</p>`, 'Crear cuenta'),
  yclave: () => fYo('cambia', 'Cambiar contraseña', `${campoC('yo-a', 'Contraseña actual', 'current-password', 'autofocus')}${campoC('yo-c', 'Contraseña nueva, de 8 caracteres o más', 'new-password')}`, 'Cambiar'),
  yquita: () => fYo('quita', 'Quitar la cuenta', `<p>La app volverá a abrirse sin contraseña. Tus datos no se borran.</p>${campoC('yo-a', 'Contraseña actual', 'current-password', 'autofocus')}`, 'Quitar la cuenta'),
  ysal: () => { eds.forEach(e => e.flush()); sesYo(); setTimeout(() => { bc?.postMessage('!'); location.reload(); }, 400); },
  yolv: async () => { enYo.olv ^= 1; pintaYo((await leeYo(enYo.d)).yo.n); },
  yborra: () => caja(`<form data-ya="borra"><h2>Empezar de cero</h2><p>Sin la contraseña ni el código no se puede entrar. Solo queda borrar todo lo que Todo guarda en este dispositivo: tareas, notas, imágenes y ajustes. No se puede deshacer.</p><p class="soft">Si tienes una copia exportada, podrás importarla después.</p><label><span class="lbl">Escribe BORRAR para confirmar</span><input id="yo-b" autocomplete="off" autocapitalize="characters"></label><p class="mal yo-e" role="alert"></p><div class="row"><button type="button" class="pri" data-a="bx">Cancelar</button><button class="soft mal">Borrar todo</button></div></form>`)
};
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.ya; if (!k) return; e.preventDefault(); e.stopImmediatePropagation(); const v = i => $(i)?.value || '';
  if (k === 'borra') { if (v('yo-b').trim().toUpperCase() !== 'BORRAR') return errYo('Escribe BORRAR, completo.'); enYo.d.close(); sesYo(); return Promise.all(['todo', 'todo-img', 'todo-ver'].map(n => new Promise(ok => { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = ok; r.onblocked = () => errYo('Cierra las otras pestañas de Todo para terminar.'); }))).then(() => location.replace('/')); }
  ocupa(f, async () => {
    if (k === 'in') { const d = $('yo-d').checked, y = await pruebaYo(enYo.d, v('yo-c'), 'h'); if (!y) return $('yo-c').select(); sesYo(y.t, d); return enYo.ok(); }
    if (k === 'olv') { const m = pocoC(v('yo-c')); if (m) return errYo(m); const y = await pruebaYo(enYo.d, limpiaCod(v('yo-r')), 'r'); if (!y) return; const [c, cod] = await claveNueva(v('yo-c')); await escribeYo(enYo.d, c); sesYo(c.t, 1); const ok = enYo.ok; return muestraCod(cod, 'Tu código nuevo', ok); }
    if (k === 'crea') { const n = v('yo-n').trim(), m = pocoC(v('yo-c')); if (!n) return errYo('Escribe tu nombre.'); if (m) return errYo(m); const [c, cod] = await claveNueva(v('yo-c')); sesYo(c.t, 1); ponYo({ n, ...c }); return muestraCod(cod, 'Guarda tu código de recuperación'); }
    const nu = v('yo-c'), m = k === 'cambia' && pocoC(nu); if (m) return errYo(m); await new Promise(r => setTimeout(r, 0)); if (!await pruebaYo(db, v('yo-a'), 'h')) { const y = (await leeYo(db)).yo; S.yo = y; return; }
    if (k === 'quita') { sesYo(); ponYo(); cerrar(); return toast('Cuenta quitada. Tus datos siguen aquí'); }
    const deja = dejaYo(), [c, cod] = await claveNueva(nu); sesYo(c.t, deja); ponYo({ n: S.yo.n, ...c }); muestraCod(cod, 'Contraseña cambiada. Este es tu código nuevo');
  });
}, true);
