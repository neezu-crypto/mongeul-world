// 텐트의 겉모습: 집과 같은 붓칠 표면과 갈색 테두리로 만든 입체 천막. 내 것과 남의 것이 함께 쓴다.
//  좌표: 문이 +z, 바닥이 y=0. 천은 땅의 높낮이를 따라 늘어진다
import * as THREE from './vendor/three.module.min.js';
const PI = Math.PI, H = 3.8, R = 2.2, MR = 0.7, MY = 1.45, DOOR = 2.34, V3 = THREE.Vector3;
const CREAM = 0xfdeecf, PINK = 0xf6c6b4, HOLE = 0xc98f63, WARM = 0xfbd58c, WOOD = 0x9a7457, FLAGS = [0xf3a6a0, 0xfbe08e, 0xa6d4c4];
const yOf = (v) => (1 - v) * (1 - v) * H + 2 * v * (1 - v) * MY, vAt = (y) => { let a = 0, b = 1; for (let i = 0; i < 24; i += 1) { const m = (a + b) / 2; if (yOf(m) > y) a = m; else b = m; } return (a + b) / 2; };
/** 높이 비율 v(0 꼭대기 · 1 바닥), 문에서 잰 각 a의 천막 반지름. 기둥 사이는 살짝 처진다 */
const rOf = (v, a = PI / 8) => (0.05 + 2 * v * (1 - v) * MR + v * v * R) * (1 - 0.055 * v * (1 + Math.cos(8 * a)) / 2);
const on = (v, a, out = 0) => { const r = rOf(v, a) + out; return [Math.sin(a) * r, yOf(v), Math.cos(a) * r]; };

/** 천의 한 조각: 줄마다 [높이비율, 왼쪽 각, 오른쪽 각] */
function sheet(rows, cols, out = 0) {
  const p = [], n = [], u = [], at = (i, j) => { const [v, l, r] = rows[i]; return [v, l + (r - l) * j / cols]; };
  const nor = ([v, a]) => { const e = 0.01, P = new V3(...on(Math.max(0, v - e), a)), Q = new V3(...on(Math.min(1, v + e), a)), A = new V3(...on(Math.max(v, 0.02), a - e)), B = new V3(...on(Math.max(v, 0.02), a + e)); return Q.sub(P).cross(B.sub(A)).normalize().toArray(); };
  const put = (q) => { p.push(...on(q[0], q[1], out)); n.push(...nor(q)); u.push(q[1] * 0.9, q[0] * 1.6); };
  for (let i = 0; i + 1 < rows.length; i += 1) for (let j = 0; j < cols; j += 1) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); for (const q of [a, b, c, a, c, d]) put(q); }
  const g = new THREE.BufferGeometry(), f = (x, k) => new THREE.BufferAttribute(new Float32Array(x), k); g.setAttribute('position', f(p, 3)); g.setAttribute('normal', f(n, 3)); g.setAttribute('uv', f(u, 2)); return g;
}
function draw(b) {
  const VS = [0, 0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, 1], S = PI / 180 * 10, mids = [40, 86.67, 133.33, 180, 226.67, 273.33, 320].map((d) => d * PI / 180);
  let from = mids[6] - PI * 2 + S; for (const m of mids) { b.put(0, 'plain', sheet(VS.map((v) => [v, from, m - S]), from < 0 ? 12 : 6), { color: CREAM }); b.put(0, 'plain', sheet(VS.map((v) => [v, m - S, m + S]), 3), { color: PINK }); from = m + S; }
  //  문: 갈색 안쪽과 새어 나오는 불빛, 양옆에 걷어 묶은 천
  const half = (y, w, top) => { const v = vAt(y); return Math.asin(Math.min(0.9, w * Math.pow(Math.max(0, 1 - y / top), 0.72) / rOf(v, 0))); }, ys = (top, n) => Array.from({ length: n + 1 }, (_, i) => top * (1 - i / n));
  b.put(0, 'plain', sheet(ys(DOOR, 10).map((y) => [vAt(y), -half(y, 0.64, DOOR), half(y, 0.64, DOOR)]), 6, 0.025), { color: HOLE, line: false });
  b.put(0, 'plain', sheet(ys(0.46, 5).map((y) => { const w = 0.4 * Math.sqrt(Math.max(0, 1 - (y / 0.46) ** 2)), h = Math.asin(w / R); return [vAt(y), -h, h]; }), 6, 0.04), { color: WARM, line: false });
  for (const s of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3(ys(DOOR + 0.04, 7).map((y) => new V3(...on(vAt(y), s * half(Math.min(y, DOOR), 0.68, DOOR), 0.05)))); b.put(0, 'plain', new THREE.TubeGeometry(path, 12, 0.062, 7), { color: 0xfff6e2 });
    const [x, y, z] = path.getPoint(0.62).toArray(); b.put(0, 'plain', new THREE.TorusGeometry(0.075, 0.022, 5, 10), { at: [x, y, z], rot: [PI / 2, 0, 0], color: 0xef9a94, line: false });
    b.put(0, 'plain', new THREE.CylinderGeometry(0.035, 0.05, 2.8, 7), { at: [s * 2.12, 1.35, 0.62], color: WOOD }); b.put(0, 'plain', new THREE.SphereGeometry(0.075, 8, 6), { at: [s * 2.12, 2.77, 0.62], color: WARM });
  }
  b.put(0, 'plain', new THREE.CylinderGeometry(0.035, 0.045, 0.4, 7), { at: [0, H + 0.1, 0], color: WOOD }); b.put(0, 'plain', new THREE.SphereGeometry(0.085, 8, 6), { at: [0, H + 0.32, 0], color: WARM });
  //  깃발 줄: 양쪽 기둥에서 문 위를 지난다
  const mid = on(vAt(2.54), 0, 0.3), rope = new THREE.QuadraticBezierCurve3(new V3(-2.12, 2.7, 0.62), new V3(0, mid[1] * 2 - 2.7, mid[2] * 2 - 0.62), new V3(2.12, 2.7, 0.62));
  b.put(0, 'plain', new THREE.TubeGeometry(rope, 16, 0.014, 4), { color: WOOD, line: false });
  for (let i = 0; i < 9; i += 1) { const t = 0.07 + i * 0.1075, q = rope.getPoint(t), d = rope.getTangent(t); b.put(0, 'plain', new THREE.ConeGeometry(0.13, 0.25, 4, 1).rotateY(PI / 4).scale(1, 1, 0.16), { at: [q.x, q.y - 0.12, q.z], rot: [0, Math.atan2(-d.z, d.x), PI], color: FLAGS[i % 3] }); }
}

