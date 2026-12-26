// 요리 소리(녹음). 파일과 출처는 sfx 폴더. 못 읽은 소리는 예전 합성음이 대신 난다.
import { SOUNDS } from './where.js?v=216';
const VOL = { chop: 0.8, slice: 0.7, butter: 0.6, sear: 1, sizzle: 0.8, toss: 0.55, water: 0.7, milk: 0.7, honey: 0.55, boil: 0.8, thick: 0.8, blub: 0.4, stir: 0.35, plop: 0.6, candy: 0.5, lift: 0.75, fire: 0.3, plate: 0.7, reveal: 0.55, eat: 0.7 };
const LOOPS = ['sizzle', 'boil', 'thick', 'stir', 'fire'], LONG = ['butter', 'water', 'milk', 'honey', 'lift'], SAME = [...LONG, 'reveal'];
//  장면이 부르는 이름 → [소리, 늦추기(초), 크기, 길이]
const CUE = { butter: [['butter', 0.45]], water: [['water', 0.35]], milk: [['milk', 0.35]], tss: [['sear', 0, 0.28, 0.45]], plop: [['plop', 0, 0.7]], candy: [['candy', 0, 0.7]], serve: [['plate', 0.9], ['reveal', 1]] };
const OLD = { slice: 'chop', butter: 'drop', water: 'pour', milk: 'pour', candy: 'plop', plate: null, reveal: 'serve', honey: null, lift: null };
const buf = {}; let ctx = null, out = null, asked = false, live = {}, longs = [], blubAt = 0, lastB = 'boil';

export function load(c, dest) {
  ctx = c; if (!ctx || asked) return; asked = true; out = ctx.createGain(); out.gain.value = 0.9; out.connect(dest);
  for (const id of Object.keys(VOL)) fetch(new URL(`${id}.flac`, SOUNDS)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((a) => ctx.decodeAudioData(a)).then((b) => { buf[id] = b; }).catch((e) => console.warn('요리 소리를 읽지 못함:', id, e));
}
function shot(id, delay = 0, k = 1, dur = 0) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + delay, v = VOL[id] * k; s.buffer = buf[id]; s.playbackRate.value = SAME.includes(id) ? 1 : 0.95 + Math.random() * 0.1; g.gain.value = v; s.connect(g); g.connect(out); s.start(t);
  if (dur) { g.gain.setValueAtTime(v, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur); s.stop(t + dur + 0.02); } if (SAME.includes(id)) { const h = { s, g }; longs.push(h); s.onended = () => { longs = longs.filter((q) => q !== h); }; }
}
/** 소리 하나. 녹음이 없으면 대신 낼 합성음 이름을 돌려준다(없으면 null) */
export function play(kind) {
  if (kind === 'blub') { const t = performance.now(); if (!buf.blub) return 'blub'; if (t < blubAt) return null; blubAt = t + 160 + Math.random() * 200; shot('blub', 0, 0.4 + Math.random() * 0.6); return null; }
  let miss = null; for (const [id, ...o] of CUE[kind] || [[kind]]) if (buf[id]) shot(id, ...o); else { const q = id in OLD ? OLD[id] : kind; if (q) miss = q; } return miss;
}
function level(id, v) {
  if (!buf[id]) return false; let L = live[id]; if (!L) { if (v < 0.01) return true; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[id]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, Math.random() * buf[id].duration); L = live[id] = { s, g }; }
  L.g.gain.setTargetAtTime(v * VOL[id], ctx.currentTime, 0.08); return true;
}
/** 이어지는 소리. step이 없으면 모두 멈춘다. 합성음이 대신해야 할 크기를 돌려준다 */
export function loop(s, b, { step = null, stir = 0 } = {}) {
  if (!ctx) return [s, b];
  if (!step) { for (const id in live) { const { s: src, g } = live[id]; g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); src.stop(ctx.currentTime + 0.8); } live = {}; for (const { s: src, g } of longs) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); src.stop(ctx.currentTime + 0.6); } longs = []; return [0, 0]; }
  const B = step === 'serve' ? lastB : ['reduce', 'sugar', 'fruit'].includes(step) ? 'thick' : 'boil'; lastB = B;
  const a = level('sizzle', s * (step === 'butter' && buf.butter ? 0.15 : 1)), c = level(B, b); level(B === 'thick' ? 'boil' : 'thick', 0); level('stir', ['simmer', 'reduce', 'honey'].includes(step) ? Math.min(1, stir) : 0); level('fire', step === 'chop' || step === 'serve' ? 0 : 1); return [a ? 0 : s, c ? 0 : b];
}
export const debug = { buf, get live() { return live; }, get longs() { return longs; }, get out() { return out; } };
