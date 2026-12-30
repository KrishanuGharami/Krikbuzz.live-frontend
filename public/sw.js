const CACHE_NAME = 'krikbuzz-live-v1';
const PUBLIC_SCORE_PATHS = [
  '/api/matches',
  '/api/matches/demo',
  '/api/matches/demo/leaderboard',
];

const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // NEVER cache WebSocket, auth, chat, predictions, or AI requests
  if (
    url.pathname.startsWith('/ws') ||
    url.pathname.startsWith('/api/auth') ||
    url.pathname.includes('/chat') ||
    url.pathname.includes('/predictions') ||
    url.pathname.includes('/ask') ||
    url.pathname.includes('/simulate')
  ) {
    return;
  }

  // Network-first for public match scorecard data so offline users see last known score
  if (PUBLIC_SCORE_PATHS.some((p) => url.pathname === p)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Skip other API endpoints
  if (url.pathname.startsWith('/api/')) return;

  // Stale-while-revalidate for static assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
