// 온실집 비닐: 살과 살 사이에 팽팽하게 씌운 반투명 막. 가장자리 주름, 가운데 처짐, 등불과 하늘빛에 번들거리는 윤기를 셰이더로 그린다
import * as THREE from './vendor/three.module.min.js';
export function createFilm({ uSnow, uWet, uDrip, uTime }, glass) {
  const uniforms = { uSky: { value: new THREE.Color(1, 1, 1) }, uDay: { value: 1 }, uLamp: { value: 0 }, uAt: { value: new THREE.Vector3() }, uSnow, uWet, uDrip, uTime };
  const src = { uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aT; attribute vec3 aB; attribute vec4 aK; varying vec2 vUv; varying vec3 vP, vN, vT, vB; varying vec4 vK;
      void main() { vUv = uv; vP = position; vN = normal; vT = aT; vB = aB; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uSky, uAt; uniform float uDay, uLamp, uSnow, uWet, uDrip, uTime; varying vec2 vUv; varying vec3 vP, vN, vT, vB; varying vec4 vK; // vK: 가로·세로 길이, 무늬 번호, 진하기
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
      float bump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float lumps(vec2 p) { return 0.55 * bump(p) + 0.30 * bump(p * 2.3 + 7.1) + 0.15 * bump(p * 5.1 + 3.7); }
      float crease(float x, float w) { float s = abs(fract(x) - 0.5) * 2.0; return exp(-s * s / w); }
      float high(vec2 p) { vec2 e = min(p, 1.0 - p), m = p * vK.xy; float s = vK.z * 1.7;
        float a = exp(-e.x * vK.x * 3.2) * sin(m.y * 15.0 + s * 3.0 + 1.6 * sin(m.y * 4.3 + s)), b = exp(-e.y * vK.y * 3.2) * sin(m.x * 14.0 + s * 5.0 + 1.6 * sin(m.x * 3.7 + s));
        float c = crease(m.x * 0.42 + m.y * 0.31 + s * 0.37 + 0.10 * sin(m.y * 2.6 + s), 0.012) + 0.8 * crease(m.x * 0.33 - m.y * 0.47 + s * 0.61 + 0.08 * sin(m.x * 3.1), 0.010);
        return 0.030 * a + 0.030 * b + 0.030 * c - 0.09 * sin(p.x * 3.1416) * sin(p.y * 3.1416); }
      //  물방울 하나: x 덮인 정도, y 안쪽 위치(위 -1 ~ 아래 1), z 하이라이트
      vec3 blob(vec2 q, float r, float px) { float l = length(q) / r, m = smoothstep(1.0 + px / r, 1.0 - px / r, l); return vec3(m, clamp(-q.y / r, -1.0, 1.0) * m, m * smoothstep(0.42, 0.18, length(q / r - vec2(-0.32, 0.36)))); }
      vec3 beads(vec2 m, float cell, float amt, float px) { m.x += cell * 5.0 * hash(vec2(floor(m.y / cell), vK.z + 5.0)); vec2 i = floor(m / cell), o = vec2(hash(i + vK.z), hash(i + 17.3 + vK.z)); float w = hash(i + 41.7 + vK.z), grow = smoothstep(0.0, 0.22, amt - w); if (grow <= 0.0) return vec3(0.0); vec2 q = m - (i + 0.30 + 0.40 * o) * cell; q.x *= 1.0 + 0.25 * o.x; return blob(q, cell * (0.09 + 0.20 * o.y * o.y) * (0.4 + 0.6 * grow), px); }
      //  흘러내리는 방울: 잠깐 맺혀 있다가 또르르 미끄러지고 뒤에 물길을 남긴다
      vec4 drip(vec2 m, float px) { float cell = 0.24, i = floor(m.x / cell), a = hash(vec2(i, vK.z)), b = hash(vec2(i + 9.0, vK.z)), T = uTime / (5.0 + 6.0 * a) + b * 7.0, turn = floor(T), t = fract(T), on = step(hash(vec2(i + turn * 3.1, vK.z + 2.0)), uDrip * 0.75);
        float go = clamp(t * 1.25 + 0.05 * sin(t * 25.0), 0.0, 1.3), y = vK.y * (1.04 - 1.15 * go), x0 = (i + 0.3 + 0.4 * hash(vec2(i, turn + vK.z))) * cell, x = x0 + 0.012 * sin(m.y * 17.0 + a * 9.0); vec2 q = vec2(m.x - x, m.y - y); q.y *= q.y > 0.0 ? 0.62 : 1.0;
        vec3 k = blob(q, 0.017 + 0.008 * b, px) * on; float tail = on * smoothstep(0.006 + px, 0.006 - px, abs(m.x - x)) * step(y, m.y) * exp(-(m.y - y) * 2.6); return vec4(k, tail); }
      void main() {
        float d = 0.006, h = high(vUv); vec3 n = normalize(vN - vT * (high(vUv + vec2(d / vK.x, 0.0)) - h) / d - vB * (high(vUv + vec2(0.0, d / vK.y)) - h) / d);
        vec3 v = normalize(cameraPosition - vP), l = uAt - vP; float r = length(l); l /= r; float f = pow(1.0 - abs(dot(n, v)), 2.5), s = pow(max(dot(n, normalize(v + l)), 0.0), 46.0), s2 = pow(max(dot(n, normalize(v + l)), 0.0), 9.0), up = pow(max(dot(reflect(-v, n), normalize(vec3(0.35, 0.55, 0.45))), 0.0), 14.0);
        vec2 e = min(vUv, 1.0 - vUv) * vK.xy; float hem = exp(-min(e.x, e.y) * 9.0); // 살에 닿은 자리는 겹쳐서 더 뽀얗다
        vec3 milk = mix(uSky, vec3(1.0), 0.25 + 0.45 * uDay), warm = vec3(1.0, 0.66, 0.36) * uLamp; float lit = uLamp / (1.0 + r * r * 0.10);
        vec3 bend = n - vN; float fold = clamp(dot(bend, vT) * 0.9 + dot(bend, vB) * 1.3, -1.0, 1.0); // 주름의 밝은 쪽과 그늘진 쪽
        float a = vK.w * (0.23 + 0.30 * f + 0.13 * hem + 0.10 * uDay + 0.16 * lit); vec3 c = milk * (0.75 + 0.35 * uDay) + warm * (0.10 + 0.42 / (1.0 + r * r * 0.12));
        c *= 1.0 + fold * 0.55; a += vK.w * abs(fold) * (0.20 + 0.16 * uDay); float shine = vK.w * (s * lit * 0.55 + s2 * lit * 0.22 + up * (0.10 + 0.42 * uDay)); a = clamp(a + shine, 0.0, 0.86); c = mix(c, mix(vec3(1.0), vec3(1.0, 0.76, 0.50), uLamp * (1.0 - uDay)), clamp(shine * 1.5, 0.0, 1.0));
        if (uWet > 0.004) {
          vec2 m = vUv * vK.xy; float px = max(length(fwidth(m)) * 0.6, 0.0004), far = smoothstep(0.022, 0.007, px); vec3 b1 = beads(m, 0.165, uWet * 0.80, px), b2 = beads(m + 3.7, 0.092, uWet * 0.70, px), dr = b1.x > b2.x ? b1 : b2; vec4 run = drip(m, px); if (run.x > dr.x) dr = run.xyz;
          vec3 lo = mix(uSky * 1.15 + 0.10, vec3(1.0), 0.35 + 0.35 * uDay), hi = mix(uSky * 0.45, vec3(0.42, 0.60, 0.74), uDay * 0.8); // 방울 속 풍경은 뒤집혀 위가 어둡고 아래가 밝다
          vec3 drop = mix(hi, lo, smoothstep(-0.75, 0.55, dr.y)) + warm * 0.30 / (1.0 + r * r * 0.10); drop = mix(drop, vec3(1.0, 0.98, 0.94) * (0.55 + 0.45 * max(uDay, uLamp)), dr.z);
          float tail = run.w * (1.0 - dr.x) * far; c = mix(c, lo, tail * 0.7); a = mix(a, max(a, 0.42), tail); float k = dr.x * far; c = mix(c, drop, k); a = mix(a, 0.62 + 0.36 * dr.z, k); a = min(a + 0.05 * uWet * (1.0 - k), 0.97); // 멀어서 점이 될 자리는 옅게 흐린다
        }
        //  눈: 지붕은 처마 쪽부터 덮여 올라가고(용마루 둘레는 난로 온기로 조금 남는다), 선 비닐은 아래쪽에 소복이 쌓인다
        if (uSnow > 0.002) {
          float k, deep, rim; if (vN.y < -0.5) { float d = lumps(vP.xz * vec2(1.3, 1.1)) * 0.60 + abs(vP.x) / 4.05 * 0.42 + 0.06 * hem, line = 0.90 - uSnow * 0.47; rim = d - line; k = smoothstep(-0.006, 0.006, rim) * smoothstep(0.0, 0.08, uSnow); deep = clamp((d - line) * 2.4, 0.0, 1.0) * (0.55 + 0.45 * sin(vUv.x * 3.1416) * sin(vUv.y * 3.1416)); }
          else { float w = dot(vP, vT), y = vP.y - (vP.y > 2.75 ? 2.84 : 0.98), top = uSnow * (0.11 + 0.17 * lumps(vec2(w * 1.5 + vN.x * 9.0 + vN.z * 5.0, 3.0))); rim = (top - y) * 1.2; k = smoothstep(-0.006, 0.006, rim) * smoothstep(0.0, 0.08, uSnow); deep = clamp((top - y) * 6.0, 0.0, 1.0); }
          float puff = (lumps(vP.xz * 1.9 + vP.y * 1.3 + 0.10) - lumps(vP.xz * 1.9 + vP.y * 1.3)) * 2.6; // 뭉친 눈의 밝은 쪽과 그늘진 쪽
          float tone = clamp(deep * 0.55 + smoothstep(0.02, 0.16, puff) * 0.45, 0.0, 1.0); vec3 day = mix(vec3(1.0, 1.0, 1.0), vec3(0.80, 0.86, 0.93), tone) * (0.62 + 0.38 * uSky), night = mix(uSky * 0.9 + 0.30, uSky * 0.7 + 0.17, tone);
          vec3 snow = mix(night, day, clamp(uDay * 1.2, 0.0, 1.0)) + warm * (0.05 + 0.30 / (1.0 + r * r * 0.14)) * (1.0 - 0.4 * tone); snow *= mix(0.62, 1.0, smoothstep(0.004, 0.020, rim)); // 가장자리에 그림체와 같은 얇은 선
          c = mix(c, snow, k); a = mix(a, 0.97, k); a += (1.0 - k) * 0.10 * uSnow;
        }
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` };
  if (glass) tempered(src, glass); const mat = new THREE.ShaderMaterial(src);
  /** panels: [가운데, 가로 방향, 세로 방향, 안쪽을 보는 방향, 가로, 세로, 진하기] */
  const mesh = (panels) => { const P = [], N = [], U = [], T = [], B = [], K = [], I = []; panels.forEach(([c, t, b, n, w, h, k], i) => { const o = P.length / 3; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { for (let q = 0; q < 3; q += 1) P.push(c[q] + t[q] * (x - 0.5) * w + b[q] * (y - 0.5) * h); N.push(...n); T.push(...t); B.push(...b); U.push(x, y); K.push(w, h, i * 1.37 + 0.6, k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); const g = new THREE.BufferGeometry(), F = (a, m) => new THREE.BufferAttribute(new Float32Array(a), m); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(U, 2)); g.setAttribute('aT', F(T, 3)); g.setAttribute('aB', F(B, 3)); g.setAttribute('aK', F(K, 4)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.renderOrder = -4; return m; };
  return { uniforms, mesh };
}
/** 온실집 방에 맞춘 비닐 조각: 지붕은 서까래 사이마다, 박공은 세모 대신 띠로, 창은 살 사이마다 */
export function greenhousePanels(D) {
  const out = [], ribs = [-4, -2.6, -1.2, 0.2, 1.6, 3.0, 4], L = Math.hypot(4.05, 1.6), sx = 4.05 / L, sy = 1.6 / L;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) for (const q of [0.253, 0.747]) { const z = (ribs[i] + ribs[i + 1]) / 2, w = ribs[i + 1] - ribs[i]; out.push([[s * 4.05 * (1 - q), 2.86 + 1.6 * q, z], [0, 0, 1], [-s * sx, sy, 0], [-s * sy, -sx, 0], w, L * (q < 0.5 ? 0.506 : 0.494), 1]); }
  for (const P of D.panes) { const n = [Math.sin(P.ry), 0, Math.cos(P.ry)], t = [n[2], 0, -n[0]], k = (P.bars || 1) + 1; for (let i = 0; i < k; i += 1) for (const y of [-0.25, 0.25]) { const a = ((i + 0.5) / k - 0.5) * P.w; out.push([[P.x + t[0] * a + n[0] * 0.025, P.y + y * P.h, P.z + t[2] * a + n[2] * 0.025], t, [0, 1, 0], n, P.w / k, P.h / 2, 0.62]); } }
  return out;
}

/** 움직이는 배의 유리천장: 같은 비·눈을 쓰되 주름 없이 맑고, 자리는 배를 따라 움직이며, 눈은 꼭대기부터 고르게 덮인다 */
function tempered(m, shared) {
  Object.assign(m.uniforms, { uEye: { value: new THREE.Vector3() }, uCap: { value: 1 }, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar });
  const swap = (k, a, b) => { if (!m[k].includes(a)) throw new Error('film: ' + a); m[k] = m[k].replace(a, b); };
  swap('vertexShader', 'projectionMatrix * viewMatrix * vec4', 'projectionMatrix * modelViewMatrix * vec4');
  swap('fragmentShader', 'uniform vec3 uSky, uAt;', 'uniform vec3 uSky, uAt, uEye; uniform float uCap, uFogNear, uFogFar;');
  swap('fragmentShader', 'cameraPosition - vP', 'uEye - vP');
  swap('fragmentShader', 'return 0.030 * a + 0.030 * b + 0.030 * c - 0.09 * sin(p.x * 3.1416) * sin(p.y * 3.1416);', 'return 0.002 * (a + b) - 0.012 * sin(p.x * 3.1416) * sin(p.y * 3.1416);');
  //  비스듬히 지나가는 유리의 반짝임
  swap('fragmentShader', 'if (uWet > 0.004) {', `{ float g = fract((vP.z + vP.x * 0.8) * 0.21 + uEye.z * 0.02 + uEye.x * 0.015), w = smoothstep(0.0, 0.02, g) * smoothstep(0.13, 0.11, g) + 0.6 * smoothstep(0.17, 0.18, g) * smoothstep(0.215, 0.205, g); c = mix(c, vec3(1.0) * (0.45 + 0.55 * uDay), w * 0.6); a += w * (0.05 + 0.11 * uDay); }
        if (uWet > 0.004) {`);
  swap('fragmentShader', '+ abs(vP.x) / 4.05 * 0.42 + 0.06 * hem, line = 0.90 - uSnow * 0.47;', '+ (1.0 - abs(vP.x) / 2.1) * 0.16 + 0.12, line = 0.92 - uSnow * 0.86;');
  swap('fragmentShader', 'gl_FragColor = vec4(c, a);', 'gl_FragColor = vec4(c, min(a, uCap) * (1.0 - smoothstep(uFogNear, uFogFar, length(uEye - vP))));');
}
