// 해상전투 팀전의 규칙. 화면을 모르는 순수 코드다. 서버가 판정하고, 화면은 같은 배 움직임을 이어 그리는 데만 쓴다.
//  배의 자리·물·명중·점수는 모두 서버가 정한다. 화면은 누른 방향과 쏜 방향, 퍼냈다는 말만 보낸다
import { CANNON, FIXED, bump, depth, hull, wideAt } from './hull.js?v=208';
const PI = Math.PI, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const SEA = {
  x: 20, z: 106, R: 11, MIN: 2, MAX: 10, L: 7.5, W: 2.4, V: 5.6, BACK: 2,
  START: [[8, 132, PI], [32, 132, PI]], ZONE: [[-55, 165], [15, 165]], ZR: 13,
  GATHER: 600000, SAIL: 60000, READY: 5000, FIGHT: 180000, STUN: 5000, LOAD: 3000, SCOOP: 1500, HOLD: 60000, ALONE: 20000,
  NEAR: 4, REACH: 40, ARC: 1.45, FAR: 80, LATE: 20000, SLOW: 0.75, G: 9.8, MUZZLE: 1.9,
  /** 먼저 이만큼 맞히면 이긴다. 배에 바로 맞은 것만 세고, 스친 것은 물만 찬다 */
  WIN: 8,
  /** 맞았을 때 차는 물(%): 빗나감, 스침, 정통 */
  WET: [0, 6, 12],
  /** 한 번 퍼내는 물(%): 사람이 적은 팀일수록 많이. 혼자 몰고 쏘고 퍼내는 배가 한 번 밀리면 끝나지 않게 */
  PAIL: [0, 10, 7, 5, 4, 3.5], AFTER: 40, SAFE: 3000,
  /** 맡는 자리 [갑판 x, z]: 운전대, 왼쪽·오른쪽 물대포, 물 퍼내는 곳 둘 */
  POSTS: [[0, 1.3], [-1.1, -1.9], [1.1, -1.9], [-1.25, 4], [1.25, 4]], TEAMS: ['산호 팀', '바다 팀'],
};
export { wideAt };
export const deckOf = (b, a, c) => { const k = Math.cos(b.d), s = Math.sin(b.d); return [b.x + a * k + c * s, b.z - a * s + c * k]; };
/** 갑판에서 설 수 있는 자리로 */
export const onBoard = (x, z) => { z = cl(z, -SEA.L + 1.6, SEA.L - 0.6); const w = Math.max(0.05, wideAt(z) - 0.42); return [cl(x, -w, w), z]; };
const RIM = []; for (const z of [-7.5, -6.6, -5, -3.4, -1.7, 0, 1.7, 3.4, 5, 6.4, 7.5]) { const w = wideAt(z); if (w < 0.05) RIM.push([0, z]); else RIM.push([-w, z], [w, z]); } RIM.push([-1.1, 7.5], [0, 7.5], [1.1, 7.5]);
/** 물줄기가 날아가는 시간. 멀리 쏠수록 높고 길다 */
export const flight = (r) => 0.75 + 1.75 * (r - SEA.NEAR) / (SEA.REACH - SEA.NEAR);
/** 물줄기의 높이(물낯에서). u: 0~1 */
export const arcY = (r, u) => { const T = flight(r); return SEA.MUZZLE * (1 - u) + SEA.G / 2 * T * T * u * (1 - u); };
/** 물이 찬 만큼 느려진다 */
export const paceOf = (w) => 1 - 0.4 * cl(w / 100);
/** 배를 dt초 움직인다. b: {x,z,d,v,w,a,s,k}, sea(x,z): 뜰 수 있는 물인가, round: 비켜 갈 배들의 테두리(hull) */
export function move(b, dt, sea, round = []) {
  const all = [...FIXED, ...round];
  for (let left = Math.min(1, dt); left > 1e-6;) {
    const h = Math.min(0.05, left); left -= h; const want = b.k <= 0 ? 0 : b.a > 0 ? SEA.V * b.k : b.a < 0 ? (b.v > 0.4 ? 0 : -SEA.BACK * b.k) : 0;
    b.v += (want - b.v) * (1 - Math.exp(-h / (b.k <= 0 ? 0.5 : b.a < 0 ? 0.9 : b.a > 0 ? 1.4 : 2.4))); if (!want && Math.abs(b.v) < 0.03) b.v = 0;
    b.w += ((b.k <= 0 ? 0 : -b.s) - b.w) * (1 - Math.exp(-h * 3.2)); const turn = b.w * (0.2 + 0.42 * cl(Math.abs(b.v) / 4)) * (b.v < -0.1 ? -1 : 1); if (Math.abs(b.w) < 0.004 && !b.s) b.w = 0;
    const ox = b.x, oz = b.z, od = b.d; b.d += turn * h; b.x -= Math.sin(b.d) * b.v * h; b.z -= Math.cos(b.d) * b.v * h;
    //  다른 배와 선착장에 닿으면 가장 가까운 쪽으로 밀려나고, 정면으로 받을수록 느려진다
    const near = all.filter((o) => Math.hypot(o.x - b.x, o.z - b.z) < o.r + 9), was = near.length ? depth(hull(ox, oz, od, CANNON), near) : 0; let hit = false;
    for (let n = 0; n < 3 && near.length; n += 1) { let more = false; for (const o of near) { const m = bump(hull(b.x, b.z, b.d, CANNON), o); if (!m) continue; const q = Math.min(m[2] + 0.001, 14 * h), on = Math.max(0, (Math.sin(b.d) * m[0] + Math.cos(b.d) * m[1]) * Math.sign(b.v)); b.x += m[0] * q; b.z += m[1] * q; if (!hit) b.v *= Math.exp(-h * (0.6 + 9 * on)); hit = more = true; } if (!more) break; }
    //  얕은 물에 닿으면 닿은 쪽에서 밀려난다. 그래도 안 되거나 다른 배와 더 겹치면 제자리에 선다
    let free = false; for (let i = 0; i < 5 && !free; i += 1) { let px = 0, pz = 0, n = 0; for (const [a, c] of RIM) { const [x, z] = deckOf(b, a, c); if (!sea(x, z)) { px += b.x - x; pz += b.z - z; n += 1; } } if (!n) { free = true; break; } const q = Math.hypot(px, pz); if (q < 0.01) break; b.x += px / q * 0.12; b.z += pz / q * 0.12; }
    if ((!free && RIM.some(([a, c]) => !sea(...deckOf(b, a, c)))) || (near.length && depth(hull(b.x, b.z, b.d, CANNON), near) > was + 0.002)) { b.x = ox; b.z = oz; b.d = od; b.v *= Math.exp(-h * 6); } else if (Math.hypot(b.x - ox, b.z - oz) < Math.abs(b.v) * h * 0.4) b.v *= Math.exp(-h * 4);
  }
}
/** 배에 얼마나 가까이 떨어졌나: 2 정통, 1 스침, 0 빗나감 */
export function near(b, x, z) { const k = Math.cos(b.d), s = Math.sin(b.d), a = x - b.x, c = z - b.z, lx = a * k - c * s, lz = a * s + c * k, d = Math.hypot(Math.max(0, Math.abs(lx) - SEA.W), Math.max(0, Math.abs(lz) - SEA.L)); return d < 0.45 ? 2 : d < 2.4 ? 1 : 0; }
/** 그 물대포로 쏠 수 있는 방향으로 맞춘다. k: 1 왼쪽, 2 오른쪽 */
export const aimed = (b, k, yaw) => { const mid = b.d + (k === 1 ? PI / 2 : -PI / 2); return mid + cl(wrap(yaw - mid), -SEA.ARC, SEA.ARC); };
export const hullOf = (b) => hull(b.x, b.z, b.d, CANNON);
/** 배를 놓을 자리: 막혀 있으면 둘레에서 가장 가까운 빈 물 */
export function openSpot(x, z, d, sea, list) { const ok = (a, c) => RIM.every((q) => sea(...deckOf({ x: a, z: c, d }, ...q))) && !depth(hull(a, c, d, CANNON), [...FIXED, ...list], 0.5); for (let r = 0; r <= 45; r += 2.5) for (let i = 0; i < (r ? 16 : 1); i += 1) { const a = x + Math.sin(i * PI / 8) * r, c = z + Math.cos(i * PI / 8) * r; if (ok(a, c)) return { x: r2(a), z: r2(c), d }; } return { x, z, d }; }
/** 끝난 뒤 게임장에 서는 자리 */
export const shoreOf = (id) => { const a = id * 0.62 + 0.4; return [r2(SEA.x - 3 + Math.cos(a) * 2.6), r2(SEA.z - 5 + Math.sin(a) * 2.2)]; };

