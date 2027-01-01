// 게임과 서버가 함께 쓰는 약속: 집·흙길 자료의 모양과 검사. 화면이나 네트워크를 모르는 순수 코드.
/** 함께하는 월드의 집: 계정마다 한 채. MAX 모두 합쳐, GAP 집 사이 거리, AWAY 자리가 모자랄 때 거둘 수 있는 비운 날수 */
/** 개인 소유: 꽃밭은 한 사람이 PLOTS칸까지, 다 자라고 STALE가 지나면 누구나. 벤 나무토막과 떨군 열매는 LOOT 동안 그 사람 것 */
export const MINE = { PLOTS: 2, STALE: 3 * 864e5, LOOT: 60000 };
/** YARD: 집 둘레의 앞마당. 집주인만 물건을 놓고, 길을 내고, 나무를 벤다 */
export const HOMES = { MAX: 30, GAP: 14, IN: 7, YARD: 7, AWAY: 30, GUEST: 15, GAWAY: 7 /* 로그인 안 한 사람의 집: 모두 합쳐 15채까지, 자리가 모자라면 7일 비운 집부터 */ };
export const DAY = 960, ROOM_ITEMS = 26, ROAD_MAX = 6000, LINE_MAX = 90, EDGE = 420;
const word = (v) => typeof v === 'string' && /^[a-zA-Z][a-zA-Z0-9]{0,15}$/.test(v), fin = (v, m) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= m, r = (v, n) => +v.toFixed(n);
/** 흙길 한 줄의 이름표: 내용이 같으면 어디서나 같다 */
export function roadId(flat) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const v of flat) { a = Math.imul(a ^ (v + 65536), 2654435761); b = Math.imul(b ^ (v + 65536), 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
/** 물고기마다 잡힐 수 있는 크기(cm). fishing.js의 FISH와 같아야 한다 */
export const FISH_CM = { minnow: [3, 6], carp: [14, 28], smelt: [8, 14], trout: [22, 45], puffer: [10, 20], koi: [30, 60], moon: [18, 36], star: [24, 50], drop: [9, 17], cloud: [28, 55], frost: [7, 13], icestar: [20, 42] };
// ── 함께 쓰는 자연과 물건. garden.js·wood.js·mongsil.js의 값과 같아야 한다
/** 놓을 수 있는 물건과 월드 전체 한도 */
export const PUT = { fire: 8, table: 6, bench: 24, nest: 12, lamp: 32, swing: 8, chime: 16, house: 8, xtree: 12, gifts: 12, snowlamp: 16 }, LOOT = { log: 1, acorn: 1, cone: 1 }, FUEL = { start: 0.75, log: 0.4, max: 2 }, TREE_DAYS = 3;
const MIN = 60000, SPOT = [11.25, 3];
export const GARDEN = { N: 12, WET: 5 * MIN, BOOST: 3 * MIN, TYPES: ['flowerRed', 'flowerBlue', 'flowerYellow', 'flowerPurple', 'flowerMongCream', 'flowerMongPink', 'flowerMongMint', 'flowerMongLavender', 'berry', 'mushroom'], span: (t) => (t.startsWith('flowerMong') ? 25 : 15) * MIN, at: (i) => [SPOT[0] + (i % 4 - 1.5) * 1.5, SPOT[1] + (Math.floor(i / 4) - 1) * 1.5] };
export const MONGS = ['c1', 'c2', 'p1', 'p2', 'm1', 'm2', 'l1', 'l2'], MPOSE = ['normal', 'walk', 'happy', 'pet', 'sleep', 'wow', 'shy', 'eat', 'back', 'blink'];
/** 위치와 함께 보내는 자세 번호(f의 위쪽 네 자리) */
export const POSE = { lie: 1, cook: 2, play: 3, seek: 4, bed: 5, chop: 6, craft: 7, roll: 8, hang: 9, vault: 10, tumble: 11, arms: 12, swim: 13, float: 14 };
export const goodLine = (l) => Array.isArray(l) && l.length >= 4 && l.length % 2 === 0 && l.length <= LINE_MAX * 2 + 8 && l.every((v) => Number.isInteger(v) && Math.abs(v) <= EDGE * 10);
/** 집 하나를 검사해 아는 칸만 옮겨 담는다. 이상하면 null */
export function cleanHome(d) {
  if (!d || typeof d !== 'object' || !word(d.k) || !fin(d.x, EDGE) || !fin(d.z, EDGE) || !fin(d.dir, 100) || !Number.isInteger(d.s) || d.s < 0 || d.s > 4 || !word(d.roof) || !word(d.door)) return null;
  const p = {}, yard = {}, few = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).slice(0, 8) : []);
  for (const [k, n] of few(d.p)) if (word(k) && Number.isInteger(n) && n > 0 && n < 100) p[k] = n; for (const [k, n] of few(d.yard)) if (word(k) && n) yard[k] = 1;
  if (!Array.isArray(d.items) || d.items.length > ROOM_ITEMS || !d.items.every((o) => o && word(o.k) && fin(o.x, 20) && fin(o.z, 20) && fin(o.r, 100))) return null;
  return { k: d.k, x: r(d.x, 2), z: r(d.z, 2), dir: r(d.dir, 4), s: d.s, p, items: d.items.map((o) => ({ k: o.k, x: r(o.x, 2), z: r(o.z, 2), r: r(o.r, 4) })), roof: d.roof, door: d.door, yard, lamp: d.lamp !== false, ...(d.lock ? { lock: 1 } : {}) };
}
// ── 역할과 권한. 판정은 서버가 하고, 화면은 이 목록으로 이름만 보여 준다
/** 계정에 보존하는 개인 기록. 사진(fow:photos)은 크고 사사로워 넣지 않는다 */
export const CLOUD_KEYS = ['journal', 'bag', 'intro-seen', 'fish', 'tent', 'mongsil', 'garden', 'sky', 'cook', 'wood', 'weather', 'diary', 'toys', 'seek', 'song', 'home', 'home-stock', 'road', 'rare', 'tower', 'boat', 'bike', 'sled', 'snow', 'gift', 'stamps', 'race', 'glide', 'land', 'look', 'self'].map((k) => `fow:${k}:v1`);
/** 캐릭터 차림: 칸마다 고를 수 있는 수(0은 처음 모습). person.js의 SLOTS와 같아야 한다 */
export const BODY_LOOK = [6, 9, 5, 10, 6, 5, 5, 6, 7, 8, 12, 6, 5, 12, 5, 12, 10, 12, 4, 4, 4, 12, 4, 12];
/** 스트리머 전용 차림: 이름 → { 칸: [번호] }. 번호는 100부터라 모두의 가짓수가 늘어도 겹치지 않는다. 누가 주인인지는 서버만 안다(server/stars.js) */
export const BODY_OWN = { onui: { 1: [100], 3: [100], 4: [100], 9: [100], 14: [100], 16: [100] }, yuha: { 1: [101], 2: [101], 3: [101], 4: [101], 9: [101], 14: [101], 16: [101] } };
const owned = (i, n, star) => (star === '*' ? Object.values(BODY_OWN) : Object.hasOwn(BODY_OWN, star || '') ? [BODY_OWN[star]] : []).some((o) => o[i]?.includes(n));
/** 몽실이 모습: 피부색 칸에 200부터의 번호(털색). 로그인한 사람만 */
export const PAL = 200, PALS = 8;
/** pal: 몽실이 모습도 받아 줄지. star: 전용 차림까지 받아 줄 이름. '*'는 이미 서버가 가린 것을 그릴 때 */
export const cleanBody = (v, star = '', pal = star === '*') => (Array.isArray(v) && v.length === BODY_LOOK.length && v.every((n, i) => Number.isInteger(n) && ((n >= 0 && n < BODY_LOOK[i]) || owned(i, n, star) || (pal && i === 0 && n >= PAL && n < PAL + PALS))) ? [...v] : null);
/** 나무배 꾸밈새: 칸마다 고를 수 있는 수(0 포함). boatdeco.js와 같아야 한다 */
export const BOAT_LOOK = [8, 5, 3, 3, 4], cleanLook = (v) => (Array.isArray(v) && v.length === BOAT_LOOK.length && v.every((n, i) => Number.isInteger(n) && n >= 0 && n < BOAT_LOOK[i]) ? [...v] : null);
/** 권한을 나누는 유형. 로그인하지 않은 사람은 역할은 시청자이지만 권한은 따로 정한다 */
export const loose = (kind) => kind === 'guest' || kind === 'temp', typeOf = (q) => (loose(q.kind) ? 'guest' : q.role), TYPES = { streamer: ['🎙️', '스트리머'], viewer: ['🌱', '로그인한 시청자'], guest: ['👣', '로그인 안 한 사람'] };
/** 관리자 대저택의 자리(manor.js SITES[0])와, 안에 있는 사람이 서 있을 수 있는 거리 */
export const MANOR = { x: -233, z: 230, r: 14 };
/** 열기구: 제자리(y = 그 땅 높이), 묶인 채 떠오르는 높이, 탈 수 있는 사람, 조종할 때의 가장 빠른 속도(옆·위아래. GEARS: 조종하는 사람이 고르는 최대 속도, 초당 m)와 가장 높은 곳. 높이 h는 제자리 땅에서 잰다 */
export const AIR = { x: -36, z: -242, y: 1.47, top: 65, speed: 2.2, seats: 6, V: 20, GEARS: [['🐢', '천천히', 4], ['🎈', '보통', 9], ['💨', '빠르게', 14], ['🚀', '아주 빠르게', 20]], UP: 3.4, MAX: 105, W: 1.12, D: 0.82, RW: 1.6, RD: 1.25 /* 바구니 턱 */ };
/** 열기구 착륙장(pads.js). 이 위에는 집도 물건도 놓지 못한다 */
export const PADS = [{ x: 39, z: 36, name: '쉼터 착륙장' }, { x: 168, z: 39, name: '벚꽃 골짜기 착륙장' }, { x: 213, z: 198, name: '단풍 언덕 착륙장' }, { x: 75, z: 252, name: '모래섬 착륙장' }, { x: -105, z: 216, name: '대저택 섬 착륙장' }, { x: -195, z: -96, name: '서쪽 섬 착륙장' }, { x: -298.9, z: -154.6, name: '화산섬 착륙장' }, { x: 178, z: -346, name: '눈섬 착륙장' }];
export const onPad = (x, z, m = 0) => PADS.some((p) => Math.hypot(p.x - x, p.z - z) < 4.4 + m);
/** 부른 열기구가 오는 하늘길: 제자리 쪽 하늘 멀리에서 나타나 FLY초 동안 날아오고 DOWN초 동안 내려앉는다. 도착할 곳(x, z, h)과 부른 때만 알면 누구나 같은 자리를 셈한다 */
export const HAIL = { FAR: 125, HIGH: 62, OVER: 24, FLY: 16, DOWN: 11 };
export function hailAt(q, s) {
  const { FAR, HIGH, OVER, FLY, DOWN } = HAIL, dx = AIR.x - q.x, dz = AIR.z - q.z, n = Math.hypot(dx, dz) || 1, ss = (k) => k * k * (3 - 2 * k); if (s < FLY) { const k = 1 - (1 - Math.max(0, s) / FLY) ** 1.7, u = FAR * (1 - k); return [q.x + dx / n * u, q.z + dz / n * u, q.h + HIGH + (OVER - HIGH) * ss(k), false]; }
  if (s < FLY + DOWN) return [q.x, q.z, q.h + OVER * (1 - ss((s - FLY) / DOWN)), false]; return [q.x, q.z, q.h, true];
}
/** 조종하는 사람이 없을 때 지금 있을 자리 [x, z, h]. go: 'stay' 그대로 · 'up' 떠오르기 · 'home' 제자리로 · 'come' 부른 곳(x, z, h)으로 오는 중. 출발한 자리와 때만 알면 누구나 같은 값이 나온다 */
export function airPos(q, now) {
  if (q.go === 'stay') return [q.x, q.z, q.h, true]; if (q.go === 'come') return hailAt(q, (now - q.at) / 1000); let s = Math.max(0, (now - q.at) / 1000); const d = Math.hypot(q.x - AIR.x, q.z - AIR.z), legs = [], ease = (k) => k * k * (3 - 2 * k), rise = (x, z, a, b) => { if (Math.abs(b - a) > 0.01) legs.push([Math.max(1.2, Math.abs(b - a) / AIR.speed), (k) => [x, z, a + (b - a) * k]]); };
  if (q.go === 'up') rise(q.x, q.z, q.h, AIR.top);
  else if (d < 0.5) rise(AIR.x, AIR.z, q.h, 0);
  else { const c = Math.max(q.h, d < 6 ? 1 : 45); rise(q.x, q.z, q.h, c); legs.push([Math.max(3, d / 6), (k) => [q.x + (AIR.x - q.x) * k, q.z + (AIR.z - q.z) * k, c]]); rise(AIR.x, AIR.z, c, 0); } // 높이 올라 곧장 날아온 뒤 내려앉는다
  for (const [n, f] of legs) { if (s < n) return [...f(ease(s / n)), false]; s -= n; } return q.go === 'up' ? [q.x, q.z, AIR.top, true] : [AIR.x, AIR.z, 0, true];
}
/** 정원 미로의 자리(maze.js)와 반 너비·반 깊이. 이 안에는 집도 물건도 놓지 못한다 */
/** 트램펄린: 가운데와 반 너비·반 깊이 */
export const TRAMP = { x: 120, z: -134, w: 2.96, d: 1.82 };
export const MAZE = { x: -229, z: 197.6, w: 14.2, d: 11.8 };
/** 유람선: 선착장 두 곳(x,z = 뭍 쪽 시작, dx,dz = 물 쪽, len = 길이)과 배의 반 길이·반 너비, 가장 빠른 속도 */
/** 바다의 끝: 가운데(MID, MID)에서 네모로 HALF까지(x·z 모두 -420~300). 처음 섬들의 땅 공식과 나무 자리는 WORLD_HALF(300)를 그대로 쓴다 */
export const MID = -60, HALF = 360;
/** 바다의 끝까지 남은 거리. 밖이면 음수 */
export const seaEdge = (x, z) => HALF - Math.max(Math.abs(x - MID), Math.abs(z - MID)), seaClamp = (v, m = 0) => Math.max(MID - HALF + m, Math.min(MID + HALF - m, v));
/** 나중에 더한 섬: 이 원 안은 새 땅이다. 집·흙길은 놓지 못한다 */
export const ISLES = [{ k: 'volcano', x: -335, z: -205, r: 100, name: '화산섬' }, { k: 'snow', x: 225, z: -342, r: 86, name: '눈섬' }];
/** 화산섬: 산길이 시작하는 각도, 용암 못의 반지름·높이, 평평한 터(착륙장·온천·선착장 앞), 온천 */
export const VOLC = { x: -335, z: -205, a0: 0.35, lava: 9, lavaY: 23.2, flats: [{ x: -298.9, z: -154.6, y: 1.5, a: 5.6, b: 12 }, { x: -288.6, z: -238.1, y: 2.4, a: 7, b: 14 }, { x: -270.5, z: -181.5, y: 0.15, a: 3, b: 8 }], spa: { x: -288.6, z: -238.1, r: 3.5, y: 2.12 } };
/** 패러글라이딩: 활공장(x·z·y, dir 뛰어내리는 쪽)과 착지 풀밭(land), 고리 코스(hoops), 빠르기와 도는 빠르기, 구조 보트를 매어 둔 쪽(SIDE, 선착장마다) */
export const GLIDE = { x: -310.1, z: -195.9, y: 28.5, a: 3.6, b: 8.5, dir: -1.921, land: { x: -281, z: -168, y: 2.2, a: 8, b: 13 }, hoops: [[-262, 27, -184], [-231, 23, -164], [-231, 18.6, -131], [-262, 14, -112], [-296, 9.6, -125]], V: 8, FAST: 11.6, SLOW: 5.8, TURN: 0.95, TOP: 12.6, MAX: 95, SIDE: [1, 1, 1, 1] };
/** 눈섬: 언제나 눈이 쌓여 있다. hill: 썰매 언덕 꼭대기와 남쪽으로 내려오는 길이, lake: 늘 언 호수, holes: 얼음낚시 구멍(가운데서 잰 자리), igloos: 문이 보는 쪽(dir) */
export const SNOW = { x: 225, z: -342, hill: { x: 232, z: -372, h: 15.4, len: 80 }, lake: { x: 200, z: -318, r: 12, y: 1.15 }, holes: [[-5.5, -3], [3.5, -6.5], [6.2, 2.5], [-2.5, 6.2]], igloos: [{ x: 264, z: -321, dir: 4.9 }, { x: 251.5, z: -306.5, dir: 2.6 }], R: 2.5, fire: { x: 255.2, z: -316 }, yard: { x: 212, z: -297, r: 6 }, bunnies: 5, MEN: 8,
  flats: [{ x: 200, z: -318, y: 1.15, a: 12.8, b: 18 }, { x: 257, z: -314.5, y: 1.7, a: 11.5, b: 19 }, { x: 212, z: -297, y: 1.35, a: 6, b: 12 }, { x: 199, z: -281.5, y: 0.55, a: 3.6, b: 11 }, { x: 178, z: -346, y: 1.6, a: 5.6, b: 12 }, { x: 256.5, z: -287.5, y: 0.3, a: 3, b: 9 }] };
