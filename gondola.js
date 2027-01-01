// 케이블카: 역 네 곳과 기둥, 두 가닥 줄, 쉬지 않고 도는 곤돌라. 누구나 타고 어느 역에서나 내린다.
//  곤돌라의 자리는 ropeway.js가 때만으로 정한다. 함께하기에서는 탄 사람이 있을 때만 돈다. 함께하기에서도 '누가 몇 번에 탔는가'만 주고받는다
import * as THREE from './vendor/three.module.min.js';
import { ROPE } from './shared.js?v=229';
import { PARK, ropeAt, LAP, cabAt, inCab, local, nearStop, nextStop, place, points, stepOff } from './ropeway.js?v=229';
import { createFilm } from './film.js?v=229';
import { MULTI } from './save.js?v=229';
import { bus } from './bus.js?v=229';
const PI = Math.PI, { LANE, HANG, TURN, PLAT, HALF, CABS, SEATS, W, L, stops, posts } = ROPE, LAST = stops.length - 1, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100;
const CREAM = 0xfbf1dc, WOOD = 0xc98f5e, DARK = 0x8b5b40, CORAL = 0xe58474, MINT = 0x8ecdb8, PAINT = [0xe8806f, 0xf4c463, 0x86c5b0, 0xf2a3bb, 0x8fb6e0], SPOTS = [[0, -0.55], [0, 0.55], [-0.42, 0], [0.42, 0]], BENCH = 0.44;
const from = (k) => (k === 0 ? -TURN + 1 : -PLAT), to = (k) => (k === LAST ? TURN - 1 : PLAT), RAMP = 2.4;

