// 산책 일기와 사진기. 오늘 한 일을 모아 일기가 저절로 쓰이고, 찍은 사진은 그날 쪽에 붙는다. 모두 이 브라우저에만 둔다.
import { store } from './save.js?v=198';
const KEY = 'fow:diary:v1', PICS = 'fow:photos:v1', MAX_DAYS = 90, MAX_PICS = 24, PW = 560, PH = 350;
const pad = (n) => String(n).padStart(2, '0'), stamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const batchim = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; }, obj = (w) => `${w}${batchim(w) ? '을' : '를'}`;
const count = (o, keep) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k, n]) => keep(k) && Number.isFinite(n) && n > 0).map(([k, n]) => [k, Math.floor(n)])) : {});

export function createDiary(g) {
  const $ = (id) => document.getElementById(id), { toast, sound } = g, blank = (d) => ({ d, m: 0, got: {}, first: [], ate: {}, pals: [], sky: 0, rain: 0, bow: 0, sit: 0, skip: 0, lamp: 0, seek: 0, song: 0, snow: 0, man: 0, home: 0 });
  let days = [], pics = [];
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(s)) for (const e of s.slice(-MAX_DAYS)) if (/^\d{4}-\d\d-\d\d$/.test(e?.d)) days.push({ ...blank(e.d), m: Math.max(0, +e.m || 0), got: count(e.got, (k) => g.goods[k]), first: (Array.isArray(e.first) ? e.first : []).filter((k) => g.goods[k]), ate: count(e.ate, (k) => g.dish(k)), pals: (Array.isArray(e.pals) ? e.pals : []).filter((n) => typeof n === 'string').map((n) => n.slice(0, 8)).slice(0, 8), sky: +e.sky || 0, rain: +e.rain || 0, bow: +e.bow || 0, sit: +e.sit || 0, skip: +e.skip || 0, lamp: +e.lamp || 0, seek: +e.seek || 0, song: +e.song || 0, snow: +e.snow || 0, man: +e.man || 0, home: +e.home || 0 }); } catch (_) { days = []; }
  try { const s = JSON.parse(localStorage.getItem(PICS) || 'null'); if (Array.isArray(s)) for (const q of s.slice(-MAX_PICS)) if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q?.u) && /^\d{4}-\d\d-\d\d$/.test(q.d)) pics.push({ d: q.d, u: q.u, c: String(q.c || '').slice(0, 40), auto: !!q.auto, hang: !!q.hang }); } catch (_) { pics = []; }
  const today = () => { const d = stamp(); let e = days[days.length - 1]; if (!e || e.d !== d) { e = days.find((q) => q.d === d); if (!e) { e = blank(d); days.push(e); days.sort((a, b) => (a.d < b.d ? -1 : 1)); if (days.length > MAX_DAYS) days.shift(); } } return e; };
  const save = () => store(KEY, JSON.stringify(days.map((e) => ({ ...e, m: Math.round(e.m), sit: Math.round(e.sit) })))), keepPics = () => store(PICS, JSON.stringify(pics)) !== false;

  // ── 하루를 지켜본다: 도감·요리·친구 수가 늘어난 만큼만 오늘 몫으로 적는다
  let last = null, lookAt = 2, saveAt = 15, px = null, pz = 0; const read = () => ({ j: { ...g.journal() }, c: { ...g.dishes() }, f: new Set(g.friends().map((m) => m.id)), s: g.sky(), r: g.rains(), b: g.bows() });
  function watch() {
    const n = read(); if (last) { const e = today(); for (const k in n.j) { const d = n.j[k] - (last.j[k] || 0); if (d > 0 && g.goods[k]) { e.got[k] = (e.got[k] || 0) + d; if (!last.j[k] && !e.first.includes(k)) e.first.push(k); } } for (const k in n.c) { const d = n.c[k] - (last.c[k] || 0); if (d > 0) e.ate[k] = (e.ate[k] || 0) + d; } for (const m of g.friends()) if (!last.f.has(m.id)) e.pals.push(m.name); e.sky += Math.max(0, n.s - last.s); e.rain += Math.max(0, n.r - last.r); e.bow += Math.max(0, n.b - last.b); } last = n;
  }
  // ── 일기 글
  function lines(e) {
    const out = [], seed = [...e.d].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), pick = (L, k = 0) => L[Math.abs(seed + k * 97) % L.length], N = (k) => g.goods[k].name, top = (o, f, n = 3) => Object.entries(o).filter(([k]) => f(k)).sort((a, b) => b[1] - a[1]).slice(0, n), list = (L, unit) => L.map(([k, n]) => `${N(k)} ${n}${unit}`).join(', ');
    if (e.m > 60) out.push(e.m > 3000 ? `오늘은 ${(e.m / 1000).toFixed(1)}km나 걸었다. 다리가 노곤하지만 기분이 좋다.` : pick([`느릿느릿 ${Math.round(e.m / 10) * 10}m쯤 걸었다.`, `발길 닿는 대로 ${Math.round(e.m / 10) * 10}m쯤 걸었다.`])); if (e.rain) out.push(e.bow ? '비가 지나간 하늘에 무지개가 떴다. 한참을 올려다봤다.' : pick(['비가 왔다. 잎사귀 우산에 빗방울이 톡톡 떨어졌다.', '빗소리를 들으며 걸었다.'], 1)); else if (e.bow) out.push('하늘에 무지개가 떴다.');
    if (e.pals.length) out.push(`${e.pals.join(', ')}${batchim(e.pals[e.pals.length - 1]) ? '이와' : '와'} 친구가 됐다. 오늘 가장 좋은 일이다.`); const fish = top(e.got, g.isFish), made = top(e.got, g.isMade), rest = top(e.got, (k) => !g.isFish(k) && !g.isMade(k));
    if (rest.length) out.push(`${list(rest, '개')}를 주웠다.`); if (fish.length) out.push(`낚시터에서 ${list(fish, '마리')}를 만났다.`); if (made.length) out.push(`${made.map(([k]) => N(k)).join(', ')} — 내 손으로 만들었다.`);
    const ate = Object.keys(e.ate).map((k) => g.dish(k).name); if (ate.length) out.push(`모닥불에서 ${obj(ate.slice(0, 3).join(', '))} 끓여 먹었다. ${pick(['속이 따뜻해졌다.', '냄새부터 맛있었다.', '또 먹고 싶다.'], 2)}`); if (e.sky) out.push('누워서 하늘을 봤다. 구름과 별에도 모양이 있었다.'); const fresh = e.first.filter((k) => !g.isMade(k)); if (fresh.length) out.push(`처음 만난 것 — ${fresh.slice(0, 6).map(N).join(', ')}.`); if (e.home) out.push('내 손으로 집을 지었다. 문을 여니 새 나무 냄새가 났다.'); if (e.snow) out.push('눈이 내렸다. 온 세상이 조용하고 하얬다.'); if (e.man) out.push(e.man > 1 ? `몽실 눈사람을 ${e.man}개나 만들었다. 나란히 서서 웃고 있다.` : '몽실 눈사람을 만들었다. 목도리도 둘러 주었다.'); if (e.song) out.push(e.song > 1 ? `오카리나를 ${e.song}곡 불었다. 몽실이들이 살랑살랑 몸을 흔들었다.` : '오카리나를 한 곡 불었다. 소리가 숲 사이로 퍼져 나갔다.'); if (e.seek) out.push(e.seek > 1 ? `몽실이와 숨바꼭질을 ${e.seek}번이나 했다. 웃음소리가 귀여웠다.` : '몽실이와 숨바꼭질을 했다. 나무 뒤에서 찾았다!'); if (e.skip > 2) out.push(`물수제비를 떴다. 돌멩이가 ${e.skip}번이나 통통 튀었다.`); if (e.lamp) out.push('밤하늘에 풍등을 띄웠다. 별들 사이로 천천히 올라갔다.'); if (e.sit > 90) out.push(`가만히 앉아 ${Math.round(e.sit / 60)}분을 쉬었다.`);
    if (!out.length) out.push('아직 하루가 비어 있다. 천천히 걸어 볼까.'); else out.push(pick(['내일도 느릿느릿.', '아무 일도 없어서 좋은 날.', '바람이 참 좋았다.', '오늘도 고마웠어.', '푹 자야지.'], 3)); return out;
  }
  // ── 일기장
  let open = false, at = 0, big = -1; const pages = () => { const S = new Set([...days.map((e) => e.d), ...pics.map((q) => q.d), stamp()]); return [...S].sort(); };
  function show() { watch(); open = true; at = pages().length - 1; big = -1; g.unlock(); render(); g.refresh(); $('diaryClose').focus(); sound.wood('rustle'); }
  function close() { open = false; big = -1; g.refresh(); g.relock(); }
  function turn(d) { const n = at + d; if (n < 0 || n >= pages().length) return; at = n; big = -1; render(); sound.wood('rustle'); }
  function render() {
    const P = pages(), d = P[at], e = days.find((q) => q.d === d) || blank(d), t = new Date(`${d}T12:00`); $('diaryDate').textContent = `${t.getMonth() + 1}월 ${t.getDate()}일 ${'일월화수목금토'[t.getDay()]}요일`; $('diaryPrev').disabled = at === 0; $('diaryNext').disabled = at === P.length - 1; $('diaryPage').textContent = `${at + 1} / ${P.length}`;
    $('diaryText').replaceChildren(...lines(e).map((s) => { const p = document.createElement('p'); p.textContent = s; return p; })); const mine = pics.map((q, i) => [q, i]).filter(([q]) => q.d === d), box = $('diaryPics');
    if (big >= 0 && pics[big]) { const q = pics[big], f = document.createElement('figure'), im = document.createElement('img'), c = document.createElement('figcaption'), row = document.createElement('div'); f.className = 'big'; im.src = q.u; im.alt = q.c; c.textContent = q.c; row.className = 'row'; for (const [text, fn] of [['돌아가기', () => { big = -1; render(); }], [q.hang ? '텐트에서 내리기' : '텐트에 걸기', () => { hang(q); render(); }], ['파일로 저장', () => keep(q)], ['지우기', (b) => { if (b.dataset.sure) { pics.splice(big, 1); keepPics(); big = -1; render(); } else { b.dataset.sure = '1'; b.textContent = '정말 지울까요?'; } }]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bagBtn'; b.textContent = text; b.addEventListener('click', () => fn(b)); row.append(b); } f.append(im, c, row); box.replaceChildren(f); return; }
    if (!mine.length) { const p = document.createElement('p'); p.className = 'none'; p.textContent = at === P.length - 1 ? 'K를 누르면 사진기를 꺼내요. 찍은 사진은 여기에 붙어요.' : '이날은 사진이 없어요.'; box.replaceChildren(p); return; }
    box.replaceChildren(...mine.slice(-6).map(([q, i], n) => { const b = document.createElement('button'), im = document.createElement('img'), c = document.createElement('span'); b.type = 'button'; b.className = 'snap'; b.style.setProperty('--r', `${[-2.4, 1.8, -1.2, 2.6, -1.9, 1.3][n % 6]}deg`); im.src = q.u; im.alt = ''; c.textContent = q.c; b.append(im, c); b.addEventListener('click', () => { big = i; render(); }); return b; }));
  }
  /** 텐트 깃발 줄에 사진을 건다. 두 장까지, 넘치면 먼저 건 사진을 내린다 */
  function hang(q) { if (q.hang) q.hang = false; else { const on = pics.filter((r) => r.hang); if (on.length > 1) on[0].hang = false; q.hang = true; toast('텐트 안 깃발 줄에 걸었어요'); sound.shutter?.(); } keepPics(); }
  function keep(q) { const a = document.createElement('a'); a.href = q.u; a.download = `몽글월드_${q.d}_${pics.indexOf(q) + 1}.jpg`; a.click(); }
  function key(e) { const k = e.code; if (['Escape', 'KeyL', 'KeyX'].includes(k)) { if (!e.repeat) { if (big >= 0 && k !== 'KeyL') { big = -1; render(); } else close(); } return true; } if (k === 'KeyA' || k === 'ArrowLeft') { turn(-1); return true; } if (k === 'KeyD' || k === 'ArrowRight') { turn(1); return true; } return !['Tab', 'Enter', 'Space'].includes(k); }
  $('diaryPrev').addEventListener('click', () => turn(-1)); $('diaryNext').addEventListener('click', () => turn(1)); $('diaryClose').addEventListener('click', close); $('diary').addEventListener('click', (e) => { if (e.target === $('diary')) close(); });

  // ── 사진기
  let cam = false, zoom = 1, shot = null, popT = 0; const canvas = document.createElement('canvas'); canvas.width = PW; canvas.height = PH;
  function camera(on = !cam) { if (on === cam) return; cam = on; zoom = 1; g.zoom(1); document.body.classList.toggle('shooting', on); $('finder').classList.toggle('on', on); if (on) { $('finderLeft').textContent = `${pics.length} / ${MAX_PICS}`; sound.tent('click'); } }
  function wheel(d) { zoom = Math.min(2.6, Math.max(1, zoom * (d < 0 ? 1.12 : 1 / 1.12))); g.zoom(zoom); }
  function snap(auto = false) { if (shot || (cam && popT > 0.2)) return false; if (pics.length >= MAX_PICS) { if (!auto) toast(`사진첩이 가득 찼어요(${MAX_PICS}장). L 일기에서 지우거나 파일로 옮겨 주세요`, 4200); return false; } shot = { auto }; return true; }
  /** 화면을 그린 바로 뒤에 불러, 그 그림을 사진으로 담는다 */
  function after(src) {
    if (!shot) return; const { auto } = shot; shot = null; const c = canvas.getContext('2d'), w = src.width, h = src.height, k = Math.min(w / PW, h / PH), sw = PW * k, sh = PH * k; c.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, PW, PH); const v = c.createRadialGradient(PW / 2, PH / 2, PH * 0.45, PW / 2, PH / 2, PW * 0.66); v.addColorStop(0, 'rgba(255,240,210,0)'); v.addColorStop(1, 'rgba(120,70,50,.20)'); c.fillStyle = v; c.fillRect(0, 0, PW, PH);
    const q = { d: stamp(), u: canvas.toDataURL('image/jpeg', 0.84), c: g.where(), auto }; pics.push(q); if (!keepPics()) { pics.pop(); toast('저장 공간이 모자라 사진을 남기지 못했어요'); return; } today(); save(); sound.shutter(); $('polaroidPic').src = q.u; $('polaroidText').textContent = q.c; popT = 2.6; $('polaroid').classList.remove('on'); void $('polaroid').offsetWidth; $('polaroid').classList.add('on'); if (cam) { $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); $('finderLeft').textContent = `${pics.length} / ${MAX_PICS}`; } g.cheer();
  }
  function update(t, dt) {
    if (px !== null) { const d = Math.hypot(g.player.x - px, g.player.z - pz); if (d > 0.001 && d < 1) today().m += d; } px = g.player.x; pz = g.player.z; if (g.resting()) today().sit += dt;
    if (t > lookAt) { lookAt = t + 3; watch(); } if (t > saveAt) { saveAt = t + 12; save(); } if (popT > 0 && (popT -= dt) <= 0) $('polaroid').classList.remove('on'); if (cam && !g.canShoot()) camera(false);
  }
  addEventListener('pagehide', () => { watch(); save(); });
  const note = (k, n) => { const e = today(); if (k === 'skip') e.skip = Math.max(e.skip, n); else e[k] += n; };
  return { note, show, close, key, camera, wheel, snap, after, update, lines, today, get open() { return open; }, get shooting() { return cam; }, get pics() { return pics; }, get days() { return days; }, hung: () => pics.filter((q) => q.hang).slice(-2), hang, room: () => MAX_PICS - pics.length, autoToday: () => pics.some((q) => q.auto && q.d === stamp()) };
}
