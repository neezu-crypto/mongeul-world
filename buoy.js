import { seaEdge, MID, HALF } from './shared.js?v=208';
// 부표: 갈 수 있는 바다의 끝을 줄로 이어 보여 준다. 움직이지 않는 장식이라 서버와 주고받는 것은 없다.
import * as THREE from './vendor/three.module.min.js';
const PI = Math.PI, SEGS = 35, PER = 5, CORAL = 0xf0938a, CREAM = 0xfff6e6, MINT = 0x7fbfb2, ROPE = 0xe9d3a6;
/** 부표가 뜨는 자리. 물이 얕은 곳은 비워 둔다 */
export function buoyLine({ heightAt, waterY }) {
  const E = HALF - 1.2, step = E * 2 / SEGS, out = [], wet = (x, z) => heightAt(x, z) < waterY - 0.6;
  for (let side = 0; side < 4; side += 1) { const a = side * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), at = (u) => [MID + u * c + E * s, MID + E * c - u * s]; for (let i = 0; i < SEGS; i += 1) { const u = -E + i * step, p = at(u), q = at(u + step); out.push({ side, i, u, step, a, x: p[0], z: p[1], on: wet(...p), rope: wet(...p) && wet(...q) && wet((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) }); } }
  return out;
}
export function createBuoys(g) {
  const { scene, kit, waterY, calm, player, toast } = g, E = HALF - 1.2, list = buoyLine(g), bits = [];
  const buoy = (b, x, color) => {
    const cyl = (r0, r1, h, y, c, line = true) => b.put(0, 'plain', new THREE.CylinderGeometry(r0, r1, h, 14), { at: [x, y, 0], color: c, line });
    cyl(0.74, 0.6, 0.5, 0.06, color); cyl(0.6, 0.74, 0.16, 0.38, CREAM); cyl(0.3, 0.46, 0.5, 0.7, color); cyl(0.2, 0.3, 0.42, 1.15, CREAM); cyl(0.13, 0.2, 0.36, 1.53, color); cyl(0.2, 0.2, 0.07, 1.74, 0x8a6a58);
    b.put(0, 'pane', new THREE.SphereGeometry(0.19, 12, 8), { at: [x, 1.94, 0], line: false }); b.put(0, 'plain', new THREE.ConeGeometry(0.25, 0.2, 12), { at: [x, 2.2, 0], color: 0x6b5348 });
  };
  for (let side = 0; side < 4; side += 1) for (let k = 0; k < SEGS; k += PER) {
    const part = list.filter((q) => q.side === side && q.i >= k && q.i < k + PER); if (!part.some((q) => q.on)) continue; const u0 = part[0].u + part[0].step * PER / 2;
    const m = kit.piece((b) => { for (const q of part) { const x = q.u - u0; if (q.on) buoy(b, x, q.i % 2 ? MINT : CORAL); if (q.rope) { const n = 6, y = (t) => 0.2 - 0.16 * Math.sin(t * PI); for (let i = 0; i < n; i += 1) { const t = i / n, w = (i + 1) / n; b.log(0, [x + q.step * t, y(t), 0], [x + q.step * w, y(w), 0], 0.035, { n: 5, color: ROPE, ends: false }); if (i) b.put(0, 'plain', new THREE.SphereGeometry(0.2, 10, 7), { at: [x + q.step * t, 0.06, 0], scale: [1.35, 1, 1], color: i % 2 ? CREAM : CORAL }); } } } });
    const a = side * PI / 2; m.position.set(MID + u0 * Math.cos(a) + E * Math.sin(a), waterY, MID + E * Math.cos(a) - u0 * Math.sin(a)); m.rotation.y = a; scene.add(m); bits.push({ m, p: side * 1.7 + k });
  }
  //  종 달린 부표: 다섯 개에 하나. 가까운 것이 물결에 흔들려 가끔 울린다
  const bells = list.filter((q) => q.on && q.i % 5 === 2), REACH = 80; let ringAt = 0, more = 0;
  function chime(t) {
    if (t < ringAt) return; let b = null, d = REACH; for (const q of bells) { const e = Math.hypot(q.x - player.x, q.z - player.z); if (e < d) { d = e; b = q; } } if (!b) { ringAt = t + 2; more = 0; return; }
    const m = g.camera.matrixWorld.elements, pan = ((b.x - player.x) * m[0] + (b.z - player.z) * m[2]) / Math.max(8, d); if (!g.sound.buoy((1 - d / REACH) ** 1.3 * (more ? 0.55 : 1), Math.max(-0.8, Math.min(0.8, pan)))) { ringAt = t + 2; return; } more = more ? 0 : Math.random() < 0.6 ? 1 : 0; ringAt = t + (more ? 1.1 + Math.random() * 0.7 : 6 + Math.random() * 9);
  }
  let told = false;
  return { list, bits, bells, update(t) {
    chime(t);
    const c = g.camera.position, far = g.far() + 55; for (const { m, p } of bits) { m.visible = Math.hypot(m.position.x - c.x, m.position.z - c.z) < far; if (m.visible && !calm) m.position.y = waterY + Math.sin(t * 1.1 + p) * 0.045; }
    const gap = seaEdge(player.x, player.z); if (gap > 60) told = false; else if (gap < 26 && !told && g.afloat()) { told = true; toast('🛟 부표 너머는 먼바다예요. 부표를 따라 뱃머리를 돌려 주세요', 4600); }
  } };
}
