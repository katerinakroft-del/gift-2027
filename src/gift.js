// Подарок: коробка, крышка, лента с бантом. Всё в метрах, начало координат — середина дна на полу.
import * as THREE from 'three';
import { rng, lerp, clamp, ss, TAU } from './util.js';
import { toon, paint, facet } from './style.js';
import { V, Kit, canvasTex, bare } from './build.js';
import { Ribbon } from './ribbon.js';

export const BW = 0.4, BD = 0.31, BH = 0.165, LH = 0.05, WT = 0.006, TOPY = BH + 0.012;       // ширина, глубина, высота, крышка, толщина стенки, верх крышки
const RW = 0.034, GAP = 0.0022;                                                             // ширина ленты и зазор до картона

// Полоса ленты на цепочке узлов: поперечина поворачивается вместе с ней, у коробки и на полу лежит плашмя
class Strap {
  constructor(parent, mat, angle, rib) {
    this.rib = rib; const n = rib.n, g = this.g = new THREE.BufferGeometry(), idx = []; this.p = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3); this.nn = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3); g.setAttribute('position', this.p); g.setAttribute('normal', this.nn);
    for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); g.setIndex(idx); this.m = new THREE.Mesh(g, mat); this.m.castShadow = true; this.m.frustumCulled = false; this.m.rotation.y = angle; parent.add(this.m); this.draw();
  }
  draw() {
    const { n, x, y, z, edge, side, seg, len, o, t } = this.rib, P = this.p.array, N = this.nn.array, T = V(), W = V(), B = V();
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1), s = i * seg / len, far = Math.hypot(Math.max(0, x[i] - edge), Math.max(0, y[i] - side)), roll = 0.75 * s * Math.sin(s * 5.5 + o.ph + t * 3.4) * ss(0.006, 0.07, Math.min(far, y[i])); T.set(x[b] - x[a], y[b] - y[a], z[b] - z[a]).normalize(); W.set(0, 0, 1).addScaledVector(T, -T.z).normalize(); B.crossVectors(T, W); W.multiplyScalar(Math.cos(roll)).addScaledVector(B, Math.sin(roll)); B.crossVectors(W, T).normalize();
      const w = RW / 2; for (const e of [0, 1]) { const k = e ? w : -w; P.set([x[i] + W.x * k, Math.max(0.0016, y[i] + W.y * k), z[i] + W.z * k], (i * 2 + e) * 3); N.set([-B.x, -B.y, -B.z], (i * 2 + e) * 3); }
    }
    this.p.needsUpdate = this.nn.needsUpdate = true;
  }
}

