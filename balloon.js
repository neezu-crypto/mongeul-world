// 열기구: 북쪽 풀밭 한가운데에 하나. 여섯 명까지 탄다. 누구나 밧줄에 묶인 채 오르내릴 수 있고, 권한이 있는 사람은 밧줄을 풀고 몰 수 있다.
//  조종하는 사람이 없을 때는 '언제 어디서 출발했는가'만 알면 누구나 같은 자리를 계산한다(shared.js airPos). 조종할 때만 자리와 속도를 보낸다
import * as THREE from './vendor/three.module.min.js';
import { PADS, VOLC, AIR, airPos, seaEdge, seaClamp, MID, HALF } from './shared.js?v=230';
import { load, MULTI } from './save.js?v=230';
import { AHEAD, bus } from './bus.js?v=230';
import { BRACE, ELASTIC, MASS, crash, flung } from './laws.js?v=230';
const PI = Math.PI, TAU = PI * 2, FLOOR = 0.34, BX = 1.6, BZ = 1.25, MOUTH = 4.5, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const SEATS = [[-0.95, -0.62], [0.95, -0.62], [0, -0.62], [-0.95, 0.62], [0.95, 0.62], [0, 0.62]];
const SITES = [[AIR.x, AIR.z], [6, -166], [-3, -228]]; // 뒤의 자리는 첫 자리에 이미 내 집이나 물건이 있을 때만
const SITE = (() => {
  if (MULTI) return SITES[0]; const read = (k) => { try { return JSON.parse(load(k) || 'null'); } catch (_) { return null; } }, hit = (o, x, z, r) => o && Number.isFinite(o.x) && Math.hypot(o.x - x, o.z - z) < r, homes = read('fow:home:v1')?.list || [], L = [...(read('fow:wood:v1')?.things || []), read('fow:tent:v1')?.pos];
  return SITES.find(([x, z]) => !homes.some((o) => hit(o, x, z, 11)) && !L.some((o) => hit(o, x, z, 5))) || SITES[0];
})();

