// 관리자 대저택: 남서쪽 큰 섬 언덕 위의 2층 저택. 온 세상에 하나뿐이고 고치거나 허물 수 없다. 실내는 manorin.js
//  좌표는 저택 가운데가 (0, 0), 현관이 +z(남쪽), 1층 바닥이 y=0
import * as THREE from './vendor/three.module.min.js';
import { arch, slab, flowers, lantern } from './housekit.js?v=229';
import { openManor, ITEMS, PANES, HALF } from './manorin.js?v=229';
import { load, MULTI } from './save.js?v=229';
const PI = Math.PI, [HX, HZ] = [HALF[0] + 0.35, HALF[1] + 0.35], TOP = 7.3, PZ = 11.4 /* 현관 마루 끝 */, TX = 12.2, TZ = 8.1, TR = 1.95;
const SITES = [[-233, 230], [-206, 122]]; // 둘째 자리는 첫 자리에 이미 내 집이나 물건이 있을 때만
/** 저택 자리. 나무를 심기 전에 알아야 해서 저장된 집·텐트·물건을 먼저 훑어본다 */
export const SITE = (() => {
  if (MULTI) return SITES[0]; const read = (k) => { try { return JSON.parse(load(k) || 'null'); } catch (_) { return null; } }, L = [...(read('fow:home:v1')?.list || []), ...(read('fow:wood:v1')?.things || []), read('fow:tent:v1')?.pos].filter((o) => o && Number.isFinite(o.x) && Number.isFinite(o.z));
  return SITES.find(([x, z]) => !L.some((o) => Math.abs(o.x - x) < 22 && Math.abs(o.z - z) < 22)) || SITES[0];
})();
/** 여기에는 나무와 바위를 심지 않는다. big: 키 큰 것(풀·꽃은 저택 밑만 비운다) */
export const razed = (x, z, big) => { const a = Math.abs(x - SITE[0]), b = z - SITE[1]; return big ? a < 17.5 && b > -13.5 && b < 15 || a < 5.5 && b > 0 && b < 34 : a < HX + 0.3 && b > -HZ - 0.3 && b < HZ + 3.4 && (b < HZ + 0.3 || a < 3.9); };

