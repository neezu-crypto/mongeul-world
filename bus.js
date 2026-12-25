// 함께하기의 통로. 혼자 하기에서는 multi가 false라 아무도 쓰지 않는다. net.js가 연결되면 빈 함수를 채운다.
import { MULTI } from './save.js?v=202';
const jobs = new Map(); let n = 1;
const WHY = { role: '이 일을 할 권한이 없어요', own: '다른 사람이 놓은 것이라 손대지 않을게요', late: '방금 다른 사람이 먼저 했어요', full: '월드에 이 물건이 가득해요. 다른 것을 거둔 뒤에 놓을 수 있어요', cap: '혼자 놓을 수 있는 만큼 다 놓았어요', spot: '여기에는 놓을 수 없어요', slow: '조금 천천히 해 주세요', far: '조금 더 가까이 가 주세요', sown: '심은 사람만 거두거나 파낼 수 있어요', two: '꽃밭에는 한 사람이 두 칸까지 심을 수 있어요', yard: '다른 사람의 집 앞마당이에요. 집주인만 할 수 있어요', bird: '둥지를 놓은 사람에게 온 선물이에요', today: '오늘은 장식을 세 개 다 걸었어요. 내일 아침 6시부터 또 걸 수 있어요', lost: '연결이 끊겨서 되돌렸어요' };
/** 남의 자리: AHEAD초까지 앞질러 어림하고, FAR미터 넘게 벌어졌을 때만 그 자리로 바로 옮긴다 */
export const AHEAD = 1.7, EASE = 0.18, FAR = 18;
/** 어긋난 거리를 줄인다. 작으면 살며시, 크면 뛰어가듯 따라잡고 한 번에 건너뛰지 않는다 */
export const settle = (o, dt) => { const d = Math.hypot(o.ex, o.ez); if (d > 0) { const k = 1 - Math.min(d * (1 - Math.exp(-dt / EASE)), (3 + d * 0.9) * dt) / d; o.ex *= k; o.ez *= k; } };
/** 마지막 장면 뒤로 더 갔을 시간(초). 새 소식이 올 때 이만큼 앞당겨 이어 그려야 한 장면씩 멈칫하지 않는다. at: 앞 소식이 온 때 */
export const since = (at, now) => { const k = (t) => Math.max(0, Math.min(AHEAD, (t - at) / 1000)); return k(now) - k(Math.min(now, Math.max(at, bus.frame))); };
export const bus = {
  frame: 0, // 이번 장면이 화면에 나오는 때
  multi: MULTI, id: -1, pid: '', post: () => false, days: () => null, folk: () => [], can: () => true, may: () => true, toast() {}, sound: null, ears: null,
  /** 서버에 묻고 답을 기다린다. 안 된다고 하면 no(까닭)로 미리 치른 것을 되돌린다 */
  ask(o, job = {}) { const q = n++; if (!bus.post({ ...o, q })) { bus.toast('연결을 다시 잇는 중이에요. 잠시만 기다려 주세요'); return false; } jobs.set(q, job); return true; },
  /** 내가 물은 것의 답이면 그 일을 돌려준다 */
  done(m) { if (m.by !== bus.id || !jobs.has(m.q)) return null; const j = jobs.get(m.q); jobs.delete(m.q); return j; },
  nah(m) { const j = jobs.get(m.q); jobs.delete(m.q); bus.toast(WHY[m.why] || '지금은 할 수 없어요'); j?.no?.(m.why); },
  lost() { const L = [...jobs.values()]; jobs.clear(); for (const j of L) j.no?.('lost'); },
  event: (k, o) => bus.multi && bus.post({ t: 'x', k, ...o }),
  /** 밖에 있는 다른 사람들 가운데 내가 여기서 가장 가까운가 / 나 말고 볼 사람이 있는가 */
  ghost: false, first(x, z) { const p = bus.ears; if (!bus.multi || !p) return true; if (bus.ghost) return !bus.folk().length; if (bus.away()) return false; const d = Math.hypot(p.x - x, p.z - z); for (const q of bus.folk()) if (!q.hid) { const e = Math.hypot(q.x - x, q.z - z); if (e < d - 0.01 || (Math.abs(e - d) <= 0.01 && q.id < bus.id)) return false; } return true; },
  /** 남의 집 앞마당이면 그 집 이름(○○ 님의 집), 아니면 빈 글자. house.js가 채운다 */
  yard: () => '',
  /** 주인 이름표(번호 → 이름). 방송 모드이거나 숨긴 사람이면 이름 대신 '다른 사람'. net.js가 채운다 */
  names: new Map(), veiled: () => false,
  nameOf(o, n = '') { const s = bus.names.has(o) ? bus.names.get(o) : n; return s && !bus.veiled() ? `${s} 님` : '다른 사람'; },
  /** 물건 앞에 붙이는 말: '내 ', '○○ 님의 '. 혼자 하기에서는 없다 */
  whose: (o, n) => (!bus.multi ? '' : o && o === bus.pid ? '내 ' : `${bus.nameOf(o, n)}의 `),
  watched: (x, z, r = 50) => bus.folk().filter((q) => !q.hid && Math.hypot(q.x - x, q.z - z) < r).map((q) => q.id).join(), away: () => false,
  /** 남이 낸 소리: 멀수록 작게 */
  hear(x, z, fn, far = 28) { const p = bus.ears; if (!p || !bus.sound || document.hidden) return; const d = Math.hypot(p.x - x, p.z - z); if (d < far) bus.sound.at((1 - d / far) ** 1.4, fn); },
};
