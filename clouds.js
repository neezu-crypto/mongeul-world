// 입체 구름: 물방울이 모인 덩어리 속을 빛이 지나는 것처럼 그린다. 가장자리는 풀어지고 두꺼운 속은 그늘진다. 다가가고, 위에서 보고, 뚫고 지나가도 입체다.
//  가볍게: 화면보다 훨씬 작은 그림에 구름만 그려 부드럽게 늘린다(구름은 흐릿해서 표가 나지 않는다). 빈 하늘은 성큼성큼 건너뛰고, 짙어서 더 볼 것이 없으면 멈춘다.
//  어디에 어떤 구름이 있는지는 지도 한 장(MAP)에, 뭉게뭉게한 결은 작은 입체 무늬(NOISE) 하나에 미리 구워 둔다.
//  깊이를 함께 남겨서 산·나무·섬이 구름 앞에 있으면 가려진다. 카메라마다 스스로 그려서 창밖 풍경에도 나온다.
import * as THREE from './vendor/three.module.min.js';
export const CLOUD = { low: 74, high: 168, span: 900, far: 440, wind: [1.25, 0.5] }; // 구름이 있는 높이, 되풀이되는 넓이, 보이는 거리, 바람(m/초)
const N = 58, MAP = 256, NOISE = 48, ROWS = [220, 290, 360]; // ROWS: 화질별 구름 그림의 세로 점 수
const NEAR = [0, -1, 1], SIZE = new THREE.Vector2();

/** 이어 붙여도 이음매가 없는 뭉게 무늬: 가까운 씨앗까지의 거리를 크기 세 가지로 겹친다 */
function puffNoise(rnd) {
  const S = NOISE, out = new Uint8Array(S ** 3), layers = [[4, 0.58], [8, 0.28], [16, 0.14]].map(([c, w]) => ({ c, w, p: Float32Array.from({ length: c ** 3 * 3 }, () => rnd()) }));
  for (let z = 0, o = 0; z < S; z += 1) for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1, o += 1) {
    let v = 0; for (const { c, w, p } of layers) {
      const fx = x / S * c, fy = y / S * c, fz = z / S * c, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz); let best = 9;
      const gap = (f, i, d) => (d === 0 ? 0 : d < 0 ? f - i : i + 1 - f) ** 2; // 이미 찾은 것보다 먼 칸은 보지 않는다
      for (const k of NEAR) { const gz = gap(fz, iz, k); if (gz >= best) continue; for (const j of NEAR) { const gy = gz + gap(fy, iy, j); if (gy >= best) continue; for (const i of NEAR) { if (gy + gap(fx, ix, i) >= best) continue; const n = (((iz + k + c) % c * c + (iy + j + c) % c) * c + (ix + i + c) % c) * 3, dx = ix + i + p[n] - fx, dy = iy + j + p[n + 1] - fy, dz = iz + k + p[n + 2] - fz, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; } } }
      v += w * Math.max(0, 1 - Math.sqrt(best));
    }
    out[o] = Math.min(255, v * 255 * 1.15);
  }
  const t = new THREE.Data3DTexture(out, S, S, S); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** 구름 지도: 빨강 = 두께, 초록 = 나타나는 차례, 파랑 = 밑면 높이의 높낮이 */
