// 시네마틱 모드(주소의 ?film=1): 정해 둔 장면을 차례로 보여 준다. 사람과 탈것은 실제 조작키로 움직이고, 여기서는 시간·출발 자리·카메라만 정한다.
//  기록은 start.js가 만든 빈 상자에서만 읽고 쓰므로, 이 브라우저에 저장된 월드는 바뀌지 않는다.
//  주소: &shot=3 그 장면부터, &words=0 글씨 없이, &cut=1 장면 사이를 까맣게 끊기(촬영용), &sound=nature|music 한쪽 소리만
//  키: 1~9 장면 고르기, 스페이스 멈춤, H 글씨 끄기, Esc 나가기
import { GLIDE, VOLC, SNOW, GATE, ROPE } from './shared.js?v=199';
import { PATHS } from './lands.js?v=199';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), PI = Math.PI;
const page = new URL(location.href).searchParams;
export function createCinema(g) {
  const { player, keys, camera } = g, el = document.createElement('div'); el.id = 'film'; el.innerHTML = '<div class="veil"></div><p class="line"></p><div class="end"><b>느릿느릿 몽글월드</b><span>PC 브라우저에서 바로 시작해요</span></div>'; document.body.append(el); document.body.classList.add('film');
  const veil = el.querySelector('.veil'), line = el.querySelector('.line'), end = el.querySelector('.end'), cut = page.get('cut') === '1'; let words = page.get('words') !== '0', n = 0, u = 0, on = false, wait = 0, stop = false, road = null, face = {}, eye = [0, 9, 0], aim = [0, 0, 0], fov = 50, hide = false, loops = 0;
  const y = (x, z) => g.floor(x, z), press = (...c) => { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space']) if (!c.includes(k)) keys.delete(k); for (const k of c) keys.add(k); };
  const put = (x, z, yaw) => { player.x = x; player.z = z; player.y = y(x, z); player.vy = 0; player.yaw = yaw; player.pitch = 0; player.onGround = true; g.palTo(x + 1.2, z + 0.6); };
  /** 길을 따라간다: 앞쪽 몇 m를 바라보고 앞으로 */
  const along = (dt, look, ...with_) => { while (road.length > 1 && Math.hypot(road[0][0] - player.x, road[0][1] - player.z) < look) road.shift(); const [x, z] = road[0], want = Math.atan2(player.x - x, player.z - z), d = Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw)); player.yaw += d * (1 - Math.exp(-dt * 3.2)); press('KeyW', ...with_); };
  const from = (path, x, z) => { let k = 0; path.forEach((p, i) => { if (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(path[k][0] - x, path[k][1] - z)) k = i; }); return path.slice(k).map((p) => [...p]); };
  const clear = () => { press(); if (g.sitting()) g.sit(false); g.ship.quitDeck(); g.lift.quit(); g.glide.quit(); if (g.bike.on) g.bike.leave(true); if (g.sled.on) g.sled.leave(true); };
  /** 나를 따라가는 카메라: 진행 방향에서 본 [옆, 위, 앞] */
  const rel = (dir, [s, h, f], [x, y0, z] = [player.x, player.y, player.z]) => [x + Math.cos(dir) * s - Math.sin(dir) * f, y0 + h, z - Math.sin(dir) * s - Math.cos(dir) * f];
  const gx = -GATE.q.dz, gz = GATE.q.dx, sail = Math.atan2(-gx, -gz); // 여는 다리를 가로지르는 뱃길
  let base = null, look3 = null;
  /** 다음 바람 고리 쪽으로 튼다 */
  const steer = () => { const r = g.glide.rings.at(g.glide.rings.next), q = g.glide.q; let k = 0; if (r) { const w = Math.atan2(q.x - r[0], q.z - r[2]), d = Math.atan2(Math.sin(w - q.dir), Math.cos(w - q.dir)); k = d > 0.03 ? 1 : d < -0.03 ? -1 : 0; } press(...(k > 0 ? ['KeyA'] : k < 0 ? ['KeyD'] : [])); };
  const SHOTS = g.shots = [
    { id: 'sea', len: 6, day: 0.288, words: '느릿느릿,', far: 0.9, pre: 2.5, set() { hide = true; put(g.tower.front.x, g.tower.front.z, 0); }, cam(t) { const k = t / 6, a = 0.5 + PI + k * 0.4, r = mix(96, 46, ss(k * 0.9 + 0.05)); eye = [g.tower.x + Math.sin(a) * r, mix(0.6, 15, ss(k)), g.tower.z + Math.cos(a) * r]; aim = [g.tower.x, mix(12, 10, k), g.tower.z]; fov = 46; } },
    { id: 'walk', len: 5.5, day: 0.40, words: '몽실이와 꽃길을 걷고', pre: 2, set() { road = from(PATHS[0], 160, 55); put(...road[0], -PI / 2); }, step(dt) { along(dt, 3); }, cam(t) { eye = rel(player.yaw, [mix(-3.2, -2.2, t / 5.5), 1.5, mix(5.5, 4.2, t / 5.5)]); aim = [player.x, player.y + 1.35, player.z]; fov = 44; } },
    { id: 'bike', len: 5, day: 0.46, words: '단풍길을 달리고', pre: 2.4, set() { road = from(PATHS[3], 180, 92); put(...road[0], PI); g.bike.board(true); }, step(dt) { along(dt, 6, 'ShiftLeft'); }, cam(t) { eye = rel(g.bike.S.dir, [mix(3.4, 3.8, t / 5), mix(1.1, 1.9, t / 5), mix(4.4, 1.8, ss(t / 5))]); aim = [player.x, player.y + 1.1, player.z]; fov = 50; } },
    { id: 'cable', len: 5, day: 0.52, words: '숲 위를 건너', far: 0.6, pre: 2.2, set() { const a = ROPE.posts[0], b = ROPE.posts[2]; g.lift.film(mix(a.x, b.x, 0.16), mix(a.z, b.z, 0.16), Math.atan2(b.x - a.x, b.z - a.z)); }, cam(t) { const c = g.lift.pos[g.lift.cab]; eye = rel(c.d, [mix(-9, -6.5, t / 5), mix(3.2, 1.3, t / 5), mix(-6, 5, ss(t / 5))], [c.x, c.y, c.z]); aim = [c.x, c.y + 0.9, c.z]; fov = 48; } },
    { id: 'sled', len: 4.2, day: 0.42, words: '눈 언덕을 미끄러져', pre: 1.3, set() { const H = SNOW.hill; put(H.x, H.z - 1, PI); g.sled.board(true); }, step() { player.yaw = PI; press('KeyW'); }, cam(t) { const k = ss(t / 4.2); eye = rel(PI, [mix(1.8, 4.6, k), mix(2.5, 1.7, k), mix(-5.6, 1.2, k)]); aim = rel(PI, [0, mix(0.7, 1, k), mix(5, 0.4, k)]); fov = mix(60, 52, k); } },
    { id: 'leap', len: 3.6, day: 0.66, words: '화산에서 뛰어내려', far: 0.8, pre: 1.2, set() { put(-311.5, -196.4, GLIDE.dir); g.glide.take(); }, step() { if (g.glide.step === 'run') press('KeyW'); else steer(); }, cam(t) { const G = [GLIDE.x, GLIDE.y, GLIDE.z]; eye = rel(GLIDE.dir, [mix(7, 5, t / 3.6), mix(1.2, 4, t / 3.6), mix(9, 5, t / 3.6)], mix3(G, [player.x, player.y, player.z], 0.55 * ss(t / 3.6))); aim = [player.x, player.y + 2.6, player.z]; fov = 54; } },
    { id: 'ring', len: 7, day: 0.665, words: '바람 고리를 지나고', far: 0.8, pre: 0, keep: true, step: () => steer(), cam(t) { const d = g.glide.dir; eye = rel(d, [mix(3, -2.5, ss(t / 7)), mix(4.6, 4, t / 7), mix(-15, -13, t / 7)]); { const r = g.glide.rings.at(g.glide.rings.next), a = rel(d, [0, 2.6, 8]); if (r) { look3 = mix3(look3 || r, r, 0.03); aim = mix3(a, look3, 0.18); } else aim = a; } fov = 58; } },
    { id: 'gate', len: 7, day: 0.735, words: '노을빛 다리를 지나', far: 0.8, pre: 2.6, set() { Object.assign(g.ship.S, { x: GATE.x - gx * 46, z: GATE.z - gz * 46, dir: sail, v: 6, w: 0 }); g.ship.film(); }, step() { player.yaw = g.ship.S.dir; press('KeyW', 'ShiftLeft'); }, cam(t) { const k = ss(t / 7); eye = [GATE.x + gx * mix(26, 20, k) - gz * mix(17, 13, k), mix(1.6, 4.6, k), GATE.z + gz * mix(26, 20, k) + gx * mix(17, 13, k)]; aim = [mix(GATE.x, g.ship.S.x, 0.5 + 0.4 * k), mix(4, 3, k), mix(GATE.z, g.ship.S.z, 0.5 + 0.4 * k)]; fov = 50; } },
    { id: 'night', len: 9.5, day: 0.86, words: '별빛 아래 쉬어 가요', wordsTo: 4.2, end: 5, far: 0.3, pre: 2.2, set() { const F = g.fire; put(F.x + 1.6, F.z + 1.8, Math.atan2(1.6, 1.8)); g.sit(true); }, cam(t) { const F = g.fire, k = ss((t - 2.6) / 5); eye = [F.x + mix(-3.4, -4.4, t / 9.5), y(F.x, F.z) + mix(1.5, 2.2, t / 9.5), F.z + mix(5.4, 6.8, t / 9.5)]; aim = [F.x + 1.3, y(F.x, F.z) + mix(1.1, 7.5, k), F.z]; fov = mix(46, 56, k); } },
  ];
  const now = () => SHOTS[n];
  function load(k) { n = (k + SHOTS.length) % SHOTS.length; const s = now(); on = false; wait = s.keep ? 0 : (s.pre || 1); u = 0; if (!s.keep) { clear(); hide = false; road = null; } g.setDay(s.day); base = s.day; s.set?.(); if (s.keep) on = true; }
  const from0 = cl((Number(page.get('shot')) || 1) - 1, 0, SHOTS.length - 1);
  /** 장면 시작 전에 카메라를 미리 놓아, 가려진 동안 그 둘레가 준비되게 한다 */
  function before(dt) {
    if (!base) { let k = from0; if (SHOTS[k].keep) k -= 1; load(k); }
    if (stop) dt = 0; const s = now();
    if (!on) { wait -= dt; if (wait <= 0) { on = true; u = 0; } } else { u += dt; if (u >= s.len) { if (n === SHOTS.length - 1) { loops += 1; if (page.get('once') === '1') { stop = true; u = s.len; } else load(0); } else load(n + 1); } }
    g.setDay(base + (on ? u : 0) * 0.0006); const q = now(); q.step?.(dt); /* 방금 장면이 바뀌었으면 새 장면의 조작으로 */ const into = on ? u : -1, left = q.len - u, soft = SHOTS[(n + 1) % SHOTS.length].keep ? 0 : 0.45;
    veil.style.opacity = cut ? (on ? 0 : 1) : on ? Math.max(q.keep ? 0 : 1 - u / 0.6, soft && !stop ? 1 - left / soft : 0) : 1;
    const to = q.wordsTo || q.len - 0.35; line.textContent = q.words; line.style.opacity = words && into > 0 ? Math.min(cl((into - 0.35) / 0.5), cl((to - into) / 0.35)) : 0; end.style.opacity = words && q.end && into > 0 ? cl((into - q.end) / 0.9) : 0;
  }
  const V = new g.THREE.Vector3();
  /** 카메라를 놓는다. 주인공이 카메라 쪽으로 오는지에 따라 앞모습·뒷모습을 고른다 */
  function shoot(vx, vz) {
    now().cam(on ? u : 0); const floor = Math.max(y(eye[0], eye[2]), g.waterY) + 0.45; camera.position.set(eye[0], Math.max(eye[1], floor), eye[2]); camera.lookAt(...aim); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.getWorldDirection(V); const ride = g.lift.on || g.glide.on || g.ship.on, d = g.glide.on ? g.glide.dir : g.ship.on ? g.ship.S.dir : null, fx = d === null ? vx : -Math.sin(d), fz = d === null ? vz : -Math.cos(d), l = Math.hypot(fx, fz); face = {}; if (l > 0.3 && !g.lift.on) { const a = (fx * V.x + fz * V.z) / l, b = (-fx * V.z + fz * V.x) / l; face.look = a > 0.1 ? 'back' : 'front'; if (Math.abs(b) > 0.2) face.flip = b < 0 ? 1 : 0; } else if (!ride) face.look = 'front';
  }
  window.addEventListener('keydown', (e) => { e.stopImmediatePropagation(); g.start(); if (e.repeat) return; if (e.code === 'Escape') location.href = './'; else if (e.code === 'Space') { e.preventDefault(); stop = !stop; } else if (e.code === 'KeyH') words = !words; else if (/^Digit[1-9]$/.test(e.code)) { let k = +e.code.slice(5) - 1; if (SHOTS[k]) { while (SHOTS[k].keep) k -= 1; stop = false; load(k); } } }, true);
  for (const t of ['keyup', 'click', 'mousedown', 'contextmenu', 'wheel']) window.addEventListener(t, (e) => { if (t === 'click') g.start(); if (e.isTrusted) e.stopImmediatePropagation(); }, true);
  { const s = page.get('sound'); if (s === 'nature') g.volume({ all: 100, music: 0, fx: 100 }); if (s === 'music') g.volume({ all: 100, music: 100, fx: 0 }); } g.start();
  return { on: true, before, shoot, load, get far() { return now().far || 0; }, get hide() { return hide; }, get face() { return face; }, get still() { return stop; }, get yaw() { return camera.rotation.y; }, get at() { return [now().id, +u.toFixed(2), on]; }, SHOTS };
}
