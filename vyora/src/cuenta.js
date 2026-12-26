// Perfil en línea: entrar, sincronizar la partida y las pantallas de cuenta.
import { S, KEY, read, write, nube } from './core.js';
import { fx } from './audio.js';

const TAG = 'vyora.cuenta.v1', guardada = id => `vyora.pendiente.${id}`; // etiqueta: de quién es la partida de este dispositivo
export const cuenta = { yo: null, estado: 'listo', codigo: null };
let ui, tag = read(TAG), pendiente = null, ocupado = false, reloj = 0, ultima = '';
const olvidar = k => { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } };
const marcar = t => { tag = t; t ? write(TAG, t) : olvidar(TAG); };

export async function pedir(accion, datos = {}, extra = {}) {
  let r;
  try { r = await fetch('/api/perfil', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion, ...datos }), signal: AbortSignal.timeout(20000), ...extra }); } catch { throw Object.assign(new Error('No hay conexión con los perfiles. Revisa tu internet y prueba otra vez.'), { status: 0 }); }
  let j; try { j = await r.json(); } catch { throw Object.assign(new Error(r.status >= 500 ? 'Los perfiles no responden ahora. Prueba en un momento.' : 'Los perfiles solo funcionan en samsy-world.vercel.app.'), { status: 0 }); }
  if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status, perfil: j.perfil });
  return j;
}

/* ---------- Sincronización ---------- */
// Texto estable: la base devuelve los campos en otro orden.
const texto = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);
const local = () => { const p = read(KEY); return p?.started ? p : null; };
function cargar(perfil, partida = perfil.partida, sucia = false) {
  nube.quieto = true; partida ? write(KEY, partida) : olvidar(KEY);
  marcar({ id: perfil.id, rev: perfil.rev, sucia }); location.reload();
}
/** Sube lo pendiente. Devuelve true si la nube quedó al día. */
async function subir(extra) {
  clearTimeout(reloj); reloj = 0;
  if (!cuenta.yo || pendiente || nube.quieto) return false;
  if (ocupado) return false;
  const partida = read(KEY); if (!tag?.sucia || !partida) return true;
  const foto = texto(partida); ocupado = true;
  try {
    const { rev } = await pedir('guardar', { partida, rev: tag.rev }, extra);
    ultima = foto; marcar({ id: cuenta.yo.id, rev, sucia: texto(read(KEY)) !== foto }); cuenta.estado = 'listo';
    return !tag.sucia;
  } catch (e) {
    if (e.status === 409 && e.perfil) {
      if (texto(e.perfil.partida) === foto) { marcar({ id: e.perfil.id, rev: e.perfil.rev, sucia: false }); return true; } // ya había llegado
      conflicto(e.perfil);
    } else if (e.status === 401) { cuenta.yo = null; ui.perfilBoton(); ui.toast('Entra otra vez en Perfil para seguir guardando en línea.', 'Tu sesión terminó'); } else cuenta.estado = 'sin conexión';
    return false;
  } finally { ocupado = false; if (cuenta.yo && tag?.sucia && !pendiente) programar(); }
}
function programar() { if (!reloj) reloj = setTimeout(subir, 30000); }
nube.cambio = () => { if (!cuenta.yo && !tag) return; if (texto(read(KEY)) === ultima) return; if (tag && !tag.sucia) marcar({ ...tag, sucia: true }); if (cuenta.yo) programar(); };
function conflicto(perfil, abrir) { pendiente = perfil; if (abrir || ui.g.mode === 'menu') ui.panel('conflicto'); else ui.toast('Abre Pausa y Perfil para elegir con cuál sigues.', 'Hay otra partida en tu perfil'); }

