// 패러글라이딩: 화산섬 활공장에서 달려 뛰어내려 바람을 타고 난다. 물에 빠지면 구조대가 와서 물가에 내려 준다. 앞이 -z
import * as THREE from './vendor/three.module.min.js';
import { DOCKS, GLIDE, VOLC, seaClamp } from './shared.js?v=229';
import { WARM, dropAt, fly, moor, rescueAt, rescueLen, rescueTime, warmAt, EYE, RING, wing } from './glider.js?v=229';
import { seaRoute } from './searoute.js?v=229';
import { MULTI, store } from './save.js?v=229';
import { bus } from './bus.js?v=229';
import { NEAR, SOFT, breeze, drop as dropping, fall, opens } from './laws.js?v=229';
const PI = Math.PI, TAU = PI * 2, KEY = 'fow:glide:v1', G = GLIDE, L = G.land, HANG = 5.1;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), turnTo = (a, b) => ((b - a + PI) % TAU + TAU) % TAU - PI, ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hear = (x, z, fn, far) => (bus.ears ? bus.hear(x, z, fn, far) : fn()), FX = -Math.sin(G.dir), FZ = -Math.cos(G.dir), MOORS = DOCKS.map((_, k) => moor(k));

export function createGlide(g) {
  const { scene, player, camera, kit, calm, toast, sound, waterY } = g, crewOf = new Map(), post = (o) => (MULTI ? g.post(o) : true), S = { best: 0, far: 0 };
  let q = wing(), step = '', since = 0, clock = 0, hoop = 0, got = 0, air = 0, me = null, sos = null, plan = null, warmed = false, flapAt = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) for (const k of ['best', 'far']) if (Number.isFinite(s[k]) && s[k] > 0) S[k] = Math.min(9999, s[k]); } catch (_) { /* 기록 없음 */ }
  const save = () => store(KEY, JSON.stringify({ best: S.best, far: Math.round(S.far) }));

  // ───────── 모양 ─────────
  const camFar = (x, z) => Math.hypot(x - camera.position.x, z - camera.position.z), still = [];
  const place = (draw, x, y, z, ry = 0) => { const m = kit.piece(draw); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); still.push({ m, x, z }); return m; };
  const HUES = [[0xff8f6b, 0xffd36e, 0xfff6e4], [0x6fb7d8, 0xfff6e4, 0xffd36e], [0x86c08a, 0xfff6e4, 0xff9aa8], [0xc79bd6, 0xfff6e4, 0x8fd0c8], [0xf0a24f, 0x5aa9b8, 0xfff6e4]];
  /** 날개: 활처럼 굽은 천과 줄. 발끝이 y=0인 사람의 머리 위 */
  function canopy(hue) {
    const m = new THREE.Group(); m.add(kit.piece((b) => {
      const N = 15, R = 4.6, A = 1.02, C = 1.75, at = (i, u, top) => { const a = (i / N - 0.5) * 2 * A, tip = 1 - 0.42 * Math.abs(i / N - 0.5) ** 2 * 4, w = C * tip, th = 0.27 * tip * Math.sin(Math.min(1, u * 1.25 + 0.04) * PI * 0.93) ** 0.7, r = R + (top ? th : -th * 0.25); return [Math.sin(a) * r, HANG - R + Math.cos(a) * r + 0.35, (u - 0.36) * w]; };
      for (let i = 0; i < N; i += 1) { const P = [], put3 = (...t) => t.forEach((v) => P.push(...v)), M = 6; for (let k = 0; k < M; k += 1) { const u = k / M, v = (k + 1) / M; for (const top of [true, false]) { const a = at(i, u, top), c = at(i + 1, u, top), d = at(i, v, top), e = at(i + 1, v, top); if (top) put3(a, d, c, c, d, e); else put3(a, c, d, c, e, d); } } for (const u of [0, 1]) { const a = at(i, u, true), c = at(i + 1, u, true), d = at(i, u, false), e = at(i + 1, u, false); if (u) put3(a, d, c, c, d, e); else put3(a, c, d, c, e, d); }
        const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); o.computeVertexNormals(); const c = Math.abs(i - 7); b.put(0, 'plain', o, { color: hue[c < 2 ? 1 : c % 3 === 2 ? 2 : 0] }); }
      for (const s of [-1, 1]) { b.box(0, 'plain', [0.05, 0.5, 0.05], { at: [s * 0.27, 1.62, 0], color: 0x6b5348, line: false }); for (const [i, u] of [[1, 0.3], [3, 0.2], [3, 0.75], [5.5, 0.25], [6.6, 0.7]]) { const e = at(s < 0 ? i : N - i, u, false); b.log(0, [s * 0.27, 1.85, 0], e, 0.011, { n: 3, color: 0xf3e2c0, ends: false, line: false }); } }
      b.box(0, 'plain', [0.66, 0.13, 0.5], { at: [0, 0.16, 0.04], color: 0xe9a56b });
    })); m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); return { m, bank: 0, open: 0 };
  }
  /** 구조 보트 */
  function boat(b) {
    const O = 0xff7f3f, W = 0xfff4e2; for (const s of [-1, 1]) { b.log(0, [s * 0.78, 0.2, 1.7], [s * 0.78, 0.22, -0.9], 0.3, { n: 10, color: O, ends: false }); b.put(0, 'plain', new THREE.SphereGeometry(0.3, 12, 8), { at: [s * 0.78, 0.2, 1.7], color: O }); b.log(0, [s * 0.78, 0.22, -0.9], [s * 0.18, 0.42, -2.05], 0.29, { n: 10, r1: 0.2, color: O, ends: false }); b.put(0, 'plain', new THREE.SphereGeometry(0.21, 12, 8), { at: [s * 0.18, 0.42, -2.05], color: O }); b.log(0, [s * 0.8, 0.47, 1.3], [s * 0.8, 0.49, -0.7], 0.035, { n: 5, color: W }); }
    b.box(0, 'plain', [1.3, 0.16, 2.9], { at: [0, 0.12, 0.35], color: 0x7d8a92 }); b.box(0, 'plain', [1.4, 0.42, 0.14], { at: [0, 0.26, 1.72], color: 0x7d8a92 }); b.box(0, 'plain', [0.34, 0.62, 0.42], { at: [0, 0.42, 1.98], color: 0x4f5d66 }); b.box(0, 'plain', [0.26, 0.2, 0.36], { at: [0, 0.82, 1.98], color: W });
    b.box(0, 'plain', [0.62, 0.66, 0.36], { at: [0, 0.5, -0.45], color: W }); b.put(0, 'plain', new THREE.TorusGeometry(0.17, 0.03, 6, 14), { at: [0, 0.9, -0.22], rot: [-0.6, 0, 0], color: 0x4f5d66 }); b.box(0, 'plain', [0.9, 0.12, 0.34], { at: [0, 0.4, 0.55], color: 0xc98a58 });
    b.log(0, [0.5, 0.3, 1.6], [0.5, 1.75, 1.6], 0.035, { n: 6, color: W }); b.box(0, 'plain', [0.03, 0.34, 0.5], { at: [0.5, 1.55, 1.88], color: 0xe2574f }); b.put(0, 'pane', new THREE.SphereGeometry(0.1, 10, 8), { at: [0.5, 1.83, 1.6] }); b.put(0, 'plain', new THREE.TorusGeometry(0.24, 0.075, 8, 16), { at: [0, 0.52, -0.25], color: W });
  }
  const tubeOf = () => { const m = kit.piece((b) => { for (let i = 0; i < 8; i += 1) b.put(0, 'plain', new THREE.TorusGeometry(0.52, 0.16, 9, 5, PI / 4).rotateX(PI / 2), { rot: [0, i * PI / 4, 0], color: i % 2 ? 0xfff4e2 : 0xff7f3f, line: false }); }); return m; };
  // 활공장: 나무 바닥, 바람 자루, 팻말, 접어 둔 날개
  place((b) => {
    for (let i = 0; i < 11; i += 1) b.box(0, 'plank', [4.4, 0.09, 0.56], { at: [0, 0.03, 2.6 - i * 0.6], color: i % 2 ? 0xe0b182 : 0xd8a676 }); for (const s of [-1, 1]) { b.log(0, [s * 2.15, -2.6, -3.3], [s * 2.15, 0.02, -3.3], 0.13, { color: 0x8b6a58 }); for (const z of [2.5, 0.4]) b.log(0, [s * 2.2, -0.5, z], [s * 2.2, 0.95, z], 0.075, { n: 7, color: 0x8b6a58 }); b.log(0, [s * 2.2, 0.82, 2.5], [s * 2.2, 0.82, 0.4], 0.035, { n: 6, color: 0xf3e2c0 }); }
    for (const [x, c] of [[-3.1, 0xff8f6b], [-3.5, 0x6fb7d8]]) { b.put(0, 'plain', new THREE.CylinderGeometry(0.2, 0.2, 1.3, 10), { at: [x, 0.2, 1.85], rot: [PI / 2, 0, 0], color: c }); b.put(0, 'plain', new THREE.CylinderGeometry(0.215, 0.215, 0.12, 10), { at: [x, 0.2, 1.85], rot: [PI / 2, 0, 0], color: 0xfff6e4, line: false }); } b.log(0, [2.9, -0.6, -1.7], [2.9, 3.7, -1.7], 0.07, { n: 8, color: 0xfff4e2 });
  }, G.x, G.y, G.z, G.dir);
  const sock = kit.piece((b) => { for (let i = 0; i < 5; i += 1) b.put(0, 'plain', new THREE.CylinderGeometry(0.3 - i * 0.045, 0.345 - i * 0.045, 0.42, 12, 1, false), { at: [0, 0, -0.3 - i * 0.42], rot: [-PI / 2, 0, 0], color: i % 2 ? 0xfff6e4 : 0xff7f5a, line: i === 0 }); }), sockAt = [G.x + 2.9 * Math.cos(G.dir) - 1.7 * Math.sin(G.dir), G.z - 2.9 * Math.sin(G.dir) - 1.7 * Math.cos(G.dir)]; sock.rotation.order = 'YXZ'; sock.position.set(sockAt[0], G.y + 3.6, sockAt[1]); scene.add(sock); still.push({ m: sock, x: G.x, z: G.z });
  const boards = [], board = (a, b2, x, z, yaw) => { const y = g.heightAt(x, z), m = place((b) => { b.log(0, [0, -0.4, 0], [0, 1.7, 0], 0.075, { n: 7, color: 0x8b5b40 }); b.box(0, 'plank', [2.1, 0.86, 0.09], { at: [0, 1.45, 0.08], color: 0xd9a876 }); }, x, y, z, yaw), t = g.makeTexture(420, 172, (c) => { c.fillStyle = '#6b4a4a'; c.beginPath(); c.roundRect(6, 6, 408, 160, 28); c.fill(); c.lineWidth = 7; c.strokeStyle = '#ffe6c4'; c.stroke(); c.fillStyle = '#fffaf0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText(a, 210, 62); c.font = '400 28px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillStyle = '#ffe6c4'; c.fillText(b2, 210, 118); }), f = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.8), new THREE.MeshBasicMaterial({ map: t, transparent: true })); f.position.set(0, 1.45, 0.135); m.add(f); boards.push(f.material); };
  { const s = -3.1, u = -0.6; board('🪂 활공장', '분화구 위는 따뜻한 바람', G.x + s * Math.cos(G.dir) - u * FX, G.z - s * Math.sin(G.dir) - u * FZ, G.dir); }
  // 착지 과녁
  place((b) => { for (const [r, c, y] of [[7, 0xfff6e4, 0], [5.2, 0xff9a7a, 0.03], [3.4, 0xfff6e4, 0.06], [1.6, 0xffd36e, 0.09]]) b.put(0, 'plain', new THREE.CylinderGeometry(r, r, 0.3, 48), { at: [0, y - 0.05, 0], color: c, line: false }); for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU + 0.3, x = Math.cos(a) * 7.5, z = Math.sin(a) * 7.5; b.log(0, [x, -0.2, z], [x, 1.15, z], 0.04, { n: 6, color: 0xfff4e2 }); b.put(0, 'plain', new THREE.ConeGeometry(0.2, 0.46, 3), { at: [x + 0.22, 0.98, z], rot: [0, 0, -PI / 2], scale: [1, 1, 0.12], color: i % 2 ? 0xff8f6b : 0x6fb7d8 }); } }, L.x, L.y, L.z);
  // 하늘 고리와 따뜻한 바람: 나는 동안에만 보인다
  const hoops = G.hoops.map(([x, y, z], i) => { const a = i ? G.hoops[i - 1] : [G.x, 0, G.z], b = G.hoops[i + 1] || [L.x, 0, L.z], m = new THREE.Mesh(new THREE.TorusGeometry(RING, 0.2, 10, 48), new THREE.MeshBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.9 })); m.position.set(x, y, z); m.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); m.visible = false; scene.add(m); return m; });
  const N = 150, wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: N * 3 }, (_, i) => (i % 3 ? 0 : i / 3))), 3)); const V3 = (o) => new THREE.Vector4(o.x, o.y, o.z, o.r);
  const warm = new THREE.Points(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: g.shared.uTime, uPx: { value: 1 }, uTint: g.shared.uTint, uA: { value: V3(WARM[0]) }, uB: { value: V3(WARM[1]) }, uSlow: { value: calm ? 0.35 : 1 } }, vertexShader: `uniform float uTime, uPx, uSlow; uniform vec4 uA, uB; varying float vA; float h(float n){ return fract(sin(n * 91.7 + 3.1) * 43758.5); }
    void main(){ float i = position.x; bool sp = i > ${(N * 0.76).toFixed(1)}; vec4 q = sp ? uB : uA; float k = fract(uTime * uSlow * (0.05 + 0.03 * h(i)) + h(i + 7.0)), a = h(i * 3.0) * 6.283 + k * (sp ? 5.0 : 4.0), r = q.w * (0.25 + 0.6 * h(i * 5.0)) * (0.75 + 0.35 * k); vec3 p = vec3(q.x + cos(a) * r, q.y + 6.0 + k * (sp ? 38.0 : 58.0), q.z + sin(a) * r); vA = sin(k * 3.1416); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * 0.5 / -mv.z, 2.0, 26.0); vA *= smoothstep(3.0, 9.0, -mv.z); }`,
    fragmentShader: 'uniform vec3 uTint; varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float w = 0.10 + 0.05 * sin(p.y * 9.0), a = (1.0 - smoothstep(w * 0.4, w, abs(p.x + 0.12 * sin(p.y * 5.0)))) * (1.0 - smoothstep(0.3, 0.5, abs(p.y))) * vA * 0.75; if (a < 0.01) discard; gl_FragColor = vec4(vec3(1.0, 0.93, 0.76) * mix(vec3(1.0), uTint, 0.6), a);\n#include <colorspace_fragment>\n}' })); warm.frustumCulled = false; warm.visible = false; warm.renderOrder = 5; scene.add(warm);

  // ───────── 구조대의 모습(나와 남이 함께 쓴다) ─────────
  let guardTex = null; const guard = () => (guardTex ||= { sit: g.playerTex('sit', '#ff7f3f'), front: g.playerTex('front', '#ff7f3f') });
  function person() { const mat = g.billboardMaterial(guard().sit, { sway: 0 }), m = new THREE.InstancedMesh(g.quad, mat, 1); m.frustumCulled = false; scene.add(m); return m; }
  const D = new THREE.Object3D(), stand = (m, x, y, z) => { D.position.set(x, y, z); D.scale.set(1.4, 2.1, 2.1); D.updateMatrix(); m.setMatrixAt(0, D.matrix); m.instanceMatrix.needsUpdate = true; };
  function party(p, k) {
    const root = new THREE.Group(), hull = k < 0 ? null : kit.piece(boat), tube = tubeOf(), who = person(), foam = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })), line = k < 0 ? new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xf3e2c0 })) : null;
    if (hull) { hull.rotation.order = 'YXZ'; root.add(hull); } root.add(tube, foam); if (line) { line.frustumCulled = false; root.add(line); } scene.add(root); let roll = 0, dir = null, last = '';
    return {
      /** 그 순간의 그림. 빠진 사람이 앉을 자리 [x, y, z]를 돌려준다 */
      draw(t, dt, clockT) {
        const r = rescueAt(p, k, t), w = waterY, wave = (a) => (calm ? 0.02 : 0.06) * Math.sin(clockT * 1.9 + a), see = camFar(p[0][0], p[0][1]) < g.far() + 40 || (r.b && camFar(r.b[0], r.b[1]) < g.far() + 40); root.visible = who.visible = see; let seat;
        if (r.b) { const [x, z, d] = r.b, s = Math.sin(d), c = Math.cos(d); if (dir === null) dir = d; roll += (cl(-turnTo(dir, d) / Math.max(dt, 1e-3) * r.v * 0.012, -0.3, 0.3) - roll) * (1 - Math.exp(-dt * 5)); dir = d; hull.position.set(x, w + wave(0), z); hull.rotation.set(cl(r.v * 0.008, 0, 0.13), d, calm ? 0 : roll); stand(who, x - s * 0.1, w + 0.12 + wave(0), z - c * 0.1); seat = [x + s * 0.75, w + 0.28 + wave(0), z + c * 0.75]; if (!r.on) { const h = r.step === 'board' ? ss(0, 0.35, r.u) : 0; seat = [p[0][0] + (seat[0] - p[0][0]) * h, w - 0.62 + wave(1) + h * 0.9, p[0][1] + (seat[2] - p[0][1]) * h]; } tube.visible = !r.on && (r.step !== 'come' || (1 - r.u) * rescueTime(p, k).a < SOON); foam.visible = r.v > 2; foam.position.set(x + s * 2.3, w + 0.05, z + c * 2.3); foam.scale.setScalar(0.7 + r.v * 0.07 + (calm ? 0 : 0.15 * Math.sin(clockT * 11))); foam.material.opacity = cl(r.v * 0.035, 0, 0.45); }
        else { const [ex, ez] = p.at(-1), dx = ex - p[0][0], dz = ez - p[0][1], n = Math.hypot(dx, dz) || 1, run = r.step === 'come' ? (1 - ss(0, 0.6, r.u)) * 8 : 0, gx = ex + dx / n * (1.3 + run), gz = ez + dz / n * (1.3 + run), gy = Math.max(w, g.heightAt(gx, gz)); stand(who, gx, gy + (run > 0.1 && !calm ? Math.abs(Math.sin(clockT * 9)) * 0.08 : 0), gz); seat = [r.me[0], Math.max(w - 0.62 + wave(1), g.heightAt(r.me[0], r.me[1]) - 0.1), r.me[1]]; const f = r.step === 'come' ? cl((r.u - 0.62) / 0.38) : 1, tx = gx + (seat[0] - gx) * f, tz = gz + (seat[2] - gz) * f, ty = f < 1 ? gy + 1.2 + Math.sin(f * PI) * 2.2 - f * 1.2 : seat[1] + 0.62; tube.visible = line.visible = r.u > 0.62 || r.step !== 'come'; tube.position.set(tx, ty, tz); const a = line.geometry.attributes.position; a.setXYZ(0, gx, gy + 1.1, gz); a.setXYZ(1, tx, ty, tz); a.needsUpdate = true; foam.visible = false; }
        if (r.b) tube.position.set(p[0][0], w - 0.02 + wave(1), p[0][1]); who.material.uniforms.uMap.value = r.b ? guard().sit : guard().front; if (last !== r.step) { const from = last; last = r.step; hear(p[0][0], p[0][1], () => { if (r.step === 'come') sound.glide('horn'); else if (r.step === 'board' && from) sound.fish('plop'); }, 90); } if (r.b) { const e = Math.hypot(player.x - r.b[0], player.z - r.b[1]); if (e < 80 && !g.inside()) sound.rescueRoll(r.v, (1 - e / 80) ** 1.3); } return { r, seat };
      },
      free() { scene.remove(root, who); if (hull) hull.traverse((o) => o.geometry?.dispose()); tube.traverse((o) => o.geometry?.dispose()); foam.geometry.dispose(); foam.material.dispose(); line?.geometry.dispose(); line?.material.dispose(); who.dispose(); who.material.dispose(); },
    };
  }

  // ───────── 뜨고 내리기 ─────────
  const near = () => !step && Math.hypot(player.x - G.x, player.z - G.z) < 4.2 && Math.abs(player.y - G.y) < 1.6;
  function take() { if (!near() || g.tied() || !g.may('boat')) return false; q = wing({ x: player.x, z: player.z, y: g.floor(player.x, player.z), dir: G.dir, v: 0 }); step = 'run'; since = air = 0; hoop = got = 0; warmed = false; player.yaw = G.dir; me ||= canopy(HUES[(bus.id ?? 0) % HUES.length] || HUES[0]); me.open = 0; g.boarded(true); post({ a: 'on' }); loose = null; sound.glide('open'); const m = g.pal(); if (m) { m.act('happy', 1.4); m.emote('heart'); } toast(m ? `🪂 ${m.name}도 앞에 매달렸어요! W로 달려서 뛰어내려요` : '🪂 W로 달려서 뛰어내려요 · A·D로 방향', 4600); return true; }
  function finish() { step = ''; q.v = 0; sound.glideRoll(0); g.boarded(false); }
  function landAt(x, z, quiet) { player.x = x; player.z = z; player.y = g.floor(x, z); player.vy = 0; player.onGround = true; const m = g.pal(); if (m) m.move(player); if (!quiet) lastBump(); }
  // ───────── 바다에서 구조대 부르기: 부르고 기다리는 동안에도 헤엄친다 ─────────
  let calling = false, calledAt = -99; const SOON = 3, FAR = 8;
  function call() {
    if (step || calling) return false; if (clock - calledAt < 20) { toast('구조대에 조금 뒤에 다시 연락해 주세요'); return false; } if (g.inSea() && !g.wet(player.x, player.z)) { toast('물가가 바로 앞이에요. 조금만 헤엄쳐요'); return false; } if (!g.inSea()) { toast('구조대는 바다에서만 부를 수 있어요. 가까운 물가로 헤엄쳐요'); return false; }
    calling = true; calledAt = clock; sos = null; plan = seaRoute(player.x, player.z, { moors: MOORS, wet: g.wet, shore: g.shore }); toast('🛟 구조대를 불렀어요. 떠서 기다리면 금방 와요', 4200); return true;
  }
  function hangUp(text) { if (!calling) return; if (sos) { sos.view.free(); post({ a: 'off' }); } sos = plan = null; calling = false; if (text) toast(text, 3800); }
  /** 튜브 줄이 당겨 주는 빠르기: 보트가 닿기 직전 몇 초 */
  function tow(x, z) { if (!calling || !sos) return null; const left = sos.ride - 1 - (clock - sos.at); if (left > SOON) return null; const dx = sos.p[0][0] - x, dz = sos.p[0][1] - z, d = Math.hypot(dx, dz); if (d < 0.05) return [0, 0]; const v = Math.min(5, d / Math.max(0.35, left - 0.4)); return [dx / d * v, dz / d * v]; }
  function waiting() {
    if (!g.swimming()) { hangUp(step ? '' : '🛟 물에서 나와서 구조대를 돌려보냈어요'); return; }
    if (!sos) { const t0 = performance.now(); let r = { done: false }; while (!r.done && performance.now() - t0 < 3) r = plan.next(); if (!r.done) return; plan = null; if (!r.value) { hangUp('여기까지는 구조 보트가 올 수 없어요. 가까운 물가로 헤엄쳐요'); return; } start(r.value); return; }
    if (Math.hypot(player.x - sos.p[0][0], player.z - sos.p[0][1]) > FAR) { hangUp('🛟 부른 자리에서 멀어져서 구조대를 돌려보냈어요'); return; }
    if (clock - sos.at >= sos.ride - 1) { calling = false; since = 0; q.v = q.vy = q.w = 0; step = 'sos'; g.boarded(true); }
  }
  const lastBump = () => sound.jump('down', 0.7);
  // ───────── 잎사귀 우산: 높은 데서 떨어지면 저절로 펴진다. 어디서 뛰어내렸는지는 묻지 않는다 ─────────
  let taught = false, shutAt = false, flutter = 0, whoosh = false; const leaf = () => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(g.leaf(), { sway: 0 }), 1); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m); return m; };
  let mine = null; const hold = (m, x, y, z, open, t) => { m.visible = open > 0.03 && camFar(x, z) < g.far() + 20; if (!m.visible) return; const k = open * (2 - open), w = 2.15 * (0.12 + 0.88 * k) * (1 + (calm ? 0 : Math.sin(t * 7.3 + x) * 0.02)), h = 1.9 * (0.75 + 0.25 * k); const w0 = 0.27 + (calm ? 0 : Math.sin(t * 1.7 + z * 0.1) * 0.05), cy = g.camYaw(); /* 손에 쥔 자리: 늘 화면의 오른쪽 */ D.position.set(x + Math.cos(cy) * w0, y + 0.98, z - Math.sin(cy) * w0); D.scale.set(w, h, 1); D.updateMatrix(); m.setMatrixAt(0, D.matrix); m.instanceMatrix.needsUpdate = true; };
  /** 떨어지기 시작한다. x·y·z·vx·vy·vz: 지금 자리와 빠르기 */
  function leap(o) { if (step) return false; { const n = Math.hypot(o.vx || 0, o.vz || 0); const top = o.late ? 15 : 8; if (n > top) { o.vx *= top / n; o.vz *= top / n; } } q = Object.assign(wing({ dir: player.yaw, v: 0 }), dropping({ x: player.x, y: player.y, z: player.z, vy: player.vy, ...o })); step = 'fall'; since = air = 0; warmed = false; whoosh = false; shutAt = false; g.falling(true, q); player.x = q.x; player.z = q.z; player.y = q.y; post({ a: 'jump', y: Math.round(q.y * 10) / 10, ...(o.late && !o.soft ? { k: 1 } : {}) }); return true; }
  const landed = () => { post({ a: 'off' }); step = ''; q.open = 0; sound.glideRoll(0); if (mine) mine.visible = false; };
  function tumble(dt, o) {
    const n = o.len || 1, ix = o.mx / n, iz = o.mz / n, B = g.below(q.x, q.z, q.y, q.lone), deep = B.deep, h = q.y - B.y, e = B.e || 0; air += dt;
    //  펴지는 조건은 하나다: 이대로 닿으면 너무 빠르고, 발밑이 튕겨 주지 않을 때. Space를 누르고 있으면 접는다
    if (!o.space) q.freed = true; const sp = o.space && q.freed; let up = q.want; if (!up && opens(q.vy, h, e) && air > (q.late || 0)) up = true; if (up && sp && (deep || e >= SOFT || h > NEAR)) { up = false; q.shut = true; } else if (q.shut && !sp) { q.shut = false; up = opens(q.vy, h, e) || h > 1; } else if (q.shut && !deep && e < SOFT && h <= NEAR && opens(-9, 0.1)) { q.shut = false; up = true; }
    if (up !== q.want) { q.want = up; sound.parasol(up ? 'open' : 'fold'); if (up && !taught) { taught = true; toast('☂️ 잎사귀 우산이 펴졌어요 · 방향키로 움직이고, Space를 누르고 있으면 접혀요', 5200); } }
    const [x0, z0] = [q.x, q.z]; fall(q, o.len ? ix : 0, o.len ? iz : 0, up, deep, breeze(g.time(), g.hill(q.x, q.z)), dt); q.x = seaClamp(q.x, 2); q.z = seaClamp(q.z, 2);
    const fast = Math.hypot(q.vx, q.vy, q.vz), n2 = Math.max(1, Math.ceil(Math.hypot(q.x - x0, q.z - z0) / 0.3)), tx = q.x - x0, tz = q.z - z0; player.y = q.y; let px = x0, pz = z0; for (let i = 1; i <= n2; i += 1) { player.x = px; player.z = pz; const c = g.step(px + tx / n2, pz + tz / n2, dt / n2); px = c.x; pz = c.z; } if (Math.hypot(px - q.x, pz - q.z) > 1e-3) { const k = dt > 0 ? Math.min(1, 12 * dt) : 0; q.vx += ((px - x0) / Math.max(dt, 1e-3) - q.vx) * k; q.vz += ((pz - z0) / Math.max(dt, 1e-3) - q.vz) * k; } q.x = px; q.z = pz;
    if (Math.hypot(q.vx, q.vz) > 0.4) q.dir = Math.atan2(-q.vx, -q.vz); sound.glideRoll(q.open > 0.5 ? 2.2 + fast * 0.6 : Math.max(0, fast - 2) * 1.05); flutter -= dt; if (q.open > 0.8 && flutter < 0) { flutter = 0.9 + Math.random() * 1.1; sound.parasol('flap'); }
    if (q.hold > 0) { q.hold -= dt; q.vx = q.vy = q.vz = 0; q.y = Math.max(q.y, g.deckAt(q.x, q.z, q.y)); player.x = q.x; player.z = q.z; player.y = q.y; if (g.shipOn()) { step = ''; q.open = 0; if (mine) mine.visible = false; } else if (q.hold <= 0) { q.lone = true; post({ a: 'jump', y: Math.round(q.y * 10) / 10 }); } return; } // 유람선에 내려앉아 자리를 받는 동안
    const lift = q.open > 0.5 ? warmAt(q.x, q.z, q.y) : 0; if (lift > 1.9 && !warmed) { warmed = true; sound.glide('warm'); toast('♨️ 따뜻한 바람이 우산을 밀어 올려요!', 3800); } if (q.y < VOLC.lavaY + 4 && Math.hypot(q.x - VOLC.x, q.z - VOLC.z) < VOLC.lava + 1.5) { q.y = VOLC.lavaY + 4; q.vy = Math.max(q.vy, 3); q.want = true; }
    const F = g.below(q.x, q.z, Math.max(q.y, q.y - q.vy * dt), q.lone); player.x = q.x; player.z = q.z; player.y = q.y;
    if (q.lone === 'off' && !g.overDeck(q.x, q.z)) q.lone = false; if (F.ship && !q.lone && q.y <= F.y + 0.02 && q.vy <= 0) { sound.glideRoll(0); if (q.open > 0.5) sound.parasol('land'); else sound.jump('down', 1); if (mine) mine.visible = false; post({ a: 'off' }); q.y = F.y; q.hold = 1.6; g.onShip(); if (g.shipOn()) { step = ''; q.open = 0; } return; }
    if (F.deep) { if (q.y <= waterY - 0.05) { const v = -q.vy; sound.glideRoll(0); g.splash(q.x, q.z, { v, vx: q.vx, vz: q.vz, mine: true }); if (mine) mine.visible = false; landed(); player.y = waterY - 0.3; g.toSwim(v, q.vx * 0.5, q.vz * 0.5); toast(v > 8 ? '💦 풍덩! 시원하게 뛰어들었어요' : '💦 첨벙! 헤엄쳐 볼까요', 3200); } return; }
    if (q.y <= F.y + 0.01 && q.vy <= 0) { q.y = F.y; player.y = F.y + 0.004; player.vy = q.vy; player.onGround = false; const soft = q.open > 0.6; landed(); if (soft) sound.parasol('land'); if (g.puddle(q.x, q.z)) g.splash(q.x, q.z, { v: -q.vy, vx: q.vx, vz: q.vz, shallow: true, mine: true }); const m = g.pal(); if (m) m.move(player); g.falling(false, q); }
  }
  /** 날다가 날개를 놓고 뛰어내린다. 가던 빠르기 그대로 떨어지고, 날개는 혼자 미끄러져 사라진다 */
  let loose = null; function bail() {
    if (step !== 'fly' || air < 0.8) return false; const v = q.v, vx = -Math.sin(q.dir) * v, vz = -Math.cos(q.dir) * v, vy = q.vy, hue = me; if (hue) loose = { x: q.x, y: q.y, z: q.z, dir: q.dir, v, w: 0.5, t: 0 };
    step = ''; sound.glideRoll(0); g.boarded(false); leap({ x: player.x, y: q.y, z: player.z, vx, vz, vy: Math.max(vy, 0) + 3.2, late: 0.35, soft: true }); sound.glide('release'); toast('🪂 날개를 놓고 뛰어내렸어요! 우산은 저절로 펴져요 · Space를 누르고 있으면 접혀요', 4600); return true;
  }
  /** 떨어지다가 다른 것(자전거)으로 바꿔 탄다. 떨어지던 빠르기를 돌려준다 */
  function swap() { if (step !== 'fall' || q.hold > 0) return null; const v = { vx: q.vx, vy: q.vy, vz: q.vz }; landed(); g.falling(false, q); return v; }
  /** 땅에서 날개를 접는다 */
  function fold() { if (step === 'fly') { bail(); return true; } if (step !== 'run') return false; post({ a: 'off' }); finish(); landAt(q.x, q.z, true); sound.glide('flap'); return true; }
  function touch() {
    const d = Math.hypot(q.x - G.x, q.z - G.z), off = Math.hypot(q.x - L.x, q.z - L.z), flew = air > 2.5; post({ a: 'off' }); finish(); landAt(q.x, q.z); sound.glide('flap'); if (!flew) { toast('🪂 다시 활공장에서 힘껏 달려 봐요'); return; }
    if (d > S.far + 1) { S.far = d; save(); }
    if (off < 7.2) { const soft = Math.round(100 - Math.max(0, off - 0.8) * 13), sum = Math.max(10, soft) + got * 40, best = sum > S.best, first = !S.best; if (best) { S.best = sum; save(); } sound.chime(best); g.cheer(); toast(`🎯 사뿐! 착지 ${Math.max(10, soft)}점${got ? ` · 고리 ${got}개` : ''} · 모두 ${sum}점${best && !first ? ' · 내 최고 기록!' : first ? '' : ` · 내 최고 ${S.best}점`}`, 5600); } else toast(`🪂 ${Math.round(air)}초 동안 날아 ${Math.round(d)}m 떨어진 곳에 내렸어요${S.far > d + 5 ? ` · 가장 멀리 ${Math.round(S.far)}m` : ''}`, 4600);
  }
  function splash() {
    g.splash(q.x, q.z, { v: 3 + q.v * 0.35, vx: -Math.sin(q.dir) * q.v, vz: -Math.cos(q.dir) * q.v, mine: true }); if (air > 2.5) { const d = Math.hypot(q.x - G.x, q.z - G.z); if (d > S.far + 1) { S.far = d; save(); } } const v = 3 + q.v * 0.35, fx = -Math.sin(q.dir) * q.v * 0.3, fz = -Math.cos(q.dir) * q.v * 0.3; post({ a: 'off' }); finish(); player.x = q.x; player.z = q.z; player.y = waterY - 0.3; g.toSwim(v, fx, fz); const m = g.pal(); if (m) m.emote('note'); toast('💦 풍덩! 헤엄치다가 E로 구조대를 부를 수 있어요', 4800);
  }
  function start(route) { sos = { ...route, at: clock, len: rescueLen(route.p, route.k), ride: rescueTime(route.p, route.k).a + 1, view: party(route.p, route.k) }; post({ a: 'sos', p: route.p, k: route.k }); if (route.k < 0) toast('🛟 구조대원이 물가에서 튜브를 던져 줄 거예요', 3800); }
  function safe() { const [x, z] = sos ? dropAt(sos.p, sos.k) : 'open' in q ? g.last() : [G.x, G.z], k = sos?.k ?? -1; if (sos) post({ a: 'done' }); else if ('open' in q) post({ a: 'off' }); sos?.view.free(); sos = plan = null; finish(); landAt(x, z); player.yaw = k >= 0 ? Math.atan2(DOCKS[k].dx, DOCKS[k].dz) : player.yaw; sound.chime(false); toast(k >= 0 ? `🛟 구조대가 ${DOCKS[k].name}에 데려다줬어요. 고마워요!` : '🛟 물가로 나왔어요. 구조대원에게 고마워요!', 4600); }
  function quit() { hangUp(''); if (!step) return; sos?.view.free(); sos = plan = null; if (mine) mine.visible = false; finish(); }

  // ───────── 매 장면 ─────────
  function move(dt, turn, pace, o) {
    if (!step || dt <= 0) return; since += dt; if (step === 'fall') { tumble(dt, o); return; }
    if (step === 'sos') { if (!sos && plan) { const t0 = performance.now(); let r = { done: false }; while (!r.done && performance.now() - t0 < 3) r = plan.next(); if (r.done) { plan = null; if (r.value) start(r.value); else safe(); } } if (sos) { const t = clock - sos.at + dt; if (t >= sos.len) safe(); } return; }
    if (step === 'run') {
      const want = pace > 0 ? 7 : 0; q.v += (want - q.v) * (1 - Math.exp(-dt * (want ? 1.9 : 5))); if (pace < 0) q.v = 0; const w = turn * 1.7; q.dir += w * dt; player.yaw += w * dt; q.w = w * 0.4; const n = Math.max(1, Math.ceil(q.v * dt / 0.3)); for (let i = 0; i < n; i += 1) { const c = g.collide(q.x - Math.sin(q.dir) * q.v * dt / n, q.z - Math.cos(q.dir) * q.v * dt / n, 0.4); q.x = c.x; q.z = c.z; }
      const f = g.floor(q.x, q.z); if (q.v > 2.5) sound.glideStep(q.v * dt); if ((q.v > 3 && q.y - f > 0.12 + q.v * dt * 0.3) || (q.v > 5.9 && Math.hypot(q.x - G.x, q.z - G.z) > 3.4)) { step = 'fly'; air = 0; q.y = Math.max(q.y, f) + 0.15; q.vy = 1.2; q.v = Math.max(q.v, 5); q.rest = 0; sound.glide('flap'); toast('🪂 떴어요! A·D로 돌아요. W·S를 놓으면 가장 멀리 날아요', 5200); } else q.y = f; player.x = q.x; player.z = q.z; return;
    }
    const was = [q.x, q.y, q.z], d0 = q.dir; fly(q, turn, pace, dt); air += dt; player.yaw += q.dir - d0;
    const cx = seaClamp(q.x, 5), cz = seaClamp(q.z, 5); if (cx !== q.x || cz !== q.z) { q.x = cx; q.z = cz; if (clock - flapAt > 6) { flapAt = clock; toast('바다 끝이에요. 돌아서 날아요'); } }
    const f = g.floor(q.x, q.z), lava = Math.hypot(q.x - VOLC.x, q.z - VOLC.z); if (lava < VOLC.lava + 1.5 && q.y < VOLC.lavaY + 4) { q.y = VOLC.lavaY + 4; q.vy = Math.max(q.vy, 3); } // 용암의 뜨거운 바람이 밀어 올린다
    if (air < 1.6 && q.y < f + 0.3) { q.y = f + 0.3; q.vy = Math.max(q.vy, 0.4); } // 막 뛰어내릴 때 활공장 끝에 걸리지 않게
    if (q.y - f < 24 && q.y < g.tall(q.x, q.z) - 1.5) { const c = g.collide(q.x, q.z, 0.6), dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz); if (d > 1e-4) { const k = Math.min(1, 14 * dt / d); q.x += dx * k; q.z += dz * k; q.v *= Math.exp(-dt * 3); } }
    const up = warmAt(q.x, q.z, q.y); if (up > 1.6 && !warmed) { warmed = true; sound.glide('warm'); toast('♨️ 따뜻한 바람이에요. 이 위에서 빙글빙글 돌면 높이 올라가요', 4600); }
    for (let i = hoop; i < hoops.length; i += 1) { const { x, y, z } = hoops[i].position, sx = q.x - was[0], sy = q.y - was[1], sz = q.z - was[2], l = sx * sx + sy * sy + sz * sz, k = l ? cl(((x - was[0]) * sx + (y - was[1] - EYE) * sy + (z - was[2]) * sz) / l) : 0; if (Math.hypot(was[0] + sx * k - x, was[1] + sy * k + EYE - y, was[2] + sz * k - z) < RING + 0.3) { got += 1; hoop = i + 1; sound.glide('ring', got); toast(`✨ 바람 고리 ${got}/${hoops.length}`, 1600); break; } }
    player.x = q.x; player.z = q.z; const g2 = g.floor(q.x, q.z), sea = g2 < waterY - 0.55, base = sea ? waterY - 0.3 : g2; if (q.y <= base + 0.03) { q.y = base; if (sea) splash(); else touch(); } else sound.glideRoll(q.v);
  }
  const wingAt = (M, x, y, z, dir, w, open, dt, t) => { M.m.visible = camFar(x, z) < g.far() + 20; if (!M.m.visible) return; M.bank += (w * (calm ? 0.25 : 0.5) - M.bank) * (1 - Math.exp(-dt * 4)); M.m.position.set(x, y + 0.1, z); M.m.rotation.set(calm ? 0 : Math.sin(t * 1.3 + x * 0.1) * 0.025 + (1 - open) * 0.9, dir, M.bank); const k = 0.25 + 0.75 * open; M.m.scale.set(k, 0.55 + 0.45 * open, k); };
  const crew = {
    host() { hangUp(''); if (step === 'run' || step === 'fly' || step === 'fall') post({ a: 'back' }); },
    got(m, id) {
      if (m.id === id) { if (m.no) { if (calling) { hangUp('구조대에 연락이 닿지 않았어요. 조금 뒤에 다시 불러 주세요'); return; } if (step === 'fall') return; if (step && step !== 'sos') { const far = Math.hypot(q.x - G.x, q.z - G.z) > 6 || step === 'fly'; quit(); if (far) landAt(G.x, G.z, true); toast(m.no === 'role' ? '지금은 패러글라이딩을 탈 권한이 없어요' : m.no === 'gone' ? '연결이 끊겨서 활공장으로 돌아왔어요' : '잠시 뒤에 다시 해 주세요', 3600); } } return; }
      let c = crewOf.get(m.id); if (m.gone) { if (c) { c.end = performance.now() + 300; c.on = false; } return; } if (!c) { c = { id: m.id, M: null, dir: G.dir, w: 0 }; crewOf.set(m.id, c); } c.end = 0; c.on = !m.sos; c.par = !!m.p; if (m.sos && !m.ago && c.leaf) { const f = g.folk(m.id); if (f?.x !== undefined) g.splash(f.x, f.z, { v: Math.max(2, c.vy || 5) }); } c.view?.free(); c.view = null; if (m.sos) { c.at = performance.now() - (m.ago || 0) * 1000; c.view = party(m.sos, m.k); c.seat = null; }
    },
    clear() { for (const c of crewOf.values()) { c.view?.free(); if (c.M) { scene.remove(c.M.m); c.M.m.traverse((o) => o.geometry?.dispose()); } } crewOf.clear(); },
    flying: (id) => { const c = crewOf.get(id); return c?.on ? (c.par ? 2 : 1) : 0; }, seatOf: (id) => { const c = crewOf.get(id); return c?.view && c.seat ? c.seat : null; },
    palOf(id) { const c = crewOf.get(id), f = c?.on && g.folk(id); if (c?.view && c.seat) return [c.seat[0] + 0.5, c.seat[1] + 0.25, c.seat[2]]; return f ? c.par ? [f.x + 0.75, f.y + 0.2, f.z + 0.2] : [f.x - Math.sin(c.dir) * 0.6, f.y + 0.05, f.z - Math.cos(c.dir) * 0.6] : null; },
  };
  const drop = (c) => { c.view?.free(); if (c.leaf) { scene.remove(c.leaf); c.leaf.material.dispose(); c.leaf.dispose(); } if (c.M) { scene.remove(c.M.m); c.M.m.traverse((o) => o.geometry?.dispose()); } crewOf.delete(c.id); };
  return {
    bail, swap, call, hangUp: () => hangUp('🛟 구조대를 돌려보냈어요'), tow, get calling() { return calling; }, S, crew, take, fold, quit, move, leap, close: near, get falling() { return step === 'fall'; }, get open() { return step === 'fall' ? q.open : 0; }, get on() { return !!step; }, get step() { return step; }, get sos() { return step === 'sos'; }, get dir() { return q.dir; }, get q() { return q; }, get route() { return sos; }, get aboard() { return !!sos && clock - sos.at > sos.ride; }, get deck() { return q.y; }, get under() { return step === 'sos' ? -99 : step === 'fall' ? g.below(q.x, q.z, q.y).y : g.floor(q.x, q.z); }, get speed() { return q.v; }, rings: { get next() { return hoop; }, at: (i) => hoops[i]?.position.toArray() },
    get dry() { const [x, z] = step === 'sos' && sos ? dropAt(sos.p, sos.k) : 'open' in q ? g.last() : [G.x - FX * 1.5, G.z - FZ * 1.5]; return { x, z }; },
    basket: () => (step === 'fall' ? { x: player.x + Math.cos(player.yaw) * 0.75, y: q.y + 0.25, z: player.z - Math.sin(player.yaw) * 0.75 } : step === 'sos' ? { x: player.x + 0.5, y: q.y + 0.25, z: player.z } : { x: player.x - Math.sin(q.dir) * 0.6, y: q.y + 0.05, z: player.z - Math.cos(q.dir) * 0.6 }),
    note: () => (S.best || S.far ? `${S.best ? `최고 점수 ${S.best}점` : ''}${S.best && S.far ? ' · ' : ''}${S.far ? `가장 멀리 ${Math.round(S.far)}m` : ''}` : ''),
    update(t, dt) {
      clock = t; const tint = g.tint(), R = g.far() + 30; for (const o of still) o.m.visible = camFar(o.x, o.z) < R; for (const m of boards) m.color.copy(tint); if (sock.visible) { sock.rotation.set(-0.12 + (calm ? 0 : Math.sin(t * 1.7) * 0.07), -0.9 + (calm ? 0 : Math.sin(t * 0.37) * 0.35), 0); }
      if (calling) { waiting(); if (calling && sos) sos.view.draw(clock - sos.at, dt, t); }
      if (step === 'sos') { const u = clock - (sos?.at ?? clock); if (sos) { const o = sos.view.draw(u, dt, t); q.x = o.seat[0]; q.y = o.seat[1]; q.z = o.seat[2]; if (o.r.b) q.dir = o.r.b[2]; player.x = q.x; player.z = q.z; player.y = q.y; } else q.y = waterY - 0.62 + (calm ? 0 : Math.sin(t * 1.9 + 1) * 0.06); }
      if (step === 'fall') { mine ||= leaf(); hold(mine, q.x, q.y, q.z, g.camDist() > 1.4 ? q.open : 0, t); }
      if (me) { const on = step === 'run' || step === 'fly'; if (on) { me.open = Math.min(1, me.open + dt / 1.1); wingAt(me, q.x, q.y, q.z, q.dir, q.w, ss(0, 1, me.open), dt, t); } else if (loose && loose.t < 2.2) { const o = loose; o.t += dt; o.x -= Math.sin(o.dir) * o.v * dt; o.z -= Math.cos(o.dir) * o.v * dt; o.y += (0.8 - o.t * 1.1) * dt; o.dir += o.w * dt; o.v *= Math.exp(-dt * 0.5); wingAt(me, o.x, o.y, o.z, o.dir, 0.8, ss(0, 1, 1 - o.t / 2.2), dt, t); } else { loose = null; me.m.visible = false; } }
      const show = step === 'run' || step === 'fly'; for (let i = 0; i < hoops.length; i += 1) { const m = hoops[i]; m.visible = show && i >= hoop && camFar(m.position.x, m.position.z) < R; if (m.visible) { const next = i === hoop; m.material.color.set(next ? 0xffd36e : 0xfff3d8); m.material.opacity = next ? 0.95 : 0.5; m.scale.setScalar(next && !calm ? 1 + Math.sin(t * 3) * 0.035 : 1); } }
      warm.visible = show && camFar(VOLC.x, VOLC.z) < R + 40; if (warm.visible) warm.material.uniforms.uPx.value = g.pixels();
      for (const c of [...crewOf.values()]) { const f = g.folk(c.id); if (!f || (c.end && performance.now() > c.end)) { drop(c); continue; } if (c.view) { const o = c.view.draw((performance.now() - c.at) / 1000, dt, t); c.seat = o.r.step === 'come' ? null : o.seat; /* 기다리는 동안에는 헤엄치는 자리 그대로 */ } if (f.far) { if (c.M) c.M.m.visible = false; if (c.leaf) c.leaf.visible = false; continue; } if (c.par) { if (c.on && f.x !== undefined) { c.leaf ||= leaf(); if (dt > 0) { c.vy = (c.vy || 0) + (((c.y ?? f.y) - f.y) / dt - (c.vy || 0)) * (1 - Math.exp(-dt * 7)); c.y = f.y; } const h = f.y - g.below(f.x, f.z, f.y).y, was = c.up || 0; c.up = cl(was + (c.vy < 4.6 && h > 0.3 ? dt : -dt) * 4); if (was < 0.5 && c.up >= 0.5) hear(f.x, f.z, () => sound.parasol('open'), 30); hold(c.leaf, f.x, f.y, f.z, c.up, t); } else if (c.leaf) c.leaf.visible = false; if (c.M) c.M.m.visible = false; continue; } if (c.leaf) c.leaf.visible = false;
        if (c.on && f.x !== undefined) { c.M ||= canopy(HUES[c.id % HUES.length]); const d = turnTo(c.dir, f.h + PI), r = d * (1 - Math.exp(-dt * 8)); c.dir += r; if (dt > 0) c.w += (r / dt - c.w) * (1 - Math.exp(-dt * 5)); c.M.open = Math.min(1, c.M.open + dt); wingAt(c.M, f.x, f.y, f.z, c.dir, cl(c.w, -1, 1), ss(0, 1, c.M.open), dt, t); } else if (c.M) c.M.m.visible = false; }
    },
  };
}
