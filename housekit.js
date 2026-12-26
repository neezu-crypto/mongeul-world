// 집의 겉모습: 입체 조각을 쌓아 만든 도면. 붓으로 칠한 듯한 표면과 갈색 테두리로 풍경의 그림체에 맞춘다.
//  좌표: 문이 +z, 바닥이 y=0. 단계 0 터 · 1 뼈대 · 2 벽 · 3 지붕
import * as THREE from './vendor/three.module.min.js';
import { COLD_GLSL } from './isles.js?v=215';
const V = THREE.Vector3, PI = Math.PI, ALL = [0, 1, 2, 3];
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ───────── 표면 그림 ─────────
function surfaces(makeTexture) {
  const wrap = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; }, S = 256;
  const strokes = (c, n, cols, r, w = [20, 70], h = [2, 6]) => { for (let i = 0; i < n; i += 1) { c.fillStyle = cols[Math.floor(r() * cols.length)]; c.globalAlpha = 0.12 + r() * 0.2; const x = r() * S, y = r() * S, a = w[0] + r() * (w[1] - w[0]), b = h[0] + r() * (h[1] - h[0]); for (const o of [0, -S, S]) { c.beginPath(); c.ellipse(x + o, y, a, b, 0, 0, 7); c.fill(); } } c.globalAlpha = 1; };
  return {
    //  통나무·판자: u가 결 방향
    bark: wrap(makeTexture(S, S, (c) => { const r = rng(5), g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#f2dcbc'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#f2dcbc'); c.fillStyle = g; c.fillRect(0, 0, S, S); strokes(c, 46, ['#a8794f', '#c69a6c', '#fff6e0'], r); c.strokeStyle = 'rgba(130,84,52,.35)'; c.lineWidth = 3; for (const [x, y] of [[70, 70], [190, 170]]) for (const q of [6, 13]) { c.beginPath(); c.ellipse(x, y, q * 1.7, q, 0, 0, 7); c.stroke(); } })),
    ring: wrap(makeTexture(128, 128, (c) => { c.fillStyle = '#f7dcae'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(176,118,70,.75)'; c.lineWidth = 5; for (const q of [12, 27, 42]) { c.beginPath(); c.ellipse(64, 64, q, q * 0.94, 0, 0, 7); c.stroke(); } c.lineWidth = 12; c.strokeStyle = '#a8744a'; c.beginPath(); c.arc(64, 64, 59, 0, 7); c.stroke(); })),
    stone: wrap(makeTexture(S, S, (c) => { const r = rng(11); c.fillStyle = '#a9a096'; c.fillRect(0, 0, S, S); const rows = [[0, 62], [64, 60], [126, 66], [194, 60]]; rows.forEach(([y, h], k) => { let x = k % 2 ? -34 : 0; while (x < S) { const w = 52 + r() * 30, e = Math.min(x + w, k % 2 ? S - 34 : S); const tone = ['#e9e1d4', '#dcd5cc', '#f0e7d6', '#d8d4d2'][Math.floor(r() * 4)]; r(); for (const o of [0, S]) { c.fillStyle = tone; c.beginPath(); c.roundRect(x + 3 + o, y + 3, e - x - 6, h - 5, 20); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x + o + (e - x) * 0.4, y + 15, (e - x) * 0.26, 6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(110,95,100,.16)'; c.fillRect(x + 12 + o, y + h - 13, e - x - 24, 6); } x = e; if (e >= (k % 2 ? S - 34 : S) - 1) break; } }); })),
    //  지붕널: 한 장에 네 줄
    tile: wrap(makeTexture(S, S, (c) => { const r = rng(23); c.fillStyle = '#b3aaa6'; c.fillRect(0, 0, S, S); for (let k = 0; k < 4; k += 1) for (let i = -1; i < 5; i += 1) { const x = i * 64 + (k % 2 ? 32 : 0), y = k * 64, v = 226 + ((i + 4) % 4 * 7 + k * 5) % 29; for (const o of [0, S]) { c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(x + 2 + o, y - 8); c.lineTo(x + 2 + o, y + 36); c.quadraticCurveTo(x + 32 + o, y + 76, x + 62 + o, y + 36); c.lineTo(x + 62 + o, y - 8); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 11 + o, y + 6, 5, 26); } c.fillStyle = 'rgba(80,60,80,.20)'; c.fillRect(0, y, S, 9); } strokes(c, 20, ['#ffffff', '#8b7f88'], r, [10, 30]); })),
    plank: wrap(makeTexture(S, S, (c) => { const r = rng(31); for (let i = 0; i < 4; i += 1) { c.fillStyle = ['#fdf0da', '#f3e0c3', '#fff6e4', '#efdabb'][i]; c.fillRect(i * 64, 0, 64, S); c.strokeStyle = 'rgba(150,100,64,.25)'; c.lineWidth = 2; for (let k = 0; k < 3; k += 1) { const x = i * 64 + 14 + k * 17 + r() * 5; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 5, 80, x - 5, 170, x, S); c.stroke(); } c.fillStyle = 'rgba(104,66,46,.55)'; c.fillRect(i * 64 - 2, 0, 5, S); } })),
    plain: wrap(makeTexture(S, S, (c) => { const r = rng(43); c.fillStyle = '#fbfbfb'; c.fillRect(0, 0, S, S); strokes(c, 60, ['#ffffff', '#d9cfd0', '#ece4dc'], r, [16, 60], [6, 22]); })),
    pane: makeTexture(S, S, (c) => { const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#ffe2a8'); c.fillStyle = g; c.fillRect(0, 0, S, S); c.fillStyle = 'rgba(255,255,255,.65)'; for (const [x, w] of [[40, 34], [92, 12]]) { c.beginPath(); c.moveTo(x + 70, 0); c.lineTo(x + 70 + w, 0); c.lineTo(x + w - 60, S); c.lineTo(x - 60, S); c.fill(); } }),
  };
}

// ───────── 재질 ─────────
const VS = `varying vec2 vUv; varying vec3 vN, vC, vW; varying float vD;
  void main() { mat4 M = modelMatrix; vUv = uv; vC = color;
#ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
#endif
    vN = normalize(mat3(M) * normal); vec4 w = M * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DITHER = 'if (uAlpha < 1.0 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > uAlpha) discard;';
const FS = `uniform sampler2D uMap; uniform vec3 uTint, uFogColor, uWash; uniform vec4 uShed; uniform float uFogNear, uFogFar, uSnow, uAlpha, uLit, uPane, uRoom, uRain; uniform vec4 uSoak[10];
  varying vec2 vUv; varying vec3 vN, vC, vW; varying float vD; ${COLD_GLSL}
  void main() { ${DITHER}
    vec3 n = normalize(vN), c = texture2D(uMap, vUv).rgb * vC; float l = dot(n, normalize(vec3(0.42, 0.78, 0.46)));
    vec3 shade = mix(vec3(0.60, 0.59, 0.72), vec3(1.05, 1.03, 0.98), smoothstep(-0.45, 0.42, l)); shade += 0.07 * smoothstep(0.55, 0.95, l);
    float s = max(uSnow, coldK(vW.xz)) * smoothstep(0.30, 0.62, n.y + 0.10 * sin(vW.x * 3.1 + vW.z * 2.3) + 0.06 * sin(vW.z * 7.0)); if (s > 0.0 && vW.y < 1.15) { vec2 q = vW.xz - uShed.xy, l = vec2(q.x * uShed.w - q.y * uShed.z, q.x * uShed.z + q.y * uShed.w), e = smoothstep(vec2(0.0), vec2(0.5), vec2(2.05 - abs(l.x), 4.0 - abs(l.y + 0.14))); s *= 1.0 - e.x * e.y; } // 유람선 유리천장 아래는 눈이 쌓이지 않는다
    c = mix(c, vec3(0.92, 0.97, 1.05), s * 0.95 * (1.0 - uPane));
    float wk = uRain * (0.35 + 0.35 * clamp(n.y, 0.0, 1.0)); for (int i = 0; i < 10; i++) { vec4 q = uSoak[i]; if (q.z > 0.0) wk = max(wk, q.z * smoothstep(q.w, q.w * 0.35, distance(vW.xz, q.xy) + 0.25 * sin(vW.y * 5.0 + vW.x * 3.0))); } c *= mix(vec3(1.0), vec3(0.62, 0.66, 0.74), clamp(wk, 0.0, 1.0) * (1.0 - s) * (1.0 - uPane)); // 젖으면 색이 짙어진다
    vec3 col = c * shade * uTint; if (uPane > 0.5) col = mix(c * vec3(0.52, 0.72, 0.80) * uTint, c * vec3(1.12, 0.80, 0.42), uLit);
    if (uPane > 0.5) col = mix(col, vec3(0.92, 0.97, 1.05) * shade * uTint + vec3(0.16, 0.09, 0.03) * uLit, s * 0.95); // 기울어진 유리·비닐 지붕에도 눈이 덮인다
    col = mix(col, uWash, uRoom); col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vD)); gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;
export const LV = `uniform float uAlpha; varying float vD; void main() { mat4 M = modelMatrix;
#ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
#endif
    vec4 w = M * vec4(position, 1.0); float d = length((viewMatrix * w).xyz); w.xyz += normalize(mat3(M) * normal) * (0.012 + min(d, 60.0) * 0.0011); vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const LF = `uniform vec3 uTint, uFogColor; uniform float uFogNear, uFogFar, uAlpha; varying float vD; void main() { ${DITHER} gl_FragColor = vec4(mix(vec3(0.155, 0.070, 0.052) * uTint, uFogColor, smoothstep(uFogNear, uFogFar, vD)), 1.0);
    #include <colorspace_fragment>
  }`;

// ───────── 조각 모으기 ─────────
export function builder() {
  const bins = new Map(), lines = new Map(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new V(), col = new THREE.Color();
  function put(stage, tex, geo, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color = 0xffffff, line = true, foot = 0 } = {}) {
    if (geo.index) geo = geo.toNonIndexed(); m.compose(new V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), new V(...scale)); if (api.base) m.premultiply(api.base); nm.getNormalMatrix(m); col.set(api.paint ? api.paint(stage, tex, color) : color);
    const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, key = `${stage}|${tex}`; if (!bins.has(key)) bins.set(key, { p: [], n: [], u: [], c: [] }); const b = bins.get(key), P = [], sum = new Map();
    for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push([v.x, v.y, v.z]); b.p.push(v.x, v.y, v.z); const k = foot ? 1 - foot * Math.max(0, 1 - v.y / 1.2) : 1; b.c.push(col.r * k, col.g * k, col.b * k); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(u.getX(i), u.getY(i)); const h = P[i].map((q) => Math.round(q * 500)).join(), s = sum.get(h) || new Map(); s.set(b.n.slice(-3).map((q) => q.toFixed(1)).join(), b.n.slice(-3)); sum.set(h, s); }
    if (!line) return; if (!lines.has(stage)) lines.set(stage, { p: [], n: [] }); const L = lines.get(stage);
    P.forEach((q) => { const s = [0, 0, 0]; for (const a of sum.get(q.map((e) => Math.round(e * 500)).join()).values()) a.forEach((e, k) => { s[k] += e; }); const d = Math.hypot(...s) || 1; L.p.push(...q); L.n.push(...s.map((e) => e / d)); });
  }
  //  결 방향으로 그림을 늘어놓는 상자. size [가로, 세로, 두께], t: 1m당 그림 수
  function box(stage, tex, size, opt = {}) {
    const g = new THREE.BoxGeometry(...size), t = opt.t ?? 0.6, u = g.attributes.uv, [w, h, d] = size, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f += 1) for (let i = 0; i < 4; i += 1) { const [a, b] = dims[f], j = f * 4 + i, x = u.getX(j) * a * t, y = u.getY(j) * b * t; if (opt.turn) u.setXY(j, y, x); else u.setXY(j, x, y); } put(stage, tex, g, opt);
  }
  //  통나무: a에서 b까지
  function log(stage, a, b, r, opt = {}) {
    const A = new V(...a), B = new V(...b), d = B.clone().sub(A), len = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), 'YXZ'), c = A.add(B).multiplyScalar(0.5), rot = [e.x, e.y, e.z], at = [c.x, c.y, c.z], n = opt.n ?? 10, r1 = opt.r1 ?? r;
    const g = new THREE.CylinderGeometry(r1, r, len, n, 1, false), u = g.attributes.uv, side = (n + 1) * 2; for (let i = 0; i < side; i += 1) u.setXY(i, u.getY(i) * len * 0.42 + (opt.off ?? 0), u.getX(i));
    //  끝면은 나이테로 따로 칠한다
    const q = g.toNonIndexed(), cut = n * 6, part = (s, m2) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const at2 = q.attributes[k], z = at2.itemSize; o.setAttribute(k, new THREE.BufferAttribute(at2.array.slice(s * z, m2 * z), z)); } return o; };
    put(stage, 'bark', part(0, cut), { ...opt, at, rot, line: false }); if (opt.ends !== false) put(stage, 'ring', part(cut, q.attributes.position.count), { at, rot, line: false }); if (opt.line !== false) { const key = lines.get(stage) || { p: [], n: [] }; lines.set(stage, key); const tmp = builderLine(q, at, rot); key.p.push(...tmp.p); key.n.push(...tmp.n); }
  }
  function builderLine(g, at, rot) { const M = new THREE.Matrix4().compose(new V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), new V(1, 1, 1)); if (api.base) M.premultiply(api.base); const p = g.attributes.position, out = { p: [], n: [] }, h = Math.max(...Array.from({ length: p.count }, (_, i) => p.getY(i))); for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); const rr = Math.hypot(v.x, v.z), w = new V(rr > 1e-4 ? v.x / rr : 0, v.y > 0 ? 0.8 : -0.8, rr > 1e-4 ? v.z / rr : 0).normalize().transformDirection(M); v.applyMatrix4(M); out.p.push(v.x, v.y, v.z); out.n.push(w.x, w.y, w.z); } return out; }
  const api = { put, box, log, bins, lines, base: null, paint: null }; return api; // base: 벽마다 다른 자리·방향으로 그릴 때 쓰는 행렬
}
export const arch = (w, h, r = w / 2) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; };
export const slab = (shape, depth, bevel = 0) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });

//  꽃 상자: 창 아래
export function flowers(b, stage, x, y, z, w, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (a, h, d) => [x + a * c + d * s, y + h, z - a * s + d * c], r = rng(7 + Math.round(x * 10)); b.box(stage, 'plank', [w, 0.22, 0.26], { at: at(0, 0, 0.1), rot: [0, ry, 0], color: 0xc98a58 });
  const ball = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 6; i += 1) { const a = (i / 5 - 0.5) * w * 0.86; b.put(stage, 'plain', ball, { at: at(a, 0.16 + r() * 0.05, 0.1), scale: [0.13, 0.12, 0.12], color: 0x7fb46c, line: i % 2 === 0 }); b.put(stage, 'plain', ball, { at: at(a + 0.02, 0.27 + r() * 0.08, 0.17), scale: [0.075, 0.075, 0.075], color: [0xff9aa8, 0xffd36e, 0xfff3ee][i % 3] }); }
}
export function lantern(b, stage, x, y, z) { b.box(stage, 'plain', [0.05, 0.05, 0.3], { at: [x, y + 0.27, z - 0.08], color: 0x5f4a40 }); b.put(stage, 'plain', new THREE.ConeGeometry(0.15, 0.13, 6), { at: [x, y + 0.2, z], color: 0x6b5348 }); b.put(stage, 'pane', new THREE.CylinderGeometry(0.09, 0.09, 0.2, 6), { at: [x, y + 0.04, z] }); b.put(stage, 'plain', new THREE.CylinderGeometry(0.12, 0.12, 0.05, 6), { at: [x, y - 0.08, z], color: 0x6b5348 }); }

// ───────── 통나무 오두막 ─────────
function cabin(b) {
  const X = 2.75, Z = 2.95, R = 0.165, H = 2.64, N = 8, r = rng(77), wood = [0xe0b182, 0xe8bc8e, 0xd8a676, 0xeec698];
  // 터
  b.box(0, 'stone', [X * 2 + 0.55, 2.5, Z * 2 + 0.55], { at: [0, -1.05, 0], t: 0.62, color: 0xe6ddd2 }); b.box(0, 'plank', [X * 2 + 0.2, 0.06, Z * 2 + 0.2], { at: [0, 0.22, 0], color: 0xd9a876 });
  b.box(0, 'stone', [1.9, 2.2, 0.62], { at: [0.55, -1.02, Z + 0.55], t: 0.62, color: 0xdcd4ca }); b.box(0, 'stone', [2.2, 2.1, 0.6], { at: [0.55, -1.13, Z + 1.05], t: 0.62, color: 0xd6cec6 });
  // 뼈대
  for (const x of [-1, 1]) for (const z of [-1, 0, 1]) b.log(1, [x * X, 0.1, z * Z], [x * X, H + 0.1, z * Z], 0.13, { color: 0xe0b27e }); for (const x of [-1, 1]) b.log(1, [x * X, H + 0.1, -Z - 0.25], [x * X, H + 0.1, Z + 0.25], 0.12, { color: 0xe0b27e }); for (const z of [-1, 0, 1]) { b.log(1, [-X - 0.25, H + 0.12, z * Z], [X + 0.25, H + 0.12, z * Z], 0.12, { color: 0xe0b27e }); for (const x of [-1, 1]) b.log(1, [x * (X + 0.1), H + 0.05, z * Z], [0, H + 2.15, z * Z], 0.1, { color: 0xe0b27e }); } b.log(1, [0, H + 2.15, -Z - 0.3], [0, H + 2.15, Z + 0.3], 0.11, { color: 0xe0b27e });
  // 벽: 통나무를 엇갈려 쌓는다. 문과 창 자리는 비운다
  const holes = { f: [[-0.12, 1.22, 0, 2.2], [-2.0, -0.85, 0.95, 2.0]], b: [[-0.75, 0.75, 0.95, 2.05]], s: [[-0.8, 0.8, 0.95, 2.05]] }, row = (k, y, a, c, side) => { let parts = [[a, c]]; for (const [x0, x1, y0, y1] of holes[k]) if (y > y0 - 0.02 && y < y1 + 0.06) parts = parts.flatMap(([p, q]) => (x1 < p || x0 > q ? [[p, q]] : [[p, x0], [x1, q]].filter(([e, f]) => f - e > 0.12))); for (const [p, q] of parts) { const o = { color: wood[Math.floor(r() * 4)], off: r(), foot: 0.16 }; if (side === 'x') b.log(2, [p, y, k === 'f' ? Z : -Z], [q, y, k === 'f' ? Z : -Z], R, o); else b.log(2, [side * X, y, p], [side * X, y, q], R, o); } };
  for (let i = 0; i < N; i += 1) { const y = 0.25 + R + i * R * 2; row('f', y, -X - 0.36, X + 0.36, 'x'); row('b', y, -X - 0.36, X + 0.36, 'x'); if (i < N - 1) { row('s', y + R, -Z - 0.36, Z + 0.36, 1); row('s', y + R, -Z - 0.36, Z + 0.36, -1); } }
  // 박공 판자
  const top = H + 0.12, tri = new THREE.Shape(); tri.moveTo(-X - 0.1, 0); tri.lineTo(X + 0.1, 0); tri.lineTo(0, 2.12); tri.closePath(); for (const z of [Z - 0.12, -Z - 0.02]) { const g = slab(tri, 0.14), u = g.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * 0.62, u.getY(i) * 0.62); b.put(2, 'plank', g, { at: [0, top, z], color: 0xf0cf9e }); }
  b.put(2, 'plain', new THREE.TorusGeometry(0.42, 0.085, 8, 22), { at: [0, top + 0.86, Z + 0.06], color: 0xcb9264 }); b.put(2, 'pane', new THREE.CircleGeometry(0.42, 22), { at: [0, top + 0.86, Z + 0.05], line: false }); for (const q of [0, PI / 2]) b.box(2, 'plain', [0.8, 0.055, 0.06], { at: [0, top + 0.86, Z + 0.07], rot: [0, 0, q], color: 0xcb9264 });
  // 문
  b.box(2, 'plank', [1.2, 2.06, 0.12], { at: [0.55, 1.28, Z + 0.02], color: 0xe8937c, t: 0.85 }); for (const x of [-0.14, 1.24]) b.box(2, 'bark', [0.16, 2.2, 0.36], { at: [x, 1.34, Z], color: 0xbf8a60, turn: true }); b.box(2, 'bark', [1.72, 0.2, 0.42], { at: [0.55, 2.46, Z], color: 0xbf8a60 });
  for (const y of [0.72, 1.84]) b.box(2, 'plain', [1.06, 0.1, 0.05], { at: [0.55, y, Z + 0.1], color: 0x8b5b40 }); b.put(2, 'plain', new THREE.SphereGeometry(0.065, 10, 8), { at: [0.98, 1.24, Z + 0.14], color: 0xf6cf6a }); { const h = new THREE.Shape(); h.moveTo(0, -0.13); h.bezierCurveTo(-0.24, 0.03, -0.13, 0.2, 0, 0.09); h.bezierCurveTo(0.13, 0.2, 0.24, 0.03, 0, -0.13); b.put(2, 'pane', new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }), { at: [0.55, 1.5, Z + 0.075] }); }
  // 창: 덧문과 꽃 상자
  const win = (x, z, w, h, ry, shut = true) => { const c = Math.cos(ry), s = Math.sin(ry), at = (a, y, d) => [x + a * c + d * s, y, z - a * s + d * c], rot = [0, ry, 0], y = 1.52; b.put(2, 'pane', new THREE.PlaneGeometry(w, h), { at: at(0, y, 0.05), rot, line: false }); for (const q of [-1, 1]) { b.box(2, 'bark', [0.13, h + 0.24, 0.34], { at: at(q * w / 2, y, 0.02), rot, color: 0xbf8a60, turn: true }); b.box(2, 'bark', [w + 0.34, 0.13, 0.36], { at: at(0, y + q * h / 2, 0.02), rot, color: 0xbf8a60 }); if (shut) b.box(2, 'plank', [0.42, h + 0.1, 0.07], { at: at(q * (w / 2 + 0.31), y, 0.2), rot: [0, ry - q * 0.22, 0], color: 0x79a9a4, t: 1.2 }); } b.box(2, 'plain', [0.05, h, 0.06], { at: at(0, y, 0.08), rot, color: 0xcb9264 }); b.box(2, 'plain', [w, 0.05, 0.06], { at: at(0, y, 0.08), rot, color: 0xcb9264 }); flowers(b, 2, ...at(0, y - h / 2 - 0.22, 0.2), w + 0.3, ry); };
  win(-1.43, Z, 1.0, 0.95, 0); win(X, 0, 1.35, 1.0, PI / 2); win(-X, 0, 1.35, 1.0, -PI / 2); win(0, -Z, 1.35, 1.0, PI, false); lantern(b, 2, 1.62, 1.95, Z + 0.34);
  // 지붕: 널을 줄줄이 겹쳐 얹는다
  const ang = Math.atan2(2.2, X + 0.12), rows = 8, len = Z * 2 + 1.5, full = Math.hypot(2.3, X + 0.12) + 0.78, st = full / rows; for (const s of [-1, 1]) for (let i = 0; i < rows; i += 1) { const d = st * (i + 0.5), x = d * Math.cos(ang), y = top + 2.36 - d * Math.sin(ang), g = new THREE.BoxGeometry(st * 1.24, 0.13, len + (i % 2 ? 0.05 : 0)), u = g.attributes.uv; for (let q = 0; q < u.count; q += 1) { const f = Math.floor(q / 4), a = u.getX(q), e = u.getY(q); if (f === 2) u.setXY(q, (1 - e) * len * 0.36 + i * 0.125, 0.25 * (s > 0 ? 1 - a : a) + 0.02); else u.setXY(q, a * 0.9, e * 0.05 + 0.4); } b.put(3, 'tile', g, { at: [s * x, y, 0], rot: [0, 0, -s * (ang - 0.085)], color: [0x86b8bb, 0x7dafb6, 0x90c1c1][i % 3] }); }
  b.log(3, [0, top + 2.42, -len / 2 - 0.12], [0, top + 2.42, len / 2 + 0.12], 0.17, { color: 0xcb9264 }); for (const z of [-1, 1]) for (const s of [-1, 1]) b.box(3, 'bark', [full + 0.1, 0.24, 0.12], { at: [s * (full / 2) * Math.cos(ang), top + 2.2 - full / 2 * Math.sin(ang), z * (len / 2 - 0.02)], rot: [0, 0, -s * ang], color: 0xcb9264 });
  // 굴뚝
  b.box(3, 'stone', [0.8, 2.9, 0.8], { at: [1.55, H + 1.75, -1.5], t: 0.62, color: 0xe6ddd2 }); b.box(3, 'stone', [1.0, 0.22, 1.0], { at: [1.55, H + 3.25, -1.5], t: 0.62, color: 0xf2eae0 });
}

// ───────── 버섯집 ─────────
function mushroom(b) {
  const prof = [[2.32, 0.1], [2.42, 0.45], [2.34, 1.0], [2.16, 1.7], [2.08, 2.4], [2.16, 3.1]], at = (y) => { for (let i = 1; i < prof.length; i += 1) if (y <= prof[i][1]) { const [a, p] = prof[i - 1], [c, q] = prof[i]; return a + (c - a) * (y - p) / (q - p); } return 2.1; }, SEG = 40;
  const lathe = (pts, n = SEG, tu = 6, tv = 2) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), u = g.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * tu, u.getY(i) * tv); return g; };
  // 터: 둥근 돌과 디딤돌
  b.put(0, 'stone', lathe([[2.9, -2.2], [2.86, 0.06], [2.72, 0.2], [0.01, 0.2]], 32, 9, 1.6), { color: 0xe6ddd2 }); const r = rng(3); for (let i = 0; i < 20; i += 1) { const a = i / 20 * PI * 2, s = 0.26 + r() * 0.1; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.36) continue; b.put(0, 'plain', new THREE.IcosahedronGeometry(1, 1), { at: [Math.sin(a) * 2.88, 0.02, Math.cos(a) * 2.88], scale: [s * 1.2, s, s], rot: [0, a, 0], color: [0xcfc6be, 0xdcd4c8, 0xc3bcba][i % 3] }); }
  b.put(0, 'stone', new THREE.CylinderGeometry(0.95, 1.05, 2, 18), { at: [0, -0.9, 3.0], color: 0xdcd4ca }); b.put(0, 'stone', new THREE.CylinderGeometry(0.8, 0.9, 2, 18), { at: [0.12, -1.06, 3.85], color: 0xd4ccc4 });
  // 뼈대
  for (let i = 0; i < 10; i += 1) { const a = i / 10 * PI * 2 + 0.31, s = Math.sin(a), c = Math.cos(a); for (let k = 1; k < prof.length; k += 1) b.log(1, [s * prof[k - 1][0] * 0.95, prof[k - 1][1], c * prof[k - 1][0] * 0.95], [s * prof[k][0] * 0.95, prof[k][1], c * prof[k][0] * 0.95], 0.085, { n: 7, color: 0xe0b27e, ends: false }); let px = 2.05, py = 3.1; for (const [x, y] of [[1.9, 4.2], [1.0, 5.1], [0, 5.4]]) { b.log(1, [s * px, py, c * px], [s * x, y, c * x], 0.075, { n: 7, color: 0xe0b27e, ends: false }); px = x; py = y; } } for (const [q, y] of [[2.2, 1.1], [2.06, 3.0]]) b.put(1, 'bark', new THREE.TorusGeometry(q, 0.08, 6, 30), { at: [0, y, 0], rot: [PI / 2, 0, 0], color: 0xe0b27e });
  // 줄기 벽
  b.put(2, 'plain', lathe(prof, SEG, 5, 2), { color: 0xfff0d6, foot: 0.2 });
  // 갓 아래 주름치마
  b.put(2, 'plain', (() => { const g = lathe([[2.66, 2.46], [2.62, 2.55], [2.35, 2.86], [2.12, 3.0]], 48, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(x, z), k = Math.max(0, d - 2.15) * 0.22 * Math.sin(a * 16); p.setX(i, x * (1 + k / d)); p.setZ(i, z * (1 + k / d)); p.setY(i, p.getY(i) + k * 0.6); } g.computeVertexNormals(); return g; })(), { color: 0xfff7e8 });
  // 문: 둥근 아치
  const dz = 2.26; { const o = arch(1.62, 2.42), h = arch(1.2, 2.14); o.holes.push(h); b.put(2, 'plain', slab(o, 0.34, 0.03), { at: [0, 0.2, dz], color: 0xcb9264 }); const g = slab(arch(1.2, 2.14), 0.1), u = g.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, u.getX(i) * 0.84, u.getY(i) * 0.84); b.put(2, 'plank', g, { at: [0, 0.2, dz + 0.12], color: 0x7fae8a, line: false }); }
  for (const y of [0.7, 1.55]) b.box(2, 'plain', [0.86, 0.09, 0.05], { at: [-0.13, y, dz + 0.25], color: 0x6b5348 }); b.put(2, 'plain', new THREE.SphereGeometry(0.07, 10, 8), { at: [0.42, 1.2, dz + 0.3], color: 0xf6cf6a }); b.put(2, 'pane', new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18), { at: [0, 1.78, dz + 0.23], rot: [PI / 2, 0, 0] });
  // 둥근 창
  for (const [a, y, q] of [[0.86, 1.62, 0.46], [-0.86, 1.62, 0.46], [PI / 2 + 0.55, 1.6, 0.46], [-PI / 2 - 0.55, 1.6, 0.46], [PI, 1.6, 0.52]]) { const d = at(y) + 0.02, x = Math.sin(a) * d, z = Math.cos(a) * d, f = (e) => [x + Math.sin(a) * e, y, z + Math.cos(a) * e]; b.put(2, 'pane', new THREE.CylinderGeometry(q, q, 0.24, 24), { at: f(-0.04), rot: [PI / 2, a, 0], line: false }); b.put(2, 'plain', new THREE.TorusGeometry(q, 0.095, 8, 24), { at: f(0.06), rot: [0, a, 0], color: 0xcb9264 }); for (const e of [0, PI / 2]) b.box(2, 'plain', [q * 1.9, 0.05, 0.05], { at: f(0.1), rot: [0, a, e], color: 0xcb9264 }); if (Math.abs(a) < 1) flowers(b, 2, ...[x + Math.sin(a) * 0.14, y - q - 0.24, z + Math.cos(a) * 0.14], 0.9, a); }
  lantern(b, 2, 1.12, 2.0, dz + 0.42);
  // 갓: 안쪽 주름과 빨간 갓, 흰 점
  b.put(3, 'plank', lathe([[1.9, 3.0], [3.2, 2.78], [3.72, 2.86]].reverse(), SEG, 14, 0.5), { color: 0xffe9cf, line: false }); const cap = [[3.72, 2.86], [3.86, 3.02], [3.82, 3.3], [3.5, 3.95], [2.95, 4.62], [2.2, 5.2], [1.3, 5.58], [0.55, 5.72], [0.01, 5.76]]; const curve = new THREE.SplineCurve(cap.map((q) => new THREE.Vector2(...q))), pts = curve.getPoints(26).map((q) => [Math.max(0.01, q.x), q.y]); b.put(3, 'plain', lathe(pts, 48, 5, 2), { color: 0xe9705f });
  const spot = (a, k, s) => { const q = curve.getPoint(k), t = curve.getTangent(k), n = new V(t.y * Math.sin(a), -t.x, t.y * Math.cos(a)).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), n), 'YXZ'); b.put(3, 'plain', new THREE.SphereGeometry(1, 16, 8), { at: [q.x * Math.sin(a), q.y, q.x * Math.cos(a)], rot: [e.x, e.y, e.z], scale: [s, 0.1, s], color: 0xfff6ea }); };
  for (const [a, k, s] of [[0.1, 0.42, 0.52], [0.95, 0.3, 0.4], [-0.75, 0.3, 0.36], [1.75, 0.45, 0.5], [2.6, 0.31, 0.42], [3.4, 0.45, 0.5], [4.3, 0.31, 0.4], [-1.65, 0.47, 0.46], [0.6, 0.62, 0.36], [2.5, 0.64, 0.38], [4.6, 0.65, 0.36], [0.35, 0.2, 0.24], [-0.3, 0.21, 0.2], [1.5, 0.22, 0.24], [3.2, 0.2, 0.24], [5, 0.22, 0.22], [1.6, 0.86, 0.34]]) spot(a, k, s);
  // 굽은 굴뚝과 곁에 자란 아기 버섯
  b.log(3, [-1.7, 4.6, -0.9], [-1.95, 5.7, -1.0], 0.24, { color: 0xd8a878, ends: false }); b.log(3, [-1.95, 5.66, -1.0], [-1.86, 6.25, -1.0], 0.23, { color: 0xd8a878, ends: false }); b.put(3, 'plain', new THREE.ConeGeometry(0.44, 0.36, 14), { at: [-1.86, 6.55, -1.0], color: 0xe9705f });
  for (const [x, z, s] of [[2.75, 1.75, 1], [3.15, 1.2, 0.62]]) { b.put(3, 'plain', new THREE.CylinderGeometry(0.13 * s, 0.19 * s, 1.5 * s, 10), { at: [x, 0.0, z], color: 0xfff0d6 }); b.put(3, 'plain', new THREE.SphereGeometry(0.46 * s, 16, 8, 0, 7, 0, PI / 2), { at: [x, 0.66 * s, z], scale: [1, 0.86, 1], color: 0xf08c6a }); }
}

export const PLANS = {
  cabin: { name: '통나무 오두막', icon: '🏡', say: '통나무를 엇갈려 쌓은 집. 커다란 벽난로가 있어요', size: '작은 집', build: cabin, solid: { hx: 2.55, hz: 2.75, r: 0.55 }, top: 5.4, foot: [3.7, 4.3], door: [0.55, 3.35], chimney: [1.55, 6.1, -1.5], glows: [[-1.43, 1.5, 3.4], [1.62, 2.0, 3.6], [3.1, 1.5, 0], [-3.1, 1.5, 0]], back: 3.6, high: 1.55, shade: [4.1, 4.4],
    steps: [{ stone: 5 }, { log: 5 }, { log: 6 }, { log: 4, cone: 3 }] },
  mushroom: { name: '버섯집', icon: '🍄', say: '빨간 갓을 쓴 둥근 집. 동그란 창으로 숲이 보여요', size: '작은 집', build: mushroom, solid: { hx: 0, hz: 0, r: 2.75 }, top: 5.8, foot: [3.5, 3.5], door: [0, 2.75], chimney: [-1.86, 6.8, -1], glows: [[1.8, 1.6, 2.0], [-1.8, 1.6, 2.0], [1.12, 2.05, 2.9]], back: 2.9, high: 1.6, shade: [4.1, 4.1],
    steps: [{ stone: 5 }, { log: 4 }, { log: 5 }, { log: 3, mushroom: 4 }] },
};
export const STEP = ['터 닦기', '뼈대 세우기', '벽과 창 달기', '지붕 얹기'];

/** 도면으로 집 한 채를 세운다. parts[단계]를 보이거나 감춘다 */
export function createKit({ makeTexture, shared }) {
  const tex = surfaces(makeTexture), lit = { value: 0 }, cache = {}, mats = {}, base = { uTint: shared.uTint, uFogColor: shared.uFogColor, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uSnow: shared.uSnow, uShed: shared.uShed, uRain: shared.uWet, uSoak: shared.uSoak, uLit: lit };
  const mat = (k, ghost) => mats[k + (ghost ? '~' : '')] ||= k === 'line' ? new THREE.ShaderMaterial({ uniforms: { ...base, uAlpha: { value: ghost ? 0.34 : 1 } }, vertexShader: LV, fragmentShader: LF, side: THREE.BackSide })
    : new THREE.ShaderMaterial({ uniforms: { ...base, uMap: { value: tex[k] }, uPane: { value: k === 'pane' ? 1 : 0 }, uAlpha: { value: ghost ? 0.42 : 1 }, uWash: ghost ? wash : { value: new THREE.Color(1, 1, 1) }, uRoom: { value: ghost ? 0.42 : 0 } }, vertexShader: VS, fragmentShader: FS, vertexColors: true, side: k === 'pane' ? THREE.DoubleSide : THREE.FrontSide });
  const wash = { value: new THREE.Color(1, 0.96, 0.8) };
  const f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  function geos(k, paint) {
    if (cache[k] && !paint) return cache[k]; const b = builder(), out = ALL.map(() => []); b.paint = paint; PLANS[k].build(b);
    for (const [key, v] of b.bins) { const [s, t] = key.split('|'), g = new THREE.BufferGeometry(); g.setAttribute('position', f(v.p, 3)); g.setAttribute('normal', f(v.n, 3)); g.setAttribute('uv', f(v.u, 2)); g.setAttribute('color', f(v.c, 3)); out[s].push([t, g]); }
    for (const [s, v] of b.lines) { const g = new THREE.BufferGeometry(); g.setAttribute('position', f(v.p, 3)); g.setAttribute('normal', f(v.n, 3)); out[s].push(['line', g]); } return paint ? out : (cache[k] = out);
  }
  /** 그린 것을 한 덩어리로: 앞마당 장식처럼 집과 따로 세우는 것 */
  function piece(draw) { const b = builder(), q = new THREE.Group(); draw(b); for (const [key, v] of b.bins) { const g = new THREE.BufferGeometry(); g.setAttribute('position', f(v.p, 3)); g.setAttribute('normal', f(v.n, 3)); g.setAttribute('uv', f(v.u, 2)); g.setAttribute('color', f(v.c, 3)); const t = key.split('|')[1], m = new THREE.Mesh(g, mat(t)); m.userData.t = t; q.add(m); } for (const v of b.lines.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', f(v.p, 3)); g.setAttribute('normal', f(v.n, 3)); const m = new THREE.Mesh(g, mat('line')); m.userData.t = 'line'; q.add(m); } return q; }
  function make(k, paint = null) {
    const root = new THREE.Group(), parts = geos(k, paint).map((L) => { const q = new THREE.Group(); for (const [t, g] of L) { const m = new THREE.Mesh(g, mat(t)); m.userData.t = t; q.add(m); } root.add(q); return q; });
    //  풍차 날개처럼 따로 도는 조각은 지붕 단계에 함께 붙인다
    let spin = null; if (PLANS[k].spin) { spin = piece(PLANS[k].spin.build); spin.position.set(...PLANS[k].spin.at); parts[3].add(spin); }
    const dress = (q, ghost) => q.traverse((m) => { if (m.isMesh) m.material = mat(m.userData.t, ghost); });
    //  done 단계까지는 또렷하게, next 단계는 흐릿하게
    const show = (done, next = -1) => parts.forEach((q, i) => { q.visible = i < done || i === next; if (q.visible) dress(q, i >= done); });
    return { root, parts, show, dress, spin, free() { if (paint) root.traverse((m) => m.geometry?.dispose()); } };
  }
  return { make, piece, tex, lit, wash, mat };
}
