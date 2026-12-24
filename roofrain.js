// 얇은 지붕을 두드리는 빗소리: 천(텐트)·비닐(온실집)·유리(유람선).
//  빗방울 하나하나를 '톡 하는 순간 + 판이 떨리는 울림'으로 빚어, 길이가 다른 두 벌의 녹음처럼 미리 이어 둔다.
//  비가 올 때 한 번만 만들고 그 뒤로는 틀기만 해서 가볍다. 두 벌의 길이가 달라 같은 무늬가 되풀이되지 않는다
const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
//  mode: [높이 최소, 최대, 크기, 사라지는 시간(초)], tap: [부드러움(낮을수록 둔탁), 크기, 사라지는 시간]
const SKIN = {
  cloth: { modes: [[120, 230, 0.9, 0.034], [260, 430, 0.42, 0.02]], tap: [0.16, 0.95, 0.007], rise: 0.0016, sag: 0.16, few: 17, many: 105, gain: 0.75 },
  film: { modes: [[330, 620, 0.5, 0.019], [900, 1500, 0.24, 0.009]], tap: [0.42, 0.75, 0.0042], rise: 0.0008, sag: 0.08, few: 19, many: 120, gain: 0.75 },
  glass: { modes: [[240, 380, 0.34, 0.022], [1500, 2500, 0.2, 0.026], [3300, 4700, 0.075, 0.015]], tap: [0.5, 0.5, 0.003], rise: 0.0006, sag: 0, few: 15, many: 95, gain: 0.75 },
};
/** 한 벌: sec초 동안 1초에 rate방울. soft가 1에 가까울수록 멀고 고른 방울 */
function* weave(ctx, S, sec, rate, soft) {
  const sr = ctx.sampleRate, n = Math.round(sec * sr), buf = ctx.createBuffer(2, n, sr), L = buf.getChannelData(0), Q = buf.getChannelData(1), count = Math.round(sec * rate);
  for (let i = 0; i < count; i += 1) {
    if (i % 14 === 13) yield null; // 한 번에 조금씩 만들어 화면이 끊기지 않게
    const size = soft ? R(0.12, 0.34) : 0.22 + 0.78 * Math.random() ** 2.6, big = 1 - size * 0.32, pan = R(-0.85, 0.85), gl = Math.cos((pan + 1) * Math.PI / 4) * size, gr = Math.sin((pan + 1) * Math.PI / 4) * size, lag = Math.round(pan * 0.00032 * sr);
    const at = Math.floor(Math.random() * n), M = S.modes.map(([a, b, v, d]) => ({ f: R(a, b) * big, v: v * R(0.6, 1.2), d: d * R(0.8, 1.35) * sr, p: R(0, TAU) })), [lp, tv, td] = S.tap, rise = S.rise * sr * R(0.8, 1.8), len = Math.round(Math.max(...M.map((m) => m.d)) * 6); let y = 0; const cut = lp * R(0.6, 1.25);
    for (let j = 0; j < len; j += 1) { const e = Math.min(1, j / rise), t = j / sr; y += ((Math.random() * 2 - 1) - y) * cut; let s = y * tv * Math.exp(-j / (td * sr)); for (const m of M) s += Math.sin(m.p + TAU * m.f * t * (1 - S.sag * Math.min(1, j / m.d) * 0.5)) * m.v * Math.exp(-j / m.d); s *= e; L[(at + j + (lag > 0 ? lag : 0)) % n] += s * gl; Q[(at + j + (lag < 0 ? -lag : 0)) % n] += s * gr; }
  }
  let sum = 0; for (let i = 0; i < n; i += 7) sum += L[i] * L[i] + Q[i] * Q[i]; const k = (soft ? 0.05 : 0.055) / Math.sqrt(sum / (n / 7 * 2)); for (const d of [L, Q]) { yield null; for (let i = 0; i < n; i += 1) { const v = d[i] * k; d[i] = Math.tanh(v * 1.6) / 1.6; } } return buf;
}
export function createRoofRain(ctx, out) {
  const kinds = {}; let making = false;
  async function make(kind) {
    making = true; const S = SKIN[kind], bufs = []; for (const [sec, rate, soft] of [[11.3, S.few, 0], [7.7, S.many, 1]]) { const w = weave(ctx, S, sec, rate, soft); let r = w.next(); while (!r.done) { await new Promise((q) => setTimeout(q, 6)); r = w.next(); } bufs.push(r.value); }
    const g = bufs.map((b) => { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; s.loop = true; v.gain.value = 0; s.connect(v); v.connect(out); s.start(0, Math.random() * b.duration); return v; }); kinds[kind] = { g }; making = false;
  }
  /** k: 비의 세기 0~1, kind: 머리 위의 지붕(없으면 null), up: 실내라 전체가 작아진 만큼 되돌리는 배수 */
  function set(k, kind, up = 1) {
    if (kind && k > 0.01 && !kinds[kind] && !making) make(kind);
    for (const id in kinds) { const on = id === kind ? up * SKIN[id].gain : 0, now = ctx.currentTime, [few, many] = kinds[id].g; few.gain.setTargetAtTime(on * Math.min(1, k * 2.2) * (0.75 + 0.25 * k), now, 0.35); many.gain.setTargetAtTime(on * k * k * 0.85, now, 0.6); } // 이슬비는 한 방울씩, 굵어지면 촘촘하게
  }
  return { set, kinds, weave, SKIN };
}
