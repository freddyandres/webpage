'use strict';
/* ---------- imágenes: almacén ---------- */
// Viven en su propia base (todo-img), aparte de las tareas: «g» guarda la imagen y «m» su miniatura.
// La tarea solo lleva la lista de códigos en «imgs» y sus descripciones en «imd». En la captura todavía no hay tarea: su dueño es 'cap' y van en S.bim y S.bid.
let idb = null; const MINI = new Map(), ESP = new Map(), IMG = { oc: null, n: 0, b: 0 };
const abreImg = () => idb ||= new Promise((ok, no) => { const r = indexedDB.open('todo-img', 1); r.onupgradeneeded = () => { for (const s of ['g', 'm']) r.result.createObjectStore(s, { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onclose = () => { idb = null; }; ok(r.result); }; r.onerror = () => no(r.error); }).catch(e => { idb = null; throw e; });
const enImg = async (modo, f) => { const d = await abreImg(); return new Promise((ok, no) => { const t = d.transaction(['g', 'm'], modo), q = f(t.objectStore('g'), t.objectStore('m')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('almacén')); }); };
const esImg = i => typeof i === 'string' && /^[a-z0-9]{8,40}$/.test(i);
const deImgs = o => (Array.isArray(o?.imgs) ? o.imgs : Array.isArray(o?.bim) ? o.bim : []).filter(esImg);
const lim = id => deImgs(id === 'cap' ? S : M.get(id));
const EsDia = /^d-([tp])-(\d{4}-\d\d-\d\d)$/, hayD = id => id === 'cap' || M.has(id) || EsDia.test(id);
const ponImgs = (id, l) => { if (id !== 'cap') return P(id, { imgs: l }); S.bim = l; guS(); capImgs(); };
const desc = (id, i) => String((id === 'cap' ? S.bid : M.get(id)?.imd)?.[i] || ''), imTx = e => deImgs(e).map(i => e.imd?.[i] || '').join(' ');
const ponDesc = (id, i, t) => { const d = { ...(id === 'cap' ? S.bid : M.get(id)?.imd) }; t ? d[i] = t : delete d[i]; if (id === 'cap') { S.bid = d; guS(); } else P(id, { imd: d }); };
const nImg = n => n === 1 ? '1 imagen' : `${n} imágenes`;

// Baja la foto a 2,5 megapíxeles en JPEG: se lee un recibo o una captura de pantalla larga y pesa unos 500 KB. De paso se van la ubicación y los demás datos de la cámara.
const MP = 2.5e6, LM = 320, TOPE = 20e6;
async function guardaImg(f) {
  if (f.size > TOPE) throw new Error('pesa'); if (f.type && !f.type.startsWith('image/')) throw new Error('otro'); const u = URL.createObjectURL(f), im = new Image();
  try {
    await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('formato')); im.src = u; });
    const w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) throw new Error('formato');
    const lienzo = (W, H, x, y, a, b, q) => new Promise((ok, no) => { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = W; c.height = H; k.fillStyle = '#fff'; k.fillRect(0, 0, W, H); k.imageSmoothingQuality = 'high'; k.drawImage(im, x, y, a, b, 0, 0, W, H); c.toBlob(r => { c.width = c.height = 0; r ? ok(r.arrayBuffer()) : no(new Error('lienzo')); }, 'image/jpeg', q); });
    const k = Math.min(1, Math.sqrt(MP / (w * h))), l = Math.min(w, h), z = Math.min(LM, l);
    const g = await lienzo(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), 0, 0, w, h, .82), m = await lienzo(z, z, (w - l) / 2, (h - l) / 2, l, l, .8), id = uid();
    await enImg('readwrite', (G, N) => { G.put({ id, d: g }); return N.put({ id, d: m, b: g.byteLength + m.byteLength }); }); return id;
  } finally { URL.revokeObjectURL(u); }
}
const jpg = d => new Blob([d], { type: 'image/jpeg' });
async function anexa(id, fs) {
  fs = [...fs]; if (!fs.length || !id) return; const suma = n => { const k = (ESP.get(id) || 0) + n; k ? ESP.set(id, k) : ESP.delete(id); id === 'cap' ? capImgs() : luego(); };
  const l = [], mal = []; let lleno = 0; suma(fs.length);
  const tr = (async () => { for (const f of fs) try { l.push(await guardaImg(f)); } catch (e) { if (/quota/i.test(e?.name)) lleno = 1; mal.push([f.name || 'la imagen', lleno ? 'no queda espacio en este dispositivo' : { pesa: 'pesa más de 20 MB', otro: 'no es una imagen' }[e?.message] || 'este dispositivo no abre ese formato; prueba con JPG o PNG']); } })(); if (id === 'cap') IMG.oc = tr; await tr; if (IMG.oc === tr) IMG.oc = null;
  const no = mal.length ? `No se ${mal.length > 1 ? 'agregaron' : 'agregó'} ${mal.slice(0, 3).map(x => `${x[0]}: ${x[1]}`).join('; ')}${mal.length > 3 ? ` y ${mal.length - 3} más` : ''}.` : '', pon = () => ponImgs(id, [...lim(id), ...l]);
  suma(-fs.length); if (l.length && hayD(id)) {
    // Los apuntes de un día no existen hasta que se escribe o se agrega algo en ellos
    const d = !M.has(id) && id.match(EsDia); if (d) put({ id, k: 'e', title: '', st: '', day: d[2], area: d[1], at: Date.now(), tags: [] }); if (id !== 'cap') return paso(`${l.length > 1 ? `${l.length} imágenes agregadas` : 'Imagen agregada'}${no && '. ' + no}`, pon); pon(); } if (no) toast(no);
}
// El campo va dentro del cuadro abierto: fuera de él, el navegador lo daría por inactivo
function pideImg(id) { $('fimg')?.remove(); const i = document.createElement('input'); i.type = 'file'; i.id = 'fimg'; i.accept = 'image/*'; i.multiple = i.hidden = true; i.onchange = () => { const l = [...i.files]; i.remove(); anexa(id, l); }; i.oncancel = () => i.remove(); arriba().append(i); i.click(); }
// Al abrir la app se borran las que ya ninguna tarea usa. Las de menos de un día se respetan: otra pestaña puede estar agregándolas.
async function limpiaImgs() {
  const us = new Set([...M.values()].flatMap(deImgs)), k = await enImg('readonly', (g, m) => m.getAllKeys()), v = Date.now() - 864e5, van = k.filter(i => !us.has(i) && !(parseInt(i.slice(0, 8), 36) > v));
  if (van.length) await enImg('readwrite', (g, m) => { for (const i of van) { g.delete(i); m.delete(i); } });
}
async function pesaImgs() { try { const l = await enImg('readonly', (g, m) => m.getAll()); IMG.n = l.length; IMG.b = l.reduce((s, x) => s + x.b, 0); luego(); } catch {} }
const peso = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : (b / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' MB';
const a64 = d => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(new Blob([d])); });
const de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
async function copiaImgs() { const l = []; for (const i of new Set([...M.values()].flatMap(deImgs))) { const [g, m] = await Promise.all([enImg('readonly', G => G.get(i)), enImg('readonly', (G, N) => N.get(i))]); if (g && m) l.push(JSON.stringify({ id: i, g: await a64(g.d), m: await a64(m.d) })); } return l; }
async function traeImgs(l) { const ya = new Set(await enImg('readonly', (g, m) => m.getAllKeys())); for (const x of l) { if (!esImg(x?.id) || ya.has(x.id) || typeof x.g !== 'string' || typeof x.m !== 'string') continue; const g = de64(x.g), m = de64(x.m); await enImg('readwrite', (G, N) => { G.put({ id: x.id, d: g }); return N.put({ id: x.id, d: m, b: g.byteLength + m.byteLength }); }); MINI.delete(x.id); } }

