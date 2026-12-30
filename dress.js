// 캐릭터 꾸미기 창. 집의 화장대·옷장이나 텐트의 거울 앞에서만 연다. 고르는 대로 바로 입고, 닫으면 저장한다
//  저장(fow:look:v1): { now: 고른 번호 배열, keep: [차림 세 벌] }. 번호만 남기고 그림은 그때그때 그린다
import { BARE, SLOTS, TABS, drawPerson, lookOr, plainLook, randomLook } from './person.js?v=225';
import { cleanBody } from './shared.js?v=225';
const KEY = 'fow:look:v1', KEEP = 3, HAT = 16, CLOAKS = [0, 4, 5];
export function readLook() { let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { /* 처음 모습 */ } return { now: [...lookOr(s?.now)], keep: Array.from({ length: KEEP }, (_, i) => cleanBody(s?.keep?.[i])) }; }
/** g: { $, sound, toast, calm, refresh, unlock, relock, cape(), doll(), worn(look) 다 입었을 때 } */
export function createDress(g) {
  const { $ } = g, S = readLook(); let open = false, tab = 0, row = 0, was = null, wait = 0, rolls = 0; const el = (t, c, text) => { const e = document.createElement(t); if (c) e.className = c; if (text !== undefined) e.textContent = text; return e; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { /* 이번 판에만 */ } }, slots = () => SLOTS.map((s, i) => ({ ...s, i })).filter((s) => s.tab === tab), same = (a, b) => a.every((n, i) => n === b[i]);
  const nameOf = (s, k) => (s.dye ? s.list[k][0] : s.list[k]);
  function paint(cv, look, kind = 'front', crop = false) { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); if (crop) { const k = cv.width / 212; c.setTransform(k, 0, 0, k, -22 * k, -2 * k); } else { const k = Math.min(cv.width / 256, cv.height / 384); c.setTransform(k, 0, 0, k, (cv.width - 256 * k) / 2, (cv.height - 384 * k) / 2); } drawPerson(c, 256, 384, kind, g.cape(), g.doll(), look); }
  const sample = (s, k) => { const L = [...S.now]; L[s.i] = k; if (s.i === 1 || s.i === 2) L[HAT] = 1; /* 머리는 모자를 벗겨 보여 준다 */ return L; };
  /** 바뀐 모습을 다시 그린다. 여러 번 눌러도 한 장면에 한 번만 */
  function redraw() { if (wait) return; wait = requestAnimationFrame(() => { wait = 0; if (!open) return; paint($('dressFront'), S.now); paint($('dressBack'), S.now, 'back'); for (const cv of $('dressList').querySelectorAll('canvas')) { const s = SLOTS[+cv.dataset.s]; paint(cv, sample({ ...s, i: +cv.dataset.s }, +cv.dataset.k), s.name === '가방' ? 'back' : 'front', !!s.crop); } keeps(); }); }
  function mark() { for (const b of $('dressList').querySelectorAll('.look')) { const on = S.now[+b.dataset.s] === +b.dataset.k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } for (const p of $('dressList').querySelectorAll('.lookRow')) { const s = SLOTS[+p.dataset.s]; p.querySelector('.lookName span').textContent = nameOf(s, S.now[+p.dataset.s]); } $('dressBackTo').disabled = same(S.now, was); $('dressBare').disabled = plainLook(S.now); $('dressTell').textContent = tab === 2 && CLOAKS.includes(S.now[9]) && S.now[12] ? '아래옷은 긴 윗옷 아래로 조금만 보여요' : ''; }
  const KIND = ['hair', 'face', 'cloth', 'trinket'];
  function pick(i, k, focus = true) { if (S.now[i] === k) return; S.now[i] = k; g.sound.dress(SLOTS[i].dye ? 'dye' : KIND[SLOTS[i].tab]); changed(); if (focus) aim(); }
  function changed(pop = true) { mark(); redraw(); if (pop && !g.calm) for (const q of ['dressFront', 'dressBack']) { $(q).getAnimations?.().forEach((a) => a.cancel()); $(q).animate?.([{ transform: 'scale(1.05,.95)' }, { transform: 'scale(.98,1.03)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); } }
  /** 지금 줄에서 고른 칸으로 초점을 옮긴다 */
  function aim() { const R = $('dressList').children[row]; if (!R) return; const b = R.querySelector('.look.on'); b?.focus({ preventScroll: true }); R.scrollIntoView({ block: 'nearest', behavior: g.calm ? 'auto' : 'smooth' }); }
  function list() {
    $('dressTabs').replaceChildren(...TABS.map(([icon, name], i) => { const b = el('button', i === tab ? 'on' : '', `${icon} ${name}`); b.type = 'button'; b.setAttribute('aria-pressed', i === tab); b.addEventListener('click', () => turn(i)); return b; }));
    $('dressList').replaceChildren(...slots().map((s, r) => { const box = el('div', 'lookRow'), name = el('p', 'lookName'), set = el('div', `lookSet${s.dye ? ' dyes' : ''}`); box.dataset.s = s.i; name.append(el('b', '', s.name), el('span')); set.setAttribute('role', 'radiogroup'); set.setAttribute('aria-label', s.name);
      s.list.forEach((_, k) => { const b = el('button', 'look'); b.type = 'button'; b.dataset.s = s.i; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', nameOf(s, k)); b.title = nameOf(s, k); if (s.dye) { const c = s.list[k][1]; if (c) b.style.setProperty('--dye', c); else b.classList.add('none'); } else { const cv = el('canvas'); cv.width = s.crop ? 112 : 80; cv.height = s.crop ? 112 : 120; cv.dataset.s = s.i; cv.dataset.k = k; b.append(cv); } b.addEventListener('click', () => { row = r; pick(s.i, k); }); b.addEventListener('focus', () => { row = r; }); set.append(b); }); box.append(name, set); return box; }));
    mark(); redraw(); $('dressList').scrollTop = 0;
  }
  function keeps() { $('dressKeep').replaceChildren(...S.keep.map((L, i) => { const d = el('div', 'keepOne'), cv = el('canvas'), on = L && same(L, S.now), wearIt = el('button', 'bagBtn tiny', on ? '입는 중' : '입기'), put = el('button', 'bagBtn tiny', '담기'); cv.width = 72; cv.height = 108; wearIt.type = put.type = 'button'; if (L) paint(cv, L); wearIt.disabled = !L || on; put.disabled = !!on; wearIt.setAttribute('aria-label', `${i + 1}번 차림 입기`); put.setAttribute('aria-label', `${i + 1}번 자리에 지금 차림 담기`); wearIt.addEventListener('click', () => { S.now = [...L]; g.sound.dress('cloth'); changed(); }); put.addEventListener('click', () => { S.keep[i] = [...S.now]; save(); g.sound.dress('keep'); keeps(); $('dressTell').textContent = `${i + 1}번 자리에 지금 차림을 담았어요`; }); d.append(cv, wearIt, put); return d; })); }
  function turn(i) { tab = (i + TABS.length) % TABS.length; row = 0; g.sound.soft('move'); list(); aim(); }
  function dice() { S.now = randomLook(); rolls += 1; g.sound.dress('dice'); changed(); aim(); }
  function show(at = 0) { if (open) return; open = true; tab = at; row = 0; was = [...S.now]; g.unlock(); g.sound.dress('open'); g.refresh(); list(); aim(); }
  function close() { if (!open) return; open = false; cancelAnimationFrame(wait); wait = 0; const moved = !same(S.now, was); if (moved) { save(); g.worn(S.now); g.sound.dress('done'); } g.refresh(); g.relock(); if (moved) g.toast(plainLook(S.now) ? '처음 모습으로 돌아왔어요' : '새 차림으로 갈아입었어요', 2800); }
  function key(e) {
    const c = e.code; if (['Escape', 'KeyX', 'KeyE'].includes(c)) { if (!e.repeat) close(); return true; } if (c === 'KeyQ' || c === 'KeyR') { if (!e.repeat) turn(tab + (c === 'KeyQ' ? -1 : 1)); return true; } if (c === 'KeyC') { if (!e.repeat) dice(); return true; }
    const L = slots(), v = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c], h = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c]; if (v) { const n = Math.max(0, Math.min(L.length - 1, row + v)); if (n !== row) { row = n; g.sound.soft('move'); } aim(); return true; } if (h) { const s = L[row], n = s.list.length; pick(s.i, (S.now[s.i] + h + n) % n); return true; }
    return !['Tab', 'Enter', 'Space'].includes(c);
  }
  $('dressClose').addEventListener('click', close); $('dressDice').addEventListener('click', dice); $('dressBackTo').addEventListener('click', () => { S.now = [...was]; g.sound.dress('cloth'); changed(); }); $('dressBare').addEventListener('click', () => { S.now = [...BARE]; g.sound.dress('cloth'); changed(); }); $('dress').addEventListener('click', (e) => { if (e.target === $('dress')) close(); });
  return { show, close, key, get open() { return open; }, get now() { return S.now; }, get plain() { return plainLook(S.now); } };
}
