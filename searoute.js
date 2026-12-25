// 구조 보트가 갈 바닷길: 빠진 자리에서 가장 가까운 선착장까지. 바다로 이어지지 않은 호수라면 가까운 물가까지
const C = 5, DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
/** wet(x, z): 보트가 뜰 만큼 깊은가. moors: 보트를 매어 둔 자리들. shore(x, z): 사람이 설 수 있는 물가인가. 한 번에 몇 ms씩만 셈하도록 나눠 돌린다 */
export function* seaRoute(x0, z0, { wet, moors, shore }) {
  const memo = new Map(), key = (i, j) => i * 4096 + j, w = (i, j) => { const k = key(i, j); let v = memo.get(k); if (v === undefined) memo.set(k, v = wet(x0 + i * C, z0 + j * C)); return v; };
  const far = (i, j) => Math.min(...moors.map((q) => Math.hypot(q.x - x0 - i * C, q.z - z0 - j * C))) / C, cost = new Map([[key(0, 0), 0]]), from = new Map(), heap = [], done = new Set(); let end = null, n = 0;
  const push = (f, i, j) => { let c = heap.length; heap.push([f, i, j]); while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let p = 0; for (;;) { let c = p * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c += 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; p = c; } } return t; };
  push(far(0, 0), 0, 0);
  while (heap.length && n < 26000) { const [, i, j] = pop(), k = key(i, j); if (done.has(k)) continue; done.add(k); n += 1; if (n % 60 === 0) yield null; if (far(i, j) * C < 7) { end = [i, j]; break; }
    for (const [a, b, d] of DIRS) { const u = i + a, v = j + b, q = key(u, v); if (done.has(q) || !w(u, v)) continue; const c = cost.get(k) + d; if (c < (cost.get(q) ?? 1e9)) { cost.set(q, c); from.set(q, [i, j]); push(c + far(u, v), u, v); } } }
  if (end) {
    const L = []; for (let q = end; q; q = from.get(key(...q))) L.push([x0 + q[0] * C, z0 + q[1] * C]); L.reverse(); let k = 0, best = 1e9; moors.forEach((q, i) => { const d = Math.hypot(q.x - L.at(-1)[0], q.z - L.at(-1)[1]); if (d < best) { best = d; k = i; } });
    const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(d / 2.5); for (let i = 1; i < m; i += 1) if (!wet(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m)) return false; return true; };
    const P = [L[0]]; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 40); while (j > i + 1 && !clear(L[i], L[j])) j -= 1; P.push(L[j]); i = j; yield null; } P.push([moors[k].x, moors[k].z]);
    //  모퉁이를 둥글게 깎는다
    const R = [P[0]]; for (let q = 1; q < P.length - 1; q += 1) { const a = P[q - 1], b = P[q], c = P[q + 1], cut = (o) => { const d = Math.hypot(o[0] - b[0], o[1] - b[1]) || 1, m = Math.min(5, d * 0.4) / d; return [b[0] + (o[0] - b[0]) * m, b[1] + (o[1] - b[1]) * m]; }; if (P.length > 9) R.push(b); else R.push(cut(a), cut(c)); } R.push(P.at(-1));
    if (R.length <= 20) return { p: R.map((q) => q.map((v) => +v.toFixed(1))), k };
  }
  for (let r = 1; r < 70; r += 1) { for (let i = 0, m = Math.ceil(r * 5); i < m; i += 1) { const a = i / m * 6.2832, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if (shore(x, z)) return { p: [[+x0.toFixed(1), +z0.toFixed(1)], [+x.toFixed(1), +z.toFixed(1)]], k: -1 }; } if (r % 4 === 0) yield null; }
  return null;
}
