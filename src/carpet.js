// Ковры: орнамент рисуется многоугольниками, без картинок.
import { TAU, rng, lerp } from './util.js';

const poly = (g, pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fill(); };
const ring = (n, r, rot = 0, r2 = r) => Array.from({ length: n }, (_, i) => { const a = rot + i / n * TAU, q = i % 2 ? r2 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const on = (g, x, y, a, s, fn) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); fn(); g.restore(); };

function flower(g, x, y, r, n, c, a = 0) {          // c: контур, лепесток, середина, сердцевина
  on(g, x, y, a, r, () => {
    for (let i = 0; i < n; i++) on(g, 0, 0, i / n * TAU, 1, () => { poly(g, [[0.12, 0], [0.55, -0.34], [0.93, -0.2], [1.06, 0], [0.93, 0.2], [0.55, 0.34]], c[0]); poly(g, [[0.2, 0], [0.56, -0.23], [0.86, -0.12], [0.94, 0], [0.86, 0.12], [0.56, 0.23]], c[1]); poly(g, [[0.3, 0], [0.55, -0.09], [0.78, 0], [0.55, 0.09]], c[2]); });
    poly(g, ring(8, 0.36), c[0]); poly(g, ring(8, 0.28), c[3]); poly(g, ring(6, 0.13), c[1]);
  });
}
const leaf = (g, x, y, a, l, c, c2) => on(g, x, y, a, l, () => { poly(g, [[0, 0], [0.35, -0.24], [0.78, -0.15], [1, 0], [0.7, 0.13], [0.3, 0.16]], c); if (c2) poly(g, [[0.12, 0], [0.4, -0.1], [0.8, -0.02], [0.4, 0.05]], c2); });
function vine(g, x, y, a, len, curl, w, c, c2, fl) {  // завиток со стеблем, листьями и бутоном
  const N = 16; let px = x, py = y, t = a; g.strokeStyle = c; g.lineWidth = w * 1.35; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(px, py); const P = [];
  for (let i = 0; i < N; i++) { const k = i / N; t += curl * (0.35 + 1.5 * k * k) / N * 2.2; px += Math.cos(t) * len / N * (1 - 0.55 * k); py += Math.sin(t) * len / N * (1 - 0.55 * k); g.lineTo(px, py); P.push([px, py, t]); } g.stroke();
  for (let i = 1; i < N - 1; i += 3) { const s = i % 2 ? 1 : -1, p = P[i], l = len * (0.27 - 0.01 * i); leaf(g, p[0], p[1], p[2] + s * 0.8, l, c, c2); leaf(g, p[0], p[1], p[2] - s * 1.0, l * 0.75, c, c2); }
  if (fl) flower(g, px, py, len * 0.17, 6, fl, t);
}
const four = (g, W, H, fn) => { for (const sx of [1, -1]) for (const sy of [1, -1]) { g.save(); g.translate(W / 2, H / 2); g.scale(sx, sy); fn(); g.restore(); } };
const lobes = (n, R, k, m = 6) => { const p = []; for (let i = 0; i < n * m; i++) { const a = i / (n * m) * TAU, u = (i % m) / m; p.push([Math.cos(a) * R * (1 + k * Math.sin(u * Math.PI) - k * 0.5), Math.sin(a) * R * (1 + k * Math.sin(u * Math.PI) - k * 0.5)]); } return p; };
// полоса по периметру: fn(номер, длина шага) рисует мотив, ось x — вдоль стороны, y — наружу
function band(g, W, H, d, step, fn) {
  const run = (L, place) => { const n = Math.max(2, Math.round(L / step)); for (let i = 0; i < n; i++) place((i + 0.5) / n * L - L / 2, i, L / n); };
  for (const s of [1, -1]) { run(W - 2 * d, (x, i, q) => on(g, W / 2 + x, H / 2 + s * (H / 2 - d), s > 0 ? 0 : Math.PI, 1, () => fn(i, q))); run(H - 2 * d, (y, i, q) => on(g, W / 2 + s * (W / 2 - d), H / 2 + y, -s * Math.PI / 2, 1, () => fn(i, q))); }
}
const frame = (g, W, H, d, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(d, d, W - 2 * d, H - 2 * d); };

