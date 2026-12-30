/* Canciones enteras dentro de la app, con el buscador y el reproductor oficiales de YouTube.
   El reproductor se comporta como un <audio> para que el resto de la app no note la diferencia.
   Sus normas piden que el vídeo se vea mientras suena (mínimo 200 x 200) y que no se tape. */
const FULL = {
  get key() { try { return localStorage.getItem('cristal.yt') || ''; } catch { return ''; } }, set key(v) { try { v ? localStorage.setItem('cristal.yt', v) : localStorage.removeItem('cristal.yt'); } catch { } },
  get on() { return !NET.off && !!this.key; }, mem: null, no: new Set,
  ck: t => NET.nm(t.title + '|' + t.artist),
  /* recuerda qué vídeo es cada canción (30 días), para no gastar búsquedas */
  get map() { if (!this.mem) try { this.mem = JSON.parse(localStorage.getItem('cristal.ytm')) || {}; } catch { this.mem = {}; } return this.mem; },
  keep(k, v) { const m = this.map; m[k] = { v, at: Date.now() }; const K = Object.keys(m); if (K.length > 800) K.sort((a, b) => m[a].at - m[b].at).slice(0, 200).forEach(x => delete m[x]); try { localStorage.setItem('cristal.ytm', JSON.stringify(m)); } catch { } },
  async api(p, q, key = this.key) {
    let r, d; const c = new AbortController, k = setTimeout(() => c.abort(), 9000); try { r = await fetch(`https://www.googleapis.com/youtube/v3/${p}?${new URLSearchParams({ ...q, key })}`, { signal: c.signal }); d = await r.json(); } catch { throw Error('No he podido conectar con YouTube.'); } finally { clearTimeout(k); }
    if (r.ok) return d; const s = JSON.stringify(d); throw Object.assign(Error(/API_KEY_INVALID|keyInvalid/.test(s) ? 'La clave de YouTube no es correcta.' : /quota|rateLimit|dailyLimit/i.test(s) ? 'Hoy ya no quedan búsquedas de canciones nuevas. Las que ya has oído siguen sonando enteras.' : /accessNotConfigured|SERVICE_DISABLED|has not been used/i.test(s) ? 'Falta activar «YouTube Data API v3» en Google.' : /referer|API_KEY_HTTP/i.test(s) ? 'La clave tiene una restricción que bloquea esta página.' : 'YouTube no ha aceptado la petición.'), { key: true });
  },
  secs: s => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || ''); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; },
  /* ids de vídeo de mejor a peor */
  async find(t) {
    const k = this.ck(t), h = this.map[k]; if (h && Date.now() - h.at < 2592e6) return h.v;
    const d = await this.api('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true', regionCode: 'ES', maxResults: 12, q: `${t.artist} ${t.title}` }), un = s => { const e = document.createElement('textarea'); e.innerHTML = String(s || ''); return e.value; };
    let L = (d.items || []).filter(x => /^[\w-]{11}$/.test(x.id?.videoId)).map(x => ({ id: x.id.videoId, title: un(x.snippet?.title), ch: un(x.snippet?.channelTitle), len: 0, ok: true }));
    if (L.length) try { const v = await this.api('videos', { part: 'contentDetails,status', id: L.map(x => x.id).join() }), M = new Map((v.items || []).map(x => [x.id, x])); for (const x of L) { const i = M.get(x.id), b = i?.contentDetails?.regionRestriction; x.len = this.secs(i?.contentDetails?.duration); x.ok = !!i && i.status?.embeddable !== false && !b?.blocked?.includes('ES') && !(b?.allowed && !b.allowed.includes('ES')); } } catch { }
    const T = NET.nm(NET.bare(t.title)), A = NET.nm(t.artist).split(' ').filter(w => w.length > 2), va = NET.VAR.test(t.title), ex = /\b(live|en vivo|directo|cover|karaoke|instrumental|8d|reaccion|reaction|tutorial|loop|1 hour|1 hora|parodia|parody)\b/;
    const sc = x => { const n = NET.nm(x.title), c = NET.nm(x.ch), w = T.split(' ').filter(Boolean), hit = w.filter(y => n.includes(y)).length / (w.length || 1), ar = !A.length || A.some(y => n.includes(y) || c.includes(y)); let s = (1 - hit) * 14 + (ar ? 0 : 6) + (NET.VAR.test(x.title) !== va ? 9 : 0) + (ex.test(n) && !ex.test(NET.nm(t.title)) ? 7 : 0) - (/ topic$/.test(c) ? 3 : 0) - (/vevo|official|oficial/.test(c + ' ' + n) ? 1 : 0); if (t.full && x.len) { const f = Math.abs(x.len - t.full); s += f <= 3 ? -4 : f <= 15 ? -1 : f > 60 ? 6 : f > 30 ? 3 : 0; } else if (x.len && (x.len < 50 || x.len > 1200)) s += 6; return s; };
    const v = L.filter(x => x.ok).map((x, i) => [sc(x) + i * .15, x.id]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]); this.keep(k, v); return v;
  },
  /* no gasta apenas cupo: comprueba que la clave sirve */
  test: key => FULL.api('videos', { part: 'id', id: 'jNQXAC9IVRw' }, key),
};

