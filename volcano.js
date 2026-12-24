// 화산섬. 앞부분(자리·땅 색)은 늘 읽고 가볍다. 모형은 volcano-look.js가 가까이 갈 때 만든다.
import { VOLC } from './shared.js?v=190';
import { trailAt, trailGap } from './isles.js?v=190';
const cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const VOLC_ITEMS = {
  obsidian: { name: '흑요석', icon: '🖤', isle: true, hint: '화산섬 산비탈에서', say: '용암이 식어 유리가 됐어요', size: 0.62, w: 1.15 },
  flameflower: { name: '불꽃꽃', icon: '🌺', isle: true, hint: '화산섬에서만 피어요', say: '따뜻한 땅을 좋아하는 꽃이에요', size: 0.86, w: 0.8 },
};
/** 바위·마른 나무·줍는 것의 자리. 화산만의 난수라 처음 섬들의 자리와 섞이지 않는다 */
export function volcanoSpots({ seeded, heightAt, waterY }) {
  const rnd = seeded(33520501), free = (x, z, pad) => { const dx = x - VOLC.x, dz = z - VOLC.z, r = Math.hypot(dx, dz); return r > 22 && trailGap(dx, dz)[0] > 2 + pad && VOLC.flats.every((q) => Math.hypot(x - q.x, z - q.z) > q.a + pad) && heightAt(x, z) > waterY + 0.5; };
  const all = [], pick = (n, r0, r1, pad, gap, more) => { const L = []; for (let i = 0; i < 6000 && L.length < n; i += 1) { const a = rnd() * 6.2832, r = r0 + Math.sqrt(rnd()) * (r1 - r0), x = VOLC.x + Math.cos(a) * r, z = VOLC.z + Math.sin(a) * r; if (!free(x, z, pad) || all.some((q) => Math.hypot(q.x - x, q.z - z) < gap + (q.r || 0))) continue; const q = { x, z, y: heightAt(x, z), a: rnd() * 6.283, ...more(rnd) }; L.push(q); all.push(q); } return L; };
  const rocks = pick(46, 24, 72, 1.3, 2.4, (r) => ({ r: 0.5 + r() ** 2 * 1.5 })), trees = pick(11, 34, 66, 1.4, 4, (r) => ({ r: 0.3, h: 2.6 + r() * 1.6 }));
  return { rocks, trees, obsidian: pick(20, 24, 60, 0.4, 2.2, () => ({})), flameflower: pick(26, 28, 70, 0.4, 2.2, () => ({})), tufts: pick(260, 40, 73, 0.2, 0.7, (r) => ({ s: 0.4 + r() * 0.5 })), posts: Array.from({ length: 15 }, (_, i) => { const [a, r] = trailAt(0.02 + i * 0.068), q = r + 1.9; const x = VOLC.x + Math.cos(a) * q, z = VOLC.z + Math.sin(a) * q; return { x, z, y: heightAt(x, z) }; }) };
}
const mix = (o, c, k) => { for (let i = 0; i < 3; i += 1) o[i] += (c[i] - o[i]) * k; }, hex = (h) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2);
const BED = hex(0xf3e3b8), SAND = hex(0x8b8494), ASH = hex(0xb3a5ab), ROCK = hex(0x94848e), MOSS = hex(0xa6c98a), RUST = hex(0xcb9483), PATH = hex(0xdcc6ab), RIM = hex(0xbba79f);
export function paintVolcano(noise) {
  return (x, z, h, up, o) => {
    const dx = x - VOLC.x, dz = z - VOLC.z, r = Math.hypot(dx, dz), n = noise(x * 0.09, z * 0.09), m = noise(x * 0.035 + 40, z * 0.035);
    o[0] = ROCK[0]; o[1] = ROCK[1]; o[2] = ROCK[2]; mix(o, ASH, ss(0.35, 0.75, n) * 0.8); mix(o, RUST, ss(0.5, 0.75, m) * 0.6 * ss(6, 18, h)); mix(o, MOSS, ss(0.42, 0.6, 1 - m + n * 0.2 - 0.12) * (1 - ss(7, 15, h)) * ss(0.4, 1.6, h) * ss(0.7, 0.86, up) * 0.95); mix(o, RIM, ss(26, 30, h) * 0.7);
    mix(o, SAND, 1 - ss(0.1, 1.1, h)); mix(o, BED, 1 - ss(-4.5, -1.7, h)); if (r > 18 && r < 70 && h > -0.6) mix(o, PATH, (1 - ss(0.9, 2.9, trailGap(dx, dz)[0] + (n - 0.5) * 0.8)) * 0.85);
  };
}
