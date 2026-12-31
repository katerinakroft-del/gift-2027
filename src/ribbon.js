// Лента как ткань: цепочка узлов постоянной длины с тяжестью, сопротивлением воздуха, упругостью и трением.
// Координаты полосы: x — наружу от коробки, y — вверх, z — вбок. Узел 0 прижат к полу под краем коробки.
const H = 1 / 720, RAD = 0.0034, G = 9.81;             // постоянный шаг расчёта, половина зазора ленты до поверхностей

export class Ribbon {
  // edge — край крышки, side — высота, top — путь по крышке до узла банта, tail — конец банта, o — характер полосы
  constructor(edge, side, top, tail, o) {
    Object.assign(this, { edge, side, top, tail, o }); this.len = side + top + tail; const n = this.n = Math.round(this.len / 0.0062); this.seg = this.len / n;
    for (const k of ['x', 'y', 'z', 'px', 'py', 'pz', 'vx', 'vy', 'vz']) this[k] = new Float64Array(n + 1);
    // память волны: два синуса разной длины, к концу полосы сильнее
    this.wv = Float64Array.from({ length: n + 1 }, (_, i) => { const v = i * this.seg; return (0.62 * Math.sin(v * o.wave + o.ph) + 0.5 * Math.sin(v * o.wave * 0.57 + o.ph * 2.3)) * (0.45 + 0.75 * v / this.len) * this.seg; }); this.reset();
  }
  reset() {                                             // завязана: по стенке вверх, по крышке к середине, конец банта обратно поверх
    const { side: S, top: T, edge: E, seg } = this; for (let i = 0; i <= this.n; i++) { const s = i * seg; if (s < S) { this.x[i] = E + RAD; this.y[i] = Math.max(0.0025, s); } else if (!this.tail || s < S + T) { this.x[i] = E + RAD - (s - S); this.y[i] = S; } else { this.x[i] = E + RAD - T + (s - S - T) * 0.985; this.y[i] = S + 0.0045 + 0.012 * Math.sin(Math.min(1, (s - S - T) / this.tail) * Math.PI) ; } this.z[i] = 0; this.vx[i] = this.vy[i] = this.vz[i] = 0; }
    this.t = 0; this.acc = 0; this.done = this.moved = false; this.calm = this.rest = 0;
  }
  // t — секунды; считает столько постоянных шагов, сколько прошло времени, при любой частоте кадров
  advance(dt) { if (this.done) return; this.acc += dt; while (this.acc >= H) { this.acc -= H; this.step(); } }
  step() {
    const { n, seg, x, y, z, px, py, pz, vx, vy, vz, o, edge: E, side: S } = this; this.t += H; const t = this.t - o.delay; if (t < 0) return; this.moved = true;
    const loose = Math.min(1, t / 0.32), soft = loose * loose * (3 - 2 * loose), pull = t < o.time ? Math.sin(t / o.time * Math.PI) ** 2 : 0, curl = soft * o.curl, dt = Math.exp(-0.9 * H), dz = Math.exp(-3 * H), far = pull * o.pull * H;
    for (let i = 1; i <= n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1), tx = x[b] - x[a], ty = y[b] - y[a], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, s = i * seg, vn = vx[i] * nx + vy[i] * ny, vt = vx[i] * tx / tl + vy[i] * ty / tl, dn = 1 / (1 + (o.air + 4.5 * Math.abs(vn)) * H);
      // ослабшая полоса отходит от стенки, наибольшая сила — у ребра крышки
      const w = far ? Math.exp(-(((s - S * 0.94) / (S * 0.62)) ** 2)) : 0; vx[i] = nx * vn * dn + tx / tl * vt * dt + far * w; vy[i] = ny * vn * dn + ty / tl * vt * dt - G * soft * H; vz[i] = vz[i] * dz + o.side * soft * Math.sin(s * 9 + t * 5 + o.ph) * (s / this.len) * H;
    }
    for (let i = 1; i < n; i++) { const k = 0.035; vx[i] += k * ((vx[i - 1] + vx[i + 1]) / 2 - vx[i]); vy[i] += k * ((vy[i - 1] + vy[i + 1]) / 2 - vy[i]); vz[i] += k * ((vz[i - 1] + vz[i + 1]) / 2 - vz[i]); }
    // улеглась — движение гаснет, дальше лента лежит неподвижно
    let hi = 0; for (let i = 1; i <= n; i++) hi = Math.max(hi, y[i]); this.calm = hi < 0.034 ? Math.min(1, (this.calm || 0) + H * 3) : 0; const q = Math.exp(-this.calm * 26 * H); for (let i = 1; i <= n; i++) { vx[i] *= q; vy[i] *= q; vz[i] *= q; }
    for (let i = 0; i <= n; i++) { px[i] = x[i]; py[i] = y[i]; pz[i] = z[i]; if (i) { x[i] += vx[i] * H; y[i] += vy[i] * H; z[i] += vz[i] * H; } }
    for (let it = 0; it < 8; it++) {
      // упругость: узел тянется к середине между соседями со смещением по памяти волны
      if (it < 4) for (let m = 4; m; m >>= 1) { const kb = (m === 4 ? o.stiff : m === 2 ? 0.12 : 0.3) * soft, cm = curl * m / 4; for (let i = m; i <= n - m; i++) {
        const p = i - m, q = i + m, c = this.wv[i] * cm, tx = x[q] - x[p], ty = y[q] - y[p], dx = (x[i] - (x[p] + x[q]) / 2 + ty * c) * kb, dy = (y[i] - (y[p] + y[q]) / 2 - tx * c) * kb, dz = (z[i] - (z[p] + z[q]) / 2) * kb; x[i] -= dx; y[i] -= dy; z[i] -= dz; if (p) { x[p] += dx / 2; y[p] += dy / 2; z[p] += dz / 2; } x[q] += dx / 2; y[q] += dy / 2; z[q] += dz / 2; } }
      // длина звеньев постоянна; проход то от коробки, то от конца
      for (let k = 0; k < n; k++) { const i = it % 2 ? n - 1 - k : k, j = i + 1, dx = x[j] - x[i], dy = y[j] - y[i], dz = z[j] - z[i], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, e = (d - seg) / d, a = i ? 0.5 : 0, b = 1 - a; x[i] += dx * e * a; y[i] += dy * e * a; z[i] += dz * e * a; x[j] -= dx * e * b; y[j] -= dy * e * b; z[j] -= dz * e * b; }
      this.touch(it === 7);
    }
    // витки не проходят друг сквозь друга: кто был выше, остаётся выше
    for (let i = 1; i < n - 6; i++) for (let j = i + 7; j <= n; j++) { const gx = x[i] - x[j]; if (gx > seg * 0.75 || gx < -seg * 0.75) { j += Math.max(0, Math.floor(Math.abs(gx) / seg - 1.8)); continue; } const d = y[j] - y[i], up = py[j] >= py[i] ? 1 : -1, m = 0.0042 - d * up; if (m > 0 && m < 0.02) { const k = y[i] < 0.004 && up > 0 ? 0 : y[j] < 0.004 && up < 0 ? 1 : 0.5; y[i] -= up * m * k; y[j] += up * m * (1 - k); } }
    let e = 0; for (let i = 1; i <= n; i++) { vx[i] = (x[i] - px[i]) / H; vy[i] = (y[i] - py[i]) / H; vz[i] = (z[i] - pz[i]) / H; e = Math.max(e, vx[i] ** 2 + vy[i] ** 2); }
    if (this.calm >= 1 && (e < 0.0016 || (this.rest = (this.rest || 0) + H) > 0.5)) this.done = true;
  }
  // коробка с крышкой, пол и собственные витки
  touch(last) {
    const { n, x, y, z, px, pz, edge: E, side: S } = this; for (let i = 1; i <= n; i++) {
      const T = S - RAD, ex = x[i] - E, ey = y[i] - T; let on = 0; if (ex < RAD && ey < RAD) { if (ex > 0 && ey > 0) { const d = Math.hypot(ex, ey); if (d < RAD) { x[i] = E + ex / d * RAD; y[i] = T + ey / d * RAD; on = 1; } } else if (ey > ex) { y[i] = T + RAD; on = 1; } else { x[i] = E + RAD; on = 0.4; } }
      if (y[i] < 0.0025) { y[i] = 0.0025; on = 5; }
      if (on && last) { const f = 1 / (1 + this.o.rub * on * H); x[i] = px[i] + (x[i] - px[i]) * f; z[i] = pz[i] + (z[i] - pz[i]) * f; }
    }
  }
  stretch() { let m = 0, L = 0; for (let i = 0; i < this.n; i++) { const d = Math.hypot(this.x[i + 1] - this.x[i], this.y[i + 1] - this.y[i], this.z[i + 1] - this.z[i]); L += d; m = Math.max(m, Math.abs(d / this.seg - 1)); } return [L / this.len - 1, m]; }
}
