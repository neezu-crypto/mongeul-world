// 물보라: 물에 닿은 빠르기와 무게만큼 튄다. 왕관처럼 퍼지고, 가운데에서 물기둥이 솟고, 물결이 번진다. 누가 떨어지든 같은 식을 쓴다
import * as THREE from './vendor/three.module.min.js';
import { splashOf } from './laws.js?v=218';
const TAU = Math.PI * 2, MAX = 160, RN = 24, G = 9.8, R = (a, b) => a + Math.random() * (b - a);
export function createSplash(g) {
  const { scene, camera, waterY, calm, sound } = g, bits = [], rings = [], D = new THREE.Object3D(), tone = new THREE.Color(), WET = new THREE.Color(0xc4e9f6), PALE = new THREE.Color(0xf3fbfe);
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.88 }), MAX); drops.setColorAt(0, WET);
  const foam = new THREE.InstancedMesh(new THREE.RingGeometry(0.78, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false }), RN); foam.setColorAt(0, PALE); for (const m of [drops, foam]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); }
  const wave = (x, z, s, d, t = 0) => { if (rings.length < RN) rings.push({ x, z, s, d, t }); }, bit = (o) => { if (bits.length < MAX) bits.push({ t: 0, wait: 0, ...o }); };
  let lens = null; /** 크게 뛰어들면 화면에 물방울이 잠깐 맺힌다 */
  function wet(k) {
    if (calm || k < 1) return; if (!lens) { lens = document.createElement('div'); lens.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden'; document.body.append(lens); }
    for (let i = 0; i < 9 + k * 7; i += 1) { const s = R(10, 34), q = document.createElement('i'); q.style.cssText = `position:absolute;left:${R(2, 98)}%;top:${R(0, 88)}%;width:${s}px;height:${s * R(1, 1.35)}px;border-radius:50% 50% 48% 48%;background:radial-gradient(circle at 36% 28%,rgba(255,255,255,.75),rgba(210,238,248,.2) 42%,rgba(120,178,204,.28) 82%,rgba(255,255,255,.4));`; lens.append(q); q.animate([{ opacity: 0.85, transform: 'translateY(0)' }, { opacity: 0.7, transform: `translateY(${R(4, 16)}px)`, offset: 0.35 }, { opacity: 0, transform: `translateY(${R(50, 190)}px) scaleY(1.3)` }], { duration: R(900, 2100), easing: 'ease-in', fill: 'forwards' }).onfinish = () => q.remove(); }
  }
  /** m: 무게, v: 아래로 닿은 빠르기, vx·vz: 가던 쪽, y: 물낯(없으면 바다), mine: 내가 빠졌는가. 세기를 돌려준다 */
  function hit(x, z, { m = 1, v = 0, vx = 0, vz = 0, y = waterY, shallow = false, mine = false } = {}) {
    const k = splashOf(m, v, shallow), far = Math.hypot(x - camera.position.x, z - camera.position.z), wide = 0.6 + 1.6 * k; wave(x, z, wide * 1.5, 1.6); wave(x, z, wide * 2.2, 2.2, -0.2); if (mine) sound.plunge(k); else g.hear(x, z, () => sound.plunge(k), 50); if (k < 0.02 || far > 60) return k;
    const n = Math.round((6 + 26 * k) * (calm ? 0.4 : 1)), high = Math.sqrt(2 * G * 1.5 * k), sp = Math.hypot(vx, vz), lx = sp ? vx / sp * Math.min(3, sp * 0.4) : 0, lz = sp ? vz / sp * Math.min(3, sp * 0.4) : 0, big = k >= 0.3 && !shallow && !calm;
    for (let i = 0; i < n; i += 1) {
      if (big && i % 3 === 0) { const h = Math.sqrt(R(0.35, 1)); bit({ x: x + R(-0.12, 0.12), y, z: z + R(-0.12, 0.12), vx: R(-0.35, 0.35) + lx * 0.4, vy: high * h, vz: R(-0.35, 0.35) + lz * 0.4, s: R(0.07, 0.13) * (0.8 + k * 0.35), wait: 0.15 }); continue; }
      const a = i / n * TAU + R(-0.2, 0.2), up = high * R(0.4, 0.72) * (shallow ? 0.6 : 1), air = 2 * up / G || 0.3, out = wide * R(0.55, 1) / Math.max(0.35, air); bit({ x: x + Math.sin(a) * 0.25, y, z: z + Math.cos(a) * 0.25, vx: Math.sin(a) * out + lx, vy: up, vz: Math.cos(a) * out + lz, s: R(0.045, 0.1) * (0.85 + k * 0.25) });
    }
    if (mine) wet(k); return k;
  }
  function update(dt) {
    if (!bits.length && !rings.length && !drops.count && !foam.count) return; let n = 0; const lit = g.tint();
    for (let i = bits.length - 1; i >= 0; i -= 1) { const b = bits[i]; if (b.wait > 0) { b.wait -= dt; continue; } b.t += dt; if (b.life && b.t > b.life) { bits.splice(i, 1); continue; } b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.vy < 0 && b.y < waterY) { if (Math.random() < 0.3) wave(b.x, b.z, 0.35, 0.7); bits.splice(i, 1); continue; } D.position.set(b.x, b.y, b.z); D.rotation.set(0, 0, 0); const e = Math.min(1.7, 1 + Math.abs(b.vy) * 0.08); D.scale.set(b.s, b.s * e, b.s); D.updateMatrix(); drops.setMatrixAt(n, D.matrix); drops.setColorAt(n, tone.copy(i % 3 ? WET : PALE).multiply(lit)); n += 1; }
    drops.count = n; drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true; n = 0;
    for (let i = rings.length - 1; i >= 0; i -= 1) { const r = rings[i]; r.t += dt; if (r.t < 0) continue; const u = r.t / r.d; if (u >= 1) { rings.splice(i, 1); continue; } const s = r.s * (1 - (1 - u) ** 2) + 0.05; D.position.set(r.x, waterY + 0.05, r.z); D.rotation.set(0, 0, 0); D.scale.set(s, 1, s); D.updateMatrix(); foam.setMatrixAt(n, D.matrix); foam.setColorAt(n, tone.copy(PALE).multiply(lit).multiplyScalar(1 - u * 0.4)); n += 1; }
    foam.material.opacity = 0.32; foam.count = n; foam.instanceMatrix.needsUpdate = true; foam.instanceColor.needsUpdate = true;
  }
  /** 몸에서 떨어지는 물방울. n이 많으면 사방으로 턴다 */
  function drip(x, y, z, n = 1) { for (let i = 0; i < n; i += 1) { const a = R(0, TAU), v = n > 1 ? R(1.2, 2.6) : 0.15; bit({ x: x + R(-0.25, 0.25), y: y + R(-0.3, 0.3), z: z + R(-0.25, 0.25), vx: Math.sin(a) * v, vy: n > 1 ? R(0.6, 2.2) : 0, vz: Math.cos(a) * v, s: R(0.03, 0.055), life: 0.7 }); } }
  return { hit, drip, update, wave, get count() { return bits.length; } };
}
