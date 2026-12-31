import * as THREE from 'three';
import { track, lerp, clamp, ss, TAU } from './util.js';
import { setBrush } from './style.js';
import { buildRoom } from './room.js';
import { TREE } from './tree.js';
import { Gift, BW, BD, BH } from './gift.js';
import { Calendar, PW, PH, COUNT } from './calendar.js';
import { Points, Bits, Streamers, Rays, Popper, Cracker, COLORS } from './fx.js';
import { Sound } from './audio.js';
import { unlock, page } from './data.js';
import { initSave } from './save.js';

const $ = s => document.querySelector(s), R = Math.random, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), body = document.body;
const snd = new Sound(), store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* без хранилища */ } } };

async function picture(i) {                          // декодированная страница для видеокарты
  const b = await page(i); if (window.createImageBitmap) try { return await createImageBitmap(b); } catch { /* старые браузеры */ }
  const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); return im;
}

function boot(cover) {
  const canvas = $('#c'), lite = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x17100c);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.05, 30), room = buildRoom(scene, lite);
  const BOX = V(TREE.x + 0.12, 0, TREE.z + 1.0), TURN = 0.24, gift = new Gift(scene); gift.g.position.copy(BOX).setY(0.0006); gift.g.rotation.y = TURN;
  const cal = new Calendar(); scene.add(cal.g);
  // всё праздничное живёт в системе координат последнего положения камеры
  const G = new THREE.Group(); scene.add(G); const rays = new Rays(G), near = new Rays(G), sparks = new Points(G, lite ? 900 : 1500, true, 5), puffs = new Points(G, 260, false, 4), bits = new Bits(G, lite ? 520 : 850), ribbons = new Streamers(G, lite ? 14 : 20);
  scene.add(rays.pool); rays.pool.position.copy(BOX).setY(0.0004); rays.pool.scale.set(2.1, 1.7, 1); const poppers = [new Popper(G, 1), new Popper(G, -1)], crackers = Array.from({ length: 6 }, () => ({ o: new Cracker(G), a: -1 }));

  // ---------- размеры и подгонка кадра
  let W = 1, H = 1, asp = 1, dpr = Math.min(devicePixelRatio || 1, 2), top = Math.min(devicePixelRatio || 1, 3); const rad = THREE.MathUtils.degToRad, K = { C: V(), look: V(), cam: V(), L: 0, T: 0, w: 1, h: 1 };
  const vfov = base => { const v = rad(base), h = v * 0.82; return Math.min(rad(78), 2 * Math.atan(Math.tan(v / 2) * asp) < h ? 2 * Math.atan(Math.tan(h / 2) / asp) : v); };
  const setFov = b => { cam.fov = THREE.MathUtils.radToDeg(vfov(b)); };
  const fit = (hw, hh, base) => { const t = Math.tan(vfov(base) / 2); return Math.max(hh / t, hw / (t * asp)); };
  function layout() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; asp = W / H; cam.aspect = asp; renderer.setPixelRatio(view ? top : dpr); renderer.setSize(W, H, false); const px = H * renderer.getPixelRatio(); sparks.u.uH.value = puffs.u.uH.value = px; room.setH(px);
    K.look.copy(BOX).add(V(0, asp > 1 ? 0.2 : 0.24, 0)); K.cam.copy(V(0.1, 0.26, 1).normalize()).multiplyScalar(fit(0.3, 0.33, 38) + 0.24).add(K.look); cam.position.copy(K.cam); cam.up.set(0, 1, 0); cam.lookAt(K.look); G.position.copy(K.cam); G.quaternion.copy(cam.quaternion); G.updateMatrixWorld(true);
    // лист занимает место между верхним краем и кнопками
    const bar = $('#bar').getBoundingClientRect().height || 120, side = asp > 1 ? 26 : 10, t0 = asp > 1 ? (H < 460 ? 10 : 22) : 54, ph = Math.max(120, H - bar - t0 - (H < 460 ? 4 : 14)), pw = Math.min(W - 2 * side, ph * PW / (PH + 0.008), 1640), tn = Math.tan(vfov(38) / 2);
    K.bar = bar; K.cd = PW * H / (pw * 2 * tn); K.H = 2 * tn * K.cd; K.W = K.H * asp; K.w = pw; K.h = pw * PH / PW; const cy = t0 + ph / 2 + 0.004 * pw / PW; K.C.set(0, (0.5 - cy / H) * K.H, -K.cd); K.L = (W - pw) / 2; K.T = cy - K.h / 2; K.u = Math.min(K.H, K.W * 1.5);
    Z.max = Math.max(2.6, 1900 / pw); stale = true;
  }

  // ---------- сценарий
  const END = 12.2, path = track([[0, [0.3, 1.36, 3.15, 0.02, 1.2, -1.6, 43]], [1.3, [0.42, 1.32, 2.5, 0.25, 1.12, -1.7, 43]], [3.0, [1.38, 1.02, 0.0, 1.74, 0.86, -2.1, 42]], [3.6, [1.2, 1.12, -0.32, 1.3, 1.05, -2.2, 44]], [4.7, [0.3, 1.45, -0.42, -0.95, 1.42, -1.5, 47]], [6.0, [-0.72, 1.62, -0.56, -1.35, 1.52, -1.5, 47]], [7.2, [-1.62, 1.98, -0.5, -1.4, 1.86, -1.55, 47]], [8.4, [-2.5, 1.25, -0.52, -1.5, 1.05, -1.3, 47]], [9.5, [-2.45, 0.46, -0.6, -1.36, 0.3, -0.78, 46]], [10.4, [-1.98, 0.27, -0.52, -1.25, 0.2, -0.6, 46]], [11.2, [-1.62, 0.32, 0.12, -1.24, 0.17, -0.55, 43]], [END, [0, 0, 0, 0, 0, 0, 38]]]);
  const cues = [[0.02, 'intro'], [1.5, 'sweep'], [2.35, 'doll'], [5.2, 'glint'], [7.2, 'sweep'], [9.3, 'sweep'], [10.7, 'glint']];
  let stage = 'idle', t = 0, p = 0, o = 0, clock = 0, cueI = 0, flash = 0, hopI = -1, view = false, stale = false, quiet = false, moving = 9; const look = V(), q1 = V(), q2 = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Eu = new THREE.Euler(), party = { next: 0, i: 0 };
  // просмотр: масштаб и сдвиг окна в пикселях экрана
  const Z = { z: 1, x: 0, y: 0, tz: 1, tx: 0, ty: 0, max: 3 }, F = { k: 0, v: 0, on: false, drag: false, to: 0, tilt: 1, goal: 0 };

  function camera() {
    let off = 0, offY = 0;
    if (stage === 'idle' || stage === 'film') {
      const c = path(t), tall = asp < 1.15 ? 1 - ss(0.2, 2.6, t) : 0; cam.position.set(c[0] - 0.75 * tall, c[1], c[2]); look.set(c[3] - 0.95 * tall, c[4], c[5]); let f = c[6]; offY = 0.135 * tall; if (t > 11.2) { const k = ss(11.2, END, t), a = path.last; cam.position.set(...a).lerp(K.cam, k); look.set(...path.lastL).lerp(K.look, k); f = lerp(43, 38, k); }
      if (asp >= 1.15 && t < 2.2) off = 0.195 * (1 - ss(0.1, 2.2, t)); if (t < 1) { const k = 1 - ss(0, 1, t); cam.position.x += Math.sin(clock * 0.32) * 0.09 * k; cam.position.y += Math.sin(clock * 0.25) * 0.035 * k; } setFov(f); if (tall) cam.fov = lerp(cam.fov, Math.max(cam.fov, 66), tall); else if (asp < 1.78) cam.fov = lerp(cam.fov, 2 * Math.atan(0.71 / asp) * 57.3, 1 - ss(0.2, 2.6, t));
    } else { cam.position.copy(K.cam); look.copy(K.look); setFov(38); }
    cam.lookAt(look); cam.aspect = asp; if (off > 0.0005 || offY > 0.0005) cam.setViewOffset(W, H, -W * off, H * offY, W, H); else if (stage === 'open' && (Z.z !== 1 || Z.x || Z.y)) cam.setViewOffset(W, H, Z.x, Z.y, W / Z.z, H / Z.z); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  path.last = [-1.62, 0.32, 0.12]; path.lastL = [-1.24, 0.17, -0.55];

  // ---------- коробка подпрыгивает: настоящий прыжок с приземлением, раз в 2,7 с
  const HOP = [[0.16, 0.05, 0.05], [0.44, 0.028, -0.035]], GR = 9.81;
  function hops() {
    const b = gift.body, c = (p % 2.7), n = Math.floor(p / 2.7); let y = 0, sq = 0, tilt = 0; HOP.forEach(([s, h, a], i) => { const T = 2 * Math.sqrt(2 * h / GR), u = c - s; if (u > 0 && u < T) { y = Math.sqrt(2 * GR * h) * u - GR * u * u / 2; tilt = a * Math.sin(u / T * Math.PI); } sq += 0.05 * ss(s - 0.12, s - 0.03, c) * (1 - ss(s - 0.03, s + 0.02, c)) + (u > T ? 0.055 * Math.exp(-(u - T) * 16) * Math.cos((u - T) * 42) : 0); if (u >= T && hopI < n * 2 + i) { hopI = n * 2 + i; if (stage === 'gift') { snd.play('hop'); flash = Math.max(flash, 0.35); glitter(9); } } });
    b.position.y = y; b.scale.set(1 + sq * 0.4, 1 - sq, 1 + sq * 0.4); b.rotation.set(0, 0, 0); if (tilt) { b.rotation.z = tilt; b.position.y += Math.abs(Math.sin(tilt)) * BW / 2; } moving = 0;
  }
  // ---------- крышка: выброс вверх, полёт по баллистике, падение ребром и шлепок
  const LP = 1.02, SLOW = 0.62, V0 = 1.95, VX = 1.36, VZ = 0.25;
  function lid() {
    const l = gift.lid, s = Math.max(0, o - LP) * SLOW, y0 = gift.lidY, hw = gift.half[0], fl = 0.006, a = 0.4 * ss(0.05, 0.4, s), x = VX * Math.max(0, s - 0.03), y = y0 + V0 * s - GR * s * s / 2, T = land; if (s <= 0) return;
    if (s < T) { l.position.set(x, y, VZ * Math.max(0, s - 0.03)); l.rotation.z = -a; } else { const u = s - T, A = a * Math.max(0, 1 - (u / 0.13) ** 2), b = u > 0.13 ? Math.abs(Math.sin((u - 0.13) * 26)) * 0.07 * Math.exp(-(u - 0.13) * 13) : 0, an = Math.max(A, b), sl = 0.05 * (1 - Math.exp(-u * 9)); l.position.set(VX * (T - 0.03) + sl, fl + Math.sin(an) * hw, VZ * (T - 0.03)); l.rotation.z = -an; if (!lid.hit) { lid.hit = true; snd.play('thud'); } }
  }
  const land = (() => { for (let s = 0.2; ; s += 0.001) if (gift.lidY + V0 * s - GR * s * s / 2 <= 0.006 + Math.sin(0.4 * ss(0.05, 0.4, s)) * gift.half[0]) return s; })();

  // ---------- календарь: лежит в коробке, поднимается ровно, потом поворачивается к зрителю
  const RISE = 1.42, flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, TURN, 'YXZ')); flatQ.setFromAxisAngle(V(0, 1, 0), TURN).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2));
  function posCal() {
    const g = cal.g; g.visible = o > 0.9 || stage !== 'open' ? o > 0.9 : false; if (!g.visible) return;
    const up = ss(RISE, RISE + 1.0, o), k = ss(RISE + 0.78, RISE + 2.05, o), e = q2.copy(K.C).applyMatrix4(G.matrixWorld); q1.copy(BOX); q1.y = lerp(0.022, 0.395, up); g.position.lerpVectors(q1, e, k); Q2.copy(G.quaternion); Q2.multiply(Q.setFromEuler(Eu.set(Math.sin(clock * 0.8) * 0.012 * sway, Math.sin(clock * 0.6) * 0.02 * sway, 0))); g.quaternion.slerpQuaternions(flatQ, Q2, ss(RISE + 0.7, RISE + 2.1, o)); cal.tint.value = lerp(0.72, 1, ss(RISE, RISE + 1.6, o));
  }
  let sway = 1;

  // ---------- праздник
  const white = new THREE.Color(0xfff6e4), gold = new THREE.Color(0xffc45a), fireCols = [0xff5a3c, 0xffc83d, 0x5ab4ff, 0x86e06a, 0xffffff, 0xff7ad0].map(c => new THREE.Color(c));
  const boxAt = (x, y, z, out) => G.worldToLocal(out.set(x, y, z).applyAxisAngle(V(0, 1, 0), TURN).add(BOX));
  function glitter(n, v = 0.5) { for (let i = 0; i < n; i++) { const a = R() * TAU; boxAt(Math.cos(a) * BW * 0.55, BH * R(), Math.sin(a) * BD * 0.6, q1); sparks.add(q1.x, q1.y, q1.z, Math.cos(a) * v * R(), v * (0.4 + R() * 0.7), 0.1 * R(), 0.7 + R() * 0.7, 0.012 + R() * 0.014, gold, { g: 0.9, k: 1.2, tw: 0.7 }); } }
  const at = (x, y, z, out) => out.set(x * K.W / 2, y * K.H / 2, -K.cd + 0.07 + z);
  const COL = () => COLORS[(R() * COLORS.length) | 0];
  function pop(i) {
    const P = poppers[i], u = K.u, d = P.flip; P.kick = 1; P.lid.visible = false; const m = P.mouth.clone(); snd.play('pop');
    for (let j = 0; j < (lite ? 62 : 95); j++) { const a = Math.PI / 2 - d * (0.42 + (R() - 0.5) * 0.85) * (asp > 1 ? 1.15 : 0.62), v = u * (1.5 + R() * 2.7), w = u * (0.011 + R() * 0.012); bits.add(m.x, m.y, m.z + (R() - 0.5) * 0.02, Math.cos(a) * v, Math.sin(a) * v, R() * u * 0.35, w, w * (R() < 0.3 ? 1 : 0.55), COL(), { g: u * 0.95, k: 2.5, l: 5 + R() * 3, fl: u * 0.12 }); }
    for (let j = 0; j < (lite ? 3 : 4); j++) { const a = Math.PI / 2 - d * (0.2 + R() * 0.62) * (asp > 1 ? 1.2 : 0.6), v = u * (2.1 + R() * 1.4); ribbons.add(m, q1.set(Math.cos(a) * v, Math.sin(a) * v, u * 0.2 * R()), u, COL()); }
    for (let j = 0; j < 22; j++) { const a = Math.PI / 2 - d * (0.4 + (R() - 0.5)), v = u * (0.6 + R() * 1.7); sparks.add(m.x, m.y, m.z, Math.cos(a) * v, Math.sin(a) * v, 0, 0.35 + R() * 0.35, u * 0.018, gold, { k: 3 }); }
    sparks.add(m.x, m.y, m.z, 0, 0, 0, 0.16, u * 0.36, white, { al: 0.8 }); for (let j = 0; j < 7; j++) puffs.add(m.x, m.y, m.z, (R() - 0.5) * u * 0.4, u * (0.2 + R() * 0.4), 0, 1.1, u * 0.09, white, { al: 0.16, grow: 1.6, k: 2 });
  }
  function toss() { const c = crackers.find(k => k.a < 0); if (!c) return; const s = R() < 0.5 ? -1 : 1, u = K.u; c.a = 0; at(s * (0.55 + R() * 0.5), -1.15, 0.02 + R() * 0.02, c.p = V()); c.v = V(-s * K.W * (0.05 + R() * 0.16), K.H * (1.45 + R() * 0.55), 0); c.gr = K.H * 1.55; c.life = 0.72 + R() * 0.25; c.w = (R() - 0.5) * 16; c.s = u * 1.05; c.o.g.visible = true; snd.play('fuse'); }
  function bang(c) {
    const u = K.u, g = c.o.g.position; c.a = -1; c.o.g.visible = false; snd.play('bang'); flash = Math.max(flash, 0.5); sparks.add(g.x, g.y, g.z, 0, 0, 0, 0.13, u * 0.6, white, { al: 1 }); sparks.add(g.x, g.y, g.z, 0, 0, 0, 0.3, u * 0.42, gold, { al: 0.8 });
    for (let j = 0; j < 58; j++) { const a = R() * TAU, v = u * (0.25 + R() * 1.6); sparks.add(g.x, g.y, g.z, Math.cos(a) * v, Math.sin(a) * v, (R() - 0.3) * u * 0.2, 0.35 + R() * 0.65, u * (0.009 + R() * 0.012), R() < 0.6 ? gold : fireCols[0], { k: 3.6, g: u * 0.35, tw: 0.55 }); }
    for (let j = 0; j < 22; j++) { const a = R() * TAU, v = u * (0.4 + R() * 1.1); bits.add(g.x, g.y, g.z, Math.cos(a) * v, Math.sin(a) * v, R() * u * 0.15, u * 0.009, u * 0.013, COLORS[R() < 0.75 ? 0 : 1], { g: u * 1.1, k: 2.8, l: 3, fl: u * 0.1 }); }
    for (let j = 0; j < 6; j++) puffs.add(g.x, g.y, g.z, (R() - 0.5) * u * 0.3, (R() - 0.2) * u * 0.2, 0, 1.3, u * 0.11, white, { al: 0.15, grow: 1.5, k: 2 });
  }
  function firework() {
    const u = K.u, a0 = R() * TAU, x = (asp > 1 ? (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.42) : (R() - 0.5) * 1.7), y = asp > 1 ? 0.1 + R() * 0.75 : (R() < 0.6 ? 0.55 + R() * 0.35 : -0.5); at(x, y, -0.09, q1); const c = fireCols[(R() * fireCols.length) | 0], c2 = fireCols[(R() * fireCols.length) | 0], n = lite ? 54 : 84; sparks.add(q1.x, q1.y, q1.z, 0, 0, 0, 0.2, u * 0.4, c, { al: 0.7 });
    for (let j = 0; j < n; j++) { const a = a0 + j / n * TAU, ring = j % 2, v = u * (ring ? 0.95 : 0.55) * (0.93 + R() * 0.14); sparks.add(q1.x, q1.y, q1.z, Math.cos(a) * v, Math.sin(a) * v, 0, 1.1 + R() * 0.7, u * 0.024, ring ? c : c2, { k: 2.3, g: u * 0.13, tw: ring ? 0 : 0.6 }); }
  }
  function fountain() { for (let i = 0; i < (lite ? 60 : 100); i++) { const a = R() * TAU, r = R(); boxAt(Math.cos(a) * BW * 0.4 * r, BH + 0.01, Math.sin(a) * BD * 0.36 * r, q1); q2.set(Math.cos(a) * 0.35 * r, 1.0 + R() * 1.1, Math.sin(a) * 0.35 * r).applyQuaternion(Q.copy(G.quaternion).invert()); sparks.add(q1.x, q1.y, q1.z, q2.x, q2.y, q2.z, 0.6 + R() * 0.9, 0.013 + R() * 0.018, gold, { g: 2.2, k: 1.1, tw: 0.6 }); } }
  const T0 = RISE + 1.95, script = [[0, () => snd.play('untie')], [LP, () => { snd.play('lid'); flash = 1; fountain(); }], [LP + 0.25, fountain], [RISE, () => snd.play('light')], [RISE + 0.55, () => snd.play('slide')], [T0 - 0.55, () => { snd.play('fanfare'); flash = 0.8; }],
    ...[[0.15, () => pop(0)], [0.3, () => pop(1)], [0.45, firework], [0.5, toss], [0.95, toss], [1.1, firework], [1.3, toss], [1.75, () => pop(1)], [1.85, () => pop(0)], [1.95, toss], [2.1, firework], [2.4, toss], [2.9, firework], [2.95, toss], [3.6, () => pop(0)], [3.7, () => pop(1)], [3.8, toss], [4.1, firework], [4.3, toss], [4.9, firework], [5.3, toss], [6.1, () => pop(1)], [6.2, () => pop(0)], [6.4, firework], [6.9, toss], [7.9, firework], [8.7, toss], [9.4, () => pop(0)], [9.6, () => pop(1)], [10.4, firework]].map(([a, f]) => [T0 + a, f, 1])];
  function partyStep(dt) {
    while (party.i < script.length && o >= script[party.i][0]) { const s = script[party.i++]; if (!(quiet && s[2])) s[1](); } if (o < T0 - 0.6) return;
    const fade = quiet ? 1 : ss(T0 + 11, T0 + 12.5, o); if (fade < 1 || poppers[0].g.visible) poppers.forEach((P, i) => {
      P.out = Math.max(P.out || 0, 0); P.out = clamp((P.out || 0) + (fade > 0 ? dt * 2 : -dt * 9)); const k = ss(T0 - 0.35, T0, o) * (1 - ss(0, 1, P.out)); P.g.visible = k > 0.001; if (!P.g.visible) return; P.kick = (P.kick || 0) * Math.exp(-7 * dt); if (P.kick < 0.04) P.lid.visible = true; const u = K.u, d = P.flip, s = u * (asp > 1 ? 1.0 : lerp(0.72, 1.05, ss(0.62, 0.48, asp))) * (1 + 0.25 * P.kick);
      at(-d * (asp > 1 ? 0.86 : 0.84), lerp(-1.5, asp > 1 ? -0.93 : -0.62, k), 0.02, P.g.position); P.g.rotation.z = -d * (asp > 1 ? 0.5 : 0.4) + Math.sin(clock * 2 + i) * 0.03; P.g.position.y -= P.kick * 0.045 * u; P.g.scale.set(s * (1 + 0.15 * P.kick), s, s); P.g.updateMatrix(); P.mouth = V(0, 0.19, 0).applyMatrix4(P.g.matrix);
    });
    crackers.forEach(c => { if (c.a < 0) return; c.a += dt; c.v.y -= c.gr * dt; c.p.addScaledVector(c.v, dt); const g = c.o.g; g.position.copy(c.p); g.rotation.z += c.w * dt; g.scale.setScalar(c.s); g.updateMatrix(); q1.copy(c.o.tip.position).applyMatrix4(g.matrix); for (let j = 0; j < 2; j++) sparks.add(q1.x, q1.y, q1.z, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, 0, 0.25, c.s * 0.02, gold, { tw: 0.5 }); if (c.a > c.life) bang(c); });
    if (!quiet && o > T0 + 0.8 && o < T0 + 11 && R() < dt * 9) { at((R() - 0.5) * 2.2, 1.12, R() * 0.03, q1); bits.add(q1.x, q1.y, q1.z, 0, -K.u * 0.1, 0, K.u * 0.013, K.u * 0.008, COL(), { g: K.u * 0.45, k: 2.6, l: 7, fl: K.u * 0.12 }); }
  }

  // ---------- фон просмотра: комната снята один раз и размыта, дальше рисуется только календарь
  const back = { m: null, a: 0, rt: [], quad: null };
  function bake() {
    const w = Math.max(64, Math.round(W / 4)), h = Math.max(64, Math.round(H / 4)), mk = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true }); back.rt.forEach(r => r.dispose()); back.rt = [mk(), mk()];
    const vis = [G.visible, cal.g.visible, room.G.visible, gift.g.visible]; G.visible = cal.g.visible = gift.ribbon.visible = gift.lid.visible = false; room.G.visible = gift.g.visible = true; room.fade(1); cam.clearViewOffset(); cam.aspect = asp; cam.position.copy(K.cam); cam.lookAt(K.look); setFov(38); cam.updateProjectionMatrix(); room.setH(h); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(back.rt[0]); renderer.render(scene, cam);
    if (!back.quad) { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { s: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy*2.,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D s; uniform vec2 d; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); c+=min(texture2D(s,clamp(u+d*float(i),.002,.998)).rgb,vec3(3.))*g; w+=g; } gl_FragColor=vec4(c/w,1.); }' }); back.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); back.quad.frustumCulled = false; back.qs = new THREE.Scene(); back.qs.add(back.quad); back.qc = new THREE.Camera(); }
    const u = back.quad.material.uniforms; for (const s of [0.8, 1.5, 2.6]) for (const [a, b, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1]]) { u.s.value = back.rt[a].texture; u.d.value.set(x * s / w * Math.max(w, h) / 230, y * s / h * Math.max(w, h) / 230); renderer.setRenderTarget(back.rt[b]); renderer.render(back.qs, back.qc); } renderer.setRenderTarget(null);
    if (!back.m) { back.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); back.m.renderOrder = 0; G.add(back.m); } back.m.material.map = back.rt[0].texture; back.m.material.needsUpdate = true; const z = K.cd + 0.16; back.m.position.set(0, 0, -z); back.m.scale.set(K.W / K.cd * z * 1.02, K.H / K.cd * z * 1.02, 1);
    [G.visible, cal.g.visible, room.G.visible, gift.g.visible] = vis; gift.ribbon.visible = gift.lid.visible = true; room.setH(H * renderer.getPixelRatio()); camera();
  }

  // ---------- страницы
  const tex = new Map(); let wanted = 0;
  function hold(i, im) { const x = new THREE.Texture(im); x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; x.anisotropy = 4; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.needsUpdate = true; renderer.initTexture(x); im.close?.(); x.image = { width: im.width || 2600, height: im.height || 1838 }; tex.set(i, x); cal.setTex(i, x); }
  async function need(c) {
    wanted = c; for (const [i, x] of tex) if (Math.abs(i - c) > 2 && i !== 0) { x.dispose(); tex.delete(i); cal.setTex(i, null); }
    for (const i of [c, c + 1, c - 1]) if (i >= 0 && i < COUNT && !tex.has(i)) try { const im = await picture(i); if (tex.has(i) || Math.abs(i - wanted) > 2) im.close?.(); else hold(i, im); } catch (e) { console.warn(e.message); }
  }
  hold(0, cover);

  const num = $('#num'), prev = $('#prev'), next = $('#next');
  function mark() { const n = F.goal; num.textContent = `${n + 1} / ${COUNT}`; prev.disabled = n <= 0; next.disabled = n >= COUNT - 1; if (view) store.set('page', n); }
  function go2(n) { n = clamp(n, 0, COUNT - 1); if (n === F.goal || !view) return; calm(); F.goal = n; mark(); need(n); }
  const calm = () => { if (quiet) return; quiet = true; bits.drop(K.u * 7); ribbons.drop(); };
  const grab = d => { if (F.on) return false; const i = d > 0 ? cal.cur : cal.cur - 1; if (i < 0 || i >= COUNT - 1) return false; F.on = F.drag = true; F.dir = d; F.k = d > 0 ? 0 : 1; F.v = 0; calm(); cal.begin(i); cal.bend(F.k, F.tilt); need(i + (d > 0 ? 1 : 0)); return true; };
  function flips(dt) {
    if (!F.on && F.goal !== cal.cur) { F.dir = F.goal > cal.cur ? 1 : -1; F.on = true; F.drag = false; F.k = F.dir > 0 ? 0 : 1; F.v = 0; F.to = F.dir > 0 ? 1 : 0; F.tilt = -F.tilt; cal.begin(F.dir > 0 ? cal.cur : cal.cur - 1); snd.play('page'); }
    if (!F.on) return; if (!F.drag) { const far = Math.abs(F.goal - cal.cur) > 1, w = far ? 13 : 7.2, m = F.to ? 1.12 : -0.12; F.v += ((m - F.k) * w * w - 2 * w * 1.0 * F.v) * dt; F.k += F.v * dt; if (F.to ? F.k >= 1 : F.k <= 0) { cal.end(!!F.to); F.on = false; return; } } cal.bend(clamp(F.k), F.tilt);
  }
  // ---------- жесты: перелистывание пальцем, щипок, двойное касание, колесо
  const pts = new Map(); let ges = null, tapT = 0, tapX = 0, tapY = 0;
  const lim = () => { const w = W / Z.tz, h = (H - K.bar) / Z.tz, pad = 14 / Z.tz, one = (lo, len, win, free, z) => { const a = lo - pad, b = lo + len + pad - win; return b <= a ? lerp(free, (a + b) / 2, z) : clamp(free, a, b); }, k = ss(1, 1.25, Z.tz); Z.tx = Z.tz <= 1.001 ? 0 : one(K.L, K.w, w, Z.tx, k); Z.ty = Z.tz <= 1.001 ? 0 : one(K.T, K.h, h, Z.ty, k); };
  function zoomAt(z, x, y, snap) { z = clamp(z, 1, Z.max); if (z < 1.04 && snap) z = 1; const wx = Z.tx + x / Z.tz, wy = Z.ty + y / Z.tz; Z.tz = z; Z.tx = wx - x / z; Z.ty = wy - y / z; lim(); if (z > 1) calm(); body.classList.toggle('zoomed', z > 1.01); $('#zoom').setAttribute('aria-pressed', z > 1.01); $('#zoom').setAttribute('aria-label', z > 1.01 ? 'Уменьшить' : 'Увеличить'); }
  const toggle = (x = W / 2, y = K.T + K.h / 2) => Z.tz > 1.01 ? zoomAt(1, x, y, true) : zoomAt(Math.min(Z.max, asp > 1 ? 2.2 : 2.8), clamp(x, K.L + 8, K.L + K.w - 8), clamp(y, K.T + 8, K.T + K.h - 8));
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  function release() { if (!F.on || !F.drag) return; F.drag = false; const sp = ges?.sp || 0; F.to = F.dir > 0 ? (F.k > 0.17 || sp > 0.35 ? 1 : 0) : (F.k < 0.83 || sp > 0.35 ? 0 : 1); F.goal = cal.flip.i + F.to; mark(); need(F.goal); if ((F.dir > 0) === !!F.to) snd.play('page'); }
  canvas.addEventListener('pointerdown', e => {
    snd.ctx?.resume?.(); canvas.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) ges = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), lt: performance.now(), kind: '', far: 0, sp: 0 };
    if (pts.size === 2 && view) { if (F.drag) { F.drag = false; F.to = F.dir > 0 ? 0 : 1; F.goal = cal.flip.i + F.to; mark(); } ges = { kind: 'pinch', ...two(), far: 99 }; }
  });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) { canvas.style.cursor = stage === 'gift' && onBox(e.clientX, e.clientY) ? 'pointer' : view ? (Z.tz > 1.01 ? 'grab' : 'default') : ''; return; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!ges) return;
    if (ges.kind === 'pinch') { if (pts.size < 2) return; const n = two(); Z.tx -= (n.x - ges.x) / Z.tz; Z.ty -= (n.y - ges.y) / Z.tz; zoomAt(Z.tz * n.d / ges.d, n.x, n.y); Object.assign(ges, n); return; }
    const dx = e.clientX - ges.x, dy = e.clientY - ges.y; ges.far = Math.max(ges.far, Math.hypot(dx, dy)); if (!view) return;
    if (!ges.kind && ges.far > 8) { if (Z.tz > 1.01) ges.kind = 'pan'; else { ges.h = Math.abs(dx) > Math.abs(dy); const d = (ges.h ? dx : dy) < 0 ? 1 : -1; F.tilt = ges.x > W / 2 ? 1 : -1; ges.kind = grab(d) ? 'flip' : F.on ? 'next' : 'none'; ges.d = d; } }
    const now = performance.now();
    if (ges.kind === 'pan') { Z.tx -= (e.clientX - ges.lx) / Z.tz; Z.ty -= (e.clientY - ges.ly) / Z.tz; lim(); canvas.style.cursor = 'grabbing'; }
    if (ges.kind === 'flip') { const l = -F.dir * (ges.h ? dx : dy) - 8, full = ges.h ? Math.min(W * 0.72, 620) : Math.min(H * 0.62, 620), k = clamp(l / full); F.k = F.dir > 0 ? k : 1 - k; const s = -F.dir * (ges.h ? e.clientX - ges.lx : e.clientY - ges.ly) / Math.max(1, now - ges.lt); ges.sp = ges.sp * 0.6 + s * 0.4; }
    ges.lx = e.clientX; ges.ly = e.clientY; ges.lt = now;
  });
  const lift = e => {
    if (!pts.delete(e.pointerId)) return; if (!ges) return; if (ges.kind === 'pinch') { if (!pts.size) { if (Z.tz < 1.12) zoomAt(1, W / 2, H / 2, true); ges = null; } else { const a = [...pts.values()][0]; if (pts.size === 1) ges = { x: a.x, y: a.y, lx: a.x, ly: a.y, t: 0, lt: performance.now(), kind: Z.tz > 1.01 ? 'pan' : 'none', far: 99, sp: 0 }; } return; }
    release(); if (ges.kind === 'next' && ges.far > 40) go2(F.goal + ges.d); const tap = e.type === 'pointerup' && ges.far < 12 && performance.now() - ges.t < 600; ges = null; if (!tap) return;
    if (stage === 'gift') { if (onBox(e.clientX, e.clientY)) act(); else { hint.classList.remove('nudge'); void hint.offsetWidth; hint.classList.add('nudge'); } }
    else if (view) { const n = performance.now(); if (n - tapT < 340 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 40) { toggle(e.clientX, e.clientY); tapT = 0; } else { tapT = n; tapX = e.clientX; tapY = e.clientY; } }
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', e => { if (!view) return; e.preventDefault(); zoomAt(Z.tz * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.012 : 0.0024)), e.clientX, e.clientY, true); }, { passive: false });
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => { if (view) e.preventDefault(); });
  addEventListener('keydown', e => {
    if ($('#sheet').open) return; if (stage === 'gift' && (e.key === 'Enter' || e.key === ' ') && e.target === body) { e.preventDefault(); return act(); } if (!view) return;
    const f = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (f && Z.tz > 1.01 && e.key.startsWith('Arrow')) { const s = 90 / Z.tz; Z.tx += { ArrowRight: s, ArrowLeft: -s }[e.key] || 0; Z.ty += { ArrowDown: s, ArrowUp: -s }[e.key] || 0; lim(); e.preventDefault(); } else if (f) { go2(F.goal + f); e.preventDefault(); } else if (e.key === 'Home') go2(0); else if (e.key === 'End') go2(COUNT - 1); else if (e.key === 'Escape') zoomAt(1, W / 2, H / 2, true); else if (e.key === '+' || e.key === '=') zoomAt(Z.tz * 1.4, W / 2, H / 2); else if (e.key === '-') zoomAt(Z.tz / 1.4, W / 2, H / 2, true);
  });

  // ---------- интерфейс
  const ring = $('#ring'), hint = $('#hint'), scr = (v, out) => { q2.copy(v).project(cam); out.x = (q2.x + 1) / 2 * W; out.y = (1 - q2.y) / 2 * H; return out; }, sa = {}, sb = {};
  const say = s => { if (s) hint.textContent = s; hint.classList.toggle('on', !!s); ring.classList.toggle('on', !!s); }, go = s => { stage = s; body.dataset.stage = s; };
  function onBox(x, y) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const h of [0, BH + 0.07]) { q1.set(i * BW / 2, h, j * BD / 2).applyAxisAngle(V(0, 1, 0), TURN).add(BOX); scr(q1, sa); a = Math.min(a, sa.x); b = Math.max(b, sa.x); c = Math.min(c, sa.y); d = Math.max(d, sa.y); } return x > a - 26 && x < b + 26 && y > c - 26 && y < d + 26; }
  function act() { if (stage !== 'gift') return; go('open'); o = 0; party.i = 0; lid.hit = false; say(''); gift.body.position.set(0, 0, 0); gift.body.rotation.set(0, 0, 0); gift.body.scale.set(1, 1, 1); need(0); }
  function enter() { view = true; body.classList.add('done'); layout(); bake(); back.a = 0; mark(); need(cal.cur); }
  function leave() { view = false; body.classList.remove('done', 'zoomed'); store.set('page', null); Object.assign(Z, { z: 1, x: 0, y: 0, tz: 1, tx: 0, ty: 0 }); $('#zoom').setAttribute('aria-pressed', false); back.a = 0; if (back.m) back.m.material.opacity = 0; room.G.visible = gift.g.visible = true; room.fade(1); }
  function reset() { leave(); t = p = o = 0; cueI = 0; hopI = -1; flash = 0; party.i = 0; quiet = false; sway = 1; if (F.on) cal.end(false); F.on = F.drag = false; F.goal = cal.cur = 0; cal.sync(); need(0); gift.reset(); room.still(); bits.clear(); sparks.clear(); puffs.clear(); ribbons.clear(); poppers.forEach(P => { P.g.visible = false; P.out = 0; P.kick = 0; }); crackers.forEach(c => { c.a = -1; c.o.g.visible = false; }); say(''); layout(); }
  function start() { snd.start(); if (t > 0) reset(); go('film'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) t = END - 0.05; }
  $('#start').onclick = start; $('#back').onclick = () => { reset(); go('idle'); }; prev.onclick = () => go2(F.goal - 1); next.onclick = () => go2(F.goal + 1); $('#zoom').onclick = () => toggle();
  $('#mute').onclick = e => { snd.mute(!snd.muted); e.currentTarget.setAttribute('aria-pressed', snd.muted); e.currentTarget.setAttribute('aria-label', snd.muted ? 'Включить звук' : 'Выключить звук'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) snd.ctx?.suspend?.(); else if (stage !== 'idle') snd.ctx?.resume?.(); });

  // ---------- шаг
  function step(dt) {
    clock += dt; flash *= Math.exp(-4 * dt); if (stale && view) { bake(); } stale = false;
    if (stage === 'film') { t += dt; while (cueI < cues.length && t >= cues[cueI][0]) { const n = cues[cueI++][1]; snd.play(n); if (n === 'doll') room.kick(2.7); } if (t >= END) { t = END; go('gift'); p = 0; say('Нажмите на подарок'); snd.play('glint'); } }
    else if (stage === 'gift') p += dt; else if (stage === 'open') { p += dt; o += dt; }
    if (stage === 'gift') hops(); if (stage === 'open' && o < 4) { gift.untie(o); lid(); moving = 0; } if (room.G.visible && room.update(clock, dt)) moving = 0;
    const dk = stage === 'gift' ? ss(0, 1.6, p) * 0.7 : stage === 'open' ? lerp(0.7, 0.9, ss(0.6, 2.4, o)) : 0; if (room.G.visible) room.setDim(dk); gift.glow.value = stage === 'gift' ? 0.34 * ss(0, 1.6, p) : stage === 'open' ? 0.34 + 0.12 * ss(LP, LP + 0.4, o) : 0; gift.inMat.emissiveIntensity = stage === 'open' ? 1.5 * ss(LP - 0.05, LP + 0.3, o) : 0;
    if (view && F.on) sway = Math.max(0, sway - dt * 3); else sway = Math.min(Z.tz > 1.01 || quiet ? 0 : 1, sway + dt * (quiet ? -2 : 0.5)); sway = clamp(sway); posCal(); if (view) flips(dt);
    // лучи: сначала за коробкой, потом за календарём
    const k0 = stage === 'gift' ? ss(0.1, 1.8, p) * 0.8 : stage === 'open' ? lerp(0.8, 1, ss(LP, LP + 0.4, o)) * lerp(1, asp > 1 ? 0.6 : 0.7, ss(T0 + 0.6, T0 + 3, o)) : 0; rays.m.visible = k0 > 0.01 && !(view && back.a >= 1); if (!rays.m.visible) rays.pool.visible = false;
    if (k0 > 0.01) { const m = stage === 'open' ? ss(RISE + 0.5, RISE + 2.0, o) : 0, size = Math.max(K.H, K.W) * (asp > 1 ? 1.75 : 1.6); for (const q of [rays, near]) { q.u.t.value = clock; q.u.f.value = flash * 0.55; } rays.u.k.value = k0; rays.u.low.value = 1 - m; rays.u.co.value = 0.55 * (1 - m);
      boxAt(0, 0.13, 0, q1); q1.multiplyScalar(1 + 0.2 / -q1.z); q2.set(K.C.x, K.C.y, -K.cd).multiplyScalar(-q1.z / K.cd); rays.m.position.lerpVectors(q1, q2, m); rays.m.scale.setScalar(size * -q1.z / K.cd);      // лучи всегда позади коробки
      rays.pool.visible = !view; rays.pool.material.uniforms.k.value = k0 * 0.3 * (1 - m * 0.6) + flash * 0.12;
      near.m.visible = view; near.u.k.value = k0 * ss(0, 1, back.a); near.u.low.value = near.u.co.value = 0; const s = (K.cd + 0.13) / K.cd; near.m.position.set(K.C.x * s, K.C.y * s, -K.cd - 0.13); near.m.scale.setScalar(size * s); } else near.m.visible = false;
    { const e = 1 - Math.exp(-16 * dt); Z.z += (Z.tz - Z.z) * e; Z.x += (Z.tx - Z.x) * e; Z.y += (Z.ty - Z.y) * e; if (Math.abs(Z.tz - Z.z) < 0.0006 && Math.abs(Z.tx - Z.x) + Math.abs(Z.ty - Z.y) < 0.05) { Z.z = Z.tz; Z.x = Z.tx; Z.y = Z.ty; } }
    camera(); if (stage === 'open') partyStep(dt); if (stage === 'gift' && R() < dt * 16) glitter(1, 0.3); sparks.update(dt); puffs.update(dt); bits.update(dt); ribbons.update(dt);
    if (stage === 'gift') { cam.updateMatrixWorld(); q1.set(BOX.x, 0.1, BOX.z); scr(q1, sa); ring.style.transform = `translate(${sa.x.toFixed(1)}px,${sa.y.toFixed(1)}px)`; }
    if (stage === 'open' && !view && o > T0 + 0.9) enter(); if (view && back.a < 1) { back.a = Math.min(1, back.a + dt * 1.6); back.m.material.opacity = ss(0, 1, back.a); room.fade(1 - back.a); if (back.a >= 1) room.G.visible = gift.g.visible = false; }
    renderer.shadowMap.needsUpdate = room.G.visible && (moving < 0.2); moving += dt;
  }
  const render = () => renderer.render(scene, cam);
  layout(); new ResizeObserver(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) { layout(); step(0.0001); render(); } }).observe(canvas);
  const jump = n => { t = END; p = 5; go('open'); o = T0 + 40; party.i = script.length; quiet = true; sway = 0; lid.hit = true; gift.untie(3); cal.cur = F.goal = n; cal.sync(); };
  const was = store.get('page'); if (was != null) { jump(clamp(+was || 0, 0, COUNT - 1)); } moving = 0; step(0.016); renderer.compile(scene, cam); render(); if (was == null) go('idle'); if (view) { back.a = 0.99; }

  // ---------- потеря видеопамяти (бывает на телефонах): страница перезагружается и открывает то же место
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); const n = +(store.get('lost') || 0); store.set('lost', n + 1); if (n > 1) return simple(); if (view) store.set('page', F.goal); setTimeout(() => location.reload(), 400); });
  setTimeout(() => store.set('lost', null), 60000);

  // ---------- цикл с подстройкой качества под устройство
  let last = 0, acc = 0, cnt = 0, manual = false;
  function loop(now) {
    if (manual) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (raw <= 0) return; step(Math.min(raw, 0.05)); render();
    if (raw < 0.2) { acc += raw; if (++cnt === 40) { const f = acc / cnt; if (view) { if (f > 0.04 && top > 1.5) { top = Math.max(1.5, top * 0.8); layout(); } } else if (f > 0.036 && dpr > 1) { dpr = Math.max(1, dpr * 0.8); layout(); } else if (f > 0.05 && room.key.castShadow) room.key.castShadow = false; acc = cnt = 0; } }
  }
  requestAnimationFrame(n => { last = n; loop(n + 1); });
  // для проверки кадров: прокрутка без ожидания
  window.__card = { flip(d, k, tilt = 1) { F.tilt = tilt; if (!F.on) grab(d); F.k = k; step(0.001); render(); }, drop() { F.drag = false; F.to = 1; F.goal = cal.flip.i + 1; }, look(a, l, f) { cam.position.set(...a); cam.clearViewOffset(); cam.fov = f; cam.updateProjectionMatrix(); cam.lookAt(...l); renderer.shadowMap.needsUpdate = true; render(); }, hold() { manual = true; }, run(sec, dt = 1 / 30) { for (let s = 0; s < sec - 1e-6; s += dt) step(dt); render(); }, start, act, go2, onBox, get state() { return { stage, t, p, o, dpr, view, cur: cal.cur, goal: F.goal, zoom: Z.z, ready: tex.has(cal.cur), k: F.k, on: F.on }; }, scene, room, gift, cal, cam, G, K, Z, F, THREE, BOX, info: renderer.info, snd, lost: () => renderer.forceContextLoss(), pr: () => renderer.getPixelRatio() };
}