/** 곤돌라 한 대. 바닥 가운데가 원점, 앞이 +z, 문은 승강장 쪽(+x). body: 색을 칠하는 부분 */
function hull(b, color) {
  for (const z of [-1, 1]) { b.box(0, 'plain', [1.8, 0.78, 0.1], { at: [0, 0.4, z * 1.24], color }); b.box(0, 'plain', [1.8, 0.24, 0.1], { at: [0, 1.96, z * 1.24], color }); }
  for (const x of [-1, 1]) { for (const z of [-1, 1]) b.box(0, 'plain', [0.1, 0.78, 0.72], { at: [x, 0.4, z * 0.8], color }); b.box(0, 'plain', [0.1, 0.24, 2.3], { at: [x, 1.96, 0], color }); }
  b.put(0, 'plain', new THREE.SphereGeometry(1, 20, 7, 0, PI * 2, 0, PI / 2), { at: [0, 2.06, 0], scale: [1.16, 0.42, 1.42], color }); b.put(0, 'plain', new THREE.SphereGeometry(1, 18, 6, 0, PI * 2, PI / 2, PI / 2), { at: [0, 0.02, 0], scale: [1.02, 0.26, 1.26], color });
}
function trim(b) {
  b.box(0, 'plank', [1.9, 0.06, 2.4], { at: [0, -0.03, 0], color: 0xe6bd90 }); for (const z of [-1, 1]) b.box(0, 'plain', [1.6, 0.1, 0.4], { at: [0, BENCH - 0.05, z * 0.98], color: 0xfff3dd }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.log(0, [x * 0.97, -0.02, z * 1.21], [x * 0.97, 2.08, z * 1.21], 0.095, { n: 8, color: CREAM });
  for (const z of [-1, 1]) { b.log(0, [-0.95, 0.82, z * 1.25], [0.95, 0.82, z * 1.25], 0.055, { n: 6, color: CREAM, ends: false }); b.box(0, 'plank', [1.6, 0.4, 0.34], { at: [0, 0.2, z * 1.01], color: 0xd9a876, line: false }); b.put(0, 'pane', new THREE.SphereGeometry(0.09, 10, 8), { at: [0, 0.5, z * 1.31], line: false }); }
  for (const x of [-1, 1]) { b.log(0, [x, 0.82, -1.18], [x, 0.82, 1.18], 0.055, { n: 6, color: CREAM, ends: false }); for (const z of [-0.44, 0.44]) b.log(0, [x, 0, z], [x, 1.86, z], 0.05, { n: 6, color: CREAM, ends: false }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0, 'plain', [0.07, 0.76, 0.4], { at: [x * 1.01, 0.4, z * 0.215], color: 0xfff6e6 }); // 문짝
  b.box(0, 'plank', [1.94, 0.03, 2.44], { at: [0, 2.1, 0], color: 0xf6dfba, line: false }); b.put(0, 'pane', new THREE.SphereGeometry(0.075, 12, 9), { at: [0, 2.04, 0], line: false });
  b.log(0, [0, 2.44, 0], [0, HANG - 0.1, 0], 0.07, { n: 8, color: 0x7f8f98 }); b.box(0, 'plain', [0.2, 0.16, 0.95], { at: [0, HANG - 0.12, 0], color: 0x7f8f98 }); for (const z of [-0.34, 0.34]) b.put(0, 'plain', new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12), { at: [0, HANG - 0.02, z], rot: [0, 0, PI / 2], color: 0x5f6d76 });
}
/** 창 유리: [가운데, 가로, 세로, 안쪽, 너비, 높이, 진하기] */
const GLASS = [...[-1, 1].map((z) => [[0, 1.34, z * 1.25], [1, 0, 0], [0, 1, 0], [0, 0, -z], 1.8, 0.98, 0.5]), ...[-1, 1].flatMap((x) => [-0.81, 0, 0.81].map((z) => [[x * 1.0, 1.34, z], [0, 0, 1], [0, 1, 0], [-x, 0, 0], z ? 0.72 : 0.84, 0.98, 0.5]))];

export function createGondola(g) {
  const { scene, kit, player, sound, toast, calm, heightAt, solids } = g, far = [], pos = Array.from({ length: CABS }, () => ({})), was = new Array(CABS).fill(0);
  //  지붕 아래에는 눈이 쌓이지 않는다
  const bare = { value: 0 }, dried = {}, dry = (t, k = false) => dried[t + k] ||= ((m) => (t === 'line' ? m : new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, uSnow: bare }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, vertexColors: true, side: m.side })))(kit.mat(t, k)), dryUp = (q) => { for (const m of q.children) m.material = dry(m.userData.t); return q; };
  // ───────── 역과 기둥 ─────────
  const signs = { p: [], u: [] }, foot = stops.map((s, k) => [[-1, from(k)], [1, to(k)]].map(([e, u]) => ((k === 0 && e < 0) || (k === LAST && e > 0) ? null : { e, u, y: Math.min(s.y - 0.05, Math.max(...[-1, 0, 1].map((v) => heightAt(...place(s, u + e * RAMP, v))))) })));
  stops.forEach((s, k) => {
    const yaw = Math.atan2(s.dx, s.dz), P = (u, v, y) => [s.dx * u - s.dz * v, y, s.dz * u + s.dx * v], lo = from(k), hi = to(k), a = k === 0 ? -TURN - LANE - 0.9 : -5.7, z = k === LAST ? TURN + LANE + 0.9 : 5.7, mine = posts.filter((p) => nearStop(p.x, p.z) === k), box = (b, t, size, u, v, y, o = {}) => b.box(0, t, size, { at: P(u, v, y), rot: [0, yaw, 0], ...o });
    const solid = (u, v, hx, hz, r, top) => { const [x, c] = place(s, u, v); solids.push({ x, z: c, c: Math.cos(yaw), s: Math.sin(yaw), hx, hz, r, top: s.y + top, low: 1 }); };
    const floor = dryUp(kit.piece((b) => {
      const n = Math.round((hi - lo) / 0.56), st = (hi - lo) / n; for (let i = 0; i < n; i += 1) box(b, 'plank', [HALF * 2, 0.12, st - 0.03], lo + (i + 0.5) * st, 0, -0.06, { color: i % 2 ? 0xe3ba8c : 0xd9ac7e, line: i % 3 === 0 });
      box(b, 'stone', [HALF * 2 - 0.2, 2.6, hi - lo - 0.2], (lo + hi) / 2, 0, -1.42, { color: 0xe2d8c8 }); for (const v of [-1, 1]) box(b, 'plain', [0.14, 0.05, hi - lo], (lo + hi) / 2, v * (HALF - 0.12), 0.015, { color: 0xf6cf6a, line: false });
      const bu = (lo + hi) / 2 + 1.4; box(b, 'plank', [0.44, 0.09, 1.5], bu, 0, 0.46, { color: 0xf0cda0 }); for (const e of [-0.55, 0.55]) box(b, 'bark', [0.36, 0.42, 0.12], bu + e, 0, 0.21, { color: WOOD }); solid(bu, 0, 0.12, 0.65, 0.12, 0.5);
    })), m = kit.piece((b) => {
      for (const f of foot[k]) if (f) for (let i = 0; i < 4; i += 1) { const y = (f.y - s.y) * (i + 0.7) / 4; box(b, 'plank', [2.2, 0.1, RAMP / 4 + 0.05], f.u + f.e * RAMP * (i + 0.5) / 4, 0, y - 0.05, { color: i % 2 ? 0xe0b689 : 0xd3a678 }); box(b, 'bark', [2, 0.7, 0.1], f.u + f.e * RAMP * (i + 0.5) / 4, 0, y - 0.44, { color: DARK, line: false }); }
      //  지붕: 가운데 기둥 셋이 받치고, 처마가 두 줄을 모두 덮는다
      const len = z - a, mid = (a + z) / 2, RH = 5.7, EH = 4.35, HW = 4.1, sl = Math.atan2(RH - EH, HW), wd = Math.hypot(RH - EH, HW) + 0.15; for (const v of [-1, 1]) { const q = P(mid, v * HW / 2, (RH + EH) / 2); b.box(0, 'tile', [wd, 0.16, len], { at: q, rot: [0, yaw, v * sl], color: CORAL }); b.log(0, P(a, v * HW, EH - 0.04), P(z, v * HW, EH - 0.04), 0.09, { n: 7, color: CREAM }); for (const e of [a + 0.2, z - 0.2]) b.log(0, P(e, 0, RH - 0.16), P(e, v * HW, EH - 0.14), 0.09, { n: 7, color: CREAM }); b.log(0, P(a + 0.6, v * LANE, HANG + 0.42), P(z - 0.6, v * LANE, HANG + 0.42), 0.075, { n: 6, color: 0x8fa3ad }); }
      b.log(0, P(a - 0.1, 0, RH + 0.05), P(z + 0.1, 0, RH + 0.05), 0.13, { n: 8, color: CREAM });
      for (const u of [lo + 1.3, (lo + hi) / 2, hi - 1.3]) { b.log(0, P(u, 0, -0.1), P(u, 0, RH - 0.1), 0.14, { n: 9, color: CREAM }); for (const v of [-1, 1]) b.log(0, P(u, 0, 2.9), P(u, v * 3.1, 4.55), 0.075, { n: 7, color: WOOD }); for (const v of [-1, 1]) b.put(0, 'pane', new THREE.SphereGeometry(0.13, 10, 8), { at: P(u, v * 0.42, 3.02), line: false }); solid(u, 0, 0, 0, 0.18, 3); }
      for (const e of [-1.5, 2.9]) { const c = P((lo + hi) / 2 + e, 0, 0.2); b.put(0, 'plain', new THREE.CylinderGeometry(0.2, 0.15, 0.36, 10), { at: c, color: 0xd98d6a }); for (let i = 0; i < 6; i += 1) b.put(0, 'plain', new THREE.IcosahedronGeometry(0.11, 1), { at: [c[0] + Math.cos(i) * 0.13, c[1] + 0.27 + (i % 3) * 0.06, c[2] + Math.sin(i) * 0.13], color: [0xf5a9bd, 0xfff0c2, 0x9ccf8e][i % 3], line: false }); }
      for (const [e, u] of [[-1, -TURN], [1, TURN]]) if ((k === 0 && e < 0) || (k === LAST && e > 0)) { b.put(0, 'plain', new THREE.TorusGeometry(LANE, 0.1, 8, 40), { at: P(u, 0, HANG + 0.12), rot: [PI / 2, 0, 0], color: 0x8fa3ad }); for (let i = 0; i < 4; i += 1) { const w = i * PI / 4, c = P(u, 0, HANG + 0.12); b.log(0, [c[0] - Math.cos(w) * LANE, c[1], c[2] - Math.sin(w) * LANE], [c[0] + Math.cos(w) * LANE, c[1], c[2] + Math.sin(w) * LANE], 0.055, { n: 6, color: MINT, ends: false }); } b.log(0, P(u, 0, HANG - 0.1), P(u, 0, RH - 0.2), 0.16, { n: 9, color: 0x7f8f98 });
        const f = e < 0 ? lo : hi; for (const v of [-1.3, 0, 1.3]) b.log(0, P(f, v, 0), P(f, v, 1), 0.07, { n: 7, color: DARK }); for (const y of [0.55, 0.95]) b.log(0, P(f, -1.35, y), P(f, 1.35, y), 0.05, { n: 6, color: WOOD }); solid(f, 0, 1.35, 0, 0.12, 1); }
      for (const [e, u] of [[-1, a - 0.06], [1, z + 0.06]]) box(b, 'plank', [3.1, 0.78, 0.1], u, 0, 4.62, { color: 0xd9a876 }), void e;
      //  기둥: 가까운 역과 한 덩어리로 그린다
      for (const p of mine) { const w = stops[p.leg], q = stops[p.leg + 1], l = Math.hypot(q.x - w.x, q.z - w.z), o = Math.atan2(q.x - w.x, q.z - w.z), nx = -(q.z - w.z) / l, nz = (q.x - w.x) / l, x = p.x - s.x, c = p.z - s.z, y = p.y - s.y, h = heightAt(p.x, p.z) - s.y; b.put(0, 'plain', new THREE.CylinderGeometry(0.2, 0.4, y - h + 1.4, 12), { at: [x, (y + h) / 2 - 0.1, c], color: CREAM }); b.put(0, 'plain', new THREE.CylinderGeometry(0.62, 0.72, 0.9, 12), { at: [x, h + 0.15, c], color: 0xcfc6ba }); for (const f of [0.34, 0.66]) b.put(0, 'plain', new THREE.CylinderGeometry(0.4 - 0.2 * f + 0.02, 0.4 - 0.2 * f + 0.05, 0.4, 12), { at: [x, h + (y - h) * f, c], color: CORAL });
        b.box(0, 'plain', [LANE * 2 + 1.2, 0.24, 0.32], { at: [x, y + 0.42, c], rot: [0, o, 0], color: MINT }); for (const v of [-1, 1]) { b.box(0, 'plain', [0.14, 0.14, 1.5], { at: [x + nx * v * (LANE + 0.3), y + 0.16, c + nz * v * (LANE + 0.3)], rot: [0, o, 0], color: 0x7f8f98 }); for (const e of [-0.5, 0.5]) b.put(0, 'plain', new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10), { at: [x + nx * v * (LANE + 0.12) + (q.x - w.x) / l * e, y + 0.02, c + nz * v * (LANE + 0.12) + (q.z - w.z) / l * e], rot: [0, o, PI / 2], color: 0x5f6d76, line: false }); }
        solids.push({ x: p.x, z: p.z, c: 1, s: 0, hx: 0, hz: 0, r: 0.72, top: p.y, low: 1 }); }
    }); m.add(floor); m.position.set(s.x, s.y, s.z); scene.add(m); far.push({ m, x: s.x, z: s.z, r: Math.max(12, ...mine.map((p) => Math.hypot(p.x - s.x, p.z - s.z) + 4)) });
    for (const [e, u] of [[-1, a - 0.12], [1, z + 0.12]]) { const rx = -s.dz * -e, rz = s.dx * -e; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const c = place(s, u, 0), w = (i - 0.5) * 3; signs.p.push(c[0] - rx * w, s.y + 4.62 + (j - 0.5) * 0.7, c[1] - rz * w); signs.u.push(1 - i, 1 - (k + 1 - j) / 4); } }
  });
  const face = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, map: g.makeTexture(512, 480, (c) => { stops.forEach((s, k) => { c.fillStyle = '#e58f86'; c.beginPath(); c.roundRect(4, k * 120 + 4, 504, 112, 34); c.fill(); c.lineWidth = 7; c.strokeStyle = '#fff6e2'; c.stroke(); c.fillStyle = '#fffdf2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 58px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText(s.name, 256, k * 120 + 64, 460); }); }) });
  { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(signs.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(signs.u, 2)); scene.add(new THREE.Mesh(q, face)); }
  // ───────── 줄 ─────────
  const steel = new THREE.MeshBasicMaterial({ color: 0x59616b }), grey = new THREE.Color(0x59616b); { const p = [], id = [], o = {}, n = Math.ceil(points.length / 5); for (let i = 0; i < n; i += 1) { at2(i * 5, o); const s = Math.sin(o.d), c = Math.cos(o.d); for (const [a, b] of [[0.032, 0], [0, 0.032], [-0.032, 0], [0, -0.032]]) p.push(o.x + c * a, o.y + HANG + 0.06 + b, o.z - s * a); const q = i * 4, r = (i + 1) % n * 4; for (let k = 0; k < 4; k += 1) { const u = (k + 1) % 4; id.push(q + k, r + k, q + u, q + u, r + k, r + u); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(id); steel.side = THREE.DoubleSide; scene.add(new THREE.Mesh(q, steel)); }
  function at2(i, o) { const p = points[i % points.length], a = points[(i + points.length - 2) % points.length], b = points[(i + 2) % points.length]; o.x = p[0]; o.z = p[1]; o.y = p[2] - HANG; o.d = Math.atan2(b[0] - a[0], b[1] - a[1]); }
  // ───────── 곤돌라 ─────────
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), NIL = new THREE.Vector3(1e-4, 1e-4, 1e-4), fleet = [];
  const many = (piece, tint) => { for (const m of piece.children) { const src = tint ? m.material : dry(m.userData.t), mat = new THREE.ShaderMaterial({ uniforms: src.uniforms, vertexShader: src.vertexShader, fragmentShader: src.fragmentShader, vertexColors: src.vertexColors, side: src.side }), q = new THREE.InstancedMesh(m.geometry, mat, CABS); q.frustumCulled = false; if (tint && m.userData.t !== 'line') for (let i = 0; i < CABS; i += 1) q.setColorAt(i, new THREE.Color(PAINT[i % PAINT.length])); scene.add(q); fleet.push(q); } };
  many(kit.piece((b) => hull(b, 0xffffff)), true); many(kit.piece(trim), false);
  const pane = new THREE.MeshBasicMaterial({ color: 0xd8f1f7, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }), day = new THREE.Color(0xd8f1f7), dusk = new THREE.Color(0xffd08a); { const p = [], id = []; GLASS.forEach(([c, t, b, , w, h], i) => { for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) p.push(...c.map((v, k) => v + t[k] * x * w + b[k] * y * h)); id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(id); const m = new THREE.InstancedMesh(q, pane, CABS); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); fleet.push(m); }
  //  내가 탄 한 대는 따로 그린다: 뒤에서 볼 때 비쳐 보이고, 창에는 빗방울이 맺힌다
  const ride = new THREE.Group(), film = createFilm(g.shared, g.shared), trimMe = kit.piece(trim), hulls = {}; ride.visible = false; ride.add(trimMe); { const q = film.mesh(GLASS); q.renderOrder = 4; ride.add(q); film.uniforms.uAt.value.set(0, 1.9, 0); } scene.add(ride); let body = null, ghost = false;
  const fade = (k) => { if (ghost === k) return; ghost = k; for (const q of [body, trimMe]) for (const m of q?.children || []) m.material = q === trimMe ? dry(m.userData.t, k) : kit.mat(m.userData.t, k); };
  function dress(i) { const c = i % PAINT.length; if (body) ride.remove(body); body = hulls[c] ||= kit.piece((b) => hull(b, PAINT[c])); ride.add(body); ghost = null; fade(false); }

  // ───────── 때 ─────────
  //  혼자 하기는 늘 돌고, 함께하기는 서버가 알려 준 움직임(rope)을 따라 돌거나 선다
  let base = Date.now() / 1000 % LAP - performance.now() / 1000, rope = { s: PARK, r: 0, d: 0, t0: 0 }, tick = () => (bus.frame || performance.now()) / 1000, pace = () => (MULTI ? ropeAt(rope, tick() - rope.t0)[1] : 1); let seen = -1; const phase = () => (MULTI ? ropeAt(rope, tick() - rope.t0)[0] : tick() + base);
  function advance() { const p = phase(); if (p === seen) return; seen = p; for (let i = 0; i < CABS; i += 1) cabAt(i, p, pos[i]); }
  // ───────── 타고 내리기 ─────────
  let on = false, cab = -1, me = -1, asked = 0, crewOf = new Map(), stopNext = false, told = -1, clack = 0, greeted = -99, pd = [0, 0], lv = [0, 0], last = null; const D = { x: 0, z: 0 }, pal = { x: 0, z: 0 };
  const inBox = (a, b) => [cl(a, -W, W), cl(b, -L, L)], sit = () => { [player.x, player.z] = inCab(pos[cab], D.x, D.z); }, spot = (i, a, b, up = 0) => { const c = pos[i], [x, z] = inCab(c, a, b); return [x, c.y + up, z]; }, post = (o) => (MULTI ? g.post(o) : true), riders = (i) => { let n = 0; for (const c of crewOf.values()) if (c === i) n += 1; return n; };
  const flat = (x, z) => { for (let k = 0; k <= LAST; k += 1) { const s = stops[k]; if (Math.abs(x - s.x) + Math.abs(z - s.z) > 18) continue; const [u, v] = local(s, x, z); if (Math.abs(v) < HALF && u > from(k) - 0.1 && u < to(k) + 0.1) return [k, u, v]; return null; } return null; };
  /** 탈 수 있는 곤돌라: 승강장 곁에 온 것 */
  function open() { if (on || !flat(player.x, player.z)) return -1; let best = -1, d = 2.9; for (let i = 0; i < CABS; i += 1) { const c = pos[i]; if (!(c.st >= 0) || riders(i) >= SEATS) continue; const q = Math.hypot(c.x - player.x, c.z - player.z); if (q < d) { d = q; best = i; } } return best; }
  function aboard(i, back) { on = true; cab = i; asked = 0; stopNext = false; told = -1; const n = Math.min(3, [...crewOf].filter(([id, c]) => c === i && id !== me).length); [D.x, D.z] = back ? inBox(back[1], back[2]) : SPOTS[n]; pd = [D.x, D.z]; lv = [0, 0]; pal.x = -D.x || 0.3; pal.z = D.z > 0 ? -0.4 : 0.4; last = null; dress(i); sit(); player.y = pos[i].y; player.vy = 0; player.onGround = true; g.boarded(); sound.lift('door'); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } const [k] = nextStop(i, phase()); toast(`🚡 ${back ? '타고 있던 케이블카로 돌아왔어요' : '케이블카에 탔어요'}. 다음은 ${stops[k].name}이에요`, 3800); }
  function board() { const i = open(); if (i < 0 || !g.may('boat')) return; if (!MULTI) return void aboard(i); if (performance.now() - asked < 700) return; asked = performance.now(); post({ a: 'on', c: i }); }
  const here = () => (on ? pos[cab].st : -1), quit = () => { if (!on) return; on = false; cab = -1; ride.visible = false; g.boarded(); };
  function drop(k = here()) { const s = k >= 0 ? k : nearStop(player.x, player.z), [x, z] = k >= 0 ? stepOff(pos[cab], k) : place(stops[s], (from(s) + to(s)) / 2, HALF - 0.55); quit(); player.x = x; player.z = z; player.y = stops[s].y; player.vy = 0; player.onGround = true; const m = g.pal(); if (m) m.move(player); }
  function leave() { const k = here(); if (k < 0) return; post({ a: 'off' }); drop(k); sound.lift('door'); toast(`🚡 ${stops[k].name}에 내렸어요`, 2600); }
  const label = () => { const k = here(); return k >= 0 ? `E · 🚡 ${stops[k].name}에 내리기` : g.sitting() ? null : 'E · 🚡 앉기 · 다음 역에서 내리기'; };
  function menu() { const k = here(); if (k >= 0) return { quick: leave, opts: [] }; const [n, t] = nextStop(cab, phase()); return { title: '🚡 케이블카', note: `다음은 ${stops[n].name} · ${t < 8 ? '곧 도착해요' : `${Math.ceil(t / 5) * 5}초쯤 남았어요`}`, opts: [stopNext ? ['🔕', '내리지 않고 더 타기', () => { stopNext = false; }] : ['🔔', `${stops[n].name}에서 내리기`, () => { stopNext = true; sound.lift('ding'); toast(`🔔 ${stops[n].name}에 닿으면 내려 드릴게요`, 3000); }], ['🌿', '앉아서 풍경 보기', () => g.rest()], ROOF, ...g.palMenu()] }; }
  /** 앉을 자리: 가까운 긴 의자. 의자 높이를 돌려준다 */
  function bench() { D.z = (D.z < 0 ? -1 : 1) * L; const L2 = [...crewOf].filter(([id, c]) => c === cab && id !== me).length; D.x = L2 ? cl(D.x || 0.4, -W, W) : D.x * 0.5; sit(); return BENCH; }
  // ───────── 매 장면 ─────────
  function step(dt, vx, vz) {
    advance(); const c = pos[cab], s = Math.sin(c.d), k = Math.cos(c.d); [D.x, D.z] = inBox(D.x + (vx * k - vz * s) * 0.5 * dt, D.z + (vx * s + vz * k) * 0.5 * dt); if (dt > 0) { const e = 1 - Math.exp(-dt / 0.05); lv[0] += ((D.x - pd[0]) / dt - lv[0]) * e; lv[1] += ((D.z - pd[1]) / dt - lv[1]) * e; pd = [D.x, D.z]; const dx = D.x - pal.x, dz = D.z - pal.z, d = Math.hypot(dx, dz); if (d > 0.8) { const q = (d - 0.8) / d * (1 - Math.exp(-dt * 6)); [pal.x, pal.z] = inBox(pal.x + dx * q, pal.z + dz * q); } else if (d < 0.5) { const q = (0.5 - d) * (1 - Math.exp(-dt * 6)); [pal.x, pal.z] = inBox(pal.x - (d ? dx / d : 1) * q, pal.z - (d ? dz / d : 0) * q); } } sit();
  }
  const camNear = (x, z) => Math.hypot(x - g.camera.position.x, z - g.camera.position.z);
  let haze = 0;
  function update(t, dt) {
    advance(); const R = g.far() + 10, n = g.night(); for (const q of far) q.m.visible = camNear(q.x, q.z) - q.r < R; const tint = g.tint(); face.color.copy(tint); steel.color.copy(grey).multiply(tint); pane.color.copy(day).multiply(tint).lerp(dusk, n * 0.75); pane.opacity = 0.24 + 0.2 * n;
    for (let i = 0; i < CABS; i += 1) { const c = pos[i], show = i !== cab && camNear(c.x, c.z) < R; M.compose(V.set(c.x, c.y, c.z), Q.setFromAxisAngle(UP, c.d), show ? ONE : NIL); for (const m of fleet) m.setMatrixAt(i, M);
      //  역에 들어서면 살며시 종이 울리고, 기둥을 지날 때는 덜컹한다
      if (was[i] !== c.st) { if (c.st >= 0 && was[i] === -1 && i !== cab) bus.hear(c.x, c.z, () => sound.lift('ding', 0.5), 22); was[i] = c.st; } }
    for (const m of fleet) m.instanceMatrix.needsUpdate = true;
    const at = flat(player.x, player.z); if (at && !on && t - greeted > 90) { greeted = t; toast(pace() ? '🚡 곤돌라가 쉬지 않고 와요. 곁에 오면 E로 타요' : '🚡 곤돌라가 기다리고 있어요. 곁에서 E로 타면 움직여요', 3800); }
    haze += ((on ? 0.45 : 0) - haze) * (1 - Math.exp(-dt * 0.8)); if (!on) { const k = nearStop(player.x, player.z), s = stops[k]; if (Math.hypot(s.x - player.x, s.z - player.z) < 22) { if (!g.inside?.()) sound.cable(0.6 * pace() * (1 - Math.hypot(s.x - player.x, s.z - player.z) / 22)); g.shared.uCab.value.set(s.x, s.y, s.z, Math.atan2(s.dx, s.dz)); g.shared.uCabB.value.set(4, 5.7, 4.6); } else g.shared.uCab.value.set(9999, 0, 9999, 0); return; }
    const c = pos[cab], third = g.camDist() > 1.4; ride.visible = true; ride.position.set(c.x, c.y, c.z); ride.rotation.y = c.d; fade(third); g.shared.uCab.value.set(c.x, c.y, c.z, c.d); g.shared.uCabB.value.set(1.1, 1.36, 2.5); ride.updateMatrixWorld(); { const u = film.uniforms; ride.worldToLocal(u.uEye.value.copy(g.camera.position)); u.uSky.value.copy(tint); u.uDay.value = 1 - n; u.uLamp.value = n; u.uCap.value = 0.3; }
    if (c.st >= 0) { if (told !== c.st) { told = c.st; sound.lift('ding'); if (!stopNext) toast(`🚡 ${stops[c.st].name}이에요. E로 내릴 수 있어요`, 3600); } if (stopNext && Math.abs(local(stops[c.st], c.x, c.z)[0]) < 3.6) { stopNext = false; leave(); } } else { told = -1; const k = posts.findIndex((p) => Math.hypot(p.x - c.x, p.z - c.z) < LANE + 0.5); if (k >= 0 && clack !== k + 1) sound.lift('clack'); clack = k + 1; }
    sound.cable((c.st >= 0 ? 0.35 : 0.75) * pace());
  }
  // ───────── 발밑과 부딪힘 ─────────
  function ground(x, z) { for (let k = 0; k <= LAST; k += 1) { const s = stops[k]; if (Math.abs(x - s.x) + Math.abs(z - s.z) > 18) continue; const [u, v] = local(s, x, z); if (Math.abs(v) < HALF && u > from(k) && u < to(k)) return s.y; if (Math.abs(v) < 1.15) for (const f of foot[k]) if (f) { const q = (u - f.u) * f.e / RAMP; if (q >= 0 && q <= 1) return s.y + (f.y - s.y) * q; } return -99; } return -99; }
  /** 역을 지나는 낮은 곤돌라는 앞에 선 것을 옆으로 민다 */
  function push(x, z, rad, mine) { { const h = mine && !on ? ground(x, z) : -99; if (h > -90 && h - player.y > 0.75) { const s = stops[nearStop(x, z)], [u, v] = local(s, x, z); [x, z] = place(s, u, (v < 0 ? -1 : 1) * (HALF + 0.05)); } } for (const s of stops) { if (Math.abs(x - s.x) + Math.abs(z - s.z) > 26) continue; for (const c of pos) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 9 || (mine && player.y > c.y + 1.85)) continue; const h = Math.max(heightAt(x, z), ground(x, z)); if (c.y - h > 1.9) continue; const S = Math.sin(c.d), C = Math.cos(c.d), a = dx * C - dz * S, b = dx * S + dz * C, A = 1.06 + rad, B = 1.3 + rad; if (Math.abs(a) >= A || Math.abs(b) >= B) continue; return inCab(c, (a < 0 ? -1 : 1) * A, b); } return [x, z]; } return [x, z]; }
  /** 열기구가 넘어야 하는 높이 */
  function tall(x, z) { for (let i = 0; i < LAST; i += 1) { const a = stops[i], b = stops[i + 1], dx = b.x - a.x, dz = b.z - a.z, q = cl(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), -0.02, 1.02); if (Math.hypot(a.x + dx * q - x, a.z + dz * q - z) < 9) return Math.max(...posts.filter((p) => p.leg === i).map((p) => p.y)) + 1.6; } return -99; }
  let again = null; // 끊기거나 새로 고친 사이에 타고 있던 곤돌라 [번호, x, z]
  const mark = () => (MULTI && on ? [cab, r2(D.x), r2(D.z)] : undefined);
  const crew = {
    /** 서버 소식: q 줄의 움직임 [자리, 빠르기, 더 갈 거리, 그 뒤 지난 초], on [[사람, 곤돌라], ...] */
    got(m, id) {
      me = id; if (m.no) { asked = 0; if (again || m.no === 'gone') { again = null; return; } toast({ role: '지금은 그렇게 할 권한이 없어요. 관리자에게 부탁해 보세요', full: '이 곤돌라는 꽉 찼어요. 바로 뒤에 또 와요', far: '곤돌라가 지나갔어요. 다음 것을 기다려 주세요', slow: '조금 천천히 해 주세요' }[m.no] || '지금은 할 수 없어요', 3400); return; }
      const [s, r, d, e] = m.q || [m.s, 1, null, 0], t0 = performance.now() / 1000 - e; if (rope.s !== s || rope.r !== r || rope.d !== d || Math.abs(t0 - rope.t0) > 0.35) { Object.assign(rope, { s, r, d, t0 }); seen = -1; advance(); } // 같은 움직임이면 조금 늦게 온 소식에 흔들리지 않는다
      crewOf = new Map(m.on); const c = crewOf.get(me); if (c !== undefined) { if (!on) { if (!asked || g.busy()) post({ a: 'off' }); else { const q = again; again = null; aboard(c, q); } } } else if (again && !asked) { asked = performance.now(); post({ a: 'back' }); } else if (on) { drop(); toast('케이블카에서 내렸어요', 2600); }
    },
    lost() { if (on) { again = mark(); drop(-1); toast('연결이 끊겨서 가까운 역에 내렸어요'); } crewOf = new Map(); asked = 0; last = null; },
    has: (id) => id !== me && crewOf.has(id),
    seatOf(id, q, rest) { const i = id === me ? undefined : crewOf.get(id); return i === undefined || !q ? null : spot(i, q.x, q.z, rest ? BENCH : 0); },
    palOf(id, q) { const i = crewOf.get(id); if (i === undefined) return null; const a = q ? q.x : 0, b = q ? q.z : 0; return spot(i, cl(a > 0.1 ? a - 0.6 : a + 0.6, -W, W), b > 0 ? -0.3 : 0.3); },
    /** 내 자리를 보낼 때가 되면 그 내용을. 곤돌라의 자리는 보내지 않는다 */
    report(now, f, h) { const s = last ? (now - last.at) / 1000 : 9, still = Math.hypot(...lv) < 0.1, off = last ? Math.hypot(last.x + last.v[0] * Math.min(1, s) - D.x, last.z + last.v[1] * Math.min(1, s) - D.z) : 9; if (last && f === last.f && s < 25 && off < 0.12 && Math.abs(Math.atan2(Math.sin(last.h - h), Math.cos(last.h - h))) < 0.35 && !(still && (last.v[0] || last.v[1]))) return null; const v = still ? [0, 0] : lv.map(r2); last = { at: now, f, h, x: D.x, z: D.z, v }; return { h: r2(h), s: [r2(D.x), r2(D.z), ...v] }; },
  };
  // ───────── 디딜 수 있는 윗면: 곤돌라 지붕과 역 지붕, 기둥의 가로대 ─────────
  const cap = kit.piece((b) => hull(b, 0xffffff)), tops = pos.map((c, i) => ({ shape: cap, fixed: true, low: 2, high: 2.6, R: 3, ride: 2, i, belly: 1.9, get x() { return c.x; }, get z() { return c.z; }, sync: advance, root: { visible: true, scale: { x: 1, y: 1, z: 1 }, position: { get x() { return c.x; }, get y() { return c.y; }, get z() { return c.z; } }, rotation: { get y() { return c.d; } } } }));
  stops.forEach((s, k) => tops.push({ root: far[k].m, fixed: true, x: s.x, z: s.z, R: 13, low: 4, box: 13, belly: 3.4, lid: true })); const beams = []; for (const p of posts) { const a = stops[p.leg], b = stops[p.leg + 1], l = Math.hypot(b.x - a.x, b.z - a.z), w = LANE + 0.55, nx = -(b.z - a.z) / l * w, nz = (b.x - a.x) / l * w; beams.push([p.x - nx, p.z - nz, p.x + nx, p.z + nz, p.y + 0.55]); }
  /** 타고 있던 곤돌라의 지붕으로 올라간다 / 지붕에서 안으로 들어간다 */
  function climb() { if (!on || g.sitting()) return; const i = cab; post({ a: 'top' }); quit(); sound.parkour('grab'); g.perch(tops[i], 0, 2.5, -0.55); }
  const enter = (i) => { if (on || riders(i) >= SEATS) { if (!on) toast('이 곤돌라는 꽉 찼어요'); return; } if (!g.may('boat')) return; if (!MULTI) { aboard(i); return; } if (performance.now() - asked < 700) return; asked = performance.now(); post({ a: 'on', c: i }); };
  const ROOF = ['🧗', '지붕 위로 올라가기', climb];
  advance(); for (let i = 0; i < CABS; i += 1) was[i] = pos[i].st;
  /** 곤돌라 지붕에 선 자리에서 역 지붕으로 오르는 길: 처마 바깥을 짚고 올라선다. 역이 아니면 null */
  function eave(x, z) { const k = nearStop(x, z), s = stops[k], [u, v] = local(s, x, z), b = tops[CABS + k], e = v < 0 ? -1 : 1; if (Math.hypot(x - s.x, z - s.z) > 13 || Math.abs(v) > 4.6) return null; const [ex, ez] = place(s, u, e * 4.5), [tx, tz] = place(s, u, e * 3.4); return { b, ex, ez, tx, tz }; }
  return { tops, beams, enter, eave, /** 시네마틱 모드: 첫 곤돌라가 (x, z)를 d 쪽으로 지나는 때로 맞추고 태운다 */ film(x, z, d) { if (MULTI || on) return; let best = 0, m = 1e9; for (let p = 0; p < LAP; p += 0.2) { cabAt(0, p, pos[0]); const e = Math.hypot(pos[0].x - x, pos[0].z - z) + (Math.cos(pos[0].d - d) < 0 ? 1e6 : 0); if (e < m) { m = e; best = p; } } base = best - tick(); seen = -1; advance(); aboard(0); }, mark, resume(q) { if (MULTI && Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)) again = q; }, crew, pos, ground, push, tall, step, update, board, leave, quit, menu, label, bench, phase, get close() { return open() >= 0; }, get at() { return pos[Math.max(0, open())]; }, get on() { return on; }, get cab() { return cab; }, get deck() { return pos[cab].y; }, get lift() { return haze; }, get dry() { const k = nearStop(player.x, player.z), [x, z] = place(stops[k], (from(k) + to(k)) / 2, HALF - 0.55); return { x, z }; },
    roofed: (x, z) => (on && Math.hypot(x - pos[cab].x, z - pos[cab].z) < 1.6) || (ground(x, z) > -90 && Math.abs(local(stops[nearStop(x, z)], x, z)[0]) < 6), palSeat() { const [x, y, z] = spot(cab, pal.x, pal.z); return { x, z, y }; }, marks: () => stops.map((s) => ({ x: s.x, z: s.z, name: s.name })), front: (name) => { const s = stops.find((q) => name.endsWith(q.name)); if (!s) return null; const [x, z] = place(s, 0, HALF - 0.55); return { x, z }; } };
}
