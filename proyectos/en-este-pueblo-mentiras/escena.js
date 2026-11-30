// "En este pueblo, cada vez que mientes, te sale un bloque en la cabeza"
// Escena completa: reparto, guion de cámara, luz, subtítulos y pegatinas. frame(t) es función pura de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildTextures, buildWorld, car, LAMPS, WIN, M, FONT, mulberry32 } from './mundo.js';
import { Char } from './personajes.js';

const W = 1080, H = 1920;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const eio = (u) => { u = clamp(u, 0, 1); return -(Math.cos(Math.PI * u) - 1) / 2; };
const eo = (u) => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let PAL, LIN, BYLINE = {};
const w = (l, i) => BYLINE[l][i].s;
const we = (l, i) => BYLINE[l][i].e;
const Ls = (n) => LIN.find((l) => l.line === n).s;
const Le = (n) => LIN.find((l) => l.line === n).e;

let renderer, scene, camera, sun, hemi, sky, comp, cg, END, fill;
const C = {};          // personajes por nombre
const CROWD = [];      // gente del pueblo
const CARS = [];
export const EVENTS = { pop: [], bigpop: [], bonk: [], ding: [], sting: [], boom: [], whoosh: [], step: [], laugh: [] };

// ---------------------------------------------------------------- reparto
const LOOK = {
  hero:   { id: 'hero', skin: '#e9b48c', shirt: '#25335c', deco: 'star', pants: '#4f7bb8', hair: 'cap', hairColor: '#5a3a22', capColor: '#d8352b', shoes: '#f2f2f2', seed: 3 },
  lucia:  { id: 'lucia', skin: '#f1c7a2', shirt: '#36a88a', deco: 'logo', logo: '#ffe066', pants: '#f0ece2', hair: 'ponytail', hairColor: '#b5532a', face: { freckles: true, lashes: true }, shoes: '#f26b5b', seed: 7 },
  paco:   { id: 'paco', skin: '#e2a982', shirt: '#8a5a33', deco: 'vest', vest: '#7a4e2c', sleeve: '#f4f1ea', pants: '#55595f', hair: 'baldsides', hairColor: '#3a2b22', face: { mustache: '#3a2b22' }, seed: 11 },
  suegra: { id: 'suegra', skin: '#f0caa9', shirt: '#7d4f9c', deco: 'cardigan', pants: '#5c3f73', hair: 'bun', hairColor: '#cfcfcf', face: { glasses: true, blush: true }, seed: 13 },
  ramon:  { id: 'ramon', skin: '#d39b77', shirt: '#b8352f', deco: 'plaid', pants: '#3d3f45', hair: 'short', hairColor: '#2a2a2a', face: { beard: '#2a2a2a' }, wide: 1.18, seed: 17 },
  mayor:  { id: 'mayor', skin: '#e8ba98', shirt: '#24262d', deco: 'suit', pants: '#24262d', hair: 'short', hairColor: '#a8a8a8', face: { mustache: '#8e8e8e' }, shoes: '#111', seed: 19 },
  mom:    { id: 'mom', skin: '#e9b48c', shirt: '#c95b72', deco: 'apron', pants: '#3f4a66', hair: 'bun', hairColor: '#4a2a1a', face: { lashes: true, blush: true }, seed: 23 },
  kid:    { id: 'kid', skin: '#f2c9a5', shirt: '#f2c230', deco: 'stripes', stripe: '#ff7a4d', pants: '#3a6fb0', hair: 'spiky', hairColor: '#d9a441', shortSleeves: true, scale: 0.74, seed: 29 },
  dad:    { id: 'dad', skin: '#c98e6a', shirt: '#4a7fb5', deco: 'sweater', pants: '#6b5a48', hair: 'short', hairColor: '#2a1d14', seed: 31 },
  tomas:  { id: 'tomas', skin: '#d8a07a', shirt: '#3d8a4a', deco: 'sweater', pants: '#5a4a3a', hair: 'short', hairColor: '#4a2f1d', face: { mustache: '#4a2f1d' }, seed: 37 },
  marta:  { id: 'marta', skin: '#f3cdb0', shirt: '#e86f9a', deco: 'logo', logo: '#ffffff', pants: '#3b3b55', hair: 'long', hairColor: '#2b1a12', face: { lashes: true }, seed: 41 },
  boss:   { id: 'boss', skin: '#e9c3a3', shirt: '#f4f1ea', deco: 'tie', sleeve: '#f4f1ea', pants: '#3a3d48', hair: 'short', hairColor: '#6b6b6b', face: { glasses: true }, seed: 43 },
  cand:   { id: 'cand', skin: '#b97a55', shirt: '#5b8fd6', deco: 'sweater', pants: '#2f3542', hair: 'spiky', hairColor: '#1b1b1b', seed: 47 },
};
const CROWD_LOOKS = (() => {
  const r = mulberry32(99);
  const skins = ['#f1c7a2', '#e2a982', '#c98e6a', '#9c6644', '#f3d3b8', '#d8a07a', '#7d4e33'];
  const shirts = ['#e05a47', '#4a90d9', '#f2b134', '#6cbf6a', '#9b6fd1', '#ef7fb0', '#3fb7b0', '#f28c38', '#ffffff', '#55606e', '#c9473b', '#2f8f5b', '#e6c86e', '#7aa7d9'];
  const decos = ['sweater', 'logo', 'stripes', null, 'sweater', 'tie', null, 'logo'];
  const pants = ['#34495e', '#5a4a3a', '#2f3542', '#6b7b8c', '#3b3b55', '#7a5a3a'];
  const hairs = ['short', 'long', 'bun', 'spiky', 'ponytail', 'short', 'baldsides', 'cap'];
  const hc = ['#2b1a12', '#4a2f1d', '#d9a441', '#1b1b1b', '#b5532a', '#cfcfcf', '#6b4a2b'];
  return Array.from({ length: 14 }, (_, i) => ({
    id: 'c' + i, skin: skins[i % skins.length], shirt: shirts[i], deco: decos[i % decos.length], stripe: '#ffffff', logo: '#ffffff',
    pants: pants[i % pants.length], hair: hairs[i % hairs.length], hairColor: hc[(i * 3) % hc.length], capColor: shirts[(i + 5) % 14],
    shortSleeves: i % 3 === 0, face: i % 4 === 1 ? { lashes: true } : i % 5 === 2 ? { glasses: true } : i % 7 === 3 ? { mustache: '#2b1a12' } : {},
    seed: 100 + i * 7,
  }));
})();

// bloques: n fijos + apariciones
const blk = (n, s = [1.0, 0.8, 1.0]) => Array.from({ length: n }, () => ({ s }));

