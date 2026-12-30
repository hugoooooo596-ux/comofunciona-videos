'use strict';
{
/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = p => p + Math.random().toString(36).slice(2, 10), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mmss = s => { s = Math.max(0, Math.round(s || 0)); const h = s / 3600 | 0, m = (s / 60 | 0) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nsong = n => n === 1 ? '1 canción' : n + ' canciones', IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (IOS) root.classList.add('ios');
for (const e of $$('[data-i]')) e.insertAdjacentHTML('afterbegin', ic(e.dataset.i));

/* ---------- almacenamiento: IndexedDB para la música, localStorage para lo demás ---------- */
const DB = {
  mem: { tracks: new Map, blobs: new Map, env: new Map }, d: null,
  open: () => new Promise(r => { try { const q = indexedDB.open('cristal', 1); q.onupgradeneeded = () => ['tracks', 'blobs', 'env'].forEach(s => q.result.createObjectStore(s)); q.onsuccess = () => { DB.d = q.result; r(); }; q.onerror = q.onblocked = () => r(); } catch { r(); } }),
  run: (s, m, f) => new Promise((r, j) => { const t = DB.d.transaction(s, m), q = f(t.objectStore(s)); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => j(t.error); }),
  get: (s, k) => DB.d ? DB.run(s, 'readonly', o => o.get(k)) : Promise.resolve(DB.mem[s].get(k)),
  all: s => DB.d ? DB.run(s, 'readonly', o => o.getAll()) : Promise.resolve([...DB.mem[s].values()]),
  put: (s, k, v) => DB.d ? DB.run(s, 'readwrite', o => o.put(v, k)) : Promise.resolve(DB.mem[s].set(k, v)),
  del: (s, k) => DB.d ? DB.run(s, 'readwrite', o => o.delete(k)) : Promise.resolve(DB.mem[s].delete(k)),
};
const themeLook = t => ({ ...BASE, pal: SCENES.find(s => s.id === t.scene).pal, ...t, n: undefined, theme: t.n });
let S = { look: themeLook(THEMES[0]), name: 'Cristal', lists: SEED.lists, folders: SEED.folders, saved: [], ups: [], fx: { eq: [0, 0, 0, 0, 0, 0, 0], rate: 1, keep: true, rev: 0 }, vol: .9, home: { hero: true, lists: true, amb: true, rec: true, top: true }, sort: 'added', motion: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'off' : 'full', q: null, seeded: false, v: 2, sharp: false };
let fresh = true;
try { const s = JSON.parse(localStorage.getItem('cristal')); if (s) { if (!s.v) { if (s.look && !s.look.theme) s.saved = [{ ...BASE, panel: 'glass', covers: 'color', ...s.look, n: 'Lo que tenía antes' }, ...(s.saved || [])]; delete s.look; for (const l of s.lists || []) if (/^l[123]$/.test(l.id)) l.amb = ''; } S = { ...S, ...s, look: { ...BASE, ...(s.look || S.look) }, v: 2, fx: { ...S.fx, ...s.fx }, home: { ...S.home, ...s.home } }; fresh = false; } } catch { }
let svT; const save = () => { clearTimeout(svT); svT = setTimeout(saveNow, 250); };
const saveNow = () => { try { localStorage.setItem('cristal', JSON.stringify({ ...S, q: { list: Q.list.slice(0, 2000), i: Q.i, src: Q.src, name: Q.name, sh: Q.sh, rep: Q.rep, orig: Q.orig?.slice(0, 2000), t: A.currentTime || 0 } })); } catch { } };
addEventListener('pagehide', () => saveNow());

let TR = new Map; const T = id => TR.get(id), putT = t => DB.put('tracks', t.id, t).catch(() => { });
const Q = { list: [], i: 0, src: '', name: '', sh: false, rep: 0, orig: null };
const cur = () => T(Q.list[Q.i]);

/* ---------- carátulas ---------- */
const urls = new Map;
const blobUrl = async k => { if (urls.has(k)) return urls.get(k); const b = await DB.get('blobs', k); if (!b) return null; const u = URL.createObjectURL(b); urls.set(k, u); return u; };
const imgK = (k, seed, alt = '') => `<img class="cv" alt="${esc(alt)}" draggable="false" src="${urls.get(k) || gen(seed)}"${urls.has(k) ? '' : ` data-cv="${esc(k)}"`}>`;
const tc = t => !t ? `<img class="cv" alt="" src="${gen('x')}">` : t.cov ? imgK('c:' + t.id, t.id) : `<img class="cv" alt="" draggable="false" src="${gen(t.album ? t.album + '|' + t.artist : t.id)}">`;
const lc = l => { if (l.cm === 'img') return imgK('c:' + l.id, l.seed); if (l.cm === 'mos') { const u = [...new Map(l.tracks.map(T).filter(Boolean).map(t => [tc(t), t])).keys()]; if (u.length) return `<span class="mos">${[0, 1, 2, 3].map(i => u[i % u.length]).join('')}</span>`; } return `<img class="cv" alt="" draggable="false" src="${gen(l.seed)}">`; };
const thC = new Map, thK = c => c.dataset.th + c.dataset.pal;
const hydrate = () => { for (const c of $$('canvas[data-th]')) if (!c.cx) { c.cx = c.getContext('2d'); const o = thC.get(thK(c)); if (o) c.cx.drawImage(o, 0, 0); } for (const e of $$('[data-cv]')) { const k = e.dataset.cv; e.removeAttribute('data-cv'); blobUrl(k).then(u => { if (u) e.src = u; }); } };

/* ---------- aspecto ---------- */
const bd = new Backdrop($('#gl')); if (!bd.ok) root.classList.add('nogl');
let ambOff = false, undoS = [], undoAt = 0;
const lists = id => S.lists.find(l => l.id === id), allThemes = () => [...S.saved, ...THEMES], themeBy = n => allThemes().find(t => t.n === n);
const ambient = () => { if (ambOff || !Q.src.startsWith('list:')) return null; const l = lists(Q.src.slice(5)); return l?.amb && themeBy(l.amb); };
const eff = () => { const t = ambient(); if (!t) return S.look; const { scene, pal, accent, media } = themeLook(t); return { ...S.look, scene, pal, accent, media }; };
const lum = h => { const [r, g, b] = Backdrop.rgb(h).map(c => c <= .04 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const lift = (h, min) => { let c = Backdrop.rgb(h), n = 0; min ??= .21; if (min > .1 && lum(h) < min) { const k = 1 / Math.max(...c, .01); c = c.map(x => Math.min(1, x * k)); } const hex = () => '#' + c.map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); while (lum(hex()) < min && n++ < 20) c = c.map(x => x + (1 - x) * .1); return hex(); };
let mediaOn, ACC = '#fff', cvT;
function applyLook() {
  const L = eff(), st = root.style, set = (k, v) => st.setProperty(k, v); ACC = lift(L.accent);
  const fill = lift(L.accent, .06); set('--acc', fill); set('--acct', ACC); set('--on', lum(fill) < .2 ? '#fff' : '#0b0909'); set('--blur', L.blur + 'px'); set('--tint', L.tint * 100 + '%'); set('--rad', L.rad + 'px'); set('--shine', L.shine); set('--dim', L.dim); set('--fs', L.fs); set('--font', `"${L.font}"`); set('--bgblur', L.bgblur + 'px'); L.pal.forEach((c, i) => set('--p' + i, c));
  Object.assign(root.dataset, { dens: L.dens, side: L.side, bar: L.bar, panel: L.panel, cover: L.cover, motion: S.motion });
  bd.max = S.sharp; bd.set(L.scene, L.pal); if (coverMode(L.covers, fill) && root.classList.contains('ready')) { clearTimeout(cvT); cvT = setTimeout(() => { const y = $('#bcv'); if (y) { changed(true); refresh(); } }, 180); } $('#appname').textContent = S.name; document.title = S.name;
  if (mediaOn !== L.media) { mediaOn = L.media; const m = $('#media'), u = S.ups.find(x => x.id === L.media); m.innerHTML = ''; $('#gl').style.visibility = u ? 'hidden' : ''; if (u) blobUrl('bg:' + u.id).then(src => { if (!src || mediaOn !== u.id) return; const e = document.createElement(u.v ? 'video' : 'img'); if (u.v) Object.assign(e, { muted: true, loop: true, autoplay: true, playsInline: true }); e.src = src; e.className = eff().pan ? 'pan' : ''; m.append(e); if (u.v) e.play().catch(() => { }); }); }
  $('#media').firstChild?.classList.toggle('pan', L.pan);
}
function setLook(p, keepTheme) {
  if (Date.now() - undoAt > 700) { undoS.push(JSON.stringify(S.look)); if (undoS.length > 40) undoS.shift(); } undoAt = Date.now();
  S.look = { ...eff(), ...p }; if ('scene' in p || 'pal' in p || 'media' in p || 'accent' in p) ambOff = true; if (!keepTheme) S.look.theme = null; applyLook(); save();
}
const applyTheme = t => { setLook(themeLook(t), true); };

/* ---------- animaciones ---------- */
const SPR = CSS.supports('transition-timing-function', 'linear(0,1)') ? 'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)' : 'cubic-bezier(.3,1.5,.5,1)';
const SOFT = 'cubic-bezier(.16,1,.3,1)', still = () => S.motion === 'off'; let shown = null, dir = 1, beat = 0;
const anim = (e, kf, ms = 600, delay = 0, easing = SOFT) => { if (!e || still()) return null; return e.animate(kf, { duration: S.motion === 'soft' ? ms * .6 : ms, delay, easing, fill: 'backwards' }); };
/* la pildora se desliza de una opcion a otra, como una gota */
const pills = new Map; function pill(box, key) {
  if (!box) return; box.querySelector('.pill')?.remove(); box.classList.add('haspill'); const on = box.querySelector('.on'); if (!on || !on.offsetWidth) { if (!on) pills.delete(key); box.classList.remove('haspill'); return; } const p = document.createElement('span'), n = { l: on.offsetLeft, t: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight }, o = pills.get(key); p.className = 'pill'; p.style.cssText = `left:${n.l}px;top:${n.t}px;width:${n.w}px;height:${n.h}px`; box.prepend(p); box.classList.add('haspill'); pills.set(key, n);
  if (o && (o.l !== n.l || o.t !== n.t)) { anim(p, [{ left: o.l + 'px', top: o.t + 'px', width: o.w + 'px', height: o.h + 'px' }, { left: n.l + 'px', top: n.t + 'px', width: n.w + 'px', height: n.h + 'px' }], 620, 0, SPR); anim(on.querySelector('.i'), [{ transform: 'scale(.6)' }, {}], 700, 0, SPR); }
}
const fx = (x, y, cls) => { const e = document.createElement('span'); e.className = 'fx ' + cls; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.append(e); return e; };
function ring(b) { if (still()) return; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; for (const d of [0, 110]) { const e = fx(x, y, 'ringfx'); e.style.width = e.style.height = r.width + 'px'; anim(e, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(2.5)', opacity: 0 }], 800, d).onfinish = () => e.remove(); } anim(b, [{ transform: 'scale(.8)' }, {}], 750, 0, SPR); }
function burst(r) { if (still()) return; const x = r.left + r.width / 2, y = r.top + r.height / 2; for (let i = 0; i < 14; i++) { const e = fx(x, y, 'dotfx'), a = i / 14 * 6.283 + Math.random() * .3, d = 24 + Math.random() * 30, z = 3 + Math.random() * 5; e.style.width = e.style.height = z + 'px'; anim(e, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 8}px)) scale(0)`, opacity: 1 }], 620 + Math.random() * 320).onfinish = () => e.remove(); } }
/* la caratula vuela entre la barra y la pantalla completa */
function fly(e, a) { if (!e || !a.width) return; const b = e.getBoundingClientRect(); if (!b.width) return; anim(e, [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})`, zIndex: 5 }, { transformOrigin: '0 0', transform: 'none', zIndex: 5 }], 720); }
function swapOut() { if (still()) return; for (const s of ['#ncv', '#bcv']) { const b = $(s), c = b.firstElementChild; if (!c || s === '#ncv' && !root.classList.contains('nowon')) continue; const g = document.createElement('span'); g.className = 'ghostcv'; g.append(c.cloneNode(true)); b.parentElement.append(g); const cs = b.getBoundingClientRect(), ps = b.parentElement.getBoundingClientRect(); g.style.cssText = `left:${cs.left - ps.left}px;top:${cs.top - ps.top}px;width:${cs.width}px`; anim(g, [{ opacity: 1 }, { opacity: 0, transform: `translateX(${-dir * 46}%) rotate(${-dir * 9}deg) scale(.7)` }], 480, 0, 'cubic-bezier(.4,0,.7,.4)').onfinish = () => g.remove(); } }
function swapIn() { bd.kick(1); const v = root.dataset.cover === 'vinyl'; anim($('#ncv'), [{ opacity: 0, transform: v ? 'rotate(-200deg) scale(.4)' : `translateX(${dir * 46}%) rotate(${dir * 9}deg) scale(.7)` }, {}], 950, 60, v ? SOFT : SPR); anim($('#bcv'), [{ opacity: 0, transform: `translateX(${dir * 40}px) scale(.6)` }, {}], 800, 40, SPR); for (const [i, s] of ['#nt', '#ns', '#bt', '#bs', '#hero h2'].entries()) anim($(s), [{ opacity: 0, transform: `translateX(${dir * 36}px)`, filter: 'blur(8px)' }, { filter: 'blur(0)' }], 620, 60 + (i % 2) * 60); }
if (matchMedia('(hover:hover)').matches) {
  let ev, tk = 0, tl = null; const reset = () => { if (tl) { tl.style.removeProperty('--rx'); tl.style.removeProperty('--ry'); tl.classList.remove('tilt'); tl = null; } };
  addEventListener('pointermove', e => { ev = e; if (tk) return; tk = requestAnimationFrame(() => { tk = 0; if (still()) return; bd.mt = [(ev.clientX / innerWidth - .5) * 2, (.5 - ev.clientY / innerHeight) * 2]; for (const g of $$('.glass,.hero')) { const r = g.getBoundingClientRect(); if (r.width) { g.style.setProperty('--mx', ev.clientX - r.left + 'px'); g.style.setProperty('--my', ev.clientY - r.top + 'px'); } }
    const t = ev.target.closest?.('.card .art,.hero .cvw,.lhead .cvw,#disc'); if (t !== tl) reset(); if (t) { tl = t; t.classList.add('tilt'); const r = t.getBoundingClientRect(), x = clamp((ev.clientX - r.left) / r.width, 0, 1), y = clamp((ev.clientY - r.top) / r.height, 0, 1); t.style.setProperty('--rx', (.5 - y) * 18 + 'deg'); t.style.setProperty('--ry', (x - .5) * 18 + 'deg'); t.style.setProperty('--sx', x * 100 + '%'); t.style.setProperty('--sy', y * 100 + '%'); } }); }); document.addEventListener('pointerleave', reset);
}

/* ---------- audio ---------- */
const A = new Audio; A.preload = 'auto'; let AC, an, eqN, wet, conv, fdat, loaded = null, playing = false, fadeT;
const EQF = [60, 170, 400, 1000, 2800, 8000, 14000], EQP = { Plano: [0, 0, 0, 0, 0, 0, 0], 'Más graves': [6, 5, 2, 0, 0, 0, 0], 'Voz clara': [-3, -1, 1, 4, 4, 1, 0], 'Más brillo': [0, 0, 0, 0, 2, 5, 6], Suave: [2, 1, 0, -1, -2, -4, -5], Potente: [5, 3, -1, -1, 1, 3, 4] };
const fxOn = () => S.fx.eq.some(Boolean) || S.fx.rev > 0;
function engage() {
  if (AC || (IOS && !fxOn())) return; const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
  AC = new X; let n = AC.createMediaElementSource(A);
  eqN = EQF.map((f, i) => { const b = AC.createBiquadFilter(); b.type = i ? i === 6 ? 'highshelf' : 'peaking' : 'lowshelf'; b.frequency.value = f; b.Q.value = .9; n.connect(b); return n = b; });
  conv = AC.createConvolver(); const len = AC.sampleRate * 2.6 | 0, ir = AC.createBuffer(2, len, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) d[i] = (lp += (Math.random() * 2 - 1 - lp) * .4) * Math.exp(-i / len * 6); } conv.buffer = ir;
  wet = AC.createGain(); an = AC.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .72; fdat = new Uint8Array(1024); n.connect(an); n.connect(conv); conv.connect(wet); wet.connect(an); an.connect(AC.destination); applyFx();
}
function applyFx() { A.preservesPitch = A.webkitPreservesPitch = S.fx.keep; A.defaultPlaybackRate = A.playbackRate = S.fx.rate; if (!AC && playing && fxOn()) engage(); if (AC) { eqN.forEach((b, i) => b.gain.value = S.fx.eq[i]); wet.gain.value = S.fx.rev * 1.4; } }
async function load(t, at = 0) {
  loaded = t.id; let u = t.src; if (!u) { u = await blobUrl('a:' + t.id); if (loaded !== t.id) return false; }
  if (!u) { toast('No encuentro el archivo de esta canción'); return false; }
  A.src = u; applyFx(); if (at) A.addEventListener('loadedmetadata', () => A.currentTime = at, { once: true }); env(t); return true;
}
async function play() {
  const t = cur(); if (!t) return; clearInterval(fadeT); A.volume = S.vol; if (loaded !== t.id && !await load(t)) return;
  engage(); AC?.resume(); try { await A.play(); } catch (e) { if (e.name === 'NotSupportedError') toast('Este formato no se puede reproducir aquí'); }
}
const toggle = () => { if (!cur()) { const all = sorted([...TR.values()]).map(t => t.id); if (all.length) start(all, 0, 'all', 'Todas las canciones'); return; } A.paused ? play() : A.pause(); };
const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
function start(ids, i, src, name, sh = Q.sh) {
  if (!ids.length) return toast('Aquí no hay canciones todavía'); const id = ids[i ?? 0]; Q.sh = sh; Q.orig = [...ids];
  if (sh) { const f = i == null ? ids[Math.random() * ids.length | 0] : id; Q.list = [f, ...shuf(ids.filter(x => x !== f))]; Q.i = 0; } else { Q.list = [...ids]; Q.i = i ?? 0; }
  if (Q.src !== src) ambOff = false; Q.src = src; Q.name = name; loaded = null; applyLook(); changed(); play(); save();
}
function go(d, auto) {
  if (!Q.list.length) return; if (d < 0 && A.currentTime > 4) { A.currentTime = 0; return; } let n = Q.i + d;
  if (n >= Q.list.length) { if (auto && !Q.rep) { Q.i = 0; loaded = null; load(cur()); changed(); return; } n = 0; } if (n < 0) n = Q.list.length - 1; dir = d; Q.i = n; loaded = null; changed(); play(); save();
}
A.addEventListener('ended', () => { if (sleepEnd) { sleepEnd = false; sleepLabel(); go(1); setTimeout(() => A.pause(), 50); return; } if (Q.rep === 2) { A.currentTime = 0; play(); } else go(1, true); });
for (const e of ['play', 'pause']) A.addEventListener(e, () => { playing = !A.paused; root.classList.toggle('playing', playing); marks(); if (playing) { const t = cur(); if (t && Date.now() - (t.last || 0) > 3e4) { t.plays++; t.last = Date.now(); putT(t); } } if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; });
A.addEventListener('error', () => { if (A.src && loaded) toast('No se ha podido reproducir «' + (cur()?.title || '') + '»'); });
A.addEventListener('loadedmetadata', () => { const t = cur(); if (t && loaded === t.id && isFinite(A.duration) && Math.abs(A.duration - t.dur) > 1) { t.dur = A.duration; putT(t); } });
if ('mediaSession' in navigator) for (const [k, f] of Object.entries({ play, pause: () => A.pause(), nexttrack: () => go(1), previoustrack: () => go(-1), seekto: e => A.currentTime = e.seekTime })) try { navigator.mediaSession.setActionHandler(k, f); } catch { }

/* forma de onda y energía por bandas, para la barra y para los fondos cuando no hay analizador (iPhone) */
const envs = new Map; let anaP = Promise.resolve();
function env(t) {
  if (envs.has(t.id)) return envs.get(t.id); envs.set(t.id, null);
  anaP = anaP.then(async () => {
    let e = await DB.get('env', t.id).catch(() => null);
    if (!e) {
      const b = t.src ? await (await fetch(t.src)).arrayBuffer() : await (await DB.get('blobs', 'a:' + t.id)).arrayBuffer(), X = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = await new X(1, 1, 22050).decodeAudioData(b), d = a.getChannelData(0);
      const N = 160, p = [], w = d.length / N, H = 22050 / 20 | 0, v = [], mx = [1e-6, 1e-6, 1e-6];
      for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let j = i * w | 0; j < (i + 1) * w; j += 7) { s += d[j] * d[j]; c++; } p.push(Math.sqrt(s / c)); } const pm = Math.max(...p, 1e-6);
      let l1 = 0, l2 = 0; for (let i = 0; i + H < d.length; i += H) { let x = 0, y = 0, z = 0; for (let j = i; j < i + H; j++) { l1 += (d[j] - l1) * .04; l2 += (d[j] - l2) * .4; x += l1 * l1; y += (l2 - l1) ** 2; z += (d[j] - l2) ** 2; } const r = [x, y, z].map(q => Math.sqrt(q / H)); r.forEach((q, k) => mx[k] = Math.max(mx[k], q)); v.push(r); }
      e = { p: p.map(x => +(x / pm).toFixed(3)), v: v.map(r => r.map((q, k) => +(q / mx[k]).toFixed(2))) }; DB.put('env', t.id, e).catch(() => { });
    } envs.set(t.id, e); waveKey = '';
  }).catch(() => { }); return null;
}
const SP = new Float32Array(48);
function spectrum() {
  if (an && playing) { an.getByteFrequencyData(fdat); for (let i = 0; i < 48; i++) { const a = 2 * 1.115 ** i | 0, b = Math.max(a + 1, 2 * 1.115 ** (i + 1) | 0); let m = 0; for (let j = a; j < b && j < 1024; j++) m = Math.max(m, fdat[j]); const v = clamp((m / 255 - .18) * (1.05 + i * .011), 0, 1); SP[i] += (v - SP[i]) * .45; } }
  else { const e = playing && envs.get(loaded), r = e ? e.v[A.currentTime * 20 | 0] : null; for (let i = 0; i < 48; i++) { const f = i / 47, v = r ? (r[0] * Math.max(0, 1 - f * 2.4) + r[1] * Math.max(0, 1 - Math.abs(f - .45) * 2.4) + r[2] * Math.max(0, f * 1.8 - .8)) * (.6 + .4 * Math.sin(i * 2.1 + A.currentTime * (3 + i % 5))) : 0; SP[i] += (v - SP[i]) * .2; } }
  const m = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += SP[i]; return s / (b - a); }, L = [m(0, 9), m(12, 28), m(30, 46)]; for (let i = 0; i < 3; i++) bd.level[i] += (L[i] - bd.level[i]) * .3;
}

