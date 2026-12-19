const CACHE_NAME = 'gamewiki-v5';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './src/main.js?v=2.5',
    './src/styles.css?v=2.5',
    './src/data.js?v=2.5',
    './src/rawg-api.js?v=2.5',
    './src/search-functions.js?v=2.5',
    './src/achievements.js?v=2.5',
    './public/logo.png',
    './public/icons/icon-192.png',
    './public/icons/icon-512.png'
];

// Install Event
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('✅ Service Worker: Caching Assets');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// Activate Event
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cache => {
                    if (cache !== CACHE_NAME) {
                        console.log('🧹 Service Worker: Clearing Old Cache');
                        return caches.delete(cache);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch Event
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (!url.protocol.startsWith('http')) return;
    if (url.origin !== self.location.origin) return;

    // Never cache API proxies or serverless endpoints
    if (
        url.pathname.includes('/.netlify/functions/') ||
        url.pathname.includes('/api/') ||
        req.url.includes('api.rawg.io') ||
        req.url.includes('cheapshark.com') ||
        req.url.includes('wikipedia.org') ||
        req.url.includes('open.er-api.com') ||
        req.url.includes('allorigins.win')
    ) {
        return;
    }

    // Navigation requests: network-first with offline fallback to index.html
    if (req.mode === 'navigate') {
        event.respondWith(
            fetch(req)
                .then(networkResponse => {
                    if (networkResponse && networkResponse.ok) {
                        const copy = networkResponse.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
                    }
                    return networkResponse;
                })
                .catch(() => caches.match('./index.html'))
        );
        return;
    }

    // Same-origin static assets: stale-while-revalidate
    event.respondWith(
        caches.open(CACHE_NAME).then(cache => {
            return cache.match(req).then(cachedResponse => {
                const fetchPromise = fetch(req).then(networkResponse => {
                    if (networkResponse && networkResponse.ok) {
                        cache.put(req, networkResponse.clone());
                    }
                    return networkResponse;
                }).catch(() => cachedResponse);

                return cachedResponse || fetchPromise;
            });
        })
    );
});
