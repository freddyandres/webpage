// El botón «Pista»: dice cómo seguir según lo que ya se hizo. Cada vez que se pide, cuenta un poco más, hasta la respuesta completa.
import { S } from './core.js';
import { CARTAS } from './mundos.js';
const VOZ = { flota: 'Flota', pesa: 'Pesa', brilla: 'Brilla', susurra: 'Susurra', duerme: 'Duerme' };
/** La Habitación Imposible: el siguiente intercambio que acerca a la salida. */
export function pistaCuarto(cuarto, lleva) {
  const v = cuarto, dar = (voz, a, como) => { if (lleva === voz) return `Llevas ${VOZ[voz]}. ${como}`; const de = [v.globo, v.losa, v.pluma, v.lampara, v.puerta].find(o => o.voice === voz); return de ? `Primero toma la voz ${VOZ[voz]}: la tiene ${de === v.globo ? 'el globo' : 'la ' + de.name}.` : como; };
  if (v.losa.voice !== 'flota' && v.puerta.voice !== 'brilla') return dar('flota', v.losa, 'Dásela a la losa del centro: así subirá y bajará como un ascensor.');
  if (v.pluma.voice !== 'pesa') return dar('pesa', v.pluma, 'Dásela a la pluma de la balanza: su peso levanta la reja de arriba.');
  if (v.puerta.voice !== 'brilla') return dar('brilla', v.puerta, 'Súbete a la losa, espera a que suba, salta al balcón y dásela a la puerta dormida.');
  return 'Todo está listo. Sube en la losa y cruza la puerta.';
}
/** Devuelve [clave, lista de pistas, punto que marca la brújula]. */
export function pistaDe(g, P) {
  if (g.room) { const t = pistaCuarto(g.cuarto, S.pocket); return [t, S.done.casa ? ['Aquí ya ganaste. Juega con las voces y sal por la puerta de abajo.'] : [t]]; }
  const s = g.sitio, m = s?.m, h = m?.hecho;
  if (!s) {
    if (S.quest === 0) return ['nim', ['Sigue la flecha de arriba hasta Nim, que lleva un sombrero hecho de mapa. Acércate y toca «Hablar».'], [3.2, 15]];
    if (S.quest === 1) {
      const o = [['jardin', [-33, 2], ['En el jardín, toca la tierra para plantar notas. La campana te muestra dónde va cada una.', 'Ponte junto a la tierra y elige «Sembrar melodía». Dentro hay un botón «Pista» que planta una nota correcta cada vez.']], ['taller', [36, 14], ['El invento debe cruzar una grieta, aguantar el viento y ver en lo oscuro.', 'Un resorte salta la grieta, un imán aguanta el viento y una luz alumbra el túnel. Mira qué piezas se combinan. Dentro hay un botón «Pista».']], ['casa', [30, -34], ['Entra a la casa que está de cabeza. Allí cada objeto tiene una voz que puedes llevar a otro.', 'Dentro de la casa, vuelve a tocar «Pista»: te diré qué voz mover.']]].filter(q => !S.done[q[0]]).sort((a, b) => Math.hypot(P.x - a[1][0], P.z - a[1][1]) - Math.hypot(P.x - b[1][0], P.z - b[1][1]))[0];
      if (o) return [o[0], o[2], o[1]];
    }
    if (S.quest === 2) return ['diapason', ['Ya suenan las tres voces. Vuelve al centro de la plaza y toca el Diapasón.'], [0, 0]];
    return ['portal', ['El portal está detrás del Diapasón. Crúzalo para seguir la historia.', 'Si quieres quedarte, hay un baúl de acertijos en la plaza y Ecos escondidos por toda Lumia.'], [0, -11.5]];
  }
  if (s.id === 'aquora') {
    if (!m.visto.nacar) return ['nacar', ['Habla con Nácar, la campanera, cerca de donde llegaste.'], [6, 34]];
    if (!h.a) { const i = [0, 1, 2].find(k => !m.campana[k]); return ['campana' + i, [['Esta campana está en el fondo. Necesitas que el agua se vaya.', 'Esta está a media altura. Ni mucha agua ni poca.', 'Esta está muy alta. Necesitas flotar hasta ella.'][i], `Cambia la marea hasta que diga «${['baja', 'media', 'alta'][i]}» y sigue la flecha.`], [[0, 0], [9, -6], [-11, -5]][i]]; }
    if (!h.b) return ['organo' + s.avance, ['Escucha la caracola que está junto al órgano y mira qué tubo se enciende: corto es marea baja, largo es marea alta.', `La nota que sigue se toca con marea ${['', 'baja', 'media', 'alta'][s.sigue]}.`], [33, -10]];
    if (!h.c) { if (!m.bolsa) return ['bruma', ['Bruma, la cartera, tiene la siguiente carta. Está al oeste.'], [-31, 12]]; const c = m.carta; return ['carta' + c, [CARTAS[c] + ' Piensa: ¿a qué altura vive?', ['Vive en la casa más alta, la amarilla. Pon la marea alta y sigue la flecha.', 'Vive en la casa del fondo, la rosada. Pon la marea baja y sigue la flecha.', 'Vive en la casa del medio, la azul. Pon la marea media y sigue la flecha.'][c]], [[-13, 7], [-4, 11], [12, 7]][c]]; }
  }
  if (s.id === 'nexora') {
    if (!m.visto.regla) return ['regla', ['Habla con Regla, la vara de medir, cerca de donde llegaste.'], [5, 35]];
    if (!h.a) {
      if (P.z > -14.2) return ['paso1', ['La puerta es amarilla. ¿Qué regla haría que dejara de estorbar?', 'Escribe «Lo amarillo se desvanece» y cruza.'], [0, -14]];
      if (P.y < 4.6) return ['paso2', ['Hay una piedra azul en el suelo. Podría ser un ascensor.', 'Párate sobre la piedra azul y escribe «Lo azul sube».'], [0, -18.6]];
      if (P.z > -38) return ['paso3', ['La piedrita rosada es muy pequeña para saltar sobre ella.', 'Escribe «Lo rosado crece» y salta hasta la piedra y luego al otro lado.'], [0, -32]];
      return ['paso4', ['Otra pared amarilla. Ya sabes qué hacer con ellas.', 'Escribe «Lo amarillo se desvanece» y toca el núcleo.'], [0, -44]];
    }
    if (!h.b) return ['jueza', ['Habla con la jueza Plomada. Compara las figuras aceptadas con las rechazadas y busca en qué se parecen.', 'En cada caso hay un botón «Pista»: primero te dice en qué fijarte y luego responde una figura por ti.'], [26.5, -4]];
    if (!h.c) { if (!m.visto.errata) return ['errata', ['Visita a Errata en el museo, al oeste.'], [-22, 4]]; const i = [0, 1, 2].find(k => !m.museo[k]); return ['sala' + i, [['Todas las piezas giran hacia el mismo lado, menos una.', 'Las piezas altas laten despacio y las bajitas rápido. Una alta late demasiado rápido.', 'Las piezas saltan en orden, una tras otra. Una salta cuando no le toca.'][i], `Señala la pieza ${['verde', 'azul', 'amarilla'][i]}.`], [[-27, -14], [-36, 1], [-27, 16]][i]]; }
  }
  if (s.id === 'solara') {
    if (!m.visto.batuta) return ['batuta', ['Habla con Batuta, la directora, cerca de donde llegaste.'], [5, 35]];
    if (!h.a) return ['torre', ['Las plataformas blancas siempre están. Descansa en ellas y espera el color que sigue.', 'Las rosadas aparecen en la primera mitad del compás y las azules en la segunda. Salta justo cuando la siguiente se vuelva nítida. Si te caes, vuelve a empezar desde abajo sin perder nada más.'], [0, -12.8]];
    if (!h.b) return ['chispa', ['Chispa te reta a un duelo. Puedes elegir ritmo o acertijos: las dos formas valen.', 'Dentro de cada ronda hay un botón «Pista».'], [25, 2]];
    if (!h.c) { const n = [1, 2, 0, 3][s.fila.length], M = [[20, 24], [-13, 28], [35, -12], [-36, 18]]; return ['desfile' + s.fila.length, ['El orden del desfile está escrito en el cartel de la tarima.', 'El orden es: flauta, cuerda, tambor y campana. ' + (n === undefined ? 'Si ya los tienes así, llévalos a la tarima.' : `Ahora ve por ${['el tambor', 'la flauta', 'la cuerda', 'la campana'][n]}.`)], n === undefined ? [-27, -6] : M[n]]; }
  }
  if (s.id === 'obsyra' && !S.fin) {
    if (!m.visto.umbra) return ['umbra', ['Habla con Umbra, la bibliotecaria, cerca de donde llegaste.'], [5, 34]];
    if (!h.a) {
      if (m.sil === 1) return ['tormenta1', ['Empieza por la tormenta de un solo aro.', 'Acércate a la tormenta, deja tu silencio junto a ella y, cuando se calme, entra: guarda otro silencio.'], [17, 20]];
      if (m.sil === 2) return ['tormenta2', ['Ahora la tormenta de dos aros. Recoge antes el silencio que dejaste.', 'Deja tus dos silencios junto a la tormenta. Dentro hay un tercero.'], [-17, 17]];
      return ['gemelas', ['Un silencio alcanza a todas las tormentas que tenga cerca, no solo a una.', 'Recoge los tres silencios y déjalos juntos en el punto que está justo en medio de las dos tormentas.'], [0, -25]];
    }
    if (!h.b) { const u = s.ult, i = u === null ? s.pilares.findIndex(p => m.pares[p.k] === undefined) : s.pilares.findIndex((p, j) => j !== u && p.k === s.pilares[u].k), q = s.pilares[i].q.position; return ['eco' + u + '-' + Object.keys(m.pares).length, u === null ? ['Hay seis pilares y tres parejas. Fíjate también en los colores que se encienden: las parejas repiten los mismos.', 'Escucha el pilar que marca la flecha.'] : ['Busca el pilar que enciende los mismos colores, en el mismo orden.', 'La pareja es el pilar que marca la flecha.'], [q.x, q.z]]; }
    if (!h.c) return ['velo', ['Velo te espera al este. Cada piedra que tocas cambia también a sus vecinas.', 'Dentro hay un botón «Pista» que toca una piedra correcta por ti.'], [25.5, -6]];
    return ['partitura', ['Los tres descansan. Acércate a la Partitura, al norte. Es tu turno.'], [0, -36]];
  }
  if (s.id === 'isla') return ['isla', ['Este es tu islote: decora con calma. Los desafíos y los mundos te dan más adornos.']];
  return ['libre' + s.id, ['Aquí ya terminaste la historia. El portal te lleva a otro mundo.', 'Busca el baúl de acertijos y los Ecos que te falten.'], [-14, 39]];
}
