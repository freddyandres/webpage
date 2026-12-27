import { THREE, S, U, cfg, saveCfg, save, wipe, lugar, cambiarMapa, paint, awakeAt, awakePercent, clamp, lerp, damp, halo, mesh, G, glowMat } from './core.js';
import { audio, initAudio, tickAudio, now, fx, grabar } from './audio.js';
import { Avatar, invento } from './avatar.js';
import { buildWorld, updateWorld, height, giantAwake, ECO_POS } from './world.js';
import { Jardin, Cuarto, Taller } from './activities.js';
import { VOCES, ECOS, INSIGNIAS } from './story.js';
import { UI } from './ui.js';
import { Aquora, Nexora, Solara, Obsyra } from './mundos.js';
import { Isla } from './isla.js';
import { abiertoMundo, VIAJES } from './cuentos.js';
import { iniciarCuenta } from './cuenta.js';
import { Copa } from './copa.js';
import { modeloBaul, rotuloBaul, abrirBaul } from './baules.js';
import { pistaDe } from './pistas.js';

const canvas = document.querySelector('#c');
let ren; try { ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { document.querySelector('#carga').textContent = 'Este dispositivo no puede mostrar gráficos 3D (WebGL). Prueba con otro navegador.'; throw new Error('sin WebGL'); }
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#a04fa8', 55, 230);
const cam = new THREE.PerspectiveCamera(58, 1, .1, 900);
const hemi = new THREE.HemisphereLight('#c9bcff', '#5a3a8a', 2.1); scene.add(hemi); const sun = new THREE.DirectionalLight('#ffc9b8', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .05; scene.add(sun, sun.target);
const lamp = new THREE.PointLight('#ffdf8a', 0, 16, 1.4); scene.add(lamp);

const lumia = new THREE.Group(); scene.add(lumia); const W = buildWorld(lumia), avatar = new Avatar(S.look); scene.add(avatar.root);
const P = new THREE.Vector3(S.pos[0], 0, S.pos[1]); P.y = height(P.x, P.z);
const pl = { vx: 0, vz: 0, vy: 0, ground: true, a: Math.PI, jumpBuf: 0, coyote: 0, steps: 0 }, look = { yaw: 0, pitch: .3, dist: 8.5 };
const game = { scene: lumia, raiz: scene, sitio: null, W, cam_: cam, mode: 'menu', act: null, room: false, busy: false };
const ui = game.ui = new UI(game), jardin = new Jardin(game), cuarto = game.cuarto = new Cuarto(game), taller = new Taller(game), copa = game.copa = new Copa(game);
let T = 0, compa = null, pct = S.percent, drain = 0, whale = null, whaleWait = 14, beat = 0, beats = [], saveT = 0, sinkT = 0, panel = null, camInit = false;
audio.onStep = (s, t) => { jardin.step(s, t); game.sitio?.paso(s, t); if (s % 2 === 0) beats.push(t); };

/* ---------- Utilidades de juego ---------- */
game.persist = () => { if (!S.started) return; if (!game.room && !copa.carrera && !game.sitio) S.pos = [P.x, P.z]; if (!save() && !S.nosave) { S.nosave = 1; ui.toast('Este navegador no permite guardar. Tu avance se perderá al cerrar.'); } pct = S.percent; ui.stat(game.sitio ? lugar.pct : pct, game.sitio); };
game.badge = k => { if (S.badges.includes(k)) return; S.badges.push(k); ui.toast(INSIGNIAS[k][1], 'Insignia: ' + INSIGNIAS[k][0]); };
game.teleport = (x, y, z, a) => { P.set(x, y, z); pl.vx = pl.vz = pl.vy = 0; pl.a = a; look.yaw = a + Math.PI; look.pitch = .3; camInit = false; };
game.mapPos = () => game.room ? { x: 30, z: -33, a: 0 } : { x: P.x, z: P.z, a: pl.a };
game.newCompa = () => { if (compa) scene.remove(compa); compa = null; if (S.compa) { compa = invento(S.compa); compa.scale.setScalar(.7); compa.position.set(P.x - 2, P.y, P.z); compa.visible = game.mode !== 'menu'; scene.add(compa); } };
game.quality = () => { const hi = cfg.calidad === 'alta'; ren.setPixelRatio(Math.min(devicePixelRatio || 1, hi ? 1.75 : 1)); ren.shadowMap.enabled = hi; sun.castShadow = hi; W.grass.count = hi ? 7000 : 2600; resize(); };
game.relook = g => { avatar.set(S.look); if (g) avatar.gesture(S.look.gesto); };
const burst = []; function sparkle(x, y, z, c, n = 14) { for (let i = 0; i < n; i++) { const h = halo(c, .9, .9); h.position.set(x, y, z); h.v = [(Math.random() - .5) * 7, 2 + Math.random() * 6, (Math.random() - .5) * 7]; h.life = 1.2; scene.add(h); burst.push(h); } }
const waves = []; const wake = (x, z, r) => waves.push({ x, z, r, t: 0 });

/* ---------- Viajes entre mundos ---------- */
const CLASES = { aquora: Aquora, nexora: Nexora, solara: Solara, obsyra: Obsyra, isla: Isla }, sitios = {}; let velo = 0;
game.pl = pl; game.cam = cam; game.wake = (...a) => wake(...a); game.sparkle = (...a) => sparkle(...a); game.giro = () => pl.a; game.mirar = p => { pl.a = Math.atan2(p.x - P.x, p.z - P.z); };
game.suelo = (x, z) => game.sitio ? game.sitio.alto(x, z) : height(x, z);
/** Cambia de mundo. Con quieto=true solo cambia el escenario (al volver al menú o entrar a la Copa). */
game.viajar = (id, quieto) => {
  if (!CLASES[id] || !abiertoMundo(S, id)) id = 'lumia'; const antes = lugar.id; if (antes === id) return; if (game.room) game.leaveRoom(true);
  if (game.sitio) { game.sitio.salir(); game.sitio.g.visible = false; } else if (S.started && !copa.carrera) S.pos = [P.x, P.z]; waves.length = 0; beats.length = 0;
  const s = game.sitio = id === 'lumia' ? null : sitios[id] ||= new CLASES[id](game); lumia.visible = !s; if (s) s.g.visible = true; cambiarMapa(id, s?.R); scene.fog.color.set(s ? s.niebla : '#a04fa8'); hemi.color.set(s ? s.luz[0] : '#c9bcff'); hemi.groundColor.set(s ? s.luz[1] : '#5a3a8a');
  if (id === 'isla') paint(0, 0, 40); if (!quieto) S.sitio = id; const [x, z] = s ? s.ini : S.pos; game.teleport(x, game.suelo(x, z), z, s ? Math.PI : pl.a); if (compa) compa.position.set(x - 2, P.y, z); audio.fuerza = 0; ui.pocket(); ui.action(null); current = null;
  if (quieto) return; audio.mode = id === 'lumia' ? 'mundo' : id; velo = 1; fx.voz(); ui.toast(VIAJES[id][2], VIAJES[id][0]); s?.entrar(); if (game.mode === 'juego') game.persist();
};
game.irIsla = () => { if (document.querySelector('#panel').open) ui.close(); if (game.mode === 'menu') { S.sitio = 'isla'; game.resume(); } else game.viajar('isla'); };

/* ---------- Entradas al juego ---------- */
game.toMenu = () => { if (copa.prueba) copa.exit(); if (game.act) game.act.exit(); if (game.room) game.leaveRoom(true); game.persist(); game.viajar('lumia', true); if (document.querySelector('#panel').open) document.querySelector('#panel').close(); panel = null; game.mode = 'menu'; audio.mode = 'menu'; drain = 0; U.uAll.value = 1; if (compa) compa.visible = false; ui.menu(true); };
/* ---------- Copa ---------- */
game.pos = () => P; game.camSalto = () => { camInit = false; const { c, d } = { c: [0, 63, 0], d: [0, .3, 1] }; ct.set(...c); cp.set(c[0], c[1] + 9, c[2] + 26 * d[2]); };
game.empezarActo = () => { pl.vx = pl.vz = 0; };
game.despertar = (x, z) => { sparkle(x, height(x, z) + 1.4, z, '#ffe27a', 16); if (S.started) wake(x, z, 9); };
game.prepararRuta = ([x, z], a) => { const antes = { x: P.x, y: P.y, z: P.z, a: pl.a, voz: S.pocket, menu: game.mode === 'menu' }; if (antes.menu) begin(true); S.pocket = null; ui.pocket(); game.teleport(x, height(x, z), z, a); return antes; };
game.volver = desde => { // de una prueba al lugar donde estaba la persona
  const v = copa.antes; copa.antes = null; game.busy = false; if (v) { S.pocket = v.voz; ui.pocket(); game.teleport(v.x, v.y, v.z, v.a); }
  camInit = false; if (desde === 'menu') { game.mode = 'menu'; audio.mode = 'menu'; drain = 0; U.uAll.value = 1; if (compa) compa.visible = false; ui.menu(true); } else { game.mode = 'juego'; audio.mode = 'mundo'; document.querySelector('#hud').hidden = false; } if (S.started) game.persist();
};
game.guardarPremio = () => save();
const zonaDe = () => { const d = (x, z) => Math.hypot(P.x - x, P.z - z); return d(0, 0) < 17 ? 'plaza' : d(-42, -4) < 20 ? 'jardin' : d(42, 14) < 19 ? 'taller' : d(30, -38) < 15 ? 'casa' : d(-36, 42) < 17 ? 'faro' : d(-22, -34) < 14 ? 'laguna' : 'campo'; };
const begin = soloLumia => { game.mode = 'juego'; audio.mode = 'mundo'; drain = 1; look.yaw = pl.a + Math.PI; camInit = false; if (compa) compa.visible = true; ui.menu(false); ui.pocket(); ui.stat(S.percent); if (soloLumia !== true && S.sitio !== 'lumia') game.viajar(S.sitio); };
game.newGame = () => S.started ? ui.panel('nuevo') : ui.panel('personaje');
game.startFresh = () => { wipe(); jardin.clear(); jardin.check(true); game.newCompa(); for (const v of W.voc) v.setVoice(v.home); W.ecos.forEach(g => { g.visible = false; }); W.lamp.material.color.set('#4a4170'); whale = null; W.whale.visible = false; whaleWait = 14; P.set(0, height(0, 24), 24); pl.a = Math.PI; pct = 0; ui.panel('personaje'); };
game.resume = () => { begin(); if (!game.sitio) ui.toast('Tu mundo te estaba esperando.'); };
async function intro() {
  S.started = true; P.set(0, height(0, 24), 24); pl.a = Math.PI; begin(); game.busy = true; paint(0, 24, 6); game.persist();
  await ui.say('', ['SAMSY WORLD era una canción cantada por cinco mundos.', 'Una noche se detuvo a mitad de un compás. Desde entonces todo espera, sin color.', 'Tú acabas de llegar. No recuerdas de dónde. Pero mira el suelo que pisas.']);
  game.busy = false; ui.toast(matchMedia('(pointer:coarse)').matches ? 'Mueve con el pulgar izquierdo. Gira la cámara con el derecho.' : 'WASD para moverte, espacio para saltar, E para actuar. Arrastra para girar.');
}
game.panelOpen = k => { panel = k; if (k === 'personaje') { ui.menuHidden = document.querySelector('#menu').hidden; document.querySelector('#menu').hidden = true; } };
game.panelClosed = () => { const k = panel; panel = null; if (audio.mode === 'copa' || (['silencio', 'acertijo'].includes(audio.mode) && k === 'reto')) audio.mode = game.mode === 'menu' ? 'menu' : game.sitio?.id || (game.room ? 'cuarto' : 'mundo'); if (k === 'reto') audio.fuerza = 0; game.deEspaldas = false; cam.clearViewOffset(); if (k === 'personaje') { game.persistLook(); if (game.mode === 'menu' && !S.started) return void intro(); if (game.mode === 'menu') ui.menu(true); } };
game.persistLook = () => { if (S.started) game.persist(); };
game.leaveActivity = () => { game.act = null; camInit = false; document.querySelector('#hud').hidden = false; game.persist(); };
const enterAct = a => { game.act = a; pl.vx = pl.vz = 0; document.querySelector('#hud').hidden = true; a.enter(); };
game.leaveRoom = quiet => { cuarto.exit(); game.room = false; ui.pocket(); game.persist(); if (!quiet) ui.toast('La casa sigue aquí cuando quieras volver.'); };

game.finishActivity = async k => {
  fx.triunfo(); S.done[k] = 1; game.busy = true;
  if (k === 'jardin') { if (game.act) game.act.exit(); wake(-42, -4, 27); sparkle(-42, 4, -12, '#ffe27a', 24); await ui.say('Tula', ['¡La campana! ¡Abrió los ojos! Bueno, no tiene ojos. Pero me entiendes.', 'El jardín ahora es tuyo. Lo que siembres sonará en toda Lumia, estés donde estés.', 'Escucha el cielo. Cuando algo canta aquí abajo, a veces algo contesta allá arriba.']); whaleWait = 6; }
  if (k === 'casa') { cuarto.exit(); game.room = false; ui.pocket(); wake(30, -38, 27); sparkle(30, 4, -34, '#5cc8ff', 24); await ui.say('La Habitación Imposible', ['«Entraste preguntando cómo salir.»', '«Saliste sabiendo cómo escucha cada cosa. Te presto mi nota más grave: la oirás bajo la música.»', '«Allá afuera también hay cosas que cambian de voz. Prueba a llevarte el sueño de un gigante.»']); }
  if (k === 'taller') { if (game.act) game.act.exit(); wake(42, 14, 27); sparkle(50, 5, 20, '#ffe27a', 24); await ui.say('Ovo', ['¡Cruzó! ¡Cruzó y encendió la lámpara! ¡Rodaría en círculos si no estuviera ya rodando en círculos!', { luz: 'Tiene corazón de luz: a su lado, tus pasos despertarán más terreno.', tambor: 'Tiene corazón de tambor: le pondrá ritmo a toda Lumia. Los Luminos no podrán quedarse quietos.', iman: 'Tiene corazón de imán: tira hacia los Ecos escondidos. Fíjate hacia dónde se inclina.' }[S.compa.corazon], 'Es tuyo. Y si quieres otro, hay once maneras de cruzar. Yo solo conozco cuatro.']); }
  game.badge(k); if (S.done.jardin && S.done.casa && S.done.taller && S.quest < 2) { S.quest = 2; ui.toast('Las tres voces ya suenan. Vuelve al Diapasón.', 'Algo vibra en la plaza'); } game.busy = false; game.persist();
};

/* ---------- Conversaciones ---------- */
const nDone = () => Object.keys(S.done).length;
async function talk(n) {
  game.busy = true; const g = W.npcs[n]; g.rotation.y = Math.atan2(P.x - g.position.x, P.z - g.position.z); pl.a = Math.atan2(g.position.x - P.x, g.position.z - P.z);
  if (n === 'Nim') {
    if (S.quest === 0) {
      const c = await ui.say('Nim', ['¡No pises ah…! Espera. Písalo. ¡Písalo otra vez!', 'Tus pasos devuelven el color. Llevo toda la Pausa dibujando este mapa en gris.', 'Soy Nim. Dibujo lugares, incluso los que aún no existen. ¿Quién eres tú?'], ['No lo recuerdo', 'Alguien que pasaba por aquí']);
      await ui.say('Nim', [c ? '¿Que pasabas? Nadie pasa por Lumia desde que se detuvo la canción. Me gusta tu misterio.' : 'Mejor. Así te dibujo sin prejuicios.', 'El Diapasón de la plaza necesita tres voces para vibrar: la del Jardín, la de la Habitación Imposible y la del Taller. Ve en el orden que quieras.', 'Y un secreto de cartógrafo: aquí cada cosa tiene una voz. Si ves un cristal girando sobre algo, puedes llevarte su voz. Solo una a la vez.', 'La voz que lleves te cambia a ti también. Te anoté todo en el mapa.']);
      S.quest = 1; wake(0, 12, 16); game.badge('paso');
    } else if (S.quest === 1) await ui.say('Nim', [`Ya suenan ${nDone()} de tres voces. El mapa se está poniendo bonito.`, ['En el oeste está el Jardín, al noreste la casa que está de cabeza, y al este el Taller de Ovo.', 'La laguna esconde un pez globo. Quien se lleva su voz salta como si pesara la mitad.', 'Dicen que al norte duerme un gigante. Dicen también que nadie ha probado a quitarle el sueño.'][nDone() % 3]]);
    else if (S.quest === 2) await ui.say('Nim', ['¿Lo oyes? El Diapasón. ¡Ve, ve, ve!']);
    else await ui.say('Nim', [S.choice === 'cantar' ? 'Le cantaste a otro mundo y el cielo se puso rosado. Tuve que comprar más tinta.' : 'Te quedaste en silencio y el cielo contestó en azul. Nunca había dibujado un silencio.', `Llevas ${pct} % de Lumia despierta y ${S.ecos.length} Ecos. Lo que falta también quiere que lo pises.`]);
  }
  if (n === 'Tula') { if (S.done.jardin) await ui.say('Tula', ['¡Cambia la melodía cuando quieras! A mis hojas les aburre lo mismo de siempre.', 'Los juncos de atrás susurran. Hay una estatua muy sorda al oeste que agradecería oírlos.']); else await ui.say('Tula', ['Hola, cariño. No te fijes en mi pelo, hoy amaneció con pulgones.', 'La campana se durmió tarareando algo, siempre igual. Los anillos te muestran dónde va cada nota.', 'Párate junto a la tierra y siembra lo que oigas. El rombo de cada columna se enciende cuando está bien.']); }
  if (n === 'Ovo') { if (S.done.taller) await ui.say('Ovo', [`Vas por ${S.inventos.length} de once. ${S.inventos.length >= 11 ? '¡Todos! ¡Ahora tú me enseñas a mí!' : 'Una piedra también puede cruzar, ¿sabes? Solo hay que preguntarle cómo.'}`]); else await ui.say('Ovo', ['¡Cuidado con la rueda! La mía. Solo tengo una.', 'Quiero encender la lámpara del final de la pista. Hay una grieta, un vendaval y un túnel oscurísimo.', 'No busco el invento correcto. Hay varios. Busco uno que tenga sus propias razones para llegar.']); }
  if (n === 'Sereno') {
    if (S.ecos.length >= 5 && !S.seen.corona) { S.seen.corona = 1; await ui.say('Sereno', ['Cinco Ecos. Entonces ya sospechas lo mismo que yo.', 'Nadie rompió la canción. Se calló. Y uno solo se calla así cuando quiere oír a alguien.', 'Toma. Era de mi otra mitad. Le queda mejor a quien camina.']); S.look.acc = 'corona'; game.relook(); fx.eco(); ui.toast('Ya la llevas puesta. Cámbiala en Personaje.', 'Corona lunar'); }
    else await ui.say('Sereno', S.seen.corona ? ['Sigo alumbrando hacia Obsyra. Es de buena educación, por si alguien vuelve de noche.'] : ['Buenas noches. O tardes. Aquí el sol lleva una Pausa entera a punto de irse.', 'Hay diez Ecos en Lumia: trozos de lo que pasó aquella noche. Tráeme cinco y te diré lo que creo.', 'Llévate la voz de mi farol si vas a donde haya sombra. En el este hay una que no debería estar.']);
  }
  game.busy = false; game.persist();
}
async function finale() {
  game.busy = true; pl.a = Math.PI; const c = await ui.say('El Diapasón', ['Las tres voces suenan juntas. El metal tiembla y, muy lejos, algo del color del agua se detiene a escuchar.', 'Nim susurra: «Es Aquora. Está esperando que hagas algo. ¿Qué le enviamos?»'], ['Cantarle tu melodía', 'Guardar silencio y escuchar']);
  S.choice = c ? 'escuchar' : 'cantar'; S.quest = 3; aurora(); wake(0, 0, 34); fx.triunfo(); for (let i = 0; i < 3; i++) sparkle(0, 8, 0, ['#ff5fa8', '#5cc8ff', '#ffe27a'][i], 14);
  await ui.say('', c ? ['Callas. Y en el hueco que dejas, alguien canta una nota que no es de Lumia.', 'No viene de Aquora. Viene de más atrás: de Obsyra, el mundo oscuro. Y pronuncia algo parecido a tu nombre.'] : ['Tu melodía sale disparada. Un segundo después regresa, cambiada: alguien le añadió una nota.', 'La nota nueva encaja a la perfección. Como si quien la añadió te conociera desde siempre.']);
  game.badge('portal'); game.busy = false; game.persist();
}
async function portal() { if (S.mundos.aquora) return ui.panel('viajar'); game.busy = true; await ui.say('Portal de Aquora', ['Metes la mano. El agua está tibia y al otro lado hay luces de una ciudad.', 'Nim te grita desde la plaza: «¡Tráeme un dibujo! ¡O dos!».']); if (S.quest < 4) S.quest = 4; game.busy = false; game.persist(); game.viajar('aquora'); }
function aurora() { W.aur.value = S.choice ? 1 : .15; W.aurora.value.set(S.choice === 'escuchar' ? '#38c8ff' : '#ff5fa8'); }

/* ---------- Voces ---------- */
function swap(v) {
  const a = S.pocket; S.pocket = v.voice; v.setVoice(a); if (!game.room) S.voices[v.id] = a; fx.voz(); ui.pocket(); const p = v.root.getWorldPosition(new THREE.Vector3()); sparkle(p.x, p.y + 1.6, p.z, VOCES[a || S.pocket].c, 8);
  if (!S.seen.voz) { S.seen.voz = 1; ui.toast('Déjala en otra cosa y mira qué pasa. O toca la voz para devolverla.', 'Llevas una voz contigo'); }
  if (v === W.giantV && a && S.pocket === 'duerme') { game.badge('gigante'); wake(-8, -58, 20); } else if (v === W.giantV && giantAwake(W)) { game.badge('gigante'); wake(-8, -58, 20); ui.toast('Bostezo abre los ojos, se estira y se corre a un lado.'); }
  if (!game.room) game.persist();
}
document.querySelector('#voz').onclick = () => { if (!S.pocket || game.busy) return; if (game.room) { cuarto.reset(); S.pocket = null; ui.toast('La habitación vuelve a empezar.'); } else { S.pocket = null; S.voices = {}; for (const v of W.voc) v.setVoice(v.home); ui.toast('Cada voz volvió a su lugar.'); game.persist(); } ui.pocket(); };
function interaction() {
  if (game.busy || game.act || panel || copa.carrera) return null;
  if (game.sitio) return pl.ground ? game.sitio.inter() : null;
  if (game.room) { const v = cuarto.inter(P); return v?.act ? v : v ? vlabel(v) : null; }
  const near = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r;
  for (const n in W.npcs) { const g = W.npcs[n].position; if (near(g.x, g.z, 2.6) && Math.abs(P.y - g.y) < 2.5) return { label: 'Hablar con ' + n, act: () => talk(n) }; }
  if (near(9, 15.5, 2.6)) return { label: rotuloBaul('lumia'), act: () => abrirBaul(game, 'lumia') };
  if (near(-6.5, 11.5, 2.8)) return { label: 'Copa de Lumia', act: () => ui.panel('campeonatos') };
  if (near(-42, -4, 11.5) && Math.abs(P.x + 42) < 10.4 && Math.abs(P.z + 4) < 8) return { label: S.done.jardin ? 'Componer' : 'Sembrar melodía', act: () => enterAct(jardin) };
  if (near(30, -35.4, 3)) return { label: 'Entrar a la casa', act: () => { game.persist(); game.room = true; cuarto.enter(); ui.pocket(); if (!S.done.casa) ui.toast('La salida está arriba, tras la reja. Cada objeto tiene una voz: intercámbialas.', 'La Habitación Imposible'); } };
  if (Math.abs(P.x - 42) < 11 && Math.abs(P.z - 20) < 4.5) return { label: 'Inventar', act: () => enterAct(taller) };
  if (S.quest === 2 && near(0, 0, 6)) return { label: 'Tocar el Diapasón', act: finale };
  if (S.quest >= 3 && near(0, -11.5, 3.6)) return { label: 'Cruzar el portal', act: portal };
  if (near(W.statue.x, W.statue.z, 3.2) && !S.seen.estatua) return S.pocket === 'susurra' ? { label: 'Contarle un secreto', act: () => { S.seen.estatua = 1; wake(-60, -22, 14); fx.eco(); ui.toast('La estatua sonríe. Llevaba siglos esperando que alguien no le gritara.'); } } : { label: 'Hablarle a la estatua', act: () => ui.toast('Le hablas y no te oye. Tal vez hablas demasiado fuerte.') };
  let b = null, d = 9; for (const v of W.voc) { const p = v.root.position, q = Math.hypot(P.x - p.x, P.z - p.z); if (q < v.r && q < d && Math.abs(P.y - p.y) < 3) { d = q; b = v; } } return b ? vlabel(b) : null;
}
const vlabel = v => { const a = VOCES[S.pocket]?.n, b = VOCES[v.voice]?.n; if (!a && !b) return null; return { label: a && b ? `Cambiar ${a} por ${b}` : a ? `Dar ${a} · ${v.name}` : `Tomar ${b} · ${v.name}`, act: () => swap(v) }; };

const baulLumia = modeloBaul(); baulLumia.position.set(9, height(9, 15.5), 15.5); baulLumia.rotation.y = -.6; lumia.add(baulLumia); W.cols.push({ x: 9, z: 15.5, r: .95, top: height(9, 15.5) + 1.1, bottom: -9 });

/* ---------- Controles ---------- */
const keys = {}, joy = { x: 0, y: 0, id: null }, ptr = new Map(), stick = document.querySelector('#joy'); let current = null;
const act = () => { if (current && !game.busy) { const c = current; current = null; c.act(); } }, jump = () => { pl.jumpBuf = .14; };
const gesture = () => { if (game.mode !== 'juego' || game.busy || game.act) return; avatar.gesture(S.look.gesto); let n = 0; if (!game.sitio) W.lum.forEach(g => { if (g.wake > .5 && Math.hypot(g.position.x - P.x, g.position.z - P.z) < 9) { g.echo = 2.2; n++; } }); fx.eco(); if (n) { game.badge('coro'); } };
addEventListener('keydown', e => { initAudio(); if (e.target.closest?.('input,dialog,#dlg,#menu,#activity') || e.metaKey || e.ctrlKey) return; if (game.mode !== 'juego' || panel || game.busy || game.act) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); keys[e.code] = true; if (e.repeat) return; if (e.code === 'Space') jump(); if (e.code === 'KeyE' || e.code === 'Enter') act(); if (e.code === 'KeyG') gesture(); if (e.code === 'KeyM') ui.panel('mapa'); if (e.code === 'KeyQ') usar(); if (e.code === 'KeyH') pista(); });
/* La pista cuenta más cada vez que se pide y deja la brújula apuntando al lugar. */
let ayuda = { k: null, n: 0, p: null };
const pista = () => { if (game.mode !== 'juego' || game.busy || panel || game.act || copa.carrera) return; const [k, l, p] = pistaDe(game, P); if (ayuda.k !== k) ayuda = { k, n: 0 }; ayuda.p = p || null; ayuda.meta = ui.gt; const i = Math.min(ayuda.n++, l.length - 1); fx.voz(); ui.toast(l[i] + (i < l.length - 1 ? ' Toca otra vez si quieres saber más.' : ''), 'Pista', 9000); };
document.querySelector('#pista').onclick = pista;
const usar = () => { if (game.sitio?.util() && !game.busy && !panel && game.mode === 'juego') game.sitio.usar(); }; document.querySelector('#util').onclick = usar;
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('pointerdown', initAudio, true); addEventListener('pointerup', initAudio, true);
canvas.addEventListener('pointerdown', e => {
  if (game.act) { if (game.act.tap) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); game.act.tap(r.ray); } return; } if (game.mode !== 'juego') return; try { canvas.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ }
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); } else ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { let x = (e.clientX - joy.ox) / 52, y = (e.clientY - joy.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; stick.firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
  else if (ptr.has(e.pointerId)) { const p = ptr.get(e.pointerId), k = cfg.camara * (e.pointerType === 'mouse' ? .005 : .0075); look.yaw -= (e.clientX - p[0]) * k; look.pitch = clamp(look.pitch + (e.clientY - p[1]) * k * .8, -.35, 1.25); ptr.set(e.pointerId, [e.clientX, e.clientY]); }
});
const up = e => { ptr.delete(e.pointerId); if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; stick.firstElementChild.style.transform = ''; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { look.dist = clamp(look.dist + e.deltaY * .008, 4, 15); }, { passive: true }); canvas.addEventListener('contextmenu', e => e.preventDefault());
document.querySelector('#act').onclick = act; document.querySelector('#jump').addEventListener('pointerdown', e => { e.preventDefault(); if (!game.busy) jump(); }); document.querySelector('#gest').onclick = gesture;

