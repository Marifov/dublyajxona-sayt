// @ts-nocheck
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const COBALT = '#1f3bff', DEEP = '#1329c4', INK = '#0e1116', WHITE = '#ffffff', AMBER = '#ff9a3d';
const TAU = Math.PI * 2;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const speech = (i) => 0.16 + 0.84 * Math.abs(Math.sin(i * 0.61 + 2) * 0.65 + Math.sin(i * 2.3) * 0.35);

/* ---------- painted glaze: paxta guli ---------- */
function boll(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = WHITE; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 62); c.quadraticCurveTo(4, 86, -10, 106); c.stroke();
  for (const k of [-1, 1]) { c.fillStyle = WHITE; c.beginPath(); c.moveTo(0, 92); c.quadraticCurveTo(k * 40, 62, k * 74, 86); c.quadraticCurveTo(k * 38, 108, 0, 92); c.fill(); }
  const petal = (a, l, w) => { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(-w, 24, -w, -l + 18, 0, -l); c.bezierCurveTo(w, -l + 18, w, 24, 0, 46); c.fill(); c.stroke(); c.restore(); };
  c.fillStyle = WHITE; c.strokeStyle = DEEP; c.lineWidth = 6;
  petal(-0.92, 62, 34); petal(0.92, 62, 34); petal(-0.46, 78, 36); petal(0.46, 78, 36); petal(0, 86, 36);
  c.strokeStyle = COBALT; c.lineWidth = 3.4;
  for (const a of [-0.92, -0.46, 0, 0.46, 0.92]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -44); c.stroke(); c.restore(); }
  c.fillStyle = AMBER; c.beginPath(); c.moveTo(-42, 34); c.quadraticCurveTo(0, 84, 42, 34); c.quadraticCurveTo(22, 46, 0, 38); c.quadraticCurveTo(-22, 46, -42, 34); c.fill();
  c.restore();
}
function glaze({ n = 5, y = 0.5, s = 1.7, bands = [], w = 2048, h = 1024, ground = COBALT, sx = 1 }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.fillStyle = ground; c.fillRect(0, 0, w, h);
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * step, cy = h * y;
    c.save(); c.translate(cx, cy); c.scale(sx, 1); if (s > 1.5) { const a = 88 * s, q = 84 * s; for (const [o, col, l] of [[0, WHITE, 6], [16, AMBER, 4]]) { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(-a - o, q * 0.75); c.bezierCurveTo(-a - o, -q * 0.5, -a * 0.45, -q * 0.75, 0, -q * 1.22 - o * 1.3); c.bezierCurveTo(a * 0.45, -q * 0.75, a + o, -q * 0.5, a + o, q * 0.75); c.stroke(); } } boll(c, 0, -8 * s, s); c.restore();
    const ex = i * step;
    c.fillStyle = WHITE; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.beginPath(); c.arc(ex + Math.cos(a) * 26 * sx, cy + Math.sin(a) * 26, 8, 0, TAU); c.fill(); if (!i) { c.beginPath(); c.arc(w + Math.cos(a) * 26 * sx, cy + Math.sin(a) * 26, 8, 0, TAU); c.fill(); } }
    c.fillStyle = AMBER; for (const q of i ? [ex] : [0, w]) { c.beginPath(); c.arc(q, cy, 11, 0, TAU); c.fill(); }
  }
  for (const b of bands) { c.fillStyle = b.c; c.fillRect(0, h * b.y, w, h * b.t); if (b.dots) { c.fillStyle = b.dots; const m = Math.round(w / 44); for (let i = 0; i < m; i++) { c.beginPath(); c.arc((i + 0.5) * w / m, h * (b.y + b.t / 2), h * b.t * 0.24, 0, TAU); c.fill(); } } }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const glossy = (o) => new T.MeshPhysicalMaterial({ roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.7, side: T.DoubleSide, ...o });

