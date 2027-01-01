// 대저택의 실내: 1층과 2층이 한 덩어리로 이어지고, 가운데 계단을 진짜로 걸어 오르내린다.
//  좌표는 저택 가운데가 (0, 0), 현관이 +z, 1층 바닥이 y=0. 바깥 모양(manor.js)과 크기가 같아 창밖 풍경도 제자리에 있다
import * as THREE from './vendor/three.module.min.js';
import { slab, arch } from './housekit.js?v=230';
import { FURNI } from './furni.js?v=230';
import { ROOMS, hearth, frameOf, doorIn } from './housein.js?v=230';
const PI = Math.PI, H = 3.6 /* 한 층 높이 */, C = 3.4 /* 천장 */, T = 0.12, DOOR = 1.5, DH = 2.4;
export const FLOOR = H, HALF = [12, 8];
const WOOD = 0xe0b182, DARK = 0xc48f62, CREAM = 0xfff6ea, GOLD = 0xf6cf6a;

// ───────── 방 ─────────  f: 층, wall: 벽지, stripe: 줄무늬, dado: 아래 판자, floor: 바닥
export const CHAMBERS = [
  { id: 'hall', name: '🏰 현관 홀', f: 0, x: [-4, 4], z: [-8, 8], wall: 0xfff0d8, stripe: 0xfbe3c0, dado: 0xf6e2c6, floor: 0, lamp: [0, 5.7, 1.6] },
  { id: 'salon', name: '🔥 응접실', f: 0, x: [-12, -4], z: [0, 8], wall: 0xf7d2c4, stripe: 0xf3c4b4, dado: 0xe8b98c, floor: 0xe4b98c, lamp: [-8, 2.75, 4.2] },
  { id: 'dining', name: '🍽️ 식당', f: 0, x: [-12, -4], z: [-8, 0], wall: 0xd3e6cf, stripe: 0xc4dcc0, dado: 0xfff1dc, floor: 0xd9a876, lamp: [-8, 2.75, -4] },
  { id: 'library', name: '📚 서재', f: 0, x: [4, 12], z: [0, 8], wall: 0x9fc0bd, stripe: 0x92b5b2, dado: 0xb98458, floor: 0xc99566, lamp: [8, 2.75, 4.2] },
  { id: 'kitchen', name: '🍲 부엌', f: 0, x: [4, 12], z: [-8, 0], wall: 0xfff3d4, dado: 0xbfe0ea, floor: 1, lamp: [8, 2.75, -4.2] },
  { id: 'landing', name: '🌿 2층 복도', f: 1, x: [-4, 4], z: [-8, 8], wall: 0xfff0d8, stripe: 0xfbe3c0, dado: 0xf6e2c6, floor: 0xe4b98c, lamp: [0, 5.7, 1.6] },
  { id: 'master', name: '🛏️ 큰 침실', f: 1, x: [-12, -4], z: [0, 8], wall: 0xdccff0, stripe: 0xd1c1ea, dado: 0xfff6ea, floor: 0xe4b98c, lamp: [-5.9, 2.75, 4.2] },
  { id: 'guest', name: '🌙 손님방', f: 1, x: [-12, -4], z: [-8, 0], wall: 0xc3dff0, stripe: 0xb5d5ea, dado: 0xe8c79c, floor: 0xd9a876, lamp: [-8.7, 2.75, -4.2] },
  { id: 'office', name: '🗝️ 관리자 집무실', f: 1, x: [4, 12], z: [0, 8], wall: 0xf3dba6, stripe: 0xeccf92, dado: 0xa6724a, floor: 0xb98458, lamp: [8, 2.75, 4.2] },
  { id: 'play', name: '🧸 몽실이 놀이방', f: 1, x: [4, 12], z: [-8, 0], wall: 0xffdce4, stripe: 0xfff3d8, dado: 0xbfe6d8, floor: 0xf0c89c, lamp: [8, 2.75, -4] },
];
//  방과 방 사이의 문: ax 'x'는 x가 일정한 벽
const DOORS = [
  { ax: 'x', f: 0, at: -4, c: 4.5 }, { ax: 'x', f: 0, at: -4, c: -5.5 }, { ax: 'x', f: 0, at: 4, c: 4.5 }, { ax: 'x', f: 0, at: 4, c: -5.5 }, { ax: 'z', f: 0, at: 0, c: -10.6 }, { ax: 'z', f: 0, at: 0, c: 10.6 },
  { ax: 'x', f: 1, at: -4, c: 2 }, { ax: 'x', f: 1, at: -4, c: -5.5 }, { ax: 'x', f: 1, at: 4, c: 2 }, { ax: 'x', f: 1, at: 4, c: -5.5 },
];
const pane = (f, x, z, ry, w = 1.7, h = 1.5) => ({ f, x, z, ry, w, h, y: 1.86 + f * H, out: [x, z] });
export const PANES = [0, 1].flatMap((f) => [...[-8.9, -5.9, 5.9, 8.9].map((x) => pane(f, x, 8, PI)), ...[-9.7, -6.3, 6.3, 9.7].map((x) => pane(f, x, -8, 0)), pane(f, 0, -8, 0, 2.2), ...[3, -4].flatMap((z) => [pane(f, -12, z, PI / 2, 1.9), pane(f, 12, z, -PI / 2, 1.9)])])
  .concat([pane(0, -2.6, 8, PI, 1.0), pane(0, 2.6, 8, PI, 1.0), pane(1, 0, 8, PI, 2.8, 1.9)]);

// ───────── 걸어 다닐 수 있는 곳 ─────────
const VOID = { x: 2.6, z: [-3, 6] }, stair = (z) => Math.min(1, Math.max(0, (3 - z) / 6)) * H, IN = 0.36;
const within = (R, x, z, k) => x > R.x[0] + k && x < R.x[1] - k && z > R.z[0] + k && z < R.z[1] - k;
const through = (f, x, z, wide, deep) => DOORS.some((d) => d.f === f && Math.abs((d.ax === 'x' ? z : x) - d.c) < wide && Math.abs((d.ax === 'x' ? x : z) - d.at) < deep);
const onStair = (x, z, y) => Math.abs(x) < 1.0 && z >= -3.36 && z <= 3.12 && Math.abs(y - stair(z)) < 0.6;
function level(x, z, y) { return onStair(x, z, y) ? stair(z) : y > H / 2 ? H : 0; }
function open(x, z, y = 0) {
  if (onStair(x, z, y)) return true; const f = y > H / 2 ? 1 : 0; if (Math.abs(y - f * H) > 0.5) return false;
  if (!CHAMBERS.some((R) => R.f === f && within(R, x, z, IN)) && !through(f, x, z, DOOR / 2 - 0.3, 0.6)) return false;
  return f ? !(Math.abs(x) < VOID.x + 0.3 && z > VOID.z[0] - 0.3 && z < VOID.z[1] + 0.3) : !(Math.abs(x) < 1.65 && z > -3.35 && z < 3.05);
}
function air(x, y, z) {
  if (Math.abs(x) < 3.75 && Math.abs(x) < VOID.x - 0.1 && z > VOID.z[0] + 0.1 && z < VOID.z[1] - 0.1) return y > 0.2 && y < 6.75 && !(Math.abs(x) < 1.4 && z < 3.1 && z > -3.1 && y < stair(z) + 0.28);
  const f = y > H - 0.1 ? 1 : 0, h = y - f * H; if (h < 0.2 || h > 3.15) return false; if (!f && Math.abs(x) < 1.6 && z > -3.3 && z < 3.1) return false;
  return CHAMBERS.some((R) => R.f === f && within(R, x, z, 0.26)) || (h < 2.2 && through(f, x, z, DOOR / 2 - 0.12, 0.5));
}
const zone = (x, z, y) => CHAMBERS.find((R) => R.f === (y > H / 2 ? 1 : 0) && x >= R.x[0] && x <= R.x[1] && z >= R.z[0] && z <= R.z[1]) || CHAMBERS[0];

