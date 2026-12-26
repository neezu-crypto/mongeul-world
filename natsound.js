// 자연·걸음 소리(녹음). 파일과 출처는 sfx 폴더. 아직 못 읽었거나 읽지 못한 소리는 sound.js의 합성음이 대신 난다.
//  예전 합성음으로 되돌리고 싶은 소리는 이름을 OFF에 적는다. 예: ['cloth', 'film', 'glass']
import { SOUNDS } from './where.js?v=215';
const OFF = [];
//  이어지는 소리: [파일, 크기, 빠르기, 밝기(dB)]. 모두 -24 LUFS로 맞춰 두었다
const LOOP = {
  sea: ['sea', 0.62], lake: ['lake', 0.5], birds: ['birds', 0.26], crickets: ['crickets', 0.48], wind: ['wind', 0.5], fire: ['fire', 0.8],
  rain: ['rain', 1.5], leaf: ['leaf', 0.85], drops: ['drops', 0.55], cloth: ['cloth', 1.25], film: ['cloth', 1.1, 1.16, 5], glass: ['glass', 1.25],
  frogs: ['frogs', 0.3], gale: ['gale', 0.75], wake: ['wake', 0.36], clock: ['clock', 0.2],
  lava: ['lava', 0.48], chill: ['chill', 0.55], cable: ['cable', 0.34], deck: ['deck', 0.5],
};
//  한 번 나는 소리: [파일, 크기, 조각 수, 조각 길이(초), 가끔 나는 소리]. 조각이 있으면 이어 둔 파일에서 하나를 고른다. 가끔 나는 소리는 처음 필요할 때 읽는다
const SHOT = { grass: ['grass', 0.3, 9], snow: ['snow', 0.36, 8], door: ['door', 0.42], splash: ['splash', 0.6], burner: ['burner', 0.55],
  dirt: ['dirt', 0.42, 9], stone: ['stone', 0.34, 9], sand: ['sand', 0.3, 9], puddle: ['puddle', 0.4, 4], row: ['row', 0.2, 3, 1.35], axe: ['axe', 0.45], crack: ['crack', 0.3], saw: ['saw', 0.24, 2, 0.36], strike: ['strike', 0.4], board: ['board', 0.16], cast: ['cast', 0.2], drop: ['drop', 0.28], sprinkle: ['sprinkle', 0.36, 3, 1.35], tea: ['tea', 0.28], shutter: ['shutter', 0.3],
  thunder: ['thunder', 0.36, 3, 7.5, true], owl: ['owl', 0.24, 4, 3.7, true], gull: ['gull', 0.2, 4, 1.5, true],
  zip: ['zip', 0.13], horn: ['horn', 0.62, 0, 0, true], toot: ['toot', 0.6, 0, 0, true], fall: ['fall', 0.8, 0, 0, true], bell: ['bell', 0.35, 0, 0, true], erupt: ['erupt', 0.5, 0, 0, true], creak: ['creak', 0.16, 0, 0, true], piano: ['piano', 0.6, 5, 5, true],
  //  해상전투. 게임장에 다가가거나 배가 보이면 미리 읽는다
  jet: ['jet', 0.42, 0, 0, true], plash: ['plash', 0.6, 3, 1.3, true], douse: ['douse', 0.62, 3, 1.9, true], soak: ['soak', 0.75, 0, 0, true], scoop: ['scoop', 0.5, 3, 1.2, true], latch: ['latch', 0.5, 0, 0, true], good: ['good', 0.26, 0, 0, true], ding: ['ding', 0.3, 0, 0, true], cheer: ['cheer', 0.34, 0, 0, true] };
export const BATTLE = ['jet', 'plash', 'douse', 'soak', 'scoop', 'latch', 'good', 'ding', 'cheer', 'toot'];
const X = 1.2, buf = {}, state = {}, live = {}, last = {}; let ctx = null, out = null;