/* ---------- geometry ---------- */
function lathe(pts, seg = 96, n = 90) {
  const c = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal');
  return new T.LatheGeometry(c.getSpacedPoints(n).map((p) => new T.Vector2(Math.max(0, p.x), p.y)), seg);
}
function taper(pts, r0, r1, n = 60, m = 28, squash = 1) {
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), f = c.computeFrenetFrames(n), pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), r = T.MathUtils.lerp(r0, r1, Math.pow(i / n, 0.7)) + (i > n - 4 ? 0.012 * (i - n + 4) : 0);
    for (let j = 0; j <= m; j++) { const a = (j / m) * TAU, q = p.clone().addScaledVector(f.normals[i], Math.cos(a) * r).addScaledVector(f.binormals[i], Math.sin(a) * r * squash); pos.push(q.x, q.y, q.z); uv.push(j / m, i / n); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const shade = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

function choynak() {
  const g = new T.Group();
  const map = glaze({ n: 4, y: 0.5, s: 2.55, sx: 0.8, bands: [{ y: 0, t: 0.045, c: WHITE }, { y: 0.06, t: 0.014, c: AMBER }, { y: 0.1, t: 0.05, c: DEEP, dots: WHITE }, { y: 0.88, t: 0.014, c: AMBER }, { y: 0.915, t: 0.085, c: WHITE }] });
  g.add(new T.Mesh(lathe([[0.5, 0], [0.56, 0.02], [0.56, 0.1], [0.82, 0.26], [1.04, 0.62], [1.0, 0.98], [0.74, 1.28], [0.5, 1.4], [0.47, 1.48]]), glossy({ map })));
  const blue = glossy({ color: COBALT }), white = glossy({ color: '#f7f9ff' }), gold = glossy({ color: AMBER, roughness: 0.3 });
  const spout = new T.Mesh(taper([[0.5, 0.66, 0], [0.92, 0.6, 0], [1.3, 0.78, 0], [1.5, 1.2, 0], [1.62, 1.5, 0], [1.86, 1.62, 0]], 0.3, 0.095), blue); g.add(spout);
  const tip = new T.Mesh(new T.TorusGeometry(0.13, 0.03, 14, 36), gold); tip.position.set(1.86, 1.62, 0); tip.rotation.y = Math.PI / 2; tip.rotation.x = 0; g.add(tip); tip.lookAt(new T.Vector3(3.4, 2.4, 0));
  g.add(new T.Mesh(taper([[-0.5, 1.12, 0], [-0.7, 1.32, 0], [-1.05, 1.46, 0], [-1.5, 1.28, 0], [-1.52, 0.82, 0], [-1.22, 0.5, 0], [-0.82, 0.5, 0]], 0.085, 0.085, 70, 20, 1.35), blue));
  const lid = new T.Group();
  const lm = glaze({ n: 6, y: 0.42, s: 1.0, sx: 0.7, w: 2048, h: 512, bands: [{ y: 0.86, t: 0.14, c: WHITE }, { y: 0.8, t: 0.03, c: AMBER }] });
  lid.add(new T.Mesh(lathe([[0.55, 1.45], [0.57, 1.49], [0.5, 1.58], [0.3, 1.7], [0.1, 1.76], [0.0, 1.765]], 80, 50), glossy({ map: lm })));
  const knob = new T.Mesh(new T.SphereGeometry(0.125, 32, 24), white); knob.position.y = 1.86; knob.scale.y = 0.9; lid.add(knob);
  g.add(lid); g.userData.lid = lid;
  return shade(g);
}
function piyola(ground = COBALT) {
  const g = new T.Group();
  const map = glaze({ ground, n: 5, y: 0.52, s: 2.1, sx: 0.86, bands: [{ y: 0, t: 0.05, c: WHITE }, { y: 0.075, t: 0.016, c: AMBER }, { y: 0.86, t: 0.016, c: AMBER }, { y: 0.9, t: 0.1, c: WHITE }] });
  g.add(new T.Mesh(lathe([[0.4, 0], [0.44, 0.02], [0.43, 0.13], [0.66, 0.24], [0.9, 0.5], [1.02, 0.84], [1.06, 0.98]]), glossy({ map })));
  g.add(new T.Mesh(lathe([[1.06, 0.98], [1.045, 1.0], [1.01, 0.97], [0.96, 0.83], [0.84, 0.52], [0.6, 0.3], [0.0, 0.26]]), glossy({ color: '#fbfcff' })));
  const tea = new T.Mesh(new T.CircleGeometry(0.945, 64), glossy({ color: '#c9822f', roughness: 0.05, transparent: true, opacity: 0.94 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.8; g.add(tea); g.userData.tea = tea;
  return shade(g);
}
function osh() {
  const g = new T.Group();
  const rim = glaze({ n: 16, y: 0.2, s: 0.95, sx: 0.8, bands: [{ y: 0, t: 0.03, c: WHITE }, { y: 0.36, t: 0.02, c: AMBER }, { y: 0.38, t: 0.62, c: WHITE }] });
  g.add(new T.Mesh(lathe([[0, 0.12], [0.9, 0.12], [1.25, 0.16], [1.55, 0.26], [1.9, 0.38]]), glossy({ map: rim })));
  g.add(new T.Mesh(lathe([[1.9, 0.38], [1.91, 0.35], [1.55, 0.2], [0.95, 0.05], [0.9, 0], [0.7, 0]]), glossy({ color: COBALT })));
  const dome = new T.Mesh(new T.SphereGeometry(1.28, 48, 24, 0, TAU, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#e0a23c', roughness: 0.8 })); dome.scale.set(1, 0.6, 1); dome.position.y = 0.13; g.add(dome);
  const O = new T.Object3D(), C = new T.Color(), up = new T.Vector3(0, 1, 0), nrm = new T.Vector3();
  const strew = (geo, mat, n, seed, spread, lift, sc, cols) => {
    const m = new T.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      const a = rnd(i + seed) * TAU, u = Math.acos(1 - rnd(i * 1.7 + seed) * spread);
      nrm.set(Math.sin(u) * Math.cos(a), Math.cos(u), Math.sin(u) * Math.sin(a));
      O.position.set(nrm.x * 1.29, 0.13 + nrm.y * 0.6 * 1.29 + lift, nrm.z * 1.29);
      O.quaternion.setFromUnitVectors(up, new T.Vector3(rnd(i + 3 + seed) - 0.5, (rnd(i + 5 + seed) - 0.5) * 0.5, rnd(i + 9 + seed) - 0.5).cross(nrm).normalize());
      const k = sc * (0.8 + rnd(i + 2) * 0.4); O.scale.setScalar(k); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(cols[Math.floor(rnd(i * 3.1 + seed) * cols.length)]));
    }
    g.add(m);
  };
  const std = () => new T.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  strew(new T.CapsuleGeometry(0.02, 0.1, 3, 6), std(), 3600, 1, 0.97, 0, 1, ['#f6cf7a', '#f2bd56', '#ffe0a0', '#eeb147']);
  strew(new T.BoxGeometry(0.045, 0.34, 0.045), std(), 230, 700, 0.8, 0.02, 1, ['#ff8420', '#f56f10', '#ff9a3d']);
  strew(new T.SphereGeometry(0.06, 12, 10), std(), 46, 1300, 0.7, 0.035, 1, ['#f4d79a', '#e9c27a']);
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(0.16, 1), new T.MeshPhysicalMaterial({ color: i % 2 ? '#7a3f1e' : '#8c4a24', roughness: 0.5, clearcoat: 0.4, flatShading: true })); const a = i * 2.4, r = 0.13 + 0.06 * i; m.position.set(Math.cos(a) * r, 0.95 - r * r * 0.35, Math.sin(a) * r); m.scale.set(1, 0.7, 0.85); m.rotation.set(i, i * 2, 0); g.add(m); }
  return shade(g);
}

/* ---------- voice bars ---------- */
class Bars {
  constructor(n, r = 0.07) {
    this.m = new T.InstancedMesh(new T.CapsuleGeometry(1, 1, 8, 18), new T.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.7 }), n);
    // capsule: radius r, stretched only in its straight middle, by moving the vertices per instance
    this.m.geometry.dispose(); this.n = n; this.r = r; this.O = new T.Object3D(); this.C = new T.Color();
    this.m.geometry = new T.CapsuleGeometry(r, 0.0001, 10, 18);
    this.len = new T.InstancedBufferAttribute(new Float32Array(n), 1); this.len.setUsage(T.DynamicDrawUsage); this.m.geometry.setAttribute('aLen', this.len);
    const patch = (s) => { s.vertexShader = 'attribute float aLen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sign(position.y) * aLen * 0.5;'); };
    this.m.material.onBeforeCompile = patch;
    this.m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); this.m.customDepthMaterial.onBeforeCompile = patch;
    this.m.castShadow = true; this.m.frustumCulled = false; for (let i = 0; i < n; i++) this.m.setColorAt(i, this.C.set(WHITE));
  }
  set(i, x, y, z, len, sc, rz, col, col2, k) {
    const O = this.O; O.position.set(x, y, z); O.rotation.set(0, 0, rz); O.scale.setScalar(Math.max(0.0001, sc)); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); this.len.setX(i, len);
    this.C.set(col); if (col2) this.C.lerp(Bars.tmp.set(col2), k); this.m.setColorAt(i, this.C);
  }
  done() { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; this.len.needsUpdate = true; }
}
Bars.tmp = new T.Color();