const nomImg = (id, n) => `${norm(M.get(id)?.title).replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'imagen'}-${n + 1}.jpg`;
async function archivos(id) { const l = []; for (const [n, i] of lim(id).entries()) { const r = await enImg('readonly', g => g.get(i)).catch(() => 0); if (r) l.push(new File([r.d], nomImg(id, n), { type: 'image/jpeg' })); } return l; }

/* ---------- imágenes: miniaturas ---------- */
const minia = (id, i, n, t) => `<button class="mi" data-a="iver" data-id="${id}" data-i="${n}" aria-label="Ver imagen ${n + 1} de ${t}${desc(id, i) && ': ' + esc(desc(id, i))}"><img data-im="${i}" alt=""></button>`;
// modo: '' ofrece agregar aunque no haya ninguna; 'n' solo aparece si hay; 'v' es solo para ver
function tira(id, modo = '') {
  const l = lim(id), n = ESP.get(id) || 0; if (!l.length && !n) return modo ? '' : `<button class="chip con" data-a="imas" data-id="${id}">${ico('foto')}Agregar imagen</button>`;
  return `<div class="im">${l.map((i, k) => minia(id, i, k, l.length)).join('')}${'<span class="mi es"></span>'.repeat(n)}${n ? '<span class="ocu" role="status">Agregando imagen</span>' : ''}${modo === 'v' ? '' : `<button class="mi mas" data-a="imas" data-id="${id}" aria-label="Agregar imagen">${ico('foto')}</button>`}</div>`;
}
// Las miniaturas se leen aparte y se ponen al final, así el resto de la pantalla no espera por ellas
function ponMinis(e) {
  for (const x of e.querySelectorAll('img[data-im]:not([src])')) { const i = x.dataset.im, u = MINI.get(i); if (u) x.src = u; else if (u === '') x.parentNode.classList.add('no'); else if (u === undefined) { MINI.set(i, null); enImg('readonly', (g, m) => m.get(i)).then(r => MINI.set(i, r ? URL.createObjectURL(jpg(r.d)) : ''), () => MINI.delete(i)).then(() => MINI.has(i) && ponMinis(document)); } }
}
const capImgs = () => { const e = $('ci'); if (!e) return; const h = tira('cap', 'n'); if (e._h !== h) cambia(e, h); pre(); };

