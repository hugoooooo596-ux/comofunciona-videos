/* Guarda la app para que abra al momento y sin conexión. Sube el número al publicar cambios.
   self.RAW: dirección de los archivos si la página está en otro sitio; aquí se sirven como propios, con su tipo correcto. */
const V = 11, C = 'cristal-' + V + (self.RAW ? '-' + self.RAW.replace(/\W/g, '').slice(-19, -7) : ''), at = f => new URL(f, location.href).href;
const APP = ['index.html', 'styles.css', 'scenes.js', 'data.js', 'tags.js', 'cover.js', 'online.js', 'full.js', 'spotify.js', 'app.js', 'icon.svg', 'icon-512.png'], DEMO = ['luz-baja', 'kilometro-cero', 'marea', 'ultima-planta', 'vidriera', 'primera-nieve'].flatMap(n => [`demo/${n}.jpg`, `demo/${n}.mp3`]);
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg' }, wait = ms => new Promise(r => setTimeout(r, ms));
async function get(f) {
  for (let i = 0; ; i++) try {
    const r = await fetch(self.RAW ? self.RAW + f : at(f), self.RAW ? {} : { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); let b = await r.blob();
    if (self.RAW && f === 'index.html') b = (await b.text()).replace('rel="apple-touch-icon" href="', '$&' + self.RAW); return new Response(b, { headers: { 'Content-Type': MIME[f.split('.').pop()] } });
  } catch (e) { if (i > 3) throw e; await wait(500 * 2 ** i); }
}
const keep = async f => { const r = await get(f); await (await caches.open(C)).put(at(f), r.clone()); return r; };
self.addEventListener('install', e => e.waitUntil(Promise.all(APP.map(keep)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cristal-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
/* las canciones de prueba se guardan después, sin retrasar la apertura */
self.addEventListener('message', e => { if (e.data === 'demo') e.waitUntil((async () => { const c = await caches.open(C); for (const f of DEMO) if (!await c.match(at(f))) await keep(f).catch(() => { }); })()); });
const part = async (hit, range) => { const b = await hit.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': z - a + 1, 'Content-Type': hit.headers.get('Content-Type'), 'Accept-Ranges': 'bytes' } }); };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), mine = u.origin === location.origin; if (r.method !== 'GET' || !mine && !/fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return;
  e.respondWith((async () => {
    const c = await caches.open(C); if (r.mode === 'navigate') return await c.match(at('index.html')) || fetch(r);
    let hit = await c.match(mine ? u.origin + u.pathname : r.url); const f = u.href.slice(at('./').length).split('?')[0]; if (!hit && mine && (APP.includes(f) || DEMO.includes(f))) hit = await keep(f).catch(() => null);
    if (hit) return r.headers.get('range') ? part(hit, r.headers.get('range')) : hit; const n = await fetch(r); if (n.ok && !mine) c.put(r.url, n.clone()); return n;
  })());
});
