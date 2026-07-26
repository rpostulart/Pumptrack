/* Pumptrack Rush service worker
 *
 * Versiebeheer: verhoog VERSION bij elke nieuwe upload. De browser ziet dat dit
 * bestand byte-voor-byte is veranderd, installeert de nieuwe worker naast de
 * oude, en de pagina laat dan zelf een balkje "nieuwe versie" zien. De speler
 * beslist wanneer hij bijwerkt, zodat een update nooit een lopende etappe
 * onderbreekt.
 */
const VERSION = 'v1.0.0';
const CACHE = 'pumptrack-' + VERSION;

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png',
  './icons/favicon-64.png'
];

self.addEventListener('install', (e) => {
  // Geen skipWaiting hier: de nieuwe versie blijft wachten tot de speler
  // er zelf op tikt.
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (err) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'VERSION') {
    if (e.source) e.source.postMessage({ type: 'VERSION', version: VERSION });
  }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // externe verzoeken laten we los

  const isPagina = req.mode === 'navigate' ||
                   url.pathname.endsWith('.html') ||
                   url.pathname.endsWith('/');

  if (isPagina) {
    // Netwerk eerst voor de pagina zelf, zodat een nieuwe versie binnenkomt
    // zodra die er is. Zonder netwerk val je terug op de cache.
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const c = await caches.open(CACHE);
        c.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match(req)) ||
               (await caches.match('./index.html')) ||
               new Response('Offline en niets in de cache.', {
                 status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
               });
      }
    })());
    return;
  }

  // Iconen en manifest: uit de cache, en op de achtergrond verversen.
  e.respondWith((async () => {
    const cached = await caches.match(req);
    const netwerk = fetch(req).then((res) => {
      if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
      return res;
    }).catch(() => null);
    return cached || (await netwerk) || new Response('', { status: 504 });
  })());
});
