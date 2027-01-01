import { coldAt, seaEdge } from './shared.js?v=230';
// 날씨: 가끔 비가 지나가고, 물웅덩이가 고이고, 낮에 그치면 무지개가 뜬다.
import { store, load } from './save.js?v=230';
import { createSnow } from './snow.js?v=230';
import { picture } from './woodart.js?v=230';
const KEY = 'fow:weather:v1', RAMP = 14, BOW = 170, DRY = 260, CELL = 7, SPAN = 4;
const cl = (v) => Math.min(1, Math.max(0, v)), R = (a, b) => a + Math.random() * (b - a), ss = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

export function createWeather(g) {
  const { THREE, scene, player, dummy, calm, toast, sound } = g;
  const S = { phase: 'clear', left: R(420, 780), rains: 0, bows: 0, snows: 0 }; let winter = null;
  try { const s = JSON.parse(load(KEY) || 'null'); if (s) { if (Number.isFinite(s.left)) S.left = Math.min(900, Math.max(60, s.left)); S.rains = Math.max(0, Math.floor(s.rains) || 0); S.bows = Math.max(0, Math.floor(s.bows) || 0); S.snows = Math.max(0, Math.floor(s.snows) || 0); if (s.white) winter = s.white; if (s.white?.cover) { S.phase = 'white'; S.left = Math.min(300, S.left); } } } catch (_) { /* 처음부터 */ }
  let amount = 0; g.wetness = () => amount; const snow = createSnow(g, winter), save = () => store(KEY, JSON.stringify({ left: Math.round(S.phase === 'clear' ? S.left : S.phase === 'white' ? Math.max(90, S.left) : 600), rains: S.rains, bows: S.bows, snows: S.snows, ...(snow.raw > 0.5 || snow.men.length ? { white: snow.dump() } : {}) }));
  let level = 0, bow = 0, seen = 0, found = false, saveAt = 20, dewAt = 0;

  // ── 빗줄기: 카메라 둘레 상자 안을 도는 얇은 판. 셰이더가 움직여서 계산이 거의 없다
  const N = calm ? 260 : 1500, geo = new THREE.InstancedBufferGeometry(), base = new Float32Array(N * 4); for (let i = 0; i < N * 4; i += 1) base[i] = Math.random();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(base, 4)); geo.instanceCount = 0;
  const drops = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: g.shared.uTime, uShed: g.shared.uShed, uCab: g.shared.uCab, uCabB: g.shared.uCabB, uAmt: { value: 0 }, uCol: { value: new THREE.Color(0xe6f2ff) } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uAmt; uniform vec4 uShed, uCab; uniform vec3 uCabB; varying float vA; void main(){ vec3 B = vec3(30.0, 15.0, 30.0), c = cameraPosition; vec3 p; float v = 11.0 + seed.w * 4.0; p.xz = c.xz + mod(seed.xz * B.xz + uTime * vec2(0.9, 0.3) - c.xz, B.xz) - B.xz * 0.5; p.y = c.y - 6.0 + mod(seed.y * B.y - uTime * v - c.y, B.y); vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); float d = distance(p.xz, c.xz); p += r * position.x * (0.006 + 0.0011 * d) + vec3(0.03, 0.62, 0.01) * position.y * (0.7 + 0.6 * seed.w); vA = (1.0 - position.y * 0.85) * smoothstep(0.8, 3.0, d) * (1.0 - smoothstep(10.0, 15.0, d)) * uAmt; vec2 q = p.xz - uShed.xy, l = vec2(q.x * uShed.w - q.y * uShed.z, q.x * uShed.z + q.y * uShed.w); if (abs(l.x) < 2.1 && l.y > -4.2 && l.y < 3.95 && p.y < 2.6) vA = 0.0; { vec2 r = p.xz - uCab.xz; float e = sin(uCab.w), f = cos(uCab.w); if (abs(r.x * f - r.y * e) < uCabB.x && abs(r.x * e + r.y * f) < uCabB.y && p.y > uCab.y - 1.0 && p.y < uCab.y + uCabB.z) vA = 0.0; } gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ gl_FragColor = vec4(uCol, vA * 0.5);\n#include <colorspace_fragment>\n}',
  })); drops.frustumCulled = false; drops.renderOrder = 12; drops.visible = false; scene.add(drops);

  // ── 땅과 물에 번지는 동그라미
  const ringTex = g.makeTexture(64, 64, (c) => { c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(32, 32, 26, 0, 7); c.stroke(); }), RINGS = calm ? 16 : 80, flatMat = (map, o) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o });
  const rings = new THREE.InstancedMesh(g.flat, flatMat(ringTex, { opacity: 0.5 }), RINGS), rs = Array.from({ length: RINGS }, () => ({ t: 9, d: 1 })); rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 3; scene.add(rings);
  // ── 물웅덩이: 자리는 칸마다 정해져 있어, 다시 와도 같은 곳에 고인다
  const puddleTex = g.makeTexture(256, 256, (c) => { const blob = (k, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i += 1) { const a = i / 40 * 6.283, r = 118 * k * (0.8 + 0.12 * Math.sin(a * 2 + 1) + 0.08 * Math.sin(a * 3)); c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.86); } c.fill(); }; blob(1, 'rgba(120,132,120,.5)'); blob(0.93, 'rgba(226,240,250,.92)'); blob(0.78, 'rgba(206,228,244,.95)'); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(120, 124, 66, 3.6, 4.6); c.stroke(); c.beginPath(); c.arc(120, 124, 66, 4.8, 5); c.stroke(); });
  const puddles = new THREE.InstancedMesh(g.flat, flatMat(puddleTex, { opacity: 0 }), (SPAN * 2 + 1) ** 2); puddles.count = 0; puddles.visible = false; puddles.frustumCulled = false; puddles.renderOrder = 1; scene.add(puddles); let at = '', pools = [], inPool = null;
  function lay() {
    const cx = Math.floor(player.x / CELL), cz = Math.floor(player.z / CELL), k = `${cx},${cz},${Math.round(level * 12)}`; if (k === at) return; at = k; pools = [];
    for (let i = cx - SPAN; i <= cx + SPAN; i += 1) for (let j = cz - SPAN; j <= cz + SPAN; j += 1) { if (hash(i, j) > 0.42) continue; const x = (i + 0.2 + 0.6 * hash(i, j, 1)) * CELL, z = (j + 0.2 + 0.6 * hash(i, j, 2)) * CELL, h = g.heightAt(x, z), r = (0.5 + 0.7 * hash(i, j, 3)) * (0.35 + 0.65 * level); if (h < g.waterY + 0.35 || coldAt(x, z) > 0.3 || Math.abs(g.heightAt(x + 0.9, z) - g.heightAt(x - 0.9, z)) > 0.22 || Math.abs(g.heightAt(x, z + 0.9) - g.heightAt(x, z - 0.9)) > 0.22 || g.blocked(x, z)) continue; g.layFlat(x, z, r, h); puddles.setMatrixAt(pools.length, dummy.matrix); pools.push({ x, z, r }); }
    puddles.count = pools.length; puddles.instanceMatrix.needsUpdate = true;
  }
  // ── 잎사귀 우산: 나와 가까운 몽실이들이 쓴다
  const leafTex = g.makeTexture(300, 260, (c) => { c.scale(300 / 320, 300 / 320); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#5d7d45'; c.lineWidth = 11; c.beginPath(); c.moveTo(160, 100); c.quadraticCurveTo(168, 200, 158, 268); c.stroke(); const d = () => { c.beginPath(); c.moveTo(10, 116); c.quadraticCurveTo(30, 18, 160, 12); c.quadraticCurveTo(290, 18, 310, 116); c.quadraticCurveTo(272, 96, 236, 118); c.quadraticCurveTo(198, 98, 160, 120); c.quadraticCurveTo(122, 98, 84, 118); c.quadraticCurveTo(48, 96, 10, 116); }; d(); const q = c.createLinearGradient(0, 10, 0, 124); q.addColorStop(0, '#b9e58f'); q.addColorStop(1, '#7dbd68'); c.fillStyle = q; c.fill(); c.save(); d(); c.clip(); c.strokeStyle = 'rgba(255,255,230,.65)'; c.lineWidth = 5; for (const x of [40, 98, 160, 222, 280]) { c.beginPath(); c.moveTo(160, 8); c.quadraticCurveTo((x + 160) / 2, 50, x, 124); c.stroke(); } c.restore(); d(); c.strokeStyle = '#5d7d45'; c.lineWidth = 7; c.stroke(); });
  const umbrella = new THREE.InstancedMesh(g.quad, g.billboardMaterial(leafTex, { sway: 0 }), 12); umbrella.count = 0; umbrella.frustumCulled = false; umbrella.renderOrder = 3; scene.add(umbrella); let open = 0;
  // ── 이슬 구슬: 비가 갠 뒤 풀밭에 맺힌다
  const dewTex = g.makeTexture(200, 200, (c) => c.drawImage(picture('dew', 200), 0, 0)), DEW = 12, dewMesh = new THREE.InstancedMesh(g.quad, g.billboardMaterial(dewTex, { sway: 0, glow: 0.35 }), DEW); dewMesh.count = 0; dewMesh.frustumCulled = false; scene.add(dewMesh); let dews = [];
  function clearDew() { for (const p of dews) { const i = g.pickups.indexOf(p); if (i >= 0) g.pickups.splice(i, 1); } dews = []; dewMesh.count = 0; }
  function spawnDew() {
    clearDew(); for (let i = 0; i < 300 && dews.length < DEW; i += 1) { const a = R(0, 6.283), d = R(5, 46), x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d; if (seaEdge(x, z) < 12 || g.heightAt(x, z) < g.waterY + 0.3 || g.blocked(x, z)) continue; const p = { type: 'dew', once: true, mesh: dewMesh, index: dews.length, x, z, y: g.heightAt(x, z), s: 0.42, aspect: 1, takenAt: 0, onTake() { const k = g.pickups.indexOf(p); if (k >= 0) g.pickups.splice(k, 1); } }; dews.push(p); g.pickups.push(p); g.setVisible(p, true); } dewMesh.count = dews.length;
  }

  function snowfall() { S.phase = 'snow'; S.left = R(170, 250); S.snows += 1; toast('❄️ 소복소복… 눈이 내려요', 4000); sound.weather('snow'); g.onSnow(); save(); }
  function white() { S.phase = 'white'; S.left = R(240, 330); toast('눈이 그쳤어요. 온 세상이 하얘요', 4200); sound.weather('white'); save(); }
  function begin() { S.phase = 'rain'; S.left = R(150, 230); S.rains += 1; toast('톡, 톡… 비가 내려요', 3600); sound.weather('rain'); save(); }
  function end() { S.phase = 'after'; S.left = BOW + 30; found = false; seen = 0; dewAt = 1; g.watered(); const h = g.hour(), day = h > 6.6 && h < 17.2; S.sun = day; if (day) sound.weather('bow'); toast(day ? '비가 그쳤어요. 하늘에 무지개가 떴어요' : '비가 그쳤어요. 풀잎마다 이슬이 맺혔어요', 4600); g.refill(); save(); }
  /** 함께하기: 서버의 날씨를 따른다. 처음에는 조용히 맞추고, 바뀔 때만 이야기한다 */
  let led = false, lag = [0, 0, 0]; function follow(m) {
    if (led && m.p !== S.phase) { if (m.p === 'rain') begin(); else if (m.p === 'snow') snowfall(); else if (m.p === 'white') white(); else if (m.p === 'after' && S.phase === 'rain') end(); else if (m.p === 'clear' && (S.phase === 'snow' || S.phase === 'white' && S.left > 6)) toast('구름이 걷히고 있어요. 쌓인 눈이 천천히 녹아요', 4200); } const fresh = !led; if (fresh) found = false; led = true; S.phase = m.p; S.left = m.l + 1; S.sun = m.s;
    if (fresh) { amount = m.a; level = m.q; snow.raw = m.c; lag = [0, 0, 0]; } else lag = [[m.a - amount, 0.05], [m.q - level, 0.05], [m.c - snow.raw, 0.04]].map(([d, k]) => (Math.abs(d) > k ? d : 0)); // 어긋난 만큼은 몇 초에 걸쳐 따라가, 비나 눈이 뚝 바뀌지 않는다
  }
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  function update(t, dt) {
    S.left -= dt; if (S.left <= 0 && !led) { if (S.phase === 'clear') { if (Math.random() < (S.rains && !S.snows ? 0.6 : 0.33)) snowfall(); else begin(); } else if (S.phase === 'snow') white(); else if (S.phase === 'rain') end(); else { S.phase = 'clear'; S.left = R(660, 1080); save(); } } if (t > saveAt) { saveAt = t + 20; save(); }
    if (lag[0] || lag[1] || lag[2]) { const k = Math.min(1, dt * 0.6), at01 = (v) => Math.min(1, Math.max(0, v)), [a, q, w] = lag.map((v) => v * k); amount = at01(amount + a); level = at01(level + q); if (w) snow.raw = at01(snow.raw + w); lag = [lag[0] - a, lag[1] - q, lag[2] - w].map((v) => (Math.abs(v) < 0.004 ? 0 : v)); }
    snow.settle(t, dt, S.phase === 'snow', S.phase === 'white');
    const raining = S.phase === 'rain'; amount += Math.sign((raining ? 1 : 0) - amount) * Math.min(Math.abs((raining ? 1 : 0) - amount), dt / RAMP); if (raining) level = Math.min(1, level + dt / 50); else level = Math.max(0, level - dt / DRY); if (raining && amount > 0.9 && !S.wet) { S.wet = true; g.watered(); } if (!raining) S.wet = false;
    if (dewAt && amount < 0.4 && !raining) { dewAt = 0; spawnDew(); }
    g.shared.uWet.value = Math.max(ss(0.02, 0.55, level), amount * 0.35); g.shared.uDrip.value = calm ? 0 : amount;
    const h = g.hour(); bow += ((S.phase === 'after' && S.sun && h > 6.2 && h < 17.8 && S.left > 12 ? 1 : 0) - bow) * Math.min(1, dt * 0.35); if (amount > 0.6) bow = 0;
    { const s = g.sky.uSunDir.value, l = Math.hypot(s.x, s.z) || 1; c.set(-s.x / l, -0.16, -s.z / l).normalize(); g.sky.uBow.value.set(c.x, c.y, c.z, bow); g.sky.uRain.value = ss(0, 1, Math.max(amount, snow.amount * 0.8)); }
    if (bow > 0.5 && !found && !g.indoors()) { g.camera.getWorldDirection(v); const a = v.angleTo(c); seen = a > 0.36 && a < 0.96 ? seen + dt : Math.max(0, seen - dt); if (seen > 1.3) { found = true; S.bows += 1; save(); sound.sky?.('first'); toast(S.bows === 1 ? '🌈 무지개를 만났어요' : `🌈 무지개를 ${S.bows}번째 만났어요`, 4200); g.onBow(S.bows); } }
    const near = g.lowK(), fall = amount * near * (1 - g.cold()); drops.visible = fall > 0.01; drops.material.uniforms.uAmt.value = fall * (1 - g.night() * 0.45); geo.instanceCount = Math.ceil(N * (0.25 + 0.75 * amount)); sound.rain?.(fall, g.indoors() || g.roofed(player.x, player.z), g.skin()); sound.snowfall?.(snow.amount * near);
    if (fall > 0.05) { let n = 0; for (const q of rs) { q.t += dt; if (q.t > q.d) { if (Math.random() > amount) continue; const a = R(0, 6.283), d = Math.sqrt(Math.random()) * 13, x = g.camera.position.x - Math.sin(g.camYaw()) * 7 + Math.cos(a) * d, z = g.camera.position.z - Math.cos(g.camYaw()) * 7 + Math.sin(a) * d, y = g.groundAt(x, z); Object.assign(q, { t: 0, d: R(0.3, 0.55), x, z, y: Math.max(y, g.waterY), s: y < g.waterY ? R(0.3, 0.55) : R(0.1, 0.2), sea: y < g.waterY }); } const k = q.t / q.d; if (q.sea) { dummy.position.set(q.x, q.y + 0.03, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(q.s * k, 1, q.s * k); dummy.updateMatrix(); } else g.layFlat(q.x, q.z, q.s * (0.3 + 0.7 * k), q.y); rings.setMatrixAt(n++, dummy.matrix); } rings.count = n; rings.instanceMatrix.needsUpdate = true; } else rings.count = 0;
    puddles.visible = level > 0.03; if (puddles.visible) { lay(); puddles.material.opacity = 0.72 * ss(0, 0.35, level); puddles.material.color.copy(g.tint()).lerp(g.zenith(), 0.25);
      const on = pools.find((q) => Math.hypot(q.x - player.x, q.z - player.z) < q.r * 0.8) || null; if (on && on !== inPool && player.moving && player.onGround && !g.indoors()) { sound.fish('plop'); for (const q of rs.slice(0, 3)) Object.assign(q, { t: 0, d: R(0.5, 0.8), x: on.x + R(-0.2, 0.2), z: on.z + R(-0.2, 0.2), y: g.groundAt(on.x, on.z), s: on.r * 0.8, sea: false }); } inPool = on; } else inPool = null;
    // 우산
    open += ((fall > 0.25 ? 1 : 0) - open) * Math.min(1, dt * 5); let n = 0; const put = (x, y, z, s) => { const a = g.camera.position.x - x, b = g.camera.position.z - z, l = Math.hypot(a, b) || 1; dummy.position.set(x + a / l * 0.06, y, z + b / l * 0.06); dummy.rotation.set(0, 0, 0); dummy.scale.set(s * open * 300 / 260, s * (0.4 + 0.6 * open), 1); dummy.updateMatrix(); umbrella.setMatrixAt(n++, dummy.matrix); };
    if (open > 0.03 && !g.indoors()) { if (g.showMe() && !g.swimming() && !g.roofed(player.x, player.z)) { const a = g.camYaw(), sit = g.sitting(), bob = player.moving ? Math.abs(Math.sin(player.bob)) * 0.07 : 0; put(player.x + Math.cos(a) * 0.24, player.y + (sit ? 0.98 : 1.32) + bob, player.z - Math.sin(a) * 0.24, 1.32); } for (const m of g.friends()) if (n < 12 && !g.roofed(m.x, m.z)) { const [x, y, z] = g.headOf(m); put(x, y - 0.2, z, 0.62); } } umbrella.count = n; umbrella.instanceMatrix.needsUpdate = true;
  }
  return { leafTex, S, follow, snow, snowfall, white, update, begin, end, get gloom() { return Math.max(amount, snow.amount); }, get amount() { return amount * (1 - g.cold()); }, get level() { return level; }, get bow() { return bow; }, get pools() { return pools; }, save, set(p, s) { S.phase = p; S.left = s; } };
}
