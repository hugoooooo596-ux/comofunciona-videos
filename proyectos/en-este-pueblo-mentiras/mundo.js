// Mundo: texturas, materiales, edificios y decorado de la plaza.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const FONT = '"Fredoka"';

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- texturas de canvas ----------
export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

function speckle(g, w, h, amt, seed, size = 2, density = 30) {
  const r = mulberry32(seed);
  for (let i = 0; i < (w * h) / density; i++) {
    const v = (r() - 0.5) * amt;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(r() * w, r() * h, size, size);
  }
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  if (f >= 0) c.lerp(new THREE.Color('#ffffff'), f); else c.lerp(new THREE.Color('#000000'), -f);
  return '#' + c.getHexString();
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export const TEX = {};
export function buildTextures() {
  TEX.cobble = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7d7468'; g.fillRect(0, 0, w, h);
    const r = mulberry32(11);
    const pal = ['#b9ad9c', '#ab9f8c', '#c6baa7', '#a0937f', '#b3a48f', '#bfb39f'];
    const rows = 10, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      let x = j % 2 ? -rh * 0.5 : 0;
      while (x < w) {
        const sw = rh * (0.9 + r() * 0.6);
        g.fillStyle = pal[Math.floor(r() * pal.length)];
        rrect(g, x + 3, j * rh + 3, sw - 6, rh - 6, 10); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.10)';
        rrect(g, x + 6, j * rh + 5, sw - 14, (rh - 10) * 0.45, 8); g.fill();
        x += sw;
      }
    }
    speckle(g, w, h, 0.18, 3);
  }, { repeat: [12, 11] });

  TEX.grass = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c9a3c'; g.fillRect(0, 0, w, h);
    const r = mulberry32(5);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(40,90,25,0.35)' : 'rgba(150,200,90,0.25)';
      g.fillRect(r() * w, r() * h, 2, 5);
    }
  }, { repeat: [60, 60] });

  TEX.asphalt = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4a4b4f'; g.fillRect(0, 0, w, h); speckle(g, w, h, 0.25, 8, 2, 8);
  }, { repeat: [40, 3] });

  TEX.pavement = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b8b2a8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    speckle(g, w, h, 0.12, 9);
  }, { repeat: [40, 2] });

  TEX.roof = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a4428'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) {
      const x = i * 32 + (j % 2) * 16 - 16, y = j * 32;
      g.fillStyle = j % 3 ? '#b5532f' : '#a94d2c';
      g.beginPath(); g.arc(x + 16, y + 10, 16, 0, Math.PI); g.lineTo(x, y + 30); g.lineTo(x + 32, y + 30); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 16, y + 10, 16, 0, Math.PI); g.stroke();
    }
  });

  TEX.wood = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#7a4b2a'; g.fillRect(0, 0, w, h);
    const r = mulberry32(21);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#86542f' : '#7b4a28'; g.fillRect(i * 32, 0, 30, h);
      g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = 1.5;
      for (let k = 0; k < 5; k++) { const x = i * 32 + 4 + r() * 22; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.6, x + 2, h); g.stroke(); }
    }
  });

  TEX.block = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f08a2c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb25e'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h);
    g.fillStyle = '#c4621a'; g.fillRect(0, h - 10, w, 10); g.fillRect(w - 10, 0, 10, h);
    speckle(g, w, h, 0.10, 4);
  });
}

export function texRep(t, rx, ry) {
  const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c;
}

export function plasterTex(color, seed) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 0.10, seed, 3, 12);
    const r = mulberry32(seed + 1);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.03})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 50, 20 + r() * 40, 0, 0, 7); g.fill();
    }
  });
}

export function brickTex(color, seed) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = shade(color, -0.45); g.fillRect(0, 0, w, h);
    const r = mulberry32(seed);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
      const x = i * 64 + (j % 2) * 32;
      g.fillStyle = shade(color, (r() - 0.5) * 0.25);
      g.fillRect(x + 2, j * 32 + 2, 60, 28);
    }
    speckle(g, w, h, 0.12, seed + 2);
  });
}

