// 정원 미로: 대저택 뒤뜰의 산울타리 미로. 온 세상에 하나뿐이고 길은 늘 같다(MAZE_SEED). 남쪽이 입구, 북쪽이 출구, 가운데에 몽실이 나무가 있다.
//  좌표는 미로 가운데가 (0, 0), +z가 남쪽(대저택 쪽). 울타리와 바닥은 땅의 높낮이를 따라간다
import * as THREE from './vendor/three.module.min.js';
import { slab, arch } from './housekit.js?v=229';
import { SITE as MANOR_AT } from './manor.js?v=229';
import { MAZE } from './shared.js?v=229';
import { load, MULTI } from './save.js?v=229';
const PI = Math.PI, COLS = 11, ROWS = 9, P = 2.4 /* 한 칸 */, T = 0.44 /* 울타리 반 두께 */, TALL = 2.5, W = COLS * P / 2, D = ROWS * P / 2, IN = 2, OUT = 8, MAZE_SEED = 1, FLOOR = 0.1;
const SITES = [[MAZE.x, MAZE.z], [-212, 131]]; // 둘째 자리는 첫 자리에 이미 내 집이나 물건이 있을 때만
export const SITE = (() => {
  if (MULTI) return SITES[0]; const read = (k) => { try { return JSON.parse(load(k) || 'null'); } catch (_) { return null; } }, L = [...(read('fow:home:v1')?.list || []), ...(read('fow:wood:v1')?.things || []), read('fow:tent:v1')?.pos].filter((o) => o && Number.isFinite(o.x) && Number.isFinite(o.z));
  return SITES.find(([x, z]) => Math.hypot(x - MANOR_AT[0], z - MANOR_AT[1]) > 28 && !L.some((o) => Math.abs(o.x - x) < W + 5 && Math.abs(o.z - z) < D + 5)) || SITES[0];
})();
/** 미로 안과 입구·출구 앞에는 아무것도 심지 않는다 */
export const inMaze = (x, z, m = 0) => { const a = x - SITE[0], b = z - SITE[1]; return Math.abs(a) < W + 0.7 + m && Math.abs(b) < D + 0.7 + m; };
export const cleared = (x, z, big) => { const a = x - SITE[0], b = z - SITE[1]; return inMaze(x, z, big ? 2.4 : 0) || (b > 0 ? Math.abs(a - gate(IN)) < 2.2 && b < D + (big ? 7 : 2) : Math.abs(a - gate(OUT)) < 2.2 && -b < D + (big ? 6 : 2)); };
const gate = (c) => (c + 0.5) * P - W;

