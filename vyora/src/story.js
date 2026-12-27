export const VOCES = {
  flota: { n: 'Flota', c: '#7fdcff', d: 'Saltas más alto y caes despacio.' },
  pesa: { n: 'Pesa', c: '#a48bff', d: 'Saltas poco, pero hundes lo que pisas.' },
  brilla: { n: 'Brilla', c: '#ffe27a', d: 'Alumbras. Las sombras se apartan.' },
  susurra: { n: 'Susurra', c: '#ff9ad5', d: 'Hablas tan bajo que hasta la piedra te oye.' },
  duerme: { n: 'Duerme', c: '#7d8df0', d: 'Bostezas. Caminas despacio.' },
};
export const ECOS = [
  ['Detrás del Diapasón', 'Antes de la Pausa, el Diapasón nunca estaba quieto. Los niños apoyaban la oreja y decían qué clima haría.'],
  ['En la laguna', '«Cinco mundos, cinco voces. Si una calla, las otras cuatro la esperan.» Está escrito en una piedra del fondo.'],
  ['Sobre un tejado', 'La noche de la Pausa, alguien subió aquí para oír mejor. Dejó dos tazas. Una sigue tibia.'],
  ['Junto al faro', 'Bitácora de Sereno: «Hoy el cielo se detuvo a mitad de un compás. No fue un golpe. Fue como cuando alguien toma aire».'],
  ['En el islote que flota', 'Desde aquí se ven los otros mundos. Todos apuntan hacia Obsyra, como quien gira la cabeza hacia una puerta.'],
  ['Bajo la losa pesada', 'Un trozo de partitura. Donde debía estar roto, el papel está entero: alguien dibujó un silencio, con mucho cuidado.'],
  ['Dentro de la sombra', 'La sombra no escondía nada malo. Guardaba un espacio vacío con forma de persona.'],
  ['La estatua que escucha', '«Me contaron un secreto: la canción no se rompió. Pero no me dijeron qué hacía callada.»'],
  ['El sueño de Bostezo', 'El gigante soñaba con seis voces. Contó con los dedos, muy despacio, y siempre le salían seis.'],
  ['Lo que soltó la ballena', 'Aprendió tu melodía y la llevó lejos. Volvió con una sola nota nueva, que nadie en Lumia conoce.'],
];
export const INSIGNIAS = {
  baules: ['Cinco cerrojos', 'Abriste los baúles de acertijos de los cinco mundos.'],
  paso: ['Primer color', 'Despertaste el suelo por primera vez'], jardin: ['Oído de jardín', 'Despertaste la campana de Tula'],
  casa: ['Lógica al revés', 'Saliste de la Habitación Imposible'], taller: ['Chispa', 'Tu invento cruzó la pista de Ovo'],
  inventor: ['Tres maneras', 'Encontraste tres inventos que funcionan'], gigante: ['Buenos días', 'Despertaste a Bostezo'],
  coro: ['Efecto espejo', 'Los Luminos copiaron tu gesto'], ecos: ['Memoria de Lumia', 'Reuniste los diez Ecos'],
  copa: ['En el podio', 'Ganaste una medalla en la Copa de Lumia'],
  aquora: ['Bajo el agua', 'Llegaste a Aquora y la marea es tuya'], 'voz-agua': ['Voz de Aquora', 'Devolviste el vaivén a la ciudad'],
  nexora: ['Con lápiz propio', 'Escribiste tu primera regla en Nexora'], 'voz-regla': ['Voz de Nexora', 'Encontraste lo que no cabía en las reglas'],
  solara: ['Pie inquieto', 'Llegaste a Solara a mitad de la fiesta'], 'voz-sol': ['Voz de Solara', 'Empezó SAMSY FEST'],
  obsyra: ['Con los ojos cerrados', 'Entraste en Obsyra'], 'voz-silencio': ['Voz de Obsyra', 'Le hiciste compañía al ruido'],
  cancion: ['La sexta voz', 'Terminaste la canción con tu nota'], archivo: ['Memoria de los mundos', 'Reuniste los veinte Ecos de Aquora, Nexora, Solara y Obsyra'],
  isla: ['Hogar', 'Pusiste cinco adornos en tu espacio'], retos10: ['Calentando', 'Resolviste 10 desafíos'], retos100: ['Cien', 'Resolviste 100 desafíos'], retos365: ['Un año entero', 'Resolviste los 365 desafíos'],
  mundo: ['Lumia despierta', 'Despertaste el 60 % del mundo'], portal: ['La decisión', 'Abriste el camino a Aquora'],
};
export const MUNDOS = [
  ['Lumia', '#ff5fa8', 'Las cosas intercambian sus voces.'], ['Aquora', '#35c4f0', 'Tú decides la marea.'], ['Nexora', '#8f6bff', 'Escribes las reglas del lugar.'],
  ['Solara', '#ffb03a', 'La arquitectura sigue el compás.'], ['Obsyra', '#4a3f86', 'Alguien guarda ahí el silencio.'],
];
export const PIEZAS = {
  cuerpo: { esponja: ['Esponja', 'Liviana'], piedra: ['Piedra', 'Muy pesada'], resorte: ['Resorte', 'Rebota'] },
  paso: { ruedas: ['Ruedas', 'Rápidas en lo plano'], alas: ['Alas', 'Vuelan un poco'], patas: ['Patas', 'Trepan y se agarran'] },
  corazon: { luz: ['Luz', 'Alumbra el camino'], tambor: ['Tambor', 'Oye su propio eco'], iman: ['Imán', 'Se pega al metal'] },
};
export const totalInventos = () => { let n = 0; for (const cuerpo in PIEZAS.cuerpo) for (const paso in PIEZAS.paso) for (const corazon in PIEZAS.corazon) n += probarInvento({ cuerpo, paso, corazon }).ok; return n; };
/* Reglas de la pista: función pura para poder probarla. */
export function probarInvento({ cuerpo, paso, corazon }) {
  const falla = (etapa, texto) => ({ ok: false, etapa, texto });
  let grieta;
  if (cuerpo === 'resorte') grieta = 'Rebotó por encima de la grieta';
  else if (paso === 'alas') { if (cuerpo === 'piedra') return falla(0, 'Una piedra con alas sigue siendo una piedra. Cayó en la grieta.'); grieta = 'Planeó sobre la grieta'; }
  else if (paso === 'patas') grieta = cuerpo === 'piedra' ? 'Bajó a la grieta y la trepó sin prisa' : 'Saltó la grieta con un impulso ligero';
  else return falla(0, 'Las ruedas corren muy bien, pero no saben saltar.');
  let viento;
  if (cuerpo === 'piedra') viento = 'el vendaval ni la despeinó';
  else if (corazon === 'iman') viento = 'el imán se aferró al riel del vendaval';
  else if (cuerpo === 'esponja') return falla(1, 'Tan liviana que el viento se la llevó de paseo. Necesita peso, o algo a qué aferrarse.');
  else if (paso === 'alas') return falla(1, 'El viento le infló las alas como una cometa.');
  else viento = 'aguantó el vendaval';
  let tunel;
  if (corazon === 'luz') tunel = 'iluminó el túnel';
  else if (corazon === 'tambor') tunel = 'oyó el eco de su tambor y encontró la salida';
  else if (paso === 'patas') tunel = 'cruzó el túnel tanteando la pared';
  else if (paso === 'alas') tunel = 'voló pegado al riel de hierro del techo hasta la salida';
  else return falla(2, 'En lo oscuro, el imán se quedó pegado a la pared. No sabía por dónde seguir.');
  return { ok: true, etapa: 3, texto: `${grieta}, ${viento} y ${tunel}.` };
}
export const CAMPANA = [0, null, 2, null, 4, 3, null, 1];
export function coincide(list, i) { const r = list.filter(f => f[0] === i).map(f => f[1]); return CAMPANA[i] === null ? r.length === 0 : r.length === 1 && r[0] === CAMPANA[i]; }
