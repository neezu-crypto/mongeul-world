// 함께하기: 다른 사람이 낚시하는 모습. 낚싯대·줄·찌와 낚은 물고기를 그린다. (내 낚시는 fishing.js)
import * as THREE from './vendor/three.module.min.js';
const LN = 14, UP = new THREE.Vector3(0, 1, 0), hand = new THREE.Vector3(), tip = new THREE.Vector3(), v = new THREE.Vector3(), end = new THREE.Vector3(), o = new THREE.Object3D();
const rodGeo = new THREE.CylinderGeometry(0.012, 0.03, 1, 6).translate(0, 0.5, 0), rodMat = new THREE.MeshLambertMaterial({ color: 0xc08a5a }), lineMat = new THREE.LineBasicMaterial({ color: 0xfffaf0, transparent: true, opacity: 0.75 });
export function createAngler(g) {
  const { scene, fishing, waterY, calm } = g, board = (tex, opt) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(tex, { sway: 0, ...opt }), 1); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const place = (m, x, y, z, w, h) => { o.position.set(x, y, z); o.scale.set(w, h, 1); o.updateMatrix(); m.setMatrixAt(0, o.matrix); m.instanceMatrix.needsUpdate = true; m.visible = true; };
  const bob = board(fishing.bobTex, { glow: 0.45 }), fish = board(fishing.tex.minnow, {}), rod = new THREE.Mesh(rodGeo, rodMat), geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LN * 3), 3)), line = new THREE.Line(geo, lineMat);
  line.frustumCulled = false; line.renderOrder = 3; scene.add(rod, line); let was = null, beat = 0; const hide = () => { for (const m of [bob, fish, rod, line]) m.visible = false; };
  /** F: { p 단계, x, z 찌 자리, k 종류, c 크기, at 시작한 때 }, (x, y, z) = 앉은 자리 */
  function update(F, x, y, z, t) {
    if (!F || Math.hypot(x - g.camera.position.x, z - g.camera.position.z) > 90) { hide(); was = F; return; }
    const u = (performance.now() - F.at) / 1000, d = Math.hypot(F.x - x, F.z - z) || 1, sx = (F.x - x) / d, sz = (F.z - z) / d, a = g.camYaw(), rx = Math.cos(a), rz = -Math.sin(a), up = F.p === 'lift' || F.p === 'show' || F.p === 'free';
    if (F !== was) { if (F.p === 'wait' || F.p === 'bite' || F.p === 'lift') fishing.ripple(F.x, F.z, F.p === 'wait' ? 1.1 : 1.5, 1.8, 0.8); if (F.p === 'show') fish.material.uniforms.uGlow.value = 0; was = F; beat = 0; if (up && fishing.tex[F.k]) fish.material.uniforms.uMap.value = fishing.tex[F.k]; }
    const swing = F.p === 'cast' ? Math.sin(Math.min(1, u / 0.5) * Math.PI) * -0.9 : F.p === 'lift' ? -0.7 * Math.min(1, u / 0.3) : up ? -0.6 : F.p === 'bite' ? 0.18 : calm ? 0 : Math.sin(t * 1.1) * 0.02;
    hand.set(x + rx * 0.42 + sx * 0.25, y + 0.62, z + rz * 0.42 + sz * 0.25); const reach = 1.75 * Math.cos(0.75 - swing); tip.set(hand.x + sx * reach + rx * 0.12, hand.y + 1.75 * Math.sin(0.75 - swing), hand.z + sz * reach + rz * 0.12);
    v.subVectors(tip, hand); rod.position.copy(hand); rod.scale.set(1, v.length(), 1); rod.quaternion.setFromUnitVectors(UP, v.normalize()); rod.visible = line.visible = true;
    if (up) {
      const size = F.c ? 0.75 + Math.min(1, F.c / 60) * 0.75 : 0.95, k = F.p === 'show' ? 1 : F.p === 'lift' ? Math.min(1, u / 0.95) : 1 - Math.min(1, u / 0.95), q = k * k * (3 - 2 * k), hy = y + 1.62, fx = F.x + (x + sx * 0.5 - F.x) * q, fy = waterY - 0.3 + (hy - waterY + 0.3) * q + Math.sin(k * Math.PI) * 1.2, fz = F.z + (z + sz * 0.5 - F.z) * q;
      bob.visible = false; if (fishing.tex[F.k]) place(fish, fx, fy, fz, size, size * 0.625); else fish.visible = false; if (F.p === 'lift') end.set(fx, fy + 0.2, fz); else end.set(tip.x, tip.y - 0.8, tip.z);
    } else {
      fish.visible = false; const k = F.p === 'cast' ? Math.min(1, Math.max(0, (u - 0.4) / 0.8)) : 1; let by = waterY - 0.1 + (calm ? 0 : Math.sin(t * 1.6) * 0.025); if (F.p === 'cast') by = tip.y + (waterY - 0.1 - tip.y) * k + Math.sin(k * Math.PI) * 1.3; else if (F.p === 'bite') { by -= 0.17; if (Math.floor(u / 0.7) > beat) { beat = Math.floor(u / 0.7); fishing.ripple(F.x, F.z, 1, 1.2, 0.6); } }
      const bx = tip.x + (F.x - tip.x) * k, bz = tip.z + (F.z - tip.z) * k; place(bob, bx, by, bz, 0.42, 0.42); end.set(bx, by + 0.39, bz);
    }
    const p = geo.attributes.position, sag = F.p === 'wait' ? 0.45 : 0.08; for (let i = 0; i < LN; i += 1) { const k = i / (LN - 1); p.setXYZ(i, tip.x + (end.x - tip.x) * k, tip.y + (end.y - tip.y) * k - Math.sin(k * Math.PI) * sag, tip.z + (end.z - tip.z) * k); } p.needsUpdate = true;
  }
  return { update, hide, dispose() { scene.remove(bob, fish, rod, line); bob.material.dispose(); fish.material.dispose(); bob.dispose(); fish.dispose(); geo.dispose(); } };
}
