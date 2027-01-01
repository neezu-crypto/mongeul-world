// 산책하는 사람의 그림. 앞·뒤·앉기·매달리기·헤엄·구르기·잠든 얼굴까지 같은 차림으로 그린다.
//  차림은 고른 번호만 담은 배열이고, 0은 언제나 처음 모습. 칸마다의 수는 shared.js의 BODY_LOOK과 같아야 한다(서버가 그 범위를 검사한다)
import { drawCharm } from './dolls.js?v=228';
import { BODY_LOOK, cleanBody } from './shared.js?v=228';
const PI = Math.PI, LINE = 'rgba(110,72,52,.55)';
const HAIR = [['밤색', '#8a5f47'], ['검정', '#4a3f45'], ['진갈색', '#66463a'], ['밀색', '#e2b872'], ['주황', '#d98a55'], ['빨강', '#c25f52'], ['분홍', '#f0a3b6'], ['보라', '#a68bcf'], ['하늘', '#83b3d8'], ['은빛', '#d5d3dc']];
const CLOTH = [['처음 색', null], ['딸기', '#e9806f'], ['복숭아', '#f6b79c'], ['레몬', '#f4d27c'], ['풀잎', '#97c48b'], ['민트', '#8fc9bd'], ['하늘', '#93bfe2'], ['남색', '#6b7fa8'], ['포도', '#b7a0dd'], ['분홍', '#f3adbd'], ['초콜릿', '#a37b62'], ['크림', '#fff3dc']];
/** 칸 순서가 곧 배열 순서. tab: 0 머리 · 1 얼굴 · 2 옷 · 3 소품, dye: 색 칸, crop: 고르는 그림을 얼굴만 크게 보일지 */
export const SLOTS = [
  { name: '피부색', tab: 1, dye: true, list: [['기본', '#fde3cb'], ['뽀얀', '#fff0e4'], ['볕에 탄', '#f3cda6'], ['구릿빛', '#dba77c'], ['갈색', '#b07e5a'], ['짙은 갈색', '#85593f']] },
  { name: '머리 모양', tab: 0, crop: 1, list: ['동글 단발', '긴 머리', '양갈래', '묶은 머리', '곱슬머리', '짧은 머리', '똥머리', '양쪽 당고', '땋은 머리'] },
  { name: '앞머리', tab: 0, crop: 1, list: ['둥근 앞머리', '가르마', '일자 앞머리', '올린 머리', '옆으로 넘기기'] },
  { name: '머리 색', tab: 0, dye: true, list: HAIR },
  { name: '눈', tab: 1, crop: 1, list: ['또렷한 눈', '웃는 눈', '졸린 눈', '속눈썹', '반짝 눈', '윙크'] },
  { name: '눈 화장', tab: 1, dye: true, list: [['없음', null], ['분홍', '#f29db0'], ['보라', '#b493dd'], ['하늘', '#8fc0e6'], ['금빛', '#e9b85c']] },
  { name: '볼터치', tab: 1, dye: true, list: [['기본', 'rgba(247,150,140,.5)'], ['없음', null], ['딸기', 'rgba(240,96,110,.62)'], ['살구', 'rgba(248,170,96,.62)'], ['장미', 'rgba(232,120,176,.55)']] },
  { name: '입', tab: 1, crop: 1, list: ['작은 미소', '분홍 입술', '빨간 입술', '산호 입술', '활짝 웃기', '고양이 입'] },
  { name: '얼굴 장식', tab: 1, crop: 1, list: ['없음', '주근깨', '하트 스티커', '별 스티커', '반창고', '꽃 스티커', '눈물점'] },
  { name: '윗옷', tab: 2, list: ['망토', '스웨터', '셔츠', '후드 티', '코트', '원피스', '저고리', '세일러'] },
  { name: '윗옷 색', tab: 2, dye: true, list: CLOTH },
  { name: '무늬', tab: 2, list: ['없음', '줄무늬', '물방울', '체크', '꽃무늬', '별무늬'] },
  { name: '아래옷', tab: 2, list: ['기본', '긴바지', '치마', '긴치마', '멜빵바지'] },
  { name: '아래옷 색', tab: 2, dye: true, list: CLOTH },
  { name: '신발', tab: 2, list: ['가죽신', '장화', '운동화', '털신', '맨발'] },
  { name: '신발 색', tab: 2, dye: true, list: CLOTH },
  { name: '모자', tab: 3, crop: 1, list: ['밀짚모자', '쓰지 않기', '베레모', '털모자', '챙 모자', '꽃 화관', '큰 리본', '마법사 모자', '몽실 머리띠', '작은 왕관'] },
  { name: '모자 색', tab: 3, dye: true, list: CLOTH },
  { name: '안경', tab: 3, crop: 1, list: ['없음', '동글 안경', '선글라스', '하트 안경'] },
  { name: '귀걸이', tab: 3, crop: 1, list: ['없음', '진주', '고리', '별'] },
  { name: '목', tab: 3, list: ['목도리', '없음', '나비 리본', '목걸이'] },
  { name: '목 장식 색', tab: 3, dye: true, list: CLOTH },
  { name: '가방', tab: 3, list: ['배낭', '없음', '천사 날개', '몽실 가방'] },
  { name: '가방 색', tab: 3, dye: true, list: CLOTH },
];
export const TABS = [['💇', '머리'], ['💄', '얼굴'], ['👕', '옷'], ['🎀', '소품']];
export const BARE = BODY_LOOK.map(() => 0), lookOr = (v) => cleanBody(v, '*') || BARE, plainLook = (L) => !L || L.every((n) => !n);
const [SKIN, STYLE, BANG, HUE, EYE, SHADOW, CHEEK, MOUTH, MARK, TOP, TOPC, WEAVE, LOW, LOWC, SHOE, SHOEC, HAT, HATC, SPEC, EAR, NECK, NECKC, BAG, BAGC] = BARE.map((_, i) => i);
/** 스트리머 전용 차림(shared.js BODY_OWN). 칸 → 번호 → 이름 또는 [이름, 색] */
export const OWN = { onui: { [STYLE]: { 100: '아주 긴 생머리' }, [HUE]: { 100: ['칠흑', '#2d2832'] }, [EYE]: { 100: '붉은 눈' }, [TOP]: { 100: '눈꽃 산타 원피스' }, [SHOE]: { 100: '끈 부츠' }, [HAT]: { 100: '토끼 귀 머리띠' } } };
/** 전용 캐릭터 한 벌 */
export const STARS = { onui: { name: '온이유', look: BARE.map((_, i) => ({ [SKIN]: 1, [STYLE]: 100, [BANG]: 2, [HUE]: 100, [EYE]: 100, [TOP]: 100, [SHOE]: 100, [HAT]: 100, [NECK]: 1, [BAG]: 1 }[i] || 0)) } };
export const optionOf = (i, k) => SLOTS[i].list[k] ?? Object.values(OWN).find((o) => o[i]?.[k])?.[i][k];
const ONE = 100, BLUE = '#7ea6ea', RED = '#d42b36', dye = (L, i, or) => optionOf(i, L[i])[1] || or;
const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), to = k < 0 ? 40 : 255, a = Math.abs(k); return `rgb(${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - a) + to * a)).join()})`; };
/** 피부와 소매 색(손만 나오는 만들기 장면) */
export const tones = (L, cape) => ({ skin: dye(L, SKIN), sleeve: L[TOP] === ONE ? dye(L, SKIN) : dye(L, TOPC, cape) });

