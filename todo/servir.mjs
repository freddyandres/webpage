// Servidor para probar en el computador: node servir.mjs dist 4103. Las noticias y la Biblia son de mentira.
import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = path.resolve(process.argv[2]), port = +process.argv[3];
const T = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.json': 'application/json' };
const CSP = JSON.parse(fs.readFileSync(new URL('vercel.json', import.meta.url), 'utf8')).headers[0].headers[0].value;
http.createServer((q, r) => {
  const p = new URL(q.url, 'http://x').pathname, j = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(typeof o === 'string' ? o : JSON.stringify(o)); };
  if (p === '/datos/yo') return j({ listo: false, cuenta: null });
  if (p === '/api/noticias') return j({ hora: Date.now(), temas: [{ nombre: 'Cali', items: [{ titulo: 'Titular de prueba para la vista de actualidad', fuente: 'Medio', url: 'https://example.com/a', hora: Date.now() }] }] });
  if (p.startsWith('/biblia/')) return j({ verses: Array.from({ length: 176 }, (_, i) => ({ verse: i + 1, text: 'Encomienda á Jehová tus obras, y tus pensamientos serán afirmados.' })) });
  let f = path.join(dir, p === '/' ? 'index.html' : p.startsWith('/n/') ? 'nota.html' : p); if (!f.startsWith(dir) || !fs.existsSync(f)) return j({ error: 'no' }, 404);
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(port, () => console.log('listo', port));
