// 자전거 경주의 바닥 안내 줄: 분필로 그은 듯한 점선이 길을 따라 다음 깃발까지 이어진다. 달리는 사람의 화면에만 그리고 서버는 쓰지 않는다.
import * as THREE from './vendor/three.module.min.js';
import { RACE } from './shared.js?v=230';
import { PATHS } from './lands.js?v=230';
export const GAP = 2.3, LEN = 1.25, WIDE = 0.44, STEP = 0.5; const N = 72, CP = RACE.cps, cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const SHY = [[112.2, -137.5], [111.6, -138.2]]; // 줄이 지나는 길가의 나무
/** 출발문에서 도착문까지 실제 길을 따라가는 선. 0.5m마다 한 점, marks는 깃발마다 몇 번째 점인가 */
export function route() {
  const near = (P, [x, z]) => P.reduce((k, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(P[k][0] - x, P[k][1] - z) ? i : k), 0), A = PATHS[0], B = PATHS[2], start = [RACE.x - Math.sin(RACE.dir) * 2, RACE.z - Math.cos(RACE.dir) * 2], end = CP.at(-1);
  const raw = [start, ...A.slice(near(A, start) + 1, near(A, B[0]) + 1), ...B.slice(1, near(B, end))].filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.01); raw.push(end);
  const P = [raw[0]]; let over = 0; for (let i = 1; i < raw.length; i += 1) { const [a, b] = raw[i - 1], [c, d] = raw[i], n = Math.hypot(c - a, d - b); let u = STEP - over; for (; u <= n; u += STEP) P.push([a + (c - a) * u / n, b + (d - b) * u / n]); over = n - (u - STEP); }
  //  깃발이 길 가운데에서 조금 비켜 있으면 그쪽으로 부드럽게 휘어 지나간다
  const marks = CP.map((c) => near(P, c)); marks[marks.length - 1] = P.length - 1; const out = P.map((p) => [...p]); marks.forEach((k, i) => { const dx = CP[i][0] - P[k][0], dz = CP[i][1] - P[k][1]; for (let j = Math.max(0, k - 28); j <= Math.min(P.length - 1, k + 28); j += 1) { const w = 1 - ss(0, 28, Math.abs(j - k)); out[j][0] += dx * w; out[j][1] += dz * w; } });
  //  갈림길의 모서리를 둥글리고, 길가에 바짝 선 나무에서는 비켜난다. 깃발 자리는 그대로 지킨다
  const pin = new Set([0, ...marks]); let Q = out; for (let r = 0; r < 60; r += 1) Q = Q.map((p, i) => { if (pin.has(i)) return p; let x = (Q[i - 1][0] + p[0] * 2 + Q[i + 1][0]) / 4, z = (Q[i - 1][1] + p[1] * 2 + Q[i + 1][1]) / 4; for (const [a, b] of SHY) { const d = Math.hypot(x - a, z - b); if (d < 2.3) { x += (x - a) / d * (2.3 - d); z += (z - b) / d * (2.3 - d); } } return [x, z]; });
  return { P: Q, marks };
}
/**  가장자리가 거친 흰 분필 자국에 산호색 테두리(흙길과 풀밭 어디서나 보이게). 햇빛과 밤에 맞춰 땅과 같이 밝아지고 어두워진다. 바다 위의 뱃길(seaway.js)도 같이 쓴다 */
export function chalk(w, l, mix = 0.6) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'attribute float aK; varying vec2 vU; varying float vK, vS; void main() { vU = uv; vK = aK; vS = float(gl_InstanceID % 7) * 3.1; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uTint; varying vec2 vU; varying float vK, vS; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 q = (vU - 0.5) * vec2(${w.toFixed(2)}, ${l.toFixed(2)}); float d = length(q - vec2(0.0, clamp(q.y, ${(-l / 2 + w / 2).toFixed(3)}, ${(l / 2 - w / 2).toFixed(3)}))), g = n(vU * vec2(5.0, 24.0) + vS), a = (1.0 - smoothstep(${(w / 2 - 0.05).toFixed(3)}, ${(w / 2).toFixed(3)}, d + (g - 0.5) * 0.05)) * (0.86 + 0.14 * n(vU * vec2(16.0, 70.0) + vS)); float core = 1.0 - smoothstep(${(w / 2 - 0.105).toFixed(3)}, ${(w / 2 - 0.07).toFixed(3)}, d + (g - 0.5) * 0.04); gl_FragColor = vec4(mix(vec3(0.89, 0.36, 0.30), vec3(1.0, 0.995, 0.96), core) * mix(vec3(1.0), uTint, ${mix.toFixed(2)}), a * vK); if (gl_FragColor.a < 0.01) discard; }` });
}
export function createRaceline(g) {
  const { P, marks } = route(), Y = new Float32Array(P.length).fill(NaN), y = (i) => { i = Math.max(0, Math.min(P.length - 1, i)); if (Number.isNaN(Y[i])) Y[i] = Math.max(g.waterY + 0.05, g.floor(P[i][0], P[i][1])); return Y[i]; };
  const geo = new THREE.PlaneGeometry(WIDE, LEN, 1, 1).rotateX(-Math.PI / 2), fade = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('aK', fade);
  const mat = chalk(WIDE, LEN);
  const M = new THREE.InstancedMesh(geo, mat, N), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; M.frustumCulled = false; M.renderOrder = 1; M.visible = false; g.scene.add(M); let at = -1, from = 0, flow = 0, blocked = [];
  return {
    P, marks, mesh: M,
    /** n번째 깃발로 가는 중. 음수면 지운다 */
    aim(n) { at = n; M.visible = n >= 0; if (n >= 0) { from = n ? marks[n - 1] : 0; Y.fill(NaN); blocked = g.homes().filter((h) => Math.abs(h.x) < 400).map((h) => [h.x, h.z]); } },
    update(dt, x, z) {
      if (at < 0) return; if (!g.calm) flow = (flow + dt * 1.1) % GAP; mat.uniforms.uTint.value.copy(g.tint());
      //  내가 있는 곳에서 가장 가까운 점: 지난 깃발 조금 앞부터 다음 깃발까지에서만 찾아, 길이 가까이 지나도 건너뛰지 않는다
      const lo = Math.max(0, (at ? marks[at - 1] : 0) - 24), a = marks[at], b = marks[Math.min(marks.length - 1, at + 1)]; let best = 1e9; for (let i = lo; i <= a; i += 1) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < best) { best = d; from = i; } }
      const reach = g.far() / STEP, s0 = Math.ceil((from * STEP + 1.6 - flow) / GAP) * GAP + flow; let k = 0;
      for (let s = s0; k < N && s <= b * STEP - 0.6; s += GAP) {
        const u = s / STEP, i = Math.floor(u); if (i - from > reach) break; const f = u - i, p = P[i], q = P[Math.min(P.length - 1, i + 1)], px = p[0] + (q[0] - p[0]) * f, pz = p[1] + (q[1] - p[1]) * f; if (blocked.some(([c, d]) => Math.hypot(c - px, d - pz) < 5)) continue;
        const e = P[Math.max(0, i - 1)], w = P[Math.min(P.length - 1, i + 2)], run = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, y0 = y(i - 1), y1 = y(i + 2), mid = y(i) + (y(i + 1) - y(i)) * f;
        o.position.set(px, Math.max(mid, (y0 + y1) / 2) + 0.05, pz); o.rotation.set(Math.atan2(y1 - y0, run), Math.atan2(-(w[0] - e[0]), -(w[1] - e[1])), 0); o.updateMatrix(); M.setMatrixAt(k, o.matrix);
        const ahead = s - from * STEP; fade.setX(k, (u <= a ? 0.92 : 0.34) * ss(1.2, 4, ahead) * (1 - ss(N * GAP * 0.72, N * GAP * 0.98, ahead))); k += 1;
      }
      M.count = k; M.instanceMatrix.needsUpdate = fade.needsUpdate = true;
    },
  };
}