// ───────── 보이는 방만 그리기 ─────────
//  조각마다 닿아 있는 방들을 비트로 적어 두고(split), 눈이 있는 방에서 문을 지나 보이는 방만 켠다(see). 홀과 2층 복도는 트여 있어 늘 함께다
const BIT = Object.fromEntries(CHAMBERS.map((R, i) => [R.id, 1 << i])), OPEN = BIT.hall | BIT.landing, WIDE = [-1, -1, 1, 1];
const touch = (x0, y0, z0, x1, y1, z1) => { let m = 0; CHAMBERS.forEach((R, i) => { const lo = R.f ? H - 0.35 : -9, hi = R.f ? 99 : H + 0.05; if (x1 > R.x[0] - 0.2 && x0 < R.x[1] + 0.2 && z1 > R.z[0] - 0.2 && z0 < R.z[1] + 0.2 && y1 > lo && y0 < hi) m |= 1 << i; }); return m || -1; };
/** 삼각형들(점마다 좌표 셋)을 닿은 방끼리 묶는다: Map(비트 → 첫 점 번호들) */
function split(p) { const out = new Map(); for (let i = 0; i < p.length; i += 9) { const m = touch(Math.min(p[i], p[i + 3], p[i + 6]), Math.min(p[i + 1], p[i + 4], p[i + 7]), Math.min(p[i + 2], p[i + 5], p[i + 8]), Math.max(p[i], p[i + 3], p[i + 6]), Math.max(p[i + 1], p[i + 4], p[i + 7]), Math.max(p[i + 2], p[i + 5], p[i + 8])); let L = out.get(m); if (!L) out.set(m, L = []); L.push(i / 3); } return out; }
const roomOf = (x, z, f) => { const R = CHAMBERS.find((q) => q.f === f && x >= q.x[0] && x <= q.x[1] && z >= q.z[0] && z <= q.z[1]); return R ? BIT[R.id] : OPEN; };
const GATES = DOORS.map((d) => { const a = d.ax === 'x' ? [roomOf(d.at - 0.5, d.c, d.f), roomOf(d.at + 0.5, d.c, d.f)] : [roomOf(d.c, d.at - 0.5, d.f), roomOf(d.c, d.at + 0.5, d.f)], w = DOOR / 2 + 0.15, y0 = d.f * H - 0.05, y1 = d.f * H + DH + 0.15; return { d, a, box: [-w, w].flatMap((k) => [-T - 0.05, T + 0.05].flatMap((e) => [y0, y1].map((y) => (d.ax === 'x' ? [d.at + e, y, d.c + k] : [d.c + k, y, d.at + e])))) }; });
/** eye에서 보이는 방들과, 방마다 화면에서 보이는 네모. rect(점들): 화면 네모(-1~1), 눈 뒤에 걸치면 전체, 안 보이면 null */
function see(eye, rect) {
  const seen = new Map(), cut = (a, b) => { const r = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; return r[0] < r[2] && r[1] < r[3] ? r : null; };
  const go = (m, r, deep) => { if (m & OPEN) m |= OPEN; const o = seen.get(m); if (o && o[0] <= r[0] && o[1] <= r[1] && o[2] >= r[2] && o[3] >= r[3]) return; seen.set(m, o ? [Math.min(o[0], r[0]), Math.min(o[1], r[1]), Math.max(o[2], r[2]), Math.max(o[3], r[3])] : r); if (deep > 5) return; for (const q of GATES) { const i = q.a.findIndex((b) => b & m); if (i < 0) continue; const u = rect(q.box), n = u && cut(r, u); if (n) go(q.a[1 - i], n, deep + 1); } };
  const f = eye.y > H - 0.1 ? 1 : 0; go(roomOf(eye.x, eye.z, f), WIDE, 0); for (const q of GATES) if (q.d.f === f && Math.abs((q.d.ax === 'x' ? eye.x : eye.z) - q.d.at) < 0.5 && Math.abs((q.d.ax === 'x' ? eye.z : eye.x) - q.d.c) < DOOR) for (const m of q.a) go(m, WIDE, 0); // 문턱에 서 있으면 양쪽 다
  return seen;
}

