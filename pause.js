// Esc 메뉴: 게임 설정, 단축키, 기록. 설정은 이 브라우저에만 저장한다.
import { LOCAL, SERVER } from './where.js?v=218';
import { MULTI } from './save.js?v=218';
const KEY = 'fow:settings:v1';
const BASE = { all: 100, music: 100, fx: 100, sens: 100, invert: false, fov: 68, quality: 2, hud: true, cast: false, seat: false, bump: true };
const RANGE = { all: [0, 100], music: [0, 100], fx: [0, 100], sens: [30, 250], fov: [50, 90], quality: [0, 2] };
function load() {
  const s = { ...BASE }; try { const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; for (const k in BASE) if (typeof o[k] === typeof BASE[k] && (typeof o[k] === 'boolean' || (Number.isFinite(o[k]) && o[k] >= RANGE[k][0] && o[k] <= RANGE[k][1]))) s[k] = o[k]; } catch (_) { /* 기본값으로 */ }
  s.quality = Math.round(s.quality); return s;
}
export const settings = load();
const KEYS = [
  ['움직이기', ['WASD', '걷기'], ['Shift', '누르고 있으면 달리기'], ['Space', '폴짝 · 벽에서 한 번 더 누르면 벽 차기'], ['앞으로 + Space', '짚고 넘기 · 매달려 오르기'], ['마우스', '둘러보기']],
  ['하기', ['E · 클릭', '바라보는 것과 상호작용'], ['X · 오른쪽 클릭', '하던 일 그만두기'], ['휠 · 방향키', '할 일이 여럿일 때 고르기'], ['C', '바로 앉기 · 일어나기'], ['T', '바로 텐트 치기']],
  ['창 열기', ['B', '가방'], ['J', '수집 도감'], ['M', '전체 지도(휠 확대·끌기·U 표시 끄기)'], ['L', '산책 일기'], ['Esc', '메뉴'], ['H', '메뉴의 단축키']],
  ['화면과 소리', ['V', '1인칭 · 3인칭'], ['휠', '3인칭 거리'], ['F', '전체화면'], ['O', '소리 바꾸기'], ['N', '꾹 누르면 시간 흐름'], ['P', '자동 산책']],
  ['요리할 때', ['E', '재료 넣기 · 휘젓기 · 먹기'], ['Q', '마지막 재료 빼기'], ['R', '요리 시작'], ['X', '바로 완성']],
  ['나무와 만들기', ['E', '고리가 겹칠 때 눌러 나무 베기'], ['E', '놓을 자리 정하기 · 톱질·망치질 돕기'], ['E', '그네에서 뒤로 갔을 때 발 구르기'], ['X', '그만두기 · 바로 완성']],
  ['흙길 내기', ['E', '빈 땅에서 흙길 내기 고르기 · 마치기'], ['WASD', '걷는 대로 길 내기'], ['R', '내기 · 지우기 바꾸기'], ['X', '이번에 바꾼 길 되돌리기']],
  ['집짓기', ['E', '자리 정하기 · 재료 넣기 · 들어가기'], ['R', '집·가구 돌리기'], ['X', '그만두기']],
  ['오카리나', ['1 ~ 8', '도부터 높은 도까지'], ['E', '곡의 다음 음 불기'], ['X · 걷기', '그만두기']],
  ['물수제비', ['E', '초록 자리에 왔을 때 던지기'], ['X', '그만두기']],
  ['사진 찍기', ['K', '사진기 꺼내기 · 넣기'], ['E · 클릭', '찰칵'], ['휠', '당겨 보기']],
  ['함께하기', ['G', '손 인사'], ['Esc', '‘함께’에서 사람 숨기기 · 신고'], ['1 · 2', '배 옆자리 부탁에 답하기'], ['Y', '관리 창(스트리머·관리자)']],
  ['가방에서', ['방향키', '칸 옮기기'], ['Q', '1개 버리기'], ['X', '모두 버리기'], ['R', '정리']],
];

