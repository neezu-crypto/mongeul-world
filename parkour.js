// 파쿠르: 앞으로 가며 뛰면 앞에 있는 것의 높이에 맞는 동작이 저절로 나온다. 짚고 넘기 · 매달렸다 오르기 · 벽 차기 · 구르기 · 좁은 곳 걷기
import { ARM, HOP, STEP, climbTime, kickOf, rise, rolls } from './laws.js?v=229';
const ease = (u) => u * u * (3 - 2 * u), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), RUNS = 5.6 /* 이보다 빠르면 달리는 중 */;

export function createParkour(g) {
  const { player, sound, calm } = g; let act = null, kicks = 0, lock = 0, held = false, rest = 0, rollAt = 0, squat = 0, kickAt = 0, lean = 0, mode = '', wobble = 0, grip = false, hush = false, off = [0, 0];
  const free = (x, z, y, r = 0.3) => { const c = at(y, () => g.collide(x, z, r, true)); return Math.hypot(c.x - x, c.z - z) < 0.06; };
  /** 발이 y에 있는 셈 치고 묻는다 */
  function at(y, f) { const was = player.y; player.y = y; try { return f(); } finally { player.y = was; } }
  const reach = () => ARM - (g.icy() ? 0.3 : 0);

  /** 나아가는 쪽에서 손이 닿는 끝 { y, ex, ez 매달릴 자리, tx, tz 올라설 자리 } */
  function edge(dx, dz) {
    const y = player.y, most = y + reach(), roofed = (g.tops.peak(player.x, player.z)?.y ?? -99) > most, lid = g.tops.lid(player.x, player.z, y, dx, dz);
    for (let d = -0.5; d <= 0.95; d += 0.12) {
      const x = player.x + dx * d, z = player.z + dz * d; let p = g.tops.peak(x, z); if (!p || p.y > most) { const q = g.tops.rails?.near(x, z, most), w = g.tops.ledge(x, z, most); if (q && !(w?.y > q.y)) p = { y: q.y, grip: true, thin: true }; else if (w) p = w; } /* 위에 발코니가 있어도 아래 난간은 잡는다 */ if (!p || p.y <= y + (p.thin ? 0.02 : STEP) || (p.thin && d < -0.15)) continue; if (p.y > most && roofed) continue; if (p.y > most || !p.grip || p.y > lid - 0.8) return null;
      for (let s = 0.32; s <= 1.3; s += 0.14) { // 끝에서 조금 들어간 곳 가운데 미끄럽지 않은 자리
        const tx = x + dx * s, tz = z + dz * s, F = at(p.y + 0.4, () => g.below(tx, tz, p.y + 0.4)); if ((p.thin && F.thin) || F.deep || F.ship || F.mong || F.slick || F.e > 0.1 || F.y < p.y - 0.25 || F.y > p.y + 0.6 || !free(tx, tz, F.y + 0.02)) continue;
        const o = d - 0.34; let ex = player.x + dx * Math.min(0, o), ez = player.z + dz * Math.min(0, o); if (!free(ex, ez, y)) { ex = player.x; ez = player.z; } return { y: F.y, top: p.y, ex, ez, tx, tz, rock: !!p.rock, ride: F.b?.ride !== undefined ? F.b : null };
      }
      if (p.thin) { const F = at(p.y + 0.4, () => g.below(x, z, p.y + 0.4)); const tx = x + (F.az || 0) * (F.off || 0), tz = z - (F.ax || 0) * (F.off || 0); /* 막 내려선 난간을 다시 잡지 않는다 */ if ((tx - player.x) * dx + (tz - player.z) * dz > 0.02 && F.thin && F.y > p.y - 0.1) return { y: F.y, top: p.y, ex: player.x, ez: player.z, tx, tz, rock: false, thin: true }; }
      return null;
    } return null;
  }
  /** 달리며 짚고 넘을 낮고 얇은 것. 없으면 null */
  function low(dx, dz) {
    const y = player.y; let a = -1, b = -1, top = 0;
    for (let d = 0.3; d <= 2.6; d += 0.1) { const p = g.tops.peak(player.x + dx * d, player.z + dz * d), h = p ? p.y - y : 0; if (h > STEP) { if (h > 1.1 || !p.grip || d > 1.7 && a < 0) return null; if (a < 0) a = d; b = d; top = Math.max(top, h); } else if (a >= 0 && d > b + 0.45) break; }
    if (a < 0 || b - a > 0.8) return null; const len = b + 0.55, x = player.x + dx * len, z = player.z + dz * len, F = g.below(x, z, y + 0.3); if (F.deep || F.ship || F.y > y + STEP || !free(x, z, y, 0.38)) return null;
    for (let d = 0.2; d < len; d += 0.3) if (!free(player.x + dx * d, player.z + dz * d, y + top + 0.1, 0.25)) return null; return { len, top };
  }
  /** 몸에 닿은 벽이 미는 쪽. 없으면 null */
  function wall() { if (g.leafy()) return null; const { x, z, y } = player, c = at(y + 0.7, () => g.collide(x, z, 0.62, true)), dx = c.x - x, dz = c.z - z, n = Math.hypot(dx, dz); return n > 0.02 && n < 0.5 ? [dx / n, dz / n] : null; }

  /** 걷기 앞에서 부른다. 동작이 몸을 맡고 있으면 true */
  function step(dt, o) {
    lock = Math.max(0, lock - dt); rest = Math.max(0, rest - dt); const press = o.space && !held; held = o.space; mode = ''; if (!o.len) grip = false; if (!o.space) hush = false;
    if (act) return run(dt, o); if (!o.loose) { kicks = 0; return false; } if (player.onGround) kicks = 0;
    const n = o.len || 1, dx = o.mx / n, dz = o.mz / n;
    if (!o.tight && player.onGround && o.space && o.len && o.speed > RUNS && !rest) { const v = low(dx, dz); if (v) { act = { k: 'vault', t: 0, T: v.len / o.speed, x: player.x, z: player.z, y: player.y, dx, dz, v: o.speed, ...v }; player.onGround = false; sound.parkour('vault'); return run(dt, o); } }
    if (player.onGround) return false;
    if (o.len && !rest && (player.vy < 2.4 || o.speed <= RUNS)) { const e = edge(dx, dz); /* 걷다가 뛰면 난간과 울타리 위에 올라서고, 달리다가 뛰면 넘는다 */ if (e && (e.thin ? o.speed <= RUNS || player.y + rise(player.vy) < e.top - STEP + 0.04 : !o.tight && player.vy < 2.4 && player.y + rise(player.vy) < e.top - STEP + 0.04)) { const low0 = o.ground; act = { k: 'climb', t: 0, T: climbTime(e.top - low0), sag: Math.max(0, Math.min(player.y - low0, player.y - e.top + 1.8)) /* 손끝이 가장자리에 걸리게 */, x: player.x, z: player.z, y0: player.y, dx, dz, ...e }; sound.parkour('grab', e.rock); return run(dt, o); } }
    if (!o.tight && press && player.vy < HOP - 1.2) { const w = wall(); if (w) { const [s, u] = kickOf(kicks); kicks += 1; const into = o.len && w[0] * dx + w[1] * dz < -0.4; /* 벽 쪽으로 밀고 있으면 곧게 차고 오른다 */ g.push(w[0] * s * (into ? 0.3 : 1), w[1] * s * (into ? 0.3 : 1)); player.vy = u; lock = into ? 0.12 : 0.32; kickAt = 0.42; off = w; sound.parkour('kick'); } }
    return false;
  }
  function run(dt, o) {
    const a = act; if (!o.loose || (a.px !== undefined && Math.hypot(player.x - a.px, player.z - a.pz) > 0.5)) { act = null; return false; } a.t += dt; const u = cl(a.t / a.T);
    if (a.k === 'vault') { const d = a.len * u; player.x = a.x + a.dx * d; player.z = a.z + a.dz * d; player.y = a.y + Math.sin(Math.PI * cl(u * 1.02)) * (a.top + 0.12); mode = 'vault'; if (u >= 1) { act = null; rest = 0.15; player.vy = -1; player.onGround = false; g.push(a.dx * a.v, a.dz * a.v); } return true; }
    const back = o.len && (o.mx * a.dx + o.mz * a.dz) / o.len < -0.5; if (u < 0.45 && back) { act = null; rest = 0.35; player.vy = 0; player.onGround = false; g.push(0, 0); return true; } // 뒤로 가면 손을 놓는다
    const h = cl(u / 0.22), up = ease(cl((u - 0.3) / 0.55)), on = ease(cl((u - 0.62) / 0.38)), sway = calm ? 0 : Math.sin(u * 9) * 0.02 * (1 - up), hx = a.x + (a.ex - a.x) * h, hz = a.z + (a.ez - a.z) * h;
    if (!a.pulled && u > 0.32) { a.pulled = true; sound.parkour('climb', a.rock); }
    player.x = hx + (a.tx - hx) * on; player.z = hz + (a.tz - hz) * on; player.y = a.y0 - a.sag * ease(h) * (1 - up) + sway + (a.y + 0.03 - a.y0) * up; player.vy = 0; player.onGround = false; mode = u < 0.72 ? 'hang' : ''; if (u >= 1) { act = null; squat = 0.7; rest = 0.1; player.y = a.y + 0.004; if (a.thin) { grip = hush = true; g.push(0, 0); g.perched?.(); } else g.push(a.dx * 1.2, a.dz * 1.2); } return true;
  }
  /** 물에서 짚고 올라온다. e: 오를 곳(edge와 같은 꼴) */
  function hoist(e, dx, dz) { act = { k: 'climb', t: 0, T: climbTime(0.9), sag: 0, x: player.x, z: player.z, y0: player.y, dx, dz, px: player.x, pz: player.z, ...e }; held = true; sound.parkour('grab', e.rock); }
  const edgeFrom = (dx, dz, y) => at(y, () => edge(dx, dz));
  /** 땅에 닿은 때. v: 닿은 빠르기, 앞으로 가던 빠르기 */
  function land(v, vx, vz) { const go = Math.hypot(vx, vz); if (rolls(v, go)) { rollAt = 0.52; sound.parkour('roll'); } else if (v > 3.5) squat = cl(v / 9, 0.3, 1); }
  /** 좁은 곳 위에서 갈 쪽: 길이 쪽으로만 걷고, 옆으로 밀면 내려선다. [mx, mz, 가운데로 당길 x, z] */
  function balance(f, mx, mz, dt) {
    wobble += dt; const l = Math.hypot(mx, mz); if (!f.ax && !f.az) return [mx, mz, 0, 0]; const along = mx * f.ax + mz * f.az; const side = l && Math.abs(along) < l * 0.42; if (side && !grip) return [mx, mz, 0, 0]; /* 막 올라섰을 때는 이동 키를 한 번 놓을 때까지 내려서지 않는다 */ const k = 1 - Math.exp(-dt * 10); return [side ? 0 : f.ax * along, side ? 0 : f.az * along, f.az * f.off * k, -f.ax * f.off * k]; // 옆 = (−az, ax)
  }
  /** 화면에 그릴 모습 { kind, turn, squash } */
  function show(dt, thin, side) {
    rollAt = Math.max(0, rollAt - dt); kickAt = Math.max(0, kickAt - dt); squat = Math.max(0, squat - dt * 4); let kind = '', turn = 0;
    if (mode === 'hang') kind = 'hang'; else if (mode === 'vault') { kind = 'sit'; turn = 0.42 * side; } else if (rollAt > 0) { kind = 'roll'; turn = (calm ? 0 : -(1 - rollAt / 0.52) * Math.PI * 2) * side; } else if (kickAt > 0) { kind = 'arms'; turn = 0.3 * (kickAt / 0.42) * g.sideOf(off[0], off[1]); } else if (thin) { kind = 'arms'; turn = calm ? 0 : Math.sin(wobble * 3.1) * 0.05 + Math.sin(wobble * 7.3) * 0.02; }
    lean += (turn - lean) * (rollAt > 0 ? 1 : 1 - Math.exp(-dt * 16)); if (!kind) lean = 0; return { kind, turn: lean, squash: squat * 0.13 };
  }
  const real = step; function guarded(dt, o) { const r = real(dt, o); if (act) { act.px = player.x; act.pz = player.z; } return r; }
  /** 매달린 탈것이 움직인 만큼 함께 옮긴다 */
  function carry(dx, dy, dz) { if (!act) return; const a = act; a.x += dx; a.z += dz; a.px += dx; a.pz += dz; if (a.k !== 'climb') { a.y += dy; return; } a.y0 += dy; a.y += dy; a.top += dy; a.ex += dx; a.ez += dz; a.tx += dx; a.tz += dz; }
  const drop = () => { act = null; rollAt = kickAt = squat = 0; mode = ''; };
  return { carry, get ride() { return act?.ride || null; }, hoist, edgeFrom, free, step: guarded, land, balance, show, drop, get busy() { return !!act; }, get hush() { return hush; }, set hush(k) { hush = k; }, get lock() { return lock; }, get mode() { return act?.k || (rollAt > 0 ? 'roll' : kickAt > 0 ? 'kick' : ''); }, get kicks() { return kicks; }, debug: { edge, low, wall } };
}
