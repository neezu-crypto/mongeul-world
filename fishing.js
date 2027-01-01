// 낚시: 낚시터(나무 데크), 물고기·유리병 편지, 기다리고 들어 올리는 흐름
//  서두르게 하지 않는다. 놓쳐도 잃는 것이 없고, 같은 자리에서 다시 기다리면 된다.
import { SNOW, onLake } from './shared.js?v=229';
import * as THREE from './vendor/three.module.min.js';

// when: 나오는 때(dawn·day·dusk·night), w: 나올 비중, cm: 크기 범위, hint: 도감에서 아직 못 만났을 때 보이는 말
export const FISH = {
  minnow:  { name: '송사리',        icon: '🐟', when: ['dawn', 'day', 'dusk'],          w: 10, cm: [3, 6],   hint: '해가 있을 때 물가를 자주 지나가요', col: ['#a9c4a0', '#f3f6e4', '#8aab86'], tall: 0.30 },
  carp:    { name: '동글 붕어',     icon: '🐟', when: ['dawn', 'day', 'dusk', 'night'], w: 9,  cm: [14, 28], hint: '언제든 만날 수 있어요', col: ['#c9a873', '#f7e8c4', '#a98553'], tall: 0.52, pat: 'scale' },
  smelt:   { name: '은빛 빙어',     icon: '🐟', when: ['dawn'],                          w: 10, cm: [8, 14],  hint: '이른 새벽을 좋아해요', col: ['#b9d3e6', '#ffffff', '#93b4cf'], tall: 0.26, pat: 'line' },
  trout:   { name: '무지개 송어',   icon: '🐠', when: ['day'],                           w: 6,  cm: [22, 45], hint: '햇살이 환한 낮에 나와요', col: ['#8fc3b0', '#fdf0e2', '#6fa594'], tall: 0.38, pat: 'rainbow' },
  puffer:  { name: '졸린 복어',     icon: '🐡', when: ['day', 'dusk'],                   w: 5,  cm: [10, 20], hint: '나른한 오후에 둥둥 떠다녀요', col: ['#f0cf7e', '#fffaf0', '#d9ad55'], tall: 0.78, pat: 'spot', sleepy: true },
  koi:     { name: '노을빛 잉어',   icon: '🐠', when: ['dusk'],                          w: 8,  cm: [30, 60], hint: '하늘이 물들 때 찾아와요', col: ['#f59a72', '#fff3e6', '#e5764f'], tall: 0.44, pat: 'koi' },
  moon:    { name: '달빛 물고기',   icon: '🐟', when: ['night'],                         w: 8,  cm: [18, 36], hint: '달이 뜬 밤에 은은하게 빛나요', col: ['#a8b4f0', '#f4f3ff', '#8090dc'], tall: 0.48, pat: 'moon', glow: 0.75 },
  star:    { name: '별무늬 물고기', icon: '🐠', when: ['night'],                         w: 3,  cm: [24, 50], hint: '깊은 밤에 아주 가끔 보여요', col: ['#5a64a8', '#c9cdf7', '#fbe08e'], tall: 0.56, pat: 'star', glow: 0.6 },
  drop:    { name: '빗방울 물고기', icon: '🐟', when: ['rain'],                          w: 16, cm: [9, 17],  hint: '비가 오면 신나서 물 위로 올라와요', col: ['#7fb9e6', '#f2fbff', '#5f9bd0'], tall: 0.50, pat: 'spot', dot: 'rgba(255,255,255,.8)' },
  cloud:   { name: '구름 메기',     icon: '🐟', when: ['rain'],                          w: 9,  cm: [28, 55], hint: '빗소리를 들으며 느릿느릿 헤엄쳐요', col: ['#aeb6c9', '#fbfbff', '#8f98b0'], tall: 0.60, pat: 'line', sleepy: true },
  frost:   { name: '눈꽃 빙어',     icon: '🐟', when: ['ice'],                           w: 12, cm: [7, 13],  hint: '눈섬 겨울 호수의 얼음 구멍에서', col: ['#cfe6f7', '#ffffff', '#9cc6e2'], tall: 0.28, pat: 'line', glow: 0.2 },
  icestar: { name: '얼음별 물고기', icon: '🐠', when: ['ice'],                           w: 4,  cm: [20, 42], hint: '얼음 구멍 아래에서 아주 가끔 반짝여요', col: ['#7fc4ea', '#eefaff', '#ffffff'], tall: 0.54, pat: 'star', glow: 0.5 },
};
export const LETTERS = [
  '오늘 물이 참 잔잔하네요.\n당신의 하루도 그랬으면 좋겠어요.',
  '빨리 걷지 않아도 괜찮아요.\n꽃은 천천히 걷는 사람을 좋아해요.',
  '이 편지를 읽는 동안만큼은\n아무 걱정도 하지 않기로 해요.',
  '아무것도 못 잡은 날에도\n노을은 똑같이 예뻤어요.',
  '잘 쉬는 것도\n오늘 해낸 일 중 하나예요.',
  '바람이 불면 잠깐 눈을 감아 보세요.\n숲이 인사하는 소리예요.',
  '여기까지 와 줘서 고마워요.\n조금 더 앉았다 가요.',
  '마음이 무거운 날엔\n물에 비친 달을 봐요. 물 위에서도 둥글답니다.',
  '좋아하는 것을 하나만 떠올려 봐요.\n그걸로 오늘은 충분해요.',
  '나도 언젠가 이 자리에 앉아\n같은 물결을 보고 있었어요.',
  '비 오는 날엔 조금 느려도 돼요.\n꽃들도 가만히 비를 맞고 있거든요.',
  '우산이 없으면 나무 아래로 와요.\n빗소리가 자장가처럼 들릴 거예요.',
];