/* ---------- Movimiento ---------- */
function move(dt) {
  const st = game.sitio, v = st ? null : S.pocket, stop = game.busy || panel || game.mode !== 'juego' || game.act; let ix = joy.x, iy = joy.y;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyW || keys.ArrowUp) iy -= 1; if (keys.KeyS || keys.ArrowDown) iy += 1; if (stop) ix = iy = 0;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } const sp = v === 'duerme' ? 3.4 : v === 'pesa' ? 5 : st?.nada ? 5 : 6.6, s = Math.sin(look.yaw), c = Math.cos(look.yaw), tx = (ix * c + iy * s) * sp, tz = (iy * c - ix * s) * sp, k = pl.ground ? 12 : 5;
  pl.vx = damp(pl.vx, tx, k, dt); pl.vz = damp(pl.vz, tz, k, dt); if (l > .1) { const a = Math.atan2(tx, tz), d = Math.atan2(Math.sin(a - pl.a), Math.cos(a - pl.a)); pl.a += d * Math.min(1, dt * 12); if (!ptr.size && Math.abs(ix) > .2 && joy.id !== null) look.yaw -= ix * dt * .7; }
  const g = v === 'flota' ? 9 : 20; pl.jumpBuf -= dt; pl.coyote = pl.ground ? .1 : pl.coyote - dt;
  if (pl.jumpBuf > 0 && pl.coyote > 0 && !stop) { pl.vy = v === 'flota' ? 7.75 : v === 'pesa' ? 5 : 7.9; pl.ground = false; pl.coyote = pl.jumpBuf = 0; fx.salto(); }
  pl.vy = Math.max(pl.vy - g * dt, v === 'flota' ? -5 : -22); P.x += pl.vx * dt; P.z += pl.vz * dt; const oy = P.y; P.y += pl.vy * dt;
  if (game.room) { P.x = clamp(P.x, 593.3, 606.7); P.z = clamp(P.z, 593.3, 606.6); } else { const r = Math.hypot(P.x, P.z), R = st ? st.R - 1 : 73; if (r > R) { P.x *= R / r; P.z *= R / r; } }
  let gy = game.room ? 0 : game.suelo(P.x, P.z), hit = null; pl.plate = false;
  for (const o of game.room ? cuarto.cols : st ? st.cols : W.cols) {
    if (o.off) continue; let dx = P.x - o.x, dz = P.z - o.z, R = .36;
    if (o.box) { if (Math.abs(dx) > o.hw + R || Math.abs(dz) > o.hd + R) continue; } else if (dx * dx + dz * dz > (o.r + R) ** 2) continue;
    if (P.y + 1.5 < o.bottom) continue;
    if (Math.max(P.y, oy) >= o.top - .42) { const inn = o.box ? Math.abs(dx) < o.hw + .1 && Math.abs(dz) < o.hd + .1 : dx * dx + dz * dz < (o.r + .05) ** 2; if (inn && o.top > gy) { gy = o.top; hit = o; } continue; }
    if (o.bottom > P.y + .4 && pl.vy > 0) { continue; }
    if (o.box) { const px = o.hw + R - Math.abs(dx), pz = o.hd + R - Math.abs(dz); if (px < pz) P.x += px * Math.sign(dx || 1); else P.z += pz * Math.sign(dz || 1); } else { const d = Math.hypot(dx, dz) || .01, f = (o.r + R) / d; P.x = o.x + dx * f; P.z = o.z + dz * f; }
  }
  const was = pl.ground; if (P.y <= gy || (was && pl.vy <= 0 && P.y - gy < .4)) {
    P.y = gy; if (hit?.bounce !== undefined && pl.vy < 1 && !stop) { pl.vy = v === 'pesa' ? 9 : v === 'flota' ? 12 : 16.5; pl.ground = false; pl.coyote = 0; fx.boing(hit.bounce); hit.mesh.scale.y = .45; P.y = hit.top + .05; } else { pl.vy = 0; pl.ground = true; pl.plate = hit === W.plateCol; }
  } else pl.ground = false;
  const sp2 = Math.hypot(pl.vx, pl.vz); avatar.root.position.copy(P); avatar.root.rotation.y = pl.a; avatar.update(dt, { speed: sp2, air: !pl.ground, vy: pl.vy, sleepy: v === 'duerme' });
  if (!game.room && game.mode === 'juego') { pl.steps += sp2 * dt; if (S.started && (sp2 > .5 || pl.steps === 0)) paint(P.x, P.z, S.compa?.corazon === 'luz' ? 8.5 : 5); }
}