export class Gift {
  constructor(scene) {
    const g = this.g = new THREE.Group(); scene.add(g); this.glow = { value: 0 }; const r = rng(8), k = new Kit(r);
    const paper = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f3ecdb'; c.fillRect(0, 0, w, h); const q = rng(4), S = 64; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * S + (y % 2) * S / 2 + S / 4, Y = y * S + S / 2; c.save(); c.translate(X, Y); c.rotate((q() - 0.5) * 0.5); if ((x + y * 3) % 3 === 0) { c.strokeStyle = '#c61212'; c.lineWidth = 2.6; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 13); c.moveTo(-4, 11); c.lineTo(0, 6.5); c.lineTo(4, 11); c.stroke(); } } else { c.fillStyle = (x + y) % 2 ? '#c61212' : '#c79a4a'; c.beginPath(); c.moveTo(0, -4.5); c.lineTo(3.6, 0); c.lineTo(0, 4.5); c.lineTo(-3.6, 0); c.closePath(); c.fill(); } c.restore(); } });
    paper.wrapS = paper.wrapT = THREE.RepeatWrapping; const mat = toon({ map: paper }, { size: 0.25, k: 0.1, stage: this.glow }), inMat = toon({ color: 0xd9a95a, side: THREE.DoubleSide, emissive: 0xffb04a, emissiveIntensity: 0 }, { size: 0.25, k: 0.1 }); this.inMat = inMat;
    // стенка с развёрткой в сантиметрах, чтобы рисунок не тянулся
    const wall = (w, h, t, p, ry, parent, m = mat) => { const b = facet(new THREE.BoxGeometry(w, h, t)), n = b.attributes.normal, q = b.attributes.position, uv = b.attributes.uv; for (let i = 0; i < q.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, (ax > 0.5 ? q.getZ(i) : q.getX(i)) / 0.3 + ry, (ay > 0.5 ? q.getZ(i) : q.getY(i)) / 0.3 + ry * 0.3); } const o = new THREE.Mesh(b, m); o.position.set(...p); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const body = this.body = new THREE.Group(); g.add(body); const x = BW / 2 - WT / 2, z = BD / 2 - WT / 2;
    wall(BW, BH, WT, [0, BH / 2, z], 0, body); wall(BW, BH, WT, [0, BH / 2, -z], Math.PI, body); wall(BD - WT * 2, BH, WT, [x, BH / 2, 0], Math.PI / 2, body); wall(BD - WT * 2, BH, WT, [-x, BH / 2, 0], -Math.PI / 2, body); wall(BW - WT * 2, WT, BD - WT * 2, [0, WT / 2 + 0.001, 0], 0, body, inMat);
    const liner = (w, p, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, BH - WT), inMat); o.position.set(...p); o.rotation.y = ry; body.add(o); }; const e = 0.0006; liner(BW - 2 * WT, [0, BH / 2 + WT / 2, z - WT / 2 - e], Math.PI); liner(BW - 2 * WT, [0, BH / 2 + WT / 2, -z + WT / 2 + e], 0); liner(BD - 2 * WT, [x - WT / 2 - e, BH / 2 + WT / 2, 0], -Math.PI / 2); liner(BD - 2 * WT, [-x + WT / 2 + e, BH / 2 + WT / 2, 0], Math.PI / 2);
    // крышка надета сверху с зазором 1,5 мм
    const lid = this.lid = new THREE.Group(); body.add(lid); const lw = BW + 0.003 + 2 * WT, ld = BD + 0.003 + 2 * WT, lx = lw / 2 - WT / 2, lz = ld / 2 - WT / 2; this.lw = lw; this.ld = ld;
    wall(lw, WT, ld, [0, LH - WT / 2, 0], 0, lid); wall(lw, LH - WT, WT, [0, (LH - WT) / 2, lz], 0, lid); wall(lw, LH - WT, WT, [0, (LH - WT) / 2, -lz], Math.PI, lid); wall(ld - 2 * WT, LH - WT, WT, [lx, (LH - WT) / 2, 0], Math.PI / 2, lid); wall(ld - 2 * WT, LH - WT, WT, [-lx, (LH - WT) / 2, 0], -Math.PI / 2, lid);
    this.lidY = BH + WT + 0.0008 - LH; this.half = [lw / 2, ld / 2]; this.top = this.lidY + LH;
    // лента
    const rm = this.rm = toon({ color: 0xc61212, side: THREE.DoubleSide }, { size: 0.12, k: 0.16, rim: 0.25, stage: this.glow }), T = this.top + GAP - 0.0025; this.ribbon = new THREE.Group(); body.add(this.ribbon);
    // у каждой полосы свой характер: когда отпускает, как тянется, какой волной ложится
    const rib = (edge, lift, tail, o) => new Ribbon(edge, T + 0.0025 + lift, edge + 0.0034 - (tail ? 0 : 0.0185), tail, { air: 3, rub: 2.2, side: 0.6, stiff: 0.02, ...o });
    this.straps = [new Strap(this.ribbon, rm, 0, rib(lw / 2, 0, 0.075, { delay: 0.27, time: 0.36, pull: 19, curl: 24, wave: 48, ph: 0.4 })), new Strap(this.ribbon, rm, Math.PI, rib(lw / 2, 0, 0.075, { delay: 0.33, time: 0.4, pull: 17, curl: 27, wave: 41, ph: 2.4 })), new Strap(this.ribbon, rm, Math.PI / 2, rib(ld / 2, 0.0014, 0, { delay: 0.4, time: 0.38, pull: 17, curl: 24, wave: 50, ph: 3.7 })), new Strap(this.ribbon, rm, -Math.PI / 2, rib(ld / 2, 0.0014, 0, { delay: 0.37, time: 0.36, pull: 18, curl: 26, wave: 56, ph: 2.2 }))];
    // бант: петли и узел
    const bow = this.bow = new THREE.Group(); bow.position.y = this.top + GAP + 0.003; this.ribbon.add(bow); this.loops = [0.42, Math.PI - 0.42, 0.42 + Math.PI, -0.42].map((a, i) => { const o = new THREE.Mesh(loop(i % 2 ? 0.088 : 0.094), rm); o.rotation.y = a; o.castShadow = true; bow.add(o); return o; });
    const kn = new THREE.Mesh(facet(bare(new THREE.IcosahedronGeometry(0.0165, 1))), rm); kn.scale.set(1.15, 0.8, 1); kn.position.y = 0.012; kn.castShadow = true; bow.add(kn); this.knot = kn; this.reset();
  }
  reset() { this.e = 0; this.straps.forEach(s => { s.rib.reset(); s.draw(); }); this.untie(0); this.lid.position.set(0, this.lidY, 0); this.lid.rotation.set(0, 0, 0); this.ribbon.visible = true; this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.set(1, 1, 1); this.glow.value = 0; this.inMat.emissiveIntensity = 0; }
  // бант распускается: петли по очереди уходят в узел, ширина ленты при этом не меняется, потом расходится узел
  untie(dt) {
    const e = this.e += dt; this.loops.forEach((o, i) => { const d = [0.0, 0.1, 0.05, 0.14][i], s = 1 - ss(d, d + 0.36, e); o.visible = s > 0.03; o.scale.set(Math.max(0.01, s), lerp(0.45, 1, s), ss(0, 0.3, s) + 0.01); }); const k = ss(0.36, 0.58, e); this.knot.visible = k < 0.98; this.knot.scale.set(1.15 * (1 + 0.35 * k) * (1 - k ** 3), 0.8 * (1 - k), 1 * (1 + 0.35 * k) * (1 - k ** 3) + 0.001); if (dt) for (const s of this.straps) if (!s.rib.done) { s.rib.advance(dt * 0.8); s.draw(); }
  }
  // лента сошла с крышки
  get free() { return this.straps.every(s => s.rib.x.every(v => v > s.rib.edge)); }
}
export function loop(L) {                                     // петля банта — капля из ленты
  const n = 16, P = [], w = RW * 0.52, T = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * TAU, x = L * (0.5 - 0.5 * Math.cos(a)), y = 0.007 + 0.035 * Math.sin(a) * Math.sin(a * 0.5) * (Math.sin(a) > 0 ? 1.25 : 0.12) + 0.26 * x * 0.6, q = w * lerp(0.42, 1, ss(0, 0.3, Math.min(t, 1 - t) * 1.4)); P.push([V(x, y, -q), V(x, y, q)]); }
  for (let i = 0; i < n; i++) T.push(P[i][0], P[i][1], P[i + 1][0], P[i][1], P[i + 1][1], P[i + 1][0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(v => v.toArray()), 3)); g.computeVertexNormals(); return g;
}
