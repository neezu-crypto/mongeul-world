// 하늘(그러데이션·해·달·별·구름)과 물(잔물결·반짝임·물가 거품)
import * as THREE from './vendor/three.module.min.js';

const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  uniform sampler2D uNz; float vn(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(uNz, (i + f*f*(3.0-2.0*f) + 0.5) / 256.0).r; }
`;

//  무늬 표: 점마다 네 귀퉁이를 계산하던 것을 미리 적어 두고 한 번에 읽는다. 하늘과 물이 화면을 가득 채워 이 계산이 가장 무거웠다
const nz = (() => {
  const N = 256, d = new Uint16Array(N * N), F = Math.fround, fr = (v) => F(v - Math.floor(v));
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { let x = fr(F((i < 128 ? i : i - N) * F(123.34))), y = fr(F((j < 128 ? j : j - N) * F(345.45))); const k = F(F(x * F(x + F(34.345))) + F(y * F(y + F(34.345)))); x = F(x + k); y = F(y + k); d[j * N + i] = THREE.DataUtils.toHalfFloat(fr(F(x * y))); }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { value: t };
})();

export function createSky(shared) {
  const u = {
    uTime: shared.uTime, uHorizon: shared.uFogColor, uNz: nz,
    uZenith: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) }, uNight: { value: 0 },
    uDrift: { value: 0 }, uClear: { value: new THREE.Vector4(0, 1, 0, 0) }, uBow: { value: new THREE.Vector4(0, -1, 0, 0) }, uRain: { value: 0 }, // 구름이 흐른 만큼, 모양 구름 둘레의 구름 걷기
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }`,
    fragmentShader: `
      uniform float uTime, uNight, uDrift, uRain; uniform vec4 uClear, uBow; uniform vec3 uHorizon, uZenith, uCloud, uSunCol, uSunDir, uMoonDir; varying vec3 vD;
      ${NOISE}
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += vn(p) * a; p = p * 2.03 + 17.1; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vD); float h = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uZenith, 1.0 - exp(-h * 2.6));
        float s = max(dot(d, uSunDir), 0.0), up = smoothstep(-0.12, 0.02, uSunDir.y), over = smoothstep(-0.01, 0.03, d.y);
        col += uSunCol * (pow(s, 6.0) * 0.16 + pow(s, 48.0) * 0.30) * up * over;
        // 별
        if (uNight > 0.01) {
          vec2 g0 = d.xz / (1.0 + d.y); float rise = smoothstep(0.05, 0.35, h);
          // 은하수
          float band = dot(d, normalize(vec3(0.62, 0.16, 0.77))), mw = exp(-band * band * 26.0) * (0.35 + 0.95 * fbm(g0 * 5.0 + 3.0)) * (1.0 - 0.75 * exp(-band * band * 380.0) * smoothstep(0.35, 0.65, fbm(g0 * 9.0)));
          col += (vec3(0.20, 0.24, 0.46) * mw + vec3(0.20, 0.10, 0.20) * mw * mw) * 0.42 * uNight * rise;
          // 큰 별과 잔별
          for (int k = 0; k < 2; k++) {
            float fk = float(k); vec2 q = g0 * (46.0 + fk * 62.0) + fk * 9.7, id = floor(q); float r = h21(id), r2 = h21(id + 5.3);
            vec2 c = fract(q) - 0.5 - (vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5) * 0.6;
            float tw = 0.70 + 0.30 * sin(uTime * (0.6 + r2 * 1.4) + r2 * 40.0), big = 0.35 + 0.65 * r2 * r2;
            vec3 tone = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.90, 0.74), h21(id + 1.7));
            col += tone * step(0.80 - fk * (0.02 + 0.35 * clamp(mw, 0.0, 1.0)), r) * smoothstep(0.05 + 0.05 * big, 0.01, length(c)) * tw * big * (1.0 - fk * 0.45) * uNight * rise;
          }
        }
        // 달
        float m = max(dot(d, uMoonDir), 0.0), mu = smoothstep(-0.05, 0.1, uMoonDir.y) * over;
        col += vec3(0.55, 0.62, 0.95) * pow(m, 60.0) * 0.28 * mu * uNight;
        vec3 mo = (d - uMoonDir * m) * 46.0; float sea = smoothstep(0.42, 0.68, vn(mo.xy * 1.5 + 4.0) * 0.7 + vn(mo.xy * 3.6) * 0.3);
        col = mix(col, mix(vec3(1.0, 0.95, 0.80), vec3(0.88, 0.82, 0.74), sea * 0.7), smoothstep(0.99885, 0.99900, m) * mu * uNight);
        // 해
        col = mix(col, mix(uSunCol, vec3(1.0, 0.98, 0.9), 0.65), smoothstep(0.99885, 0.99915, s) * up * over);
        // 아주 높은 곳의 엷은 구름. 뭉게구름은 clouds.js가 입체로 띄우고, 비가 오면 이 구름이 하늘을 덮는다
        float veil = smoothstep(0.03, 0.22, h) * (1.0 - uClear.w * smoothstep(0.84, 0.93, dot(d, uClear.xyz))); if (veil > 0.0) {
        vec2 cp = d.xz / (d.y + 0.22) * mix(vec2(0.55, 1.5), vec2(1.25), uRain) + vec2(uDrift * 0.006, uDrift * 0.0025);
        float n = fbm(cp), n2 = fbm(cp + vec2(0.10, 0.14));
        float cl = smoothstep(0.47 - 0.34 * uRain, 0.70 - 0.24 * uRain, n) * veil;
        vec3 cc = mix(uCloud, uZenith, clamp((n2 - n) * 1.6 + 0.12, 0.0, 0.45)) + uSunCol * pow(s, 5.0) * 0.22 * up;
        col = mix(col, cc, cl * mix(mix(0.40, 0.86, uRain), mix(0.26, 0.88, uRain), uNight)); }
        // 무지개: 해 맞은편 하늘에 걸린 고운 띠와, 그 바깥의 옅은 두 번째 띠
        if (uBow.w > 0.01) {
          float a = acos(clamp(dot(d, uBow.xyz), -1.0, 1.0)), q = (a - 0.66) / 0.085, q2 = (0.92 - a) / 0.11;
          vec3 rc = clamp(abs(mod(vec3(0.0, 4.0, 2.0) + (1.0 - q) * 4.7, 6.0) - 3.0) - 1.0, 0.0, 1.0), rc2 = clamp(abs(mod(vec3(0.0, 4.0, 2.0) + (1.0 - q2) * 4.7, 6.0) - 3.0) - 1.0, 0.0, 1.0);
          float b1 = smoothstep(0.0, 0.18, q) * smoothstep(1.0, 0.82, q), b2 = smoothstep(0.0, 0.2, q2) * smoothstep(1.0, 0.8, q2), low = smoothstep(-0.01, 0.10, d.y);
          col += vec3(0.05) * smoothstep(0.70, 0.45, a) * uBow.w * low;
          col = mix(col, mix(rc, vec3(1.0, 0.98, 0.94), 0.34), b1 * 0.62 * uBow.w * low); col = mix(col, mix(rc2, vec3(1.0), 0.45), b2 * 0.20 * uBow.w * low);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), mat);
  mesh.frustumCulled = false; mesh.renderOrder = 10; // 땅과 나무를 먼저 그려, 가려진 하늘은 계산하지 않는다
  return { mesh, u };
}

/** 등대 빛이 닿은 정도. uBeam: 등대 x·z, 빛의 방향(각), 밝기 */
export const BEAM = `float beamAt(vec2 p, vec4 b){ vec2 d = p - b.xy; float r = length(d) + 0.001, side = abs(d.x * sin(b.z) + d.y * cos(b.z)) / r; return b.w * smoothstep(0.21, 0.03, side) * smoothstep(5.0, 26.0, r) * (1.0 - smoothstep(95.0, 185.0, r)); }`;

export function createWater({ size, y, half, heightAt, shared, sky, inland, isles }) {
  // 물 깊이 지도: 물가 거품과 얕은 물 색에 쓴다
  const N = 384, data = new Uint16Array(N * N * 4), span = half + 40, HF = THREE.DataUtils.toHalfFloat, ONE = HF(1), deepOf = (h) => HF(Math.max(-1, Math.min(40, y - h))); // 깊이를 m 그대로 담는다
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const x = ((i + 0.5) / N * 2 - 1) * span, z = ((j + 0.5) / N * 2 - 1) * span;
    data[(j * N + i) * 4] = deepOf(heightAt(x, z));
    data[(j * N + i) * 4 + 1] = HF(inland(x, z)); data[(j * N + i) * 4 + 3] = ONE;
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  //  나중에 더한 섬은 256칸 그림 하나씩. r 깊이 · g 호수 · b 늘 어는 곳
  const M = 256, A = isles.list.map((q) => { const d = new Uint16Array(M * M * 4), s = q.r + 8; for (let j = 0; j < M; j += 1) for (let i = 0; i < M; i += 1) { const x = q.x + ((i + 0.5) / M * 2 - 1) * s, z = q.z + ((j + 0.5) / M * 2 - 1) * s, k = (j * M + i) * 4, l = isles.lake(q, x, z); d[k] = deepOf(isles.heightAt(x, z)); d[k + 1] = d[k + 2] = HF(l); d[k + 3] = ONE; } const t = new THREE.DataTexture(d, M, M, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, at: new THREE.Vector3(q.x, q.z, s) }; });
  const none = new THREE.Vector3(9e4, 9e4, 1), iu = { uIsle0: { value: A[0]?.t || tex }, uIsle1: { value: A[1]?.t || tex }, uAt0: { value: A[0]?.at || none }, uAt1: { value: A[1]?.at || none } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...shared, ...iu, uNz: nz, uDepth: { value: tex }, uSpan: { value: span }, uZenith: sky.u.uZenith, uSunCol: sky.u.uSunCol, uSunDir: sky.u.uSunDir, uMoonDir: sky.u.uMoonDir, uNight: sky.u.uNight },
    vertexShader: `varying vec3 vW; varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      uniform vec4 uBeam; uniform sampler2D uDepth; uniform float uSpan, uTime, uFogNear, uFogFar, uNight, uIce; uniform vec3 uTint, uFogColor, uZenith, uSunCol, uSunDir, uMoonDir;
      varying vec3 vW; varying float vZ; uniform sampler2D uIsle0, uIsle1; uniform vec3 uAt0, uAt1;
      vec4 seaAt(vec2 p){ vec2 a = (p - uAt0.xy) / uAt0.z, b = (p - uAt1.xy) / uAt1.z; if (max(abs(a.x), abs(a.y)) < 1.0) return texture2D(uIsle0, a * 0.5 + 0.5); if (max(abs(b.x), abs(b.y)) < 1.0) return texture2D(uIsle1, b * 0.5 + 0.5); vec2 uv = p / uSpan * 0.5 + 0.5; return max(abs(uv.x - 0.5), abs(uv.y - 0.5)) < 0.5 ? texture2D(uDepth, uv) : vec4(40.0, 0.0, 0.0, 1.0); }
      ${NOISE}
      ${BEAM}
      vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 17.0 + 3.1)); }
      //  얼음장 하나하나: 칸의 이름(xy)과 금까지의 거리(z)
      vec3 floe(vec2 p){ vec2 i = floor(p), f = fract(p), mg = vec2(0.0), mr = vec2(0.0); float md = 9.0; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 q = vec2(float(a), float(b)), r = q + 0.15 + 0.7 * h22(i + q) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = q; } }
        float e = 9.0; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 q = mg + vec2(float(a), float(b)), r = q + 0.15 + 0.7 * h22(i + q) - f; if (dot(mr - r, mr - r) > 0.0001) e = min(e, dot(0.5 * (mr + r), normalize(r - mr))); } return vec3(i + mg, e); }
      float wave(vec2 p){ return vn(p * 0.55 + uTime * vec2(0.16, 0.10)) + 0.55 * vn(p * 1.25 - uTime * vec2(0.13, 0.19)); }
      void main(){
        vec4 sea = seaAt(vW.xz); float depth = sea.r, iced = max(uIce, sea.b);
        float fade = 1.0 / (1.0 + vZ * vZ * 0.0012), e = 0.35;
        float w0 = wave(vW.xz), wx = wave(vW.xz + vec2(e, 0.0)), wz = wave(vW.xz + vec2(0.0, e));
        vec3 n = normalize(vec3((w0 - wx) * 0.55 * fade, 1.0, (w0 - wz) * 0.55 * fade));
        vec3 v = normalize(cameraPosition - vW);
        float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 body = mix(mix(mix(vec3(0.42, 0.80, 0.74), vec3(0.20, 0.59, 0.65), smoothstep(0.0, 2.6, depth)), vec3(0.10, 0.42, 0.57), smoothstep(1.6, 9.0, depth)), vec3(0.055, 0.245, 0.43), smoothstep(8.0, 25.0, depth)) * uTint;
        vec3 col = mix(body, mix(uZenith, uFogColor, 0.6), 0.12 + 0.72 * fr);
        col += (w0 - 0.78) * 0.09 * fade * uTint;
        // 해·달빛 윤슬
        vec3 L = uNight > 0.5 ? uMoonDir : uSunDir; vec3 hv = normalize(L + v);
        vec3 n2 = normalize(vec3((w0 - wx) * 0.9, 1.0, (w0 - wz) * 0.9));
        float sp = pow(max(dot(n2, hv), 0.0), 140.0) * smoothstep(-0.02, 0.12, L.y);
        col += mix(uSunCol, vec3(0.75, 0.82, 1.0), uNight) * sp * 0.75;
        // 물가에 번지는 잔물결
        float ed = depth + (vn(vW.xz * 0.9) - 0.5) * 0.25;
        float ring = smoothstep(0.75, 1.0, sin(ed * 9.0 + uTime * 0.8)) * (1.0 - smoothstep(0.10, 0.75, ed)) * 0.5;
        float foam = max(ring, 1.0 - smoothstep(0.0, 0.10, ed));
        col = mix(col, vec3(1.0) * mix(uTint, vec3(1.0), 0.25), foam * 0.6);
        float a = max(mix(0.42, 0.93, smoothstep(0.0, 1.8, depth)), max(fr * 0.95, foam * 0.6));
        float lake = iced > 0.0 ? sea.g : 0.0;
        if (lake > 0.5) {
          vec2 wob = vec2(vn(vW.xz * 0.5), vn(vW.zx * 0.5 + 9.0)) * 0.9; vec3 c = floe((vW.xz + wob) / 5.5); vec2 mid = (c.xy + 0.5) * 5.5; float keep = seaAt(mid).g, id = h21(c.xy + 5.0);
          // 물가부터 얼어 들어간다
          float grow = smoothstep(0.0, 0.10, iced * 1.3 - 0.2 * smoothstep(0.0, 3.0, depth) - 0.08 * id), gap = (1.0 - smoothstep(0.62, 0.8, keep)) * 0.16 + (1.0 - iced) * 0.10;
          float ice = grow * step(0.28 + 0.36 * id, keep) * smoothstep(gap - 0.012, gap + 0.012, c.z + 0.001);
          float far = 1.0 / (1.0 + vZ * vZ * 0.0009), blot = vn(vW.xz * 0.16) * 0.6 + vn(vW.xz * 0.5 + 4.0) * 0.4;
          vec3 ib = mix(vec3(0.76, 0.91, 0.97), vec3(0.50, 0.76, 0.90), smoothstep(0.1, 2.6, depth) * 0.85) * (0.97 + 0.06 * id); ib = mix(ib, vec3(0.93, 0.97, 1.0), smoothstep(0.54, 0.66, blot) * 0.85);
          float crack = (1.0 - smoothstep(0.010, 0.026, c.z)) * smoothstep(0.38, 0.55, vn(vW.xz * 0.21 + 30.0)) * far; ib = mix(ib, vec3(1.0), crack * 0.8); ib = mix(ib, vec3(0.30, 0.55, 0.72), (1.0 - smoothstep(gap, gap + 0.03, c.z)) * step(0.02, gap) * 0.5);
          float hair = 1.0 - smoothstep(0.0, 0.035, abs(sin(vW.x * 0.33 + vW.z * 0.21 + 2.4 * vn(vW.xz * 0.12)))); ib += hair * 0.05 * far; ib *= uTint;
          float fi = pow(1.0 - max(v.y, 0.0), 3.0); vec3 ic = mix(ib, mix(uZenith, uFogColor, 0.75), 0.05 + 0.42 * fi); vec3 ni = normalize(vec3((w0 - 0.78) * 0.05 * far + (blot - 0.5) * 0.06, 1.0, (vn(vW.zx * 0.7) - 0.5) * 0.06));
          ic += mix(uSunCol, vec3(0.75, 0.82, 1.0), uNight) * pow(max(dot(ni, hv), 0.0), 220.0) * smoothstep(-0.02, 0.12, L.y) * 0.55; ic = mix(ic, vec3(0.97, 0.99, 1.0) * uTint, (1.0 - smoothstep(0.02, 0.16, depth)) * 0.8);
          col = mix(col, ic, ice); a = mix(a, 1.0, ice);
        }
        if (uBeam.w > 0.0) { // 등대: 빛줄기가 지나는 물길이 환해지고 물결마루가 금빛으로 반짝인다
          float r = distance(vW.xz, uBeam.xy), k = beamAt(vW.xz, uBeam), near = uBeam.w * 0.16 * exp(-r * 0.035), crest = smoothstep(0.80, 1.18, w0);
          vec3 lit = vec3(1.0, 0.80, 0.46); vec3 glow = mix(vec3(0.34, 0.50, 0.44), vec3(1.0, 0.90, 0.62), crest * 0.85); col = mix(col, max(col, glow), min(k, 1.0) * 0.86) + lit * k * 0.06 + lit * near * (0.35 + crest); a = max(a, min(0.96, k * 1.2));
        }
        float f = smoothstep(uFogNear, uFogFar, vZ);
        gl_FragColor = vec4(mix(col, uFogColor, f), max(a, f));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 8, 8).rotateX(-Math.PI / 2), mat);
  mesh.renderOrder = -8; // 비치는 것 가운데 맨 먼저: 그 위에 구름(-7)과 빛이 겹친다
  mesh.position.y = y; mesh.frustumCulled = false; mesh.onBeforeRender = (r, s, cam) => { mesh.position.x = Math.round(cam.position.x / 40) * 40; mesh.position.z = Math.round(cam.position.z / 40) * 40; mesh.updateMatrixWorld(); }; // 바다는 늘 카메라를 따라온다. 물결은 월드 자리로 계산해 흐트러지지 않는다
  return mesh;
}