/* ---------- vistas ---------- */
let V = { n: 'home' }, hist = [], VW = { ids: [], src: '', name: '' }, lim = 200, qtext = '', ltab = 'songs';
const NAV = [['home', 'Inicio', 'home'], ['search', 'Buscar', 'search'], ['lib', 'Biblioteca', 'lib'], ['studio', 'Personalizar', 'brush']];
const coll = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const SORT = { added: ['Añadidas', (a, b) => b.added - a.added], title: ['Título', (a, b) => coll.compare(a.title, b.title)], artist: ['Artista', (a, b) => coll.compare(a.artist, b.artist) || coll.compare(a.title, b.title)], plays: ['Más escuchadas', (a, b) => b.plays - a.plays], dur: ['Duración', (a, b) => a.dur - b.dur] };
const sorted = a => a.sort(SORT[S.sort][1]), all = () => [...TR.values()];
const SM = { fav: ['Me gusta', 'Todo lo que marcas con el corazón.', () => all().filter(t => t.fav).sort(SORT.added[1])], rec: ['Añadidas hace poco', 'Lo último que has metido.', () => all().sort(SORT.added[1]).slice(0, 50)], top: ['Lo más escuchado', 'Lo que más repites.', () => all().filter(t => t.plays).sort(SORT.plays[1]).slice(0, 50)], all: ['Todas las canciones', '', () => sorted(all())] };
const groups = k => { const m = new Map; for (const t of all()) { const v = t[k]; if (v) (m.get(v) || m.set(v, []).get(v)).push(t); } return [...m].sort((a, b) => coll.compare(a[0], b[0])); };
const srcOf = k => { const i = k.indexOf(':'), a = i < 0 ? k : k.slice(0, i), b = k.slice(i + 1); if (a === 'list') { const l = lists(b); return { name: l?.name, ids: l?.tracks.filter(T) || [] }; } if (a === 'album' || a === 'artist') return { name: b, ids: all().filter(t => t[a] === b).sort(SORT.title[1]).map(t => t.id) }; return SM[a] ? { name: SM[a][0], ids: SM[a][2]().map(t => t.id) } : { name: 'Búsqueda', ids: VW.ids }; };
const hov = matchMedia('(hover:hover)').matches;
const row = (t, i, o = {}) => `<div class="row${o.grip ? ' hasg' : ''}" data-id="${esc(t.id)}" data-x="${i}" data-a="${o.a || 'rowplay'}" tabindex="0" role="button" aria-label="${esc(t.title + ', ' + t.artist)}"${hov && !o.slim ? ' draggable="true"' : ''}>
  ${o.grip ? `<span class="grip n" aria-hidden="true">${ic('grip')}</span>` : `<span class="n"><em>${i + 1}</em><span class="eqz"><s></s><s></s><s></s></span></span>`}${tc(t)}<div><b>${esc(t.title)}</b><small>${esc(t.artist || 'Artista desconocido')}</small></div>
  ${o.slim ? '' : `<span class="alb">${esc(t.album)}</span><button class="ib heart${t.fav ? ' on' : ''}" data-a="fav" aria-label="Me gusta">${ic('heart')}</button><time>${mmss(t.dur)}</time>`}<button class="ib" data-a="${o.slim ? 'qmenu' : 'tmenu'}" aria-label="Opciones">${ic('more')}</button></div>`;
