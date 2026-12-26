// 야생 몽실이: 사는 곳마다 다른 여덟 마리. 천천히 다가가면 마음을 열고, 친구가 되면 함께 걷는다.
//  그림은 다마고치 몽실이 원본(vendor/mongsil.svg)의 부위를 바꿔 만든다. 굶거나 떠나거나 미움받는 일은 없다.
import { FLOAT } from './laws.js?v=215';
import { bus } from './bus.js?v=215';
import { MONGS, MPOSE } from './shared.js?v=215';
import { season, santa } from './season.js?v=215';
import * as THREE from './vendor/three.module.min.js';
import { BLOOMS, FAVORITE, PETAL, blossom, seedOf } from './garden.js?v=215';
const KEY = 'fow:mongsil:v1', FRIEND = 6, MAX = 10;
const COLORS = { cream: ['#FCECD4', '#FCB5B5'], pink: ['#FFD9DF', '#F7A3B1'], mint: ['#D3F0E1', '#FCB5B5'], lavender: ['#E4DBFB', '#FCB5B5'] };
export const WILD = [
  { id: 'c1', color: 'cream', name: '구름', place: '쉼터 들판', size: 1.15 }, { id: 'c2', color: 'cream', name: '도토리', place: '북쪽 숲', size: 0.95 },
  { id: 'p1', color: 'pink', name: '벚꽃', place: '벚꽃 골짜기', size: 1.1 }, { id: 'p2', color: 'pink', name: '솜사탕', place: '벚꽃 골짜기 옆 풀밭', size: 0.9 },
  { id: 'm1', color: 'mint', name: '퐁당', place: '쉼터 낚시터', size: 1.1 }, { id: 'm2', color: 'mint', name: '이슬', place: '남쪽 낚시터', size: 0.95 },
  { id: 'l1', color: 'lavender', name: '별이', place: '밤의 높은 언덕', size: 1.15 }, { id: 'l2', color: 'lavender', name: '달콩', place: '밤의 북쪽 낚시터', size: 0.9 },
];
const SNACKS = ['berry', 'mushroom', 'acorn'];
const D = '#463328', O = '#764C37', IN = '#8A4A3E';
const ln = (d, w, c = D) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const EYES = {
  happy: (x) => ln(`M${x - 50} 540 Q${x} 470 ${x + 50} 540`, 15), closed: (x) => ln(`M${x - 52} 522 Q${x} 568 ${x + 52} 522`, 15),
  sad: (x, s) => `<ellipse cx="${x}" cy="526" rx="58" ry="58" fill="${D}"/><circle cx="${x - 12}" cy="507" r="16" fill="#FCFCFC"/><circle cx="${x + 23}" cy="539" r="10" fill="#FCFCFC"/>${ln(`M${x - 6 * s} 450 L${x - 54 * s} 438`, 11, O)}`,
  surprised: (x) => `<ellipse cx="${x}" cy="518" rx="56" ry="72" fill="${D}"/><circle cx="${x - 14}" cy="488" r="14" fill="#FCFCFC"/><circle cx="${x + 18}" cy="540" r="8" fill="#FCFCFC"/>`,
};
const MOUTHS = {
  open: `<path d="M618 552 Q671 556 724 552 Q718 628 671 630 Q624 628 618 552Z" fill="${IN}" stroke="${O}" stroke-width="11" stroke-linejoin="round"/><path d="M640 612 Q671 588 702 612 Q690 628 671 629 Q652 628 640 612Z" fill="#F49AA6"/>`,
  round: `<ellipse cx="671" cy="578" rx="28" ry="33" fill="${IN}" stroke="${O}" stroke-width="11"/>`, pout: ln('M632 584 Q671 552 710 584', 12, O),
  sleep: `<ellipse cx="671" cy="576" rx="14" ry="16" fill="${IN}" stroke="${O}" stroke-width="9"/>`, chew: ln('M626 562 C630 586 656 588 671 566 C686 588 712 586 716 562', 12, O),
};
const ARMS = { up: [22, -150, -30], fwd: [40, -30, 20] };
const POSES = { normal: [], blink: ['closed'], walk: [null, 'open'], happy: ['happy', 'open', 'up'], pet: ['happy', null, 'fwd'], sleep: ['closed', 'sleep'], wow: ['surprised', 'round', 'up'], shy: ['sad', 'pout'], eat: ['happy', 'chew', 'fwd'], back: [] };
const W = 500, H = 430, FLOWER_AT = [330, 92], HAT_AT = [226, 82, 74];
const GIFT_GAP = [300, 480]; // 선물 사이 간격(초): 적어도 5분

