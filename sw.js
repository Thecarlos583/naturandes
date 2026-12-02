// La app se mudó a https://naturandes-app.web.app/
// Este service worker borra lo guardado, se da de baja y manda a la app nueva.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('https://naturandes-app.web.app/');
  })());
});
