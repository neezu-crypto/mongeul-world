// 자연 소리와 잔잔한 음악. 자연·걸음 소리(natsound.js)와 요리 소리(cooksound.js)는 녹음이고, 나머지는 브라우저가 직접 만든다.
import * as rec from './cooksound.js?v=229'; import * as nat from './natsound.js?v=229'; import { createRoofRain } from './roofrain.js?v=229';
const KEY = 'fow:sound:v1';
export const MODES = ['자연 소리와 음악', '자연 소리만', '소리 끔'];
let ctx = null, master, nature, music, wet, wind, windF, water, rainG, rainF, rainLow, snowG, noiseBuf, nextPlink = 0, roof = null, wetK = 0, woods = 0, wetAt = -999, wakeV = 0, wakeAt = -9, deckAt = -9, tickV = 0, tickAt = -9, nextGull = 0, nextOwl = 0, nextBoom = 0, wasCoast = false, wasGrove = false, gullAt = -99, owlAt = -99;
let mode = 0, indoors = false;
const vol = { all: 1, music: 1, fx: 1 };
try { mode = Math.max(0, Math.min(2, Number(localStorage.getItem(KEY)) || 0)); } catch (_) { mode = 0; }
const R = (a, b) => a + Math.random() * (b - a);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
  nature = ctx.createGain(); nature.connect(master);
  music = ctx.createGain(); music.gain.value = 0; music.connect(master); bandOut = ctx.createGain(); bandOut.gain.value = 0; bandOut.connect(master);
  // 넓은 울림
  const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i += 1) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * (1 - i / len) ** 2.6; } }
  const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(conv); conv.connect(music);
  // 바람·물 바탕이 되는 잡음(이음새 없이 반복되도록 끝을 처음과 섞음)
  const n = ctx.sampleRate * 7, x = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const raw = new Float32Array(n + x); let b = 0;
  for (let i = 0; i < n + x; i += 1) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.14; raw[i] = b; }
  const out = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i += 1) { const k = i < x ? i / x : 1; out[i] = raw[i] * Math.sqrt(k) + (i < x ? raw[n + i] * Math.sqrt(1 - k) : 0); }
  const loop = (type, freq, q) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(nature); s.start(0, Math.random() * 5); return [g, f];
  };
  [wind, windF] = loop('lowpass', 420, 0.4);
  [water] = loop('bandpass', 760, 0.6); [rainG, rainF] = loop('highpass', 1500, 0.3); [rainLow] = loop('bandpass', 520, 0.5); [snowG] = loop('lowpass', 900, 0.2); [lavaG] = loop('lowpass', 150, 2.2); [spaG] = loop('bandpass', 1350, 1.1);
  nat.init(ctx, nature);
  apply();
}
function apply() {
  if (!ctx) return;
  master.gain.setTargetAtTime(mode === 2 ? 0 : 0.9 * vol.all, ctx.currentTime, 0.25);
  nature.gain.setTargetAtTime((indoors ? 0.5 : 1) * vol.fx, ctx.currentTime, 0.3); // 텐트 안에서는 바깥 소리가 한 겹 멀어진다
  music.gain.setTargetAtTime(mode === 0 && !hushed && !bandOn ? 0.55 * vol.music : 0, ctx.currentTime, bandOn ? 0.25 : 0.8); bandOut.gain.setTargetAtTime(mode === 0 ? vol.music : 0, ctx.currentTime, 0.25);
}
let bandOut = null, bandOn = false, tape = null, dipTill = 0, hushed = false; /** 피아노를 치는 동안 배경 음악을 멈춘다 */
export function solo(on) { hushed = on; apply(); }
export const getMode = () => mode;
/** 크기는 0~100. 귀에 고르게 들리도록 제곱해서 쓴다 */
export function setVolume(s) { for (const k in vol) vol[k] = (s[k] / 100) ** 2; apply(); }
export function cycle() { return setMode((mode + 1) % 3); }
export function setMode(m) { mode = m; try { localStorage.setItem(KEY, String(mode)); } catch (_) { /* 이번 판에만 */ } start(); apply(); return MODES[mode]; }
document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });

