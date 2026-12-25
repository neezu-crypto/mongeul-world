// 첫 화면의 소리: 새소리 녹음 하나와 브라우저가 만드는 오르골. 게임 소리(sound.js)는 받을 것이 많아 여기서는 부르지 않는다.
//  브라우저는 사람이 누르기 전에는 소리를 막는다. 막혀 있으면 처음 누른 때부터 난다. 소리 설정과 크기는 게임과 같은 것을 쓴다
import { SOUNDS } from './where.js?v=200';
const KEY = 'fow:sound:v1', read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CHORDS = [[53, 60, 64, 69], [50, 57, 65, 69], [58, 62, 65, 69], [48, 55, 64, 67]], SCALE = [65, 67, 69, 72, 74, 77, 79, 81];
export function menuSound(changed = () => {}) {
  const AC = window.AudioContext || window.webkitAudioContext, s = read('fow:settings:v1') || {}, vol = (k) => { const v = Number(s[k] ?? 100); return Number.isFinite(v) ? (Math.max(0, Math.min(100, v)) / 100) ** 2 : 1; };
  let mode = Math.max(0, Math.min(2, Number(read(KEY)) || 0)), last = mode === 2 ? 0 : mode, ctx = null, all, music, nature, wet, live = false, timer = 0, next = 0, bar = 0, step = 3, left = false;
  const level = (tau = 0.5) => { if (!live) return; all.gain.setTargetAtTime(mode === 2 || left ? 0 : 0.9 * vol('all'), ctx.currentTime, tau); music.gain.setTargetAtTime(mode === 0 ? 0.95 * vol('music') : 0, ctx.currentTime, 0.4); };
  function tone(f, at, dur, v, attack, dest, pan = 0, send = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.frequency.value = f; p.pan.value = pan; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(p); p.connect(dest); if (send) { const q = ctx.createGain(); q.gain.value = send; p.connect(q); q.connect(wet); } o.start(at); o.stop(at + dur + 0.05);
  }
  function play() {
    if (ctx.currentTime < next - 0.6) return; const at = Math.max(ctx.currentTime + 0.1, next), ch = CHORDS[bar % 4]; next = at + 7.5;
    ch.forEach((m, i) => tone(hz(m), at + i * 0.12, 10, 0.04, 2.6, music, (i - 1.5) * 0.25, 0.5));
    if (bar % 8 < 6) for (let i = 0, t = at + 0.4 + Math.random() * 0.6; i < 5; i += 1) {
      step = Math.max(0, Math.min(7, step + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); if (i === 4) while (!ch.some((m) => m % 12 === SCALE[step] % 12) && step > 0) step -= 1;
      const f = hz(SCALE[step]), v = 0.055 + Math.random() * 0.03, pan = Math.random() * 0.7 - 0.35; tone(f, t, 2.6, v, 0.006, music, pan, 0.8); tone(f * 3.01, t, 0.7, v * 0.16, 0.004, music, pan, 0.5); t += [0.62, 0.94, 1.25][Math.floor(Math.random() * 3)];
    } bar += 1;
  }
  function birds() { // 끝을 처음과 겹쳐 이음새 없이 되풀이한다
    fetch(new URL('birds.mp3', SOUNDS)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((a) => ctx.decodeAudioData(a)).then((b) => {
      const x = Math.round(1.2 * b.sampleRate), n = b.length - x, q = ctx.createBuffer(b.numberOfChannels, n, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c += 1) { const f = b.getChannelData(c), d = q.getChannelData(c); d.set(f.subarray(0, n)); for (let i = 0; i < x; i += 1) { const k = i / x; d[i] = f[i] * Math.sqrt(k) + f[n + i] * Math.sqrt(1 - k); } }
      const o = ctx.createBufferSource(), g = ctx.createGain(); o.buffer = q; o.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(0.75, ctx.currentTime, 1.2); o.connect(g); g.connect(nature); o.start(0, Math.random() * q.duration);
    }).catch((e) => console.warn('새소리를 읽지 못했어요', e));
  }
  /** 소리를 낼 수 있게 되었을 때 한 번 */
  function wake() {
    if (live || !ctx || ctx.state !== 'running') return; live = true; all = ctx.createGain(); all.gain.value = 0; const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 4; all.connect(c); c.connect(ctx.destination);
    nature = ctx.createGain(); nature.gain.value = vol('fx'); nature.connect(all); music = ctx.createGain(); music.gain.value = 0; music.connect(all);
    const n = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let k = 0; k < 2; k += 1) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i += 1) { lp += (Math.random() * 2 - 1 - lp) * 0.35; d[i] = lp * (1 - i / n) ** 2.6; } }
    const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(conv); conv.connect(music); level(); birds(); play(); timer = setInterval(play, 250); changed();
  }
  function start() { if (!AC || mode === 2) return; try { ctx ||= new AC(); } catch (_) { return; } if (ctx.state === 'running') wake(); else ctx.resume().then(wake).catch(() => {}); }
  const on = () => live && mode !== 2;
  document.addEventListener('visibilitychange', () => { if (live) { if (document.hidden) ctx.suspend(); else if (!left) ctx.resume(); } });
  addEventListener('pageshow', (e) => { if (e.persisted && left) { left = false; ctx?.resume(); level(); } }); // 게임에서 뒤로 돌아왔을 때
  return {
    get on() { return on(); }, start,
    toggle() { if (on()) { last = mode; mode = 2; level(0.12); } else { if (mode === 2) mode = last; start(); level(); } try { localStorage.setItem(KEY, String(mode)); } catch (_) { /* 이번 판에만 */ } changed(); },
    /** 단추를 누를 때 나는 맑은 두 음 */
    tap() { if (!on()) return; const t = ctx.currentTime + 0.01; tone(hz(77), t, 0.5, 0.07 * vol('fx'), 0.005, all); tone(hz(84), t + 0.07, 0.7, 0.055 * vol('fx'), 0.005, all); },
    /** 게임으로 넘어가기 전에 잦아든다 */
    leave(then) { if (!on()) { then(); return; } left = true; level(0.09); setTimeout(then, 280); },
    get state() { return { live, mode, bar, ctx: ctx?.state, timer }; },
  };
}
