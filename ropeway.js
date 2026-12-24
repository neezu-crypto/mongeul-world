// 케이블카: 줄의 모양과 곤돌라의 때. 모두 같은 시계로 돌아서, '시작한 뒤 지난 시간'만 알면 누구나 같은 자리를 계산한다. 화면과 서버가 같이 쓴다.
import { ROPE } from './shared.js?v=191';
const { LANE, HANG, ZONE, stops, posts } = ROPE, FAST = 5.5, SLOW = 0.85, PULL = 0.7, STEP = 0.5;
/** 줄이 지나는 점 [x, z, 높이, 처짐 없음]. 역 안은 반듯하고, 기둥 사이는 살짝 처진다 */
function lane(side) {
  const mid = []; stops.forEach((s, i) => { const last = i === stops.length - 1; mid.push([s.x - s.dx * (i ? ZONE : ROPE.TURN), s.z - s.dz * (i ? ZONE : ROPE.TURN), s.y + HANG, 0], [s.x + s.dx * (last ? ROPE.TURN : ZONE), s.z + s.dz * (last ? ROPE.TURN : ZONE), s.y + HANG, 1]); if (!last) for (const p of posts.filter((q) => q.leg === i)) mid.push([p.x, p.z, p.y, 1]); });
  return mid.map(([x, z, y, sag], i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], n = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }, A = i ? n(a, mid[i]) : n(mid[0], b), B = i < mid.length - 1 ? n(mid[i], b) : A, k = 1 + A[0] * B[0] + A[1] * B[1]; return [x + (A[0] + B[0]) / k * LANE * side, z + (A[1] + B[1]) / k * LANE * side, y, sag]; });
}
/** 한 바퀴: 나가는 줄 → 끝 바퀴 → 돌아오는 줄 → 첫 바퀴 */
const loop = (() => {
  const out = lane(1), back = lane(-1).reverse(), raw = [], add = (x, z, y) => raw.push([x, z, y]);
  const run = (L, rev) => { for (let i = 0; i < L.length - 1; i += 1) { const a = L[i], b = L[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / STEP)), sag = (rev ? b[3] : a[3]) && d > 14 ? 0.00075 * d * d : 0; for (let k = 0; k < n; k += 1) { const t = k / n; add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - 4 * sag * t * (1 - t)); } } add(L.at(-1)[0], L.at(-1)[1], L.at(-1)[2]); };
  const turn = (s, e) => { const cx = s.x + s.dx * ROPE.TURN * e, cz = s.z + s.dz * ROPE.TURN * e, n = Math.round(Math.PI * LANE / STEP); for (let k = 1; k < n; k += 1) { const a = Math.PI * k / n, u = Math.sin(a) * e, v = Math.cos(a) * e; add(cx + (s.dx * u - s.dz * v) * LANE, cz + (s.dz * u + s.dx * v) * LANE, s.y + HANG); } };
  run(out); turn(stops.at(-1), 1); run(back, true); turn(stops[0], -1); return raw;
})();
const N = loop.length, near = (x, z) => { for (let i = 0; i < stops.length; i += 1) { const s = stops[i], u = (x - s.x) * s.dx + (z - s.z) * s.dz, v = -(x - s.x) * s.dz + (z - s.z) * s.dx, end = i === 0 ? u < 0 : i === stops.length - 1 && u > 0; if (Math.abs(v) < LANE + 0.4 && (end || Math.abs(u) < ROPE.OPEN)) if (Math.hypot(u, v) < 12) return i; } return -1; };
const PX = new Float64Array(N + 1), PZ = new Float64Array(N + 1), PY = new Float64Array(N + 1), TT = new Float64Array(N + 1), YAW = new Float64Array(N + 1), AT = new Int8Array(N + 1);
{ const w = (i) => (i % N + N) % N, gap = loop.map((p, i) => Math.hypot(loop[w(i + 1)][0] - p[0], loop[w(i + 1)][1] - p[1], loop[w(i + 1)][2] - p[2])), v = loop.map(([x, z]) => (near(x, z) >= 0 ? SLOW : FAST));
  for (let r = 0; r < 2; r += 1) { for (let i = 0; i < N; i += 1) v[w(i + 1)] = Math.min(v[w(i + 1)], Math.sqrt(v[i] ** 2 + 2 * PULL * gap[i])); for (let i = N - 1; i >= 0; i -= 1) v[i] = Math.min(v[i], Math.sqrt(v[w(i + 1)] ** 2 + 2 * PULL * gap[i])); }
  let t = 0; for (let i = 0; i <= N; i += 1) { const k = w(i); PX[i] = loop[k][0]; PZ[i] = loop[k][1]; let s = 0; for (let j = -4; j <= 4; j += 1) s += loop[w(k + j)][2]; PY[i] = s / 9; AT[i] = near(loop[k][0], loop[k][1]); TT[i] = t; const a = loop[w(k - 2)], b = loop[w(k + 2)]; let y = Math.atan2(b[0] - a[0], b[1] - a[1]); if (i) y = YAW[i - 1] + Math.atan2(Math.sin(y - YAW[i - 1]), Math.cos(y - YAW[i - 1])); YAW[i] = y; if (i < N) t += gap[k] * 2 / (v[k] + v[w(k + 1)]); } }