// ---------------------------------------------------------------- utilidades de movimiento
function pathAt(t, keys) {
  // keys: [[t, x, z], ...] interpolación lineal; devuelve posición, rumbo y fase de paso
  if (t <= keys[0][0]) return { x: keys[0][1], z: keys[0][2], moving: false, dist: 0, ry: null };
  let dist = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, x0, z0] = keys[i], [t1, x1, z1] = keys[i + 1];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    if (t < t1) {
      const u = (t - t0) / (t1 - t0);
      return { x: lerp(x0, x1, u), z: lerp(z0, z1, u), moving: seg > 0.05, dist: dist + seg * u, ry: seg > 0.05 ? Math.atan2(x1 - x0, z1 - z0) : null };
    }
    dist += seg;
  }
  const k = keys[keys.length - 1];
  return { x: k[1], z: k[2], moving: false, dist, ry: null };
}
function circleWalk(t, cx, cz, r, speed, ph) {
  const a = ph + (t * speed) / r;
  return { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), ry: Math.atan2(-Math.sin(a), Math.cos(a)), walk: t * speed * 1.25 };
}
function pingPong(t, x0, z0, x1, z1, speed, off) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const p = ((t * speed + off) % (2 * L) + 2 * L) % (2 * L);
  const fwd = p < L, s = fwd ? p : 2 * L - p, u = s / L;
  return { x: lerp(x0, x1, u), z: lerp(z0, z1, u), ry: fwd ? Math.atan2(x1 - x0, z1 - z0) : Math.atan2(x0 - x1, z0 - z1), walk: t * speed * 1.25 };
}
const face = (fromX, fromZ, toX, toZ) => Math.atan2(toX - fromX, toZ - fromZ);

// ---------------------------------------------------------------- tiempos clave (anclados a palabras)
let T = {};
function computeTimes() {
  T = {
    popTomas: w(1, 8) + 0.12,
    popKid: w(2, 3) + 0.02,
    popPaco: w(3, 8) + 0.02,
    bonk1: w(4, 10) - 0.05, bonk2: w(4, 14) - 0.02,
    popCand: w(5, 7) + 0.25,
    tenSec: w(5, 11),
    pum1: w(16, 10), pum2: w(16, 11), pum3: w(16, 12),
    dusk0: Ls(16) + 0.05, dusk1: Ls(16) + 1.6,
    turnHeads: w(16, 2),
    mayorTurn0: Ls(19) - 0.05, mayorTurn1: w(19, 5),
    mayorWalk: Ls(22) - 0.2,
  };
  // cortes de plano
  T.cut = [
    0,
    w(1, 11),           // 1 -> 2 revelación
    Ls(2) - 0.12,       // niño
    w(3, 0) - 0.1,      // Paco y la suegra
    w(3, 6),            // primer plano Paco
    Ls(4) - 0.1,        // Ramón caminando
    w(4, 6),            // puerta
    Ls(5) - 0.1,        // cartel póker
    w(5, 5),            // entrevista
    Ls(6) - 0.1,        // torre hacia abajo
    w(6, 8),            // 47
    Ls(7) - 0.08,       // alcalde jura
    w(7, 6),            // el pueblo se ríe
    Ls(8) - 0.1,        // yo
    w(8, 4),            // catorce años
    Ls(9) - 0.12,       // madre
    Ls(10) - 0.1,       // Lucía en su porche
    Ls(11) - 0.1,       // di una mentira
    w(11, 5),           // delante de todos
    Ls(12) - 0.1,       // pingüino
    w(12, 4),           // nada (cenital)
    Ls(13) - 0.08,      // brócoli
    w(13, 4),           // nada (gente)
    Ls(14) - 0.08,      // deberes
    w(14, 6),           // nada de nada
    Ls(15) - 0.1,       // Lucía blanca
    Ls(16) - 0.1,       // oímos algo
    w(16, 10) - 0.25,   // pum pum pum
    Ls(17) - 0.1,       // tres bloques más
    Ls(18) - 0.15,      // cincuenta
    Ls(19) - 0.1,       // se giró
    w(19, 4),           // me miró a mí
    Ls(20) - 0.15,      // nunca había mentido
    Ls(21) - 0.1,       // catorce años cargando
    Ls(22) - 0.1,       // viene a por mí
    Ls(23) - 0.1,       // final
  ];
}

// ---------------------------------------------------------------- estados del reparto en el instante t
const HERO_B = [-2.6, 12], LUCIA_B = [2.6, 12];
const MAYOR = [0, -23.7], MAYOR_Y = 0.8;
function crowdRing(i, n) {
  const a = lerp(-Math.PI * 0.86, -Math.PI * 0.14, i / (n - 1));
  const r = 7.4 + (i % 2) * 1.6;
  return [r * Math.cos(a), 12 + r * Math.sin(a) * 0.95];
}

