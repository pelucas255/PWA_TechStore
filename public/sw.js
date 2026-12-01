const CACHE_NAME = 'techstore-v3';

const ARCHIVOS_PRECACHE = [
    '/',
    '/index.html',
    '/manifest.json',
    '/offline.html',
    '/css/styles.css',
    '/js/app.js',
    '/js/auth.js',
    '/js/weather.js',
    '/js/products.js',
    '/js/paypal.js',
    '/images/icon-192.png',
    '/images/icon-512.png',
    '/images/teclado.jpg',
    '/images/audifonos.jpg',
    '/images/laptop.jpg',
    '/images/producto-default.jpg'
];

// Instalar: guardar únicamente archivos locales que sí existen.
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ARCHIVOS_PRECACHE))
            .then(() => self.skipWaiting())
    );
});

// Activar: limpiar versiones anteriores.
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys.filter(key => key.startsWith('techstore-') && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Navegación: intentar red y mostrar offline.html si no hay conexión.
// Otros GET locales: red primero y caché como respaldo.
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    // No guardar respuestas de API que dependan de sesión o datos dinámicos.
    if (url.pathname.startsWith('/api/')) {
        event.respondWith(
            fetch(request).catch(() => new Response(
                JSON.stringify({ message: 'Esta función necesita conexión a Internet.' }),
                { status: 503, headers: { 'Content-Type': 'application/json' } }
            ))
        );
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(async () => {
                return (await caches.match('/offline.html')) ||
                    new Response('Sin conexión', { status: 503 });
            })
        );
        return;
    }

    event.respondWith(
        fetch(request)
            .then(response => {
                if (response.ok) {
                    const copia = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(request, copia));
                }
                return response;
            })
            .catch(async () => {
                return (await caches.match(request)) ||
                    new Response('', { status: 503, statusText: 'Sin conexión' });
            })
    );
});