export function createBalloon(g) {
  const { scene, player, kit, sound, toast, calm } = g, [X, Z] = SITE; let Y = -99; for (let a = -2; a <= 2; a += 0.5) for (let b = -2; b <= 2; b += 0.5) Y = Math.max(Y, g.heightAt(X + a, Z + b));
  for (let i = g.pickups.length - 1; i >= 0; i -= 1) { const p = g.pickups[i]; if (!p.once && Math.hypot(p.x - X, p.z - Z) < 2.6) { g.setVisible(p, false); g.pickups.splice(i, 1); } } // 바구니 밑에 깔린 것은 치운다

  // ───────── 모양 ─────────
  const C = [0xffb3bd, 0xfff3d9, 0xffd889, 0xfff3d9, 0x9fd8c6, 0xfff3d9, 0xa9cdf0, 0xfff3d9, 0xffb3bd, 0xfff3d9, 0xffd889, 0xfff3d9, 0x9fd8c6, 0xfff3d9, 0xa9cdf0, 0xfff3d9], N = C.length;
  const edge = new THREE.CatmullRomCurve3([[0.95, 0], [1.9, 1.3], [3.5, 3.2], [4.75, 5.3], [5.2, 7.4], [4.75, 9.5], [3.2, 11.1], [1.3, 11.9], [0.02, 12.05]].map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(26), high = MOUTH + 12.05;
  /** 천 한 폭. 가운데가 살짝 부풀어 이음매가 보인다 */
  const gore = (i, from, to, out = 0) => { const n = 5, p = [], u = [], id = [], P = edge.slice(from, to + 1); for (let r = 0; r < P.length; r += 1) for (let k = 0; k <= n; k += 1) { const a = (i + k / n) / N * TAU, q = P[r].x * (1 + 0.045 * Math.sin(PI * k / n)) + out; p.push(Math.sin(a) * q, P[r].y, Math.cos(a) * q); u.push(k / n * 0.5, P[r].y * 0.12); } for (let r = 0; r < P.length - 1; r += 1) for (let k = 0; k < n; k += 1) { const a = r * (n + 1) + k, b = a + n + 1; id.push(a, a + 1, b, a + 1, b + 1, b); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(id); q.computeVertexNormals(); return q; };
  const bag = kit.piece((b) => {
    for (let i = 0; i < N; i += 1) b.put(0, 'plain', gore(i, 0, 26), { at: [0, MOUTH, 0], color: C[i], line: false });
    for (let i = 0; i < N; i += 1) { const q = gore(i, 0, 26, -0.05), d = q.index.array; for (let k = 0; k < d.length; k += 3) { const e = d[k]; d[k] = d[k + 1]; d[k + 1] = e; } q.computeVertexNormals(); b.put(0, 'plain', q, { at: [0, MOUTH, 0], color: C[i], line: false }); } // 안감
    b.put(0, 'plain', new THREE.TorusGeometry(0.98, 0.075, 8, 28), { at: [0, MOUTH, 0], rot: [PI / 2, 0, 0], color: 0xc98f5e });
  }), skirt = kit.piece((b) => { for (let i = 0; i < N; i += 1) { const a = (i + 0.5) / N * TAU; b.put(0, 'plain', new THREE.CircleGeometry(0.52, 14, PI, PI), { at: [Math.sin(a) * 5.36, MOUTH + 7.4, Math.cos(a) * 5.36], rot: [0, a, 0], scale: [1.75, 1.3, 1], color: C[(i + 2) % N === 0 ? 0 : (i % 2 ? 0 : 4)], line: false }); } b.put(0, 'plain', new THREE.TorusGeometry(5.37, 0.06, 6, 64), { at: [0, MOUTH + 7.42, 0], rot: [PI / 2, 0, 0], color: 0xe9b98c, line: false }); });
  const basket = kit.piece((b) => {
    const W = 0xd9a566, D = 0xb9804a, bar = 0x9a6a45; b.box(0, 'plank', [BX * 2 - 0.1, 0.12, BZ * 2 - 0.1], { at: [0, FLOOR - 0.06, 0], color: 0xe6b98a });
    //  바구니 결: 가로로 엮은 띠를 엇갈려 쌓는다
    for (let r = 0; r < 6; r += 1) { const y = FLOOR + 0.03 + r * 0.145, c = r % 2 ? W : 0xe4b678; for (const s of [-1, 1]) { b.box(0, 'plain', [BX * 2, 0.13, 0.1], { at: [0, y, s * BZ], color: c }); b.box(0, 'plain', [0.1, 0.13, BZ * 2], { at: [s * BX, y, 0], color: c }); } }
    for (const s of [-1, 1]) { for (let i = 0; i <= 6; i += 1) b.log(0, [-BX + i * BX / 3, 0.2, s * (BZ + 0.045)], [-BX + i * BX / 3, FLOOR + 0.85, s * (BZ + 0.045)], 0.035, { n: 6, color: D, line: false }); for (let i = 1; i < 5; i += 1) b.log(0, [s * (BX + 0.045), 0.2, -BZ + i * BZ / 2.5], [s * (BX + 0.045), FLOOR + 0.85, -BZ + i * BZ / 2.5], 0.035, { n: 6, color: D, line: false }); }
    const top = FLOOR + 0.92; for (const s of [-1, 1]) { b.log(0, [-BX - 0.04, top, s * BZ], [BX + 0.04, top, s * BZ], 0.085, { n: 8, color: 0xc4574f }); b.log(0, [s * BX, top, -BZ], [s * BX, top, BZ], 0.085, { n: 8, color: 0xc4574f }); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.log(0, [x * BX, 0.2, z * BZ], [x * (BX - 0.62), 3.35, z * (BZ - 0.45)], 0.045, { n: 7, color: bar }); b.log(0, [x * (BX - 0.62), 3.35, z * (BZ - 0.45)], [x * 0.7, MOUTH, z * 0.7], 0.022, { n: 5, color: 0x8a6a58, line: false }); }
    for (const s of [-1, 1]) { b.log(0, [-BX + 0.62, 3.35, s * (BZ - 0.45)], [BX - 0.62, 3.35, s * (BZ - 0.45)], 0.05, { n: 7, color: bar }); b.log(0, [s * (BX - 0.62), 3.35, -BZ + 0.45], [s * (BX - 0.62), 3.35, BZ - 0.45], 0.05, { n: 7, color: bar }); } b.log(0, [-BX + 0.62, 3.35, 0], [BX - 0.62, 3.35, 0], 0.05, { n: 7, color: bar });
    b.put(0, 'plain', new THREE.CylinderGeometry(0.2, 0.26, 0.34, 12), { at: [0, 3.5, 0], color: 0x8fa3ad });
    for (const [x, z] of [[-0.8, 1], [0.8, 1], [-0.8, -1], [0.8, -1]]) { b.put(0, 'plain', new THREE.IcosahedronGeometry(0.2, 2), { at: [x, FLOOR + 0.42, z * (BZ + 0.24)], scale: [0.85, 1.25, 0.8], color: 0xf2dfb8 }); b.log(0, [x, FLOOR + 0.62, z * (BZ + 0.2)], [x, FLOOR + 0.92, z * BZ], 0.025, { n: 5, color: 0x8a6a58, line: false }); }
  });
  const root = new THREE.Group(); root.add(bag, skirt, basket); scene.add(root);
  //  불꽃과, 밤에 천이 등불처럼 비치는 빛
  const add = (color, side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side, fog: false }), fire = [0xffa03e, 0xffeb9c].map((c) => { const m = add(c); m.blending = THREE.NormalBlending; return m; }), cone = new THREE.ConeGeometry(0.24, 1.5, 12, 1, true).translate(0, 0.75, 0), flames = fire.map((m, i) => { const q = new THREE.Mesh(cone, m); q.position.y = 3.68; q.scale.setScalar(i ? 0.58 : 1); root.add(q); return q; });
  const gl = new THREE.LatheGeometry(edge.map((p) => new THREE.Vector2(p.x * 1.05 + 0.05, p.y)), 32), gc = new Float32Array(gl.attributes.position.count * 3); for (let i = 0; i < gl.attributes.position.count; i += 1) { const k = (1 - gl.attributes.position.getY(i) / 12.6) ** 1.3; gc[i * 3] = k; gc[i * 3 + 1] = k * 0.62; gc[i * 3 + 2] = k * 0.28; } gl.setAttribute('color', new THREE.BufferAttribute(gc, 3)); const warm = add(0xffffff, THREE.FrontSide); warm.vertexColors = true; const glow = new THREE.Mesh(gl, warm); glow.position.y = MOUTH; root.add(glow);
  //  땅에 남는 것: 밧줄 얼레, 이름판, 바람 깃발
  const camp = kit.piece((b) => {
    b.log(0, [-0.34, 0.16, 0], [0.34, 0.16, 0], 0.15, { n: 12, color: 0xd9b27c }); for (const s of [-1, 1]) b.box(0, 'plank', [0.08, 0.42, 0.42], { at: [s * 0.36, 0.1, 0], color: 0xa8744a });
  }); camp.position.set(X, Y, Z); const sx = 2.7, sz = 2.5, sy = g.heightAt(X + sx, Z + sz) - Y;
  const post = kit.piece((b) => { b.log(0, [sx, sy - 0.3, sz], [sx, sy + 1.75, sz], 0.075, { n: 7, color: 0x8b5b40 }); b.box(0, 'plank', [1.7, 0.76, 0.09], { at: [sx, sy + 1.45, sz + 0.09], color: 0xd9a876 }); }); post.position.set(X, Y, Z);
  const board1 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.68), new THREE.MeshBasicMaterial({ transparent: true, map: g.makeTexture(384, 164, (c) => { c.fillStyle = '#e58f86'; c.beginPath(); c.roundRect(6, 6, 372, 152, 30); c.fill(); c.lineWidth = 8; c.strokeStyle = '#fff6e2'; c.stroke(); c.fillStyle = '#fffdf2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 52px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText('열기구', 192, 60); c.font = '600 29px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText('구름 밑까지 천천히', 192, 116); }) })); board1.position.set(sx, sy + 1.45, sz + 0.145); post.add(board1);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xc9a06a })); rope.position.set(X, Y + 0.2, Z); rope.frustumCulled = false; scene.add(camp, post, rope); const ropeC = new THREE.Color(0xc9a06a);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 10).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: g.makeTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(30,54,38,.9)'); q.addColorStop(0.55, 'rgba(30,54,38,.55)'); q.addColorStop(1, 'rgba(30,54,38,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), transparent: true, opacity: 0.4, depthWrite: false })); { const p = shade.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { p.setXYZ(i, p.getX(i) * 11, g.heightAt(X + p.getX(i) * 11, Z + p.getZ(i) * 11) + 0.06, p.getZ(i) * 11); } } shade.position.set(X, 0, Z); shade.renderOrder = 1; scene.add(shade);

  // ───────── 자리 ─────────
  const HOME = { x: X, z: Z }, r2 = (v) => Math.round(v * 100) / 100, OFF = [X - AIR.x, Z - AIR.z]; // 혼자 하기에서 자리를 옮겨 세웠을 때의 차이
  let last = null, S = { x: AIR.x, z: AIR.z, h: 0, go: 'stay', at: 0 }, by = -1, base = null, P = { x: X, z: Z, h: 0 }, vel = [0, 0, 0], seen = -1, on = false, helm = false, slot = 0, crewIds = SEATS.map(() => -1), asked = 0, ride = null, wantHelm = false, burn = 0, nextBurn = 0, rising = 0, arrived = true, me = -1, D = { x: 0, z: 0 }, lv = [0, 0], pd = [0, 0], hinted = -99; const pal = { x: 0, z: 0 };
  /** 있어야 할 자리. 다른 사람이 조종하면 마지막 속도로 이어 어림한다 */
  function want() { const now = performance.now(); if (by >= 0 && base) { const k = Math.min(AHEAD, (now - base.at) / 1000); return [base.x + base.v[0] * k, base.z + base.v[1] * k, base.h + base.v[2] * k, false]; } const [x, z, h, end] = airPos(S, now); return [x + OFF[0], z + OFF[1], h, end]; }
  const homeAt = () => Math.hypot(P.x - X, P.z - Z) < 1.2, pose = { x: X, y: Y, z: Z };
  /** 바구니가 내려앉을 수 있는 가장 낮은 곳: 땅과 물낯, 나무와 집 위 */
  const flat = (x, z) => { let v = -99; for (const a of [-1.4, 0, 1.4]) for (const b of [-1.1, 0, 1.1]) v = Math.max(v, g.heightAt(x + a, z + b)); return Math.max(v, g.waterY + 0.12) - Y; }, floor = (x, z) => Math.max(flat(x, z), g.tall(x, z) - Y, Math.hypot(x - VOLC.x, z - VOLC.z) < VOLC.lava + 4 ? VOLC.lavaY + 8 - Y : -99); // 용암 위로는 내려앉지 않는다
  /** 내려앉을 수 있는 바닥: 땅과 착륙장, 그리고 대저택 지붕 */
  const perch = (x, z) => Math.max(flat(x, z), g.roof(x, z) - Y), onRoof = () => { const h = g.roof(P.x, P.z); return h > -90 && Math.abs(P.h + Y - h) < 0.4; };
  /** 지붕에 앉았거나 내려앉는 중이고, 내가 그 지붕 위에 있는가 */
  const overRoof = () => { const h = g.roof(P.x, P.z); return h > -90 && P.h + Y - h < 2.1 && P.h + Y - h > -0.5 && Math.abs(player.y - pose.y) < 2.4; };
  const wetAt = () => g.heightAt(P.x, P.z) < g.waterY + 0.25, low = () => { if (homeAt()) return P.h < 0.4 && (helm || S.go !== 'up'); return P.h - perch(P.x, P.z) < 0.35 && (!wetAt() || onRoof()) && Math.hypot(...vel) < 1 && (by >= 0 || S.go === 'stay'); };
  function advance(t) {
    if (t === seen) return; const dt = seen < 0 ? 0 : cl(t - seen, 0, 0.5); seen = t;
    if (!helm) { const [x, z, h] = want(), k = 1 - Math.exp(-dt / 0.4), ox = P.x, oz = P.z, oh = P.h; if (Math.hypot(x - P.x, z - P.z) > 30 || Math.abs(h - P.h) > 14) P = { x, z, h }; else { P.x += (x - P.x) * k; P.z += (z - P.z) * k; P.h += (h - P.h) * k; if (Math.abs(h - P.h) < 0.004) P.h = h; if (dt > 0) vel = [(P.x - ox) / dt, (P.z - oz) / dt, (P.h - oh) / dt]; } }
    const k = calm ? 0 : cl((P.h - 0.5) / 12); pose.x = P.x + Math.sin(t * 0.31) * 0.45 * k; pose.z = P.z + Math.sin(t * 0.23 + 1) * 0.45 * k; pose.y = Y + P.h + Math.sin(t * 0.6) * 0.09 * k; root.position.set(pose.x, pose.y, pose.z);
  }
  /** 조종: 바람을 타듯 천천히 속도가 붙는다. 앞에 무엇이 있어도 스스로 피하지 않는다. 풍선은 스치고 바구니만 부딪친다 */
  let gear = 1; const setGear = (k) => { if (!helm || !AIR.GEARS[k]) return; gear = k; sound.gear(k); const [i, n, v] = AIR.GEARS[k]; toast(`${i} 최대 속도: ${n} (초당 ${v}m)`, 2600); };
  let bangAt = -1e9, thrownAt = -1e9;
  /** 바구니의 빠르기가 갑자기 바뀌었다 */
  function felt(dx, dz, dy = 0) { const v = Math.hypot(dx, dz, dy), n = performance.now(); if (v < 0.5) return; if (v > 1 && n - bangAt > 260) { bangAt = n; if (on) sound.thud('basket', cl(v / 10)); else bus.hear(P.x, P.z, () => sound.thud('basket', cl(v / 10)), 70); } const h = Math.hypot(dx, dz); if (MULTI && helm && h >= 3) g.post({ a: 'jolt', l: [r2(dx), r2(dz)] }); jar(dx, dz, v); }
  function jar(dx, dz, v = Math.hypot(dx, dz)) {
    if (!on) return; const h = Math.hypot(dx, dz); if (h > 0.5) offRim(); g.crash.shake(v, -dx, -dz); const r = h > 0.5 && flung(h, helm ? BRACE.helm : BRACE.stand); if (!r) return; if (r.k !== 'fly' || g.crash.soft || performance.now() - thrownAt < 10000) { g.crash.reel(); return; }
    thrownAt = performance.now(); if (helm) free(true); quit(); g.crash.tumble(); g.thrown(-dx / h * r.v, r.up, -dz / h * r.v);
  }
  const RISE = 0.35;
  function drive(dt, t, mx, mz, lift) {
    if (!(dt > 0)) return; dt = Math.min(dt, 0.1); const n = Math.hypot(mx, mz), gap = P.h - floor(P.x, P.z), top = AIR.GEARS[gear][2], landed = P.h - perch(P.x, P.z) < 0.3 && gap < 0.3 && lift <= 0 && vel[2] < 0.6, e = 1 - Math.exp(-dt / (n && !landed ? 1.3 : landed ? 0.25 : 1.6)), go = landed ? 0 : top;
    vel[0] += ((n ? mx / n * go : 0) - vel[0]) * e; vel[1] += ((n ? mz / n * go : 0) - vel[1]) * e; let up = lift * AIR.UP; if (P.h > AIR.MAX - 4 && up > 0) up *= cl((AIR.MAX - P.h) / 4); vel[2] += (up - vel[2]) * (1 - Math.exp(-dt / 0.7));
    if (lift < 0 && gap < 0.4 && (!landed || wetAt()) && t - hinted > 6 && (wetAt() || floor(P.x, P.z) - perch(P.x, P.z) > 0.3)) { hinted = t; toast(wetAt() ? '🌊 물 위에는 내릴 수 없어요. 땅 위로 가 주세요' : '🌳 여기에는 내려앉을 수 없어요. 트인 땅이나 착륙장으로 가 주세요'); }
    //  바다 끝: 섬 쪽으로 부는 바람이 되민다
    { const E = HALF - 26; for (const [i, q] of [[0, P.x - MID], [1, P.z - MID]]) { const over = Math.abs(q) - E; if (over > 0) { vel[i] -= Math.sign(q) * Math.min(1, over / 14) * 20 * dt; if (t - hinted > 8) { hinted = t; toast('🌬️ 바람이 섬 쪽으로 되밀어요'); } } } }
    const inside = floor(P.x, P.z) > P.h + RISE, k = Math.max(1, Math.ceil(Math.hypot(vel[0], vel[1]) * dt / 0.4)), h = dt / k; let jx = 0, jz = 0;
    for (let i = 0; i < k; i += 1) {
      const x = seaClamp(P.x + vel[0] * h, 9), z = seaClamp(P.z + vel[1] * h, 9), wall = (a, b) => floor(a, b) > P.h + RISE;
      if (inside || !wall(x, z)) { P.x = x; P.z = z; const f = floor(x, z); if (f > P.h && f <= P.h + RISE) P.h = f; continue; }
      const bx = wall(x, P.z), bz = wall(P.x, z), v = Math.hypot(vel[0], vel[1]) || 1; let nx = -vel[0] / v, nz = -vel[1] / v; if (bx && !bz) { nx = -Math.sign(vel[0]); nz = 0; } else if (bz && !bx) { nx = 0; nz = -Math.sign(vel[1]); }
      const u = -(vel[0] * nx + vel[1] * nz); let [d] = crash(u, ELASTIC.basket, MASS.big); if (g.struck?.(x, z, -nx * d, -nz * d)) d /= 2; // 유람선과는 무게가 같아 반씩 나눠 갖는다
      vel[0] += nx * d; vel[1] += nz * d; jx += nx * d; jz += nz * d;
    }
    if (Math.hypot(jx, jz) > 0.5) felt(jx, jz); P.h += vel[2] * dt;
    const f = floor(P.x, P.z); if (P.h < f) { if (f - P.h > 1.2) P.h += Math.min(f - P.h, 6 * dt); else { const v = -vel[2]; P.h = f; if (v > 1) { vel[2] = v * ELASTIC.floor; felt(0, 0, v); sound.air('land'); return; } } vel[2] = Math.max(0, vel[2]); }
  }
  /** 바구니 안 걷기 */
  //  바구니 턱: 안쪽 끝에서 턱까지 가는 동안 높아진다. 자리만 알면 높이가 나오므로 다른 사람에게도 자리만 보낸다
  const TOPS = 0.99, soft = (k) => { k = cl(k); return k * k * (3 - 2 * k); }, lip = (x, z) => TOPS * soft(Math.max((Math.abs(x) - AIR.W) / (AIR.RW - AIR.W), (Math.abs(z) - AIR.D) / (AIR.RD - AIR.D)) * 1.25);
  let rim = null; const onRim = () => on && !!rim, offRim = () => { if (!rim) return; rim = null; [D.x, D.z] = inBasket(D.x, D.z); };
  /** 걸어가는 쪽의 턱 위로 올라선다 */
  function mount(wx, wz) { if (!on || helm || rim || !brink(wx, wz)) return false; const x = Math.abs(D.x + wx * 0.2) > AIR.W && Math.abs(wx) >= Math.abs(wz) * 0.5 || Math.abs(D.z + wz * 0.2) <= AIR.D; rim = { t: 0, a: [D.x, D.z], b: x ? [Math.sign(wx) * AIR.RW, D.z] : [D.x, Math.sign(wz) * AIR.RD] }; return true; }
  /** 턱 위의 한 걸음: 네모난 턱을 따라서만 움직인다 */
  function rimStep(dt, wx, wz) {
    if (rim.t < 1) { rim.t = Math.min(1, rim.t + dt / 0.42); const k = soft(rim.t); D.x = rim.a[0] + (rim.b[0] - rim.a[0]) * k; D.z = rim.a[1] + (rim.b[1] - rim.a[1]) * k; return; }
    const x = cl(D.x + wx * 0.35 * dt, -AIR.RW, AIR.RW), z = cl(D.z + wz * 0.35 * dt, -AIR.RD, AIR.RD); if (AIR.RW - Math.abs(x) < AIR.RD - Math.abs(z)) { D.x = Math.sign(x) * AIR.RW; D.z = z; } else { D.x = x; D.z = Math.sign(z) * AIR.RD; }
  }
  /** 턱에서 누른 쪽: 1 바깥, -1 안쪽, 0 턱을 따라 */
  function rimSide(wx, wz) { const n = Math.hypot(wx, wz); if (!rim || rim.t < 1 || n < 0.5) return 0; const x = AIR.RW - Math.abs(D.x) < 0.01 ? Math.sign(D.x) : 0, z = AIR.RD - Math.abs(D.z) < 0.01 ? Math.sign(D.z) : 0, k = (wx * x + wz * z) / n / Math.hypot(x, z); return k > 0.75 ? 1 : k > 0.7 ? 0.5 /* 모서리 */ : k < -0.75 ? -1 : 0; }
  const inBasket = (x, z) => [cl(x, -AIR.W, AIR.W), cl(z, -AIR.D, AIR.D)], spot = (x, z) => { const a = cl(x, -AIR.RW, AIR.RW), b = cl(z, -AIR.RD, AIR.RD); return [pose.x + a, pose.y + FLOOR + lip(a, b), pose.z + b]; }, sit = () => { [player.x, , player.z] = spot(D.x, D.z); };
  const go = (k) => { S = { x: P.x - OFF[0], z: P.z - OFF[1], h: P.h, go: k, at: performance.now() }; arrived = false; nextBurn = 0; };

  // ───────── 타기와 내리기 ─────────
  const post2 = (o) => (MULTI ? g.post(o) : true), near = () => Math.hypot(Math.max(0, Math.abs(player.x - P.x) - BX), Math.max(0, Math.abs(player.z - P.z) - BZ)), close = () => !on && low() && near() < 2.2 && Math.abs(player.y - pose.y) < 3;
  function aboard(i, back) { on = true; helm = false; rim = null; slot = i; asked = 0; [D.x, D.z] = SEATS[i]; pd = [D.x, D.z]; lv = [0, 0]; pal.x = D.x + (D.x > 0.5 ? -0.5 : 0.5); pal.z = D.z * 0.4; last = null; sit(); player.y = pose.y + FLOOR; player.vy = 0; player.onGround = true; g.boarded(); sound.boat('board'); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } if (wantHelm) { wantHelm = false; take(); } else toast(back ? '🎈 타고 있던 열기구로 돌아왔어요' : by >= 0 ? `🎈 열기구에 탔어요. ${g.nameOf(by)} 님이 조종해요` : g.can() ? '🎈 열기구에 탔어요. E를 누르면 떠오르거나 조종할 수 있어요' : '🎈 열기구에 탔어요. E를 누르면 떠올라요', 4200); }
  function board() { if (!close() || !g.may('boat')) return false; if (!MULTI) { aboard(2); return true; } if (performance.now() - asked < 700) return false; asked = performance.now(); return post2({ a: 'on' }); }
  /** 내려설 땅: 바라보는 쪽부터. 하늘이나 물 위라면 열기구의 제자리 곁 */
  function landing() { const up = onRoof() && g.roofBy(P.x, P.z, P.h + Y, player.yaw); if (up) return up; const near0 = P.h - floor(P.x, P.z) < 2.5 && !wetAt(), cx = near0 ? P.x : X, cz = near0 ? P.z : Z; for (let r = 2.5; r < 7; r += 0.6) for (let i = 0; i < 12; i += 1) { const a = player.yaw + PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI / 6, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, c = g.collide(x, z, 0.42); if (c.x === x && c.z === z && g.heightAt(x, z) > g.waterY - 0.2) return { x, z }; } return { x: X, z: Z + 3 }; }
  function quit() { if (!on) return; if (!MULTI && helm) { by = -1; go(low() && !homeAt() ? 'stay' : 'home'); } on = helm = false; ride = null; g.boarded(); }
  function drop() { const p = landing(); quit(); player.x = p.x; player.z = p.z; player.y = p.y ?? g.groundAt(p.x, p.z); player.vy = 0; player.onGround = true; const m = g.pal(); if (m) m.move(player); }
  function leave() { if (!on || !low()) return; const r = onRoof() ? { r: 1 } : {}; if (helm) free(true); post2({ a: 'off', ...r }); drop(); sound.boat('board'); }
  function fly(up) { if (!on || by >= 0 || helm) return; if (MULTI) post2({ a: up ? 'up' : 'down' }); else { go(up ? 'up' : 'home'); say(up ? 'up' : 'home'); } }
  /** 디딜 수 있는 윗면: 부풀어 팽팽한 천. 가운데는 완만하고 가장자리로 갈수록 가팔라 미끄러진다 */
  const top = { root, shape: bag, fixed: true, low: MOUTH + 7.4, R: 6.5, e: 0.45, ride: 0, i: 0, belly: MOUTH + 7, get x() { return pose.x; }, get z() { return pose.z; }, sync: advance };
  function climb() { if (!on || helm) return; post2({ a: 'top' }); quit(); sound.parkour('climb'); g.perch(top, 0, high + 0.1, 0); }
  /** 천 위에서 밧줄을 타고 바구니로 */
  function enter() { if (on || !g.may('boat')) return; if (!MULTI) { aboard(2); return; } if (performance.now() - asked < 700) return; asked = performance.now(); post2({ a: 'on' }); }
  const say = (k) => { if (on) toast(k === 'up' ? '🎈 두둥실 떠올라요. 천천히 둘러보세요' : homeAt() ? '🎈 천천히 내려가요' : '🎈 바람을 타고 제자리로 돌아가요', 3600); };
  /** 조종간 잡기와 놓기. 하늘에서 놓으면 제자리로 돌아간다 */
  function take() { if (!on || helm || !g.can()) return; if (MULTI) post2({ a: 'helm' }); else grab(); }
  function grab() { helm = true; by = MULTI ? me : 0; vel = [0, 0, 0]; lv = [0, 0]; last = null; arrived = true; g.boarded(); sound.gear(0); toast('🎈 WASD 이동 · Space 위로 · Shift 아래로 · 1~4 최대 속도', 6500); }
  const cNow = () => [r2(P.x), r2(P.z), r2(P.h), ...vel.map(r2), ...sat()], sat = () => (low() && onRoof() ? [1] : []); // 지붕에 앉아 있으면 1을 덧붙인다
  function free(quiet) { if (!helm) return; const l = low(); if (MULTI) post2({ a: 'free', c: cNow(), ...(l && onRoof() ? { r: 1 } : {}) }); helm = false; by = -1; go(l && !homeAt() ? 'stay' : 'home'); g.boarded(); if (!quiet) sound.wood('place'); if (!quiet) toast(l ? '조종간을 놓았어요' : '🎈 조종간을 놓았어요. 제자리로 돌아가요', 3600); }
  /** 새로 고쳤을 때 이어 갈 것 [함께하기, 탔는가, 조종 중, x, z, h, 하던 일] */
  const GO = ['stay', 'up', 'home'], mark = () => (S.go === 'come' && !MULTI ? [0, 0, 0, r2(S.x + OFF[0]), r2(S.z + OFF[1]), r2(S.h), 0, gear] /* 오는 도중에 새로 고치면 도착해 있다 */ : on || (!MULTI && !homeAt()) ? [MULTI ? 1 : 0, on ? 1 : 0, helm ? 1 : 0, r2(P.x), r2(P.z), r2(P.h), helm ? 0 : GO.indexOf(S.go), gear] : undefined);
  function resume(q) { if (!Array.isArray(q) || q.length < 7 || q.length > 8 || !q.every(Number.isFinite) || !!q[0] !== MULTI) return; if (AIR.GEARS[q[7]]) gear = q[7]; if (MULTI) { if (q[1]) { ride = q; wantHelm = !!q[2]; } return; } P = { x: seaClamp(q[3]), z: seaClamp(q[4]), h: cl(q[5], -4, AIR.MAX) }; go(q[1] && !q[2] ? GO[q[6]] || 'home' : 'stay'); arrived = S.go === 'stay'; seen = -1; advance(0); if (q[1]) { wantHelm = !!q[2]; aboard(2, true); } }

  // ───────── 착륙장에서 부르기 ─────────
  /** 지금 부를 수 있는 착륙장. 누가 타고 있거나 오는 중이거나 이미 가까이 있으면 없다 */
  const hail = () => { if (on || by >= 0 || S.go === 'come' || S.go === 'up' || crewIds.some((i) => i >= 0)) return null; const p = g.pads.near(player.x, player.z, 7); return p && Math.abs(player.y - p.y) < 4 && Math.hypot(P.x - p.x, P.z - p.z) > 7 ? p : null; };
  const SAY = '🎈 먼 하늘에서 열기구가 날아오고 있어요';
  function call() { const p = hail(); if (!p || !g.can()) return false; const k = PADS.findIndex((q) => q.name === p.name), h = p.y - Y; if (MULTI) return post2({ a: 'call', k, h: r2(h) }); S = { x: p.x - OFF[0], z: p.z - OFF[1], h, go: 'come', at: performance.now() }; arrived = false; nextBurn = 0; puffs(); sound.air('burn'); toast(SAY, 4600); return true; }
  //  나타나는 곳의 뭉게구름: 구름 속에서 모습을 드러낸다
  let mist = null; const HIDE = 0.9;
  function puffs() { if (mist) return; const map = g.makeTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), from = airPos(S, S.at); mist = { at: S.at, x: from[0] + OFF[0], y: Y + from[2], z: from[1] + OFF[1], l: [[0, 9, 0, 26], [-7, 5, 2, 19], [7, 6, -2, 20], [0, 1, 3, 17], [2, 15, 0, 18]].map(([x, y, z, s]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.renderOrder = 4; scene.add(m); return { m, x, y, z, s }; }) }; }
  function clearPuffs() { if (!mist) return; mist.l[0].m.material.map.dispose(); for (const q of mist.l) { scene.remove(q.m); q.m.material.dispose(); } mist = null; }
  function drift() { if (!mist) return; const s = (performance.now() - mist.at) / 1000; if (s > 6 || S.go !== 'come') { clearPuffs(); return; } const a = s < HIDE ? s / HIDE : Math.max(0, 1 - (s - HIDE) / 4.6); for (const q of mist.l) { const w = q.s * (1 + s * 0.04); q.m.position.set(mist.x + q.x, mist.y + q.y, mist.z + q.z); q.m.scale.set(w, w * 0.66, 1); q.m.material.opacity = a * a * (3 - 2 * a) * 0.95; q.m.material.color.copy(g.tint()); } }

  // ───────── 매 장면 ─────────
  /** 탄 동안의 한 걸음. mx·mz: 누른 쪽, lift: 위(1)·아래(-1), wx·wz: 걷는 빠르기 */
  function step(dt, t, mx, mz, lift, wx, wz) {
    if (helm) { offRim(); drive(dt, t, mx, mz, lift); } else if (rim) rimStep(dt, wx, wz); else [D.x, D.z] = inBasket(D.x + wx * 0.5 * dt, D.z + wz * 0.5 * dt); advance(t);
    if (dt > 0) { const k = 1 - Math.exp(-dt / 0.05); lv[0] += ((D.x - pd[0]) / dt - lv[0]) * k; lv[1] += ((D.z - pd[1]) / dt - lv[1]) * k; pd = [D.x, D.z]; const dx = D.x - pal.x, dz = D.z - pal.z, d = Math.hypot(dx, dz); if (d > 0.75) { const q = (d - 0.75) / d * (1 - Math.exp(-dt * 6)); [pal.x, pal.z] = inBasket(pal.x + dx * q, pal.z + dz * q); } } sit();
  }
  const V = new THREE.Vector3(); let ghost = false, blown = false;
  function fade(k) { if (ghost === k) return; ghost = k; for (const q of [bag, skirt]) for (const m of q.children) m.material = kit.mat(m.userData.t, k); }
  function update(t, dt) {
    advance(t); drift(); if (on && P.h > 5) { blown = true; sound.glideRoll(0.8 + cl(P.h / AIR.top) * 2.6 + Math.hypot(vel[0], vel[1]) * 0.35); } else if (blown) { blown = false; sound.glideRoll(0); } /* 높이 오를수록 바람 소리 */ const H = P.h, cam = g.camera.position, show = Math.hypot(P.x - cam.x, P.z - cam.z) < g.far() + 14, campOn = Math.hypot(X - cam.x, Z - cam.z) < g.far() + 14, end = by < 0 && want()[3]; root.visible = shade.visible = show && !(mist && performance.now() - mist.at < HIDE * 1000); for (const q of [camp, post]) q.visible = campOn; board1.material.color.copy(g.tint());
    //  떠오르는 동안은 자주, 떠 있을 때는 가끔 불을 지핀다
    rising = vel[2] > 0.5 ? 1 : 0; if (!show) rising = 0; const air = !end || S.go === 'up'; burn = Math.max(0, burn - dt / 1.1); if (air && vel[2] > -0.6 && (H - (homeAt() ? 0 : flat(P.x, P.z)) > 0.6 || rising) && t > nextBurn) { nextBurn = t + (rising ? 2.4 : 8 + (t % 1) * 4); burn = 1; if (on) sound.air('burn'); else bus.hear(P.x, P.z, () => sound.air('burn'), 60); } else if (rising && nextBurn - t > 2.4) nextBurn = t;
    if (!arrived && end) { arrived = true; if (S.go === 'up') { if (on) toast('☁️ 구름 바로 아래까지 올라왔어요', 4200); } else if (S.go === 'come') { S = { ...S, go: 'stay' }; bus.hear(P.x, P.z, () => sound.air('land'), 60); if (g.pads.near(player.x, player.z, 14)) toast('🎈 열기구가 도착했어요', 3200); } else if (S.go === 'home') { if (on) { sound.air('land'); toast('🎈 땅에 사뿐히 내려왔어요', 3200); } else bus.hear(P.x, P.z, () => sound.air('land'), 40); } }
    if (!on && (P.h - flat(P.x, P.z) < 2.1 || overRoof()) && player.y < pose.y + 3 && Math.abs(player.x - P.x) < BX + 0.35 && Math.abs(player.z - P.z) < BZ + 0.35 && !g.away()) { const q = push(player.x, player.z, 0.4); player.x += (q[0] - player.x) * Math.min(1, dt * 8); player.z += (q[1] - player.z) * Math.min(1, dt * 8); } // 내려오는 바구니 밑에 서 있으면 옆으로 비켜 선다
    const tied = by < 0 && homeAt(); rope.visible = false;
    if (!show) return; const sw = calm ? 0 : cl(H / 12) * 0.012; root.rotation.set(Math.sin(t * 0.47) * sw + vel[1] * 0.006, 0, Math.sin(t * 0.39 + 2) * sw - vel[0] * 0.006);
    const L = Math.max(0.001, pose.y - Y); rope.visible = tied && L > 0.3; rope.scale.y = L; rope.rotation.set(Math.atan2(pose.z - Z, L), 0, -Math.atan2(pose.x - X, L)); rope.material.color.copy(ropeC).multiply(g.tint()); const hi = H - flat(P.x, P.z); shade.visible = hi < 45; if (shade.visible) { shade.material.opacity = 0.4 * (1 - g.night() * 0.6) * (1 - cl(hi / 45)); lay(); }
    const n = g.night(), b = burn > 0 ? Math.min(1, burn * 2.2) : 0, fl = calm ? 1 : 0.88 + 0.12 * Math.sin(t * 31) * Math.sin(t * 17); flames.forEach((q, i) => { q.visible = b > 0.02; q.scale.set((i ? 0.55 : 1) * (0.7 + 0.3 * b), (i ? 0.62 : 1) * b * fl, (i ? 0.55 : 1) * (0.7 + 0.3 * b)); fire[i].opacity = 0.85 * b; }); const w = n * (0.42 + 0.4 * b * fl) + 0.07 * b; glow.visible = w > 0.01 && !ghost; warm.opacity = w;
    V.set(cam.x - pose.x, cam.y - pose.y - MOUTH - 6, cam.z - pose.z); fade(on && g.camDist() > 1.4 && Math.hypot(V.x, V.z) < 6.6 && Math.abs(V.y) < 7.4);
  }
  /** 그늘을 땅 모양에 맞춘다. 자리가 바뀌었을 때만 */
  let laid = [X, Z]; function lay() { if (Math.hypot(P.x - laid[0], P.z - laid[1]) < 0.15) return; laid = [P.x, P.z]; const p = shade.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) p.setY(i, Math.max(g.heightAt(P.x + p.getX(i), P.z + p.getZ(i)), g.waterY) + 0.06); p.needsUpdate = true; shade.position.set(P.x, 0, P.z); shade.geometry.computeBoundingSphere(); }
  /** 부딪힘: 땅에 내려와 있는 바구니와 이름판 */
  function push(x, z, rad) {
    if (Math.abs(x - P.x) < BX + rad && Math.abs(z - P.z) < BZ + rad && (P.h - flat(P.x, P.z) < 2.1 || overRoof())) { const L = [[P.x + BX + rad - x, P.x + BX + rad, z], [x - P.x + BX + rad, P.x - BX - rad, z], [P.z + BZ + rad - z, x, P.z + BZ + rad], [z - P.z + BZ + rad, x, P.z - BZ - rad]].sort((a, b) => a[0] - b[0])[0]; return [L[1], L[2]]; }
    const dx = x - X - sx, dz = z - Z - sz, d = Math.hypot(dx, dz), m = 0.16 + rad; if (d < m && d > 1e-5) return [X + sx + dx / d * m, Z + sz + dz / d * m]; return [x, z];
  }

  // ───────── 함께하기 ─────────
  const crew = {
    /** 서버 소식: x·z·h 출발한 자리, go 하는 일('fly'면 조종 중), s 출발한 뒤 지난 초, v 속도, by 조종하는 사람, on 자리마다 탄 사람 */
    got(m, id) {
      if (m.jolt) { if (!helm) { if (on) sound.thud('basket', cl(Math.hypot(...m.jolt) / 10)); jar(m.jolt[0], m.jolt[1]); } return; }
      me = id; if (m.no) { asked = 0; if (ride || m.no === 'gone') { ride = null; wantHelm = false; return; } toast({ role: '지금은 그렇게 할 권한이 없어요. 관리자에게 부탁해 보세요', full: '열기구가 꽉 찼어요. 다음에 함께 타요', up: '열기구가 하늘에 있어요. 내려오면 탈 수 있어요', high: '땅에 내려앉으면 내릴 수 있어요', busy: '다른 사람이 조종하고 있어요', far: '열기구에 조금 더 가까이 가 주세요', slow: '조금 천천히 해 주세요', come: '열기구가 이미 오고 있어요', used: '누군가 열기구를 타고 있어요. 내리면 부를 수 있어요' }[m.no] || '지금은 할 수 없어요', 3800); return; }
      const was = S.go, wasBy = by, mine = m.by === me; by = m.by; crewIds = m.on; const i = m.on.indexOf(me); if (m.go === 'fly') { S = { ...S, go: 'stay' }; if (helm && mine && m.fix) { P = { x: m.x, z: m.z, h: m.h }; vel = [0, 0, 0]; last = null; toast('연결이 흔들려서 열기구의 자리를 다시 맞췄어요'); } else if (!(helm && mine)) base = { x: m.x, z: m.z, h: m.h, v: m.v, at: performance.now() }; } else { base = null; S = { x: m.x, z: m.z, h: m.h, go: m.go, at: performance.now() - m.s * 1000 }; if (m.go === 'come' && was !== 'come' && m.s < 4) { puffs(); if (g.pads.near(player.x, player.z, 14)) { sound.air('burn'); toast(SAY, 4600); } } if (was !== m.go) { arrived = m.go === 'stay' || m.s > 900; nextBurn = 0; } }
      if (i >= 0) { if (!on) { if (!asked || g.busy()) { post2({ a: 'off' }); return; } const back = !!ride; ride = null; if (back) { seen = -1; const [x, z, h] = want(); P = { x, z, h }; advance(0); wantHelm &&= by < 0; } aboard(i, back); } else { slot = i; if (was !== m.go && m.s < 3 && ['up', 'home'].includes(m.go) && wasBy !== me) say(m.go); } }
      else if (on) { helm = false; drop(); toast('열기구에서 내렸어요'); return; } else if (ride && !asked) { asked = performance.now(); post2({ a: 'back' }); }
      if (mine && on && !helm) grab(); else if (!mine && helm) { helm = false; g.boarded(); toast('조종간을 놓았어요'); } else if (on && m.by >= 0 && wasBy !== m.by && !mine) toast(`🎈 ${g.nameOf(m.by)} 님이 열기구를 조종해요`, 3600);
    },
    moved([x, z, h, ...v]) { if (!helm) base = { x, z, h, v, at: performance.now() }; },
    lost() { const w = on, keep = w && mark(); if (w) { helm = false; drop(); ride = keep; wantHelm = !!keep[2]; toast('연결이 끊겨서 땅으로 내려왔어요'); } crewIds = SEATS.map(() => -1); asked = 0; last = null; base = null; by = -1; S = { x: P.x, z: P.z, h: P.h, go: 'stay', at: 0 }; },
    has: (id) => id !== me && crewIds.includes(id),
    /** 다른 사람의 자리. 타지 않았으면 null. q: 바구니 안에서 걷는 자리 */
    seatOf(id, q) { const i = id === me ? -1 : crewIds.indexOf(id); return i < 0 ? null : q ? spot(q.x, q.z) : spot(...SEATS[i]); },
    palOf(id, q) { const i = crewIds.indexOf(id); if (i < 0) return null; const [x, z] = q ? [q.x, q.z] : SEATS[i]; return spot(x + (x > 0.3 ? -0.5 : 0.5), z * 0.4); },
    /** 보낼 것이 있으면 돌려준다: 바구니 안 내 자리, 조종 중이면 열기구의 자리도 */
    report(now, f, h) {
      const still = Math.hypot(...lv) < 0.1, a = last, s = a ? (now - a.at) / 1000 : 0; let go = !a || f !== a.f || a.helm !== helm;
      if (!go && now - a.at >= 200) { const k = Math.min(AHEAD, s); go = Math.hypot(a.x + a.v[0] * k - D.x, a.z + a.v[1] * k - D.z) > 0.15 || (still && (a.v[0] || a.v[1])) || (!still && s > 1.2) || (still && Math.abs(Math.atan2(Math.sin(a.h - h), Math.cos(a.h - h))) > 0.4 && s > 0.5); if (!go && helm) { const c = a.c, run = Math.hypot(...vel) > 0.06; go = Math.hypot(c[0] + c[3] * k - P.x, c[1] + c[4] * k - P.z) > 0.35 || Math.abs(c[2] + c[5] * k - P.h) > 0.25 || (run && s > 1.2) || (!run && (c[3] || c[4] || c[5] || !!c[6] !== !!sat()[0])); } }
      if (!go) return null; const v = still ? [0, 0] : lv.map(r2), c = Math.hypot(...vel) > 0.06 ? cNow() : [r2(P.x), r2(P.z), r2(P.h), 0, 0, 0, ...sat()]; last = { at: now, f, h, helm, x: D.x, z: D.z, v, c }; return { h: r2(h), s: [r2(D.x), r2(D.z), ...v], ...(helm ? { c } : {}) };
    },
  };
  const menu = () => {
    const m = g.palMenu(), l = low(), at = homeAt(), T = '🎈 열기구'; if (helm) return { title: T, note: `조종하는 중 · 최대 속도 ${AIR.GEARS[gear][1]}`, opts: [['💨', '최대 속도 바꾸기', () => setTimeout(() => g.openMenu({ title: '최대 속도', note: `지금은 ${AIR.GEARS[gear][1]}`, sel: gear, opts: AIR.GEARS.map(([i, n, v], k) => [i, `${n} (초당 ${v}m)`, () => setGear(k)]), ok: () => helm }))], ...(l ? [['🐾', '내리기', leave]] : []), ['✋', l ? '조종간 놓기' : '조종간 놓고 제자리로 돌아가기', () => free()]] };
    const own = by < 0 && g.can() ? [['🕹️', '조종하기', take]] : [], ride2 = by >= 0 ? [] : at ? [S.go === 'up' ? ['⬇️', '천천히 내려가기', () => fly(false)] : ['🎈', P.h > 0.4 ? '다시 떠오르기' : '하늘로 떠오르기', () => fly(true)]] : S.go === 'stay' ? [['🏡', '제자리로 돌아가기', () => fly(false)]] : [];
    return { title: T, note: by >= 0 ? `${g.nameOf(by)} 님이 조종하는 중` : S.go === 'up' ? (arrived ? '구름 바로 아래' : '떠오르는 중') : l ? '' : at ? '내려가는 중' : '제자리로 돌아가는 중', opts: [...own, ...ride2, ...(l ? [['🐾', '내리기', leave]] : []), ['🧗', '풍선 위로 올라가기', climb], ...g.leapOpts(), ...m] };
  };
  const label = () => { const l = low(); if (helm) return l ? 'E · 🎈 내리기 · 조종간 놓기' : null; if (by >= 0) return l ? 'E · 🎈 내리기' : null; const c = g.can(); return l ? (homeAt() ? `E · 🎈 떠오르기${c ? ' · 조종하기' : ''} · 내리기` : `E · 🎈 ${c ? '조종하기 · ' : ''}내리기`) : arrived ? `E · 🎈 ${c ? '조종하기 · ' : ''}내려가기` : null; };
  update(0, 0);
  /** 바구니 턱에 붙어 바깥으로 가려는가 */
  const brink = (wx, wz) => { const n = Math.hypot(wx, wz); if (!on || helm || n < 0.5) return null; const a = wx / n, b = wz / n; return Math.abs(D.x + a * 0.2) > AIR.W || Math.abs(D.z + b * 0.2) > AIR.D ? [player.x + a * 1.1, player.z + b * 1.1] : null; };
  return { top, enter, hit: (dx, dz) => { if (!helm) return; vel[0] += dx; vel[1] += dz; felt(dx, dz); }, edge: brink, mount, offRim, rimSide, get rim() { return onRim(); }, get steady() { return on && !!rim && rim.t >= 1; }, x: X, z: Z, y: Y, root, at: pose, crew, call, get hail() { return hail(); }, step, update, push, board, leave, fly, quit, close, menu, mark, resume, go, take, free, setGear, get gear() { return gear; }, label, floor, D, get pos() { return P; }, get by() { return by; }, get vel() { return vel; }, get on() { return on; }, get helm() { return helm; }, get low() { return low(); }, get height() { return P.h; }, get deck() { return pose.y + FLOOR + (on ? lip(D.x, D.z) : 0); }, get lift() { return on ? cl(P.h / AIR.top) : 0; }, get far() { return !homeAt(); }, get dry() { return landing(); }, palSeat() { const [x, y, z] = spot(pal.x, pal.z); return { x, z, y }; }, front: { x: X, z: Z + BZ + 1.5 } };
}
