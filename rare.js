// 그곳에만 있는 것: 정해진 구역에서 정해진 때에만 하나씩 나타나는 희귀한 것들. 주우면 그 구역에는 이틀 뒤에 다시 나타난다.
import { store } from './save.js?v=196';
const KEY = 'fow:rare:v1', REST_DAYS = 2, SHOW = 95, NEAR = 17;
export const RARES = {
  petalglass: { name: '벚꽃 유리구슬', icon: '🔮', size: 0.62, where: '벚꽃 골짜기', hint: '벚꽃 골짜기 어딘가, 해가 떠 있을 때', say: '꽃잎 한 장이 그대로 잠들어 있어요' },
  clover: { name: '네잎클로버', icon: '🍀', size: 0.6, where: '꽃밭 둘레 풀밭', hint: '꽃밭 둘레 풀밭, 해가 떠 있을 때', say: '좋은 일이 생길 것 같아요' },
  moonshroom: { name: '달빛 버섯', icon: '🌙', size: 0.8, where: '깊은 숲', hint: '깊은 숲 나무 사이, 밤에만', say: '갓 속에 달빛이 고여 있어요' },
  starshard: { name: '별똥별 조각', icon: '🌠', size: 0.72, where: '높은 언덕', hint: '가장 높은 언덕 둘레, 밤에만', say: '아직 따뜻해요. 방금 떨어졌나 봐요' },
  amber: { name: '숲의 호박', icon: '🔶', size: 0.62, where: '소나무 숲', hint: '소나무 숲 나무 사이, 언제든지', say: '아주 오래전 잎사귀가 들어 있어요' },
  shell: { name: '무지개 조개', icon: '🐚', size: 0.58, where: '남쪽 물가', hint: '남쪽 낚시터 가까운 물가, 언제든지', say: '귀에 대면 파도 소리가 나요' },
  frostbloom: { name: '서리꽃', icon: '❄️', size: 0.8, where: '얼어붙은 호수', hint: '눈이 쌓여 작은 호수가 얼었을 때, 얼음 위에', say: '손바닥 위에서도 녹지 않아요' },
};

