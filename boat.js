// 나무배: 제작대에서 만들어 물가에 띄우고, 함께 걷는 몽실이와 둘이 타고 노를 젓는다.
//  좌표: 배의 앞이 -z, 물 높이가 y=0
import { seaEdge } from './shared.js?v=215';
import * as THREE from './vendor/three.module.min.js';
import { BRACE, ELASTIC, MASS, calmDown, crash, flung, hold, laden, rebound, shove, speedOf } from './laws.js?v=215';
import { ROWER, bump, depth, hull } from './hull.js?v=215';
import { MULTI, store } from './save.js?v=215';
import { AHEAD, EASE, FAR, bus, settle, since } from './bus.js?v=215';
import { season } from './season.js?v=215';
import { PAINTS, SLOTS, createDress, lookOf } from './boatdeco.js?v=215';
const PI = Math.PI, TAU = PI * 2, KEY = 'fow:boat:v1', L = 1.95, W = 0.88, SEAT = 0.36, ME = [-0.26, 0.42], PAL = [0.3, -0.8], BOW = [0, -1.34], ROW = 4.2, FAST = 6.8, DRAFT = 0.32, REACH = 3.7;
const and = (n) => { const k = n.charCodeAt(n.length - 1) - 0xac00; return k >= 0 && k < 11172 && k % 28 ? '과' : '와'; };
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), turnTo = (a, b) => ((b - a + PI) % TAU + TAU) % TAU - PI;

