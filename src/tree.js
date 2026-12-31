// Ёлка: лапы, огоньки, шары, гирлянда флажков и цепь из деревянных колец.
import * as THREE from 'three';
import { rng, lerp, clamp, ss, TAU } from './util.js';
import { toon, paint, facet } from './style.js';
import { V, C, Kit, tris, bare, canvasTex } from './build.js';

export const TREE = V(-1.35, 0, -1.55), TOP = 2.72, LOW = 0.52;
export const envR = y => lerp(1.06, 0.07, Math.pow(clamp((y - LOW) / (TOP - LOW - 0.12)), 0.93));      // граница веток: снаружи её свободно
const onTree = (a, y, out = 0) => V(Math.sin(a) * (envR(y) + out), y, Math.cos(a) * (envR(y) + out));    // a = 0 смотрит в комнату (+z)

// место серого кота: площадка из трёх веток справа от середины, перед ним — шар на длинной ветке
export const PERCH = { y: 1.4, at: V(0.111, 1.4, 0.549), yaw: -1.17, ball: { at: V(-0.152, 1.688, 0.662), len: 0.172, r: 0.043 } };
const FW = V(Math.sin(PERCH.yaw), 0, Math.cos(PERCH.yaw)), HIPS = PERCH.at.clone().addScaledVector(FW, -0.2).setY(PERCH.y + 0.075), NECK = PERCH.at.clone().addScaledVector(FW, 0.03).setY(PERCH.y + 0.1), SKULL = PERCH.at.clone().addScaledVector(FW, 0.075).setY(PERCH.y + 0.175), BALL = PERCH.ball.at.clone().setY(PERCH.ball.at.y - PERCH.ball.len), BODY = new THREE.Line3(HIPS, NECK), near3 = V(), REACH = new THREE.Line3(NECK, BALL), HAND = V(-0.05, 0.03, 0.09).applyAxisAngle(V(0, 1, 0), PERCH.yaw).add(PERCH.at);
const taken = p => BODY.closestPointToPoint(p, true, near3).distanceTo(p) < 0.096 || (p.y > PERCH.y + 0.005 && REACH.closestPointToPoint(p, true, near3).distanceTo(p) < 0.105) || p.distanceTo(SKULL) < 0.112 || p.distanceTo(HAND) < 0.075 || p.distanceTo(BALL) < 0.15 || (Math.hypot(p.x - BALL.x, p.z - BALL.z) < 0.07 && p.y > BALL.y && p.y < PERCH.ball.at.y - 0.01);

