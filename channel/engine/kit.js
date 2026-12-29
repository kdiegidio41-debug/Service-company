// Building blocks for the object and machine scenes (Christmas lights, elevators, claw machines...):
// quick shapes, glows, text tags, sparks, smoke, fire, water spray, a studio backdrop and crowds of ducks.
// Everything here is a pure function of the time you pass in, like the scenes themselves.
import { THREE, clamp01, lerp, smooth, rng, shapeOf, instanced, makeDuck } from './engine.js';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function makeKit(ctx) {
  const { scene, lib } = ctx;
  const basic = o => new THREE.MeshBasicMaterial(o);
  const M = c => (c && c.isMaterial ? c : lib.std({ color: c, roughness: 0.6 }));
  const add = (geo, c, x = 0, y = 0, z = 0, parent = scene, cast = true) => {
    const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    (parent || scene).add(m); return m;
  };
  const canvasTex = (w, h, draw, repeat = false) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  const K = {
    basic, M, add, canvasTex,
    group(x = 0, y = 0, z = 0, parent = scene) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; },
    box: (w, h, d, c, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, parent),
    rbox: (w, h, d, r, c, x, y, z, parent) => add(new RoundedBoxGeometry(w, h, d, 4, r), c, x, y, z, parent),
    cyl: (r1, r2, h, c, x, y, z, parent, seg = 28) => add(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, parent),
    ball: (r, c, x, y, z, parent, seg = 28) => add(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), c, x, y, z, parent),
    lathe: (pts, c, x, y, z, parent, seg = 40) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), c, x, y, z, parent),
    // a flat, unlit rectangle facing the camera; anchor 'top' or 'bottom' makes scale.y grow from that edge
    rect(w, h, c, x = 0, y = 0, z = 0, parent = scene, anchor) {
      const g = new THREE.PlaneGeometry(w, h);
      if (anchor === 'top') g.translate(0, -h / 2, 0);
      if (anchor === 'bottom') g.translate(0, h / 2, 0);
      if (anchor === 'left') g.translate(w / 2, 0, 0);
      const m = new THREE.Mesh(g, c && c.isMaterial ? c : basic({ color: c })); m.position.set(x, y, z); parent.add(m); return m;
    },
    flat(pts, c, x = 0, y = 0, z = 0, parent = scene) {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), c && c.isMaterial ? c : basic({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); parent.add(m); return m;
    },
    // a smooth tube through points
    tube(pts, r, c, parent = scene, { segs = 200, radial = 10, closed = false, tension = 0.5 } = {}) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), closed, 'catmullrom', tension);
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r, radial, closed), M(c));
      m.castShadow = true; parent.add(m); m.userData = { segs, per: radial * 6 };
      m.grow = p => { p = clamp01(p); m.visible = p > 0.001; m.geometry.setDrawRange(0, Math.floor(p * segs) * radial * 6); };
      m.range = (a, b) => { a = clamp01(a); b = clamp01(b); m.visible = b - a > 0.002; const s = Math.floor(a * segs), e = Math.floor(b * segs); m.geometry.setDrawRange(s * radial * 6, (e - s) * radial * 6); };
      return m;
    },
    // a straight rod between two points; .between(a, b) moves it
    rod(r, c, parent = scene) {
      const g = new THREE.CylinderGeometry(r, r, 1, 8); const m = new THREE.Mesh(g, M(c)); m.castShadow = true; parent.add(m);
      const A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      m.between = (a, b) => {
        A.set(...a); B.set(...b); const L = A.distanceTo(B); m.visible = L > 1e-3;
        m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, Math.max(1e-3, L), 1);
        m.quaternion.setFromUnitVectors(up, B.sub(A).normalize());
      };
      return m;
    },
    // a soft light: additive sprite, .k(v) sets its strength
    glow(color, size, x = 0, y = 0, z = 0, parent = scene) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      s.position.set(x, y, z); s.scale.set(size, size, 1); parent.add(s);
      s.k = (v, sz = size) => { s.material.opacity = clamp01(v); s.visible = v > 0.004; s.scale.set(sz, sz, 1); };
      return s;
    },
    // many soft lights at once (flat, facing the camera)
    glows(n, color = '#ffffff', parent = scene) {
      const i = instanced(ctx, new THREE.PlaneGeometry(1, 1), basic({ map: lib.tex.glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }), n);
      parent.add(i.mesh); return i;
    },
    // a text sticker as wide as its text
    tag(text, { h = 0.9, color = '#ffffff', bg = 'rgba(16,16,18,0.86)', parent = scene } = {}) {
      const H = 200, c = document.createElement('canvas'), g0 = c.getContext('2d'); g0.font = '700 120px Fredoka, sans-serif';
      const W = Math.ceil(g0.measureText(text).width + 96); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.font = '700 120px Fredoka, sans-serif';
      g.fillStyle = bg; g.beginPath(); g.roundRect(4, 20, W - 8, H - 40, 50); g.fill();
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 6);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      s.renderOrder = 12; parent.add(s); s.visible = false;
      s.userData.tag = { text, w: (W - 8) / W, h: (H - 40) / H, full: h };  // for tools/render.js --tags
      // show(k) pops it in at a position; k is 0..1
      s.show = (k, x, y, z = 0, scale = 1) => {
        s.visible = k > 0.01; if (!s.visible) return;
        const e = k >= 1 ? 1 : 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
        s.userData.tag.on = k; s.position.set(x, y, z); s.scale.set(Math.max(1e-3, h * scale * W / H * e), Math.max(1e-3, h * scale * e), 1);
      };
      return s;
    },
    // text painted on a flat plate (signs, screens)
    plate(w, h, x, y, z, parent, draw, res = 160) {
      const tex = canvasTex(Math.round(w * res), Math.round(h * res), draw);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic({ map: tex, toneMapped: false })); m.position.set(x, y, z); (parent || scene).add(m); return m;
    },
    cross(size, x, y, z, parent = scene) {
      const g = K.group(x, y, z, parent), m = basic({ color: '#ff3b30', depthTest: false, transparent: true, toneMapped: false });
      for (const a of [0.785, -0.785]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.2), m); b.rotation.z = a; b.renderOrder = 11; g.add(b); }
      return g;
    },
    // one-shot spark burst: .at(secondsSinceItStarted, x, y, z)
    burst({ n = 40, color = '#ffd45a', size = 0.07, seed = 5, speed = 5, g = 9, life = 0.7, up = 0.3, flat = 0.4, parent = scene } = {}) {
      const R = rng(seed), v = Array.from({ length: n }, () => {
        const a = R() * 6.283, u = R() * 2 - 1, s = speed * (0.35 + 0.65 * R());
        return [Math.cos(a) * Math.sqrt(1 - u * u) * s, (u + up) * s, Math.sin(a) * Math.sqrt(1 - u * u) * s * flat, 0.5 + 0.5 * R()];
      });
      const I = instanced(ctx, new THREE.SphereGeometry(1, 8, 6), basic({ color, toneMapped: false }), n); parent.add(I.mesh);
      return {
        mesh: I.mesh,
        at(tau, x, y, z = 0) {
          I.mesh.visible = tau > 0 && tau < life; if (!I.mesh.visible) return;
          v.forEach((q, i) => {
            const k = tau / (life * q[3]); if (k >= 1) { I.hide(i); return; }
            I.set(i, x + q[0] * tau, y + q[1] * tau - 0.5 * g * tau * tau, z + q[2] * tau, size * (1 - k * 0.8));
          });
          I.done();
        },
      };
    },
    // looping smoke or steam rising from a point; on is 0..1
    smoke({ n = 18, color = '#8b8b8b', opacity = 0.55, seed = 9, parent = scene } = {}) {
      const R = rng(seed), q = Array.from({ length: n }, () => [R(), R() - 0.5, R() - 0.5, 0.6 + 0.8 * R()]);
      const I = instanced(ctx, new THREE.SphereGeometry(1, 12, 9), basic({ color, transparent: true, opacity, depthWrite: false }), n); parent.add(I.mesh);
      return {
        mesh: I.mesh, mat: I.mesh.material,
        at(t, x, y, z = 0, { on = 1, rise = 3, spread = 0.7, size = 0.4, life = 2.2, drift = 0 } = {}) {
          I.mesh.visible = on > 0.01; if (!I.mesh.visible) return;
          q.forEach((p, i) => {
            const k = (t / life + p[0]) % 1, s = size * p[3] * (0.35 + k) * Math.min(1, (1 - k) * 2.5) * Math.min(1, k * 8) * on;
            I.set(i, x + p[1] * spread * (0.3 + k) * 2 + drift * k + 0.12 * Math.sin(t * 2 + i), y + rise * k, z + p[2] * spread * k, Math.max(1e-3, s));
          });
          I.done();
        },
      };
    },
    // fire: .at(t, k), k is its size 0..1
    fire(x, y, z, size = 1, parent = scene) {
      const g = K.group(x, y, z, parent), R = rng(31);
      const shape = [[0, 1], [0.18, 0.62], [0.3, 0.3], [0.24, 0.06], [0, 0]].reverse();
      const cols = [['#ff5a1f', 1], ['#ff9d1f', 0.72], ['#ffe14d', 0.44]];
      const tongues = [];
      for (let i = 0; i < 7; i++) for (const [c, s] of cols) {
        const m = new THREE.Mesh(new THREE.LatheGeometry(shape.map(p => new THREE.Vector2(p[0], p[1])), 12), basic({ color: c, toneMapped: false }));
        const px = (i - 3) * 0.2, h = (1.15 - Math.abs(i - 3) * 0.2) * s;
        m.position.set(px, 0, s === 1 ? -0.1 : s > 0.6 ? 0.08 : 0.24); g.add(m); tongues.push({ m, h, ph: R() * 6 + i, s });
      }
      const gl = K.glow('#ff8a2a', 4, 0, 0.6, 0.3, g);
      return {
        group: g,
        at(t, k = 1) {
          g.visible = k > 0.01; if (!g.visible) return;
          tongues.forEach(q => {
            const f = 1 + 0.28 * Math.sin(t * 11 + q.ph) + 0.16 * Math.sin(t * 23 + q.ph * 2);
            q.m.scale.set(size * k * (0.9 + 0.2 * q.s), size * k * q.h * f * 1.5, size * k); q.m.rotation.z = 0.12 * Math.sin(t * 7 + q.ph);
          });
          gl.k(0.5 * k * (0.85 + 0.15 * Math.sin(t * 17)), 4.6 * size * k);
        },
      };
    },
    // water thrown from a point, falling to floorY; on is 0..1
    spray({ n = 70, color = '#9fd6ff', seed = 3, spread = 1.7, fall = 4, floor = 0, len = 0.24, w = 0.035, parent = scene } = {}) {
      const R = rng(seed), q = Array.from({ length: n }, () => [R(), Math.sqrt(R()), R() * 6.283, 0.85 + 0.3 * R()]);
      const I = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), basic({ color, transparent: true, opacity: 0.85 }), n); parent.add(I.mesh);
      return {
        mesh: I.mesh, mat: I.mesh.material,
        at(t, x, y, z = 0, on = 1, since = 99) {
          I.mesh.visible = on > 0.01; if (!I.mesh.visible) return;
          const H = y - floor, T = Math.sqrt(2 * H / 14);
          q.forEach((p, i) => {
            const cyc = t / (T * p[3]) + p[0], k = cyc - Math.floor(cyc);
            if (k * T > since) { I.hide(i); return; }
            const r = p[1] * spread * (1 - (1 - k) ** 1.7), yy = y - H * k * k, a = p[2];
            I.set(i, x + Math.cos(a) * r, yy, z + Math.sin(a) * r * 0.5, w * on, 0, 0, Math.cos(a) * 0.5 * (1 - k), len * (0.35 + k), w);
          });
          I.done();
        },
      };
    },
    // a plain studio: a soft two-color wall far behind the subject (instead of the yard and sky)
    studio(top, bottom, parent = scene, { w = 90, h = 70, y = 4, z = -16 } = {}) {
      const tex = canvasTex(16, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0.15, top); gr.addColorStop(0.85, bottom); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic({ map: tex, fog: false, depthWrite: false })); m.position.set(0, y, z); m.renderOrder = -5; parent.add(m); return m;
    },
    // the backyard world as one group, so a scene can switch it off for close-ups
    yard(opts = {}, { bare = false } = {}) {
      const before = scene.children.length;
      ctx.buildYard({ profile: [[-0.01, 0], [-0.01, -0.002], [0.01, -0.002], [0.01, 0]], depth: 0.01, ...opts });
      const kids = scene.children.slice(before), g = new THREE.Group(); scene.add(g);
      kids.forEach(o => { if (bare && o.position.z < -10 && o.position.z > -100) o.visible = false; g.add(o); });
      return g;
    },
    // a crowd of ducks drawn with instancing: .set(i, x, y, z, size, ry, rz)
    ducks(n, { hat = 'hard', parent = scene, body = '#ffd21f', cast = true } = {}) {
      const yel = lib.std({ color: '#ffffff', roughness: 0.42 }), org = lib.std({ color: '#ff8a1c', roughness: 0.45 }), blk = lib.std({ color: '#111111', roughness: 0.3 });
      const S = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
      const parts = [
        [S(0.32, 20, 14), yel, 0, 0.3, 0, 1.28, 0.88, 1, 0], [new THREE.ConeGeometry(0.13, 0.28, 10), yel, -0.4, 0.46, 0, 1, 1, 0.8, 0.9],
        [S(0.15), yel, 0.02, 0.36, 0.25, 1.5, 0.7, 0.5, 0], [S(0.15), yel, 0.02, 0.36, -0.25, 1.5, 0.7, 0.5, 0], [S(0.22, 18, 12), yel, 0.24, 0.7, 0, 1, 1, 1, 0],
        [S(0.11), org, 0.46, 0.64, 0, 1.25, 0.42, 0.95, 0], [S(0.04, 8, 6), blk, 0.39, 0.77, 0.1, 1, 1, 1, 0], [S(0.04, 8, 6), blk, 0.39, 0.77, -0.1, 1, 1, 1, 0],
      ];
      if (hat === 'hard') parts.push([new THREE.SphereGeometry(0.21, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lib.std({ color: '#ffb020', roughness: 0.35 }), 0.22, 0.84, 0, 1, 1, 1, 0], [new THREE.CylinderGeometry(0.27, 0.27, 0.03, 18), lib.std({ color: '#ffb020', roughness: 0.35 }), 0.25, 0.845, 0, 1, 1, 1, 0]);
      if (hat === 'party') parts.push([new THREE.ConeGeometry(0.15, 0.42, 14), lib.std({ color: '#ffffff', roughness: 0.5 }), 0.22, 1.08, 0, 1, 1, 1, 0.12]);
      const ims = parts.map(([geo, mat, x, y, z, sx, sy, sz, rz], pi) => {
        const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
        const L = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
        return { m, L, body: mat === yel, hat: hat === 'party' && pi === parts.length - 1 };
      });
      const d = new THREE.Object3D(), T = new THREE.Matrix4(), col = new THREE.Color(body);
      const K2 = {
        set(i, x, y, z, s = 1, ry = 0, rz = 0, rx = 0) { d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.setScalar(s); d.updateMatrix(); for (const p of ims) { T.multiplyMatrices(d.matrix, p.L); p.m.setMatrixAt(i, T); } },
        hide(i) { K2.set(i, 0, -500, 0, 1e-4); },
        tint(i, c) { col.set(c); for (const p of ims) if (p.body) { p.m.setColorAt(i, col); if (p.m.instanceColor) p.m.instanceColor.needsUpdate = true; } },
        hatColor(i, c) { col.set(c); for (const p of ims) if (p.hat) { p.m.setColorAt(i, col); if (p.m.instanceColor) p.m.instanceColor.needsUpdate = true; } },
        done() { for (const p of ims) p.m.instanceMatrix.needsUpdate = true; },
        show(v) { for (const p of ims) p.m.visible = v; },
      };
      for (let i = 0; i < n; i++) { K2.hide(i); K2.tint(i, body); K2.hatColor(i, '#ff4d6d'); }
      K2.done();
      return K2;
    },
    // the little pink duck that hides once in every video (the caption says it's there): no hat, stands still, blinks now and then with .at(t)
    pinkDuck(x, y, z, s = 0.4, ry = 0, parent = scene) {
      const d = makeDuck(ctx), g = d.group; parent.add(g); d.tint('#ff3f9b', 1); g.children.slice(-3).forEach(m => { m.visible = false; });
      g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = ry;
      return { group: g, at(t, on = true) { g.visible = on; g.rotation.z = 0.05 * Math.sin(t * 2.4); g.rotation.y = ry + 0.12 * Math.sin(t * 1.1); } };
    },
    // points along a path, evenly spaced, for moving dots: .show(from, to, t) etc.
    dots(path, n, { r = 0.07, color = '#fff27a', parent = scene, samples = 1600 } = {}) {
      const P = path.getSpacedPoints(samples), len = path.getLength();
      const I = instanced(ctx, new THREE.SphereGeometry(r, 10, 8), basic({ color, toneMapped: false }), n); parent.add(I.mesh);
      const at = u => P[Math.min(samples, Math.max(0, Math.round(u * samples)))];
      return {
        mesh: I.mesh, len, at,
        // dist: how far the stream has moved (units); a..b: the part of the path where dots show; k: size
        flow(dist, a = 0, b = 1, k = 1) {
          I.mesh.visible = k > 0.01 && b > a; if (!I.mesh.visible) return;
          for (let i = 0; i < n; i++) {
            const u = ((i / n + dist / len) % 1 + 1) % 1;
            if (u < a || u > b) { I.hide(i); continue; }
            const q = at(u); I.set(i, q.x, q.y, q.z, k);
          }
          I.done();
        },
      };
    },
    // when a word is spoken inside a beat, so a picture can land on it: K.word('break', 'filament')
    word(beat, w, nth = 0) {
      const s = ctx.tl.start(beat), e = ctx.tl.end(beat), n = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
      const hit = ctx.tl.words.filter(q => q.start >= s - 1e-3 && q.start < e - 1e-3 && n(q.w) === n(w))[nth];
      if (!hit) throw new Error(`Word "${w}" is not in beat "${beat}"`);
      return hit.start;
    },
    lerp3: (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2] ?? 0, b[2] ?? 0, k)],
    // a hop: 0 at both ends of [a, b], 1 in the middle
    hop: (a, b, t) => { const k = clamp01((t - a) / (b - a)); return 4 * k * (1 - k); },
    pulse: (t, f = 6) => 0.5 + 0.5 * Math.sin(t * f),
    fade: (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t)),
  };
  return K;
}
