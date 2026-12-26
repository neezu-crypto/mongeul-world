// 모닥불 요리: 물 한 개와 고른 재료 두세 개를 넣으면 조합에 맞는 요리가 된다. 실패는 없다.
import { createStage, warm } from './cookstage.js?v=218';
import { quality } from './animefood.js?v=218';
import { dish, dishURL } from './dishes.js?v=218';
import { FISH } from './fishing.js?v=218';
import { BLOOMS } from './garden.js?v=218';
const KEY = 'fow:cook:v1';
export const kindOf = (t) => (t === 'mushroom' ? 'M' : t === 'berry' ? 'R' : t === 'crystal' ? 'C' : FISH[t] ? 'S' : BLOOMS[t] || /^flower/.test(t) ? 'F' : null);
export const DISHES = [
  { id: 'cream', name: '버섯 크림수프', say: '숟가락이 멈추지 않는 고소한 맛', hint: '버섯만 넣고 푹 끓이면' },
  { id: 'tart', name: '숲 열매 타르트', say: '바삭한 틀에 열매가 가득', hint: '열매만 듬뿍 졸이면' },
  { id: 'tea', name: '들꽃 꿀차', say: '한 모금에 어깨가 스르르', hint: '꽃잎만 천천히 우리면' },
  { id: 'skewer', name: '모닥불 버섯 꼬치', say: '달콤 짭짤한 양념이 자르르', hint: '버섯과 열매를 함께 구우면' },
  { id: 'toast', name: '열매잼 토스트', say: '따끈한 잼이 주르륵', hint: '꽃과 열매를 함께 졸이면' },
  { id: 'risotto', name: '들꽃 버섯 리소토', say: '밥알마다 버섯 향이 폴폴', hint: '꽃과 버섯이 만나면' },
  { id: 'feast', name: '숲의 한 그릇', say: '숲을 통째로 담았어요', hint: '꽃·버섯·열매를 골고루 넣으면' },
  { id: 'grill', name: '노릇노릇 생선구이', say: '겉은 바삭, 속은 촉촉', hint: '갓 잡은 물고기를 구우면' },
  { id: 'stew', name: '숲속 생선 스튜', say: '국물까지 싹싹 비우는 맛', hint: '물고기와 버섯을 함께 끓이면' },
  { id: 'starsea', name: '별바다 수프', say: '바다에 별이 내려앉았어요', hint: '물고기와 별빛 수정이 만나면' },
  { id: 'tanghulu', name: '별사탕 열매꼬치', say: '와삭, 달콤하게 부서져요', hint: '열매에 별빛 수정을 입히면' },
  { id: 'milktea', name: '은하수 밀크티', say: '잔 속에 밤하늘이 빙글빙글', hint: '꽃과 별빛 수정을 우리면' },
  { id: 'pancake', name: '몽실 팬케이크', say: '몽실이가 가장 좋아하는 맛', hint: '몽실꽃을 넣으면' },
  { id: 'mystery', name: '알쏭달쏭 수프', say: '무슨 맛인지는 비밀이에요', hint: '엉뚱한 재료를 섞으면' },
];
const byId = Object.fromEntries(DISHES.map((d) => [d.id, d]));
export function resolve(types) {
  const k = new Set(types.map(kindOf)), only = (s) => k.size === s.length && [...s].every((x) => k.has(x));
  if (types.some((t) => BLOOMS[t])) return 'pancake'; if (k.has('S')) return k.has('C') ? 'starsea' : k.has('M') ? 'stew' : 'grill';
  return only('M') ? 'cream' : only('R') ? 'tart' : only('F') ? 'tea' : only('MR') ? 'skewer' : only('FR') ? 'toast' : only('FM') ? 'risotto' : only('FMR') ? 'feast' : only('CR') ? 'tanghulu' : only('CF') ? 'milktea' : 'mystery';
}
export function createCook(g) {
  let made = {}; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); for (const d of DISHES) { const n = Number(s?.made?.[d.id]); if (n > 0) made[d.id] = Math.floor(n); } } catch (_) { made = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ made })); } catch (_) { /* 이번 판에만 */ } };
  const $ = (id) => document.getElementById(id), el = $('cook'), stage = createStage($('cookCanvas'), { sound: g.sound, calm: g.calm });
  let picking = false, chosen = [], now = null, phase = null, age = 0, wait = 0, plateAt = 0;
  // ── 모닥불에 걸린 냄비
  const potTex = g.makeTexture(256, 256, (c, w, h) => {
    c.lineCap = c.lineJoin = 'round'; for (const [a, b] of [[24, 118], [232, 138], [150, 128]]) { c.beginPath(); c.moveTo(a, h - 6); c.lineTo(b, 14); c.lineWidth = 13; c.strokeStyle = '#6b4530'; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#a5754f'; c.stroke(); } c.beginPath(); c.moveTo(128, 30); c.lineTo(128, 74); c.lineWidth = 5; c.strokeStyle = '#5a4a44'; c.stroke(); c.beginPath(); c.arc(128, 116, 46, 3.3, 6.12); c.stroke();
    c.beginPath(); c.moveTo(70, 112); c.bezierCurveTo(68, 190, 188, 190, 186, 112); c.closePath(); const q = c.createLinearGradient(70, 0, 186, 0); q.addColorStop(0, '#c97843'); q.addColorStop(0.3, '#ffc792'); q.addColorStop(0.6, '#d88a55'); q.addColorStop(1, '#8f4a2a'); c.fillStyle = q; c.fill(); c.lineWidth = 5; c.strokeStyle = '#6b3a26'; c.stroke(); c.beginPath(); c.ellipse(128, 112, 60, 15, 0, 0, 7); c.fillStyle = '#e9a878'; c.fill(); c.stroke(); c.beginPath(); c.ellipse(128, 113, 48, 9, 0, 0, 7); c.fillStyle = '#6b3a26'; c.fill();
  });
  g.put(potTex, g.fire.x, g.fire.z, 1.95);
  const plateMat = g.billboardMaterial(potTex, { sway: 0 }), plate = new g.THREE.InstancedMesh(g.quad, plateMat, 1); plate.frustumCulled = false; plate.visible = false; g.scene.add(plate); const plateTex = {};
  const near = () => !g.fire.out && Math.hypot(g.player.x - g.fire.x, g.player.z - g.fire.z) < 3.1;
  const larder = () => g.types.filter((t) => kindOf(t) && g.count(t) > 0), left = (t) => g.count(t) - chosen.filter((q) => q === t).length, enough = () => larder().reduce((n, t) => n + g.count(t), 0) >= 2;
  const wet = () => g.count('water') > 0;
  // ── 재료 고르기
  function open() { if (enough() && !wet()) { g.toast('요리에는 물이 하나 필요해요. 바다나 호수에서 🪣 물을 떠 오세요', 4200); return; } if (!enough()) { g.toast('꽃·버섯·열매·물고기를 두 개 이상, 물도 한 개 가져오면 요리할 수 있어요', 3600); return; } picking = true; chosen = []; g.sound.cookLoad(); g.unlock(); render(); g.refresh(); $('potBag').querySelector('button:not(:disabled)')?.focus(); }
  function close() { picking = false; chosen = []; g.refresh(); g.relock(); }
  function cell(t, n, label, on) { const b = document.createElement('button'); b.type = 'button'; b.className = `slot${t ? '' : ' empty'}`; if (t) { b.append(g.face(t)); b.title = g.goods[t].name; b.setAttribute('aria-label', `${g.goods[t].name} ${label}`); b.dataset.t = t; if (n !== null) { const s = document.createElement('small'); s.textContent = `×${n}`; b.append(s); if (!n) b.disabled = true; } b.addEventListener('click', on); } else b.disabled = true; return b; }
  function render(focus) {
    const w = document.createElement('div'), wn = document.createElement('small'); w.className = 'slot wet'; w.title = `물 1개가 꼭 들어가요 (가진 물 ${g.count('water')}개)`; w.setAttribute('role', 'img'); w.setAttribute('aria-label', w.title); wn.textContent = '물 1개'; w.append(g.face('water'), wn);
    $('potIn').replaceChildren(w, ...[0, 1, 2].map((i) => cell(chosen[i], null, '빼기', () => { const t = chosen.splice(i, 1)[0]; render(t); })));
    $('potBag').replaceChildren(...larder().map((t) => cell(t, left(t), '넣기', () => add(t))));
    const id = chosen.length > 1 ? resolve(chosen) : null; if (id) prepare(id, chosen); $('potSay').textContent = !chosen.length ? '냄비에 물을 부었어요. 재료를 두세 개 골라 넣어요' : !id ? '하나 더 넣어 볼까요?' : made[id] ? `${byId[id].name}의 향이 나요` : '처음 맡아 보는 맛있는 냄새가 나요';
    $('potGo').disabled = !id; if (chosen.length === 3) $('potGo').focus(); else if (focus) ($('potBag').querySelector(`[data-t="${focus}"]:not(:disabled)`) || $('potBag').querySelector('button:not(:disabled)') || $('potGo')).focus();
  }
  function add(t) { if (chosen.length > 2 || left(t) < 1) return; chosen.push(t); g.sound.cook('plop'); render(t); }
  function pickKey(e) {
    const c = e.code; if (c === 'Escape' || c === 'KeyX') { close(); return true; } if (c === 'KeyQ' || c === 'Backspace') { const t = chosen.pop(); if (t) render(t); return true; } if (c === 'KeyR') { if (!$('potGo').disabled) begin(chosen.slice()); return true; }
    if (c === 'KeyE') { const b = document.activeElement; if (b?.closest?.('#pot') && !e.repeat) b.click(); return true; }
    const d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[c]; if (!d) return c !== 'Tab' && c !== 'Enter' && c !== 'Space';
    const all = [...$('pot').querySelectorAll('button:not(:disabled)')], at = document.activeElement, r = all.includes(at) ? at.getBoundingClientRect() : null; if (!r) { all[0]?.focus(); return true; } let best = null, bs = 1e9; for (const b of all) { if (b === at) continue; const q = b.getBoundingClientRect(), dx = q.x + q.width / 2 - r.x - r.width / 2, dy = q.y + q.height / 2 - r.y - r.height / 2, f = dx * d[0] + dy * d[1], side = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (f > 8 && f + side * (d[0] ? 6 : 0.6) < bs) { bs = f + side * (d[0] ? 6 : 0.6); best = b; } } best?.focus(); return true;
  }
  $('potGo').addEventListener('click', () => { if (chosen.length > 1) begin(chosen.slice()); }); $('potClose').addEventListener('click', close); $('pot').addEventListener('click', (e) => { if (e.target === $('pot')) close(); });
  // ── 요리하기
  let jobs = [], jobFor = '', slow = 0;
  const prepare = (id, types) => { const k = id + types.join(); if (k !== jobFor) { jobFor = k; jobs = warm(id, types.map((t) => ({ type: t, kind: kindOf(t) }))); } };
  function begin(types) {
    if (now || types.length < 2 || !wet() || types.some((t) => g.count(t) < types.filter((q) => q === t).length)) return false; g.take('water'); for (const t of types) g.take(t);
    now = { id: resolve(types), types }; phase = 'cook'; age = 0; g.sound.cookLoad(); prepare(now.id, types); picking = false; chosen = []; $('cookCard').classList.remove('on'); el.classList.add('on'); g.busy(); g.refresh(); g.relock();
    const pal = g.pal(), im = {}; for (const p of ['normal', 'happy', 'wow']) { const u = pal && g.pose(pal.color, p)?.url; if (u) { im[p] = new Image(); im[p].src = u; } }
    stage.start({ id: now.id, items: types.map((t) => ({ type: t, kind: kindOf(t) })), pal: pal ? (k) => (k === 'serve' || k === 'flip' ? im.happy : k === 'fry' || k === 'pour' || k === 'reduce' ? im.wow || im.normal : im.normal) : null,
      onStep(text, i, n) { $('cookStep').textContent = text; $('cookDots').replaceChildren(...Array.from({ length: n }, (_, k) => { const d = document.createElement('i'); if (k <= i) d.className = 'on'; return d; })); },
      onDone() { ready(); } });
    return now.id;
  }
  function ready() { phase = 'ready'; wait = 0; const d = byId[now.id], first = !made[now.id]; made[now.id] = (made[now.id] || 0) + 1; save(); g.sound.cookLoop(0, 0); g.sound.chime(first); $('cookName').textContent = d.name; $('cookSay').textContent = d.say; $('cookNew').hidden = !first; $('cookCard').classList.add('on'); }
  function eat() {
    if (phase !== 'ready') return; const id = now.id; phase = null; now = null; el.classList.remove('on'); $('cookCard').classList.remove('on'); const pic = plateTex[id] ||= (() => { const t = new g.THREE.CanvasTexture(dish(id)); t.colorSpace = g.THREE.SRGBColorSpace; return t; })(); if (g.indoors()) g.dine(pic); else { g.setSitting(true); plateMat.uniforms.uMap.value = pic; plateAt = 11; } g.sound.cook('eat'); const who = g.share(id === 'pancake' ? 3 : 2); g.toast(who ? `${who} 함께 맛있게 먹었어요` : '따끈하게 한 그릇 비웠어요', 4200); g.refresh();
  }
  function key(e) { if (e.code === 'KeyE' || e.code === 'Space') { if (!e.repeat) { if (phase === 'ready') eat(); else stage.act(); } } else if (e.code === 'KeyX' && phase === 'cook' && !e.repeat) stage.skip(); return e.code !== 'KeyO' && e.code !== 'KeyF'; }
  el.addEventListener('click', () => { if (phase === 'ready') eat(); else g.relock(); });
  function update(t, dt) {
    if (jobs.length && (picking || phase)) jobs.shift()();
    if (phase) { age += dt; if (phase === 'cook') stage.update(Math.min(dt, 0.05)); else { wait += dt; stage.idle(dt); if (g.auto() && wait > 3.2) eat(); } if (phase) { const q = performance.now(); stage.draw(); if (!jobs.length) { slow += (performance.now() - q - slow) * 0.05; if (slow > 10 && quality.k > 0.5) { quality.k -= 0.1; slow = 6; } } } }
    if (plateAt > 0) { plateAt -= dt; const f = g.camYaw(), x = g.player.x - Math.sin(f) * 0.5 - Math.cos(f) * 0.95, z = g.player.z - Math.cos(f) * 0.5 + Math.sin(f) * 0.95, s = 0.72 * Math.min(1, plateAt * 3, (11 - plateAt) * 4 + 0.01), d = g.dummy; d.position.set(x, g.groundAt(x, z) - 0.02, z); d.rotation.set(0, 0, 0); d.scale.set(s * 720 / 560, s, 1); d.updateMatrix(); plate.setMatrixAt(0, d.matrix); plate.instanceMatrix.needsUpdate = true; plate.visible = plateAt > 0; if (!g.sitting()) plateAt = Math.min(plateAt, 0.3); }
  }
  //  자동 산책이 고르는 재료: 아직 못 만든 요리를 먼저
  function suggest() { if (!wet()) return null; const L = larder().filter((t) => !BLOOMS[t] || g.count(t) > 1), out = []; for (const a of L) for (const b of L) if (a !== b || g.count(a) > 1) out.push([a, b]); return out.sort((p, q) => (made[resolve(p)] || 0) - (made[resolve(q)] || 0) || Math.random() - 0.5)[0] || null; }
  return { open, close, pickKey, key, begin, eat, update, near, suggest, stage, book: DISHES, url: dishURL, get made() { return made; }, get picking() { return picking; }, get active() { return !!phase; }, get phase() { return phase; }, get covered() { return !!phase && age > 0.9; }, count: () => DISHES.filter((d) => made[d.id]).length };
}