function states(t) {
  const S = {};
  const cut = T.cut;
  const stateB = t >= cut[17], stateC = t >= cut[34], stateL = t >= cut[12] && t < cut[13];
  const dusk = t >= T.dusk0;
  const mayorLook = [MAYOR[0], 30, MAYOR[1]];

  // --- alcalde
  {
    let st = { x: MAYOR[0], z: MAYOR[1], y: MAYOR_Y, ry: 0, pose: 'idle', face: 'neutral', sway: 0.2 };
    if (t >= cut[11] && t < cut[12]) Object.assign(st, { pose: 'chest', talk: t > w(7, 0) && t < we(7, 5), face: 'sad' });
    if (t >= cut[12] && t < cut[13]) Object.assign(st, { pose: 'shrug', face: 'sad' });
    if (t >= cut[9] && t < cut[11]) Object.assign(st, { face: 'neutral', pose: 'idle' });
    if (t >= cut[26] && t < T.mayorTurn0) Object.assign(st, { ry: Math.PI, look: [0, 40, -40], face: 'stern', pitchK: 0.15 });
    if (t >= T.mayorTurn0) {
      const u = eio((t - T.mayorTurn0) / (T.mayorTurn1 - T.mayorTurn0));
      Object.assign(st, { ry: lerp(Math.PI, 0.02, u), face: t > T.mayorTurn1 - 0.3 ? 'angry' : 'stern', noBlink: t > T.mayorTurn1 - 0.3 && t < cut[32] });
    }
    if (t >= cut[32]) Object.assign(st, { face: 'angry', pose: 'idle', sway: 0.3 });
    if (t >= T.mayorWalk) {
      const k = [[T.mayorWalk, 0, -23.7], [T.mayorWalk + 0.5, -2.4, -23.3], [T.mayorWalk + 1.0, -2.4, -21.4], [T.mayorWalk + 1.3, -2.2, -20.5], [T.mayorWalk + 1.6, -2.0, -19.5], [T.mayorWalk + 6.0, -1.0, -7.0], [99, -1.0, -7.0]];
      const p = pathAt(t, k);
      const yy = p.z < -21.5 ? 0.8 : p.z < -20.1 ? 0.4 : 0;
      Object.assign(st, { x: p.x, z: p.z, y: yy, ry: p.ry ?? 0.0, walk: p.moving ? p.dist * 1.05 : null, walkAmp: 0.8, pose: 'stomp', face: 'angry', sway: 0.55 });
    }
    S.mayor = st;
  }

  // --- protagonista
  {
    let st;
    if (!stateB) {
      if (t < cut[15]) st = { x: -23.4, z: -4.0, ry: face(-23.4, -4.0, -17, 2), pose: t < cut[14] ? 'self' : 'idle', face: t < cut[14] ? 'smile' : 'proud' };
      else st = { x: -25.5, z: -5.0, ry: -Math.PI / 2 + 0.5, pose: 'idle', face: 'grin', look: [-28, 5.6, -5] };
      if (t >= cut[14] && t < cut[15]) st.look = [-22.2, 11, -2.6];
    } else {
      st = { x: HERO_B[0], z: HERO_B[1], ry: Math.PI / 2, pose: 'idle', face: 'neutral', look: [LUCIA_B[0], 4.6, LUCIA_B[1]] };
      if (t < cut[19]) st.face = 'neutral';
      if (t >= cut[19] && t < cut[20]) Object.assign(st, { pose: 'penguin', face: 'grin', talk: t < we(12, 2) });
      if (t >= cut[20] && t < cut[21]) Object.assign(st, { face: 'neutral', look: [-2.4, 14, 13] });
      if (t >= cut[21] && t < cut[22]) Object.assign(st, { pose: 'hold', prop: true, face: 'forced', talk: t < we(13, 3) });
      if (t >= cut[22] && t < cut[23]) Object.assign(st, { pose: 'hold', prop: true, face: 'neutral' });
      if (t >= cut[23] && t < cut[25]) Object.assign(st, { pose: 'chest', face: 'smug', talk: t < we(14, 5) });
      if (t >= cut[25] && t < cut[26]) Object.assign(st, { face: 'worried' });
      if (t >= cut[26]) Object.assign(st, { look: t > T.turnHeads ? mayorLook : st.look, face: 'worried', pitchK: 0.3 });
      if (t >= cut[30]) Object.assign(st, { face: 'shock', look: [S.mayor.x, 5.4, S.mayor.z] });
      if (t >= cut[35]) Object.assign(st, { ry: 0.12, look: null, headYaw: Math.sin((t - cut[35]) * 1.3) * 0.25 - 0.1, face: 'gulp', pose: 'gulp' });
    }
    S.hero = st;
  }

  // --- Lucía
  {
    let st;
    if (!stateB) st = { x: -26.6, z: 6.4, ry: Math.PI / 2 - 0.35, pose: 'cross', face: 'suspicious', look: [-23.0, 4.5, -3.0] };
    else {
      st = { x: LUCIA_B[0], z: LUCIA_B[1], ry: -Math.PI / 2, pose: 'cross', face: 'suspicious', look: [HERO_B[0], 4.6, HERO_B[1]] };
      if (t < cut[18]) Object.assign(st, { pose: 'point', talk: t > w(11, 0) - 0.02 && t < we(11, 4), face: 'smug' });
      if (t >= cut[18] && t < cut[19]) Object.assign(st, { pose: 'point', face: 'smug' });
      if (t >= cut[20]) st.face = 'suspicious';
      if (t >= cut[22]) st.face = 'worried';
      if (t >= cut[24]) st.face = 'shock';
      if (t >= cut[25]) { st.pale = sm((t - w(15, 0) - 0.1) / 1.1); st.face = 'shock'; st.pose = 'idle'; }
      if (t >= cut[26]) { st.pale = 1; st.pose = 'idle'; st.look = t > T.turnHeads ? mayorLook : st.look; st.pitchK = 0.3; }
      if (t >= cut[35]) Object.assign(st, { x: 2.0, z: 13.6, ry: -Math.PI / 2 - 0.5, look: [HERO_B[0], 4.6, HERO_B[1]], face: 'worried', pitchK: 1 });
    }
    S.lucia = st;
  }

  // --- Paco y su suegra (terraza del café)
  S.paco = { x: 24.7, z: -9.5, ry: -0.8, pose: 'eat', face: 'forced', look: null, headYaw: -0.3 };
  if (t >= w(3, 0) - 0.05 && t < we(3, 4)) Object.assign(S.paco, { pose: 'sitTalk', talk: true });
  if (t >= T.popPaco) Object.assign(S.paco, { face: 'worried', pose: 'sit', look: null, headYaw: 0.1 });
  S.suegra = { x: 22.6, z: -10.8, ry: 0.75, pose: 'sit', face: t >= T.popPaco + 0.1 ? 'angry' : 'proud', look: [24.7, 4.4, -9.5] };

  // --- Ramón
  {
    const k = [[cut[5], -21.0, -0.5], [cut[6] - 0.1, -22.6, -13.5], [cut[6], -25.6, -17], [T.bonk1, -28.4, -17], [T.bonk1 + 0.3, -27.2, -17], [T.bonk2 - 0.45, -27.2, -17], [T.bonk2, -28.4, -17], [T.bonk2 + 0.35, -27.1, -17], [99, -27.1, -17]];
    const p = pathAt(t, k);
    let st = { x: p.x, z: p.z, ry: p.ry ?? -Math.PI / 2, walk: p.moving ? p.dist * 1.1 : null, pose: 'idle', face: 'neutral', sway: 0.25 };
    if (t >= cut[6]) {
      st.ry = -Math.PI / 2;
      let tilt = 0;
      for (const tb of [T.bonk1, T.bonk2]) if (t > tb) tilt += -0.32 * Math.exp(-(t - tb) * 3.5) * Math.cos((t - tb) * 13);
      st.stackTilt = tilt;
      const bumping = (t > T.bonk1 && t < T.bonk1 + 0.5) || (t > T.bonk2 && t < T.bonk2 + 0.5);
      if (bumping) Object.assign(st, { pose: 'flail', face: 'shock', walk: null });
      else if (t > T.bonk1) st.face = 'angry';
    }
    if (stateB) Object.assign(st, { x: -16, z: 14, ry: face(-16, 14, 0, 12), walk: null, stackTilt: 0, face: 'shock', look: [0, 4.5, 12] });
    if (stateB && t > T.turnHeads) st.look = mayorLook;
    S.ramon = st;
  }

  // --- madre
  S.mom = { x: -27.9, z: -5.0, ry: Math.PI / 2 - 0.35, pose: 'pat', face: 'smile', look: [-25.5, 5, -5], visible: t >= cut[15] && !stateB };

  // --- Tomás y Marta (gancho), niño y padre
  S.tomas = { x: 4.0, z: 9.0, ry: -0.35, headYaw: -0.3, pose: t < T.popTomas ? 'talk' : 'shock', talk: t < T.popTomas - 0.1, face: t < T.popTomas ? 'smile' : 'shock', look: null };
  S.marta = { x: 1.0, z: 10.4, ry: 1.9, pose: 'idle', face: t < T.popTomas + 0.1 ? 'neutral' : 'smug', look: [4.0, 5.2, 9.0] };
  S.kid = { x: -5.6, z: 1.4, ry: -Math.PI / 2 + 0.55, pose: t < T.popKid ? 'talk' : 'gulp', talk: t > Ls(2) && t < we(2, 1), face: t < T.popKid ? 'grin' : 'worried', look: null, headYaw: -0.25 };
  S.dad = { x: -8.2, z: 0.2, ry: 1.0, pose: t < T.popKid + 0.2 ? 'idle' : 'cross', face: t < T.popKid + 0.2 ? 'neutral' : 'suspicious', look: [-5.6, 3.6, 1.4] };

  // --- entrevista
  S.boss = { x: 25.2, z: 12, ry: -Math.PI / 2 + 0.45, pose: 'sit', face: 'neutral', look: [22.0, 4.2, 12] };
  if (t > T.popCand + 0.25) Object.assign(S.boss, { pose: 'sitPoint', face: 'stern' });
  S.cand = { x: 22.0, z: 12, ry: Math.PI / 2 - 0.45, pose: 'sitTalk', talk: t > w(5, 6) && t < T.popCand - 0.05, face: 'smile', look: [25.2, 4.2, 12] };
  if (t > T.popCand) Object.assign(S.cand, { pose: 'sit', talk: false, face: 'shock' });
  if (t > T.tenSec - 0.25) {
    const p = pathAt(t, [[T.tenSec - 0.25, 22.0, 12], [T.tenSec + 0.2, 21.6, 13.6], [T.tenSec + 3, 20.8, 22]]);
    Object.assign(S.cand, { x: p.x, z: p.z, ry: p.ry ?? 0, walk: p.moving ? p.dist * 1.2 : null, pose: 'idle', face: 'sad', look: null });
  }

  // la gente secundaria se une al corro en el estado B
  if (stateB) {
    const extra = ['tomas', 'marta', 'kid', 'dad'];
    const spots = [[-10.5, 15.5], [10.5, 15.0], [-8.8, 17.6], [8.6, 17.2]];
    extra.forEach((id, i) => { const [x, z] = spots[i]; Object.assign(S[id], { x, z, ry: face(x, z, 0, 12), pose: 'idle', talk: false, face: 'shock', look: [0, 4.6, 12] }); });
    S.cand.visible = false;
  }

  // --- la gente
  CROWD.forEach((c, i) => {
    let st;
    if (stateC) {
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
      const x = side * (6.5 + (row % 3) * 2.2), z = 2 + row * 2.0;
      st = { x, z, ry: face(x, z, 0, -10), pose: i % 3 === 0 ? 'handsHead' : 'idle', face: i % 2 ? 'shock' : 'worried', look: [S.mayor.x, 6, S.mayor.z] };
    } else if (stateB) {
      const [x, z] = crowdRing(i, CROWD.length);
      st = { x, z, ry: face(x, z, 0, 12), pose: 'idle', face: 'neutral', look: [i % 2 ? HERO_B[0] : LUCIA_B[0], 4.6, 12] };
      if (t >= cut[19]) st.look = [HERO_B[0], 4.6, 12];
      if (t >= cut[20]) st.face = i % 3 ? 'suspicious' : 'neutral';
      if (t >= cut[22]) st.face = 'worried';
      if (t >= cut[24]) { st.face = 'shock'; st.pose = i % 2 ? 'shock' : 'handsHead'; }
      if (t >= cut[25]) { st.pose = 'idle'; }
      if (t > T.turnHeads) { st.look = mayorLook; st.face = 'shock'; st.pitchK = 0.3; }
    } else if (stateL) {
      const x = -7.5 + (i % 6) * 3.0 + (Math.floor(i / 6) % 2) * 1.4, z = -16.5 + Math.floor(i / 6) * 2.6;
      st = { x, z, ry: Math.PI + (i % 3 - 1) * 0.15, pose: 'laugh', face: 'laugh', look: [0, 5.6, -23.7] };
      if (i >= 12) st.visible = false;
    } else {
      // vida del pueblo
      if (i === 0) st = circleWalk(t, -12, -5, 7.2, 3.2, 0);
      else if (i === 1) st = circleWalk(t, -12, -5, 7.2, 3.2, Math.PI);
      else if (i === 2) st = pingPong(t, -18, 20, 18, 20, 3.4, 5);
      else if (i === 3) st = pingPong(t, 18, -18, 18, 22, 3.0, 12);
      else if (i === 4) st = pingPong(t, -16, 22, -16, -24, 3.2, 20);
      else if (i === 5) st = { x: -2.6, z: -16.0, ry: Math.PI, pose: 'idle', look: [0, 6, -23.7] };
      else if (i === 6) st = { x: 2.8, z: -15.6, ry: Math.PI, pose: 'idle', look: [0, 6, -23.7] };
      else if (i === 7) st = { x: 9.5, z: -9.0, ry: Math.PI / 2, pose: 'talk', talk: true, look: [12, 4.6, -9.0] };
      else if (i === 8) st = { x: 12.0, z: -9.0, ry: -Math.PI / 2, pose: 'cross', look: [9.5, 4.6, -9.0] };
      else if (i === 9) st = { x: -7.0, z: -15.0, ry: 0, pose: 'sit', y: 0.05 };
      else if (i === 10) st = { x: 14.4, z: 0.4, ry: face(14.4, 0.4, 11.6, 1.6), pose: 'idle', face: 'sad', look: [12.5, 3.6, -1.0] };
      else if (i === 11) st = { x: 21.6, z: -15.0, ry: Math.PI / 2, pose: 'eat' };
      else if (i === 12) st = { x: 24.4, z: -15.0, ry: -Math.PI / 2, pose: 'sitTalk', talk: true };
      else st = pingPong(t, -4, -11, 5, -11, 2.6, 3);
      st.pose = st.pose || 'idle';
      if (st.walk != null) st.pose = 'idle';
      st.face = st.face || (i % 3 ? 'neutral' : 'smile');
    }
    S['c' + i] = st;
  });
  return S;
}

