/* Simuladores Emilio · service worker (programa que el navegador corre aparte para que el sitio se instale como app).
   Cubre solo /simuladores-emilio/ (su carpeta). Páginas y JSON: primero la red (los simuladores se actualizan a diario)
   y, sin internet, la última copia guardada. Imágenes y tipografías: de la caché.
   OJO: comparte origen (militomtzc-lang.github.io) con ISAC GAMES, y las cachés son por origen: aquí solo se
   tocan las cachés que empiezan con PREFIJO. Para forzar a todos a soltar la caché, sube VERSION. */
const PREFIJO = 'sims-emilio-';
const VERSION = PREFIJO + 'v1';
const BASICOS = ['./', 'manifest.json', 'icon.svg'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(BASICOS)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fuente = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== self.location.origin && !fuente) return;   // APIs y otros dominios: directo a la red
  const estatico = fuente || /\.(webp|png|jpe?g|svg|woff2?)$/i.test(url.pathname);
  const guardar = res => {
    if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
    return res;
  };
  if (estatico) {
    ev.respondWith(caches.match(req).then(hit => hit || fetch(req).then(guardar)));
    return;
  }
  ev.respondWith(fetch(req, { cache: 'no-cache' }).then(guardar)
    .catch(() => caches.match(req).then(hit => hit || caches.match('./'))));
});
