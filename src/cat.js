// Три кота на одной модели: рыжий толкает неваляшку, чёрно-белый спит клубком, серый залез на ёлку и бьёт лапой по шару.
import * as THREE from 'three';
import { lerp, clamp, ss, TAU } from './util.js';
import { toon } from './style.js';
import { V, C, Kit, bare } from './build.js';

const RB = 0.115, PAW = 0.0185, L1 = 0.092, L2 = 0.102, HIT_Y = 0.118, up = V(0, 1, 0);      // радиус низа неваляшки, лапа, два звена лапы, высота касания
const COAT = {
  red: { fur: [0xdd7a32, 0xd6722c, 0xe3843c], dark: C(0xa9481a), light: [0xf6e2c0, 0xf0d8b2], eye: 0xc8d24a, ear: 0xeba79a, tip: 0xf6e2c0 },
  tux: { fur: [0x37353b, 0x3e3c43, 0x313036], dark: C(0x29282d), light: [0xf4f1ea, 0xebe7df], eye: 0xd9c04a, ear: 0xd99a92, tip: 0xf4f1ea },
  gray: { fur: [0x8792a0, 0x7f8a98, 0x909ba8], dark: C(0x4d5763), light: [0xf5f3ee, 0xebe8e1], eye: 0xe0b43a, ear: 0xe8a9a2, tip: 0x5d6874 },
};
const hash = p => Math.abs(p.x * 991 + p.y * 773 + p.z * 577) * 10 | 0;

