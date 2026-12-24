// 산책 도장으로만 받는 몽실이 인형 네 가지: 방에 놓는 모양과, 배낭에 매다는 작은 그림
import * as THREE from './vendor/three.module.min.js';
const PI = Math.PI, INK = 0x5a4038, GOLD = 0xf6cf6a;
/** need: 도장 몇 개에 받는가. 순서가 곧 번호(함께하기에서 0~3으로 알린다) */
export const DOLLS = [
  { k: 'dollcream', need: 3, name: '크림 몽실이 인형', say: '품에 쏙 들어오는 첫 산책 친구예요', s: 0.62, fur: 0xfff1dc, ear: 0xf7b9ae, css: '#fff1dc', earCss: '#f7b9ae' },
  { k: 'dollkeeper', need: 6, name: '등대지기 몽실이 인형', say: '밤바다를 지키는 모자를 썼어요', s: 0.66, fur: 0xd6efe4, ear: 0x9ccfc2, css: '#d6efe4', earCss: '#9ccfc2' },
  { k: 'dollsnow', need: 9, name: '눈섬 몽실이 인형', say: '빨간 목도리가 포근해 보여요', s: 0.66, fur: 0xf6f9ff, ear: 0xbcd6ee, css: '#f6f9ff', earCss: '#bcd6ee' },
  { k: 'dollcrown', need: 12, name: '왕관 몽실이 인형', say: '온 세상을 걸은 사람에게만 와요', s: 1.12, fur: 0xffdfe4, ear: 0xf29cae, css: '#ffdfe4', earCss: '#f29cae' },
];
export const dollAt = (k) => DOLLS.findIndex((d) => d.k === k);
function build(b, d, i) {
  const s = d.s, ball = (x, y, z, sx, sy, sz, color, line = true) => b.put(0, 'plain', new THREE.SphereGeometry(1, 18, 12), { at: [x * s, y * s, z * s], scale: [sx * s, sy * s, sz * s], color, line }), ring = (y, r, t, color, sq = 1) => b.put(0, 'plain', new THREE.TorusGeometry(r * s, t * s, 8, 28), { at: [0, y * s, 0], rot: [PI / 2, 0, 0], scale: [1, 0.9, sq], color });
  ball(0, 0.62, 0, 0.62, 0.58, 0.54, d.fur); for (let n = 0; n < 9; n += 1) { const a = n / 9 * PI * 2 + 0.35; ball(Math.sin(a) * 0.47, 0.36 + (n % 2) * 0.05, Math.cos(a) * 0.4, 0.2, 0.18, 0.18, d.fur, false); } // 몽글몽글한 털
  for (const e of [-1, 1]) {
    ball(e * 0.4, 1.12, 0, 0.18, 0.18, 0.12, d.fur); ball(e * 0.4, 1.12, 0.08, 0.1, 0.1, 0.06, d.ear, false); ball(e * 0.2, 0.76, 0.5, 0.048, 0.07, 0.03, INK, false); ball(e * 0.185, 0.785, 0.527, 0.016, 0.02, 0.01, 0xffffff, false); ball(e * 0.35, 0.63, 0.45, 0.09, 0.055, 0.03, 0xf7a9a0, false);
    ball(e * 0.27, 0.09, 0.32, 0.17, 0.11, 0.21, d.fur); ball(e * 0.56, 0.5, 0.2, 0.12, 0.16, 0.13, d.fur);
  }
  ball(0, 0.67, 0.535, 0.036, 0.027, 0.02, INK, false); for (const e of [-1, 1]) ball(e * 0.045, 0.43, 0.53, 0.055, 0.052, 0.025, 0xf08c8c, false); b.put(0, 'plain', new THREE.ConeGeometry(0.088 * s, 0.11 * s, 12), { at: [0, 0.36 * s, 0.525 * s], rot: [PI, 0, 0], scale: [1, 1, 0.3], color: 0xf08c8c, line: false }); ball(0.42, 0.34, -0.42, 0.13, 0.13, 0.13, GOLD);
  if (i === 1) { b.put(0, 'plain', new THREE.CylinderGeometry(0.33 * s, 0.29 * s, 0.17 * s, 22), { at: [0, 1.22 * s, 0], color: 0xfffaf0 }); ring(1.15, 0.3, 0.05, 0x4d7596); ball(0, 1.13, 0.27, 0.24, 0.03, 0.17, 0x4d7596); ball(0, 1.22, 0.31, 0.06, 0.06, 0.03, GOLD, false); }
  if (i === 2) { ring(0.33, 0.55, 0.1, 0xe2685c); b.box(0, 'plain', [0.2 * s, 0.4 * s, 0.09 * s], { at: [0.3 * s, 0.2 * s, 0.56 * s], rot: [-0.12, 0.3, 0.12], color: 0xe2685c }); b.box(0, 'plain', [0.205 * s, 0.07 * s, 0.1 * s], { at: [0.285 * s, 0.09 * s, 0.575 * s], rot: [-0.12, 0.3, 0.12], color: 0xfff6e2, line: false }); ball(0, 1.2, 0, 0.11, 0.05, 0.1, 0xffffff, false); }
  if (i === 3) { ring(1.17, 0.25, 0.045, GOLD); for (let n = 0; n < 7; n += 1) { const a = n / 7 * PI * 2; b.put(0, 'plain', new THREE.ConeGeometry(0.085 * s, 0.24 * s, 8), { at: [Math.sin(a) * 0.25 * s, 1.3 * s, Math.cos(a) * 0.225 * s], color: GOLD }); ball(Math.sin(a) * 0.25, 1.44, Math.cos(a) * 0.225, 0.04, 0.04, 0.04, n % 2 ? 0x8fcbe6 : 0xef8c8c, false); } ring(0.36, 0.54, 0.05, 0xc9a3e0); }
}
/** 집 꾸미기 목록에 더할 것 */
export const DOLL_FURNI = Object.fromEntries(DOLLS.map((d, i) => [d.k, { name: d.name, icon: '🧸', cat: 0, won: d.need, cost: {}, say: d.say, half: [0.66 * d.s, 0.6 * d.s], act: ['🧸', '인형 꼭 안아 주기'], build: (b) => build(b, d, i) }]));