export function createMongsil(g) {
  const { player, scene, sound, toast, calm } = g, R = (a, b) => a + Math.random() * (b - a), dummy = new THREE.Object3D();
  // ───────── 그림 ─────────
  const cache = {}; let source = null; const ready = fetch('vendor/mongsil.svg').then((r) => r.text()).then((s) => { source = s; }).catch(() => { /* 그림이 없으면 나타나지 않는다 */ });
  function pose(color, name) {
    const k = `${color}/${name}`; if (cache[k]) return cache[k]; if (!source) return null;
    const c = cache[k] = { tex: null, url: '' }, doc = new DOMParser().parseFromString(source.replaceAll('#FCECD4', COLORS[color][0]).replaceAll('#FCB5B5', COLORS[color][1]), 'image/svg+xml'), root = doc.documentElement, el = (id) => doc.getElementById(id);
    const inner = (id, s) => { el(id).replaceChildren(...new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${s}</svg>`, 'image/svg+xml').documentElement.childNodes); };
    const [eye, mouth, arm] = POSES[name];
    if (name === 'back') { for (const id of ['eyeL', 'eyeR', 'mouth', 'cheeks', 'heart', 'armL', 'armR']) el(id).remove(); const t = el('tail'); t.setAttribute('transform', 'translate(-530 40)'); t.parentNode.append(t); }
    else { if (eye) { inner('eyeL', EYES[eye](504, 1)); inner('eyeR', EYES[eye](838, -1)); } if (mouth) inner('mouth', MOUTHS[mouth]); if (arm) for (const [id, s, x, y] of [['armL', 1, 351, 771], ['armR', -1, 971, 774]]) { const [dx, dy, a] = ARMS[arm]; el(id).setAttribute('transform', `translate(${dx * s} ${dy}) rotate(${a * s} ${x} ${y})`); } }
    root.setAttribute('viewBox', '80 20 1250 1075'); root.setAttribute('width', W); root.setAttribute('height', H);
    const im = new Image(); im.onload = () => { const t = g.makeTexture(W, H, (ctx) => ctx.drawImage(im, 0, 0, W, H)); c.tex = t; }; im.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(root))}`; c.url = im.src; return c;
  }
  //  꽃을 받은 몽실이는 귀 옆에 꽂고 다닌다
  const worn = {};
  /** 꽃과 산타 모자를 그림에 얹는다. 모자는 크리스마스 철에만, 친구는 메뉴에서 벗길 수 있다 */
  const dressed = (color, name, base, type, hat) => (type || hat ? worn[`${color}/${name}/${type || ''}${hat ? '/산타' : ''}`] ||= g.makeTexture(W, H, (ctx) => { ctx.drawImage(base.image, 0, 0); if (hat) santa(ctx, HAT_AT[0], HAT_AT[1], HAT_AT[2]); if (type) blossom(ctx, FLOWER_AT[0], FLOWER_AT[1], 50, type); }) : base);
  function texOf(m, name) {
    const base = pose(m.color, name)?.tex || null, q = store[m.id]; return base && dressed(m.color, name, base, q?.wear, season.xmas && !q?.bare);
  }
  /** 다른 사람의 몽실이 그림: 그 사람이 꽂아 준 꽃까지 */
  function skin(c, name, type, bare) { const w = WILD.find((q) => q.id === c), base = w && pose(w.color, name)?.tex; return base ? dressed(w.color, name, base, type, season.xmas && !bare) : null; }
  const warm = (color) => Object.keys(POSES).forEach((n) => pose(color, n));

  // ───────── 저장 ─────────
  let pal = null, store = {};
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.list) for (const w of WILD) { const q = s.list[w.id]; if (q && q.p >= 0) store[w.id] = { p: Math.min(MAX, Math.floor(q.p)), name: typeof q.name === 'string' ? q.name.slice(0, 8) : '', ...(PETAL[q.wear] ? { wear: q.wear } : {}), ...(q.bare === true ? { bare: true } : {}) }; } if (store[s?.pal]?.p >= FRIEND) pal = s.pal; } catch (_) { store = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ pal, list: store })); } catch (_) { /* 저장 불가 시 이번 판에만 */ } };

  // ───────── 여덟 마리 ─────────
  /** 몽실이가 딛는 높이. 함께 걷는 몽실이는 깊은 물에서 솜처럼 동동 뜬다 */
  const floats = (m) => g.waterY - m.size * FLOAT.mong * 0.7, foot = (m, x = m.x, z = m.z) => { const h = g.groundAt(x, z); return isPal(m) ? Math.max(h, floats(m)) : h; };
  const dry = (x, z) => { const c = g.collide(x, z, 0.45); return g.groundAt(x, z) > g.waterY + 0.25 && c.x === x && c.z === z; };
  const spot = (o) => { for (let r = 0; r < 40; r += 1) for (let i = 0; i < 12; i += 1) { const a = i / 12 * 6.283 + r, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (dry(x, z)) return { x, z }; } return { x: o.x, z: o.z }; };
  const all = WILD.map((w, i) => {
    const home = spot(g.homes[w.id]), mesh = new THREE.InstancedMesh(g.quad, g.billboardMaterial(null, { sway: 0, glow: w.color === 'lavender' ? 0.3 : 0 }), 1); mesh.material.transparent = true; mesh.renderOrder = 2; /* 그림자가 발을 덮지 않게 나중에 그린다 */ mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
    return { ...w, i, home, mesh, x: home.x, z: home.z, y: 0, vx: 0, vz: 0, flip: 0, back: false, hop: R(0, 6), goal: null, nextAt: R(0, 4), react: 0, rp: '', calm: 0, saw: -99, scare: 0, near: 0, bored: 0, pettedAt: -99, fedAt: -99, stuck: 0, blink: R(0, 4), now: '', zAt: 0 };
  });
  const shade = new THREE.InstancedMesh(g.flat, g.shadeMat, all.length); shade.frustumCulled = false; shade.renderOrder = 1; scene.add(shade);
  const pts = (m) => store[m.id]?.p ?? -1, isPal = (m) => m.id === pal, friend = (m) => pts(m) >= FRIEND, byId = (id) => all.find((m) => m.id === id);
  const nameOf = (m) => (friend(m) ? store[m.id].name || m.name : '야생 몽실이');
  const asleep = (m, h = g.hour()) => !isPal(m) && (m.color === 'lavender' ? h > 7 && h < 17.5 : h > 22.3 || h < 5);

  // ───────── 마음 표시(하트·음표·잠·느낌표) ─────────
  const draw = { heart: (c) => { c.fillStyle = '#FF8FA3'; c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(-8, 28, 8, 4, 32, 20); c.bezierCurveTo(56, 4, 72, 28, 32, 54); c.fill(); c.lineWidth = 3; c.strokeStyle = O; c.stroke(); }, note: (c) => { c.strokeStyle = c.fillStyle = '#c98bb0'; c.lineWidth = 5; c.beginPath(); c.moveTo(38, 44); c.lineTo(38, 12); c.quadraticCurveTo(52, 16, 50, 28); c.stroke(); c.beginPath(); c.ellipse(29, 46, 11, 8, -0.3, 0, 7); c.fill(); }, zzz: (c) => { c.strokeStyle = '#8f8fc4'; c.lineWidth = 7; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(16, 18); c.lineTo(46, 18); c.lineTo(18, 46); c.lineTo(48, 46); c.stroke(); }, wow: (c) => { c.strokeStyle = '#f0a04f'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(32, 10); c.lineTo(32, 36); c.moveTo(32, 53); c.lineTo(32, 54); c.stroke(); }, sweat: (c) => { c.fillStyle = '#9FD3F0'; c.strokeStyle = O; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 8); c.bezierCurveTo(56, 40, 46, 56, 32, 56); c.bezierCurveTo(18, 56, 8, 40, 32, 8); c.fill(); c.stroke(); } };
  const marks = {}, pool = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return { s, t: 9, life: 1 }; });
  function emote(kind, x, y, z, n = 1, where = scene, k = 1) {
    marks[kind] ||= g.makeTexture(64, 64, draw[kind]);
    for (let i = 0; i < n; i += 1) { const p = pool.find((q) => !q.s.visible); if (!p) return; where.add(p.s); p.s.material.map = marks[kind]; p.s.material.needsUpdate = true; Object.assign(p, { t: -i * 0.16, life: kind === 'zzz' ? 2.4 : 1.5, x: x + (n > 1 ? R(-0.4, 0.4) * k : 0.25 * k), y, z, k, w: R(0, 6) }); p.s.visible = true; p.s.material.opacity = 0; }
  }
  function moveMarks(dt) { for (const p of pool) { if (!p.s.visible) continue; p.t += dt; const q = p.t / p.life; if (q >= 1) { p.s.visible = false; continue; } if (q < 0) continue; p.s.position.set(p.x + Math.sin(p.t * 3 + p.w) * 0.08, p.y + (calm ? 0.15 : q * 0.7 * p.k), p.z); p.s.scale.setScalar((0.2 + 0.12 * Math.min(1, q * 4)) * p.k); p.s.material.opacity = Math.min(1, q * 6) * (1 - Math.max(0, q - 0.6) / 0.4); } }
  const top = (m) => [m.x, m.y + m.size * 0.98, m.z];

  // ───────── 움직임 ─────────
  function go(m, x, z, speed, dt) {
    const d = Math.hypot(x - m.x, z - m.z); if (d < 0.12) { m.vx = m.vz = 0; return true; }
    const s = Math.min(speed, d / Math.max(dt, 0.016)), e = 1 - Math.exp(-dt * 7); m.vx += ((x - m.x) / d * s - m.vx) * e; m.vz += ((z - m.z) / d * s - m.vz) * e;
    const c = g.collide(m.x + m.vx * dt, m.z + m.vz * dt, 0.35), before = Math.hypot(x - m.x, z - m.z); if ((isPal(m) || g.groundAt(c.x, c.z) > g.waterY - 0.3)) { m.x = c.x; m.z = c.z; }
    m.stuck = before - Math.hypot(x - m.x, z - m.z) < speed * dt * 0.15 ? m.stuck + dt : 0; return false;
  }
  /** 나란히 걷기: 플레이어의 속도를 그대로 따르고, 옆자리에서 벌어진 만큼만 천천히 보탠다. 따라잡아도 멈추지 않는다 */
  const gait = { x: NaN, z: 0, vx: 0, vz: 0 }; // 플레이어가 실제로 나아간 속도(벽에 막히면 0)
  function track(dt) { let vx = (player.x - gait.x) / dt, vz = (player.z - gait.z) / dt; if (!(Math.hypot(vx, vz) < 14)) vx = vz = 0; const e = 1 - Math.exp(-dt * 10); gait.vx += (vx - gait.vx) * e; gait.vz += (vz - gait.vz) * e; gait.x = player.x; gait.z = player.z; }
  function pace(m, goal, dt) {
    const pvx = gait.vx, pvz = gait.vz, ex = goal.x - m.x, ez = goal.z - m.z, gd = Math.hypot(ex, ez), pull = Math.min(gd * 1.5, 3.2) / (gd || 1); let wx = pvx + ex * pull, wz = pvz + ez * pull; const w = Math.hypot(wx, wz), top = 11; if (w > top) { wx *= top / w; wz *= top / w; }
    const e = 1 - Math.exp(-dt * 6); m.vx += (wx - m.vx) * e; m.vz += (wz - m.vz) * e; const nx = m.x + m.vx * dt, nz = m.z + m.vz * dt, c = g.collide(nx, nz, 0.35), ok = (isPal(m) || g.groundAt(c.x, c.z) > g.waterY - 0.3), went = ok ? Math.hypot(c.x - m.x, c.z - m.z) : 0, should = Math.hypot(m.vx, m.vz) * dt; if (ok) { m.x = c.x; m.z = c.z; }
    m.stuck = gd > 2 && went < should * 0.3 ? m.stuck + dt : Math.max(0, m.stuck - dt * 2);
  }
  // ── 함께하기: 야생 몽실이는 가장 가까운 사람의 화면이 움직이고, 남들은 그 자취를 따라 그린다
  //  내가 말을 걸거나 함께 놀면 6초 동안은 내 화면이 이끈다. 볼 사람이 없으면 아무것도 보내지 않는다
  let nowT = 0, tellAt = 0; const claim = (m) => { m.mineTill = nowT + 6; }, lead = (m) => {
    if (!bus.multi || isPal(m) || m.mineTill > nowT) return true; const told = m.led?.at ?? -99; if (bus.first(m.x, m.z)) { m.idle = nowT; return nowT - told >= 3; }
    m.idle ??= nowT; return !bus.away() && nowT - Math.max(told, m.idle) > 12 + bus.id * 1.5; // 이끌 사람의 창이 감춰져 조용하면 이어받는다
  };
  function trail(m, t, dt) {
    if (m.react > 0) { m.react -= dt; return m.rp; } const L = m.led; if (!L) { m.vx = m.vz = 0; return asleep(m) ? 'sleep' : 'normal'; } const d = Math.hypot(L.x - m.x, L.z - m.z); if (d > 14) { m.x = L.x; m.z = L.z; }
    if (d > 0.12 && d <= 14) { const s = Math.min(d / Math.max(dt, 0.016), L.v), e = 1 - Math.exp(-dt * 7); m.vx += ((L.x - m.x) / d * s - m.vx) * e; m.vz += ((L.z - m.z) / d * s - m.vz) * e; m.x += m.vx * dt; m.z += m.vz * dt; return 'walk'; } m.vx = m.vz = 0; return L.p === 'walk' ? 'normal' : L.p;
  }
  function tell(t) { // 남들이 그리고 있을 자리(m.say)와 1m 넘게 벌어지거나 하는 일이 바뀌면 알린다
    if (!bus.multi || t < tellAt) return; const l = []; for (const m of all) {
      if (isPal(m)) { m.say = null; continue; } if (!lead(m)) { m.say = null; continue; } const by = bus.watched(m.x, m.z); if (!by || Math.hypot(player.x - m.x, player.z - m.z) > 44) { m.say = null; continue; }
      const S = m.say, p = ['blink', 'back'].includes(m.now) ? (Math.hypot(m.vx, m.vz) > 0.3 ? 'walk' : 'normal') : m.now || 'normal', walk = p === 'walk'; let x = m.x, z = m.z; if (S) { const d = Math.hypot(S.tx - S.x, S.tz - S.z), s = Math.min(d, S.v * (t - S.at)); if (d > 0) { S.x += (S.tx - S.x) / d * s; S.z += (S.tz - S.z) / d * s; } S.at = t; } if (walk) { const gx = m.goal ? m.goal.x - m.x : 0, gz = m.goal ? m.goal.z - m.z : 0, sp = Math.hypot(m.vx, m.vz); if (m.goal && sp > 0.4 && gx * m.vx + gz * m.vz > 0.85 * sp * Math.hypot(gx, gz)) { x = m.goal.x; z = m.goal.z; } else { x += m.vx * 0.7; z += m.vz * 0.7; } }
      if (S && S.by !== by && by.split(',').every((q) => S.by.split(',').includes(q))) S.by = by; // 볼 사람이 줄기만 했으면 다시 보낼 것이 없다
      if (S && S.by === by && S.p === p && Math.hypot(S.tx - x, S.tz - z) < 0.6) continue; // 이미 알린 곳: 남의 화면이 따라오는 중이다
      if (S && S.by === by && (S.p === p || (p === 'normal' && S.p === 'walk' && Math.hypot(S.tx - m.x, S.tz - m.z) < 0.7) || (walk && Math.hypot(S.tx - x, S.tz - z) < 0.6)) && Math.hypot(S.x - m.x, S.z - m.z) < 1.1) continue; if (S && S.by === by && t - S.sent < (S.p === p ? 1.5 : 0.6)) continue; if (Math.hypot(player.x - x, player.z - z) > 44) { x = m.x; z = m.z; }
      l.push([m.i, +x.toFixed(2), +z.toFixed(2), Math.max(0, MPOSE.indexOf(p))]); const sx = S ? S.x : m.x, sz = S ? S.z : m.z; m.say = { x: sx, z: sz, tx: x, tz: z, v: gaitTo(Math.hypot(x - sx, z - sz)), p, by, at: t, sent: t };
    }
    if (l.length) { tellAt = t + 0.6; bus.post({ t: 'g', l }); }
  }
  const gaitTo = (d) => Math.min(8, Math.max(1.3, d / 6, d < 5 ? 0 : 1.6));
  function got(l) { for (const [i, x, z, p] of l) { const m = all[i]; if (!m || isPal(m) || m.mineTill > nowT) continue; m.led = { x, z, p: MPOSE[p], v: gaitTo(Math.hypot(x - m.x, z - m.z)), at: nowT }; m.goal = null; m.say = null; if (p === MPOSE.indexOf('happy') && Math.hypot(player.x - m.x, player.z - m.z) < 25) emote('heart', ...top(m)); } }
  /** 얼음이 녹으면 물 위에 남은 아이들을 집으로(따라오던 친구는 곁으로) */
  function ashore() { for (const m of all) if (m.deck == null && !isPal(m) && g.groundAt(m.x, m.z) < g.waterY - 0.3) { const at = m.home; m.x = at.x; m.z = at.z; m.vx = m.vz = 0; m.goal = null; } }
  const act = (m, p, sec) => { claim(m); m.rp = p; m.react = sec; m.vx = m.vz = 0; };
  //  함께 걷는 친구의 선물. 서 있을 때도, 앉아 쉴 때도 준다. 친구를 바꿔도 간격은 그대로다.
  let giftAt = 0;
  function present(m, t) {
    giftAt ||= t + R(...GIFT_GAP); if (t < giftAt) return false; giftAt = t + R(...GIFT_GAP);
    const type = Math.random() < 0.3 ? seedOf(m.color) : ['berry', 'flowerRed', 'flowerBlue', 'flowerYellow', 'flowerPurple', 'mushroom'][Math.floor(Math.random() * 6)]; if (!g.gift(type, nameOf(m))) return false;
    act(m, 'happy', 1.8); emote('heart', ...top(m), 2); sound.mong('happy'); return true;
  }
  //  꽃밭에 꽃이 피면 이웃 몽실이가 놀러 온다. 좋아하는 색이 많을수록 자주 온다.
  let guest = null, inviteAt = 0;
  function visits(t) {
    const G = g.garden, d = Math.hypot(player.x - G.x, player.z - G.z);
    if (guest) { const m = guest.m; if (isPal(m)) { guest = null; return; } if (t > guest.until) { if (!guest.bye) { guest.bye = true; m.home = guest.home; m.goal = null; } if (Math.hypot(player.x - m.x, player.z - m.z) > 32 || Math.hypot(m.home.x - m.x, m.home.z - m.z) < 12) { if (Math.hypot(m.home.x - m.x, m.home.z - m.z) > 12) { m.x = m.home.x; m.z = m.home.z; m.vx = m.vz = 0; } guest = null; inviteAt = t + R(120, 240); } } return; }
    if (d > 45 || !bus.first(G.x, G.z)) return; inviteAt ||= t + R(25, 60); if (t < inviteAt) return; inviteAt = t + 20;
    const blooms = g.blooms(); if (blooms.length < 3) return;
    const list = all.filter((m) => !isPal(m) && !asleep(m) && m.react <= 0 && Math.hypot(player.x - m.x, player.z - m.z) > 10).map((m) => ({ m, w: 1 + 2 * blooms.filter((b) => b.t === FAVORITE[m.color] || BLOOMS[b.t]?.color === m.color).length })); if (!list.length) return;
    let r = Math.random() * list.reduce((a, q) => a + q.w, 0); const m = (list.find((q) => (r -= q.w) <= 0) || list[0]).m;
    guest = { m, home: m.home, until: t + R(150, 260), bye: false }; if (Math.hypot(m.x - G.x, m.z - G.z) > 34) { const a = g.camYaw() + R(-0.7, 0.7), q = spot({ x: player.x + Math.sin(a) * 24, z: player.z + Math.cos(a) * 24 }); m.x = q.x; m.z = q.z; m.vx = m.vz = 0; } // 등 뒤 먼 곳에서 걸어온다
    m.home = { x: G.x, z: G.z }; m.goal = null; m.nextAt = 0; toast('꽃향기를 맡고 몽실이가 놀러 왔어요', 3600);
  }
  function follow(m, d, t, dt) {
    track(Math.max(dt, 0.001));
    const yaw = g.camYaw(), rx = Math.cos(yaw), rz = -Math.sin(yaw), bx = Math.sin(yaw), bz = Math.cos(yaw), sit = g.sitting();
    let goal = null; for (const s of m.side < 0 ? [-1, 1] : [1, -1]) { const o = sit ? [1.15 * s, 0] : [1.55 * s, g.speed() > 0.5 ? -0.5 : -0.1], x = player.x + rx * o[0] + bx * o[1], z = player.z + rz * o[0] + bz * o[1]; if (g.groundAt(x, z) > g.waterY - 0.1) { goal = { x, z }; m.side = s; break; } }
    { const q = g.gaze(); if (q) { const x = player.x - Math.sin(q.yaw - 0.56) * 1.8, z = player.z - Math.cos(q.yaw - 0.56) * 1.8; if (g.groundAt(x, z) > g.waterY - 0.1) goal = { x, z }; } } // 함께 누워 하늘을 본다
    goal ||= { x: player.x + bx * 1.1, z: player.z + bz * 1.1 };
    if (d > 24 || (m.stuck > 2.5 && d > 5)) { const x = player.x + bx * 9, z = player.z + bz * 9, ok = dry(x, z); m.x = ok ? x : goal.x; m.z = ok ? z : goal.z; m.vx = m.vz = m.stuck = 0; return 'walk'; }
    const gd = Math.hypot(goal.x - m.x, goal.z - m.z); if (Math.hypot(gait.vx, gait.vz) > 0.4 && !sit && !g.gaze()) { m.moving = true; pace(m, goal, dt); return 'walk'; }
    if (gd > (m.moving ? 0.2 : g.gaze() ? 0.3 : 0.9)) { m.moving = true; go(m, goal.x, goal.z, Math.min(9, 0.7 + gd * 1.6), dt); return 'walk'; }
    m.moving = false; m.vx = m.vz = 0; if (g.speed() < 0.3 && present(m, t)) return 'happy'; if (g.gaze()) { if (t > m.zAt) { m.zAt = t + R(12, 22); emote('note', ...top(m)); } return Math.sin(t * 0.21 + m.i) > 0.72 ? 'pet' : 'back'; } if (sit) { if (t > m.zAt) { m.zAt = t + R(7, 14); emote(Math.random() < 0.5 ? 'note' : 'heart', ...top(m)); } return Math.sin(t * 0.25 + m.i) > 0.3 ? 'pet' : 'normal'; }
    return 'normal';
  }
  // 캐릭터에 가리지 않게 화면에서 보이는 옆자리로 다가온다
  function beside(m) {
    const yaw = g.camYaw(), rx = Math.cos(yaw), rz = -Math.sin(yaw), at = (s) => ({ x: player.x + rx * 1.65 * s - Math.sin(yaw) * 0.3, z: player.z + rz * 1.65 * s - Math.cos(yaw) * 0.3 });
    const mate = pal && byId(pal), s = mate ? (mate.side < 0 ? 1 : -1) : (m.x - player.x) * rx + (m.z - player.z) * rz >= 0 ? 1 : -1, q = at(s), o = at(-s); if (dry(q.x, q.z)) return q; if (dry(o.x, o.z)) return o; return Math.hypot(m.x - player.x, m.z - player.z) > 2.5 ? q : { x: m.x, z: m.z }; // 양옆이 다 막혔으면 가까이 와서 그 자리에 선다
  }
  function live(m, d, t, dt) {
    { const b = isPal(m) ? g.boat() : null; m.deck = b ? b.y : null; if (b) { m.x = b.x; m.z = b.z; m.vx = m.vz = m.stuck = 0; m.moving = false; if (m.react > 0) { m.react -= dt; return m.rp; } if (g.speed() < 0.5 && present(m, t)) return 'happy'; if (t > m.zAt) { m.zAt = t + R(9, 16); emote(Math.random() < 0.5 ? 'note' : 'heart', ...top(m)); } return Math.sin(t * 0.25 + m.i) > 0.3 ? 'pet' : 'normal'; } } // 배에서는 앞자리에 앉는다
    { const q = g.hiding(m, d, t, dt, go) || g.hearing(m, t, dt, go); if (q) { claim(m); return q; } } if (!lead(m)) return trail(m, t, dt);
    if (m.react > 0) { m.react -= dt; return m.rp; }
    if (g.talking() === m && !asleep(m)) { m.vx = m.vz = 0; m.moving = false; return 'normal'; }
    if (isPal(m)) return follow(m, d, t, dt);
    if (asleep(m) && m.nest && Math.hypot(m.home.x - m.x, m.home.z - m.z) > 0.7 && m.stuck < 3 && Math.hypot(m.home.x - m.x, m.home.z - m.z) < 40) { go(m, m.home.x, m.home.z, 1.5, dt); return 'walk'; }
    if (asleep(m)) { m.vx = m.vz = 0; if (d < 30 && t > m.zAt) { m.zAt = t + 2.6; emote('zzz', ...top(m)); } return 'sleep'; }
    const speed = g.speed(), close = friend(m), p = pts(m); m.calm = d < 13 && speed < 0.5 ? m.calm + dt : Math.max(0, m.calm - dt * (speed > 5 ? 3 : 0.4));
    if (speed > 5.2 && d < 8 && !close) { if (m.scare <= 0) { emote('sweat', ...top(m)); sound.mong('shy'); } m.scare = 1.5; m.calm = 0; }
    if (m.scare > 0) { m.scare -= dt; const k = d || 1; go(m, m.x + (m.x - player.x) / k * 3, m.z + (m.z - player.z) / k * 3, 4.6, dt); return 'wow'; }
    if (d < 9 && t - m.saw > 50) { m.saw = t; act(m, close ? 'happy' : 'wow', 0.8); emote(close ? 'heart' : 'wow', ...top(m)); sound.mong('hi'); return m.rp; }
    m.saw = d < 14 ? Math.max(m.saw, t - 49) : m.saw;
    if (d < 13 && t > m.bored && (close || p >= 3 || m.calm > 2.5)) { m.near += dt; if (m.near > (close ? 60 : 28)) { m.near = 0; m.bored = t + R(14, 26); } const q = beside(m); if (Math.hypot(q.x - m.x, q.z - m.z) > (m.moving ? 0.2 : 1.1) && m.stuck < 1.5) { m.moving = true; go(m, q.x, q.z, close ? 3 : 1.7, dt); return 'walk'; } m.moving = false; m.stuck = 0; m.vx = m.vz = 0; return g.sitting() || close ? 'pet' : 'normal'; }
    if (d < 5.5 && m.calm < 2.5 && p < 3 && d > 2.2) { m.vx = m.vz = 0; return 'normal'; } // 가만히 서서 쳐다본다
    m.near = 0; if (t > m.nextAt) { m.nextAt = t + R(4, 9); const a = R(0, 6.283), r = R(1, 9), q = { x: m.home.x + Math.cos(a) * r, z: m.home.z + Math.sin(a) * r }; m.goal = dry(q.x, q.z) ? q : null; }
    if (m.goal) { if (go(m, m.goal.x, m.goal.z, 1.3, dt) || m.stuck > 1) { m.goal = null; m.stuck = 0; } return 'walk'; } m.vx = m.vz = 0; return 'normal';
  }
  let hot = null;
  /** 떠밀려 데굴데굴 구른다. 물에는 빠지지 않는다 */
  function roll(m, vx, vz) { act(m, 'wow', 1.1); m.kx = vx; m.kz = vz; }
  function rolling(m, dt) { const n = Math.max(1, Math.ceil(Math.hypot(m.kx, m.kz) * dt / 0.25)), h = dt / n; for (let i = 0; i < n; i += 1) { const c = g.collide(m.x + m.kx * h, m.z + m.kz * h, 0.35); if (g.groundAt(c.x, c.z) < g.waterY - 0.2) { m.kx = m.kz = 0; break; } m.x = c.x; m.z = c.z; } const k = Math.exp(-dt / 0.35); m.kx *= k; m.kz *= k; m.hop += dt * 9; if (Math.hypot(m.kx, m.kz) < 0.1) m.kx = m.kz = 0; }
  function update(t, dt, indoors) {
    nowT = t; if (!indoors) visits(t); hot = null; let best = 9; const yaw = g.camYaw(), lookX = -Math.sin(yaw), lookZ = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    for (const m of all) {
      const d = Math.hypot(player.x - m.x, player.z - m.z), gone = (d > 95 && !isPal(m)) || (indoors && isPal(m)); let s = 0.0001, sx = 1, sy = 1;
      if (!gone) {
        if (!m.warm) { if (source) { m.warm = true; warm(m.color); } }
        if (m.kx || m.kz) rolling(m, dt); let p = live(m, indoors ? 99 : d, t, dt); const v = Math.hypot(m.vx, m.vz), moving = v > 0.3; if (moving) { m.hop += dt * (4.6 + v * 1.25); const side = (m.vx * rx + m.vz * rz) / v, ahead = (m.vx * lookX + m.vz * lookZ) / v; if (Math.abs(side) > 0.25) m.flip = side > 0 ? 1 : 0; m.back = ahead > 0.72; } else { m.hop = 0; m.back = isPal(m) && g.fishing() && m.react <= 0; }
        if (p === 'normal' && (t + m.blink) % 3.6 < 0.14) p = 'blink'; if (m.back && (moving || p === 'normal' || p === 'blink' || p === 'pet')) p = 'back'; m.now = p;
        const tex = texOf(m, p) || m.tex; if (tex) { m.tex = tex; m.mesh.material.uniforms.uMap.value = tex; s = m.size; }
        const h = moving ? Math.abs(Math.sin(m.hop)) : p === 'happy' ? Math.abs(Math.sin(t * 7)) : 0, k = calm ? 0.35 : 1; const wade = m.deck == null && isPal(m) && g.groundAt(m.x, m.z) < floats(m); m.mesh.renderOrder = wade ? -9 : 2; /* 물보다 먼저 그려야 잠긴 데가 물빛에 비친다 */ m.y = (m.deck ?? foot(m)) + (wade ? (h * 0.05 + Math.sin(t * 1.35 + m.i) * 0.035) * k : h * 0.24 * k); sy = 1 + (h - 0.35) * (moving || p === 'happy' ? 0.10 : 0) * k + (moving ? 0 : Math.sin(t * (p === 'sleep' ? 1.2 : 2) + m.i) * 0.014) + (p === 'eat' ? Math.sin(t * 15) * 0.02 : 0); sx = 2 - sy; if (p === 'pet') sy *= 0.97;
        const reach = isPal(m) ? d + 1.2 : d; if (!indoors && d < 2.6 && reach < best && m.react <= 0.4 && g.seeking() !== m) { best = reach; hot = m; } // 새로 만난 몽실이를 먼저
      }
      m.mesh.visible = s > 0.01; if (m.mesh.visible) { dummy.position.set(m.x, m.y - 0.02, m.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s * W / H * sx, s * sy, 1); dummy.updateMatrix(); m.mesh.setMatrixAt(0, dummy.matrix); m.mesh.instanceMatrix.needsUpdate = true; m.mesh.material.uniforms.uFlip.value = m.flip; }
      g.layFlat(m.x, m.z, m.mesh.visible && m.deck == null && g.groundAt(m.x, m.z) > g.waterY - 0.3 ? m.size * 0.5 : 0.0001, m.mesh.visible ? foot(m) : -50); shade.setMatrixAt(m.i, g.dummy.matrix);
    }
    shade.instanceMatrix.needsUpdate = true; moveMarks(dt); if (!indoors) tell(t);
  }

  // ───────── 사귀기 ─────────
  function warmUp(m, n) {
    const old = pts(m), was = old >= FRIEND; store[m.id] ||= { p: 0, name: '' }; store[m.id].p = Math.min(MAX, Math.max(0, old) + n); save();
    if (old < 0) toast(`야생 몽실이를 만났어요 — ${m.place}에 살아요`, 3600); if (!was && friend(m)) { toast('몽실이와 친구가 됐어요', 3600); sound.chime(true); emote('heart', ...top(m), 5); g.onFriend(m.id); return true; } return false;
  }
  function pet(m = hot, t = g.now()) {
    if (!m) return false; const sleep = asleep(m); if (!sleep) act(m, 'pet', 1.6); emote('heart', ...top(m), sleep ? 1 : 3); sound.mong(sleep ? 'sleep' : 'happy'); m.near = 0;
    if (t - m.pettedAt > 25) { m.pettedAt = t; if (!warmUp(m, 1) && pts(m) > 1 && sleep) toast('새근새근 자고 있어요. 살살 쓰다듬었어요'); } return true;
  }
  //  요리를 함께 먹는다: 같이 걷는 몽실이와 불가에 온 몽실이
  function share(n) { const L = all.filter((m) => !asleep(m) && Math.hypot(player.x - m.x, player.z - m.z) < 7).sort((a, b) => isPal(b) - isPal(a)); for (const m of L) { act(m, 'eat', 5.5); emote('heart', ...top(m), 4); warmUp(m, n); } return L.length ? `${nameOf(L[0])}${L.length > 1 ? ` 외 ${L.length - 1}마리와` : (nameOf(L[0]).charCodeAt(nameOf(L[0]).length - 1) - 44032) % 28 > 0 ? '과' : '와'}` : null; }
  const snack = () => SNACKS.find((k) => g.count(k) > 0) || null;
  function feed(m = hot, t = g.now()) {
    if (!m) return false; if (asleep(m)) { toast('자고 있어요. 깨면 같이 먹어요'); return false; } if (t - m.fedAt < 15) { toast('아직 오물오물 먹고 있어요'); return false; }
    const k = snack(); if (!k) { toast('숲 열매나 버섯, 도토리가 있으면 나눠 줄 수 있어요'); return false; } g.take(k); m.fedAt = t; act(m, 'eat', 2.4); emote('heart', ...top(m), 3); sound.mong('eat'); if (!warmUp(m, k === 'berry' ? 2 : 1)) toast(`${nameOf(m)}${josa(nameOf(m).slice(-1))} 맛있게 먹어요`); return true;
  }
  //  꽃 주기: 좋아하는 색 → 자기 빛깔 몽실꽃 → 가장 많은 들꽃 → 다른 몽실꽃 순으로 고른다
  function posy(m) {
    if (!m) return null; const have = Object.keys(PETAL).filter((k) => g.count(k) > 0), own = have.find((k) => BLOOMS[k]?.color === m.color), few = (k) => -g.count(k);
    return have.find((k) => k === FAVORITE[m.color]) || own || have.filter((k) => !BLOOMS[k]).sort((a, b) => few(a) - few(b))[0] || have[0] || null;
  }
  function giveFlower(m = hot, t = g.now(), type = posy(m)) {
    if (!m) return false; if (asleep(m)) { toast('자고 있어요. 깨면 꽃을 건네요'); return false; } if (t - (m.posyAt ?? -99) < 15) { toast('방금 받은 꽃을 보고 있어요'); return false; } if (!type) { toast('꽃을 주워 오거나 꽃밭에서 거두면 건넬 수 있어요'); return false; }
    const love = type === FAVORITE[m.color] || BLOOMS[type]?.color === m.color; g.take(type); m.posyAt = t; const made = warmUp(m, BLOOMS[type] ? 3 : love ? 2 : 1); store[m.id].wear = type; save();
    act(m, 'happy', 2.2); emote('heart', ...top(m), love || BLOOMS[type] ? 5 : 2); sound.mong('happy'); if (!made) toast(`${nameOf(m)}${josa(nameOf(m).slice(-1))} ${love ? '좋아하는 꽃을 받고 활짝 웃어요' : '꽃을 귀 옆에 꽂았어요'}`, 3000); return true;
  }
  const josa = (c) => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 && k % 28 ? '이' : '가'; };
  function walkWith(m = hot) {
    if (!m) return false; if (isPal(m)) { pal = null; save(); m.home = spot(m); m.goal = null; m.bored = 0; act(m, 'happy', 1.2); toast(`${nameOf(m)}, 여기서 쉬고 있을게요`); return true; }
    if (!friend(m)) { toast('조금 더 친해지면 함께 걸을 수 있어요'); return false; } const old = pal && byId(pal); if (old) old.home = spot(old); pal = m.id; m.stuck = 0; save(); act(m, 'happy', 1.4); emote('note', ...top(m), 2); sound.mong('happy'); toast(`${nameOf(m)}${josa(nameOf(m).slice(-1))} 함께 걸어요`); return true;
  }
  /** 집을 지어 주면 그 앞뜰로 이사 온다. pos가 없으면 살던 곳으로 돌아간다 */
  function settle(id, pos) {
    const m = byId(id); if (!m || isPal(m) || guest?.m === m) return; if (!pos) { m.nest = null; m.home = spot(g.homes[m.id]); m.goal = null; return; }
    if (m.nest && Math.hypot(m.nest.x - pos.x, m.nest.z - pos.z) < 0.1 && Math.hypot(m.home.x - pos.x, m.home.z - pos.z) < 3) return; m.nest = { ...pos }; m.home = spot(pos); m.goal = null;
    if (Math.hypot(m.x - m.home.x, m.z - m.home.z) > 26) { const near = Math.hypot(player.x - m.home.x, player.z - m.home.z) < 30, a = g.camYaw() + R(-0.6, 0.6), q = near ? spot({ x: player.x + Math.sin(a) * 18, z: player.z + Math.cos(a) * 18 }) : m.home; m.x = q.x; m.z = q.z; m.vx = m.vz = 0; m.goal = { ...m.home }; m.nextAt = 0; }
  }
  /** 산타 모자 벗기기·씌우기 */
  const hatOpt = (m) => (season.xmas && store[m.id]?.p >= FRIEND ? ['🎅', store[m.id].bare ? '산타 모자 씌우기' : '산타 모자 벗기기', () => { const q = store[m.id]; if (q.bare) delete q.bare; else q.bare = true; save(); sound.ui?.('menu'); }] : null);
  return { hatOpt, got, skin, ratio: W / H, sizeOf: (c) => byId(c)?.size || 1, mine: () => (pal ? { c: pal, n: store[pal]?.name || '', w: store[pal]?.wear || '', ...(store[pal]?.bare ? { b: 1 } : {}) } : null), share, act, warmUp, spot, top, beside,
    roll, settle, all, ready, update, ashore, pet, feed, walkWith, posy, giveFlower, get guest() { return guest; }, test: { gift: () => { giftAt = 0.001; }, get giftAt() { return giftAt; }, invite: () => { inviteAt = 0.001; } }, emote, nameOf, friend, pts, pose, isPal, asleep, snack, texOf, byId, FRIEND,
    get hot() { return hot; }, get pal() { return pal ? byId(pal) : null; }, head: (m) => [m.x, m.y + m.size * 1.12, m.z],
    rename(id, name) { const n = name.trim().slice(0, 8); if (store[id]) { store[id].name = n; save(); } }, defaultName: (id) => byId(id).name,
    cheer() { const m = pal && byId(pal); if (m && m.react <= 0) { act(m, 'happy', 1.8); emote('heart', ...top(m), 2); sound.mong('happy'); } },
    hearts: (m) => { const n = Math.max(0, Math.ceil(pts(m) / 2)); return '♥'.repeat(n) + '♡'.repeat(5 - n); },
  };
}
