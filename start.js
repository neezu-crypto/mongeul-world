// 게임을 켜기 전에 이 기기에서 할 수 있는지 본다. 할 수 없으면 까닭을 알려 주고, 무거운 파일은 받지 않는다.
import { begin, clear } from './opening.js?v=223'; import { count } from './count.js?v=223'; // 접속자 집계: 하루에 한 브라우저 한 번
const box = document.getElementById('loading'), phone = () => { const u = navigator.userAgent; return /Android|iPhone|iPad|iPod|Mobile/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) || (navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer: fine)').matches); }; // 아이패드는 맥이라고 적어 보낸다. 휴대폰의 'PC 화면으로 보기'는 마우스가 없는 것으로 알아본다
const draws = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch (_) { return false; } };
function tell(lines, buttons) {
  clear(); box.classList.remove('soon');   box.querySelector('.puff').style.animation = 'none'; for (const p of box.querySelectorAll('p')) p.remove(); box.style.padding = '0 24px';
  for (const t of lines) { const p = document.createElement('p'); p.textContent = t; box.append(p); } const row = document.createElement('p'); row.className = 'startRow'; box.append(row);
  for (const [t, fn] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bagBtn'; b.textContent = t; b.addEventListener('click', () => fn(b)); row.append(b); }
}
const again = ['새로 고침', () => location.reload()], copy = ['주소 복사하기', async (b) => { const at = location.href.split('#')[0]; try { await navigator.clipboard.writeText(at); b.textContent = '복사했어요'; } catch (_) { b.textContent = at; b.style.userSelect = 'text'; } }];
let going = false;
function go() { if (going) return; going = true; import('./game.js?v=223').catch((e) => { console.error(e); tell(['게임을 불러오지 못했어요.', '인터넷 연결을 확인하고 새로 고쳐 주세요.'], [again]); }); }
//  휴대폰과 태블릿은 지원하지 않는다. 어느 주소로 들어와도 안내만 보이고 게임도 첫 화면도 받지 않는다
count(); if (phone()) { count('phone'); tell(['PC에서 플레이해 주세요', '몽글월드는 키보드와 마우스로 걷는 게임이라 휴대폰과 태블릿에서는 할 수 없어요. 주소를 복사해 두었다가 컴퓨터에서 열어 주세요.'], [copy]); }
else if (!draws()) { count('nogl'); tell(['이 브라우저에서는 3D 화면을 그릴 수 없어요.', '브라우저 설정에서 하드웨어(그래픽) 가속을 켜거나, 최신 크롬·웨일·엣지로 열어 주세요.'], [again, copy]); }
//  주소에 정해 둔 것이 없으면 첫 화면부터. 게임은 고른 뒤에 받는다
else if (new URL(location.href).searchParams.get('film') === '1') {
  //  시네마틱 모드: 게임 기록(fow:…)은 이 상자에만 읽고 쓴다. 저장된 월드는 읽지도 바꾸지도 않는다
  const has = Storage.prototype, real = { get: has.getItem, set: has.setItem, del: has.removeItem }, mine = (k) => String(k).startsWith('fow'), tray = new Map(Object.entries({ 'fow:land:v1': { me: 3, all: 3 }, 'fow:weather:v1': { left: 900, rains: 1, bows: 1, snows: 1 }, 'fow:mongsil:v1': { pal: 'c1', list: { c1: { p: 10, name: '' } } }, 'fow:bag:v1': [{ type: 'bike', n: 1 }, { type: 'sled', n: 1 }], 'fow:intro-seen:v1': 1 }).map(([k, v]) => [k, JSON.stringify(v)]));
  has.getItem = function getItem(k) { return mine(k) ? tray.get(String(k)) ?? null : real.get.call(this, k); }; has.setItem = function setItem(k, v) { if (mine(k)) tray.set(String(k), String(v)); else real.set.call(this, k, v); }; has.removeItem = function removeItem(k) { if (mine(k)) tray.delete(String(k)); else real.del.call(this, k); }; go();
} else if (['solo', 'multi', 'gift'].some((k) => new URL(location.href).searchParams.has(k))) begin(box).then(go); // 시그니처 오프닝이 흐르는 동안 월드를 불러온다
else import('./menu.js?v=223').then((m) => { m.openMenu(document.getElementById('front')); box.hidden = true; }).catch((e) => { console.error(e); tell(['화면을 불러오지 못했어요.', '인터넷 연결을 확인하고 새로 고쳐 주세요.'], [again]); });
