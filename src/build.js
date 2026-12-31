// Сборка статичной геометрии: всё сливается в одну сетку с цветом по граням.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { facet, paint } from './style.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
export const bare = g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
export const tris = list => { const g = new THREE.BufferGeometry(), a = new Float32Array(list.length * 3); list.forEach((v, i) => v.toArray(a, i * 3)); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
const E = new THREE.Euler(), Q = new THREE.Quaternion(), S = V(), P = V();
export class Kit {
  constructor(rnd) { this.r = rnd; this.list = []; this.m = new THREE.Matrix4(); }
  at(m) { this.m.copy(m); return this; }
  // col: цвет, набор цветов или функция(цвет, центр, нормаль)
  add(geo, col, p = [0, 0, 0], rot = [0, 0, 0], s = 1, jit = 0.1) {
    const g = facet(bare(geo.clone())), M = new THREE.Matrix4().compose(P.set(...p), Q.setFromEuler(E.set(...rot)), S.setScalar(s).multiply(V(1, 1, 1))); g.applyMatrix4(M.premultiply(this.m)); g.deleteAttribute('normal'); g.computeVertexNormals();
    const cs = (Array.isArray(col) ? col : [col]).map(c => typeof c === 'function' ? c : C(c));
    const seen = new Map(), pick = () => [cs[(this.r() * cs.length) | 0], 1 + (this.r() - 0.5) * 2 * jit];      // грани одной плоскости красятся одинаково
    paint(g, (c, q, n) => { const id = `${Math.round(n.x * 40)},${Math.round(n.y * 40)},${Math.round(n.z * 40)},${Math.round(q.dot(n) * 250)}`; if (!seen.has(id)) seen.set(id, pick()); const [k, f] = seen.get(id); if (typeof k === 'function') k(c, q, n); else c.copy(k); c.multiplyScalar(f); }); this.list.push(g); return this;
  }
  push(g) { this.list.push(g); return this; }
  mesh(mat, cast = true, receive = true) { const o = new THREE.Mesh(mergeGeometries(this.list), mat); o.castShadow = cast; o.receiveShadow = receive; this.list = []; return o; }
}
// брус со скошенными рёбрами
export function chamfer(w, h, d, b = 0.012) {
  const x = w / 2, y = h / 2, z = d / 2, T = [], q = (a, b, c, d) => T.push(a, b, c, a, c, d);
  for (const s of [1, -1]) {
    const o = (a, b, c, d) => s > 0 ? q(a, b, c, d) : q(d, c, b, a);
    o(V(s * x, -y + b, -z + b), V(s * x, y - b, -z + b), V(s * x, y - b, z - b), V(s * x, -y + b, z - b));
    o(V(-x + b, s * y, -z + b), V(-x + b, s * y, z - b), V(x - b, s * y, z - b), V(x - b, s * y, -z + b));
    o(V(-x + b, -y + b, s * z), V(x - b, -y + b, s * z), V(x - b, y - b, s * z), V(-x + b, y - b, s * z));
  }
  for (const a of [1, -1]) for (const c of [1, -1]) {
    const o = (f, p, r, s, t) => f > 0 ? q(p, r, s, t) : q(t, s, r, p);
    o(a * c, V(a * x, c * (y - b), z - b), V(a * x, c * (y - b), -z + b), V(a * (x - b), c * y, -z + b), V(a * (x - b), c * y, z - b));
    o(a * c, V(a * (x - b), -y + b, c * z), V(a * x, -y + b, c * (z - b)), V(a * x, y - b, c * (z - b)), V(a * (x - b), y - b, c * z));
    o(a * c, V(-x + b, a * (y - b), c * z), V(x - b, a * (y - b), c * z), V(x - b, a * y, c * (z - b)), V(-x + b, a * y, c * (z - b)));
    for (const e of [1, -1]) { const A = V(a * x, c * (y - b), e * (z - b)), B = V(a * (x - b), c * y, e * (z - b)), D = V(a * (x - b), c * (y - b), e * z); if (a * c * e > 0) T.push(A, B, D); else T.push(A, D, B); }
  }
  return tris(T);
}
export function canvasTex(w, h, fn, aniso = 8) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
