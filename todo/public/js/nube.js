'use strict';
/* ---------- unir dos versiones sin perder texto ---------- */
// b: última versión común; l: la de este dispositivo; r: la de la nube
function unir(b, l, r) {
  b ||= {}; const o = { ...r }, yo = (l.up || 0) >= (r.up || 0);
  for (const k of new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)])) {
    const x = canon(l[k]), y = canon(r[k]), z = canon(b[k]); if (k === 'up' || x === y || x === z) continue;
    let v = l[k];
    if (y !== z) v = k === 'blocks' ? unirBl(b.blocks || [], l.blocks || [], r.blocks || []) : k === 'tags' || k === 'imgs' ? unirSet(b[k] || [], l[k] || [], r[k] || []) : k === 'log' || k === 'imd' ? unirLog(b[k] || {}, l[k] || {}, r[k] || {}) : yo ? l[k] : r[k];
    if (v === undefined) delete o[k]; else o[k] = v;
  }
  // Si uno borró y el otro editó después, gana la edición
  if (o.del && !b.del && !(l.del && r.del)) { const [q, e] = l.del ? [l, r] : [r, l]; if (e.up > q.up && firma(e) !== firma(b)) o.del = 0; }
  o.up = Math.max(l.up || 0, r.up || 0); return o;
}
const unirSet = (b, l, r) => [...r.filter(x => l.includes(x) || !b.includes(x)), ...l.filter(x => !r.includes(x) && !b.includes(x))];
function unirLog(b, l, r) { const o = {}; for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) { const v = canon(l[k]) === canon(b[k]) ? r[k] : l[k]; if (v) o[k] = v; } return o; }
function unirBl(B, L, R) {
  const m = l => new Map(l.map(x => [x.i, x])), mb = m(B), ml = m(L), mr = m(R), out = [], ig = (a, b) => canon(a) === canon(b), vac = x => !x.ref && x.t !== 'hr' && !(x.x || '').trim();
  for (const r of R) {
    const l = ml.get(r.i), b = mb.get(r.i);
    if (!l) { if (!b || !ig(b, r)) out.push(r); } else if (ig(l, r) || (b && ig(l, b))) out.push(r); else if (b && ig(r, b)) out.push(l);
    else { const x = l.x || '', y = r.x || ''; if (l.ref || x.startsWith(y)) out.push({ ...r, ...l }); else if (y.startsWith(x)) out.push({ ...l, ...r }); else { const { ref, ...c } = r; out.push({ ...r, ...l }, { ...c, i: uid() }); } }
  }
  const pos = i => out.findIndex(x => x.i === i);
  L.forEach((l, n) => { const b = mb.get(l.i); if (mr.has(l.i) || (b ? ig(b, l) : vac(l))) return; let k = n - 1; while (k >= 0 && pos(L[k].i) < 0) k--; out.splice(k < 0 ? 0 : pos(L[k].i) + 1, 0, l); });
  const s = mb.size ? out : out.filter(x => !vac(x)); return s.length ? s : out.slice(0, 1);
}

