import { busy } from './opening.js?v=230';
import { LOCAL } from './where.js?v=230';
import * as THREE from './vendor/three.module.min.js';
import { season } from './season.js?v=230';
import { createSky, createWater, BEAM } from './sky-water.js?v=230';
import * as sound from './sound.js?v=230';
import { createPause, settings } from './pause.js?v=230';
import { FISH, LETTERS, findPiers, pierHeight, buildPiers, createFishing } from './fishing.js?v=230';
import { createBot } from './claude-play.js?v=230';
import { createHouse } from './house.js?v=230';
import { createTent, SHELF } from './tent.js?v=230'; import { createTentSkins } from './tentskin.js?v=230';
import { createClouds } from './clouds.js?v=230';
import { createSkyGaze } from './skygaze.js?v=230';
import { createCook, kindOf } from './cook.js?v=230';
import { createMongsil, WILD } from './mongsil.js?v=230';
import { createGarden, inGarden, SPOT as GARDEN, BLOOMS, SEEDS } from './garden.js?v=230';
import { createWood, MATS, MADE, woodPic } from './wood.js?v=230';
import { createDiary } from './diary.js?v=230';
import { createMelody } from './melody.js?v=230';
import { createSeek } from './seek.js?v=230';
import { createToys } from './toys.js?v=230';
import { createRare, RARES, rarePic, rareCanvas } from './rare.js?v=230';
import { createIce, findLakes } from './ice.js?v=230';
import { createRoad, ROAD_PARS, ROAD_FRAG } from './road.js?v=230'; import { createLands, PATHS } from './lands.js?v=230'; import { remapStore } from './remap.js?v=230'; import { createSights } from './sights.js?v=230';
import { createWeather } from './weather.js?v=230';
import { createCraft } from './craft.js?v=230';
import { picture as woodArt } from './woodart.js?v=230';
import { createBoat } from './boat.js?v=230';
import { createBike } from './bike.js?v=230';
import { createSled } from './sled.js?v=230';
import { createSwim } from './swim.js?v=230'; import { createWet } from './wet.js?v=230'; import { hull, bump, BASKET, LINER, ROWER } from './hull.js?v=230';
import { playing } from './count.js?v=230'; import { createGlide } from './glide.js?v=230'; import { createParkour } from './parkour.js?v=230'; import { createRails } from './rails.js?v=230';
import { createStamps } from './stamps.js?v=230'; import { createRace } from './race.js?v=230'; import { createBattle } from './battle.js?v=230'; import { BARE, drawNap, drawPerson, tones } from './person.js?v=230'; import { createDress, startLook } from './dress.js?v=230';
import { createSnowplay } from './snowplay.js?v=230';
import { createShip } from './ship.js?v=230'; import { createSeaway } from './seaway.js?v=230';
import { createPads, padded } from './pads.js?v=230';
import { createBalloon } from './balloon.js?v=230'; import { createGondola } from './gondola.js?v=230';
import { createCrash } from './crash.js?v=230'; import { BRACE, ELASTIC, MASS, STEP, RAIL, bounce, clears, crash, flung, opens, pour } from './laws.js?v=230';
import { createTops } from './tops.js?v=230';
import { createSplash } from './splash.js?v=230';
import { DOCKS, onDock, ropeTree, seaEdge, seaClamp, MID, HALF, ISLES, VOLC, isleAt, SNOW, bridgeY, coldAt, onLake, onGate, onPad, spotted, BRIDGES, MILL, VIEW, SIGNS, STAMPS, RACE, GLIDE } from './shared.js?v=230';
import { COLD_GLSL, createIsles } from './isles.js?v=230';
import { createRegions } from './region.js?v=230';
import { SNOW_ITEMS, snowSpots, paintSnow, pushIgloo, igloo, onLane } from './snowisle.js?v=230';
import { VOLC_ITEMS, volcanoSpots, paintVolcano } from './volcano.js?v=230';
import { buoyLine, createBuoys } from './buoy.js?v=230';
import { createNet } from './net.js?v=230';
import { createGhost } from './ghost.js?v=230';
import { createLakeBed, seaDepth } from './depths.js?v=230';
import { POSE, REGROW } from './shared.js?v=230'; import { SEA } from './seafight.js?v=230';
import { createDesk } from './desk.js?v=230';
import { testServer } from './login.js?v=230'; import { createAccount } from './account.js?v=230';
import { createTower } from './tower.js?v=230';
import { createManor, razed as manorRazed } from './manor.js?v=230';
import { createMaze, cleared, inMaze } from './maze.js?v=230';
import { createMarks } from './marks.js?v=230';
import { createTrampoline } from './trampoline.js?v=230';
const razed = (x, z, big) => manorRazed(x, z, big) || cleared(x, z, big) || (!big && padded(x, z)) || spotted(x, z, big ? 1.6 : -0.5) || (big && (onPad(x, z, 3.1) /* 착륙장 둘레의 나무와 큰 바위: 바구니와 풍선이 걸린다 */ || ropeTree(x, z, terrainHeight(x, z)) || lands.path(x, z) < 2.6 || Math.hypot(x - VIEW.x - 4, z - VIEW.z) < 13.5 || SIGNS.some((q) => Math.hypot(x - q.x, z - q.z) < 5)));
import { MULTI, loadSelf, startSaving, download, parse, apply as applySave } from './save.js?v=230';
import { bus } from './bus.js?v=230';

// ───────── 설정 ─────────
const WORLD_HALF = 300;
const WATER_Y = -1.2;
const DAY_SECONDS = 960;          // 하루 길이(초)
const RESPAWN_MS = REGROW;        // 주운 것이 다시 자라는 시간
const SAVE_KEY = 'fow:journal:v1';

const $ = (id) => document.getElementById(id);

// ───────── 난수·노이즈 ─────────
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261212);
const hash2 = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t) => t * t * (3 - 2 * t);
function valueNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return (a + (b - a) * xf) * (1 - yf) + (c + (d - c) * xf) * yf;
}
function fbm(x, y, oct = 4) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i += 1) { sum += valueNoise(x * f, y * f) * amp; amp *= 0.5; f *= 2; }
  return sum;
}
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // 동작 줄이기
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 처음 섬들의 땅. 모양과 지역은 lands.js가 정한다 */
const lands = createLands({ fbm, valueNoise, half: 300 }), rawHeight = lands.height;
const lakeAt = findLakes({ heightAt: rawHeight, half: WORLD_HALF, level: WATER_Y + 0.06 }); // 어는 곳은 여기뿐
const lakeBed = createLakeBed({ raw: rawHeight, lake: lakeAt, half: WORLD_HALF, level: WATER_Y }), sink = (h) => (h < WATER_Y - 1 ? WATER_Y - seaDepth(WATER_Y - h) : h);
/** 물 바닥을 깊게 내린 땅(depths.js). 물가 1m까지는 처음 땅과 같다 */
const baseHeight = (x, z) => { const h = rawHeight(x, z); return h > WATER_Y ? h : sink(h) - lakeBed.extra(x, z); };
/** 지금의 땅: 처음 섬들 + 나중에 더한 섬(isles.js). 새 섬은 깊은 바다에만 있어서 처음 섬들의 높이는 그대로다 */
const isleHeight = createIsles(fbm), terrainHeight = (x, z) => { const h = baseHeight(x, z), i = isleAt(x, z); return i ? Math.max(h, sink(isleHeight(i, x, z))) : h; };

// ───────── 렌더러·장면 ─────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
const scene = new THREE.Scene();
const skyColor = new THREE.Color(0x8fd3ff);
scene.background = skyColor;
scene.fog = new THREE.Fog(skyColor, 60, 260);
scene.fog.color = skyColor; // Fog는 색을 복사하므로, 하늘색이 바뀔 때 함께 바뀌도록 같은 색을 물린다
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 700);
camera.rotation.order = 'YXZ';

const ambient = new THREE.HemisphereLight(0xffffff, 0x9fb08a, 1.5);
const sun = new THREE.DirectionalLight(0xffffff, 1.0);
scene.add(ambient, sun, sun.target);

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// ───────── 지형 (구역 단위) ─────────
//  80m 구역으로 나눠 화면 밖·먼 구역은 그리지 않는다. 법선은 높이 차로 직접 계산해 구역 경계에 이음새가 없다.
const cullables = []; // { obj, x, z, r, maxDist } — 매 프레임 거리·시야로 거르는 대상
{
  const TCHUNK = 80, TSEG = 30;
  const grassMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  grassMat.onBeforeCompile = (m) => { // 눈: 얼룩처럼 덮이기 시작해 하얗게 이어진다. 물가 모래에는 쌓이지 않는다
    m.uniforms.uSnow = shared.uSnow; m.uniforms.uBeam = shared.uBeam; m.uniforms.uRoad = shared.uRoad; m.uniforms.uRoadHalf = shared.uRoadHalf; m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    m.fragmentShader = m.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow; uniform vec4 uBeam; varying vec3 vAt; ${BEAM} ${ROAD_PARS}`).replace('#include <fog_fragment>', 'if (uBeam.w > 0.0) gl_FragColor.rgb += (gl_FragColor.rgb * 0.9 + vec3(0.10, 0.08, 0.04)) * beamAt(vAt.xz, uBeam) * 0.8;\n#include <fog_fragment>').replace('#include <color_fragment>', `#include <color_fragment>\n${ROAD_FRAG}\nif (uSnow > 0.0) { float n = 0.5 + 0.2 * sin(vAt.x * 0.9 + 1.7 * sin(vAt.z * 0.6)) + 0.2 * sin(vAt.z * 1.1 + 1.3 * sin(vAt.x * 0.7)) + 0.1 * sin(vAt.x * 3.1 + vAt.z * 2.7); float k = smoothstep(n - 0.18, n + 0.18, uSnow * 1.4 - 0.2) * smoothstep(${(WATER_Y + 0.15).toFixed(2)}, ${(WATER_Y + 0.9).toFixed(2)}, vAt.y) * (1.0 - 0.28 * roadK); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.98, 1.14), k * 0.95); }`);
  };
  const sand = new THREE.Color(0xf3e3b8), grass1 = new THREE.Color(0xa9d488), grass2 = new THREE.Color(0x86c07a), warm = new THREE.Color(0xcfdc92), moss = new THREE.Color(0x6fae78), windy = new THREE.Color(0xc4e29a), petal = new THREE.Color(0xf4cbd6), leafy = new THREE.Color(0xe2b670);
  const rock = new THREE.Color(0xa9a39a), c = new THREE.Color();
  const span = WORLD_HALF + 40;
  for (let gx = -span; gx < span; gx += TCHUNK) for (let gz = -span; gz < span; gz += TCHUNK) {
    const geo = new THREE.PlaneGeometry(TCHUNK, TCHUNK, TSEG, TSEG);
    geo.rotateX(-Math.PI / 2);
    geo.translate(gx + TCHUNK / 2, 0, gz + TCHUNK / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const normals = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = baseHeight(x, z);
      pos.setY(i, h);
      const dx = baseHeight(x + 1, z) - baseHeight(x - 1, z), dz = baseHeight(x, z + 1) - baseHeight(x, z - 1);
      const inv = 1 / Math.hypot(dx, 2, dz);
      normals[i * 3] = -dx * inv; normals[i * 3 + 1] = 2 * inv; normals[i * 3 + 2] = -dz * inv;
      c.copy(grass1).lerp(grass2, valueNoise(x * 0.05, z * 0.05)).lerp(warm, smoothstep(0.55, 0.85, valueNoise(x * 0.021 + 40, z * 0.021)) * 0.7);
      { const q = lands.zone(x, z), n = valueNoise(x * 0.31, z * 0.31), m = valueNoise(x * 0.09 + 7, z * 0.09); if (q.pine) c.lerp(moss, q.pine * 0.55); if (q.wind) c.lerp(windy, q.wind * 0.6); if (q.cherry) c.lerp(petal, q.cherry * 0.6 * smoothstep(0.5, 0.85, n * 0.5 + m * 0.6)); if (q.maple) c.lerp(leafy, q.maple * (0.25 + 0.5 * smoothstep(0.45, 0.8, n * 0.5 + m * 0.6))); }
      c.lerp(sand, 1 - smoothstep(-1.9, -0.3, h));
      c.lerp(rock, smoothstep(8.5, 13, h));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    const mesh = new THREE.Mesh(geo, grassMat);
    scene.add(mesh);
    cullables.push({ obj: mesh, x: gx + TCHUNK / 2, z: gz + TCHUNK / 2, r: TCHUNK * 0.72, maxDist: Infinity });
  }
}

// ───────── 2D 그림 판자(빌보드) 재질 ─────────
const shared = {
  uTime: { value: 0 },
  uTint: { value: new THREE.Color(1, 1, 1) },
  uFogColor: { value: skyColor },
  uFogNear: { value: 60 },
  uFogFar: { value: 260 },
  uIce: { value: 0 }, // 호수가 언 정도
  uSnow: { value: 0 }, // 눈이 쌓인 정도
  uBeam: { value: new THREE.Vector4(0, 0, 0, 0) }, // 등대 빛줄기
  uCab: { value: new THREE.Vector4(9999, 0, 9999, 0) }, uCabB: { value: new THREE.Vector3(1, 1, 1) }, // 케이블카 곤돌라나 역 지붕 자리: 그 안에도 비와 눈이 들지 않는다
  uShed: { value: new THREE.Vector4(9999, 9999, 0, 1) }, // 유람선 유리천장 자리: 그 아래에는 비와 눈이 들지 않는다
  uSoak: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 1)) }, // 물이 튀어 젖은 자리
  uWet: { value: 0 }, uDrip: { value: 0 }, // 비닐에 맺힌 빗방울, 흘러내리는 줄기
  uRoad: { value: Object.assign(new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }) }, uRoadHalf: { value: WORLD_HALF }, // 흙길 그림: 길 위에는 풀이 나지 않는다
  uHomeA: { value: Array.from({ length: 8 }, () => new THREE.Vector4(9e3, 9e3, 0, 0)) }, uHomeB: { value: Array.from({ length: 8 }, () => new THREE.Vector2(1, 0)) }, // 집 자리: 그 안의 풀은 그리지 않는다
  uOpen: { value: 0 }, // 누워서 하늘을 볼 때 1: 나무가 시야 가장자리로 물러난다
  uCam: { value: 0 }, // 카메라에서 주인공까지 거리
};
const sky = createSky(shared);
scene.add(sky.mesh);
let clouds = null; // 입체 구름: 플레이어를 만든 뒤에 띄운다
scene.add(createWater({ isles: { list: ISLES, heightAt: terrainHeight, lake: () => 0 }, size: (WORLD_HALF + 40) * 4, y: WATER_Y, half: WORLD_HALF, heightAt: baseHeight, shared, sky, inland: lakeAt }));
const VERT = `
  uniform float uTime; uniform float uSway; uniform float uFlip; uniform float uFar; uniform float uOpen; uniform vec4 uHomeA[8]; uniform vec2 uHomeB[8]; uniform sampler2D uRoad; uniform float uRoadHalf; uniform float uSnow;
  varying vec2 vUv; varying float vDepth; varying vec3 vClip; varying float vSnow; ${COLD_GLSL}
  void main() {
    vUv = vec2(mix(uv.x, 1.0 - uv.x, uFlip), uv.y);
    vec3 ipos = instanceMatrix[3].xyz; vSnow = max(uSnow, coldK(ipos.xz));
    float sx = length(instanceMatrix[0].xyz);
    float sy = length(instanceMatrix[1].xyz);
    if (uFar > 0.0) sy *= 1.0 - smoothstep(uFar * 0.6, uFar, distance(ipos.xz, cameraPosition.xz));
    if (uFar > 0.0) for (int i = 0; i < 8; i++) { vec2 d = ipos.xz - uHomeA[i].xy, b = uHomeB[i]; if (abs(d.x * b.x - d.y * b.y) < uHomeA[i].z && abs(d.x * b.y + d.y * b.x) < uHomeA[i].w) sy = 0.0; }
    if (uFar > 0.0) sy *= 1.0 - smoothstep(0.30, 0.46, texture2D(uRoad, ipos.xz / (2.0 * uRoadHalf) + 0.5).r);
    if (uOpen > 0.0 && sy > 3.0) { float k = mix(1.0, min(1.0, (distance(ipos.xz, cameraPosition.xz) * 0.55 + 0.4) / sy), uOpen); sy *= k; sx *= k; }
    vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
    vec3 p = ipos + right * position.x * sx + vec3(0.0, 1.0, 0.0) * position.y * sy;
    float gust = 0.55 + 0.45 * sin(uTime * 0.31 + (ipos.x + ipos.z) * 0.02);
    p += right * (sin(uTime * 1.15 + ipos.x * 0.35 + ipos.z * 0.25) + 0.35 * sin(uTime * 2.3 + ipos.x)) * gust * 0.06 * sy * position.y * position.y * uSway;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv; vClip = gl_Position.xyw;
  }`;
const FRAG = `
  uniform sampler2D uMap; uniform vec3 uTint; uniform vec3 uFogColor;
  uniform float uFogNear; uniform float uFogFar; uniform float uGlow; uniform float uFade; varying float vSnow; uniform float uSnowy;
  varying vec2 vUv; varying float vDepth; varying vec3 vClip; uniform float uCam;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.5) discard;
    // 카메라 코앞의 나무는 흩어지듯 옅어져 시야를 막지 않는다
    if (uFade > 0.5 && vDepth < max(4.0, uCam)) {
      float keep = smoothstep(1.6, 4.0, vDepth);
      // 주인공 앞을 가리는 부분만 둥글게 비춰 보인다
      if (vDepth < uCam - 0.3) keep = min(keep, mix(0.12, 1.0, smoothstep(0.22, 0.6, length(vClip.xy / vClip.z * vec2(1.7, 1.0) + vec2(0.0, 0.12)))));
      if (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > keep) discard;
    }
    if (vSnow * uSnowy > 0.0) { float b = dot(c.rgb, vec3(0.33)), k = smoothstep(0.62, 0.86, vUv.y * 0.55 + b * 0.85 + 0.06 * sin(vUv.x * 21.0) + max(0.0, uSnowy - 1.0)); c.rgb = mix(c.rgb, vec3(0.92, 0.97, 1.05), k * vSnow * min(uSnowy, 0.94)); } // 위쪽 밝은 면부터 하얗게
    vec3 col = c.rgb * mix(uTint * mix(0.86, 1.04, smoothstep(0.0, 0.55, vUv.y)), vec3(1.0), uGlow);
    col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vDepth));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

function makeTexture(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function billboardMaterial(map, { sway = 1, glow = 0, far = 0, fade = 0, snowy = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uMap: { value: map }, uSway: { value: sway }, uGlow: { value: glow }, uFlip: { value: 0 }, uFar: { value: far }, uFade: { value: fade }, uSnowy: { value: snowy } },
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
  });
}
/** 사람 그림판: 구르고 기울 수 있다. 몸통(아래에서 0.27)을 축으로 돈다 */
function bodyMaterial(map) { const m = billboardMaterial(map, { sway: 0 }), from = 'vec3 p = ipos + right * position.x * sx + vec3(0.0, 1.0, 0.0) * position.y * sy;'; if (!m.vertexShader.includes(from)) throw new Error('사람 그림판 셰이더가 바뀌었어요'); m.uniforms.uTurn = { value: 0 }; m.uniforms.uDamp = { value: 0 }; m.fragmentShader = `uniform float uDamp;\n${m.fragmentShader.replace('vec3 col = c.rgb * mix(', 'vec3 col = c.rgb * mix(vec3(1.0), vec3(0.74, 0.79, 0.88), uDamp) * mix(')}`; m.vertexShader = `uniform float uTurn;\n${m.vertexShader.replace(from, 'float ts = sin(uTurn), tc = cos(uTurn), qx = position.x * sx, qy = (position.y - 0.27) * sy; vec3 p = ipos + right * (qx * tc - qy * ts) + vec3(0.0, 1.0, 0.0) * (qx * ts + qy * tc + 0.27 * sy);')}`; return m; }
const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);

// ───────── 그림 그리기(임시 그림, 나중에 교체) ─────────
function blob(ctx, x, y, r, fill, stroke = 'rgba(120,90,80,.22)') {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
}
/** 밑동을 덮는 풀 몇 포기 */
function tuft(ctx, x, y, half, r) { for (let i = 0; i < 17; i += 1) { const u = (r() * 2 - 1), a = x + u * half, l = (13 + r() * 17) * (1 - Math.abs(u) * 0.45); ctx.fillStyle = ['#7fbf68', '#93cb77', '#a9d488'][i % 3]; ctx.beginPath(); ctx.moveTo(a - 5, y); ctx.quadraticCurveTo(a - 2, y - l * 0.6, a + u * 9, y - l); ctx.quadraticCurveTo(a + 4, y - l * 0.5, a + 5, y); ctx.fill(); } }
//  수채화처럼 외곽선 없이 덩어리를 겹쳐 그린다. 아래는 그늘, 위는 햇빛.
function treeTex(dark, mid, light, trunk = '#9a7457', seed = 1) {
  return makeTexture(384, 512, (ctx, w, h) => {
    const r = mulberry32(seed);
    ctx.fillStyle = trunk; ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.985); ctx.quadraticCurveTo(w * 0.455, h * 0.95, w * 0.468, h * 0.8); ctx.lineTo(w * 0.47, h * 0.5); ctx.lineTo(w * 0.54, h * 0.5); ctx.lineTo(w * 0.542, h * 0.8); ctx.quadraticCurveTo(w * 0.555, h * 0.95, w * 0.655, h * 0.985); ctx.quadraticCurveTo(w * 0.59, h * 0.975, w * 0.55, h); ctx.quadraticCurveTo(w * 0.51, h * 0.965, w * 0.46, h); ctx.quadraticCurveTo(w * 0.43, h * 0.975, w * 0.36, h * 0.985); ctx.fill();
    { const q = ctx.createLinearGradient(w * 0.46, 0, w * 0.56, 0); q.addColorStop(0, 'rgba(255,235,205,.22)'); q.addColorStop(0.45, 'rgba(255,235,205,0)'); q.addColorStop(1, 'rgba(70,40,30,.3)'); ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = q; ctx.fillRect(0, h * 0.5, w, h * 0.5); ctx.restore(); }
    tuft(ctx, w * 0.5, h, w * 0.17, r);
    const puffs = [[.5, .27, .27], [.29, .40, .20], [.71, .40, .20], [.5, .47, .24], [.36, .22, .17], [.65, .23, .17], [.22, .50, .13], [.79, .50, .13]];
    ctx.fillStyle = dark; for (const [x, y, q] of puffs) { ctx.beginPath(); ctx.arc(w * x, h * y + 12, w * q, 0, 7); ctx.fill(); }
    ctx.fillStyle = mid; for (const [x, y, q] of puffs) { ctx.beginPath(); ctx.arc(w * x - 3, h * y - 6, w * q * 0.93, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 95; i += 1) {
      const x = 0.12 + r() * 0.76, y = 0.08 + r() * 0.52, up = y < 0.12 + r() * 0.42;
      ctx.globalAlpha = 0.16 + r() * 0.26; ctx.fillStyle = up ? light : dark;
      ctx.beginPath(); ctx.ellipse(w * x, h * y, 9 + r() * 20, 7 + r() * 12, r() * 3, 0, 7); if (h * y < h * 0.62) ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  });
}
function pineTex() {
  return makeTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8f6c52'; ctx.beginPath(); ctx.moveTo(w * 0.36, h * 0.99); ctx.quadraticCurveTo(w * 0.455, h * 0.965, w * 0.46, h * 0.84); ctx.lineTo(w * 0.54, h * 0.84); ctx.quadraticCurveTo(w * 0.545, h * 0.965, w * 0.64, h * 0.99); ctx.quadraticCurveTo(w * 0.5, h * 0.965, w * 0.36, h * 0.99); ctx.fill(); ctx.fillStyle = 'rgba(70,40,30,.22)'; ctx.fillRect(w * 0.505, h * 0.84, w * 0.034, h * 0.13); tuft(ctx, w * 0.5, h, w * 0.18, mulberry32(77));
    const tiers = [[.88, 112], [.71, 94], [.54, 75], [.38, 56], [.24, 37]];
    tiers.forEach(([y, half], i) => {
      const top = h * (y - 0.27), bot = h * y, mid = w / 2;
      const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#8cc79a'); g.addColorStop(1, i % 2 ? '#4f9878' : '#5aa382');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mid, top - 4);
      ctx.quadraticCurveTo(mid + half * 0.35, bot - 46, mid + half, bot - 8); ctx.quadraticCurveTo(mid + half * 0.96, bot + 8, mid + half * 0.72, bot);
      for (let k = 0; k < 4; k += 1) { const x0 = mid + half * (0.72 - k * 0.36), x1 = x0 - half * 0.36; ctx.quadraticCurveTo((x0 + x1) / 2, bot + 17, x1, bot); }
      ctx.quadraticCurveTo(mid - half * 0.96, bot + 8, mid - half, bot - 8); ctx.quadraticCurveTo(mid - half * 0.35, bot - 46, mid, top - 4); ctx.fill();
    });
  });
}
function flowerTex(petal, center = '#ffe27a') {
  return makeTexture(64, 96, (ctx, w, h) => {
    ctx.strokeStyle = '#7fb868'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w / 2, h); ctx.lineTo(w / 2, h * 0.38); ctx.stroke();
    ctx.fillStyle = '#93cc7b'; ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.78, 12, 5, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.64, h * 0.68, 12, 5, 0.6, 0, 7); ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      blob(ctx, w / 2 + Math.cos(a) * 13, h * 0.3 + Math.sin(a) * 13, 11, petal);
    }
    blob(ctx, w / 2, h * 0.3, 8, center);
  });
}
function mushroomTex() {
  return makeTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f6ecd6'; ctx.fillRect(w * 0.4, h * 0.5, w * 0.2, h * 0.5);
    ctx.fillStyle = '#ee8278'; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.5, w * 0.42, h * 0.38, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(150,70,60,.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const [x, y] of [[.3, .38], [.5, .26], [.68, .4], [.42, .42]]) { ctx.beginPath(); ctx.arc(w * x, h * y, 4, 0, 7); ctx.fill(); }
  });
}
function berryTex() {
  return makeTexture(96, 80, (ctx, w, h) => {
    blob(ctx, w * 0.5, h * 0.62, 30, '#74b66c'); blob(ctx, w * 0.3, h * 0.7, 20, '#8cc97c'); blob(ctx, w * 0.7, h * 0.7, 20, '#8cc97c');
    for (const [x, y] of [[.35, .55], [.55, .45], [.66, .64], [.45, .72], [.25, .72]]) blob(ctx, w * x, h * y, 6, '#ee6f80', 'rgba(150,50,60,.35)');
  });
}
function rockTex() { // 둥근 바위 둘이 기대 있고, 아래는 이끼와 풀에 묻힌다
  return makeTexture(256, 192, (ctx, w, h) => {
    const r = mulberry32(41), stone = (P, col, lit, dim) => {
      ctx.save(); ctx.beginPath(); P.forEach(([x, y], i) => { const [p, q] = P[(i + 1) % P.length], m = [(x + p) / 2 * w, (y + q) / 2 * h]; if (i) ctx.quadraticCurveTo(x * w, y * h, ...m); else ctx.moveTo(...m); }); ctx.quadraticCurveTo(P[0][0] * w, P[0][1] * h, (P[0][0] + P[1][0]) / 2 * w, (P[0][1] + P[1][1]) / 2 * h); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(112,98,92,.45)'; ctx.stroke(); ctx.clip();
      const x0 = Math.min(...P.map((q) => q[0])) * w, x1 = Math.max(...P.map((q) => q[0])) * w, y0 = Math.min(...P.map((q) => q[1])) * h, W = x1 - x0; ctx.fillStyle = lit; ctx.beginPath(); ctx.ellipse(x0 + W * 0.42, y0 + h * 0.16, W * 0.36, h * 0.17, -0.12, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,250,.35)'; ctx.beginPath(); ctx.ellipse(x0 + W * 0.36, y0 + h * 0.12, W * 0.19, h * 0.07, -0.2, 0, 7); ctx.fill(); ctx.fillStyle = dim; ctx.beginPath(); ctx.moveTo(x1, y0 + h * 0.2); ctx.quadraticCurveTo(x1 - W * 0.3, h * 0.62, x0 + W * 0.5, h); ctx.lineTo(x1, h); ctx.fill(); ctx.fillRect(x0, h * 0.86, W, h * 0.14);
      ctx.strokeStyle = 'rgba(104,92,88,.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + W * 0.6, y0 + h * 0.14); ctx.lineTo(x0 + W * 0.55, y0 + h * 0.3); ctx.lineTo(x0 + W * 0.62, y0 + h * 0.42); ctx.stroke(); for (let i = 0; i < 26; i += 1) { ctx.fillStyle = i % 2 ? 'rgba(90,80,78,.16)' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(x0 + r() * W, y0 + r() * (h - y0), 1.5 + r() * 3, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(136,176,112,.75)'; for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.ellipse(x0 + W * (0.12 + r() * 0.5), h * (0.74 + r() * 0.12), 8 + r() * 13, 5 + r() * 5, 0, 0, 7); ctx.fill(); } ctx.restore(); };
    stone([[0.62, 1.06], [0.6, 0.62], [0.72, 0.42], [0.88, 0.46], [0.97, 0.68], [0.96, 1.06]], '#b3aca6', '#cfc8bf', 'rgba(104,94,98,.28)'); stone([[0.04, 1.08], [0.05, 0.6], [0.16, 0.26], [0.36, 0.08], [0.58, 0.14], [0.72, 0.42], [0.78, 0.8], [0.76, 1.08]], '#bdb6ae', '#dad3c8', 'rgba(104,94,98,.26)');
    for (let i = 0; i < 5; i += 1) tuft(ctx, w * (0.12 + i * 0.19), h, w * 0.1, r);
  });
}
function crystalTex() {
  return makeTexture(64, 96, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d9fbff'); g.addColorStop(1, '#5ac8ff');
    ctx.beginPath(); ctx.moveTo(w / 2, 2); ctx.lineTo(w * .85, h * .45); ctx.lineTo(w * .62, h - 2); ctx.lineTo(w * .38, h - 2); ctx.lineTo(w * .15, h * .45); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,80,140,.55)'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(w / 2, 6); ctx.lineTo(w * .45, h - 6); ctx.stroke();
  });
}
function obsidianTex() { // 화산섬: 각진 검은 유리
  return makeTexture(160, 144, (c) => { c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(58,38,62,.8)'; const f = (col, p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); }; const out = [[14, 140], [22, 74], [58, 20], [92, 8], [130, 58], [148, 140]]; f('#453a58', out); f('#6b5c86', [[58, 20], [92, 8], [84, 70], [46, 88]]); f('#382e49', [[92, 8], [130, 58], [118, 96], [84, 70]]); f('#584a72', [[46, 88], [84, 70], [118, 96], [96, 140], [34, 140]]); f('#9d8cc0', [[60, 26], [76, 20], [66, 62], [50, 72]]); f('rgba(255,255,255,.85)', [[64, 30], [71, 27], [64, 52], [57, 57]]); f('rgba(240,150,110,.5)', [[118, 100], [138, 120], [140, 138], [104, 138]]); c.beginPath(); out.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); });
}
function flameflowerTex() { // 화산섬: 불꽃 모양 꽃잎
  return makeTexture(128, 160, (c) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#6f8a5a'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 158); c.quadraticCurveTo(58, 120, 64, 88); c.stroke(); c.fillStyle = '#8fae6b'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(63, 142); c.quadraticCurveTo(64 + s * 16, 112, 64 + s * 40, 116); c.quadraticCurveTo(64 + s * 30, 138, 63, 142); c.fill(); } c.lineWidth = 3; c.strokeStyle = 'rgba(150,54,46,.75)'; const petal = (a, l, w, col) => { c.save(); c.translate(64, 86); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-w, -l * 0.2, -w * 0.7, -l * 0.62, w * 0.12, -l); c.bezierCurveTo(w * 0.35, -l * 0.6, w, -l * 0.3, 0, 6); c.fill(); c.stroke(); c.restore(); }; for (const a of [-1.15, 1.15, -0.62, 0.62]) petal(a, 62, 21, '#ee7258'); petal(0, 78, 23, '#f4915c'); petal(-0.3, 46, 14, '#fbc36a'); petal(0.3, 46, 14, '#fbc36a'); petal(0, 40, 12, '#ffe9a3'); });
}
function snowcrystalTex() { // 눈섬: 여섯 갈래 결정
  return makeTexture(160, 160, (c) => { c.translate(80, 84); c.lineCap = c.lineJoin = 'round'; for (const [col, w] of [['rgba(74,132,178,.85)', 17], ['#dff5ff', 9], ['#ffffff', 3]]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 6; i += 1) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -66); for (const [y, l] of [[-28, 13], [-46, 17]]) { c.moveTo(-l, y - l * 0.8); c.lineTo(0, y); c.lineTo(l, y - l * 0.8); } c.stroke(); c.restore(); } } });
}
function winterberryTex() { // 눈섬: 눈 얹힌 덤불에 빨간 열매
  return makeTexture(192, 172, (c) => { c.lineCap = 'round'; c.strokeStyle = '#7a5a48'; c.lineWidth = 7; for (const x of [-52, -22, 12, 48]) { c.beginPath(); c.moveTo(96, 170); c.quadraticCurveTo(96 + x * 0.4, 110, 96 + x, 62); c.stroke(); } for (const [x, y, q, k] of [[52, 88, 36, '#5f9578'], [138, 88, 36, '#5f9578'], [96, 70, 42, '#74aa88'], [74, 112, 34, '#6aa07f'], [120, 114, 34, '#6aa07f']]) { c.fillStyle = k; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } c.fillStyle = '#f7fbff'; for (const [x, y, a, b] of [[96, 38, 34, 13], [46, 62, 24, 10], [146, 62, 24, 10]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); } for (const [x, y] of [[62, 92], [84, 74], [112, 82], [134, 96], [96, 108], [72, 124], [122, 124]]) { c.fillStyle = '#d9463f'; c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.fill(); c.strokeStyle = 'rgba(110,30,34,.6)'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - 3, y - 3, 2.6, 0, 7); c.fill(); } });
}
function grassTex(a = '#7fbf68', b = '#b9e08c', seed = 5) {
  return makeTexture(192, 96, (ctx, w, h) => {
    const r = mulberry32(seed);
    for (let i = 0; i < 26; i += 1) {
      const x = 0.08 + r() * 0.84, tall = h * (0.35 + r() * 0.55) * (1 - Math.abs(x - 0.5) * 0.9), lean = (r() - 0.5) * 34, half = 3 + r() * 2.5;
      const g = ctx.createLinearGradient(0, h, 0, h - tall); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(w * x - half, h); ctx.quadraticCurveTo(w * x - half * 0.6, h - tall * 0.55, w * x + lean, h - tall); ctx.quadraticCurveTo(w * x + half, h - tall * 0.5, w * x + half, h); ctx.fill();
    }
  });
}
function daisyTex(petal, core) {
  return makeTexture(128, 64, (ctx, w, h) => {
    const r = mulberry32(petal.length + core.charCodeAt(2));
    for (const x of [.16, .38, .6, .84]) {
      const y = 0.2 + r() * 0.35; ctx.strokeStyle = '#86bf6c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * x + 3, h); ctx.lineTo(w * x, h * y); ctx.stroke();
      ctx.fillStyle = petal; for (let i = 0; i < 6; i += 1) { const a = i / 6 * 6.283; ctx.beginPath(); ctx.arc(w * x + Math.cos(a) * 6, h * y + Math.sin(a) * 5, 4.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(w * x, h * y, 4, 0, 7); ctx.fill();
    }
  });
}
//  주인공: 앞모습·뒷모습·앉은 뒷모습·움직임·잠든 얼굴. 그리는 법과 차림은 person.js. look을 주지 않으면 처음 모습(구조대 등)
//  잠든 얼굴(nap)은 한 변이 앞모습 그림의 200px에 해당한다
const NAP = 200 / 384;
function playerTex(kind, cape = '#8fc9bd', doll = -1, look = BARE) {
  return kind === 'nap' ? makeTexture(400, 400, (c) => { c.scale(2, 2); c.translate(100, 94); drawNap(c, look); }) : makeTexture(256, 384, (c, w, h) => drawPerson(c, w, h, kind, cape, doll, look));
}
// ───────── 장애물(나무·바위) 격자 ─────────
const CELL = 8;
const obstacles = new Map();
function addObstacle(x, z, r) {
  const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  if (!obstacles.has(key)) obstacles.set(key, []);
  const o = { x, z, r }; obstacles.get(key).push(o); return o;
}
function moveObstacle(o, x, z) {
  const old = obstacles.get(`${Math.floor(o.x / CELL)},${Math.floor(o.z / CELL)}`); old.splice(old.indexOf(o), 1);
  Object.assign(o, { x, z, top: undefined }); const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!obstacles.has(key)) obstacles.set(key, []); obstacles.get(key).push(o);
}
function dropObstacle(o) { const list = obstacles.get(`${Math.floor(o.x / CELL)},${Math.floor(o.z / CELL)}`), i = list ? list.indexOf(o) : -1; if (i >= 0) list.splice(i, 1); }
function around(x, z) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), out = []; for (let i = cx - 1; i <= cx + 1; i += 1) for (let j = cz - 1; j <= cz + 1; j += 1) out.push(...(obstacles.get(`${i},${j}`) || [])); return out; }
const FILM = !MULTI && new URL(location.href).searchParams.get('film') === '1'; let cinema = null, spook = null; // 시네마틱 모드(cinema.js)일 때만
let boat = null, sights = null; // 나무배와, 다리·이정표·풍차: 아래에서 만든다
let hit = null; const cl01 = (v) => Math.min(1, Math.max(0, v)); let ship = null, seaway = null, air = null, lift = null, pads = null, airless = false; let buoys; // airless: 열기구가 제 바구니를 장애물로 세지 않게
 // 유람선과 선착장: 아래에서 만든다
let xmas = null, xmasOpen = null; const xmasReady = new Promise((ok) => { xmasOpen = ok; }); // 크리스마스 장식: 철에만 불러온다
let maze = null, tramp = null; // 정원 미로와 트램펄린: 아래에서 세운다
let manor = null; // 관리자 대저택: 아래에서 세운다
let tower = null; // 등대: 아래에서 세운다
//  화산섬의 바위·나무·줍는 것 자리는 늘 알고 있고, 모형은 가까이 갈 때 만든다
const volc = volcanoSpots({ seeded: mulberry32, heightAt: terrainHeight, waterY: WATER_Y }), frost = snowSpots({ seeded: mulberry32, heightAt: terrainHeight, waterY: WATER_Y }); let regions = null;
const solids = []; // 집처럼 네모난(모서리가 둥근) 장애물 { x, z, c, s, hx, hz, r, top }
/** 그루터기 말고 땅에 박힌 것(나무·바위)이 반지름 안에 있으면 그것을 */
const trunks = (x, z, radius) => around(x, z).find((o) => Math.hypot(o.x - x, o.z - z) < o.r + radius) || null;
let tops = null, spray = null; // 윗면(tops.js)과 물보라(splash.js): 아래에서 만든다
/** 이 장애물보다 높이 떠 있어 위로 지나가는가 */
function above(o, x, z) {
  if (o.r >= 1.8 && !o.tree && !o.stand) { const b = tops.near(x, z).find((q) => q.tent); if (b) { const h = tops.on(b, x, z); return h === -Infinity || player.y >= h - STEP; } }
  o.top ??= o.tree ? o.tree.h + o.tree.s * 0.95 : terrainHeight(o.x, o.z) + 2.5; return player.y >= o.top - (o.stand ? STEP : 0);
}
function collide(x, z, radius, me = false) {
  const up = me && !!tops, y = up ? player.y : 0;
  if (x < -300 && Math.abs(z - VOLC.z) < 20) { const dx = x - VOLC.x, dz = z - VOLC.z, d = Math.hypot(dx, dz), min = VOLC.lava + 0.7 + radius; if (d < min) { const k = min / (d || 1); x = VOLC.x + (d ? dx : 1) * k; z = VOLC.z + dz * k; } } // 용암에는 들어가지 않는다
  if (sights && x < -60 && x > -100 && z < -10 && z > -42) [x, z] = sights.push(x, z);
  if (z < -290 && x > 240 && x < 272 && !(up && y >= domeAt(x, z) - STEP && y > terrainHeight(x, z) + 0.5)) [x, z] = pushIgloo(x, z, radius); if (tower && !(up && y > tower.base + tower.H + 3.4)) [x, z] = tower.push(x, z, radius); if (manor && !(up && (y > manor.base + 3 && !tops.wall(x, z, y) || (y > manor.base + 0.5 && tops.rails.near(x, z))))) [x, z] = manor.push(x, z, radius); if (maze && !(up && y > terrainHeight(maze.x, maze.z) + 2.4)) [x, z] = maze.push(x, z, radius); if (tramp) [x, z] = tramp.push(x, z, radius, me); if (air && !airless) [x, z] = air.push(x, z, radius); if (lift) [x, z] = lift.push(x, z, radius, me); if (up) [x, z] = tops.rails.push(x, z, y, Math.min(radius, 0.4));
  for (const o of solids) {
    const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 64) continue; let lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; const qx = Math.max(-o.hx, Math.min(o.hx, lx)), qz = Math.max(-o.hz, Math.min(o.hz, lz)), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), min = o.r + radius; if (d >= min || (up && tops.over(o, x, z, y))) continue;
    if (d > 1e-5) { lx = qx + ex / d * min; lz = qz + ez / d * min; } else if (o.hx - Math.abs(lx) < o.hz - Math.abs(lz)) lx = (lx < 0 ? -1 : 1) * (o.hx + min); else lz = (lz < 0 ? -1 : 1) * (o.hz + min); x = o.x + lx * o.c + lz * o.s; z = o.z - lx * o.s + lz * o.c;
  }
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = cx - 1; i <= cx + 1; i += 1) for (let j = cz - 1; j <= cz + 1; j += 1) {
    const list = obstacles.get(`${i},${j}`);
    if (!list) continue;
    for (const o of list) {
      const dx = x - o.x, dz = z - o.z, min = o.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6 && !(up && above(o, x, z))) { const d = Math.sqrt(d2); x = o.x + (dx / d) * min; z = o.z + (dz / d) * min; }
    }
  }
  return { x, z };
}

/** 위에서 내려와 벽 속에 걸쳤을 때 한 번에 튀지 않고 스르르 비켜난다 */
const ooze = (x, z, c, dt) => { const dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz), k = Math.max(0.05, 9 * dt); return l <= 0.45 ? c : { x: x + dx / l * k, z: z + dz / l * k }; };
/** 이글루의 둥근 지붕 높이 */
const domeAt = (x, z) => { const q = SNOW.igloos[igloo(x, z)]; return q ? terrainHeight(q.x, q.z) + 2.7 * Math.sqrt(Math.max(0, 1 - ((x - q.x) ** 2 + (z - q.z) ** 2) / SNOW.R ** 2)) : -Infinity; };
/** 이 높이에서 떨어지면 닿을 곳 { y, e 탄성, deep 깊은 물, ship 유람선 갑판, slick 미끄러운 지붕 } */
function below(x, z, y, lone = false) {
  const u = x + 1e-6, h = tower?.near({ x, z }) ? Math.max(terrainHeight(x, z), tower.floor(x, z, y)) : bareAt(u, z); let out = { y: h, e: 0 };
  if (tramp?.onBed(x, z)) out.e = 0.72; const T = tops?.floor(x, z, y); if (T && T.y > out.y) out = { ...T }; const q = SNOW.igloos[igloo(x, z)], d = q && domeAt(x, z); if (q && d <= y + STEP && d > out.y) { const n = Math.hypot(x - q.x, z - q.z) || 1; out = { y: d, e: 0, slick: true, dx: (x - q.x) / n, dz: (z - q.z) / n }; }
  if (y - out.y < 14) for (const m of mongsil?.all || []) if (m.mesh.visible && m.deck == null && Math.hypot(m.x - x, m.z - z) < m.size * 0.42) { const v = m.y + m.size * 0.8; if (v > out.y && y > v - 0.1) out = { y: v, e: 0.55, mong: m }; }
  if (!lone && ship && !ship.on && !ship.coming && may('boat') && ship.under(x, z) && y > ship.deckY() - 0.7) return { y: ship.topAt(x, z, y), e: 0, ship: true };
  if (out.y <= WATER_Y - 0.55) return { y: WATER_Y, e: 0, deep: true }; return out;
}
let dry = [0, 4]; // 마지막으로 디딘 마른 땅
// ───────── 움직이는 윗면에 함께 실려 가기 ─────────
let held = null; // 딛고 선 탈것 { b, x, y, z, d 지난 장면의 자리, v 빠르기, px, py, pz }
const rides = () => [...(lift?.tops || []), ...(air ? [air.top] : [])];
/** 탈것이 움직인 만큼 몸과 카메라를 옮긴다. 너무 멀리 옮겨 갔으면 놓는다 */
function carry(dt, t) {
  if (!held) return; const h = held, b = h.b; b.sync(t); const p = b.root.position, turn = b.root.rotation.y - h.d, D = Math.abs(turn) < 1 ? turn : 0;
  if (!b.root.visible || Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) > 4 || Math.hypot(player.x - h.px, player.y - h.py, player.z - h.pz) > 3) { held = null; return; }
  const a = player.x - h.x, c = player.z - h.z, s = Math.sin(D), k = Math.cos(D), x = p.x + a * k + c * s, z = p.z - a * s + c * k, dx = x - player.x, dy = p.y - h.y, dz = z - player.z;
  player.x = x; player.y += dy; player.z = z; player.yaw += D; camYaw += D; if (camY !== null) camY += dy; park?.carry(dx, dy, dz); if (dt > 0) h.v = [dx / dt, dz / dt]; keepOn(b);
}
function keepOn(b) { const p = b.root.position, v = held?.b === b ? held.v : [0, 0]; held = { b, x: p.x, y: p.y, z: p.z, d: b.root.rotation.y, v, px: player.x, py: player.y, pz: player.z }; }
/** 걸음이 끝난 뒤: 딛고 있거나 매달렸거나 그 위로 뛰어오른 동안은 계속 실려 간다 */
function grip(on) {
  const b = !on ? null : foot?.b?.ride !== undefined ? foot.b : park?.ride || (held && !player.onGround && player.y >= tops.at(held.b, player.x, player.z) - 0.5 && tops.at(held.b, player.x, player.z) > -1e9 ? held.b : null);
  if (b) keepOn(b); else if (held) { if (on && !player.onGround) { vx += held.v[0]; vz += held.v[1]; } held = null; }
}
/** 탈것의 윗면에 세운다. 자리는 탈것 기준 */
function perch(b, lx, ly, lz) { b.sync(clock.elapsedTime); const p = b.root.position, s = Math.sin(b.root.rotation.y), c = Math.cos(b.root.rotation.y); player.x = p.x + lx * c + lz * s; player.z = p.z - lx * s + lz * c; player.y = p.y + ly; player.vy = 0; player.onGround = true; held = null; keepOn(b); }
/** 서버와 다른 사람에게 알릴 자리 [종류, 번호, x, 높이, z] */
function atop() { if (!held) return null; const q = held, a = player.x - q.x, c = player.z - q.z, s = Math.sin(q.d), k = Math.cos(q.d); return [q.b.ride, q.b.i, a * k - c * s, player.y - q.y, a * s + c * k, q.d]; }
function atopSpot([k, i], a, h, c) { const b = rides().find((q) => q.ride === k && q.i === i); if (!b) return null; b.sync(clock.elapsedTime); const p = b.root.position, s = Math.sin(b.root.rotation.y), n = Math.cos(b.root.rotation.y); return [p.x + a * n + c * s, p.y + h, p.z - a * s + c * n]; }
/** 난간·윗면·공중에서 자전거를 꺼내 타고 뛰어내린다. 탈것의 빠르기를 이어받고 바깥으로 달려 나간다 */
function bikeLeap() {
  if (!may('boat', true)) { toast('지금은 탈것을 탈 권한이 없어요'); return; } if (!bike.has) return; const o = ship.on ? ship : air.on ? air : null; let v = [0, 0], out = [-Math.sin(player.yaw), -Math.cos(player.yaw)], vy = 3.2;
  if (glide.falling) { const q = glide.swap(); if (!q) return; v = [q.vx, q.vz]; vy = q.vy; }
  else if (o?.steady) { v = o === ship ? [...ship.moving] : [air.vel[0], air.vel[1]]; if (o.rimSide(...out) <= 0) { if (o === ship) { const s = Math.sin(ship.S.dir), c = Math.cos(ship.S.dir), e = Math.sign((player.x - ship.S.x) * c - (player.z - ship.S.z) * s) || 1; out = [e * c, -e * s]; } else { const c = air.root.position, n = Math.hypot(player.x - c.x, player.z - c.z) || 1; out = [(player.x - c.x) / n, (player.z - c.z) / n]; } } }
  else if (held) v = [...held.v]; else return;
  if (!glide.falling && (o || held)) { const y = +player.y.toFixed(2); if (o === ship) ship.quitDeck(); else if (o) air.quit(); held = null; net?.post({ t: 'glide', a: 'jump', y }); net?.post({ t: 'glide', a: 'off' }); }
  const X = v[0] + out[0] * 6, Z = v[1] + out[1] * 6; if (!bike.dash(Math.atan2(-X, -Z), Math.hypot(X, Z))) return; player.vy = vy; player.onGround = false; hopped = false; sound.jump('up'); toast('🚲 자전거를 타고 뛰어내렸어요!', 2600);
}
const leapOpts = () => (bike?.has && !bike.on && !race?.on && (ship?.steady || air?.steady || held || glide?.falling) ? [['🚲', '자전거 타고 뛰어내리기', bikeLeap]] : []);
/** 역에 들어온 곤돌라의 지붕에서 역 지붕으로 */
function eaveUp() { const q = held?.b.ride === 2 && lift.eave(player.x, player.z); if (!q) return null; const y = tops.at(q.b, q.tx, q.tz); return y > player.y + 0.6 && y < player.y + 3.4 ? () => { const n = Math.hypot(q.tx - q.ex, q.tz - q.ez), dx = (q.tx - q.ex) / n, dz = (q.tz - q.ez) / n; vx = vz = 0; held = null; park.hoist({ y, top: y, ex: q.ex, ez: q.ez, tx: q.tx, tz: q.tz }, dx, dz); } : null; }
const atopMenu = () => { const b = held.b, m = mongsil.pal, up = eaveUp(); return { title: b.ride ? '🚡 곤돌라 지붕' : '🎈 풍선 위', note: '', opts: [b.ride ? ['🚡', '안으로 들어가기', () => lift.enter(b.i)] : ['🎈', '바구니로 내려가기', () => air.enter()], ...(up ? [['🧗', '역 지붕 위로 올라가기', () => eaveUp()?.()]] : []), ...leapOpts(), ...(m ? [['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]] : [])] }; };
/** 공중에서 뛰어내릴 수 있는 때인가 */
const canLeap = () => !!glide && !!tops && !glide.on && !cinema && !race?.on && !sea?.on && !boat?.aboard && !lift?.on && !sitting && !tent.inside;
/** 뱃전이나 바구니 턱을 넘어 뛰어내린다 */
function overboard(v, out) { const n = Math.hypot(out[0], out[1]) || 1; glide.leap({ vx: v[0] + out[0] / n * 3, vz: v[1] + out[1] / n * 3, vy: Math.max(player.vy, 2.5), lone: 'off' /* 뱃전을 벗어날 때까지는 갑판에 다시 내리지 않는다 */ }); }

// ───────── 월드 채우기 ─────────
const dummy = new THREE.Object3D();
function randomSpot(min = -0.4, avoidHome = 12) {
  for (let i = 0; i < 40; i += 1) {
    const x = (rand() * 2 - 1) * (WORLD_HALF - 20), z = (rand() * 2 - 1) * (WORLD_HALF - 20);
    if (Math.hypot(x, z) < avoidHome) continue;
    const h = baseHeight(x, z);
    if (h > min) return { x, z, h };
  }
  return null;
}
function scatter(count, { mask, min = -0.4, avoidHome = 12 } = {}) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 30) {
    guard += 1;
    const p = randomSpot(min, avoidHome);
    if (p && (!mask || mask(p))) out.push(p);
  }
  return out;
}
const CHUNK = 128;
function instanced(map, spots, { scale = [1, 1], sway = 1, glow = 0, fade = 0, snowy = 0.92, maxDist = Infinity } = {}) {
  const material = billboardMaterial(map, { sway: CALM ? sway * 0.3 : sway, glow, fade, snowy: glow ? 0 : snowy, far: Number.isFinite(maxDist) ? maxDist : 0 });
  const aspect = map.image.width / map.image.height;
  const groups = new Map();
  for (const p of spots) {
    const key = `${Math.floor(p.x / CHUNK)},${Math.floor(p.z / CHUNK)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  for (const [key, list] of groups) {
    const mesh = new THREE.InstancedMesh(quad, material, list.length);
    list.forEach((p, i) => {
      const [lo, hi] = typeof scale === 'function' ? scale(p) : scale, s = lo + rand() * (hi - lo);
      p.s = s; p.aspect = aspect; p.mesh = mesh; p.index = i;
      dummy.position.set(p.x, p.h - 0.05, p.z);
      if (inGarden(p.x, p.z, 0.5 + (sway === 0.6 ? s * aspect * 0.3 : 0))) { p.cleared = true; dummy.scale.setScalar(0.0001); } else if (razed(p.x, p.z, typeof scale === 'function' || scale[1] >= 3)) { p.razed = true; dummy.scale.setScalar(0.0001); } else dummy.scale.set(s * aspect, s, s); // 꽃밭 자리는 비워 둔다
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.computeBoundingSphere();
    scene.add(mesh);
    const [cx, cz] = key.split(',').map(Number);
    cullables.push({ obj: mesh, x: (cx + 0.5) * CHUNK, z: (cz + 0.5) * CHUNK, r: CHUNK * 0.72, maxDist });
  }
}

const forest = (p) => fbm(p.x * 0.02 + 3, p.z * 0.02 + 9) > 0.46;
const meadow = (p) => fbm(p.x * 0.03 + 50, p.z * 0.03 + 70) > 0.48;

let pineMap = null, rocks = []; const treeList = []; // 벨 수 있는 나무 { id, kind, x, z, h, s, aspect, mesh, index, r, ob, shade }
const shade = []; // 나무·바위 밑 그늘
let blossomSpots = [];
const mapDots = []; // 지도에 찍을 나무 { x, z, c }
// 나무: 참나무, 벚꽃나무, 소나무
{
  //  지역마다 나무가 다르다: 깊은 숲은 키 큰 소나무, 벚꽃 골짜기, 단풍 언덕, 바람 언덕은 거의 풀밭. 그 밖은 참나무가 섞인 들
  const Z = (p) => (p.zone ||= lands.zone(p.x, p.z)), free = (p) => lands.path(p.x, p.z) > 3 && lands.stream(p.x, p.z) > 4.2, odd = (p) => valueNoise(p.x * 7.1 + 3, p.z * 7.1), plain = (p) => { const q = Z(p); return 1 - Math.max(q.pine, q.cherry, q.maple, q.wind * 0.97); };
  const oak = scatter(1180, { mask: (p) => free(p) && (forest(p) || odd(p) < 0.12) && odd(p) < plain(p) });
  const blossom = scatter(430, { mask: (p) => free(p) && (Z(p).cherry > 0.35 ? odd(p) < Z(p).cherry * 0.8 : forest(p) && plain(p) > 0.6 && fbm(p.x * 0.04 + 7, p.z * 0.04) > 0.62) });
  blossomSpots = blossom.filter((p) => Z(p).cherry > 0.4);
  const pine = scatter(1050, { min: 0.2, mask: (p) => free(p) && (Z(p).pine > 0.3 ? odd(p) < Z(p).pine : (p.h > 6 || (forest(p) && odd(p) < 0.12)) && plain(p) > 0.6) });
  const maple = scatter(560, { mask: (p) => free(p) && Z(p).maple > 0.3 && odd(p) < Z(p).maple * 0.9 });
  const aspect = (tex) => tex.image.width / tex.image.height;
  const trees = [
    [treeTex('#6cae6a', '#8fcb7e', '#c6e9a0', '#9a7457', 3), oak.filter((_, i) => i % 5 < 3), [6, 9]],
    [treeTex('#86b368', '#aed07c', '#e2eda4', '#9a7457', 8), oak.filter((_, i) => i % 5 >= 3), [5.5, 8]],
    [treeTex('#e59dba', '#f7c0d3', '#fff0f4', '#9b7262', 14), blossom, [6, 8.5]],
    [pineMap = pineTex(), pine, (p) => (Z(p).pine > 0.4 ? [8.5, 12.5] : [6.5, 10])],
    [treeTex('#c9614c', '#e58663', '#f8c088', '#8f6a55', 23), maple.filter((_, i) => i % 5 < 3), [6, 8.8]],
    [treeTex('#d79a45', '#efc163', '#fdeaa4', '#94705a', 31), maple.filter((_, i) => i % 5 >= 3), [5.6, 8.2]],
  ];
  trees.forEach(([, spots], i) => { for (const p of spots) if (!razed(p.x, p.z, true)) mapDots.push({ x: p.x, z: p.z, c: ['#8cc07c', '#a9c97c', '#f4b3c8', '#5f9f82', '#e08a68', '#eec46c'][i] }); });
  for (const [kind, [tex, spots, scale]] of trees.entries()) {
    instanced(tex, spots, { scale, sway: 0.6, fade: 1, snowy: kind === 3 ? 1.24 : 1.04 });
    for (const p of spots) { if (p.cleared) continue; if (p.razed) { treeList.push({ id: treeList.length, kind, x: p.x, z: p.z, h: p.h, s: 0.0001, aspect: p.aspect, mesh: p.mesh, index: p.index, r: 0, gone: true }); continue; } /* 번호는 그대로 두어 벤 나무 기록이 밀리지 않게 */ const ob = addObstacle(p.x, p.z, 0.45 * p.s * aspect(tex) * 0.18 + 0.2), q = { x: p.x, z: p.z, h: p.h, r: p.s * aspect(tex) * 0.46 }; shade.push(q); ob.tree = { id: treeList.length, kind, x: p.x, z: p.z, h: p.h, s: p.s, aspect: p.aspect, mesh: p.mesh, index: p.index, r: ob.r, ob, shade: q }; treeList.push(ob.tree); }
  }
  rocks = scatter(240, { min: -0.2, mask: (p) => lands.path(p.x, p.z) > 2.8 && lands.stream(p.x, p.z) > 3.6 });
  instanced(rockTex(), rocks, { scale: [1.2, 3], sway: 0 });
  for (const p of rocks) { if (p.cleared || p.razed) continue; p.ob = addObstacle(p.x, p.z, p.s * 0.5); p.ob.stand = true; p.ob.top = p.h + p.s * 0.72; shade.push(p.shade = { x: p.x, z: p.z, h: p.h, r: p.s * 0.75 }); }
  instanced(grassTex(), scatter(19000, { avoidHome: 5 }), { scale: [0.45, 0.95], snowy: 1.34, maxDist: 105 });
  instanced(grassTex('#93c46c', '#dcea9c', 9), scatter(9000, { avoidHome: 5 }), { scale: [0.4, 0.8], snowy: 1.34, maxDist: 105 });
  instanced(daisyTex('#ffffff', '#ffd978'), scatter(5200, { avoidHome: 4, mask: (p) => valueNoise(p.x * 0.06 + 9, p.z * 0.06) > 0.45 }), { scale: [0.32, 0.5], maxDist: 90 });
  instanced(daisyTex('#ffd9e4', '#fff2b8'), scatter(3000, { avoidHome: 4, mask: (p) => valueNoise(p.x * 0.05 + 77, p.z * 0.05) > 0.55 }), { scale: [0.3, 0.46], maxDist: 90 });
}

// 주울 수 있는 것
const ITEMS = {
  flowerRed:    { name: '붉은 들꽃',     icon: '🌹', tex: () => flowerTex('#ff9aa2'),                  count: 320, mask: meadow, scale: [0.8, 1.1] },
  flowerBlue:   { name: '푸른 들꽃',     icon: '🔹', tex: () => flowerTex('#93bdf7'),                  count: 320, mask: meadow, scale: [0.8, 1.1] },
  flowerYellow: { name: '노란 들꽃',     icon: '🌼', tex: () => flowerTex('#ffe08a', '#f7b267'),        count: 320, mask: meadow, scale: [0.8, 1.1] },
  flowerPurple: { name: '보랏빛 들꽃',   icon: '🪻', tex: () => flowerTex('#c3a6f5'),                  count: 260, mask: meadow, scale: [0.8, 1.1] },
  mushroom:     { name: '빨간모자 버섯', icon: '🍄', tex: mushroomTex,                                 count: 260, mask: forest, scale: [0.7, 1.0] },
  berry:        { name: '숲 열매',       icon: '🍓', tex: berryTex,                                    count: 240, mask: forest, scale: [1.1, 1.6] },
  crystal:      { name: '별빛 수정',     icon: '💎', tex: crystalTex,                                  count: 70,  mask: (p) => p.h > 3, scale: [1.0, 1.6], glow: 0.85, sway: 0, min: 2 },
};
// 가방·도감에 들어가는 모든 것: 땅에서 줍는 것 + 물고기
const GOODS = { ...ITEMS, ...VOLC_ITEMS, ...SNOW_ITEMS, ...RARES, ...MATS, ...MADE, ...BLOOMS, ...SEEDS, ...FISH, water: { name: '물', icon: '🪣' } };
const BOOK = Object.keys(GOODS).filter((k) => !SEEDS[k] && k !== 'water' && !GOODS[k].xmas); // 도감에 오르는 것(씨앗과 물은 빼고)
const pickups = []; // { type, mesh, index, x, z, y, s, takenAt }
for (const [type, def] of Object.entries(ITEMS)) {
  const spots = scatter(def.count, { mask: def.mask, min: def.min ?? -0.2, avoidHome: 6 });
  const tex = def.tex();
  instanced(tex, spots, { scale: def.scale, sway: def.sway ?? 1, glow: def.glow ?? 0, snowy: 0.3 });
  spots.forEach((p) => p.cleared || pickups.push({ type, mesh: p.mesh, index: p.index, x: p.x, z: p.z, y: p.h, s: p.s, aspect: p.aspect, takenAt: 0 }));
}
function setPickupVisible(p, visible) {
  if (!p.mesh) return; // 멀리 있는 섬의 것: 가까이 가면 그때 그린다
  dummy.position.set(p.x, p.y - 0.05, p.z);
  const s = visible ? p.s : 0.0001;
  dummy.scale.set(s * p.aspect, s, s);
  dummy.updateMatrix();
  p.mesh.setMatrixAt(p.index, dummy.matrix);
  p.mesh.instanceMatrix.needsUpdate = true;
}

// ───────── 바닥 그늘 ─────────
const shadeTex = makeTexture(64, 64, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
const shadeMat = new THREE.MeshBasicMaterial({ map: shadeTex, color: 0x2f4a48, transparent: true, opacity: 0.30, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const UP = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3();
/** 모두의 트리 자리: 잎이 닿는 나무와 바위를 이번 철 동안 치워 둔다. 저장하지 않으므로 철이 지나면 그대로 있다 */
function clearSpot(x, z, r) { for (const q of [...treeList, ...rocks]) { if (q.gone || !q.ob || Math.hypot(q.x - x, q.z - z) > r + q.s * q.aspect * 0.5) continue; q.gone = true; dropObstacle(q.ob); dummy.position.set(q.x, q.h, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.0001); dummy.updateMatrix(); for (const [m, i] of [[q.mesh, q.index], [q.shade.mesh, q.shade.i]]) if (m) { m.setMatrixAt(i, dummy.matrix); m.instanceMatrix.needsUpdate = true; } } }
function layFlat(x, z, r, h = terrainHeight(x, z)) {
  if (h > terrainHeight(x, z) + 0.1) nrm.set(0, 1, 0); // 데크 위
  else nrm.set(terrainHeight(x - 1, z) - terrainHeight(x + 1, z), 2, terrainHeight(x, z - 1) - terrainHeight(x, z + 1)).normalize();
  dummy.position.set(x, h + 0.06, z); dummy.quaternion.setFromUnitVectors(UP, nrm); dummy.scale.set(r, 1, r); dummy.updateMatrix(); dummy.quaternion.identity();
}
{
  const groups = new Map();
  for (const q of shade) { const k = `${Math.floor(q.x / CHUNK)},${Math.floor(q.z / CHUNK)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
  for (const [k, list] of groups) {
    const m = new THREE.InstancedMesh(flat, shadeMat, list.length);
    list.forEach((q, i) => { layFlat(q.x, q.z, q.r, q.h); m.setMatrixAt(i, dummy.matrix); q.mesh = m; q.i = i; });
    m.computeBoundingSphere(); m.renderOrder = 1; scene.add(m);
    const [cx, cz] = k.split(',').map(Number);
    cullables.push({ obj: m, x: (cx + 0.5) * CHUNK, z: (cz + 0.5) * CHUNK, r: CHUNK * 0.72, maxDist: 150 });
  }
}
const playerShade = new THREE.InstancedMesh(flat, shadeMat, 1); playerShade.frustumCulled = false; playerShade.renderOrder = 1; scene.add(playerShade);

// ───────── 낚시터(물 위 나무 데크) ─────────
//  벚나무가 가장 모인 곳은 낚시터 자리와 지도 이름표가 함께 쓴다.
const bloomSpot = (() => { let best = blossomSpots[0], most = 0; for (const p of blossomSpots) { let n = 0; for (const q of blossomSpots) if (Math.hypot(p.x - q.x, p.z - q.z) < 28) n += 1; if (n > most) { most = n; best = p; } } return best; })();
const piers = findPiers({ targets: [[0, 0], [bloomSpot.x, bloomSpot.z], [50, -145], [130, 150]], heightAt: rawHeight, collide, waterY: WATER_Y, half: WORLD_HALF });
buildPiers(piers, scene);
let ice = null, rare = null;
const bareAt = (x, z) => { const h = Math.max(terrainHeight(x, z), sights ? sights.floor(x, z) : bridgeY(x, z), sights ? sights.ground(x, z) : -99, pierHeight(piers, x, z), tower ? tower.ground(x, z) : -99, manor ? manor.ground(x, z) : -99, maze ? maze.ground(x, z) : -99, tramp ? tramp.ground(x, z) : -99, pads ? pads.ground(x, z) : -99, ship ? ship.ground(x, z) : -99, lift ? lift.ground(x, z) : -99); return h < WATER_Y + 0.06 && ice?.icy(x, z) ? ice.Y : h; }; // 떠 있는 것과 내 자리를 뺀 바닥
const groundAt = (x, z) => { if (sea?.on && x === player.x && z === player.z) return sea.deck; if (glide?.on && x === player.x && z === player.z) return glide.deck; if (lift?.on && x === player.x && z === player.z) return lift.deck; if (air?.on && x === player.x && z === player.z) return air.deck; if (ship?.on && x === player.x && z === player.z) return ship.deck; if (boat?.aboard && x === player.x && z === player.z) return boat.deck; if (tower && x === player.x && z === player.z && tower.near()) return Math.max(terrainHeight(x, z), tower.floor(x, z, player.y)); return bareAt(x, z); };

// ───────── 쉼터(천막·모닥불·통나무·등불) ─────────
const FIRE = { x: 2.6, z: 0.4 };
FIRE.y = terrainHeight(FIRE.x, FIRE.z);
const put = (tex, x, z, size, opt = {}) => { const m = new THREE.InstancedMesh(quad, billboardMaterial(tex, { sway: 0, ...opt }), 1); dummy.position.set(x, terrainHeight(x, z) - 0.04, z); dummy.scale.set(size * tex.image.width / tex.image.height, size, size); dummy.updateMatrix(); m.setMatrixAt(0, dummy.matrix); m.frustumCulled = false; scene.add(m); return m; };
const logTex = makeTexture(256, 80, (ctx, w, h) => {
  ctx.fillStyle = '#b28664'; ctx.beginPath(); ctx.roundRect(10, 20, w - 20, h - 22, 26); ctx.fill(); ctx.strokeStyle = 'rgba(100,66,48,.5)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(100,66,48,.28)'; for (const y of [38, 50, 62]) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(w - 70, y + 2); ctx.stroke(); }
  ctx.fillStyle = '#ecd0a4'; ctx.beginPath(); ctx.ellipse(w - 32, h * .62, 19, 26, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(150,100,70,.5)'; ctx.stroke(); ctx.beginPath(); ctx.ellipse(w - 32, h * .62, 9, 13, 0, 0, 7); ctx.stroke();
});
const lanternTex = makeTexture(96, 256, (ctx, w, h) => {
  ctx.strokeStyle = '#9a7457'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w * .3, h); ctx.lineTo(w * .3, 26); ctx.quadraticCurveTo(w * .34, 12, w * .66, 18); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * .66, 18); ctx.lineTo(w * .66, 40); ctx.stroke();
  ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.roundRect(w * .46, 42, w * .4, 48, 16); ctx.fill(); ctx.strokeStyle = '#c98f63'; ctx.lineWidth = 4; ctx.stroke();
});
const fireTex = makeTexture(128, 128, (ctx, w, h) => {
  ctx.strokeStyle = '#8f6549'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, h - 10); ctx.lineTo(w - 26, h - 27); ctx.moveTo(w - 22, h - 10); ctx.lineTo(26, h - 27); ctx.stroke();
});
const flameTex = makeTexture(96, 128, (ctx, w, h) => {
  for (const [col, k] of [['#f79a5b', 1], ['#ffc46b', .72], ['#fff3b5', .42]]) { ctx.fillStyle = col; ctx.beginPath(); const b = h - 4, half = w * .42 * k, top = b - h * .92 * k; ctx.moveTo(w / 2, top); ctx.bezierCurveTo(w / 2 + half * .4, top + h * .3 * k, w / 2 + half * 1.2, b - h * .3 * k, w / 2 + half * .5, b); ctx.lineTo(w / 2 - half * .5, b); ctx.bezierCurveTo(w / 2 - half * 1.3, b - h * .26 * k, w / 2 - half * .2, top + h * .4 * k, w / 2, top); ctx.fill(); }
});
const garden = createGarden({
  scene, player: { get x() { return player.x; }, get z() { return player.z; }, get yaw() { return player.yaw; } }, quad, put, addObstacle, makeTexture, billboardMaterial, sound, calm: CALM, goods: GOODS, heightAt: terrainHeight, toast: (...a) => toast(...a),
  count: (type) => countOf(type), take: (type) => takeOne(type), openPicker: (p) => openPicker(p),
  canHold: (type) => canHold(type), give(type, log = true) { if (!addToBag(type)) return false; lastBusy = clock.elapsedTime; if (log) { sound.chime(!journal[type]); journal[type] = (journal[type] || 0) + 1; saveJournal(); } return true; },
});
const TENT_HOME = { x: -4.6, z: -3.6, dir: 0.62 }, tents = createTentSkins({ scene, heightAt: terrainHeight }), tentMesh = tents.make(); tentMesh.visible = true;
put(logTex, FIRE.x + 2.3, FIRE.z - 1.2, 0.72); put(logTex, FIRE.x - 2.2, FIRE.z - 1.5, 0.68);
put(fireTex, FIRE.x, FIRE.z, 0.85); addObstacle(FIRE.x, FIRE.z, 0.35);
const flame = put(flameTex, FIRE.x, FIRE.z, 1.0, { glow: 1, sway: CALM ? 0.3 : 1.6 });
const beside = (p, u, side) => [p.x + p.dx * u - p.dz * side, p.z + p.dz * u + p.dx * side];
const LANTERNS = [[-1.2, -4.6], [-8, -1.4], [6.4, -2.6], [5.6, 6.2], [-5.2, 6.4], ...piers.map((p) => beside(p, -1.6, 2))];
const signTex = makeTexture(192, 192, (ctx, w, h) => {
  ctx.fillStyle = '#9a7457'; ctx.fillRect(w * .46, h * .3, w * .08, h * .7);
  ctx.fillStyle = '#ecd0a4'; ctx.strokeStyle = 'rgba(110,72,52,.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(12, 22, w - 24, 78, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6b4a3a'; ctx.font = '38px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('낚시터', w / 2, 63);
});
for (const p of piers) put(signTex, ...beside(p, -1.8, -2), 1.55);
for (const [x, z] of LANTERNS) put(lanternTex, x, z, 2.3);
const lampMat = [];
const lampTex = makeTexture(96, 256, (ctx, w) => { ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.roundRect(w * .49, 45, w * .34, 42, 13); ctx.fill(); });
for (const [x, z] of LANTERNS) lampMat.push(put(lampTex, x, z, 2.3, { glow: 1 }));
for (const m of lampMat) m.material.polygonOffset = true, m.material.polygonOffsetFactor = -1, m.material.polygonOffsetUnits = -4;
const fireLight = new THREE.PointLight(0xff9a5c, 0, 20, 1.1); fireLight.position.set(FIRE.x, FIRE.y + 2.4, FIRE.z); scene.add(fireLight);

// ───────── 플레이어 ─────────
const player = { x: 0, z: 8, y: 0, vy: 0, onGround: true, yaw: 0, pitch: -0.15, bob: 0, moving: false };
bus.ears = player; bus.sound = sound; // 혼자 할 때도 떨어진 곳의 소리(여는 다리 종, 풍차, 지나가는 케이블카)를 거리에 맞게 듣는다
player.y = terrainHeight(player.x, player.z);
const BODY = ['front', 'back', 'sit', 'nap'], playerLook = { body: startLook() }; for (const k of BODY) playerLook[k] = playerTex(k, undefined, -1, playerLook.body);
const playerMat = bodyMaterial(playerLook.back);
//  파쿠르 때만 쓰는 모습은 처음 필요할 때 그린다
const moveTex = {}, moveLook = (k) => (k === 'sit' ? playerLook.sit : net?.mine(k) || (moveTex[k] ||= playerTex(k, undefined, stamps?.worn ?? -1, playerLook.body)));
//  차림이나 배낭 인형이 바뀌면 내 그림을 모두 다시 그린다. 함께하기에서는 net이 자리 색으로 그려 준다
function redress() { for (const k in moveTex) { moveTex[k].dispose(); delete moveTex[k]; } if (net?.dressMe()) return; for (const k of BODY) { const old = playerLook[k]; playerLook[k] = playerTex(k, undefined, stamps?.worn ?? -1, playerLook.body); old.dispose(); } }
const playerMesh = new THREE.InstancedMesh(quad, playerMat, 1);
playerMesh.frustumCulled = false;
scene.add(playerMesh);

// ───────── 반딧불 ─────────
//  반딧불은 세계에 고유 좌표를 가진다: 무리(군집) 120곳, 무리마다 약 20마리. 플레이어를 따라오지 않고 제자리 근처를 맴돈다.
const flySeed = []; // { x, z, ground, radius, phase, speed, lift }
const flyClusters = []; // { x, z, start, count }
for (const c of scatter(120, { min: -0.8, avoidHome: 0 })) {
  const n = 14 + Math.floor(rand() * 14);
  flyClusters.push({ x: c.x, z: c.z, start: flySeed.length, count: n });
  for (let i = 0; i < n; i += 1) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 9;
    const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    flySeed.push({ x, z, ground: Math.max(terrainHeight(x, z), WATER_Y), radius: 0.6 + rand() * 1.8, phase: rand() * 6.28, speed: 0.25 + rand() * 0.5, lift: 0.8 + rand() * 1.6 });
  }
}
const FIREFLIES = flySeed.length;
const FLY_RANGE = 95; // 이 거리 안의 무리만 계산·그림
const flyGeo = new THREE.BufferGeometry();
const flyPos = new Float32Array(FIREFLIES * 3);
flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
const flyTex = makeTexture(32, 32, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,248,190,1)'); g.addColorStop(0.35, 'rgba(255,240,150,.55)'); g.addColorStop(1, 'rgba(255,240,150,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
const flyMat = new THREE.PointsMaterial({ map: flyTex, color: 0xffffff, size: 0.36, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const flies = new THREE.Points(flyGeo, flyMat);
flies.frustumCulled = false;
scene.add(flies);
// 불빛 번짐(등불·모닥불·천막)
const glowBase = [...LANTERNS.map(([x, z]) => [x, terrainHeight(x, z) + 1.68, z, 0.14]), [FIRE.x, FIRE.y + 0.6, FIRE.z, 0], [-4.6, terrainHeight(-4.6, -3.6) + 0.8, -3.6, 0]];
const glowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(glowBase.flatMap(([x, y, z]) => [x, y, z]), 3));
const glowMat = new THREE.PointsMaterial({ map: flyTex, color: 0xffc27a, size: 3.4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const glows = new THREE.Points(glowGeo, glowMat); glows.frustumCulled = false; scene.add(glows);

// ───────── 흩날리는 꽃잎·햇살 먼지 ─────────
//  플레이어 둘레 상자 안에서 돌고 돈다. 꽃잎은 벚나무 가까이에서만 보인다.
function drift(n, box, tex, size, fall) {
  const base = new Float32Array(n * 4), geo = new THREE.BufferGeometry(), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { base[i * 4] = Math.random() * box; base[i * 4 + 1] = Math.random() * 9; base[i * 4 + 2] = Math.random() * box; base[i * 4 + 3] = Math.random() * 6.28; }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({ map: tex, size, transparent: true, opacity: 0, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const wrap = (v, c) => c + ((((v - c) % box) + box * 1.5) % box) - box / 2;
  return { mat, arr, update(t, want, dt) {
    mat.opacity += (want - mat.opacity) * Math.min(1, dt * (want < mat.opacity ? 2.6 : 1.2)); pts.visible = mat.opacity > 0.01; if (!pts.visible) return;
    const floor = groundAt(player.x, player.z) - 0.3;
    for (let i = 0; i < n; i += 1) {
      const ph = base[i * 4 + 3];
      arr[i * 3] = wrap(base[i * 4] + t * 0.55 + Math.sin(t * 0.7 + ph) * 0.8, player.x); arr[i * 3 + 2] = wrap(base[i * 4 + 2] + t * 0.2 + Math.cos(t * 0.5 + ph) * 0.8, player.z);
      // 높이는 세계에 고정하고 땅 높이만 기준으로 돌린다: 점프해도 따라 튀지 않고 제 속도로 떨어진다
      arr[i * 3 + 1] = floor + ((((base[i * 4 + 1] - t * fall * (0.7 + ph * 0.1) - floor) % 9) + 9) % 9);
    }
    geo.attributes.position.needsUpdate = true;
  } };
}
const petalTex = makeTexture(32, 32, (ctx) => { ctx.translate(16, 16); ctx.rotate(0.7); ctx.fillStyle = '#ffd3e0'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-3, -2, 5, 3, 0, 0, 7); ctx.fill(); });
const petals = drift(CALM ? 60 : 620, 30, petalTex, 0.2, 0.5);
const motes = drift(CALM ? 20 : 90, 26, flyTex, 0.10, -0.06);

// ───────── 나비 ─────────
const butterflies = [];
const BF = CALM ? 8 : 22;
const bfMeshes = ['#fff2b0', '#cfe2ff', '#ffd0dc'].map((col) => {
  const tex = makeTexture(64, 48, (ctx, w, h) => { ctx.fillStyle = col; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(w / 2 + k * 14, h * .36, 14, 13, k * -.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(w / 2 + k * 10, h * .70, 9, 10, k * .4, 0, 7); ctx.fill(); } ctx.fillStyle = '#8a6a58'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 2.6, 13, 0, 0, 7); ctx.fill(); });
  const m = new THREE.InstancedMesh(quad, billboardMaterial(tex, { sway: 0 }), BF); m.frustumCulled = false; m.count = 0; scene.add(m); return m;
});
const flowers = pickups.filter((q) => q.type.startsWith('flower'));
for (let i = 0; i < BF; i += 1) butterflies.push({ kind: i % 3, x: 0, y: -99, z: 0, to: null, wait: 0, ph: Math.random() * 6 });
function nearFlower(r) { if (garden.blooms.length && Math.random() < 0.55 && Math.hypot(GARDEN.x - player.x, GARDEN.z - player.z) < r) return garden.blooms[Math.floor(Math.random() * garden.blooms.length)]; for (let i = 0; i < 60; i += 1) { const f = flowers[Math.floor(Math.random() * flowers.length)]; if (Math.hypot(f.x - player.x, f.z - player.z) < r) return f; } return null; }
/** 하늘 높이 오르면 꽃잎·비·눈이 옅어지다 사라진다: 땅 가까이 1 → HIGH[1]m 위 0 */
const HIGH = [26, 40], lowK = () => { if (!air?.on) return 1; const k = Math.min(1, Math.max(0, (player.y - HIGH[0]) / (HIGH[1] - HIGH[0]))); return 1 - k * k * (3 - 2 * k); };
//  비나 눈이 오기 시작하면 꽃잎·반딧불·나비·햇살 먼지는 곧바로 사라진다
let dryK = 1; const dryAir = () => dryK, dryStep = (dt) => { const wet = wx && (['rain', 'snow'].includes(wx.S.phase) || wx.gloom > 0.12); dryK = Math.max(0, Math.min(1, dryK + (wet ? -dt / 1.4 : dt / 6))); };
function updateButterflies(t, dt, day) {
  const n = [0, 0, 0];
  for (const b of butterflies) {
    if (day < 0.45) { b.to = null; b.y = -99; continue; }
    if (!b.to || Math.hypot(b.x - player.x, b.z - player.z) > 60) { const f = nearFlower(45); if (!f) continue; b.x = f.x; b.z = f.z; b.y = f.y + 1; b.to = f; b.wait = Math.random() * 5; }
    if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { let best = b.to, bd = 1e9; const G = garden.blooms; if (G.length && Math.hypot(GARDEN.x - b.x, GARDEN.z - b.z) < 28 && Math.random() < 0.7) best = G[Math.floor(Math.random() * G.length)]; else for (let i = 0; i < 40; i += 1) { const f = flowers[Math.floor(Math.random() * flowers.length)], d = Math.hypot(f.x - b.x, f.z - b.z); if (d > 1 && d < bd) { bd = d; best = f; } } b.to = best; } }
    const tx = b.to.x, ty = b.to.y + b.to.s * 0.8, tz = b.to.z, dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    if (d > 0.15) { const v = Math.min(1.5, d * 1.2) * dt; b.x += dx / d * v + Math.sin(t * 2.1 + b.ph) * 0.4 * dt; b.z += dz / d * v + Math.cos(t * 1.7 + b.ph) * 0.4 * dt; b.y += (Math.max(ty, terrainHeight(b.x, b.z) + 0.5) + Math.min(1.1, d * 0.3) + Math.sin(t * 3 + b.ph) * 0.25 - b.y) * Math.min(1, dt * 2); }
    else if (b.wait <= 0) b.wait = 2 + Math.random() * 6;
    const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * (b.wait > 0 ? 1.6 : 8) + b.ph));
    dummy.position.set(b.x, b.y, b.z); dummy.scale.set(0.42 * flap, 0.32, 1); dummy.updateMatrix(); bfMeshes[b.kind].setMatrixAt(n[b.kind]++, dummy.matrix);
  }
  bfMeshes.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
}

// ───────── 입력 ─────────
const keys = new Set();
const swam = [false, false]; let wet = null, dip = null, bike = null, sled = null, glide = null, snowplay = null; const rider = () => (bike?.on ? bike : sled?.on ? sled : null); let sitting = false, lastLook = 0, lastBusy = 0, vx = 0, vz = 0, look = 'back', camYaw = 0, camPitch = -0.15, camY = null;
let locked = false;
let view = 'third';
let camDist = 5.5, camDistTarget = 5.5, camDistWanted = 5.5;
let journalOpen = false;
let bagOpen = false, shelfOpen = false, plotFor = null; // plotFor: 심을 것을 고르는 자리
let mapOpen = false, cook = null, wood = null, craft = null, wx = null, diary = null, toys = null, seek = null, song = null, house = null, road = null, seatUp = 0, quake = 0; // seatUp: 벤치에 앉은 높이
const onStage = () => !!(cook?.active || craft?.active), choosing = () => !!(cook?.picking || craft?.picking || diary?.open || house?.picking || dress?.open); // 화면을 덮는 장면, 재료 고르기

//  켤 때는 로딩 화면(#loading), 메뉴는 Esc로 멈췄을 때만. 그 외에는 짧은 안내만 보인다.
let dress = null, deskOpen = false, net = null, stamps = null, race = null, sea = null; // net: 함께하기일 때만
let pausedByEsc = false, pause = null;
let comeBack = false, comeLate = false, comeAt = 0; // Esc로 창만 닫고 걷기로 돌아가는 중. 이때는 '화면을 누르면' 안내를 띄우지 않는다
//  창이 열리고 닫힐 때의 소리. 일기장은 제 소리가 따로 있다
let paneWas = '';
function paneSound() { const now = bagOpen ? 'bag' : journalOpen ? 'paper' : mapOpen ? 'paper ' : shelfOpen || plotFor || cook?.picking || craft?.picking || house?.picking ? 'menu' : dress?.open ? ' ' : ''; if (now === ' ' || paneWas === ' ') { paneWas = now; return; } /* 꾸미기 창은 제 소리가 있다 */ if (now !== paneWas && !onStage()) sound.ui(now.trim() || 'close'); paneWas = now; }
function setOverlay() {
  paneSound();
  const idle = !locked && !nameFor && !bot.on && !journalOpen && !bagOpen && !mapOpen && !shelfOpen && !plotFor && !deskOpen && !choosing() && !onStage();
  const paused = pausedByEsc && !locked && !nameFor;
  $('clickHint').style.display = idle && !pausedByEsc && (!comeBack || comeLate) ? 'block' : 'none';
  pause?.show(paused); document.body.classList.toggle('paused', paused);
  $('journal').classList.toggle('on', journalOpen);
  $('bag').classList.toggle('on', bagOpen);
  $('map').classList.toggle('on', mapOpen);
  $('shelf').classList.toggle('on', shelfOpen);
  $('picker').classList.toggle('on', !!plotFor);
  $('naming').classList.toggle('on', !!nameFor); $('pot').classList.toggle('on', !!cook?.picking); $('craft').classList.toggle('on', !!craft?.picking); $('diary').classList.toggle('on', !!diary?.open); $('homes').classList.toggle('on', house?.picking === 'plan'); $('furni').classList.toggle('on', house?.picking === 'furni'); $('dress').classList.toggle('on', !!dress?.open);
}
canvas.addEventListener('click', () => { sound.start(); if (locked && diary?.shooting) { diary.snap(); return; } if (locked && menu) { chooseMenu(); return; } if (locked) { tap(); return; } canvas.requestPointerLock?.()?.catch?.(() => {}); });
//  클릭 = E, 오른쪽 클릭 = 그만두기(X). E 안내가 떠 있거나 무언가 하는 중일 때만. 빈 땅을 눌러도 아무 창이 뜨지 않고, 흙길 내기는 실수로 끝나지 않게 E로만 마친다
const press = (code) => { for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })); };
function tap() { if (sea?.on) return; if (bot.on || mapOpen || road.busy) return; if (onStage() || song.on || wx.snow.busy || toys.aiming || wood.busy || house.busy || fishing.active || gaze.active || sitting || focus || (tent.inside && $('prompt').style.display === 'block')) press('KeyE'); }
canvas.addEventListener('mousedown', (e) => { if (e.button === 0 && locked && sea?.on && !menu && !mapOpen) sea.press(true); }); for (const k of ['mouseup', 'blur']) window.addEventListener(k, () => sea?.press(false)); // 해상전투: 누르고 있으면 이어서 쏘고 퍼낸다
canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!locked || bot.on) return; if (sea?.on && !menu) { sea.key('KeyX'); return; } if (menu) { closeMenu(); sound.ui('close'); } else if (diary.shooting || song.on || toys.aiming || house.placing || wood.busy || wx.snow.busy || rider()) press('KeyX'); });
//  창을 닫고 게임으로 돌아간다. 클로드·자동 산책 중에는 마우스를 잡지 않는다.
const joining = () => !$('joinForm').hidden; // 이름 창이 떠 있는 동안에는 마우스를 잡지 않는다(이름이 거절됐을 때 갇히지 않게)
function relock() { if (joining()) return; if (escHeld) { escBack = true; return; } if (!locked && !bot.on) canvas.requestPointerLock?.()?.catch?.(() => {}); }
//  게임이 스스로 마우스를 놓을 때는 여기로. Esc로 풀린 것과 구별해, 단축키를 눌렀는데 메뉴가 열리는 일을 막는다.
//  어느 창에서든 단추를 누르면 작은 소리가 난다. 그 단추가 제 소리를 내면 겹치지 않는다. 방향키로 고를 때도
document.addEventListener('click', (e) => { if (e.isTrusted && e.target.closest?.('button:not(:disabled)')) setTimeout(() => sound.soft('pick')); }, true);
let arrowAt = -1e9; window.addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASDQR]$)/.test(e.code)) arrowAt = performance.now(); }, true);
document.addEventListener('focusin', (e) => { if (performance.now() - arrowAt < 60 && e.target.matches?.('.homeItem, .craftItem, .slot')) sound.soft('move'); });
let letGo = false, fsAt = -1e9; // fsAt: F로 전체화면을 바꾼 때. 이때도 브라우저가 마우스를 놓는다
function unlock() { if (document.pointerLockElement) { letGo = true; document.exitPointerLock?.(); } }
//  Esc로 창을 닫을 때: 누르고 있는 동안 마우스를 다시 잡으면 브라우저가 그 Esc로 또 풀어 메뉴가 열린다. 그래서 손을 뗀 뒤에 잡는다.
let escHeld = false, escBack = false, shutAt = -1e9, ateAt = -1e9; // shutAt: Esc로 창을 닫은 때, ateAt: 풀린 마우스가 이미 창을 닫은 때
const smallOpen = () => !!menu || !$('letter').hidden; // 걷는 채로 떠 있는 것: 선택지·편지
function comeHome() { comeBack = true; comeLate = false; comeAt = performance.now(); for (const ms of [150, 700, 1100, 1300, 1500, 1900, 2600]) setTimeout(() => { if (comeBack) backToWalk(); }, ms); }
function escUp() { if (!escHeld) return; escHeld = false; if (escBack) { escBack = false; setTimeout(backToWalk, 60); } }
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { if (e.repeat) return; escHeld = true; setTimeout(escUp, 900); if (!pausedByEsc && (windowOpen() || smallOpen())) { shutAt = performance.now(); if (!bot.on && !joining()) comeHome(); } return; }
  if (comeBack && !locked && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) backToWalk(); // 브라우저가 바로 잡아 주지 않았으면 다음 키에서
}, true);
window.addEventListener('keyup', (e) => { if (e.code === 'Escape') escUp(); }, true);
const windowOpen = () => joining() || journalOpen || mapOpen || bagOpen || shelfOpen || !!plotFor || !!nameFor || deskOpen || choosing() || onStage();
const backToWalk = () => { if (!pausedByEsc && !windowOpen()) relock(); };
for (const id of ['journal', 'journalClose']) $(id).addEventListener('click', (e) => { if (e.target !== e.currentTarget) return; journalOpen = false; setOverlay(); relock(); });
document.addEventListener('pointerlockchange', () => {
  const wasLocked = locked;
  locked = document.pointerLockElement === canvas;
  if (locked && joining()) { unlock(); return; } // 잡아 달라고 한 뒤에 이름 창이 열린 때
  if (locked) {
    pausedByEsc = comeBack = comeLate = false;
    bot.release('사람이 화면을 클릭함');
  } else {
    const mine = letGo, full = performance.now() - fsAt < 1500; letGo = false; const small = smallOpen(), now = performance.now(); if (!(mine && mapOpen)) keys.clear();
    if (!full && !mine) mapOpen = false;
    if (mine || full) setTimeout(backToWalk, 60); // 창을 빠르게 열었다 닫았으면 다시 걷기로
    else if (wasLocked && (small || now - shutAt < 900)) { // Esc로 창만 닫는다
      if (menu) { closeMenu(); sound.ui('close'); } if (!$('letter').hidden) closeLetter(); if (small) ateAt = now; comeHome();
    } else if (wasLocked && !windowOpen()) pausedByEsc = true;
  }
  setOverlay();
});
document.addEventListener('mousemove', (e) => {
  if (comeBack && !comeLate && !locked && performance.now() - comeAt > 3500) { comeLate = true; setOverlay(); } // 끝내 못 잡았는데 둘러보려 하면 그때 알려 준다
  if (!locked || onStage()) return;
  lastLook = clock.elapsedTime;
  const mx = e.movementX * settings.sens / 100, my = e.movementY * settings.sens / 100 * (settings.invert ? -1 : 1);
  if (tent.inside) { tent.look(mx, my); return; }
  player.yaw -= mx * 0.0019;
  player.pitch -= my * 0.0019;
  player.pitch = gaze.active ? Math.max(0.22, Math.min(1.5, player.pitch)) : Math.max(-1.25, Math.min(1.25, player.pitch));
});
document.addEventListener('wheel', (e) => {
  if (locked && diary?.shooting) { diary.wheel(Math.sign(e.deltaY)); return; }
  if (locked && menu) { moveMenu(Math.sign(e.deltaY)); return; }
  if (!locked || view !== 'third' || gaze.active || onStage()) return;
  camDistWanted = Math.max(2.5, Math.min(10, camDistWanted + Math.sign(e.deltaY) * 0.6));
  camDistTarget = camDistWanted;
}, { passive: true });
window.addEventListener('keydown', (e) => {
  if (joining()) return;
  if (!e.repeat && locked && !menu && !song?.on && boat?.crew.asked && /^Digit[12]$/.test(e.code)) { boat.crew.answer(e.code === 'Digit1'); return; }
  if (deskOpen) { if (!e.repeat && (e.code === 'Escape' || (e.code === 'KeyY' && e.target.tagName !== 'INPUT'))) { e.preventDefault(); showDesk(false); } return; }
  if (nameFor) { if (e.code === 'Escape') doneName(false); return; }
  if (pausedByEsc && !locked) { pause.key(e); return; }
  if (cook.picking) { if (cook.pickKey(e)) e.preventDefault(); return; }
  if (craft.picking) { if (craft.pickKey(e)) e.preventDefault(); return; }
  if (house.picking) { if (house.pickKey(e)) e.preventDefault(); return; }
  if (dress.open) { if (dress.key(e)) e.preventDefault(); return; }
  if (diary.open) { if (diary.key(e)) e.preventDefault(); return; }
  if (craft.active && !bot.on) { if (craft.key(e)) { e.preventDefault(); return; } }
  if (cook.active && !bot.on) { if (cook.key(e)) { e.preventDefault(); return; } }
  if (bagOpen && e.code !== 'KeyB' && e.code !== 'KeyJ' && e.code !== 'KeyF' && e.code !== 'KeyM') { if (!e.repeat || e.code.startsWith('Arrow')) { if (bagKey(e)) e.preventDefault(); } return; }
  if (plotFor) { if (!e.repeat && ['KeyE', 'KeyX', 'Escape'].includes(e.code)) { e.preventDefault(); closePicker(); } return; }
  if (shelfOpen) { if (!e.repeat && (e.code === 'KeyE' || e.code === 'Escape')) toggleShelf(false); return; }
  if (e.code === 'Escape') { if (!e.repeat) escape(); return; }
  if (menu && menuKey(e)) { e.preventDefault(); return; }
  if (mapOpen && mapKey(e)) { e.preventDefault(); return; }
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (e.code === 'KeyU' && net && !onStage()) { haunt(); return; } if (spook?.on && !['KeyY', 'KeyM', 'KeyO', 'KeyF', 'KeyH'].includes(e.code)) { if (e.code === 'Space') e.preventDefault(); if (e.code === 'KeyE' && locked) toast('고스트모드에서는 둘러보기만 할 수 있어요 · U로 끝내기'); return; }
  if (bot.on && /^(Key[WASDEC]|Arrow|Space)/.test(e.code)) { bot.release('사람이 키를 누름'); relock(); return; }
  if (e.code === 'KeyP' && !dip?.on) { toggleAuto(); return; }
  if (locked && song.on && song.key(e.code, e.shiftKey)) return;
  if (locked && road.busy && ['KeyE', 'KeyR', 'KeyX', 'KeyC', 'KeyT', 'KeyK'].includes(e.code)) { if (e.code === 'KeyR') road.swap(); else if (e.code === 'KeyX') road.undo(); else road.finish(); if ('KeyE KeyR KeyX'.includes(e.code)) return; }
  if (locked && sea?.on && sea.key(e.code)) { e.preventDefault(); return; }
  if (locked && toys.aiming && e.code === 'KeyX') { toys.stop(); return; }
  if (locked && (air?.helm || ship?.helm) && !menu && !mapOpen && /^Digit[1-4]$/.test(e.code)) { if (!e.repeat) (air?.helm ? air : ship).setGear(+e.code.slice(5) - 1); return; }
  if (locked && house.placing && (e.code === 'KeyX' || e.code === 'KeyR')) { if (e.code === 'KeyX') house.stop(); else house.rotate(e.shiftKey ? -1 : 1); return; }
  if (locked && wood.busy && e.code === 'KeyX') { wood.stopChop(); if (wood.placing) wood.stopPlace(); return; }
  if (diary.shooting && locked && (e.code === 'KeyE' || e.code === 'KeyX')) { if (e.code === 'KeyE') diary.snap(); else diary.camera(false); return; }
  if (locked && wx.snow.busy && ['KeyX', 'KeyC', 'KeyT', 'KeyK'].includes(e.code)) { if (e.code === 'KeyX') { wx.snow.stop(); toast('눈덩이를 두고 일어났어요'); } else toast('눈을 굴리는 중이에요. 그만두려면 X'); return; }
  if (e.code === 'KeyK' && locked && !wood.busy && !house.busy && !fishing.active) { diary.camera(); return; }
  if (e.code === 'KeyL' && (locked || journalOpen || mapOpen)) { journalOpen = mapOpen = false; diary.camera(false); diary.show(); return; }
  if (e.code === 'KeyE' && locked) { if (wx.snow.busy) wx.snow.press(); else if (toys.aiming) toys.toss(); else if (wood.chopping) wood.hit(); else if (wood.play.ride) wood.play.pump(); else if (wood.placing) wood.confirm(); else if (house.placing) house.confirm(); else if (!house.building) interact(); return; }
  if (tent.inside && (locked || bot.on)) { if (tent.key(e.code)) return; }
  if (locked && glide?.on) { if (e.code === 'KeyX') { glide.fold(); return; } if (e.code === 'KeyT' || e.code === 'KeyC') { toast(glide.sos ? '구조대를 기다리는 중이에요' : '땅에 내린 뒤에 할 수 있어요'); return; } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !glide.falling) glide.bail(); return; } }
  if (locked && dip?.on && ['KeyT', 'KeyC', 'KeyB', 'KeyP', 'Space'].includes(e.code)) { if (e.code === 'Space') e.preventDefault(); else toast('물 밖으로 나온 뒤에 할 수 있어요'); return; }
  if (e.code === 'KeyT' && locked && lift?.on) { toast('케이블카에서 내린 뒤 텐트를 칠 수 있어요'); return; }
  if (e.code === 'KeyT' && locked && air?.on) { toast('열기구에서 내린 뒤 텐트를 칠 수 있어요'); return; }
  if (e.code === 'Space' && locked && rider()) { e.preventDefault(); if (sled?.on) sled.ring(); return; } if (e.code === 'KeyR' && locked && rider()) { if (!e.repeat) rider().ring(); return; } // 자전거의 스페이스는 폴짝(아래 step)
  if (e.code === 'KeyX' && locked && rider()) { rider().leave(); return; } if (e.code === 'KeyX' && locked && snowplay?.fight) { snowplay.opts()[0]?.[2](); return; } // 주울 것이 곁에 있어도 내릴 수 있게
  if (e.code === 'KeyT' && locked && rider()) { toast(`${bike.on ? '자전거' : '썰매'}에서 내린 뒤 텐트를 칠 수 있어요`); return; }
  if (e.code === 'KeyT' && locked && (boat?.aboard || ship?.on)) { toast('배에서 내린 뒤 텐트를 칠 수 있어요'); return; }
  if (e.code === 'KeyT' && locked) { if (tower?.up) { toast('등대 위에는 텐트를 칠 수 없어요'); return; } if (sitting) setSitting(false); tent.pitch(); return; }
  if (e.code === 'KeyV' && (!tent.inside || house.rooms.inside) && !gaze.active && (locked || bot.on)) {
    setView(view === 'third' ? 'first' : 'third');
    toast(view === 'third' ? '3인칭 시점' : '1인칭 시점'); sound.ui('move');
  }
  if (e.code === 'KeyY' && net && !onStage()) { if (net.desk.allowed) showDesk(true); else toast('관리 창은 스트리머와 관리자만 열 수 있어요'); return; }
  if (e.code === 'KeyG' && locked && net) { net.wave(); return; }
  if (e.code === 'KeyC' && locked) setSitting(!sitting);
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyO') toast(`🎵 ${sound.cycle()}`);
  if (e.code === 'KeyH' && !onStage()) { hintUntil = clock.elapsedTime + 12; unlock(); journalOpen = mapOpen = false; openPause(1); } // 메뉴의 단축키
  if (e.code === 'KeyF') toggleFullscreen();
  if (e.code === 'KeyJ') {
    journalOpen = !journalOpen; bagOpen = false; mapOpen = false; shelfOpen = false;
    if (journalOpen) { unlock(); renderJournal(); } else relock();
    setOverlay();
  }
  if (e.code === 'KeyB') toggleBag();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
function setView(v) { view = v; camDistTarget = v === 'third' ? camDistWanted : 0; }
//  Esc: 열린 창이 있으면 그 창부터 닫고, 없으면 메뉴를 연다. (마우스가 잡혀 있을 때는 브라우저가 먼저 풀고 pointerlockchange로 온다)
function escape() {
  if (joining()) return;
  if (performance.now() - ateAt < 500) return; // 이 Esc는 이미 창을 닫았다
  if (menu) { closeMenu(); sound.ui('close'); return; }
  if (!$('letter').hidden) { closeLetter(); return; }
  if (journalOpen || mapOpen) { journalOpen = mapOpen = false; relock(); setOverlay(); return; }
  if (onStage()) return;
  unlock(); openPause();
}
function showDesk(on) { deskOpen = on; $('deskWin').hidden = !on; if (on) { journalOpen = mapOpen = bagOpen = false; unlock(); setOverlay(); $('deskClose').focus({ preventScroll: true }); $('deskWin').querySelector('.card').scrollTop = 0; $('deskWin').scrollTop = 0; } else { setOverlay(); relock(); } }
function openPause(tab = 0) { comeBack = false; if (menu) closeMenu(); keys.clear(); pausedByEsc = true; pause.tab(tab); setOverlay(); }
function resume() {
  sound.start(); pausedByEsc = false; pause.tab(0); setOverlay(); relock();
  //  Esc 직후 1초쯤은 브라우저가 마우스를 다시 잡아 주지 않아, 잠시 뒤 한 번 더 부탁한다. 그래도 안 되면 '화면을 누르면' 안내가 남는다.
  setTimeout(() => { if (!pausedByEsc && $('clickHint').style.display === 'block') relock(); }, 1400);
}
//  대저택 안에서는 바깥세상과 넓은 방을 한 장면에 두 번 그린다. 드는 품이 점의 개수에 비례하므로, 그 안에서만 해상도를 1.5배까지로 묶는다(문을 드나드는 어두운 순간에 바뀐다)
let dprTop = renderer.getPixelRatio();
//  컴퓨터가 버거워할 때만 선명도를 조금씩 낮추고, 넉넉해지면 천천히 되돌린다. 낮춰도 빨라지지 않으면(화면 주사율이 낮거나 다른 까닭) 되돌리고 그만둔다
const ease = { k: 1, n: 0, sum: 0, was: 0, off: false, calm: 0, slow: 0, wait: 20, last: 0 };
function easeStep(now, busy) {
  const gap = now - ease.last; ease.last = now;
  if (ease.off || busy || gap > 250 || now < 15000) { ease.n = ease.sum = 0; return; }
  ease.sum += gap; ease.n += 1; if (ease.sum < 3000) return;
  const ms = ease.sum / ease.n; ease.n = ease.sum = 0;
  if (ease.was) { const w = ease.was; ease.was = 0; if (ms > w * 0.93) { ease.k = Math.min(1, ease.k / 0.85); if (ease.k > 0.99) ease.k = 1; ease.off = true; sharpen(); return; } }
  ease.slow = ms > 23 ? ease.slow + 1 : 0; // 잠깐 밀린 것에는 움직이지 않는다
  if (ease.slow > 1 && ease.k > 0.62) { ease.slow = 0; ease.was = ms; ease.k *= 0.85; ease.calm = 0; ease.wait = Math.min(300, ease.wait * 2); sharpen(); }
  else if (ease.k < 1 && ms < 17.5) { ease.calm += 3; if (ease.calm >= ease.wait) { ease.calm = 0; ease.k = Math.min(1, ease.k / 0.85); if (ease.k > 0.99) ease.k = 1; sharpen(); } } else ease.calm = 0;
}
function sharpen() { const r = Math.max(Math.min(0.7, dprTop), (house?.rooms.home?.fixed ? Math.min(1.5, dprTop) : dprTop) * ease.k); if (renderer.getPixelRatio() !== r) renderer.setPixelRatio(r); }
let askWas = settings.cast || settings.seat;
function applySettings(s) {
  sound.setVolume(cinema?.vol || s); if (camera.fov !== s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
  const top = Math.min(window.devicePixelRatio || 1, 2), r = [Math.max(0.7, top * 0.5), Math.max(0.85, top * 0.75), top][s.quality]; if (dprTop !== r) Object.assign(ease, { k: 1, off: false, was: 0, wait: 20, calm: 0, n: 0, sum: 0 }); dprTop = r; sharpen();
  document.body.classList.toggle('nohud', !s.hud); const a = s.cast || s.seat; if (askWas !== a) { askWas = a; boat?.crew.rule(a); }
}
window.addEventListener('blur', () => { keys.clear(); escUp(); });

// ───────── 앉아서 쉬기 ─────────
let hintUntil = 25;
const REST = {
  dawn: ['하늘이 조금씩 밝아져요', '이슬 냄새가 나요'], day: ['바람이 풀잎을 쓰다듬어요', '구름이 느릿느릿 지나가요', '아무것도 안 해도 괜찮아요'],
  dusk: ['하늘이 복숭아빛으로 물들어요', '오늘도 수고했어요'], night: ['별이 하나둘 켜져요', '반딧불이 마실을 나왔어요', '숨을 천천히 쉬어 봐요'],
};
let restAt = 0, camHold = 1;
function setSitting(on, how = 'sit') {
  if (on && (glide?.on || sea?.on || hit?.lock || park?.busy)) return;
  if (on && rider()) { toast(`${bike.on ? '자전거' : '썰매'}에서 내린 뒤 쉴 수 있어요`); return; }
  if (on && air?.on) { toast('열기구에서는 서서 풍경을 봐요'); return; }
  if (on && (!player.onGround || groundAt(player.x, player.z) < WATER_Y + 0.05)) { toast('물 밖 마른 땅에서 쉴 수 있어요'); return; }
  if (!on) { fishing.stop(); gaze.stop(); seatUp = 0; } else { wx?.snow.stop(); wood?.stopChop(); if (wood?.placing) wood.stopPlace(); house?.stop(); }
  if (on && lift?.on) seatUp = lift.bench();
  if (on !== sitting) sound.rest(on ? how : 'up'); sitting = on; vx = vz = 0;
  if (view === 'third') camDistTarget = ship?.helm ? Math.max(camDistWanted, 13) : ship?.on ? Math.max(camDistWanted, 7) : on ? Math.max(camDistWanted, 7) : boat?.aboard ? Math.max(camDistWanted, 8) : camDistWanted;
  document.body.classList.toggle('resting', on);
  restAt = clock.elapsedTime + 2.5;
}

// ───────── 전체화면 ─────────
function toggleFullscreen() {
  fsAt = performance.now();
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => { fsAt = -1e9; toast('이 브라우저에서는 전체화면을 켤 수 없어요.'); });
}
document.addEventListener('fullscreenchange', () => {
  //  전체화면에서는 Esc가 화면을 끄지 않고 메뉴를 열게 한다(지원하는 브라우저만, 길게 누르면 전체화면이 꺼짐)
  if (document.fullscreenElement) navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {}); else navigator.keyboard?.unlock?.();
  if (document.fullscreenElement || performance.now() - fsAt < 1500) for (const ms of [0, 350, 1200]) setTimeout(backToWalk, ms); // 바뀌는 동안에는 거절되기도 해서 몇 번 부탁한다
  setTimeout(() => { fsAt = -1e9; }, 500);
});

// ───────── 가방 ─────────
const BAG_SLOTS = 24, BAG_COLS = 6, STACK_MAX = 30, BAG_KEY = 'fow:bag:v1';
let bag = Array(BAG_SLOTS).fill(null); // { type, n }
let bagSel = -1;
try {
  const saved = JSON.parse(localStorage.getItem(BAG_KEY) || '[]');
  if (Array.isArray(saved)) saved.slice(0, BAG_SLOTS).forEach((it, i) => {
    if (it && GOODS[it.type] && it.n > 0) bag[i] = { type: it.type, n: Math.min(STACK_MAX, Math.floor(it.n)) };
  });
} catch (_) { bag = Array(BAG_SLOTS).fill(null); }
function saveBag() { try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (_) { /* 저장 불가 시 이번 판에만 */ } }
function bagUsed() { return bag.filter(Boolean).length; }
function addToBag(type) {
  let slot = bag.findIndex((it) => it && it.type === type && it.n < STACK_MAX);
  if (slot < 0) slot = bag.findIndex((it) => !it);
  if (slot < 0) return false;
  if (bag[slot]) bag[slot].n += 1; else bag[slot] = { type, n: 1 };
  saveBag();
  return true;
}
const countOf = (type) => bag.reduce((n, it) => n + (it?.type === type ? it.n : 0), 0);
function takeOne(type) { const i = bag.findIndex((it) => it?.type === type); if (i < 0) return false; bag[i].n -= 1; if (!bag[i].n) bag[i] = null; saveBag(); return true; }
function renderBag() {
  $('bagSummary').textContent = `지금까지 ${Object.values(journal).reduce((a, b) => a + b, 0)}개를 모았어요 · 칸 ${bagUsed()} / ${BAG_SLOTS} · 한 칸에 최대 ${STACK_MAX}개`;
  $('bagSlots').replaceChildren(...bag.map((it, i) => {
    const d = document.createElement('div');
    d.className = `slot${it ? '' : ' empty'}${i === bagSel ? ' sel' : ''}`;
    const hot = document.createElement('i'); hot.textContent = i < 10 ? String((i + 1) % 10) : ''; d.append(hot);
    if (it) {
      d.append(face(it.type));
      const n = document.createElement('small'); n.textContent = `×${it.n}`; d.append(n);
      d.addEventListener('click', () => { bagSel = i; renderBag(); });
    }
    if (!it) d.addEventListener('click', () => { bagSel = i; renderBag(); });
    return d;
  }));
  const it = bag[bagSel];
  $('bagInfo').textContent = it ? `${GOODS[it.type].icon} ${GOODS[it.type].name} ×${it.n}` : '칸을 눌러 고르세요.';
  $('dropOne').disabled = !it; $('dropAll').disabled = !it;
}
function toggleBag(force) {
  bagOpen = force ?? !bagOpen; journalOpen = false; mapOpen = false;
  if (bagOpen) { unlock(); bagSel = -1; renderBag(); } else relock();
  setOverlay();
}
function dropFromBag(all) {
  const it = bag[bagSel];
  if (!it) return;
  it.n = all ? 0 : it.n - 1;
  if (it.n <= 0) { bag[bagSel] = null; bagSel = -1; }
  saveBag(); renderBag(); sound.ui('drop');
}
$('dropOne').addEventListener('click', () => dropFromBag(false));
$('dropAll').addEventListener('click', () => dropFromBag(true));
$('bagClose').addEventListener('click', () => toggleBag(false));
//  정리: 같은 것을 한 칸씩 모아 합치고 도감 순서대로 앞에서부터 채운다.
function sortBag() {
  const totals = {};
  for (const it of bag) if (it) totals[it.type] = (totals[it.type] || 0) + it.n;
  const out = [];
  for (const type of Object.keys(GOODS)) {
    let left = totals[type] || 0;
    while (left > 0) { const n = Math.min(STACK_MAX, left); out.push({ type, n }); left -= n; }
  }
  bag = Array.from({ length: BAG_SLOTS }, (_, i) => out[i] || null);
  bagSel = -1; saveBag(); renderBag(); sound.ui('sort');
}
$('bagSort').addEventListener('click', sortBag);
//  가방 안 단축키: 칸 이동·번호 선택·버리기·정리·닫기
function bagKey(e) {
  const code = e.code;
  const moves = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -BAG_COLS, KeyW: -BAG_COLS, ArrowDown: BAG_COLS, KeyS: BAG_COLS };
  if (code in moves) {
    bagSel = bagSel < 0 ? 0 : Math.min(BAG_SLOTS - 1, Math.max(0, bagSel + moves[code]));
    renderBag(); sound.ui('move');
  } else if (/^Digit\d$/.test(code)) {
    const n = Number(code.slice(5)); bagSel = (n === 0 ? 10 : n) - 1; renderBag();
  } else if (code === 'KeyQ') dropFromBag(false);
  else if (code === 'KeyX') dropFromBag(true);
  else if (code === 'KeyR') sortBag();
  else if (code === 'Escape') toggleBag(false);
  else return false;
  return true;
}
$('bag').addEventListener('click', (e) => { if (e.target === $('bag')) toggleBag(false); });

// ───────── 전체 지도 ─────────
//  실제 지형 높이로 한 번만 그려 두고, 열려 있는 동안 내 위치만 다시 그린다. 켠 채로 걸을 수 있다.
const MAP = 1120;
const toMap = (v) => (v - MID + HALF) / (HALF * 2) * MAP, fromMap = (q) => q / MAP * HALF * 2 + MID - HALF;
let mapBase = null, mapNames = []; // 땅과 나무 그림 / 이름표 [글, x, z]
function drawMapBase() {
  const N = 480, small = document.createElement('canvas'); small.width = small.height = N;
  const sc = small.getContext('2d'), img = sc.createImageData(N, N), H = new Float32Array(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) H[j * N + i] = terrainHeight(fromMap((i + 0.5) / N * MAP), fromMap((j + 0.5) / N * MAP));
  const stops = [[-8, [120, 178, 200]], [-3, [148, 204, 214]], [-1.25, [190, 230, 222]], [-1.15, [246, 230, 190]], [-0.4, [240, 226, 178]], [0.2, [190, 220, 150]], [5, [160, 205, 135]], [9, [190, 200, 160]], [13, [216, 208, 192]]];
  for (let k = 0; k < N * N; k += 1) {
    const h = H[k]; let a = stops[0], b = stops[0];
    for (let q = 0; q < stops.length; q += 1) { b = stops[q]; if (h < stops[q][0]) break; a = stops[q]; }
    const t = a === b ? 0 : Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
    const i = k % N, slope = h > WATER_Y && i > 0 && k >= N ? Math.max(-16, Math.min(16, (h - H[k - 1] + h - H[k - N]) * 9)) : 0;
    const hot = h > WATER_Y && isleAt(fromMap((i + 0.5) / N * MAP), fromMap((k - i) / N / N * MAP)), rgb = !hot ? null : hot.k === 'snow' ? (onLake(fromMap((i + 0.5) / N * MAP), fromMap((k - i) / N / N * MAP)) ? [150, 206, 232] : h < 0 ? [196, 208, 220] : [232, 241, 250]) : Math.hypot(fromMap((i + 0.5) / N * MAP) - VOLC.x, fromMap((k - i) / N / N * MAP) - VOLC.z) < VOLC.lava + 1 ? [244, 140, 88] : h < 0 ? [150, 138, 148] : [172 + h * 0.8, 154 + h * 0.4, 158];
    for (let c = 0; c < 3; c += 1) img.data[k * 4 + c] = (rgb ? rgb[c] : a[1][c] + (b[1][c] - a[1][c]) * t) + slope;
    img.data[k * 4 + 3] = 255;
  }
  sc.putImageData(img, 0, 0);
  mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = MAP * 2;
  const ctx = mapBase.getContext('2d'); ctx.scale(2, 2); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(small, 0, 0, MAP, MAP);
  for (const q of buoyLine({ heightAt: terrainHeight, waterY: WATER_Y })) if (q.on) { const k = (v) => Math.max(5, Math.min(MAP - 5, toMap(v))); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(k(q.x), k(q.z), 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#ee8b81'; ctx.beginPath(); ctx.arc(k(q.x), k(q.z), 2.3, 0, 7); ctx.fill(); } // 바다의 끝: 부표
  for (const q of BRIDGES) for (const [c, w] of [['rgba(255,250,236,.95)', 6], [q.k === 'red' ? '#dc7565' : q.k ? '#a8744a' : '#8cc4e0', 3.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(toMap(q.x), toMap(q.z)); ctx.lineTo(toMap(q.x + q.dx * q.len), toMap(q.z + q.dz * q.len)); ctx.stroke(); }
  for (const d of [...mapDots].sort((a, b) => a.z - b.z)) {
    const x = toMap(d.x), y = toMap(d.z);
    ctx.fillStyle = 'rgba(70,90,70,.22)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 2, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fill();
  }
  // 이름표: 쉼터, 벚나무가 가장 모인 곳, 가장 높은 곳
  mapNames = [['🔥 쉼터', 0, 0], ['🗼 등대', tower.x, tower.z], ['🏰 관리자 대저택', manor.x, manor.z], ['🌿 정원 미로', maze.x, maze.z], ...DOCKS.map((q, i) => [`⚓ ${q.name}`, q.x + [-88, 34, 40, 34][i], q.z + [26, 40, -6, 14][i]]), // 이름표끼리 겹치지 않게 바다 쪽으로
    ['🌷 꽃밭', GARDEN.x + 26, GARDEN.z + 40], ['💦 해상전투', SEA.x, SEA.z + 20], ['🌸 벚꽃 골짜기', 196, 38], ['🍁 단풍 언덕', 176, 236], ['🍃 바람 언덕', -4, -196], ['🎐 풍차', MILL.x + 26, MILL.z + 4], ['⛰️ 높은 언덕', highSpot.x, highSpot.z], ['🔭 바다 전망대', VIEW.x, VIEW.z], ['🌉 징검다리', -84, -30], ['🌲 깊은 숲', rare.areas.깊은숲.x, rare.areas.깊은숲.z - 16], ['🌋 화산섬', VOLC.x - 14, VOLC.z - 26], ['🪂 활공장', GLIDE.x - 14, GLIDE.z + 14], ['❄️ 눈섬', SNOW.x, SNOW.z - 6], ['🤸 트램펄린', tramp.x, tramp.z], ['🏁 자전거 경주', RACE.x + 34, RACE.z - 13], ['🎈 열기구', air.x, air.z], ['🌲 소나무 숲', rare.areas.소나무숲.x, rare.areas.소나무숲.z + 6]];
}
//  보이는 범위: k 확대, (x, y) 왼쪽 위 구석(지도 그림 기준), follow 나를 가운데 두기, bare 표시 끄기
const mapView = { k: 1, x: 0, y: 0, follow: false, bare: false }, MAP_ZOOM = 6; let mapAt = -1; // 마지막으로 그린 때. 움직이면 바로, 가만히 있으면 1초에 서른 번만 그린다
function fitMap() { const v = mapView, end = MAP - MAP / v.k; if (v.k <= 1.001) v.follow = false; if (v.follow) { v.x = toMap(player.x) - MAP / v.k / 2; v.y = toMap(player.z) - MAP / v.k / 2; } v.x = Math.max(0, Math.min(end, v.x)); v.y = Math.max(0, Math.min(end, v.y)); }
/** (px, py)는 화면 속 지도에서의 자리(0~MAP). 그 아래 땅이 제자리에 있도록 확대한다 */
function zoomMap(f, px = MAP / 2, py = MAP / 2) { const v = mapView, k = Math.max(1, Math.min(MAP_ZOOM, v.k * f)); v.x += px / v.k - px / k; v.y += py / v.k - py / k; v.k = k; showMap(); }
function mapMe() { if (mapView.k < 2.5) mapView.k = 3; mapView.follow = true; showMap(); }
function mapAll() { mapView.k = 1; showMap(); }
function mapBare() { mapView.bare = !mapView.bare; sound.ui('pick'); showMap(); }
// ───────── 순간이동(관리자) ─────────
let marks = null, flagOn = false; // 목적지 깃발
function flagMode(on = !flagOn) { flagOn = on; if (on) warpOn = false; sound.ui('pick'); showMap(); }
/** 지도에서 누른 자리에 깃발을 옮긴다. 내 깃발을 누르면 지운다 */
function flagAt(px, py) {
  if (spook?.on) { toast('고스트모드에서는 목적지를 표시할 수 없어요'); return; }
  const me = marks.mine, k = mapView.k, sx = toMap, X = (q) => (sx(q) - mapView.x) * k, Z = (q) => (sx(q) - mapView.y) * k; if (me && Math.abs(X(me.x) - px) < 24 && Math.abs(Z(me.z) - 14 - py) < 30) { marks.clear(); sound.ui('close'); toast('🚩 목적지를 지웠어요'); showMap(); return; }
  const h = warpHits.findLast((q) => q.go.x !== undefined && px > q.a - q.w && px < q.a + q.w && py > q.b - q.h && py < q.b + q.h)?.go; marks.set(h ? h.x : fromMap(mapView.x + px / k), h ? h.z : fromMap(mapView.y + py / k)); flagOn = false; sound.ui('pick'); toast(net?.state === 'on' ? '🚩 목적지를 표시했어요. 함께하는 사람들에게도 보여요' : '🚩 목적지를 표시했어요'); showMap();
}
let warpOn = false, warpHits = [], warpAsk = 0; const MAP_SAY = $('mapSay').textContent, canWarp = () => !!net && may('warp', true);
function warpMode(on = !warpOn) { warpOn = on && canWarp(); if (warpOn) flagOn = false; sound.ui('pick'); showMap(); }
/** 고른 곳에서 가장 가까운, 설 수 있는 땅 */
function landNear(x, z) {
  for (let r = 0; r <= 16; r += 0.8) for (let i = 0, n = r ? Math.ceil(r * 5) : 1; i < n; i += 1) { const a = i / n * 6.2832, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (seaEdge(px, pz) < 4) continue; if (onDock(px, pz, -0.4)) return [px, pz]; if (terrainHeight(px, pz) < WATER_Y + 0.2 || (Math.abs(px - manor.x) < manor.half[0] + 1 && Math.abs(pz - manor.z) < manor.half[1] + 1) || Math.hypot(px - tower.x, pz - tower.z) < 5) continue; const c = collide(px, pz, 0.45); if (c.x === px && c.z === pz) return [px, pz]; }
  return null;
}
function warpTo(q) {
  if (spook?.on) { const s = q.ship ? ship.S : q; spook.put(s.x, Math.max(solidAt(s.x, s.z), WATER_Y) + (q.ship ? 9 : 4), s.z); camY = null; warpOn = false; camera.position.set(player.x, player.y, player.z); regions.rush(); if (mapOpen) toggleMap(); sound.chime(true); return; }
  if (!canWarp()) { warpMode(false); toast('순간이동할 권한이 없어요'); return; } if (tent.inside) { toast('밖으로 나온 뒤 순간이동할 수 있어요'); return; } if (boat.aboard) { toast('나무배에서 내린 뒤 순간이동할 수 있어요'); return; } if (performance.now() - warpAsk < 500) return;
  let o = q.ship ? { ship: 1 } : null; if (!o) { const p = landNear(q.x, q.z); if (!p) { toast('바다 한가운데예요. 땅이나 선착장을 골라 주세요'); return; } o = { x: +p[0].toFixed(2), z: +p[1].toFixed(2) }; }
  if (q.ship && ship.on) { toast('이미 유람선에 타고 있어요'); return; } warpAsk = performance.now(); warpName = q.name || ''; net.post({ t: 'warp', ...o });
}
let warpName = '';
function warped(m) {
  if (m.no) { toast({ role: '순간이동할 권한이 없어요', slow: '조금 천천히 해 주세요', boat: '나무배에서 내린 뒤 순간이동할 수 있어요', sea: '바다 한가운데예요. 땅이나 선착장을 골라 주세요', here: '이미 유람선에 타고 있어요', come: '유람선이 선착장으로 오는 중이에요. 닿은 뒤에 눌러 주세요' }[m.no] || '그곳으로는 갈 수 없어요', 3600); return; }
  if (sitting) setSitting(false); road.busy && road.finish(); wx.snow.stop(); if (wood.placing) wood.stopPlace(); house.stop?.(); ship.quitDeck(); air.quit(); lift.quit(); glide.quit(); stageKit.busy(); warpOn = false; if (mapOpen) toggleMap();
  if (m.ship) { bike?.leave(true); sled?.leave(true); ship.hop(); } else { player.x = m.x; player.z = m.z; player.y = solidAt(m.x, m.z); player.vy = 0; const p = mongsil.pal; if (p) { const s = mongsil.spot(player); p.x = s.x; p.z = s.z; p.vx = p.vz = 0; p.deck = null; } } camY = null; if (isleAt(player.x, player.z)) { camera.position.set(player.x, player.y + 4, player.z); regions.rush(); } sound.chime(true); toast(warpName ? `✨ ${warpName}에 왔어요` : '✨ 순간이동했어요');
}
/** 지도에서 누른 자리(0~MAP)가 가리키는 곳: 사람 → 이름표 → 땅 */
function warpAt(px, py) { const h = warpHits.findLast((q) => px > q.a - q.w && px < q.a + q.w && py > q.b - q.h && py < q.b + q.h); warpTo(h?.go || { x: fromMap(mapView.x + px / mapView.k), z: fromMap(mapView.y + py / mapView.k) }); }
function showMap() {
  if (warpOn && !canWarp()) warpOn = false; $('mapWarp').hidden = !canWarp(); $('mapWarp').setAttribute('aria-pressed', String(warpOn)); $('mapCanvas').classList.toggle('warp', warpOn || flagOn); $('mapFlag').setAttribute('aria-pressed', String(flagOn)); $('mapSay').textContent = warpOn ? '가고 싶은 땅이나 이름표, 사람을 누르세요 · 다시 T를 누르면 그만두기' : flagOn ? `목적지로 표시할 곳을 누르세요${marks?.mine ? ' · 내 깃발을 누르면 지워져요' : ''} · 다시 F를 누르면 그만두기` : MAP_SAY;
  fitMap(); const v = mapView; $('mapIn').disabled = v.k >= MAP_ZOOM - 0.01; $('mapOut').disabled = $('mapAll').disabled = v.k <= 1.001; $('mapMe').setAttribute('aria-pressed', String(v.follow)); $('mapBare').setAttribute('aria-pressed', String(v.bare)); $('mapBare').textContent = v.bare ? '표시 켜기 (U)' : '표시 끄기 (U)';
  $('mapCanvas').classList.toggle('zoomed', v.k > 1.001); mapAt = -1;
}
function drawMap(t) {
  warpHits = []; fitMap(); const ctx = $('mapCanvas').getContext('2d'), v = mapView, k = v.k, vx = (x) => (toMap(x) - v.x) * k, vy = (z) => (toMap(z) - v.y) * k, x = vx(player.x), y = vy(player.z), big = Math.min(1.35, 1 + (k - 1) * 0.12);
  const inside = (a, b, m = 40) => a > -m && b > -m && a < MAP + m && b < MAP + m;
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(mapBase, v.x * 2, v.y * 2, MAP * 2 / k, MAP * 2 / k, 0, 0, MAP, MAP);
  ctx.save(); ctx.setTransform(k, 0, 0, k, -v.x * k, -v.y * k); road.draw(ctx, toMap);
  ctx.fillStyle = '#b4d992'; for (const q of wood.stumps()) { ctx.beginPath(); ctx.arc(toMap(q.x), toMap(q.z), 6.5, 0, 7); ctx.fill(); } ctx.restore();
  if (!v.bare) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const pin = (icon, wx0, wz0, r, font) => { const a = vx(wx0), b = vy(wz0); if (!inside(a, b)) return; ctx.font = `${font * big}px sans-serif`; ctx.fillStyle = 'rgba(255,250,240,.92)'; ctx.beginPath(); ctx.arc(a, b, r * big, 0, 7); ctx.fill(); ctx.fillStyle = '#5d3f31'; ctx.fillText(icon, a, b + 2); };
    for (const p of piers) pin('🎣', p.x + p.dx * 5, p.z + p.dz * 5, 22, 26);
    { ctx.strokeStyle = 'rgba(93,111,122,.75)'; ctx.lineWidth = 3 * big; ctx.setLineDash([9, 6]); ctx.beginPath(); lift.marks().forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](vx(q.x), vy(q.z))); ctx.stroke(); ctx.setLineDash([]); for (const q of lift.marks()) { if (k > 1.7) pin('🚡', q.x, q.z, 18, 21); else { ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#e08474'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(vx(q.x), vy(q.z), 6, 0, 7); ctx.fill(); ctx.stroke(); } if (warpOn) warpHits.push({ a: vx(q.x), b: vy(q.z), w: 18, h: 18, go: { ...lift.front(q.name), name: q.name } }); } }
    pin('⛺', tent.pos.x, tent.pos.z, 22, 26); for (const q of [...house.marks().filter((h) => h.other), ...wood.marks(), ...house.marks().filter((h) => !h.other), ...boat.marks(), ...bike.marks(), ...sled.marks()]) pin(q.icon, q.x, q.z, q.other ? 11 : 17, q.other ? 13 : 21); pin('🚢', ship.S.x, ship.S.z, 24, 29); for (const q of sea.marks()) pin(q.t ? '🔵' : '🔴', q.x, q.z, 17, 20); for (const p of pads.list) { if (k > 1.7) pin('🎯', p.x, p.z, 15, 17); else { ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#8a9f6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(vx(p.x), vy(p.z), 6, 0, 7); ctx.fill(); ctx.stroke(); } if (warpOn) warpHits.push({ a: vx(p.x), b: vy(p.z), w: 18, h: 18, go: { x: p.x, z: p.z + 3, name: p.name } }); } if (air.far) pin('🎈', air.at.x, air.at.z, 22, 27); if (warpOn) warpHits.push({ a: vx(ship.S.x), b: vy(ship.S.z), w: 26, h: 26, go: { ship: 1, name: '유람선' } });
    //  이름표: 핀과 다른 이름표를 피해 위·아래·옆에서 빈자리를 고른다. 다 막히면 가장 덜 겹치는 자리
    const taken = [...piers.map((p) => [p.x + p.dx * 5, p.z + p.dz * 5, 22]), [tent.pos.x, tent.pos.z, 22], ...pads.list.map((p) => [p.x, p.z, k > 1.7 ? 15 : 7]), ...lift.marks().map((q) => [q.x, q.z, k > 1.7 ? 18 : 7])].map(([a, b, r]) => [vx(a), vy(b), r * big, r * big]);
    taken.push([Math.round(vx(ship.S.x) / 24) * 24, Math.round(vy(ship.S.z) / 24) * 24, 28 * big, 28 * big]); ctx.font = '27px "Gowun Dodum", sans-serif';
    for (const [name, wx0, wz0] of mapNames) { if (race?.on && name.startsWith('🏁')) continue;
      const a = vx(wx0), b = vy(wz0); if (!inside(a, b, 0)) continue; const w = ctx.measureText(name).width + 34; let best = null, low = Infinity;
      for (const [dx, dy] of [[0, -40], [0, 40], [w / 2 + 18, 0], [-w / 2 - 18, 0], [w / 3, -62], [-w / 3, -62], [w / 3, 62], [-w / 3, 62], [w / 2 + 40, -34], [-w / 2 - 40, -34], [w / 2 + 40, 34], [-w / 2 - 40, 34]]) {
        const px = Math.min(MAP - w / 2 - 12, Math.max(w / 2 + 12, a + dx)), py = Math.min(MAP - 34, Math.max(34, b + dy)); let over = px - w / 2 < 420 && py < 130 ? 4000 : 0; // 왼쪽 위는 확대 단추 자리
        for (const [x0, y0, hw, hh] of taken) over += Math.max(0, w / 2 + hw + 4 - Math.abs(px - x0)) * Math.max(0, 22 + hh + 3 - Math.abs(py - y0)); if (over < low) { low = over; best = [px, py]; if (!over) break; }
      }
      const [px, py] = best; taken.push([px, py, w / 2, 22]); ctx.fillStyle = 'rgba(255,250,240,.94)'; ctx.beginPath(); ctx.roundRect(px - w / 2, py - 22, w, 44, 22); ctx.fill(); ctx.fillStyle = '#5d3f31'; ctx.fillText(name, px, py + 1); if (warpOn || flagOn) warpHits.push({ a: px, b: py, w: w / 2, h: 22, go: { ...placeOf(name, wx0, wz0), name: name.slice(name.indexOf(' ') + 1) } });
    }
    for (const m of mongsil.all) { if (mongsil.pts(m) < 0 || mongsil.isPal(m)) continue; const im = mongsil.texOf(m, 'normal')?.image, a = vx(m.home.x), b = vy(m.home.z); mongsil.pose(m.color, 'normal'); if (im && inside(a, b)) ctx.drawImage(im, a - 20 * big, b - 18 * big, 40 * big, 35 * big); }
  }
  if (net && (warpOn || !v.bare)) { // 다른 사람: 파란 점과 이름. 누구에게나 보인다(내가 숨긴 사람은 빼고, 방송 모드면 가린 이름). 유람선에 탄 사람은 배 하나로 묶는다
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '23px "Gowun Dodum", sans-serif'; const L = [...net.folk.values()].filter((q) => q.x !== undefined && !q.far), sail = (q) => q.deck && Math.hypot(q.x - ship.S.x, q.z - ship.S.z) < 16 /* 열기구와 케이블카도 deck을 쓴다 */, men = [], D = L.filter(sail), who = L.filter((q) => !sail(q)).map((q) => ({ x: q.x, z: q.z, name: q.name, go: { x: q.x, z: q.z, name: `${q.name} 님 곁` } })); if (D.length) who.push({ x: ship.S.x, z: ship.S.z, dot: false, name: D.length > 1 ? `${D[0].name} 외 ${D.length - 1}명` : D[0].name, go: { ship: 1, name: '유람선' } });
    for (const q of who) { const a = vx(q.x), b = vy(q.z); if (!inside(a, b, 0)) continue; const w = ctx.measureText(q.name).width + 24, up = b > MAP - 60 ? -1 : 1, n = men.filter((h) => Math.abs(h.a - a) < 90 && Math.abs(h.b - b) < 40).length, px = Math.min(MAP - w / 2 - 8, Math.max(w / 2 + 8, a)), py = b + up * (36 + n * 38); ctx.fillStyle = '#3f86a8'; if (q.dot !== false) { ctx.beginPath(); ctx.arc(a, b, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.stroke(); } ctx.beginPath(); ctx.roundRect(px - w / 2, py - 17, w, 34, 17); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(q.name, px, py + 1); men.push({ a, b }); if (!warpOn) continue; warpHits.push({ a: px, b: py, w: w / 2, h: 17, go: q.go }); if (q.dot !== false) warpHits.push({ a, b, w: 14, h: 14, go: q.go }); }
  }
  if (ship.route) { ctx.strokeStyle = 'rgba(255,250,236,.9)'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.beginPath(); ctx.moveTo(vx(ship.S.x), vy(ship.S.z)); for (const [a, b] of ship.route) ctx.lineTo(vx(a), vy(b)); ctx.stroke(); ctx.setLineDash([]); } // 자동항해 길
  for (const m of [...marks.list].sort((a, b) => (a.id === 'me') - (b.id === 'me'))) { // 목적지 깃발은 늘 보인다
    const a = vx(m.x), b = vy(m.z); if (!inside(a, b, 0)) continue; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; for (const [c, w] of [['#fffaf0', 11], ['#6b4a3a', 4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a, b - 36); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(a, b - 37); ctx.lineTo(a + 27, b - 27); ctx.lineTo(a, b - 16); ctx.closePath(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 6; ctx.stroke(); ctx.fillStyle = m.c; ctx.fill();
    if (warpOn) warpHits.push({ a: a + 8, b: b - 18, w: 22, h: 24, go: { x: m.x, z: m.z, name: m.id === 'me' ? '내 목적지' : `${m.name} 님의 목적지` } }); if (m.id !== 'me') { ctx.font = '21px "Gowun Dodum", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(m.name).width + 20, px = Math.min(MAP - w / 2 - 6, Math.max(w / 2 + 6, a)), py = Math.min(MAP - 18, b + 18); ctx.fillStyle = m.c; ctx.beginPath(); ctx.roundRect(px - w / 2, py - 14, w, 28, 14); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(m.name, px, py + 1); }
  }
  const pulse = CALM ? 0.5 : (t * 0.45) % 1;
  ctx.strokeStyle = `rgba(226,104,92,${0.7 * (1 - pulse)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 18 + pulse * 24, 0, 7); ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(-camYaw);
  ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(15, 16); ctx.quadraticCurveTo(0, 6, -15, 16); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); ctx.fillStyle = '#e2685c'; ctx.fill(); ctx.restore();
}
/** 이름표가 가리키는, 실제로 설 자리 */
function placeOf(name, x, z) { const d = DOCKS.find((q) => name.endsWith(q.name)); return d ? { x: d.x + d.dx * 2, z: d.z + d.dz * 2 } : name.includes('대저택') ? { x: manor.front.x, z: manor.front.z } : name.endsWith('쉼터') ? { x: 0, z: 8 } : name.includes('열기구') ? { ...air.front } : name.includes('징검다리') ? { x: -24, z: -26 } : name.includes('활공장') ? { x: GLIDE.x, z: GLIDE.z } : name.includes('경주') ? { x: RACE.x - 5, z: RACE.z } : name.includes('풍차') ? { x: MILL.x - 2.4, z: MILL.z + 6 } : name.includes('전망대') ? { x: VIEW.x - 5, z: VIEW.z } : name.includes('트램펄린') ? { x: tramp.x - 5.6, z: tramp.z } : name.includes('깊은 숲') ? { x: rare.areas.깊은숲.x, z: rare.areas.깊은숲.z } : name.includes('화산섬') ? { x: VOLC.x + 24.4, z: VOLC.z + 6 } : name.includes('미로') ? { x: maze.front.x, z: maze.front.z } : { x, z }; }
function toggleMap() {
  if (!locked && !bot.on && !mapOpen && !journalOpen && !bagOpen && !comeBack) return; // 시작·멈춤 화면에서는 열지 않는다
  mapOpen = !mapOpen; journalOpen = bagOpen = false; flagOn = false; warpOn = mapOpen && !!spook?.on; /* 고스트는 지도를 열면 바로 옮길 곳을 고른다 */
  if (mapOpen) { if (!mapBase) drawMapBase(); mapView.k = 1; showMap(); unlock(); } else { if (!bot.on) comeHome(); relock(); }
  setOverlay();
}
//  지도 끌기·확대. 지도 바깥을 끌면 둘러보고, 누르기만 하면 닫힌다
{
  const el = $('mapCanvas'), box = $('map'); let hand = null;
  const at = (e) => { const q = el.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * MAP, (e.clientY - q.top) / q.height * MAP, MAP / q.width]; };
  box.addEventListener('pointerdown', (e) => { if (hand || e.button || (e.target !== el && e.target !== box)) return; e.preventDefault(); hand = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, map: e.target === el }; if (hand.map) el.classList.add('held'); });
  window.addEventListener('pointermove', (e) => {
    if (!hand || e.pointerId !== hand.id) return; const dx = e.clientX - hand.x, dy = e.clientY - hand.y; hand.x = e.clientX; hand.y = e.clientY; hand.far += Math.abs(dx) + Math.abs(dy);
    if (!hand.map) { if (hand.far > 5) player.yaw -= dx * 0.004 * settings.sens / 100; return; }
    if (mapView.k <= 1.001 || hand.far < 3) return; const f = at(e)[2] / mapView.k; mapView.follow = false; mapView.x -= dx * f; mapView.y -= dy * f; showMap();
  });
  const drop = (e) => { if (!hand || e.pointerId !== hand.id) return; const h = hand; hand = null; el.classList.remove('held'); if (e.type === 'pointerup' && h.far < 6 && mapOpen) { if (!h.map) toggleMap(); else if (warpOn || flagOn) { const [x, y] = at(e); (warpOn ? warpAt : flagAt)(x, y); } } };
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!mapOpen || hand) return; const [x, y] = at(e); flagAt(x, y); }); // 오른쪽 클릭으로 바로 찍기
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
  box.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = at(e), d = e.deltaY * (e.deltaMode === 1 ? 16 : 1); mapView.follow = false; if (d) zoomMap(Math.exp(-Math.max(-120, Math.min(120, d)) * (e.ctrlKey ? 0.012 : 0.0025)), Math.max(0, Math.min(MAP, x)), Math.max(0, Math.min(MAP, y))); }, { passive: false });
  el.addEventListener('dblclick', (e) => { if (warpOn || flagOn) return; const [x, y] = at(e); mapView.follow = false; zoomMap(1.8, x, y); });
  for (const [id, f] of [['mapIn', () => zoomMap(1.5)], ['mapOut', () => zoomMap(1 / 1.5)], ['mapAll', mapAll], ['mapMe', mapMe], ['mapBare', mapBare], ['mapWarp', () => warpMode()], ['mapFlag', () => flagMode()], ['mapClose', toggleMap]]) $(id).addEventListener('click', (e) => { e.currentTarget.blur(); f(); });
}
function mapKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  const f = { Equal: () => zoomMap(1.5), NumpadAdd: () => zoomMap(1.5), Minus: () => zoomMap(1 / 1.5), NumpadSubtract: () => zoomMap(1 / 1.5), Digit0: mapAll, Numpad0: mapAll, KeyU: () => { if (!e.repeat) mapBare(); }, KeyF: () => { if (!e.repeat) flagMode(); }, KeyT: () => { if (!e.repeat && canWarp()) warpMode(); } }[e.code]; if (!f) return false; f(); return true;
}

// ───────── 도감·저장 ─────────
let journal = {};
try { journal = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (_) { journal = {}; }
function saveJournal() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(journal)); } catch (_) { /* 저장 불가 시 이번 판에만 */ } }
//  들꽃은 땅에 핀 그림을 그대로 쓴다. 파란 꽃 그림 글자가 없어 네모로 보였다
const bloomPics = {}, bloomPic = (type) => (/^flower/.test(type) ? (bloomPics[type] ||= ITEMS[type].tex().image.toDataURL()) : '');
const face = (type) => (FISH[type] || bloomPic(type) || garden.icon[type] || woodPic(type) || rarePic(type) ? picture(type) : GOODS[type].icon);
function picture(type) { const im = document.createElement('img'); if (garden.icon[type] || bloomPic(type)) im.dataset.plant = ''; im.src = garden.icon[type] || fishing.icon[type] || woodPic(type) || rarePic(type) || bloomPic(type); im.alt = ''; im.className = 'fishPic'; return im; }
function skyEntry(q) {
  const n = gaze.log.found[q.id] || 0, div = document.createElement('div'), im = document.createElement('img'), box = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); div.className = `entry fishy sky${n ? '' : ' locked'}`;
  im.className = 'fishPic'; im.alt = ''; im.src = gaze.picture(q.id); b.textContent = n ? q.name : '아직 찾지 못했어요'; s.textContent = n ? `${n}번 바라봤어요` : q.hint; box.append(b, s); div.append(im, box); return div;
}
function dishEntry(q) {
  const n = cook.made[q.id] || 0, div = document.createElement('div'), im = document.createElement('img'), box = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); div.className = `entry fishy${n ? '' : ' locked'}`;
  im.className = 'fishPic'; im.alt = ''; im.src = cook.url(q.id); b.textContent = n ? q.name : '아직 만들지 못했어요'; s.textContent = n ? `${q.say} · ${n}번` : `${q.hint}…`; box.append(b, s); div.append(im, box); return div;
}
function wildEntry(w) {
  const m = mongsil.byId(w.id), met = mongsil.pts(m) >= 0, div = document.createElement('div'); div.className = `entry fishy${met ? '' : ' locked'}`;
  const im = document.createElement('img'); im.className = 'fishPic'; im.alt = ''; im.src = mongsil.pose(w.color, met && mongsil.friend(m) ? 'happy' : 'normal')?.url || ''; const box = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
  b.textContent = met ? mongsil.nameOf(m) : '아직 만나지 못했어요'; s.textContent = met ? `${mongsil.hearts(m)} ${mongsil.isPal(m) ? '함께 걷는 중' : w.place}` : `${w.place}에 산대요`; box.append(b, s);
  if (mongsil.friend(m)) { const r = document.createElement('button'); r.type = 'button'; r.className = 'bagBtn tiny'; r.textContent = '이름 바꾸기'; r.addEventListener('click', (e) => { e.stopPropagation(); askName(w.id); }); box.append(r); } div.append(im, box); return div;
}
function renderJournal() {
  const all = BOOK, read = fishLog.letters.length;
  $('journalSummary').textContent = `산책 도장 ${stamps.count()} / ${stamps.total} · 만난 것 ${all.filter((t) => journal[t] > 0).length} / ${all.length} · 몽실이 친구 ${mongsil.all.filter(mongsil.friend).length} / ${WILD.length} · 하늘 ${gaze.count()} / ${gaze.book.length} · 요리 ${cook.count()} / ${cook.book.length} · 읽은 편지 ${read} / ${LETTERS.length}`.split(' · ').map((q) => q.replace(/ /g, '\u00a0')).join(' · ');
  const entry = (t) => {
    const n = journal[t] || 0, d = GOODS[t], isFish = !!FISH[t], isBloom = !!(BLOOMS[t] || woodPic(t) || rarePic(t) || bloomPic(t));
    const div = document.createElement('div'); div.className = `entry${n ? '' : ' locked'}${isFish || isBloom ? ' fishy' : ''}`;
    if (isFish || isBloom) div.append(picture(t));
    const box = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = n ? (isFish || isBloom ? d.name : `${d.icon} ${d.name}`) : '아직 만나지 못했어요';
    s.textContent = n ? (isFish ? `${n}번 만남 · 가장 큰 ${fishLog.best[t] ?? '?'}cm` : MADE[t] ? `${n}개 만들었어요` : RARES[t] ? `${d.where} · ${n}개 · ${d.say}` : `${n}개 모았어요`) : (d.hint ? d.hint : '이 세계 어딘가에 있어요');
    box.append(b, s); div.append(box); return div;
  };
  const head = (text) => { const h = document.createElement('h2'); h.textContent = text; return h; };
  const letters = document.createElement('div'); letters.className = 'letters';
  if (!read) letters.textContent = '낚시를 하다 보면 가끔 유리병이 걸려요';
  fishLog.letters.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bagBtn'; b.textContent = `편지 ${i + 1}`; b.addEventListener('click', (e) => { e.stopPropagation(); openLetter(k); }); letters.append(b); });
  const again = (i) => { renderJournal(); $('journalList').querySelectorAll('.dollCard')[i]?.querySelector('button')?.focus({ preventScroll: true }); };
  $('journalList').replaceChildren(head('산책 도장첩'), ...stamps.pages(again), head('숲과 들'), ...Object.keys(ITEMS).map(entry), head('바다 건너 섬'), ...Object.keys(GOODS).filter((k) => GOODS[k].isle).map(entry), head('그곳에만 있는 것'), ...Object.keys(RARES).map(entry), head('나무와 돌'), ...Object.keys(MATS).map(entry), ...Object.keys(MADE).map(entry), head('꽃밭에서 피는 꽃'), ...Object.keys(BLOOMS).map(entry), head('물속 친구들'), ...Object.keys(FISH).map(entry), head('야생 몽실이'), ...WILD.map(wildEntry), head('모닥불 요리'), ...cook.book.map(dishEntry), head('누워서 본 하늘'), ...gaze.book.map(skyEntry), head('유리병 편지'), letters);
}

// ───────── 낚시 ─────────
const FISH_KEY = 'fow:fish:v1'; // { best: {종류: cm}, letters: [편지 번호], count }
let fishLog = { best: {}, letters: [], count: 0 };
try {
  const saved = JSON.parse(localStorage.getItem(FISH_KEY) || 'null');
  if (saved) fishLog = { best: saved.best && typeof saved.best === 'object' ? saved.best : {}, letters: Array.isArray(saved.letters) ? [...new Set(saved.letters)].filter((k) => LETTERS[k]) : [], count: Number(saved.count) || 0 };
} catch (_) { /* 처음부터 */ }
const saveFish = () => { try { localStorage.setItem(FISH_KEY, JSON.stringify(fishLog)); } catch (_) { /* 저장 불가 시 이번 판에만 */ } };
function openLetter(k) { $('letterText').textContent = LETTERS[k]; $('letterClose').textContent = locked ? '접어 두기 (E)' : '접어 두기'; $('letter').hidden = false; }
function closeLetter() { $('letter').hidden = true; if (fishing.state?.phase === 'show') fishing.settle(true); }
$('letter').addEventListener('click', closeLetter);
const fishing = createFishing({ raining: () => wx?.amount > 0.3,
  scene, waterY: WATER_Y, player, makeTexture, billboardMaterial, quad, calm: CALM, piers, sound, toast, setSitting, groundAt, heightAt: terrainHeight,
  pierAt: (x, z) => pierHeight(piers, x, z) > -99, camYaw: () => camYaw, zoom: (d) => { if (view === 'third') camDistTarget = d; }, dayKey: () => dayKey(), record: () => fishLog, keep: (type) => addToBag(type),
  onCatch(type, cm) {
    lastBusy = clock.elapsedTime; fishLog.count += 1; mongsil.cheer();
    if (type === 'letter') { const left = LETTERS.map((_, k) => k).filter((k) => !fishLog.letters.includes(k)), k = left[Math.floor(Math.random() * left.length)] ?? 0; if (left.length) fishLog.letters.push(k); saveFish(); return { first: true, letter: k }; }
    const first = !journal[type], best = !first && cm > (fishLog.best[type] || 0);
    journal[type] = (journal[type] || 0) + 1; fishLog.best[type] = Math.max(cm, fishLog.best[type] || 0); saveJournal(); saveFish();
    return { first, best };
  },
  card(type, cm, info, src) {
    const el = $('catch'); el.classList.toggle('on', !!type && type !== 'letter');
    if (!type) { $('letter').hidden = true; return; }
    if (type === 'letter') { openLetter(info.letter); return; }
    $('catchPic').src = src; $('catchName').textContent = FISH[type].name;
    $('catchInfo').textContent = `${cm}cm${info.first ? ' · 처음 만났어요' : info.best ? ' · 지금까지 중 가장 커요' : ''}`;
    if (locked && !bot.on) openMenu({ host: $('catchDo'), sticky: true, ok: () => fishing.state?.phase === 'show', opts: [['🎒', '가방에 넣기', () => fishing.settle(true)], ['💧', '놓아주기', () => fishing.settle(false)]] }); else $('catchDo').replaceChildren();
  },
});
/** [x, z, 텐트·집이 비켜 설 거리, 물건이 비켜 설 거리(없으면 앞의 것으로 셈)] */
const KEEP = [[FIRE.x, FIRE.z, 4, 1.1], ...[-2.2, 0, 2.2].map((d) => [GARDEN.x + d, GARDEN.z, 5.2]), ...LANTERNS.map(([x, z]) => [x, z, 2.3, 0.35]), ...piers.flatMap((p) => [[p.x, p.z, 5], [p.x + p.dx * 5, p.z + p.dz * 5, 5]])];
const indoorLight = () => ({ tint: shared.uTint.value, sky: skyColor, day: 1 - nightAmt * 0.98 - (1 - nightAmt) * 0.55 * (1 - smoothstep(0, 0.4, Math.sin((dayT - 0.25) * Math.PI * 2))) });
function indoorChanged(on, text) { lastBusy = clock.elapsedTime; hintUntil = lastBusy + (on ? 16 : 3); $('hint').textContent = on ? HINT : HINT; camYaw = player.yaw; camPitch = player.pitch; camY = null; document.body.classList.toggle('indoors', on); }
const camp = createTent({
  player, makeTexture, sound, toast, home: TENT_HOME, half: WORLD_HALF, waterY: WATER_Y, calm: CALM, mesh: tentMesh, goods: GOODS, looks: playerLook, heightAt: terrainHeight, collide, addObstacle, moveObstacle, el: $,
  keepOut: KEEP,
  isFish: (type) => !!FISH[type], pictureOf: (type) => (RARES[type] ? { image: rareCanvas(type) } : MATS[type] ? { image: woodArt(type, 200) } : FISH[type] ? fishing.tex[type] : BLOOMS[type] ? garden.tex[type] : pickups.find((p) => p.type === type).mesh.material.uniforms.uMap.value).image,
  guest: () => { const m = mongsil.pal; return m && { m, tex: (p) => mongsil.texOf(m, p), emote: mongsil.emote, name: mongsil.nameOf(m) }; },
  photos: () => diary?.hung(), letters: () => fishLog.letters, setGlow(x, y, z) { Object.assign(glowBase[glowBase.length - 1], [x, y, z]); },
  day: { get: () => dayT, set(v) { putDay(v); } }, light: () => indoorLight(), 
  busyNow() { lastBusy = clock.elapsedTime; }, openShelf: () => toggleShelf(true), openDress: () => dress.show(0),
  beforeEnter() { if (sitting) setSitting(false); vx = vz = 0; mapOpen = false; setOverlay(); },
  changed: (on) => indoorChanged(on),
});
//  실내 창구: 집 안에 있으면 집의 방, 아니면 텐트가 답한다
const ROOMY = new Set(['inside', 'busy', 'doing', 'stand', 'tea', 'lie', 'light', 'petGuest', 'sleepTo', 'menu', 'prompt', 'press', 'key', 'look', 'head', 'cam', 'me', 'step', 'render', 'aimOut', 'leave']);
const tent = new Proxy(camp, { get: (o, k) => (house?.rooms.inside && ROOMY.has(k) ? house.rooms : o)[k] });
// ───────── 누워서 하늘 보기 ─────────
let rising = 0; // 일어나며 시선이 내려오는 남은 시간
const gaze = createSkyGaze({
  player, scene, sky, shared, sound, toast, calm: CALM, makeTexture, billboardMaterial, quad, groundAt, dayKey: () => dayKey(), day: { get: () => dayT, set(v) { putDay(v); } },
  lieDown() { if (tent.inside || fishing.active) return false; if (sitting) sound.rest('lie'); else setSitting(true, 'lie'); if (!sitting) return false; camDistTarget = 0; rising = 0; return true; },
  getUp() { rising = 1.6; }, stand: () => setSitting(false), onDeck: () => pierHeight(piers, player.x, player.z) > -99, pal: () => mongsil.pal, mongPic: () => mongsil.pose('cream', 'happy')?.tex, onFind: (first) => { if (first || Math.random() < 0.5) mongsil.cheer(); },
  auto: () => bot.on, lastLook: () => lastLook, menuOpen: () => !!menu, indoors: () => tent.inside, dpr: () => renderer.getPixelRatio(),
});
const HINT = $('hint').textContent;
// ───────── 꽃밭에 심을 것 고르기 ─────────
function openPicker(p) {
  const list = garden.choices(); if (!list.length) { toast('들꽃이나 열매, 버섯을 주워 오면 심을 수 있어요'); return; }
  plotFor = p; bagOpen = journalOpen = mapOpen = false; unlock();
  $('pickerSlots').replaceChildren(...list.map((type) => { const b = document.createElement('button'), n = document.createElement('small'); b.type = 'button'; b.className = 'slot'; b.title = GOODS[type].name; b.setAttribute('aria-label', `${GOODS[type].name} 심기`); n.textContent = `×${countOf(type)}`; b.append(face(type), n); const tell = () => { $('pickerName').textContent = `${GOODS[type].name} ×${countOf(type)}`; }; b.addEventListener('focus', tell); b.addEventListener('pointerenter', tell); b.addEventListener('click', () => { garden.plant(plotFor, type); closePicker(); }); return b; }));
  setOverlay(); $('pickerSlots').firstChild.focus();
}
function closePicker() { plotFor = null; setOverlay(); relock(); }
$('pickerClose').addEventListener('click', closePicker);
$('picker').addEventListener('click', (e) => { if (e.target === $('picker')) closePicker(); });
// ───────── 장식장 ─────────
function toggleShelf(on) {
  shelfOpen = on; if (on) { bagOpen = journalOpen = mapOpen = false; unlock(); renderShelf(); } else relock();
  setOverlay();
}
function renderShelf() {
  const cell = (type, n) => { const b = document.createElement('button'); b.type = 'button'; b.className = `slot${type ? '' : ' empty'}`; if (type) { b.append(face(type)); b.title = GOODS[type].name; b.setAttribute('aria-label', GOODS[type].name); } if (n) { const s = document.createElement('small'); s.textContent = `×${n}`; b.append(s); } return b; };
  const done = () => { tent.store(); tent.dress(); renderShelf(); };
  $('shelfSlots').replaceChildren(...tent.shelf.map((type, i) => { const b = cell(type); b.disabled = !type; b.addEventListener('click', () => { if (!addToBag(type)) { toast('가방이 가득 차서 도로 넣을 수 없어요'); return; } tent.shelf[i] = null; done(); }); return b; }));
  const have = {}; for (const it of bag) if (it) have[it.type] = (have[it.type] || 0) + it.n;
  const list = BOOK.filter((k) => have[k] && !MADE[k]);
  $('shelfBag').replaceChildren(...list.map((type) => { const b = cell(type, have[type]); b.addEventListener('click', () => {
    const at = tent.shelf.indexOf(null); if (at < 0) { toast('장식장이 가득 찼어요. 하나를 먼저 내려 주세요'); return; }
    const slot = bag.findIndex((it) => it?.type === type); bag[slot].n -= 1; if (!bag[slot].n) bag[slot] = null; saveBag(); tent.shelf[at] = type; done();
  }); return b; }));
  $('shelfInfo').textContent = list.length ? '가방에서 고르면 장식장에 올라가요. 올린 것을 누르면 가방으로 돌아와요.' : '가방이 비어 있어요. 산책하며 꽃이나 물고기를 데려와 봐요.';
}
$('shelfClose').addEventListener('click', () => toggleShelf(false));
$('shelf').addEventListener('click', (e) => { if (e.target === $('shelf')) toggleShelf(false); });
let toastTimer = 0;
const DENY = /(가방이|장식장이|트리가|사진첩이) 가득|모자라요|필요해요 —|권한이 없|수 없어요|자리가 없어요|가방에 없어요/;
function toast(text, ms = 2200) {
  if (DENY.test(text)) sound.nope(); // 안 되는 일은 귀로도 알 수 있게
  const el = $('toast');
  el.textContent = text; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// ───────── 줍기 ─────────
/** 지붕이나 바위처럼 땅보다 높은 데 서 있는가. 거기서는 아래쪽 물건에 손이 닿지 않고 탈것도 꺼낼 수 없다 */
const lowAt = (x, z) => Math.max(groundAt(x, z), WATER_Y), aloft = () => player.y - lowAt(player.x, player.z) > (player.onGround ? 0.6 : 1.6);
const ARMS = 2.2, inReach = (x, z) => player.y - lowAt(x, z) < ARMS;
function nearestPickup() {
  let best = null, bestD = 2.6 * 2.6, kept = null; const t = performance.now();
  for (const p of pickups) {
    if (p.takenAt) continue;
    const dx = p.x - player.x, dz = p.z - player.z;
    const d2 = dx * dx + dz * dz; if (d2 > 7 || !inReach(p.x, p.z)) continue;
    if (p.rare && d2 < 2.6 * 2.6) return p; // 희귀한 것이 손에 닿으면 그것부터
    if (p.till > t) { if (d2 < 2.6 * 2.6) kept = p; continue; } // 남이 막 베거나 떨군 것은 맨 뒤로
    if (d2 < bestD) { bestD = d2; best = p; }
  }
  return best || kept;
}
function tryPickup() {
  const p = nearestPickup();
  if (!p) return; if (p.till > performance.now()) { toast(`방금 ${bus.nameOf(p.o)}이 ${p.type === 'log' ? '벤 나무토막이에요' : '나무를 흔들어 떨군 것이에요'}. 1분이 지나면 누구나 주울 수 있어요`, 3400); return; }
  if (p.type === 'log' && p.once) { const n = wood.gather(); if (!n) toast('🎒 가방이 가득 찼어요. 가방을 정리해 보세요.'); else { lastBusy = clock.elapsedTime; sound.chime(journal.log === n); toast(`🪵 나무토막 ${n}개`); } return; }
  if (net && !p.once) { askPick(p); return; }
  if (!addToBag(p.type)) { toast('🎒 가방이 가득 찼어요. 가방을 정리해 보세요.'); return; }
  p.takenAt = performance.now(); picked(p);
}
//  함께하기의 줍기: 한 사람만 주울 수 있어서 서버에 먼저 묻는다. 답이 올 때까지 잠깐 감춰 둔다
const pickKey = (p) => `${p.type}:${Math.round(p.x * 10)}:${Math.round(p.z * 10)}`, asking = new Map(); let pickMap = null;
const pickAt = (k) => (pickMap ||= new Map(pickups.filter((p) => !p.once).map((p) => [pickKey(p), p]))).get(k), putPick = (p, at) => { if (!p || p.under) return; p.takenAt = at; setPickupVisible(p, !at); };
function askPick(p) {
  if (!may('pick')) return; if (!canHold(p.type)) { toast('🎒 가방이 가득 찼어요. 가방을 정리해 보세요.'); return; }
  const k = pickKey(p); if (!net.post({ t: 'p', k })) return; putPick(p, performance.now()); asking.set(k, setTimeout(() => { asking.delete(k); putPick(p, 0); }, 4000));
}
const netPick = {
  got({ k, by, no, left }, me) { const p = pickAt(k), mine = asking.has(k), old = performance.now() - REGROW + (left || 0); if (mine && (no || by === me)) { clearTimeout(asking.get(k)); asking.delete(k); } if (!p) return;
    if (no) { putPick(p, no === 'late' ? old : 0); toast({ late: '방금 다른 사람이 주웠어요', role: '줍기를 할 권한이 없어요', slow: '조금 천천히 주워 주세요', far: '조금 더 가까이 가 주세요' }[no] || '지금은 주울 수 없어요'); return; }
    putPick(p, performance.now()); if (by === me && mine) { if (addToBag(p.type)) picked(p); else toast('🎒 가방이 가득 차서 담지 못했어요'); } },
  all(l, first) { if (first) for (const p of pickups) if (!p.once && p.takenAt) putPick(p, 0); for (const [k, left] of l) putPick(pickAt(k), performance.now() - REGROW + left); },
  grow(type) { for (const p of pickups) if (p.type === type && !p.once && p.takenAt) putPick(p, 0); },
};
function picked(p) {
  lastBusy = clock.elapsedTime;
  sound.chime(!journal[p.type]);
  setPickupVisible(p, false); p.onTake?.();
  const def = GOODS[p.type];
  const first = !journal[p.type];
  journal[p.type] = (journal[p.type] || 0) + 1;
  saveJournal();
  toast(p.rare ? `${def.icon} ${def.name}${first ? ' — 처음 만났어요!' : ''} ${def.say}` : first ? `${def.icon} ${def.name} — 처음 만났어요` : `${def.icon} ${def.name}`);
}

// ───────── 낮·밤 ─────────
let dayT = 0.30, dayTold = -99;
//  자거나 누워서 시간을 보내는 것. 함께하기에서는 시간이 모두의 것이라 혼자 넘길 수 없다
function putDay(v) { if (!net) { dayT = v; return; } if (clock.elapsedTime - dayTold > 20) toast('함께하는 월드의 시간은 모두 같이 흘러서 건너뛸 수 없어요', 4200); dayTold = clock.elapsedTime; }
const C = (hex) => new THREE.Color(hex);
const PAL = {
  night: { hor: C(0x33477c), zen: C(0x141d4a), cloud: C(0x43558c), tint: C(0x8794d6), sunC: C(0x9fb0ff) },
  dusk: { hor: C(0xffcaa6), zen: C(0x9d92d0), cloud: C(0xffd6c4), tint: C(0xffdcc4), sunC: C(0xffa877) },
  day: { hor: C(0xd9eff2), zen: C(0x74bdea), cloud: C(0xffffff), tint: C(0xfffaf0), sunC: C(0xfff0c8) },
};
const mixPal = (out, key, dayAmt, duskAmt) => out.copy(PAL.night[key]).lerp(PAL.day[key], dayAmt).lerp(PAL.dusk[key], duskAmt);
let nightAmt = 0; const grey = C(0), grey2 = C(0), greyN = C(0x28345a), greyT = C(0x7583bd);
function updateDay(dt, fast) {
  if (net && net.days !== null) { dayT = net.days % 1; if (fast) putDay(0); } else dayT = (dayT + (dt * (fast && !net ? 60 : 1)) / DAY_SECONDS) % 1;
  const ang = (dayT - 0.25) * Math.PI * 2;
  const sunH = Math.sin(ang);
  const dayAmt = smoothstep(-0.12, 0.38, sunH);
  const duskAmt = (1 - smoothstep(0.02, 0.42, Math.abs(sunH - 0.06))) * 0.92;
  nightAmt = 1 - smoothstep(-0.26, 0.02, sunH);
  mixPal(skyColor, 'hor', dayAmt, duskAmt); mixPal(sky.u.uZenith.value, 'zen', dayAmt, duskAmt);
  mixPal(sky.u.uCloud.value, 'cloud', dayAmt, duskAmt); mixPal(sky.u.uSunCol.value, 'sunC', dayAmt, duskAmt);
  mixPal(shared.uTint.value, 'tint', dayAmt, duskAmt);
  sky.u.uNight.value = nightAmt;
  const wetK = wx ? Math.max(wx.amount, wx.snow.amount * 0.75) : 0;
  if (wetK > 0) { grey.setHex(0xb4c4d2).lerp(greyN, nightAmt); skyColor.lerp(grey, wetK * 0.62); sky.u.uZenith.value.lerp(grey, wetK * 0.55); sky.u.uCloud.value.lerp(grey2.copy(grey).multiplyScalar(1.08), wetK * 0.6); shared.uTint.value.lerp(grey2.setHex(0xc6d3e2).lerp(greyT, nightAmt), wetK * 0.55); }
  sky.u.uSunDir.value.set(Math.cos(ang), sunH, -0.45).normalize(); sky.u.uMoonDir.value.set(-Math.cos(ang), -sunH * 0.8, -0.55).normalize();
  ambient.color.copy(shared.uTint.value); ambient.groundColor.copy(shared.uTint.value).multiplyScalar(0.62);
  ambient.intensity = 1.5 + 0.55 * dayAmt;
  sun.color.copy(sky.u.uSunCol.value); sun.intensity = 0.35 + 1.35 * dayAmt * (1 - 0.6 * wetK);
  const lit = nightAmt > 0.5 ? sky.u.uMoonDir.value : sky.u.uSunDir.value;
  sun.position.set(player.x + lit.x * 120, player.y + Math.max(30, lit.y * 120), player.z + lit.z * 120);
  sun.target.position.set(player.x, player.y, player.z);
  scene.fog.near = (45 + 35 * dayAmt) * (1 - 0.45 * wetK); scene.fog.far = (185 + 115 * dayAmt) * (1 - 0.3 * wetK) * (1 + 0.7 * Math.max(air?.lift || 0, lift?.lift || 0, (cinema?.far || 0) / 0.7, spook?.on ? Math.min(1, Math.max(0, player.y - 6) / 45) : 0)); // 열기구가 높이 오를수록 멀리 보인다
  shared.uFogNear.value = scene.fog.near; shared.uFogFar.value = scene.fog.far;
  flyMat.opacity = Math.max(0, 1 - dayAmt * 1.6) * 0.95 * dryAir();
  return dayAmt;
}
const dayName = () => { const h = dayT * 24; return h < 4.5 ? '🌙 깊은 밤' : h < 6.5 ? '🌅 새벽' : h < 11 ? '🌤 아침' : h < 14 ? '☀️ 한낮' : h < 16.8 ? '🌼 나른한 오후' : h < 19 ? '🌇 노을' : '🌙 밤'; };
const dayKey = () => { const h = dayT * 24; return h < 4.5 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h < 16.8 ? 'day' : 'dusk'; };

// ───────── 둘레 살피기(소리·꽃잎) ─────────
const near = { lake: 0, shore: 0, trees: 0, blossom: 0, fire: 0 };
let nearAt = 0;
function senseAround(t) {
  if (t < nearAt) return; nearAt = t + 0.4;
  let shore = 0, lake = 0; for (const [r, w] of [[3, 1], [8, 0.75], [16, 0.4]]) for (let i = 0; i < 8; i += 1) { const a = i / 8 * 6.283; if (terrainHeight(player.x + Math.cos(a) * r, player.z + Math.sin(a) * r) < WATER_Y && !ice?.icy(player.x + Math.cos(a) * r, player.z + Math.sin(a) * r) && w > shore) { shore = w; lake = lakeAt(player.x + Math.cos(a) * r, player.z + Math.sin(a) * r); } }
  near.shore = shore; if (shore) near.lake = lake;
  let b = 0; for (const p of blossomSpots) if (Math.abs(p.x - player.x) < 20 && Math.abs(p.z - player.z) < 20) b += 1;
  near.blossom = Math.min(1, b / 3);
  let n = 0; const cx = Math.floor(player.x / CELL), cz = Math.floor(player.z / CELL);
  for (let i = -2; i <= 2; i += 1) for (let j = -2; j <= 2; j += 1) n += obstacles.get(`${cx + i},${cz + j}`)?.length || 0;
  near.trees = Math.min(1, n / 12);
  near.fire = Math.max(0, 1 - Math.min(...[FIRE, ...wood.fires()].map((q) => (q.out ? 99 : Math.hypot(player.x - q.x, player.z - q.z) * (1 + (q.damp || 0) * 0.4)))) / 13);
}

// ───────── 메인 루프 ─────────
const clock = new THREE.Clock(); clock.start();
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
const WALK = 3.8, RUN = 7.6, EYE = 1.6;

function cullStep() {
  const far = scene.fog.far;
  for (const c of cullables) {
    const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) - c.r;
    c.obj.visible = d < Math.min(c.maxDist, far + 10);
  }
}
const textCache = new WeakMap();
function setText(el, text) { if (textCache.get(el) !== text) { textCache.set(el, text); el.textContent = text; } }
function setDisplay(el, value) { if (el.style.display !== value) el.style.display = value; }

//  발밑이 무엇인지: 다리·나무 바닥은 부르는 쪽에서 먼저 본다
const snowFoot = (x, z) => wx.snow.cover > 0.6 || coldAt(x, z) > 0.5, soil = (x, z) => { if (road.on(x, z)) return 'dirt'; const h = groundAt(x, z), i = isleAt(x, z); return i && i.k !== 'snow' && h > WATER_Y ? 'stone' : h < -0.15 ? 'sand' : ''; };
/** 땅이 아닌 윗면을 디뎠을 때의 발소리: 지붕 tile · 텐트 cloth · 바위 stone · 이글루와 눈 덮인 지붕 snow · 난간과 울타리 wood. 땅이면 '' */
const topSoil = (F, x, z) => { if (!F || F.mong) return F?.mong ? 'cloth' : ''; if (F.b?.tent || F.b?.ride === 0) return 'cloth'; if (F.b) return snowFoot(x, z) ? 'snow' : 'tile'; if (F.rock) return snowFoot(x, z) ? 'snow' : 'stone'; if (F.rail || F.o || F.ship) return 'wood'; return F.slick ? 'snow' : ''; }, topStep = (k) => sound.footstep(false, k === 'snow', k === 'snow' ? '' : k);
function stepAt(x, y, z) { const k = !(tower?.near({ x, z }) && y > tower.base + 0.25) && y > Math.max(groundAt(x, z), WATER_Y) + 0.6 ? topSoil(below(x, z, y + 0.05, true), x, z) : ''; if (k) { topStep(k); return; } sound.footstep(groundAt(x, z) < WATER_Y, snowFoot(x, z), bridgeY(x, z) > -90 || pierHeight(piers, x, z) > -99 || (tower?.near({ x, z }) && y > tower.base + 0.25) || ship?.ground(x, z) > -99 || (y > WATER_Y + 0.7 && groundAt(x, z) < WATER_Y) ? 'wood' : soil(x, z)); }
function stepSound() { const { x, z } = player, k = ship?.high ? 'tile' : tower?.up || ship?.on || air?.on || lift?.on || sea?.on ? '' : topSoil(foot, x, z); if (k) { topStep(k); return; } sound.footstep(groundAt(x, z) < WATER_Y, snowFoot(x, z), bridgeY(x, z) > -90 || pierHeight(piers, x, z) > -99 || tower?.up || ship?.on || air?.on || lift?.on || sea?.on || ship?.ground(x, z) > -99 || lift?.ground(x, z) > -99 ? 'wood' : soil(x, z)); }
/** 자전거와 썰매가 들이받음. u: 부딪친 빠르기, nx·nz: 가던 쪽 */
let rimHold = false, rimPress = false, rimStart = false, rimTold = -1e9; // 난간에 막 올라섰을 때 쥐고 있던 키
/** 열기구 바구니 턱과 유람선 난간. 걷다가 스페이스면 올라서고, 달리다가면 바로 뛰어넘는다. 올라서면 턱을 따라 걷고, 바깥으로 밀거나 뛰면 내려간다 */
function rimStep(o, mx, mz, len, jump) {
  const space = keys.has('Space'), fresh = space && !rimPress; rimPress = space;
  if (!o.rim) { if (!space || !len || o.helm || keys.has('ShiftLeft') || keys.has('ShiftRight') || !canLeap() || !o.mount(mx, mz)) return false; rimHold = true; player.vy = 0; player.onGround = true; sound.parkour('grab'); perched(); return true; }
  if (!o.steady) return true; if (!len) { rimHold = false; rimStart = true; } let side = rimHold ? 0 : o.rimSide(mx, mz); if (side === 0) rimStart &&= !len; else if (side === 0.5) side = rimStart ? 1 : 0; /* 모서리까지 걸어간 채로는 떨어지지 않고, 키를 새로 눌러야 내려선다 */ if (side < 0) { o.offRim(); sound.parkour('climb'); return true; }
  if ((fresh || side > 0) && canLeap()) { let out = [mx, mz]; if (!len || o.rimSide(mx, mz) <= 0) { const c = o.root.position, a = player.x - c.x, b = player.z - c.z, n = Math.hypot(a, b) || 1; out = [a / n + (len ? mx / len * 0.6 : 0), b / n + (len ? mz / len * 0.6 : 0)]; } player.vy = fresh ? 5.4 : 0; if (fresh) sound.jump('up'); jump(out); } return true;
}
function perched() { const t = performance.now(); if (t - rimTold < 600000) return; rimTold = t; toast('난간 위에 올라섰어요 · 바깥으로 걷거나 스페이스로 뛰어내려요', 3600); }
let hopped = false, slamAt = -1e9, flewAt = -1e9, airAt = -1e9; /* airAt: 자전거로 마지막으로 공중에 떠 있던 때 */ function slam(ride, u, nx, nz) {
  const t = performance.now(); if (t - slamAt < 350) return; slamAt = t; const [d] = crash(u, ride === sled ? ELASTIC.sled : ELASTIC.bike, MASS.bike), back = d - u; sound.thud('wheel', cl01(d / 14)); hit.shake(d, nx, nz); ride.jolt(-nx * u, -nz * u);
  const r = flung(d, BRACE.helm); if (r?.k === 'fly' && t - airAt > 1500 /* 떨어지는 중이거나 막 내려앉았으면 그대로 타고 있는다 */ && !hit.soft && !race?.on && t - flewAt > 10000 && !(bike?.lent)) { flewAt = t; ride.leave(true); thrown(nx * r.v, r.up, nz * r.v); return; } hit.knock(-nx * back, -nz * back, false, true); if (r) hit.reel();
}
let foot = null, slide = 0, oozing = false, park = null; // 딛고 선 윗면, 미끄러지는 빠르기
function outdoorStep(dt, t) {
  carry(dt, t);
  // 이동
  const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
  fwd.set(-sinY, 0, -cosY); right.set(cosY, 0, -sinY);
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fwd.x; mz += fwd.z; }
  if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fwd.x; mz -= fwd.z; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += right.x; mz += right.z; }
  if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= right.x; mz -= right.z; }
  const auto = bot.steer(dt);
  if (auto) { mx = auto.x; mz = auto.z; }
  const len = Math.hypot(mx, mz);
  if (len > 0 && sitting) setSitting(false);
  const top = auto?.run || keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : WALK, slow = wx.snow.pace();
  const slip = !!ice?.under; // 빙판: 천천히 속도가 붙고, 멈추려 해도 한참 미끄러진다
  const ease = 1 - Math.exp(-dt * (slip ? (player.onGround ? (len > 0 ? 1.15 : 0.42) : 0.1) : len > 0 ? 6 : 8)); // 부드럽게 걷기 시작하고 멈춘다
  const wade = !!dip && dip.step(dt, t, { mx, mz, len, vx, vz, run: top === RUN, space: keys.has('Space'), free: !boat?.aboard && !ship?.on && !sea?.on && !air?.on && !lift?.on && !glide?.on && !sitting && !rider() && !race?.on && !auto && !park?.busy && !tent.inside && !tramp.onBed(player.x, player.z) }); // 깊은 물에서는 물이 몸을 맡는다
  const agile = !boat?.aboard && !ship?.on && !sea?.on && !air?.on && !lift?.on && !glide?.on && !wade && !sitting && !rider() && !race?.on && !!park && !!tops && !auto && !wood.busy && !house.busy && !wx.snow.busy && !tramp.onBed(player.x, player.z), moves = wade || (!!park && park.step(dt, { mx, mz, len, space: keys.has('Space'), speed: Math.hypot(vx, vz), loose: agile, tight: !!(tower?.near() && tower.up), ground: groundAt(player.x, player.z) })); if (moves) { if (!wade || len) lastBusy = t; vx = vz = 0; if (!wade) look = 'back'; }
  const strait = !moves && agile && foot?.thin && player.onGround ? park.balance(foot, mx, mz, dt) : null; // 좁은 곳
  if (strait) { const l = Math.hypot(strait[0], strait[1]), k = 1 - Math.exp(-dt * 9), v = len ? WALK / 2 / Math.max(1, l) : 0; vx += ((l ? strait[0] / (len || 1) * v : 0) - vx) * k; vz += ((l ? strait[1] / (len || 1) * v : 0) - vz) * k; player.x += strait[2]; player.z += strait[3]; }
  else if (!moves && !park?.lock && !hit.lock) vx += ((len > 0 ? mx / len * (slow || top) : 0) - vx) * ease; if (!moves && !strait && !park?.lock && !hit.lock) vz += ((len > 0 ? mz / len * (slow || top) : 0) - vz) * ease;
  if (hit.lock && !moves) { vx *= Math.exp(-dt * 6); vz *= Math.exp(-dt * 6); }
  const afloat = !!boat?.aboard; if (afloat) { const q = boat.row(dt, t, mx, mz, len > 0, top === RUN); vx = q.vx; vz = q.vz; if (len > 0) lastBusy = t; } // 배: 노 저은 만큼 나아간다
  const ride = rider(), onBike = !!ride; if (onBike) { if (auto) ride.leave(); else { const q = ride.step(dt, mx, mz, len > 0, top === RUN); vx = q.vx; vz = q.vz; if (len > 0) lastBusy = t; } } // 자전거: 바퀴가 구르는 쪽으로
  const onAir = !!air?.on; if (onAir) { const lift = (keys.has('Space') ? 1 : 0) - (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0); air.step(dt, t, mx, mz, lift, vx, vz); if (len > 0 || lift) lastBusy = t; const hop = (out) => { const v = air.vel; air.quit(); overboard([v[0], v[1]], out); }; if (!rimStep(air, mx, mz, len, hop) && keys.has('Space') && !air.helm && canLeap() && air.edge(mx, mz)) { player.vy = 5.4; sound.jump('up'); hop([mx, mz]); } if (air.helm) { vx = vz = 0; look = 'back'; } }
  const onLift = !!lift?.on, onGlide = !!glide?.on, carried = onAir || onLift || onGlide; if (onGlide) { const down = (...c) => (c.some((k) => keys.has(k)) ? 1 : 0), turn = down('KeyA', 'ArrowLeft') - down('KeyD', 'ArrowRight'), pace = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'); glide.move(dt, turn, pace, { mx, mz, len, space: keys.has('Space') }); if (glide.on) vx = vz = 0; look = glide.falling && mx * fwd.x + mz * fwd.z < -0.4 ? 'front' : 'back'; lastBusy = t; } if (onLift) { lift.step(dt, vx, vz); if (len > 0) lastBusy = t; } // 케이블카: 곤돌라 안을 조금 걷는다
  const onShip = !!ship?.on; if (onShip) { ship.step(dt, t, mx * fwd.x + mz * fwd.z, mx * right.x + mz * right.z, vx, vz); if (ship.on && (ship.rim || player.onGround)) rimStep(ship, mx, mz, len, (out) => { const v = ship.moving; ship.quitDeck(); overboard(v, out); }); if (ship.spilt) { const v = ship.moving; ship.quitDeck(); glide.leap({ vx: v[0] + vx, vz: v[1] + vz, vy: player.vy, lone: 'off' }); } if (ship.helm) { vx = vz = 0; look = 'back'; if (len > 0) lastBusy = t; } } // 유람선: 운전하거나 갑판을 걷는다
  const onSea = !!sea?.on; if (onSea) { sea.step(dt, mx * fwd.x + mz * fwd.z, mx * right.x + mz * right.z, vx, vz); if (sea.post >= 0) { vx = vz = 0; look = 'back'; } if (len > 0) lastBusy = t; } // 대포배: 몰거나 갑판을 걷는다
  const freely = !afloat && !onShip && !onSea && !carried && !moves && !sitting; if (freely && dt > 0) { const r = hit.meet(vx, vz, onBike ? MASS.bike : MASS.man, bike?.on ? ELASTIC.bike : sled?.on ? ELASTIC.sled : 0); if (r) { if (onBike) ride.jolt(r[0], r[1]); vx += r[0]; vz += r[1]; } }
  const speed = Math.hypot(vx, vz);
  player.moving = !moves && !afloat && speed > 0.25;
  let flip = null; if (wade && len > 0) { const side = (mx * right.x + mz * right.z) / len; flip = side < -0.2 ? 1 : side > 0.2 ? 0 : null; look = (mx * fwd.x + mz * fwd.z) / len < -0.4 ? 'front' : 'back'; }
  if (player.moving) {
    if (!onShip && !onSea && !carried) {
    let nx = player.x + vx * dt, nz = player.z + vz * dt; if (onBike && !tower?.near() && player.onGround && ((q) => Math.hypot(q.x - player.x, q.z - player.z) < 0.15)(collide(player.x, player.z, 0.4, true))) { const n = Math.max(2, Math.ceil(speed * dt / 0.4)); let h = player; for (let i = 1; i < n; i += 1) h = collide(h.x + vx * dt / n, h.z + vz * dt / n, 0.45, true); if (Math.hypot(h.x - player.x, h.z - player.z) < speed * dt + 0.25) { nx = h.x + vx * dt / n; nz = h.z + vz * dt / n; } /* 크게 밀려나면 스르르 비켜나는 쪽에 맡긴다 */ } // 빨라도 나무를 지나치지 않게 짧게 나눠 살핀다
    const c = tower?.near() ? ooze(nx, nz, tower.walk(nx, nz, !player.onGround || !!foot?.thin), dt) : ooze(nx, nz, collide(nx, nz, 0.4, true), dt); if (foot?.b && tops.wall(c.x, c.z, player.y)) { c.x = player.x; c.z = player.z; vx = vz = 0; } // 지붕 위에서 더 높은 벽
    nx = seaClamp(c.x); nz = seaClamp(c.z);
    if (dt > 0) { const ax = vx - (nx - player.x) / dt, az = vz - (nz - player.z) / dt, u = Math.hypot(ax, az); if (u > (onBike ? 1.5 : 4) && u <= speed + 0.5) { hit.rattle(player.x + ax / u * 0.9, player.z + az / u * 0.9, ax, az); if (onBike) slam(ride, Math.max(u, (vx * ax + vz * az) / u) /* 닿는 순간이 두 장면에 나뉘어도 다가가던 빠르기로 센다 */, ax / u, az / u); } }
    const stay = tramp.hold(nx, nz); if (stay) { if (Math.abs(stay[0] - nx) > 1e-6) vx = 0; if (Math.abs(stay[1] - nz) > 1e-6) vz = 0; [nx, nz] = stay; } // 트램펄린에서 뛰는 동안은 천 위로 내려앉는다
    // 걸어서는 어디든 들어가고 깊어지면 헤엄친다. 자전거·썰매와 자동 산책은 물가에서 멈춘다
    if ((groundAt(nx, nz) > WATER_Y - 0.55 || (!onBike && !auto && !race?.on) || (bike?.on && !race?.on && player.y > WATER_Y + 1 && (foot || !player.onGround || tower?.up))) && wx.snow.push(nx, nz, vx, vz, dt)) { if (slip && dt > 0) { const ax = (nx - player.x) / dt, az = (nz - player.z) / dt; if (Math.hypot(ax - vx, az - vz) > 0.3) { const back = Math.hypot(ax - vx, az - vz) > 1.5 ? 0.3 : 0; vx = ax * 0.85 + (ax - vx) * back; vz = az * 0.85 + (az - vz) * back; } /* 빙판에서는 되튄다 */ } player.x = nx; player.z = nz; } else { vx *= 0.5; vz *= 0.5; }
    }
    const side = (vx * right.x + vz * right.z) / speed, ahead = (vx * fwd.x + vz * fwd.z) / speed;
    if (onBike) { flip = Math.abs(side) > 0.2 ? (side < 0 ? 1 : 0) : null; look = ahead < -0.25 ? 'front' : 'back'; } else if (len > 0) { flip = side < -0.2 ? 1 : (side > 0.2 ? 0 : null); look = ahead < -0.4 ? 'front' : 'back'; }
    const before = Math.floor(player.bob / Math.PI);
    if (len > 0 || !slip) player.bob += dt * (2.2 + speed * 1.15) * (slip ? 0.7 : 1);
    if (!onBike && player.onGround && Math.floor(player.bob / Math.PI) !== before) { if (slip) sound.ice('step', 0.5); else stepSound(); }
    lastBusy = t;
  }
  if (dt > 0) hit.move(dt, freely);
  // 점프·중력
  if (player.onGround) hopped = false; if (bike?.on && !player.onGround && (!hopped || player.vy < -6.5)) airAt = performance.now(); // 폴짝은 떨어지는 것으로 치지 않는다
  let ground = groundAt(player.x, player.z) + seatUp; foot = null; const loose = !afloat && !onShip && !onSea && !carried && !sitting && !onBike && !!tops && !moves, wheels = !!bike?.on && !!tops, roam = loose || wheels;
  if (roam && (!player.onGround || player.y > ground + 0.05)) { const F = below(player.x, player.z, player.y + 0.02, true); if (wheels && F.mong) { /* 자전거로는 몽실이를 밟지 않는다 */ } else if (!F.deep && F.y > ground + 0.01) { ground = F.y; foot = F; } else if (F.e) foot = F; }
  if (onGlide && !glide.on && !player.onGround) { const F = below(player.x, player.z, player.y + 0.02, true); if (!F.deep && !F.e && F.y > ground + 0.01) ground = F.y; } // 우산이 막 접힌 장면에도 지붕을 딛는다
  if (roam && !foot && !player.moving && (!player.onGround || oozing) && !tower?.near()) { const c = ooze(player.x, player.z, collide(player.x, player.z, 0.4, true), dt); oozing = Math.hypot(c.x - player.x, c.z - player.z) > 1e-3; player.x = c.x; player.z = c.z; }
  if (roam && player.onGround && !foot && !tower?.up && ground > WATER_Y - 0.3) dry = [player.x, player.z];
  if (roam && foot?.slick && player.y - ground < 0.12) { slide = Math.min(5, slide + 7 * dt); sound.scrape(slide, topSoil(foot, player.x, player.z)); const sx = player.x + foot.dx * slide * dt, sz = player.z + foot.dz * slide * dt, c = ooze(sx, sz, collide(sx, sz, 0.4, true), dt); player.x = c.x; player.z = c.z; player.onGround = false; } else slide = 0; // 가파른 지붕에서는 미끄러져 내린다
  if (afloat || (carried && !(onGlide && !glide.on))) { player.y = ground; player.vy = 0; player.onGround = true; } // 물결을 따라 함께 오르내린다
  const spring = !afloat && !onShip && !onSea && !carried && !sitting && tramp.step(dt, !onBike && keys.has('Space')); if (spring) { lastBusy = t; if (camY !== null && player.vy) camY += player.vy * dt * 0.25; } else {
  if (onShip && ship.on && !ship.rim && !ship.helm && player.vy > -1 && canLeap() && clears(player.y - ship.deck, RAIL) && ship.edge(mx, mz)) { const v = ship.moving, out = [mx, mz]; ship.quitDeck(); overboard(v, out); }
  if (glide?.falling || moves) { /* 우산이나 파쿠르가 맡는다 */ } else {
  if (keys.has('Space') && !afloat && !carried && !onBike && !onSea && !ship?.helm && player.onGround && !sitting && !wood.chopping && !wood.play.shaking && !(ship?.on && ship.rim) && !park?.hush) { player.vy = 5.4; player.onGround = false; sound.jump('up'); }
  if (wheels && keys.has('Space') && player.onGround) { const v = bike.hop(); if (v) { player.vy = v; player.onGround = false; hopped = true; } }
  player.vy -= 13 * dt;
  player.y += (player.vy + 6.5 * dt) * dt; // 앞뒤 빠르기의 평균: 주사율이 달라도 같은 높이로 뛴다
  if ((tower?.up || onShip || onSea || onBike) && player.onGround && player.vy <= 0 && player.y - ground < (onBike ? 0.6 : ship?.rim ? 1.4 : 0.3)) player.y = ground;
  if (wheels && player.y < WATER_Y - 0.1 && terrainHeight(player.x, player.z) < WATER_Y - 0.55) { bike.leave(true); toast('🚲 자전거는 가방에 챙기고 헤엄쳐요', 2600); } // 높은 데서 물로 달려 내려왔다 // 계단을 내려갈 때 발이 뜨지 않게
  if (loose && !player.onGround && player.y > ground /* 이미 닿았으면 펴지 않는다 */ && canLeap() && (opens(player.vy, player.y - Math.max(ground, WATER_Y), foot?.e || 0) || (player.vy < 0 && ship && below(player.x, player.z, player.y).ship))) glide.leap({ vx: vx + (held?.v[0] || 0), vz: vz + (held?.v[1] || 0), vy: player.vy });
  else if (loose && player.y <= ground && foot?.e && !tramp.onBed(player.x, player.z) && player.vy < -3.2) { const v = bounce(-player.vy, foot.e, keys.has('Space') ? 1 : 0); sound.boing('in', Math.min(1, -player.vy / 11)); sound.boing('out', Math.min(1, v / 11)); if (foot.mong) { mongsil.act(foot.mong, 'happy', 1.4); mongsil.emote('wow', ...mongsil.top(foot.mong), 1); } player.y = ground; player.vy = v; player.onGround = false; }
  else if (player.y <= ground) { if (!player.onGround && player.vy < -2.5) { sound.jump('down', Math.min(1.3, -player.vy / 5.4)); if (slip) sound.ice('step', 0.7); else if (!foot && groundAt(player.x, player.z) < WATER_Y) spray?.hit(player.x, player.z, { v: -player.vy, vx, vz, shallow: true, mine: true }); else if (!onBike) stepSound(); if (wheels) { const hard = cl01((-player.vy - 5.8) / 5); /* 폴짝 뛴 높이까지는 빠르기를 잃지 않는다 */ sound.thud('wheel', cl01(-player.vy / 16)); hit.shake(hard ? Math.min(9, -player.vy * 0.6) : 1.2, vx, vz); if (hard) bike.jolt(-vx * 0.35 * hard, -vz * 0.35 * hard); } if (loose) park?.land(-player.vy, vx, vz); } player.y = ground; player.vy = 0; player.onGround = true; }
  else if (player.y - ground > 0.05) player.onGround = false;
  }
  }

  grip((roam || !!park?.ride) && !glide?.on);
  // 카메라 (1·3인칭 부드럽게 전환)
  camDist += (camDistTarget - camDist) * (1 - Math.exp(-dt * (gaze.active ? 2.6 : sitting ? 1.2 : 5)));
  if (gaze.active && gaze.since < 3.2 && t - lastLook > 0.4) player.pitch += (0.8 - player.pitch) * (1 - Math.exp(-dt * 2.1 * smoothstep(0.2, 1.4, gaze.since)));
  if (rising > 0) { rising -= dt; if (t - lastLook > 0.4) player.pitch += (-0.1 - player.pitch) * (1 - Math.exp(-dt * 3.4)); player.pitch = Math.min(1.25, player.pitch); }
  if (sitting && !gaze.active && !fishing.active && !CALM && t - lastLook > 4) player.yaw += dt * 0.022; // 앉아 있으면 풍경이 천천히 흐른다
  const turn = 1 - Math.exp(-dt * 16);
  camYaw += (player.yaw - camYaw) * turn; camPitch += (player.pitch - camPitch) * turn;
  const wantY = dip?.on ? Math.max(player.y + EYE + dip.LIFT, WATER_Y + 0.2) : player.y + (gaze.active ? gaze.EYE : sitting || afloat ? 1.05 : EYE) + (ship?.helm && view === 'third' ? 1.5 : 0);
  camY = camY === null || Math.abs(wantY - camY) > 6 ? wantY : camY + (wantY - camY) * (1 - Math.exp(-dt * (gaze.active || rising > 0 ? 3 : 9)));
  const anchorY = camY + camDist * 0.08;
  camera.rotation.set(camPitch, camYaw, 0);
  const fx = -Math.sin(camYaw) * Math.cos(camPitch), fy = Math.sin(camPitch), fz = -Math.cos(camYaw) * Math.cos(camPitch);
  let cd = camDist; if (cd > 0.6) { const k1 = house.clip(player.x, anchorY, player.z, player.x - fx * cd, anchorY - fy * cd, player.z - fz * cd), k2 = tower ? tower.clip(player.x, anchorY, player.z, player.x - fx * cd, anchorY - fy * cd, player.z - fz * cd) : 1, k3 = manor ? manor.clip(player.x, anchorY, player.z, player.x - fx * cd, anchorY - fy * cd, player.z - fz * cd) : 1, k = Math.min(k1, k2, k3, tents.clip(player.x, anchorY, player.z, player.x - fx * cd, anchorY - fy * cd, player.z - fz * cd), maze ? maze.clip(cd) : 1, tops ? tops.clip(player.x, anchorY, player.z, player.x - fx * cd, anchorY - fy * cd, player.z - fz * cd) : 1); camHold = k < camHold ? k : camHold + (k - camHold) * (1 - Math.exp(-dt * 4)); cd *= camHold; } // 집 벽 속으로 들어가지 않게 당긴다
  let cx = player.x - fx * cd, cy = anchorY - fy * cd, cz = player.z - fz * cd;
  const camGround = Math.max(terrainHeight(cx, cz), WATER_Y) + (gaze.active || rising > 0 ? 0.3 : 0.5); // 물속으로 내려가지 않는다
  if (cy < camGround) cy = camGround;
  if (quake > 0.002) { quake *= Math.exp(-dt * 6); cx += (Math.random() - 0.5) * quake; cy += Math.random() * quake * 0.7; }
  const rd = wood.play.offset, rk = camDist > 1.4 ? 0.28 : 1; if (rd) { cx -= Math.sin(camYaw) * rd.f * rk; cz -= Math.cos(camYaw) * rd.f * rk; cy += rd.y * rk; }
  { const q = hit.swing(); if (q) { cx += q.x; cy += q.y; cz += q.z; camera.rotation.x += q.pitch; camera.rotation.z += q.roll; } } // 부딪침: 세기에 맞춰 쏠렸다 잦아든다
  const jt = sea?.on ? sea.sway : null; if (jt) { cx += jt.x; cy += jt.y; cz += jt.z; camera.rotation.x += jt.pitch; camera.rotation.z += jt.roll; } // 해상전투: 발포 반동과 피격 진동
  camera.position.set(cx, cy, cz);
  shared.uCam.value = Math.hypot(cx - player.x, cz - player.z);
  if (cinema) { cinema.shoot(vx, vz); shared.uCam.value = 0; if (cinema.face.look) look = cinema.face.look; if (cinema.face.flip !== undefined) flip = cinema.face.flip; }

  // 플레이어 그림(1인칭에서는 숨김)
  const show = cd > 1.4 && !cinema?.hide;
  const bobY = ride ? ride.lift : player.moving && player.onGround && !(slip && !len) ? Math.abs(Math.sin(player.bob)) * 0.07 : 0;
  dummy.position.set(player.x, player.y + bobY + (dip?.show()?.lift || 0), player.z); if (rd) { dummy.position.x -= Math.sin(camYaw) * rd.f; dummy.position.z -= Math.cos(camYaw) * rd.f; dummy.position.y += rd.y; }
  const breathe = 1 + Math.sin(t * 1.7) * (player.moving ? 0 : 0.008);
  const ps = show ? 2.1 * breathe : 0.0001;
  dummy.scale.set(ps * (128 / 192), ps, ps);
  dummy.updateMatrix();
  playerMesh.setMatrixAt(0, dummy.matrix);
  playerMesh.instanceMatrix.needsUpdate = true;
  if (flip !== null) playerMat.uniforms.uFlip.value = flip;
  const act = (!dip?.on && hit.show()) || dip?.show() || park?.show(dt, !!(foot?.thin && player.onGround) || !!air?.rim || !!ship?.rim, playerMat.uniforms.uFlip.value ? -1 : 1), plain = !act?.kind || sitting || afloat || !!ride || (glide?.on && act.kind !== 'roll'); playerMat.uniforms.uTurn.value = plain ? 0 : act.turn;
  if (show && act && (act.squash > 0.001)) { dummy.scale.set(ps * (128 / 192) * (1 + act.squash * 0.5), ps * (1 - act.squash), ps); dummy.updateMatrix(); playerMesh.setMatrixAt(0, dummy.matrix); }
  playerMat.uniforms.uMap.value = !plain ? moveLook(look === 'front' && ['arms', 'swim', 'float'].includes(act.kind) ? `${act.kind}f` : act.kind) : sitting || afloat || sled?.on || (glide?.on && !glide.falling && glide.step !== 'run') ? playerLook.sit : playerLook[look];
  const under = glide?.on ? glide.under : ground - seatUp; layFlat(player.x, player.z, show && !afloat && !ride && under > WATER_Y ? (glide?.on ? 1.1 : 0.62) : 0.0001, under); /* 하늘에서는 아래 땅에 그림자가 져서 높이를 가늠할 수 있다 */ playerShade.setMatrixAt(0, dummy.matrix); playerShade.instanceMatrix.needsUpdate = true;
}
//  고스트모드: 내 모습 없이 카메라만 날아다닌다
function ghostStep(dt, t) {
  if (spook.step(dt)) lastBusy = t; vx = vz = 0; const turn = 1 - Math.exp(-dt * 16); camYaw += (player.yaw - camYaw) * turn; camPitch += (player.pitch - camPitch) * turn; camY = null;
  camera.rotation.set(camPitch, camYaw, 0); camera.position.set(player.x, player.y + EYE, player.z); shared.uCam.value = 0;
  dummy.scale.setScalar(0.0001); dummy.updateMatrix(); for (const m of [playerMesh, playerShade]) { m.setMatrixAt(0, dummy.matrix); m.instanceMatrix.needsUpdate = true; }
}
/** 고스트모드 켜기·끄기(U, 관리 창). 탈것이나 하던 일이 있으면 먼저 마치게 한다 */
function haunt() {
  if (!net?.keep) { if (net) toast('고스트모드는 운영자만 쓸 수 있어요'); return; }
  if (!spook.on && (tent.inside || boat?.aboard || ship?.on || air?.on || lift?.on || sea?.on || glide?.on || rider() || fishing.active || wood.busy || house.busy || road.busy || wx.snow.busy || toys.busy || song.on || race?.on || sea?.on)) { toast('밖으로 나와 하던 일을 마치고 탈것에서 내린 뒤에 켤 수 있어요', 4200); return; }
  if (sitting) setSitting(false); if (menu) closeMenu(); net.haunt();
}
//  텐트 안: 바깥 카메라는 창밖을 내다보는 자리에 두어, 창에 비칠 세계가 계속 살아 움직이게 한다.
function indoorStep(dt, t) {
  const down = (...c) => (c.some((x) => keys.has(x)) ? 1 : 0);
  tent.step(dt, t, down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'), down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'));
  camera.position.copy(tent.aimOut().position); camYaw = player.yaw = house.rooms.inside ? house.rooms.dir : tent.pos.dir; shared.uCam.value = 0;
  dummy.scale.setScalar(0.0001); dummy.updateMatrix(); for (const m of [playerMesh, playerShade]) { m.setMatrixAt(0, dummy.matrix); m.instanceMatrix.needsUpdate = true; }
}
//  불빛은 하나뿐이라, 켜진 불 가운데 가장 가까운 곳으로 옮겨 다닌다(옮길 때는 어두워졌다가 밝아진다)
let lightK = 1, lightAt = FIRE, fireK = 1;
function lightUp(dt) {
  let best = FIRE, bd = Math.hypot(player.x - FIRE.x, player.z - FIRE.z); for (const q of wood.S.things) if (q.k === 'lamp' || wood.lit(q)) { const d = Math.hypot(player.x - q.x, player.z - q.z) + (q === lightAt ? -1 : 0); if (d < bd) { bd = d; best = q; } }
  for (const q of house.lights()) { const d = Math.hypot(player.x - q.x, player.z - q.z) + (q === lightAt ? -1 : 0); if (d < bd) { bd = d; best = q; } }
  if (best !== lightAt) { lightK -= dt * 3; if (lightK <= 0) { lightAt = best; fireLight.position.set(best.x, best.y + 2.4, best.z); } } else lightK = Math.min(best.k === 'lamp' ? 0.7 : 1, Math.max(0, lightK) + dt * 2);
}
function step(dt) {
  if (cinema?.still) return; const t = clock.elapsedTime; cinema?.before(dt);
  shared.uTime.value = t;
  const dayAmt = updateDay(dt, keys.has('KeyN')); { const far = net && net.days !== null; clouds ||= createClouds({ scene, sky: sky.u, seeded: mulberry32, quality: () => settings.quality }); clouds.update(dt, far ? net.days * DAY_SECONDS : sky.u.uDrift.value, gaze.active && nightAmt > 0.6 ? 0 : Math.min(1, (0.72 - 0.22 * nightAmt) + (wx?.gloom || 0) * 0.5), far); } // 누워서 별을 볼 때는 구름이 비켜 준다

  sharpen();
  if (tent.inside) indoorStep(dt, t); else if (spook?.on) ghostStep(dt, t); else outdoorStep(dt, t);

  // 살아 있는 것들과 불빛
  senseAround(t);
  dryStep(dt);
  petals.update(t, near.blossom * 0.95 * (0.45 + 0.55 * dayAmt) * dryAir() * lowK(), dt);
  motes.update(t, 0.5 * dayAmt * dryAir() * (1 - wx.snow.cover) * lowK(), dt);
  garden.update(t, dt, 1 - dayAmt);
  updateButterflies(t, dt, dayAmt * dryAir() * (1 - wx.snow.cover));
  const flick = CALM ? 1 : 0.9 + 0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 12.7 + 1);
  { const fx = camera.position.x - FIRE.x, fz = camera.position.z - FIRE.z, fd = Math.hypot(fx, fz) || 1; dummy.position.set(FIRE.x + fx / fd * 0.12, FIRE.y + 0.06, FIRE.z + fz / fd * 0.12); } { const k = FIRE.out ? 0.0001 : 1 - 0.55 * (FIRE.damp || 0); fireK += (k - fireK) * (1 - Math.exp(-dt * 5)); } dummy.scale.set(0.74 * fireK, 1.0 * flick * fireK, 1); dummy.updateMatrix(); flame.setMatrixAt(0, dummy.matrix); flame.instanceMatrix.needsUpdate = true;
  const dim = 1 - dayAmt; lightUp(dt); fireLight.intensity = 7 * dim * flick * lightK * (lightAt === FIRE ? fireK : 1); glowMat.opacity = 0.55 * dim * flick;
  { // 불빛 번짐은 카메라 쪽으로 조금 당겨, 등불 그림에 잘리지 않게 한다
    const gp = glowGeo.attributes.position;
    glowBase.forEach(([x, y, z, lamp], i) => {
      const rx = Math.cos(camYaw) * lamp, rz = -Math.sin(camYaw) * lamp, dx = camera.position.x - x, dz = camera.position.z - z, d = Math.hypot(dx, dz) || 1;
      gp.setXYZ(i, x + rx + dx / d * 0.9, y, z + rz + dz / d * 0.9);
    });
    gp.needsUpdate = true;
  }
  shadeMat.opacity = 0.17 + 0.15 * dayAmt;
  sound.update({ night: nightAmt, shore: near.shore, trees: near.trees, fire: house.rooms.inside ? house.rooms.fire : near.fire * (tent.inside ? 0.6 : 1), t, lake: near.lake, low: lowK(), cold: tent.inside ? 0 : coldAt(player.x, player.z), bloom: tent.inside ? 0 : Math.max(0, 1 - Math.hypot(player.x - GARDEN.x, player.z - GARDEN.z) / 18) });
  if ((boat.ride || ship.on) && fishing.active && Math.hypot(fishing.state.x - player.x, fishing.state.z - player.z) > 10) { setSitting(false); toast('배가 멀어져서 낚싯대를 거뒀어요'); }
  isleStep(dt, t); fishing.update(t, dt); gaze.update(t, dt); cook.update(t, dt); craft.update(t, dt); wood.update(t, dt); house.update(t, dt); tower.update(t); spray.update(dt); wet.update(dt); playerMat.uniforms.uDamp.value = wet.me.w; manor.update(shared.uTint.value); maze.update(t, camera, shared.uTint.value); tramp.update(dt); xmas?.update(dt); stamps.update(dt, t); race.update(dt, t); sea.update(dt, t); marks.update(t); if (net?.state === 'on' && house.rooms.home?.fixed && !house.rooms.busy && !net.can('manor')) { house.rooms.leave(); toast('대저택 문이 닫힐 시간이에요. 밖으로 나왔어요', 4000); } boat.update(t, dt); bike.update(t, dt); sled.update(t, dt); snowplay.update(t, dt); sights.update(dt, t); ship.update(t, dt); seaway.update(dt, t, ship); air.update(t, dt); lift.update(t, dt); glide.update(t, dt); pads.update(t); buoys.update(t); wx.update(t, dt); ice.update(t, dt, wx.snow.raw, wx.S.phase !== 'snow' && wx.S.phase !== 'white'); diary.update(t, dt); toys.update(t, dt); seek.update(t, dt); song.update(t, dt); road.update(dt); rare.update(t); net?.update(t, dt, { vx: dip?.on ? dip.v[0] : vx, vz: dip?.on ? dip.v[1] : vz, sit: sitting, inside: !!tent.inside, afloat: !!boat.aboard, room: house.rooms.self(), pose: dip?.on ? (dip.going ? POSE.swim : POSE.float) : house.rooms.doing === 'bed' ? POSE.bed : gaze.active ? POSE.lie : cook.active ? POSE.cook : craft.active ? POSE.craft : song.on ? POSE.play : seek.counting ? POSE.seek : wood.chopping ? POSE.chop : wx.snow.busy ? POSE.roll : !glide.on || glide.step === '' ? POSE[{ roll: 'tumble', arms: 'arms' }[hit?.pose] || { climb: 'hang', vault: 'vault', roll: 'tumble', kick: 'arms' }[park?.mode] || ((foot?.thin && player.onGround) || air?.rim || ship?.rim ? 'arms' : '')] || 0 : 0 });
  if (sitting && wx.amount > 0.5 && !gaze.active && t > restAt) { restAt = t + 24; toast(['빗소리를 들으며 쉬어요', '잎사귀 우산에 빗방울이 톡톡', '풀 냄새가 진해졌어요'][Math.floor(Math.random() * 3)], 5200); }
  if (sitting && !gaze.active && t > restAt && (!fishing.active || fishing.state.phase === 'wait')) { restAt = t + 24; const list = REST[dayKey()].filter((q) => dryAir() > 0.9 || !/반딧불|별이/.test(q)); toast(list[Math.floor(Math.random() * list.length)], 5200); }

  // 반딧불
  const fp = flyGeo.attributes.position;
  if (flyMat.opacity > 0.01) {
    let w = 0;
    for (const cl of flyClusters) {
      const dx = cl.x - player.x, dz = cl.z - player.z;
      if (dx * dx + dz * dz > FLY_RANGE * FLY_RANGE) continue;
      for (let i = cl.start; i < cl.start + cl.count; i += 1) {
        const f = flySeed[i];
        const a = t * f.speed + f.phase;
        fp.setXYZ(w, f.x + Math.cos(a) * f.radius, f.ground + f.lift + Math.sin(a * 1.7) * 0.5, f.z + Math.sin(a * 0.9) * f.radius);
        w += 1;
      }
    }
    flyGeo.setDrawRange(0, w);
    fp.needsUpdate = true;
  } else flyGeo.setDrawRange(0, 0);

  // 다시 자라기
  const now = performance.now();
  for (const p of pickups) if (p.takenAt && now - p.takenAt > RESPAWN_MS) { p.takenAt = 0; setPickupVisible(p, true); }

  // HUD
  tent.update(dt);
  if (menu && (!locked || bot.on || !menu.ok())) closeMenu();
  focus = locked && !spook?.on && !bot.on && !onStage() && !wood.busy && !house.busy && !toys.busy && !wx.snow.busy && !road.busy && !song.on && !sitting && !tent.inside && !fishing.active ? targets()[0] || null : null;
  const promptEl = $('prompt'), text = !locked || spook?.on || bot.on || menu || mapOpen || onStage() ? null : song.on ? '' : road.busy ? road.prompt() : wx.snow.busy ? wx.snow.prompt() : toys.aiming ? 'E · 초록 자리에서 휙!  ·  X 그만두기' : wood.busy ? wood.prompt() : house.busy ? house.prompt() : tent.inside ? tent.prompt() : fishing.active ? fishing.prompt(t) : gaze.active ? (gaze.canWish ? 'E · 🌠 소원 빌기' : null) : sitting ? (wood.play.ride ? 'E · 발 구르기  ·  걸으면 내려요' : null) : focus?.label;
  if (text) setText(promptEl, text); setDisplay(promptEl, text ? 'block' : 'none'); placeMenu();
  setDisplay($('cross'), view === 'first' && locked && !tent.inside && !gaze.active ? 'block' : 'none');
  if (mapOpen && (mapAt < 0 || t - mapAt > 0.032)) { mapAt = t; drawMap(t); }
  mongsil.update(t, dt, tent.inside); placePal();
  placeBubble(t);
  setText($('status'), wx.snow.amount > 0.3 || wx.snow.cover > 0.6 ? `${wx.snow.amount > 0.3 ? '❄️ 눈 오는' : '⛄ 눈 쌓인'} ${dayName().split(' ').slice(1).join(' ')}` : wx.amount > 0.3 ? `🌧️ 비 오는 ${dayName().split(' ').slice(1).join(' ')}` : wx.bow > 0.4 ? `🌈 ${dayName().split(' ').slice(1).join(' ')}` : dayName());
  document.body.classList.toggle('quiet', t - lastBusy > 8 || sitting);
  const how = driveKeys(), hint = $('hint'), html = how ? how.map(([k, w]) => `<span><kbd>${k}</kbd> ${w}</span>`).join('') : ''; if (hint.dataset.how !== html) { hint.dataset.how = html; if (how) hint.innerHTML = html; else hint.textContent = HINT; hint.classList.toggle('drive', !!how); }
  hint.classList.toggle('gone', !how && (t > hintUntil || sitting));
}

// ───────── 야생 몽실이 ─────────
const highSpot = (() => { let best = { x: 0, z: 0 }, top = -99; for (let x = -280; x <= 280; x += 5) for (let z = -280; z <= 280; z += 5) { const h = baseHeight(x, z); if (h > top) { top = h; best = { x, z }; } } return best; })();
let nameFor = null, nameWas = false;
const inland = (p, u) => ({ x: p.x - p.dx * u, z: p.z - p.dz * u });
const mongsil = createMongsil({
  scene, player, quad, flat, shadeMat, layFlat, dummy, makeTexture, billboardMaterial, collide, groundAt, sound, toast, calm: CALM, waterY: WATER_Y,
  get homes() { return { c1: { x: 9, z: 17 }, c2: { x: 70, z: -190 }, p1: { x: bloomSpot.x + 7, z: bloomSpot.z - 5 }, p2: { x: bloomSpot.x - 34, z: bloomSpot.z + 16 }, m1: inland(piers[0], 7), m2: inland(piers[3], 8), l1: highSpot, l2: inland(piers[2], 10) }; },
  talking: () => menu?.m, gaze: () => gaze.active && gaze.home, camYaw: () => (cinema?.on ? cinema.yaw : camYaw), sitting: () => sitting, fishing: () => fishing.active, speed: () => (tent.inside ? 0 : Math.hypot(vx, vz)), hour: () => dayT * 24, now: () => clock.elapsedTime,
  count: countOf, take: takeOne, garden: GARDEN, blooms: () => garden.blooms,
  boat: () => (sea?.on ? sea.palSeat() : glide?.on ? glide.basket() : held ? ((a) => { const x = player.x + Math.cos(a) * 0.65, z = player.z - Math.sin(a) * 0.65, y = tops.at(held.b, x, z); return { x, z, y: y > player.y - 2 ? y : player.y }; })(player.yaw) : lift?.on ? lift.palSeat() : air?.on ? air.palSeat() : ship?.on ? ship.palSeat() : boat?.aboard ? boat.palSeat() : rider()?.basket() || null),
  gift(type, name) { if (!addToBag(type)) return false; if (!SEEDS[type]) { journal[type] = (journal[type] || 0) + 1; saveJournal(); } toast(`${name}의 선물 — ${GOODS[type].icon} ${GOODS[type].name}${SEEDS[type] ? ' · 꽃밭에 심어 봐요' : ''}`, 3200); return true; },
  hiding: (...a) => seek?.hiding(...a), seeking: () => seek?.who, hearing: (...a) => song?.hearing(...a),
  onFriend(id) { if (!bot.on) setTimeout(() => { if (locked && !tent.inside) askName(id); }, 1500); },
});
function askName(id) {
  nameFor = id; nameWas = locked; const m = mongsil.byId(id); $('namePic').src = mongsil.pose(m.color, 'happy')?.url || ''; $('nameInput').value = mongsil.nameOf(m); journalOpen = bagOpen = mapOpen = false; unlock(); setOverlay(); $('nameInput').focus(); $('nameInput').select();
}
function doneName(keep) { if (!nameFor) return; const v = $('nameInput').value.trim(); if (keep) { mongsil.rename(nameFor, v); toast(`${mongsil.nameOf(mongsil.byId(nameFor))}, 잘 부탁해`); sound.mong('happy'); } nameFor = null; $('nameInput').blur(); setOverlay(); relock(); }
$('nameForm').addEventListener('submit', (e) => { e.preventDefault(); doneName(true); });
$('naming').addEventListener('click', (e) => { if (e.target === $('naming')) doneName(false); });
const palV = new THREE.Vector3();
function placePal() {
  const el = $('pal'), m = focus?.m, on = !!m && !menu && !mapOpen && (!mongsil.isPal(m) || Math.hypot(vx, vz) < 0.3); el.classList.toggle('on', on); if (!on) return;
  palV.set(...mongsil.head(m)).project(camera); el.style.left = `${Math.min(84, Math.max(16, (palV.x + 1) * 50))}%`; el.style.top = `${Math.max(16, (1 - palV.y) * 50)}%`;
  setText($('palName'), mongsil.nameOf(m)); setText($('palHearts'), mongsil.hearts(m));
}

// ───────── 통합 상호작용(E) ─────────
//  바라보는 대상을 하나 고른다. 할 일이 하나면 바로 하고, 둘 이상이면 대상 곁에 선택지를 띄운다.
let menu = null, focus = null; // menu: { title, note, opts: [[그림, 글, 할 일]], sel, at, ok, m, host, sticky }
const run = (fn) => { lastBusy = clock.elapsedTime; fn(); };
const mongOpts = (m) => { const nap = mongsil.asleep(m), s = nap ? null : mongsil.snack(), f = nap ? null : mongsil.posy(m); return [['💗', nap ? '살살 쓰다듬기' : '쓰다듬기', () => mongsil.pet(m)], s && [GOODS[s].icon, `${GOODS[s].name} 나눠 주기`, () => mongsil.feed(m)], f && [GOODS[f].icon, `${GOODS[f].name} 건네기`, () => mongsil.giveFlower(m)], mongsil.friend(m) && (mongsil.isPal(m) ? ['🌿', '여기서 쉬고 있기', () => mongsil.walkWith(m)] : ['🐾', '함께 걷기', () => mongsil.walkWith(m)]), mongsil.friend(m) && !nap && !tent.inside && !sitting && !seek.on && ['🙈', '숨바꼭질 하기', () => seek.start(m)], !nap && mongsil.hatOpt(m)].filter(Boolean); };
/** 내가 몰고 있는 탈것의 조작법 [키, 하는 일]. 손님으로 탔거나 노를 놓고 쉴 때는 없다 */
function driveKeys() {
  if (bot.on) return null; if (sea?.on) return sea.help(); if (spook?.on) return spook.HELP; if (dip?.on) return [['WASD', '헤엄'], ['Shift', '빠르게'], ['Space', '솟기'], ...(dip.sea ? [['E', glide.calling ? '구조대 돌려보내기' : '구조대 부르기']] : [])];
  if (glide?.on) return glide.falling ? [['WASD', '움직이기'], ['Space', '누르는 동안 우산 접기'], ...(bike?.has ? [['E', '자전거 타기']] : [])] : glide.step === 'run' ? [['W', '달려서 뛰어내리기'], ['A D', '방향'], ['X', '날개 접기']] : glide.sos ? [['마우스', '둘러보기']] : [['A D', '돌기'], ['W', '빠르게'], ['S', '천천히'], ['Space', '뛰어내리기']];
  if (ship?.helm) return ship.auto ? [['WASD', '직접 운전'], ['1~4', '최대 속도'], ['E', '자동항해 멈추기']] : [['W', '앞으로'], ['S', '멈춤 · 뒤로'], ['A D', '방향'], ['Shift', '빠르게'], ['1~4', '최대 속도'], ['E', '자동항해 · 운전대 놓기']];
  if (air?.helm) return [['WASD', '이동'], ['Space', '위로'], ['Shift', '아래로'], ['1~4', '최대 속도'], ['E', '조종간 놓기 · 내리기']];
  if (bike?.on) return [['WASD', '달리기'], ['Shift', '빠르게'], ['Space', '폴짝'], ['R', '따르릉'], ['X', '내리기']];
  if (sled?.on) return [['W', '밀기'], ['A D', '방향'], ['S', '멈추기'], ...(season.xmas ? [['Space', '방울']] : []), ['X', '내리기']];
  if (boat?.aboard && !boat.ride && !sitting && !fishing.active) return [['WASD', '노 젓기'], ['Shift', '빠르게'], ['E', '멈추면 내리기 · 낚시']];
  return null;
}
/** 둘레의 대상을 바라보는 방향과 가까운 순으로 */
function targets() {
  if (sea?.on) return [{ key: 'sea', name: '💦 해상전투', ...sea.target(), at: beMe, ok: () => sea.on, x: player.x, z: player.z, score: 0 }];
  if (glide?.on) { const m = mongsil.pal; return [{ key: 'glide', name: glide.falling ? '☂️ 잎사귀 우산' : '🪂 패러글라이딩', label: glide.sos ? (glide.aboard ? '🛟 구조대와 물가로 가고 있어요' : '🛟 구조대가 오고 있어요') : null, menu: () => ({ title: '🪂 패러글라이딩', note: glide.note(), opts: [...(glide.step === 'fly' ? [['☂️', '날개 놓고 뛰어내리기', () => glide.bail()]] : leapOpts()), ...(m ? [['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]] : [['🌿', '풍경 보기', () => {}]])] }), at: beMe, ok: () => glide.on, x: player.x, z: player.z, score: 0 }]; }
  if (boat.ride) { const n = net?.folk.get(boat.ride.id)?.name || ''; return [{ key: 'boat', name: '🛶 나무배', label: Math.abs(boat.speed) < 0.8 ? 'E · 🛶 내리기 · 낚시' : null, menu: () => ({ title: '🛶 나무배', note: `${n} 님의 배`, opts: [['🐾', '물가에 내리기', () => boat.leave()], ...(fishing.near(clock.elapsedTime) ? [FISHING] : []), ...(wetSpot() ? [SCOOP] : []), ...(mongsil.pal ? [['💗', `${mongsil.nameOf(mongsil.pal)} 쓰다듬기`, () => mongsil.pet(mongsil.pal)]] : [])] }), at: beMe, ok: () => !!boat.ride, x: player.x, z: player.z, score: 0 }]; }
  if (boat.aboard) return [{ key: 'boat', name: '🛶 나무배', label: Math.abs(boat.speed) < 0.8 ? 'E · 🛶 내리기 · 낚시 · 쉬기' : null, menu: () => { const m = mongsil.pal; return { title: '🛶 나무배', note: '', opts: [['🐾', '물가에 내리기', () => boat.leave()], ...(fishing.near(clock.elapsedTime) ? [FISHING] : []), ...(wetSpot() ? [SCOOP] : []), ['🌿', '노를 놓고 쉬기', () => setSitting(true)], boat.DECO, ...(boat.guest >= 0 ? [['🙋', '옆자리 손님 내려 주기', () => boat.crew.drop()]] : []), ...(m ? [['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]] : [])] }; }, at: beMe, ok: () => boat.aboard, x: player.x, z: player.z, score: 0 }];
  if (ship.on) return [{ key: 'ship', name: '🚢 유람선', label: ship.helm ? (ship.auto ? 'E · 🛑 자동항해 멈추기' : Math.abs(ship.speed) < 0.8 ? 'E · 🧭 자동항해 · 운전대 놓기' : null) : ship.S.by < 0 && may('ship', true) ? 'E · ☸️ 운전하기 · 내리기' : Math.abs(ship.speed) < 0.8 ? 'E · 🚢 내리기 · 쉬기' : null, menu: () => { const m = mongsil.pal, slow = Math.abs(ship.speed) < 0.8; return { title: '🚢 유람선', note: '', opts: [...ship.deckOpts(), ...ship.exits(), ...(ship.helm ? [] : [...(slow && fishing.near(clock.elapsedTime) ? [FISHING] : []), ...(slow ? [SCOOP] : []), ['🌿', '앉아서 풍경 보기', () => setSitting(true)], ...(m ? [['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]] : [])])] }; }, at: beMe, ok: () => ship.on, x: player.x, z: player.z, score: 0 }];
  if (lift.on) return [{ key: 'lift', name: '🚡 케이블카', label: lift.label(), menu: () => lift.menu(), at: beMe, ok: () => lift.on, x: player.x, z: player.z, score: 0 }];
  if (air.on) return [{ key: 'air', name: '🎈 열기구', label: air.label(), menu: () => air.menu(), at: beMe, ok: () => air.on, x: player.x, z: player.z, score: 0 }];
  if (bike.on && race.inWait()) return [{ key: 'race', name: '🏁 자전거 경주', label: 'E · 🏁 바로 출발 · 그만두기', menu: () => ({ title: '🏁 자전거 경주', note: '', opts: [['🏁', '바로 출발하기', race.go], ['🍃', '그만두기', race.quit]] }), at: beMe, ok: () => race.inWait(), x: player.x, z: player.z, score: 0 }];
  if (bike.on && !race.on && race.close() && Math.abs(bike.speed) < 3) return [{ key: 'race', name: '🏁 자전거 경주', label: 'E · 🏁 자전거 경주', menu: race.menu, at: beMe, ok: () => race.close() && !race.on, x: player.x, z: player.z, score: 0 }];
  if (bike.on && race.st === 'ready') return [];
  if (bike.on) { const near = Math.abs(bike.speed) < 3 && nearestPickup(), w = near && canHold(near.type) && near, q = w && GOODS[w.type]; return w ? [{ key: w, name: q.name, label: `E · ${q.icon} ${q.name} 줍기`, menu: () => ({ quick: tryPickup, opts: [] }), x: w.x, z: w.z, score: 0 }] : [{ key: 'bike', name: '🚲 자전거', label: Math.abs(bike.speed) < 0.8 ? 'E · 🚲 내리기' : null, menu: () => ({ quick: () => bike.leave(), opts: [] }), at: beMe, ok: () => bike.on, x: player.x, z: player.z, score: 0 }]; }
  if (sled.on) return [{ key: 'sled', name: '🛷 썰매', label: Math.abs(sled.speed) < 0.8 ? 'E · 🛷 내리기' : null, menu: () => ({ quick: () => sled.leave(), opts: [] }), at: beMe, ok: () => sled.on, x: player.x, z: player.z, score: 0 }];
  if (tower.up) return []; // 등대 위에서는 아래쪽 물건에 손이 닿지 않는다
  const list = [], fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), add = (o, x, z, bias = 0) => { const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz) || 0.01; list.push({ ...o, x, z, score: d + bias + 2.2 * (1 - (d < 0.6 ? 1 : (dx * fx + dz * fz) / d)) - (focus && focus.key === o.key ? 0.3 : 0) }); };
  if (held && player.onGround && !bike.on) add({ key: 'atop', name: held.b.ride ? '🚡 곤돌라 지붕' : '🎈 풍선 위', label: held.b.ride ? 'E · 🚡 안으로 들어가기 · 뛰어내리기' : 'E · 🎈 바구니로 내려가기 · 뛰어내리기', menu: atopMenu, at: beMe, ok: () => !!held }, player.x + fx, player.z + fz, -6);
  const m = mongsil.hot; if (m) add({ key: m.id, m, name: mongsil.nameOf(m), label: null, menu: () => { const opts = mongOpts(m); return { title: mongsil.nameOf(m), note: mongsil.hearts(m), opts, quick: opts.length === 1 && opts[0][2] }; }, at: () => mongsil.head(m), ok: () => Math.hypot(m.x - player.x, m.z - player.z) < 4 }, m.x, m.z, 0.3);
  const p = garden.at(); if (p) { const q = garden.menu(p); add({ key: `plot${p.i}`, name: q.title, label: `${q.opts.length || q.quick && !q.note ? 'E · ' : ''}${q.title}${q.note ? `  ·  ${q.note}` : ''}`, menu: () => garden.menu(p), at: () => [p.x, p.y + 0.9, p.z], ok: () => Math.hypot(p.x - player.x, p.z - player.z) < 2.4 }, p.x, p.z, -0.5); }
  for (const { x, z, bias, ...o } of [...wood.list(), ...house.list()]) add(o, x, z, bias);
  if (xmas?.near()) add({ key: 'xmas', name: '🎄 모두의 트리', label: 'E · 🎄 장식 걸기', menu: () => xmas.menu(), at: () => [xmas.site[0], player.y + 1.6, xmas.site[1]], ok: () => xmas.near() }, player.x + fx * 1.6, player.z + fz * 1.6, 0.4); { const q = xmas?.closeBox(); if (q) add({ key: `gift${q.i}`, name: '🎁 오늘의 선물', label: 'E · 🎁 선물 상자 열기', menu: () => ({ quick: () => xmas.unwrap(q), opts: [] }) }, q.x, q.z, -0.6); }
  if (manor.atDoor()) add({ key: 'manor', name: '🏰 관리자 대저택', label: 'E · 🏰 관리자 대저택에 들어가기', menu: () => ({ quick: () => { if (may('manor', true)) house.rooms.enter(manor.home); else { sound.wood?.('nut'); toast('문이 잠겨 있어요. 관리자가 열어 준 사람만 들어갈 수 있어요', 4200); } }, opts: [] }) }, manor.x, manor.z + manor.half[1], -1.6);
  if (!tent.busy && tent.nearDoor()) add({ key: 'tent', name: '⛺ 텐트', label: 'E · ⛺ 텐트에 들어가기', menu: () => ({ quick: () => tent.enter(), opts: [] }) }, tent.pos.x, tent.pos.z, -1.6);
  if (!sitting && Math.hypot(player.x - VOLC.spa.x, player.z - VOLC.spa.z) < VOLC.spa.r + 1.8) add({ key: 'spa', name: '♨️ 온천', label: 'E · ♨️ 온천에 몸 담그기', menu: () => ({ quick: bathe, opts: [] }), at: () => [VOLC.spa.x, VOLC.spa.y + 1.1, VOLC.spa.z] }, VOLC.spa.x, VOLC.spa.z, -2.2);
  { const s = sitting ? null : stamps.close(); if (s) { const done = stamps.has(s.id); add({ key: `stamp${s.i}`, name: `💮 ${s.name} 도장`, label: !sitting && net && stamps.crowd(s) ? `E · 💮 ${s.name} 도장` : done ? 'E · 📖 도장첩 보기' : `E · 💮 ${s.name} 도장 찍기`, menu: () => { const n = net ? stamps.crowd(s) : 0; return n ? { title: `💮 ${s.name} 도장`, note: '', opts: [['👥', `곁의 ${n}명과 함께 찍기`, () => stamps.gather(s)], done ? ['📖', '도장첩 보기', () => stamps.press(s)] : ['💮', '혼자 찍기', () => stamps.press(s)]] } : { quick: () => stamps.press(s), opts: [] }; }, at: () => [s.x, s.y + 1.3, s.z], ok: () => stamps.close() === s }, s.x, s.z, done ? 0.9 : -0.9); } }
  if (!sitting && sea.close()) add({ key: 'sea', name: '💦 해상전투', label: sea.st === 'join' && sea.card.l.some((q) => q[0] === bus.id) ? (sea.card.host === bus.id ? 'E · 💦 전투 시작 · 팀 바꾸기' : 'E · 💦 방장을 기다려요') : 'E · 💦 해상전투', menu: sea.menu, at: () => [sea.at.x, player.y + 1.6, sea.at.z], ok: () => sea.close() }, player.x + fx * 2, player.z + fz * 2, 1.4);
  if (!sitting && !race.on && race.close()) add({ key: 'race', name: '🏁 자전거 경주', label: 'E · 🏁 자전거 경주', menu: race.menu, at: () => [race.at.x, player.y + 1.6, race.at.z], ok: () => race.close() && !race.on }, player.x + fx * 2, player.z + fz * 2, 1);
  if (cook.near()) add({ key: 'fire', name: '🍲 모닥불', label: 'E · 🍲 모닥불에서 요리하기', menu: () => ({ quick: () => cook.open(), opts: [] }) }, FIRE.x, FIRE.z, -1.4);
  const w = nearestPickup(); if (w) add({ key: w, name: GOODS[w.type].name, label: w.till > performance.now() ? `${GOODS[w.type].icon} ${bus.whose(w.o)}${GOODS[w.type].name}` : `E · ${GOODS[w.type].icon} ${GOODS[w.type].name} 줍기`, menu: () => ({ quick: tryPickup, opts: [] }) }, w.x, w.z);
  if (glide.close()) add({ key: 'glide', name: '🪂 활공장', label: 'E · 🪂 패러글라이딩 하기', menu: () => ({ quick: () => glide.take(), opts: [] }), at: beMe, ok: () => glide.close() }, player.x + fx, player.z + fz, -3);
  if (lift.close) add({ key: 'lift', name: '🚡 케이블카', label: 'E · 🚡 케이블카 타기', menu: () => ({ quick: () => lift.board(), opts: [] }), at: beMe, ok: () => lift.close }, lift.at.x, lift.at.z, -4);
  if (air.close()) add({ key: 'air', name: '🎈 열기구', label: 'E · 🎈 열기구에 타기', menu: () => ({ quick: () => air.board(), opts: [] }) }, air.at.x, air.at.z, -2.2);
  else if (air.hail && may('air', true)) add({ key: 'air', name: '🎈 열기구', label: 'E · 📯 열기구 부르기', menu: () => ({ quick: () => air.call(), opts: [] }), at: beMe, ok: () => !!air.hail }, player.x + fx, player.z + fz, -2);
  if (ship.close()) add({ key: 'ship', name: '🚢 유람선', label: may('ship', true) ? 'E · 🚢 유람선 타기 · 운전하기' : 'E · 🚢 유람선 타기', menu: () => ({ ...ship.menu(), ...(may('ship', true) && ship.S.by < 0 ? {} : { quick: () => ship.board() }) }), at: beMe, ok: () => ship.close() }, player.x + fx, player.z + fz, -4);
  else if (ship.away >= 0 && may('ship', true)) add({ key: 'ship', name: '🚢 유람선', label: 'E · 📯 유람선 부르기', menu: () => ({ quick: () => ship.call(), opts: [] }), at: beMe, ok: stay() }, player.x + fx, player.z + fz, -4);
  if (bike.close()) add({ key: 'bike', name: '🚲 내 자전거', label: 'E · 🚲 자전거 타기', menu: () => bike.menu(), at: () => [bike.S.x, player.y + 1, bike.S.z], ok: () => bike.close() }, bike.S.x, bike.S.z, -1.2);
  if (sled.close()) add({ key: 'sled', name: '🛷 내 썰매', label: 'E · 🛷 썰매 타기', menu: () => sled.menu(), at: () => [sled.S.x, player.y + 1, sled.S.z], ok: () => sled.close() }, sled.S.x, sled.S.z, -1.2);
  if (net && !sitting) for (const [L, icon, name] of [[bike.fleet, '🚲', '자전거'], [sled.fleet, '🛷', '썰매']]) for (const v of L.values()) { const q = v.on ? null : net.folk.get(v.id); if (!q || q.far || Math.hypot(v.x - player.x, v.z - player.z) > 2.2) continue; const N = `${icon} ${q.name} 님의 ${name}`; add({ key: v, name: N, label: N, menu: () => ({ quick: () => toast(`${q.name} 님의 ${name}예요. 주인만 탈 수 있어요`), opts: [] }), at: () => [v.x, player.y + 1, v.z], ok: () => !v.on }, v.x, v.z, 0.6); }
  if (!sitting && snowplay.home()) add({ key: 'igloo', name: '🏠 이글루', label: 'E · ☕ 코코아 마시며 쉬기', menu: () => ({ quick: () => snowplay.rest(), opts: [] }), at: beMe, ok: () => !!snowplay.home() }, player.x + fx, player.z + fz, 0.6);
  if (snowplay.fight && !sitting && !snowplay.home()) add({ key: 'snowball', name: '❄️ 눈싸움', label: 'E · ❄️ 눈뭉치 던지기  ·  X 그만하기', menu: () => ({ quick: () => snowplay.toss(), opts: [] }), at: beMe, ok: () => snowplay.fight }, player.x + fx * 1.5, player.z + fz * 1.5, 1.4);
  if (boat.close()) add({ key: 'boat', name: '🛶 나무배', label: 'E · 🛶 나무배 타기', menu: () => boat.menu(), at: () => [boat.S.x, player.y + 1, boat.S.z], ok: () => boat.close() }, boat.S.x, boat.S.z, -4.5);
  const b = boat.crew.free(); if (b) { const n = net?.folk.get(b.id)?.name || '누군가', go = () => boat.crew.join(b); add({ key: `boat${b.id}`, name: `🛶 ${n} 님의 배`, label: `E · 🛶 ${n} 님의 배 옆자리에 타기`, menu: () => ({ title: `🛶 ${n} 님의 배`, note: '', opts: [['🛶', '옆자리에 타기', go]], quick: go }), at: () => [b.x, player.y + 1, b.z], ok: () => boat.crew.free() === b }, b.x, b.z, -4); }
  const shore = sitting ? null : fishing.near(clock.elapsedTime); // 물을 바라보고 섰을 때
const wet = sitting || boat.aboard ? null : wetSpot();
  if ((shore || wet) && !sea.close()) add({ key: 'water', name: '🎣 물가', label: shore?.hole ? 'E · 🎣 얼음 구멍에서 낚시하기' : shore?.pier ? 'E · 🎣 낚시터에서 낚시하기 · 물 뜨기' : shore ? 'E · 🎣 물가에서 낚시하기 · 물 뜨기 · 쉬기' : 'E · 🪣 물가에서 물 뜨기 · 쉬기', menu: () => (shore?.hole ? { quick: () => fishing.start(), opts: [] } : shore?.pier ? { title: '🎣 낚시터', note: '', opts: [FISHING, SCOOP, ...boat.opts()] } : { title: shore ? '🎣 물가' : '🪣 물가', note: '', opts: [...(shore ? [FISHING] : []), SCOOP, ...selfOpts()] }), at: beMe, ok: stay() }, player.x + fx * 1.2, player.z + fz * 1.2, shore?.pier ? 0.3 : 1.2);
  if (dip?.on) { const l = list.filter((q) => q.key === 'ship' && ship.close() || String(q.key).startsWith('boat')); if (dip.sea) l.push({ key: 'sos', name: '🛟 구조대', label: glide.calling ? 'E · 🛟 구조대가 오고 있어요 · 돌려보내기' : 'E · 🛟 구조대 부르기', menu: () => ({ quick: () => (glide.calling ? glide.hangUp() : glide.call()), opts: [] }), at: beMe, ok: () => dip.on, x: player.x, z: player.z, score: 50 }); return l.sort((a, b) => a.score - b.score); }
  return (aloft() ? list.filter((q) => q.m || q.key === 'atop' || (q.key === 'air' ? Math.abs(air.at.y - player.y) < 3 : inReach(q.x, q.z))) : list).sort((a, b) => a.score - b.score);
}
const beMe = () => [player.x, player.y + 1.2, player.z], stay = () => { const { x, z } = player; return () => Math.hypot(player.x - x, player.z - z) < 1; };
/** 손이 닿는 물: 바다든 호수든 어디나. 언 호수는 가장자리에 서서 얼음을 깨고 뜬다 */
function wetSpot() {
  if (tower.up || tent.inside || ice?.icy(player.x, player.z)) return null; for (const d of [1.1, 1.8, 2.5, 0.5]) for (const o of [0, 0.7, -0.7, 1.4, -1.4]) { const a = player.yaw + o, x = player.x - Math.sin(a) * d, z = player.z - Math.cos(a) * d; if (terrainHeight(x, z) < WATER_Y - 0.03) return { x, z, ice: !!ice?.icy(x, z) }; } return null;
}
/** 물 한 개를 뜬다. 요리마다 하나씩 쓴다 */
function scoop() {
  const w = wetSpot() || (fishing.water() && { x: player.x - Math.sin(player.yaw) * 2.2, z: player.z - Math.cos(player.yaw) * 2.2 }); if (!w) { toast('물에 조금 더 가까이 가요'); return false; } if (!addToBag('water')) { toast('🎒 가방이 가득 찼어요. 가방을 정리해 보세요.'); return false; }
  if (w.ice) sound.ice?.('crack', 0.35); else fishing.ripple(w.x, w.z, 0.9, 1.2, 0.9); sound.fish('splash'); toast(`🪣 ${w.ice ? '얼음을 톡톡 깨고 ' : ''}물을 떴어요 · 가진 물 ${countOf('water')}개`, 2600); lastBusy = clock.elapsedTime; return true;
}
const SCOOP = ['🪣', '물 뜨기', scoop], FISHING = ['🎣', '낚시하기', () => fishing.start()], LIE = ['☁️', '누워서 하늘 보기', () => gaze.start()], selfOpts = () => tower.up ? [...bike.opts(), ...(countOf('ocarina') ? [['🎶', '오카리나 불기', () => setTimeout(() => openMenu({ ...song.menu(), at: beMe, ok: stay() }))]] : []), ['🌿', '앉아서 풍경 보기', () => setSitting(true)], LIE] : [...(wx.snow.ready() ? [['☃️', '눈사람 만들기', () => wx.snow.build()]] : []), ...(seek.phase === 'hide' ? [['🐤', '못 찾겠다 꾀꼬리', () => seek.giveUp()]] : []), ...toys.opts(), ...bike.opts(), ...sled.opts(), ...snowplay.opts(), ...boat.opts(), ...(countOf('ocarina') ? [['🎶', '오카리나 불기', () => setTimeout(() => openMenu({ ...song.menu(), at: beMe, ok: stay() }))]] : []), ...wood.selfOpts(), ...road.opts(), ['🌿', '앉아서 쉬기', () => setSitting(true)], LIE, ['⛺', '여기에 텐트 치기', () => tent.pitch()]];
const openSelf = () => openMenu({ title: '무엇을 할까요?', note: net && !tower.up ? road.owner(player.x, player.z) : '', opts: selfOpts(), at: beMe, ok: stay() });
function openFor(o) {
  const q = o.menu(), rest = targets().filter((r) => r.key !== o.key && (r.m || r.key === 'water' || r.key.k || r.key.startsWith?.('plot'))).map((r) => ['↪', r.m || r.key.k ? `${r.short || r.name} 보기` : r.key === 'water' ? '물가 보기' : '꽃밭 보기', () => openFor(r)]);
  if (o.m && mongsil.isPal(o.m) && !rest.some((r) => r[1] === '물가 보기')) rest.push(['↪', '쉬기 · 하늘 보기 · 텐트', openSelf]); // 친구가 늘 곁에 있어도 쉴 수 있게
  if (q.quick && !(o.key === 'water' && rest.length)) { run(q.quick); return; } openMenu({ ...q, opts: [...q.opts, ...rest], at: o.at, ok: o.ok, m: o.m });
}
function interact() {
  if (!$('letter').hidden) { closeLetter(); return; }
  if (tent.inside) { const q = tent.menu(); if (!q) return; if (q.quick) run(q.quick); else openMenu({ ...q, at: () => null, ok: () => tent.inside && !tent.busy }); return; }
  if (fishing.active) { const s = fishing.state.phase; if (s === 'bite') fishing.press(); else if (s === 'wait') openMenu({ title: '낚시하는 중', note: '', opts: [['🎣', '조금 더 기다리기', () => {}], ['🌿', '낚싯대 거두고 쉬기', () => fishing.stop()], ['🐾', '일어나기', () => setSitting(false)]], at: beMe, ok: () => fishing.state?.phase === 'wait' }); return; }
  if (gaze.active) { if (gaze.wish() || gaze.rushing) return; const q = gaze.menu(), m = mongsil.pal && mongsil.hot === mongsil.pal ? mongsil.pal : null; if (m) q.opts.splice(1, 0, ['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]); openMenu({ ...q, at: () => null, ok: () => gaze.active }); return; }
  if (sitting) { const water = !tower.up && fishing.water(), m = mongsil.hot, up = ['🐾', boat.ride ? '그만 쉬기' : boat.aboard ? '다시 노 젓기' : '일어나기', () => setSitting(false)]; openMenu({ title: m ? mongsil.nameOf(m) : '쉬는 중', note: m ? mongsil.hearts(m) : '', m, opts: [...(m ? mongOpts(m).filter((o) => o[0] !== '🌿' && o[0] !== '🐾') : []), ...(water ? [FISHING] : []), ...(wetSpot() ? [SCOOP] : []), ...(boat.aboard || ship.on ? [] : [LIE]), up], at: m ? () => mongsil.head(m) : beMe, ok: () => sitting }); return; }
  const o = targets()[0]; if (o) { openFor(o); return; }
  openSelf();
}
function openMenu(o) {
  menu = { sel: 0, host: $('menu'), ...o }; keys.clear(); vx = vz = 0; lastBusy = clock.elapsedTime;
  const rows = menu.opts.map(([icon, text], i) => { const d = document.createElement('div'), k = document.createElement('i'), s = document.createElement('span'); d.className = 'opt'; k.textContent = icon; s.textContent = text; d.append(k, s); d.dataset.i = i; return d; });
  if (menu.host === $('menu')) { const b = document.createElement('b'), n = document.createElement('small'), h = document.createElement('p'); b.textContent = menu.title; n.textContent = menu.note; n.classList.toggle('long', menu.note.length > 18); h.textContent = 'W·S 고르기  ·  E 하기  ·  A·D 닫기'; menu.host.replaceChildren(b, ...(menu.note ? [n] : []), ...rows, h); menu.host.classList.add('on'); } else menu.host.replaceChildren(...rows);
  moveMenu(0); placeMenu(); sound.ui('menu');
}
function moveMenu(n) { menu.sel = (menu.sel + n + menu.opts.length) % menu.opts.length; for (const d of menu.host.querySelectorAll('.opt')) d.classList.toggle('sel', +d.dataset.i === menu.sel); if (n) sound.ui('move'); }
function closeMenu() { $('menu').classList.remove('on'); menu = null; }
function chooseMenu(i = menu.sel) { const o = menu.opts[i]; if (!o) return; closeMenu(); sound.ui('pick'); run(o[2]); }
/** 선택지가 떠 있을 때의 키. 처리했으면 true, 아니면 원래 하던 일로 넘긴다 */
function menuKey(e) {
  const c = e.code, dir = { KeyW: -1, ArrowUp: -1, KeyS: 1, ArrowDown: 1 }[c]; if (dir) { if (!e.repeat || c.startsWith('Arrow')) moveMenu(dir); return true; }
  if (c === 'KeyE' || c === 'Enter') { if (!e.repeat) chooseMenu(); return true; } if (/^Digit[1-9]$/.test(c)) { if (!e.repeat) chooseMenu(+c.slice(5) - 1); return true; }
  if (/^Shift/.test(c)) return true; if (menu.sticky) return ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c); if (e.repeat) return true; closeMenu(); sound.ui('close'); return ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c);
}
function placeMenu() {
  if (!menu || menu.host !== $('menu')) return; const el = menu.host, p = menu.at(), W = innerWidth, H = innerHeight; let x = W * (menu.left ? 0.3 : 0.62), y = H * 0.5; if (p) { palV.set(...p).project(camera); x = (palV.x + 1) / 2 * W + 64; y = (1 - palV.y) / 2 * H + 20; }
  const w = el.offsetWidth, h = el.offsetHeight; if (p && x + w > W - 16) x -= w + 128; el.style.left = `${Math.max(16, Math.min(W - w - 16, x))}px`; el.style.top = `${Math.max(16, Math.min(H - h - 16, y - h / 2))}px`;
}
// ───────── 이어하기·기록 파일 ─────────
const solidAt = (x, z) => (onDock(x, z) ? Math.max(WATER_Y + 0.62, groundAt(x, z)) : groundAt(x, z)); // 선착장은 아직 만들어지기 전이라 따로 센다
//  땅 2판: 예전 자리가 물이나 새 명소에 걸린 것만 가까운 자리로 옮긴다(remap.js). 한 번만 하고, 옮기기 전 기록은 따로 남겨 둔다
const moved = remapStore({ land: terrainHeight, water: WATER_Y, blocks: [...treeList.filter((q) => !q.gone).map((q) => [q.x, q.z, q.r]), ...rocks.filter((q) => !q.cleared && !q.razed).map((q) => [q.x, q.z, q.s * 0.5])] }, { solo: !MULTI, boatAt: (x, z) => seaEdge(x, z) > 6 && terrainHeight(x, z) < WATER_Y - 0.8 && terrainHeight(x, z) > -6 && !spotted(x, z, 2) && !onDock(x, z, 2.5) && pierHeight(piers, x, z) < -90 });
if (moved && (moved.moved || moved.trees)) setTimeout(() => toast(`🗺️ 섬이 새 단장을 했어요${moved.moved ? `. 물건 ${moved.moved}개는 가까운 자리로 옮겼어요` : ''}`, 6000), 4200);
const self = loadSelf((x, z) => seaEdge(x, z) >= 0 && solidAt(x, z) > WATER_Y - 0.55);
if (self) { player.x = self.x; player.z = self.z; player.y = solidAt(self.x, self.z); player.yaw = camYaw = self.yaw; dayT = self.day; if (self.view === 'first') { view = 'first'; camDist = camDistTarget = 0; } }
startSaving(() => { boat?.save(); bike?.save(); sled?.save(); ship?.save(); const at = spook?.on ? spook.from : sea?.on ? sea.dry : glide?.on ? glide.dry : dip?.on || held ? { x: dry[0], z: dry[1] } : lift?.on ? lift.dry : air?.on ? air.dry : ship?.on ? ship.dry : boat?.aboard ? boat.dry  : player; return { x: +at.x.toFixed(2), z: +at.z.toFixed(2), yaw: +player.yaw.toFixed(3), day: dayT, view, ship: ship?.mark(), air: air?.mark(), lift: lift?.mark(), seat: boat?.seat }; });
let incoming = null;
const saveNote = (text, ask = false) => { $('saveNote').textContent = text; $('saveAsk').hidden = !ask; };
$('saveOut').addEventListener('click', () => { download(); saveNote('기록을 파일로 내보냈어요. 다운로드 폴더에 있어요.'); });
$('saveIn').addEventListener('click', () => $('saveFile').click());
$('saveFile').addEventListener('change', async (e) => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; incoming = parse(await file.text()); if (!incoming) { saveNote('몽글월드 기록 파일이 아니에요.'); return; } saveNote(`${Number.isNaN(+incoming.at) ? '' : `${incoming.at.toLocaleString('ko-KR', { dateStyle: 'long', timeStyle: 'short' })}의 `}기록으로 바꿀까요? 지금 기록은 사라져요.`, true); });
$('saveYes').addEventListener('click', () => { if (incoming && applySave(incoming)) location.reload(); else saveNote('불러오지 못했어요. 지금 기록은 그대로예요.'); });
$('saveNo').addEventListener('click', () => { incoming = null; saveNote('지금 기록을 그대로 둘게요.'); });

// ───────── 모닥불 요리 ─────────
cook = createCook({
  THREE, scene, quad, put, makeTexture, billboardMaterial, dummy, sound, toast, calm: CALM, player, indoors: () => house?.rooms.inside, dine: (tex) => house.rooms.dine(tex), fire: FIRE, goods: GOODS, types: Object.keys(GOODS), count: countOf, take: takeOne, face, groundAt, setSitting, camYaw: () => camYaw, sitting: () => sitting, auto: () => bot.on,
  unlock: () => { bagOpen = journalOpen = mapOpen = false; unlock(); }, relock: () => { if (!bot.on) relock(); }, refresh: setOverlay, busy: () => { keys.clear(); vx = vz = 0; lastBusy = clock.elapsedTime; },
  pal: () => mongsil.pal, pose: (c, p) => mongsil.pose(c, p), share: (n) => mongsil.share(n),
});

// ───────── 나무 베기·캠프파이어·제작대 ─────────
const canHold = (type) => bag.some((it) => !it || (it.type === type && it.n < STACK_MAX));
const hold = (type, log = true) => { if (!addToBag(type)) return false; if (log && !SEEDS[type]) { journal[type] = (journal[type] || 0) + 1; saveJournal(); } return true; };
//  함께하기에서 할 수 있는 일인가. 진짜 판정은 서버가 하고, 여기서는 헛걸음하지 않게 미리 알려 준다
const may = (k, quiet) => { if (!net || net.can(k)) return true; if (!quiet && net.state !== 'on') { toast('연결을 다시 잇는 중이에요. 잠시만 기다려 주세요'); return false; } if (!quiet) toast('이 일을 할 권한이 없어요. 스트리머나 관리자에게 부탁해 보세요', 4000); return false; };
const stageKit = { may, goods: GOODS, sound, toast, calm: CALM, count: countOf, take: takeOne, hold, canHold, refresh: setOverlay, unlock: () => { bagOpen = journalOpen = mapOpen = false; unlock(); }, relock: () => { if (!bot.on) relock(); }, busy: () => { keys.clear(); vx = vz = 0; lastBusy = clock.elapsedTime; } };
wood = createWood({ baseAt: baseHeight,
  ...stageKit, THREE, scene, quad, flat, shadeMat, makeTexture, billboardMaterial, dummy, layFlat, camera, player, trees: treeList, pickups, piers, goods: GOODS, seeds: Object.keys(SEEDS), half: WORLD_HALF, waterY: WATER_Y, heightAt: terrainHeight, groundAt, collide, around, addObstacle, dropObstacle, inGarden, keepOut: KEEP, flameTex, glowMat, seeded: mulberry32,
  sit: (on, up = 0) => { setSitting(on); if (sitting) { seatUp = up; player.y = groundAt(player.x, player.z) + up; } }, sitting: () => sitting, mong: () => mongsil,
  day: () => dayT, camYaw: () => camYaw, first: () => view === 'first', onPier: (x, z) => pierHeight(piers, x, z) > -99, tentAt: () => tent.pos, shake: (n) => { quake = n; }, cheer: () => mongsil.cheer(), selfOpts, openMenu: (o) => openMenu({ at: beMe, ok: stay(), ...o }), cook: () => cook.open(), craft: () => craft.open(), homes: () => house.open(), gaze: () => gaze.start(),
  seat(t) { player.x = t.x + Math.sin(player.yaw) * -0.3; player.z = t.z + Math.cos(player.yaw) * -0.3; setSitting(true); if (sitting) { seatUp = 0.48; player.y = groundAt(player.x, player.z) + seatUp; } },
});
craft = createCraft({ ...stageKit, tones: () => tones(playerLook.body, net?.cape ?? '#8fc9bd'), met: (k) => journal[k] > 0, auto: () => bot.on, pal: () => mongsil.pal, pose: (c, p) => mongsil.pose(c, p), place: (k) => wood.startPlace(k) });

// ───────── 집짓기 ─────────
house = createHouse({ high: (o, x, y, z) => !!tops?.over(o, x, z, y), reshaped: (r) => tops?.forget(r), loose: () => !!net?.loose, signIn() { unlock(); account.signIn(() => location.reload()); }, won: (k) => !!stamps?.won(k), dress: (i) => dress.show(i), playPiano: () => { if (may('play')) setTimeout(() => openMenu({ ...song.pianoMenu(), at: () => null, ok: () => !!house.rooms.piano })); },
  ...stageKit, scene, renderer, camera, shared, makeTexture, flat, shadeMat, glowMat, flameTex, dummy, layFlat, player, pickups, solids, goods: GOODS, looks: playerLook, napSize: NAP, half: WORLD_HALF, waterY: WATER_Y, heightAt: terrainHeight, groundAt, inGarden, keepOut: KEEP, trunks, setVisible: setPickupVisible,
  onRoad: (x, z) => { for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) if (road?.on(x + i * 3.4, z + j * 3.4)) return true; return false; }, tentAt: () => camp.pos, things: () => wood.S.things, stumps: () => wood.stumps(), wild: () => [], days: () => net?.days ?? wood.days(), dist: () => (view === 'third' ? camDistWanted : 0), fov: () => settings.fov, burst: (...a) => wood.burst(...a), shake: (n) => { quake = n; }, cheer: () => mongsil.cheer(), cook: () => cook.open(), day: { get: () => dayT, set(v) { putDay(v); } }, emote: (...a) => mongsil.emote(...a), openMenu: (o) => openMenu(house.rooms.inside ? { at: () => null, ok: () => house.rooms.inside, ...o } : { at: beMe, ok: stay(), ...o }), note: () => diary?.note('home', 1), dark: () => nightAmt, far: () => scene.fog.far,
  farther: (on) => { if (view === 'third') camDistTarget = on ? Math.max(camDistWanted, 8) : camDistWanted; }, guest: () => { const m = mongsil.pal; return m && { m, tex: (p) => mongsil.texOf(m, p), emote: mongsil.emote, name: mongsil.nameOf(m) }; }, skin: (...a) => mongsil.skin(...a), light: indoorLight, busyNow() { lastBusy = clock.elapsedTime; },
  beforeEnter() { if (sitting) setSitting(false); vx = vz = 0; mapOpen = false; setOverlay(); }, changed: (on) => indoorChanged(on),
});

tents.ready(house.kit);

// ───────── 등대 ─────────
tower = createTower({
  scene, player, camera, shared, makeTexture, kit: house.kit, pickups, setVisible: setPickupVisible, sound, toast, calm: CALM, heightAt: terrainHeight, night: () => nightAmt,
  free(x, z) { const c = collide(x, z, 6); return c.x === x && c.z === z && house.L.every((h) => Math.hypot(h.x - x, h.z - z) > 13) && !(camp.pos && Math.hypot(camp.pos.x - x, camp.pos.z - z) < 11); },
});
KEEP.push([tower.x, tower.z, 7.5, 5.05]); if (tower.near()) { Object.assign(player, { x: tower.front.x, z: tower.front.z, yaw: tower.front.yaw }); camYaw = player.yaw; player.y = groundAt(player.x, player.z); } // 계단 위에서 껐다면 등대 앞에서 다시 시작

// ───────── 관리자 대저택 ─────────
manor = createManor({ scene, player, shared, makeTexture, kit: house.kit, pickups, setVisible: setPickupVisible, heightAt: terrainHeight, waterY: WATER_Y });
KEEP.push([manor.x, manor.z, 19], [manor.x, manor.z + 18, 8]); { const p = collide(player.x, player.z, 0.4); if (manor.near() && (p.x !== player.x || p.z !== player.z)) { player.x = manor.front.x; player.z = manor.front.z; player.y = groundAt(player.x, player.z); } }
maze = createMaze({ scene, player, shared, makeTexture, kit: house.kit, pickups, setVisible: setPickupVisible, heightAt: terrainHeight, toast, sound });
KEEP.push([maze.x - 5, maze.z, 15, 13.8], [maze.x + 5, maze.z, 15, 13.8]); if (inMaze(player.x, player.z)) { const p = collide(player.x, player.z, 0.4); if (p.x !== player.x || p.z !== player.z) Object.assign(player, { x: maze.front.x, z: maze.front.z }); player.y = groundAt(player.x, player.z); }
marks = createMarks({ scene, camera, player, kit: house.kit, heightAt: (x, z) => Math.max(terrainHeight(x, z), pierHeight(piers, x, z), onDock(x, z) ? groundAt(x, z) : -99), waterY: WATER_Y, half: WORLD_HALF, toast: (...a) => toast(...a), sound, calm: CALM, post: (o) => net?.post(o), away: () => tent.inside, aboard: () => !!(sea?.on || ship?.on || boat?.aboard || air?.on || lift?.on || sea?.on || glide?.on), hidden: () => mapOpen || bagOpen || journalOpen || document.hidden || (!locked && !bot.on) });
tramp = createTrampoline({ pickups, setVisible: setPickupVisible, scene, player, makeTexture, kit: house.kit, heightAt: terrainHeight, toast: (...a) => toast(...a), sound, hear: (x, z, fn) => bus.hear(x, z, fn, 30) }); KEEP.push([tramp.x, tramp.z, 6.4, 4.4]); cullables.push({ obj: tramp.obj, x: tramp.x, z: tramp.z, r: 4, maxDist: 220 });

// ───────── 날씨 ─────────
wx = createWeather({ lowK, cold: () => (tent.inside ? 0 : coldAt(camera.position.x, camera.position.z)), here: () => coldAt(player.x, player.z),
  THREE, scene, quad, flat, shared, makeTexture, billboardMaterial, dummy, layFlat, camera, player, pickups, setVisible: setPickupVisible, sound, toast, calm: CALM, half: WORLD_HALF, waterY: WATER_Y, heightAt: terrainHeight, groundAt, sky: sky.u,
  collide, blocked: (x, z) => { const c = collide(x, z, 0.7); return c.x !== x || c.z !== z || inGarden(x, z, 0.8) || pierHeight(piers, x, z) > -99; }, camYaw: () => camYaw, hour: () => dayT * 24, night: () => nightAmt, tint: () => shared.uTint.value, zenith: () => sky.u.uZenith.value, indoors: () => tent.inside, sitting: () => sitting, showMe: () => camDist > 1.4 && !gaze.active && !glide?.on && !park?.mode,
  friends: () => mongsil.all.filter((m) => !mongsil.asleep(m) && Math.hypot(m.x - player.x, m.z - player.z) < 40), headOf: (m) => mongsil.head(m), swimming: () => !!dip?.on, watered: () => garden.shower(), refill: () => { if (net) return; for (const p of pickups) if (p.takenAt && p.type === 'mushroom') { p.takenAt = 0; setPickupVisible(p, true); } }, roofed: (x, z) => !!(ship?.roofed(x, z) || lift?.roofed(x, z)), skin: () => (house?.rooms.inside ? (house.rooms.home.k === 'glass' ? 'film' : null) : tent.inside || air?.on ? 'cloth' : lift?.on ? 'glass' : ship?.roofed(player.x, player.z) ? 'glass' : null), onBow: () => mongsil.cheer(), onSnow: () => diary?.note('snow', 1), onMan: () => { diary?.note('man', 1); mongsil.cheer(); }, busy: () => stageKit.busy(),
});

// ───────── 호수 빙판 ─────────
ice = createIce({ inland: lakeAt,
  ...stageKit, player, shared, waterY: WATER_Y, half: WORLD_HALF, heightAt: terrainHeight, groundAt, collide, speed: () => Math.hypot(vx, vz), away: () => tent.inside || !!glide?.on || !!spook?.on, move: (x, z) => { player.x = x; player.z = z; player.y = groundAt(x, z); player.vy = 0; vx = vz = 0; camY = null; },
  onFreeze: () => { const F = fishing.state; if (F && ice.icy(F.x, F.z)) { setSitting(false); toast('호수가 얼어서 낚싯대를 거뒀어요', 3600); } }, onThaw: () => mongsil.ashore(),
});

// ───────── 유람선 ─────────
sights = createSights({ inside: () => tent.inside, pickups, setVisible: setPickupVisible, scene, camera, player, kit: house.kit, solids, makeTexture, heightAt: terrainHeight, waterY: WATER_Y, sound, toast, calm: CALM, far: () => scene.fog.far, tint: () => shared.uTint.value, ship: () => ship, riding: () => !!(ship.on || air.on || lift?.on || sea?.on || glide?.on || boat.aboard || spook?.on) });
KEEP.push([MILL.x, MILL.z, 14, 6], [VIEW.x, VIEW.z, 13, 5.6], ...SIGNS.map((q) => [q.x, q.z, 5, 1.8]), ...BRIDGES.flatMap((q) => [[q.x, q.z, 7, 3.4], [q.x + q.dx * q.len, q.z + q.dz * q.len, 7, 3.4]]));
/** 부딪침. 셈은 laws.js, 몸과 화면 진동은 crash.js */
hit = createCrash({ player, calm: CALM, sound, icy: () => !!ice?.under, fixed: () => sitting || tent.inside || onStage() || fishing.active || gaze.active || house.busy || road.busy || wood.busy || diary.shooting || !!spook?.on || !!race?.on || !!(ship?.on || air?.on || lift?.on || sea?.on || boat?.aboard || glide?.on || dip?.on || park?.busy), collide: (x, z) => collide(x, z, 0.4, true), below: (x, z, y) => below(x, z, y + 0.02, true),
  folk: () => (net ? net.folk.values() : []), riding: (id) => !!(bike?.crew.riding(id) || sled?.crew.riding(id)), mongs: () => mongsil.all.filter((m) => m.mesh.visible && m.deck == null && !mongsil.isPal(m)), roll: (m, x, z) => mongsil.roll(m, x, z), things: (x, z, a, b) => wood.rattle(x, z, a, b), jar: (x, z, a, b) => hit.rattle(x, z, a, b) });
/** 탈것에서 튕겨 나간다. 잠깐은 우산이 펴지지 않는다 */
function thrown(x, y, z) { if (view === 'third') camDistTarget = camDistWanted; if (glide.leap({ vx: x, vy: y, vz: z, lone: 'off', late: 1.2 })) { hit.tumble(0.9); toast('💥 부딪혀서 튕겨 나갔어요!', 2600); } }
const rivalsNow = { at: -1, l: [] };
/** 부딪칠 수 있는 다른 탈것의 테두리와 빠르기. me: 묻는 탈것. 멀리 있는 것은 거르고 준다 */
function rivals(me) {
  const L = [], at = me === 'ship' ? ship?.S : boat?.here ? boat.S : player, add = (id, x, z, d, s, vx, vz, m, hit) => { if (!at || Math.hypot(x - at.x, z - at.z) < 26) L.push({ ...hull(x, z, d, s), id, vx, vz, m, hit }); }; for (const h of sea?.hulls || []) if (!at || Math.hypot(h.x - at.x, h.z - at.z) < 26) L.push({ ...h, m: MASS.big });
  if (me !== 'ship' && ship && !ship.coming) { const [a, b] = ship.moving; add('ship', ship.S.x, ship.S.z, ship.S.dir, LINER, a, b, MASS.big, ship.mine ? ship.hit : null); }
  if (boat) { for (const b of boat.fleet.values()) { const v = b.in ? b.base : null; add(`b${b.id}`, b.x, b.z, b.dir, ROWER, v?.vx || 0, v?.vz || 0, MASS.rower); } if (me !== 'boat' && boat.here) { const [a, b] = boat.moving; add('mine', boat.S.x, boat.S.z, boat.S.dir, ROWER, a, b, MASS.rower, boat.hit); } }
  if (air && at && air.vel && Math.hypot(...air.vel) > 0.5) { const p = air.at, low = p.y - WATER_Y; if (low < (me === 'ship' ? 5.8 : 1.4)) add('air', p.x, p.z, 0, BASKET, air.vel[0], air.vel[1], MASS.big, air.helm ? air.hit : null); } return L;
}
ship = createShip({ leapOpts, foes: () => sea?.hulls || [], others: () => rivals('ship'), crash: hit, sitting: () => sitting, thrown, gate: () => sights.gate, openMenu: (o) => openMenu({ at: beMe, ...o }),
  ...stageKit, shared, scene, player, camera, kit: house.kit, flat, makeTexture, dummy, half: WORLD_HALF, waterY: WATER_Y, heightAt: terrainHeight, groundAt, collide, onPier: (x, z, all) => pierHeight(piers, x, z) > -99 || sights.bars(x, z, all), night: () => nightAmt, far: () => scene.fog.far, tint: () => shared.uTint.value,
  post: (o) => net?.post({ t: 'ship', ...o }), nameOf: (id) => net?.folk.get(id)?.name || '다른 사람', flag: () => marks.mine, can: () => may('ship', true), camDist: () => (cinema ? 0 : camDist), fast: () => keys.has('ShiftLeft') || keys.has('ShiftRight'), busy: () => tent.inside,
  turnTo: (d) => { player.yaw = d + Math.round((player.yaw - d) / 6.2832) * 6.2832; }, turnBy: (d) => { player.yaw += d; camYaw += d; },
  boarded() { if (sitting) setSitting(false); vx = vz = 0; keys.clear(); if (view === 'third') camDistTarget = ship.helm ? Math.max(camDistWanted, 13) : ship.on ? Math.max(camDistWanted, 7) : camDistWanted; },
  pal: () => { const m = mongsil.pal; return m && { act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
});
if (self?.ship) ship.resume(self.ship);
seaway = createSeaway({ scene, calm: CALM, waterY: WATER_Y, far: () => scene.fog.far, tint: () => shared.uTint.value, flag: () => marks.mine });
pads = createPads({ homes: () => house.L, scene, camera, kit: house.kit, makeTexture, heightAt: terrainHeight, pickups, setVisible: setPickupVisible, far: () => scene.fog.far, tint: () => shared.uTint.value, calm: CALM }); KEEP.push(...pads.list.map((p) => [p.x, p.z, 11, 4.8]));
/** 케이블카: 누구나 타는 곤돌라. 단풍 언덕에서 벚꽃 골짜기, 깊은 숲을 지나 바람 언덕까지 */
lift = createGondola({ ...stageKit, perch, inside: () => tent.inside, scene, player, camera, kit: house.kit, makeTexture, shared, solids, heightAt: terrainHeight, night: () => nightAmt, far: () => scene.fog.far, tint: () => shared.uTint.value, camDist: () => (cinema ? 0 : camDist), calm: CALM, toast: (...a) => toast(...a), sound, busy: () => tent.inside || !!(ship?.on || air?.on || boat?.aboard || bike?.on || sled?.on),
  post: (o) => net?.post({ t: 'lift', ...o }), may: (k) => may(k), sitting: () => sitting, rest: () => setSitting(true), palMenu: () => { const m = mongsil.pal; return m ? [['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]] : []; },
  boarded() { if (sitting) setSitting(false); wx?.snow.stop(); vx = vz = 0; keys.clear(); camY = null; if (view === 'third') camDistTarget = lift?.on ? Math.max(camDistWanted, 7) : camDistWanted; },
  pal: () => { const m = mongsil.pal; return m && { act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
});
KEEP.push(...lift.marks().map((q) => [q.x, q.z, 9, 8]));
//  산책 도장. 배낭에 매단 인형은 내 그림을 다시 그려 보여 준다
stamps = createStamps({ folk: () => (net ? [...net.folk.values()].filter((q) => q.x !== undefined) : []), post: (o) => net?.post(o), scene, camera, player, kit: house.kit, makeTexture, heightAt: terrainHeight, addObstacle, dropObstacle, homes: () => house.L, sound, calm: CALM, far: () => scene.fog.far, tint: () => shared.uTint.value, away: () => tent.inside, toast: (...a) => toast(...a),
  open: () => { bagOpen = mapOpen = false; journalOpen = true; unlock(); renderJournal(); setOverlay(); $('journalList').scrollTop = 0; }, party: () => mongsil.emote('heart', player.x, player.y + 1.9, player.z, 5),
  worn: () => redress() });
if (stamps.worn >= 0) redress();
//  캐릭터 꾸미기: 집의 화장대·옷장, 텐트의 거울 앞에서 연다
dress = createDress({ ...stageKit, $, signIn() { unlock(); account.signIn(() => { if (MULTI) location.reload(); }); }, cape: () => net?.cape ?? undefined, doll: () => stamps.worn, worn(look) { playerLook.body = [...look]; redress(); if (house.rooms.inside) house.rooms.cheer(); } });
KEEP.push(...STAMPS.map(({ at: [[x, z]] }) => [x, z, 6, 1.4]), [RACE.x, RACE.z, 8, 4], [...RACE.cps.at(-1), 8, 4]);
/** 열기구가 넘어야 하는 높이: 바구니와 풍선이 나무, 집, 등대, 대저택, 유람선에 걸리지 않게 */
const treeGrid = new Map(); for (const q of treeList) { const k = `${Math.floor(q.x / 8)},${Math.floor(q.z / 8)}`; if (!treeGrid.has(k)) treeGrid.set(k, []); treeGrid.get(k).push(q); }
/** 열기구 바구니가 닿는 높이. tallAt은 멀찍이 비켜 가려고 넉넉하게 잡은 값이라, 부딪칠 때는 실제 모양에 바구니 반 폭만 더해 잰다 */
const tallAt = (x, z) => tallness(x, z, false), bulkAt = (x, z) => tallness(x, z, true), BASK = 1.8;
/** 대저택 지붕에서 바구니 바닥이 닿는 높이. 지붕의 실제 모양을 바구니 넓이만큼 살핀다. 지붕 밖이면 -99 */
function manorTop(x, z) {
  if (!tops || Math.abs(manor.x - x) > manor.half[0] + 3 || Math.abs(manor.z - z) > manor.half[1] + 5) return -99; const b = tops.near(x, z).find((q) => q.guard); if (!b) return -99; let v = -99; for (let i = -2; i <= 2; i += 1) for (let j = -2; j <= 2; j += 1) v = Math.max(v, tops.on(b, x + i * 0.8, z + j * 0.62)); return v;
}
/** 지붕 위의 열기구에서 내려설 자리: 바구니 둘레의 지붕 */
function roofBy(x, z, y, yaw) { for (let r = 2.2; r < 6; r += 0.5) for (let i = 0; i < 16; i += 1) { const a = yaw + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, p = x + Math.sin(a) * r, q = z + Math.cos(a) * r, b = tops.near(p, q).find((o) => o.guard), h = b ? tops.on(b, p, q) : -Infinity; if (h > y - 2.2 && h < y + 1.2) return { x: p, z: q, y: h }; } return null; }
function tallness(x, z, near) {
  let v = Math.max(bridgeY(x, z, near ? BASK : 2.4), lift.tall(x, z)); if (v > -90) v += 2.2; v = Math.max(v, sights.tall(x, z)); if (igloo(x, z, near ? BASK : 2.4) >= 0) v = Math.max(v, terrainHeight(x, z) + 3.4); const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) for (const q of treeGrid.get(`${i + a},${j + b}`) || []) { if (q.gone || wood?.S.felled[q.id] !== undefined) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < 5) v = Math.max(v, q.h + Math.min(q.s, 14) * Math.min(1, 5 - d) + 0.3); }
  if (coldAt(x, z) > 0) for (const q of frost.firs) { const d = Math.hypot(q.x - x, q.z - z); if (d < 5) v = Math.max(v, q.y + q.h * Math.min(1, 5 - d) + 0.3); }
  if (near) {
    for (const o of solids) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 150) continue; const lx = Math.abs(dx * o.c - dz * o.s) - o.hx, lz = Math.abs(dx * o.s + dz * o.c) - o.hz; if (Math.hypot(Math.max(0, lx), Math.max(0, lz)) < o.r + BASK) v = Math.max(v, o.top ?? terrainHeight(o.x, o.z) + (o.hx + o.hz + o.r > 2 ? 8.5 : 2)); }
    if (Math.hypot(tower.x - x, tower.z - z) < 4.6 + BASK) v = Math.max(v, terrainHeight(tower.x, tower.z) + 23); if (Math.abs(manor.x - x) < manor.half[0] + 0.94 + BASK && Math.abs(manor.z - z) < manor.half[1] + 0.94 + BASK) v = Math.max(v, manorTop(x, z)); if (Math.abs(maze.x - x) < 16 && Math.abs(maze.z - z) < 14) v = Math.max(v, terrainHeight(maze.x, maze.z) + 4);
    if (Math.hypot(ship.S.x - x, ship.S.z - z) < 11 && bump(hull(x, z, 0, BASKET), hull(ship.S.x, ship.S.z, ship.S.dir, LINER))) v = Math.max(v, WATER_Y + 6);
    airless = true; const c = collide(x, z, 1.6); airless = false; if (c.x !== x || c.z !== z) v = Math.max(v, terrainHeight(x, z) + 3.2); return v;
  }
  for (const o of solids) { const d = Math.hypot(o.x - x, o.z - z) - Math.hypot(o.hx, o.hz) - o.r; if (d < 2.4) v = Math.max(v, terrainHeight(o.x, o.z) + (o.hx + o.hz + o.r > 2 ? 8.5 : 2)); }
  if (Math.hypot(tower.x - x, tower.z - z) < 9) v = Math.max(v, terrainHeight(tower.x, tower.z) + 23); if (Math.abs(manor.x - x) < manor.half[0] + 4 && Math.abs(manor.z - z) < manor.half[1] + 5) v = Math.max(v, terrainHeight(manor.x, manor.z) + 17); if (Math.abs(maze.x - x) < 16 && Math.abs(maze.z - z) < 14) v = Math.max(v, terrainHeight(maze.x, maze.z) + 4); if (Math.hypot(ship.S.x - x, ship.S.z - z) < 11) v = Math.max(v, WATER_Y + 6);
  airless = true; const c = collide(x, z, 1.6); airless = false; if (c.x !== x || c.z !== z) v = Math.max(v, terrainHeight(x, z) + 3.2); return v;
}
air = createBalloon({ perch, leapOpts, openMenu: (o) => openMenu({ at: beMe, ...o }), crash: hit, thrown, struck: (x, z, dx, dz) => { if (!ship || Math.hypot(ship.S.x - x, ship.S.z - z) > 11 || !bump(hull(x, z, 0, BASKET), hull(ship.S.x, ship.S.z, ship.S.dir, LINER))) return false; if (ship.mine) ship.hit(dx / 2, dz / 2, x, z); return true; },
  ...stageKit, scene, player, camera, kit: house.kit, makeTexture, pads, heightAt: (x, z) => Math.max(terrainHeight(x, z), pads.ground(x, z)), groundAt, collide, pickups, setVisible: setPickupVisible, night: () => nightAmt, far: () => scene.fog.far, tint: () => shared.uTint.value, camDist: () => (cinema ? 0 : camDist), calm: CALM, toast: (...a) => toast(...a), sound, away: () => tent.inside || !!spook?.on, busy: () => tent.inside,
  post: (o) => net?.post({ t: 'air', ...o }), can: () => may('air', true), nameOf: (id) => net?.folk.get(id)?.name || '다른 사람', half: WORLD_HALF, waterY: WATER_Y, tall: bulkAt, roof: manorTop, roofBy, may: (k) => may(k), palMenu: () => { const m = mongsil.pal; return m ? [['💗', `${mongsil.nameOf(m)} 쓰다듬기`, () => mongsil.pet(m)]] : []; },
  boarded() { if (sitting) setSitting(false); wx?.snow.stop(); vx = vz = 0; keys.clear(); camY = null; if (view === 'third') camDistTarget = air?.helm ? Math.max(camDistWanted, 12) : air?.on ? Math.max(camDistWanted, 8) : camDistWanted; },
  pal: () => { const m = mongsil.pal; return m && { act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
});
KEEP.push([air.x, air.z, 11, 4]); if (self?.air) air.resume(self.air); if (self?.lift) lift.resume(self.lift);
buoys = createBuoys({ sound, scene, camera, player, toast, calm: CALM, kit: house.kit, half: WORLD_HALF, waterY: WATER_Y, heightAt: terrainHeight, far: () => scene.fog.far, afloat: () => ship.on || !!boat.aboard });
KEEP.push(...DOCKS.map((q) => [q.x, q.z, 5]), [SNOW.lake.x, SNOW.lake.z, 14, 13], ...SNOW.igloos.map((q) => [q.x + Math.sin(q.dir) * 1.2, q.z + Math.cos(q.dir) * 1.2, 5, 4]), ...Array.from({ length: 19 }, (_, i) => [SNOW.hill.x, SNOW.hill.z + i * 4.7, 5, 5]));

// ───────── 나무배 ─────────
boat = createBoat({
  foes: () => { if (rivalsNow.at !== bus.frame || !bus.frame) { rivalsNow.at = bus.frame; rivalsNow.l = rivals('boat'); } return rivalsNow.l; }, others: () => rivals('boat'), crash: hit,
  openMenu: (o) => setTimeout(() => openMenu({ ...o, at: boat.aboard ? beMe : () => [boat.S.x, player.y + 1, boat.S.z], ok: () => boat.S.on || boat.close() })), goodName: (k) => GOODS[k].name,
  asks: () => !!(net && (settings.cast || settings.seat)), tied: () => !!(tent.inside || sitting || onStage() || fishing.active || gaze.active || road.busy || house.busy || wood.busy || ship?.on || air?.on || lift?.on || sea?.on || glide?.on), askSeat: (name) => { sound.guest('ask'); $('seatAsk').hidden = name === null; if (name !== null) $('seatWho').textContent = `🛶 ${name} 님이 옆자리에 타고 싶어 해요`; },
  post: (o) => net?.post({ t: 'boat', ...o }), nameOf: (id) => net?.folk.get(id)?.name || '손님',
  ...stageKit, scene, player, camera, kit: house.kit, flat, makeTexture, dummy, half: WORLD_HALF, waterY: WATER_Y, heightAt: terrainHeight, groundAt, collide, onPier: (x, z) => pierHeight(piers, x, z) > -99 || (bridgeY(x, z, 0.4) > -90 && bridgeY(x, z, 0.4) < WATER_Y + 3.2), icy: (x, z) => ice.icy(x, z), night: () => nightAmt, far: () => scene.fog.far,
  pal: () => { const m = mongsil.pal; return m && { name: mongsil.nameOf(m), act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
  boarded(on) { if (sitting) setSitting(false); vx = vz = 0; keys.clear(); if (view === 'third') camDistTarget = on ? Math.max(camDistWanted, 8) : camDistWanted; },
}); if (self?.seat) boat.resume(self.seat);

// ───────── 자전거 ─────────
bike = createBike({
  high: () => player.y - Math.max(bareAt(player.x + 1e-6, player.z), WATER_Y) > (player.onGround ? 0.6 : 1.6), below, last: () => dry,
  ...stageKit, scene, player, camera, kit: house.kit, flat, shadeMat, layFlat: (...a) => { layFlat(...a); return dummy.matrix; }, half: WORLD_HALF, waterY: WATER_Y, groundAt, collide, far: () => scene.fog.far,
  ground: () => { const { x, z } = player; if (foot || tower.up) return foot?.rock ? 'dirt' : 'wood'; return groundAt(x, z) < WATER_Y ? 'wet' : pierHeight(piers, x, z) > -99 ? 'wood' : wx.snow.cover > 0.6 ? 'snow' : road.on(x, z) ? 'dirt' : ''; },
  tied: () => !!(tent.inside || sitting || onStage() || fishing.active || gaze.active || road.busy || house.busy || wood.busy || wx.snow.busy || toys.busy || ship?.on || air?.on || lift?.on || sea?.on || glide?.on || boat.aboard || sled?.on || held), aside: () => !!(tent.inside || ship?.on || air?.on || lift?.on || sea?.on || glide?.on || boat.aboard),
  post: (o) => net?.post({ t: 'bike', ...o }), folk: (id) => net?.folk.get(id),
  pal: () => { const m = mongsil.pal; return m && { name: mongsil.nameOf(m), act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
  boarded(on) { if (sitting) setSitting(false); vx = vz = 0; keys.clear(); if (view === 'third') camDistTarget = on ? Math.max(camDistWanted, 6.5) : camDistWanted; },
});
race = createRace({ waterY: WATER_Y, floor: bareAt, scene, camera, player, kit: house.kit, makeTexture, heightAt: terrainHeight, groundAt, addObstacle, dropObstacle, homes: () => house.L, sound, calm: CALM, far: () => scene.fog.far, tint: () => shared.uTint.value, toast: (...a) => toast(...a), marks, bike: () => bike, post: (o) => net?.post(o),
  nameOf: (id) => { const q = net?.folk.get(id); return q && !q.far ? q.name : '손님'; }, face: (d) => { player.yaw = d; vx = vz = 0; }, party: () => mongsil.emote('heart', player.x, player.y + 1.9, player.z, 5) });
/** 서버가 배에 태울 때: 하던 일과 탈것을 모두 내려놓는다 */
function handsOff() { if (menu) closeMenu(); if (bot.on) bot.release('해상전투'); if (sitting) setSitting(false); road.busy && road.finish(); wx.snow.stop(); if (wood.placing) wood.stopPlace(); wood.stopChop(); house.stop?.(); toys.stop(); fishing.stop(); gaze.stop(); if (diary.shooting) diary.camera(false); ship.quitDeck(); air.quit(); lift.quit(); glide.quit(); bike?.leave(true); sled?.leave(true); stageKit.busy(); warpOn = false; if (mapOpen) toggleMap(); camY = null; }
sea = createBattle({ soak: (x, z, k) => { wet?.splash(x, z, undefined, k); const dx = player.x - x, dz = player.z - z, d = Math.hypot(dx, dz) || 1; if (d < 2.6 && !sea?.on && !dip?.on && hit.knock(dx / d * 3, dz / d * 3, true)) hit.shake(3, dx, dz); }, scene, camera, player, kit: house.kit, makeTexture, dummy, waterY: WATER_Y, heightAt: terrainHeight, groundAt, addObstacle, clear: clearSpot, sound, calm: CALM, far: () => scene.fog.far, tint: () => shared.uTint.value, toast: (...a) => toast(...a), marks, ship: () => ship.S, parked: () => boat.parked, handsOff, openMenu: (o) => openMenu({ at: beMe, ...o }), space: () => keys.has('Space'),
  post: (o) => net?.post(o), nameOf: (id) => { const q = net?.folk.get(id); return q && !q.far ? q.name : '다른 사람'; }, face: (d) => { player.yaw = d + Math.round((player.yaw - d) / 6.2832) * 6.2832; vx = vz = 0; }, turnBy: (d) => { player.yaw += d; camYaw += d; }, zoom: (d) => { if (view === 'third') camDistTarget = d ? Math.max(d, Math.min(camDistWanted, d + 4)) : 0; }, shake: (v) => { if (!CALM) quake = Math.max(quake, v); },
  settled: () => { vx = vz = 0; keys.clear(); camY = null; if (view === 'third') camDistTarget = camDistWanted; const p = mongsil.pal; if (p) { const s = mongsil.spot(player); p.x = s.x; p.z = s.z; p.vx = p.vz = 0; p.deck = null; } }, party: () => mongsil.emote('heart', player.x, player.y + 1.9, player.z, 5) });
sled = createSled({ cheer: () => mongsil.cheer(),
  high: aloft,
  ...stageKit, scene, player, camera, kit: house.kit, flat, shadeMat, layFlat: (...a) => { layFlat(...a); return dummy.matrix; }, half: WORLD_HALF, waterY: WATER_Y, groundAt, collide, far: () => scene.fog.far,
  tied: () => !!(tent.inside || sitting || onStage() || tower.up || fishing.active || gaze.active || road.busy || house.busy || wood.busy || wx.snow.busy || toys.busy || ship?.on || air?.on || lift?.on || sea?.on || glide?.on || boat.aboard || bike.on), aside: () => !!(tent.inside || tower.up || ship?.on || air?.on || lift?.on || sea?.on || glide?.on || boat.aboard),
  post: (o) => net?.post({ t: 'sled', ...o }), folk: (id) => net?.folk.get(id),
  pal: () => { const m = mongsil.pal; return m && { name: mongsil.nameOf(m), act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
  boarded(on) { if (sitting) setSitting(false); vx = vz = 0; keys.clear(); if (view === 'third') camDistTarget = on ? Math.max(camDistWanted, 6.5) : camDistWanted; },
});
// ───────── 패러글라이딩과 구조대 ─────────
park = createParkour({ perched, player, sound, calm: CALM, get tops() { return tops; }, collide, below, push: (x, z) => { vx = x; vz = z; }, icy: () => wx.snow.cover > 0.6 || coldAt(player.x, player.z) > 0.5 || !!wet?.slick(player.x, player.z), leafy: () => !!maze && Math.hypot(player.x - maze.x, player.z - maze.z) < 19, sideOf: (x, z) => -Math.sign(x * Math.cos(player.yaw) - z * Math.sin(player.yaw)) });
const rails = createRails({ tower: () => tower, gate: () => sights.gate.s === 'idle' }); for (const q of [...manor.rails, ...garden.rails]) rails.add(...q); for (const q of lift.beams) rails.add(...q);
const RIDES = rides(); tops = createTops({ rides: () => RIDES, rails, solids, around, heightAt: terrainHeight, bodies: () => [...house.L.map((h) => ({ root: h.root, x: h.x, z: h.z, R: 8, low: 1.5 })), { root: manor.root, x: manor.x, z: manor.z, R: 22, low: 3, guard: true }, ...tents.bodies()] });
spray = createSplash({ scene, camera, waterY: WATER_Y, calm: CALM, sound, tint: () => shared.uTint.value, hear: (x, z, fn, far) => (Math.hypot(x - player.x, z - player.z) < 0.5 ? fn() : bus.hear(x, z, fn, far)) });
// ───────── 젖음과 마름 ─────────
wet = createWet({
  player, sound, calm: CALM, toast, spots: shared.uSoak.value, homes: () => house.L, tents: () => tents.all, fires: () => [FIRE, ...wood.allFires()], boats: () => [...boat.parked, ...(boat.aboard ? [boat.ride || boat.S] : []), ...[...boat.fleet.values()].filter((b) => b.in && b !== boat.ride)].filter((b, i, l) => l.indexOf(b) === i),
  pour, mine: (b) => b === boat.S || b === boat.ride, swimming: () => !!dip?.on, rain: () => wx.amount, inside: () => !!(tent.inside || house.rooms.inside), warm: (x, z) => [FIRE, ...wood.fires()].some((f) => !f.out && Math.hypot(f.x - x, f.z - z) < 5) || (Math.hypot(x - VOLC.x, z - VOLC.z) < VOLC.lava + 14 && player.y > 0),
  cooking: (f) => cook.active && Math.hypot(player.x - f.x, player.z - f.z) < 6, hear: (x, z, fn, far) => bus.hear(x, z, fn, far), smoke: (f) => wood.puffAt(f.x, f.y + 0.5, f.z), spray: (x, y, z, n) => spray.drip(x, y, z, n),
  pal: () => { const m = mongsil?.pal; return m && m.mesh.visible ? { x: m.x, y: m.y, z: m.z, wet: m.deck == null && groundAt(m.x, m.z) < WATER_Y - 0.3 } : null; }, shaken: () => { const m = mongsil.pal; if (m) mongsil.act(m, 'happy', 0.9); },
});
const soaked = (x, z, k) => { if (k > 0.25) wet.splash(x, z, 0.6 + 1.6 * k, 0.42 * k, WATER_Y); return k; }; // 크게 뛰어들면 둘레가 젖는다
/** 헤엄칠 때의 바닥과 설 곳. 물낯보다 한참 높은 다리 밑은 지나갈 수 있다 */
const bedAt = (x, z) => { const h = groundAt(x + 1e-6, z); return h > WATER_Y + 1.6 ? terrainHeight(x, z) : h; };
dip = createSwim({
  player, waterY: WATER_Y, calm: CALM, sound, floor: bedAt, deck: bedAt, open: (x, z) => !lakeAt(x, z), clamp: seaClamp, time: () => wood.days() * DAY_SECONDS,
  collide: (x, z, dt) => ooze(x, z, collide(x, z, 0.35, true), dt), free: (x, z, y) => park.free(x, z, y), edge: (dx, dz, y) => park.edgeFrom(dx, dz, y), hoist: (...a) => park.hoist(...a), tow: (x, z) => glide.tow(x, z),
  hulls: () => [...(ship && !ship.on ? [{ ...hull(ship.S.x, ship.S.z, ship.S.dir, LINER), v: Math.hypot(...ship.moving) }] : []), ...(sea?.hulls || []).map((h) => ({ ...h, v: 2 })), ...boat.parked.map((b) => ({ ...hull(b.x, b.z, b.dir, ROWER), v: 0 })), ...[...boat.fleet.values()].filter((b) => b.in).map((b) => ({ ...hull(b.x, b.z, b.dir, ROWER), v: 2 }))],
  splash: (x, z, o) => soaked(x, z, spray.hit(x, z, o)), ring: (x, z, s, d) => spray.wave(x, z, s, d), push: (x, z) => { vx = x; vz = z; },
  entered() { vx = vz = 0; player.onGround = false; foot = null; if (sitting) setSitting(false); if (menu) closeMenu(); wx.snow.stop(); wood.stopChop(); if (wood.placing) wood.stopPlace(); house.stop(); if (toys.aiming) toys.stop(); if (road.busy) road.finish(); park.drop(); const sea = dip.sea; if (!swam[sea ? 1 : 0]) { swam[sea ? 1 : 0] = true; toast(sea ? '🏊 WASD 헤엄 · Shift 빠르게 · Space 솟기 · E 구조대 부르기' : '🏊 WASD 헤엄 · Shift 빠르게 · Space 솟기', 5200); } },
  left() { camY = null; sound.swim('out'); },
});
glide = createGlide({
  inSea: () => dip.sea, swimming: () => dip.on, toSwim(v, x, z) { dip.begin(v, x, z); },
  ...stageKit, scene, player, camera, shared, kit: house.kit, makeTexture, playerTex, billboardMaterial, quad, waterY: WATER_Y, heightAt: terrainHeight, collide, tall: tallAt, far: () => scene.fog.far, tint: () => shared.uTint.value, inside: () => !!tent.inside, cheer: () => mongsil.cheer(), pixels: () => renderer.domElement.height / 2 / Math.tan(camera.fov * Math.PI / 360),
  floor: (x, z) => (ship.ground(x, z) > -99 ? terrainHeight(x, z) : solidAt(x + 1e-6, z)), // 내 발밑이 아니라 그 자리의 바닥
  wet: (x, z) => terrainHeight(x, z) < WATER_Y - 0.7 && !lakeAt(x, z) && seaEdge(x, z) > 3 && !onDock(x, z, 1.2) && bridgeY(x, z, 1.4) < -90 && pierHeight(piers, x, z) < -98,
  shore: (x, z) => { if (terrainHeight(x, z) < WATER_Y + 0.15) return false; const c = collide(x, z, 0.5); return c.x === x && c.z === z; },
  tied: () => !!(tent.inside || sitting || onStage() || tower.up || fishing.active || gaze.active || road.busy || house.busy || wood.busy || wx.snow.busy || toys.busy || ship?.on || air?.on || lift?.on || sea?.on || boat.aboard || rider()),
  below, last: () => dry, time: () => wood.days() * DAY_SECONDS, hill: (x, z) => lands.zone(x, z).wind, leaf: () => wx.leafTex, camDist: () => camDist, camYaw: () => camYaw, deckY: () => ship.deckY(), deckAt: (x, z, y) => ship.topAt(x, z, y), overDeck: (x, z) => ship.under(x, z), shipOn: () => ship.on, onShip: () => ship.dropIn(), puddle: (x, z) => bareAt(x + 1e-6, z) < WATER_Y - 0.02,
  splash: (x, z, o) => soaked(x, z, spray.hit(x, z, o)), step: (x, z, dt) => { const c = tower.near() ? tower.walk(x, z, true) : ooze(x, z, collide(x, z, 0.4, true), dt); return tops.wall(c.x, c.z, player.y) ? { x: player.x, z: player.z } : c; },
  falling(on, q) { if (on) { if (road.busy) road.finish(); wood.stopChop(); if (wood.placing) wood.stopPlace(); house.stop(); wx.snow.stop(); } keys.delete('KeyX'); if (on) { if (sitting) setSitting(false); wx?.snow.stop(); vx = vz = 0; } else { vx = q.vx * 0.6; vz = q.vz * 0.6; } },
  post: (o) => net?.post({ t: 'glide', ...o }), folk: (id) => net?.folk.get(id),
  pal: () => { const m = mongsil.pal; return m && { name: mongsil.nameOf(m), act: (p, s) => mongsil.act(m, p, s), emote: (k) => mongsil.emote(k, m.x, m.y + m.size, m.z, 3), move: (q) => { const s = mongsil.spot(q); m.x = s.x; m.z = s.z; m.vx = m.vz = 0; m.deck = null; } }; },
  boarded(on) { if (sitting) setSitting(false); wx?.snow.stop(); vx = vz = 0; keys.clear(); if (view === 'third') camDistTarget = on ? Math.max(camDistWanted, 10) : camDistWanted; },
});
snowplay = createSnowplay({ ...stageKit, crash: hit, scene, player, shared, makeTexture, billboardMaterial, quad, dummy, heightAt: terrainHeight, groundAt, collide, camYaw: () => camYaw, pitch: () => camPitch, inside: () => !!tent.inside, sit: () => setSitting(true), sitting: () => sitting, cheer: () => mongsil.cheer() }, frost.bunnies);

// ───────── 오카리나 ─────────
song = createMelody({ locked: () => locked, menu: (o) => setTimeout(() => openMenu({ ...o, at: () => null, ok: () => !!house.rooms.piano })), atPiano: () => !!house.rooms.piano, rooms: () => house.rooms, ...stageKit, player, groundAt, waterY: WATER_Y, mong: () => mongsil, camYaw: () => camYaw, free: (m) => seek.who !== m, away: () => tent.inside || sitting || onStage(), note: (k, n) => diary.note(k, n) });

// ───────── 숨바꼭질 ─────────
seek = createSeek({ ...stageKit, player, trees: () => treeList.filter((q) => !q.gone && wood.S.felled[q.id] === undefined), groundAt, waterY: WATER_Y, mong: () => mongsil, camYaw: () => camYaw, away: () => tent.inside || sitting || onStage(), note: (k, n) => diary.note(k, n), cheer: () => mongsil.cheer() });

// ───────── 물수제비와 풍등 ─────────
toys = createToys({ ...stageKit, seeded: mulberry32, THREE, scene, quad, flat, makeTexture, billboardMaterial, dummy, player, waterY: WATER_Y, heightAt: terrainHeight, icy: (x, z) => ice.icy(x, z), camYaw: () => camYaw, sitting: () => sitting, night: () => nightAmt, raining: () => wx.amount > 0.3, cheer: () => mongsil.cheer(), note: (k, n) => diary.note(k, n) });

// ───────── 흙길 ─────────
road = createRoad({ ...stageKit, paths: PATHS, tex: shared.uRoad.value, player, half: WORLD_HALF, burst: (...a) => wood.burst(...a), away: () => tent.inside || sitting || bot.on || onStage() || fishing.active || !!(air?.on || lift?.on || sea?.on || glide?.on),
  blocked: (x, z) => (bus.yard(x, z) ? `${bus.yard(x, z)} 앞마당이에요. 집주인만 길을 낼 수 있어요` : isleAt(x, z) ? `${isleAt(x, z).name}에는 길을 낼 수 없어요` : terrainHeight(x, z) < WATER_Y + 0.3 || pierHeight(piers, x, z) > -99 ? '물가에는 길을 낼 수 없어요' : tramp.onBed(x, z, 0.8) ? '트램펄린 아래에는 길을 낼 수 없어요' : Math.hypot(x - tower.x, z - tower.z) < 5.6 ? '등대 바로 앞에는 길을 낼 수 없어요' : Math.abs(x - manor.x) < 14.5 && z > manor.z - 10.5 && z < manor.z + manor.end + 1 ? '대저택 바로 앞에는 길을 낼 수 없어요' : inMaze(x, z, 1) ? '미로 안에는 길을 낼 수 없어요' : inGarden(x, z, 1) ? '꽃밭 안에는 길을 낼 수 없어요' : '') });

// ───────── 산책 일기와 사진기 ─────────
diary = createDiary({
  ...stageKit, goods: GOODS, player, dish: (k) => cook.book.find((d) => d.id === k), journal: () => journal, dishes: () => cook.made, friends: () => mongsil.all.filter(mongsil.friend).map((m) => ({ id: m.id, name: mongsil.nameOf(m) })), sky: () => Object.values(gaze.log.found).reduce((a, b) => a + b, 0), rains: () => wx.S.rains, bows: () => wx.S.bows,
  isFish: (k) => !!FISH[k], isMade: (k) => !!MADE[k], resting: () => sitting && !fishing.active, canShoot: () => locked && !tent.inside && !onStage() && !menu, cheer: () => mongsil.cheer(),
  zoom: (k) => { camera.fov = 2 * Math.atan(Math.tan(settings.fov * Math.PI / 360) / k) * 180 / Math.PI; camera.updateProjectionMatrix(); },
  where() { const L = Object.entries(placeList()).map(([n, p]) => [n, Math.hypot(p.x - player.x, p.z - player.z)]).sort((a, b) => a[1] - b[1])[0]; return `${L && L[1] < 45 ? L[0] : '들판'} · ${wx.snow.amount > 0.3 ? '눈 오는 ' : wx.snow.cover > 0.6 ? '눈 쌓인 ' : wx.amount > 0.3 ? '비 오는 ' : wx.bow > 0.4 ? '무지개 뜬 ' : ''}${dayName().split(' ').slice(1).join(' ')}`; },
});

// ───────── 클로드 조작 ─────────
const bubble = { until: 0, v: new THREE.Vector3() };
function placeBubble(t) {
  const el = $('bubble'), on = t < bubble.until; el.classList.toggle('on', on); if (!on) return;
  if (gaze.active) bubble.v.set(0, -0.35, 0); else if (tent.inside) bubble.v.set(...tent.head()).project(tent.cam); else bubble.v.set(player.x, player.y + (sitting ? 1.75 : 2.25), player.z).project(camera);
  el.style.left = `${(bubble.v.x + 1) * 50}%`; el.style.top = `${(1 - bubble.v.y) * 50}%`;
}
const pierNames = ['쉼터 낚시터', '벚꽃 낚시터', '북쪽 낚시터', '남쪽 낚시터'];
const PLACES = { 쉼터: { x: 0, z: 5, yaw: 0 }, 꽃밭: garden.front, '벚꽃 골짜기': { x: bloomSpot.x + 2, z: bloomSpot.z + 2 }, '높은 언덕': highSpot, ...Object.fromEntries(piers.map((p, i) => [pierNames[i], { x: p.x + p.dx * 7.8, z: p.z + p.dz * 7.8, yaw: Math.atan2(-p.dx, -p.dz) }])), 등대: tower.front, get 텐트() { return tent.front(); } }, placeList = () => PLACES;
// ───────── 그곳에만 있는 것 ─────────
rare = createRare({
  THREE, scene, quad, dummy, makeTexture, billboardMaterial, player, pickups, trees: treeList, places: PLACES, sound, toast, calm: CALM, half: WORLD_HALF, waterY: WATER_Y, heightAt: baseHeight, groundAt, inland: lakeAt, seeded: mulberry32,
  blocked: (x, z) => { const c = collide(x, z, 0.7); return c.x !== x || c.z !== z || inGarden(x, z, 0.8) || pierHeight(piers, x, z) > -99; }, days: () => wood.days(), night: () => nightAmt, icy: () => ice.solid, burst: (...a) => wood.burst(...a), cheer: () => mongsil.cheer(), away: () => tent.inside, busyNow: () => onStage() || tent.inside || gaze.active,
});

//  바다 건너 섬: 가까워지면 조금씩 만들고 멀어지면 치운다
for (const q of [...volc.trees, ...frost.firs]) addObstacle(q.x, q.z, q.r * 0.8).top = q.y + q.h; for (const [l, k] of [[volc.rocks, 0.66], [frost.rocks, 0.96]]) for (const q of l) Object.assign(addObstacle(q.x, q.z, q.r * 0.8), { stand: true, top: q.y + q.r * k }); addObstacle(SNOW.fire.x, SNOW.fire.z, 0.75);
for (const [A, D] of [[volc, VOLC_ITEMS], [frost, SNOW_ITEMS]]) for (const type of Object.keys(D)) A[type].forEach((q, index) => { const d = D[type]; pickups.push({ type, isle: true, mesh: null, index, x: q.x, z: q.z, y: q.y, s: d.size, aspect: d.w, takenAt: 0 }); });
let boomAt = -1; const isleV = { uClock: { value: 0 }, uNight: { value: 0 }, uWetV: { value: 0 } }, islePic = { obsidian: () => obsidianTex(), flameflower: () => flameflowerTex(), snowcrystal: () => snowcrystalTex(), winterberry: () => winterberryTex() };
const GN = 'float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cell(i), cell(i + vec2(1, 0)), f.x), mix(cell(i + vec2(0, 1)), cell(i + vec2(1, 1)), f.x), f.y); }'; // 땅결에 쓰는 부드러운 얼룩
regions = createRegions({ inside: isleAt, scene, camera, shared, heightAt: terrainHeight, isles: [{ ...ISLES[0], paint: paintVolcano(valueNoise), uniforms: isleV, pars: `uniform float uNight; ${GN}`, white: `uSnow * smoothstep(${(VOLC.lava + 3).toFixed(1)}, ${(VOLC.lava + 16).toFixed(1)}, distance(vAt.xz, vec2(${VOLC.x.toFixed(1)}, ${VOLC.z.toFixed(1)})))`, // 분화구 둘레는 따뜻해서 눈이 안 쌓인다
  color: `{ float eye = distance(cameraPosition, vAt), near = 1.0 - smoothstep(26.0, 60.0, eye); if (near > 0.0) { vec2 p = vAt.xz; float big = gn(p * 0.55), mid = gn(p * 1.9 + 4.0), fine = gn(p * 6.5), ash = smoothstep(0.52, 0.72, big * 0.6 + mid * 0.5); diffuseColor.rgb *= 1.0 + near * ((mid - 0.5) * 0.16 + (fine - 0.5) * 0.13 - ash * 0.10);
    float w = max(length(fwidth(p)) * 2.0, 0.02); for (int i = 0; i < 2; i++) { float k = i == 0 ? 2.7 : 5.3; vec2 q = p * k + float(i) * 3.7 + 0.35 * vec2(mid, fine), c = floor(q); float h = cell(c); if (h > 0.62) { float an = cell(c + 9.0) * 6.283; vec2 f = fract(q) - 0.5 - 0.3 * vec2(cell(c + 3.0) - 0.5, cell(c + 5.0) - 0.5); f = mat2(cos(an), sin(an), -sin(an), cos(an)) * f; float r = 0.07 + 0.13 * cell(c + 7.0), a = atan(f.y, f.x), d = length(f * vec2(1.0, 1.2 + 0.5 * cell(c + 2.0))) * (1.0 + 0.16 * sin(a * 3.0 + h * 40.0) + 0.09 * sin(a * 5.0 + h * 90.0)), e = w * k; diffuseColor.rgb *= 1.0 - near * 0.20 * (1.0 - smoothstep(r, r + 0.07 + e, d)); diffuseColor.rgb *= 1.0 + near * (0.16 + 0.24 * cell(c + 11.0)) * (1.0 - smoothstep(r * 0.7, r * 0.7 + 0.03 + e, d)); } } } }`,
  glow: `gl_FragColor.rgb += vec3(1.0, 0.36, 0.12) * (0.12 + 0.5 * uNight) * exp(-max(0.0, distance(vAt.xz, vec2(${VOLC.x.toFixed(1)}, ${VOLC.z.toFixed(1)})) - ${VOLC.lava.toFixed(1)}) * 0.2) * smoothstep(18.0, 23.5, vAt.y);`,
  open: () => import('./volcano-look.js?v=230').then((m) => m.openVolcano({ flat, shadeMat, layFlat: (...a) => { layFlat(...a); return dummy.matrix; }, breath: isleBreath, ready: isleReady, scene, shared, kit: house.kit, V: isleV, calm: CALM, heightAt: terrainHeight, makeTexture, grassTex, billboardMaterial, quad, dummy, items: VOLC_ITEMS, pic: (k) => islePic[k](), pickups, setVisible: setPickupVisible, far: () => scene.fog.far, pixels: () => renderer.domElement.height / 2 / Math.tan(camera.fov * Math.PI / 360) }, volc)) },
  { ...ISLES[1], paint: paintSnow(valueNoise), uniforms: {}, white: '0.0', pars: GN, color: `{ float eye = distance(cameraPosition, vAt), near = 1.0 - smoothstep(30.0, 75.0, eye); if (near > 0.0 && vAt.y > 0.2) { vec2 p = vAt.xz; float warp = gn(p * 0.16) * 5.0 + gn(p * 0.5) * 1.4, wave = sin((p.x * 0.55 + p.y * 1.0) * 1.5 + warp * 2.2), soft = gn(p * 1.1), fine = gn(p * 7.0), on = smoothstep(0.35, 0.65, gn(p * 0.11 + 9.0)); diffuseColor.rgb *= 1.0 + near * (0.022 * wave * on + (soft - 0.5) * 0.03 + (fine - 0.5) * 0.02 * (1.0 - smoothstep(8.0, 24.0, eye))) * vec3(1.15, 1.0, 0.8); vec2 c = floor(p * 9.0); diffuseColor.rgb += near * near * step(0.985, cell(c)) * 0.16 * (1.0 - smoothstep(6.0, 16.0, eye)); } }`, open: () => import('./snowisle-look.js?v=230').then((m) => m.openSnow({ pine: pineMap, flat, shadeMat, layFlat: (...a) => { layFlat(...a); return dummy.matrix; }, breath: isleBreath, ready: isleReady, scene, shared, camera, kit: house.kit, calm: CALM, heightAt: terrainHeight, makeTexture, billboardMaterial, quad, dummy, flameTex, dot: flyTex, items: SNOW_ITEMS, pic: (k) => islePic[k](), pickups, setVisible: setPickupVisible, night: () => nightAmt, inHut: (q) => !tent.inside && Math.hypot(player.x - q.x, player.z - q.z) < SNOW.R }, frost)) }] });
//  모형은 여러 장면에 나눠 만들고, 그림 준비(셰이더)도 미리 해 둬서 가까이 갈 때 멈칫하지 않는다
function isleBreath() { return new Promise((ok) => { requestAnimationFrame(() => ok()); setTimeout(ok, 60); }); }
async function isleReady(root) { try { await Promise.race([renderer.compileAsync(root, camera, scene), new Promise((ok) => { setTimeout(ok, 3000); })]); } catch (_) { /* 바로 그려도 된다 */ } root.visible = true; }
let hotAt = -999; // 화산섬에서: 용암과 온천 소리, 가까이 가면 몽실이가 따뜻해한다
function isleStep(dt, t) {
  isleV.uClock.value = wood.days() * DAY_SECONDS % 48960; isleV.uNight.value = nightAmt; isleV.uWetV.value = wx.amount; regions.update(dt, t);
  const out = !tent.inside, d = Math.hypot(player.x - VOLC.x, player.z - VOLC.z, (player.y - VOLC.lavaY) * 1.3), s = Math.hypot(player.x - VOLC.spa.x, player.z - VOLC.spa.z); sound.isle(out ? Math.max(0, 1 - (d - 8) / 34) : 0, out ? Math.max(0, 1 - s / 16) : 0);
  { const q = Math.floor(isleV.uClock.value / 48), gap = Math.hypot(player.x - VOLC.x, player.z - VOLC.z); if (q !== boomAt) { if (boomAt >= 0 && !CALM && out && gap < 150 && isleV.uClock.value % 48 < 4) sound.erupt((1 - gap / 150) ** 1.3); boomAt = q; } sound.fog(out && tower ? Math.max(0, 1 - Math.hypot(player.x - tower.x, player.z - tower.z) / 170) : 0); }
  if (out && d < 14 && !air.on && !lift.on && t - hotAt > 240) { hotAt = t; toast('🌋 용암이 천천히 숨을 쉬어요. 볼이 따끈따끈해요', 4200); mongsil.cheer(); }
}
const inSpa = (x, z) => Math.hypot(x - VOLC.spa.x, z - VOLC.spa.z) < VOLC.spa.r - 0.4;
function bathe() { const q = VOLC.spa, a = Math.atan2(player.z - q.z, player.x - q.x); player.x = q.x + Math.cos(a) * 2.5; player.z = q.z + Math.sin(a) * 2.5; player.y = groundAt(player.x, player.z); player.vy = 0; vx = vz = 0; player.onGround = true; player.yaw = Math.atan2(player.x - q.x, player.z - q.z); setSitting(true); sound.fish('plop'); mongsil.cheer(); toast('♨️ 따뜻한 물에 몸을 담갔어요. 하아…', 3600); }
Object.assign(PLACES, { '깊은 숲': rare.areas.깊은숲, '소나무 숲': rare.areas.소나무숲 });
cinema = FILM ? (await import('./cinema.js?v=230')).createCinema({ THREE, player, keys, camera, waterY: WATER_Y, floor: groundAt, fire: FIRE, pal: () => mongsil.pal, palTo(x, z) { const m = mongsil.pal; if (m) { m.x = x; m.z = z; m.y = groundAt(x, z); m.vx = m.vz = 0; } }, setDay(v) { dayT = v; }, sitting: () => sitting, sit: (v) => setSitting(v), start: () => sound.start(), volume: (v) => sound.setVolume(v), get ship() { return ship; }, get lift() { return lift; }, get glide() { return glide; }, get bike() { return bike; }, get sled() { return sled; }, get tower() { return tower; } }) : null;
const bot = createBot({
  player, half: WORLD_HALF, waterY: WATER_Y, groundAt, collide, pickups, goods: GOODS, nearest: nearestPickup, tryPickup, fishing, setSitting, closeLetter,
  garden, places: PLACES, tent, mongsil, gaze, cook, wood, craft, made: MADE, fire: FIRE, scoop,
  diary, toys, seek, song, snow: wx.snow, raining: () => wx.amount > 0.4, rainbow: () => wx.bow > 0.6, bowYaw: () => { const s = sky.u.uSunDir.value; return Math.atan2(s.x, s.z) + 0.5; },
  sitting: () => sitting, time: () => dayName(), letterText: () => $('letterText').textContent,
  dayKey: () => dayKey(), met: (type) => journal[type] > 0, count: (type) => bag.reduce((n, it) => n + (it?.type === type ? it.n : 0), 0),
  canHold: (type) => bag.some((it) => !it || (it.type === type && it.n < STACK_MAX)),
  bag: () => bag.filter(Boolean).reduce((o, it) => { const n = GOODS[it.type].name; o[n] = (o[n] || 0) + it.n; return o; }, {}),
  journal: () => `${BOOK.filter((k) => journal[k] > 0).length}/${BOOK.length}, 편지 ${fishLog.letters.length}/${LETTERS.length}`,
  badge(text, auto) {
    $('claude').classList.toggle('on', !!text); $('claude').inert = !text; if (text) { setText($('claudeText'), text); setText($('claudeWho'), auto ? '자동 산책' : '클로드'); }
    $('autoSwitch').setAttribute('aria-checked', String(!!text && !!auto));
    $('autoSwitch').hidden = !auto;
  },
  say(text, sec) { $('bubble').textContent = text; bubble.until = clock.elapsedTime + sec; }, refresh: setOverlay,
});
if (LOCAL) window.mongeul = bot.api; // 시험용 창구는 이 Mac에서만 연다
//  자동 산책 스위치: 메뉴, 오른쪽 위, P 키
function toggleAuto() {
  if (!bot.auto && lift.on) { toast('케이블카에서 내린 뒤 자동 산책을 켤 수 있어요'); return; }
  if (!bot.auto && air.on) { toast('열기구에서 내린 뒤 자동 산책을 켤 수 있어요'); return; }
  if (!bot.auto && rider()) rider().leave();
  if (!bot.auto && (boat.aboard || ship.on)) { toast('배에서 내린 뒤 자동 산책을 켤 수 있어요'); return; }
  sound.start();
  if (bot.auto) { bot.setAuto(false); relock(); setOverlay(); return; }
  journalOpen = false; bagOpen = false; pausedByEsc = false;
  bot.setAuto(true); unlock(); pausedByEsc = false; setOverlay();
}
pause = createPause({ $, sound, note: (t) => toast(t), pals: MULTI && { list: () => net?.people() || [], far: (id, on) => { if (!net?.far(id, on)) toast('연결된 뒤에 할 수 있어요'); }, report: (id, k) => { if (!net?.report(id, k)) toast('연결된 뒤에 할 수 있어요'); }, why: () => net?.why || {}, boss: () => !!net?.boss(), perms: (id) => { showDesk(true); if (!net.desk.focus(id)) toast('이 사람의 권한은 바꿀 수 없어요'); } }, apply: applySettings, view: { get: () => view, set: setView, locked: () => camp.inside || gaze.active }, fullscreen: toggleFullscreen, auto: { on: () => !!bot.auto, toggle: toggleAuto }, resume });
applySettings(settings);
window.addEventListener('resize', () => applySettings(settings));
$('autoSwitch').addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); toggleAuto(); });
//  창이 가려져 화면 갱신이 멈춰도, 클로드가 조작하는 동안에는 게임 시간이 흐르게 한다.
setInterval(() => {
  if (!bot.on || performance.now() - lastRender < 120 || (document.hidden && bot.auto)) return;
  let d = Math.min(clock.getDelta(), 1.2); bus.frame = performance.now();
  while (d > 0.001) { step(Math.min(d, 0.05)); d -= 0.05; }
}, 50);

let lastRender = 0;
//  로딩 화면: 풍경이 몇 장 그려지고, 함께하기면 방에 들어가거나 이름 창이 열릴 때 걷는다. 연결이 늦으면 6초까지만 기다린다
let loading = $('loading'), drawn = 0, drawnAt = 0;
function ready(now) {
  if (busy()) { drawnAt = 0; return; } // 오프닝이 끝날 때까지
  drawnAt ||= now; if ((drawn += 1) < 4 || (net && $('joinForm').hidden && ['off', 'wait', 'lost'].includes(net.state) && now - drawnAt < 6000)) return;
  const el = loading; loading = null; el.classList.add('gone'); setTimeout(() => el.remove(), 600);
}
let talliedAt = 0;
/** 접속자 집계: 1초에 네 번, 지금 무엇을 하는지만 본다. 자동 산책이 한 일은 세지 않는다 */
function tally(now) {
  if (cinema || loading || spook?.on || now - talliedAt < 250) return; const dt = talliedAt ? (now - talliedAt) / 1000 : 0; talliedAt = now; if (net && bus.id < 0) return;
  playing(dt, bot.on ? {} : { tower: tower.up, fall: glide.falling, glide: glide.on && !glide.falling, climb: park.busy, swim: dip.on, bike: bike.on, sled: sled.on, boat: boat.aboard, ship: ship.on, air: air.on, lift: lift?.on, sea: sea?.on, race: race.on, tramp: tramp.on, fish: fishing.active, cook: cook.active, house: house.rooms.inside, tent: tent.inside && !house.rooms.inside });
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  //  마우스를 놓고 설명·가방·도감을 보는 동안에는 30프레임으로 낮춰 전력을 아낀다.
  if (!locked && !mapOpen && !bot.on && !cinema && now - lastRender < 31) return; // 자동 산책은 보고 즐기는 것이라 낮추지 않는다
  lastRender = now; bus.frame = now; tally(now);
  //  콜백이 불린 때가 아니라 화면이 바뀌는 때(now)로 재야, 주사율이 높아도 걸음 폭이 고르다. 많이 밀리면 나눠서 따라잡는다
  let left = Math.min(0.15, Math.max(0, (now - clock.oldTime) / 1000)); clock.oldTime = now; clock.elapsedTime += left;
  do { step(Math.min(left, 0.05)); left -= 0.05; } while (left > 0.001);
  cullStep(); easeStep(now, !!cinema || !locked || mapOpen || !!loading);
  if (cook.covered || craft.covered) return; // 요리 화면이 덮고 있으면 뒤 풍경은 멈춘 그림으로 둔다
  if (tent.inside) tent.render(renderer, scene); else renderer.render(scene, camera); diary.after(renderer.domElement); if (loading) ready(now);
}
renderJournal();
setOverlay();
requestAnimationFrame(frame);
{ //  선물 링크: 한 번 쓰면 주소에서 지워 새로 고쳐도 또 받지 않는다
  const u = new URL(location.href), k = u.searchParams.get('gift'); if (k) { u.searchParams.delete('gift'); history.replaceState(null, '', u); setTimeout(() => { const h = house.gift(k); if (h && !tent.inside) player.yaw = camYaw = Math.atan2(player.x - h.x, player.z - h.z); }, 1200); }
}
//  선택 로그인과 기록 보존. 로그인한 적이 없으면 아무것도 불러오지 않는다
const account = createAccount({ toast, playing: () => locked, star: (k, on) => dress.star(k, on) }); account.start();
//  함께하기(주소에 multi=1): 이름을 정하고 방에 들어간다
if (new URL(location.href).searchParams.get('multi') === '1') {
  const desk = createDesk($('deskBody'), (o) => net.post(o, true), false, () => settings.cast, { on: () => !!spook?.on, turn: () => { showDesk(false); haunt(); } }); for (const [id, on] of [['seatYes', true], ['seatNo', false]]) $(id).addEventListener('click', () => boat.crew.answer(on));
  //  남이 치는 피아노: 같은 집 안이면 거리와 층에 따라, 밖이면 벽 너머로 작게
  const pianoFrom = (q, n, len, midi) => { const R = house.rooms, r = q.room, ring = () => (midi ? sound.key(n, n < 60 ? 0.38 : 0.9, len) : sound.piano(n, len)); if (R.home?.fixed && r) { const up = Math.abs((r.y || 0) - R.me.y) > 1.3, d = Math.hypot(r.x - R.me.x, r.z - R.me.z); sound.at((up ? 0.5 : 1) / (1 + d * 0.13), ring); if (!up && !(midi && n < 60)) R.mark('note', 1, r.x, r.y || 0, r.z); } else if (!tent.inside) bus.hear(q.x, q.z, () => sound.at(0.45, ring), 34); };
  spook = createGhost({ player, keys, floor: solidAt, water: WATER_Y, land: landNear, toast, sound });
  net = createNet({ atop, atopSpot, ghosted: (on) => { spook.set(on); camY = null; }, race: () => race, sea: () => sea, stamps: () => stamps, gate: () => sights.gate, xmas(m) { if (m.t === 'xm' && !m.on) return; season.light(); xmasReady.then((q) => q?.got(m)); }, pianoFrom, changed: () => pause.people(), marks, tramp, warped, sound, may, wood: () => wood, garden, mong: () => mongsil, toys: () => toys, myTent: () => camp.pos, tents, addObstacle, dropObstacle, stepAt, away: () => tent.inside, tint: () => shared.uTint.value, skin: (...a) => mongsil.skin(...a), size: (c) => mongsil.sizeOf(c), palRatio: mongsil.ratio, palSeat: (id) => { const K = net?.folk.get(id)?.deck, U = air.crew.palOf(id, K) || lift.crew.palOf(id, K); return U || (K && sea.crew.has(id) ? sea.crew.palOf(id, K) : K ? ship.crew.palOf(K) : boat.crew.palOf(id) || bike.crew.palOf(id) || sled.crew.palOf(id) || glide.crew.palOf(id)); }, scene, player, toast, calm: CALM, camera, playerTex, bodyMaterial, billboardMaterial, quad, flat, shadeMat, groundAt, tall: (x, z) => Math.hypot(x - tower.x, z - tower.z) < 7, layFlat: (...a) => { layFlat(...a); return dummy.matrix; }, doll: () => stamps?.worn ?? -1, body: () => playerLook.body, wear: (o) => Object.assign(playerLook, o), house: house.net, road, wx, desk, bike: () => bike, sled: () => sled, glide: () => glide, snowplay: () => snowplay, boat: () => boat, ship: () => ship, air: () => air, lift: () => lift, fishing, pick: netPick, fishName: (k) => (k === 'letter' ? '유리병 편지' : FISH[k]?.name), waterY: WATER_Y, camYaw: () => camYaw, bye: (why, text) => { if (deskOpen) showDesk(false); if (menu) closeMenu(); bagOpen = journalOpen = mapOpen = false; $('joinForm').hidden = false; unlock(); keys.clear(); setOverlay(); $('netSay').textContent = text; $('netName').focus({ preventScroll: true }); if (why === 'name') $('netName').select(); } }); house.net.link(net.post); road.link(net.post);
  const f = $('joinForm'), box = $('netName'), say = (t) => { $('netSay').textContent = t; }; try { box.value = localStorage.getItem('fow:net:v1') || ''; } catch (_) { /* 없으면 빈칸 */ }
  for (const el of [f, $('deskWin')]) for (const k of ['click', 'mousedown', 'pointerdown', 'wheel']) el.addEventListener(k, (e) => e.stopPropagation()); for (const k of ['keydown', 'keyup']) f.addEventListener(k, (e) => e.stopPropagation());
  $('deskClose').addEventListener('click', () => showDesk(false));
  const page = new URL(location.href).searchParams, put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* 저장 불가 시 이번 판에만 */ } }, asWho = (q) => { put('fow:as:v1', q); go(async () => ({ test: q })); }, clean = (q) => (q || '').replace(/[^a-z0-9]/g, '').slice(0, 12);
  const go = (id) => { const n = box.value.trim(); if (!n) { say('이름을 먼저 적어 주세요'); box.focus(); return; } try { localStorage.setItem('fow:net:v1', n); } catch (_) { /* 저장 불가 시 이번 판에만 */ } f.hidden = true; box.blur(); say(''); net.join(n, id, page.get('ghost') === '1'); };
  //  들어온 뒤 다시 이어질 때도 처음과 같은 신분으로. 로그인은 하고 싶은 사람만(joinAcct)
  f.addEventListener('submit', (e) => { e.preventDefault(); if (!$('netTest').hidden && new URL(location.href).searchParams.get('as')) { asWho(clean(page.get('as')) || 'a'); return; } /* 시험 서버에서 as=이름으로 열었으면 엔터를 눌러도 그 시험 계정으로 */ put('fow:as:v1', ''); let guest = null; go(async () => { if (guest === null) { await account.start(); guest = !account.linked; } return guest ? { guest: account.guestKey() } : account.id(); }); });
  $('netTest').addEventListener('click', () => asWho(clean(page.get('as')) || Math.random().toString(36).slice(2, 8)));
  //  빠른 입장: 이 브라우저로 들어온 적이 있으면 묻지 않고 같은 이름·같은 신분으로. 들어가지 못하면 bye가 이름 창을 연다. 바꾸고 싶으면 메뉴의 '이름 바꾸기'
  let past = '', ask = false; try { past = localStorage.getItem('fow:as:v1') || ''; ask = !!sessionStorage.getItem('fow:ask'); sessionStorage.removeItem('fow:ask'); } catch (_) { /* 처음 온 것으로 친다 */ }
  const quick = !ask && !!box.value.trim(); if (!quick) { f.hidden = false; box.focus(); }
  testServer().catch(() => false).then((on) => { $('netTest').hidden = !on; if (!quick || !f.hidden) return; const q = on && (clean(page.get('as')) || clean(past)); if (q) asWho(q); else f.requestSubmit(); });
  $('pauseName').hidden = false; $('pauseName').addEventListener('click', () => { try { sessionStorage.setItem('fow:ask', '1'); } catch (_) { /* 저장 불가 */ } location.reload(); });
}
//  크리스마스 철: 켜졌을 때 한 번만 불러온다. 철이 아니면 파일도 읽지 않는다
season.onXmas(() => { import('./xmas.js?v=230').then(({ createXmas }) => { xmas = createXmas({
  THREE, scene, player, camera, shared, makeTexture, kit: house.kit, toast, sound, calm: CALM, heightAt: terrainHeight, night: () => nightAmt, far: () => shared.uFogFar.value, height: () => renderer.domElement.height, inside: () => !!tent.inside, glowTex: flyTex, pickups, setVisible: setPickupVisible,
  lamps: LANTERNS.slice(0, 5).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])).map(([x, z]) => [x, terrainHeight(x, z) + 2.36, z]), docks: DOCKS.map((q) => ({ ...q, y: WATER_Y })),
  rail: tower.rail, eaves: manor.eaves, deck: ship.rails, shipBody: ship.root.children[0], block: (x, z, r) => addObstacle(x, z, r), clear: (x, z, r) => clearSpot(x, z, r), keep: (...a) => KEEP.push(a), open: (x, z) => { const c = collide(x, z, 0.5); return c.x === x && c.z === z && !inGarden(x, z); },
  vacant: (x, z, home, put) => house.L.every((h) => Math.hypot(h.x - x, h.z - z) >= home) && wood.S.things.every((q) => Math.hypot(q.x - x, q.z - z) >= put) && !(camp.pos && Math.hypot(camp.pos.x - x, camp.pos.z - z) < 4.5),
  count: countOf, take: takeOne, give: (k) => addToBag(k), nameOf: (k) => GOODS[k].name, iconOf: (k) => GOODS[k].icon, seeds: Object.keys(SEEDS), busy: () => { lastBusy = clock.elapsedTime; }, cheer: () => mongsil.cheer(), forced: () => /xmas=on/.test(location.search) || !!net,
}); xmasOpen(xmas); }).catch((e) => { console.error(e); xmasOpen(null); }); });
//  서버가 쓸 땅 자료(server/land.js)를 뽑는다: 4m 칸마다 설 수 있는 가장 높은 곳, 걸어서 못 가는 깊은 물, 줍기 자리. 만드는 법은 server/land-make.mjs
//  섬 하나의 땅 자료(server/land-volcano.js 등). 처음 섬들의 자료와 따로 둔다
function isleData(k) {
  const q = ISLES.find((o) => o.k === k), C = 4, N = Math.ceil(q.r * 2 / C), x0 = q.x - N * C / 2, z0 = q.z - N * C / 2; let s = ''; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { let top = -99; for (let v = -1; v <= 5; v += 1) for (let u = -1; u <= 5; u += 1) top = Math.max(top, terrainHeight(x0 + i * C + u, z0 + j * C + v)); s += String.fromCharCode(top < WATER_Y - 0.6 ? 0 : Math.min(255, Math.max(1, Math.ceil((top + 4) * 5)))); }
  return { k, cell: C, n: N, x0, z0, map: btoa(s), spots: pickups.filter((p) => p.isle && isleAt(p.x, p.z) === q).map(pickKey).sort().join(' ') };
}
function landData() {
  const C = 4, N = WORLD_HALF * 2 / C, b = new Uint8Array(N * N); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { let top = -99; for (let v = -1; v <= 5; v += 1) for (let u = -1; u <= 5; u += 1) { const x = i * C - WORLD_HALF + u, z = j * C - WORLD_HALF + v; top = Math.max(top, baseHeight(x, z), pierHeight(piers, x, z), manor.ground(x, z), sights.ground(x, z), lakeAt(x, z) ? WATER_Y : -99); } b[j * N + i] = top < WATER_Y - 0.6 ? 0 : Math.min(255, Math.max(1, Math.ceil((top + 4) * 5))); }
  let s = ''; for (const v of b) s += String.fromCharCode(v); return { rocks: rocks.filter((q) => !q.cleared && !q.razed).map((q) => `${Math.round(q.x * 10)}:${Math.round(q.z * 10)}:${Math.round(q.s * 5)}`).join(' '), cell: C, half: WORLD_HALF, water: WATER_Y, tower: [tower.x, tower.z], map: btoa(s), spots: pickups.filter((p) => !p.once && !p.isle).map(pickKey).sort().join(' '), trees: treeList.map((q) => `${Math.round(q.x * 10)}:${Math.round(q.z * 10)}:${q.kind}:${q.gone || wood.guarded(q) ? 1 : 0}`).join(' ') };
}
if (LOCAL) window.__fow = { get seaway() { return seaway; }, sights, addToBag, leapOpts, targets, get held() { return held; }, perch, bikeLeap, atop, ship, lift, air, glide, bike, get net() { return net; }, get vxz() { return [vx, vz]; }, get dress() { return dress; }, playerLook, get hit() { return hit; }, lakeBed, rawHeight, get dip() { return dip; }, get wet() { return wet; }, tents, playerMat, fire: FIRE, targets: () => targets(), keys, below, get park() { return park; }, get foot() { return foot; }, get vel() { return [vx, vz]; }, sim: (dt) => outdoorStep(dt, clock.elapsedTime), get tops() { return tops; }, get spray() { return spray; }, get dry() { return dry; }, cinema, ease, isleData, get sights() { return sights; }, get stamps() { return stamps; }, get race() { return race; }, get sea() { return sea; }, moved, get regions() { return regions; }, isleV, volc, get xmas() { return xmas; }, season, get bike() { return bike; }, get sled() { return sled; }, get glide() { return glide; }, lakeAt, solidAt, tallAt, get snowplay() { return snowplay; }, frost, landData, get clouds() { return clouds; }, get net() { return net; }, get tower() { return tower; }, get manor() { return manor; }, get maze() { return maze; }, get tramp() { return tramp; }, get marks() { return marks; }, get boat() { return boat; }, get ship() { return ship; }, get air() { return air; }, get lift() { return lift; }, get pads() { return pads; }, get rare() { return rare; }, get buoys() { return buoys; }, get road() { return road; }, get ice() { return ice; }, get vel() { return [vx, vz]; }, bloomSpot, flyMat, motes, house, solids, collide, diary, toys, seek, song, wx, wood, craft, treeList, cook, gaze, get menu() { return menu; }, get focus() { return focus; }, targets, petals, garden, countOf, tent, mongsil, scene, get bag() { return bag; }, addToBag, get dayT() { return dayT; }, renderer, flySeed, player, pickups, ITEMS, tryPickup, sound, near, camera, setDay(h) { dayT = h / 24; }, sit: setSitting, fishing, piers, groundAt, get fishLog() { return fishLog; }, blossomSpots, terrainHeight, get sitting() { return sitting; }, get view() { return view; } };