/** 길 내기. south[r][c]: 칸 (c, r)의 남쪽 벽, east[r][c]: 동쪽 벽. 가운데 3×3칸은 트인 뜰 */
function plan() {
  let s = MAZE_SEED; const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }, yard = (c, r) => Math.abs(c - 5) < 2 && Math.abs(r - 4) < 2, id = (c, r) => r * COLS + c;
  for (let go = 0; go < 4000; go += 1) {
    const south = Array.from({ length: ROWS }, () => Array(COLS).fill(true)), east = Array.from({ length: ROWS }, () => Array(COLS).fill(true)), seen = new Set(), next = (c, r) => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < COLS && b < ROWS);
    const cut = (a, b, c, d) => { if (a === c) south[Math.min(b, d)][a] = false; else east[b][Math.min(a, c)] = false; }, shut = (a, b, c, d) => (a === c ? south[Math.min(b, d)][a] : east[b][Math.min(a, c)]);
    for (let r = 3; r < 6; r += 1) for (let c = 4; c < 7; c += 1) { seen.add(id(c, r)); if (c < 6) cut(c, r, c + 1, r); if (r < 5) cut(c, r, c, r + 1); }
    //  뜰로 드는 문은 둘: 하나는 입구 쪽, 하나는 출구 쪽 길에서
    const grow = (c0, r0) => { const st = [[c0, r0]]; seen.add(id(c0, r0)); while (st.length) { const [c, r] = st.at(-1), L = next(c, r).filter(([a, b]) => !seen.has(id(a, b))); if (!L.length) { st.pop(); continue; } const [a, b] = L[Math.floor(rnd() * L.length)]; cut(c, r, a, b); seen.add(id(a, b)); st.push([a, b]); } };
    grow(IN, ROWS - 1); if (seen.size < COLS * ROWS) continue;
    const way = (c0, r0, c1, r1) => { const from = new Map([[id(c0, r0), null]]), q = [[c0, r0]]; for (const [c, r] of q) { if (c === c1 && r === r1) break; for (const [a, b] of next(c, r)) if (!shut(c, r, a, b) && !from.has(id(a, b))) { from.set(id(a, b), [c, r]); q.push([a, b]); } } if (!from.has(id(c1, r1))) return null; const L = []; for (let p = [c1, r1]; p; p = from.get(id(...p))) L.unshift(p); return L; };
    const rim = []; for (let r = 3; r < 6; r += 1) for (let c = 4; c < 7; c += 1) for (const [a, b] of next(c, r)) if (!yard(a, b)) rim.push([c, r, a, b]); const lens = rim.map(([, , a, b]) => [way(IN, ROWS - 1, a, b).length, way(a, b, OUT, 0).length]);
    //  입구에서 먼 문과 출구에서 먼 문을 하나씩: 뜰을 지나가야 가장 빠르되 너무 짧지는 않게
    const direct = way(IN, ROWS - 1, OUT, 0).length; let best = null; for (let i = 0; i < rim.length; i += 1) for (let j = 0; j < rim.length; j += 1) { if (i === j) continue; const n = lens[i][0] + lens[j][1] + 3; if (n < direct && n >= 34 && n <= 44 && lens[i][0] > 12 && lens[j][1] > 12 && (!best || n > best[0])) best = [n, i, j]; }
    if (!best) continue; for (const k of best.slice(1)) cut(...rim[k]); south[ROWS - 1][IN] = false; return { south, east, path: way(IN, ROWS - 1, OUT, 0) };
  }
  throw new Error('미로를 만들지 못했어요');
}