function cloudMap(rnd) {
  const S = CLOUD.span, C = 8, w = S / MAP, data = new Uint8Array(MAP * MAP * 4), v = new Float32Array(MAP * MAP), wrap = (d) => ((d % S) + S * 1.5) % S - S / 2, waves = Array.from({ length: 5 }, () => [1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 3), rnd() * 6.283]);
  const cells = Array.from({ length: C * C }, (_, i) => [i, rnd()]).sort((a, b) => a[1] - b[1]).slice(0, N);
  const all = cells.map(([c], i) => { const big = 0.55 + rnd() ** 1.5 * 0.75, turn = rnd() * 0.9 - 0.45, x = (c % C + 0.2 + rnd() * 0.6) * S / C, z = (Math.floor(c / C) + 0.2 + rnd() * 0.6) * S / C, n = 4 + Math.floor(rnd() * 5); return { rank: (i + 0.5) / N, big, lobes: Array.from({ length: n }, (_, j) => { const a = (j + 0.5) / n * 2 - 1 + (rnd() - 0.5) * 0.3, b = (rnd() - 0.5) * 0.7; return [x + (Math.cos(turn) * a * 40 - Math.sin(turn) * b * 30) * big, z + (Math.sin(turn) * a * 40 + Math.cos(turn) * b * 30) * big, (17 + rnd() * 13) * (1.15 - Math.abs(a) * 0.45) * big, 0.62 + 0.38 * (1 - a * a) * (0.6 + rnd() * 0.4)]; }) }; });
  const R = Math.ceil(130 / w); for (const c of all) for (let b = -R, i0 = Math.floor(c.lobes[0][0] / w), j0 = Math.floor(c.lobes[0][1] / w); b <= R; b += 1) for (let a = -R; a <= R; a += 1) {
    const i = (i0 + a + MAP * 2) % MAP, j = (j0 + b + MAP * 2) % MAP, x = (i + 0.5) * w, z = (j + 0.5) * w; let gap = 1; for (const [lx, lz, r, h] of c.lobes) { const q = (wrap(x - lx) ** 2 + wrap(z - lz) ** 2) / (r * r * 1.9); if (q < 1) gap *= 1 - (1 - q) ** 2 * h; }
    const e = (1 - gap) * (0.55 + 0.45 * Math.min(1, c.big)), o = j * MAP + i; if (e > v[o]) { v[o] = e; data[o * 4 + 1] = c.rank * 255; }
  }
  for (let j = 0, o = 0; j < MAP; j += 1) for (let i = 0; i < MAP; i += 1, o += 1) { let b = 0; for (const [p, q, a] of waves) b += Math.sin((i * p + j * q) / MAP * 6.2832 + a); data[o * 4] = v[o] * 255; data[o * 4 + 2] = 127 + b * 25; data[o * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, MAP, MAP); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function createClouds({ scene, sky, seeded, quality = () => 2 }) {
  const rnd = seeded(90417), u = {
    uHorizon: sky.uHorizon, uZenith: sky.uZenith, uCloud: sky.uCloud, uSunCol: sky.uSunCol, uSunDir: sky.uSunDir, uMoonDir: sky.uMoonDir, uNight: sky.uNight, uRain: sky.uRain, uClear: sky.uClear,
    uMap: { value: cloudMap(rnd) }, uPuff: { value: puffNoise(rnd) }, uDrift: { value: new THREE.Vector2() }, uCover: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uBoil: { value: 0 },
  };
  const FULL = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', RAY = 'vec4 w = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(w.xyz / w.w - uEye);';
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const march = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, glslVersion: THREE.GLSL3, vertexShader: FULL.replace('varying', 'out'),
    fragmentShader: `precision highp sampler3D; in vec2 vUv; layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oFar;
      uniform vec3 uHorizon, uZenith, uCloud, uSunCol, uSunDir, uMoonDir, uEye; uniform vec4 uClear; uniform float uNight, uRain, uCover, uBoil; uniform vec2 uDrift; uniform sampler2D uMap; uniform sampler3D uPuff; uniform mat4 uInv;
      const float LOW = ${CLOUD.low.toFixed(1)}, HIGH = ${CLOUD.high.toFixed(1)}, SPAN = ${CLOUD.span.toFixed(1)}, FAR = ${CLOUD.far.toFixed(1)};
      float body(vec3 p, out float h){ // 결을 새기기 전의 큰 덩어리
        vec4 m = texture(uMap, (p.xz - uDrift) / SPAN); float e = m.r - 1.2 * smoothstep(-0.05, 0.05, m.g - uCover); h = 0.0; if (e <= 0.02) return 0.0;
        float base = LOW + 10.0 + (m.b - 0.5) * 34.0, tall = 10.0 + 50.0 * e; h = (p.y - base) / tall; if (h < -0.12 || h > 1.0) return 0.0;
        return sqrt(e) * smoothstep(-0.12, 0.16, h) * (1.0 - h * h) * 1.02;
      }
      float dens(vec3 p, float fine, out float h){
        float b = body(p, h); if (b <= 0.0) return 0.0; vec3 q = vec3(p.x - uDrift.x, p.y - uBoil, p.z - uDrift.y);
        float n = texture(uPuff, q / 90.0).r; float v = b - (1.0 - n) * 1.30; if (v <= 0.0) return 0.0;
        if (fine > 0.0) v -= (1.0 - texture(uPuff, q / 25.0 + 0.37).r) * 0.34 * fine * (1.0 - smoothstep(0.10, 0.55, v)); return clamp(v * 3.4, 0.0, 1.0);
      }
      void main(){
        ${RAY} oCol = vec4(0.0); oFar = vec4(0.0); float t0 = 0.0, t1 = FAR;
        if (abs(d.y) > 1e-4) { float a = (LOW - uEye.y) / d.y, b = (HIGH - uEye.y) / d.y; t0 = max(0.0, min(a, b)); t1 = min(t1, max(a, b)); } else if (uEye.y < LOW || uEye.y > HIGH) return; if (t0 >= t1) return;
        float clear = 1.0 - uClear.w * smoothstep(0.80, 0.90, dot(d, uClear.xyz)); if (clear < 0.02) return;
        vec3 L = uNight > 0.5 ? uMoonDir : uSunDir; float up = smoothstep(-0.14, 0.10, L.y), s = max(dot(d, L), 0.0); L = normalize(vec3(L.x, max(L.y, 0.12), L.z));
        float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), ds = max(2.4, t0 * 0.022), t = t0 + ds * grain, T = 1.0, sum = 0.0; vec3 col = vec3(0.0);
        vec3 shade = mix(uCloud, uZenith, mix(0.40, 0.46, uNight) - 0.06 * uRain) * (1.0 - 0.12 * uRain), glow = uSunCol * up * (1.0 - 0.8 * uRain) * mix(1.0, 0.35, uNight);
        for (int i = 0; i < 84; i++) {
          if (t > t1 || T < 0.02) break; vec3 p = uEye + d * t; float h, v = dens(p, 1.0 - smoothstep(180.0, 330.0, t), h); ds = max(2.4, t * 0.022);
          if (v > 0.003) {
            float k, dark = dens(p + L * 5.0, 0.0, k) * 5.0 + dens(p + L * 13.0, 0.0, k) * 9.0 + dens(p + L * 27.0, 0.0, k) * 14.0;
            float beam = exp(-dark * 0.12) * 0.72 + exp(-dark * 0.02) * 0.28, powder = 1.0 - 0.35 * exp(-v * 5.0);
            float light = clamp(beam * powder * mix(0.35, 0.86, up) + 0.24 * clamp(h, 0.0, 1.0) - 0.03, 0.0, 1.0);
            vec3 c = mix(shade, uCloud, smoothstep(0.04, 0.86, light)) + glow * beam * (0.05 + pow(s, 8.0) * 0.38);
            float air = smoothstep(100.0, FAR, t); c = mix(c, mix(uHorizon, uZenith, 1.0 - exp(-max(d.y, 0.0) * 2.6)), air * 0.78);
            float a = 1.0 - exp(-v * ds * 0.17 * (1.0 - smoothstep(FAR * 0.84, FAR, t))); col += T * a * c; sum += T * a * t; T *= 1.0 - a; t += ds;
          } else { float k; t += body(p, k) > 0.0 ? ds : ds * 1.7; }
        }
        float a = 1.0 - T; if (a < 0.004) return; oCol = vec4(col, a) * clear; oFar = vec4(sum, a, 0.0, 0.0);
      }`,
  });
  const lay = new THREE.ShaderMaterial({
    uniforms: { ...u, uCol: { value: null }, uFar: { value: null }, uDot: { value: new THREE.Vector2() }, uProj: { value: new THREE.Matrix4() }, uView: { value: new THREE.Matrix4() }, uWas: { value: new THREE.Matrix4() } }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: FULL,
    fragmentShader: `varying vec2 vUv; uniform sampler2D uCol, uFar; uniform mat4 uInv, uProj, uView, uWas; uniform vec3 uEye;
      uniform vec2 uDot;
      vec4 soft(sampler2D m, vec2 vUv){ vec2 a = uDot * 0.9, b = vec2(a.x, -a.y); return texture2D(m, vUv) * 0.28 + (texture2D(m, vUv + a) + texture2D(m, vUv - a) + texture2D(m, vUv + b) + texture2D(m, vUv - b)) * 0.18; } // 듬성듬성 재며 생긴 잔무늬를 고른다
      void main(){ ${RAY} vec4 o = uWas * vec4(d, 0.0); vec2 at = o.xy / o.w * 0.5 + 0.5; vec4 c = soft(uCol, at); if (c.a < 0.004) discard; vec2 f = soft(uFar, at).rg; vec4 q = uProj * uView * vec4(uEye + d * f.x / max(f.y, 1e-4), 1.0); gl_FragDepth = clamp(q.z / q.w * 0.5 + 0.5, 0.0, 0.99999);
        gl_FragColor = vec4(c.rgb / c.a, c.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= c.a; }`,
  });
  const quad = new THREE.Mesh(tri, march), stage = new THREE.Scene(), flat = new THREE.Camera(); quad.frustumCulled = false; stage.add(quad); const pools = new Map(), CUT = new THREE.Vector4(), TURN = new THREE.Quaternion(), AT = new THREE.Vector3();
  const mesh = new THREE.Mesh(tri, lay); mesh.frustumCulled = false; mesh.renderOrder = -7; scene.add(mesh); // 물(-8) 다음, 빛·비·꽃잎보다 먼저
  //  장면을 그리기 시작하기 전에 먼저 그려 둔다. 도중에 다른 그림으로 갔다 오면 그래픽 장치가 장면을 통째로 옮겨 적느라 훨씬 느리다
  scene.onBeforeRender = (renderer, _, camera) => {
    if (!mesh.visible) return;
    const into = renderer.getRenderTarget(); if (into) SIZE.set(into.width, into.height); else renderer.getDrawingBufferSize(SIZE); const H = Math.min(SIZE.y, ROWS[quality()]), W = Math.max(1, Math.round(H * SIZE.x / SIZE.y));
    let P = pools.get(camera); if (!P) { P = new THREE.WebGLRenderTarget(W, H, { count: 2, type: THREE.HalfFloatType, depthBuffer: false }); pools.set(camera, P); } P.setSize(W, H); P.scissorTest = false;
    if (!into && renderer.getScissorTest()) { renderer.getScissor(CUT); renderer.getSize(SIZE); const kx = W / SIZE.x, ky = H / SIZE.y, x = Math.max(0, Math.floor(CUT.x * kx) - 3), y = Math.max(0, Math.floor(CUT.y * ky) - 3); P.scissor.set(x, y, Math.min(W, Math.ceil((CUT.x + CUT.z) * kx) + 3) - x, Math.min(H, Math.ceil((CUT.y + CUT.w) * ky) + 3) - y); P.scissorTest = true; } // 창으로 볼 때는 창이 보이는 네모만 계산한다
    //  구름은 멀고 느리다: 한 장 걸러 한 번만 재고, 사이에는 지난 그림을 지금 보는 쪽으로 돌려 놓는다. 가만히 있으면 더 드물게, 휙 돌아보면 매번
    const K = P.kept ||= { n: 99, w: 0, h: 0, q: new THREE.Quaternion(), p: new THREE.Vector3(), was: new THREE.Matrix4(), f: 0 }; camera.getWorldQuaternion(TURN); AT.setFromMatrixPosition(camera.matrixWorld); const turn = TURN.angleTo(K.q), gone = AT.distanceTo(K.p), hold = !P.scissorTest && !into && K.w === W && K.h === H && K.f === camera.projectionMatrix.elements[5] && turn < 0.03 && gone < 1.5 && (K.n += 1) <= (turn < 1e-4 && gone < 0.01 ? 3 : 1);
    u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uEye.value.setFromMatrixPosition(camera.matrixWorld); const L = lay.uniforms; L.uCol.value = P.textures[0]; L.uFar.value = P.textures[1]; L.uDot.value.set(1 / W, 1 / H); L.uProj.value.copy(camera.projectionMatrix); L.uView.value.copy(camera.matrixWorldInverse); lay.uniformsNeedUpdate = true;
    if (hold) { L.uWas.value.copy(K.was); return; } Object.assign(K, { n: P.scissorTest || into ? 99 : 0, w: W, h: H, f: camera.projectionMatrix.elements[5] }); K.q.copy(TURN); K.p.copy(AT); L.uWas.value.copy(K.was.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const keep = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(P); renderer.render(stage, flat); renderer.setRenderTarget(into); renderer.autoClear = keep;
  };
  let cover = null, T = null;
  /** time: 구름이 흐른 시간(초). 함께하기에서는 서버 시간이라 모두 같은 구름을 본다. want: 하늘을 덮는 정도 0~1 */
  function update(dt, time, want, shared) {
    if (T === null || !shared || Math.abs(time - T) > 20) T = time; else T += dt + (time - T - dt) * Math.min(1, dt * 0.5); // 서버 시계를 고칠 때 툭 튀지 않게
    cover = cover === null ? want : cover + Math.max(-dt * 0.12, Math.min(dt * 0.12, want - cover)); u.uCover.value = cover * 1.1 - 0.05; u.uDrift.value.set(CLOUD.wind[0] * T % CLOUD.span, CLOUD.wind[1] * T % CLOUD.span); u.uBoil.value = T * 0.12 % 450; mesh.visible = cover > 0.01;
  }
  return { update, mesh, pools, u, get cover() { return cover; }, get time() { return T; } };
}