/** 본섬과 눈섬을 잇는 얼음 다리: 뭍 쪽 시작, 방향, 길이, 반 너비, 가운데가 솟는 높이. 선착장처럼 땅 높이표와 따로 센다 */
export const BRIDGE = { x: 172, z: -241, dx: 0.5496, dz: -0.8354, len: 46, w: 1.35, y0: 0.2, y1: 0.62, up: 2.7 };
/** 다리들: 시작에서 끝까지. up 가운데가 솟는 높이, gate 가운데가 열리는 반 너비(유람선이 지나갈 때) */
const span = (x, z, x1, z1, y0, y1, up, more) => { const len = Math.hypot(x1 - x, z1 - z); return { x, z, dx: (x1 - x) / len, dz: (z1 - z) / len, len, w: 1.35, y0, y1, up, ...more }; };
export const BRIDGES = [BRIDGE,
  span(178.4, 31.5, 179.6, 11.5, 0.75, 0.75, 1.3, { k: 'red' }), span(213, 36.5, 214.6, 16.5, 0.75, 0.75, 1.3, { k: 'red' }),
  span(-27.5, -27.5, -52, -30, 0.55, 0.55, 2.2, { k: 'wood' }), span(-66, -29, -97, -24.2, 0.55, 0.55, 2.4, { k: 'wood', gate: 8 }), span(-112, -22, -141, -19.2, 0.55, 0.1, 2.2, { k: 'wood' }),
  span(-171.5, 2.2, -184, 4.8, 0.1, 0.5, 0.9, { k: 'wood' }), span(-196, 9, -213.5, 16.8, 0.5, 0.1, 1.2, { k: 'wood' })];
