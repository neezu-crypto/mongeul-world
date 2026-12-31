// 첫 화면: 혼자 할지 함께 할지 고르고, 함께면 서버를 고른다. 3D와 게임 파일은 아직 받지 않는다.
//  개인 서버는 통합 상점에서 캐시로 빌린다. 여기서는 열린 서버를 보여 주고 들어가게만 한다.
import { LOCAL, SERVER, SHOP } from './where.js?v=226'; import { menuSound } from './menusound.js?v=226';
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...kids.filter((x) => x !== null && x !== undefined && x !== false)); return e; };
const q = new URL(location.href).searchParams, keep = (o) => { const u = new URL('./index.html', location.href); if (!LOCAL) u.pathname = u.pathname.replace(/index\.html$/, ''); for (const k of LOCAL ? ['port', 'as'] : []) if (q.get(k)) u.searchParams.set(k, q.get(k)); for (const [k, v] of Object.entries(o)) u.searchParams.set(k, v); return u.href; };
const btn = (text, cls, onclick) => el('button', { type: 'button', className: `bagBtn ${cls}`, textContent: text, onclick }), P = (text, className = '') => el('p', { textContent: text, className });
export function openMenu(root) {
  let seq = 0; root.hidden = false;
  //  소리: 어디든 처음 누르면 난다. 단추 소리는 화면이 바뀌기 전에 낸다
  const bell = btn('', 'sndBtn', () => snd.toggle()), name = () => { bell.textContent = snd.on ? '🔊 소리 끄기' : '🔈 소리 켜기'; }, snd = menuSound(name), away = (u) => snd.leave(() => location.assign(u)); name();
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, (e) => { if (!bell.contains(e.target)) snd.start(); }, { capture: true }); root.addEventListener('click', (e) => { if (e.target !== bell && e.target.closest('button, a')) snd.tap(); }, { capture: true });
  if (LOCAL) window.__menuSound = snd;
  const show = (name, title, ...kids) => { const h = el('h2', { textContent: title, tabIndex: -1 }); root.replaceChildren(el('div', { className: `card menuCard ${name}` }, h, ...kids), bell); h.focus({ preventScroll: true }); };
  const back = (to, text = '뒤로') => btn(text, '', () => { location.hash = to; });
  const choice = (icon, name, note, onclick) => el('button', { type: 'button', className: 'pickBtn', onclick }, el('span', { className: 'ic', textContent: icon, 'aria-hidden': 'true' }), el('b', { textContent: name }), el('small', { textContent: note }));
  function home() {
    show('home', '느릿느릿 몽글월드', P('천천히 걷고, 낚시하고, 집을 꾸미는 산책 게임이에요'),
      el('div', { className: 'picks' }, choice('🌱', '혼자 하기', '나만의 섬에서 느긋하게', () => away(keep({ solo: 1 }))), choice('👥', '여럿이서 같이 하기', '같은 섬에서 함께 산책', () => { location.hash = 'servers'; })),
      el('p', { className: 'fine' }, el('a', { href: 'terms.html', target: '_blank', rel: 'noopener', textContent: '이용약관' }), ' · ', el('a', { href: 'privacy.html', target: '_blank', rel: 'noopener', textContent: '개인정보 처리방침' })));
  }
  //  홍보하는 동안(2026-12-27부터)에는 유료 개인 서버 대신 '서버 추가 신청하기'를 보인다. 되돌리려면 false
  const PROMO = true, ASKED = 'fow:more:v1';
  /** 누구나 로그인 없이, 한 브라우저에서 한 번만. 숫자만 하나 더하고 누구인지는 보내지 않는다 */
  function more() {
    const note = el('small', { role: 'status', textContent: '로그인 없이 한 번만 누르면 돼요' }), b = btn('서버 추가 신청하기', '', async () => {
      try { localStorage.setItem(ASKED, 'wait'); if (localStorage.getItem(ASKED) !== 'wait') throw 0; } catch (_) { note.textContent = '이 브라우저는 저장이 막혀 있어 신청할 수 없어요'; return; }
      b.disabled = true; note.textContent = '신청하고 있어요'; const ok = await fetch(`${SERVER}/count`, { method: 'POST', body: '["more"]', signal: AbortSignal.timeout(8000) }).then((r) => r.ok).catch(() => false);
      if (ok) { localStorage.setItem(ASKED, '1'); done(); } else { localStorage.removeItem(ASKED); b.disabled = false; note.textContent = '신청하지 못했어요. 잠시 뒤에 다시 눌러 주세요'; }
    }), done = () => { b.textContent = '신청했어요'; b.disabled = true; note.textContent = '고마워요! 신청이 모이면 서버를 더 열지 정할게요'; };
    let was = null; try { was = localStorage.getItem(ASKED); } catch (_) { /* 누를 때 알려 준다 */ } if (was === '1') done();
    return el('section', { className: 'srv' }, el('div', {}, el('h3', { textContent: '서버 추가 신청' }), el('span', { textContent: '자리가 없거나 더 많은 사람과 놀고 싶다면 알려 주세요. 누구나 신청할 수 있어요.' }), note), el('div', { className: 'do' }, b));
  }
  async function servers() {
    const my = ++seq, state = el('small', { textContent: '상태를 확인하고 있어요', role: 'status' }), go = btn('들어가기', 'main', () => away(keep({ multi: 1 }))), again = btn('다시 확인', '', servers), rooms = el('div', { className: 'rooms' }, el('small', { textContent: '열린 서버를 찾고 있어요', role: 'status' })), rent = el('a', { className: 'bagBtn', href: SHOP, target: '_blank', rel: 'noopener', textContent: '개인 서버 대여하기' }); again.hidden = true;
    show('servers', '서버 고르기',
      el('section', { className: 'srv' }, el('div', {}, el('h3', { textContent: '무료 서버' }), el('span', { textContent: '누구나 로그인 없이 들어올 수 있어요' }), state), el('div', { className: 'do' }, go, again)),
      PROMO ? more() : el('section', { className: 'srv' }, el('div', {}, el('h3', { textContent: '개인 서버 (유료)' }), el('span', { textContent: '스트리머마다 하나씩 여는 따로 쓰는 월드예요. 스트리머도 시청자도 캐시로 빌릴 수 있어요.' }), el('small', { textContent: '10명 · 24시간 30캐시(3,000원)' })), el('div', { className: 'do' }, rent), rooms),
      el('p', { className: 'acts' }, back('', '처음으로')));
    const ask = (path) => (SERVER ? fetch(`${SERVER}${path}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null);
    if (!PROMO) ask('/servers')?.then((v) => { if (my !== seq) return; if (v && !v.open) rent.textContent = '개인 서버 사전 신청 보기'; const L = (v?.list || []).filter((s) => s.until > Date.now()); rooms.replaceChildren(...(L.length ? L.map((s) => el('div', { className: 'one' }, el('div', {}, el('b', { textContent: `${s.nickname}님의 서버` }), el('small', { textContent: `최대 ${s.size}명 · ${new Date(s.until).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}까지` })), btn('들어가기', 'main', () => away(keep({ multi: 1, server: s.id }))))) : [el('small', { textContent: !v ? '열린 개인 서버를 확인하지 못했어요' : v.open ? '지금 열린 개인 서버가 없어요' : '개인 서버는 준비하고 있어요. 사전 신청은 상점에서 확인할 수 있어요' })])); });
    const s = await ask('/status'); if (my !== seq) return;
    if (!s) { state.textContent = LOCAL ? '이 Mac의 함께하기 서버가 켜져 있지 않아요' : '지금 상태를 확인하지 못했어요. 그래도 들어가 볼 수 있어요'; go.disabled = LOCAL; again.hidden = false; return; }
    const full = s.size >= s.max; state.textContent = s.rest ? '오늘 쓸 수 있는 만큼 다 써서 쉬고 있어요. 오전 9시에 다시 열려요' : !s.open ? '지금은 닫혀 있어요' : `지금 ${s.size}/${s.max}명${full ? ' · 자리가 나면 순서대로 들어가요' : ''}`; if (full) go.textContent = '순서 기다리기'; go.disabled = !s.open; again.hidden = s.open;
  }
  const route = () => { seq += 1; ({ '#servers': servers }[location.hash] || home)(); };
  snd.start(); addEventListener('hashchange', route); addEventListener('keydown', (e) => { if (e.key !== 'Escape' || e.isComposing || document.querySelector('dialog[open], .sk-login:not([hidden])')) return; if (location.hash === '#servers') location.hash = ''; });
  route();
}
