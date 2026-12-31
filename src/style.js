// Полигональная «живописная» манера: плоские грани, ступенчатый свет, фактура мазков.
import * as THREE from 'three';
import { lerp } from './util.js';

const N = 64, d = new Uint8Array(N * 4);
for (let i = 0; i < N; i++) {                   // тень → полутон → свет, с мягкими краями ступеней
  const x = i / (N - 1), s = (a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const v = 0.03 + 0.37 * s(0.5, 0.57) + 0.34 * s(0.68, 0.75) + 0.26 * s(0.84, 0.92); d.set([v * 255, v * 255, v * 255, 255], i * 4);
}
const ramp = new THREE.DataTexture(d, N, 1); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
export const brush = { value: null };
export function setBrush(img) { const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; brush.value = t; }

// size — размер одного повтора фактуры в метрах, k — её сила, top — проекция только сверху
export function toon(o = {}, { size = 1, k = 0.3, top = false, rim = 0, stage = null } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, ...o });
  m.customProgramCacheKey = () => `t${size}|${k}|${top}|${rim}|${!!stage}`;
  m.onBeforeCompile = s => {
    s.uniforms.uBrush = brush; if (stage) s.uniforms.uStage = stage;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBr;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 an=abs(normal), bp=position*${(1 / size).toFixed(3)}; vBr=${top ? 'bp.xz' : 'an.y>an.x&&an.y>an.z?bp.xz:(an.x>an.z?bp.zy:bp.xy)'}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBr; uniform sampler2D uBrush;' + (stage ? '\nuniform float uStage;' : ''))
      .replace('#include <emissivemap_fragment>', stage ? '#include <emissivemap_fragment>\n { float sl=dot(normal,normalize(vec3(-.42,.58,.70))); totalEmissiveRadiance+=diffuseColor.rgb*uStage*(.42+.24*smoothstep(.10,.18,sl)+.22*smoothstep(.45,.53,sl)+.22*smoothstep(.76,.84,sl)); }' : '#include <emissivemap_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>\n float br=texture2D(uBrush,vBr).r-.5; diffuseColor.rgb*=1.+br*${k.toFixed(3)}*2.;`)
      .replace('#include <opaque_fragment>', rim ? `outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.5)*${rim.toFixed(2)}*smoothstep(.62,.95,1.-abs(dot(normalize(vNormal),normalize(vViewPosition))));\n#include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  return m;
}

// отдельная нормаль на каждую грань; soft — доля исходной гладкой нормали
export function facet(g, soft = 0) {
  const f = g.index ? g.toNonIndexed() : g, old = soft ? f.attributes.normal.clone() : null; f.deleteAttribute('normal'); f.computeVertexNormals();
  if (old) { const n = f.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { a.fromBufferAttribute(n, i); b.fromBufferAttribute(old, i).normalize(); a.lerp(b, soft).normalize(); n.setXYZ(i, a.x, a.y, a.z); } }
  return f;
}
export function paint(geo, fn) {                 // цвет по граням: fn(цвет, центр грани, нормаль, номер)
  const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3), col = new THREE.Color(), q = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    q.set((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3); w.fromBufferAttribute(n, i);
    fn(col, q, w, i / 3); for (let k = 0; k < 3; k++) col.toArray(c, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
// меховая опушка вдоль ломаной: кольца разной толщины дают клочья
export function furRing(R, r, i, j, rnd) { const a = j / R * Math.PI * 2 + i * 0.9, k = r * (((i + j) & 1) ? 1.28 : 0.74) * lerp(0.82, 1.18, rnd); return [Math.cos(a) * k, Math.sin(a) * k]; }

// материал праздника: свой свет по граням, не зависит от темноты вокруг
const one = { value: 1 };
export const party = (o = {}, p = {}) => toon({ toneMapped: false, fog: false, ...o }, { size: 0.2, k: 0.14, stage: one, ...p });
