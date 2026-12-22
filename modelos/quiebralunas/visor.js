// Quiebralunas: visor y VFX. Todo lo que brilla o vuela son cubos (nada de sprites).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// ---------- CONFIG ----------
const CFG = {
  auraPorSeg: 95, rayosCada: [.5, 1.6], fragmentos: 26, bloom: .26,
  giroIdle: -.42, alto: 238,            // inclinación en reposo y alto visible (en vóxeles)
  oro: [1.35, .72, .16], blanco: [1.5, 1.2, .62], lila: [.72, .4, 1.4], humo: [.3, .14, .5],
};
const $ = i => document.getElementById(i), S = window.SWORD;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);

let renderer;
try { renderer = new THREE.WebGLRenderer({canvas: $('c'), antialias: false, powerPreference: 'high-performance'}); }
catch (e) { $('msg').textContent = 'Este navegador no tiene WebGL activo, así que no puede mostrar el modelo 3D.'; throw e; }
renderer.toneMapping = THREE.LinearToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 10, 6000);
scene.background = C('#0f4346'); scene.fog = new THREE.Fog('#0f4346', 900, 2300);
const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), CFG.bloom, .4, 1);
comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());

scene.add(new THREE.HemisphereLight('#cfe9e2', '#4a3a6c', 1.9));
const key = new THREE.DirectionalLight('#fff3dc', 3.3); key.position.set(-.7, .8, 1); scene.add(key);
const rim = new THREE.DirectionalLight('#7fe0d8', 1.8); rim.position.set(1, .3, -.8); scene.add(rim);