// ───────── 그림(200×200) ─────────
const INK = 'rgba(96,62,60,.62)';
const fill = (c, col, f) => { c.beginPath(); f(); c.fillStyle = col; c.fill(); c.stroke(); };
const rad = (c, x, y, r, ...st) => { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r); st.forEach((k, i) => g.addColorStop(i / (st.length - 1), k)); return g; };
const lin = (c, y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((k, i) => g.addColorStop(i / (st.length - 1), k)); return g; };
const shine = (c, x, y, rx, ry, a = -0.6) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); };
const petals = (c, x, y, n, len, w, col, turn = 0) => { for (let i = 0; i < n; i += 1) { c.save(); c.translate(x, y); c.rotate(turn + i / n * 6.283); fill(c, col, () => { c.moveTo(0, 0); c.bezierCurveTo(-w, -len * 0.4, -w * 0.8, -len, 0, -len * 0.9); c.bezierCurveTo(w * 0.8, -len, w, -len * 0.4, 0, 0); }); c.restore(); } };
const ART = {
  petalglass(c) {
    fill(c, rad(c, 100, 112, 78, '#ffffff', '#ffe6ef', '#f7bfd4', '#d995bd'), () => c.arc(100, 112, 78, 0, 7));
    c.lineWidth = 3; petals(c, 102, 120, 5, 44, 20, '#ff9fbd', 0.2); c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(102, 120, 8, 0, 7); c.fill();
    shine(c, 66, 74, 24, 12); shine(c, 152, 158, 8, 4);
  },
  clover(c) {
    c.lineWidth = 11; c.strokeStyle = '#5f9a55'; c.beginPath(); c.moveTo(100, 92); c.quadraticCurveTo(108, 150, 84, 196); c.stroke(); c.lineWidth = 5; c.strokeStyle = INK;
    for (let i = 0; i < 4; i += 1) { c.save(); c.translate(100, 88); c.rotate(0.785 + i * 1.571); fill(c, lin(c, -80, 0, '#a8e08a', '#5fb068'), () => { c.moveTo(0, 0); c.bezierCurveTo(-52, -22, -46, -80, -17, -76); c.quadraticCurveTo(-4, -74, 0, -62); c.quadraticCurveTo(4, -74, 17, -76); c.bezierCurveTo(46, -80, 52, -22, 0, 0); }); c.lineWidth = 4; c.strokeStyle = 'rgba(240,255,220,.75)'; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -50); c.stroke(); c.lineWidth = 5; c.strokeStyle = INK; c.restore(); }
  },
  moonshroom(c) {
    fill(c, lin(c, 90, 198, '#fffbe6', '#c9d4f2'), () => { c.moveTo(80, 96); c.quadraticCurveTo(84, 150, 70, 196); c.lineTo(130, 196); c.quadraticCurveTo(116, 150, 120, 96); });
    fill(c, lin(c, 8, 112, '#c6d6ff', '#7d8fe0', '#5f69bd'), () => { c.moveTo(10, 102); c.bezierCurveTo(14, -20, 186, -20, 190, 102); c.quadraticCurveTo(100, 130, 10, 102); });
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(98, 56, 24, 0.6, 5.0); c.quadraticCurveTo(88, 58, 98 + 24 * Math.cos(0.6), 56 + 24 * Math.sin(0.6)); c.fill();
    for (const [x, y, r] of [[46, 78, 8], [150, 72, 10], [140, 34, 5], [60, 36, 5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  },
  starshard(c) {
    fill(c, lin(c, 10, 190, '#fffde0', '#ffe07a', '#ffb45e'), () => { for (let i = 0; i < 10; i += 1) { const a = -1.571 + 0.14 + i * 0.6283, r = i % 2 ? 44 : 92; c.lineTo(100 + Math.cos(a) * r, 104 + Math.sin(a) * r); } c.closePath(); });
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(112, 20); c.lineTo(100, 104); c.lineTo(72, 66); c.fill(); c.strokeStyle = 'rgba(214,120,60,.45)'; c.lineWidth = 4; c.beginPath(); c.moveTo(100, 104); c.lineTo(178, 88); c.moveTo(100, 104); c.lineTo(142, 184); c.moveTo(100, 104); c.lineTo(44, 176); c.stroke();
  },
  amber(c) {
    fill(c, rad(c, 100, 110, 92, '#fff0b0', '#ffc65c', '#ee9434', '#b9601f'), () => { c.moveTo(94, 22); c.bezierCurveTo(168, 14, 196, 92, 176, 146); c.bezierCurveTo(158, 200, 54, 206, 30, 156); c.bezierCurveTo(4, 104, 36, 28, 94, 22); });
    c.save(); c.translate(106, 118); c.rotate(0.6); c.lineWidth = 3; fill(c, 'rgba(120,96,36,.7)', () => { c.moveTo(0, 46); c.bezierCurveTo(-38, 14, -26, -30, 0, -48); c.bezierCurveTo(26, -30, 38, 14, 0, 46); }); c.strokeStyle = 'rgba(255,220,130,.8)'; c.beginPath(); c.moveTo(0, 56); c.lineTo(0, -34); c.stroke(); c.restore(); shine(c, 62, 66, 22, 11);
  },
  shell(c) {
    const g = c.createLinearGradient(16, 0, 184, 0); ['#ffb9c6', '#ffdfae', '#fdf3b4', '#bfe9cd', '#b4d9f6', '#d3c0f2'].forEach((k, i) => g.addColorStop(i / 5, k));
    fill(c, g, () => { c.moveTo(78, 184); c.quadraticCurveTo(-4, 124, 14, 82); c.quadraticCurveTo(28, 62, 44, 64); c.quadraticCurveTo(48, 32, 78, 38); c.quadraticCurveTo(100, 14, 122, 38); c.quadraticCurveTo(152, 32, 156, 64); c.quadraticCurveTo(172, 62, 186, 82); c.quadraticCurveTo(204, 124, 122, 184); c.closePath(); });
    c.strokeStyle = 'rgba(150,96,110,.4)'; c.lineWidth = 4; for (const x of [44, 78, 122, 156]) { c.beginPath(); c.moveTo(100 + (x - 100) * 0.25, 178); c.quadraticCurveTo(100 + (x - 100) * 0.9, 120, x, x === 44 || x === 156 ? 66 : 40); c.stroke(); } shine(c, 56, 92, 7, 20, 0.35);
  },
  frostbloom(c) {
    c.strokeStyle = 'rgba(70,120,170,.6)'; c.lineWidth = 4; petals(c, 100, 100, 6, 98, 25, lin(c, -98, 0, '#ffffff', '#a9dcf8'), 0); petals(c, 100, 100, 6, 58, 18, '#d9f3ff', 0.524);
    fill(c, '#fffbe0', () => c.arc(100, 100, 13, 0, 7)); shine(c, 92, 34, 5, 14, 0.1);
  },
};
const draw = (k) => (c, w) => { c.scale(w / 200, w / 200); c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; ART[k](c); };
const canvases = {}, urls = {};
export const rareCanvas = (k) => { if (!canvases[k]) { const cv = canvases[k] = document.createElement('canvas'); cv.width = cv.height = 200; draw(k)(cv.getContext('2d'), 200); } return canvases[k]; };
export const rarePic = (k) => (RARES[k] ? urls[k] ||= rareCanvas(k).toDataURL() : null);

const hash = (n, s) => { let a = Math.imul(n + 1, 374761393) ^ Math.imul(s + 7, 668265263); a = Math.imul(a ^ (a >>> 13), 1274126177); return (a ^ (a >>> 16)) >>> 0; };

export function createRare(g) {
  const { THREE, scene, player, pickups, calm, sound, toast, waterY, half } = g, kinds = Object.keys(RARES), taken = {}, live = {};
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); for (const k of kinds) if (Number.isFinite(s?.[k]) && s[k] >= 0) taken[k] = s[k]; } catch (_) { /* 처음부터 */ }
  const save = () => store(KEY, JSON.stringify(taken));

  // ── 걸어서 갈 수 있는 땅(2m 칸): 쉼터에서 번져 나간다
  const N = half, land = new Uint8Array(N * N), cell = (v) => Math.min(N - 1, Math.max(0, Math.floor((v + half) / 2)));
  { const q = [cell(0) * N + cell(5)]; land[q[0]] = 2; while (q.length) { const k = q.pop(), i = k % N, j = (k - i) / N; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, m = v * N + u; if (u < 3 || v < 3 || u >= N - 3 || v >= N - 3 || land[m]) continue; land[m] = 1; if (g.heightAt(u * 2 - half + 1, v * 2 - half + 1) > waterY + 0.2) { land[m] = 2; q.push(m); } } } }
  const reach = (x, z) => land[cell(z) * N + cell(x)] === 2;
  const many = (x, z, r, f, n) => { let c = 0; for (const t of g.trees) if (Math.abs(t.x - x) < r && Math.abs(t.z - z) < r && f(t) && (c += 1) >= n) return true; return false; };

  /** 그런 나무가 둘레 28m 안에 가장 많이 모인 곳. avoid에서는 멀리 */
  const grove = (f, avoid) => { const T = g.trees.filter((t) => f(t) && reach(t.x, t.z)); let best = { x: 0, z: 0 }, most = -1; for (const t of T) { if (Math.abs(t.x) > half - 50 || Math.abs(t.z) > half - 50 || avoid.some(([p, r]) => Math.hypot(p.x - t.x, p.z - t.z) < r)) continue; let n = 0; for (const q of T) { const a = q.x - t.x, b = q.z - t.z; if (a * a + b * b < 784) n += 1; } if (n > most) { most = n; best = t; } } return { x: best.x, z: best.z }; };

  // ── 구역마다 나타날 수 있는 자리
  const P = g.places, S = P['남쪽 낚시터'], B = P['벚꽃 골짜기'], H = P['높은 언덕'], far = (p, x, z) => Math.hypot(p.x - x, p.z - z);
  const home = { x: 0, z: 0 }, deep = grove((t) => t.kind === 3, [[home, 70], [B, 80], [{ x: 165, z: -92 }, 62]]), pine = grove((t) => t.kind === 3, [[home, 70], [B, 50], [deep, 60]]);
  const AREA = {
    petalglass: { c: B, r: 32, ok: (x, z) => many(x, z, 9, (t) => t.kind === 2, 2) },
    clover: { c: P['꽃밭'], r: 34, ok: (x, z) => far(P['꽃밭'], x, z) > 9 && Math.hypot(x, z) > 9 },
    moonshroom: { c: deep, r: 32, ok: (x, z) => many(x, z, 9, (t) => t.kind === 3, 2) },
    starshard: { c: H, r: 30, ok: (x, z, h) => h > g.heightAt(H.x, H.z) - 7 },
    amber: { c: pine, r: 32, ok: (x, z) => many(x, z, 8, (t) => t.kind === 3, 1) },
    shell: { c: S, r: 60, ok: (x, z, h) => h < waterY + 1.3 },
    frostbloom: { r: half - 12, ice: true, ok: (x, z) => { for (let a = 0; a < 6.2; a += 0.5) if (reach(x + Math.cos(a) * 14, z + Math.sin(a) * 14)) return true; return false; } },
  };
  const spots = {}; { let s = 0; const rnd = g.seeded(77031); for (const k of kinds) { const A = AREA[k], L = spots[k] = []; for (let i = 0; i < 9000 && L.length < 24; i += 1) { const x = (A.c?.x || 0) + (rnd() * 2 - 1) * A.r, z = (A.c?.z || 0) + (rnd() * 2 - 1) * A.r; if (A.c && far(A.c, x, z) > A.r) continue; if (Math.abs(x) > half - 12 || Math.abs(z) > half - 12) continue; const h = g.heightAt(x, z);
    if (A.ice ? !(h < waterY - 0.15 && g.inland(x, z) > 0.5) : !(h > waterY + 0.35 && reach(x, z))) continue; if (!A.ok(x, z, h) || (!A.ice && g.blocked(x, z)) || L.some((q) => far(q, x, z) < 5)) continue; L.push({ x, z }); } s += L.length; } }

  // ── 보이는 것: 그림 한 장과 그 위에서 도는 반짝임
  const glint = g.makeTexture(64, 64, (c) => { c.fillStyle = '#fff6cf'; c.beginPath(); c.moveTo(32, 0); c.quadraticCurveTo(35, 29, 64, 32); c.quadraticCurveTo(35, 35, 32, 64); c.quadraticCurveTo(29, 35, 0, 32); c.quadraticCurveTo(29, 29, 32, 0); c.fill(); });
  const board = (map, n, opt) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(map, { sway: 0, ...opt }), n); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const stars = board(glint, 4, { glow: 1 }), mesh = {}, set = (m, i, x, y, z, s) => { g.dummy.position.set(x, y, z); g.dummy.rotation.set(0, 0, 0); g.dummy.scale.set(s, s, s); g.dummy.updateMatrix(); m.setMatrixAt(i, g.dummy.matrix); m.instanceMatrix.needsUpdate = true; };
  const meshOf = (k) => mesh[k] ||= board(g.makeTexture(200, 200, draw(k)), 1, { glow: k === 'clover' ? 0.35 : 0.7 });

  const day = () => Math.floor(g.days()), sunny = () => g.night() < 0.35, dark = () => g.night() > 0.6;
  const WHEN = { petalglass: sunny, clover: sunny, moonshroom: dark, starshard: dark, frostbloom: () => g.icy() }, ready = (k) => !(g.days() - taken[k] < REST_DAYS && g.days() >= taken[k]) && (WHEN[k]?.() ?? true);
  function hide(k) { const p = live[k]; if (!p) return; const i = pickups.indexOf(p); if (i >= 0) pickups.splice(i, 1); mesh[k].visible = false; delete live[k]; }
  function show(k) {
    const L = spots[k], n = L.length, d = day(); for (let i = 0; i < n; i += 1) {
      const q = L[(hash(d, kinds.indexOf(k)) + i) % n]; if (g.blocked(q.x, q.z)) continue; const y = g.groundAt(q.x, q.z), s = RARES[k].size, m = meshOf(k); if (AREA[k].ice && y < waterY) continue;
      const p = { type: k, once: true, rare: true, mesh: m, index: 0, x: q.x, z: q.z, y, s, aspect: 1, takenAt: 0, day: d, heard: false, onTake() { taken[k] = g.days(); save(); hide(k); sound.rare('take'); g.burst('star', 9, q.x, y + 0.5, q.z, { v: 1.6, up: 3, g: 3, s: 0.34 }); g.cheer(); } };
      set(m, 0, q.x, y - 0.03, q.z, s); live[k] = p; pickups.push(p); return;
    }
  }
  let look = 0;
  function update(t) {
    if (t > look) { look = t + 0.5; for (const k of kinds) { const p = live[k]; if (p && (!ready(k) || (p.day !== day() && far(p, player.x, player.z) > SHOW) || g.blocked(p.x, p.z))) hide(k); if (!live[k] && ready(k)) show(k); } }
    let best = null, bd = SHOW; for (const k in live) { const p = live[k], d = far(p, player.x, player.z); p.mesh.visible = d < SHOW && !g.away(); if (d < bd) { bd = d; best = p; } }
    stars.visible = !!best && !g.away(); if (!stars.visible) return;
    const big = 0.2 + 0.3 * Math.min(1, bd / 45); // 멀수록 조금 크게 그려 눈에 띈다
    for (let i = 0; i < 4; i += 1) { const u = calm ? 0.5 : (t * 0.45 + i * 0.25) % 1, a = i * 2.4 + Math.floor(t * 0.45 + i * 0.25) * 1.9; set(stars, i, best.x + Math.cos(a) * 0.38, best.y + 0.15 + (i % 3) * 0.24 + u * 0.35, best.z + Math.sin(a) * 0.38, Math.max(0.001, big * Math.sin(u * 3.1416))); }
    if (bd < NEAR && !best.heard && !g.busyNow()) { best.heard = true; sound.rare('near'); toast('✨ 가까이에서 무언가 반짝여요', 3400); }
  }
  return { areas: { 깊은숲: deep, 소나무숲: pine }, update, live, spots, taken, land: reach, day };
}