// ───────── 저택에만 있는 가구 ─────────
const ball = (b, x, y, z, sx, sy, sz, color, line = true) => b.put(0, 'plain', new THREE.SphereGeometry(1, 16, 10), { at: [x, y, z], scale: [sx, sy, sz], color, line });
const cyl = (b, x, y, z, r0, r1, h, color, tex = 'plain', n = 20) => b.put(0, tex, new THREE.CylinderGeometry(r0, r1, h, n), { at: [x, y + h / 2, z], color });
const legs = (b, x, z, h, r = 0.055, color = DARK) => { for (const i of [-x, x]) for (const j of [-z, z]) b.log(0, [i, 0, j], [i, h, j], r, { color, n: 8 }); };
const books = (b, x0, x1, y, z, s = 0) => { const K = [0xe8937c, 0x79a9a4, 0xf6d48e, 0x9cc48a, 0xc9b7e4, 0xfff1d8, 0xbfe0ea, 0xc96f60]; let x = x0; for (let i = 0; x < x1; i += 1) { const w = 0.07 + (i * 7 + s * 3) % 4 * 0.014, h = 0.24 + (i * 5 + s * 7) % 5 * 0.022; b.box(0, 'plain', [w, h, 0.24], { at: [x + w / 2, y + h / 2, z], color: K[(i * 3 + s * 2) % 8], line: i % 3 === 0 }); x += w + 0.012; } };
export const EXTRA = {
  feast: { name: '긴 식탁', icon: '🍽️', half: [1.9, 0.62], top: 0.86, build(b) {
    b.box(0, 'plank', [3.8, 0.09, 1.24], { at: [0, 0.8, 0], color: WOOD }); legs(b, 1.7, 0.46, 0.76, 0.075); b.box(0, 'plain', [3.86, 0.015, 0.46], { at: [0, 0.853, 0], color: 0xf7b9ae, line: false }); for (const s of [-1, 1]) b.box(0, 'plain', [0.02, 0.24, 0.46], { at: [s * 1.92, 0.74, 0], color: 0xf7b9ae });
    for (const x of [-1.2, 0, 1.2]) for (const s of [-1, 1]) { cyl(b, x, 0.85, s * 0.4, 0.17, 0.13, 0.025, 0xffffff); cyl(b, x + 0.27, 0.85, s * 0.34, 0.045, 0.035, 0.12, 0xbfe0ea, 'plain', 10); }
    for (const x of [-0.62, 0.62]) { cyl(b, x, 0.86, 0, 0.1, 0.13, 0.04, GOLD); b.log(0, [x, 0.88, 0], [x, 1.16, 0], 0.03, { color: GOLD, n: 8 }); cyl(b, x, 1.16, 0, 0.035, 0.035, 0.16, CREAM, 'plain', 10); b.put(0, 'glow', new THREE.ConeGeometry(0.03, 0.09, 8), { at: [x, 1.37, 0], color: 0xffd071, line: false }); }
    cyl(b, 0, 0.86, 0, 0.28, 0.16, 0.12, 0xfff1d8); [[-0.1, 0.04, 0xf08c7c], [0.1, 0.06, 0xf6b84e], [0, -0.1, 0x9cc48a], [0.02, 0.03, 0xe9705f]].forEach(([x, z, c], i) => ball(b, x, i === 3 ? 1.12 : 1.02, z, 0.095, 0.09, 0.095, c)); } },
  counter: { name: '조리대', icon: '🔪', half: [0.9, 0.36], build(b) {
    b.box(0, 'plank', [1.74, 0.82, 0.62], { at: [0, 0.45, 0], color: 0x9ccfc2 }); b.box(0, 'stone', [1.84, 0.1, 0.72], { at: [0, 0.9, 0], color: 0xf2eae0, t: 0.8 }); for (const x of [-0.44, 0.44]) { b.box(0, 'plain', [0.74, 0.6, 0.04], { at: [x, 0.46, 0.32], color: 0xb4dcd2 }); ball(b, x + (x < 0 ? 0.26 : -0.26), 0.56, 0.36, 0.04, 0.04, 0.04, GOLD); }
    b.box(0, 'plank', [0.5, 0.04, 0.34], { at: [-0.4, 0.97, 0.06], color: WOOD }); ball(b, -0.48, 1.04, 0.06, 0.07, 0.06, 0.07, 0xf08c7c); ball(b, -0.32, 1.03, 0.08, 0.1, 0.045, 0.06, 0x9cc48a); cyl(b, 0.35, 0.95, 0, 0.12, 0.1, 0.2, 0xf7b9ae); cyl(b, 0.62, 0.95, 0.04, 0.09, 0.09, 0.26, 0xfff1d8); } },
  island: { name: '큰 조리대', icon: '🥕', half: [1.3, 0.58], build(b) {
    b.box(0, 'plank', [2.4, 0.8, 0.96], { at: [0, 0.42, 0], color: 0xfff1d8 }); b.box(0, 'plank', [2.62, 0.1, 1.18], { at: [0, 0.88, 0], color: WOOD }); for (const x of [-0.78, 0, 0.78]) b.box(0, 'plain', [0.66, 0.56, 0.03], { at: [x, 0.42, 0.49], color: 0xf6e2c6 });
    b.box(0, 'plank', [0.62, 0.24, 0.42], { at: [-0.8, 1.05, 0], color: DARK }); [[-0.98, 0xf0a050], [-0.86, 0xe9705f], [-0.72, 0x9cc48a], [-0.62, 0xf6d48e]].forEach(([x, c], i) => ball(b, x, 1.2, (i % 2 - 0.5) * 0.16, 0.1, 0.09, 0.1, c)); cyl(b, 0.1, 0.93, 0.05, 0.24, 0.14, 0.17, 0xbfe0ea); cyl(b, 0.78, 0.93, 0, 0.3, 0.3, 0.05, 0xffffff); cyl(b, 0.78, 0.98, 0, 0.23, 0.24, 0.13, 0xf0c07c); ball(b, 0.78, 1.13, 0, 0.06, 0.06, 0.06, 0xe9705f); } },
  desk: { name: '큰 책상', icon: '🖋️', half: [1.15, 0.5], build(b) {
    for (const x of [-0.78, 0.78]) { b.box(0, 'plank', [0.62, 0.72, 0.86], { at: [x, 0.38, 0], color: 0xb07a50 }); for (const y of [0.22, 0.44, 0.65]) { b.box(0, 'plain', [0.5, 0.18, 0.03], { at: [x, y, -0.44], color: 0xc99566 }); ball(b, x, y, -0.47, 0.03, 0.03, 0.03, GOLD); } } b.box(0, 'plank', [1.0, 0.6, 0.04], { at: [0, 0.44, 0.34], color: 0xb07a50 }); b.box(0, 'plank', [2.3, 0.09, 1.04], { at: [0, 0.79, 0], color: 0xc99566 });
    b.box(0, 'plain', [0.9, 0.012, 0.56], { at: [0, 0.842, -0.12], color: 0x79a9a4, line: false }); b.box(0, 'plain', [0.3, 0.012, 0.38], { at: [-0.06, 0.855, -0.14], rot: [0, 0.2, 0], color: 0xffffff }); b.box(0, 'plain', [0.28, 0.05, 0.2], { at: [0.74, 0.86, -0.1], color: 0xe8937c }); b.box(0, 'plain', [0.25, 0.05, 0.19], { at: [0.75, 0.91, -0.1], rot: [0, 0.2, 0], color: 0xf6d48e });
    cyl(b, -0.8, 0.835, 0.12, 0.13, 0.15, 0.03, GOLD); b.log(0, [-0.8, 0.85, 0.12], [-0.8, 1.2, 0.12], 0.02, { color: GOLD, n: 8 }); b.put(0, 'glow', new THREE.CylinderGeometry(0.1, 0.19, 0.18, 18, 1, true), { at: [-0.8, 1.26, 0.12], color: 0xbfe6c8 }); cyl(b, 0.36, 0.835, 0.2, 0.05, 0.06, 0.08, 0x4f6b78, 'plain', 10); b.log(0, [0.36, 0.9, 0.2], [0.46, 1.14, 0.24], 0.014, { color: CREAM, n: 6 }); } },
  piano: { name: '피아노', icon: '🎹', half: [0.95, 0.42], act: ['🎹', '피아노 치기'], build(b) {
    b.box(0, 'plank', [1.8, 1.16, 0.42], { at: [0, 0.6, -0.16], color: 0x9a6547 }); b.box(0, 'plank', [1.9, 0.08, 0.5], { at: [0, 1.2, -0.16], color: 0xb07a50 }); b.box(0, 'plank', [1.8, 0.12, 0.44], { at: [0, 0.66, 0.2], color: 0xb07a50 }); for (const x of [-0.82, 0.82]) b.log(0, [x, 0, 0.36], [x, 0.62, 0.36], 0.06, { color: 0x9a6547 });
    b.box(0, 'plain', [1.6, 0.03, 0.26], { at: [0, 0.735, 0.27], color: 0xfffdf6 }); for (let i = 0; i < 20; i += 1) if (![2, 6].includes(i % 7)) b.box(0, 'plain', [0.045, 0.03, 0.15], { at: [-0.74 + i * 0.079, 0.76, 0.21], color: 0x5a4038, line: false }); b.box(0, 'plain', [0.52, 0.34, 0.02], { at: [0, 0.98, 0.09], rot: [-0.18, 0, 0], color: 0xffffff }); cyl(b, -0.62, 1.24, -0.14, 0.08, 0.06, 0.16, 0xbfe0ea); for (const [x, c] of [[-0.68, 0xf08c7c], [-0.6, 0xf6d48e], [-0.55, 0xc9b7e4]]) ball(b, x, 1.5, -0.14, 0.065, 0.06, 0.065, c); } },
  globe: { name: '지구본', icon: '🌍', half: [0.4, 0.4], build(b) {
    cyl(b, 0, 0, 0, 0.3, 0.34, 0.07, DARK, 'bark'); b.log(0, [0, 0.05, 0], [0, 0.62, 0], 0.05, { color: DARK }); b.put(0, 'plain', new THREE.TorusGeometry(0.42, 0.03, 8, 30), { at: [0, 1.02, 0], rot: [0, 0.4, 0.4], color: GOLD }); ball(b, 0, 1.02, 0, 0.36, 0.36, 0.36, 0x9ccfe0); for (const [a, h, s] of [[0.3, 0.1, 0.17], [1.5, -0.08, 0.2], [2.9, 0.14, 0.18], [4.1, -0.12, 0.15], [5.2, 0.16, 0.14]]) { const c = Math.sqrt(0.33 ** 2 - h * h); ball(b, Math.sin(a) * c, 1.02 + h, Math.cos(a) * c, s * 0.5, s * 0.7, s * 0.5, 0x9cc98a, false); } } },
  scope: { name: '망원경', icon: '🔭', half: [0.42, 0.42], build(b) {
    for (let i = 0; i < 3; i += 1) { const a = i * 2.094; b.log(0, [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], [0, 1.1, 0], 0.035, { color: DARK, n: 8 }); } ball(b, 0, 1.12, 0, 0.08, 0.08, 0.08, GOLD); b.log(0, [0, 1.0, -0.42], [0, 1.42, 0.56], 0.085, { color: 0x79a9a4, r1: 0.12, ends: false }); b.log(0, [0, 0.95, -0.56], [0, 1.02, -0.4], 0.055, { color: GOLD }); b.log(0, [0, 1.38, 0.48], [0, 1.44, 0.62], 0.135, { color: GOLD }); } },
  wardrobe: { name: '옷장', icon: '👗', half: [0.86, 0.36], tall: true, act: ['👗', '옷 갈아입기'], dress: 2, build(b) {
    b.box(0, 'plank', [1.64, 2.1, 0.64], { at: [0, 1.12, 0], color: 0xfff1dc }); b.box(0, 'plank', [1.8, 0.12, 0.76], { at: [0, 2.22, 0], color: 0xf7d9a8 }); b.put(0, 'plain', slab(arch(1.4, 0.7), 0.1), { at: [0, 2.26, 0.2], scale: [1, 0.5, 1], color: 0xf7d9a8 }); for (const x of [-0.4, 0.4]) { b.box(0, 'plain', [0.72, 1.76, 0.04], { at: [x, 1.18, 0.33], color: 0xe6daf5 }); b.box(0, 'plain', [0.5, 0.7, 0.03], { at: [x, 1.6, 0.36], color: 0xfff6ea }); ball(b, x * 0.18, 1.12, 0.38, 0.04, 0.04, 0.04, GOLD); } for (const x of [-0.7, 0.7]) ball(b, x, 0.05, 0.2, 0.09, 0.07, 0.09, DARK); } },
  blocks: { name: '나무 블록', icon: '🧱', half: [0.62, 0.5], build(b) { [[-0.3, 0.17, 0, 0xf08c7c, 0.1], [0.12, 0.17, 0.08, 0xf6d48e, -0.2], [-0.1, 0.51, 0.02, 0xa9d3c8, 0.3], [0.44, 0.17, -0.2, 0xc9b7e4, 0.5]].forEach(([x, y, z, c, r]) => b.box(0, 'plain', [0.34, 0.34, 0.34], { at: [x, y, z], rot: [0, r, 0], color: c })); b.put(0, 'plain', new THREE.ConeGeometry(0.22, 0.32, 4), { at: [-0.1, 0.84, 0.02], rot: [0, 0.3 + PI / 4, 0], color: 0xe9705f }); ball(b, 0.4, 0.16, 0.3, 0.16, 0.16, 0.16, 0x9cc4e6); } },
  teepee: { name: '놀이 천막', icon: '⛺', half: [0.95, 0.95], tall: true, build(b) {
    const n = 6, R = 1.05, top = 2.1; for (let i = 0; i < n; i += 1) { const a = (i + 0.5) / n * PI * 2, q = (i + 1.5) / n * PI * 2, p = [Math.sin(a) * R, 0, Math.cos(a) * R], r = [Math.sin(q) * R, 0, Math.cos(q) * R]; b.log(0, [p[0] * 1.02, 0, p[2] * 1.02], [-p[0] * 0.12, top + 0.3, -p[2] * 0.12], 0.035, { color: DARK, n: 7 }); if (i === n - 1) continue; /* 앞은 들어가는 구멍 */ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...r, 0, top, 0, ...r, ...p, 0, top, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1, 1, 0, 0, 0, 0.5, 1], 2)); g.computeVertexNormals(); b.put(0, 'plain', g, { color: i % 2 ? 0xfff1d8 : 0xf7b9ae, line: false }); }
    cyl(b, 0, 0, 0, 0.72, 0.74, 0.1, 0xc9b7e4); ball(b, 0, top + 0.3, 0, 0.1, 0.1, 0.1, GOLD); } },
  plush: { name: '커다란 몽실이 인형', icon: '🧸', half: [0.62, 0.55], build(b) {
    ball(b, 0, 0.62, 0, 0.62, 0.6, 0.54, 0xfff1dc); for (const s of [-1, 1]) { ball(b, s * 0.36, 1.18, 0, 0.17, 0.17, 0.12, 0xfff1dc); ball(b, s * 0.36, 1.18, 0.07, 0.09, 0.09, 0.07, 0xf7b9ae, false); ball(b, s * 0.2, 0.74, 0.5, 0.045, 0.065, 0.03, 0x5a4038, false); ball(b, s * 0.34, 0.6, 0.46, 0.09, 0.055, 0.03, 0xf7b0a8, false); ball(b, s * 0.28, 0.1, 0.34, 0.17, 0.12, 0.22, 0xfbe3c4); } ball(b, 0, 0.64, 0.54, 0.035, 0.028, 0.02, 0x5a4038, false); b.put(0, 'plain', new THREE.TorusGeometry(0.42, 0.06, 8, 28), { at: [0, 0.4, 0.06], rot: [PI / 2 - 0.1, 0, 0], scale: [1.32, 1.14, 1], color: 0x9ccfc2 }); } },
  worldmap: { name: '온 세상 지도', icon: '🗺️', half: [1.3, 0.2], wall: 2.6, build(b) {
    b.box(0, 'bark', [2.5, 1.5, 0.07], { at: [0, 1.95, 0.05], color: DARK }); b.box(0, 'plain', [2.3, 1.3, 0.04], { at: [0, 1.95, 0.08], color: 0xbfe0ea, line: false }); for (const [x, y, w, h, c] of [[0.42, 2.02, 0.5, 0.5, 0xa9cf8c], [0.3, 2.3, 0.42, 0.2, 0xa9cf8c], [0.56, 1.6, 0.3, 0.2, 0xb8d890], [-0.72, 1.66, 0.28, 0.24, 0xa9cf8c], [-0.66, 2.1, 0.12, 0.09, 0xf6e0a4], [-0.86, 2.26, 0.1, 0.08, 0xf6e0a4], [0.98, 2.44, 0.07, 0.06, 0xf6e0a4]]) b.put(0, 'plain', new THREE.CircleGeometry(1, 24), { at: [x, y, 0.108], scale: [w, h, 1], color: c, line: false });
    for (const [x, y, c] of [[-0.78, 1.6, 0xe9705f], [0.32, 1.98, 0xf6b84e], [0.6, 2.06, 0xfff6ea]]) { ball(b, x, y, 0.14, 0.045, 0.045, 0.045, c); } } },
  carpet: { name: '긴 양탄자', icon: '🟥', half: [1.0, 1.4], flat: true, build(b) { [[2.0, 2.8, 0xc96f60], [1.84, 2.64, 0xf6d48e], [1.7, 2.5, 0xe58a78], [0.9, 1.7, 0xfff1d8], [0.76, 1.56, 0xe58a78]].forEach(([w, d, c], i) => b.put(0, 'plain', new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), { at: [0, 0.008 + i * 0.004, 0], color: c, line: false })); } },
  barrels: { name: '곡식 자루와 통', icon: '🌾', half: [0.7, 0.5], build(b) { cyl(b, -0.32, 0, 0, 0.3, 0.27, 0.78, 0xc99566, 'bark'); for (const y of [0.16, 0.6]) b.put(0, 'plain', new THREE.TorusGeometry(0.3, 0.025, 6, 24), { at: [-0.32, y, 0], rot: [PI / 2, 0, 0], color: 0x8a6a58 }); ball(b, 0.32, 0.3, 0.06, 0.3, 0.32, 0.28, 0xf3dfba); cyl(b, 0.32, 0.56, 0.06, 0.17, 0.1, 0.12, 0xf3dfba); for (let i = 0; i < 5; i += 1) ball(b, 0.32 + Math.cos(i * 1.3) * 0.08, 0.69, 0.06 + Math.sin(i * 1.3) * 0.08, 0.06, 0.05, 0.06, 0xf6c86a, false); } },
};

