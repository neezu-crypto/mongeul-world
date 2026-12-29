// 시그니처 오프닝: 구름 사이로 내려가면 섬이 보이고, 몽실이가 구름을 딛고 폴짝폴짝 뛰어와 제목에 내려앉는다. 그동안 뒤에서 월드를 불러온다.
//  움직임은 모두 CSS의 transform·opacity라서, 게임을 읽느라 바쁠 때도 끊기지 않는다. 처음 한 번은 끝까지, 다음부터는 마지막 장면만 보인다.
const KEY = 'fow:op:v1', FULL = 5.4, JUMP = 3.3, CALM = 1.3, read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
let el = null, until = 0, hush = () => {};
const CLOUD = '<path d="M30 78c-17 0-27-10-27-23 0-14 11-23 25-22C32 15 47 5 64 5c18 0 31 10 36 25 4-2 8-3 13-3 15 0 27 10 27 25 0 16-12 26-29 26z"/>';
const STYLE = `
#op { position: absolute; inset: 0; overflow: hidden; color: #5d3f31; background: linear-gradient(#a9d8f3, #d6ecf7 46%, #fdf1e2 78%); cursor: pointer; --o: 0s; }
#op :not(.dots i) { animation-fill-mode: both !important; animation-delay: calc(var(--d, 0s) - var(--o)) !important; } /* 짧은 꼴(animation:)이 지우지 못하게 */
#op .lay { position: absolute; inset: 0; will-change: transform; animation-name: opRise; animation-duration: var(--t); animation-timing-function: cubic-bezier(.3,.05,.35,1); }
#op .lay svg { position: absolute; fill: #fff; overflow: visible; }
#op .isle { position: absolute; overflow: visible; left: 50%; bottom: -2vh; width: max(100vw, 150vh); margin-left: calc(max(100vw, 150vh) / -2); transform-origin: 50% 100%; will-change: transform; animation: opIsle 2.9s cubic-bezier(.16,.7,.3,1); --d: .25s; }
#op .mid { position: absolute; left: 0; right: 0; top: 43%; text-align: center; }
#op h1 { margin: 0; font-size: min(8.4vw, 13vh, 96px); line-height: 1.15; font-weight: 400; white-space: pre; text-shadow: 0 0 .1em #fffaf0, 0 0 .1em #fffaf0, 0 .05em .12em rgba(255,250,240,.9); }
#op h1 i { display: inline-block; font-style: normal; transform-origin: 50% 90%; will-change: transform; animation: opPuff .62s ease-out; }
#op .run { position: absolute; left: 50%; bottom: 100%; width: min(17vw, 25vh, 186px); margin: 0 0 -.6vh calc(min(17vw, 25vh, 186px) / -2); will-change: transform; animation: opRun 1.38s linear; --d: 1.9s; }
#op .hop { will-change: transform; animation: opHop .46s 3; --d: 1.9s; } #op .run img { display: block; width: 100%; transform-origin: 50% 100%; animation: opLand .5s ease-out; --d: 3.27s; }
#op .step { position: absolute; bottom: 100%; left: 50%; width: 11vw; margin: 0 0 -3.4vw -5.5vw; opacity: 0; fill: #fff; overflow: visible; animation: opStep 1.1s; }
#op .by { margin: .5em 0 0; font-size: min(2.6vw, 21px); animation: opIn .6s; --d: 4.2s; } #op .wait { position: absolute; left: 50%; bottom: 7vh; padding: 7px 20px; border-radius: 999px; background: rgba(255,250,240,.86); transform: translateX(-50%); animation: opIn .5s; --d: ${FULL}s; font-size: 16px; white-space: nowrap; }
#op .wait small { display: block; font-size: 13px; animation: opIn .5s; --d: 22s; position: absolute; top: calc(100% + 6px); left: 50%; transform: translateX(-50%); padding: 3px 14px; border-radius: 999px; background: rgba(255,250,240,.86); }
@keyframes opRise { from { transform: translateY(var(--a)); } to { transform: translateY(var(--b)); } }
@keyframes opIsle { from { transform: translateY(70%) scale(.8); } to { transform: none; } }
@keyframes opRun { from { transform: translateX(-58vw); } to { transform: none; } }
@keyframes opHop { 0% { transform: translateY(0); animation-timing-function: cubic-bezier(.2,.6,.45,1); } 48% { transform: translateY(-17vh); animation-timing-function: cubic-bezier(.55,0,.8,.45); } 100% { transform: translateY(0); } }
@keyframes opLand { 0% { transform: scale(1); } 25% { transform: scale(1.16, .8); } 58% { transform: scale(.95, 1.07); } 100% { transform: scale(1); } }
@keyframes opPuff { 0% { transform: translateY(.35em) scale(.2); opacity: 0; } 30% { opacity: 1; } 52% { transform: translateY(-.12em) scale(1.17, 1.1); } 76% { transform: translateY(.02em) scale(.96, .98); } 100% { transform: none; opacity: 1; } }
@keyframes opStep { 0% { transform: scale(.4, .3); opacity: 0; } 18% { transform: scale(1.1, .82); opacity: .95; } 40% { transform: scale(1); opacity: .9; } 100% { transform: scale(1.25) translateY(8%); opacity: 0; } }
@keyframes opIn { from { opacity: 0; } to { opacity: 1; } }
#op.calm * { animation: none; } #op.calm .step { display: none; } #op.calm .lay { transform: translateY(var(--b)); } #op.calm .wait small { animation: opIn .5s; }`;
const cloud = (x, y, w, o = 1) => `<svg viewBox="0 0 143 82" style="left:${x}vw;top:${y}vh;width:${w}vw;opacity:${o}">${CLOUD}</svg>`;
const tree = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0v-16h6V0z" fill="#8b5b40"/><circle cx="0" cy="-28" r="16" fill="${c}"/><circle cx="-10" cy="-20" r="10" fill="${c}"/><circle cx="10" cy="-20" r="10" fill="${c}"/></g>`;
const ISLE = `<svg class="isle" viewBox="0 0 1200 420" aria-hidden="true"><path d="M-400 268H4V424H-400zM1196 268h404v156h-404z" fill="#8fcfe0"/><path d="M-400 372H4v52h-404zM1196 372h404v52h-404z" fill="#7cc3d8"/><path d="M0 268q60-14 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0V420H0z" fill="#8fcfe0"/><path d="M130 312C210 214 330 236 420 196c90-40 150-34 236 8 70 34 140-6 226 18 90 26 150 50 196 92-60 40-240 52-480 52S180 352 130 312z" fill="#f3e2b8"/><path d="M172 296c80-78 180-52 262-90 90-42 134-30 214 8 76 36 146-4 226 18 72 20 126 36 164 66-70 32-240 40-440 40S220 330 172 296z" fill="#a9d18e"/><path d="M430 208c86-40 134-28 212 10 40 20 84 18 122 10-70 60-150 66-218 34-52-24-84-26-116-54z" fill="#bcdda0"/>
<path d="M318 330c70-34 110-22 170-52s120-22 190-4" fill="none" stroke="#f6e8c6" stroke-width="13" stroke-linecap="round"/>${tree(300, 268, 1.25, '#8fc07c')}${tree(352, 254, 1.5, '#f6b9c6')}${tree(398, 244, 1.1, '#9ccb86')}${tree(700, 246, 1.4, '#f0b27a')}${tree(748, 254, 1.15, '#8fc07c')}${tree(954, 284, 1.2, '#8fc07c')}${tree(996, 296, .95, '#f6b9c6')}
<g transform="translate(866 262)"><path d="M-17 0l5-92h24l5 92z" fill="#fffaf0"/><path d="M-15.400-30h30.800l-1.200-20h-28.400zM-13.200-70h26.400l-.8-14h-24.800z" fill="#e8937c"/><path d="M-16-92h32v-5h-32z" fill="#8b5b40"/><path d="M-10-97h20v-17h-20z" fill="#ffe9a8"/><path d="M-14-114L0-130l14 16z" fill="#e8937c"/></g>
<g transform="translate(560 262)"><path d="M-30 0v-32h60V0z" fill="#fff3d9"/><path d="M-38-30L0-60l38 30z" fill="#e58f86"/><path d="M-7 0v-18a7 7 0 0114 0V0z" fill="#8b5b40"/><circle cx="19" cy="-17" r="5.500" fill="#ffe08a"/></g><path d="M0 372q50-12 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V420H0z" fill="#7cc3d8"/></svg>`;

