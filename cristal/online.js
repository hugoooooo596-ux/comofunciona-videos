/* Todo lo que sale a internet: reconocer canciones (AudD), buscar originales y versiones (catálogos de Deezer y Apple)
   y música completa gratuita (Audius). Los resultados se tratan siempre como texto. */
const NET = {
  off: !!window.claude, cache: new Map, line: Promise.resolve(),
  get key() { try { return localStorage.getItem('cristal.audd') || ''; } catch { return ''; } }, set key(v) { try { v ? localStorage.setItem('cristal.audd', v) : localStorage.removeItem('cristal.audd'); } catch { } },
  https: u => typeof u === 'string' && /^https:\/\//.test(u) ? u : '',
  jsonp: (u, cb = 'callback') => new Promise((r, j) => { const n = 'cb' + Math.random().toString(36).slice(2), s = document.createElement('script'), end = f => v => { clearTimeout(t); delete window[n]; s.remove(); f(v); }, t = setTimeout(() => end(j)(Error('tiempo')), 9000); window[n] = end(r); s.onerror = () => end(j)(Error('red')); s.src = `${u}&${cb}=${n}`; document.head.append(s); }),
  async itunes(term, limit = 12) {
    const u = `https://itunes.apple.com/search?media=music&entity=song&country=ES&limit=${limit}&term=${encodeURIComponent(term)}`; if (this.cache.has(u)) return this.cache.get(u);
    /* Apple corta si llegan varias a la vez: van en fila */
    const run = this.line.then(async () => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r.json(); }); this.line = run.catch(() => { }).then(() => new Promise(r => setTimeout(r, 450))); const d = await run;
    const o = (d.results || []).filter(x => this.https(x.previewUrl)).map(x => ({ id: 'i-' + (+x.trackId || 0), xp: x.trackExplicitness === 'explicit', url: x.previewUrl, title: String(x.trackName || ''), artist: String(x.artistName || ''), album: String(x.collectionName || ''), dur: 30, full: (x.trackTimeMillis || 0) / 1000, year: String(x.releaseDate || '').slice(0, 4), art: this.https((x.artworkUrl100 || '').replace('100x100bb', '1000x1000bb')), th: this.https((x.artworkUrl100 || '').replace('100x100bb', '200x200bb')), apple: this.https(x.trackViewUrl), kind: 'm' })); this.cache.set(u, o); return o;
  },
  dzt(x) { return { id: 'z-' + (+x.id || 0), xp: !!x.explicit_lyrics, dz: +x.id || 0, url: this.https(x.preview), title: String(x.title || ''), artist: String(x.artist?.name || ''), album: String(x.album?.title || ''), dur: 30, full: +x.duration || 0, rank: +x.rank || 0, year: '', art: this.https(x.album?.cover_xl), th: this.https(x.album?.cover_medium), kind: 'm' }; },
  async deezer(term, limit = 12, from = 0) {
    const k = 'dz' + limit + '-' + from + term, c = this.cache.get(k); if (c && Date.now() - c.at < 6e5) return c.o; const d = await this.jsonp(`https://api.deezer.com/search?output=jsonp&limit=${limit}&index=${from}&q=${encodeURIComponent(term)}`); if (d.error) throw Error('deezer');
    const o = (d.data || []).filter(x => this.https(x.preview)).map(x => this.dzt(x)); this.cache.set(k, { o, at: Date.now() }); return o;
  },
  /* catálogo principal, con reserva si falla */
  songs(term, limit, from = 0) { if (SPO.on) return SPO.search(term, from || limit > 12 ? 20 : 10, from); return this.deezer(term, limit, from).catch(e => { if (from) throw e; return this.itunes(term, limit); }); },
  /* los fragmentos de Deezer caducan a los pocos minutos: se piden otra vez al ir a sonar */
  async fresh(t) { if (!t.dz) return t.src; const e = +/exp=(\d+)/.exec(t.src)?.[1] || 0; if (e && e * 1000 > Date.now() + 6e4) return t.src; try { return this.https((await this.jsonp(`https://api.deezer.com/track/${+t.dz}?output=jsonp`)).preview) || t.src; } catch { return t.src; } },
  /* canción a partir de un texto pegado: «Título | Artista», un enlace de Shazam o de Apple Music, o el nombre a secas */
  async read(s) {
    s = String(s || '').trim().slice(0, 600); if (!s) throw Error('No hay nada copiado. Detecta primero una canción con el iPhone.');
    const pick = x => ({ title: x.title, artist: x.artist, album: x.album, year: x.year, art: x.art, url: '', apple: x.apple || '' });
    const u = /https?:\/\/[^\s]+/i.exec(s)?.[0]; let q = s;
    if (u) {
      let L; try { L = new URL(u); } catch { } const h = L?.hostname || ''; if (!/(^|\.)(shazam|music\.apple|itunes\.apple)\.com$/.test(h)) throw Error('Ese enlace no dice qué canción es. Copia el de Shazam o el de Apple Music, o escribe el nombre.');
      const P = L.pathname.split('/').filter(Boolean), id = L.searchParams.get('i') || P.filter(x => /^\d{5,}$/.test(x)).pop();
      if (id) try { const r = await fetch(`https://itunes.apple.com/lookup?id=${id}&country=ES`); const x = r.ok && (await r.json()).results?.find(x => x.trackName); if (x) return { title: x.trackName, artist: x.artistName, album: x.collectionName || '', year: (x.releaseDate || '').slice(0, 4), art: this.https((x.artworkUrl100 || '').replace('100x100', '600x600')), url: '', apple: this.https(x.trackViewUrl) }; } catch { }
      let g = P.filter(x => !/^\d+$/.test(x) && x.length > 2 && !/^(song|track|album)$/.test(x)).pop() || ''; try { g = decodeURIComponent(g); } catch { } q = g.replace(/-/g, ' ');
    } else {
      const c = s.split(/\s*[|\n]\s*/).filter(Boolean), d = c.length > 1 ? c : s.split(/\s+[—–-]\s+/); if (d.length === 2 && d[0].length < 200 && d[1].length < 200) { const [title, artist] = d; const m = (await this.songs(`${artist} ${title}`, 5).catch(() => [])).find(x => this.nm(x.title) === this.nm(title)); return { ...(m ? pick(m) : { album: '', year: '', art: '', url: '', apple: '' }), title, artist }; }
      if (s.length > 160) throw Error('Lo que tienes copiado no parece una canción.');
    }
    const m = (await this.songs(q, 5).catch(() => { throw Error('No he podido conectar. Revisa tu internet.'); }))[0]; if (!m) throw Error('No encuentro esa canción. Prueba a escribir el título y el artista.'); return pick(m);
  },
  async audius(q, limit = 10) {
    const b = 'https://api.audius.co/v1/tracks/', u = `${b}search?query=${encodeURIComponent(q)}&app_name=Cristal`; if (this.cache.has(u)) return this.cache.get(u); const c = new AbortController, k = setTimeout(() => c.abort(), 6000); let d; try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error(r.status); d = await r.json(); } finally { clearTimeout(k); }
    const o = (d.data || []).filter(x => x && /^\w+$/.test(x.id) && x.is_streamable !== false && !x.is_stream_gated).slice(0, limit).map(x => ({ id: 'a-' + x.id, url: `${b}${x.id}/stream?app_name=Cristal`, title: String(x.title || ''), artist: String(x.user?.name || ''), album: '', dur: +x.duration || 0, art: this.https(x.artwork?.['1000x1000'] || x.artwork?.['480x480']), th: this.https(x.artwork?.['150x150']), kind: 'a' })); this.cache.set(u, o); return o;
  },
  VAR: /\b(sped[\s-]?up|speed(ed)?[\s-]?up|nightcore|slowed|reverb|tik[\s-]?tok|ultra slowed|super slowed|phonk|remix|edit|mashup)\b/i, FAKE: /karaoke|tribute|cover|instrumental|made famous|originally performed|workout|ringtone/i,
  bare: s => String(s).replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+.*$/, '').trim() || String(s), nm: s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim(),
  /* original y versiones aceleradas, lentas o remezcladas que suenan en TikTok */
  async versions(title, artist) {
    const t = this.bare(title), T = this.nm(t), a = this.bare(artist).split(/,|&| feat| ft/i)[0].trim(), A = this.nm(a), core = s => this.nm(String(s).replace(/[\(\[][^\)\]]*[\)\]]?/g, ' ').replace(/\s+-\s+.*$/, '')).replace(/\b(ultra|super|mega|sped|speed|up|slowed|reverb|nightcore|tik ?tok|version|ver|remix|edit|song|full|viral)\b/g, ' ').replace(/\s+/g, ' ').trim(), ok = x => { const n = core(x.title); return n === T || n === T + ' ' + A || n === A + ' ' + T; }, same = x => { const n = this.nm(x.artist); return n.includes(A) || A.includes(n); };
    const rs = await Promise.allSettled([this.songs(`${a} ${t}`, 25), this.songs(`${t} ${a} sped up`, 25), this.songs(`${t} sped up`, 25), this.songs(`${t} slowed`, 25), this.songs(`${t} tiktok`, 15)]); if (rs.every(r => r.status === 'rejected')) throw rs[0].reason;
    const all = [...new Map(rs.flatMap(r => r.value || []).filter(x => ok(x) && !this.FAKE.test(x.title + ' ' + x.artist + ' ' + x.album)).map(x => [x.id, x])).values()], ex = x => this.nm(x.title) === T ? 0 : 1, orig = all.filter(x => same(x) && !this.VAR.test(x.title)).sort((x, y) => ex(x) - ex(y) || (y.rank || 0) - (x.rank || 0) || ((x.year || '9') < (y.year || '9') ? -1 : 1))[0] || null;
    const kind = x => /sped|speed|nightcore/i.test(x.title) ? 0 : /tik/i.test(x.title) ? 1 : /slow|reverb/i.test(x.title) ? 2 : 9, rank = x => kind(x) + (same(x) ? 0 : 3), seen = new Set, tk = all.filter(x => this.VAR.test(x.title) && (kind(x) < 9 || same(x))).sort((x, y) => rank(x) - rank(y) || (y.rank || 0) - (x.rank || 0)).filter(x => { const k = this.nm(x.title + x.artist); x.other = !same(x); return !seen.has(k) && seen.add(k); }).slice(0, 7); return { orig, tk };
  },
  async recognize(blob) {
    const f = new FormData; f.append('api_token', this.key); f.append('return', 'apple_music,spotify'); f.append('market', 'es'); f.append('file', blob, 'muestra.wav'); let r; try { r = await fetch('https://api.audd.io/', { method: 'POST', body: f }); } catch { throw Error('Sin conexión con el detector. Revisa tu internet.'); }
    const d = await r.json().catch(() => ({})); if (d.status !== 'success') { const c = d.error?.error_code; throw Object.assign(Error(c === 900 || c === 901 ? (c === 900 ? 'La clave del detector no es correcta.' : 'Se han acabado las detecciones de tu clave.') : 'El detector no ha podido procesar el audio.'), { key: c === 900 || c === 901, soft: c === 300 || c === 700 }); }
    const x = d.result; if (!x) return null; const am = x.apple_music || {}, s = x.spotify || {}, art = this.https((am.artwork?.url || '').replace('{w}', 1000).replace('{h}', 1000)) || this.https(s.album?.images?.[0]?.url);
    return { title: String(x.title || ''), artist: String(x.artist || ''), album: String(x.album || ''), year: String(x.release_date || '').slice(0, 4), art, url: this.https(am.previews?.[0]?.url), apple: this.https(am.url), spotify: this.https(s.external_urls?.spotify), at: String(x.timecode || '') };
  },
  /* trozos de micrófono -> WAV mono de 22 kHz, que entienden todos los servicios */
  wav(ch, sr, sec = 12) {
    let n = ch.reduce((s, c) => s + c.length, 0), all = new Float32Array(n), i = 0; for (const c of ch) { all.set(c, i); i += c.length; } all = all.subarray(Math.max(0, n - sec * sr)); const k = sr / 22050, m = Math.floor(all.length / k), v = new DataView(new ArrayBuffer(44 + m * 2)), W = (o, s) => [...s].forEach((c, j) => v.setUint8(o + j, c.charCodeAt(0))); let pk = .02; for (const x of all) pk = Math.max(pk, Math.abs(x)); const g = Math.min(8, .9 / pk);
    W(0, 'RIFF'); v.setUint32(4, 36 + m * 2, true); W(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, m * 2, true);
    for (let j = 0; j < m; j++) { let s = 0, a = Math.floor(j * k), b = Math.max(a + 1, Math.floor((j + 1) * k)); for (let q = a; q < b; q++) s += all[q]; v.setInt16(44 + j * 2, Math.max(-1, Math.min(1, s / (b - a) * g)) * 32767, true); } return new Blob([v.buffer], { type: 'audio/wav' });
  },
  links: t => { const q = encodeURIComponent(`${t.artist} ${t.title}`.trim()); return [['Spotify', t.spotify || `https://open.spotify.com/search/${q}`], ['YouTube Music', `https://music.youtube.com/search?q=${q}`], ['Apple Music', t.apple || `https://music.apple.com/es/search?term=${q}`], ['TikTok', `https://www.tiktok.com/search?q=${q}`]]; },
};
