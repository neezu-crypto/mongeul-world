// 선택 로그인과 기록 보존. 로그인하지 않으면 아무것도 불러오거나 보내지 않는다(기록은 이 브라우저에만).
//  팬페이지 등 같은 주소의 다른 서비스에서 이미 로그인했으면 저절로 이어진다. 계정 기록을 지운 사람은 다시 로그인을 누를 때까지 잇지 않는다.
//  로그인하면 가방·도감·일기 등을 계정에도 보관한다: 바뀐 것이 있을 때만, 3분에 한 번까지. 사진은 보내지 않는다.
//  서로 다른 두 기록이 만나면 저절로 합치거나 지우지 않고 어느 쪽을 쓸지 묻는다. 바뀌기 전 기록은 한 벌 남긴다.
import { SERVER } from './where.js?v=230';
import { atStart, cloudData, cloudSum, applyCloud } from './save.js?v=230'; import { prepare, session } from './login.js?v=230';
const LINK = 'fow:cloud:v1', BEFORE = 'fow:before:v1', GUEST = 'fow:guest:v1', SOLO = 'fow:solo:v1', SEEN = 'fow:seen:v1', GAP = 180000, $ = (id) => document.getElementById(id);
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
/** 로그인 없이 함께하기에 들어갈 때의 열쇠. 이 브라우저에만 있고 기록 파일에는 넣지 않는다 */
let once = ''; export function guestKey() { let k = read(GUEST) || once; if (typeof k !== 'string' || !/^[A-Za-z0-9_-]{22,64}$/.test(k)) { k = once = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_'); write(GUEST, k); } return k; }
const count = (d, k) => { try { const v = JSON.parse(d[`fow:${k}:v1`] || 'null'); return Array.isArray(v) ? v.reduce((n, q) => n + (q?.n || 0), 0) : v ? Object.keys(v).length : 0; } catch (_) { return 0; } };
const about = (d) => `도감 ${count(d, 'journal')}가지 · 가방 ${count(d, 'bag')}개`, blank = (d) => !count(d, 'journal') && !count(d, 'bag');

export function createAccount({ toast, playing = () => false, star = () => {} }) { // star(이름, 로그인했는지): 이 계정의 전용 캐릭터. 없으면 '', 아직 모르면 null
  let crown = null, seen = false, cfg = null, kit = null, state = 'off', note = '', other = null, lastUp = 0, wait = GAP, working = null, boot = null, armed = '';
  const asTest = new URL(location.href).searchParams.get('as')?.replace(/[^a-z0-9]/g, '').slice(0, 12) || '', link = () => read(LINK), setup = () => (cfg ||= (SERVER ? fetch(`${SERVER}/config.json`, { cache: 'no-store' }) : Promise.reject(new Error('none'))).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  const set = (s, n = '') => { state = s; note = n; draw(); };
  async function token() { const l = link(); if (l?.test) return `Test ${l.test}`; const t = await kit?.token(); return t ? `Bearer ${t}` : null; }
  async function call(method, body) { const auth = await token(); if (!auth) return { code: 401 }; const r = await fetch(`${SERVER}/save`, { method, headers: { Authorization: auth, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(15000) }); return { code: r.status, ...(await r.json().catch(() => ({}))) }; }
  //  한 번에 하나씩만
  const solo = (fn) => (working = (working || Promise.resolve()).catch(() => {}).then(fn));
  async function up(base) {
    const l = link(); if (!l) return false; const data = cloudData(), sum = cloudSum(data), r = await call('PUT', { base: base ?? l.rev, data }); lastUp = performance.now();
    if (r.code === 200) { write(LINK, { ...link(), rev: r.rev, sum, at: r.at }); wait = GAP; set('on'); return true; }
    if (r.code === 409) { const s = await call('GET'); if (s.code === 200) { clash(s); } return false; }
    wait = Math.min(1800000, wait * 2); set(r.code === 401 ? 'again' : 'fail', r.code === 400 || r.code === 413 ? '기록이 너무 커서 계정에 넣지 못했어요. 이 브라우저에는 그대로 있어요.' : ''); return false;
  }
  function clash(s) { other = s; set('ask'); if (playing()) toast('다른 곳에서 저장한 기록이 있어요. 메뉴의 기록에서 골라 주세요', 6000); else ask(); }
  /** 계정의 기록을 이 브라우저로. 지금 것은 한 벌 남기고 화면을 새로 연다 */
  function take(s) {
    if (!write(BEFORE, { at: Date.now(), data: cloudData(), from: 'here' })) { set('fail', '저장할 자리가 모자라서 바꾸지 않았어요.'); return false; }
    if (!applyCloud(s.data)) { set('fail', '기록을 불러오지 못했어요. 지금 기록은 그대로예요.'); return false; } state = 'moving'; write(LINK, { ...link(), rev: s.rev, sum: cloudSum(s.data), at: s.at }); location.reload(); return true;
  }
  /** 로그인한 뒤 또는 게임을 켤 때: 양쪽을 견줘 할 일을 정한다. 화면을 새로 열게 되면 true */
  async function meet(data, sure = false) { crown = null; seen = false; const moved = await match(data, sure); if (!moved && seen) star(crown, true); return moved; }
  async function match(data, sure) {
    const s = await call('GET'); if (s.code !== 200) { set(s.code === 401 ? 'again' : 'fail'); return false; } let l = link(); if (!l) return false;
    if (l.who && l.who !== s.me && !sure && !s.rev && !blank(data)) { set('again', '전과 다른 계정으로 로그인돼 있어요. 로그인을 누르면 이 브라우저의 기록을 지금 계정에 보관해요.'); return false; }
    seen = true; if (typeof s.star === 'string') crown = s.star; if (l.who !== s.me) { l = { ...l, who: s.me, rev: -1, sum: '' }; write(LINK, l); } if (!s.rev) { await up(0); return false; }
    const changed = cloudSum(data) !== l.sum; if (l.rev === s.rev) { if (changed) await up(); else set('on'); return false; }
    if (cloudSum(s.data) === cloudSum(data)) { write(LINK, { ...l, rev: s.rev, sum: cloudSum(data), at: s.at }); set('on'); return false; } if ((l.rev > 0 && !changed) || blank(data)) return take(s); clash(s); return false;
  }
  const guard = (p) => p.catch(() => { set('fail'); return false; });
  /** 다른 시리즈 서비스에서 로그인해 둔 사람을 저절로 잇는다. 이었으면 true. 로그인한 흔적이 없으면 서버도 로그인 부품도 부르지 않는다 */
  async function join() {
    if (!SERVER || asTest || read(SOLO)) return false; const s = await session(); if (!s) return false; const c = read(SEEN); if (s.anon && c?.u === s.uid && Date.now() - c.at < 3600e3) return false;
    if (!(await setup())?.save || !(kit = await prepare().catch(() => null))) return false; if (!(await kit.known())) { if (s.anon) write(SEEN, { u: s.uid, at: Date.now() }); return false; }
    return link() ? true : write(LINK, { who: '', rev: -1, sum: '' });
  }
  function start() { return (boot ||= (async () => { let l = link(); const fresh = !l; if (fresh) { if (!(await join().catch(() => false))) return false; l = link(); if (!l) return false; } set('busy'); const c = await setup(); if (!c?.save) { set('none'); return false; } if (l.test ? !c.test : !(kit = await prepare().catch(() => null))) { set('fail'); return false; } if (!l.test && !(await kit.known())) { set('again'); return false; } const moved = await guard(solo(() => meet(atStart))); if (fresh && state === 'on') toast('로그인해 둔 계정으로 이어졌어요. 기록이 계정에도 보관돼요', 5000); return moved; })()); }
  async function signIn(then) {
    const c = await setup(); if (!c?.save) { set('none'); return; } const done = () => { write(SOLO, null); if (!link() || (asTest && c.test && link().test !== asTest)) write(LINK, { who: '', rev: -1, sum: '', ...(asTest && c.test ? { test: asTest } : {}) }); set('busy'); guard(solo(() => meet(cloudData(), true))).then((moved) => { if (!moved) then?.(); }); };
    if (asTest && c.test) { done(); return; } set('busy'); kit ||= await prepare().catch(() => null); if (!kit) { set(link() ? 'fail' : 'off', '로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; } set(link() ? 'again' : 'off'); if (kit.ready()) done(); else kit.require(done);
  }
  async function signOut() { set('busy'); await guard(solo(async () => { if (state !== 'ask' && other === null && link()?.rev >= 0 && cloudSum(cloudData()) !== link().sum) await up(); })); const test = link()?.test; write(LINK, null); other = null; if (!test) await kit?.out().catch(() => {}); star('', false); set('off', '로그아웃했어요. 시리즈의 다른 서비스에서도 함께 로그아웃돼요. 기록은 이 브라우저에 그대로 있어요.'); }
  async function erase() { set('busy'); const r = await solo(() => call('DELETE')).catch(() => ({ code: 0 })); if (r.code !== 200) { set('fail', '계정 기록을 지우지 못했어요. 잠시 뒤 다시 해 주세요.'); return; } write(LINK, null); write(SOLO, 1); other = null; star('', false); set('off', '계정에 있던 기록을 지우고 보관을 껐어요. 이 브라우저의 기록은 그대로예요. 다시 보관하려면 로그인을 눌러 주세요.'); }
  function undo() { const b = read(BEFORE); if (!b?.data) return; const now = cloudData(); if (!write(BEFORE, { at: Date.now(), data: now }) || !applyCloud(b.data)) { set(state, '되돌리지 못했어요. 지금 기록은 그대로예요.'); return; } state = 'moving'; const l = link(); if (l) write(LINK, { ...l, sum: '' }); location.reload(); }

  // ── 어느 기록을 쓸지 묻는 창
  const box = $('acctAsk'); for (const k of ['click', 'mousedown', 'pointerdown', 'wheel', 'keyup']) box.addEventListener(k, (e) => e.stopPropagation());
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); box.hidden = true; } if (e.code === 'Tab') { const f = [...box.querySelectorAll('button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } });
  function ask() { if (!other) return; $('acctHere').textContent = about(cloudData()); $('acctThere').textContent = `${new Date(other.at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · ${about(other.data)}`; box.hidden = false; $('acctLater').focus(); }
  $('acctUseThere').addEventListener('click', () => { const s = other; box.hidden = true; if (s) take(s); });
  $('acctUseHere').addEventListener('click', () => { const s = other; box.hidden = true; if (!s) return; if (!write(BEFORE, { at: Date.now(), data: s.data })) { set('ask', '저장할 자리가 모자라서 바꾸지 않았어요.'); return; } other = null; set('busy'); guard(solo(() => up(s.rev))); });
  $('acctLater').addEventListener('click', () => { box.hidden = true; });

  // ── 메뉴의 기록 칸과 함께하기 이름 창에 같은 내용을 그린다
  const make = (t, fn, key) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bagBtn'; b.textContent = key && armed === key ? '한 번 더 누르면 지워요' : t; b.addEventListener('click', () => { if (key && armed !== key) { armed = key; draw(); setTimeout(() => { if (armed === key) { armed = ''; draw(); } }, 4000); return; } armed = ''; fn(); }); return b; };
  function draw() {
    const l = link(), when = l?.at ? new Date(l.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) : '';
    const text = note || { off: '로그인하지 않아도 놀 수 있어요. 로그인하면 기록이 계정에도 보관돼서 다른 컴퓨터에서 이어 할 수 있고, 함께하기의 내 집도 계정에 남아요.', busy: '확인하고 있어요…', on: `로그인했어요. 기록이 계정에도 보관돼요.${when ? ` (마지막 ${when})` : ''}`, again: '로그인이 끝났어요. 다시 로그인하면 이어서 보관해요.', ask: '계정에 다른 기록이 있어요. 어느 쪽을 쓸지 골라 주세요. 고를 때까지 계정에는 보관하지 않아요.', fail: '지금은 계정에 보관하지 못했어요. 이 브라우저에는 그대로 저장되고, 나중에 다시 해 봐요.', none: '이 주소에서는 계정에 보관할 수 없어요. 함께하기 서버로 연 화면에서 할 수 있어요.', moving: '기록을 바꾸고 있어요…' }[state];
    for (const [root, full] of [[$('acct'), true], [$('joinAcct'), false]]) {
      if (!root) continue; const p = document.createElement('p'), bs = document.createElement('p'); p.textContent = text; p.setAttribute('role', 'status');
      if (state === 'off' || state === 'again') bs.append(make('로그인하고 기록 보존하기', () => signIn())); if (state === 'ask') bs.append(make('기록 고르기', ask)); if (state === 'fail' && l) bs.append(make('지금 다시 해 보기', () => { set('busy'); if (kit || l.test) guard(solo(() => meet(cloudData()))); else { boot = null; start(); } }));
      if (l && !['busy', 'moving'].includes(state)) bs.append(make('로그아웃 (시리즈 전체)', signOut)); if (full && l && ['on', 'ask'].includes(state)) bs.append(make('계정 기록 지우기', erase, 'erase')); if (full && read(BEFORE)?.data && !['busy', 'moving'].includes(state)) bs.append(make('바꾸기 전 기록으로 되돌리기', undo));
      const at = document.activeElement?.textContent, had = root.contains(document.activeElement); root.replaceChildren(p, bs); if (had) ([...bs.children].find((b) => b.textContent === at) || bs.firstElementChild)?.focus();
    }
  }
  const due = (gap) => link() && (state === 'on' || state === 'fail') && link().rev >= 0 && performance.now() - lastUp >= gap && cloudSum(cloudData()) !== link().sum;
  setInterval(() => { if (due(wait)) guard(solo(() => up())); }, 30000); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'on' && due(15000)) guard(solo(() => up())); });
  draw(); return { start, draw, get linked() { return !!link(); }, get state() { return state; }, signIn, guestKey,
    /** 함께하기에 들어갈 때 보일 신분 */
    async id() { await start(); if (state === 'moving') return new Promise(() => {}); const l = link(); if (!l) return { guest: guestKey() }; if (l.test) return { test: l.test }; const t = await kit?.token().catch(() => null); return t ? { token: t } : null; } };
}
