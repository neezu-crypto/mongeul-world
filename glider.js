// 패러글라이딩의 규칙: 날기·따뜻한 바람·물에 빠졌을 때 오는 구조대. 그림도 네트워크도 모르는 순수 계산이라 화면과 서버가 함께 쓴다
import { DOCKS, GLIDE, VOLC } from './shared.js?v=206';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, turnTo = (a, b) => ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
/** 따뜻한 바람: 분화구와 온천 위. r 반지름, up 가운데가 밀어 올리는 빠르기, top 이 높이에서 힘이 다한다 */
export const WARM = [{ x: VOLC.x, z: VOLC.z, r: 42, up: 5, top: 92, y: VOLC.lavaY }, { x: VOLC.spa.x, z: VOLC.spa.z, r: 16, up: 4, top: 62, y: VOLC.spa.y }];
export const warmAt = (x, z, y) => { let v = 0; for (const q of WARM) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) v = Math.max(v, q.up * (1 - (d / q.r) ** 4) * (1 - ss(q.top - 26, q.top, y))); } return v; };
/** 가만히 날 때의 오르내림. 남의 화면이 높이를 짐작하는 데 쓴다 */
export const drift = (x, z, y) => warmAt(x, z, y) - 0.9;
export const wing = (o = {}) => ({ x: 0, y: 0, z: 0, dir: 0, v: 4, vy: 0, w: 0, rest: 0, gust: 0, lane: 0, ...o });
const H = 1 / 120, GUST = 3.4; /** 마지막 고리를 지날 때 낮으면 과녁까지 닿게 잠깐 바람이 받쳐 준다(초) */
const sinkOf = (v) => 0.84 + Math.max(0, v - GLIDE.V) * 0.36 + Math.max(0, GLIDE.V - v) * 0.12;
export const puff = (q, i) => { if (i < GLIDE.hoops.length - 1) return 0; const L = GLIDE.land, [x, , z] = GLIDE.hoops[i], ref = L.y + 1.5 + Math.hypot(x - L.x, z - L.z) * sinkOf(q.v) / q.v; return cl((ref - q.y - 0.3) * 0.4) * 1.5; };
/** 한 걸음 난다. turn 1 왼쪽 · -1 오른쪽, pace 1 빠르게 · -1 천천히. 고른 간격으로 나눠 셈해 주사율이 달라도 같은 길로 난다 */
export function fly(q, turn, pace, dt) {
  q.rest = Math.min(0.25, q.rest + dt); while (q.rest >= H) { q.rest -= H; q.w += (turn * GLIDE.TURN - q.w) * (H * 2.6); q.dir += q.w * H; const want = pace > 0 ? GLIDE.FAST : pace < 0 ? GLIDE.SLOW : GLIDE.V; q.v += (want - q.v) * (H * 1.5);
    const sink = sinkOf(q.v) + Math.abs(q.w) * 0.35; const gust = q.gust > 0 ? GUST : 0; q.gust -= H; q.vy += (warmAt(q.x, q.z, q.y) + gust + (q.lane || 0) - sink - q.vy) * (H * 2.4); q.x -= Math.sin(q.dir) * q.v * H; q.z -= Math.cos(q.dir) * q.v * H; q.y += q.vy * H; } return q;
}
/** 바람 고리는 정해진 높이에 가만히 있다. 고리 쪽을 보고 날면 바람길이 그 높이로 살며시 이끌어, 빨리 날든 천천히 날든 지날 수 있다.
    너무 높거나 낮게(REACH 밖) 있거나 다른 쪽을 보면 돕지 않아 마음대로 날 수 있다 */
export const RING = 5, EYE = 1.2, REACH = 16;
export function laneOf(q, from) {
  let best = null, near = 75; for (let i = from; i < GLIDE.hoops.length; i += 1) { const [x, y, z] = GLIDE.hoops[i], d = Math.hypot(q.x - x, q.z - z); if (d < near && d > 1 && Math.abs(turnTo(q.dir, Math.atan2(q.x - x, q.z - z))) < 1.1) { near = d; best = y - EYE - q.y; } }
  if (best === null || Math.abs(best) > REACH) return 0; const still = warmAt(q.x, q.z, q.y) - sinkOf(q.v) - Math.abs(q.w) * 0.35; return cl(best / Math.max(0.8, (near - 4) / Math.max(4, q.v)) - still, -3, 3);
}
/** 서버: 이만큼 지났을 때 있을 수 있는 가장 높은 곳이 얼마나 바뀌는가 */
export const climb = (x, z) => Math.max(-0.5, ...WARM.map((q) => (Math.hypot(x - q.x, z - q.z) < q.r + 8 ? q.up : -1)), GLIDE.hoops.some(([a, , b]) => Math.hypot(x - a, z - b) < 78) ? 1 : -1 /* 고리로 이끄는 바람길 */);

