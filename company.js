// 다른 사람 곁의 것들: 함께 걷는 몽실이, 텐트, 자세 표시, 하늘 보며 누운 모습. 함께하기에서만 만든다.
import * as THREE from './vendor/three.module.min.js';
import { POSE } from './shared.js?v=216'; import { FLOAT } from './laws.js?v=216';
const ICON = { [POSE.lie]: '✨', [POSE.cook]: '🍳', [POSE.play]: '🎶', [POSE.seek]: '🙈', [POSE.craft]: '🔨', [POSE.bed]: '💤' }, W = 1.0;
export function createCompany(g) {
  const { scene, player, calm } = g, dummy = new THREE.Object3D(), flatGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), icons = {};
  const board = (map) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(map, { sway: 0 }), 1); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const put = (m, x, y, z, w, h) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, h, 1); dummy.updateMatrix(); m.setMatrixAt(0, dummy.matrix); m.instanceMatrix.needsUpdate = true; };
  const kill = (m) => { if (!m) return; if (m.free) { m.free(); return; } scene.remove(m); m.material.dispose(); m.dispose?.(); };
  function add(q) { q.co = { pal: null, tent: null, lying: null, icon: null, iconOf: 0 }; }
  /** 서버가 알려 준 이 사람의 텐트와 친구 */
  function got(q, m) {
    const c = q.co, T = m?.tent, P = m?.pal; const same = c.tent && T && c.tent.x === T.x && c.tent.z === T.z; if (!same) { dropTent(c); if (T) c.tent = { ...T, m: null, ob: null, tag: null }; }
    if (!P) { kill(c.pal?.m); g.drop(c.pal?.tag); c.pal = null; } else if (!c.pal || c.pal.c !== P.c) { kill(c.pal?.m); g.drop(c.pal?.tag); c.pal = { ...P, m: board(null), x: q.x, z: q.z, hop: 0, flip: 0, tag: P.n && !g.shy() ? g.tag(P.n) : null }; c.pal.m.material.transparent = true; } else { c.pal.b = P.b; if (c.pal.n !== P.n) { g.drop(c.pal.tag); c.pal.tag = P.n && !g.shy() ? g.tag(P.n) : null; } Object.assign(c.pal, P); }
  }
  //  주인 팻말: 텐트 꼭대기나 지붕이 아니라 문 위 눈높이에, 카메라 쪽으로 조금 나와서 뜬다. 가까이(22m) 갔을 때만
  const SEE = 22, homes = new Map(), signOf = (q) => g.tag(`⛺ ${q.name === '다른 사람' ? '다른 사람의' : `${q.name} 님의`} 텐트`, false, true);
  function hang(s, x, y, z, out) { const cam = g.camera.position, a = cam.x - x, b = cam.z - z, d = Math.hypot(a, b) || 1, k = Math.min(out, d * 0.4) / d; if (Math.hypot(player.x - x, player.z - z) < SEE && !g.away()) g.place(s, x + a * k, y, z + b * k, 0.42); else s.visible = false; }
  function signs(folk, plates) {
    for (const q of folk) { const T = q.co?.tent; if (T?.tag && T.m?.visible) { hang(T.tag, T.x, g.groundAt(T.x, T.z) + 2.8, T.z, 0.8); T.tag.material.depthTest = Math.hypot(player.x - T.x, player.z - T.z) > 9; } } // 가까우면 나뭇잎에 가려도 보인다
    const now = new Set(); for (const p of plates) { now.add(p.id); let H = homes.get(p.id); if (!H || H.text !== p.text) { g.drop(H?.s); homes.set(p.id, H = { text: p.text, s: g.tag(p.text, false, true) }); } hang(H.s, p.x, g.groundAt(p.x, p.z) + 2.75, p.z, 0.4); }
    for (const [id, H] of homes) if (!now.has(id)) { g.drop(H.s); homes.delete(id); }
  }
  /** 이름을 가리거나 되돌릴 때 이름표를 다시 만든다 */
  function rename(q) { const c = q.co, T = c?.tent, P = c?.pal; if (T?.tag) { g.drop(T.tag); T.tag = signOf(q); } if (P) { g.drop(P.tag); P.tag = P.n && !g.shy() ? g.tag(P.n) : null; } }
  /** 거리 두기: 곁의 것까지 감춘다 */
  function hide(q) { const c = q.co, T = c?.tent; if (T) { if (T.ob) { g.dropObstacle(T.ob); T.ob = null; } if (T.m) T.m.visible = false; if (T.tag) T.tag.visible = false; } if (c?.pal) { c.pal.m.visible = false; if (c.pal.tag) c.pal.tag.visible = false; } if (c?.lying) c.lying.visible = false; if (c?.icon) c.icon.visible = false; }
  function dropTent(c) { if (!c.tent) return; kill(c.tent.m); g.drop(c.tent.tag); if (c.tent.ob) g.dropObstacle(c.tent.ob); c.tent = null; }
  function out(q) { const c = q.co; if (!c) return; kill(c.pal?.m); g.drop(c.pal?.tag); dropTent(c); if (c.lying) { scene.remove(c.lying); c.lying.material.dispose(); } if (c.icon) scene.remove(c.icon), c.icon.material.dispose(); q.co = null; }
  //  처음 텐트 자리는 모두 같으므로, 내 것이나 먼저 그린 것과 겹치면 하나만 보인다
  function tents(folk) { const used = [g.myTent()]; for (const q of folk) { const T = q.co?.tent; if (!T) continue; if (q.far) { hide(q); continue; } const clash = used.some((p) => p && Math.hypot(p.x - T.x, p.z - T.z) < 3.5); if (!clash) used.push(T);
    if (clash) { if (T.ob) { g.dropObstacle(T.ob); T.ob = null; } if (T.m) T.m.visible = false; if (T.tag) T.tag.visible = false; continue; } if (!T.m) { T.m = g.tents.make(); T.tag = signOf(q); } T.ob ||= g.addObstacle(T.x, T.z, 1.9); T.m.visible = true; const Q = T.m.q; if (Q.x !== T.x || Q.z !== T.z || Q.dir !== (T.d || 0)) T.m.set(T.x, T.z, T.d); } }
  function lie(q, x, y, z, h, map) { const c = q.co; if (!c.lying) { c.lying = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide })); scene.add(c.lying); } const m = c.lying; m.visible = true; m.material.map = map; m.material.color.copy(g.tint()); m.position.set(x, y + 0.1, z); m.scale.set(1.4, 1, 2.1); m.rotation.y = h; }
  function icon(k) { return icons[k] ||= g.tag(ICON[k], true).material.map; }
  function pals(q, x, y, z, a, on, t, dt, sat) {
    const c = q.co, p = c.pal; if (!p) return; const tex = on && g.skin(p.c, 'normal', p.w, p.b); p.m.visible = !!tex; if (!tex) { if (p.tag) p.tag.visible = false; if (!on) { p.x = x; p.z = z; } return; } let py, pose = 'normal';
    if (sat) { const f = g.palSeat(q.id); if (!f) { p.m.visible = false; if (p.tag) p.tag.visible = false; return; } [p.x, py, p.z] = f; pose = 'pet'; } else {
      const wx = x + Math.cos(a.h) * 1.5, wz = z - Math.sin(a.h) * 1.5, dry = g.groundAt(wx, wz) > g.waterY - 0.1 || (a.f >> 4) >= POSE.swim, gx = dry ? wx : x - Math.sin(a.h) * 1.1, gz = dry ? wz : z - Math.cos(a.h) * 1.1, d = Math.hypot(gx - p.x, gz - p.z); if (!(d < 14)) { p.x = gx; p.z = gz; } else if (d > (p.go ? 0.15 : 0.8)) { p.go = true; const s = Math.min(d, dt * Math.min(11, 0.8 + d * 2.6)); const vx = (gx - p.x) / d, vz = (gz - p.z) / d; p.x += vx * s; p.z += vz * s; p.hop += dt * 9; const yaw = g.camYaw(), side = vx * Math.cos(yaw) - vz * Math.sin(yaw); if (Math.abs(side) > 0.25) p.flip = side > 0 ? 1 : 0; pose = -(vx * Math.sin(yaw) + vz * Math.cos(yaw)) > 0.72 ? 'back' : 'walk'; } else { p.go = false; p.hop = 0; if ((t + q.id) % 3.6 < 0.14) pose = 'blink'; } py = g.groundAt(p.x, p.z); const up = g.waterY - g.size(p.c) * FLOAT.mong * 0.7, wade = py < up; p.m.renderOrder = wade ? -9 : 0; if (wade) { py = up + (calm ? 0 : Math.sin(t * 1.35 + q.id) * 0.035); p.hop = 0; }
    }
    p.m.material.uniforms.uMap.value = g.skin(p.c, pose, p.w, p.b) || tex; p.m.material.uniforms.uFlip.value = p.flip; const s = g.size(p.c); put(p.m, p.x, py + Math.abs(Math.sin(p.hop)) * 0.24 * (calm ? 0.35 : 1) - 0.02, p.z, s * g.palRatio * W, s); if (p.tag) { if (Math.hypot(player.x - p.x, player.z - p.z) < 9) g.place(p.tag, p.x, py + s * 1.1, p.z, 0.2); else p.tag.visible = false; }
  }
  /** 자세 그림. 누운 모습이면 true를 돌려 서 있는 그림을 감춘다 */
  function pose(q, x, y, z, h, f, on, front) {
    const c = q.co, p = f >> 4, map = on && ICON[p] ? icon(p) : null; if (map) { c.icon ||= Object.assign(new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })), { renderOrder: 5 }); if (!c.icon.parent) scene.add(c.icon); if (c.icon.material.map !== map) { c.icon.material.map = map; c.icon.material.needsUpdate = true; } const k = map.image.width / map.image.height, u = calm ? 0 : Math.sin(performance.now() / 420 + q.id) * 0.05; c.icon.position.set(x + Math.cos(g.camYaw()) * 0.75, y + (p === POSE.lie ? 0.9 : 1.45) + u, z - Math.sin(g.camYaw()) * 0.75); c.icon.scale.set(0.42 * k, 0.42, 1); c.icon.visible = Math.hypot(player.x - x, player.z - z) < 40; } else if (c.icon) c.icon.visible = false;
    if (on && p === POSE.lie) { lie(q, x, y, z, h, front); return true; } if (c.lying) c.lying.visible = false; return false;
  }
  return { rename, hide, add, got, out, tents, signs, pals, pose };
}
