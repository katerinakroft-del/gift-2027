// Подарки вокруг главной коробки: бумага, ленты, тубус, мешочек и круглая коробка. Стоят неподвижно, нажатия на них не считаются.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, TAU } from './util.js';
import { toon, facet } from './style.js';
import { V, Kit, canvasTex } from './build.js';
import { TREE } from './tree.js';
import { loop } from './gift.js';

// место серого кота под ёлкой: справа за главной коробкой, перед ним — низкий шар
export const SEAT = { at: V(0.405, 0.0006, -0.325), yaw: -1.31, ball: V(0.251, 0.357, -0.305) };
export const BOX = V(TREE.x + 0.12, 0, TREE.z + 1.0), TURN = 0.24;       // место и поворот главной коробки; остальные заданы относительно неё
const CELL = 0.42, RED = 0xc61212, GOLD = 0xd9a02e, CREAM = 0xf1e7cf, GREEN = 0x2c6446, BLUE = 0x5b97ad;

function papers(g, W, H) {                             // восемь видов бумаги, клетка — 42 см
  const S = W / 4, r = rng(17), P = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); };
  const grid = (st, fn) => { for (let y = 0, j = 0; y < S + st; y += st, j++) for (let x = j % 2 ? st / 2 : 0, i = 0; x < S + st; x += st, i++) { g.save(); g.translate(x, y); fn(i, j); g.restore(); } };
  const star = (R, c) => P(c, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? R * 0.42 : R; return [Math.cos(a) * q, Math.sin(a) * q]; })), rh = (a, b, c) => P(c, [[0, -b], [a, 0], [0, b], [-a, 0]]);
  const fir = (R, c) => { for (const [y, w] of [[-R, 0.45], [-R * 0.45, 0.65], [R * 0.1, 0.85]]) P(c, [[0, y], [R * w, y + R * 0.75], [-R * w, y + R * 0.75]]); }, flake = (R, c) => { g.strokeStyle = c; g.lineWidth = R * 0.17; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, R); g.moveTo(-R * 0.3, R * 0.85); g.lineTo(0, R * 0.5); g.lineTo(R * 0.3, R * 0.85); g.stroke(); } };
  const lines = (st, w, c, a) => { g.save(); g.translate(S / 2, S / 2); g.rotate(a); g.fillStyle = c; for (let x = -S; x < S; x += st) g.fillRect(x, -S, w, 2 * S); g.restore(); };
  const art = [
    ['#24573b', () => grid(50, (i, j) => { g.rotate((r() - 0.5) * 0.6); (i + j) % 2 ? rh(3.4, 5, '#c79a4a') : star(11, '#e3b04b'); })],
    ['#b5161a', () => grid(56, (i, j) => { g.rotate(r()); (i + j) % 2 ? rh(3.6, 4.6, '#f1e7cf') : flake(14, '#f1e7cf'); })],
    ['#7fb0bf', () => { lines(46, 15, '#f1e7cf', 0.7); lines(46, 3, '#c61212', 0.7); }],
    ['#d5a03a', () => grid(44, () => { rh(8, 12, '#b5161a'); rh(3.4, 5.2, '#f1e7cf'); })],
    ['#f1e7cf', () => { lines(54, 27, '#c61212', 0); }],
    ['#1f4d36', () => { g.globalAlpha = 0.8; lines(76, 26, '#a5161a', 0); lines(76, 26, '#a5161a', Math.PI / 2); g.globalAlpha = 1; lines(76, 3.4, '#e3c06a', 0); lines(76, 3.4, '#e3c06a', Math.PI / 2); }],
    ['#2f6078', () => grid(46, (i, j) => { g.rotate((r() - 0.5) * 0.7); (i * 3 + j) % 3 ? rh(3, 4.2, '#f1e7cf') : star(10, '#f1e7cf'); })],
    ['#bb8b57', () => grid(60, (i, j) => { (i + j) % 2 ? rh(3.6, 4.8, '#f1e7cf') : fir(13, '#24573b'); })],
  ];
  art.forEach(([bg, fn], i) => { g.save(); g.translate((i % 4) * S, ((i / 4) | 0) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, S, S); fn(); g.restore(); });
}