// ───────── 구조대 ─────────
/** 선착장 옆에 구조 보트를 매어 둔 자리. side는 어느 쪽인가 */
export const moor = (k) => { const d = DOCKS[k], u = d.len * 0.74, s = GLIDE.SIDE[k] * 3; return { x: d.x + d.dx * u - d.dz * s, z: d.z + d.dz * u + d.dx * s, d: Math.atan2(-d.dx, -d.dz) }; };
/** 구조가 끝나고 서는 곳 */
export const dropAt = (p, k) => (k < 0 ? p.at(-1) : [DOCKS[k].x + DOCKS[k].dx * 2, DOCKS[k].z + DOCKS[k].dz * 2]);
const COME = 130, BOARD = 2.2, lenOf = (p) => { let s = 0; for (let i = 1; i < p.length; i += 1) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
function along(p, s) { for (let i = 1; i < p.length; i += 1) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], d = Math.hypot(dx, dz); if (s <= d || i === p.length - 1) { const k = d ? cl(s / d) : 0; return [p[i - 1][0] + dx * k, p[i - 1][1] + dz * k]; } s -= d; } return p[0]; }
//  천천히 떠나 고르게 달리고 천천히 멎는다
const ease = (u) => { u = cl(u); const a = 0.2, m = 1 / (1 - a); return u < a ? m * u * u / (2 * a) : u > 1 - a ? 1 - m * (1 - u) ** 2 / (2 * a) : m * (u - a / 2); };
/** 구조에 걸리는 시간(초): 오기 · 태우기 · 데려다주기. p는 빠진 자리에서 내릴 곳까지의 길, k는 선착장 번호(-1이면 물가에서 튜브를 던진다) */
export function rescueTime(p, k) { const L = lenOf(p); if (k < 0) return { L, a: 3.4, b: 1.4, c: 1 + L / 3 }; const come = Math.min(L, COME); return { L, come, a: 1.4 + come / 15, b: BOARD, c: 1.6 + L / cl(L / 13, 9, 26) }; }
export const rescueLen = (p, k) => { const q = rescueTime(p, k); return q.a + q.b + q.c; };
/** 구조가 시작되고 t초 뒤. b 보트 [x, z, 방향], v 보트 빠르기, me 빠진 사람 [x, z], on 보트에 탔는가 */
export function rescueAt(p, k, t) {
  const q = rescueTime(p, k), L = q.L, step = t < q.a ? 'come' : t < q.a + q.b ? 'board' : t < q.a + q.b + q.c ? 'back' : 'done', u = step === 'come' ? t / q.a : step === 'board' ? (t - q.a) / q.b : cl((t - q.a - q.b) / q.c);
  if (k < 0) { const e = step === 'back' || step === 'done' ? ease(u) * L : 0; return { step, u, tube: true, me: along(p, e), on: false, b: null, v: 0, s: e }; }
  const near = Math.min(1.9, L * 0.4), head = (s, way) => { const a = along(p, Math.max(0, s - 2.5)), b = along(p, Math.min(L, s + 2.5)); return Math.atan2(-(b[0] - a[0]) * way, -(b[1] - a[1]) * way); }; let s, d, v = 0;
  if (step === 'come') { const f = (w) => q.come + (near - q.come) * ease(w); s = f(u); v = Math.abs(f(u + 0.002) - s) / (0.002 * q.a); d = head(s, -1); } else if (step === 'board') { s = near; const a = head(near, -1); d = a + turnTo(a, head(near, 1)) * ss(0.35, 1, u); } else { const f = (w) => near + (L - near) * ease(w); s = f(u); v = Math.abs(f(u + 0.002) - s) / (0.002 * q.c); d = head(s, 1); }
  const b = [...along(p, s), d], on = step === 'back' || step === 'done' || (step === 'board' && u > 0.35), me = on ? [b[0], b[1]] : p[0]; return { step, u, b, v, me, on, s };
}