/** Une la partida de este dispositivo con la del perfil que acaba de entrar. */
function unir(perfil) {
  cuenta.yo = { id: perfil.id, apodo: perfil.apodo };
  if (tag && tag.id !== perfil.id) { // lo que hay aquí es de otra persona: se aparta sin mezclarlo
    if (tag.sucia && local()) write(guardada(tag.id), { tag, partida: read(KEY) });
    const mia = read(guardada(perfil.id)); olvidar(guardada(perfil.id));
    if (mia && mia.tag.rev === perfil.rev) return cargar(perfil, mia.partida, true);
    return cargar(perfil);
  }
  const aqui = local();
  if (tag ? tag.rev === perfil.rev : !perfil.partida?.started) { // nada nuevo en la nube
    marcar({ id: perfil.id, rev: perfil.rev, sucia: tag ? tag.sucia : !!aqui });
    if (tag.sucia) subir(); return;
  }
  if (!aqui || (tag && !tag.sucia)) return cargar(perfil);
  if (texto(aqui) === texto(perfil.partida)) return marcar({ id: perfil.id, rev: perfil.rev, sucia: false });
  conflicto(perfil, true);
}
export async function iniciarCuenta(u) {
  ui = u;
  document.addEventListener('visibilitychange', () => { if (document.hidden) subir({ keepalive: true }); });
  addEventListener('online', () => subir());
  if (!tag) return;
  try { unir((await pedir('yo')).perfil); } catch (e) { if (e.status === 0 || e.status === 503) setTimeout(reintentar, 60000); }
  ui.perfilBoton();
}
async function reintentar() { if (cuenta.yo || !tag) return; try { const { perfil } = await pedir('yo'); if (ui.g.mode !== 'menu' && perfil.rev !== tag.rev) { cuenta.yo = { id: perfil.id, apodo: perfil.apodo }; conflicto(perfil); } else unir(perfil); ui.perfilBoton(); } catch (e) { if (e.status !== 401) setTimeout(reintentar, 60000); } }

/* ---------- Pantallas ---------- */
const campo = (n, t, tipo, auto, ayuda = '', extra = '') => `<label>${t}<input name="${n}" type="${tipo}" autocomplete="${auto}" required ${extra}>${ayuda && `<small>${ayuda}</small>`}</label>`;
const APODO = (ayuda) => campo('apodo', 'Apodo', 'text', 'username', ayuda, 'minlength="3" maxlength="16" autocapitalize="none" spellcheck="false"');
const NUEVA = (n = 'clave', t = 'Clave') => campo(n, t, 'password', 'new-password', 'Al menos 8 caracteres. Dos o tres palabras juntas funcionan bien.', 'minlength="8" maxlength="100"');
const ACTUAL = campo('clave', 'Clave', 'password', 'current-password', '', 'maxlength="100"');
const VER = '<button type="button" class="link" data-ver>Mostrar clave</button>';

function formulario(b, html, enviar) {
  b.innerHTML = `<form>${html}</form>`; const f = b.querySelector('form'), err = f.querySelector('.err');
  const ver = f.querySelector('[data-ver]'), claves = f.querySelectorAll('[type=password]');
  if (ver) ver.onclick = () => { const m = claves[0].type === 'password'; claves.forEach(c => { c.type = m ? 'text' : 'password'; }); ver.textContent = m ? 'Ocultar clave' : 'Mostrar clave'; };
  f.onsubmit = async e => {
    e.preventDefault(); const bot = f.querySelector('.main'); if (bot.disabled) return; bot.disabled = true; err.textContent = '';
    try { await enviar(Object.fromEntries(new FormData(f))); } catch (x) { err.textContent = x.message; } finally { bot.disabled = false; }
  };
  return f;
}
const ERR = '<p class="err" role="alert"></p>';
const titulo = t => { document.querySelector('#panel h2').textContent = t; };

