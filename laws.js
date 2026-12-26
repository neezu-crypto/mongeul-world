// 세상의 공식: 떨어짐 · 턱 · 바람 · 튕김 · 물보라. 장소 이름은 넣지 않는다. 화면을 모르는 순수 셈이라 화면과 서버가 함께 쓴다
import { warmAt } from './glider.js?v=218';
export const G = 13, H = 1 / 120, RAIL = 0.92 /* 난간 */, STEP = 0.35 /* 그냥 디디고 오르는 높이 */;
export const SOFT = 0.4 /* 이보다 튕기면 우산이 필요 없다 */, SINK = 1.8 /* 우산이 가라앉는 빠르기 */, DRIFT = 4.5 /* 우산으로 옆으로 가는 빠르기 */, FOLD = 8 /* 접고 내려가는 빠르기 */, DIVE = 14 /* 깊은 물로 뛰어드는 빠르기 */, NEAR = 3.6 /* 땅에서 이만큼 남으면 저절로 펴진다 */;
const SAFE = 8.8 /* 3m에서 떨어진 빠르기 */, LAG = 0.45, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 이대로 떨어지면 닿을 빠르기. h: 발밑까지 남은 높이 */
export const hitOf = (vy, h) => Math.sqrt(vy * vy + 2 * G * Math.max(0, h));
/** 우산이 저절로 펴지는가. e: 발밑의 탄성 */
export const opens = (vy, h, e = 0) => vy < 0 && e < SOFT && hitOf(vy, h) > SAFE;
/** 발이 턱보다 높으면 넘어간다 */
export const clears = (foot, rail = RAIL) => foot > rail;
/** 튀어 오르는 빠르기. v: 닿은 빠르기, e: 탄성, push: 구르기 */
export const bounce = (v, e, push = 0) => Math.min(DIVE, e * v + push);
/** 산들바람 [x, z] 초속 m. t(초)만으로 정해져 모두에게 같다. hill 0~1: 바람 언덕 */
export function breeze(t, hill = 0) { const a = 0.6 + Math.sin(t * 0.011) * 1.3 + Math.sin(t * 0.0047 + 1) * 1.9, s = Math.max(0, 0.75 + 0.5 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.53 + 2)) * (1 + hill * 0.67); return [Math.sin(a) * s, Math.cos(a) * s]; }
export const drop = (o = {}) => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, open: 0, rest: 0, ...o });
/** 한 걸음 떨어진다. ix·iz: 누른 쪽(-1~1), up: 우산을 폈는가, deep: 발밑이 깊은 물인가, wind: 바람. 고른 간격으로 나눠 셈해 주사율이 달라도 같다 */
export function fall(q, ix, iz, up, deep, wind, dt) {
  q.rest = Math.min(0.25, q.rest + dt); const lim = deep ? DIVE : FOLD;
  while (q.rest >= H) {
    q.rest -= H; q.open = cl(q.open + (up ? H / 0.22 : -H / 0.16)); const k = q.open * q.open;
    const warm = k > 0 ? warmAt(q.x, q.z, q.y) : 0, want = warm - SINK, tau = 0.16; q.vy += (-G * (1 - k) + k * (want - q.vy) / tau) * H; if (k < 0.5 && q.shut) q.vy = Math.max(q.vy, -lim);
    if (k > 0) { q.vx += (ix * DRIFT + wind[0] - q.vx) * k * H / LAG; q.vz += (iz * DRIFT + wind[1] - q.vz) * k * H / LAG; }
    if (k < 1 && (ix || iz)) { q.vx += (ix * 3.8 - q.vx) * (1 - k) * H * 0.9; q.vz += (iz * 3.8 - q.vz) * (1 - k) * H * 0.9; }
    q.x += q.vx * H; q.y += q.vy * H; q.z += q.vz * H;
  } return q;
}
/** 물보라의 세기 0~3. m: 무게, v: 물에 닿은 아래쪽 빠르기, shallow: 얕은 물 */
export const splashOf = (m, v, shallow = false) => (v <= 1 ? 0 : Math.min(3, Math.sqrt(m) * (v - 1) ** 1.15 / 11) * (shallow ? 0.5 : 1));
/** 서버: 우산을 편 사람이 있을 수 있는 가장 높은 곳이 1초에 얼마나 바뀌는가 */
export const sinks = (x, z, y) => { const w = warmAt(x, z, Math.max(0, y - 30)); return w > 0 ? w : -1; };
//  파쿠르
export const ARM = 1.25 /* 팔 길이 */, HOP = 5.4 /* 뛰는 빠르기 */, ROLL = 6.2 /* 1.5m에서 떨어진 빠르기 */, NARROW = 0.4;
/** 지금 이 빠르기로 발이 더 올라갈 높이 */
export const rise = (vy) => (vy > 0 ? vy * vy / (2 * G) : 0);
/** 매달려 오르는 데 걸리는 시간(초). h: 발밑에서 끝까지 */
export const climbTime = (h) => Math.min(1.15, 0.25 + 0.35 * Math.max(0.5, h));
/** n번째 벽 차기 [옆으로, 위로] 초속 m. 찰 때마다 약해져 모두 더해도 1.9m를 넘지 못한다 */
export const kickOf = (n) => { const k = 0.8 ** n; return [4 * k, 4.2 * k]; };
/** 구르는가. v: 닿은 빠르기, go: 옆으로 가는 빠르기 */
export const rolls = (v, go) => v > ROLL && go > 2;
//  물: 잠긴 만큼 뜨고, 잠긴 만큼 막는다. f가 1보다 크면 가라앉는다
export const TALL = 1.7 /* 물에 잠기는 몸의 키 */, WADE = 0.55 /* 이보다 깊으면 헤엄친다 */, SWIM = 2.2, DASH = 3.4, FLOAT = { man: 0.85, mong: 0.4, wood: 0.6, snow: 0.9, sled: 0.7, bike: 1.6 }, LEAP = 4.6 /* 물 밖으로 솟는 빠르기 */, REACHUP = 1.2 /* 물낯에서 이만큼 높은 곳까지 짚고 오른다 */;
const THICK = 1.2, DENSE = 0.55 /* 빠를수록 더 막는다 */, TOW = 0.45;
/** 물에 떠 있을 때 발이 물낯에서 얼마나 아래인가 */
export const draft = (f = FLOAT.man, h = TALL) => f * h;
/** 바다의 물살 [x, z] 초속 m. t만으로 정해져 모두에게 같다 */
export function tide(t) { const a = 1.9 + Math.sin(t * 0.007) * 1.4 + Math.sin(t * 0.0031 + 2) * 1.7, s = 0.15 + 0.15 * Math.sin(t * 0.043); return [Math.sin(a) * s, Math.cos(a) * s]; }
/** 헤엄치는 한 걸음. q: { y 발의 높이, vx, vy, vz, rest }, top: 물낯, wx·wz: 가려는 빠르기, flow: 물살, floor: 바닥. 고른 간격으로 나눠 셈한다 */
export function swim(q, top, wx, wz, flow, floor, dt, f = FLOAT.man) {
  q.rest = Math.min(0.25, (q.rest || 0) + dt); let dx = 0, dz = 0;
  while (q.rest >= H) {
    q.rest -= H; const s = cl((top - q.y) / TALL); q.vy += (G * (s / f - 1) - s * (THICK + DENSE * Math.abs(q.vy)) * q.vy) * H; const k = s * H / TOW; q.vx += (wx + flow[0] - q.vx) * k; q.vz += (wz + flow[1] - q.vz) * k;
    q.y += q.vy * H; dx += q.vx * H; dz += q.vz * H; if (q.y < floor) { q.y = floor; q.vy = Math.max(0, q.vy); }
  } return [dx, dz];
}
/** 서버: 물 위에서 1초에 갈 수 있는 거리 */
export const SWIMCAP = DASH * 1.3;
//  젖음과 마름: 어디서 온 물이든 같다. 재질마다 마르는 시간(초)만 다르다
export const DRY = { cloth: 45, wood: 80, stone: 60, glass: 12, fur: 20, fire: 25 }, WETS = { rain: 0.008, hit: 0.6, graze: 0.25, dip: 1 }, OUT = 0.7, RELIT = 0.3, SHAKE = 0.6;
/** dt초 뒤의 젖음. rain: 비의 세기, warm: 불이나 따뜻한 바람 곁인가 */
export function damp(w, dt, mat, rain = 0, warm = false) { const T = DRY[mat] / (warm ? 3 : 1), rest = WETS.rain * rain * T; return cl(rest + (w - rest) * Math.exp(-dt / T)); }
/** 떨어진 자리에서 d만큼 떨어진 것이 젖는 만큼. r: 물이 퍼지는 반지름 */
export const soaks = (d, r, k = 1) => k * (d < r * 0.5 ? WETS.hit : d < r ? WETS.graze : 0);
//  물 담기: 찬 만큼 가라앉고 느려진다. 가득 차면 반쯤 잠겼다가 10초 뒤 떠오른다
export const laden = (w) => 1 - 0.5 * cl(w), FULL = 10, LEAK = 1 / 60;
export function hold(b, dt) { if (b.full > 0) { b.full -= dt; if (b.full <= 0) { b.full = 0; b.water = 0; } } else b.water = Math.max(0, (b.water || 0) - LEAK * dt); return b; }
export function pour(b, k) { if (b.full > 0) return b; b.water = Math.min(1, (b.water || 0) + k); if (b.water >= 1) b.full = FULL; return b; }
//  충돌: 부딪친 방향으로만 빠르기를 나눠 갖는다. e는 둘 중 큰 탄성
export const MASS = { man: 1, mong: 0.6, chair: 0.4, bike: 2, sled: 2, rower: 5, big: 50, wall: 1e9 }, ELASTIC = { man: 0.2, mong: 0.55, bike: 0.2, sled: 0.3, hull: 0.2, land: 0.1, rope: 0.3, basket: 0.3, floor: 0.25 };
/** u로 다가와 부딪칠 때 [내가 바뀌는 빠르기, 상대가 바뀌는 빠르기] */
export function crash(u, e, m1, m2 = MASS.wall) { if (!(u > 0)) return [0, 0]; const j = (1 + (u < 0.6 ? 0 : e)) * u / (1 / m1 + 1 / m2); return [j / m1, j / m2]; }
/** 몸의 반응. 0 없음 · 1 흔들림 · 2 비틀 · 3 넘어져 구름 */
export const reacts = (dv) => (dv < 1 ? 0 : dv < 3 ? 1 : dv < 6 ? 2 : 3);
//  관성: 탈것이 갑자기 잃은 빠르기를 몸은 그대로 갖고 있다. 버틴 만큼만 덜 나간다
export const BRACE = { walk: 3, stand: 4, helm: 8, sit: 12 }, THROWN = 7.5, SHOVE = 5 /* 남 때문에 새로 생기는 빠르기 */;
/** 탈것이 lost만큼 잃었을 때 탄 사람 { k: 'sway' 비틀 · 'slide' 난간까지 · 'fly' 난간 너머, v, up }. 버티면 null */
export function flung(lost, brace) { const rest = lost - brace; if (rest <= 0) return null; if (rest < 3) return { k: 'sway', v: rest, up: 0 }; return lost > THROWN ? { k: 'fly', v: lost - brace / 2, up: Math.min(4.5, lost * 0.35) } : { k: 'slide', v: rest, up: 0 }; }
/** 화면 진동 [크기 0~1, 길이 초] */
export const shakeOf = (dv) => { const k = dv <= 0.4 ? 0 : cl((dv - 0.4) / 9.6) ** 0.7; return [k, 0.25 + 0.45 * k]; };
//  물에 뜬 탈것 { x, z, dir, v 앞으로, kx·kz 떠밀린 빠르기, kw 떠밀려 도는 빠르기 }
const TAU_K = 0.9, TAU_W = 0.7;
export const speedOf = (q) => [-Math.sin(q.dir) * q.v + (q.kx || 0), -Math.cos(q.dir) * q.v + (q.kz || 0)];
/** 빠르기가 [dx, dz]만큼 바뀐다. 앞뒤는 v로, 옆은 떠밀림으로. rx·rz: 가운데에서 맞은 곳까지. low: 뒤로 갈 수 있는 빠르기 */
export function shove(q, dx, dz, rx = 0, rz = 0, len = 7.5, low = -2.8, top = 99) {
  const fx = -Math.sin(q.dir), fz = -Math.cos(q.dir), a = dx * fx + dz * fz, v = cl(q.v + a, low, top), rest = q.v + a - v; q.v = v; q.kx = cl((q.kx || 0) + dx - fx * (a - rest), -14, 14); q.kz = cl((q.kz || 0) + dz - fz * (a - rest), -14, 14);
  if (Math.hypot(dx, dz) > 1) q.kw = cl((q.kw || 0) + (dx * rz - dz * rx) / (len * len * 0.9), -0.5, 0.5);
}
export function calmDown(q, dt) { const k = Math.exp(-dt / TAU_K); q.kx = (q.kx || 0) * k; q.kz = (q.kz || 0) * k; q.kw = (q.kw || 0) * Math.exp(-dt / TAU_W); if (Math.hypot(q.kx, q.kz) < 0.02) q.kx = q.kz = 0; if (Math.abs(q.kw) < 0.002) q.kw = 0; }
/** 움직이지 않는 것에 닿았다. n: 밖으로 나가는 쪽. 바뀐 빠르기 [dx, dz]를 돌려준다 */
export function rebound(q, nx, nz, e, m, rx, rz, len, low, top) { const [a, b] = speedOf(q), [d] = crash(-(a * nx + b * nz), e, m); if (!d) return null; shove(q, nx * d, nz * d, rx, rz, len, low, top); return [nx * d, nz * d]; }
