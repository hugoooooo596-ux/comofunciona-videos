/* Todo lo que sale a internet: reconocer canciones (AudD), buscar originales y versiones (catálogo de Apple)
   y música completa gratuita (Audius). Los resultados se tratan siempre como texto. */
const NET = {
  off: !!window.claude, cache: new Map,
  get key() { try { return localStorage.getItem('cristal.audd') || ''; } catch { return ''; } }, set key(v) { try { v ? localStorage.setItem('cristal.audd', v) : localStorage.removeItem('cristal.audd'); } catch { } },
  https: u => typeof u === 'string' && /^https:\/\//.test(u) ? u : '',
  jsonp: (u, cb = 'callback') => new Promise((r, j) => { const n = 'cb' + Math.random().toString(36).slice(2), s = document.createElement('script'), end = f => v => { clearTimeout(t); delete window[n]; s.remove(); f(v); }, t = setTimeout(() => end(j)(Error('tiempo')), 9000); window[n] = end(r); s.onerror = () => end(j)(Error('red')); s.src = `${u}&${cb}=${n}`; document.head.append(s); }),
  async itunes(term, limit = 12) {
    const u = `https://itunes.apple.com/search?media=music&entity=song&country=ES&limit=${limit}&term=${encodeURIComponent(term)}`; if (this.cache.has(u)) return this.cache.get(u);
    let d; try { const r = await fetch(u); if (!r.ok) throw Error(r.status); d = await r.json(); } catch { d = await this.jsonp(u); }
    const o = (d.results || []).filter(x => this.https(x.previewUrl)).map(x => ({ id: 'i-' + (+x.trackId || 0), url: x.previewUrl, title: String(x.trackName || ''), artist: String(x.artistName || ''), album: String(x.collectionName || ''), dur: 30, full: (x.trackTimeMillis || 0) / 1000, year: String(x.releaseDate || '').slice(0, 4), art: this.https((x.artworkUrl100 || '').replace('100x100bb', '1000x1000bb')), th: this.https((x.artworkUrl100 || '').replace('100x100bb', '200x200bb')), apple: this.https(x.trackViewUrl), kind: 'm' })); this.cache.set(u, o); return o;
  },
  async audius(q, limit = 10) {
    const b = 'https://api.audius.co/v1/tracks/', u = `${b}search?query=${encodeURIComponent(q)}&app_name=Cristal`; if (this.cache.has(u)) return this.cache.get(u); const r = await fetch(u); if (!r.ok) throw Error(r.status); const d = await r.json();
    const o = (d.data || []).filter(x => x && /^\w+$/.test(x.id) && x.is_streamable !== false && !x.is_stream_gated).slice(0, limit).map(x => ({ id: 'a-' + x.id, url: `${b}${x.id}/stream?app_name=Cristal`, title: String(x.title || ''), artist: String(x.user?.name || ''), album: '', dur: +x.duration || 0, art: this.https(x.artwork?.['1000x1000'] || x.artwork?.['480x480']), th: this.https(x.artwork?.['150x150']), kind: 'a' })); this.cache.set(u, o); return o;
  },
  VAR: /\b(sped[\s-]?up|speed(ed)?[\s-]?up|nightcore|slowed|reverb|tik[\s-]?tok|ultra slowed|super slowed|phonk|remix|edit|mashup)\b/i, FAKE: /karaoke|tribute|cover|instrumental|made famous|originally performed|workout|ringtone/i,
  bare: s => String(s).replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+.*$/, '').trim() || String(s), nm: s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim(),
  /* original y versiones aceleradas, lentas o remezcladas que suenan en TikTok */
  async versions(title, artist) {
    const t = this.bare(title), T = this.nm(t), a = this.bare(artist).split(/,|&| feat| ft/i)[0].trim(), A = this.nm(a), ok = x => { const n = this.nm(x.title); return n.includes(T) || T.includes(n); }, same = x => { const n = this.nm(x.artist); return n.includes(A) || A.includes(n); };
    const rs = await Promise.allSettled([this.itunes(`${a} ${t}`, 25), this.itunes(`${t} sped up`, 25), this.itunes(`${t} slowed`, 15), this.itunes(`${t} tiktok`, 15)]); if (rs.every(r => r.status === 'rejected')) throw rs[0].reason;
    const all = [...new Map(rs.flatMap(r => r.value || []).filter(x => ok(x) && !this.FAKE.test(x.title + x.artist + x.album)).map(x => [x.id, x])).values()], orig = all.filter(x => same(x) && !this.VAR.test(x.title)).sort((x, y) => (x.year || '9') < (y.year || '9') ? -1 : 1)[0] || null;
    const rank = x => (same(x) ? 0 : 4) + (/sped|speed|nightcore/i.test(x.title) ? 0 : /tik/i.test(x.title) ? 1 : /slow/i.test(x.title) ? 2 : 3), seen = new Set, tk = all.filter(x => this.VAR.test(x.title)).sort((x, y) => rank(x) - rank(y)).filter(x => { const k = this.nm(x.title + x.artist); return !seen.has(k) && seen.add(k); }).slice(0, 6); return { orig, tk };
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
