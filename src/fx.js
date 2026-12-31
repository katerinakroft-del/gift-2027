import * as THREE from 'three';
import { clamp, ss, TAU } from './util.js';
import { party, facet, paint } from './style.js';

const R = Math.random;
export const COLORS = [0xc61212, 0xf4c52f, 0x1f5fae, 0x37aee6, 0x55a63f, 0xffffff, 0xff7a2f].map(c => new THREE.Color(c));

// ---- искры, дым: точки с собственным цветом и размером
export class Points {
  constructor(scene, n, additive, order) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ a: 1, l: 0 }));
    const g = new THREE.BufferGeometry();
    this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.s = new THREE.BufferAttribute(new Float32Array(n), 1);
    g.setAttribute('position', this.p); g.setAttribute('col', this.c); g.setAttribute('size', this.s);
    this.u = { uH: { value: 800 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 col; attribute float size; varying vec4 v; varying float ro; uniform float uH; void main(){ v=col; ro=float(gl_VertexID)*1.7; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(180.,size*uH*projectionMatrix[1][1]*.5/max(.05,-m.z)); }',
      fragmentShader: `varying vec4 v; varying float ro; void main(){ vec2 q=(gl_PointCoord-.5)*2.; float cs=cos(ro),sn=sin(ro); q=mat2(cs,sn,-sn,cs)*q;
        ${additive ? 'float d=abs(q.x)*1.5+abs(q.y); float f=q.x>0.?(q.y>0.?1.25:.85):(q.y>0.?1.:.6); float a=step(d,.62)*f+max(0.,1.-length(q))*.28;' : 'float an=atan(q.y,q.x), sg=floor(an/1.0472+.5)*1.0472; float d=cos(an-sg)*length(q); float f=.8+.2*step(0.,sin(sg*1.7+1.)); float a=step(d,.86);'}
        gl_FragColor=vec4(v.rgb*${additive ? '1.' : 'f'},v.a*a); if(gl_FragColor.a<.004) discard;
        #include <colorspace_fragment>
      }`,
    }));
    this.o.frustumCulled = false; this.o.renderOrder = order; scene.add(this.o);
  }
  add(x, y, z, vx, vy, vz, life, size, color, o = {}) {
    const q = this.d[this.i]; this.i = (this.i + 1) % this.n;
    Object.assign(q, { x, y, z, vx, vy, vz, a: 0, l: life, s: size, c: color, g: 0, k: 0, grow: 0, al: 1, tw: 0 }, o);
  }
  clear() { this.d.forEach(q => { q.l = 0; }); }
  update(dt) {
    this.d.forEach((q, i) => {
      if (q.a >= q.l) { this.s.array[i] = 0; this.c.array[i * 4 + 3] = 0; return; }
      q.a += dt; const f = Math.exp(-q.k * dt); q.vx *= f; q.vy = q.vy * f - q.g * dt; q.vz *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const k = clamp(1 - q.a / q.l); this.p.setXYZ(i, q.x, q.y, q.z);
      const tw = q.tw ? (R() < q.tw ? 1.8 : 0.35) : 1;
      this.c.setXYZW(i, q.c.r, q.c.g, q.c.b, q.al * Math.min(1, k * 1.8) * tw); this.s.array[i] = q.s * (1 + q.grow * (1 - k));
    });
    this.p.needsUpdate = this.c.needsUpdate = this.s.needsUpdate = true;
  }
}

// ---- конфетти, обрывки петард
export class Bits {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ on: false })); const mat = party({});
    // три вида объёмных кусочков: брусок, призма, осколок
    const box = facet(new THREE.BoxGeometry(1, 1, 0.3)), tri = facet(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 3)), gem = facet(new THREE.OctahedronGeometry(0.62, 0)); tri.rotateX(Math.PI / 2); gem.scale(0.8, 1.1, 0.5);
    this.K = [box, tri, gem].map(g => { const m = new THREE.InstancedMesh(g, mat, Math.ceil(n / 3)); for (let j = 0; j < m.count; j++) { m.setMatrixAt(j, new THREE.Matrix4().makeScale(0, 0, 0)); m.setColorAt(j, COLORS[0]); } m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m; });
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(); this.c = new THREE.Color(); this.clear();
  }
  set(i, M, c) { const m = this.K[i % 3], j = (i / 3) | 0; m.setMatrixAt(j, M); if (c) m.setColorAt(j, c); }
  drop(g) { for (const q of this.d) if (q.on) { q.g = g; q.k = 1.2; q.l = Math.min(q.l, q.a + 1.6); } }      // быстро осыпаться
  clear() { this.M.makeScale(0, 0, 0); for (let i = 0; i < this.n; i++) { this.d[i].on = false; this.set(i, this.M, COLORS[0]); } this.K.forEach(m => { m.instanceMatrix.needsUpdate = true; }); }
  add(x, y, z, vx, vy, vz, w, h, color, o = {}) {
    const q = this.d[this.i]; this.i = (this.i + 1) % this.n;
    Object.assign(q, { on: true, x, y, z, vx, vy, vz, w, h, c: color, a: 0, l: 9, g: 1.1, k: 2.2, rx: R() * TAU, ry: R() * TAU, rz: R() * TAU, wx: (R() - 0.5) * 14, wy: (R() - 0.5) * 9, wz: (R() - 0.5) * 6, f: R() * TAU, fl: 0.12, lit: 1 }, o);
  }
  update(dt) {
    let any = false; for (let i = 0; i < this.n; i++) {
      const q = this.d[i]; if (!q.on) continue; any = true;
      q.a += dt; const f = Math.exp(-q.k * dt); q.vx *= f; q.vz *= f; q.vy = q.vy * f - q.g * dt;
      q.x += (q.vx + Math.sin(q.a * 3 + q.f) * q.fl) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(q.a * 2.3 + q.f) * q.fl * 0.5) * dt; q.rx += q.wx * dt; q.ry += q.wy * dt; q.rz += q.wz * dt;
      const k = clamp((q.l - q.a) * 2); if (k <= 0) q.on = false;
      this.Q.setFromEuler(this.E.set(q.rx, q.ry, q.rz)); this.M.compose(this.P.set(q.x, q.y, q.z), this.Q, this.S.set(q.w * k, q.h * k, Math.min(q.w, q.h) * k)); this.set(i, this.M, this.c.copy(q.c).multiplyScalar(q.lit));
    }
    if (any) this.K.forEach(m => { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
  }
}