/** 여는 다리와 그 가운데 자리 */
export const GATE = (() => { const q = BRIDGES.find((b) => b.gate), u = q.len / 2; return { q, x: q.x + q.dx * u, z: q.z + q.dz * u, half: q.gate }; })();
/** 다리 위에서 잰 자리 [길이 쪽, 옆쪽] */
export const along = (q, x, z) => { const a = x - q.x, b = z - q.z; return [a * q.dx + b * q.dz, b * q.dx - a * q.dz]; };
export const onGate = (x, z, m = 0) => { if (Math.abs(x - GATE.x) > 14 || Math.abs(z - GATE.z) > 14) return false; const [u, s] = along(GATE.q, x, z); return Math.abs(u - GATE.q.len / 2) < GATE.half + m && Math.abs(s) < GATE.q.w + m; };
/** 다리 위 높이. 다리가 아니면 -99 */
export function bridgeY(x, z, m = 0) { for (const q of BRIDGES) { const a = x - q.x, b = z - q.z; if (Math.abs(a) > q.len + 9 || Math.abs(b) > q.len + 9) continue; const [u, s] = along(q, x, z); if (u < -m || u > q.len + m || Math.abs(s) > q.w + m) continue; const k = Math.min(1, Math.max(0, u / q.len)); return q.y0 + (q.y1 - q.y0) * k + q.up * Math.sin(k * Math.PI) ** 1.25; } return -99; }
/** 바람 언덕의 풍차와 단풍 언덕의 바다 전망대, 갈림길 이정표. 집과 물건을 놓을 수 없는 자리는 spotted가 가려낸다 */
export const MILL = { x: 28, z: -232, r: 2.5 }, VIEW = { x: 234, z: 206, w: 3.4, d: 2.7 };
export const SIGNS = [{ x: 9.6, z: 17.5, to: [['🌸 벚꽃 골짜기', 92, 44], ['🌉 징검다리', -20, -24]] }, { x: 95.4, z: 48.6, to: [['🌸 벚꽃 골짜기', 177, 58], ['🗼 등대', 84, 0], ['🔥 쉼터', 40, 24]] }, { x: 173.4, z: 62, to: [['🌲 깊은 숲', 180, 6], ['🍁 단풍 언덕', 180, 92], ['🔥 쉼터', 120, 52]] }, { x: 92.4, z: -178.5, to: [['🎈 바람 언덕', 30, -212], ['❄️ 눈섬', 154, -226], ['🌸 벚꽃 골짜기', 130, -118]] }, { x: 218.5, z: 202.6, to: [['🔭 바다 전망대', 234, 206], ['🏖️ 모래섬', 164, 248], ['🌸 벚꽃 골짜기', 202, 152]] }, { x: -19.5, z: -26.5, to: [['🌉 징검다리', -59, -30], ['🏰 대저택 섬', -140, -20], ['🔥 쉼터', 0, 0]] }, { x: -148, z: -12.6, to: [['🏰 대저택 섬', -200, 20], ['🔥 쉼터', -60, -28]] }];
/** 케이블카(ropeway.js·gondola.js). stops: 역의 가운데·노선 방향·승강장 높이, posts: 기둥과 그 위의 줄 높이. 줄은 가운데에서 LANE만큼 떨어져 두 가닥이고, 바닥은 줄보다 HANG 아래다 */
export const ROPE = { LANE: 2.7, HANG: 3.3, ZONE: 6, TURN: 5, OPEN: 5, PLAT: 6.4, HALF: 1.5, CABS: 12, SEATS: 4, W: 0.5, L: 0.62,
  stops: [{ x: 238, z: 182, dx: -0.2964, dz: -0.9551, y: 7.65, name: '단풍 언덕역' }, { x: 202, z: 66, dx: -0.3558, dz: -0.9346, y: 2.78, name: '벚꽃 골짜기역' }, { x: 102, z: -154, dx: -0.6334, dz: -0.7738, y: 2.02, name: '깊은 숲역' }, { x: -6, z: -232, dx: -0.8107, dz: -0.5855, y: 3.16, name: '바람 언덕역' }],
  posts: [{ leg: 0, x: 231.39, z: 160.49, y: 20.85 }, { leg: 0, x: 223.96, z: 136.28, y: 24.54 }, { leg: 0, x: 216.83, z: 113.03, y: 20.12 }, { leg: 0, x: 211.02, z: 94.08, y: 15.98 }, { leg: 1, x: 192.09, z: 43.06, y: 15.98 }, { leg: 1, x: 175.53, z: 6.12, y: 18.83 }, { leg: 1, x: 165.92, z: -15.3, y: 17.67 }, { leg: 1, x: 152.83, z: -44.48, y: 17.31 }, { leg: 1, x: 139.75, z: -73.66, y: 18.77 }, { leg: 1, x: 126.05, z: -104.21, y: 19.88 }, { leg: 1, x: 113.58, z: -132.02, y: 15.22 }, { leg: 2, x: 79.79, z: -171.58, y: 15.22 }, { leg: 2, x: 61.54, z: -184.42, y: 19.97 }, { leg: 2, x: 37.16, z: -201.56, y: 20.05 }, { leg: 2, x: 9.09, z: -221.3, y: 16.36 }] };
