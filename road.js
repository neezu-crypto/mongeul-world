// 흙길(비포장도로): 걸은 자리를 따라 흙길을 내고 지운다.
//  길은 점을 이은 줄로 저장하고, 땅과 풀이 함께 보는 그림(길 가운데 1 → 가장자리 0)에 찍어서 보여 준다.
import { store, load } from './save.js?v=216';
import { LINE_MAX, roadId } from './shared.js?v=216';
import { bus } from './bus.js?v=216';
const KEY = 'fow:road:v1', N = 2048, REACH = 2.1, STEP = 1.1, MAX = 6000, RUB = 1.5;
export const ROAD_EDGE = 0.4; // 이보다 크면 길 위(가운데에서 약 1.25m)

/** 땅 재질의 색 뒤에 붙는 조각: 들쭉날쭉한 가장자리, 바퀴 자국 두 줄, 잔돌 */
export const ROAD_PARS = `uniform sampler2D uRoad; uniform float uRoadHalf; float roadK = 0.0;
  float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }`;
export const ROAD_FRAG = `{ float wide = max(length(fwidth(vAt.xz)) * 2.3, 0.02), m = texture2D(uRoad, vAt.xz / (2.0 * uRoadHalf) + 0.5).r; if (m > 0.02) {
    float a = rn(vAt.xz * 1.3), b = rn(vAt.xz * 5.0), e = m + (a - 0.5) * 0.26 + (b - 0.5) * 0.12, d = (1.0 - m) * ${REACH.toFixed(2)};
    roadK = smoothstep(0.34, 0.40, e); vec3 dirt = mix(vec3(0.70, 0.53, 0.33), vec3(0.80, 0.65, 0.44), smoothstep(0.35, 0.65, a));
    dirt = mix(dirt, vec3(0.60, 0.43, 0.26), 0.5 * smoothstep(0.30, 0.08, abs(d - 0.62)) * (0.55 + 0.45 * b)); // 바퀴 자국
    dirt = mix(dirt, vec3(0.50, 0.36, 0.21), 0.6 * (1.0 - smoothstep(0.36, 0.47, e))); // 파인 가장자리
    dirt *= 0.95 + 0.1 * rn(vAt.xz * 17.0);
    vec2 g = vAt.xz * 2.3, c = floor(g); float r = rh(c); if (r > 0.80) { vec2 q = fract(g) - vec2(0.3 + 0.4 * rh(c + 7.0), 0.3 + 0.4 * rh(c + 13.0)); float s = 0.09 + 0.12 * rh(c + 3.0), l = length(q * vec2(1.0, 1.35)); float w = wide;
      dirt = mix(dirt, vec3(0.42, 0.30, 0.19), 0.55 * (1.0 - smoothstep(s, s + w, length((q - vec2(0.02, 0.05)) * vec2(1.0, 1.35))))); dirt = mix(dirt, mix(vec3(0.83, 0.76, 0.66), vec3(0.66, 0.60, 0.54), rh(c + 21.0)), 1.0 - smoothstep(s, s + w, l)); }
    diffuseColor.rgb = mix(diffuseColor.rgb, dirt, roadK); } }`;

