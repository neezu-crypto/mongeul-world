// 헤엄: 깊은 물에 들어가면 저절로 뜬다. 뜨는 힘과 물살은 laws.js가 셈하고, 여기서는 몸을 옮기고 부딪치고 물가로 짚고 올라온다
import { DASH, H, LEAP, REACHUP, SWIM, TALL, WADE, draft, swim, tide } from './laws.js?v=215';
import { bump } from './hull.js?v=215';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), LIFT = 0.38 /* 물 위로 얼굴이 보이게 그림을 올리는 만큼 */, BODY = [[0.34, 0], [0.17, 0.3], [-0.17, 0.3], [-0.34, 0], [-0.17, -0.3], [0.17, -0.3]];

/** floor(x, z): 물 밑바닥(머리가 닿을 만큼 낮은 것이 있으면 그 높이), deck(x, z): 설 수 있는 가장 높은 곳, open(x, z): 바다인가 */
export function createSwim(g) {
  const { player, waterY, calm, sound } = g, q = { y: 0, vx: 0, vy: 0, vz: 0, rest: 0 }; let on = false, phase = 0, beat = 0, hold = 0, wait = 0, held = false, ringAt = 0, go = 0, fast = false, px = 0, pz = 0;
  const deep = (x, z) => waterY - g.floor(x, z), sea = () => on && g.open(player.x, player.z);
  const wave = (t) => (calm ? 0.012 : 0.05) * (Math.sin(t * 1.35) + 0.5 * Math.sin(t * 0.83 + 1)) * (g.open(player.x, player.z) ? 1 : 0.35);
  /** 물에 들어간다. v: 아래로 닿은 빠르기(물보라는 부른 쪽이 낸다) */
  function begin(v = 0, vx = 0, vz = 0) { on = true; Object.assign(q, { y: player.y, vx, vy: -v, vz, rest: 0 }); hold = 0; wait = 0.3; px = player.x; pz = player.z; g.entered(v); }
  function end(landed) { if (!on) return; on = false; go = 0; hold = 0; if (landed) { player.vy = 0; player.onGround = true; g.push(q.vx, q.vz); g.left(); } }
  /** 나아가는 쪽 물낯 가까이에 짚고 오를 곳 */
  function ledge(dx, dz) {
    const { x, z } = player, here = g.floor(x, z); for (let d = 0.35; d <= 1.25; d += 0.1) {
      const h = g.deck(x + dx * d, z + dz * d); if (h <= waterY - 0.2 || h < here + 1) continue; if (h > waterY + REACHUP) break;
      for (const more of [0.45, 0.3, 0.6]) { const tx = x + dx * (d + more), tz = z + dz * (d + more), y = g.deck(tx, tz); if (Math.abs(y - h) < 0.4 && g.free(tx, tz, y + 0.02)) return { y, top: Math.max(h, y), ex: x, ez: z, tx, tz, rock: false }; }
    }
    return g.edge(dx, dz, waterY - 0.05); // 바위처럼 솟은 것
  }
  /** 한 자리에서 (dx, dz)만큼. 막히면 벽을 따라 미끄러진다 */
  function shift(dx, dz, dt) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2)); let hit = false; for (let i = 0; i < n; i += 1) {
      const base = g.floor(player.x, player.z), ok = (x, z) => { const h = g.floor(x, z); return h <= waterY - 0.3 || h <= base + 0.45; }; let x = player.x + dx / n, z = player.z + dz / n;
      if (!ok(x, z)) { hit = true; if (ok(x, player.z)) z = player.z; else if (ok(player.x, z)) x = player.x; else break; } const c = g.collide(x, z, dt / n), a = g.clamp(c.x), b = g.clamp(c.z); if (Math.hypot(a - x, b - z) > 0.01) hit = true; if (ok(a, b)) { player.x = a; player.z = b; }
    } return hit;
  }
  /** 걷기 앞에서 부른다. 물이 몸을 맡고 있으면 true. o: { mx, mz, len, run, space, free } */
  function step(dt, t, o) {
    if (!on) { const v = -player.vy; if (!o.free || deep(player.x, player.z) <= WADE || player.y > waterY - (v > 1 ? 0.05 : WADE - 0.02)) { held = o.space; return false; } if (v > 1) g.splash(player.x, player.z, { v, vx: o.vx, vz: o.vz, mine: true }); begin(Math.max(0, v), o.vx, o.vz); }
    if (!o.free || Math.hypot(player.x - px, player.z - pz) > 1.5) { on = false; if (!o.free || deep(player.x, player.z) <= WADE) return false; begin(); } // 탈것을 탔거나 다른 자리로 옮겨졌다
    const press = o.space && !held; held = o.space; wait = Math.max(0, wait - dt); const d = deep(player.x, player.z), n = o.len || 1, dx = o.mx / n, dz = o.mz / n, k = cl((d - WADE) / 0.8), tow = g.tow(player.x, player.z), top = waterY + wave(t);
    fast = o.run && !!o.len; phase += dt * (o.len ? (fast ? 5 : 3.5) : 1.3); const sp = (o.run ? 4.4 + (DASH - 4.4) * k : 3.4 + (SWIM - 3.4) * k) * (calm ? 1 : 1 + 0.16 * Math.sin(phase * 2)), flow = g.open(player.x, player.z) ? tide(g.time()) : [0, 0];
    const wx = tow ? tow[0] : o.len ? dx * sp : 0, wz = tow ? tow[1] : o.len ? dz * sp : 0; if (press && !wait && Math.abs(q.y - (top - draft())) < 0.35) { q.vy = LEAP; wait = 1; sound.swim('leap'); g.ring(player.x, player.z, 1.3, 1.5); }
    const [sx, sz] = swim(q, top, wx, wz, flow, g.floor(player.x, player.z), dt), hit = shift(sx, sz, dt); if (hit) { q.vx *= Math.exp(-dt * 6); q.vz *= Math.exp(-dt * 6); }
    for (const h of g.hulls()) { const far = Math.hypot(h.x - player.x, h.z - player.z); if (far > h.r + 4) continue; const me = { x: player.x, z: player.z, r: 0.35, p: BODY.map(([a, b]) => [player.x + a, player.z + b]) }, b = bump(me, h, 0.1); if (b) shift(b[0] * Math.min(b[2], 7 * dt + 0.02), b[1] * Math.min(b[2], 7 * dt + 0.02), dt); else if (h.v > 0.8) { const f = Math.min(1.1, h.v * 0.12) * cl(1 - (far - h.r) / 4) * dt; shift((player.x - h.x) / far * f, (player.z - h.z) / far * f, dt); } } // 배는 밀어내고, 지나간 물결은 살짝 떠민다
    player.y = q.y; player.vy = 0; player.onGround = false; px = player.x; pz = player.z; go = o.len ? 1 : 0;
    const b = Math.floor(phase / Math.PI); if (b !== beat) { beat = b; if (o.len && q.y > waterY - 2) { sound.swim(fast ? 'dash' : 'stroke'); g.ring(player.x + dx * 0.4, player.z + dz * 0.4, fast ? 1.5 : 1.1, 1.5); } } if (!o.len && t > ringAt) { ringAt = t + 2.1; g.ring(player.x, player.z, 0.95, 1.9); }
    if (o.len && !wait && !tow && q.y > waterY - 2) { const e = ledge(dx, dz); hold = e ? hold + dt : 0; if (e && (o.space || hold > 0.24)) { on = false; hold = 0; g.hoist(e, dx, dz); g.left(); return true; } } else hold = 0;
    if (deep(player.x, player.z) < WADE - 0.07) { player.y = g.floor(player.x, player.z); end(true); return false; }
    return true;
  }
  /** 그릴 모습 { kind, lift, turn } */
  const show = () => (on ? { kind: go && Math.sin(phase) > 0 ? 'swim' : 'float', lift: LIFT * cl((q.y - (waterY - TALL - 0.9)) / 0.6), turn: calm ? 0 : Math.sin(phase) * (go ? 0.07 : 0.03) } : null);
  return { step, begin, end, show, tick: H, get on() { return on; }, get sea() { return sea(); }, get going() { return !!go; }, get speed() { return Math.hypot(q.vx, q.vz); }, get v() { return [q.vx, q.vz]; }, get y() { return q.y; }, ledge, LIFT };
}
