// 누워서 하늘 보기: 풀밭에 누운 시선, 모양 구름, 별자리, 별똥별, 새 떼
import * as THREE from './vendor/three.module.min.js';
import { drawFish, FISH } from './fishing.js?v=194';
import { blossom } from './garden.js?v=194';

const KEY = 'fow:sky:v1', TAU = Math.PI * 2, EYE = 0.42;
export const CLOUDS = {
  mong: { name: '몽실이 구름', say: '몽실이를 닮은 구름이에요', hint: '낮에 누워 있으면 지나가요' },
  heart: { name: '하트 구름', say: '하트 구름이 떴어요', hint: '낮에 누워 있으면 지나가요' },
  whale: { name: '고래 구름', say: '고래가 하늘을 헤엄쳐요', hint: '낮에 누워 있으면 지나가요' },
  rabbit: { name: '토끼 구름', say: '귀가 긴 토끼 구름이에요', hint: '낮에 누워 있으면 지나가요' },
  duck: { name: '오리 구름', say: '오리가 동동 떠가요', hint: '낮에 누워 있으면 지나가요' },
  fish: { name: '물고기 구름', say: '물고기 구름이 지나가요', hint: '낮에 누워 있으면 지나가요' },
};
//  p: 그림 안의 별 자리(0~1, 아래로), e: 잇는 순서, az·el: 하늘에서의 자리(도)
export const STARS = {
  mong: { name: '몽실이자리', hint: '밤, 남쪽 하늘', az: 180, el: 45, size: 0.34, p: [[0.5, 0.1], [0.27, 0.2], [0.1, 0.27], [0.1, 0.55], [0.2, 0.83], [0.5, 0.93], [0.8, 0.83], [0.9, 0.55], [0.9, 0.27], [0.73, 0.2]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0]] },
  fish: { name: '물고기자리', hint: '밤, 남동쪽 하늘', az: 238, el: 46, size: 0.3, p: [[0.13, 0.5], [0.33, 0.3], [0.6, 0.34], [0.76, 0.5], [0.95, 0.28], [0.95, 0.72], [0.6, 0.66], [0.33, 0.7]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 3], [3, 6], [6, 7], [7, 0]] },
  flower: { name: '들꽃자리', hint: '밤, 동쪽 하늘', az: 292, el: 54, size: 0.28, p: [[0.5, 0.34], [0.5, 0.08], [0.76, 0.27], [0.66, 0.56], [0.34, 0.56], [0.24, 0.27], [0.5, 0.94], [0.7, 0.76]], e: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [0, 6], [6, 7]] },
  tent: { name: '텐트자리', hint: '밤, 서쪽 하늘', az: 72, el: 50, size: 0.3, p: [[0.5, 0.16], [0.08, 0.84], [0.36, 0.84], [0.5, 0.46], [0.64, 0.84], [0.92, 0.84], [0.62, 0.05]], e: [[6, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
  cup: { name: '찻잔자리', hint: '밤, 남서쪽 하늘', az: 124, el: 44, size: 0.28, p: [[0.14, 0.4], [0.7, 0.4], [0.62, 0.74], [0.42, 0.82], [0.22, 0.74], [0.9, 0.48], [0.82, 0.66], [0.42, 0.12]], e: [[0, 1], [1, 5], [5, 6], [6, 2], [2, 3], [3, 4], [4, 0]] },
  hat: { name: '밀짚모자자리', hint: '밤, 머리 위 하늘', az: 0, el: 76, size: 0.27, p: [[0.05, 0.66], [0.28, 0.54], [0.34, 0.28], [0.5, 0.2], [0.66, 0.28], [0.72, 0.54], [0.95, 0.66], [0.5, 0.82]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [1, 5]] },
};
const WISHES = ['소원을 빌었어요. 별이 잘 들었을 거예요', '오늘 밤도 포근하기를', '내일도 좋은 바람이 불기를', '모두 푹 잘 수 있기를', '마음속에 살짝 빌었어요', '작은 바람도 별은 다 기억해요'];
const LINES = {
  dawn: ['하늘 가장자리부터 밝아 와요', '밤과 아침이 섞이는 색이에요'], day: ['구름은 바쁠 게 없어요', '풀잎이 귓가를 간질여요', '저 구름은 뭘 닮았을까요'],
  dusk: ['구름 끝이 복숭앗빛이에요', '곧 첫 별이 뜰 거예요'], night: ['유난히 반짝이는 별이 있어요. 가만히 바라봐요', '별빛은 아주 멀리서 왔대요', '숨을 천천히 쉬어 봐요'],
};
const TIMES = [['새벽', 5.9, '🌅'], ['한낮', 12, '☀️'], ['노을', 17.7, '🌇'], ['밤', 21.5, '🌙']];

// ───────── 모양: 폭신한 공을 겹쳐 만든다 (좌표 0~1, 아래로) ─────────
const SHAPES = {
  mong(c, ink) { for (let i = 0; i < 13; i += 1) { const a = i / 13 * TAU; c(0.5 + Math.cos(a) * 0.235, 0.59 + Math.sin(a) * 0.215, 0.115); } c(0.5, 0.59, 0.3); c(0.27, 0.32, 0.12); c(0.73, 0.32, 0.12); c(0.5, 0.33, 0.12); c(0.47, 0.27, 0.06); c(0.53, 0.25, 0.055); ink('arc', 0.4, 0.56, 0.042); ink('arc', 0.6, 0.56, 0.042); ink('smile', 0.5, 0.625, 0.03); },
  heart(c) { for (let i = 0; i < 34; i += 1) { const a = i / 34 * TAU, s = Math.sin(a); c(0.5 + s * s * s * 0.3, 0.5 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0185, 0.082); } c(0.37, 0.4, 0.17); c(0.63, 0.4, 0.17); c(0.5, 0.5, 0.22); c(0.5, 0.62, 0.15); c(0.4, 0.53, 0.15); c(0.6, 0.53, 0.15); c(0.5, 0.7, 0.09); },
  whale(c, ink) { for (let i = 0; i < 9; i += 1) { const k = i / 8; c(0.3 + k * 0.4, 0.6 - k * k * 0.03, 0.2 - k * 0.12); } c(0.24, 0.64, 0.14); c(0.78, 0.52, 0.065); c(0.84, 0.44, 0.06); c(0.79, 0.34, 0.06); c(0.92, 0.38, 0.06); c(0.4, 0.8, 0.055); c(0.45, 0.85, 0.045); c(0.29, 0.33, 0.028); c(0.29, 0.26, 0.032); c(0.23, 0.2, 0.045); c(0.35, 0.2, 0.045); ink('dot', 0.2, 0.6, 0.02); },
  rabbit(c, ink) { c(0.5, 0.66, 0.21); c(0.4, 0.7, 0.15); c(0.6, 0.7, 0.15); for (let i = 0; i < 6; i += 1) { const k = i / 5; c(0.41 - k * 0.05, 0.46 - k * 0.3, 0.072 - k * 0.012); c(0.59 + k * 0.05, 0.46 - k * 0.3, 0.072 - k * 0.012); } ink('dot', 0.42, 0.64, 0.019); ink('dot', 0.58, 0.64, 0.019); ink('smile', 0.5, 0.7, 0.024); },
  duck(c, ink) { for (let i = 0; i < 8; i += 1) { const k = i / 7; c(0.4 + k * 0.32, 0.68 - k * k * 0.08, 0.16 - k * 0.07); } c(0.48, 0.7, 0.18); c(0.8, 0.54, 0.055); c(0.86, 0.48, 0.04); c(0.34, 0.54, 0.09); c(0.31, 0.38, 0.145); c(0.16, 0.42, 0.045); c(0.11, 0.43, 0.034); ink('dot', 0.27, 0.35, 0.019); },
  fish(c, ink) { for (let i = 0; i < 9; i += 1) { const k = i / 8; c(0.2 + k * 0.42, 0.52, 0.09 + Math.sin(k * Math.PI) * 0.12); } c(0.7, 0.52, 0.06); for (let i = 1; i < 4; i += 1) { c(0.7 + i * 0.055, 0.52 - i * 0.055, 0.05 + i * 0.009); c(0.7 + i * 0.055, 0.52 + i * 0.055, 0.05 + i * 0.009); } c(0.81, 0.52, 0.055); c(0.44, 0.29, 0.06); c(0.51, 0.31, 0.05); ink('dot', 0.25, 0.48, 0.02); },
};
const ART = {
  fish: (x, w) => { x.save(); x.translate(w * 0.02, w * 0.2); drawFish(x, w, w * 0.62, FISH.moon || Object.values(FISH)[0]); x.restore(); },
  flower: (x, w) => { x.strokeStyle = '#bfe0b0'; x.lineWidth = w * 0.022; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * 0.5, w * 0.4); x.quadraticCurveTo(w * 0.47, w * 0.7, w * 0.5, w * 0.95); x.stroke(); x.fillStyle = '#bfe0b0'; x.beginPath(); x.ellipse(w * 0.6, w * 0.82, w * 0.12, w * 0.045, -0.6, 0, 7); x.fill(); blossom(x, w * 0.5, w * 0.34, w * 0.27, 'flowerYellow'); },
  tent: (x, w) => { x.lineJoin = 'round'; const p = (f, ...q) => { x.fillStyle = f; x.beginPath(); q.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * w, b * w)); x.closePath(); x.fill(); }; p('#f6e3c8', [0.5, 0.16], [0.08, 0.84], [0.92, 0.84]); p('#ef9f95', [0.5, 0.16], [0.24, 0.84], [0.08, 0.84]); p('#ef9f95', [0.5, 0.16], [0.76, 0.84], [0.92, 0.84]); p('#8a6a7a', [0.5, 0.46], [0.36, 0.84], [0.64, 0.84]); p('#f7d27c', [0.5, 0.02], [0.5, 0.12], [0.64, 0.06]); x.fillStyle = '#c99b6d'; x.fillRect(w * 0.49, w * 0.02, w * 0.02, w * 0.16); },
  cup: (x, w) => { x.strokeStyle = '#a9ddd2'; x.lineWidth = w * 0.05; x.beginPath(); x.ellipse(w * 0.76, w * 0.55, w * 0.11, w * 0.11, 0, -1.5, 1.7); x.stroke(); x.fillStyle = '#a9ddd2'; x.beginPath(); x.moveTo(w * 0.14, w * 0.4); x.quadraticCurveTo(w * 0.16, w * 0.8, w * 0.42, w * 0.82); x.quadraticCurveTo(w * 0.68, w * 0.8, w * 0.7, w * 0.4); x.fill(); x.fillStyle = '#d99a72'; x.beginPath(); x.ellipse(w * 0.42, w * 0.4, w * 0.28, w * 0.055, 0, 0, 7); x.fill(); x.fillStyle = '#f7efe0'; x.beginPath(); x.ellipse(w * 0.42, w * 0.88, w * 0.32, w * 0.035, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = w * 0.02; x.lineCap = 'round'; for (const q of [0.34, 0.48]) { x.beginPath(); x.moveTo(q * w, w * 0.3); x.bezierCurveTo((q - 0.06) * w, w * 0.22, (q + 0.06) * w, w * 0.18, q * w, w * 0.08); x.stroke(); } },
  hat: (x, w) => { x.fillStyle = '#f2cf7e'; x.beginPath(); x.ellipse(w * 0.5, w * 0.66, w * 0.46, w * 0.16, 0, 0, 7); x.fill(); x.fillStyle = '#f7dc98'; x.beginPath(); x.moveTo(w * 0.27, w * 0.62); x.bezierCurveTo(w * 0.27, w * 0.08, w * 0.73, w * 0.08, w * 0.73, w * 0.62); x.quadraticCurveTo(w * 0.5, w * 0.7, w * 0.27, w * 0.62); x.fill(); x.strokeStyle = '#ee8f86'; x.lineWidth = w * 0.06; x.beginPath(); x.moveTo(w * 0.28, w * 0.55); x.quadraticCurveTo(w * 0.5, w * 0.64, w * 0.72, w * 0.55); x.stroke(); },
};

