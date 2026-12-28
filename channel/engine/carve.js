// Carves rooms and tunnels out of a block of ground. Give it boxes, circles and pipes that may overlap: it joins them into one hole with clean
// edges, which a plain THREE.Shape with overlapping holes can't do.
//   carve([x0, y0, x1, y1], parts, { step, wobble }) -> THREE.Shape[], the ground that's left, ready for ExtrudeGeometry
//   parts: { box: [cx, cy, w, h, round] }   { ball: [cx, cy, r] }   { pipe: [[x, y], ...], r }   { arch: [cx, floorY, w, h] } (a box with a round top)
//   A part may stick out of the block, for a hole that's open at the top.
import { THREE, shapeOf } from './engine.js';

export function carve([x0, y0, x1, y1], parts, { step = 0.1, wobble = 0 } = {}) {
  const box = (x, y, cx, cy, w, h, r) => { const qx = Math.abs(x - cx) - w / 2 + r, qy = Math.abs(y - cy) - h / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const near = parts.map(p => {      // where each part can matter, so far ones are skipped
    const P = p.box ? [[p.box[0] - p.box[2] / 2, p.box[1] - p.box[3] / 2], [p.box[0] + p.box[2] / 2, p.box[1] + p.box[3] / 2]] : p.arch ? [[p.arch[0] - p.arch[2] / 2, p.arch[1]], [p.arch[0] + p.arch[2] / 2, p.arch[1] + p.arch[3]]] : p.ball ? [[p.ball[0] - p.ball[2], p.ball[1] - p.ball[2]], [p.ball[0] + p.ball[2], p.ball[1] + p.ball[2]]] : p.pipe;
    const e = (p.r ?? 0) + 0.6; return [Math.min(...P.map(q => q[0])) - e, Math.min(...P.map(q => q[1])) - e, Math.max(...P.map(q => q[0])) + e, Math.max(...P.map(q => q[1])) + e];
  });
  const dist = (x, y) => {
    let d = 0.6; parts.forEach((p, i) => {
      const b = near[i]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return;
      let q = 1e9;
      if (p.box) q = box(x, y, p.box[0], p.box[1], p.box[2], p.box[3], p.box[4] ?? 0.25);
      else if (p.ball) q = Math.hypot(x - p.ball[0], y - p.ball[1]) - p.ball[2];
      else if (p.arch) { const [cx, f, w, h] = p.arch, r = w / 2; q = y > f + h - r ? Math.hypot(x - cx, y - (f + h - r)) - r : Math.max(Math.abs(x - cx) - r, f - y); }
      else for (let k = 0; k + 1 < p.pipe.length; k++) q = Math.min(q, seg(x, y, p.pipe[k], p.pipe[k + 1]) - p.r);
      d = Math.min(d, q);
    });
    return d + wobble * Math.sin(x * 4.1 + 1.7 * Math.sin(y * 2.3)) * Math.sin(y * 4.7 + 1.3 * Math.sin(x * 1.9));
  };
  // the ground is where the value is above zero: not in a hole, and inside the block
  const nx = Math.round((x1 - x0) / step) + 2, ny = Math.round((y1 - y0) / step) + 2, X = i => x0 + (i - 0.5) * step, Y = j => y0 + (j - 0.5) * step;
  const V = new Float32Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = X(i), y = Y(j); V[j * (nx + 1) + i] = Math.min(dist(x, y), x - x0, x1 - x, y - y0, y1 - y) || 1e-6; }
  // marching squares: walk along the edge with the ground on the left
  const next = new Map(), pt = new Map(), val = (i, j) => V[j * (nx + 1) + i];
  const cross = (i, j, e) => {       // e: 0 bottom, 1 right, 2 top, 3 left edge of the cell
    const [a, b, c, d] = e === 0 ? [i, j, i + 1, j] : e === 1 ? [i + 1, j, i + 1, j + 1] : e === 2 ? [i, j + 1, i + 1, j + 1] : [i, j, i, j + 1], key = `${a},${b},${c}`;
    if (!pt.has(key)) { const u = val(a, b), v = val(c, d), k = u / (u - v); pt.set(key, [X(a) + (X(c) - X(a)) * k, Y(b) + (Y(d) - Y(b)) * k]); } return key;
  };
  const WALK = { 1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 5: [[0, 3], [2, 1]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]], 9: [[0, 2]], 10: [[1, 0], [3, 2]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]] };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = (val(i, j) > 0) + 2 * (val(i + 1, j) > 0) + 4 * (val(i + 1, j + 1) > 0) + 8 * (val(i, j + 1) > 0);
    for (const [a, b] of WALK[c] || []) next.set(cross(i, j, a), cross(i, j, b));
  }
  const loops = [], seen = new Set();
  for (const k0 of next.keys()) { if (seen.has(k0)) continue; const L = []; let k = k0; while (k && !seen.has(k)) { seen.add(k); L.push(pt.get(k)); k = next.get(k); } if (L.length > 5) loops.push(thin(L, step * 0.12)); }
  const area = L => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const inside = (p, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > p[1]) !== (L[j][1] > p[1]) && p[0] < (L[j][0] - L[i][0]) * (p[1] - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
  const solid = loops.filter(L => area(L) > 0.02).map(L => ({ L, a: area(L), s: shapeOf(L) }));
  for (const L of loops) { const a = area(L); if (a > -0.02) continue; const home = solid.filter(o => o.a > -a && inside(L[0], o.L)).sort((p, q) => p.a - q.a)[0]; if (home) home.s.holes.push(new THREE.Path(L.map(p => new THREE.Vector2(p[0], p[1])))); }
  return solid.map(o => o.s);
}

// drops the points that lie on a straight line between their neighbors (Douglas-Peucker)
function thin(L, tol) {
  const keep = new Uint8Array(L.length), far = Math.floor(L.length / 2); keep[0] = keep[far] = 1;
  const go = (a, b) => { const p = L[a], q = L[b % L.length], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((L[i][0] - p[0]) * dy - (L[i][1] - p[1]) * dx) / n; if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; go(a, k); go(k, b); } };
  go(0, far); go(far, L.length); return L.filter((_, i) => keep[i]);
}