// ---------- MATERIAL VÓXEL: bisel oscuro en cada cubo, dispersión y vaivén en el shader ----------
const U = {uT: {value: 0}, uBurst: {value: 0}, uPow: {value: 1}};
function voxMat(glow, sway = 0) {
  const m = glow ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({roughness: .62, metalness: .08});
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, {uSway: {value: calm ? 0 : sway}});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aSeed; uniform float uT,uBurst,uSway; varying vec2 vU; varying float vY;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vU=uv; vec3 ip=instanceMatrix[3].xyz; vY=ip.y;
      float b=clamp(uBurst*1.7-(ip.y+60.)/240.*.7,0.,1.); float a=aSeed*6.283;
      transformed*=1.-b*.55; if(b>.985) transformed*=0.;
      transformed+=b*b*vec3(cos(a+b*3.)*(40.+aSeed*150.),(fract(aSeed*17.)-.35)*190.,sin(a+b*3.)*(40.+aSeed*150.));
      float d=max(0.,32.-ip.y); transformed.x+=uSway*sin(uT*1.6-d*.06)*d*d*.004; transformed.z+=uSway*cos(uT*1.25-d*.07)*d*d*.003;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT,uPow; varying vec2 vU; varying float vY;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q=min(vU,1.-vU); float e=min(q.x,q.y);` + (glow
        ? 'float w=.5+.5*sin(vY*.075-uT*2.6); diffuseColor.rgb*=(.62+.6*w*w*w)*(.55+.45*uPow)*mix(.8,1.,smoothstep(0.,.12,e));'
        : 'diffuseColor.rgb*=mix(.76,1.03,smoothstep(.0,.13,e));'));
  };
  m.customProgramCacheKey = () => 'vox' + glow; return m;
}
const cube = new THREE.BoxGeometry(1, 1, 1);
function voxMesh(list, glow, sway) {   // list: [x,y,z,THREE.Color]
  const g = cube.clone(), m = new THREE.InstancedMesh(g, voxMat(glow, sway), list.length), M = new THREE.Matrix4();
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from(list, () => Math.random()), 1));
  list.forEach((v, i) => { m.setMatrixAt(i, M.makeTranslation(v[0], v[1], v[2])); m.setColorAt(i, v[3]); });
  m.frustumCulled = false; return m;
}

// ---------- ESPADA ----------
const raw = Uint8Array.from(atob(S.b64), c => c.charCodeAt(0)), cols = S.cols.map(c => C(c)), glow = new Set(S.glow);
const lists = S.parts.map(() => [[], []]), blade = [];
for (let i = 0; i < raw.length; i += 6) {
  const [x, y, z, c, p, oc] = raw.subarray(i, i + 6), g = glow.has(c), P = [x + S.min[0], y + S.min[1], z + S.min[2]];
  const ao = lerp(1.12, .62, clamp((oc - 8) / 14));      // oclusión: rincones más oscuros
  lists[p][+g].push([...P, cols[c].clone().multiplyScalar(g ? 1.55 : ao)]);
  if (p === 0) blade.push(P);
}
$('n').textContent = S.total.toLocaleString('es-ES', {useGrouping: 'always'});
const sword = new THREE.Group(), parts = {}; scene.add(sword);
sword.rotation.order = 'XZY';
const hinge = new THREE.Group(); sword.add(hinge);
S.parts.forEach((n, i) => {
  const g = parts[n] = new THREE.Group(), sway = n === 'Cadena' || n === 'Tela' ? (n === 'Tela' ? .8 : .28) : 0;
  lists[i].forEach((l, k) => l.length && g.add(voxMesh(l, !!k, sway))); hinge.add(g);
});
const ORB = V3(9, 152, 0), EYE = V3(0, 40, 7);
parts.Luna.children.forEach(m => { m.position.copy(ORB).negate(); }); // gira sobre su centro
const orb = new THREE.Group(); parts.Luna.children.slice().forEach(m => orb.add(m)); orb.position.copy(ORB); parts.Luna.add(orb);
const orbLight = new THREE.PointLight('#ffcf6a', 1500, 160, 1.7); orb.add(orbLight);
const eyeLight = new THREE.PointLight('#9d6bff', 500, 90, 1.7); eyeLight.position.set(0, 40, 16); hinge.add(eyeLight);

// Fragmentos de luna en órbita alrededor de la guarda
const shardG = new THREE.Group(); hinge.add(shardG);
const shards = Array.from({length: CFG.fragmentos}, (_, i) => {
  const l = [], r = rnd(1, 2.6);
  for (let x = -2; x < 3; x++) for (let y = -3; y < 4; y++) for (let z = -2; z < 3; z++)
    if (Math.hypot(x, y * .75, z) < r + rnd(-.5, .4)) l.push([x, y, z, C(y > 0 ? '#ffe7ae' : '#cdbb9d', rnd(.8, 1.05))]);
  if (!l.length) l.push([0, 0, 0, C('#ffe7ae')]);
  const g = new THREE.Group(); g.add(voxMesh(l, false, 0)); shardG.add(g);
  return {g, a: i / CFG.fragmentos * 6.283 + rnd(.2), r: rnd(34, 47), y: rnd(-6, 7), s: rnd(.4, 1.1)};
});

// ---------- FONDO: luna rota y mar de nubes, también en cubos ----------
const moonMat = new THREE.MeshBasicMaterial({fog: false}), moonG = new THREE.Group(); scene.add(moonG);
{
  const l = [], cr = Array.from({length: 13}, () => [rnd(-24, 24), rnd(-24, 24), rnd(2, 6)]);
  for (let x = -29; x < 30; x++) for (let y = -29; y < 30; y++) {
    if (Math.hypot(x, y) > 28.6) continue;
    const k = x - (y * .42 + 9 + 2.6 * Math.sin(y * .7) + 1.2 * Math.sin(y * 1.9)); if (Math.abs(k) < 1.15) continue;
    let v = .93 + rnd(.07) - Math.hypot(x + 9, y - 9) * .0075;
    for (const [a, b, r] of cr) { const d = Math.hypot(x - a, y - b); if (d < r) v *= .86; else if (d < r + 1) v *= 1.05; }
    l.push([x + (k > 0 ? 3.5 : 0), y - (k > 0 ? 3 : 0), Math.sqrt(840 - x * x - y * y) * .25, C('#3c9391', v)]);
  }
  for (let i = 0; i < 46; i++) { const t = rnd(-26, 24); l.push([t * .42 + 11 + rnd(-3, 4), t + rnd(-2, 2), 9 + rnd(6), C('#58aea8', rnd(.7, 1))]); }
  const m = new THREE.InstancedMesh(cube, moonMat, l.length), M = new THREE.Matrix4();
  l.forEach((v, i) => { m.setMatrixAt(i, M.makeTranslation(v[0], v[1], v[2])); m.setColorAt(i, v[3]); });
  m.scale.setScalar(8.2); m.frustumCulled = false; moonG.add(m); moonG.position.set(30, 25, -620);
}
const clouds = [];
[[-480, -205, '#1c6163', 60], [-300, -190, '#174f55', 48], [-130, -178, '#3b3466', 34]].forEach(([z, y, c, s], k) => {
  const n = 74, m = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({fog: false}), n), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const w = s * rnd(.7, 2.2), x = (i / n - .5) * 1900;
    m.setMatrixAt(i, M.compose(V3(x, y - 40 + Math.sin(i * .8 + k) * 20 + rnd(-12, 12), z + rnd(-20, 20)), q, V3(w, 130 + rnd(50), s)));
    m.setColorAt(i, C(c, rnd(.88, 1.08)));
  }
  m.frustumCulled = false; scene.add(m); clouds.push(m);
});

// ---------- PARTÍCULAS CÚBICAS ----------
class Pool {
  constructor(n) {
    this.n = n; this.i = 0; this.p = Array.from({length: n}, () => ({on: 0}));
    this.m = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({fog: false}), n);
    this.m.setColorAt(0, C('#fff')); this.m.frustumCulled = false; scene.add(this.m); this.d = new THREE.Object3D(); this.c = new THREE.Color();
  }
  add(pos, o) {
    const p = this.p[this.i = (this.i + 1) % this.n];
    Object.assign(p, {on: 1, t: 0, life: 1, s: 1.6, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, a: CFG.blanco, b: CFG.oro, seek: null, wait: 0, spin: rnd(6), wob: 0, grow: 0}, o);
    p.x = pos.x; p.y = pos.y; p.z = pos.z;
  }
  step(dt) {
    const {d, c, m} = this; let k = 0;
    for (const p of this.p) {
      if (!p.on) continue; p.t += dt; let f = p.t / p.life; if (f >= 1) { p.on = 0; continue; }
      const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.vz *= dr;
      if (p.seek && p.t > p.wait) {                      // atracción: llega justo al acabar su vida
        const q = p.seek(), h = clamp(dt / Math.max(.02, p.life - p.t) * 1.7); p.x += (q.x - p.x) * h; p.y += (q.y - p.y) * h; p.z += (q.z - p.z) * h;
      }
      p.x += (p.vx + Math.sin(p.t * 9 + p.spin * 5) * p.wob) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      d.position.set(p.x, p.y, p.z); d.scale.setScalar(Math.max(.01, p.s * (p.grow ? Math.sin(f * 3.14) : 1 - f * f)));
      d.rotation.set(p.spin + p.t * p.spin * .5, p.spin * 2, p.t * p.spin * .4); d.updateMatrix(); m.setMatrixAt(k, d.matrix);
      m.setColorAt(k++, c.setRGB(lerp(p.a[0], p.b[0], f), lerp(p.a[1], p.b[1], f), lerp(p.a[2], p.b[2], f)));
    }
    m.count = k; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
}
const fx = new Pool(3200), trail = new Pool(3600);
const world = (x, y, z) => hinge.localToWorld(V3(x, y, z)), wEye = () => world(EYE.x, EYE.y, EYE.z), wOrb = () => world(ORB.x, ORB.y, ORB.z);

// ---------- DEMONIO: diablillo de humo con cuernos, original ----------
const imp = new THREE.Group(), impV = []; scene.add(imp); imp.visible = false;
for (let x = -11; x <= 11; x++) for (let y = -14; y <= 21; y++) for (let z = -7; z <= 7; z++) {
  const ax = Math.abs(x), body = (x / 10) ** 2 + ((y - 2) / 10) ** 2 + (z / 7) ** 2 <= 1;
  const horn = y > 8 && Math.hypot(ax - 6 - Math.sin((y - 8) * .24) * 3.5, z) < 2.5 - (y - 8) * .17;
  const tail = y < -4 && Math.hypot(x - Math.sin(y * .5) * 3, z) < 5 + (y + 4) * .45;
  if (!body && !horn && !tail) continue;
  const face = z > 3, eye = face && y > 2 && y < 7 && ax > 2 && ax < 7 && y - 2 < ax, mouth = face && y > -5 && y < -1 && ax < 7 && y < -4 + ax * .55 + 1;
  const tooth = mouth && (x + 12) % 3 === 0;
  impV.push([x, y, z, tooth ? C('#f8f0da') : eye || mouth ? C('#ffb43c', eye ? 2.2 : 1.3) : horn ? C('#cdbb9d', rnd(.8, 1)) : C(tail && !body ? '#4b2a86' : '#7440b8', rnd(.75, 1.05)), eye || mouth && !tooth]);
}
[false, true].forEach(g => imp.add(voxMesh(impV.filter(v => !!v[4] === g), g, 0)));

// ---------- ACCIONES ----------
const st = {yaw: .32, pitch: -.04, vy: 0, zoom: 1, split: 0, act: null, t: 0, shake: 0, pow: 1, flash: 0, cam: 1, light: 0};
const on = {aura: !calm, arcs: !calm, shards: true, split: false}; if (calm) for (const k of ['aura', 'arcs']) $(k).setAttribute('aria-pressed', false);
const ring = (c, n, v, col, o = {}) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; fx.add(c, {vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat ?? 1), vz: Math.sin(a) * v * (o.deep ?? 0), drag: 2.2, life: rnd(.7, .95), s: 5, a: CFG.blanco, b: col, ...o.p}); } };
const sparks = (c, n, v, col, s = 2.4) => { for (let i = 0; i < n; i++) { const a = rnd(6.283), u = v * rnd(.2, 1); fx.add(c, {vx: Math.cos(a) * u, vy: Math.sin(a) * u, vz: rnd(-.5, .7) * u, g: -120, drag: 1.4, life: rnd(.4, 1.1), s: rnd(1, s * 1.5), b: col}); } };
let once = {}; const at = (k, t, f) => { if (!once[k] && st.t >= t) { once[k] = 1; f(); } };

// Tajo: [tiempo, giro Z, giro X, avance hacia cámara]
const R0 = CFG.giroIdle, KEYS = [[0, R0, 0, 0], [.42, -1.75, -.25, -30], [.55, -1.85, -.28, -34], [.86, 3.0, .34, 30], [1.12, 3.75, .2, 14], [1.7, R0 + 2 * Math.PI, 0, 0]];
function swing(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a[0]) / (b[0] - a[0])), e = i === 2 ? f * f * (2.2 - 1.2 * f) : i === 3 ? 1 - (1 - f) ** 2 : ease(f);
  return [1, 2, 3].map(k => lerp(a[k], b[k], e));
}
const ACT = {
  slash: {dur: 1.75}, hunt: {dur: 4.1}, moon: {dur: 4}, build: {dur: 2.6},
};
function start(k) {
  if (st.act) return; if (on.split) toggle('split');
  st.act = k; st.t = 0; once = {}; lastRot = null; ['slash', 'hunt', 'moon', 'build'].forEach(i => $(i).disabled = true);
}
let lastRot = null;
const pose = {z: R0, x: 0, d: 0};
function applyPose(yaw, bob) {
  sword.rotation.set(st.pitch + pose.x, yaw, pose.z); sword.updateMatrixWorld();
  const c = V3(0, 58, 0).applyEuler(sword.rotation); sword.position.set(-c.x, -c.y + bob, -c.z + pose.d); sword.updateMatrixWorld(true);
}
function doSwing(t, yaw) {
  const [z, x, d] = swing(t), fast = t > .53 && t < 1.12;
  if (fast && lastRot !== null) {                          // estela: rellena el arco entre fotogramas
    const n = Math.min(26, Math.ceil(Math.abs(z - lastRot[0]) / .035));
    for (let i = 1; i <= n; i++) {
      const f = i / n; pose.z = lerp(lastRot[0], z, f); pose.x = lerp(lastRot[1], x, f); pose.d = lerp(lastRot[2], d, f); applyPose(yaw, 0);
      for (let k = 0; k < 15; k++) {
        const h = k / 14, p = world(-14 + rnd(-2, 2), lerp(84, 176, h), rnd(-1.5, 1.5));
        trail.add(p, {life: .07 + h * h * .3, s: 1.2 + h * 4, a: h > .9 ? CFG.blanco : h > .55 ? CFG.oro : CFG.lila, b: h > .8 ? CFG.oro : CFG.humo, spin: 0});
      }
      if (Math.random() < .5) fx.add(world(-18, rnd(90, 174), 0), {vx: rnd(-60, 60), vy: rnd(-30, 90), vz: rnd(20, 90), g: -90, life: rnd(.4, 1), s: rnd(1, 3)});
    }
  }
  lastRot = [z, x, d]; pose.z = z; pose.x = x; pose.d = d;
}
const IMP = V3(-52, 38, 26);
function act(dt, yaw) {
  if (!st.act) return; const t = st.t += dt, k = st.act;
  if (k === 'slash') { st.cam = lerp(st.cam, 1.28, dt * 5); doSwing(t, yaw); at('b', .8, () => { st.shake = calm ? 0 : 5; ring(V3(0, 0, 20), 70, 330, CFG.oro, {deep: .25}); }); }
  if (k === 'hunt') {
    st.cam = lerp(st.cam, 1.3, dt * 4); const i = clamp(t / .7), W = innerWidth < innerHeight ? .72 : 1;
    if (t < 1.98) {                                        // aparece del humo, flota y se ríe
      imp.visible = true; imp.position.set(IMP.x * W * (1.45 - .12 * t), IMP.y + Math.sin(t * 5) * 4, IMP.z + 20); imp.scale.setScalar(1.75 * ease(i)); imp.rotation.set(0, .45, Math.sin(t * 9) * .09);
      for (let j = 0; j < (t < .7 ? 9 : 2); j++) fx.add(imp.position.clone().add(V3(rnd(-18, 18), rnd(-26, 8), rnd(-14, 6))), {vx: rnd(-14, 14), vy: rnd(10, 40), life: rnd(.5, 1.1), s: rnd(3, 8), a: CFG.lila, b: CFG.humo, grow: 1});
    }
    st.light = t > .6 && t < 3.9 ? 1 : 0;
    if (t > 1.2) doSwing(t - 1.2, yaw);
    at('k', 1.98, () => {
      imp.updateMatrixWorld(); imp.visible = false; st.shake = calm ? 0 : 8; st.flash = calm ? 0 : .5;
      const cut = V3(-.55, .83, 0);
      for (const v of impV) {                              // se parte en dos y el ojo lo devora
        const p = imp.localToWorld(V3(v[0], v[1], v[2])), side = v[0] * cut.x + (v[1] - 2) * cut.y > 0 ? 1 : -1;
        if (Math.random() < .72) fx.add(p, {vx: cut.x * side * 62 + rnd(-16, 16), vy: cut.y * side * 62 + rnd(-10, 22), vz: rnd(-22, 34), drag: 2.4, life: rnd(1.25, 1.95), wait: rnd(.5, .8), seek: wEye, s: 1.9, a: v[4] ? CFG.blanco : [v[3].r * 1.7, v[3].g * 1.7, v[3].b * 1.7], b: CFG.lila});
      }
      ring(imp.position, 90, 300, CFG.lila); sparks(imp.position, 90, 260, CFG.oro, 3);
    });
    at('e', 3.45, () => { ring(wEye(), 60, 190, CFG.lila); st.pow = 3; });
  }
  if (k === 'moon') {
    const f = clamp(t / 1.9); st.cam = lerp(st.cam, 1.14, dt * 3); pose.z = lerp(R0, 0, ease(clamp(t / 1.1)) * (1 - ease(clamp((t - 3.1) / .85))));
    st.light = t < 3.3 ? f : 0;
    if (t < 1.9) { st.pow = 1 + f * 1.6; for (let j = 0; j < 7; j++) { const a = rnd(6.283), r = rnd(70, 190), o = wOrb(); fx.add(V3(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, rnd(-60, 60)), {life: rnd(.5, .95), seek: wOrb, s: rnd(1.4, 3.8), a: CFG.lila, b: CFG.blanco}); } }
    at('b', 1.95, () => { const o = wOrb(); st.flash = calm ? 0 : .4; st.shake = calm ? 0 : 9; st.pow = 3.4; ring(o, 120, 520, CFG.oro, {p: {s: 7}}); ring(o, 80, 300, CFG.lila); ring(world(0, 40, 0), 110, 420, CFG.oro, {flat: .16, deep: 1}); sparks(o, 160, 380, CFG.oro, 3.4); });
    if (t > 1.95 && t < 3.1) { st.pow = 2.6; for (let j = 0; j < 22; j++) { const y = rnd(-150, 230), a = rnd(6.283), r = rnd(10, 26) * (1 - (t - 1.95) * .5); fx.add(V3(Math.cos(a) * r, y, Math.sin(a) * r), {vy: rnd(160, 420), life: rnd(.2, .5), s: rnd(2, 5), a: Math.random() < .3 ? CFG.lila : CFG.blanco, spin: 0}); } }
  }
  if (k === 'build') {
    U.uBurst.value = t < .75 ? ease(t / .75) : 1 - ease(clamp((t - .85) / 1.5));
    at('b', 2.2, () => { ring(world(0, 60, 0), 90, 330, CFG.oro); st.pow = 3; });
  }
  if (t >= ACT[k].dur) { st.act = null; pose.z = R0; pose.x = pose.d = 0; U.uBurst.value = 0; imp.visible = false; ['slash', 'hunt', 'moon', 'build'].forEach(i => $(i).disabled = false); }
}

// ---------- DESPIECE ----------
const OFF = {Hoja: [0, 26, 0], Luna: [24, 30, 0], Guarda: [0, 0, 0], Ojo: [0, 0, 34], Empunadura: [0, -22, 0], Pomo: [0, -36, 0], Cadena: [16, -38, 0], Tela: [0, -8, -26]};
const TAGS = [['Hoja', 'Filo de hueso', 'mellado en batalla', -15, 100, -1], ['Hoja', 'Runas de sellado', 'laten hacia la punta', 3, 84, 1], ['Hoja', 'Vértebras', 'lomo en gancho', 13, 118, 1], ['Luna', 'Luna cautiva', 'flota en la creciente', 14, 152, 1], ['Ojo', 'Ojo sellado', 'devora demonios', 0, 40, -1], ['Guarda', 'Cuernos', 'hueso y anillos de oro', 29, 52, 1], ['Empunadura', 'Empuñadura', 'cuero y venda', -4, 14, -1], ['Pomo', 'Gema del pomo', 'media luna invertida', -9, -15, -1], ['Cadena', 'Cascabel lunar', 'cuelga de la cadena', 11, -50, 1]]
  .map(a => { const e = document.createElement('div'), s = document.createElement('small'); e.className = 'tag'; e.textContent = a[1]; s.textContent = a[2]; e.append(s); $('tags').append(e); return {part: a[0], p: V3(a[3], a[4], 4), side: a[5], e}; });
function labels(w, h) {
  for (const s of [-1, 1]) {
    const L = TAGS.filter(t => t.side === s); let prev = h;
    for (const t of L) { const v = parts[t.part].localToWorld(t.p.clone()).project(cam); t.x = (v.x + 1) * w / 2; t.y = (1 - v.y) * h / 2; t.w ??= 0; }
    L.sort((a, b) => b.y - a.y).forEach(t => {
      t.w = t.e.offsetWidth; const H = t.e.offsetHeight, y = Math.min(t.y - H / 2, prev - H - 6); prev = y;
      const x = clamp(s < 0 ? t.x - t.w - 18 : t.x + 18, 8, w - t.w - 8); t.e.style.transform = `translate(${x}px,${y}px)`; t.e.style.opacity = st.split > .7 ? 1 : 0;
    });
  }
}

// ---------- CONTROLES ----------
function toggle(k) { on[k] = !on[k]; document.body.classList.toggle('split', on.split); $(k).setAttribute('aria-pressed', on[k]); }
['aura', 'arcs', 'shards', 'split'].forEach(k => $(k).onclick = () => { if (k === 'split' && st.act) return; toggle(k); });
['slash', 'hunt', 'moon', 'build'].forEach(k => $(k).onclick = () => start(k));
const ptr = new Map(), cv = $('c'); let pinch = 0, idle = 9;
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
cv.onpointerup = cv.onpointercancel = e => ptr.delete(e.pointerId);
cv.onpointermove = e => {
  const p = ptr.get(e.pointerId); if (!p) return; idle = 0;
  if (ptr.size === 1) { st.vy = (e.clientX - p[0]) * .009; st.yaw += st.vy; st.pitch = clamp(st.pitch + (e.clientY - p[1]) * .006, -1.1, 1.1); }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) st.zoom = clamp(st.zoom * pinch / d, .35, 1.6); pinch = d; }
};
cv.addEventListener('wheel', e => { e.preventDefault(); st.zoom = clamp(st.zoom * Math.exp(e.deltaY * .001), .35, 1.6); }, {passive: false});
cv.onkeydown = e => {
  const k = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12]}[e.key];
  if (k) { e.preventDefault(); st.yaw += k[0]; st.pitch = clamp(st.pitch + k[1], -1.1, 1.1); idle = 0; }
  if (e.key === '+' || e.key === '-') st.zoom = clamp(st.zoom * (e.key === '+' ? .9 : 1.1), .35, 1.6);
};
let W = 0, H = 0;
function size() {
  const b = $('bar').offsetHeight; W = innerWidth; H = innerHeight - b; $('stage').style.bottom = b + 'px'; const r = Math.min(devicePixelRatio, W < 700 ? 1.5 : 1.75);
  renderer.setPixelRatio(r); renderer.setSize(W, H, false); comp.setPixelRatio(r); comp.setSize(W, H);
  cam.aspect = W / H; cam.updateProjectionMatrix();
}
new ResizeObserver(size).observe($('bar')); addEventListener('resize', size); size();

// ---------- BUCLE ----------
let T = 0, acc = 0, nextArc = .6;
function bolt() {                                          // rayo quebrado que trepa por la hoja
  let y = rnd(50, 110), x = rnd(-10, 8); const top = y + rnd(35, 65), s = Math.random() < .5 ? 1 : -1, c = Math.random() < .65 ? CFG.oro : CFG.lila;
  while (y < top) {
    const nx = clamp(x + rnd(-9, 9), -20, 15), ny = y + rnd(4, 9), z = s * rnd(5, 9);
    for (let i = 0; i < 6; i++) fx.add(world(lerp(x, nx, i / 6), lerp(y, ny, i / 6), z), {life: rnd(.1, .24), s: 1.7, a: CFG.blanco, b: c, spin: 0});
    x = nx; y = ny;
  }
  sparks(world(x, y, 0), 7, 70, c, 1.6);
}
function step(dt) {
  T += dt; idle += dt; U.uT.value = T;
  if (!ptr.size) { st.yaw += st.vy; st.vy *= Math.exp(-4 * dt); }
  st.cam = lerp(st.cam, 1, dt * 1.6); st.pow = lerp(st.pow, 1, dt * 2.2); st.flash *= Math.exp(-5 * dt); st.shake *= Math.exp(-6 * dt);
  st.split = lerp(st.split, +on.split, 1 - Math.exp(-5 * dt)); if (!st.act) st.light = 0;
  const sp = st.split, want = on.split || st.act === 'slash' || st.act === 'hunt';
  if (want && !ptr.size) { const n = Math.round(st.yaw / 6.283) * 6.283; st.yaw = lerp(st.yaw, n + (on.split ? .3 : .12), dt * 5); st.pitch = lerp(st.pitch, 0, dt * 5); }
  const yaw = st.yaw + (calm || want ? 0 : Math.sin(T * .55) * .3), bob = calm ? 0 : Math.sin(T * 1.3) * 3;
  act(dt, yaw);
  if (!st.act) pose.z = lerp(R0, 0, ease(clamp(sp)));
  applyPose(yaw, bob);
  for (const n in OFF) parts[n].position.set(...OFF[n].map(v => v * sp));
  orb.rotation.y = T * .8; orb.position.y = ORB.y + (calm ? 0 : Math.sin(T * 1.9) * 1.4); orb.scale.setScalar(1 + (st.pow - 1) * .28);
  U.uPow.value = st.pow; orbLight.intensity = 1500 * st.pow; eyeLight.intensity = 500 * st.pow * (1 + .25 * Math.sin(T * 3));
  const vis = on.shards && !on.split && U.uBurst.value < .5; shardG.scale.setScalar(lerp(shardG.scale.x, vis ? 1 : .001, 1 - Math.exp(-7 * dt))); shardG.visible = shardG.scale.x > .01; shardG.rotation.z = .22;
  for (const s of shards) { s.a += dt * (calm ? 0 : .5 * s.s + (st.pow - 1) * .9); s.g.position.set(Math.cos(s.a) * s.r, 40 + s.y + Math.sin(s.a * 2) * 3, Math.sin(s.a) * s.r); s.g.rotation.set(s.a * 1.3, s.a, 0); s.g.scale.setScalar(s.s); }
  if (on.aura && U.uBurst.value < .3) for (acc += dt * CFG.auraPorSeg * st.pow * (1 - sp * .7); acc > 1; acc--) {
    const b = blade[Math.random() * blade.length | 0], edge = b[0] < -4 || b[1] > 140; if (!edge && Math.random() < .55) continue;
    fx.add(parts.Hoja.localToWorld(V3(b[0] + (edge ? -1.5 : 1), b[1], b[2] * 1.3)), {vx: rnd(-9, 5), vy: rnd(16, 46), vz: rnd(-5, 5), wob: 13, life: rnd(.5, 1.35), s: rnd(1, 3.3), a: edge ? CFG.blanco : CFG.lila, b: edge ? CFG.oro : CFG.humo});
    if (Math.random() < .12) fx.add(parts.Ojo.localToWorld(V3(rnd(-5, 5), 40 + rnd(-4, 4), 7)), {vy: rnd(8, 24), wob: 8, life: rnd(.6, 1.2), s: rnd(1, 2.4), a: CFG.lila, b: CFG.humo});
  }
  if (on.arcs && !on.split && U.uBurst.value === 0 && (nextArc -= dt * st.pow) < 0) { bolt(); nextArc = rnd(...CFG.rayosCada); }
  fx.step(dt); trail.step(dt);
  clouds.forEach((m, i) => m.position.x = calm ? 0 : Math.sin(T * .05 * (i + 1) + i) * 70);
  const L = moonMat.color; L.lerp(st.light ? (st.act === 'hunt' ? new THREE.Color(2.1, .55, 1.05) : new THREE.Color(4.2, 1.45, .95)) : C('#ffffff'), dt * 4);
  bloom.strength = CFG.bloom + st.flash * .5; renderer.toneMappingExposure = 1 + st.flash * .35;
  const asp = W / H, need = Math.max(CFG.alto, 165 / Math.min(asp, 1)) * lerp(1, 1.36, sp) * st.zoom * st.cam;
  const dist = need / 2 / Math.tan(14 * Math.PI / 180);
  cam.position.set(rnd(-1, 1) * st.shake, rnd(-1, 1) * st.shake, dist); if (asp < .9) cam.position.y += need * .055; cam.lookAt(0, asp < .9 ? need * .055 : 0, 0); cam.updateMatrixWorld();
  moonG.scale.setScalar(Math.min(1, .45 + asp * .5)); labels(W, H);
}
let last = 0, manual = false;
function frame(t) { requestAnimationFrame(frame); if (manual || document.hidden) { last = t; return; } step(Math.min(.05, (t - last) / 1000 || .016)); last = t; comp.render(); }
for (let i = 0; i < 50; i++) step(.033);                   // arranca con el aura ya viva
$('msg').remove(); requestAnimationFrame(frame);
window.QL = {st, start, toggle, run(s) { manual = true; for (let i = 0; i < s * 30; i++) step(1 / 30); comp.render(); }};   // avance manual para capturas