function boughs(r) {
  let T = [], K = [], free = true; const tips = [], lamps = [], up = V(0, 1, 0), A = V(), B = V(), D = V(), S = V();
  const twig = (b, dir, len, w, lift, kind) => {        // веточка: ромб с ребром посередине
    S.crossVectors(dir, up).normalize(); const t = b.clone().addScaledVector(dir, len), m = b.clone().addScaledVector(dir, len * 0.42), l = m.clone().addScaledVector(S, -w), q = m.clone().addScaledVector(S, w), h = m.clone(); h.y += lift; l.y -= lift * 0.7; q.y -= lift * 0.7;
    if (free && [b, t, l, q, h, m, b.clone().lerp(t, 0.7), b.clone().lerp(t, 0.2)].some(taken)) return null; T.push(b, h, l, l, h, t, t, h, q, q, h, b); K.push(kind, kind + 1, kind + 1, kind); return t;
  };
  const rows = 17; let n0 = 0;
  for (let i = 0; i < rows; i++) {
    const k = i / (rows - 1), yt = lerp(LOW + 0.04, TOP - 0.3, Math.pow(k, 0.96)), n = Math.round(lerp(18, 7, Math.pow(k, 0.85))), off = r() * TAU;
    for (let j = 0; j < n; j++) {
      const a = off + (j + (r() - 0.5) * 0.45) / n * TAU, y1 = yt + (r() - 0.35) * 0.09, R = envR(y1 + 0.02) * lerp(0.84, 0.97, r()), y0 = y1 + R * lerp(0.2, 0.34, r()), sx = Math.sin(a), sz = Math.cos(a);
      const P = u => V(sx * R * u, lerp(y0, y1, Math.pow(u, 1.35)) + 0.035 * R * Math.pow(u, 6), sz * R * u), st = R > 0.7 ? 6 : R > 0.42 ? 5 : R > 0.24 ? 4 : 3, wide = lerp(0.34, 0.42, r());
      for (let s = 0; s < st; s++) {
        const u = lerp(0.26, 0.86, s / (st - 1)), b = P(u); D.copy(P(u + 0.05)).sub(b).normalize(); S.crossVectors(D, up).normalize(); const L = R * wide * (1.12 - 0.72 * u) * (0.55 + 0.9 * Math.sin(Math.min(1, u + 0.16) * Math.PI * 0.62)) * 0.86;
        for (const e of [-1, 1]) { A.copy(D).multiplyScalar(0.8).addScaledVector(S, e * lerp(0.75, 1, r())).normalize(); A.y -= 0.1 + r() * 0.12; A.normalize(); const len = L * lerp(0.85, 1.15, r()); let t = b.clone().addScaledVector(A, len); const over = Math.hypot(t.x, t.z) - envR(t.y) * 0.985; const q = over > 0 ? Math.max(0.3, 1 - over / len * 1.25) : 1; t = twig(b, A.clone(), len * q, len * 0.2, 0.02 + 0.018 * R, 0); const lit = r() < 0.62, far = lit ? 0.25 + 0.3 * r() : 0; if (t && lit) lamps.push(t.clone().lerp(b, far).add(V(0, 0.022, 0))); }
      }
      const b = P(0.72); D.copy(P(1)).sub(b); const len = D.length(); const t = twig(b, D.normalize().clone(), len, 0.045 + 0.035 * R, 0.022, 2); if (t) tips.push({ p: t, a: Math.atan2(sx, sz), y: t.y, R }); if (r() < 0.6 && t) lamps.push(t.clone().lerp(b, 0.2).add(V(0, 0.018, 0)));
      B.copy(P(0)); const e = P(0.8), w = 0.012 + 0.008 * R; if (![0.35, 0.5, 0.65, 0.8].some(u => taken(P(u)))) T.push(B.clone().add(V(sz * w, 0, -sx * w)), B.clone().add(V(-sz * w, 0, sx * w)), e) && K.push(5);
    }
  }
  for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; twig(V(0, TOP - 0.34, 0), V(Math.sin(a) * 0.26, 1, Math.cos(a) * 0.26).normalize(), 0.25, 0.035, 0.0, 2); }
  // отдельные ветки: a — направление, R — длина, y0 и y1 — высота у ствола и на конце
  const own = (a, R, y0, y1, wide, st = 5) => { const sx = Math.sin(a), sz = Math.cos(a), P = u => V(sx * R * u, lerp(y0, y1, Math.pow(u, 1.35)), sz * R * u); for (let s = 0; s < st; s++) { const u = lerp(0.3, 0.86, s / (st - 1)), b = P(u); D.copy(P(u + 0.05)).sub(b).normalize(); S.crossVectors(D, up).normalize(); const L = R * wide * (1.12 - 0.72 * u) * 0.95; for (const e of [-1, 1]) { A.copy(D).multiplyScalar(0.8).addScaledVector(S, e * lerp(0.75, 1, r())).normalize(); A.y -= 0.06 + r() * 0.05; A.normalize(); const q = L * lerp(0.9, 1.1, r()); twig(b, A.clone(), q, q * 0.2, 0.026, 0); } } const b = P(0.72); D.copy(P(1)).sub(b); const l = D.length(); twig(b, D.normalize().clone(), l, 0.05, 0.022, 2); B.copy(P(0)); const e = P(0.8); T.push(B.clone().add(V(sz * 0.016, 0, -sx * 0.016)), B.clone().add(V(-sz * 0.016, 0, sx * 0.016)), e); K.push(5); };
  const hi = [C(0x4d7a48), C(0x436d43), C(0x587f45)], mid = [C(0x33593a), C(0x2c5036), C(0x3b6140)], tip = [C(0x6d9350), C(0x7a9b56), C(0x5f8a4c)], dk = C(0x1a3325);
  const tint = (T, K, y = 0) => paint(tris(T), (c, p, nn, f) => { const k = K[f]; if (k === 5) return void c.set(0x4a3426); const rad = Math.hypot(p.x, p.z) / envR(p.y + y); c.copy((k >= 2 ? tip : k === 1 ? mid : hi)[(r() * 3) | 0]).lerp(dk, 0.72 * (1 - ss(0.3, 0.86, rad))).multiplyScalar(0.88 + r() * 0.26); });
  free = false; own(-0.225, 0.69, 1.9, 1.7, 0.2); const all = T, g = tint(T, K); T = []; K = []; const Y = PERCH.y; own(-0.1, 0.66, -0.004, -0.05, 0.3); own(0.22, 0.655, -0.004, -0.05, 0.3); own(0.54, 0.62, -0.004, -0.05, 0.3);      // площадка — в координатах своей оси на стволе
  return { g, tips, lamps, T: all.concat(T.map(v => v.clone().setY(v.y + Y))), stand: tint(T, K, Y) };
}

