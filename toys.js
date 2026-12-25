// 물수제비와 풍등. 물가에서 돌멩이를 던지고, 밤하늘에 등불을 띄운다.
import { bus } from './bus.js?v=203';
import { store } from './save.js?v=203';
import { picture } from './woodart.js?v=203';
const KEY = 'fow:toys:v1', cl = (v) => Math.min(1, Math.max(0, v)), R = (a, b) => a + Math.random() * (b - a);
const WISH = ['오늘의 고마움을 실어 보내요', '멀리 있는 친구에게도 보일까요', '내일도 느긋한 하루이기를', '마음속 걱정은 두고 가요', '작은 소원 하나, 하늘에 맡겨요', '모두 푹 자는 밤이기를'];

export function createToys(g) {
  const { THREE, scene, player, dummy, calm, toast, sound } = g, S = { best: 0, throws: 0, lamps: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); for (const k in S) if (Number.isFinite(s?.[k]) && s[k] >= 0) S[k] = Math.floor(s[k]); } catch (_) { /* 처음부터 */ }
  const save = () => store(KEY, JSON.stringify(S)), pool = (map, n, o = {}) => { const m = new THREE.InstancedMesh(g.quad, g.billboardMaterial(map, { sway: 0, ...o }), n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
  const set = (m, i, x, y, z, sx, sy) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };

  // ── 물수제비
  const stone = pool(g.makeTexture(128, 128, (c) => c.drawImage(picture('stone', 128), 0, 0)), 9), ringTex = g.makeTexture(128, 128, (c) => { for (const [r, w, a] of [[56, 7, 1], [38, 4, 0.6]]) { c.lineWidth = w; c.strokeStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } });
  const RN = 30, ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0.8 }), rings = new THREE.InstancedMesh(g.flat, ringMat, RN), rl = []; rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 3; scene.add(rings); const spl = pool(g.makeTexture(96, 96, (c) => { const q = c.createRadialGradient(40, 36, 4, 48, 48, 40); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(206,234,250,.75)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 38, 0, 7); c.fill(); }), 60), drops = [];
  let aim = null, T = null; const bar = document.getElementById('skip'), dot = document.getElementById('skipDot'), wet = (x, z) => g.heightAt(x, z) < g.waterY - 0.12 && !g.icy(x, z);
  /** 앞이 물인가. 몇 걸음 앞부터 물이 이어져야 던질 수 있다 */
  function ahead() { const a = player.yaw, sx = -Math.sin(a), sz = -Math.cos(a); for (let d = 1.5; d < 7; d += 0.7) if (wet(player.x + sx * d, player.z + sz * d) && wet(player.x + sx * (d + 4), player.z + sz * (d + 4)) && wet(player.x + sx * (d + 8), player.z + sz * (d + 8))) return d; return 0; }
  function start() { if (aim || T || !bus.may('play')) return false; if (!g.count('stone')) { toast('돌멩이가 있으면 물수제비를 뜰 수 있어요'); return false; } if (!ahead()) { toast('물을 바라보고 서 주세요'); return false; } g.busy(); aim = { t: 0, x: player.x, z: player.z }; bar.classList.add('on'); return true; }
  const power = () => 0.5 - 0.5 * Math.cos(aim.t * 2.5), good = () => aim && 1 - Math.abs(power() - 0.74) / 0.74;
  function stop() { aim = null; bar.classList.remove('on'); }
  function toss() {
    if (!aim) return false; const q = cl(good()), d = ahead() || 2, n = q > 0.95 ? 9 + Math.floor(R(0, 5)) : Math.max(1, Math.round(q ** 2 * 9 + R(-0.6, 0.6))); if (!g.take('stone')) { stop(); return false; } stop(); S.throws += 1; const a = player.yaw - 0.2 + R(-0.03, 0.03); /* 캐릭터에 가리지 않게 살짝 오른쪽으로 */
    T = { n, i: 0, x: player.x, y: player.y + 1.1, z: player.z, sx: -Math.sin(a), sz: -Math.cos(a), t: 0, d: 0.42, len: d + 2.2, h: 0.25, y0: player.y + 1.1, x0: player.x, z0: player.z, q }; bus.event('skip', { x: +player.x.toFixed(2), z: +player.z.toFixed(2), a: +Math.atan2(Math.sin(a), Math.cos(a)).toFixed(3), n: Math.min(14, n), q: +q.toFixed(3), d: +Math.min(8, d).toFixed(2) }); sound.wood('whoosh'); return true;
  }
  //  남이 던진 돌: 던진 순간의 값만 받아 같은 셈으로 튀긴다
  const flown = []; function skipFrom(m) { if (flown.length > 7) return; const y = Math.max(g.heightAt(m.x, m.z), g.waterY) + 1.1; flown.push({ n: m.n, i: 0, x: m.x, y, z: m.z, sx: -Math.sin(m.a), sz: -Math.cos(m.a), t: 0, d: 0.42, len: m.d + 2.2, h: 0.25, y0: y, x0: m.x, z0: m.z, q: m.q }); bus.hear(m.x, m.z, () => sound.wood('whoosh')); }
  function splash(x, z, s, T) { if (rl.length < RN - 1) { rl.push({ x, z, s, t: 0, d: 1.5 }); rl.push({ x, z, s: s * 0.55, t: -0.18, d: 1.3 }); } for (let i = 0; i < (calm ? 3 : 7) && drops.length < 60; i += 1) { const a = R(0, 6.283), v = R(0.3, 1); drops.push({ x, y: g.waterY + 0.05, z, vx: Math.cos(a) * v + (T?.sx || 0) * 0.8, vz: Math.sin(a) * v + (T?.sz || 0) * 0.8, vy: R(1.2, 2.4) * (0.6 + s * 0.4), s: R(0.05, 0.11) }); } }
  function flying(T, dt, at, end, say) {
    T.t += dt; const k = Math.min(1, T.t / T.d); T.x = T.x0 + T.sx * T.len * k; T.z = T.z0 + T.sz * T.len * k; T.y = (T.y0 + (g.waterY - T.y0) * k) + Math.sin(k * 3.1416) * T.h; set(stone, at, T.x, T.y - 0.08, T.z, 0.26, 0.2); if (k < 1) return;
    if (!wet(T.x, T.z)) { say('tok'); end(); return; } T.i += 1; splash(T.x, T.z, Math.max(0.5, 1.15 - T.i * 0.05), T); say(T.i >= T.n ? 'plunk' : 'skip', T.i); if (T.i >= T.n) { end(); return; }
    T.x0 = T.x; T.z0 = T.z; T.y0 = g.waterY; T.t = 0; T.len = Math.max(0.7, 3.5 * 0.87 ** T.i * (0.7 + 0.4 * T.q)); T.d = 0.16 + T.len * 0.085; T.h = 0.12 + T.len * 0.15;
  }
  function end() { const n = T.i; T = null; const best = n > S.best; if (best) S.best = n; save(); g.note('skip', n); if (n < 1) toast('앗, 땅에 떨어졌어요'); else if (best && n > 2) { toast(`🪨 통통통, ${n}번! 가장 많이 튀었어요`, 3400); sound.chime(true); g.cheer(); } else toast(n > 6 ? `🪨 통통통통, ${n}번이나 튀었어요` : n > 2 ? `🪨 통통, ${n}번 튀었어요` : '퐁당. 초록 자리에서 던지면 멀리 가요', 2800); }

  // ── 풍등
  const lampTex = g.makeTexture(256, 256, (c) => { const q = c.createRadialGradient(128, 132, 20, 128, 132, 126); q.addColorStop(0, 'rgba(255,214,120,.85)'); q.addColorStop(0.45, 'rgba(255,178,86,.26)'); q.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); const d = () => { c.beginPath(); c.moveTo(94, 84); c.quadraticCurveTo(128, 62, 162, 84); c.quadraticCurveTo(174, 132, 154, 176); c.lineTo(102, 176); c.quadraticCurveTo(82, 132, 94, 84); }; d(); const p = c.createLinearGradient(0, 66, 0, 178); p.addColorStop(0, '#ffcf7c'); p.addColorStop(0.55, '#ffe9a8'); p.addColorStop(1, '#fffbe2'); c.fillStyle = p; c.fill(); c.strokeStyle = '#c9783f'; c.lineWidth = 4; c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(201,120,63,.5)'; for (const x of [112, 144]) { c.beginPath(); c.moveTo(x, 74); c.quadraticCurveTo(x + (x - 128) * 0.5, 130, x, 175); c.stroke(); } c.fillStyle = '#e58a6e'; c.beginPath(); c.moveTo(128, 138); c.bezierCurveTo(108, 122, 116, 106, 128, 116); c.bezierCurveTo(140, 106, 148, 122, 128, 138); c.fill(); });
  const lamps = pool(lampTex, 40, { glow: 1 }), sky = []; lamps.material.transparent = true; lamps.material.depthWrite = false; lamps.renderOrder = 11; let more = 0, moreAt = 0;
  const dark = () => g.night() > 0.55;
  function release() {
    if (!g.count('paper')) { toast('제작대에서 풍등을 만들 수 있어요'); return false; } if (!bus.may('play')) return false; if (!dark()) { toast('풍등은 밤하늘에 띄워요. 해가 지면 다시 와요'); return false; } if (g.raining()) { toast('비가 그치면 띄워요'); return false; } if (!g.take('paper')) return false; const a = g.camYaw(); g.busy();
    if (bus.multi) { const s = Math.floor(Math.random() * 1e9), x = +(player.x - Math.sin(a) * 0.7).toFixed(2), z = +(player.z - Math.cos(a) * 0.7).toFixed(2); launch({ x, z, s }); bus.event('lamp', { x, z, s }); } else sky.push({ x: player.x - Math.sin(a) * 0.7, y: player.y + 0.7, z: player.z - Math.cos(a) * 0.7, s: 1.25, t: 0, v: 0.5, p: R(0, 6), mine: true }); if (!bus.multi) { more = calm ? 4 : 13; moreAt = 5; } S.lamps += 1; save(); g.note('lamp', 1); sound.wood('lift'); toast(`🏮 ${WISH[(S.lamps - 1) % WISH.length]}`, 5200); g.cheer(); return true;
  }
  //  함께하기의 풍등: 같은 씨앗으로 만들어 모두의 하늘에 같은 등불이 뜬다. 뒤따르는 등불은 차례가 올 때까지 기다린다(wait)
  function launch({ x, z, s }) { if (sky.length > 90) return; const r = g.seeded(s), V = (a, b) => a + r() * (b - a), at = (X, Z, o) => sky.push({ x: X, z: Z, y: Math.max(g.heightAt(X, Z), g.waterY) + (o.up ?? 1), t: 0, p: V(0, 6), ...o }); at(x, z, { up: 0.7, s: 1.25, v: 0.5 }); let w = 5; for (let i = 0; i < 13; i += 1) { const a = V(0, 6.283), d = V(26, 75); at(x + Math.sin(a) * d, z + Math.cos(a) * d, { s: V(1.1, 1.6), v: V(0.5, 0.8), wait: w }); w += V(0.7, 2.4); } }
  function floating(t, dt) {
    if (more > 0 && (moreAt -= dt) < 0) { moreAt = R(0.7, 2.4); more -= 1; const a = g.camYaw() + R(-1, 1), d = R(26, 75), x = player.x - Math.sin(a) * d, z = player.z - Math.cos(a) * d; sky.push({ x, y: Math.max(g.heightAt(x, z), g.waterY) + 1, z, s: R(1.1, 1.6), t: 0, v: R(0.5, 0.8), p: R(0, 6) }); }
    for (let i = sky.length - 1; i >= 0; i -= 1) { const q = sky[i]; if (q.wait > 0) { q.wait -= dt; continue; } q.t += dt; q.v += (1.05 - q.v) * dt * 0.12; q.y += q.v * dt; q.x += (0.42 + 0.3 * Math.sin(q.t * 0.4 + q.p)) * dt; q.z += 0.16 * dt; if (q.t > 110) sky.splice(i, 1); }
    const shown = sky.filter((q) => !(q.wait > 0)); shown.sort((a, b) => Math.hypot(b.x - player.x, b.z - player.z) - Math.hypot(a.x - player.x, a.z - player.z)).slice(-40).forEach((q, i) => { const far = Math.hypot(q.x - player.x, q.y - player.y, q.z - player.z), k = q.s * Math.max(1, far / 26) * Math.min(1, q.t * 1.6 + 0.2) * cl((110 - q.t) / 14); /* 멀어져도 등불로 알아볼 크기를 지킨다 */ set(lamps, i, q.x + Math.sin(t * 0.8 + q.p) * 0.12, q.y - k * 0.5, q.z, k * (1 + 0.03 * Math.sin(t * 6 + q.p)), k); }); lamps.count = Math.min(40, shown.length); lamps.instanceMatrix.needsUpdate = true;
  }
  function update(t, dt) {
    if (aim) { aim.t += dt; if (Math.hypot(player.x - aim.x, player.z - aim.z) > 0.4 || g.sitting()) stop(); else { dot.style.left = `${power() * 100}%`; bar.classList.toggle('now', good() > 0.93); } } { let n = 0; if (T) flying(T, dt, n++, end, (...a) => sound.wood(...a)); for (let i = flown.length - 1; i >= 0; i -= 1) { const q = flown[i]; flying(q, dt, n++, () => flown.splice(i, 1), (...a) => bus.hear(q.x, q.z, () => sound.wood(...a), 40)); } if (n || stone.count) { stone.count = T || flown.length ? n : 0; stone.instanceMatrix.needsUpdate = true; } } if (sky.length || more || lamps.count) floating(t, dt);
    if (rl.length || rings.count) { let n = 0; for (let i = rl.length - 1; i >= 0; i -= 1) { const q = rl[i]; q.t += dt; if (q.t > q.d) { rl.splice(i, 1); continue; } if (q.t < 0) continue; const k = q.t / q.d, s = q.s * (0.15 + 1.15 * Math.sqrt(k)) * (k > 0.75 ? 1 : 1); dummy.position.set(q.x, g.waterY + 0.035, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s); dummy.updateMatrix(); rings.setMatrixAt(n, dummy.matrix); rings.setColorAt(n, tone.setScalar(1)); n += 1; } rings.count = n; rings.instanceMatrix.needsUpdate = true; ringMat.opacity = rl.length ? 0.75 * cl(Math.max(...rl.map((q) => (q.d - q.t) / 0.7))) : 0; }
    if (drops.length || spl.count) { for (let i = drops.length - 1; i >= 0; i -= 1) { const q = drops[i]; q.vy -= 8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < g.waterY) drops.splice(i, 1); } drops.forEach((q, i) => set(spl, i, q.x, q.y, q.z, q.s, q.s)); spl.count = drops.length; spl.instanceMatrix.needsUpdate = true; }
  }
  const tone = new THREE.Color();
  const opts = () => [...(g.count('stone') && ahead() ? [['🪨', '물수제비 뜨기', () => start()]] : []), ...(g.count('paper') ? [['🏮', dark() ? '풍등 날리기' : '풍등 날리기 (밤에)', () => release()]] : [])];
  return { remote: { skip: skipFrom, lamp(m) { launch(m); bus.hear(m.x, m.z, () => sound.wood('lift')); } }, S, start, toss, stop, release, update, opts, ahead, good, dark, get aiming() { return !!aim; }, get busy() { return !!aim || !!T; }, get flying() { return T; }, get lamps() { return sky; } };
}
