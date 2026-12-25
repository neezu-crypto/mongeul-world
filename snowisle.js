// 눈섬. 앞부분(자리·땅 색·이글루 벽)은 늘 읽고 가볍다. 모형은 snowisle-look.js가 가까이 갈 때 만든다.
import { SNOW, BRIDGE, PADS, DOCKS, bridgeY } from './shared.js?v=205';
const cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const SNOW_ITEMS = {
  snowcrystal: { name: '눈꽃 결정', icon: '❄️', isle: true, hint: '눈섬의 눈밭에서', say: '똑같은 모양은 하나도 없대요', size: 0.6, w: 1 },
  winterberry: { name: '겨울 열매', icon: '🍒', isle: true, hint: '눈섬의 덤불에서', say: '눈을 맞을수록 달콤해져요', size: 0.9, w: 1.1 },
};
/** 썰매길 안인가 */
export const onLane = (x, z, m = 0) => Math.abs(x - SNOW.hill.x) < 4.2 + m && z > SNOW.hill.z - 4 - m && z < SNOW.hill.z + SNOW.hill.len + 6 + m;
/** 놀이 자리와 길목은 비워 둔다 */
export const snowFree = (x, z, pad = 0) => !onLane(x, z, pad) && Math.hypot(x - SNOW.lake.x, z - SNOW.lake.z) > SNOW.lake.r + 1 + pad && SNOW.flats.every((q) => Math.hypot(x - q.x, z - q.z) > q.a + pad) && bridgeY(x, z, 2 + pad) < -90 && Math.hypot(x - 205, z + 301) > 5 + pad /* 겨울 호수 팻말 앞 */;
export function snowSpots({ seeded, heightAt, waterY }) {
  const rnd = seeded(22534201), all = [], pick = (n, r1, pad, gap, more) => { const L = []; for (let i = 0; i < 6000 && L.length < n; i += 1) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * r1, x = SNOW.x + Math.cos(a) * r, z = SNOW.z + Math.sin(a) * r, y = heightAt(x, z); if (y < waterY + 0.7 || !snowFree(x, z, pad) || all.some((q) => Math.hypot(q.x - x, q.z - z) < gap + (q.r || 0))) continue; const q = { x, z, y, a: rnd() * 6.283, ...more(rnd) }; L.push(q); all.push(q); } return L; };
  return { firs: pick(58, 63, 1.4, 3.4, (r) => ({ r: 0.4, h: (3.4 + r() * 2.8) * 1.4 })), rocks: pick(16, 64, 1.2, 2.6, (r) => ({ r: 0.5 + r() * 0.8 })), snowcrystal: pick(24, 60, 0.4, 2.4, () => ({})), winterberry: pick(24, 58, 0.5, 2.4, () => ({})), bunnies: pick(SNOW.bunnies, 56, 1, 9, () => ({})) };
}
const mix = (o, c, k) => { for (let i = 0; i < 3; i += 1) o[i] += (c[i] - o[i]) * k; }, WHITE = [0.86, 0.94, 1.09], SHADE = [0.66, 0.79, 1.02], PACK = [0.74, 0.87, 1.06], ICE = [0.42, 0.70, 0.90], SAND = [0.62, 0.68, 0.76], BED = [0.89, 0.76, 0.47];
export function paintSnow(noise) {
  return (x, z, h, up, o) => {
    const n = noise(x * 0.12, z * 0.12), m = noise(x * 0.04 + 9, z * 0.04); o[0] = WHITE[0]; o[1] = WHITE[1]; o[2] = WHITE[2]; mix(o, SHADE, cl(ss(0.45, 0.8, n) * 0.35 + ss(0.5, 0.8, m) * 0.25 + (1 - ss(0.8, 0.97, up)) * 0.6));
    if (h > 0.8 && onLane(x, z)) mix(o, PACK, 1 - ss(2.4, 4.2, Math.abs(x - SNOW.hill.x))); mix(o, ICE, 1 - ss(SNOW.lake.r - 0.6, SNOW.lake.r + 0.5, Math.hypot(x - SNOW.lake.x, z - SNOW.lake.z))); mix(o, SAND, 1 - ss(0, 0.6, h)); mix(o, BED, 1 - ss(-4.5, -1.7, h));
  };
}
/** 이글루 벽: 문으로만 드나든다 */
export const igloo = (x, z, m = 0) => SNOW.igloos.findIndex((q) => Math.hypot(x - q.x, z - q.z) < SNOW.R + m);
export function pushIgloo(x, z, r) {
  for (const q of SNOW.igloos) {
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d > SNOW.R + 1.6 + r) continue; const s = Math.sin(q.dir), c = Math.cos(q.dir), f = dx * s + dz * c, w = dx * c - dz * s, half = 0.92 - r * 0.6;
    if (f > 1.2 && Math.abs(w) < 0.95) { const k = Math.min(half, Math.max(-half, w)); if (d > SNOW.R - 0.3 - r && f < SNOW.R + 1.05) { x = q.x + s * f + c * k; z = q.z + c * f - s * k; } continue; }
    if (f > SNOW.R - 0.4 && f < SNOW.R + 1.05 + r && Math.abs(w) < 1.25 + r) { const k = (w < 0 ? -1 : 1) * (1.25 + r); x = q.x + s * f + c * k; z = q.z + c * f - s * k; continue; } // 문간의 바깥 옆
    const to = d < SNOW.R ? Math.min(d, SNOW.R - 0.35 - r) : Math.max(d, SNOW.R + 0.15 + r); if (to !== d) { x = q.x + dx / (d || 1) * to; z = q.z + dz / (d || 1) * to; }
  }
  return [x, z];
}
