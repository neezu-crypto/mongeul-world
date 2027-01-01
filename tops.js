// 윗면: 물건의 실제 모양에서 높이를 읽어, 위에서 내려온 사람이 설 곳과 미끄러질 곳을 정한다. 땅에서 걸을 때는 하는 일이 없다
import * as THREE from './vendor/three.module.min.js';
import { NARROW, STEP } from './laws.js?v=230';
const CELL = 0.25, STEEP = 0.84 /* 40도 */, KEEP = 20000;

/** 모양을 위에서 내려다본 높이 지도. low 아래의 것(울타리, 디딤돌)은 뺀다 */
function chart(root, low, high = Infinity, box = Infinity) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), T = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  root.traverseVisible((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.visible || m.userData.t === 'line') return; const p = m.geometry.attributes.position, ix = m.geometry.index; if (!p) return; const e = M.multiplyMatrices(inv, m.matrixWorld).elements, n = p.count, v = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); v[i * 3] = e[0] * a + e[4] * b + e[8] * c + e[12]; v[i * 3 + 1] = e[1] * a + e[5] * b + e[9] * c + e[13]; v[i * 3 + 2] = e[2] * a + e[6] * b + e[10] * c + e[14]; }
    const k = ix ? ix.count : n; for (let i = 0; i + 2 < k; i += 3) { const a = (ix ? ix.getX(i) : i) * 3, b = (ix ? ix.getX(i + 1) : i + 1) * 3, c = (ix ? ix.getX(i + 2) : i + 2) * 3; if (Math.max(v[a + 1], v[b + 1], v[c + 1]) < low || Math.min(Math.abs(v[a]), Math.abs(v[b]), Math.abs(v[c])) > box || Math.min(Math.abs(v[a + 2]), Math.abs(v[b + 2]), Math.abs(v[c + 2])) > box) continue; const t = [v[a], v[a + 1], v[a + 2], v[b], v[b + 1], v[b + 2], v[c], v[c + 1], v[c + 2]]; T.push(t); x0 = Math.min(x0, t[0], t[3], t[6]); x1 = Math.max(x1, t[0], t[3], t[6]); z0 = Math.min(z0, t[2], t[5], t[8]); z1 = Math.max(z1, t[2], t[5], t[8]); }
  });
  if (!T.length) return null; const W = Math.ceil((x1 - x0) / CELL) + 1, D = Math.ceil((z1 - z0) / CELL) + 1; if (W * D > 90000) return null; const h = new Float32Array(W * D).fill(-Infinity);
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of T) {
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / CELL - 0.5)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, cx) - x0) / CELL - 0.5)), j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0) / CELL - 0.5)), j1 = Math.min(D - 1, Math.floor((Math.max(az, bz, cz) - z0) / CELL - 0.5));
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue; const y = u * ay + w * by + (1 - u - w) * cy, k = j * W + i; if (y >= low && y <= high && y > h[k]) h[k] = y; }
  }
  return { x0, z0, W, D, h };
}
const cell = (c, i, j) => (i < 0 || j < 0 || i >= c.W || j >= c.D ? -Infinity : c.h[j * c.W + i]);
/** 지도에서 읽은 높이. 이웃 칸을 이어 매끄럽게 */
function read(c, x, z) {
  const a = (x - c.x0) / CELL - 0.5, b = (z - c.z0) / CELL - 0.5, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, q = [cell(c, i, j), cell(c, i + 1, j), cell(c, i, j + 1), cell(c, i + 1, j + 1)];
  if (Math.min(...q) === -Infinity || Math.max(...q) - Math.min(...q) > 0.7) return cell(c, Math.round(a), Math.round(b)); return (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[2] * (1 - u) + q[3] * u) * w;
}