// ---------------------------------------------------------------- cámara: un plano por corte
function camPlan(t) {
  const cut = T.cut;
  let k = 0;
  while (k < cut.length - 1 && t >= cut[k + 1]) k++;
  const t0 = cut[k], t1 = k + 1 < cut.length ? cut[k + 1] : END;
  const u = clamp((t - t0) / (t1 - t0), 0, 1);
  const mv = (p0, p1, l0, l1, fov = 58, e = eio) => ({ p: V(...p0).lerp(V(...p1), e(u)), l: V(...l0).lerp(V(...l1), e(u)), fov });
  const lin = (x) => x * 0.55 + eio(x) * 0.45;
  switch (k) {
    case 0: return mv([5.4, 5.5, 19.6], [5.0, 5.4, 18.4], [3.3, 4.7, 9.0], [3.4, 4.7, 9.0], 54, lin);
    case 1: return mv([5.0, 5.4, 18.4], [7.5, 23, 31], [3.4, 4.7, 9.0], [0, 9, -14], 60, eio);
    case 2: return mv([-7.6, 4.4, 7.8], [-7.3, 4.2, 6.8], [-5.8, 3.3, 1.4], [-5.8, 3.3, 1.4], 52, lin);
    case 3: return mv([18.4, 6.2, -2.2], [19.1, 6.0, -2.9], [24.0, 4.0, -9.8], [24.0, 4.0, -9.8], 56, lin);
    case 4: return mv([20.9, 5.3, -6.3], [21.4, 5.4, -6.9], [24.7, 5.5, -9.5], [24.7, 5.9, -9.5], 50, lin);
    case 5: return mv([-15.8, 6.8, -17.5], [-16.2, 6.6, -15.0], [-21.4, 4.6, -4.0], [-22.4, 5.0, -11.5], 58, lin);
    case 6: return mv([-18.6, 6.6, -6.8], [-19.4, 7.0, -7.8], [-27.6, 6.8, -17], [-27.9, 7.2, -17], 60, lin);
    case 7: return mv([8.2, 4.2, 3.6], [9.4, 4.0, 2.4], [12.5, 3.7, -1.0], [12.5, 3.6, -1.0], 54, lin);
    case 8: return mv([19.4, 6.2, 20.2], [19.9, 6.0, 19.2], [23.6, 3.6, 12.0], [23.6, 3.6, 12.0], 56, lin);
    case 9: return mv([7.5, 46, -9.5], [5.6, 7.6, -9.5], [0, 44, -23.7], [0, 5.0, -23.7], 56, eio);
    case 10: return mv([0, 9, 12], [0, 10, 9], [0, 19, -23.7], [0, 20, -23.7], 62, lin);
    case 11: return mv([2.6, 5.0, -16.8], [2.2, 5.1, -17.6], [0, 5.4, -23.7], [0, 5.5, -23.7], 46, lin);
    case 12: return mv([6.2, 8.6, -22.8], [6.6, 8.8, -22.2], [0, 3.8, -14.0], [-0.5, 3.8, -14.0], 60, lin);
    case 13: return mv([-17.0, 5.4, 2.8], [-17.8, 5.6, 2.0], [-23.4, 4.2, -4.0], [-23.4, 4.4, -4.0], 54, lin);
    case 14: return mv([-19.6, 6.4, 0.4], [-21.4, 10.8, -1.8], [-23.4, 4.8, -4.0], [-23.4, 5.6, -4.0], 54, eio);
    case 15: return mv([-19.8, 5.6, 1.4], [-20.6, 5.6, 0.6], [-26.7, 4.3, -5.0], [-26.7, 4.4, -5.0], 54, lin);
    case 16: return mv([-20.0, 5.0, 3.0], [-21.0, 4.9, 3.6], [-26.6, 4.6, 6.4], [-26.6, 4.6, 6.4], 50, lin);
    case 17: return mv([-6.0, 6.0, 15.4], [-5.4, 5.9, 14.6], [2.6, 4.5, 11.6], [2.6, 4.6, 11.8], 56, lin);
    case 18: return mv([-13, 15, 26], [9, 15, 26], [0, 3, 9], [0, 3, 9], 60, lin);
    case 19: return mv([3.4, 5.4, 16.6], [3.0, 5.2, 15.8], [-2.6, 4.0, 12], [-2.6, 4.1, 12], 52, lin);
    case 20: return mv([-2.2, 12.0, 13.6], [-2.3, 11.4, 13.4], [-2.6, 5.0, 12.0], [-2.6, 5.0, 12.0], 50, lin);
    case 21: return mv([2.8, 5.4, 18.0], [2.2, 5.3, 17.2], [-2.2, 4.6, 12], [-2.2, 4.6, 12], 56, lin);
    case 22: return mv([0.5, 6.2, 20.5], [0.2, 6.0, 20.0], [0, 4.0, 5.0], [0, 4.0, 5.0], 60, lin);
    case 23: return mv([3.2, 5.4, 18.2], [1.6, 5.2, 18.4], [-2.6, 4.2, 12], [-2.6, 4.2, 12], 52, lin);
    case 24: return mv([-2.5, 8.0, 22.5], [-2.0, 7.6, 21.5], [0, 3.6, 8.0], [0, 3.6, 8.0], 62, lin);
    case 25: return mv([-1.8, 5.1, 16.2], [-0.8, 5.0, 15.2], [2.6, 4.9, 12], [2.6, 4.9, 12], 48, lin);
    case 26: return mv([0.4, 8.5, 24.0], [0.4, 10.5, 23.0], [0, 6, -10], [0, 14, -20], 62, eio);
    case 27: return mv([6.5, 45.5, -15.5], [6.0, 46.5, -16.0], [0, 44, -23.7], [0, 45.5, -23.7], 54, lin);
    case 28: return mv([-0.8, 6.0, 18.8], [-0.6, 6.4, 16.4], [0, 11, -22], [0, 12, -22], 56, lin);
    case 29: return mv([2.6, 3.4, -9.0], [2.2, 3.2, -10.0], [0, 18, -23.7], [0, 20, -23.7], 64, lin);
    case 30: return mv([4.8, 5.8, -19.4], [4.2, 5.7, -19.8], [0, 5.2, -23.7], [0, 5.3, -23.7], 48, lin);
    case 31: return mv([0, 5.4, -18.6], [0, 5.4, -19.6], [0, 5.35, -23.7], [0, 5.35, -23.7], 40, lin);
    case 32: return mv([-10, 7.0, -10.0], [-6.5, 6.6, -8.5], [0, 6.5, -23.7], [0, 7.0, -23.7], 60, lin);
    case 33: return mv([6.5, 5.6, -14.0], [9.5, 30, -9.0], [0, 6.0, -23.7], [0, 41, -23.7], 58, eio);
    case 34: return mv([-0.6, 3.4, -14.8], [-0.9, 3.4, -13.6], [-2.2, 6.5, -21.0], [-2.0, 6.5, -19.5], 60, lin);
    default: return mv([-1.4, 5.3, 19.6], [-1.9, 5.1, 18.2], [-2.3, 5.4, 12.0], [-2.4, 5.2, 12.0], 52, lin);
  }
}