/* ---------- imágenes: verlas en grande ---------- */
const VI = $('visor'); let vi = null;
function verImg(id, n) { vi = { id, n, u: new Map() }; if (!VI.open) VI.showModal(); pintaVisor(); }
function pintaVisor() {
  if (!vi) return; const l = lim(vi.id), k = l.join(); if (!l.length) return VI.close(); if (vi.k === k) return; vi.k = k; vi.n = Math.min(vi.n, l.length - 1);
  const av = VI.contains(TO); document.body.append(TO); const env = !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] });
  VI.innerHTML = `<div class="vi-b"><span id="vn" role="status"></span><span class="sp"></span><button data-a="ienv">${env ? 'Compartir' : 'Descargar'}</button><button data-a="iqui">Quitar</button><button data-a="icer">Cerrar</button></div><div class="vi-c" tabindex="0" role="group" aria-label="Imágenes">${l.map((i, n) => `<figure data-i="${i}"><img alt="${esc(desc(vi.id, i) || `Imagen ${n + 1} de ${l.length}`)}"></figure>`).join('')}</div><input id="vd" maxlength="140" autocomplete="off" enterkeyhint="done" aria-label="Descripción de la imagen" placeholder="Descríbela para encontrarla al buscar">${l.length > 1 ? '<button class="vi-f" data-a="iant" aria-label="Anterior">‹</button><button class="vi-f sig" data-a="isig" aria-label="Siguiente">›</button>' : ''}`;
  if (av) VI.append(TO); const c = VI.querySelector('.vi-c'); c.scrollLeft = vi.n * c.clientWidth; c.onscroll = () => { const n = Math.round(c.scrollLeft / c.clientWidth); if (n !== vi?.n && n >= 0 && n < l.length) { vi.n = n; enVisor(); } }; c.onclick = acerca; c.focus(); enVisor();
}
// Solo se cargan la imagen que se ve y sus vecinas
function enVisor() {
  const f = [...VI.querySelectorAll('figure')], n = vi.n; $('vn').textContent = f.length > 1 ? `${n + 1} de ${f.length}` : ''; if (f[n]) $('vd').value = desc(vi.id, f[n].dataset.i); for (const b of VI.querySelectorAll('.vi-f')) b.disabled = b.classList.contains('sig') ? n === f.length - 1 : !n;
  f.forEach((x, k) => { const im = x.firstChild; if (Math.abs(k - n) > 1) { im.removeAttribute('src'); return x.classList.remove('z'); } if (k !== n) { x.classList.remove('z'); im.style.width = ''; } if (im.getAttribute('src')) return; const i = x.dataset.i, v = vi, pon = () => { if (v === vi && x.isConnected && Math.abs(k - v.n) < 2) im.src = v.u.get(i)[0]; }; if (v.u.has(i)) return pon(); enImg('readonly', g => g.get(i)).then(r => { if (v !== vi) return; if (!r) { if (!x.querySelector('p')) x.append(Object.assign(document.createElement('p'), { textContent: 'Esta imagen no está en este dispositivo.' })); im.hidden = true; return; } if (!v.u.has(i)) { const b = jpg(r.d); v.u.set(i, [URL.createObjectURL(b), b]); } pon(); }, () => toast('No se pudo abrir la imagen.')); });
}
// Un toque acerca hacia ese punto y otro la devuelve a su tamaño
function acerca(e) {
  const im = e.target; if (im.tagName !== 'IMG') return; const f = im.parentNode, r = im.getBoundingClientRect(); if (f.classList.toggle('z')) { const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; im.style.width = r.width * 2.5 + 'px'; f.scrollLeft = x * im.offsetWidth - f.clientWidth / 2; f.scrollTop = y * im.offsetHeight - f.clientHeight / 2; } else im.style.width = '';
}
const pasaImg = d => { const c = VI.querySelector('.vi-c'), n = vi.n + d; if (n >= 0 && n < c.children.length) c.scrollTo({ left: n * c.clientWidth, behavior: quieto.matches ? 'auto' : 'smooth' }); };
VI.addEventListener('input', e => { if (e.target.id === 'vd') ponDesc(vi.id, lim(vi.id)[vi.n], e.target.value.trim()); });
VI.addEventListener('close', () => { if (VI.open) return; for (const [u] of vi?.u.values() || []) URL.revokeObjectURL(u); vi = null; arriba().append(TO); VI.innerHTML = ''; });
VI.addEventListener('keydown', e => { if (e.target.id === 'vd') { if (e.key === 'Enter') e.target.blur(); return; } const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !VI.querySelector('.z')) { e.preventDefault(); pasaImg(d); } });
const imgA = {
  imas(b) { const s = b.closest('.tools')?.parentNode, e = s && ([...eds].find(e => e === act && s.contains(e.root)) || [...eds].find(e => s.contains(e.root))); pideImg(b.dataset.id || e?.id); }, iver: b => verImg(b.dataset.id, +b.dataset.i), icer: () => VI.close(), iant: () => pasaImg(-1), isig: () => pasaImg(1),
  iqui() { const { id, n } = vi, l = lim(id), q = () => ponImgs(id, l.filter((x, k) => k !== n)); if (id === 'cap') { q(); toast('Imagen quitada', () => { ponImgs('cap', l); pintaVisor(); }); } else paso('Imagen quitada', q); pintaVisor(); },
  async ienv() { const i = lim(vi.id)[vi.n], b = vi.u.get(i)?.[1]; if (!b) return; const nm = nomImg(vi.id, vi.n), f = [new File([b], nm, { type: 'image/jpeg' })]; if (!navigator.canShare?.({ files: f })) return bajar(nm, b, 'image/jpeg'); try { await navigator.share({ files: f }); } catch (e) { if (e.name !== 'AbortError') bajar(nm, b, 'image/jpeg'); } }
};

