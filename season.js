// 철마다 달라지는 것의 스위치. 늘 읽히는 파일이라 작게 두고, 모양과 놀거리(xmas.js)는 철일 때만 불러온다.
//  혼자 하기는 컴퓨터 날짜로 들어올 때 한 번, 함께하기는 서버가 알려 준 대로. 켜진 것은 다음에 들어올 때까지 그대로 둔다
import { MULTI } from './save.js?v=202';
import { xmasDay } from './shared.js?v=202';
const film = new URL(location.href).searchParams.get('film') === '1', q = film ? new URL(location.href).searchParams.get('xmas') || 'off' : /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? new URL(location.href).searchParams.get('xmas') : null, waits = []; // 이 Mac에서만: ?xmas=on, ?xmas=off로 시험한다. 시네마틱 모드는 철을 타지 않게 꺼 두고 &xmas=on일 때만 켠다
export const season = {
  xmas: !MULTI && (q ? q === 'on' : xmasDay(Date.now()) > 0),
  /** 켜지면(이미 켜졌으면 바로) 한 번 부른다 */
  onXmas(fn) { if (season.xmas) fn(); else waits.push(fn); },
  light() { if (season.xmas) return; season.xmas = true; for (const fn of waits.splice(0)) fn(); },
};
/** 산타 모자. (x, y)는 챙의 가운데, s는 챙의 반 너비 */
export function santa(c, x, y, s, line = '#764C37') {
  c.save(); c.translate(x, y); c.scale(s / 80, s / 80); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 8; c.strokeStyle = line;
  const g = c.createLinearGradient(-60, -80, 70, 10); g.addColorStop(0, '#ff8d80'); g.addColorStop(0.55, '#e5564f'); g.addColorStop(1, '#c43f42'); c.fillStyle = g;
  c.beginPath(); c.moveTo(-72, 0); c.bezierCurveTo(-74, -46, -40, -80, 6, -78); c.bezierCurveTo(52, -76, 74, -40, 72, 0); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-8, -78); c.bezierCurveTo(-60, -82, -104, -64, -112, -24); c.bezierCurveTo(-94, -34, -82, -34, -66, -28); c.bezierCurveTo(-58, -46, -40, -58, -14, -58); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(-112, -14, 19, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-86, -17, 172, 34, 17); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(160,130,120,.35)'; c.lineWidth = 4; for (const a of [-52, -18, 18, 52]) { c.beginPath(); c.arc(a, 2, 8, 0.4, 2.4); c.stroke(); } c.restore();
}
