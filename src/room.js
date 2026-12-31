// Комната: пол, окно, ковры, кресло, тумба с неваляшкой и фотоаппаратом.
import * as THREE from 'three';
import { rng, lerp, clamp, ss, TAU, noise2 } from './util.js';
import { toon, paint, facet } from './style.js';
import { V, C, Kit, chamfer, canvasTex, tris, bare } from './build.js';
import { wallCarpet, floorCarpet } from './carpet.js';
import { buildTree, lights, TREE } from './tree.js';
import { buildPresents, SEAT, BOX, TURN } from './presents.js';
import { Sitter, Sleeper, Watcher } from './cat.js';

const WALL = -2.86, wood = [0x8a5330, 0x7a4728, 0x955c36], darkWood = [0x5e3420, 0x6b3d25, 0x523020];
export const DOLL = V(1.04, 0.6535, -2.2), CHAIR = V(0.2, 0.012, -1.74), CAT = V(1.395, 0.6535, -2.235);

function doll(kit) {                                 // начало координат — точка касания опоры
  const red = (c, p, n) => { const d = n.dot(V(0.35, 0.75, 0.55).normalize()); c.set(d > 0.95 ? 0xffb59a : d > 0.55 ? 0xe0402a : d > -0.2 ? 0xc22a1c : 0x8e1a14); }, ivory = [0xf0e2bd, 0xe8d8ae, 0xf5e9c9];
  kit.add(new THREE.IcosahedronGeometry(0.115, 3), red, [0, 0.115, 0], undefined, 1, 0.04); kit.add(new THREE.IcosahedronGeometry(0.086, 3), ivory, [0, 0.292, 0], undefined, 1, 0.03);
  for (const s of [1, -1]) kit.add(new THREE.IcosahedronGeometry(0.031, 1), ivory, [s * 0.088, 0.212, 0.022], undefined, 1, 0.03); kit.add(new THREE.TorusGeometry(0.05, 0.012, 5, 14), 0xf5e9c9, [0, 0.217, 0], [Math.PI / 2, 0, 0], 1, 0.03);
}
function face(g, W) {
  const s = W / 200, O = (c, x, y, r, q = r, n = 18) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const t = i / n * TAU; g.lineTo((x + Math.cos(t) * r) * s, (y + Math.sin(t) * q) * s); } g.closePath(); g.fill(); }, k = '#2a1a14';
  g.clearRect(0, 0, W, W); O('#d9a441', 100, 100, 96); O('#f7d9b4', 100, 103, 84); g.fillStyle = '#7a4320'; g.beginPath(); [[22, 78], [34, 46], [62, 24], [100, 17], [138, 24], [166, 46], [178, 78], [150, 56], [128, 62], [104, 46], [86, 62], [58, 54]].forEach(p => g.lineTo(p[0] * s, p[1] * s)); g.closePath(); g.fill();
  for (const e of [-1, 1]) { const x = 100 + e * 34; O(k, x, 98, 19, 22); O('#ffffff', x, 100, 16, 18); O('#3b7fa6', x, 102, 12, 14); O(k, x, 103, 7, 9); O('#ffffff', x - 4, 96, 4); g.strokeStyle = k; g.lineWidth = 3.4 * s; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo((x + i * 11 + e * 2) * s, (80 + Math.abs(i) * 4) * s); g.lineTo((x + i * 16 + e * 5) * s, (68 + Math.abs(i) * 5) * s); g.stroke(); } O('#ee9c85', 100 + e * 58, 130, 14, 11); }
  g.fillStyle = '#c42a22'; g.beginPath(); [[84, 143], [94, 139], [100, 142], [106, 139], [116, 143], [108, 152], [100, 155], [92, 152]].forEach(p => g.lineTo(p[0] * s, p[1] * s)); g.closePath(); g.fill(); O('#e6b48c', 100, 125, 4, 3);
}
function armchair(k) {                               // сиденье смотрит в +z
  const red = [0xb81c20, 0xc4252a, 0xa9171c], dk = [0x8f1418, 0x9c181c];
  k.add(chamfer(0.56, 0.13, 0.56, 0.03), red, [0, 0.4, 0.03], [0.07, 0, 0]); k.add(chamfer(0.55, 0.58, 0.12, 0.035), red, [0, 0.71, -0.275], [-0.2, 0, 0]); k.add(chamfer(0.6, 0.075, 0.6, 0.012), dk, [0, 0.297, 0], [0.05, 0, 0]);
  for (const s of [1, -1]) {
    k.add(chamfer(0.05, 0.25, 0.5, 0.014), dk, [s * 0.316, 0.455, 0.0]); k.add(chamfer(0.066, 0.03, 0.64, 0.01), [0xb8753c, 0xc48248, 0xa96a35], [s * 0.318, 0.597, 0.02], [-0.03, 0, 0]);
    k.add(new THREE.CylinderGeometry(0.026, 0.013, 0.31, 7), wood, [s * 0.262, 0.146, 0.25], [-0.13, 0, s * 0.1]); k.add(new THREE.CylinderGeometry(0.026, 0.013, 0.31, 7), wood, [s * 0.262, 0.146, -0.23], [0.2, 0, s * 0.1]);
  }
}
function cabinet(k) {
  k.add(chamfer(1.02, 0.4, 0.42, 0.012), darkWood, [0, 0.42, 0]); k.add(chamfer(1.08, 0.03, 0.46, 0.008), [0x7a4a2c, 0x855231], [0, 0.638, 0]);
  for (let i = 0; i < 2; i++) { const x = i ? 0.255 : -0.255; k.add(chamfer(0.485, 0.35, 0.02, 0.006), [0x6f4128, 0x7a4a2e, 0x643a23], [x, 0.42, 0.215]); k.add(chamfer(0.12, 0.016, 0.018, 0.004), 0xc99a55, [x, 0.53, 0.236]); }
  for (const x of [-0.42, 0.42]) for (const z of [-0.15, 0.15]) k.add(new THREE.CylinderGeometry(0.024, 0.012, 0.225, 7), wood, [x, 0.111, z], [z > 0 ? -0.1 : 0.1, 0, x > 0 ? 0.12 : -0.12]);
}
function photocam(k) {                               // плёночный фотоаппарат
  const bl = [0x1c1b1d, 0x252427, 0x17161a], si = [0xb9b6ad, 0xa5a29a, 0xcac7bd];
  k.add(chamfer(0.148, 0.062, 0.042, 0.008), bl, [0, 0.033, 0]); k.add(chamfer(0.15, 0.024, 0.044, 0.006), si, [0, 0.075, 0]); k.add(chamfer(0.05, 0.02, 0.036, 0.005), si, [0, 0.096, 0]); k.add(new THREE.CylinderGeometry(0.029, 0.031, 0.03, 12), si, [0, 0.043, 0.035], [Math.PI / 2, 0, 0]); k.add(new THREE.CylinderGeometry(0.024, 0.026, 0.018, 12), bl, [0, 0.043, 0.058], [Math.PI / 2, 0, 0]);
  k.add(new THREE.CylinderGeometry(0.017, 0.017, 0.004, 10), [0x6f8fb0, 0x8fb0c8], [0, 0.043, 0.068], [Math.PI / 2, 0, 0]); for (const x of [-0.052, 0.054]) k.add(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 9), si, [x, 0.093, 0]); k.add(chamfer(0.024, 0.011, 0.004, 0.002), 0x5a7288, [0, 0.096, 0.019]);
}

