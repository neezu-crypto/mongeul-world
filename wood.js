// 나무 베기, 캠프파이어, 제작대와 만든 물건 놓기. 벤 나무는 그루터기에서 새싹이 나 사흘 뒤 다시 큰 나무가 된다.
import { ART, picture, pictureURL } from './woodart.js?v=215';
import { createPlay } from './woodplay.js?v=215';
import { load, store } from './save.js?v=215';
import { bus } from './bus.js?v=215';
import { nearby } from './nearby.js?v=215'; import { MANOR, MINE, SNOW, bridgeY, coldAt, onLake, seaEdge, spotted } from './shared.js?v=215';
const KEY = 'fow:wood:v1', TREE = ['참나무', '참나무', '벚나무', '소나무', '단풍나무', '은행나무'], LEAF = ['leaf', 'leaf', 'petal', 'needle', 'red', 'gold'];
const SPROUT = 0.6, GROWN = 3, BURN = 0.4, FUEL_MAX = 2, SAFE = 19;
export const MATS = { stone: { name: '돌멩이', icon: '🪨', hint: '땅에 굴러다녀요' }, log: { name: '나무토막', icon: '🪵', hint: '돌멩이로 나무를 베면' }, acorn: { name: '도토리', icon: '🌰', hint: '참나무를 살살 흔들면' }, cone: { name: '솔방울', icon: '🌲', hint: '소나무를 살살 흔들면' }, dew: { name: '이슬 구슬', icon: '💧', hint: '비가 갠 풀밭에' } };
export const MADE = {
  axe: { name: '돌도끼', icon: '🪓', cost: { log: 2, stone: 2 }, say: '가지고 있으면 나무를 두 배 빨리 베요', hint: '제작대에서 만들어요' },
  bench: { name: '나무 벤치', icon: '🪑', cost: { log: 4 }, say: '어디든 놓고 앉아 쉴 수 있어요', hint: '제작대에서 만들어요' },
  nest: { name: '새집', icon: '🐦', cost: { log: 3 }, say: '아침마다 새가 찾아와 씨앗을 두고 가요', hint: '제작대에서 만들어요' },
  lamp: { name: '나무 등불', icon: '🏮', cost: { log: 3, stone: 1 }, say: '어두운 길을 따뜻하게 비춰요', hint: '제작대에서 만들어요' },
  ocarina: { name: '오카리나', icon: '🎶', cost: { log: 2 }, say: '불면 몽실이들이 모여들어요', hint: '제작대에서 만들어요' },
  paper: { name: '풍등', icon: '🏮', cost: { log: 1, dew: 1 }, say: '밤하늘에 소원을 실어 띄워요', hint: '제작대에서 만들어요' },
  swing: { name: '나무 그네', icon: '🎠', cost: { log: 5 }, say: '발을 구르면 하늘까지 닿을 것 같아요', hint: '제작대에서 만들어요' },
  chime: { name: '솔방울 풍경', icon: '🎐', cost: { log: 2, cone: 3 }, say: '바람이 불면 맑은 소리가 나요', hint: '제작대에서 만들어요' },
  bike: { name: '자전거', icon: '🚲', cost: { log: 6, stone: 3, cone: 2 }, say: '섬 곳곳을 쌩쌩 달려요. 몽실이는 바구니에 타요', hint: '제작대에서 만들어요' },
  sled: { name: '썰매', icon: '🛷', cost: { log: 4, cone: 1 }, say: '눈섬 언덕을 쌩 내려와요. 몽실이는 앞자리에 타요', hint: '제작대에서 만들어요' },
  snowlamp: { name: '눈 등불', icon: '🏮', cost: { log: 1, snowcrystal: 1 }, say: '눈섬의 밤길을 은은하게 비춰요', hint: '눈꽃 결정을 주워 제작대에서' },
  boat: { name: '나무배', icon: '🛶', cost: { log: 8, cone: 2 }, say: '물에 띄워 몽실이와 둘이 탈 수 있어요', hint: '제작대에서 만들어요' },
  xtree: { name: '작은 트리', icon: '🎄', xmas: true, cost: { log: 2, cone: 3 }, say: '어디든 놓으면 그 자리가 겨울 축제예요', hint: '크리스마스 철에 제작대에서' },
  gifts: { name: '선물 상자 더미', icon: '🎁', xmas: true, cost: { log: 1, flowerRed: 1, flowerBlue: 1 }, say: '무엇이 들었는지는 비밀이에요', hint: '크리스마스 철에 제작대에서' },
  house: { name: '몽실이 집', icon: '🏠', cost: { log: 6, acorn: 3 }, say: '친해진 몽실이가 이사 와서 살아요', hint: '제작대에서 만들어요' },
};
const BUILD = { fire: { name: '캠프파이어', icon: '🔥', cost: { log: 3, stone: 3 } }, table: { name: '제작대', icon: '🔨', cost: { log: 5 } } };
//  세계에 놓였을 때: 키(m), 막는 반지름
//  올라설 수 있는 물건의 윗면 높이
const TOP = { table: 0.8, bench: 0.5, gifts: 0.8 };
const THING = { fire: { size: 1.75, r: 0.5, max: 8 }, table: { size: 1.75, r: 0.72, max: 6 }, bench: { size: 1.75, r: 0.62, max: 24 }, nest: { size: 2.15, r: 0.16, max: 12 }, lamp: { size: 2.4, r: 0.14, max: 32 }, swing: { size: 3, r: 0.95, max: 8 }, chime: { size: 2.3, r: 0.14, max: 16 }, xtree: { size: 2.3, r: 0.42, max: 12 }, gifts: { size: 1.15, r: 0.5, max: 12 }, snowlamp: { size: 1.35, r: 0.34, max: 16 }, house: { size: 2.05, r: 0.72, max: 8 } };
const nameOf = (k) => (BUILD[k] || MADE[k]).name, iconOf = (k) => (BUILD[k] || MADE[k]).icon;
export const woodPic = (k) => (ART[k] ? pictureURL(k) : null);
const need = (cost, count) => Object.entries(cost).map(([k, n]) => `${MATS[k].name} ${Math.min(n, count(k))}/${n}`).join(' · ');

