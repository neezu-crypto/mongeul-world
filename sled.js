// 썰매: 제작대에서 만들어 눈섬 언덕을 미끄러져 내려온다. 몽실이는 앞자리에 탄다. 앞이 -z, 눈에 닿는 날이 y=0
import * as THREE from './vendor/three.module.min.js';
import { SNOW, coldAt, seaEdge } from './shared.js?v=218';
import { MULTI, store } from './save.js?v=218';
import { season } from './season.js?v=218';
import { bus } from './bus.js?v=218';
const PI = Math.PI, TAU = PI * 2, KEY = 'fow:sled:v1', PUSH = 6.8, TOP = 26.8, REACH = 2.4, LIFT = 0.3, H = 1 / 120, HILL = SNOW.hill, FROM = HILL.z + 2, TO = HILL.z + HILL.len;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), turnTo = (a, b) => ((b - a + PI) % TAU + TAU) % TAU - PI;

export function createSled(g) {
  const { scene, player, kit, calm, toast, sound } = g, S = { on: false, x: 0, z: 0, dir: 0, best: 0 }, fleet = new Map(), post = (o) => (MULTI ? g.post(o) : true);
  let here = false, v = 0, lx = null, lz = 0, ringAt = -9, saveAt = 0, clock = 0, run = null, wasZ = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { if (Number.isFinite(s.best) && s.best > 3) S.best = s.best; if ([s.x, s.z, s.dir].every(Number.isFinite) && coldAt(s.x, s.z) > 0.3 && seaEdge(s.x, s.z) > 0) { Object.assign(S, { x: s.x, z: s.z, dir: s.dir }); here = true; } } } catch (_) { /* 썰매 없음 */ }
  const save = () => store(KEY, JSON.stringify({ ...(S.best ? { best: +S.best.toFixed(2) } : {}), ...(here ? { x: +S.x.toFixed(2), z: +S.z.toFixed(2), dir: +turnTo(0, S.dir).toFixed(3) } : {}) }));

  // ───────── 모양 ─────────
  function build() {
    const root = new THREE.Group(), WOOD = 0xe0aa76, DARK = 0xa5714a, RED = 0xe2574f, bell = season.xmas; root.add(kit.piece((b) => {
      for (const s of [-1, 1]) { const x = s * 0.33; b.log(0, [x, 0.05, 0.85], [x, 0.05, -0.62], 0.035, { n: 7, color: DARK }); b.log(0, [x, 0.05, -0.62], [x, 0.16, -0.88], 0.034, { n: 7, color: DARK }); b.log(0, [x, 0.16, -0.88], [x, 0.38, -0.94], 0.032, { n: 7, color: DARK }); for (const z of [-0.45, 0.15, 0.7]) b.log(0, [x, 0.05, z], [x * 0.88, 0.26, z], 0.028, { n: 6, color: WOOD }); }
      for (let i = -1; i < 2; i += 1) b.box(0, 'plank', [0.2, 0.045, 1.42], { at: [i * 0.215, 0.29, 0.1], color: WOOD }); b.log(0, [-0.36, 0.38, -0.94], [0.36, 0.38, -0.94], 0.03, { n: 7, color: RED });
      for (const s of [-1, 1]) b.log(0, [s * 0.3, 0.38, -0.92], [s * 0.14, 0.62, -0.1], 0.013, { n: 5, color: 0xf3e2c0 }); b.box(0, 'plain', [0.56, 0.05, 0.5], { at: [0, 0.33, 0.34], color: 0x7fb8d8, line: false });
      if (bell) { for (const s of [-1, 1]) { b.put(0, 'plain', new THREE.SphereGeometry(0.065, 9, 7), { at: [s * 0.22, 0.45, -0.95], color: 0xf6cf6a }); b.put(0, 'plain', new THREE.ConeGeometry(0.1, 0.2, 4), { at: [s * 0.1, 0.5, -0.95], rot: [0, 0, s * PI / 2], scale: [1, 1, 0.5], color: RED }); } b.put(0, 'plain', new THREE.SphereGeometry(0.05, 8, 6), { at: [0, 0.5, -0.96], color: RED }); }
    })); root.rotation.order = 'YXZ'; root.visible = false; scene.add(root); return { root, tilt: 0 };
  }
  let mine = null; const N = 12, shade = new THREE.InstancedMesh(g.flat, g.shadeMat, N); shade.frustumCulled = false; shade.renderOrder = 1; shade.count = 0; scene.add(shade); let shades = 0;
  function pose(M, x, y, z, dir, sp, w, dt) {
    const c = g.camera.position; M.root.visible = Math.hypot(x - c.x, z - c.z) < g.far() + 4; if (!M.root.visible) return; const s = Math.sin(dir), k = Math.cos(dir), a = g.groundAt(x - s * 0.7, z - k * 0.7), b = g.groundAt(x + s * 0.7, z + k * 0.7);
    M.root.position.set(x, Math.abs(y - (a + b) / 2) < 0.5 ? (a + b) / 2 : y, z); M.root.rotation.y = dir; M.root.rotation.x = Math.abs(a - b) < 1.6 ? Math.atan2(a - b, 1.4) : 0; M.tilt += (cl(w * sp * 0.005, -0.2, 0.2) * (calm ? 0.4 : 1) - M.tilt) * (1 - Math.exp(-dt * 8)); M.root.rotation.z = M.tilt; if (shades < N) { shade.setMatrixAt(shades, g.layFlat(x, z, 0.85, M.root.position.y)); shades += 1; }
  }

  // ───────── 타기·내리기 ─────────
  const near = () => here && !S.on && Math.hypot(S.x - player.x, S.z - player.z) < REACH && Math.abs(g.groundAt(S.x, S.z) - player.y) < 1.4, snowy = (x, z) => coldAt(x, z) > 0.5 && g.groundAt(x, z) > g.waterY + 0.2;
  const spot = () => ({ x: +S.x.toFixed(2), z: +S.z.toFixed(2), d: +turnTo(0, S.dir).toFixed(3) });
  function board(fromBag) {
    if (S.on || g.tied() || !g.may('boat')) return false; if (g.high()) { toast('땅에 내려간 뒤에 탈 수 있어요'); return false; } if (fromBag) { if (!snowy(player.x, player.z)) { toast('썰매는 눈섬의 눈밭에서 탈 수 있어요'); return false; } if (!here && !g.take('sled')) return false; S.dir = player.yaw; } else if (!near()) return false; else { player.x = S.x; player.z = S.z; player.y = g.groundAt(S.x, S.z); }
    here = true; S.on = true; S.x = player.x; S.z = wasZ = player.z; v = 0; lx = null; run = null; save(); g.boarded(true); post({ a: 'on' }); sound.sled('mount'); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } toast(m ? `🛷 ${m.name}도 앞자리에 탔어요! 언덕 위에서 W로 밀어 출발해요` : '🛷 언덕 위에서 W로 밀어 출발해요 · A·D 방향 · S 멈추기', 4600); return true;
  }
  function leave(quiet) { if (!S.on) return false; S.on = false; v = 0; run = null; sound.sledRoll(0); save(); post({ a: 'set', ...spot() }); g.boarded(false); if (quiet) return true;
    const m = g.pal(); for (const s of [-1, 1]) { const x = S.x + Math.cos(S.dir) * 0.85 * s, z = S.z - Math.sin(S.dir) * 0.85 * s, c = g.collide(x, z, 0.4); if (c.x === x && c.z === z) { player.x = x; player.z = z; player.y = g.groundAt(x, z); break; } } if (m) m.move(player); return true; }
  function pack() { if (!near()) return false; if (!g.canHold('sled')) { toast('가방에 빈 칸이 하나 필요해요'); return false; } g.hold('sled', false); here = false; save(); post({ a: 'pack' }); sound.wood('place'); toast('🛷 썰매를 가방에 넣었어요'); return true; }
  function ring() { if (!S.on || !season.xmas || clock - ringAt < 0.6) return; ringAt = clock; sound.sled('bell'); post({ a: 'ring' }); const m = g.pal(); if (m) m.act('happy', 0.8); }

  // ───────── 미끄러지기: 고른 간격으로 나눠 셈해, 주사율이 달라도 같은 빠르기로 내려간다 ─────────
  const out = { vx: 0, vz: 0, w: 0 }; let rest = 0;
  function step(dt, mx, mz, on) {
    if (dt <= 0) return out; if (lx !== null) v = Math.min(v, Math.hypot(player.x - lx, player.z - lz) / out.dt + 0.4 + v * 0.06); lx = player.x; lz = player.z; out.dt = dt;
    const d = on ? turnTo(S.dir, Math.atan2(-mx, -mz)) : 0, back = on && Math.abs(d) > 2.1, /* 2배 빠르기: 힘은 모두 4배, 도는 빠르기는 2배라 지나는 길과 멈추는 자리는 예전과 같다 */ sx = Math.sin(S.dir), sz = Math.cos(S.dir), slope = cl((g.groundAt(player.x + sx * 0.7, player.z + sz * 0.7) - g.groundAt(player.x - sx * 0.7, player.z - sz * 0.7)) / 1.4, -0.6, 0.6), bare = coldAt(player.x, player.z) < 0.5;
    let w = back ? (v < 1.2 ? cl(d * 3, -1, 1) * 3.6 : 0) : cl(d * 3, -1, 1) * (4.8 / (1 + v * 0.05)); if (Math.abs(w * dt) > Math.abs(d)) w = d / dt; S.dir += w * dt; out.w = w;
    rest += dt; while (rest >= H) { rest -= H; let a = slope * 39.2 - 0.012 * v * v - Math.abs(w) * v * 0.12; if (on && !back && v < PUSH) a += 14.4 * Math.max(0, Math.cos(d)); if (back) a -= 28; if (bare) a -= 48; const rub = 1.68 * H; v += a * H; v = v > rub ? v - rub : 0; if (v > TOP) v = TOP; }
    out.vx = -Math.sin(S.dir) * v; out.vz = -Math.cos(S.dir) * v; return out;
  }
  /** 출발 깃발에서 도착 깃발까지. 내 최고 기록만 남긴다 */
  function race(t) { const z = player.z, side = Math.abs(player.x - HILL.x); if (wasZ < FROM && z >= FROM && side < 3.7) { run = t; toast('🏁 출발! 아래 깃발까지 달려요', 1800); sound.ui?.('tick'); } if (run !== null && (side > 9 || z < FROM - 2)) run = null; if (run !== null && wasZ < TO && z >= TO) { const s = t - run - (z - TO) / Math.max(1, v); run = null; if (side < 3.9) { const first = !S.best, best = first || s < S.best; if (best) { S.best = s; save(); } sound.chime(best); toast(best && !first ? `🛷 ${s.toFixed(1)}초! 내 최고 기록이에요` : `🛷 ${s.toFixed(1)}초에 내려왔어요${first ? '' : ` · 내 최고 ${S.best.toFixed(1)}초`}`, 4200); g.cheer(); } } wasZ = z; }
  const api = {
    /** 갑자기 바뀐 빠르기 가운데 바퀴가 구르는 쪽만 잃는다 */ jolt(dx, dz) { v = Math.max(0, v - Math.max(0, dx * Math.sin(S.dir) + dz * Math.cos(S.dir))); lx = null; }, S, step, board, leave, pack, ring, save, fleet, get on() { return S.on; }, get here() { return here; }, get speed() { return v; }, close: near, lift: LIFT,
    opts: () => (g.count('sled') && !S.on && !g.tied() && !g.high() && snowy(player.x, player.z) ? [['🛷', '썰매 타기', () => board(true)]] : []), menu: () => ({ title: '🛷 내 썰매', note: S.best ? `내 최고 기록 ${S.best.toFixed(1)}초` : '', opts: [['🛷', '타기', () => board()], ['🎒', '가방에 넣기', () => pack()]] }), marks: () => (here && !S.on ? [{ icon: '🛷', x: S.x, z: S.z }] : []),
    basket: () => { const q = mine?.root; return { x: player.x - Math.sin(S.dir) * 0.52, y: (q ? q.position.y + Math.sin(q.rotation.x) * 0.52 : player.y) + 0.34, z: player.z - Math.cos(S.dir) * 0.52 }; },
    crew: {
      host() { if (!here) return; post({ a: 'set', ...spot() }); if (S.on) post({ a: 'on' }); },
      got(m, me) {
        if (m.id === me) { if (m.no) { if (S.on) leave(); toast(m.no === 'role' ? '지금은 썰매를 탈 권한이 없어요' : '잠시 뒤에 다시 해 주세요'); } return; } let b = fleet.get(m.id); if (m.gone) { if (b) { scene.remove(b.M.root); fleet.delete(m.id); } return; }
        if (m.ring) { if (b) bus.hear(b.x, b.z, () => sound.sled('bell'), 36); return; } if (!b) { b = { id: m.id, M: build(), v: 0, w: 0 }; fleet.set(m.id, b); } Object.assign(b, { x: m.x, z: m.z, dir: m.d, on: m.on });
      },
      clear() { for (const b of fleet.values()) scene.remove(b.M.root); fleet.clear(); }, riding: (id) => !!fleet.get(id)?.on,
      palOf(id) { const b = fleet.get(id); return b?.on ? [b.x - Math.sin(b.dir) * 0.52, b.M.root.position.y + 0.34, b.z - Math.cos(b.dir) * 0.52] : null; },
    },
    update(t, dt) {
      clock = t; shades = 0; if (S.on && g.aside()) leave(true); if (S.on) { S.x = player.x; S.z = player.z; if (t > saveAt) { saveAt = t + 4; save(); } race(t); sound.sledRoll(v); if (coldAt(S.x, S.z) < 0.5 && v < 0.4) { leave(); toast('눈밭이 끝나서 썰매에서 내렸어요'); } }
      if (here) { mine ||= build(); pose(mine, S.x, S.on ? player.y : g.groundAt(S.x, S.z), S.z, S.dir, S.on ? v : 0, S.on ? out.w : 0, dt); } else if (mine) mine.root.visible = false;
      for (const b of fleet.values()) { const q = g.folk(b.id); if (!q || q.far || (b.on && q.hid)) { b.M.root.visible = false; continue; } let sp = 0, w = 0; if (b.on && q.x !== undefined) { const x = b.x, z = b.z, d = turnTo(b.dir, q.h + PI), close = Math.hypot(q.x - x, q.z - z) < 4; b.x = q.x; b.z = q.z; const r = close ? d * (1 - Math.exp(-dt * 10)) : d; b.dir += r; if (dt > 0 && close) { b.v += (Math.hypot(b.x - x, b.z - z) / dt - b.v) * (1 - Math.exp(-dt * 8)); b.w += (r / dt - b.w) * (1 - Math.exp(-dt * 8)); } sp = b.v; w = b.w; }
        pose(b.M, b.x, b.on ? q.y - LIFT : g.groundAt(b.x, b.z), b.z, b.dir, sp, w, dt); }
      shade.count = shades; if (shades) shade.instanceMatrix.needsUpdate = true;
    },
  };
  return api;
}
