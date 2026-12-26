// 충돌: 사람·몽실이·놓은 물건과 부딪쳐 밀리고 비틀거리는 몸, 그리고 충돌 세기에 맞춘 화면 진동. 셈은 laws.js, 여기는 몸과 화면만 맡는다
import { ELASTIC, MASS, SHOVE, crash, reacts, shakeOf } from './laws.js?v=218';
import { settings } from './pause.js?v=218';

const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), REST = 1500, FALL = 1, REEL = 0.45;
export function createCrash(g) {
  const { player, calm, sound } = g, met = new Map(), sway = { x: 0, y: 0, z: 0, pitch: 0, roll: 0 };
  let kx = 0, kz = 0, act = '', left = 0, long = 0, shovedAt = -1e9, side = 1, quake = null, thingAt = 0;
  const now = () => performance.now(), gentle = () => settings.bump;

  // ───────── 화면 진동: 처음에 부딪힌 쪽으로 쏠리고 잦아든다. 조준과 시선(player)은 건드리지 않는다 ─────────
  /** dv: 갑자기 바뀐 빠르기, nx·nz: 몸이 쏠리는 쪽 */
  function shake(dv, nx = 0, nz = 0) {
    const [k, len] = shakeOf(dv); if (calm || k < 0.02) return; const t = now(); if (quake && t - quake.at < 500 && k <= quake.k) return; const n = Math.hypot(nx, nz) || 1; quake = { k, len, at: t, x: nx / n, z: nz / n, s: Math.random() < 0.5 ? -1 : 1 };
  }
  function swing() {
    if (!quake) return null; const t = (now() - quake.at) / 1000; if (t >= quake.len) { quake = null; return null; }
    const { k, len, x, z, s } = quake, e = (1 - t / len) ** 2 * k, w = Math.sin(t * 52), lean = Math.min(1, t / 0.05) * Math.exp(-t * 9) * k * 0.2; sway.x = x * lean; sway.z = z * lean; sway.y = w * 0.07 * e; sway.pitch = w * 0.0084 * e - lean * 0.03; sway.roll = s * Math.sin(t * 38) * 0.0168 * e; return sway;
  }

  // ───────── 몸 ─────────
  const reel = (s = REEL) => { if (act === 'fall') return; act = 'reel'; left = Math.max(left, s); long = left; side = Math.random() < 0.5 ? -1 : 1; };
  function tumble(s = FALL) { act = 'fall'; left = long = s; sound.parkour('roll'); }
  /** 몸이 [dx, dz]만큼 갑자기 떠밀린다. by: 남 때문인가 */
  function knock(dx, dz, by = false, seated = false) {
    let v = Math.hypot(dx, dz); if (!(v > 0)) return 0; if (by) { if (!gentle() || g.fixed() || now() - shovedAt < REST) return 0; shovedAt = now(); if (v > SHOVE) { dx *= SHOVE / v; dz *= SHOVE / v; v = SHOVE; } }
    kx += dx; kz += dz; const r = reacts(v); if (r === 1) reel(0.3); else if (r === 2) reel(); else if (r === 3) { if (seated) reel(); else tumble(); } if (v > 1) sound.thud('body', cl(v / 8)); return v;
  }
  /** 밀리는 한 걸음. 밀려서는 물이나 낮은 곳으로 떨어지지 않는다 */
  function move(dt, free = true) {
    left = Math.max(0, left - dt); if (!left) act = ''; if (!free) kx = kz = 0; if (!kx && !kz) return; const ice = g.icy(), k = Math.exp(-dt / (ice ? 1.8 : 0.32)); let ux = kx * dt, uz = kz * dt; const n = Math.max(1, Math.ceil(Math.hypot(ux, uz) / 0.25)); ux /= n; uz /= n;
    for (let i = 0; i < n; i += 1) { const c = g.collide(player.x + ux, player.z + uz), here = g.below(player.x, player.z, player.y), there = g.below(c.x, c.z, player.y); if ((there.deep && !here.deep) || there.y < here.y - 0.7) { kx = kz = 0; break; } if (Math.hypot(c.x - player.x - ux, c.z - player.z - uz) > 0.02) { g.jar(player.x + ux * 3, player.z + uz * 3, kx, kz); kx *= 0.5; kz *= 0.5; } player.x = c.x; player.z = c.z; }
    kx *= k; kz *= k; if (Math.hypot(kx, kz) < 0.08) kx = kz = 0;
  }
  const fresh = (id) => { const t = now(); if (t - (met.get(id) ?? -1e9) < REST) return false; met.set(id, t); if (met.size > 60) met.delete(met.keys().next().value); return true; };
  /** 사람과 몽실이. 내가 바뀌는 빠르기 [dx, dz]를 돌려준다(없으면 null). 사람은 길을 막지 못한다: 한 번 부딪친 뒤에는 지나간다 */
  function meet(vx, vz, m, e) {
    let out = null; const mine = Math.hypot(vx, vz), hop = player.y;
    if (gentle() && !g.fixed()) for (const q of g.folk()) {
      if (q.hid || q.low || q.far || q.soft || q.deck || q.room || Math.abs(q.y - hop) > 1.4 || !q.base) continue; const dx = player.x - q.x, dz = player.z - q.z, d = Math.hypot(dx, dz), heavy = g.riding(q.id), r = 0.62 + (m > 1 ? 0.35 : 0) + (heavy ? 0.35 : 0); if (d > r) continue;
      const nx = d > 0.05 ? dx / d : 1, nz = d > 0.05 ? dz / d : 0, ox = q.base.vx || 0, oz = q.base.vz || 0, u = -((vx - ox) * nx + (vz - oz) * nz), theirs = Math.hypot(ox, oz); if (u < 1 || !fresh(`p${q.id}`)) continue;
      const [a] = crash(u, Math.max(e, ELASTIC.man), m, heavy ? MASS.bike : MASS.man); if (m <= 1 && !heavy && mine < 4.6 && theirs < 4.6) { reel(0.3); sound.thud('body', 0.12); continue; }
      if (mine >= theirs) { out = [nx * a, nz * a]; if (m <= 1) reel(a > 3 ? REEL : 0.3); sound.thud('body', cl(a / 8)); shake(a, -nx, -nz); } else if (knock(nx * a, nz * a, true)) shake(Math.min(a, SHOVE), nx, nz);
    }
    if (mine > 5) for (const w of g.mongs()) {
      const dx = player.x - w.x, dz = player.z - w.z, d = Math.hypot(dx, dz); if (d > w.size * 0.3 + 0.35 + (m > 1 ? 0.3 : 0) || Math.abs(w.y - hop) > 1.2) continue; const nx = d > 0.05 ? dx / d : 1, nz = d > 0.05 ? dz / d : 0, u = -(vx * nx + vz * nz); if (u < 2 || !fresh(`m${w.i}`)) continue;
      const [a, b] = crash(u, ELASTIC.mong, m, MASS.mong); out = [(out?.[0] || 0) + nx * a, (out?.[1] || 0) + nz * a]; g.roll(w, -nx * b, -nz * b); sound.boing('out', 0.5); shake(a, -nx, -nz); if (m <= 1) reel(0.3);
    }
    return out;
  }
  /** 놓은 물건에 부딪혀 달그락 */
  function rattle(x, z, vx, vz) { const t = now(); if (Math.hypot(vx, vz) < 3 || t - thingAt < 500) return; if (g.things(x, z, vx, vz)) { thingAt = t; sound.thud('thing', cl(Math.hypot(vx, vz) / 9)); } }
  /** 그릴 모습 { kind, turn, squash } */
  function show() {
    if (!act) return null; const t = long - left; if (act === 'reel') return { kind: 'arms', turn: calm ? 0 : Math.sin(t * 15) * 0.26 * (left / long) * side, squash: 0 };
    return t < 0.52 ? { kind: 'roll', turn: calm ? 0 : -(t / 0.52) * Math.PI * 2, squash: 0 } : { kind: 'sit', turn: 0, squash: 0.06 * Math.max(0, 1 - (t - 0.52) / 0.2) };
  }
  return { shake, swing, knock, reel, tumble, move, meet, rattle, show, clear() { kx = kz = 0; act = ''; left = 0; }, get on() { return !!(kx || kz || act); }, get lock() { return act === 'fall'; }, get pose() { return act === 'fall' ? (long - left < 0.52 ? 'roll' : '') : act === 'reel' ? 'arms' : ''; }, get v() { return [kx, kz]; }, get soft() { return !settings.bump; }, get quake() { return quake; } };
}