/** 배낭에 매단 작은 인형. (x, y)는 끈을 맨 자리, r은 몸 반지름 */
export function drawCharm(c, i, x, y, r) {
  const d = DOLLS[i]; if (!d) return; const line = 'rgba(110,72,52,.7)', oval = (f, a, b, w, h, edge = true) => { c.beginPath(); c.ellipse(a, b, w, h, 0, 0, 7); c.fillStyle = f; c.fill(); if (edge) c.stroke(); };
  c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#a8744a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + r * 0.7); c.stroke(); c.translate(x, y + r * 1.6); c.rotate(0.07); c.lineWidth = 2.6; c.strokeStyle = line;
  for (const e of [-1, 1]) { oval(d.css, e * r * 0.62, -r * 0.72, r * 0.32, r * 0.32); oval(d.earCss, e * r * 0.62, -r * 0.7, r * 0.17, r * 0.17, false); oval(d.css, e * r * 0.42, r * 0.84, r * 0.27, r * 0.18); }
  oval(d.css, 0, 0, r, r * 0.92); c.fillStyle = '#5a4038'; for (const e of [-1, 1]) { oval('#5a4038', e * r * 0.33, -r * 0.06, r * 0.09, r * 0.14, false); oval('rgba(247,150,140,.75)', e * r * 0.6, r * 0.18, r * 0.15, r * 0.1, false); } oval('#5a4038', 0, r * 0.1, r * 0.07, r * 0.05, false);
  if (i === 1) { c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(-r * 0.5, -r * 1.36, r, r * 0.5, 5); c.fill(); c.stroke(); c.fillStyle = '#4d7596'; c.beginPath(); c.roundRect(-r * 0.6, -r * 0.96, r * 1.2, r * 0.2, 4); c.fill(); }
  if (i === 2) { c.strokeStyle = '#e2685c'; c.lineWidth = r * 0.27; c.beginPath(); c.arc(0, -r * 0.35, r * 0.95, 0.75, PI - 0.75); c.stroke(); c.beginPath(); c.moveTo(r * 0.42, r * 0.52); c.lineTo(r * 0.5, r * 0.98); c.stroke(); }
  if (i === 3) { c.fillStyle = '#f6cf6a'; c.beginPath(); c.moveTo(-r * 0.48, -r * 0.78); c.lineTo(-r * 0.55, -r * 1.4); c.lineTo(-r * 0.24, -r * 1.08); c.lineTo(0, -r * 1.52); c.lineTo(r * 0.24, -r * 1.08); c.lineTo(r * 0.55, -r * 1.4); c.lineTo(r * 0.48, -r * 0.78); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