const rows = (ids, o) => `<div class="rows" id="rows">${ids.slice(0, lim).map((id, i) => row(T(id), i, o)).join('')}</div>${ids.length > lim ? `<p class="acts" style="margin-top:16px"><button class="btn" data-a="morerows">Mostrar más</button></p>` : ''}`;
const pb = (src, l = 'Reproducir') => `<button class="playb np0" data-a="playsrc" data-src="${esc(src)}" aria-label="${esc(l)}"><i>${ic('play')}</i><i>${ic('pause')}</i></button>`;
const card = (src, art, a, b, round) => `<div class="card${round ? ' round' : ''}" data-a="open" data-src="${esc(src)}" tabindex="0" role="link" aria-label="${esc(a)}"><span class="art">${art}${pb(src, 'Reproducir ' + a)}</span><b>${esc(a)}</b><small>${esc(b)}</small></div>`;
const lcard = l => card('list:' + l.id, lc(l), l.name, nsong(l.tracks.filter(T).length));
const tcv = t => { const L = themeLook(t); if (t.media) { const u = S.ups.find(x => x.id === t.media); if (u) return `<img alt="" src="${u.th}">`; } return `<canvas width="220" height="132" data-th="${L.scene}" data-pal="${esc(L.pal.join())}"></canvas>`; };
const amb = t => `<button class="amb" data-a="theme" data-n="${esc(t.n)}">${tcv(t)}<b>${esc(t.n)}</b></button>`;
const sec = (h, body, more = '') => `<section class="sec"><header><h2>${h}</h2>${more}</header>${body}</section>`;
const empty = (h, p, b) => `<div class="empty"><h2>${h}</h2><p>${p}</p>${b}</div>`, addB = `<button class="btn pri" data-a="import">${ic('upload')}Añadir canciones</button>`;

const VIEWS = {
  home() {
    const h = new Date().getHours(), g = h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches', t = cur() || all()[0], H = S.home; let o = `<div class="vh"><h1>${g}</h1></div>`;
    if (!TR.size) return o + empty('Tu música va aquí', 'Añade canciones desde tu móvil u ordenador. Se guardan solo en este dispositivo.', addB);
    if (H.hero && t) o += `<section class="hero" id="hero"><div><p>${Q.name ? esc('Desde ' + Q.name) : 'Empieza por aquí'}</p><h2>${esc(t.title)}</h2><p>${esc(t.artist)}</p><div class="act"><button class="btn pri" data-a="toggle"><span id="hplay">${ic('play')}</span><span id="hlab">Reproducir</span></button><button class="btn" data-a="shuffall">${ic('shuffle')}Mezclar todo</button></div></div><span class="cvw">${tc(t)}</span></section>`;
    if (H.lists) o += sec('Tus playlists', `<div class="quick">${[{ src: 'fav', art: `<img class="cv" alt="" src="${gen('corazon')}">`, n: 'Me gusta', c: SM.fav[2]().length }, ...S.lists.slice(0, 7).map(l => ({ src: 'list:' + l.id, art: lc(l), n: l.name, c: l.tracks.filter(T).length }))].map(x => `<div class="q"><button data-a="open" data-src="${x.src}">${x.art}<span><b>${esc(x.n)}</b><small>${nsong(x.c)}</small></span></button>${pb(x.src, 'Reproducir ' + x.n)}</div>`).join('')}</div>`, `<button class="link" data-a="newlist">Nueva playlist</button>`);
    if (H.amb) o += sec('Cambia el ambiente', `<div class="scroll">${allThemes().map(amb).join('')}</div>`, `<button class="link" data-a="studio">Personalizar</button>`);
    if (H.rec) o += sec('Añadidas hace poco', `<div class="grid">${SM.rec[2]().slice(0, 6).map(t => `<div class="card" data-a="playone" data-id="${t.id}" tabindex="0" role="button" aria-label="${esc('Reproducir ' + t.title)}"><span class="art">${tc(t)}</span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>`).join('')}</div>`, `<button class="link" data-a="open" data-src="rec">Ver todas</button>`);
    const top = SM.top[2]().slice(0, 5); if (H.top && top.length > 2) { o += sec('Lo que más escuchas', rows(top.map(t => t.id)), `<button class="link" data-a="open" data-src="top">Ver todo</button>`); VW = { ids: top.map(t => t.id), src: 'top', name: SM.top[0] }; }
    return o + (all().some(t => t.demo) ? '<p class="note">Las canciones de Costa Lenta, Motel Sur y Nácar son de prueba. Puedes quitarlas en Personalizar, pestaña Más.</p>' : '');
  },
  search() { return `<div class="vh"><h1>Buscar</h1></div><label class="fld" style="margin-bottom:20px">${ic('search')}<input id="q" type="search" placeholder="Canción, artista, álbum o playlist" value="${esc(qtext)}" autocomplete="off" aria-label="Buscar en tu música"></label><div id="sres">${results()}</div>`; },
  lib() {
    const tabs = [['songs', 'Canciones'], ['lists', 'Playlists'], ['albums', 'Álbumes'], ['artists', 'Artistas']]; let b;
    if (ltab === 'songs') { const ids = sorted(all()).map(t => t.id); VW = { ids, src: 'all', name: SM.all[0] }; b = ids.length ? `<div class="acts">${pb('all')}<button class="ib" data-a="shuffsrc" data-src="all" aria-label="Aleatorio">${ic('shuffle')}</button><button class="chip" data-a="sortmenu">Orden: ${SORT[S.sort][0].toLowerCase()}</button></div>` + rows(ids) : empty('Aún no hay canciones', 'Añade archivos MP3, M4A, FLAC, WAV u OGG.', addB); }
    if (ltab === 'lists') b = `<div class="acts"><button class="btn" data-a="newlist">${ic('plus')}Playlist</button><button class="btn" data-a="newfold">${ic('folder')}Carpeta</button></div>` + S.folders.map(f => { const k = S.lists.filter(l => l.folder === f.id); return `<section class="sec" style="margin-top:22px"><header><h2>${esc(f.name)}</h2><button class="ib" data-a="foldmenu" data-id="${f.id}" aria-label="Opciones de la carpeta">${ic('more')}</button></header>${k.length ? `<div class="grid">${k.map(lcard).join('')}</div>` : '<p class="note">Carpeta vacía. Mueve aquí una playlist desde su menú.</p>'}</section>`; }).join('') + (S.lists.some(l => !l.folder) ? sec(S.folders.length ? 'Sin carpeta' : 'Playlists', `<div class="grid">${S.lists.filter(l => !l.folder).map(lcard).join('')}</div>`) : '');
    if (ltab === 'albums') b = `<div class="grid">${groups('album').map(([n, t]) => card('album:' + n, tc(t.find(x => x.cov) || t[0]), n, t[0].artist)).join('')}</div>`;
    if (ltab === 'artists') b = `<div class="grid">${groups('artist').map(([n, t]) => card('artist:' + n, tc(t.find(x => x.cov) || t[0]), n, nsong(t.length), true)).join('')}</div>`;
    return `<div class="vh"><h1>Biblioteca</h1><button class="btn" data-a="import">${ic('upload')}Añadir</button></div><div class="chips scroll" id="ltabs" style="margin-bottom:20px">${tabs.map(([k, n]) => `<button class="chip${k === ltab ? ' on' : ''}" data-a="ltab" data-k="${k}">${n}</button>`).join('')}</div><div>${b}</div>`;
  },
  src() {
    const k = V.src, { name, ids } = srcOf(k), l = k.startsWith('list:') && lists(k.slice(5)); if (k.startsWith('list:') && !l) { V = { n: 'home' }; return VIEWS.home(); } VW = { ids, src: k, name };
    const dur = ids.reduce((s, id) => s + T(id).dur, 0), art = l ? lc(l) : SM[k] ? `<img class="cv" alt="" src="${gen(k === 'fav' ? 'corazon' : k)}">` : tc(T(ids.find(i => T(i).cov) || ids[0])), desc = l ? l.desc : SM[k]?.[1] || (k.startsWith('album:') && T(ids[0])?.artist) || '';
    return `<button class="ib back" data-a="back" aria-label="Volver">${ic('back')}</button><div class="lhead"><span class="cvw">${art}</span><div><h1>${esc(name)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}<p>${nsong(ids.length)}${ids.length ? ', ' + (dur > 5400 ? Math.round(dur / 360) / 10 + ' h' : Math.max(1, Math.round(dur / 60)) + ' min') : ''}${l?.amb ? `. Ambiente: ${esc(l.amb)}` : ''}</p></div></div>
    <div class="acts">${ids.length ? pb(k) + `<button class="ib" data-a="shuffsrc" data-src="${esc(k)}" aria-label="Aleatorio">${ic('shuffle')}</button>` : ''}${l ? `<button class="btn" data-a="addto" data-id="${l.id}">${ic('plus')}Canciones</button><button class="btn" data-a="editlist" data-id="${l.id}">${ic('edit')}Editar</button><button class="ib" data-a="listmenu" data-id="${l.id}" aria-label="Más opciones">${ic('more')}</button>` : ''}</div>${ids.length ? rows(ids, { grip: !!l }) : empty('Está vacía', l ? 'Añade canciones de tu biblioteca o arrástralas hasta el nombre de la playlist.' : 'Cuando haya canciones aquí, las verás en esta lista.', l ? `<button class="btn pri" data-a="addto" data-id="${l.id}">${ic('plus')}Añadir canciones</button>` : '')}`;
  },
};
function results() {
  const q = norm(qtext).trim(); if (!q) return `<div class="grid">${groups('artist').slice(0, 12).map(([n, t]) => card('artist:' + n, tc(t.find(x => x.cov) || t[0]), n, nsong(t.length), true)).join('')}</div>`;
  const w = q.split(/\s+/), hit = s => { s = norm(s); return w.every(x => s.includes(x)); }, ts = all().filter(t => hit(t.title + ' ' + t.artist + ' ' + t.album)), ls = S.lists.filter(l => hit(l.name)), al = groups('album').filter(([n]) => hit(n)).slice(0, 6), ar = groups('artist').filter(([n]) => hit(n)).slice(0, 6); VW = { ids: ts.map(t => t.id), src: 'search', name: 'Búsqueda' };
  if (!ts.length && !ls.length) return empty('Sin resultados', `No hay nada en tu música que coincida con «${esc(qtext)}».`, addB);
  const cs = [...ls.map(lcard), ...ar.map(([n, t]) => card('artist:' + n, tc(t[0]), n, 'Artista', true)), ...al.map(([n, t]) => card('album:' + n, tc(t[0]), n, 'Álbum'))];
  return (ts.length ? rows(VW.ids) : '') + (cs.length ? `<div class="grid" style="margin-top:28px">${cs.join('')}</div>` : '');
}
function render(keep) {
  const v = $('#view'), y = v.scrollTop; $('#main').classList.toggle('in', !keep); v.innerHTML = VIEWS[V.n](); v.scrollTop = keep ? y : 0;
  const act = V.n === 'src' ? '' : V.n, nb = NAV.map(([k, n, i]) => `<button data-a="nav" data-k="${k}" class="${k === act ? 'on' : ''}" title="${n}" aria-label="${n}">${ic(i)}<span>${n}</span></button>`).join(''); $('#nav').innerHTML = nb; $('#tabs').innerHTML = nb; tree(); marks(); hydrate(); pill($('#nav'), 'nav'); pill($('#tabs'), 'tabs'); pill($('#ltabs'), 'ltab'); if (!keep) $$('#view .row').slice(0, 18).forEach((r, i) => anim(r, [{ opacity: 0, transform: 'translateX(-14px)' }, {}], 420, 60 + i * 26));
}
const nav = v => { if (JSON.stringify(v) !== JSON.stringify(V)) { hist.push(V); if (hist.length > 50) hist.shift(); } V = v; lim = 200; render(); };
const leaf = l => `<button class="leaf${V.src === 'list:' + l.id ? ' on' : ''}" data-a="open" data-src="list:${l.id}" data-l="${l.id}" title="${esc(l.name)}"${hov ? ' draggable="true"' : ''}>${lc(l)}<span>${esc(l.name)}<small>${nsong(l.tracks.filter(T).length)}</small></span></button>`;
function tree() {
  $('#tree').innerHTML = `<button class="leaf${V.src === 'fav' ? ' on' : ''}" data-a="open" data-src="fav" title="Me gusta"><img class="cv" alt="" src="${gen('corazon')}"><span>Me gusta<small>${nsong(SM.fav[2]().length)}</small></span></button>` +
    S.folders.map(f => `<button class="fold${f.open ? ' open' : ''}" data-a="fold" data-f="${f.id}" aria-expanded="${!!f.open}" title="${esc(f.name)}">${ic('right').replace('class="i"', 'class="i chev"')}<span>${esc(f.name)}</span></button><div class="kids"><div>${S.lists.filter(l => l.folder === f.id).map(leaf).join('') || '<p class="note" style="margin:6px 12px">Vacía</p>'}</div></div>`).join('') + S.lists.filter(l => !l.folder || !S.folders.some(f => f.id === l.folder)).map(leaf).join('');
}
const refresh = () => { render(true); if (root.classList.contains('nowon')) panel(); };
function marks() {
  const t = cur(); for (const r of $$('.row')) r.classList.toggle('on', r.dataset.id === t?.id); for (const b of $$('.playb[data-src]')) b.classList.toggle('p', playing && b.dataset.src === Q.src);
  const h = $('#hplay'); if (h) { h.innerHTML = ic(playing ? 'pause' : 'play'); $('#hlab').textContent = playing ? 'Pausar' : A.currentTime > 1 ? 'Continuar' : 'Reproducir'; }
  for (const b of $$('[data-a=toggle].playb')) b.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir'); for (const b of $$('[data-a=shuffle]')) b.classList.toggle('on', Q.sh); for (const b of $$('[data-a=repeat]')) { b.classList.toggle('on', Q.rep > 0); b.innerHTML = ic(Q.rep === 2 ? 'repeat1' : 'repeat'); } for (const b of $$('[data-a=favnow]')) b.classList.toggle('on', !!t?.fav);
}
function changed(still) {
  const t = cur(), sw = !still && shown && t && shown !== t.id; if (sw) swapOut(); shown = t?.id; if (!t) { $('#bt').textContent = 'Nada sonando'; $('#bs').textContent = 'Elige una canción'; $('#nt').textContent = 'Nada sonando'; $('#ns').textContent = ''; $('#bcv').innerHTML = $('#ncv').innerHTML = tc(); return; }
  $('#bcv').innerHTML = $('#ncv').innerHTML = tc(t); $('#bt').textContent = $('#nt').textContent = t.title; $('#bs').textContent = $('#ns').textContent = t.artist || 'Artista desconocido'; $('#nsrc').textContent = Q.name || S.name; waveKey = ''; hydrate(); if (sw) swapIn();
  if (V.n === 'home') { const h = $('#hero'); if (h) render(true); } else marks(); if (root.classList.contains('nowon')) panel();
  if ('mediaSession' in navigator && window.MediaMetadata) (async () => { let art = []; try { const im = new Image; im.src = t.cov ? await blobUrl('c:' + t.id) : gen(t.album ? t.album + '|' + t.artist : t.id); await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 384; c.getContext('2d').drawImage(im, 0, 0, 384, 384); art = [{ src: c.toDataURL('image/jpeg', .85), sizes: '384x384', type: 'image/jpeg' }]; } catch { } if (cur() === t) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: art }); })();
}

