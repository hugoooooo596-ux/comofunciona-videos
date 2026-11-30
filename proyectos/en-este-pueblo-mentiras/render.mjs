// Renderiza la escena con Chromium sin pantalla.
//   node render.mjs <node_modules_dir> <build_dir> stills <carpeta> t1 t2 ...
//   node render.mjs <node_modules_dir> <build_dir> video <salida.mp4> [inicio fin]
//   node render.mjs <node_modules_dir> <build_dir> info
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const [NM, BUILD, MODE, ...ARGS] = process.argv.slice(2);
const FPS = 30;

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  let f;
  if (u.startsWith('/node_modules/')) f = path.join(NM, u.slice('/node_modules/'.length));
  else if (u.startsWith('/build/')) f = path.join(BUILD, u.slice('/build/'.length));
  else f = path.join(HERE, u === '/' ? 'escena.html' : u);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[página]', m.type(), m.text()); });
page.on('pageerror', (e) => console.log('[página] ERROR', e.message));
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => window.__ready === true && typeof window.prepare === 'function', null, { timeout: 60000 });
const info = await page.evaluate(() => window.prepare());
fs.writeFileSync(path.join(BUILD, 'eventos.json'), JSON.stringify(info, null, 1));

const grab = async (t, q) => {
  const url = await page.evaluate(([tt, qq]) => window.frame(tt, qq), [t, q]);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};

if (MODE === 'info') {
  console.log(JSON.stringify({ end: info.end, cuts: info.cuts.length, chunks: info.chunks }));
} else if (MODE === 'stills') {
  const [dir, ...ts] = ARGS;
  fs.mkdirSync(dir, { recursive: true });
  for (const ts_ of ts) {
    const t0 = Date.now();
    const buf = await grab(parseFloat(ts_), 0.9);
    fs.writeFileSync(path.join(dir, `t${parseFloat(ts_).toFixed(2).padStart(6, '0')}.jpg`), buf);
    console.log(`t=${ts_} ${Date.now() - t0} ms`);
  }
} else if (MODE === 'video') {
  const [out, a, b] = ARGS;
  const start = a ? parseFloat(a) : 0, end = b ? parseFloat(b) : info.end;
  const f0 = Math.round(start * FPS), f1 = Math.round(end * FPS);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const buf = await grab(f / FPS, 0.95);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 60 === 0) console.log(`fotograma ${f}/${f1} (${((Date.now() - t0) / 1000 / Math.max(1, f - f0 + 1)).toFixed(2)} s/fot)`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`listo ${out} en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();
server.close();