/* ---------- Mundo vivo ---------- */
const ecoOn = i => !S.ecos.includes(i) && (i < 5 || !!S.seen[['losa', 'sombra', 'estatua', 'gigante', 'ballena'][i - 5]]);
function living(dt) {
  if (!game.sitio) {
  if (pl.plate && S.pocket === 'pesa' && !S.seen.losa) { sinkT += dt; W.plate.position.y -= dt * .3; W.plateCol.top -= dt * .3; if (sinkT > 1.4) { S.seen.losa = 1; wake(12, -58, 12); fx.eco(); ui.toast('La losa cede bajo tu peso y suelta lo que guardaba.'); } }
  if (!S.seen.sombra && S.pocket === 'brilla' && Math.hypot(P.x - W.shadow.position.x, P.z - W.shadow.position.z) < 5) { S.seen.sombra = 1; wake(58, -24, 14); fx.eco(); ui.toast('La sombra se aparta, casi con timidez.'); }
  W.shadowCol.off = !!S.seen.sombra; W.shadow.scale.setScalar(Math.max(.001, damp(W.shadow.scale.x, S.seen.sombra ? 0 : 1 + Math.sin(T * 2) * .03, 2, dt)));
  if (giantAwake(W)) S.seen.gigante = 1;
  W.ecos.forEach((g, i) => { g.visible = ecoOn(i); if (g.visible && !copa.carrera && Math.hypot(g.position.x - P.x, g.position.z - P.z) < 1.7 && Math.abs(g.position.y - P.y - .8) < 2) { S.ecos.push(i); fx.eco(); sparkle(g.position.x, g.position.y, g.position.z, '#ff9ad5', 18); wake(g.position.x, g.position.z, 11); game.busy = true; ui.say('Eco: ' + ECOS[i][0].toLowerCase(), [ECOS[i][1]]).then(() => { game.busy = false; if (S.ecos.length === 5 && !S.seen.corona) ui.toast('Sereno querrá oír esto. Está en el faro.', 'Cinco Ecos'); if (S.ecos.length === 10) game.badge('ecos'); game.persist(); }); } });
  // la ballena aparece cuando el jardín canta
  if (S.done.jardin && !whale && !game.busy) { whaleWait -= dt; if (whaleWait < 0) { whale = { t: 0 }; W.whale.visible = true; if (!S.seen.ballena) ui.toast('Mira al cielo: algo enorme viene tarareando tu melodía.'); } }
  if (whale) { whale.t += dt; const u = whale.t / 42, x = -120 + u * 240, z = 34 + Math.sin(u * 5) * 8; W.whale.position.set(x, 27 + Math.sin(T * .8) * 2, z); W.whale.rotation.set(0, Math.sin(u * 5 + 1) * -.15, Math.sin(T * .8) * .07); if (x > 6 && !S.seen.ballena) { S.seen.ballena = 1; ui.toast('La ballena soltó algo al sur de la plaza.'); W.ecos[9].base += 0; sparkle(6, 6, 36, '#ff9ad5', 20); } if (u > 1) { whale = null; W.whale.visible = false; whaleWait = 170; } }
  }
  if (compa && !game.room) { // el invento sigue al jugador; el imán se inclina hacia el Eco más cercano
    let a = pl.a + 2.4, r = 1.9; if (S.compa.corazon === 'iman') { let b = null, d = 1e9; (game.sitio || W).ecos.forEach((g, i) => { if (game.sitio ? g.visible : ecoOn(i)) { const q = Math.hypot(g.position.x - P.x, g.position.z - P.z); if (q < d) { d = q; b = g; } } }); if (b) { a = Math.atan2(b.position.x - P.x, b.position.z - P.z); r = 2.3; } }
    const c = compa.position, tx = P.x + Math.sin(a) * r, tz = P.z + Math.cos(a) * r, ox = c.x, oz = c.z; if (Math.hypot(c.x - P.x, c.z - P.z) > 25) c.set(tx, P.y, tz); c.x = damp(c.x, tx, 3, dt); c.z = damp(c.z, tz, 3, dt); const v = Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, .001); c.y = damp(c.y, Math.max(game.suelo(c.x, c.z), P.y - .2) + (S.compa.paso === 'alas' ? 1.1 : 0) + (S.compa.cuerpo === 'resorte' ? Math.abs(Math.sin(T * 6)) * .3 : 0), 10, dt); if (v > .4) compa.rotation.y = Math.atan2(-(c.z - oz), c.x - ox); else if (S.compa.corazon === 'iman') compa.rotation.y = Math.atan2(-Math.cos(a), Math.sin(a)); compa.tick(T, v * .4);
  }
}
const GOALS = [['Habla con Nim, en la plaza', [3.2, 15]], null, ['Vuelve al Diapasón', [0, 0]], ['Cruza el portal', [0, -11.5]], ['Viaja por el portal', [0, -11.5]]];
function goal() {
  if (copa.carrera) { const c = copa.cerca(P); ui.goal('Luz más cercana'); if (!c) return ui.compass(null); const dx = c[0] - P.x, dz = c[1] - P.z; return ui.compass(Math.atan2(dx * Math.cos(look.yaw) - dz * Math.sin(look.yaw), -(dx * Math.sin(look.yaw) + dz * Math.cos(look.yaw))), Math.hypot(dx, dz)); }
  if (game.sitio) { const [t, p0] = game.sitio.meta(), p = ayuda.p && ayuda.meta === t ? ayuda.p : p0; ui.goal(t); if (!p) return ui.compass(null); const dx = p[0] - P.x, dz = p[1] - P.z; return ui.compass(Math.atan2(dx * Math.cos(look.yaw) - dz * Math.sin(look.yaw), -(dx * Math.sin(look.yaw) + dz * Math.cos(look.yaw))), Math.hypot(dx, dz)); }
  if (game.room) { ui.goal(S.done.casa ? 'Juega con las voces' : 'Encuentra cómo salir por arriba'); return ui.compass(null); } let g = GOALS[S.quest];
  if (S.quest === 1) g = [['jardin', 'Escucha el jardín de Tula', [-33, 2]], ['taller', 'Visita el Taller de Ovo', [36, 14]], ['casa', 'Entra a la casa que está al revés', [30, -34]]].filter(q => !S.done[q[0]]).map(q => [q[1], q[2], Math.hypot(P.x - q[2][0], P.z - q[2][1])]).sort((a, b) => a[2] - b[2])[0] || GOALS[2];
  ui.goal(g[0]); if (!g[1]) return ui.compass(null); const dx = g[1][0] - P.x, dz = g[1][1] - P.z; ui.compass(Math.atan2(dx * Math.cos(look.yaw) - dz * Math.sin(look.yaw), -(dx * Math.sin(look.yaw) + dz * Math.cos(look.yaw))), Math.hypot(dx, dz));
}