export function wallCarpet(g, W, H) {
  const K = H / 1000, dk = '#2a0a0d', wine = '#650f15', red = '#87161a', gold = '#b07f30', cream = '#dfc486', br = '#6a4517', ol = '#8a6a2a';
  const F1 = [dk, gold, cream, red], F2 = [br, red, gold, cream], F3 = [dk, cream, gold, red], F4 = [br, '#b4252a', cream, gold];
  g.fillStyle = red; g.fillRect(0, 0, W, H); g.fillStyle = dk; g.fillRect(14 * K, 14 * K, W - 28 * K, H - 28 * K);
  g.fillStyle = gold; g.fillRect(20 * K, 20 * K, W - 40 * K, H - 40 * K); g.fillStyle = wine; g.fillRect(26 * K, 26 * K, W - 52 * K, H - 52 * K);
  band(g, W, H, 48 * K, 46 * K, i => { if (i % 2) flower(g, 0, 0, 15 * K, 6, F1); else { leaf(g, -18 * K, 0, 0.5, 20 * K, ol); leaf(g, 18 * K, 0, Math.PI - 0.5, 20 * K, gold); } });
  frame(g, W, H, 72 * K, 5 * K, gold); frame(g, W, H, 80 * K, 5 * K, dk);
  g.fillStyle = dk; g.fillRect(84 * K, 84 * K, W - 168 * K, H - 168 * K);
  band(g, W, H, 134 * K, 132 * K, (i, q) => { for (const e of [1, -1]) { g.save(); g.scale(e, 1); vine(g, 24 * K, 18 * K, 0.5, 86 * K, -2.3, 4.4 * K, ol, gold); vine(g, 24 * K, -18 * K, -0.5, 86 * K, 2.3, 4.4 * K, ol, gold); g.restore(); } flower(g, 0, 0, 33 * K, 8, i % 2 ? F1 : [dk, '#a81f24', gold, cream]); leaf(g, q / 2, 26 * K, -1.57, 46 * K, red, gold); flower(g, q / 2, -14 * K, 13 * K, 5, F3); });
  for (const sx of [0, 1]) for (const sy of [0, 1]) flower(g, sx ? W - 134 * K : 134 * K, sy ? H - 134 * K : 134 * K, 42 * K, 8, F3, 0.39);
  frame(g, W, H, 186 * K, 6 * K, gold); frame(g, W, H, 198 * K, 14 * K, wine); frame(g, W, H, 210 * K, 5 * K, cream);
  g.save(); g.beginPath(); g.rect(213 * K, 213 * K, W - 426 * K, H - 426 * K); g.clip(); g.fillStyle = wine; g.fillRect(0, 0, W, H);
  const hw = W / 2 - 213 * K, hh = H / 2 - 213 * K;
  const rn = rng(11); for (let y = 0; y < 9; y++) for (let x = 0; x < 15; x++) { const X = W / 2 - hw + (x + 0.5 + (y % 2) * 0.5) * hw * 2 / 15, Y = H / 2 - hh + (y + 0.5) * hh * 2 / 9, a = Math.atan2(Y - H / 2, X - W / 2); vine(g, X, Y, a + 0.7, 58 * K, (x + y) % 2 ? 1.9 : -1.9, 3.4 * K, ol, gold); flower(g, X, Y, (rn() < 0.4 ? 15 : 10) * K, 6, (x + y) % 3 ? F1 : F3, a); }
  four(g, W, H, () => {                               // поле и углы
    poly(g, [[hw, hh], [hw, hh * 0.18], [hw * 0.9, hh * 0.3], [hw * 0.86, hh * 0.52], [hw * 0.72, hh * 0.62], [hw * 0.62, hh * 0.86], [hw * 0.5, hh]], dk);
    vine(g, hw * 0.98, hh * 0.98, -2.5, 190 * K, 1.5, 7 * K, gold, cream, F3); vine(g, hw * 0.98, hh * 0.6, -2.2, 130 * K, -1.4, 6 * K, gold, cream, F1); vine(g, hw * 0.72, hh * 0.98, -2.3, 120 * K, 1.5, 6 * K, gold, cream, F1); flower(g, hw * 0.93, hh * 0.9, 40 * K, 8, F3);
    vine(g, hw * 0.5, hh * 0.9, -0.5, 120 * K, -1.9, 5 * K, ol, gold, F1); vine(g, hw * 0.86, hh * 0.1, 1.2, 100 * K, 1.8, 5 * K, ol, gold, F1); vine(g, hw * 0.2, hh * 0.93, 0.1, 110 * K, -1.4, 5 * K, ol, gold, F1); flower(g, hw * 0.66, hh * 0.42, 26 * K, 7, F1); flower(g, hw * 0.4, hh * 0.76, 22 * K, 7, F1);
  });
  g.translate(W / 2, H / 2); const R = hh * 0.93, sc = 1.18; g.scale(sc, 1);       // медальон
  const L = (n, r, k, f) => poly(g, lobes(n, r, k), f); L(8, R * 1.05, 0.22, dk); L(8, R * 1.02, 0.22, gold); L(8, R * 0.985, 0.22, br); L(8, R * 0.96, 0.22, cream);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, ca = Math.cos(a), sa = Math.sin(a); on(g, 0, 0, a, 1, () => { vine(g, R * 0.62, 0, 0.9, 92 * K, -2.0, 5 * K, br, gold, F4); vine(g, R * 0.62, 0, -0.9, 92 * K, 2.0, 5 * K, br, gold, F4); leaf(g, R * 0.86, 0, 0, 34 * K, red, gold); }); flower(g, ca * R * 0.74, sa * R * 0.74, 34 * K, 8, F2, a); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; on(g, 0, 0, a, 1, () => { flower(g, R * 0.83, 0, 17 * K, 6, F4); leaf(g, R * 0.6, 0, 0.45, 42 * K, ol, br); leaf(g, R * 0.6, 0, -0.45, 42 * K, ol, br); }); }
  L(8, R * 0.56, 0.26, br); L(8, R * 0.54, 0.26, gold); L(8, R * 0.515, 0.26, wine);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; flower(g, Math.cos(a) * R * 0.43, Math.sin(a) * R * 0.43, (i % 2 ? 13 : 19) * K, 6, i % 2 ? F3 : F1, a); }
  L(12, R * 0.34, 0.2, dk); L(12, R * 0.325, 0.2, cream); L(12, R * 0.29, 0.2, red); flower(g, 0, 0, R * 0.25, 12, [dk, gold, wine, cream]); flower(g, 0, 0, R * 0.12, 8, F3, 0.2); g.restore();
}

