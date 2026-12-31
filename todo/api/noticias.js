// Titulares de Google News por tema. Temas fijos: no sirve como proxy abierto.
const Q = 'hl=es-419&gl=CO&ceid=CO:es-419';
// nombre, sección y búsqueda de respaldo si la sección falla o llega vacía
const TEMAS = [
  ['Cali', 'geo/Cali', 'Cali Valle del Cauca'],
  ['Colombia', 'topic/NATION', 'Colombia'],
  ['Tecnología', 'topic/TECHNOLOGY', 'tecnología inteligencia artificial'],
  ['Salud', 'topic/HEALTH', 'salud'],
  ['Economía', 'topic/BUSINESS', 'economía Colombia dólar'],
  ['Ciencia', 'topic/SCIENCE', 'ciencia'],
];
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => e[0] === '#'
    ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] || m).trim();
const tag = (x, t) => dec((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || '');

async function traer(url) {
  const r = await fetch('https://news.google.com/rss/' + url, { signal: AbortSignal.timeout(4500) });
  if (!r.ok) throw new Error(r.status);
  const xml = await r.text(), limite = Date.now() - 36 * 36e5;
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
    const fuente = tag(x, 'source'), t = tag(x, 'title');
    return { titulo: fuente && t.endsWith(' - ' + fuente) ? t.slice(0, -fuente.length - 3) : t, fuente, url: tag(x, 'link'), hora: Date.parse(tag(x, 'pubDate')) };
  }).filter(i => i.titulo && i.url.startsWith('https://') && i.hora > limite);
  if (!items.length) throw new Error('vacio');
  return items.slice(0, 6);
}

module.exports = async (req, res) => {
  const temas = await Promise.all(TEMAS.map(async ([nombre, seccion, busqueda]) => {
    const items = await traer(`headlines/section/${seccion}?${Q}`).catch(() => traer(`search?q=${encodeURIComponent(busqueda + ' when:1d')}&${Q}`)).catch(() => []);
    return { nombre, items };
  }));
  const hay = temas.some(t => t.items.length);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  // Quince minutos en la red de Vercel; un fallo no se guarda
  res.setHeader('Cache-Control', hay ? 'public, s-maxage=900, stale-while-revalidate=3600' : 'no-store');
  res.statusCode = hay ? 200 : 502;
  res.end(JSON.stringify(hay ? { temas, hora: Date.now() } : { error: 'sin-noticias' }));
};
