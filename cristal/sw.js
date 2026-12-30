/* Guarda la app para que abra sin conexión. Sube el número al publicar cambios. */
/* self.CDN: si la página carga los archivos desde otro servidor, su dirección. */
const C = 'cristal-7' + (self.CDN ? self.CDN.replace(/\W/g, '').slice(-24) : ''), B = self.CDN || './', O = new URL(B, location.href).origin, F = ['index.html', ...['styles.css', 'scenes.js', 'data.js', 'tags.js', 'cover.js', 'online.js', 'full.js', 'app.js', 'icon.svg', 'icon-512.png', ...['luz-baja', 'kilometro-cero', 'marea', 'ultima-planta', 'vidriera', 'primera-nieve'].flatMap(n => [`demo/${n}.mp3`, `demo/${n}.jpg`])].map(f => B + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cristal-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), mine = u.origin === location.origin || u.origin === O; if (r.method !== 'GET' || !mine && !/fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return;
  /* la página: la última versión si hay internet y la guardada si no */
  if (r.mode === 'navigate') { e.respondWith((async () => { const t = new AbortController, k = setTimeout(() => t.abort(), 3500); try { const n = await fetch(r.url, { signal: t.signal, cache: 'no-cache' }); if (n.ok) return n.redirected ? new Response(n.body, { headers: n.headers }) : n; } catch { } finally { clearTimeout(k); } return await caches.match(new URL('index.html', location.href).href) || Response.error(); })()); return; }
  e.respondWith((async () => {
    const hit = await caches.match(r.url, { ignoreSearch: mine }), range = r.headers.get('range');
    if (hit && range) { const b = await hit.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': z - a + 1, 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' } }); }
    if (hit) return hit; const n = await fetch(r); if (n.ok && !mine) { const c = await caches.open(C); c.put(r.url, n.clone()); } return n;
  })());
});