// ---------------------------------------------------------------- luz (tarde dorada -> anochecer)
const LIGHT = {
  day:  { sun: '#ffe1b8', sunI: 3.0, sunPos: [-45, 52, 48], hemiS: '#cfe3ff', hemiG: '#7a6a52', hemiI: 1.25, skyTop: '#6fa8e6', skyHor: '#ffe2c4', fog: '#f0dcc4', exp: 1.0, lamps: 0.15, win: 0.0 },
  dusk: { sun: '#ff8a4a', sunI: 1.7, sunPos: [-70, 18, 30], hemiS: '#7f7fc4', hemiG: '#4a3a3a', hemiI: 0.85, skyTop: '#3b3f86', skyHor: '#ff9a62', fog: '#c98a7a', exp: 1.05, lamps: 2.6, win: 1.1 },
};
function applyLight(t) {
  const u = sm((t - T.dusk0) / (T.dusk1 - T.dusk0));
  const a = LIGHT.day, b = LIGHT.dusk;
  const col = (k) => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), u);
  sun.color.copy(col('sun')); sun.intensity = lerp(a.sunI, b.sunI, u);
  sun.position.set(...a.sunPos.map((v, i) => lerp(v, b.sunPos[i], u))).add(sun.target.position);
  hemi.color.copy(col('hemiS')); hemi.groundColor.copy(col('hemiG')); hemi.intensity = lerp(a.hemiI, b.hemiI, u);
  sky.material.uniforms.top.value.copy(col('skyTop')); sky.material.uniforms.hor.value.copy(col('skyHor'));
  scene.fog.color.copy(col('fog'));
  renderer.toneMappingExposure = lerp(a.exp, b.exp, u);
  for (const m of LAMPS) m.emissiveIntensity = lerp(a.lamps, b.lamps, u);
  WIN.glass.emissiveIntensity = lerp(a.win, b.win, u);
}

