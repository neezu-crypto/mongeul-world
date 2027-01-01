// 접속자 집계(보내는 쪽). 하루에 한 브라우저가 한 항목을 한 번만 센다.
//  이름·계정·위치는 보내지 않고, 구분하는 번호도 만들지 않는다. 언제 왔고 오늘 무엇을 세었는지는 이 브라우저에만 적는다.
import { KEYS, MINUTES, dayOf } from './counts.js?v=228';
import { SERVER } from './where.js?v=228';
const KEY = 'fow:count:v1', q = new URL(location.href).searchParams;
const off = () => { try { return !SERVER || !navigator.sendBeacon || navigator.globalPrivacyControl === true || q.get('film') === '1' || localStorage.getItem('fow:count-off') === '1'; } catch (_) { return true; } }; // 저장이 막힌 브라우저는 열 때마다 새로 온 것이 되므로 세지 않는다
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && /^\d{4}-\d\d-\d\d$/.test(s.d) && Array.isArray(s.s)) return { d: s.d, s: s.s.filter((k) => KEYS.includes(k)), t: +s.t > 0 ? +s.t : 0 }; } catch (_) { /* 처음 */ } return null; };
const quiet = off(), wait = new Set(); let day = '', played = 0, timer = 0;
function send() {
  clearTimeout(timer); timer = 0; if (quiet || !day) return; const was = read(), done = was?.d === day ? was.s : [], L = [...wait].filter((k) => !done.includes(k)); wait.clear();
  if (L.length && !off()) { try { if (navigator.sendBeacon(`${SERVER}/count`, JSON.stringify(L))) done.push(...L); } catch (_) { /* 못 보내면 세지 않는다 */ } }
  try { localStorage.setItem(KEY, JSON.stringify({ d: day, s: done, t: Math.round(Math.max(played, was?.d === day ? was.t : 0)) })); } catch (_) { /* 저장 불가 */ }
}
/** 날이 바뀌었으면 그날 처음 온 것으로 센다 */
function roll() { const d = dayOf(Date.now()); if (d === day) return; if (day) send(); const was = read(); day = d; played = was?.d === d ? was.t : 0; add('day'); if (was && was.d < d) { add('back'); if (was.d === dayOf(Date.now() - 864e5)) add('next'); } }
function add(k) { if (quiet || wait.has(k)) return; const was = read(); if (was?.d === day && was.s.includes(k)) return; wait.add(k); if (!timer && (k === 'day' || k === 'm5' || k === 'phone' || k === 'nogl')) timer = setTimeout(send, 1500); }
export function count(...L) { if (quiet) return; roll(); for (const k of L) add(k); }
const seen = new Set(); let seenDay = '';
/** 게임을 하는 동안 장면마다 부른다. dt: 지난 시간(초), doing: { 항목: 하고 있는가 } */
export function playing(dt, doing) {
  if (quiet) return; roll(); if (seenDay !== day) { seen.clear(); seenDay = day; count(q.get('multi') === '1' ? 'multi' : 'solo'); } played += Math.min(1, Math.max(0, dt)); for (const k in MINUTES) if (played >= MINUTES[k] * 60 && !seen.has(k)) { seen.add(k); add(k); }
  for (const k in doing) if (doing[k] && !seen.has(k)) { seen.add(k); add(k); }
}
if (!quiet) { addEventListener('pagehide', send); document.addEventListener('visibilitychange', () => { if (document.hidden) send(); }); }
/** 운영자의 브라우저는 세지 않는다 */
export function leaveOut() { try { localStorage.setItem('fow:count-off', '1'); } catch (_) { /* 저장 불가 */ } }
