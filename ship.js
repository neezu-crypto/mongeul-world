// 유람선: 선착장에 떠 있는 큰 배. 운전 권한이 있는 사람이 몰고, 다른 사람은 갑판을 걸어 다니며 함께 간다.
//  좌표: 배의 앞이 -z, 물 높이가 y=0. 혼자 하기에서는 내가 선장이다
import * as THREE from './vendor/three.module.min.js';
import { LINER, depth, hull } from './hull.js?v=230';
import { MULTI, store } from './save.js?v=230';
import { AHEAD, EASE, FAR, bus, settle, since } from './bus.js?v=230';
import { createFilm } from './film.js?v=230';
import { BRACE, ELASTIC, MASS, STEP, calmDown, crash, flung, rebound, shove, speedOf } from './laws.js?v=230'; import { bump } from './hull.js?v=230'; import { DOCKS, HOME_DOCK, SHIP, COME, comeAt, berth, onDock, seaEdge, seaClamp, MID, HALF } from './shared.js?v=230';
const PI = Math.PI, TAU = PI * 2, KEY = 'fow:ship:v1', { L, W, TOP, GEARS } = SHIP, DECK = 1.05, CRUISE = 5.6, HELM = [0, -2.7], DRAFT = 0.85, REACH = 4.6;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), turnTo = (a, b) => ((b - a + PI) % TAU + TAU) % TAU - PI, r2 = (v) => +v.toFixed(2);
const wide = (z) => { const s = z / L; return s < 0 ? W * (1 - (-s) ** 2.8) + 0.06 : W * (1 - 0.14 * s * s); }, sheer = (z) => { const s = z / L; return DECK + (s < 0 ? 0.55 : 0.12) * Math.abs(s) ** 2.4; };
//  갑판에서 비켜 가는 것 [가운데 x, z, 반 너비, 반 깊이]
const SOLID = [[0, -3.5, 0.5, 0.26], [0, 0.9, 0.46, 1.25], [0, 5.2, 0.98, 0.95]];