export function buildPresents(parent) {
  const G = new THREE.Group(); G.position.copy(BOX); G.rotation.y = TURN; parent.add(G);
  const r = rng(31), k = new Kit(r), wrap = [], tops = [], M = new THREE.Matrix4(), E = new THREE.Euler(), at = (x, y, z, ry) => M.makeRotationFromEuler(E.set(0, ry, 0)).setPosition(x, y, z).clone();
  const paper = (w, h, d, m, c, y = h / 2) => {          // короб в бумаге: рисунок в сантиметрах, не тянется
    const g = facet(new THREE.BoxGeometry(w, h, d)), n = g.attributes.normal, p = g.attributes.position, uv = g.attributes.uv, u0 = (c % 4) / 4, v0 = 1 - ((c / 4) | 0) / 2; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5, ay = Math.abs(n.getY(i)) > 0.5, s = (ax ? p.getZ(i) : p.getX(i)) / CELL + 0.5, t = (ay ? p.getZ(i) : p.getY(i)) / CELL + 0.5; uv.setXY(i, u0 + s / 4, v0 - t / 2); } g.translate(0, y, 0); g.applyMatrix4(m); wrap.push(g);
  };
  const bow = (m, y, s, c, turn = 0) => { for (const a of [0.45, Math.PI - 0.45, 0.45 + Math.PI, -0.45]) { k.at(m.clone().multiply(at(0, y, 0, a + turn))); k.add(loop(0.09), c, undefined, undefined, s, 0.05); } k.at(m); k.add(new THREE.IcosahedronGeometry(0.015 * s, 1), c, [0, y + 0.011 * s, 0], undefined, 1, 0.05); };
  // лента крест-накрест: b — ширина, one — только одна полоса
  const band = (m, w, h, d, b, c, one) => { const e = 0.0022, f = 0.0032; k.at(m); k.add(new THREE.BoxGeometry(w + 2 * e, e, b), c, [0, h + e / 2, 0], undefined, 1, 0.04); for (const s of [1, -1]) k.add(new THREE.BoxGeometry(e, h, b), c, [s * (w + e) / 2, h / 2, 0], undefined, 1, 0.04); if (one) return; k.add(new THREE.BoxGeometry(b, f, d + 2 * f), c, [0, h + f / 2, 0], undefined, 1, 0.04); for (const s of [1, -1]) k.add(new THREE.BoxGeometry(b, h, f), c, [0, h / 2, s * (d + f) / 2], undefined, 1, 0.04); };
  function box({ s: [w, h, d], p: [x, z], y = 0.0006, ry = 0, c, rib, b = 0.026, bs = 1, lid = null, one = false }) {
    const m = at(x, y, z, ry); if (lid == null) paper(w, h, d, m, c); else { const lh = Math.min(0.05, h * 0.32); paper(w, h - lh, d, m, c); paper(w + 0.012, lh, d + 0.012, m, lid, h - lh / 2); w += 0.012; d += 0.012; } band(m, w, h, d, b, rib, one); if (bs) bow(m, h + 0.004, bs, rib, one ? 0.3 : 0); tops.push({ x, z, ry, w: w / 2, d: d / 2, y: y + h });
  }
  // слева у ствола — большая зелёная, на ней голубая
  box({ s: [0.32, 0.25, 0.26], p: [-0.43, -0.44], ry: 0.32, c: 0, rib: GOLD, b: 0.032, bs: 0 }); box({ s: [0.19, 0.105, 0.15], p: [-0.44, -0.45], y: 0.2545, ry: -0.3, c: 2, rib: RED, b: 0.02, bs: 0.72 });
  // за главной коробкой — высокая; справа — плоская в полоску и золотая на ней
  box({ s: [0.15, 0.33, 0.15], p: [-0.155, -0.645], ry: 0.5, c: 1, rib: CREAM, b: 0.022, bs: 0.85 }); box({ s: [0.36, 0.07, 0.25], p: [0.8, -0.65], ry: -0.14, c: 4, rib: GREEN, b: 0.026, bs: 0 }); box({ s: [0.2, 0.14, 0.17], p: [0.775, -0.665], y: 0.0745, ry: 0.36, c: 3, rib: RED, b: 0.022, bs: 0.85, lid: 3 });
  box({ s: [0.24, 0.26, 0.2], p: [0.46, -0.77], ry: -0.3, c: 5, rib: GOLD, b: 0.028, bs: 1 }); box({ s: [0.2, 0.17, 0.22], p: [-0.79, -0.6], ry: 0.7, c: 6, rib: GOLD, b: 0.026, bs: 0.9, lid: 4 });
  // впереди по сторонам, пониже
  box({ s: [0.15, 0.09, 0.12], p: [0.66, 0.53], ry: -0.5, c: 6, rib: CREAM, b: 0.018, bs: 0.68 }); box({ s: [0.18, 0.075, 0.14], p: [-1.03, -0.36], ry: 0.95, c: 7, rib: RED, b: 0.02, bs: 0.72 });
  // круглая коробка
  { const x = 0.735, z = -0.355, R = 0.115, h = 0.15, m = at(x, 0.0006, z, 0.2), cyl = (a, b2, q, c, y) => k.add(new THREE.CylinderGeometry(a, b2, q, 14), c, [0, y, 0], undefined, 1, 0.05); k.at(m); cyl(R, R, h - 0.045, 0x6fa5b8, (h - 0.045) / 2); cyl(R + 0.006, R + 0.006, 0.045, 0xeadfc4, h - 0.0225); for (const s of [1, -1]) k.add(new THREE.BoxGeometry(0.0024, h - 0.045, 0.024), RED, [s * (R + 0.0006), (h - 0.045) / 2, 0]); for (const s of [1, -1]) k.add(new THREE.BoxGeometry(0.0024, 0.045, 0.024), RED, [s * (R + 0.0066), h - 0.0225, 0]); k.add(new THREE.BoxGeometry(2 * R + 0.0156, 0.0024, 0.024), RED, [0, h + 0.0012, 0]); bow(m, h + 0.003, 0.85, RED); tops.push({ x, z, ry: 0, R: R + 0.006, y: h }); }
  // тубус лежит на полу
  { const x = -0.52, z = 0.185, R = 0.042, L = 0.36, m = at(x, R + 0.0046, z, 0.42); k.at(m.clone().multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); const q = V(), inv = new THREE.Matrix4().copy(k.m).invert(), pal = [RED, CREAM].map(c => new THREE.Color(c)); k.add(new THREE.CylinderGeometry(R, R, L, 10, 9), (c, p) => { q.copy(p).applyMatrix4(inv); c.copy(pal[Math.abs(Math.floor(q.y / L * 9 + 4.5)) % 2]); }, undefined, undefined, 1, 0.03); for (const s of [1, -1]) k.add(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.026, 10), 0x24573b, [0, s * (L / 2 - 0.004), 0], undefined, 1, 0.05); tops.push({ x, z, ry: 0.42, w: L / 2, d: R * 0.7, y: 2 * R }); }
  // мешочек с завязкой
  { const x = -0.75, z = -0.23, m = at(x, 0.0006, z, 0.3); k.at(m); k.add(new THREE.LatheGeometry([[0, 0], [0.066, 0.002], [0.088, 0.035], [0.09, 0.075], [0.07, 0.115], [0.038, 0.142], [0.024, 0.153], [0.034, 0.17], [0.056, 0.196], [0.045, 0.199], [0.016, 0.165], [0, 0.16]].map(a => new THREE.Vector2(...a)), 10), [0xb5161a, 0xa91519, 0xc01a1e], undefined, undefined, 1, 0.05); k.add(new THREE.TorusGeometry(0.026, 0.006, 4, 10), 0xe3b04b, [0, 0.153, 0], [Math.PI / 2, 0, 0]); for (const s of [1, -1]) { k.add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.075, 4), 0xe3b04b, [s * 0.017, 0.123, 0.072], [0.62, 0, s * 0.25]); k.add(new THREE.IcosahedronGeometry(0.011, 0), 0xe3b04b, [s * 0.027, 0.09, 0.096]); } tops.push({ x, z, ry: 0, R: 0.06, y: 0.15 }); }
  const paperM = new THREE.Mesh(mergeGeometries(wrap), toon({ map: canvasTex(1536, 768, papers) }, { size: 0.25, k: 0.1 })), rib = k.mesh(toon({ vertexColors: true, side: THREE.DoubleSide }, { size: 0.12, k: 0.14 })); paperM.castShadow = paperM.receiveShadow = true; G.add(paperM, rib);
  // высота, на которой ляжет конфетти в точке пола (координаты главной коробки)
  const q = V(), Y = V(0, 1, 0), ground = (x, z) => { let y = 0; for (const t of tops) { q.set(x - t.x, 0, z - t.z).applyAxisAngle(Y, -t.ry); if (t.R ? Math.hypot(q.x, q.z) < t.R : Math.abs(q.x) < t.w && Math.abs(q.z) < t.d) y = Math.max(y, t.y); } return y; };
  return { G, solid: [paperM, rib], ground, tops };
}
