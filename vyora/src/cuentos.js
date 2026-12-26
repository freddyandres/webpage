// Los Ecos de los otros mundos: pedazos de lo que pasó la noche de la Pausa.
export const ECOS_DE = {
  aquora: [
    ['En lo más hondo', 'Las campanas de Aquora no marcaban la hora. Avisaban cuándo escuchar.'],
    ['Donde solo llega la marea alta', 'Alguien dejó una silla aquí arriba, mirando hacia Obsyra. Está gastada de tanto uso.'],
    ['A media agua', '«Cuando la canción se detuvo, el agua también. Nadie se ahogó. Solo se quedó muy atenta.»'],
    ['Detrás del órgano', 'Una partitura mojada. Donde hay un silencio, el papel está más limpio: alguien lo cuidó del agua.'],
    ['En la orilla vieja', 'Huellas que llegan al borde y no regresan. Son del tamaño de las tuyas.'],
  ],
  nexora: [
    ['Dentro de la jaula amarilla', 'Primera ley de Nexora: «Todo lo que suena obedece». Debajo, a lápiz: «¿Y lo que calla?».'],
    ['Sobre la piedra azul', 'Una ecuación con cinco voces de un lado y una canción del otro. No da. Siempre falta una.'],
    ['En el último peldaño', '«Borré la regla que decía quién podía cantar. Fue mi mejor error.»'],
    ['A espaldas del museo', 'Una vitrina vacía, con su etiqueta: «Aquí irá el error que aún no entendemos».'],
    ['Junto a la balanza', 'La balanza está en equilibrio, aunque uno de los platos parece vacío. Pesa exactamente un silencio.'],
  ],
  solara: [
    ['En la cima del compás', 'Desde aquí se ve el instante en que todo paró: las banderas siguen a medio ondear.'],
    ['Tras el escenario', 'Lista de músicos del último festival. Seis nombres. El sexto está escrito con tinta fresca.'],
    ['En la plaza del tambor', '«Un compás sin silencios no es más alegre. Es solo más largo.»'],
    ['Al borde del sol', 'Un par de zapatos de baile, muy pequeños. Alguien aprendió a bailar en estos zapatos y luego se fue lejos.'],
    ['Entre las guirnaldas', 'Una invitación doblada: «Cuando la canción calle, entra tú». No dice para quién es.'],
  ],
  obsyra: [
    ['Al llegar', 'Obsyra nunca fue oscura por tristeza. Apagaron las luces para oír mejor.'],
    ['Entre estantes', 'Un libro en blanco con el lomo gastado. Lo han leído muchas veces.'],
    ['Donde hubo ruido', '«Le pusieron al ruido el nombre de enemigo. Solo quería que alguien lo acompañara.»'],
    ['Detrás de los retratos', 'Cinco marcos llenos y uno con un espejo.'],
    ['Al pie de la Partitura', '«Te cantamos cinco voces para que tuvieras adónde volver. Después callamos, para que supieras que era tu turno.»'],
  ],
};
/** Quién abre cada mundo y qué dice la tarjeta de viaje. */
export const VIAJES = {
  lumia: ['Lumia', '#ff5fa8', 'Las cosas intercambian sus voces.', ''],
  aquora: ['Aquora', '#35c4f0', 'Tú decides la marea.', 'Se abre al despertar el Diapasón de Lumia.'],
  nexora: ['Nexora', '#a48bff', 'Escribes las reglas del lugar.', 'Se abre al devolverle la voz a Aquora.'],
  solara: ['Solara', '#ffb03a', 'La arquitectura sigue el compás.', 'Se abre al resolver Nexora.'],
  obsyra: ['Obsyra', '#8f9be0', 'Alguien guarda ahí el silencio.', 'Se abre cuando suenen las cuatro voces.'],
  isla: ['Tu espacio', '#4fe0b8', 'Un islote que decoras tú.', ''],
};
export const hecho = (S, id) => ['a', 'b', 'c'].every(k => S.mundos[id]?.hecho[k]);
export const abiertoMundo = (S, id) => id === 'lumia' || id === 'isla' ? true : id === 'aquora' ? !!S.choice : id === 'nexora' ? hecho(S, 'aquora') : id === 'solara' ? hecho(S, 'nexora') : hecho(S, 'solara');
