import { seaClamp } from './shared.js?v=226';
// 고스트모드: 운영자가 모습을 숨기고 벽과 바다를 지나 날아다니며 둘러본다. 누가 켤 수 있는지는 서버가 정한다.
//  서버는 고스트에게 자리도 번호도 주지 않으므로 다른 사람 화면에는 아무것도 가지 않는다. 여기서는 내 카메라만 움직인다.
const SLOW = 11, FAST = 38, TOP = 170;
export function createGhost({ player, keys, floor, water, land, toast, sound }) {
  let on = false, from = null, at = null, vx = 0, vy = 0, vz = 0;
  const down = (...c) => (c.some((k) => keys.has(k)) ? 1 : 0);
  return {
    get on() { return on; }, get speed() { return Math.hypot(vx, vy, vz); },
    /** 저장할 자리: 떠다니는 곳이 아니라 고스트가 되기 전에 서 있던 곳 */
    get from() { return from; }, HELP: [['WASD', '보는 쪽으로 날기'], ['Space', '위로'], ['C', '아래로'], ['Shift', '빠르게'], ['M', '지도에서 옮기기'], ['U', '고스트 끝내기']],
    /** 지도에서 옮길 때 */
    put(x, y, z) { at = { x, y, z }; player.x = x; player.y = y; player.z = z; vx = vy = vz = 0; },
    /** 서버가 받아 준 뒤에 부른다 */
    set(v) {
      if (v === on) return; on = v; sound?.fade(on); vx = vy = vz = 0; keys.clear();
      if (on) { from = { x: player.x, z: player.z, yaw: player.yaw }; player.y += 1.5; player.vy = 0; at = { x: player.x, y: player.y, z: player.z }; toast('👻 고스트모드예요. 다른 사람에게 보이지 않아요', 5000); return; }
      const p = land(player.x, player.z) || [from.x, from.z]; player.x = p[0]; player.z = p[1]; player.y = floor(...p); player.vy = 0; player.onGround = true; from = null; toast('고스트모드를 끝냈어요. 이제 모습이 보여요', 4200);
    },
    step(dt) {
      const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'), s = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'), u = down('Space') - down('KeyC'), cy = Math.cos(player.pitch), a = player.yaw;
      let x = -Math.sin(a) * cy * f + Math.cos(a) * s, y = Math.sin(player.pitch) * f + u, z = -Math.cos(a) * cy * f - Math.sin(a) * s; const n = Math.hypot(x, y, z), top = down('ShiftLeft', 'ShiftRight') ? FAST : SLOW, k = 1 - Math.exp(-dt * 7); if (n > 0) { x *= top / n; y *= top / n; z *= top / n; }
      vx += (x - vx) * k; vy += (y - vy) * k; vz += (z - vz) * k; /* 자리는 여기서만 정한다. 걷는 사람을 밀거나 구해 주는 장치가 옮겨도 되돌린다 */ player.x = at.x = seaClamp(at.x + vx * dt, 4); player.z = at.z = seaClamp(at.z + vz * dt, 4); /* 끝은 부표 줄. 화산섬과 눈섬은 처음 섬들의 네모(WORLD_HALF) 밖에 있다 */
      const low = Math.max(floor(player.x, player.z) - 1.2, water - 0.6); /* 물속으로는 들어가지 않는다 */ player.y = at.y = Math.max(low, Math.min(TOP, at.y + vy * dt)); player.vy = 0; player.moving = false; return n > 0;
    },
  };
}