export const LAP = TT[N], CABS = ROPE.CABS, points = loop;
/** 곤돌라 i의 지금: x·z 자리, y 바닥 높이, d 보는 쪽, st 역 번호(-1이면 가는 중), v 빠르기, s 줄에서의 번호. phase: 시작한 뒤 지난 초 */
export function cabAt(i, phase, o = {}) {
  let t = (phase + i * LAP / CABS) % LAP; if (t < 0) t += LAP; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (TT[m] <= t) a = m; else b = m; }
  const k = (t - TT[a]) / (TT[a + 1] - TT[a]), f = (P) => P[a] + (P[a + 1] - P[a]) * k; o.x = f(PX); o.z = f(PZ); o.y = f(PY) - HANG; o.d = f(YAW); o.st = AT[a]; o.v = Math.hypot(PX[a + 1] - PX[a], PZ[a + 1] - PZ[a], PY[a + 1] - PY[a]) / (TT[a + 1] - TT[a]); o.s = a + k; return o;
}
//  함께하기: 탄 사람이 있을 때만 돈다. 네 역 모두에 곤돌라가 서 있는 때(PARK, 곤돌라 간격마다 되풀이)에만 멈춰서, 어느 역에서나 바로 탈 수 있다
const GAP = LAP / CABS, EASE = 2.5;
export const PARK = (() => { let best = 0, low = Infinity; for (let t = 0; t < GAP; t += 0.05) { const d = stops.map(() => Infinity); for (let i = 0; i < CABS; i += 1) { const c = cabAt(i, t); if (c.st >= 0) d[c.st] = Math.min(d[c.st], Math.hypot(c.x - stops[c.st].x, c.z - stops[c.st].z)); } const w = Math.max(...d); if (w < low) { low = w; best = t; } } return best; })();
/** 줄의 움직임 q = { s 시작한 때의 자리(초), r 그때의 빠르기(0~1), d 더 갈 거리(초, null이면 계속) }에서 t초 뒤 → [자리, 빠르기]. 출발과 멈춤은 서서히 */
export function ropeAt(q, t) {
  t = Math.max(0, t); if (q.d === 0) return [q.s, 0]; const t1 = (1 - q.r) * EASE, up = (1 - q.r * q.r) * EASE / 2; if (t < t1) return [q.s + q.r * t + t * t / (2 * EASE), q.r + t / EASE]; if (q.d === null) return [q.s + up + t - t1, 1];
  const t2 = t1 + q.d - up - EASE / 2, k = t - t2; if (k <= 0) return [q.s + up + t - t1, 1]; return k >= EASE ? [q.s + q.d, 0] : [q.s + q.d - (EASE - k) ** 2 / (2 * EASE), 1 - k / EASE];
}
/** 지금 자리 s, 빠르기 r에서 멈추기로 하면 더 갈 거리: 부드럽게 설 수 있는 가장 가까운 PARK까지 */
export function toPark(s, r) { const need = (2 - r * r) * EASE / 2; let d = ((PARK - s) % GAP + GAP) % GAP; while (d < need) d += GAP; return d; }
/** 다음에 설 역과 남은 초. 지금 역 안이면 그다음 역 */
export function nextStop(i, phase) { const o = {}, was = cabAt(i, phase, o).st; let left = was >= 0; for (let t = 0; t < LAP; t += 1) { const s = cabAt(i, phase + t, o).st; if (left && s === was) continue; left = false; if (s >= 0) return [s, t]; } return [0, 0]; }
/** 곤돌라 안의 자리 (a: 왼쪽, b: 앞쪽) → 월드 */
export const inCab = (c, a, b) => { const s = Math.sin(c.d), k = Math.cos(c.d); return [c.x + a * k + b * s, c.z - a * s + b * k]; };
/** 역의 자리 (u: 노선 쪽, v: 오른쪽) */
export const local = (s, x, z) => [(x - s.x) * s.dx + (z - s.z) * s.dz, -(x - s.x) * s.dz + (z - s.z) * s.dx];
export const place = (s, u, v) => [s.x + s.dx * u - s.dz * v, s.z + s.dz * u + s.dx * v];
/** 내려설 자리: 곤돌라 곁의 승강장 */
export function stepOff(c, k = c.st) { const s = stops[k], [u, v] = local(s, c.x, c.z), lo = k === 0 ? -ROPE.TURN + 1.6 : -ROPE.PLAT + 0.6, hi = k === stops.length - 1 ? ROPE.TURN - 1.6 : ROPE.PLAT - 0.6; return place(s, Math.min(hi, Math.max(lo, u)), Math.sign(v || 1) * (ROPE.HALF - 0.55)); }
/** 가장 가까운 역의 승강장 */
export function nearStop(x, z) { let k = 0; stops.forEach((s, i) => { if (Math.hypot(s.x - x, s.z - z) < Math.hypot(stops[k].x - x, stops[k].z - z)) k = i; }); return k; }
