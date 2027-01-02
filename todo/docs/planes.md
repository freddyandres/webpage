# Planes: año, semestre y mes

## Cómo se usa

| Nivel | Qué escribes | Cuántas | Cuándo |
| --- | --- | --- | --- |
| Año | Objetivos y por qué te importan | De 3 a 5 | En enero, o cuando empieces |
| Semestre | Qué parte de cada objetivo quieres lista | 1 por objetivo | En enero y en julio |
| Mes | Las prioridades que más acercan esas metas | Hasta 3 | En los primeros días |

Desde cada meta puedes agregar tareas o unir proyectos, hábitos y tareas que ya tienes. Unir es opcional: una tarea suelta sigue siendo válida.

**El avance** se mide de una de dos formas:

- **Con una cantidad:** «2 de 12 millones». Lo que registras en una meta de mes o de semestre, si usa la misma unidad, suma también en el objetivo del año.
- **Con pasos:** tareas hechas y metas logradas, sobre el total. Las tareas que se repiten no cuentan, porque nunca se acaban.

Con más metas de las sugeridas la app avisa, pero deja agregarlas.

## Cierres

Hay cierre de **mes**, de **trimestre** y de **año**. Se abren dos días antes de terminar el periodo. Cada uno:

1. **Resume** las tareas hechas, las metas logradas y los hábitos.
2. **Pide decidir** qué pasa con cada meta abierta: lograda, pasarla al periodo que sigue o soltarla.
3. **Hace cuatro preguntas:** qué logré, qué no salió y por qué, qué aprendí, y qué sigo y qué suelto.

«Terminar el cierre» lo guarda todo como nota. Se puede actualizar después sin perder lo escrito.

El trimestre recoge las metas de sus tres meses, y también las del semestre cuando terminan juntos, en junio y diciembre. El año las recoge todas.

Al **pasar** una meta con cantidad, la nueva queda con lo que faltaba, y se lleva las tareas, los proyectos y los hábitos que siguen abiertos. La original se conserva como registro.

En **Hoy** aparece como máximo una línea, y solo si tienes metas: cerrar el periodo (desde dos días antes hasta siete después) o planear el mes (en los primeros siete días). Se apaga en «Elegir qué secciones ver».

## Cómo está hecho

El código está en `public/js/planes.js`.

- **Meta:** `{k: 'f', ob: 1, name, why, per, sobre, med, meta, va, uni, st, sig, area}`. Va como `f`, igual que las plantillas, porque el servidor de sincronización solo acepta los tipos que conoce.
- **`per`:** `2027`, `2027-S1` o `2027-01`. Los cierres usan también `2027-T1`.
- **`sobre`:** la meta más grande a la que aporta. **`sig`:** su continuación, si se pasó.
- **Uniones:** tareas, proyectos y hábitos guardan la meta en `obj`.
- **Cierre:** una nota con `ci` (el periodo) y `cf` (cuándo se terminó). Las líneas del resumen tienen un id que empieza por `rs` y se rehacen al actualizar.

## Decisiones

- **No hay cierre de semestre aparte:** sería igual al del segundo y el cuarto trimestre.
- **No se obliga a unir tareas a metas:** quita tiempo y es la queja más común en apps parecidas.
- **Hoy no muestra las metas:** esa pantalla es para saber qué hacer ahora.
