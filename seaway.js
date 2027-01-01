// 바다 위의 추천 뱃길: 선착장과 선착장을 잇는 점선. 유람선을 운전하는 사람의 화면에만 그리고 서버는 쓰지 않는다.
//  길은 자동항해와 같은 길 찾기(ship.js seek)로 구하므로, 지형이나 선착장이 바뀌면 줄도 따라 바뀐다
import * as THREE from './vendor/three.module.min.js';
import { GATE, SHIP, along } from './shared.js?v=230';
import { chalk } from './raceline.js?v=230';
export const GAP = 7.5, LEN = 3.9, WIDE = 0.95, SEE = 170; const N = 220, NEAR = 11, cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, gone = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** 여는 다리를 지나는 길은 한가운데로 곧게 지나가게 한다 */
export function through(R) {
  const q = GATE.q, out = [R[0]]; for (let i = 1; i < R.length; i += 1) { const a = R[i - 1], b = R[i], [u0, s0] = along(q, ...a), [u1, s1] = along(q, ...b); if (s0 * s1 < 0) { const k = s0 / (s0 - s1), u = u0 + (u1 - u0) * k; if (Math.abs(u - q.len / 2) < GATE.half) { const e = Math.sign(s0), put = (s) => [GATE.x - q.dz * s, GATE.z + q.dx * s]; while (out.length > 1 && Math.hypot(out.at(-1)[0] - GATE.x, out.at(-1)[1] - GATE.z) < 17) out.pop(); out.push(put(e * 15), put(-e * 15)); let j = i; while (j < R.length - 1 && Math.hypot(R[j][0] - GATE.x, R[j][1] - GATE.z) < 17) j += 1; out.push(R[j]); i = j; continue; } } out.push(b); } return out;
}
/** 꺾인 길을 배가 돌 수 있게 둥글려 1m마다 한 점으로. 둥글린 자리가 뭍에 가까워지면 덜 깎는다 */
export function bend(R, room) {
  const L = [R[0]], line = (b) => { const a = L.at(-1), n = Math.ceil(gone(a, b)); for (let i = 1; i <= n; i += 1) L.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  for (let i = 1; i < R.length - 1; i += 1) { const a = R[i - 1], b = R[i], c = R[i + 1], da = gone(a, b), dc = gone(b, c); if (da < 0.5 || dc < 0.5) { line(b); continue; }
    for (let m = Math.min(26, da * 0.48, dc * 0.48); ; m *= 0.6) { const p = [b[0] + (a[0] - b[0]) * m / da, b[1] + (a[1] - b[1]) * m / da], q = [b[0] + (c[0] - b[0]) * m / dc, b[1] + (c[1] - b[1]) * m / dc], n = Math.max(2, Math.ceil(m * 2)), C = Array.from({ length: n }, (_, j) => { const t = (j + 1) / n, e = 1 - t; return [p[0] * e * e + b[0] * 2 * e * t + q[0] * t * t, p[1] * e * e + b[1] * 2 * e * t + q[1] * t * t]; }); if (m > 2 && C.some((v) => room(...v) < 5)) continue; line(p); L.push(...C); break; } }
  line(R.at(-1)); return L;
}
/** 선착장 사이의 길. 짧은 것부터 놓고, 이미 놓인 길과 겹치는 데는 빼서 한 줄로 합친다. 길 찾기 한 번마다 쉬어 간다 */
export function* lanes({ docks, mouths, seek, room, survey }) {
  while (survey && !survey(5)) yield null;
  const all = []; for (let i = 0; i < docks; i += 1) for (let j = i + 1; j < docks; j += 1) { let best = null; for (const a of mouths(i)) for (const b of mouths(j)) { const q = seek(...a[2], ...b[2], 14); if (q && (!best || q.len < best.len)) best = { len: q.len, R: [a[0], a[1], ...q.R, b[1], b[0]] }; yield null; } if (best) all.push({ k: [i, j], len: best.len, P: bend(through(best.R), room) }); }
  all.sort((a, b) => a.len - b.len); const out = [], laid = [];
  for (const { P } of all) { const near = P.map((p) => laid.find((q) => Math.abs(q[0] - p[0]) < NEAR && gone(p, q) < NEAR)), ease = (i, e) => { for (let d = 16; d; d -= 4) if (near[i + d * e]) return laid.reduce((m, q) => (gone(q, P[i + d * e]) < gone(m, P[i + d * e]) ? q : m)); return near[i]; }; let run = []; /* 갈림길은 비스듬히 들어가고 나온다 */ const end = (q) => { if (run.length > 24) { if (q) { run.length -= 8; run.push(q); } out.push(run); } run = []; }; P.forEach((p, i) => { if (near[i]) { if (run.length) end(ease(i, 1)); } else { if (!run.length && i) run.push(ease(i - 1, -1)); run.push(p); } }); end(); laid.push(...P); yield null; }
  return { lines: out, all };
}
/** 1m마다 찍은 점에서 줄 하나하나의 자리: [x, z, 방향, 걸어온 거리] */
const dashes = (P, from = 0) => { const D = []; let s = 0, next = from; for (let i = 1; i < P.length; i += 1) { const a = P[i - 1], b = P[i], d = gone(a, b); while (d > 0 && next <= s + d) { const k = (next - s) / d, e = P[Math.max(0, i - 2)], f = P[Math.min(P.length - 1, i + 1)]; D.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(-(f[0] - e[0]), -(f[1] - e[1])), next]); next += GAP; } s += d; } return D; };
export function createSeaway(g) {
  const geo = new THREE.PlaneGeometry(WIDE, LEN, 1, 1).rotateX(-Math.PI / 2), fade = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('aK', fade);
  const mat = chalk(WIDE, LEN, 0.45), M = new THREE.InstancedMesh(geo, mat, N), o = new THREE.Object3D(); M.frustumCulled = false; M.renderOrder = 2; M.visible = false; M.count = 0; g.scene.add(M);
  let work = null, net = null, flow = 0, key = null, path = null, at = 0, asked = -1e9, lost = false;
  /** 갈 곳이 정해져 있으면(자동항해, 지도 깃발) 그곳까지의 길 하나 */
  function aim(ship, t) {
    const S = ship.S, auto = ship.auto, f = auto ? null : g.flag(), to = auto ? auto.pts : f ? `${f.x},${f.z}` : null; if (!to) { key = path = null; return; }
    let off = 0; if (path) { let best = 1e9; for (let i = at, e = Math.min(path.length - 1, at + 60); i <= e; i += 1) { const d = gone(path[i], [S.x, S.z]); if (d < best) { best = d; at = i; } } off = best; }
    if (key === to && (auto || (off < 24 && !lost) || t - asked < 2)) return; if (key !== to) path = null; key = to; asked = t; at = 0; lost = false;
    if (auto) { path = bend(through([[S.x, S.z], ...auto.pts]), ship.room); return; }
    const q = Math.hypot(f.x - S.x, f.z - S.z) > 16 ? ship.seek(S.x, S.z, f.x, f.z) : null; path = q ? bend(through([[S.x, S.z], ...(q.R.length > 1 ? q.R.slice(1) : q.R)]), ship.room) : null;
  }
  return {
    mesh: M, get net() { return net; }, get path() { return path; },
    update(dt, t, ship) {
      M.visible = ship.helm; if (!ship.helm) { key = path = null; return; }
      if (!net) { work ||= lanes(ship.sea); const r = work.next(); if (r.done) { net = { ...r.value, D: r.value.lines.flatMap((P) => dashes(P, LEN)) }; work = null; } }
      aim(ship, t); if (!g.calm) flow = (flow + dt * 2.2) % GAP; mat.uniforms.uTint.value.copy(g.tint());
      const S = ship.S, c = Math.cos(S.dir), s = Math.sin(S.dir), far = Math.min(SEE, g.far()), D = path ? dashes(path.slice(at), flow) : net?.D || []; let k = 0;
      for (const [x, z, d, u] of D) { if (k >= N) break; const a = x - S.x, b = z - S.z, r = Math.hypot(a, b); if (r > far) continue;
        const hull = Math.max(Math.abs(a * c - b * s) - SHIP.W, Math.abs(a * s + b * c) - SHIP.L), v = ss(1.2, 4.5, hull) * (1 - ss(far * 0.6, far, r)) * (path ? ss(0, GAP, u) * 0.95 : 0.8); if (v < 0.01) continue;
        o.position.set(x, g.waterY + 0.07, z); o.rotation.y = d; o.updateMatrix(); M.setMatrixAt(k, o.matrix); fade.setX(k, v); k += 1; }
      M.count = k; M.instanceMatrix.needsUpdate = fade.needsUpdate = true;
    },
  };
}
