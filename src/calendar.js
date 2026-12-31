// Перекидной календарь на пружине: листы гнутся и уходят через верх за пружину.
import * as THREE from 'three';
import { lerp, clamp, ss, TAU } from './util.js';
import { toon, paint, facet } from './style.js';
import { bare, tris, V, C, chamfer } from './build.js';

export const PW = 0.297, PH = 0.21, COUNT = 13;
const HOLE = 0.0055, RR = 0.0058, RN = 34, NX = 8, NY = 34, R0 = PH * 0.17, UP = 0.6;

const pageMat = (tint, back) => new THREE.ShaderMaterial({
  uniforms: { map: { value: null }, has: { value: 0 }, tint, fold: { value: 9 }, dark: { value: 0 } }, side: back ? THREE.BackSide : THREE.FrontSide,
  vertexShader: 'attribute float lit; varying vec2 u; varying float l; void main(){ u=uv; l=lit; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D map; uniform float has,tint,fold,dark; varying vec2 u; varying float l;
    void main(){ vec3 c=vec3(.935,.948,.888); ${back ? '' : 'if(has>.5) c=texture2D(map,u,-.65).rgb;'} float s=u.y-fold; float sh=1.-dark*(s>0.?exp(-s*7.):1.); gl_FragColor=vec4(c*l*tint*sh,1.);
      #include <colorspace_fragment>
    }` });

export class Calendar {
  constructor() {
    const g = this.g = new THREE.Group(); this.tint = { value: 1 }; this.cur = 0; this.flip = null; this.tex = new Array(COUNT).fill(null);
    // лист под рукой, лист под ним и перелистываемый
    const flat = () => { const q = new THREE.PlaneGeometry(PW, PH), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - uv.getY(i)); q.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(4).fill(1), 1)); return q; };
    this.base = new THREE.Mesh(flat(), pageMat(this.tint)); this.base.position.z = 0.0012; g.add(this.base);
    const board = new THREE.Mesh(paint(facet(bare(new THREE.BoxGeometry(PW, PH, 0.002))), c => c.set(0xe9e6da)), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false })); g.add(board); this.board = board;
    const mg = this.mg = new THREE.PlaneGeometry(PW, PH, NX, NY), uv = mg.attributes.uv; for (let i = 0; i < uv.count; i++) { const j = (i / (NX + 1)) | 0; uv.setY(i, j ? (HOLE + (j - 1) * (PH - HOLE) / (NY - 1)) / PH : 0); } mg.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(uv.count).fill(1), 1));
    this.front = new THREE.Mesh(mg, pageMat(this.tint)); this.back = new THREE.Mesh(mg, pageMat(this.tint, true)); for (const m of [this.front, this.back]) { m.visible = false; m.frustumCulled = false; g.add(m); }
    // пружина: дуга кольца входит в отверстие и огибает верхний край
    const ringG = paint(facet(bare(new THREE.TorusGeometry(RR, 0.00062, 5, 14))), (c, p, n) => c.set(n.y > 0.4 ? 0xb9bcc0 : n.y > -0.2 ? 0x54575c : 0x26282b)); ringG.rotateY(Math.PI / 2); const wires = new THREE.InstancedMesh(ringG, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), RN), M = new THREE.Matrix4();
    const step = 0.00847; for (let i = 0; i < RN; i++) wires.setMatrixAt(i, M.makeTranslation((i - (RN - 1) / 2) * step, PH / 2 - HOLE + RR * 0.92, 0)); wires.frustumCulled = false; g.add(wires); this.wires = wires;
    const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0015, 10), new THREE.MeshBasicMaterial({ color: 0x2b2320, toneMapped: false, fog: false }), RN); for (let i = 0; i < RN; i++) holes.setMatrixAt(i, M.makeTranslation((i - (RN - 1) / 2) * step, PH / 2 - HOLE, 0.00135)); holes.frustumCulled = false; g.add(holes); this.holes = holes;
  }
  setTex(i, t) { this.tex[i] = t; this.sync(); }
  sync() { const put = (m, i) => { const t = this.tex[i] || null; m.material.uniforms.map.value = t; m.material.uniforms.has.value = t ? 1 : 0; }; put(this.base, this.flip ? this.flip.i + 1 : this.cur); if (this.flip) put(this.front, this.flip.i); }
  // начать перелистывание листа i (он сейчас сверху или уже перекинут)
  begin(i) { this.flip = { i }; this.front.visible = this.back.visible = true; this.sync(); }
  end(done) { this.cur = done ? this.flip.i + 1 : this.flip.i; this.flip = null; this.front.visible = this.back.visible = false; this.base.material.uniforms.dark.value = 0; this.sync(); }
  // k: 0 — лист лежит, 1 — перекинут назад; tilt — на сколько один угол опережает другой
  bend(k, tilt = 0) {
    const P = this.mg.attributes.position, L = this.mg.attributes.lit, S = PH - HOLE, h = S / (NY - 1);
    for (let c = 0; c <= NX; c++) {
      const u = c / NX * 2 - 1, kk = clamp(k + tilt * u * Math.sin(Math.PI * clamp(k)) * 0.085 * (1 - ss(0.38, 0.62, k))), a = clamp(kk / UP), b = clamp((kk - UP + 0.06) / (1 - UP + 0.06)), sf = lerp(S, -Math.PI * R0, a * (1.35 - 0.35 * a));
      const psi = lerp(0.42, TAU - 0.42, ss(0.3, 1, kk)), cy = PH / 2 - HOLE + RR * 0.92, y0 = cy - Math.cos(psi) * RR, z0 = Math.sin(psi) * RR * (kk < 0.02 ? 0.5 : 1); let y = kk < 1e-4 ? PH / 2 - HOLE : y0, z = kk < 1e-4 ? 0.0016 : Math.max(kk < UP ? 0.0018 : -1, z0);
      const th = s => { const curl = clamp((s - sf) / R0, 0, Math.PI), q = ss(0, 1, b * 1.4 - 0.4 * s / S); return curl + q * (Math.PI - 0.03) * (curl / Math.PI); };
      const t0 = th(0), set = (j, yy, zz, t) => { const i = j * (NX + 1) + c; P.setXYZ(i, u * PW / 2, yy, zz); L.setX(i, shade(t)); };
      set(0, y + Math.cos(t0) * HOLE, z - Math.sin(t0) * HOLE, t0); set(1, y, z, t0);
      for (let j = 2; j <= NY; j++) { const t = th((j - 1.5) * h); y -= Math.cos(t) * h; z += Math.sin(t) * h; set(j, y, z, th((j - 1) * h)); }
    }
    P.needsUpdate = L.needsUpdate = true; const a = clamp(k / UP); this.base.material.uniforms.fold.value = (lerp(S, -Math.PI * R0, a * (1.35 - 0.35 * a)) + HOLE) / PH; this.base.material.uniforms.dark.value = 0.5 * ss(0, 0.1, k) * (1 - ss(0.45, 0.75, k));
  }
}
const shade = t => t < Math.PI ? 1 - 0.34 * Math.pow(Math.sin(t), 1.5) * (t < 1.57 ? 0.75 : 1.15) - 0.1 * ss(1.5, 3.1, t) : 0.86 - 0.3 * Math.sin((t - Math.PI) * 0.5);
