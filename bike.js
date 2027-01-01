// 자전거: 제작대에서 만들어 땅 위를 달린다. 몽실이는 앞 바구니에 탄다. 앞이 -z, 바퀴가 닿는 땅이 y=0
import { seaEdge } from './shared.js?v=229';
import * as THREE from './vendor/three.module.min.js';
import { MULTI, store } from './save.js?v=229';
import { bus } from './bus.js?v=229';
const PI = Math.PI, TAU = PI * 2, KEY = 'fow:bike:v1', RIM = 0.36, AXLE = 0.58, V = 7.8, FAST = 11.4, REACH = 2.6, LIFT = 0.24;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, turnTo = (a, b) => ((b - a + PI) % TAU + TAU) % TAU - PI;

export function createBike(g) {
  const { scene, player, kit, calm, toast, sound } = g, S = { on: false, x: 0, z: 0, dir: 0 }, fleet = new Map(), post = (o) => (MULTI ? g.post(o) : true);
  let here = false, v = 0, lx = null, lz = 0, ringAt = -9, saveAt = 0, clock = 0, roll = 0, bump = 0, brakeAt = -9, soil = '', soilAt = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && [s.x, s.z, s.dir].every(Number.isFinite) && seaEdge(s.x, s.z) > 0) { Object.assign(S, { x: s.x, z: s.z, dir: s.dir }); here = true; } } catch (_) { /* 자전거 없음 */ }
  let lent = null, held = false; // lent: 빌려 타는 동안의 내 자전거 자리 { here, x, z, dir }
  const save = () => { if (lent) return; const [x, z] = rest(); store(KEY, JSON.stringify(here ? { x: +x.toFixed(2), z: +z.toFixed(2), dir: +turnTo(0, S.dir).toFixed(3) } : null)); }; // 타는 중에 나가면 그 자리에 세워 둔다

  // ───────── 모양 ─────────
  const WOOD = 0xe0aa76, DARK = 0x6b5348, RED = 0xe8937c, wheelPiece = () => kit.piece((b) => {
    b.put(0, 'plain', new THREE.TorusGeometry(RIM - 0.035, 0.045, 7, 22), { rot: [0, PI / 2, 0], color: DARK }); b.put(0, 'plain', new THREE.TorusGeometry(RIM - 0.095, 0.022, 5, 20), { rot: [0, PI / 2, 0], color: 0xf0cf9e, line: false });
    for (let i = 0; i < 4; i += 1) { const a = i / 4 * PI, y = Math.sin(a) * (RIM - 0.1), z = Math.cos(a) * (RIM - 0.1); b.log(0, [0, -y, -z], [0, y, z], 0.014, { n: 5, color: 0xf0cf9e }); } b.log(0, [-0.06, 0, 0], [0.06, 0, 0], 0.05, { n: 8, color: RED });
  });
  function build() {
    const root = new THREE.Group(), lean = new THREE.Group(), fork = new THREE.Group(), rear = wheelPiece(), front = wheelPiece(), feet = kit.piece((b) => { b.log(0, [-0.13, 0, 0], [0.13, 0, 0], 0.03, { n: 6, color: DARK }); for (const s of [-1, 1]) { b.log(0, [s * 0.1, 0, 0], [s * 0.1, s * 0.16, 0], 0.022, { n: 5, color: DARK }); b.box(0, 'plank', [0.13, 0.035, 0.1], { at: [s * 0.18, s * 0.16, 0], color: WOOD }); } });
    lean.add(kit.piece((b) => {
      const seat = [0, 0.8, 0.27], crank = [0, 0.36, 0.1], neck = [0, 0.78, -0.36]; b.log(0, crank, seat, 0.036, { n: 7, color: WOOD }); b.log(0, neck, [0, 0.7, 0.24], 0.036, { n: 7, color: RED }); b.log(0, neck, crank, 0.04, { n: 7, color: WOOD });
      for (const s of [-1, 1]) { b.log(0, [s * 0.075, 0.36, 0.1], [s * 0.075, RIM, AXLE], 0.022, { n: 6, color: WOOD }); b.log(0, [s * 0.05, 0.7, 0.24], [s * 0.075, RIM, AXLE], 0.02, { n: 6, color: WOOD }); }
      b.put(0, 'plain', new THREE.SphereGeometry(0.15, 10, 7), { at: [0, 0.86, 0.29], scale: [0.85, 0.42, 1.2], color: 0xa5714a }); b.box(0, 'plank', [0.17, 0.028, 0.36], { at: [0, 0.75, 0.62], color: WOOD }); b.log(0, [0, 0.36, 0.2], [-0.16, 0.05, 0.32], 0.018, { n: 5, color: DARK });
    }));
    fork.position.set(0, 0, -0.4); fork.add(kit.piece((b) => {
      const z = -AXLE + 0.4; for (const s of [-1, 1]) { b.log(0, [s * 0.075, RIM, z], [s * 0.06, 0.8, 0.02], 0.024, { n: 6, color: RED }); b.log(0, [0, 0.98, 0.04], [s * 0.3, 1.02, 0.12], 0.024, { n: 6, color: WOOD }); b.log(0, [s * 0.27, 1.015, 0.11], [s * 0.39, 1.035, 0.17], 0.036, { n: 7, color: 0x86c9bd }); } b.log(0, [0, 0.74, 0.02], [0, 1.0, 0.05], 0.034, { n: 7, color: RED });
      for (const [w, h, d, x, y, zz] of [[0.44, 0.03, 0.32, 0, 0.72, -0.24], [0.46, 0.2, 0.03, 0, 0.83, -0.4], [0.46, 0.2, 0.03, 0, 0.83, -0.08], [0.03, 0.2, 0.32, 0.22, 0.83, -0.24], [0.03, 0.2, 0.32, -0.22, 0.83, -0.24]]) b.box(0, 'plank', [w, h, d], { at: [x, y, zz], color: 0xf0cf9e, t: 2.4 });
      b.put(0, 'plain', new THREE.SphereGeometry(0.045, 8, 6), { at: [0.17, 1.05, 0.05], color: 0xf3d679 });
    })); front.position.set(0, RIM, -AXLE + 0.4); fork.add(front); rear.position.set(0, RIM, AXLE); feet.position.set(0, 0.36, 0.1); lean.add(fork, rear, feet); root.add(lean); root.rotation.order = 'YXZ'; root.visible = false; scene.add(root); return { root, lean, fork, rear, front, feet, spin: 0, tilt: 0, steer: 0, nose: 0 };
  }
  let mine = null; const N = 12, shade = new THREE.InstancedMesh(g.flat, g.shadeMat, N); shade.frustumCulled = false; shade.renderOrder = 1; shade.count = 0; scene.add(shade); let shades = 0;
  /** 한 대를 땅에 맞춰 그린다. sp: 앞으로 가는 빠르기, w: 도는 빠르기 */
  function pose(M, x, y, z, dir, on, sp, w, dt, vy = 0) {
    const c = g.camera.position, far = g.far() + 4; M.root.visible = Math.hypot(x - c.x, z - c.z) < far; if (!M.root.visible) return; const s = Math.sin(dir), k = Math.cos(dir), a = floorAt(x - s * AXLE, z - k * AXLE, y), b = floorAt(x + s * AXLE, z + k * AXLE, y), e = 1 - Math.exp(-dt * 9);
    const mid = (a + b) / 2, d = y - mid, up = d < 0 ? (d > -0.4 ? 0 : 1) : ss(0.14, 0.5, d), lay = Math.abs(a - b) < 1.4 ? Math.atan2(a - b, AXLE * 2) : 0; M.air = up > 0.02 ? 0.3 : Math.max(0, (M.air || 0) - dt); /* 폴짝 뛰면 앞바퀴를 살짝 들었다가 내려앉는다 */
    const nose = lay * (1 - up) + cl(vy * 0.035, -0.16, 0.2) * up * (calm ? 0.4 : 1); M.nose = M.air > 0 ? M.nose + (nose - M.nose) * (1 - Math.exp(-dt * 15)) : nose; M.root.position.set(x, mid + d * up, z); M.root.rotation.y = dir; M.root.rotation.x = M.nose; M.spin -= sp * dt / RIM; M.front.rotation.x = M.rear.rotation.x = M.spin; if (sp > 0.6 && !M.free) M.feet.rotation.x = M.spin * 0.45;
    M.tilt += ((on ? cl(w * Math.min(1, sp / 7) * 0.16, -0.24, 0.24) * (calm ? 0.4 : 1) : 0.13) - M.tilt) * e; M.steer += ((on ? cl(w * 0.22, -0.5, 0.5) : 0.42) - M.steer) * e; M.lean.rotation.z = M.tilt; M.fork.rotation.y = M.steer; if (shades < N) { shade.setMatrixAt(shades, g.layFlat(x, z, 0.8, M.root.position.y)); shades += 1; }
  }

  // ───────── 타기·내리기 ─────────
  const near = () => here && !S.on && Math.hypot(S.x - player.x, S.z - player.z) < REACH && Math.abs(g.groundAt(S.x, S.z) - player.y) < 1.4;
  const land = (x, z) => g.groundAt(x, z) > g.waterY - 0.3;
  /** 바퀴 밑의 바닥. 지붕이나 바위 위에서는 그 윗면이다 */
  function floorAt(x, z, y) { const h = g.groundAt(x, z); return y - h > 0.5 ? Math.max(h, g.below(x, z, y + 0.2, true).y) : h; }
  /** 다시 찾을 수 있는 자리: 높은 데나 물 위라면 마지막으로 디딘 땅 */
  const rest = () => { if (!S.on || (!g.high() && land(S.x, S.z))) return [S.x, S.z]; return g.last(); };
  function board(fromBag) {
    if (S.on || g.tied() || !g.may('boat')) return false; if (fromBag) { if (!g.high() && !land(player.x, player.z)) { toast('물 밖에서 탈 수 있어요'); return false; } if (!here && !g.take('bike')) return false; S.dir = player.yaw; } // 다른 곳에 세워 둔 것이 있으면 그것과 바꿔 탄다(가방 속 대수는 그대로)
    else if (!near()) return false; else { player.x = S.x; player.z = S.z; player.y = g.groundAt(S.x, S.z); }
    here = true; S.on = true; S.x = player.x; S.z = player.z; v = 0; lx = null; save(); g.boarded(true); post({ a: 'on' }); sound.bike('mount'); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } toast(m ? `🚲 ${m.name} 바구니에 쏙! WASD로 달리고 Shift로 쌩쌩, 스페이스로 폴짝, R로 따르릉` : '🚲 WASD로 달려요 · Shift 더 빨리 · 스페이스 폴짝 · R 따르릉', 4600); return true;
  }
  /** 경주에 나갈 때 빌려 타기. 세워 둔 내 자전거는 그 자리에 그대로 있다 */
  function lend() { if (S.on) return true; if (g.tied() || g.high() || !g.may('boat') || !land(player.x, player.z)) return false; if (g.count('bike') || near()) return near() ? board() : board(true); lent = { here, x: S.x, z: S.z, dir: S.dir }; S.dir = player.yaw; here = S.on = true; S.x = player.x; S.z = player.z; v = 0; lx = null; g.boarded(true); if (lent.here) post({ a: 'pack' }); post({ a: 'on' }); sound.bike('mount'); return true; }
  function giveBack() { const q = lent; lent = null; here = q.here; S.x = q.x; S.z = q.z; S.dir = q.dir; post({ a: 'pack' }); if (here) post({ a: 'set', x: +S.x.toFixed(2), z: +S.z.toFixed(2), d: +turnTo(0, S.dir).toFixed(3) }); }
  /** 내려서 그 자리에 세워 둔다 */
  function leave(quiet) { if (!S.on) return false; held = false; if (lent) { S.on = false; v = 0; sound.bikeRoll(0); giveBack(); g.boarded(false); if (!quiet) { sound.bike('stand'); toast('🚲 빌린 자전거를 돌려줬어요'); const m = g.pal(); if (m) m.move(player); } return true; } if (g.high() || !land(S.x, S.z)) return fold(quiet); S.on = false; if (v > 4) sound.bike('brake'); v = 0; sound.bikeRoll(0); save(); post({ a: 'set', x: +S.x.toFixed(2), z: +S.z.toFixed(2), d: +turnTo(0, S.dir).toFixed(3) }); g.boarded(false); if (quiet) return true;
    const m = g.pal(); for (const s of [-1, 1]) { const x = S.x + Math.cos(S.dir) * 0.75 * s, z = S.z - Math.sin(S.dir) * 0.75 * s, c = g.collide(x, z, 0.4); if (c.x === x && c.z === z && land(x, z)) { player.x = x; player.z = z; player.y = g.groundAt(x, z); break; } } if (m) m.move(player); sound.bike('stand'); return true; }
  /** 지붕 위나 물에서는 세워 둘 데가 없어 접어서 가방에 넣는다. 가방이 가득 찼으면 마지막으로 디딘 땅에 세워 둔다 */
  function fold(quiet) {
    const [x, z] = g.last(), kept = g.canHold('bike') && g.hold('bike', false); S.on = false; v = 0; sound.bikeRoll(0); here = !kept; if (here) { S.x = x; S.z = z; } save(); post({ a: 'pack' }); if (here) post({ a: 'set', x: +x.toFixed(2), z: +z.toFixed(2), d: +turnTo(0, S.dir).toFixed(3) });
    g.boarded(false); if (!quiet) { const m = g.pal(); if (m) m.move(player); sound.wood('place'); toast(kept ? '🚲 자전거를 접어 가방에 넣었어요' : '🎒 가방이 가득 차서 자전거는 아래 땅에 세워 두었어요', 3600); } return true;
  }
  function pack() { if (!near()) return false; if (!g.canHold('bike')) { toast('가방에 빈 칸이 하나 필요해요'); return false; } g.hold('bike', false); here = false; save(); post({ a: 'pack' }); sound.wood('place'); toast('🚲 자전거를 접어 가방에 넣었어요'); return true; }
  function ring() { if (!S.on || clock - ringAt < 0.6) return; ringAt = clock; sound.bike('bell'); post({ a: 'ring' }); const m = g.pal(); if (m) m.act('happy', 0.8); }

  /** 난간이나 공중에서 꺼내 타고 그대로 달려 나간다. dir: 나아갈 쪽, go: 빠르기 */
  function dash(dir, go) { if (!board(true)) return false; S.dir = dir; v = cl(go, 3, FAST); lx = null; return true; }

  /** 폴짝: 빠를수록 조금 더 높이. 뛰어오르는 빠르기를 돌려준다. 출발을 기다릴 때는 뛰지 않는다 */
  function hop() { if (!S.on || held) return 0; sound.jump('up'); const m = g.pal(); if (m) m.act('happy', 0.5); return 4.5 + 1.1 * cl(v / FAST); }

  // ───────── 달리기 ─────────
  const out = { vx: 0, vz: 0, w: 0 };
  function step(dt, mx, mz, on, fast) {
    if (held) { on = false; v = 0; } if (dt <= 0) return out; if (lx !== null) v = Math.min(v, Math.hypot(player.x - lx, player.z - lz) / out.dt + 0.5 + v * 0.08); lx = player.x; lz = player.z; out.dt = dt; // 무언가에 막히면 바퀴도 느려진다
    const sx = -Math.sin(S.dir), sz = -Math.cos(S.dir), up = player.onGround ? cl((floorAt(player.x + sx * 0.6, player.z + sz * 0.6, player.y) - floorAt(player.x - sx * 0.6, player.z - sz * 0.6, player.y)) / 1.2, -0.5, 0.8) : 0; let want = 0, w = 0, ease = 0.85;
    if (on) { const d = turnTo(S.dir, Math.atan2(-mx, -mz)), stop = Math.abs(d) > 2.3 && v > 2.5; if (stop && v > 4 && clock - brakeAt > 1.2) { brakeAt = clock; sound.bike('brake'); } w = cl(d * 5, -1, 1) * (4.6 / (1 + v * 0.13)); want = stop ? 0 : (fast ? FAST : V) * Math.max(0.22, Math.cos(d * 0.75)) * cl(1 - up * 0.75, 0.5, 1.13); ease = stop ? 3.2 : want < v ? 2 : 1.5; if (Math.abs(w * dt) > Math.abs(d)) w = d / dt; } // 뒤로 당기면 먼저 멈춘 다음 돌아선다
    v += (want - v) * (1 - Math.exp(-dt * ease)); if (!on && v < 0.35) v = 0; S.dir += w * dt; out.w = w; out.pedal = on && want > v * 0.8; out.vx = -Math.sin(S.dir) * v; out.vz = -Math.cos(S.dir) * v; return out;
  }
  const api = {
    /** 갑자기 바뀐 빠르기 가운데 바퀴가 구르는 쪽만 잃는다 */ jolt(dx, dz) { v = Math.max(0, v - Math.max(0, dx * Math.sin(S.dir) + dz * Math.cos(S.dir))); lx = null; }, S, step, board, dash, /** 가방이나 밖에 내 자전거가 있는가 */ get has() { return here || g.count('bike') > 0; }, lend, hold: (k) => { held = k; }, get lent() { return !!lent; }, get own() { return here || g.count('bike') > 0; }, leave, pack, ring, hop, save, fleet, get on() { return S.on; }, get here() { return here; }, get speed() { return v; }, close: near, lift: LIFT,
    opts: () => (g.count('bike') && !S.on && !g.tied() && (g.high() || land(player.x, player.z)) ? [['🚲', '자전거 타기', () => board(true)]] : []), menu: () => ({ title: '🚲 내 자전거', note: '', opts: [['🚲', '타기', () => board()], ['🎒', '가방에 넣기', () => pack()]] }), marks: () => (lent?.here ? [{ icon: '🚲', x: lent.x, z: lent.z }] : here && !S.on ? [{ icon: '🚲', x: S.x, z: S.z }] : []),
    basket: () => { const q = mine?.root.position, y = q ? q.y : player.y, s = Math.sin(S.dir), c = Math.cos(S.dir), up = mine ? Math.sin(mine.root.rotation.x) * 0.64 : 0; return { x: player.x - s * 0.64, y: y + 0.76 + up, z: player.z - c * 0.64 }; },
    crew: {
      host() { if (!here) return; post({ a: 'set', x: +S.x.toFixed(2), z: +S.z.toFixed(2), d: +turnTo(0, S.dir).toFixed(3) }); if (S.on) post({ a: 'on' }); },
      got(m, me) {
        if (m.id === me) { if (m.no) { if (S.on) leave(); toast(m.no === 'role' ? '지금은 자전거를 탈 권한이 없어요' : '잠시 뒤에 다시 해 주세요'); } return; } let b = fleet.get(m.id); if (m.gone) { if (b) { scene.remove(b.M.root); fleet.delete(m.id); } return; }
        if (m.ring) { if (b && Math.hypot(b.x - player.x, b.z - player.z) < 40) bus.hear(b.x, b.z, () => sound.bike('bell'), 36); return; } if (!b) { b = { id: m.id, M: build(), v: 0, w: 0 }; fleet.set(m.id, b); } Object.assign(b, { x: m.x, z: m.z, dir: m.d, on: m.on });
      },
      clear() { for (const b of fleet.values()) scene.remove(b.M.root); fleet.clear(); }, riding: (id) => !!fleet.get(id)?.on,
      palOf(id) { const b = fleet.get(id); return b?.on ? [b.x - Math.sin(b.dir) * 0.64, b.M.root.position.y + 0.76, b.z - Math.cos(b.dir) * 0.64] : null; },
    },
    update(t, dt) {
      clock = t; shades = 0; if (S.on && g.aside()) leave(true); if (S.on) { S.x = player.x; S.z = player.z; if (t > saveAt) { saveAt = t + 4; save(); }
        if (t > soilAt) { soilAt = t + 0.15; soil = g.ground(); } sound.bikeRoll(v, soil); if (!player.onGround) sound.bikeRoll(0); if (soil === 'wood' && player.onGround) { bump += v * dt; if (bump > 1.5) { bump = 0; sound.bike('rattle'); } } roll += v * dt; if (roll > (out.pedal ? 2.6 : 0.42)) { roll = 0; if (v > 1) sound.bike(out.pedal ? 'pedal' : 'tick'); } }
      if (here) { mine ||= build(); mine.free = !out.pedal; pose(mine, S.x, S.on ? player.y : g.groundAt(S.x, S.z), S.z, S.dir, S.on, S.on ? v : 0, S.on ? out.w : 0, dt, S.on && !player.onGround ? player.vy : 0); } else if (mine) mine.root.visible = false;
      for (const b of fleet.values()) { const q = g.folk(b.id); if (!q || q.far) { b.M.root.visible = false; continue; } let sp = 0, w = 0; if (b.on && q.x !== undefined) { if (q.hid) { b.M.root.visible = false; continue; } const x = b.x, z = b.z, d = turnTo(b.dir, q.h + PI), near2 = Math.hypot(q.x - x, q.z - z) < 4; b.x = q.x; b.z = q.z; const r = near2 ? d * (1 - Math.exp(-dt * 10)) : d; b.dir += r; if (dt > 0 && near2) { b.v += (Math.hypot(b.x - x, b.z - z) / dt - b.v) * (1 - Math.exp(-dt * 8)); b.w += (r / dt - b.w) * (1 - Math.exp(-dt * 8)); } sp = b.v; w = b.w; b.roll = (b.roll || 0) + sp * dt; if (b.roll > 2.6) { b.roll = 0; if (sp > 1 && Math.hypot(b.x - player.x, b.z - player.z) < 14) bus.hear(b.x, b.z, () => sound.bike('pedal'), 14); } }
        pose(b.M, b.x, b.on ? q.y - LIFT : g.groundAt(b.x, b.z), b.z, b.dir, b.on, sp, w, dt); }
      shade.count = shades; if (shades) shade.instanceMatrix.needsUpdate = true;
    },
  };
  return api;
}