export function createTentSkins({ scene, heightAt }) {
  let kit = null, plan = null; const all = new Set();
  const GLOW = 'col = mix(col, uWash, uRoom);';
  /** 천막 하나. set으로 자리를 정하고, 다 쓰면 free */
  function make() {
    const root = new THREE.Group(), q = { x: 0, z: 0, dir: 0, y: 0, k: 1, lamp: true }; let parts = null, mat = null, key = ''; root.visible = false; scene.add(root);
    function build() {
      const base = kit.mat('plain'); mat = new THREE.ShaderMaterial({ uniforms: { ...base.uniforms, uGlow: { value: 1 }, uBase: { value: 0 }, uDamp: { value: 0 } }, vertexShader: base.vertexShader, vertexColors: true,
        fragmentShader: `uniform float uGlow, uBase, uDamp;\n${base.fragmentShader.replace('float wk = uRain', 'float wk = max(uRain * 0.7, uDamp * 0.8)').replace('smoothstep(0.30, 0.62,', 'smoothstep(0.62, 1.02,').replace(GLOW, `col += c * vec3(0.78, 0.45, 0.19) * uGlow * uLit * (1.0 - smoothstep(0.2, 3.5, vW.y - uBase)); ${GLOW}`)}` }); // 밤에는 안쪽 등불이 천에 비친다. 눈은 가파른 천에서 미끄러져 자락에만 얇게 남는다
      parts = plan.map(([t, g]) => { const c = g.clone(), m = new THREE.Mesh(c, t === 'line' ? kit.mat('line') : mat); m.userData.rest = g.attributes.position.array; root.add(m); return m; }); key = '';
    }
    //  땅의 높낮이만큼 아랫자락을 올리고 내린다
    function drape() {
      const c = Math.cos(q.dir), s = Math.sin(q.dir), seen = new Map(), dh = (x, z) => { const n = `${Math.round(x * 50)},${Math.round(z * 50)}`; let v = seen.get(n); if (v === undefined) seen.set(n, v = heightAt(q.x + x * c + z * s, q.z - x * s + z * c) - q.y); return v; };
      for (const m of parts) { const a = m.geometry.attributes.position, o = m.userData.rest, p = a.array; for (let i = 0; i < p.length; i += 3) { const w = 1 - Math.min(H, Math.max(0, o[i + 1])) / H; p[i + 1] = o[i + 1] + (w > 0 ? dh(o[i], o[i + 2]) * w * w : 0); } a.needsUpdate = true; m.geometry.computeBoundingSphere(); }
    }
    function pose() {
      if (!kit) return; if (!parts) build(); q.y = heightAt(q.x, q.z) - 0.04; root.position.set(q.x, q.y, q.z); root.rotation.y = q.dir; root.scale.set(2 - q.k > 0 ? 1 + (1 - q.k) * 0.25 : 1, Math.max(0.02, q.k), 1 + (1 - q.k) * 0.25); mat.uniforms.uGlow.value = q.lamp ? 1 : 0; mat.uniforms.uBase.value = q.y;
      const n = `${q.x},${q.z},${q.dir}`; if (n !== key) { key = n; drape(); me.w && droop(); }
    }
    /** 젖은 쪽이 안으로 처진다 */
    let sag = null, sunk = -1; function droop() {
      if (!parts) return; const w = Math.round(me.w * 40) / 40; if (w === sunk && key === sag?.key) return; if (sag?.key !== key) sag = { key, base: parts.map((m) => m.geometry.attributes.position.array.slice()) }; sunk = w; if (mat) mat.uniforms.uDamp.value = w;
      const a0 = Math.atan2(...me.side); parts.forEach((m, j) => { const a = m.geometry.attributes.position, p = a.array, o = sag.base[j]; for (let i = 0; i < p.length; i += 3) { const x = o[i], y = o[i + 1], z = o[i + 2], r = Math.hypot(x, z), v = y > 0 && y < H ? vAt(y) : 0; p[i] = x; p[i + 1] = y; p[i + 2] = z; if (!v || r > rOf(v) + 0.14 || r < 0.05) continue; const d = Math.cos(Math.atan2(x, z) - a0), k = w * Math.sin(Math.PI * Math.min(1, v * 1.05)) * (0.06 + 0.3 * Math.max(0, d) ** 2) / r; p[i] -= x * k; p[i + 2] -= z * k; p[i + 1] -= w * 0.16 * Math.sin(Math.PI * v); } a.needsUpdate = true; });
    }
    const me = {
      w: 0, side: [0, 1], soak(w, dx, dz) { const c = Math.cos(q.dir), s = Math.sin(q.dir); me.w = Math.min(1, me.w + w); me.side = [dx * c - dz * s, dx * s + dz * c]; droop(); }, soaked(w) { me.w = w < 0.012 ? 0 : w; droop(); },
      q, root, get visible() { return root.visible; }, set visible(v) { root.visible = v; },
      set(x, z, dir, k = 1, lamp = true) { Object.assign(q, { x, z, dir: dir || 0, k, lamp }); pose(); }, pose,
      free() { all.delete(me); scene.remove(root); for (const m of parts || []) m.geometry.dispose(); mat?.dispose(); },
    }; all.add(me); return me;
  }
  return {
    /** 서 있는 천막들. 천이라 위에서 떨어지면 튕긴다 */
    bodies: () => [...all].filter((t) => t.visible).map((t) => ({ root: t.root, x: t.q.x, z: t.q.z, R: 3, low: 0.9, e: 0.45, tent: t })),
    make, all,
    /** 그림 도구가 준비되면 미리 정해 둔 천막들을 세운다 */
    ready(k) { kit = k; const g = kit.piece(draw); plan = g.children.map((m) => [m.userData.t, m.geometry]); for (const t of all) t.pose(); },
    /** a에서 b로 물러나는 카메라가 천막에 닿는 자리(0~1) */
    clip(ax, ay, az, bx, by, bz) {
      let out = 1; const n = 24; for (const t of all) { if (!t.visible) continue; const { x, z, y, dir } = t.q, sn = Math.sin(dir), cs = Math.cos(dir); if (Math.hypot(ax - x, az - z) > 14) continue; const hit = (k) => { const h = ay + (by - ay) * k - y; if (h > H + 0.3) return false; const u = ax + (bx - ax) * k - x, w = az + (bz - az) * k - z, r = rOf(vAt(Math.max(0, h))), flag = h > 1.9 && h < 3.1 && u * sn + w * cs > 0 ? 1.4 : 0; return Math.hypot(u, w) < Math.max(r, flag) + 0.22; }; // 문 위 깃발 줄도 비켜 간다
       
        if (hit(0)) continue; for (let i = 1; i <= n; i += 1) { const k = i / n * out; if (hit(k)) { let lo = (i - 1) / n * out, hi = k; for (let j = 0; j < 6; j += 1) { const m = (lo + hi) / 2; if (hit(m)) hi = m; else lo = m; } out = lo; break; } } } return out;
    },
  };
}
