// 열기구 착륙장: 섬 곳곳의 둥근 나무 마루. 가운데 풍선 무늬를 보고 내려앉는다
import * as THREE from './vendor/three.module.min.js';
import { AIR, PADS } from './shared.js?v=189';
const PI = Math.PI, R = 3.7;
/** 착륙장과 열기구 자리에는 풀과 꽃이 나지 않는다 */
export const padded = (x, z) => PADS.some((p) => Math.abs(p.x - x) < 5 && Math.hypot(p.x - x, p.z - z) < R + 0.55) || Math.hypot(AIR.x - x, AIR.z - z) < 1.9;

export function createPads(g) {
  const { kit } = g, L = PADS.map((p) => { let top = -99; for (let a = 0; a < 24; a += 1) for (const r of [0, 1.3, 2.6, R]) top = Math.max(top, g.heightAt(p.x + Math.sin(a * PI / 12) * r, p.z + Math.cos(a * PI / 12) * r)); return { ...p, y: top + 0.12 }; });
  for (let i = g.pickups.length - 1; i >= 0; i -= 1) { const p = g.pickups[i]; if (!p.once && padded(p.x, p.z)) { g.setVisible(p, false); g.pickups.splice(i, 1); } }
  const mark = g.makeTexture(512, 512, (c) => {
    c.save(); c.beginPath(); c.arc(256, 256, 254, 0, 7); c.clip(); for (let i = 0; i < 16; i += 1) { c.fillStyle = ['#e7bd8c', '#dcae7b', '#efca9b', '#e2b683'][i % 4]; c.fillRect(0, i * 32, 512, 32); c.fillStyle = 'rgba(120,76,46,.45)'; c.fillRect(0, i * 32, 512, 3); c.strokeStyle = 'rgba(150,100,64,.22)'; c.lineWidth = 2; for (const y of [11, 21]) { c.beginPath(); c.moveTo(0, i * 32 + y); c.bezierCurveTo(170, i * 32 + y + 4, 340, i * 32 + y - 4, 512, i * 32 + y); c.stroke(); } } c.restore();
    c.strokeStyle = 'rgba(255,250,236,.95)'; c.lineWidth = 16; c.beginPath(); c.arc(256, 256, 206, 0, 7); c.stroke(); c.strokeStyle = 'rgba(229,143,134,.95)'; c.lineWidth = 10; c.setLineDash([46, 35]); c.beginPath(); c.arc(256, 256, 206, 0, 7); c.stroke(); c.setLineDash([]);
    c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(255,250,236,.95)'; const bag = () => { c.beginPath(); c.moveTo(230, 300); c.bezierCurveTo(130, 220, 170, 112, 256, 112); c.bezierCurveTo(342, 112, 382, 220, 282, 300); c.closePath(); }; bag(); c.stroke(); c.save(); bag(); c.clip(); for (let i = 0; i < 6; i += 1) { c.fillStyle = ['#ef9a94', '#fff3d9', '#8fcdb9', '#fff3d9', '#f5cf7a', '#fff3d9'][i]; c.fillRect(148 + i * 36, 100, 37, 210); } c.restore(); c.fillStyle = '#a8744a'; c.beginPath(); c.roundRect(228, 330, 56, 42, 8); c.fill(); c.stroke(); c.strokeStyle = '#8a6a58'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(256 + s * 25, 302); c.lineTo(256 + s * 25, 330); c.stroke(); }
  });
  const discMat = new THREE.MeshBasicMaterial({ map: mark, transparent: true }), signs = [discMat], socks = [], groups = [];
  for (const p of L) {
    const h = (x, z) => g.heightAt(p.x + x, p.z + z) - p.y, m = kit.piece((b) => {
      b.put(0, 'plank', new THREE.CylinderGeometry(R, R + 0.06, 0.95, 40), { at: [0, -0.485, 0], color: 0xb9835a });
      for (let i = 0; i < 4; i += 1) { const a = PI / 4 + i * PI / 2, x = Math.sin(a) * (R + 0.1), z = Math.cos(a) * (R + 0.1); b.log(0, [x, h(x, z) - 0.3, z], [x, 0.62, z], 0.075, { n: 7, color: 0x8b5b40 }); b.put(0, 'pane', new THREE.CylinderGeometry(0.13, 0.11, 0.26, 8), { at: [x, 0.76, z] }); b.put(0, 'plain', new THREE.ConeGeometry(0.21, 0.17, 8), { at: [x, 0.98, z], color: 0x6b5348 }); }
      const sy = h(-2.1, 4.2); b.log(0, [-2.1, sy - 0.3, 4.2], [-2.1, sy + 1.6, 4.2], 0.07, { n: 7, color: 0x8b5b40 }); b.box(0, 'plank', [2.1, 0.62, 0.09], { at: [-2.1, sy + 1.35, 4.29], color: 0xd9a876 });
      const py = h(4.3, -1.6); b.log(0, [4.3, py - 0.3, -1.6], [4.3, py + 3.1, -1.6], 0.05, { n: 7, color: 0xf1e2c4 }); b.put(0, 'plain', new THREE.IcosahedronGeometry(0.1, 1), { at: [4.3, py + 3.15, -1.6], color: 0xe58f86 });
    }); m.position.set(p.x, p.y, p.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R - 0.02, 40).rotateX(-PI / 2), discMat); disc.position.y = 0.012; m.add(disc);
    const f = new THREE.MeshBasicMaterial({ transparent: true, map: g.makeTexture(448, 128, (c) => { c.fillStyle = '#e58f86'; c.beginPath(); c.roundRect(5, 5, 438, 118, 26); c.fill(); c.lineWidth = 7; c.strokeStyle = '#fff6e2'; c.stroke(); c.fillStyle = '#fffdf2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; c.fillText(p.name, 224, 66); }) }), s = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.57), f); s.position.set(-2.1, h(-2.1, 4.2) + 1.35, 4.345); m.add(s); signs.push(f);
    //  바람 자루
    const sock = kit.piece((b) => { for (let i = 0; i < 4; i += 1) b.put(0, 'plain', new THREE.CylinderGeometry(0.21 - i * 0.03, 0.18 - i * 0.03, 0.32, 10, 1, false), { at: [0, 0, 0.18 + i * 0.32], rot: [-PI / 2, 0, 0], color: i % 2 ? 0xfff3d9 : 0xef9a94 }); }); sock.position.set(4.3, h(4.3, -1.6) + 2.85, -1.6); m.add(sock); socks.push(sock);
    g.scene.add(m); groups.push(m);
  }
  /** 착륙장이 생기기 전에 지어 둔 집이 자리를 차지하면 그 착륙장은 쓰지 않는다 */
  const hid = (p) => g.homes().some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 10);
  return {
    get list() { return L.filter((p) => !hid(p)); }, ground: (x, z) => { for (const p of L) if (Math.abs(p.x - x) < R && Math.hypot(p.x - x, p.z - z) < R && !hid(p)) return p.y; return -99; },
    near: (x, z, r) => L.find((p) => Math.hypot(p.x - x, p.z - z) < r && !hid(p)) || null,
    update(t) { const c = g.camera.position, far = g.far() + 8; groups.forEach((m, i) => { m.visible = Math.hypot(L[i].x - c.x, L[i].z - c.z) < far && !hid(L[i]); }); for (const m of signs) m.color.copy(g.tint()); if (!g.calm) for (const s of socks) s.rotation.set(0.18 + Math.sin(t * 1.7) * 0.1, 0.9 + Math.sin(t * 0.6) * 0.35, 0); },
  };
}