/** 역이나 기둥 자리인가. m이 1 이상이면(집·큰 나무) 줄이 낮은 역 앞뒤도 함께 비워 둔다 */
export const roped = (x, z, m = 0) => ROPE.stops.some((s) => { const a = x - s.x, b = z - s.z; if (Math.abs(a) + Math.abs(b) > 52) return false; const u = Math.abs(a * s.dx + b * s.dz), v = Math.abs(-a * s.dz + b * s.dx); return (u < 8.6 + m && v < 4.1 + m) || (m >= 1 && ROPE.posts.some((p) => { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d > 34) return false; const w = (a * (p.x - s.x) + b * (p.z - s.z)) / d; return w > 0 && w < d && Math.abs(a * (p.z - s.z) - b * (p.x - s.x)) / d < 2.6 + m; })); }) || ROPE.posts.some((p) => Math.abs(p.x - x) < 9 && Math.hypot(p.x - x, p.z - z) < 1 + m);
/** 줄 바로 아래에서 곤돌라에 닿을 만큼 높이 자라는 나무 자리. h는 그곳 땅 높이 */
export const ropeTree = (x, z, h) => { for (let i = 0; i < ROPE.stops.length - 1; i += 1) { const a = ROPE.stops[i], b = ROPE.stops[i + 1], L = [[a.x, a.z, a.y + ROPE.HANG], ...ROPE.posts.filter((p) => p.leg === i).map((p) => [p.x, p.z, p.y]), [b.x, b.z, b.y + ROPE.HANG]]; for (let k = 0; k < L.length - 1; k += 1) { const [px, pz, py] = L[k], dx = L[k + 1][0] - px, dz = L[k + 1][1] - pz, t = Math.min(1, Math.max(0, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz))); if (Math.hypot(px + dx * t - x, pz + dz * t - z) < 6 && py + (L[k + 1][2] - py) * t - ROPE.HANG - 0.7 - h < 11.5) return true; } } return false; };
export const spotted = (x, z, m = 0) => roped(x, z, m) || Math.hypot(x - MILL.x, z - MILL.z) < MILL.r + 1.6 + m || (Math.abs(x - VIEW.x) < VIEW.w + 0.6 + m && Math.abs(z - VIEW.z) < VIEW.d + 0.6 + m) || SIGNS.some((q) => Math.hypot(x - q.x, z - q.z) < 0.9 + m) || bridgeY(x, z, 0.6 + m) > -90 || BRIDGES.some((q) => Math.hypot(x - q.x, z - q.z) < 2.4 + m || Math.hypot(x - q.x - q.dx * q.len, z - q.z - q.dz * q.len) < 2.4 + m);
/** 산책 도장대. at: 서는 자리와 비켜설 자리, to: 등지고 서는 명소, where: 아직 못 찍었을 때의 힌트 */
export const STAMPS = [
  { id: 'camp', name: '쉼터', where: '모닥불 곁', at: [[-5, 1.5], [6.5, 8]], to: [-9, -4] }, { id: 'tower', name: '등대', where: '동쪽 바닷가', at: [[73.9, -30.5], [73.7, -27.1]], to: [70, -40] },
  { id: 'gate', name: '여는 다리', where: '서쪽 바다를 건너는 길목', at: [[-59.9, -32.5], [-59.9, -25.5]], to: [-68, -29] }, { id: 'rope', name: '케이블카', where: '벚꽃 골짜기역', at: [[208.5, 70.7], [193.9, 68.6]], to: [202, 66] },
  { id: 'view', name: '바다 전망대', where: '단풍 언덕 끝', at: [[230, 199.1], [231.9, 213.7]], to: [234, 206] }, { id: 'tramp', name: '트램펄린', where: '깊은 숲의 빈터', at: [[117, -128.8], [117.7, -139.5]], to: [120, -134] },
  { id: 'mill', name: '풍차', where: '바람 언덕', at: [[24.5, -225.9], [21.9, -228.5]], to: [28, -232] }, { id: 'air', name: '열기구', where: '북쪽 공터', at: [[-28.6, -245.1], [-41.7, -236.3]], to: [-36, -242] },
  { id: 'maze', name: '정원 미로', where: '대저택 섬', at: [[-230.3, 212.4], [-241.7, 213.9]], to: [-233, 200] }, { id: 'manor', name: '대저택', where: '대저택 앞뜰', at: [[-226, 246.8], [-227.4, 242.5]], to: [-233, 232] },
  { id: 'volc', name: '화산섬', where: '화산섬 온천', at: [[-283.4, -234.1], [-293.2, -233.5]], to: [-288.6, -238.1] }, { id: 'snow', name: '눈섬', where: '눈섬의 언 호수', at: [[188.3, -306.3], [190, -331.1]], to: [200, -318] },
];
/** 자전거 경주: 쉼터 동쪽 길에서 바람 언덕까지. dir·end 문이 보는 방향, cps 차례로 지날 자리(마지막이 도착), R 지난 것으로 치는 거리, BOX 출발을 기다리는 자리 */
export const RACE = { x: 34, z: 22.6, dir: -1.631, end: 1.349, R: 7, BOX: 9, WAIT: 25000, READY: 3600, OFF: 10000, LATE: 60000, MAX: 240000,
  cps: [[89.9, 43.3], [144.7, 53.6], [177.3, 48.6], [180.5, 4.9], [190.2, -47.7], [154.7, -89.3], [111, -131], [93, -185], [46.3, -207.1], [15.5, -215.6]] };
