// 꽃밭: 주워 온 꽃·열매·버섯을 심고, 물을 주고, 거둔다. 시들거나 죽는 일은 없다.
//  실제 시각으로 자라므로 게임을 꺼 두어도 자란다. 거둔 자리에는 뿌리가 남아 다시 핀다.
import { bus } from './bus.js?v=218';
import { load, store } from './save.js?v=218';
import { MINE } from './shared.js?v=218';
import * as THREE from './vendor/three.module.min.js';
const KEY = 'fow:garden:v1', MIN = 60000, WET = 5 * MIN, BOOST = 3 * MIN;
export const SPOT = { x: 11.25, z: 3 }, COLS = 4, ROWS = 3, GAP = 1.5;
export const inGarden = (x, z, pad = 0) => Math.abs(x - SPOT.x) < COLS * GAP / 2 + 0.8 + pad && Math.abs(z - SPOT.z) < ROWS * GAP / 2 + 0.75 + pad;
const WILDCOLOR = { cream: ['#fff0d2', '크림빛', '💮'], pink: ['#ffc4d2', '분홍빛', '🌸'], mint: ['#bdebd3', '박하빛', '🍀'], lavender: ['#d3c4fa', '달빛', '💜'] };
const cap = (c) => c[0].toUpperCase() + c.slice(1);
// 몽실이가 준 씨앗에서만 피는 꽃, 그리고 그 씨앗
export const BLOOMS = Object.fromEntries(Object.entries(WILDCOLOR).map(([c, [petal, name, icon]]) => [`flowerMong${cap(c)}`, { name: `${name} 몽실꽃`, icon, petal, color: c, hint: '몽실이가 준 씨앗에서 피어요' }]));
export const SEEDS = Object.fromEntries(Object.entries(WILDCOLOR).map(([c, [, name]]) => [`seed${cap(c)}`, { name: `${name} 씨앗`, icon: '🌱', grows: `flowerMong${cap(c)}` }]));
export const seedOf = (color) => `seed${cap(color)}`;
export const PETAL = { flowerRed: '#ff9aa2', flowerBlue: '#93bdf7', flowerYellow: '#ffe08a', flowerPurple: '#c3a6f5', ...Object.fromEntries(Object.entries(BLOOMS).map(([k, b]) => [k, b.petal])) };
export const FAVORITE = { cream: 'flowerYellow', pink: 'flowerRed', mint: 'flowerBlue', lavender: 'flowerPurple' };

/** 정면에서 본 꽃송이. 꽃밭·머리 장식이 함께 쓴다 */
export function blossom(c, x, y, r, type) {
  const special = !!BLOOMS[type], n = special ? 8 : 6; c.lineWidth = Math.max(1.5, r * 0.07); c.strokeStyle = 'rgba(120,85,75,.35)';
  c.fillStyle = PETAL[type] || '#ffd9e4'; for (let i = 0; i < n; i += 1) { const a = i / n * 6.283 - 1.57; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * (special ? 0.34 : 0.4), 0, 7); c.fill(); c.stroke(); }
  c.fillStyle = special ? '#fff8ea' : '#ffe27a'; c.beginPath(); c.arc(x, y, r * (special ? 0.5 : 0.34), 0, 7); c.fill(); c.stroke();
  if (special) { // 몽실이처럼 웃는 얼굴
    c.fillStyle = '#463328'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * r * 0.19, y - r * 0.04, r * 0.065, r * 0.09, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(252,150,150,.6)'; for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * r * 0.31, y + r * 0.1, r * 0.075, 0, 7); c.fill(); }
    c.strokeStyle = '#8a4a3e'; c.beginPath(); c.arc(x, y + r * 0.06, r * 0.09, 0.3, 2.84); c.stroke();
  }
}

