// 저장: 위치·시간·시점을 이어 두고, 모든 기록을 파일로 내보내고 불러온다.
import { CLOUD_KEYS } from './shared.js?v=230';
const SELF = 'fow:self:v1', GAME = 'mongeul-world';
const KEYS = ['fow:journal:v1', 'fow:bag:v1', 'fow:intro-seen:v1', 'fow:sound:v1', 'fow:fish:v1', 'fow:tent:v1', 'fow:mongsil:v1', 'fow:garden:v1', 'fow:sky:v1', 'fow:cook:v1', 'fow:wood:v1', 'fow:weather:v1', 'fow:diary:v1', 'fow:photos:v1', 'fow:toys:v1', 'fow:seek:v1', 'fow:song:v1', 'fow:home:v1', 'fow:home-stock:v1', 'fow:road:v1', 'fow:rare:v1', 'fow:tower:v1', 'fow:boat:v1', 'fow:bike:v1', 'fow:sled:v1', 'fow:snow:v1', 'fow:gift:v1', 'fow:stamps:v1', 'fow:race:v1', 'fow:glide:v1', 'fow:ship:v1', 'fow:land:v1', 'fow:look:v1', SELF];
let frozen = false; // 불러오기 직후 새로 고칠 때, 옛 상태가 덮어쓰지 않게 막는다
//  함께하기에서는 시간·날씨·집·흙길·등대가 서버의 것이라, 이 브라우저의 기록을 읽지도 쓰지도 않는다
export const MULTI = new URL(location.href).searchParams.get('multi') === '1';
const OURS = ['fow:home:v1', 'fow:road:v1', 'fow:weather:v1', 'fow:tower:v1', 'fow:wood:v1', 'fow:garden:v1'], ours = (k) => MULTI && OURS.includes(k);
export const load = (k) => (ours(k) ? null : localStorage.getItem(k));
/** 저절로 저장하는 것들은 이걸로 쓴다. 기록을 불러오는 중에는 막힌다 */
export const store = (k, v) => { if (frozen || ours(k)) return true; try { localStorage.setItem(k, v); return true; } catch (_) { return false; /* 이번 판에만 */ } };
export function loadSelf(ok) {
  try { const s = JSON.parse(localStorage.getItem(SELF) || 'null'); if (s && [s.x, s.z, s.yaw, s.day].every(Number.isFinite) && s.day >= 0 && s.day < 1 && ok(s.x, s.z)) return s; } catch (_) { /* 처음 자리에서 */ }
  return null;
}
export function startSaving(read) {
  const write = () => { if (frozen) return; try { localStorage.setItem(SELF, JSON.stringify(read())); } catch (_) { /* 저장 불가 시 이번 판에만 */ } };
  setInterval(write, 5000); window.addEventListener('pagehide', write); document.addEventListener('visibilitychange', () => { if (document.hidden) write(); });
  return write;
}
export function exportText() {
  const data = {}; for (const k of KEYS) { const v = localStorage.getItem(k); if (v !== null) data[k] = v; }
  return JSON.stringify({ game: GAME, version: 1, at: new Date().toISOString(), data }, null, 1);
}
export function download() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0'), a = document.createElement('a'), url = URL.createObjectURL(new Blob([exportText()], { type: 'application/json' }));
  a.href = url; a.download = `몽글월드_기록_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
/** 파일 내용을 검사해 돌려준다. 몽글월드 기록이 아니면 null */
export function parse(text) {
  try {
    if (text.length > 3000000) return null; const f = JSON.parse(text); if (f?.game !== GAME || f.version !== 1 || !f.data || typeof f.data !== 'object') return null;
    const data = {}; for (const k of KEYS) { const v = f.data[k]; if (typeof v !== 'string') continue; JSON.parse(v); data[k] = v; }
    return Object.keys(data).length ? { at: new Date(f.at), data } : null;
  } catch (_) { return null; }
}
export function apply(f) {
  const old = Object.fromEntries(KEYS.map((k) => [k, localStorage.getItem(k)])), put = (d) => KEYS.forEach((k) => { if (d[k] == null && k === 'fow:home-stock:v1' && d !== old) return; /* 예전 파일에는 보관 가구가 없다 */ if (d[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, d[k]); });
  frozen = true; try { put(f.data); return true; } catch (_) { try { put(old); } catch (__) { /* 되돌리기 실패 */ } frozen = false; return false; }
}
// ── 계정에 보관하는 기록(account.js). 사진은 뺀다
export const cloudData = () => { const d = {}; for (const k of CLOUD_KEYS) { const v = localStorage.getItem(k); if (v !== null) d[k] = v; } return d; };
/** 바뀌었는지 견주는 값. 늘 바뀌는 위치·날씨는 빼고 본다 */
export function cloudSum(d) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const k of CLOUD_KEYS) { if (k === SELF || k === 'fow:weather:v1' || d[k] === undefined) continue; const s = k + d[k]; for (let i = 0; i < s.length; i += 1) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } } return `${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`; }
export function applyCloud(d) {
  const old = cloudData(), put = (q) => CLOUD_KEYS.forEach((k) => { if (typeof q[k] === 'string') localStorage.setItem(k, q[k]); else localStorage.removeItem(k); });
  frozen = true; try { put(d); return true; } catch (_) { try { put(old); } catch (__) { /* 되돌리기 실패 */ } frozen = false; return false; }
}
/** 게임이 고쳐 쓰기 전, 켜자마자의 기록 */
export const atStart = cloudData();