// ---- серпантин: лента-спираль, хвост догоняет голову
export class Streamers {
  constructor(scene, n) {
    this.n = n; this.N = 52; this.i = 0; this.d = Array.from({ length: n }, () => ({ a: 1, l: 0 }));
    const V = n * this.N * 2, g = new THREE.BufferGeometry(), idx = [];
    this.p = new THREE.BufferAttribute(new Float32Array(V * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(V * 3), 3); g.setAttribute('position', this.p); g.setAttribute('color', this.c);
    for (let s = 0; s < n; s++) for (let i = 0; i < this.N - 1; i++) { const a = (s * this.N + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false })); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
  }
  drop() { for (const q of this.d) if (q.a < q.l) { q.fall = 0; q.l = Math.min(q.l, q.a + 1.6); } }
  clear() { this.d.forEach(q => { q.l = 0; }); this.p.array.fill(0); this.p.needsUpdate = true; }
  add(o, v, U, color) { const q = this.d[this.i]; this.i = (this.i + 1) % this.n; Object.assign(q, { a: 0, l: 10, fall: -1, o: o.clone(), v: v.clone(), U, c: color, turns: 5.5 + R() * 3, ph: R() * TAU, r: (0.014 + R() * 0.011) * U, w: 0.0115 * U, len: 0.42 + R() * 0.3, sw: R() * TAU, hang: (0.3 + R() * 0.28) * U }); }
  pos(q, a, out) {
    const k = 2.6, e = 1 - Math.exp(-k * a), g = 0.62 * q.U;
    return out.set(q.o.x + q.v.x / k * e + Math.sin(a * 1.3 + q.sw) * 0.02 * q.U * a, q.o.y + q.v.y / k * e - g / k * (a - e / k), q.o.z + q.v.z / k * e);
  }
  update(dt) {
    const A = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    this.d.forEach((q, s) => {
      const base = s * this.N * 2; if (q.a >= q.l) { if (q.l) { for (let i = 0; i < this.N * 2; i++) this.p.setXYZ(base + i, 0, -999, 0); q.l = 0; q.a = 1; } return; }
      q.a += dt; if (q.fall >= 0) q.fall += dt; const fy = q.fall > 0 ? 1.9 * q.U * q.fall * q.fall : 0;
      for (let i = 0; i < this.N; i++) {
        const f = i / (this.N - 1), a = Math.max(0, q.a - f * q.len), h = q.hang * ss(0.25, 1.8, a); this.pos(q, a, A); this.pos(q, a + 0.02, B); T.copy(B).sub(A); T.y -= h * 0.12; A.y += f * h - fy; A.x += Math.sin(f * 4.5 + q.a * 1.7 + q.sw) * 0.09 * h; if (T.lengthSq() < 1e-10) T.set(0, 1, 0); T.normalize();
        X.crossVectors(T, Z).normalize(); Y.crossVectors(T, X); const th = f * q.turns * TAU + q.ph + q.a * 1.6, r = q.r * ss(0, 0.5, a), cx = Math.cos(th), sx = Math.sin(th);
        A.addScaledVector(X, cx * r).addScaledVector(Y, sx * r);
        const w = q.w * 0.5; this.p.setXYZ(base + i * 2, A.x + T.x * w, A.y + T.y * w, A.z + T.z * w); this.p.setXYZ(base + i * 2 + 1, A.x - T.x * w, A.y - T.y * w, A.z - T.z * w);
        const li = [0.5, 0.72, 0.9, 1.08][Math.min(3, (2 + 2 * sx) | 0)]; for (const e of [0, 1]) this.c.setXYZ(base + i * 2 + e, q.c.r * li, q.c.g * li, q.c.b * li);
      }
    });
    this.p.needsUpdate = this.c.needsUpdate = true;
  }
}

