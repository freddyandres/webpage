// V cambia sola en cada publicación (construir.mjs), y con ella se guarda la app completa otra vez
const V = 'todo-local', B = 'biblia-1', D = 'datos-1';
const F = ['/', '/app.css', '/fonts/archivo.woff2', '/js/datos.js', '/js/versos.js', '/js/leer.js', '/js/repetir.js', '/js/formato.js', '/js/editor.js', '/js/versiones.js', '/js/plantillas.js', '/js/imagenes.js', '/js/calendario.js', '/js/ahora.js', '/js/pomodoro.js', '/js/timebox.js', '/js/avisos.js', '/js/planes.js', '/js/pantallas.js', '/js/hoja.js', '/js/cuadros.js', '/js/nube.js', '/js/cuenta.js', '/js/acciones.js', '/manifest.webmanifest', '/icon.svg', '/icon.png', '/icon-512.png'];
// O se guarda todo o nada: así nunca quedan mezclados archivos de dos versiones
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => ![V, B, D].includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const guarda = (n, q, r) => { if (r.ok) { const c = r.clone(); caches.open(n).then(x => x.put(q, c)); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // La cuenta, el regreso de Google y las notas compartidas van siempre a la red
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(datos\/|n\/|nota|entrar|js\/(publica|entrar))/.test(u.pathname)) return;
  if (u.pathname.startsWith('/biblia/')) return e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(r => guarda(B, e.request, r))));
  // Noticias: primero la red; sin ella, las últimas que llegaron
  if (u.pathname.startsWith('/api/')) return e.respondWith(fetch(e.request).then(r => guarda(D, e.request, r)).catch(() => caches.match(e.request).then(r => r || Response.error())));
  // La app sale siempre de lo guardado: abre igual con red, con mala señal o sin ella
  const k = e.request.mode === 'navigate' ? '/' : u.pathname;
  e.respondWith(caches.open(V).then(c => c.match(k)).then(r => r || fetch(e.request)));
});
self.addEventListener('notificationclick', e => { e.notification.close(); const ir = e.notification.data || ''; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { if (!l[0]) return self.clients.openWindow('/' + (ir && '#' + ir)); l[0].postMessage({ ir }); return l[0].focus(); })); });