/* ---------- imágenes: pegar y soltar ---------- */
// Van a lo que esté abierto; si no hay nada abierto, a una captura nueva
function llega(fs) {
  if (VI.open) return anexa(vi.id, fs); if ($('box').open) return $('ct') ? anexa('cap', fs) : 0; if (FO.open) return S.foco && anexa(S.foco.id, fs); if ($('sheet').open) return anexa(H, fs);
  if (act?.root.isConnected && act.root.contains(document.activeElement)) return anexa(act.id, fs); if (R[0] === 'nota' && M.has(R[1])) return anexa(R[1], fs); captura(); anexa('cap', fs);
}
const soloImg = l => [...l || []].filter(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
// Excel y Word mandan texto y también una foto de ese texto: ahí se pega el texto, como siempre
document.addEventListener('paste', e => { const l = soloImg(e.clipboardData?.files), t = e.clipboardData?.getData('text/plain').trim(); if (!l.length || (t && t !== l[0].name)) return; e.preventDefault(); e.stopPropagation(); llega(l); }, true);
const trae = e => e.dataTransfer?.types.includes('Files'), marca = on => document.documentElement.classList.toggle('cae', on);
document.addEventListener('dragover', e => { if (!trae(e) || e.target.type === 'file') return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; marca(true); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) marca(false); });
document.addEventListener('drop', e => { marca(false); if (!trae(e) || e.target.type === 'file') return; e.preventDefault(); soloImg(e.dataTransfer.files).length ? llega([...e.dataTransfer.files]) : toast('Aquí solo se pueden soltar imágenes.'); });