/** 얼굴 선: 웃는 눈·입·점 눈 */
function inkOn(x, w, ox, oy) { return (kind, a, b, r) => { const px = ox + a * w, py = oy + b * w, q = r * w; x.lineCap = 'round'; x.lineWidth = w * 0.017; x.beginPath(); if (kind === 'dot') { x.arc(px, py, q, 0, 7); x.fill(); } else if (kind === 'arc') { x.arc(px, py + q * 0.5, q, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); } else { x.arc(px - q * 0.5, py, q * 0.5, 0.2, Math.PI - 0.2); x.stroke(); x.beginPath(); x.arc(px + q * 0.5, py, q * 0.5, 0.2, Math.PI - 0.2); x.stroke(); } }; }
const BASIS = 'uniform vec3 uDir, uRight, uUp; uniform vec2 uSize;';
const VERT = `${BASIS} varying vec2 vUv; void main(){ vUv = uv; vec3 p = uDir + uRight * position.x * uSize.x + uUp * position.y * uSize.y; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0)).xyww; }`;
const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += vn(p) * a; p = p * 2.03 + 17.1; a *= 0.5; } return s; }`;

export function createSkyGaze(g) {
  const { player, scene, sky, shared, sound, toast, calm, makeTexture } = g, R = (a, b) => a + Math.random() * (b - a), dummy = new THREE.Object3D();
  const plane = new THREE.PlaneGeometry(2, 2), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
  const dirOf = (az, el, out = new THREE.Vector3()) => out.set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const basis = () => ({ uDir: { value: new THREE.Vector3(0, 1, 0) }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 0, 1) }, uSize: { value: new THREE.Vector2(0.3, 0.3) } });
  const aim = (u, az, el) => { dirOf(az, el, u.uDir.value); u.uRight.value.set(Math.cos(az), 0, -Math.sin(az)); u.uUp.value.set(Math.sin(az) * Math.sin(el), Math.cos(el), Math.cos(az) * Math.sin(el)); };
  const skyMesh = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m); return m; };
  const gl = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT, ...o });

  // ───────── 기록 ─────────
  let log = { found: {}, wishes: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.found) for (const k of [...Object.keys(CLOUDS).map((c) => `c:${c}`), ...Object.keys(STARS).map((c) => `s:${c}`)]) if (s.found[k] > 0) log.found[k] = Math.floor(s.found[k]); log.wishes = Math.max(0, Math.floor(Number(s?.wishes) || 0)); } catch (_) { log = { found: {}, wishes: 0 }; }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (_) { /* 저장 불가 시 이번 판에만 */ } };
  function found(k, text) { const first = !log.found[k]; log.found[k] = (log.found[k] || 0) + 1; store(); g.onFind(first); toast(first ? `${text} · 도감에 담았어요` : text, 4600); return first; }

  // ───────── 모양 구름 ─────────
  const N = 256, heights = {};
  function height(k) { // 밝기 = 두께. 공마다 가운데가 도톰하다
    return heights[k] ||= makeTexture(N, N, (out) => { // 빨강 = 두께, 초록 = 얼굴 선
      const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighten'; const inks = [];
      SHAPES[k]((px, py, r) => { const q = r * N * 1.16, d = x.createRadialGradient(px * N, py * N, 0, px * N, py * N, q); for (let i = 0; i <= 8; i += 1) { const u = i / 8, v = Math.round(255 * Math.sqrt(1 - u * u) * (0.7 + 0.3 * Math.min(1, r / 0.2))); d.addColorStop(u, `rgb(${v},0,0)`); } x.fillStyle = d; x.beginPath(); x.arc(px * N, py * N, q, 0, 7); x.fill(); }, (...q) => inks.push(q));
      out.filter = 'blur(5px)'; out.drawImage(cv, 0, 0); out.filter = 'blur(1.6px)'; out.globalCompositeOperation = 'lighter'; out.fillStyle = out.strokeStyle = '#0f0'; const pen = inkOn(out, N, 0, 0); for (const q of inks) pen(...q); out.filter = 'none';
    });
  }
  const cu = { ...basis(), uMap: { value: null }, uForm: { value: 0 }, uAlpha: { value: 0 }, uSeed: { value: 0 }, uLight: { value: new THREE.Vector2(0, 1) }, uTime: shared.uTime, uCloud: sky.u.uCloud, uZenith: sky.u.uZenith, uSunCol: sky.u.uSunCol, uNight: sky.u.uNight };
  const cloudMesh = skyMesh(plane, gl({ uniforms: cu, fragmentShader: `uniform sampler2D uMap; uniform float uForm, uAlpha, uSeed, uTime, uNight; uniform vec2 uLight; uniform vec3 uCloud, uZenith, uSunCol; varying vec2 vUv; ${NOISE}
    float H(vec2 p){ return (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) ? 0.0 : pow(texture2D(uMap, p).r, 0.75); }
    void main(){
      vec2 c = (vUv - 0.5) * 1.28 + 0.5, q = vUv * 3.2 + uSeed; float loose = 1.0 - uForm;
      vec2 w = vec2(fbm(q + uTime * 0.02), fbm(q + 7.3 - uTime * 0.017)) - 0.47;
      vec2 p = c + w * (0.06 + loose * 0.42); float n = fbm(q * 2.2 + uTime * 0.012), n2 = fbm(q * 6.0 + 3.1);
      float edge = smoothstep(0.0, 0.16, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
      float h = H(p), rim = 1.0 - smoothstep(0.35, 0.8, h), d = h + ((n - 0.48) * 0.55 + (n2 - 0.48) * 0.34) * (0.35 + 0.65 * rim) + (n - 0.48) * loose * 0.8;
      float a = smoothstep(0.20 + loose * 0.2, 0.62 + loose * 0.3, d) * edge;
      vec2 L = uLight * 0.085; float far = H(p + L) * 0.5 + H(p + L * 2.0) * 0.5, puff = fbm(q * 2.2 + uTime * 0.012 + uLight * 0.22);
      float shade = clamp(0.10 + (far - h) * 0.75 + (1.0 - uLight.y) * 0.04 + (puff - n) * 1.1 + (0.52 - c.y) * 0.35, 0.0, 0.5);
      vec3 dark = mix(uZenith, uCloud, 0.35), col = mix(uCloud, dark, shade) + uSunCol * rim * 0.05 * (1.0 - uNight);
      float ink = texture2D(uMap, p).g * smoothstep(0.55, 1.0, uForm); col = mix(col, dark * 0.92, clamp(ink, 0.0, 1.0) * 0.72);
      gl_FragColor = vec4(col, a * uAlpha * 0.97);
      #include <colorspace_fragment>
    }` }), 12);
  let cloud = null, cloudAt = 0, lastCloud = '';
  const prefer = (keys, pre) => { const fresh = keys.filter((k) => !log.found[pre + k]), list = fresh.length && Math.random() < 0.8 ? fresh : keys.filter((k) => k !== lastCloud); return list[Math.floor(Math.random() * list.length)] || keys[0]; };
  function gather(k = prefer(Object.keys(CLOUDS), 'c:'), az = player.yaw + R(-0.45, 0.45), el = R(0.72, 0.98)) { lastCloud = k; cloud = { k, az, el, t: 0, stay: R(34, 46), drift: (Math.random() < 0.5 ? -1 : 1) * R(0.0035, 0.006), seen: false, look: 0, end: null }; cu.uMap.value = height(k); cu.uSeed.value = R(0, 40); cu.uSize.value.setScalar(R(0.4, 0.47)); }

  // ───────── 별자리 ─────────
  const starTex = {};
  function art(k) {
    if (starTex[k]) return starTex[k]; if (k === 'mong') { const im = g.mongPic()?.image; if (!im) return null; return starTex[k] = makeTexture(320, 320, (x) => x.drawImage(im, 6, 26, 308, 265)); }
    return starTex[k] = makeTexture(320, 320, (x, w) => ART[k](x, w));
  }
  const cons = Object.entries(STARS).map(([k, s]) => {
    const u = { ...basis(), uMap: { value: null }, uShow: { value: 0 }, uDraw: { value: 0 }, uLit: { value: 0 }, uTime: shared.uTime, uNight: sky.u.uNight, uDpr: { value: 1 } }, az = s.az / 180 * Math.PI, el = s.el / 180 * Math.PI; aim(u, az, el); u.uSize.value.setScalar(s.size);
    const at = ([x, y]) => u.uDir.value.clone().addScaledVector(u.uRight.value, (x * 2 - 1) * s.size).addScaledVector(u.uUp.value, (1 - y * 2) * s.size), pts = s.p.map(at);
    const sg = new THREE.BufferGeometry().setFromPoints(pts); sg.setAttribute('aSeed', new THREE.Float32BufferAttribute(pts.map((_, i) => (i * 0.37 + s.az) % 1), 1));
    const stars = new THREE.Points(sg, gl({ uniforms: u, blending: THREE.AdditiveBlending, vertexShader: `attribute float aSeed; uniform float uTime, uLit, uDpr; varying float vT; void main(){ vT = 0.72 + 0.28 * sin(uTime * (1.1 + aSeed) + aSeed * 40.0); gl_PointSize = uDpr * (15.0 + aSeed * 8.0 + uLit * 12.0); gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }`,
      fragmentShader: `uniform float uNight, uLit; varying float vT; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0, core = 1.0 - smoothstep(0.10, 0.26, d), halo = pow(max(1.0 - d, 0.0), 3.0) * 0.5, ray = max(0.0, 1.0 - abs(c.x) * 26.0) * max(0.0, 1.0 - abs(c.y) * 2.1) + max(0.0, 1.0 - abs(c.y) * 26.0) * max(0.0, 1.0 - abs(c.x) * 2.1); float a = (core + halo + ray * (0.25 + uLit * 0.5)) * vT * uNight; gl_FragColor = vec4(mix(vec3(0.86, 0.90, 1.0), vec3(1.0, 0.90, 0.62), uLit), clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }` })); stars.frustumCulled = false; stars.renderOrder = 14; stars.visible = false; scene.add(stars);
    const pos = [], len = [], side = [], idx = []; s.e.forEach(([a, b], i) => { const A = pts[a], B = pts[b], v = B.clone().sub(A), n = v.clone().cross(u.uDir.value).normalize().multiplyScalar(0.0052), gap = v.clone().normalize().multiplyScalar(0.022); A.clone().add(gap); [[A.clone().add(gap), 0], [B.clone().sub(gap), 1]].forEach(([P, e]) => [-1, 1].forEach((q) => { pos.push(...P.clone().addScaledVector(n, q)); len.push((i + e) / s.e.length); side.push(q); })); const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1)); lg.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); lg.setIndex(idx);
    const lines = skyMesh(lg, gl({ uniforms: u, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aLen, aSide; varying float vL, vS; void main(){ vL = aLen; vS = aSide; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }', fragmentShader: `uniform float uDraw, uNight, uShow; varying float vL, vS; void main(){ float a = (1.0 - smoothstep(uDraw - 0.02, uDraw + 0.001, vL)) * pow(1.0 - abs(vS), 1.4) * 0.8 * uNight * uShow; gl_FragColor = vec4(1.0, 0.90, 0.70, a);
        #include <colorspace_fragment>
      }` }), 13);
    const pic = skyMesh(plane, gl({ uniforms: u, blending: THREE.AdditiveBlending, fragmentShader: `uniform sampler2D uMap; uniform float uShow, uDraw, uNight, uTime; varying vec2 vUv; void main(){ vec4 c = texture2D(uMap, vUv); float lum = dot(c.rgb, vec3(0.33)); vec3 l = mix(c.rgb, lum * vec3(0.72, 0.86, 1.35), 0.42) * (0.45 + 0.75 * smoothstep(0.1, 0.8, lum)); l *= 0.8 + 0.35 * vUv.y; gl_FragColor = vec4(l, c.a * smoothstep(0.55, 1.0, uDraw) * uShow * uNight * (0.40 + 0.05 * sin(uTime * 0.9)));
        #include <colorspace_fragment>
      }` }), 11);
    return { k, s, u, az, el, stars, lines, pic, look: 0, lit: false, t: 0, note: -1 };
  });

  // ───────── 별똥별 ─────────
  const meteors = Array.from({ length: 7 }, () => { const u = { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uAlpha: { value: 0 } }; return { u, t: 9, dur: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), mesh: skyMesh(plane, gl({ uniforms: u, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec3 uA, uB, uN; varying vec2 vUv; void main(){ vUv = uv; vec3 p = mix(uB, uA, uv.x) + uN * position.y; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0)).xyww; }', fragmentShader: `uniform float uAlpha; varying vec2 vUv; void main(){ float y = abs(vUv.y - 0.5) * 2.0, x = vUv.x, w = mix(0.06, 0.42, x * x), a = pow(x, 1.5) * 1.3 * (1.0 - smoothstep(0.0, w, y)) * (1.0 - smoothstep(0.985, 1.0, x)); float hd = length(vec2((x - 0.965) * 16.0, y * 1.0)); a += (1.0 - smoothstep(0.0, 0.75, hd)) * 1.2; gl_FragColor = vec4(mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.97, 0.86), x), clamp(a, 0.0, 1.0) * uAlpha);
      #include <colorspace_fragment>
    }` }), 15) }; });
  let meteorAt = 0, wishUntil = 0, shower = 0, showerAt = 0;
  function meteor(az = player.yaw + R(-0.55, 0.55), el = active ? player.pitch + R(0.05, 0.4) : R(0.35, 0.75), quiet = false) {
    const m = meteors.find((q) => q.t > q.dur + 0.5); if (!m) return; const s = Math.random() < 0.5 ? -1 : 1; el = Math.min(1.35, el);
    dirOf(az, el, m.a); dirOf(az + s * R(0.35, 0.6), Math.max(0.16, el - R(0.22, 0.42)), m.b); Object.assign(m, { t: 0, dur: R(0.75, 1.15), big: quiet ? 0.7 : 1 }); m.mesh.visible = true; if (active) sound.sky('meteor');
  }
  function wish() { if (t0 > wishUntil) return false; wishUntil = 0; log.wishes += 1; store(); shower = 5; showerAt = t0 + 0.9; sound.sky('wish'); toast(WISHES[(log.wishes - 1) % WISHES.length], 4800); g.onFind(false); return true; }

  // ───────── 새 떼 ─────────
  const bu = { ...basis(), uAlpha: { value: 0 }, uTime: shared.uTime, uInk: { value: new THREE.Color() } };
  const birdMesh = skyMesh(plane, gl({ uniforms: bu, fragmentShader: `uniform float uAlpha, uTime; uniform vec3 uInk; varying vec2 vUv;
    float bird(vec2 p, float ph){ float f = sin(uTime * 5.2 + ph) * 0.5 + 0.15, x = abs(p.x), y = p.y - (x < 0.5 ? x * f * 1.3 : 0.65 * f - (x - 0.5) * (0.4 - f * 0.4)); return (1.0 - smoothstep(0.03 * (1.2 - x), 0.11 * (1.2 - x), abs(y))) * step(x, 1.0); }
    void main(){ vec2 p = (vUv - 0.5) * 20.0; float a = 0.0; for (int i = 0; i < 7; i++) { float k = float(i) - 3.0; vec2 o = vec2(-abs(k) * 2.0 + 3.0 + sin(uTime * 0.5 + k) * 0.18, k * 1.55 + sin(uTime * 0.7 + k * 2.0) * 0.2); a = max(a, bird((p - o) / 0.95, k * 1.3)); } gl_FragColor = vec4(uInk, a * uAlpha);
      #include <colorspace_fragment>
    }` }), 13);
  let birds = null, birdAt = 0;

  // ───────── 눈앞의 풀잎(누운 사람 둘레) ─────────
  const blades = (seed, tone) => makeTexture(512, 512, (x, w) => {
    let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 30; i += 1) { const back = i < 14, bx = w * (0.16 + r() * 0.68), tall = w * (back ? 0.3 + r() * 0.4 : 0.42 + r() * 0.52), way = r() < 0.5 ? -1 : 1, lean = way * (40 + r() * r() * 190), half = 7 + r() * 7, c = x.createLinearGradient(0, w, 0, w - tall), k = Math.floor(r() * 3), tx = Math.max(12, Math.min(w - 12, bx + lean)), ty = w - tall + Math.abs(lean) * 0.32; c.addColorStop(0, tone[k][0]); c.addColorStop(1, tone[k][back ? 0 : 1]); x.fillStyle = c; x.beginPath(); x.moveTo(bx - half, w); x.bezierCurveTo(bx - half, w - tall * 0.5, bx + lean * 0.12 - half * 0.7, w - tall * 0.95, tx, ty); x.bezierCurveTo(bx + lean * 0.2 + half * 0.7, w - tall * 0.8, bx + half, w - tall * 0.42, bx + half, w); x.fill(); if (!back) { x.strokeStyle = 'rgba(255,255,225,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, w); x.bezierCurveTo(bx, w - tall * 0.46, bx + lean * 0.16, w - tall * 0.87, tx, ty); x.stroke(); } }
  });
  const posyTex = makeTexture(384, 512, (x, w, h) => {
    const one = (px, py, r, petal, core, bend) => { x.strokeStyle = '#7fb768'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(px + bend, h); x.quadraticCurveTo(px + bend * 0.9, h * 0.65, px, py); x.stroke(); for (let i = 0; i < 11; i += 1) { x.save(); x.translate(px, py); x.rotate(i / 11 * TAU); x.fillStyle = petal; x.strokeStyle = 'rgba(150,110,110,.22)'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, -r * 0.66, r * 0.19, r * 0.42, 0, 0, 7); x.fill(); x.stroke(); x.restore(); } x.fillStyle = core; x.beginPath(); x.arc(px, py, r * 0.29, 0, 7); x.fill(); };
    one(w * 0.3, h * 0.24, 66, '#fffdf8', '#ffd56e', 30); one(w * 0.7, h * 0.42, 54, '#ffdbe5', '#fff0ae', -26);
  });
  const T1 = [['#4f9a55', '#a9d878'], ['#5fa95a', '#c5e58c'], ['#458c55', '#8fca72']], beds = [[blades(11, T1), 44, 0.86], [blades(77, T1), 40, 0.74], [posyTex, 13, 0.92]].map(([tex, n, k], j) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(tex, { sway: 0.22 }), n); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m); return { m, n, k, j }; });
  let nest = 0;
  function lay(k) { // 풀은 누울 때 스르륵 자라나듯 올라온다
    for (const { m, n, k: s, j } of beds) { m.visible = k > 0.01 && !bare; if (!m.visible) continue; for (let i = 0; i < n; i += 1) {
      const h = (q) => { const v = Math.sin((i + 1) * 12.9898 + j * 78.233 + q * 37.7) * 43758.5453; return v - Math.floor(v); }, a = home.yaw + (i + h(1) * 0.8) / n * TAU, da = Math.atan2(Math.sin(a - home.yaw + 0.5), Math.cos(a - home.yaw + 0.5)), r = 0.95 + h(2) * 0.75, x = player.x - Math.sin(a) * r, z = player.z - Math.cos(a) * r, low = Math.abs(da) < 0.45 && home.pal ? 0.55 : 1, tall = (s * (0.72 + h(3) * 0.5) + (r - 0.95) * 0.3) * low * k;
      dummy.position.set(x, g.groundAt(x, z) - 0.06, z); dummy.scale.set(j === 2 ? tall * 0.68 : 0.75 + h(4) * 0.4, tall, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }
  }

  // ───────── 눕기·일어나기 ─────────
  let active = false, bare = false, t0 = 0, since = 0, rush = null, lineAt = 0, moved = false; const home = { yaw: 0, pal: false };
  function start() {
    if (active) return true; if (!g.lieDown()) return false;
    active = true; since = 0; rush = null; moved = false; bare = g.onDeck(); home.yaw = player.yaw; home.pal = !!g.pal(); cloud = null; cloudAt = t0 + 5; birdAt = t0 + R(16, 30); meteorAt = t0 + R(7, 13); lineAt = t0 + 14; for (const c of cons) { c.look = 0; c.lit = false; c.t = 0; c.note = -1; }
    document.body.classList.add('gazing'); toast(g.auto() ? '하늘을 봐요' : '마우스로 하늘을 둘러봐요 · E 시간 보내기 · 움직이면 일어나요', 5200); return true;
  }
  function stop() { if (!active) return; active = false; rush = null; wishUntil = 0; shower = 0; if (cloud) cloud.end ??= cloud.t; document.body.classList.remove('gazing'); g.getUp(); }
  function waitFor(i) { const [name, h] = TIMES[i], d = (h / 24 - g.day.get() + 2) % 1; rush = { from: g.day.get(), d, t: 0, len: 7 + d * 16, name }; if (cloud) cloud.end ??= cloud.t; toast(`${name}까지 가만히 누워 있어요`, 3600); }
  function menu() {
    const now = g.day.get() * 24, next = TIMES.map(([n, h, icon], i) => [((h - now + 48) % 24), n, icon, i]).filter(([d]) => d > 1.2).sort((a, b) => a[0] - b[0]).slice(0, 2);
    return { title: '하늘 보는 중', note: '', opts: [['☁️', '조금 더 바라보기', () => {}], ...next.map(([, n, icon, i]) => [icon, `${n}까지 누워 있기`, () => waitFor(i)]), ['🐾', '일어나기', () => g.stand()]] };
  }
  const gazeV = new THREE.Vector3(), gap = (az, el) => gazeV.angleTo(dirOf(az, el, tmp)), tmp = new THREE.Vector3();
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function update(t, dt, t2) {
    t0 = t; const night = sky.u.uNight.value; if (active) since += dt;
    // 시간 보내기
    let flow = 1; if (rush) { rush.t += dt; const k = clamp(rush.t / rush.len), v = 6 * k * (1 - k); g.day.set((rush.from + rush.d * ease(k)) % 1); flow = 1 + v * rush.d * 260 / rush.len * 6; if (k >= 1) { rush = null; cloudAt = t + 3; meteorAt = t + R(4, 8); lineAt = t + 10; } }
    sky.u.uDrift.value += dt * (calm ? Math.min(flow, 6) : flow);
    // 풀잎
    const want = active ? 1 : 0; if (nest !== want) { nest = clamp(nest + (want ? dt / 1.8 : -dt / 0.9)); shared.uOpen.value = ease(nest); lay(ease(nest)); }
    dirOf(player.yaw, player.pitch, gazeV);
    // 가만히 있으면 시선이 볼거리 쪽으로 천천히 흐른다
    if (active && since > 3 && (g.auto() || !calm) && t - g.lastLook() > 6 && !g.menuOpen()) { const c = goal(night); if (c) { const da = turn(c[0] - player.yaw), de = c[1] - player.pitch, d = Math.hypot(da * Math.cos(player.pitch), de), v = Math.min(0.075, d * 0.5) * dt / Math.max(d, 0.001); player.yaw += da * v; player.pitch += de * v; } else player.yaw += dt * 0.012; }
    clouds(t, dt, night); stars(t, dt, night); fall(t, dt, night); flock(t, dt, night);
    if (active && t > lineAt && !rush) { lineAt = t + R(24, 34); const l = LINES[g.dayKey()]; toast(l[Math.floor(Math.random() * l.length)], 5200); }
  }
  function goal(night) {
    if (night > 0.6) { const now = cons.find((c) => c.lit && c.t < 13); if (now) return [now.az, Math.min(1.3, now.el)]; const list = cons.filter((c) => !c.lit); if (!list.length) return null; const c = list.sort((a, b) => gap(a.az, a.el) + (log.found[`s:${a.k}`] ? 0.5 : 0) - gap(b.az, b.el) - (log.found[`s:${b.k}`] ? 0.5 : 0))[0]; return [c.az, Math.min(1.3, c.el)]; }
    return cloud && cloud.end === null ? [cloud.az, cloud.el - 0.04] : null;
  }
  function clouds(t, dt, night) {
    if (!cloud && active && !rush && night < 0.35 && t > cloudAt) gather();
    if (!cloud) { cloudMesh.visible = false; sky.u.uClear.value.w = 0; return; }
    cloud.t += dt; cloud.az += cloud.drift * dt; if (cloud.end === null && (cloud.t > cloud.stay + 9 || night > 0.55)) cloud.end = cloud.t;
    const out = cloud.end === null ? 0 : (cloud.t - cloud.end) / (active && !rush ? 10 : 2.5), form = ease(clamp((cloud.t - 1.5) / 8)) * (1 - ease(clamp(out))); if (out >= 1) { cloud = null; cloudAt = t + R(5, 11); cloudMesh.visible = false; sky.u.uClear.value.w = 0; return; }
    aim(cu, cloud.az, cloud.el); cu.uForm.value = form; cu.uAlpha.value = ease(clamp(cloud.t / 4)) * (1 - ease(clamp(out * 1.15 - 0.15))) * (1 - night * 0.6); const s = night > 0.5 ? sky.u.uMoonDir.value : sky.u.uSunDir.value; cu.uLight.value.set(s.dot(cu.uRight.value), s.dot(cu.uUp.value)).normalize(); cloudMesh.visible = true; sky.u.uClear.value.set(...cu.uDir.value, cu.uAlpha.value);
    if (active && form > 0.8 && !cloud.seen) { cloud.look = gap(cloud.az, cloud.el) < 0.36 ? cloud.look + dt : 0; if (cloud.look > 1.3) { cloud.seen = true; lineAt = Math.max(lineAt, t + 14); const first = found(`c:${cloud.k}`, CLOUDS[cloud.k].say); sound.sky(first ? 'first' : 'find'); } }
  }
  function stars(t, dt, night) {
    let best = null, near = 0.24; if (active && !rush && since > 2.5 && night > 0.6 && !cons.some((c) => c.lit && c.t < 3.4)) for (const c of cons) { const d = gap(c.az, c.el); if (!c.lit && d < near) { near = d; best = c; } }
    for (const c of cons) {
      const on = night > 0.02; c.stars.visible = on; c.u.uDpr.value = g.dpr();
      if (c === best) { c.look += dt; if (c.look > 1.8) { c.lit = true; c.t = 0; } } else if (!c.lit) c.look = Math.max(0, c.look - dt * 0.8);
      if (c.lit) { c.t += dt; const n = Math.floor(clamp(c.t / 3) * c.s.e.length); if (n > c.note && n < c.s.e.length && active) { c.note = n; sound.sky('star', n); } if (!c.told && c.t > 3) { c.told = true; lineAt = Math.max(lineAt, t + 16); const first = found(`s:${c.k}`, `${c.s.name}${/[가-힣]$/.test(c.s.name) ? '를' : ''} 찾았어요`); sound.sky(first ? 'first' : 'find'); } }
      const show = active && c.lit ? (c.t < 16 || gap(c.az, c.el) < 0.3 ? 1 : 0.3) : 0; c.u.uShow.value += (show - c.u.uShow.value) * Math.min(1, dt * (show === 1 ? 3 : 1.2)); c.u.uDraw.value = c.lit ? clamp(c.t / 3) : c.u.uDraw.value; c.u.uLit.value += (Math.max(c.lit ? 0.85 : 0, clamp(c.look / 1.8)) - c.u.uLit.value) * Math.min(1, dt * 4);
      const vis = on && c.u.uShow.value > 0.01; c.lines.visible = vis; if (vis && !c.u.uMap.value) c.u.uMap.value = art(c.k); c.pic.visible = vis && !!c.u.uMap.value; if (!active && !vis) { c.lit = false; c.told = false; }
    }
  }
  function fall(t, dt, night) {
    if (night > 0.7 && !rush && !g.indoors() && t > meteorAt) { if (meteorAt > 0) { meteor(); if (active) wishUntil = t + 4.2; } meteorAt = t + (active ? R(16, 30) : R(35, 80)); if (active && g.auto()) setTimeout(() => { if (active && g.auto()) wish(); }, 1600); }
    if (shower && t > showerAt) { shower -= 1; showerAt = t + R(0.25, 0.7); meteor(undefined, undefined, true); }
    for (const m of meteors) { m.t += dt; const k = m.t / m.dur; if (k > 1.45) { m.mesh.visible = false; continue; } const u = m.u, h = Math.min(1, k); u.uA.value.copy(m.a).lerp(m.b, h); u.uB.value.copy(m.a).lerp(m.b, Math.max(0, h - 0.78) + Math.max(0, k - 1) * 0.6); u.uN.value.copy(m.b).sub(m.a).cross(m.a).normalize().multiplyScalar(0.018 * m.big); u.uAlpha.value = Math.min(1, k * 6) * (1 - clamp((k - 0.8) / 0.6)) * m.big; }
  }
  function flock(t, dt, night) {
    if (!birds && active && !rush && night < 0.4 && t > birdAt) birds = { az: player.yaw + 1.15, el: R(0.55, 0.85), t: 0 };
    if (!birds) { birdMesh.visible = false; return; } birds.t += dt; birds.az -= dt * 0.055; const k = birds.t / 40; if (k > 1) { birds = null; birdAt = t + R(40, 80); return; }
    aim(bu, birds.az, birds.el + Math.sin(birds.t * 0.12) * 0.05); bu.uSize.value.set(0.22, 0.22); bu.uAlpha.value = Math.min(1, k * 8, (1 - k) * 8) * 0.75 * (1 - night); bu.uInk.value.copy(sky.u.uZenith.value).multiplyScalar(0.3); birdMesh.visible = true;
  }
  /** 도감 그림 */
  const pics = {}; function picture(id) {
    const got = log.found[id] > 0, key = `${id}/${got}`; if (pics[key]) return pics[key]; const [kind, k] = id.split(':'), cv = document.createElement('canvas'); cv.width = 216; cv.height = 144; const x = cv.getContext('2d'), b = x.createLinearGradient(0, 0, 0, 144); if (kind === 'c') { b.addColorStop(0, '#8fcaec'); b.addColorStop(1, '#d5edf3'); } else { b.addColorStop(0, '#1c2557'); b.addColorStop(1, '#3b4b86'); }
    x.beginPath(); x.roundRect(0, 0, 216, 144, 22); x.clip(); x.fillStyle = b; x.fillRect(0, 0, 216, 144);
    if (kind === 'c') { if (got) { for (const [dy, c] of [[5, '#c5dcec'], [0, '#ffffff']]) { x.fillStyle = c; SHAPES[k]((a, d, r) => { x.beginPath(); x.arc(38 + a * 140, 2 + d * 140 + dy, r * 140, 0, 7); x.fill(); }, () => {}); } x.fillStyle = x.strokeStyle = '#86b3d4'; SHAPES[k](() => {}, inkOn(x, 140, 38, 2)); } else { x.fillStyle = 'rgba(255,255,255,.55)'; for (const [a, d, r] of [[80, 84, 20], [106, 74, 26], [134, 84, 20]]) { x.beginPath(); x.arc(a, d, r, 0, 7); x.fill(); } } } else {
      const s = STARS[k], px = ([a, d]) => [44 + a * 128, 8 + d * 128]; if (got) { const im = art(k)?.image; if (im) { x.globalAlpha = 0.5; x.drawImage(im, 44, 8, 128, 128); x.globalAlpha = 1; } x.strokeStyle = 'rgba(255,232,180,.85)'; x.lineWidth = 2; for (const [a, d] of s.e) { x.beginPath(); x.moveTo(...px(s.p[a])); x.lineTo(...px(s.p[d])); x.stroke(); } } x.fillStyle = got ? '#fff3cf' : 'rgba(255,255,255,.6)'; for (const p of s.p) { x.beginPath(); x.arc(...px(p), got ? 4 : 2.6, 0, 7); x.fill(); } }
    const url = cv.toDataURL(); if (kind !== 's' || k !== 'mong' || !got || starTex.mong) pics[key] = url; return url;
  }
  return {
    start, stop, update, menu, wish, picture, waitFor, EYE, home, get active() { return active; }, get log() { return log; }, get since() { return since; }, get canWish() { return active && t0 < wishUntil; }, get rushing() { return !!rush; },
    book: [...Object.entries(CLOUDS).map(([k, c]) => ({ id: `c:${k}`, ...c })), ...Object.entries(STARS).map(([k, c]) => ({ id: `s:${k}`, name: c.name, hint: c.hint }))], count: () => Object.keys(log.found).length,
    test: { gather, meteor, cons, birds: () => { birdAt = 0.001; }, get cloud() { return cloud; }, beds },
  };
}