const tools = (c) => ({
  shape(fill, d, edge = true) { c.beginPath(); d(); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) c.stroke(); },
  oval(fill, x, y, a, b, r = 0, edge = true) { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fillStyle = fill; c.fill(); if (edge) c.stroke(); },
});
function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i += 1) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
function heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); c.closePath(); }
function bloom(c, x, y, r, petal, core = '#fbe08a') { c.fillStyle = petal; for (let i = 0; i < 5; i += 1) { const a = i * 1.257 - PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, 7); c.fill(); } c.fillStyle = core; c.beginPath(); c.arc(x, y, r * 0.36, 0, 7); c.fill(); }
function bow(c, x, y, r, col) { const T = tools(c); for (const s of [-1, 1]) T.shape(col, () => { c.moveTo(x, y); c.quadraticCurveTo(x + s * r * 0.7, y - r * 1.1, x + s * r * 1.35, y - r * 0.55); c.quadraticCurveTo(x + s * r * 1.5, y + r * 0.3, x + s * r * 1.2, y + r * 0.6); c.quadraticCurveTo(x + s * r * 0.6, y + r * 0.7, x, y); }); T.oval(col, x, y, r * 0.3, r * 0.34); }
/** 옷 안쪽에 무늬를 그린다. d: 옷 모양 */
function weave(c, n, col, d, box) {
  if (!n) return; const [x0, y0, x1, y1] = box, light = parseInt(col.slice(1, 3), 16) + parseInt(col.slice(3, 5), 16) + parseInt(col.slice(5, 7), 16) > 690, ink = light ? 'rgba(232,140,120,.6)' : 'rgba(255,250,236,.62)'; c.save(); c.beginPath(); d(); c.closePath(); c.clip(); c.fillStyle = ink;
  if (n === 1) for (let y = y0 + 10; y < y1 + 20; y += 25) c.fillRect(x0, y, x1 - x0, 10);
  else if (n === 3) { for (let y = y0 + 8; y < y1 + 20; y += 27) c.fillRect(x0, y, x1 - x0, 8); for (let x = x0 + 8; x < x1; x += 27) c.fillRect(x, y0, 8, y1 - y0 + 20); }
  else for (let j = 0, y = y0 + 12; y < y1 + 20; y += 25, j += 1) for (let x = x0 + (j % 2 ? 4 : 17); x < x1 + 10; x += 27) { if (n === 2) { c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); } else if (n === 4) bloom(c, x, y, 9, ink, light ? '#f6c86a' : 'rgba(250,214,120,.9)'); else { star(c, x, y, 8); c.fill(); } }
  c.restore();
}

