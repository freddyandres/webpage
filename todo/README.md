# Todo

Tareas, notas, hábitos y calendario en una sola app que responde una pregunta: ¿qué hago ahora?
Publicada en https://todo.bacania.com. Es HTML, CSS y JavaScript sin dependencias.

La guía de uso está en [docs/guia.md](docs/guia.md).

## Qué hace

- **Hoy:** arriba propone una sola tarea según la hora, tu próximo compromiso y la prioridad; desde ahí empiezas un bloque de foco. Debajo va el resto del día en una lista de un renglón por tarea, sin repetir la de arriba, y luego los hábitos, la nota de hoy, un versículo y una frase. Lo ocasional (acomodar, cerrar el día, «Tengo poco tiempo» y elegir secciones) está en el menú de los tres puntos.
- **Prioridades principales:** hasta tres por día, en Hoy. Van primero en la sugerencia y al acomodar el día.
- **Calendario:** día por horas, semana, mes y trimestre. Las tareas se arrastran a su hora y se estiran para cambiar su duración.
- **Acomodar mi día (timebox):** eliges qué tareas entran, cuánto dura cada una y cuánto descanso dejas; la app les pone hora en los espacios libres. Al terminar compara lo planeado con lo que marcó el reloj.
- **Cerrar el día:** pasa lo pendiente a mañana y eliges con qué empezar.
- **Imágenes:** las tareas y las notas llevan fotos de la cámara, la galería, pegadas o arrastradas. También se captura solo con una foto. Cada una se puede describir y la descripción sale en la búsqueda.
- **Fechas:** al capturar se elige el día en un calendario. En las listas, deslizar a la izquierda (o el botón del calendario, o la tecla T) cambia la fecha sin abrir la tarea. «Reprogramar» mueve todas las vencidas a la vez.
- **Tareas que se repiten:** se escriben («cada lunes y jueves», «el 5 de cada mes», «el último viernes de cada mes», «cada 3 meses hasta fin de año») o se eligen en «Repetir». Pueden terminar en una fecha o después de varias veces, contar desde el día en que se completan, saltarse una vez y mover una sola vez sin cambiar las demás. «Se repiten», en Explorar, las reúne y propone ideas. No hay repetición por horas.
- **Cada tarea es una nota:** la nota va justo debajo del nombre y «Ampliar» la abre a página completa sin que deje de ser tarea. Lleva títulos, listas, casillas, citas, imágenes, dictado, **negrita**, _cursiva_, resaltado y enlaces.
- **Tablas:** con `/tabla` o el botón Tabla. Tab pasa de celda y agrega filas, se ordenan por una columna y se pegan desde Excel, Google Sheets o una página web.
- **Plantillas:** 13 incluidas (Reunión, Prédica, Presupuesto…) y las tuyas. Se eligen dentro de cualquier nota o tarea, o al capturar. Llenan solas la fecha, la semana, el mes y la hora.
- **Historial de versiones:** muestra qué cambió y permite restaurar o copiar una versión anterior. Se guarda hasta 90 días, solo en el dispositivo y sin las imágenes. La copia `.json` lo incluye.
- **Energía:** cada tarea puede pedir poca, media o mucha («poca energía» al escribirla). En Hoy se dice cuánta hay y «Ahora» propone lo que va con ella.
- **Proyectos:** página propia (carpeta arriba en Hoy) con avance, próxima tarea, fecha límite, listas y grupos. Un proyecto termina; una lista no.
- **Enlaces:** `[[` enlaza notas, tareas y proyectos, y cada página muestra quién la menciona. Si cambia el nombre, cambian los enlaces.
- **La más importante:** una tarea por día, elegida desde Hoy; «Ahora» la propone primero.
- **Pomodoro:** trabajo y descansos con tiempos ajustables, con tarea o sin ella (`js/pomodoro.js`).
- **Notas:** reúne las notas sueltas, lo escrito en las tareas y la nota de cada día.
- **Volver:** toda pantalla menos Hoy tiene arriba un botón que regresa por donde entraste, al mismo punto de la lista. Coincide con el «atrás» del celular o del navegador.
- **Mover líneas:** en computador, arrastra los puntos que salen a la izquierda o usa Alt con las flechas. En el celular, «Ordenar» en la barra. Tocar los puntos permite duplicar o borrar.
- **Secciones plegables:** todo título pliega lo que tiene debajo, hasta otro igual o mayor, o hasta un separador. Plegar no cambia la nota, y la nota compartida sale completa.
- **Notas dentro de notas:** «Nota dentro» en la barra, o «Poner dentro de otra nota» en Más. Al borrar una se van también las que contiene, y vuelven con ella. Compartir una nota no comparte las de adentro.
- **Planes:** objetivos del año, metas de semestre y prioridades del mes, con cierres de mes, trimestre y año. Ver `docs/planes.md`.
- **Sin conexión:** la app completa queda guardada en el dispositivo.

