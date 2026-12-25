// 숨바꼭질: 친구가 된 몽실이가 나무 뒤에 숨고, 웃음소리와 살짝 내민 얼굴을 따라 찾는다. 지는 일은 없다.
import { store } from './save.js?v=205';
const KEY = 'fow:seek:v1', COUNT = 5.2, LONG = 110, R = (a, b) => a + Math.random() * (b - a);
const FOUND = ['까르르 웃어요', '깜짝 놀라 폴짝 뛰어요', '들켰다며 품에 쏙 안겨요', '더 놀자고 빙글빙글 돌아요'];

export function createSeek(g) {
  const { player, toast, sound, calm } = g, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), el = document.getElementById('seek'), S = { found: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Number.isFinite(s?.found) && s.found >= 0) S.found = Math.floor(s.found); } catch (_) { /* 처음부터 */ }
  let P = null; // { m, phase: count|hide|out, t, tree, spot, out, giggle }
  const name = () => g.mong().nameOf(P.m), josa = (s, a, b) => { const k = s.charCodeAt(s.length - 1) - 0xac00; return k >= 0 && k < 11172 && k % 28 ? a : b; };
  function spots() {
    const list = []; for (const q of g.trees()) { const d = dist(q, player); if (d < 12 || d > 34) continue; const ax = (q.x - player.x) / d, az = (q.z - player.z) / d, x = q.x + ax * (q.r + 0.5), z = q.z + az * (q.r + 0.5); let ok = g.groundAt(x, z) > g.waterY + 0.25; for (let i = 1; ok && i < 8; i += 1) ok = g.groundAt(player.x + (q.x - player.x) * i / 8, player.z + (q.z - player.z) * i / 8) > g.waterY + 0.05; if (ok) list.push({ q, x, z, sx: -az, sz: ax }); }
    return list;
  }
  function start(m) {
    if (P || !m) return false; const M = g.mong(); if (M.asleep(m)) { toast('자고 있어요. 깨면 같이 놀아요'); return false; } const list = spots(); if (list.length < 3) { toast('숨을 나무가 모자라요. 숲 가까이에서 놀아요'); return false; }
    g.busy(); P = { m, phase: 'count', t: 0, n: 0, x: player.x, z: player.z, spot: list[Math.floor(Math.random() * list.length)], giggle: 0, lean: 0 }; el.classList.add('on'); sound.mong('happy'); return true;
  }
  function stop(quiet) { if (!P) return; const { m } = P; P = null; el.classList.remove('on'); m.home = g.mong().spot(m); m.goal = null; m.stuck = 0; if (!quiet) toast('숨바꼭질을 마쳤어요'); }
  function giveUp() { if (!P || P.phase !== 'hide') return false; P.phase = 'out'; P.t = 0; P.m.stuck = 0; toast(`못 찾겠다 꾀꼬리! ${name()}${josa(name(), '이', '가')} 달려 나와요`, 3200); sound.mong('happy'); g.mong().emote('note', ...g.mong().top(P.m), 3); return true; }
  function find() {
    const { m } = P, sec = P.t, n = name(), M = g.mong(); S.found += 1; store(KEY, JSON.stringify(S)); g.note('seek', 1); P.phase = 'found'; P.t = 0; m.stuck = 0; M.emote('wow', ...M.top(m)); sound.mong('happy'); sound.chime(sec < 25);
    if (!M.warmUp(m, 1)) toast(`🙌 찾았다! ${n}${josa(n, '이', '가')} ${FOUND[S.found % FOUND.length]}`, 3600); g.cheer();
  }
  /** 숨은 몽실이의 움직임. 숨바꼭질 중인 몽실이가 아니면 null */
  function hiding(m, d, t, dt, go) {
    if (!P || P.m !== m) return null; const M = g.mong(), s = P.spot; m.react = 0; m.scare = 0;
    if (P.phase === 'count') { if (P.t > 1.1) { m.x = s.x; m.z = s.z; } m.vx = m.vz = 0; return 'happy'; }
    if (P.phase === 'out') { if (d < 2.2 || P.t > 14 || m.stuck > 2.5) { stop(true); M.act(m, 'happy', 2); M.emote('heart', ...M.top(m), 2); return 'happy'; } go(m, player.x, player.z, 5.2, dt); return 'walk'; }
    if (P.phase === 'found') { const b = M.beside(m); if (Math.hypot(b.x - m.x, b.z - m.z) < 0.4 || P.t > 2 || m.stuck > 0.6) { stop(true); M.act(m, 'happy', 2.6); M.emote('heart', ...M.top(m), 5); return 'happy'; } go(m, b.x, b.z, 4.5, dt); return 'walk'; } // 들키면 옆으로 폴짝 나온다
    //  숨은 자리는 술래와 나무를 잇는 선의 반대쪽. 술래가 돌면 살금살금 따라 돌다가, 가까이 오면 멈춘다
    const q = s.q; if (d > 7) { const k = dist(q, player) || 1, ax = (q.x - player.x) / k, az = (q.z - player.z) / k, e = Math.min(1, dt * 1.1); s.sx += (-az - s.sx) * e; s.sz += (ax - s.sz) * e; const bx = s.sz, bz = -s.sx, l = Math.hypot(bx, bz) || 1; s.x = q.x + bx / l * (q.r + 0.5); s.z = q.z + bz / l * (q.r + 0.5); }
    const w = (t * 0.32 + m.i) % 2, peek = d < 7 ? 0.25 : Math.max(0, Math.sin(w * 3.1416)) * (Math.floor(t * 0.16) % 2 ? 1 : -1); P.lean += ((w < 1 ? peek : 0) - P.lean) * Math.min(1, dt * 3); m.x = s.x + s.sx * P.lean * 1.15; m.z = s.z + s.sz * P.lean * 1.15; m.vx = m.vz = 0; m.moving = false; return Math.abs(P.lean) > 0.4 ? 'wow' : 'shy';
  }
  function update(t, dt) {
    if (!P) return; P.t += dt; if (g.away()) { stop(true); return; }
    if (P.phase === 'count') { player.x = P.x; player.z = P.z; const n = Math.min(3, Math.floor((P.t - 0.9) / 1.2) + 1); if (n !== P.n && n > 0) { P.n = n; el.dataset.n = ['', '하나', '둘', '셋'][n]; el.firstElementChild.textContent = el.dataset.n; sound.wood('skip', n * 2); } if (P.t > COUNT) { P.phase = 'hide'; P.t = 0; P.giggle = 5; el.classList.remove('on'); el.firstElementChild.textContent = ''; toast('🙈 다 숨었니? 웃음소리를 따라가 봐요', 3600); } return; }
    if (P.phase !== 'hide') return; const { m } = P, d = dist(m, player), yaw = g.camYaw(), ahead = -Math.sin(yaw) * (m.x - player.x) - Math.cos(yaw) * (m.z - player.z);
    if (d < 3 && ahead > d * 0.35) { find(); return; } if (d > 80) { giveUp(); return; }
    if ((P.giggle -= dt) < 0) { P.giggle = R(6, 9.5); sound.giggle(Math.max(0.15, 1 - d / 42), Math.max(-1, Math.min(1, (Math.cos(yaw) * (m.x - player.x) - Math.sin(yaw) * (m.z - player.z)) / (d || 1)))); g.mong().emote('note', m.x, m.y + m.size * (P.t > 40 ? 1.9 : 1.1), m.z, P.t > 40 ? 3 : 1); if (P.t > 40 && !P.told) { P.told = true; toast('나무 위로 떠오르는 음표를 찾아봐요', 3200); } }
    if (P.t > LONG) giveUp();
  }
  return { S, start, stop, giveUp, hiding, update, get on() { return !!P; }, get phase() { return P?.phase || null; }, get who() { return P?.m || null; }, get counting() { return P?.phase === 'count'; }, prompt: () => (P?.phase === 'count' ? '눈을 꼭 감고 셋까지 세요' : '') };
}