export function createManor(g) {
  openManor(); const { scene, player, kit } = g, [X, Z] = SITE; let B = -99; for (let a = -13; a <= 13; a += 1) for (let b = -9; b <= 9; b += 1) B = Math.max(B, g.heightAt(X + a, Z + b)); B += 0.12;
  const land = (x, z) => g.heightAt(X + x, Z + z) - B, RUN = 0.34, UP = 0.17; let steps = 1; while (steps < 24 && land(0, PZ + steps * RUN) < -steps * UP) steps += 1; const END = PZ + steps * RUN;

  // ───────── 부딪힘과 딛는 높이 ─────────
  const rects = [[-HX, HX, -HZ, HZ], ...[-1, 1].flatMap((s) => [[s * 3.5, s * 3.3, HZ, PZ + 0.1], [s * 3.5, s * 1.6, PZ - 0.1, PZ + 0.1], [s * 1.95, s * 1.65, PZ, END]].map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]))];
  function push(wx, wz, rad) { // 닿지 않았으면 받은 값을 그대로 돌려준다. 뺐다 더하면 끝자리가 달라져, 값이 같은지로 '막힌 자리'를 가리는 곳들이 모두 틀린다
    let x = wx - X, z = wz - Z, hit = false; if (Math.abs(x) > 18 || z < -14 || z > END + 3) return [wx, wz];
    for (const s of [-1, 1]) { const dx = x - s * TX, dz = z - TZ, d = Math.hypot(dx, dz), m = TR + 0.1 + rad; if (d < m && d > 1e-4) { hit = true; x = s * TX + dx / d * m; z = TZ + dz / d * m; } }
    for (const [a, b, c, d] of rects) { const qx = Math.max(a, Math.min(b, x)), qz = Math.max(c, Math.min(d, z)), ex = x - qx, ez = z - qz, L = Math.hypot(ex, ez); if (L >= rad) continue; hit = true; if (L > 1e-5) { x = qx + ex / L * rad; z = qz + ez / L * rad; } else { const w = [x - a, b - x, z - c, d - z], i = w.indexOf(Math.min(...w)); if (i === 0) x = a - rad; else if (i === 1) x = b + rad; else if (i === 2) z = c - rad; else z = d + rad; } }
    return hit ? [x + X, z + Z] : [wx, wz];
  }
  const rails = [[-3.5, PZ + 0.1, 3.5, PZ + 0.1, 4.63], ...[-1, 1].flatMap((s) => [[s * 3.5, HZ + 0.1, s * 3.5, PZ + 0.1, 4.63], [s * 3.4, HZ + 0.45, s * 3.4, PZ, 0.87], [s * 1.75, PZ, s * 3.4, PZ, 0.87]])].map(([a, b, c, d, y]) => [a + X, b + Z, c + X, d + Z, y + B]);
  function ground(x, z) { x -= X; z -= Z; if (Math.abs(x) < 3.4 && z > HZ - 0.4 && z <= PZ) return B; if (Math.abs(x) < 1.65 && z > PZ && z < END) return B - (z - PZ) / RUN * UP; return -Infinity; }
  function solid(x, y, z) { // 카메라가 들어가면 안 되는 곳
    x = Math.abs(x - X); y -= B; z -= Z; if (y > 14.4) return false; if (Math.hypot(x - TX, z - TZ) < TR + 0.3 && y < 9) return true; if (x < 3.8 && z > HZ && z < PZ + 0.4 && y > 3.1 && y < 4.8) return true;
    if (x > HX + 0.9 || Math.abs(z) > HZ + 0.9) return false; if (y < TOP) return x < HX + 0.3 && Math.abs(z) < HZ + 0.3; return y - TOP < Math.min((HZ + 1 - Math.abs(z)) * 0.75, (HX + 1 - x) * 0.75);
  }
  function clip(x0, y0, z0, x1, y1, z1) { if (Math.hypot(x0 - X, z0 - Z) > 34) return 1; const hit = (k) => solid(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k); for (let i = 1; i <= 30; i += 1) if (hit(i / 30)) { let a = (i - 1) / 30, b = i / 30; for (let n = 0; n < 7; n += 1) { const c = (a + b) / 2; if (hit(c)) b = c; else a = c; } return Math.max(0.04, a - 0.02); } return 1; }

  // ───────── 모양 ─────────
  const WALL = 0xfff3de, TRIM = 0xfffaf0, WOOD = 0xcb9264, ROOF = [0x7f9fc4, 0x7896bc, 0x89a9cb], GOLD = 0xf6cf6a, STONE = 0xe6ddd2;
  /** 지붕 한 면: 처마 두 끝과 용마루 두 끝 사이를 겹친 널로 덮는다 */
  function slope(b, e0, e1, r0, r1, n) {
    const V = (p) => new THREE.Vector3(...p), mix = (p, q, k) => V(p).lerp(V(q), k), N = V(e1).sub(V(e0)).cross(V(r0).sub(V(e0))).normalize(), flip = N.y < 0; if (flip) N.negate(); const along = V(e1).sub(V(e0)).normalize(), O = V(e0), row = V(r0).sub(V(e0)); row.addScaledVector(along, -row.dot(along)); const deep = row.length();
    for (let i = 0; i < n; i += 1) { const lift = (v, h) => v.clone().addScaledVector(N, h), k0 = i / n, k1 = (i + 1.12) / n, a = lift(mix(e0, r0, k0), 0.06), c = lift(mix(e1, r1, k0), 0.06), d = lift(mix(e1, r1, Math.min(1, k1)), 0.02), e = lift(mix(e0, r0, Math.min(1, k1)), 0.02), a2 = lift(a, -0.06), c2 = lift(c, -0.06), pos = [], uv = [], u = (v) => v.clone().sub(O).dot(along) * 0.4 + i * 0.125;
      const tri = (L, vs) => { const Q = flip ? [L[0], L[2], L[1]] : L, w = flip ? [vs[0], vs[2], vs[1]] : vs; Q.forEach((q, j) => { pos.push(q.x, q.y, q.z); uv.push(u(q), w[j]); }); }; tri([a, c, d], [0.02, 0.02, 0.24]); tri([a, d, e], [0.02, 0.24, 0.24]); tri([a2, c2, c], [0, 0, 0.03]); tri([a2, c, a], [0, 0.03, 0.03]);
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.computeVertexNormals(); b.put(0, 'tile', q, { color: ROOF[i % 3], line: false }); } return deep;
  }
  const lathe = (pts, tu, tv, n = 32) => { const q = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), u = q.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * tu, u.getY(i) * tv); return q; };
  const face = (b, x, y, z, ry, fn) => { b.base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); fn(); b.base = null; }, ball = (b, x, y, z, r, color, sy = r) => b.put(0, 'plain', new THREE.SphereGeometry(1, 14, 10), { at: [x, y, z], scale: [r, sy, r], color });
  /** 창: 덧문과 창틀. box: 아래에 꽃 상자 */
  function glass(b, w, h, box, shut = true) {
    b.put(0, 'pane', new THREE.PlaneGeometry(w, h), { at: [0, 0, 0.05], line: false }); for (const s of [-1, 1]) { b.box(0, 'plain', [0.14, h + 0.26, 0.2], { at: [s * (w / 2 + 0.03), 0, 0.07], color: TRIM }); b.box(0, 'plain', [w + 0.36, 0.15, 0.24], { at: [0, s * (h / 2 + 0.05), 0.08], color: TRIM }); if (shut) b.box(0, 'plank', [0.42, h + 0.08, 0.07], { at: [s * (w / 2 + 0.33), 0, 0.12], color: 0x79a9a4, t: 1.2 }); }
    for (let i = 1; i < 3; i += 1) b.box(0, 'plain', [0.05, h, 0.06], { at: [(i / 3 - 0.5) * w, 0, 0.09], color: TRIM }); b.box(0, 'plain', [w, 0.05, 0.06], { at: [0, h * 0.12, 0.09], color: TRIM }); if (box) flowers(b, 0, 0, -h / 2 - 0.3, 0.16, w + 0.2);
  }
  const root = kit.piece((b) => {
    // 터와 벽
    b.box(0, 'stone', [HX * 2 + 0.5, 5.4, HZ * 2 + 0.5], { at: [0, -2.62, 0], t: 0.5, color: STONE }); b.box(0, 'plain', [HX * 2, TOP - 0.05, HZ * 2], { at: [0, TOP / 2 + 0.03, 0], t: 0.3, color: WALL }); b.box(0, 'stone', [HX * 2 + 0.14, 0.86, HZ * 2 + 0.14], { at: [0, 0.5, 0], t: 0.5, color: 0xf2eae0 });
    for (const [y, h, d] of [[0.98, 0.12, 0.26], [3.62, 0.24, 0.26], [TOP - 0.1, 0.3, 0.5]]) b.box(0, 'plain', [HX * 2 + d, h, HZ * 2 + d], { at: [0, y, 0], color: TRIM });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i += 1) b.box(0, 'stone', [0.72 - i % 2 * 0.2, 0.72, 0.72 - (i + 1) % 2 * 0.2], { at: [s * (HX - 0.22), 1.45 + i * 0.77, -HZ + 0.22], t: 0.8, color: 0xf2eae0 }); // 뒤쪽 모서리돌
    // 창
    for (const P of PANES) { const n = [Math.sin(P.ry), Math.cos(P.ry)], fx = P.x - n[0] * 0.35, fz = P.z - n[1] * 0.35; face(b, fx, P.y, fz, P.ry + PI, () => glass(b, P.w, P.h, P.f === 0 && P.w > 1.2 || P.f === 1 && P.z < 8, P.w < 2.4)); }
    // 네모지붕: 처마는 벽보다 0.9m 나온다
    const ex = HX + 0.9, ez = HZ + 0.9, rh = 6.8, y = TOP - 0.12, rx = ex - ez + 0.6, R = [[-rx, y + rh, 0], [rx, y + rh, 0]]; slope(b, [-ex, y, ez], [ex, y, ez], R[0], R[1], 13); slope(b, [ex, y, -ez], [-ex, y, -ez], R[1], R[0], 13); slope(b, [ex, y, ez], [ex, y, -ez], R[1], R[1], 13); slope(b, [-ex, y, -ez], [-ex, y, ez], R[0], R[0], 13);
    b.box(0, 'plank', [ex * 2, 0.08, ez * 2], { at: [0, y - 0.04, 0], color: 0xffe9cf, line: false }); for (const s of [-1, 1]) { b.box(0, 'plain', [ex * 2 + 0.1, 0.22, 0.12], { at: [0, y, s * ez], color: TRIM }); b.box(0, 'plain', [0.12, 0.22, ez * 2 + 0.1], { at: [s * ex, y, 0], color: TRIM }); for (const q of [-1, 1]) b.log(0, [s * ex, y + 0.14, q * ez], [s * rx, y + rh + 0.12, 0], 0.13, { color: ROOF[1], ends: false }); ball(b, s * rx, y + rh + 0.42, 0, 0.2, GOLD, 0.26); b.log(0, [s * rx, y + rh, 0], [s * rx, y + rh + 1.1, 0], 0.035, { n: 6, color: GOLD }); } b.log(0, [-rx, y + rh + 0.12, 0], [rx, y + rh + 0.12, 0], 0.16, { color: ROOF[1] });
    // 굴뚝
    for (const [cx, cz, h] of [[-7.4, 2.2, 7.0], [7.8, -4.4, 6.0]]) { b.box(0, 'stone', [1.1, h, 0.95], { at: [cx, TOP + h / 2, cz], t: 0.6, color: STONE }); b.box(0, 'stone', [1.34, 0.26, 1.2], { at: [cx, TOP + h, cz], t: 0.6, color: 0xf2eae0 }); for (const s of [-1, 1]) b.put(0, 'plain', new THREE.CylinderGeometry(0.15, 0.19, 0.42, 12), { at: [cx + s * 0.26, TOP + h + 0.33, cz], color: 0xd98d72 }); }
    // 앞 가운데 박공
    const gz = HZ + 0.5, gy = TOP - 0.1, gw = 3.7, gh = 3.3; { const s = new THREE.Shape(); s.moveTo(-gw + 0.3, 0); s.lineTo(gw - 0.3, 0); s.lineTo(0, gh - 0.28); s.closePath(); b.put(0, 'plain', slab(s, 0.5), { at: [0, gy, HZ - 0.12], color: WALL }); } b.box(0, 'plain', [gw * 2, 0.24, 0.62], { at: [0, gy, HZ + 0.12], color: TRIM });
    for (const s of [-1, 1]) { const e = [s * (gw + 0.25), gy - 0.12], a = [...e, gz + 0.35], c = [...e, 5.2], p = [0, gy + gh + 0.1, gz + 0.35], q = [0, gy + gh + 0.1, 1.6]; if (s > 0) slope(b, a, c, p, q, 8); else slope(b, c, a, q, p, 8); b.log(0, [e[0], e[1] + 0.02, gz + 0.32], [0, gy + gh + 0.12, gz + 0.32], 0.1, { color: TRIM, ends: false }); } b.log(0, [0, gy + gh + 0.2, 1.8], [0, gy + gh + 0.2, gz + 0.45], 0.14, { color: ROOF[1] });
    b.put(0, 'pane', new THREE.CircleGeometry(0.62, 28), { at: [0, gy + 1.25, HZ + 0.41], line: false }); b.put(0, 'plain', new THREE.TorusGeometry(0.66, 0.11, 8, 30), { at: [0, gy + 1.25, HZ + 0.42], color: TRIM }); for (const q of [0, PI / 2]) b.box(0, 'plain', [1.24, 0.06, 0.06], { at: [0, gy + 1.25, HZ + 0.45], rot: [0, 0, q], color: TRIM });
    // 앞 모서리의 둥근 탑
    for (const s of [-1, 1]) {
      b.base = new THREE.Matrix4().setPosition(s * TX, 0, TZ); b.put(0, 'stone', lathe([[TR + 0.22, -5], [TR + 0.2, 0], [TR + 0.12, 0.95], [TR, 1.0]], 9, 3), { color: STONE }); b.put(0, 'plain', lathe([[TR, 0.9], [TR, 8.7]], 5, 3), { color: WALL, line: false }); for (const [q, h] of [[0.98, 0.07], [3.62, 0.12], [TOP - 0.1, 0.12], [8.62, 0.16]]) b.put(0, 'plain', new THREE.TorusGeometry(TR + 0.03, h, 8, 36), { at: [0, q, 0], rot: [PI / 2, 0, 0], color: TRIM });
      b.put(0, 'plain', lathe([[0.02, 8.62], [TR + 0.5, 8.62]].reverse(), 4, 1), { color: 0xffe9cf, line: false }); for (let i = 0; i < 8; i += 1) { const r0 = (TR + 0.62) * (1 - i / 8) ** 0.9, r1 = (TR + 0.62) * (1 - (i + 1) / 8) ** 0.9, h0 = 8.6 + i * 0.52; b.put(0, 'tile', lathe([[r0, h0], [r0 + 0.02, h0 + 0.08], [Math.max(0.02, r1 + 0.04), h0 + 0.56]], 9 - i, 0.24, 36), { color: ROOF[i % 3], line: i === 0 }); } ball(b, 0, 12.95, 0, 0.18, GOLD, 0.24); b.log(0, [0, 12.8, 0], [0, 14.3, 0], 0.035, { n: 6, color: GOLD });
      { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(1.05, 0.26); f.lineTo(0, 0.56); f.closePath(); b.put(0, 'plain', slab(f, 0.04), { at: [0.03, 13.65, 0], rot: [0, -0.35, 0], color: s < 0 ? 0xf08c7c : 0xf6cf6a }); }
      for (const [a, q] of [[s * 0.62, 1.95], [s * 0.62, 5.5], [-s * 0.06, 5.5], [s * 1.35, 5.5], [-s * 0.06, 1.95], [s * 1.35, 1.95]]) { b.base = new THREE.Matrix4().makeRotationY(a).setPosition(s * TX + Math.sin(a) * TR, q, TZ + Math.cos(a) * TR); const o = arch(0.86, 1.72), h = arch(0.62, 1.48); o.holes.push(h); b.put(0, 'plain', slab(o, 0.14), { at: [0, -0.86, -0.04], color: TRIM }); b.put(0, 'pane', new THREE.ShapeGeometry(arch(0.66, 1.5), 16), { at: [0, -0.75, 0.03], line: false }); b.box(0, 'plain', [0.05, 1.46, 0.05], { at: [0, -0.02, 0.06], color: TRIM }); b.box(0, 'plain', [0.62, 0.05, 0.05], { at: [0, -0.1, 0.06], color: TRIM }); } b.base = null;
    }
    // 현관 마루와 계단
    const pz = (HZ + PZ) / 2; b.box(0, 'stone', [7.1, 4.6, PZ - HZ + 0.2], { at: [0, -2.32, pz + 0.05], t: 0.5, color: STONE }); b.box(0, 'plank', [6.9, 0.08, PZ - HZ], { at: [0, -0.03, pz], color: 0xe6b98a }); for (let i = 0; i < steps; i += 1) b.box(0, 'stone', [3.3, 2.2, RUN + 0.03], { at: [0, -1.1 - (i + 0.5) * UP, PZ + (i + 0.5) * RUN], t: 0.6, color: i % 2 ? 0xf2eae0 : 0xe9e0d4 });
    for (const s of [-1, 1]) { const y1 = -steps * UP; { const q = new THREE.Shape(); q.moveTo(PZ - 0.1, 0.42); q.lineTo(END, y1 + 0.42); q.lineTo(END, y1 - 2); q.lineTo(PZ - 0.1, y1 - 2); q.closePath(); b.put(0, 'stone', slab(q, 0.3), { at: [s * 1.8 + 0.15, 0, 0], rot: [0, -PI / 2, 0], color: STONE }); } b.box(0, 'stone', [0.5, 1.5, 0.5], { at: [s * 1.8, y1 + 0.1, END], t: 0.8, color: 0xf2eae0 }); ball(b, s * 1.8, y1 + 1.14, END, 0.3, 0x8cc07a, 0.32); for (const [q, e, c] of [[0.18, 0.2, 0xff9aa8], [-0.15, 0.12, 0xfff3ee], [0.02, -0.22, 0xffd36e]]) ball(b, s * 1.8 + q, y1 + 1.32, END + e, 0.07, c); }
    //  기둥과 발코니
    for (const x of [-3.15, -1.85, 1.85, 3.15]) { b.box(0, 'stone', [0.52, 0.4, 0.52], { at: [x, 0.2, PZ - 0.35], t: 0.8, color: 0xf2eae0 }); b.put(0, 'plain', new THREE.CylinderGeometry(0.17, 0.21, 3.1, 18), { at: [x, 1.9, PZ - 0.35], color: TRIM }); b.box(0, 'plain', [0.5, 0.16, 0.5], { at: [x, 3.4, PZ - 0.35], color: TRIM }); }
    b.box(0, 'plain', [7.3, 0.32, PZ - HZ + 0.4], { at: [0, 3.62, pz + 0.12], color: TRIM }); const fence = (x0, z0, x1, z1, y0, h) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.3); for (let i = 0; i <= n; i += 1) { const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; b.put(0, 'plain', new THREE.CylinderGeometry(0.045, 0.065, h, 8), { at: [x, y0 + h / 2, z], color: TRIM, line: i % 2 === 0 }); } const w = Math.abs(x1 - x0) + 0.16, d = Math.abs(z1 - z0) + 0.16; b.box(0, 'plain', [w, 0.1, d], { at: [(x0 + x1) / 2, y0 + h, (z0 + z1) / 2], color: TRIM }); };
    fence(-3.5, PZ + 0.1, 3.5, PZ + 0.1, 3.76, 0.8); for (const s of [-1, 1]) { fence(s * 3.5, HZ + 0.1, s * 3.5, PZ + 0.1, 3.76, 0.8); fence(s * 3.4, HZ + 0.15, s * 3.4, PZ, 0, 0.8); fence(s * 1.75, PZ, s * 3.4, PZ, 0, 0.8); }
    //  현관문
    face(b, 0, 0, HZ, 0, () => { const o = arch(2.2, 3.05), h = arch(1.8, 2.82); o.holes.push(h); b.put(0, 'plain', slab(o, 0.3, 0.03), { at: [0, 0.02, -0.02], color: WOOD }); const q = slab(arch(1.8, 2.82), 0.1), u = q.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * 0.8, u.getY(i) * 0.8); b.put(0, 'plank', q, { at: [0, 0.02, 0.05], color: 0x5f9fa0, line: false }); b.box(0, 'plain', [0.05, 2.7, 0.03], { at: [0, 1.4, 0.16], color: 0x4a7f82 }); for (const s of [-1, 1]) { ball(b, s * 0.14, 1.2, 0.21, 0.06, GOLD); for (const y2 of [0.6, 1.9]) b.box(0, 'plain', [0.6, 0.08, 0.04], { at: [s * 0.5, y2, 0.16], color: GOLD }); lantern(b, 0, s * 1.5, 2.15, 0.34); } });
    // 앞뜰: 디딤돌 길과 등불, 둥근 나무 화분, 산울타리
    for (let i = 0; i < 22; i += 1) { const z = END + 0.7 + i * 0.95, x = Math.sin(i * 1.9) * 0.16, h = land(x, z); if (z > 33 || h + B < g.waterY + 0.6) break; for (const s of [-0.62, 0.62]) b.put(0, 'plain', new THREE.CylinderGeometry(0.5, 0.56, 0.3, 11), { at: [x + s * (1 + (i % 3) * 0.06), h - 0.08, z + (s > 0 ? 0.2 : 0)], rot: [Math.atan((land(x, z + 0.5) - land(x, z - 0.5))), i, 0], scale: [1, 1, 0.84], color: [0xe6ddd2, 0xdcd4ca, 0xf2eae0][(i + (s > 0 ? 1 : 0)) % 3] }); if (i % 5 === 2) for (const s of [-1, 1]) { const lx = s * 2.3, y2 = land(lx, z); b.log(0, [lx, y2 - 0.3, z], [lx, y2 + 1.5, z], 0.06, { n: 8, color: 0x8a6a58 }); b.put(0, 'pane', new THREE.CylinderGeometry(0.15, 0.12, 0.34, 8), { at: [lx, y2 + 1.7, z] }); b.put(0, 'plain', new THREE.ConeGeometry(0.26, 0.24, 8), { at: [lx, y2 + 1.98, z], color: 0x6b5348 }); } }
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i += 1) { const x = s * (4.6 + i * 0.68), z = HZ + 0.75, y2 = land(x, z); if (Math.abs(x) > TX - TR - 0.5) break; b.put(0, 'plain', new THREE.IcosahedronGeometry(1, 2), { at: [x, Math.max(y2, -2.4) + 0.42, z], scale: [0.5, 0.52 + i % 2 * 0.06, 0.44], color: i % 2 ? 0x86b77c : 0x7cae74 }); if (i % 2 === 0) for (const q of [0.1, -0.2]) ball(b, x + q, Math.max(y2, -2.4) + 0.66, z + 0.36, 0.08, [0xff9aa8, 0xfff3ee, 0xffd36e][(i + (q > 0 ? 1 : 0)) % 3]); }
      const x = s * 2.75, z = PZ - 0.9; b.put(0, 'plain', new THREE.CylinderGeometry(0.3, 0.22, 0.5, 16), { at: [x, 0.25, z], color: 0xe59a7c }); b.log(0, [x, 0.4, z], [x, 1.1, z], 0.05, { n: 7, color: 0xb07a50 }); ball(b, x, 1.4, z, 0.42, 0x86b77c); ball(b, x, 1.95, z, 0.27, 0x93c67c); }
  });
  root.position.set(X, B, Z); scene.add(root);
  { const w = 1.9, h = 0.62, t = g.makeTexture(380, 124, (c) => { c.fillStyle = '#e6bd84'; c.beginPath(); c.roundRect(6, 6, 368, 112, 26); c.fill(); c.lineWidth = 7; c.strokeStyle = '#7a4c36'; c.stroke(); c.fillStyle = '#6b4a34'; c.font = '700 44px Gowun Dodum, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('관리자 대저택', 190, 64); }), post = kit.piece((b) => { for (const s of [-0.6, 0.6]) b.log(0, [s, -0.5, 0], [s, 1.0, 0], 0.06, { color: WOOD }); b.box(0, 'plank', [w + 0.04, h + 0.02, 0.08], { at: [0, 1.05, 0], color: 0xd9a876 }); }), sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: true })), sx = 3.5, sz = END + 1.2; sign.position.set(0, 1.05, 0.06); post.add(sign); post.position.set(X + sx, g.heightAt(X + sx, Z + sz), Z + sz); post.rotation.y = -0.25; scene.add(post); post.userData.sign = sign; root.userData.sign = sign; }

  // ── 자리 비우기: 풀, 주울 것
  g.shared.uHomeA.value[6].set(X, Z + 1.6, HX + 0.4, HZ + 2.0); g.shared.uHomeB.value[6].set(1, 0); for (let i = g.pickups.length - 1; i >= 0; i -= 1) { const p = g.pickups[i]; if (!p.once && Math.abs(p.x - X) < HX + 2.4 && p.z > Z - HZ - 1 && p.z < Z + END + 0.5) { g.setVisible(p, false); g.pickups.splice(i, 1); } }
  const home = { k: 'manor', x: X, z: Z, y: B, dir: 0, fixed: true, lamp: true, items: ITEMS.map((o) => ({ ...o })), kit: { parts: [root] }, out: (d) => [X, Z + HZ + 0.55 + d] };
  return {
    root, x: X, z: Z, base: B, rails, eaves: [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [X + a * (HX + 0.94), B + TOP - 0.16, Z + b * (HZ + 0.94)]), home, push, ground, clip, half: [HX, HZ], end: END,
    front: { x: X, z: Z + END + 3, yaw: 0 }, near: (p = player) => Math.abs(p.x - X) < 18 && p.z > Z - 14 && p.z < Z + END + 4,
    atDoor: () => Math.abs(player.x - X) < 1.5 && player.z > Z + HZ && player.z < Z + HZ + 2.3 && player.y > B - 0.6 && player.y < B + 2.4 /* 발코니나 지붕 위에서는 아니다 */,
    update(tint) { root.userData.sign.material.color.copy(tint); },
  };
}