Sin red no funcionan el ingreso con Google, la sincronización, las notas compartidas ni los pasajes de la Biblia que no hayas abierto antes. Las noticias muestran las últimas que llegaron.

Las imágenes se reducen a 2,5 megapíxeles, pierden la ubicación y los demás datos de la cámara, y quedan solo en el dispositivo: todavía no se sincronizan. La copia `.json` sí las incluye.

**Cuenta en el dispositivo:** opcional. `entradaYo()` corre antes de leer los datos, y mientras no se entra `db` queda sin valor, así que nada se carga ni se pinta. De la contraseña y del código solo se guarda la huella (PBKDF2, 600.000 vueltas). Impide abrir la app, pero no cifra IndexedDB. Con el ingreso de Google pasará a ser un bloqueo del dispositivo.

**Exportar e importar:** en Cuenta y ajustes, «Tus datos». La copia `.json` lleva tareas, notas, proyectos, hábitos, plantillas, papelera, imágenes, versiones y los ajustes de `AJ_OK`; nunca la cuenta ni los borradores. Al importar se ve qué trae, se suma a lo que hay y, si un elemento existe en los dos lados, gana el más reciente.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `public/js/datos.js` | Almacenamiento (IndexedDB), fechas y utilidades |
| `public/js/formato.js` | Negrita, enlaces, tablas y lo que se pega con formato. También lo usa la nota compartida |
| `public/js/editor.js` | Editor por líneas, barra y enlaces entre páginas |
| `public/js/versiones.js` | Historial de versiones: almacén propio, comparación y restaurar |
| `public/js/plantillas.js` | Plantillas incluidas y propias |
| `public/js/leer.js` | Entiende frases como «el lunes a las 3 pm 45 min #Proyecto !a» |
| `public/js/repetir.js` | Tareas que se repiten: la regla, cómo se dice, cómo se entiende y cómo se elige |
| `public/js/ahora.js` | Elección de la tarea, foco y cerrar el día |
| `public/js/avisos.js` | Notificaciones: permiso, hora de las tareas, plan del día y cierre |
| `public/js/timebox.js` | Acomodar el día en bloques y comparar lo planeado con lo real |
| `public/js/calendario.js` | Vistas del calendario, arrastre y archivo `.ics` |
| `public/js/planes.js` | Metas por año, semestre y mes, y sus cierres |
| `public/js/pantallas.js`, `hoja.js`, `cuadros.js` | Las demás pantallas, la hoja de tarea y los cuadros |
| `public/js/imagenes.js` | Imágenes: almacén propio, miniaturas y visor |
| `public/js/cuenta.js` | Cuenta con contraseña en este dispositivo: pantalla de entrada, recuperación y bloqueo |
| `public/js/nube.js` | Cuenta y sincronización |
| `public/sw.js` | Uso sin conexión |
| `api/noticias.js` | Titulares para Actualidad |

Una tabla es una sola línea de la nota: `{t: 'tab', x, on}`, con las celdas separadas por tabulador, las filas por salto de línea y `on` si la primera fila son títulos.

Una tarea que se repite es un solo registro: al completarla pasa a su próxima fecha y la vez hecha queda en `hist`. `rep` guarda la regla y `rep.de`, la fecha que la regla le da a esta vez; si `due` es otra, esa vez se movió.

El texto de cada línea se guarda plano, con marcas de Markdown. `rica()` lo pinta sin quitarle un solo carácter: por eso las posiciones del cursor se cuentan igual con formato o sin él.

Los archivos de `public/js` comparten el mismo ámbito global y se cargan en el orden de `index.html`.

## Probar

```bash
node construir.mjs            # crea dist/
node servir.mjs dist 4103     # noticias y Biblia de mentira
node pruebas.js http://localhost:4103   # necesita Playwright
```

Un segundo argumento corre solo las pruebas cuyo nombre lo contiene: `node pruebas.js http://localhost:4103 foco`.

## Publicar

El proyecto de Vercel es `todo-bacania`. `construir.mjs` cambia la versión de `sw.js` cuando cambia el contenido, así que cada dispositivo recibe la app nueva completa la segunda vez que la abre.

El ingreso con Google solo funciona en todo.bacania.com, no en las vistas previas.
