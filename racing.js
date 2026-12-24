// 자전거 경주의 규칙. 혼자 할 때는 화면이, 함께할 때는 서버가 같은 규칙을 돌린다.
//  지점을 지났는지는 이미 받은 걷기 소식으로 판정하므로 달리는 동안 따로 보내는 것이 없다
import { RACE } from './shared.js?v=189';
const gap = (p, x, z) => Math.hypot(p[0] - x, p[1] - z);
/** now 시각(ms), pos(id) → [x, z, 자전거를 탔는가] 또는 null, say(받는 사람들 또는 null(모두), 소식), wait 모이는 시간 */
export function createRacing({ now, pos, say, wait = 0 }) {
  let R = null; const ids = () => [...R.on.keys()], live = () => [...R.on.values()].filter((q) => !q.t && !q.out).length, ready = (p) => p && p[2] && gap(p, RACE.x, RACE.z) < RACE.BOX;
  const card = () => (R ? R.st === 'wait' ? { st: 'wait', left: Math.max(0, R.at - now()), l: ids() } : { st: 'busy' } : { st: 'free' });
  const finish = () => { const l = [...R.on].map(([id, q]) => [id, q.t]).sort((a, b) => (a[1] || 1e9) - (b[1] || 1e9)), was = ids(); R = null; say(was, { st: 'end', l }); say(null, card()); };
  /** 모이는 자리에 서기. 안 되면 까닭 */
  function join(id) { const p = pos(id); if (R && R.st !== 'wait') return 'busy'; if (!p || gap(p, RACE.x, RACE.z) >= RACE.BOX) return 'far'; if (!p[2]) return 'bike'; if (R?.on.has(id)) return ''; R ||= { st: 'wait', at: now() + wait, on: new Map() }; R.on.set(id, { n: 0, t: 0, out: false, off: 0 }); say(null, card()); return ''; }
  /** 그만두기, 나가기, 순간이동 */
  function drop(id) { const q = R?.on.get(id); if (!q || q.t) return; if (R.st === 'run') { if (q.out) return; q.out = true; say(ids(), { st: 'out', id }); if (!live()) finish(); return; } R.on.delete(id); if (R.st === 'ready') say([id], { st: 'out', id }); if (!R.on.size) R = null; say(null, card()); }
  /** 다 모였을 때 기다리지 않고 바로 */
  const go = (id) => { if (R?.st === 'wait' && R.on.has(id)) R.at = Math.min(R.at, now()); };
  function tick() {
    if (!R) return; const t = now();
    if (R.st === 'wait') { for (const id of ids()) if (!ready(pos(id))) { say([id], { st: 'out', id, far: 1 }); drop(id); if (!R) return; } if (t >= R.at) { R.st = 'ready'; R.at = t + RACE.READY; say(null, card()); say(ids(), { st: 'ready', left: RACE.READY, l: ids() }); } return; }
    if (R.st === 'ready') { if (t < R.at) return; for (const id of ids()) if (!ready(pos(id))) { say([id], { st: 'out', id, far: 1 }); drop(id); if (!R) return; } R.st = 'run'; R.at = t; R.first = 0; say(ids(), { st: 'go' }); return; }
    for (const [id, q] of [...R.on]) {
      if (q.t || q.out) continue; const p = pos(id); if (!p?.[2]) { q.off ||= t; if (t - q.off > RACE.OFF) { drop(id); if (!R) return; } continue; } q.off = 0; const c = RACE.cps[q.n]; if (gap(p, c[0], c[1]) > RACE.R) continue;
      q.n += 1; if (q.n === RACE.cps.length) { q.t = Math.max(1, Math.round(t - R.at)); R.first ||= t; } say(ids(), { st: 'cp', id, n: q.n, ...(q.t ? { ms: q.t } : {}) });
    }
    if (!live() || t - R.at > RACE.MAX || (R.first && t - R.first > RACE.LATE)) finish();
  }
  return { join, drop, go, tick, card, has: (id) => !!R?.on.has(id) };
}
