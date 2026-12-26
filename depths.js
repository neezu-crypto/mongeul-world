// 물 바닥: 바닷가 1m 깊이까지는 그대로 두고, 그 아래만 깊게 내린다. 호수는 가운데만 헤엄칠 만큼 깊다. 서버의 땅 자료는 1m 안쪽만 쓰므로 바뀌지 않는다
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 바다의 새 깊이(물낯에서 아래로 m) */
export const seaDepth = (d) => (d <= 1 ? d : 1 + 45 * (1 - Math.exp(-2.5 * (d - 1) / 45)));
/** 호수마다 물가에서 멀어진 만큼 더 깊게 할 깊이. raw: 처음 땅, lake(x, z): 호수와 그 둘레에서 1 */
export function createLakeBed({ raw, lake, half, level, most = 3.2, small = 300 }) {
  const N = half * 2, far = new Float32Array(N * N), q = [], ids = new Int32Array(N * N), on = (i, j) => raw(i - half + 0.5, j - half + 0.5) < level && lake(i - half + 0.5, j - half + 0.5) > 0;
  const wet = new Uint8Array(N * N); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) if (on(i, j)) wet[j * N + i] = 1;
  const pools = []; for (let k = 0; k < N * N; k += 1) { if (!wet[k] || ids[k]) continue; const id = pools.length + 1, L = [k]; ids[k] = id; let sx = 0, sz = 0; for (let n = 0; n < L.length; n += 1) { const m = L[n], i = m % N; sx += i; sz += (m - i) / N; for (const o of [i > 0 ? m - 1 : -1, i < N - 1 ? m + 1 : -1, m - N, m + N]) if (o >= 0 && o < N * N && wet[o] && !ids[o]) { ids[o] = id; L.push(o); } } pools.push({ x: sx / L.length - half, z: sz / L.length - half, size: L.length, cells: L }); }
  for (const p of pools) { if (p.size < small) continue; p.deep = true; const S = new Set(p.cells); for (const k of p.cells) { const i = k % N, j = (k - i) / N; let best = 9; for (let b = -9; b <= 9; b += 1) for (let a = -9; a <= 9; a += 1) { const d = Math.hypot(a, b); if (d < best && !S.has((j + b) * N + i + a)) best = d; } far[k] = best; } }
  const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? 0 : far[j * N + i]);
  return { pools, extra(x, z) { const a = x + half - 0.5, b = z + half - 0.5, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j; if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0; const d = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w, t = cl((d - 2) / 5); return most * t * t * (3 - 2 * t); } };
}