// ───────── 방마다 놓은 가구 ─────────  [종류, x, z, 바라보는 쪽]
const W = PI / 2 /* +x */, E = -PI / 2 /* -x */, S = PI /* -z */, PLACED = {
  hall: [['mat', 0, 7.1, S], ['tree', -3.2, 7.2, 0], ['tree', 3.2, 7.2, 0], ['carpet', 0, 4.9, 0], ['drawer', -3.52, 1.2, W], ['clock', -3.88, 1.2, W], ['sofa', 3.32, 1.2, E], ['frame2', 3.88, 1.2, E], ['frame', -3.88, -2.2, W], ['frame2', 3.88, -2.2, E], ['sofa', 0, -7.3, 0], ['plant', -1.75, -7.4, 0], ['lamp', 1.75, -7.4, 0], ['round', 0, -5.4, 0]],
  salon: [['round', -8, 3.3, 0], ['sofa', -8, 5.1, S], ['sofa', -10.7, 3.2, W], ['toad', -5.7, 3.0, E], ['nap', -5.6, 1.4, 0], ['piano', -7.4, 7.36, S], ['stool', -7.4, 6.5, 0], ['lamp', -11.3, 6.3, 0], ['tree', -4.75, 7.2, 0], ['pile', -11.1, 1.7, W], ['frame', -4.12, 2.2, E], ['curtain', -12, 3, W]],
  dining: [['carpet', -9, -4, W], ['carpet', -7, -4, W], ['feast', -8, -4, 0], ...[-9.2, -8, -6.8].flatMap((x) => [['chair', x, -2.95, S], ['chair', x, -5.05, 0]]), ['chair', -10.35, -4, W], ['chair', -5.65, -4, E], ['drawer', -8, -0.5, S], ['frame2', -8, -0.12, S], ['drawer', -6.2, -0.5, S], ['frame', -6.2, -0.12, S], ['shelf', -11.62, -6.9, W], ['plant', -4.7, -7.35, 0], ['tree', -4.7, -0.75, 0], ['curtain', -12, -4, W], ['dried', -4.12, -3.2, E]],
  library: [['shelf', 5.0, 0.42, 0], ['shelf', 6.46, 0.42, 0], ['shelf', 7.92, 0.42, 0], ['shelf', 11.62, 5.0, E], ['shelf', 11.62, 6.2, E], ['shelf', 4.4, 1.6, W], ['carpet', 8, 4, W], ['desk', 8, 3.6, S], ['chair', 8, 4.55, S], ['globe', 5.0, 6.9, 0], ['sofa', 7.5, 7.2, S], ['lamp', 8.95, 7.3, 0], ['stool', 10.0, 6.7, 0], ['plant', 11.3, 1.4, 0], ['board', 4.12, 6.6, W]],
  kitchen: [['stove', 8, -7.4, 0], ['counter', 6.2, -7.5, 0], ['counter', 9.8, -7.5, 0], ['island', 8, -4.4, 0], ['stool', 7.3, -3.35, 0], ['stool', 8.7, -3.35, 0], ['shelf', 11.62, -1.9, E], ['barrels', 11.2, -6.1, E], ['pile', 4.75, -1.0, W], ['dried', 4.12, -3.2, W], ['board', 6.2, -0.12, S], ['hooks', 8, -0.12, S], ['table', 5.5, -2.2, 0], ['sill', 6.3, -8, 0]],
  landing: [['round', 0, 7.0, 0], ['toad', -1.5, 7.2, S], ['toad', 1.5, 7.2, S], ['tree', -3.35, 7.35, 0], ['plant', 3.4, 7.4, 0], ['carpet', -1.4, -5.4, W], ['carpet', 1.4, -5.4, W], ['shelf', -2.4, -7.66, 0], ['shelf', 2.4, -7.66, 0], ['plant', 0, -7.4, 0], ['frame', -3.88, 5.2, W], ['frame2', 3.88, 5.2, E], ['frame2', -3.88, -1, W], ['frame', 3.88, -1, E], ['curtain', 0, 8, S]],
  master: [['bed', -8, 1.45, 0], ['drawer', -9.6, 0.5, 0], ['lamp', -6.6, 0.55, 0], ['rug', -8, 3.7, 0], ['sofa', -11.2, 3, W], ['wardrobe', -4.5, 4.6, E], ['wardrobe', -4.5, 6.4, E], ['vanity', -7.4, 7.5, S], ['stool', -8.65, 7.4, 0], ['tree', -11.2, 6.2, 0], ['nap', -9.6, 6.6, 0], ['curtain', -12, 3, W], ['frame', -8, 0.12, 0]],
  guest: [['bed', -10.3, -1.45, S], ['bed', -7.1, -1.45, S], ['drawer', -8.7, -0.5, S], ['round', -8.7, -4.2, 0], ['table', -8, -6.5, 0], ['chair', -9.2, -6.5, W], ['chair', -6.8, -6.5, E], ['shelf', -4.42, -2.6, E], ['hooks', -4.12, -3.9, E], ['plant', -11.3, -7.2, 0], ['curtain', -12, -4, W], ['clock', -8.7, -0.12, S]],
  office: [['carpet', 8.8, 3, 0], ['desk', 9.4, 3, W], ['chair', 10.4, 3, E], ['worldmap', 7.0, 0.12, 0], ['shelf', 11.62, 5.2, E], ['shelf', 11.62, 0.95, E], ['chair', 7.7, 2.3, W], ['chair', 7.7, 3.7, W], ['sofa', 5.0, 6.0, W], ['scope', 7.4, 7.0, 0], ['globe', 10.3, 7.0, 0], ['drawer', 9.6, 0.5, 0], ['tree', 4.75, 7.3, 0], ['lamp', 4.6, 4.5, 0], ['frame2', 9.6, 0.12, 0]],
  play: [['rug', 8, -4, 0], ['teepee', 10.6, -6.4, -0.8], ['plush', 5.3, -1.2, 2.4], ['blocks', 8.1, -2.2, 0.3], ['toad', 6.4, -4.4, W], ['toad', 9.6, -3.6, E], ['shroom', 11.1, -1.0, S], ['nap', 7.4, -5.8, 0], ['nap', 6.2, -6.6, 0], ['shelf', 9.2, -0.42, S], ['drawer', 7.0, -0.5, S], ['frame', 7.0, -0.12, S], ['plant', 4.7, -7.35, 0], ['curtain', 12, -4, E]],
};
export const ITEMS = CHAMBERS.flatMap((R) => PLACED[R.id].map(([k, x, z, r]) => ({ k, x, z, r, y: R.f * H })));