export function buildRoom(scene, lite) {
  const r = rng(5), dimU = { value: 0 }, G = new THREE.Group(); scene.add(G); const k = new Kit(r), T = V();
  const chairM = new THREE.Matrix4().makeRotationY(-0.12).setPosition(CHAIR);
  // пол: доски разной длины, между ними тёмные щели
  const pl = [0x655040, 0x5e4a3a, 0x695443, 0x584537, 0x624d3d]; for (let i = 0, z = WALL; z < 5.2; i++, z += 0.145) { let x = -3.3 - r() * 1.6; while (x < 3.7) { const L = 1.3 + r() * 1.1; k.add(new THREE.PlaneGeometry(L - 0.006, 0.139, 3, 1), C(pl[(r() * 5) | 0]).multiplyScalar(0.95 + r() * 0.1), [x + L / 2, 0, z + 0.07], [-Math.PI / 2, 0, 0], 1, 0.05); x += L; } }
  k.add(new THREE.PlaneGeometry(9, 9), 0x1d1410, [0, -0.004, 1], [-Math.PI / 2, 0, 0]);
  // окно во всю стену и боковые стены
  // тёмное стекло: ночь снаружи и слабые отсветы гирлянд
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 3.3), new THREE.ShaderMaterial({ uniforms: { d: dimU }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float d; float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } void main(){ float y=(p.y+1.65)/3.3; vec3 c=mix(vec3(.030,.040,.062),vec3(.012,.018,.034),y); vec2 q=(p+vec2(3.35,1.65))/1.1; float dg=fract(p.x*.55+p.y*.9); c+=vec3(.030,.032,.036)*(smoothstep(.30,.31,dg)*(1.-smoothstep(.46,.47,dg))+.6*smoothstep(.52,.53,dg)*(1.-smoothstep(.56,.57,dg)))*(1.-y*.5);
      vec2 g=p*vec2(6.,5.), id=floor(g), f=fract(g)-.5; float s=h(id); f-=(vec2(h(id+3.),h(id+7.))-.5)*.6; c+=vec3(1.,.62,.28)*step(.86,s)*(.2*pow(max(0.,1.-length(f)*2.6),3.))*smoothstep(.95,.1,y); gl_FragColor=vec4(c*(1.-d*.35),1.);
      #include <colorspace_fragment>
    }` })); glass.position.set(0, 1.65, WALL); G.add(glass);
  const fr = [0x4a3a30, 0x54433a, 0x413229]; for (let i = 0; i < 7; i++) k.add(chamfer(0.06, 3.3, 0.07, 0.01), fr, [-3.3 + i * 1.1, 1.65, WALL + 0.02]); k.add(chamfer(6.7, 0.07, 0.075, 0.01), fr, [0, 2.75, WALL + 0.02]); k.add(chamfer(6.7, 0.12, 0.09, 0.012), fr, [0, 0.06, WALL + 0.03]);
  for (const s of [1, -1]) k.add(new THREE.PlaneGeometry(8.2, 3.3), 0x7a6352, [s * 3.3, 1.65, WALL + 4.1], [0, -s * Math.PI / 2, 0], 1, 0.05), k.add(chamfer(0.02, 0.1, 8.2, 0.006), fr, [s * 3.285, 0.05, WALL + 4.1]);
  k.add(new THREE.PlaneGeometry(6.7, 8.2), 0x5c4c41, [0, 3.3, WALL + 4.1], [Math.PI / 2, 0, 0]);
  k.add(chamfer(1.5, 0.36, 0.07, 0.01), [0xa39c90, 0x98917f], [1.95, 0.35, WALL + 0.13]); for (let i = 0; i < 24; i++) k.add(chamfer(0.045, 0.3, 0.012, 0.003), [0xb5ae9f, 0xaaa394], [1.245 + i * 0.0615, 0.35, WALL + 0.17], undefined, 1, 0.04);
  k.at(new THREE.Matrix4().copy(chairM)); armchair(k); k.at(new THREE.Matrix4().makeRotationY(-0.06).setPosition(1.34, 0, -2.2)); cabinet(k); k.at(new THREE.Matrix4().makeRotationY(0.32).setPosition(1.74, 0.654, -2.12)); photocam(k); k.at(new THREE.Matrix4());
  const base = k.mesh(toon({ vertexColors: true }, { size: 0.6, k: 0.22 })); G.add(base);

  // ковёр на стене: лёгкие волны, верёвка с петлями не нужна — висит на кромке рамы
  const CW = 3.0, CH = 2.0, cg = facet(new THREE.PlaneGeometry(CW, CH, 22, 12)), p = cg.attributes.position, wave = (x, y) => 0.012 * Math.sin(x * 4.2 + 1) * lerp(0.35, 1, clamp(0.5 - y / CH)) + 0.006 * Math.sin(x * 9 + y * 2); for (let i = 0; i < p.count; i++) p.setZ(i, wave(p.getX(i), p.getY(i))); cg.deleteAttribute('normal'); cg.computeVertexNormals();
  const wall = new THREE.Mesh(cg, toon({ map: canvasTex(lite ? 1280 : 1920, lite ? 853 : 1280, wallCarpet) }, { size: 0.5, k: 0.16 })); wall.position.set(0.78, 1.98, WALL + 0.1); wall.receiveShadow = true; G.add(wall);
  const back = new THREE.Mesh(cg, toon({ color: 0x3a1a14, side: THREE.BackSide })); back.position.copy(wall.position); G.add(back);
  k.add(new THREE.CylinderGeometry(0.014, 0.014, 3.12, 6), 0x3a2c25, [0.78, 2.985, WALL + 0.1], [0, 0, Math.PI / 2]); const rod = k.mesh(toon({ vertexColors: true })); G.add(rod);
  const RW = 2.9, RH = 1.95, rg = facet(new THREE.PlaneGeometry(RW, RH, 16, 10)), rug = new THREE.Mesh(rg, toon({ color: 0xd2ccc4, map: canvasTex(lite ? 1180 : 1770, lite ? 800 : 1200, floorCarpet) }, { size: 0.5, k: 0.16 })); rug.rotation.set(-Math.PI / 2, 0, -0.05); rug.position.set(1.16, 0.0125, -1.02); rug.receiveShadow = true; G.add(rug);
  const edge = new THREE.Mesh(paint(facet(bare(new THREE.BoxGeometry(RW - 0.004, 0.012, RH - 0.004))), c => c.set(0x6e1016)), toon({ vertexColors: true })); edge.rotation.y = -0.05; edge.rotation.set(0, -0.05, 0); edge.position.set(1.16, 0.006, -1.02); edge.receiveShadow = true; G.add(edge);

  // неваляшка — отдельно, она качается
  doll(k); const D = new THREE.Group(), dm = k.mesh(toon({ vertexColors: true }, { size: 0.3, k: 0.08, rim: 0.12 })); D.add(dm); const fg = new THREE.SphereGeometry(0.0872, 20, 16, Math.PI / 2 - 0.92, 1.84, Math.PI / 2 - 0.92, 1.84), fuv = fg.attributes.uv, fp = fg.attributes.position; for (let i = 0; i < fuv.count; i++) fuv.setXY(i, 0.5 + fp.getX(i) / 0.0872 / 1.6, 0.5 + fp.getY(i) / 0.0872 / 1.6);
  const fm = new THREE.Mesh(fg, toon({ map: canvasTex(256, 256, face), transparent: true, alphaTest: 0.5 }, { size: 0.3, k: 0.05 })); fm.position.y = 0.292; fm.rotation.x = -0.05; D.add(fm); D.position.copy(DOLL); D.rotation.y = 0.09; const Dq = D.quaternion.clone(); G.add(D);
const cat = new Sitter(G, rng(64), DOLL, Dq, CAT, -0.98), nap = new Sleeper(G, rng(12), chairM.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.4, 0.03)).multiply(new THREE.Matrix4().makeRotationX(0.07)).multiply(new THREE.Matrix4().makeTranslation(0, 0.0653, 0.03)).multiply(new THREE.Matrix4().makeRotationY(0.95)));

  const tree = buildTree(G, lite, dimU), presents = buildPresents(G), under = p => p.clone().applyAxisAngle(V(0, 1, 0), TURN).add(BOX).sub(TREE), guard = new Watcher(tree.G, rng(47), under(SEAT.at), SEAT.yaw + TURN, tree.low(under(SEAT.ball), 0.043, { value: 0 }));
  // светодиодные нити у окна и на полу
  const wires = [], add = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts); for (let i = 0; i < n; i++) wires.push(c.getPointAt((i + 0.5) / n)); k.add(new THREE.TubeGeometry(c, n * 2, 0.0025, 3), 0x3b2c1c); };
  for (const [x, y0, n] of [[2.52, 0.75, 34], [2.86, 0.4, 38], [3.12, 0.3, 40]]) add(Array.from({ length: 12 }, (_, i) => V(x + Math.sin(i * 1.7 + x * 5) * 0.035, lerp(3.2, y0, i / 11), WALL + 0.14 + (x < 2.6 ? 0.0 : 0) + Math.cos(i * 2.1) * 0.012)), n);
  add(Array.from({ length: 11 }, (_, i) => V(1.12 + i * 0.03 + Math.sin(i * 1.9) * 0.1, 0.028, WALL + 0.36 + Math.cos(i * 1.3) * 0.09)), 24); const wm = k.mesh(toon({ vertexColors: true })); G.add(wm);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires.flatMap(v => v.toArray()), 3)); wg.setAttribute('sd', new THREE.Float32BufferAttribute(wires.map(() => r()), 1)); const wl = lights(dimU, 0.95), wp = new THREE.Points(wg, wl.mat); wp.renderOrder = 2; G.add(wp);

  // свет: тёплая лампа из глубины комнаты, мягкая заливка, жар от ёлки
  const hemi = new THREE.HemisphereLight(0xffdcb4, 0x7a5a48, 1.9); scene.add(hemi);
  const key = new THREE.SpotLight(0xffd3a0, 62, 12, 0.82, 0.75, 1.6); key.position.set(1.5, 3.1, 2.9); key.target.position.set(-0.1, 0.5, -1.5); key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.camera.near = 1; key.shadow.camera.far = 9; key.shadow.bias = -0.0009; key.shadow.normalBias = 0.012; key.shadow.radius = 3; scene.add(key, key.target);
  const glow = new THREE.PointLight(0xffb866, 4.2, 4.5, 1.5); glow.position.set(TREE.x + 0.75, 1.15, TREE.z + 1.45); scene.add(glow); const low = new THREE.PointLight(0xffb866, 1.1, 1.9, 1.4); low.position.set(TREE.x - 0.75, 0.5, TREE.z + 1.55); scene.add(low);
  const side = new THREE.PointLight(0xffc98a, 2.2, 3.4, 1.5); side.position.set(2.35, 1.5, -1.0); scene.add(side);

  let a = 0, w = 0; const ax = V(0, 0, 1), q = new THREE.Quaternion();
  return {
    G, tree, presents, key, solid: [base, wall, rod, rug, edge, dm, wm, ...tree.solid],
    setH(h) { tree.u.uH.value = wl.mat.uniforms.uH.value = h; },
    fade(k) { tree.u.fade.value = wl.mat.uniforms.fade.value = k; },
    setDim(d) { dimU.value = d; const m = Math.pow(1 - d, 1.25); hemi.intensity = lerp(0.3, 1.9, m); key.intensity = lerp(5, 74, m); glow.intensity = lerp(1.5, 4.2, m); side.intensity = lerp(0.3, 2.2, m); low.intensity = 1.1; },
    still() { a = w = 0; cat.reset(); guard.reset(); }, cat, nap, guard, get sway() { return [a, w]; },
    // неваляшка — затухающий маятник; наклон вокруг точки касания с перекатом
    update(clock, dt, free) { tree.u.t.value = wl.mat.uniforms.t.value = clock; for (let i = 0; i < 4; i++) { const h = dt / 4; w += (-46 * a - 0.75 * w) * h; a += w * h; } const push = cat.update(dt, a, w, free); w += push; nap.update(dt); const toy = guard.update(dt, free); a = clamp(a, -0.5, 0.5); q.setFromAxisAngle(ax, a); D.quaternion.copy(Dq).multiply(q); D.position.copy(DOLL).add(T.set((Math.sin(a) - a) * 0.115, (1 - Math.cos(a)) * 0.115, 0).applyQuaternion(Dq)); return { push, toy, doll: Math.abs(w) > 0.02 || Math.abs(a) > 0.002 || cat.u >= 0 }; },
  };
}
