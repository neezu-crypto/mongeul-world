// 관리 화면만 여는 쪽. 월드의 자리를 차지하지 않는다.
import { SOCKET } from './where.js?v=188';
import { settings } from './pause.js?v=188'; import { createDesk } from './desk.js?v=188'; import { prepare, testServer } from './login.js?v=188'; import { BYE } from './shared.js?v=188';
const $ = (id) => document.getElementById(id), state = (t) => { $('state').textContent = t; }; let ws = null, hi = null, again = 0, wait = 1500;
setInterval(() => { if (ws?.readyState === 1) ws.send('{"t":"k"}'); }, 55000);
const desk = createDesk($('desk'), (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }, true, () => settings.cast);
async function open() {
  clearTimeout(again); if (ws || !hi) return; if (!SOCKET) { state('함께하기 서버가 아직 열리지 않았어요'); return; } let who; try { who = await hi(); } catch (_) { state('로그인을 확인하지 못했어요. 다시 로그인해 주세요'); return; } const s = ws = new WebSocket(SOCKET); let why = '', until = 0;
  s.onopen = () => s.send(JSON.stringify({ t: 'hi', desk: true, name: '관리', ...who })); s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'bye') { why = m.why; until = m.until || 0; return; } wait = 1500; $('desk').hidden = false; desk.got(m); if (m.t === 'perm' && m.role === 'admin') $('mine').hidden = true; if (m.t === 'perm') state(m.role === 'admin' ? '관리자로 연결됐어요' : desk.allowed ? '연결됐어요. 허락된 것만 할 수 있어요' : '이 계정에는 아직 관리 권한이 없어요'); };
  s.onclose = () => { ws = null; $('desk').hidden = true; if (why) { state(`${BYE[why] || '연결이 끝났어요'}${until ? ` (${new Date(until).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}부터)` : ''}`); return; } state('연결이 끊겼어요. 다시 잇는 중…'); again = setTimeout(open, wait); wait = Math.min(15000, wait * 1.7); };
}
const start = (fn) => { hi = fn; ws?.close(); setTimeout(open, ws ? 300 : 0); };
if (await testServer()) { $('test').hidden = false; $('test').addEventListener('click', () => start(async () => ({ test: 'admin' }))); }
const kit = await prepare().catch(() => null); if (!kit) state('로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요');
else { const go = () => { $('out').hidden = false; $('uid').textContent = kit.uid(); $('mine').hidden = !kit.uid(); start(async () => ({ token: await kit.token() })); }; if (kit.any()) go(); else state('로그인하면 관리 화면이 열려요'); $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('uid').textContent); $('copy').textContent = '복사했어요'; } catch (_) { getSelection().selectAllChildren($('uid')); } setTimeout(() => { $('copy').textContent = '복사'; }, 2000); }); $('login').addEventListener('click', () => kit.open(go)); $('out').addEventListener('click', async () => { hi = null; await kit.out(); ws?.close(); location.reload(); }); }