/* ---------- Cámara ---------- */
const cp = new THREE.Vector3(), ct = new THREE.Vector3(), tp = new THREE.Vector3(), tt = new THREE.Vector3();
function camera(dt) {
  const as = innerWidth / innerHeight, tv = Math.tan(cam.fov * Math.PI / 360); let k = 9;
  if (panel === 'personaje') { const f = pl.a, land = as > 1, giroP = game.deEspaldas ? 2.75 : .25; tt.set(P.x, P.y + 1.05, P.z); const d = land ? 4.4 : 5.4; tp.set(P.x + Math.sin(f + giroP) * d, P.y + 1.35, P.z + Math.cos(f + giroP) * d); const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, land ? -w * .24 : 0, land ? 0 : h * .25, w, h); k = 6; }
  else if (game.mode === 'menu' && !game.act) { const a = T * .035 + .55; tp.set(Math.sin(a) * 33, 14, Math.cos(a) * 33); tt.set(0, 7.5, 0); const land = as > 1; cam.setViewOffset(innerWidth, innerHeight, land ? -innerWidth * .16 : 0, land ? 0 : innerHeight * .16, innerWidth, innerHeight); k = 4; }
  else if (game.act) { const { c, w, h, d } = game.act.cam(), n = new THREE.Vector3(...d).normalize(), ui = document.querySelector('#activity').offsetHeight / innerHeight, fr = Math.max(.35, 1 - ui - .06), z = Math.max(w / 2 / (tv * as), h / 2 / tv / fr); tt.set(...c); tp.copy(tt).addScaledVector(n, z); cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * ui * .5, innerWidth, innerHeight); k = 4; }
  else { cam.clearViewOffset(); const d = (game.room ? 6.5 : look.dist) * (as < 1 ? 1.12 : 1), cy = Math.cos(look.pitch); tt.set(P.x, P.y + 1.5, P.z); tp.set(P.x + Math.sin(look.yaw) * cy * d, P.y + 1.5 + Math.sin(look.pitch) * d, P.z + Math.cos(look.yaw) * cy * d); if (game.room) { tp.x = clamp(tp.x, 593.1, 606.9); tp.z = clamp(tp.z, 593.2, 606.75); tp.y = clamp(tp.y, .5, 9.5); } else tp.y = Math.max(tp.y, game.suelo(tp.x, tp.z) + (game.sitio?.nada ? 1.4 : .5)); k = 14; if (!camInit) { cp.copy(tp); ct.copy(tt); } camInit = true; }
  cp.x = damp(cp.x, tp.x, k, dt); cp.y = damp(cp.y, tp.y, k, dt); cp.z = damp(cp.z, tp.z, k, dt); ct.x = damp(ct.x, tt.x, k, dt); ct.y = damp(ct.y, tt.y, k, dt); ct.z = damp(ct.z, tt.z, k, dt); cam.position.copy(cp); cam.lookAt(ct);
}
function resize() { ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', resize);

/* ---------- Bucle ---------- */
function step(dt) {
  T += dt; U.uTime.value = T; const t = now(); while (beats.length && beats[0] <= t) { beats.shift(); beat = 1; } beat = Math.max(0, beat - dt * 2.6); U.uBeat.value = beat;
  if (drain) { U.uAll.value = Math.max(0, U.uAll.value - dt * .45); if (!U.uAll.value) drain = 0; }
  for (let i = waves.length; i--;) { const w = waves[i]; w.t += dt; paint(w.x, w.z, Math.min(1, w.t / 2.2) * w.r); if (w.t > 2.2) waves.splice(i, 1); }
  for (let i = burst.length; i--;) { const h = burst[i]; h.life -= dt; h.v[1] -= dt * 9; h.position.x += h.v[0] * dt; h.position.y += h.v[1] * dt; h.position.z += h.v[2] * dt; h.material.opacity = h.life / 1.2; if (h.life <= 0) { scene.remove(h); h.material.dispose(); burst.splice(i, 1); } }
  copa.tick(dt, T); if (!game.sitio) baulLumia.mover('lumia', T); move(dt); if (game.mode === 'juego' && !panel) { if (game.sitio) { ui.util(game.sitio.util()); audio.fuerza = game.sitio.hechos / 3; } else { ui.util(null); audio.zona = zonaDe(); } living(dt); goal(); current = interaction(); ui.action(current?.label || null); } else { ui.action(null); ui.util(null); }
  if (game.sitio) game.sitio.tick(dt, T, beat); else { updateWorld(W, dt, T, beat, P); jardin.update(dt); cuarto.update(dt); taller.update(dt, T); }
  if (velo > 0) { velo -= dt * 1.4; } document.querySelector('#velo').style.opacity = Math.max(0, velo); avatar.root.visible = !game.act; if (compa) compa.visible = !game.act && !game.room && !copa.carrera && game.mode === 'juego'; lamp.position.set(P.x, P.y + 1.8, P.z); lamp.intensity = damp(lamp.intensity, game.sitio ? (game.sitio.id === 'obsyra' ? 26 : 0) : S.pocket === 'brilla' ? 40 : 0, 5, dt);
  sun.target.position.copy(P); sun.position.set(P.x - 34, P.y + 38, P.z - 6); if (game.mode === 'menu') { sun.target.position.set(0, 0, 0); sun.position.set(-34, 38, -6); }
  if (game.mode === 'juego') { saveT += dt; if (saveT > 8 && !panel && !copa.carrera) { saveT = 0; const o = pct; game.persist(); if (!game.sitio && pct >= 60 && o < 60) game.badge('mundo'); } }
}
let last = 0, slow = 0, frames = 0;
function loop(t) { const raw = (t - last) / 1000 || .016; last = t; let dt = Math.min(raw, .1); tickAudio(); for (; dt > 0; dt -= .034) step(Math.min(dt, .034)); camera(Math.min(raw, .1)); ren.render(scene, cam); if (cfg.calidad === 'alta' && !cfg.auto && raw < 1 && ++frames > 30) { slow = raw > .045 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70) { cfg.calidad = 'baja'; cfg.auto = 1; saveCfg(); game.quality(); } } }
addEventListener('pagehide', () => { if (S.started && game.mode === 'juego') game.persist(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && S.started && game.mode === 'juego') game.persist(); });

aurora(); game.newCompa(); if (S.seen.losa) W.plate.position.y -= .42, W.plateCol.top -= .42; if (S.seen.sombra) W.shadow.scale.setScalar(.001);
game.quality(); ui.menu(true); { const a = .55; cp.set(Math.sin(a) * 40, 14, Math.cos(a) * 40); ct.set(0, 7.5, 0); }
document.querySelector('#carga').remove(); ren.setAnimationLoop(loop);
iniciarCuenta(ui);
if (location.hash === '#prueba') window.vyora = { game, S, P, pl, look, W, ui, jardin, cuarto, taller, copa, grabar, audio, lugar, usar: () => usar(), act: () => act(), label: () => current?.label, sim: s => { for (; s > 0; s -= .03) step(.03); }, keys, jump, cfg, info: () => ren.info.render };
