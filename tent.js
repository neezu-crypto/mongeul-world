// 텐트: 마음에 드는 곳에 옮겨 치고, 안에 들어가 자고, 차를 마시고, 모은 것을 장식한다.
//  실내는 따로 된 작은 장면이다. 창밖은 텐트를 친 자리에서 실제 세계를 내다본 그림이라 하늘·물·반딧불이 그대로 움직인다.
import { seaEdge } from './shared.js?v=226';
import * as THREE from './vendor/three.module.min.js';
import { MULTI } from './save.js?v=226'; import { drawNap, plainLook } from './person.js?v=226';
const KEY = 'fow:tent:v1';
export const SHELF = 6;
const WAKE = { Digit1: ['새벽', 5.6], Digit2: ['한낮', 12], Digit3: ['노을', 17.6], Digit4: ['밤', 21.5] };
const ME = 1.5; // 실내에서의 키
const SPOTS = [
  { id: 'shelf', x: 0, z: -1.75, r: 1.25, text: 'E · 장식장 꾸미기' },
  { id: 'bed', x: 2.05, z: -0.35, r: 1.35, text: 'E · 이불 속에 눕기' },
  { id: 'tea', x: -2.0, z: -0.2, r: 1.35, text: 'E · 따뜻한 차 마시기' },
  { id: 'dress', x: -2.2, z: 1.35, r: 1.0, text: 'E · 거울 보고 꾸미기' },
  { id: 'door', x: 0, z: 2.35, r: 1.0, text: 'E · 밖으로 나가기' },
];
const TEA = ['차에서 꽃향기가 나요', '손끝부터 따뜻해져요', '한 모금 마시고, 창밖을 봐요', '급할 것 하나도 없어요'];

