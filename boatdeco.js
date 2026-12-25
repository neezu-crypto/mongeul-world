// 나무배 꾸미기: 배 색과 네 자리의 장식. 모양은 처음 쓸 때 한 번만 만들고 배마다 나눠 쓴다.
//  꾸밈새는 숫자 다섯 개 [배 색, 뱃머리, 뱃전, 깃대, 뒷자리]. 0은 아무것도 없음. 종류 수는 shared.js의 BOAT_LOOK과 같아야 한다
import * as THREE from './vendor/three.module.min.js';
import { COLORS, wreath } from './furni.js?v=195'; import { BOAT_LOOK } from './shared.js?v=195';
const PI = Math.PI, L = 1.95, W = 0.88, ball = (b, x, y, z, r, color, line = true, s = [1, 1, 1]) => b.put(0, 'plain', new THREE.SphereGeometry(r, 10, 8), { at: [x, y, z], color, line, scale: s });
/** 뱃전의 한 점. s: 앞 -1 ~ 뒤 1 */
const rim = (e, s) => [e * ((s < 0 ? W * (1 - (-s) ** 2.5) + 0.05 : W * (1 - 0.32 * s * s)) - 0.02), 0.46 + (s < 0 ? 0.34 : 0.14) * s * s, s * L];
const FLOWER = [0xf08c7c, 0xf6d48e, 0xc9b7e4, 0xfff6ee, 0xf7b9ae];
function bloom(b, x, y, z, r, color) { for (let k = 0; k < 5; k += 1) ball(b, x + Math.cos(k * 1.257) * r, y, z + Math.sin(k * 1.257) * r, r * 0.72, color, false, [1, 0.7, 1]); ball(b, x, y + r * 0.35, z, r * 0.6, 0xf6c24e, false); }
const pole = (b) => { b.log(0, [0.42, 0.3, L - 0.16], [0.42, 1.95, L - 0.16], 0.028, { n: 7, color: 0xcb9264 }); ball(b, 0.42, 1.98, L - 0.16, 0.05, 0xf6cf6a); };
export const SLOTS = [
  { name: '뱃머리', icon: '⛵', list: [
    { name: '뱃머리 등불', icon: '🏮', cost: { log: 1, stone: 1 }, build(b) { const y = 0.9, z = -L - 0.3; b.log(0, [0, 0.92, -L - 0.1], [0, 1.24, z], 0.03, { n: 7, color: 0x8b5b40 }); b.put(0, 'pane', new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), { at: [0, y + 0.08, z] }); b.put(0, 'plain', new THREE.ConeGeometry(0.17, 0.14, 10), { at: [0, y + 0.25, z], color: 0xe9705f }); b.put(0, 'plain', new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), { at: [0, y - 0.04, z], color: 0x6b5348 }); } },
    { name: '별 장식', icon: '⭐', cost: { log: 1, stone: 2 }, build(b) { const s = new THREE.Shape(); for (let i = 0; i < 10; i += 1) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? 0.115 : 0.25; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } b.put(0, 'plain', new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), { at: [0, 1.2, -L - 0.15], color: 0xf6cf6a }); } },
    { name: '몽실이 조각', icon: '🐑', cost: { log: 2, acorn: 2 }, build(b) { const y = 1.12, z = -L - 0.12; for (const [x, a, c, r] of [[0, 0, 0, 0.19], [-0.13, 0.05, 0.02, 0.12], [0.13, 0.05, 0.02, 0.12], [0, 0.14, 0.02, 0.13], [0, -0.04, 0.13, 0.13]]) ball(b, x, y + a, z + c, r, 0xfff3e2); ball(b, 0, y - 0.01, z - 0.13, 0.11, 0xf6d3b8); for (const e of [-1, 1]) { ball(b, e * 0.04, y + 0.01, z - 0.232, 0.014, 0x4a332b, false); ball(b, e * 0.17, y + 0.15, z - 0.02, 0.05, 0xf6d3b8); ball(b, e * 0.075, y - 0.03, z - 0.215, 0.02, 0xf7a9a0, false); } } },
    { name: '크리스마스 리스', icon: '🎄', xmas: true, cost: { cone: 1, flowerRed: 1 }, build(b) { b.base = new THREE.Matrix4().makeRotationY(PI).setPosition(0, 0.78, -L - 0.16); wreath(b, 0, 0, 0, 0.2); b.base = null; } },
  ] },
  { name: '뱃전', icon: '🌸', list: [
    { name: '꽃 화환', icon: '🌸', cost: { flowerRed: 2, flowerYellow: 2, flowerPurple: 1 }, build(b) { let i = 0; for (const e of [-1, 1]) for (let s = -0.86; s <= 0.9; s += 0.125) { const p = rim(e, s), dip = 0.05 * Math.abs(Math.sin(i * PI / 3)); if (Math.abs(s - 0.01) > 0.07) { ball(b, p[0] + e * 0.03, p[1] - 0.03 - dip, p[2] + 0.1, 0.055, 0x7fb46c, false, [1, 0.7, 1.5]); bloom(b, p[0] + e * 0.03, p[1] + 0.03 - dip, p[2], 0.05, FLOWER[i % 5]); } i += 1; } } },
    { name: '꼬마전구', icon: '💡', cost: { log: 1, stone: 2, cone: 1 }, build(b) { for (const e of [-1, 1]) { let was = null; for (let i = 0; i <= 14; i += 1) { const p = rim(e, -0.9 + i * 0.128), q = [p[0] + e * 0.05, p[1] - 0.05 - (i % 2 ? 0.07 : 0), p[2]]; if (was) b.log(0, was, q, 0.012, { n: 5, color: 0x6b5348, ends: false, line: false }); was = q; if (i % 2) b.put(0, 'pane', new THREE.SphereGeometry(0.052, 10, 8), { at: [q[0], q[1] - 0.05, q[2]] }); } } } },
  ] },
  { name: '깃대', icon: '🚩', list: [
    { name: '세모 깃발', icon: '🚩', cost: { log: 1, flowerRed: 1 }, build(b) { pole(b); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.72, 0.19); s.lineTo(0, 0.4); s.closePath(); b.put(0, 'plain', new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), { at: [0.45, 1.5, L - 0.17], color: 0xef7f70 }); ball(b, 0.62, 1.7, L - 0.13, 0.07, 0xfff6ea, false, [1, 1, 0.3]); } },
    { name: '바람개비', icon: '🎡', cost: { log: 2, cone: 1 }, build: pole, spin: { at: [0.42, 1.8, L - 0.06], build(b) { for (let i = 0; i < 4; i += 1) { const a = i * PI / 2, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.34, 0); s.lineTo(0.2, 0.22); s.closePath(); b.put(0, 'plain', new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), { rot: [0, 0, a], color: [0xf08c7c, 0xf6d48e, 0x9cc4e6, 0xb9d89a][i] }); } ball(b, 0, 0, 0.03, 0.045, 0xfff6ea); } } },
  ] },
  { name: '뒷자리', icon: '🧺', list: [
    { name: '꽃바구니', icon: '💐', cost: { log: 1, flowerPurple: 2 }, build(b) { const z = 1.36; b.put(0, 'plank', new THREE.CylinderGeometry(0.3, 0.23, 0.26, 16), { at: [0, 0.27, z], color: 0xd9a066 }); b.put(0, 'plain', new THREE.TorusGeometry(0.3, 0.03, 6, 20), { at: [0, 0.4, z], rot: [PI / 2, 0, 0], color: 0xcb9264 }); for (let i = 0; i < 9; i += 1) { const a = i * 2.4, r = 0.075 * Math.sqrt(i) + 0.01; ball(b, Math.cos(a) * r, 0.42, z + Math.sin(a) * r, 0.1, 0x7fb46c, false); bloom(b, Math.cos(a) * r, 0.53 + (i % 3) * 0.03, z + Math.sin(a) * r, 0.055, FLOWER[i % 5]); } } },
    { name: '소풍 바구니', icon: '🧺', cost: { log: 2, acorn: 1 }, build(b) { const z = 1.36; b.box(0, 'plank', [0.62, 0.28, 0.4], { at: [0, 0.28, z], color: 0xd9a066 }); b.box(0, 'plain', [0.66, 0.05, 0.44], { at: [0, 0.44, z], color: 0xfff1e2 }); for (const x of [-0.22, 0, 0.22]) b.box(0, 'plain', [0.09, 0.054, 0.445], { at: [x, 0.442, z], color: 0xf0988a, line: false }); b.put(0, 'plain', new THREE.TorusGeometry(0.24, 0.025, 6, 18, PI), { at: [0, 0.44, z], color: 0xb97f52 }); ball(b, 0.13, 0.52, z - 0.05, 0.075, 0xe9705f); ball(b, -0.12, 0.51, z + 0.04, 0.07, 0xf6cf6a); } },
    { name: '폭신한 방석', icon: '🛋️', cost: { log: 1, flowerYellow: 2 }, build(b) { ball(b, 0, 0.23, 1.32, 0.36, 0xf7b9ae, true, [1.15, 0.34, 0.95]); ball(b, 0.02, 0.4, 1.5, 0.27, 0xfff1d8, true, [1.1, 0.8, 0.4]); ball(b, 0.02, 0.4, 1.385, 0.035, 0xf08c7c, false); } },
  ] },
];
export const PAINTS = Object.values(COLORS).slice(0, BOAT_LOOK[0]);
export const lookOf = (v) => BOAT_LOOK.map((n, i) => (Number.isInteger(v?.[i]) && v[i] >= 0 && v[i] < n ? v[i] : 0));
/** hull(b, 색): 몸통을 그리는 함수 */
export function createDress(kit, hull) {
  const memo = new Map(), part = (k, draw) => { if (!memo.has(k)) memo.set(k, kit.piece(draw)); return memo.get(k).clone(true); };
  return {
    body: (n) => part(`h${n}`, (b) => hull(b, PAINTS[n]?.[2])),
    /** 장식 묶음. 도는 것은 userData.spin */
    deco(look) { const g = new THREE.Group(); SLOTS.forEach((s, i) => { const q = s.list[look[i + 1] - 1]; if (!q) return; g.add(part(`${i}-${look[i + 1]}`, q.build)); if (q.spin) { const w = part(`${i}-${look[i + 1]}s`, q.spin.build); w.position.set(...q.spin.at); g.add(w); g.userData.spin = w; } }); return g; },
  };
}
