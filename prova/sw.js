// Serve solo a rendere l'app installabile; non salva nulla, così ogni apertura prende la versione nuova.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
