// 목적지 깃발: 한 사람이 하나씩. 지도에서 찍고, 게임 화면에는 방향과 거리로 보인다. 함께하는 사람들에게도 보인다
//  서버에는 찍거나 지울 때만 한 번 보낸다. 깃발은 나가면 사라진다(내 것은 새로 고쳐도 이 창에서는 남는다)
import { seaClamp } from './shared.js?v=207';
import * as THREE from './vendor/three.module.min.js';
const COLORS = ['#e2685c', '#4f9fc4', '#d9912f', '#a07ac8', '#d9699a', '#3f9f8f', '#8a7a5c', '#6a7fd0', '#b0508a', '#b5613c'], KEY = 'fow-mark', NEAR = 4, NEAR_SHIP = 16;

export function createMarks(g) {
  const { scene, camera, player, kit, waterY } = g, box = document.getElementById('marks'), all = new Map(), v = new THREE.Vector3(), cache = {}; let seen = 0;
  const color = (id) => (id === 'me' ? COLORS[0] : id === 'race' ? '#e0a326' : id === 'sea' ? '#e07a68' : COLORS[1 + id % (COLORS.length - 1)]);
  function flag(c) { // 색마다 한 번만 만들고 나눠 쓴다
    cache[c] ||= kit.piece((b) => { b.put(0, 'plain', new THREE.CylinderGeometry(0.045, 0.055, 2.7, 8), { at: [0, 1.15, 0], color: 0xfff4e2 }); b.put(0, 'plain', new THREE.SphereGeometry(0.1, 10, 8), { at: [0, 2.52, 0], color: 0xffd978 }); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.05, 0.33); s.lineTo(0, 0.68); s.closePath(); b.put(0, 'plain', new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), { at: [0.03, 1.72, -0.025], color: c }); });
    const q = cache[c].clone(); return q;
  }
  function drop(id) { const m = all.get(id); if (!m) return; all.delete(id); scene.remove(m.obj); m.el.remove(); }
  function put(id, x, z, name) {
    drop(id); const c = color(id), y = Math.max(waterY, g.heightAt(x, z)), obj = flag(c), el = document.createElement('div'), a = document.createElement('i'), s = document.createElement('span'), n = document.createElement('b'); obj.position.set(x, y, z); scene.add(obj);
    el.className = id === 'me' ? 'mark mine' : 'mark'; el.style.setProperty('--c', c); a.textContent = '➤'; s.textContent = name; el.append(a, s, n); box.append(el); all.set(id, { id, x, z, y, name, c, obj, el, n, a, text: '', key: '' });
  }
  const mine = () => all.get('me') || null, r2 = (q) => +q.toFixed(2), lim = (q) => seaClamp(q, 4);
  const store = (m) => { try { if (m) sessionStorage.setItem(KEY, JSON.stringify([m.x, m.z])); else sessionStorage.removeItem(KEY); } catch (_) { /* 저장 불가 */ } };
  function set(x, z) { put('me', r2(lim(x)), r2(lim(z)), '내 목적지'); store(mine()); tell(); }
  function clear() { if (!mine()) return false; drop('me'); store(null); g.post({ t: 'mark', off: 1 }); return true; }
  const tell = () => { const m = mine(); if (m) g.post({ t: 'mark', x: m.x, z: m.z }); };
  /** 다른 사람의 깃발. m: [x, z] 또는 null */
  function got(id, m, name) { if (m) put(id, m[0], m[1], name); else drop(id); }
  /** 움직이는 것을 가리킨다. m: [x, z, 이름, 색] 또는 null. 깃발은 세우지 않고 화면의 화살표만 */
  function point(id, m) { const q = all.get(id); if (!m) { if (q) drop(id); return; } if (!q || q.name !== m[2]) { put(id, m[0], m[1], m[2]); const w = all.get(id); w.obj.visible = false; w.el.style.setProperty('--c', m[3]); return; } q.x = m[0]; q.z = m[1]; }
  const others = () => { for (const id of [...all.keys()]) if (id !== 'me' && id !== 'race' && id !== 'sea') drop(id); };
  try { const m = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (Array.isArray(m) && m.length === 2 && m.every(Number.isFinite)) put('me', lim(m[0]), lim(m[1]), '내 목적지'); } catch (_) { /* 저장 불가 */ }

  function update(t) {
    const hide = g.hidden(); box.hidden = hide; if (!all.size) return;
    const me = mine(); if (me && !g.away()) { const d = Math.hypot(me.x - player.x, me.z - player.z); if (d < (g.aboard() ? NEAR_SHIP : NEAR)) { clear(); g.toast('🚩 목적지에 도착했어요'); g.sound.chime(true); } }
    for (const m of all.values()) m.obj.rotation.y = g.calm ? 0.4 : 0.4 + Math.sin(t * 1.3 + m.x) * 0.16; if (hide) return;
    const W = innerWidth, H = innerHeight, L = 92, T = 78, B = 128, cx = W / 2, cy = H / 2, edge = []; camera.updateMatrixWorld();
    for (const m of all.values()) {
      v.set(m.x, m.y + 3.1, m.z).applyMatrix4(camera.matrixWorldInverse); const back = v.z > -0.1, d = Math.hypot(m.x - player.x, m.z - player.z); let x, y; if (back) { const k = 1e4 / (Math.hypot(v.x, v.y) || 1); x = cx + v.x * k; y = cy + Math.max(0.2 * Math.abs(v.x * k), -v.y * k); } else { v.applyMatrix4(camera.projectionMatrix); x = cx + v.x * cx; y = cy - v.y * cy; }
      const out = back || x < L || x > W - L || y < T || y > H - B; if (out) { const dx = x - cx, dy = y - cy, k = Math.min(dx ? ((dx > 0 ? W - L : L) - cx) / dx : 1e9, dy ? ((dy > 0 ? H - B : T) - cy) / dy : 1e9); x = cx + dx * k; y = cy + dy * k; m.a.style.transform = `rotate(${Math.round(Math.atan2(dy, dx) * 57.3)}deg)`; for (const q of edge) if (Math.abs(q[0] - x) < 120 && Math.abs(q[1] - y) < 32) y = q[1] + (y > H * 0.6 ? -34 : 34); edge.push([x, y]); }
      const text = d < 1000 ? `${Math.max(1, Math.round(d < 100 ? d : Math.round(d / 5) * 5))}m` : ''; if (text !== m.text) m.n.textContent = m.text = text; if (m.out !== out) { m.out = out; m.el.classList.toggle('out', out); } m.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }
  return { set, clear, got, point, tell, others, update, get mine() { return mine(); }, get list() { return [...all.values()]; } };
}