/* ---------- pantalla completa ---------- */
let ntab = null, lyI = -1, lyT = null;
const narrow = () => innerWidth <= 640;
function openNow(t) { const a = $('#bcv').getBoundingClientRect(); root.classList.add('nowon'); $('#now').inert = false; $('#app').inert = true; ntab = t || (narrow() ? null : ntab || 'cola'); panel(); $('#now .ib').focus({ preventScroll: true }); waveKey = ''; fly($('#disc'), a); bd.kick(.7); $$('.ninfo,.wave,.wt,.big,.ntools,#now>header').forEach((e, i) => anim(e, [{ opacity: 0, transform: 'translateY(34px)' }, {}], 700, 90 + i * 45)); }
function closeNow() { if (!root.classList.contains('nowon')) return; const a = $('#disc').getBoundingClientRect(); root.classList.remove('nowon'); $('#now').inert = true; $('#app').inert = false; $('.npc').focus({ preventScroll: true }); if (!narrow()) fly($('#bcv'), a); }
const lrc = s => { const o = []; for (const l of (s || '').split(/\r?\n/)) { const m = [...l.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)], x = l.replace(/\[[^\]]*\]/g, '').trim(); for (const k of m) o.push([+k[1] * 60 + +k[2].replace(':', '.'), x]); } return o.length > 1 ? o.sort((a, b) => a[0] - b[0]) : null; };
const FXP = { Normal: [1, true, 0], 'Lenta con eco': [.84, false, .45], Acelerada: [1.22, false, 0], 'Sala grande': [1, true, .6] };
function panel() {
  const p = $('#npanel'), t = cur(); const was = p.hidden; p.hidden = !ntab; for (const b of $$('.ntools [data-t]')) b.classList.toggle('on', b.dataset.t === ntab); pill($('.ntools'), 'ntools'); if (was && ntab) anim(p, [{ opacity: 0, transform: 'translateX(40px) scale(.97)' }, {}], 620); lyT = null; lyI = -1; if (!ntab) return; const y = p.scrollTop;
  if (ntab === 'cola') { const up = Q.list.slice(Q.i + 1); p.innerHTML = `<header><h2>A continuación</h2>${up.length ? '<button class="link" data-a="qclear">Vaciar</button>' : ''}</header>${up.length ? `<div class="rows" id="qrows">${up.slice(0, 150).map((id, i) => T(id) ? row(T(id), i, { slim: true, grip: true, a: 'qplay' }) : '').join('')}</div>` : `<p class="note" style="padding:0 8px">No hay nada más en la cola. Usa «Añadir a la cola» en el menú de una canción.</p>`}`; }
  if (ntab === 'letra') { lyT = lrc(t?.ly); p.innerHTML = `<header><h2>Letra</h2>${t ? `<button class="link" data-a="lyedit">${t.ly ? 'Editar' : 'Añadir'}</button>` : ''}</header>${lyT ? `<div class="ly">${lyT.map(([s, x]) => `<p data-a="lyseek" data-s="${s}">${esc(x) || '…'}</p>`).join('')}</div>` : t?.ly ? `<div class="ly plain">${esc(t.ly)}</div>` : '<p class="note" style="padding:0 8px">Esta canción no tiene letra. Pégala tú. Si lleva tiempos tipo [00:12.50], avanzará sola con la música.</p>'}`; }
  if (ntab === 'sonido') p.innerHTML = `<header><h2>Sonido</h2></header><div style="padding:0 8px"><div class="chips">${Object.entries(FXP).map(([n, v]) => `<button class="chip${S.fx.rate === v[0] && S.fx.keep === v[1] && S.fx.rev === v[2] ? ' on' : ''}" data-a="fxp" data-n="${n}">${n}</button>`).join('')}</div>
    <div class="grp"><h3>Ecualizador</h3><div class="chips">${Object.keys(EQP).map(n => `<button class="chip${EQP[n].join() === S.fx.eq.join() ? ' on' : ''}" data-a="eqp" data-n="${n}">${n}</button>`).join('')}</div><div class="eqs">${EQF.map((f, i) => `<label><input type="range" min="-10" max="10" step="1" value="${S.fx.eq[i]}" data-eq="${i}" aria-label="${f} hercios">${f >= 1000 ? f / 1000 + 'k' : f}</label>`).join('')}</div></div>
    <div class="grp">${sl('fx.rate', 'Velocidad', S.fx.rate, .5, 1.6, .01)}${sl('fx.rev', 'Eco', S.fx.rev, 0, 1, .01)}${tg('fx.keep', 'Mantener el tono al cambiar la velocidad', S.fx.keep)}</div>${IOS ? '<p class="note">En iPhone, con el ecualizador o el eco activos la música puede pararse al bloquear la pantalla.</p>' : ''}</div>`;
  p.scrollTop = y; $$('.rng', p).forEach(rp); marks(); hydrate();
}