export function createRoad(g) {
  const { player, toast, sound, half } = g, data = new Uint8Array(N * N), tex = g.tex, CELL = half * 2 / N; tex.image = { data, width: N, height: N }; tex.needsUpdate = true;
  //  줄마다 낸 사람(o)을 붙여 둔다. 없으면 내가 방금 냈거나 주인 없는 길이다. 남의 길은 치우는 권한이 있을 때만 지운다
  const tag = (l, o) => { if (o) l.o = o; return l; }, theirs = (l) => bus.multi && !!l.o && l.o !== bus.pid && !bus.can('estate');
  let lines = []; const count = () => lines.reduce((n, l) => n + l.length, 0);
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, k = L ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0; return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); };
  const px = (v) => (v + half) / CELL - 0.5, cl = (v) => Math.min(N - 1, Math.max(0, v));
  /** 선분 하나를 그림에 찍는다. box가 있으면 그 안에만 */
  function stamp(a, b, box = [0, 0, N - 1, N - 1]) {
    const i0 = Math.max(box[0], Math.floor(px(Math.min(a[0], b[0]) - REACH))), i1 = Math.min(box[2], Math.ceil(px(Math.max(a[0], b[0]) + REACH))), j0 = Math.max(box[1], Math.floor(px(Math.min(a[1], b[1]) - REACH))), j1 = Math.min(box[3], Math.ceil(px(Math.max(a[1], b[1]) + REACH)));
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { const v = 255 * (1 - segD((i + 0.5) * CELL - half, (j + 0.5) * CELL - half, a, b) / REACH), k = j * N + i; if (v > data[k]) data[k] = v; }
    tex.needsUpdate = true;
  }
  const base = () => { for (const l of g.paths || []) for (let i = 1; i < l.length; i += 1) stampBase(l[i - 1], l[i]); }; let stampBase = (a, b) => stamp(a, b);
  const each = (fn) => { for (const l of lines) for (let i = 1; i < l.length; i += 1) fn(l[i - 1], l[i], l, i); };
  function redraw(x, z, r) { // 지운 둘레만 다시 그린다
    const box = r === undefined ? [0, 0, N - 1, N - 1] : [cl(Math.floor(px(x - r))), cl(Math.floor(px(z - r))), cl(Math.ceil(px(x + r))), cl(Math.ceil(px(z + r)))];
    for (let j = box[1]; j <= box[3]; j += 1) data.fill(0, j * N + box[0], j * N + box[2] + 1); each((a, b) => stamp(a, b, box)); stampBase = (a, b) => stamp(a, b, box); base(); tex.needsUpdate = true;
  }
  /** 이 자리가 얼마나 길 가운데인가(0~1) */
  const at = (x, z) => { const i = Math.floor(px(x) + 0.5), j = Math.floor(px(z) + 0.5); return i < 0 || j < 0 || i >= N || j >= N ? 0 : data[j * N + i] / 255; };

  const flat = (l) => l.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]), idOf = (l) => roadId(flat(l)); let send = null, known = new Set();
  const save = () => { if (send) sync(); else store(KEY, JSON.stringify({ lines: lines.filter((l) => l.length > 1).map(flat) })); };
  /** 함께하기: 서버가 아는 줄과 견줘 바뀐 줄만 보낸다 */
  function sync() { const now = new Map(lines.filter((l) => l.length > 1).map((l) => { const f = flat(l); return [roadId(f), f]; })), del = [...known].filter((k) => !now.has(k)), add = [...now].filter(([k]) => !known.has(k)).map(([, f]) => f); known = new Set(now.keys());
    while (del.length || add.length) { const A = []; let n = 0; while (add.length && A.length < 20 && n + add[0].length < 700) { n += add[0].length; A.push(add.shift()); } send({ t: 'r', del: del.splice(0, 80), add: A }); } }
  /** 서버에서 온 줄. first면 통째로 바꾼다. 내가 길을 내는 중이면 되돌리기용 사본에도 함께 넣는다 */
  function remote(add = [], del = [], first = false, by = []) {
    if (first) { M = null; lines = []; known = new Set(); } const gone = new Set(del), boxes = [], strip = (L) => L.filter((l) => { if (!gone.size || l.length < 2 || !gone.has(idOf(l))) return true; boxes.push(l); return false; }); lines = strip(lines); if (M) { M.was = strip(M.was); if (M.line && !lines.includes(M.line)) M.line = null; } for (const k of del) known.delete(k);
    for (const [n, f] of add.entries()) { const k = roadId(f); if (known.has(k)) continue; known.add(k); const l = tag(Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 10, f[i * 2 + 1] / 10]), by[n]); lines.push(l); M?.was.push(tag(l.slice(), l.o)); if (!first) for (let i = 1; i < l.length; i += 1) stamp(l[i - 1], l[i]); }
    if (first) redraw(); else for (const l of boxes) { const X = l.map((q) => q[0]), Z = l.map((q) => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z); redraw((a + b) / 2, (c + d) / 2, Math.max(b - a, d - c) / 2 + REACH + 1); }
  }
  try { let n = 0; for (const l of JSON.parse(load(KEY) || 'null')?.lines || []) { if (!Array.isArray(l) || l.length < 4 || l.length % 2 || !l.every((v) => Number.isFinite(v) && Math.abs(v) <= half * 10)) continue; n += l.length / 2; if (n > MAX) break; lines.push(Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 10, l[i * 2 + 1] / 10])); } each((a, b) => stamp(a, b)); } catch (_) { lines = []; /* 길 없이 시작 */ }

  base();

  /** 이 자리의 흙길을 누가 냈는가. 길이 아니거나 주인이 없으면 빈 글자 */
  function owner(x, z, r = 1.1) { if (!bus.multi) return ''; let o = '', low = r; each((a, b, l) => { const d = l.o ? segD(x, z, a, b) : 9; if (d < low) { low = d; o = l.o; } }); return !o ? '' : o === bus.pid ? '내가 낸 길이에요' : `${bus.nameOf(o)}이 낸 길이에요`; }

  // ── 길 내기·지우기
  let M = null; // { rub, line, from, was, m, warn }
  const here = () => [player.x, player.z], copy = () => lines.map((l) => tag(l.slice(), l.o));
  function start(rub = false) { if (!g.may('road')) return false; if (rub && !lines.length) { toast('아직 낸 길이 없어요'); return false; } g.busy(); M = { rub, line: null, from: here(), last: here(), was: copy(), m: 0, warn: 0, dirty: false }; toast(rub ? '지울 길 위를 걸어요' : '걸어가는 대로 흙길이 나요', 3200); return true; }
  const covered = (x, z, mine) => { for (const l of g.paths || []) for (let i = 1; i < l.length; i += 1) if (segD(x, z, l[i - 1], l[i]) < 0.6) return true; for (const l of lines) for (let i = 1; i < l.length; i += 1) { if (l === mine && i > l.length - 5) continue; if (segD(x, z, l[i - 1], l[i]) < 0.45) return true; } return false; };
  /** 그려 둔 끝자락까지 길에 담고 줄을 끊는다. 화면에만 있고 저장되지 않는 길이 남지 않게 */
  function cut() { if (M.from && M.tip) { if (!M.line) { M.line = tag([M.from], bus.pid); lines.push(M.line); } M.line.push(M.tip); M.m += Math.hypot(M.tip[0] - M.from[0], M.tip[1] - M.from[1]); M.dirty = true; } M.line = M.from = M.tip = null; }
  function lay(p) {
    const why = g.blocked(p[0], p[1]); if (why) { cut(); if (M.warn <= 0) { M.warn = 5; toast(why); } return; }
    if (!M.from) { M.from = p; return; } if (count() >= MAX) { if (M.warn <= 0) { M.warn = 5; toast('길을 더 낼 수 없어요. 안 쓰는 길을 지워 주세요'); } return; }
    const d = Math.hypot(p[0] - M.from[0], p[1] - M.from[1]), done = covered(p[0], p[1], M.line);
    if (done && !M.line) { M.from = p; return; } // 이미 길인 곳을 걷는 중
    if (!done) { stamp(M.from, p); M.tip = p; } if (d < STEP && !done) return;
    if (!M.line) { M.line = tag([M.from], bus.pid); lines.push(M.line); } M.line.push(p); if (done) stamp(M.from, p); M.m += d; M.from = p; M.tip = null; M.dirty = true; if (done) M.line = null; else if (send && M.line.length >= LINE_MAX) { M.line = tag([p], bus.pid); lines.push(M.line); } // 함께하기에서는 긴 줄을 나눠 보낸다
  }
  function rub(p) {
    let hit = false, shut = false; const next = []; for (const l of lines) { if (!l.some((q, i) => (i ? segD(p[0], p[1], l[i - 1], q) : 9) < RUB)) { next.push(l); continue; } if (theirs(l)) { shut = true; next.push(l); continue; } hit = true; let run = tag([], l.o); l.forEach((q, i) => { if (i && segD(p[0], p[1], l[i - 1], q) < RUB && run.length) { if (run.length > 1) next.push(run); run = tag([], l.o); } if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= RUB) run.push(q); }); if (run.length > 1) next.push(run); }
    if (hit) { lines = next; M.dirty = true; redraw(p[0], p[1], RUB + STEP * 2 + REACH + 1); }
    if (shut && !hit && M.warn <= 0) { M.warn = 5; toast(`${owner(p[0], p[1], RUB)}. 낸 사람만 지울 수 있어요`, 3200); } return hit;
  }
  const puff = (n) => g.burst('dust', n, player.x, player.y + 0.08, player.z, { v: 0.7, up: 0.6, g: 0.5, w: 0.5, s: 0.42, life: 0.6 });
  function finish(quiet) { if (!M) return; if (!M.rub) cut(); const { m, rub: r, dirty } = M; M = null; if (dirty) { save(); } if (quiet) return; if (!r && m > 3) { sound.road('done'); toast(`🛤️ ${Math.round(m)}m 흙길을 냈어요`, 3200); } else toast(r && dirty ? '길을 지운 자리에 풀이 돌아왔어요' : '길 내기를 마쳤어요'); }
  function undo() { if (!M) return; const had = M.dirty; lines = M.was; M = null; redraw(); save(); if (had) sound.road('back'); toast(had ? '이번에 바꾼 길을 되돌렸어요' : '길 내기를 그만뒀어요'); }
  function swap() { if (!M) return; if (!M.rub && !lines.length) { toast('아직 낸 길이 없어요'); return; } if (!M.rub) cut(); const { was, dirty, m } = M; M = { rub: !M.rub, line: null, from: here(), last: here(), was, dirty, m, warn: 0 }; sound.wood('nut'); }
  let kept = 0, scrape = 0;
  function update(dt) {
    if (!M) return; if (g.away()) { finish(true); return; } M.warn -= dt; kept += dt; if (kept > 4) { kept = 0; if (M.dirty) save(); }
    const p = here(), d = Math.hypot(p[0] - M.last[0], p[1] - M.last[1]); if (d < 0.25) return; if (d > 4 && !M.rub) cut(); M.last = p; // 순간이동한 자리는 잇지 않는다
    if (M.rub) { if (rub(p)) { puff(2); if ((scrape += 1) % 2) sound.road('rub'); } } else { lay(p); if (M.from && Math.random() < 0.5) puff(1); }
  }
  const prompt = () => (M.rub ? 'E · 마치기  ·  R 길 내기로 바꾸기  ·  X 되돌리기' : `${M.m > 1 ? `🛤️ ${Math.round(M.m)}m  ·  ` : ''}E · 마치기  ·  R 지우기로 바꾸기  ·  X 되돌리기`);
  const opts = () => [['🛤️', '흙길 내기', () => start()], ...(at(player.x, player.z) > 0.2 ? [['🌱', '흙길 지우기', () => start(true)]] : [])];
  /** 지도에 그리기 */
  function draw(ctx, to) { ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; for (const [w, c] of [[7, 'rgba(120,84,52,.55)'], [4.4, '#e9cf9f']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (const l of lines) l.forEach(([x, z], i) => (i ? ctx.lineTo(to(x), to(z)) : ctx.moveTo(to(x), to(z)))); ctx.stroke(); } ctx.restore(); }
  return { remote, link(fn) { send = fn; }, start, finish, undo, swap, update, prompt, opts, at, owner, draw, on: (x, z) => at(x, z) > ROAD_EDGE, get busy() { return !!M; }, get lines() { return lines; }, get rubbing() { return !!M?.rub; } };
}