// ---------------------------------------------------------------- pegatinas y subtítulos
const STICK = [];
function stickers() {
  const top = (id, dy = 1.2) => () => { const v = C[id].topWorld(); v.y += dy; return v; };
  const at = (x, y, z) => () => V(x, y, z);
  const add = (t0, dur, text, anchor, o = {}) => STICK.push({ t0, t1: t0 + dur, text, anchor, ...o });
  add(T.popTomas, 0.75, '¡PUM!', top('tomas', 0.9), { size: 96, rot: -0.12 });
  add(T.popKid, 0.8, 'pum', top('kid', 0.7), { size: 62, rot: 0.1 });
  add(T.popPaco, 0.85, '¡PUM!', top('paco', 0.8), { size: 110, rot: 0.1 });
  add(T.bonk1, 0.55, '¡BONK!', at(-28.6, 13.5, -17), { size: 100, rot: -0.15, color: '#ff6a3d' });
  add(T.bonk2, 0.55, '¡BONK!', at(-28.6, 13.5, -17), { size: 112, rot: 0.12, color: '#ff6a3d' });
  add(T.popCand, 0.7, '¡PUM!', top('cand', 0.8), { size: 90, rot: -0.1 });
  add(T.tenSec, 0.9, '10 SEG', at(23.6, 6.6, 12), { size: 110, rot: -0.06, clock: true, color: '#ffffff' });
  add(w(6, 8), Le(6) - w(6, 8) + 0.25, '47', at(0, 25, -23.7), { size: 200, rot: 0.05, color: '#ffd400', box: true });
  add(w(7, 6) + 0.1, 1.3, 'JAJAJA', at(0, 9.5, -14.5), { size: 110, rot: -0.08, color: '#ffffff' });
  add(w(8, 7), 1.1, '0', top('hero', 1.0), { size: 170, rot: -0.05, color: '#ffd400', box: true });
  add(w(9, 7), 1.2, '♥', top('mom', 0.4), { size: 120, heart: true });
  add(w(10, 4), 0.9, '???', top('lucia', 0.9), { size: 110, rot: 0.08, color: '#ffffff' });
  add(w(12, 4) + 0.05, 0.5, '...', top('hero', 0.6), { size: 120, color: '#ffffff' });
  add(w(13, 4) + 0.05, 0.45, '...', at(0, 10, 6), { size: 120, color: '#ffffff' });
  add(w(14, 6), 0.9, '!!!', at(0, 10, 6), { size: 140, rot: 0.06, color: '#ff4a3d' });
  add(T.pum1, 0.5, 'PUM', () => C.mayor.topWorld().add(V(-2.8, -0.5, 0)), { size: 100, rot: -0.15 });
  add(T.pum2, 0.5, 'PUM', () => C.mayor.topWorld().add(V(2.6, 0.4, 0)), { size: 110, rot: 0.12 });
  add(T.pum3, 0.6, 'PUM', () => C.mayor.topWorld().add(V(-0.2, 1.6, 0)), { size: 124, rot: -0.05 });
  add(Ls(18) - 0.02, Le(18) - Ls(18) + 0.7, '50', at(0, 28, -23.7), { size: 260, rot: -0.04, color: '#ff4a3d', box: true });
  add(Ls(23) - 0.05, END - Ls(23), 'sweat', () => C.hero.topWorld().add(V(0.9, -0.6, 0.6)), { drop: true, size: 60 });
  add(Le(23) + 0.12, END - Le(23), '¿PARTE 2?', null, { size: 120, rot: -0.04, screen: [540, 560], color: '#ffd400' });
  for (const s of STICK) {
    if (s.text === '¡PUM!' || s.text === 'pum') EVENTS.pop.push(s.t0);
  }
}