export function init(c, dest) { ctx = c; out = dest; for (const id in SHOT) if (!SHOT[id][4]) load(SHOT[id][0], true); }
function load(f, shot, rare) {
  if (state[f]) return; state[f] = 'wait';
  fetch(new URL(`${f}.${(shot && !rare) || f === 'fire' ? 'flac' : 'mp3'}`, SOUNDS)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((a) => ctx.decodeAudioData(a)).then((b) => { buf[f] = shot ? b : seam(b); state[f] = 'ok'; }).catch((e) => { state[f] = 'fail'; console.warn('소리를 읽지 못해 예전 소리로 대신함:', f, e); });
}
/** 끝을 처음과 겹쳐 이음새 없이 되풀이되게 한다 */
function seam(b) {
  const x = Math.round(X * b.sampleRate), n = b.length - x, q = ctx.createBuffer(b.numberOfChannels, n, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c += 1) { const s = b.getChannelData(c), d = q.getChannelData(c); d.set(s.subarray(0, n)); for (let i = 0; i < x; i += 1) { const k = i / x; d[i] = s[i] * Math.sqrt(k) + s[n + i] * Math.sqrt(1 - k); } } return q;
}
let hush = 1; /** 이어지는 자연 소리를 한꺼번에 낮춘다(전투 음악이 나는 동안) */
export const bed = (k) => { hush = k; };
/** 이어지는 소리의 크기(0~1). 들릴 때 처음 읽고, 오래 안 들리면 멈춘다. 녹음이 나고 있으면 true */
export function level(id, v, tau = 0.6) {
  if (!ctx || OFF.includes(id)) return false; v *= hush; const [f, vol, rate = 1, air = 0] = LOOP[id], now = ctx.currentTime; let L = live[id];
  if (v > 0.004) load(f); if (state[f] !== 'ok') return false;
  if (!L) { if (v <= 0.004) return true; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[f]; s.loop = true; s.playbackRate.value = rate; g.gain.value = 0; if (air) { const h = ctx.createBiquadFilter(); h.type = 'highshelf'; h.frequency.value = 2200; h.gain.value = air; s.connect(h); h.connect(g); } else s.connect(g); g.connect(out); s.start(0, Math.random() * buf[f].duration); L = live[id] = { s, g, v: -1, quiet: 0 }; }
  if (v > 0.004) L.quiet = 0; else if (!L.quiet) L.quiet = now; else if (now - L.quiet > 12) { L.s.stop(); L.g.disconnect(); delete live[id]; return true; }
  if (Math.abs(v - L.v) > 0.003 || (v <= 0.004 && L.v !== 0)) { L.v = v <= 0.004 ? 0 : v; L.g.gain.setTargetAtTime(L.v * vol, now, tau); } return true;
}
/** 녹음을 쓸 수 없는 소리인가(읽기에 실패했거나 꺼 둠) */
export const lost = (id) => OFF.includes(id) || state[LOOP[id][0]] === 'fail';
/** 곧 쓸 소리를 미리 읽어 둔다 */
export const ready = (...ids) => { if (ctx) for (const id of ids) if (!OFF.includes(id)) load(SHOT[id][0], true, SHOT[id][4]); };
/** 처음부터 끝까지 트는 곡. 아직 못 읽었으면 null */
export const tape = (f) => { if (!ctx) return null; load(f, true, true); return state[f] === 'ok' ? buf[f] : null; };
/** 소리 하나. 낼 수 없으면 false. pan: 왼쪽 -1 ~ 오른쪽 1, pick: 고를 조각, rate: 정해진 빠르기(음높이), hold: 이만큼(초) 뒤에 잦아든다, wet: 울림으로도 보낼 곳 */
export function shot(id, dest, k = 1, { pan = 0, pick = -1, rate = 0, hold = 0, wet = null, delay = 0 } = {}) {
  if (!SHOT[id]) return false; // 없는 이름이면 조용히 넘어간다
  if (!ctx || OFF.includes(id)) return false; const [f, vol, n, cut = 0.45, rare] = SHOT[id]; if (rare) load(f, true, true); if (state[f] !== 'ok') return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[f]; s.playbackRate.value = rate || 0.94 + Math.random() * 0.12; g.gain.value = vol * k * (n && !rate ? 0.8 + Math.random() * 0.4 : 1); if (hold) g.gain.setTargetAtTime(0, ctx.currentTime + delay + hold, 0.3); if (wet) g.connect(wet); s.connect(g); if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest); } else g.connect(dest); s.onended = () => g.disconnect();
  if (n) { let i = Math.floor(Math.random() * (n - 1)); if (i >= last[id]) i += 1; if (pick >= 0) i = pick; last[id] = i; s.start(delay ? ctx.currentTime + delay : 0, i * cut, cut - 0.01); } else s.start(delay ? ctx.currentTime + delay : 0); return true;
}
export const debug = { buf, state, live, LOOP, SHOT, OFF };
