// Genera las dos páginas (español e inglés) y los archivos del logo. Uso: node bacania/build.mjs
import { writeFileSync as W, readFileSync as R, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { proyectos, tecnologias, textos, SITIO } from './contenido.mjs';
const dir = new URL('./public/', import.meta.url), en = f => new URL(f, dir);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// cada palabra dentro de una ventana, para que suba desde el corte
const mascara = s => s.replace(/\b(de|una|el) /gi, '$1\u00a0').split(' ').map(w => `<span class="m"><span>${w}</span></span>`).join(' ');
const v = f => f + '?v=' + createHash('sha1').update(R(en('.' + f))).digest('hex').slice(0, 8);
// una versión por proyecto: cambia si cambia su video, para que nadie siga viendo el anterior
const vm = id => createHash('sha1').update(R(en(`./media/${id}.mp4`))).digest('hex').slice(0, 8);

// ---- logo
const trazos = JSON.parse(R(new URL('./logo-trazos.json', import.meta.url)));
const TILDE = trazos.tilde;
// «bacan» en un color; «ía», con su tilde, en otro: bacán + IA
const TURQUI = '#0D1C5E', SOL = '#FFC21F', VIVO = '#2456F5';
const palabra = (tinta, ia, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -400 4236 1024"${extra}>${trazos.letras.map((d, i) => `<path class="letra${i > 4 ? ' ia' : ''}" fill="${i > 4 ? ia : tinta}" fill-rule="evenodd" d="${d}"/>`).join('')}<path class="tilde" fill="${ia}" d="${TILDE}"/></svg>`;
const IA = [...trazos.letras.slice(5), TILDE].map(d => `<path fill-rule="evenodd" d="${d}"/>`).join('');
const simbolo = (tinta, fondo) => fondo
  ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="${fondo}" d="M0 0h512v512H0z"/><g fill="${tinta}" transform="translate(112 222) scale(.3245) translate(-3350 0)">${IA}</g></svg>`
  : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3350 -400 886 1020"><g fill="${tinta}">${IA}</g></svg>`;
mkdirSync(en('marca/'), { recursive: true }); mkdirSync(en('en/'), { recursive: true });
W(en('marca/bacania.svg'), palabra(TURQUI, VIVO));
W(en('marca/bacania-claro.svg'), palabra('#FFFFFF', SOL));
W(en('marca/simbolo.svg'), simbolo(VIVO));
W(en('marca/icono.svg'), simbolo(SOL, TURQUI));

// ---- páginas
for (const t of Object.values(textos)) {
  const L = t.lang, tec = x => (L === 'en' && x.en) || x.n;
  const porNombre = Object.fromEntries(tecnologias.map(x => [x.n, x]));
  for (const p of proyectos) for (const x of p.tec) if (!porNombre[x]) throw Error(`${p.id}: tecnología sin definir: ${x}`);
  const arts = proyectos.map((p, i) => {
    const media = `<img src="/media/${p.id}.jpg?v=${vm(p.id)}" alt="${esc(t.video + ' ' + p.nombre)}" width="${p.vertical ? 690 : 1120}" height="${p.vertical ? 1500 : 700}" ${i ? 'loading="lazy"' : ''}>`;
    return `
      <article class="proyecto${p.vertical ? ' vertical' : ''}" id="${p.id}" data-id="${p.id}" data-v="${vm(p.id)}" data-tono="${p.tono}" aria-label="${esc(p.nombre)}"><div class="fijo">
        <div class="ficha">
          <h3>${mascara(esc(p.porque[L]))}</h3>
          <p class="quien">${esc(p.nombre)}</p>
          <p>${esc(p.texto[L])}</p>
          <ul class="tecs">${p.tec.map(x => `<li>${esc(tec(porNombre[x]))}</li>`).join('')}</ul>
          ${p.url ? `<a class="boton" href="${p.url}" target="_blank" rel="noopener">${esc(p.enlace ? p.enlace[L] : t.visitar)}</a>` : ''}
        </div>
        <div class="escena"><div class="pantalla">${media}</div></div>
      </div></article>`;
  }).join('');
  const tabla = `<table><thead><tr><th scope="col"><span class="oculto">${t.tecCol}</span></th>${proyectos.map(p => `<th scope="col"><a href="#${p.id}">${esc(p.nombre)}</a></th>`).join('')}</tr></thead><tbody>${tecnologias.map(x => `<tr><th scope="row">${esc(tec(x))}</th>${proyectos.map(p => `<td>${p.tec.includes(x.n) ? `<i></i><span class="oculto">${t.usa}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const lista = `<dl>${tecnologias.map(x => `<div><dt>${esc(tec(x))}</dt><dd>${proyectos.filter(p => p.tec.includes(x.n)).map(p => `<a href="#${p.id}">${esc(p.nombre)}</a>`).join(', ')}</dd></div>`).join('')}</dl>`;
  W(en(L === 'es' ? 'index.html' : 'en/index.html'), `<!doctype html>
<html lang="${L}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(t.titulo)}</title>
  <meta name="description" content="${esc(t.desc)}">
  <meta name="theme-color" content="${TURQUI}">
  <link rel="canonical" href="${SITIO}${t.ruta}">
  <link rel="alternate" hreflang="es" href="${SITIO}/"><link rel="alternate" hreflang="en" href="${SITIO}/en/"><link rel="alternate" hreflang="x-default" href="${SITIO}/">
  <meta property="og:type" content="website"><meta property="og:url" content="${SITIO}${t.ruta}">
  <meta property="og:title" content="${esc(t.titulo)}"><meta property="og:description" content="${esc(t.desc)}">
  <meta property="og:image" content="${SITIO}/marca/og-${L}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/marca/icono.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/marca/icono-180.png">
  <link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${v('/estilos.css')}">
  <script src="${v('/bacania.js')}" defer></script>
</head>
<body>
  <a class="saltar" href="#proyectos">${t.saltar}</a>
  <canvas id="luz" aria-hidden="true"></canvas>
  <canvas id="prisma" aria-hidden="true"></canvas>
  <header class="barra">
    <a class="simbolo" href="#inicio" aria-label="Bacanía">${simbolo('currentColor').replace('viewBox', 'aria-hidden="true" viewBox')}</a>
    <nav>${t.nav.map(([h, x]) => `<a href="${h}">${x}</a>`).join('')}</nav>
    <div class="ajustes"><button id="sonido" type="button" data-on="${t.sonidoOn}" data-off="${t.sonidoOff}" hidden>${t.sonidoOn}</button><a href="${t.otra.ruta}" hreflang="${t.otra.lang}" lang="${t.otra.lang}">${t.otra.txt}</a></div>
  </header>
  <nav class="indice" aria-label="${t.proyectos}">${proyectos.map(p => `<a href="#${p.id}"><span>${esc(p.nombre)}</span></a>`).join('')}</nav>
  <main>
    <section class="portada" id="inicio">
      <div class="lema">
        <h1>${mascara(t.h1).replace(/ó/g, '<span class="til">ó</span>')}</h1>
        <p>${t.intro}</p>
        <a class="boton" href="#proyectos">${t.cta}</a>
      </div>
      <div class="palabra">${palabra('#FFFFFF', SOL, ' role="img" aria-label="bacanía"')}</div>
    </section>
    <section class="proyectos" id="proyectos" aria-labelledby="t-proyectos">
      <h2 class="oculto" id="t-proyectos">${t.proyectos}</h2>${arts}
    </section>
    <section class="tecnologia" id="tecnologia">
      <h2>${mascara(t.tecT)}</h2>
      <p>${t.tecP}</p>
      ${tabla}
      ${lista}
    </section>
    <section class="nombre" id="nombre">
      <h2>${mascara(t.nomT)}</h2>
      <dl>${t.nomD.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    </section>
  </main>
  <footer>
    <div class="palabra">${palabra('#FFFFFF', SOL, ' role="img" aria-label="bacanía"')}</div>
    <p>${t.pie}</p><a href="#inicio">${t.arriba}</a>
  </footer>
</body>
</html>
`);
}
W(en('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITIO}/</loc></url><url><loc>${SITIO}/en/</loc></url></urlset>\n`);
W(en('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITIO}/sitemap.xml\n`);
console.log('Listo: index.html, en/index.html y marca/');