export function createWood(g) {
  const { THREE, scene, player, dummy, trees, calm, toast, sound, heightAt } = g, R = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const tex = {}, texOf = (k, crop = [0, 0, 400, 400], arg) => { const id = k + (arg ? '+' : ''); return tex[id] ||= g.makeTexture(Math.round(crop[2] * 0.9), Math.round(crop[3] * 0.9), (c) => { c.scale(0.9, 0.9); c.translate(-crop[0], -crop[1]); c.lineJoin = 'round'; ART[k](c, arg); }); };
  const aspect = (t) => t.image.width / t.image.height;
  const block = (k, x, z) => Object.assign(g.addObstacle(x, z, THING[k].r), TOP[k] ? { stand: true, top: heightAt(x, z) + TOP[k] } : {});
  const pool = (map, n, opt = {}) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(map, { sway: 0, ...opt }), n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
  const set = (m, i, x, y, z, sx, sy) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  //  카메라 쪽으로 d만큼 당긴 자리(그림판끼리 앞뒤를 정한다)
  const toCam = (x, z, d) => { const a = g.camera.position.x - x, b = g.camera.position.z - z, l = Math.hypot(a, b) || 1; return [x + a / l * d, z + b / l * d]; };

  // ── 저장: 흐른 날, 벤 나무, 놓은 물건, 떨어진 나무토막
  const S = { days: g.day(), felled: {}, shaken: {}, things: [], drops: [] };
  try {
    const s = JSON.parse(load(KEY) || 'null'), ok = (...a) => a.every(Number.isFinite);
    if (s && ok(s.days) && s.days >= 0) {
      S.days = s.days; for (const [i, d] of Object.entries(s.felled || {})) if (trees[i] && ok(d) && d <= s.days) S.felled[i] = d; for (const [i, d] of Object.entries(s.shaken || {})) if (trees[i] && ok(d) && d <= s.days && s.days - d < 1) S.shaken[i] = d;
      for (const t of (Array.isArray(s.things) ? s.things : []).slice(0, 120)) if (Object.hasOwn(THING, t?.k) && ok(t.x, t.z) && seaEdge(t.x, t.z) > 0) S.things.push({ k: t.k, x: t.x, z: t.z, ...(t.k === 'fire' ? { fuel: ok(t.fuel) ? Math.max(0, Math.min(FUEL_MAX, t.fuel)) : 0 } : {}), ...(t.k === 'nest' ? { gift: ok(t.gift) ? t.gift : 0 } : {}), ...(t.k === 'house' && typeof t.who === 'string' ? { who: t.who.slice(0, 20) } : {}) });
      for (const d of (Array.isArray(s.drops) ? s.drops : []).slice(0, 60)) if (ok(d?.[0], d?.[1])) S.drops.push([d[0], d[1]]);
    }
  } catch (_) { /* 처음부터 */ }
  { let d = (g.day() - S.days) % 1; if (d < -0.5) d += 1; if (d > 0.5) d -= 1; S.days = Math.max(0, S.days + d); } // 하늘의 시각과 날짜 셈을 맞춘다
  const save = () => { S.drops = logs.map((p) => [+p.x.toFixed(2), +p.z.toFixed(2)]); store(KEY, JSON.stringify({ days: +S.days.toFixed(4), felled: Object.fromEntries(Object.entries(S.felled).map(([i, d]) => [i, +d.toFixed(3)])), shaken: Object.fromEntries(Object.entries(S.shaken).filter(([, d]) => S.days - d < 1).map(([i, d]) => [i, +d.toFixed(3)])), things: S.things.map(({ k, x, z, fuel, gift, who }) => ({ k, x: +x.toFixed(2), z: +z.toFixed(2), ...(k === 'fire' ? { fuel: +fuel.toFixed(3) } : {}), ...(k === 'nest' ? { gift } : {}), ...(who ? { who } : {}) })), drops: S.drops })); };

  // ── 땅의 돌멩이. 세계 배치 난수와 섞이지 않게 따로 뽑는다
  const rnd = g.seeded(20261223), stoneTex = texOf('stone', [62, 134, 280, 190]), spots = [];
  for (let i = 0; i < 9000 && spots.length < 330; i += 1) { const home = spots.length < 9, a = rnd() * 6.283, d = 6 + rnd() * 12, x = home ? Math.cos(a) * d : (rnd() * 2 - 1) * (g.half - 20), z = home ? Math.sin(a) * d : (rnd() * 2 - 1) * (g.half - 20), h = g.baseAt(x, z), c = g.collide(x, z, 0.5); if (h > g.waterY + 0.35 && c.x === x && c.z === z && !g.inGarden(x, z, 0.8) && !g.keepOut.some(([p, q, r]) => Math.hypot(p - x, q - z) < Math.min(r, 2.4))) spots.push({ x, z, h, s: 0.28 + rnd() * 0.14 }); }
  const stoneMesh = pool(stoneTex, spots.length); stoneMesh.count = spots.length;
  spots.forEach((p, i) => { set(stoneMesh, i, p.x, p.h - 0.05, p.z, p.s * aspect(stoneTex), p.s); g.pickups.push({ type: 'stone', mesh: stoneMesh, index: i, x: p.x, z: p.z, y: p.h, s: p.s, aspect: aspect(stoneTex), takenAt: 0 }); });

  // ── 떨어진 나무토막
  const logTex = texOf('log', [30, 78, 340, 228]), logMesh = pool(logTex, 80), LOG = 0.52, logs = [];
  const layLogs = () => { logs.forEach((p, i) => { p.index = i; const q = p.fly, s = p.s; if (q) { const k = Math.min(1, q.t / q.d); set(logMesh, i, q.x + (p.x - q.x) * k, p.y - 0.05 + Math.sin(k * 3.1416) * 1.5 + (k > 0.8 ? 0 : 0), q.z + (p.z - q.z) * k, s * p.aspect, s); } else set(logMesh, i, p.x, p.y - 0.05, p.z, s * p.aspect, s); }); logMesh.count = logs.length; logMesh.instanceMatrix.needsUpdate = true; };
  function drop(x, z, from, id, till = 0, o = '') { if (logs.length >= 80) return; const p = { type: 'log', id, till, o, once: true, mesh: logMesh, index: 0, x, z, y: g.groundAt(x, z), s: LOG, aspect: aspect(logTex), takenAt: 0, fly: from && !calm ? { x: from.x, z: from.z, t: 0, d: R(0.45, 0.7) } : null }; logs.push(p); g.pickups.push(p); }
  for (const [x, z] of S.drops) drop(x, z); layLogs();
  //  함께하기: 가방에 먼저 담고 서버에 묻는다. 남이 먼저 주웠다면 도로 꺼낸다. held = 이미 담은 개수
  const owed = new Map(), lose = (p) => { p.takenAt = 1; for (const L of [logs, g.pickups]) { const i = L.indexOf(p); if (i >= 0) L.splice(i, 1); } };
  function claim(list, held = 0) { const ids = []; for (const [p, type] of list) { if (ids.length >= held && !g.hold(type)) break; ids.push(p.id); owed.set(p.id, type); } if (ids.length && !bus.post({ t: 'loot', ids })) { for (const id of ids) { g.take(owed.get(id)); owed.delete(id); } bus.toast('연결을 다시 잇는 중이에요. 잠시만 기다려 주세요'); return 0; } return ids.length; }
  /** 나무토막은 둘레 것을 한 번에 줍는다. 주운 개수를 돌려준다 */
  function gather() { if (bus.multi) { const L = logs.filter((q) => dist(q, player) < 3.4 && !(q.till > performance.now())).slice(0, 12), n = claim(L.map((p) => [p, 'log'])); for (const p of L.slice(0, n)) lose(p); layLogs(); return n; } let n = 0; for (const p of logs.filter((q) => dist(q, player) < 3.4)) { if (!g.hold('log')) break; n += 1; p.takenAt = 1; logs.splice(logs.indexOf(p), 1); g.pickups.splice(g.pickups.indexOf(p), 1); } layLogs(); save(); return n; }

  // ── 나무
  const stumpMesh = pool(texOf('stump', [40, 60, 320, 342]), 240);
  function setTree(tr, k) { if (tr.gone) return; const s = Math.max(0.0001, tr.s * k); set(tr.mesh, tr.index, tr.x, tr.h - 0.05, tr.z, s * tr.aspect, s); tr.mesh.instanceMatrix.needsUpdate = true; tr.ob.r = k < 0.05 ? 0.3 : Math.max(0.25, tr.r * k); const q = tr.shade; g.layFlat(tr.x, tr.z, Math.max(0.0001, q.r * k), tr.h); q.mesh.setMatrixAt(q.i, dummy.matrix); q.mesh.instanceMatrix.needsUpdate = true; }
  const grownK = (i) => { const a = S.days - S.felled[i]; return a < SPROUT ? 0 : a >= GROWN ? 1 : 0.13 + 0.87 * ((a - SPROUT) / (GROWN - SPROUT)) ** 1.25; };
  function growTrees() {
    const list = Object.keys(S.felled), extra = list.length - 240; if (extra > 0) for (const i of list.sort((a, b) => S.felled[a] - S.felled[b]).slice(0, extra)) S.felled[i] = -99; let n = 0;
    for (const i of Object.keys(S.felled)) { const tr = trees[i], k = grownK(i); if (tr.gone) continue; if (k !== tr.k) { tr.k = k; setTree(tr, k); } if (k >= 1) { delete S.felled[i]; continue; } if (k < 0.45 && !(C && C.tr === tr)) { const s = 0.62 + tr.s * 0.03; set(stumpMesh, n++, ...((p) => [p[0], tr.h - 0.06, p[1]])(toCam(tr.x, tr.z, 0.05)), s * 0.936, s); } }
    stumpMesh.count = n; stumpMesh.instanceMatrix.needsUpdate = true;
  }
  const guarded = (tr) => Math.hypot(tr.x, tr.z) < SAFE || g.piers.some((p) => Math.hypot(p.x - tr.x, p.z - tr.z) < 11);
  function nearTree() { let best = null, bd = 9; for (const o of g.around(player.x, player.z)) { const tr = o.tree; if (!tr || S.felled[tr.id] !== undefined) continue; const dx = tr.x - player.x, dz = tr.z - player.z, d = Math.hypot(dx, dz); if (d - tr.r > 1.5) continue; const face = (dx * -Math.sin(player.yaw) + dz * -Math.cos(player.yaw)) / (d || 1); if (face < 0.45) continue; const v = d - face; if (v < bd) { bd = v; best = tr; } } return best; }

  //  기울 수 있는 그림판: 흔들리고 쓰러지는 나무, 휘두르는 돌멩이·도끼
  function leaning(map, opt) { const m = pool(map, 1, opt); m.count = 1; m.visible = false; const u = m.material; u.uniforms.uRot = { value: 0 }; u.uniforms.uPivot = { value: 0 }; const from = 'vec3 p = ipos + right * position.x * sx + vec3(0.0, 1.0, 0.0) * position.y * sy;'; if (!u.vertexShader.includes(from)) throw new Error('나무 그림판 셰이더가 바뀌었어요'); u.vertexShader = `uniform float uRot; uniform float uPivot;\n${u.vertexShader.replace(from, 'float rc = cos(uRot), rs = sin(uRot), qx = position.x * sx, qy = (position.y - uPivot) * sy; vec3 p = ipos + right * (qx * rc + qy * rs) + vec3(0.0, 1.0, 0.0) * (qy * rc - qx * rs + uPivot * sy);')}`; return m; }
  const actor = leaning(texOf('leaf'), { fade: 1 }), tool = leaning(stoneTex);
  // ── 튀는 조각들
  const bits = {}; for (const [k, n] of [['leaf', 90], ['petal', 90], ['needle', 90], ['red', 90], ['gold', 90], ['chip', 40], ['dust', 24], ['star', 10]]) bits[k] = { m: pool(texOf(k), n, k === 'star' ? { glow: 1 } : {}), n, list: [] };
  function burst(k, n, x, y, z, o = {}) { const b = bits[k]; if (calm) n = Math.ceil(n * 0.35); for (let i = 0; i < n && b.list.length < b.n; i += 1) { const a = R(0, 6.283), v = R(0.3, 1) * (o.v ?? 2); b.list.push({ x: x + R(-1, 1) * (o.w ?? 0.1), y: y + R(-1, 1) * (o.h ?? 0.1), z: z + R(-1, 1) * (o.w ?? 0.1), vx: Math.cos(a) * v, vy: R(0.4, 1) * (o.up ?? 2.5), vz: Math.sin(a) * v, g: o.g ?? 6, s: R(0.7, 1.2) * (o.s ?? 0.14), t: 0, life: R(0.7, 1.2) * (o.life ?? 1), ph: R(0, 6.3), drag: o.drag ?? 0.6, puff: k === 'dust' || k === 'star' }); } }
  function updateBits(dt) { for (const k in bits) { const b = bits[k]; if (!b.list.length && !b.m.count) continue; b.list = b.list.filter((p) => (p.t += dt) < p.life); b.list.forEach((p, i) => { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const gy = g.groundAt(p.x, p.z) + 0.02; if (p.y < gy) { p.y = gy; p.vx *= 0.8; p.vz *= 0.8; p.vy = 0; } const q = p.t / p.life, s = p.s * (p.puff ? Math.sin(Math.min(1, q * 1.15 + 0.12) * 3.1416) : Math.min(1, (1 - q) * 4)); set(b.m, i, p.x, p.y, p.z, s * (p.puff ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(p.t * 7 + p.ph))), s); }); b.m.count = b.list.length; b.m.instanceMatrix.needsUpdate = true; } }

  // ── 베기: 줄어드는 고리가 겹칠 때 E를 누르면 두 번 몫. 놓쳐도 한 번 몫은 된다
  let C = null; const BEAT = 1.05, beat = document.getElementById('beat');
  function chop(tr = nearTree()) {
    if (!tr || C || play.shaking || guarded(tr) || S.felled[tr.id] !== undefined || !g.count('stone') && !g.count('axe') || !g.may('cut')) return false; const axe = g.count('axe') > 0;
    C = { tr, axe, need: axe ? 4 : 8, got: 0, t: -0.35, phase: 'cut', swing: 1, shake: 0, hits: 0, x: player.x, z: player.z }; g.busy(); actor.material.uniforms.uMap.value = tr.mesh.material.uniforms.uMap.value; actor.visible = true; setTree(tr, 0); tr.ob.r = tr.r; tr.k = -1; tool.material.uniforms.uMap.value = axe ? texOf('axe', [60, 40, 290, 330]) : stoneTex; beat.classList.add('on'); beat.dataset.mark = ''; drawChop(0); return true;
  }
  const onBeat = () => C && C.phase === 'cut' && Math.abs(C.t - BEAT) < 0.17;
  function hit() {
    if (!C || C.phase !== 'cut' || C.t < 0.08) return; const good = onBeat(), tr = C.tr; C.got += good ? 2 : 1; C.hits += 1; C.swing = 0; C.shake = good ? 1 : 0.6; C.t = -0.22; C.hold = good; bus.event('hit', { i: tr.id, g: good ? 1 : 0, axe: C.axe ? 1 : 0 }); beat.dataset.mark = good ? 'good' : 'ok'; sound.wood(good ? 'tak' : 'tok'); const [x, z] = toCam(tr.x, tr.z, 0.45); burst('chip', good ? 9 : 5, x, tr.h + 0.85, z, { v: 2.2, up: 3.2 }); if (good) burst('star', 1, x, tr.h + 0.62, z, { v: 0, up: 0, g: 0, s: 0.75, life: 0.3 }); burst(LEAF[tr.kind], good ? 7 : 4, tr.x, tr.h + tr.s * 0.62, tr.z, { v: 0.6, up: 0.2, g: 1.1, w: tr.s * 0.2, h: tr.s * 0.12, s: 0.2, life: 2.6, drag: 1.4 });
    if (C.got >= C.need) { C.phase = 'fall'; C.t = 0; C.side = Math.random() < 0.5 ? -1 : 1; beat.classList.remove('on'); setTimeout(() => sound.wood('creak'), 160); }
  }
  function stopChop() { if (!C || C.phase !== 'cut') return; const tr = C.tr; C = null; tr.k = 1; setTree(tr, 1); actor.visible = tool.visible = false; beat.classList.remove('on'); }
  function land() {
    const { tr, side } = C, a = g.camYaw(), rx = Math.cos(a) * side, rz = -Math.sin(a) * side; sound.wood('crash'); g.shake(calm ? 0 : 0.22); for (let i = 1; i < 6; i += 1) { const x = tr.x + rx * tr.s * i / 6, z = tr.z + rz * tr.s * i / 6; burst('dust', 3, x, g.groundAt(x, z) + 0.1, z, { v: 1.3, up: 0.9, g: 0.6, w: 0.9, h: 0.35, s: R(0.5, 1.15), life: R(0.6, 1.1) }); if (i > 1) burst(LEAF[tr.kind], 15, x, g.groundAt(x, z) + 0.7, z, { v: 2.6, up: 4, g: 3.2, w: 0.7, h: 0.4, s: 0.24, life: 2.2, drag: 1.2 }); } g.cheer();
  }
  function split() {
    const { tr, side } = C, a = g.camYaw(), rx = Math.cos(a) * side, rz = -Math.sin(a) * side, n = 3 + (tr.s > 7.6 ? 1 : 0), P = []; if (!bus.multi) { S.felled[tr.id] = S.days; tr.k = 1; } C = null; actor.visible = tool.visible = false;
    for (let i = 0; i < n; i += 1) { let x = tr.x + rx * (0.9 + i * 0.75) + R(-0.3, 0.3), z = tr.z + rz * (0.9 + i * 0.75) + R(-0.3, 0.3); if (g.groundAt(x, z) < g.waterY + 0.1) { x = tr.x + (player.x - tr.x) * (0.5 + i * 0.12); z = tr.z + (player.z - tr.z) * (0.5 + i * 0.12); } P.push([+x.toFixed(2), +z.toFixed(2)]); if (!bus.multi) drop(x, z, { x: tr.x + rx, z: tr.z + rz }); burst('dust', 2, x, g.groundAt(x, z) + 0.2, z, { v: 0.5, up: 0.8, g: 0, s: 0.6, life: 0.55 }); } sound.wood('pop'); if (bus.multi) { if (!bus.ask({ t: 'tree', a: 'cut', i: tr.id, l: P, s: side }, { no: () => regrow(tr) })) regrow(tr); } growTrees(); layLogs(); save(); if (!S.told) { S.told = true; toast('나무토막이 나왔어요. 그루터기에서는 새싹이 자라요', 3600); }
  }
  const regrow = (tr) => { if (S.felled[tr.id] === undefined) { tr.k = 1; setTree(tr, 1); } else { tr.k = -1; growTrees(); } };
  // ── 다른 사람이 흔들고 베는 나무: 기울 수 있는 그림판을 잠깐 빌려 대신 그린다
  const stage = [], shows = new Map();
  function perform(tr, o) {
    const old = shows.get(tr); if (old) { if (old.kind === 'fall') return; Object.assign(old, o, { t: 0 }); return; } let a = stage.find((q) => !q.busy); if (!a && stage.length < 4) stage.push(a = { m: leaning(texOf('leaf'), { fade: 1 }), tool: leaning(stoneTex) });
    if (!a || C?.tr === tr || play.shaking?.tr === tr || dist(tr, player) > 95) { o.done?.(); return; } a.busy = true; a.m.material.uniforms.uMap.value = tr.mesh.material.uniforms.uMap.value; a.m.visible = true; shows.set(tr, { ...o, a, t: 0, n: 0 });
  }
  function drawShows(dt) {
    for (const [tr, o] of shows) {
      o.t += dt; let rot = 0, sq = 1, end = false; const hid = Math.max(0.0001, 0); { set(tr.mesh, tr.index, tr.x, tr.h - 0.05, tr.z, hid, hid); tr.mesh.instanceMatrix.needsUpdate = true; }
      if (o.kind === 'hit') { rot = calm ? 0 : Math.sin(o.t * 34) * 0.022 * Math.exp(-o.t * 5); end = o.t > 0.9; } else if (o.kind === 'sway') { const q = o.t / 1.7; rot = Math.sin(o.t * 15) * Math.sin(Math.min(1, q) * 3.1416) ** 0.7 * (calm ? 0.012 : 0.042); if (o.n < 5 && o.t > 0.1 + o.n * 0.28) { o.n += 1; bus.hear(tr.x, tr.z, () => sound.wood('rustle')); burst(LEAF[tr.kind], 10, tr.x, tr.h + tr.s * 0.62, tr.z, { v: 1.2, up: 1.1, g: 1.5, w: tr.s * 0.26, h: tr.s * 0.16, s: 0.2, life: 3.4, drag: 1.1 }); } end = q >= 1; }
      else { const q = Math.min(1, o.t / 1.55); rot = o.side * (0.045 + 1.5 * q ** 2.8); if (!o.n) { o.n = 1; bus.hear(tr.x, tr.z, () => sound.wood('creak'), 45); } if (q >= 1 && o.n < 2) { o.n = 2; bus.hear(tr.x, tr.z, () => sound.wood('crash'), 60); const a = g.camYaw(); for (let i = 2; i < 6; i += 1) { const x = tr.x + Math.cos(a) * o.side * tr.s * i / 6, z = tr.z - Math.sin(a) * o.side * tr.s * i / 6; burst('dust', 3, x, g.groundAt(x, z) + 0.1, z, { v: 1.3, up: 0.9, g: 0.6, w: 0.9, h: 0.35, s: 0.8, life: 0.9 }); burst(LEAF[tr.kind], 10, x, g.groundAt(x, z) + 0.7, z, { v: 2.6, up: 4, g: 3.2, w: 0.7, h: 0.4, s: 0.24, life: 2.2, drag: 1.2 }); } } if (o.t > 2.17) sq = Math.max(0, 1 - (o.t - 2.17) / 0.22); end = sq <= 0; }
      const m = o.a.m, tl = o.a.tool; m.material.uniforms.uRot.value = rot; set(m, 0, tr.x, tr.h + (o.kind === 'fall' ? 0.05 : -0.05), tr.z, tr.s * sq * tr.aspect, tr.s * sq); m.instanceMatrix.needsUpdate = true;
      const w = o.kind === 'hit' && o.who?.x !== undefined && o.t < 0.6; tl.visible = !!w; if (w) { const up = Math.min(1, o.t / 0.3), ts = o.axe ? 1.05 : 0.34, d = dist(o.who, tr) || 1, [x, z] = toCam(o.who.x + (tr.x - o.who.x) / d * 0.7, o.who.z + (tr.z - o.who.z) / d * 0.7, 0.3); tl.material.uniforms.uMap.value = o.axe ? texOf('axe', [60, 40, 290, 330]) : stoneTex; tl.material.uniforms.uRot.value = o.axe ? 0.2 - 0.95 * (1 - up) : 0; tl.material.uniforms.uPivot.value = 0.1; set(tl, 0, x, o.who.y + 0.62 + 0.35 * up, z, ts * (o.axe ? 290 / 330 : aspect(stoneTex)), ts); tl.instanceMatrix.needsUpdate = true; }
      if (end) { shows.delete(tr); o.a.busy = false; m.visible = tl.visible = false; regrow(tr); o.done?.(); }
    }
  }
  const v3 = new THREE.Vector3();
  function drawChop(dt) {
    const { tr } = C; C.t += dt; C.swing = Math.min(1, C.swing + dt * 3.4); C.shake *= Math.exp(-dt * 5); let rot = calm ? 0 : Math.sin(C.t * 34) * 0.022 * C.shake, sq = 1;
    if (C.phase === 'cut') {
      if (C.t > BEAT + 0.17) { C.t = -0.12; beat.dataset.mark = ''; } if (C.t > 0 && C.t < BEAT * 0.6) beat.dataset.mark = ''; if (dist(player, C) > 0.6) { stopChop(); return; }
      rot += (C.got / C.need) ** 2 * 0.045; const [x, z] = toCam(tr.x, tr.z, 0.4); v3.set(x, tr.h + 0.95, z).project(g.camera); beat.style.left = `${(v3.x + 1) * 50}%`; beat.style.top = `${(1 - v3.y) * 50}%`; beat.style.setProperty('--r', (1 + Math.max(0, 1 - Math.max(0, C.t) / BEAT) * 1.9).toFixed(3)); beat.style.setProperty('--p', C.got / C.need); beat.classList.toggle('now', onBeat());
    } else if (C.phase === 'fall') { const q = Math.min(1, C.t / 1.55); rot = C.side * (0.045 + 1.5 * q ** 2.8); if (q >= 1) { C.phase = 'down'; C.t = 0; land(); } }
    else { const b = Math.max(0, 1 - C.t / 0.4); rot = C.side * (1.545 - Math.abs(Math.sin(C.t * 9)) * 0.07 * b); if (C.t > 0.62) sq = Math.max(0, 1 - (C.t - 0.62) / 0.22); if (sq <= 0) { split(); return; } }
    if (C.phase !== 'cut') rot *= 1; const s = tr.s * sq, m = actor; m.material.uniforms.uRot.value = rot; set(m, 0, tr.x, tr.h - 0.05 + (C.phase === 'cut' ? 0 : 0.12), tr.z, s * tr.aspect, tr.s * (C.phase === 'down' ? sq : 1)); m.instanceMatrix.needsUpdate = true;
    { // 휘두르기: 뒤로 젖혔다가 내리친다
      const k = C.swing, back = 1 - Math.min(1, k * 4), up = k < 0.25 ? 0 : Math.min(1, (k - 0.25) / 0.75), ts = C.axe ? 1.05 : 0.34, d = dist(player, tr) || 1, e = back * 0 + (k < 0.25 ? 1 : 1 - up * 0.45); const px = player.x + (tr.x - player.x) / d * (0.35 + 0.5 * e), pz = player.z + (tr.z - player.z) / d * (0.35 + 0.5 * e), a = g.camYaw(), [x, z] = toCam(px + Math.cos(a) * 0.5, pz - Math.sin(a) * 0.5, 0.3); tool.visible = C.phase === 'cut'; tool.material.uniforms.uRot.value = C.axe ? -0.75 + 0.95 * (k < 0.25 ? 0 : up) : 0; tool.material.uniforms.uPivot.value = 0.1; set(tool, 0, x, player.y + 0.62 + 0.35 * up, z, ts * (C.axe ? 290 / 330 : aspect(stoneTex)), ts); tool.instanceMatrix.needsUpdate = true;
    }
  }

  // ── 놓은 물건
  const mesh = {}; for (const k in THING) mesh[k] = pool(texOf(k === 'fire' ? 'camp' : k === 'chime' ? 'chimePost' : k), THING[k].max); const baseMesh = pool(texOf('campBase', [40, 270, 320, 130]), THING.fire.max), flameMesh = pool(g.flameTex, THING.fire.max, { glow: 1, sway: calm ? 0.3 : 1.6 }), lampMesh = pool(texOf('lampGlow'), THING.lamp.max, { glow: 1 }), treeLit = pool(texOf('xtreeGlow'), THING.xtree.max, { glow: 1 }); for (const m of [lampMesh, treeLit]) Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const birdMesh = [pool(texOf('bird'), THING.nest.max), pool(texOf('bird', undefined, true), THING.nest.max)], shadeMesh = new THREE.InstancedMesh(g.flat, g.shadeMat, 90); shadeMesh.count = 0; shadeMesh.frustumCulled = false; shadeMesh.renderOrder = 1; scene.add(shadeMesh);
  const GLOWS = 44, glowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(GLOWS * 3), 3)), glows = new THREE.Points(glowGeo, g.glowMat); glowGeo.setDrawRange(0, 0); glows.frustumCulled = false; scene.add(glows);
  const spring = (q) => (q >= 1 ? 1 : 1 - Math.cos(q * 4.7) * (1 - q)), of = (k) => S.things.filter((t) => t.k === k), lit = (t) => t.k === 'fire' && t.fuel > 0 && !t.out;
  function dress() { let n = 0; for (const k in THING) { const L = of(k), s = THING[k].size; L.forEach((t, i) => { t.y = g.groundAt(t.x, t.z); const q = s * spring(t.pop ?? 1), jx = t.x + (t.jig?.x || 0), jz = t.z + (t.jig?.z || 0); set(mesh[k], i, jx, t.y - 0.04, jz, q, q); if (k === 'lamp') set(lampMesh, i, jx, t.y - 0.04, jz, q, q); g.layFlat(t.x, t.z, THING[k].r * 1.35 + 0.12, t.y); if (n < 90) shadeMesh.setMatrixAt(n++, dummy.matrix); }); mesh[k].count = L.length; mesh[k].instanceMatrix.needsUpdate = true; if (k === 'xtree') { L.forEach((t, i) => { const q = s * spring(t.pop ?? 1); set(treeLit, i, t.x, t.y - 0.04, t.z, q, q); }); treeLit.count = L.length; treeLit.instanceMatrix.needsUpdate = true; } if (k === 'lamp') { lampMesh.count = L.length; lampMesh.instanceMatrix.needsUpdate = true; } } shadeMesh.count = n; shadeMesh.instanceMatrix.needsUpdate = true; play.dress(spring); }
  const play = createPlay({ claim, g, S, pool, set, toCam, texOf, burst, setTree, actor, of, dist, R, save: () => save(), busy: () => !!C || !!P });
  for (const t of S.things) t.ob = block(t.k, t.x, t.z); dress();
  const dayNo = () => Math.floor(S.days - 0.25), giftReady = (t) => dayNo() > t.gift, gifted = (t) => !bus.multi || !t.o || t.o === bus.pid; // 새의 선물은 둥지를 놓은 사람 것
  function drawThings(t, dt) {
    if (S.things.some((q) => q.jig)) { for (const q of S.things) { const j = q.jig; if (!j) continue; j.t += dt; const e = Math.exp(-j.t * 5), w = Math.sin(j.t * 19); j.x = j.vx * w * e; j.z = j.vz * w * e; if (j.t > 1.1) delete q.jig; } dress(); }
    if (S.things.some((q) => (q.pop ?? 1) < 1)) { for (const q of S.things) if ((q.pop ?? 1) < 1) q.pop = Math.min(1, q.pop + dt * 1.7); dress(); }
    const fires = of('fire'); let f = 0, n = 0; const gp = glowGeo.attributes.position, near = (q) => dist(q, player) < 130, glow = (x, y, z) => { if (n < GLOWS) { const [a, b] = toCam(x, z, 0.9); gp.setXYZ(n++, a, y, b); } };
    fires.forEach((q, i) => { const k = spring(q.pop ?? 1), [x, z] = toCam(q.x, q.z, 0.2); set(baseMesh, i, x, q.y - 0.05, z, 1.4 * k, 0.57 * k); if (lit(q)) { const low = Math.min(1, 0.55 + q.fuel * 1.6) * (1 - 0.55 * (q.damp || 0)), fl = calm ? 1 : 0.9 + 0.08 * Math.sin(t * 7.3 + q.x) + 0.06 * Math.sin(t * 12.7 + q.z), [a, b] = toCam(q.x, q.z, 0.12); set(flameMesh, f++, a, q.y + 0.1, b, 0.7 * low * k, 0.86 * fl * low * k); if (near(q)) glow(q.x, q.y + 0.5, q.z); } }); baseMesh.count = fires.length; flameMesh.count = f; baseMesh.instanceMatrix.needsUpdate = flameMesh.instanceMatrix.needsUpdate = true;
    const a = g.camYaw(); for (const q of of('snowlamp')) if (near(q)) glow(q.x, q.y + 0.52, q.z); for (const q of of('lamp')) if (near(q)) glow(q.x + Math.cos(a) * 0.3, q.y + 1.27, q.z - Math.sin(a) * 0.3); gp.needsUpdate = true; glowGeo.setDrawRange(0, n);
    // 새: 새벽부터 낮까지 새집에 놀러 온다
    const h = g.day() * 24, here = h > 5.6 && h < 12, c = [0, 0]; for (const q of of('nest')) { q.bird = Math.max(0, Math.min(1, (q.bird ?? (here ? 1 : 0)) + (here ? 1 : -1) * dt / 3)); if (q.bird <= 0 || !near(q)) continue; const e = 1 - (1 - q.bird) ** 2, away = 1 - e, hop = q.bird >= 1 ? Math.max(0, Math.sin(t * 2.1 + q.x * 3)) ** 12 * 0.14 : 0, fly = q.bird < 1 && Math.sin(t * 26) > 0 ? 1 : 0, [x, z] = toCam(q.x + Math.cos(a) * (0.36 + away * 7), q.z - Math.sin(a) * (0.36 + away * 7), 0.14); set(birdMesh[fly], c[fly]++, x, q.y + 0.79 + hop + away * 6, z, 0.4, 0.4); if (q.bird >= 1 && dist(q, player) < 16 && t > (q.sing ?? 0)) { q.sing = t + R(5, 12); sound.wood('bird'); } } birdMesh.forEach((m, i) => { m.count = c[i]; m.instanceMatrix.needsUpdate = true; });
  }
  // ── 놓기: 앞쪽에 미리 보이고, E로 자리를 정한다
  let P = null; const ringTex = g.makeTexture(128, 128, (c) => { c.lineWidth = 12; c.strokeStyle = '#fff'; c.setLineDash([22, 13]); c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); }), ring = new THREE.Mesh(g.flat, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); ring.visible = false; ring.renderOrder = 2; ring.matrixAutoUpdate = false; scene.add(ring); const ghost = pool(texOf('bench'), 1); ghost.count = 1; ghost.visible = false;
  /** 놓을 수 없으면 까닭을, 놓을 수 있으면 빈 글자를. 그림이 서로 조금 스치는 것은 괜찮다 */
  function whyNot(k, x, z) {
    const r = THING[k].r; if (seaEdge(x, z) < 12) return '세계의 끝이에요'; if (bus.yard(x, z)) return `${bus.yard(x, z)} 앞마당이에요`; if (g.inGarden(x, z, r + 0.1)) return '꽃밭이에요'; if (g.onPier(x, z) || bridgeY(x, z, 0.6) > -90) return '다리나 나루 위예요'; if (spotted(x, z, 0.1)) return '이정표나 명소 바로 앞이에요'; if (k === 'snowlamp' && coldAt(x, z) < 0.5) return '눈섬에서만 놓을 수 있어요'; if (onLake(x, z, 0.6)) return '겨울 호수 위예요'; if (Math.abs(x - SNOW.hill.x) < 4.5 && z > SNOW.hill.z - 4 && z < SNOW.hill.z + SNOW.hill.len + 6) return '썰매가 다니는 길이에요'; if (SNOW.igloos.some((q) => Math.hypot(q.x - x, q.z - z) < 3.4)) return '이글루 앞이에요';
    let lo = 99, hi = -99; for (let i = 0; i < 7; i += 1) { const a = i / 6 * 6.283, q = i === 6 ? 0 : r + 0.1, h = heightAt(x + Math.cos(a) * q, z + Math.sin(a) * q); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (lo < g.waterY + 0.1) return '물에 너무 가까워요'; if (hi - lo > 1.2) return '땅이 많이 기울었어요';
    if (bus.multi && Math.abs(MANOR.x - x) < 14.6 && z > MANOR.z - 10.1 && z < MANOR.z + 15.1) return '대저택 앞이에요'; if (g.keepOut.some(([a, b, q, put]) => Math.hypot(a - x, b - z) < (put ?? Math.min(q, 3) * 0.7) + r * 0.8)) return '쉼터 시설과 겹쳐요';
    const T = g.tentAt(); if (dist(T, { x, z }) < 1.9 + r * 0.8 || Math.hypot(T.x + Math.sin(T.dir) * 3.1 - x, T.z + Math.cos(T.dir) * 3.1 - z) < 0.7 + r) return '텐트와 겹쳐요'; // 텐트에서 나오는 자리는 비워 둔다
    if (S.things.some((t) => dist(t, { x, z }) < Math.max(0.65, (THING[t.k].r + r) * 0.85))) return '다른 물건과 겹쳐요'; if (Object.keys(S.felled).some((i) => dist(trees[i], { x, z }) < 0.6 + r * 0.8)) return '그루터기와 겹쳐요';
    const c = g.collide(x, z, r * 0.7); return c.x === x && c.z === z ? '' : '나무나 바위와 겹쳐요';
  }
  const canPlace = (k, x, z) => !whyNot(k, x, z), aim = () => { const q = front(); return nearby((x, z) => canPlace(P.k, x, z), q.x, q.z, 1.5, 0.3, P); };
  const front = () => { const a = player.yaw - (g.first() ? 0 : 0.62), d = 2.5; return { x: player.x - Math.sin(a) * d, z: player.z - Math.cos(a) * d }; }, // 3인칭에서는 내 등에 가리지 않게 오른쪽 앞
    canPay = (cost) => Object.entries(cost).every(([k, n]) => g.count(k) >= n);
  function startPlace(k) { if (!g.may('put')) return false; if (of(k).length >= THING[k].max) { toast(`${nameOf(k)}${(nameOf(k).charCodeAt(nameOf(k).length - 1) - 0xac00) % 28 ? '은' : '는'} ${THING[k].max}개까지 놓을 수 있어요`); return false; } if (BUILD[k] ? !canPay(BUILD[k].cost) : !g.count(k)) { toast(BUILD[k] ? `${nameOf(k)} — ${need(BUILD[k].cost, g.count)}` : '가방에 없어요', 3200); return false; } P = { k, ok: false }; ghost.material.uniforms.uMap.value = texOf(k === 'fire' ? 'camp' : k); ghost.visible = ring.visible = true; return true; }
  function stopPlace() { P = null; ghost.visible = ring.visible = false; }
  function confirm() { if (!P) return false; const { k } = P, { x, z } = aim(), why = whyNot(k, x, z); if (why) { toast(`${why}. 조금 옮겨서 놓아 주세요`); return false; } if (BUILD[k]) for (const [q, n] of Object.entries(BUILD[k].cost)) for (let i = 0; i < n; i += 1) g.take(q); else g.take(k); if (bus.multi) { const back = () => { for (const [q, n] of Object.entries(BUILD[k]?.cost || { [k]: 1 })) for (let i = 0; i < n; i += 1) g.hold(q, false); }; stopPlace(); if (!bus.ask({ t: 'put', a: 'put', k, x: +x.toFixed(2), z: +z.toFixed(2) }, { no: back })) back(); return true; } const t = { k, x, z, pop: calm ? 1 : 0, ob: block(k, x, z), ...(k === 'fire' ? { fuel: 0.75 } : {}), ...(k === 'nest' ? { gift: dayNo() } : {}) }; S.things.push(t); stopPlace(); dress(); save(); sound.wood(k === 'fire' ? 'ignite' : 'place'); burst('dust', 7, x, t.y + 0.1, z, { v: 1.4, up: 0.7, g: 0.4, w: 0.4, s: 0.6, life: 0.7 }); toast(k === 'fire' ? '🔥 캠프파이어를 피웠어요. 여기서도 요리할 수 있어요' : k === 'table' ? '🔨 제작대를 놓았어요. E로 무엇을 만들지 골라요' : `${iconOf(k)} ${nameOf(k)}, 여기가 딱 좋네요`, 3400); return true; }
  function takeBack(t) {
    const back = t.k === 'fire' ? ['stone', 'stone', 'stone', ...(t.fuel > 0.4 ? ['log'] : [])] : t.k === 'table' ? ['log', 'log', 'log', 'log', 'log'] : [t.k]; const got = []; for (const k of back) if (g.hold(k, false)) got.push(k); else { for (const q of got) g.take(q); toast('가방이 가득 차서 거둘 수 없어요'); return false; }
    if (bus.multi) { const no = () => { for (const q of got) g.take(q); }; if (!bus.ask({ t: 'put', a: 'take', id: t.id }, { no })) no(); return true; }
    remove(t); toast(BUILD[t.k] ? `${nameOf(t.k)}를 거뒀어요` : `${iconOf(t.k)} 가방에 넣었어요. 다른 곳에 놓을 수 있어요`); return true;
  }
  function remove(t) {
    play.leave(t); S.things.splice(S.things.indexOf(t), 1); g.dropObstacle(t.ob); burst('dust', 6, t.x, t.y + 0.3, t.z, { v: 1, up: 0.8, g: 0.2, s: 0.55, life: 0.6 }); bus.hear(t.x, t.z, () => sound.wood('pop')); if (!bus.multi) sound.wood('pop'); dress(); save();
  }
  function feed(t) { if (t.out) { toast('장작이 젖었어요. 조금 마르면 다시 붙어요'); return false; } if (!g.count('log')) { toast('나무토막이 있으면 불을 지필 수 있어요'); return false; } if (t.fuel > FUEL_MAX - 0.1) { toast('불이 이미 넉넉해요'); return false; } const was = lit(t); g.take('log'); if (bus.multi) { const no = () => g.hold('log', false); if (!bus.ask({ t: 'put', a: 'feed', id: t.id }, { no, was })) no(); return true; } t.fuel = Math.min(FUEL_MAX, t.fuel + BURN); sound.wood(was ? 'place' : 'ignite'); burst('star', 4, t.x, t.y + 0.6, t.z, { v: 0.6, up: 1.6, g: -0.3, s: 0.16, life: 0.9 }); save(); toast(was ? '불이 더 오래 타요' : '🔥 다시 불이 살아났어요'); return true; }
  function gift(t) { if (!giftReady(t)) return false; const type = g.seeds[Math.floor(Math.random() * g.seeds.length)]; if (bus.multi) { if (!g.canHold(type)) { toast('가방이 가득해요. 새가 기다려 줄 거예요'); return false; } return bus.ask({ t: 'put', a: 'gift', id: t.id }, { type }); } if (!g.hold(type)) { toast('가방이 가득해요. 새가 기다려 줄 거예요'); return false; } t.gift = dayNo(); save(); sound.chime(false); toast(`🐦 새가 두고 간 선물 — ${g.goods[type].name}`, 3200); return true; }

  // ── 서버가 알려 준 것을 이 화면에 옮긴다
  const mine = (t) => !bus.multi || t.o === bus.pid || bus.can('estate'), byIdOf = (id) => S.things.find((t) => t.id === id);
  function add(o, pop) { const t = { id: o.id, k: o.k, x: o.x, z: o.z, o: o.o, pop: calm || !pop ? 1 : 0, ob: block(o.k, o.x, o.z), ...(o.k === 'fire' ? { till: o.till, fuel: Math.max(0, o.till - S.days) } : {}), ...(o.k === 'nest' ? { gift: o.gift ?? 0 } : {}), ...(o.who ? { who: o.who } : {}) }; S.things.push(t); return t; }
  /** o: 베거나 흔든 사람. 남의 것이면 1분 동안은 줍지 않는다. 늦게 들어온 사람은 줄마다 [주인, 남은 시간]을 받는다 */
  const scatter = (l, tr, from, o = '') => { for (const [id, k, x, z, by = o, left = MINE.LOOT] of l) { const till = by && by !== bus.pid ? performance.now() + left : 0; if (k === 'log') drop(x, z, from, id, till, by); else play.nut(k, x, z, tr, 0, id, till, by); } layLogs(); };
  const remote = {
    land(m) { if (C) stopChop(); stopPlace(); for (const o of shows.values()) { o.a.busy = false; o.a.m.visible = o.a.tool.visible = false; } const old = [...shows.keys()]; shows.clear(); S.days = m.days; const F = S.felled; S.felled = {}; for (const tr of [...old, ...Object.keys(F).map((i) => trees[i])]) { tr.k = 1; setTree(tr, 1); } for (const [i, d] of m.felled) if (trees[i]) S.felled[i] = d; S.shaken = {}; for (const t of [...S.things]) { play.leave(t); g.dropObstacle(t.ob); } S.things.length = 0; for (const o of m.things) if (THING[o.k]) add(o); for (const p of [...logs]) lose(p); play.clear(); owed.clear(); scatter(m.loot); growTrees(); dress(); },
    tree(m) {
      const tr = trees[m.i], me = m.by === bus.id; if (!tr) return; bus.done(m); if (m.a === 'grow') { if (S.felled[m.i] !== undefined) { delete S.felled[m.i]; tr.k = 1; setTree(tr, 1); growTrees(); } return; }
      if (m.a === 'shake') { if (m.rest) S.shaken[m.i] = S.days; if (me) play.shaken(tr, m.rest); scatter(m.l, tr, null, m.o); return; }
      S.felled[m.i] = m.d; delete S.shaken[m.i]; const a = g.camYaw(), from = { x: tr.x + Math.cos(a) * m.s, z: tr.z - Math.sin(a) * m.s }; if (me) { tr.k = -1; growTrees(); scatter(m.l, tr, from, m.o); return; }
      if (C?.tr === tr) { C = null; actor.visible = tool.visible = false; beat.classList.remove('on'); toast('다른 사람과 함께 나무를 벴어요'); } if (play.shaking?.tr === tr) play.quit(); if (seen(tr)) perform(tr, { kind: 'fall', side: m.s, done: () => scatter(m.l.filter(([id]) => !late.delete(id)), tr, from, m.o) }); else { growTrees(); scatter(m.l, tr, null, m.o); }
    },
    hit(tr, m, who) { if (!tr || S.felled[m.i] !== undefined || !seen(tr)) return; perform(tr, { kind: 'hit', axe: m.axe, who }); bus.hear(tr.x, tr.z, () => sound.wood(m.g ? 'tak' : 'tok')); const [x, z] = toCam(tr.x, tr.z, 0.45); burst('chip', m.g ? 7 : 4, x, tr.h + 0.85, z, { v: 2.2, up: 3.2 }); burst(LEAF[tr.kind], 4, tr.x, tr.h + tr.s * 0.62, tr.z, { v: 0.6, up: 0.2, g: 1.1, w: tr.s * 0.2, h: tr.s * 0.12, s: 0.2, life: 2.6, drag: 1.4 }); },
    rustle(tr) { if (tr && S.felled[tr.id] === undefined && seen(tr)) perform(tr, { kind: 'sway' }); },
    put(m) {
      const me = bus.done(m); if (m.a === 'put') { if (!THING[m.o.k]) return; const t = add(m.o, true); dress(); const { k } = t; bus.hear(t.x, t.z, () => sound.wood(k === 'fire' ? 'ignite' : 'place')); burst('dust', 7, t.x, t.y + 0.1, t.z, { v: 1.4, up: 0.7, g: 0.4, w: 0.4, s: 0.6, life: 0.7 }); if (me) toast(k === 'fire' ? '🔥 캠프파이어를 피웠어요. 모두 여기서 요리할 수 있어요' : k === 'table' ? '🔨 제작대를 놓았어요. 모두 함께 쓸 수 있어요' : `${iconOf(k)} ${nameOf(k)}, 여기가 딱 좋네요`, 3400); return; }
      const t = byIdOf(m.id); if (!t) return; if (m.a === 'take') { remove(t); if (me) toast(BUILD[t.k] ? `${nameOf(t.k)}를 거뒀어요` : `${iconOf(t.k)} 가방에 넣었어요`); }
      else if (m.a === 'feed') { const was = lit(t); t.till = m.till; t.fuel = Math.max(0, m.till - S.days); bus.hear(t.x, t.z, () => sound.wood(was ? 'place' : 'ignite')); burst('star', 4, t.x, t.y + 0.6, t.z, { v: 0.6, up: 1.6, g: -0.3, s: 0.16, life: 0.9 }); if (me) toast(was ? '불이 더 오래 타요' : '🔥 다시 불이 살아났어요'); }
      else if (m.a === 'gift') { t.gift = m.gift; if (me?.type && g.hold(me.type)) { sound.chime(false); toast(`🐦 새가 두고 간 선물 — ${g.goods[me.type].name}`, 3200); } }
      else if (m.a === 'who') { for (const id of m.off) { const o = byIdOf(id); if (o) o.who = null; } if (t.who && t.who !== m.who) g.mong()?.settle(t.who, null); t.who = m.who; play.moved(t, !!me); }
    },
    loot(m) { if (m.by === -2) { let n = 0; for (const id of m.ids) if (owed.has(id)) { g.take(owed.get(id)); owed.delete(id); n += 1; } scatter(m.back || []); if (n) toast(m.kept ? '방금 벤 사람의 것이에요. 1분이 지나면 누구나 주울 수 있어요' : '방금 다른 사람이 주웠어요'); return; } for (const id of m.ids) { owed.delete(id); const p = logs.find((q) => q.id === id); if (p) lose(p); else if (!play.lose(id)) { late.add(id); if (late.size > 200) late.clear(); } } layLogs(); },
    leave: (id) => play.rider(id, null), rider: (id, o) => play.rider(id, o),
  }, late = new Set(), seen = (tr) => dist(tr, player) < 95;
  /** 바라보는 자리의 상호작용 대상 */
  function list() {
    const out = [], at = (t, h) => () => [t.x, t.y + h, t.z], ok = (t, d) => () => dist(t, player) < d && S.things.includes(t);
    for (const t of S.things) {
      const d = dist(t, player); if (d > THING[t.k].r + 1.9) continue; const undo = ['🤲', t.k === 'fire' || t.k === 'table' ? '거두기' : '가방에 넣기', () => takeBack(t)], own = mine(t), taken = (t.k === 'bench' || t.k === 'swing') && bus.folk().find((q) => q.low && dist(q, t) < 1), N = `${iconOf(t.k)} ${bus.whose(t.o)}${nameOf(t.k)}`; let q;
      if (t.k === 'fire') q = lit(t) ? { note: t.fuel < 0.2 ? '불이 약해졌어요' : '따뜻해요', opts: [['🍲', '요리하기', () => g.cook()], ['🪵', '나무토막 넣기', () => feed(t)], undo] } : t.out ? { note: '물에 젖어 꺼졌어요. 마르면 다시 붙어요', opts: [undo] } : { note: '불이 꺼졌어요', opts: [['🔥', '다시 불 붙이기 (나무토막 1)', () => feed(t)], undo] };
      else if (t.k === 'table') q = { note: '', opts: [['🔨', '만들기', () => g.craft()], ['🏡', '집 도면 보기', () => g.homes()], undo] }; else if (t.k === 'bench') q = { note: '', opts: [['🌿', '앉아서 쉬기', () => g.seat(t)], ['☁️', '앉아서 하늘 보기', () => { g.seat(t); g.gaze(); }], undo] };
      else if (t.k === 'nest') q = { note: giftReady(t) ? (gifted(t) ? '새가 무언가 두고 갔어요' : '둥지를 놓은 사람에게 온 선물이 있어요') : (t.bird ?? 0) >= 1 ? '새가 놀러 왔어요' : '아침이면 새가 찾아와요', opts: [...(giftReady(t) && gifted(t) ? [['🎁', '선물 받기', () => gift(t)]] : []), undo] }; else if (t.k === 'swing' || t.k === 'chime' || t.k === 'house') { q = play.options(t); q.opts.push(undo); } else q = { note: '', opts: [undo] };
      if (!own) q.opts = q.opts.filter((o) => o !== undo); if (taken) { q.note = `${taken.name} 님이 앉아 있어요`; q.opts = q.opts.filter((o) => o === undo); } if (!q.opts.length) q.opts.push(['🌿', '그대로 두기', () => {}]);
      out.push({ key: t, name: N, short: nameOf(t.k), label: `E · ${N}${q.note ? `  ·  ${q.note}` : ''}`, menu: () => ({ title: N, note: q.note, opts: q.opts }), at: at(t, 1), ok: ok(t, 4), x: t.x, z: t.z, bias: -0.7 });
    }
    const tr = nearTree(); if (tr) { const n = TREE[tr.kind], yard = bus.yard(tr.x, tr.z), keep = guarded(tr) || !!yard, tooled = g.count('axe') || g.count('stone'), note = yard ? `${yard} 앞마당의 나무` : keep ? '쉼터 곁을 지켜 주는 나무' : tooled ? '' : '돌멩이가 있으면 벨 수 있어요'; out.push({ key: tr, name: `🌳 ${n}`, short: n, label: `E · 🌳 ${n}${note ? `  ·  ${note}` : ''}`, menu: () => ({ title: `🌳 ${n}`, note, opts: [...(tooled && !keep ? [[g.count('axe') ? '🪓' : '🪨', '나무 베기', () => chop(tr)]] : []), ...play.treeOpts(tr), ...g.selfOpts().filter((o) => o[1] !== '앉아서 쉬기')] }), at: () => [player.x + (tr.x - player.x) * 0.6, player.y + 1.3, player.z + (tr.z - player.z) * 0.6], ok: () => dist(tr, player) < 4, x: tr.x, z: tr.z, bias: 0.5 - tr.r }); }
    return out;
  }
  const owned = () => Object.keys(MADE).filter((k) => THING[k] && g.count(k));
  /** 빈 땅에서 E: 만들기·놓기 */
  function selfOpts() { return g.count('log') || owned().length ? [['🔨', owned().length ? '만들기 · 놓기' : '만들기', () => g.openMenu({ title: '무엇을 놓을까요?', note: '', opts: [...owned().map((k) => [iconOf(k), `${nameOf(k)} 놓기 (${g.count(k)}개 있음)`, () => startPlace(k)]), ...Object.keys(BUILD).map((k) => [iconOf(k), `${nameOf(k)}  ·  ${need(BUILD[k].cost, g.count)}`, () => startPlace(k)])] })]] : []; }

  let last = g.day(), growAt = 0, saveAt = 12;
  function update(t, dt) {
    const d = g.day(), step = (d - last + 1) % 1; last = d; if (step < 0.98) { if (!bus.multi) S.days += step; for (const q of S.things) if (!bus.multi && q.k === 'fire' && q.fuel > 0) { q.fuel = Math.max(0, q.fuel - step); if (!q.fuel) save(); } }
    if (bus.multi) { const n = bus.days(); if (n !== null) S.days = n; for (const q of S.things) if (q.k === 'fire') q.fuel = Math.max(0, q.till - S.days); if (shows.size) drawShows(dt); }
    if (t > growAt || step > 0.02) { growAt = t + 3; growTrees(); } if (t > saveAt) { saveAt = t + 15; save(); }
    if (C) drawChop(dt); let fly = false; for (const p of logs) if (p.fly) { fly = true; p.fly.t += dt; if (p.fly.t >= p.fly.d) { p.fly = null; sound.wood('tok'); } } if (fly) layLogs(); play.update(t, dt); updateBits(dt); drawThings(t, dt);
    if (P) { const { x, z } = aim(), k = P.k, y = g.groundAt(x, z), s = THING[k].size * (calm ? 1 : 1 + Math.sin(t * 5) * 0.025); P.why = whyNot(k, x, z); P.ok = !P.why; set(ghost, 0, x, y + 0.05, z, s, s); ghost.instanceMatrix.needsUpdate = true; g.layFlat(x, z, THING[k].r + 0.45, y); ring.matrix.copy(dummy.matrix); ring.matrixWorldNeedsUpdate = true; ring.material.color.set(P.ok ? 0x8fe08a : 0xf08a7a); }
  }
  growTrees();
  return {
    /** 놓은 물건이 부딪혀 달그락거렸다 제자리로 돌아온다. 저장한 자리는 그대로다 */
    rattle(x, z, vx, vz) { let best = null, low = 0.9; for (const t of S.things) { const d = dist(t, { x, z }) - THING[t.k].r; if (d < low) { low = d; best = t; } } if (!best) return false; const v = Math.hypot(vx, vz) || 1, k = Math.min(0.34, v * 0.035) * (calm ? 0.3 : 1); best.jig = { x: 0, z: 0, vx: vx / v * k, vz: vz / v * k, t: 0 }; return true; },
    remote, S, trees, update, list, burst, selfOpts, chop, hit, stopChop, onBeat, gather, startPlace, stopPlace, confirm, canPlace, feed, takeBack, gift, save, guarded, nearTree, front, canPay, need: (cost) => need(cost, g.count), tex: (k) => texOf(k), lit, days: () => S.days,
    get chopping() { return C; }, get placing() { return P; }, play, get busy() { return !!C || !!P || !!play.shaking; }, fires: () => of('fire').filter(lit), allFires: () => of('fire'), puffAt: (x, y, z) => burst('dust', 12, x, y, z, { v: 0.5, up: 1.6, g: -0.4, s: 0.3, life: 1.6 }),
    prompt: () => (C ? (C.phase === 'cut' ? 'E · 고리가 겹칠 때 톡!' : null) : P ? (P.ok ? `E · 여기에 ${nameOf(P.k)} 놓기  ·  X 그만두기` : `${P.why || '여기에는 놓을 수 없어요'}  ·  X 그만두기`) : null),
    marks: () => S.things.map((t) => ({ x: t.x, z: t.z, icon: iconOf(t.k) })), stumps: () => Object.keys(S.felled).filter((i) => grownK(i) < 0.6).map((i) => trees[i]),
  };
}
