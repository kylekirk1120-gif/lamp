// Lamp offline support. Bump VERSION whenever app files change so phones pick up the update.
const VERSION = 'lamp-v10';
const SHELL = ['./', 'index.html', 'app.js', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/apple-touch-icon.png', 'data/index.json', 'data/feed.json', 'data/plans.json', 'audio/af_heart/timings.json', 'audio/am_adam/timings.json', 'audio/af_heart/chapters.json'];
const DATA = 'lamp-data-v1'; // Bible books and narration: kept across app updates

self.addEventListener('install', (e) => {
  // Cache files one by one so a single missing file (e.g. a voice not uploaded yet) can't break offline use.
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== DATA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/audio\/.+\.mp3$/.test(url.pathname)) { e.respondWith(audioResponse(e.request)); return; }
  if (/\/data\/books\//.test(url.pathname)) { e.respondWith(cacheFirst(e.request, DATA)); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});

async function cacheFirst(req, name) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(name)).put(req, res.clone());
  return res;
}

// Safari asks for audio in byte ranges and won't play a plain 200 from a service worker,
// so cache the whole file once and answer each range request from it.
async function audioResponse(req) {
  const cache = await caches.open(DATA);
  let full = await cache.match(req.url);
  if (!full) {
    try {
      const res = await fetch(req.url);
      if (!res.ok) return res;
      await cache.put(req.url, res.clone());
      full = res;
    } catch (err) {
      return new Response('', { status: 504 });
    }
  }
  const range = req.headers.get('range');
  if (!range) return full;
  const buf = await full.clone().arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}