const raced = (x, z, m) => [[RACE.x, RACE.z], RACE.cps.at(-1)].some(([a, b]) => Math.hypot(a - x, b - z) < 3.4 + m);
/** 도장대와 경주 문 자리 */
export const stamped = (x, z, m = 0) => STAMPS.some(({ at: [[a, b]] }) => Math.hypot(a - x, b - z) < 0.6 + m) || raced(x, z, m);
/** 여럿이 찍는 단체 도장: 도장대에서 이 안에 있는 사람들, 하나 둘 셋 */
export const GROUP = { R: 5, WAIT: 3600 };
/** 얼마나 추운 곳인가: 눈섬 1, 다리 가운데부터 0. 화면과 서버가 함께 쓴다 */
export const COLD = [72, 92];
export const coldAt = (x, z) => { const d = Math.hypot(x - SNOW.x, z - SNOW.z), t = Math.min(1, Math.max(0, (d - COLD[0]) / (COLD[1] - COLD[0]))); return 1 - t * t * (3 - 2 * t); };
export const onLake = (x, z, m = 0) => Math.hypot(x - SNOW.lake.x, z - SNOW.lake.z) < SNOW.lake.r + m;
export const isleAt = (x, z) => ISLES.find((q) => Math.abs(x - q.x) < q.r && Math.abs(z - q.z) < q.r && Math.hypot(x - q.x, z - q.z) < q.r) || null;
/** 명소와 시설 자리: 함께하는 월드에서는 여기에 집을 지을 수 없다. 서버와 화면이 같이 쓴다 */
export const taken = (x, z) => Math.hypot(x - MANOR.x, z - MANOR.z) < 19 || (Math.abs(x - MAZE.x) < MAZE.w + 2 && Math.abs(z - MAZE.z) < MAZE.d + 2) || (Math.abs(x - TRAMP.x) < TRAMP.w + 4 && Math.abs(z - TRAMP.z) < TRAMP.d + 4) || Math.hypot(x - AIR.x, z - AIR.z) < 11 || onPad(x, z, 6) || spotted(x, z, 2) || stamped(x, z, 5);
export const DOCKS = [{ x: -26, z: -10, dx: -1, dz: 0, len: 11, name: '유람선 선착장' }, { x: -209, z: 252, dx: 0.3827, dz: 0.9239, len: 8, name: '대저택 선착장' }, { x: -267, z: -180.2, dx: 0.9394, dz: 0.3429, len: 9, name: '화산섬 선착장' }, { x: 257.5, z: -285.2, dx: 0.42, dz: 0.9075, len: 11, name: '눈섬 선착장' }];
/** TOP: 유람선이 낼 수 있는 가장 빠른 속도(초당 m). GEARS: 운전하는 사람이 고르는 최대 속도. Shift를 누르는 동안은 1.6배(TOP까지) */
export const SHIP = { L: 7.5, W: 2.4, TOP: 14, GEARS: [['🐢', '천천히', 3.5], ['🚢', '보통', 5.6], ['💨', '빠르게', 9], ['🚀', '아주 빠르게', 14]] };
/** 선착장 끝에 나란히 댄 자리 */
/** 유람선이 처음 떠 있는 선착장: 대저택 섬 */
export const HOME_DOCK = 1;
export const berth = (k) => { const d = DOCKS[k], u = d.len + 3; return { x: d.x + d.dx * u, z: d.z + d.dz * u, d: Math.atan2(d.dz, -d.dx) }; };
/** 부른 유람선이 오는 뱃길: 130m 밖에서 나타나 초당 9m로 오다가 천천히 멈춘다. 화면과 서버가 같은 셈을 쓴다.
 *  WAY: 선착장마다 [뱃머리를 뒤집는가, 굽는 각(라디안), 굽는 반지름]. 섬·다리에 닿지 않는지 ship.fits로 재서 골랐다. 지형이나 선착장을 바꾸면 다시 잴 것 */
