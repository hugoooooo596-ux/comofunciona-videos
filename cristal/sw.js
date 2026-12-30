/* Guarda la app para que abra sin conexión. Sube el número al publicar cambios. */
const C = 'cristal-3', F = ['./', 'styles.css', 'scenes.js', 'data.js', 'tags.js', 'cover.js', 'online.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-512.png', ...['luz-baja', 'kilometro-cero', 'marea', 'ultima-planta', 'vidriera', 'primera-nieve'].flatMap(n => [`demo/${n}.mp3`, `demo/${n}.jpg`])];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cristal-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.host))) return;
  e.respondWith((async () => {
    const hit = await caches.match(r.url, { ignoreSearch: u.origin === location.origin }), range = r.headers.get('range');
    if (hit && range) { const b = await hit.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': z - a + 1, 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' } }); }
    if (hit) return hit; const n = await fetch(r); if (n.ok && u.origin !== location.origin) { const c = await caches.open(C); c.put(r.url, n.clone()); } return n;
  })());
});
