// 등대: 온 세상에 하나뿐. 바깥을 빙 두르는 계단으로 꼭대기 전망대까지 걸어 올라간다.
//  좌표: 가운데에서 거리 r, 계단 첫머리에서 잰 각 φ. 계단은 u = φ + 2πk 를 따라 높아진다
import { bus } from './bus.js?v=218';
import * as THREE from './vendor/three.module.min.js';
import { store, load, MULTI } from './save.js?v=218';
import { arch, slab } from './housekit.js?v=218';
import { clears } from './laws.js?v=218';
const PI = Math.PI, TAU = PI * 2, R = 2.5, W = 3.9, LAMP = 1.15, BASE = 4.6, H = 12, PITCH = 4.8, END = H / PITCH * TAU, HEAD = 2.7, M = 0.35, KEY = 'fow:tower:v1';
const TURN = END % TAU, HOLE = (END - HEAD / PITCH * TAU + TAU * 4) % TAU; // 전망대 넓은 쪽은 TURN~HOLE, 나머지는 계단이 올라오는 구멍
const SITES = [[75, -36], [33, 90], [72, 96], [-6, -153], [-72, -186], [75, -117]];
const rise = (u) => u / TAU * PITCH, wide = (f) => f >= TURN && f <= HOLE;

export function createTower(g) {
  const { scene, player, kit, calm } = g; let pick = null;
  try { const s = JSON.parse(load(KEY) || 'null'); if (Number.isInteger(s?.at) && SITES[s.at]) pick = s.at; } catch (_) { /* 새로 고른다 */ }
  if (pick === null && MULTI) pick = 0; // 함께하기에서는 모두 같은 자리
  if (pick === null) { pick = SITES.findIndex(([x, z]) => g.free(x, z)); if (pick < 0) pick = 0; store(KEY, JSON.stringify({ at: pick })); }
  const [X, Z] = SITES[pick]; let B = -99; for (let i = 0; i < 16; i += 1) for (const r of [0, 2.5, BASE]) B = Math.max(B, g.heightAt(X + Math.cos(i / 8 * PI) * r, Z + Math.sin(i / 8 * PI) * r)); B += 0.14;
  const A0 = Math.atan2(-Z, -X) - 0.35, polar = (x, z) => [Math.hypot(x - X, z - Z), ((Math.atan2(z - Z, x - X) - A0) % TAU + TAU) % TAU], at = (r, f) => [X + Math.cos(A0 + f) * r, Z + Math.sin(A0 + f) * r];

  // ── 딛는 높이: 지금 높이에서 한 걸음에 오를 수 있는 가장 높은 바닥
  function level(r, f, y) {
    if (r > BASE) return -Infinity; let best = 0; const top = y - B + 0.6;
    if (r >= R && r <= W) for (let u = f; u <= END; u += TAU) { const s = rise(u); if (s <= top && s > best) best = s; }
    if (H <= top && (r < R || (r <= W + 0.1 && wide(f)))) best = H; return best;
  }
  const floor = (x, z, y) => { const [r, f] = polar(x, z); return B + level(r, f, y); };
  function ok(r, f, y, hop) {
    if (r >= W + 0.4 || (hop && r >= W)) return true; const h = level(r, f, y); if (hop && clears(y - B - h) && (y - B >= H ? r >= LAMP + 0.4 : r >= R + M)) return true; // 난간보다 높이 뛰었으면 넘어간다
    if (h >= H - 0.001) return r >= LAMP + 0.4 && (r <= R - 0.25 || (wide(f) && (HOLE - f) * r > M && r <= W - M));
    if (h > 0.001) return r >= R + M && (h < 0.55 || r <= W - M);
    return r >= R + M && (rise(f) > HEAD - 0.2 || rise(f) < 0.55); // 계단 밑: 머리가 닿지 않는 곳만. 첫머리 몇 단은 옆에서도 오른다
  }
  /** 이 자리에 있는 난간들 [윗면 높이, 가운데에서 거리]: 계단 바깥쪽, 전망대 둘레, 계단이 올라오는 구멍 둘레 */
  function railsAt(r, f) {
    const L = []; if (Math.abs(r - (W - 0.04)) < 0.3) { for (let u = f; u <= END; u += TAU) if (u >= 0.62 / PITCH * TAU) L.push([B + rise(u) + 1, W - 0.04]); if (wide(f)) L.push([B + H + 1, W - 0.04]); }
    if (Math.abs(r - (R - 0.05)) < 0.3 && !wide(f)) L.push([B + H + 1, R - 0.05]); return L;
  }
  /** 플레이어 걸음: 난간과 벽을 따라 미끄러진다 */
  function walk(x, z, hop = false) {
    const [r0, f0] = polar(player.x, player.z), [r, f] = polar(x, z), y = player.y; if (!ok(r0, f0, y, hop) && r0 < W && r0 > W - M && level(r0, f0, y) > 0.55) { const [a, b] = at(W - M - 0.01, f0); return { x: a, z: b }; } /* 난간 바로 곁에 내려섰으면 안쪽으로 */ if (!ok(r0, f0, y, hop)) { const [a, b] = push(x, z, 0.4); return { x: a, z: b }; }
    if (ok(r, f, y, hop)) return { x, z }; for (const [a, b] of [[r0, f], [r, f0]]) if (ok(a, b, y, hop)) { const [p, q] = at(a, b); return { x: p, z: q }; } return { x: player.x, z: player.z };
  }
  function push(x, z, rad) { const d = Math.hypot(x - X, z - Z), min = W + rad; if (d >= min) return [x, z]; const k = d > 1e-4 ? min / d : 0; return k ? [X + (x - X) * k, Z + (z - Z) * k] : [X + min, Z]; }
  // ── 카메라가 탑과 계단 속으로 들어가지 않게
  function air(x, y, z) {
    const h = y - B; if (h > H + 3.4) return true; const [r, f] = polar(x, z); if (r > W + 0.25) return true;
    if (r < R + 0.22 && h < H + 0.25) return false; if (r < LAMP + 0.25) return false; if (h > H - 0.4 && h < H + 0.25 && (r < R || wide(f))) return false;
    if (r > R) for (let u = f; u <= END; u += TAU) { const s = rise(u); if (h < s + 0.25 && (h > s - 0.45 || s < HEAD)) return false; } return true;
  }
  function clip(x0, y0, z0, x1, y1, z1) {
    if (Math.hypot(x0 - X, z0 - Z) > 20) return 1; const free = (k) => air(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k);
    for (let i = 1; i <= 32; i += 1) if (!free(i / 32)) { let a = (i - 1) / 32, b = i / 32; for (let n = 0; n < 7; n += 1) { const c = (a + b) / 2; if (free(c)) a = c; else b = c; } return Math.max(0.04, a - 0.02); } return 1;
  }

  // ───────── 모양 ─────────
  const WOOD = 0xcb9264, RED = 0xe9705f, WHITE = 0xfff6ea, xy = (r, f) => [Math.cos(f) * r, Math.sin(f) * r];
  const ring = (a, b, f0, f1, n) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i += 1) { const p = xy(b, f0 + (f1 - f0) * i / n); if (i) s.lineTo(...p); else s.moveTo(...p); } for (let i = n; i >= 0; i -= 1) s.lineTo(...xy(a, f0 + (f1 - f0) * i / n)); s.closePath(); return s; };
  const plate = (shape, depth, k = 0.6) => { const q = slab(shape, depth).rotateX(PI / 2), u = q.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return q; }; // 윗면이 y=0
  const lathe = (pts, tu, tv, n = 44) => { const q = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), u = q.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * tu, u.getY(i) * tv); return q; };
  const root = kit.piece((b) => {
    b.put(0, 'stone', lathe([[BASE + 0.1, -3], [BASE, -0.1], [BASE - 0.08, 0], [0.01, 0]], 12, 1.6), { color: 0xe6ddd2 });
    b.put(0, 'stone', lathe([[R + 0.02, 0], [R + 0.02, 1.5]], 7, 0.8), { color: 0xe6ddd2 }); for (let i = 0; i < 5; i += 1) { const y = 1.5 + i * 2.1; b.put(0, 'plain', lathe([[R, y], [R, Math.min(y + 2.1, H - 0.12)]], 5, 0.8), { color: i % 2 ? WHITE : RED, line: false }); } b.put(0, 'plain', new THREE.TorusGeometry(R + 0.02, 0.09, 8, 44), { at: [0, 1.5, 0], rot: [PI / 2, 0, 0], color: 0xf2eae0 });
    // 계단: 아래쪽은 돌로 속을 채우고, 머리 위로 높아지면 나무 받침으로 바꾼다
    const N = 72, du = END / N; for (let i = 0; i < N; i += 1) {
      const u = i * du, s = rise(u + du / 2), low = s < HEAD - 0.2, f = u; if (low) b.put(0, 'stone', plate(ring(R - 0.05, W, f, f + du, 2), s, 0.62), { at: [0, s - 0.1, 0], color: 0xe0d7cb, line: false });
      b.put(0, 'plank', plate(ring(R - 0.05, W + 0.06, f - 0.015, f + du + 0.015, 2), low ? 0.12 : 0.2), { at: [0, s, 0], color: i % 2 ? 0xe6b98a : 0xdcac7c });
      if (!low && i % 4 === 0) { const c = f + du / 2, [x0, z0] = xy(R - 0.02, c), [x1, z1] = xy(W - 0.15, c); b.log(0, [x0, s - 1.15, z0], [x1, s - 0.22, z1], 0.07, { n: 7, color: WOOD, ends: false }); }
    }
    // 난간
    const post = (r, f, y) => { const [x, z] = xy(r, f); b.log(0, [x, y - 0.12, z], [x, y + 1.02, z], 0.055, { n: 7, color: WOOD }); return [x, y + 0.96, z]; };
    const fence = (pts) => { let p = null; for (const [r, f, y] of pts) { const q = post(r, f, y); if (p) { b.log(0, p, q, 0.05, { n: 6, color: 0xe0b27e, ends: false }); b.log(0, [p[0], p[1] - 0.45, p[2]], [q[0], q[1] - 0.45, q[2]], 0.032, { n: 6, color: 0xe0b27e, ends: false }); } p = q; } };
    const run = (r, f0, f1, n, y) => Array.from({ length: n + 1 }, (_, i) => { const f = f0 + (f1 - f0) * i / n; return [r, f, y(f)]; });
    const first = 0.62 / PITCH * TAU, over = END + (HOLE - TURN); fence([...run(W - 0.04, first, END, 34, rise), ...run(W - 0.04, END, over - 0.03, 7, () => H).slice(1), [(R + W) / 2, over - 0.03, H], ...run(R - 0.05, over - 0.03, END + TAU - 0.02, 8, () => H)]);
    // 전망대
    b.put(0, 'plank', plate(ring(0.5, R + 0.04, 0, TAU, 44), 0.24), { at: [0, H, 0], color: 0xe6b98a }); b.put(0, 'plank', plate(ring(R - 0.02, W + 0.08, TURN, HOLE, 14), 0.24), { at: [0, H, 0], color: 0xe6b98a });
    for (let i = 0; i < 3; i += 1) { const f = TURN + 0.25 + i * 0.6, [x0, z0] = xy(R, f), [x1, z1] = xy(W - 0.2, f); b.log(0, [x0, H - 1.3, z0], [x1, H - 0.2, z1], 0.09, { n: 7, color: WOOD, ends: false }); }
    // 등실
    b.put(0, 'plain', new THREE.CylinderGeometry(1.05, 1.12, 0.8, 24), { at: [0, H + 0.4, 0], color: WHITE }); b.put(0, 'pane', new THREE.CylinderGeometry(0.92, 0.92, 1.5, 24, 1, true), { at: [0, H + 1.55, 0], line: false });
    for (let i = 0; i < 8; i += 1) { const [x, z] = xy(0.96, i / 8 * TAU); b.log(0, [x, H + 0.75, z], [x, H + 2.35, z], 0.045, { n: 6, color: 0x6b5348, ends: false }); } for (const y of [0.82, 2.3]) b.put(0, 'plain', new THREE.TorusGeometry(1.0, 0.075, 8, 28), { at: [0, H + y, 0], rot: [PI / 2, 0, 0], color: 0x6b5348 });
    b.put(0, 'plain', lathe([[0.02, 2.3], [1.42, 2.3]].reverse(), 4, 1, 28), { at: [0, H, 0], color: 0xffe9cf, line: false }); b.put(0, 'plain', lathe([[1.42, 2.3], [1.4, 2.42], [0.95, 2.86], [0.45, 3.2], [0.01, 3.34]], 5, 1, 28), { at: [0, H, 0], color: RED }); b.put(0, 'plain', new THREE.SphereGeometry(0.15, 12, 9), { at: [0, H + 3.44, 0], color: 0xf6cf6a }); b.log(0, [0, H + 3.5, 0], [0, H + 4.1, 0], 0.025, { n: 6, color: 0x6b5348 });
    // 문과 창: 문은 계단 밑 트인 곳에, 창은 계단을 오르며 스쳐 지나는 높이에
    const wall = (f, y, draw) => { b.base = new THREE.Matrix4().makeRotationY(PI / 2 - f).setPosition(...((p) => [p[0], y, p[1]])(xy(R - 0.04, f))); draw(); b.base = null; };
    wall(TAU * 0.8, 0, () => { const o = arch(1.5, 2.3), h = arch(1.12, 2.08); o.holes.push(h); b.put(0, 'plain', slab(o, 0.26, 0.03), { color: WOOD }); b.put(0, 'plank', slab(arch(1.12, 2.08), 0.16), { color: 0x79a9a4, line: false }); for (const y of [0.55, 1.4]) b.box(0, 'plain', [0.86, 0.09, 0.05], { at: [-0.08, y, 0.18], color: 0x6b5348 }); b.put(0, 'plain', new THREE.SphereGeometry(0.065, 10, 8), { at: [0.38, 1.05, 0.22], color: 0xf6cf6a }); });
    for (const u of [2.6, 5.0, 7.6, 10.2, 12.9]) wall(u, rise(u) + 1.55, () => { b.put(0, 'pane', new THREE.CylinderGeometry(0.34, 0.34, 0.16, 22), { at: [0, 0, 0.02], rot: [PI / 2, 0, 0], line: false }); b.put(0, 'plain', new THREE.TorusGeometry(0.36, 0.075, 8, 22), { at: [0, 0, 0.08], color: WOOD }); for (const q of [0, PI / 2]) b.box(0, 'plain', [0.68, 0.045, 0.05], { at: [0, 0, 0.12], rot: [0, 0, q], color: WOOD }); });
  });
  root.position.set(X, B, Z); root.rotation.y = -A0; scene.add(root);

  // ── 불빛: 밤이면 두 줄기 빛이 천천히 돈다
  const beam = new THREE.Group(), LEN = 118, cone = new THREE.CylinderGeometry(8.5, 0.35, LEN, 24, 12, true).translate(0, LEN / 2, 0).rotateZ(-PI / 2 - 0.115);
  const light = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying float vL; varying vec3 vN, vV; void main() { vL = length(position) / 118.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vL; varying vec3 vN, vV; void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * uK * e * pow(1.0 - clamp(vL, 0.0, 1.0), 1.7), 1.0); }' });
  for (const s of [0, PI]) { const m = new THREE.Mesh(cone, light); m.rotation.y = s; m.renderOrder = 11; m.frustumCulled = false; beam.add(m); } beam.position.set(X, B + H + 1.55, Z); scene.add(beam);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: g.makeTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,240,200,1)'); q.addColorStop(0.3, 'rgba(255,214,140,.45)'); q.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.position.copy(beam.position); halo.scale.setScalar(6.5); halo.renderOrder = 11; scene.add(halo);

  // ── 자리 비우기: 풀, 주울 것
  g.shared.uHomeA.value[5].set(X, Z, 4.45, 4.45); g.shared.uHomeB.value[5].set(1, 0); for (let i = g.pickups.length - 1; i >= 0; i -= 1) { const p = g.pickups[i]; if (!p.once && Math.hypot(p.x - X, p.z - Z) < BASE + 0.5) { g.setVisible(p, false); g.pickups.splice(i, 1); } }
  let told = -999, been = false; const [fx, fz] = at(5.6, 0.35), near = (p = player) => Math.hypot(p.x - X, p.z - Z) < 7;
  return {
    x: X, z: Z, base: B, H, rail: Array.from({ length: 41 }, (_, i) => { const f = TURN + (HOLE - TURN) * i / 40, [x, z] = at(W + 0.02, f); return [x, B + H + 0.92, z]; }), OUT: W - 0.04, IN: R - 0.05, railsAt, floor, walk, clip, air, ok, polar, at, near, rise, END,
    front: { x: fx, z: fz, yaw: Math.atan2(fx - X, fz - Z) }, push: (x, z, rad) => push(x, z, rad),
    ground: (x, z) => (Math.hypot(x - X, z - Z) <= BASE ? B : -Infinity),
    get up() { return near() && player.y > B + 0.25 && Math.hypot(player.x - X, player.z - Z) < W; }, // 계단이나 전망대 위
    update(t) {
      { const d = bus.days(); if (d !== null) t = d * 960; } // 함께하기: 모두 같은 쪽을 비춘다
      const n = g.night(); const c = g.camera.position, close = Math.min(1, Math.max(0, (Math.hypot(c.x - X, c.y - B - H - 1.5, c.z - Z) - 5) / 16)); light.uniforms.uK.value = (0.1 + 0.4 * close) * n; /* 등불 곁에서는 옅게 */ beam.visible = halo.visible = n > 0.02; halo.material.opacity = 0.85 * n; beam.rotation.y = calm ? 0.6 : -(t * 0.24) % TAU; g.shared.uBeam.value.set(X, Z, beam.rotation.y, n > 0.02 ? n : 0);
      if (near() && player.onGround && player.y > B + H - 0.05 && t - told > 150) { told = t; g.toast(been ? '등대 꼭대기예요. 바람이 시원해요' : '🗼 등대 꼭대기에 올랐어요. 온 세상이 내려다보여요', 4600); if (!been) g.sound.sky?.('first'); been = true; }
    },
  };
}