/* ---------- sincronizar ---------- */
const N = { oc: 0, listo: null, err: '' }; let vuelta_, tp, toc = new Set();
const sucias = () => [...M.values()].filter(o => o.k !== 's' && (Y.get(o.id)?.d ?? 1) === 1);
const guardaC = c => { C = { ...C, ...c, id: '#' }; db.transaction('y', 'readwrite').objectStore('y').put(C); luego(); };
async function api(p, b) {
  const t = b && JSON.stringify(b);
  const r = await fetch('/datos/' + p, { method: b ? 'POST' : 'GET', headers: b ? { 'content-type': 'application/json' } : {}, body: t, cache: 'no-store', keepalive: !!t && document.hidden && t.length < 6e4, signal: AbortSignal.timeout(25e3) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || r.status), { st: r.status, cod: j.error }); return j;
}
const prog = () => { if (C.u) { clearTimeout(tp); tp = setTimeout(nube, 1500); } };
function nube() {
  if (!C.u || C.exp) return Promise.resolve(); clearTimeout(tp);
  return vuelta_ ||= (async () => {
    N.oc = 1;
    try { await (navigator.locks ? navigator.locks.request('todo-nube', vueltas) : vueltas()); N.err = ''; }
    catch (e) { N.err = navigator.onLine ? 'red' : 'sin'; if (e.st === 401) guardaC({ exp: 1 }); else if (e.st) { N.err = 'serv'; } tp = setTimeout(nube, 3e4); }
    N.oc = 0; vuelta_ = null; luego();
  })();
}
async function vueltas() {
  // Otra pestaña pudo haber avanzado
  C = await new Promise(ok => { db.transaction('y').objectStore('y').get('#').onsuccess = e => ok(e.target.result || C); });
  for (let i = 0; i < 400; i++) {
    const env = []; let t = 0; for (const o of sucias()) { const s = JSON.stringify(o).length; if (env.length && (t + s > 4e5 || env.length >= 200)) break; t += s; env.push(o); }
    const r = await api('sync', { desde: C.n || 0, cosas: env.map(o => ({ b: Y.get(o.id)?.n || 0, o })) });
    recibir(r, env); if (!r.mas && !sucias().length) break; if (!r.mas && env.length && !r.ok.length && !r.cosas.length) break;
  }
}
function recibir(r, env) {
  const ids = new Set(r.cosas.map(c => c.o.id)), m = new Map(env.map(o => [o.id, o])); eds.forEach(e => ids.has(e.id) && e.guarda());
  const t = db.transaction(['x', 'y'], 'readwrite'), X = t.objectStore('x'), Z = t.objectStore('y'), y = v => { Y.set(v.id, v); Z.put(v); }, av = new Set();
  for (const id of r.ok) { y(M.get(id) === m.get(id) ? { id, n: r.n, d: 0 } : { id, n: r.n, d: 1, b: m.get(id) }); av.add(id); }
  for (const id of r.mal) y({ n: 0, ...Y.get(id), id, d: 2 });
  for (const { n, o } of r.cosas) {
    const id = o.id, a = Y.get(id), l = M.get(id); if (a?.n === n) continue;
    if (!l && o.del) { y({ id, n, d: 0 }); continue; }
    const u = l && (!a || a.d) ? unir(a?.b, l, o) : o, ig = firma(u) === firma(o);
    if (l) anotaVer(l, u, 1); M.set(id, ig ? o : u); y(ig ? { id, n, d: 0 } : { id, n, d: 1, b: o }); X.put(M.get(id)); toc.add(id); av.add(id);
  }
  C = { ...C, id: '#', n: r.hasta, t: Date.now() }; Z.put(C); t.oncomplete = () => av.forEach(i => bc?.postMessage(i));
  if (r.mal.length) toast(`${esc(M.get(r.mal[0])?.title || 'Una nota')}: es muy grande para subirla. Queda en este dispositivo.`);
  if (!r.mas) { refrescar(toc); toc = new Set(); }
}
function refrescar(l) {
  eds.forEach(e => l.has(e.id) && e.recarga());
  for (const t of document.querySelectorAll('[data-ti],[data-pn]')) { const o = M.get(t.dataset.ti || t.dataset.pn), v = o && (o.name ?? o.title ?? ''); if (l.has(o?.id) && t !== document.activeElement && t.value !== v) t.value = v; }
  if (l.has(R[1]) && M.get(R[1])?.del) go({ nota: 'notas', proyecto: 'proyectos' }[R[0]] || 'explorar'); luego();
}
setInterval(() => { if (!document.hidden) nube(); }, 25e3);
addEventListener('online', nube); addEventListener('focus', () => { if (Date.now() - (C.t || 0) > 5e3) nube(); }); document.addEventListener('visibilitychange', () => { if (document.hidden ? sucias().length : 1) nube(); });

