// 첫 화면: 혼자 할지 함께 할지 고르고, 함께면 서버를 고른다. 3D와 게임 파일은 아직 받지 않는다.
//  개인 서버 신청은 인증한 스트리머만 낼 수 있다. 할 수 있는지는 서버가 판정하고, 로그인 부품은 신청 화면을 열 때만 받는다.
import { LOCAL, SERVER } from './where.js?v=189'; import { APPLY } from './shared.js?v=189';
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...kids.filter((x) => x !== null && x !== undefined && x !== false)); return e; };
const q = new URL(location.href).searchParams, keep = (o) => { const u = new URL('./index.html', location.href); if (!LOCAL) u.pathname = u.pathname.replace(/index\.html$/, ''); for (const k of LOCAL ? ['port', 'as'] : []) if (q.get(k)) u.searchParams.set(k, q.get(k)); for (const [k, v] of Object.entries(o)) u.searchParams.set(k, v); return u.href; };
const btn = (text, cls, onclick) => el('button', { type: 'button', className: `bagBtn ${cls}`, textContent: text, onclick }), P = (text, className = '') => el('p', { textContent: text, className });
const test = LOCAL && q.get('as')?.replace(/[^a-z0-9]/g, '').slice(0, 12);
export function openMenu(root) {
  let kit = null, mine = null, can = false, seq = 0; root.hidden = false;
  const show = (name, title, ...kids) => { const h = el('h2', { textContent: title, tabIndex: -1 }); root.replaceChildren(el('div', { className: `card menuCard ${name}` }, h, ...kids)); h.focus({ preventScroll: true }); };
  const back = (to, text = '뒤로') => btn(text, '', () => { location.hash = to; });
  const choice = (icon, name, note, onclick) => el('button', { type: 'button', className: 'pickBtn', onclick }, el('span', { className: 'ic', textContent: icon, 'aria-hidden': 'true' }), el('b', { textContent: name }), el('small', { textContent: note }));
  function home() {
    show('home', '느릿느릿 몽글월드', P('천천히 걷고, 낚시하고, 집을 꾸미는 산책 게임이에요'),
      el('div', { className: 'picks' }, choice('🌱', '혼자 하기', '나만의 섬에서 느긋하게', () => location.assign(keep({ solo: 1 }))), choice('👥', '여럿이서 같이 하기', '같은 섬에서 함께 산책', () => { location.hash = 'servers'; })),
      el('p', { className: 'fine' }, el('a', { href: 'terms.html', target: '_blank', rel: 'noopener', textContent: '이용약관' }), ' · ', el('a', { href: 'privacy.html', target: '_blank', rel: 'noopener', textContent: '개인정보 처리방침' })));
  }
  async function servers() {
    const my = ++seq, state = el('small', { textContent: '상태를 확인하고 있어요', role: 'status' }), go = btn('들어가기', 'main', () => location.assign(keep({ multi: 1 }))), again = btn('다시 확인', '', servers); again.hidden = true;
    show('servers', '서버 고르기',
      el('section', { className: 'srv' }, el('div', {}, el('h3', { textContent: '무료 서버' }), el('span', { textContent: '누구나 로그인 없이 들어올 수 있어요' }), state), el('div', { className: 'do' }, go, again)),
      el('section', { className: 'srv' }, el('div', {}, el('h3', { textContent: '개인 서버 (유료)' }), el('span', { textContent: '내 방송 시청자들과 따로 쓰는 월드예요. 인증한 스트리머만 신청할 수 있어요.' }), el('small', { textContent: '신청할 때는 돈을 내지 않아요. 요금은 신청을 확인한 뒤 알려 드려요.' })), el('div', { className: 'do' }, btn('개인 서버 신청하기', '', () => { location.hash = 'apply'; }))),
      el('p', { className: 'acts' }, back('', '처음으로')));
    const s = SERVER ? await fetch(`${SERVER}/status`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null; if (my !== seq) return;
    if (!s) { state.textContent = LOCAL ? '이 Mac의 함께하기 서버가 켜져 있지 않아요' : '지금 상태를 확인하지 못했어요. 그래도 들어가 볼 수 있어요'; go.disabled = LOCAL; again.hidden = false; return; }
    const full = s.size >= s.max; state.textContent = s.rest ? '오늘 쓸 수 있는 만큼 다 써서 쉬고 있어요. 오전 9시에 다시 열려요' : !s.open ? '지금은 닫혀 있어요' : `지금 ${s.size}/${s.max}명${full ? ' · 자리가 나면 순서대로 들어가요' : ''}`; if (full) go.textContent = '순서 기다리기'; go.disabled = !s.open; again.hidden = s.open;
  }
  const auth = async () => { if (test) return `Test ${test}`; const t = await kit?.token(); return t ? `Bearer ${t}` : null; };
  async function call(method, body) { try { const a = await auth(); if (!a) return { code: 401 }; const r = await fetch(`${SERVER}/apply`, { method, headers: { Authorization: a, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(20000) }); return { code: r.status, ...(await r.json().catch(() => ({}))) }; } catch (_) { return { code: 0 }; } }
  const WHY = { 401: '로그인을 확인하지 못했어요. 다시 로그인해 주세요', 403: '스트리머 인증을 마친 계정만 신청할 수 있어요', 409: '지금 살펴보고 있어서 고칠 수 없어요', 429: '조금 뒤에 다시 해 주세요', 0: '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요' }, why = (r) => (r.why === 'soop' ? 'SOOP 아이디는 영문 소문자와 숫자 2~20자로 적어 주세요' : r.why === 'full' ? '지금은 신청을 더 받을 수 없어요' : WHY[r.code] || '신청을 처리하지 못했어요. 잠시 뒤 다시 해 주세요');
  const title = '개인 서버 신청', foot = (...kids) => el('p', { className: 'acts' }, ...kids, back('servers'));
  async function apply() {
    const my = ++seq; show('apply', title, P('확인하고 있어요', 'wait'), foot());
    if (!test && !kit) { const { prepare } = await import('./login.js?v=189'); kit = await prepare().catch(() => null); if (my !== seq) return; if (!kit) { show('apply', title, P('로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'), foot(btn('다시 해 보기', 'main', apply))); return; } }
    const r = test || kit.any() ? await call('GET') : { code: 401 }; if (my !== seq) return; if (r.code !== 200 && r.code !== 401) { show('apply', title, P(why(r)), foot(btn('다시 해 보기', 'main', apply))); return; }
    can = r.can === true; mine = r.mine || null; if (mine) status(); else if (can) form(); else show('apply', title, P('개인 서버는 스트리머 인증을 마친 계정만 신청할 수 있어요.'), P(r.code === 200 ? '지금 계정은 아직 인증하지 않았어요. 로그인 창의 “스트리머 인증하기”에서 신청하거나, 인증한 계정으로 로그인해 주세요.' : '이미 인증했다면 그 계정으로 로그인해 주세요. 처음이라면 로그인 창의 “스트리머 인증하기”를 눌러 주세요.'), foot(btn('로그인 · 스트리머 인증', 'main', () => kit?.open(apply))));
  }
  function status(note = '') {
    const day = new Date(mine.made).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }), done = mine.st === 'yes' || mine.st === 'no'; let armed = false;
    const off = btn('신청 거두기', '', async () => { if (!armed) { armed = true; off.textContent = '한 번 더 누르면 거둬요'; setTimeout(() => { armed = false; off.textContent = '신청 거두기'; }, 4000); return; } off.disabled = true; const my = ++seq, r = await call('DELETE'); if (my !== seq) return; if (r.code !== 200) { status(why(r)); return; } mine = null; if (can) form('신청을 거뒀어요'); else apply(); });
    show('apply', title, el('p', { className: 'now', textContent: APPLY.STATE[mine.st] }), mine.say && el('p', { className: 'reply' }, el('b', { textContent: '관리자의 답' }), el('br'), mine.say), el('dl', {}, ...[['신청한 날', day], ['SOOP 아이디', mine.soop], ['인원', APPLY.SIZE[mine.size]], ['기간', APPLY.TERM[mine.term]], ['남긴 말', mine.memo]].filter((x) => x[1]).flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])), done ? null : P('답은 이 화면에서 볼 수 있어요. 가끔 들러 확인해 주세요.', 'fine'), el('p', { className: 'bad', role: 'status', textContent: note }), foot(can && mine.st !== 'look' && btn(done ? '새로 신청하기' : '고치기', 'main', () => form()), off));
  }
  function form(note = '') {
    const pick = (name, legend, O, on) => el('fieldset', {}, el('legend', { textContent: legend }), ...Object.entries(O).map(([k, text]) => el('label', {}, el('input', { type: 'radio', name, value: k, checked: k === on }), ` ${text}`))), old = mine || {}, say = el('p', { className: 'bad', role: 'status', textContent: note }), ok = el('button', { type: 'submit', className: 'bagBtn main', textContent: mine?.st === 'new' ? '고친 내용 보내기' : '신청하기' });
    const f = el('form', { onsubmit: async (e) => { e.preventDefault(); if (ok.disabled) return; const d = new FormData(f), soop = String(d.get('soop')).trim().toLowerCase(); if (!/^[a-z0-9]{2,20}$/.test(soop)) { say.textContent = why({ why: 'soop' }); f.elements.soop.focus(); return; } ok.disabled = true; say.textContent = '보내고 있어요'; const my = ++seq, r = await call('PUT', { soop, size: d.get('size'), term: d.get('term'), memo: d.get('memo') }); if (my !== seq) return; if (r.code === 200) { mine = r.mine; status(); return; } ok.disabled = false; say.textContent = why(r); } },
      el('label', { className: 'line' }, 'SOOP 아이디', el('input', { name: 'soop', type: 'text', maxLength: 20, autocomplete: 'off', spellcheck: false, autocapitalize: 'none', value: old.soop || '' })), pick('size', '함께할 인원', APPLY.SIZE, old.size || 'ten'), pick('term', '쓰고 싶은 기간', APPLY.TERM, old.term || 'month'),
      el('label', { className: 'line' }, '남길 말 (선택)', el('textarea', { name: 'memo', rows: 2, maxLength: APPLY.MEMO, value: old.memo || '', placeholder: '예: 토요일 저녁 방송에서 쓰고 싶어요' })), P('전화번호나 계좌번호는 적지 마세요. 신청한다고 돈을 내지는 않아요.', 'fine'), say, foot(ok)); show('apply', title, f);
  }
  const route = () => { seq += 1; ({ '#servers': servers, '#apply': apply }[location.hash] || home)(); };
  addEventListener('hashchange', route); addEventListener('keydown', (e) => { if (e.key !== 'Escape' || e.isComposing || document.querySelector('dialog[open], .sk-login:not([hidden])')) return; if (location.hash === '#apply') location.hash = 'servers'; else if (location.hash === '#servers') location.hash = ''; });
  route();
}