/** g: { $, sound, apply(settings), view:{get,set,locked}, fullscreen, auto, resume } */
export function createPause(g) {
  const { $ } = g, el = $('pause'), body = $('pauseSet'), rows = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) { /* 이번 판에만 */ } };
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  function row(label, ctl, id) { const r = make('div', 'setRow'), t = make('span', '', label); t.id = `set-${id}`; ctl.setAttribute('aria-labelledby', t.id); r.append(t, ctl); body.append(r); }
  const head = (t) => body.append(make('h2', '', t));
  //  출처를 꼭 적어야 하는 음악
  function credit() { const p = make('p', 'fine', '해상전투 음악 '), link = (t, href) => { const l = make('a', '', t); l.href = href; l.target = '_blank'; l.rel = 'noopener'; return l; }; p.append(link('“Run Amok” Kevin MacLeod', 'https://incompetech.com'), ' · ', link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'), ' · 길이와 크기를 다듬었어요'); body.append(p); }
  function slider(k, label, unit, min = RANGE[k][0], max = RANGE[k][1], step = 5) {
    const box = make('span', 'slide'), i = make('input'), o = make('output'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.setAttribute('aria-labelledby', `set-${k}`); box.append(i, o);
    i.addEventListener('input', () => { settings[k] = Number(i.value); show(); g.apply(settings); }); i.addEventListener('change', save);
    const show = () => { i.value = settings[k]; o.textContent = `${settings[k]}${unit}`; i.setAttribute('aria-valuetext', o.textContent); i.style.setProperty('--p', `${(settings[k] - min) / (max - min) * 100}%`); }; rows.push(show); row(label, box, k); box.removeAttribute('aria-labelledby');
  }
  function toggle(id, label, get, set) { const b = make('button', 'switch'); b.type = 'button'; b.setAttribute('role', 'switch'); b.append(make('i')); b.addEventListener('click', () => { set(!get()); refresh(); }); rows.push(() => b.setAttribute('aria-checked', String(!!get()))); row(label, b, id); }
  function choice(id, label, names, get, set, off = () => false) {
    const box = make('span', 'choice'); box.setAttribute('role', 'group'); const bs = names.map((n, i) => { const b = make('button', '', n); b.type = 'button'; b.addEventListener('click', () => { set(i); refresh(); }); box.append(b); return b; });
    rows.push(() => bs.forEach((b, i) => { b.setAttribute('aria-pressed', String(get() === i)); b.disabled = off(); })); row(label, box, id);
  }
  const flip = (k) => [() => settings[k], (v) => { settings[k] = v; save(); g.apply(settings); }];
  head('소리');
  choice('mode', '들을 소리', ['자연 + 음악', '자연만', '끄기'], () => g.sound.getMode(), (i) => g.sound.setMode(i));
  slider('all', '전체 크기', '%'); slider('music', '음악 크기', '%'); slider('fx', '자연 · 효과음 크기', '%'); credit();
  head('조작');
  slider('sens', '마우스 속도', '%', 30, 250, 10); toggle('invert', '마우스 위아래 반대로', ...flip('invert')); toggle('bump', '부딪히면 밀려나기 (다른 사람 · 탈것)', ...flip('bump'));
  head('화면');
  choice('view', '시점', ['3인칭', '1인칭'], () => (g.view.get() === 'third' ? 0 : 1), (i) => g.view.set(i ? 'first' : 'third'), () => g.view.locked());
  slider('fov', '시야 넓이', '°', 50, 90, 1);
  choice('quality', '화질', ['가볍게', '보통', '선명하게'], ...flip('quality'));
  toggle('hud', '시간 · 조작 안내 보이기', ...flip('hud'));
  toggle('full', '전체화면', () => !!document.fullscreenElement, () => g.fullscreen());
  if (g.pals) { head('방송 · 함께하기'); toggle('cast', '방송 모드 (다른 사람 이름 가리기)', ...flip('cast')); toggle('seat', '나무배 옆자리는 허락한 사람만', () => settings.cast || settings.seat, (v) => { if (settings.cast) { g.note('방송 모드에서는 늘 허락받고 태워요'); return; } flip('seat')[1](v); }); }
  const back = make('button', 'bagBtn', '기본값으로 되돌리기'); back.type = 'button'; back.addEventListener('click', () => { Object.assign(settings, { ...BASE, cast: settings.cast, seat: settings.seat }); g.sound.setMode(0); if (!g.view.locked()) g.view.set('third'); save(); g.apply(settings); refresh(); }); const bp = make('p'); bp.append(back); body.append(bp);
  document.addEventListener('fullscreenchange', () => refresh());

  for (const [title, ...list] of KEYS) { const s = make('section'); s.append(make('h2', '', title)); for (const [k, t] of list) { const r = make('div', 'keyRow'), c = make('span'); k.split(' · ').forEach((q, i) => { if (i) c.append(' '); c.append(make('kbd', '', q)); }); r.append(c, make('span', '', t)); s.append(r); } $('pauseKeys').append(s); }

  //  함께: 거리 두기와 신고. 까닭은 고르기만 하고 글은 받지 않는다
  let ask = -1; const pals = $('pausePals'); if (g.pals) $('pausePalsTab').hidden = false;
  function people() {
    if (!g.pals) return; const L = g.pals.list(), at = document.activeElement, keep = pals.contains(at) ? at.dataset.k : '', btn = (k, text, fn, on) => { const b = make('button', 'bagBtn', text); b.type = 'button'; b.dataset.k = k; if (on !== undefined) b.setAttribute('aria-expanded', String(on)); b.addEventListener('click', fn); return b; }, out = [];
    out.push(make('p', 'fine', '숨기면 내 화면에서만 사라져요. 상대에게는 알려지지 않고, 다음에 만나도 이어져요.'));
    if (!L.length) out.push(make('p', '', '지금은 함께 있는 사람이 없어요'));
    for (const q of L) {
      const r = make('div', 'setRow palRow'), n = make('span', '', `${q.icon} ${q.name}${q.far ? ' · 숨김' : ''}`), c = make('span', 'choice'); c.append(btn(`f${q.id}`, q.far ? '다시 보기' : '숨기기', () => g.pals.far(q.id, !q.far)), btn(`r${q.id}`, '신고', () => { ask = ask === q.id ? -1 : q.id; people(); }, ask === q.id)); if (g.pals.boss()) c.append(btn(`p${q.id}`, '권한', () => g.pals.perms(q.id))); r.append(n, c); out.push(r);
      if (ask === q.id) { const w = make('div', 'palWhy'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', '신고하는 까닭'); for (const [k, [icon, text]] of Object.entries(g.pals.why())) w.append(btn(`w${k}`, `${icon} ${text}`, () => { g.pals.report(q.id, k); ask = -1; people(); })); out.push(w); }
    }
    pals.replaceChildren(...out); if (keep) (pals.querySelector(`[data-k="${keep}"]`) || $('pauseGo')).focus({ preventScroll: true });
  }
  const tabs = [...el.querySelectorAll('[role=tab]')];
  function tab(i, focus) { tabs.forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = i !== j; }); $('pauseBody').scrollTop = 0; if (focus) tabs[i].focus(); }
  tabs.forEach((b, i) => { b.addEventListener('click', () => tab(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.code]; if (d) { e.preventDefault(); tab((i + d + tabs.length) % tabs.length, true); } }); });
  // 함께하기와 혼자 하기를 오간다. 이 Mac에서 혼자 하기만 여는 서버(8801)에는 함께할 곳이 없으므로 단추를 숨긴다
  const swap = $('pauseMulti'), go = (multi) => { location.href = new URL(multi ? './?multi=1' : './?solo=1', location.href).href; };
  swap.hidden = !MULTI && (LOCAL || !SERVER); swap.textContent = MULTI ? '혼자 하기' : '함께하기'; swap.addEventListener('click', () => go(!MULTI)); $('netSolo').addEventListener('click', () => go(false));
  $('pauseHome').addEventListener('click', () => { location.href = new URL('./', location.href).href; }); $('pauseFilm').addEventListener('click', () => { location.href = new URL('./?film=1', location.href).href; }); $('pauseGo').addEventListener('click', () => g.resume()); $('pauseAuto').addEventListener('click', () => g.auto.toggle());
  el.addEventListener('click', (e) => { if (e.target === el) g.resume(); });
  function refresh() { rows.forEach((f) => f()); people(); $('pauseAuto').textContent = g.auto.on() ? '자동 산책 끄기' : '자동 산책'; }
  let openAt = 0; tab(0);
  return {
    tab, refresh, people,
    show(on) { if (on === el.classList.contains('on')) return; el.classList.toggle('on', on); if (on) { openAt = performance.now(); refresh(); $('pauseGo').focus({ preventScroll: true }); } else if (el.contains(document.activeElement)) document.activeElement.blur(); },
    /** 메뉴가 열려 있을 때의 키. 게임으로는 넘기지 않는다 */
    key(e) {
      if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && performance.now() - openAt > 250) g.resume(); return; }
      if (e.code === 'Tab') { const f = [...el.querySelectorAll('button, input')].filter((n) => n.offsetParent && !n.disabled && n.tabIndex >= 0), a = f[0], z = f[f.length - 1]; if (!el.contains(document.activeElement) || (e.shiftKey ? document.activeElement === a : document.activeElement === z)) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } }
    },
  };
}