export function signTex(text, { bg = '#2b2b2b', fg = '#ffffff', w = 1024, h = 256, size = 150, border = '#f2d27a', sub = null } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = border; rrect(g, 0, 0, w, h, 34); g.fill();
    g.fillStyle = bg; rrect(g, 14, 14, w - 28, h - 28, 26); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${size}px ${FONT}`;
    let s = size;
    while (g.measureText(text).width > w - 80 && s > 20) { s -= 4; g.font = `700 ${s}px ${FONT}`; }
    g.fillText(text, w / 2, sub ? h * 0.40 : h / 2 + 6);
    if (sub) { g.font = `600 ${size * 0.42}px ${FONT}`; g.fillText(sub, w / 2, h * 0.78); }
  });
}

// ---------- materiales ----------
const mcache = new Map();
export function M(color, o = {}) {
  const key = color + '|' + (o.rough ?? 0.8) + '|' + (o.emissive || '') + '|' + (o.flat ? 1 : 0) + '|' + (o.metal || 0);
  if (!o.map && mcache.has(key)) return mcache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.8, metalness: o.metal || 0, map: o.map || null,
    emissive: o.emissive || 0x000000, emissiveIntensity: o.ei ?? 1, flatShading: !!o.flat,
  });
  if (!o.map) mcache.set(key, m);
  return m;
}

export function box(parent, w, h, d, m, x, y, z, o = {}) {
  const g = o.r ? new RoundedBoxGeometry(w, h, d, 2, o.r) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function cyl(parent, rt, rb, h, m, x, y, z, seg = 16, o = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z); mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}

export function plane(parent, w, h, m, x, y, z, ry = 0, rx = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0); mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}

// ventanas: un único material compartido, su brillo sube al anochecer
export const WIN = {};
function windowMaterials() {
  const glass = canvasTex(128, 160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#9fc6e0'); gr.addColorStop(0.55, '#5f88a8'); gr.addColorStop(1, '#3b5872');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(10, h); g.lineTo(60, 0); g.lineTo(80, 0); g.lineTo(30, h); g.fill();
    g.fillStyle = '#f3efe6'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h / 2 - 4, w, 8);
  });
  WIN.glass = new THREE.MeshStandardMaterial({ map: glass, roughness: 0.25, emissive: new THREE.Color('#ffb35c'), emissiveIntensity: 0 });
  WIN.frame = M('#f3efe6');
  WIN.sill = M('#d9d2c4');
}

export function windowAt(parent, x, y, z, w = 2.4, h = 2.8, flowers = false) {
  box(parent, w + 0.4, h + 0.4, 0.2, WIN.frame, x, y, z + 0.05, { cast: false });
  box(parent, w, h, 0.12, WIN.glass, x, y, z + 0.12, { cast: false });
  box(parent, w + 0.7, 0.22, 0.6, WIN.sill, x, y - h / 2 - 0.25, z + 0.25, { cast: false });
  if (flowers) {
    box(parent, w + 0.2, 0.5, 0.6, M('#7b4a2b'), x, y - h / 2 - 0.05, z + 0.5, { cast: false });
    const cols = ['#e84a5f', '#ffd25e', '#ff8fb1', '#ffffff'];
    for (let i = 0; i < 5; i++) box(parent, 0.35, 0.35, 0.35, M(cols[i % 4]), x - w / 2 + 0.3 + i * (w - 0.6) / 4, y - h / 2 + 0.35, z + 0.5, { cast: false });
    for (let i = 0; i < 4; i++) box(parent, 0.5, 0.3, 0.5, M('#3f8a3a'), x - w / 2 + 0.5 + i * (w - 1) / 3, y - h / 2 + 0.25, z + 0.55, { cast: false });
  }
}

// ---------- edificios ----------
// Construido en local con la fachada en z=0 mirando a +z, luego girado.
function gableRoof(g, w, depth, wallH, roofH, mat) {
  const s = new THREE.Shape();
  const half = depth / 2 + 0.9;
  s.moveTo(-half, 0); s.lineTo(half, 0); s.lineTo(0, roofH); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + 1.2, bevelEnabled: false });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.y = Math.PI / 2;
  m.position.set(-(w + 1.2) / 2, wallH, -depth / 2);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
}

export function house(scene, { x, z, ry, w = 11, depth = 9, h = 9, wall = '#e9d9b8', trim = '#ffffff', door = '#7a4b2a', seed = 1, sign = null, brick = false, roofH = 4.2, doorH = 6.4 }) {
  const g = new THREE.Group();
  const wt = brick ? brickTex(wall, seed) : plasterTex(wall, seed);
  const wallMat = new THREE.MeshStandardMaterial({ map: texRep(wt, w / 5, h / 5), roughness: 0.9 });
  box(g, w, h, depth, wallMat, 0, h / 2, -depth / 2);
  box(g, w + 0.3, 0.9, depth + 0.3, M(shade(wall, -0.35)), 0, 0.45, -depth / 2);
  box(g, w + 0.5, 0.45, depth + 0.5, M(trim), 0, h - 0.2, -depth / 2);
  gableRoof(g, w, depth, h, roofH, new THREE.MeshStandardMaterial({ map: texRep(TEX.roof, w / 4, 2), roughness: 0.85 }));
  // puerta
  box(g, 3.9, doorH + 0.5, 0.25, M(trim), 0, (doorH + 0.5) / 2, 0.08);
  box(g, 3.2, doorH, 0.3, new THREE.MeshStandardMaterial({ map: TEX.wood, color: door, roughness: 0.7 }), 0, doorH / 2, 0.12);
  box(g, 0.22, 0.22, 0.25, M('#d8b04a', { rough: 0.3, metal: 0.6 }), 1.1, doorH * 0.48, 0.35, { cast: false });
  box(g, 4.4, 0.35, 1.4, M('#9d968a'), 0, 0.17, 0.7);
  // ventanas
  const wx = w / 2 - 2.3;
  windowAt(g, -wx, 3.9, 0, 2.4, 2.8, true);
  windowAt(g, wx, 3.9, 0, 2.4, 2.8, true);
  if (h > 8) { windowAt(g, -wx, h - 2.2, 0, 2.2, 2.2); windowAt(g, 0, h - 2.2, 0, 2.2, 2.2); windowAt(g, wx, h - 2.2, 0, 2.2, 2.2); }
  if (sign) plane(g, 3.6, 0.9, new THREE.MeshStandardMaterial({ map: signTex(sign.text, sign), roughness: 0.6 }), 0, doorH + 1.0, 0.24);
  g.position.set(x, 0, z); g.rotation.y = ry;
  scene.add(g);
  return g;
}

export function shop(scene, { x, z, ry, w = 14, depth = 10, h = 10, wall = '#c46a4a', brick = true, seed = 3, sign, awning = ['#d23b36', '#ffffff'], extra }) {
  const g = new THREE.Group();
  const wt = brick ? brickTex(wall, seed) : plasterTex(wall, seed);
  box(g, w, h, depth, new THREE.MeshStandardMaterial({ map: texRep(wt, w / 5, h / 5), roughness: 0.9 }), 0, h / 2, -depth / 2);
  box(g, w + 0.6, 0.7, depth + 0.6, M('#efe7da'), 0, h + 0.1, -depth / 2);
  box(g, w + 0.2, 0.9, depth + 0.2, M(shade(wall, -0.4)), 0, 0.45, -depth / 2);
  // escaparate
  box(g, w - 2.5, 4.2, 0.2, WIN.frame, -0.8, 3.2, 0.05, { cast: false });
  box(g, w - 3.1, 3.7, 0.12, WIN.glass, -0.8, 3.2, 0.12, { cast: false });
  box(g, 2.6, 5.6, 0.3, new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#5d3a22', roughness: 0.7 }), w / 2 - 1.6, 2.8, 0.12);
  // toldo a rayas
  const aw = canvasTex(256, 64, (gg, ww, hh) => { for (let i = 0; i < 8; i++) { gg.fillStyle = awning[i % 2]; gg.fillRect(i * 32, 0, 32, hh); } });
  box(g, w - 0.6, 0.2, 2.6, new THREE.MeshStandardMaterial({ map: aw, roughness: 0.8 }), 0, 6.0, 1.2, { rx: 0.28 });
  // ventanas de arriba
  for (let i = -1; i <= 1; i++) windowAt(g, i * (w / 3.2), h - 2.4, 0, 2.2, 2.4);
  if (sign) plane(g, Math.min(w - 2, 10), 1.5, new THREE.MeshStandardMaterial({ map: signTex(sign.text, sign), roughness: 0.6 }), 0, 7.35, 0.22);
  if (extra) extra(g);
  g.position.set(x, 0, z); g.rotation.y = ry;
  scene.add(g);
  return g;
}

export function townHall(scene) {
  const g = new THREE.Group();
  const w = 30, depth = 10, h = 13;
  const wall = plasterTex('#efe1c3', 41);
  const wm = new THREE.MeshStandardMaterial({ map: texRep(wall, 6, 3), roughness: 0.9 });
  box(g, w, h, depth, wm, 0, h / 2, -depth / 2);
  box(g, w + 0.8, 1.0, depth + 0.8, M('#cdbb98'), 0, 0.5, -depth / 2);
  box(g, w + 1.2, 0.8, depth + 1.2, M('#f7f1e4'), 0, h + 0.2, -depth / 2);
  box(g, w + 0.2, 0.4, 0.6, M('#f7f1e4'), 0, 6.8, 0.25);
  // columnas y puerta
  for (const cx of [-4.5, -1.6, 1.6, 4.5]) cyl(g, 0.5, 0.55, 6.6, M('#f7f1e4'), cx, 3.3, 1.2, 14);
  box(g, 11, 0.6, 2.8, M('#f7f1e4'), 0, 6.9, 1.1);
  box(g, 3.6, 5.2, 0.3, new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#4e2f1b', roughness: 0.7 }), 0, 2.6, 0.12);
  for (const wx of [-12, -8.5, 8.5, 12]) { windowAt(g, wx, 3.9, 0, 2.2, 3.0, true); }
  for (const wx of [-12, -8.5, -4.5, 0, 4.5, 8.5, 12]) windowAt(g, wx, 10.0, 0, 2.0, 2.8);
  plane(g, 9.5, 1.6, new THREE.MeshStandardMaterial({ map: signTex('AYUNTAMIENTO', { bg: '#1f3b66', border: '#e8c35a' }), roughness: 0.5 }), 0, 8.2, 0.3);
  // torre del reloj
  const tw = 7;
  box(g, tw, 11, tw, wm, 0, h + 5.5, -depth / 2);
  box(g, tw + 0.6, 0.6, tw + 0.6, M('#f7f1e4'), 0, h + 11.1, -depth / 2);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 6, 4), M('#2f5d8a', { rough: 0.6 }));
  roof.rotation.y = Math.PI / 4; roof.position.set(0, h + 14.4, -depth / 2); roof.castShadow = true; g.add(roof);
  const clock = canvasTex(256, 256, (cg, cw, ch) => {
    cg.fillStyle = '#e8c35a'; cg.beginPath(); cg.arc(128, 128, 126, 0, 7); cg.fill();
    cg.fillStyle = '#fffdf4'; cg.beginPath(); cg.arc(128, 128, 110, 0, 7); cg.fill();
    cg.fillStyle = '#222';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cg.fillRect(128 + Math.sin(a) * 92 - 4, 128 - Math.cos(a) * 92 - 4, 8, 8); }
    cg.strokeStyle = '#222'; cg.lineCap = 'round';
    cg.lineWidth = 10; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(128 + 50, 128 + 10); cg.stroke();
    cg.lineWidth = 7; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(128 - 10, 128 - 80); cg.stroke();
  });
  const cm = new THREE.MeshStandardMaterial({ map: clock, transparent: true, roughness: 0.5 });
  const c1 = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), cm); c1.position.set(0, h + 7.5, -depth / 2 + tw / 2 + 0.05); g.add(c1);
  // bandera
  cyl(g, 0.12, 0.12, 6, M('#cfcfcf', { metal: 0.5, rough: 0.4 }), 10, h + 3.3, -1.5, 8);
  box(g, 3.2, 2.0, 0.08, M('#3f7fd6'), 11.7, h + 5.2, -1.5, { cast: false });
  box(g, 3.2, 0.6, 0.1, M('#ffffff'), 11.7, h + 5.2, -1.5, { cast: false });
  g.position.set(0, 0, -28);
  scene.add(g);
  // escalinata y tarima
  const stone = M('#d8cdb8');
  box(scene, 14, 0.8, 6, stone, 0, 0.4, -24.5);
  box(scene, 8, 0.4, 1.4, stone, 0, 0.2, -20.8);
  // atril
  box(scene, 1.8, 2.6, 1.0, new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#6b3f22', roughness: 0.6 }), 0, 0.8 + 1.3, -22.6);
  box(scene, 2.1, 0.2, 1.3, M('#4e2f1b'), 0, 0.8 + 2.65, -22.6);
  cyl(scene, 0.05, 0.05, 0.9, M('#333', { metal: 0.6, rough: 0.3 }), 0.3, 0.8 + 3.1, -22.9, 6);
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M('#222', { rough: 0.4 })); mic.position.set(0.3, 0.8 + 3.6, -22.9); scene.add(mic);
  // escudo del atril
  plane(scene, 1.1, 1.1, new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (cg) => { cg.fillStyle = '#e8c35a'; cg.beginPath(); cg.moveTo(20, 15); cg.lineTo(108, 15); cg.lineTo(108, 70); cg.quadraticCurveTo(64, 125, 20, 70); cg.fill(); cg.fillStyle = '#1f3b66'; cg.beginPath(); cg.moveTo(30, 25); cg.lineTo(98, 25); cg.lineTo(98, 68); cg.quadraticCurveTo(64, 112, 30, 68); cg.fill(); }), transparent: true }), 0, 0.8 + 1.6, -22.09);
}

export function tree(scene, x, z, s = 1, seed = 1) {
  const r = mulberry32(seed);
  cyl(scene, 0.35 * s, 0.5 * s, 4.2 * s, M('#6b4429'), x, 2.1 * s, z, 8);
  const greens = ['#4f8f3a', '#5c9e40', '#467f33', '#6aa84a'];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((1.9 + r() * 0.9) * s, 1), M(greens[i % 4], { flat: true }));
    m.position.set(x + (r() - 0.5) * 2.2 * s, (4.6 + r() * 1.8) * s, z + (r() - 0.5) * 2.2 * s);
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }
}

export const LAMPS = [];
export function lamp(scene, x, z) {
  const dark = M('#2d3035', { rough: 0.5, metal: 0.4 });
  cyl(scene, 0.18, 0.25, 6, dark, x, 3, z, 8);
  box(scene, 0.6, 0.3, 0.6, dark, x, 0.15, z);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: new THREE.Color('#ffc46b'), emissiveIntensity: 0.15, roughness: 0.3 });
  box(scene, 0.8, 1.0, 0.8, bulbM, x, 6.4, z, { cast: false });
  box(scene, 1.1, 0.25, 1.1, dark, x, 7.0, z);
  LAMPS.push(bulbM);
}

export function bench(scene, x, z, ry) {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#a0663a', roughness: 0.7 });
  box(g, 4, 0.25, 1.2, wm, 0, 1.4, 0);
  box(g, 4, 1.0, 0.2, wm, 0, 2.2, -0.55);
  const k = M('#2d3035', { metal: 0.4, rough: 0.5 });
  for (const sx of [-1.7, 1.7]) box(g, 0.2, 1.4, 1.2, k, sx, 0.7, 0);
  g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
}

export function planter(scene, x, z, w = 3, d = 1.4) {
  box(scene, w, 1.0, d, M('#a59a87'), x, 0.5, z);
  box(scene, w - 0.3, 0.3, d - 0.3, M('#4a3324'), x, 1.0, z, { cast: false });
  const r = mulberry32(Math.floor(x * 7 + z * 13 + 100));
  const cols = ['#e84a5f', '#ffd25e', '#ff8fb1', '#ffffff', '#b07cff'];
  for (let i = 0; i < Math.floor(w * 2); i++) {
    box(scene, 0.45, 0.6, 0.45, M('#3f8a3a'), x - w / 2 + 0.4 + r() * (w - 0.8), 1.3, z - d / 2 + 0.35 + r() * (d - 0.7), { cast: false });
    box(scene, 0.4, 0.4, 0.4, M(cols[i % 5]), x - w / 2 + 0.4 + r() * (w - 0.8), 1.7, z - d / 2 + 0.35 + r() * (d - 0.7), { cast: false });
  }
}

export function fountain(scene, x, z) {
  const st = M('#d3c7b1', { rough: 0.85 });
  cyl(scene, 4.4, 4.6, 1.0, st, x, 0.5, z, 32);
  const water = new THREE.MeshStandardMaterial({ color: '#4fa3d1', roughness: 0.15, metalness: 0.1, emissive: new THREE.Color('#1d5a7a'), emissiveIntensity: 0.25 });
  cyl(scene, 3.9, 3.9, 0.1, water, x, 0.95, z, 32, { cast: false });
  cyl(scene, 0.6, 0.8, 2.6, st, x, 2.0, z, 16);
  cyl(scene, 1.8, 1.0, 0.6, st, x, 3.4, z, 24);
  cyl(scene, 1.6, 1.6, 0.08, water, x, 3.72, z, 24, { cast: false });
  cyl(scene, 0.25, 0.35, 1.2, st, x, 4.2, z, 10);
}

export function car(scene, color) {
  const g = new THREE.Group();
  box(g, 4.4, 1.3, 2.2, M(color, { rough: 0.4 }), 0, 1.15, 0, { r: 0.2 });
  box(g, 2.5, 1.1, 2.0, M('#2a3440', { rough: 0.2 }), -0.3, 2.3, 0, { r: 0.15 });
  for (const [wx, wz] of [[-1.4, 1.05], [1.4, 1.05], [-1.4, -1.05], [1.4, -1.05]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 14), M('#1c1c1c'));
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.5, wz); wh.castShadow = true; g.add(wh);
  }
  box(g, 0.1, 0.3, 0.5, M('#fff6c8', { emissive: '#fff2b0', ei: 0.6 }), 2.2, 1.3, 0.6, { cast: false });
  box(g, 0.1, 0.3, 0.5, M('#fff6c8', { emissive: '#fff2b0', ei: 0.6 }), 2.2, 1.3, -0.6, { cast: false });
  scene.add(g);
  return g;
}

export function buildWorld(scene) {
  windowMaterials();
  // suelo
  const grass = plane(scene, 600, 600, new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 1 }), 0, 0, 0, 0, -Math.PI / 2);
  grass.receiveShadow = true;
  plane(scene, 60, 56, new THREE.MeshStandardMaterial({ map: texRep(TEX.cobble, 9, 8.5), roughness: 0.95 }), 0, 0.02, -1, 0, -Math.PI / 2);
  plane(scene, 160, 5, new THREE.MeshStandardMaterial({ map: TEX.pavement, roughness: 0.9 }), 0, 0.03, 29.5, 0, -Math.PI / 2);
  plane(scene, 160, 10, new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.95 }), 0, 0.02, 37, 0, -Math.PI / 2);
  plane(scene, 160, 5, new THREE.MeshStandardMaterial({ map: TEX.pavement, roughness: 0.9 }), 0, 0.03, 44.5, 0, -Math.PI / 2);
  for (let i = -16; i < 16; i++) box(scene, 2.5, 0.05, 0.3, M('#f2f0e6'), i * 5, 0.05, 37, { cast: false });
  box(scene, 160, 0.3, 0.4, M('#9a958c'), 0, 0.15, 32, { cast: false });
  box(scene, 160, 0.3, 0.4, M('#9a958c'), 0, 0.15, 42, { cast: false });
  // aceras detrás de las casas
  plane(scene, 6, 70, new THREE.MeshStandardMaterial({ map: TEX.pavement, roughness: 0.9 }), -32, 0.025, -1, 0, -Math.PI / 2);

  townHall(scene);
  // casas del oeste (fachada en x=-29 mirando a +x)
  house(scene, { x: -29.3, z: -17, ry: Math.PI / 2, wall: '#d97c5f', seed: 2, door: '#6a3d22', h: 9 });          // Ramón
  house(scene, { x: -29.3, z: -5, ry: Math.PI / 2, wall: '#f0d48a', seed: 3, door: '#2f6b8f', h: 9 });           // casa del protagonista
  house(scene, { x: -29.3, z: 7, ry: Math.PI / 2, wall: '#9cc7d8', seed: 4, door: '#a8433a', h: 8.6 });          // Lucía
  house(scene, { x: -29.3, z: 19, ry: Math.PI / 2, wall: '#e9dcc5', seed: 5, door: '#3f6b3a', h: 9.5, brick: true });
  // lado este (fachadas en x=29 mirando a -x)
  shop(scene, {
    x: 29.3, z: -11, ry: -Math.PI / 2, wall: '#b8573e', seed: 7, sign: { text: 'CAFÉ LA PLAZA', bg: '#3a2a1f', border: '#f2d27a' },
  });
  shop(scene, { x: 29.3, z: 0.5, ry: -Math.PI / 2, w: 7, h: 9.5, wall: '#f2cf6b', brick: false, seed: 8, sign: { text: 'PANADERÍA', bg: '#7a3e1e', border: '#ffffff' }, awning: ['#2f7d4a', '#ffffff'] });
  shop(scene, { x: 29.3, z: 12, ry: -Math.PI / 2, wall: '#aebfcc', brick: false, seed: 9, h: 11, sign: { text: 'OFICINA DE EMPLEO', bg: '#1f3b66', border: '#ffffff' }, awning: ['#2f5d8a', '#e8eef5'] });
  // casas del sur (detrás de la carretera, mirando al norte)
  const southCols = ['#e8c6a0', '#c9d8b6', '#f1b8a0', '#d6c7e8', '#f0e2b6', '#b7d2dc', '#e6b7b7'];
  for (let i = 0; i < 7; i++) house(scene, { x: -39 + i * 13, z: 47, ry: Math.PI, wall: southCols[i], seed: 20 + i, h: 8 + (i % 3), w: 12 });
  // casas al fondo (detrás del ayuntamiento y a los lados)
  for (let i = 0; i < 6; i++) {
    house(scene, { x: -44 + i * 17.6, z: -52, ry: 0, wall: southCols[(i + 3) % 7], seed: 40 + i, h: 9 + (i % 2) * 2, w: 13 });
  }
  // árboles
  const trees = [[-23, -25], [23, -25], [-21, 23.5], [21, 23.5], [-38, -30], [-40, 12], [-42, -8], [40, -26], [42, 5], [40, 24], [-18, -40], [18, -40], [-5, -44], [8, -44], [-55, 30], [55, 30], [-60, -10], [60, -10], [0, 62], [-25, 62], [25, 62]];
  trees.forEach(([x, z], i) => tree(scene, x, z, 1 + ((i * 37) % 10) / 25, 100 + i));
  // farolas
  [[-14, -19], [14, -19], [-25, -9], [-25, 13], [25, -2.5], [25, 20], [-12, 25], [12, 25], [-25, 25], [25, 25]].forEach(([x, z]) => lamp(scene, x, z));
  // bancos, jardineras, fuente
  bench(scene, -7, -15, 0); bench(scene, 7, -15, 0);
  bench(scene, -12, 3.2, Math.PI);
  [[-5, 25.3], [5, 25.3], [-17, 25.3], [17, 25.3]].forEach(([x, z]) => planter(scene, x, z, 4, 1.4));
  planter(scene, -9, -26.6, 4, 1.2); planter(scene, 9, -26.6, 4, 1.2);
  fountain(scene, -12, -5);
  // tablón con el cartel de "prohibido el póker"
  {
    const poster = canvasTex(256, 340, (cg, w, h) => {
      cg.fillStyle = '#fff8e8'; cg.fillRect(0, 0, w, h);
      cg.strokeStyle = '#c62f2f'; cg.lineWidth = 10; cg.strokeRect(6, 6, w - 12, h - 12);
      cg.fillStyle = '#c62f2f'; cg.textAlign = 'center'; cg.font = `700 44px ${FONT}`; cg.fillText('PROHIBIDO', w / 2, 62);
      cg.strokeStyle = '#222'; cg.lineWidth = 4;
      [[-38, -0.25, 'A'], [0, 0, '7'], [38, 0.25, 'K']].forEach(([dx, a, l]) => { cg.save(); cg.translate(w / 2 + dx, 170); cg.rotate(a); cg.fillStyle = '#ffffff'; rrect(cg, -32, -46, 64, 92, 8); cg.fill(); cg.stroke(); cg.fillStyle = '#c62f2f'; cg.font = `700 36px ${FONT}`; cg.fillText(l, 0, 12); cg.restore(); });
      cg.strokeStyle = '#c62f2f'; cg.lineWidth = 14; cg.beginPath(); cg.arc(w / 2, 170, 78, 0, 7); cg.stroke();
      cg.beginPath(); cg.moveTo(w / 2 - 55, 115); cg.lineTo(w / 2 + 55, 225); cg.stroke();
      cg.fillStyle = '#222'; cg.font = `700 46px ${FONT}`; cg.fillText('EL PÓKER', w / 2, 300);
    });
    const g = new THREE.Group();
    const wd = new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#8a5a33', roughness: 0.7 });
    box(g, 0.3, 5.2, 0.3, wd, -1.5, 2.6, -0.1); box(g, 0.3, 5.2, 0.3, wd, 1.5, 2.6, -0.1);
    box(g, 3.4, 3.8, 0.2, wd, 0, 3.4, -0.1);
    box(g, 3.8, 0.3, 0.6, M('#6b3f22'), 0, 5.4, 0);
    plane(g, 2.5, 3.3, new THREE.MeshStandardMaterial({ map: poster, roughness: 0.7 }), 0, 3.4, 0.02);
    g.position.set(12.5, 0, -1.0); g.rotation.y = -Math.PI / 4 + 0.15; scene.add(g);
  }
  // mesas de la terraza del café
  const tableM = M('#f2f2f2', { rough: 0.5 });
  [[23, -9], [23, -15], [26.2, -12]].forEach(([x, z]) => {
    cyl(scene, 1.3, 1.3, 0.15, tableM, x, 2.4, z, 20); cyl(scene, 0.12, 0.12, 2.4, M('#555'), x, 1.2, z, 8);
  });
  // mesa de entrevistas
  box(scene, 2.2, 0.2, 3.4, new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#8a5a33', roughness: 0.6 }), 23.6, 2.5, 12);
  for (const [dx, dz] of [[-0.9, -1.5], [0.9, -1.5], [-0.9, 1.5], [0.9, 1.5]]) box(scene, 0.2, 2.4, 0.2, M('#444'), 23.6 + dx, 1.2, 12 + dz);
  plane(scene, 2.6, 0.7, new THREE.MeshStandardMaterial({ map: signTex('ENTREVISTAS', { bg: '#ffffff', fg: '#1f3b66', border: '#1f3b66' }), roughness: 0.6 }), 22.45, 2.1, 12, -Math.PI / 2);
  // colinas lejanas y nubes
  const hillM = M('#5f9548', { flat: true });
  [[-160, -170, 90], [10, -200, 110], [170, -160, 95], [-200, 40, 80], [210, 60, 90], [0, 220, 100]].forEach(([x, z, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), hillM); m.position.set(x, -r * 0.62, z); m.scale.y = 0.6; scene.add(m);
  });
  const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
  const rc = mulberry32(77);
  for (let i = 0; i < 16; i++) {
    const cx = (rc() - 0.5) * 360, cz = -60 - rc() * 200 + (i % 3 === 0 ? 260 : 0), cy = 80 + rc() * 40;
    for (let k = 0; k < 3; k++) box(scene, 18 + rc() * 14, 4 + rc() * 3, 10 + rc() * 6, cloudM, cx + k * 9 - 9, cy + rc() * 3, cz + rc() * 6, { cast: false });
  }
}
