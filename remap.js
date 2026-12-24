// 섬을 다시 꾸미면서(땅 2판) 예전 자리가 물이나 비탈, 새 명소에 걸린 것을 가까운 좋은 자리로 옮긴다. 화면과 서버가 같이 쓴다.
import { AIR, DOCKS, GARDEN, MANOR, MAZE, TRAMP, coldAt, isleAt, onLake, onPad, roped, seaEdge, spotted } from './shared.js?v=193';
export const LAND_V = 3; // 2: 섬 새 단장, 3: 케이블카 역과 기둥
const big = [[0, 0, 7], [GARDEN.x, GARDEN.z, 8], [MANOR.x, MANOR.z, 24], [MANOR.x, MANOR.z + 18, 9], [MAZE.x - 5, MAZE.z, 18], [MAZE.x + 5, MAZE.z, 18], [TRAMP.x, TRAMP.z, 9], [AIR.x, AIR.z, 9]], r1 = (v) => Math.round(v * 100) / 100;
const inMaze = (x, z) => Math.abs(x - MAZE.x) < MAZE.w + 1 && Math.abs(z - MAZE.z) < MAZE.d + 1, inManor = (x, z) => Math.abs(x - MANOR.x) < 15 && z > MANOR.z - 11 && z < MANOR.z + 16;
/** land(x, z) 땅 높이, water 물낯, blocks [x, z, r, ...] 나무와 바위 */
export function createRemap({ land, water, blocks }) {
  const C = 6, grid = new Map(), key = (i, j) => i * 4096 + j; for (const b of blocks) { const k = key(Math.floor(b[0] / C) + 999, Math.floor(b[1] / C) + 999); (grid.get(k) || grid.set(k, []).get(k)).push(b); }
  const hits = (x, z, r) => { const i = Math.floor(x / C) + 999, j = Math.floor(z / C) + 999, n = Math.ceil((r + 1) / C); for (let a = -n; a <= n; a += 1) for (let c = -n; c <= n; c += 1) for (const q of grid.get(key(i + a, j + c)) || []) if (Math.hypot(q[0] - x, q[1] - z) < r + q[2]) return true; return false; };
  /** 가까운 곳부터 빙 둘러 찾는다 */
  const seek = (x, z, ok, max = 90) => { if (ok(x, z)) return [x, z]; for (let r = 1; r <= max; r += r < 12 ? 1 : 2.5) for (let i = 0, n = Math.max(8, Math.round(r * 2.4)); i < n; i += 1) { const a = i / n * 6.2832, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (ok(u, v)) return [r1(u), r1(v)]; } return null; };
  const dry = (x, z, up = 0.3) => seaEdge(x, z) > 14 && land(x, z) > water + up;
  const flat = (x, z, F, rise) => { let lo = 99, hi = -99; for (let i = 0; i < 9; i += 1) { const a = i * 0.785, r = i === 8 ? 0 : F, h = land(x + Math.sin(a) * r, z + Math.cos(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } return lo > water + 0.3 && hi - lo < rise; };
  const pad = (x, z, r) => onPad(x, z, r) || spotted(x, z, r) || DOCKS.some((q) => Math.hypot(q.x - x, q.z - z) < 4 + r) || onLake(x, z, r);
  /** 서 있던 자리 */
  const stand = (x, z) => dry(x, z, -0.4) && !hits(x, z, 0.3), foot = (x, z) => seek(x, z, stand);
  /** 물건 하나가 놓일 자리. others: 이미 자리 잡은 것들 [x, z, r] */
  const thing = (x, z, r, others = [], cold = false) => seek(x, z, (u, v) => dry(u, v) && !pad(u, v, 0.4) && !hits(u, v, r) && !inMaze(u, v) && !inManor(u, v) && !others.some((o) => Math.hypot(o[0] - u, o[1] - v) < o[2] + r) && (!cold || coldAt(u, v) > 0.5));
  /** 집. 지금 자리가 괜찮으면 그대로 두고, 아니면 넉넉한 자리를 찾는다 */
  function home(x, z, others = []) {
    if (flat(x, z, 3.4, 1.9) && !pad(x, z, 2.4) && !hits(x, z, 3.1)) return [x, z];
    return seek(x, z, (u, v) => !isleAt(u, v) && seaEdge(u, v) > 25 && flat(u, v, 5, 1.2) && flat(u, v, 2.6, 1.2) && !pad(u, v, 5.4) && !hits(u, v, 5) && !big.some((b) => Math.hypot(b[0] - u, b[1] - v) < b[2] + 5) && !others.some((o) => Math.hypot(o[0] - u, o[1] - v) < o[2] + 5), 160);
  }
  /** 흙길 한 줄(10배 정수 목록)에서 물에 잠기거나 새 명소에 걸린 점을 빼고, 끊긴 곳에서 나눈다 */
  function line(l) { const out = []; let cur = []; const end = () => { if (cur.length >= 4) out.push(cur); cur = []; }; for (let i = 0; i < l.length; i += 2) { const x = l[i] / 10, z = l[i + 1] / 10; if (dry(x, z, 0) && !spotted(x, z, -0.4)) cur.push(l[i], l[i + 1]); else end(); } end(); return out.length === 1 && out[0].length === l.length ? [l] : out; }
  return { seek, stand, foot, thing, home, line, dry };
}
/** 이미 2판으로 옮긴 기록이면, 케이블카 역이나 기둥에 걸린 것만 비켜 놓는다 */
const near3 = (T, kept) => (kept ? { ...T, home: (x, z, o) => (roped(x, z, 2.4) ? T.home(x, z, o) : [x, z]), thing: (x, z, r, o, c) => (roped(x, z, r) ? T.thing(x, z, r, o, c) : [x, z]), foot: (x, z) => (roped(x, z, 0) ? T.foot(x, z) : [x, z]), seek: (x, z) => [x, z], line: (l) => { for (let i = 0; i < l.length; i += 2) if (roped(l[i] / 10, l[i + 1] / 10, -0.4)) return T.line(l); return [l]; } } : T);
const R = { fire: 0.6, table: 0.8, bench: 0.7, house: 0.8, swing: 1, xtree: 0.5, gifts: 0.6 }, radius = (k) => R[k] || 0.4;
/** 브라우저에 있는 기록. solo가 아니면(함께하기) 내 것만 옮긴다. 옮긴 가짓수를 돌려준다 */
export function remapStore(tools, { solo, boatAt }) {
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, fin = (...a) => a.every(Number.isFinite), MARK = 'fow:land:v1', done = get(MARK) || {}, want = { me: LAND_V, ...(solo ? { all: LAND_V } : {}) }; if (Object.keys(want).every((k) => done[k] === LAND_V)) return null;
  const T = near3(createRemap(tools), (solo ? done.all : done.me) >= 2), put = (k, v) => { out[k] = JSON.stringify(v); }, out = {}, keep = {}; let moved = 0, trees = 0; const go = (o, to) => { if (!to) return false; if (to[0] !== o.x || to[1] !== o.z) { o.x = to[0]; o.z = to[1]; moved += 1; } return true; };
  const all = solo && done.all !== LAND_V, me = done.me !== LAND_V, seat = []; for (const k of ['home', 'wood', 'road', 'tent', 'boat', 'bike', 'sled', 'self']) { const v = localStorage.getItem(`fow:${k}:v1`); if (v !== null) keep[k] = v; }
  if (all) {
    const h = get('fow:home:v1'); if (Array.isArray(h?.list)) { for (const q of h.list) if (fin(q?.x, q?.z)) { go(q, T.home(q.x, q.z, seat)); seat.push([q.x, q.z, 5]); } put('fow:home:v1', h); }
    const w = get('fow:wood:v1'); if (w && typeof w === 'object') { if (!(done.all >= 2)) { trees = Object.keys(w.felled || {}).length; w.felled = {}; w.shaken = {}; } if (Array.isArray(w.things)) for (const q of w.things) if (fin(q?.x, q?.z)) { go(q, T.thing(q.x, q.z, radius(q.k), seat, q.k === 'snowlamp')); seat.push([q.x, q.z, radius(q.k)]); } if (Array.isArray(w.drops)) w.drops = w.drops.map((d) => (fin(...d) ? T.foot(d[0], d[1]) : null)).filter(Boolean); put('fow:wood:v1', w); }
    const r = get('fow:road:v1'); if (Array.isArray(r?.lines)) { r.lines = r.lines.flatMap((l) => (Array.isArray(l) && l.every(Number.isFinite) ? T.line(l) : [])); put('fow:road:v1', r); }
  }
  if (me) {
    const t = get('fow:tent:v1'); if (fin(t?.x, t?.z)) { go(t, T.thing(t.x, t.z, 2.2, seat)); put('fow:tent:v1', t); }
    for (const k of ['bike', 'sled']) { const q = get(`fow:${k}:v1`); if (fin(q?.x, q?.z)) { go(q, T.thing(q.x, q.z, 0.5, [], k === 'sled')); put(`fow:${k}:v1`, q); } }
    const b = get('fow:boat:v1'); if (fin(b?.x, b?.z)) { go(b, T.seek(b.x, b.z, boatAt, 140)); put('fow:boat:v1', b); }
    const s = get('fow:self:v1'); if (fin(s?.x, s?.z) && !s.ship && !s.air) { go(s, T.foot(s.x, s.z)); put('fow:self:v1', s); }
  }
  try { if (Object.keys(keep).length) localStorage.setItem(`fow:before-land${LAND_V}`, JSON.stringify(keep)); for (const [k, v] of Object.entries(out)) localStorage.setItem(k, v); localStorage.setItem(MARK, JSON.stringify({ ...done, ...want })); } catch (_) { return null; /* 다음에 다시 한다 */ }
  return { moved, trees };
}
/** 서버의 공용 월드 저장본(읽기 전). 원본은 고치지 않는다 */
export function remapWorld(saved, tools) {
  if ((saved.land || 1) >= LAND_V) return saved; const S = structuredClone(saved), kept = saved.land >= 2, T = near3(createRemap(tools), kept), seat = [], go = (o, to) => { if (to) { o.x = to[0]; o.z = to[1]; } }; S.land = LAND_V;
  for (const h of S.homes) { go(h[2], T.home(h[2].x, h[2].z, seat)); seat.push([h[2].x, h[2].z, 5]); }
  if (S.nat) { if (!kept) { S.nat.felled = []; S.nat.shaken = []; } for (const [, t] of S.nat.things) { go(t, T.thing(t.x, t.z, radius(t.k), seat, t.k === 'snowlamp')); seat.push([t.x, t.z, radius(t.k)]); } for (const [, t] of S.nat.loot) go(t, T.foot(t.x, t.z)); }
  const own = new Map(S.own || []); S.own = []; const roads = []; for (const l of S.roads) for (const q of T.line(l)) { roads.push(q); const u = own.get(tools.roadId(l)); if (u) S.own.push([tools.roadId(q), u]); } S.roads = roads; S.hist = []; return S;
}
