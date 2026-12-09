// Service worker van CheckUp: pushmeldingen tonen en de app openen bij tikken.
// Houdt bij wanneer de laatste push binnenkwam (voor de meldingen-controle in Instellingen).
const VERSIE = 'checkup-sw-2';
const DIAG = 'checkup-diagnose';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function noteer(sleutel, waarde) {
  try {
    const c = await caches.open(DIAG);
    await c.put(new Request(`./__diag/${sleutel}`), new Response(JSON.stringify(waarde)));
  } catch (e) { /* niet belangrijk */ }
}

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  event.waitUntil((async () => {
    await noteer('laatste-push', { tijd: Date.now(), titel: data.title || '', versie: VERSIE });
    try {
      await self.registration.showNotification(data.title || 'CheckUp', {
        body: data.body || '',
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        tag: `checkup-${Date.now()}`,
        data: { url: data.url || './' },
      });
      await noteer('laatste-tonen', { tijd: Date.now(), gelukt: true });
    } catch (e) {
      await noteer('laatste-tonen', { tijd: Date.now(), gelukt: false, fout: String(e) });
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow(event.notification.data?.url || './');
  })());
});