export function createTent(g) {
  const { player, makeTexture, sound, toast } = g;
  // ───────── 저장 ─────────
  let block = null, save = { x: g.home.x, z: g.home.z, dir: g.home.dir, lamp: true, shelf: Array(SHELF).fill(null) };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) { if ([s.x, s.z, s.dir].every(Number.isFinite) && canPitch(s.x, s.z)) Object.assign(save, { x: s.x, z: s.z, dir: s.dir }); save.lamp = s.lamp !== false; if (Array.isArray(s.shelf)) save.shelf = Array.from({ length: SHELF }, (_, i) => (g.goods[s.shelf[i]] ? s.shelf[i] : null)); }
  } catch (_) { /* 처음 상태로 */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* 저장 불가 시 이번 판에만 */ } };

  // ───────── 바깥 텐트 ─────────
  block = g.addObstacle(save.x, save.z, 1.9);
  let grow = 1;
  function place() {
    const s = grow < 1 ? 1 - Math.cos(grow * 4.7) * (1 - grow) : 1, fx = save.x + Math.sin(save.dir) * 1.5, fz = save.z + Math.cos(save.dir) * 1.5;
    g.mesh.set(save.x, save.z, save.dir, s, save.lamp); g.setGlow(fx, g.heightAt(fx, fz) + (save.lamp ? 0.8 : -90), fz);
  }
  function canPitch(x, z) {
    if (seaEdge(x, z) < 25) return false;
    let lo = 99, hi = -99; for (let i = 0; i < 9; i += 1) { const a = i / 8 * 6.283, r = i === 8 ? 0 : 2.1, h = g.heightAt(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (lo < g.waterY + 0.3 || hi - lo > 1.7 || g.keepOut.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return false;
    const old = block && { x: block.x }; if (old) block.x += 9999; // 지금 텐트는 치울 것이므로 막는 것으로 치지 않는다
    const c = g.collide(x, z, 1.9); if (old) block.x = old.x; return c.x === x && c.z === z;
  }
  function pitch() {
    if (inside || busy) return false;
    for (const d of [3.5, 4.2, 5]) for (const a of [0, 0.35, -0.35, 0.7, -0.7]) {
      const yaw = player.yaw + a, x = player.x - Math.sin(yaw) * d, z = player.z - Math.cos(yaw) * d; if (!canPitch(x, z)) continue;
      Object.assign(save, { x, z, dir: yaw }); g.moveObstacle(block, x, z); store(); grow = g.calm ? 1 : 0; place(); sound.tent('cloth'); toast('텐트를 쳤어요. 창밖은 이쪽 풍경이에요'); return true;
    }
    toast('여기는 좁거나 기울었어요. 조금 넓은 곳에서 쳐 봐요'); return false;
  }
  const front = () => ({ x: save.x + Math.sin(save.dir) * 3.1, z: save.z + Math.cos(save.dir) * 3.1 });
  const nearDoor = () => Math.hypot(player.x - save.x, player.z - save.z) < 3.4;

  // ───────── 실내 그림 ─────────
  const line = 'rgba(110,72,52,.5)';
  const pen = (ctx, w = 4) => { ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = line; return (fill, d) => { ctx.beginPath(); d(); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }; };
  const cloth = makeTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#fdeed6'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#f7cfc2'; ctx.fillRect(w * .30, 0, w * .2, h); ctx.fillRect(w * .80, 0, w * .2, h);
    ctx.strokeStyle = 'rgba(170,115,90,.28)'; ctx.lineWidth = 3; ctx.setLineDash([13, 9]); for (const x of [.30, .50, .80, .998]) { ctx.beginPath(); ctx.moveTo(w * x, 0); ctx.lineTo(w * x, h); ctx.stroke(); }
    ctx.setLineDash([]); for (let i = 0; i < 26; i += 1) { ctx.fillStyle = `rgba(${i % 2 ? '255,255,255' : '190,130,100'},.05)`; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 60, 24, Math.random() * 3, 0, 7); ctx.fill(); }
  });
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
  const plank = makeTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9b48c'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i += 1) { ctx.fillStyle = ['#dcb891', '#d3ab82', '#e0bf99'][i % 3]; ctx.fillRect(i * 64, 0, 62, h); ctx.fillStyle = 'rgba(120,78,52,.28)'; ctx.fillRect(i * 64 + 61, 0, 3, h); ctx.strokeStyle = 'rgba(140,95,65,.16)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k += 1) { const x = i * 64 + 14 + k * 16; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 6, h * .3, x - 6, h * .6, x, h); ctx.stroke(); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(2, 2);
  const rug = makeTexture(512, 512, (ctx, w) => {
    const c = w / 2; for (const [r, col] of [[250, '#f3b9ae'], [228, '#fff1d8'], [196, '#a9d3c4'], [150, '#fff1d8'], [128, '#f6d48e'], [84, '#fff1d8'], [58, '#f3b9ae']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ef9a94'; for (let i = 0; i < 16; i += 1) { const a = i / 16 * 6.283; ctx.beginPath(); ctx.arc(c + Math.cos(a) * 212, c + Math.sin(a) * 212, 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff1d8'; for (let i = 0; i < 12; i += 1) { const a = i / 12 * 6.283; ctx.beginPath(); ctx.ellipse(c + Math.cos(a) * 173, c + Math.sin(a) * 173, 15, 7, a, 0, 7); ctx.fill(); }
  });
  const bedTex = (asleep) => makeTexture(768, 384, (ctx, w, h) => {
    const s = pen(ctx, 5);
    s('#c99a70', () => ctx.roundRect(16, h * .70, w - 32, h * .24, 20)); s('#fff6e6', () => ctx.roundRect(24, h * .56, w - 48, h * .26, 34));
    s('#fffaf0', () => ctx.roundRect(w * .68, h * .36, w * .27, h * .27, 46)); ctx.fillStyle = 'rgba(243,185,174,.5)'; for (const x of [.74, .81, .88]) { ctx.beginPath(); ctx.arc(w * x, h * .57, 6, 0, 7); ctx.fill(); }
    if (asleep) { // 고개를 이쪽으로 돌리고 잠든 얼굴
      ctx.save(); ctx.translate(w * .755, h * .39); ctx.scale(1.09, 1.07); drawNap(ctx, g.looks.body); ctx.restore(); pen(ctx, 5);
    }
    const top = asleep ? .30 : .47;
    const quilt = () => { ctx.moveTo(26, h * .80); ctx.quadraticCurveTo(16, h * (top + .1), w * .14, h * (top + .05)); ctx.quadraticCurveTo(w * .4, h * (top - .04), w * .66, h * (asleep ? .52 : top + .02)); ctx.quadraticCurveTo(w * .73, h * .60, w * .70, h * .82); ctx.quadraticCurveTo(w * .4, h * .87, 26, h * .80); };
    s('#a9d3c4', quilt); ctx.save(); ctx.beginPath(); quilt(); ctx.clip();
    const cols = ['#f3b9ae', '#fff1d8', '#a9d3c4', '#f6d48e', '#c9b7e4']; for (let i = 0; i < 8; i += 1) for (let j = 0; j < 5; j += 1) { ctx.fillStyle = cols[(i * 2 + j * 3) % 5]; ctx.fillRect(i * 76 - 10 + j * 5, h * .24 + j * 54, 73, 51); }
    ctx.fillStyle = 'rgba(120,80,90,.10)'; ctx.fillRect(0, h * .70, w, h * .2); ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.ellipse(w * .69, h * .70, 26, h * .24, .05, 0, 7); ctx.fill(); ctx.restore(); pen(ctx, 5); ctx.beginPath(); quilt(); ctx.stroke();
  });
  const bedPic = [bedTex(false), bedTex(true)]; let slept = String(g.looks.body);
  const tableTex = makeTexture(448, 320, (ctx, w, h) => {
    const s = pen(ctx, 5); for (const x of [.24, .76]) s('#b28664', () => ctx.roundRect(w * x - 13, h * .62, 26, h * .33, 10)); s('#cf9f74', () => ctx.ellipse(w * .5, h * .66, w * .44, h * .13, 0, 0, 7)); s('#e6c096', () => ctx.ellipse(w * .5, h * .61, w * .44, h * .13, 0, 0, 7));
    ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.ellipse(w * .47, h * .61, w * .27, h * .075, 0, 0, 7); ctx.fill();
    s('#f3b9ae', () => { ctx.moveTo(w * .26, h * .46); ctx.quadraticCurveTo(w * .15, h * .44, w * .17, h * .34); ctx.lineTo(w * .205, h * .33); ctx.quadraticCurveTo(w * .21, h * .4, w * .3, h * .40); }); // 주둥이
    ctx.lineWidth = 11; ctx.strokeStyle = '#e59c90'; ctx.beginPath(); ctx.arc(w * .50, h * .45, 25, -1.2, 1.3); ctx.stroke(); pen(ctx, 5);
    s('#f3b9ae', () => ctx.ellipse(w * .38, h * .46, w * .125, h * .14, 0, 0, 7)); s('#fff1d8', () => ctx.ellipse(w * .38, h * .335, w * .07, h * .03, 0, 0, 7)); s('#ef9a94', () => ctx.arc(w * .38, h * .295, 9, 0, 7)); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(w * .335, h * .43, 8, 17, .3, 0, 7); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#8dc0b0'; ctx.beginPath(); ctx.arc(w * .765, h * .54, 13, -1.3, 1.3); ctx.stroke(); pen(ctx, 5); s('#a9d3c4', () => { ctx.moveTo(w * .62, h * .47); ctx.lineTo(w * .76, h * .47); ctx.quadraticCurveTo(w * .755, h * .63, w * .69, h * .63); ctx.quadraticCurveTo(w * .625, h * .63, w * .62, h * .47); }); ctx.fillStyle = '#c98757'; ctx.beginPath(); ctx.ellipse(w * .69, h * .475, w * .06, 6, 0, 0, 7); ctx.fill();
  });
  const cushionTex = makeTexture(256, 128, (ctx, w, h) => { const s = pen(ctx, 5); s('#f6d48e', () => ctx.ellipse(w / 2, h * .62, w * .45, h * .31, 0, 0, 7)); s('#fbe6b4', () => ctx.ellipse(w / 2, h * .50, w * .41, h * .24, 0, 0, 7)); ctx.fillStyle = '#ef9a94'; ctx.beginPath(); ctx.arc(w / 2, h * .5, 8, 0, 7); ctx.fill(); });
  const cabinetTex = makeTexture(1024, 256, (ctx, w, h) => {
    const s = pen(ctx, 6); s('#cf9f74', () => ctx.roundRect(24, h * .16, w - 48, h * .80, 18)); s('#e6c096', () => ctx.roundRect(8, h * .06, w - 16, h * .17, 16));
    for (const [i, x] of [.045, .355, .665].entries()) { s('#dcae82', () => ctx.roundRect(w * x, h * .33, w * .29, h * .52, 14)); if (i === 1) { ctx.fillStyle = '#9b6f50'; ctx.fillRect(w * .37, h * .38, w * .26, h * .42); const cs = ['#ef9a94', '#a9d3c4', '#f6d48e', '#c9b7e4', '#fff1d8', '#93bdf7', '#f3b9ae']; let bx = w * .378; for (let k = 0; k < 11; k += 1) { const bw = 17 + (k * 7) % 9, bh = h * (.30 + (k * 5 % 4) * .03); ctx.fillStyle = cs[k % 7]; ctx.fillRect(bx, h * .80 - bh, bw, bh); bx += bw + 2; } } else { ctx.fillStyle = '#fff1d8'; ctx.beginPath(); ctx.arc(w * (x + .145), h * .59, 11, 0, 7); ctx.fill(); ctx.stroke(); } }
  });
  const lampTex = (lit) => makeTexture(128, 256, (ctx, w, h) => { const s = pen(ctx, 5); ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h * .36); ctx.stroke(); ctx.beginPath(); ctx.arc(w / 2, h * .44, 26, Math.PI, 0); ctx.stroke(); s('#c98f63', () => ctx.roundRect(w * .26, h * .47, w * .48, h * .08, 8)); s(lit ? '#fff3c4' : '#d8cdbd', () => ctx.roundRect(w * .22, h * .55, w * .56, h * .29, 22)); if (lit) { ctx.fillStyle = '#ffc46b'; ctx.beginPath(); ctx.ellipse(w / 2, h * .72, 11, 22, 0, 0, 7); ctx.fill(); } s('#c98f63', () => ctx.roundRect(w * .26, h * .83, w * .48, h * .08, 8)); });
  const lampPic = [lampTex(false), lampTex(true)];
  const soft = makeTexture(128, 128, (ctx) => { const q = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = q; ctx.fillRect(0, 0, 128, 128); });
  const flags = makeTexture(1024, 128, (ctx, w) => { const y = (x) => 14 + Math.sin(x / w * Math.PI) * 44; ctx.strokeStyle = '#b28664'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y(x)); ctx.stroke(); const cs = ['#f3a6a0', '#fbe08e', '#a6d4c4', '#c9b7e4']; for (let i = 0; i < 17; i += 1) { const x = 34 + i * 60; ctx.fillStyle = cs[i % 4]; ctx.beginPath(); ctx.moveTo(x - 21, y(x - 21)); ctx.lineTo(x + 21, y(x + 21)); ctx.lineTo(x, y(x) + 42); ctx.fill(); } });
  const noteTex = makeTexture(96, 128, (ctx, w, h) => { const s = pen(ctx, 3); s('#fffaf0', () => ctx.rect(8, 16, w - 16, h - 24)); ctx.strokeStyle = 'rgba(140,105,90,.45)'; for (const y of [44, 60, 76, 92]) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(w - (y === 92 ? 44 : 20), y); ctx.stroke(); } ctx.fillStyle = '#ef9a94'; ctx.beginPath(); ctx.arc(w / 2, 17, 8, 0, 7); ctx.fill(); });
  const plantTex = makeTexture(192, 288, (ctx, w, h) => { const s = pen(ctx, 4); for (const [a, l, c] of [[-.75, .50, '#7fb58c'], [.75, .50, '#7fb58c'], [-.38, .60, '#93c79a'], [.38, .60, '#93c79a'], [0, .66, '#a9d6a4']]) { const x = w / 2 + Math.sin(a) * h * l, y = h * .68 - Math.cos(a) * h * l; s(c, () => { ctx.moveTo(w / 2, h * .7); ctx.quadraticCurveTo((w / 2 + x) / 2 - 24, (h * .7 + y) / 2, x, y); ctx.quadraticCurveTo((w / 2 + x) / 2 + 24, (h * .7 + y) / 2, w / 2, h * .7); }); } s('#f6d48e', () => { ctx.moveTo(w * .26, h * .66); ctx.lineTo(w * .74, h * .66); ctx.lineTo(w * .67, h * .97); ctx.lineTo(w * .33, h * .97); }); });
  const paneTex = makeTexture(1024, 640, (ctx, w, h) => { // 창틀: 말아 올린 천과 테두리
    ctx.lineWidth = 34; ctx.strokeStyle = '#fff3dd'; ctx.beginPath(); ctx.roundRect(26, 40, w - 52, h - 66, 70); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(170,115,90,.5)'; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.roundRect(26, 40, w - 52, h - 66, 70); ctx.stroke(); ctx.setLineDash([]);
    const s = pen(ctx, 5); s('#f7cfc2', () => ctx.roundRect(10, 8, w - 20, 70, 35)); ctx.beginPath(); ctx.moveTo(40, 52); ctx.lineTo(w - 40, 52); ctx.stroke(); for (const x of [.2, .8]) s('#ef9a94', () => ctx.roundRect(w * x - 9, 4, 18, 80, 8));
  });
  //  장식: 꽃은 유리병에, 물고기는 어항에, 나머지는 그대로
  const deco = {};
  const decoTex = (type) => deco[type] ||= makeTexture(192, 224, (ctx, w, h) => {
    const s = pen(ctx, 4), im = g.pictureOf(type), fish = g.isFish(type);
    if (fish) {
      const bowl = () => { ctx.moveTo(w * .26, h * .42); ctx.bezierCurveTo(-w * .02, h * .55, w * .06, h * .97, w * .34, h * .97); ctx.lineTo(w * .66, h * .97); ctx.bezierCurveTo(w * .94, h * .97, w * 1.02, h * .55, w * .74, h * .42); };
      s('#e6f5f3', bowl); ctx.save(); ctx.beginPath(); bowl(); ctx.clip(); ctx.fillStyle = '#b5dfe6'; ctx.fillRect(0, h * .54, w, h); ctx.fillStyle = '#f3e3b8'; ctx.fillRect(0, h * .90, w, h); const k = w * .74 / im.width; ctx.drawImage(im, w * .13, h * .72 - im.height * k / 2, im.width * k, im.height * k); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(w * .2, h * .66, 6, 20, .4, 0, 7); ctx.fill(); ctx.restore(); ctx.beginPath(); bowl(); ctx.stroke(); s('#f4fbf8', () => ctx.ellipse(w / 2, h * .42, w * .25, 8, 0, 0, 7));
    } else {
      const flower = type.startsWith('flower'), box = flower ? [w * .10, h * .02, w * .8, h * .78] : [w * .06, h * .14, w * .88, h * .84], k = Math.min(box[2] / im.width, box[3] / im.height);
      ctx.drawImage(im, box[0] + (box[2] - im.width * k) / 2, box[1] + box[3] - im.height * k, im.width * k, im.height * k);
      if (flower) { s('#d6ece8', () => ctx.roundRect(w * .33, h * .62, w * .34, h * .35, 16)); ctx.fillStyle = '#a5d3dc'; ctx.fillRect(w * .355, h * .76, w * .29, h * .18); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(w * .39, h * .66, 6, h * .25); }
    }
  });

  // ───────── 실내 장면 ─────────
  const room = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, 0.1, 40); room.background = new THREE.Color(0x3a2a2a);
  const air = new THREE.HemisphereLight(0xffffff, 0xd8b090, 1.6), bulb = new THREE.PointLight(0xffcb94, 0, 16, 0.7), fill = new THREE.DirectionalLight(0xffdcb4, 0); bulb.position.set(0, 1.95, 0.9); fill.position.set(0, 2, 6); room.add(air, bulb, fill);
  const half = [[3.75, 0], [3.7, 0.7], [3.25, 1.65], [2.15, 2.6], [0.9, 3.2], [0, 3.42]], curve = new THREE.CatmullRomCurve3([...half.map(([x, y]) => new THREE.Vector3(x, y, 0)), ...half.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector3(-x, y, 0))]).getPoints(40);
  const Z0 = -3, Z1 = 8;
  {
    const geo = new THREE.BufferGeometry(), p = [], uv = [], ix = [], M = 12;
    curve.forEach((c, i) => { for (let j = 0; j <= M; j += 1) { const z = Z0 + (Z1 - Z0) * j / M; p.push(c.x, c.y, z); uv.push(z / 2.4, i / 40 * 4); } });
    for (let i = 0; i < 40; i += 1) for (let j = 0; j < M; j += 1) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    room.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: cloth, side: THREE.DoubleSide })));
    const back = new THREE.Shape(curve.map((c) => new THREE.Vector2(c.x, c.y))), hole = new THREE.Path(), [x0, y0, x1, y1] = [-1.3, 1.12, 1.3, 2.52]; hole.moveTo(x0, y0); hole.lineTo(x0, y1); hole.lineTo(x1, y1); hole.lineTo(x1, y0); hole.closePath(); back.holes.push(hole);
    const bg = new THREE.ShapeGeometry(back), bp = bg.attributes.position, bu = bg.attributes.uv; for (let i = 0; i < bp.count; i += 1) bu.setXY(i, bp.getX(i) / 2.4 + 0.1, bp.getY(i) / 2.4);
    const bm = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ map: cloth, side: THREE.DoubleSide })); bm.position.z = Z0; room.add(bm);
  }
  const flatMesh = (tex, w, d, x, z, y, opt = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex, ...opt })); m.position.set(x, y, z); room.add(m); return m; };
  flatMesh(plank, 7.6, 11, 0, 2.5, 0); flatMesh(rug, 3.5, 2.7, 0, 0.35, 0.012, { alphaTest: 0.5 });
  const mat = flatMesh(makeTexture(256, 128, (ctx, w, h) => { pen(ctx, 6)('#b7c99a', () => ctx.roundRect(6, 6, w - 12, h - 12, 26)); ctx.strokeStyle = '#fff1d8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(22, 20, w - 44, h - 40, 16); ctx.stroke(); }), 1.5, 0.6, 0, 2.5, 0.014, { alphaTest: 0.5 }); mat.renderOrder = 0;
  const shadow = (x, z, w, d, a = 0.22) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x5a3524, transparent: true, opacity: a, depthWrite: false })); m.position.set(x, 0.02, z); room.add(m); return m; };
  const card = (tex, x, y, z, h, w = h * tex.image.width / tex.image.height) => {
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), n = geo.attributes.normal; for (let i = 0; i < n.count; i += 1) n.setXYZ(i, 0, 0.93, 0.36);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, 1); room.add(m); return m;
  };
  // 창밖
  const pane = new THREE.WebGLRenderTarget(832, 448, { type: THREE.HalfFloatType, samples: 4 }), outCam = new THREE.PerspectiveCamera(42, 2.6 / 1.4, 0.1, 700); outCam.rotation.order = 'YXZ';
  const view = new THREE.Mesh(new THREE.PlaneGeometry(2.64, 1.44), new THREE.MeshBasicMaterial({ map: pane.texture })); view.position.set(0, 1.82, Z0 - 0.02); room.add(view);
  card(paneTex, 0, 1.02, Z0 + 0.04, 1.66, 2.86);
  card(flags, 0, 2.42, Z0 + 0.5, 0.5, 4.3);
  card(cabinetTex, 0, 0, -2.55, 0.68, 2.72); shadow(0, -2.4, 3.2, 0.8);
  const bed = card(bedPic[0], 2.25, 0, -1.1, 1.3); shadow(2.25, -1.0, 3.2, 0.9);
  card(tableTex, -2.25, 0, -0.95, 1.12); shadow(-2.25, -0.9, 1.9, 0.7); card(cushionTex, -1.45, 0, -0.42, 0.3); card(plantTex, -1.72, 0, -2.45, 1.05); shadow(-1.72, -2.4, 0.9, 0.4);
  //  꾸미기 거울: 집이 없는 사람도 텐트에서 머리와 옷을 바꾼다
  card(makeTexture(256, 384, (ctx, w, h) => {
    const s = pen(ctx, 5); for (const k of [-1, 1]) s('#c99a70', () => { ctx.moveTo(w / 2 + k * 50, h * .7); ctx.lineTo(w / 2 + k * 84, h * .97); ctx.lineTo(w / 2 + k * 64, h * .97); ctx.lineTo(w / 2 + k * 30, h * .7); });
    s('#e2b98c', () => ctx.ellipse(w / 2, h * .44, 88, 152, 0, 0, 7)); s('#d8eef4', () => ctx.ellipse(w / 2, h * .44, 70, 133, 0, 0, 7)); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 11; ctx.lineCap = 'round'; for (const [x, y, l] of [[-34, -40, 58], [-12, -46, 34]]) { ctx.beginPath(); ctx.moveTo(w / 2 + x, h * .44 + y + l); ctx.lineTo(w / 2 + x + l * .5, h * .44 + y); ctx.stroke(); }
    pen(ctx, 5); for (const [a, c] of [[-2.1, '#f3adbd'], [-1.83, '#fffaf0'], [-1.57, '#f6d27a'], [-1.31, '#fffaf0'], [-1.04, '#f3adbd']]) s(c, () => ctx.arc(w / 2 + Math.cos(a) * 82, h * .44 + Math.sin(a) * 146, 13, 0, 7));
  }), -2.6, 0, 0.82, 1.35); shadow(-2.6, 0.86, 1.1, 0.4);
  const lamp = card(lampPic[1], 0, 2.32, 0.9, 0.95), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffb866, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.set(0, 2.6, 0.95); halo.scale.set(2, 2, 1); room.add(halo);
  const beam = flatMesh(soft, 3.4, 3.4, 0, -0.5, 0.03, { transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }); beam.material = new THREE.MeshBasicMaterial({ map: soft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const notes = Array.from({ length: 10 }, (_, i) => { const side = i < 5 ? -1 : 1, k = i % 5, m = card(noteTex, side * (1.62 + (k % 3) * 0.36), 1.5 - Math.floor(k / 3) * 0.46 - (k % 3) * 0.13, Z0 + 0.06, 0.4); m.rotation.z = ((i * 37) % 11 - 5) * 0.02; m.visible = false; return m; });
  const shown = Array.from({ length: SHELF }, (_, i) => { const m = card(lampPic[0], -1.1 + i * 0.44, 0.63, -2.5 + 0.02, 0.5, 0.43); m.visible = false; return m; });
  //  산책에서 찍은 사진: 깃발 줄 양 끝에 집게로 건다
  const photos = [-1, 1].map((side) => { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 336; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const m = card(tex, side * 1.78, 1.9, Z0 + 0.62, 0.68, 0.78); m.rotation.z = side * -0.05; m.visible = false; return { cv, tex, m, u: '' }; });
  function hangPhotos() {
    const list = g.photos?.() || []; photos.forEach((q, i) => {
      const u = list[i]?.u || ''; if (q.u === u) return; q.u = u; q.m.visible = false; if (!u) return; const im = new Image(); im.onload = () => {
        if (q.u !== u) return; const c = q.cv.getContext('2d'); c.clearRect(0, 0, 384, 336); c.lineWidth = 7; c.strokeStyle = '#6b4030'; c.fillStyle = '#fffaf1'; c.beginPath(); c.roundRect(12, 34, 360, 292, 10); c.fill(); c.stroke(); c.drawImage(im, 32, 54, 320, 200); c.lineWidth = 3; c.strokeRect(32, 54, 320, 200); c.fillStyle = '#6b4030'; c.font = '30px sans-serif'; c.textAlign = 'center'; c.font = `30px ${getComputedStyle(document.body).fontFamily}`; c.fillText(list[i].c, 192, 300); c.lineWidth = 6; c.fillStyle = '#e0a868'; c.beginPath(); c.roundRect(178, 4, 28, 62, 7); c.fill(); c.stroke(); q.tex.needsUpdate = true; q.m.visible = true;
      }; im.src = u;
    });
  }
  const steam = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); room.add(s); return s; });
  const meMesh = card(g.looks.back, 0, 0, 1.6, ME), meShade = shadow(0, 1.6, 0.95, 0.42, 0.3);
  // 함께 온 몽실이
  const palMesh = card(lampPic[0], 0, 0, 0.6, 0.8, 0.93), palShade = shadow(0, 0.6, 0.9, 0.4, 0.26), pal = { x: 0.9, z: 0.9, hop: 0, react: 0, at: 0 }; palMesh.visible = palShade.visible = false;
  function petGuest() { const q = g.guest(); if (!q || !inside || sleep) return false; pal.react = 1.6; q.emote('heart', pal.x, 0.8, pal.z + 0.1, 3, room, 0.8); sound.mong('happy'); return true; }
  function guestStep(dt, t) {
    const q = g.guest(), tex = q?.tex('normal'); palMesh.visible = palShade.visible = !!tex; if (!tex) return;
    const [gx, gz] = doing === 'bed' || sleep ? [0.35, -0.55] : doing === 'tea' ? [-0.45, -0.15] : Math.hypot(me.x - pal.x, me.z - pal.z) > 1.7 ? [me.x + (me.x > 0 ? -0.95 : 0.95), Math.min(1.7, me.z + 0.1)] : [pal.x, pal.z];
    const d = Math.hypot(gx - pal.x, gz - pal.z), mv = d > 0.12 && pal.react <= 0; if (mv) { const s = Math.min(d, dt * Math.min(2.6, 0.8 + d * 1.6)); pal.flip = gx > pal.x ? -1 : 1; pal.x += (gx - pal.x) / d * s; pal.z += (gz - pal.z) / d * s; pal.hop += dt * 7; } else pal.hop = 0;
    pal.react -= dt; let p = 'normal'; if (pal.react > 0) p = 'pet'; else if (mv) p = 'walk'; else if (sleep || doing === 'bed') { p = 'sleep'; if (t > pal.at) { pal.at = t + 2.6; q.emote('zzz', pal.x, 0.75, pal.z + 0.1, 1, room, 0.8); } } else if (doing === 'tea') p = 'pet'; else if (t % 3.7 < 0.14) p = 'blink';
    palMesh.material.map = q.tex(p) || tex; const h = Math.abs(Math.sin(pal.hop)) * (g.calm ? 0.3 : 1), b = Math.sin(t * (p === 'sleep' ? 1.2 : 2)) * 0.012; palMesh.position.set(pal.x, h * 0.14, pal.z); palMesh.scale.set(0.93 * (1 - b) * (pal.flip || 1), 0.8 * (1 + b + (h ? (h - 0.35) * 0.1 : 0)), 1); palShade.position.set(pal.x, 0.024, pal.z - 0.02);
  }
  const nearPal = () => palMesh.visible && !doing && Math.hypot(me.x - pal.x, me.z - pal.z) < 1.25;
  function dress() { hangPhotos(); save.shelf.forEach((type, i) => { shown[i].visible = !!type; if (type) { shown[i].material.map = decoTex(type); } }); const n = g.letters().length; notes.forEach((m, i) => { m.visible = i < n; }); lamp.material.map = lampPic[save.lamp ? 1 : 0]; }

  // ───────── 드나들기·행동 ─────────
  const me = { x: 0, z: 1.6, vx: 0, vz: 0, bob: 0, look: 'back', flip: 1 };
  let inside = false, busy = false, doing = null, sleep = null, ox = 0, oy = 0, sx = 0, sy = 0, teaAt = 0, lampK = save.lamp ? 1 : 0;
  const veil = g.el('veil'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function swap(fn) { busy = true; veil.classList.add('on'); sound.tent('zip'); await wait(420); fn(); await wait(120); veil.classList.remove('on'); busy = false; }
  async function enter() { if (inside || busy) return false; await swap(() => { g.beforeEnter(); inside = true; doing = null; sleep = null; Object.assign(pal, { x: 1, z: 1.3, react: 0 }); Object.assign(me, { x: 0, z: 1.2, vx: 0, vz: 0, look: 'back' }); ox = oy = sx = sy = 0; dress(); sound.indoor(true); g.changed(true); }); return true; }
  async function leave() { if (!inside || busy) return false; await swap(() => { stand(); inside = false; sound.indoor(false); player.yaw = save.dir + Math.PI; player.pitch = -0.12; g.changed(false); }); return true; }
  function stand() { if (sleep) return; doing = null; }
  function lie() { doing = 'bed'; Object.assign(me, { x: 1.55, z: -0.2, vx: 0, vz: 0, look: 'back' }); sound.tent('cloth'); }
  function tea() { doing = 'tea'; Object.assign(me, { x: -1.45, z: -0.4, vx: 0, vz: 0 }); sound.tent('pour'); teaAt = 0; }
  function light() { save.lamp = !save.lamp; store(); dress(); place(); sound.tent('click'); return save.lamp; }
  /** 원하는 때까지 잔다. 창밖 하늘이 그때까지 빠르게 흐른다. */
  function sleepTo(code) {
    if (MULTI) { g.toast?.('함께하는 월드의 시간은 모두 같이 흘러요'); return Promise.resolve(false); } const w = WAKE[code]; if (!w || !inside || busy || sleep) return Promise.resolve(false); if (doing !== 'bed') lie();
    let d = (w[1] / 24 - g.day.get() + 2) % 1; if (d < 0.03) d += 1; g.busyNow(); sound.tent('lull');
    return new Promise((done) => { sleep = { from: g.day.get(), d, t: 0, len: 4.5 + d * 4, name: w[0], done }; veil.classList.add('dream'); });
  }
  const nearest = () => SPOTS.map((s) => [s, Math.hypot(s.x - me.x, s.z - me.z)]).filter(([s, d]) => d < s.r || (s.id === 'door' && me.z > 1.95)).sort((a, b) => a[1] - b[1])[0]?.[0];
  function press() {
    if (busy || sleep) return; if (doing) { stand(); return; } const s = nearest(); if (!s) return; g.busyNow();
    if (s.id === 'door') leave(); else if (s.id === 'bed') lie(); else if (s.id === 'tea') tea(); else if (s.id === 'dress') g.openDress(); else g.openShelf();
  }
  const key = (code) => { if (code === 'KeyC' && doing) stand(); return ['KeyC', 'KeyV', 'KeyT', 'Space'].includes(code); };
  /** 지금 자리에서 할 수 있는 일 */
  function menu() {
    if (!inside || busy || sleep) return null; const lamp = ['🏮', save.lamp ? '등불 끄기' : '등불 켜기', () => { light(); }];
    if (doing === 'bed') return { title: '이불 속', left: true, note: MULTI ? '함께하는 월드의 시간은 모두 같이 흘러요' : '언제까지 잘까요?', opts: [...(MULTI ? [] : Object.entries(WAKE)).map(([code, [name]], i) => [['🌅', '☀️', '🌇', '🌙'][i], `${name}까지 자기`, () => sleepTo(code)]), ['💭', '그냥 누워 있기', () => {}], lamp, ['🧦', '일어나기', stand]] };
    if (doing) return { title: '일어나기', note: '', quick: stand, opts: [] };
    const s = nearest(), go = s && [{ dress: '🪞', shelf: '🖼️', bed: '🛏️', tea: '🍵', door: '🌿' }[s.id], s.text.replace('E · ', ''), press], pet = nearPal() && ['💗', '쓰다듬기', petGuest];
    if (go && !pet) return { title: go[1], note: '', quick: press, opts: [] }; if (!go && !pet) return { title: '', note: '', quick: lamp[2], opts: [] };
    return { title: g.guest()?.name || '텐트', note: '', opts: [pet, go, lamp].filter(Boolean) };
  }
  const solid = [[-3.4, -1.45, -9, -0.62], [0.95, 9, -9, -0.75], [-1.5, 1.5, -9, -2.1], [-3.4, -2.2, 0.6, 1.05]]; // x0,x1,z0,z1
  const open = (x, z) => Math.abs(x) < 3.05 && z > -2.6 && z < 2.7 && !solid.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const tmp = new THREE.Color(), warm = new THREE.Color(0xffb066);
  function step(dt, t, mx, mz) {
    const go = Math.hypot(mx, mz), s = go && !sleep && !busy ? 2.7 / go : 0; if (go && doing && !sleep) stand();
    const e = 1 - Math.exp(-dt * 8); me.vx += (mx * s - me.vx) * e; me.vz += (mz * s - me.vz) * e; const sp = Math.hypot(me.vx, me.vz), moving = sp > 0.2 && !doing;
    if (moving) {
      const nx = me.x + me.vx * dt, nz = me.z + me.vz * dt; if (open(nx, me.z)) me.x = nx; if (open(me.x, nz)) me.z = nz;
      if (Math.abs(me.vx) > 0.4) me.flip = me.vx < 0 ? 1 : -1; me.look = me.vz > 0.5 ? 'front' : me.vz < -0.3 ? 'back' : me.look;
      const b = Math.floor(me.bob / Math.PI); me.bob += dt * (2 + sp * 1.7); if (Math.floor(me.bob / Math.PI) !== b) sound.footstep(false); g.busyNow();
    }
    if (sleep) {
      const q = sleep; q.t += dt; const k = Math.min(1, q.t / q.len), m = k * k * (3 - 2 * k); g.day.set((q.from + q.d * m) % 1);
      if (k >= 1) { sleep = null; veil.classList.remove('dream'); stand(); Object.assign(me, { x: 1.55, z: 0, look: 'front' }); sound.chime(false); toast({ 새벽: '잘 잤어요. 하늘이 밝아 와요', 한낮: '푹 잤어요. 햇살이 가득해요', 노을: '달게 잤어요. 노을이 예뻐요', 밤: '개운해요. 별이 가득한 밤이에요' }[q.name], 4200); g.busyNow(); q.done(true); }
    }
    if (doing === 'tea' && t > teaAt) { toast(TEA[Math.floor(Math.random() * TEA.length)], 4600); teaAt = t + 16; }
    // 주인공
    const lying = doing === 'bed'; if (lying && slept !== String(g.looks.body)) { slept = String(g.looks.body); bedPic[1].dispose(); bedPic[1] = bedTex(true); } bed.material.map = bedPic[lying ? 1 : 0]; const breath = 1 + Math.sin(t * (sleep ? 1.1 : 1.7)) * (moving ? 0 : 0.01); bed.scale.y = 1.3 * (lying ? breath : 1);
    meMesh.visible = !lying; meShade.visible = !lying; meMesh.material.map = doing === 'tea' ? g.looks.sit : g.looks[me.look]; meMesh.position.set(me.x, (moving ? Math.abs(Math.sin(me.bob)) * 0.05 : 0) + (doing === 'tea' ? 0.13 : 0), me.z); meMesh.scale.set(ME * 2 / 3 * (me.flip < 0 ? -1 : 1), ME * breath, 1); meShade.position.set(me.x, 0.025, me.z - 0.03);
    guestStep(dt, t);
    // 김·등불·창빛
    steam.forEach((q, i) => { const k = (t * 0.28 + i / 5) % 1; q.position.set(-1.82 + Math.sin(t * 1.3 + i * 2) * 0.05 * k, 0.66 + k * 0.62, -0.9); q.scale.setScalar(0.10 + k * 0.24); q.material.opacity = (doing === 'tea' ? 0.55 : 0.22) * Math.sin(k * Math.PI); });
    const { tint, sky, day } = g.light(); lampK += ((save.lamp ? 1 : 0) - lampK) * Math.min(1, dt * 7); const dark = 1 - day, fl = g.calm ? 1 : 1 + 0.02 * Math.sin(t * 5.1) + 0.015 * Math.sin(t * 8.7);
    air.color.copy(tint); air.groundColor.copy(tint).lerp(tmp.set(0xd8a988), 0.5); air.intensity = 0.75 + 1.75 * day; bulb.intensity = lampK * fl * (1.0 + 3.0 * dark) * (sleep ? 0.55 : 1); fill.intensity = 0.25 * day + lampK * 1.35 * dark;
    halo.material.opacity = lampK * (0.16 + 0.34 * dark) * fl; beam.material.color.copy(sky); beam.material.opacity = 0.08 + 0.10 * day; room.background.copy(tint).multiplyScalar(0.3); lamp.rotation.z = g.calm ? 0 : Math.sin(t * 0.9) * 0.018;
    lamp.material.emissive.copy(warm); lamp.material.emissiveMap = lamp.material.map; lamp.material.emissiveIntensity = lampK * 0.3;
    // 시선: 마우스로 조금 둘러본다. 누우면 천천히 창 쪽으로 다가간다
    const r = 1 - Math.exp(-dt * 5), rest = doing ? 1 : 0; sx += (ox - sx) * r; sy += (oy - sy) * r; zoom += (rest - zoom) * Math.min(1, dt * 0.9);
    cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1.5 ? 2 * Math.atan(Math.tan(0.401) * 1.5 / cam.aspect) * 57.3 : 46; cam.updateProjectionMatrix();
    const fx = doing === 'bed' ? 0.9 : doing === 'tea' ? -0.95 : me.x * 0.22; focus += (fx - focus) * Math.min(1, dt * 1.6);
    cam.position.set(focus + sx * 1.5, 1.95 + sy * 0.6 - zoom * 0.12, 5.9 - zoom * 1.7); cam.lookAt(focus * 0.8 - sx * 0.6, 1.22 - sy * 0.25, -1.4);
  }
  let zoom = 0, focus = 0;
  function aimOut() { const y = g.heightAt(save.x, save.z), dx = -Math.sin(save.dir), dz = -Math.cos(save.dir), x = save.x + dx * 2.3, z = save.z + dz * 2.3; outCam.position.set(x, Math.max(y, g.heightAt(x, z)) + 1.75, z); outCam.rotation.set(-0.03 + sy * 0.05, save.dir + (cam.position.x - 0) * 0.07, 0); return outCam; }
  function render(renderer, world) { const keep = g.mesh.visible; g.mesh.visible = false; renderer.setRenderTarget(pane); renderer.render(world, outCam); renderer.setRenderTarget(null); g.mesh.visible = keep; renderer.render(room, cam); }
  place(); dress();
  return {
    enter, leave, pitch, canPitch, press, key, menu, step, render, aimOut, front, nearDoor, stand, lie, tea, light, sleepTo, dress, store, petGuest, cam, me, WAKE,
    update(dt) { if (grow < 1) { grow = Math.min(1, grow + dt * 1.6); place(); } },
    look(dx, dy) { if (sleep) return; ox = Math.max(-1, Math.min(1, ox + dx * 0.0016)); oy = Math.max(-1, Math.min(1, oy - dy * 0.0016)); },
    head: () => (doing === 'bed' ? [2.9, 1.35, -1.1] : [me.x, doing === 'tea' ? 1.4 : 1.6, me.z]),
    prompt() { const q = menu(); return q?.title ? `E · ${doing === 'bed' ? '잠자기 · 일어나기' : q.title}` : null; },
    get inside() { return inside; }, get busy() { return busy; }, get doing() { return sleep ? 'sleep' : doing; }, get pos() { return save; }, get shelf() { return save.shelf; },
  };
}