const HL = new Set(['mentira', 'bloque', 'cabeza', 'pequeña', 'pequeño', 'tarta', 'pum', 'gordas', 'puerta', 'póker', 'diez', 'segundos', 'alcalde', 'cuarenta', 'siete', 'ninguno', 'ríe', 'yo', 'catorce', 'solo', 'sincero', 'lucía', 'todos', 'pingüino', 'nada', 'brócoli', 'deberes', 'blanca', 'plaza', 'tres', 'cincuenta', 'despacio', 'mí', 'nunca', 'mentido', 'mentiras', 'ahora', 'cuántos', 'suegra', 'entrevistas', 'ramón', 'paco', 'madre']);
let CHUNKS = [];
function buildChunks() {
  const clean = (s) => s.replace(/[«»"]/g, '');
  let cur = [];
  const flush = () => { if (cur.length) CHUNKS.push(cur); cur = []; };
  PAL.forEach((p, i) => {
    const txt = clean(p.w);
    const len = cur.reduce((a, b) => a + b.txt.length + 1, 0);
    if (cur.length && (cur.length >= 3 || len + txt.length > 16 || cur[0].line !== p.line)) flush();
    cur.push({ ...p, txt });
    if (/[,.:;!?]$/.test(txt)) flush();
  });
  flush();
  CHUNKS = CHUNKS.map((ws, i) => {
    const s = ws[0].s;
    const next = CHUNKS[i + 1];
    let e = ws[ws.length - 1].e + 0.25;
    if (next) e = Math.min(e, next[0].s);
    let hi = ws.findIndex((x) => HL.has(x.txt.toLowerCase().replace(/[^a-záéíóúüñ]/g, '')));
    return { ws, s, e, hi };
  });
}

function drawOutlined(g, text, x, y, size, fill, { stroke = '#111', lw = null, align = 'center' } = {}) {
  g.font = `700 ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.miterLimit = 2;
  g.lineWidth = lw ?? Math.max(8, size * 0.2); g.strokeStyle = stroke; g.strokeText(text, x, y);
  g.fillStyle = fill; g.fillText(text, x, y);
}

function drawCaption(g, t) {
  const c = CHUNKS.find((k) => t >= k.s && t < k.e);
  if (!c) return;
  const size = 88, y = 1300;
  const words = c.ws.map((x) => x.txt.toUpperCase());
  g.font = `700 ${size}px ${FONT}`;
  const sp = size * 0.28;
  const widths = words.map((x) => g.measureText(x).width);
  const total = widths.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const age = t - c.s, sc = age < 0.1 ? lerp(1.15, 1, eo(age / 0.1)) : 1;
  g.save(); g.translate(540, y); g.scale(sc, sc);
  let x = -total / 2;
  words.forEach((wd, i) => {
    const col = i === c.hi ? '#ffd400' : '#ffffff';
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
    drawOutlined(g, wd, x + widths[i] / 2, 0, size, col, { lw: 17 });
    g.shadowColor = 'transparent';
    x += widths[i] + sp;
  });
  g.restore();
}

function heart(g, s) {
  g.beginPath(); g.moveTo(0, s * 0.35);
  g.bezierCurveTo(-s * 0.9, -s * 0.25, -s * 0.45, -s * 0.95, 0, -s * 0.45);
  g.bezierCurveTo(s * 0.45, -s * 0.95, s * 0.9, -s * 0.25, 0, s * 0.35); g.closePath();
}

function drawStickers(g, t) {
  for (const s of STICK) {
    if (t < s.t0 || t >= s.t1) continue;
    let x, y;
    if (s.screen) [x, y] = s.screen;
    else {
      const v = s.anchor().project(camera);
      if (v.z > 1) continue;
      x = (v.x * 0.5 + 0.5) * W; y = (-v.y * 0.5 + 0.5) * H;
      x = clamp(x, 170, W - 170); y = clamp(y, 230, 1140);
    }
    const age = t - s.t0, left = s.t1 - t;
    let sc = age < 0.16 ? (() => { const u = age / 0.16, c1 = 2.4, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); })() : 1;
    sc *= 1 + 0.03 * Math.sin(age * 9);
    const alpha = clamp(left / 0.12, 0, 1);
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(s.rot || 0); g.scale(Math.max(0.01, sc), Math.max(0.01, sc));
    if (s.heart) {
      for (const [dx, dy, k] of [[0, 0, 1], [-70, 40, 0.55], [75, 30, 0.6]]) {
        g.save(); g.translate(dx, dy - age * 40 * k); heart(g, s.size * k); g.lineWidth = 10; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#ff4f7a'; g.fill(); g.restore();
      }
    } else if (s.drop) {
      const yy = Math.min(age, 0.6) * 30;
      g.translate(0, yy);
      g.beginPath(); g.moveTo(0, -s.size); g.quadraticCurveTo(s.size * 0.75, 0, 0, s.size * 0.55); g.quadraticCurveTo(-s.size * 0.75, 0, 0, -s.size); g.closePath();
      g.lineWidth = 8; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#7fd3ff'; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-s.size * 0.18, 0, 6, 12, 0.3, 0, 7); g.fill();
    } else {
      if (s.box) {
        g.font = `700 ${s.size}px ${FONT}`;
        const tw = g.measureText(s.text).width + s.size * 0.5, th = s.size * 1.05;
        g.fillStyle = '#111'; g.beginPath(); g.roundRect(-tw / 2 + 8, -th / 2 + 10, tw, th, 26); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-tw / 2, -th / 2, tw, th, 26); g.fill();
        g.lineWidth = 10; g.strokeStyle = '#111'; g.stroke();
        drawOutlined(g, s.text, 0, s.size * 0.04, s.size * 0.86, s.color || '#ffd400', { lw: s.size * 0.12 });
      } else {
        if (s.clock) {
          g.save(); g.translate(-s.size * 2.0, 0);
          g.beginPath(); g.arc(0, 0, s.size * 0.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#111'; g.stroke();
          g.beginPath(); g.moveTo(0, 0); const a = -Math.PI / 2 + age * 6; g.lineTo(Math.cos(a) * s.size * 0.36, Math.sin(a) * s.size * 0.36); g.lineWidth = 9; g.stroke();
          g.restore();
        }
        drawOutlined(g, s.text, 0, 0, s.size, s.color || '#ffd400', { lw: s.size * 0.2 });
      }
    }
    g.restore();
  }
}

// ---------------------------------------------------------------- montaje
function makeSky() {
  const geo = new THREE.SphereGeometry(500, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP;\nvoid main(){ float h = clamp(vP.y*1.6+0.05,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(h,0.8)),1.0);\n#include <colorspace_fragment>\n}',
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = -1;
  return m;
}

function broccoli() {
  const g = new THREE.Group();
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 8), M('#8bc34a')); st.position.y = 0.2; g.add(st);
  const fm = M('#2e7d32', { flat: true });
  for (const [x, y, z, r] of [[0, 0.8, 0, 0.42], [0.3, 0.68, 0.1, 0.3], [-0.3, 0.7, 0, 0.32], [0, 0.7, 0.3, 0.3], [0.05, 0.65, -0.3, 0.3]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), fm); m.position.set(x, y, z); m.castShadow = true; g.add(m);
  }
  g.rotation.x = Math.PI / 2;
  return g;
}

window.prepare = async function () {
  const f = new FontFace('Fredoka', 'url(/node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2)', { weight: '700' });
  const f6 = new FontFace('Fredoka', 'url(/node_modules/@fontsource/fredoka/files/fredoka-latin-600-normal.woff2)', { weight: '600' });
  await Promise.all([f.load(), f6.load()]); document.fonts.add(f); document.fonts.add(f6);
  PAL = await (await fetch('/build/palabras.json')).json();
  LIN = await (await fetch('/build/lineas.json')).json();
  for (const p of PAL) (BYLINE[p.line] ||= []).push(p);
  END = Le(23) + 1.25;
  computeTimes();

  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#f0dcc4', 110, 420);
  camera = new THREE.PerspectiveCamera(58, W / H, 0.3, 1200);
  hemi = new THREE.HemisphereLight('#cfe3ff', '#7a6a52', 1.25); scene.add(hemi);
  sun = new THREE.DirectionalLight('#ffe1b8', 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 260 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  sun.target.position.set(0, 0, -2); scene.add(sun.target); scene.add(sun);
  sky = makeSky(); scene.add(sky);
  fill = new THREE.DirectionalLight('#ffffff', 0.55); scene.add(fill); scene.add(fill.target);

  buildTextures();
  buildWorld(scene);
  for (const [i, col] of ['#d94b3f', '#3f7fd6', '#f2c230', '#ffffff', '#4caf50'].entries()) CARS.push({ g: car(scene, col), lane: i % 2 ? 34.5 : 39.5, dir: i % 2 ? -1 : 1, off: i * 41, v: 10 + i });
  // pastel de la suegra
  const cake = new THREE.Group();
  const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 20), M('#f7e1c8')); ck.position.y = 0.3; cake.add(ck);
  const ic = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 20), M('#ff8fb1')); ic.position.y = 0.62; cake.add(ic);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), M('#d81b3c')); ch.position.y = 0.8; cake.add(ch);
  cake.position.set(23, 2.48, -9); cake.traverse((o) => { o.castShadow = true; }); scene.add(cake);

  // sillas para los que se sientan
  const chair = (x, z, ry) => {
    const g = new THREE.Group();
    const cm = M('#3f5f7a', { rough: 0.6 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 1.4), cm); seat.position.y = 1.45; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 0.16), cm); back.position.set(0, 2.25, -0.72); g.add(back);
    for (const [lx, lz] of [[-0.62, -0.58], [0.62, -0.58], [-0.62, 0.58], [0.62, 0.58]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), M('#2d3035')); l.position.set(lx, 0.72, lz); g.add(l); }
    g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  };
  chair(24.7, -9.5, -0.8); chair(22.6, -10.8, 0.75);
  chair(21.6, -15.0, Math.PI / 2); chair(24.4, -15.0, -Math.PI / 2);
  chair(25.2, 12, -Math.PI / 2 + 0.45); chair(22.0, 12, Math.PI / 2 - 0.45);
  // reparto
  const rnd = mulberry32(5);
  for (const [k, o] of Object.entries(LOOK)) C[k] = new Char(scene, o);
  C.hero.addProp(broccoli());
  C.tomas.setBlocks([...blk(2), { s: [1, 0.8, 1], t: 0 }], rnd);
  C.marta.setBlocks(blk(1), rnd);
  C.kid.setBlocks([{ s: [0.55, 0.42, 0.55], t: 0 }], rnd);
  C.dad.setBlocks(blk(3), rnd);
  C.paco.setBlocks([...blk(2), { s: [1, 0.8, 1], t: 0 }], rnd);
  C.suegra.setBlocks(blk(2), rnd);
  C.ramon.setBlocks(blk(9, [1.3, 1.0, 1.3]), rnd);
  C.mayor.setBlocks([...blk(47), { t: 0 }, { t: 0 }, { t: 0 }], rnd);
  C.mom.setBlocks(blk(2), rnd);
  C.lucia.setBlocks(blk(1), rnd);
  C.boss.setBlocks(blk(4), rnd);
  C.cand.setBlocks([{ s: [1, 0.8, 1], t: 0 }], rnd);
  CROWD_LOOKS.forEach((o, i) => { const c = new Char(scene, o); c.setBlocks(blk(1 + ((i * 7) % 5)), rnd); CROWD.push(c); C['c' + i] = c; });
  // tiempos de aparición
  C.tomas.blocks[2].t = T.popTomas; C.kid.blocks[0].t = T.popKid; C.paco.blocks[2].t = T.popPaco; C.cand.blocks[0].t = T.popCand;
  C.mayor.blocks[47].t = T.pum1; C.mayor.blocks[48].t = T.pum2; C.mayor.blocks[49].t = T.pum3;

  stickers();
  buildChunks();
  EVENTS.bigpop.push(T.pum1, T.pum2, T.pum3);
  EVENTS.bonk.push(T.bonk1, T.bonk2);
  EVENTS.ding.push(T.tenSec);
  EVENTS.sting.push(w(14, 6), w(6, 8));
  EVENTS.boom.push(T.dusk0, Ls(18) - 0.02, w(19, 7));
  EVENTS.whoosh.push(T.cut[1], T.cut[9], T.cut[18], T.cut[33]);
  EVENTS.laugh.push(w(7, 6));
  // pasos del alcalde
  for (let t = T.mayorWalk + 0.1; t < T.mayorWalk + 5.8; t += 0.42) EVENTS.step.push(t);

  comp = document.createElement('canvas'); comp.width = W; comp.height = H;
  cg = comp.getContext('2d');
  return { end: END, cuts: T.cut, events: EVENTS, chunks: CHUNKS.length };
};

function shake(t) {
  let a = 0;
  for (const e of [...EVENTS.bigpop, ...EVENTS.bonk]) if (t > e && t < e + 0.35) a += (1 - (t - e) / 0.35) * 0.22;
  for (const e of EVENTS.step) if (t > e && t < e + 0.18 && t > T.cut[34]) a += (1 - (t - e) / 0.18) * 0.12;
  return V(Math.sin(t * 91) * a, Math.sin(t * 77 + 1) * a, 0);
}

window.frame = function (t, quality = 0.93) {
  applyLight(t);
  const S = states(t);
  for (const [k, st] of Object.entries(S)) C[k].update(t, st);
  for (const c of CARS) {
    const x = ((c.off + c.dir * c.v * t + 100) % 200 + 200) % 200 - 100;
    c.g.position.set(x, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI;
  }
  const cp = camPlan(t);
  camera.fov = cp.fov; camera.updateProjectionMatrix();
  camera.position.copy(cp.p).add(shake(t));
  camera.lookAt(cp.l);
  sky.position.copy(camera.position);
  fill.position.copy(camera.position).add(V(0, 3, 0)); fill.target.position.copy(cp.l);
  fill.intensity = lerp(0.55, 1.0, sm((t - T.dusk0) / (T.dusk1 - T.dusk0)));
  renderer.render(scene, camera);
  cg.clearRect(0, 0, W, H);
  cg.drawImage(renderer.domElement, 0, 0);
  // viñeta suave
  const vg = cg.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  cg.fillStyle = vg; cg.fillRect(0, 0, W, H);
  drawStickers(cg, t);
  drawCaption(cg, t);
  return comp.toDataURL('image/jpeg', quality);
};