/* steam: a small equaliser that rises and fades by shrinking */
function steam(n, w, h) {
  const b = new Bars(n, 0.052);
  return { m: b.m, tick(t, x0, y0, z0, amp = 1) {
    for (let i = 0; i < n; i++) {
      const p = (t * 0.17 + rnd(i) ) % 1, col = i % 4 === 0 ? WHITE : COBALT, x = (rnd(i + 40) - 0.5) * w * (0.55 + p * 0.9) + Math.sin(p * 5 + i) * 0.09, s = Math.sin(Math.PI * Math.pow(p, 0.8));
      b.set(i, x0 + x, y0 + p * h, z0 + (rnd(i + 80) - 0.5) * w * 0.5, amp * (0.08 + 0.3 * speech(i * 3 + Math.floor(t * 0.2 + rnd(i)))) * (0.7 + 0.3 * Math.sin(t * 5 + i)), s, 0, col);
    }
    b.done();
  } };
}

/* ---------- scenes ---------- */
const SC = {
  hero(root, api) {
    const pot = new T.Group(), inner = choynak(); inner.rotation.y = Math.PI; pot.add(inner); root.add(pot);
    const cup = piyola(); root.add(cup);
    const S = 24, R = 78, st = new Bars(S, 0.05), rb = new Bars(R, 0.08); root.add(st.m, rb.m);
    const rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(0.9, 1, 48), new T.MeshBasicMaterial({ color: '#ffe3bd', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; cup.add(m); return m; });
    const cx = -0.95, G = 5.2, v0 = -0.62;
    const tipL = new T.Vector3(-1.93, 1.66, 0), tip = new T.Vector3();
    api.shadowSpan = 9;
    return (t) => {
      const intro = ease(t / 1.9), q = api.q;
      pot.position.set(1.72 + (1 - intro) * 2.2, 1.62 + Math.sin(t * 0.9) * 0.045 + (1 - intro) * 2.4 + q * 0.35, 0);
      pot.rotation.z = 0.56 * intro + Math.sin(t * 0.7) * 0.02 + q * 0.16; pot.rotation.y = Math.sin(t * 0.45) * 0.07 + (1 - intro) * 2.6;
      inner.userData.lid.position.y = Math.max(0, Math.sin(t * 7.3)) * 0.012;
      pot.updateMatrix(); tip.copy(tipL).applyMatrix4(pot.matrix);
      const drop = ease((t - 0.25) / 1.1); cup.position.set(cx, (1 - drop) * 3, 0); cup.scale.setScalar(Math.max(0.001, drop)); cup.rotation.y = t * 0.16 + (1 - drop) * 4;
      rings.forEach((m, i) => { const k = (t * 0.8 + i / 3) % 1; m.position.set(0, 0.815, 0); m.rotation.z = 0; m.scale.setScalar(0.12 + k * 0.72); m.material.opacity = (1 - k) * 0.7 * smooth(1.6, 2.2, t); });
      cup.userData.tea.position.y = 0.8 + Math.sin(t * 6) * 0.006;
      const T1 = Math.sqrt((2 * Math.max(0.2, tip.y - 0.82)) / G), flow = smooth(1.1, 1.7, t);
      for (let i = 0; i < S; i++) {
        const k = (i / S + t * 0.62) % 1, a = k * T1, x = tip.x + v0 * a, y = tip.y - 0.5 * G * a * a, w = (rnd(i) - 0.5) * 0.3 * (0.35 + k);
        st.set(i, x + w, y, (rnd(i + 9) - 0.5) * 0.24, 0.04 + 0.24 * speech(i), flow * smooth(0, 0.07, k) * (1 - smooth(0.95, 1, k)), Math.atan2(-v0, G * a + 0.8) * -1, INK);
      }
      st.done();
      for (let i = 0; i < R; i++) {
        const u = ((i + t * 3.1) % R) / R, id = Math.floor(i + 0.5), q = u * R;
        const born = smooth(0, 0.05, u), x = cx - 0.1 - Math.pow(u, 0.92) * 13.2, up = Math.sin(Math.min(1, u / 0.16) * Math.PI) * 0.5;
        const y = T.MathUtils.lerp(0.95, 0.5, smooth(0.02, 0.16, u)) + up + Math.sin(q * 0.16 - t * 0.8) * 0.11 * smooth(0.12, 0.3, u);
        const z = smooth(0.05, 0.4, u) * 1.0 + Math.sin(q * 0.11) * 0.18, seg = Math.floor(id / 11.5) % 3 === 1;
        const L = (0.05 + 0.95 * speech(id) * (0.72 + 0.28 * Math.sin(t * 4.4 + id * 1.3))) * (0.35 + 0.65 * smooth(0.02, 0.2, u));
        rb.set(i, x, y, z, L, born * smooth(1.6 + u * 2.2, 2.0 + u * 2.2, t) * (1 - smooth(0.96, 1, u)), 0, seg ? WHITE : COBALT);
      }
      rb.done();
    };
  },
  pack(root, api) {
    const a = piyola(), b = choynak(), c = osh(), W = [a, b, c].map((o) => { const g = new T.Group(); g.add(o); root.add(g); return g; });
    a.position.y = 0; b.position.set(-0.12, 0, 0); a.scale.setScalar(1.28);
    const st = steam(26, 1.1, 1.15); root.add(st.m); const k = [0, 0, 0]; k[api.i] = 1; let last = 0;
    return (t) => {
      const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
      W.forEach((g, i) => { k[i] += ((i === api.i ? 1 : 0) - k[i]) * (1 - Math.exp(-dt * 7)); const s = k[i]; g.visible = s > 0.02; g.scale.setScalar(Math.max(0.001, s)); g.rotation.y = t * 0.35 + api.spin + (1 - s) * 3 + [0, -0.5, 0][i]; g.position.y = (1 - s) * 0.5; });
      st.tick(t, 0, [1.35, 1.95, 1.05][api.i], 0);
    };
  },
  layers(root, api) {
    api.bare = true; api.p = api.q = 0;
    const W = 3.3, H = 1.86, group = new T.Group(); root.add(group);
    const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
    const slab = (w, h, r, d) => { const g = new T.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -d / 2); return g; };
    const paint = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const go = (...a) => { c.clearRect(0, 0, w, h); fn(c, ...a); t.needsUpdate = true; }; go(); return { t, go }; };
    const flat = (map) => new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false });
    /* picture */
    const pic = new T.Group(); group.add(pic);
    pic.add(new T.Mesh(slab(W + 0.16, H + 0.16, 0.16, 0.12), glossy({ color: '#f7f9ff', side: T.FrontSide })));
    const EN = ['What makes a pendulum swing slower?', 'A heavier weight?', 'No. Only a longer string.'], UZ = ['Mayatnik nega sekinroq tebranadi?', 'Yuki og‘irroq bo‘lsami?', 'Yo‘q. Faqat ipi uzunroq bo‘lsa.'];
    const scr = paint(960, 540, (c, a = 0.5, uz = 0, line = 0, sub = 1) => {
      c.save(); c.beginPath(); c.roundRect(0, 0, 960, 540, 34); c.clip(); c.fillStyle = '#dfe5f5'; c.fillRect(0, 0, 960, 540);
      c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 12; c.beginPath(); c.moveTo(300, 54); c.lineTo(660, 54); c.stroke();
      c.strokeStyle = '#a9b5d6'; c.lineWidth = 4; c.setLineDash([10, 12]); c.beginPath(); c.arc(480, 54, 310, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62); c.stroke(); c.setLineDash([]);
      const x = 480 + Math.sin(a) * 310, y = 54 + Math.cos(a) * 310; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(480, 54); c.lineTo(x, y); c.stroke();
      c.fillStyle = COBALT; c.beginPath(); c.arc(x, y, 40, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - 13, y - 14, 9, 0, TAU); c.fill();
      if (sub > 0.02) { c.globalAlpha = sub; c.font = '600 34px Onest, sans-serif'; const s = (uz ? UZ : EN)[line], w = c.measureText(s).width + 52; c.fillStyle = uz ? COBALT : INK; c.beginPath(); c.roundRect(480 - w / 2, 446, w, 64, 16); c.fill(); c.fillStyle = WHITE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 480, 479); }
      c.restore();
    });
    const sm = new T.Mesh(new T.PlaneGeometry(W, H), flat(scr.t)); sm.position.z = 0.086; pic.add(sm);
    /* voice plate */
    const voice = new T.Group(); group.add(voice);
    const plate = new T.Mesh(slab(W + 0.16, H + 0.16, 0.16, 0.02), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false })); voice.add(plate);
    const N = 45, bars = new Bars(N, 0.026); voice.add(bars.m); const who = (i) => (i > 17 && i < 27 ? 1 : 0);
    /* text chips: English on the front, Uzbek on the back */
    const chips = EN.map((en, i) => {
      const g = new T.Group(), w = 2.72, h = 0.46; group.add(g);
      const face = (s, uz) => paint(1088, 184, (c) => { const st = i === 1; c.fillStyle = uz ? (st ? AMBER : INK) : WHITE; c.beginPath(); c.roundRect(0, 0, 1088, 184, 50); c.fill(); c.fillStyle = uz ? (st ? INK : WHITE) : INK; let z = 56; do c.font = '600 ' + z-- + 'px Onest, sans-serif'; while (c.measureText(s).width > 976); c.textBaseline = 'middle'; c.fillText(s, 54, 96); });
      const f = face(en, 0), b = face(UZ[i], 1);
      g.add(new T.Mesh(slab(w - 0.04, h - 0.04, 0.115, 0.07), glossy({ color: '#ffffff', side: T.FrontSide })));
      const A = new T.Mesh(new T.PlaneGeometry(w, h), flat(f.t)); A.position.z = 0.062; const B = new T.Mesh(new T.PlaneGeometry(w, h), flat(b.t)); B.position.z = -0.062; B.rotation.x = Math.PI; g.add(A, B);
      return { g, f, b };
    });
    /* thin rods that show the layers belong together */
    const rods = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => { const m = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 1, 8), new T.MeshBasicMaterial({ color: '#ffb970' })); m.rotation.x = Math.PI / 2; m.position.set(x * (W / 2 - 0.08), y * (H / 2 - 0.08), 0); group.add(m); return m; });
    const tag = (s, par) => { const p = paint(512, 96, (c) => { c.fillStyle = '#ffffff'; c.font = '600 58px Onest, sans-serif'; c.textBaseline = 'middle'; c.fillText(s, 4, 50); }); const m = new T.Mesh(new T.PlaneGeometry(1.28, 0.24), flat(p.t)); m.position.set(-W / 2 + 0.6, H / 2 + 0.28, 0); par.add(m); return { p, m }; };
    const txt = new T.Group(); group.add(txt); const tags = [tag('Tasvir', pic), tag('Ovoz', voice), tag('Matn', txt)];
    if (document.fonts?.load) Promise.all([document.fonts.load('600 40px Onest', 'Aa'), document.fonts.load('600 40px Onest', '‘')]).then(() => { chips.forEach((c) => { c.f.go(); c.b.go(); }); tags.forEach((x) => x.p.go()); api.nudge?.(); }).catch(() => {});
    let seen = -1;
    return (t) => {
      const p = api.q, e = smooth(0.14, 0.34, p) * (1 - smooth(0.8, 0.95, p)), fl = smooth(0.9, 0.96, p) > 0.5, nv = (i) => smooth(0.6 + (i / N) * 0.12, 0.66 + (i / N) * 0.12, p);
      const a = Math.sin(t * 1.9) * 0.55, line = Math.floor(t / 2.6) % 3, f = Math.floor(t * 30);
      if (f !== seen) { seen = f; scr.go(a, fl ? 1 : 0, line, 1 - Math.min(1, e * 3)); }
      const v = smooth(0.57, 0.7, p) * (1 - smooth(0.8, 0.95, p));
      pic.position.z = -1.75 * e; voice.position.z = 0.16 + (0.05 + 0.5 * v) * e; voice.position.y = 0.72 * v; sm.material.color.setRGB(1 - 0.62 * v, 1 - 0.55 * v, 1 - 0.2 * v); const zt = 0.3 + 1.6 * e; txt.position.z = zt;
      plate.material.opacity = 0.17 * e; plate.visible = e > 0.01; tags.forEach((x) => { x.m.material.opacity = smooth(0.6, 1, e) * (x === tags[1] ? 1 : 1 - v); x.m.visible = e > 0.5; });
      rods.forEach((m) => { m.visible = e > 0.02; m.scale.y = Math.max(0.001, zt - pic.position.z); m.position.z = (zt + pic.position.z) / 2; });
      chips.forEach((c, i) => { const s = smooth(0.12 + i * 0.12, 0.7 + i * 0.12, e), k = smooth(0.4 + i * 0.05, 0.5 + i * 0.05, p); c.g.visible = s > 0.01; c.g.scale.setScalar(Math.max(0.001, s)); c.g.position.set((i === 1 ? 0.22 : -0.22) * s, T.MathUtils.lerp(-0.6, 0.62 - i * 0.62, s) - 0.5 * v, zt + Math.sin(k * Math.PI) * 0.45); c.g.rotation.x = k * Math.PI; });
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1) - 0.5, w = who(i), n = nv(i), live = 0.72 + 0.28 * Math.sin(t * 5 + i * 1.3), h0 = speech(i * 1.7 + 4), h1 = speech(i + 1);
        const gap = i === 17 || i === 27 ? 0 : 1, L = T.MathUtils.lerp(h0, h1, n) * live * T.MathUtils.lerp(0.34, 0.62, e) + Math.sin(n * Math.PI) * 0.3;
        bars.set(i, u * (W - 0.3), T.MathUtils.lerp(-H / 2 - 0.42, w ? -0.42 : 0.36, e), 0.04, L, gap * smooth(0, 0.7, t - i * 0.012), 0, INK, w ? AMBER : WHITE, n);
      }
      bars.done();
      const yaw = -0.72 * smooth(0.12, 0.34, p) + 0.36 * smooth(0.38, 0.5, p) + 0.95 * smooth(0.56, 0.7, p) - 0.59 * smooth(0.8, 0.98, p);
      const n0 = api.narrow ? 0.8 : 1; group.rotation.set(0.1 + 0.14 * e + Math.sin(t * 0.6) * 0.015, (yaw - 0.16 * (1 - e)) * n0 + Math.sin(t * 0.45) * 0.05, 0);
      const z = 1 - 0.16 * e + 0.1 * smooth(0.38, 0.48, p) * (1 - smooth(0.58, 0.66, p)); group.scale.setScalar(z * ease(t / 0.9)); group.position.y = Math.sin(t * 0.8) * 0.04 + 0.12 * (1 - e);
    };
  },
  /* two cups talking: the voice travels in an arc from the one who speaks to the other */
  talk(root, api) {
    api.shadowSpan = 5; const A = piyola(), B = piyola(AMBER); root.add(A, B); const N = 26, arcs = [0, 1, 2].map(() => { const b = new Bars(N, 0.05); root.add(b.m); return b; });
    return (t) => {
      const p = api.q, D = api.narrow ? 1.45 : 2.1, h = api.narrow ? 1.5 : 1.7;
      const cur = Math.min(2, Math.floor(p * 3)), on = [cur !== 1, cur === 1], beat = Math.abs(Math.sin(t * 7)) * 0.05;
      [[A, -1, on[0]], [B, 1, on[1]]].forEach(([c, d, o]) => { c.userData.k = (c.userData.k || 0) + ((o ? 1 : 0) - (c.userData.k || 0)) * 0.12; const k = c.userData.k; c.position.set(d * D, k * (0.14 + beat), 0); c.rotation.set(0.05 + k * 0.1, t * 0.22 * d, -d * -0.12 * k); c.scale.setScalar(0.92 + k * 0.12); c.userData.tea.position.y = 0.8 + k * Math.sin(t * 14) * 0.012; });
      arcs.forEach((b, j) => {
        const loc = p * 3 - j, dir = j === 1 ? -1 : 1;
        for (let i = 0; i < N; i++) {
          const k = smooth(-0.08, 1.12, loc) * 1.75 - (i / N) * 0.75, u = Math.min(1, Math.max(0, k)), x = dir * (-D + u * 2 * D), y = 1.05 + Math.sin(u * Math.PI) * h, s = smooth(0, 0.1, k) * (1 - smooth(0.9, 1, k)), sl = -dir * Math.cos(u * Math.PI) * -0.55;
          b.set(i, x, y, 0.1 + Math.sin(i) * 0.05, (0.08 + 0.55 * speech(i * (j + 1) + j * 5)) * (0.7 + 0.3 * Math.sin(t * 8 + i * 1.3)), s, sl, j === 1 ? AMBER : WHITE);
        }
        b.done();
      });
    };
  },
  /* the editor's pencil strikes the wrong term and the plate turns over to the right one */
  fix(root, api) {
    api.bare = true; const g = new T.Group(); root.add(g);
    const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
    const box = (w, h, col) => { const q = new T.ExtrudeGeometry(rr(w, h, Math.min(0.2, h / 2.4)), { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 5, curveSegments: 16 }); q.translate(0, 0, -0.1); return new T.Mesh(q, glossy({ color: col, side: T.FrontSide, roughness: 0.32 })); };
    const redo = [], label = (s, w, h, col, size) => { const cv = document.createElement('canvas'); cv.width = 1400; cv.height = Math.round(1400 * h / w); const c = cv.getContext('2d'), t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const go = () => { c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = col; let z = cv.height * size; do c.font = '700 ' + z-- + 'px Sora, sans-serif'; while (c.measureText(s).width > 1270); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 700, cv.height * 0.52); t.needsUpdate = true; }; go(); redo.push(go); return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); };
    const plate = (s, w, h, y, col, ink, size) => { const q = new T.Group(); q.add(box(w, h, col)); const l = label(s, w, h, ink, size); l.position.z = 0.135; q.add(l); q.position.y = y; g.add(q); return q; };
    const top = plate('The period depends on the length', 3.7, 0.44, 1.38, '#e4e9f7', INK, 0.44), low = plate('uzunlikka bog‘liq', 3.4, 0.66, -0.98, INK, WHITE, 0.52);
    const W = 4.1, H = 1.0, word = new T.Group(); word.position.y = 0.24; g.add(word); const front = box(W, H, AMBER), back = box(W, H, COBALT); front.scale.z = back.scale.z = 0.5; front.position.z = 0.066; back.position.z = -0.066; word.add(front, back);
    const lf = label('Muddat', W, H, INK, 0.58), lb = label('Tebranish davri', W, H, WHITE, 0.58); lf.position.z = 0.136; lb.position.z = -0.136; lb.rotation.x = Math.PI; word.add(lf, lb);
    const cut = new T.Mesh(new T.CapsuleGeometry(0.045, 1, 6, 12), glossy({ color: '#d6281e' })); cut.rotation.z = Math.PI / 2 - 0.05; cut.position.z = 0.16; word.add(cut);
    const pen = new T.Group(), part = (geo, col, y, o = {}) => { const m = new T.Mesh(geo, glossy({ color: col, side: T.FrontSide, ...o })); m.position.y = y; pen.add(m); };
    part(new T.CylinderGeometry(0.13, 0.13, 1.9, 6), COBALT, 1.4, { flatShading: true }); part(new T.CylinderGeometry(0.135, 0.135, 0.16, 24), WHITE, 2.4); part(new T.CylinderGeometry(0.12, 0.13, 0.2, 24), AMBER, 2.56); part(new T.CylinderGeometry(0.13, 0.045, 0.32, 6), '#f3cf9e', 0.29, { flatShading: true, clearcoat: 0 }); part(new T.CylinderGeometry(0.045, 0.004, 0.13, 12), INK, 0.065); g.add(pen); shade(g);
    if (document.fonts?.load) document.fonts.load('700 40px Sora', 'Aa‘').then(() => { redo.forEach((f) => f()); api.nudge?.(); }).catch(() => {});
    return (t) => {
      const p = api.q, st = smooth(0.24, 0.42, p), fl = smooth(0.5, 0.72, p), inn = smooth(0.08, 0.24, p), out = smooth(0.42, 0.56, p), L = 2.3;
      word.rotation.x = fl * Math.PI; word.position.z = Math.sin(fl * Math.PI) * 0.9; word.scale.setScalar(1 + 0.05 * Math.sin(fl * Math.PI) + 0.04 * smooth(0.72, 0.8, p));
      cut.visible = st > 0.01 && fl < 0.5; cut.scale.y = Math.max(0.01, st * L); cut.position.x = -L / 2 + (st * L) / 2;
      const x = -L / 2 + st * L; pen.position.set(T.MathUtils.lerp(3.6, x, inn) + out * 3.8, T.MathUtils.lerp(2.6, 0.24 + x * 0.05, inn) + out * 2.4 + Math.sin(t * 2) * 0.02, T.MathUtils.lerp(1.6, 0.24, inn) + out * 0.8); pen.rotation.set(0.42, 0, -0.62 + Math.sin(st * 22) * 0.05 * (st > 0 && st < 1 ? 1 : 0)); pen.visible = inn > 0.01 && out < 0.99;
      top.position.x = -0.18 + Math.sin(t * 0.5) * 0.05; low.position.x = 0.3 - Math.sin(t * 0.5) * 0.05; top.rotation.y = low.rotation.y = 0;
      g.rotation.set(0.05 + Math.sin(t * 0.6) * 0.02, -0.34 + 0.6 * p + Math.sin(t * 0.4) * 0.04, 0); g.scale.setScalar(ease(t / 0.9));
    };
  },
  /* real progress of a video: the cup fills as far as the work has got */
  brew(root, api) {
    api.shadowSpan = 5; const pot = new T.Group(), inner = choynak(); inner.rotation.y = Math.PI; pot.add(inner); const cup = piyola(); root.add(pot, cup); const S = 20, st = new Bars(S, 0.05); root.add(st.m); const vap = steam(24, 1.0, 1.4); root.add(vap.m);
    const tipL = new T.Vector3(-1.93, 1.66, 0), tip = new T.Vector3(); let on = 1;
    return (t) => {
      const p = api.q; on += ((p < 0.999 ? 1 : 0) - on) * 0.05;
      pot.position.set(1.5 + (1 - on) * 0.5, 1.5 + Math.sin(t * 0.9) * 0.04 - (1 - on) * 1.46, (1 - on) * -0.5); pot.rotation.z = 0.56 * on; pot.rotation.y = Math.sin(t * 0.45) * 0.06 + (1 - on) * -0.5; pot.updateMatrix(); tip.copy(tipL).applyMatrix4(pot.matrix);
      cup.position.set(-1.1, 0, 0); cup.rotation.y = t * 0.16; const y = 0.34 + 0.52 * p, r = p < 0.45 ? 0.66 + 0.4 * p / 0.9 : 0.86 + 0.16 * (p - 0.45); const tea = cup.userData.tea; tea.position.y = y + Math.sin(t * 6) * 0.005 * on; tea.scale.setScalar(Math.min(1, r)); tea.visible = p > 0.01;
      const G = 5.2, T1 = Math.sqrt((2 * Math.max(0.2, tip.y - y)) / G);
      for (let i = 0; i < S; i++) { const k = (i / S + t * 0.62) % 1, a = k * T1; st.set(i, tip.x - 0.62 * a + (rnd(i) - 0.5) * 0.3 * (0.35 + k), tip.y - 0.5 * G * a * a, (rnd(i + 9) - 0.5) * 0.24, 0.04 + 0.22 * speech(i), smooth(0.8, 1, on) * smooth(0, 0.07, k) * (1 - smooth(0.95, 1, k)), Math.atan2(0.62, G * a + 0.8) * -1, INK); }
      st.done(); vap.tick(t, -1.1, 1.05, 0, 1.1 * smooth(0.6, 1, 1 - on));
    };
  },
  cup(root) {
    const c = piyola(); root.add(c); const st = steam(30, 1.2, 1.7); root.add(st.m);
    return (t) => { const s = ease(t / 1.1); c.scale.setScalar(s); c.rotation.y = t * 0.3 + (1 - s) * 3; st.tick(t, 0, 1.0, 0, s); };
  },
  dam(root, api) {
    const c = choynak(); root.add(c); const st = steam(40, 1.0, 1.9); root.add(st.m);
    return (t) => { c.rotation.y = -0.35 + api.spin + Math.sin(t * 0.5) * 0.3; const j = Math.max(0, Math.sin(t * 2.1)) * Math.abs(Math.sin(t * 17)); c.userData.lid.position.y = j * 0.05; c.userData.lid.rotation.z = Math.sin(t * 17) * 0.02 * j; st.tick(t, 0, 1.85, 0, 1.2); };
  }
};
const CAM = { hero: null, pack: [0, 3.0, 8.6, 1.02, 27], cup: [0, 2.5, 7.4, 1.05, 27], dam: [0, 2.3, 9.6, 1.6, 27], layers: [0, 0.5, 9.4, 0, 27], talk: [0, 2.7, 11.2, 1.35, 27], fix: [0, 0.2, 9.8, 0.12, 27], brew: [0, 4.1, 11.4, 1.3, 27] };