/* ---------- cuenta ---------- */
async function conectar() {
  let r; try { r = await api('yo'); } catch { N.err ||= 'red'; return luego(); }
  N.err = ''; N.listo = r.listo; const u = r.cuenta; if (!u) return C.u ? guardaC({ exp: 1 }) : luego();
  const si = () => { guardaC({ u: u.id, correo: u.correo, nombre: u.nombre, exp: 0, enl: r.enlaces }); return nube(); };
  if (C.u && C.u !== u.id) return elige(`Este dispositivo tiene datos de ${C.correo}${[...M.values()].some(o => deImgs(o).length) ? ', con imágenes que solo están aquí' : ''}`, [['b', `Quitarlos y usar ${u.correo}`], ['', 'Cancelar']], async v => { if (!v) return api('salir', {}); await limpiar(); si(); });
  return si();
}
const limpiar = () => new Promise(ok => { const t = db.transaction(['x', 'y'], 'readwrite'), X = t.objectStore('x'); for (const id of M.keys()) if (id !== 'ajustes') X.delete(id); t.objectStore('y').clear(); eds.clear(); M.clear(); M.set('ajustes', S); Y.clear(); C = { id: '#' }; t.oncomplete = () => { bc?.postMessage('!'); ir(); ok(); }; MINI.clear(); enImg('readwrite', (g, m) => { g.clear(); return m.clear(); }).catch(() => {}); verU.clear(); enVer('readwrite', s => s.clear()).catch(() => {}); });
const estadoNube = () => { if (!C.u) return 'Solo en este dispositivo'; if (C.exp) return 'Vuelve a entrar'; const n = sucias().length; return N.oc && n ? 'Sincronizando…' : N.err === 'sin' || !navigator.onLine ? 'Sin conexión' + (n ? `, ${n} por subir` : '') : n ? `${n} por subir` : 'Al día'; };
function pCuenta() {
  if (C.u && !C.exp) return `<div class="card"><p><b>${esc(C.nombre || C.correo)}</b><br><span class="soft">${esc(C.correo)}</span></p><p>${estadoNube()}${C.t ? `<span class="soft">, última vez ${new Date(C.t).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>` : ''}</p>${N.err === 'serv' || N.err === 'red' ? '<p class="soft">No se pudo conectar. Tus cambios siguen aquí y se subirán solos.</p>' : ''}<div class="row"><button class="sec" data-a="sinc">Sincronizar ahora</button><button class="soft" data-a="salir">Cerrar sesión</button></div></div>${C.enl?.length ? `<h2>Notas compartidas</h2>${C.enl.map(e => `<div class="lnk"><span>${esc(M.get(e.id) ? notaNm(M.get(e.id)) : 'Nota')}</span><button class="soft" data-a="vere" data-id="${e.id}">Ver enlace</button></div>`).join('')}` : ''}`;
  return `<div class="card"><p>${C.exp ? 'Tu sesión venció. Lo que escribas queda en este dispositivo hasta que vuelvas a entrar.' : 'Todo se guarda en este dispositivo. Entra para tener lo mismo en el celular y en el computador.'}</p>${N.listo ? '<button class="pri" data-a="entrar">Entrar con Google</button>' : `<p style="margin:0" class="soft">${N.err ? 'Sin conexión con el servidor. Tus datos siguen aquí.' : N.listo === null ? 'Revisando la conexión…' : 'El ingreso con Google está en preparación.'}</p>`}</div>`;
}
const enlaceDe = id => { const e = C.enl?.find(x => x.id === id); return e && `${location.origin}/n/${e.token}`; };
async function crearEnlace(id) {
  if (!enlaceDe(id)) { try { await nube(); if (Y.get(id)?.d !== 0) await nube(); const e = await api('enlace', { id }); guardaC({ enl: [e, ...(C.enl || [])] }); } catch { return toast('No se pudo crear el enlace. Revisa la conexión.'); } }
  const u = enlaceDe(id), copia = async () => { try { await navigator.clipboard.writeText(u); toast('Enlace copiado'); } catch { $('en').select(); } };
  caja(`<h2>Enlace de solo lectura</h2><p class="soft">Quien tenga el enlace puede ver esta nota y los cambios que le hagas después. No ve nada más.</p><input id="en" readonly aria-label="Enlace" value="${esc(u)}"><div class="row" style="margin-top:14px">${navigator.share ? '<button class="pri" data-a="bop" data-i="0">Enviar</button>' : ''}<button class="${navigator.share ? 'sec' : 'pri'}" data-a="bop" data-i="1">Copiar</button><button class="soft" data-a="bop" data-i="2" style="color:var(--bad)">Quitar enlace</button></div>`, { op: async i => { if (i === 0) return navigator.share({ url: u }).catch(() => {}); if (i === 1) return copia(); try { await api('enlace', { id, quitar: 1 }); guardaC({ enl: C.enl.filter(x => x.id !== id) }); cerrar(); toast('El enlace ya no funciona'); } catch { toast('No se pudo quitar. Revisa la conexión.'); } } });
}
const cuentaA = {
  async entrar() { try { location.href = (await api('ir', {})).url; } catch (e) { toast(e.cod === 'sin-google' ? 'El ingreso con Google está en preparación.' : 'No se pudo conectar. Inténtalo otra vez.'); } },
  async sinc() { await nube(); await conectar(); toast(estadoNube()); }, vere: b => crearEnlace(b.dataset.id),
  async salir() {
    eds.forEach(e => e.flush()); await nube(); const n = sucias().length;
    const im = [...M.values()].reduce((s, o) => s + deImgs(o).length, 0), ti = im ? ` ${im === 1 ? 'La imagen solo está' : `Las ${im} imágenes solo están`} aquí y también se ${im === 1 ? 'borra' : 'borran'}: guarda antes una copia.` : '';
    elige((n ? `Hay ${n} cambios sin subir. Si cierras la sesión, se pierden.` : 'Al cerrar la sesión se quitan los datos de este dispositivo. Siguen en tu cuenta.') + ti, [['', 'Cancelar'], ['s', n ? 'Cerrar y perderlos' : 'Cerrar sesión']], async v => { if (!v) return; try { await api('salir', {}); } catch { return toast('Necesitas conexión para cerrar la sesión.'); } await limpiar(); conectar(); });
  },
  borrarc() { preguntar(`Escribe ${C.correo} para borrar tu cuenta y todo lo que está en la nube`, [['Borrar para siempre', async v => { try { await api('borrar', { correo: v }); } catch (e) { return toast(e.cod === 'correo' ? 'El correo no coincide. No se borró nada.' : 'Necesitas conexión. No se borró nada.'); } const t = db.transaction('y', 'readwrite'); t.objectStore('y').clear(); Y.clear(); C = { id: '#' }; toast('Cuenta borrada. Este dispositivo conserva su copia.'); luego(); conectar(); }], ['Cancelar', () => {}]], { ph: 'Correo', v: '', op: 1 }); }
};