/** 물고기 그림(왼쪽을 보는 옆모습) */
export function drawFish(ctx, w, h, d) {
  const [body, belly, fin] = d.col, cx = w * 0.46, cy = h * 0.5, L = w * 0.33 * (d.tall > 0.7 ? 0.8 : 1), T = w * d.tall * 0.42;
  ctx.lineJoin = 'round'; ctx.lineWidth = w * 0.013; ctx.strokeStyle = 'rgba(90,65,60,.45)';
  const shape = () => { ctx.beginPath(); ctx.moveTo(cx - L, cy); ctx.bezierCurveTo(cx - L * 0.8, cy - T * 1.15, cx + L * 0.35, cy - T * 1.15, cx + L, cy); ctx.bezierCurveTo(cx + L * 0.35, cy + T * 1.15, cx - L * 0.8, cy + T * 1.15, cx - L, cy); ctx.closePath(); };
  ctx.fillStyle = fin; // 꼬리·지느러미
  ctx.beginPath(); ctx.moveTo(cx + L * 0.86, cy); ctx.quadraticCurveTo(cx + L * 1.2, cy - T * 0.95, cx + L * 1.55, cy - T * 0.85); ctx.quadraticCurveTo(cx + L * 1.32, cy, cx + L * 1.55, cy + T * 0.85); ctx.quadraticCurveTo(cx + L * 1.2, cy + T * 0.95, cx + L * 0.86, cy); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - L * 0.3, cy - T * 0.7); ctx.quadraticCurveTo(cx + L * 0.1, cy - T * 1.6, cx + L * 0.5, cy - T * 0.55); ctx.fill(); ctx.stroke();
  shape(); ctx.fillStyle = body; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(cx - L * 0.1, cy + T * 0.85, L * 1.05, T * 0.72, 0, 0, 7); ctx.fill();
  if (d.pat === 'scale') { ctx.strokeStyle = 'rgba(120,85,50,.28)'; for (let i = 0; i < 5; i += 1) for (let j = -1; j < 2; j += 1) { ctx.beginPath(); ctx.arc(cx - L * 0.15 + i * L * 0.2, cy + j * T * 0.36 - T * 0.1, L * 0.11, -1.2, 1.2); ctx.stroke(); } }
  if (d.pat === 'line') { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(cx - L * 0.5, cy - T * 0.12, L * 1.3, T * 0.2); }
  if (d.pat === 'rainbow') ['#f3a4a0', '#f8d58a', '#9cc9ee'].forEach((c, i) => { ctx.globalAlpha = 0.75; ctx.fillStyle = c; ctx.fillRect(cx - L * 0.5, cy - T * 0.3 + i * T * 0.17, L * 1.4, T * 0.17); ctx.globalAlpha = 1; });
  if (d.pat === 'spot') { ctx.fillStyle = d.dot || 'rgba(190,130,60,.45)'; for (const [x, y, r] of [[-0.2, -0.5, 0.12], [0.15, -0.65, 0.09], [0.35, -0.3, 0.12], [0.02, -0.25, 0.07]]) { ctx.beginPath(); ctx.arc(cx + L * x, cy + T * y, L * r, 0, 7); ctx.fill(); } }
  if (d.pat === 'koi') { ctx.fillStyle = '#fffaf2'; for (const [x, y, a, b] of [[-0.25, -0.45, 0.24, 0.42], [0.42, -0.2, 0.2, 0.5]]) { ctx.beginPath(); ctx.ellipse(cx + L * x, cy + T * y, L * a, T * b, 0.4, 0, 7); ctx.fill(); } }
  if (d.pat === 'moon') { ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(cx + L * 0.2, cy - T * 0.15, L * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = body; ctx.beginPath(); ctx.arc(cx + L * 0.3, cy - T * 0.22, L * 0.18, 0, 7); ctx.fill(); }
  if (d.pat === 'star') { ctx.fillStyle = '#fbe08e'; for (const [x, y, r] of [[-0.1, -0.4, 0.13], [0.3, -0.35, 0.1], [0.15, 0.05, 0.11], [0.55, -0.05, 0.08]]) { ctx.beginPath(); for (let i = 0; i < 10; i += 1) { const a = i / 10 * 6.283 - 1.571, q = L * r * (i % 2 ? 0.45 : 1); ctx.lineTo(cx + L * x + Math.cos(a) * q, cy + T * y + Math.sin(a) * q); } ctx.fill(); } }
  ctx.restore(); shape(); ctx.stroke();
  ctx.fillStyle = fin; ctx.beginPath(); ctx.ellipse(cx - L * 0.12, cy + T * 0.3, L * 0.17, T * 0.2, 0.6, 0, 7); ctx.fill(); ctx.stroke();
  const ex = cx - L * 0.6, ey = cy - T * 0.16, er = w * 0.02;
  if (d.sleepy) { ctx.beginPath(); ctx.arc(ex, ey, er * 1.1, 0.2, Math.PI - 0.2); ctx.strokeStyle = '#5b4038'; ctx.stroke(); }
  else { ctx.fillStyle = '#4c3a38'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - er * 0.3, ey - er * 0.35, er * 0.38, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(245,140,130,.5)'; ctx.beginPath(); ctx.ellipse(ex + er * 1.4, ey + T * 0.27, er * 1.2, er * 0.8, 0, 0, 7); ctx.fill();
}
export function drawBottle(ctx, w, h) {
  ctx.lineWidth = w * 0.014; ctx.strokeStyle = 'rgba(80,120,115,.6)'; ctx.fillStyle = 'rgba(190,232,222,.95)';
  ctx.beginPath(); ctx.roundRect(w * 0.18, h * 0.28, w * 0.46, h * 0.44, h * 0.16); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(w * 0.62, h * 0.4, w * 0.13, h * 0.2, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c99b6d'; ctx.beginPath(); ctx.roundRect(w * 0.74, h * 0.42, w * 0.07, h * 0.16, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.roundRect(w * 0.26, h * 0.4, w * 0.28, h * 0.2, 6); ctx.fill(); ctx.strokeStyle = '#ef9a94'; ctx.lineWidth = w * 0.02; ctx.beginPath(); ctx.moveTo(w * 0.4, h * 0.4); ctx.lineTo(w * 0.4, h * 0.6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.34, w * 0.12, h * 0.025, 0, 0, 7); ctx.fill();
}

const LEN = 9, WIDE = 1.25, BACK = 2.2;
/** 걸어서 갈 수 있는 물가 중 앞이 깊고 탁 트인 자리를 찾는다. targets 가까운 곳부터 한 곳씩. */
export function findPiers({ targets, heightAt, collide, waterY, half }) {
  const S = 5, N = Math.floor(half / S) * 2 + 1, at = (i) => (i - (N - 1) / 2) * S, idx = (v) => Math.round(v / S) + (N - 1) / 2;
  const seen = new Uint8Array(N * N), stack = [[idx(0), idx(8)]];
  while (stack.length) {
    const [i, j] = stack.pop();
    if (i < 0 || j < 0 || i >= N || j >= N || seen[j * N + i] || heightAt(at(i), at(j)) < waterY - 0.4) continue;
    seen[j * N + i] = 1; stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const out = [];
  for (const [tx, tz] of targets) {
    const cand = [];
    for (let x = tx - 100; x <= tx + 100; x += 3) for (let z = tz - 100; z <= tz + 100; z += 3) {
      if (Math.max(Math.abs(x), Math.abs(z)) > half - 30) continue;
      const h = heightAt(x, z); if (h > waterY + 0.35 && h < waterY + 0.9) cand.push([Math.hypot(x - tx, z - tz), x, z]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    search: for (const [, x, z] of cand) {
      if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 60)) continue;
      const i = idx(x), j = idx(z); if (!seen[j * N + i]) continue;
      for (let k = 0; k < 16; k += 1) {
        const a = k / 16 * 6.283, dx = Math.cos(a), dz = Math.sin(a), h = (d, s = 0) => heightAt(x + dx * d - dz * s, z + dz * d + dx * s);
        if (h(4) > waterY - 0.1 || h(LEN) > waterY - 0.9 || h(LEN + 7) > waterY - 1.1 || h(LEN + 7, 5) > waterY - 0.8 || h(LEN + 7, -5) > waterY - 0.8 || h(28) > waterY - 0.6 || h(-3) < waterY + 0.35 || h(-7) < waterY + 0.35) continue;
        if ([-6, -3, 0, 2].some((d) => { const px = x + dx * d, pz = z + dz * d, c = collide(px, pz, 1.4); return c.x !== px || c.z !== pz; })) continue;
        out.push({ x, z, dx, dz, y: waterY + 0.62 }); break search;
      }
    }
  }
  return out;
}
/** 데크 위라면 그 높이, 아니면 -Infinity */
export function pierHeight(piers, x, z) {
  for (const p of piers) {
    const u = (x - p.x) * p.dx + (z - p.z) * p.dz; if (u < -BACK || u > LEN) continue;
    if (Math.abs(-(x - p.x) * p.dz + (z - p.z) * p.dx) <= WIDE) return p.y;
  }
  return -Infinity;
}
export function buildPiers(piers, scene) {
  const plank = new THREE.InstancedMesh(new THREE.BoxGeometry(WIDE * 2 + 0.1, 0.1, 0.4), new THREE.MeshLambertMaterial({ color: 0xffffff }), piers.length * 25);
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 10, 8), new THREE.MeshLambertMaterial({ color: 0xb08968 }), piers.length * 6);
  const o = new THREE.Object3D(), c = new THREE.Color(); let n = 0, m = 0;
  for (const p of piers) {
    const ang = Math.atan2(p.dx, p.dz);
    for (let k = 0; k < 25; k += 1) {
      const u = -BACK + 0.22 + k * 0.45, r = Math.sin(k * 12.9898 + p.x) * 0.5;
      o.position.set(p.x + p.dx * u, p.y - 0.06 + r * 0.02, p.z + p.dz * u); o.rotation.set(0, ang + r * 0.02, 0); o.updateMatrix(); plank.setMatrixAt(n, o.matrix);
      plank.setColorAt(n, c.set(0xdcb891).offsetHSL(0, 0, r * 0.07)); n += 1;
    }
    for (const u of [1.6, 5.2, LEN - 0.3]) for (const s of [-1, 1]) {
      o.position.set(p.x + p.dx * u - p.dz * s * (WIDE + 0.02), p.y - 4.62 /* 깊어진 바닥까지 */, p.z + p.dz * u + p.dx * s * (WIDE + 0.02)); o.rotation.set(0, 0, 0); o.updateMatrix(); post.setMatrixAt(m, o.matrix); m += 1;
    }
  }
  plank.frustumCulled = post.frustumCulled = false; scene.add(plank, post);
}

/** 낚시 동작. g: 게임에서 빌려 쓰는 것들 */
export function createFishing(g) {
  const { scene, waterY, player, makeTexture, billboardMaterial, quad, calm } = g;
  const dummy = new THREE.Object3D();
  const board = (tex, opt) => { const m = new THREE.InstancedMesh(quad, billboardMaterial(tex, { sway: 0, ...opt }), 1); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const place = (m, x, y, z, w, h) => { dummy.position.set(x, y, z); dummy.scale.set(w, h, 1); dummy.updateMatrix(); m.setMatrixAt(0, dummy.matrix); m.instanceMatrix.needsUpdate = true; };
  const tex = {}, icon = {};
  for (const [k, d] of [...Object.entries(FISH), ['letter', null]]) {
    tex[k] = makeTexture(256, 160, (ctx, w, h) => (d ? drawFish(ctx, w, h, d) : drawBottle(ctx, w, h)));
    icon[k] = tex[k].image.toDataURL();
  }
  const bobTex = makeTexture(64, 64, (ctx) => {
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(110,60,50,.5)';
    ctx.beginPath(); ctx.moveTo(32, 14); ctx.lineTo(32, 3); ctx.stroke();
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(32, 36, 22, 0, 7); ctx.fill(); ctx.fillStyle = '#ef6f62'; ctx.beginPath(); ctx.arc(32, 36, 22, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(32, 36, 22, 0, 7); ctx.stroke();
  });
  const bob = board(bobTex, { glow: 0.45 }), catchMesh = board(tex.minnow, {});
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xc08a5a })); rod.visible = false; scene.add(rod);
  const LN = 14, lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LN * 3), 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xfffaf0, transparent: true, opacity: 0.75 })); line.frustumCulled = false; line.visible = false; line.renderOrder = 3; scene.add(line);
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ringTex = makeTexture(128, 128, (ctx) => { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(64, 64, 56, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(64, 64, 38, 0, 7); ctx.stroke(); });
  const rings = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); return { m, t: 9, dur: 1, size: 1, a: 1 }; });
  let ringAt = 0; const levelAt = (x, z) => (onLake(x, z) ? SNOW.lake.y + 0.05 : waterY); // 얼음 구멍의 물은 호수 높이
  const ripple = (x, z, size = 1.1, dur = 2, a = 0.6) => { const r = rings[ringAt]; ringAt = (ringAt + 1) % rings.length; r.m.position.set(x, levelAt(x, z) + 0.03, z); Object.assign(r, { t: 0, dur, size, a }); r.m.visible = true; };
  const shadow = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: makeTexture(128, 64, (ctx) => { ctx.filter = 'blur(3px)'; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(52, 32, 38, 13, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(84, 32); ctx.lineTo(114, 16); ctx.lineTo(108, 32); ctx.lineTo(114, 48); ctx.fill(); }), color: 0x17384a, transparent: true, opacity: 0, depthWrite: false }));
  shadow.visible = false; shadow.renderOrder = 2; scene.add(shadow);

  let F = null; // { phase, t, x, z, wait, nibble, type, cm, from }
  let spot = null, spotAt = 0, nextJump = 3;
  const R = (a, b) => a + Math.random() * (b - a);
  const tip = new THREE.Vector3(), hand = new THREE.Vector3(), v = new THREE.Vector3(), end = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  /** 지금 자리에서 찌를 던질 만한 물. 바라보는 쪽부터 살핀다 */
  function findWater() {
    if (!player.onGround || g.groundAt(player.x, player.z) < waterY + 0.05) return null;
    if (onLake(player.x, player.z, 1)) { let best = null, bd = 3.6; for (const [a, b] of SNOW.holes) { const x = SNOW.lake.x + a, z = SNOW.lake.z + b, d = Math.hypot(x - player.x, z - player.z); if (d < bd && d > 0.8) { bd = d; best = { x, z, yaw: Math.atan2(player.x - x, player.z - z), pier: false, hole: true }; } } return best; }
    for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) for (const d of [6.5, 5, 3.8]) {
      const a = player.yaw + off, x = player.x - Math.sin(a) * d, z = player.z - Math.cos(a) * d;
      if (g.groundAt(x, z) < waterY - 0.55 && g.heightAt(x + 0.8, z) < waterY - 0.35 && g.heightAt(x - 0.8, z) < waterY - 0.35) {
        const pier = g.pierAt(player.x, player.z); return { x, z, yaw: a, pier };
      }
    }
    return null;
  }
  function newWait(first) { F.phase = 'wait'; F.t = 0; F.wait = R(6, 13) * (F.pier ? 0.75 : 1) + (first ? 1 : 0); F.nibble = F.wait > 5 ? R(2, F.wait - 2.4) : 99; F.side = R(0, 6.28); }
  function cast() { F.phase = 'cast'; F.t = 0; F.landed = false; g.sound.fish('cast'); }
  function start() {
    const s = findWater(); if (!s) return false;
    g.setSitting(true); F = { x: s.x, z: s.z, pier: s.pier, hole: s.hole, phase: 'cast', t: 0 };
    player.yaw = s.yaw + 0.4; player.pitch = -0.2; g.zoom(4.6); // 찌가 캐릭터에 가리지 않고 오른쪽에 보이게
    cast(); return true;
  }
  function pick() {
    const key = g.dayKey(), st = g.record();
    if (st.count > 0 && st.letters.length < LETTERS.length && Math.random() < 0.13) return 'letter';
    const list = Object.entries(FISH).filter(([, d]) => (F.hole ? d.when.includes('ice') : false) || d.when.includes(key) || (!F.hole && g.raining?.() && d.when.includes('rain'))).map(([k, d]) => [k, d.w * (F.hole && !d.when.includes('ice') ? 0.3 : 1) * (F.pier && d.w < 9 ? 1.7 : 1)]);
    let r = Math.random() * list.reduce((a, [, w]) => a + w, 0);
    for (const [k, w] of list) { r -= w; if (r <= 0) return k; }
    return list[0][0];
  }
  function lift() {
    F.phase = 'lift'; F.t = 0; F.type = F.force || pick(); F.force = null;
    if (F.type !== 'letter') { const [a, b] = FISH[F.type].cm; F.cm = Math.round((a + (b - a) * (Math.random() + Math.random()) / 2) * 10) / 10; }
    catchMesh.material.uniforms.uMap.value = tex[F.type]; catchMesh.material.uniforms.uGlow.value = FISH[F.type]?.glow || 0;
    ripple(F.x, F.z, 1.6, 1.6, 0.9); ripple(F.x, F.z, 0.9, 1.2, 0.9); g.sound.fish('splash');
  }
  function show() { F.phase = 'show'; F.t = 0; F.info = g.onCatch(F.type, F.cm); g.sound.fish(F.info.first ? 'first' : 'get'); g.card(F.type, F.cm, F.info, icon[F.type]); }
  /** 잡은 것을 정한다: keep이면 가방, 아니면 놓아준다 */
  function settle(keep, again = true) {
    if (!F || F.phase !== 'show') return;
    let kept = false;
    if (F.type !== 'letter') { kept = keep && g.keep(F.type); if (kept) g.sound.ui('bag'); if (keep && !kept) g.toast('가방이 가득해서 물로 돌려보냈어요', 3000); else if (!keep) g.toast('잘 가, 또 만나자', 2400); }
    g.card(null);
    if (!kept && F.type !== 'letter') { F.phase = 'free'; F.t = 0; F.again = again; } else if (again) cast(); else stop();
  }
  function stop() {
    if (!F) return; const phase = F.phase;
    if (phase === 'show') { const type = F.type; if (type !== 'letter' && g.keep(type)) g.sound.ui('bag'), g.toast(`${FISH[type].name}, 가방에 넣어 뒀어요`); g.card(null); }
    F = null; for (const m of [bob, catchMesh, rod, line, shadow]) m.visible = false;
  }
  function press() { // E
    if (!F) return start();
    if (F.phase === 'bite') lift(); else if (F.phase === 'show') settle(true);
    return true;
  }
  /** 지금 던질 수 있는 물(0.25초마다 다시 살핀다) */
  const near = (t) => { if (t > spotAt) { spotAt = t + 0.25; spot = findWater(); } return spot; };
  function prompt(t) {
    if (!F) return null;
    if (F.phase === 'bite') return 'E · 지금이에요, 들어 올려요';
    if (F.phase === 'wait' && F.t < 5 && !F.told) return '찌가 퐁당 잠기면 E';
    if (F.phase === 'wait') F.told = true;
    return null;
  }
  function update(t, dt) {
    for (const r of rings) if (r.m.visible) { r.t += dt; const k = r.t / r.dur; if (k >= 1) { r.m.visible = false; continue; } const s = r.size * (0.25 + 0.75 * k); r.m.scale.set(s, 1, s); r.m.material.opacity = r.a * (1 - k); }
    // 낚시터 앞에서는 가끔 물고기가 물결을 낸다
    if (t > nextJump) { nextJump = t + R(1.6, 4); for (const p of g.piers) if (Math.hypot(p.x - player.x, p.z - player.z) < 55) { const u = LEN + R(2, 9), s = R(-5, 5); ripple(p.x + p.dx * u - p.dz * s, p.z + p.dz * u + p.dx * s, R(0.6, 1.3), 2.6, 0.45); } }
    if (!F) return; const wy = levelAt(F.x, F.z);
    F.t += dt;
    const dl = Math.hypot(F.x - player.x, F.z - player.z) || 1, sx = (F.x - player.x) / dl, cz = (F.z - player.z) / dl, yaw = g.camYaw(), rx = Math.cos(yaw), rz = -Math.sin(yaw), base = player.y;
    // 낚싯대
    const swing = F.phase === 'cast' ? Math.sin(Math.min(1, F.t / 0.5) * Math.PI) * -0.9 : F.phase === 'lift' ? -0.7 * Math.min(1, F.t / 0.3) : F.phase === 'show' || F.phase === 'free' ? -0.6 : F.phase === 'bite' ? 0.18 + Math.sin(t * 16) * 0.03 : Math.sin(t * 1.1) * 0.02;
    hand.set(player.x + rx * 0.42 + sx * 0.25, base + 0.62, player.z + rz * 0.42 + cz * 0.25);
    const reach = 1.75 * Math.cos(0.75 - swing), rise = 1.75 * Math.sin(0.75 - swing);
    tip.set(hand.x + sx * reach + rx * 0.12, hand.y + rise, hand.z + cz * reach + rz * 0.12);
    v.subVectors(tip, hand); rod.position.copy(hand); rod.scale.set(1, v.length(), 1); rod.quaternion.setFromUnitVectors(UP, v.normalize()); rod.visible = true;
    // 찌
    let by = wy - 0.1 + Math.sin(t * 1.6) * 0.025, bx = F.x, bz = F.z, showBob = true;
    if (F.phase === 'cast') {
      const k = Math.min(1, Math.max(0, (F.t - 0.4) / 0.8)); bx = tip.x + (F.x - tip.x) * k; bz = tip.z + (F.z - tip.z) * k; by = tip.y + (wy - 0.1 - tip.y) * k + Math.sin(k * Math.PI) * 1.3;
      if (k >= 1) { ripple(F.x, F.z, 1.1, 1.8, 0.8); g.sound.fish('plop'); newWait(!F.told); }
    } else if (F.phase === 'wait') {
      const left = F.wait - F.t, near = Math.max(0, 1 - left / 4.5);
      if (F.t > F.nibble && F.t < F.nibble + 0.5) { by -= Math.sin((F.t - F.nibble) / 0.5 * Math.PI) * 0.1; if (!F.nib) { F.nib = true; ripple(F.x, F.z, 0.6, 1.4, 0.5); } } else F.nib = false;
      // 물고기 그림자가 천천히 다가온다
      shadow.visible = near > 0; const d = 0.35 + (1 - near) * 3.4, a = F.side + (calm ? 0 : near * 1.6), sx2 = F.x + Math.cos(a) * d, sz2 = F.z + Math.sin(a) * d;
      shadow.position.set(sx2, wy + 0.02, sz2); shadow.rotation.y = Math.atan2(sz2 - F.z, -(sx2 - F.x)) + Math.PI + Math.sin(t * 4) * 0.12; shadow.scale.set(0.62, 1, 0.42); shadow.material.opacity = 0.42 * near;
      if (left <= 0) { F.phase = 'bite'; F.t = 0; ripple(F.x, F.z, 1.2, 1.3, 0.95); g.sound.fish('bite'); }
    } else if (F.phase === 'bite') {
      by -= 0.17 + Math.sin(t * 9) * 0.05; if (Math.floor(F.t / 0.7) !== Math.floor((F.t - dt) / 0.7)) ripple(F.x, F.z, 1, 1.2, 0.7);
      if (F.t > 4.5) { g.toast('잠깐 놀러 왔다 갔나 봐요. 또 올 거예요', 3200); shadow.visible = false; newWait(false); }
    } else showBob = false;
    if (F.phase !== 'wait' && F.phase !== 'bite') shadow.visible = false;
    // 들어 올리기·보여 주기·놓아주기
    const size = F.cm ? 0.75 + Math.min(1, F.cm / 60) * 0.75 : 0.95, hx = player.x + sx * 0.5, hz = player.z + cz * 0.5, hy = base + 1.62 + Math.sin(t * 2) * 0.04;
    catchMesh.visible = F.phase === 'lift' || F.phase === 'show' || F.phase === 'free';
    if (F.phase === 'lift' || F.phase === 'free') {
      let k = Math.min(1, F.t / 0.95); const done = k >= 1; if (F.phase === 'free') k = 1 - k; const q = k * k * (3 - 2 * k);
      place(catchMesh, F.x + (hx - F.x) * q, wy - 0.3 + (hy - wy + 0.3) * q + Math.sin(k * Math.PI) * 1.2, F.z + (hz - F.z) * q, size * (1 + Math.sin(t * 18) * 0.05), size * 0.625);
      if (done && F.phase === 'lift') show();
      else if (done) { ripple(F.x, F.z, 1.5, 1.8, 0.8); g.sound.fish('plop'); catchMesh.visible = false; if (F.again) cast(); else { stop(); return; } }
    } else if (F.phase === 'show') place(catchMesh, hx, hy, hz, size, size * 0.625);
    bob.visible = showBob; if (showBob) place(bob, bx, by, bz, 0.42, 0.42);
    // 낚싯줄
    if (F.phase === 'lift') end.set(catchMesh.instanceMatrix.array[12], catchMesh.instanceMatrix.array[13] + 0.2, catchMesh.instanceMatrix.array[14]); else if (showBob) end.set(bx, by + 0.39, bz); else end.set(tip.x, tip.y - 0.8, tip.z);
    const p = lineGeo.attributes.position, sag = F.phase === 'wait' ? 0.45 : 0.08;
    for (let i = 0; i < LN; i += 1) { const k = i / (LN - 1); p.setXYZ(i, tip.x + (end.x - tip.x) * k, tip.y + (end.y - tip.y) * k - Math.sin(k * Math.PI) * sag, tip.z + (end.z - tip.z) * k); }
    p.needsUpdate = true; line.visible = true;
  }
  return { ripple, bobTex, start, water: findWater, near, press, stop, settle, update, prompt, icon, tex, get state() { return F; }, get active() { return !!F; } };
}
