/* أسرة البطاركة - Service Worker
 * بيخلي الموقع يفتح ويشتغل من غير نت:
 * - الصفحة الرئيسية: بتتحمل من النت لو متاح (عشان التحديثات توصل)، ومن الكاش لو مفيش نت.
 * - ملفات الموقع والمكتبات (Tailwind وFirebase وxlsx وFont Awesome والخطوط): من الكاش.
 * - طلبات Firebase مبتتكاشش خالص؛ المزامنة بتتعمل من الصفحة نفسها (التعديلات المعلّقة بتترفع لما النت يرجع).
 */
const CACHE_PREFIX = 'church-platform-';
const CACHE_NAME = CACHE_PREFIX + 'v10';
const SCOPE = self.registration.scope;
const PAGE_URL = new URL('index.html', SCOPE).href;
const PAGE_NETWORK_TIMEOUT_MS = 4000;

const APP_FILES = ['index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'platform-bg.jpg'];
const CDN_FILES = [
  'https://cdn.tailwindcss.com',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-regular-400.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2',
  'https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cairo:wght@400;600;700;800;900&display=swap'
];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'www.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

function withTimeout(promise, ms) {
  let timer = null;
  const guard = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer));
}

// نحاول cors الأول (عشان الخطوط والـ CSS)، ولو الموقع مش بيسمح نرجع لـ no-cors (مناسب للسكريبتات)
async function precache(cache, url) {
  for (const mode of ['cors', 'no-cors']) {
    try {
      const req = new Request(url, { mode, cache: 'reload' });
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') {
        await cache.put(req, res);
        return;
      }
    } catch (e) { /* ملف مش متاح دلوقتي: منوقفش التثبيت بسببه */ }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all([
      ...APP_FILES.map((f) => precache(cache, new URL(f, SCOPE).href)),
      ...CDN_FILES.map((u) => precache(cache, u))
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names.filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE_NAME).map((n) => caches.delete(n))
    );
    await self.clients.claim();
  })());
});

async function pageResponse(req) {
  const cache = await caches.open(CACHE_NAME);
  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(PAGE_URL, res.clone()).catch(() => {});
    return res;
  });
  network.catch(() => {});
  try {
    return await withTimeout(network, PAGE_NETWORK_TIMEOUT_MS);
  } catch (e) {
    const cached = await cache.match(PAGE_URL);
    if (cached) return cached;
    try {
      return await network;
    } catch (err) {
      return new Response('التطبيق مش متاح بدون نت. افتحه مرة واحدة وأنت متصل بالإنترنت.', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
  }
}

async function staleWhileRevalidate(event, req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  event.waitUntil(network);
  if (cached) return cached;
  return (await network) || Response.error();
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req, { ignoreVary: true });
  // الرد المبهم (opaque) ممنوع يتقدم لطلب cors (زي الخطوط)، فنعتبره غايب ونجيبه من النت
  if (cached && !(req.mode === 'cors' && cached.type === 'opaque')) return cached;
  try {
    const res = await fetch(req);
    if (res.ok || res.type === 'opaque') cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (e) {
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      event.respondWith(pageResponse(req));
    } else {
      event.respondWith(staleWhileRevalidate(event, req));
    }
    return;
  }

  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(req));
  }
});
