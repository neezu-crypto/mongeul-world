// 눈 오는 날: 함박눈이 천천히 내려 땅과 나무에 쌓이고, 눈덩이를 직접 굴려 몽실 눈사람을 만들 수 있다. 눈이 녹으면 눈사람도 물이 되어 떠난다.
const cl = (v) => Math.min(1, Math.max(0, v)), R = (a, b) => a + Math.random() * (b - a), MAX = 6, ALL = MAX + 8, ever = (q) => coldAt(q.x, q.z) > 0.5; // 눈섬의 눈사람은 녹지 않고 따로 여덟까지
const BODY = [0.34, 0.72], HEAD = 0.2; // 눈덩이 반지름(m)
const SCARF = [['#e88276', '#f6c0a8'], ['#6fa9c9', '#c3e0ee'], ['#8dbb72', '#dcebb8'], ['#c492c9', '#ecd2ee']];

import { bus } from './bus.js?v=200';
import { SNOW, coldAt } from './shared.js?v=200';
import { season, santa } from './season.js?v=200';
export function createSnow(g, first) {
  const { THREE, scene, player, dummy, calm, toast, sound } = g;
  let amount = 0, cover = first?.cover ? 1 : 0, made = 0, deep = cover > 0.5, chill = 0; const men = [], here = () => Math.max(cover, g.here()), room = (q) => { const L = men.filter((m) => ever(m) === ever(q)); if (L.length >= (ever(q) ? SNOW.MEN : MAX)) men.splice(men.indexOf(L[0]), 1); };
  // ── 눈송이: 비와 같은 방식으로 카메라 둘레를 돈다
  const N = calm ? 300 : 1900, geo = new THREE.InstancedBufferGeometry(), base = new Float32Array(N * 4); for (let i = 0; i < N * 4; i += 1) base[i] = Math.random();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(base, 4)); geo.instanceCount = 0;
  const flakes = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: g.shared.uTime, uShed: g.shared.uShed, uCab: g.shared.uCab, uCabB: g.shared.uCabB, uAmt: { value: 0 }, uDim: { value: 1 } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uAmt; uniform vec4 uShed, uCab; uniform vec3 uCabB; varying vec2 vP; varying float vA; void main(){ vec3 B = vec3(34.0, 16.0, 34.0), c = cameraPosition; vec3 p; float v = 0.7 + seed.w * 0.6, s = 0.035 + 0.05 * seed.w * seed.w; float sw = ${calm ? '0.1' : '0.5'}; p.xz = c.xz + mod(seed.xz * B.xz + uTime * vec2(0.35, 0.12) + sw * vec2(sin(uTime * 0.7 + seed.x * 40.0), cos(uTime * 0.6 + seed.z * 40.0)) - c.xz, B.xz) - B.xz * 0.5; p.y = c.y - 7.0 + mod(seed.y * B.y - uTime * v - c.y, B.y); float d = distance(p, c); vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * s; vP = position.xy; vA = smoothstep(1.0, 3.0, d) * (1.0 - smoothstep(12.0, 17.0, d)) * uAmt; vec2 q = p.xz - uShed.xy, l = vec2(q.x * uShed.w - q.y * uShed.z, q.x * uShed.z + q.y * uShed.w); if (abs(l.x) < 2.1 && l.y > -4.2 && l.y < 3.95 && p.y < 2.6) vA = 0.0; { vec2 r = p.xz - uCab.xz; float e = sin(uCab.w), f = cos(uCab.w); if (abs(r.x * f - r.y * e) < uCabB.x && abs(r.x * e + r.y * f) < uCabB.y && p.y > uCab.y - 1.0 && p.y < uCab.y + uCabB.z) vA = 0.0; } gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform float uDim; varying vec2 vP; varying float vA; void main(){ float r = length(vP); if (r > 1.0) discard; gl_FragColor = vec4(vec3(uDim), vA * (1.0 - smoothstep(0.55, 1.0, r)) * 0.95);\n#include <colorspace_fragment>\n}',
  })); flakes.frustumCulled = false; flakes.renderOrder = 12; flakes.visible = false; scene.add(flakes);

  // ── 몽실 눈사람
  //  몸통과 머리를 따로 그려, 굴린 크기 그대로 쌓는다. 그림 좌표는 하나로 쓰고 잘라 낼 자리만 다르다
  function draw(c, part, [a, b] = [], hat = false) {
    c.translate(0, part === 'body' ? -250 : -74);
    c.lineJoin = c.lineCap = 'round'; const O = '#6b5a66', ball = (x, y, rx, ry) => { const q = c.createRadialGradient(x - rx * 0.35, y - ry * 0.4, rx * 0.1, x, y, rx * 1.1); q.addColorStop(0, '#ffffff'); q.addColorStop(0.62, '#f3f7ff'); q.addColorStop(1, '#ccd9f0'); c.fillStyle = q; c.strokeStyle = O; c.lineWidth = 8; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.stroke(); };
    if (part === 'body') { c.strokeStyle = '#7a5138'; c.lineWidth = 11; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(200 + s * 92, 330); c.quadraticCurveTo(200 + s * 140, 300, 200 + s * 168, 262); c.moveTo(200 + s * 146, 292); c.lineTo(200 + s * 176, 296); c.stroke(); }
    ball(200, 372, 122, 100); c.fillStyle = '#c98a54'; c.strokeStyle = '#6b4030'; c.lineWidth = 5; for (const y of [366, 410]) { c.beginPath(); c.arc(196, y, 11, 0, 7); c.fill(); c.stroke(); } return; }
    for (const s of [-1, 1]) { ball(200 + s * 74, 118, 32, 32); c.fillStyle = '#f7c3cc'; c.beginPath(); c.arc(200 + s * 74, 120, 15, 0, 7); c.fill(); } ball(200, 194, 102, 90);
    c.fillStyle = '#4c3226'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(200 + s * 38, 188, 10, 13, 0, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.arc(196 + s * 38, 183, 4, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(245,150,160,.55)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(200 + s * 66, 214, 16, 10, 0, 0, 7); c.fill(); }
    c.fillStyle = '#f09a4c'; c.strokeStyle = '#a65c2c'; c.lineWidth = 5; c.beginPath(); c.moveTo(192, 200); c.lineTo(240, 214); c.lineTo(194, 218); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#4c3226'; c.lineWidth = 6; c.beginPath(); c.arc(196, 226, 18, 0.5, 2.5); c.stroke();
    c.fillStyle = a; c.strokeStyle = O; c.lineWidth = 7; c.beginPath(); c.moveTo(112, 258); c.quadraticCurveTo(200, 306, 288, 258); c.lineTo(294, 288); c.quadraticCurveTo(200, 338, 106, 288); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(238, 300); c.lineTo(284, 296); c.lineTo(292, 384); c.lineTo(250, 388); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = b; c.lineWidth = 9; c.beginPath(); c.moveTo(252, 332); c.lineTo(282, 330); c.moveTo(256, 360); c.lineTo(284, 358); c.moveTo(150, 288); c.lineTo(146, 304); c.moveTo(196, 300); c.lineTo(196, 318); c.stroke();
  }
  season.onXmas(() => queueMicrotask(() => heads.forEach((m, i) => { m.material.uniforms.uMap.value = g.makeTexture(400, 330, (c) => { draw(c, 'head', SCARF[i]); santa(c, 200, 146, 84, '#6b5a66'); }); })));
  const board = (w, h, part, col) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(g.makeTexture(w, h, (c) => draw(c, part, col)), { sway: 0 }), ALL); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
  const bodies = board(400, 230, 'body'), heads = SCARF.map((q) => board(400, 330, 'head', q));
  const size = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
  for (const q of first?.men || []) if (men.length < ALL && [q?.x, q?.z].every(Number.isFinite) && (cover || ever(q))) { const r1 = size(q.r1, BODY[0], BODY[1], 0.5); men.push({ x: q.x, z: q.z, c: Math.abs(Math.floor(q.c)) % SCARF.length || 0, r1, r2: size(q.r2, HEAD, r1 * 0.9, r1 * 0.82), t: 9 }); }
  const tall = (r1, r2) => 208 * r1 / 122 + 186 * r2 / 102;

  // ── 굴리는 눈덩이: 정말로 구르는 공. 얼룩과 풀잎이 묻어 있어 도는 것이 보인다
  const ico = new THREE.IcosahedronGeometry(1, 5), { uTint, uFogColor, uFogNear, uFogFar } = g.shared, fogU = { uTint, uFogColor, uFogNear, uFogFar };
  const ballMat = new THREE.ShaderMaterial({ uniforms: fogU,
    vertexShader: 'varying vec3 vN, vP; varying float vD; void main(){ vP = position; vec3 q = position * (1.0 + 0.035 * sin(position.x * 7.0 + 1.0) * sin(position.y * 6.0) + 0.025 * sin(position.z * 9.0 + position.x * 4.0)); vN = normalize(mat3(modelMatrix) * normalize(position)); vec4 mv = modelViewMatrix * vec4(q, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uTint, uFogColor; uniform float uFogNear, uFogFar; varying vec3 vN, vP; varying float vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }
      void main(){ vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); float l = dot(normalize(vN), normalize(vec3(0.0, 1.0, 0.0) - r * 0.55 + vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]) * 0.35));
        vec3 c = mix(vec3(0.62, 0.71, 0.88), vec3(0.90, 0.94, 1.0), smoothstep(-0.42, -0.30, l)); c = mix(c, vec3(1.0), smoothstep(0.26, 0.38, l)); vec3 p = normalize(vP);
        float m = sin(p.x * 5.0 + 1.3 * sin(p.y * 4.0)) * sin(p.y * 5.5 + p.z * 3.0) * sin(p.z * 4.5 - p.x * 2.0); c = mix(c, c * vec3(0.86, 0.92, 1.0), smoothstep(0.10, 0.34, m));
        vec3 k = floor(p * 5.0), f = fract(p * 5.0) - 0.5; float e = h(k); if (e > 0.86) { float a = e * 90.0; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (f.xy + f.z * 0.5); if (abs(q.x) < 0.045 && abs(q.y) < 0.24) c = mix(vec3(0.36, 0.55, 0.25), vec3(0.62, 0.45, 0.26), step(0.95, e)); }
        c *= uTint; c = mix(c, uFogColor, smoothstep(uFogNear, uFogFar, vD)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const rimMat = new THREE.ShaderMaterial({ uniforms: fogU, side: THREE.BackSide, vertexShader: 'varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float d = length((viewMatrix * w).xyz); w.xyz += normalize(mat3(modelMatrix) * position) * (0.022 + d * 0.0012); vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uTint, uFogColor; uniform float uFogNear, uFogFar; varying float vD; void main(){ gl_FragColor = vec4(mix(vec3(0.16, 0.115, 0.15) * uTint, uFogColor, smoothstep(uFogNear, uFogFar, vD)), 1.0);\n#include <colorspace_fragment>\n}' });
  const makeBall = () => { const o = new THREE.Group(); o.add(new THREE.Mesh(ico, ballMat), new THREE.Mesh(ico, rimMat)); o.visible = false; scene.add(o); return o; }, now = makeBall(), torso = makeBall();
  // ── 눈덩이가 지나간 자국과 그림자
  const TR = 260, soft = (col, a) => g.makeTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 26, 64, 64, 62); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.7, `rgba(${col},${a * 0.75})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
  const decal = (map, n, order) => { const m = new THREE.InstancedMesh(g.flat, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), n); m.count = 0; m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const track = decal(soft('168,192,226', 0.17), TR, 1), shade = decal(soft('70,80,120', 0.42), 2, 2); let marks = 0;

  let B = null; // 굴리는 중 { stage: 'body'|'head'|'lift', a: 나아가는 쪽, x, z, r, base }
  const ready = () => here() > 0.55 && !B, reach = (r) => 0.62 + r, turnQ = new THREE.Quaternion(), axis = new THREE.Vector3();
  const spotAt = (px, pz, a, r) => { const side = g.showMe() ? 0.42 + r * 0.55 : 0; return { x: px - Math.sin(a) * reach(r) + Math.cos(a) * side, z: pz - Math.cos(a) * reach(r) - Math.sin(a) * side }; };
  //  나무와 바위, 먼저 놓은 몸통을 비켜 간다. 많이 밀리면 막힌 것이다
  function settleAt(q, r) { let c = g.collide(q.x, q.z, r); const b = B?.base; if (b) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz) || 0.01, min = (b.r + r) * 0.96; if (d < min) c = { x: b.x + dx / d * min, z: b.z + dz / d * min }; } return { x: c.x, z: c.z, off: Math.hypot(c.x - q.x, c.z - q.z), wet: g.heightAt(c.x, c.z) < g.waterY + 0.12 }; }
  function build() {
    if (!ready()) { toast(B ? '이미 눈을 굴리고 있어요' : '눈이 조금 더 쌓이면 만들 수 있어요'); return false; } if (!bus.may('play')) return false; const a = g.camYaw(), q = settleAt(spotAt(player.x, player.z, a, 0.15), 0.15); if (q.off > 0.4 || q.wet) { toast('앞에 빈자리가 있는 곳에서 만들어요'); return false; }
    g.busy(); B = { stage: 'body', a, x: q.x, z: q.z, r: 0.15, base: null, gone: 0, step: 0, t: 0, y: 0 }; tellBall(); now.quaternion.identity(); sound.footstep(false, true); toast('눈을 뭉쳤어요. 걸으면 데굴데굴 굴러가요', 3800); return true;
  }
  const most = () => (B.stage === 'body' ? BODY[1] : B.base.r * 0.9), near = () => !!B?.base && Math.hypot(B.x - B.base.x, B.z - B.base.z) < B.r + B.base.r + 0.9;
  //  걸을 때마다 불린다. 눈덩이가 더 못 가면 false를 돌려 걸음도 멈춘다
  function push(px, pz, vx, vz, dt) {
    if (!B || B.stage === 'lift') return true; const want = Math.atan2(-vx, -vz), diff = Math.atan2(Math.sin(want - B.a), Math.cos(want - B.a)); B.a += diff * (1 - Math.exp(-dt * 5.5));
    let q = settleAt(spotAt(px, pz, B.a, B.r), B.r), ok = q.off < 0.4 && !q.wet; if (!ok) { q = settleAt(spotAt(player.x, player.z, B.a, B.r), B.r); if (q.wet || q.off > 0.9) return false; }
    const dx = q.x - B.x, dz = q.z - B.z, d = Math.hypot(dx, dz), k = Math.min(1, 9 * dt / (d || 1)), mx = dx * k, mz = dz * k, m = d * k; B.x += mx; B.z += mz;
    if (m > 1e-5) { axis.set(mz / m, 0, -mx / m); turnQ.setFromAxisAngle(axis, m / B.r); now.quaternion.premultiply(turnQ).normalize(); if (ok) { const was = B.r; B.r = Math.min(most(), B.r + m * (B.r < 0.32 ? 0.034 : 0.026)); if (was < most() && B.r >= most()) toast(B.stage === 'body' ? '이만하면 제일 큰 몸통이에요' : '몸통에 딱 맞는 머리예요', 2800); } B.gone += m; B.step += m;
      if (B.gone > 0.12 + B.r * 0.3) { B.gone = 0; g.layFlat(B.x, B.z, 0.1 + B.r * 0.78, g.heightAt(B.x, B.z)); track.setMatrixAt(marks % TR, dummy.matrix); marks += 1; track.count = Math.min(TR, marks); track.instanceMatrix.needsUpdate = true; } if (B.step > 0.62) { B.step = 0; sound.footstep(false, true); } }
    return ok;
  }
  const min = () => (B.stage === 'body' ? BODY[0] : Math.max(HEAD, B.base.r * 0.5));
  function press() {
    if (!B || B.stage === 'lift') return false; if (B.r < min()) { toast('조금 더 굴려서 키워요'); return false; }
    if (B.stage === 'body') { const a = B.a; B.base = { x: B.x, z: B.z, r: B.r }; torso.quaternion.copy(now.quaternion); sound.wood?.('snow', 0.5); const back = settleAt(spotAt(player.x, player.z, a + Math.PI * 0.6, 0.13), 0.13); Object.assign(B, { stage: 'head', a: a + Math.PI * 0.6, x: back.x, z: back.z, r: 0.13, gone: 0 }); tellBall(); toast('몸통 완성! 이제 머리를 굴려요', 3400); return true; }
    if (!near()) { toast('몸통 가까이로 굴려 와요'); return false; } B.stage = 'lift'; B.t = 0; B.from = { x: B.x, z: B.z }; sound.footstep(false, true); return true;
  }
  function stop() { if (!B) return; B = null; if (bus.multi) { told = 0; bus.event('ball', { r: null }); } now.visible = torso.visible = false; shade.count = 0; }
  const pace = () => (B ? 3.4 - 1.5 * B.r : 0);
  function prompt() {
    if (!B || B.stage === 'lift') return null; const quit = '  ·  X 그만두기'; if (B.r < min()) return `${B.stage === 'body' ? '몸통' : '머리'}이 될 눈덩이를 굴려요`.replace('머리이', '머리가') + quit;
    if (B.stage === 'body') return (B.r >= most() ? 'E · 몸통으로 놓기' : 'E · 몸통으로 놓기 (더 굴리면 커져요)') + quit; return (near() ? 'E · 몸통 위에 올리기' : `몸통 쪽으로 굴려 가요 · ${Math.round(Math.hypot(B.x - B.base.x, B.z - B.base.z))}m`) + quit;
  }
  function show(o, x, y, z, r, i) { o.visible = true; o.position.set(x, y + r * 0.9, z); o.scale.setScalar(r); if (i !== undefined) { g.layFlat(x, z, r * 1.25, g.heightAt(x, z)); shade.setMatrixAt(i, dummy.matrix); shade.count = Math.max(shade.count, i + 1); } }
  function rolling(dt) {
    if (g.indoors() || here() < 0.3 || Math.hypot(player.x - B.x, player.z - B.z) > 9) { stop(); return; } shade.count = 0; const b = B.base; if (b) show(torso, b.x, g.heightAt(b.x, b.z), b.z, b.r, 1);
    if (B.stage !== 'lift') { show(now, B.x, g.heightAt(B.x, B.z), B.z, B.r, 0); shade.instanceMatrix.needsUpdate = true; return; }
    B.t += dt; const k = cl(B.t / 0.75), e = k * k * (3 - 2 * k), y0 = g.heightAt(B.from.x, B.from.z), y1 = g.heightAt(b.x, b.z) + b.r * 1.72; show(now, B.from.x + (b.x - B.from.x) * e, y0 + (y1 - y0) * e + Math.sin(k * Math.PI) * 0.55, B.from.z + (b.z - B.from.z) * e, B.r); shade.instanceMatrix.needsUpdate = true;
    if (B.t > 0.95) { const m = { x: b.x, z: b.z, c: made++ % SCARF.length, r1: b.r, r2: B.r, t: 0 }; if (bus.multi) bus.post({ t: 'man', x: +m.x.toFixed(2), z: +m.z.toFixed(2), c: m.c, r1: +m.r1.toFixed(3), r2: +m.r2.toFixed(3) }); else { room(m); men.push(m); } stop(); sound.wood?.('snow', 0.35); sound.chime(true); toast(`☃️ 몽실 눈사람을 만들었어요. 키는 ${tall(m.r1, m.r2).toFixed(1)}m!`, 4200); g.onMan(); }
  }
  // ── 함께하기: 남이 굴리는 눈덩이는 크기가 눈에 띄게 달라질 때만 전해 받는다
  let told = 0; const balls = new Map(), tellBall = () => { if (!bus.multi || !B) return; told = B.r; bus.event('ball', { r: +B.r.toFixed(2), b: B.base ? [+B.base.x.toFixed(2), +B.base.z.toFixed(2), +B.base.r.toFixed(2)] : null }); };
  const remote = {
    ball(id, o) { const q = balls.get(id); if (!o || o.r === null) { if (q) { scene.remove(q.a, q.b); balls.delete(id); } return; } balls.set(id, { a: q?.a || makeBall(), b: q?.b || makeBall(), r: o.r, base: o.b, px: q?.px, pz: q?.pz }); },
    man([x, z, c, r1, r2], fresh) { room({ x, z }); men.push({ x, z, c: c % SCARF.length, r1, r2, t: fresh ? 0 : 9 }); if (fresh) bus.hear(x, z, () => sound.wood?.('snow', 0.35)); }, all(l) { men.length = 0; for (const m of l) remote.man(m); },
  };
  function others(dt) { if (B && B.stage !== 'lift' && Math.abs(B.r - told) > 0.07) tellBall(); const F = balls.size ? bus.folk() : []; for (const [id, q] of balls) { const p = F.find((o) => o.id === id); q.a.visible = !!p && !p.hid; q.b.visible = q.a.visible && !!q.base; if (!q.a.visible) continue; const x = p.x + Math.sin(p.h) * reach(q.r), z = p.z + Math.cos(p.h) * reach(q.r), dx = x - (q.px ?? x), dz = z - (q.pz ?? z), m = Math.hypot(dx, dz); if (m > 1e-4 && m < 1) { axis.set(dz / m, 0, -dx / m); q.a.quaternion.premultiply(turnQ.setFromAxisAngle(axis, m / q.r)).normalize(); } q.px = x; q.pz = z; show(q.a, x, g.heightAt(x, z), z, q.r); if (q.base) show(q.b, q.base[0], g.heightAt(q.base[0], q.base[1]), q.base[1], q.base[2]); } }
  function update(t, dt, on) {
    amount += Math.sign((on ? 1 : 0) - amount) * Math.min(Math.abs((on ? 1 : 0) - amount), dt / 12); return amount;
  }
  function settle(t, dt, on, keep) {
    update(t, dt, on); if (on) cover = Math.min(1, cover + dt / 55 * amount); else if (!keep) cover = Math.max(0, cover - dt / 90); g.shared.uSnow.value = cover * cover * (3 - 2 * cover);
    if (cover > 0.9) deep = true; chill = g.cold(); const some = Math.max(amount, chill * Math.max(g.wetness(), 0.26 + 0.22 * Math.sin(t * 0.021) + 0.1 * Math.sin(t * 0.057))), fall = some * g.lowK(); flakes.visible = fall > 0.01; geo.instanceCount = Math.ceil(N * (0.2 + 0.8 * some)); flakes.material.uniforms.uAmt.value = fall; flakes.material.uniforms.uDim.value = 1 - g.night() * 0.35; if (B) rolling(dt); if (bus.multi) others(dt); if (track.count) { track.material.opacity = cl(here() * 1.4); track.material.color.copy(g.tint()); if (here() < 0.05) track.count = marks = 0; } if (shade.count) shade.material.color.copy(g.tint());
    if (men.length || bodies.count) { const n = SCARF.map(() => 0), a = g.camYaw(); let i = 0; for (const q of men) { q.t += dt; const pop = q.t < 0.5 ? 1 + Math.sin(q.t * 12.6) * 0.12 * (1 - q.t * 2) : 1, k = ever(q) ? 1 : cl(cover / 0.4), ky = (0.25 + 0.75 * k) * pop, kx = (1.15 - 0.15 * k) / pop, y = g.heightAt(q.x, q.z) - 0.05, b = q.r1 / 122, h = q.r2 / 102;
      dummy.rotation.set(0, 0, 0); dummy.position.set(q.x, y, q.z); dummy.scale.set(400 * b * kx, 230 * b * ky, 1); dummy.updateMatrix(); bodies.setMatrixAt(i++, dummy.matrix); dummy.position.set(q.x + Math.sin(a) * 0.05, y + (208 * b - 132 * h) * ky, q.z + Math.cos(a) * 0.05); dummy.scale.set(400 * h * kx, 330 * h * ky, 1); dummy.updateMatrix(); heads[q.c].setMatrixAt(n[q.c]++, dummy.matrix); }
      bodies.count = i; bodies.instanceMatrix.needsUpdate = true; heads.forEach((m, e) => { m.count = n[e]; m.instanceMatrix.needsUpdate = true; }); if (cover < 0.04 && deep && men.some((q) => !ever(q))) { for (let j = men.length - 1; j >= 0; j -= 1) if (!ever(men[j])) men.splice(j, 1); toast('눈사람이 물이 되어 떠났어요. 다음 눈에 또 만나요', 4200); } } if (cover < 0.04 && deep) deep = false;
  }
  return { remote, settle, build, ready, push, press, stop, pace, prompt, near, get ball() { return B; }, get enough() { return !!B && B.stage !== 'lift' && B.r >= min(); }, get amount() { return Math.max(amount, chill * g.wetness(), chill * 0.32); }, get cover() { return here(); }, get raw() { return cover; }, set raw(v) { cover = v; }, get men() { return men; }, get busy() { return !!B; }, dump: () => ({ cover: cover > 0.5, men: men.map(({ x, z, c, r1, r2 }) => ({ x: +x.toFixed(2), z: +z.toFixed(2), c, r1: +r1.toFixed(3), r2: +r2.toFixed(3) })) }) };
}
