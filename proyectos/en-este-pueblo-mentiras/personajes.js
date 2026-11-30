// Personajes de bloques (cuerpo de 6 piezas), caras dibujadas y torres de bloques de mentira.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEX, canvasTex, M } from './mundo.js';

const INK = '#1b1b1f';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- caras ----------
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function eye(g, x, y, kind, blink) {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
  if (blink && kind !== 'wide') {
    g.lineWidth = 7; g.beginPath(); g.moveTo(x - 14, y + 3); g.quadraticCurveTo(x, y + 10, x + 14, y + 3); g.stroke(); return;
  }
  if (kind === 'happy') {
    g.lineWidth = 8; g.beginPath(); g.moveTo(x - 15, y + 7); g.quadraticCurveTo(x, y - 14, x + 15, y + 7); g.stroke(); return;
  }
  if (kind === 'wide') {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 21, 25, 0, 0, 7); g.fill();
    g.lineWidth = 5; g.stroke(); g.fillStyle = INK; g.beginPath(); g.ellipse(x, y + 3, 8, 9, 0, 0, 7); g.fill(); return;
  }
  if (kind === 'half') {
    g.save(); g.beginPath(); g.rect(x - 22, y - 3, 44, 40); g.clip();
    g.beginPath(); g.ellipse(x, y + 2, 13, 18, 0, 0, 7); g.fill(); g.restore();
    g.lineWidth = 6; g.beginPath(); g.moveTo(x - 17, y - 3); g.lineTo(x + 17, y - 3); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, y + 6, 3.5, 0, 7); g.fill();
    return;
  }
  if (kind === 'narrow') { g.beginPath(); g.ellipse(x, y + 3, 13, 11, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(x, y, 13, 19, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, y - 6, 4.5, 0, 7); g.fill();
}

function brow(g, x, y, a, side) {
  g.save(); g.translate(x, y); g.rotate(side * a); g.fillStyle = INK; rr(g, -18, -5, 36, 10, 5); g.fill(); g.restore();
}

function mouth(g, kind) {
  g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; g.lineWidth = 8;
  const D = (top, bot, w) => {
    g.beginPath(); g.moveTo(128 - w, top); g.lineTo(128 + w, top); g.quadraticCurveTo(128 + w, bot, 128, bot); g.quadraticCurveTo(128 - w, bot, 128 - w, top); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(128 - w, top, 2 * w, 7);
    g.fillStyle = '#e0607a'; g.beginPath(); g.ellipse(128, bot - 2, w * 0.55, 9, 0, 0, 7); g.fill(); g.restore();
  };
  switch (kind) {
    case 'smile': g.beginPath(); g.moveTo(106, 166); g.quadraticCurveTo(128, 186, 150, 166); g.stroke(); break;
    case 'bigsmile': g.beginPath(); g.moveTo(96, 160); g.quadraticCurveTo(128, 196, 160, 160); g.stroke(); break;
    case 'flat': g.beginPath(); g.moveTo(110, 174); g.lineTo(146, 174); g.stroke(); break;
    case 'flatside': g.beginPath(); g.moveTo(118, 176); g.lineTo(152, 170); g.stroke(); break;
    case 'frown': g.beginPath(); g.moveTo(106, 184); g.quadraticCurveTo(128, 164, 150, 184); g.stroke(); break;
    case 'smirk': g.beginPath(); g.moveTo(108, 174); g.quadraticCurveTo(136, 178, 154, 160); g.stroke(); break;
    case 'wavy': g.lineWidth = 7; g.beginPath(); g.moveTo(104, 178); g.bezierCurveTo(114, 166, 120, 188, 128, 176); g.bezierCurveTo(136, 166, 142, 188, 152, 176); g.stroke(); break;
    case 'o': g.beginPath(); g.ellipse(128, 180, 13, 17, 0, 0, 7); g.fill(); break;
    case 'grin': D(160, 196, 30); break;
    case 'laugh': D(156, 206, 36); break;
    case 'shout': D(160, 206, 24); break;
    case 'open': g.beginPath(); g.ellipse(128, 176, 15, 12, 0, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = '#e0607a'; g.beginPath(); g.ellipse(128, 186, 9, 6, 0, 0, 7); g.fill(); g.restore(); break;
    case 'teeth':
      g.fillStyle = '#ffffff'; rr(g, 92, 158, 72, 28, 10); g.fill(); g.lineWidth = 5; g.stroke();
      g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(92 + i * 12, 160); g.lineTo(92 + i * 12, 184); g.stroke(); }
      g.beginPath(); g.moveTo(94, 172); g.lineTo(162, 172); g.stroke(); break;
  }
}

const EXPR = {
  //         ojos       cejaY  ceja  boca        ceja dcha (opcional)
  neutral:   ['normal', 70, 0.05, 'smile'],
  smile:     ['normal', 66, 0.12, 'bigsmile'],
  grin:      ['happy', 66, 0.12, 'grin'],
  laugh:     ['happy', 62, 0.18, 'laugh'],
  smug:      ['half', 72, -0.05, 'smirk', [56, -0.25]],
  worried:   ['normal', 66, 0.38, 'wavy'],
  shock:     ['wide', 50, 0.18, 'o'],
  angry:     ['narrow', 76, -0.42, 'frown'],
  suspicious:['half', 74, -0.30, 'flatside', [54, 0.10]],
  stern:     ['narrow', 76, -0.22, 'flat'],
  sad:       ['normal', 68, 0.38, 'frown'],
  forced:    ['normal', 64, 0.30, 'teeth'],
  proud:     ['happy', 66, 0.10, 'bigsmile'],
  gulp:      ['wide', 56, 0.35, 'wavy'],
};

function drawFace(g, expr, open, blink, x) {
  const [ek, by, ba, mk, rb] = EXPR[expr] || EXPR.neutral;
  if (x.blush) { g.fillStyle = 'rgba(240,110,130,0.35)'; g.beginPath(); g.ellipse(66, 146, 18, 11, 0, 0, 7); g.ellipse(190, 146, 18, 11, 0, 0, 7); g.fill(); }
  if (x.freckles) { g.fillStyle = 'rgba(150,80,40,0.55)'; for (const [fx, fy] of [[62, 140], [72, 150], [56, 152], [194, 140], [184, 150], [200, 152]]) { g.beginPath(); g.arc(fx, fy, 3.2, 0, 7); g.fill(); } }
  if (x.beard) { g.strokeStyle = x.beard; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(58, 150); g.quadraticCurveTo(70, 238, 128, 240); g.quadraticCurveTo(186, 238, 198, 150); g.stroke(); }
  eye(g, 90, 108, ek, blink); eye(g, 166, 108, ek, blink);
  if (x.lashes && !blink && ek !== 'happy') { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(76, 96); g.lineTo(68, 90); g.moveTo(180, 96); g.lineTo(188, 90); g.stroke(); }
  brow(g, 90, by, ba, -1);
  if (rb) brow(g, 166, rb[0], rb[1], 1); else brow(g, 166, by, ba, 1);
  if (x.glasses) { g.strokeStyle = '#2b2b2b'; g.lineWidth = 5; g.beginPath(); g.arc(90, 110, 27, 0, 7); g.moveTo(193, 110); g.arc(166, 110, 27, 0, 7); g.moveTo(117, 108); g.lineTo(139, 108); g.stroke(); }
  let mk2 = mk;
  if (open && !['laugh', 'grin'].includes(mk)) mk2 = expr === 'angry' || expr === 'shock' ? 'shout' : 'open';
  if (x.mustache) {
    mouth(g, mk2);
    g.fillStyle = x.mustache; g.beginPath(); g.ellipse(110, 150, 22, 10, 0.18, 0, 7); g.ellipse(146, 150, 22, 10, -0.18, 0, 7); g.fill();
  } else mouth(g, mk2);
}

const faceCache = new Map();
function faceTexture(styleKey, style, expr, open, blink) {
  const k = `${styleKey}|${expr}|${open ? 1 : 0}|${blink ? 1 : 0}`;
  if (!faceCache.has(k)) {
    const t = canvasTex(256, 256, (g) => drawFace(g, expr, open, blink, style));
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    faceCache.set(k, t);
  }
  return faceCache.get(k);
}

// ---------- ropa ----------
function torsoTex(o) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = o.shirt; g.fillRect(0, 0, w, h);
    const d = o.deco;
    if (d === 'star') {
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(40, 190, 176, 50);
      g.strokeStyle = '#f2f2f2'; g.lineWidth = 5; g.beginPath(); g.moveTo(108, 0); g.lineTo(104, 60); g.moveTo(148, 0); g.lineTo(152, 60); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 42; g.lineTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r); }
      g.fill();
    } else if (d === 'vest') {
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = o.vest; g.beginPath(); g.moveTo(0, 0); g.lineTo(96, 0); g.lineTo(128, 120); g.lineTo(128, h); g.lineTo(0, h); g.fill();
      g.beginPath(); g.moveTo(w, 0); g.lineTo(160, 0); g.lineTo(128, 120); g.lineTo(128, h); g.lineTo(w, h); g.fill();
      g.fillStyle = '#e3c27a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(116, 150 + i * 32, 6, 0, 7); g.fill(); }
    } else if (d === 'suit') {
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(84, 0); g.lineTo(172, 0); g.lineTo(128, 140); g.fill();
      g.fillStyle = '#c0262d'; g.beginPath(); g.moveTo(118, 4); g.lineTo(138, 4); g.lineTo(134, 24); g.lineTo(144, 120); g.lineTo(128, 140); g.lineTo(112, 120); g.lineTo(122, 24); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 0); g.lineTo(128, 150); g.lineTo(176, 0); g.stroke();
      g.fillStyle = '#e8c35a'; g.beginPath(); g.arc(70, 70, 10, 0, 7); g.fill();
      g.fillStyle = '#1a1b20'; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(128, 175 + i * 34, 6, 0, 7); g.fill(); }
    } else if (d === 'apron') {
      g.fillStyle = '#f7f3ea'; rr(g, 52, 70, 152, 186, 14); g.fill();
      g.fillRect(70, 0, 16, 80); g.fillRect(170, 0, 16, 80);
      g.fillStyle = '#e7a1ad'; rr(g, 92, 160, 72, 44, 8); g.fill();
    } else if (d === 'plaid') {
      g.strokeStyle = 'rgba(20,20,20,0.45)'; g.lineWidth = 12;
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 36, 0); g.lineTo(i * 36, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 36); g.lineTo(w, i * 36); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3;
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 36 + 16, 0); g.lineTo(i * 36 + 16, h); g.stroke(); }
    } else if (d === 'tie') {
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f5d8a'; g.beginPath(); g.moveTo(118, 4); g.lineTo(138, 4); g.lineTo(134, 24); g.lineTo(146, 150); g.lineTo(128, 172); g.lineTo(110, 150); g.lineTo(122, 24); g.fill();
      g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, w, 10);
    } else if (d === 'stripes') {
      g.fillStyle = o.stripe || '#ffffff'; for (let i = 0; i < 6; i++) g.fillRect(0, 20 + i * 42, w, 16);
    } else if (d === 'sweater') {
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, 222, w, 34); g.fillRect(92, 0, 72, 16);
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 4; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 16, 222); g.lineTo(i * 16, h); g.stroke(); }
    } else if (d === 'cardigan') {
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(100, 0); g.lineTo(156, 0); g.lineTo(128, 90); g.fill();
      g.fillStyle = '#f2e3a8'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(128, 110 + i * 36, 7, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 90); g.lineTo(128, h); g.stroke();
    } else if (d === 'logo') {
      g.fillStyle = o.logo || '#ffffff'; g.beginPath(); g.arc(128, 110, 40, 0, 7); g.fill();
      g.fillStyle = o.shirt; g.beginPath(); g.arc(128, 110, 22, 0, 7); g.fill();
    }
  });
}

