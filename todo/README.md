# Todo

Tareas, notas, hábitos y calendario en una sola app que responde una pregunta: ¿qué hago ahora?
Publicada en https://todo.bacania.com. Es HTML, CSS y JavaScript sin dependencias.

## Qué hace

- **Hoy:** propone una sola tarea según la hora, tu próximo compromiso, la prioridad y el tiempo que tienes. Desde ahí empiezas un bloque de foco.
- **Calendario:** día por horas, semana, mes y trimestre. Las tareas se arrastran a su hora y se estiran para cambiar su duración.
- **Acomodar mi día:** les pone hora a las tareas de hoy en los espacios libres.
- **Cerrar el día:** pasa lo pendiente a mañana y eliges con qué empezar.
- **Sin conexión:** la app completa queda guardada en el dispositivo.

Sin red no funcionan el ingreso con Google, la sincronización, las notas compartidas ni los pasajes de la Biblia que no hayas abierto antes. Las noticias muestran las últimas que llegaron.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `public/js/datos.js` | Almacenamiento (IndexedDB), fechas y utilidades |
| `public/js/leer.js` | Entiende frases como «el lunes a las 3 pm 45 min #Proyecto !a» |
| `public/js/ahora.js` | Elección de la tarea, foco, avisos, acomodar y cerrar el día |
| `public/js/calendario.js` | Vistas del calendario, arrastre y archivo `.ics` |
| `public/js/pantallas.js`, `hoja.js`, `cuadros.js` | Las demás pantallas, la hoja de tarea y los cuadros |
| `public/js/nube.js` | Cuenta y sincronización |
| `public/sw.js` | Uso sin conexión |
| `api/noticias.js` | Titulares para Actualidad |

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
