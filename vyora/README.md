# SAMSY WORLD — Un universo por descubrir

Videojuego 3D de exploración en español. Tiene cinco mundos jugables (Lumia, Aquora, Nexora, Solara y Obsyra) con una historia que termina, un islote propio para decorar, 365 desafíos y una copa semanal. La propuesta completa está en [docs/DISENO.md](docs/DISENO.md) (contiene secretos de la historia).

**Sitio:** https://samsy-world.vercel.app (proyecto `samsy-world` en Vercel, carpeta raíz `vyora`)

## Perfiles en línea

- Apodo + clave, sin correo. `api/perfil.js` (función de Vercel) → `server/perfiles.js`. El juego funciona igual sin perfil.
- **Base:** Supabase, proyecto «Aula Contigo», esquema `samsy` (`server/schema.sql`), con el usuario `samsy_app`, que solo ve ese esquema. Variable secreta en Vercel: `DATABASE_URL`.
- Clave y código de recuperación con scrypt; sesiones en cookie `HttpOnly`; límite de intentos por apodo e IP; máximo 5000 perfiles (`MAX_PERFILES`).
- Cada guardado lleva un número de revisión: si dos dispositivos avanzan a la vez, el juego pregunta con cuál seguir.
- El plan gratuito de Supabase pausa la base tras varios días sin uso; se reactiva desde su panel.

## Jugar en local
Requiere Node.js 22.

```bash
npm install
npm run build        # crea dist/index.html, un solo archivo
npm test             # reglas de los acertijos
npx serve dist       # o abre dist/index.html en el navegador
```

Con `#prueba` al final de la dirección se expone `window.vyora` para pruebas automáticas.

## Controles
| | Celular | Teclado |
|---|---|---|
| Mover | Lado izquierdo de la pantalla | WASD o flechas |
| Cámara | Lado derecho | Arrastrar con el ratón |
| Saltar · Actuar · Gesto · Mapa | Botones | Espacio · E · G · M |
| Herramienta del mundo (marea, regla, silencio, decorar) | Botón de color | Q |

## Qué funciona
Exploración con mundo que recupera su color, creador de personaje, cinco voces intercambiables, tres actividades, cuatro personajes con conversación, treinta Ecos, insignias, un compañero inventado, mapa y guardado. Cada mundo nuevo tiene una regla propia, tres actividades, personajes, cinco Ecos y música:

| Mundo | Regla | Actividades |
|---|---|---|
| Aquora | Tú decides la marea | Campanas, órgano de mareas, correo de Bruma |
| Nexora | Escribes una regla a la vez | Paso de las Leyes, tribunal de Plomada, Museo de los Errores |
| Solara | El compás mueve la arquitectura | Torre, duelo con Chispa, desfile y SAMSY FEST (desafío del día) |
| Obsyra | Colocas y recoges silencios | Tormentas, biblioteca de ecos, retratos de Velo, la Partitura |

Los **365 desafíos** son doce familias (diez de acertijos y dos de música) que se complican poco a poco y siempre ofrecen pistas. Se generan con `src/niveles.js` y las pruebas comprueban que todos tienen solución. Cambiar ese archivo cambia los desafíos que la gente ya vio.

## Qué no existe todavía
Multijugador en tiempo real · visitar islotes de otras personas · avatar con IA · aplicación de Android.

## Estructura
```
src/core.js        guardado, textura de "despertar", materiales y geometría
src/world.js       terreno, cielo, casas, secretos
src/avatar.js      personaje, vecinos, inventos y objetos con voz
src/activities.js  jardín, habitación y taller
src/sitio.js       base de los mundos nuevos: terreno, cielo, portal, personajes y Ecos
src/mundos.js      Aquora, Nexora, Solara y Obsyra
src/isla.js        espacio personal y catálogo de adornos
src/cuentos.js     Ecos de los mundos nuevos y orden en que se abren
src/pistas.js      el botón «Pista» del mundo: qué hacer ahora, cada vez con más detalle
src/baules.js      un baúl de tres acertijos por mundo, con una prenda de premio
src/niveles.js     los 365 desafíos: generador y reglas
src/desafios.js    mesas de juego y colección
src/partida.js     qué se acepta en una partida guardada
src/story.js       textos y reglas de los acertijos
src/audio.js       música y efectos sintetizados
src/ui.js          menús, mapa y diálogos
src/main.js        controles, cámara, misiones y bucle
```

## Camino a Android (sin probar)
Empaquetar `dist/` con [Capacitor](https://capacitorjs.com), compilar en Android Studio y probar en celulares reales. Publicar exige una cuenta de Google Play Console, política de privacidad y declarar el público objetivo; si incluye menores, aplican las políticas para familias.

## Copa de Lumia (campeonatos)
Tres pruebas que cambian cada lunes (medianoche de Colombia): **Oído** (repetir melodías), **Taller** (repartir piezas entre cinco pistas) y **Ruta** (recoger ocho luces eligiendo el camino). Clasificación individual y por equipos de hasta cinco personas, que se forman con un código. Sin chat y sin nombres de equipo escritos a mano.

- `src/retos.js`: reglas y puntos. Las usan el juego y el servidor; cambiarlas a mitad de semana cambia los retos en curso.
- `server/copa.js`: el navegador manda lo que la persona hizo y el servidor calcula los puntos. Rechaza intentos repetidos, vencidos o más rápidos de lo posible. Un programa que juegue solo todavía podría hacer trampa.
- `server/schema-copa.sql`: tablas `teams`, `scores` y `attempts`. En producción llevan además permisos y RLS para `samsy_app`.
- Los apodos solo se publican si la persona lo elige y pasan el filtro `mostrable`.

## Música
`src/musica.js` es la partitura (pura y con pruebas) y `src/audio.js` los instrumentos. Cada zona de Lumia tiene su arreglo, y la música gana capas con lo que se despierta y con las luces de la Ruta. Cada mundo tiene música propia que crece con sus actividades; en Solara cada músico del desfile suma su instrumento, y la canción final reúne las seis voces con la nota que elige la persona.