function tone(freq, at, dur, vol, { type = 'sine', to = freq, attack = 0.01, pan = 0, dest = nature, send = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
  o.type = type; o.frequency.setValueAtTime(freq, at); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, at + dur * 0.8);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  p.pan.value = pan; o.connect(g); g.connect(p); p.connect(dest);
  if (send) { const s = ctx.createGain(); s.gain.value = send; p.connect(s); s.connect(wet); }
  o.start(at); o.stop(at + dur + 0.05);
}
function puff(at, dur, vol, freq, type = 'lowpass') {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f); f.connect(g); g.connect(nature); s.start(at, Math.random() * 5, dur + 0.05);
}
function bell(note, at, vol, pan = 0) { // 오르골 느낌
  tone(hz(note), at, 2.6, vol, { attack: 0.006, pan, dest: music, send: 0.8 });
  tone(hz(note) * 3.01, at, 0.7, vol * 0.16, { attack: 0.004, pan, dest: music, send: 0.5 });
}
const CHORDS = [[53, 60, 64, 69], [50, 57, 65, 69], [58, 62, 65, 69], [48, 55, 64, 67]];
const SCALE = [65, 67, 69, 72, 74, 77, 79, 81];
let bar = 0, nextBar = 0, step = 3, nextBird = 0, nextCricket = 0, nextPop = 0;
function playBar(at, night) {
  const len = night > 0.5 ? 9 : 7.5, ch = CHORDS[bar % 4];
  ch.forEach((m, i) => tone(hz(m), at + i * 0.12, len + 2.5, 0.040, { attack: 2.6, pan: (i - 1.5) * 0.25, dest: music, send: 0.5 }));
  if (bar % 8 < 6) { // 여섯 마디 연주하고 두 마디 쉰다
    let t = at + R(0.4, 1); const n = night > 0.5 ? 3 : 5;
    for (let i = 0; i < n; i += 1) {
      step = Math.max(0, Math.min(SCALE.length - 1, step + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      if (i === n - 1) { const want = ch.map((m) => m % 12); while (!want.includes(SCALE[step] % 12) && step > 0) step -= 1; }
      bell(SCALE[step], t, R(0.055, 0.085), R(-0.35, 0.35)); t += [0.62, 0.94, 1.25][Math.floor(Math.random() * 3)] * (night > 0.5 ? 1.4 : 1);
    }
  }
  bar += 1; return len;
}
/** 매 프레임: 밤 정도(0~1), 물가 가까움(0~1), 숲 짙음(0~1), 모닥불 가까움(0~1) */
/** 산책 도장과 인형. near 방울 · press 콩 하고 찍기 · gift 선물 · all 다 모음 · wear/off 배낭에 매달기 · squeak 꼭 안기 */
export function stamp(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, bell = (f, t, v, d = 0.9) => { tone(f, at + t, d, v, { type: 'sine', attack: 0.004, send: 0.5 }); tone(f * 2.76, at + t, d * 0.4, v * 0.22, { type: 'sine', attack: 0.002, send: 0.5 }); };
  if (kind === 'near') { bell(1568, 0, 0.022); bell(2093, 0.14, 0.018); }
  else if (kind === 'press') { puff(at, 0.1, 0.05, 2600, 'bandpass'); tone(168, at + 0.15, 0.16, 0.32, { type: 'sine', to: 72, attack: 0.002, send: 0.15 }); tone(410, at + 0.15, 0.06, 0.1, { type: 'triangle', to: 240, attack: 0.001 }); puff(at + 0.15, 0.09, 0.3, 900); puff(at + 0.4, 0.14, 0.07, 1900, 'bandpass'); [784, 1175].forEach((f, i) => bell(f, 0.52 + i * 0.12, 0.04)); }
  else if (kind === 'gift' || kind === 'all') { const L = kind === 'all' ? [523, 659, 784, 1047, 1319, 1568] : [587, 740, 880, 1175]; L.forEach((f, i) => { bell(f, i * 0.13, 0.05, 1.3); tone(f / 2, at + i * 0.13, 0.5, 0.05, { type: 'triangle', attack: 0.01, send: 0.4 }); }); const e = L.length * 0.13 + 0.08; for (const f of kind === 'all' ? [523, 659, 784, 1047] : [587, 740, 880]) tone(f, at + e, kind === 'all' ? 2.6 : 1.5, 0.035, { type: 'triangle', attack: 0.03, send: 0.6 }); setTimeout(() => mong('happy'), (e + 0.35) * 1000); }
  else if (kind === 'beat') { bell(880, 0, 0.045, 0.4); puff(at, 0.05, 0.05, 1800, 'bandpass'); }
  else if (kind === 'wear' || kind === 'off') { puff(at, 0.09, 0.1, 1700, 'bandpass'); puff(at + 0.1, 0.07, 0.08, 2300, 'bandpass'); if (kind === 'wear') { bell(1319, 0.2, 0.03, 0.5); tone(700, at + 0.22, 0.14, 0.06, { type: 'triangle', to: 980, attack: 0.01 }); } }
  else { puff(at, 0.16, 0.16, 520); tone(430, at + 0.02, 0.13, 0.09, { type: 'triangle', to: 300, attack: 0.012 }); tone(520, at + 0.17, 0.2, 0.1, { type: 'triangle', to: 900, attack: 0.02, send: 0.25 }); tone(1040, at + 0.17, 0.16, 0.022, { type: 'sine', to: 1760, attack: 0.02 }); }
}
/** 자전거 경주. join 모이기 · count 셋 둘 하나 · go 출발 · pass 깃발 지나기 · done 도착 · best 새 기록 */
export function race(kind, n = 0) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, wood = (f, t, v) => { tone(f, at + t, 0.11, v, { type: 'triangle', to: f * 0.72, attack: 0.001, send: 0.15 }); puff(at + t, 0.03, v * 0.5, 2600, 'bandpass'); }, bell = (f, t, v, d = 0.9) => { tone(f, at + t, d, v, { type: 'sine', attack: 0.004, send: 0.5 }); tone(f * 2.76, at + t, d * 0.4, v * 0.2, { type: 'sine', attack: 0.002, send: 0.5 }); };
  if (kind === 'join') { wood(520, 0, 0.12); wood(700, 0.11, 0.12); } else if (kind === 'count') { wood(440, 0, 0.24); bell(660, 0, 0.03, 0.4); } else if (kind === 'go') { wood(660, 0, 0.26); [784, 988, 1319].forEach((f, i) => bell(f, i * 0.05, 0.05, 1.1)); puff(at, 0.4, 0.1, 1200); }
  else if (kind === 'pass') { const f = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319][Math.min(9, Math.max(0, n - 1))]; bell(f, 0, 0.05, 0.6); bell(f * 1.5, 0.08, 0.035, 0.7); }
  else if (kind === 'done') { [659, 784, 1047, 1319, 1568].forEach((f, i) => { bell(f, i * 0.11, 0.055, 1.2); tone(f / 2, at + i * 0.11, 0.4, 0.05, { type: 'triangle', attack: 0.01, send: 0.4 }); }); puff(at + 0.5, 0.9, 0.09, 1500, 'bandpass'); } else [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, i * 0.09, 0.04, 1));
}
/** 해상전투 음악. 매 프레임 부른다. 0 끔 · 1 잔잔한 음악만 멈춤(셋 둘 하나) · 2 전투 · 3 막판(조금 빨라진다). '음악 크기'와 '자연만' 설정을 따른다 */
const BAND = 1, DIP = { fire: 0.62, splash: 0.7, soak: 0.45, good: 0.7, bump: 0.7, go: 0.6 };
export const readyBand = () => { nat.tape('amok'); };
export function band(k) {
  if (!ctx) return; const now = ctx.currentTime; if (bandOn !== k > 0) { bandOn = k > 0; apply(); } nat.bed(tape && mode === 0 && vol.music > 0.01 ? 0.6 : 1);
  if (k < 2) { if (tape) { const { s, g } = tape; g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.28); s.stop(now + 1.8); s.onended = () => g.disconnect(); tape = null; } return; }
  if (!tape) { const b = nat.tape('amok'); if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = BAND; s.connect(g); g.connect(bandOut); s.start(); tape = { s, g, k: 2 }; }
  if (tape.k !== k) { tape.k = k; tape.s.playbackRate.setTargetAtTime(k > 2 ? 1.08 : 1, now, 0.35); }
}
//  큰 효과음이 날 때 음악이 잠깐 비켜 준다
function dip(v) { if (!tape || !v) return; const now = ctx.currentTime, g = tape.g.gain; if (now < dipTill && v > 0.5) return; dipTill = now + 0.3; g.cancelScheduledValues(now); g.setTargetAtTime(BAND * v, now, 0.03); g.setTargetAtTime(BAND, now + (v < 0.5 ? 0.9 : 0.35), 0.25); }
/** 해상전투: fire 물대포 · splash 물보라(k=1 배에 맞음) · soak 흠뻑 · scoop 퍼내기 · load 다시 채움 · good 맞힘 · bump 배끼리 쿵 · count 셋 둘 하나 · go 시작 · row 결과 한 줄 · win·lose 끝. 녹음을 못 읽으면 예전 합성음이 난다 */
export function sea(kind, k = 0) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, rec = (id, v = 1, o) => nat.shot(id, nature, v, o); dip(DIP[kind]);
  if (kind === 'bump') { rec('axe', 0.5 + k * 0.7, { rate: R(0.42, 0.5) }); rec('board', 0.5 + k, { rate: R(0.6, 0.75), delay: 0.12 }); rec('plash', 0.4 + k * 0.4, { delay: 0.08 }); return; }
  if (kind === 'count') { if (!rec('ding', 1, { rate: 0.84 })) race('count'); return; } if (kind === 'row') { if (!rec('ding', 0.8, { rate: 0.94 + k * 0.08 })) race('pass', k); return; }
  if (kind === 'go') { if (!rec('toot', 0.8, { rate: 1.06 })) race('go'); return; } if (kind === 'win') { if (rec('cheer', 1, { rate: 1 })) rec('good', 0.9, { rate: 1.12 }); else race('done'); return; } if (kind === 'lose') { if (!rec('good', 0.9, { rate: 0.8 })) race('best'); return; }
  if (rec({ fire: 'jet', splash: k ? 'douse' : 'plash', soak: 'soak', scoop: 'scoop', load: 'latch', good: 'good' }[kind])) return;
  if (kind === 'fire') { tone(210, at, 0.2, 0.2, { type: 'triangle', to: 78, attack: 0.003 }); puff(at, 0.16, 0.24, 900); puff(at + 0.05, 0.75, 0.13, 2300, 'bandpass'); }
  else if (kind === 'splash') { puff(at, k ? 0.6 : 0.45, k ? 0.32 : 0.2, 1100); puff(at + 0.04, 0.7, 0.12, 2600, 'bandpass'); if (k) tone(140, at, 0.22, 0.15, { to: 64, attack: 0.004 }); for (let i = 0; i < 4; i += 1) tone(R(560, 940), at + 0.28 + i * 0.1, 0.07, 0.022, { to: R(940, 1350), attack: 0.005 }); }
  else if (kind === 'soak') { puff(at, 1.5, 0.4, 700); puff(at + 0.2, 1.6, 0.2, 2000, 'bandpass'); tone(120, at, 0.5, 0.2, { to: 48, attack: 0.006 }); for (let i = 0; i < 10; i += 1) tone(R(380, 900), at + 0.5 + i * 0.13, 0.09, 0.03, { to: R(800, 1300), attack: 0.005 }); }
  else if (kind === 'scoop') { puff(at, 0.28, 0.12, 1000, 'bandpass'); tone(R(260, 320), at + 0.05, 0.12, 0.05, { to: 520, attack: 0.006 }); puff(at + 0.42, 0.4, 0.13, 1700); }
  else if (kind === 'load') { tone(330, at, 0.09, 0.07, { type: 'triangle', to: 470, attack: 0.004 }); puff(at, 0.05, 0.04, 2400, 'bandpass'); }
  else { tone(784, at, 0.4, 0.05, { attack: 0.004, send: 0.4 }); tone(1175, at + 0.08, 0.5, 0.045, { attack: 0.004, send: 0.4 }); }
}
/** 멀리서 들리는 작은 방울 */
export function jingle(freq, delay = 0, v = 0.02) { if (!ctx || mode === 2) return; tone(freq, ctx.currentTime + delay, 0.5, v, { type: 'sine', attack: 0.004, send: 0.5 }); tone(freq * 2.41, ctx.currentTime + delay, 0.25, v * 0.35, { attack: 0.003, send: 0.4 }); }
/** 화산섬: 용암이 낮게 우르릉거리고 가끔 보글, 온천이 졸졸 끓는 소리 */
let lavaG = null, spaG = null, nextBlob = 0;
export function isle(lava, spa) {
  if (!ctx || !lavaG || ctx.state !== 'running' || (!lava && !spa && !nextBlob)) return; const now = ctx.currentTime; nextBlob ||= now;
  const melt = nat.level('lava', lava * lava, 0.5); lavaG.gain.setTargetAtTime(melt ? 0 : lava * lava * 0.75, now, 0.5); spaG.gain.setTargetAtTime(spa * spa * 0.055, now, 0.5);
  if (now > nextBlob && ((lava > 0.1 && !melt) || spa > 0.15)) { const hot = lava > spa && !melt, f = hot ? R(70, 130) : R(320, 620); tone(f, now + 0.02, hot ? 0.24 : 0.09, (hot ? lava * 0.09 : spa * 0.03) * R(0.5, 1), { to: f * (hot ? 1.7 : 2), attack: 0.015, pan: R(-0.5, 0.5) }); nextBlob = now + (hot ? R(0.5, 2) : R(0.12, 0.6)); }
}
/** 화산이 불꽃을 뿜을 때. k 가까움 0~1 */
export function erupt(k) { if (!ctx || mode === 2) return; const at = ctx.currentTime; tone(54, at, 1.9, 0.16 * k, { type: 'triangle', to: 38, attack: 0.08 }); if (!nat.shot('erupt', nature, k)) puff(at, 1.6, 0.3 * k, 320); }
/** 풍차: 날개가 하나 지나갈 때의 바람. creak면 축이 느리게 삐걱인다 */
export function mill(old) { if (!ctx || mode === 2) return; const at = ctx.currentTime; puff(at, 1.1, 0.13, 520, 'bandpass'); puff(at + 0.15, 0.7, 0.05, 1500, 'bandpass'); if (old && !nat.shot('creak', nature, 1, { rate: R(0.62, 0.74), delay: 0.3 })) creak(at + 0.3, 0.6, 0.012, R(150, 180)); }
/** 케이블카 줄이 도는 낮은 소리. v 0~1, 매 프레임 */
let cableV = 0, cableAt = -9, fogV = 0, nextFog = 0, nextBee = 0, nextPeck = 0;
export function cable(v) { if (ctx) { cableV = v; cableAt = ctx.currentTime; } }
/** 함께하기: in 왔어요 · out 갔어요 · wave 손 인사 · ask 물어볼 것이 있어요 */
export function guest(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, ding = (f, t, v) => tone(f, at + t, 0.7, v, { attack: 0.006, send: 0.35 });
  if (kind === 'in') { ding(523, 0, 0.045); ding(784, 0.13, 0.05); } else if (kind === 'out') { ding(659, 0, 0.035); ding(440, 0.15, 0.035); } else if (kind === 'ask') { ding(698, 0, 0.05); ding(698, 0.2, 0.05); } else { ding(880, 0, 0.03); ding(1047, 0.09, 0.03); ding(880, 0.18, 0.022); }
}
/** 등대 가까움 0~1. 비 오는 날 등대가 배들에게 낮게 운다 */
export function fog(v) { fogV = v; }
export function update({ night, shore, trees, fire, t, lake = 0, low = 1, cold = 0, bloom = 0 }) {
  if (!ctx || ctx.state !== 'running' || mode === 2) return;
  const now = ctx.currentTime;
  const gust = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.sin(t * 0.083 + 1);
  woods = trees * low; const dry = 1 - 0.75 * wetK, day = Math.max(0, 1 - night * 2.2), dark = Math.min(1, Math.max(0, (night - 0.45) * 2.5)), breeze = nat.level('wind', (0.25 + 0.75 * woods) * (0.4 + 0.6 * gust) * (1 - 0.6 * hush), 0.8);
  const tide = nat.level('sea', shore * low * (1 - lake)), lap = nat.level('lake', shore * low * lake), sing = nat.level('birds', day * low * (0.3 + 0.7 * trees) * (1 - 0.7 * hush) * dry, 1.5), hum = nat.level('crickets', dark * low * (0.45 + 0.55 * trees) * (1 - 0.7 * hush) * dry, 1.5), logs = nat.level('fire', rec.debug.live.fire ? 0 : fire * 0.9, 0.3);
  wind.gain.setTargetAtTime((0.05 + 0.13 * gust) * (1 - 0.6 * hush) * (breeze ? 0.4 : 1), now, 0.8); windF.frequency.setTargetAtTime(260 + 340 * gust + 120 * trees, now, 0.8);
  water.gain.setTargetAtTime(shore * (tide && lap ? 0 : 1) * (0.10 + 0.07 * Math.sin(t * 0.8)), now, 0.4);
  //  가끔 들리는 것: 낮 바닷가의 바닷새, 밤 숲의 부엉이. 호숫가 개구리는 밤과 비 갠 뒤 2분. 구름 가까이 오르면 높은 바람, 유람선 뱃머리의 물살
  if (wetK > 0.3) wetAt = now; const fresh = wetK < 0.12 && now - wetAt < 120 ? 1 : 0;
  nat.level('frogs', shore * low * lake * Math.max(dark, fresh * 0.7) * (1 - hush), 2); nat.level('gale', (1 - low) * (0.65 + 0.35 * gust), 1); nat.level('wake', now - wakeAt < 0.4 ? wakeV : 0, 0.5); nat.level('deck', now - deckAt < 0.4 ? 1 : 0, 0.8); nat.level('clock', now - tickAt < 0.4 ? tickV : 0, 0.2);
  nat.level('cable', now - cableAt < 0.4 ? cableV : 0, 0.6); nat.level('chill', cold * low * (0.45 + 0.55 * gust), 1.2); // 케이블카 줄, 눈섬의 찬바람
  //  꽃밭의 벌, 낮 숲의 딱따구리, 비 오는 날의 등대
  if (bloom > 0.15 && day > 0.4 && wetK < 0.15 && now > nextBee) { const f = R(185, 225), w = R(-0.7, 0.7), n = R(0.8, 1.8); nextBee = now + n + R(1.5, 7); for (const k of [1, 2.01, 3.02]) tone(f * k, now + 0.05, n, 0.012 * bloom / k, { type: 'triangle', to: f * k * R(0.88, 1.12), attack: n * 0.45, pan: w }); }
  if (!nextPeck) nextPeck = now + R(12, 30); if (now > nextPeck) { nextPeck = now + R(28, 75); if (day > 0.5 && woods > 0.4 && wetK < 0.2 && cold < 0.3) { const n = 8 + Math.floor(R(0, 5)), w = R(-0.8, 0.8), v = R(0.018, 0.034); for (let i = 0; i < n; i += 1) tone(R(880, 940), now + 0.05 + i * 0.062, 0.05, v * (1 - 0.5 * i / n), { type: 'triangle', to: 520, attack: 0.002, pan: w, send: 0.5 }); } }
  if (fogV > 0.05 && wetK > 0.35 && now > nextFog) { nextFog = now + R(38, 55); for (const [f, v] of [[98, 0.075], [147, 0.03], [196, 0.012]]) tone(f, now + 0.05, 3.4, v * fogV, { type: 'triangle', to: f * 0.94, attack: 0.5, send: 0.6 }); }
  const coast = day > 0.4 && lake < 0.5 && shore * low > 0.3 && wetK < 0.3, grove = dark > 0.6 && trees * low > 0.3 && wetK < 0.3; if (coast && !wasCoast) nextGull = Math.max(now + R(2, 6), gullAt + 9); if (grove && !wasGrove) nextOwl = Math.max(now + R(4, 12), owlAt + 24); wasCoast = coast; wasGrove = grove; // 도착하면 곧 한 번
  if (coast && now > nextGull) nextGull = now + (nat.shot('gull', nature, shore * low * R(0.5, 1), { pan: R(-0.8, 0.8) }) ? (gullAt = now, R(9, 26)) : 2);
  if (grove && now > nextOwl) nextOwl = now + (nat.shot('owl', nature, R(0.5, 1), { pan: R(-0.8, 0.8) }) ? (owlAt = now, R(24, 60)) : 2);
  if (now > nextBird) {
    nextBird = now + R(2.2, 8) / (0.5 + trees) * (1 + 2.5 * hush);
    if (night < 0.4 && !sing) {
      const base = R(2100, 3900), n = 2 + Math.floor(Math.random() * 4), pan = R(-0.8, 0.8), v = R(0.008, 0.024), up = Math.random() < 0.5;
      for (let i = 0, at = now + 0.05; i < n; i += 1) { const f = base * R(0.94, 1.07); tone(f, at, R(0.08, 0.17), v, { to: f * (up ? 1.22 : 0.80), attack: 0.02, pan, send: 0.35 }); at += R(0.12, 0.24); }
    }
  }
  if (now > nextCricket) {
    nextCricket = now + R(0.9, 1.9);
    if (night > 0.5 && !hum) { const f = R(3700, 4300), pan = R(-0.8, 0.8), v = R(0.004, 0.010); for (let i = 0; i < 4; i += 1) tone(f, now + 0.05 + i * 0.065, 0.05, v, { attack: 0.012, pan }); }
  }
  if (fire > 0.02 && !logs && now > nextPop) { nextPop = now + R(0.04, 0.38); puff(now + 0.01, R(0.02, 0.06), fire * R(0.12, 0.5), R(900, 2600), 'bandpass'); }
  if (mode === 0 && now > nextBar - 0.3) { const at = Math.max(now + 0.1, nextBar || now + 2); nextBar = at + playBar(at, night); }
}
/** 발소리. ground: 'wood' 낚시터 발판·다리, 'floor' 집 마루, 'dirt' 흙길, 'stone' 화산 돌밭, 'sand' 모래사장, 없으면 풀밭 */
export function footstep(wetFoot, snowy, ground) { if (ctx && mode !== 2) { if (ground === 'wood' || ground === 'floor') { const at = ctx.currentTime, deck = ground === 'wood', f = deck ? R(150, 185) : R(112, 136); tone(f, at, deck ? 0.15 : 0.1, deck ? 0.15 : 0.12, { type: 'triangle', to: f * 0.62, attack: 0.003, send: deck ? 0.16 : 0.06 }); puff(at, 0.06, deck ? 0.15 : 0.12, deck ? 900 : 620); if (Math.random() < 0.07 && !nat.shot('board', nature)) creak(at + 0.04, 0.24, 0.012); return; } if (snowy && !wetFoot) { if (nat.shot('snow', nature)) return; puff(ctx.currentTime, 0.11, 0.12, R(1500, 2100), 'bandpass'); puff(ctx.currentTime + 0.05, 0.12, 0.09, R(900, 1200), 'bandpass'); return; } if (ground === 'tile') { if (!nat.shot('stone', nature, 1.3, { rate: R(1.28, 1.42) })) puff(ctx.currentTime, 0.06, 0.1, R(1500, 1900), 'bandpass'); tone(R(215, 255), ctx.currentTime, 0.09, 0.06, { type: 'triangle', to: 150, attack: 0.002, send: 0.1 }); return; } if (ground === 'cloth') { puff(ctx.currentTime, 0.14, 0.15, R(520, 700)); puff(ctx.currentTime + 0.03, 0.1, 0.045, R(1900, 2500), 'bandpass'); return; } if (ground === 'dirt' && !wetFoot) { if (nat.shot('dirt', nature)) return; puff(ctx.currentTime, 0.1, 0.17, R(300, 420)); puff(ctx.currentTime + 0.025, 0.07, 0.05, R(1900, 2600), 'bandpass'); return; } if (nat.shot(wetFoot ? 'puddle' : ground === 'stone' || ground === 'sand' ? ground : 'grass', nature)) return; puff(ctx.currentTime, wetFoot ? 0.24 : 0.13, wetFoot ? 0.20 : 0.16, wetFoot ? 900 : R(420, 620)); } }
/** 나무가 느리게 삐걱: 낮은 음이 떨리며 올라갔다 내려온다 */
function creak(at, dur, vol, f = R(210, 250)) { const n = Math.round(dur / 0.045); for (let i = 0; i < n; i += 1) { const k = i / n; tone(f * (1 + 0.42 * Math.sin(k * 2.6)) * R(0.97, 1.03), at + i * 0.045, 0.06, vol * (0.45 + 0.55 * Math.sin(k * 3.1)), { type: 'triangle', attack: 0.008, send: 0.1 }); } }
/** 집 문: 손잡이 딸깍, 삐걱 열리고, 툭 닫힌다 */
export function door() { if (!ctx || mode === 2 || nat.shot('door', nature)) return; const at = ctx.currentTime; puff(at, 0.03, 0.34, 2600, 'bandpass'); tone(720, at, 0.05, 0.035, { to: 480, attack: 0.002 }); creak(at + 0.08, 0.42, 0.05); tone(128, at + 0.66, 0.17, 0.15, { type: 'triangle', to: 72, attack: 0.003, send: 0.14 }); puff(at + 0.66, 0.12, 0.17, 520); puff(at + 0.7, 0.03, 0.2, 2300, 'bandpass'); }
/** 폴짝: 'up' 뛸 때, 'down' 내려올 때(k 떨어진 세기, 발밑에 맞는 발소리를 함께) */
export function jump(kind, k = 1) { if (!ctx || mode === 2) return; const at = ctx.currentTime; if (kind === 'up') { puff(at, 0.17, 0.15, 820, 'bandpass'); tone(250, at, 0.14, 0.04, { to: 430, attack: 0.012 }); } else { tone(108, at, 0.12, 0.17 * k, { to: 58, attack: 0.004 }); puff(at, 0.13, 0.2 * k, 480); } }
/** 트램펄린: 'in' 천이 눌림, 'out' 튀어오름. k 세기 0~1 */
export function boing(kind, k = 1) { if (!ctx || mode === 2) return; const at = ctx.currentTime, v = 0.45 + k * 0.55; if (kind === 'in') { tone(150, at, 0.2, 0.16 * v, { to: 74, attack: 0.006 }); puff(at, 0.12, 0.16 * v, 700); } else { tone(130, at, 0.26, 0.12 * v, { to: 230 + 150 * k, attack: 0.012 }); tone(262, at + 0.01, 0.3, 0.035 * v, { to: 430 + 260 * k, attack: 0.02, send: 0.25 }); puff(at + 0.02, 0.2, 0.09 * v, 1500, 'bandpass'); } }
/** 앉기·일어나기·눕기: 옷자락과 풀잎 */
export function rest(kind) { if (!ctx || mode === 2) return; const at = ctx.currentTime; if (kind === 'up') { puff(at, 0.24, 0.15, 1100, 'bandpass'); puff(at + 0.09, 0.15, 0.1, 620); } else { puff(at, 0.3, 0.17, 760); puff(at + 0.14, 0.26, 0.1, 2100, 'bandpass'); if (kind === 'lie') { puff(at + 0.34, 0.5, 0.11, 560); puff(at + 0.42, 0.4, 0.09, 2500, 'bandpass'); } } }
/** 흙길: 'rub' 흙 고르기, 'done' 발로 다져 마무리, 'back' 되돌리기 */
export function road(kind) { if (!ctx || mode === 2) return; const at = ctx.currentTime; if (kind === 'rub') { puff(at, 0.22, 0.17, R(900, 1300), 'bandpass'); puff(at + 0.05, 0.16, 0.11, 420); } else if (kind === 'back') { puff(at, 0.4, 0.13, 1300, 'bandpass'); puff(at + 0.16, 0.3, 0.13, 700); } else { for (const t of [0, 0.17]) { tone(120, at + t, 0.13, 0.12, { to: 62, attack: 0.004 }); puff(at + t, 0.12, 0.16, 460); } [2, 4, 5].forEach((s, i) => tone(hz(SCALE[s]), at + 0.36 + i * 0.12, 1.2, 0.045, { attack: 0.005, send: 0.6 })); } }
/** 단추를 눌렀을 때. 방금 다른 창 소리가 났으면 겹쳐 내지 않는다 */
let uiAt = -1e9; export function soft(kind) { if (performance.now() - uiAt > 90) ui(kind); }
/** 창과 선택지: 아주 작게 */
export function ui(kind) {
  uiAt = performance.now();
  if (!ctx || mode === 2) return; const at = ctx.currentTime, tick = (f, v, t = 0) => tone(f, at + t, 0.15, v, { type: 'triangle', to: f * 0.8, attack: 0.002, send: 0.08 });
  if (kind === 'move') tick(R(560, 600), 0.06); else if (kind === 'pick') { tick(620, 0.065); tick(830, 0.06, 0.06); } else if (kind === 'menu') { tick(500, 0.05); tick(660, 0.05, 0.05); } else if (kind === 'close') { puff(at, 0.12, 0.09, 1500, 'bandpass'); tick(430, 0.04); }
  else if (kind === 'bag') { puff(at, 0.2, 0.2, 760); puff(at + 0.1, 0.12, 0.1, 1900, 'bandpass'); } else if (kind === 'paper') { puff(at, 0.16, 0.13, 3000, 'bandpass'); puff(at + 0.11, 0.2, 0.1, 2300, 'bandpass'); }
  else if (kind === 'drop') { puff(at, 0.1, 0.12, 1500, 'bandpass'); tone(210, at + 0.07, 0.1, 0.11, { to: 120, attack: 0.003 }); puff(at + 0.07, 0.08, 0.16, 520); } else if (kind === 'sort') for (let i = 0; i < 4; i += 1) { puff(at + i * 0.07, 0.06, 0.1, 1400 + i * 200, 'bandpass'); tick(480 + i * 70, 0.02, i * 0.07); }
}
/** 눈: 바람이 잦아들고, 눈송이가 내려앉는 폭신한 숨소리에 아주 가끔 맑은 반짝임. 매 프레임 */
let hush = 0, nextFlake = 0;
export function snowfall(k) {
  hush = k; if (!ctx || ctx.state !== 'running' || mode === 2) return; const now = ctx.currentTime; snowG.gain.setTargetAtTime(k * 0.075, now, 0.8);
  if (k > 0.05 && now > nextFlake) { nextFlake = now + R(0.12, 0.5) / k; puff(now + 0.01, R(0.05, 0.12), R(0.02, 0.055) * k, R(2600, 4600), 'bandpass'); if (Math.random() < 0.045) tone(hz(SCALE[Math.floor(R(3, 8))] + 24), now + 0.02, 1.9, 0.006 * k, { attack: 0.01, pan: R(-0.7, 0.7), send: 0.9 }); }
}
/** 뱃고동: 낮은 관 세 개가 함께 "뿌우—" 하고 길게 이어진 뒤, 물 위로 메아리가 남는다 */
let honkEnd = 0;
function honk(at, dur, k) {
  if (at < honkEnd) return; honkEnd = at + dur * 0.8; const out = ctx.createGain(), low = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(), g = out.gain, end = at + dur;
  low.type = 'lowpass'; low.Q.value = 0.6; low.frequency.setValueAtTime(260, at); low.frequency.linearRampToValueAtTime(1500, at + 0.35); low.frequency.setValueAtTime(1500, end - 0.5); low.frequency.linearRampToValueAtTime(320, end + 0.3); body.type = 'peaking'; body.frequency.value = 430; body.Q.value = 0.8; body.gain.value = 5;
  g.setValueAtTime(0, at); g.linearRampToValueAtTime(0.5 * k, at + 0.22); g.setValueAtTime(0.5 * k, end - 0.45); g.exponentialRampToValueAtTime(0.0001, end + 0.4);
  for (const [f, v, t] of [[110, 0.4, 'sawtooth'], [110.7, 0.3, 'sawtooth'], [146.8, 0.34, 'sawtooth'], [220.5, 0.16, 'triangle'], [55, 0.3, 'sine']]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = t; o.frequency.setValueAtTime(f * 0.94, at); o.frequency.linearRampToValueAtTime(f, at + 0.28); o.frequency.setValueAtTime(f, end - 0.4); o.frequency.linearRampToValueAtTime(f * 0.95, end + 0.4); q.gain.value = v; o.connect(q); q.connect(low); o.start(at); o.stop(end + 0.5); }
  low.connect(body); body.connect(out); out.connect(nature); const s = ctx.createGain(); s.gain.value = 0.5; out.connect(s); s.connect(wet);
  const echo = ctx.createDelay(1), far = ctx.createGain(); echo.delayTime.value = 0.62; far.gain.value = 0.16; out.connect(echo); echo.connect(far); far.connect(nature);
}
/** 열기구: 불 지피는 "화아악"·땅에 사뿐히 */
export function air(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'burn') { if (nat.shot('burner', nature)) return; puff(at, 1.5, 0.2, 620); puff(at + 0.04, 1.2, 0.1, 1500, 'bandpass'); tone(74, at, 1.1, 0.05, { type: 'triangle', to: 58, attack: 0.1 }); } else { puff(at, 0.35, 0.18, 420); tone(92, at + 0.02, 0.22, 0.1, { to: 58, attack: 0.005 }); }
}
/** 케이블카: 역에 닿는 맑은 종·문·기둥을 지나는 덜컹 */
export function lift(kind, k = 1) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'ding') { tone(1047, at, 1.3, 0.06 * k, { attack: 0.004, send: 0.4 }); tone(1319, at + 0.17, 1.5, 0.05 * k, { attack: 0.004, send: 0.4 }); }
  else if (kind === 'door') { puff(at, 0.4, 0.09, 900); tone(150, at + 0.32, 0.16, 0.12, { type: 'triangle', to: 90, attack: 0.004 }); }
  else for (const [d, v] of [[0, 0.11], [0.13, 0.08]]) { tone(120, at + d, 0.14, v, { type: 'triangle', to: 70, attack: 0.003 }); puff(at + d, 0.06, 0.05, 1500, 'bandpass'); }
}
/** 여는 다리: 종·움직이는 소리·닫히는 소리 */
export function gate(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'bell') { for (const [f, v, d] of [[784, 0.11, 1.5], [1569, 0.05, 0.9], [2210, 0.022, 0.5]]) tone(f, at, d, v, { attack: 0.003, send: 0.45 }); }
  else if (kind === 'swing') for (let i = 0; i < 14; i += 1) { const u = at + i * 0.29; tone(R(84, 98), u, 0.16, 0.09, { type: 'triangle', to: 70, attack: 0.01 }); puff(u + 0.05, 0.05, 0.07, R(1300, 1700), 'bandpass'); }
  else { tone(88, at, 0.34, 0.24, { type: 'triangle', to: 52, attack: 0.004 }); puff(at, 0.22, 0.2, 520); }
}
/** 유람선: 뱃고동·엔진 통통·물가에 살짝 닿기 */
export function ship(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'horn' || kind === 'toot') { const long = kind === 'horn'; if (at < honkEnd) return; if (nat.shot(kind, nature, 1, { rate: 1, wet })) honkEnd = at + (long ? 5.6 : 1.4); else honk(at, long ? 4.2 : 1.5, long ? 1 : 0.53); }
  else if (kind === 'chug') { tone(R(66, 72), at, 0.13, 0.06, { type: 'triangle', to: 50, attack: 0.008 }); puff(at, 0.2, 0.036, 420); }
  else { tone(96, at, 0.3, 0.2, { type: 'triangle', to: 58, attack: 0.004 }); puff(at, 0.5, 0.2, 800); }
}
/** 낚시 소리: 던지기·퐁당·입질·물 튀김·잡음 */
let rollS = null, rollF, rollG, rollW, rollWG;
/** 자전거 바퀴가 구르는 소리와 스치는 바람. v: 빠르기(0이면 그침), on: 풀밭 '' · 흙길 dirt · 나무 바닥 wood · 눈 snow · 물가 wet */
export function bikeRoll(v, on = '') {
  if (!ctx || (!rollS && v < 0.3)) return; const at = ctx.currentTime;
  if (!rollS) { rollS = ctx.createBufferSource(); rollS.buffer = noiseBuf; rollS.loop = true; rollF = ctx.createBiquadFilter(); rollF.type = 'bandpass'; rollG = ctx.createGain(); rollG.gain.value = 0; rollW = ctx.createBiquadFilter(); rollW.type = 'bandpass'; rollW.Q.value = 0.6; rollWG = ctx.createGain(); rollWG.gain.value = 0; rollS.connect(rollF); rollF.connect(rollG); rollG.connect(nature); rollS.connect(rollW); rollW.connect(rollWG); rollWG.connect(nature); rollS.start(); }
  const [f, q, k] = { dirt: [620, 0.8, 0.13], wood: [240, 1.6, 0.18], snow: [1500, 0.7, 0.11], wet: [900, 0.6, 0.13] }[on] || [1050, 0.7, 0.085], u = Math.min(1, v / 11.4);
  rollF.frequency.setTargetAtTime(f * (0.75 + u * 0.5), at, 0.12); rollF.Q.setTargetAtTime(q, at, 0.12); rollG.gain.setTargetAtTime(v < 0.3 || mode === 2 ? 0 : k * (0.25 + u * 0.75), at, 0.12);
  rollW.frequency.setTargetAtTime(420 + u * 380, at, 0.3); rollWG.gain.setTargetAtTime(mode === 2 ? 0 : Math.max(0, u - 0.45) * 0.13, at, 0.3);
}
let sledS = null, sledF, sledG;
/** 썰매 날이 눈을 스치는 소리. v: 빠르기(0이면 그침) */
export function sledRoll(v) {
  if (!ctx || (!sledS && v < 0.3)) return; const at = ctx.currentTime, u = Math.min(1, v / 26);
  if (!sledS) { sledS = ctx.createBufferSource(); sledS.buffer = noiseBuf; sledS.loop = true; sledF = ctx.createBiquadFilter(); sledF.type = 'bandpass'; sledF.Q.value = 0.5; sledG = ctx.createGain(); sledG.gain.value = 0; sledS.connect(sledF); sledF.connect(sledG); sledG.connect(nature); sledS.start(); }
  sledF.frequency.setTargetAtTime(900 + u * 1500, at, 0.15); sledG.gain.setTargetAtTime(v < 0.3 || mode === 2 ? 0 : 0.04 + u * 0.15, at, 0.15);
}
/** 썰매: mount 올라타기 · bell 방울 */
export function sled(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'bell') for (let i = 0; i < 6; i += 1) { const u = at + i * 0.13; tone(2480 + (i % 3) * 180, u, 0.32, 0.05, { attack: 0.002, send: 0.35 }); tone(3700 + (i % 2) * 210, u + 0.02, 0.2, 0.024, { attack: 0.002, send: 0.35 }); }
  else { tone(170, at, 0.12, 0.12, { type: 'triangle', to: 100, attack: 0.003 }); puff(at + 0.05, 0.28, 0.12, 1700, 'bandpass'); }
}
let gliS = null, gliF, gliG, stepD = 0, resS = null, resG, resF;
/** 날 때 귀를 스치는 바람. v: 빠르기(0이면 그침) */
export function glideRoll(v) {
  if (!ctx || (!gliS && v < 0.3)) return; const at = ctx.currentTime, u = Math.min(1, v / 12);
  if (!gliS) { gliS = ctx.createBufferSource(); gliS.buffer = noiseBuf; gliS.loop = true; gliF = ctx.createBiquadFilter(); gliF.type = 'bandpass'; gliF.Q.value = 0.55; gliG = ctx.createGain(); gliG.gain.value = 0; gliS.connect(gliF); gliF.connect(gliG); gliG.connect(nature); gliS.start(); }
  gliF.frequency.setTargetAtTime(320 + u * u * 620 + 60 * Math.sin(at * 0.9), at, 0.25); gliG.gain.setTargetAtTime(v < 0.3 || mode === 2 ? 0 : 0.03 + u * u * 0.13, at, v < 0.3 ? 0.12 : 0.3);
}
/** 활공장을 달리는 발소리. d: 이번에 달린 거리 */
export function glideStep(d) { stepD += d; if (stepD < 0.95 || !ctx || mode === 2) return; stepD = 0; const at = ctx.currentTime; tone(R(128, 150), at, 0.08, 0.09, { type: 'triangle', to: 88, attack: 0.003 }); puff(at, 0.05, 0.05, 1300, 'bandpass'); }
/** 구조 보트의 엔진. 보트가 있는 동안 매 장면 부르고, 부르지 않으면 저절로 그친다 */
export function rescueRoll(v, k = 1) {
  if (!ctx) return; const at = ctx.currentTime; 
  if (!resS) { resS = ctx.createOscillator(); resS.type = 'sawtooth'; resF = ctx.createBiquadFilter(); resF.type = 'lowpass'; resF.frequency.value = 240; resG = ctx.createGain(); resG.gain.value = 0; resS.connect(resF); resF.connect(resG); resG.connect(nature); resS.start(); }
  const u = Math.min(1, v / 20); resS.frequency.setTargetAtTime(44 + u * 34, at, 0.2); resF.frequency.setTargetAtTime(180 + u * 240, at, 0.2); resG.gain.cancelScheduledValues(at); resG.gain.setTargetAtTime(mode === 2 ? 0 : (0.022 + u * 0.05) * k, at, 0.15); resG.gain.setTargetAtTime(0, at + 0.35, 0.25);
}
/** 패러글라이딩: open 날개 펴기 · flap 펄럭 · ring 고리 · warm 따뜻한 바람 · splash 풍덩 · horn 구조대 */
export function glide(kind, n = 1) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'open') { puff(at, 0.7, 0.13, 700, 'bandpass'); for (let i = 0; i < 4; i += 1) puff(at + 0.25 + i * 0.13, 0.12, 0.1, R(420, 620), 'bandpass'); }
  else if (kind === 'flap') for (let i = 0; i < 3; i += 1) puff(at + i * 0.11, 0.11, 0.12 - i * 0.03, R(460, 700), 'bandpass');
  else if (kind === 'release') { puff(at, 0.5, 0.2, 1100, 'bandpass'); puff(at + 0.05, 0.35, 0.14, 420); nat.shot('grass', nature, 0.9, { rate: 1.3 }); for (let i = 0; i < 5; i += 1) puff(at + 0.28 + i * 0.16, 0.12, 0.1 - i * 0.016, R(440, 700), 'bandpass'); }
  else if (kind === 'ring') { const f = [784, 880, 988, 1175, 1319][Math.min(4, n - 1)]; tone(f, at, 0.9, 0.06, { attack: 0.004, send: 0.5 }); tone(f * 1.5, at + 0.08, 0.9, 0.04, { attack: 0.004, send: 0.5 }); }
  else if (kind === 'warm') { tone(392, at, 1.1, 0.03, { to: 587, attack: 0.3, send: 0.5 }); puff(at, 1.2, 0.07, 520, 'bandpass'); }
  else if (kind === 'splash') { puff(at, 0.55, 0.26, 900); puff(at + 0.05, 0.8, 0.12, 2400, 'bandpass'); tone(150, at, 0.25, 0.14, { to: 62, attack: 0.005 }); for (let i = 0; i < 5; i += 1) tone(R(520, 900), at + 0.35 + i * 0.12, 0.07, 0.025, { to: R(900, 1300), attack: 0.005 }); }
  else for (const [d, f] of [[0, 523], [0.32, 659], [0.64, 523], [0.96, 659]]) tone(f, at + d, 0.26, 0.045, { type: 'triangle', attack: 0.02, send: 0.35 });
}
/** 잎사귀 우산: open 펴짐 · fold 접힘 · flap 바람에 펄럭 · land 사뿐 */
export function parasol(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, rec = (id, k, o) => nat.shot(id, nature, k, o);
  if (kind === 'open') { puff(at, 0.1, 0.1, 500, 'bandpass'); puff(at + 0.07, 0.2, 0.26, 340); puff(at + 0.09, 0.3, 0.1, 1900, 'bandpass'); tone(118, at + 0.07, 0.16, 0.13, { to: 74, attack: 0.004 }); rec('grass', 0.9, { rate: 0.72, delay: 0.06 }); tone(523, at + 0.14, 0.7, 0.022, { to: 659, attack: 0.03, send: 0.5 }); }
  else if (kind === 'fold') { puff(at, 0.14, 0.13, 1500, 'bandpass'); rec('grass', 0.7, { rate: 1.25 }); puff(at + 0.1, 0.5, 0.07, 720, 'bandpass'); }
  else if (kind === 'flap') { puff(at, 0.13, R(0.025, 0.05), R(420, 760), 'bandpass'); if (Math.random() < 0.5) puff(at + 0.16, 0.11, 0.03, R(420, 700), 'bandpass'); }
  else { rec('grass', 1, { rate: 0.85 }); puff(at, 0.3, 0.06, 900, 'bandpass'); }
}
/** 파쿠르. rock: 바위인가, v: 크기(남이 내는 소리는 작게) */
export function parkour(kind, rock = false, v = 1) {
  if (!ctx || mode === 2 || !kind) return; const at = ctx.currentTime, rec = (id, k, o) => nat.shot(id, nature, k * v, o);
  if (kind === 'grab') { if (rock) rec('stone', 1.1, { rate: 0.85 }); else rec('board', 1.2, { rate: 1.1 }); tone(140, at, 0.1, 0.11 * v, { to: 84, attack: 0.004 }); puff(at + 0.02, 0.12, 0.13 * v, 900, 'bandpass'); }
  else if (kind === 'climb') { puff(at, 0.26, 0.13 * v, 1150, 'bandpass'); puff(at + 0.16, 0.2, 0.09 * v, 640); rec(rock ? 'stone' : 'grass', 0.7, { rate: 1.1, delay: 0.22 }); }
  else if (kind === 'vault') { rec('board', 0.9, { rate: 1.35, delay: 0.05 }); tone(170, at + 0.05, 0.08, 0.09 * v, { to: 110, attack: 0.004 }); puff(at, 0.3, 0.13 * v, 1300, 'bandpass'); }
  else if (kind === 'kick') { tone(150, at, 0.09, 0.14 * v, { to: 70, attack: 0.003 }); puff(at, 0.08, 0.2 * v, 780); puff(at + 0.05, 0.22, 0.1 * v, 1250, 'bandpass'); }
  else if (kind === 'roll') { for (const [d, k] of [[0, 1], [0.13, 0.7], [0.27, 0.55]]) puff(at + d, 0.16, 0.15 * k * v, 520 + d * 700); rec('grass', 1, { rate: 0.8, delay: 0.05 }); tone(96, at, 0.12, 0.12 * v, { to: 60, attack: 0.004 }); }
}
/** 가파른 지붕을 미끄러져 내리는 소리. v: 미끄러지는 빠르기, 매 장면 */
let scrapeAt = 0;
export function scrape(v, kind = '') { if (!ctx || mode === 2 || v < 0.6) return; const at = ctx.currentTime, u = Math.min(1, v / 5); if (at < scrapeAt) return; scrapeAt = at + 0.13; puff(at, 0.2, 0.04 + 0.08 * u, (kind === 'cloth' ? 700 : kind === 'snow' ? 1700 : 1150) * R(0.9, 1.12), 'bandpass'); if (kind === 'tile' && Math.random() < 0.3) nat.shot('stone', nature, 0.35 * u, { rate: R(1.3, 1.5) }); }
/** 가방이 가득 찼거나 지금은 할 수 없을 때: 나지막이 두 번 톡톡 */
let noAt = -1e9;
export function nope() { if (!ctx || mode === 2 || performance.now() - noAt < 700) return; noAt = uiAt = performance.now(); const at = ctx.currentTime; for (const [d, f] of [[0, 330], [0.1, 262]]) tone(f, at + d, 0.13, 0.065, { type: 'triangle', to: f * 0.86, attack: 0.003, send: 0.08 }); }
/** 캐릭터 꾸미기. open 서랍 열기 · hair 빗질 · face 톡톡 · cloth 옷 갈아입기 · trinket 소품 · dye 물감 콕 · dice 무작위 · keep 담기 · done 다 입음 */
export function dress(kind) {
  if (!ctx || mode === 2) return; uiAt = performance.now(); const at = ctx.currentTime, glint = (m, d, v, long = 0.7) => tone(hz(m), at + d, long, v, { attack: 0.005, send: 0.5 });
  if (kind === 'open') { nat.shot('latch', nature, 0.45, { rate: 1.25 }); puff(at + 0.05, 0.28, 0.1, 620, 'bandpass'); glint(84, 0.16, 0.024); }
  else if (kind === 'hair') { for (let i = 0; i < 2; i += 1) puff(at + i * 0.17, 0.16, 0.2, R(2500, 3100), 'bandpass'); glint(88, 0.2, 0.02, 0.4); }
  else if (kind === 'face') { for (const d of [0, 0.09]) { puff(at + d, 0.05, 0.28, 1250, 'bandpass'); tone(R(500, 560), at + d, 0.05, 0.06, { type: 'triangle', attack: 0.002 }); } glint(91, 0.14, 0.014, 0.4); }
  else if (kind === 'cloth') { puff(at, 0.2, 0.2, 760); puff(at + 0.12, 0.2, 0.15, 1150); }
  else if (kind === 'trinket') { puff(at, 0.04, 0.12, 2600, 'bandpass'); glint(91, 0.02, 0.026); glint(96, 0.08, 0.018); }
  else if (kind === 'dye') { tone(R(420, 470), at, 0.1, 0.075, { type: 'triangle', to: 760, attack: 0.004, send: 0.2 }); puff(at + 0.02, 0.06, 0.07, 1500, 'bandpass'); }
  else if (kind === 'dice') { for (let i = 0; i < 6; i += 1) { puff(at + i * 0.055, 0.03, 0.3 - i * 0.03, R(1500, 2300), 'bandpass'); tone(hz([72, 76, 79, 77, 81, 84][i]), at + i * 0.055, 0.12, 0.045, { type: 'triangle', attack: 0.002, send: 0.25 }); } }
  else if (kind === 'keep') { nat.shot('latch', nature, 0.5, { rate: 1.05 }); glint(79, 0.08, 0.03); glint(84, 0.18, 0.026); }
  else { nat.shot('zip', nature, 0.8); puff(at + 0.05, 0.3, 0.14, 700); [77, 81, 84, 89].forEach((m, i) => glint(m, 0.2 + i * 0.09, 0.032, 1.1)); }
}
/** 최대 속도 손잡이: 걸쇠가 딸깍, 빠를수록 높은 음. n 몇 단(0~3) */
export function gear(n = 0) { if (!ctx || mode === 2) return; const at = ctx.currentTime, f = [294, 349, 440, 523][n] || 294; nat.shot('latch', nature, 0.5, { rate: 1.15 + n * 0.08 }); puff(at, 0.04, 0.1, 2100, 'bandpass'); tone(f, at + 0.06, 0.2, 0.055, { type: 'triangle', attack: 0.004, send: 0.2 }); }
/** 하늘이 바뀌는 순간. snow 첫눈송이 · white 눈이 그침 · bow 무지개 · rain 첫 빗방울 */
export function weather(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, glint = (m, d, v, long = 1.8, pan = 0) => tone(hz(m), at + d, long, v, { attack: 0.02, pan, send: 0.9 });
  if (kind === 'snow') [96, 91, 88, 84].forEach((m, i) => glint(m, i * 0.34, 0.02, 2.2, i % 2 ? 0.35 : -0.35));
  else if (kind === 'white') { glint(77, 0, 0.026, 2.6); glint(84, 0.3, 0.022, 2.6); }
  else if (kind === 'bow') [65, 69, 72, 77, 81, 84, 89].forEach((m, i) => glint(m, i * 0.16, 0.03, 2.1, -0.6 + i * 0.2));
  else if (kind === 'rain') for (const [d, f] of [[0, 1250], [0.32, 980], [0.5, 1420]]) tone(f, at + d, 0.1, 0.035, { to: f * 1.5, attack: 0.003, send: 0.4, pan: R(-0.5, 0.5) });
}
/** 고스트모드: 스르륵 옅어졌다가 되돌아온다 */
export function fade(on) { if (!ctx || mode === 2) return; const at = ctx.currentTime; puff(at, 0.6, 0.06, on ? 1500 : 900, 'bandpass'); for (const k of [1, 1.5]) tone((on ? 440 : 660) * k, at, 0.7, 0.03 / k, { to: (on ? 880 : 440) * k, attack: 0.08, send: 0.8 }); }
/** 부딪치는 소리. hull 배 · basket 바구니 · body 몸 · thing 놓은 물건 · wheel 자전거와 썰매. k 0~1 세기 */
export function thud(kind, k = 0.5) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, rec = (id, v, o) => nat.shot(id, nature, v, o);
  if (kind === 'hull') { dip(1 - 0.35 * k); rec('axe', 0.35 + k * 0.85, { rate: R(0.42, 0.52) - k * 0.06 }); rec('board', 0.4 + k * 0.9, { rate: R(0.58, 0.72), delay: 0.1 }); rec('plash', 0.25 + k * 0.6, { delay: 0.07 }); tone(92, at, 0.28, 0.08 + 0.2 * k, { type: 'triangle', to: 46, attack: 0.004 }); }
  else if (kind === 'basket') { rec('board', 0.9 + k * 1.9, { rate: R(0.8, 0.92) }); rec('creak', 0.5 + k * 0.8, { delay: 0.05, hold: 0.7 }); tone(118, at, 0.18, 0.1 + 0.26 * k, { type: 'triangle', to: 62, attack: 0.004 }); puff(at, 0.2, 0.12 + 0.2 * k, 700); }
  else if (kind === 'wheel') { rec('latch', 0.4 + k * 0.6, { rate: R(0.75, 0.9) }); rec('board', 0.35 + k * 0.7, { rate: R(1, 1.15), delay: 0.03 }); tone(126, at, 0.16, 0.06 + 0.18 * k, { to: 58, attack: 0.003 }); puff(at + 0.02, 0.18, 0.08 + 0.14 * k, 620); }
  else if (kind === 'thing') { rec('board', 0.3 + k * 0.5, { rate: R(1.25, 1.45) }); for (const d of [0, 0.09, 0.2]) tone(R(260, 320), at + d, 0.06, (0.05 + 0.07 * k) * (1 - d * 3), { type: 'triangle', to: 180, attack: 0.002 }); }
  else { tone(104, at, 0.12, 0.06 + 0.27 * k, { to: 56, attack: 0.004 }); puff(at, 0.14, 0.08 + 0.29 * k, 460 + 260 * k); if (k > 0.35) rec('grass', 0.9 * k, { rate: R(0.75, 0.9) }); }
}
/** 헤엄: stroke 천천히 젓기 · dash 빨리 젓기 · leap 솟기 · out 물 밖으로 · shake 물기 털기 · drip 물방울 */
export function swim(kind, v = 1) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, rec = (id, k, o) => nat.shot(id, nature, k * v, o);
  if (kind === 'stroke') { if (!rec('row', 0.75, { rate: R(1.12, 1.25), hold: 0.5 })) puff(at, 0.4, 0.05 * v, 900, 'bandpass'); }
  else if (kind === 'dash') { if (!rec('row', 1.05, { rate: R(1.3, 1.45), hold: 0.4 })) puff(at, 0.32, 0.08 * v, 1200, 'bandpass'); if (Math.random() < 0.4) rec('drop', 0.35, { rate: R(1.1, 1.4) }); }
  else if (kind === 'leap') { if (!rec('splash', 0.42, { rate: 1.3 })) puff(at, 0.4, 0.14 * v, 1500); }
  else if (kind === 'out') { rec('puddle', 0.9, { rate: 0.95 }); if (!rec('sprinkle', 0.5, { rate: 1.1, hold: 0.7, delay: 0.08 })) puff(at + 0.1, 0.7, 0.05 * v, 3200, 'bandpass'); }
  else if (kind === 'shake') { for (let i = 0; i < 6; i += 1) puff(at + i * 0.075, 0.06, (0.1 - i * 0.012) * v, 2400 + (i % 2) * 900, 'bandpass'); for (let i = 0; i < 5; i += 1) tone(R(900, 1500), at + 0.2 + i * 0.07, 0.05, 0.012 * v, { to: R(1500, 2100), attack: 0.004 }); }
  else if (kind === 'flop') { if (!rec('soak', 0.55, { rate: 1.15 })) puff(at, 0.4, 0.16 * v, 500); }
  else if (kind === 'hiss') { puff(at, 1.2, 0.16 * v, 4200, 'bandpass'); puff(at + 0.1, 0.9, 0.08 * v, 2100, 'bandpass'); rec('sprinkle', 0.4, { rate: 1.4, hold: 0.5 }); }
  else if (kind === 'drip') tone(R(780, 1250), at, 0.07, 0.016 * v, { to: R(1300, 1900), attack: 0.004 });
}
/** 물에 떨어지는 소리. k: 물보라의 세기 0~3. 퐁당 → 첨벙 → 풍덩으로 이어진다 */
export function plunge(k) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, rec = (id, v, o) => nat.shot(id, nature, v, o);
  if (k < 0.3) { if (!rec('drop', 0.8 + k, { rate: 0.9 })) puff(at, 0.3, 0.14, 1000); return; }
  if (k < 0.85) { if (!rec('splash', 0.6 + k * 0.45, { rate: 1.12 - k * 0.15 })) { puff(at, 0.6, 0.3, 1500); tone(150, at, 0.2, 0.1, { to: 70, attack: 0.005 }); } return; }
  const v = Math.min(1.35, 0.72 + k * 0.28); if (!rec('douse', v, { rate: 1.06 - k * 0.07 })) puff(at, 0.9, 0.34, 1100); rec('splash', 0.55 * v, { rate: 0.82, delay: 0.05 }); tone(96, at, 0.42, 0.13 * v, { to: 42, attack: 0.006 }); puff(at + 0.35, 1.3, 0.06 * v, 2600, 'bandpass'); for (let i = 0; i < 5 + k * 2; i += 1) tone(R(420, 820), at + 0.55 + i * 0.12, 0.08, 0.018, { to: R(820, 1300), attack: 0.005 });
}
/** 자전거: brake 끼익 · rattle 나무 바닥 덜컹 · bell 따르릉 · mount 올라타기 · stand 세우기 · pedal 밟기 · tick 구르는 바퀴 */
export function bike(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'bell') { for (let i = 0; i < 9; i += 1) { const u = at + i * 0.045 + (i > 4 ? 0.12 : 0); tone(2090 + (i % 2) * 30, u, 0.5, 0.09, { attack: 0.002, send: 0.35 }); tone(3140, u, 0.22, 0.034, { attack: 0.002, send: 0.3 }); } }
  else if (kind === 'mount' || kind === 'stand') { tone(kind === 'mount' ? 180 : 150, at, 0.12, 0.13, { type: 'triangle', to: 105, attack: 0.003 }); for (let i = 0; i < 4; i += 1) puff(at + 0.08 + i * 0.05, 0.03, 0.06, 3600, 'bandpass'); }
  else if (kind === 'brake') { tone(R(980, 1060), at, 0.34, 0.022, { type: 'triangle', to: 760, attack: 0.05 }); puff(at, 0.36, 0.13, 2300, 'bandpass'); }
  else if (kind === 'rattle') { tone(R(150, 185), at, 0.09, 0.08, { type: 'triangle', to: 110, attack: 0.003 }); tone(R(140, 170), at + 0.09, 0.08, 0.06, { type: 'triangle', to: 105, attack: 0.003 }); }
  else if (kind === 'pedal') { puff(at, 0.12, 0.03, R(1500, 1900), 'bandpass'); tone(R(210, 240), at, 0.05, 0.012, { type: 'triangle', attack: 0.004 }); }
  else puff(at, 0.02, 0.035, 4200, 'bandpass');
}
export function boat(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'row') { if (nat.shot('row', nature)) return; puff(at, 0.45, 0.13, R(850, 1050), 'bandpass'); puff(at + 0.12, 0.4, 0.07, 1900, 'bandpass'); tone(R(150, 175), at + 0.02, 0.12, 0.035, { type: 'triangle', to: 120, attack: 0.01 }); }
  else if (kind === 'board') { tone(150, at, 0.16, 0.2, { type: 'triangle', to: 92, attack: 0.003 }); puff(at + 0.05, 0.4, 0.16, 900); }
  else if (nat.shot('splash', nature, 1.1)) return; else { puff(at, 0.7, 0.34, 1300); tone(120, at, 0.3, 0.2, { to: 62, attack: 0.005 }); tone(300, at + 0.2, 0.16, 0.1, { to: 620, attack: 0.006, send: 0.4 }); }
}
export function fish(kind) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime, drop = (t, f, vol) => tone(f, t, 0.16, vol, { to: f * 2.1, attack: 0.006, send: 0.4 });
  if (kind === 'cast') { if (!nat.shot('cast', nature)) puff(at, 0.34, 0.16, 1500, 'bandpass'); }
  else if (kind === 'plop') { if (nat.shot('drop', nature)) return; drop(at, 260, 0.16); puff(at, 0.3, 0.14, 1000); }
  else if (kind === 'bite') { drop(at, 330, 0.2); drop(at + 0.16, 240, 0.2); tone(hz(84), at + 0.05, 1.2, 0.045, { attack: 0.005, send: 0.6 }); }
  else if (kind === 'splash') { if (nat.shot('splash', nature, 0.8)) return; puff(at, 0.6, 0.4, 1700); drop(at + 0.08, 380, 0.12); drop(at + 0.2, 520, 0.09); }
  else (kind === 'first' ? [0, 2, 4, 5, 7] : [0, 2, 4]).forEach((s, i) => tone(hz(SCALE[s] + 12), at + i * 0.12, 1.3, 0.055, { attack: 0.005, send: 0.6 }));
}
/** 부표 종: 물결에 흔들려 멀리서 뎅그렁. v 크기, pan 방향 */
export function buoy(v, pan = 0) { return !!ctx && mode !== 2 && nat.shot('bell', nature, v, { rate: R(0.97, 1.03), pan, wet }); }
/** 벽시계 똑딱. v 0~1, 방 안에 있는 동안 매 프레임 */
export function clock(v) { if (ctx) { tickV = v; tickAt = ctx.currentTime; } }
/** 곧 쓸 소리를 미리 읽기 */
export const ready = (...ids) => nat.ready(...ids);
/** 피아노. n 1~8(도~도), 9~16은 한 옥타브 위. bass: 노래의 낮은 받침음 */
const KEYED = [60, 67, 72, 79, 84];
/** 피아노 건반 하나. m은 midi 음높이, delay초 뒤에 난다 */
export function key(m, k = 1, len = 1, delay = 0) {
  if (!ctx || mode === 2) return; const i = KEYED.reduce((a, q, j) => (Math.abs(q - m) < Math.abs(KEYED[a] - m) ? j : a), 0); if (nat.shot('piano', nature, k, { pick: i, rate: 2 ** ((m - KEYED[i]) / 12), hold: 0.2 + len * 0.7, wet, delay })) return;
  const at = ctx.currentTime + delay; tone(hz(m), at, 1.6, 0.2 * k, { type: 'triangle', attack: 0.004, send: 0.4 }); tone(hz(m + 12), at, 0.7, 0.05 * k, { attack: 0.003, send: 0.3 });
}
export function piano(n, len = 1, bass = false) { const m = 60 + [0, 2, 4, 5, 7, 9, 11, 12][(n - 1) % 8] + (n > 8 ? 12 : 0); key(m, 1, len + 1); if (bass) key(m - 12, 0.4, len + 1.7); }
/** 유람선 뱃머리의 물살. v 0~1, 달리는 동안 매 프레임 */
/** 해상전투 배의 갑판: 뱃전에 부딪는 물과 나무 삐걱임 */
export function deck() { if (ctx) deckAt = ctx.currentTime; }
export const readyBattle = () => { nat.ready(...nat.BATTLE); return !!ctx; }; // 소리가 아직 안 켜졌으면 false: 다음에 다시
export function wake(v) { if (ctx) { wakeV = v; wakeAt = ctx.currentTime; } }
export function indoor(on) { indoors = on; apply(); }
/** 텐트 소리: 지퍼·천·차 따르기·등불·자장가 */
export function tent(kind) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime;
  if (kind === 'zip') { if (nat.shot('zip', nature)) return; for (let i = 0; i < 13; i += 1) puff(at + i * 0.026, 0.035, 0.22 + i * 0.012, 1500 + i * 130, 'bandpass'); }
  else if (kind === 'cloth') { puff(at, 0.5, 0.42, 620); puff(at + 0.22, 0.4, 0.3, 900); }
  else if (kind === 'pour') { if (nat.shot('tea', nature)) return; puff(at, 1.5, 0.22, 1500, 'bandpass'); for (let i = 0; i < 9; i += 1) tone(420 + i * 46, at + 0.1 + i * 0.14, 0.12, 0.05, { to: (420 + i * 46) * 1.5, send: 0.2 }); }
  else if (kind === 'click') { puff(at, 0.05, 0.4, 2400, 'bandpass'); tone(hz(76), at + 0.02, 0.5, 0.03, { attack: 0.004, send: 0.5 }); }
  else [12, 7, 4, 0].forEach((s, i) => tone(hz(65 + s), at + i * 0.55, 2.4, 0.05, { attack: 0.02, dest: music, send: 0.8 }));
}
/** 꽃밭 소리: 흙 다독이기·물 주기 */
export function garden(kind) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime;
  if (kind === 'plant') { puff(at, 0.16, 0.3, 480); puff(at + 0.2, 0.18, 0.34, 420); tone(hz(77), at + 0.34, 0.9, 0.035, { attack: 0.005, send: 0.6 }); }
  else if (!nat.shot('sprinkle', nature)) { puff(at, 1.1, 0.16, 2600, 'bandpass'); for (let i = 0; i < 9; i += 1) tone(R(700, 1300), at + 0.1 + i * 0.1, 0.09, 0.028, { to: R(1300, 2000), send: 0.3 }); }
}
/** 찰칵 */
export function shutter() { if (!ctx || mode === 2 || nat.shot('shutter', nature)) return; const at = ctx.currentTime; puff(at, 0.035, 0.5, 3400, 'bandpass'); tone(1500, at, 0.03, 0.05, { type: 'square', to: 700, attack: 0.001 }); puff(at + 0.085, 0.05, 0.36, 2300, 'bandpass'); tone(880, at + 0.085, 0.04, 0.04, { type: 'square', to: 420, attack: 0.001 }); }
/** 비: 밖에서는 쏴아, 얇은 지붕(kind: cloth 천, film 비닐, glass 유리) 아래에서는 톡톡 두드리는 소리, 그 밖의 집 안에서는 먼 빗소리 */
export function rain(k, inTent, kind = null) {
  if (!ctx || ctx.state !== 'running' || mode === 2) return; const now = ctx.currentTime;
  if (k < 0.55) nextBoom = Math.max(nextBoom, now + 12); else if (now > nextBoom) { nextBoom = now + (nat.shot('thunder', nature, R(0.45, 0.9) * k, { pan: R(-0.5, 0.5) }) ? R(35, 95) : 2); } // 굵은 비일 때만 먼 천둥
  wetK = k; const up = indoors ? 2 : 1, open = kind ? 0.1 : inTent ? 0.6 : 1; for (const id of ['cloth', 'film', 'glass']) nat.level(id, id === kind ? up * (0.25 * Math.min(1, k * 4) + 0.75 * k) : 0, 0.4);
  if (!roof) roof = createRoofRain(ctx, nature); roof.set(k, kind && nat.lost(kind) ? kind : null, up);
  const pour = nat.level('rain', k * open * (1 - 0.35 * woods)); nat.level('leaf', k * open * woods); nat.level('drops', kind || inTent ? 0 : k * (1 - 0.6 * woods));
  if (pour && k > 0) { rainG.gain.setTargetAtTime(0, now, 0.5); rainLow.gain.setTargetAtTime(k * (inTent ? 0.17 : 0.03), now, 0.5); return; }
  rainG.gain.setTargetAtTime(k * (kind ? 0.07 : inTent ? 0.1 : 0.34), now, 0.5); rainF.frequency.setTargetAtTime(inTent ? 900 : 1500, now, 0.5); rainLow.gain.setTargetAtTime(k * (kind ? 0.12 : inTent ? 0.24 : 0.10), now, 0.5); if (kind) return;
  if (k > 0.05 && now > nextPlink) { nextPlink = now + R(0.03, 0.2) / k * (inTent ? 0.7 : 1); if (inTent) puff(now + 0.01, 0.045, R(0.1, 0.34) * k, R(320, 760)); else tone(R(900, 2100), now + 0.01, 0.07, R(0.004, 0.013) * k, { to: R(1800, 3200), attack: 0.004, pan: R(-0.8, 0.8), send: 0.25 }); }
}
/** 하늘 소리: 별을 이을 때마다 한 음, 찾음, 별똥별, 소원 */
export function sky(kind, n = 0) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime, b = (s, t, v, d = 2.2) => { tone(hz(SCALE[s % 8] + (s > 7 ? 12 : 0) + 12), at + t, d, v, { attack: 0.006, pan: R(-0.4, 0.4), send: 0.9 }); };
  if (kind === 'star') b([0, 2, 3, 4, 5, 7, 5, 8, 9, 10][n % 10], 0, 0.035, 1.8);
  else if (kind === 'meteor') { tone(3300, at, 1.0, 0.012, { to: 1300, attack: 0.05, pan: R(-0.6, 0.6), send: 0.9 }); b(7, 0.12, 0.012, 1.4); }
  else if (kind === 'wish') [0, 2, 4, 7, 9, 11].forEach((s, i) => b(s, i * 0.17, 0.034, 3));
  else (kind === 'first' ? [0, 2, 4, 7] : [2, 4]).forEach((s, i) => b(s, i * 0.16, 0.042, 2.6));
}
/** 희귀한 것: 가까이 오면 맑은 유리 울림, 주우면 사르르 올라가는 음 */
export function rare(kind) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime, near = kind === 'near';
  (near ? [7, 4, 9] : [0, 2, 4, 7, 9]).forEach((s, i) => { const f = hz(SCALE[s % 8] + (s > 7 ? 12 : 0) + 12), w = at + (near ? i * 0.2 : 0.35 + i * 0.09); tone(f, w, near ? 1.8 : 2.2, near ? 0.022 : 0.036, { attack: 0.004, pan: R(-0.3, 0.3), send: 0.9 }); tone(f * 2.76, w, 0.4, 0.006, { attack: 0.002, send: 0.6 }); });
}
/** 나무 소리: 빗맞은 톡·잘 맞은 탁·기우는 삐걱·쿵·톱·대패·망치·불 붙이기·새 */
//  빙판: 또각거리는 걸음, 사르르 미끄러짐, 쩌적 갈라짐
export function ice(kind, k = 1) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime;
  if (kind === 'step') { puff(at, 0.05, 0.13 * k, R(2600, 3400), 'bandpass'); tone(R(900, 1100), at, 0.05, 0.02 * k, { to: 620, attack: 0.002 }); }
  else if (kind === 'slide') puff(at, 0.26, 0.03 + 0.07 * k, R(2800, 3800), 'bandpass');
  else for (let i = 0; i < 4; i += 1) { const t = i * R(0.07, 0.16); tone(R(420, 900), at + t, 0.3, 0.07 * k, { to: R(110, 180), attack: 0.002, send: 0.5 }); puff(at + t, 0.06, 0.12 * k, R(1800, 3000), 'bandpass'); }
}
export function wood(kind, k = 1) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime, knock = (t, f, v, d = 0.13) => { tone(f * R(0.96, 1.04), at + t, d, v, { type: 'triangle', to: f * 0.62, attack: 0.002, send: 0.12 }); puff(at + t, 0.05, v * 1.5, 2300, 'bandpass'); };
  if (kind === 'snow') { tone(120, at, 0.16, 0.22 * k, { to: 62, attack: 0.004 }); puff(at, 0.2, 0.34 * k, 620); puff(at + 0.03, 0.22, 0.22 * k, 1700, 'bandpass'); } // 폭신하게 내려앉는 눈
  else if (kind === 'tok') knock(0, 240, 0.2); else if (kind === 'tak') { if (!nat.shot('axe', nature)) { knock(0, 330, 0.3); knock(0.005, 165, 0.26, 0.2); } tone(hz(SCALE[3 + Math.floor(R(0, 4))] + 12), at + 0.03, 0.8, 0.03, { attack: 0.004, send: 0.6 }); }
  else if (kind === 'creak') { nat.ready('fall'); for (const [t, v] of [[60, 0.6], [520, 0.8], [900, 1]]) { const to = nature; setTimeout(() => nat.shot('crack', to, v), t); } for (let i = 0; i < 12; i += 1) { const t = i * 0.1 * (1 - i * 0.022); tone(R(120, 170) + i * 9, at + t, 0.09, 0.05 + i * 0.004, { type: 'sawtooth', to: 90 + i * 8, attack: 0.012 }); puff(at + t, 0.05, 0.12, 900, 'bandpass'); } }
  else if (kind === 'crash') { tone(96, at, 0.5, 0.42, { to: 40, attack: 0.004 }); if (nat.shot('fall', nature)) return; puff(at, 0.9, 0.75, 700); puff(at + 0.05, 1.5, 0.3, 2600, 'bandpass'); knock(0.02, 150, 0.3, 0.25); for (let i = 0; i < 6; i += 1) puff(at + 0.2 + i * 0.12, 0.2, 0.1, R(1800, 3600), 'bandpass'); }
  else if (kind === 'pop') [0, 0.07, 0.14].forEach((t, i) => tone(300 + i * 90, at + t, 0.13, 0.13, { to: 560 + i * 130, attack: 0.004, send: 0.25 }));
  else if (kind === 'ignite') { nat.shot('strike', nature); puff(at, 0.9, 0.42, 520); puff(at + 0.05, 0.6, 0.22, 1500, 'bandpass'); for (let i = 0; i < 8; i += 1) puff(at + R(0.1, 0.9), 0.04, R(0.12, 0.3), R(900, 2600), 'bandpass'); }
  else if (kind === 'stoke') { nat.shot('board', nature, 2.4, { rate: 0.8 }); nat.shot('crack', nature, 0.7, { rate: 1.15, delay: 0.16 }); nat.shot('crack', nature, 0.4, { rate: 1.4, delay: 0.62 }); puff(at + 0.08, 0.9, 0.3, 420); for (let i = 0; i < 7; i += 1) puff(at + R(0.2, 1.3), 0.03, R(0.1, 0.24), R(1100, 2800), 'bandpass'); } // 장작이 놓이고 불꽃이 살아난다
  else if (kind === 'place') { knock(0, 170, 0.3, 0.2); puff(at, 0.2, 0.35, 480); }
  else if (kind === 'saw1' || kind === 'saw2') { if (nat.shot('saw', nature, 1, { pick: kind === 'saw1' ? 0 : 1 })) return; const f = kind === 'saw1' ? 2300 : 1700; puff(at, 0.2, 0.36, f, 'bandpass'); puff(at + 0.02, 0.17, 0.2, f * 1.7, 'bandpass'); tone(f * 0.09, at, 0.17, 0.028, { type: 'sawtooth', to: f * 0.11, attack: 0.04 }); }
  else if (kind === 'plane') { puff(at, 0.55, 0.34, 2900, 'bandpass'); puff(at + 0.06, 0.5, 0.2, 1500, 'bandpass'); }
  else if (kind === 'hammer') { knock(0, 420, 0.3, 0.12); knock(0.003, 190, 0.34, 0.2); tone(1650, at, 0.28, 0.035, { attack: 0.002, send: 0.3 }); }
  else if (kind === 'done') [0, 2, 4, 5, 7].forEach((s, i) => tone(hz(SCALE[s]), at + 0.05 + i * 0.09, 1.5, 0.06, { attack: 0.005, send: 0.7 }));
  else if (kind === 'rustle') { puff(at, 0.3, 0.16, 3300, 'bandpass'); puff(at + 0.09, 0.24, 0.1, 2300, 'bandpass'); }
  else if (kind === 'skip') { const f = 620 * 1.055 ** Math.min(12, k); tone(f, at, 0.1, 0.1, { to: f * 1.7, attack: 0.003, send: 0.35 }); puff(at, 0.07, 0.2, 2600, 'bandpass'); }
  else if (kind === 'plunk') { tone(330, at, 0.24, 0.16, { to: 720, attack: 0.004, send: 0.4 }); puff(at, 0.22, 0.26, 1100, 'bandpass'); }
  else if (kind === 'lift') { puff(at, 1.4, 0.12, 420); [0, 2, 4, 7, 9].forEach((s, i) => tone(hz(SCALE[s % SCALE.length] + (s >= SCALE.length ? 12 : 0)), at + 0.25 + i * 0.32, 2.6, 0.04, { attack: 0.05, send: 0.8 })); }
  else if (kind === 'nut') knock(0, R(420, 560), 0.12, 0.07);
  else if (kind === 'swing') { tone(R(330, 370), at, 0.22, 0.016, { to: 300, type: 'triangle', attack: 0.05, send: 0.15 }); puff(at + 0.05, 0.6, 0.07, 620, 'bandpass'); }
  else if (kind === 'whoosh') { puff(at, 0.55, 0.24, 760, 'bandpass'); tone(hz(SCALE[4] + 12), at + 0.02, 0.5, 0.022, { attack: 0.01, send: 0.6 }); }
  else if (kind === 'chime') { const n = 2 + Math.floor(R(0, 3)); for (let i = 0; i < n; i += 1) { const f = hz(SCALE[3 + Math.floor(R(0, 5))] + 24), w = at + i * R(0.09, 0.26); tone(f, w, 1.8, 0.026 * k, { attack: 0.003, send: 0.7 }); tone(f * 2.76, w, 0.5, 0.008 * k, { attack: 0.002, send: 0.5 }); } }
  else if (kind === 'bird') { const b = R(2500, 3300); for (let i = 0; i < 4; i += 1) tone(b * [1, 1.18, 1.05, 1.3][i], at + i * 0.15, 0.12, 0.028, { to: b * [1.2, 1, 1.3, 1.1][i], attack: 0.015, send: 0.35 }); }
}
/** 몽실이 소리 */
/** 오카리나 한 음. n 1~8(도~높은도) */
export function ocarina(n, len = 1) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime + 0.005, m = 72 + [0, 2, 4, 5, 7, 9, 11, 12][n - 1], d = 0.55 + 0.4 * len; tone(hz(m) * 0.985, at, d, 0.17, { to: hz(m), attack: 0.035, send: 0.55 }); tone(hz(m) * 1.003, at, d * 0.9, 0.05, { type: 'triangle', attack: 0.05, send: 0.5 }); tone(hz(m + 12), at, d * 0.5, 0.02, { attack: 0.03, send: 0.4 }); puff(at, 0.12, 0.05, 2400, 'bandpass'); if (n === 1 || n === 3 || n === 5 || n === 8) tone(hz(m - 24), at + 0.02, d * 1.5, 0.05, { attack: 0.08, send: 0.6 });
}
/** 멀리서 들리는 웃음소리. near 0~1, side -1(왼쪽)~1(오른쪽) */
export function giggle(near, side) {
  if (!ctx || mode === 2) return; const at = ctx.currentTime + 0.02; for (let i = 0; i < 4; i += 1) for (const [k, v] of [[0, 1 - Math.max(0, side)], [1, 1 + Math.min(0, side)]]) if (v > 0.05) tone(880 * (1 + 0.09 * (i % 2 ? 1 : -0.4)) * (1 + i * 0.05), at + i * 0.115, 0.1, 0.075 * near * v, { to: 1180 + i * 60, attack: 0.012, send: 0.5, pan: k ? 0.8 : -0.8 });
}
export function mong(kind) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime, m = (t, a, b, d = 0.16, v = 0.15) => { tone(a, at + t, d, v, { to: b, type: 'triangle', attack: 0.02, send: 0.35 }); };
  if (kind === 'hi') { m(0, 520, 760); m(0.17, 640, 900, 0.2); } else if (kind === 'happy') { m(0, 620, 880, 0.13); m(0.14, 700, 980, 0.13); m(0.28, 780, 1100, 0.22); }
  else if (kind === 'eat') for (let i = 0; i < 6; i += 1) puff(at + i * 0.3, 0.09, 0.32, 1300 + (i % 2) * 500, 'bandpass'); else if (kind === 'shy') m(0, 760, 480, 0.24); else m(0, 420, 380, 0.5, 0.07);
}
let siz = null, sizG, boilG, blubAt = 0;
/** 요리하는 동안 이어지는 소리: 지글지글(s), 보글보글(b). 0~1 */
export function cookLoad() { start(); rec.load(ctx, nature); }
export function cookLoop(s, b, o) {
  if (!ctx) return; [s, b] = rec.loop(s, b, o); if (mode === 2) return; const now = ctx.currentTime;
  if (!siz) { if (s + b < 0.02) return; const mk = (type, f, q) => { const n = ctx.createBufferSource(), k = ctx.createBiquadFilter(), v = ctx.createGain(); n.buffer = noiseBuf; n.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; v.gain.value = 0; n.connect(k); k.connect(v); v.connect(master); n.start(0, Math.random() * 5); return v; }; sizG = mk('highpass', 3600, 0.4); boilG = mk('bandpass', 260, 0.8); siz = true; }
  sizG.gain.setTargetAtTime(s * 1.5, now, 0.08); boilG.gain.setTargetAtTime(b * 0.5, now, 0.15);
  if (s > 0.3 && Math.random() < 0.4) puff(now + R(0, 0.02), R(0.01, 0.04), s * R(0.2, 0.7), R(3000, 6500), 'bandpass');
  if (b > 0.15 && now > blubAt) { blubAt = now + R(0.05, 0.2) / b; const f = R(170, 420); tone(f, now, R(0.06, 0.13), 0.09 * b, { to: f * R(1.5, 2.1), attack: 0.008, pan: R(-0.3, 0.3) }); }
}
export function cook(kind) {
  if (!ctx || mode === 2) return; kind = rec.play(kind); if (!kind) return; if (kind === 'eat') { mong('eat'); return; } const at = ctx.currentTime;
  if (kind === 'chop') { tone(R(230, 270), at, 0.07, 0.22, { to: 120, type: 'triangle', attack: 0.002 }); puff(at, 0.035, 0.7, 2600, 'bandpass'); }
  else if (kind === 'plop') { const f = R(260, 380); tone(f, at, 0.13, 0.12, { to: f * 2.2, attack: 0.004 }); puff(at + 0.02, 0.08, 0.25, 1300, 'bandpass'); }
  else if (kind === 'drop') { tone(150, at + 0.45, 0.12, 0.15, { to: 90 }); puff(at + 0.48, 0.5, 0.7, 4200, 'highpass'); }
  else if (kind === 'tss') puff(at, 0.22, 0.45, 4600, 'highpass'); else if (kind === 'sear') { puff(at, 0.9, 1.7, 3800, 'highpass'); tone(120, at, 0.14, 0.2, { to: 70 }); }
  else if (kind === 'toss') { puff(at, 0.24, 0.6, 1500, 'bandpass'); tone(840, at + 0.02, 0.12, 0.025, { type: 'triangle' }); }
  else if (kind === 'pour') { for (let i = 0; i < 26; i += 1) { const f = R(300, 640) + i * 9; tone(f, at + 0.35 + i * 0.07, 0.09, 0.035, { to: f * 1.5, attack: 0.01 }); } puff(at + 0.3, 2.2, 0.4, 900, 'bandpass'); }
  else if (kind === 'blub') { const f = R(120, 210); tone(f, at, 0.12, 0.09, { to: f * 2, attack: 0.01 }); }
  else if (kind === 'serve') { tone(1900, at + 0.95, 0.5, 0.05, { attack: 0.002, send: 0.6 }); tone(2850, at + 0.95, 0.35, 0.025, { attack: 0.002, send: 0.6 }); [0, 2, 4, 7].forEach((s, i) => tone(hz(SCALE[s] + 12), at + 1.1 + i * 0.1, 1.6, 0.055, { attack: 0.005, send: 0.7 })); }
}
export function chime(first) {
  if (!ctx || mode === 2) return;
  const at = ctx.currentTime, k = Math.floor(Math.random() * 3);
  (first ? [0, 2, 4, 7] : [0, 2]).forEach((s, i) => { tone(hz(SCALE[(k + s) % 8] + 12), at + i * 0.11, 1.1, 0.06, { attack: 0.005, send: 0.6 }); });
}
export const debug = { get state() { return ctx ? ctx.state : 'none'; }, get mode() { return mode; }, get ctx() { return ctx; }, get master() { return master; }, nat: nat.debug };
/** 이 안에서 낸 소리를 v배로 작게 듣는다(다른 사람이 낸 소리) */
export function at(v, fn) {
  if (!ctx || mode === 2 || v < 0.02) return; const N = nature, E = wet, k = Math.min(1, v), [q, e] = [N, E].map((to) => { const g = ctx.createGain(); g.gain.value = k; g.connect(to); return g; });
  nature = q; wet = e; try { fn(); } finally { nature = N; wet = E; } setTimeout(() => { q.disconnect(); e.disconnect(); }, 11000); // 효과음은 nature와 울림(wet)으로 나가므로 둘 다 줄인다
}