// ---------- personaje ----------
export class Char {
  constructor(scene, o) {
    this.o = o;
    this.seed = o.seed ?? 1;
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    scene.add(this.root);
    const wide = o.wide ?? 1;
    this.skinMat = new THREE.MeshStandardMaterial({ color: o.skin, roughness: 0.65 });
    this.skinBase = new THREE.Color(o.skin);
    const shirtM = M(o.sleeve || o.shirt, { rough: 0.85 });
    const pantsM = M(o.pants, { rough: 0.85 });
    const shoeM = M(o.shoes || '#2a2a2e', { rough: 0.7 });
    const mk = (geo, mat, parent, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    // piernas
    this.legL = new THREE.Group(); this.legL.position.set(-0.5 * wide, 2, 0); this.body.add(this.legL);
    this.legR = new THREE.Group(); this.legR.position.set(0.5 * wide, 2, 0); this.body.add(this.legR);
    for (const L of [this.legL, this.legR]) {
      mk(new RoundedBoxGeometry(0.98 * wide, 1.75, 0.98, 2, 0.06), pantsM, L, 0, -0.875, 0);
      mk(new RoundedBoxGeometry(1.0 * wide, 0.3, 1.06, 2, 0.08), shoeM, L, 0, -1.85, 0.03);
    }
    // torso
    const tTex = torsoTex(o);
    const tm = new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.85 });
    const side = M(o.shirt, { rough: 0.85 });
    this.torso = mk(new THREE.BoxGeometry(2 * wide, 2, 1), [side, side, side, side, tm, side], this.body, 0, 3, 0);
    // brazos
    this.armL = new THREE.Group(); this.armL.position.set(-(1 * wide + 0.5), 3.85, 0); this.body.add(this.armL);
    this.armR = new THREE.Group(); this.armR.position.set(1 * wide + 0.5, 3.85, 0); this.body.add(this.armR);
    for (const A of [this.armL, this.armR]) {
      if (o.shortSleeves) {
        mk(new RoundedBoxGeometry(0.98, 0.75, 0.98, 2, 0.06), shirtM, A, 0, -0.22, 0);
        mk(new RoundedBoxGeometry(0.94, 1.3, 0.94, 2, 0.08), this.skinMat, A, 0, -1.2, 0);
      } else {
        mk(new RoundedBoxGeometry(0.98, 1.75, 0.98, 2, 0.06), shirtM, A, 0, -0.75, 0);
        mk(new RoundedBoxGeometry(0.9, 0.32, 0.9, 2, 0.1), this.skinMat, A, 0, -1.72, 0);
      }
    }
    // cabeza
    this.head = new THREE.Group(); this.head.position.set(0, 4, 0); this.head.rotation.order = 'YXZ'; this.body.add(this.head);
    mk(new RoundedBoxGeometry(1.25, 1.2, 1.25, 3, 0.28), this.skinMat, this.head, 0, 0.62, 0);
    mk(new THREE.CylinderGeometry(0.35, 0.4, 0.3, 10), this.skinMat, this.head, 0, 0.02, 0);
    this.faceMat = new THREE.MeshStandardMaterial({ map: null, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.06), this.faceMat);
    this.face.position.set(0, 0.6, 0.628); this.head.add(this.face);
    this.faceStyle = o.face || {};
    this.faceKey = o.id;
    this.topY = this.buildHair(o);
    // pila de bloques
    this.stack = new THREE.Group(); this.stack.position.set(0, this.topY, 0); this.head.add(this.stack);
    this.blocks = [];
    this.root.scale.setScalar(o.scale ?? 1);
    this.prop = null;
  }

  buildHair(o) {
    const hm = M(o.hairColor || '#3a2a1f', { rough: 0.9 });
    const h = this.head;
    const B = (w, hh, d, x, y, z, m = hm, rx = 0) => { const g = new RoundedBoxGeometry(w, hh, d, 2, Math.min(0.08, Math.min(w, hh, d) / 2.5)); const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.rotation.x = rx; mesh.castShadow = true; h.add(mesh); return mesh; };
    switch (o.hair) {
      case 'cap': {
        const cm = M(o.capColor || '#d63a2f', { rough: 0.7 });
        B(1.36, 0.46, 1.36, 0, 1.2, -0.02, cm);
        B(1.08, 0.1, 0.62, 0, 1.03, 0.86, cm);
        B(0.3, 0.12, 0.3, 0, 1.47, 0, M('#ffffff'));
        B(1.34, 0.5, 0.26, 0, 0.82, -0.56);
        B(0.14, 0.42, 0.7, -0.66, 0.92, -0.15); B(0.14, 0.42, 0.7, 0.66, 0.92, -0.15);
        return 1.45;
      }
      case 'ponytail':
        B(1.34, 0.34, 1.34, 0, 1.15, 0); B(1.34, 0.8, 0.26, 0, 0.82, -0.56);
        B(1.26, 0.24, 0.18, 0, 1.06, 0.6); B(0.16, 0.6, 1.1, -0.66, 0.86, -0.05); B(0.16, 0.6, 1.1, 0.66, 0.86, -0.05);
        B(0.48, 1.1, 0.42, 0, 0.62, -0.86, hm, 0.3);
        B(0.5, 0.22, 0.5, 0, 1.12, -0.78, M(o.tieColor || '#f2c230'));
        return 1.32;
      case 'bun':
        B(1.34, 0.32, 1.34, 0, 1.14, 0); B(1.34, 0.7, 0.26, 0, 0.84, -0.56);
        B(0.16, 0.5, 1.0, -0.66, 0.9, -0.08); B(0.16, 0.5, 1.0, 0.66, 0.9, -0.08);
        { const s = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), hm); s.position.set(0, 1.42, -0.32); s.castShadow = true; h.add(s); }
        return 1.66;
      case 'baldsides':
        B(0.16, 0.5, 1.0, -0.66, 0.82, -0.05); B(0.16, 0.5, 1.0, 0.66, 0.82, -0.05); B(1.34, 0.5, 0.24, 0, 0.8, -0.6);
        return 1.24;
      case 'long':
        B(1.34, 0.34, 1.34, 0, 1.15, 0); B(1.36, 1.5, 0.28, 0, 0.48, -0.58);
        B(0.18, 1.2, 1.0, -0.67, 0.6, -0.1); B(0.18, 1.2, 1.0, 0.67, 0.6, -0.1); B(1.2, 0.22, 0.16, 0, 1.06, 0.6);
        return 1.32;
      case 'spiky':
        B(1.34, 0.34, 1.34, 0, 1.15, 0); B(1.34, 0.6, 0.26, 0, 0.88, -0.56);
        for (let i = -1; i <= 1; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4), hm); c.position.set(i * 0.4, 1.45, 0.1); c.castShadow = true; h.add(c); }
        return 1.45;
      default:
        B(1.34, 0.3, 1.34, 0, 1.16, 0); B(1.34, 0.72, 0.26, 0, 0.86, -0.56);
        B(0.14, 0.45, 1.0, -0.66, 0.94, -0.08); B(0.14, 0.45, 1.0, 0.66, 0.94, -0.08);
        return 1.32;
    }
  }

  // defs: [{s:[w,h,d], t: tiempo de aparición o null}]
  setBlocks(defs, rnd) {
    for (const d of defs) {
      const [w, h, dd] = d.s || [1.0, 0.8, 1.0];
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, dd, 2, 0.07), new THREE.MeshStandardMaterial({ map: TEX.block, roughness: 0.55 }));
      m.castShadow = true; m.receiveShadow = true;
      this.stack.add(m);
      this.blocks.push({ mesh: m, h, t: d.t ?? null, jx: (rnd() - 0.5) * 0.12, jz: (rnd() - 0.5) * 0.12, jr: (rnd() - 0.5) * 0.26 });
    }
  }

  addProp(mesh, where = 'handR') {
    const p = where === 'handR' ? this.armR : this.armL;
    mesh.position.set(0, -2.05, 0.15);
    p.add(mesh); this.prop = mesh;
  }

  // ---- un fotograma ----
  update(t, st) {
    const r = this.root;
    r.position.set(st.x, st.y || 0, st.z);
    r.rotation.y = st.ry || 0;
    const seed = this.seed;
    let aLx = 0, aLz = -0.05, aRx = 0, aRz = 0.05, lLx = 0, lRx = 0, bY = 0, bRx = 0, bRz = 0, hX = 0, hY = 0, hZ = 0, rootY = 0;
    const br = Math.sin(t * 2.1 + seed) * 0.03;
    aLz -= br; aRz += br;
    if (st.walk != null) {
      const s = Math.sin(st.walk), amp = st.walkAmp ?? 1;
      lLx = s * 0.75 * amp; lRx = -s * 0.75 * amp; aLx = -s * 0.6 * amp; aRx = s * 0.6 * amp; bY = Math.abs(Math.cos(st.walk)) * 0.12 * amp;
    }
    const P = st.pose || 'idle';
    const w = (f, ph = 0) => Math.sin(t * f + seed + ph);
    switch (P) {
      case 'talk': aRx = -0.55 - 0.25 * w(5.3); aRz = 0.18; aLx = -0.15 - 0.1 * w(4.1, 1); hX = 0.04 * w(6.2); break;
      case 'talk2': aLx = -0.55 - 0.25 * w(5.0); aLz = -0.18; aRx = -0.2 - 0.12 * w(4.3, 2); hX = 0.04 * w(6.0); break;
      case 'point': aRx = -1.5; aRz = 0.0; aLx = -0.1; break;
      case 'cross': aLx = -1.05; aLz = 0.72; aRx = -1.25; aRz = -0.72; break;
      case 'chest': aRx = -1.05; aRz = -0.8; aLx = -0.1; break;
      case 'self': aLx = -1.1; aLz = 0.62; aRx = -1.1; aRz = -0.62; break;
      case 'laugh': bRx = -0.12; bY += Math.abs(Math.sin(t * 17 + seed)) * 0.12; aLx = -0.7; aLz = 0.45; aRx = -0.7; aRz = -0.45; hX = -0.28; break;
      case 'shock': aLx = -2.75; aLz = -0.35; aRx = -2.75; aRz = 0.35; bRx = -0.06; break;
      case 'handsHead': aLx = -2.6; aLz = 0.75; aRx = -2.6; aRz = -0.75; break;
      case 'penguin': { const f = Math.abs(Math.sin(t * 13)); aLz = -0.2 - 0.55 * f; aRz = 0.2 + 0.55 * f; aLx = 0; aRx = 0; bRz = Math.sin(t * 6.5) * 0.1; lLx = Math.sin(t * 6.5) * 0.15; lRx = -lLx; break; }
      case 'hold': aRx = -1.95; aRz = 0.1; aLx = -0.1; break;
      case 'sit': lLx = -1.57; lRx = -1.57; rootY = -0.45; aLx = -0.75; aRx = -0.75; break;
      case 'sitTalk': lLx = -1.57; lRx = -1.57; rootY = -0.45; aLx = -0.75; aRx = -0.9 - 0.25 * w(5.0); aRz = 0.15; break;
      case 'eat': lLx = -1.57; lRx = -1.57; rootY = -0.45; aLx = -0.8; aRx = -1.3 - 0.7 * Math.max(0, w(3.2)); aRz = -0.2; break;
      case 'sitPoint': lLx = -1.57; lRx = -1.57; rootY = -0.45; aLx = -0.75; aRx = -1.4; aRz = 0.9; break;
      case 'pat': aRx = -2.35 + 0.15 * Math.sin(t * 12); aRz = -0.55; aLx = -0.5; aLz = 0.3; break;
      case 'shrug': aLx = -0.35; aLz = -0.55; aRx = -0.35; aRz = 0.55; hZ = 0.14; break;
      case 'wave': aRx = -0.2; aRz = 2.55 + 0.3 * w(10); break;
      case 'cheer': aLx = -2.8 + 0.2 * w(9); aRx = -2.8 + 0.2 * w(9, 1); aLz = -0.2; aRz = 0.2; break;
      case 'flail': aLx = -0.9 + 0.6 * w(13); aRx = -0.9 - 0.6 * w(13); aLz = -0.4; aRz = 0.4; break;
      case 'gulp': aRx = -0.75; aRz = -0.55; aLx = -0.15; break;
      case 'stomp': aLz = -0.12; aRz = 0.12; break;
      case 'ponder': aRx = -1.6; aRz = -0.5; aLx = -0.9; aLz = 0.6; break;
    }
    if (st.armR) { aRx = st.armR[0]; aRz = st.armR[1]; }
    if (st.armL) { aLx = st.armL[0]; aLz = st.armL[1]; }
    this.armL.rotation.set(aLx, 0, aLz); this.armR.rotation.set(aRx, 0, aRz);
    this.legL.rotation.set(lLx, 0, 0); this.legR.rotation.set(lRx, 0, 0);
    this.body.position.y = bY + rootY;
    this.body.rotation.set(bRx + (st.lean || 0), 0, bRz);
    // mirada
    let yaw = hY, pitch = hX;
    if (st.look) {
      const dx = st.look[0] - st.x, dz = st.look[2] - st.z;
      let a = Math.atan2(dx, dz) - (st.ry || 0);
      while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
      yaw = clamp(a, -1.15, 1.15);
      const dy = st.look[1] - ((st.y || 0) + 4.6 * (this.o.scale ?? 1));
      pitch += clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.45, 0.45) * (st.pitchK ?? 1);
    }
    if (st.headYaw != null) yaw = st.headYaw;
    this.head.rotation.set(pitch, yaw, hZ);
    // cara
    const talk = !!st.talk;
    const open = talk && (Math.sin(t * 2 * Math.PI * 4.2 + seed) + 0.55 * Math.sin(t * 2 * Math.PI * 6.9 + seed * 3)) > 0.05;
    const blink = !st.noBlink && ((t + seed * 1.37) % 3.6) < 0.11;
    this.faceMat.map = faceTexture(this.faceKey, this.faceStyle, st.face || 'neutral', open, blink);
    // palidez
    this.skinMat.color.copy(this.skinBase).lerp(new THREE.Color('#f4f4f2'), clamp(st.pale || 0, 0, 1));
    // bloques
    let y = 0, k = 0;
    const visibles = this.blocks.filter((b) => b.t == null || t >= b.t);
    const n = visibles.length;
    const sway = st.sway ?? 0.35;
    for (const b of this.blocks) {
      const vis = b.t == null || t >= b.t;
      b.mesh.visible = vis;
      if (!vis) continue;
      let sc = 1;
      if (b.t != null) {
        const u = (t - b.t) / 0.3;
        if (u < 1) { const c1 = 2.2, c3 = c1 + 1; sc = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); sc = Math.max(0.001, sc); }
      }
      const f = n > 1 ? k / n : 0;
      const sx = Math.sin(t * 1.6 + seed) * sway * Math.pow(f, 1.6) * Math.min(6, n * 0.12);
      const sz = Math.cos(t * 1.25 + seed * 2) * sway * 0.6 * Math.pow(f, 1.6) * Math.min(6, n * 0.12);
      b.mesh.scale.setScalar(sc);
      b.mesh.position.set(b.jx + sx, y + (b.h * sc) / 2, b.jz + sz);
      b.mesh.rotation.set(0, b.jr, 0);
      y += b.h * sc;
      k++;
    }
    this.stack.rotation.set(st.stackTilt || 0, 0, st.stackTiltZ || 0);
    if (this.prop) this.prop.visible = !!st.prop;
    this.root.visible = st.visible !== false;
  }

  // altura (mundo) de la cima de la pila, aproximada
  topWorld() {
    const v = new THREE.Vector3(0, 0, 0);
    let top = this.blocks.filter((b) => b.mesh.visible).at(-1);
    if (top) { top.mesh.getWorldPosition(v); v.y += top.h / 2; }
    else { this.stack.getWorldPosition(v); }
    return v;
  }
}