const YTP = new class extends EventTarget {
  p = null; rdy = null; stop = true; vol = 1; ids = []; i = 0; at = 0; fresh = false; need = false; st = -1; tm = 0;
  say(e) { this.dispatchEvent(new Event(e)); }
  get paused() { return this.stop; } get src() { return this.ids[this.i] || ''; }
  get duration() { const d = !this.fresh && this.p?.getDuration?.(); return d > 0 ? d : NaN; }
  get currentTime() { return this.fresh ? this.at : this.p?.getCurrentTime?.() || 0; } set currentTime(v) { if (this.fresh) this.at = v; else this.p?.seekTo?.(v, true); }
  get volume() { return this.vol; } set volume(v) { this.vol = v; this.p?.setVolume?.(v * 100); }
  get playbackRate() { return this.rate || 1; } set playbackRate(v) { this.rate = v; this.p?.setPlaybackRate?.(Math.round(v * 4) / 4); }
  removeAttribute() { }
  /* el reproductor se prepara una vez y se reutiliza: así el iPhone solo pide permiso la primera */
  ready() {
    return this.rdy ||= new Promise((r, j) => {
      const go = () => { const h = document.getElementById('ytf'); this.p = new YT.Player(h, { width: '100%', height: '100%', host: 'https://www.youtube.com', playerVars: { playsinline: 1, controls: 0, rel: 0, fs: 0, disablekb: 1, iv_load_policy: 3, enablejsapi: 1, origin: location.origin }, events: { onReady: () => { this.p.setVolume(this.vol * 100); r(); }, onStateChange: e => this.state(e.data), onError: e => this.fail(e.data), onAutoplayBlocked: () => this.block() } }); };
      if (window.YT?.Player) return go(); window.onYouTubeIframeAPIReady = go; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { this.rdy = null; s.remove(); j(Error('red')); }; document.head.append(s); setTimeout(() => j(Error('tiempo')), 15000);
    });
  }
  open(ids, at = 0) { this.ids = ids; this.i = 0; this.at = at; this.fresh = true; this.need = false; clearTimeout(this.tm); if (!this.stop) this.p?.pauseVideo?.(); }
  async play() {
    if (this.stop) { this.stop = false; this.say('play'); } this.say('waiting'); const id = this.src; try { await this.ready(); } catch { return this.fail(0); } if (this.stop || id !== this.src) return;
    if (this.fresh) { this.fresh = false; this.st = -1; this.p.loadVideoById(id, this.at); this.p.setPlaybackRate?.(Math.round((this.rate || 1) * 4) / 4); } else this.p.playVideo(); clearTimeout(this.tm); this.tm = setTimeout(() => { if (!this.stop && ![1, 3].includes(this.st)) this.block(); }, 6000);
  }
  pause() { clearTimeout(this.tm); this.p?.pauseVideo?.(); this.halt(); }
  halt() { if (!this.stop) { this.stop = true; this.say('pause'); } }
  block() { clearTimeout(this.tm); this.need = true; this.halt(); this.say('blocked'); }
  state(s) {
    if (this.fresh) return; this.st = s;
    if (s === 1) { clearTimeout(this.tm); this.need = false; if (this.stop) { this.stop = false; this.say('play'); } this.say('playing'); this.say('loadedmetadata'); }
    if (s === 3 && !this.stop) this.say('waiting'); if (s === 2) this.halt(); if (s === 0) { this.halt(); this.say('ended'); }
  }
  fail(c) { if (c && this.i < this.ids.length - 1) { this.i++; this.fresh = true; this.at = 0; if (!this.stop) this.play(); return; } clearTimeout(this.tm); const was = !this.stop; this.halt(); this.fresh = true; this.dispatchEvent(Object.assign(new Event('nofull'), { was, net: !c })); }
};
