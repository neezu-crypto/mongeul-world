// 크리스마스 철에만 불러오는 것: 모두의 트리, 꼬마전구, 오늘의 선물 상자, 밤하늘 썰매. 늘 읽히는 스위치는 season.js
import { bus } from './bus.js?v=193';
import { store } from './save.js?v=193';
import { XMAS, xmasDay, dayNo } from './shared.js?v=193';
import { gift } from './furni.js?v=193';
import { addCarols } from './carols.js?v=193';
const KEY = 'fow:gift:v1', TAU = Math.PI * 2, HUE = [[1, 0.52, 0.42], [1, 0.86, 0.46], [0.5, 0.82, 1], [1, 0.62, 0.82], [0.62, 0.95, 0.6]];
//  잎 네 겹: [반지름, 밑 높이, 키]. 장식은 아래 세 겹의 끝을 따라 여덟 개씩
const FIR = [[2.25, 0.95, 2.9], [1.82, 2.55, 2.6], [1.38, 4.0, 2.3], [0.88, 5.35, 1.9]], TOP = 7.25;
const SLOT = Array.from({ length: XMAS.N }, (_, i) => { const k = Math.floor(i / 8), [r, y, h] = FIR[k], a = (i % 8) / 8 * TAU + k * 0.39, d = 0.42 + (i % 2) * 0.3; return { a, y: y + d, r: r * (1 - d / h) + 0.09 }; });
const GIFTS = [['log', 2], ['stone', 2], ['acorn', 2], ['cone', 2], ['dew', 1], ['flowerRed', 2], ['berry', 2], ['flowerBlue', 2]];
const mix = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };

export function createXmas(g) {
  const { THREE, scene, player, camera, kit, toast, sound, calm, shared } = g;
  addCarols();
  let skew = 0, site = -1, slots = Array(XMAS.N).fill(0), full = 0, root = null, balls = null, pole = null, star = null, waiting = false; const now = () => Date.now() + skew, lit = () => Math.floor(slots.filter(Boolean).length / 8);
  let S = { d: 0, l: [] }; try { const q = JSON.parse(localStorage.getItem(KEY) || 'null'); if (q && Number.isInteger(q.d) && Array.isArray(q.l)) S = { d: q.d, l: q.l.filter((i) => Number.isInteger(i) && i >= 0 && i < 5).slice(0, 5), ...(q.t && Array.isArray(q.t.s) && q.t.s.length === XMAS.N && q.t.s.every((v) => Number.isInteger(v) && v >= 0 && v <= XMAS.KINDS.length) && [q.t.n, q.t.f, q.t.y].every((v) => Number.isInteger(v) && v >= 0) ? { t: { s: q.t.s, n: q.t.n, f: q.t.f, y: q.t.y, p: Number.isInteger(q.t.p) && XMAS.SITES[q.t.p] ? q.t.p : -1 } } : {}) }; } catch (_) { /* 처음부터 */ }
  const save = () => store(KEY, JSON.stringify(S));

  // ───────── 꼬마전구 ─────────  한 번에 그린다. 겹 번호(layer)가 켜진 겹보다 작아야 불이 들어온다
  const U = { uTime: shared.uTime, uTint: shared.uTint, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uNight: { value: 0 }, uLit: { value: 0 }, uH: { value: 600 }, uStill: { value: calm ? 1 : 0 } };
  const bulbMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec3 tone; attribute vec2 info; uniform float uTime, uFogNear, uFogFar, uH, uLit, uNight, uStill; varying vec3 vC; varying float vA, vOn, vB;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z; mv.xyz *= 1.0 - 0.12 / max(d, 0.5); vC = tone; vB = step(info.y, uLit); vOn = vB * mix(0.62 + 0.38 * smoothstep(-0.5, 0.5, sin(uTime * 1.9 + info.x * 6.283)), 1.0, uStill);
        vA = 1.0 - smoothstep(uFogNear, uFogFar, d); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uH * projectionMatrix[1][1] * (0.095 + 0.15 * uNight * vB) / d, 2.0, 40.0); }`,
    fragmentShader: `uniform float uNight; uniform vec3 uTint; varying vec3 vC; varying float vA, vOn, vB; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, core = mix(0.82, 0.36, uNight * vB), dot = 1.0 - smoothstep(core - 0.16, core, r), glow = uNight * vOn * pow(max(0.0, 1.0 - r), 2.0) * 0.8;
        float a = max(dot, glow) * vA; if (a < 0.02) discard; vec3 off = vC * 0.72 * uTint, on = mix(vC, vec3(1.0, 0.97, 0.88), dot * 0.55); gl_FragColor = vec4(mix(off, on, vOn * (0.45 + 0.55 * uNight)), a);
      #include <colorspace_fragment>
      }` });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x4c5a48, transparent: true }), runs = [];
  /** 점들을 잇는 줄에 전구를 단다. sag: 늘어지는 깊이 */
  function strand(R, pts, { gap = 0.55, sag = 0, layer = 0 } = {}) {
    for (let i = 1; i < pts.length; i += 1) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / gap)), at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
      for (let j = 0; j < n; j += 1) { const p = at(j / n), q = at((j + 1) / n), m = at((j + 0.5) / n), k = R.p.length / 3; R.w.push(...p, ...q); R.p.push(m[0], m[1] - 0.05, m[2]); R.c.push(...HUE[k % 5]); R.i.push((k * 0.382) % 1, layer); } }
  }
  const strands = () => ({ p: [], c: [], i: [], w: [] }), f32 = (a, n) => new THREE.Float32BufferAttribute(a, n);
  function hang(R, to) { const q = new THREE.BufferGeometry(), w = new THREE.BufferGeometry(); q.setAttribute('position', f32(R.p, 3)); q.setAttribute('tone', f32(R.c, 3)); q.setAttribute('info', f32(R.i, 2)); w.setAttribute('position', f32(R.w, 3)); const m = new THREE.Points(q, bulbMat), l = new THREE.LineSegments(w, wireMat); m.renderOrder = 5; m.frustumCulled = l.frustumCulled = to !== scene; to.add(l, m); runs.push(m, l); return R.p.length / 3; }
  const world = strands(); let bulbs = 0;
  { const L = g.lamps; strand(world, [...L, L[0]], { sag: 0.3 }); }
  for (const q of g.docks) for (const s of [-1, 1]) { const at = (u, y) => [q.x + q.dx * u - q.dz * s * 1.2, q.y + y, q.z + q.dz * u + q.dx * s * 1.2], P = []; for (let u = 1; u <= q.len; u += (q.len - 1.3) / 3) P.push(at(u, 1.1)); strand(world, P, { sag: 0.16, gap: 0.6 }); strand(world, [P.at(-1), at(q.len - 0.35, 2.45)], { gap: 0.5 }); }
  strand(world, g.rail, { gap: 0.62 }); strand(world, g.eaves, { gap: 0.72 }); bulbs += hang(world, scene); { const R = strands(); for (const P of g.deck) strand(R, P, { gap: 0.6 }); bulbs += hang(R, g.shipBody); }

  // ───────── 모두의 트리 ─────────
  const spot = () => (site < 0 ? null : XMAS.SITES[site]);
  function ornament(b, i, k) {
    const { a, y, r } = SLOT[i], x = Math.cos(a) * r, z = Math.sin(a) * r, rot = [0, -a + Math.PI / 2, 0], kind = XMAS.KINDS[k - 1], o = (geo, dy, scale, color, line = true, out = 0) => b.put(0, 'plain', geo, { at: [x + Math.cos(a) * out, y + dy, z + Math.sin(a) * out], rot, scale, color, line }), ball = new THREE.SphereGeometry(1, 12, 9);
    o(ball, 0.17, [0.035, 0.05, 0.035], 0xf6cf6a, false);
    if (kind === 'cone') { for (let j = 0; j < 4; j += 1) o(new THREE.ConeGeometry(1, 1.1, 9), 0.09 - j * 0.075, [[0.07, 0.11, 0.12, 0.085][j], 0.11, [0.07, 0.11, 0.12, 0.085][j]], [0xb98258, 0xa87048][j % 2], j === 1); }
    else if (kind.startsWith('flower')) { const c = { flowerRed: 0xff8f98, flowerBlue: 0x86b4f5, flowerYellow: 0xffd978, flowerPurple: 0xbd9df3 }[kind]; for (let j = 0; j < 5; j += 1) { const q = j / 5 * TAU + 0.3, u = Math.cos(q) * 0.1; b.put(0, 'plain', ball, { at: [x - Math.sin(a) * u, y + Math.sin(q) * 0.1, z + Math.cos(a) * u], rot, scale: [0.082, 0.082, 0.045], color: c }); } o(ball, 0, [0.06, 0.06, 0.06], 0xfff1b8, false, 0.03); }
    else if (kind === 'crystal') { o(new THREE.OctahedronGeometry(1), -0.02, [0.1, 0.2, 0.1], 0x9fd8f5); o(new THREE.OctahedronGeometry(1), -0.08, [0.055, 0.11, 0.055], 0xc9b8f7, false, 0.09); }
    else if (kind === 'acorn') { o(ball, -0.04, [0.1, 0.13, 0.1], 0xd99a5c); o(new THREE.SphereGeometry(1, 12, 6, 0, 7, 0, Math.PI / 2), 0.01, [0.125, 0.1, 0.125], 0x8d5f40); }
    else { o(ball, 0, [0.125, 0.125, 0.125], 0xa9e2ee); o(ball, 0.045, [0.03, 0.03, 0.02], 0xffffff, false, 0.115); }
  }
  const drop = (q) => { if (!q) return; q.removeFromParent(); q.traverse((m) => m.geometry?.dispose()); };
  function dress() { // 장식이 바뀔 때만 한 덩어리로 다시 만든다
    drop(balls); balls = null; if (!root) return; if (slots.some(Boolean)) { balls = kit.piece((b) => slots.forEach((k, i) => k && ornament(b, i, k))); root.add(balls); } U.uLit.value = lit(); star.visible = lit() >= 3; label();
  }
  function label() { if (!pole) return; const c = pole.map.image.getContext('2d'), W = 384, H = 200; c.clearRect(0, 0, W, H); c.fillStyle = '#4f8a5e'; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 30); c.fill(); c.lineWidth = 8; c.strokeStyle = '#fff6e2'; c.stroke(); c.fillStyle = '#fffdf2'; c.textAlign = 'center'; c.textBaseline = 'middle'; const F = '"Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.font = `700 50px ${F}`; c.fillText('모두의 트리', W / 2, 62); c.font = `600 32px ${F}`; c.fillText(`장식 ${slots.filter(Boolean).length} / ${XMAS.N}`, W / 2, 116); c.fillText(full ? `완성 ${full}번` : '하나씩 걸어 주세요', W / 2, 156); pole.map.needsUpdate = true; }
  /** 잎 한 겹: 본섬 소나무 그림처럼 밑단이 둥글게 늘어진 치마 */
  function skirt(r, k, n) {
    const N = n * 8, M = 7, P = [], I = [], bend = (a) => Math.sqrt(Math.abs(Math.cos(a * n / 2))), ring = (f) => { for (let i = 0; i <= N; i += 1) { const a = i / N * TAU, q = Math.max(0, 1 - f * 3.2) ** 2, w = Math.max(0.001, r * (1 - f) + q * r * 0.07 * (bend(a) * 2 - 1)); P.push(Math.cos(a) * w, f * k - q * (0.05 + 0.2 * bend(a)), Math.sin(a) * w); } };
    for (let j = 0; j <= M; j += 1) ring((j / M) ** 1.6); const quad = (o, q) => { for (let i = 0; i < N; i += 1) I.push(o + i, q + i, o + i + 1, o + i + 1, q + i, q + i + 1); }; for (let j = 0; j < M; j += 1) quad(j * (N + 1), (j + 1) * (N + 1));
    { const o = P.length / 3; ring(0); const q = P.length / 3; for (let i = 0; i <= N; i += 1) { const a = i / N * TAU; P.push(Math.cos(a) * r * 0.3, 0.3, Math.sin(a) * r * 0.3); } quad(q, o); } // 밑에서 올려다보이는 안쪽
    const G = new THREE.BufferGeometry(); G.setAttribute('position', f32(P, 3)); G.setAttribute('uv', f32(Array.from({ length: P.length / 3 * 2 }, (_, i) => (i % 2 ? Math.floor(i / 2 / (N + 1)) / M : ((i / 2) % (N + 1)) / N * 3)), 2)); G.setIndex(I); G.computeVertexNormals(); return G;
  }
  function plant() {
    const [X, Z] = spot(); let y = 99; for (let i = 0; i < 8; i += 1) y = Math.min(y, g.heightAt(X + Math.cos(i / 8 * TAU) * 0.8, Z + Math.sin(i / 8 * TAU) * 0.8)); root = new THREE.Group(); root.position.set(X, y - 0.05, Z); const face = Math.atan2(-X, -Z);
    const body = kit.piece((b) => {
      b.log(0, [0, -0.6, 0], [0, 1.5, 0], 0.32, { color: 0x9a6a48 }); FIR.forEach(([r, h, k], j) => { const tint = b.bins.get('0|plain')?.c.length || 0; const [up, lo] = [[0x8fcf9f, 0x57a07a], [0x97d5a6, 0x5fa981], [0xa0dcae, 0x67b289], [0xa9e2b6, 0x70ba92]][j]; b.put(0, 'plain', skirt(r, k, 11 - j), { at: [0, h, 0] }); const q = b.bins.get('0|plain'), A = new THREE.Color(lo), B = new THREE.Color(up); for (let i = tint; i < q.c.length; i += 3) { const u = Math.min(1, Math.max(0, (q.p[i + 1] - h) / k * 1.5)); for (const [e, c] of ['r', 'g', 'b'].entries()) q.c[i + e] = A[c] + (B[c] - A[c]) * u; } });
      for (let i = 0; i < 9; i += 1) { const a = i / 9 * TAU; b.put(0, 'plain', new THREE.IcosahedronGeometry(1, 1), { at: [Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62], rot: [0, a * 3, 0], scale: [0.24, 0.2, 0.2], color: [0xcfc6be, 0xdcd4c8, 0xc3bcba][i % 3] }); }
      const c = Math.cos(face), s = Math.sin(face), at = (x, h, z) => [x * c + z * s, h, -x * s + z * c]; b.log(0, at(1.75, -0.7, 2.1), at(1.75, 1.55, 2.1), 0.06, { n: 7, color: 0x8b5b40 }); b.box(0, 'plank', [1.5, 0.82, 0.08], { at: at(1.75, 1.3, 2.17), rot: [0, face, 0], color: 0xd9a876 });
      gift(b, ...at(-1.35, 0, 1.75), 0.55, 0.42, face + 0.2, 0xf08c7c, 0xfff1d8); gift(b, ...at(-0.8, 0, 2.15), 0.38, 0.32, face - 0.4, 0x8fc4b8, 0xf6cf6a);
    }); root.add(body);
    star = kit.piece((b) => { const q = new THREE.Shape(); for (let i = 0; i < 10; i += 1) { const r = i % 2 ? 0.19 : 0.42, a = i / 10 * TAU + Math.PI / 2; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); b.put(0, 'pane', new THREE.ExtrudeGeometry(q, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06), { at: [0, TOP + 0.28, 0], rot: [0, face, 0], color: 0xffe39a }); }); root.add(star);
    pole = new THREE.MeshBasicMaterial({ map: g.makeTexture(384, 200, () => {}), transparent: true }); const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.74), pole), c = Math.cos(face), s = Math.sin(face); sign.position.set(1.75 * c + 2.225 * s, 1.3, -1.75 * s + 2.225 * c); sign.rotation.y = face; root.add(sign);
    const R = strands(); for (let j = 0; j < 3; j += 1) { const [r, y0, h] = FIR[j], P = []; for (let i = 0; i <= 18; i += 1) { const a = i / 18 * TAU, d = 0.98 + (j < 2 ? 0.25 : 0.1) * Math.sin(a * 1.0 + j) * 0.4; P.push([Math.cos(a) * (r * (1 - d / h) + 0.06), y0 + d, Math.sin(a) * (r * (1 - d / h) + 0.06)]); } strand(R, P, { gap: 0.42, layer: j + 1 }); } bulbs += hang(R, root);
    scene.add(root); g.clear(X, Z, FIR[0][0] + 0.2); g.block(X, Z, XMAS.R); g.keep(X, Z, XMAS.HOME, XMAS.PUT); for (const p of g.pickups) if (Math.hypot(p.x - X, p.z - Z) < 2.6) { p.gone = true; p.takenAt = 1e12; g.setVisible(p, false); }
    if (Math.hypot(player.x - X, player.z - Z) < XMAS.R + 0.4) { const a = Math.atan2(player.z - Z, player.x - X); player.x = X + Math.cos(a) * (XMAS.R + 0.6); player.z = Z + Math.sin(a) * (XMAS.R + 0.6); }
    dress();
  }
  /** 비어 있는 자리 가운데 내가 선 쪽에서 손이 닿을 만한 곳 */
  function free() { const [X, Z] = spot(), a = Math.atan2(player.z - Z, player.x - X); let best = -1, low = 9e9; slots.forEach((k, i) => { if (k) return; const d = Math.abs(((SLOT[i].a - a) % TAU + TAU * 1.5) % TAU - Math.PI) + Math.floor(i / 8) * 1.6; if (d < low) { low = d; best = i; } }); return best; }
  // 반짝임: 거는 순간 잠깐
  const SP = 18, spGeo = new THREE.BufferGeometry().setAttribute('position', f32(new Float32Array(SP * 3), 3)), spark = new THREE.Points(spGeo, new THREE.PointsMaterial({ map: g.glowTex, color: 0xffe9a8, size: 0.3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); spark.visible = false; spark.frustumCulled = false; scene.add(spark); let sp = null;
  const twinkle = (x, y, z) => { sp = { t: 0, l: Array.from({ length: SP }, (_, i) => { const a = i / SP * TAU, k = 0.5 + Math.random() * 0.8; return [x, y, z, Math.cos(a) * k, 0.4 + Math.random() * 0.9, Math.sin(a) * k]; }) }; spark.visible = true; };
  function put(i, k, by) {
    const was = lit(); slots[i] = k; dress(); const q = SLOT[i], [x, y, z] = [root.position.x + Math.cos(q.a) * (q.r + 0.15), root.position.y + q.y, root.position.z + Math.sin(q.a) * (q.r + 0.15)]; const d = Math.hypot(player.x - x, player.z - z); if (d < 60) twinkle(x, y, z);
    if (d < 26) { if (lit() > was) { sound.chime(true); toast(lit() >= 3 ? '🌟 트리가 완성됐어요! 꼭대기 별이 켜졌어요' : `✨ 트리에 불빛이 ${lit()}층까지 들어왔어요`, 4600); if (lit() >= 3) g.cheer(); } else sound.chime(false); } if (by && lit() === was) toast(`🎄 ${g.nameOf(XMAS.KINDS[k - 1])} 장식을 걸었어요 · ${slots.filter(Boolean).length}/${XMAS.N}`);
  }
  function add(kind) {
    const i = free(); if (i < 0) { toast('트리가 가득 찼어요. 내일 아침 6시에 다시 비워요'); return; } if (waiting || !bus.may('play') || !g.take(kind)) return; g.busy();
    if (bus.multi) { waiting = true; if (!bus.ask({ t: 'xh', i, k: kind }, { no: () => { waiting = false; g.give(kind); } })) { waiting = false; g.give(kind); } return; }
    slots[i] = 0; put(i, XMAS.KINDS.indexOf(kind) + 1, true); if (slots.every(Boolean)) { S.t.n = full = full + 1; S.t.f = Math.max(1, dayNo(now(), 6)); label(); } S.t.s = [...slots]; save();
  }
  const near = () => spot() && Math.hypot(player.x - spot()[0], player.z - spot()[1]) < 4.7;
  const menu = () => { const n = slots.filter(Boolean).length, L = XMAS.KINDS.filter((k) => g.count(k) > 0); return { title: '🎄 모두의 트리', note: n === XMAS.N ? '완성! 내일 아침 6시에 다시 비워요' : `장식 ${n}/${XMAS.N}${bus.multi ? ' · 하루에 세 개씩' : ''}`, opts: n === XMAS.N ? [['✨', '가만히 바라보기', () => g.cheer()]] : L.length ? L.map((k) => [g.iconOf(k), `${g.nameOf(k)} 걸기 (${g.count(k)}개)`, () => add(k)]) : [['🌰', '무엇을 걸 수 있을까?', () => toast('솔방울, 들꽃, 별빛 수정, 도토리, 이슬 구슬을 주워 오면 걸 수 있어요', 5200)]] }; };

  // ───────── 오늘의 선물 상자 ─────────  날짜로 자리를 계산한다. 사람마다 따로 열고, 날짜와 번호만 남긴다
  let box = [], boxDay = -1; const model = kit.piece((b) => { gift(b, 0, 0, 0, 0.56, 0.46, 0, 0xe2574f, 0xfff1d8); });
  function wrap() {
    const d = dayNo(now()); if (d === boxDay) return; boxDay = d; for (const q of box) q.m.removeFromParent(); box = []; if (S.d !== d) { S.d = d; S.l = []; } if (!xmasDay(now()) && !g.forced()) return;
    const L = g.pickups.filter((p) => !p.once && !p.gone).map((p) => [p.x, p.z]).filter(([x, z]) => { const r = Math.hypot(x, z); return r > 22 && r < 120 && g.heightAt(x, z) > 0.2; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let i = 0, t = 0; i < 5 && t < 200 && L.length; t += 1) { const [px, pz] = L[mix(d * 211 + t, i) % L.length], x = px + 0.9, z = pz + 0.4; if (box.some((q) => Math.hypot(q.x - x, q.z - z) < 24) || !g.open(x, z)) continue; const m = model.clone(), y = g.heightAt(x, z); m.position.set(x, y - 0.03, z); m.rotation.y = mix(d, i) % 6; m.visible = false; scene.add(m); box.push({ i, x, z, y, m, open: S.l.includes(i), pop: 0 }); i += 1; }
  }
  function unwrap(q) {
    if (q.open) return; const s = mix(boxDay * 31, q.i + 9), seed = g.seeds.length && s % 3 === 0, [k, n] = seed ? [g.seeds[s % g.seeds.length], 1] : GIFTS[(s >>> 3) % GIFTS.length]; let got = 0; for (let j = 0; j < n; j += 1) if (g.give(k)) got += 1; if (!got) { toast('🎒 가방이 가득 찼어요. 자리를 비우고 다시 열어 보세요'); return; }
    q.open = true; q.pop = 1; S.l.push(q.i); save(); g.busy(); sound.chime(true); twinkle(q.x, q.y + 0.6, q.z); toast(`🎁 ${g.nameOf(k)} ${got}개가 들어 있어요! 오늘의 선물 ${S.l.length}/5`, 4200);
  }
  const closeBox = () => box.find((q) => !q.open && Math.hypot(q.x - player.x, q.z - player.z) < 2.3);

  // ───────── 밤하늘 썰매 ─────────  24·25일 밤 정각마다 45초 동안 멀리 지나간다
  let ride = null, last = -1; const RIDE = 45, sled = new THREE.Mesh(new THREE.PlaneGeometry(74, 18.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, map: g.makeTexture(1024, 256, (c) => {
    c.fillStyle = c.strokeStyle = '#ffffff'; c.lineCap = c.lineJoin = 'round'; const E = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); }, L = (w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
    //  앞에서 끄는 몽실이 넷: 사슴뿔 머리띠를 했다
    [[880, 74], [740, 92], [600, 110], [460, 126]].forEach(([x, y], i) => { E(x, y, 40, 27, -0.1); E(x + 42, y - 24, 24, 22); E(x + 26, y - 42, 8, 11); E(x + 54, y - 44, 8, 11); E(x - 40, y - 10, 13, 10); const s = i % 2 ? 1 : -1; for (const [a, b] of [[-22, -14 * s], [-8, 14 * s], [16, -14 * s], [30, 16 * s]]) L(12, [x + a, y + 18], [x + a + b, y + 42]); for (const e of [-1, 1]) L(5, [x + 41 + e * 8, y - 44], [x + 41 + e * 17, y - 66], [x + 41 + e * 29, y - 71]); L(3, [x - 40, y], [x - 118, y + 14]); });
    c.beginPath(); c.moveTo(110, 122); c.bezierCurveTo(112, 176, 140, 196, 190, 196); c.lineTo(290, 196); c.bezierCurveTo(330, 194, 344, 164, 340, 138); c.bezierCurveTo(318, 160, 290, 160, 250, 158); c.bezierCurveTo(200, 158, 176, 150, 168, 116); c.closePath(); c.fill(); L(8, [120, 222], [320, 222], [352, 206], [360, 188]); L(7, [180, 196], [172, 222]); L(7, [280, 196], [288, 222]); E(176, 104, 46, 42); E(262, 118, 30, 38); E(266, 78, 24, 21); c.beginPath(); c.moveTo(242, 70); c.quadraticCurveTo(250, 38, 222, 32); c.quadraticCurveTo(276, 26, 290, 68); c.closePath(); c.fill(); E(222, 34, 8, 8); L(9, [276, 108], [312, 120]);
  }) })); sled.visible = false; sled.renderOrder = -1; sled.frustumCulled = false; scene.add(sled);
  function fly(dt) {
    if (!ride) { const k = new Date(now() + 324e5), h = k.getUTCHours(), n = xmasDay(now()), night = (n === 24 && h >= 18) || (n === 25 && (h >= 18 || h < 6)) || (n === 26 && h < 6), id = Math.floor(now() / 36e5); if (night && k.getUTCMinutes() === 0 && last !== id && !g.inside()) { last = id; pass(); } return; }
    ride.t += dt; const u = ride.t / RIDE; if (u >= 1) { ride = null; sled.visible = false; return; } const a = ride.a + (u - 0.5) * 2.3, R = 250; sled.visible = !g.inside(); sled.position.set(camera.position.x + Math.sin(a) * R, 64 + Math.sin(u * Math.PI) * 24 + (calm ? 0 : Math.sin(ride.t * 1.3) * 1.6), camera.position.z + Math.cos(a) * R); sled.lookAt(camera.position.x, sled.position.y, camera.position.z);
    sled.scale.x = -1; const e = Math.min(1, u * 9, (1 - u) * 9); sled.material.opacity = e * 0.86; const n = g.night(); sled.material.color.setRGB(0.13 + 0.62 * n, 0.12 + 0.58 * n, 0.24 + 0.52 * n); ride.b -= dt; if (ride.b <= 0 && !g.inside()) { ride.b = 1.15; for (let i = 0; i < 3; i += 1) sound.jingle(1900 + i * 260, i * 0.09, 0.016 * e); }
  }
  function pass() { ride = { t: 0, a: player.yaw + Math.PI, b: 0.4 }; toast('🛷 어디선가 방울 소리가 들려요. 하늘을 올려다보세요', 6000); }

  function load(k, s, n) { if (k !== undefined && k >= 0 && site < 0) site = k; slots = [...s]; full = n; if (site >= 0 && !root) plant(); else dress(); }
  function solo() { // 혼자 하기: 자리와 비우는 때를 여기서 정한다
    if (bus.multi) return; const t = now(), y = new Date(t + 324e5 - 60 * 864e5).getUTCFullYear(); let turn = false; if (!S.t || S.t.y !== y) { S.t = { s: Array(XMAS.N).fill(0), n: 0, f: 0, y, p: -1 }; turn = true; } if (S.t.p < 0) { S.t.p = XMAS.SITES.findIndex(([x, z]) => g.vacant(x, z, XMAS.HOME, XMAS.PUT)); turn = true; } if (S.t.f && dayNo(t, 6) > S.t.f) { S.t.s.fill(0); S.t.f = 0; turn = true; } if (turn || !root) { load(S.t.p, S.t.s, S.t.n); save(); }
  }
  solo(); wrap(); let beat = 0;
  return {
    near, menu, closeBox, unwrap, pass, get site() { return spot(); }, get slots() { return slots; }, get bulbs() { return bulbs; }, get box() { return box; }, get root() { return root; }, get ride() { return ride; }, sled,
    got(m) { if (m.t === 'xh') { const mine = bus.done(m); full = m.n; if (root) put(m.i, m.k, !!mine); if (mine) waiting = false; return; } if (m.at) skew = m.at - Date.now(); load(m.site, m.s, m.n); boxDay = -1; wrap(); },
    update(dt) {
      beat -= dt; if (beat <= 0) { beat = 2; solo(); wrap(); } U.uNight.value = g.night(); U.uH.value = g.height(); wireMat.color.setRGB(0.3, 0.35, 0.28).multiply(shared.uTint.value); if (root) { const d = Math.hypot(camera.position.x - root.position.x, camera.position.z - root.position.z); root.visible = d < g.far() + 6; if (balls) balls.visible = d < 80; if (pole) pole.color.copy(shared.uTint.value); }
      for (const q of box) { const d = Math.hypot(camera.position.x - q.x, camera.position.z - q.z); if (q.pop > 0) { q.pop = Math.max(0, q.pop - dt * 2.2); const s = q.pop > 0.6 ? 1 + (1 - q.pop) * 0.5 : q.pop * 2; q.m.scale.setScalar(Math.max(0.001, s)); } q.m.visible = d < 90 && (!q.open || q.pop > 0); }
      if (sp) { sp.t += dt; const p = spGeo.attributes.position; sp.l.forEach((q, i) => p.setXYZ(i, q[0] + q[3] * sp.t, q[1] + q[4] * sp.t - 0.9 * sp.t * sp.t, q[2] + q[5] * sp.t)); p.needsUpdate = true; spark.material.opacity = Math.max(0, 1 - sp.t / 1.1); if (sp.t > 1.1) { sp = null; spark.visible = false; } } fly(dt);
    },
  };
}
