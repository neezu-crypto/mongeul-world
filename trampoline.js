// 트램펄린: 깊은 숲 안쪽 빈터에 하나. 돌아다니다 만난다. 서쪽 계단이나 점프로 올라가고, 스페이스를 누르고 있으면 점점 높이 뛴다.
//  다른 사람에게는 이번에 뛰어오르는 높이만 보낸다(높이가 바뀔 때만). 받은 쪽이 오르내림을 이어 그린다
import * as THREE from './vendor/three.module.min.js';
import { TRAMP } from './shared.js?v=215';
import { load, MULTI } from './save.js?v=215';
import { bounce } from './laws.js?v=215';
const PI = Math.PI, W = TRAMP.w, D = TRAMP.d, PAD = 0.3, G = 13, REST = 0.2 /* 천에 닿아 있는 시간 */, MAX = 9 /* 가장 빠르게 튀어오르는 빠르기 */, LANE = 0.6, TREAD = 0.36;
const SITES = [[TRAMP.x, TRAMP.z], [129, -148], [222, 204]]; // 뒤의 자리는 첫 자리에 이미 내 집이나 물건이 있을 때만
const SITE = (() => {
  if (MULTI) return SITES[0]; const read = (k) => { try { return JSON.parse(load(k) || 'null'); } catch (_) { return null; } }, homes = read('fow:home:v1')?.list || [], L = [...(read('fow:wood:v1')?.things || []), read('fow:tent:v1')?.pos], hit = (o, x, z, m) => o && Number.isFinite(o.x) && Math.abs(o.x - x) < W + m && Math.abs(o.z - z) < D + m;
  return SITES.find(([x, z]) => !homes.some((o) => hit(o, x, z, 6)) && !L.some((o) => hit(o, x, z, 1.6))) || SITES[0];
})();