// ---- лучи за подарком
export class Rays {
  constructor(scene) {
    this.u = { t: { value: 0 }, k: { value: 0 }, f: { value: 0 }, low: { value: 1 }, co: { value: 1 } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p; varying float wy; void main(){ p=uv*2.-1.; wy=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; varying float wy; uniform float t,k,f,low,co;
        float ray(float a,float s,float w){ return .5+.5*cos(a*s+w); }
        void main(){ float r=length(p), a=atan(p.y,p.x);
          float n1=ray(a,7.,t*.31)*ray(a,11.,-t*.23+1.7), n2=ray(a,17.,t*.19+.6)*ray(a,5.,-t*.27), n3=ray(a,29.,t*.4)*ray(a,13.,t*.21+2.);
          float b=max(0.,pow(n1,1.6)*1.35+pow(n2,2.)*1.+pow(n3,3.)*.6-.1);
          b=mix(b,floor(b*5.+.5)/5.,.55); float reach=mix(.12,1.,k); float fall=pow(max(0.,1.-r/reach),1.75);
          float core=exp(-r*r*30.)*.9+exp(-r*r*6.)*.22;
          vec3 c=mix(vec3(1.,.33,.035),vec3(1.,.60,.17),clamp(fall*1.1,0.,1.))*b*fall*1.35+vec3(1.,.62,.22)*core*co;
          c*=k*(1.+f*1.6); c=1.-exp(-c*1.1); c*=mix(1.,smoothstep(0.,.34,wy),low);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    })); this.m.renderOrder = 1; this.m.visible = false; scene.add(this.m);
    // отсвет на полу вокруг подарка
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 p; uniform float k; void main(){ float r=length(p); float a=pow(max(0.,1.-r),2.2); gl_FragColor=vec4(vec3(1.,.62,.24)*a*k,1.);
      #include <colorspace_fragment>
    }` })); this.pool.rotation.x = -Math.PI / 2; this.pool.renderOrder = 1; this.pool.visible = false;
  }
}

// ---- хлопушки и петарды: гранёные, с тем же ступенчатым светом
const face = (g, fn) => paint(facet(g), fn), pal = [0xc9302f, 0xe9b93c, 0x2f66a3, 0xf2ead8].map(c => new THREE.Color(c));
export class Popper {
  constructor(scene, flip) {
    const g = this.g = new THREE.Group(); this.flip = flip; const m = party({ vertexColors: true, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(face(new THREE.CylinderGeometry(0.054, 0.014, 0.19, 10, 5, true), (c, p) => { const a = Math.floor((Math.atan2(p.z, p.x) / TAU + 1) * 10), h = Math.floor(p.y / 0.19 * 5 + 2.5); c.copy(pal[(a + h) % 4 === 3 ? 3 : (a + h) % 4]); }), m); cone.position.y = 0.095; g.add(cone);
    const rim = new THREE.Mesh(face(new THREE.TorusGeometry(0.054, 0.0075, 5, 10), c => c.copy(pal[1])), m); rim.rotation.x = Math.PI / 2; rim.position.y = 0.19; g.add(rim);
    this.lid = new THREE.Mesh(face(new THREE.ConeGeometry(0.052, 0.014, 10), c => c.copy(pal[3])), m); this.lid.position.y = 0.193; g.add(this.lid);
    const cord = new THREE.Mesh(face(new THREE.CylinderGeometry(0.0022, 0.0022, 0.06, 4), c => c.copy(pal[3])), m); cord.position.y = -0.03; g.add(cord); const knot = new THREE.Mesh(face(new THREE.OctahedronGeometry(0.008), c => c.copy(pal[1])), m); knot.position.y = -0.062; g.add(knot);
    g.visible = false; scene.add(g);
  }
}
export class Cracker {
  constructor(scene) {
    const g = this.g = new THREE.Group(), m = party({ vertexColors: true }), add = (geo, c, x = 0, y = 0) => { const o = new THREE.Mesh(face(geo, k => k.copy(c)), m); o.position.set(x, y, 0); g.add(o); return o; };
    add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.085, 7), pal[0]); for (const y of [-0.036, 0, 0.036]) add(new THREE.CylinderGeometry(0.0144, 0.0144, y ? 0.01 : 0.016, 7), y ? pal[1] : pal[3], 0, y);
    add(new THREE.CylinderGeometry(0.0018, 0.0018, 0.035, 4), pal[3], 0.004, 0.058).rotation.z = -0.35; this.tip = new THREE.Object3D(); this.tip.position.set(0.01, 0.076, 0); g.add(this.tip); g.visible = false; scene.add(g);
  }
}
