// 오카리나와 피아노 연주. 피아노는 집 안의 스툴에 앉아 친다. 곡은 리듬게임(rhythm.js), '마음 가는 대로 치기'는 숫자 키(Shift 한 옥타브 위).
// 오카리나: 숫자 키 1~8로 불고, 곡을 고르면 다음 음이 빛난다. 박자를 재촉하지 않고, 들은 몽실이들이 모여든다.
import { bus } from './bus.js?v=201';
import { store } from './save.js?v=201';
import { createRhythm, starsOf } from './rhythm.js?v=201';
import { SONGS as PIECES, CAROL_IDS } from './charts.js?v=201';
const KEY = 'fow:song:v1', R = (a, b) => a + Math.random() * (b - a), NAMES = ['도', '레', '미', '파', '솔', '라', '시', '도'];
const HUE = ['#f19a9a', '#f5b783', '#f3d679', '#a9d38b', '#86c9bd', '#8fb9e8', '#b3a3e6', '#eda3cd'];
//  [음, 길이(박)] — '작은 별'과 '환희의 노래'는 저작권이 끝난 옛 가락, '몽글 산책'은 이 게임을 위해 지은 가락
export const tune = (s) => s.trim().split(/\s+/).map((q) => [+q[0], q.endsWith('=') ? 2 : q.endsWith('-') ? 0.5 : 1]);
export const SONGS = {
  walk: { name: '몽글 산책', notes: tune('3 5 6= 5 3 2= 3 5 8= 6 5 5= 6 8 6 5 3 5 6= 5 3 2 3 1 1=') },
  star: { name: '작은 별', notes: tune('1 1 5 5 6 6 5= 4 4 3 3 2 2 1= 5 5 4 4 3 3 2= 5 5 4 4 3 3 2= 1 1 5 5 6 6 5= 4 4 3 3 2 2 1=') },
  joy: { name: '환희의 노래', notes: tune('3 3 4 5 5 4 3 2 1 1 2 3 3 2- 2= 3 3 4 5 5 4 3 2 1 1 2 3 2 1- 1=') },
};
export function createMelody(g) {
  const { player, toast, sound } = g, box = document.getElementById('song'), row = document.getElementById('songNext'), keys = document.getElementById('songKeys'), title = document.getElementById('songName'), help = box.querySelector('small'), HELP = help.innerHTML, S = { played: {} };
  let old = null; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); old = s; for (const k of new Set([...Object.keys(SONGS), ...Object.keys(PIECES), ...CAROL_IDS])) if (s?.played?.[k] > 0) S.played[k] = Math.floor(s.played[k]); } catch (_) { /* 처음부터 */ }
  const pads = NAMES.map((n, i) => { const b = document.createElement('i'), k = document.createElement('b'), s = document.createElement('span'); k.textContent = i + 1; s.textContent = n; b.append(k, s); b.style.setProperty('--c', HUE[i]); keys.append(b); return b; });
  let P = null; // { id, notes, i, x, z, crowd, heard, last, end }
  const dots = (id) => (id ? SONGS[id].notes : null);
  function draw() {
    if (!P) return; const next = P.notes?.[P.i]; pads.forEach((b, i) => b.classList.toggle('next', !!next && next[0] === i + 1));
    row.replaceChildren(...(P.notes ? P.notes.slice(P.i, P.i + 9).map(([n, l], i) => { const d = document.createElement('i'); d.textContent = n; d.style.setProperty('--c', HUE[n - 1]); d.style.width = `${26 + (l - 1) * 16}px`; if (!i) d.className = 'now'; return d; }) : []));
    title.textContent = P.notes ? `🎵 ${SONGS[P.id].name}  ${P.i} / ${P.notes.length}` : '🎵 마음 가는 대로';
  }
  function open(id = null, piano = false) {
    if (P) stop(true); if (piano && !g.atPiano()) return false; if (!piano && !g.count('ocarina')) { toast('제작대에서 오카리나를 만들 수 있어요'); return false; } if (!bus.may('play')) return false; g.busy();
    P = { id, notes: dots(id), i: 0, x: player.x, z: player.z, crowd: new Map(), heard: 0, last: -9, end: 0, at: 0, piano }; help.innerHTML = piano ? '<b>1 ~ 8</b> 치기 · <b>Shift</b> 높은 음 · <b>E</b> 다음 음 · <b>X</b> 그만두기' : HELP; box.classList.add('on'); draw(); return true;
  }
  function stop(quiet) { if (beat.on) { beat.stop(); flush(); } if (!P) return; const M = g.mong(); for (const m of P.crowd.keys()) { m.goal = null; m.stuck = 0; m.bored = P.at + R(3, 9); if (P.heard > 3) M.act(m, 'happy', 1.2); } const piano = P.piano; flush(); P = null; box.classList.remove('on'); if (!quiet) toast(piano ? '피아노에서 손을 뗐어요' : '오카리나를 넣었어요'); }
  function call() { // 소리를 들은 몽실이는 둘레에 반원으로 앉는다
    const M = g.mong(), near = M.all.filter((m) => !P.crowd.has(m) && !M.asleep(m) && g.free(m) && Math.hypot(m.x - player.x, m.z - player.z) < 45).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0]; if (!near || P.crowd.size > 4) return;
    const [da, r] = [[-1.05, 2.5], [1.05, 2.5], [-0.95, 4.5], [0.95, 4.5], [1.5, 3.9]][P.crowd.size], a = g.camYaw() + da; let x = player.x - Math.sin(a) * r, z = player.z - Math.cos(a) * r; if (g.groundAt(x, z) < g.waterY + 0.1) { x = player.x + Math.sin(a) * r; z = player.z + Math.cos(a) * r; } if (g.groundAt(x, z) < g.waterY + 0.1) return; const seat = M.spot({ x, z }); P.crowd.set(near, { x: seat.x, z: seat.z, o: R(0, 6), ok: false }); near.stuck = 0;
  }
  //  분 음은 1초쯤 모아 사이 간격과 함께 보낸다. 듣는 쪽은 그 간격대로 다시 분다
  let tape = [], from = 0, timer = 0, raw = false; const flush = () => { clearTimeout(timer); timer = 0; if (tape.length) bus.event('note', { l: tape, ...(raw ? { i: 2 } : P?.piano ? { i: 1 } : {}) }); tape = []; };
  function pass(n, len, later = 0, key = false) { if (!bus.multi) return; if (raw !== key) { flush(); raw = key; } const t = performance.now(); if (!tape.length) { from = t; timer = setTimeout(flush, 1000); } tape.push([n, Math.min(1500, Math.round(t - from + later)), Math.min(2, Math.max(0.5, len))]); if (tape.length > (key ? 15 : 9)) flush(); }
  function blow(n, high = false) {
    if (!P || n < 1 || n > 8) return false; const want = P.notes?.[P.i], right = want && want[0] === n, len = right ? want[1] : 1, key = P.piano && high ? n + 8 : n; if (P.piano) sound.piano(key, len, right && [1, 3, 5, 8].includes(n)); else sound.ocarina(n, len); pass(key, len); const b = pads[n - 1]; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); P.last = P.at; P.heard += 1; if (!P.piano && P.heard % 4 === 2) call();
    if (P.piano) g.rooms().mark('note'); else { const a = g.camYaw() + (n - 4.5) * 0.12; g.mong().emote('note', player.x - Math.sin(a) * 0.5 + Math.cos(a) * (n - 4.5) * 0.14, player.y + 1.75, player.z - Math.cos(a) * 0.5); }
    if (right) { P.i += 1; if (P.i >= P.notes.length) finish(); } draw(); return true;
  }
  const next = () => (P?.notes?.[P.i] ? blow(P.notes[P.i][0]) : false);
  function finish() {
    const M = g.mong(), id = P.id, fans = [...P.crowd.keys()].filter((m) => Math.hypot(m.x - player.x, m.z - player.z) < 8); S.played[id] = (S.played[id] || 0) + 1; store(KEY, JSON.stringify(S)); g.note('song', 1); P.end = 1.5; P.fans = fans; P.i = 0; if (P.piano) { setTimeout(() => { sound.chime(true); toast(g.rooms().cheer() ? '👏 짝짝짝! 몽실이가 귀 기울여 들었어요' : `👏 ${SONGS[id].name}, 방 안 가득 고운 소리가 퍼졌어요`, 3800); }, 1100); return; }
    setTimeout(() => { sound.chime(true); let made = false; for (const m of fans) { M.emote('heart', ...M.top(m), 4); made = M.warmUp(m, 1) || made; } if (!made) toast(fans.length ? `👏 짝짝짝! 몽실이 ${fans.length}마리가 귀 기울여 들었어요` : `👏 ${SONGS[id].name}, 숲이 조용히 들어 주었어요`, 3800); }, 700);
  }
  /** 연주를 듣는 몽실이의 움직임. 듣는 중이 아니면 null */
  function hearing(m, t, dt, go) {
    const q = P?.crowd.get(m); if (!q || m.react > 0) return null; m.scare = 0; const d = Math.hypot(q.x - m.x, q.z - m.z); if (d > (q.ok ? 0.8 : 0.25) && m.stuck < 1.5) { q.ok = false; go(m, q.x, q.z, 2.4 + d * 0.25, dt); return 'walk'; }
    q.ok = true; m.stuck = 0; m.vx = m.vz = 0; m.moving = false; if (P.at - P.last < 1.4) return Math.sin(t * 3.4 + q.o) > 0.45 ? 'happy' : 'pet'; return 'normal';
  }
  function key(code, high = false) { // 연주 중에 눌린 키. 썼으면 true
    if (beat.on) return true; if (!P) return false; if (/^(Digit|Numpad)[1-8]$/.test(code)) { blow(+code.slice(-1), high); return true; } if (code === 'KeyE') { if (!next() && !P.notes) toast(`1부터 8까지 숫자 키로 ${P.piano ? '쳐요' : '불어요'}`); return true; } if (code === 'KeyX') { stop(); return true; } return false;
  }
  function update(t, dt) {
    if (beat.on) { if (!g.atPiano()) { stop(true); return; } g.busy(); beat.update(); }
    if (!P) return; P.at = t; if (P.piano ? !g.atPiano() : g.away() || Math.hypot(player.x - P.x, player.z - P.z) > 0.5) { stop(true); return; }
    if (P.end && (P.end -= dt) <= 0) { P.end = 0; P.last = t; draw(); }
  }
  //  피아노 리듬게임. 최고 기록과 내려오는 빠르기는 곡 기록과 함께 남긴다
  const save = () => store(KEY, JSON.stringify(S)), beat = createRhythm({ sound, calm: g.calm, locked: g.locked, save, pass: (m, len, later) => pass(m, len, later, true), played: () => g.rooms().mark('note'), left: () => { flush(); toast('피아노에서 손을 뗐어요'); },
    start: (id, level) => { stop(true); if (!g.atPiano() || !bus.may('play')) return; g.busy(); beat.open(id, level); },
    finish: (id, o) => { flush(); S.played[id] = (S.played[id] || 0) + 1; save(); g.note('song', 1); setTimeout(() => { sound.chime(true); if (o.stars) g.rooms().cheer(); }, 500); } });
  beat.load(old); S.best = beat.S.best; Object.defineProperty(S, 'speed', { enumerable: true, get: () => beat.S.speed });
  const pianoMenu = () => ({ title: '🎹 피아노', note: '', opts: [...Object.keys(PIECES).map((k) => { const n = Math.max(0, ...[0, 1, 2].map((i) => starsOf(beat.S.best[`${k}${i}`] || 0))); return ['🎵', PIECES[k].name + (n ? ` ${'★'.repeat(n)}` : S.played[k] ? ' ✓' : ''), () => g.menu(beat.levels(k))]; }), ['🎹', '마음 가는 대로 치기', () => open(null, true)]] });
  const menu = () => ({ title: '🎶 오카리나', note: '', opts: [...Object.keys(SONGS).map((k) => ['🎵', SONGS[k].name + (S.played[k] ? ' ✓' : ''), () => open(k)]), ['🌬️', '마음 가는 대로 불기', () => open()]] });
  return { S, piano: beat, open, stop, blow, next, key, hearing, update, menu, pianoMenu, get on() { return !!P || beat.on; }, get left() { return P?.notes ? P.notes.length - P.i : 0; }, get beat() { return P?.notes?.[Math.max(0, P.i - 1)]?.[1] || 1; }, get ending() { return !!P?.end; }, get crowd() { return P?.crowd.size || 0; } };
}