// ---------- без трёхмерной графики: страницы столбиком и та же кнопка «Скачать»
function simple() {
  body.classList.add('simple'); const el = $('#plain'); el.hidden = false; if (el.children.length) return; const io = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; io.unobserve(e.target); try { e.target.src = URL.createObjectURL(await page(+e.target.dataset.i)); } catch { io.observe(e.target); } }), { root: el, rootMargin: '600px' });
  for (let i = 0; i < COUNT; i++) { const m = new Image(); m.dataset.i = i; m.alt = `Календарь 2027, страница ${i + 1}`; el.append(m); io.observe(m); }
}

(async () => {
  const b = $('#start'), fail = (txt, again) => { $('#title').textContent = txt; body.dataset.stage = 'fail'; b.hidden = !again; b.disabled = false; b.textContent = 'Повторить'; b.onclick = () => location.reload(); };
  initSave(); let cover; try { await unlock(); const im = new Image(); im.src = window.__BRUSH__; [cover] = await Promise.all([picture(0), im.decode().then(() => setBrush(im))]); } catch (e) { console.warn(e.message); return e.message === 'net' ? fail('Не удалось загрузить открытку. Проверьте интернет.', true) : fail('Откройте открытку по полной ссылке или QR\u2060-\u2060коду'); }
  if (+(store.get('lost') || 0) > 2) { store.set('lost', null); return simple(); }
  try { boot(cover); b.textContent = 'Открыть'; b.disabled = false; body.classList.add('ready'); } catch (e) { console.warn(e); simple(); }
})();