// ───────── 머리와 얼굴 ─────────  (x, y)는 머리 가운데
/** 머리통보다 뒤에 놓이는 머리카락. nap: 베개 위라 아래로 늘어지지 않게 짧다 */
function behind(c, L, x, y, back, nap = false) {
  const T = tools(c), col = dye(L, HUE), s = L[STYLE], len = nap ? 66 : 128;
  if (s === 1) { T.shape(col, () => { c.moveTo(x - 60, y - 4); c.bezierCurveTo(x - 80, y + 40, x - 66, y + len * 0.8, x - 62, y + len); c.quadraticCurveTo(x, y + len + (nap ? 10 : 20), x + 62, y + len); c.bezierCurveTo(x + 66, y + len * 0.8, x + 80, y + 40, x + 60, y - 4); }); if (back) { c.save(); c.globalAlpha = 0.5; c.lineWidth = 3; for (const k of [-32, 0, 32]) { c.beginPath(); c.moveTo(x + k, y + 46); c.quadraticCurveTo(x + k * 1.15, y + len * 0.7, x + k * 1.05, y + len + 2); c.stroke(); } c.restore(); } }
  else if (s === ONE) { const end = nap ? 70 : y > 150 ? 168 : 206; // 무릎께까지 내려오는 생머리. 끝은 여러 갈래
    T.shape(col, () => { c.moveTo(x - 58, y - 10); c.bezierCurveTo(x - 84, y + 40, x - 74, y + end * 0.6, x - 88, y + end - 8); c.quadraticCurveTo(x - 66, y + end - 14, x - 58, y + end - 30); c.quadraticCurveTo(x - 58, y + end - 4, x - 44, y + end + 8); c.quadraticCurveTo(x - 28, y + end - 6, x - 24, y + end - 22); c.quadraticCurveTo(x, y + end + 4, x + 24, y + end - 22); c.quadraticCurveTo(x + 28, y + end - 6, x + 44, y + end + 8); c.quadraticCurveTo(x + 58, y + end - 4, x + 58, y + end - 30); c.quadraticCurveTo(x + 66, y + end - 14, x + 88, y + end - 8); c.bezierCurveTo(x + 74, y + end * 0.6, x + 84, y + 40, x + 58, y - 10); });
    if (!nap) { c.save(); c.lineWidth = 4; c.strokeStyle = BLUE; for (const k of back ? [-40, 14, 46] : [-1, 1]) { c.beginPath(); if (back) { c.moveTo(x + k, y + 40); c.quadraticCurveTo(x + k * 1.2, y + end * 0.6, x + k * 1.1, y + end - 30); } else { c.moveTo(x + k * 70, y + 70); c.quadraticCurveTo(x + k * 68, y + end * 0.7, x + k * 76, y + end - 24); } c.stroke(); } if (back) { c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; for (const k of [-60, -20, 30, 62]) { c.beginPath(); c.moveTo(x + k * 0.8, y + 30); c.quadraticCurveTo(x + k * 1.05, y + end * 0.6, x + k, y + end - 34); c.stroke(); } } c.restore(); } }
  else if (s === 2) for (const k of [-1, 1]) { T.shape(col, () => { c.moveTo(x + k * 52, y + 14); c.bezierCurveTo(x + k * 92, y + 12, x + k * 96, y + (nap ? 50 : 76), x + k * 72, y + (nap ? 70 : 104)); c.bezierCurveTo(x + k * 62, y + 74, x + k * 60, y + 44, x + k * 50, y + 32); }); T.oval('#f08c7c', x + k * 58, y + 20, 9, 9); }
  else if (s === 3 && !back) T.shape(col, () => { c.moveTo(x + 42, y - 30); c.bezierCurveTo(x + 96, y - 34, x + 88, y + 30, x + 72, y + (nap ? 48 : 70)); c.bezierCurveTo(x + 74, y + 26, x + 60, y + 8, x + 44, y - 4); });
  else if (s === 8 && !back) { for (let i = 0; i < (nap ? 2 : 4); i += 1) T.oval(col, x + 60 - i * 3, y + 42 + i * 22, 15 - i, 14, i % 2 ? 0.3 : -0.3); if (!nap) T.oval('#f08c7c', x + 49, y + 124, 7, 6); }
  else if (s === 4) for (let i = 0; i < 13; i += 1) { const a = i / 13 * PI * 2; T.oval(col, x + Math.cos(a) * 55, y + 8 + Math.sin(a) * 53, 19, 19); }
  else if (s === 6) T.oval(col, x, y - 66, 25, 22); else if (s === 7) for (const k of [-1, 1]) T.oval(col, x + k * 45, y - 50, 22, 21);
}
/** 뒷모습에서 머리통 위에 그리는 것 */
function tailOf(c, L, x, y) {
  const T = tools(c), col = dye(L, HUE), s = L[STYLE];
  if (s === 3) { T.shape(col, () => { c.moveTo(x - 13, y - 8); c.bezierCurveTo(x - 42, y + 34, x - 28, y + 90, x, y + 122); c.bezierCurveTo(x + 28, y + 90, x + 42, y + 34, x + 13, y - 8); }); T.oval('#f08c7c', x, y - 8, 17, 9); }
  else if (s === 8) { for (let i = 0; i < 5; i += 1) T.oval(col, x, y + 42 + i * 20, 17 - i * 1.6, 14, i % 2 ? 0.35 : -0.35); T.oval('#f08c7c', x, y + 136, 8, 7); }
}
function head(c, L, x, y, back, nap = false) {
  const T = tools(c), skin = dye(L, SKIN), hair = dye(L, HUE), s = L[STYLE];
  if (s === 5) { if (back) T.oval(skin, x, y + 14, 49, 46); T.oval(hair, x, y - (back ? 5 : 1), 58, back ? 50 : 54); if (!back) T.oval(skin, x, y + 14, 49, 46); } else if (s === ONE && back) { T.oval(hair, x, y + 6, 62, 60, 0, false); c.beginPath(); c.ellipse(x, y + 6, 62, 60, 0, PI * 0.98, PI * 2.02); c.stroke(); } else T.oval(hair, x, y + 6, 62, 60);
  if (back) { tailOf(c, L, x, y); return; }
  c.fillStyle = skin; c.beginPath(); c.ellipse(x, y + 12, 51, 45, 0, 0, 7); c.fill();
  const b = L[BANG]; c.fillStyle = hair;
  if (b === 0) { c.beginPath(); c.ellipse(x, y - 20, 54, 24, 0, 0, 7); c.fill(); }
  else if (b === 1) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x - k * 2, y - 46); c.quadraticCurveTo(x + k * 14, y - 16, x + k * 53, y + 12); c.quadraticCurveTo(x + k * 58, y - 30, x + k * 20, y - 46); c.closePath(); c.fill(); }
  else if (b === 2) { c.beginPath(); c.moveTo(x - 54, y + 3); c.quadraticCurveTo(x - 58, y - 44, x, y - 46); c.quadraticCurveTo(x + 58, y - 44, x + 54, y + 3); for (let i = 0; i < 6; i += 1) c.quadraticCurveTo(x + 45 - i * 18, y + 7, x + 36 - i * 18, y + 1); c.closePath(); c.fill(); }
  else if (b === 3) { c.beginPath(); c.ellipse(x, y - 35, 40, 12, 0, 0, 7); c.fill(); }
  else { c.beginPath(); c.moveTo(x - 36, y - 40); c.quadraticCurveTo(x - 20, y - 6, x + 52, y + 10); c.quadraticCurveTo(x + 62, y - 40, x + 10, y - 48); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - 22, y - 44); c.quadraticCurveTo(x - 34, y - 16, x - 53, y + 6); c.quadraticCurveTo(x - 58, y - 34, x - 22, y - 44); c.fill(); }
  if (s === ONE) { c.save(); c.lineWidth = 3.4; c.strokeStyle = BLUE; for (const [p, q] of [[-15, -9], [-7, -4]]) { c.beginPath(); c.moveTo(x + p * 0.5, y - 40); c.quadraticCurveTo(x + p, y - 20, x + q * 1.6, y - 2); c.stroke(); } c.restore();
    if (!nap) for (const k of [-1, 1]) { T.shape(hair, () => { c.moveTo(x + k * 50, y - 6); c.bezierCurveTo(x + k * 43, y + 30, x + k * 42, y + 66, x + k * 50, y + 104); c.bezierCurveTo(x + k * 66, y + 80, x + k * 68, y + 30, x + k * 60, y - 4); }); c.save(); c.lineWidth = 3; c.strokeStyle = BLUE; c.beginPath(); c.moveTo(x + k * 54, y + 26); c.quadraticCurveTo(x + k * 50, y + 56, x + k * 53, y + 84); c.stroke(); c.restore(); } }
  face(c, L, x, y, nap);
  if (L[EAR]) for (const k of [-1, 1]) { const a = x + k * 53, q = y + 34; c.save(); c.lineWidth = 2.4; if (L[EAR] === 1) T.oval('#fffaf2', a, q, 6.5, 6.5); else if (L[EAR] === 2) { c.strokeStyle = '#e0a63e'; c.lineWidth = 4; c.beginPath(); c.arc(a, q + 3, 8, 0, 7); c.stroke(); } else { star(c, a, q + 2, 10); c.fillStyle = '#f6cf6a'; c.fill(); c.stroke(); } c.restore(); }
}
function face(c, L, x, y, nap) {
  const T = tools(c), dot = (f, a, b, r, q) => T.oval(f, a, b, r, q, 0, false), shade = dye(L, SHADOW), e = L[EYE], X = [-21, 21], arc = (a, b, r, s, t, w = 3.6, col = '#5b4038') => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(a, b, r, s, t); c.stroke(); };
  c.save(); c.lineCap = 'round';
  if (shade) { c.globalAlpha = 0.5; for (const a of X) dot(shade, x + a, y + (nap ? 10 : 9), 12, 9); c.globalAlpha = 1; }
  if (nap) { for (const a of X) arc(x + a, y + 12, 7.5, 0.25, PI - 0.25, 3.4); if (e === 3) for (const k of X) for (const a of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + k + a * 5, y + 19); c.lineTo(x + k + a * 7, y + 24); c.stroke(); } }
  else X.forEach((a, i) => {
    if (e === 1 || (e === 5 && i)) { arc(x + a, y + 19, 8.5, PI + 0.25, -0.25, 4.2); return; }
    if (e === ONE) { dot('#3a2430', x + a, y + 14, 8.6, 11.4); dot('#d9303d', x + a, y + 15.5, 6.6, 8.8); dot('#ff8d84', x + a, y + 20, 4.4, 3); dot('#3a1820', x + a, y + 14, 2.8, 4.4); dot('#fff', x + a + 2.8, y + 9.5, 2.8, 3.2); const k = Math.sign(a); c.lineWidth = 3.2; c.strokeStyle = '#3a2430'; c.beginPath(); c.moveTo(x + a - k * 8, y + 7); c.quadraticCurveTo(x + a + k * 2, y + 0.5, x + a + k * 10, y + 9); c.lineTo(x + a + k * 13.5, y + 7); c.stroke(); return; }
    if (e === 4) { dot('#5b4038', x + a, y + 14, 8, 11); dot('#fff', x + a + 2.6, y + 9.5, 3.4, 3.8); dot('#fff', x + a - 2.6, y + 18, 1.9, 1.9); return; }
    dot('#5b4038', x + a, y + 15, 5.5, 8); if (e === 2) { c.fillStyle = dye(L, SKIN); c.fillRect(x + a - 9, y + 5, 18, 9); c.lineWidth = 3.6; c.strokeStyle = '#5b4038'; c.beginPath(); c.moveTo(x + a - 8, y + 14); c.lineTo(x + a + 8, y + 14); c.stroke(); } else dot('#fff', x + a + 2, y + 11.5, 2.3, 2.3);
    if (e === 3) { const k = Math.sign(a); c.lineWidth = 3; c.strokeStyle = '#5b4038'; for (const [p, q, u, v] of [[4, 9, 11, 4], [5, 12, 13, 10]]) { c.beginPath(); c.moveTo(x + a + k * p, y + q); c.lineTo(x + a + k * u, y + v); c.stroke(); } }
  });
  const blush = dye(L, CHEEK); if (blush) for (const a of [-34, 34]) dot(blush, x + a, y + 28, 9, 6);
  const m = L[MOUTH]; if (m === 0) arc(x, y + 25, 6, 0.3, PI - 0.3, 3, '#a4604f'); else if (m < 4) { const lip = ['#ee8ea0', '#d3454f', '#f0805f'][m - 1]; dot(lip, x - 3.4, y + 29.5, 4.8, 3.4); dot(lip, x + 3.4, y + 29.5, 4.8, 3.4); dot(lip, x, y + 32, 6.4, 3.6); c.lineWidth = 1.6; c.strokeStyle = 'rgba(110,40,40,.6)'; c.beginPath(); c.moveTo(x - 7, y + 30.5); c.quadraticCurveTo(x, y + 32.5, x + 7, y + 30.5); c.stroke(); }
  else if (m === 4) { c.beginPath(); c.moveTo(x - 9, y + 26); c.quadraticCurveTo(x, y + 45, x + 9, y + 26); c.closePath(); c.fillStyle = '#b1524c'; c.fill(); dot('#f29a94', x, y + 34, 4.4, 2.8); } else { arc(x - 4.4, y + 27, 4.4, 0.1, PI - 0.1, 2.8, '#a4604f'); arc(x + 4.4, y + 27, 4.4, 0.1, PI - 0.1, 2.8, '#a4604f'); }
  const k = L[MARK]; if (k === 1) for (const a of [-1, 1]) for (const [p, q] of [[27, 22], [34, 20], [31, 27]]) dot('rgba(160,96,66,.72)', x + a * p, y + q + 2, 1.9, 1.9); else if (k === 2) { heart(c, x + 35, y + 27, 7); c.fillStyle = '#ef6f7f'; c.fill(); } else if (k === 3) { star(c, x + 35, y + 27, 9); c.fillStyle = '#f6c542'; c.fill(); }
  else if (k === 4) { c.save(); c.translate(x - 32, y + 29); c.rotate(-0.4); c.fillStyle = '#f2c79c'; c.beginPath(); c.roundRect(-12, -5, 24, 10, 5); c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(150,96,66,.7)'; c.stroke(); c.fillStyle = '#fff0dc'; c.fillRect(-4, -4, 8, 8); c.restore(); } else if (k === 5) bloom(c, x + 35, y + 27, 10, '#ffffff'); else if (k === 6) dot('#5b4038', x + 30, y + 26, 2.2, 2.2);
  const g = L[SPEC]; if (g && !nap) { c.strokeStyle = g === 3 ? '#e0607a' : '#6b4a3a'; c.lineWidth = 3.4; for (const a of X) { if (g === 3) { heart(c, x + a, y + 14, 14); c.fillStyle = 'rgba(255,170,190,.45)'; } else { c.beginPath(); if (g === 1) c.arc(x + a, y + 15, 15.5, 0, 7); else c.roundRect(x + a - 17, y + 4, 34, 22, 9); c.fillStyle = g === 2 ? '#4a3f4a' : 'rgba(255,255,255,.2)'; } c.fill(); c.stroke(); } c.beginPath(); c.moveTo(x - 6, y + 13); c.quadraticCurveTo(x, y + 9, x + 6, y + 13); c.stroke(); if (g === 2) { c.strokeStyle = 'rgba(255,255,255,.55)'; for (const a of X) { c.beginPath(); c.moveTo(x + a - 9, y + 16); c.lineTo(x + a - 2, y + 9); c.stroke(); } } }
  c.restore();
}
function hat(c, L, x, y, back) {
  const T = tools(c), n = L[HAT], own = (or) => dye(L, HATC, or); if (n === 1) return;
  if (n === 0) {
    const col = own('#f3d48c'), rim = L[HATC] ? mix(col, 0.28) : '#f8dfa2';
    T.shape(col, () => { c.moveTo(x - 51.2, y - 24); c.quadraticCurveTo(x - 46.08, y - 82, x, y - 84); c.quadraticCurveTo(x + 46.08, y - 82, x + 51.2, y - 24); });
    c.fillStyle = L[HATC] ? '#fff3dc' : '#ef9a94'; c.beginPath(); c.moveTo(x - 51.2, y - 27); c.quadraticCurveTo(x, y - 15, x + 51.2, y - 27); c.lineTo(x + 48.64, y - 43); c.quadraticCurveTo(x, y - 31, x - 48.64, y - 43); c.fill(); T.shape(rim, () => c.ellipse(x, y - 20, 92, 17, 0, 0, 7)); return;
  }
  if (n === ONE) { // 흰 털 테두리의 빨간 토끼 귀와 호랑가시
    const col = own(RED); for (const k of [-1, 1]) { T.oval('#fffaf4', x + k * 33, y - 81, 18, 36, k * 0.2); T.oval(col, x + k * 33, y - 80, 11, 28, k * 0.2, false); }
    c.save(); c.lineWidth = 9; c.strokeStyle = mix(col, -0.2); c.beginPath(); c.arc(x, y + 6, 61, PI * 1.17, PI * 1.83); c.stroke(); c.restore();
    if (!back) for (const k of [-1, 1]) { const a = x + k * 39, q = y - 45; c.save(); c.lineWidth = 2.6; for (const r of [-0.75, 0.75]) { c.save(); c.translate(a, q); c.rotate(r + k * 0.3); T.shape('#4f9a57', () => { c.moveTo(0, 3); c.quadraticCurveTo(-10, -4, -6, -9); c.quadraticCurveTo(-10, -14, -4, -17); c.lineTo(0, -23); c.lineTo(4, -17); c.quadraticCurveTo(10, -14, 6, -9); c.quadraticCurveTo(10, -4, 0, 3); }); c.restore(); } for (const [p, r] of [[-5, 1], [5, 1], [0, -6]]) T.oval('#e23b45', a + p, q + r, 5, 5); c.restore(); } }
  else if (n === 2) { const col = own('#d9705f'); T.shape(null, () => {}, false); T.oval(mix(col, -0.14), x, y - 29, 55, 15); T.oval(col, x - 7, y - 47, 68, 29, -0.1); c.lineWidth = 7; c.strokeStyle = mix(col, -0.2); c.beginPath(); c.moveTo(x - 8, y - 74); c.lineTo(x - 3, y - 85); c.stroke(); c.lineWidth = 4; c.strokeStyle = LINE; }
  else if (n === 3) { const col = own('#7fa9cf'); T.oval('#fffaf0', x, y - 80, 17, 17); T.shape(col, () => { c.moveTo(x - 61, y - 18); c.bezierCurveTo(x - 62, y - 78, x + 62, y - 78, x + 61, y - 18); }); c.save(); c.globalAlpha = 0.45; for (const k of [-34, -12, 12, 34]) { c.beginPath(); c.moveTo(x + k, y - 30); c.quadraticCurveTo(x + k * 0.8, y - 54, x + k * 0.35, y - 66); c.stroke(); } c.restore(); T.shape('#fffaf0', () => c.roundRect(x - 66, y - 36, 132, 22, 11)); }
  else if (n === 4) { const col = own('#6f93c4'); T.shape(col, () => { c.moveTo(x - 60, y - 18); c.bezierCurveTo(x - 60, y - 76, x + 60, y - 76, x + 60, y - 18); c.quadraticCurveTo(x, y - 30, x - 60, y - 18); }); T.oval('#fff3dc', x, y - 63, 6, 5); if (back) { T.shape(dye(L, HUE), () => c.ellipse(x, y - 22, 20, 13, 0, PI, 0)); } else { T.shape(mix(col, -0.12), () => { c.moveTo(x - 58, y - 24); c.quadraticCurveTo(x, y - 46, x + 58, y - 24); c.quadraticCurveTo(x + 52, y - 4, x, y - 6); c.quadraticCurveTo(x - 52, y - 4, x - 58, y - 24); }); star(c, x, y - 47, 10); c.fillStyle = '#fff3dc'; c.fill(); } }
  else if (n === 5) { c.save(); c.strokeStyle = '#7fae6c'; c.lineWidth = 7; c.beginPath(); c.ellipse(x, y - 24, 60, 17, 0, back ? PI : 0, back ? 0 : PI, false); c.stroke(); c.restore(); const main = own('#f6a9b8'), C = [main, '#ffffff', '#f6d27a', main, '#c6b0ea', '#ffffff', main]; for (let i = 0; i < 7; i += 1) { const a = PI * (0.03 + i / 6 * 0.94); bloom(c, x + Math.cos(a) * 60, y - 26 + (back ? -1 : 1) * Math.sin(a) * 12 - (back ? 0 : 6), 14, C[i], C[i] === '#f6d27a' ? '#e59a4c' : '#fbe08a'); } }
  else if (n === 6) bow(c, x + (back ? -30 : 30), y - 52, 25, own('#ef8f9e'));
  else if (n === 7) { const col = own('#8f7bc4'); T.shape(col, () => { c.moveTo(x - 50, y - 24); c.quadraticCurveTo(x - 26, y - 70, x - 4, y - 112); c.quadraticCurveTo(x + 14, y - 120, x + 34, y - 104); c.quadraticCurveTo(x + 18, y - 100, x + 22, y - 84); c.quadraticCurveTo(x + 40, y - 52, x + 50, y - 24); }); c.fillStyle = '#f6cf6a'; star(c, x - 6, y - 62, 10); c.fill(); star(c, x + 17, y - 46, 7); c.fill(); T.oval(mix(col, -0.1), x, y - 21, 88, 16); }
  else if (n === 8) { const col = own('#fff1dc'); for (const k of [-1, 1]) { T.oval(col, x + k * 42, y - 60, 21, 21); if (!back) T.oval('#f7b9ae', x + k * 42, y - 58, 11, 11, 0, false); } c.save(); c.lineWidth = 9; c.strokeStyle = L[HATC] ? mix(col, -0.12) : '#f0a99c'; c.beginPath(); c.arc(x, y + 6, 61, PI * 1.13, PI * 1.87); c.stroke(); c.restore(); }
  else if (n === 9) { const col = own('#f6cf6a'); T.shape(col, () => { c.moveTo(x - 33, y - 44); c.lineTo(x - 39, y - 82); c.lineTo(x - 17, y - 64); c.lineTo(x, y - 90); c.lineTo(x + 17, y - 64); c.lineTo(x + 39, y - 82); c.lineTo(x + 33, y - 44); c.quadraticCurveTo(x, y - 37, x - 33, y - 44); }); for (const [k, q] of [[-18, '#ef8c8c'], [0, '#8fcbe6'], [18, '#ef8c8c']]) { c.fillStyle = q; c.beginPath(); c.arc(x + k, y - 52, 4.5, 0, 7); c.fill(); } }
}