// ───────── 짓기 ─────────
const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
const scaleUv = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return g; };
function put(b, x, y, z, ry, fn) { b.base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); fn(); b.base = null; }
/** 조각난 빈틈을 뺀 구간들 */
const spans = (a, c, cuts) => { let L = [[a, c]]; for (const [p, q] of cuts) L = L.flatMap(([s, e]) => (q <= s || p >= e ? [[s, e]] : [[s, p], [q, e]].filter(([u, v]) => v - u > 0.03))); return L; };
function chamber(b, R) {
  const y0 = R.f * H, [x0, x1] = R.x, [z0, z1] = R.z, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  //  네 벽: 벽마다 창과 문 자리를 비운다. 방 안쪽이 +z가 되도록 돌려서 그린다
  for (const [wx, wz, ry, len, ax, at] of [[cx, z0, 0, x1 - x0, 'z', z0], [cx, z1, PI, x1 - x0, 'z', z1], [x0, cz, PI / 2, z1 - z0, 'x', x0], [x1, cz, -PI / 2, z1 - z0, 'x', x1]]) {
    const outer = Math.abs(at) === (ax === 'x' ? HALF[0] : HALF[1]), inset = outer ? 0 : T, n = [Math.sin(ry), Math.cos(ry)], along = (c) => (ax === 'z' ? (c - cx) * Math.cos(ry) : -(c - cz) * Math.sin(ry)), h = len / 2, holes = [];
    for (const d of DOORS) if (d.f === R.f && d.ax === ax && d.at === at && (ax === 'x' ? d.c > z0 && d.c < z1 : d.c > x0 && d.c < x1)) holes.push([along(d.c), DOOR, 0, DH]);
    for (const P of PANES) if (P.f === R.f && Math.abs((ax === 'z' ? P.z : P.x) - at) < 0.01 && Math.abs(P.ry - ry) < 0.01 && (ax === 'z' ? P.x > x0 && P.x < x1 : P.z > z0 && P.z < z1)) holes.push([along(ax === 'z' ? P.x : P.z), P.w, 1.86 - P.h / 2, 1.86 + P.h / 2, P]);
    const front = !R.f && R.id === 'hall' && at === 8 && ax === 'z'; if (front) holes.push([0, 1.2, 0, 2.34]);
    put(b, wx + n[0] * inset, y0, wz + n[1] * inset, ry, () => {
      const cut = (lo, hi) => holes.filter((o) => o[2] < hi - 0.01 && o[3] > lo + 0.01).map(([c, w]) => [c - w / 2, c + w / 2]);
      //  벽은 창·문의 위아래에서 가로로 끊어 네모 조각으로 쌓는다
      const ys = [...new Set([0, C, ...holes.flatMap((o) => [o[2], o[3]])])].sort((a, c) => a - c); for (let i = 1; i < ys.length; i += 1) for (const [a, c] of spans(-h, h, cut(ys[i - 1], ys[i]))) b.put(0, 'plain', scaleUv(new THREE.ShapeGeometry(rect(a, ys[i - 1], c, ys[i])), 0.45), { color: R.wall, line: false });
      if (R.stripe) for (let x = -h + 0.3; x < h - 0.2; x += 0.8) for (const [lo, hi] of spans(0.98, C - 0.12, holes.filter((o) => x + 0.4 > o[0] - o[1] / 2 && x < o[0] + o[1] / 2).map((o) => [o[2], o[3]]))) b.put(0, 'plain', new THREE.PlaneGeometry(0.4, hi - lo), { at: [x + 0.2, (lo + hi) / 2, 0.006], color: R.stripe, line: false });
      for (const [a, c] of spans(-h, h, holes.filter((o) => o[2] < 0.5).map(([p, w]) => [p - w / 2 - 0.12, p + w / 2 + 0.12]))) { b.box(0, 'plank', [c - a, 0.86, 0.05], { at: [(a + c) / 2, 0.47, 0.02], color: R.dado, turn: false, line: false }); b.box(0, 'plain', [c - a, 0.07, 0.1], { at: [(a + c) / 2, 0.93, 0.04], color: 0xfffaf0 }); b.box(0, 'plain', [c - a, 0.14, 0.08], { at: [(a + c) / 2, 0.07, 0.035], color: 0xfffaf0 }); }
      b.box(0, 'plain', [len, 0.14, 0.12], { at: [0, C - 0.07, 0.05], color: 0xfffaf0 });
      for (const [c, w, , , P] of holes) { if (P) { b.base.multiply(new THREE.Matrix4().makeTranslation(c, 0, 0)); frameOf(b, { ...P, y: 1.86 }, 0xfff1dc); b.base.multiply(new THREE.Matrix4().makeTranslation(-c, 0, 0)); } else if (!front) { for (const s of [-1, 1]) b.box(0, 'plain', [0.15, DH + 0.06, 0.12 + T], { at: [c + s * (w / 2 + 0.05), DH / 2, 0.05 - T / 2], color: 0xfffaf0 }); b.box(0, 'plain', [w + 0.42, 0.18, 0.16 + T], { at: [c, DH + 0.06, 0.06 - T / 2], color: 0xfffaf0 }); } }
      if (front) doorIn(b, 0x79a9a4, false);
    });
  }
  // 바닥
  if (R.f === 0) { if (R.floor === 0 || R.floor === 1) { const [a, c] = R.floor ? [0xfff6ea, 0xbfe0ea] : [0xfff3e0, 0xe9c9a8]; for (let i = x0; i < x1; i += 1) for (let j = z0; j < z1; j += 1) b.put(0, 'plain', new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), { at: [i + 0.5, 0, j + 0.5], color: (i + j) & 1 ? a : c, line: false }); } else b.put(0, 'plank', scaleUv(new THREE.PlaneGeometry(x1 - x0, z1 - z0), 1).rotateX(-PI / 2), { at: [cx, 0, cz], color: R.floor, line: false }); }
}
/** 넓은 판자 바닥은 그림을 1m 단위로 되풀이한다 */
function boards(b, x0, x1, z0, z1, y, color, up = true) { const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d), u = g.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getY(i) * d * 0.42, u.getX(i) * w * 0.42); g.rotateX(up ? -PI / 2 : PI / 2); b.put(0, 'plank', g, { at: [(x0 + x1) / 2, y, (z0 + z1) / 2], color, line: false }); }
function stairs(b) {
  const N = 20, dz = 6 / N, dy = H / N; for (let i = 0; i < N; i += 1) { const y = (i + 1) * dy, z = 3 - (i + 0.5) * dz; b.box(0, 'plain', [2.5, y - 0.05, dz], { at: [0, (y - 0.05) / 2, z], color: 0xfff6ea, line: false }); b.box(0, 'plank', [2.66, 0.06, dz + 0.05], { at: [0, y - 0.03, z + 0.02], color: 0xd9a876 }); b.box(0, 'plain', [1.3, 0.012, dz + 0.05], { at: [0, y + 0.006, z + 0.02], color: 0xd9786a, line: false }); b.box(0, 'plain', [1.3, dy, 0.012], { at: [0, y - dy / 2, z + dz / 2 + 0.05], color: 0xc96f60, line: false }); }
  const post = (x, y, z, h = 0.92, big = false) => { b.log(0, [x, y, z], [x, y + h, z], big ? 0.07 : 0.032, { n: 8, color: big ? DARK : 0xfffaf0, ends: false }); if (big) ball(b, x, y + h + 0.07, z, 0.1, 0.1, 0.1, GOLD); };
  for (const s of [-1, 1]) { const x = s * 1.2; for (let i = 0; i < N; i += 1) post(x, (i + 1) * dy, 3 - (i + 0.5) * dz, 0.86); b.log(0, [x, 0.95, 3.0], [x, H + 0.95, -3.0], 0.055, { n: 9, color: DARK }); post(x, 0, 3.12, 1.08, true); }
  //  2층 난간: 트인 자리를 빙 두른다
  const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.24)); for (let i = 0; i <= n; i += 1) { const k = i / n; post(x0 + (x1 - x0) * k, H, z0 + (z1 - z0) * k, 0.95, i === 0 || i === n); } b.log(0, [x0, H + 0.95, z0], [x1, H + 0.95, z1], 0.05, { n: 8, color: DARK, ends: false }); b.log(0, [x0, H + 0.1, z0], [x1, H + 0.1, z1], 0.03, { n: 6, color: 0xfffaf0, ends: false }); };
  const { x, z: [a, c] } = VOID; rail(-x - 0.06, a - 0.06, -x - 0.06, c + 0.06); rail(x + 0.06, a - 0.06, x + 0.06, c + 0.06); rail(-x, c + 0.06, x, c + 0.06); rail(-x, a - 0.06, -1.2, a - 0.06); rail(1.2, a - 0.06, x, a - 0.06);
  //  트인 자리의 마룻귀틀
  for (const s of [-1, 1]) b.box(0, 'plain', [0.06, 0.26, c - a], { at: [s * (x + 0.02), H - 0.12, (a + c) / 2], color: 0xfffaf0 }); b.box(0, 'plain', [x * 2, 0.26, 0.06], { at: [0, H - 0.12, c + 0.02], color: 0xfffaf0 }); b.box(0, 'plain', [x * 2, 0.26, 0.06], { at: [0, H - 0.12, a - 0.02], color: 0xfffaf0 });
}
function lights(b) {
  const bulb = (x, y, z, r) => b.put(0, 'glow', new THREE.SphereGeometry(r, 12, 9), { at: [x, y, z], color: 0xfff0b8, line: false });
  for (const R of CHAMBERS) { const [x, h, z] = R.lamp; if (R.id === 'landing') continue; if (R.id === 'hall') { // 두 층을 지나 늘어진 큰 샹들리에
    b.log(0, [x, 5.3, z], [x, H + C, z], 0.03, { n: 6, color: GOLD, ends: false }); for (const [r, y, n] of [[0.95, 5.0, 10], [0.5, 5.4, 6]]) { b.put(0, 'plain', new THREE.TorusGeometry(r, 0.045, 8, 36), { at: [x, y, z], rot: [PI / 2, 0, 0], color: GOLD }); for (let i = 0; i < n; i += 1) { const a = i / n * PI * 2, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; cyl(b, X, y, Z, 0.045, 0.06, 0.16, CREAM, 'plain', 10); bulb(X, y + 0.22, Z, 0.07); if (i % 2) b.log(0, [X, y, Z], [x, y + 0.42, z], 0.018, { n: 5, color: GOLD, ends: false }); } } ball(b, x, 4.86, z, 0.12, 0.16, 0.12, GOLD); continue; }
  const y = R.f * H + h; b.log(0, [x, y + 0.2, z], [x, R.f * H + C, z], 0.022, { n: 6, color: 0x8a6a58, ends: false }); b.put(0, 'plain', new THREE.CylinderGeometry(0.1, 0.42, 0.28, 22, 1, true), { at: [x, y + 0.1, z], color: 0xfff1d8 }); b.put(0, 'glow', new THREE.CircleGeometry(0.4, 22).rotateX(PI / 2), { at: [x, y - 0.03, z], color: 0xfff0b8, line: false }); bulb(x, y - 0.03, z, 0.13); }
}
function build(b) {
  for (const R of CHAMBERS) if (R.f === 0 && R.floor > 1) boards(b, ...R.x, ...R.z, 0, R.floor); for (const R of CHAMBERS) chamber(b, R.floor > 1 ? { ...R, floor: null } : R);
  //  층 사이: 1층 천장과 2층 바닥. 홀 가운데는 트여 있다
  const { x, z: [a, c] } = VOID; for (const R of CHAMBERS) { const parts = R.id === 'landing' ? [[-4, 4, -8, a], [-4, 4, c, 8], [-4, -x, a, c], [x, 4, a, c]] : [[...R.x, ...R.z]]; if (R.f) for (const p of parts) { boards(b, ...p, H, R.floor); if (R.id === 'landing') boards(b, ...p, C, 0xfff1dc, false); } else if (R.id !== 'hall') boards(b, ...R.x, ...R.z, C, 0xfff1dc, false); if (R.f) boards(b, ...R.x, ...R.z, H + C, 0xfff1dc, false); }
  for (const d of DOORS) { const y = d.f * H + 0.004, w = DOOR + 0.02; if (d.ax === 'x') boards(b, d.at - 0.16, d.at + 0.16, d.c - w / 2, d.c + w / 2, y, DARK); else boards(b, d.c - w / 2, d.c + w / 2, d.at - 0.16, d.at + 0.16, y, DARK); }
  stairs(b); lights(b);
  //  응접실 벽난로
  const fx = -8; b.box(0, 'stone', [2.9, 0.16, 1.5], { at: [fx, 0.08, 0.85], t: 0.6, color: 0xd6cec6 }); hearth(b, fx, T - 0.06, 0xe6ddd2); b.box(0, 'plain', [1.5, 1.7, 0.06], { at: [fx, 0.95, T + 0.04], color: 0x5a4038, line: false }); b.box(0, 'bark', [2.95, 0.17, 1.2], { at: [fx, 2.1, 0.62], color: DARK }); b.box(0, 'stone', [1.7, 1.3, 0.7], { at: [fx, 2.8, 0.42], t: 0.6, color: 0xe6ddd2 }); b.log(0, [fx - 0.42, 0.26, 0.5], [fx + 0.38, 0.3, 0.65], 0.1, { color: 0xb98458 }); b.log(0, [fx + 0.42, 0.26, 0.48], [fx - 0.36, 0.33, 0.68], 0.09, { color: 0xc99566 });
  //  큰 침실의 침대 덮개: 네 기둥과 늘어진 천
  put(b, -8, H, 1.45, 0, () => { for (const x2 of [-0.95, 0.95]) for (const z2 of [-1.25, 1.3]) { b.log(0, [x2, 0, z2], [x2, 2.5, z2], 0.055, { n: 9, color: GOLD }); ball(b, x2, 2.58, z2, 0.09, 0.09, 0.09, GOLD); } for (const z2 of [-1.25, 1.3]) b.log(0, [-0.95, 2.46, z2], [0.95, 2.46, z2], 0.04, { n: 8, color: GOLD, ends: false }); for (const x2 of [-0.95, 0.95]) b.log(0, [x2, 2.46, -1.25], [x2, 2.46, 1.3], 0.04, { n: 8, color: GOLD, ends: false }); /* 위는 트여 있어야 누웠을 때 화면을 가리지 않는다 */ for (const [x2, z2, w, r] of [[0, -1.29, 2.0, 0], [-1.0, 0.02, 2.6, PI / 2], [1.0, 0.02, 2.6, PI / 2]]) { const n = Math.round(w / 0.4); for (let i = 0; i < n; i += 1) { const u = (i + 0.5) / n * w - w / 2; b.put(0, 'plain', new THREE.CylinderGeometry(w / n / 2, w / n / 2, 0.05, 14, 1, false, 0, PI).rotateX(PI / 2).rotateZ(-PI / 2), { at: [x2 + u * Math.cos(r), 2.42, z2 + u * Math.sin(r)], rot: [0, r, 0], color: i % 2 ? 0xfff6ea : 0xc9b7e4, line: false }); } } });
  //  가구는 움직이지 않으므로 방과 한 덩어리로 굽는다
  for (const o of ITEMS) { const F = FURNI[o.k], P = F.win && PANES.find((q) => Math.abs(q.x - o.x) < 0.02 && Math.abs(q.z - o.z) < 0.02 && Math.abs(q.y - 1.86 - o.y) < 0.02); put(b, o.x, o.y, o.z, o.r, () => F.build(b, P && { ...P, y: 1.86 })); }
}

export function openManor() {
  Object.assign(FURNI, EXTRA);
  ROOMS.manor = { split, see, roomOf, fixed: true, flush: true, wide: 12, box: [12, -8, 8], door: [0, 8], start: [0, 6.0], fire: [-8, 0.27, 0.42, 0.92], sit: [-8, 2.75], lamp: CHAMBERS[0].lamp, panes: PANES, shut: [], open, floor: open, air, level, zone, build, wall: () => ({ side: 0, s: 0 }), spanOf: () => [0, 0] };
}
