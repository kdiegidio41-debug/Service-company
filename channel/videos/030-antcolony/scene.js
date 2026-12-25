// 030 - What happens if you pour ten tons of cement down an ant hole? A: the lawn and the ground cut open, with the nest as tunnels and rooms,
// C: the pit they dug, with the cement cast standing in it, H: a tunnel like a highway, L: a leaf being cut, F: one room (farm, then trash).
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, shapeOf, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, PI = Math.PI, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  scene.background = new THREE.Color('#9fd8f7');
  const soil = lib.soil(), plain = lib.std({ map: lib.tex.soil }), gray = lib.std({ color: '#c6cbd2', roughness: 0.75 }), dark = basic({ color: '#2a130a' }), GR = '#5fb83a';
  const slab = (pts, depth, mat, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false }), mat); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };

  // ---------- ants: three round body parts, six legs that step, one eye on the near side ----------
  const makeAnts = (n, parent) => {
    const body = instanced(ctx, new THREE.SphereGeometry(1, 20, 14), lib.std({ color: '#ea4a2a', roughness: 0.4 }), n * 3), legs = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#8c2413', roughness: 0.6 }), n * 8);
    const eye = instanced(ctx, new THREE.SphereGeometry(1, 14, 10), basic({ color: '#ffffff' }), n), pup = instanced(ctx, new THREE.SphereGeometry(1, 10, 8), basic({ color: '#15131c' }), n), all = [body, legs, eye, pup]; all.forEach(q => parent.add(q.mesh)); body.mesh.castShadow = true;
    const spot = (x, y, s, dir, rz, u, v) => [x + s * (dir * u * Math.cos(rz) - v * Math.sin(rz)), y + s * (dir * u * Math.sin(rz) + v * Math.cos(rz))];
    return {
      spot,
      // x, y is the ground under it; dir 1 looks right, -1 left; rz tilts the ground; t moves the legs
      set(i, x, y, z, s, dir = 1, t = 0, rz = 0) {
        const at = (u, v) => spot(x, y, s, dir, rz, u, v), bob = 0.03 * Math.sin(t * 22), B = (k, u, v, rx, ry, r) => { const p = at(u, v + bob); body.set(i * 3 + k, p[0], p[1], z, rx * s, 0, 0, rz + dir * r, ry * s, ry * s); };
        B(0, -0.68, 0.56, 0.47, 0.34, 0.25); B(1, 0, 0.46, 0.29, 0.2, 0); B(2, 0.52, 0.66, 0.35, 0.31, 0.15);
        const e = at(0.62, 0.77 + bob), p = at(0.68, 0.77 + bob); eye.set(i, e[0], e[1], z + 0.25 * s, 0.13 * s); pup.set(i, p[0], p[1], z + 0.35 * s, 0.065 * s);
        const leg = (k, u0, v0, u1, v1, zz, w) => { const a = at(u0, v0), b = at(u1, v1); legs.set(i * 8 + k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + zz * s, Math.hypot(b[0] - a[0], b[1] - a[1]), 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]), w * s, w * s); };
        for (let k = 0; k < 6; k++) { const m = k % 3, f = t * 22 + (k % 2) * PI; leg(k, -0.14 + m * 0.14, 0.45, (m - 1) * 0.43 + 0.17 * Math.sin(f), Math.max(0, 0.07 * Math.cos(f)), k < 3 ? 0.24 : -0.24, 0.075); }
        for (let k = 0; k < 2; k++) leg(6 + k, 0.62, 0.88, 1.0, 1.18 + 0.06 * Math.sin(t * 9 + k), k ? -0.1 : 0.14, 0.055);
      },
      hide(i) { for (let k = 0; k < 3; k++) body.hide(i * 3 + k); for (let k = 0; k < 8; k++) legs.hide(i * 8 + k); eye.hide(i); pup.hide(i); },
      done() { all.forEach(q => q.done()); }, show(v) { all.forEach(q => { q.mesh.visible = v; }); },
    };
  };

  // ---------- the nest: tunnels [points, radius, room at the end: x, y, half width, half height] ----------
  const NET = [
    [[[0, 0.42], [0.1, -0.9], [-0.1, -2.1], [0.1, -3.3], [0.04, -4.6], [-0.22, -5.9], [0, -7.1], [0.14, -8.7], [-0.05, -10], [0, -12.1]], 0.21, [0, -12.6, 0.95, 0.62]],
    [[[0.02, -1.35], [-0.7, -1.55], [-1.45, -2.0]], 0.15, [-2.0, -2.1, 0.68, 0.46]], [[[-0.1, -2.1], [0.7, -2.2], [1.5, -2.75]], 0.15, [2.1, -2.85, 0.74, 0.5]],
    [[[0.1, -3.3], [-0.9, -3.5], [-2.3, -3.9]], 0.16, [-2.95, -4.0, 0.82, 0.56]], [[[-1.1, -3.55], [-1.25, -4.4], [-1.3, -4.9]], 0.13, [-1.35, -5.3, 0.62, 0.46]],
    [[[0.04, -4.6], [1.1, -4.6], [2.3, -4.7]], 0.16, [3.0, -4.75, 0.84, 0.58]], [[[1.2, -4.62], [1.5, -5.4], [1.55, -5.9]], 0.13, [1.6, -6.3, 0.66, 0.48]],
    [[[-0.22, -5.9], [-1.3, -6.5], [-2.5, -6.5]], 0.16, [-3.2, -6.5, 0.86, 0.6]], [[[-1.4, -6.53], [-1.7, -7.4], [-1.7, -7.8]], 0.13, [-1.75, -8.2, 0.72, 0.5]],
    [[[0, -7.1], [1.2, -7.5], [2.5, -7.5]], 0.16, [3.2, -7.5, 0.88, 0.6]], [[[1.4, -7.55], [1.55, -8.4], [1.55, -8.8]], 0.13, [1.6, -9.2, 0.7, 0.5]],
    [[[0.14, -8.7], [-1.0, -9.5], [-2.4, -9.6]], 0.16, [-3.1, -9.6, 0.9, 0.62]], [[[-1.2, -9.55], [-1.4, -10.6], [-1.4, -11.0]], 0.13, [-1.45, -11.4, 0.74, 0.5]],
    [[[-0.05, -10], [1.1, -10.6], [2.3, -10.8]], 0.16, [3.0, -10.85, 0.88, 0.6]], [[[1.2, -10.65], [1.4, -11.7], [1.5, -11.9]], 0.13, [1.6, -12.2, 0.72, 0.5]],
    [[[-2.95, -4.0], [-3.75, -5.2], [-3.2, -6.5]], 0.12], [[[3.0, -4.75], [3.8, -6.1], [3.2, -7.5]], 0.12], [[[-3.2, -6.5], [-3.9, -8.0], [-3.1, -9.6]], 0.12], [[[3.2, -7.5], [3.95, -9.1], [3.0, -10.85]], 0.12],
  ];
  // how far the cement has to run to reach each piece
  const parts = [], seen = []; NET.forEach(([pts, r, room], i) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1]))), L = c.getLength(); let d0 = 0, near = 1e9; if (i) seen.forEach(s => { const d = Math.hypot(s[0] - pts[0][0], s[1] - pts[0][1]); if (d < near) { near = d; d0 = s[2]; } }); c.getSpacedPoints(40).forEach((p, k) => seen.push([p.x, p.y, d0 + L * k / 40])); if (room) seen.push([room[0], room[1], d0 + L + 0.5]); parts.push({ pts, r, room, d0, L }); });
  const DMAX = Math.max(...parts.map(p => p.d0 + p.L + (p.room ? 0.9 : 0)));
  const nest = (parent, mat, fat = 1, shadow = true) => {
    const g = K.group(0, 0, 0, parent), tubes = parts.map(p => K.tube(p.pts, p.r * fat, mat, g, { segs: 80, radial: 12 })), rooms = parts.map(p => (p.room ? K.ball(1, mat, p.room[0], p.room[1], 0, g, 26) : null)); [...tubes, ...rooms].forEach(m => { if (m) m.castShadow = shadow; });
    return { g, fill(d) { parts.forEach((p, i) => { tubes[i].grow((d - p.d0) / p.L); const m = rooms[i]; if (m) { const k = Math.max(1e-3, smooth(0, 1, clamp01((d - p.d0 - p.L) / 0.9))); m.visible = k > 0.01; m.scale.set(p.room[2] * fat * k, p.room[3] * fat * k, p.room[2] * fat * k); } }); } };
  };

  // =============== A: the lawn, and the ground cut open at z = 0 ===============
  const A = K.group(), dayS = K.studio('#3f9ff0', '#d9f2ff', A, { z: -62, w: 240, h: 130, y: 8 }), nightS = K.studio('#060d2c', '#28397c', A, { z: -61, w: 240, h: 130, y: 8 }); nightS.material.transparent = true;
  slab([[-24, 0], [24, 0], [24, -17], [-24, -17]], 16, soil, 0, 0, -16, A); K.box(48, 0.16, 16.1, GR, 0, 0.08, -7.95, A);
  { const R = rng(5), g = instanced(ctx, new THREE.ConeGeometry(0.05, 0.42, 5), lib.std({ color: '#ffffff' }), 420), c = new THREE.Color(); A.add(g.mesh); for (let i = 0; i < 420; i++) { const x = (R() - 0.5) * 30, z = -R() * R() * 9; if (Math.abs(x) < 1.5 && z > -2) { g.hide(i); continue; } g.set(i, x, 0.3, z, 0.8 + R() * 0.7, 0, 0, (R() - 0.5) * 0.7); g.mesh.setColorAt(i, c.set(R() < 0.5 ? '#6fce45' : '#4a9d2c')); } g.done(); }
  { const R = rng(12); for (let i = 0; i < 6; i++) { const c = K.group((i - 2.5) * 11 + R() * 4, 10 + R() * 9, -56, A); for (let k = 0; k < 4; k++) K.ball(1.5 + R() * 1.2, basic({ color: '#ffffff', fog: false }), (k - 1.5) * 1.8, R() * 0.8, 0, c, 16).castShadow = false; } for (let i = 0; i < 7; i++) { const h = K.ball(1, basic({ color: i % 2 ? '#4f9f3b' : '#3f8d33' }), (i - 3) * 9, -0.6, -34 - (i % 3) * 3, A, 24); h.scale.set(8, 3.4 + (i % 3), 2); h.castShadow = false; } }
  const palm = (x, z, s) => { const g = K.group(x, 0.1, z, A); g.scale.setScalar(s); K.tube([[0, 0, 0], [0.3, 1.7, 0], [0.12, 3.6, 0]], 0.17, '#a5713f', g, { segs: 30 }); for (let i = 0; i < 9; i++) { const a = K.group(0.12, 3.6, 0, g), m = K.flat([[0, 0], [0.7, 0.42], [1.5, 0.34], [2.3, -0.45], [1.4, 0.02], [0.7, 0.05]], lib.std({ color: i % 2 ? '#3fa84a' : '#2f8f3e', side: THREE.DoubleSide }), 0, 0, 0, a); a.rotation.y = i / 9 * 2 * PI; m.castShadow = true; } K.ball(0.16, '#7a4a22', 0.2, 3.42, 0.14, g, 12); return g; };
  palm(4.4, -7, 1.25); palm(-7.2, -9, 1.35); palm(8.6, -12, 1.5);
  const cav = nest(A, dark, 1.34, false); cav.g.scale.z = 0.02; cav.g.position.z = 0.03; cav.fill(99);
  const cem = nest(A, gray, 1.04, false); cem.g.scale.z = 0.3; cem.g.position.z = 0.09;
  const run = K.dots(new THREE.CatmullRomCurve3(NET[0][0].map(p => V(p[0], p[1], 0.2))), 30, { r: 0.075, color: '#ffffff', parent: A });
  // the little hill of dirt around the hole, cut in half like the ground
  const hillPts = [[0.27, 0.3], [0.36, 0.5], [0.62, 0.42], [1.3, 0.0]], hill = new THREE.Mesh(new THREE.LatheGeometry(hillPts.map(p => new THREE.Vector2(...p)), 40, PI / 2, PI), lib.std({ color: '#a9673a', side: THREE.DoubleSide })); hill.position.y = 0.15; A.add(hill); for (const s of [-1, 1]) K.flat([[0.27 * s, -0.1], [0.27 * s, 0.3], [0.36 * s, 0.5], [0.62 * s, 0.42], [1.3 * s, 0]], '#8f5330', 0, 0.15, 0.012, A);
  // the mixer truck, its chute and the stream
  const truck = K.group(-4.5, 0.16, -2.7, A); K.rbox(6.4, 0.34, 1.7, 0.1, '#2b3347', -0.1, 0.98, 0, truck); K.rbox(1.65, 2.05, 1.95, 0.28, '#ff7a1c', -3.0, 1.95, 0, truck); K.rbox(0.95, 0.85, 2.0, 0.14, '#bfe8ff', -3.3, 2.35, 0, truck);
  const wheels = [-2.85, 0.1, 1.45, 2.7].map(x => { const g = K.group(x, 0.62, 0.86, truck); K.cyl(0.62, 0.62, 0.42, '#20242f', 0, 0, 0, g, 30).rotation.x = PI / 2; K.cyl(0.28, 0.28, 0.44, '#dfe5ee', 0, 0, 0.02, g, 20).rotation.x = PI / 2; return g; }); for (const x of [-1.0, 1.9]) K.box(0.2, 1.3, 1.3, '#4a566f', x, 1.6, 0, truck);
  const drumG = K.group(0.35, 2.42, 0, truck); drumG.rotation.z = -PI / 2 + 0.22; const stripes = K.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7a1c'; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256 + 110, 0); g.lineTo(i * 256 + 110 + 512, h); g.lineTo(i * 256 + 512, h); g.fill(); } }, true), drum = K.lathe([[0.02, -2.1], [0.86, -2.0], [1.3, -0.9], [1.36, 0.2], [0.78, 1.8], [0.56, 2.15], [0.44, 2.15]], lib.std({ map: stripes, roughness: 0.4, side: THREE.DoubleSide }), 0, 0, 0, drumG, 48); drum.castShadow = true;
  const chute = K.group(-1.17, 1.98, -1.35, A); { const L = 2.95; K.box(0.62, 0.06, L, '#8d99ad', 0, 0, 0, chute); for (const s of [-1, 1]) K.box(0.06, 0.28, L, '#6f7c93', s * 0.31, 0.12, 0, chute); chute.lookAt(-0.32, 0.98, -0.12); }
  const STR = [[-2.0, 2.86, -2.55], [-1.17, 2.1, -1.35], [-0.34, 1.16, -0.18], [-0.08, 0.98, 0.0], [0, 0.72, 0.05], [0, 0.3, 0.05]], stream = K.tube(STR, 0.17, gray, A, { segs: 60 }), strC = new THREE.CatmullRomCurve3(STR.map(p => V(...p))), lumps = instanced(ctx, new THREE.SphereGeometry(1, 12, 9), gray, 30); A.add(lumps.mesh);
  // people, the flag, and the ants with their luggage
  const boss = makeDuck(ctx); A.add(boss.group); const sci = [0, 1].map(i => { const d = makeDuck(ctx); d.group.children.slice(-3).forEach(m => { m.visible = false; }); for (const s of [-1, 1]) { const r = K.add(new THREE.TorusGeometry(0.075, 0.017, 10, 24), '#15131c', 0.43, 0.775, 0.1 * s, d.group); r.rotation.y = PI / 2; } K.box(0.02, 0.02, 0.06, '#15131c', 0.445, 0.78, 0, d.group); A.add(d.group); d.i = i; return d; });
  const pole = K.group(3.05, 0.1, -1.7, A); K.cyl(0.06, 0.07, 4.4, '#e9edf5', 0, 2.2, 0, pole, 14); K.ball(0.13, '#ffd84d', 0, 4.45, 0, pole, 14); const flag = K.plate(2.0, 1.4, -1.05, 3.62, 0.02, pole, (g, w, h) => { g.fillStyle = '#1fa04a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffdf1f'; g.beginPath(); g.moveTo(w * 0.08, h / 2); g.lineTo(w / 2, h * 0.1); g.lineTo(w * 0.92, h / 2); g.lineTo(w / 2, h * 0.9); g.fill(); g.fillStyle = '#1f3f9e'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.24, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = h * 0.045; g.beginPath(); g.arc(w * 0.44, h * 0.98, h * 0.5, -1.95, -0.98); g.stroke(); }); flag.material.side = THREE.DoubleSide;
  const antsA = makeAnts(9, A), bags = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#ffffff', roughness: 0.6 }), 9), grips = instanced(ctx, new THREE.TorusGeometry(0.13, 0.03, 8, 18, PI), lib.std({ color: '#3a2a22' }), 9); A.add(bags.mesh, grips.mesh); { const cs = ['#3f7bff', '#ffd23f', '#22b573', '#b05cff', '#ff8ac2']; for (let i = 0; i < 9; i++) bags.mesh.setColorAt(i, new THREE.Color(cs[i % 5])); }
  const crumb = instanced(ctx, new THREE.DodecahedronGeometry(1, 0), lib.std({ color: '#b9743f', flatShading: true }), 40); A.add(crumb.mesh);
  const TA = (s, h, color) => K.tag(s, { h, color, parent: A }), tMoved = TA('moved out', 0.85, '#ffe14d'), tTons = TA('40 tons', 1.9, '#ffe14d'), dayL = makeLabel(ctx, { height: 2.4, color: '#ffe14d' }), t10 = TA('10 tons', 0.85, '#ffe14d'); A.add(dayL.sprite);
  const sunD = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), basic({ color: '#ffe14d', fog: false, toneMapped: false })), moonD = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), basic({ color: '#eef2ff', fog: false, toneMapped: false })); A.add(sunD, moonD);
  // the pile of everything they dug out
  const pile = K.group(0, 0.1, -5, A), pileM = K.lathe([[0.02, 5.9], [0.5, 5.6], [1.6, 4.1], [3.0, 2.2], [4.4, 0.7], [5.4, 0]], plain, 0, 0, 0, pile, 60); { const R = rng(9), I = instanced(ctx, new THREE.DodecahedronGeometry(1, 0), lib.std({ color: '#a4622f', flatShading: true }), 150); pile.add(I.mesh); for (let i = 0; i < 150; i++) { const a = R() * 2 * PI, k = Math.sqrt(R()), r = 0.2 + 5.1 * k, y = 5.9 * (1 - k) ** 1.05; I.set(i, Math.cos(a) * r, y + 0.1, Math.sin(a) * r, 0.12 + R() * 0.24, R() * 3, R() * 3, 0); } I.done(); } pileM.castShadow = true;
  const looker = makeDuck(ctx); A.add(looker.group);

  // =============== C: the pit, and the cast ===============
  const C = K.group(); K.studio('#3f9ff0', '#e4f6ff', C, { z: -60, w: 240, h: 130, y: 8 }); slab([[-30, 0], [30, 0], [30, -14], [-30, -14]], 6, soil, 0, 0, -16, C); K.box(60, 0.24, 12, GR, 0, 0.12, -16, C); K.box(60, 0.5, 40, lib.std({ color: '#93592f' }), 0, -14.2, 4, C);
  for (const s of [-1, 1]) { slab([[s < 0 ? -16 : 10.5, 0], [s < 0 ? -10.5 : 16, 0], [s < 0 ? -10.5 : 16, -14], [s < 0 ? -16 : 10.5, -14]], 26, soil, 0, 0, -10, C); K.box(5.5, 0.24, 26, GR, s * 13.25, 0.12, 3, C); }
  const cast = K.group(0, 0, 0, C); [0, 1, 2].forEach(i => { const n = nest(cast, gray, i ? 0.98 : 1.12); n.fill(99); n.g.rotation.y = i * PI / 3 + 0.12; });
  const BX = 13, BY = 14, blocks = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#ffffff', roughness: 0.95 }), BX * BY), bR = rng(21), bV = Array.from({ length: BX * BY }, () => [bR(), (bR() - 0.5) * 5, 1 + bR() * 3, (bR() - 0.5) * 9]); C.add(blocks.mesh); blocks.mesh.castShadow = blocks.mesh.receiveShadow = true; { const cs = ['#a5632f', '#94562a', '#b57239', '#864b22'], gs = ['#67c23f', '#58ae35'], c = new THREE.Color(); for (let j = 0; j < BY; j++) for (let i = 0; i < BX; i++) blocks.mesh.setColorAt(j * BX + i, c.set(j ? cs[(i * 7 + j * 5 + (i * j) % 3) % 4] : gs[i % 2])); }
  const digD = K.ducks(4, { hat: 'hard', parent: C }), shovS = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#c98a4a' }), 4), shovB = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#8894aa', metalness: 0.4, roughness: 0.4 }), 4), dirtB = [0, 1, 2].map(i => K.burst({ n: 40, color: i ? '#b9743f' : '#8a4f28', size: 0.2, speed: 6, g: 13, life: 0.8, up: 0.9, seed: 60 + i, parent: C })); C.add(shovS.mesh, shovB.mesh);
  // a ruler down the side, and a two story house on a rope
  const ruler = K.group(-4.55, 0, 3.2, C), marks = Array.from({ length: 13 }, (_, i) => K.box(0.34, 1.0, 0.12, basic({ color: i % 2 ? '#ffffff' : '#ffd21f' }), 0, -0.5 - i * 1.03, 0, ruler)), ft = makeLabel(ctx, { height: 1.75, color: '#ffe14d' }); C.add(ft.sprite);
  const house = K.group(5.25, 0, 2.2, C); { const w = 4.4, d = 4.2; K.box(w, 7.4, d, '#fff3dc', 0, 3.7, 0, house); K.box(w + 0.14, 0.22, d + 0.14, '#ffffff', 0, 3.75, 0, house); const g = new THREE.ExtrudeGeometry(shapeOf([[-2.6, 0], [2.6, 0], [0, 2.7]]), { depth: d + 0.7, bevelEnabled: false }); g.translate(0, 0, -(d + 0.7) / 2); K.add(g, '#d9482f', 0, 7.4, 0, house); K.box(0.6, 1.7, 0.6, '#b0593a', 1.3, 9.3, -0.4, house); const win = (x, y) => { K.box(1.12, 1.32, 0.08, '#ffffff', x, y, d / 2 + 0.03, house); K.rect(0.9, 1.1, basic({ color: '#6cc6ff' }), x, y, d / 2 + 0.09, house); K.rect(0.07, 1.1, '#ffffff', x, y, d / 2 + 0.1, house); K.rect(0.9, 0.07, '#ffffff', x, y, d / 2 + 0.1, house); }; win(-1.2, 5.7); win(1.2, 5.7); win(1.2, 2.1); K.box(1.1, 2.2, 0.1, '#2f6fd6', -1.1, 1.1, d / 2 + 0.03, house); K.ball(0.08, '#ffd84d', -0.75, 1.1, d / 2 + 0.12, house, 10); }
  const ropeH = K.rod(0.07, '#3a3f4d', C), hook2 = K.ball(0.28, '#ffb020', 0, 0, 0, C, 18), dustH = K.smoke({ n: 26, color: '#d9b48a', opacity: 0.6, seed: 31, parent: C });

  // =============== tunnels seen from inside: a slab of soil with real holes in it ===============
  const rough = (pts, amp, seed) => { const R = rng(seed), out = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 0.35)); for (let k = 0; k < n; k++) { const u = k / n; out.push([lerp(p[0], q[0], u) + (k ? (R() - 0.5) * amp : 0), lerp(p[1], q[1], u) + (k ? (R() - 0.5) * amp : 0)]); } }); return out; };
  const inside = (holes, parent) => { const s = shapeOf([[-13, 10], [13, 10], [13, -10], [-13, -10]]); holes.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))))); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false }), plain); m.position.z = -2.6; m.castShadow = m.receiveShadow = true; parent.add(m); K.rect(26, 20, lib.std({ color: '#7b4322' }), 0, 0, -2.62, parent).receiveShadow = true; return m; };
  // H: the highway
  const H = K.group(), FL = -2.35; inside([rough([[-12.5, FL], [12.5, FL], [12.5, 0.05], [2.05, 0.05], [2.3, 3.0], [2.5, 9.5], [1.65, 9.5], [1.45, 3.1], [1.1, 0.05], [-1.1, 0.05], [-1.45, 3.1], [-1.65, 9.5], [-2.5, 9.5], [-2.3, 3.0], [-2.05, 0.05], [-12.5, 0.05]], 0.09, 4)], H);
  const dash = instanced(ctx, new THREE.BoxGeometry(0.55, 0.03, 0.12), basic({ color: '#ffd84d' }), 20); H.add(dash.mesh); for (let i = 0; i < 20; i++) dash.set(i, (i - 10) * 1.05, FL + 0.03, -1.42); dash.done();
  const sign = (w, h, x, y, text, bg, parent, px) => K.plate(w, h, x, y, 0.06, parent, (g, W2, H2) => { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, W2, H2, H2 * 0.16); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect(H2 * 0.06, H2 * 0.06, W2 - H2 * 0.12, H2 * 0.88, H2 * 0.12); g.fill(); g.fillStyle = '#ffffff'; g.font = `700 ${px}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W2 / 2, H2 * 0.54); }, 200), hwy = sign(2.1, 0.8, 0, 1.5, 'ANT HWY 1', '#1d8a4a', H, 70), side = sign(1.45, 0.62, 0.28, 2.7, 'SIDE ST', '#2468c9', H, 64); [hwy, side].forEach(m => { m.material.transparent = true; });
  const antsH = makeAnts(18, H), leafG = new THREE.ShapeGeometry(shapeOf([[-0.6, 0], [-0.52, 0.42], [-0.2, 0.75], [0.2, 0.8], [0.55, 0.45], [0.62, 0]])), leafM = lib.std({ color: '#5fd23c', side: THREE.DoubleSide, roughness: 0.6 }), leavesH = instanced(ctx, leafG, leafM, 18); H.add(leavesH.mesh);

  // L: one ant, one leaf
  const Lf = K.group(); K.studio('#5fb8f5', '#dff4ff', Lf, { z: -12, w: 60, h: 50, y: 0 }); const EY = -1.35, CX = 0.95, CR = 0.95;
  { const q = [[-7, EY + 0.1], [-2, EY]]; for (let i = 0; i <= 24; i++) { const a = PI + i / 24 * PI; q.push([CX + CR * Math.cos(a), EY + CR * Math.sin(a)]); } q.push([4.4, EY - 0.05], [7, EY - 0.8], [5.5, EY - 3.6], [0, EY - 4.6], [-7, EY - 4.4]); const g = new THREE.ExtrudeGeometry(shapeOf(q), { depth: 0.18, bevelEnabled: false }), m = new THREE.Mesh(g, lib.std({ color: '#3fae35', roughness: 0.55 })); m.position.z = -0.1; m.castShadow = m.receiveShadow = true; Lf.add(m); for (let i = 0; i < 7; i++) { const v = K.box(4.6, 0.07, 0.03, '#8fe06a', -4.4 + i * 1.75, EY - 2.75, 0.1, Lf); v.rotation.z = 0.95; } K.box(16, 0.12, 0.03, '#8fe06a', 0, EY - 3.4, 0.11, Lf); }
  const bitG = new THREE.ExtrudeGeometry(shapeOf(Array.from({ length: 25 }, (_, i) => [CR * Math.cos(PI + i / 24 * PI), CR * Math.sin(PI + i / 24 * PI)])), { depth: 0.18, bevelEnabled: false }), bit = K.group(CX, EY, -0.1, Lf); bit.add(new THREE.Mesh(bitG, lib.std({ color: '#59cc3f', roughness: 0.55 }))); const cutI = instanced(ctx, new THREE.SphereGeometry(0.06, 10, 8), basic({ color: '#ffffff', toneMapped: false }), 26); Lf.add(cutI.mesh); const antL = makeAnts(1, Lf), snip = K.burst({ n: 26, color: '#c8ff9a', size: 0.07, speed: 3.2, g: 8, life: 0.5, seed: 14, parent: Lf });

  // F: one round room with a way in and two air shafts
  const F = K.group(), RX = 2.25, RY = 1.95, CY = -0.95, FF = -2.6; {
    const p = [], yAt = x => CY + RY * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2)), xAt = y => -RX * Math.sqrt(Math.max(0, 1 - ((y - CY) / RY) ** 2)); let sR = false, sL = false, wy = false;
    for (let i = 0; i < 90; i++) { const a = -PI / 2 + i / 90 * 2 * PI, x = RX * Math.cos(a), y = CY + RY * Math.sin(a); if (y > CY && x > 0.8 && x < 1.4) { if (!sR) { p.push([1.4, yAt(1.4)], [1.4, 9.5], [0.8, 9.5], [0.8, yAt(0.8)]); sR = true; } continue; } if (y > CY && x < -0.8 && x > -1.4) { if (!sL) { p.push([-0.8, yAt(-0.8)], [-0.8, 9.5], [-1.4, 9.5], [-1.4, yAt(-1.4)]); sL = true; } continue; } if (x < 0 && y < -1.45) { if (!wy) { p.push([xAt(-1.45), -1.45], [-12.5, -1.45], [-12.5, FF]); wy = true; } if (y < FF) continue; continue; } if (y < FF) { if (!p.length) p.push([RX * Math.sqrt(1 - ((FF - CY) / RY) ** 2), FF]); continue; } p.push([x, y]); }
    inside([p], F);
  }
  const NF = 170, fung = instanced(ctx, new THREE.SphereGeometry(1, 14, 10), lib.std({ color: '#ffffff', roughness: 0.9 }), NF), fP = []; { const R = rng(33), c = new THREE.Color(), cs = ['#fff8e6', '#f4e6c4', '#ffffff', '#ecdcb4']; for (let i = 0; i < NF; i++) { const a = R() * 2 * PI, k = Math.sqrt(R()), h = R(); fP.push([0.35 + Math.cos(a) * k * 1.35 * (1 - 0.45 * h), FF + 0.1 + h * 1.65 * (1 - 0.55 * k), -1.35 + Math.sin(a) * k * 0.8, 0.17 + R() * 0.15, h + 0.3 * R()]); fung.mesh.setColorAt(i, c.set(cs[i % 4])); } } F.add(fung.mesh);
  const bitsF = instanced(ctx, leafG, leafM, 34), jR = rng(17), jP = Array.from({ length: 34 }, () => [0.35 + (jR() - 0.5) * 2.7, FF + 0.06 + jR() * 0.14, -0.45 + jR() * 0.35, 0.3 + jR() * 0.2, (jR() - 0.5) * 2]); F.add(bitsF.mesh);
  const NT = 190, junk = instanced(ctx, new THREE.DodecahedronGeometry(1, 0), lib.std({ color: '#ffffff', flatShading: true, roughness: 0.95 }), NT), tP = []; { const R = rng(44), c = new THREE.Color(), cs = ['#5b4a2a', '#7a6a35', '#4b3a26', '#8c7a3f', '#3f3322']; for (let i = 0; i < NT; i++) { const a = R() * 2 * PI, k = Math.sqrt(R()), h = R(); tP.push([0.55 + Math.cos(a) * k * 1.55 * (1 - 0.6 * h), FF + 0.08 + h * 1.55 * (1 - 0.75 * k), -1.2 + Math.sin(a) * k * 0.85, 0.12 + R() * 0.15, R() * 3]); junk.mesh.setColorAt(i, c.set(cs[i % 5])); } } F.add(junk.mesh);
  const stink = [-0.35, 0.55, 1.45].map((x, i) => K.tube(Array.from({ length: 9 }, (_, k) => [x + 0.13 * Math.sin(k * 1.25 + i), FF + 1.75 + k * 0.17, -0.4]), 0.045, basic({ color: '#b6e34a', toneMapped: false }), F, { segs: 40, radial: 8 }));
  const antsF = makeAnts(6, F), leavesF = instanced(ctx, leafG, leafM, 6), toss = K.ball(0.17, lib.std({ color: '#8c7a3f' }), 0, 0, 0, F, 10), arr = instanced(ctx, new THREE.ConeGeometry(0.24, 0.5, 4), basic({ color: '#ffffff', toneMapped: false }), 20); F.add(leavesF.mesh, arr.mesh); for (let i = 0; i < 20; i++) arr.mesh.setColorAt(i, new THREE.Color(i < 10 ? '#6fd6ff' : '#ff9a4a'));
  const TF = (s, h, color) => K.tag(s, { h, color, parent: F }), tFarm = TF('farm', 0.85, '#8dff7a'), tTrash = TF('trash room', 0.75, '#ffd84d'), tIn = TF('fresh air', 0.52, '#8fe0ff'), tOut = TF('old air', 0.52, '#ffb27a');

  // =============== timing and camera ===============
  const h1 = tl.end('hook'), tAnd = W('real', 'and') - 0.1, tMv = W('real', 'moved') - 0.1, tIt = W('pour', 'it') - 0.1, tDay = W('pour', 'days') + 0.1, D0 = tl.start('dig') - 0.2, D1 = tl.start('city') - 0.25, tTw = W('city', 'twenty') - 0.12, tDeep = W('city', 'deep') + 0.05, tSo = W('city', 'so') - 0.1, tHs = W('city', 'house') + 0.1;
  const tSide = W('rooms', 'side') - 0.12, tFarmW = W('rooms', 'farms') - 0.15, tBec = W('rooms', 'because') - 0.05, tCut = W('rooms', 'cut') - 0.15, tLeaf = W('rooms', 'leaves') - 0.02, tGrow = W('rooms', 'grow') - 0.15, tTr = W('trash', 'trash') - 0.12, tAir = W('trash', 'and') - 0.08, tMouth = W('dirt', 'mouth') - 0.1, tForty = W('dirt', 'about') - 0.08, tCr = W('dirt', 'one') - 0.1, E0 = tl.start('end') - 0.2, tHole = W('end', 'hole') - 0.1, tAsk = W('end', 'ask') - 0.1, tLoop = tl.duration - 0.36;
  const hookCam = { pos: [0.55, 0.7, 19.0], look: [0.05, -0.3, -0.5], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, ...hookCam, blend: 0.01, push: 0.07 },
    { at: 'real', pos: [1.0, 2.9, 14.6], look: [0.95, 2.1, -0.9], fov: 34, blend: 0.01, push: 0.05 },
    { at: tAnd, offset: 0, pos: [3.0, 2.3, 12.4], look: [2.9, 1.65, -0.6], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'pour', pos: [0.4, -2.0, 19.5], look: [0, -3.0, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: tIt, offset: 0, pos: [0.6, -2.4, 33], look: [0, -3.5, 0], fov: 34, blend: 0.5, push: 0.03 },
    { at: 'dig', pos: [0.4, 0.6, 26], look: [0, -1.4, 0], fov: 34, blend: 0.01, push: 0.02 },
    { at: D0 + 0.35, offset: 0, pos: [0.4, -7.6, 29], look: [0, -8.0, 0], fov: 34, blend: Math.max(1.2, D1 - D0 - 0.5), push: 0.02 },
    { at: 'city', pos: [6.4, -12.3, 22.5], look: [0, -6.9, 0], fov: 36, blend: 0.01, push: 0.08 },
    { at: tTw, offset: 0, pos: [-0.9, -5.4, 33], look: [-0.1, -6.1, 0], fov: 34, blend: 0.01, push: 0.04 },
    { at: tSo, offset: 0, pos: [1.75, -4.2, 42], look: [1.7, -5.4, 0], fov: 34, blend: 0.45, push: 0.03 },
    { at: 'rooms', pos: [0.3, 3.1, 14.6], look: [0.05, -0.55, -0.8], fov: 34, blend: 0.01, push: 0.05 },
    { at: tSide, offset: 0, pos: [0.4, 1.9, 15.4], look: [0.1, 0.4, -0.6], fov: 34, blend: 0.4, push: 0.05 },
    { at: tFarmW, offset: 0, pos: [0.2, 0.9, 13.6], look: [0.05, -0.55, -0.8], fov: 34, blend: 0.01, push: 0.06 },
    { at: tBec, offset: 0, pos: [-0.2, 1.0, 14.2], look: [-0.35, 0.05, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: tGrow, offset: 0, pos: [0.3, 0.4, 11.4], look: [0.2, -0.75, -0.8], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'trash', pos: [0.2, 0.9, 13.4], look: [0.1, -0.6, -0.8], fov: 34, blend: 0.01, push: 0.05 },
    { at: tAir, offset: 0, pos: [0.2, 1.8, 17.2], look: [0.0, 0.75, -0.6], fov: 34, blend: 0.4, push: 0.04 },
    { at: 'dirt', pos: [0.75, 1.9, 10.2], look: [0.3, 0.95, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: tForty, offset: 0, pos: [1.4, 4.6, 27], look: [0.3, 2.3, -4], fov: 34, blend: 0.01, push: 0.05 },
    { at: tCr, offset: 0, pos: [0.6, 8.4, 6.6], look: [0.25, 7.25, -5], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'end', pos: [0.95, 2.9, 14.0], look: [0.55, 1.35, -0.4], fov: 34, blend: 0.01, push: 0.07 },
    { at: tLoop, offset: 0, ...hookCam, blend: 0.01, push: 0 },
  ]);

  return t => {
    if (t > tLoop) t -= tl.duration;                                               // the last frames are the opening again
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook'), is = (...q) => q.includes(beat); ctx.shake = 0;
    const inF = (is('rooms') && ((t >= tFarmW && t < tBec) || t >= tGrow)) || is('trash'), inL = is('rooms') && t >= tBec && t < tGrow;
    H.visible = is('rooms') && !inF && !inL; Lf.visible = inL; F.visible = inF; C.visible = is('dig', 'city'); A.visible = !H.visible && !Lf.visible && !F.visible && !C.visible;

    if (A.visible) {
      const live = is('dirt', 'end'), pours = is('hook', 'real', 'pour'), dayT = is('pour') && t >= tIt ? (t - tIt) / (tDay - tIt) * 3 : 0, dn = Math.min(2.999, Math.max(0, dayT)), nk = is('pour') && t >= tIt && dayT < 2.75 ? smooth(0.55, 0.7, dn % 1) * (1 - smooth(0.9, 1, dn % 1)) : 0;
      nightS.material.opacity = nk; nightS.visible = nk > 0.01; ctx.setNight(0.55 * nk); dayL.set(is('pour') && t >= tIt ? `day ${Math.floor(dn) + 1}` : ''); dayL.sprite.position.set(1.7, 3.3, 3);
      const arc = u => [lerp(-9, 9, u), 2 + 8.5 * Math.sin(PI * clamp01(u))]; sunD.visible = moonD.visible = is('pour') && t >= tIt; { const a = arc((dn % 1) / 0.62), b = arc(((dn % 1) - 0.55) / 0.45); sunD.position.set(a[0], a[1], -40); moonD.position.set(b[0], b[1], -39.5); moonD.visible = moonD.visible && dn % 1 > 0.55; sunD.visible = sunD.visible && dn % 1 < 0.62; }
      // the cement: down the chute, into the hole, and on through every tunnel
      const d = is('hook') ? lerp(3.0, 6.8, clamp01((t + 0.36) / (h1 + 0.36))) : is('real') ? 6.9 : lerp(6.9, DMAX + 0.2, clamp01((t - tl.start('pour') + 0.2) / (tDay - tl.start('pour') + 0.2)));
      cem.g.visible = pours; if (pours) cem.fill(d); run.flow(t * 3.2, 0, pours ? clamp01(d / parts[0].L) : 0, 1);
      truck.visible = chute.visible = stream.visible = lumps.mesh.visible = pours; drum.rotation.y = t * 3.4; truck.position.y = 0.16 + 0.02 * Math.sin(t * 31); if (pours) { for (let i = 0; i < 30; i++) { const u = (i / 30 + t * 0.95 + 1) % 1, p = strC.getPointAt(u); lumps.set(i, p.x + 0.05 * Math.sin(i * 5), p.y + 0.07, p.z + 0.08, 0.13 + 0.06 * ((i * 7) % 5) / 5); } lumps.done(); }
      const g = boss.group; g.visible = is('hook', 'pour'); g.position.set(1.75, 0.16 + 0.22 * Math.abs(Math.sin(t * 7)), -0.7); g.scale.setScalar(1.3); g.rotation.set(0, PI - 0.35 + 0.15 * Math.sin(t * 3), 0.08 * Math.sin(t * 7));
      const sc = is('real'); sci.forEach(q => { q.group.visible = sc && t < tAnd + 0.01; q.group.position.set(1.2 + q.i * 1.05, 0.16 + 0.2 * Math.abs(Math.sin(t * 6 + q.i * 1.4)), -0.6 - q.i * 0.55); q.group.scale.setScalar(1.75); q.group.rotation.set(0, -0.75 - q.i * 0.35, 0.07 * Math.sin(t * 5 + q.i)); });
      const fk = sc ? smooth(W('real', 'brazil') - 0.18, W('real', 'brazil') + 0.1, t) : 0; pole.visible = fk > 0.01 && t < tAnd; pole.scale.set(1, Math.max(0.01, fk), 1); flag.rotation.y = 0.18 * Math.sin(t * 5);
      t10.show(is('hook') ? smooth(W('hook', 'ten') - 0.05, W('hook', 'ten') + 0.12, t) * (1 - smooth(h1 + 0.02, h1 + 0.12, t)) : 0, -1.3, -1.05, 2.5);
      // ants leaving with their suitcases; ants digging; one ant on top of the pile; one that peeks out at the end
      const dig = is('dirt') && t < tForty, top = is('dirt') && t >= tCr, big = is('dirt') && t >= tForty; for (let i = 0; i < 9; i++) { bags.hide(i); grips.hide(i); antsA.hide(i); } for (let i = 0; i < 40; i++) crumb.hide(i);
      if (sc && t >= tAnd) for (let i = 0; i < 7; i++) { const x = 0.6 + ((i * 1.62 + (t - tAnd) * 1.7) % 11.3), s = 0.95, y = 0.16; antsA.set(i, x, y, -0.35 - (i % 2) * 0.5, s, 1, t + i * 0.13); bags.set(i, x - 0.12, y + 1.02 + 0.03 * Math.sin(t * 22 + i), -0.35 - (i % 2) * 0.5, 0.74, 0, 0, 0.06 * Math.sin(t * 11 + i), 0.52, 0.3); grips.set(i, x - 0.12, y + 1.29 + 0.03 * Math.sin(t * 22 + i), -0.35 - (i % 2) * 0.5, 1); }
      if (dig) for (let i = 0; i < 8; i++) { const dir = i % 2 ? -1 : 1, u = ((t * 0.62 + i / 8) % 1), s = 0.62; let x, y, rz; if (u < 0.42) { const k = u / 0.42; x = 0.3 * dir * 0.35; y = lerp(-2.6, 0.35, k); rz = dir * PI / 2; } else if (u < 0.5) { const k = (u - 0.42) / 0.08; x = dir * lerp(0.1, 0.42, k); y = lerp(0.35, 0.66, k); rz = dir * lerp(PI / 2, -0.05, k); } else { const k = (u - 0.5) / 0.5; x = dir * lerp(0.42, 2.7, k); y = 0.15 + (Math.abs(x) < 0.62 ? 0.5 : Math.max(0.02, lerp(0.42, 0, (Math.abs(x) - 0.62) / 0.68))); rz = Math.abs(x) < 1.3 ? -dir * 0.5 : 0; } const hx = antsA.spot(x, y, s, dir, rz, 1.05, 0.6); antsA.set(i, x, y, 0.32, s, dir, t + i * 0.1, rz); if (u < 0.8) crumb.set(i, hx[0], hx[1], 0.34, 0.19, i, i * 2, 0); else crumb.set(i, dir * 2.05, lerp(1.0, 0.26, clamp01((u - 0.8) / 0.08)), 0.3, 0.19, i, i * 2, 0); }
      pile.visible = big; if (big) { const k = smooth(tForty - 0.1, W('dirt', 'dirt') + 0.1, t); pile.scale.setScalar(Math.max(0.12, k)); if (t < tCr) { ctx.shake = 0.05 * (1 - k); for (let i = 0; i < 24; i++) { const u = (t * 1.5 + i * 0.137) % 1, a = i * 2.4; crumb.set(8 + i, Math.cos(a) * 2.6 * (1 - u), 6.5 * k + 5 * (1 - u) ** 2, -3 + Math.sin(a), 0.26, t * 5 + i, i, 0); } } }
      tTons.show(big && t < tCr ? smooth(W('dirt', 'forty') - 0.05, W('dirt', 'forty') + 0.15, t) : 0, 0.2, 0.35, 3);
      if (top) { const u = t - tCr, s = 1.15, x = -0.55, y = 6.0, hd = 0.12 * Math.sin(t * 6); antsA.set(0, x, y, -4.6, s, 1, u < 0.35 ? t : 0, 0.05 + hd * 0.4); const dr = clamp01((u - 0.55) / 0.22), h0 = antsA.spot(x, y, s, 1, 0.05, 1.1, 0.72); crumb.set(0, lerp(h0[0], 0.95, dr), lerp(h0[1], 6.12, dr * dr) + 0.16 * K.hop(0.77, 0.95, u), -4.55, 0.24, 0.4, 0.3 + dr * 2, 0); }
      const pk = is('end') ? smooth(tHole, tHole + 0.25, t) : 0; if (is('end')) { antsA.set(8, 0.3, lerp(-1.9, 0.12, pk) + 0.04 * Math.sin(t * 9), 0.3, 0.62, 1, 0, PI / 2); }
      antsA.done(); bags.done(); grips.done(); crumb.done(); tMoved.show(sc && t >= tMv ? smooth(tMv, tMv + 0.18, t) : 0, 2.85, 3.35, 0);
      const q = looker.group; q.visible = is('end') || (big && t < tCr); if (is('end')) { const k = smooth(E0, tHole - 0.2, t); q.scale.setScalar(1.75); q.position.set(lerp(4.4, 1.75, k), 0.16 + 0.3 * Math.abs(Math.sin((t - E0) * 9)) * (1 - k), -0.5); const ask = smooth(tAsk, tAsk + 0.2, t); q.rotation.set(0, lerp(PI, 1.5 * PI + 0.35, ask), lerp(0.38 * k, 0.05 * Math.sin(t * 8), ask)); } else if (q.visible) { q.scale.setScalar(2.1); q.position.set(3.9, 0.16 + 0.25 * Math.abs(Math.sin(t * 9)), 1.0); q.rotation.set(0, PI + 0.35, -0.3); }
    } else { dayL.set(''); ctx.setNight(F.visible || H.visible ? 0.12 : 0); }

    if (C.visible) {
      // ducks dig their way down, and the dirt flies off the cast row by row
      const p = clamp01((t - D0 - 0.15) / (D1 - D0 - 0.25)), lev = p * BY, S = 1.06, digging = is('dig'); blocks.mesh.visible = digging || t < D1 + 0.9;
      if (blocks.mesh.visible) { for (let j = 0; j < BY; j++) for (let i = 0; i < BX; i++) { const n = j * BX + i, b = bV[n], u = (lev - j - 0.2 - b[0] * 0.9) * (D1 - D0 - 0.25) / BY, x = (i - (BX - 1) / 2) * S, y = -0.5 - j * S; if (u <= 0) blocks.set(n, x, y, 4.6, 1.05); else if (u > 0.75) blocks.hide(n); else blocks.set(n, x + b[1] * u, y + 3.2 * u - 11 * u * u, 4.6 + b[2] * 2.4 * u, 1.05 * (1 - 0.55 * u), b[3] * u, b[3] * 0.7 * u, b[1] * u); } blocks.done(); }
      const yT = Math.max(-13.9, 0.75 - Math.max(0, lev) * S), wide = !digging, hopH = i => Math.abs(Math.sin(t * 12 + i * 1.6)); for (let i = 0; i < 4; i++) { const x = digging ? (i - 1.5) * 2.05 : [-2.9, -1.2, 2.1, 3.4][i], z = digging ? 5.5 : 5.6, y = digging ? yT + 0.45 * hopH(i) : -13.95 + 0.5 * hopH(i); digD.set(i, x, y, z, digging ? 1.45 : 1.25, i % 2 ? PI + 0.5 : -0.5, 0.12 * Math.sin(t * 12 + i)); const dir = i % 2 ? -1 : 1, a = 0.7 + 0.5 * Math.sin(t * 12 + i * 1.6); if (digging) { shovS.set(i, x + dir * 0.95, y + 0.75, z + 0.35, 0.09, 0, 0, -dir * a, 1.5, 0.09); shovB.set(i, x + dir * (0.95 + 0.8 * Math.sin(a)), y + 0.75 - 0.8 * Math.cos(a), z + 0.35, 0.42, 0, 0, -dir * a, 0.5, 0.08); } else { shovS.hide(i); shovB.hide(i); } } digD.done(); shovS.done(); shovB.done();
      dirtB.forEach((b, i) => b.at(digging ? (t * 1.7 + i / 3) % 1 * 0.8 : -1, (i - 1) * 2.8, yT + 0.3, 5.4)); cast.rotation.y = 0.1 + (wide ? 0.09 * (t - D1) : 0); ctx.shake = digging ? 0.04 : 0;
      // twenty six feet, and a house for scale
      const rk = is('city') ? clamp01((t - tTw) / (tDeep - tTw)) : 0; ruler.visible = rk > 0 && t < tSo + 0.5; marks.forEach((m, i) => { m.visible = rk * 13 > i; }); ft.set(rk > 0 && t < tSo + 0.25 ? `${Math.round(26 * rk)} ft` : ''); ft.sprite.position.set(-2.5, Math.max(-10.4, -13.4 * rk), 6);
      const hk = is('city') ? clamp01((t - tSo) / (tHs - tSo)) : 0, land = t - tHs, y = lerp(6.5, -13.95, hk ** 1.6) + (land > 0 ? 0.5 * K.hop(0, 0.24, land) : 0); house.visible = is('city') && t >= tSo; house.position.y = y; house.rotation.z = land > 0 ? 0 : 0.035 * Math.sin(t * 5); ropeH.visible = hook2.visible = house.visible; if (house.visible) { ropeH.between([5.25, y + 10.3, 2.2], [5.25, 30, 2.2]); hook2.position.set(5.25, y + 10.3, 2.2); } if (land > 0 && land < 0.3) ctx.shake = 0.18 * (1 - land / 0.3); dustH.at(t, 5.25, -13.6, 4.8, { on: land > 0 ? Math.exp(-land * 1.6) : 0, rise: 2.2, spread: 2.6, size: 0.9, life: 0.9 });
    } else ft.set('');

    if (H.visible) {
      const T = t - tl.start('rooms'), v = 2.5; for (let i = 0; i < 6; i++) { const x = ((i * 2.05 + T * v + 60) % 12.3) - 6.15; antsH.set(i, x, FL, -0.62, 0.86, 1, t + i * 0.17); const l = antsH.spot(x, FL, 0.86, 1, 0, 0.35, 1.12); leavesH.set(i, l[0], l[1], -0.5, 0.95, 0, 0, 0.35 + 0.1 * Math.sin(t * 11 + i)); }
      for (let i = 6; i < 12; i++) { const x = 6.15 - (((i - 6) * 2.05 + T * v * 0.9 + 61) % 12.3); antsH.set(i, x, FL, -2.0, 0.82, -1, t + i * 0.17); leavesH.hide(i); }
      const climb = (i, a, b, u, dir) => { const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), rz = Math.atan2(b[1] - a[1], b[0] - a[0]) - (dir < 0 ? PI : 0); antsH.set(i, x, y, -1.0, 0.62, dir, t + i * 0.17, rz); leavesH.hide(i); };
      for (let i = 0; i < 3; i++) { climb(12 + i, [2.0, -0.2], [2.38, 5.2], (T * 0.5 + i / 3) % 1, 1); climb(15 + i, [-2.0, -0.2], [-2.38, 5.2], (T * 0.5 + 0.15 + i / 3) % 1, -1); } antsH.done(); leavesH.done();
      const s1 = smooth(W('rooms', 'highways') - 0.12, W('rooms', 'highways') + 0.12, t), s2 = smooth(tSide + 0.05, tSide + 0.25, t); hwy.visible = s1 > 0.01; hwy.scale.setScalar(Math.max(0.01, s1 * (1 + 0.2 * Math.sin(PI * s1)))); side.visible = s2 > 0.01; side.scale.setScalar(Math.max(0.01, s2 * (1 + 0.2 * Math.sin(PI * s2))));
    }

    if (Lf.visible) {
      const ck = clamp01((t - tCut) / Math.max(0.2, tLeaf - tCut)), up = smooth(tLeaf, tLeaf + 0.35, t), a = PI + ck * PI, hx = CX + CR * Math.cos(a), hy = EY + CR * Math.sin(a), chew = ck > 0 && ck < 1 ? Math.sin(t * 40) : 0;
      antL.set(0, -1.0 + 0.06 * chew, EY + 0.02, 0.05, 1.35, 1, up > 0 ? t : ck < 1 ? t * 0.4 : 0, -0.08 * chew); antL.done(); for (let i = 0; i < 26; i++) { const u = i / 25; if (u <= ck && up < 0.05) { const b = PI + u * PI; cutI.set(i, CX + CR * Math.cos(b), EY + CR * Math.sin(b), 0.14); } else cutI.hide(i); } cutI.done(); snip.at(ck > 0 && ck < 1 ? (t * 6 % 1) * 0.5 : -1, hx, hy, 0.25);
      bit.position.set(lerp(CX, 0.15, up), lerp(EY, EY + 2.75, up) + 0.05 * Math.sin(t * 13) * up, lerp(-0.1, 0.25, up)); bit.rotation.z = lerp(0, 0.35, up);
    }

    if (F.visible) {
      const farm = is('rooms'), gk = farm ? (t < tBec ? 0.62 : lerp(0.62, 1.12, smooth(tGrow, tl.end('rooms') + 0.1, t))) : 0, fresh = is('trash') && t >= tAir; fung.mesh.visible = bitsF.mesh.visible = farm; junk.mesh.visible = !farm;
      if (farm) { fP.forEach((p, i) => { const k = smooth(0, 1, clamp01((gk * 1.35 - p[4]) / 0.3)); if (k <= 0.01) fung.hide(i); else fung.set(i, p[0], p[1], p[2], p[3] * k * (1 + 0.06 * Math.sin(t * 6 + i))); }); fung.done(); jP.forEach((p, i) => bitsF.set(i, p[0], p[1], p[2], p[3], -1.1, p[4], p[4])); bitsF.done(); } else { tP.forEach((p, i) => junk.set(i, p[0], p[1], p[2], p[3], p[4], p[4] * 2, 0)); junk.done(); }
      const T = t - tl.start('rooms'); for (let i = 0; i < 6; i++) { if (i < 3) { const x = farm ? -5.2 + ((T * 1.9 + i * 1.55) % 4.65) : [-1.62, -3.2, 9][i], still = !farm && i === 0; antsF.set(i, x, FF + (fresh ? 0.35 * Math.abs(Math.sin(t * 8 + i)) : 0), -0.45, 0.78, 1, still ? (Math.sin(t * 3) > 0 ? t * 0.3 : 0) : t + i * 0.2); if (farm) { const l = antsF.spot(x, FF, 0.78, 1, 0, 0.35, 1.12); leavesF.set(i, l[0], l[1], -0.35, 0.85, 0, 0, 0.35 + 0.1 * Math.sin(t * 11 + i)); } else leavesF.hide(i); } else { leavesF.hide(i); if (i === 3) antsF.set(3, 1.62, FF + (fresh ? 0.35 * Math.abs(Math.sin(t * 8 + 2)) : 0.02), -0.26, 0.72, -1, t * 0.35); else antsF.hide(i); } } antsF.done(); leavesF.done();
      const toK = !farm && !fresh ? ((t - tl.start('trash') + 0.4) * 1.5) % 1 : -1; toss.visible = toK >= 0; if (toss.visible) toss.position.set(lerp(-0.85, 0.45, toK), lerp(-2.0, -1.35, toK) + 1.5 * 4 * toK * (1 - toK) * 0.5, -0.4); stink.forEach((m, i) => { m.visible = !farm && !fresh; m.position.y = 0.08 * Math.sin(t * 4 + i); });
      for (let i = 0; i < 20; i++) { if (!fresh) { arr.hide(i); continue; } const inn = i < 10, u = ((i % 10) / 10 + t * 0.55) % 1, y = inn ? lerp(6.5, 0.1, u) : lerp(0.1, 6.5, u); arr.set(i, inn ? -1.1 : 1.1, y, -0.3, 1, 0, 0, inn ? PI : 0); } arr.done();
      tFarm.show(farm && t < tBec ? smooth(tFarmW + 0.05, tFarmW + 0.22, t) : 0, 0.1, 1.45, 1); tTrash.show(!farm && !fresh ? smooth(tTr, tTr + 0.18, t) : 0, 0.1, 1.5, 1); const ak = fresh ? smooth(tAir + 0.15, tAir + 0.33, t) : 0; tIn.show(ak, -1.25, 3.35, 1); tOut.show(ak, 1.2, 3.35, 1);
    }
  };
}
