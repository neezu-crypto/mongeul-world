// 배와 선착장의 부딪침. 화면을 모르는 순수 코드로, 서버와 화면이 같은 셈을 쓴다. 볼록한 테두리끼리 얼마나 겹쳤는지 재고 밀어낼 쪽을 찾는다
import { DOCKS, SHIP } from './shared.js?v=216';
import { moor } from './glider.js?v=216';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 대포배의 반 너비. 배 앞은 -z, 뱃머리로 갈수록 좁아진다 */
export const wideAt = (z) => SHIP.W * (z < -1.8 ? Math.sqrt(Math.max(0, 1 - ((-1.8 - z) / (SHIP.L - 1.8)) ** 2)) : 1 - 0.1 * cl((z - 2) / 5.5));
const shape = (zs, w) => { const a = zs.map((z) => [w(z), z]), p = [...a, ...a.map(([x, z]) => [-x, z]).reverse()].filter(([x], i) => Math.abs(x) > 1e-3 || i < a.length); return { p, r: Math.max(...p.map(([x, z]) => Math.hypot(x, z))) }; };
/** 배마다의 테두리: 대포배, 유람선, 나무배 */
export const CANNON = shape([-7.5, -7.2, -6.6, -5.8, -4.6, -3.2, -1.8, 2, 7.5], wideAt), LINER = shape([-7.5, -7.1, -6.3, -5.2, -4, -2.5, 0, 2.5, 5, 7.5], (z) => (z < 0 ? SHIP.W * (1 - (-z / SHIP.L) ** 2.8) + 0.06 : SHIP.W * (1 - 0.14 * (z / SHIP.L) ** 2))), ROWER = shape([-1.95, -1.4, -0.6, 0.4, 1.4, 1.95], (z) => (z < -1.9 ? 0.1 : z < -1 ? 0.6 : z > 1.8 ? 0.6 : 0.88));
/** 열기구 바구니 */
export const BASKET = shape([-1.25, 1.25], () => 1.6);
/** 월드에 놓인 테두리. pad: 이만큼 떨어져 있어야 한다 */
export function hull(x, z, d, s, pad = 0.12) { const c = Math.cos(d), n = Math.sin(d); return { x, z, r: s.r, pad, p: s.p.map(([a, b]) => [x + a * c + b * n, z - a * n + b * c]) }; }
/** A를 B 밖으로 가장 조금 밀어내는 [x쪽, z쪽, 거리]. 안 겹쳤으면 null */
export function bump(A, B, pad = B.pad) {
  if (Math.hypot(A.x - B.x, A.z - B.z) > A.r + B.r + pad) return null; let low = 1e9, nx = 0, nz = 0;
  for (const P of [A.p, B.p]) for (let i = 0; i < P.length; i += 1) {
    const q = P[(i + 1) % P.length]; let ux = P[i][1] - q[1], uz = q[0] - P[i][0]; const n = Math.hypot(ux, uz); if (n < 1e-6) continue; ux /= n; uz /= n; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of A.p) { const v = x * ux + z * uz; if (v < a0) a0 = v; if (v > a1) a1 = v; } for (const [x, z] of B.p) { const v = x * ux + z * uz; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    const up = b1 - a0 + pad, down = a1 - b0 + pad; if (up <= 0 || down <= 0) return null; if (up < low) { low = up; nx = ux; nz = uz; } if (down < low) { low = down; nx = -ux; nz = -uz; }
  }
  return [nx, nz, low];
}
/** 움직이지 않는 것: 선착장과 매어 둔 구조 보트 */
export const FIXED = DOCKS.flatMap((d, k) => { const put = (u, s) => [d.x + d.dx * u - d.dz * s, d.z + d.dz * u + d.dx * s], m = moor(k), e = Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * 1.6, Math.cos(i * Math.PI / 6) * 2.55]), [x, z] = put(d.len / 2 - 1, 0); return [{ x, z, r: d.len / 2 + 3, pad: 0.25, p: [put(-2, -1.35), put(d.len, -1.35), put(d.len, 1.35), put(-2, 1.35)] }, hull(m.x, m.z, m.d, { p: e, r: 2.6 }, 0.2)]; });
/** 겹친 깊이들 가운데 가장 큰 것 */
export const depth = (A, list, pad = 0) => list.reduce((m, o) => Math.max(m, bump(A, o, pad)?.[2] || 0), 0);
