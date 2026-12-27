// La partitura de SAMSY WORLD: qué suena en cada paso. Función pura, sin sonido, para poder probarla.
export const NOTES = [261.63, 293.66, 329.63, 392, 440];
export const STEP = .3;
/** Duración de cada paso (corchea) según el momento. */
export const PASO = { copa: .22, taller: .25, ruta: .19, aquora: .34, nexora: .26, solara: .27, obsyra: .42, isla: .32, cancion: .28, acertijo: .3 };
const f = m => 440 * 2 ** ((m - 69) / 12);
/** Grado pentatónico: 0 = do central, 5 = do de la octava siguiente. */
const g = k => NOTES[((k % 5) + 5) % 5] * 2 ** Math.floor(k / 5);
// Acordes: bajo y voces (números MIDI), con novenas y sextas para que no suene a manual.
const A = {
  C: [36, 55, 60, 64, 67], C9: [36, 55, 62, 64, 71], Am: [33, 57, 60, 64, 67], F: [29, 57, 60, 65, 69], F9: [29, 57, 60, 64, 67], G: [31, 55, 59, 62, 67], Gs: [31, 55, 60, 62, 67], Em: [28, 55, 59, 64, 67], Dm: [38, 53, 57, 60, 65],
};
const VUELTA = ['C9', 'Am', 'F9', 'Gs', 'F', 'G', 'Em', 'Am'], COPA = ['F', 'G', 'Am', 'C', 'F', 'G', 'C', 'C'], RUTA = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G'], TALLER = ['C', 'C', 'F', 'F', 'Dm', 'Dm', 'G', 'G'];
/** La Canción de los Cinco Mundos: ocho compases de [paso, grado, pasos que dura]. */
export const TEMA = [
  [[0, 2, 2], [2, 3, 1], [3, 5, 3], [6, 4, 2]], [[0, 4, 2], [2, 3, 2], [4, 2, 4]], [[0, 4, 2], [2, 5, 1], [3, 6, 3], [6, 5, 2]], [[0, 3, 3], [3, 4, 1], [4, 3, 4]],
  [[0, 5, 2], [2, 6, 1], [3, 7, 3], [6, 6, 2]], [[0, 6, 2], [2, 5, 2], [4, 3, 4]], [[0, 2, 2], [2, 3, 1], [3, 4, 2], [5, 3, 3]], [[0, 5, 4], [4, 4, 2], [6, 3, 2]],
];
const HIMNO = [[[0, 5, 1], [1, 5, 1], [2, 5, 2], [4, 7, 4]], [[0, 6, 2], [2, 8, 2], [4, 6, 4]], [[0, 5, 1], [1, 5, 1], [2, 7, 2], [4, 9, 4]], [[0, 8, 3], [3, 7, 1], [4, 5, 4]], [[0, 9, 2], [2, 8, 2], [4, 7, 2], [6, 5, 2]], [[0, 6, 3], [3, 7, 1], [4, 8, 4]], [[0, 10, 6], [6, 8, 2]], [[0, 7, 2], [2, 8, 2], [4, 10, 4]]];
/* Cada lugar de Lumia tiene su color: quién canta y qué textura lo acompaña. */
/* Los otros mundos: cada uno canta el mismo tema con su propio acento. fuerza = cuánto se ha hecho allí. */
const VUELTAS = { acertijo: ['Am', 'F9', 'Dm', 'G', 'Am', 'Em', 'F9', 'Gs'], aquora: ['F9', 'C9', 'Dm', 'Am', 'F9', 'C9', 'Gs', 'G'], nexora: ['Am', 'Em', 'F', 'G', 'Dm', 'Em', 'F9', 'Gs'], solara: ['C', 'F', 'C', 'G', 'Am', 'F', 'G', 'C'], obsyra: ['Am', 'Am', 'F9', 'F9', 'Dm', 'Dm', 'Em', 'Em'], isla: ['C9', 'F9', 'C9', 'Gs', 'Am', 'F9', 'Dm', 'G'] };
const OTROS = {
  acertijo(x) { // una pregunta y su respuesta, en puntillas; cada avance suma a alguien que ayuda a pensar
    const { st, bar, ac, son, fuerza, colchon } = x; colchon(.04); if (st === 0 || (st === 5 && bar % 2)) son('bajo', f(ac[0] + (st ? 7 : 0)), .12, 0, .5); if (st % 2) son('cuerda', f(ac[1 + (st >> 1)] + 12), .045, st % 4 === 1 ? -.4 : .4);
    const P = [[[0, 4], [2, 3], [3, 4], [6, 6]], [], [[0, 5], [2, 4], [3, 2], [6, 3]], []][bar % 4]; for (const [s, k] of P) if (s === st) son('marimba', g(k), .1, -.2, .5); if (bar % 4 === 1 && st === 4) son('campana', g(bar === 1 ? 7 : 5), .055, .4, 1.2); if (bar % 4 === 3) for (const [s, k] of [[2, 5], [4, bar === 3 ? 6 : 5]]) if (s === st) son('campana', g(k), .055, .4, 1.2);
    if (fuerza > .25) son('semilla', 0, st % 2 ? .035 : .018, .3); if (fuerza > .5 && st % 4 === 2) son('tictac', 1300, .035, -.3); if (fuerza > .7 && bar % 2 && st % 4 === 0) son('flauta', g([5, 7, 6, 4][(bar >> 1) % 4] + (st ? -1 : 0)), .07, .15, 1);
  },
  aquora(x) { // las corrientes suben y bajan como una ola de seis notas
    const { st, bar, ac, n, son, fuerza, colchon, cantar } = x; colchon(.085); if (st === 0) son('bajo', f(ac[0]), .15, 0, 1.6); const ola = [1, 2, 3, 4, 3, 2][n % 6]; if (bar % 2 === 0 || fuerza > .3) son('campana', f(ac[ola]), .034, Math.sin(n * .7) * .6);
    if (fuerza > .3 && st === 4) son('bajo', f(ac[0] + 7), .09, 0, .9); if (fuerza > .6 && st % 2) son('semilla', 0, .025, .5); if (bar % 4 < 2 || fuerza > .9) cantar(TEMA, 'flauta', .105, 1, -.2);
  },
  nexora(x) { // dos relojes que no coinciden: uno cuenta de cinco en cinco y otro de tres en tres
    const { st, ac, n, bar, son, fuerza, colchon, cantar } = x; colchon(.05); if (n % 5 === 0) son('marimba', f(ac[1 + (n / 5 | 0) % 4] + 12), .085, -.45); if (n % 3 === 0) son('cuerda', f(ac[1 + (n / 3 | 0) % 4] + 12), .05, .45);
    if (st === 0 || st === 3) son('bajo', f(ac[0] + (st ? 12 : 0)), .15, 0, .5); son('tictac', n % 5 ? 1200 : 1800, .022, n % 2 ? .5 : -.5); if (fuerza > .3 && st % 4 === 2) son('caja', 0, .05); if (fuerza > .6 && st % 4 === 0) son('bombo', 0, .15); if (bar >= 4 || fuerza > .9) cantar(TEMA, 'marimba', .11, 1, .1);
  },
  solara(x) { // un desfile: cada músico invitado entra con lo suyo
    const { st, bar, ac, n, son, fuerza, colchon, cantar, capas } = x; colchon(.045); son('bajo', f(ac[0] + [0, 12, 0, 12, 0, 12, 7, 12][st]), st % 2 ? .08 : .16, 0, .24); if (st % 4 === 0) son('bombo', 0, .22); if (st === 2 || st === 6) son('palma', 0, .06); son('semilla', 0, st % 2 ? .06 : .03, .35);
    if (capas.tambor || fuerza > .6) { if ([0, 3, 6].includes(st)) son('caja', 0, .075); } if (capas.cuerda || fuerza > .3) son('cuerda', f(ac[[1, 3, 2, 4, 1, 3, 2, 4][st]] + 12), .055, -.4);
    cantar(HIMNO, bar % 8 < 4 ? 'metal' : 'marimba', bar % 8 < 4 ? .055 : .1, .5, 0); if (capas.flauta || fuerza > .9) cantar(HIMNO, 'flauta', .085, .5, .3); if (capas.campana || fuerza > .9) cantar(HIMNO, 'campana', .045, .5, -.3);
  },
  obsyra(x) { // casi todo es silencio; las notas del tema llegan de una en una
    const { st, bar, ac, son, fuerza, colchon } = x; if (bar % 2 === 0) colchon(.075); if (st === 0 && bar % 2 === 0) son('bajo', f(ac[0]), .16, 0, 2.6); const l = TEMA[bar][0]; if (l && l[0] === st) son(bar % 2 ? 'campana' : 'flauta', g(l[1]), .085, bar % 2 ? .5 : -.5, 1.4);
    if (fuerza > .3 && st === 4 && bar % 2) son('campana', f(ac[4] + 12), .035, .6); if (fuerza > .6 && (st === 0 || st === 1) && bar % 2 === 0) son('bombo', 0, .1);
  },
  isla(x) { // una caja de música, para decorar sin prisa
    const { st, bar, ac, son, colchon, cantar } = x; colchon(.05); if (st === 0) son('bajo', f(ac[0]), .13, 0, 1.4); if (st % 2 === 0) son('cuerda', f(ac[1 + (st / 2)] + 12), .04, st % 4 ? .4 : -.4); cantar(TEMA, bar < 4 ? 'campana' : 'flauta', bar < 4 ? .075 : .09, 1, .1);
  },
};
/** La canción completa del final: siete vueltas que suman a cada mundo, y al final la nota de quien juega. */
export const LARGO_CANCION = 7 * 64;
function cancion(n, x, nota = 0) {
  const { st, bar, ac, son, colchon, cantar } = x, v = n / 64 | 0; if (v > 6) return; colchon(.05 + Math.min(v, 5) * .006); if (st === 0) son('bajo', f(ac[0]), .17, 0, 1); cantar(TEMA, v === 0 ? 'campana' : 'flauta', .1, 1, 0);
  if (v >= 1) son('campana', f(ac[[1, 2, 3, 4, 3, 2, 3, 4][st]]), .028, st % 2 ? .5 : -.5); if (v >= 2 && st % 2 === 0) son('marimba', f(ac[1 + st / 2] + 12), .055, -.35);
  if (v >= 3) { if (st % 4 === 0) son('bombo', 0, .2); if (st === 2 || st === 6) son('caja', 0, .07); son('semilla', 0, st % 2 ? .05 : .025, .3); } if (v === 4 && st > 3) return; // la Pausa: medio compás de aire
  if (v >= 5) { cantar(TEMA, 'metal', .045, .5, -.2); if (st === 0 || st === 5) son('metal', g(nota + 5), .075, .25, 1); if (st === 3) son('campana', g(nota + 5), .06, -.25); } if (v === 6 && bar === 7 && st === 6) [0, 2, 4, nota].forEach(k => son('campana', g(k + 5), .1, k * .2 - .4));
}
const ZONAS = {
  plaza: { canta: 'campana', arpa: 'marimba', dibujo: [1, 3, 2, 4, 3, 2, 4, 3] }, jardin: { canta: 'flauta', arpa: 'cuerda', dibujo: [1, 0, 3, 0, 4, 0, 3, 0] },
  taller: { canta: 'marimba', arpa: 'marimba', dibujo: [1, 0, 4, 1, 0, 4, 1, 3], tic: 1 }, casa: { canta: 'campana', arpa: 'campana', dibujo: [4, 0, 0, 3, 0, 0, 2, 0] },
  faro: { canta: 'flauta', arpa: 'cuerda', dibujo: [1, 2, 3, 4, 0, 4, 3, 2] }, laguna: { canta: 'flauta', arpa: 'campana', dibujo: [0, 4, 0, 3, 0, 4, 0, 2] }, campo: { canta: 'cuerda', arpa: 'cuerda', dibujo: [1, 0, 2, 0, 3, 0, 4, 0] },
};
/** Devuelve [instrumento, frecuencia, volumen, paneo, retraso en pasos, duración en segundos]. */
export function compas(modo, n, { S = { done: {}, melody: [] }, zona = 'campo', fuerza = 0, grid, capas = {}, nota = 0 } = {}) {
  const st = n % 8, bar = (n / 8 | 0) % 8, frase = (n / 64 | 0), r = [], p = PASO[modo] || STEP, swing = st % 2 ? .12 : 0;
  const sueno = (i, fr, v, pan = 0, d, s = swing) => r.push([i, fr, v, pan, s, d]);
  const colchon = (ac, v) => { if (st === 0) ac.slice(1).forEach((m, i) => sueno('colchon', f(m), v, i * .4 - .6, p * 8.6, 0)); };
  const cantar = (lineas, inst, v, oct = 1, pan = 0) => lineas[bar].forEach(([s, k, d]) => { if (s === st) sueno(inst, g(k) * oct, v, pan, Math.max(.35, d * p * 1.05)); });
  if (modo === 'silencio') return r;
  if (modo === 'jardin') { for (const [c, k, inst] of grid ? grid() : []) if (c === st) sueno(inst, NOTES[k], .22, k * .2 - .4, .5, 0); return r; }

  if (modo === 'copa') {
    const ac = A[COPA[bar]]; colchon(ac, .05); cantar(HIMNO, frase % 2 ? 'metal' : 'flauta', frase % 2 ? .075 : .12, frase % 2 ? .5 : .5, -.1); if (frase % 2) cantar(HIMNO, 'campana', .05, .5, .3);
    sueno('bajo', f(ac[0] + (st % 2 ? 12 : 0)), st === 0 ? .22 : .15, 0, p * .9, 0); if (st === 0 || st === 4 || (bar % 4 === 3 && st === 7)) sueno('bombo', 0, .26, 0, 0, 0); if (st === 2 || st === 6) sueno(frase % 2 ? 'palma' : 'caja', 0, .11, 0, 0, 0);
    sueno('semilla', 0, st % 2 ? .07 : .04, .35); if (st % 2) sueno('marimba', f(ac[1 + (st >> 1) % 4] + 12), .06, .45); return r;
  }
  if (modo === 'taller') { // engranajes: dos dibujos de distinto largo que nunca encajan igual
    const ac = A[TALLER[bar]], k = [1, 3, 2, 4, 3][n % 5]; if (st % 4 === 0) sueno('bajo', f(ac[0] + (st ? 7 : 0)), .17, 0, .3, 0);
    sueno('marimba', f(ac[k] + 12), .095, -.3); if (n % 3 === 0) sueno('marimba', f(ac[1 + (n / 3 | 0) % 4] + 24), .05, .4); sueno('tictac', st % 2 ? 1150 : 1650, .05, st % 2 ? .4 : -.4, 0, 0);
    if (fuerza > .3) { if (st === 0 || st === 5) sueno('bombo', 0, .18, 0, 0, 0); if (st === 4) sueno('palma', 0, .08); } if (fuerza > .6 && bar % 2) [[0, 7], [3, 8], [6, 9]].forEach(([s, q]) => { if (s === st) sueno('flauta', g(q) / 2, .1, .2, .5); }); return r;
  }
  if (modo === 'ruta') { // cada luz suma una capa
    const ac = A[RUTA[bar]]; sueno('bajo', f(ac[0] + [0, 0, 12, 0, 0, 12, 0, 7][st]), .17, 0, p * .8, 0); if (st % 4 === 0) sueno('bombo', 0, .24, 0, 0, 0); colchon(ac, .035 + fuerza * .025);
    if (fuerza > .1) sueno('semilla', 0, st % 2 ? .07 : .035, .3); if (fuerza > .24) sueno('cuerda', f(ac[[1, 2, 3, 4, 3, 2, 3, 4][st]] + 12), .055, -.35); if (fuerza > .36 && (st === 2 || st === 6)) sueno('caja', 0, .11, 0, 0, 0);
    if (fuerza > .49) cantar(TEMA, 'flauta', .1, 1, .1); if (fuerza > .74) { if (st === 3 || st === 7) sueno('palma', 0, .07); cantar(TEMA, 'metal', .045, 1, -.25); } return r;
  }

  if (OTROS[modo] || modo === 'cancion') { const ac = A[(VUELTAS[modo] || VUELTA)[bar]], x = { st, bar, ac, n, fuerza, capas, son: (i, fr, v, pan = 0, d) => sueno(i, fr, v, pan, d), colchon: v => colchon(ac, v), cantar }; modo === 'cancion' ? cancion(n, x, nota) : OTROS[modo](x); return r; }
  const ac = A[VUELTA[bar]];
  if (modo === 'cuarto') { // la casa toca el tema de atrás hacia adelante
    colchon(ac, .045); TEMA[7 - bar].forEach(([s, k]) => { if (7 - s === st) sueno('campana', g(k), .07, s % 2 ? .5 : -.5); }); if (st === 0) sueno('bajo', f(ac[0]), .1, 0, 1.4, 0); if (st === 5) sueno('tictac', 900, .035, .5); return r;
  }
  if (modo === 'menu') {
    colchon(ac, .055); if (st === 0 || st === 5) sueno('bajo', f(ac[0] + (st ? 12 : 0)), .15, 0, st ? .6 : 1.3, 0); sueno('cuerda', f(ac[[1, 3, 2, 4, 3, 4, 2, 3][st]] + 12), .04, st % 2 ? .45 : -.45);
    cantar(TEMA, frase % 2 ? 'flauta' : 'campana', frase % 2 ? .12 : .095); if (frase % 2) cantar(TEMA, 'campana', .035, 1, .4); if (frase % 2 && st % 2) sueno('semilla', 0, .03, .3); return r;
  }
  // Mundo: empieza casi vacío y se llena con lo que la persona despierta
  const Z = ZONAS[zona] || ZONAS.campo, hechas = Object.keys(S.done || {}).length, vida = (S.percent || 0) / 100, tambor = S.compa?.corazon === 'tambor';
  colchon(ac, .085 - vida * .02);
  if (S.done.casa) { if (st === 0) sueno('bajo', f(ac[0]), .18, 0, 1, 0); if (st === 3 || st === 6) sueno('bajo', f(ac[0] + (st === 6 ? 7 : 12)), .12, 0, .5); }
  if ((vida > .08 || hechas) && Z.dibujo[st] && (vida > .3 || bar % 2 === 0)) sueno(Z.arpa, f(ac[Z.dibujo[st]] + 12), .035 + vida * .02, st % 2 ? .4 : -.4);
  if (tambor) { if (st === 0 || st === 4 || (bar % 2 && st === 7)) sueno('bombo', 0, .2, 0, 0, 0); if (st === 2 || st === 6) sueno('caja', 0, .045, 0, 0, 0); sueno('semilla', 0, st % 2 ? .05 : .025, .3); } else if (Z.tic) sueno('tictac', st % 2 ? 1100 : 1500, .022, st % 2 ? .4 : -.4);
  if (S.done.jardin) { // la melodía de la persona pregunta y el tema responde
    if (bar % 4 < 2) for (const [c, k, inst] of S.melody) { if (c === st) sueno(inst, NOTES[k], .13, k * .15 - .3); } else if (bar % 4 === 3) cantar(TEMA, Z.canta, .075, 1, .15);
  } else if (bar % 4 <= hechas && (hechas || bar === 0) && (hechas || frase % 2 === 0)) cantar(TEMA, Z.canta, .12, 1, .15); // antes solo quedan pedazos de la canción
  return r;
}
