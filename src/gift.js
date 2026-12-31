// Подарок: коробка, крышка, лента с бантом. Всё в метрах, начало координат — середина дна на полу.
import * as THREE from 'three';
import { rng, lerp, clamp, ss, TAU } from './util.js';
import { toon, paint, facet } from './style.js';
import { V, C, Kit, chamfer, canvasTex, bare } from './build.js';

export const BW = 0.4, BD = 0.31, BH = 0.165, LH = 0.05, WT = 0.006, TOPY = BH + 0.012;       // ширина, глубина, высота, крышка, толщина стенки, верх крышки
const RW = 0.034, GAP = 0.0022;                                                             // ширина ленты и зазор до картона

// Полоса ленты: углы звеньев от закреплённого края, 0 — наружу, 90 — вверх, 180 — к середине
class Strap {
  constructor(parent, mat, angle, start, side, top, tail) {
    this.n = 30; this.side = side; this.top = top; this.tail = tail; this.len = side + top + tail; const n = this.n, g = this.g = new THREE.BufferGeometry(), idx = []; this.p = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3); g.setAttribute('position', this.p); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3));
    for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); g.setIndex(idx); this.m = new THREE.Mesh(g, mat); this.m.castShadow = true; this.m.frustumCulled = false; this.m.rotation.y = angle; parent.add(this.m); this.start = start; this.set(0, 0);
  }
  phi(v, e) {                                          // угол звена на расстоянии v от пола
    const a = v < this.side ? Math.PI / 2 : v < this.side + this.top ? Math.PI : 0.12, k = ss(0, 1, e * 1.75 - 0.75 * (1 - v / this.len)); return a * (1 - k) + 0.16 * Math.sin(k * Math.PI) * Math.sin(v * 26 + e * 5) * (a > 0.2 ? 1 : 0.4);
  }
  set(e) {                                             // e: 0 — лента завязана, 1 — лежит на полу
    const n = this.n, P = this.p.array, N = this.g.attributes.normal.array, w = RW / 2; let x = this.start + GAP, y = 0.0025, v = 0; const S = this.side, br = [S, S + this.top];
    const st = []; for (let i = 0; i <= n; i++) st.push(this.len * i / n); for (const b of br) { let j = 0, d = 9; st.forEach((q, i) => { if (Math.abs(q - b) < d) { d = Math.abs(q - b); j = i; } }); if (j > 0 && j < n) st[j] = b; }
    for (let i = 0; i <= n; i++) {
      if (i) { const h = st[i] - st[i - 1], a = Math.max(0, this.phi((st[i] + st[i - 1]) / 2, e)); x += Math.cos(a) * h; y += Math.sin(a) * h; }
      const a = this.phi(clamp(st[i], 0.001, this.len - 0.001), e), ww = w; P.set([x, y, -ww, x, y, ww], i * 6); const nx = Math.sin(a), ny = -Math.cos(a), s = 1; N.set([nx * s, ny * s, 0, nx * s, ny * s, 0], i * 6);
    }
    this.p.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.g.computeBoundingSphere();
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
    this.straps = [new Strap(this.ribbon, rm, 0, lw / 2, T, lw / 2 + GAP, 0.1), new Strap(this.ribbon, rm, Math.PI, lw / 2, T, lw / 2 + GAP, 0.1), new Strap(this.ribbon, rm, Math.PI / 2, ld / 2, T + 0.0012, ld / 2 + GAP, 0), new Strap(this.ribbon, rm, -Math.PI / 2, ld / 2, T + 0.0012, ld / 2 + GAP, 0)];
    // бант: петли и узел
    const bow = this.bow = new THREE.Group(); bow.position.y = this.top + GAP + 0.003; this.ribbon.add(bow); this.loops = [0.42, Math.PI - 0.42, 0.42 + Math.PI, -0.42].map((a, i) => { const o = new THREE.Mesh(loop(i % 2 ? 0.088 : 0.094), rm); o.rotation.y = a; o.castShadow = true; bow.add(o); return o; });
    const kn = new THREE.Mesh(facet(bare(new THREE.IcosahedronGeometry(0.0165, 1))), rm); kn.scale.set(1.15, 0.8, 1); kn.position.y = 0.012; kn.castShadow = true; bow.add(kn); this.knot = kn; this.reset();
  }
  reset() { this.untie(0); this.lid.position.set(0, this.lidY, 0); this.lid.rotation.set(0, 0, 0); this.ribbon.visible = true; this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.set(1, 1, 1); this.glow.value = 0; this.inMat.emissiveIntensity = 0; }
  // e — секунды с начала развязывания
  untie(e) { const k = ss(0, 0.42, e); this.loops.forEach((o, i) => { const s = Math.max(0.001, 1 - ss(0.03 * i, 0.36 + 0.03 * i, e)); o.scale.setScalar(s); o.visible = s > 0.02; }); this.knot.visible = k < 0.97; this.knot.scale.set(1.15 * (1 - k * 0.9), 0.8 * (1 - k * 0.9), 1 - k * 0.9); const f = clamp((e - 0.26) / 0.95); this.straps.forEach((s, i) => s.set(clamp(f * 1.08 - (i > 1 ? 0.08 : 0)))); }
}
function loop(L) {                                     // петля банта — капля из ленты
  const n = 16, P = [], w = RW * 0.52, T = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * TAU, x = L * (0.5 - 0.5 * Math.cos(a)), y = 0.007 + 0.035 * Math.sin(a) * Math.sin(a * 0.5) * (Math.sin(a) > 0 ? 1.25 : 0.12) + 0.26 * x * 0.6, q = w * lerp(0.42, 1, ss(0, 0.3, Math.min(t, 1 - t) * 1.4)); P.push([V(x, y, -q), V(x, y, q)]); }
  for (let i = 0; i < n; i++) T.push(P[i][0], P[i][1], P[i + 1][0], P[i][1], P[i + 1][1], P[i + 1][0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(v => v.toArray()), 3)); g.computeVertexNormals(); return g;
}