export function createTrampoline(g) {
  const { scene, player, kit, sound } = g, [X, Z] = SITE, land = (x, z) => g.heightAt(X + x, Z + z);
  let top = -99; for (let a = -W; a <= W; a += 0.4) for (let b = -D; b <= D; b += 0.4) top = Math.max(top, land(a, b)); const Y = top + 0.72, foot = land(-W - 0.7, 0), N = Math.max(2, Math.round((Y - foot) / 0.27) - 1), LONG = N * TREAD;
  for (let i = g.pickups.length - 1; i >= 0; i -= 1) { const p = g.pickups[i]; if (!p.once && p.x > X - W - LONG - 0.4 && p.x < X + W + 0.5 && Math.abs(p.z - Z) < D + 0.5) { g.setVisible(p, false); g.pickups.splice(i, 1); } } // 천 밑에 깔린 것은 치운다
  const onBed = (x, z, m = 0) => Math.abs(x - X) < W + m && Math.abs(z - Z) < D + m, lane = (x, z, m = 0) => Math.abs(z - Z) < LANE + m && x <= X - W + 0.1 && x > X - W - LONG - m;
  const stair = (i) => foot + (Y - foot) * (i + 1) / (N + 1); // 바깥에서 i번째 디딤판
  const ground = (x, z) => (onBed(x, z) ? Y : lane(x, z) ? Math.max(g.heightAt(x, z), stair(Math.min(N - 1, Math.max(0, Math.floor((x - (X - W - LONG)) / TREAD))))) : -Infinity);
  /** 부딪힘. me: 내가 걷는 중이면 계단이나 천 위에서는 막지 않는다. 닿지 않으면 받은 값 그대로 */
  function push(wx, wz, rad, me) {
    if (me && (player.y > Y - 0.35 || lane(wx, wz) || (on && onBed(player.x, player.z)))) return [wx, wz]; // 천이 깊이 눌려 발이 내려가도 옆에서 부딪힌 것이 아니다
    const r = me ? 0.15 : rad, west = me ? W : W + LONG; if (wx > X + W + r || wx < X - west - r || Math.abs(wz - Z) > D + r) return [wx, wz];
    const L = [[X + W + r - wx, X + W + r, wz], [wx - (X - west - r), X - west - r, wz], [Z + D + r - wz, wx, Z + D + r], [wz - (Z - D - r), wx, Z - D - r]].sort((a, b) => a[0] - b[0])[0]; return L[0] > 0 ? [L[1], L[2]] : [wx, wz];
  }

  // ───────── 모양 ─────────
  const frame = kit.piece((b) => {
    const C = [0xffb9c0, 0xfff1d2, 0xa9dcc4, 0xffd98a], rod = (p, q, r, color) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), 'YXZ'), c = A.add(B).multiplyScalar(0.5); b.put(0, 'plain', new THREE.CylinderGeometry(r, r, d.length(), 10), { at: [c.x, c.y, c.z], rot: [e.x, e.y, e.z], color }); };
    //  다리와 테
    for (const x of [-W + 0.22, 0, W - 0.22]) for (const s of [-1, 1]) { const z = s * (D - 0.16), y = land(x, z); rod([x, y - 0.2, z], [x, Y - 0.08, z], 0.055, 0xe6eef0); b.put(0, 'plain', new THREE.CylinderGeometry(0.1, 0.12, 0.1, 12), { at: [x, y + 0.05, z], color: 0x7f9aa6 }); }
    for (const s of [-1, 1]) { rod([-W + 0.2, Y - 0.1, s * (D - 0.16)], [W - 0.2, Y - 0.1, s * (D - 0.16)], 0.05, 0xe6eef0); rod([s * (W - 0.2), Y - 0.1, -D + 0.16], [s * (W - 0.2), Y - 0.1, D - 0.16], 0.05, 0xe6eef0); }
    //  스프링을 덮는 폭신한 테두리: 파스텔 색 조각을 이어 붙인다
    const cushion = (w, d, x, z, color) => { const r = 0.07, s = new THREE.Shape(), a = w / 2 - r, c = d / 2 - r; s.moveTo(-a, -c - r); s.lineTo(a, -c - r); s.absarc(a, -c, r, -PI / 2, 0); s.lineTo(a + r, c); s.absarc(a, c, r, 0, PI / 2); s.lineTo(-a, c + r); s.absarc(-a, c, r, PI / 2, PI); s.lineTo(-a - r, -c); s.absarc(-a, -c, r, PI, PI * 1.5); b.put(0, 'plain', new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 4 }), { at: [x, Y - 0.045, z], rot: [-PI / 2, 0, 0], color }); };
    const nx = 6, lx = (W * 2 - 0.02) / nx, nz = 3, lz = (D * 2 - PAD * 2) / nz; for (const s of [-1, 1]) { for (let i = 0; i < nx; i += 1) cushion(lx - 0.05, PAD - 0.045, -W + lx * (i + 0.5), s * (D - PAD / 2), C[(i + (s > 0 ? 0 : 2)) % 4]); for (let i = 0; i < nz; i += 1) cushion(PAD - 0.045, lz - 0.05, s * (W - PAD / 2), -D + PAD + lz * (i + 0.5), C[(i + (s > 0 ? 3 : 1)) % 4]); }
    //  나무 계단
    for (let i = 0; i < N; i += 1) { const x = -W - LONG + TREAD * (i + 0.5), y = stair(i); b.box(0, 'plank', [TREAD + 0.05, 0.07, LANE * 2], { at: [x, y - 0.035, 0], color: 0xd9a876 }); for (const s of [-1, 1]) b.box(0, 'plank', [0.09, y - land(x, 0) + 0.25, 0.09], { at: [x, (y - 0.07 + land(x, 0) - 0.25) / 2, s * (LANE - 0.12)], color: 0xb98459 }); }
  }); frame.position.set(X, 0, Z);
  //  천
  const HX = W - PAD + 0.03, HZ = D - PAD + 0.03, geo = new THREE.PlaneGeometry(HX * 2, HZ * 2, 30, 18).rotateX(-PI / 2), pos = geo.attributes.position; geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3));
  const cloth = g.makeTexture(768, 448, (c) => { c.fillStyle = '#5f86a6'; c.fillRect(0, 0, 768, 448); c.lineWidth = 2; for (let i = 0; i < 768; i += 8) { c.strokeStyle = i % 16 ? 'rgba(255,255,255,.05)' : 'rgba(30,50,80,.07)'; c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 448); c.stroke(); if (i < 448) { c.beginPath(); c.moveTo(0, i); c.lineTo(768, i); c.stroke(); } }
    c.strokeStyle = 'rgba(255,250,236,.85)'; c.lineWidth = 9; c.beginPath(); c.roundRect(40, 40, 688, 368, 46); c.stroke(); c.save(); c.translate(384, 224); c.fillStyle = 'rgba(255,250,236,.92)'; c.beginPath(); for (let i = 0; i < 10; i += 1) { const a = i / 10 * PI * 2 - PI / 2, r = i % 2 ? 52 : 96; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = 'rgba(255,250,236,.92)'; c.stroke(); c.fill(); c.fillStyle = '#5f86a6'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 24, -4, 7, 10, 0, 0, 7); c.fill(); } c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#5f86a6'; c.beginPath(); c.arc(0, 8, 13, 0.3, PI - 0.3); c.stroke(); c.restore(); });
  const base = kit.mat('plain'), skin = new THREE.ShaderMaterial({ uniforms: { ...base.uniforms, uMap: { value: cloth } }, vertexShader: base.vertexShader, fragmentShader: base.fragmentShader, vertexColors: true, side: THREE.DoubleSide }), mat = new THREE.Mesh(geo, skin); mat.position.set(X, Y - 0.035, Z); mat.frustumCulled = false;
  //  풀밭에 드리운 그늘
  const sg = new THREE.PlaneGeometry(W * 2 + 0.5, D * 2 + 0.5, 12, 8).rotateX(-PI / 2), sp = sg.attributes.position; for (let i = 0; i < sp.count; i += 1) sp.setY(i, land(sp.getX(i), sp.getZ(i)) + 0.05); const shade = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: g.makeTexture(128, 80, (c) => { c.filter = 'blur(7px)'; c.fillStyle = '#24402c'; c.fillRect(14, 14, 100, 52); }), transparent: true, opacity: 0.42, depthWrite: false })); shade.position.set(X, 0, Z); shade.renderOrder = 1;
  const all = new THREE.Group(); all.add(shade, frame, mat); scene.add(all);

  // ───────── 천의 출렁임 ─────────
  const dents = new Map(); let flat = true; // 누구 → { x, z, d 지금 깊이, a 떨림의 세기, t }
  const dent = (id) => { let q = dents.get(id); if (!q) dents.set(id, q = { x: 0, z: 0, d: 0, a: 0, t: 0 }); return q; }, give = (x, z) => Math.min(1, Math.max(0, Math.min(W - Math.abs(x - X), D - Math.abs(z - Z)) - PAD * 0.6) / 0.55);
  const press = (id, x, z, d) => { const q = dent(id); q.x = x - X; q.z = z - Z; q.d = d; q.a = 0; }, let_go = (id, a) => { const q = dent(id); q.d = 0; q.a = a; q.t = 0; };
  function ripple(dt) {
    const L = []; for (const [id, q] of dents) { let d = q.d; if (q.a) { q.t += dt; d = -q.a * Math.sin(q.t * 27) * Math.exp(-q.t * 5.5); if (q.t > 1) dents.delete(id); } else if (d < 0.001) dents.delete(id); if (Math.abs(d) > 0.001) L.push([Math.max(-HX + 0.3, Math.min(HX - 0.3, q.x)), Math.max(-HZ + 0.3, Math.min(HZ - 0.3, q.z)), d]); }
    if (!L.length && flat) return; flat = !L.length; const side = (v, c, h) => (v < c ? (v + h) / (c + h) : (h - v) / (h - c));
    for (let i = 0; i < pos.count; i += 1) { const x = pos.getX(i), z = pos.getZ(i); let y = 0; for (const [a, b, d] of L) { const k = Math.max(0, side(x, a, HX) * side(z, b, HZ)); y -= d * k * (0.55 + 0.45 * k); } pos.setY(i, y); } pos.needsUpdate = true; geo.computeVertexNormals();
  }

  // ───────── 나 ─────────
  let c = null, apex = 0, on = false, told = false, mine = 0 /* 내가 구른 힘으로 낸 빠르기 */; const deep = (v) => Math.min(0.46, 0.1 + v * 0.04);
  /** 한 장면. 트램펄린이 내 높이를 정했으면 true(보통 점프·중력을 건너뛴다) */
  function step(dt, space) {
    const P = player; if (!onBed(P.x, P.z)) { if (on) { let_go('me', c ? 0.05 : 0.02); on = false; } c = null; apex = 0; return false; }
    if (!on) { on = true; apex = Math.max(0, P.y - Y); if (!told) { told = true; g.toast('🤸 스페이스를 누르고 있으면 점점 높이 뛰어요', 4200); } }
    if (!c) { if (P.y + (P.vy - G / 2 * dt) * dt > Y) return false; const v = Math.max(0, -P.vy); if (v > 1.5 || space) { c = { t: 0, v, space: false, k: give(P.x, P.z) }; sound.boing('in', Math.min(1.3, v / MAX)); } else { P.y = Y - 0.05 * give(P.x, P.z); P.vy = 0; P.onGround = true; apex = 0; press('me', P.x, P.z, 0.05); return true; } }
    c.t += dt; c.space ||= space; P.onGround = false; P.vy = 0;
    if (c.t < REST) { const d = deep(c.v) * give(P.x, P.z) * Math.sin(PI * c.t / REST); P.y = Y - d; press('me', P.x, P.z, d); return true; }
    const far = c.v > MAX && c.v > mine + 0.3 /* 더 높은 데서 떨어져 온 힘 */, out = c.space ? (far ? bounce(c.v, 1, 1) : Math.min(MAX, bounce(Math.max(c.v, 4), 1, 1))) : bounce(c.v, 0.72), s = c.t - REST; c = null; if (out < 1.7) { P.y = Y; P.onGround = true; apex = 0; return true; }
    mine = out; P.vy = out - G * s; P.y = Y + out * s - G / 2 * s * s; apex = out * out / G / 2; let_go('me', 0.05 + out * 0.012); sound.boing('out', Math.min(1.3, out / MAX)); return true;
  }
  /** 뛰는 동안에는 옆으로 움직여도 천 안에 머문다. 가만히 서 있을 때는 어디로든 내려갈 수 있다 */
  function hold(x, z) { if (!on || (!c && player.onGround)) return null; const a = W - 0.3, b = D - 0.3; return [Math.min(X + a, Math.max(X - a, x)), Math.min(Z + b, Math.max(Z - b, z))]; }
  /** 다른 사람에게 알릴 내 높이: 뛰는 동안은 이번에 닿을 꼭대기 */
  const report = () => (on ? Math.round((Y + apex) * 100) / 100 : player.y);

  // ───────── 다른 사람 ─────────
  /** 받은 꼭대기 높이로 오르내림을 이어 그린다. 돌려주는 값은 지금 발 높이 */
  function other(q, x, z, y, dt) {
    const h = Math.max(0, y - Y); let o = q.hop; if (!o || !o.h) { if (h < 0.1) { q.hop = null; return Y; } o = q.hop = { t: REST, h }; let_go(q.id, 0.1); }
    o.t += dt; const v = Math.sqrt(o.h * G * 2), len = REST + v * 2 / G;
    if (o.t >= len) { o.t = Math.min(o.t - len, REST * 0.5); o.h = h < 0.1 ? 0 : h; g.hear(x, z, () => sound.boing('in', v / MAX)); if (!o.h) { q.hop = null; let_go(q.id, 0.05); return Y; } }
    if (o.t < REST) { const d = deep(Math.sqrt(o.h * G * 2)) * give(x, z) * Math.sin(PI * o.t / REST); press(q.id, x, z, d); o.up = false; return Y - d; } if (!o.up) { o.up = true; let_go(q.id, 0.05 + v * 0.012); g.hear(x, z, () => sound.boing('out', v / MAX)); } const s = o.t - REST; return Y + Math.max(0, v * s - G / 2 * s * s);
  }
  return { x: X, z: Z, y: Y, obj: all, ground, push, onBed, hold, step, report, other, update: ripple, get on() { return on; }, get resting() { return on && !c && player.onGround; } };
}
