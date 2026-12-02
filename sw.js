// Service worker: guarda la app completa para que funcione sin internet en la ruta.
// Al cambiar cualquier archivo, sube VERSION para que el teléfono descargue lo nuevo.
const VERSION = 'naturandes-v2';
const ARCHIVOS = [
  './', './index.html', './manifest.json', './css/app.css',
  './fuentes/atkinson-400.woff2', './fuentes/atkinson-700.woff2', './fuentes/bricolage-600.woff2', './fuentes/bricolage-800.woff2',
  './js/app.js', './js/db.js', './js/util.js', './js/ui.js', './js/calc.js', './js/inicial.js', './js/escaner.js', './js/lib/zxing.min.js',
  './js/vistas/inicio.js', './js/vistas/ruta.js', './js/vistas/cobros.js', './js/vistas/inventario.js', './js/vistas/mas.js',
  './js/vistas/ganado.js', './js/vistas/finanzas.js', './js/vistas/facturas.js', './js/vistas/agenda.js',
  './js/vistas/clientes.js', './js/vistas/productos.js', './js/vistas/ajustes.js',
  './iconos/favicon-48.png', './iconos/apple-touch-icon.png', './iconos/icono-192.png', './iconos/icono-512.png', './iconos/icono-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primero lo guardado (rápido y sin internet); si hay red, se actualiza por detrás.
// La tasa del dólar (otro dominio) no pasa por aquí.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const guardado = await cache.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; }).catch(() => null);
    if (guardado) { e.waitUntil(red); return guardado; }
    return (await red) || (e.request.mode === 'navigate' ? cache.match('./index.html') : Response.error());
  }));
});
