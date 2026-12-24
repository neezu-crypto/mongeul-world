// 산책 도장: 명소마다 선 도장대, 찍은 기록, 도감의 도장첩, 인형 선물
import * as THREE from './vendor/three.module.min.js';
import { GROUP, STAMPS } from './shared.js?v=190';
import { DOLLS, drawCharm } from './dolls.js?v=190';
const KEY = 'fow:stamps:v1', PI = Math.PI, INK = ['#cf5a4c', '#3f86a8', '#5a9160', '#8d6bb5'], WOOD = 0xc98f5e, DARK = 0x8b5b40, RED = 0xe0796b;
//  100×100 칸에 그린 도장 그림
const ART = {
  camp: 'M50 22L22 74H78ZM50 40L38 74H62ZM46 18L50 24L54 18', tower: 'M41 36L36 78H64L59 36ZM39 36H61V26H39ZM39 26L50 15L61 26M30 78H70M39 52H61M38 64H62M26 28L14 24M74 28L86 24M26 35L15 38M74 35L85 38', mill: 'M42 46L37 80H63L58 46ZM50 42L28 20M50 42L72 20M50 42L28 64M50 42L72 64M24 26L34 15M66 15L76 26M24 58L34 69M76 58L66 69', gate: 'M12 66H34L46 40M88 66H66L54 40M16 66V80M30 66V80M70 66V80M84 66V80M12 56H30M88 56H70M36 82Q43 77 50 82T64 82', 
  view: 'M24 52L66 28L73 41L31 64ZM66 28L74 24L82 38L73 41M46 56L34 82M46 56L60 82M46 56V78M22 48L18 51L25 67L30 64', tramp: 'M18 58H82L76 68H24ZM26 68V80M74 68V80M50 50V24M41 33L50 23L59 33M30 46L26 38M70 46L74 38', air: 'M44 60C24 48 24 18 50 18C76 18 76 48 56 60ZM44 60L45 70M56 60L55 70M43 70H57V81H43ZM50 18C41 30 41 48 47 60M50 18C59 30 59 48 53 60', maze: 'M20 22H80V80H58M42 80H20V22M32 80V34H68V68H46V48H56M32 56H40', 
  manor: 'M24 80V44H76V80ZM18 44L32 26L46 44M54 44L68 26L82 44M44 80V64A6 6 0 0 1 56 64V80M32 26V17L40 20L32 23M32 54V62M68 54V62', rope: 'M12 24L88 14M50 19V34M30 34H70V72H30ZM30 52H70M50 34V52M36 72V78H64V72', volc: 'M14 78L38 40H62L86 78ZM38 40Q44 48 50 42T62 40M50 32V18M40 32L34 22M60 32L66 22M46 54L42 66M56 54L60 70', snow: 'M50 16V84M20.5 33L79.5 67M79.5 33L20.5 67M42 22L50 30L58 22M42 78L50 70L58 78M24 45L34 41L33 30M76 45L66 41L67 30M24 55L34 59L33 70M76 55L66 59L67 70',
};
/** 찍힌 도장 한 개. a: 진하기. 잉크가 군데군데 덜 묻은 것처럼 보인다 */
function seal(c, i, x, y, r, a = 1) {
  const s = STAMPS[i], ink = INK[i % 4], k = r / 60; c.save(); c.translate(x, y); c.rotate(((i * 37) % 17 - 8) * 0.014); c.globalAlpha = a; c.strokeStyle = c.fillStyle = ink; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 4 * k; c.beginPath(); c.arc(0, 0, 57 * k, 0, 7); c.stroke(); c.lineWidth = 1.8 * k; c.beginPath(); c.arc(0, 0, 50.5 * k, 0, 7); c.stroke();
  c.save(); c.translate(-32 * k, -41 * k); c.scale(0.64 * k, 0.64 * k); c.lineWidth = 5; c.stroke(new Path2D(ART[s.id])); c.restore(); c.font = `700 ${(s.name.length > 6 ? 12.5 : 14.5) * k}px "Gowun Dodum", "Apple SD Gothic Neo", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.name, 0, 28 * k, 82 * k);
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.5 * a; for (let n = 0; n < 34; n += 1) { const q = Math.sin(n * 91.7 + i * 13.1) * 437.5, u = q - Math.floor(q), v = Math.abs(Math.sin(n * 47.3 + i * 5.7)) * 57 * k; c.beginPath(); c.arc(Math.cos(u * 6.28) * v, Math.sin(u * 6.28) * v, (0.6 + u * 1.7) * k, 0, 7); c.fill(); } c.restore();
}
export function createStamps(g) {
  const { scene, kit, heightAt, player, sound, toast, calm } = g, tau = PI * 2; let got = {}, worn = -1, pals = {}; // pals: 여럿이 함께 찍은 곳 → 그때 모인 사람 수
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); for (const q of STAMPS) { if (Number.isFinite(s?.got?.[q.id])) got[q.id] = s.got[q.id]; const n = s?.pals?.[q.id]; if (Number.isInteger(n) && n > 1 && n < 100) pals[q.id] = n; } if (Number.isInteger(s?.worn) && DOLLS[s.worn] && Object.keys(got).length >= DOLLS[s.worn].need) worn = s.worn; } catch (_) { /* 처음부터 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ got, worn, ...(Object.keys(pals).length ? { pals } : {}) })); } catch (_) { /* 이번 판에만 */ } }, count = () => Object.keys(got).length, has = (n) => count() >= DOLLS[n].need;

  // ───────── 도장대 ─────────  앞(+z)으로 기운 받침 위에 도장첩과 도장. 지붕 밑 둥근 판에 그곳 그림
  const stand = kit.piece((b) => {
    b.put(0, 'stone', new THREE.CylinderGeometry(0.42, 0.47, 0.14, 14), { at: [0, 0.02, 0], color: 0xd6cec2 }); b.log(0, [0, 0, 0], [0, 0.82, 0], 0.15, { n: 10, color: DARK }); for (const s of [-1, 1]) b.log(0, [s * 0.4, 0.72, -0.26], [s * 0.4, 2.02, -0.26], 0.05, { n: 7, color: DARK });
    b.box(0, 'plank', [1.0, 0.09, 0.66], { at: [0, 0.88, 0.02], rot: [0.24, 0, 0], color: 0xe5b98a }); b.box(0, 'plain', [0.46, 0.035, 0.42], { at: [-0.19, 0.948, 0.04], rot: [0.24, 0, 0], color: 0xfffaf0 }); b.box(0, 'plain', [0.02, 0.04, 0.42], { at: [-0.19, 0.952, 0.04], rot: [0.24, 0, 0], color: 0xe9d3b4, line: false }); b.box(0, 'plain', [0.27, 0.06, 0.25], { at: [0.28, 0.955, 0.03], rot: [0.24, 0, 0], color: 0xc9574a });
    for (const s of [-1, 1]) b.box(0, 'plank', [0.72, 0.07, 0.52], { at: [s * 0.29, 2.12, -0.22], rot: [0, 0, -s * 0.52], color: RED }); b.log(0, [0, 2.3, -0.5], [0, 2.3, 0.06], 0.05, { n: 7, color: WOOD });
  }), knob = kit.piece((b) => { b.put(0, 'plain', new THREE.CylinderGeometry(0.1, 0.105, 0.07, 16), { at: [0, 0.035, 0], color: WOOD }); b.put(0, 'plain', new THREE.CylinderGeometry(0.035, 0.06, 0.12, 12), { at: [0, 0.12, 0], color: WOOD }); b.put(0, 'plain', new THREE.SphereGeometry(0.095, 14, 10), { at: [0, 0.24, 0], color: 0xfff1dc }); for (const s of [-1, 1]) b.put(0, 'plain', new THREE.SphereGeometry(0.036, 8, 6), { at: [s * 0.068, 0.32, 0], color: 0xf7b9ae }); });
  const N = 4, map = g.makeTexture(1024, 768, (c) => STAMPS.forEach((s, i) => { const x = i % N * 256 + 128, y = Math.floor(i / N) * 256 + 128; c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, 118, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = '#b07a50'; c.stroke(); c.save(); c.translate(x - 74, y - 76); c.scale(1.5, 1.5); c.lineWidth = 5.4; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK[i % 4]; c.stroke(new Path2D(ART[s.id])); c.restore(); }));
  const face = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), ribbon = kit.piece((b) => { b.put(0, 'plain', new THREE.TorusGeometry(0.31, 0.03, 8, 26), { at: [0, 0, 0], color: 0xf6cf6a }); for (const s of [-1, 1]) b.box(0, 'plain', [0.09, 0.26, 0.02], { at: [s * 0.07, -0.39, 0], rot: [0, 0, s * 0.3], color: 0xe2685c }); });
  const L = STAMPS.map((s, i) => {
    const m = new THREE.Group(), geo = new THREE.PlaneGeometry(0.6, 0.6), uv = geo.attributes.uv; for (let n = 0; n < 4; n += 1) uv.setXY(n, (i % N + uv.getX(n)) / N, 1 - (Math.floor(i / N) + 1 - uv.getY(n)) / 3);
    const f = new THREE.Mesh(geo, face), k = knob.clone(), r = ribbon.clone(); f.position.set(0, 1.62, -0.2); r.position.set(0, 1.62, -0.215); k.position.set(0.28, 0.985, 0.03); k.rotation.x = 0.24; r.visible = got[s.id] !== undefined; m.add(stand.clone(), f, k, r); scene.add(m); return { ...s, i, m, k, r, ob: null, hit: 0 };
  });
  /** 그 자리에 집이 있으면 곁의 다른 자리에 선다 */
  function settle() {
    for (const s of L) { const busy = (x, z) => g.homes().some((h) => Math.hypot(h.x - x, h.z - z) < 5.5), p = busy(...s.at[0]) && !busy(...s.at[1]) ? s.at[1] : s.at[0]; if (s.x === p[0] && s.z === p[1] && s.ob) continue; if (s.ob) g.dropObstacle(s.ob); [s.x, s.z] = p; s.y = heightAt(s.x, s.z); s.m.position.set(s.x, s.y, s.z); s.m.rotation.y = Math.atan2(s.x - s.to[0], s.z - s.to[1]); s.ob = g.addObstacle(s.x, s.z, 0.36); }
  }
  settle(); let look = 0, near = null, rang = new Set();

  // ───────── 찍기 ─────────
  const close = () => { let best = null, bd = 1.9; for (const s of L) { const d = Math.hypot(s.x - player.x, s.z - player.z); if (d < bd && Math.abs(s.y - player.y) < 1.4) { bd = d; best = s; } } return best; };
  const pop = document.getElementById('stampPop'), pic = document.createElement('canvas'), say = document.createElement('b'), sub = document.createElement('span'), words = document.createElement('div'); pic.width = pic.height = 260; pic.setAttribute('aria-hidden', 'true'); words.append(say, sub); pop.append(pic, words); let shut = 0;
  const urls = {}, picture = (i) => urls[i] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 200; seal(c.getContext('2d'), i, 100, 100, 92); return c.toDataURL(); })();
  function show(title, text, draw, ms = 3400) { const c = pic.getContext('2d'); c.clearRect(0, 0, 260, 260); draw(c); say.textContent = title; sub.textContent = text; pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on'); clearTimeout(shut); shut = setTimeout(() => pop.classList.remove('on'), ms); }
  function press(s = close()) {
    if (!s) return false; if (got[s.id] !== undefined) { g.open(); return true; }
    got[s.id] = Date.now(); save(); s.hit = 0.0001; sound.stamp('press'); const n = count(), won = DOLLS.findIndex((d) => d.need === n), next = DOLLS.find((d) => d.need > n);
    setTimeout(() => { s.r.visible = true; show(`${s.name} 도장`, won >= 0 ? `${n} / ${STAMPS.length} · 선물이 도착했어요` : next ? `${n} / ${STAMPS.length} · ${next.need - n}개 더 찍으면 ${next.name}` : `${n} / ${STAMPS.length}`, (c) => seal(c, s.i, 130, 130, 118), won >= 0 ? 2300 : 3400); }, calm ? 0 : 230);
    if (won >= 0) setTimeout(() => { sound.stamp(won === 3 ? 'all' : 'gift'); show(DOLLS[won].name, `${DOLLS[won].say} · 도감의 도장첩에서 배낭에 매달고, 집에도 놓아 봐요`, (c) => drawCharm(c, won, 130, 8, 84), 6400); g.party(); }, 2700); return true;
  }
  // ───────── 여럿이 함께 찍기 ─────────  서버가 하나 둘 셋을 세고, 그때 곁에 있던 사람에게 알려 준다. 남는 것은 사람 수뿐
  const crowd = (s) => g.folk().filter((q) => !q.far && !q.hid && L[s.i].at.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < GROUP.R)).length;
  const gather = (s = close()) => (s ? g.post({ t: 'group', i: s.i }) : false);
  function rays(c, i) { c.save(); c.translate(130, 130); for (let k = 0; k < 24; k += 1) { c.rotate(PI / 12); c.fillStyle = k % 2 ? '#f6cf6a' : '#fbe3a6'; c.beginPath(); c.moveTo(-9, -118); c.lineTo(0, -129); c.lineTo(9, -118); c.fill(); } c.restore(); seal(c, i, 130, 130, 106); }
  function together(m) {
    if (m.no) { toast({ few: '둘이 넘게 모여야 함께 찍을 수 있어요', far: '도장대 곁에서 찍을 수 있어요', slow: '조금 천천히 해 주세요' }[m.no] || '지금은 할 수 없어요', 3200); return; } const s = L[m.i]; if (!s) return;
    if (m.left) { toast(`💮 ${m.n}명이 함께 찍어요. 하나, 둘, 셋!`, m.left); for (const k of [0, 1, 2]) setTimeout(() => sound.stamp('beat'), m.left - 3100 + k * 1000); return; }
    const first = got[s.id] === undefined; if (first) got[s.id] = Date.now(); const more = !pals[s.id] || m.done > pals[s.id]; if (more) pals[s.id] = m.done; save(); s.r.visible = true; s.hit = 0.0001; sound.stamp('press');
    setTimeout(() => { sound.stamp('gift'); show(`${s.name}에서 ${m.done}명이 함께`, more ? `함께 찍은 곳 ${Object.keys(pals).length} / ${STAMPS.length} · 도장첩에 남겼어요` : '또 함께 찍었어요', (c) => rays(c, s.i), 4600); g.party(); }, calm ? 0 : 300);
    const n = count(), won = first ? DOLLS.findIndex((d) => d.need === n) : -1; if (won >= 0) setTimeout(() => { sound.stamp(won === 3 ? 'all' : 'gift'); show(DOLLS[won].name, `${DOLLS[won].say} · 도감의 도장첩에서 배낭에 매달고, 집에도 놓아 봐요`, (c) => drawCharm(c, won, 130, 8, 84), 6400); }, 5200);
  }
  function wear(n) { worn = worn === n || !has(n) ? -1 : n; save(); sound.stamp(worn < 0 ? 'off' : 'wear'); g.worn(); return worn; }

  // ───────── 도감의 도장첩 ─────────
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  function pages(again) {
    const book = el('div', 'stampBook'), row = el('div', 'dollRow'); STAMPS.forEach((s, i) => { const on = got[s.id] !== undefined, d = el('div', `stampSpot${on ? '' : ' no'}`); if (on) { const im = el('img'); im.src = picture(i); im.alt = `${s.name} 도장`; d.append(im, el('small', '', new Date(got[s.id]).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }))); if (pals[s.id]) d.append(el('small', 'pals', `👥 ${pals[s.id]}명이 함께`)); } else d.append(el('b', '', s.name), el('small', '', s.where)); book.append(d); });
    DOLLS.forEach((d, i) => { const on = has(i), q = el('div', `dollCard${on ? '' : ' no'}`), c = el('canvas'); c.width = 140; c.height = 150; c.setAttribute('aria-hidden', 'true'); drawCharm(c.getContext('2d'), i, 70, 4, 42); q.append(c, el('b', '', on ? d.name.replace(' 인형', '') : `도장 ${d.need}개`)); if (on) { const b = el('button', `bagBtn tiny${worn === i ? ' on' : ''}`, worn === i ? '배낭에서 떼기' : '배낭에 매달기'); b.type = 'button'; b.setAttribute('aria-pressed', worn === i); b.addEventListener('click', (e) => { e.stopPropagation(); wear(i); again(i); }); q.append(b); } else q.append(el('small', '', `${d.need - count()}개 남았어요`)); row.append(q); });
    return [book, row];
  }
  return {
    close, press, crowd, gather, together, pals, wear, pages, count, list: L, total: STAMPS.length, has: (id) => got[id] !== undefined, get worn() { return worn; }, won: (k) => { const n = DOLLS.findIndex((d) => d.k === k); return n >= 0 && has(n); },
    update(dt, t) {
      if ((look -= dt) < 0) { look = 1; settle(); } const c = g.camera.position, R = g.far() + 4; face.color.copy(g.tint());
      for (const s of L) {
        const d = Math.hypot(s.x - c.x, s.z - c.z); s.m.visible = d < Math.min(R, 130); if (!s.m.visible) continue;
        if (s.hit) { s.hit += dt; const u = s.hit; let y = 0.985, z = 0.03, x = 0.28; if (!calm && u < 0.95) { const e = (v) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); }, a = e(u / 0.15), b = e((u - 0.55) / 0.35), k = a * (1 - b), up = u < 0.15 ? Math.sin(u / 0.15 * PI) * 0.22 : u > 0.38 ? Math.sin(Math.min(1, (u - 0.38) / 0.5) * PI) * 0.24 : 0; x = 0.28 - 0.42 * k; y = 0.985 + up; } else s.hit = 0; s.k.position.set(x, y, z); }
        else if (got[s.id] === undefined && !calm && d < 30) { const w = Math.max(0, Math.sin(t * 2.2 + s.i)); s.k.position.y = 0.985 + w * w * 0.05; } // 아직 안 찍은 도장은 살짝 들썩인다
      }
      //  안 찍은 도장대 곁을 지나면 작은 방울 소리로 알려 준다. 들를 때마다 한 번
      if (!g.away()) for (const s of L) { const d = Math.hypot(s.x - player.x, s.z - player.z); if (d > 40) rang.delete(s.id); else if (d < 11 && got[s.id] === undefined && !rang.has(s.id)) { rang.add(s.id); sound.stamp('near'); } }
    },
  };
}
