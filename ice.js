import { seaEdge, MID, HALF, onLake } from './shared.js?v=206';
// 호수 빙판: 눈이 소복이 쌓이면 땅으로 둘러싸인 작은 호수만 얼고, 눈이 녹으면 다시 물이 된다. 바다와 이어진 넓은 물은 얼지 않는다.
const cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 땅으로 둘러싸인 호수 찾기. 지도 끝에서 물을 따라 번져 가며 닿는 곳은 모두 바다이고, 닿지 않고 남은 물만 호수다.
 *  돌려주는 함수는 호수와 그 둘레 물가에서 1, 나머지에서 0 */
export function findLakes({ heightAt, half, level }) {
  const N = half * 2, id = new Uint8Array(N * N), at = (x, z) => { const i = Math.floor(x + half), j = Math.floor(z + half); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) id[j * N + i] = heightAt(i - half + 0.5, j - half + 0.5) < level ? 1 : 0; // 0 땅 · 1 호수 · 2 바다 · 3 호수 둘레
  const near = (k, f) => { const i = k % N; if (i > 0) f(k - 1); if (i < N - 1) f(k + 1); if (k >= N) f(k - N); if (k < N * (N - 1)) f(k + N); };
  let q = []; const sea = (k) => { if (id[k] === 1) { id[k] = 2; q.push(k); } };
  for (let i = 0; i < N; i += 1) { sea(i); sea(N * (N - 1) + i); sea(i * N); sea(i * N + N - 1); }
  while (q.length) near(q.pop(), sea);
  for (let k = 0; k < N * N; k += 1) if (id[k] === 1) q.push(k);
  for (let r = 0; r < 8; r += 1) { const next = []; for (const k of q) near(k, (m) => { if (id[m] === 0) { id[m] = 3; next.push(m); } }); q = next; } // 얼음장이 물가에서 끊기지 않게 땅 밑까지
  return (x, z) => { const k = at(x, z); return k >= 0 && id[k] % 2 ? 1 : 0; };
}

/** (x, z)에서 (tx, tz)까지 걸어서 갈 수 있는가. 물에 막힌 섬에 남겨졌는지 볼 때 쓴다 */
export function canWalk({ groundAt, low }, x, z, tx, tz) {
  const N = HALF * 2, half = HALF - MID, id = new Uint8Array(N * N), cell = (v) => Math.min(N - 1, Math.max(0, Math.floor(v + half))), end = cell(tz) * N + cell(tx), q = [cell(z) * N + cell(x)]; id[q[0]] = 1;
  while (q.length) { const k = q.pop(), i = k % N, j = (k - i) / N; if (k === end) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, m = v * N + u; if (u < 0 || v < 0 || u >= N || v >= N || id[m]) continue; id[m] = 1; if (groundAt(u - half + 0.5, v - half + 0.5) > low) q.push(m); } }
  return false;
}

export function createIce(g) {
  const { player, toast, sound, waterY, inland } = g, Y = waterY + 0.06; let solid = false, warned = false, dry = { x: player.x, z: player.z }, slide = 0, veil = null;
  const icy = (x, z) => solid && g.heightAt(x, z) < Y && inland(x, z) > 0.5;
  /** 녹을 때 얼음 위에 있으면 가장 가까운 물가로 */
  function shore() { for (let r = 1; r < 170; r += 1.5) { const n = Math.max(10, Math.floor(r * 1.6)); for (let i = 0; i < n; i += 1) { const a = i / n * 6.283, x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r; if (seaEdge(x, z) < 6 || g.heightAt(x, z) < waterY + 0.35) continue; const c = g.collide(x, z, 0.5); if (c.x === x && c.z === z) return { x, z }; } } return dry; }
  function carry() {
    const q = shore(); veil ||= document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed;inset:0;background:#eef6fb;opacity:0;pointer-events:none;z-index:5;transition:opacity .9s' })); veil.style.transition = 'none'; veil.style.opacity = 1; void veil.offsetWidth; veil.style.transition = 'opacity 1.4s'; veil.style.opacity = 0;
    g.move(q.x, q.z); toast('얼음이 녹기 전에 물가로 나왔어요', 3600);
  }
  function update(t, dt, cover, melting) {
    g.shared.uIce.value = ss(0.25, 0.7, cover); const on = solid ? cover > 0.5 : cover > 0.74 && !melting; if (g.heightAt(player.x, player.z) > waterY + 0.1) { dry.x = player.x; dry.z = player.z; }
    if (on && !solid) { solid = true; warned = false; if (t > 5) { sound.ice?.('crack', 0.5); toast('🧊 숲속 작은 호수가 꽁꽁 얼었어요. 빙판에서는 미끄러워요', 4200); } g.onFreeze(); }
    else if (!on && solid) { const here = icy(player.x, player.z) && !g.away(); solid = false; if (here && g.groundAt(player.x, player.z) < waterY - 0.3) carry(); g.onThaw(); }
    if (!solid && !g.away() && g.groundAt(player.x, player.z) < waterY - 0.55) carry(); // 텐트에 있는 사이 녹은 경우처럼, 어떤 까닭으로든 못 걷는 깊은 물에 서 있으면 꺼내 준다
    const at = icy(player.x, player.z) && !g.away() && g.groundAt(player.x, player.z) < Y + 0.01; const rink = !at && !g.away() && player.onGround && onLake(player.x, player.z) && g.speed() < 9;
    if (solid && melting && cover < 0.93 && !warned) { warned = true; sound.ice?.('crack', 1); if (at) toast('쩌적… 얼음이 녹고 있어요. 물가로 나가요', 4600); }
    const v = (at || rink) && player.onGround ? g.speed() : 0; slide = v > 0.6 ? slide - dt : 0; if (slide < 0) { slide = 0.16; sound.ice?.('slide', cl(v / 8)); }
    api.under = at || rink;
  }
  const api = { update, icy, Y, under: false, get solid() { return solid; }, get dry() { return dry; } }; return api;
}
