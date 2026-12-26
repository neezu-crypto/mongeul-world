// 올라설 수 있는 난간과 울타리: 다리 · 등대 · 대저택 현관과 발코니 · 꽃밭. 네모난 장애물(앞마당 울타리, 전망대, 승강장)은 tops.js가 맡는다
import { BRIDGES, along, bridgeY, onGate } from './shared.js?v=218';
const HALF = 0.2 /* 디딜 수 있는 반폭 */, TAU = Math.PI * 2;

/** g.tower(), g.gate(): 여는 다리가 닫혀 있는가. lines: [x0, z0, x1, z1, y] */
export function createRails(g) {
  const lines = []; const add = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0); if (l > 0.1) lines.push({ x: x0, z: z0, dx: (x1 - x0) / l, dz: (z1 - z0) / l, l, y }); };
  /** 이 자리의 난간 { y, ax, az 길이 쪽, off 가운데에서 벗어난 만큼 }. 여럿이면 most보다 높지 않은 가장 높은 것 */
  function near(x, z, most = Infinity) {
    let best = null; const put = (y, ax, az, off) => { if (y <= most && (!best || y > best.y)) best = { y, ax, az, off }; };
    for (const q of lines) { const a = x - q.x, b = z - q.z, u = a * q.dx + b * q.dz, v = a * -q.dz + b * q.dx; if (u > -0.12 && u < q.l + 0.12 && Math.abs(v) < HALF) put(q.y, q.dx, q.dz, v); }
    for (const q of BRIDGES) { const a = x - q.x, b = z - q.z; if (Math.abs(a) > q.len + 3 || Math.abs(b) > q.len + 3) continue; const [u, s] = along(q, x, z), w = q.w + 0.06, v = Math.abs(s) - w; if (u < 0.1 || u > q.len - 0.1 || Math.abs(v) >= HALF || (onGate(x, z, 0.3) && !g.gate())) continue; put(bridgeY(q.x + q.dx * u, q.z + q.dz * u, 0.01) + 0.79, q.dx, q.dz, a * -q.dz + b * q.dx - (a * -q.dz + b * q.dx < 0 ? -w : w)); }
    const t = g.tower(); if (t) { const [r, f] = t.polar(x, z); if (Math.abs(r - t.OUT) < HALF || Math.abs(r - t.IN) < HALF) for (const [y, R] of t.railsAt(r, f)) { const nx = (x - t.x) / r, nz = (z - t.z) / r; put(y, nz, -nx, r - R); } }
    return best;
  }
  /** 다리 위를 걸을 때는 난간이 막는다. 난간 가까이 뛰어오르면 지나간다 */
  function push(x, z, y, r) {
    for (const q of BRIDGES) {
      const a = x - q.x, b = z - q.z; if (Math.abs(a) > q.len + 3 || Math.abs(b) > q.len + 3) continue; const [u, s] = along(q, x, z), w = q.w + 0.06, d = Math.abs(s) - w; if (u < 0.6 || u > q.len - 0.6 || Math.abs(d) >= r || (onGate(x, z, 0.3) && !g.gate())) continue;
      const deck = bridgeY(q.x + q.dx * u, q.z + q.dz * u, 0.01); if (y < deck - 0.5 || y > deck + 0.44) continue; const e = (d < 0 ? w - r : w + r) * Math.sign(s) - s; x -= q.dz * e; z += q.dx * e;
    } return [x, z];
  }
  return { add, near, push, lines, get count() { return lines.length; } };
}
