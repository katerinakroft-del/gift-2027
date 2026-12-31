import * as THREE from 'three';
import { clamp, ss, TAU } from './util.js';
import { party, facet, paint } from './style.js';

const R = Math.random;
export const COLORS = [0xc61212, 0xf4c52f, 0x1f5fae, 0x37aee6, 0x55a63f, 0xffffff, 0xff7a2f].map(c => new THREE.Color(c));

// ---- золотые искорки вокруг коробки
export class Points {
  constructor(scene, n, order) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ a: 1, l: 0 }));
    const g = new THREE.BufferGeometry();
    this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.s = new THREE.BufferAttribute(new Float32Array(n), 1);
    g.setAttribute('position', this.p); g.setAttribute('col', this.c); g.setAttribute('size', this.s);
    this.u = { uH: { value: 800 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 col; attribute float size; varying vec4 v; varying float ro; uniform float uH; void main(){ v=col; ro=float(gl_VertexID)*1.7; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(180.,size*uH*projectionMatrix[1][1]*.5/max(.05,-m.z)); }',
      fragmentShader: `varying vec4 v; varying float ro; void main(){ vec2 q=(gl_PointCoord-.5)*2.; float cs=cos(ro),sn=sin(ro); q=mat2(cs,sn,-sn,cs)*q;
        float d=abs(q.x)*1.5+abs(q.y); float f=q.x>0.?(q.y>0.?1.25:.85):(q.y>0.?1.:.6); float a=step(d,.62)*f+max(0.,1.-length(q))*.28;
        gl_FragColor=vec4(v.rgb,v.a*a); if(gl_FragColor.a<.004) discard;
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

// ---- конфетти
export class Bits {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ on: false })); const mat = party({});
    // три вида объёмных кусочков: брусок, призма, осколок
    const box = facet(new THREE.BoxGeometry(1, 1, 0.3)), tri = facet(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 3)), gem = facet(new THREE.OctahedronGeometry(0.62, 0)); tri.rotateX(Math.PI / 2); gem.scale(0.8, 1.1, 0.5);
    this.K = [box, tri, gem].map(g => { const m = new THREE.InstancedMesh(g, mat, Math.ceil(n / 3)); for (let j = 0; j < m.count; j++) { m.setMatrixAt(j, new THREE.Matrix4().makeScale(0, 0, 0)); m.setColorAt(j, COLORS[0]); } m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m; });
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(); this.clear();
  }
  set(i, M, c) { const m = this.K[i % 3], j = (i / 3) | 0; m.setMatrixAt(j, M); if (c) m.setColorAt(j, c); }
  drop(g) { for (const q of this.d) if (q.on) { q.g = g; q.k = 1.2; q.l = Math.min(q.l, q.a + 1.6); } }      // быстро осыпаться
  clear() { this.M.makeScale(0, 0, 0); for (let i = 0; i < this.n; i++) { this.d[i].on = false; this.set(i, this.M, COLORS[0]); } this.K.forEach(m => { m.instanceMatrix.needsUpdate = true; }); }
  add(x, y, z, vx, vy, vz, w, h, color, o = {}) {
    const q = this.d[this.i]; this.i = (this.i + 1) % this.n;
    Object.assign(q, { on: true, x, y, z, vx, vy, vz, w, h, c: color, a: 0, l: 9, g: 1.1, k: 2.2, rx: R() * TAU, ry: R() * TAU, rz: R() * TAU, wx: (R() - 0.5) * 14, wy: (R() - 0.5) * 9, wz: (R() - 0.5) * 6, f: R() * TAU, fl: 0.12, lies: false }, o);
  }
  // ground(x, z) — высота, на которой кусочек ложится плашмя и остаётся
  update(dt, ground) {
    let any = false; for (let i = 0; i < this.n; i++) {
      const q = this.d[i]; if (!q.on || q.lies) continue; any = true;
      q.a += dt; const f = Math.exp(-q.k * dt); q.vx *= f; q.vz *= f; q.vy = q.vy * f - q.g * dt;
      q.x += (q.vx + Math.sin(q.a * 3 + q.f) * q.fl) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(q.a * 2.3 + q.f) * q.fl * 0.5) * dt; q.rx += q.wx * dt; q.ry += q.wy * dt; q.rz += q.wz * dt;
      if (ground && q.vy < 0) { const y = ground(q.x, q.z) + q.h * 0.16 + 0.003; if (q.y < y) { q.y = y; q.rx = Math.PI / 2; q.ry = 0; q.lies = true; } }
      const k = clamp((q.l - q.a) * 2); if (k <= 0) q.on = false;
      this.Q.setFromEuler(this.E.set(q.rx, q.ry, q.rz)); this.M.compose(this.P.set(q.x, q.y, q.z), this.Q, this.S.set(q.w * k, q.h * k, Math.min(q.w, q.h) * k)); this.set(i, this.M, q.c);
    }
    if (any) this.K.forEach(m => { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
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