// сцепка точек вдоль ёлки: точки крепления и провис между ними
function strand(a0, a1, y0, y1, n, sag, out) {
  const P = []; for (let i = 0; i < n; i++) for (let s = 0; s < 14; s++) { const k = (i + s / 14) / n, u = s / 14, y = lerp(y0, y1, k) - sag * 4 * u * (1 - u); P.push(onTree(lerp(a0, a1, k), y, out)); } P.push(onTree(a1, y1, out)); return new THREE.CatmullRomCurve3(P);
}
const wire = (curve, n, r, c, kit) => kit.add(new THREE.TubeGeometry(curve, n, r, 3), c, undefined, undefined, 1, 0.05);

// картинки на флажках: простые силуэты
function flags(g, W, H) {
  const cw = W / 5, ch = H / 2, P = (c, ...a) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); g.fill(); }, O = (c, x, y, r, q = r, a = 0, n = 9) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const t = i / n * TAU, u = Math.cos(t) * r, v = Math.sin(t) * q; g.lineTo(x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)); } g.closePath(); g.fill(); };
  const bg = ['#d9583f', '#7fb0bf', '#e9d9b4', '#d8654f', '#6fa3b8', '#e8d6ac', '#cf4b3c', '#86b6c2', '#ecdcb8', '#dd6a4c'], ed = ['#f0dcb0', '#f3e6c6', '#c8463a', '#f3e2bd', '#f3e6c6', '#4f8ea6', '#f0dcb0', '#f6ead0', '#c8463a', '#f3e2bd'], k = '#2b1a14', w = '#fbf3e2';
  const art = [
    () => { O('#a5673a', 0, 6, 25, 23); O('#a5673a', -18, -15, 9); O('#a5673a', 18, -15, 9); O('#e2b98a', -18, -15, 5); O('#e2b98a', 18, -15, 5); O('#e7c79c', 0, 14, 12, 10); O(k, 0, 9, 4, 3); O(k, -9, 0, 2.6); O(k, 9, 0, 2.6); },                                                              // мишка
    () => { O(w, -8, -22, 5, 17, -0.1); O(w, 8, -22, 5, 17, 0.1); O('#eeb0a2', -8, -22, 2.2, 11, -0.1); O('#eeb0a2', 8, -22, 2.2, 11, 0.1); O(w, 0, 8, 21, 19); O(k, -7, 4, 2.4); O(k, 7, 4, 2.4); O('#d9583f', 0, 12, 3, 2.4); },                                                                              // зайка
    () => { O('#b8532a', 17, -4, 11, 26, 0.35); O('#d97a3e', 18, -10, 5, 14, 0.35); O('#b8532a', -3, 13, 14, 18); O('#b8532a', -9, -11, 12, 11); P('#b8532a', -18, -17, -15, -30, -9, -19); O('#efd2a4', -6, 16, 6, 11); O(k, -13, -12, 2.4); O('#6a3a1c', -17, 8, 5, 6); },                                      // белка
    () => { P('#2f6b45', 0, -34, 17, -10, -17, -10); P('#2f6b45', 0, -20, 23, 9, -23, 9); P('#2f6b45', 0, -4, 28, 28, -28, 28); P('#6a4326', -5, 28, 5, 28, 5, 37, -5, 37); O('#f2c44c', 0, -35, 5); O('#f2c44c', -9, 3, 3.2); O('#f2c44c', 9, 17, 3.2); O(w, 5, -9, 3); O(w, -10, 20, 3); },                       // ёлка
    () => { O(w, 0, 20, 18); O(w, 0, -4, 13); O(w, 0, -22, 9.5); O(k, -3.5, -24, 1.8); O(k, 3.5, -24, 1.8); P('#e58a35', 0, -21, 12, -18, 0, -18); P('#c61212', -9, -31, 9, -31, 6, -42, -6, -42); O(k, 0, -6, 1.8); O(k, 0, 2, 1.8); },                                                                        // снеговик
    () => { O('#4f7d95', 0, 0, 26, 17, 0.2); O('#d14a35', -8, 5, 17, 13, 0.2); O('#24303a', -18, -13, 11, 10); P('#e2b14c', -28, -14, -28, -8, -36, -10); O(w, -20, -15, 2.4); P('#24303a', 20, 2, 41, 13, 36, 19, 17, 12); O('#d9d3c2', 6, -4, 13, 7, 0.4); },                                                    // снегирь
    () => { for (const s of [-1, 1]) { const X = x => s * x; P(w, X(4), -6, X(26), -6, X(27), 18, X(22), 30, X(10), 31, X(4), 20); P(w, X(27), 4, X(35), -1, X(39), 6, X(33), 16, X(26), 19); P('#f0c24a', X(2), -20, X(28), -20, X(28), -7, X(2), -7); P('#cf4b3c', X(15), 2, X(21), 10, X(15), 18, X(9), 10); } },                                                            // варежки
    () => { O('#6b4a33', 4, 6, 27, 21); for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.36; P('#4a3122', 4 + Math.cos(a) * 24, 6 + Math.sin(a) * 18, 4 + Math.cos(a + 0.12) * 38, 6 + Math.sin(a + 0.12) * 30, 4 + Math.cos(a + 0.3) * 24, 6 + Math.sin(a + 0.3) * 18); } P('#e0b98c', -12, -2, -36, 14, -10, 22); O(k, -35, 13, 3); O(k, -18, 6, 2.3); O('#c61212', 6, -18, 6); },   // ёж
    () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a), q = (x, y) => [x * c - y * s, x * s + y * c]; P('#4f8ea6', ...q(-2.4, 0), ...q(-2.4, 33), ...q(2.4, 33), ...q(2.4, 0)); P('#4f8ea6', ...q(0, 15), ...q(12, 25), ...q(9, 28), ...q(0, 20), ...q(-9, 28), ...q(-12, 25)); } },                                             // снежинка
    () => { P('#e9c04a', ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? 14 : 34; return [Math.cos(a) * q, Math.sin(a) * q]; }).flat()); P('#f6dc85', 0, -34, 8, -11, 0, 0, -8, -11); },                                                                                        // звезда
  ];
  art.forEach((f, i) => { g.save(); g.translate((i % 5) * cw, ((i / 5) | 0) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.fillStyle = bg[i]; g.fillRect(0, 0, cw, ch); g.strokeStyle = ed[i]; g.lineWidth = cw * 0.045; g.strokeRect(cw * 0.06, ch * 0.05, cw * 0.88, ch * 1.2); g.translate(cw / 2, ch * 0.44); g.scale(cw / 104, cw / 104); f(); g.restore(); });
}