// общие части: кисть-набор с раскраской, голова, рабочая лапа, хвост
class Base {
  constructor(parent, rnd, coat) {
    this.g = new THREE.Group(); parent.add(this.g); this.r = rnd; this.c = COAT[coat]; this.k = new Kit(rnd); this.mat = toon({ vertexColors: true }, { size: 0.16, k: 0.12, rim: coat === 'tux' ? 0.3 : 0.1 }); this.clock = rnd() * 9; this.blink = 2; this.twitch = 2 + rnd() * 2; this.yaw = this.pitch = 0;
  }
  mesh(p) { const m = this.k.mesh(this.mat); p.add(m); return m; }
  stripes(f, w = 0.5) { const { fur, dark } = this.c; return (c, p) => { c.set(fur[hash(p) % 3]); if (Math.sin(f(p)) > w) c.copy(dark); }; }
  blob(col, p, s, rot = [0, 0, 0], d = 2) { const g = bare(new THREE.IcosahedronGeometry(1, d)); g.scale(...s); this.k.add(g, col, p, rot, 1, 0.05); }
  limb(a, b, ra, rb, col) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(rb, ra, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); this.k.add(g, col, a.clone().add(b).multiplyScalar(0.5).toArray(), undefined, 1, 0.05); }
  head(x, y, z, asleep) {
    const h = this.hd = new THREE.Group(), { fur, dark, light, eye, ear } = this.c; h.position.set(x, y, z); h.rotation.order = 'YXZ'; this.g.add(h);
    this.blob((c, p) => { c.set(fur[(Math.abs(p.x * 700 + p.y * 900) * 10 | 0) % 3]); if (p.y > 0.022 && Math.sin(Math.abs(p.x) * 250 + 1.4) > 0.35) c.copy(dark); if (Math.abs(p.x) > 0.035 && Math.sin(p.y * 260) > 0.4) c.copy(dark); if (asleep && p.z > 0.02 && Math.abs(p.x) < 0.013 + Math.max(0, 0.01 - p.y) * 1.2) c.set(light[0]); }, [0, 0.018, 0.008], [0.056, 0.047, 0.049]); for (const s of [1, -1]) this.blob(light, [s * 0.0135, 0.004, 0.047], [0.0185, 0.0145, 0.015], undefined, 1); this.blob(light, [0, -0.009, 0.041], [0.014, 0.01, 0.013], undefined, 1); this.blob(0xc9606a, [0, 0.0135, 0.0605], [0.0062, 0.0045, 0.004], undefined, 0);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) this.limb(V(s * 0.026, 0.005 - i * 0.004, 0.054), V(s * 0.074, 0.013 - i * 0.012, 0.047), 0.0007, 0.0004, 0xfff4df);
    if (asleep) for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const q = j => V(s * (0.0125 + j * 0.0058), 0.0255 - 0.0052 * Math.sin(j / 4 * Math.PI), 0.0565 - 0.0034 * j - 0.0004 * j * j); this.limb(q(i), q(i + 1), 0.0014, 0.0014, light[0]); } this.mesh(h);
    this.eyes = asleep ? [] : [1, -1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.0235, 0.0265, 0.0495); o.rotation.set(-0.12, s * 0.36, 0); h.add(o); this.blob(0x2a1a12, [0, 0, -0.0012], [0.0135, 0.0125, 0.005], undefined, 1); this.blob(eye, [0, 0, 0.0008], [0.0115, 0.0106, 0.0052], undefined, 1); this.blob(0x17120e, [0, 0, 0.0036], [0.0045, 0.009, 0.0032], undefined, 1); this.blob(0xffffff, [0.0036, 0.0048, 0.0064], [0.0022, 0.0022, 0.0014], undefined, 0); this.mesh(o); return o; });
    this.ears = [1, -1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.033, 0.051, 0.002); h.add(o); const e = new THREE.ConeGeometry(0.0225, 0.044, 4); e.scale(1, 1, 0.55); e.translate(0, 0.017, 0); this.k.add(e, fur, undefined, undefined, 1, 0.06); const n = new THREE.ConeGeometry(0.0145, 0.031, 4); n.scale(1, 1, 0.5); n.translate(0, 0.0145, 0.0062); this.k.add(n, ear, undefined, undefined, 1, 0.04); this.mesh(o); return o; });
  }
  arm(S) {                                              // лапа из двух звеньев
    const seg = (len, a, b, paw) => { this.limb(V(), V(0, len, 0), a, b, this.stripes(p => p.y * 150 + 1, 0.55)); this.blob(this.c.fur, [0, 0, 0], [a, a, a], undefined, 1); if (paw) this.blob(this.c.light, [0, len, 0], [PAW * 0.98, PAW * 0.95, PAW * 0.98], undefined, 1); return this.mesh(this.g); }; this.S = S; this.up1 = seg(L1, 0.024, 0.018); this.fore = seg(L2, 0.0185, 0.0145, true); this.u = -1; this.hitAt = -1; this.paw = V();
  }
  solve(t) {                                            // локоть вниз и назад
    const d = V().copy(t).sub(this.S), L = Math.min(d.length(), L1 + L2 - 0.002); d.normalize(); const x = (L1 * L1 - L2 * L2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), p = V(-0.25, -0.75, -0.6); p.addScaledVector(d, -p.dot(d)).normalize(); const E = V().copy(this.S).addScaledVector(d, x).addScaledVector(p, h), T = V().copy(this.S).addScaledVector(d, L);
    this.up1.position.copy(this.S); this.up1.quaternion.setFromUnitVectors(up, V().copy(E).sub(this.S).normalize()); this.fore.position.copy(E); this.fore.quaternion.setFromUnitVectors(up, V().copy(T).sub(E).normalize());
  }
  tail(n, sides = 6) {
    this.tn = n; this.ts = sides; const T = n * sides * 6 + sides * 3, g = new THREE.BufferGeometry(), col = new Float32Array(T * 3), c = new THREE.Color(), { fur, dark, tip } = this.c; this.tp = new Float32Array(T * 3); g.setAttribute('position', new THREE.BufferAttribute(this.tp, 3)); for (let i = 0, v = 0; i < n; i++) for (let j = 0; j < sides; j++) { i > n - 3 ? c.set(tip) : i % 3 === 1 ? c.copy(dark) : c.set(fur[(i + j) % 3]); for (let q = 0; q < 6; q++) c.toArray(col, v++ * 3); } c.set(tip); for (let v = T - sides * 3; v < T; v++) c.toArray(col, v * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.tl = new THREE.Mesh(g, this.mat); this.tl.castShadow = this.tl.receiveShadow = true; this.tl.frustumCulled = false; this.g.add(this.tl);
  }
  // P — точки оси, r(f) — толщина
  bendTail(P, r) {
    const N = this.tn, R = this.ts, T = V(), A = V(), B = V(), ring = P.map((p, i) => { T.copy(P[Math.min(N, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); A.set(T.z, 0, -T.x); if (A.lengthSq() < 0.01) A.set(1, 0, 0); A.normalize(); B.crossVectors(T, A); const w = r(i / N) * (i === N ? 0.75 : 1); return Array.from({ length: R }, (_, j) => { const q = j / R * TAU + i * 0.26, a = Math.cos(q) * w, b = Math.sin(q) * w; return [p.x + A.x * a + B.x * b, p.y + A.y * a + B.y * b, p.z + A.z * a + B.z * b]; }); }), e = P[N].clone().addScaledVector(T, 0.008).toArray();
    let v = 0; const put = q => { this.tp.set(q, v); v += 3; }; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = ring[i][j], b = ring[i][(j + 1) % R], c = ring[i + 1][j], d = ring[i + 1][(j + 1) % R]; put(a); put(b); put(c); put(b); put(d); put(c); } for (let j = 0; j < R; j++) { put(ring[N][j]); put(ring[N][(j + 1) % R]); put(e); } this.tl.geometry.attributes.position.needsUpdate = true; this.tl.geometry.computeVertexNormals();
  }
  face(dt, x, y, z, reach, lo = -0.95, hi = 0.95) {      // голова плавно поворачивается к точке; моргание и уши
    const c = this.clock, H = V(x, y, z).sub(this.hd.position), k = dt ? 1 - Math.exp(-7 * dt) : 1; this.yaw += (clamp(Math.atan2(H.x, H.z), lo, hi) - this.yaw) * k; this.pitch += (clamp(0.1 - Math.atan2(H.y, Math.hypot(H.x, H.z)) + 0.12 * reach, -0.4, 0.4) - this.pitch) * k; this.hd.rotation.set(this.pitch + 0.015 * Math.sin(c * 1.1), this.yaw, 0.07 * Math.sin(c * 0.55) + 0.1 * reach);
    this.blink -= dt; if (this.blink < 0) this.blink = 2.2 + this.r() * 3.6; const b = this.blink < 0.16 ? Math.max(0.08, Math.abs(this.blink - 0.08) / 0.08) : 1; this.eyes.forEach(o => { o.scale.y = b; }); this.flick(dt, reach);
  }
  flick(dt, reach = 0, gap = 1) { this.twitch -= dt; if (this.twitch < -0.4) { this.twitch = (1.8 + this.r() * 4) * gap; this.which = this.r() < 0.5 ? 0 : 1; } this.ears.forEach((o, i) => { const s = i ? -1 : 1, t = this.twitch < 0 && i === (this.which || 0) ? Math.sin(-this.twitch * 31) * Math.sin(-this.twitch / 0.4 * Math.PI) * 0.28 : 0; o.rotation.set(-0.1 + 0.1 * reach, s * 0.25 + t, -s * (0.3 + 0.03 * Math.sin(this.clock * 0.9 + i))); }); }
}

export class Sitter extends Base {
  // dp — место неваляшки, dq — её исходный поворот, at — место кота, yaw — куда смотрит
  constructor(parent, rnd, dp, dq, at, yaw) {
    super(parent, rnd, 'red'); const g = this.g, L = this.c.light; g.position.copy(at); g.rotation.y = yaw; g.updateMatrixWorld(true); this.dp = dp; this.e = V(1, 0, 0).applyQuaternion(dq); this.inv = g.matrixWorld.clone().invert(); const body = this.stripes(p => p.y * 105 + Math.abs(p.x) * 34 - p.z * 40, 0.42);
    this.blob(body, [0, 0.074, -0.034], [0.078, 0.076, 0.088]); this.blob(body, [0, 0.138, 0.012], [0.057, 0.105, 0.056], [0.2, 0, 0]); this.blob(L, [0, 0.14, 0.036], [0.039, 0.072, 0.043], [0.1, 0, 0]); for (const s of [1, -1]) { this.blob(this.stripes(p => p.y * 120 + p.z * 60, 0.45), [s * 0.058, 0.05, 0.006], [0.033, 0.05, 0.056]); this.blob(L, [s * 0.056, 0.0145, 0.066], [0.02, 0.014, 0.032], undefined, 1); }
    this.limb(V(0.032, 0.15, 0.048), V(0.034, 0.02, 0.078), 0.024, 0.0155, this.stripes(p => p.y * 170, 0.5)); this.blob(L, [0.034, 0.0155, 0.083], [0.0185, 0.015, 0.024], undefined, 1); this.body = this.mesh(g); this.head(0, 0.238, 0.034); this.arm(V(-0.034, 0.152, 0.046)); this.tail(13); this.rest = V(-0.034, PAW, 0.086); this.reset(); this.pose(0, 0);
  }
  reset() { this.u = -1; this.hitAt = -1; this.wait = 1.4; this.paw.copy(this.rest); this.solve(this.paw); }
  strike() { if (this.u < 0) { this.u = 0; this.hitAt = -1; this.power = lerp(1.4, 1.75, this.r()); } }
  // край неваляшки со стороны кота на высоте касания: шар катится без проскальзывания
  side(a) { return -RB * a + Math.sqrt(RB * RB - (HIT_Y - RB) ** 2); }
  local(s, y, out) { return out.copy(this.dp).addScaledVector(this.e, s).setY(this.dp.y + y).applyMatrix4(this.inv); }
  // a, w — наклон и угловая скорость неваляшки; возвращает прибавку скорости в миг касания
  update(dt, a, w, free) {
    this.clock += dt; let kick = 0; if (this.u < 0 && free) { this.wait -= dt; if (this.wait <= 0 && Math.abs(a) < 0.09 && Math.abs(w) < 0.6) this.strike(); }
    if (this.u >= 0) {
      this.u += dt; const u = this.u, P = V(), Q = V(); if (this.hitAt < 0) {
        const lift = ss(0, 0.26, u), aim = 0.232 + 0.006 * Math.sin(u * 30) * ss(0.26, 0.34, u) * (1 - ss(0.44, 0.5, u)), s = lerp(aim, 0.085, Math.pow(clamp((u - 0.5) / 0.12), 1.6)), y = lerp(0.155, HIT_Y, ss(0.48, 0.6, u)), lim = this.side(a) + PAW; this.local(Math.max(s, lim), y, Q); P.copy(this.rest).lerp(Q, lift); P.y += 0.03 * Math.sin(lift * Math.PI); this.paw.copy(P); if (u > 0.5 && s <= lim) { this.hitAt = u; this.from = lim; kick = Math.max(0, this.power - w); }
      } else { const q = u - this.hitAt, s = Math.max(this.from - 0.012 * ss(0, 0.05, q) + 0.115 * ss(0.05, 0.3, q), this.side(a) + PAW + 0.0015 * ss(0, 0.04, q)); this.local(s, HIT_Y + 0.045 * ss(0.03, 0.24, q), Q); P.copy(Q).lerp(this.rest, ss(0.22, 0.62, q)); this.paw.copy(P); if (q > 0.66) { this.u = -1; this.wait = 3.4 + this.r() * 5.2; } }
      this.solve(this.paw);
    }
    this.pose(dt, a); return kick;
  }
  pose(dt, a) {
    const c = this.clock, H = this.local(-a * RB - Math.sin(a) * 0.18, 0.27, V()), reach = this.u >= 0 ? ss(0.1, 0.45, this.u) * (this.hitAt < 0 ? 1 : 1 - ss(0.2, 0.6, this.u - this.hitAt)) : 0; this.face(dt, H.x, H.y, H.z, reach); this.body.scale.setScalar(1 + 0.006 * Math.sin(c * 2.1));
    // хвост лежит вокруг бока, кончик приподнят и ходит из стороны в сторону
    const N = this.tn, r = f => lerp(0.0175, 0.0115, f), P = [], p = V(0.03, 0.036, -0.108); let th = 1.15; for (let i = 0; i <= N; i++) { const f = i / N; if (i) { th -= (0.27 - 0.1 * f) + 0.11 * f * f * Math.sin(c * 1.35 - 1.1 * f) + 0.03 * f * Math.sin(c * 3.1); p.x += Math.sin(th) * 0.0195; p.z += Math.cos(th) * 0.0195; } P.push(V(p.x, Math.max(r(f) + 0.0005, lerp(0.036, r(f) + 0.0005, ss(0, 0.25, f)) + 0.022 * f ** 3 * (1 + 0.9 * Math.sin(c * 1.35))), p.z)); } this.bendTail(P, r);
  }
}

export class Sleeper extends Base {
  constructor(parent, rnd, m) {                          // m — положение на сиденье
    super(parent, rnd, 'tux'); const g = this.g, { fur, light } = this.c; g.matrixAutoUpdate = false; g.matrix.copy(m);
    // клубок: толстая дуга от крупа к плечам, лежит на сиденье
    const N = 15, S = 10, R = 0.083, th = f => lerp(-0.55, 4.05, f), rad = f => lerp(0.048, 0.071, Math.sin(Math.min(1, f * 1.9 + 0.12) * Math.PI / 2)) * (1 - 0.34 * ss(0.55, 1, f)), ring = i => { const f = i / N, a = th(f), w = rad(f); return Array.from({ length: S }, (_, j) => { const q = j / S * TAU, x = R + 0.004 + Math.cos(q) * w * 1.02, y = w * 0.9 + Math.sin(q) * w * 0.9; return V(Math.sin(a) * x, Math.max(0, y), Math.cos(a) * x); }); }, T = [];
    const all = Array.from({ length: N + 1 }, (_, i) => ring(i)); for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = all[i][j], b = all[i][(j + 1) % S], c = all[i + 1][j], d = all[i + 1][(j + 1) % S]; T.push(a, b, c, b, d, c); } for (const [i, s] of [[0, 1], [N, -1]]) { const m2 = all[i].reduce((p, q) => p.add(q), V()).multiplyScalar(1 / S); for (let j = 0; j < S; j++) { const a = all[i][j], b = all[i][(j + 1) % S]; T.push(m2.clone(), ...(s > 0 ? [b, a] : [a, b])); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(v => v.toArray()), 3)); this.k.add(bg, fur, undefined, undefined, 1, 0.07); this.blob(fur, [0, 0.034, 0], [0.062, 0.034, 0.062]); { const a = th(0.02); this.blob(fur, [Math.sin(a) * 0.09, 0.043, Math.cos(a) * 0.09], [0.05, 0.043, 0.05]); } this.body = this.mesh(g);
    // задняя и передние лапки под мордой
    const at = (f, x, y) => { const a = th(f); return [Math.sin(a) * x, y, Math.cos(a) * x]; }; this.blob(light, at(1.075, 0.108, 0.02), [0.03, 0.018, 0.021], [0, th(1.075), 0], 1); this.blob(light, at(1.02, 0.128, 0.019), [0.03, 0.017, 0.02], [0, th(1.02), 0], 1); this.blob(light, at(-0.045, 0.118, 0.02), [0.036, 0.019, 0.022], [0, th(-0.045), 0], 1); this.blob(light, at(0.985, 0.104, 0.034), [0.03, 0.03, 0.036], [0, th(0.985), 0]); this.mesh(g);
    const a = th(1.075), hx = 0.104; this.head(Math.sin(a) * hx, 0.043, Math.cos(a) * hx, true); this.hd.rotation.set(0.1, a + 0.82, 0.26); this.tail(15); this.update(0);
  }
  update(dt) {
    this.clock += dt; const c = this.clock, b = Math.sin(c * 1.55), s = b > 0 ? b : b * 0.8; this.body.scale.set(1 + 0.012 * s, 1 + 0.045 * s, 1 + 0.012 * s); this.hd.position.y = 0.043 + 0.0012 * s; this.flick(dt, 0, 2.2);
    const N = this.tn, r = f => lerp(0.0165, 0.0105, f), P = [], k = Math.pow(Math.max(0, Math.sin(c * 0.43)), 12) * Math.sin(c * 9); for (let i = 0; i <= N; i++) { const f = i / N, a = lerp(-0.25, -2.45, f) - 0.0, x = lerp(0.135, 0.166, ss(0, 0.3, f)) - 0.012 * ss(0.7, 1, f); P.push(V(Math.sin(a) * x, r(f) + 0.001 + 0.012 * ss(0.75, 1, f) * Math.max(0, k), Math.cos(a) * x)); } this.bendTail(P, r);
  }
}

