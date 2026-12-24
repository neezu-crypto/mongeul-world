// 피아노 리듬게임의 곡과 악보. 화면과 상관없는 계산만 해서 시험(server/tests/chart.mjs)에서도 읽는다.
//  가락은 '음길이' 묶음: C5:1 = 도 한 박, r:0.5 = 반 박 쉼. 길이를 안 적으면 앞의 길이를 잇는다. 모두 저작권이 끝난 옛 곡이거나(작은 별·환희의 노래·엘리제·캐논) 이 게임을 위해 지은 가락(몽글 산책)
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s) => { const [, n, a, o] = /^([A-G])(#|b)?(\d)$/.exec(s); return BASE[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + (+o + 1) * 12; };
const line = (s) => { let t = 0, d = 1; const out = []; for (const q of s.trim().split(/[\s|]+/)) { const [n, l] = q.split(':'); if (l) d = +l; if (n !== 'r') out.push({ t, d, m: midi(n) }); t += d; } return { notes: out, len: t }; };
const CHORD = { C: [48, 52, 55], G: [43, 47, 50], F: [41, 45, 48], Am: [45, 48, 52], Em: [40, 43, 47] };
/** 화음 이름을 step박마다 펼친 왼손 */
export const left = (s, step) => s.trim().split(/[\s|]+/).flatMap((n, i) => { const [a, b, c] = CHORD[n]; return step >= 2 ? [[i * step, a], [i * step + 1, b], [i * step + 1, c]] : [[i * step, a], [i * step + step / 2, c]]; });
const twice = (s) => `${s} ${s}`;
const STAR_A = 'C5:1 C5 G5 G5 A5 A5 G5:2 F5:1 F5 E5 E5 D5 D5 C5:2', STAR_B = 'G5:1 G5 F5 F5 E5 E5 D5:2';
const JOY_A = 'E5:1 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5', JOY_1 = 'E5:1.5 D5:0.5 D5:2', JOY_2 = 'D5:1.5 C5:0.5 C5:2', JOY_B = 'D5:1 D5 E5 C5 D5 E5:0.5 F5 E5:1 C5 D5 E5:0.5 F5 E5:1 D5 C5 D5 G4:2';
const WALK = 'E5:1 G5 A5:2 G5:1 E5 D5:2 E5:1 G5 C6:2 A5:1 G5 G5:2 A5:1 C6 A5 G5 E5 G5 A5:2 G5:1 E5 D5 E5 C5 C5:3', WALK_L = 'C Am C G C C F C F C C Am C G C C';
//  엘리제를 위하여: 한 박을 16분음표 넷으로 센다
const EL_1 = 'E5:0.25 D#5 E5 B4 D5 C5 A4:0.5 r:0.25 C4 E4 A4 B4:0.5 r:0.25 E4 G#4 B4', EL_2 = 'C5:0.5 r:0.25 E4 E5 D#5', EL_3 = 'E5:0.25 D#5 E5 B4 D5 C5 A4:0.5 r:0.25 C4 E4 A4 B4:0.5 r:0.25 E4 C5 B4', EL_B = 'A4:0.5 r:0.25 B4 C5 D5 E5:0.75 G4:0.25 F5 E5 D5:0.75 F4:0.25 E5 D5 C5:0.75 E4:0.25 D5 C5 B4:0.5 r:0.25 E4 E5 D#5';
const ELISE = `E5:0.25 D#5 ${EL_1} ${EL_2} ${EL_3} ${EL_B} ${EL_1} ${EL_2} ${EL_3} A4:1.5`;
const elise = () => { const am = [45, 52, 57], e = [40, 52, 56], c = [48, 55, 60], g = [43, 55, 59], bars = [null, am, e, am, null, am, e, am, c, g, am, e, null, am, e, am, null, am, e, am]; return bars.flatMap((b, i) => (b ? b.map((m, k) => [0.5 + i * 1.5 + k * 0.25, m]) : [])); };
const CANON = 'E5:2 D5 C5 B4 A4 G4 A4 B4 C5:1 E5 G5 F5 E5 C5 E5 D5 C5 A4 C5 G4 F4 A4 G4 F4 G5:0.5 E5:0.25 F5 G5:0.5 E5:0.25 F5 G5 G4 A4 B4 C5 D5 E5 F5 E5:0.5 C5:0.25 D5 E5:0.5 E4:0.25 F4 G4 A4 G4 F4 G4 E4 F4 G4 F4:0.5 A4:0.25 G4 F4:0.5 E4:0.25 D4 E4 D4 C4 D4 E4 F4 G4 A4 F4:0.5 A4:0.25 G4 A4:0.5 B4:0.25 C5 G4 A4 B4 C5 D5 E5 F5 G5 E5:4';
export const SONGS = {
  star: { name: '작은 별', bpm: 100, tune: twice(`${STAR_A} ${STAR_B} ${STAR_B} ${STAR_A}`), left: left(twice('C C F C F C G C C F C G C F C G C C F C F C G C'), 2) },
  walk: { name: '몽글 산책', bpm: 104, tune: twice(WALK), left: left(twice(WALK_L), 2) },
  joy: { name: '환희의 노래', bpm: 116, tune: [JOY_A, JOY_1, JOY_A, JOY_2, JOY_B, JOY_A, JOY_2].join(' '), left: left('C C G G C C G G C C G G C C G C G C G C G Am F G C C G G C C G C', 2) },
  canon: { name: '캐논', bpm: 60, tune: CANON, left: left('C G Am Em F C F G C G Am Em F C F G C G Am Em F C F G C C', 2) },
  elise: { name: '엘리제를 위하여', bpm: 66, tune: ELISE, left: elise() },
};
export const CAROL_IDS = ['bells', 'night']; // 크리스마스 철의 곡(carols.js). 철이 아니어도 기록은 지킨다
export const LEVELS = ['쉬움', '보통', '어려움'], LANES = 7;
/** 악보: notes(내가 칠 것) { t 초, lane, m, hold 초 } · auto(저절로 나는 것) { t, m, k } · end 초 */
export function build(id, level) {
  const S = SONGS[id], B = 60 / S.bpm, { notes: tune, len } = line(S.tune), pitch = [...new Set(tune.map((n) => n.m))].sort((a, b) => a - b), hi = Math.max(1, pitch.length - 1), home = (m) => Math.round(pitch.indexOf(m) / hi * (LANES - 1));
  const notes = [], auto = S.left.map(([t, m]) => ({ t: t * B, m, k: 0.38 })), gap = [0.42, 0, 0][level]; let kept = -9, prev = null, lane = 0;
  for (const n of tune) {
    const t = n.t * B, d = n.d * B; if (t - kept < gap - 0.001) { auto.push({ t, m: n.m, k: 0.75 }); continue; } kept = t;
    let L = home(n.m); if (prev !== null && n.m === prev) L = lane; else if (prev !== null && L === lane) { L += n.m > prev ? 1 : -1; if (L < 0) L = 1; if (L >= LANES) L = LANES - 2; } lane = L; prev = n.m;
    notes.push({ t, lane: L, m: n.m, hold: d >= 1.1 ? d - 0.35 : 0 });
  }
  if (level === 2) { // 어려움: 센박에는 화음을 겹치고, 긴 음 사이에는 작은 음을 넣는다
    const more = [], chordAt = (t) => { const L = S.left.filter(([q]) => q <= t + 0.01).slice(-3); return L.length ? L.map(([, m]) => m + 12) : [60, 64, 67]; };
    tune.forEach((n, i) => { const at = notes[i], C = chordAt(n.t), add = (t, m, dist) => { const L = at.lane + (at.lane >= 3 ? -dist : dist); more.push({ t: t * B, lane: Math.max(0, Math.min(LANES - 1, L)), m, hold: 0 }); }; if (Math.abs(n.t % 2) < 0.01 && n.d >= 0.5) add(n.t, C[0], 3); if (n.d * B >= 0.5) add(n.t + n.d / 2, C[C.length - 1], 2); if (n.d >= 4) add(n.t + n.d * 0.75, C[0], 3); });
    notes.push(...more); notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  }
  auto.sort((a, b) => a.t - b.t); return { name: S.name, notes, auto, end: len * B + 1.2 };
}