/** bodies(): 모양을 읽을 것 { root, x, z, R, low, e, guard(잡고 오를 수 없는 집. 지붕에서 미끄러지지는 않는다), o }, rides(): 움직이는 것과 늘 그대로인 구조물 { shape 모양, high, box, ride 종류, i 번호, belly 이보다 낮으면 밑으로 지나간다, sync(t) 지금 자리로 맞추기 }, solids: 네모난 장애물, around(x, z): 둥근 장애물 */
export function createTops(g) {
  const maps = new Map();
  function mapOf(b) { const now = performance.now(); const key = b.shape || b.root; let m = maps.get(key); if (!m || ((!b.fixed || !m.c) && now - m.at > KEEP && now - m.used > 3000)) maps.set(key, m = { at: now, c: chart(key, b.low, b.high, b.box) }); m.used = now; if (maps.size > 24) for (const [k, q] of maps) if (now - q.used > 60000) maps.delete(k); return m.c; }
  /** 이 자리에서 b의 윗면(세상 높이). 없으면 -Infinity */
  function on(b, x, z) { const c = mapOf(b); if (!c) return -Infinity; const r = b.root, dx = x - r.position.x, dz = z - r.position.z, k = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y), v = read(c, (dx * k - dz * s) / r.scale.x, (dx * s + dz * k) / r.scale.z); return v === -Infinity ? v : r.position.y + v * r.scale.y; }
  const near = (x, z) => { const l = g.bodies().filter((b) => b.root.visible && Math.hypot(b.x - x, b.z - z) < b.R); for (const b of g.rides()) if (Math.abs(b.x - x) < b.R && Math.abs(b.z - z) < b.R && b.root.visible) l.push(b); return l; };
  const within = (o, x, z, m = 0) => { const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; return Math.hypot(Math.max(0, Math.abs(lx) - o.hx), Math.max(0, Math.abs(lz) - o.hz)) < o.r + m; };
  const lofty = (o) => (o.lofty ??= o.top > g.heightAt(o.x, o.z) + 3);
  /** 폭이 좁은 것이면 길이 쪽(ax, az)과 가운데에서 벗어난 만큼(off) */
  function thin(o, x, z) { const w = Math.min(o.hx, o.hz) + o.r; if (w * 2 > NARROW) return {}; if (Math.abs(o.hx - o.hz) < 0.15) return { thin: true, ax: 0, az: 0, off: 0 }; const [ax, az] = o.hx > o.hz ? [o.c, -o.s] : [o.s, o.c]; return { thin: true, ax, az, off: (x - o.x) * -az + (z - o.z) * ax }; }
  /** 이 자리에 솟은 것의 꼭대기 { y, grip 잡을 수 있는가, rock, thin }. 높이를 가리지 않는다 */
  function peak(x, z) {
    let best = null; const put = (y, q) => { if (y > (best?.y ?? -Infinity)) best = { y, ...q }; };
    for (const b of near(x, z)) { const h = on(b, x, z); if (h > -Infinity) put(h, { grip: !b.e && !b.guard }); }
    for (const o of g.solids) { if (o.root || Math.abs(o.x - x) > 9 || Math.abs(o.z - z) > 9 || !within(o, x, z)) continue; const t = !!thin(o, x, z).thin; put(o.top > -90 ? o.top : 1e3, { grip: o.top > -90 && (t || !lofty(o)), thin: t }); }
    { const q = g.rails?.near(x, z); if (q) put(q.y, { grip: true, thin: true, rail: true }); }
    for (const o of g.around(x, z)) if (Math.hypot(o.x - x, o.z - z) < o.r) put(o.stand ? o.top : 1e3, { grip: !!o.stand, rock: true });
    return best;
  }
  /** 더 높은 지붕 밑에 있어도 손이 닿는 탈것의 윗면. 없으면 null */
  function ledge(x, z, most) { let y = -Infinity; for (const b of near(x, z)) if (b.ride !== undefined && !b.e) { const h = on(b, x, z); if (h <= most && h > y) y = h; } return y > -Infinity ? { y, grip: true } : null; }
  /** 처마 밑 깊숙이 들어와 있으면 머리 위 지붕의 높이. 앞이나 등 뒤가 바로 처마 끝이면 돌아 오를 수 있으니 Infinity */
  function lid(x, z, y, dx, dz) { let v = Infinity; for (const b of near(x, z)) if (b.lid) { const h = on(b, x, z); if (h > y + STEP && on(b, x - dx * 1.05, z - dz * 1.05) > -Infinity && on(b, x + dx * 1.05, z + dz * 1.05) > -Infinity) v = Math.min(v, h); } return v; }
  /** 처마 밑에 있을 때 카메라가 지붕을 뚫고 올라가지 않게: 눈에서 카메라까지 가도 되는 비율 */
  function clip(x, y, z, a, b, c) { let k = 1; for (const q of near(x, z)) if (q.lid && on(q, x, z) > y) for (let i = 1; i <= 16; i += 1) { const t = i / 16; if (t >= k) break; const h = on(q, x + (a - x) * t, z + (c - z) * t); if (h > -Infinity && y + (b - y) * t > h - 0.3) { k = Math.max(0.12, t - 1 / 16); break; } } return k; }
  /** 발밑의 윗면: 지금 높이에서 디딜 수 있는 가장 높은 것 { y, e, slick, dx, dz: 미끄러질 쪽 }. 없으면 null */
  function floor(x, z, y) {
    let best = null; const put = (h, q) => { if (h <= y + STEP && h > (best?.y ?? -Infinity)) best = { y: h, e: 0, ...q }; };
    for (const b of near(x, z)) { const h = on(b, x, z); if (h > -Infinity) put(h, { b, e: b.e || 0 }); }
    for (const o of g.solids) { if (Math.abs(o.x - x) > 9 || Math.abs(o.z - z) > 9 || o.root || !(o.top > -90) || !within(o, x, z)) continue; const t = thin(o, x, z), hi = lofty(o) && !t.thin; put(o.top, { slick: hi, o, ...(hi ? {} : t) }); }
    { const q = g.rails?.near(x, z, y + STEP); if (q) put(q.y, { thin: true, rail: true, ax: q.ax, az: q.az, off: q.off }); }
    for (const o of g.around(x, z)) if (o.stand && Math.hypot(o.x - x, o.z - z) < o.r) put(o.top, { rock: true });
    if (!best) return null; const b = best.b;
    if (b) {
      const d = 0.5, hx0 = on(b, x - d, z), hx1 = on(b, x + d, z), hz0 = on(b, x, z - d), hz1 = on(b, x, z + d), f = (a, c) => { const p = Math.max(a, best.y - 1.6), q = Math.max(c, best.y - 1.6); return (q - p) / (2 * d); }, gx = f(hx0, hx1), gz = f(hz0, hz1), s = Math.hypot(gx, gz);
      if (s > STEEP && !b.guard) { best.slick = true; best.dx = -gx / s; best.dz = -gz / s; }
    }
    if (best.o && best.slick) { const o = best.o, dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(o.hx - o.hz) > 0.3) { const [a, b2] = o.hx > o.hz ? [0, lz < 0 ? -1 : 1] : [lx < 0 ? -1 : 1, 0]; best.dx = a * o.c + b2 * o.s; best.dz = -a * o.s + b2 * o.c; } else { best.cx = o.x; best.cz = o.z; } } // 난간 위에서는 가까운 쪽으로 미끄러진다
    if (best.slick && best.dx === undefined) { const dx = x - best.cx, dz = z - best.cz, n = Math.hypot(dx, dz); best.dx = n > 0.01 ? dx / n : 1; best.dz = n > 0.01 ? dz / n : 0; }
    return best;
  }
  /** 이 높이로는 지나갈 수 없는 벽인가(지붕 위에서 더 높은 곳에 막힘) */
  const wall = (x, z, y) => near(x, z).some((b) => (b.belly === undefined || y > b.root.position.y + b.belly) && on(b, x, z) > y + STEP);
  /** 네모난 장애물 o 위를 지나고 있는가 */
  function over(o, x, z, y) { if (o.root) { const b = g.bodies().find((q) => q.root === o.root); if (b) { const h = on(b, x, z); return h > -Infinity ? y >= h - STEP : y > o.y0 + 1.6; } } return o.top > -90 && y >= o.top - STEP; }
  return { rails: g.rails, clip, /** 이 몸의 윗면 높이. 밖이면 -Infinity */ at: (b, x, z) => (b.root.visible ? on(b, x, z) : -Infinity), ledge, lid, floor, peak, wall, over, on, near, forget: (root) => maps.delete(root) };
}