/**
 * now(): ms, pos(id) → [x, z, 끼어도 되는가] 또는 null, sea(x,z), high(x,z): 물낯에서 잰 땅·다리 높이,
 * others(): 비켜 갈 배들의 테두리, say(받는 번호들 또는 null(모두), 소식), board(id)·land(id): 배에 태우고 내릴 때
 */
export function createSeafight({ now, pos, sea, high = () => -9, others = () => [], say, board = () => {}, land = () => {} }) {
  let R = null, last = 0, told = 0; const ids = (t) => [...R.crew].filter(([, q]) => t === undefined || q.team === t).map(([id]) => id), playing = () => !!R && R.st !== 'join', inFight = () => R?.st === 'fight';
  const boatOf = (b) => [r2(b.x), r2(b.z), +wrap(b.d).toFixed(3), r2(b.v), +b.w.toFixed(3), b.a, b.s, +b.k.toFixed(3), Math.max(0, Math.round(b.stun - now()))];
  const card = () => (R ? { st: R.st, left: Math.max(0, Math.round(R.at - now())), host: R.host, l: [...R.crew].map(([id, q]) => [id, q.team, q.post]), ...(playing() ? { n: R.boats.map((b) => b.hit), b: R.boats.map(boatOf), in: R.boats.map((b) => (b.there ? 1 : 0)) } : {}) } : { st: 'free' });
  const tellAll = () => say(null, card()), tellWater = (t) => { const l = ids(t); if (l.length) say(l, { st: 'w', w: R.boats[t].water }); };
  const pace = (b) => { const t = now(); b.k = b.held || b.stun > t ? 0 : paceOf(b.water) * (b.slow ? SEA.SLOW : 1); };
  const mate = (id) => { const q = playing() && R.crew.get(id); return q ? { q, b: R.boats[q.team] } : null; };
  const still = (b) => { if (![...R.crew.values()].some((q) => R.boats[q.team] === b && q.post === 0)) { b.a = b.s = 0; } };

  // ── 모으기
  function join(id, uid) {
    if (playing()) return 'busy'; const p = pos(id); if (!p || Math.hypot(p[0] - SEA.x, p[1] - SEA.z) >= SEA.R) return 'far'; if (!p[2]) return 'bad'; if (R?.crew.has(id)) return ''; if (R && R.crew.size >= SEA.MAX) return 'full';
    R ||= { st: 'join', at: now() + SEA.GATHER, host: id, crew: new Map(), away: new Map(), boats: [], shots: [] }; const n = [0, 1].map((t) => ids(t).length); R.crew.set(id, { uid, team: n[1] < n[0] ? 1 : 0, post: -1, hit: 0, graze: 0, scoop: 0, last: -1e9 }); tellAll(); return '';
  }
  const heir = () => { if (!R.crew.has(R.host)) R.host = R.crew.keys().next().value ?? -1; };
  /** 나가기. later: 연결이 끊긴 것이라 잠시 기다려 준다 */
  function drop(id, later = false) {
    const q = R?.crew.get(id); if (!q) return false; R.crew.delete(id); if (!playing()) { if (!R.crew.size) R = null; else heir(); tellAll(); return true; }
    const b = R.boats[q.team]; still(b); if (later) R.away.set(q.uid, { q, at: now() }); land(id); heir(); if (!ids(q.team).length && !later) finish(q.team); else tellAll(); return true;
  }
  /** 끊겼던 사람을 다시 태운다 */
  function back(id, uid) { const w = playing() && R.away.get(uid); if (!w) return false; R.away.delete(uid); if (now() - w.at > SEA.HOLD) return false; w.q.post = -1; R.crew.set(id, w.q); heir(); board(id); tellAll(); tellWater(w.q.team); return true; }
  function side(id, who, t) { if (R?.st !== 'join' || id !== R.host || (t !== 0 && t !== 1)) return 'role'; const q = R.crew.get(who); if (!q) return 'gone'; if (q.team === t) return ''; if (ids(t).length >= SEA.MAX / 2) return 'full'; q.team = t; tellAll(); return ''; }
  function go(id) {
    if (R?.st !== 'join' || id !== R.host) return 'role'; for (const q of ids()) { const p = pos(q); if (!p?.[2]) drop(q); if (!R) return 'few'; } if (!R.crew.has(id)) return 'few'; if (!ids(0).length || !ids(1).length) return 'few';
    R.st = 'sail'; R.at = now() + SEA.SAIL; last = told = now(); const put = []; for (const [x, z, d] of SEA.START) put.push(openSpot(x, z, d, sea, [...others(), ...put.map(hullOf)])); R.boats = put.map(({ x, z, d }) => ({ x, z, d, v: 0, w: 0, a: 0, s: 0, k: 1, water: 0, stun: 0, held: false, slow: false, there: false, load: [0, 0, 0], sunk: 0, hit: 0, graze: 0, scoop: 0, empty: 0 })); for (const q of ids()) board(q); tellAll(); for (const t of [0, 1]) tellWater(t); return '';
  }

  // ── 자리와 할 일
  function post(id, k) { const m = mate(id); if (!m || !Number.isInteger(k) || k < -1 || k >= SEA.POSTS.length) return 'bad'; if (k >= 0 && [...R.crew].some(([o, q]) => o !== id && q.team === m.q.team && q.post === k)) return 'taken'; if (m.q.post === k) return ''; m.q.post = k; if (k !== 0) still(m.b); tellAll(); return ''; }
  function steer(id, a, s) { const m = mate(id); if (!m || m.q.post !== 0) return; m.b.a = Math.sign(+a || 0); m.b.s = Math.sign(+s || 0); told = 0; }
  function scoop(id) { const m = mate(id), t = now(); if (!m || m.q.post < 3 || !inFight() || m.b.stun > t || m.b.water <= 0) return false; if (t - m.q.last < SEA.SCOOP * 0.9) return false; m.q.last = t; m.b.water = Math.max(0, m.b.water - SEA.PAIL[Math.min(5, ids(m.q.team).length)]); m.q.scoop += 1; m.b.scoop += 1; pace(m.b); tellWater(m.q.team); say(ids(), { st: 'scoop', id }); return true; }
  function fire(id, yaw, far) {
    const m = mate(id), t = now(); if (!m || (m.q.post !== 1 && m.q.post !== 2) || !inFight() || !Number.isFinite(yaw) || !Number.isFinite(far)) return 'bad'; const { b, q } = m, k = q.post; if (b.stun > t) return 'stun'; if (t < b.load[k] - 150) return 'load'; b.load[k] = t + SEA.LOAD;
    const r = cl(far, SEA.NEAR, SEA.REACH), y = aimed(b, k, yaw), [x, z] = deckOf(b, ...SEA.POSTS[k]), ux = -Math.sin(y), uz = -Math.cos(y); let u = 1, wall = false;
    for (let i = 1; i <= r; i += 1) if (high(x + ux * i, z + uz * i) > arcY(r, i / r)) { u = i / r; wall = true; break; } // 섬과 다리가 막는다
    const T = flight(r) * 1000 * u, s = { team: q.team, id, q, x: x + ux * r * u, z: z + uz * r * u, at: t + T, wall }; R.shots.push(s); say(null, { st: 'fire', id, team: q.team, k, x: r2(x), z: r2(z), y: +wrap(y).toFixed(3), r: r2(r), u: +u.toFixed(2) }); return '';
  }
  function landed(s) {
    const t = now(), b = R.boats[1 - s.team], me = R.boats[s.team], h = s.wall || t < b.stun + (b.stun ? SEA.SAFE : 0) ? 0 : near(b, s.x, s.z); if (!h) return; const { q } = s;
    b.water = Math.min(100, b.water + SEA.WET[h]); if (h === 2) me.hit += 1; else me.graze += 1; if (h === 2) q.hit += 1; else q.graze += 1; let soak = 0; if (b.water >= 100) { soak = 1; b.water = SEA.AFTER; b.stun = t + SEA.STUN; b.wet = true; me.sunk += 1; }
    pace(b); told = 0; tellWater(1 - s.team); say(null, { st: 'hit', team: 1 - s.team, h, soak, n: R.boats.map((o) => o.hit), x: r2(s.x), z: r2(s.z), id: s.id });
  }

  // ── 끝
  function finish(gone = -1) {
    const [a, b] = R.boats, was = ids(), took = inFight() ? Math.round(cl(SEA.FIGHT - (R.at - now()), 0, SEA.FIGHT) / 1000) : 0;
    let win = gone >= 0 ? 1 - gone : a.hit !== b.hit ? (a.hit > b.hit ? 0 : 1) : -1; if (gone === 2 || (gone >= 0 && !ids(1 - gone).length)) win = -1; const L = [...R.crew].map(([id, q]) => ({ id, ...q })), best = (f) => { const l = [...L].sort((p, q) => f(q) - f(p)); return l[0] && f(l[0]) > 0 ? l[0].id : -1; };
    const end = { st: 'end', win, gone: gone >= 0 ? 1 : 0, took, b: R.boats.map((q) => [q.hit, q.graze, q.sunk, q.scoop, Math.round(q.water)]), l: L.map((q) => [q.id, q.team]), ace: best((q) => q.hit), pail: best((q) => q.scoop) }; const n = (id) => L.find((q) => q.id === id); if (end.ace >= 0) end.an = [n(end.ace).hit, n(end.ace).graze]; if (end.pail >= 0) end.pn = n(end.pail).scoop;
    R = null; for (const id of was) land(id); if (was.length) say(was, end); say(null, { st: 'free' }); return end;
  }
  function tick() {
    if (!R) return; const t = now(); if (R.st === 'join') { if (t > R.at) { const l = ids(); R = null; say(l, { st: 'late' }); tellAll(); return; } for (const id of ids()) { const p = pos(id); if (!p || Math.hypot(p[0] - SEA.x, p[1] - SEA.z) > SEA.R + 3) { say([id], { st: 'out' }); drop(id); if (!R) return; } } return; }
    const dt = cl((t - last) / 1000, 0, 1); last = t; const [A, B] = R.boats, far = others();
    if (dt > 0) R.boats.forEach((b, i) => { if (b.wet && b.stun <= t) { b.wet = false; told = 0; } pace(b); const o = R.boats[1 - i]; move(b, dt, sea, [...far, hullOf(o)]); });
    //  모두 끊긴 팀은 잠시 기다리고, 그래도 아무도 없으면 끝낸다
    for (const [u, w] of R.away) if (t - w.at > SEA.HOLD) R.away.delete(u); const none = [0, 1].map((i) => { const b = R.boats[i]; if (ids(i).length) { b.empty = 0; return false; } b.empty ||= t; return t - b.empty > SEA.ALONE; }); if (none[0] || none[1] || !R.crew.size && t - Math.min(A.empty, B.empty) > SEA.ALONE) { finish(none[0] && none[1] ? 2 : none[0] ? 0 : 1); return; }
    if (R.st === 'sail') {
      R.boats.forEach((b, i) => { const [x, z] = SEA.ZONE[i]; if (b.there) return; const moved = t >= R.at; if (moved) Object.assign(b, openSpot(x, z, 0, sea, [...far, hullOf(R.boats[1 - i])]), { w: 0, v: 0 }); if (moved || Math.hypot(b.x - x, b.z - z) < SEA.ZR) { b.there = b.held = true; b.v = Math.min(b.v, 1); tellAll(); } });
      if (A.there && B.there) { R.st = 'ready'; R.at = t + SEA.READY; tellAll(); } return snap(t);
    }
    if (R.st === 'ready') { for (const b of R.boats) { b.v = b.w = 0; b.d -= wrap(b.d) * (1 - Math.exp(-dt * 1.4)); } told = Math.min(told, t - 250); /* 두 배가 나란히 북쪽을 보고 똑같이 시작한다 */ if (t >= R.at) { R.st = 'fight'; R.at = t + SEA.FIGHT; A.held = B.held = false; A.apart = 0; pace(A); pace(B); tellAll(); } return snap(t); }
    //  떨어진 차례대로 세고, 여덟 발을 먼저 채운 팀이 나오면 그 자리에서 끝난다
    for (const s of R.shots.filter((q) => q.at <= t).sort((p, q) => p.at - q.at)) { landed(s); if (R.boats[s.team].hit >= SEA.WIN) { finish(); return; } } R.shots = R.shots.filter((q) => q.at > t);
    //  너무 멀어지면 더 달아나는 쪽이 느려진다
    const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1; if (d < SEA.FAR) { A.apart = 0; if (d < SEA.FAR - 10 && (A.slow || B.slow)) { A.slow = B.slow = false; told = 0; } } else { A.apart ||= t; if (t - A.apart > SEA.LATE && !A.slow && !B.slow) { const run = (b, s) => (Math.sin(b.d) * dx + Math.cos(b.d) * dz) / d * s * b.v, a = run(A, 1), c = run(B, -1); if (Math.max(a, c) > 0.3) { (a >= c ? A : B).slow = true; const i = a >= c ? 0 : 1; if (ids(i).length) say(ids(i), { st: 'slow' }); told = 0; } } }
    if (t >= R.at && !R.shots.length) { finish(); return; } snap(t);
  }
  const snap = (t) => { if (t - told < 250) return; const go = R.boats.some((b) => b.v || b.w || b.a || b.s || b.stun > t); if (!go && told && t - told < 2000) return; told = t; say(null, { st: 'b', b: R.boats.map(boatOf) }); };
  return { join, drop, back, side, go, post, steer, scoop, fire, tick, card, tellWater: (id) => { const m = mate(id); if (m) tellWater(m.q.team); }, has: (id) => !!R?.crew.has(id), aboard: (id) => playing() && R.crew.has(id), boatOf: (id) => mate(id)?.b || null, get st() { return R?.st || 'free'; }, get R() { return R; }};
}
