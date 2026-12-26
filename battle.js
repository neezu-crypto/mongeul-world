// 해상전투의 화면: 게임장, 대포배 두 척, 물대포 조준과 물줄기, 물 높이와 결과. 규칙과 판정은 seafight.js와 서버
//  배의 자리는 서버가 정한다. 여기서는 같은 움직임(move)을 이어 돌리고, 소식이 올 때마다 어긋난 만큼 천천히 맞춘다
import * as THREE from './vendor/three.module.min.js';
import { MULTI } from './save.js?v=216';
import { AHEAD, bus } from './bus.js?v=216';
import { LINER, ROWER, bump, hull } from './hull.js?v=216';
import { bridgeY, onDock, seaEdge } from './shared.js?v=216';
import { skin } from './ship.js?v=216';
import { SEA, aimed, arcY, deckOf, flight, move, onBoard, hullOf, shoreOf, wideAt } from './seafight.js?v=216';
const PI = Math.PI, TAU = PI * 2, DECK = 0.95, KEEL = 0.8, HZ = SEA.POSTS[0][1] - 0.55, { L, W, POSTS, TEAMS } = SEA, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r2 = (v) => +v.toFixed(2), COLOR = [0xef8f7d, 0x6fb3d9], CSS = ['#e07a68', '#4f9ac4'], NAMES = ['☸️ 운전대', '💦 왼쪽 물대포', '💦 오른쪽 물대포', '🪣 물 퍼내기', '🪣 물 퍼내기'], DROPS = 420, RN = 60;
const NONE = [];
export function createBattle(g) {
  const { scene, player, camera, kit, sound, toast, calm, waterY, dummy } = g; let card = { st: 'free', l: [] }, me = -1, stamp = 0, on = false, post = -1, team = 0, water = 0, boats = [], gone = 0, loadAt = [0, 0, 0], scoopAt = 0, held = false, inp = '', count = 9, keep = new Map(), asked = 0, bumpAt = 0;
  const D = { x: 0, z: 0 }, clock = () => performance.now(), send = (a, o = {}) => g.post({ t: 'sea', a, ...o }), mineOf = () => card.l.find((q) => q[0] === me), playing = () => ['sail', 'ready', 'fight'].includes(card.st);
  //  서버의 땅 자료와 같은 4m 칸으로 물 깊이를 본다. 배가 지나간 칸만 한 번씩 잰다
  const cells = new Map(), deep = (x, z) => { const i = Math.floor(x / 4), j = Math.floor(z / 4), k = i * 4096 + j; let v = cells.get(k); if (v === undefined) { v = true; for (let b = -1; b <= 5 && v; b += 1) for (let a = -1; a <= 5; a += 1) if (g.heightAt(i * 4 + a, j * 4 + b) >= waterY - 0.6) { v = false; break; } cells.set(k, v); } return v; };
  const sea = (x, z) => seaEdge(x, z) > 4 && deep(x, z) && bridgeY(x, z, 0.6) < -90 && !onDock(x, z, 0.3);

  // ───────── 게임장 ─────────
  const Y0 = g.heightAt(SEA.x, SEA.z), yard = new THREE.Group(); yard.position.set(SEA.x, Y0, SEA.z); scene.add(yard); g.clear(SEA.x, SEA.z, 6);
  yard.add(kit.piece((b) => {
    for (const u of [-1, 1]) { b.log(0, [u * 1.7, -0.5, -1.2], [u * 1.7, 2.75, -1.2], 0.1, { n: 8, color: 0xf7ead0 }); b.put(0, 'plain', new THREE.SphereGeometry(0.16, 12, 9), { at: [u * 1.7, 2.86, -1.2], color: COLOR[u < 0 ? 0 : 1] }); }
    b.box(0, 'plank', [3.9, 1.12, 0.1], { at: [0, 2.05, -1.2], color: 0xd9a876 });
    //  물대포 모형과 물통
    b.put(0, 'plain', new THREE.CylinderGeometry(0.42, 0.52, 0.42, 14), { at: [2.9, 0.1, -0.4], color: 0xc98f5e }); b.put(0, 'plain', new THREE.CylinderGeometry(0.17, 0.25, 1.25, 14), { at: [2.9, 0.72, -0.1], rot: [0.95, 0, 0], color: COLOR[1] }); b.put(0, 'plain', new THREE.TorusGeometry(0.19, 0.05, 8, 16), { at: [2.9, 1.08, 0.4], rot: [0.95 + PI / 2, 0, 0], color: 0xffd98a });
    for (const [x, z] of [[-2.8, -0.6], [-3.3, 0.1]]) { b.put(0, 'plank', new THREE.CylinderGeometry(0.34, 0.28, 0.56, 14), { at: [x, 0.2, z], color: 0xc98f5e }); b.put(0, 'plain', new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14), { at: [x, 0.45, z], color: 0x9fd4e8 }); }
  }));
  yard.add(kit.piece((b) => { for (let i = 0; i < 10; i += 1) { const a = (i + 0.5) * TAU / 10, x = Math.sin(a) * (SEA.R - 1.2), z = Math.cos(a) * (SEA.R - 1.2), y = g.heightAt(SEA.x + x, SEA.z + z) - Y0; if (Y0 + y < waterY + 0.1) continue; b.log(0, [x, y - 0.4, z], [x, y + 1.15, z], 0.045, { n: 6, color: 0xfff6e2 }); b.box(0, 'plain', [0.46, 0.3, 0.03], { at: [x + 0.25, y + 0.98, z], color: COLOR[i % 2] }); } }));
  const words = g.makeTexture(1024, 296, (c) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(8, 8, 1008, 280, 44); c.fill(); c.lineWidth = 12; c.strokeStyle = '#6fb3d9'; c.stroke(); c.fillStyle = '#6b4f42'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 108px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText('해상전투', 512, 116); c.font = '600 56px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText('물대포 팀 놀이 · 2~10명', 512, 220); }), sign = new THREE.MeshBasicMaterial({ map: words, transparent: true });
  for (const f of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.07), sign); m.position.set(0, 2.05, -1.2 + (f ? -0.06 : 0.06)); m.rotation.y = f * PI; yard.add(m); }
  for (const u of [-1.7, 1.7]) g.addObstacle(SEA.x + u, SEA.z - 1.2, 0.25); g.addObstacle(SEA.x + 2.9, SEA.z - 0.3, 0.55); g.addObstacle(SEA.x - 3, SEA.z - 0.3, 0.6);

  // ───────── 대포배 ─────────
  const ZS = Array.from({ length: 19 }, (_, i) => -L + i * L / 9), sheer = (z) => DECK + 0.24 + (z < 0 ? 0.6 : 0.14) * (z / L) ** 2;
  //  몸통 안쪽 [반 너비, z]: 아래로 갈수록 좁고 뱃머리는 뒤로 눕는다. 갑판과 찬 물이 밖으로 나오지 않게
  const lean = (z, h) => { const u = cl((h + KEEL) / (sheer(z) + KEEL)); return [0.7 + 0.3 * Math.sqrt(u), z - (z < -L * 0.6 ? (1 - u) * -0.9 * (-z / L) : 0)]; }, inner = (z, h) => { const [k, q] = lean(z, h); return [Math.max(0, wideAt(z) * k - 0.02), q]; };
  function build(t) {
    const root = new THREE.Group(), tilt = new THREE.Group(); root.rotation.order = 'YXZ'; root.add(tilt); root.visible = false; scene.add(root); const C = COLOR[t], CREAM = 0xfff3e0, WOOD = 0xc98f5e;
    tilt.add(kit.piece((b) => {
      const band = (lo, hi, color, both) => { for (const s of [-1, 1]) for (const f of both ? [true, false] : [s < 0]) b.put(0, 'plain', skin(ZS.map((z) => [0, 1].map((e) => { const h = e ? hi(z) : lo(z), [k, q] = lean(z, h); return [s * wideAt(z) * k, h, q]; })), f), { color, line: false }); };
      band(() => -KEEL, () => 0.2, C); band(() => 0.2, () => DECK - 0.03, CREAM); band(() => DECK - 0.03, (z) => sheer(z) + 0.08, C, true);
      for (const f of [true, false]) b.put(0, 'plain', skin([-KEEL, 0.2, sheer(L) + 0.08].map((h) => [h, lean(L, h)[0]]).map(([h, k]) => [[-wideAt(L) * k, h, L], [wideAt(L) * k, h, L]]), f), { color: CREAM, line: false });
      b.put(0, 'plank', skin(ZS.map((z) => { const [w, q] = inner(z, DECK); return [[-w, DECK, q], [w, DECK, q]]; }), true), { color: 0xe9bd8a, line: false });
      for (const s of [-1, 1]) for (let i = 0; i < 18; i += 1) { const P = (z, h) => [s * Math.max(0.03, wideAt(z) - 0.05), sheer(z) + h, z]; b.log(0, P(ZS[i], 0.5), P(ZS[i + 1], 0.5), 0.045, { n: 6, color: WOOD, ends: false }); if (i % 2 === 0) b.log(0, P(ZS[i], 0), P(ZS[i], 0.5), 0.036, { n: 5, color: CREAM }); }
      b.log(0, [-wideAt(L) + 0.05, sheer(L) + 0.5, L - 0.03], [wideAt(L) - 0.05, sheer(L) + 0.5, L - 0.03], 0.045, { n: 6, color: WOOD });
      b.box(0, 'plank', [0.62, 0.66, 0.28], { at: [0, DECK + 0.33, HZ], color: 0xd9a06c }); b.box(0, 'plain', [0.7, 0.06, 0.36], { at: [0, DECK + 0.68, HZ], color: C });
      for (const [x, z] of POSTS.slice(1, 3)) b.put(0, 'plain', new THREE.CylinderGeometry(0.27, 0.36, 0.42, 14), { at: [Math.sign(x) * 2, DECK + 0.21, z - 0.35], color: WOOD });
      for (const [x, z] of POSTS.slice(3)) { b.put(0, 'plank', new THREE.CylinderGeometry(0.27, 0.22, 0.42, 14), { at: [x * 1.4, DECK + 0.21, z + 0.5], color: 0xb57e52 }); b.put(0, 'plain', new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), { at: [x * 1.4, DECK + 0.38, z + 0.5], color: 0x9fd4e8 }); }
      b.log(0, [1.5, DECK, L - 0.5], [1.5, DECK + 3.5, L - 0.5], 0.06, { n: 7, color: WOOD }); b.put(0, 'plain', new THREE.SphereGeometry(0.13, 10, 8), { at: [1.5, DECK + 3.58, L - 0.5], color: 0xffd25e });
    }));
    const flag = kit.piece((b) => { b.box(0, 'plain', [0.03, 0.86, 1.45], { at: [0, 0, 0.76], color: C }); b.put(0, 'plain', new THREE.IcosahedronGeometry(0.24, 1), { at: [0, 0, 0.76], scale: [0.3, 1, 1], color: 0xffffff, line: false }); }); flag.position.set(1.5, DECK + 3.02, L - 0.5);
    const guns = [1, 2].map((k) => { const q = kit.piece((b) => { b.put(0, 'plain', new THREE.CylinderGeometry(0.1, 0.16, 0.95, 14), { at: [0, 0.1, -0.32], rot: [-PI / 2, 0, 0], color: C }); b.put(0, 'plain', new THREE.TorusGeometry(0.115, 0.035, 8, 16), { at: [0, 0.1, -0.8], color: 0xffd98a }); b.put(0, 'plain', new THREE.SphereGeometry(0.19, 14, 10), { at: [0, 0.1, 0.16], color: 0xfff3e0 }); }); q.rotation.order = 'YXZ';  q.position.set(Math.sign(POSTS[k][0]) * 2, DECK + 0.52, POSTS[k][1] - 0.35); q.rotation.y = k === 1 ? PI / 2 : -PI / 2; q.rotation.x = 0.4; return q; });
    const wheel = kit.piece((b) => { b.put(0, 'plain', new THREE.TorusGeometry(0.22, 0.032, 8, 20), { color: 0xa8673e }); for (let i = 0; i < 3; i += 1) { const a = i * PI / 3; b.log(0, [-Math.cos(a) * 0.3, -Math.sin(a) * 0.3, 0], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], 0.02, { n: 5, color: WOOD }); } }); wheel.position.set(0, DECK + 0.82, HZ + 0.18);
    //  갑판에 찬 물(우리 배만)
    const pool = new THREE.Mesh(skin(ZS.map((z) => { const [w, q] = inner(z, DECK); return [[-w * 0.98, 0, q], [w * 0.98, 0, q]]; }), true), new THREE.MeshBasicMaterial({ color: 0x8fd0ea, transparent: true, opacity: 0.55, depthWrite: false })); pool.visible = false; pool.renderOrder = 3; tilt.add(flag, ...guns, wheel, pool);
    return { root, tilt, flag, guns, wheel, pool, aim: [0, null, null], kick: [0, 0, 0], t };
  }
  let hulls = null; const S = (t) => boats[t], show = (b) => ({ x: b.x + b.ex, z: b.z + b.ez, d: b.d + b.ed }), bob = (t, s) => (Math.sin(t * 1.15 + s * 2) * 0.05 + Math.sin(t * 0.7 + s) * 0.03) * (calm ? 0.25 : 1); let now = 0; const deckY = (t) => waterY + DECK + bob(now, t);
  function put(list) {
    const n = clock(); list.forEach((a, t) => { const [x, z, d, v, w, ah, sd, k, stun] = a, o = boats[t]; if (!o) { boats[t] = { x, z, d, v, w, a: ah, s: sd, k, stun: n + stun, ex: 0, ez: 0, ed: 0 }; return; } const q = show(o), far = Math.hypot(q.x - x, q.z - z) > 15; Object.assign(o, { x, z, d: q.d + wrap(d - q.d), v, w, k, stun: stun ? n + stun : 0, ex: far ? 0 : q.x - x, ez: far ? 0 : q.z - z }); o.ed = far ? 0 : q.d - o.d; if (!(on && post === 0 && t === team)) { o.a = ah; o.s = sd; } });
  }

  // ───────── 물줄기·물보라·조준 ─────────
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 }), DROPS), tone = new THREE.Color(), WET = new THREE.Color(0xa9def2), PALE = new THREE.Color(0xeaf8fd), DIM = new THREE.Color(0xd8cfc4), GO = new THREE.Color(0xfff2b0); drops.count = 0; drops.frustumCulled = false; drops.renderOrder = 4; scene.add(drops); drops.setColorAt(0, WET);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.17, depthWrite: false, blending: THREE.AdditiveBlending }), rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.72, 1, 28).rotateX(-PI / 2), ringMat, RN); rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 3; scene.add(rings);
  const spot = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.15, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.7, depthWrite: false })); spot.visible = false; spot.renderOrder = 4; scene.add(spot);
  const zone = new THREE.Mesh(new THREE.RingGeometry(SEA.ZR - 0.6, SEA.ZR, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false })); zone.visible = false; zone.renderOrder = 3; scene.add(zone);
  const shots = [], bits = [], waves = []; let n = 0;
  const bead = (x, y, z, s, c) => { if (n >= DROPS) return; const e = camera.position, near = Math.hypot(x - e.x, y - e.y, z - e.z); if (near < 1) return; s *= Math.min(1, near / 7); dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); drops.setMatrixAt(n, dummy.matrix); drops.setColorAt(n, tone.copy(c).multiply(g.tint())); n += 1; };
  //  화면 진동: 쏘면 뒤로 살짝 밀렸다 돌아오고, 맞으면 짧게 출렁인다. 지난 시간으로만 정해져 주사율과 상관없이 같고, 조준값(player)은 건드리지 않는다
  const jolts = [], KICK = 0.4, QUAKE = 0.6, sway = { x: 0, y: 0, z: 0, pitch: 0, roll: 0 };
  const jolt = (kind, k, x = 0, z = 0) => { if (g.calm || !on) return; jolts.push({ kind, k, x, z, at: performance.now(), s: Math.random() < 0.5 ? -1 : 1 }); if (jolts.length > 4) jolts.shift(); };
  function swing() {
    if (!jolts.length) return null; const n = performance.now(); sway.x = sway.y = sway.z = sway.pitch = sway.roll = 0;
    for (let i = jolts.length - 1; i >= 0; i -= 1) { const j = jolts[i], t = (n - j.at) / 1000; if (t >= (j.kind ? QUAKE : KICK)) { jolts.splice(i, 1); continue; }
      if (!j.kind) { const e = Math.min(1, t / 0.035) * (1 - t / KICK) ** 3 * j.k; sway.x += j.x * 0.11 * e; sway.z += j.z * 0.11 * e; sway.pitch += 0.011 * e; }
      else { const e = (1 - t / QUAKE) ** 2 * j.k, w = Math.sin(t * 52); sway.y += w * 0.05 * e; sway.pitch += w * 0.006 * e; sway.roll += j.s * Math.sin(t * 38) * 0.012 * e; } }
    const c = (v, m) => Math.max(-m, Math.min(m, v)); sway.x = c(sway.x, 0.14); sway.z = c(sway.z, 0.14); sway.y = c(sway.y, 0.08); sway.pitch = c(sway.pitch, 0.016); sway.roll = c(sway.roll, 0.018); return sway;
  }
  function splash(x, y, z, k) { g.soak?.(x, z, k ? 1 : 0.8); for (let i = 0; i < (k ? 24 : 14) && bits.length < 160; i += 1) { const a = Math.random() * TAU, u = 0.7 + Math.random() * (k ? 2.6 : 1.7); bits.push({ x, y, z, vx: Math.cos(a) * u, vy: 2.4 + Math.random() * (k ? 3.6 : 2.4), vz: Math.sin(a) * u, t: 0, s: 0.07 + Math.random() * 0.11 }); } wave(x, z, k ? 3.4 : 2.6); bus.hear(x, z, () => sound.sea('splash', k), 90); }
  const wave = (x, z, s) => { if (waves.length < RN) waves.push({ x, z, s, t: 0 }); };
  function water3(dt) {
    n = 0; for (let i = shots.length - 1; i >= 0; i -= 1) { const s = shots[i]; s.t += dt; const T = flight(s.r); for (let j = 0; j < 26; j += 1) { const u = (s.t - j * 0.014) / T; if (u < 0 || u > s.u) continue; bead(s.x + (s.lx - s.x) * u / s.u, waterY + arcY(s.r, u) + (s.y - SEA.MUZZLE) * (1 - u), s.z + (s.lz - s.z) * u / s.u, 0.17 - j * 0.0045, j % 3 ? WET : PALE); } if (!s.done && s.t >= T * s.u) { s.done = true; splash(s.lx, waterY + Math.max(0.05, arcY(s.r, s.u)), s.lz, 0); } if (s.t > T * s.u + 0.4) shots.splice(i, 1); }
    for (let i = bits.length - 1; i >= 0; i -= 1) { const q = bits[i]; q.t += dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.t > 1.4 || q.y < waterY - 0.1) { bits.splice(i, 1); continue; } bead(q.x, q.y, q.z, q.s * (1 - q.t / 1.6), WET); }
    if (waves.length || rings.count) { let k = 0; for (let i = waves.length - 1; i >= 0; i -= 1) { const q = waves[i]; q.t += dt / 1.6; if (q.t >= 1) { waves.splice(i, 1); continue; } const s = q.s * (0.25 + 0.75 * Math.sqrt(q.t)); dummy.position.set(q.x, waterY + 0.045, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s); dummy.updateMatrix(); rings.setMatrixAt(k, dummy.matrix); rings.setColorAt(k, tone.setScalar((1 - q.t) ** 1.3)); k += 1; } rings.count = k; rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true; }
  }
  /** 보는 높이가 곧 거리: 아래를 보면 가까이, 위를 보면 멀리 */
  const reach = () => SEA.NEAR + (SEA.REACH - SEA.NEAR) * cl((player.pitch + 0.5) / 0.62), muzzle = (t, k) => deckOf(show(S(t)), Math.sign(POSTS[k][0]) * 2, POSTS[k][1] - 0.35), ready = (k) => clock() >= loadAt[k], dazed = (t) => S(t)?.stun > clock();
  function sight() {
    const ok = on && (post === 1 || post === 2) && card.st !== 'sail'; spot.visible = ok; if (!ok) return; const b = show(S(team)), y = aimed(b, post, player.yaw), r = reach(), [x, z] = muzzle(team, post), ux = -Math.sin(y), uz = -Math.cos(y), go = card.st === 'fight' && ready(post) && !dazed(team), c = go ? GO : DIM; hulls[team].aim[post] = [y - b.d, r];
    for (let i = 1; i < 16; i += 1) { const u = i / 16; bead(x + ux * r * u, waterY + arcY(r, u), z + uz * r * u, 0.055 + 0.03 * u, c); } spot.position.set(x + ux * r, waterY + 0.08, z + uz * r); spot.material.color.copy(c); spot.scale.setScalar(1 + (calm ? 0 : Math.sin(now * 3) * 0.06));
  }

  // ───────── 할 일 ─────────
  function take(k) { if (!on || post >= 0 || clock() - asked < 300) return; asked = clock(); last = null; const [x, z] = POSTS[k]; if (Math.hypot(D.x - x, D.z - z) > 1.9) return; send('post', { k }); }
  function let_() { if (post < 0 || clock() - asked < 300) return false; asked = clock(); if (post === 0) { S(team).a = S(team).s = 0; inp = ''; } send('post', { k: -1 }); return true; }
  function act() {
    if (!on || dazed(team)) return; const n = clock(); if (post === 1 || post === 2) { if (card.st !== 'fight') { if (n - bumpAt > 2500) { bumpAt = n; toast('전투가 시작되면 쏠 수 있어요', 2000); } return; } if (!ready(post)) return; loadAt[post] = n + SEA.LOAD + 60; send('fire', { d: +wrap(aimed(show(S(team)), post, player.yaw)).toFixed(3), r: +reach().toFixed(1) }); setTimeout(() => { if (on && (post === 1 || post === 2)) sound.sea('load'); }, SEA.LOAD); }
    else if (post >= 3 && card.st === 'fight') { if (n < scoopAt) return; if (water <= 0) { if (n - bumpAt > 4000) { bumpAt = n; toast('배에 찬 물이 없어요', 1800); } return; } scoopAt = n + SEA.SCOOP + 40; send('bail'); scoopFx(team, post); }
  }
  function scoopFx(t, k) { sound.sea('scoop'); const s = POSTS[k][0] < 0 ? -1 : 1, b = show(S(t)), [x, z] = deckOf(b, s * W * 0.85, POSTS[k][1]), [ox, oz] = deckOf(b, s * (W + 1), POSTS[k][1]); for (let i = 0; i < 9 && bits.length < 160; i += 1) { const u = 0.7 + Math.random() * 0.7; bits.push({ x, y: waterY + DECK + 0.8, z, vx: (ox - x) * u * 1.6, vy: 1.6 + Math.random(), vz: (oz - z) * u * 1.6, t: 0, s: 0.05 + Math.random() * 0.06 }); } setTimeout(() => wave(ox, oz, 0.9), 450); }

  // ───────── 타고 내리기 ─────────
  function aboard() { on = true; post = -1; last = null; [D.x, D.z] = onBoard((me % 3 - 1) * 0.9, (me % 4) * 0.7 + 2.2); px = D.x; pz = D.z; lvx = lvz = 0; inp = ''; loadAt = [0, 0, 0]; g.handsOff(); seat(); player.y = deckY(team); player.vy = 0; g.face(S(team).d); g.zoom(11); pop.classList.remove('on'); sound.boat('board'); toast(`⛵ ${TEAMS[team]}의 배에 탔어요. 자리에 다가가 E로 맡고, X로 놓아요`, 6500); }
  function ashore(say) { if (!on) return; on = false; post = -1; last = null; spot.visible = zone.visible = false; g.marks.got('sea', null); const [x, z] = shoreOf(me < 0 ? 0 : me); player.x = x; player.z = z; player.y = g.groundAt(x, z); player.vy = 0; g.settled(); if (say) toast(say, 4200); }
  const seat = () => { [player.x, player.z] = deckOf(show(S(team)), D.x, D.z); };

  // ───────── 소식 ─────────
  const nameOf = (id) => (id === me ? '나' : g.nameOf(id)), left = () => Math.max(0, (card.left - (clock() - stamp)) / 1000);
  function hear(m, id) {
    me = id; if (m.no) { asked = 0; toast({ busy: '지금 전투가 한창이에요. 끝나면 할 수 있어요', far: '게임장 깃발 안에서 할 수 있어요', full: '자리가 가득 찼어요', few: '두 팀에 한 명씩은 있어야 시작할 수 있어요', role: m.role || '지금은 할 수 없는 일이에요', taken: '다른 사람이 맡고 있어요', stun: '흠뻑 젖어서 잠시 쉬어요', slow: '조금 천천히 해 주세요' }[m.no] || '지금은 할 수 없어요', 3200); return; }
    if (m.st === 'b') { put(m.b); return; } if (m.st === 'w') { water = m.w; return; }
    if (m.st === 'fire') { const o = S(m.team); if (!o) return; const [x, z] = muzzle(m.team, m.k), ux = -Math.sin(m.y), uz = -Math.cos(m.y); shots.push({ x, z, y: SEA.MUZZLE, r: m.r, u: Math.max(0.02, m.u), lx: m.x + ux * m.r * m.u, lz: m.z + uz * m.r * m.u, t: 0 }); if (hulls) { hulls[m.team].aim[m.k] = [m.y - show(o).d, m.r]; hulls[m.team].kick[m.k] = 1; } if (m.team === team) jolt(0, m.k === post ? 1 : 0.35, -ux, -uz); bus.hear(x, z, () => sound.sea('fire'), 90); return; }
    if (m.st === 'hit') { if (m.n) hits = m.n; const mine = on && m.team === team; splash(m.x, waterY + 0.9, m.z, 1); if (mine) jolt(1, m.soak ? 1.4 : m.h === 2 ? 1 : 0.4); if (m.soak) { bus.hear(m.x, m.z, () => sound.sea('soak'), 140); if (on) toast(mine ? '💦 우리 배가 흠뻑 젖었어요! 잠시 쉬어요' : '💦 상대 배를 흠뻑 적셨어요!', 3200); } else if (!mine && on && m.id === me) { sound.sea('good'); toast(m.h === 2 ? `명중! ${SEA.WIN}발 중 ${m.n[team]}발` : '스쳤어요. 배에 바로 맞혀야 한 발이에요', 1400); } return; }
    if (m.st === 'scoop') { if (m.id !== me) { const q = card.l.find((l) => l[0] === m.id); if (q && q[2] >= 3 && S(q[1])) scoopFx(q[1], q[2]); } return; }
    if (m.st === 'slow') { toast('너무 멀어져서 배가 느려졌어요. 상대 쪽으로 돌아가요', 3600); return; } if (m.st === 'out') { toast('게임장에서 멀어져서 빠졌어요', 3000); return; } if (m.st === 'late') { toast('시작하지 않아서 모임을 마쳤어요', 3000); return; }
    if (m.st === 'end') { const was = team, f = on; if (f) { ashore(); result(m, was); } return; }
    const was = card.st, before = card; card = m.l ? m : { ...m, l: [] }; if (on && m.in?.[team] && before.st === 'sail' && !before.in?.[team]) sound.sea('good'); hits = m.n || [0, 0]; stamp = clock(); if (m.b) { if (!hulls) hulls = [build(0), build(1)]; if (was === 'free' || was === 'join' || !boats.length) boats = []; put(m.b); gone = 0; } const mine = mineOf();
    if (playing()) { keep = new Map(m.l.map((q) => [q[0], q[1]])); if (mine) { team = mine[1]; if (!on) aboard(); if (post !== mine[2]) { const had = post; post = mine[2]; asked = 0; last = null; inp = ''; held = false; if (post >= 0) { [D.x, D.z] = POSTS[post]; sound.wood('place'); if (post === 1 || post === 2) { g.face(show(S(team)).d + (post === 1 ? PI / 2 : -PI / 2)); g.zoom(0); } else g.zoom(post === 0 ? 15 : 9); } else if (had >= 0) { sound.wood('nut'); g.zoom(11); } } } else if (on) ashore('해상전투를 그만두었어요'); }
    else { if (on) ashore('해상전투가 끝났어요'); if (boats.length) gone = clock() + 1200; }
    if (m.st === 'join' && was === 'free') { if (me !== m.host) toast('💦 쉼터 남쪽 바닷가에서 해상전투가 열렸어요', 4800); } if (m.st === 'join' && mine && !before.l.some((q) => q[0] === me)) { sound.sea('good'); toast(m.host === me ? '💦 해상전투를 열었어요. 사람이 모이면 E를 눌러 시작해요' : `💦 ${TEAMS[mine[1]]}이에요. 깃발 안에서 기다려 주세요`, 4800); } else if (m.st === 'join' && mine && before.l.find((q) => q[0] === me)?.[1] !== mine[1]) toast(`이제 ${TEAMS[mine[1]]}이에요`, 2600);
    if (m.st === 'ready' && was !== 'ready') count = 9; if (m.st === 'fight' && was !== 'fight' && on) { sound.sea('go'); toast(`💦 전투 시작! ${SEA.WIN}발을 먼저 맞히면 이겨요`, 3000); }
  }

  // ───────── 결과 ─────────
  const hud = document.getElementById('seaHud'), big = document.createElement('b'), small = document.createElement('span'), bar = document.createElement('i'), fill = document.createElement('u'), pop = document.getElementById('seaPop'); bar.append(fill); hud.append(big, small, bar); let told = '', timers = [], hits = [0, 0];
  function result(m, mine) {
    for (const q of timers) clearTimeout(q); timers = []; const el = (t, s, c) => { const e = document.createElement(t); e.textContent = s; if (c) e.className = c; return e; }, h = el('b', '결과를 세는 중…'), ol = document.createElement('ol'), p = el('p', ''), [a, b] = m.b, row = (name, x, y, c = '') => { const li = document.createElement('li'); if (c) li.className = c; li.append(el('em', x), el('span', name), el('em', y)); return li; };
    const rows = [row('', TEAMS[0], TEAMS[1], 'team'), row('스친 물', `${a[1]}번`, `${b[1]}번`), row('상대를 흠뻑', `${a[2]}번`, `${b[2]}번`), row('명중', `${a[0]}발`, `${b[0]}발`, 'me')]; ol.append(rows[0]); pop.replaceChildren(h, ol, p); pop.classList.add('on');
    rows.slice(1).forEach((q, i) => timers.push(setTimeout(() => { ol.append(q); sound.sea('row', i + 1); }, 700 * (i + 1)))); timers.push(setTimeout(() => { h.textContent = m.win < 0 ? '무승부예요!' : `${TEAMS[m.win]} 승리!${m.gone ? ' (상대가 떠났어요)' : ''}`; const top = Math.max(a[0], b[0]), l = m.gone ? [] : [top >= SEA.WIN ? `${Math.floor(m.took / 60) ? `${Math.floor(m.took / 60)}분 ` : ''}${m.took % 60}초 만에 ${SEA.WIN}발을 먼저 맞혔어요` : m.win < 0 ? '3분 동안 똑같이 맞혔어요' : '3분 동안 더 많이 맞혔어요']; if (m.ace >= 0) l.push(`💦 가장 많이 맞힌 사람: ${nameOf(m.ace)} (${m.an[0]}발)`); if (m.pail >= 0) l.push(`🪣 물을 가장 많이 퍼낸 사람: ${nameOf(m.pail)} (${m.pn}번)`); p.textContent = l.join('\n'); sound.sea(m.win === mine || m.win < 0 ? 'win' : 'lose'); g.party(); }, 700 * rows.length + 300), setTimeout(() => pop.classList.remove('on'), 18000));
  }
  const say = (a, b, w = -1, c = false) => { const k = `${a}|${b}|${w}|${c}`; if (hud.hidden) hud.hidden = false; if (k === told) return; told = k; big.textContent = a; small.textContent = b; hud.classList.toggle('count', c); bar.hidden = w < 0; fill.style.width = `${cl(w, 0, 100)}%`; bar.classList.toggle('full', w >= 70); };
  function board() {
    if (on || mineOf()) sound.readyBand?.(); sound.band?.(!on ? 0 : card.st === 'ready' ? 1 : card.st !== 'fight' ? 0 : Math.max(...hits) >= SEA.WIN - 2 || left() <= 30 ? 3 : 2); // 막판: 6발을 맞혔거나 30초 남았을 때
    const s = Math.ceil(left()), n = [0, 1].map((t) => card.l.filter((q) => q[1] === t).length); if (card.st === 'join' && mineOf()) say('해상전투 모집', `${TEAMS[0]} ${n[0]}명 · ${TEAMS[1]} ${n[1]}명`); else if (!on) { if (!hud.hidden) { hud.hidden = true; told = ''; } }
    else if (card.st === 'sail') say(card.in?.[team] ? '도착했어요' : `${s}초`, card.in?.[team] ? '상대 배를 기다려요' : '우리 팀 색 고리까지 배를 몰아요'); else if (card.st === 'ready') { const k = Math.max(1, Math.min(5, s)); say(`${k}`, '곧 시작해요', -1, true); if (k < count) { count = k; sound.sea('count'); } }
    else say(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, dazed(team) ? `우리 ${hits[team]}발 · 상대 ${hits[1 - team]}발 · 흠뻑 젖어서 쉬어요` : `우리 ${hits[team]}발 · 상대 ${hits[1 - team]}발 · 찬 물 ${Math.round(water)}%`, water);
  }

  // ───────── 고르기 ─────────
  const near = () => Math.hypot(player.x - SEA.x, player.z - SEA.z) < SEA.R - 0.5, close = () => !on && near(), RULE = `3분 안에 ${SEA.WIN}발을 먼저 맞히면 이겨요`;
  const join = () => { if (!MULTI) { toast('함께하기에서 두 명 이상 모이면 할 수 있어요', 3600); return; } if (clock() - asked < 800) return; asked = clock(); send('join'); };
  const pick = () => g.openMenu({ title: '팀 바꾸기', note: '고르면 다른 팀으로 옮겨요', opts: card.l.map(([id, t]) => [t ? '🟦' : '🟥', `${nameOf(id)} · ${TEAMS[t]}`, () => send('team', { id, k: 1 - t })]), ok: () => card.st === 'join' && card.host === me && near() });
  function menu() {
    const title = '💦 해상전투', mine = mineOf(); if (!MULTI) return { title, note: RULE, opts: [['💦', '함께하기에서 할 수 있어요 (2~10명)', join]] }; if (playing()) return { title, note: '지금 전투가 한창이에요', opts: [['👀', '바다를 보며 구경하기', () => g.face(PI)]] }; if (!mine) return { title, note: RULE, opts: [['💦', card.st === 'join' ? `함께하기 (${card.l.length}명이 모였어요)` : '해상전투 열기', join]] };
    return { title, note: card.host === me ? '내가 방장이에요' : `방장: ${nameOf(card.host)}`, opts: [...(card.host === me ? [['🏁', '전투 시작하기', () => send('go')], ['🔁', '팀 바꾸기', () => setTimeout(pick)]] : []), ['🍃', '그만두기', () => send('quit')]] };
  }
  /** 갑판에서 손이 닿는 자리 */
  const reachable = () => { let best = -1, low = 1.45; POSTS.forEach(([x, z], k) => { const d = Math.hypot(D.x - x, D.z - z); if (d < low) { low = d; best = k; } }); return best; }, holder = (k) => card.l.find((q) => q[1] === team && q[2] === k)?.[0];
  function target() {
    if (post >= 0) return { label: null, menu: () => ({ quick: let_, opts: [] }) }; const k = reachable(), h = k < 0 ? undefined : holder(k); if (k >= 0 && h === undefined) return { label: `E · ${NAMES[k]} 맡기`, menu: () => ({ quick: () => take(k), opts: [] }) };
    return { label: h !== undefined ? `${NAMES[k]} · ${nameOf(h)}` : null, menu: () => ({ title: '💦 해상전투', note: '', opts: [['🌊', '계속하기', () => {}], ['🍃', '그만두고 돌아가기', () => send('quit')]] }) };
  }
  const HELP = [[['WASD', '갑판 걷기'], ['E', '자리 맡기 · 그만두기']], [['W', '앞으로'], ['S', '멈춤 · 뒤로'], ['A D', '방향'], ['X', '운전대 놓기']], [['마우스', '방향 · 거리'], ['클릭', '물대포 쏘기'], ['X', '자리 놓기']], [['클릭', '물 퍼내기 (누르고 있기)'], ['X', '자리 놓기']]];

  // ───────── 움직임 ─────────
  //  갑판에서 비켜 가는 것 [x, z, 반지름]: 물대포 받침, 물통, 깃대
  const THINGS = [[-2, POSTS[1][1] - 0.35, 0.36], [2, POSTS[1][1] - 0.35, 0.36], ...POSTS.slice(3).map(([x, z]) => [x * 1.4, z + 0.5, 0.27]), [1.5, L - 0.5, 0.07]];
  let last = null, px = 0, pz = 0, lvx = 0, lvz = 0; const walkTo = (x, z) => { [x, z] = onBoard(x, z); for (const [a, c, r] of THINGS) { const u = x - a, w = z - c, d = Math.hypot(u, w) || 0.01, m = r + 0.24; if (d < m) { x = a + u / d * m; z = c + w / d * m; } } [x, z] = onBoard(x, z); const ox = 0.31 + 0.24 - Math.abs(x), oz = 0.14 + 0.24 - Math.abs(z - HZ); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(x || 1) * ox; else z += Math.sign(z - HZ || 1) * oz; } return [x, z]; };
  //  배끼리, 또는 유람선과 맞닿는 순간 한 번 쿵. 닿아 있는 동안에는 되풀이하지 않는다
  const hitAt = [0, 0, 0]; function knock(liner) {
    if (!playing() || boats.length < 2) return; const [A, B] = boats, h = [hullOf(A), hullOf(B)], n = clock(), v = (b) => [-Math.sin(b.d) * b.v, -Math.cos(b.d) * b.v];
    [[h[0], h[1], v(A), v(B)], [h[0], liner, v(A), [0, 0]], [h[1], liner, v(B), [0, 0]]].forEach(([p, q, a, b], i) => { if (!bump(p, q, 0.3)) return; const fresh = n - hitAt[i] > 1500; hitAt[i] = n; if (!fresh) return; const k = cl(Math.hypot(a[0] - b[0], a[1] - b[1]) / 9), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; bus.hear(x, z, () => sound.sea('bump', k), 60); if (on && (i === 0 || i - 1 === team)) g.shake(0.06 + k * 0.1); });
  }
  let armed = false;
  function flow(dt) {
    if (!boats.length) return; const s = g.ship(), far = [hull(s.x, s.z, s.dir, LINER), ...g.parked().map((q) => hull(q.x, q.z, q.dir, ROWER))]; boats.forEach((b, i) => { const o = boats[1 - i]; if (b.stun && b.stun < clock()) b.stun = 0; if (playing()) move(b, dt, sea, o ? [...far, hullOf(o)] : far); const k = Math.exp(-dt / 0.28); b.ex *= k; b.ez *= k; b.ed *= k; }); knock(far[0]);
  }
  let flowed = 0; const flowOnce = () => { const n = bus.frame || clock(); if (flowed === n) return; const dt = flowed ? Math.min(2, (n - flowed) / 1000) : 0; flowed = n; flow(dt); };
  /** 배에 타고 있을 때의 한 걸음. ahead·side: 누른 방향, wx·wz: 걷는 빠르기 */
  function step(dt, ahead, side, wx, wz) {
    const b = S(team), was = b.d + b.ed; flowOnce(); if (post === 0) { const a = Math.abs(ahead) > 0.3 ? Math.sign(ahead) : 0, s = Math.abs(side) > 0.3 ? Math.sign(side) : 0, k = `${a},${s}`; b.a = a; b.s = s; if (k !== inp) { inp = k; send('in', { v: [a, s] }); } }
    if (post === 1 || post === 2) player.yaw += wrap(aimed(show(b), post, player.yaw) - player.yaw); else g.turnBy(b.d + b.ed - was); // 물대포가 도는 만큼만 볼 수 있고, 물대포를 잡으면 보는 방향이 배를 따라 돌지 않는다
    if (post >= 0) [D.x, D.z] = POSTS[post]; else { const q = show(b), c = Math.cos(q.d), s = Math.sin(q.d); [D.x, D.z] = walkTo(D.x + (wx * c - wz * s) * dt, D.z + (wx * s + wz * c) * dt); }
    if (dt > 0) { const k = 1 - Math.exp(-dt / 0.05); lvx += ((D.x - px) / dt - lvx) * k; lvz += ((D.z - pz) / dt - lvz) * k; px = D.x; pz = D.z; } seat(); if (held || g.space()) act();
  }
  function update(dt, t) {
    now = t; flowOnce(); const c = camera.position; if (!armed && MULTI && sound.readyBattle && (on || boats.length || Math.hypot(SEA.x - c.x, SEA.z - c.z) < 40)) armed = sound.readyBattle(); if (on) sound.deck?.(); yard.visible = Math.hypot(SEA.x - c.x, SEA.z - c.z) < g.far() + 14; sign.color.copy(g.tint()); if (gone && clock() > gone && !playing()) { gone = 0; boats = []; shots.length = 0; if (hulls) for (const h of hulls) h.root.visible = false; }
    water3(dt); sight(); if (hulls && boats.length) for (const h of hulls) {
      const b = S(h.t), q = show(b), v = Math.abs(b.v), far = Math.hypot(q.x - c.x, q.z - c.z); h.root.visible = far < g.far() + 8; h.root.position.set(q.x, waterY + bob(t, h.t), q.z); h.root.rotation.y = q.d; const wet = on && h.t === team ? water : 0, k = calm ? 0.25 : 1; h.tilt.rotation.set((Math.sin(t * 1.1 + h.t) * 0.012 + v * 0.004) * k, 0, (Math.sin(t * 0.9 + h.t * 2) * 0.018 - b.w * v * 0.012) * k); h.wheel.rotation.z += (b.w * 3 - h.wheel.rotation.z) * (1 - Math.exp(-dt * 6)); h.flag.rotation.y = calm ? 0 : Math.sin(t * 2.3 + h.t) * 0.25; h.pool.visible = wet > 0.5; h.pool.material.opacity = 0.25 + wet * 0.004; h.pool.position.y = DECK + 0.02 + wet / 100 * 0.24;
      h.guns.forEach((m, i) => { const a = h.aim[i + 1], ty = a ? a[0] : i ? -PI / 2 : PI / 2, tx = a ? 0.18 + 0.5 * (a[1] / SEA.REACH) : 0.4; h.kick[i + 1] *= Math.exp(-dt * 6); m.rotation.y += wrap(ty - m.rotation.y) * (1 - Math.exp(-dt * 12)); m.rotation.x += (tx - m.rotation.x) * (1 - Math.exp(-dt * 10)); m.scale.set(1.35, 1.35, 1.35 - h.kick[i + 1] * 0.3); }); for (const m of [h.pool]) m.material.color.set(0x8fd0ea).multiply(g.tint());
      b.wakeAt = (b.wakeAt || 0) - dt * (0.6 + v * 0.35); if (v > 0.6 && far < 90 && b.wakeAt < 0) { b.wakeAt = 0.55; wave(...deckOf(q, 0, L), 2.6); } if (v > 0.6 && far < 30) sound.wake?.(cl(v / 9) * (on && h.t === team ? 0.8 : 1 - far / 30));
      if (dazed(h.t) && Math.random() < dt * 14 && bits.length < 160) { const [x, z] = deckOf(q, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 12); bits.push({ x, y: waterY + 1.6 + Math.random(), z, vx: 0, vy: 0.6, vz: 0, t: 0, s: 0.07 }); }
    }
    drops.count = n; if (n) { drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true; } zone.visible = on && card.st === 'sail' && !card.in?.[team]; if (zone.visible) { const [x, z] = SEA.ZONE[team]; zone.position.set(x, waterY + 0.07, z); zone.material.color.set(COLOR[team]); }
    //  상대 배(이동 중에는 우리 자리)가 어느 쪽인지 늘 보여 준다
    const m = !on ? null : card.st === 'sail' ? (card.in?.[team] ? null : [...SEA.ZONE[team], '우리 자리', CSS[team]]) : S(1 - team) && Math.hypot(S(1 - team).x - S(team).x, S(1 - team).z - S(team).z) > 22 ? [show(S(1 - team)).x, show(S(1 - team)).z, '상대 배', CSS[1 - team]] : null; g.marks.point('sea', m); board();
  }

  // ───────── 함께하기 ─────────
  const crew = {
    hear, has: (id) => boats.length > 0 && keep.has(id), dirOf: (id) => { const b = S(keep.get(id)); return b ? b.d + b.ed : 0; },
    spot(id, q) { flowOnce(); const t = keep.get(id), [x, z] = deckOf(show(S(t)), q.x, q.z); return [x, deckY(t), z]; },
    palOf(id, q) { flowOnce(); const t = keep.get(id), [a, c] = onBoard(q.x + 0.5, q.z + 0.45), [x, z] = deckOf(show(S(t)), a, c); return [x, deckY(t) - 0.02, z]; },
    /** 보낼 것이 있으면 돌려준다: 갑판에서의 내 자리 */
    report(at, f, h) { const still = Math.hypot(lvx, lvz) < 0.12, lh = wrap(h - S(team).d), a = last, s = a ? (at - a.at) / 1000 : 0, go = !a || f !== a.f || (at - a.at >= 250 && (Math.hypot(a.x + a.vx * Math.min(AHEAD, s) - D.x, a.z + a.vz * Math.min(AHEAD, s) - D.z) > 0.2 || (still && (a.vx || a.vz)) || (still && s > 0.8 && Math.abs(wrap(a.lh - lh)) > 0.5))); if (!go) return null; const v = still ? [0, 0] : [r2(lvx), r2(lvz)]; last = { at, f, x: D.x, z: D.z, vx: v[0], vz: v[1], lh }; return { h: r2(wrap(h)), s: [r2(D.x), r2(D.z), ...v] }; },
    lost() { const w = on; ashore(w ? '연결이 끊겨서 게임장으로 왔어요. 1분 안에 이어지면 다시 타요' : ''); card = { st: 'free', l: [] }; boats = []; keep = new Map(); shots.length = 0; if (hulls) for (const h of hulls) h.root.visible = false; },
  };
  return {
    get hulls() { return boats.length ? boats.map((b, i) => ({ ...hullOf(show(b)), id: `sea${i}`, vx: -Math.sin(b.d) * b.v, vz: -Math.cos(b.d) * b.v })) : NONE; },
    crew, hear, close, get sway() { return swing(); }, menu, target, step, update, take, act, HELP, at: { x: SEA.x, z: SEA.z }, D, get on() { return on; }, get post() { return post; }, get deck() { return deckY(team); }, get st() { return card.st; }, get card() { return card; }, get water() { return water; }, get boats() { return boats.map(show); }, get team() { return team; }, get dry() { const [x, z] = shoreOf(me < 0 ? 0 : me); return { x, z }; },
    help: () => (!on ? null : HELP[post < 0 ? 0 : post === 0 ? 1 : post < 3 ? 2 : 3]), press(v) { held = v && on; if (held) act(); }, get facing() { return post === 0 ? show(S(team)).d + PI : null; },
    /** 배 위에서만 쓰는 키. 다룬 키면 참 */
    key(code) { if (code === 'KeyX' || (code === 'KeyE' && post >= 0)) { let_(); return true; } if (code === 'Space') return true; return ['KeyT', 'KeyC', 'KeyK', 'KeyR', 'KeyN', 'KeyL'].includes(code); },
    palSeat() { const [a, c] = onBoard(D.x + 0.5, D.z + 0.45), [x, z] = deckOf(show(S(team)), a, c); return { x, z, y: deckY(team) - 0.02 }; }, marks: () => (playing() || boats.length ? boats.map((b, t) => ({ ...show(b), t })) : []),
  };
}