// ───────── 온몸 ─────────
const FRONT = ['front', 'armsf', 'swimf', 'floatf'];
/** 256×384 칸에 그린다. cape: 처음 색일 때의 윗옷 색(함께하기에서는 자리마다 다르다), doll: 가방에 매단 인형 */
export function drawPerson(c, w, h, kind, cape = '#8fc9bd', doll = -1, look = BARE) {
  const L = look, T = tools(c), { shape, oval } = T, skin = dye(L, SKIN), hair = dye(L, HUE), santa = L[TOP] === ONE, top = dye(L, TOPC, santa ? RED : cape), x = w / 2, n = santa ? 5 : L[TOP], low = L[LOW], lowC = dye(L, LOWC, low === 2 || low === 3 ? '#d99a8c' : '#8393b5');
  const sit = kind === 'sit', back = !FRONT.includes(kind), wide = kind === 'arms' || kind === 'armsf', crawl = kind === 'swim' || kind === 'swimf', bob = kind === 'float' || kind === 'floatf', oy = sit ? h * 0.20 : 0;
  c.lineJoin = c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = LINE; const shoeC = dye(L, SHOEC, null), bagC = dye(L, BAGC, null), neckC = dye(L, NECKC, null);
  if (kind === 'roll') { // 몸을 둥글게 말고 구른다. 가운데는 아래에서 0.27
    const y = h * .73, r = 84, ball = () => c.arc(x, y, r, 0, 7); for (const [a, b] of [[-26, 82], [22, 86]]) shape(L[SHOE] === 4 ? skin : shoeC || (L[SHOE] === ONE ? '#37313a' : '#b07a56'), () => c.ellipse(x + a, y + b - 6, 24, 15, a * 0.01, 0, 7));
    shape(top, ball); if (santa) { c.save(); c.beginPath(); ball(); c.clip(); c.lineWidth = 13; c.strokeStyle = '#fffaf4'; c.beginPath(); c.arc(x + 30, y - 24, 62, 0, 7); c.stroke(); c.restore(); shape(null, ball); } else if (L[WEAVE]) { weave(c, L[WEAVE], top, ball, [x - r, y - r, x + r, y + r]); shape(null, ball); } c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(x - 46, y + 8, 13, 36, .4, 0, 7); c.fill();
    if (L[BAG] === 0 || L[BAG] === 3) { shape(bagC || (L[BAG] ? '#fff1dc' : '#e7b48a'), () => c.roundRect(x - 62, y - 26, 62, 66, 18)); if (!L[BAG]) shape(bagC ? mix(bagC, -0.12) : '#d99a70', () => c.roundRect(x - 62, y - 26, 62, 26, 13)); } else if (L[BAG] === 2) shape(bagC || '#fffdf6', () => c.ellipse(x - 34, y + 4, 40, 24, -0.5, 0, 7)); drawCharm(c, doll, x - 30, y + 26, 17);
    shape(hair, () => c.ellipse(x + 36, y - 30, 44, 42, 0, 0, 7)); if (L[NECK] !== 1) shape(neckC || (L[NECK] === 2 ? '#ef8f9e' : L[NECK] === 3 ? '#f6cf6a' : '#fff0cf'), () => c.roundRect(x + 8, y + 4, 58, L[NECK] === 3 ? 8 : 20, L[NECK] === 3 ? 4 : 10)); shape(skin, () => c.ellipse(x + 58, y + 34, 15, 13, 0, 0, 7));
    c.save(); c.translate(x + 40, y - 52); c.rotate(0.42); if (L[HAT] === 0) { const col = dye(L, HATC, '#f3d48c'); shape(col, () => { c.moveTo(-38, 0); c.quadraticCurveTo(-34, -44, 0, -46); c.quadraticCurveTo(34, -44, 38, 0); }); c.fillStyle = L[HATC] ? '#fff3dc' : '#ef9a94'; c.fillRect(-37, -15, 74, 13); shape(L[HATC] ? mix(col, 0.28) : '#f8dfa2', () => c.ellipse(0, 2, 66, 13, 0, 0, 7)); } else { c.scale(0.7, 0.7); hat(c, L, 0, 24, true); } c.restore(); return;
  }
  const hy = h * .315 + oy, cloak = n === 0, long = n === 4 || n === 5;
  const arm = (x0, y0, x1, y1, thin = 1) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); c.save(); c.translate(x0, y0); c.rotate(a); c.scale(1, thin); shape(skin, () => c.ellipse(l + 6, 0, 13, 12, 0, 0, 7)); if (santa) { shape(skin, () => { c.moveTo(0, -10); c.lineTo(l + 4, -9); c.lineTo(l + 4, 9); c.lineTo(0, 11); }); shape(top, () => c.roundRect(l * 0.16, -14, 17, 28, 7)); } else shape(top, () => { c.moveTo(0, -13); c.lineTo(l, -16); c.quadraticCurveTo(l + 7, 0, l, 16); c.lineTo(0, 15); }); c.restore(); };
  if (L[BAG] === 2) for (const k of [-1, 1]) if (!back) wing(c, x + k * 40, h * .6 + oy, k, bagC || '#fffdf6', 1.02);
  if (!back) behind(c, L, x, hy, false);
  if (kind === 'hang') for (const s of [-1, 1]) arm(w * (.5 + s * .11), h * .5, w * (.5 + s * .24), h * .085);
  if (wide) for (const s of [-1, 1]) arm(w * (.5 + s * .1), h * .53, w * (.5 + s * .42), h * .485);
  if (crawl) { arm(w * .58, h * .5, w * .8, h * .22); arm(w * .4, h * .53, w * .14, h * .57); } if (bob) for (const s of [-1, 1]) arm(w * (.5 + s * .1), h * .53, w * (.5 + s * .37), h * .575);
  // 다리와 신발
  const pants = low === 1 || low === 4, shorts = !cloak && !long && low === 0, SH = L[SHOE];
  if (sit) for (const k of [.30, .70]) { shape(SH === 4 ? skin : shoeC || (SH === ONE ? '#37313a' : SH ? ['', '#e8bf56', '#fffaf2', '#c79a78'][SH] : '#7d6a5e'), () => c.ellipse(w * k, h * .965, 34, 12, 0, 0, 7)); if (SH === 3) oval('#fff6ea', w * k + (k < .5 ? 24 : -24), h * .955, 13, 12); }
  else for (const k of [.42, .58]) {
    const a = w * k; shape(skin, () => c.rect(a - 9, h * (santa ? .74 : .82), 18, h * (santa ? .18 : .1))); if (pants) shape(lowC, () => c.rect(a - 14, h * .74, 28, h * .185));
    if (SH === ONE) { const col = shoeC || '#37313a'; shape(col, () => { c.moveTo(a - 13, h * .848); c.lineTo(a + 13, h * .848); c.lineTo(a + 14, h * .925); c.quadraticCurveTo(a + 21, h * .945, a + 18, h * .972); c.quadraticCurveTo(a, h * .99, a - 18, h * .972); c.quadraticCurveTo(a - 21, h * .945, a - 14, h * .925); }); if (!back) { c.save(); c.lineWidth = 2.2; c.strokeStyle = '#d9d2dc'; for (let i = 0; i < 3; i += 1) { const q = h * (.868 + i * .022); c.beginPath(); c.moveTo(a - 6, q); c.lineTo(a + 6, q + 7); c.moveTo(a + 6, q); c.lineTo(a - 6, q + 7); c.stroke(); } c.restore(); } }
    else if (SH === 4) shape(skin, () => c.ellipse(a, h * .955, 16, 11, 0, 0, 7)); else if (SH === 1) shape(shoeC || '#e8bf56', () => { c.moveTo(a - 14, h * .875); c.lineTo(a + 14, h * .875); c.lineTo(a + 19, h * .965); c.quadraticCurveTo(a, h * .995, a - 19, h * .965); });
    else { shape(shoeC || ['#b07a56', '', '#fffaf2', '#c79a78'][SH], () => c.ellipse(a, h * .955, 19, 15, 0, 0, 7)); if (SH === 2) { c.fillStyle = shoeC ? '#fffaf2' : '#e9806f'; c.fillRect(a - 16, h * .963, 32, 5); } else if (SH === 3) oval('#fff6ea', a, h * .918, 18, 9); }
  }
  // 옷
  const by = h * (sit ? .97 : santa ? .8 : .87), sy = h * .47 + oy, box = (a, b) => [x - a, sy, x + a, b];
  const robe = () => { c.moveTo(w * .37, sy); c.quadraticCurveTo(w * .22, h * .66 + oy * .6, w * (sit ? .19 : .24), by); c.quadraticCurveTo(w * .5, by + 14, w * (sit ? .81 : .76), by); c.quadraticCurveTo(w * .78, h * .66 + oy * .6, w * .63, sy); };
  const hem = sit ? h * .885 : h * .735, waist = h * (santa ? (sit ? .8 : .61) : sit ? .84 : .66);
  const shirt = () => { c.moveTo(w * .38, sy); c.quadraticCurveTo(w * .295, sy + 34, w * .3, hem); c.quadraticCurveTo(w * .5, hem + 12, w * .7, hem); c.quadraticCurveTo(w * .705, sy + 34, w * .62, sy); }, dress = () => { c.moveTo(w * .385, sy); c.quadraticCurveTo(w * .32, waist - 18, w * .345, waist); c.quadraticCurveTo(w * .25, (waist + by) / 2, w * (sit ? .18 : .215), by); c.quadraticCurveTo(w * .5, by + 16, w * (sit ? .82 : .785), by); c.quadraticCurveTo(w * .75, (waist + by) / 2, w * .655, waist); c.quadraticCurveTo(w * .68, waist - 18, w * .615, sy); };
  const coat = () => { c.moveTo(w * .375, sy); c.quadraticCurveTo(w * .28, sy + 50, w * (sit ? .22 : .275), by); c.quadraticCurveTo(w * .5, by + 10, w * (sit ? .78 : .725), by); c.quadraticCurveTo(w * .72, sy + 50, w * .625, sy); };
  const crop = () => { const q = sit ? h * .82 : h * .625; c.moveTo(w * .38, sy); c.quadraticCurveTo(w * .3, sy + 24, w * .315, q); c.quadraticCurveTo(w * .5, q + 10, w * .685, q); c.quadraticCurveTo(w * .7, sy + 24, w * .62, sy); }, cut = [robe, shirt, shirt, shirt, coat, dress, crop, shirt][n];
  const skirtY = sit ? h * .97 : h * (low === 3 ? .905 : .84), skirt = () => { const t = n === 6 ? (sit ? h * .8 : h * .6) : waist, s = (low === 3 ? .245 : .23) - (sit ? .04 : 0); c.moveTo(w * .345, t); c.quadraticCurveTo(w * .28, (t + skirtY) / 2, w * s, skirtY); c.quadraticCurveTo(w * .5, skirtY + 15, w * (1 - s), skirtY); c.quadraticCurveTo(w * .72, (t + skirtY) / 2, w * .655, t); };
  const gown = n === 5, hip = () => { const q = sit ? h * .97 : h * (shorts ? .85 : .81); c.moveTo(w * .325, waist); c.quadraticCurveTo(w * (sit ? .2 : .29), (waist + q) / 2, w * (sit ? .23 : .31), q); c.quadraticCurveTo(w * .5, q + (sit ? 12 : 4), w * (sit ? .77 : .69), q); c.quadraticCurveTo(w * (sit ? .8 : .71), (waist + q) / 2, w * .675, waist); };
  if (!cloak && !gown) { if (low === 2 || low === 3) { shape(lowC, skirt); c.save(); c.globalAlpha = 0.45; c.lineWidth = 3; for (const k of [-.12, 0, .12]) { c.beginPath(); c.moveTo(x + w * k * .7, waist + 14); c.lineTo(x + w * k * 1.25, skirtY + 4); c.stroke(); } c.restore(); } else shape(lowC, hip); } else if (low === 3 && !sit) shape(lowC, skirt); // 망토·원피스 아래로는 긴치마 끝만 보인다
  const still = !cloak && !wide && !crawl && !bob && kind !== 'hang'; if (still) for (const s of [-1, 1]) arm(w * (.5 + s * .115), sy + 16, w * (.5 + s * .215), (sit ? h * .835 : h * .675), 0.9);
  shape(top, cut); if (L[WEAVE] && !santa) { weave(c, L[WEAVE], top, cut, box(w * .33, by)); shape(null, cut); }
  if (cloak) { c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(w * .38, h * .66 + oy * .7, 13, 40, .22, 0, 7); c.fill(); }
  const dark = mix(top, -0.16), pale = mix(top, 0.42), y0 = sy + 10;
  if (n === 1) { c.save(); c.lineWidth = 11; c.strokeStyle = dark; c.beginPath(); c.moveTo(w * .315, hem - 5); c.quadraticCurveTo(x, hem + 6, w * .685, hem - 5); c.stroke(); c.restore(); }
  else if (n === 2 && !back) { c.lineWidth = 3; c.beginPath(); c.moveTo(x, sy + 20); c.lineTo(x, hem + 5); c.stroke(); c.lineWidth = 4; c.fillStyle = '#fff8ea'; for (const k of [28, 48, 68]) { c.beginPath(); c.arc(x, sy + k, 4, 0, 7); c.fill(); } for (const s of [-1, 1]) shape(pale, () => { c.moveTo(x, sy + 24); c.lineTo(x + s * 32, sy + 32); c.lineTo(x + s * 32, sy + 4); c.lineTo(x, sy + 6); }); }
  else if (n === 3) { if (back) shape(dark, () => { c.moveTo(x - 36, sy + 2); c.quadraticCurveTo(x - 38, sy + 54, x, sy + 62); c.quadraticCurveTo(x + 38, sy + 54, x + 36, sy + 2); }); else { shape(dark, () => { c.moveTo(x - 28, hem - 28); c.lineTo(x + 28, hem - 28); c.lineTo(x + 36, hem - 2); c.lineTo(x - 36, hem - 2); }); c.lineWidth = 3.4; c.strokeStyle = '#fff8ea'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 11, sy + 24); c.lineTo(x + s * 12, sy + 46); c.stroke(); } c.lineWidth = 4; c.strokeStyle = LINE; } }
  else if (n === 4) { if (back) { c.beginPath(); c.moveTo(x, waist + 18); c.lineTo(x, by + 4); c.stroke(); shape(dark, () => c.roundRect(x - 30, waist - 4, 60, 13, 6)); } else { c.beginPath(); c.moveTo(x, sy + 34); c.lineTo(x, by + 4); c.stroke(); c.fillStyle = '#fff3d6'; for (const k of [48, 74, 100]) for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 12, sy + k, 4.6, 0, 7); c.fill(); } for (const s of [-1, 1]) shape(pale, () => { c.moveTo(x, sy + 40); c.lineTo(x + s * 40, sy + 26); c.lineTo(x + s * 32, sy + 2); c.lineTo(x, sy + 8); }); } }
  else if (santa) { // 어깨를 드러낸 층층 원피스: 아래 단부터 위로 겹친다
    const deep = mix(top, -0.22), L3 = [0, 1, 2].map((i) => waist + (by - waist) * (i + 1) / 3); for (let i = 2; i >= 0; i -= 1) { const y1 = L3[i], half = w * ((sit ? .22 : .2) + i * (sit ? .05 : .045)), up = w * (.155 + i * .03), y2 = waist + (by - waist) * i / 3 - 4, wave = (e) => { c.moveTo(x - up, y2); c.quadraticCurveTo(x - half * 0.9, (y1 + y2) / 2, x - half, y1 + e); for (let j = 0; j < 6; j += 1) { const a = x - half + half * 2 * j / 6, b = half * 2 / 6; c.quadraticCurveTo(a + b / 2, y1 + e + 9, a + b, y1 + e); } c.quadraticCurveTo(x + half * 0.9, (y1 + y2) / 2, x + up, y2); }; shape(deep, () => wave(5)); shape(top, () => wave(-1), false); }
    shape(deep, () => c.roundRect(w * .345, waist - 5, w * .31, 9, 4)); shape(skin, () => { c.moveTo(w * .385, sy - 6); c.quadraticCurveTo(w * .35, sy + 8, w * .355, sy + 20); c.lineTo(w * .645, sy + 20); c.quadraticCurveTo(w * .65, sy + 8, w * .615, sy - 6); });
    c.save(); c.lineWidth = 3; for (let i = 0; i < 6; i += 1) { c.beginPath(); c.arc(w * (.36 + i * .056), sy + 23, 9.5, 0, 7); c.fillStyle = '#fffaf4'; c.fill(); c.stroke(); } c.fillStyle = '#fffaf4'; c.fillRect(w * .36, sy + 16, w * .28, 14); c.restore(); if (back) bow(c, x, waist, 17, deep); }
  else if (n === 5) { shape('#fff6e6', () => c.roundRect(w * .335, waist - 7, w * .33, 13, 6)); if (back) bow(c, x, waist, 17, '#fff6e6'); else { c.fillStyle = '#fff6e6'; for (const k of [30, 46]) { c.beginPath(); c.arc(x, sy + k, 4, 0, 7); c.fill(); } } c.save(); c.lineWidth = 6; c.strokeStyle = 'rgba(255,250,238,.8)'; c.beginPath(); c.moveTo(w * .235, by - 10); c.quadraticCurveTo(x, by + 5, w * .765, by - 10); c.stroke(); c.restore(); }
  else if (n === 6 && !back) { c.save(); c.lineWidth = 9; c.strokeStyle = '#fffaf2'; c.beginPath(); c.moveTo(x - 24, sy + 4); c.lineTo(x + 8, sy + 46); c.moveTo(x + 24, sy + 4); c.lineTo(x + 2, sy + 36); c.stroke(); c.restore(); shape('#d9606a', () => { c.moveTo(x + 2, sy + 40); c.lineTo(x + 14, sy + 40); c.lineTo(x + 22, sy + 104); c.lineTo(x + 8, sy + 104); }); shape('#d9606a', () => c.ellipse(x + 16, sy + 42, 14, 7, -0.3, 0, 7)); }
  else if (n === 7) { if (back) { shape('#fffaf0', () => { c.moveTo(x - 38, sy + 2); c.lineTo(x - 42, sy + 48); c.lineTo(x + 42, sy + 48); c.lineTo(x + 38, sy + 2); }); c.save(); c.lineWidth = 4; c.strokeStyle = dark; c.strokeRect(x - 34, sy + 4, 68, 36); c.restore(); } else { for (const s of [-1, 1]) shape('#fffaf0', () => { c.moveTo(x, sy + 46); c.lineTo(x + s * 42, sy + 22); c.lineTo(x + s * 34, sy); c.lineTo(x, sy + 8); }); bow(c, x, sy + 50, 15, '#e4707a'); } }
  if (low === 4 && !cloak && !long) { const bib = sit ? h * .77 : h * .59; for (const s of [-1, 1]) shape(lowC, () => c.roundRect(x + s * 25 - 6, sy + 6, 12, bib - sy + 8, 5)); shape(lowC, () => c.roundRect(x - 34, bib, 68, waist - bib + 14, 9)); if (!back) { c.fillStyle = '#f6cf6a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 25, bib + 8, 5, 0, 7); c.fill(); } } }
  // 가방
  if (back) {
    const y = h * .57 + oy, B = L[BAG]; if (B === 0) { shape(bagC || '#e7b48a', () => c.roundRect(w * .37, y, w * .26, h * .19, 18)); shape(bagC ? mix(bagC, -0.12) : '#d99a70', () => c.roundRect(w * .37, y, w * .26, h * .075, 14)); c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(w * .5, y + h * .075, 6, 0, 7); c.fill(); }
    else if (B === 2) for (const k of [-1, 1]) wing(c, x + k * 6, y + 10, k, bagC || '#fffdf6', 1.16); else if (B === 3) { const q = bagC || '#fff1dc'; for (const k of [-1, 1]) { oval(q, x + k * 25, y + 2, 12, 12); oval('#f7b9ae', x + k * 25, y + 2, 6, 6, 0, false); } oval(q, x, y + 34, 39, 36); for (const k of [-1, 1]) { c.fillStyle = '#5a4038'; c.beginPath(); c.ellipse(x + k * 13, y + 30, 3.4, 5, 0, 0, 7); c.fill(); oval('rgba(247,150,140,.7)', x + k * 23, y + 40, 6, 4, 0, false); } c.fillStyle = '#5a4038'; c.beginPath(); c.ellipse(x, y + 37, 3.4, 2.4, 0, 0, 7); c.fill(); }
    drawCharm(c, doll, w * .66, y + h * .03, 21);
  } else { if (cloak) { c.fillStyle = '#fff3d6'; for (const y of [.62, .71]) { c.beginPath(); c.arc(w * .5, h * y, 5, 0, 7); c.fill(); } } drawCharm(c, doll, w * .69, h * .585, 19); }
  // 머리
  if (back) behind(c, L, x, hy, true); head(c, L, x, hy, back);
  // 목
  const N = L[NECK], ny = h * .455 + oy; if (N === 0) { if (!(back && [1, 3, 8, ONE].includes(L[STYLE]))) shape(neckC || '#fff0cf', () => c.roundRect(w * .35, ny, w * .30, 25, 12)); }
  else if (N === 2) { if (!back) bow(c, x, ny + 14, 17, neckC || '#ef8f9e'); } else if (N === 3 && !back) { c.save(); c.lineWidth = 3.4; c.strokeStyle = '#e0a63e'; c.beginPath(); c.arc(x, ny - 8, 30, 0.25, PI - 0.25); c.stroke(); heart(c, x, ny + 26, 9); c.fillStyle = neckC || '#ef7f8c'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = LINE; c.stroke(); c.restore(); }
  hat(c, L, x, hy, back);
}
function wing(c, x, y, s, col, k) { const T = tools(c); c.save(); c.translate(x, y); c.scale(s * k, k); T.shape(col, () => { c.moveTo(0, 6); c.bezierCurveTo(14, -44, 62, -58, 72, -34); c.quadraticCurveTo(76, -16, 62, -8); c.quadraticCurveTo(66, 10, 48, 14); c.quadraticCurveTo(46, 32, 26, 30); c.quadraticCurveTo(8, 30, 0, 6); }); c.globalAlpha = 0.4; c.lineWidth = 3; c.beginPath(); c.moveTo(16, 0); c.quadraticCurveTo(36, -14, 58, -10); c.moveTo(14, 12); c.quadraticCurveTo(30, 6, 46, 12); c.stroke(); c.restore(); }
/** 잠든 얼굴. 앞모습과 같은 크기로 (0, 0)이 머리 가운데 */
export function drawNap(c, look) { c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = LINE; behind(c, look, 0, 0, false, true); head(c, look, 0, 0, false, true); c.restore(); }
/** 어울리는 색끼리 골라 주는 무작위 차림 */
export function randomLook(rnd = Math.random) {
  const pick = (n) => Math.floor(rnd() * n), L = BODY_LOOK.map((n) => pick(n)), set = [[1, 11, 7], [2, 5, 10], [3, 7, 11], [4, 11, 10], [5, 2, 11], [6, 11, 7], [8, 3, 11], [9, 8, 11], [11, 9, 10], [7, 3, 1]][pick(10)];
  L[TOPC] = set[0]; L[LOWC] = L[NECKC] = set[1]; L[HATC] = set[pick(3)]; L[SHOEC] = set[2]; L[BAGC] = pick(2) ? set[2] : 0; if (pick(3)) L[MARK] = 0; if (pick(3)) L[SPEC] = 0; if (pick(3)) L[WEAVE] = 0; if (pick(2)) L[SHADOW] = 0; if (pick(4)) L[SHOE] = pick(4); return L;
}
