/* Entregas GPS: hace que la página abra aunque no haya señal.
   Con conexión siempre se usa la versión más nueva; sin conexión, la última que quedó guardada.
   Solo toca sus propias cachés («entregas-gps-…»): no borra ni usa las de otras páginas del mismo sitio. */
const PREFIJO = 'entregas-gps-';
const CACHE = PREFIJO + 'v1';
const PAGINAS = ['./', 'index.html'];

self.addEventListener('install', (evento) => {
  self.skipWaiting();
  evento.waitUntil(caches.open(CACHE).then((cache) =>
    Promise.all(PAGINAS.map((p) => cache.add(p).catch(() => null)))));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((c) => c.startsWith(PREFIJO) && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;                       // los envíos a la planilla no se tocan
  const url = new URL(pedido.url);
  const propio = url.origin === self.location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);
  const libreria = url.hostname === 'cdn.jsdelivr.net';      // lector de QR de respaldo
  if (!propio && !libreria) return;
  evento.respondWith(
    fetch(pedido).then((respuesta) => {
      if (respuesta && respuesta.ok) {
        const copia = respuesta.clone();
        caches.open(CACHE).then((cache) => cache.put(pedido, copia));
      }
      return respuesta;
    }).catch(() => caches.match(pedido, { ignoreSearch: true }).then((g) => g || caches.match('./')))
  );
});
