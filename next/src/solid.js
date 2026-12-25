// 뚫고 지나갈 수 없는 것들. 동그라미(기둥, 바위)와 돌린 네모(집, 판)로 나타내고, top은 꼭대기 높이다
export const round = (x, z, r, top = 1e3) => ({ x, z, r, top, R: r });
export const slab = (x, z, w, d, a = 0, top = 1e3) => ({ x, z, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), top, R: Math.hypot(w, d) / 2 });
// 두 점을 잇는 낮은 관
export const pipe = (a, b, w, top) => slab((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[0] - a[0], b[1] - a[1]), top);
// p를 밖으로 민다. 발이 꼭대기 가까이 올라왔으면 넘어가는 중이므로 막지 않는다
export function push(p, r, s) {
  if (s.r < 0 || p.y + .35 >= s.top) return false; const dx = p.x - s.x, dz = p.z - s.z, m = s.R + r; if (dx > m || dx < -m || dz > m || dz < -m) return false;
  if (s.r !== undefined) { const q = Math.hypot(dx, dz), k = s.r + r; if (q >= k) return false; p.x = s.x + (q > .001 ? dx / q : 1) * k; p.z = s.z + (q > .001 ? dz / q : 0) * k; return true; }
  let u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c; const cu = Math.max(-s.w, Math.min(s.w, u)), cv = Math.max(-s.d, Math.min(s.d, v)), q = Math.hypot(u - cu, v - cv); if (q >= r) return false;
  if (q > .001) { u = cu + (u - cu) / q * r; v = cv + (v - cv) / q * r; } else if (s.w - Math.abs(u) < s.d - Math.abs(v)) u = (u < 0 ? -1 : 1) * (s.w + r); else v = (v < 0 ? -1 : 1) * (s.d + r);
  p.x = s.x + u * s.c + v * s.s; p.z = s.z - u * s.s + v * s.c; return true;
}
const T = { x: 0, y: 0, z: 0 };
// 카메라가 벽 속으로 들어가지 않게, a에서 b로 가다 처음 막히는 곳(0~1)
export function clearTo(a, b, list) { const n = 16; for (let i = 1; i <= n; i++) { const k = i / n; T.x = a.x + (b.x - a.x) * k; T.y = a.y + (b.y - a.y) * k; T.z = a.z + (b.z - a.z) * k; for (const s of list) if (s.R > 1.2 && push(T, .3, s)) return Math.max(.04, (i - 1.2) / n); } return 1; }