/** 배 몸통: 단면을 앞에서 뒤로 이어 붙인다. 바깥과 안쪽을 한 바퀴로 돌아 두께가 생긴다 */
function plankHull() {
  const N = 18, sec = (s) => { const w = s < 0 ? W * (1 - (-s) ** 2.5) + 0.05 : W * (1 - 0.32 * s * s), h = 0.46 + (s < 0 ? 0.34 : 0.14) * s * s, k = -0.3 + 0.34 * Math.abs(s) ** 4, f = Math.max(0.13, k + 0.09), t = Math.min(0.075, w * 0.5), m = (k + h) * 0.5; return [[-w, h], [-w * 0.93, m], [-w * 0.55, k], [w * 0.55, k], [w * 0.93, m], [w, h], [w - t, h], [w * 0.93 - t, Math.max(m, f + 0.02)], [w * 0.62, f], [-w * 0.62, f], [-w * 0.93 + t, Math.max(m, f + 0.02)], [-w + t, h]]; };
  const p = [], u = [], S = Array.from({ length: N + 1 }, (_, i) => { const s = i / N * 2 - 1; return sec(s).map(([x, y]) => [x, y, s * L]); });
  for (let i = 0; i < N; i += 1) for (let j = 0; j < 12; j += 1) { const q = (j + 1) % 12, a = S[i][j], b = S[i][q], c = S[i + 1][q], d = S[i + 1][j]; for (const [e, v] of [[a, 0], [b, 1], [c, 1], [a, 0], [c, 1], [d, 0]]) { p.push(...e); u.push((j + v) * 0.25, e[2] * 0.6); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals();
  const n = g.attributes.normal, at = (Math.floor(N / 2) * 12 + 2) * 6; if (n.getY(at) > 0) { for (const [a, z] of [[g.attributes.position, 3], [g.attributes.uv, 2]]) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < z; k += 1) { const x = a.array[(i + 1) * z + k]; a.array[(i + 1) * z + k] = a.array[(i + 2) * z + k]; a.array[(i + 2) * z + k] = x; } g.computeVertexNormals(); } return g;
}

export function createBoat(g) {
  const { scene, player, kit, calm, toast, sound, waterY } = g, S = { on: false, x: 0, z: 0, dir: 0, v: 0, kx: 0, kz: 0, kw: 0 }, own = new Set(); let look = lookOf(), here = false, v = 0, ph = 0, pull = 0, warned = -99, saveAt = 0, dry = { x: player.x, z: player.z };
  //  함께하기: 내 배 옆자리 손님(guest), 내가 얻어 탄 배(ride), 다른 사람들의 배(fleet). 자리는 서버가 정한다
  const fleet = new Map(), post = (o) => (MULTI ? g.post(o) : true), P = () => ride || S; let guest = -1, ride = null, asked = -1, askedAt = 0, told = -99;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { look = lookOf(s.look); for (const k of Array.isArray(s.own) ? s.own : []) if (typeof k === 'string' && k.length < 6) own.add(k); look.slice(1).forEach((n, i) => { if (n) own.add(`${i}-${n}`); }); } if (s && [s.x, s.z, s.dir].every(Number.isFinite) && seaEdge(s.x, s.z) > 0) { Object.assign(S, { x: s.x, z: s.z, dir: s.dir, on: !!s.on }); here = true; } } catch (_) { /* 배 없음 */ }
  const save = () => store(KEY, JSON.stringify(here ? { x: +S.x.toFixed(2), z: +S.z.toFixed(2), dir: +S.dir.toFixed(3), on: S.on, look, own: [...own] } : own.size || look[0] ? { look, own: [...own] } : null)); // 가방에 넣어도 꾸민 것은 남는다
  const at = (lx, lz, x = S.x, z = S.z, d = S.dir) => [x + lx * Math.cos(d) + lz * Math.sin(d), z - lx * Math.sin(d) + lz * Math.cos(d)];

  // ───────── 모양 ─────────
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); root.visible = false; scene.add(root);
  const dress = createDress(kit, (b, paint) => {
    b.put(0, 'plank', plankHull(), { color: paint ?? 0xe0aa76 }); b.box(0, 'plank', [1.14, 0.5, 0.09], { at: [0, 0.35, L - 0.03], color: paint ? 0xf0cf9e : 0xe8937c }); b.log(0, [0, -0.02, -L + 0.02], [0, 0.98, -L - 0.14], 0.07, { n: 8, color: 0xcb9264 });
    for (const [z, w] of [[ME[1] + 0.12, 1.6], [PAL[1], 1.42]]) b.box(0, 'plank', [w, 0.07, 0.36], { at: [0, SEAT - 0.04, z], color: 0xf0cf9e }); for (const s of [-1, 1]) b.log(0, [s * (W - 0.05), 0.4, 0.02], [s * (W - 0.05), 0.62, 0.02], 0.045, { n: 7, color: 0x8b5b40 });
  }); tilt.add(dress.body(0));
  const oar = (s) => { const q = kit.piece((b) => { b.log(0, [-s * 0.55, 0, 0], [s * 1.5, 0, 0], 0.035, { n: 7, color: 0xe0b27e }); b.box(0, 'plank', [0.56, 0.2, 0.04], { at: [s * 1.66, 0, 0], color: 0xe8937c }); }); q.position.set(s * (W - 0.05), 0.6, 0.02); q.rotation.order = 'YXZ'; tilt.add(q); return q; }, oars = [[1, oar(1)], [-1, oar(-1)]];
  /** 한 배의 몸통과 장식을 갈아 끼운다. T: 몸통·노·노·장식 순서 */
  function wear(T, k) { const a = dress.body(k[0]), d = dress.deco(k), old = [T.children[0], T.children[3]]; T.children[0] = a; a.parent = T; old[0].parent = null; if (old[1]) T.remove(old[1]); T.add(d); return d; }
  let deco = wear(tilt, look);
  //  물결 고리: 더해 그려서 옅어지며 사라진다
  const RN = 26, ringMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: g.makeTexture(128, 128, (c) => { for (const [r, w, a] of [[56, 4, 0.9], [40, 2.5, 0.5]]) { c.lineWidth = w; c.strokeStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } }) });
  const rings = new THREE.InstancedMesh(g.flat, ringMat, RN), list = [], tone = new THREE.Color(); rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 3; scene.add(rings);
  const ripple = (x, z, s) => { if (list.length < RN) list.push({ x, z, s, t: 0 }); };

  // ───────── 뜰 수 있는 자리 ─────────
  const wet = (x, z) => seaEdge(x, z) > 3 && g.heightAt(x, z) < waterY - DRAFT && !g.onPier(x, z) && !g.icy(x, z);
  //  해상전투의 대포배도 막는 것으로 본다. 이미 겹쳤을 때는 더 파고드는 쪽만 막아서 빠져나올 수 있다
  const foe = { at: -1, k: 0 }, bars = (x, z, d) => { const F = g.foes(); if (!F.length) return false; const at = bus.frame; if (foe.at !== at) { foe.at = at; foe.k = S.on ? depth(hull(S.x, S.z, S.dir, ROWER), F, 0.1) : 0; } return depth(hull(x, z, d, ROWER), F, 0.1) > foe.k + 0.004; };
  /* 자리가 맞는가 */ function fits(x, z, d) { if (bars(x, z, d)) return false; for (const [a, b] of [[0, -L], [-W, -0.9], [W, -0.9], [-W, 0.3], [W, 0.3], [-0.6, L], [0.6, L], [0, 0]]) if (!wet(...at(a, b, x, z, d))) return false; const c = g.collide(x, z, 1.1); return c.x === x && c.z === z; }
  const clear3 = (x, z) => { for (const b of fleet.values()) if (Math.hypot(b.x - x, b.z - z) < 3.6) return false; return true; };
  function spot() { for (let r = 2; r <= 9; r += 0.5) for (const o of [0, 0.35, -0.35, 0.7, -0.7]) { const a = player.yaw + o, x = player.x - Math.sin(a) * r, z = player.z - Math.cos(a) * r; for (const d of [a + PI / 2, a, a - PI / 4]) if (fits(x, z, d) && clear3(x, z)) return near2(x, z) ? { x, z, dir: d } : null; } return null; }
  /** 배에서 REACH 안에 발 디딜 곳이 있어야 띄운다 */
  const near2 = (x, z) => !!landing(x, z, player.yaw + PI);
  function landing(x, z, yaw) {
    let best = null, low = 1e9; for (let r = 1.1; r <= REACH; r += 0.3) for (let i = 0; i < 20; i += 1) { const a = i / 20 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (seaEdge(px, pz) < 1) continue; const h = g.groundAt(px, pz); if (h < waterY - 0.45 || h > waterY + 3.2) continue; const c = g.collide(px, pz, 0.42); if (c.x !== px || c.z !== pz) continue; const s = r + (h < waterY + 0.05 ? 0.9 : 0) + 0.9 * (1 + Math.cos(a) * Math.sin(yaw) + Math.sin(a) * Math.cos(yaw)); if (s < low) { low = s; best = { x: px, z: pz }; } } return best;
  }

  // ───────── 띄우기·타기·내리기 ─────────
  function launch() {
    if (!g.may('boat')) return false; if (guest >= 0) { toast('옆자리에 사람이 있어서 배를 옮길 수 없어요'); return false; }
    const q = spot(); if (!q) { toast('물을 바라보고 조금 더 가까이 가면 띄울 수 있어요'); return false; } if (!g.take('boat')) return false; if (here) g.hold('boat', false); // 다른 곳에 띄워 둔 배는 가방으로 돌아온다
    Object.assign(S, q, { on: false }); here = true; v = 0; save(); post({ a: 'set', x: S.x, z: S.z, d: S.dir, k: look, ...(g.asks() ? { ask: 1 } : {}) }); sound.boat('launch'); for (let i = 0; i < 4; i += 1) ripple(...at(0, (i - 1.5) * 1.1), 2.6); toast('🛶 나무배를 띄웠어요. 가까이에서 E를 누르면 탈 수 있어요', 3800); return true;
  }
  function board(quiet) {
    if (!here || S.on || ride || (!quiet && !g.may('boat'))) return false; if (!quiet && g.groundAt(player.x, player.z) > waterY - 0.5) dry = { x: player.x, z: player.z }; S.on = true; v = 0; pull = 0; seat(); player.vy = 0; player.onGround = true; save(); g.boarded(true); if (!quiet) post({ a: 'on' }); if (quiet) return true;
    sound.boat('board'); ripple(S.x, S.z, 2.2); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } toast(guest >= 0 ? `🛶 ${g.nameOf(guest)} 님과 둘이 배를 탔어요. WASD로 노를 저어요` : m ? `🛶 ${m.name}${and(m.name)} 둘이 배를 탔어요. WASD로 노를 저어요` : '🛶 WASD로 노를 저어요. 몽실이와 함께 걷고 있으면 둘이 타요', 4600); return true;
  }
  function leave() {
    if (!S.on && !ride) return false; const q = landing(P().x, P().z, player.yaw); if (!q) { toast('물가 가까이에서 내릴 수 있어요'); return false; }
    if (ride) { getOff(q); return true; }
    S.on = false; v = 0; post({ a: 'off', x: S.x, z: S.z, d: S.dir }); player.x = q.x; player.z = q.z; player.y = g.groundAt(q.x, q.z); player.vy = 0; save(); g.boarded(false); sound.boat('board'); ripple(S.x, S.z, 2.4); const m = g.pal(); if (m) m.move(q); return true;
  }
  function getOff(q) { asked = -1; ride = null; post({ a: 'quit' }); player.x = q.x; player.z = q.z; player.y = g.groundAt(q.x, q.z); player.vy = 0; g.boarded(false); sound.boat('board'); const m = g.pal(); if (m) m.move(q); }
  /** 배가 사라지거나 자리를 잃었을 때: 가장 가까운 땅으로 */
  function ashore(x, z, text) { let q = landing(x, z, player.yaw); for (let r = 4; !q && r < 160; r += 1.5) for (let i = 0; i < 28 && !q; i += 1) { const a = i / 28 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (seaEdge(px, pz) < 2 || g.heightAt(px, pz) < waterY + 0.1) continue; const c = g.collide(px, pz, 0.42); if (c.x === px && c.z === pz) q = { x: px, z: pz }; } getOff(q || dry); if (text) toast(text, 4200); }
  function pack() { if (!here || S.on) return false; if (guest >= 0) { toast('옆자리에 사람이 있어요. 먼저 내려 준 뒤에 넣을 수 있어요'); return false; } if (!g.canHold('boat')) { toast('가방에 빈 칸이 하나 필요해요'); return false; } g.hold('boat', false); here = false; root.visible = false; save(); post({ a: 'pack' }); sound.wood('place'); toast('🛶 나무배를 가방에 넣었어요'); return true; }
  const deck = (r = ride?.root || root) => r.position.y + SEAT, seat = () => { const p = P(); [player.x, player.z] = at(...(ride ? PAL : ME), p.x, p.z, p.dir); player.y = deck(); };

  // ───────── 노 젓기 ─────────
  /** 막힌 자리 둘레에서 가장 가까운 뜰 수 있는 자리 [x쪽, z쪽] */
  const NEAR = [0.05, 0.12, 0.22, 0.36].flatMap((r) => Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r])), LOW = -2, HIGH = 9; let bangAt = -1e9; const met = new Map();
  function felt(dx, dz) { const k = Math.hypot(dx, dz); if (k < 0.5) return; if (k > 1 && performance.now() - bangAt > 260) { bangAt = performance.now(); if (S.on) sound.thud('hull', cl(k / 10)); else bus.hear(S.x, S.z, () => sound.thud('hull', cl(k / 10)), 50); ripple(S.x, S.z, 2 + k * 0.3); } if (S.on) { g.crash.shake(k, -dx, -dz); if (flung(k, BRACE.sit)) g.crash.reel(); } }
  /** 다른 탈것과 부딪친다. 저마다 자기 몸만 셈한다 */
  function meet(dt) {
    for (const o of g.others()) {
      const m = bump(hull(S.x, S.z, S.dir, ROWER), o, 0.25); if (!m) continue; const [a, b] = speedOf(S), u = -((a - o.vx) * m[0] + (b - o.vz) * m[1]), t = performance.now(); if (u > 0.3 && !(u < 1 && t - (met.get(o.id) ?? -1e9) < 600)) { met.set(o.id, t); const [d, e] = crash(u, ELASTIC.hull, MASS.rower, o.m); shove(S, m[0] * d, m[1] * d, cl(o.x - S.x, -L, L), cl(o.z - S.z, -L, L), L, LOW, HIGH); o.hit?.(-m[0] * e, -m[1] * e, S.x, S.z); felt(m[0] * d, m[1] * d); }
      const deep = m[2] - 0.13; if (deep > 0) { const q = Math.min(deep, 14 * dt), x = S.x + m[0] * q, z = S.z + m[1] * q; if (fits(x, z, S.dir)) { S.x = x; S.z = z; } } // 겹치면 떼어 놓는다
    }
  }
  /** 있는 그대로 나아가고, 막히면 막힌 쪽 빠르기만 잃는다 */
  function plough(dt, turn) {
    const w = turn + (S.kw || 0), sp = Math.hypot(...speedOf(S)), n = Math.max(1, Math.ceil((sp + Math.abs(w) * L) * dt / 0.12)), h = dt / n; let jx = 0, jz = 0;
    for (let i = 0; i < n; i += 1) {
      const nd = S.dir + w * h, [a, b] = speedOf(S), x = S.x + a * h, z = S.z + b * h; if (fits(x, z, nd)) { S.x = x; S.z = z; S.dir = nd; continue; }
      const find = (d) => NEAR.find(([p, q]) => fits(x + p, z + q, d)); let dir = nd, q = find(nd); if (!q) { dir = S.dir; q = find(dir); } let nx = q ? q[0] : -a, nz = q ? q[1] : -b; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (q) { S.x = x + q[0]; S.z = z + q[1]; S.dir = dir; } else S.kw = 0;
      const d = rebound(S, nx, nz, ELASTIC.land, MASS.rower, -nx * L * 0.7, -nz * L * 0.7, L, LOW, HIGH); if (d) { jx += d[0]; jz += d[1]; }
    } if (Math.hypot(jx, jz) > 0.5) felt(jx, jz);
  }
  /** 비어 있는 내 배도 부딪히면 떠내려갔다가 멎는다 */
  let drifted = false; function adrift(dt) { if (g.icy(S.x, S.z)) { S.kx = S.kz = S.kw = S.v = 0; return; } meet(dt); if (S.v || S.kx || S.kz || S.kw) { drifted = true; plough(dt, 0); calmDown(S, dt); S.v *= Math.exp(-dt / 0.9); if (Math.abs(S.v) < 0.02) S.v = 0; } else if (drifted) { drifted = false; save(); post({ a: 'drift', x: +S.x.toFixed(2), z: +S.z.toFixed(2), d: +turnTo(0, S.dir).toFixed(3) }); } }
  function row(dt, t, mx, mz, on, fast) {
    if (ride) { const x = player.x, z = player.z; glide(ride); seat(); out.vx = dt > 0 ? (player.x - x) / dt : 0; out.vz = dt > 0 ? (player.z - z) / dt : 0; if (Math.hypot(out.vx, out.vz) > 14) out.vx = out.vz = 0; if (on && t - told > 25) { told = t; toast(ride.in ? '노는 배 주인이 저어요. 편히 앉아 풍경을 봐요' : '배 주인이 타면 떠나요. E를 누르면 내려요'); } return out; }
    if (g.icy(S.x, S.z)) { v = 0; pull = 0; if (on && t - warned > 6) { warned = t; toast('호수가 얼어서 배가 움직이지 않아요. E를 누르면 내려요'); } seat(); return out; }
    const load = laden(S.water || 0); let want = 0, turn = 0; if (on) { const d = turnTo(S.dir, Math.atan2(-mx, -mz)), back = Math.abs(d) > 2.2; want = (back ? -1.7 : fast ? FAST : ROW) * load * Math.max(0.12, Math.cos(d)); turn = cl(d * 1.8, -1, 1) * 1.15; }
    v += (want - v) * (1 - Math.exp(-dt * (on ? 1.5 : 0.75))); pull += ((on ? 1 : 0) - pull) * (1 - Math.exp(-dt * 5));
    const was = [S.x, S.z]; if (dt > 0) { S.v = v; meet(dt); plough(dt, turn); calmDown(S, dt); v = S.v; }
    if (on) { const old = Math.floor(ph / TAU); ph += dt * (fast ? 4.6 : 3.3); if (Math.floor(ph / TAU) !== old) { sound.boat('row'); for (const s of [-1, 1]) ripple(...at(s * 2.4, -0.3), 1.3); ripple(...at(0, L), 1.8); } }
    out.vx = dt > 0 ? (S.x - was[0]) / dt : 0; out.vz = dt > 0 ? (S.z - was[1]) / dt : 0; if (Math.hypot(out.vx, out.vz) > 14) out.vx = out.vz = 0; if (t > saveAt) { saveAt = t + 4; save(); } seat(); return out;
  }
  const out = { vx: 0, vz: 0 };
  /** 찬 물만큼 가라앉는다. 가득 차면 반쯤 잠긴다 */
  const dip = (q) => { const w = q.full > 0 ? Math.min(1, q.full / 1.5) * 0.4 : (q.water || 0) * 0.26; const n = performance.now(), e = 1 - Math.exp(-Math.min(200, n - (q.lowAt || n)) / 700); q.lowAt = n; q.low = (q.low || 0) + (w - (q.low || 0)) * e; return q.low; };
  //  배 하나의 흔들림과 노
  function pose(R, T, O, q, ph, pull, sp, t) { const k = calm ? 0.25 : 1, ice = g.icy(q.x, q.z), up = ice ? 0.12 : (Math.sin(t * 1.25) * 0.03 + Math.sin(t * 0.8 + 1) * 0.015) * k; R.visible = Math.hypot(q.x - g.camera.position.x, q.z - g.camera.position.z) < g.far() + 6; R.position.set(q.x, waterY + up - dip(q), q.z); R.rotation.y = q.dir; T.rotation.set(ice ? 0 : (Math.sin(t * 0.9) * 0.012 + cl(sp / FAST, -1, 1) * 0.03 + Math.sin(ph) * 0.012 * pull) * k, 0, ice ? 0.05 : Math.sin(t * 1.1 + 2) * 0.022 * k); for (const [s, o] of O) { o.rotation.y = s * (0.1 + (0.62 * Math.cos(ph) - 0.1) * pull); o.rotation.z = -s * (0.12 + (0.2 + 0.16 * Math.sin(ph)) * pull); } }
  //  받은 자리에 속도와 도는 빠르기를 이어 그리고, 어긋난 만큼은 0.15초에 걸쳐 맞춘다
  function glide(b) { const now = bus.frame || performance.now(), a = b.base; if (!a || b.t === now) return; const s = Math.max(0, Math.min(AHEAD, (now - a.at) / 1000)), dt = Math.max(0, (now - (b.t || now)) / 1000); b.t = now; settle(b, dt); b.ed *= Math.exp(-dt / EASE); b.x = a.x + a.vx * s + b.ex; b.z = a.z + a.vz * s + b.ez; b.dir = a.dir + a.w * s + b.ed; }
  function put(b, x, z, dir, vx = 0, vz = 0, w = 0) { if (b.base) { const k = since(b.base.at, performance.now()); b.x += b.base.vx * k; b.z += b.base.vz * k; b.dir += b.base.w * k; } const far = !b.base || Math.hypot(b.x - x, b.z - z) > FAR; b.ex = far ? 0 : b.x - x; b.ez = far ? 0 : b.z - z; b.ed = far ? 0 : turnTo(dir, b.dir); b.base = { x, z, dir, vx, vz, w, at: performance.now() }; if (far) { b.x = x; b.z = z; b.dir = dir; } }
  function sink(b) { fleet.delete(b.id); scene.remove(b.root); }
  const twirl = (d, dt, v) => { const w = d?.userData.spin; if (w) w.rotation.z -= dt * (calm ? 0.2 : 0.9 + Math.abs(v) * 1.6); };
  //  옆자리 부탁. 20초 안에 답하지 않으면 없던 일이 된다
  let want = null; const answer = (on) => { if (!want) return false; post({ a: 'yes', id: want.id, on }); want = null; g.askSeat(null); return true; };
  let again = false; // 남의 배 옆자리에서 끊겼는가
  const crew = {
    answer, get asked() { return !!want; }, rule: (on) => { if (here) post({ a: 'ask', on }); },
    /** 서버가 알려 준 배 소식 */
    got(m, me) {
      if (m.ask !== undefined) { if (m.id === me) { want = { id: m.ask, till: performance.now() + (m.ms || 20000) - 500 }; g.askSeat(g.nameOf(m.ask)); sound.ui('menu'); } return; }
      if (m.no === 'gone') { again = false; asked = -1; return; } if (m.no === 'late') { toast('부탁한 사람이 멀리 가서 태우지 못했어요'); return; } if (m.no === 'asked') { toast('배 주인에게 물어봤어요. 가까이에서 잠시 기다려 주세요', 4200); return; }
      if (m.no) { if (m.id === me) { if (m.no === 'guest') return; guest = -1; if (S.on && (m.no === 'role' || m.no === 'slow')) { S.on = false; ashore(S.x, S.z); } if (here && !S.on && (m.no === 'role' || m.no === 'slow')) { g.hold('boat', false); here = false; root.visible = false; save(); } toast('지금은 이 배를 띄울 수 없어요'); } else { asked = -1; toast({ full: '방금 다른 사람이 앉았어요', line: '다른 사람이 먼저 부탁했어요. 잠시 뒤에 다시 해 주세요', nope: '지금은 이 배에 탈 수 없어요', role: '배를 탈 권한이 없어요. 스트리머나 관리자에게 부탁해 보세요', out: '배 주인이 내려 줬어요. 잠시 뒤에 다시 탈 수 있어요', far: '배에 조금 더 가까이 가 주세요' }[m.no] || '지금은 탈 수 없어요', 3800); } return; }
      if (m.id === me) { if (m.gone) { guest = -1; return; } if (m.g !== guest) { const was = guest; guest = m.g; if (guest >= 0) { toast(`🛶 ${g.nameOf(guest)} 님이 옆자리에 탔어요`, 3600); sound.boat('board'); } else if (was >= 0) toast('옆자리 손님이 내렸어요'); } return; }
      let b = fleet.get(m.id); if (m.gone) { if (!b) return; sink(b); if (ride === b) ashore(b.x, b.z, '배 주인이 돌아가서 가까운 물가로 왔어요'); return; }
      if (!b) { const r = root.clone(true), T = r.children[0]; r.visible = false; scene.add(r); b = { id: m.id, root: r, tilt: T, oars: [[1, T.children[1]], [-1, T.children[2]]], x: m.x, z: m.z, dir: m.d, base: null, ex: 0, ez: 0, ed: 0, t: 0, ph: 0, pull: 0, v: 0, in: false, g: -1 }; r.position.set(b.x, waterY, b.z); fleet.set(m.id, b); }
      if (m.k ? m.k.join() !== b.look : b.look !== '0') { b.look = m.k ? m.k.join() : '0'; b.deco = wear(b.tilt, lookOf(m.k)); }
      if (!b.base || !m.in || !b.in) put(b, m.x, m.z, m.d); b.in = m.in; b.g = m.g;
      if (ride === b && b.g !== me) { ashore(b.x, b.z, '배 주인이 물가에 내려 줬어요'); return; }
      if (b.g === me && ride !== b) { if ((asked !== b.id && !(again && asked === -2)) || S.on || g.tied()) { post({ a: 'quit' }); return; } const back = again; again = false; asked = -1; dry = { x: player.x, z: player.z }; ride = b; glide(b); player.vy = 0; player.onGround = true; seat(); g.boarded(true); sound.boat('board'); ripple(b.x, b.z, 2.2); toast(`🛶 ${g.nameOf(b.id)} 님의 배 옆자리${back ? '로 돌아왔어요' : '에 앉았어요'}`, 4200); }
    },
    moved(l, me) { for (const [id, x, z, d, vx, vz, w] of l) { const b = id !== me && fleet.get(id); if (b) put(b, x, z, d, vx, vz, w); } },
    /** 연결이 끊기면 남의 배는 모두 사라진다 */
    clear() { if (ride) again = true; guest = -1; asked = -1; if (want) { want = null; g.askSeat(null); } const r = ride; for (const b of [...fleet.values()]) sink(b); if (r) ashore(r.x, r.z, '연결이 끊겨서 가까운 물가로 왔어요'); },
    /** 들어온 뒤 내 배를 월드에 알린다 */
    host() { if (again) { asked = -2; post({ a: 'back' }); } if (!here) return; post({ a: 'set', x: S.x, z: S.z, d: S.dir, k: look, ...(g.asks() ? { ask: 1 } : {}) }); if (S.on) post({ a: 'on' }); },
    palOf(id) { const b = fleet.get(id); if (!b?.in) return null; const [x, z] = at(...(b.g >= 0 ? BOW : PAL), b.x, b.z, b.dir); return [x, deck(b.root) - 0.02, z]; },
    seatOf(id, me) { const s = (b, w, r) => { const [x, z] = at(...w, b.x, b.z, b.dir); return [x, deck(r), z]; }; if (here && id === guest) return s(S, PAL, root); for (const b of fleet.values()) { if (b.id === id && b.in) return s(b, ME, b.root); if (b.g === id && id !== me) return s(b, PAL, b.root); } return null; },
    get at() { return S.on ? [+S.x.toFixed(2), +S.z.toFixed(2), +turnTo(0, S.dir).toFixed(3)] : undefined; },
    free() { if (S.on || ride) return null; let best = null, low = REACH + 0.7; for (const b of fleet.values()) { const d = Math.hypot(b.x - player.x, b.z - player.z); if (b.g < 0 && d < low) { low = d; best = b; } } return best; },
    join(b) { if (!g.may('boat')) return; if (performance.now() - askedAt < 700) return; askedAt = performance.now(); asked = b.id; post({ a: 'join', id: b.id }); },
    drop() { if (guest >= 0) post({ a: 'drop' }); },
  };
  function sail(t, dt) { for (const b of fleet.values()) { const x = b.lx ?? b.x, z = b.lz ?? b.z; glide(b); b.lx = b.x; b.lz = b.z; const sp = dt > 0 ? -((b.x - x) * Math.sin(b.dir) + (b.z - z) * Math.cos(b.dir)) / dt : 0; b.v += (cl(sp, -FAST, FAST) - b.v) * (1 - Math.exp(-dt * 4)); b.pull += ((b.in && b.v > 0.9 ? 1 : 0) - b.pull) * (1 - Math.exp(-dt * 4)); if (b.pull > 0.4) { const old = Math.floor(b.ph / TAU); b.ph += dt * (b.v > ROW + 0.8 ? 4.6 : 3.3); if (Math.floor(b.ph / TAU) !== old) { if (Math.hypot(b.x - player.x, b.z - player.z) < 14) sound.boat('row'); for (const s of [-1, 1]) ripple(...at(s * 2.4, -0.3, b.x, b.z, b.dir), 1.3); } } twirl(b.deco, dt, b.v); pose(b.root, b.tilt, b.oars, b, b.ph, b.pull, b.v, t); } }
  function update(t, dt) {
    hold(S, dt); for (const b of fleet.values()) hold(b, dt);
    if (want && performance.now() > want.till) { want = null; g.askSeat(null); }
    sail(t, dt);
    if (S.on || here) {       if (!S.on) { v = 0; pull *= Math.exp(-dt * 4); if (here && dt > 0) adrift(dt); }
      twirl(deco, dt, v); pose(root, tilt, oars, S, ph, pull, v, t); }
    if (list.length || rings.count) { const d = g.dummy, lit = 0.09 - 0.055 * g.night(); let n = 0; for (let i = list.length - 1; i >= 0; i -= 1) { const q = list[i]; q.t += dt / 1.9; if (q.t >= 1) { list.splice(i, 1); continue; } const s = q.s * (0.25 + 0.95 * Math.sqrt(q.t)); d.position.set(q.x, waterY + 0.03, q.z); d.rotation.set(0, 0, 0); d.scale.set(s, 1, s); d.updateMatrix(); rings.setMatrixAt(n, d.matrix); rings.setColorAt(n, tone.setScalar(lit * (1 - q.t))); n += 1; } rings.count = n; rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true; }
  }

  // ───────── 꾸미기 ─────────  한 번 만든 장식은 계속 내 것이라 재료 없이 바꿔 달 수 있다
  const near = () => S.on || close(), costText = (c) => Object.entries(c).map(([m, n]) => `${g.goodName(m)} ${Math.min(n, g.count(m))}/${n}`).join(' · ');
  function change(i, n) { look = look.map((q, j) => (j === i ? n : q)); deco = wear(tilt, look); save(); post({ a: 'look', k: look }); ripple(S.x, S.z, 1.8); }
  function fit(i, n) {
    if (!here || !near() || !g.may('boat')) return false; const q = SLOTS[i].list[n - 1], key = `${i}-${n}`; if (!q) { change(i + 1, 0); sound.wood('place'); toast(`${SLOTS[i].name} 장식을 떼었어요. 다시 달 때는 재료가 들지 않아요`); return true; }
    if (!own.has(key)) { const short = Object.entries(q.cost).find(([m, c]) => g.count(m) < c); if (short) { toast(`${g.goodName(short[0])} ${short[1] - g.count(short[0])}개가 더 있으면 만들 수 있어요`); return false; } for (const [m, c] of Object.entries(q.cost)) for (let k = 0; k < c; k += 1) g.take(m); own.add(key); sound.wood('done'); } else sound.wood('place');
    change(i + 1, n); toast(`${q.icon} 배에 달았어요 · ${q.name}`); return true;
  }
  function paint(n) { if (!here || !near() || !g.may('boat')) return false; change(0, n); sound.wood('pop'); toast(`배 색: ${n ? PAINTS[n][0] : '🛶'} ${PAINTS[n][1]}`); return true; }
  const slotMenu = (i) => g.openMenu({ title: SLOTS[i].name, note: '', opts: [...SLOTS[i].list.map((q, j) => [q.icon, own.has(`${i}-${j + 1}`) ? q.name : `${q.name}  ·  ${costText(q.cost)}`, () => fit(i, j + 1)]).filter((_, j) => look[i + 1] !== j + 1 && (!SLOTS[i].list[j].xmas || season.xmas || own.has(`${i}-${j + 1}`))), ...(look[i + 1] ? [['🍃', `${SLOTS[i].list[look[i + 1] - 1].name} 떼기`, () => fit(i, 0)]] : [])] });
  const colors = () => g.openMenu({ title: '배 색', note: '', opts: PAINTS.map(([icon, name], n) => [n ? icon : '🛶', name, () => paint(n)]).filter((_, n) => n !== look[0]) });
  const decorate = () => g.openMenu({ title: '배 꾸미기', note: '', opts: [['🎨', '배 색 바꾸기', () => colors()], ...SLOTS.map((s, i) => [s.icon, `${s.name}${look[i + 1] ? `  ·  ${s.list[look[i + 1] - 1].name}` : ''}`, () => slotMenu(i)])] });
  const DECO = ['🎀', '배 꾸미기', () => decorate()];

  // ───────── 선택지 ─────────
  const opts = () => (g.count('boat') && !S.on && !ride && spot() ? [['🛶', '나무배 띄우기', () => launch()]] : []);
  const close = () => here && !S.on && !ride && Math.hypot(S.x - player.x, S.z - player.z) < REACH + 0.7;
  const menu = () => ({ title: '🛶 나무배', note: '', opts: [['🛶', guest >= 0 ? `${g.nameOf(guest)} 님과 함께 타기` : g.pal() ? '몽실이와 함께 타기' : '배에 타기', () => board()], DECO, ['🎒', '가방에 넣기', () => pack()]] });
  update(0, 0);
  const api = { hit: (dx, dz) => { S.v = S.on ? v : S.v || 0; shove(S, dx, dz, 0, 0, L, LOW, HIGH); if (S.on) v = S.v; felt(dx, dz); }, get parked() { return [...(here && !S.on && guest < 0 ? [S] : []), ...[...fleet.values()].filter((b) => !b.in && b.g < 0)]; }, S, crew, DECO, fit, paint, get look() { return look; }, own, fleet, get guest() { return guest; }, get ride() { return ride; }, get seat() { return ride ? 1 : undefined; }, resume(q) { if (MULTI && q === 1) again = true; }, launch, board, leave, pack, row, update, opts, close, menu, fits, landing, spot, save, get here() { return here; }, get aboard() { return S.on || !!ride; }, get deck() { return deck(); }, get dry() { return dry; }, get moving() { S.v = S.on ? v : S.v; return speedOf(S); }, get speed() { return ride ? ride.v : v; }, palSeat() { const p = P(), [x, z] = at(...(ride || guest >= 0 ? BOW : PAL), p.x, p.z, p.dir); return { x, z, y: deck() - 0.02 }; }, marks: () => [...(here ? [{ x: S.x, z: S.z, icon: '🛶' }] : []), ...[...fleet.values()].map((b) => ({ x: b.x, z: b.z, icon: '🛶' }))] };
  if (S.on) { S.on = false; if (here) board(true); } return api;
}