export function floorCarpet(g, W, H) {
  const K = H / 1000, dk = '#4a0a10', red = '#a3141c', hot = '#bb1c22', gold = '#c08a35', cream = '#e9d3a0', br = '#7c4a1c';
  const F1 = [gold, cream, gold, red], F2 = [dk, gold, cream, hot], F3 = [br, cream, hot, gold];
  g.fillStyle = gold; g.fillRect(0, 0, W, H); g.fillStyle = red; g.fillRect(12 * K, 12 * K, W - 24 * K, H - 24 * K); frame(g, W, H, 34 * K, 5 * K, cream);
  g.fillStyle = cream; g.fillRect(46 * K, 46 * K, W - 92 * K, H - 92 * K); band(g, W, H, 70 * K, 40 * K, i => { poly(g, ring(4, 15 * K), i % 2 ? hot : br); poly(g, ring(4, 7 * K), i % 2 ? gold : cream); });
  frame(g, W, H, 94 * K, 5 * K, br); g.fillStyle = red; g.fillRect(97 * K, 97 * K, W - 194 * K, H - 194 * K);
  band(g, W, H, 158 * K, 190 * K, (i, q) => { vine(g, 0, 40 * K, -2.5, 70 * K, 1.2, 5 * K, br, gold); vine(g, 0, 40 * K, -0.64, 70 * K, -1.2, 5 * K, br, gold); vine(g, -20 * K, 0, 2.6, 96 * K, 1.8, 7 * K, gold, cream); vine(g, 20 * K, 0, 0.55, 96 * K, -1.8, 7 * K, gold, cream); flower(g, 0, 0, 44 * K, 8, F1); flower(g, q / 2, -8 * K, 20 * K, 6, F3); });
  for (const sx of [0, 1]) for (const sy of [0, 1]) flower(g, sx ? W - 158 * K : 158 * K, sy ? H - 158 * K : 158 * K, 50 * K, 8, F3, 0.39);
  frame(g, W, H, 218 * K, 5 * K, cream); frame(g, W, H, 230 * K, 10 * K, br); frame(g, W, H, 241 * K, 4 * K, gold);
  const hw = W / 2 - 243 * K, hh = H / 2 - 243 * K; g.fillStyle = hot; g.fillRect(243 * K, 243 * K, hw * 2, hh * 2);
  g.save(); g.beginPath(); g.rect(243 * K, 243 * K, hw * 2, hh * 2); g.clip();
  const med = (x, y, R) => { on(g, x, y, 0, 1, () => { poly(g, lobes(8, R * 1.04, 0.24), br); poly(g, lobes(8, R, 0.24), cream); poly(g, lobes(8, R * 0.8, 0.2), gold); poly(g, lobes(8, R * 0.75, 0.2), red); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; flower(g, Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * 0.15, 6, F1, a); leaf(g, Math.cos(a) * R * 1.04, Math.sin(a) * R * 1.04, a, R * 0.3, gold, cream); } flower(g, 0, 0, R * 0.34, 10, F1); }); };
  med(W / 2, H / 2, hh * 0.72); four(g, W, H, () => { vine(g, hw * 0.98, hh * 0.98, -2.62, 170 * K, 1.6, 8 * K, gold, cream, F1); vine(g, hw * 0.98, hh * 0.98, -2.0, 170 * K, -1.6, 8 * K, gold, cream, F1); vine(g, hw * 0.52, hh * 0.3, 0.6, 150 * K, -1.7, 7 * K, gold, cream, F1); flower(g, hw * 0.88, hh * 0.84, 36 * K, 8, F2); });
  for (const s of [-1, 1]) med(W / 2 + s * hw * 0.8, H / 2, hh * 0.3); g.restore();
}
