// 클로드가 게임을 직접 조작하는 창구. 브라우저 콘솔에서는 window.mongeul 로 쓴다.
//  사람이 하는 것과 똑같은 동작만 한다: 순간이동·아이템 만들기·낚시 확률 바꾸기는 없다.
//  이동 키를 누르거나 화면을 클릭하면 조작권은 바로 사람에게 돌아간다.
export function createBot(g) {
  const { player, half, waterY } = g, S = 1.5, N = Math.floor(half * 2 / S) + 1;
  const cellOf = (v) => Math.max(0, Math.min(N - 1, Math.round((v + half) / S))), posOf = (i) => i * S - half;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let on = false, auto = false, path = null, run = false, face = null, job = 0, doing = '', stuck = 0, last = null, walkMap = null, stopReason = '';

  const free = (x, z) => { if (g.groundAt(x, z) < waterY - 0.3) return false; const c = g.collide(x, z, 0.5); return c.x === x && c.z === z; };
  const walkable = (k) => { walkMap ||= new Uint8Array(N * N); if (!walkMap[k]) walkMap[k] = free(posOf(k % N), posOf(Math.floor(k / N))) ? 1 : 2; return walkMap[k] === 1; };
  const clear = (a, b) => { const d = dist(a, b), n = Math.ceil(d / 0.5); for (let i = 0; i <= n; i += 1) { const t = n ? i / n : 0; if (!free(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; };

  /** A* 길 찾기. 닿을 수 없으면 가장 가까이 갈 수 있는 곳까지 */
  function findPath(goal) {
    const start = { x: player.x, z: player.z }; if (dist(start, goal) < 30 && clear(start, goal)) return { path: [goal], reached: true };
    let s = -1, sd = 1e9; const si = cellOf(start.x), sj = cellOf(start.z);
    for (let i = si - 3; i <= si + 3; i += 1) for (let j = sj - 3; j <= sj + 3; j += 1) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = j * N + i, d = Math.hypot(posOf(i) - start.x, posOf(j) - start.z); if (d < sd && walkable(k)) { sd = d; s = k; } }
    if (s < 0) return null;
    const cost = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), heap = [];
    const h = (k) => Math.hypot(posOf(k % N) - goal.x, posOf(Math.floor(k / N)) - goal.z);
    const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let m = i; const l = i * 2 + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    cost[s] = 0; push(h(s), s); let best = s, bestH = h(s);
    while (heap.length) {
      const [, k] = pop(); if (done[k]) continue; done[k] = 1; const hk = h(k); if (hk < bestH) { bestH = hk; best = k; } if (hk < S) break;
      const i = k % N, j = Math.floor(k / N);
      for (let di = -1; di <= 1; di += 1) for (let dj = -1; dj <= 1; dj += 1) {
        const a = i + di, b = j + dj; if ((!di && !dj) || a < 0 || b < 0 || a >= N || b >= N) continue; const q = b * N + a;
        if (done[q] || !walkable(q) || (di && dj && (!walkable(j * N + a) || !walkable(b * N + i)))) continue;
        const c = cost[k] + (di && dj ? 1.414 : 1) * S; if (c < cost[q]) { cost[q] = c; from[q] = k; push(c + h(q), q); }
      }
    }
    const raw = []; for (let k = best; k >= 0; k = from[k]) raw.push({ x: posOf(k % N), z: posOf(Math.floor(k / N)) }); raw.reverse();
    const endPoint = raw[raw.length - 1], reached = bestH < S * 1.5; if (reached && clear(endPoint, goal)) raw.push(goal);
    const out = []; let i = 0; while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 24); while (j > i + 1 && !clear(raw[i], raw[j])) j -= 1; out.push(raw[j]); i = j; } // 곧게 펴기
    return { path: out.length ? out : [endPoint], reached };
  }
  const left = () => { if (!path) return 0; let d = 0, p = player; for (const q of path) { d += dist(p, q); p = q; } return d; };
  const turnTo = (want, rate) => { const d = Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw)); player.yaw += Math.max(-rate, Math.min(rate, d)); return Math.abs(d) < 0.03; };
  /** 매 프레임: 갈 방향을 돌려준다 */
  function steer(dt) {
    if (!on) return null;
    if (face !== null && !path) { if (turnTo(face, dt * 1.8)) face = null; return null; }
    if (!path) return null;
    while (path.length && dist(player, path[0]) < (path.length > 1 ? 0.8 : 0.35)) path.shift();
    if (!path.length) { path = null; return null; }
    const d = dist(player, path[0]), x = (path[0].x - player.x) / d, z = (path[0].z - player.z) / d;
    turnTo(Math.atan2(-x, -z), dt * 2.2); player.pitch += (-0.16 - player.pitch) * Math.min(1, dt * 2);
    last ||= { x: player.x, z: player.z, t: 0 }; last.t += dt;
    if (last.t > 1.2) { stuck = dist(player, last) < 0.5 ? stuck + 1 : 0; last = null; if (stuck >= 2) { stuck = 0; const goal = path[path.length - 1], again = findPath(goal); if (again && !(again.path.length === 1 && dist(again.path[0], player) < 1)) path = again.path; else path = null; } }
    return { x, z, run };
  }
  function show(text) { doing = text; g.badge(on ? text : null, auto); }
  function take(text) { if (!on) { on = true; stopReason = ''; } show(text); g.refresh(); job += 1; return job; }
  function release(why = '') { if (!on) return; on = false; auto = false; path = null; face = null; job += 1; stopReason = why; g.badge(null); g.refresh(); }
  /** 오래 걸리는 일은 최대 waitSec초만 기다렸다가 지금 상태를 돌려주고, 일은 계속한다 */
  const within = (promise, sec) => sec === Infinity ? promise : Promise.race([promise, sleep(sec * 1000).then(() => ({ ...state(), note: '아직 하는 중' }))]);
  const mine = (id) => on && job === id;

  function resolve(to) {
    if (typeof to === 'string') { const key = Object.keys(g.places).find((k) => k === to) || Object.keys(g.places).find((k) => k.includes(to)); if (!key) throw new Error(`모르는 곳: ${to}. 아는 곳: ${Object.keys(g.places).join(', ')}`); return { ...g.places[key], name: key }; }
    if (!to || !Number.isFinite(to.x) || !Number.isFinite(to.z)) throw new Error('장소 이름이나 {x, z}가 필요해요'); return { x: to.x, z: to.z };
  }
  const calmDown = async () => { for (let i = 0; i < 200 && (g.tent.busy || g.tent.doing === 'sleep'); i += 1) await sleep(100); };
  const outside = async () => { await calmDown(); if (g.tent.inside) { g.tent.stand(); await g.tent.leave(); } return !g.tent.inside; };
  async function walk(id, p, fast) {
    if (g.sitting()) g.setSitting(false);
    if (!(await outside())) return false; if (!mine(id)) return false; walkMap = null; // 텐트는 옮겨질 수 있다
    const r = findPath(p); if (!r) return false; run = !!fast; stuck = 0; last = null; face = null; path = r.path;
    while (mine(id) && path) await sleep(60);
    return mine(id) && dist(player, p) < 1.6;
  }
  const goTo = (to, { run: fast = false, waitSec = 30 } = {}) => { const p = resolve(to), id = take(`${p.name || '산책길'}(으)로 걷는 중`.replace('(으)로', p.name ? ' 쪽으로' : '을')); return within((async () => { const ok = await walk(id, p, fast); if (!mine(id)) return state(); if (p.yaw !== undefined) face = p.yaw; show('풍경을 보는 중'); return { arrived: ok, ...state() }; })(), waitSec); };
  const pick = (type = null, { count = 1, run: fast = false, waitSec = 30 } = {}) => {
    const id = take('꽃과 열매를 줍는 중'), got = [], skip = new Set();
    return within((async () => {
      while (mine(id) && got.length < count) {
        const c = g.pickups.filter((q) => !q.takenAt && !skip.has(q) && g.canHold(q.type) && (!type || q.type === type || g.goods[q.type].name.includes(type))).sort((a, b) => dist(a, player) - dist(b, player))[0]; if (!c) break;
        await walk(id, c, fast); if (!mine(id)) break;
        await sleep(250); if (dist(player, c) < 2.4 && g.nearest() === c) { g.tryPickup(); if (c.takenAt) { got.push(g.goods[c.type].name); await sleep(500); continue; } }
        skip.add(c); if (skip.size > 12) break;
      }
      if (mine(id)) show('풍경을 보는 중'); return { got, ...state() };
    })(), waitSec);
  };
  const fish = ({ count = 1, keep = true, waitSec = 38 } = {}) => {
    const id = take('낚시하는 중'), got = [];
    return within((async () => {
      await outside(); if (!g.fishing.active && !g.fishing.start()) { if (mine(id)) show('풍경을 보는 중'); return { got, note: '여기서는 물에 닿지 않아요. 낚시터로 먼저 가야 해요', ...state() }; }
      while (mine(id) && got.length < count && g.fishing.active) {
        const s = g.fishing.state;
        if (s.phase === 'bite') { await sleep(450 + Math.random() * 500); if (mine(id) && g.fishing.state?.phase === 'bite') g.fishing.press(); }
        else if (s.phase === 'show') { await sleep(1800); if (!mine(id)) break; const f = g.fishing.state; if (f?.phase !== 'show') continue; got.push(f.type === 'letter' ? { letter: g.letterText() } : { name: g.goods[f.type].name, cm: f.cm, first: f.info.first }); if (f.type === 'letter') { await sleep(2500); g.closeLetter(); } else g.fishing.settle(typeof keep === 'function' ? !!keep(f.type, f.cm) : keep); }
        await sleep(60);
      }
      if (mine(id)) { while (g.fishing.state?.phase === 'free') await sleep(60); g.setSitting(false); g.setSitting(true); show('물가에 앉아 쉬는 중'); }
      return { got, ...state() };
    })(), waitSec);
  };
  const sit = () => { take('앉아서 쉬는 중'); path = null; if (g.tent.inside) { g.tent.tea(); return state(); } if (!g.sitting()) g.setSitting(true); return state(); };
  const watch = ({ sec = 30, waitSec = 45 } = {}) => {
    const id = take('누워서 하늘을 보는 중'); path = null; face = null;
    return within((async () => { if (!(await outside()) || !mine(id)) return state(); const ok = g.gaze.start(), end = performance.now() + sec * 1000; while (mine(id) && g.gaze.active && performance.now() < end) await sleep(100); if (mine(id)) { g.setSitting(false); show('풍경을 보는 중'); } return { ok, sky: g.gaze.book.filter((q) => g.gaze.log.found[q.id]).map((q) => q.name), wishes: g.gaze.log.wishes, ...state() }; })(), waitSec);
  };
  const cookDo = ({ items = null, waitSec = 75 } = {}) => {
    const id = take('요리하러 가는 중'); path = null; face = null;
    return within((async () => {
      if (!(await outside()) || !mine(id)) return state(); const types = items || g.cook.suggest(); if (!types) return { ok: false, why: g.count('water') ? '재료가 모자라요' : '물이 없어요. 물가에서 물을 떠 와야 해요', ...state() };
      const a = Math.atan2(player.x - g.fire.x, player.z - g.fire.z); if (!(await walk(id, { x: g.fire.x + Math.sin(a) * 2.3, z: g.fire.z + Math.cos(a) * 2.3 }, false)) || !mine(id)) return { ok: false, ...state() };
      face = Math.atan2(player.x - g.fire.x, player.z - g.fire.z); await sleep(700); if (!mine(id)) return state(); show('모닥불에서 요리하는 중');
      const made = g.cook.begin(types); while (mine(id) && g.cook.active) await sleep(100); if (mine(id)) show('맛있게 먹는 중'); return { ok: !!made, dish: made ? g.cook.book.find((d) => d.id === made).name : null, ...state() };
    })(), waitSec);
  };
  const stand = () => { take('풍경을 보는 중'); g.tent.stand(); if (g.sitting()) g.setSitting(false); return state(); };
  const look = async (to) => { // 장소 이름, {x,z}, 또는 북·동·남·서
    const dirs = { 북: 0, 서: Math.PI / 2, 남: Math.PI, 동: -Math.PI / 2 }, id = take(g.sitting() ? '앉아서 쉬는 중' : '둘러보는 중'); path = null;
    if (to in dirs) face = dirs[to]; else { const p = resolve(to); face = Math.atan2(-(p.x - player.x), -(p.z - player.z)); }
    for (let i = 0; i < 80 && mine(id) && face !== null; i += 1) await sleep(50); return state();
  };
  const stop = () => { take('풍경을 보는 중'); g.tent.stand(); path = null; face = null; if (g.sitting()) g.setSitting(false); return state(); };
  // 텐트: 들어가기·자기·차·등불·나오기·옮겨 치기
  async function goIn(id) { await calmDown(); if (g.tent.inside) return true; await walk(id, g.tent.front(), false); return mine(id) && g.tent.nearDoor() && g.tent.enter(); }
  const tentDo = ({ act = 'enter', until = '새벽', waitSec = 40 } = {}) => {
    const id = take(act === 'leave' ? '텐트에서 나오는 중' : act === 'pitch' ? '텐트를 치는 중' : '텐트로 가는 중');
    return within((async () => {
      let ok = false;
      if (act === 'leave') ok = await outside();
      else if (act === 'pitch') { if (await outside()) ok = g.tent.pitch(); }
      else if (await goIn(id) && mine(id)) {
        await sleep(600); ok = true;
        if (act === 'tea') { show('텐트에서 차를 마시는 중'); g.tent.tea(); }
        else if (act === 'lamp') g.tent.light();
        else if (act === 'sleep') { const code = Object.keys(g.tent.WAKE).find((k) => g.tent.WAKE[k][0] === until); if (!code) throw new Error('새벽·한낮·노을·밤 중에서 골라 주세요'); show('텐트에서 자는 중'); g.tent.lie(); await sleep(1500); ok = mine(id) && await g.tent.sleepTo(code); }
      }
      if (mine(id) && act !== 'tea') show(g.tent.inside ? '텐트에서 쉬는 중' : '풍경을 보는 중'); return { ok, ...state() };
    })(), waitSec);
  };
  // 몽실이: 다가가서 쓰다듬기·간식·함께 걷기
  const awake = () => g.mongsil.all.filter((m) => !g.mongsil.asleep(m));
  const mong = ({ act = 'pet', name = null, waitSec = 40, range = 1e9 } = {}) => {
    const id = take('몽실이에게 가는 중');
    return within((async () => {
      if (g.tent.inside && act === 'pet' && g.mongsil.pal && !name) { const ok = g.tent.petGuest(); show('텐트에서 쉬는 중'); return { ok, ...state() }; }
      const M = g.mongsil, list = (name ? M.all.filter((m) => M.nameOf(m) === name || m.name === name) : act === 'bye' ? [M.pal].filter(Boolean) : awake()).filter((m) => dist(m, player) < range).sort((a, b) => dist(a, player) + (M.isPal(a) ? 60 : 0) - dist(b, player) - (M.isPal(b) ? 60 : 0)), m = list[0]; // 옆의 친구보다 야생 몽실이를 먼저
      if (!m) { if (mine(id)) show('풍경을 보는 중'); return { ok: false, note: '만날 수 있는 몽실이가 없어요', ...state() }; }
      for (let i = 0; i < 6 && mine(id) && dist(m, player) > 2.4; i += 1) { const k = Math.max(0, 1 - 1.8 / dist(m, player)); await walk(id, { x: player.x + (m.x - player.x) * k, z: player.z + (m.z - player.z) * k }, false); await sleep(400); }
      let ok = false; if (mine(id) && dist(m, player) < 3.4) { face = Math.atan2(-(m.x - player.x), -(m.z - player.z)); await sleep(500); show('몽실이와 노는 중'); ok = act === 'snack' ? M.feed(m) : act === 'flower' ? M.giveFlower(m) : act === 'follow' ? M.isPal(m) || M.walkWith(m) : act === 'bye' ? M.walkWith(m) : M.pet(m); await sleep(1800); }
      if (mine(id)) show('풍경을 보는 중'); return { ok, who: M.nameOf(m), hearts: M.hearts(m), ...state() };
    })(), waitSec);
  };
  // 꽃밭 돌보기: 거두고, 물 주고, 빈 땅에는 여유 있는 것을 심는다
  const spare = () => g.garden.choices().filter((k) => k.startsWith('seed') || g.count(k) > 2).sort((a, b) => (b.startsWith('seed') - a.startsWith('seed')) || g.count(b) - g.count(a))[0];
  const chore = (p) => { const s = g.garden.stage(p); return s === 2 ? (g.canHold(p.t) ? 'harvest' : null) : s < 0 ? (spare() ? 'plant' : null) : g.garden.wet(p) ? null : 'water'; };
  const tend = ({ count = 12, waitSec = 40 } = {}) => {
    const id = take('꽃밭으로 가는 중'), did = { harvest: 0, water: 0, plant: 0 };
    return within((async () => {
      if (await walk(id, g.garden.front, false)) { show('꽃밭을 돌보는 중'); for (const p of g.garden.plots.slice().sort((a, b) => Math.round(a.z * 2) - Math.round(b.z * 2) || a.x - b.x)) {
        if (!mine(id) || did.harvest + did.water + did.plant >= count) break; const what = chore(p); if (!what) continue;
        await walk(id, { x: p.x, z: p.z + 0.75 }, false); if (!mine(id)) break; face = 0; await sleep(500); if (what === 'plant' ? g.garden.plant(p, spare()) : g.garden[what](p)) did[what] += 1; await sleep(1300);
      } }
      if (mine(id)) show('풍경을 보는 중'); return { did, ...state() };
    })(), waitSec);
  };
  // 나무 베기: 가까운 나무로 가서 박자에 맞춰 베고 나무토막을 줍는다. 만들기·놓기도 할 수 있다
  const chop = ({ waitSec = 60, range = 80 } = {}) => {
    const id = take('나무를 베러 가는 중'), W = g.wood;
    return within((async () => {
      if (!(await outside()) || !mine(id)) return state(); if (!g.count('stone') && !g.count('axe')) { show('풍경을 보는 중'); return { ok: false, why: '돌멩이가 없어요', ...state() }; }
      const list = W.trees.filter((q) => !q.gone && W.S.felled[q.id] === undefined && dist(q, player) < range && !W.guarded(q)).sort((a, b) => dist(a, player) - dist(b, player)).slice(0, 5); let ok = false;
      for (const q of list) {
        const a = Math.atan2(player.x - q.x, player.z - q.z); await walk(id, { x: q.x + Math.sin(a) * (q.r + 1), z: q.z + Math.cos(a) * (q.r + 1) }, false); if (!mine(id)) break; if (dist(q, player) > q.r + 1.7) continue;
        face = Math.atan2(player.x - q.x, player.z - q.z); await sleep(700); if (!mine(id) || !W.chop(q)) break; show('나무를 베는 중');
        while (mine(id) && W.chopping) { if (W.onBeat()) { W.hit(); await sleep(250); } await sleep(25); } if (!mine(id)) { W.stopChop(); break; } ok = W.S.felled[q.id] !== undefined; break;
      }
      if (ok && mine(id)) { await sleep(900); const c = g.pickups.filter((q) => q.type === 'log').sort((a, b) => dist(a, player) - dist(b, player))[0]; if (c) { await walk(id, c, false); if (mine(id) && g.nearest()?.type === 'log') g.tryPickup(); } }
      if (mine(id)) show('풍경을 보는 중'); return { ok, ...state() };
    })(), waitSec);
  };
  // 나무 놀이: 흔들어 열매 줍기, 기대어 쉬기 · 그네 타기 · 사진
  const toTree = async (id, list) => { for (const q of list.sort((a, b) => dist(a, player) - dist(b, player)).slice(0, 5)) { const a = Math.atan2(player.x - q.x, player.z - q.z); await walk(id, { x: q.x + Math.sin(a) * (q.r + 1), z: q.z + Math.cos(a) * (q.r + 1) }, false); if (!mine(id)) return null; if (dist(q, player) < q.r + 1.7) { face = Math.atan2(player.x - q.x, player.z - q.z); await sleep(700); return mine(id) ? q : null; } } return null; };
  const shake = ({ kind = null, waitSec = 45, range = 80 } = {}) => {
    const id = take('나무로 가는 중'), W = g.wood, kinds = { 참나무: [0, 1], 벚나무: [2], 소나무: [3] }[kind];
    return within((async () => {
      if (!(await outside()) || !mine(id)) return state(); const fresh = W.trees.filter((q) => !q.gone && W.S.felled[q.id] === undefined && dist(q, player) < range && (!kinds || kinds.includes(q.kind)) && W.S.days - (W.S.shaken[q.id] ?? -9) > 0.6), q = await toTree(id, fresh); let ok = false, n = 0;
      if (q && W.play.shake(q)) { show('나무를 살살 흔드는 중'); while (mine(id) && W.play.shaking) await sleep(60); ok = true; await sleep(1400); for (let i = 0; i < 4 && mine(id); i += 1) { const c = g.pickups.filter((p) => (p.type === 'acorn' || p.type === 'cone') && dist(p, player) < 9).sort((a, b) => dist(a, player) - dist(b, player))[0]; if (!c || !g.canHold(c.type)) break; await walk(id, c, false); if (!mine(id) || dist(c, player) > 2.4) break; face = Math.atan2(player.x - c.x, player.z - c.z); await sleep(250); if (g.nearest()?.type !== c.type) break; g.tryPickup(); n += 1; await sleep(500); } }
      if (mine(id)) show('풍경을 보는 중'); return { ok, picked: n, ...state() };
    })(), waitSec);
  };
  const lean = ({ waitSec = 40, range = 80 } = {}) => { const id = take('나무 그늘로 가는 중'); return within((async () => { if (!(await outside()) || !mine(id)) return state(); const q = await toTree(id, g.wood.trees.filter((t) => !t.gone && g.wood.S.felled[t.id] === undefined && dist(t, player) < range)); const ok = !!q && g.wood.play.lean(q); face = null; show(ok ? '나무에 기대어 쉬는 중' : '풍경을 보는 중'); return { ok, ...state() }; })(), waitSec); };
  const swing = ({ sec = 25, waitSec = 45 } = {}) => {
    const id = take('그네로 가는 중'); return within((async () => {
      const q = g.wood.S.things.filter((t) => t.k === 'swing').sort((a, b) => dist(a, player) - dist(b, player))[0]; if (!q || !(await outside()) || !mine(id)) { if (mine(id)) show('풍경을 보는 중'); return { ok: false, ...state() }; } const a = Math.atan2(player.x - q.x, player.z - q.z); await walk(id, { x: q.x + Math.sin(a) * 1.7, z: q.z + Math.cos(a) * 1.7 }, false); if (!mine(id) || dist(q, player) > 3 || !g.wood.play.mount(q)) { if (mine(id)) show('풍경을 보는 중'); return { ok: false, ...state() }; }
      show('그네를 타는 중'); face = null; const end = performance.now() + sec * 1000; let pushed = 0; while (mine(id) && g.wood.play.ride && performance.now() < end) { const r = g.wood.play.ride; if (Math.sin(r.ph) < -0.8 && performance.now() - pushed > 1500) { pushed = performance.now(); g.wood.play.pump(); } await sleep(50); } if (mine(id)) { g.setSitting(false); show('풍경을 보는 중'); } return { ok: true, ...state() };
    })(), waitSec);
  };
  const skip = async ({ waitSec = 20 } = {}) => { const id = take('물수제비를 뜨는 중'); return within((async () => { const ok = g.toys.start(); while (ok && mine(id) && g.toys.aiming) { if (g.toys.good() > 0.9) g.toys.toss(); await sleep(12); } while (g.toys.flying) await sleep(50); if (!mine(id)) g.toys.stop(); else show('풍경을 보는 중'); return { ok, best: g.toys.S.best, ...state() }; })(), waitSec); };
  const seek = ({ name = null, waitSec = 45, range = 1e9 } = {}) => { const id = take('숨바꼭질 하자고 하는 중'), M = g.mongsil; return within((async () => {
    if (!(await outside()) || !mine(id)) return state(); const m = M.all.filter((q) => M.friend(q) && !M.asleep(q) && (!name || M.nameOf(q) === name) && dist(q, player) < range).sort((a, b) => dist(a, player) - dist(b, player))[0]; if (!m) { show('풍경을 보는 중'); return { ok: false, note: '함께 놀 친구가 가까이 없어요', ...state() }; }
    for (let i = 0; i < 5 && mine(id) && dist(m, player) > 2.6; i += 1) { const k = Math.max(0, 1 - 1.8 / dist(m, player)); await walk(id, { x: player.x + (m.x - player.x) * k, z: player.z + (m.z - player.z) * k }, false); } if (!mine(id) || !g.seek.start(m)) { if (mine(id)) show('풍경을 보는 중'); return { ok: false, ...state() }; }
    show('숨바꼭질 하는 중'); const had = g.seek.S.found; while (mine(id) && g.seek.counting) await sleep(100); await sleep(1500);
    for (let i = 0; i < 9 && mine(id) && g.seek.phase === 'hide'; i += 1) { const a = Math.atan2(player.x - m.x, player.z - m.z) + (i % 2 ? 1 : -1) * 0.9; if (dist(m, player) > 5) await walk(id, { x: m.x + Math.sin(a) * 2.2, z: m.z + Math.cos(a) * 2.2 }, false); else await walk(id, { x: m.x + Math.sin(a) * 1.6, z: m.z + Math.cos(a) * 1.6 }, false); if (!mine(id)) break; face = Math.atan2(player.x - m.x, player.z - m.z); await sleep(900); }
    if (mine(id)) { if (g.seek.phase === 'hide') g.seek.giveUp(); show('풍경을 보는 중'); } return { ok: g.seek.S.found > had, who: M.nameOf(m), ...state() };
  })(), waitSec); };
  const play = ({ name = null, waitSec = 45 } = {}) => { const id = take('오카리나를 부는 중'); return within((async () => {
    if (!(await outside()) || !mine(id)) return state(); if (g.sitting()) g.setSitting(false); const list = { '몽글 산책': 'walk', '작은 별': 'star', '환희의 노래': 'joy' }; await sleep(300); if (!g.song.open(list[name] || one(Object.values(list)))) { show('풍경을 보는 중'); return { ok: false, ...state() }; }
    let ok = false; await sleep(700); while (mine(id) && g.song.on && !g.song.ending) { g.song.next(); if (g.song.ending) { ok = true; break; } await sleep(430 * g.song.beat); } const crowd = g.song.crowd; await sleep(mine(id) ? 2600 : 0); g.song.stop(true); if (mine(id)) show('풍경을 보는 중'); return { ok, listeners: crowd, ...state() };
  })(), waitSec); };
  //  눈사람: 사람과 똑같이 눈덩이를 굴리며 돌아다니다가 몸통을 놓고, 머리를 굴려 와 올린다
  const snowman = async ({ waitSec = 90 } = {}) => { const id = take('눈덩이를 굴리는 중'), S = g.snow; return within((async () => {
    if (!(await outside()) || !mine(id)) return state(); if (g.sitting()) g.setSitting(false); const had = S.men.length, ok = S.build(), home = { x: player.x, z: player.z }; let turn = R(0, 6.28);
    const until = async (p, done) => { const w = walk(id, p, false); let end = false; w.then(() => { end = true; }); while (mine(id) && !end && !done()) await sleep(60); if (mine(id) && !end) path = null; await sleep(120); };
    const grow = async (size) => { for (let i = 0; i < 14 && mine(id) && S.ball && S.ball.r < size; i += 1) { turn += R(1.4, 2.2); const c = S.ball.base || home; await until({ x: c.x + Math.cos(turn) * 5, z: c.z + Math.sin(turn) * 5 }, () => !S.ball || S.ball.r >= size); } };
    if (ok) { await grow(R(0.42, 0.62)); if (mine(id) && S.enough) { S.press(); await sleep(500); await grow(S.ball.base.r * R(0.72, 0.88)); }
      for (let i = 0; i < 6 && mine(id) && S.ball?.base && !S.near(); i += 1) { const b = S.ball.base, k = Math.min(1, 0.9 / (dist(b, player) || 1)); await until({ x: b.x + (player.x - b.x) * k, z: b.z + (player.z - b.z) * k }, () => !S.ball || S.near()); } if (mine(id) && S.ball?.base && S.near()) { S.press(); while (mine(id) && S.busy) await sleep(100); } }
    if (on && S.busy) S.stop(); if (mine(id)) show('풍경을 보는 중'); return { ok: ok && (S.men.length > had || had >= 6), ...state() };
  })(), waitSec); };
  const lantern = () => { take('풍등을 띄우는 중'); const ok = g.toys.release(); return { ok, ...state() }; };
  const photo = async () => { take(doing || '사진 찍는 중'); const n = g.diary.pics.length; g.diary.snap(true); await sleep(400); return { ok: g.diary.pics.length > n, photos: g.diary.pics.length, diary: g.diary.lines(g.diary.today()) }; };
  const make = (what, { waitSec = 40 } = {}) => { const id = take('무언가 만드는 중'), k = Object.keys(g.made).find((q) => q === what || g.made[q].name.includes(what)); return within((async () => { const ok = !!k && !!g.craft.begin(k); while (mine(id) && g.craft.active) await sleep(100); if (mine(id)) show('풍경을 보는 중'); return { ok, ...state() }; })(), waitSec); };
  const place = (k) => { take('자리를 고르는 중'); const ok = g.wood.startPlace(k) && g.wood.confirm(); if (!ok && g.wood.placing) g.wood.stopPlace(); show('풍경을 보는 중'); return { ok, ...state() }; };
  const say = (text, sec = 6) => { take(doing || '이야기하는 중'); g.say(String(text).slice(0, 80), sec); return true; };
  function state() {
    const near = {}; for (const q of g.pickups) { if (q.takenAt) continue; const d = dist(q, player); if (d < 25) { const n = g.goods[q.type].name; near[n] = Math.min(near[n] ?? 99, Math.round(d)); } }
    return {
      control: on ? (auto ? '자동 산책' : '클로드') : '사람', ...(stopReason && !on ? { why: stopReason } : {}), doing: on ? doing : '', time: g.time(), at: { x: Math.round(player.x), z: Math.round(player.z) },
      places: Object.fromEntries(Object.entries(g.places).map(([k, p]) => [k, Math.round(dist(p, player))])), near, walkLeft: Math.round(left()),
      mongsil: Object.fromEntries(g.mongsil.all.filter((m) => dist(m, player) < 60).map((m) => [`${g.mongsil.nameOf(m)}(${m.id})`, `${Math.round(dist(m, player))}m ${g.mongsil.hearts(m)}${g.mongsil.asleep(m) ? ' 자는 중' : ''}${g.mongsil.isPal(m) ? ' 함께' : ''}`])),
      garden: g.garden.plots.map((p) => (p.t ? `${g.goods[p.t].name} ${['새싹', '봉오리', '활짝'][g.garden.stage(p)]}${g.garden.wet(p) ? '(촉촉)' : ''}` : '빈 땅')), tent: g.tent.inside ? `안 (${g.tent.doing || '서 있음'})` : '밖', sitting: g.sitting(), fishing: g.fishing.state?.phase || null, bag: g.bag(), journal: g.journal(),
    };
  }

  // ───────── 자동 산책 ─────────
  //  걷고, 줍고, 낚시하고, 쉬는 일을 느긋하게 이어 간다. 때와 거리, 방금 한 일을 보고 다음 일을 고른다.
  const R = (a, b) => a + Math.random() * (b - a), one = (list) => list[Math.floor(Math.random() * list.length)];
  const choose = (list) => { let r = Math.random() * list.reduce((a, [, w]) => a + w, 0); for (const [v, w] of list) { r -= w; if (r <= 0) return v; } return list[list.length - 1][0]; };
  const murmur = (chance, ...lines) => { if (Math.random() < chance) g.say(one(lines), 5); };
  let autoRun = 0, before = '', visited = [];
  async function autoLoop() {
    const me = autoRun += 1, alive = () => auto && on && autoRun === me, rest = async (sec) => { const end = performance.now() + sec * 1000; while (alive() && performance.now() < end) await sleep(100); };
    const piers = Object.keys(g.places).filter((k) => k.includes('낚시터')), views = Object.keys(g.places).filter((k) => !k.includes('낚시터') && k !== '텐트');
    const nearer = (names) => choose(names.map((k) => [k, (visited.includes(k) ? 0.25 : 1) * 1e4 / (70 + dist(g.places[k], player)) ** 2]));
    const visit = async (k) => { visited = [k, ...visited].slice(0, 2); return (await goTo(k, { waitSec: Infinity })).arrived; };
    const acts = {
      async pick() {
        const close = g.pickups.filter((q) => !q.takenAt && g.canHold(q.type) && dist(q, player) < 45); if (!close.length) return acts.wander();
        const fresh = close.filter((q) => !g.met(q.type)); const type = one(fresh.length ? fresh : close).type;
        const r = await pick(type, { count: Math.ceil(R(1, 3.5)), waitSec: Infinity }); if (alive() && r.got.length) murmur(0.35, '향기가 좋아요', '예쁜 걸 찾았어요', '조금만 가져갈게요'); await rest(R(1, 3));
      },
      async fish() {
        if (!(await visit(nearer(piers))) || !alive()) return; await rest(R(1.5, 3)); murmur(0.4, '오늘은 누가 올까요', '물이 참 맑아요', '천천히 기다려 볼게요');
        if (g.count('water') < 3 && g.scoop()) await rest(R(1, 2)); if (!alive()) return;
        await fish({ count: Math.ceil(R(0.5, 3)), keep: (type) => g.canHold(type) && (g.count(type) < 2 || Math.random() < 0.3), waitSec: Infinity });
        if (alive()) await rest(R(6, 14));
      },
      async view() {
        const k = nearer(views); if (!(await visit(k)) || !alive()) return; await rest(R(2, 4)); await acts.rest();
      },
      async rest() {
        if (!alive()) return; sit(); murmur(0.4, '잠깐 쉬었다 가요', '바람이 시원해요', '여기 참 좋네요'); await rest(R(12, 26)); if (alive()) { stand(); await rest(1); }
      },
      async sky() { await watch({ sec: R(45, 80), waitSec: Infinity }); await rest(R(1, 3)); },
      async mong() { if (!awake().some((m) => dist(m, player) < 60)) return acts.wander(); const r = await mong({ range: 60, waitSec: Infinity }); if (alive() && r.ok) murmur(0.5, '안녕, 몽실아', '폭신폭신해요', '또 만났네요'); await rest(R(3, 7)); },
      async tent() {
        const night = g.dayKey() === 'night', r = await tentDo({ act: 'enter', waitSec: Infinity }); if (!alive() || !r.ok) return; await rest(R(2, 4)); murmur(0.5, '우리 집이다', '아늑해요', '창밖이 예뻐요');
        if (night && Math.random() < 0.6) { await tentDo({ act: 'sleep', until: '새벽', waitSec: Infinity }); if (alive()) await rest(R(3, 6)); } else { await tentDo({ act: 'tea', waitSec: Infinity }); await rest(R(14, 26)); }
        if (alive()) await tentDo({ act: 'leave', waitSec: Infinity });
      },
      async cook() { await cookDo({ waitSec: Infinity }); if (alive()) { murmur(0.7, '냄새 좋다', '따끈해요', '맛있다'); await rest(R(8, 14)); } },
      async garden() { const r = await tend({ waitSec: Infinity }), n = r.did.harvest + r.did.water + r.did.plant; if (alive() && n) murmur(0.6, '무럭무럭 자라렴', '흙냄새가 좋아요', '언제 필까요'); await rest(R(3, 8)); if (alive() && Math.random() < 0.5) await acts.rest(); },
      async wood() { const r = await chop({ range: 60, waitSec: Infinity }); if (alive() && r.ok) murmur(0.6, '고마워, 나무야', '새싹이 돋았어요', '튼튼한 나무토막이네요'); await rest(R(3, 7)); },
      async bird() { const q = g.wood.S.things.find((t) => t.k === 'nest' && Math.floor(g.wood.days() - 0.25) > t.gift); if (q) { await walk(job, { x: q.x, z: q.z + 1 }, false); if (alive() && dist(q, player) < 2.6 && g.wood.gift(q)) murmur(1, '작은 새야, 고마워'); } await rest(R(3, 6)); },
      async shake() { const r = await shake({ range: 60, waitSec: Infinity }); if (alive() && r.ok) murmur(0.5, '톡톡, 떨어져라', '도토리는 몽실이 줘야지', '나무야 놀랐지? 미안'); await rest(R(3, 7)); },
      async lean() { const r = await lean({ range: 60, waitSec: Infinity }); if (alive() && r.ok) { murmur(0.6, g.raining() ? '빗소리가 좋다' : '나무 냄새가 나요', '조금만 쉬어 가요'); await rest(R(14, 26)); if (alive()) stand(); } await rest(1); },
      async swing() { murmur(0.6, '그네 타러 가야지', '하늘까지 갈 수 있을까'); await swing({ sec: R(18, 34), waitSec: Infinity }); await rest(R(2, 5)); },
      async skip() { if (!(await visit(nearer(piers))) || !alive()) return; await rest(1.5); murmur(0.6, '통통 튀어라', '납작한 돌이 좋아요'); for (let i = 0; i < 3 && alive() && g.count('stone') > 1; i += 1) { const r = await skip({ waitSec: Infinity }); if (!r.ok) break; await rest(R(1.5, 3)); } await rest(R(2, 5)); },
      async seek() { const r = await seek({ range: 50, waitSec: Infinity }); if (alive() && r.ok) murmur(0.8, '찾았다!', '꼭꼭 숨었네', '한 번 더 할까?'); await rest(R(4, 8)); },
      async music() { const r = await play({ waitSec: Infinity }); if (alive() && r.ok) murmur(0.7, '들어 줘서 고마워', '소리가 예쁘게 퍼졌어요'); await rest(R(3, 7)); },
      async snowman() { const r = await snowman({ waitSec: Infinity }); if (alive() && r.ok) murmur(0.8, '몽실이를 닮았네', '목도리가 잘 어울려요', '춥지 않지?'); await rest(R(4, 8)); },
      async lantern() { const r = lantern(); if (r.ok) { await rest(3); await watch({ sec: 45, waitSec: Infinity }); } await rest(2); },
      async photo() { const k = nearer(views); if (!g.rainbow() && !(await visit(k)) || !alive()) return; await rest(1.5); if (g.rainbow()) { face = g.bowYaw(); await rest(2.5); } if (alive() && g.diary.snap(true)) murmur(1, '찰칵, 오늘을 남겨요', '이 풍경은 기억하고 싶어요'); await rest(R(3, 6)); },
      async wander() {
        for (let i = 0; i < 12; i += 1) { const a = R(0, 6.28), d = R(14, 45), p = { x: player.x + Math.cos(a) * d, z: player.z + Math.sin(a) * d }; if (Math.abs(p.x) < half - 30 && Math.abs(p.z) < half - 30 && free(p.x, p.z)) { await goTo(p, { waitSec: Infinity }); break; } }
        if (alive()) await rest(R(2, 5));
      },
    };
    while (alive()) {
      const key = g.dayKey(), w = { pick: 5, fish: 3, view: 2, rest: 1.6, sky: 1.3, cook: Object.values(g.bag()).reduce((a, b) => a + b, 0) > 7 && g.cook.suggest() ? 2.4 * 70 / (70 + dist(g.fire, player)) : 0, wander: 2, wood: (g.count('stone') || g.count('axe')) && g.count('log') < 9 ? 0.9 : 0, bird: g.wood.S.things.some((t) => t.k === 'nest' && Math.floor(g.wood.days() - 0.25) > t.gift && dist(t, player) < 120) ? 2 : 0, mong: 2.2, tent: 1.6 * 80 / (80 + dist(g.places['텐트'], player)), garden: g.garden.plots.some(chore) ? 3 * 90 / (90 + dist(g.garden.front, player)) : 0 };
      if (key === 'night') Object.assign(w, { pick: 2, fish: 4, rest: 2, sky: 3.5, tent: w.tent * 2.5 }); if (key === 'dusk' || key === 'dawn') w.fish = 5;
      Object.assign(w, { shake: g.count('acorn') + g.count('cone') < 12 ? 1.4 : 0.3, lean: 1, swing: g.wood.S.things.some((t) => t.k === 'swing' && dist(t, player) < 140) ? 1.8 : 0, photo: g.diary.room() > 4 && !g.diary.autoToday() && !g.raining() ? (g.rainbow() ? 30 : key === 'dusk' ? 3 : 0.5) : 0 });
      Object.assign(w, { snowman: g.snow.ready() && g.snow.men.length < 5 ? 3 : 0, music: g.count('ocarina') && !g.raining() ? 1.3 : 0, skip: g.count('stone') > 3 ? 1.1 : 0, seek: g.mongsil.all.some((m) => g.mongsil.friend(m) && !g.mongsil.asleep(m) && dist(m, player) < 50) ? 1.3 : 0, lantern: g.count('paper') && g.toys.dark() && !g.raining() ? 4 : 0 });
      if (g.raining()) Object.assign(w, { sky: 0, garden: 0, lean: 3.5, tent: w.tent * 2.5, rest: 2.5, pick: 2.5 });
      if (before) w[before] *= before === 'pick' ? 0.6 : 0.12;
      before = choose(Object.entries(w));
      try { await acts[before](); } catch (e) { console.warn('자동 산책:', e); await sleep(1000); }
      await sleep(200);
    }
  }
  function setAuto(want) {
    if (!want) { if (auto) release('자동 산책을 끔'); return state(); }
    if (auto) return state();
    auto = true; take('산책을 시작해요'); autoLoop(); return state();
  }
  // 클로드가 직접 명령하면 자동 산책은 멈춘다
  const direct = (fn) => (...a) => { auto = false; return fn(...a); };
  return { steer, release, setAuto, get on() { return on; }, get auto() { return auto; }, api: { state, goTo: direct(goTo), pick: direct(pick), fish: direct(fish), sit: direct(sit), stand: direct(stand), look: direct(look), stop: direct(stop), garden: direct(tend), sky: direct(watch), cook: direct(cookDo), water: direct(() => ({ ok: g.scoop(), ...state() })), chop: direct(chop), shake: direct(shake), lean: direct(lean), swing: direct(swing), photo: direct(photo), skip: direct(skip), snowman: direct(snowman), play: direct(play), seek: direct(seek), lantern: direct(lantern), diary: () => g.diary.lines(g.diary.today()), make: direct(make), place: direct(place), tent: direct((act = 'enter', o = {}) => tentDo({ act, ...o })), mongsil: direct((act = 'pet', o = {}) => mong({ act, ...o })), say, auto: (want = true) => setAuto(want), release: () => { release('클로드가 돌려줌'); return state(); } } };
}
