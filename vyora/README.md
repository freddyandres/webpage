# SAMSY WORLD — Un universo por descubrir

Videojuego 3D de exploración en español. Esta versión (0.1) contiene un mundo jugable, **Lumia**. La propuesta completa está en [docs/DISENO.md](docs/DISENO.md) (contiene secretos de la historia).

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

## Qué funciona
Exploración con mundo que recupera su color, creador de personaje, cinco voces intercambiables, tres actividades, cuatro personajes con conversación, diez Ecos, insignias, un compañero inventado, mapa, final con decisión y guardado en el dispositivo.

## Qué no existe todavía
Aquora, Nexora, Solara y Obsyra · multijugador · campeonatos · espacio personal · avatar con IA · aplicación de Android.

## Estructura
```
src/core.js        guardado, textura de "despertar", materiales y geometría
src/world.js       terreno, cielo, casas, secretos
src/avatar.js      personaje, vecinos, inventos y objetos con voz
src/activities.js  jardín, habitación y taller
src/story.js       textos y reglas de los acertijos
src/audio.js       música y efectos sintetizados
src/ui.js          menús, mapa y diálogos
src/main.js        controles, cámara, misiones y bucle
```

## Camino a Android (sin probar)
Empaquetar `dist/` con [Capacitor](https://capacitorjs.com), compilar en Android Studio y probar en celulares reales. Publicar exige una cuenta de Google Play Console, política de privacidad y declarar el público objetivo; si incluye menores, aplican las políticas para familias.
