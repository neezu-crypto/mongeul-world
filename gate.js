// 여는 다리: 유람선이 다가오면 종을 치고 차단봉을 내린 뒤 가운데를 들어 올린다. 화면과 서버가 같은 규칙을 쓴다.
//  함께하기에서는 서버만 판정하고(step), 바뀔 때만 상태를 보낸다(pack). 화면은 받은 상태에서 이어서 움직인다(load).
import { GATE, SHIP, bridgeY, onGate } from './shared.js?v=230';
export const WARN = 1800, SWING = 4200, SHOVE = 8000, FORCE = 14000, LIFT = 1.24 /* 다 들렸을 때의 각(라디안) */, TALL = 4.9 /* 물에서 잰 배 지붕 높이 */; const STATES = ['idle', 'warn', 'open', 'close'];
/** 들린 정도 k(0~1)일 때의 각. 그림과 충돌이 같은 식을 쓴다 */
export const lean = (k) => k * k * (3 - 2 * k) * LIFT;
/** 그 순간 배가 지나갈 수 있는 반 너비(m): 들린 다리에서 배 지붕보다 낮은 데까지가 막힌다 */
export const clearance = (() => {
  const q = GATE.q, u0 = q.len / 2 - q.gate, Y = (u) => bridgeY(q.x + q.dx * u, q.z + q.dz * u, 0.01), y0 = Y(u0), top = TALL - 1.2 /* 물 높이 */, L = Array.from({ length: 33 }, (_, i) => { const v = q.gate * i / 32; return [v, Y(u0 + Math.min(v, q.gate - 1e-3)) - y0 - 0.3]; }); let was = -1, gap = 0;
  return (k) => { if (k === was) return gap; was = k; const a = lean(k), c = Math.cos(a), s = Math.sin(a); let reach = 0; for (const [v, y] of L) if (y0 + v * s + y * c < top) reach = Math.max(reach, v * c - y * s); gap = Math.max(0, Math.min(q.gate - 0.35, q.gate - reach)); return gap; };
})();
export function createGate(now) {
  let s = 'idle', at = 0, k0 = 0, wanted = -1e9;
  const k = (t = now()) => (s === 'open' ? Math.min(1, k0 + (t - at) / SWING) : s === 'close' ? Math.max(0, k0 - (t - at) / SWING) : 0), set = (q, t) => { k0 = k(t); s = q; at = t; return true; };
  /** 배가 곧 지나가려는가: 바로 곁이거나, 이쪽으로 오는 중이거나, 다리를 보고 멈춰 기다리는 중 */
  function want({ x, z, d, v }) {
    const a = GATE.x - x, b = GATE.z - z, far = Math.hypot(a, b); if (far < SHIP.L + 6) return true; if (far > 260) return false;
    const e = v < -0.05 ? -1 : 1, fx = -Math.sin(d) * e, fz = -Math.cos(d) * e, ahead = a * fx + b * fz, miss = Math.abs(a * fz - b * fx), go = Math.abs(v); if (ahead <= 0) return false;
    if (go < 0.5) return far < 26 && miss < 9; return miss < 11 + ahead * 0.08 && (ahead - SHIP.L - 13 - Math.max(0, go - 8) * 2) / go < 8;
  }
  /** 한 걸음. 상태가 바뀌었으면 true. people: 걸어 다니는 사람들의 [x, z] */
  function step(ship, people) {
    const t = now(), on = want(ship); if (on) wanted = t; const calm = t - wanted;
    if (s === 'idle') return on ? set('warn', t) : false;
    if (s === 'warn') { if (calm > 3000) return set('idle', t); return t - at > WARN && (t - at > FORCE || !people.some(([x, z]) => onGate(x, z, 0.5))) ? set('open', t) : false; }
    if (s === 'open') return k(t) >= 1 && calm > 1500 ? set('close', t) : false;
    if (on) return set('open', t); return k(t) <= 0 ? set('idle', t) : false;
  }
  return { step, want, k, gap: () => clearance(k()), get s() { return s; }, get at() { return at; }, pack: () => ({ s, k: +k().toFixed(3), e: Math.round(now() - at) }), load(q) { if (!STATES.includes(q?.s)) return; s = q.s; k0 = +q.k || 0; at = now() - (s === 'warn' || s === 'idle' ? Math.max(0, +q.e || 0) : 0); } };
}
