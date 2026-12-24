// 나중에 더한 섬을 가까워질 때 조금씩 만들고 멀어지면 치운다. 로딩 화면은 없다.
//  섬 하나 = 40m 타일 5×5. 멀면 섬 전체를 한 장으로, 380m 안에서는 거친 타일(5m), 120m 안에서는 고운 타일(1.25m).
//  한 프레임에 2ms까지만 만들고, 다 되면 한 번에 바꿔 끼운다. 걷기 판정은 그림과 상관없이 언제나 공식(isles.js)으로 한다.
import * as THREE from './vendor/three.module.min.js';
const SIZE = 40, FINE = 32, ROUGH = 8, NEAR = 120, BACK = 150, IN = 380, OUT = 400, MS = 2;

export function createRegions(g) {
  const { scene, camera } = g, heightAt = (x, z) => (g.inside(x, z) ? g.heightAt(x, z) : -14), /* 섬 둘레 밖(본섬 땅)은 덮지 않는다 */ list = g.isles.map((isle) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.customProgramCacheKey = () => `isle-${isle.x}`; // 섬마다 땅결이 달라 셰이더를 나눠 쓴다
    mat.onBeforeCompile = (m) => {
      Object.assign(m.uniforms, g.shared, isle.uniforms); m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
      m.fragmentShader = m.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform float uSnow; float cell(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } ${isle.pars || ''}`).replace('#include <color_fragment>', `#include <color_fragment>\n${isle.color || ''}\n{ float w = clamp(${isle.white || 'uSnow'}, 0.0, 1.0) * smoothstep(0.1, 1.4, vAt.y), n = 0.5 + 0.5 * sin(vAt.x * 0.9 + sin(vAt.z * 0.7) * 1.6) * sin(vAt.z * 0.8 + sin(vAt.x * 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.98, 1.14), smoothstep(n * 0.55, n * 0.55 + 0.4, w) * 0.94); }`)
        .replace('#include <fog_fragment>', `${isle.glow || ''}\n{ float f = smoothstep(fogNear, fogFar, vFogDepth); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, f * mix(0.84, 1.0, smoothstep(470.0, 660.0, vFogDepth))); }`); // 안개 너머에서도 옅은 윤곽으로 남아, 가까이 갈 때 갑자기 나타나지 않는다
    };
    const R = { ...isle, mat, tiles: [], body: null, wait: false, far: null };
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) R.tiles.push({ x: isle.x + (i - 2) * SIZE, z: isle.z + (j - 2) * SIZE, level: 0, want: 0, mesh: null });
    R.far = shape(isle, isle.x, isle.z, SIZE * 5, 25, mat); let s; do s = R.far.next(); while (!s.done); R.far = s.value; scene.add(R.far); return R;
  });
  /** 타일 하나의 모형. 한 줄씩 나눠 만든다. 이웃과 틈이 없게 가장자리를 아래로 접는다 */
  function* shape(isle, cx, cz, size, n, mat) {
    const w = n + 3, H = new Float32Array(w * w), step = size / n, x0 = cx - size / 2, z0 = cz - size / 2, at = (i, j) => H[(j + 1) * w + i + 1];
    for (let j = -1; j <= n + 1; j += 1) { for (let i = -1; i <= n + 1; i += 1) H[(j + 1) * w + i + 1] = heightAt(x0 + i * step, z0 + j * step); yield; }
    const m = n + 1, total = m * m + m * 4, P = new Float32Array(total * 3), N = new Float32Array(total * 3), C = new Float32Array(total * 3), I = [], c = [0, 0, 0];
    const put = (k, i, j, drop) => { const x = x0 + i * step, z = z0 + j * step, h = at(i, j), dx = at(i + 1, j) - at(i - 1, j), dz = at(i, j + 1) - at(i, j - 1), q = 1 / Math.hypot(dx, step * 2, dz); P.set([x, h - drop, z], k * 3); N.set([-dx * q, step * 2 * q, -dz * q], k * 3); isle.paint(x, z, h, step * 2 * q, c); C.set(c, k * 3); };
    for (let j = 0; j < m; j += 1) { for (let i = 0; i < m; i += 1) put(j * m + i, i, j, 0); if (j < n) for (let i = 0; i < n; i += 1) { const a = j * m + i; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } yield; }
    let k = m * m; const drop = size > SIZE ? 0 : 1.6; for (const f of [(i) => [i, 0], (i) => [i, n], (i) => [0, i], (i) => [n, i]]) { for (let i = 0; i < m; i += 1) { const [a, b] = f(i); put(k + i, a, b, drop); if (i < n) { const [p, q] = f(i + 1), u = b * m + a, v = q * m + p; I.push(u, v, k + i, v, k + i + 1, k + i, u, k + i, v, v, k + i, k + i + 1); } } k += m; } yield;
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setIndex(I); G.computeBoundingSphere(); return new THREE.Mesh(G, mat);
  }
  const drop = (t) => { if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; } t.level = 0; };
  let job = null, lastX = camera.position.x, lastZ = camera.position.z, slowest = 0;
  function wish() {
    const { x, z } = camera.position, ax = x + (x - lastX) * 40, az = z + (z - lastZ) * 40; lastX = x; lastZ = z; let best = null, low = 1e9; // 가는 쪽의 타일부터
    for (const R of list) {
      const d = Math.hypot(R.x - x, R.z - z); if (d > OUT) { if (R.tiles.some((t) => t.mesh)) { if (job?.R === R) job = null; R.tiles.forEach(drop); } if (R.body) { R.body.free(); R.body = null; } R.far.visible = d < 700; continue; }
      if (d < IN && !R.body && !R.wait) { R.wait = true; R.open().then((b) => { R.wait = false; R.body = b; }).catch((e) => { console.error(e); setTimeout(() => { R.wait = false; }, 8000); }); }
      for (const t of R.tiles) { const q = Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) - SIZE / 2; t.want = q < NEAR || (t.level === FINE && q < BACK) ? FINE : d < IN || t.level ? ROUGH : 0; if (!t.want || t.want === t.level) continue; const s = Math.hypot(t.x - ax, t.z - az) + (t.level ? 60 : 0) + (t.want < t.level ? 400 : 0); if (s < low) { low = s; best = { R, t, n: t.want }; } }
      R.far.visible = R.tiles.some((t) => !t.mesh); // 타일이 다 찰 때까지는 한 장짜리 윤곽이 자리를 지킨다
    }
    if (best && !job) job = { ...best, run: shape(best.R, best.t.x, best.t.z, SIZE, best.n, best.R.mat) };
  }
  let clock = 0;
  function build(ms) {
    const t0 = performance.now(), end = t0 + ms; if (!job) wish();
    while (job && performance.now() < end) { const s = job.run.next(); if (!s.done) continue; const { t, n, R } = job; drop(t); t.mesh = s.value; t.level = n; scene.add(t.mesh); job = null; if (R.tiles.every((q) => q.mesh)) R.far.visible = false; if (ms > MS) wish(); }
    const took = performance.now() - t0; if (ms <= MS) slowest = Math.max(slowest, took);
  }
  return { list, get slowest() { return slowest; }, set slowest(v) { slowest = v; }, busy: () => !!job,
    update(dt, t) { if ((clock -= dt) <= 0 && !job) { clock = 0.12; wish(); } if (job) build(MS); for (const R of list) R.body?.update(dt, t, Math.hypot(R.x - camera.position.x, R.z - camera.position.z)); },
    /** 도착할 곳을 먼저 만든다. 많아야 반 초 */
    rush() { wish(); build(400); } };
}