/** 이어 붙인 단면으로 만드는 몸통. rows: z마다 [x, y] 점들 */
export function skin(rows, flip) {
  const p = [], u = []; for (let i = 0; i < rows.length - 1; i += 1) for (let j = 0; j < rows[i].length - 1; j += 1) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j]; for (const e of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) { p.push(...e); u.push(e[0] * 0.5 + e[1] * 0.3, e[2] * 0.3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
}

export function createShip(g) {
  let primed = false;
  const { scene, player, kit, calm, toast, sound, waterY } = g, S = { ...berth(HOME_DOCK), v: 0, w: 0, by: -1 }, D = { x: 0, z: 2 }; S.dir = S.d; delete S.d;
  let on = false, helm = false, me = -1, asked = 0, ride = null, rud = 0, phase = 0, saveAt = 0, bumped = -9, stuck = 0, pen = 0, wakeAt = 0, base = null, stamp = 0, last = null, px = 0, pz = 0, lvx = 0, lvz = 0, pal = { x: 1, z: 2.6 };
  const E3 = { ex: 0, ez: 0, ed: 0 };
  const at = (lx, lz, q = S) => { const c = Math.cos(q.dir), s = Math.sin(q.dir); return [q.x + lx * c + lz * s, q.z - lx * s + lz * c]; }, inv = (x, z) => { const c = Math.cos(S.dir), s = Math.sin(S.dir), a = x - S.x, b = z - S.z; return [a * c - b * s, a * s + b * c]; };

  // ───────── 뜰 수 있는 자리 ─────────
  const RIM = []; for (let i = 0; i <= 16; i += 1) { const z = -L + i * L / 8, w = Math.min(W, wide(z)); RIM.push([-w, z], [w, z]); } RIM.push([0, 0], [0, -L], [0, L], [-W * 0.45, L], [W * 0.45, L]);
  //  선착장의 테두리. 뱃전의 점 사이로 모서리가 파고드는 것까지 잡는다. PAD는 눌렸을 때도 겹쳐 보이지 않게 두는 틈
  const PAD = 0.3, EDGE = DOCKS.map((d) => { const p = [], put = (u, s) => p.push([d.x + d.dx * u - d.dz * s, d.z + d.dz * u + d.dx * s]), w = 1.35 + PAD, e = d.len + PAD; for (let i = -4; i <= 4; i += 1) put(e, w * i / 4); for (let u = e - 0.45; u > 0; u -= 0.45) { put(u, -w); put(u, w); } return { x: d.x + d.dx * d.len / 2, z: d.z + d.dz * d.len / 2, r: d.len / 2 + L + 6, p }; });
  const bites = (x, z, dir) => { for (const q of EDGE) { if (Math.hypot(q.x - x, q.z - z) > q.r) continue; const c = Math.cos(dir), s = Math.sin(dir); for (const [px, pz] of q.p) { const a = px - x, b = pz - z, lz = a * s + b * c; if (Math.abs(lz) < L && Math.abs(a * c - b * s) < Math.min(W, wide(lz))) return true; } } return false; };
  //  해상전투의 대포배도 막는 것으로 본다. 이미 겹쳤을 때는 더 파고드는 쪽만 막아서 빠져나올 수 있다
  const foe = { at: -1, k: 0 }, bars = (x, z, d) => { const F = g.foes(); if (!F.length) return false; const at = bus.frame; if (foe.at !== at) { foe.at = at; foe.k = depth(hull(S.x, S.z, S.dir, LINER), F, 0.1); } return depth(hull(x, z, d, LINER), F, 0.1) > foe.k + 0.004; };
  const wet = (x, z, all) => seaEdge(x, z) > 4 && g.heightAt(x, z) < waterY - DRAFT && !onDock(x, z, PAD) && !g.onPier(x, z, all), fits = (x, z, dir) => !bites(x, z, dir) && !bars(x, z, dir) && RIM.every(([a, b]) => wet(...at(a, b, { x, z, dir })));
  //  바다의 끝(부표 줄): 배가 줄을 넘지 않게 안쪽으로 민다
  const LIM = HALF - 4.02; function inside(x, z, dir) { let ox = 0, oz = 0; for (const [a, b] of RIM) { const [p, q] = at(a, b, { x: x - MID, z: z - MID, dir }); if (p > LIM) ox = Math.min(ox, LIM - p); else if (p < -LIM) ox = Math.max(ox, -LIM - p); if (q > LIM) oz = Math.min(oz, LIM - q); else if (q < -LIM) oz = Math.max(oz, -LIM - q); } return [x + ox, z + oz]; }
  /** 줄을 향해 갈 때 낼 수 있는 빠르기. 가까울수록 느려지고, 비스듬하면 줄을 따라 미끄러진다 */
  function ease(sign) { const ux = -Math.sin(S.dir) * sign, uz = -Math.cos(S.dir) * sign, [px, pz] = at(0, -L * sign); let top = 99; for (const [u, p] of [[ux, px], [uz, pz]]) { const k = Math.abs(u); if (k > 0.05) top = Math.min(top, Math.max(0.4 * Math.max(0, LIM - Math.sign(u) * p) / k, 5 * (1 - k))); } return top; }
  /** 앞(뒤)으로 왼쪽·가운데·오른쪽이 얼마나 비어 있는지(m). 닿기 전에 미리 느려지는 데 쓴다 */
  let LOOK = 13; const SOFT = 0.3, clear = (sign) => [[-1.7, 0.62], [0, 1], [1.7, 0.62]].map(([a, k]) => { for (let d = 0.4; d < LOOK; d += 0.7) if (!wet(...at(a, -(L * k + d) * sign))) return d - 0.4; return LOOK; });
  /** 막힌 자리에서 가장 조금 비켜난 자리. 비스듬히 닿으면 옆으로 미끄러지는 셈이 된다 */
  function nudge(x, z, dir, far) { if (fits(x, z, dir)) return [x, z];
    //  선착장 모서리에 옆구리가 걸리면 뒤로 물러나지 않고 옆으로 비켜 간다
    const hits = RIM.filter(([a, b]) => { const [p, q] = at(a, b, { x, z, dir }); return onDock(p, q, PAD) || g.onPier(p, q); }); if (hits.length && hits.every(([, b]) => b > -L * 0.8)) { const sx = Math.cos(dir), sz = -Math.sin(dir); for (let i = 1; i <= 10; i += 1) for (const e of [1, -1]) { const m = 0.045 * i * e; if (!fits(x + sx * m, z + sz * m, dir)) continue; let u = 0.045 * (i - 1), o = 0.045 * i; for (let n = 0; n < 4; n += 1) { const c = (u + o) / 2; if (fits(x + sx * c * e, z + sz * c * e, dir)) o = c; else u = c; } return [x + sx * o * e, z + sz * o * e, 1]; } }
    for (let i = 1; i <= 8; i += 1) { const r = far * i / 8; for (let j = 0; j < 24; j += 1) { const a = j / 24 * TAU, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (!fits(p, q, dir)) continue;
    //  곁의 각도와 더 짧은 거리를 살펴 떨림 없이 매끄럽게
    let best = [p, q], lo = r; for (const e of [0, -0.09, 0.09, -0.18, 0.18]) { const c = Math.cos(a + e), w = Math.sin(a + e); if (!fits(x + c * lo * 0.995, z + w * lo * 0.995, dir)) continue; let u = 0, o = lo * 0.995; for (let n = 0; n < 5; n += 1) { const m = (u + o) / 2; if (fits(x + c * m, z + w * m, dir)) o = m; else u = m; } lo = o; best = [x + c * o, z + w * o]; } return best; } } return null; }
  if (!MULTI) try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.n === 1 && [s.x, s.z, s.dir].every(Number.isFinite)) { const q = nudge(s.x, s.z, s.dir, 0.6); if (q) Object.assign(S, { x: q[0], z: q[1], dir: s.dir }); } } catch (_) { /* 선착장에서 */ }
  const save = () => { if (!MULTI) store(KEY, JSON.stringify({ n: 1, x: r2(S.x), z: r2(S.z), dir: +S.dir.toFixed(3) })); };

  // ───────── 배 모양 ─────────
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); root.rotation.order = 'YXZ'; scene.add(root);
  const CREAM = 0xfff3e0, CORAL = 0xf0938a, MINT = 0x8fc9bd, WOOD = 0xc98f5e, ZS = Array.from({ length: 25 }, (_, i) => -L + i * L / 12), RAIL = 0.82;
  const body = kit.piece((b) => {
    const band = (lo, hi, k, color, both) => { for (const s of [-1, 1]) for (const f of both ? [true, false] : [s < 0]) b.put(0, 'plain', skin(ZS.map((z) => [0, 1].map((e) => { const h = e ? hi(z) : lo(z), u = cl((h + 0.7) / (sheer(z) + 0.7)); return [s * wide(z) * (k + (1 - k) * Math.sqrt(u)), h, z - (z < -L * 0.6 ? (1 - u) * -0.7 * (-z / L) : 0)]; })), f), { color, line: false }); };
    band(() => -0.7, () => 0.14, 0.72, CORAL); band(() => 0.14, (z) => sheer(z) - 0.2, 0.72, CREAM); band((z) => sheer(z) - 0.2, (z) => sheer(z) + 0.1, 0.72, MINT, true);
    for (const s of [-1, 1]) for (let i = 0; i < 24; i += 1) { const P = (z) => [s * (wide(z) * 0.985 + 0.02), sheer(z) - 0.2, z]; b.log(0, P(ZS[i]), P(ZS[i + 1]), 0.045, { n: 6, color: WOOD, ends: false }); } // 옆구리 띠
{ const N = 8, k = (h) => 0.72 + 0.28 * Math.sqrt(cl((h + 0.7) / (sheer(L) + 0.7))), row = (h) => [[-wide(L) * k(h), h, L], [wide(L) * k(h), h, L]], hs = [[-0.7, 0.14, CORAL], [0.14, sheer(L) - 0.2, CREAM], [sheer(L) - 0.2, sheer(L) + 0.1, MINT]]; for (const [lo, hi, color] of hs) { const R = Array.from({ length: N + 1 }, (_, i) => row(lo + (hi - lo) * i / N)); for (const f of [true, false]) b.put(0, 'plain', skin(R, f), { color, line: false }); } } // 뒤판
    b.put(0, 'plank', skin(ZS.map((z) => [[-wide(z), DECK, z], [wide(z), DECK, z]]), true), { color: 0xe9bd8a, line: false }); // 갑판
    //  난간: 배 가장자리를 따라 기둥과 손잡이
    for (const s of [-1, 1]) for (let i = 0; i < 24; i += 1) { const P = (z, h) => [s * Math.max(0.03, wide(z) - 0.1), sheer(z) + h, z], a = ZS[i], c = ZS[i + 1]; b.log(0, P(a, RAIL), P(c, RAIL), 0.052, { n: 7, color: WOOD, ends: false }); b.log(0, P(a, RAIL * 0.5), P(c, RAIL * 0.5), 0.026, { n: 5, color: CREAM, ends: false, line: false }); if (i % 2 === 0) b.log(0, P(a, 0), P(a, RAIL), 0.045, { n: 6, color: CREAM }); }
    for (const h of [RAIL, RAIL * 0.5]) b.log(0, [-wide(L) + 0.1, sheer(L) + h, L - 0.05], [wide(L) - 0.1, sheer(L) + h, L - 0.05], h === RAIL ? 0.052 : 0.026, { n: 7, color: h === RAIL ? WOOD : CREAM });
    for (const s of [-1, 1]) b.log(0, [s * (wide(L) - 0.1), DECK, L - 0.05], [s * (wide(L) - 0.1), sheer(L) + RAIL, L - 0.05], 0.045, { n: 6, color: CREAM });
    //  구명 튜브
    for (const s of [-1, 1]) for (const z of [-1.2, 3.1]) for (let k = 0; k < 8; k += 1) b.put(0, 'plain', new THREE.TorusGeometry(0.27, 0.075, 8, 4, TAU / 8), { at: [s * (wide(z) + 0.0), DECK + 0.42, z], rot: [0, s * PI / 2, k * TAU / 8], color: k % 2 ? CORAL : 0xffffff, line: false });
    //  운전대
    b.box(0, 'plank', [0.95, 0.85, 0.42], { at: [0, DECK + 0.42, -3.52], color: 0xd9a06c }); b.box(0, 'plain', [1.05, 0.07, 0.52], { at: [0, DECK + 0.88, -3.5], rot: [0.16, 0, 0], color: MINT });
    //  가운데 긴 의자: 등을 맞대고 앉는다
    b.box(0, 'plank', [0.98, 0.08, 2.5], { at: [0, DECK + 0.42, 0.9], color: 0xf0cf9e }); b.box(0, 'plank', [0.09, 0.62, 2.5], { at: [0, DECK + 0.76, 0.9], color: 0xf0cf9e }); for (const z of [-0.15, 1.95]) b.box(0, 'plank', [0.8, 0.4, 0.12], { at: [0, DECK + 0.2, z], color: 0xb57e52 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) b.box(0, 'plain', [0.36, 0.1, 0.68], { at: [s * 0.26, DECK + 0.51, 0.1 + i * 0.8], color: [CORAL, MINT, 0xffd98a][i] });
    //  뱃머리: 종과 닻
    b.log(0, [0, sheer(-L) - 0.1, -L + 0.25], [0, sheer(-L) + 1.75, -L + 0.05], 0.05, { n: 7, color: WOOD }); b.put(0, 'plain', new THREE.ConeGeometry(0.16, 0.24, 10), { at: [0, sheer(-L) + 0.98, -L + 0.36], color: 0xffd25e });
  });
  const cabin = kit.piece((b) => {
    const y = DECK, z = 5.2; b.box(0, 'plain', [1.9, 1.35, 1.8], { at: [0, y + 0.67, z], color: CREAM }); b.box(0, 'plain', [2.15, 0.12, 2.05], { at: [0, y + 1.4, z], color: CORAL }); b.box(0, 'plank', [0.62, 1.02, 0.05], { at: [0, y + 0.52, z - 0.92], color: 0xb57e52 });
    for (const s of [-1, 1]) for (const q of [-0.45, 0.45]) { b.put(0, 'pane', new THREE.CylinderGeometry(0.21, 0.21, 0.04, 18), { at: [s * 0.96, y + 0.82, z + q], rot: [0, 0, PI / 2] }); b.put(0, 'plain', new THREE.TorusGeometry(0.22, 0.045, 7, 18), { at: [s * 0.97, y + 0.82, z + q], rot: [0, PI / 2, 0], color: 0xffd98a }); }
    b.put(0, 'plain', new THREE.CylinderGeometry(0.36, 0.42, 1.15, 18), { at: [0, y + 1.98, z + 0.15], color: CREAM }); b.put(0, 'plain', new THREE.CylinderGeometry(0.385, 0.395, 0.3, 18), { at: [0, y + 2.12, z + 0.15], color: CORAL }); b.put(0, 'plain', new THREE.CylinderGeometry(0.4, 0.4, 0.12, 18), { at: [0, y + 2.6, z + 0.15], color: 0x7a5a4a });
  });
  //  유리천장: 꺾인 지붕 모양의 나무 살에 유리를 끼웠다. 비·눈·밤빛은 온실집 비닐과 같은 셰이더(film.js)로 그린다
  const RY = DECK + 2.45, RZ = [-4.1, 3.82], BAY = 6, ARC = [[2.02, 0], [1.34, 0.46], [0, 0.74]], bayAt = (i) => RZ[0] + (RZ[1] - RZ[0]) * i / BAY;
  const awning = kit.piece((b) => {
    for (let i = 0; i <= BAY; i += 1) for (const s of [-1, 1]) for (let k = 0; k < 2; k += 1) b.log(0, [s * ARC[k][0], RY + ARC[k][1], bayAt(i)], [s * ARC[k + 1][0], RY + ARC[k + 1][1], bayAt(i)], i === 0 || i === BAY ? 0.042 : 0.03, { n: 6, color: CREAM, ends: false });
    for (const [x, h, r, color] of [[2.02, 0, 0.06, MINT], [1.34, 0.46, 0.036, CREAM], [0, 0.74, 0.045, MINT]]) for (const s of x ? [-1, 1] : [1]) b.log(0, [s * x, RY + h, RZ[0] - 0.08], [s * x, RY + h, RZ[1] + 0.08], r, { n: 7, color });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i += 1) b.put(0, 'pane', new THREE.IcosahedronGeometry(0.075, 1), { at: [s * 1.9, RY - 0.2 - 0.07 * (i % 2), RZ[0] + 0.6 + i * 0.96], line: false });
  });
  const glass = createFilm(g.shared, g.shared), panes = []; glass.uniforms.uAt.value.set(0, RY - 0.25, 0);
  for (let i = 0; i < BAY; i += 1) for (const s of [-1, 1]) for (let k = 0; k < 2; k += 1) { const [x0, y0] = ARC[k], [x1, y1] = ARC[k + 1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); panes.push([[s * (x0 + x1) / 2, RY + (y0 + y1) / 2, (bayAt(i) + bayAt(i + 1)) / 2], [0, 0, 1], [s * dx / l, dy / l, 0], [s * -dy / l, dx / l, 0], bayAt(1) - bayAt(0), l, 1]); }
  const roof = glass.mesh(panes); roof.renderOrder = 4; tilt.add(roof); const seen = new THREE.Vector3();
  /** 유리천장 아래인가 */
  const roofed = (x, z) => { const [a, b] = inv(x, z); return Math.abs(a) < 2.05 && b > RZ[0] - 0.1 && b < RZ[1] + 0.1 && !(on && footUp() > HIGH); };
  const posts = kit.piece((b) => { const y = DECK + 2.45, X = 1.94; for (const s of [-1, 1]) { for (const z of [-3.9, -0.1, 3.6]) b.log(0, [s * (wide(z) - 0.14), DECK, z], [s * X, y, z], 0.05, { n: 7, color: CREAM }); b.log(0, [s * X, y, -4.05], [s * X, y, 3.8], 0.04, { n: 6, color: WOOD }); } });
  const wheel = kit.piece((b) => { b.put(0, 'plain', new THREE.TorusGeometry(0.33, 0.045, 8, 24), { color: 0xa8673e }); for (let i = 0; i < 4; i += 1) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a); b.log(0, [-c * 0.46, -s * 0.46, 0], [c * 0.46, s * 0.46, 0], 0.028, { n: 6, color: 0xc98f5e }); } b.put(0, 'plain', new THREE.IcosahedronGeometry(0.075, 1), { at: [0, 0, 0.03], color: 0xffd25e }); }); wheel.position.set(0, DECK + 1.12, -3.2); wheel.rotation.x = -0.3;
  const flag = kit.piece((b) => { b.log(0, [0, 0, 0], [0, 1.5, 0], 0.03, { n: 6, color: WOOD }); b.put(0, 'plain', new THREE.BoxGeometry(0.04, 0.42, 0.72), { at: [0, 1.24, 0.38], color: MINT }); b.put(0, 'plain', new THREE.IcosahedronGeometry(0.12, 1), { at: [0, 1.24, 0.38], scale: [0.4, 1, 1], color: 0xffffff, line: false }); }); flag.position.set(0, sheer(L) + 0.2, L - 0.1);
  tilt.add(body, cabin, posts, awning, wheel, flag);
  const fade = (q, k) => { if (!!q.userData.dim === k) return; q.userData.dim = k; for (const m of q.children) m.material = kit.mat(m.userData.t, k); };

  // ───────── 선착장 ─────────
  const top = waterY + 0.62, ground = (x, z) => (onDock(x, z) ? top : -99), signs = [];
  for (const q of DOCKS) {
    const m = kit.piece((b) => { for (let i = 0; i < Math.round((q.len + 2) / 0.46); i += 1) b.box(0, 'plank', [2.62 + (i % 3) * 0.04, 0.1, 0.42], { at: [0, 0.57, -(-2 + 0.23 + i * 0.46)], color: [0xe6b98a, 0xdcab7a, 0xefc797][i % 3], turn: true }); for (const s of [-1, 1]) { b.log(0, [s * 1.15, 0.45, 2], [s * 1.15, 0.45, -q.len], 0.07, { n: 6, color: 0xa8744a }); for (let u = 1; u <= q.len; u += (q.len - 1.3) / 3) b.log(0, [s * 1.2, -3.4, -u], [s * 1.2, 1.12, -u], 0.12, { n: 8, color: 0xb08968 }); }
      for (const s of [-1, 1]) { const u = q.len - 0.35; b.log(0, [s * 1.2, 1, -u], [s * 1.2, 2.5, -u], 0.055, { n: 7, color: 0x8a6a58 }); b.put(0, 'pane', new THREE.CylinderGeometry(0.16, 0.13, 0.36, 8), { at: [s * 1.2, 2.66, -u] }); b.put(0, 'plain', new THREE.ConeGeometry(0.27, 0.22, 8), { at: [s * 1.2, 2.95, -u], color: 0x6b5348 }); }
      b.log(0, [-1.75, -0.9, 1.1], [-1.75, 2.5, 1.1], 0.075, { n: 7, color: 0x8b5b40 }); b.box(0, 'plank', [1.9, 0.82, 0.09], { at: [-1.75, 2.2, 1.18], color: 0xd9a876 }); });
    m.position.set(q.x, waterY, q.z); m.rotation.y = Math.atan2(-q.dx, -q.dz); const map = g.makeTexture(384, 160, (c) => { c.fillStyle = '#5fa9b8'; c.beginPath(); c.roundRect(6, 6, 372, 148, 30); c.fill(); c.lineWidth = 8; c.strokeStyle = '#fff6e2'; c.stroke(); c.fillStyle = '#fffdf2'; c.font = '700 50px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('유람선', 192, 56); c.font = '600 32px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText(q.name, 192, 112); });
    for (const [z, a] of [[1.235, 0], [1.125, PI]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.75), new THREE.MeshBasicMaterial({ map, transparent: true })); f.position.set(-1.75, 2.2, z); f.rotation.y = a; m.add(f); signs.push(f.material); } scene.add(m);
  }

  //  물살: 뒤와 옆으로 퍼지는 고리
  const RN = 44, ringMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: g.makeTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 60); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.55, 'rgba(255,255,255,.5)'); q.addColorStop(0.8, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }) });
  const rings = new THREE.InstancedMesh(g.flat, ringMat, RN), list = [], tone = new THREE.Color(); rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 3; scene.add(rings);
  const foam = (lx, lz, s, k = 1) => { if (list.length < RN) { const [x, z] = at(lx, lz); list.push({ x, z, s, k, t: 0 }); } };

  // ───────── 갑판 걷기 ─────────
  function walk(x, z) { z = cl(z, -L + 1.5, L - 0.6); const w = Math.max(0.05, wide(z) - 0.48); x = cl(x, -w, w); for (const [a, b, hw, hd] of SOLID) { const ox = hw + 0.3 - Math.abs(x - a), oz = hd + 0.3 - Math.abs(z - b); if (ox > 0 && oz > 0) { if (ox < oz) x = a + Math.sign(x - a || 1) * (hw + 0.3); else z = b + Math.sign(z - b || 1) * (hd + 0.3); } } return [x, z]; }
  //  지붕: 유리천장과 선실 지붕, 굴뚝의 높이(갑판에서 잰 것). 발이 그 높이에 있을 때만 디딘다
  const crown = (x, z) => { const a = Math.abs(x); if (z > RZ[0] && z < RZ[1] && a < ARC[0][0]) { const k = a > ARC[1][0] ? 0 : 1, [p, q] = [ARC[k], ARC[k + 1]]; return RY - DECK + p[1] + (q[1] - p[1]) * (p[0] - a) / (p[0] - q[0]) + 0.03; } if (Math.hypot(x, z - 5.35) < 0.42) return 2.66; return a < 1.07 && Math.abs(z - 5.2) < 1.02 ? 1.46 : -1; };
  let lad = null, spilt = false; const footUp = () => player.y - deckY(), tread = (x, z, f) => { const h = crown(x, z); return h > 0 && h <= f + HOIST ? h : -1; }, HIGH = 1.2, HOIST = 0.5 /* 뛰어오르다 발끝이 걸리는 만큼 */;
  /** 한 걸음. 발이 높으면 지붕 위를 걷고, 지붕 끝을 벗어나면 그 아래로 떨어진다. 뱃전 밖이면 spilt */
  function stroll(x, z) {
    const f = footUp(), free = (a, b) => crown(a, b) <= f + HOIST || crown(a, b) > f + 1.7; if (f < HIGH && !(tread(x, z, f) > 0)) return walk(x, z);
    if (!free(x, z)) { if (free(x, D.z)) z = D.z; else if (free(D.x, z)) x = D.x; else return [D.x, D.z]; }
    if (!(tread(x, z, f) > 0) && (Math.abs(x) > wide(z) - 0.48 || z > L - 0.6)) spilt = true; return [cl(x, -W, W), cl(z, -L + 1.5, L - 0.3)];
  }
  const inSide = (z) => cl(z, RZ[0] + 0.5, RZ[1] - 0.5);
  /** 난간을 딛고 유리천장 위로 오른다 */
  function climb() { if (!on || helm || lad || toss || crown(D.x, D.z) > 0 && footUp() > HIGH) return false; rim = null; const s = D.x < 0 ? -1 : 1; lad = { t: 0, y: Math.max(0, footUp()), a: [D.x, D.z, Math.max(0, footUp())], b: [s * 2.1, inSide(D.z), lip(s * 2.1, inSide(D.z))], c: [s * 2.08, inSide(D.z), 1.95], d: [s * 1.62, inSide(D.z), crown(1.62, 0)] }; sound.parkour('grab'); return true; }
  function rise(dt) { const was = lad.t; lad.t += dt / 1.15; const u = lad.t, [p, q, k] = u < 0.3 ? [lad.a, lad.b, u / 0.3] : u < 0.68 ? [lad.b, lad.c, (u - 0.3) / 0.38] : [lad.c, lad.d, (u - 0.68) / 0.32], e = soft(k / 1); D.x = p[0] + (q[0] - p[0]) * e; D.z = p[1] + (q[1] - p[1]) * e; lad.y = p[2] + (q[2] - p[2]) * e; if (was < 0.4 && u >= 0.4) sound.parkour('climb'); player.y = deckY() + lad.y; player.vy = 0; if (u >= 1) { [D.x, D.z] = lad.d; player.y = deckY() + lad.d[2]; player.onGround = true; lad = null; } }
  /** 난간에 붙어 바깥으로 가려는가. 그렇다면 내려설 바깥 자리 [x, z] */
  function edge(wx, wz) { const n = Math.hypot(wx, wz); if (!on || helm || n < 0.5) return null; const c = Math.cos(S.dir), s = Math.sin(S.dir), ux = (wx * c - wz * s) / n, uz = (wx * s + wz * c) / n, x = D.x + ux * 0.2, z = D.z + uz * 0.2; if (Math.abs(x) <= Math.max(0.05, wide(cl(z, -L + 1.5, L - 0.6)) - 0.48) && z >= -L + 1.5 && z <= L - 0.6) return null; return at(D.x + ux * 1.3, D.z + uz * 1.3); }
  //  난간: 옆은 배의 곡선을 따라, 뒤는 곧게. 안쪽 끝에서 난간까지 가는 동안 높아진다
  const soft = (k) => { k = cl(k); return k * k * (3 - 2 * k); }, FORE = -L + 1.5, AFT = L - 0.05, railX = (z) => wide(z) - 0.1, lip = (x, z) => (sheer(z) - DECK + 0.87) * soft(Math.max((Math.abs(x) - railX(z) + 0.38) / 0.38, (z - AFT + 0.55) / 0.55) * 1.25);
  let rim = null; const offRim = () => { lad = null; if (!rim) return; rim = null; [D.x, D.z] = walk(D.x, D.z); }, local = (wx, wz) => { const c = Math.cos(S.dir), s = Math.sin(S.dir); return [wx * c - wz * s, wx * s + wz * c]; };
  function mount(wx, wz) { if (!on || helm || rim || lad || toss || footUp() > HIGH || !edge(wx, wz)) return false; const [a, b] = local(wx, wz); if (D.z + b * 0.2 < FORE && Math.abs(a) < 0.5) return false; const side = Math.abs(D.x + a * 0.2) > railX(D.z) - 0.39 && Math.abs(a) >= Math.abs(b) * 0.5 || D.z + b * 0.2 <= L - 0.6; rim = { t: 0, a: [D.x, D.z], b: side ? [Math.sign(a) * railX(D.z), D.z] : [D.x, AFT] }; return true; }
  function rimStep(dt, wx, wz) {
    if (rim.t < 1) { rim.t = Math.min(1, rim.t + dt / 0.42); const k = soft(rim.t); D.x = rim.a[0] + (rim.b[0] - rim.a[0]) * k; D.z = rim.a[1] + (rim.b[1] - rim.a[1]) * k; return; }
    const [a, b] = local(wx, wz), z = cl(D.z + b * 0.6 * dt, FORE, AFT), w = railX(z), x = cl(D.x + a * 0.6 * dt, -w, w); if (w - Math.abs(x) < AFT - z) { D.x = Math.sign(x) * w; D.z = z; } else { D.x = x; D.z = AFT; }
  }
  /** 난간에서 누른 쪽: 1 바깥, -1 안쪽, 0 난간을 따라 */
  function rimSide(wx, wz) { const n = Math.hypot(wx, wz); if (!rim || rim.t < 1 || n < 0.5) return 0; const [a, b] = local(wx, wz), x = railX(D.z) - Math.abs(D.x) < 0.02 ? Math.sign(D.x) : 0, z = AFT - D.z < 0.02 ? 1 : 0, k = (a * x + b * z) / n / Math.hypot(x, z); return k > 0.75 ? 1 : k > 0.7 ? 0.5 /* 모서리 */ : k < -0.75 ? -1 : 0; }
  /** 이 자리가 갑판 위인가 */
  const under = (x, z) => { const [a, b] = inv(x, z); return Math.abs(b) < L - 0.3 && Math.abs(a) < wide(b) - 0.1; };
  const deckY = () => root.position.y + DECK, seat = () => { [player.x, player.z] = at(D.x, D.z); };
  /** 배에서 내려설 땅. 선착장이 먼저다 */
  function landing() {
    let best = null, low = 1e9; for (let z = -L; z <= L; z += 1) for (const s of [-1, 1]) for (let r = 0.5; r <= REACH; r += 0.45) { const [x, y] = at(s * (wide(z) + r), z); if (seaEdge(x, y) < 1) continue; const h = g.groundAt(x, y); if (h < waterY - 0.4) continue; const c = g.collide(x, y, 0.42); if (c.x !== x || c.z !== y) continue; const q = r + Math.hypot(x - player.x, y - player.z) * 0.25 + (h < waterY + 0.05 ? 1.2 : 0) - (onDock(x, y) ? 4 : 0); if (q < low) { low = q; best = { x, z: y }; } } return best;
  }
  const gap = () => { const [x, z] = inv(player.x, player.z); return Math.hypot(Math.max(0, Math.abs(x) - W), Math.max(0, Math.abs(z) - L)); }, close = () => !on && gap() < 3.4;
  const dockNear = () => DOCKS.findIndex((q) => { const u = (player.x - q.x) * q.dx + (player.z - q.z) * q.dz, s = Math.abs(-(player.x - q.x) * q.dz + (player.z - q.z) * q.dx); return u > -5 && u < q.len + 1 && s < 4; }), dockSpot = (k) => { const q = DOCKS[k]; return { x: q.x + q.dx * (q.len - 1.6), z: q.z + q.dz * (q.len - 1.6) }; };
  const nearest = () => DOCKS.reduce((b, q, i) => (Math.hypot(q.x - S.x, q.z - S.z) < Math.hypot(DOCKS[b].x - S.x, DOCKS[b].z - S.z) ? i : b), 0);

  // ───────── 타기·운전대·내리기 ─────────
  const post = (o) => (MULTI ? g.post(o) : true); let wantHelm = false;
  function aboard(lx, lz, back) { const up = back || hopping ? 0 : footUp(), roofs = up > HIGH && up < 4.5 && crown(lx, lz) > 0 && Math.abs(up - crown(lx, lz)) < 1.3; on = true; hopping = spilt = false; rim = lad = null; [D.x, D.z] = roofs ? [lx, lz] : walk(lx, lz); px = D.x; pz = D.z; lvx = lvz = 0; last = null; pal = { x: D.x, z: D.z + 0.9 }; seat(); player.vy = 0; player.onGround = true; player.y = deckY() + (roofs ? crown(lx, lz) : 0); g.boarded(); sound.boat('board'); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } if (wantHelm) { wantHelm = false; take(); } else if (back) toast('🚢 타고 있던 유람선으로 돌아왔어요', 4200); else toast(S.by >= 0 ? `🚢 유람선에 탔어요. ${g.nameOf(S.by)} 님이 운전해요` : g.can() ? '🚢 유람선에 탔어요. E를 누르면 운전할 수 있어요' : '🚢 유람선에 탔어요. 갑판을 자유롭게 걸어 다녀요', 4200); }
  /** 배에 탄 채 새로 고쳤을 때 이어 탈 자리 [갑판 x, z, 운전 중, 함께하기] */
  const mark = () => (on ? [r2(D.x), r2(D.z), helm ? 1 : 0, MULTI ? 1 : 0, gear] : undefined), shore = () => landing() || dockSpot(nearest());
  function resume(q) { if (!Array.isArray(q) || q.length < 4 || q.length > 5 || !q.every(Number.isFinite) || !!q[3] !== MULTI) return; if (GEARS[q[4]]) gear = q[4]; if (MULTI) { ride = q; return; } wantHelm = !!q[2]; aboard(q[0], q[1], true); }
  /** 순간이동: 배에서 조용히 떠난다 / 달리는 배에 바로 탄다 */
  let hopping = false; const quitDeck = () => { if (!on) return; toss = lad = null; spilt = false; halt(); on = helm = false; rud = 0; last = null; ride = null; g.boarded(); }, hop = () => { if (on) return; hopping = true; asked = performance.now(); wantHelm = false; const [x, z] = at(0, 2.6); player.x = x; player.z = z; player.y = deckY(); player.vy = 0; post({ a: 'on', l: [0, 2.6] }); };
  function board(drive) {
    if (on || !close() || !g.may('boat') || (drive && !g.may('ship'))) return false; if (come || Math.abs(S.v) > 3) { toast('배가 멈추면 탈 수 있어요'); return false; } wantHelm = !!drive; const [lx, lz] = walk(...inv(player.x, player.z)); if (!MULTI) { aboard(lx, lz); return true; }
    if (performance.now() - asked < 700) return false; asked = performance.now(); return post({ a: 'on', l: [r2(lx), r2(lz)] });
  }
  function grab() { helm = true; halt(); if (!fits(S.x, S.z, S.dir)) { const q = nudge(S.x, S.z, S.dir, 4); if (q) { S.x = q[0]; S.z = q[1]; } } pen = 0; /* 예전에 겹친 채 서 있던 배를 떼어 놓는다 */ [D.x, D.z] = HELM; seat(); g.turnTo(S.dir); g.boarded(); sound.ship('toot'); toast('☸️ W 앞으로 · S 멈춤과 뒤로 · A·D 방향 · Shift 빠르게 · 1~4 최대 속도 · 바다 위 점선은 추천 뱃길', 6500); }
  function take() { if (!on || helm || !g.may('ship')) return false; if (S.by >= 0) { toast(`${g.nameOf(S.by)} 님이 운전하고 있어요`); return false; } if (!MULTI) { grab(); return true; } return post({ a: 'helm' }); }
  function free() { if (!helm) return false; halt(); helm = false; rud = 0; if (MULTI) { S.v = S.w = 0; base = null; S.by = -1; post({ a: 'free', c: [r2(S.x), r2(S.z), +S.dir.toFixed(3)] }); } save(); g.boarded(); sound.wood('place'); return true; }
  function off(q, k) { if (helm) free(); on = false; last = null; post({ a: 'off', ...(k >= 0 ? { k } : {}) }); land(q); }
  function land(q) { halt(); on = helm = false; last = null; player.x = q.x; player.z = q.z; player.y = g.groundAt(q.x, q.z); player.vy = 0; g.boarded(); sound.boat('board'); const m = g.pal(); if (m) m.move(q); save(); }
  function leave() { if (!on) return false; if (Math.abs(S.v) > 2.2) { toast('배가 멈추면 내릴 수 있어요'); return false; } const q = landing(); if (!q) { toast('물가나 선착장에 배를 대면 내릴 수 있어요'); return false; } off(q); return true; }
  /** 바다 한가운데에 남겨져도 언제든 돌아갈 수 있다 */
  function home() { if (!on) return false; const k = nearest(); off(dockSpot(k), k); toast(`⚓ ${DOCKS[k].name}으로 돌아왔어요`); return true; }
  const SAY = '🚢 멀리서 뱃고동이 들려요. 유람선이 오고 있어요';
  function call(k = dockNear()) { if (k < 0 || on || come || !g.may('ship')) return false; if (MULTI) return post({ a: 'call', k }); const b = berth(k); Object.assign(S, { x: b.x, z: b.z, dir: b.d + COME.WAY[k][0] * PI, v: 0, w: 0 }); save(); /* 오는 도중에 새로 고치면 도착해 있다 */ begin(k); coming(0); sound.ship('horn'); toast(SAY, 4600); return true; }
  /** 부른 배가 오는 길. t: 나타난 뒤 지난 초. 함께하기에서는 자리를 서버가 정하고, 여기서는 안개와 안내만 맡는다 */
  let come = null, mist = null; const MIST = 0.9;
  function begin(k, t = 0) { come = { k, t }; if (t < 4 && !mist) { const map = g.makeTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }); mist = [[0, 2.4, -4.5, 15], [0.6, 3.2, 0, 17], [-0.5, 2.4, 4.5, 15], [0, 1, 8, 12], [0, 1, -8, 12]].map(([x, y, z, s]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); m.scale.set(s, s * 0.62, 1); m.renderOrder = 4; scene.add(m); return { m, x, y, z, s }; }); } }
  function arrive() { const k = come?.k; come = null; for (const q of mist || []) { scene.remove(q.m); q.m.material.map.dispose(); q.m.material.dispose(); } mist = null; return k; }
  const nearDock = (k) => Math.hypot(player.x - DOCKS[k].x, player.z - DOCKS[k].z) < 40;
  function coming(dt) {
    if (!come) return; come.t += dt; if (!MULTI) { const [x, z, d, v, w] = comeAt(come.k, come.t); Object.assign(S, { x, z, dir: d, v, w }); }
    if (mist) { const t = come.t, a = t < MIST ? t / MIST : Math.max(0, 1 - (t - MIST) / 4.5); for (const q of mist) { const [x, z] = at(q.x, q.z), s = q.s * (1 + t * 0.05); q.m.position.set(x, waterY + q.y, z); q.m.scale.set(s, s * 0.62, 1); q.m.material.opacity = a * a * (3 - 2 * a); q.m.material.color.copy(scene.fog.color).lerp(WHITE, 0.35 * (1 - g.night())); } }
    if (!MULTI && come.t >= COME.T) { S.v = S.w = 0; landed(arrive()); }
  }
  const WHITE = new THREE.Color(0xffffff), landed = (k) => { bus.hear(S.x, S.z, () => sound.ship('toot'), 160); if (nearDock(k) && !on) toast(`⚓ 유람선이 ${DOCKS[k].name}에 닿았어요`, 3600); };
  const horn = () => { if (!helm) return; sound.ship('horn'); post({ a: 'horn' }); };

  // ───────── 움직임 ─────────
  const out = { vx: 0, vz: 0, walking: false };
  // ───────── 자동항해 ─────────
  //  4m 칸으로 나눈 바다에서 뭍과 얕은 곳을 넉넉히 피하는 길을 찾는다. 바다 지도는 처음 쓸 때 한 번만 만든다
  const CS = 4, NN = Math.floor(HALF * 2 / CS), cx = (v) => Math.max(0, Math.min(NN - 1, Math.floor((v - MID + HALF) / CS))), mid = (i) => (i + 0.5) * CS + MID - HALF; let sea = null, auto = null;
  let draft = null, row = 0; /** 지도를 몇 줄씩 나눠 그린다(멈칫하지 않게). 다 그렸으면 true */ function survey(n) { if (sea) return true; draft ||= new Float32Array(NN * NN); for (const e = Math.min(NN, row + n); row < e; row += 1) for (let i = 0; i < NN; i += 1) draft[row * NN + i] = wet(mid(i), mid(row), true) ? 99 : 0; return row >= NN; }
  function chart() {
    if (sea) return sea; survey(NN); sea = draft; draft = null;
    const go = (i, j, L) => { let v = sea[j * NN + i]; if (!v) return; for (const [a, b, d] of L) { const x = i + a, y = j + b; v = Math.min(v, x < 0 || y < 0 || x >= NN || y >= NN ? CS / 2 : (sea[y * NN + x] || -CS / 2) + d * CS); } sea[j * NN + i] = v; }, D2 = 1.414;
    for (let j = 0; j < NN; j += 1) for (let i = 0; i < NN; i += 1) go(i, j, [[-1, 0, 1], [0, -1, 1], [-1, -1, D2], [1, -1, D2]]); for (let j = NN - 1; j >= 0; j -= 1) for (let i = NN - 1; i >= 0; i -= 1) go(i, j, [[1, 0, 1], [0, 1, 1], [1, 1, D2], [-1, 1, D2]]); return sea;
  }
  const ROOM = 5.5, room = (x, z) => chart()[cx(z) * NN + cx(x)];
  function open(x, z, far) { let best = -1, low = 1e9; const n = Math.ceil(far / CS), a = cx(x), b = cx(z); for (let j = Math.max(0, b - n); j <= Math.min(NN - 1, b + n); j += 1) for (let i = Math.max(0, a - n); i <= Math.min(NN - 1, a + n); i += 1) { if (chart()[j * NN + i] < ROOM) continue; const d = Math.hypot(mid(i) - x, mid(j) - z); if (d < low && d <= far) { low = d; best = j * NN + i; } } return best; }
  /** 길 찾기. 뭍 가까이는 멀리 돌아가는 셈으로 친다. 없으면 null */
  function seek(x0, z0, x1, z1, far = 60) {
    const s = open(x0, z0, 40), e = open(x1, z1, far); if (s < 0 || e < 0) return null; const f = new Float32Array(NN * NN).fill(1e9), from = new Int32Array(NN * NN).fill(-1), heap = [], ex = e % NN, ey = Math.floor(e / NN), h = (k) => Math.hypot(k % NN - ex, Math.floor(k / NN) - ey) * CS;
    const push = (k, v) => { let i = heap.push([v, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c += 1; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r[1]; };
    const done = new Uint8Array(NN * NN); f[s] = 0; push(s, h(s)); while (heap.length) { const k = pop(); if (done[k]) continue; done[k] = 1; if (k === e) break; const i = k % NN, j = Math.floor(k / NN); for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const x = i + a, y = j + b, q = y * NN + x; if ((!a && !b) || x < 0 || y < 0 || x >= NN || y >= NN || done[q] || sea[q] < ROOM) continue; const v = f[k] + Math.hypot(a, b) * CS * (1 + Math.max(0, 16 - sea[q]) * 0.16); if (v < f[q]) { f[q] = v; from[q] = k; push(q, v + h(q)); } } }
    if (!done[e]) return null; const P = []; for (let k = e; k >= 0; k = from[k]) P.unshift([mid(k % NN), mid(Math.floor(k / NN))]);
    //  곧게 갈 수 있는 곳은 이어 편다
    const see = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 2), need = Math.min(12, room(...a) - 0.5, room(...b) - 0.5); for (let i = 1; i < n; i += 1) if (room(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < Math.max(ROOM, need)) return false; return true; };
    const R = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 40); while (j > i + 1 && !see(P[i], P[j])) j -= 1; R.push(P[j]); i = j; } let len = 0; for (let i = 1; i < R.length; i += 1) len += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return { R, len };
  }
  /** 갈 곳: { k } 선착장 번호 또는 { x, z, name } */
  function plan(to) {
    if (to.k === undefined) { const q = seek(S.x, S.z, to.x, to.z); return q && { pts: q.R.slice(1).length ? q.R.slice(1) : q.R, dock: null }; }
    let best = null; for (const [o, p, r, d] of mouths(to.k)) { const q = seek(S.x, S.z, ...r, 14); if (q && (!best || q.len < best.len)) best = { len: q.len, pts: [...q.R.slice(1), p, o], dock: { x: o[0], z: o[1], d } }; } return best;
  }
  /** 선착장에 드나들 수 있는 쪽마다 [댄 자리, 20m 앞, 28m 앞, 뱃머리 방향] */
  function mouths(k) { const b = berth(k), L = []; for (const d of [b.d, b.d + PI]) { const fx = -Math.sin(d), fz = -Math.cos(d), to = (u) => [b.x - fx * u, b.z - fz * u]; let ok = fits(b.x, b.z, d); for (let u = 3; u <= 26 && ok; u += 1.5) ok = fits(...to(u), d); if (ok) L.push([to(0), to(20), to(28), d]); } return L; }
  function sail(to) { if (!helm) return false; const q = plan(to); if (!q) { toast('🧭 그곳까지 배로 갈 수 있는 길을 찾지 못했어요'); return false; } auto = { ...q, to, name: to.k === undefined ? to.name : DOCKS[to.k].name, i: 0, slow: 0, back: 0, tries: 0, near: 1e9 }; sound.ship('toot'); toast(`🧭 ${auto.name}까지 스스로 가요. 이동 키를 누르면 직접 운전해요`, 5000); return true; }
  function halt(say) { if (!auto) return; auto = null; pace = 0; if (say) toast(say, 3600); }
  // ───────── 부딪침: 바뀐 빠르기는 배와 탄 사람이 식대로 나눠 갖는다 ─────────
  let reel = 0, toss = null, tossedAt = -1e9, bangAt = -1e9; const MIN = -2.8;
  /** 배의 빠르기가 [dx, dz]만큼 갑자기 바뀌었다. 탄 사람 모두가 느낀다 */
  function felt(dx, dz) {
    const v = Math.hypot(dx, dz), n = performance.now(); if (v < 0.5) return; if (v > 1 && n - bangAt > 260) { bangAt = n; if (on) sound.thud('hull', cl(v / 10)); else bus.hear(S.x, S.z, () => sound.thud('hull', cl(v / 10)), 90); foam(0, -L * 0.8, 3 + v * 0.3, cl(0.3 + v / 9)); }
    if (MULTI && helm && v >= 3) post({ a: 'jolt', l: [r2(dx), r2(dz)] }); jar(dx, dz);
  }
  function jar(dx, dz) {
    const v = Math.hypot(dx, dz); if (!on) return; g.crash.shake(v, -dx, -dz); const r = flung(v, helm ? BRACE.helm : g.sitting() ? BRACE.sit : Math.hypot(lvx, lvz) > 1 ? BRACE.walk : BRACE.stand); if (!r) return;
    if (r.k === 'sway' || g.crash.soft || performance.now() - tossedAt < 10000 || (helm && r.k !== 'fly')) { g.crash.reel(); return; }
    tossedAt = performance.now(); toss = { x: -dx / v * r.v, z: -dz / v * r.v, up: r.up, over: r.k === 'fly', t: 0 }; g.crash.tumble(); if (helm) hurl();
  }
  function hurl() { const p = toss; toss = null; if (helm) free(); quitDeck(); g.thrown(p.x, p.up, p.z); }
  /** 부딪칠 수 있는 다른 탈것. 대포배는 서버가 움직이므로 이 배만 밀린다 */
  const met = new Map(); function meet() {
    const me = hull(S.x, S.z, S.dir, LINER); for (const o of g.others()) {
      const m = bump(me, o, 0.35); if (!m) continue; const [a, b] = speedOf(S), u = -((a - o.vx) * m[0] + (b - o.vz) * m[1]); if (u < 0.3) continue; const t = performance.now(); if (u < 1 && t - (met.get(o.id) ?? -1e9) < 600) continue; met.set(o.id, t);
      const [d, e] = crash(u, ELASTIC.hull, MASS.big, o.m), rx = cl(o.x - S.x, -L, L), rz = cl(o.z - S.z, -L, L); shove(S, m[0] * d, m[1] * d, rx, rz, L, MIN, TOP); o.hit?.(-m[0] * e, -m[1] * e); felt(m[0] * d, m[1] * d); if (auto) reel = Math.max(reel, 1.5);
    }
  }
  let pace = 0, gear = 1; const cruise = () => GEARS[gear][2], sprint = () => Math.min(TOP, cruise() * 1.6), setGear = (k) => { if (!helm || !GEARS[k]) return; gear = k; sound.gear(k); const [i, n, v] = GEARS[k]; toast(`${i} 최대 속도: ${n} (초당 ${v}m)`, 2600); };
  /** 한 장면의 키 대신: [앞뒤, 좌우] */
  function pilot(dt) {
    const A = auto, P = A.pts, end = P.length - 1, far = (i) => Math.hypot(P[i][0] - S.x, P[i][1] - S.z), near = Math.min(CRUISE, cruise()); pace = near;
    if (A.back > 0) { A.back -= dt; if (A.back <= 0) { const q = plan(A.to); if (q) Object.assign(A, q, { i: 0, near: 1e9 }); } return [-1, A.turn]; }
    if (A.dock && A.i === end && far(end) < 7) { // 접안: 선착장 옆으로 천천히 붙는다
      const q = A.dock, d = far(end), n = Math.min(1, 0.9 * dt / Math.max(0.01, d)), x = S.x + (q.x - S.x) * n, z = S.z + (q.z - S.z) * n, e = turnTo(S.dir, q.d), nd = S.dir + cl(e, -0.22 * dt, 0.22 * dt); S.v *= Math.exp(-dt * 1.6); S.w = 0; if (Math.abs(S.v) < 1.2) { if (fits(x, z, nd)) { S.x = x; S.z = z; S.dir = nd; A.slow = 0; } else A.slow += dt; if ((d < 0.15 && Math.abs(e) < 0.02) || A.slow > 1.5) { S.v = 0; halt(`⚓ ${A.name}에 도착했어요`); sound.ship('toot'); save(); } } return [0, 0];
    }
    while (A.i < end && far(A.i) < (A.i >= end - 2 && A.dock ? 5 : 11)) { A.i += 1; A.near = 1e9; } const d = far(A.i); A.near = Math.min(A.near, d); if (A.i < end && d > A.near + 6) { A.i += 1; A.near = 1e9; }
    if (A.i === end && !A.dock && d < 9) { halt(`🧭 ${A.name} 가까이에 왔어요`); sound.ship('toot'); return [0, 0]; }
    //  길을 따라 조금 앞의 점을 보고 튼다
    const [x1, z1] = P[A.i], [x0, z0] = A.i ? P[A.i - 1] : [S.x, S.z], len = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / len, uz = (z1 - z0) / len, u = cl(((S.x - x0) * ux + (S.z - z0) * uz) + (A.dock && A.i === end ? 7 : 12), 0, len), tx = A.i ? x0 + ux * u : x1, tz = A.i ? z0 + uz * u : z1, e = turnTo(S.dir, Math.atan2(S.x - tx, S.z - tz)), rest = d + (A.i < end ? 30 : 0), a = Math.abs(e);
    pace = a > 1 ? 2.2 : a > 0.45 ? 3.6 : A.i < end && d > 34 && room(S.x, S.z) > 14 ? Math.max(near, Math.min(sprint(), 8 + Math.max(0, Math.min(d - 40, (room(S.x, S.z) - 16) * 4)) * 0.12)) : near; /* 넓은 바다의 곧은 길에서만 빨라진다 */ if (A.i === end) pace = Math.min(pace, 0.9 + (A.dock ? Math.max(0, d - 6) : d) * 0.2); void rest;
    //  어딘가에 걸리면 조금 물러났다가 길을 다시 찾는다
    A.slow = waits() ? 0 : Math.abs(S.v) < 0.35 ? A.slow + dt : Math.max(0, A.slow - dt); if (A.slow > 3.5) { A.slow = 0; A.tries += 1; if (A.tries > 4) { halt('🧭 길이 막혀서 자동항해를 멈췄어요. 직접 운전해 주세요'); return [0, 0]; } A.back = 3.2; A.turn = cl(e * 1.6, -1, 1); }
    return [1, cl(-e * 1.7, -1, 1)];
  }
  /** 여는 다리 앞에서 기다리는 중인가 */
  const waits = () => { const q = g.gate(); return q.want({ x: S.x, z: S.z, d: S.dir, v: S.v }) && q.gap() < W + 1.2; };
  function drive(dt, t, ahead, side, fast) {
    if (reel > 0 && dt > 0) { reel -= dt; if (reel <= 0 && auto) { const q = plan(auto.to); if (q) Object.assign(auto, q, { i: 0, near: 1e9, slow: 0, back: 0 }); } } if (dt > 0) meet();
    if (auto) { if (Math.abs(ahead) > 0.1 || Math.abs(side) > 0.1) halt('☸️ 직접 운전해요'); else [ahead, side] = reel > 0 ? [0, 0] : pilot(dt); } const soft = !!auto && !(reel > 0); // 스스로 살피는 것은 자동항해뿐이다. 직접 몰 때는 도와주지 않는다
    const want = ahead > 0.1 ? (auto ? pace : fast ? sprint() : cruise()) : ahead < -0.1 ? (S.v > 0.4 ? 0 : -2) : 0, tau = ahead < -0.1 ? 1.1 : ahead > 0.1 ? 2.1 : 3.4; S.v += (want - S.v) * (1 - Math.exp(-dt / tau)); if (!want && Math.abs(S.v) < 0.04) S.v = 0; if (soft) { const top = ease(S.v < 0 ? -1 : 1); if (Math.abs(S.v) > top) S.v = Math.sign(S.v) * top; }
    rud += (cl(side, -1, 1) - rud) * (1 - Math.exp(-dt * 2.6)); S.w = -rud * (0.13 + 0.3 * cl(Math.abs(S.v) / 4)) * (S.v < -0.1 ? -1 : 1); if (S.kw) S.w = cl(S.w + S.kw, -0.58, 0.58);
    //  자동항해: 앞이 막혀 가면 미리 느려지고, 덜 막힌 쪽으로 뱃머리가 천천히 돈다
    if (soft && Math.abs(S.v) > 0.05) {
      LOOK = 13 + Math.max(0, Math.abs(S.v) - 8) * 2; const sign = S.v < 0 ? -1 : 1, [l, m, r] = clear(sign), near = Math.min(l, m, r); if (near < LOOK) {
        const top = Math.min(0.8 + m * 0.62, 2.2 + Math.min(l, r) * 0.62); if (Math.abs(S.v) > top) S.v += (sign * top - S.v) * (1 - Math.exp(-dt * 3.2));
        if (sign > 0) S.w += cl((l - r) / 5, -1, 1) * 0.24 * (1 - near / LOOK) * cl(S.v / 2) * (Math.abs(side) > 0.3 ? 0.35 : 1);
      }
      //  곧 닿을 자리를 내다본다(옆면·뒤 포함). 비스듬할수록 덜 느려진다
      for (const T of [0.15, 0.3, 0.5, 0.75]) { const v = S.v, far = Math.abs(v) * T, nd = S.dir + S.w * T, x = S.x - Math.sin(nd) * v * T, z = S.z - Math.cos(nd) * v * T; if (fits(x, z, nd)) continue; const q = nudge(x, z, nd, far + 0.05 + pen), k = q ? cl(1 - 1.25 * Math.max(0, Math.abs((q[0] - x) * Math.sin(nd) + (q[1] - z) * Math.cos(nd)) - pen) / Math.max(0.05, far)) : 0, top = 0.3 + Math.abs(v) * k + 1.7 * far * (1 - k); if (Math.abs(v) > top) S.v += (sign * top - v) * (1 - Math.exp(-dt * 7)); break; }
    }
    if (!soft) { pen = 0; plough(dt); } calmDown(S, dt);
    const n = soft ? Math.max(1, Math.ceil(Math.abs(S.v) * dt / 0.12)) : 0, h = dt / Math.max(1, n); let went = 0, hit = !soft && struck;
    for (let i = 0; i < n; i += 1) {
      const step = S.v * h, reach = Math.abs(step) + Math.abs(S.w) * h * L + 0.02 + pen; let nd = S.dir + S.w * h, fx = -Math.sin(nd), fz = -Math.cos(nd), [ix, iz] = inside(S.x + fx * step, S.z + fz * step, nd), q = nudge(ix, iz, nd, reach);
      if (!q) { nd = S.dir; fx = -Math.sin(nd); fz = -Math.cos(nd); [ix, iz] = inside(S.x + fx * step, S.z + fz * step, nd); q = nudge(ix, iz, nd, reach); } if (!q) { hit = true; break; }
      pen = Math.hypot(q[0] - ix, q[1] - iz); if (pen > 0) { hit = true; const k = q[2] && pen <= SOFT ? 1 - Math.exp(-h * 5) : pen > SOFT ? 1 - SOFT / pen * Math.exp(-h * 9) : 1 - Math.exp(-h * 9); q = [ix + (q[0] - ix) * k, iz + (q[1] - iz) * k]; pen *= 1 - k; if (pen < 0.004) pen = 0; } // 부드러운 뱃전: 살짝 눌렸다가 천천히 밀려난다
      went += (q[0] - S.x) * fx + (q[1] - S.z) * fz; S.x = q[0]; S.z = q[1]; S.dir = nd;
    }
    if (!soft) went = struck ? 0 : dt; else if (hit && dt > 0) { const real = went / dt; if (Math.abs(S.v) > 1.6 && Math.abs(real) < Math.abs(S.v) * 0.6 && t - bumped > 2.5) { bumped = t; sound.ship('bump'); } S.v += ((real * S.v > 0 ? real : 0) - S.v) * (1 - Math.exp(-dt * 5)); }
    //  밀어도 나아가지 못할 때만 알려 준다
    stuck = hit && want && !waits() && Math.abs(soft ? went : moved) < 0.25 * dt ? stuck + dt : stuck < 0 ? Math.min(0, stuck + dt) : 0; if (stuck > 1.4) { stuck = -8; if (!auto) toast('🫧 여기는 배가 지나갈 수 없어요. 방향을 돌리거나 뒤로 물러나요'); }
    if (t > saveAt) { saveAt = t + 4; save(); }
  }
  /** 직접 모는 배의 한 걸음: 있는 그대로 나아가고, 막히면 막힌 쪽 빠르기만 잃는다. 비스듬하면 옆으로 미끄러진다 */
  let struck = false, moved = 0; function plough(dt) {
    struck = false; moved = 0; if (!(dt > 0)) return; const sp = Math.hypot(...speedOf(S)), n = Math.max(1, Math.ceil((sp + Math.abs(S.w) * L) * dt / 0.12)), h = dt / n; let jx = 0, jz = 0;
    for (let i = 0; i < n; i += 1) {
      const [a, b] = speedOf(S), x0 = S.x, z0 = S.z, nd = S.dir + S.w * h, rx0 = x0 + a * h, rz0 = z0 + b * h, [ix, iz] = inside(rx0, rz0, nd); if (ix !== rx0 || iz !== rz0) { const l = Math.hypot(ix - rx0, iz - rz0), d = rebound(S, (ix - rx0) / l, (iz - rz0) / l, ELASTIC.rope, MASS.big, 0, 0, L, MIN, TOP); if (d) { jx += d[0]; jz += d[1]; } }
      if (fits(ix, iz, nd)) { S.x = ix; S.z = iz; S.dir = nd; } else {
        struck = true; const reach = Math.hypot(a, b) * h + Math.abs(S.w) * h * L + 0.06; let dir = nd, q = nudge(ix, iz, nd, reach); if (!q) { dir = S.dir; q = nudge(ix, iz, dir, reach); } let nx, nz; if (q && Math.hypot(q[0] - ix, q[1] - iz) > 1e-6) { nx = q[0] - ix; nz = q[1] - iz; } else { nx = -a; nz = -b; } const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        let rx = 0, rz = 0, k = 0; for (const [p, r] of RIM) { const [wx, wz] = at(p, r, { x: ix, z: iz, dir: nd }); if (!wet(wx, wz)) { rx += wx - ix; rz += wz - iz; k += 1; } } if (k) { rx /= k; rz /= k; } if (q) { S.x = q[0]; S.z = q[1]; S.dir = dir; } else S.kw = 0;
        const d = rebound(S, nx, nz, ELASTIC.land, MASS.big, rx, rz, L, MIN, TOP); if (d) { jx += d[0]; jz += d[1]; }
      } moved += Math.hypot(S.x - x0, S.z - z0);
    }
    if (Math.hypot(jx, jz) > 0.5) felt(jx, jz);
  }
  /** 받은 자리에서 속도와 도는 빠르기를 이어 그린다 */
  function guess(a, s) { const k = cl(s, 0, AHEAD), d = a.d + a.w * k, m = a.d + a.w * k / 2; return [a.x - Math.sin(m) * a.v * k, a.z - Math.cos(m) * a.v * k, d]; }
  function glide() { const now = bus.frame || performance.now(); if (!base || stamp === now) return; const dt = Math.max(0, (now - (stamp || now)) / 1000); stamp = now; settle(E3, dt); E3.ed *= Math.exp(-dt / EASE); const [x, z, d] = guess(base, (now - base.at) / 1000); S.x = x + E3.ex; S.z = z + E3.ez; S.dir = d + E3.ed; S.v = (now - base.at) / 1000 > AHEAD ? 0 : base.v; S.w = base.w; }
  function put(x, z, d, v, w) { if (base) { const n = performance.now(), s = Math.min(AHEAD, (n - base.at) / 1000), k = since(base.at, n), a = guess(base, s - k), b = guess(base, s); S.x += b[0] - a[0]; S.z += b[1] - a[1]; S.dir += b[2] - a[2]; } const far = !base || Math.hypot(S.x - x, S.z - z) > FAR; E3.ex = far ? 0 : S.x - x; E3.ez = far ? 0 : S.z - z; E3.ed = far ? 0 : turnTo(d, S.dir); base = { x, z, d, v, w, at: performance.now() }; if (far) Object.assign(S, { x, z, dir: d }); }
  /** 배에 타고 있을 때의 한 걸음. ahead·side: 누른 방향, wx·wz: 걷는 빠르기 */
  function step(dt, t, ahead, side, wx, wz) {
    const was = S.dir; if (helm) drive(dt, t, ahead, side, g.fast()); else if (MULTI) glide(); else drive(dt, t, 0, 0, false); g.turnBy(turnTo(was, S.dir));
    if (toss && !on) toss = null; if (toss || helm) offRim(); if (toss) { //  난간 쪽으로 데굴데굴. 빠르기가 크면 난간을 넘는다
      const c = Math.cos(S.dir), s = Math.sin(S.dir), x = D.x, z = D.z, a = toss.x * dt, b = toss.z * dt; toss.t += dt; const out = edge(toss.x, toss.z); [D.x, D.z] = walk(x + a * c - b * s, z + a * s + b * c); const went = Math.hypot(D.x - x, D.z - z); if (toss.over && dt > 0 && (out || went < Math.hypot(a, b) * 0.35)) { seat(); hurl(); return; } if (!toss.over) { const k = Math.exp(-dt * 3.2); toss.x *= k; toss.z *= k; } if (toss.t > (toss.over ? 1.6 : 0.9)) toss = null; wx = wz = 0; }
    spilt = false; if (lad) rise(dt); else if (rim) rimStep(dt, wx, wz); else if (!helm) { const c = Math.cos(S.dir), s = Math.sin(S.dir), x = D.x, z = D.z; [D.x, D.z] = stroll(x + (wx * c - wz * s) * dt, z + (wx * s + wz * c) * dt); } else [D.x, D.z] = HELM;
    if (dt > 0) { const k = 1 - Math.exp(-dt / 0.05); lvx += ((D.x - px) / dt - lvx) * k; lvz += ((D.z - pz) / dt - lvz) * k; px = D.x; pz = D.z; }
    { let dx = D.x - pal.x, dz = D.z - pal.z; const d = Math.hypot(dx, dz); if (d > 0.95) { const q = (d - 0.95) / d * (1 - Math.exp(-dt * 6)); [pal.x, pal.z] = walk(pal.x + dx * q, pal.z + dz * q); } } seat();
  }
  function update(t, dt) {
    if (!on) { if (MULTI) glide(); else if ((S.v || S.kx || S.kz || S.kw) && !come) drive(dt, t, 0, 0, false); } coming(dt);
    const k = calm ? 0.25 : 1, far = Math.hypot(S.x - g.camera.position.x, S.z - g.camera.position.z), sp = Math.abs(S.v); root.visible = far < g.far() + 12 && !(mist && come.t < MIST); root.position.set(S.x, waterY + (Math.sin(t * 0.9) * 0.035 + Math.sin(t * 0.55 + 1) * 0.02) * k, S.z); root.rotation.y = S.dir; tilt.rotation.set((Math.sin(t * 0.7) * 0.006 + cl(S.v / TOP) * 0.012) * k, 0, (Math.sin(t * 0.8 + 2) * 0.009 - S.w * sp * 0.006) * k); wheel.rotation.z += (S.w * 4.4 - wheel.rotation.z) * (1 - Math.exp(-dt * 5)); flag.rotation.y = calm ? 0 : Math.sin(t * 2.1) * 0.22 + S.w;
    for (const m of signs) m.color.copy(g.tint());
    const third = g.camDist() > 1.4; { const u = glass.uniforms, n = g.night(); root.updateMatrixWorld(); tilt.worldToLocal(u.uEye.value.copy(g.camera.position)); u.uSky.value.copy(g.tint()); u.uDay.value = 1 - n; u.uLamp.value = n; const cap = on && third && footUp() < HIGH && u.uEye.value.y > RY ? 0.32 : 1; u.uCap.value += (cap - u.uCap.value) * (1 - Math.exp(-dt * 5)); g.shared.uShed.value.set(S.x, S.z, Math.sin(S.dir), Math.cos(S.dir)); } // 뒤에서 내려다볼 때는 눈이 쌓여도 갑판이 비쳐 보인다 { const [, cz] = inv(g.camera.position.x, g.camera.position.z); fade(cabin, on && third && D.z < 4.2 && cz > 3.6); }
    if (far < 200 && !primed) { primed = true; sound.ready?.('horn', 'toot'); }
    if (sp > 0.5 && far < 46) sound.wake?.(cl(sp / 9) * (on ? 1 : 1 - far / 46));
    if (sp > 0.5 && far < 130) { if (t > wakeAt) { wakeAt = t + 0.55 / Math.max(1, sp * 0.45); foam(0, L + 0.2, 3.4, cl(sp / 6)); for (const s of [-1, 1]) foam(s * 1.7, -L * 0.62, 2.1, cl(sp / 7)); } phase += dt * (2.2 + sp * 0.42); if (phase > 1) { phase %= 1; if (on) sound.ship('chug'); else if (MULTI) bus.hear(S.x, S.z, () => sound.ship('chug'), 45); } }
    if (list.length || rings.count) { const d = g.dummy, lit = 0.05 - 0.03 * g.night(); let n = 0; for (let i = list.length - 1; i >= 0; i -= 1) { const q = list[i]; q.t += dt / 2.6; if (q.t >= 1) { list.splice(i, 1); continue; } const s = q.s * (0.4 + 1.1 * Math.sqrt(q.t)); d.position.set(q.x, waterY + 0.035, q.z); d.rotation.set(0, 0, 0); d.scale.set(s, 1, s); d.updateMatrix(); rings.setMatrixAt(n, d.matrix); rings.setColorAt(n, tone.setScalar(lit * q.k * (1 - q.t) ** 1.4)); n += 1; } rings.count = n; rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true; }
  }

  // ───────── 함께하기 ─────────
  const crew = {
    /** 서버가 알려 준 유람선 소식: 자리, 운전하는 사람, 탄 사람들 */
    got(m, id) {
      me = id; if (m.no) { asked = 0; wantHelm = false; if (hopping) { hopping = false; land(shore()); } if (ride || m.no === 'gone') { ride = null; return; } toast({ role: '지금은 유람선을 쓸 권한이 없어요. 관리자에게 부탁해 보세요', far: '배에 조금 더 가까이 가 주세요', busy: '다른 사람이 운전하고 있어요', full: '사람이 타고 있어서 부를 수 없어요', come: '유람선이 오고 있어요. 선착장에 닿으면 탈 수 있어요', slow: '조금 천천히 해 주세요' }[m.no] || '지금은 할 수 없어요', 3800); return; }
      if (m.jolt) { if (!helm) { if (on) { jar(m.jolt[0], m.jolt[1]); sound.thud('hull', cl(Math.hypot(...m.jolt) / 10)); } else bus.hear(S.x, S.z, () => sound.thud('hull', cl(Math.hypot(...m.jolt) / 10)), 90); } return; }
      if (m.horn) { if (m.id !== me) { if (on) sound.ship('horn'); else bus.hear(S.x, S.z, () => sound.ship('horn'), 260); } return; }
      const was = S.by, mine = m.by === me; S.by = m.by; if (!(helm && mine)) put(m.x, m.z, m.d, m.v, m.w); else if (m.fix) { halt(); rud = 0; Object.assign(S, { x: m.x, z: m.z, dir: m.d, v: 0, w: 0 }); last = null; toast('연결이 흔들려서 배의 자리를 다시 맞췄어요'); }
      { const k = Number.isInteger(m.go) && DOCKS[m.go] ? m.go : -1, was = come?.k ?? -1; if (k !== was) { if (come) { const q = arrive(); if (k < 0) landed(q); } if (k >= 0) { begin(k, (+m.e || 0) / 1000); if (nearDock(k) && come.t < 3) toast(SAY, 4600); } } }
      if (m.on.includes(me)) { if (!on) { if (!asked || g.busy()) { post({ a: 'off' }); return; } asked = 0; glide(); if (ride) { const q = ride; ride = null; wantHelm = !!q[2] && m.by < 0; aboard(q[0], q[1], true); } else aboard(...inv(player.x, player.z)); } } else if (on) { land(shore()); toast('유람선에서 내렸어요'); return; } else if (ride && !asked) { asked = performance.now(); post({ a: 'back', l: [ride[0], ride[1]] }); }
      if (mine && on && !helm) grab(); else if (!mine && helm) { halt(); helm = false; rud = 0; g.boarded(); toast('운전대를 놓았어요'); } else if (on && m.by >= 0 && was !== m.by && !mine) toast(`☸️ ${g.nameOf(m.by)} 님이 유람선을 몰아요`, 3600);
    },
    moved([x, z, d, v, w]) { if (!helm) put(x, z, d, v, w); },
    lost() { arrive(); halt(); const w = on; if (w) ride = mark(); on = helm = false; asked = 0; last = null; S.by = -1; base = null; S.v = S.w = 0; if (w) { land(shore()); toast('연결이 끊겨서 가까운 땅으로 왔어요'); } },
    /** 보낼 것이 있으면 돌려준다: 갑판에서의 내 자리, 운전 중이면 배의 자리도 */
    report(now, f, h, quiet) {
      const still = Math.hypot(lvx, lvz) < 0.12, lh = turnTo(S.dir, h), a = last, s = a ? (now - a.at) / 1000 : 0; const up = footUp() > HIGH ? r2(Math.min(5, footUp())) : 0; let go = !a || f !== a.f || a.helm !== helm || (now - a.at >= 120 && Math.abs(up - a.up) > 0.3);
      if (!go && now - a.at >= 200) { const k = Math.min(AHEAD, s); go = Math.hypot(a.x + a.vx * k - D.x, a.z + a.vz * k - D.z) > 0.2 || (still && (a.vx || a.vz)) || (!still && s > 1.2) || (still && !helm && Math.abs(turnTo(a.lh, lh)) > 0.3); if (!go && helm) { const [x, z, d] = guess(a.c, s), run = Math.abs(S.v) > 0.05 || Math.abs(S.w) > 0.01; go = Math.hypot(x - S.x, z - S.z) > 0.3 || Math.abs(turnTo(d, S.dir)) > 0.04 || (run && s > 1.2) || (!run && (a.c.v || a.c.w)); } }
      if (!go && !quiet) return null; const v = still || quiet ? [0, 0] : [r2(lvx), r2(lvz)], run = !quiet && (Math.abs(S.v) > 0.05 || Math.abs(S.w) > 0.01), c = { x: S.x, z: S.z, d: S.dir, v: run ? S.v : 0, w: run ? S.w : 0 }; last = { at: now, f, helm, x: D.x, z: D.z, vx: v[0], vz: v[1], lh, c, up };
      return { h: r2(helm ? turnTo(0, S.dir + PI) : h), s: [r2(D.x), r2(D.z), ...v, ...(up ? [up] : [])], ...(helm ? { c: [r2(c.x), r2(c.z), +turnTo(0, c.d).toFixed(3), r2(c.v), +c.w.toFixed(3)] } : {}) };
    },
    /** 갑판에 있는 다른 사람의 자리 */
    spot(q) { glideOnce(); const [x, z] = at(q.x, q.z), h = q.y > HIGH ? crown(q.x, q.z) : -1; return [x, deckY() + (q.y > HIGH ? (h > 0 && Math.abs(h - q.y) < 0.5 ? h : q.y) : lip(q.x, q.z)), z]; },
    palOf(q) { glideOnce(); const [lx, lz] = walk(q.x + 0.85, q.z + 0.35), [x, z] = at(lx, lz); return [x, deckY() - 0.02, z]; },
  };
  const glideOnce = () => { if (MULTI && !helm) glide(); };

  // ───────── 선택지 ─────────
  const HORN = ['📯', '뱃고동 울리기', horn];
  const sailOpts = () => { if (auto) return [['🛑', '자동항해 멈추기', () => halt('🧭 자동항해를 멈췄어요')]]; const f = g.flag(), o = DOCKS.map((q, k) => [q, k]).filter(([, k]) => { const b = berth(k); return Math.hypot(b.x - S.x, b.z - S.z) > 12; }).map(([q, k]) => ['🧭', `자동항해: ${q.name}`, () => sail({ k })]); if (f) o.unshift(['🚩', '자동항해: 내 목적지', () => sail({ x: f.x, z: f.z, name: '목적지' })]); return o; };
  const GEAR = ['💨', '최대 속도 바꾸기', () => setTimeout(() => g.openMenu({ title: '최대 속도', note: `지금은 ${GEARS[gear][1]}`, sel: gear, opts: GEARS.map(([i, n, v], k) => [i, `${n} (초당 ${v}m)`, () => setGear(k)]), ok: () => helm }))];
  const deckOpts = () => (helm ? [...sailOpts(), GEAR, ['✋', '운전대 놓기', () => { free(); toast('운전대를 놓았어요. 갑판을 걸을 수 있어요'); }], HORN] : [...(S.by < 0 && g.can() && footUp() < HIGH ? [['☸️', '운전하기', take]] : []), ...(footUp() < HIGH ? [['🧗', '지붕 위로 올라가기', climb]] : []), ...g.leapOpts()]), exits = () => (landing() ? [['🐾', '내리기', leave]] : helm ? [] : [['⚓', `${DOCKS[nearest()].name}으로 돌아가기`, home]]);
  const menu = () => ({ title: '🚢 유람선', note: S.by >= 0 ? `${g.nameOf(S.by)} 님이 운전하는 중` : '', opts: [...(S.by < 0 && g.can() ? [['☸️', '타서 운전하기', () => board(true)]] : []), ['🚢', '유람선에 타기', () => board()]] });
  update(0, 0);
  const rails = [-1, 1].map((s) => ZS.filter((_, i) => i % 2 === 0).map((z) => [s * (wide(z) - 0.02), sheer(z) + RAIL + 0.02, z]));
  return { film() { if (MULTI) return; wantHelm = true; aboard(...HELM, true); }, waits, seek, room, sea: { docks: DOCKS.length, survey, mouths, seek, room }, rails, edge, mount, offRim, rimSide, get rim() { return on && !!(rim || lad); }, get steady() { return on && !!rim && rim.t >= 1; }, climb, get high() { return on && footUp() > HIGH; }, get spilt() { return on && spilt; }, /** 이 자리에 내려앉을 윗면(세상 높이) */ topAt(x, z, y) { const [a, b] = inv(x, z), h = crown(a, b); return h > 0 && y >= deckY() + h - STEP ? deckY() + h : deckY(); }, under, deckY, get moving() { return speedOf(S); }, hit: (dx, dz, x = S.x, z = S.z) => { shove(S, dx, dz, cl(x - S.x, -L, L), cl(z - S.z, -L, L), L, MIN, TOP); felt(dx, dz); if (auto) reel = Math.max(reel, 1.5); }, get mine() { return helm || (!MULTI && !come); }, meet, get reel() { return reel; }, dropIn() { const q = inv(player.x, player.z), f = footUp(), [lx, lz] = f > HIGH && Math.abs(f - crown(...q)) < 1 ? q : walk(...q); wantHelm = false; if (!MULTI) { aboard(lx, lz); return; } asked = performance.now(); post({ a: 'on', l: [r2(lx), r2(lz)] }); }, setGear, get gear() { return gear; }, sail, get auto() { return auto; }, get route() { return auto ? auto.pts.slice(auto.i) : null; }, S, D, crew, quitDeck, hop, root, ground, fits, glass, roofed, landing, close, board, take, free, leave, home, call, horn, step, update, menu, deckOpts, exits, dockNear, dockSpot, save, inv, at, get on() { return on; }, get helm() { return helm; }, get deck() { if (!on) return deckY(); if (lad) return deckY() + lad.y; const h = rim ? -1 : tread(D.x, D.z, footUp()); return deckY() + (h > 0 ? h : lip(D.x, D.z)); }, get dry() { return shore(); }, mark, resume, get speed() { return S.v; }, get coming() { return come; }, get away() { const k = dockNear(); return k >= 0 && !come && gap() > 12 ? k : -1; }, palSeat() { const [x, z] = at(pal.x, pal.z); return { x, z, y: deckY() - 0.02 }; } };
}
