// 피아노 7키 리듬게임: 음표가 내려와 줄에 닿을 때 S D F 스페이스 J K L을 친다. 맞게 치면 그 음이 피아노로 나고, 왼손 반주는 저절로 난다.
//  시간은 프레임이 아니라 지난 시간으로 잰다. 누른 때도 화면이 그려진 때가 아니라 키가 눌린 때로 판정해서 주사율이 달라도 같다. 놓쳐도 끝나지 않는다.
import { SONGS, CAROL_IDS, LEVELS, LANES, build } from './charts.js?v=197';
const CODES = [['KeyS', 'Digit1'], ['KeyD', 'Digit2'], ['KeyF', 'Digit3'], ['Space', 'Digit4'], ['KeyJ', 'Digit5'], ['KeyK', 'Digit6'], ['KeyL', 'Digit7']], CAPS = ['S', 'D', 'F', '␣', 'J', 'K', 'L'];
const HUE = ['#f19a9a', '#f5b783', '#f3d679', '#a9d38b', '#86c9bd', '#8fb9e8', '#b3a3e6'], INK = '#6b4030', FONT = '"Gowun Dodum", "Apple SD Gothic Neo", sans-serif';
const JUDGE = [['완벽!', 1, '#d98a2b'], ['좋아요', 0.7, '#4f9a6b'], ['괜찮아요', 0.4, '#5b86c0'], ['놓쳤어요', 0, '#a08a80']], WINDOW = [[0.075, 0.14, 0.2], [0.055, 0.11, 0.16], [0.045, 0.09, 0.135]];
const FULL = 1000000, LEAD = 2.4, BACK = 1.6, AHEAD = 0.1, TAIL = 0.12, STARS = [0.5, 0.75, 0.92];
export const laneOf = (code) => CODES.findIndex((q) => q.includes(code));
export const starsOf = (score) => STARS.filter((k) => score >= k * FULL).length;
export function createRhythm(g) {
  const { sound } = g, box = document.getElementById('keys7'), cv = document.getElementById('beatCv'), c = cv.getContext('2d'), CALM = g.calm, S = { best: {}, speed: 1 };
  let G = null, W = 0, H = 0;
  const now = () => performance.now(), posAt = (ms) => (G.paused === null ? (ms - G.zero) / 1000 : G.paused);
  function open(id, level) {
    stop(); const chart = build(id, level); G = { id, level, chart, win: WINDOW[level], notes: chart.notes.map((n) => ({ ...n, got: -1, held: 0 })), zero: now() + LEAD * 1000, paused: null, ai: 0, combo: 0, top: 0, sum: 0, count: [0, 0, 0, 0], down: Array(LANES).fill(null), flash: Array(LANES).fill(-9), rings: [], say: null, over: null, from: 0, total: chart.notes.reduce((a, n) => a + 1 + (n.hold ? 0.5 : 0), 0) };
    sound.ready('piano'); sound.solo(true); size(); box.classList.add('on'); draw(); return true;
  }
  function stop() { if (!G) return; G = null; sound.solo(false); box.classList.remove('on'); }
  function pause() { if (!G || G.over || G.paused !== null) return; G.paused = posAt(now()); for (let i = 0; i < LANES; i += 1) lift(i, G.paused); }
  function resume() { if (G?.paused === undefined || G.paused === null) return; G.zero = now() - (G.paused - BACK) * 1000; G.paused = null; } // 조금 앞에서부터 다시 내려온다
  const score = () => Math.round(G.sum / G.total * FULL);
  function judge(n, k, at) { n.got = k; G.count[k] += 1; G.sum += JUDGE[k][1]; G.combo = k < 3 ? G.combo + 1 : 0; G.top = Math.max(G.top, G.combo); G.say = { k, at: now() }; if (k < 3) G.rings.push({ lane: n.lane, at: now(), k }); void at; }
  function hit(lane, at) {
    G.flash[lane] = now(); if (G.down[lane]) return; let best = null; for (let i = G.from; i < G.notes.length; i += 1) { const n = G.notes[i]; if (n.t > at + G.win[2]) break; if (n.lane === lane && n.got < 0 && at - n.t <= G.win[2]) { best = n; break; } }
    if (!best) return; const d = Math.abs(best.t - at), k = d <= G.win[0] ? 0 : d <= G.win[1] ? 1 : 2; judge(best, k, at); sound.key(best.m, 1, 1 + best.hold); g.pass(best.m, 1 + best.hold, 0); g.played(); if (best.hold) { best.live = true; G.down[lane] = best; }
  }
  function lift(lane, at) { const n = G.down[lane]; if (!n) return; G.down[lane] = null; n.live = false; const k = Math.max(0, Math.min(1, (at - n.t) / Math.max(0.1, n.hold - TAIL))); n.held = k; G.sum += 0.5 * JUDGE[n.got][1] * k; }
  function finish() { const s = score(), key = `${G.id}${G.level}`, old = S.best[key] || 0; G.over = { score: s, stars: starsOf(s), full: !G.count[3], best: s > old, old, at: now() }; if (s > old) S.best[key] = s; g.finish(G.id, G.over); }
  function update() {
    if (!G) return; if (!g.locked()) pause(); else if (G.paused !== null) resume();
    if (G.paused === null && !G.over) { const at = posAt(now()); for (const A = G.chart.auto; G.ai < A.length && A[G.ai].t <= at + AHEAD; G.ai += 1) { const a = A[G.ai], wait = Math.max(0, a.t - at); if (at - a.t < 0.2) { sound.key(a.m, a.k, 1, wait); g.pass(a.m, 0.5, wait * 1000); } }
      for (let i = G.from; i < G.notes.length && G.notes[i].t < at - G.win[2]; i += 1) if (G.notes[i].got < 0) judge(G.notes[i], 3, at); while (G.from < G.notes.length && G.notes[G.from].got >= 0 && G.notes[G.from].t + G.notes[G.from].hold < at - 1) G.from += 1;
      for (let i = 0; i < LANES; i += 1) { const n = G.down[i]; if (n && at >= n.t + n.hold) lift(i, at); } if (at > G.chart.end) finish(); }
    draw();
  }
  function pace(d) { S.speed = Math.max(0.6, Math.min(2, Math.round((S.speed + d) * 10) / 10)); g.save(); }
  /** 눌린 키. 연주 중이면 Esc와 브라우저 단축키만 빼고 모두 여기서 끝난다(걷기 키로 자리에서 일어나지 않게) */
  function key(e) {
    if (!G || e.code === 'Escape' || e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.code)) return false; if (G.paused !== null) return false; if (e.repeat) return true;
    if (e.code === 'KeyX') { stop(); g.left(); return true; } if (G.over) { if (e.code === 'KeyE' && now() - G.over.at > 700) open(G.id, G.level); return true; }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { pace(e.code === 'ArrowUp' ? 0.1 : -0.1); return true; } const lane = laneOf(e.code); if (lane >= 0) { const late = now() - e.timeStamp; hit(lane, posAt(late >= 0 && late < 120 ? e.timeStamp : now())); } return true;
  }
  function up(e) { const lane = laneOf(e.code); if (G && !G.over && lane >= 0) { const late = now() - e.timeStamp; lift(lane, posAt(late >= 0 && late < 120 ? e.timeStamp : now())); } }
  // ── 그리기
  function size() { const dpr = Math.min(2, window.devicePixelRatio || 1); W = 448; H = Math.max(300, Math.min(600, window.innerHeight - 96)); cv.style.width = `${W}px`; cv.style.height = `${H}px`; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const LX = 14, LW = 60, TOP = 46, text = (s, x, y, px, color, a = 'center') => { c.font = `${px}px ${FONT}`; c.fillStyle = color; c.textAlign = a; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const slab = (x, y, w, h, r, fill, line = INK, lw = 2.2) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2)); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = lw; c.strokeStyle = line; c.stroke(); } };
  function draw() {
    if (!G) return; const t = now(), at = posAt(t), LINE = H - 74, fall = (LINE - TOP) / (1.9 / S.speed), y = (q) => LINE - (q - at) * fall; c.clearRect(0, 0, W, H); if (G.over) { result(); return; }
    text(`🎹 ${G.chart.name} · ${LEVELS[G.level]}`, LX + 2, 23, 15, INK, 'left'); text(score().toLocaleString('ko-KR'), W - LX - 2, 23, 18, INK, 'right');
    c.save(); c.beginPath(); c.rect(0, TOP, W, H - TOP); c.clip();
    for (let i = 0; i < LANES; i += 1) { const x = LX + i * LW, on = Math.max(0, 1 - (t - G.flash[i]) / 180, G.down[i] ? 0.8 : 0); c.fillStyle = i % 2 ? 'rgba(107,64,48,.07)' : 'rgba(107,64,48,.03)'; c.fillRect(x, TOP, LW, LINE - TOP); if (on > 0) { c.globalAlpha = on * 0.4; c.fillStyle = HUE[i]; c.fillRect(x, TOP, LW, LINE - TOP); c.globalAlpha = 1; } }
    c.fillStyle = 'rgba(107,64,48,.8)'; c.fillRect(LX, LINE - 2, LW * LANES, 4);
    for (let i = G.from; i < G.notes.length; i += 1) {
      const n = G.notes[i], yy = y(n.t); if (yy < TOP - 20) break; const tail = n.hold ? y(n.t + n.hold) : yy; if (n.got >= 0 && n.got < 3 && !n.live) continue; if (tail > H) continue; const x = LX + n.lane * LW + 5, w = LW - 10; c.globalAlpha = n.got === 3 ? 0.25 : 1;
      if (n.hold) { const from = n.live ? LINE : yy; if (from > tail) slab(x + 11, tail, w - 22, from - tail, 9, HUE[n.lane], INK, 1.6); } slab(x, (n.live ? LINE : yy) - 10, w, 20, 10, HUE[n.lane]); c.globalAlpha = 1;
    }
    c.restore();
    for (let i = 0; i < LANES; i += 1) { const x = LX + i * LW, hold = !!G.down[i] || t - G.flash[i] < 90; slab(x + 3, LINE + 12 + (hold ? 4 : 0), LW - 6, 48, 12, hold ? HUE[i] : '#fffaf1'); text(i === 3 ? '스페이스' : CAPS[i], x + LW / 2, LINE + 37 + (hold ? 4 : 0), i === 3 ? 12 : 19, INK); }
    G.rings = G.rings.filter((r) => t - r.at < 320); for (const r of G.rings) { const k = (t - r.at) / 320; c.globalAlpha = 1 - k; c.lineWidth = 4; c.strokeStyle = HUE[r.lane]; c.beginPath(); c.arc(LX + (r.lane + 0.5) * LW, LINE, CALM ? 26 : 16 + k * 26, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (G.combo > 2) { text(String(G.combo), W / 2, TOP + 66, 40, 'rgba(107,64,48,.5)'); text('콤보', W / 2, TOP + 96, 13, 'rgba(107,64,48,.55)'); }
    if (G.say && t - G.say.at < 650) { const q = JUDGE[G.say.k], k = (t - G.say.at) / 650; c.globalAlpha = Math.min(1, (1 - k) * 2); c.lineJoin = 'round'; c.font = `24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#fffaf1'; const yy = LINE - 62 - (CALM ? 0 : (1 - (1 - k) ** 2) * 8); c.strokeText(q[0], W / 2, yy); c.fillStyle = q[2]; c.fillText(q[0], W / 2, yy); c.globalAlpha = 1; }
    if (G.paused !== null) { c.fillStyle = 'rgba(255,250,241,.82)'; c.fillRect(LX, TOP, LW * LANES, LINE - TOP); text('잠시 쉬는 중', W / 2, H / 2 - 16, 22, INK); text('화면을 누르면 이어서 쳐요', W / 2, H / 2 + 16, 15, INK); }
    else if (at < -0.2 && !G.ai) { const n = Math.ceil(-at / 0.8); text(n > 2 ? '준비' : String(n), W / 2, H / 2 - 20, 44, INK); }
  }
  function result() {
    const o = G.over, x = W / 2, y0 = Math.max(70, H / 2 - 170); text(`${G.chart.name} · ${LEVELS[G.level]}`, x, y0, 20, INK); for (let i = 0; i < 3; i += 1) text('★', x + (i - 1) * 58, y0 + 58, 50, i < o.stars ? '#eeb63f' : 'rgba(107,64,48,.18)');
    text(o.score.toLocaleString('ko-KR'), x, y0 + 122, 38, INK); text(o.best ? (o.old ? '🌸 새로운 최고 기록!' : '🌸 첫 기록이에요') : `최고 ${o.old.toLocaleString('ko-KR')}`, x, y0 + 156, 15, INK);
    JUDGE.forEach((q, i) => { const X = x + (i - 1.5) * 96; text(q[0].replace('!', ''), X, y0 + 200, 14, q[2]); text(String(G.count[i]), X, y0 + 224, 20, INK); }); text(o.full ? `한 음도 놓치지 않았어요 · ${G.top} 콤보` : `가장 긴 콤보 ${G.top}`, x, y0 + 264, 15, INK); text('E 다시 치기  ·  X 그만두기', x, y0 + 306, 15, INK);
  }
  window.addEventListener('resize', () => { if (G) { size(); draw(); } });
  window.addEventListener('keydown', (e) => { if (key(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); window.addEventListener('keyup', up);
  const levels = (id) => ({ title: `🎹 ${SONGS[id].name}`, note: '', opts: LEVELS.map((n, i) => { const b = S.best[`${id}${i}`]; return ['🌱🌷🌳'.match(/./gu)[i], b ? `${n} ${'★'.repeat(starsOf(b)) || '·'} ${b.toLocaleString('ko-KR')}` : n, () => { g.start(id, i); }]; }) });
  const load = (s) => { for (const id of new Set([...Object.keys(SONGS), ...CAROL_IDS])) LEVELS.forEach((_, i) => { const v = s?.best?.[`${id}${i}`]; if (v > 0 && v <= FULL) S.best[`${id}${i}`] = Math.floor(v); }); if (s?.speed >= 0.6 && s.speed <= 2) S.speed = +s.speed; };
  return { S, open, stop, update, levels, load, get on() { return !!G; }, get at() { return G ? posAt(now()) : 0; }, get game() { return G; } };
}
