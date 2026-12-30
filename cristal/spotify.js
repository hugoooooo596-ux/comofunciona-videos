/* Spotify Premium dentro de Cristal, con su inicio de sesión, su buscador y su reproductor oficiales.
   La contraseña solo se escribe en la página de Spotify; aquí queda un permiso que se puede quitar cuando se quiera.
   Con Spotify conectado, la búsqueda en internet usa solo Spotify, como piden sus normas. */
const SPO = {
  box: k => { try { return JSON.parse(localStorage.getItem('cristal.' + k)); } catch { return null; } }, put(k, v) { try { v == null ? localStorage.removeItem('cristal.' + k) : localStorage.setItem('cristal.' + k, JSON.stringify(v)); } catch { } },
  get tok() { return this.box('sptok'); }, get id() { return this.box('spid') || ''; }, get on() { return !NET.off && !!this.tok?.r; }, get redir() { return location.origin + '/'; }, ref: null,
  scope: 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state user-read-currently-playing',
  b64: a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  async login(id) {
    const v = this.b64(crypto.getRandomValues(new Uint8Array(48))), s = this.b64(crypto.getRandomValues(new Uint8Array(12))), h = this.b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))); this.put('spv', { v, s, id, at: Date.now() });
    location.assign('https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: this.redir, code_challenge_method: 'S256', code_challenge: h, state: s, scope: this.scope }));
  },
  async ask(body) {
    let r, d; try { r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) }); d = await r.json(); } catch { throw Error('No he podido conectar con Spotify.'); }
    if (!r.ok) throw Object.assign(Error('Spotify no ha aceptado la conexión. Vuelve a conectarla.'), { bad: r.status < 500 && r.status !== 429 }); return d;
  },
  save(d, old) { this.put('sptok', { a: d.access_token, r: d.refresh_token || old, exp: Date.now() + (d.expires_in || 3600) * 1000 }); },
  async code(c) { const p = this.box('spv'); if (!p) throw Error('Empieza otra vez desde «Conectar».'); const d = await this.ask({ grant_type: 'authorization_code', code: c, redirect_uri: this.redir, client_id: p.id, code_verifier: p.v }); this.put('spid', p.id); this.save(d); this.put('spv', null); },
  out() { for (const k of ['sptok', 'spv', 'spd', 'spf']) this.put(k, null); SPT.bye(); },
  token() {
    const t = this.tok; if (!t) return Promise.reject(Error('Spotify no está conectado.')); if (t.exp > Date.now() + 6e4) return Promise.resolve(t.a);
    return this.ref ||= this.ask({ grant_type: 'refresh_token', refresh_token: t.r, client_id: this.id }).then(d => { this.save(d, t.r); return d.access_token; }).catch(e => { if (e.bad) { this.put('sptok', null); e.message = 'Hay que volver a conectar Spotify.'; } throw e; }).finally(() => this.ref = null);
  },
  async api(path, { method = 'GET', q, body } = {}, again) {
    const u = 'https://api.spotify.com/v1/' + path + (q ? '?' + new URLSearchParams(q) : ''), a = await this.token(), c = new AbortController, k = setTimeout(() => c.abort(), 10000); let r; try { r = await fetch(u, { method, signal: c.signal, headers: { Authorization: 'Bearer ' + a, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch { throw Error('No he podido conectar con Spotify.'); } finally { clearTimeout(k); }
    const s = await r.text(); let d = null; try { d = s ? JSON.parse(s) : null; } catch { } if (r.ok) return d; const why = d?.error?.reason || '', msg = String(d?.error?.message || '');
    if (r.status === 401 && !again) { const t = this.tok; if (t) this.put('sptok', { ...t, exp: 0 }); return this.api(path, { method, q, body }, 1); }
    if (r.status === 429) { const w = +r.headers.get('retry-after') || 2; if (!again && why !== 'QUOTA_EXCEEDED' && w < 5) { await new Promise(z => setTimeout(z, w * 1000)); return this.api(path, { method, q, body }, 1); } throw Error('Spotify pide ir más despacio. Prueba en un rato.'); }
    throw Object.assign(Error(r.status === 404 ? 'No encuentro tu móvil en Spotify.' : /premium/i.test(why + msg) ? 'Esta cuenta de Spotify no es Premium.' : r.status === 403 ? 'Spotify no permite esto con la cuenta conectada.' : 'Spotify no responde ahora.'), { st: r.status, why });
  },
  track: x => ({ id: 'p-' + x.id, xp: !!x.explicit, sp: x.uri, url: '', title: String(x.name || ''), artist: (x.artists || []).map(a => a.name).join(', '), album: String(x.album?.name || ''), dur: (x.duration_ms || 0) / 1000, full: (x.duration_ms || 0) / 1000, rank: x.popularity || 0, year: String(x.album?.release_date || '').slice(0, 4), art: NET.https(x.album?.images?.[0]?.url), th: NET.https(x.album?.images?.[1]?.url || x.album?.images?.[0]?.url), kind: 'm' }),
  /* Spotify da diez resultados por petición */
  async search(q, n = 10, from = 0) {
    const k = 'sp' + n + '-' + from + q, c = NET.cache.get(k); if (c && Date.now() - c.at < 6e5) return c.o; const P = await Promise.all(Array.from({ length: Math.min(2, Math.ceil(n / 10)) }, (_, i) => this.api('search', { q: { q: q.slice(0, 200), type: 'track', limit: 10, offset: from + i * 10 } }).catch(e => { if (i) return null; throw e; })));
    const o = [...new Map(P.flatMap(d => d?.tracks?.items || []).filter(x => /^spotify:track:\w+$/.test(x?.uri) && x.is_playable !== false).map(x => [x.id, this.track(x)])).values()]; NET.cache.set(k, { o, at: Date.now() }); return o;
  },
  /* Spotify no deja cambiar la velocidad de su música: se busca la versión lenta o acelerada que ya está publicada */
  async variant(t, slow) {
    const R = slow ? /\bslow(ed)?\b/i : /\bsped[\s-]?up\b|\bspeed(ed)?[\s-]?up\b|\bnightcore\b/i, N = slow ? /\bsped|\bspeed|nightcore/i : /\bslow/i, T = NET.nm(NET.bare(t.title)), A = NET.nm(t.artist).split(' ').filter(w => w.length > 2), a0 = String(t.artist).split(',')[0], ws = slow ? ['slowed', 'slowed reverb'] : ['sped up', 'speed up'];
    const L = (await Promise.all(ws.map(w => this.search(`${NET.bare(t.title)} ${a0} ${w}`)))).flat(), ok = x => { const n = NET.nm(NET.bare(x.title)); return R.test(x.title) && !N.test(x.title) && !NET.FAKE.test(x.title + ' ' + x.artist) && T && (n === T || ` ${n} `.includes(` ${T} `)); }, own = x => A.some(w => NET.nm(x.artist).includes(w)) || A.some(w => NET.nm(x.title).includes(w));
    return L.filter(ok).sort((x, y) => own(y) - own(x))[0] || null;
  },
  /* la misma canción en Spotify, para lo que venía de otro sitio */
  async find(t) {
    if (t.sp) return t.sp; const T = NET.nm(NET.bare(t.title)), A = NET.nm(t.artist).split(' ').filter(w => w.length > 2), va = NET.VAR.test(t.title), L = await this.search(`${t.title} ${t.artist}`);
    const sc = x => { const n = NET.nm(NET.bare(x.title)), a = NET.nm(x.artist); return (n === T ? 0 : n.includes(T) || T.includes(n) ? 2 : 9) + (!A.length || A.some(w => a.includes(w)) ? 0 : 6) + (NET.VAR.test(x.title) === va ? 0 : 5) + (t.full ? Math.min(4, Math.abs(x.full - t.full) / 8) : 0); };
    const b = L.map((x, i) => [sc(x) + i * .1, x]).sort((a, b) => a[0] - b[0])[0]; if (!b || b[0] >= 7) return ''; return t.sp = b[1].sp;
  },
};

/* Se comporta como un <audio>. Dos formas de sonar: «aqui» (dentro de Cristal, la normal) y «app» (Cristal manda y suena la app de Spotify de este móvil). */
const SPT = new class extends EventTarget {
  stop = true; vol = 1; uris = []; uri = ''; at = 0; fresh = false; pos = 0; pAt = 0; dur = NaN; dev = null; p = null; rdy = null; seen = false; t0 = 0; tm = 0; pl = 0;
  say(e, x) { this.dispatchEvent(Object.assign(new Event(e), x)); }
  get mode() { return SPO.box('spm2') || 'aqui'; } set mode(m) { SPO.put('spm2', m); SPO.put('spm', null); this.fresh = true; this.at = this.pos; }
  get paused() { return this.stop; } get src() { return this.uri; } get duration() { return this.fresh ? NaN : this.dur; }
  get currentTime() { return this.fresh ? this.at : Math.min(this.dur || 1e9, this.pos + (this.stop || !this.seen ? 0 : (performance.now() - this.pAt) / 1000)); }
  set currentTime(v) { if (this.fresh) { this.at = v; return; } this.pos = v; this.pAt = performance.now(); const ms = Math.max(0, Math.round(v * 1000)); clearTimeout(this.sk); this.sk = setTimeout(() => (this.mode === 'aqui' ? this.p?.seek(ms) : SPO.api('me/player/seek', { method: 'PUT', q: { position_ms: ms, device_id: this.dev } }))?.catch?.(() => { }), 180); }
  get volume() { return this.vol; } set volume(v) { this.vol = v; if (this.mode === 'aqui') this.p?.setVolume?.(v)?.catch?.(() => { }); }
  removeAttribute() { }
  /* el iPhone solo deja sonar si el reproductor se activa con un toque */
  touch() { if (this.p && !this.act) { this.act = true; this.p.activateElement?.()?.catch?.(() => { this.act = false; }); } }
  warm() { if (SPO.on && this.mode === 'aqui') this.here().catch(() => { }); }
  here() {
    return this.rdy ||= new Promise((ok, no) => {
      const bad = (m, acc) => { this.rdy = null; no(Object.assign(Error(m), { here: true, acc })); }, k = setTimeout(() => bad('El reproductor de Spotify no ha arrancado aquí.'), 15000);
      const go = () => {
        this.p?.disconnect?.(); const p = this.p = new Spotify.Player({ name: 'Cristal', volume: this.vol, enableMediaSession: true, getOAuthToken: f => SPO.token().then(f, () => { }) }); this.act = false;
        p.addListener('ready', d => { clearTimeout(k); this.dev = d.device_id; ok(d.device_id); }); p.addListener('not_ready', () => { this.rdy = null; if (!this.stop) this.halt(); });
        p.addListener('player_state_changed', s => { if (this.mode !== 'aqui') return; if (!s) { if (this.fresh) return; const w = !this.stop && this.seen && !document.hidden; this.halt(); if (w) { this.fresh = true; this.at = this.pos; this.say('spother'); } return; } const c = s.track_window?.current_track; this.got(c?.linked_from?.uri || c?.uri, s.paused, s.position, s.duration || c?.duration_ms, s.loading, (s.track_window?.previous_tracks || []).some(x => x.uri === c?.uri)); });
        for (const [e, m] of [['initialization_error', 'Este navegador no puede reproducir Spotify aquí.'], ['authentication_error', 'Hay que volver a conectar Spotify.'], ['account_error', 'Este tipo de Premium no deja sonar aquí dentro.']]) p.addListener(e, () => { clearTimeout(k); if (this.p !== p) return; const acc = e === 'account_error'; bad(m, acc); if (!this.stop && !this.fresh) this.lost(m, { acc }); }); p.addListener('autoplay_failed', () => this.block()); p.addListener('playback_error', () => { if (!this.stop && !this.seen) this.lost('Spotify no ha podido reproducirla aquí.'); }); p.connect().then(y => y || bad('Spotify no ha aceptado este reproductor.'));
      };
      if (window.Spotify?.Player) return go(); window.onSpotifyWebPlaybackSDKReady = go; const s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; s.onerror = () => { clearTimeout(k); s.remove(); bad('No he podido cargar el reproductor de Spotify.'); }; document.head.append(s);
    });
  }
  /* la cuenta puede estar en varios móviles: solo se usa el que la persona ha elegido como suyo */
  async phone() { const d = ((await SPO.api('me/player/devices'))?.devices || []).filter(x => x.id && !x.is_restricted && x.name !== 'Cristal'), m = SPO.box('spd'), h = m && (d.find(x => x.id === m.id) || d.filter(x => x.name === m.name && x.type === m.type).length === 1 && d.find(x => x.name === m.name && x.type === m.type)); if (h) return h.id; throw Object.assign(Error('Elige tu móvil'), { pick: d, had: !!m }); }
  open(uris, at = 0) { if (!this.stop) this.quiet(); clearTimeout(this.tm); this.uris = uris; this.uri = uris[0] || ''; this.at = at; this.fresh = true; this.seen = false; this.dur = NaN; }
  quiet() { if (this.mode === 'aqui') this.p?.pause?.()?.catch?.(() => { }); else if (this.dev) SPO.api('me/player/pause', { method: 'PUT', q: { device_id: this.dev } }).catch(() => { }); }
  async play() {
    this.touch(); if (this.stop) { this.stop = false; this.say('play'); } this.say('waiting'); const u = this.uri, here = this.mode === 'aqui'; this.t0 = Date.now();
    try {
      const d = this.dev = here ? await this.here() : await this.phone(); if (this.stop || u !== this.uri) return; const f = this.fresh, body = f ? { uris: this.uris, position_ms: Math.round(this.at * 1000) } : undefined; if (f) { this.pos = this.at; this.fresh = false; } this.pAt = performance.now(); this.seen = false; clearTimeout(this.tm);
      if (here && !f) await this.p.resume(); else await SPO.api('me/player/play', { method: 'PUT', q: { device_id: d }, body }).catch(async e => { if (e.st !== 404) throw e; await new Promise(r => setTimeout(r, 900)); return SPO.api('me/player/play', { method: 'PUT', q: { device_id: d }, body }).catch(async e => { if (e.st !== 404 || !here || !body) throw e; this.p?.disconnect?.(); this.p = this.rdy = null; const n = this.dev = await this.here(); this.touch(); return SPO.api('me/player/play', { method: 'PUT', q: { device_id: n }, body }); }); });
      if (this.stop) return this.quiet(); this.tm = setTimeout(() => { if (!this.stop && !this.seen && u === this.uri) here ? this.block() : this.poll(); }, here ? 9000 : 1200); if (!here) this.loop();
    } catch (e) { if (u === this.uri) { this.fresh = true; this.lost(e.message, e); } }
  }
  pause() { clearTimeout(this.tm); this.pos = this.currentTime; const w = !this.stop; this.halt(); if (w && !this.fresh) this.quiet(); }
  halt() { if (!this.stop) { this.pos = this.currentTime; this.stop = true; this.say('pause'); } }
  lost(m, e) { clearTimeout(this.tm); this.halt(); this.fresh = true; this.at = this.pos || this.at; this.say('splost', { msg: m, acc: e?.acc, pick: e?.pick, had: e?.had, here: this.mode === 'aqui' }); }
  block() { clearTimeout(this.tm); this.act = false; this.halt(); this.say('spblock'); }
  bye() { this.pause(); this.p?.disconnect?.(); this.p = this.rdy = this.dev = null; this.fresh = true; }
  got(uri, paused, ms, dur, loading, past) {
    if (this.fresh || !uri) return; if (uri !== this.uri) { if (!this.uris.includes(uri)) { if (Date.now() - this.t0 < 5000) return; this.halt(); this.fresh = true; this.at = 0; return this.say('spother', { me: true }); } if (Date.now() - this.t0 < 2500 && !this.seen) return; this.uri = uri; this.dur = (dur || 0) / 1000; this.pos = ms / 1000; this.pAt = performance.now(); return this.say('spturn', { uri }); }
    const near = this.currentTime > (this.dur || 1e9) - 6; if (dur) this.dur = dur / 1000;
    if (paused) { if (!this.seen || loading) return; this.pos = ms / 1000; if (!this.stop && ms < 1500 && (past || near)) { this.pos = 0; this.stop = true; this.say('pause'); this.fresh = true; this.at = 0; return this.say('ended'); } return this.halt(); }
    this.pos = ms / 1000; this.pAt = performance.now(); const first = !this.seen; this.seen = true; clearTimeout(this.tm); if (this.stop) { this.stop = false; this.say('play'); if (this.mode === 'app') this.loop(); } if (first) { this.say('playing'); this.say('loadedmetadata'); }
  }
  /* al salir de la app el iPhone congela la página; al volver se comprueba qué sigue vivo y se continúa por donde iba */
  hide() { this.hid = this.currentTime; }
  async wake(want) {
    if (this.fresh) return; if (this.mode === 'app') { await this.poll(); this.hid = null; return; } const at = this.hid ?? this.pos; this.hid = null; if (!want && this.stop) return;
    const s = await Promise.race([Promise.resolve(this.p?.getCurrentState?.()).catch(() => null), new Promise(r => setTimeout(r, 2000, null))]); if (document.hidden || this.fresh) return;
    if (s && !s.paused) { this.pos = s.position / 1000; this.pAt = performance.now(); await new Promise(r => setTimeout(r, 1500)); const n = await Promise.resolve(this.p?.getCurrentState?.()).catch(() => null); if (document.hidden || this.stop || this.fresh || !n || n.paused || n.position !== s.position) return; await this.p.pause?.()?.catch?.(() => { }); this.p.resume?.()?.catch?.(() => { }); return; } this.halt(); this.pos = s ? s.position / 1000 : at; if (!s) { this.p?.disconnect?.(); this.p = this.rdy = this.dev = null; this.fresh = true; this.at = at; } if (want) this.play();
  }
  /* si la música ya sonaba en Spotify y Cristal se había cerrado, se vuelve a enganchar */
  async attach(find) {
    if (this.mode !== 'app' || !this.stop) return; const m = SPO.box('spd'); if (!m) return; let s; try { s = await SPO.api('me/player'); } catch { return; } if (!this.stop || !s?.item || !s.is_playing || s.device?.id !== m.id) return;
    const u = s.item.linked_from?.uri || s.item.uri, L = find(u); if (!L) return; Object.assign(this, { dev: m.id, uris: L, uri: u, fresh: false, seen: true, t0: 0, dur: s.item.duration_ms / 1000, pos: (s.progress_ms || 0) / 1000, pAt: performance.now(), stop: false }); this.say('play'); this.say('playing'); this.say('loadedmetadata'); this.loop();
  }
  loop() { clearInterval(this.pl); this.pl = setInterval(() => this.stop ? clearInterval(this.pl) : this.poll(), 3000); }
  async poll() { if (this.mode !== 'app' || this.fresh || document.hidden) return; const u = this.uri; let s; try { s = await SPO.api('me/player'); } catch { return; } if (u !== this.uri || this.fresh) return; if (!s?.item) { if (!this.stop && Date.now() - this.t0 > 6000) { if (!this.seen) return this.lost('La app de Spotify no responde.'); this.halt(); this.pos = this.hid ?? this.pos; this.fresh = true; this.at = this.pos; } return; } if (!this.stop && !this.seen && !s.is_playing && Date.now() - this.t0 > 6000) return this.lost('La app de Spotify no responde.'); if (s.device?.id !== this.dev) { if (Date.now() - this.t0 > 5000) { this.halt(); this.fresh = true; this.at = this.pos; this.say('spother'); } return; } this.got(s.item.linked_from?.uri || s.item.uri, !s.is_playing, s.progress_ms || 0, s.item.duration_ms); }
};
if (typeof document !== 'undefined') { for (const e of ['pointerup', 'keydown']) document.addEventListener(e, () => SPT.touch(), true); }