export function mount(cv, mode, opt = {}) {
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02;
  const S = new T.Scene(), pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; S.environmentIntensity = 0.55; pm.dispose();
  const cam = new T.PerspectiveCamera(27, 1, 0.1, 60), world = new T.Group(), root = new T.Group(); S.add(world); world.add(root);
  const phone = Math.min(cv.clientWidth, window.innerWidth) < 560;
  const api = { i: opt.index || 0, shadowSpan: 4, p: 0, q: 0, spin: 0 }, tick = SC[mode](root, api);
  const key = new T.DirectionalLight('#fff4e6', 1.75); key.position.set(3.6, 7.5, 4.4); key.castShadow = true; key.shadow.mapSize.setScalar(mode === 'hero' && !phone ? 2048 : 1024); key.shadow.radius = 7; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  const q = api.shadowSpan; Object.assign(key.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 0.5, far: 24 }); world.add(key, key.target);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 30), new T.ShadowMaterial({ color: '#3a1c00', opacity: opt.shadow ?? 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; if (!api.bare) world.add(floor);
  let heroCam = null;
  const size = () => {
    const w = cv.clientWidth || 1, h = cv.clientHeight || 1, asp = w / h; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.6 : 1.75)); R.setSize(w, h, false); cam.aspect = asp;
    if (mode === 'hero') {
      cam.fov = 26;
      if (asp > 1.15) { const d = 13.4; cam.position.set(0, 2.9, d); cam.lookAt(0, 2.3, 0); const half = Math.tan(T.MathUtils.degToRad(13)) * d * asp; root.position.x = Math.min(2.2, Math.max(0.9, half - 3.6)); }
      else { const d = 13.2 * Math.max(1, 0.95 / asp); cam.position.set(0, 3.4, d); cam.lookAt(0, asp < 0.95 ? 1.42 + 0.13 * d : 2.6, 0); root.position.x = -0.42; }
      heroCam = cam.position.clone();
    } else { const c = CAM[mode], d = c[2] * Math.max(1, ({ layers: 1.12, talk: api.shadowSpan && asp < 1 ? 1.05 : 1.3, fix: 1.02, brew: 1.18 }[mode] || 1.02) / asp); api.narrow = asp < 1; cam.fov = c[4]; cam.position.set(c[0], c[1] * d / c[2], d); cam.lookAt(0, c[3], 0); }
    cam.updateProjectionMatrix();
  };
  let raf = 0, t = opt.at ?? 6, prev = 0, seen = true, dead = false, mx = 0, my = 0;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let vel = 0, held = false, lx = 0;
  const draw = () => { if (heroCam) { const q = api.q; cam.position.set(heroCam.x - 0.5 * q, heroCam.y - 0.7 * q, heroCam.z - 2.4 * q); } tick(t); R.render(S, cam); };
  api.nudge = () => { if (!dead) draw(); };
  const down = (e) => { held = true; lx = e.clientX; cv.setPointerCapture?.(e.pointerId); cv.style.cursor = 'grabbing'; }, drag = (e) => { if (!held) return; vel = (e.clientX - lx) * 0.012; api.spin += vel; lx = e.clientX; if (mq.matches) draw(); }, up = () => { held = false; cv.style.cursor = 'grab'; };
  if (opt.drag) { cv.style.cursor = 'grab'; cv.style.touchAction = 'pan-y'; cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', drag); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
  const loop = (now) => { raf = 0; if (dead) return; if (opt.slow && now - prev < 30) return go(); const dt = Math.min(0.05, (now - prev) / 1000 || 0); t += dt; prev = now; api.q += (api.p - api.q) * (1 - Math.exp(-dt * 9)); if (!held) { api.spin += vel; vel *= Math.exp(-dt * 3); } world.rotation.y += (mx * 0.2 - world.rotation.y) * 0.05; world.rotation.x += (my * 0.05 - world.rotation.x) * 0.05; draw(); go(); };
  const go = () => { if (!raf && !dead && seen && !mq.matches && !opt.still) raf = requestAnimationFrame(loop); };
  const calm = () => { if (mq.matches) { cancelAnimationFrame(raf); raf = 0; t = Math.max(t, 9); api.q = api.p; draw(); } else { prev = performance.now(); go(); } };
  const move = (e) => { mx = (e.clientX / window.innerWidth) * 2 - 1; my = (e.clientY / window.innerHeight) * 2 - 1; };
  size(); const ro = new ResizeObserver(() => { if (!dead) { size(); draw(); } }); ro.observe(cv);
  const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) { prev = performance.now(); go(); } }); io.observe(cv);
  mq.addEventListener('change', calm); window.addEventListener('pointermove', move, { passive: true });
  if (mq.matches) t = 9;
  draw(); prev = performance.now(); go();
  return {
    set(i) { api.i = i; if (mq.matches) { for (let n = 0; n < 60; n++) { t += 0.05; tick(t); } draw(); } },
    progress(p) { api.p = p; if (mq.matches || opt.still) { api.q = p; draw(); } },
    seek(x) { t = x; for (let n = 0; n < 40; n++) tick(t + n * 0.02); draw(); },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mq.removeEventListener('change', calm); window.removeEventListener('pointermove', move); S.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); R.dispose(); }
  };
}
