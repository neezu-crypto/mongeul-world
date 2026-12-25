// 나무 흔들기·기대어 쉬기, 그네, 솔방울 풍경, 몽실이 집. wood.js의 그림판과 조각 효과를 빌려 쓴다.
import { bus } from './bus.js?v=194';
const TREE = ['참나무', '참나무', '벚나무', '소나무', '단풍나무', '은행나무'];
export function createPlay(k) {
  const { g, S, pool, set, toCam, texOf, burst, setTree, actor, of, dist, R, save, busy } = k, { THREE, player, sound, toast, calm } = g, FROM = 'vec3 p = ipos + right * position.x * sx + vec3(0.0, 1.0, 0.0) * position.y * sy;';
  const shaped = (m, code, extra = '') => { if (!m.material.vertexShader.includes(FROM)) throw new Error('그림판 셰이더가 바뀌었어요'); m.material.vertexShader = `${extra}\n${m.material.vertexShader.replace(FROM, code)}`; return m; };

  // ── 나무 흔들기: 나무마다 하루 한 번쯤 열매가 떨어진다
  let W = null; const nuts = { acorn: pool(texOf('acorn'), 24), cone: pool(texOf('cone'), 24) }, fallen = [];
  const rested = (tr) => S.days - (S.shaken[tr.id] ?? -9) > 0.6;
  function shake(tr) {
    if (!tr || W || busy() || S.felled[tr.id] !== undefined || !g.may('cut')) return false; bus.event('rustle', { i: tr.id }); W = { tr, t: 0, n: 0 }; g.busy(); actor.material.uniforms.uMap.value = tr.mesh.material.uniforms.uMap.value; actor.material.uniforms.uPivot.value = 0; setTree(tr, 0); tr.ob.r = tr.r; actor.visible = true; sway(0); return true;
  }
  const LEAF = ['leaf', 'leaf', 'petal', 'needle', 'red', 'gold'];
  function sway(dt) {
    const { tr } = W; W.t += dt; const k1 = W.t / 1.7, a = Math.sin(W.t * 15) * Math.sin(Math.min(1, k1) * 3.1416) ** 0.7 * (calm ? 0.012 : 0.042); set(actor, 0, tr.x, tr.h - 0.05, tr.z, tr.s * tr.aspect, tr.s); actor.instanceMatrix.needsUpdate = true; actor.material.uniforms.uRot.value = a;
    if (W.n < 5 && W.t > 0.1 + W.n * 0.28) { W.n += 1; sound.wood('rustle'); burst(LEAF[tr.kind], tr.kind === 2 ? 18 : 13, tr.x, tr.h + tr.s * 0.62, tr.z, { v: 1.2, up: 1.1, g: 1.5, w: tr.s * 0.26, h: tr.s * 0.16, s: 0.2, life: 3.4, drag: 1.1 }); }
    if (k1 >= 1) { actor.visible = false; setTree(tr, 1); W = null; fruit(tr); }
  }
  function quit() { if (!W) return; actor.visible = false; W = null; }
  /** 서버의 답: 열매가 떨어졌는가. 떨어진 것 자체는 모두에게 함께 나타난다 */
  function shaken(tr, rest) { if (!rest) toast('잎사귀만 살랑살랑 떨어졌어요. 내일이면 또 열려요'); else if (tr.kind === 2) petals(tr); }
  function petals() { if (Math.random() < 0.45) { const type = g.seeds[Math.floor(Math.random() * g.seeds.length)]; if (g.hold(type)) { sound.chime(false); toast(`🌸 꽃비 사이로 ${g.goods[type].name}이 떨어졌어요`, 3400); return; } } toast('🌸 꽃비가 쏟아져요', 2600); g.cheer(); }
  function fruit(tr) {
    if (bus.multi) { const l = []; for (let i = 0; i < 2 + (Math.random() < 0.45 ? 1 : 0); i += 1) { const a = Math.atan2(player.z - tr.z, player.x - tr.x) + R(-1.1, 1.1), d = tr.r + R(0.7, 1.5), x = tr.x + Math.cos(a) * d, z = tr.z + Math.sin(a) * d; if (g.groundAt(x, z) >= g.waterY) l.push([+x.toFixed(2), +z.toFixed(2)]); } bus.ask({ t: 'tree', a: 'shake', i: tr.id, l }); return; }
    if (!rested(tr)) { toast('잎사귀만 살랑살랑 떨어졌어요. 내일이면 또 열려요'); return; } S.shaken[tr.id] = S.days;
    if (tr.kind === 2) { save(); petals(); return; }
    const type = tr.kind === 3 ? 'cone' : 'acorn', n = 2 + (Math.random() < 0.45 ? 1 : 0); for (let i = 0; i < n && fallen.length < 40; i += 1) { const a = Math.atan2(player.z - tr.z, player.x - tr.x) + R(-1.1, 1.1), d = tr.r + R(0.7, 1.5), x = tr.x + Math.cos(a) * d, z = tr.z + Math.sin(a) * d; if (g.groundAt(x, z) < g.waterY) continue; nut(type, x, z, tr, i); } save();
  }
  function nut(type, x, z, tr, i, id, till = 0, o = '') { const p = { type, id, till, o, once: bus.multi, mesh: nuts[type], index: 0, x, z, y: g.groundAt(x, z), s: 0.36, aspect: 1, takenAt: 0, fall: tr ? tr.s * 0.55 : 0, v: 0, wait: i * 0.16, onTake() { if (bus.multi) { const L = [p, ...fallen.filter((q) => q !== p && q.type === type && !q.fall && !(q.till > performance.now()) && dist(q, player) < 3.2)].slice(0, 12), n = k.claim(L.map((q) => [q, type]), 1); for (const q of L.slice(0, n)) lose(q.id); return; } for (const L of [fallen, g.pickups]) { const q = L.indexOf(p); if (q >= 0) L.splice(q, 1); } if (!p.also) for (const o of fallen.filter((q) => q.type === type && !q.fall && dist(q, player) < 3.2)) { if (!g.hold(type)) break; o.also = true; o.onTake(); } lay(); } }; fallen.push(p); if (!p.fall) { g.pickups.push(p); lay(); } }
  const lose = (id) => { const p = fallen.find((q) => q.id === id); if (!p) return false; p.takenAt = 1; for (const L of [fallen, g.pickups]) { const i = L.indexOf(p); if (i >= 0) L.splice(i, 1); } lay(); return true; }, clear = () => { for (const p of [...fallen]) lose(p.id); };
  function lay() { const n = { acorn: 0, cone: 0 }; for (const p of fallen) { p.index = n[p.type]++; set(nuts[p.type], p.index, p.x, p.y - 0.04 + Math.max(0, p.fall), p.z, p.s, p.s); } for (const q in nuts) { nuts[q].count = n[q]; nuts[q].instanceMatrix.needsUpdate = true; } }
  function drops(dt) { let any = false; for (const p of fallen) if (p.fall !== 0) { any = true; if ((p.wait -= dt) > 0) continue; p.v += 14 * dt; p.fall -= p.v * dt; if (p.fall <= 0) { if (p.v > 2.4) { p.fall = 0.001; p.v *= -0.32; if (bus.multi) bus.hear(p.x, p.z, () => sound.wood('nut')); else sound.wood('nut'); } else { p.fall = 0; g.pickups.push(p); } } } if (any) lay(); }

  // ── 기대어 쉬기
  function lean(tr) { const dx = tr.x - player.x, dz = tr.z - player.z, l = Math.hypot(dx, dz) || 1, x = tr.x - dx / l * (tr.r + 0.22), z = tr.z - dz / l * (tr.r + 0.22); player.x = x; player.z = z; player.yaw = Math.atan2(-dx, -dz) + Math.PI / 2; player.x += Math.sin(player.yaw) * 0.55; player.z += Math.cos(player.yaw) * 0.55; /* 낮은 가지가 얼굴을 가리지 않게 카메라 쪽으로 조금 나와 앉는다 */ g.sit(true); if (!g.sitting()) return false; leanOn = tr; leafAt = 2; toast(['나무에 등을 기대요. 바람 소리가 들려요', '나무 그늘이 시원해요', '잎사귀 사이로 빛이 반짝여요'][Math.floor(Math.random() * 3)], 3600); return true; }
  let leanOn = null, leafAt = 0;

  // ── 그네: 줄과 앉는 판이 앞뒤로 흔들린다
  const TOP = 2.52, LEN = 2.07, seatOf = (n) => shaped(pool(texOf('swingSeat'), n), `float rc = cos(uRot + uIdle * 0.05 * sin(uTime * 1.3 + ipos.x)), rs = sin(uRot + uIdle * 0.05 * sin(uTime * 1.3 + ipos.x)), qy = (position.y - 1.0) * sy; vec3 fw = vec3(-viewMatrix[0][2], 0.0, -viewMatrix[2][2]); fw = normalize(fw + vec3(0.0, 0.0, 0.0001)); vec3 p = ipos + right * position.x * sx - fw * qy * rs + vec3(0.0, 1.0, 0.0) * (qy * rc + sy);`, 'uniform float uRot; uniform float uIdle;');
  const seats = seatOf(8), mine = seatOf(1); for (const [m, i] of [[seats, 1], [mine, 0]]) { m.material.uniforms.uRot = { value: 0 }; m.material.uniforms.uIdle = { value: calm ? 0 : i }; } mine.count = 1; mine.visible = false; let ride = null;
  function mount(t) { player.x = t.x; player.z = t.z; g.sit(true, 0.46); if (!g.sitting()) return false; ride = { t, ph: 0, amp: 0.12, goal: calm ? 0.12 : 0.34, a: 0, best: 0, side: 1 }; tellSwing(); dressSwing(); toast('발을 굴러 볼까요? 가장 뒤로 갔을 때 E', 3600); return true; }
  /** 발 구르기: 가장 뒤로 물러났을 때 누르면 훨씬 높이 오른다 */
  function pump() { if (!ride) return; const back = Math.sin(ride.ph) < -0.55, top = calm ? 0.2 : 1.02; ride.goal = Math.min(top, ride.goal + (back ? 0.17 : 0.05)); tellSwing(); sound.wood(back ? 'whoosh' : 'rustle'); if (back) burst('star', 2, player.x, player.y + 0.4, player.z, { v: 0.5, up: 0.8, g: 0, s: 0.3, life: 0.6 }); }
  //  다른 사람의 그네: 구를 때만 전해 받고, 흔들림은 같은 셈으로 이어 그린다
  const riders = new Map(), spare = [], tellSwing = () => bus.event('swing', ride ? { on: ride.t.id, a: +ride.amp.toFixed(3), g: +ride.goal.toFixed(3), p: +ride.ph.toFixed(2) } : { on: null });
  function rider(id, o) { const old = riders.get(id); if (!o || o.on === null) { if (old) { old.m.visible = false; spare.push(old.m); riders.delete(id); dressSwing(); } return; } let m = old?.m || spare.pop(); if (!m) { m = seatOf(1); m.material.uniforms.uRot = { value: 0 }; m.material.uniforms.uIdle = { value: 0 }; m.count = 1; } riders.set(id, { m, id: o.on, amp: o.a, goal: o.g, ph: o.p, a: 0 }); dressSwing(); }
  function moveRiders(dt) { for (const [, r] of riders) { const t = S.things.find((q) => q.id === r.id); r.m.visible = !!t; if (!t) continue; r.goal = Math.max(0.3, r.goal - dt * 0.022); r.amp += (r.goal - r.amp) * Math.min(1, dt * 0.9); r.ph += dt * 2.15; r.a = Math.sin(r.ph) * r.amp * (calm ? 0.3 : 1); r.m.material.uniforms.uRot.value = r.a; set(r.m, 0, t.x, t.y - 0.04 + TOP - LEN, t.z, LEN, LEN); r.m.instanceMatrix.needsUpdate = true; } }
  const swingOf = (id) => { const r = riders.get(id); return r && r.m.visible ? { f: Math.sin(r.a) * LEN, y: (1 - Math.cos(r.a)) * LEN } : null; };
  function dressSwing() { const taken = new Set([...riders.values()].map((r) => r.id)), L = of('swing').filter((t) => t !== ride?.t && !(t.id && taken.has(t.id))); L.forEach((t, i) => set(seats, i, t.x, t.y - 0.04 + TOP - LEN, t.z, LEN, LEN)); seats.count = L.length; seats.instanceMatrix.needsUpdate = true; mine.visible = !!ride; if (ride) { set(mine, 0, ride.t.x, ride.t.y - 0.04 + TOP - LEN, ride.t.z, LEN, LEN); mine.instanceMatrix.needsUpdate = true; } }
  function swinging(dt) {
    if (!g.sitting() || !S.things.includes(ride.t)) { ride = null; tellSwing(); dressSwing(); return; } ride.goal = Math.max(calm ? 0.12 : 0.3, ride.goal - dt * 0.022); ride.amp += (ride.goal - ride.amp) * Math.min(1, dt * 0.9); ride.ph += dt * 2.15; ride.a = Math.sin(ride.ph) * ride.amp; mine.material.uniforms.uRot.value = ride.a;
    const side = Math.cos(ride.ph) > 0 ? 1 : -1; if (side !== ride.side) { ride.side = side; sound.wood('swing'); if (ride.amp > 0.8 && side < 0) { burst('petal', calm ? 2 : 6, player.x, player.y + 1.6, player.z, { v: 1.6, up: 1, g: 1.2, w: 0.8, s: 0.2, life: 2.6, drag: 1 }); if (!ride.high) { ride.high = true; toast('하늘에 닿을 것 같아요!', 2600); g.cheer(); } } }
  }

  // ── 솔방울 풍경
  const hang = shaped(pool(texOf('chimeHang'), 16), 'float hr = 0.075 * sin(uTime * 1.35 + ipos.x * 3.0) + 0.045 * sin(uTime * 2.4 + ipos.z * 2.0), hx = (position.x - 0.09) * sx, hy = (position.y - 0.85) * sy; vec3 p = ipos + right * (hx * cos(hr) - hy * sin(hr) + 0.09 * sx) + vec3(0.0, 1.0, 0.0) * (hy * cos(hr) + hx * sin(hr) + 0.85 * sy);'); let ringAt = 3;

  // ── 몽실이 집
  const windows = pool(texOf('houseGlow'), 8, { glow: 1 }); Object.assign(windows.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); let homeAt = 0;
  const yard = (t) => ({ x: t.x + 0.75, z: t.z + 1.15 }), owner = (t) => (t.who && g.mong()?.byId(t.who)) || null;
  function choose(t) { const M = g.mong(), L = M.all.filter((m) => M.friend(m)); if (!L.length) { toast('몽실이와 친구가 되면 이 집에 살아요'); return; } g.openMenu({ title: '누가 살면 좋을까요?', note: '', opts: L.map((m) => ['🏠', `${M.nameOf(m)}${t.who === m.id ? '  ·  지금 살고 있어요' : ''}`, () => { if (bus.multi) { bus.ask({ t: 'put', a: 'who', id: t.id, who: m.id }); return; } for (const q of of('house')) if (q !== t && q.who === m.id) q.who = null; if (t.who && t.who !== m.id) M.settle(t.who, null); t.who = m.id; M.settle(m.id, yard(t)); save(); sound.wood('done'); toast(`🏠 ${M.nameOf(m)}의 집이 생겼어요`, 3200); g.cheer(); }]) }); }
  /** 서버가 정한 새 주인 */
  function moved(t, me) { const M = g.mong(), m = owner(t); if (!m) return; M.settle(m.id, yard(t)); if (me) { sound.wood('done'); toast(`🏠 ${M.nameOf(m)}의 집이 생겼어요`, 3200); g.cheer(); } }
  function leave(t) { if (ride?.t === t) { ride = null; tellSwing(); g.sit(false); } if (t.who) g.mong()?.settle(t.who, null); }

  function dress(spring) { const L = of('chime'); L.forEach((t, i) => { const s = 2.3 * spring(t.pop ?? 1); set(hang, i, t.x, t.y - 0.04, t.z, s, s); }); hang.count = L.length; hang.instanceMatrix.needsUpdate = true; of('house').forEach((t, i) => { const s = 2.05 * spring(t.pop ?? 1); set(windows, i, t.x, t.y - 0.04, t.z, s, s); }); windows.instanceMatrix.needsUpdate = true; dressSwing(); }
  function update(t, dt) {
    if (W) sway(dt); drops(dt); if (riders.size) moveRiders(dt); if (ride) swinging(dt); if (leanOn) { if (!g.sitting()) leanOn = null; else if ((leafAt -= dt) < 0) { leafAt = R(1.6, 4); burst(LEAF[leanOn.kind], 2, player.x, player.y + 3.4, player.z, { v: 0.5, up: 0.1, g: 0.7, w: 1.4, h: 0.4, s: 0.2, life: 4, drag: 1.2 }); } }
    if (t > ringAt) { const q = of('chime').find((c) => dist(c, player) < 15); ringAt = t + (q ? R(1.6, 6.5) : 1); if (q) sound.wood('chime', 1 - dist(q, player) / 18); }
    const h = g.day() * 24; windows.count = h > 17.6 || h < 6 ? of('house').length : 0; if (t > homeAt) { homeAt = t + 2; for (const q of of('house')) if (q.who) g.mong()?.settle(q.who, yard(q)); }
  }
  /** 물건마다의 할 일 */
  function options(t) {
    if (t.k === 'swing') return { note: '', opts: [['🎠', '그네 타기', () => mount(t)]] }; if (t.k === 'chime') return { note: '바람이 불면 딸랑딸랑', opts: [['🎐', '톡 건드리기', () => { sound.wood('chime', 1); burst('star', 3, t.x, t.y + 1.3, t.z, { v: 0.6, up: 0.8, g: 0, s: 0.2, life: 0.8 }); }]] };
    const m = owner(t); return { note: m ? `${g.mong().nameOf(m)}의 집` : '아직 아무도 살지 않아요', opts: bus.multi && t.o !== bus.pid && !bus.can('estate') ? [] : [['🏠', m ? '다른 친구에게 내주기' : '누가 살지 정하기', () => choose(t)]] };
  }
  const treeOpts = (tr) => [['🍃', rested(tr) ? '살살 흔들기' : '살살 흔들기 (열매는 내일)', () => shake(tr)], ['🌿', '기대어 쉬기', () => lean(tr)]];
  return { nut, lose, clear, quit, shaken, moved, rider, swingOf, update, dress, shake, lean, options, treeOpts, pump, mount, leave, TREE, get shaking() { return W; }, get ride() { return ride; }, get offset() { return ride ? { f: Math.sin(ride.a) * LEN, y: (1 - Math.cos(ride.a)) * LEN } : null; } };
}