export class Climber extends Base {
  // stand — пружинящая площадка из веток, в её координатах at и yaw; ball — шар на нитке: точка подвеса, длина, радиус
  constructor(stand, rnd, at, yaw, ball) {
    super(stand, rnd, 'gray'); const g = this.g, L = this.c.light; g.position.copy(at); g.rotation.y = yaw; g.updateMatrix(); this.stand = stand; this.ball = ball; this.inv = g.matrix.clone().invert(); const body = this.stripes(p => p.z * 118 + p.y * 24, 0.38);
    this.blob(body, [0, 0.062, -0.155], [0.06, 0.06, 0.082]); this.blob(body, [0, 0.07, -0.07], [0.053, 0.053, 0.125], [-0.12, 0, 0]); this.blob(body, [0, 0.092, 0.022], [0.05, 0.06, 0.052], [-0.2, 0, 0]); this.blob(L, [0, 0.082, 0.046], [0.034, 0.046, 0.036]); for (const s of [1, -1]) { this.blob(this.stripes(p => p.y * 120 + p.z * 70, 0.4), [s * 0.049, 0.046, -0.15], [0.03, 0.045, 0.054]); this.blob(L, [s * 0.057, 0.013, -0.108], [0.018, 0.013, 0.032], undefined, 1); }
    this.limb(V(0.036, 0.085, 0.03), V(0.043, 0.02, 0.078), 0.023, 0.0155, this.stripes(p => p.y * 170, 0.5)); this.blob(L, [0.043, 0.0145, 0.086], [0.019, 0.0145, 0.025], undefined, 1); this.body = this.mesh(g); this.head(0, 0.146, 0.062); this.arm(V(-0.034, 0.09, 0.034)); this.tail(14); this.rest = V(-0.036, 0.018, 0.088); this.p = V(); this.v = V(); this.q = V(); this.b0 = V(0, -ball.len, 0); this.reset(); this.update(0, false);
  }
  reset() { this.u = -1; this.hitAt = -1; this.wait = 2.2; this.look = 0; this.paw.copy(this.rest); this.solve(this.paw); this.p.copy(this.b0); this.v.set(0, 0, 0); this.f = this.fw = 0; }
  strike() { if (this.u < 0) { this.u = 0; this.hitAt = -1; this.power = lerp(0.62, 0.8, this.r()); } }
  center(out) { return out.copy(this.p).add(this.ball.at).applyMatrix4(this.inv); }          // центр шара в координатах кота
  // возвращает true, пока шар или лапа заметно движутся
  update(dt, free) {
    this.clock += dt; const b = this.ball, c = this.clock, lim = b.r + PAW, Q = V(), D = V(); if (this.u < 0 && free) { this.wait -= dt; if (this.wait <= 0 && this.v.length() < 0.25) this.strike(); }
    // шар на нитке — маятник, расчёт мелкими шагами
    const n = 6, h = dt / n; for (let i = 0; i < n && dt; i++) { this.v.y -= 9.81 * h; this.v.multiplyScalar(Math.exp(-0.75 * h)); this.p.addScaledVector(this.v, h); const l = this.p.length(); this.p.multiplyScalar(b.len / l); D.copy(this.p).normalize(); this.v.addScaledVector(D, -this.v.dot(D)); }
    this.center(Q); const home = V().copy(this.b0).add(b.at).applyMatrix4(this.inv);
    if (this.u >= 0) {
      this.u += dt; const u = this.u, dir = V().copy(home).sub(this.S).setY(0).normalize(), P = V(); if (this.hitAt < 0) {
        const lift = ss(0, 0.28, u), s = lerp(-lim - 0.052 + 0.005 * Math.sin(u * 28) * ss(0.28, 0.36, u), 0.0, Math.pow(clamp((u - 0.52) / 0.13), 1.6)); P.copy(home).addScaledVector(dir, s); P.y += lerp(0.03, -0.004, ss(0.5, 0.62, u)); P.lerpVectors(this.rest, P.clone(), lift); P.y += 0.02 * Math.sin(lift * Math.PI); D.copy(P).sub(Q); if (u > 0.5 && D.length() <= lim) { this.hitAt = u; this.from = P.clone(); D.copy(dir).applyQuaternion(this.g.quaternion); this.v.addScaledVector(D, Math.max(0, this.power - this.v.dot(D))); this.fw -= 0.16; }
      } else { const q = u - this.hitAt; P.copy(this.from).addScaledVector(dir, 0.012 * ss(0, 0.06, q) - 0.09 * ss(0.06, 0.3, q)); P.y += 0.02 * ss(0.05, 0.25, q); P.lerp(this.rest, ss(0.24, 0.62, q)); if (q > 0.66) { this.u = -1; this.wait = 2.6 + this.r() * 4; } }
      D.copy(P).sub(Q); const d = D.length(); if (d < lim) P.copy(Q).addScaledVector(D.normalize(), lim + 0.0005); this.paw.copy(P); this.solve(P);
    }
    // ветка под котом пружинит
    this.fw += (-190 * this.f - 5 * this.fw) * dt; this.f += this.fw * dt; this.stand.rotation.x = this.f * 0.6 + 0.0022 * Math.sin(c * 1.3);
    b.g.position.copy(b.at); b.g.quaternion.setFromUnitVectors(V(0, -1, 0), D.copy(this.p).normalize());
    // между ударами кот поглядывает в комнату
    const idle = this.u < 0 && this.v.length() < 0.3 ? 1 : 0; this.look += (idle - this.look) * (dt ? 1 - Math.exp(-2.2 * dt) : 0); const reach = this.u >= 0 ? ss(0.1, 0.45, this.u) * (this.hitAt < 0 ? 1 : 1 - ss(0.2, 0.6, this.u - this.hitAt)) : 0, w = ss(0.35, 0.8, this.look), T = V(0.55, 0.12, 0.32); T.lerpVectors(Q, T, w); this.face(dt, T.x, T.y, T.z, reach, -0.6, 1.02); this.body.scale.setScalar(1 + 0.007 * Math.sin(c * 2));
    // хвост свисает снаружи веток и покачивается
    const N = this.tn, P = [], p = V(0.012, 0.07, -0.222); let pit = 0.15; for (let i = 0; i <= N; i++) { const f = i / N; if (i) { pit = lerp(pit, -1.38, 0.3); const yw = 1.32 + 0.12 * f - 0.25 * Math.sin(c * 1.15 - f * 2.1) * f, cur = pit + 0.95 * ss(0.62, 1, f) + 0.12 * f * Math.sin(c * 1.7); p.x += Math.sin(yw) * Math.cos(cur) * 0.0205; p.z += Math.cos(yw) * Math.cos(cur) * 0.0205; p.y += Math.sin(cur) * 0.0205; } P.push(p.clone()); } this.bendTail(P, f => lerp(0.0168, 0.0112, f));
    return this.u >= 0 || this.v.length() > 0.05;
  }
}