export const COME = { LEN: 130, V: 9, A: 0.9, BEND: 24, WAY: [[0, 0, 1], [0, 0.25, 100], [0, 0, 1], [1, -1.57, 35]] }; COME.RUN = (COME.LEN - COME.V ** 2 / COME.A / 2) / COME.V; COME.T = COME.RUN + COME.V / COME.A;
/** 부른 지 s초 뒤의 [x, z, 방향, 빠르기, 도는 빠르기] */
export function comeAt(k, s) {
  const { LEN, V, A, BEND, RUN, T } = COME, b = berth(k), [flip, a, R] = COME.WAY[k], t = Math.max(0, Math.min(T, s)), u = t < RUN ? LEN - V * t : A / 2 * (T - t) ** 2, v = t < RUN ? V : A * (T - t), e = Math.sign(a), arc = Math.abs(a) * R, d0 = b.d + flip * Math.PI, p = Math.min(u, BEND), q = Math.max(0, Math.min(arc, u - BEND)), r = Math.max(0, u - BEND - arc), d1 = d0 - e * q / R;
  let x = b.x + Math.sin(d0) * p, z = b.z + Math.cos(d0) * p; if (q) { x += (Math.cos(d1) - Math.cos(d0)) * R * e; z -= (Math.sin(d1) - Math.sin(d0)) * R * e; } return [x + Math.sin(d1) * r, z + Math.cos(d1) * r, d1, v, u > BEND && u < BEND + arc ? e * v / R : 0];
}
export const onDock = (x, z, m = 0) => DOCKS.some((d) => { const u = (x - d.x) * d.dx + (z - d.z) * d.dz, s = -(x - d.x) * d.dz + (z - d.z) * d.dx; return u > -2 - m && u < d.len + m && Math.abs(s) < 1.35 + m; });
// ── 크리스마스 철: 한국 시간 12월 1일 ~ 1월 6일
const kst = (t) => new Date(t + 324e5);
/** 며칠째인지(12월 1일 = 1, 1월 6일 = 37). 철이 아니면 0 */
export const xmasDay = (t) => { const d = kst(t), m = d.getUTCMonth(), n = d.getUTCDate(); return m === 11 ? n : m === 0 && n <= 6 ? 31 + n : 0; };
/** 24일 저녁 6시부터 25일까지: 함박눈이 자주 온다 */
export const xmasEve = (t) => { const n = xmasDay(t); return n === 25 || (n === 24 && kst(t).getUTCHours() >= 18); };
/** 날 번호. from시에 하루가 바뀐다. 트리는 아침 6시, 선물은 자정 */
export const dayNo = (t, from = 0) => Math.floor((t + 324e5 - from * 36e5) / 864e5);
/** 모두의 트리: 후보 자리, 장식 자리 수, 하루에 거는 수, 걸 수 있는 것(저장은 이 차례 + 1로. 새 것은 맨 뒤에) */
export const XMAS = { SITES: [[-17, -3], [18, -13], [-4, 13]], N: 24, DAY: 3, R: 1.9, HOME: 8, PUT: 2.7, KINDS: ['cone', 'flowerRed', 'flowerBlue', 'flowerYellow', 'flowerPurple', 'crystal', 'acorn', 'dew'] };
export const ROLES = { admin: ['🛠️', '관리자'], streamer: ['🎙️', '스트리머'], viewer: ['🌱', '시청자'] };
/** 주운 것이 다시 자라는 시간 */
export const REGROW = 180000;
export const PERMS = {
  enter: ['🚪', '승인 없이 입장', '끄면 스트리머나 관리자가 승인해야 들어와요'], wave: ['👋', '손 인사', ''], build: ['🏠', '내 집 짓기·고치기', '한 사람에 한 채. 로그인 안 한 사람은 그 브라우저에서만 이어져요'], wreck: ['🔨', '내 집 허물기', ''], furnish: ['🛋️', '내 집 가구·등불', '자기 집 안의 가구를 놓고 치우기'], estate: ['🗝️', '남의 집·물건 치우기', '다른 사람의 집을 허물고, 놓은 물건과 꽃밭, 흙길을 치워요. 잠긴 집에도 들어가요. 허문 집의 재료와 가구는 주인에게 돌아가요'], road: ['🛤️', '흙길', '길 내기. 자기가 낸 길만 지울 수 있어요'],
  pick: ['🍓', '줍기', '꽃·열매·돌멩이 줍기'], boat: ['🛶', '탈것', '나무배·자전거·썰매, 옆자리·유람선·열기구에 타기'],
  cut: ['🌳', '나무 베기·흔들기', '벤 나무는 사흘(48분) 뒤 다시 자라요'], put: ['🪑', '물건 놓기', '벤치, 등불, 캠프파이어. 자기 것만 거둘 수 있어요'], garden: ['🌷', '꽃밭', '심기, 물 주기. 자기가 심은 것만 거둬요. 한 사람이 두 칸까지'], play: ['🎶', '놀이', '오카리나, 풍등, 물수제비, 눈사람'],
  manor: ['🏰', '대저택 들어가기', '큰 섬의 관리자 대저택. 관리자는 늘 들어갈 수 있어요'],
  ship: ['🚢', '유람선 운전', '운전대를 잡거나 선착장으로 불러요. 타는 것은 나무배 권한이면 돼요'],
  air: ['🎈', '열기구 조종', '열기구를 몰고 섬 위를 날아다녀요. 타는 것은 나무배 권한이면 돼요'],
  warp: ['✨', '순간이동', '지도(M)에서 고른 곳이나 사람 곁으로 바로 가요'],
  sky: ['🌦️', '날씨 바꾸기', '관리 창(Y)에서 맑음·비·눈을 골라요. 모두의 날씨가 함께 바뀌어요'],
  approve: ['✅', '입장 승인', '신청한 사람을 들여보내거나 돌려보내요'], kick: ['👋', '내보내기', '다시 들어오려면 승인이 필요해요'], ban: ['⛔', '입장 막기', '풀어 줄 때까지 들어올 수 없어요'], halt: ['🧊', '모두 멈춤', '새 입장을 막고 시청자는 걷기만 할 수 있게 해요'],
};
PERMS.kick[0] = '🚶';
/** 자주 함께 주는 권한 묶음: [그림, 이름, 권한들] */
export const PACKS = [['🚢', '운전사', ['ship', 'air'], '유람선과 열기구를 몰아요'], ['🛤️', '길 내기', ['road'], '흙길을 내요'], ['🏰', '저택 손님', ['manor'], '대저택에 들어가요'], ['✨', '순간이동', ['warp'], '지도에서 바로 옮겨 가요'], ['🙋', '도우미', ['approve', 'kick', 'halt'], '입장 승인, 내보내기, 모두 멈춤']];
/** 이름을 확인할 수 없는 사람(로그인 안 함)에게는 한 번에 주지 않는 권한 */
export const TRUST = ['approve', 'kick', 'ban', 'halt', 'estate'];
/** 신고할 때 고르는 까닭. 글은 받지 않는다 */
export const REPORT = { name: ['🏷️', '이름이 불쾌해요'], block: ['🚧', '따라다니며 방해해요'], spam: ['📢', '같은 일을 되풀이해 시끄러워요'], etc: ['❗', '그 밖의 일이에요'] };
export const KINDS = { guest: '로그인 안 함', google: 'Google', kakao: '카카오·연동', temp: '확인 안 된 계정', test: '시험 계정' };
/** 들어가지 못했거나 나오게 된 까닭 */
// 개인 서버 신청에서 고르는 것과 답의 상태
export const APPLY = { SIZE: { ten: '10명까지', more: '10명보다 많이' }, TERM: { day: '하루', month: '한 달', long: '계속' }, STATE: { new: '확인을 기다리고 있어요', look: '살펴보고 있어요', yes: '열어 드릴 수 있어요', no: '이번에는 어려워요' }, MEMO: 200 };
/** 서버 비용 어림: Cloudflare 유료 요금제의 단가(달러)와 어림 환율. 요금제에 들어 있는 양은 빼지 않은, 많아도 이만큼인 값이다 */
export const COST = { KRW: 1400, GB: 0.128, SEC: 12.5e-6, REQ: 0.15e-6, ROW: 1e-6, STORE: 0.2e-9, PLAN: 5 }, costOf = (q, bytes = 0) => (q.sec * COST.GB * COST.SEC + q.req * COST.REQ + q.row * COST.ROW + bytes * COST.STORE) * COST.KRW;
export const BYE = { desk: '이 계정은 관리자가 아니에요', guest: '지금은 로그인 없이 들어올 수 없어요. 로그인하면 들어올 수 있어요', ban: '이 월드에 들어올 수 없는 계정이에요', name: '쓸 수 없는 이름이에요. 운영자처럼 보이는 말, 거친 말, 스트리머가 쓰는 이름은 피해 주세요', many: '같은 인터넷에서 들어온 사람이 많아요. 조금 뒤에 다시 해 주세요', idle: '오래 쉬고 있어서 기다리는 사람에게 자리를 넘겼어요', pen: '잠시 쉬었다가 들어와 주세요', other: '같은 계정으로 다른 창이 열려서 이 창은 나왔어요', closed: '지금은 월드가 닫혀 있어요', soon: '조금 뒤에 다시 신청해 주세요', busy: '신청한 사람이 많아요. 조금 뒤에 다시 해 주세요', deny: '이번에는 들어가지 못했어요', kick: '월드에서 나오게 됐어요', login: '로그인을 확인하지 못했어요. 다시 로그인해 주세요', tries: '코드를 너무 많이 틀렸어요', late: '오늘 함께하기 시간이 거의 끝나서 새로 들어올 수 없어요. 혼자 하기는 계속할 수 있어요', rest: '오늘 함께하기는 여기까지예요. 혼자 하기는 계속할 수 있어요', none: '함께하기 서버가 아직 열리지 않았어요', over: '대여 기간이 끝났거나 열려 있지 않은 개인 서버예요', soonopen: '개인 서버는 아직 준비하고 있어요' };