export function buildTree(scene, lite, dimU) {
  const r = rng(21), G = new THREE.Group(); G.position.copy(TREE); scene.add(G);
  const { g, tips, lamps, T, stand: sb } = boughs(r), mat = toon({ vertexColors: true, side: THREE.DoubleSide }, { size: 0.35, k: 0.22 });
  const needles = new THREE.Mesh(g, mat); needles.castShadow = needles.receiveShadow = true; G.add(needles); const stand = new THREE.Group(), sm = new THREE.Mesh(sb, mat); stand.position.y = PERCH.y; sm.castShadow = sm.receiveShadow = true; stand.add(sm); G.add(stand);
  const k = new Kit(r); k.add(new THREE.CylinderGeometry(0.012, 0.055, TOP - 0.1, 7), [0x5a3d2a, 0x4a3122, 0x6a4a34], [0, TOP / 2, 0]);
  k.add(new THREE.ConeGeometry(0.3, 1.72, 11, 5), [0x1f3f2a, 0x264a31, 0x1a3625], [0, 1.6, 0]);
  k.add(new THREE.CylinderGeometry(0.17, 0.215, 0.17, 10), [0x1f4a34, 0x245539, 0x1a4030], [0, 0.085, 0]); k.add(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 10), [0x2c6446], [0, 0.18, 0]);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6; k.add(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 5), 0x9aa0a4, [Math.sin(a) * 0.1, 0.215, Math.cos(a) * 0.1], [Math.cos(a) * 1.57, 0, -Math.sin(a) * 1.57]); k.add(new THREE.OctahedronGeometry(0.022), 0xc61212, [Math.sin(a) * 0.16, 0.215, Math.cos(a) * 0.16]); }

  // верхушка — звезда
  const star = []; for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, b = (i + 1) / 10 * TAU + Math.PI / 2, p = i % 2 ? 0.05 : 0.125, q = i % 2 ? 0.125 : 0.05, A = V(Math.cos(a) * p, Math.sin(a) * p, 0), B = V(Math.cos(b) * q, Math.sin(b) * q, 0), O = V(0, 0, s * 0.032); star.push(...(s > 0 ? [O, A, B] : [O, B, A])); }
  const sg = tris(star); sg.translate(0, TOP + 0.005, 0); const starM = new THREE.Mesh(paint(sg, (c, p, n) => { c.set(n.x + n.y > 0.35 ? 0xf04a35 : n.x + n.y > -0.3 ? 0xc61212 : 0x8c0c10); }), toon({ vertexColors: true, emissive: 0xc61212, emissiveIntensity: 0.35 }, { size: 0.2, k: 0.1 })); G.add(starM);

  // гирлянды лежат снаружи границы веток
  const ropes = [strand(-2.2, 1.9, 2.23, 2.02, 5, 0.05, 0.03), strand(-2.2, -0.78, 1.66, 1.58, 3, 0.06, 0.03), strand(0.86, 1.95, 1.5, 1.42, 2, 0.06, 0.03), strand(-2.2, 1.9, 1.2, 0.95, 8, 0.05, 0.032)], near = [], fp = [], fu = [], up = V(0, 1, 0); let fi = 0;
  ropes.forEach(c => { wire(c, 90, 0.0022, 0xe8d9b0, k); const len = c.getLength(), n = Math.floor(len / 0.15);
    for (let i = 0; i < n; i++) {
      const u0 = (i + 0.14) / n, u1 = (i + 0.86) / n, a = c.getPointAt(u0), b = c.getPointAt(u1), h = 0.128, dn = q => { const an = Math.atan2(q.x, q.z), y = q.y - h * 0.985, rr = Math.hypot(q.x, q.z) + Math.max(0, envR(Math.max(y, LOW)) - envR(q.y)) * 0.98 + 0.004; return V(Math.sin(an) * rr, y, Math.cos(an) * rr); }, a2 = dn(a), b2 = dn(b), m = a2.clone().add(b2).multiplyScalar(0.5), m0 = a.clone().add(b).multiplyScalar(0.5); m.lerp(m0, 0.24);
      const flip = a.x * b.z - a.z * b.x < 0, cell = fi * 7 % 10, cx = cell % 5, cy = (cell / 5) | 0, U = (x, y) => [(cx + x) / 5, 1 - (cy + y) / 2], P = [[a, 0, 0], [b, 1, 0], [b2, 1, 1], [m, 0.5, 0.76], [a2, 0, 1], [m0, 0.5, 0]]; fi++;
      for (const q of [a, b, a2, b2, m0, m, a.clone().lerp(a2, 0.5), b.clone().lerp(b2, 0.5), m0.clone().lerp(m, 0.5)]) near.push([q, 0.022]);
      for (const t of [[0, 4, 3], [0, 3, 5], [5, 3, 1], [1, 3, 2]]) for (const j of t) { fp.push(...P[j][0].toArray()); fu.push(...U(flip ? P[j][1] : 1 - P[j][1], P[j][2])); }
    } });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.computeVertexNormals();
  const fm = new THREE.Mesh(fg, toon({ map: canvasTex(900, 432, flags), side: THREE.DoubleSide }, { size: 0.3, k: 0.12 })); fm.castShadow = true; fm.receiveShadow = true; G.add(fm);

  const chains = [strand(-2.2, 1.9, 1.98, 1.78, 6, 0.04, 0.042), strand(-2.2, 1.9, 1.38, 1.1, 7, 0.07, 0.045), strand(-2.2, 1.9, 0.92, 0.69, 8, 0.045, 0.045)], M = new THREE.Matrix4(), t = V(), nx = V(), by = V(), rings = [];
  chains.forEach(c => { const n = Math.round(c.getLength() / 0.034); for (let i = 0; i < n; i++) { const u = i / n, p = c.getPointAt(u); c.getTangentAt(u, t); nx.set(p.x, 0.25, p.z).normalize(); nx.addScaledVector(t, -nx.dot(t)).normalize(); by.crossVectors(nx, t); const a = i % 2 ? nx : by, b = i % 2 ? by.clone().negate() : nx; M.makeBasis(t, a, b).setPosition(p); rings.push(M.clone()); near.push([p, 0.03]); } });
  const rm = new THREE.InstancedMesh(paint(facet(bare(new THREE.TorusGeometry(0.0215, 0.0052, 4, 9))), (c, p, n) => c.set(n.y > 0.3 ? 0xe9c793 : n.y > -0.3 ? 0xd4a869 : 0xb98a50)), toon({ vertexColors: true }, { size: 0.12, k: 0.2 }), rings.length); rings.forEach((m, i) => rm.setMatrixAt(i, m)); rm.castShadow = true; rm.frustumCulled = false; G.add(rm);
  // шары и подвески — только там, где есть место между лап; рядом с котом их нет
  for (let i = 0; i <= 6; i++) near.push([HIPS.clone().lerp(NECK, i / 6), 0.1]); near.push([SKULL, 0.12], [BALL, 0.21], [BALL.clone().setY(BALL.y + 0.1), 0.08]);
  const tr = new THREE.Triangle(), cp = V(), clear = (p, rad) => { for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2], m = rad + Math.max(a.distanceTo(b), a.distanceTo(c)); if (a.distanceToSquared(p) > m * m) continue; tr.set(a, b, c).closestPointToPoint(p, cp); if (cp.distanceToSquared(p) < rad * rad) return false; } return true; };
  const L = V(0.35, 0.75, 0.55).normalize(), put = [], shine = (base, hi = 0xffffff) => (c, p, n) => { const d = n.dot(L); c.copy(base); if (d > 0.93) c.lerp(C(hi), 0.8); else c.multiplyScalar(d > 0.6 ? 1.35 : d > 0.1 ? 1 : d > -0.4 ? 0.62 : 0.4); };
  const pal = [0xb3122a, 0xc61212, 0xa8143c, 0xd99a2b, 0xc9b27a, 0x8fb0ae, 0xc2305a, 0xb3122a].map(C), strips = [];
  const cand = tips.map(t => ({ ...t, w: r() })).filter(t => t.y > 0.6 && t.y < 2.45 && Math.abs(t.a) < 2.5).sort((a, b) => a.w - b.w);
  for (const t of cand) {
    if (put.length >= 40) break; const kind = put.length % 6 === 5 ? 1 : put.length % 7 === 3 ? 2 : 0, R = kind ? 0.03 : lerp(0.032, 0.058, r()) * (t.y > 1.9 ? 0.75 : 1), drop = kind === 1 ? 0.075 : R + 0.03, p = t.p.clone(); p.x *= 0.99; p.z *= 0.99; p.y -= drop + 0.012; const rad = kind === 1 ? 0.054 : R + 0.003;
    if (put.some(q => q.p.distanceTo(p) < 0.2) || near.some(([q, d]) => q.distanceTo(p) < d + (kind === 1 ? 0.06 : R)) || !clear(p, rad)) continue; put.push({ p, R }); const col = pal[(r() * pal.length) | 0];
    k.at(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
    if (kind === 1) k.add(new THREE.LatheGeometry([[0, -0.062], [0.007, -0.04], [0.02, -0.012], [0.026, 0.006], [0.018, 0.024], [0.008, 0.04], [0, 0.052]].map(q => new THREE.Vector2(...q)), 8), shine(col), undefined, undefined, 1, 0.04);
    else { k.add(new THREE.IcosahedronGeometry(R, 2), kind === 2 ? (c, q, n) => { const h = (q.y - p.y) / R; shine(Math.abs(h) < 0.16 ? C(0xf3e3c0) : Math.abs(h) < 0.42 ? C(0xc23a56) : C(0xdfb653))(c, q, n); } : shine(col), undefined, undefined, 1, 0.04); k.add(new THREE.CylinderGeometry(R * 0.2, R * 0.24, R * 0.26, 6), 0xd9b25a, [0, R * 1.08, 0]); }
    k.add(new THREE.CylinderGeometry(0.0012, 0.0012, 0.034, 3), 0xcdbb8a, [0, (kind === 1 ? 0.052 : R * 1.2) + 0.012, 0]); k.at(new THREE.Matrix4());
  }
  const bk = new Kit(rng(3)); bk.add(new THREE.IcosahedronGeometry(PERCH.ball.r, 2), shine(C(0xc61212)), [0, -PERCH.ball.len, 0], undefined, 1, 0.04); bk.add(new THREE.CylinderGeometry(0.009, 0.0105, 0.012, 6), 0xd9b25a, [0, -PERCH.ball.len + PERCH.ball.r * 1.06, 0]); bk.add(new THREE.CylinderGeometry(0.0013, 0.0013, PERCH.ball.len - PERCH.ball.r * 1.1, 3), 0xe8dcb8, [0, -(PERCH.ball.len - PERCH.ball.r * 1.1) / 2, 0]); const toy = bk.mesh(toon({ vertexColors: true }, { size: 0.3, k: 0.12 })); stand.add(toy);
  const deco = k.mesh(toon({ vertexColors: true }, { size: 0.3, k: 0.12 })); G.add(deco);

  // огоньки
  const N = Math.min(lamps.length, lite ? 420 : 560), pos = new Float32Array(N * 3), sd = new Float32Array(N); for (let i = 0; i < N; i++) { const p = lamps[(i * 7919) % lamps.length]; p.toArray(pos, i * 3); sd[i] = r(); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lg.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
  const u = lights(dimU), pt = new THREE.Points(lg, u.mat); pt.frustumCulled = false; pt.renderOrder = 2; G.add(pt);
  return { G, needles, u: u.mat.uniforms, solid: [needles, deco, fm, starM], rings: rm, stand, toy };
}

export function lights(dimU, size = 1) {
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, uH: { value: 800 }, uDim: dimU, fade: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float sd; uniform float t,uH; varying float k; varying float ro; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); m.z+=.02; gl_Position=projectionMatrix*m; ro=sd*6.; k=.62+.38*sin(t*(.7+sd*1.3)+sd*40.); k*=.75+.5*fract(sd*17.); gl_PointSize=clamp(${(0.062 * size).toFixed(3)}*uH*projectionMatrix[1][1]*.5/max(.05,-m.z),3.,130.); }`,
    fragmentShader: `varying float k,ro; uniform float uDim,fade; void main(){ vec2 q=(gl_PointCoord-.5)*2.; float c=cos(ro),s=sin(ro); q=mat2(c,s,-s,c)*q; float r=length(q), d=abs(q.x)+abs(q.y); float core=1.-smoothstep(.11,.15,max(r,d*.78)), halo=pow(max(0.,1.-r),3.)*.55; vec3 col=vec3(1.,.93,.74)*core*1.2+vec3(1.,.60,.22)*halo; gl_FragColor=vec4(col*k*fade*(1.-uDim*.45),1.);
      #include <colorspace_fragment>
    }` });
  return { mat };
}
