// 나중에 더한 섬들의 땅 모양. 높이는 언제나 이 공식으로 계산하므로, 그림이 아직 없어도 땅에서 걸을 수 있다.
import { COLD, GLIDE, SNOW, VOLC } from './shared.js?v=201';
const cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, PI2 = Math.PI * 2;
/** 셰이더용: 언제나 눈이 쌓인 곳(shared.js의 coldAt과 같다) */
export const COLD_GLSL = `float coldK(vec2 p) { return 1.0 - smoothstep(${COLD[0].toFixed(1)}, ${COLD[1].toFixed(1)}, distance(p, vec2(${SNOW.x.toFixed(1)}, ${SNOW.z.toFixed(1)}))); }`;
/** 산길: 해변(0)에서 분화구 둘레(1)까지 한 바퀴. 가운데서 본 [각도, 반지름, 높이] */
export const trailAt = (t) => [VOLC.a0 + t * PI2, 64 - 42 * t, 1.2 + 28 * t];
/** 길까지의 거리(반지름 쪽으로 잰 어림) */
export function trailGap(dx, dz) { let t = (Math.atan2(dz, dx) - VOLC.a0) / PI2; t -= Math.floor(t); const r = Math.hypot(dx, dz); let g = 99, at = 0; for (const u of [t, t - 1, t + 1]) if (u > -0.03 && u < 1.03) { const d = Math.abs(r - (64 - 42 * u)); if (d < g) { g = d; at = cl(u); } } return [g, at]; }

const cap = (v, a, b) => Math.min(b, Math.max(a, v)), VHOLD = [[-298.9, -154.6, 10, 24], [-288.6, -238.1, 9, 22], [-268, -181, 12, 26]], SHOLD = [[199, -281, 13, 28], [257, -287, 12, 26], [178, -346, 9, 20], [232, -292, 10, 24]];
const held = (L, x, z) => { let k = 0; for (const [a, b, p, q] of L) k = Math.max(k, 1 - ss(p, q, Math.hypot(a - x, b - z))); return k; };
export function createIsles(fbm) {
  function volcano(x, z) {
    const dx = x - VOLC.x, dz = z - VOLC.z, r0 = Math.hypot(dx, dz), old = 1 + (fbm(dx * 0.03 + 9, dz * 0.03 + 5) - 0.47) * 0.22 * ss(18, 34, r0), wide = r0 > 48 ? ss(48, 64, r0) * (1 - held(VHOLD, x, z)) : 0, r = r0 * (old + (1 + cap((fbm(dx * 0.022 + 40, dz * 0.022 + 71, 3) - 0.44) * 1.5, -0.15, 0.17) - old) * wide);
    let h; if (r0 < VOLC.lava) h = VOLC.lavaY - 0.25 - 1.3 * (1 - (r0 / VOLC.lava) ** 2);
    else if (r < 20) h = 30 - 7 * (1 - ss(VOLC.lava, 20, r)); else { const u = Math.min(1, (r - 20) / 55); h = 31.2 * (1 - u) ** 1.35 - 1.2 - Math.max(0, r - 75) * 0.55; }
    if (r0 > 20 && r0 < 80) h += (fbm(dx * 0.11 + 31, dz * 0.11 + 7, 2) - 0.37) * 1.7 * ss(22, 32, r0) * (1 - ss(62, 74, r0)); // 울퉁불퉁한 용암 바위결
    if (r0 > 16 && r0 < 70) { const [g, t] = trailGap(dx, dz); if (g < 4.5) { const k = 1 - ss(1.8, 4.5, g); h += (1.2 + 28 * t - h) * k; } }
    for (const q of [GLIDE, GLIDE.land, ...VOLC.flats]) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.b) h += (q.y - h) * (1 - ss(q.a, q.b, d)); }
    { const q = VOLC.spa, d = Math.hypot(x - q.x, z - q.z); if (d < q.r + 0.7) h -= 0.95 * (1 - ss(q.r - 1.1, q.r + 0.5, d)); }
    return h;
  }
  function snow(x, z) {
    const dx = x - SNOW.x, dz = z - SNOW.z, r0 = Math.hypot(dx, dz), old = 1 + (fbm(dx * 0.03 + 61, dz * 0.03 + 17) - 0.47) * 0.2 * ss(20, 45, r0), wide = r0 > 44 ? ss(44, 58, r0) * (1 - held(SHOLD, x, z)) : 0, r = r0 * (old + (1 + cap((fbm(dx * 0.024 + 15, dz * 0.024 + 52, 3) - 0.44) * 1.5, -0.1, 0.16) - old) * wide), H = SNOW.hill;
    let h = 1.6 - 7.6 * ss(59, 81, r) - Math.max(0, r - 77) * 0.6 + (fbm(dx * 0.06 + 11, dz * 0.06 + 3, 2) - 0.37) * 1.5 * (1 - ss(52, 64, r)); // 눈 둔덕
    const u = z - H.z, s = Math.abs(x - H.x), lane = u > -4 ? (1 - ss(3, 5.5, s)) * ss(-4, 2, u) * (1 - ss(H.len + 4, H.len + 10, u)) : 0, fall = u > 0 ? 1 - ss(0, H.len, u) : 1 - ss(0, 37, -u), top = 1.6 + H.h * fall * (1 - ss(5, 42, s)); h += top - 1.6;
    if (lane > 0) h += (top - 0.32 * (1 - ss(2.2, 5, s)) - h) * lane; // 다져진 썰매길
    for (const q of SNOW.flats) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.b) h += (q.y - h) * (1 - ss(q.a, q.b, d)); }
    return h;
  }
  return (i, x, z) => (i.k === 'volcano' ? volcano(x, z) : i.k === 'snow' ? snow(x, z) : -99);
}
