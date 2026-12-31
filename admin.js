// 관리 화면만 여는 쪽. 월드의 자리를 차지하지 않는다. 서버가 관리자라고 확인하기 전에는 로그인 안내만 보인다.
import { LOCAL, ROOM, SOCKET } from './where.js?v=226'; import { createVault } from './vault.js?v=226';
import { settings } from './pause.js?v=226'; import { createDesk } from './desk.js?v=226'; import { prepare, testServer } from './login.js?v=226'; import { BYE } from './shared.js?v=226';
const $ = (id) => document.getElementById(id), state = (t) => { $('state').textContent = $('live').textContent = t; }; let ws = null, hi = null, again = 0, wait = 1500, desk = null, saving = null;
const vault = ROOM ? null : createVault(async () => { const w = await hi?.(); return w?.token ? `Bearer ${w.token}` : w?.test ? `Test ${w.test}` : ''; }, () => { $('rescue').replaceChildren(); saving = null; wait = 1500; clearTimeout(again); again = setTimeout(open, 2500); });
if (ROOM) { for (const h of document.querySelectorAll('h1')) h.textContent = h.closest('#gate') ? '개인 서버 관리' : `개인 서버 관리 · ${ROOM}`; document.title = '몽글월드 개인 서버 관리'; }
const DENY = ROOM ? '이 서버의 주인인 스트리머 계정만 열 수 있어요' : BYE.desk;
setInterval(() => { if (ws?.readyState === 1) ws.send('{"t":"k"}'); }, 55000);
//  인증이 끝나야 관리 창을 만들고, 풀리면 내용까지 치운다
function lock(on) { $('gate').hidden = !on; $('room').hidden = on; if (on) { desk = null; $('desk').replaceChildren(); } else desk ||= createDesk($('desk'), (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }, true, () => settings.cast, null, vault); }
/** 월드가 멈춰 연결조차 안 될 때: 운영자에게만 되돌리는 칸을 보인다 */
async function rescue() { if (!vault || saving || !hi) return; saving = vault.rescue().then((box) => { if (box) { $('rescue').replaceChildren(box); state('월드가 멈춰 있어요. 아래에서 되돌려 주세요'); } else saving = null; return box; }).catch(() => { saving = null; }); }
async function open() {
  clearTimeout(again); if (ws || !hi) return; if (!SOCKET) { state('함께하기 서버가 아직 열리지 않았어요'); return; } if (!$('rescue').childElementCount) state('관리자인지 확인하고 있어요'); let who; try { who = await hi(); } catch (_) { state('로그인을 확인하지 못했어요. 다시 로그인해 주세요'); return; } const s = ws = new WebSocket(SOCKET); let why = '', met = false, until = 0, held = [];
  s.onopen = () => { met = true; $('rescue').replaceChildren(); saving = null; s.send(JSON.stringify({ t: 'hi', desk: true, name: '관리', ...who })); };
  s.onmessage = (e) => {
    const m = JSON.parse(e.data); if (m.t === 'bye') { why = m.why; until = m.until || 0; return; } wait = 1500;
    if (m.t === 'perm') { const boss = m.role === 'admin', code = LOCAL && !m.fixed; /* 이 Mac의 서버는 여기서 코드를 넣어 관리자가 된다 */ if (boss || code) { lock(false); state(boss ? '관리자로 연결됐어요' : '관리자 코드를 넣어 주세요'); } else { lock(true); state(DENY); s.close(); return; } }
    if (!desk) { held.push(m); return; } for (const h of held) desk.got(h); held = []; desk.got(m);
  };
  s.onclose = () => { if (ws === s) ws = null; if (why === 'desk') { hi = null; $('who').hidden = !$('uid').textContent; } if (why) { lock(true); state(`${(why === 'desk' ? DENY : BYE[why]) || '연결이 끝났어요'}${until ? ` (${new Date(until).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}부터)` : ''}`); return; } if (!hi) return; lock(true); if (!met) rescue(); if (!$('rescue').childElementCount) state('연결이 끊겼어요. 다시 잇는 중…'); again = setTimeout(open, wait); wait = Math.min(15000, wait * 1.7); };
}
const start = (fn) => { hi = fn; $('who').hidden = true; ws?.close(); setTimeout(open, ws ? 300 : 0); };
if (await testServer()) { $('test').hidden = false; $('test').addEventListener('click', () => start(async () => ({ test: (LOCAL && new URL(location.href).searchParams.get('as')?.replace(/[^a-z0-9]/g, '').slice(0, 12)) || 'admin' }))); }
const kit = await prepare().catch(() => null); if (!kit) state('로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요');
else {
  const go = () => { $('uid').textContent = kit.uid(); $('out').hidden = !kit.ready(); start(async () => ({ token: await kit.token() })); }, out = async () => { hi = null; ws?.close(); await kit.out(); location.reload(); };
  if (kit.ready()) go(); else state(ROOM ? '서버 주인인 스트리머 계정으로 로그인해 주세요' : '관리자 계정으로 로그인해 주세요'); $('login').disabled = false; $('login').addEventListener('click', () => kit.open(go)); for (const k of ['out', 'out2']) $(k).addEventListener('click', out);
  $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('uid').textContent); $('copy').textContent = '복사했어요'; } catch (_) { getSelection().selectAllChildren($('uid')); } setTimeout(() => { $('copy').textContent = '복사'; }, 2000); });
}
