// 젖음: 물이 튄 자리의 천막·집·배·모닥불·사람이 재질대로 젖고 마른다. 오가는 소식 없이 각자 셈한다
import { OUT, RELIT, SHAKE, WETS, damp, soaks } from './laws.js?v=218';
export const SPOTS = 10, WIDE = 3.2;
export function createWet(g) {
  const { player, sound, calm, toast, spots } = g, list = [], me = { w: 0, wait: 0, drip: 0 }, pal = { w: 0, wait: 0, drip: 0 }; let land = 0;
  const matAt = (x, z) => { let m = 'stone', low = 6; for (const h of g.homes()) { const d = Math.hypot(h.x - x, h.z - z); if (d < low) { low = d; m = h.k === 'glass' ? 'glass' : 'wood'; } } return m; };
  /** (x, z)에 물이 떨어졌다. r: 퍼지는 반지름, k: 세기(명중 0.6에 곱한다) */
  function splash(x, z, r = WIDE, k = 1, y = 0) {
    const far = Math.hypot(x - player.x, z - player.z), add = (o, w) => { o.w = Math.min(1, o.w + w); };
    let s = list.find((q) => Math.hypot(q.x - x, q.z - z) < 1.4); if (!s) { if (list.length >= SPOTS) list.sort((a, b) => b.w - a.w).pop(); s = { x, z, w: 0, mat: matAt(x, z) }; list.push(s); } add(s, WETS.hit * k);
    for (const t of g.tents()) { const d = Math.max(0, Math.hypot(t.q.x - x, t.q.z - z) - 1.9), w = soaks(d, r, k); if (w && t.visible) { t.soak(w, x - t.q.x, z - t.q.z); if (Math.hypot(t.q.x - player.x, t.q.z - player.z) < 40) sound.swim('flop'); } }
    for (const f of g.fires()) { const w = soaks(Math.hypot(f.x - x, f.z - z), r, k); if (w) f.damp = Math.min(1, (f.damp || 0) + w); }
    for (const b of g.boats()) { const w = soaks(Math.max(0, Math.hypot(b.x - x, b.z - z) - 1), r, k); if (w) { const was = b.full > 0; g.pour(b, w); if (!was && b.full > 0) { g.hear(b.x, b.z, () => sound.sea('soak'), 60); if (g.mine(b)) toast('🛶 나무배에 물이 가득 찼어요. 잠시 뒤에 다시 떠올라요', 3600); } } }
    if (!g.swimming() && far < r && player.y < y + 3) { add(me, soaks(far, r, k)); add(pal, soaks(far, r, k) * 0.8); }
  }
  /** 물기를 턴다 */
  function dryOff(o, dt, at, voice) {
    if (o.w <= SHAKE) { o.wait = 0; } else { o.wait += dt; if (o.wait > 0.7) { o.w = 0.25; o.wait = 0; sound.swim('shake', voice); if (!calm) g.spray(...at, 14); return true; } }
    o.drip -= dt; if (o.w > 0.12 && o.drip <= 0) { o.drip = 0.25 + (1 - o.w) * 0.9 + Math.random() * 0.2; g.spray(...at, 1); if (voice === 1 && Math.random() < 0.3) sound.swim('drip', 0.7); } return false;
  }
  function update(dt) {
    const rain = g.rain(), in_ = g.inside(), warm = g.warm(player.x, player.z), drizzle = in_ ? 0 : rain; dt = Math.min(dt, 0.2); land = damp(land, dt, 'wood', rain);
    for (let i = list.length - 1; i >= 0; i -= 1) { const s = list[i]; s.w = damp(s.w, dt, s.mat); if (s.w < 0.02) list.splice(i, 1); } for (let i = 0; i < SPOTS; i += 1) { const s = list[i]; if (s) spots[i].set(s.x, s.z, s.w, WIDE); else spots[i].set(0, 0, 0, 1); }
    for (const t of g.tents()) if (t.w > 0.001 || rain > 0.01) t.soaked(damp(t.w, dt, 'cloth', rain * 0.4, g.warm(t.q.x, t.q.z)));
    for (const f of g.fires()) { if (!f.damp) continue; f.damp = damp(f.damp, dt, 'fire'); if (f.damp < 0.01) f.damp = 0; const was = !!f.out; if (!was && f.damp > OUT && !g.cooking(f)) { f.out = true; g.hear(f.x, f.z, () => sound.swim('hiss'), 30); g.smoke(f); } else if (was && f.damp < RELIT) { f.out = false; if (f.fuel !== 0) g.hear(f.x, f.z, () => sound.wood('ignite'), 24); } }
    if (g.swimming()) { me.w = 1; me.wait = 0; if (g.pal()?.wet) { pal.w = 1; pal.wait = 0; } return; }
    me.w = damp(me.w, dt, 'fur', drizzle, warm); pal.w = damp(pal.w, dt, 'fur', drizzle, warm); if (in_) return; const p = g.pal(); if (p?.wet) { pal.w = 1; pal.wait = 0; }
    dryOff(me, dt, [player.x, player.y + 1, player.z], 1); if (p && !p.wet && dryOff(pal, dt, [p.x, p.y + 0.5, p.z], 0.6)) g.shaken();
  }
  /** 비나 물에 젖어 손이 미끄러운 자리인가 */
  const slick = (x, z) => land > 0.5 || list.some((s) => s.w > 0.5 && Math.hypot(s.x - x, s.z - z) < WIDE);
  return { splash, update, slick, me, pal, list };
}