function crear(b) {
  titulo('Crear perfil');
  formulario(b, `<p>Con un perfil sigues tu aventura desde cualquier dispositivo.</p>${APODO('De 3 a 16 letras o números. No uses tu nombre completo.')}${NUEVA()}${VER}<p class="note">Si eres menor de edad, crea tu perfil con una persona adulta de confianza.</p>${ERR}<button class="main">Crear perfil</button><button type="button" id="ya">Ya tengo perfil</button><button type="button" class="link" data-go="privacidad">Qué guardamos</button>`, async d => {
    if (ui.g.mode === 'juego') ui.g.persist();
    const r = await pedir('crear', { ...d, partida: tag ? null : local() });
    cuenta.codigo = r.codigo; mostrarCodigo(b, () => { unirNuevo(r.perfil); ui.perfilBoton(); if (!nube.quieto) ui.panel('perfil'); });
    if (!tag) { marcar({ id: r.perfil.id, rev: r.perfil.rev, sucia: !!local() }); cuenta.yo = { id: r.perfil.id, apodo: r.perfil.apodo }; ui.perfilBoton(); }
  });
  b.querySelector('#ya').onclick = () => entrar(b);
}
const unirNuevo = p => { if (tag?.id === p.id) subir(); else unir(p); };
function entrar(b) {
  titulo('Entrar');
  formulario(b, `${APODO('')}${ACTUAL}${VER}${ERR}<button class="main">Entrar</button><button type="button" id="crear">Crear un perfil</button><button type="button" class="link" id="olvide">Olvidé mi clave</button>`, async d => {
    if (ui.g.mode === 'juego') ui.g.persist();
    const { perfil } = await pedir('entrar', d); ui.close(); unir(perfil); ui.perfilBoton(); if (!nube.quieto && !pendiente) ui.toast('Tu aventura se guarda en tu perfil.', `Hola, ${perfil.apodo}`);
  });
  b.querySelector('#crear').onclick = () => crear(b); b.querySelector('#olvide').onclick = () => recuperar(b);
}
function recuperar(b) {
  titulo('Recuperar perfil');
  formulario(b, `<p>Escribe el código que guardaste al crear tu perfil.</p>${APODO('')}${campo('codigo', 'Código de recuperación', 'text', 'off', '', 'maxlength="40" autocapitalize="characters" spellcheck="false"')}${NUEVA('nueva', 'Clave nueva')}${VER}${ERR}<button class="main">Cambiar clave y entrar</button><button type="button" id="volver">Volver</button><p class="note">Sin la clave ni el código no podemos devolverte el perfil, porque no guardamos tu correo ni ningún otro dato tuyo.</p>`, async d => {
    if (ui.g.mode === 'juego') ui.g.persist();
    const r = await pedir('recuperar', d); mostrarCodigo(b, () => { ui.close(); unir(r.perfil); ui.perfilBoton(); }, r.codigo);
  });
  b.querySelector('#volver').onclick = () => entrar(b);
}
function mostrarCodigo(b, seguir, codigo = cuenta.codigo) {
  titulo('Guarda este código');
  b.innerHTML = `<p>Es la única forma de recuperar tu perfil si olvidas la clave. Anótalo en papel o tómale una captura. No lo volveremos a mostrar.</p><p class="codigo">${codigo}</p><nav class="list"><button id="copiar">Copiar código</button><button class="main" id="listo">Ya lo guardé</button></nav>`;
  // Cerrar por error perdería el código: solo se sale con «Ya lo guardé».
  const x = document.querySelector('#panel header button'); x.hidden = true; ui.fijo = true;
  b.querySelector('#copiar').onclick = async e => { try { await navigator.clipboard.writeText(codigo); e.target.textContent = 'Copiado'; } catch { e.target.textContent = 'Mantén presionado el código para copiarlo'; } };
  b.querySelector('#listo').onclick = () => { ui.fijo = false; x.hidden = false; cuenta.codigo = null; fx.ui(); seguir(); };
}
function cambiar(b) {
  titulo('Cambiar clave');
  formulario(b, `${campo('clave', 'Clave actual', 'password', 'current-password')}${NUEVA('nueva', 'Clave nueva')}${VER}${ERR}<button class="main">Guardar clave nueva</button><button type="button" data-go="perfil">Volver</button>`, async d => { await pedir('cambiar', { clave: d.clave, nueva: d.nueva }); ui.panel('perfil'); ui.toast('En los demás dispositivos habrá que entrar otra vez.', 'Clave cambiada'); });
}
function borrar(b) {
  titulo('Borrar perfil');
  formulario(b, `<p>Se borran para siempre tu apodo, tu clave, tus puntos y trofeos de la Copa y la partida guardada en línea. La partida de este dispositivo se queda aquí, sin perfil.</p>${ACTUAL}${ERR}<button class="main">Borrar mi perfil</button><button type="button" data-go="perfil">Conservarlo</button>`, async d => { await pedir('borrar', { clave: d.clave }); cuenta.yo = null; pendiente = null; marcar(null); ui.perfilBoton(); ui.close(); ui.toast('Tus datos en línea ya no existen.', 'Perfil borrado'); });
}
export function panelPerfil(b, u) {
  if (!cuenta.yo) return tag ? entrar(b) : crear(b);
  if (pendiente) { titulo('¿Con cuál sigues?'); return panelConflicto(b, u); }
  titulo(cuenta.yo.apodo);
  b.innerHTML = `<p>${tag?.sucia ? 'Hay avances de este dispositivo que se subirán en un momento.' : 'Tu aventura está guardada en línea.'}</p>${ERR}<nav class="list"><button class="main" data-go="cerrar">Listo</button><button id="cambiar">Cambiar clave</button><button data-go="privacidad">Privacidad</button><button id="salir">Cerrar sesión</button><button class="link" id="borrar">Borrar mi perfil</button></nav>`;
  b.querySelector('#cambiar').onclick = () => cambiar(b); b.querySelector('#borrar').onclick = () => borrar(b);
  b.querySelector('#salir').onclick = async e => {
    const err = b.querySelector('.err'); e.target.disabled = true; if (u.g.mode === 'juego') u.g.persist();
    for (let i = 0; i < 40 && ocupado; i++) await new Promise(r => { setTimeout(r, 250); });
    const alDia = await subir();
    if (pendiente) return u.panel('conflicto');
    if (!alDia) { err.textContent = 'No pudimos subir tus últimos avances, así que no cerramos la sesión. Revisa tu internet y prueba otra vez.'; e.target.disabled = false; return; }
    try { await pedir('salir'); } catch (x) { err.textContent = x.message; e.target.disabled = false; return; }
    nube.quieto = true; olvidar(KEY); marcar(null); location.reload();
  };
}
export function panelConflicto(b, u) {
  if (!pendiente) return u.panel('perfil');
  const f = p => p ? `${Number(p.percent) || 0} % despierta y ${p.ecos?.length === 1 ? '1 Eco' : `${p.ecos?.length || 0} Ecos`}` : 'sin empezar';
  b.innerHTML = `<p>Hay una partida en este dispositivo y otra distinta en tu perfil. Solo puedes seguir con una; la otra se pierde.</p>${ERR}<nav class="list"><button class="main" id="enlinea">Seguir con la de mi perfil: ${f(pendiente.partida)}</button><button id="aqui">Seguir con la de este dispositivo: ${f(read(KEY))}</button></nav>`;
  b.querySelector('#enlinea').onclick = () => cargar(pendiente);
  b.querySelector('#aqui').onclick = async () => { marcar({ id: pendiente.id, rev: pendiente.rev, sucia: true }); pendiente = null; u.close(); if (await subir()) u.toast('Tu perfil ya tiene esta partida.', 'Listo'); };
}
export function panelPrivacidad(b) {
  b.innerHTML = `<p>Puedes jugar sin perfil. En ese caso, nada sale de tu dispositivo.</p><h3>Si creas un perfil, guardamos</h3><p>Tu apodo, tu partida (avance, personaje, melodía e inventos), tus puntos y tu equipo en la Copa, y una versión cifrada de tu clave y tu código que nadie puede leer.</p><h3>Lo que no pedimos</h3><p>Nombre, edad, correo, teléfono, fotos ni ubicación. No hay anuncios ni rastreadores.</p><h3>Qué ven los demás</h3><p>Nada, hasta que juegas en la Copa. Entonces tus puntos aparecen en la clasificación, que cualquiera puede ver. Tu apodo solo sale si lo permites, y puedes cambiar de idea cuando quieras. Si entras a un equipo, sus integrantes ven tu apodo. No hay chat ni mensajes entre jugadores.</p><h3>Dónde queda</h3><p>En servidores de Supabase y Vercel, en Estados Unidos. Para frenar a quien prueba claves ajenas, registramos los intentos con la dirección de internet cifrada y descartamos los registros de más de un día. Vercel puede conservar registros técnicos de las visitas por un tiempo corto.</p><h3>Borrarlo</h3><p>En Perfil, «Borrar mi perfil» elimina todo al instante.</p><nav class="list"><button class="main" data-go="${cuenta.yo ? 'perfil' : 'cerrar'}">Entendido</button></nav>`;
}