/* ---------- personalizar ---------- */
let stab = 'temas';
const rp = e => e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%');
const FM = { 'fx.rate': v => (+v).toFixed(2).replace('.', ',') + '×', blur: v => v + ' px', rad: v => v + ' px', bgblur: v => v + ' px', speed: v => (+v).toFixed(1).replace('.', ',') + '×', fs: v => Math.round(v * 100) + ' %' }, fm = (k, v) => (FM[k] || (v => Math.round(v * 100) + ' %'))(v);
const sl = (k, n, v, a, b, s) => `<label class="sl"><span>${n}</span><output>${fm(k, v)}</output><input type="range" class="rng" id="r-${k.replace('.', '-')}" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
const tg = (k, n, v) => `<label class="tg"><span>${n}</span><input type="checkbox" id="c-${k.replace('.', '-')}" data-k="${k}"${v ? ' checked' : ''}></label>`;
const ch = (k, o, v) => `<div class="chips">${o.map(([x, n]) => `<button class="chip${x === v ? ' on' : ''}" data-a="look" data-k="${k}" data-v="${x}">${n}</button>`).join('')}</div>`;
const grp = (h, b) => `<div class="grp">${h ? `<h3>${h}</h3>` : ''}${b}</div>`;
const STAB = {
  temas: ['Temas', L => `<div class="scs">${allThemes().map((t, i) => `<div class="sc${L.theme === t.n ? ' on' : ''}"><button data-a="theme" data-n="${esc(t.n)}" style="display:block;width:100%;text-align:left">${tcv(t)}<span>${esc(t.n)}</span></button>${i < S.saved.length ? `<button class="ib x" data-a="deltheme" data-n="${esc(t.n)}" aria-label="Borrar tema">${ic('close')}</button>` : ''}</div>`).join('')}</div>` + grp('', `<button class="btn" style="width:100%" data-a="savetheme">${ic('plus')}Guardar mi combinación actual</button>`)],
  fondo: ['Fondo', L => `<div class="scs">${SCENES.map(s => `<button class="sc${!L.media && L.scene === s.id ? ' on' : ''}" data-a="scene" data-k="${s.id}"><canvas width="220" height="132" data-th="${s.id}" data-pal="${s.pal.join()}"></canvas><span>${s.name}</span></button>`).join('')}</div>` + grp('Tus fotos y vídeos', `<div class="scs">${S.ups.map(u => `<div class="sc${L.media === u.id ? ' on' : ''}"><button data-a="useup" data-id="${u.id}" style="display:block;width:100%"><img alt="Fondo propio" src="${u.th}"></button><button class="ib x" data-a="delup" data-id="${u.id}" aria-label="Quitar fondo">${ic('close')}</button></div>`).join('')}<button class="sc" data-a="addbg"><span class="plus">${ic('image')}</span><span>Subir foto o vídeo</span></button></div>`) +
    grp('Movimiento', (L.media ? tg('pan', 'La foto se mueve despacio', L.pan) + sl('bgblur', 'Desenfoque del fondo', L.bgblur, 0, 40, 1) : sl('speed', 'Velocidad', L.speed, 0, 3, .1) + sl('react', 'Reacción a la música', L.react, 0, 1.5, .05)) + sl('dim', 'Oscurecer', L.dim, 0, .85, .01)) + (L.media ? '' : grp('Nitidez', '<p class="note" style="margin:0 0 6px">La galaxia se dibuja a la resolución de tu pantalla, hasta 5K. Solo baja si el dispositivo va justo.</p>' + tg('sharp', 'No bajarla nunca', S.sharp) + '<p class="note" id="res" style="margin-top:4px"></p>'))],
  color: ['Color', L => grp('Color principal', `<div class="sws">${ACCS.map(c => `<button class="sw${L.accent === c ? ' on' : ''}" style="background:${c}" data-a="look" data-k="accent" data-v="${c}" aria-label="Color ${c}"></button>`).join('')}<label class="sw any" title="Elegir otro color"><input type="color" id="c-acc" data-c="acc" value="${L.accent}" aria-label="Elegir otro color"></label></div>`) + grp('Carátulas generadas', ch('covers', [['tema', 'Del color del tema'], ['color', 'De colores']], L.covers)) + (L.media ? '' : grp('Colores del fondo', `<div class="cps">${L.pal.map((c, i) => `<label class="cp" style="background:${c}"><input type="color" id="c-p${i}" data-c="${i}" value="${c}" aria-label="${['Luz', 'Tono medio', 'Sombra'][i]}"></label>`).join('')}</div><div class="pals">${PALS.map((p, i) => `<button class="pal" data-a="pal" data-x="${i}" aria-label="Paleta ${i + 1}" style="background:linear-gradient(110deg,${p.join()})"></button>`).join('')}</div><button class="btn" style="margin-top:14px;width:100%" data-a="palreset">Volver a los colores originales</button>`))],
  cristal: ['Cristal', L => grp('Vidrio', sl('blur', 'Desenfoque', L.blur, 0, 60, 1) + sl('tint', 'Opacidad', L.tint, 0, .95, .01) + sl('shine', 'Brillo del borde', L.shine, 0, 1, .01) + sl('rad', 'Esquinas', L.rad, 0, 36, 1)) + grp('Panel central', ch('panel', [['open', 'Abierto, se ve el fondo'], ['glass', 'De cristal']], L.panel)) + grp('Acabados', `<div class="chips">${Object.keys(GLASS).map(n => `<button class="chip" data-a="glass" data-n="${n}">${n}</button>`).join('')}</div>`)],
  player: ['Reproductor', L => grp('Carátula', ch('cover', [['soft', 'Redondeada'], ['square', 'Recta'], ['circle', 'Círculo'], ['vinyl', 'Vinilo']], L.cover)) + grp('Visualizador', ch('viz', [['bars', 'Barras'], ['wave', 'Onda'], ['ring', 'Anillo'], ['dots', 'Puntos'], ['none', 'Ninguno']], L.viz)) + grp('Barra de abajo', ch('bar', [['card', 'Flotante'], ['full', 'De lado a lado']], L.bar)) + grp('', `<button class="btn" style="width:100%" data-a="now">${ic('expand')}Verlo a pantalla completa</button>`)],
  texto: ['Letra', L => grp('Tipografía', `<div class="fnt">${FONTS.map(f => `<button class="${L.font === f ? 'on' : ''}" style="font-family:'${f}',system-ui" data-a="look" data-k="font" data-v="${f}">${f === 'system-ui' ? 'La del sistema' : f}</button>`).join('')}</div>`) + grp('', sl('fs', 'Tamaño', L.fs, .85, 1.25, .01)) + grp('Listas', ch('dens', [['slim', 'Compactas'], ['normal', 'Normales'], ['wide', 'Amplias']], L.dens)) + grp('Menú lateral', ch('side', [['left', 'Izquierda'], ['right', 'Derecha']], L.side))],
  mas: ['Más', () => grp('Nombre de la app', `<input class="txt" id="nm" maxlength="24" value="${esc(S.name)}" aria-label="Nombre de la app">`) + grp('En la pantalla de inicio', [['hero', 'Continuar escuchando'], ['lists', 'Playlists'], ['amb', 'Ambientes'], ['rec', 'Añadidas hace poco'], ['top', 'Lo que más escuchas']].map(([k, n]) => tg('home.' + k, n, S.home[k])).join('')) + grp('Animaciones', `<div class="chips">${[['full', 'Todas'], ['soft', 'Suaves'], ['off', 'Ninguna']].map(([k, n]) => `<button class="chip${S.motion === k ? ' on' : ''}" data-a="motion" data-k="${k}">${n}</button>`).join('')}</div><p class="note">«Suaves» gasta menos batería.</p>`) + grp('Tu música', `<div class="chips"><button class="btn" data-a="import">${ic('upload')}Añadir canciones</button>${all().some(t => t.demo) ? '<button class="btn" data-a="nodemo">Quitar las de prueba</button>' : ''}</div><p class="note" id="space">Todo se guarda en este dispositivo.</p>`)],
};
const GLASS = { Fino: { blur: 14, tint: .22, shine: .8 }, Equilibrado: { blur: 28, tint: .42, shine: .6 }, Esmerilado: { blur: 52, tint: .34, shine: .45 }, Ahumado: { blur: 30, tint: .74, shine: .4 }, 'Casi invisible': { blur: 4, tint: .12, shine: .3 } };
function studio(keep) {
  const b = $('#sbody'), y = b.scrollTop, L = eff(), a = ambient(); $('#stabs').innerHTML = Object.entries(STAB).map(([k, [n]]) => `<button class="chip${k === stab ? ' on' : ''}" data-a="stab" data-k="${k}">${n}</button>`).join(''); pill($('#stabs'), 'stabs');
  b.innerHTML = (a && stab !== 'mas' ? `<p class="note" style="margin:4px 0 14px">Ahora ves el ambiente de «${esc(Q.name)}». Si cambias algo, se queda tu versión.</p>` : '') + STAB[stab][1](a ? { ...L, theme: a.n } : L); b.scrollTop = keep ? y : 0; $$('.rng', b).forEach(rp); if (!keep) $$('.scs>*,.grp', b).slice(0, 14).forEach((e, i) => anim(e, [{ opacity: 0, transform: 'translateY(18px) scale(.96)' }, {}], 520, i * 28));
  if (stab === 'mas') navigator.storage?.estimate?.().then(e => { const s = $('#space'); if (s) s.textContent = `Todo se guarda en este dispositivo. Ocupa ${Math.round((e.usage || 0) / 1e6)} MB.`; }).catch(() => { });
}
function studioOpen(o = !root.classList.contains('studon')) { root.classList.toggle('studon', o); $('#studio').inert = !o; if (o) { studio(); $('#studio [data-a=studio]').focus({ preventScroll: true }); } }

/* ---------- menús, diálogos y avisos ---------- */
let mfn = [], mback;
function menu(at, items) {
  const m = $('#menu'); mfn = items = items.filter(Boolean); mback = document.activeElement; m.innerHTML = items.map((x, i) => x === '-' ? '<hr>' : `<button role="menuitem" data-a="mi" data-x="${i}" class="${x.red ? 'red' : ''}">${ic(x.i)}<span>${esc(x.t)}</span></button>`).join(''); root.classList.add('menuon');
  const w = m.offsetWidth, h = m.offsetHeight, r = at.getBoundingClientRect ? at.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y }, right = r.left + w > innerWidth - 12, up = r.bottom + h > innerHeight - 12; m.style.left = clamp(right ? r.right - w : r.left, 8, innerWidth - w - 8) + 'px'; m.style.top = clamp(up ? r.top - h - 6 : r.bottom + 6, 8, innerHeight - h - 8) + 'px'; m.style.setProperty('--ox', right ? '100%' : '0'); m.style.setProperty('--oy', up ? '100%' : '0'); setTimeout(() => m.querySelector('button')?.focus({ preventScroll: true }), 30);
}
const menuClose = () => { if (root.classList.contains('menuon')) { root.classList.remove('menuon'); mback?.focus?.({ preventScroll: true }); } };
function dlg(h, body, { ok = 'Guardar', red, init } = {}) {
  const d = $('#dlg'), f = d.firstElementChild; f.innerHTML = `<h2>${esc(h)}</h2><div class="bd">${body}</div><footer>${ok === 'Listo' ? '' : '<button type="button" class="btn" data-a="dlgclose">Cancelar</button>'}<button class="btn ${red ? 'red' : 'pri'}" value="ok">${ok}</button></footer>`; d.returnValue = ''; if (d.open) d.close(); d.showModal(); init?.(f); hydrate(); return new Promise(r => { d.onclose = () => r(d.returnValue === 'ok' ? f : null); });
}
const field = (id, n, v = '', x = '') => `<label>${n}<input class="txt" id="${id}" value="${esc(v)}" ${x}></label>`;
let toT; function toast(s, act, fn) { const t = $('#toast'); t.innerHTML = `<span>${esc(s)}</span>${act ? `<button>${act}</button>` : ''}`; if (act) t.lastChild.onclick = () => { t.classList.remove('on'); fn(); }; t.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => t.classList.remove('on'), act ? 6000 : 2600); }
const undoable = (s, f) => { const b = JSON.stringify([S.lists, S.folders]); f(); save(); refresh(); toast(s, 'Deshacer', () => { [S.lists, S.folders] = JSON.parse(b); save(); refresh(); }); };

async function editList(l, isNew, tracks = []) {
  const d = l ? { ...l } : { name: '', desc: '', seed: Math.random() * 1e6 | 0, folder: null, amb: '', tracks }; let file; const id = l?.id || uid('l'); d.id = id;
  const p = dlg(isNew ? 'Nueva playlist' : 'Editar playlist', `<div class="cved"><div id="ec">${lc(d)}</div><div><button type="button" class="btn" id="e1">${ic('dice')}Otra portada</button><button type="button" class="btn" id="e2">Mosaico</button><button type="button" class="btn" id="e3">${ic('image')}Mi imagen</button></div></div>${field('en', 'Nombre', d.name, 'required maxlength="60" placeholder="Por ejemplo, Domingo por la tarde"')}${field('ed', 'Descripción (opcional)', d.desc, 'maxlength="140"')}<label>Carpeta<select class="txt" id="ef"><option value="">Sin carpeta</option>${S.folders.map(f => `<option value="${f.id}"${d.folder === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label><label>Ambiente al escucharla<select class="txt" id="ea"><option value="">El que tenga puesto</option>${allThemes().map(t => `<option${d.amb === t.n ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select></label>`, {
    ok: isNew ? 'Crear' : 'Guardar', init(f) {
      const up = () => { f.querySelector('#ec').innerHTML = lc(d); hydrate(); }; f.querySelector('#e1').onclick = () => { d.cm = 'gen'; d.seed = Math.random() * 1e6 | 0; up(); }; f.querySelector('#e2').onclick = () => { if (!d.tracks.length) return toast('Primero añade canciones'); d.cm = 'mos'; up(); };
      f.querySelector('#e3').onclick = () => { const i = $('#fcv'); i.value = ''; i.onchange = async () => { if (!i.files[0]) return; try { file = await shrink(i.files[0], 512, true); d.cm = 'img'; f.querySelector('#ec').innerHTML = `<img class="cv" alt="" src="${URL.createObjectURL(file)}">`; } catch { toast('No he podido abrir esa imagen'); } }; i.click(); }; if (isNew) f.querySelector('#en').focus();
    }
  });
  const f = await p; if (!f) return null; Object.assign(d, { name: f.querySelector('#en').value.trim() || 'Sin nombre', desc: f.querySelector('#ed').value.trim(), folder: f.querySelector('#ef').value || null, amb: f.querySelector('#ea').value });
  if (file) { await DB.put('blobs', 'c:' + id, file); urls.set('c:' + id, URL.createObjectURL(file)); } if (l) { Object.assign(l, d, { tracks: l.tracks }); if (Q.src === 'list:' + id) { ambOff = false; Q.name = l.name; applyLook(); } } else S.lists.unshift(d); if (d.folder) S.folders.find(x => x.id === d.folder).open = true; save(); refresh(); return d;
}
async function addToList(ids) {
  const p = dlg('Añadir a playlist', `<button type="button" class="pick" id="nl"><span class="ck">${ic('plus').replace('<svg', '<svg style="opacity:1"')}</span><span>Nueva playlist</span></button>${S.lists.map(l => `<button type="button" class="pick${ids.every(i => l.tracks.includes(i)) ? ' on' : ''}" data-l="${l.id}">${lc(l)}<span>${esc(l.name)}<small>${nsong(l.tracks.length)}</small></span><span class="ck">${ic('check')}</span></button>`).join('')}`, {
    ok: 'Listo', init(f) { f.onclick = e => { const b = e.target.closest('.pick'); if (!b) return; if (b.id === 'nl') { $('#dlg').close(); setTimeout(() => editList(null, true, [...ids]), 50); return; } const l = lists(b.dataset.l), on = b.classList.toggle('on'); l.tracks = on ? [...l.tracks, ...ids.filter(i => !l.tracks.includes(i))] : l.tracks.filter(i => !ids.includes(i)); b.querySelector('small').textContent = nsong(l.tracks.length); save(); }; }
  }); await p; $('#dlg form').onclick = null; refresh();
}
async function pickSongs(l) {
  const li = q => { const w = norm(q); return all().filter(t => norm(t.title + ' ' + t.artist).includes(w)).sort(SORT.title[1]).slice(0, 200).map(t => `<button type="button" class="pick${l.tracks.includes(t.id) ? ' on' : ''}" data-t="${esc(t.id)}">${tc(t)}<span>${esc(t.title)}<small>${esc(t.artist)}</small></span><span class="ck">${ic('check')}</span></button>`).join('') || '<p>No hay canciones que coincidan.</p>'; };
  const p = dlg('Añadir a ' + l.name, `<label class="fld" style="display:flex;grid-template:none">${ic('search')}<input id="pq" placeholder="Buscar en tu música" autocomplete="off" aria-label="Buscar"></label><div id="pl">${li('')}</div>`, { ok: 'Listo', init(f) { f.querySelector('#pq').oninput = e => { f.querySelector('#pl').innerHTML = li(e.target.value); hydrate(); }; f.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const on = b.classList.toggle('on'), id = b.dataset.t; l.tracks = on ? [...l.tracks, id] : l.tracks.filter(i => i !== id); save(); }; } });
  await p; $('#dlg form').onclick = null; refresh();
}
async function editTrack(t) { const f = await dlg('Editar canción', field('tt', 'Título', t.title, 'required') + field('ta', 'Artista', t.artist) + field('tb', 'Álbum', t.album)); if (!f) return; t.title = f.querySelector('#tt').value.trim() || t.title; t.artist = f.querySelector('#ta').value.trim(); t.album = f.querySelector('#tb').value.trim(); putT(t); refresh(); if (cur() === t) changed(); }
async function dropTracks(ids) { for (const id of ids) { TR.delete(id); envs.delete(id); await Promise.all([DB.del('tracks', id), DB.del('blobs', 'a:' + id), DB.del('blobs', 'c:' + id), DB.del('env', id)]).catch(() => { }); for (const k of ['a:', 'c:']) if (urls.has(k + id)) { URL.revokeObjectURL(urls.get(k + id)); urls.delete(k + id); } } for (const l of S.lists) l.tracks = l.tracks.filter(T); const c = Q.list[Q.i], gone = !T(c); Q.i = gone ? 0 : Q.list.filter(T).indexOf(c); Q.list = Q.list.filter(T); Q.orig = Q.orig?.filter(T); if (gone) { A.pause(); loaded = null; if (cur()) load(cur()); else A.removeAttribute('src'); } changed(); save(); refresh(); }
const qadd = (id, next) => { if (!Q.list.length) return start([id], 0, 'cola', 'Cola'); Q.list.splice(next ? Q.i + 1 : Q.list.length, 0, id); save(); panel(); toast(next ? 'Sonará a continuación' : 'Añadida a la cola'); };
function trackMenu(at, id, x) {
  const t = T(id), l = V.n === 'src' && V.src.startsWith('list:') && x != null ? lists(V.src.slice(5)) : null, mv = d => { const j = x + d; if (j < 0 || j >= l.tracks.length) return;[l.tracks[x], l.tracks[j]] = [l.tracks[j], l.tracks[x]]; save(); refresh(); };
  menu(at, [{ i: 'nexti', t: 'Reproducir a continuación', f: () => qadd(id, true) }, { i: 'queue', t: 'Añadir a la cola', f: () => qadd(id) }, { i: 'plus', t: 'Añadir a playlist', f: () => addToList([id]) }, { i: 'heart', t: t.fav ? 'Quitar de Me gusta' : 'Me gusta', f: () => fav(t) }, '-', t.artist && { i: 'user', t: 'Ver artista', f: () => { closeNow(); nav({ n: 'src', src: 'artist:' + t.artist }); } }, t.album && { i: 'disc', t: 'Ver álbum', f: () => { closeNow(); nav({ n: 'src', src: 'album:' + t.album }); } }, l && x > 0 && { i: 'up', t: 'Subir', f: () => mv(-1) }, l && x < l.tracks.length - 1 && { i: 'dn', t: 'Bajar', f: () => mv(1) }, l && { i: 'minus', t: 'Quitar de esta playlist', f: () => undoable('Quitada de ' + l.name, () => l.tracks.splice(x, 1)) }, '-', { i: 'edit', t: 'Editar datos', f: () => editTrack(t) }, { i: 'trash', t: 'Borrar de la app', red: 1, f: async () => { if (await dlg('¿Borrar «' + t.title + '»?', '<p>Se quita de la app y de tus playlists. El archivo original de tu dispositivo no se toca.</p>', { ok: 'Borrar', red: 1 })) dropTracks([id]); } }]);
}
const fav = t => { t.fav = !t.fav; putT(t); for (const r of $$(`.row[data-id="${CSS.escape(t.id)}"] .heart`)) r.classList.toggle('on', t.fav); marks(); tree(); if (V.src === 'fav') refresh(); };
function listMenu(at, l) { menu(at, [{ i: 'play', t: 'Reproducir', f: () => playSrc('list:' + l.id) }, { i: 'queue', t: 'Añadir a la cola', f: () => { const a = l.tracks.filter(T); if (!Q.list.length) return playSrc('list:' + l.id); Q.list.push(...a); save(); toast(nsong(a.length) + ' en la cola'); } }, { i: 'plus', t: 'Añadir canciones', f: () => pickSongs(l) }, '-', { i: 'edit', t: 'Editar', f: () => editList(l) }, { i: 'folder', t: 'Mover a carpeta', f: () => moveList(l) }, { i: 'list', t: 'Duplicar', f: () => { S.lists.unshift({ ...l, id: uid('l'), name: l.name + ' (copia)', cm: l.cm === 'img' ? 'gen' : l.cm, tracks: [...l.tracks] }); save(); refresh(); toast('Playlist duplicada'); } }, { i: 'trash', t: 'Borrar playlist', red: 1, f: () => undoable('Playlist borrada', () => { S.lists = S.lists.filter(x => x !== l); if (V.src === 'list:' + l.id) V = { n: 'home' }; }) }]); }
async function moveList(l) { const f = await dlg('Mover «' + l.name + '»', `<label>Carpeta<select class="txt" id="mf"><option value="">Sin carpeta</option>${S.folders.map(f => `<option value="${f.id}"${l.folder === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}<option value="+">Nueva carpeta…</option></select></label>`, { ok: 'Mover' }); if (!f) return; let v = f.querySelector('#mf').value; if (v === '+') { v = (await newFold())?.id; if (!v) return; } l.folder = v || null; save(); refresh(); }
async function newFold(x) { const f = await dlg(x ? 'Cambiar nombre' : 'Nueva carpeta', field('fn', 'Nombre', x?.name, 'required maxlength="40"'), { ok: x ? 'Guardar' : 'Crear', init: f => f.querySelector('#fn').focus() }); if (!f) return; const n = f.querySelector('#fn').value.trim() || 'Carpeta'; if (x) x.name = n; else S.folders.push(x = { id: uid('f'), name: n, open: true }); save(); refresh(); return x; }
const foldMenu = (at, f) => menu(at, [{ i: 'edit', t: 'Cambiar nombre', f: () => newFold(f) }, { i: 'plus', t: 'Nueva playlist aquí', f: async () => { const l = await editList(null, true); if (l) { l.folder = f.id; save(); refresh(); } } }, { i: 'trash', t: 'Borrar carpeta', red: 1, f: () => undoable('Carpeta borrada. Sus playlists siguen aquí', () => { S.folders = S.folders.filter(x => x !== f); for (const l of S.lists) if (l.folder === f.id) l.folder = null; }) }]);

/* ---------- importar ---------- */
async function shrink(b, n, sq) { const u = URL.createObjectURL(b); try { const im = new Image; im.src = u; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'), x = c.getContext('2d'); if (sq) { const s = Math.min(w, h); c.width = c.height = Math.min(n, s); x.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, c.width, c.width); } else { const k = Math.min(1, n / Math.max(w, h)); c.width = w * k; c.height = h * k; x.drawImage(im, 0, 0, c.width, c.height); } return await new Promise((r, j) => c.toBlob(o => o ? r(o) : j(Error('img')), 'image/jpeg', .88)); } finally { URL.revokeObjectURL(u); } }
const duration = f => new Promise(r => { const a = new Audio, u = URL.createObjectURL(f), e = v => { URL.revokeObjectURL(u); r(v); }; a.preload = 'metadata'; a.onloadedmetadata = () => e(isFinite(a.duration) ? a.duration : 0); a.onerror = () => e(-1); setTimeout(() => e(0), 8000); a.src = u; });
async function importFiles(fs) {
  fs = [...fs].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|flac|wav|ogg|opus|aac)$/i.test(f.name)); if (!fs.length) return toast('Ahí no hay archivos de audio'); navigator.storage?.persist?.().catch(() => { }); let ok = 0, bad = 0, dup = 0; const now = Date.now(), have = new Set(all().map(t => t.key));
  for (const [i, f] of fs.entries()) {
    if (fs.length > 1) toast(`Añadiendo ${i + 1} de ${fs.length}`); const key = f.name + '|' + f.size; if (have.has(key)) { dup++; continue; } have.add(key); const [g, dur] = await Promise.all([readTags(f), duration(f)]); if (dur < 0) { bad++; continue; }
    const t = { id: uid('t'), key, title: g.title, artist: g.artist || '', album: g.album || '', dur, added: now - i, plays: 0, last: 0, fav: false, ly: g.ly || '', cov: false };
    try { await DB.put('blobs', 'a:' + t.id, f); if (g.cover) try { await DB.put('blobs', 'c:' + t.id, await shrink(g.cover, 512, true)); t.cov = true; } catch { } await DB.put('tracks', t.id, t); TR.set(t.id, t); ok++; if (ok < 25) env(t); } catch (e) { toast(e?.name === 'QuotaExceededError' ? 'No queda espacio en el dispositivo' : 'No se ha podido guardar ' + f.name); await DB.del('blobs', 'a:' + t.id).catch(() => { }); break; }
  }
  if (!cur() && TR.size) { Q.list = sorted(all()).map(t => t.id); Q.i = 0; Q.src = 'all'; Q.name = SM.all[0]; changed(); } refresh(); toast(ok ? `${nsong(ok)} en tu biblioteca` + (bad ? `, ${bad} sin poder leer` : '') : dup ? 'Ya las tenías todas' : 'No he podido leer esos archivos');
}
async function addBg(f) {
  if (!f) return; const id = uid('b'), v = /^video/.test(f.type); let th;
  try { if (v) { const e = document.createElement('video'); e.muted = true; e.playsInline = true; e.preload = 'auto'; e.src = URL.createObjectURL(f); await new Promise((r, j) => { e.onloadeddata = r; e.onerror = j; setTimeout(j, 8000); }); const c = document.createElement('canvas'); c.width = 240; c.height = 144; const k = Math.max(240 / e.videoWidth, 144 / e.videoHeight); c.getContext('2d').drawImage(e, 120 - e.videoWidth * k / 2, 72 - e.videoHeight * k / 2, e.videoWidth * k, e.videoHeight * k); th = c.toDataURL('image/jpeg', .7); } else { f = await shrink(f, 2400); const s = await shrink(f, 280); th = await new Promise(r => { const q = new FileReader; q.onload = () => r(q.result); q.readAsDataURL(s); }); } await DB.put('blobs', 'bg:' + id, f); } catch { return toast('No he podido usar ese archivo'); }
  S.ups.unshift({ id, v, th }); setLook({ media: id }); studio(true);
}

/* ---------- temporizador ---------- */
let sleepAt = 0, sleepEnd = false;
const sleepLabel = () => { $('#slp').textContent = sleepEnd ? 'Al acabar' : sleepAt ? Math.max(1, Math.ceil((sleepAt - Date.now()) / 6e4)) + ' min' : 'Temporizador'; $('[data-a=sleep]').classList.toggle('on', !!(sleepAt || sleepEnd)); };
setInterval(() => { if (sleepAt && Date.now() > sleepAt) { sleepAt = 0; let v = A.volume; clearInterval(fadeT); fadeT = setInterval(() => { v -= S.vol / 40; if (v <= 0 || IOS) { clearInterval(fadeT); A.pause(); A.volume = S.vol; } else A.volume = v; }, 150); } sleepLabel(); }, 5000);

/* ---------- acciones ---------- */
const playSrc = (k, sh) => { const s = srcOf(k); start(s.ids, sh ?? Q.sh ? null : 0, k, s.name, sh ?? Q.sh); };
const pick = p => { setLook(p); studio(true); };
const ACT = {
  nav: e => { const k = e.dataset.k; if (k === 'studio') return studioOpen(); if (narrow()) studioOpen(false); nav({ n: k }); if (k === 'search') $('#q')?.focus(); }, back: () => { V = hist.pop() || { n: 'home' }; render(); }, open: e => { if (narrow()) studioOpen(false); nav({ n: 'src', src: e.dataset.src }); }, ltab: e => { ltab = e.dataset.k; lim = 200; render(true); }, morerows: () => { lim += 400; render(true); },
  toggle, next: () => go(1), prev: () => go(-1), repeat: () => { Q.rep = (Q.rep + 1) % 3; marks(); save(); toast(['Sin repetir', 'Repetir la lista', 'Repetir esta canción'][Q.rep]); },
  shuffle: () => { Q.sh = !Q.sh; const c = Q.list[Q.i]; if (c) { if (Q.sh) { Q.orig = [...Q.list]; Q.list = [...Q.list.slice(0, Q.i + 1), ...shuf(Q.list.slice(Q.i + 1))]; } else if (Q.orig) { Q.list = [...Q.orig]; Q.i = Math.max(0, Q.list.indexOf(c)); } } marks(); panel(); save(); },
  rowplay: e => { const id = e.dataset.id; if (id === Q.list[Q.i] && Q.src === VW.src) return toggle(); start(VW.ids, +e.dataset.x, VW.src, VW.name); }, playone: e => { const ids = SM.rec[2]().map(t => t.id); start(ids, ids.indexOf(e.dataset.id), 'rec', SM.rec[0]); },
  playsrc: e => { const k = e.dataset.src; if (Q.src === k && cur()) return toggle(); playSrc(k); }, shuffsrc: e => playSrc(e.dataset.src, true), shuffall: () => playSrc('all', true),
  fav: e => fav(T(e.closest('.row').dataset.id)), favnow: () => cur() && fav(cur()), tmenu: e => { const r = e.closest('.row'); trackMenu(e, r.dataset.id, +r.dataset.x); }, nowmenu: e => menu(e, [{ i: 'brush', t: 'Personalizar', f: () => studioOpen(true) }, cur() && { i: 'plus', t: 'Añadir a playlist', f: () => addToList([cur().id]) }, cur() && { i: 'edit', t: 'Editar datos', f: () => editTrack(cur()) }, cur()?.artist && { i: 'user', t: 'Ver artista', f: () => { const a = cur().artist; closeNow(); nav({ n: 'src', src: 'artist:' + a }); } }]),
  listmenu: e => listMenu(e, lists(e.dataset.id)), foldmenu: e => foldMenu(e, S.folders.find(f => f.id === e.dataset.id)), fold: e => { const f = S.folders.find(f => f.id === e.dataset.f); f.open = !f.open; e.classList.toggle('open', f.open); e.setAttribute('aria-expanded', f.open); save(); },
  newmenu: e => menu(e, [{ i: 'list', t: 'Nueva playlist', f: () => ACT.newlist() }, { i: 'folder', t: 'Nueva carpeta', f: () => newFold() }, { i: 'upload', t: 'Añadir canciones', f: () => $('#file').click() }]), newlist: async () => { const l = await editList(null, true); if (l) nav({ n: 'src', src: 'list:' + l.id }); }, newfold: () => newFold(), editlist: e => editList(lists(e.dataset.id)), addto: e => pickSongs(lists(e.dataset.id)),
  sortmenu: e => menu(e, Object.entries(SORT).map(([k, [n]]) => ({ i: k === S.sort ? 'check' : 'list', t: n, f: () => { S.sort = k; save(); refresh(); } }))), import: () => { const f = $('#file'); f.value = ''; f.click(); },
  now: e => { const t = e.dataset.t; if (root.classList.contains('nowon') && !t) return narrow() && studioOpen(false); if (narrow()) studioOpen(false); openNow(t); }, nowclose: closeNow, ntab: e => { ntab = ntab === e.dataset.t ? null : e.dataset.t; panel(); waveKey = ''; },
  qplay: e => { Q.i += +e.dataset.x + 1; loaded = null; changed(); play(); save(); }, qclear: () => { Q.list.length = Q.i + 1; panel(); save(); }, qmenu: e => { const x = Q.i + 1 + +e.closest('.row').dataset.x; menu(e, [{ i: 'up', t: 'Poner la primera', f: () => { Q.list.splice(Q.i + 1, 0, Q.list.splice(x, 1)[0]); panel(); save(); } }, { i: 'plus', t: 'Añadir a playlist', f: () => addToList([Q.list[x]]) }, { i: 'minus', t: 'Quitar de la cola', f: () => { Q.list.splice(x, 1); panel(); save(); } }]); },
  lyseek: e => { A.currentTime = +e.dataset.s; if (A.paused) play(); }, lyedit: async () => { const t = cur(), f = await dlg('Letra de «' + t.title + '»', `<textarea class="txt" id="lt" placeholder="Pega aquí la letra" aria-label="Letra">${esc(t.ly)}</textarea>`); if (f) { t.ly = f.querySelector('#lt').value.trim(); putT(t); panel(); } },
  fxp: e => { [S.fx.rate, S.fx.keep, S.fx.rev] = FXP[e.dataset.n]; applyFx(); panel(); save(); }, eqp: e => { S.fx.eq = [...EQP[e.dataset.n]]; applyFx(); panel(); save(); }, mute: () => { S.vol = S.vol ? (S.pv = S.vol, 0) : S.pv || .9; vol(); },
  sleep: e => { const s = m => () => { sleepAt = m ? Date.now() + m * 6e4 : 0; sleepEnd = false; sleepLabel(); }; menu(e, [...[15, 30, 45, 60].map(m => ({ i: 'clock', t: m + ' minutos', f: s(m) })), { i: 'disc', t: 'Al acabar esta canción', f: () => { sleepAt = 0; sleepEnd = true; sleepLabel(); } }, (sleepAt || sleepEnd) && { i: 'close', t: 'Quitar temporizador', f: s(0) }]); },
  studio: () => studioOpen(), stab: e => { stab = e.dataset.k; studio(); $('#stabs .on').scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, theme: e => { applyTheme(themeBy(e.dataset.n)); if (root.classList.contains('studon')) studio(true); else toast('Ambiente: ' + e.dataset.n, 'Deshacer', () => ACT.undo()); }, scene: e => { const s = SCENES.find(x => x.id === e.dataset.k); pick({ scene: s.id, pal: s.pal, media: null }); },
  look: e => pick({ [e.dataset.k]: e.dataset.v }), pal: e => pick({ pal: PALS[e.dataset.x] }), palreset: () => pick({ pal: SCENES.find(s => s.id === eff().scene).pal }), glass: e => pick(GLASS[e.dataset.n]), motion: e => { S.motion = e.dataset.k; applyLook(); studio(true); save(); },
  undo: () => { const u = undoS.pop(); if (!u) return toast('No hay nada que deshacer'); S.look = JSON.parse(u); ambOff = true; undoAt = 0; applyLook(); if (root.classList.contains('studon')) studio(true); save(); }, dice: () => { const r = a => a[Math.random() * a.length | 0], s = r(SCENES); pick({ scene: s.id, pal: Math.random() < .4 ? s.pal : r(PALS), media: null, accent: r(ACCS), font: r(FONTS.slice(0, 7)), rad: r([6, 14, 22, 30]), cover: r(['soft', 'square', 'circle', 'vinyl']), covers: r(['tema', 'tema', 'color']), viz: r(['bars', 'wave', 'ring', 'dots']), ...r(Object.values(GLASS).slice(0, 4)) }); },
  savetheme: async () => { const f = await dlg('Guardar tema', field('sn', 'Nombre', '', 'required maxlength="28" placeholder="Mi tema"'), { init: f => f.querySelector('#sn').focus() }); if (!f) return; let n = f.querySelector('#sn').value.trim() || 'Mi tema', b = n, i = 2; while (themeBy(n)) n = b + ' ' + i++; const { theme, ...L } = eff(); S.saved.unshift({ ...L, n }); S.look.theme = n; save(); studio(); toast('Tema guardado'); }, deltheme: e => { const n = e.dataset.n, k = S.saved; S.saved = k.filter(t => t.n !== n); save(); studio(true); toast('Tema borrado', 'Deshacer', () => { S.saved = k; save(); studio(true); }); },
  addbg: () => { const i = $('#fbg'); i.value = ''; i.click(); }, useup: e => pick({ media: e.dataset.id }), delup: e => { const id = e.dataset.id; S.ups = S.ups.filter(u => u.id !== id); DB.del('blobs', 'bg:' + id).catch(() => { }); if (S.look.media === id) setLook({ media: null }); studio(true); save(); }, nodemo: async () => { if (await dlg('¿Quitar las canciones de prueba?', '<p>Desaparecen de la biblioteca y de las playlists. Tu música no se toca.</p>', { ok: 'Quitar', red: 1 })) { await dropTracks(all().filter(t => t.demo).map(t => t.id)); studio(); } },
  mi: e => { const f = mfn[e.dataset.x].f; menuClose(); f(); }, menuclose: menuClose, dlgclose: () => $('#dlg').close(),
};
const vol = () => { A.volume = S.vol; $('#vol').value = S.vol * 100; rp($('#vol')); $('[data-a=mute]').innerHTML = ic(S.vol ? 'vol' : 'mute'); save(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !ACT[b.dataset.a] || noclick) return; const r = b.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2; bd.origin = [(x - innerWidth / 2) / innerHeight, (innerHeight / 2 - y) / innerHeight]; const love = /^fav/.test(b.dataset.a); if (b.matches('.playb')) ring(b); ACT[b.dataset.a](b, e); if (love && b.classList.contains('on')) burst(r); });
document.addEventListener('contextmenu', e => { const r = e.target.closest('.row[data-id]:not([data-a=qplay])'), l = e.target.closest('[data-src^="list:"]'), f = e.target.closest('.fold'); if (!r && !l && !f) return; e.preventDefault(); const at = { x: e.clientX, y: e.clientY }; if (r) trackMenu(at, r.dataset.id, +r.dataset.x); else if (l) listMenu(at, lists(l.dataset.src.slice(5))); else foldMenu(at, S.folders.find(x => x.id === f.dataset.f)); });
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox', k = e.key;
  if (k === 'Escape') { if (root.classList.contains('menuon')) menuClose(); else if (root.classList.contains('studon')) studioOpen(false); else if (root.classList.contains('nowon') && !$('#dlg').open) closeNow(); return; }
  if (root.classList.contains('menuon') && /^Arrow(Up|Down)$/.test(k)) { const b = $$('#menu button'), i = b.indexOf(document.activeElement); b[(i + (k === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus(); return e.preventDefault(); }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || $('#dlg').open) return;
  if ((k === 'Enter' || k === ' ') && e.target.matches('div[data-a]')) { e.preventDefault(); return ACT[e.target.dataset.a](e.target); }
  if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); } else if (e.target.type === 'range') return; else if (k === 'ArrowRight') A.currentTime += 5; else if (k === 'ArrowLeft') A.currentTime -= 5; else if (k === 'n') go(1); else if (k === 'p') go(-1); else if (k === 'm') ACT.mute(); else if (k === 'f') root.classList.contains('nowon') ? closeNow() : openNow(); else if (k === 'e') studioOpen(); else if (k === '/') { e.preventDefault(); closeNow(); nav({ n: 'search' }); $('#q').focus(); }
});
let seeking = false;
document.addEventListener('input', e => {
  const x = e.target, k = x.dataset.k; if (x.type === 'range') rp(x);
  if (x.id === 'q') { qtext = x.value; $('#sres').innerHTML = results(); marks(); hydrate(); } else if (x.id === 'vol') { S.vol = x.value / 100; vol(); } else if (x.id === 'seek' || x.id === 'wseek') { seeking = true; const d = A.duration || cur()?.dur || 0; for (const t of $$('.tc')) t.textContent = mmss(x.value / 1000 * d); waveP = x.value / 1000; } else if (x.id === 'nm') { S.name = x.value.trim() || 'Cristal'; $('#appname').textContent = document.title = S.name; save(); }
  else if (x.dataset.eq) { S.fx.eq[x.dataset.eq] = +x.value; applyFx(); save(); } else if (x.dataset.c === 'acc') setLook({ accent: x.value }); else if (x.dataset.c) { const p = [...eff().pal]; p[x.dataset.c] = x.value; x.parentElement.style.background = x.value; setLook({ pal: p }); }
  else if (k) { const v = x.type === 'checkbox' ? x.checked : +x.value; if (k.startsWith('fx.')) { S.fx[k.slice(3)] = v; applyFx(); save(); } else if (k === 'sharp') { S.sharp = bd.max = v; bd.slow = 0; save(); } else if (k.startsWith('home.')) { S.home[k.slice(5)] = v; save(); if (V.n === 'home') render(true); } else setLook({ [k]: v }); const o = x.parentElement.querySelector('output'); if (o) o.textContent = fm(k, v); }
});
for (const s of ['#seek', '#wseek']) $(s).addEventListener('change', e => { seeking = false; const d = A.duration; if (isFinite(d)) A.currentTime = e.target.value / 1000 * d; });
$('#file').onchange = e => importFiles(e.target.files); $('#fbg').onchange = e => addBg(e.target.files[0]); $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') e.target.close(); });

/* ---------- arrastrar ---------- */
let noclick = false, onGrip = false, dg = null;
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('.grip'); onGrip = !!g; if (!g || e.button) return; e.preventDefault(); const r = g.closest('.row'), box = r.parentElement, rs = [...box.children], from = rs.indexOf(r), h = r.offsetHeight, sc = box.closest('#view,#npanel'), y0 = e.clientY, s0 = sc.scrollTop; let to = from, y = y0, raf; r.classList.add('drag'); rs.forEach(x => x !== r && x.classList.add('mv')); g.setPointerCapture(e.pointerId);
  const step = () => { const b = sc.getBoundingClientRect(); if (y > b.bottom - 60) sc.scrollTop += 7; if (y < b.top + 60) sc.scrollTop -= 7; const d = y - y0 + sc.scrollTop - s0; to = clamp(Math.round(from + d / h), 0, rs.length - 1); r.style.transform = `translateY(${d}px)`; rs.forEach((x, i) => { if (x !== r) x.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ''; }); raf = requestAnimationFrame(step); }; step();
  g.onpointermove = m => y = m.clientY; g.onpointerup = g.onpointercancel = () => { cancelAnimationFrame(raf); g.onpointermove = g.onpointerup = g.onpointercancel = null; noclick = true; setTimeout(() => noclick = false, 60); const a = box.id === 'qrows' ? Q.list : lists(V.src.slice(5)).tracks, o = box.id === 'qrows' ? Q.i + 1 : 0; if (to !== from) { a.splice(o + to, 0, a.splice(o + from, 1)[0]); if (Q.src === V.src && !Q.sh && box.id !== 'qrows') { const c = Q.list[Q.i]; Q.list = [...a]; Q.i = Math.max(0, a.indexOf(c)); } save(); } refresh(); };
});
document.addEventListener('dragstart', e => { const r = e.target.closest?.('.row,.leaf[data-l]'); if (!r || onGrip) return e.preventDefault(); dg = r.matches('.row') ? { t: r.dataset.id } : { l: r.dataset.l }; e.dataTransfer.effectAllowed = 'copyMove'; e.dataTransfer.setData('text/plain', ''); });
document.addEventListener('dragend', () => { dg = null; $$('.over').forEach(x => x.classList.remove('over')); });
const tgt = e => { const x = e.target.closest?.('.leaf,.fold,#tree'); if (!x || !dg) return null; if (dg.t) return x.matches('.leaf') ? x : null; return x.matches('.fold') || x.id === 'tree' ? x : null; };
document.addEventListener('dragover', e => { if (!dg && e.dataTransfer?.types.includes('Files')) { e.preventDefault(); $('#drop').classList.add('on'); return; } const x = tgt(e); $$('.over').forEach(y => y !== x && y.classList.remove('over')); if (x) { e.preventDefault(); if (x.id !== 'tree') x.classList.add('over'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('#drop').classList.remove('on'); });
document.addEventListener('drop', e => {
  $('#drop').classList.remove('on'); if (!dg) { if (e.dataTransfer?.files.length) { e.preventDefault(); importFiles(e.dataTransfer.files); } return; } const x = tgt(e); if (!x) return; e.preventDefault();
  if (dg.t) { if (x.dataset.src === 'fav') { const t = T(dg.t); if (!t.fav) fav(t); toast('En Me gusta'); } else { const l = lists(x.dataset.l); if (l.tracks.includes(dg.t)) toast('Ya estaba en ' + l.name); else { l.tracks.push(dg.t); save(); refresh(); toast('Añadida a ' + l.name); } } } else { lists(dg.l).folder = x.dataset.f || null; const f = S.folders.find(f => f.id === x.dataset.f); if (f) f.open = true; save(); refresh(); }
});

/* ---------- bucle de dibujo ---------- */
let last = 0, waveKey = '', waveP = 0, thI = 0, acc = 0; const vz = $('#viz'), wv = $('#wave');
const fit = c => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth * d | 0, h = c.clientHeight * d | 0; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [c.getContext('2d'), w, h, d]; };
function drawWave(p) {
  const e = envs.get(loaded), k = [p.toFixed(3), wv.clientWidth, loaded, !!e, ACC].join(); if (k === waveKey) return; waveKey = k; const [x, w, h, d] = fit(wv), n = Math.max(20, Math.min(110, w / d / 5 | 0)), bw = w / n; x.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = e ? e.p[i / n * e.p.length | 0] : .12, bh = Math.max(3 * d, v ** 1.3 * h * .94), f = clamp(p * n - i, 0, 1); x.fillStyle = 'rgba(255,255,255,.34)'; x.beginPath(); x.roundRect(i * bw + bw * .2, (h - bh) / 2, bw * .6, bh, bw * .3); x.fill(); if (f > 0) { x.save(); x.clip(); x.fillStyle = ACC; x.fillRect(i * bw, 0, bw * (.2 + f * .6), h); x.restore(); } }
}
function drawViz(t) {
  const m = eff().viz, [x, w, h, d] = fit(vz); x.clearRect(0, 0, w, h); if (m === 'none') return; const r = Math.min(.72 * w, .74 * h) / 2, cx = w / 2, cy = h / 2; x.fillStyle = x.strokeStyle = ACC; x.lineCap = 'round';
  if (m === 'bars') { const n = 48, bw = w / (n * 2); for (let i = 0; i < n; i++) { const v = SP[i], bh = 3 * d + v * h * .8; x.globalAlpha = .3 + .6 * v; for (const s of [-1, 1]) { x.beginPath(); x.roundRect(cx + s * (i + .5) * bw - bw * .3, cy - bh / 2, bw * .6, bh, bw * .3); x.fill(); } } }
  if (m === 'ring') { const n = 144, circ = r * (eff().cover === 'soft' || eff().cover === 'square' ? 1.36 : 1) + 12 * d; x.lineWidth = Math.max(2 * d, circ * .016); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, v = SP[Math.min(47, Math.abs(((i + n / 2) % n) - n / 2) / (n / 2) * 40 | 0)]; x.globalAlpha = .4 + .6 * v; const l = 2 * d + v * circ * .3; x.beginPath(); x.moveTo(cx + Math.cos(a) * circ, cy + Math.sin(a) * circ); x.lineTo(cx + Math.cos(a) * (circ + l), cy + Math.sin(a) * (circ + l)); x.stroke(); } }
  if (m === 'wave') { for (let k = 0; k < 3; k++) { x.globalAlpha = [.95, .5, .28][k]; x.lineWidth = [3, 2, 2][k] * d; x.beginPath(); for (let i = 0; i <= 120; i++) { const f = i / 120, v = SP[Math.abs(f - .5) * 2 * 36 | 0], y = cy + Math.sin(f * (9 + k * 3) + t * (1.4 + k * .5)) * Math.sin(f * Math.PI) * h * (.05 + v * .42) * (1 - k * .22); i ? x.lineTo(f * w, y) : x.moveTo(0, y); } x.stroke(); } }
  if (m === 'dots') { const g = 22 * d, nx = w / g | 0, ny = h / g | 0; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const px = (i + .5) * g + (w - (nx + 1) * g) / 2, py = (j + .5) * g + (h - (ny + 1) * g) / 2, q = Math.hypot(px - cx, py - cy) / (Math.hypot(w, h) / 2), v = SP[Math.min(47, q * 46 | 0)]; x.globalAlpha = .16 + .84 * v; x.beginPath(); x.arc(px, py, (1.1 + v * 6) * d, 0, 7); x.fill(); } } x.globalAlpha = 1;
}
function tick() { if (seeking) return; const d = isFinite(A.duration) && A.duration || cur()?.dur || 0, c = loaded ? A.currentTime : 0; waveP = d ? c / d : 0; for (const t of $$('.tc')) t.textContent = mmss(c); for (const t of $$('.td')) t.textContent = mmss(d); for (const s of ['#seek', '#wseek']) { const e = $(s); e.value = waveP * 1000; rp(e); e.setAttribute('aria-valuetext', mmss(c) + ' de ' + mmss(d)); } $('#mini s').style.width = waveP * 100 + '%'; }
function frame(now) {
  requestAnimationFrame(frame); let ms = now - last; if (S.motion === 'soft' && ms < 31) return; last = now; if (document.hidden) return; bd.slowAt = S.motion === 'soft'; if (bd.slowAt) bd.dt = 16; const L = eff(), nw = root.classList.contains('nowon'), off = S.motion === 'off'; spectrum(); acc += ms; if (acc > 200) { acc = 0; tick(); const q = $('#res'); if (q) q.textContent = `Ahora mismo se dibuja a ${bd.cv.width} × ${bd.cv.height} píxeles.`; }
  const th = $$('canvas[data-th]'); if (th.length && !nw || th.length && root.classList.contains('studon')) for (let k = 0, n = 0; k < th.length && n < 1; k++) { const c = th[thI++ % th.length], r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || off && c.dn) continue; c.dn = 1; c.cx ||= c.getContext('2d'); bd.thumb(c.dataset.th, c.dataset.pal.split(','), c.cx); thC.set(thK(c), c); n++; }
  if (!L.media || !S.ups.some(u => u.id === L.media)) bd.frame(ms, off ? 0 : L.speed, off ? 0 : L.react);
  { const b = bd.level[0]; if (Math.abs(b - beat) > .004) { beat = b; $('#ncv').style.scale = nw && !off ? 1 + b * .045 : ''; $('.nowon .big .playb')?.style.setProperty('--beat', b.toFixed(3)); } } if (nw) { drawWave(seeking ? waveP : loaded && A.duration ? A.currentTime / A.duration : 0); drawViz(now / 1000); if (lyT) { let i = lyT.findLastIndex(l => l[0] <= A.currentTime + .15); if (i !== lyI) { lyI = i; $$('.ly p').forEach((p, j) => p.classList.toggle('on', j === i)); const p = $('.ly p.on'), b = $('#npanel'); if (p) b.scrollTo({ top: p.offsetTop - b.clientHeight / 2.6, behavior: off ? 'auto' : 'smooth' }); } } }
}

