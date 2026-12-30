/* Lee título, artista, álbum, letra y carátula de MP3 (ID3v2), M4A/MP4 y FLAC. */
async function readTags(f) {
  const out = {}, buf = async (a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer());
  const txt = (e, b) => new TextDecoder(['windows-1252', 'utf-16', 'utf-16be', 'utf-8'][e] || 'utf-8').decode(b).replace(/\0+$/, '').trim();
  const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, str = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
  const img = (b, t) => { if (b.length > 100) out.cover = new Blob([b], { type: t || (b[0] === 0x89 ? 'image/png' : 'image/jpeg') }); };
  try {
    const h = await buf(0, 16);
    if (str(h, 0, 3) === 'ID3') {
      const syn = (b, i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3], v = h[3], end = Math.min(syn(h, 6) + 10, 2e7), b = await buf(0, end), old = v === 2;
      let p = 10; if (h[5] & 64) p += v === 4 ? syn(b, 10) : u32(b, 10) + 4;
      while (p < b.length - 10 && b[p]) {
        const id = str(b, p, old ? 3 : 4), n = old ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5] : v === 4 ? syn(b, p + 4) : u32(b, p + 4), s = p + (old ? 6 : 10), d = b.subarray(s, s + n), e = d[0];
        if (n <= 0 || s + n > b.length) break; p = s + n;
        const skip = (i, w) => { if (w) { while (i < d.length && (d[i] || d[i + 1])) i += 2; return i + 2; } while (i < d.length && d[i]) i++; return i + 1; };
        const wide = e === 1 || e === 2;
        if (/^T(IT2|T2)$/.test(id)) out.title = txt(e, d.subarray(1)); else if (/^TP(E1|1)$/.test(id)) out.artist = txt(e, d.subarray(1)).replace(/\0/g, ', '); else if (/^TAL(B)?$/.test(id)) out.album = txt(e, d.subarray(1));
        else if (/^U(SLT|LT)$/.test(id)) out.ly = txt(e, d.subarray(skip(4, wide)));
        else if (id === 'APIC') { const m = skip(1, false); img(d.slice(skip(m + 1, wide)), str(d, 1, m - 2)); } else if (id === 'PIC') img(d.slice(skip(5, wide)));
      }
    } else if (str(h, 0, 4) === 'fLaC') {
      let p = 4, last = false;
      while (!last && p < f.size) {
        const q = await buf(p, p + 4), t = q[0] & 127, n = (q[1] << 16) | (q[2] << 8) | q[3]; last = !!(q[0] & 128); p += 4;
        if (t === 4) { const b = await buf(p, p + n), v = new DataView(b.buffer), U = i => v.getUint32(i, true); let i = 4 + U(0), c = U(i); i += 4; while (c--) { const l = U(i), s = txt(3, b.subarray(i + 4, i + 4 + l)), k = s.slice(0, s.indexOf('=')).toUpperCase(), x = s.slice(s.indexOf('=') + 1); i += 4 + l; if (k === 'TITLE') out.title = x; if (k === 'ARTIST') out.artist = x; if (k === 'ALBUM') out.album = x; if (k === 'LYRICS') out.ly = x; } }
        if (t === 6) { const b = await buf(p, p + n); let i = 4, l = u32(b, i); const m = str(b, i + 4, l); i += 4 + l; l = u32(b, i); i += 4 + l + 16; l = u32(b, i); img(b.slice(i + 4, i + 4 + l), m); }
        p += n;
      }
    } else if (str(h, 4, 4) === 'ftyp') {
      let p = 0, moov;
      while (p < f.size) { const q = await buf(p, p + 16); let n = u32(q, 0); if (n === 1) n = u32(q, 8) * 2 ** 32 + u32(q, 12); if (!n) n = f.size - p; if (n < 8) break; if (str(q, 4, 4) === 'moov') { moov = await buf(p + 8, p + n); break; } p += n; }
      const kids = (b, fn) => { let i = 0; while (i + 8 <= b.length) { const n = u32(b, i); if (n < 8) break; fn(str(b, i + 4, 4), b.subarray(i + 8, i + n)); i += n; } };
      if (moov) kids(moov, (t, b) => t === 'udta' && kids(b, (t, b) => t === 'meta' && kids(b.subarray(4), (t, b) => t === 'ilst' && kids(b, (k, b) => {
        const v = b.subarray(16); if (k === '\xa9nam') out.title = txt(3, v); if (k === '\xa9ART') out.artist = txt(3, v); if (k === '\xa9alb') out.album = txt(3, v); if (k === '\xa9lyr') out.ly = txt(3, v); if (k === 'covr') img(v.slice());
      }))));
    }
  } catch (e) { console.warn('Etiquetas ilegibles', f.name, e); }
  if (!out.title) { const n = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' '), m = n.match(/^(?:\d+[\s.-]+)?(.+?)\s+-\s+(.+)$/); out.title = m ? m[2] : n; if (m && !out.artist) out.artist = m[1]; }
  return out;
}
