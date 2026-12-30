// 자전거 경주의 화면: 출발문과 도착문, 지나갈 깃발, 시간과 순위. 규칙은 racing.js
import * as THREE from './vendor/three.module.min.js';
import { RACE } from './shared.js?v=225';
import { MULTI, store } from './save.js?v=225';
import { createRacing } from './racing.js?v=225'; import { createRaceline } from './raceline.js?v=225';
const KEY = 'fow:race:v1', PI = Math.PI, CP = RACE.cps, LAST = CP.length;
export const lap = (ms) => { const s = Math.floor(ms / 100) / 10, m = Math.floor(s / 60); return m ? `${m}분 ${(s - m * 60).toFixed(1)}초` : `${s.toFixed(1)}초`; };
export function createRace(g) {
  const { scene, player, kit, heightAt, sound, toast, calm } = g; let best = 0, runs = 0, st = 'free', on = false, me = 'me', left = 0, stamp = 0, l = [], got = new Map(), n = 0, count = 0, doneAt = 0, lentAt = 0, told = '', asked = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Number.isFinite(s?.best) && s.best > 20000) best = s.best; if (Number.isInteger(s?.runs) && s.runs >= 0) runs = s.runs; } catch (_) { /* 처음 */ }
  const clock = () => performance.now(), post = (a) => g.post({ t: 'race', a });
  const core = MULTI ? null : createRacing({ now: clock, pos: () => [player.x, player.z, g.bike().on], say: (ids, m) => hear(m, 'me') });

  // ───────── 문 ─────────
  function arch(x, z, dir, words, color) {
    const m = new THREE.Group(), c = Math.cos(dir), s = Math.sin(dir), y = heightAt(x, z), side = (u) => heightAt(x + c * u, z - s * u) - y, W = 3.1, top = 3.5;
    m.add(kit.piece((b) => {
      for (const u of [-1, 1]) { b.log(0, [u * W, side(u * W) - 0.4, 0], [u * W, top + 0.3, 0], 0.12, { n: 9, color: 0xf7ead0 }); b.put(0, 'plain', new THREE.SphereGeometry(0.19, 12, 9), { at: [u * W, top + 0.42, 0], color }); b.put(0, 'stone', new THREE.CylinderGeometry(0.34, 0.42, 0.3, 11), { at: [u * W, side(u * W) + 0.08, 0], color: 0xd6cec2 }); }
      for (let i = 0; i < 11; i += 1) { const q = (i / 10 - 0.5) * 2; b.put(0, 'plain', new THREE.ConeGeometry(0.17, 0.36, 3), { at: [q * (W - 0.3), top - 0.98 - 0.16 * (1 - q * q), 0], rot: [PI, 0, 0], scale: [1, 1, 0.2], color: [0xef8f7d, 0xf6cf6a, 0x86c9bd, 0xfff6e2][i % 4] }); }
    }));
    const tex = g.makeTexture(1024, 160, (k) => { k.fillStyle = '#fffaf0'; k.fillRect(0, 0, 1024, 160); for (let i = 0; i < 32; i += 1) for (const r of [0, 1]) { k.fillStyle = (i + r) % 2 ? '#6b4f42' : '#fffaf0'; k.fillRect(i * 32, r * 14, 32, 14); k.fillRect(i * 32, 132 + r * 14, 32, 14); } k.fillStyle = '#6b4f42'; k.font = '700 72px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(words, 512, 83); });
    const mat = new THREE.MeshBasicMaterial({ map: tex }), geo = new THREE.PlaneGeometry(W * 2, W * 2 * 160 / 1024); for (const f of [0, 1]) { const q = new THREE.Mesh(geo, mat); q.rotation.y = f * PI; q.position.set(0, top - 0.32, f ? -0.03 : 0.03); m.add(q); }
    m.position.set(x, y, z); m.rotation.y = dir; scene.add(m); return { m, mat, x, z, posts: [-1, 1].map((u) => [x + c * u * W, z - s * u * W]), obs: null };
  }
  const E = CP[LAST - 1], gates = [arch(RACE.x, RACE.z, RACE.dir, '출 발', 0x86c9bd), arch(E[0], E[1], RACE.end, '도 착', 0xef8f7d)];
  /** 예전에 그 자리에 지은 집이 있으면 문은 세우지 않는다. 경주는 그대로 할 수 있다 */
  function settle() { for (const q of gates) { const free = !g.homes().some((h) => Math.hypot(h.x - q.x, h.z - q.z) < 7.5); if (free === !!q.obs) continue; q.m.visible = free; if (free) q.obs = q.posts.map(([x, z]) => g.addObstacle(x, z, 0.3)); else { q.obs.forEach(g.dropObstacle); q.obs = null; } } }
  settle(); let look = 0;
  //  지나갈 자리: 길 양옆의 깃발 한 쌍과 바닥의 둥근 빛
  const poles = kit.piece((b) => { for (const u of [-1, 1]) { b.log(0, [u * 2.7, -0.8, 0], [u * 2.7, 2.5, 0], 0.055, { n: 7, color: 0xfff6e2 }); b.box(0, 'plain', [0.8, 0.5, 0.04], { at: [u * 3.12, 2.2, 0], color: u < 0 ? 0xef8f7d : 0xf6cf6a }); } }), glow = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.45, 40), new THREE.MeshBasicMaterial({ color: 0xffdf8a, transparent: true, opacity: 0.6, depthWrite: false })); glow.rotation.x = -PI / 2; poles.visible = glow.visible = false; scene.add(poles, glow);
  const line = createRaceline({ scene, calm, tint: g.tint, far: g.far, waterY: g.waterY, floor: g.floor, homes: g.homes });
  function aim(i) {
    line.aim(i); const c = CP[i]; poles.visible = glow.visible = !!c && i < LAST - 1; g.marks.got('race', null); if (!c) return; const a = CP[i - 1] || [RACE.x, RACE.z], b = CP[i + 1] || c, y = heightAt(c[0], c[1]); poles.position.set(c[0], y, c[1]); poles.rotation.y = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); glow.position.set(c[0], y + 0.14, c[1]); g.marks.got('race', c, i === LAST - 1 ? '도착' : `${i + 1} / ${LAST}`);
  }

  // ───────── 화면 글 ─────────
  const hud = document.getElementById('race'), big = document.createElement('b'), small = document.createElement('span'), pop = document.getElementById('racePop'); hud.append(big, small); let shut = 0;
  const say = (a, b, c = false) => { hud.classList.toggle('count', c); const k = `${a}|${b}`; if (k === told) return; told = k; big.textContent = a; small.textContent = b; }, show = (v) => { if (hud.hidden === v) hud.hidden = !v; };
  const nameOf = (id) => (id === me ? '나' : g.nameOf(id)), rank = () => { const mine = got.get(me); if (!mine) return 1; let r = 1; for (const [id, q] of got) if (id !== me && !q.out && (q.n > mine.n || (q.n === mine.n && q.at < mine.at))) r += 1; return r; };
  function result(rows, note) {
    const h = document.createElement('b'), ol = document.createElement('ol'), p = document.createElement('p'); h.textContent = rows.length > 1 ? '경주가 끝났어요' : rows[0]?.[1] ? '완주했어요!' : '경주를 마쳤어요';
    rows.forEach(([id, ms], i) => { const li = document.createElement('li'), a = document.createElement('i'), b = document.createElement('span'), c = document.createElement('em'); a.textContent = ms ? ['🥇', '🥈', '🥉'][i] || `${i + 1}` : '·'; b.textContent = nameOf(id); c.textContent = ms ? lap(ms) : '쉬어 갔어요'; if (id === me) li.className = 'me'; li.append(a, b, c); ol.append(li); }); p.textContent = note;
    pop.replaceChildren(h, ol, p); pop.classList.add('on'); clearTimeout(shut); shut = setTimeout(() => pop.classList.remove('on'), 9000);
  }
  const over = () => { on = false; aim(-1); show(false); g.bike().hold(false); lentAt = clock() + 20000; };

  // ───────── 소식 ─────────
  function hear(m, id) {
    me = id; if (m.no) { asked = 0; toast({ busy: '지금 경주가 한창이에요. 끝나면 이어서 할 수 있어요', far: '출발문 가까이에서 할 수 있어요', bike: '자전거를 탄 채로 설 수 있어요', role: '지금은 자전거를 탈 권한이 없어요', slow: '조금 천천히 해 주세요' }[m.no] || '지금은 할 수 없어요', 3400); return; }
    if (m.st === 'wait') { const had = l.includes(me), fresh = st !== 'wait'; st = 'wait'; left = m.left; stamp = clock(); l = m.l; if (l.includes(me) && !had) { asked = 0; pop.classList.remove('on'); sound.race('join'); if (MULTI) toast(l.length > 1 ? '🚲 경주에 함께해요. 출발문 안에서 기다려 주세요' : '🚲 친구들을 기다려요. E를 누르면 바로 출발할 수 있어요', 4200); } else if (fresh && MULTI && !had) { toast('🚲 쉼터 동쪽 길에서 자전거 경주가 곧 시작돼요', 4600); } }
    else if (m.st === 'busy' || m.st === 'free') { if (!on) { l = []; st = m.st; } }
    else if (m.st === 'ready') { on = true; st = 'ready'; left = m.left; stamp = clock(); l = m.l; n = 0; count = 9; got = new Map(l.map((q) => [q, { n: 0, at: 0, out: false }])); grid(l.indexOf(me)); aim(0); }
    else if (m.st === 'go') { st = 'run'; stamp = clock(); g.bike().hold(false); sound.race('go'); toast('출발!', 1200); }
    else if (m.st === 'cp') { const q = got.get(m.id); if (q) { q.n = m.n; q.at = clock(); if (m.ms) q.ms = m.ms; } if (m.id === me) { n = m.n; if (m.ms) { doneAt = m.ms; sound.race('done'); g.party(); aim(-1); } else { sound.race('pass', n); aim(n); } } else if (m.ms && on) toast(`🏁 ${nameOf(m.id)} 님이 도착했어요`, 2600); }
    else if (m.st === 'out') { const q = got.get(m.id); if (q) q.out = true; if (m.id === me) { const was = on; over(); l = []; st = 'busy'; if (m.far) toast('출발문에서 멀어져서 경주에서 빠졌어요', 3200); else if (was) toast('경주를 그만두었어요', 2600); } }
    else if (m.st === 'end') {
      const mine = m.l.find(([q]) => q === me), ms = mine?.[1] || 0, was = on; if (was) over(); st = 'free'; l = []; if (!was) return; let note = '도착문 가까이 케이블카를 타고 돌아올 수 있어요';
      if (ms) { runs += 1; if (!best || ms < best) { note = best ? `새 기록이에요! ${lap(best - ms)} 빨라졌어요` : '첫 기록을 남겼어요'; best = ms; setTimeout(() => sound.race('best'), 900); } else note = `내 최고 기록은 ${lap(best)}`; store(KEY, JSON.stringify({ best, runs })); } result(m.l, note);
    }
  }
  /** 출발 자리: 네 줄로 나란히 */
  function grid(i) { const u = ((i % 4) - 1.5) * 1.25 + (l.length < 2 ? 1.9 - 1.25 * 0.02 : 0), v = 1.4 + Math.floor(i / 4) * 2.2, c = Math.cos(RACE.dir), s = Math.sin(RACE.dir); player.x = RACE.x + c * u + s * v; player.z = RACE.z - s * u + c * v; player.y = g.groundAt(player.x, player.z); player.vy = 0; const b = g.bike(); b.S.dir = RACE.dir; b.hold(true); g.face(RACE.dir); }

  // ───────── 고르기 ─────────
  const close = () => Math.hypot(player.x - RACE.x, player.z - RACE.z) < RACE.BOX - 1, inWait = () => st === 'wait' && l.includes(me);
  function join() { if (on || inWait()) return false; if (st === 'busy') { toast('지금 경주가 한창이에요. 끝나면 이어서 할 수 있어요', 3200); return false; } if (!g.bike().on && !g.bike().lend()) return false; if (core) { const no = core.join('me'); if (no) hear({ no }, 'me'); return !no; } if (clock() - asked < 1200) return false; asked = clock(); setTimeout(() => post('join'), 120); return true; }
  const quit = () => (core ? core.drop('me') : post('quit')), go = () => (core ? core.go('me') : post('go'));
  const menu = () => ({ title: '🚲 자전거 경주', note: `벚꽃 골짜기와 깊은 숲을 지나 바람 언덕까지${best ? ` · 내 최고 기록 ${lap(best)}` : ''}${g.bike().on || g.bike().own ? '' : ' · 자전거는 빌려 드려요'}`, opts: [['🏁', st === 'wait' ? `함께 달리기 (${l.length}명이 기다려요)` : MULTI ? '경주 열기' : '달리기', join]] });
  return {
    menu, join, quit, go, hear, close, inWait, line, get on() { return on; }, get st() { return st; }, get best() { return best; }, get list() { return l; }, gates, at: { x: RACE.x, z: RACE.z },
    /** 함께하기가 끊겼을 때 */
    lost() { if (on || inWait()) toast('연결이 끊겨서 경주에서 빠졌어요', 3600); if (on) over(); st = 'free'; l = []; asked = 0; show(false); },
    update(dt, t) {
      core?.tick(); if ((look -= dt) < 0) { look = 1; settle(); } const c = g.camera.position, far = g.far() + 6; for (const q of gates) { if (q.obs) q.m.visible = Math.hypot(q.x - c.x, q.z - c.z) < far; q.mat.color.copy(g.tint()); }
      const b = g.bike(); if (on && !b.on && !b.own && n < LAST) quit(); if (b.lent && b.on && !on && !inWait() && lentAt && clock() > lentAt) { lentAt = 0; b.leave(); }
      if (on) line.update(dt, player.x, player.z); if (glow.visible) { const k = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 4); glow.material.opacity = 0.35 + k * 0.4; glow.scale.setScalar(1 + k * 0.08); }
      if (inWait()) { show(true); const s = Math.max(0, Math.ceil((left - (clock() - stamp)) / 1000)); say(MULTI ? `${s}초 뒤 출발` : '준비', MULTI ? `${l.length}명이 모였어요` : ''); }
      else if (on && st === 'ready') { show(true); const s = Math.ceil((left - (clock() - stamp)) / 1000); say(s > 0 ? `${Math.min(3, s)}` : '…', '', true); if (s < count && s > 0 && s <= 3) { count = s; sound.race('count'); } }
      else if (on) { show(true); const ms = doneAt && n === LAST ? doneAt : clock() - stamp; say(lap(ms), n === LAST ? '다른 사람을 기다려요' : `${n} / ${LAST}${got.size > 1 ? ` · ${rank()}등` : ''}`); }
      else show(false);
    },
  };
}