/* ---------- arranque ---------- */
async function boot(hot) {
  await DB.open(); let ts = []; try { ts = await DB.all('tracks'); } catch { } if (!S.seeded || !DB.d && !ts.length) { for (const t of DEMO) if (!ts.some(x => x.id === t.id)) { ts.push({ ...t }); await putT(t); } S.seeded = true; } TR = new Map(ts.map(t => [t.id, t]));
  if (S.q) { const { t, ...q } = S.q; Object.assign(Q, q); const id = Q.list[Q.i]; Q.list = Q.list.filter(T); Q.i = Math.max(0, Q.list.indexOf(id)); ambOff = true; if (cur()) load(cur(), t); } if (!cur() && TR.size) { const s = srcOf('list:l3').ids.length ? 'list:l3' : 'all'; Object.assign(Q, { list: srcOf(s).ids, i: 0, src: s, name: srcOf(s).name }); ambOff = true; load(cur()); }
  if (hot?.V) { V = hot.V; stab = hot.stab || stab; ltab = hot.ltab || ltab; qtext = hot.qtext || ''; } applyLook(); render(); changed(true); vol(); tick(); sleepLabel(); save(); requestAnimationFrame(frame); root.classList.add('ready'); bd.boost = 1; ['#side', '#main', '#bar', '#tabs'].forEach((s, i) => anim($(s), [{ opacity: 0, transform: `translateY(${i ? 40 : 0}px) translateX(${i ? 0 : -40}px) scale(.97)` }, {}], 950, 250 + i * 110)); anim($('#bg'), [{ opacity: 0 }, { opacity: 1 }], 1400, 0, 'ease-out');
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => { });
}
const H = window.claude?.hot; H?.snapshot?.(() => ({ V, stab, ltab, qtext })); H?.ready ? H.ready(boot) : boot(H?.data);
}