/** 짧은 가락: 딛을 때마다 한 음씩 오르고, 내려앉으면 오르골이 다섯째 음까지 맺는다 */
function melody(skip) {
  const s = read('fow:settings:v1') || {}, v = (k) => { const n = Number(s[k] ?? 100); return Number.isFinite(n) ? (Math.max(0, Math.min(100, n)) / 100) ** 2 : 1; }, AC = window.AudioContext || window.webkitAudioContext; if (!AC || Number(read('fow:sound:v1')) === 2 || v('all') * v('music') <= 0) return;
  let c; try { c = new AC(); } catch (_) { return; } const kill = () => { if (c.state !== 'closed') c.close().catch(() => {}); };
  const play = () => {
    const t0 = c.currentTime + 0.03 - skip, out = c.createGain(), echo = c.createDelay(1), back = c.createGain(), hz = (m) => 440 * 2 ** ((m - 69) / 12); out.gain.value = 0.8 * v('all') * v('music'); out.connect(c.destination); echo.delayTime.value = 0.24; back.gain.value = 0.26; echo.connect(back); back.connect(echo); echo.connect(out);
    const bell = (m, at, g, long = 1.7) => { if (at < skip - 0.01) return; for (const [k, a, d] of [[1, 1, long], [2.01, 0.24, long * 0.5], [3.98, 0.1, 0.25]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = hz(m) * k; e.gain.setValueAtTime(0, t0 + at); e.gain.linearRampToValueAtTime(g * a, t0 + at + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d); o.connect(e); e.connect(out); e.connect(echo); o.start(t0 + at); o.stop(t0 + at + d + 0.05); } };
    bell(72, 2.36, 0.15, 0.9); bell(76, 2.82, 0.16, 0.9); bell(79, 3.3, 0.2); bell(84, 3.62, 0.18); bell(81, 3.94, 0.16); bell(83, 4.26, 0.15); bell(84, 4.72, 0.2, 2.4); for (const m of [48, 60, 64, 67]) bell(m, 4.72, 0.06, 2.6); for (const m of [53, 57]) bell(m, 3.94, 0.05, 1.2);
    if (!skip) { const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0), f = c.createBiquadFilter(), g = c.createGain(); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1; n.buffer = b; f.type = 'bandpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(900, t0); f.frequency.linearRampToValueAtTime(320, t0 + 2.6); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.7); g.gain.linearRampToValueAtTime(0, t0 + 2.8); n.connect(f); f.connect(g); g.connect(out); n.start(t0); }
    hush = () => { out.gain.setTargetAtTime(0, c.currentTime, 0.12); setTimeout(kill, 700); }; setTimeout(kill, (8.2 - skip) * 1000);
  };
  if (c.state === 'running') play(); else { const by = performance.now(); Promise.race([c.resume().then(() => true), new Promise((r) => setTimeout(r, 250))]).then((ok) => { if (ok && performance.now() - by < 300) play(); else kill(); }).catch(kill); } // 소리가 막혀 있으면 조용히 지나간다
}
/** 아무 키나 누르면 마지막 모습으로 건너뛴다. 월드가 아직이면 그 모습으로 기다린다 */
function skip(e) { if (!el || performance.now() >= until) { off(); return; } if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey || e.key === 'F5' || e.key === 'F12' || e.key === 'Tab')) return; e.preventDefault(); e.stopImmediatePropagation(); until = 0; el.style.setProperty('--o', `${FULL}s`); hush(); off(); }
const off = () => { for (const k of ['keydown', 'pointerdown']) removeEventListener(k, skip, true); };
/** 오프닝을 켠다. 첫 장면이 화면에 나온 뒤에 풀리므로, 그때부터 게임을 불러오면 된다 */
export function begin(box) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = !!read(KEY), from = seen ? JUMP : 0, title = '느릿느릿 몽글월드'; try { localStorage.setItem(KEY, '1'); } catch (_) { /* 다음에도 처음처럼 */ }
  const css = document.createElement('style'); css.textContent = STYLE; el = document.createElement('div'); el.id = 'op'; if (calm) el.className = 'calm'; el.style.setProperty('--o', `${from}s`);
  el.innerHTML = `<div class="lay" style="--t:3.6s;--a:34vh;--b:-16vh">${cloud(6, 20, 17, .75)}${cloud(38, 34, 13, .7)}${cloud(72, 16, 19, .75)}${cloud(88, 48, 12, .6)}</div>${ISLE}<div class="lay" style="--t:3s;--a:20vh;--b:-128vh">${cloud(-6, 30, 38, .95)}${cloud(34, 62, 34, .95)}${cloud(66, 26, 42, .95)}${cloud(12, 96, 30, .9)}${cloud(78, 92, 30, .9)}</div><div class="lay" style="--t:2.3s;--a:0vh;--b:-230vh">${cloud(-22, 34, 74)}${cloud(40, 58, 78)}${cloud(8, 112, 66)}</div>
    <div class="mid"><svg class="step" viewBox="0 0 143 82" style="margin-left:-44.200vw;--d:2.300s">${CLOUD}</svg><svg class="step" viewBox="0 0 143 82" style="margin-left:-24.800vw;--d:2.760s">${CLOUD}</svg><div class="run"><div class="hop"><img src="vendor/mongsil.svg#svgView(viewBox(80,20,1250,1075))" alt=""></div></div><h1 aria-label="${title}">${[...title].map((c, i) => (c === ' ' ? ' ' : `<i aria-hidden="true" style="--d:${(3.24 + Math.abs(i - 4) * 0.075).toFixed(3)}s">${c}</i>`)).join('')}</h1><p class="by">오목지면시그</p></div>
    <div class="wait">몽글몽글 준비하고 있어요<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><small>조금 오래 걸리고 있어요. 계속 이 화면이면 새로 고쳐 주세요.</small></div>`;
  box.append(css, el); for (const k of ['keydown', 'pointerdown']) addEventListener(k, skip, true); until = performance.now() + (calm ? CALM : FULL - from) * 1000;
  if (!calm) melody(from); return new Promise((r) => { const go = () => r(); requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 200); });
}
/** 게임이 다 준비되어도 이때까지는 기다린다 */
export const busy = () => !!el && performance.now() < until;
/** 불러오지 못했을 때 걷어 낸다 */
export function clear() { off(); hush(); el?.remove(); el = null; until = 0; }
