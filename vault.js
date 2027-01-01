// 월드 보관하기: 관리 화면(admin.html)에서 월드를 파일로 받고, 받은 파일로 되돌린다. 월드가 멈췄을 때는 되살리는 칸이 된다.
//  할 수 있는지는 서버가 다시 판정한다. 파일에는 계정 번호와 이름이 들어 있으므로 받는 사람에게 알린다.
import { SERVER } from './where.js?v=229'; import { deskStyle } from './desk.js?v=229';
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, o); e.append(...kids.filter(Boolean)); return e; }, small = (t) => el('small', { textContent: t });
const WHY = { login: '로그인을 다시 확인해 주세요', desk: '운영자 계정만 할 수 있어요', file: '몽글월드에서 받은 파일이 아니에요', world: '월드 내용을 읽을 수 없어서 그대로 뒀어요', access: '파일 속 권한을 읽을 수 없어서 그대로 뒀어요', none: '그 여벌을 찾지 못했어요', big: '파일이 너무 커요', slow: '조금 뒤에 다시 해 주세요', busy: '이미 되돌리고 있어요' };
const PART = { world: '월드', access: '권한', apply: '예전 신청', meter: '사용량 기록', warned: '알림 기록' }, when = (at) => new Date(at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const nameOf = (at) => { const d = new Date(at), p = (n) => String(n).padStart(2, '0'); return `mongeul-world-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`; };
export function createVault(auth, done) {
  const say = el('p', { style: 'margin:8px 0 0' }); say.setAttribute('role', 'status'); const tell = (t, bad = false) => { say.textContent = t; say.style.color = bad ? '#b0284f' : '#22704a'; }; let busy = false;
  async function call(method = 'GET', q = '', body = null) { const a = await auth(); if (!a) return { ok: false, why: 'login' }; const r = await fetch(`${SERVER}/vault${q}`, { method, headers: { Authorization: a, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(30000) }); return { ok: r.ok, ...(await r.json().catch(() => ({}))) }; }
  const work = (fn) => async () => { if (busy) return; busy = true; try { await fn(); } catch (_) { tell('서버와 이어지지 않아서 하지 못했어요. 조금 뒤에 다시 해 주세요', true); } finally { busy = false; } };
  const btn = (text, cls, fn) => el('button', { type: 'button', className: cls, textContent: text, onclick: fn });
  /** 큰일은 4초 안에 두 번 눌러야 한다 */
  const sure = (text, fn) => { let t = 0; const b = btn(text, 'no', () => { if (!t) { b.textContent = '한 번 더 누르면 해요'; t = setTimeout(() => { t = 0; b.textContent = text; }, 4000); return; } clearTimeout(t); t = 0; b.textContent = text; fn(); }); return b; };
  const get = (id) => work(async () => { tell('받고 있어요…'); const r = await call('GET', `?get=${encodeURIComponent(id)}`); if (!r.ok) { tell(WHY[r.why] || '받지 못했어요', true); return; } const { ok, ...file } = r, a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' })), download: nameOf(file.at) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); tell(`${a.download} 을 받았어요. 집 ${file.world?.homes?.length || 0}채가 들어 있어요`); });
  const put = (body) => work(async () => { tell('되돌리고 있어요…'); const r = await call('PUT', '', body); if (!r.ok) { tell(WHY[r.why] || '되돌리지 못했어요', true); return; } tell(`되돌렸어요 (${(r.did || []).map((k) => PART[k] || (k === 'access-new' ? '권한은 새로 시작' : k)).join(', ') || '다시 열기'}). 잠시 뒤 다시 이어져요`); done?.(); })();
  function fromFile() {
    const spot = el('div'), pick = el('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: async () => { const f = pick.files[0]; pick.value = ''; spot.replaceChildren(); if (!f) return; let o = null; try { if (f.size < 8e6) o = JSON.parse(await f.text()); } catch (_) { /* 아래에서 알린다 */ } if (o?.app !== 'mongeul-world' || !Array.isArray(o.world?.homes)) { tell(WHY.file, true); return; } tell('');
      const with_ = el('input', { type: 'checkbox' }), people = o.access ? Object.keys(o.access.people || {}).length : 0; spot.append(el('div', { className: 'row' }, el('div', { className: 'who' }, el('b', { textContent: `${when(o.at)}의 월드` }), small(`집 ${o.world.homes.length}채${people ? ` · 권한 ${people}명` : ''}`)), sure('이 파일로 되돌리기', () => { put({ file: o, access: with_.checked }); spot.replaceChildren(); })), people ? el('label', { style: 'display:flex;align-items:center;gap:8px' }, with_, '권한(입장 막기·역할)도 그때로 되돌리기') : ''); } });
    return [el('div', { className: 'row' }, btn('💾 지금 월드 내려받기', 'go', get('now')), btn('받은 파일 고르기', '', () => pick.click()), pick), spot];
  }
  const box = el('section', {}, el('h3', { textContent: '월드 보관하기' }), small('서버와 따로 보관할 파일을 받아요. 되돌리면 모두 잠깐 끊겼다가 다시 이어져요. 파일에는 계정 번호와 이름이 들어 있으니 다른 사람에게 주거나 공개된 곳에 두지 말고, 90일이 지난 것은 지워 주세요.'), ...fromFile(), say);
  return { get box() { if (!box.contains(say)) box.append(say); return box; }, /** 월드가 멈춰 있으면 되살리는 칸, 아니면 null */ async rescue() {
    const r = await call(); if (!r.ok || !r.broken) return null; deskStyle(); const only = !r.bad.includes('world');
    return el('div', { className: 'desk' }, el('section', {}, el('h3', { textContent: '🛟 월드가 멈춰 있어요' }), small(`${r.bad.length ? `읽을 수 없는 것: ${r.bad.map((k) => PART[k] || k).join(', ')}.` : '저장된 내용은 멀쩡해요.'} 망가진 것은 버리지 않고 따로 남겨 둬요.`),
      only ? el('div', { className: 'row' }, el('div', { className: 'who', textContent: '월드는 그대로 두기' }), btn(r.bad.length ? '망가진 것만 고치고 열기' : '다시 열기', 'go', () => put({ id: 'now' }))) : '',
      ...r.list.map((q) => el('div', { className: 'row' }, el('div', { className: 'who', textContent: when(q.at) }), btn('내려받기', '', get(q.id)), sure('이때로 되돌리기', () => put({ id: q.id })))), r.list.length ? '' : small('남아 있는 여벌이 없어요. 받아 둔 파일로 되돌려 주세요.'), ...fromFile().map((e, i) => { if (!i) e.firstChild.remove(); return e; }), say));
  } };
}