export function createGarden(g) {
  const { scene, player, sound, toast, makeTexture, goods, calm } = g, N = COLS * ROWS, dummy = new THREE.Object3D();
  const plots = Array.from({ length: N }, (_, i) => { const x = SPOT.x + (i % COLS - (COLS - 1) / 2) * GAP, z = SPOT.z + (Math.floor(i / COLS) - (ROWS - 1) / 2) * GAP; return { i, x, z, y: g.heightAt(x, z), s: 1, t: null, at: 0, b: 0, w: 0, pop: 9 }; });
  const plantOf = (type) => SEEDS[type]?.grows || type, canPlant = (type) => !!(PETAL[type] || SEEDS[type] || type === 'berry' || type === 'mushroom');
  const span = (p) => (BLOOMS[p.t] ? 25 : 15) * MIN;
  const grown = (p, now = Date.now()) => (p.t ? Math.min(1, Math.max(0, now - p.at + p.b) / span(p)) : 0);
  const stage = (p) => { if (!p.t) return -1; const k = grown(p); return k >= 1 ? 2 : k >= 0.4 ? 1 : 0; };
  const wet = (p) => Date.now() < p.w && p.w - Date.now() <= WET;

  // ───────── 저장 ─────────
  let last = null;
  try {
    const s = JSON.parse(load(KEY) || 'null');
    if (Array.isArray(s?.plots)) s.plots.slice(0, N).forEach((q, i) => { if (q && goods[q.t] && canPlant(q.t) && !SEEDS[q.t] && [q.at, q.b, q.w].every(Number.isFinite)) Object.assign(plots[i], { t: q.t, at: Math.min(q.at, Date.now()), b: Math.max(0, q.b), w: q.w }); });
    if (goods[s?.last] && canPlant(s.last)) last = s.last;
  } catch (_) { /* 빈 꽃밭에서 */ }
  const save = () => { try { store(KEY, JSON.stringify({ last, plots: plots.map((p) => (p.t ? { t: p.t, at: p.at, b: p.b, w: p.w } : null)) })); } catch (_) { /* 저장 불가 시 이번 판에만 */ } };

  // ───────── 그림 ─────────
  const OUT = 'rgba(105,72,62,.42)', tex = {}, bud = {}, icon = {}, alt = {};
  const leaf = (c, x, y, l, w, a, fill, vein = 'rgba(70,120,70,.35)') => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .45, -w, l, 0); c.quadraticCurveTo(l * .45, w, 0, 0); c.fillStyle = fill; c.fill(); c.strokeStyle = vein; c.lineWidth = 2; c.beginPath(); c.moveTo(l * .1, 0); c.lineTo(l * .8, 0); c.stroke(); c.restore(); };
  const stalk = (c, w, h, hx, hy, k = 1) => { // 줄기와 잎: 아래로 갈수록 잎이 크다
    c.lineCap = 'round'; for (const [col, lw, o] of [['#5f9d5c', 11, 0], ['#8ccb78', 6, -1.5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(w / 2 + o, h); c.quadraticCurveTo(w / 2 + (w / 2 - hx) * .5 + o, h * .72, hx + o, hy); c.stroke(); }
    for (const [s, y, l, col] of [[-1, .93, 66, '#7fc070'], [1, .89, 70, '#93cf80'], [-1, .76, 50, '#9ad888'], [1, .70, 44, '#a9e095']]) leaf(c, w / 2 + s * 3, h * y, l * k, 17 * k, s > 0 ? -.55 : Math.PI + .55, col);
  };
  function head(c, x, y, r, type) { // 꽃송이: 겹꽃잎과 그늘
    const special = !!BLOOMS[type], n = special ? 9 : 7, petal = PETAL[type]; c.save(); c.translate(x, y); c.lineWidth = 3; c.strokeStyle = OUT;
    for (const [q, rr, dark] of [[0, 1, 1], [Math.PI / n, .8, 0]]) for (let i = 0; i < n; i += 1) { c.save(); c.rotate(i / n * 6.283 + q - 1.57); c.beginPath(); c.moveTo(r * .1, 0); c.bezierCurveTo(r * .3, -r * .42 * rr, r * .95 * rr, -r * .4 * rr, r * rr, 0); c.bezierCurveTo(r * .95 * rr, r * .4 * rr, r * .3, r * .42 * rr, r * .1, 0); const g2 = c.createRadialGradient(0, 0, r * .2, 0, 0, r * rr); g2.addColorStop(0, tint(petal, dark ? -34 : -16)); g2.addColorStop(.75, tint(petal, dark ? -8 : 10)); g2.addColorStop(1, tint(petal, dark ? 6 : 26)); c.fillStyle = g2; c.fill(); c.stroke(); c.restore(); }
    c.restore(); if (special) { c.save(); c.beginPath(); c.arc(x, y, r * .5, 0, 7); c.clip(); blossom(c, x, y, r * .92, type); c.restore(); c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * .47, 0, 7); c.stroke(); return; }
    c.fillStyle = '#f7c65c'; c.strokeStyle = 'rgba(150,95,50,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * .27, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ffe9a0'; for (let i = 0; i < 9; i += 1) { const a = i * 2.4, q = r * .055 * Math.sqrt(i); c.beginPath(); c.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, r * .035, 0, 7); c.fill(); }
  }
  const tint = (hex, d) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) + d))).join(',')})`;
  const sproutTex = makeTexture(160, 144, (c, w, h) => { c.lineCap = 'round'; c.strokeStyle = '#6fae66'; c.lineWidth = 10; c.beginPath(); c.moveTo(w / 2, h); c.quadraticCurveTo(w * .47, h * .7, w / 2, h * .48); c.stroke(); leaf(c, w / 2, h * .5, 70, 30, Math.PI + .42, '#8fd07a'); leaf(c, w / 2, h * .5, 70, 30, -.42, '#aee394'); leaf(c, w / 2, h * .5, 34, 13, -1.6, '#c8f0ae'); });
  for (const type of Object.keys(PETAL)) {
    bud[type] = makeTexture(160, 256, (c, w, h) => { stalk(c, w, h, w / 2, h * .42); for (const [k, q] of [[-1, -10], [1, -10], [0, 12]]) { c.fillStyle = tint(PETAL[type], q); c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, h * .42); c.bezierCurveTo(w * (.5 + k * .3) - 26, h * .36, w * (.5 + k * .1) - 16, h * .2, w * (.5 + k * .06), h * .17); c.bezierCurveTo(w * (.5 + k * .1) + 16, h * .2, w * (.5 + k * .3) + 26, h * .36, w / 2, h * .42); c.fill(); c.stroke(); } for (const a of [-2.35, -1.57, -.8]) leaf(c, w / 2, h * .45, 36, 12, a, '#86c674'); });
    tex[type] = makeTexture(224, 320, (c, w, h) => { stalk(c, w, h, w / 2, h * .33, 1.25); head(c, w / 2, h * .3, w * .43, type); });
    if (BLOOMS[type]) icon[type] = tex[type].image.toDataURL();
    else alt[type] = makeTexture(224, 320, (c, w, h) => { stalk(c, w, h, w * .58, h * .4, 1.15); c.translate(w * .58, h * .36); c.scale(1, .84); c.rotate(.3); head(c, 0, 0, w * .38, type); });
  }
  tex.berry = makeTexture(320, 256, (c, w, h) => { const ball = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }; for (const [x, y, r] of [[.27, .66, 62], [.73, .66, 62], [.5, .48, 78], [.5, .74, 66]]) ball(w * x, h * y, r, '#5fa564'); for (const [x, y, r] of [[.26, .61, 52], [.72, .61, 52], [.49, .43, 66], [.5, .70, 54]]) ball(w * x, h * y, r, '#7fc276'); for (let i = 0; i < 34; i += 1) { const a = i * 2.4, q = Math.sqrt(i / 34); leaf(c, w * .5 + Math.cos(a) * q * 104, h * .55 + Math.sin(a) * q * 78, 26, 10, a, i % 3 ? '#93d186' : '#aee29a'); } for (const [x, y] of [[.3, .5], [.48, .33], [.66, .47], [.4, .68], [.6, .72], [.79, .66], [.2, .7], [.52, .54]]) { c.strokeStyle = 'rgba(140,40,55,.55)'; c.lineWidth = 3; ball(w * x, h * y, 14, '#ef6478'); c.stroke(); ball(w * x - 4, h * y - 5, 4, 'rgba(255,255,255,.8)'); leaf(c, w * x, h * y - 12, 13, 5, -2.2, '#5c9a58'); leaf(c, w * x, h * y - 12, 13, 5, -.9, '#5c9a58'); } });
  tex.mushroom = makeTexture(224, 224, (c, w, h) => { c.lineWidth = 4; c.strokeStyle = 'rgba(130,70,60,.45)'; c.beginPath(); c.moveTo(w * .4, h * .5); c.quadraticCurveTo(w * .42, h * .8, w * .34, h); c.lineTo(w * .66, h); c.quadraticCurveTo(w * .58, h * .8, w * .6, h * .5); c.fillStyle = '#fbf1dc'; c.fill(); c.stroke(); const q = c.createLinearGradient(0, h * .08, 0, h * .6); q.addColorStop(0, '#f8988c'); q.addColorStop(1, '#e06a62'); c.beginPath(); c.moveTo(w * .05, h * .55); c.bezierCurveTo(w * .08, -h * .06, w * .92, -h * .06, w * .95, h * .55); c.quadraticCurveTo(w * .5, h * .68, w * .05, h * .55); c.fillStyle = q; c.fill(); c.stroke(); c.fillStyle = '#fff6ec'; for (const [x, y, r] of [[.5, .2, 17], [.27, .36, 13], [.73, .35, 14], [.5, .46, 11], [.14, .5, 7], [.86, .5, 7]]) { c.beginPath(); c.ellipse(w * x, h * y, r * 1.1, r, 0, 0, 7); c.fill(); } });
  for (const [type, s] of Object.entries(SEEDS)) { const t = makeTexture(96, 96, (c, w, h) => { c.fillStyle = BLOOMS[s.grows].petal; c.strokeStyle = 'rgba(110,72,52,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, h * .12); c.bezierCurveTo(w * .95, h * .5, w * .8, h * .9, w / 2, h * .9); c.bezierCurveTo(w * .2, h * .9, w * .05, h * .5, w / 2, h * .12); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(w * .37, h * .55, 5, 12, .3, 0, 7); c.fill(); }); icon[type] = t.image.toDataURL(); t.dispose(); }
  //  한 자리에 여러 포기: [옆, 앞뒤, 크기]. 뒤쪽이 크고 앞쪽이 작다
  const CLUMP = { flower: [[-.30, -.20, 1], [.27, -.24, .94], [0, .02, 1.08], [-.34, .22, .78], [.33, .20, .82]], mong: [[0, -.16, 1.12], [-.36, .12, .74], [.36, .14, .78]], berry: [[-.14, -.12, 1], [.27, .16, .68]], mushroom: [[-.05, -.14, 1], [-.36, .14, .6], [.31, .10, .74]] };
  const clumpOf = (p) => CLUMP[p.t] || (BLOOMS[p.t] ? CLUMP.mong : CLUMP.flower), TALL = { berry: 0.92, mushroom: 0.74 }, POD = 5;

  // ───────── 땅: 흙길·이랑 ─────────
  const wob = (i, k) => { const v = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return v - Math.floor(v); }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), lit = [], lam = (o = {}, k = 0) => { const m = new THREE.MeshLambertMaterial({ color: 0xffffff, ...o }); if (k) { m.emissive.set(o.color ?? 0xffffff); m.emissiveMap = o.map || null; lit.push([m, k]); } return m; };
  const HX = COLS * GAP / 2 + 0.75, HZ = ROWS * GAP / 2 + 0.7, parts = [], add = (m) => { scene.add(m); parts.push(m); return m; };
  const place = (m, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0, rx = 0) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, rz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); dummy.rotation.set(0, 0, 0); };
  const Y = g.heightAt(SPOT.x, SPOT.z), pathTex = makeTexture(1024, 832, (c, w, h) => {
    const edge = (pad, k) => { c.beginPath(); for (let i = 0; i <= 90; i += 1) { const a = i / 90 * 6.283, e = 1 / (Math.abs(Math.cos(a)) ** 7 + Math.abs(Math.sin(a)) ** 7) ** (1 / 7), r = 1 - pad - wob(i % 90, k) * .035; c.lineTo(w / 2 + Math.cos(a) * e * r * w / 2, h / 2 + Math.sin(a) * e * r * h / 2); } c.closePath(); };
    c.globalAlpha = .45; c.fillStyle = '#c3b47c'; edge(.01, 1); c.fill(); c.globalAlpha = 1; c.fillStyle = '#dccaa4'; edge(.045, 2); c.fill(); c.save(); c.clip();
    for (let i = 0; i < 520; i += 1) { c.globalAlpha = .12 + wob(i, 5) * .25; c.fillStyle = ['#cdb081', '#f3e2bd', '#d8bd8d'][i % 3]; c.beginPath(); c.ellipse(wob(i, 3) * w, wob(i, 4) * h, 5 + wob(i, 6) * 22, 3 + wob(i, 7) * 9, wob(i, 8) * 3, 0, 7); c.fill(); }
    c.globalAlpha = 1; for (let i = 0; i < 150; i += 1) { const x = wob(i, 11) * w, y = wob(i, 12) * h, r = 3 + wob(i, 13) * 5; c.fillStyle = 'rgba(120,90,60,.25)'; c.beginPath(); c.ellipse(x + 1, y + 2, r * 1.2, r, 0, 0, 7); c.fill(); c.fillStyle = ['#f6ead2', '#d9cbb8', '#efd9c8'][i % 3]; c.beginPath(); c.ellipse(x, y, r * 1.2, r, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 46; i += 1) { const x = wob(i, 21) * w, y = wob(i, 22) * h; for (const k of [-1, 0, 1]) leaf(c, x, y, 15, 4, -1.57 + k * .6, '#94bf72', 'rgba(0,0,0,0)'); }
    c.restore();
  });
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2 + 0.7, HZ * 2 + 0.7).rotateX(-Math.PI / 2), lam({ map: pathTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))); m.position.set(SPOT.x, Y + 0.025, SPOT.z); m.renderOrder = 0; }
  const soilTex = makeTexture(256, 224, (c, w, h) => { // 이랑 세 줄, 흙 알갱이
    c.fillStyle = '#d6a97f'; c.fillRect(0, 0, w, h); for (let k = 0; k < 4; k += 1) { const y = h * (.125 + k * .25), q = c.createLinearGradient(0, y - 24, 0, y + 24); q.addColorStop(0, 'rgba(110,66,44,0)'); q.addColorStop(.5, 'rgba(128,80,54,.42)'); q.addColorStop(1, 'rgba(110,66,44,0)'); c.fillStyle = q; c.fillRect(0, y - 24, w, 48); }
    for (let i = 0; i < 330; i += 1) { c.globalAlpha = .3 + wob(i, 31) * .4; c.fillStyle = ['#a06f4e', '#e0b58c', '#8d5f43', '#d3a57c'][i % 4]; c.beginPath(); c.ellipse(wob(i, 32) * w, wob(i, 33) * h, 2 + wob(i, 34) * 5, 1.5 + wob(i, 35) * 3, wob(i, 36) * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
  });
  const bed = new THREE.PlaneGeometry(1.24, 1.12, 26, 24).rotateX(-Math.PI / 2); { const a = bed.attributes.position; for (let i = 0; i < a.count; i += 1) { const u = a.getX(i) / .62, v = a.getZ(i) / .56, r = Math.min(1, (Math.abs(u) ** 3.2 + Math.abs(v) ** 3.2) ** (1 / 3.2)), f = 1 - r ** 4, q = Math.max(1, (Math.abs(u) ** 3.2 + Math.abs(v) ** 3.2) ** (1 / 3.2)); a.setXYZ(i, u / q * .62, f * (.15 + .045 * Math.cos(v * Math.PI * 4 * .75)) - .02, v / q * .56); } bed.computeVertexNormals(); }
  const soil = add(new THREE.InstancedMesh(bed, lam({ map: soilTex }, .14), N)), dry = new THREE.Color(0xffffff), damp = new THREE.Color(0xa07c6a); plots.forEach((p) => { place(soil, p.i, p.x, p.y, p.z, 1, 1, 1, (p.i % 2) * Math.PI); soil.setColorAt(p.i, dry); p.damp = 0; });

  // ───────── 울타리·입구·꼬마전구 ─────────
  const GATE = 1.2, cream = lam({ color: 0xfff3df }, .42), wood = lam({ color: 0xc0946c }, .16), runs = [[-HX, -HZ, HX, -HZ], [HX, -HZ, HX, HZ], [-HX, -HZ, -HX, -GATE], [-HX, GATE, -HX, HZ]];
  const picketShape = new THREE.Shape(); picketShape.moveTo(-.065, 0); picketShape.lineTo(-.065, .5); picketShape.absarc(0, .5, .065, Math.PI, 0, true); picketShape.lineTo(.065, 0); picketShape.closePath();
  const stakes = [], rails = []; for (const [x0, z0, x1, z1] of runs) { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / .27), ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i += 1) { const q = i / n, x = SPOT.x + x0 + (x1 - x0) * q, z = SPOT.z + z0 + (z1 - z0) * q; stakes.push([x, z, ry, 0.94 + wob(stakes.length, 41) * .14]); if (i % 2 === 0) { const o = g.addObstacle(x, z, .16); if (o) { o.stand = true; o.top = Y + .52; } } } rails.push([SPOT.x + (x0 + x1) / 2, SPOT.z + (z0 + z1) / 2, ry, len]); }
  const picketGeo = new THREE.ExtrudeGeometry(picketShape, { depth: .035, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.0175), pickets = add(new THREE.InstancedMesh(picketGeo, cream, stakes.length)); stakes.forEach(([x, z, ry, s], i) => place(pickets, i, x, Y - .02, z, 1, s, 1, ry, (wob(i, 42) - .5) * .06));
  const railMesh = add(new THREE.InstancedMesh(box(1, .055, .04), lam({ color: 0xf3e2c8 }, .36), rails.length * 2)); rails.forEach(([x, z, ry, len], i) => { for (const k of [0, 1]) place(railMesh, i * 2 + k, x + Math.sin(ry) * .035, Y + .17 + k * .24, z + Math.cos(ry) * .035, len, 1, 1, ry); });
  const POLES = [[-HX, -HZ], [0, -HZ], [HX, -HZ], [HX, HZ]].map(([x, z]) => [SPOT.x + x, SPOT.z + z]), pole = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .06, 1, 8).translate(0, .5, 0), wood, POLES.length + 2)), knob = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 12, 8), lam({ color: 0xf3b9b2 }, .3), POLES.length));
  POLES.forEach(([x, z], i) => { place(pole, i, x, Y, z, 1, 2.25, 1); place(knob, i, x, Y + 2.29, z); });
  const gx = SPOT.x - HX, ARCH = 1.55; for (const k of [-1, 1]) { place(pole, POLES.length + (k + 1) / 2, gx, Y, SPOT.z + k * GATE, 1.3, ARCH, 1.3); g.addObstacle(gx, SPOT.z + k * GATE, .16); }
  { const a = add(new THREE.Mesh(new THREE.TorusGeometry(GATE, .055, 8, 30, Math.PI).rotateY(Math.PI / 2), wood)); a.position.set(gx, Y + ARCH, SPOT.z); }
  //  덩굴과 장미: 아치를 따라, 그리고 울타리 밑동에
  const vineTex = makeTexture(192, 192, (c, w, h) => { for (let i = 0; i < 26; i += 1) { const a = i * 2.4, q = Math.sqrt(i / 26); leaf(c, w / 2 + Math.cos(a) * q * 60, h / 2 + Math.sin(a) * q * 60, 38, 16, a, ['#6aa868', '#84c07a', '#9ed58e'][i % 3]); } });
  const roseTex = ['#ffb3c1', '#fff1e4', '#ffd58f'].map((col) => makeTexture(96, 96, (c, w, h) => { c.strokeStyle = OUT; c.lineWidth = 3; for (let i = 0; i < 6; i += 1) { const a = i / 6 * 6.283; c.fillStyle = tint(col, -6); c.beginPath(); c.arc(w / 2 + Math.cos(a) * 21, h / 2 + Math.sin(a) * 21, 18, 0, 7); c.fill(); c.stroke(); } c.fillStyle = tint(col, -26); c.beginPath(); c.arc(w / 2, h / 2, 18, 0, 7); c.fill(); c.stroke(); c.strokeStyle = tint(col, -70); c.beginPath(); c.arc(w / 2, h / 2, 9, 0, 4.6); c.stroke(); }));
  const vine = [], rose = [[], [], []]; const along = (q) => { const L = ARCH, half = Math.PI * GATE / 2, s = q * (L + half) * 2; if (s < L) return [Y + s, SPOT.z - GATE]; if (s > L + half * 2) return [Y + L * 2 + half * 2 - s, SPOT.z + GATE]; const a = (s - L) / GATE; return [Y + L + Math.sin(a) * GATE, SPOT.z - Math.cos(a) * GATE]; };
  for (let i = 0; i < 44; i += 1) { const [y, z] = along((i + .5) / 44), x = gx + (wob(i, 51) - .5) * .22; vine.push([x, y - .2, z + (wob(i, 52) - .5) * .14, .36 + wob(i, 53) * .16]); if (i % 2) rose[i % 3].push([gx + (i % 4 === 1 ? -.2 : .2), y - .1 + (wob(i, 54) - .5) * .16, z + (wob(i, 55) - .5) * .2, .19 + wob(i, 56) * .08]); }
  for (let i = 0; i < 46; i += 1) { const r = runs[i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2 + (i % 2)], q = wob(i, 61), x = SPOT.x + r[0] + (r[2] - r[0]) * q, z = SPOT.z + r[1] + (r[3] - r[1]) * q, s = .26 + wob(i, 62) * .24, o = .1; const px = x + (r[0] === r[2] ? (r[0] > 0 ? o : -o) : 0), pz = z - (r[1] === r[3] ? o : 0); vine.push([px, Y - .05 + (i % 3 === 0 ? .2 : 0), pz, s]); if (i % 2 === 0) rose[i % 3].push([px, Y + .06 + s * .6, pz + .03, .13 + wob(i, 63) * .05]); }
  const cozy = []; // 밤에 전구 빛을 받는 그림
  const boards = (t, list, sway) => { const m = add(new THREE.InstancedMesh(g.quad, g.billboardMaterial(t, { sway: calm ? sway * .3 : sway }), list.length)); cozy.push(m.material); list.forEach(([x, y, z, s], i) => place(m, i, x, y, z, s, s, 1)); return m; };
  boards(vineTex, vine, .35); roseTex.forEach((t, i) => boards(t, rose[i], .35));
  { const t = makeTexture(320, 132, (c, w, h) => { c.fillStyle = '#f0d3a6'; c.strokeStyle = '#a9764f'; c.lineWidth = 9; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 34); c.fill(); c.stroke(); c.strokeStyle = 'rgba(169,118,79,.28)'; c.lineWidth = 3; for (const y of [42, 88]) { c.beginPath(); c.moveTo(34, y); c.quadraticCurveTo(w / 2, y + 6, w - 34, y - 2); c.stroke(); } c.fillStyle = '#6b4a3a'; c.font = '66px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('꽃밭', w / 2, h / 2 + 3); }); // 아치에 매단 나무 팻말(양면)
    for (const k of [-1, 1]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.92, .38), lam({ map: t, transparent: true, alphaTest: .4 }, .5))); m.position.set(gx + k * .03, Y + ARCH + .62, SPOT.z); m.rotation.y = k * Math.PI / 2; }
    const rope = add(new THREE.InstancedMesh(box(.018, .42, .018), wood, 2)); [-1, 1].forEach((k, i) => place(rope, i, gx, Y + ARCH + .95, SPOT.z + k * .33)); }
  //  꼬마전구 줄: 기둥 사이로 늘어지고, 해가 지면 켜진다
  const line = [], bulbs = [], hang = [[gx, Y + ARCH + GATE, SPOT.z], ...POLES.map(([x, z]) => [x, Y + 2.25, z])]; for (let k = 0; k < hang.length - 1; k += 1) { const [a, b] = [hang[k], hang[k + 1]], len = Math.hypot(a[0] - b[0], a[2] - b[2]), n = Math.round(len / .42); for (let i = 0; i <= n; i += 1) { const q = i / n, v = new THREE.Vector3(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * len * .09, a[2] + (b[2] - a[2]) * q); line.push(v); if (i && i < n) bulbs.push(v); } }
  add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({ color: 0x9a7a62 })));
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbMesh = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 10, 8), bulbMat, bulbs.length)), hue = ['#ffe3a0', '#ffc2c8', '#bfe8d2', '#d8cbff'].map((h) => new THREE.Color(h)); bulbs.forEach((v, i) => { place(bulbMesh, i, v.x, v.y - .07, v.z, 1, 1.25, 1); bulbMesh.setColorAt(i, hue[i % 4]); });
  const haloTex = makeTexture(64, 64, (c, w) => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.3, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); });
  const haloMat = new THREE.PointsMaterial({ map: haloTex, size: .85, transparent: true, opacity: 0, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending }), halo = add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(bulbs.map((v) => new THREE.Vector3(v.x, v.y - .07, v.z))).setAttribute('color', new THREE.Float32BufferAttribute(bulbs.flatMap((_, i) => { const c = hue[i % 4]; return [c.r, c.g, c.b]; }), 3)), haloMat));
  const warmth = new THREE.PointLight(0xffcf95, 0, 11, 1); warmth.position.set(SPOT.x, Y + 2.3, SPOT.z - .6); scene.add(warmth);

  // ───────── 앞쪽 돌·징검돌·소품 ─────────
  const rim = []; for (let x = -HX + .1; x <= HX - .05; x += .39) rim.push([SPOT.x + x, SPOT.z + HZ, .16 + wob(rim.length, 1) * .07]); const far = 5; for (let i = 0; i < far; i += 1) rim.push([gx - .75 - i * .82, SPOT.z - i * .12 + (i % 2 ? .16 : -.12), .34 + wob(i, 71) * .06, 1]);
  const stones = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), lam(), rim.length)), tone = new THREE.Color(); rim.forEach(([x, z, r, flat], i) => { place(stones, i, x, g.heightAt(x, z) + (flat ? .0 : .03), z, r * 1.15, flat ? .055 : r * .8, r, wob(i, 2) * 3); stones.setColorAt(i, tone.set(['#efe3d2', '#dccfc2', '#f3d9cf', '#d9ddd0'][i % 4])); });
  const canTex = makeTexture(256, 208, (c, w, h) => { c.strokeStyle = 'rgba(62,98,104,.6)'; c.lineWidth = 6; c.lineJoin = c.lineCap = 'round'; const s = (f, d) => { c.beginPath(); d(); c.closePath(); c.fillStyle = f; c.fill(); c.stroke(); }; c.lineWidth = 11; c.beginPath(); c.arc(w * .6, h * .42, 52, Math.PI * 1.02, -.02); c.stroke(); c.beginPath(); c.arc(w * .8, h * .66, 34, -1.3, 1.3); c.stroke(); c.lineWidth = 6; s('#7fbdb2', () => { c.moveTo(w * .4, h * .78); c.lineTo(w * .13, h * .34); c.lineTo(w * .2, h * .29); c.lineTo(w * .42, h * .58); }); s('#9bd3c7', () => { c.moveTo(w * .37, h * .46); c.lineTo(w * .83, h * .46); c.lineTo(w * .79, h * .96); c.lineTo(w * .41, h * .96); }); s('#c4e8de', () => c.ellipse(w * .6, h * .46, w * .23, 13, 0, 0, 7)); s('#e6f4ea', () => c.ellipse(w * .15, h * .3, 9, 21, .75, 0, 7)); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(w * .46, h * .56, 11, h * .32); blossom(c, w * .63, h * .73, 24, 'flowerRed'); });
  const potTex = makeTexture(224, 256, (c, w, h) => { const s = (f, d) => { c.beginPath(); d(); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = 'rgba(120,65,45,.5)'; c.lineWidth = 5; c.stroke(); }; for (let i = 0; i < 9; i += 1) leaf(c, w * .5, h * .52, 78, 17, -1.57 + (i - 4) * .33, i % 2 ? '#8fcf86' : '#74b672'); for (const [x, y, t] of [[.5, .2, 'flowerYellow'], [.26, .32, 'flowerPurple'], [.75, .31, 'flowerRed']]) blossom(c, w * x, h * y, 30, t); s('#e39a78', () => { c.moveTo(w * .24, h * .56); c.lineTo(w * .76, h * .56); c.lineTo(w * .68, h * .98); c.lineTo(w * .32, h * .98); }); s('#f0b090', () => c.roundRect(w * .19, h * .5, w * .62, h * .12, 9)); });
  const prop = (t, x, z, s) => { const m = add(g.put(t, x, z, s)); cozy.push(m.material); }; prop(canTex, gx - .5, SPOT.z + GATE + .55, .62); prop(potTex, gx - .42, SPOT.z - GATE - .45, .8); prop(potTex, SPOT.x + HX - .1, SPOT.z + HZ + .15, .66);
  for (const m of parts) if (m.isInstancedMesh) m.computeBoundingSphere();

  // ───────── 심은 것 ─────────
  for (const p of plots) { p.pods = [0, 1].map(() => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(sproutTex, { sway: calm ? 0.2 : 0.7 }), POD); m.frustumCulled = false; m.visible = false; scene.add(m); return m; }); }
  const dropTex = makeTexture(32, 32, (c) => { c.fillStyle = '#a5dcf5'; c.strokeStyle = 'rgba(90,150,185,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 3); c.bezierCurveTo(27, 17, 25, 29, 16, 29); c.bezierCurveTo(7, 29, 5, 17, 16, 3); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(12.5, 20, 3, 0, 7); c.fill(); });
  const DROPS = 44, dropGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3)), drops = new THREE.Points(dropGeo, new THREE.PointsMaterial({ map: dropTex, size: 0.2, transparent: true, depthWrite: false })), seedR = Array.from({ length: DROPS }, () => [Math.sqrt(Math.random()), Math.random() * 6.283, Math.random()]);
  drops.frustumCulled = false; drops.visible = false; scene.add(drops); let rain = null, checkAt = 0, blooms = [], twinkleAt = 0;
  //  반짝임·꽃잎·흙먼지
  const bits = { spark: makeTexture(64, 64, (c) => { c.fillStyle = '#fff6c9'; c.beginPath(); for (let i = 0; i < 8; i += 1) { const a = i / 8 * 6.283, r = i % 2 ? 7 : 29; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); }), petal: makeTexture(48, 48, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(24, 24, 19, 11, .5, 0, 7); c.fill(); }), puff: makeTexture(48, 48, (c) => { const q = c.createRadialGradient(24, 24, 2, 24, 24, 23); q.addColorStop(0, 'rgba(226,190,150,.9)'); q.addColorStop(1, 'rgba(226,190,150,0)'); c.fillStyle = q; c.fillRect(0, 0, 48, 48); }) };
  const pool = Array.from({ length: 48 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: bits.spark })); s.visible = false; scene.add(s); return { s }; });
  function burst(kind, p, n, color = '#ffffff') { for (let i = 0; i < n; i += 1) { const q = pool.find((o) => !o.s.visible); if (!q) return; const a = Math.random() * 6.283, v = Math.random(); Object.assign(q, { kind, t: -i * (kind === 'spark' ? .05 : .012), life: kind === 'puff' ? .7 : kind === 'petal' ? 1.7 : 1.1, x: p.x + Math.cos(a) * .35 * v, y: p.y + (kind === 'puff' ? .15 : .45 + Math.random() * .7), z: p.z + Math.sin(a) * .3 * v, vx: Math.cos(a) * (.3 + v * .5), vz: Math.sin(a) * (.3 + v * .5), k: .75 + Math.random() * .5 }); q.s.material.map = bits[kind]; q.s.material.color.set(color); q.s.material.opacity = 0; q.s.visible = true; } }
  function moveBits(dt) { for (const q of pool) { if (!q.s.visible) continue; q.t += dt; const e = q.t / q.life; if (e >= 1) { q.s.visible = false; continue; } if (e < 0) continue; const m = calm ? .25 : 1, u = q.t; if (q.kind === 'petal') { q.s.position.set(q.x + q.vx * u * m, q.y + (1.3 * u - 1.15 * u * u) * m, q.z + q.vz * u * m); q.s.material.rotation = u * 3 * q.k; q.s.scale.setScalar(.15 * q.k); } else if (q.kind === 'puff') { q.s.position.set(q.x + q.vx * u * .5, q.y + u * .2, q.z + q.vz * u * .5); q.s.scale.setScalar((.2 + e * .3) * q.k); } else { q.s.position.set(q.x, q.y + u * .25 * m, q.z); q.s.material.rotation = u * .8; q.s.scale.setScalar(.24 * q.k * Math.sin(e * Math.PI)); } q.s.material.opacity = Math.min(1, e * 8) * Math.min(1, (1 - e) * 2.5); } }
  function update(t, dt, dim = 0) {
    const away = Math.hypot(player.x - SPOT.x, player.z - SPOT.z), near = away < 130; for (const m of parts) m.visible = near; bulbMesh.visible = near; moveBits(dt);
    const tw = calm ? 1 : .92 + .08 * Math.sin(t * 1.3); haloMat.opacity = dim * .75 * tw; halo.visible = near && dim > .02; for (const [m, k] of lit) m.emissiveIntensity = k * (1 - dim * .9); for (const m of cozy) m.uniforms.uGlow.value = .32 * dim; bulbMat.color.setScalar(.72 + .28 * dim); warmth.intensity = near ? 3.4 * dim * tw : 0;
    if (t > checkAt) { checkAt = t + 0.5; blooms = plots.filter((p) => stage(p) === 2); for (const p of plots) { const s = stage(p); if (p.seen !== undefined && s > p.seen && p.seen >= 0) { p.pop = 0; if (away < 40) burst('spark', p, s === 2 ? 9 : 4); } p.seen = s; } }
    if (!near) { for (const p of plots) for (const m of p.pods) m.visible = false; return; }
    if (t > twinkleAt && blooms.length) { twinkleAt = t + 0.7 + Math.random() * 1.6; if (away < 30) burst('spark', blooms[Math.floor(Math.random() * blooms.length)], 1); } // 다 자란 자리는 가끔 반짝인다
    let wetting = false;
    for (const p of plots) {
      const want = wet(p) ? 1 : 0; if (Math.abs(want - p.damp) > .004) { p.damp += (want - p.damp) * Math.min(1, dt * 2.2); soil.setColorAt(p.i, tone.copy(dry).lerp(damp, p.damp)); wetting = true; }
      if (!p.t) { p.pods[0].visible = p.pods[1].visible = false; continue; } p.pop += dt;
      const s = stage(p), k = grown(p), list = clumpOf(p), own = tex[p.t], full = TALL[p.t] || (BLOOMS[p.t] ? 1.16 : 1.02), size = s === 0 ? 0.24 + k * 0.5 : s === 1 ? full * (0.58 + (k - 0.4) * 0.5) : full; p.s = size;
      const maps = s === 0 ? [sproutTex, sproutTex] : s === 1 ? [bud[p.t] || own, bud[p.t] || own] : [own, alt[p.t] || own], n = [0, 0], shy = s === 0 ? .8 : 1;
      list.forEach(([ox, oz, q], i) => { const j = i % 2, m = p.pods[j], e = Math.min(1, Math.max(0, p.pop - i * .07) / 0.7), spring = calm ? 1 : p.pop - i * .07 < 0 ? .001 : 1 + Math.sin(e * 9) * (1 - e) * 0.3, v = size * q * (.94 + wob(p.i * 7 + i, 81) * .12), im = maps[j].image; place(m, n[j]++, p.x + ox * shy + (wob(p.i * 7 + i, 82) - .5) * .08, p.y + 0.1, p.z + oz * shy, v * im.width / im.height / Math.max(.6, spring), v * spring, 1); });
      p.pods.forEach((m, j) => { m.visible = n[j] > 0; m.count = n[j]; m.material.uniforms.uMap.value = maps[j]; m.material.uniforms.uGlow.value = p.t === 'flowerMongLavender' && s === 2 ? 0.15 + .5 * dim : .4 * dim; m.instanceMatrix.needsUpdate = true; });
    }
    if (wetting) soil.instanceColor.needsUpdate = true;
    if (rain) { rain.t += dt; const a = dropGeo.attributes.position; seedR.forEach(([r, w, d], i) => { const q = (rain.t - d * 1.0) / 0.55, on = q > 0 && q < 1, spread = .35 + .65 * q; a.setXYZ(i, rain.p.x + Math.cos(w) * r * 0.52 * spread, on ? rain.p.y + 1.55 * (1 - q * q) + 0.14 : -99, rain.p.z + Math.sin(w) * r * 0.46 * spread); }); a.needsUpdate = true; if (rain.t > 1.6) { burst('spark', rain.p, 5, '#d6f3ff'); rain = null; drops.visible = false; } }
  }

  // ───────── 돌보기 ─────────
  const at = () => { let best = null, d = 1.25; const yaw = player.yaw, fx = player.x - Math.sin(yaw) * 0.45, fz = player.z - Math.cos(yaw) * 0.45; for (const p of plots) { const q = Math.hypot(p.x - fx, p.z - fz); if (q < d) { d = q; best = p; } } return best; };
  const choices = () => Object.keys(goods).filter((k) => canPlant(k) && g.count(k) > 0);
  function plant(p, type) {
    if (!p || p.t || !canPlant(type) || g.count(type) < 1) return false; if (bus.multi) { if (!bus.may('garden')) return false; g.take(type); last = type; const no = () => g.give(type, false); if (!bus.ask({ t: 'gd', a: 'plant', i: p.i, k: plantOf(type) }, { no, type })) no(); return true; } g.take(type); last = type; Object.assign(p, { t: plantOf(type), at: Date.now(), b: 0, w: 0, pop: 0, seen: 0 }); save(); sound.garden('plant'); burst('puff', p, 7); toast(`${goods[type].icon} ${goods[type].name}${SEEDS[type] ? '을' : josa(goods[type].name)} 심었어요`); return true;
  }
  const josa = (s) => { const k = s.charCodeAt(s.length - 1) - 0xac00; return k >= 0 && k < 11172 && k % 28 ? '을' : '를'; };
  function water(p) { if (!p?.t || stage(p) === 2 || wet(p)) return false; if (bus.multi) return bus.may('garden') && bus.ask({ t: 'gd', a: 'water', i: p.i }); p.w = Date.now() + WET; p.b += BOOST; checkAt = 0; save(); rain = { p, t: 0 }; drops.visible = true; sound.garden('water'); return true; }
  function harvest(p) {
    if (!p?.t || stage(p) !== 2) return false; if (bus.multi) { if (!bus.may('garden')) return false; if (!g.canHold(p.t)) { toast('🎒 가방이 가득 찼어요. 가방을 정리해 보세요.'); return false; } return bus.ask({ t: 'gd', a: 'harvest', i: p.i }, { type: p.t }); } const type = p.t, want = 2 + (Math.random() < 0.5 ? 1 : 0); let n = 0; while (n < want && g.give(type)) n += 1;
    if (!n) { toast('🎒 가방이 가득 찼어요. 가방을 정리해 보세요.'); return false; }
    burst('petal', p, 12, PETAL[type] || (type === 'berry' ? '#ef8a98' : '#f6c9b6')); Object.assign(p, { at: Date.now(), b: span(p) * 0.4, w: 0, pop: 0, seen: 1 }); checkAt = 0; save(); toast(`${goods[type].icon} ${goods[type].name} ${n}개를 거뒀어요. 뿌리에서 또 자라요`, 3000); return true;
  }
  function dig(p) {
    if (!p?.t) return false; const type = p.t, name = goods[type].name; if (bus.multi) { if (!bus.may('garden')) return false; if (!g.canHold(type)) { toast('🎒 가방이 가득 차서 파낼 수 없어요'); return false; } return bus.ask({ t: 'gd', a: 'dig', i: p.i }, { type }); } if (!g.give(type, false)) { toast('🎒 가방이 가득 차서 파낼 수 없어요'); return false; } Object.assign(p, { t: null, at: 0, b: 0, w: 0 }); checkAt = 0; save(); sound.garden('plant'); burst('puff', p, 7); toast(`${name}${josa(name)} 파내서 가방에 넣었어요`); return true;
  }
  /** 남이 심은 꽃인가. 심은 사람이 없거나, 다 자라고 사흘이 지났으면 누구의 것도 아니다 */
  const theirs = (p) => bus.multi && !!p.o && p.o !== bus.pid && Date.now() - p.at + p.b - span(p) < MINE.STALE;
  const ready = () => (last && g.count(last) > 0 ? last : null);
  /** 이 자리에서 할 수 있는 일. quick이면 고를 것 없이 바로 한다 */
  function menu(p) {
    if (!p.t) {
      if (bus.multi && plots.filter((q) => q.t && q.o === bus.pid).length >= MINE.PLOTS) return { title: '🌱 빈 땅', note: `한 사람이 ${MINE.PLOTS}칸까지 심을 수 있어요`, quick: () => toast(`꽃밭에는 한 사람이 ${MINE.PLOTS}칸까지 심을 수 있어요`), opts: [] };
      const type = ready(), list = choices(), pick = () => g.openPicker(p); if (!list.length) return { title: '🌱 빈 땅', note: '들꽃이나 열매를 주워 오면 심을 수 있어요', quick: () => toast('들꽃이나 열매, 버섯을 주워 오면 심을 수 있어요'), opts: [] };
      if (!type) return { title: '🌱 빈 땅에 심기', note: '', quick: pick, opts: [] };
      return { title: '🌱 빈 땅', note: '', opts: [[goods[type].icon, `${goods[type].name} 심기`, () => plant(p, type)], ...(list.length > 1 ? [['🧺', '다른 것 심기', pick]] : [])] };
    }
    const s = stage(p), left = Math.max(1, Math.ceil((span(p) - (Date.now() - p.at + p.b)) / MIN)), title = `${goods[p.t].icon} ${goods[p.t].name}`, out = ['🧺', '파내서 가방에 넣기', () => dig(p)];
    const far = theirs(p), may = !far || bus.can('estate'), by = !bus.multi || !p.o ? '' : p.o === bus.pid ? ' · 내가 심었어요' : ` · ${bus.nameOf(p.o)}이 심었어요${far ? '' : '. 이제 누구나 거둘 수 있어요'}`; if (s === 2) return { title, note: `활짝${by}`, opts: far ? [['🌿', '구경하기', () => {}], ...(may ? [out] : [])] : [['✨', '거두기', () => harvest(p)], out] };
    const dewy = g.count('dew') > 0 ? [['✨', '이슬 구슬 주기 (쑥쑥)', () => { if (!g.count('dew')) return; if (bus.multi) { if (!bus.may('garden')) return; g.take('dew'); const no = () => g.give('dew', false); if (!bus.ask({ t: 'gd', a: 'dew', i: p.i }, { no })) no(); return; } g.take('dew'); p.b += span(p) * 0.4; checkAt = 0; save(); sound.chime(false); burst('puff', p, 6); toast('이슬을 머금고 쑥 자랐어요'); }]] : []; const note = `${s ? (p.t === 'mushroom' ? '아기 버섯' : '봉오리') : '새싹'} · ${left}분쯤 뒤에 다 자라요${by}`; return { title, note, opts: [wet(p) ? ['🌿', '그대로 두기', () => {}] : ['💧', '물 주기', () => water(p)], ...dewy, ...(may ? [out] : [])] };
  }
  /** 비가 꽃밭에 물을 준다 */
  function shower() { if (bus.multi) return 0; let n = 0; for (const p of plots) if (p.t && stage(p) !== 2 && !wet(p)) { p.w = Date.now() + WET; p.b += BOOST; n += 1; } if (n) { checkAt = 0; save(); } return n; }
  // ── 함께 쓰는 꽃밭: 서버가 알려 준 대로 바꾼다. q = [무엇, 심은 지, 덤, 젖은 채 남은 시간, 심은 사람]
  function put(p, q) { if (q && goods[q[0]]) Object.assign(p, { t: q[0], at: Date.now() - q[1], b: q[2], w: q[3] ? Date.now() + q[3] : 0, o: q[4] || '' }); else Object.assign(p, { t: null, at: 0, b: 0, w: 0, o: '' }); checkAt = 0; }
  const remote = {
    all(l) { l.forEach((q, i) => plots[i] && put(plots[i], q)); },
    got(m) {
      const p = plots[m.i], was = p?.t, me = bus.done(m); if (!p) return; put(p, m.p); if (!m.a) return; const say = (k) => bus.hear(p.x, p.z, () => sound.garden(k));
      if (m.a === 'plant') { p.pop = 0; p.seen = 0; say('plant'); burst('puff', p, 7); if (me) toast(`${goods[me.type].icon} ${goods[me.type].name}${SEEDS[me.type] ? '을' : josa(goods[me.type].name)} 심었어요`); }
      else if (m.a === 'water') { rain = { p, t: 0 }; drops.visible = true; say('water'); } else if (m.a === 'dew') { burst('puff', p, 6); if (me) { sound.chime(false); toast('이슬을 머금고 쑥 자랐어요'); } }
      else if (m.a === 'harvest') { burst('petal', p, 12, PETAL[was] || (was === 'berry' ? '#ef8a98' : '#f6c9b6')); p.pop = 0; p.seen = 1; if (me) { const want = 2 + (Math.random() < 0.5 ? 1 : 0); let n = 0; while (n < want && g.give(me.type)) n += 1; toast(`${goods[me.type].icon} ${goods[me.type].name} ${n}개를 거뒀어요. 뿌리에서 또 자라요`, 3000); } }
      else if (m.a === 'dig') { say('plant'); burst('puff', p, 7); if (me) { g.give(me.type, false); toast(`${goods[me.type].name}${josa(goods[me.type].name)} 파내서 가방에 넣었어요`); } }
    },
  };
  return { rails: runs.map(([a, b, c, d]) => [SPOT.x + a, SPOT.z + b, SPOT.x + c, SPOT.z + d, Y + .52]), remote, shower, plots, stage, grown, wet, at, menu, plant, water, harvest, dig, choices, canPlant, update, icon, tex, get blooms() { return blooms; }, get last() { return last; }, save, front: { x: SPOT.x - HX - 1.5, z: SPOT.z, yaw: -Math.PI / 2 } };
}