export function createMaze(g) {
  const { scene, player, kit } = g, [X, Z] = SITE, M = plan(), land = (x, z) => g.heightAt(X + x, Z + z), nx = (i) => i * P - W, nz = (j) => j * P - D;
  //  격자점 사이의 울타리. across[j][i]: (i, j)→(i+1, j), down[j][i]: (i, j)→(i, j+1)
  const across = Array.from({ length: ROWS + 1 }, (_, j) => Array.from({ length: COLS }, (__, i) => (j === 0 ? i !== OUT : M.south[j - 1][i]))), down = Array.from({ length: ROWS }, (_, j) => Array.from({ length: COLS + 1 }, (__, i) => (i === 0 ? true : M.east[j][i - 1])));

  // ───────── 부딪힘 ─────────
  /** 닿지 않았으면 받은 값을 그대로 돌려준다(값이 같은지로 '막힌 자리'를 가리는 곳들이 있다) */
  function push(wx, wz, rad) {
    let x = wx - X, z = wz - Z, hit = false; const far = T + rad; if (Math.abs(x) > W + far + 0.1 || Math.abs(z) > D + far + 0.1) return [wx, wz];
    const rect = (a, b, c, d) => { const qx = Math.max(a, Math.min(b, x)), qz = Math.max(c, Math.min(d, z)), ex = x - qx, ez = z - qz, L = Math.hypot(ex, ez); if (L >= far) return; hit = true; if (L > 1e-5) { x = qx + ex / L * far; z = qz + ez / L * far; } else if (b - a > d - c) z = qz + (wz - Z >= qz ? far : -far); else x = qx + (wx - X >= qx ? far : -far); };
    const n = Math.ceil(far / P); for (let pass = 0; pass < 2; pass += 1) { const i0 = Math.floor((x + W) / P), j0 = Math.floor((z + D) / P); for (let j = Math.max(0, j0 - n); j <= Math.min(ROWS, j0 + n + 1); j += 1) for (let i = Math.max(0, i0 - n); i <= Math.min(COLS, i0 + n + 1); i += 1) { if (across[j]?.[i]) rect(nx(i), nx(i + 1), nz(j), nz(j)); if (down[j]?.[i]) rect(nx(i), nx(i), nz(j), nz(j + 1)); } }
    for (const [a, b, r] of posts) { const dx = x - a, dz = z - b, d = Math.hypot(dx, dz), m = r + rad; if (d < m && d > 1e-4) { hit = true; x = a + dx / d * m; z = b + dz / d * m; } }
    return hit ? [x + X, z + Z] : [wx, wz];
  }
  const posts = [[0, 0, 1.15]]; // 가운데 몽실이 나무
  const within = (x, z) => Math.abs(x - X) < W && Math.abs(z - Z) < D;
  const ground = (x, z) => (within(x, z) ? g.heightAt(x, z) + FLOOR : -Infinity);

  // ───────── 울타리 모양 ─────────
  const wave = (x, y, z) => Math.sin(x * 3.1 + y * 1.7) * Math.sin(z * 3.3 - y * 1.3) * 0.5 + Math.sin(x * 6.3 + z * 5.1 + y * 5.7) * 0.32 + Math.sin(y * 7.1 + x * 2.3 - z * 2.9) * 0.22;
  const pos = [], uv = [], col = [], idx = [], SIDE = [[1, -0.6], [1.0, 0.12], [1.06, 0.7], [1.05, 1.4], [1.03, 1.9], [0.94, 2.2], [0.64, 2.43], [0.24, TALL]], RING = [...SIDE.map(([a, y]) => [-a, y]), ...[...SIDE].reverse()], c1 = new THREE.Color(), DARK = new THREE.Color(0x5f9a63), MID = new THREE.Color(0x86bd74), TOPC = new THREE.Color(0xa6d185);
  function hedge(x0, z0, x1, z1) {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, end = T * 0.96, n = Math.round(L / 0.42), at = [-end, -end * 0.8, -end * 0.4, ...Array.from({ length: n + 1 }, (_, i) => i / n * L), L + end * 0.4, L + end * 0.8, L + end], base = pos.length / 3, K = RING.length, low = uz ? 0.035 : 0;
    at.forEach((s) => { const e = Math.max(0, -s, s - L) / end, w = Math.sqrt(Math.max(0.004, 1 - e * e)); let v = 0; RING.forEach(([a, y], k) => {
      let x = x0 + ux * s - uz * a * T * w, z = z0 + uz * s + ux * a * T * w; const h = y > 0.2 ? y - (1 - w) * 0.34 * (y / TALL) - low : y, b = y > 0 ? wave(x + X, h, z + Z) * 0.085 : 0, o = Math.sign(a) * b * w, gy = land(x, z);
      x += -uz * o + (e ? ux * b * Math.sign(s) : 0); z += ux * o + (e ? uz * b * Math.sign(s) : 0); pos.push(x, gy + h + (y > 2.1 ? b * 0.9 : 0), z); if (k) v += Math.hypot((a - RING[k - 1][0]) * T, y - RING[k - 1][1]); uv.push(s * 0.42 + x0 * 0.13, v * 0.42);
      c1.copy(DARK).lerp(MID, Math.min(1, Math.max(0, y / 1.3))).lerp(TOPC, Math.max(0, (y - 1.5) / 1.0)).multiplyScalar(1 + b * 1.6); col.push(c1.r, c1.g, c1.b); }); });
    for (let i = 0; i + 1 < at.length; i += 1) for (let k = 0; k + 1 < K; k += 1) { const a = base + i * K + k, b = a + 1, c = a + K, d = c + 1; idx.push(a, b, c, b, d, c); }
  }
  const runs = []; for (let j = 0; j <= ROWS; j += 1) for (let i = 0; i < COLS; i += 1) if (across[j][i] && !across[j][i - 1]) { let e = i; while (across[j][e + 1]) e += 1; runs.push([nx(i), nz(j), nx(e + 1), nz(j)]); } for (let i = 0; i <= COLS; i += 1) for (let j = 0; j < ROWS; j += 1) if (down[j][i] && !down[j - 1]?.[i]) { let e = j; while (down[e + 1]?.[i]) e += 1; runs.push([nx(i), nz(j), nx(i), nz(e + 1)]); }
  for (const r of runs) hedge(...r);
  //  울타리에 핀 꽃: 울타리와 한 몸이라 함께 비친다
  { let s = 77; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }, bud = new THREE.OctahedronGeometry(1, 1).attributes.position, PINK = [0xff9fb4, 0xfff4ee, 0xffd978, 0xf7b7d8]; for (const [x0, z0, x1, z1] of runs) { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let i = 0; i < L * 0.9; i += 1) { const a = r() * L, sd = r() < 0.5 ? -1 : 1, y = 0.5 + r() * 1.6, off = T * 1.1 * sd, x = x0 + ux * a - uz * off, z = z0 + uz * a + ux * off, k = 0.055 + r() * 0.03, h = land(x, z) + y, base = pos.length / 3; c1.set(PINK[Math.floor(r() * 4)]); for (let q = 0; q < bud.count; q += 1) { pos.push(x + bud.getX(q) * k, h + bud.getY(q) * k, z + bud.getZ(q) * k); uv.push(0.02, 0.98); col.push(c1.r, c1.g, c1.b); idx.push(base + q); } } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const leaf = g.makeTexture(256, 256, (c) => { let s = 9; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; c.fillStyle = '#e4e8dc'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 150; i += 1) { const x = r() * 256, y = r() * 256, q = 9 + r() * 9, a = r() * 6.3, k = r(); c.fillStyle = k < 0.42 ? 'rgba(178,200,176,.75)' : k < 0.8 ? 'rgba(255,255,246,.9)' : 'rgba(214,226,190,.9)'; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + ox, y + oy, q, q * 0.56, a, 0, 7); c.fill(); } } c.fillStyle = '#ffffff'; c.fillRect(0, 0, 12, 12); }); leaf.wrapS = leaf.wrapT = THREE.RepeatWrapping;
  //  카메라와 나 사이를 가리는 울타리는 흩어져 비친다. 내 앞쪽 울타리는 그대로라 길은 미리 보이지 않는다
  const uCut = { value: -1 }, thin = (m) => new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, uCut }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader.replace('void main() {', 'uniform float uCut; void main() { if (vD < uCut && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > max(0.0, 1.0 - (uCut - vD) * 6.0)) discard;'), side: m.side, vertexColors: m.vertexColors });
  const skin = thin(kit.mat('plain')); skin.side = THREE.DoubleSide; /* 비칠 때 속이 비어 보이지 않게 */ skin.uniforms.uMap = { value: leaf }; const green = new THREE.Mesh(geo, skin), edge = new THREE.Mesh(geo, thin(kit.mat('line')));

  // ───────── 바닥: 땅을 따라가는 모랫길 ─────────
  const floor = (() => { const nX = COLS * 2, nZ = ROWS * 2, q = new THREE.PlaneGeometry(W * 2, D * 2, nX, nZ).rotateX(-PI / 2), p = q.attributes.position, u = q.attributes.uv, k = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) { p.setY(i, land(p.getX(i), p.getZ(i)) + FLOOR); u.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2); k.fill(1, i * 3, i * 3 + 3); } q.setAttribute('color', new THREE.BufferAttribute(k, 3)); q.computeVertexNormals();
    const sand = g.makeTexture(256, 256, (c) => { let s = 21; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; c.fillStyle = '#ecd9b4'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 190; i += 1) { const x = r() * 256, y = r() * 256, a = 3 + r() * 9; c.fillStyle = ['rgba(255,244,214,.7)', 'rgba(214,190,150,.55)', 'rgba(230,208,170,.8)', 'rgba(200,180,150,.4)'][i % 4]; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + ox, y + oy, a, a * 0.7, r() * 0.01 + i, 0, 7); c.fill(); } } }); sand.wrapS = sand.wrapT = THREE.RepeatWrapping; const m = kit.mat('plain'), s = new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, uMap: { value: sand } }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, vertexColors: true }); return new THREE.Mesh(q, s); })();

  // ───────── 입구·출구 문과 가운데 뜰 ─────────
  const WOOD = 0xcb9264, CREAM = 0xfffaf0;
  const board = (text, back, ink) => g.makeTexture(320, 150, (c) => { c.fillStyle = back; c.beginPath(); c.roundRect(7, 7, 306, 136, 34); c.fill(); c.lineWidth = 9; c.strokeStyle = '#7a4c36'; c.stroke(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.roundRect(18, 18, 284, 114, 26); c.stroke(); c.fillStyle = ink; c.font = '700 78px Gowun Dodum, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 160, 80); });
  const signs = [];
  /** 꽃 아치와 이름판. to: 바깥쪽 방향(+1 남쪽, -1 북쪽) */
  function door(c, to, text, back, ink, petals) {
    const x = gate(c), z = to * D, y = land(x, z), half = P / 2 + 0.06, q = kit.piece((b) => {
      for (const s of [-1, 1]) for (const d of [-0.42, 0.42]) { b.log(0, [s * half, -0.6, d], [s * half, 2.35, d], 0.075, { color: WOOD }); }
      const N = 9, A = (i, d) => { const a = PI * i / N; return [-Math.cos(a) * half, 2.35 + Math.sin(a) * 0.95, d]; }; for (const d of [-0.42, 0.42]) for (let i = 0; i < N; i += 1) b.log(0, A(i, d), A(i + 1, d), 0.07, { color: WOOD, ends: false }); for (let i = 0; i <= N; i += 1) b.log(0, A(i, -0.5), A(i, 0.5), 0.045, { color: 0xe0b27e, n: 7 });
      const leafy = new THREE.IcosahedronGeometry(1, 1), dot = new THREE.IcosahedronGeometry(1, 0); let s = 5 + c; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
      for (let i = 0; i <= 26; i += 1) { const k = i / 26, a = k * PI, px = k < 0.0 ? -half : -Math.cos(a) * (half + 0.03), py = 2.35 + Math.sin(a) * 0.98, d = (r() - 0.5) * 0.9, e = 0.17 + r() * 0.1; b.put(0, 'plain', leafy, { at: [px, py, d], scale: [e, e * 0.85, e], color: [0x7cae74, 0x93c67c, 0x86b77c][i % 3] }); for (let t = 0; t < 2; t += 1) b.put(0, 'plain', dot, { at: [px + (r() - 0.5) * 0.3 + Math.cos(a) * -0.08, py + 0.1 + r() * 0.12, d + (r() - 0.5) * 0.34 + to * 0.1], scale: [0.07, 0.07, 0.07], color: petals[Math.floor(r() * petals.length)], line: false }); }
      for (const s2 of [-1, 1]) for (let i = 0; i < 7; i += 1) b.put(0, 'plain', leafy, { at: [s2 * (half + 0.02), 0.1 + i * 0.34, (r() - 0.5) * 0.7], scale: [0.14, 0.17, 0.16], color: [0x7cae74, 0x93c67c][i % 2] });
      b.box(0, 'plank', [1.5, 0.72, 0.08], { at: [0, 2.42, to * 0.52], color: 0xd9a876 }); for (const s2 of [-1, 1]) { b.log(0, [s2 * 0.5, 2.74, to * 0.5], [s2 * 0.5, 3.2, to * 0.46], 0.02, { n: 6, color: 0x8a6a58 }); b.put(0, 'pane', new THREE.CylinderGeometry(0.13, 0.1, 0.3, 8), { at: [s2 * (half - 0.02), 1.9, to * 0.68] }); b.put(0, 'plain', new THREE.ConeGeometry(0.2, 0.17, 8), { at: [s2 * (half - 0.02), 2.13, to * 0.68], color: 0x6b5348 }); }
      //  문 앞 디딤돌
      for (let i = 0; i < 4; i += 1) { const dz = to * (0.9 + i * 0.85), ox = (i % 2 ? 0.16 : -0.16); b.put(0, 'plain', new THREE.CylinderGeometry(0.44, 0.5, 0.3, 11), { at: [ox, land(x + ox, z + dz) - y - 0.07, dz], rot: [0, i, 0], scale: [1.2, 1, 0.86], color: [0xe6ddd2, 0xdcd4ca, 0xf2eae0][i % 3] }); }
    });
    q.position.set(X + x, y, Z + z); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.685), new THREE.MeshBasicMaterial({ map: board(text, back, ink), transparent: true, fog: true })); face.position.set(0, 2.42, to * 0.57); face.rotation.y = to > 0 ? 0 : PI; q.add(face); const inner = face.clone(); inner.position.z = to * 0.47; inner.rotation.y += PI; q.add(inner); signs.push(face.material); return q; // 안에서 봐도 읽힌다
  }
  const yard = kit.piece((b) => { // 몽실이 모양으로 다듬은 나무
    const y = land(0, 0) + FLOOR, ball = (x, h, z, r, color, sy = r, sz = r) => b.put(0, 'plain', new THREE.IcosahedronGeometry(1, 3), { at: [x, y + h, z], scale: [r, sy, sz], color }), G = 0x93c67c, G2 = 0xa6d38c;
    b.put(0, 'stone', new THREE.CylinderGeometry(1.12, 1.2, 0.9, 32), { at: [0, y - 0.12, 0], color: 0xf2eae0 }); b.put(0, 'plain', new THREE.TorusGeometry(1.08, 0.1, 8, 36), { at: [0, y + 0.34, 0], rot: [PI / 2, 0, 0], color: CREAM }); b.put(0, 'plain', new THREE.CylinderGeometry(1.02, 1.02, 0.1, 28), { at: [0, y + 0.31, 0], color: 0x9a7458 });
    for (let i = 0; i < 16; i += 1) { const a = i / 16 * PI * 2; ball(Math.sin(a) * 0.86, 0.45, Math.cos(a) * 0.86, 0.14, 0x7cae74); ball(Math.sin(a) * 0.9, 0.58, Math.cos(a) * 0.9, 0.075, [0xff9fb4, 0xfff4ee, 0xffd978, 0xf7b7d8][i % 4]); }
    ball(0, 1.22, 0, 0.74, G, 0.72, 0.68); for (let i = 0; i < 26; i += 1) { const a = i * 2.4, h = 1 - (i + 0.5) / 13, q = Math.sqrt(1 - h * h); ball(Math.cos(a) * q * 0.68, 1.22 + h * 0.66, Math.sin(a) * q * 0.62, 0.2, i % 3 ? G : G2); }
    for (const s of [-1, 1]) { ball(s * 0.56, 1.92, 0, 0.26, G2, 0.26, 0.17); ball(s * 0.56, 1.92, 0.13, 0.15, 0xffb3b8, 0.15, 0.07); ball(s * 0.25, 1.4, 0.72, 0.085, 0x3d2a26, 0.1); ball(s * 0.22, 1.44, 0.8, 0.028, 0xffffff); ball(s * 0.44, 1.22, 0.7, 0.11, 0xffa9b2, 0.07, 0.05); ball(s * 0.3, 0.6, 0.56, 0.2, G2); } ball(0, 1.26, 0.8, 0.05, 0x7a4c36, 0.035); ball(0, 2.02, 0, 0.17, G2); ball(0.08, 2.18, 0, 0.11, G);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * 2.75, z = sz * 2.75, h = land(x, z) + FLOOR; b.log(0, [x, h - 0.3, z], [x, h + 1.5, z], 0.06, { n: 8, color: 0x8a6a58 }); b.put(0, 'pane', new THREE.CylinderGeometry(0.15, 0.12, 0.34, 8), { at: [x, h + 1.7, z] }); b.put(0, 'plain', new THREE.ConeGeometry(0.26, 0.24, 8), { at: [x, h + 1.98, z], color: 0x6b5348 }); posts.push([x, z, 0.08]); }
  });
  for (const m of [green, edge, floor, yard]) { m.position.x = X; m.position.z = Z; scene.add(m); } for (const c of [IN, OUT]) for (const s of [-1, 1]) posts.push([gate(c) + s * (P / 2 + 0.06), c === IN ? D + 0.42 : -D - 0.42, 0.1]);
  scene.add(door(IN, 1, '입구', '#8fc98a', '#fffdf2', [0xfff4ee, 0xffd978, 0xffffff]), door(OUT, -1, '출구', '#f59aa8', '#fffdf2', [0xff9fb4, 0xf7b7d8, 0xffc4cf]));

  // ───────── 자리 비우기 ─────────
  g.shared.uHomeA.value[7].set(X, Z, W + 0.35, D + 0.35); g.shared.uHomeB.value[7].set(1, 0);
  for (let i = g.pickups.length - 1; i >= 0; i -= 1) { const p = g.pickups[i]; if (!p.once && cleared(p.x, p.z, false)) { g.setVisible(p, false); g.pickups.splice(i, 1); } }

  // ───────── 들어가고 나오기 ─────────
  let from = null, side = null, began = 0, yardSeen = false; const cell = () => [Math.floor((player.x - X + W) / P), Math.floor((player.z - Z + D) / P)];
  const front = { x: X + gate(IN), z: Z + D + 3.2, yaw: 0 }, far = Math.hypot(W, D) + 12;
  return {
    x: X, z: Z, half: [W, D], push, ground, within, front, path: M.path.map(([c, r]) => [X + gate(c), Z + (r + 0.5) * P - D]), gates: { in: [X + gate(IN), Z + D], out: [X + gate(OUT), Z - D] }, mesh: green,
    /** 미로 안에서는 카메라를 가까이 둔다 */
    clip: (len) => (within(player.x, player.z) ? Math.min(1, 3.7 / len) : 1),
    update(t, camera, tint) {
      for (const m of signs) m.color.copy(tint); if (Math.hypot(player.x - X, player.z - Z) > far) { uCut.value = -1; from = side = null; return; }
      const e = camera.matrixWorldInverse.elements, y = player.y + 1; uCut.value = -(e[2] * player.x + e[6] * y + e[10] * player.z + e[14]) - 0.36;
      const inside = within(player.x, player.z), [c, r] = cell();
      if (inside && !side) { side = c === IN && r === ROWS - 1 ? 'in' : c === OUT && r === 0 ? 'out' : 'mid'; if (side !== 'mid') { from = side; began = t; yardSeen = false; g.toast(side === 'in' ? '🌿 정원 미로에 들어왔어요. 출구를 찾아봐요' : '🌿 출구로 들어왔어요. 거꾸로 입구를 찾아봐요', 3800); g.sound.stamp?.('near'); } }
      else if (inside && from && !yardSeen && Math.hypot(player.x - X, player.z - Z) < 3.2) { yardSeen = true; g.toast('🧸 미로 한가운데, 몽실이 나무예요', 3200); g.sound.chime?.(false); }
      else if (!inside && side) { const went = player.z > Z ? 'in' : 'out'; if (from && went !== from) { const s = Math.max(1, Math.round(t - began)), m = Math.floor(s / 60); g.toast(`🎉 미로를 빠져나왔어요! ${m ? `${m}분 ` : ''}${s % 60}초 걸렸어요`, 5200); g.sound.sky?.('first'); } from = side = null; }
    },
  };
}
