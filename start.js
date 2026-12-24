// 게임을 켜기 전에 이 기기에서 할 수 있는지 본다. 할 수 없으면 까닭을 알려 주고, 무거운 파일은 받지 않는다.
const box = document.getElementById('loading'), phone = () => { const u = navigator.userAgent; return /Android|iPhone|iPad|iPod|Mobile/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) || (navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer: fine)').matches); }; // 아이패드는 맥이라고 적어 보낸다. 휴대폰의 'PC 화면으로 보기'는 마우스가 없는 것으로 알아본다
const draws = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch (_) { return false; } };
function tell(lines, buttons) {
  box.querySelector('.puff').style.animation = 'none'; for (const p of box.querySelectorAll('p')) p.remove(); box.style.padding = '0 24px';
  for (const t of lines) { const p = document.createElement('p'); p.textContent = t; box.append(p); } const row = document.createElement('p'); row.className = 'startRow'; box.append(row);
  for (const [t, fn] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bagBtn'; b.textContent = t; b.addEventListener('click', () => fn(b)); row.append(b); }
}
const again = ['새로 고침', () => location.reload()], copy = ['주소 복사하기', async (b) => { const at = location.href.split('#')[0]; try { await navigator.clipboard.writeText(at); b.textContent = '복사했어요'; } catch (_) { b.textContent = at; b.style.userSelect = 'text'; } }];
let going = false;
function go() { if (going) return; going = true; import('./game.js?v=191').catch((e) => { console.error(e); tell(['게임을 불러오지 못했어요.', '인터넷 연결을 확인하고 새로 고쳐 주세요.'], [again]); }); }
//  휴대폰과 태블릿은 지원하지 않는다. 어느 주소로 들어와도 안내만 보이고 게임도 첫 화면도 받지 않는다
if (phone()) tell(['PC에서 플레이해 주세요', '몽글월드는 키보드와 마우스로 걷는 게임이라 휴대폰과 태블릿에서는 할 수 없어요. 주소를 복사해 두었다가 컴퓨터에서 열어 주세요.'], [copy]);
else if (!draws()) tell(['이 브라우저에서는 3D 화면을 그릴 수 없어요.', '브라우저 설정에서 하드웨어(그래픽) 가속을 켜거나, 최신 크롬·웨일·엣지로 열어 주세요.'], [again, copy]);
//  주소에 정해 둔 것이 없으면 첫 화면부터. 게임은 고른 뒤에 받는다
else if (['solo', 'multi', 'gift'].some((k) => new URL(location.href).searchParams.has(k))) go();
else import('./menu.js?v=191').then((m) => { m.openMenu(document.getElementById('front')); box.hidden = true; }).catch((e) => { console.error(e); tell(['화면을 불러오지 못했어요.', '인터넷 연결을 확인하고 새로 고쳐 주세요.'], [again]); });
