# Bacanía · bacania.com

Portal que reúne los proyectos, en español (`/`) e inglés (`/en/`). Es un sitio estático, sin dependencias.

- `contenido.mjs`: todos los textos, proyectos y tecnologías. Es lo único que se edita para agregar un proyecto.
- `letras.py`: dibuja las letras del logo (`logo-trazos.json`).
- `build.mjs`: genera las dos páginas y el logo. Ejecuta `node bacania/build.mjs` después de cambiar textos, estilos o código.
- `public/`: lo que se publica. `bacania.js` dibuja la tilde en 3D con WebGL; sin WebGL se ven las imágenes.
- El logo une **bacán** e **IA**: «bacan» en un color y «ía» en otro (blanco y amarillo `#FFC21F` sobre turquí `#0D1C5E`; turquí y azul vivo `#2456F5` sobre fondos claros). Al entrar, la tilde salta de la a a la í.
- Los textos empiezan por el porqué: en `contenido.mjs`, `porque` es la necesidad que resuelve el proyecto, `texto` cuenta cómo y `tec` va al final.
- El fondo (`#luz`) son hojas de luz con la inclinación de la tilde, en el `tono` de cada proyecto. Sin WebGL queda un degradado fijo.
- `public/marca/`: logo (`bacania.svg`, `bacania-claro.svg`), símbolo e íconos.
- `public/media/`: por proyecto, un `.jpg`, un `.mp4` y un `.webm` de unos 6 segundos sin sonido (1536 × 960 o 1120 × 700, y 690 × 1500 si es una app vertical).

## Publicar

Proyecto de Vercel aparte, con *Root Directory* `bacania`. No comparte nada con «Unidos por una Patita», que usa la raíz del repositorio.
