/* Iconos, temas, paletas, canciones de prueba y carátulas generadas. */
const IC = {
  home: '<path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V7A2.5 2.5 0 0 0 13 4.500H7A2.500 2.500 0 0 0 4.500 7v6A2.500 2.500 0 0 0 7 15.500h1.500"/>',
  lib: '<path d="M5 4.5v15M10 4.5v15M14.5 5l4.6 14.2"/>', brush: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', folder: '<path d="M3.5 7A1.8 1.8 0 0 1 5.300 5.200h3.900l2.300 2.600h7.200A1.8 1.8 0 0 1 20.500 9.600v7.600a1.800 1.800 0 0 1-1.800 1.800H5.300a1.800 1.800 0 0 1-1.800-1.800z"/>',
  heart: '<path d="M12 19.8S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300c0 5.700-8 10.500-8 10.500z"/>', shuffle: '<path d="M3.500 7h3c4.500 0 6 10 10.500 10h3M3.500 17h3c1.700 0 2.900-1.400 3.900-3.100M13 9.500C14 8 15.200 7 17 7h3M17.800 4.500 20.300 7l-2.500 2.500M17.800 14.500l2.500 2.500-2.500 2.500"/>',
  prev: '<path class="f" d="M18.500 6.300v11.400a1 1 0 0 1-1.600.8L9 12.800v4.700a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4.700l7.900-5.700a1 1 0 0 1 1.600.8z"/>', next: '<path class="f" d="M5.500 6.300v11.400a1 1 0 0 0 1.600.8l7.900-5.700v4.700a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-11a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1v4.700L7.100 5.500a1 1 0 0 0-1.600.8z"/>',
  play: '<path class="f" d="M7.500 5.200v13.600a1.200 1.200 0 0 0 1.850 1l10.400-6.800a1.200 1.200 0 0 0 0-2L9.350 4.200a1.200 1.200 0 0 0-1.850 1z"/>', pause: '<rect class="f" x="6" y="4.800" width="4.300" height="14.400" rx="1.400"/><rect class="f" x="13.700" y="4.800" width="4.300" height="14.400" rx="1.400"/>',
  repeat: '<path d="M4 11V9.500A3 3 0 0 1 7 6.500h12.500M17 4l2.500 2.500L17 9M20 13v1.500a3 3 0 0 1-3 3H4.500M7 20l-2.500-2.500L7 15"/>', repeat1: '<path d="M4 11V9.500A3 3 0 0 1 7 6.500h12.500M17 4l2.500 2.500L17 9M20 13v1.500a3 3 0 0 1-3 3H4.500M7 20l-2.500-2.500L7 15M11 10.800l1.400-.8v4.300"/>',
  vol: '<path d="M4 9.500v5h3.200L12 18.500v-13L7.200 9.500zM15.500 9.200a4 4 0 0 1 0 5.600M18 6.500a7.800 7.800 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.200L12 18.500v-13L7.200 9.500zM16 9.800l4.500 4.500M20.500 9.800 16 14.300"/>',
  queue: '<path d="M4 6.500h16M4 12h10M4 17.500h7M16.500 13.500v6l4.500-3z"/>', lyrics: '<path d="M4.500 5h15v11h-8l-4 3.500V16h-3zM8.500 9h7M8.500 12h4.500"/>', eq: '<path d="M6 4v5M6 14v6M12 4v9M12 18v2M18 4v2M18 11v9M3.800 11.500h4.400M9.800 15.500h4.400M15.800 8.500h4.400"/>',
  expand: '<path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6"/>', down: '<path d="m6 9.500 6 6 6-6"/>', right: '<path d="m9.500 6 6 6-6 6"/>', back: '<path d="m14.500 6-6 6 6 6"/>', more: '<circle class="f" cx="5.500" cy="12" r="1.700"/><circle class="f" cx="12" cy="12" r="1.700"/><circle class="f" cx="18.500" cy="12" r="1.700"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', upload: '<path d="M12 15.500V4.500M7.500 8.500 12 4.500l4.500 4M4.500 15.500v2.500a1.500 1.500 0 0 0 1.500 1.500h12a1.500 1.500 0 0 0 1.500-1.500v-2.500"/>', undo: '<path d="M8.500 5 4.500 9l4 4M5 9h9a5 5 0 0 1 0 10h-4"/>',
  dice: '<rect x="4.500" y="4.500" width="15" height="15" rx="4"/><circle class="f" cx="9" cy="9" r="1.300"/><circle class="f" cx="15" cy="15" r="1.300"/><circle class="f" cx="15" cy="9" r="1.300"/><circle class="f" cx="9" cy="15" r="1.300"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', trash: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.300 11v5M13.700 11v5"/>',
  edit: '<path d="M5 19l.8-3.600L16 5.200a1.800 1.800 0 0 1 2.600 0l.2.200a1.800 1.800 0 0 1 0 2.600L8.600 18.200z"/>', grip: '<circle class="f" cx="9" cy="7" r="1.400"/><circle class="f" cx="15" cy="7" r="1.400"/><circle class="f" cx="9" cy="12" r="1.400"/><circle class="f" cx="15" cy="12" r="1.400"/><circle class="f" cx="9" cy="17" r="1.400"/><circle class="f" cx="15" cy="17" r="1.400"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.500"/><path d="m5 17 5-4 3 2.200 3-2.700 3.500 3"/>', user: '<circle cx="12" cy="8.500" r="3.700"/><path d="M5 19.500c.8-3.500 3.500-5 7-5s6.200 1.500 7 5"/>', disc: '<rect x="4" y="8" width="12" height="12" rx="2.500"/><path d="M8 4.500h9.500a2.500 2.500 0 0 1 2.500 2.500v9"/>', move: '<path d="M4 12h12M12 7.500l4.500 4.500-4.500 4.500M20 5v14"/>', minus: '<path d="M5 12h14"/>',
  scan: '<path d="M4 10v4M8 7v10M12 3.500v17M16 7v10M20 10v4"/>', ext: '<path d="M10 5.500H6.500A1.500 1.500 0 0 0 5 7v10.500A1.500 1.500 0 0 0 6.500 19H17a1.500 1.500 0 0 0 1.500-1.500V14M14 5h5v5M19 5l-8 8"/>', save: '<path d="M7 4.500h10a1 1 0 0 1 1 1v14l-6-4.300-6 4.300v-14a1 1 0 0 1 1-1z"/>', film: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="M10 9.200v5.600l4.600-2.800z"/>', globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.500 2.300 3.600 5 3.600 8s-1.100 5.700-3.600 8c-2.500-2.300-3.600-5-3.600-8S9.500 6.300 12 4z"/>',
  nexti: '<path d="M4 6.500h10M4 12h10M4 17.500h6M17 8v8M14 13l3 3 3-3"/>', up: '<path d="M12 19V5M6.500 10.500 12 5l5.500 5.500"/>', dn: '<path d="M12 5v14M6.500 13.500 12 19l5.500-5.500"/>', list: '<path d="M9 7h11M9 12h11M9 17h11M4.500 7h.01M4.500 12h.01M4.500 17h.01"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

const THEMES = [
  { n: 'Galaxia roja', scene: 'galaxia', accent: '#e50914' },
  { n: 'Galaxia blanca', scene: 'galaxia', pal: ['#ffffff', '#6d7480', '#000000'], accent: '#ffffff' },
  { n: 'Galaxia azul', scene: 'galaxia', pal: ['#e6f2ff', '#1263e6', '#000000'], accent: '#3d8bff' },
  { n: 'Eclipse', scene: 'acanalado', pal: ['#e01020', '#3a0508', '#000000'], accent: '#e50914' },
  { n: 'Seda negra', scene: 'seda', pal: ['#ff3b3f', '#5a060c', '#000000'], accent: '#e50914' },
  { n: 'Brasa', scene: 'acanalado', accent: '#ffb199' },
  { n: 'Terciopelo', scene: 'seda', accent: '#ffc2c4', rad: 28, font: 'Outfit', viz: 'aura' },
  { n: 'Tarde de lluvia', scene: 'lluvia', accent: '#ffc79c', blur: 34, viz: 'wave' },
  { n: 'Norte', scene: 'aurora', accent: '#9af0d2', viz: 'wave' },
  { n: 'Marea alta', scene: 'oceano', accent: '#ffe2c4', font: 'Newsreader', rad: 16, viz: 'wave' },
  { n: 'Hora dorada', scene: 'dunas', accent: '#ffd6ad', dim: .28, tint: .5, viz: 'aura' },
  { n: 'Azotea', scene: 'ciudad', accent: '#ffd9a0', font: 'Space Grotesk', viz: 'bars' },
  { n: 'Órbita', scene: 'nebulosa', accent: '#b9d6ff', font: 'Space Grotesk', viz: 'aura' },
  { n: 'Papel y tinta', scene: 'tinta', accent: '#f4ede4', font: 'Newsreader', rad: 10, cover: 'square', viz: 'none' },
  { n: 'Lava', scene: 'lava', accent: '#ffb37a', font: 'Unbounded', rad: 32, viz: 'dots' },
  { n: 'Claro del bosque', scene: 'luciernagas', accent: '#ffe9a8', font: 'Nunito', rad: 26, viz: 'dots' },
  { n: 'Refugio', scene: 'nieve', accent: '#e8f1ff', dim: .3, tint: .5, font: 'Nunito', viz: 'dots' },
  { n: 'Grafito', scene: 'acanalado', pal: ['#c9ced6', '#4b5058', '#0b0c0f'], accent: '#ffffff', font: 'DM Mono', rad: 8, cover: 'square', viz: 'bars' },
  { n: 'Lima', scene: 'seda', pal: ['#e9ffb0', '#6b8f1e', '#0d1405'], accent: '#d9ff7a', font: 'Outfit', viz: 'bars' },
];
const BASE = { speed: 1, react: .6, dim: .12, bgblur: 0, pan: true, media: null, blur: 22, tint: .5, rad: 22, shine: .5, font: 'Figtree', fs: 1, dens: 'normal', side: 'left', bar: 'card', cover: 'live', viz: 'aura', covers: 'tema', panel: 'open' };
const PALS = [['#ffe9e4', '#e01020', '#000000'], ['#ff3b3f', '#5a060c', '#000000'], ['#ff5a3c', '#8a1538', '#14060d'], ['#ffd1a6', '#e0633f', '#2b0d12'], ['#ffe08a', '#c98a1b', '#1b1204'], ['#9af0d2', '#1d7a68', '#04120f'], ['#8fd8ff', '#2467a8', '#05101f'], ['#c9d8ff', '#5566b8', '#0c0e24'], ['#ffb3d1', '#b0357a', '#1c0716'], ['#f3f3f3', '#6d7078', '#0b0c0f'], ['#ff8a6b', '#2f6fb0', '#05060f'], ['#d9ff7a', '#2f7d6b', '#071312'], ['#ffd9a0', '#c2536b', '#101326'], ['#f4ede4', '#2c8c99', '#081a20']];
const ACCS = ['#e50914', '#ff4d4f', '#ffffff', '#ffb199', '#ff8a7a', '#ffc2c4', '#ff9fc6', '#ffd6ad', '#ffe08a', '#d9ff7a', '#9af0d2', '#8fe3ff', '#b9d6ff', '#cfc6ff'];
const FONTS = ['Figtree', 'Outfit', 'Space Grotesk', 'Nunito', 'Newsreader', 'Unbounded', 'DM Mono', 'system-ui'];

const DEMO = [
  ['luz-baja', 'Luz baja', 'Costa Lenta', 'Sobremesa', 67.2], ['kilometro-cero', 'Kilómetro cero', 'Motel Sur', 'Carretera secundaria', 67.6], ['marea', 'Marea', 'Nácar', 'Aguas interiores', 76],
  ['ultima-planta', 'Última planta', 'Motel Sur', 'Carretera secundaria', 69.9], ['vidriera', 'Vidriera', 'Nácar', 'Aguas interiores', 52], ['primera-nieve', 'Primera nieve', 'Costa Lenta', 'Sobremesa', 70.4],
].map(([f, title, artist, album, dur], i) => ({ id: 'd-' + f, src: `demo/${f}.mp3`, art: `demo/${f}.jpg`, title, artist, album, dur, added: 1767000000000 - i * 6e7, plays: 0, last: 0, fav: i === 0 || i === 4, demo: true }));
const SEED = {
  lists: [
    { id: 'l1', name: 'Para concentrarse', desc: 'Sin letra y sin sobresaltos.', tracks: ['d-luz-baja', 'd-vidriera', 'd-marea', 'd-primera-nieve'], folder: 'f1', seed: 41 },
    { id: 'l2', name: 'Antes de dormir', desc: '', tracks: ['d-marea', 'd-primera-nieve'], folder: 'f1', seed: 5 },
    { id: 'l3', name: 'Conducir de noche', desc: 'Ventanillas bajadas.', tracks: ['d-kilometro-cero', 'd-ultima-planta', 'd-luz-baja'], folder: null, seed: 88 },
  ], folders: [{ id: 'f1', name: 'Tranquilo', open: true }],
};

/* Carátula generada: mismo texto, misma imagen. */
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
const CP = [['#f26b4e', '#ffd3b0', '#3a0f1e'], ['#e9e2d6', '#d2452f', '#1c2b3a'], ['#1f4e5f', '#f2b880', '#0b1d26'], ['#f3c14b', '#e4572e', '#29335c'], ['#b8d8d8', '#ee6352', '#14342b'], ['#7a1e3a', '#f7a29a', '#22070f'], ['#2a6f97', '#cfe8ef', '#0a2233'], ['#f7d6d0', '#8c2f5d', '#2a0c23'], ['#d8e2dc', '#5a7d5a', '#17251a'], ['#ff9e6d', '#33658a', '#10202e']];
let covC = {}, CPX = CP, covKey = '';
/* «Del tema»: las caratulas generadas usan negro, blanco y el color principal */
function coverMode(mode, acc) {
  const k = mode + acc; if (k === covKey) return false; covKey = k; covC = {};
  const n = parseInt(acc.slice(1), 16), m = f => '#' + [n >> 16, n >> 8 & 255, n & 255].map(x => Math.round(x * f).toString(16).padStart(2, '0')).join(''), d = m(.45), e = m(.2);
CPX = mode === 'color' ? CP : [[acc, '#ffffff', '#050506'], [d, acc, '#020203'], ['#d9d9de', acc, '#060607'], [m(.72), '#ffd9d6', '#08080a'], ['#4a4a50', '#f4f4f6', '#030304'], [acc, d, '#0b0b0d']]; return true;
}
function gen(seed) {
  if (covC[seed]) return covC[seed];
  const h = hash(seed), [a, b, c] = CPX[h % CPX.length], k = (h >>> 5) % 7, v = (h >>> 12) % 40, r = (h >>> 9) % 360, up = (h >>> 17) % 2;
  const rad = (id, st, x = 50, y = 50, q = 50) => `<radialGradient id="${id}" cx="${x}%" cy="${y}%" r="${q}%">${st.map(([o, col, al = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${al}"/>`).join('')}</radialGradient>`, lin = (id, st, t = 0) => `<linearGradient id="${id}" gradientTransform="rotate(${t} .5 .5)">${st.map(([o, col, al = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${al}"/>`).join('')}</linearGradient>`, full = f => `<rect width="200" height="200" fill="${f}"/>`;
  const P = [
    /* eclipse */ () => rad('g', [[.5, a, 0], [.62, a, .1], [.7, a, .95], [.725, b], [.75, a, .8], [.86, a, .22], [1, a, 0]]) + rad('w', [[0, a, .5], [1, a, 0]], 50, 110, 80) + full(c) + full('url(#w)') + `<circle cx="100" cy="${90 + v / 3}" r="92" fill="url(#g)"/>`,
    /* esfera de vidrio */ () => rad('g', [[0, '#fff'], [.13, b], [.42, a], [.8, c], [.93, a, .9], [1, b]], 34, 26, 78) + rad('w', [[0, a, .55], [1, a, 0]]) + full(c) + `<circle cx="100" cy="112" r="98" fill="url(#w)"/><circle cx="100" cy="${98 + v / 4}" r="54" fill="url(#g)"/>`,
    /* vidrio acanalado */ () => rad('w', [[0, b], [.32, a], [1, a, 0]], 30 + v, 40 + v / 2, 58) + lin('l', [[0, '#000', .75], [.7, '#000', .06], [.92, '#fff', .32], [1, '#000', .5]]) + full(c) + [...Array(10)].map((_, i) => `<svg x="${i * 20}" width="20" height="200" viewBox="${i * 14 + 16} 0 34 200" preserveAspectRatio="none">${full('url(#w)')}</svg><rect x="${i * 20}" width="20" height="200" fill="url(#l)"/>`).join(''),
    /* seda */ () => lin('g', [[0, b, .95], [.18, a], [.6, c], [1, a, .5]], 90) + full(c) + `<g transform="rotate(${r % 50 - 25} 100 100)">` + [...Array(7)].map((_, i) => `<path d="M-60 ${i * 32 - 34 + v / 3}C10 ${i * 32 - 90} 70 ${i * 32 + 60} 140 ${i * 32 - 20}S250 ${i * 32 - 50} 270 ${i * 32 + 10}V280H-60z" fill="url(#g)" opacity=".86"/>`).join('') + '</g>',
    /* haces */ () => lin('g', [[0, a, 0], [.5, a, .9], [.56, b], [.62, a, .7], [1, a, 0]]) + rad('w', [[0, a, .4], [1, a, 0]], 50, 0, 90) + full(c) + full('url(#w)') + `<g transform="rotate(${r % 70 - 35} 100 100)">` + [0, 1, 2, 3, 4].map(i => `<rect x="${i * 42 - 20 + (h >>> i * 3) % 24}" y="-80" width="${8 + (h >>> i * 4) % 30}" height="360" fill="url(#g)" opacity="${.35 + (h >>> i * 5) % 60 / 100}"/>`).join('') + '</g>',
    /* horizonte */ () => rad('g', [[0, b], [.2, a], [1, a, 0]]) + lin('l', [[0, a, 0], [.5, b], [1, a, 0]]) + full(c) + `<ellipse cx="100" cy="126" rx="${120 + v}" ry="78" fill="url(#g)"/><path d="M0 126h200v74H0z" fill="${c}"/>` + [...Array(9)].map((_, i) => `<rect x="${i * 5 + (h >>> i * 2) % 16}" y="${127 + i * i * .9}" width="${190 - i * 13 - (h >>> i) % 20}" height="${.8 + i * .28}" fill="url(#l)" opacity="${.95 - i * .095}"/>`).join(''),
    /* aurora */ () => rad('g', [[0, a], [1, a, 0]]) + rad('w', [[0, b, .9], [1, b, 0]]) + rad('k', [[0, c], [.5, c, .8], [1, c, 0]]) + full(c) + `<circle cx="${40 + v}" cy="${up ? 40 : 160}" r="120" fill="url(#g)"/><circle cx="${170 - v}" cy="${up ? 150 : 40}" r="78" fill="url(#w)" opacity=".7"/><circle cx="${90 + v}" cy="104" r="92" fill="url(#k)"/>`,
    /* corazón */ () => rad('g', [[0, '#fff'], [.22, b], [.6, a], [1, d0(a)]], 34, 24, 90) + rad('w', [[0, a, .7], [1, a, 0]]) + full(c) + full('url(#w)') + `<path d="M100 158S42 122 42 80a30 30 0 0 1 58-12 30 30 0 0 1 58 12c0 42-58 78-58 78z" fill="url(#g)"/>`,
  ];
  return covC[seed] = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 200 200">${P[seed === 'corazon' ? 7 : k]()}</svg>`);
}
const d0 = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .4).toString(16).padStart(2, '0')).join('');
