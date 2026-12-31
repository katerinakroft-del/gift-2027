export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const TAU = Math.PI * 2;

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function pnoise(x, y, px) {              // периодический по x
  const ix = Math.floor(x), iy = Math.floor(y), w = i => ((i % px) + px) % px;
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(w(ix), iy), hash(w(ix + 1), iy), fx), lerp(hash(w(ix), iy + 1), hash(w(ix + 1), iy + 1), fx), fy);
}
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), fx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
}

// Кривая по ключам [время, число | массив]: гладкая, без выбросов за значения ключей.
export function track(keys) {
  const n = keys.length;
  const T = keys.map(k => k[0]);
  const V = keys.map(k => (Array.isArray(k[1]) ? k[1] : [k[1]]));
  const m = V[0].length;
  const D = V.map((v, i) => v.map((_, c) => {
    if (i === 0 || i === n - 1) return 0;
    const a = (V[i][c] - V[i - 1][c]) / (T[i] - T[i - 1]);
    const b = (V[i + 1][c] - V[i][c]) / (T[i + 1] - T[i]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }));
  const out = new Array(m);
  return t => {
    let i = 0;
    if (t <= T[0]) { for (let c = 0; c < m; c++) out[c] = V[0][c]; }
    else if (t >= T[n - 1]) { for (let c = 0; c < m; c++) out[c] = V[n - 1][c]; }
    else {
      while (t > T[i + 1]) i++;
      const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
      const a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c1 = -2 * u3 + 3 * u2, d = u3 - u2;
      for (let c = 0; c < m; c++) out[c] = a * V[i][c] + b * h * D[i][c] + c1 * V[i + 1][c] + d * h * D[i + 1][c];
    }
    return m === 1 ? out[0] : out;
  };
}
