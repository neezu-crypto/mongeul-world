// 자리 잡기 도우미: 고른 자리가 막혔으면 바로 곁의 빈자리로 살짝 옮겨 준다. 한번 옮긴 자리는 되는 동안 지켜서 떨리지 않는다
export function nearby(ok, x, z, max, step, hold) {
  if (ok(x, z)) { hold.off = null; return { x, z }; } const o = hold.off; if (o && ok(x + o[0], z + o[1])) return { x: x + o[0], z: z + o[1] };
  for (let r = step; r <= max + 1e-6; r += step) for (let i = 0; i < 12; i += 1) { const a = i / 12 * 6.2832, dx = Math.cos(a) * r, dz = Math.sin(a) * r; if (ok(x + dx, z + dz)) { hold.off = [dx, dz]; return { x: x + dx, z: z + dz }; } }
  hold.off = null; return { x, z };
}
