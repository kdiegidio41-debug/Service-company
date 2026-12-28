// 020 - How a woman survived a 75-floor elevator fall (1945). Second version: a bright, cut-open building, and the story first.
// Five sets that swap in and out at the origin. A: the shaft (the building slides past, so the car stays in the picture),
// G: the governor wheel, B: the wedge brakes on the rail, E: the whole tower with the car as a yellow light, H: the hospital.
// The car starts to fall 0.28 s before the end, so the last picture runs into the first one.
import { THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, instanced } from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, S = b => tl.start(b), PI = Math.PI;
  const F = 3.4, N = 13, PIT = 2.6, TOP = PIT + N * F + 1.6;      // floor i lands at PIT + i * F
  const Y0 = PIT + 6 * F, HI = TOP - 8.6, SW = 1.62, HITCH = 3.4, LEAD = 0.28;
  const steel = lib.std({ color: '#98a5b3', roughness: 0.4 }), dark = lib.std({ color: '#2f3742', roughness: 0.6 }), red = lib.std({ color: '#e5402f', roughness: 0.5 });
  const pop = (a, t) => { const k = clamp01((t - a) / 0.26); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
  const wear = d => { d.group.children.slice(-3).forEach(m => { m.visible = false; }); const c = K.group(0.2, 0.9, 0, d.group); c.rotation.z = 0.1; K.cyl(0.17, 0.185, 0.17, red, 0, 0.05, 0, c, 26); K.cyl(0.19, 0.19, 0.035, '#ffd84d', 0, -0.02, 0, c, 26); K.ball(0.035, '#ffd84d', 0, 0.15, 0, c, 12); return d; };   // a lift operator's cap

  // =============== A: the shaft, cut open, with the offices on both sides ===============
  const A = K.group(), H = TOP + 6;
  K.studio('#7cc4f2', '#e2f4fd', scene, { z: -30 });
  K.box(SW * 2 + 0.02, H, 0.2, lib.std({ color: '#d3eafa', roughness: 0.95, emissive: '#8fc4e6', emissiveIntensity: 0.3 }), 0, H / 2 - 0.5, -2.75, A);
  const wallM = lib.std({ color: '#fffaf0' }), slabM = lib.std({ color: '#f2eadb' });
  for (const s of [-1, 1]) { K.box(0.22, H, 2.8, wallM, s * (SW + 0.11), H / 2 - 0.5, -1.4, A); K.box(6, PIT + 0.02, 2.7, '#9a6b42', s * (SW + 3.22), PIT / 2 - 0.17, -1.45, A); }
  K.box(16, 7, 3, '#9a6b42', 0, -3.5, -1.4, A);
  const PAL = ['#ff9d80', '#76cfc0', '#8fb4f7', '#f59fc0', '#a4d987', '#bda8f0'], SH = K.group(0, 0, 0, A), SL = K.group(0, 0, 0, A);
  const sign = (n, y, g) => K.plate(0.74, 0.5, SW + 0.12, y, 0.08, g, (c, w, h) => { c.fillStyle = '#1f2b3d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd84d'; c.font = `700 ${h * 0.82}px Fredoka`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2 + 4); });
  for (let i = 0; i <= N; i++) {
    const y = PIT + i * F;
    for (const s of [-1, 1]) {
      K.box(6, 0.3, 2.8, slabM, s * (SW + 3.22), y - 0.15, -1.4, A); if (i === N) continue;
      K.box(6, F, 0.1, PAL[(i * 2 + (s > 0 ? 3 : 0)) % 6], s * (SW + 3.22), y + F / 2, -2.75, A);
      K.box(0.85, 0.95, 0.06, '#ffffff', s * (SW + 0.95), y + 2.15, -2.67, A); K.box(0.7, 0.8, 0.07, '#bfe6fb', s * (SW + 0.95), y + 2.15, -2.66, A);
    }
    K.box(SW * 2, 0.12, 0.1, '#b4c8d6', 0, y - 0.1, -2.62, A); if (i === N) continue;
    for (const s of [-1, 1]) K.box(0.8, 2.3, 0.06, s < 0 ? '#c3d5e1' : '#b6cad8', s * 0.41, y + 1.15, -2.62, A);
    sign(64 + i, y + 1.7, SH); sign(i + 1, y + 1.7, SL);
  }
  for (const s of [-1, 1]) K.box(0.1, H, 0.18, steel, s * 1.37, H / 2, -1.2, A);
  const office = K.ducks(N * 2, { hat: 'none', parent: A });
  const sheave = K.group(0, TOP + 0.6, -1.2, A); { const m = K.cyl(0.95, 0.95, 0.9, '#f08a2c', 0, 0, 0, sheave, 40); m.rotation.x = PI / 2; const c = K.cyl(0.3, 0.3, 1.0, dark, 0, 0, 0, sheave); c.rotation.x = PI / 2; }

  // the car: red frame, blue inside, so the duck stands out
  const car = K.group(0, 0, 0, A);
  K.box(2.36, 0.2, 2.1, '#46505c', 0, -0.1, -1.2, car); K.box(2.36, 0.2, 2.1, '#46505c', 0, 2.8, -1.2, car);
  K.box(2.2, 2.7, 0.08, '#2f8fd6', 0, 1.35, -2.2, car); for (const x of [-0.55, 0, 0.55]) K.box(0.05, 2.6, 0.03, '#2477b8', x, 1.35, -2.14, car);
  for (const s of [-1, 1]) { K.box(0.08, 2.7, 2.1, '#5aaee6', s * 1.12, 1.35, -1.2, car); K.box(0.15, 3.02, 0.15, red, s * 1.13, 1.35, -0.12, car); }
  K.box(2.4, 0.18, 0.15, red, 0, 2.82, -0.12, car); K.box(2.4, 0.18, 0.15, red, 0, -0.1, -0.12, car);
  { const h = K.cyl(0.04, 0.04, 2.0, '#ffffff', 0, 1.0, -2.05, car, 8); h.rotation.z = PI / 2; }
  K.box(1.5, 0.05, 0.9, K.basic({ color: '#fffbe6', toneMapped: false }), 0, 2.68, -1.2, car);
  K.box(2.5, 0.26, 0.5, '#7b8694', 0, 3.12, -1.2, car); K.box(1.15, 0.16, 0.6, dark, 0, 3.32, -1.2, car);
  K.box(0.42, 0.14, 0.2, '#ff7a1c', -1.36, 3.1, -0.6, car);
  const duck = wear(makeDuck(ctx)); A.add(duck.group);

  // six steel cables, each one whole, faded or snapped; the orange one works the brakes
  const fray = lib.std({ color: '#ff8a3c', emissive: '#ff6a1c', emissiveIntensity: 0.8 });
  const cabs = Array.from({ length: 6 }, (_, k) => {
    const mat = lib.std({ color: '#475463', roughness: 0.4, transparent: true, emissive: '#ffb300', emissiveIntensity: 0 });
    return { x: (k - 2.5) * 0.18, mat, side: k % 2 ? 1 : -1, main: K.rod(0.05, mat, A), low: K.rod(0.05, mat, A), up: K.rod(0.05, mat, A), fr: [0, 1, 2, 3].map(() => K.rod(0.026, fray, A)), fu: [0, 1, 2, 3].map(() => K.rod(0.026, fray, A)) };
  });
  const govM = lib.std({ color: '#ff7a1c', roughness: 0.5, emissive: '#ff5a1c', emissiveIntensity: 0.2 }), gRope = K.rod(0.045, govM, A), gLow = K.rod(0.045, govM, A);
  const spark = Array.from({ length: 7 }, (_, k) => K.burst({ n: 30, color: k % 2 ? '#ffb300' : '#ff7a1c', size: 0.065, speed: 4.6, life: 0.6, seed: 40 + k, parent: A }));
  const cable = (c, k, carY, since, yB) => {
    const x = c.x, z = -1.2, y1 = carY + HITCH; c.main.visible = c.low.visible = c.up.visible = false; c.fr.concat(c.fu).forEach(m => { m.visible = false; }); spark[k].at(since, x, y1 + yB, z + 0.5);
    if (since <= 0) { c.main.between([x, y1, z], [x, TOP + 0.6, z]); return; }
    const w = Math.sin(since * 17) * Math.exp(-since * 2.2), out = c.side * (0.24 + 0.04 * k) * Math.min(1, since * 6), top = TOP + 0.6;
    const lo = [x + out + 0.26 * w, y1 + yB * 0.82, z + 0.25], hi = [x - out * 0.7 - 0.2 * w, Math.min(top - 0.1, y1 + yB + 0.55 + Math.min(1.1, since * 7)), z + 0.2];
    c.low.between([x, y1, z], lo); c.fr.forEach((m, j) => m.between(lo, [lo[0] + (j - 1.5) * 0.15 + out * 0.2, lo[1] + 0.26, lo[2]]));
    c.up.between(hi, [x, Math.min(top, hi[1] + 9), z]); c.fu.forEach((m, j) => m.between(hi, [hi[0] + (j - 1.5) * 0.14, hi[1] - 0.26, hi[2]]));
  };

  // the bottom: air that gets squashed, and the loose cable that coils up under the car
  const airM = Array.from({ length: 9 }, () => K.basic({ color: '#2fa8f5', transparent: true, opacity: 0.4, depthWrite: false })), air = airM.map(m => { const b = K.box(3.16, 1, 1.9, m, 0, 0, -1.2, A); b.castShadow = false; return b; });
  const puffs = instanced(ctx, new THREE.SphereGeometry(0.15, 12, 10), K.basic({ color: '#ffffff', transparent: true, opacity: 0.9 }), 18); A.add(puffs.mesh);
  const ups = instanced(ctx, new THREE.ConeGeometry(0.19, 0.46, 14), K.basic({ color: '#ffffff', toneMapped: false }), 8); A.add(ups.mesh);
  const NR = 13, cR = rng(12), coilO = Array.from({ length: NR }, () => [0.16 * (cR() - 0.5), 0.12 * (cR() - 0.5), 0.1 * (cR() - 0.5)]), coilM = lib.std({ color: '#475463', roughness: 0.4 });
  const coils = instanced(ctx, new THREE.TorusGeometry(0.86, 0.075, 10, 46), coilM, NR); A.add(coils.mesh); const hang = K.rod(0.06, coilM, A);
  const streaks = instanced(ctx, new THREE.BoxGeometry(0.04, 1, 0.04), K.basic({ color: '#ffffff', transparent: true, opacity: 0.8 }), 30); A.add(streaks.mesh);
  const dR = rng(77), DB = Array.from({ length: 22 }, () => [dR() * 2.7 - 1.35, dR(), 0.05 + 0.09 * dR(), dR() * 6, 0.7 + 0.6 * dR()]), debris = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#c9b48f' }), 22); A.add(debris.mesh);
  const num = makeLabel(ctx, { height: 1.15, color: '#ffe14d' }); A.add(num.sprite);
  const tagOne = K.tag('1 is enough', { h: 0.62, color: '#7dffa0', parent: A }), tagAir = K.tag('air', { h: 0.95, color: '#9fe6ff', parent: A });

  // =============== G: the governor, a wheel at the top with its own rope ===============
  const G = K.group();
  K.rect(40, 40, '#a5dcfa', 0, 0, -4, G); for (let i = -4; i < 5; i++) K.box(0.14, 40, 0.1, '#8ccbee', i * 2.4, 0, -3.9, G);
  const gw = K.group(0, 1.0, 0, G), or = lib.std({ color: '#5f7fd0', roughness: 0.5 });
  { const r = K.cyl(2.1, 2.1, 0.5, '#3f62bb', 0, 0, 0, gw, 48); r.rotation.x = PI / 2; for (const z of [-0.3, 0.3]) K.add(new THREE.TorusGeometry(2.22, 0.12, 12, 60), or, 0, 0, z, gw); }
  for (let i = 0; i < 5; i++) { const h = K.cyl(0.36, 0.36, 0.56, '#24407f', Math.cos(i * 1.257) * 1.35, Math.sin(i * 1.257) * 1.35, 0, gw, 24); h.rotation.x = PI / 2; }
  { const h = K.cyl(0.4, 0.4, 0.9, steel, 0, 0, 0.1, gw); h.rotation.x = PI / 2; }
  const fly = [0, 1].map(i => { const p = K.group(0, 0, 0.5, gw); p.rotation.z = i * PI; const q = K.group(0.55, 0.0, 0, p); K.rbox(0.34, 1.7, 0.24, 0.1, '#ffb52e', 0, 0.7, 0, q); K.ball(0.36, '#ffc84d', 0, 1.6, 0, q); return q; });
  const ropeR = 2.12; { const arc = []; for (let i = 0; i <= 30; i++) { const a = PI * i / 30; arc.push([Math.cos(a) * ropeR, 1 + Math.sin(a) * ropeR, 0]); } K.tube([[ropeR, -12, 0], [ropeR, -4, 0], ...arc, [-ropeR, -4, 0], [-ropeR, -12, 0]], 0.13, govM, G, { segs: 200, tension: 0.1 }); }
  const knots = instanced(ctx, new THREE.CylinderGeometry(0.165, 0.165, 0.22, 10), lib.std({ color: '#ffffff' }), 18); G.add(knots.mesh);
  K.rbox(1.0, 1.5, 0.9, 0.08, '#48536a', ropeR + 0.75, -3.3, 0, G); const jaw = K.rbox(1.0, 1.3, 0.9, 0.08, red, 0, -3.3, 0, G); K.box(0.9, 0.24, 0.3, dark, 0.2, -3.3, 0, G);
  const gSpark = [0, 1, 2].map(i => K.burst({ n: 24, color: '#ff8a1c', size: 0.08, speed: 5, life: 0.5, seed: 60 + i, parent: G }));

  // =============== B: the wedge brakes ===============
  const B = K.group();
  K.rect(40, 40, '#a5dcfa', 0, 0, -5, B); for (let i = -8; i < 9; i++) K.box(40, 0.1, 0.1, '#8ccbee', 0, i * 2.2, -4.9, B);
  K.box(0.56, 40, 1.0, steel, 0, 0, 0, B).castShadow = false;
  const marks = instanced(ctx, new THREE.BoxGeometry(0.58, 0.3, 1.04), lib.std({ color: '#5f6c7a' }), 12); B.add(marks.mesh);
  const solid = (pts, d, c, parent) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return K.add(g, c, 0, 0, 0, parent); };
  const wed = [-1, 1].map(s => {
    const f = p => { const q = p.map(([x, y]) => [x * s, y]); return s < 0 ? q.reverse() : q; }; solid(f([[1.72, -2.1], [3.3, -2.1], [3.3, 2.1], [1.02, 2.1]]), 1.7, '#ffb52e', B);
    const g = K.group(0, 0, 0, B), mat = lib.std({ color: '#e2412f', roughness: 0.5, emissive: '#ff6a1c', emissiveIntensity: 0 }); solid(f([[0.33, -2.0], [1.62, -2.0], [1.0, 1.75], [0.33, 1.75]]), 1.5, mat, g);
    for (let i = 0; i < 7; i++) K.box(0.08, 0.16, 1.5, '#8c1f14', s * 0.33, -1.6 + i * 0.5, 0.02, g); return { g, s, mat };
  });
  K.box(9, 0.7, 2.0, '#46505c', 0, 2.85, 0, B); K.box(9, 0.14, 2.05, red, 0, 3.25, 0, B);
  const lever = K.group(-3.9, -2.6, 0.6, B); K.box(7.8, 0.26, 0.3, '#8c98a6', 3.9, 0, 0, lever);
  const link = [-1, 1].map(s => K.box(0.18, 0.9, 0.2, '#8c98a6', s * 0.95, -2.3, 0.5, B)), ropeB = K.rod(0.14, govM, B);
  const bSpark = Array.from({ length: 6 }, (_, i) => K.burst({ n: 30, color: i % 2 ? '#ff9d1c' : '#ffd23c', size: 0.085, speed: 7, life: 0.6, up: 0.9, seed: 80 + i, parent: B }));
  const heat = [-1, 1].map(s => K.glow('#ff7a1c', 3.4, s * 0.36, 0.2, 1.0, B)), tagWedge = K.tag('wedges', { h: 0.95, color: '#ffe14d', parent: B }), noBrake = K.cross(3.8, 0, -0.2, 2.4, B), tagBrk = K.tag('brakes', { h: 0.95, parent: B });

  // =============== E: the whole tower ===============
  const E = K.group(); K.studio('#5db4f0', '#dff3fd', E, { z: -20 });
  const stone = K.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f0dfba'; g.fillRect(0, 0, w, h); for (let x = 12; x < w; x += 32) { g.fillStyle = '#cdb88f'; g.fillRect(x, 0, 14, h); g.fillStyle = '#6f93ae'; for (let y = 4; y < h; y += 16) g.fillRect(x + 2, y, 10, 9); } }, true);
  const tower = (w, h, d, y) => { const t = stone.clone(); t.repeat.set(w / 2, h / 2); t.needsUpdate = true; return K.box(w, h, d, lib.std({ map: t, roughness: 0.9 }), 0, y + h / 2, -d / 2, E); };
  tower(7.4, 1.8, 3.4, 0); tower(5.8, 1.5, 3.0, 1.8); tower(4.4, 8.0, 2.6, 3.3); tower(3.4, 1.0, 2.2, 11.3); tower(2.5, 0.7, 1.8, 12.3);
  K.cyl(0.42, 0.62, 1.7, '#dfe5ea', 0, 13.8, -0.9, E); K.cyl(0.03, 0.1, 1.8, '#9aa1a8', 0, 15.4, -0.9, E, 8);
  K.box(60, 14, 3, '#9a6b42', 0, -7, -2.0, E); K.box(40, 0.14, 6, '#7ec86a', 0, 0.02, -1.5, E);
  for (const [x, w, h, c] of [[-7.4, 3.4, 5, '#b9cfe3'], [7.2, 3.6, 6.4, '#c8d9e8'], [-11, 3, 7.5, '#a9c3da'], [11, 3.2, 4.4, '#b9cfe3']]) K.box(w, h, 2, c, x, h / 2, -5, E);
  K.rect(1.5, 12.8, '#25344d', 0, -2.1, 0.06, E, 'bottom'); for (let i = 0; i < 26; i++) K.rect(1.5, 0.03, '#46597a', 0, -1.6 + i * 0.47, 0.065, E);
  const eCar = K.group(0, 0, 0.12, E); K.rect(1.22, 1.06, '#e5402f', 0, 0.53, 0, eCar); K.rect(0.98, 0.82, '#ffe14d', 0, 0.53, 0.01, eCar); const eGlow = K.glow('#ffd84d', 2.6, 0, 0.45, 0.1, eCar), eCab = K.rod(0.035, K.basic({ color: '#e4e8ee' }), E);
  const fog = Array.from({ length: 11 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#f4f6f8', transparent: true, opacity: 0.55, depthWrite: false, fog: false })); s.scale.set(12, 5.5, 1); E.add(s); return s; }), grey = K.studio('#aeb9c4', '#eef1f3', E, { z: -19.5 });
  const plane = K.group(0, 0, 1.6, E); { const m = lib.std({ color: '#7f8f86' }); const b = K.lathe([[0, -1.5], [0.12, -1.4], [0.22, -0.6], [0.26, 0.4], [0.2, 1.0], [0, 1.25]], m, 0, 0, 0, plane); b.rotation.z = -PI / 2; K.box(0.5, 0.06, 3.0, m, 0.2, 0.05, 0, plane); K.box(0.3, 0.05, 1.0, m, -1.25, 0.1, 0, plane); for (const s of [-1, 1]) { K.box(0.34, 0.36, 0.04, m, -1.3, 0.3, s * 0.48, plane); const e = K.cyl(0.13, 0.13, 0.55, m, 0.35, 0, s * 0.75, plane, 14); e.rotation.z = PI / 2; } }
  const props = [-1, 1].map(s => K.box(0.03, 0.8, 0.07, '#39424c', 0.66, 0, s * 0.75, plane));
  const eDuck = wear(makeDuck(ctx)); E.add(eDuck.group); const eDust = K.burst({ n: 40, color: '#e9dcc4', size: 0.34, speed: 5.5, g: 5, up: 0.7, life: 0.95, seed: 21, parent: E });
  const conf = ['#ff4d6d', '#ffd84d', '#2f8dff'].map((c, i) => K.burst({ n: 22, color: c, size: 0.24, speed: 6.5, g: 6, up: 0.8, life: 1.1, seed: 31 + i, parent: E }));
  const count = makeLabel(ctx, { height: 1.9, color: '#ffe14d' }); E.add(count.sprite);
  const tagYear = K.tag('1945', { h: 1.9, color: '#ffe14d', parent: E }), tagFive = K.tag('5 months later', { h: 1.5, color: '#7dffa0', parent: E });

  // =============== H: the hospital ===============
  const Q = K.group(); K.rect(40, 24, '#a9dcf3', 0, 6, -4, Q); K.box(40, 0.2, 9, '#dcebf3', 0, -1.05, -0.5, Q); K.box(40, 2.4, 0.1, '#7cc3e6', 0, 0.3, -3.9, Q);
  K.box(2.6, 2.4, 0.1, '#ffffff', -1.9, 4.6, -3.9, Q); K.box(2.3, 2.1, 0.1, '#e9f8ff', -1.9, 4.6, -3.86, Q); K.ball(0.42, K.basic({ color: '#ffd84d' }), -1.4, 5.1, -3.8, Q);
  K.rbox(5.4, 0.62, 2.3, 0.2, '#ffffff', 0, 1.38, -0.6, Q); K.rbox(3.3, 0.36, 2.4, 0.14, '#ff6f86', 1.35, 1.7, -0.6, Q); for (const x of [-2.4, 2.4]) for (const z of [0.3, -1.5]) K.cyl(0.07, 0.07, 2.0, steel, x, 0.05, z, Q, 12);
  K.rbox(0.18, 2.4, 2.4, 0.08, '#ffffff', -2.8, 1.9, -0.6, Q); K.rbox(1.0, 0.5, 1.7, 0.2, '#e3f1f9', -2.1, 1.95, -0.6, Q);
  const mon = K.group(1.42, 3.75, -1.9, Q); K.cyl(0.06, 0.06, 3.6, steel, 0, -1.8, 0, mon, 12); K.rbox(1.7, 1.25, 0.25, 0.1, '#33404f', 0, 0, 0, mon); K.rect(1.44, 0.98, '#0d2b22', 0, 0, 0.14, mon); const beatD = K.glow('#7dffa0', 0.5, 0, 0, 0.2, mon), beatL = Array.from({ length: 12 }, () => K.rod(0.025, K.basic({ color: '#4dff9d', toneMapped: false }), mon));
  const pat = wear(makeDuck(ctx)); Q.add(pat.group); const wh = lib.std({ color: '#ffffff', roughness: 0.8 }), band = (x, y, r, sx, sy, rz) => { const g = K.group(x, y, 0, pat.group), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.15, 30, 1), wh); m.rotation.z = PI / 2; m.scale.set(sy, 1, sx); m.castShadow = true; g.rotation.z = rz; g.add(m); K.box(0.13, 0.03, 0.012, '#ff4d5e', 0, 0, r * sx + 0.008, g); K.box(0.03, 0.13, 0.012, '#ff4d5e', 0, 0, r * sx + 0.009, g); return g; };
  const bands = [band(0.02, 0.31, 0.33, 1.02, 0.9, 0), (() => { const g = K.group(0.15, 0.51, 0, pat.group); K.cyl(0.215, 0.235, 0.17, wh, 0, 0, 0, g, 28); K.cyl(0.238, 0.238, 0.025, '#9fb4c4', 0, -0.02, 0, g, 28); g.rotation.z = -0.35; return g; })(), band(-0.25, 0.3, 0.265, 1.0, 0.92, 0.1)];
  for (const [x0, x1, z0] of [[-1.95, -1.35, 1.35], [-1.6, -1.0, 1.55]]) { K.rod(0.05, '#c98a4b', Q).between([x0, -0.9, z0], [x1, 1.75, 0.75]); const p = K.rbox(0.42, 0.13, 0.16, 0.06, '#ff8f9f', x1 + 0.02, 1.8, 0.74, Q); p.rotation.z = -0.22; const h = K.rbox(0.3, 0.07, 0.07, 0.03, '#ff8f9f', lerp(x0, x1, 0.6), lerp(-0.9, 1.75, 0.6), lerp(z0, 0.75, 0.6) + 0.08, Q); h.rotation.z = -0.22; }
  const nurse = makeDuck(ctx); Q.add(nurse.group); nurse.group.children.slice(-3).forEach(m => { m.visible = false; }); { const c = K.group(0.2, 0.93, 0, nurse.group); K.rbox(0.24, 0.14, 0.36, 0.04, wh, 0, 0, 0, c); K.box(0.012, 0.1, 0.035, '#ff4d5e', 0.125, 0, 0, c); K.box(0.012, 0.035, 0.1, '#ff4d5e', 0.125, 0, 0, c); }

  // =============== when things happen, and the camera ===============
  const END = tl.duration, tWide = W('hook', 'floors') - 0.12, tLived = W('hook', 'lived') - 0.06, tNo = W('tease', 'wasnt') - 0.05;
  const tHit = W('plane', 'hit') + 0.06, tCut = W('plane', 'cut') - 0.02, tAll6 = tl.end('plane') + 0.05;
  const tBunch = W('cables', 'bunch') - 0.1, tJust = W('cables', 'just') - 0.05, tSnap = W('gov', 'snap') - 0.1, tG = W('gov', 'wheel') - 0.14, tGrab = W('gov', 'grabs') + 0.05, tB = W('gov', 'yanks') - 0.12, tBite = W('gov', 'wedges'), tStop = tl.end('gov') - 0.3;
  const tRope = W('cut', 'cut') + 0.02, tSo = W('cut', 'so') - 0.08, tSquash = W('air', 'got') - 0.1, tCush = W('air', 'cushion'), tPiled = W('pile', 'piled') - 0.15, tSpring = W('pile', 'like') - 0.05;
  const tBand = [W('back', 'back') - 0.05, W('back', 'neck') - 0.05, W('back', 'pelvis') - 0.05], tFive = W('back', 'and', 1) - 0.1, tTop = W('back', 'top') - 0.02;
  const lead = [0, 1, 2, 3].map(i => W('end', ['somebody', 'scared', 'elevators', 'just'][i])), snapAt = [lead[0], lead[2], lead[1], lead[3], END - LEAD - 0.07, END - LEAD];   // the cables that go one by one at the end
  const HK = { pos: [0.1, 3.75, 13.0], look: [0.12, 3.1, -1.2], fov: 36 };
  ctx.shots([
    { at: 0, offset: 0, ...HK, blend: 0.01, push: 0.06 },
    { at: tWide, offset: 0, pos: [0, 6.6, 36], look: [0, 6.2, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'tease', offset: -0.06, pos: [1.6, 0.6, 18], look: [0, -0.4, 0], fov: 34, blend: 0.01, push: 0.1 },
    { at: 'plane', offset: -0.06, pos: [0, 7.6, 33], look: [0, 7.0, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: tHit, offset: 0, pos: [0.3, 5.2, 11.4], look: [0, 4.35, -1.2], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'cables', offset: -0.06, pos: [0.1, 4.1, 13.2], look: [0.05, 3.5, -1.2], fov: 35, blend: 0.01, push: 0.05 },
    { at: tBunch, offset: 0, pos: [0.3, 5.5, 10.6], look: [0, 4.65, -1.2], fov: 34, blend: 0.45, push: 0.05 },
    { at: 'gov', offset: -0.06, pos: [0.1, 4.6, 12.6], look: [0, 3.9, -1.2], fov: 35, blend: 0.01, push: 0.03 },
    { at: tG, offset: 0, pos: [1.2, -0.4, 21], look: [0.3, -0.6, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: tB, offset: 0, pos: [1.6, 0.6, 18], look: [0, -0.4, 0], fov: 34, blend: 0.01, push: 0.12 },
    { at: 'cut', offset: -0.06, pos: [-1.1, 5.4, 9.4], look: [-0.75, 4.55, -0.8], fov: 34, blend: 0.01, push: 0.08 },
    { at: tSo, offset: 0, ...HK, blend: 0.01, push: 0.05 },
    { at: 'air', offset: -0.06, pos: [0.5, 4.9, 16.4], look: [0, 4.1, -1.2], fov: 35, blend: 0.01, push: 0.1 },
    { at: 'pile', offset: -0.06, pos: [0.5, 3.0, 13.4], look: [0, 2.35, -1.2], fov: 35, blend: 0.4, push: 0.06 },
    { at: 'back', offset: -0.06, pos: [0.4, 2.7, 12.8], look: [0, 1.5, -0.6], fov: 34, blend: 0.01, push: 0.08 },
    { at: tFive, offset: 0, pos: [0, 6.6, 36], look: [0, 6.2, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'end', offset: -0.06, pos: [0.1, 4.25, 14.4], look: [0.12, 3.45, -1.2], fov: 36, blend: 0.01, push: 0 },
    { at: W('end', 'scared'), offset: 0, ...HK, blend: Math.max(0.5, END - LEAD - W('end', 'scared')), push: 0 },
  ]);

  const drop = s => (s <= 0 ? 0 : Math.min(30, 5.5 * s * s)), lag = s => 0.5 * clamp01(s);      // how far the car has fallen, and how far the camera lags behind
  return t => {
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.06 ? l.beat : b), 'hook');
    const wide = beat === 'hook' && t >= tWide, tow = beat === 'plane' && t < tHit, rise = beat === 'back' && t >= tFive, down = beat === 'air' || beat === 'pile';
    E.visible = wide || tow || rise; G.visible = beat === 'gov' && t >= tG && t < tB; B.visible = beat === 'tease' || (beat === 'gov' && t >= tB); Q.visible = beat === 'back' && !rise;
    A.visible = !E.visible && !G.visible && !B.visible && !Q.visible; ctx.shake = 0;

    if (A.visible) {
      const hook = beat === 'hook', end = beat === 'end', fallC = beat === 'cut' && t >= tSo, s = hook ? t + LEAD : end ? t - (END - LEAD) : fallC ? t - tSo + 0.7 : 0;
      const tt = hook || end ? s : t; let carY = Y0, cam = Y0, squash = 0, since = () => -1, gs = -1, yb = k => 1.5 + (k % 3) * 0.4;
      if (hook || end) { since = k => (hook ? t + END - snapAt[k] : t - snapAt[k]); carY = HI - drop(s) - 0.05 * [0, 1, 2, 3].filter(k => since(k) > 0).length; cam = HI - 0.2 - drop(s) + lag(s); gs = s; ctx.shake = s > 0 ? 0.05 : 0.03 * Math.exp(-6 * Math.min(...[0, 1, 2, 3].map(k => (since(k) > 0 ? since(k) : 9)))); }
      if (beat === 'plane') { since = k => t - tCut - k * 0.19; ctx.shake = 0.17 * Math.exp(-(t - tHit) * 1.9); carY = Y0 - 0.04 * [0, 1, 2, 3, 4, 5].filter(k => since(k) > 0).length; }
      if (beat === 'gov') { since = k => t - tSnap - k * 0.03; carY = Y0 - 9 * Math.max(0, t - tSnap) ** 2; }
      if (beat === 'cut' && !fallC) { since = () => 9; gs = t - tRope; }
      if (fallC) { since = () => 9; gs = 9; carY = HI - 4 - (5 * (t - tSo) + 4 * (t - tSo) ** 2); cam = carY + 0.4; ctx.shake = 0.06; }
      const base = 0.12 + 0.155 * NR, land = t - tSpring;                                        // where the coils stop the car
      if (down) {
        const a = clamp01((t - S('air')) / (tCush - S('air'))), y1 = lerp(8.5, 4.3, 1 - (1 - a) ** 2.2), b = smooth(S('pile') - 0.06, tSpring, t);
        carY = lerp(y1, base + 0.25, b) + (land > 0 ? 0.42 * Math.sin(land * 9) * Math.exp(-land * 2.4) * -1 : 0); cam = 0.2; since = () => 9; gs = 9; squash = smooth(tSquash - 0.5, tCush, t) * (1 - 0.75 * b);
      }
      A.position.y = -cam; car.position.y = carY; car.rotation.z = beat === 'plane' ? 0.05 * Math.sin((t - tHit) * 16) * Math.exp(-(t - tHit) * 1.5) : 0; sheave.rotation.z = carY; SH.visible = !down && !fallC; SL.visible = down;

      // cables: whole, one that is enough, snapped
      const one = beat === 'cables' ? smooth(tJust, tJust + 0.3, t) : 0, ping = beat === 'cables' ? (t - tBunch) / 0.13 : -9;
      cabs.forEach((c, k) => { cable(c, k, carY, since(k), yb(k)); if (down || fallC) { c.up.visible = false; c.fu.forEach(m => { m.visible = false; }); } c.mat.opacity = k === 2 ? 1 : 1 - 0.9 * one; c.mat.emissiveIntensity = Math.max(k === 2 ? 0.9 * one : 0, ping >= k && ping < k + 1.8 ? 1 : 0); });
      const gx = -1.52, near = beat === 'cut' && !fallC; gRope.visible = gLow.visible = false; govM.emissiveIntensity = near ? 0.45 + 0.35 * K.pulse(t, 10) : 0.2;
      if (gs <= 0) gRope.between([gx, 0, -0.55], [gx, TOP + 2, -0.55]); else { const w = Math.sin(gs * 15) * Math.exp(-gs * 2); gLow.between([gx, Math.max(0, carY - 8), -0.55], [gx + 0.3 * Math.min(1, gs * 5) + 0.2 * w, carY + 4.5, -0.4]); if (!down && !fallC) gRope.between([gx + 0.1 * w, carY + 5.3 + Math.min(1.4, gs * 7), -0.5], [gx, TOP + 2, -0.55]); }
      spark[6].at(near ? gs : -1, gx, carY + 4.9, -0.2);

      // the air under the car, squashed more and more, and squirting out at the sides
      const lowY = beat === 'pile' ? 0.1 : 0.05, gap = Math.max(0.05, carY - 0.25 - lowY), show = down ? (beat === 'pile' ? 1 - smooth(S('pile'), tPiled + 0.3, t) : 1) : 0;
      air.forEach((m, i) => { m.visible = show > 0.02; const h = gap / 9; m.scale.set(1 + 0.02 * Math.sin(t * 6 + i), h * 0.82, 1); m.position.y = lowY + (i + 0.5) * h; airM[i].opacity = lerp(0.2, 0.72, squash) * show; });
      for (let i = 0; i < 18; i++) { const c = (t * 1.5 + i / 18) % 1, on = beat === 'air' ? squash : 0, d = i % 2 ? 1 : -1; if (on < 0.05) puffs.hide(i); else puffs.set(i, d * (1.34 + 0.12 * c), 0.4 + gap * 0.5 + c * 4.2, 0.0 + (i % 3) * 0.1, (1.2 - c) * on); } puffs.done();
      for (let i = 0; i < 8; i++) { const on = beat === 'air' ? smooth(tSquash - 0.1, tSquash + 0.2, t) * (1 - smooth(tCush + 0.1, tCush + 0.4, t)) : 0, c = (t * 1.6 + (i % 2) * 0.5) % 1; if (on < 0.05) ups.hide(i); else ups.set(i, -1.05 + (i % 4) * 0.7, lerp(gap * 0.2, gap * 0.9, c), 0.1, on * Math.sin(PI * c)); } ups.done();
      // the loose cable under the car: it lands, coils up and works like a spring
      const grown = beat === 'pile' ? NR * smooth(S('pile') - 0.05, tSpring - 0.05, t) : 0, dy = beat === 'pile' && land > 0 ? Math.min(0.155, (carY - 0.3) / NR) : 0.155; coils.mesh.visible = hang.visible = beat === 'pile';
      if (beat === 'pile') { for (let i = 0; i < NR; i++) { const k = clamp01(grown - i); if (k <= 0) coils.hide(i); else coils.set(i, coilO[i][0], 0.1 + i * dy + (1 - k) * 0.5, -1.2 + coilO[i][1], 1, PI / 2 + coilO[i][2], coilO[i][2] * 0.6, 0); } coils.done(); const a = grown * PI * 2; if (land < -0.05) hang.between([0.1, carY - 0.2, -1.2], [0.86 * Math.cos(a), 0.12 + grown * dy, -1.2 + 0.86 * Math.sin(a)]); else hang.visible = false; }

      // the duck: floats while the car falls, sits down hard when something stops it
      const fl = hook ? smooth(-0.1, 0.45, s) : end ? smooth(-0.1, 0.45, s) : fallC ? 1 : beat === 'gov' ? smooth(0, 0.4, t - tSnap) : beat === 'air' ? 1 - 0.8 * smooth(tSquash - 0.6, tCush, t) : beat === 'pile' ? 0.2 * (1 - smooth(S('pile'), tSpring, t)) : 0;
      const scare = beat === 'plane' ? 0.35 * Math.abs(Math.sin((t - tHit) * 11)) * Math.exp(-(t - tHit) * 1.6) : end ? [0, 1, 2, 3].reduce((m, k) => Math.max(m, 0.3 * K.hop(snapAt[k], snapAt[k] + 0.3, t)), 0) : beat === 'pile' && land > 0 ? 0.5 * Math.abs(Math.sin(land * 8)) * Math.exp(-land * 2.6) : near ? 0.14 * K.hop(tRope, tRope + 0.25, t) : 0;
      duck.group.position.set(0.02 + (fl > 0 ? 0.08 * Math.sin(tt * 5) * fl : 0), carY + 0.02 + scare + fl * (0.95 + 0.12 * Math.sin(tt * 9)), -0.85); duck.group.rotation.set(0, near ? -2.2 : -0.75, fl * (0.55 + 0.3 * Math.sin(tt * 6 + 0.6))); duck.group.scale.setScalar(1.75);
      for (let i = 0; i < N * 2; i++) { const f = i >> 1, s2 = i % 2 ? 1 : -1, y = PIT + f * F, d = carY + 1 - y, j = Math.exp(-d * d * 0.12); office.set(i, s2 * (SW + 0.92), y + 0.35 * j * Math.abs(Math.sin(tt * 8 + i)), -0.75, 1.05, s2 < 0 ? -0.35 : PI + 0.35, 0); } office.done();

      const fast = hook ? smooth(0.1, 0.6, s) : end ? smooth(0.1, 0.6, s) : fallC ? 1 : beat === 'air' ? 1 - smooth(0.0, 0.9, t - S('air')) : 0;
      for (let i = 0; i < 30; i++) { if (fast < 0.02) { streaks.hide(i); continue; } const y = ((i * 3.7 + tt * 26) % 15 + 15) % 15 - 5; if (down && cam + y < 1.4) { streaks.hide(i); continue; } streaks.set(i, (i % 2 ? 1 : -1) * (1.27 + (i % 4) * 0.08), cam + y, 0.1 + (i % 3) * 0.1, 1, 0, 0, 0, 1.5 * fast, 1); } streaks.done();
      const n = hook ? 75 - Math.round(drop(s) / F) : end && s > 0 ? 75 : fallC ? Math.max(2, Math.round(62 - (62 - 14) * clamp01((t - tSo) / Math.max(0.4, S('air') - 0.06 - tSo)))) : 0; num.set(n ? String(n) : ''); num.sprite.position.set(1.62, carY + 0.72, 0.9);
      debris.mesh.visible = beat === 'plane'; if (debris.mesh.visible) { DB.forEach((q, i) => { const u = t - tHit - q[1] * 1.1, y = 9.5 - 3 * u - 7 * u * u * q[4]; if (u < 0 || y < (Math.abs(q[0]) < 1.25 ? 3.4 : -3)) debris.hide(i); else debris.set(i, q[0], carY + y, -0.5 + 0.6 * q[1], q[2], q[3] + t * 5, q[3] + t * 7, 0); }); debris.done(); }
      tagOne.show(beat === 'cables' ? smooth(tJust + 0.12, tJust + 0.35, t) : 0, 0.05, carY + 6.55, 0.4);
      const tA = W('air', 'air') - 0.06; tagAir.show(beat === 'air' ? smooth(tA, tA + 0.2, t) : 0, 0, Math.max(0.7, gap * 0.45), 0.9);
    }

    if (G.visible) {
      const s = t - tG, sc = tGrab - tG, th = x => 4 * x + 2.6 * x * x, w = 4 + 5.2 * sc, ang = s < sc ? th(s) : th(sc) + w * 0.05 * (1 - Math.exp(-(s - sc) / 0.05)), shift = ang * ropeR; gw.rotation.z = -ang; const out = smooth(0.1, sc - 0.1, s); fly.forEach(q => { q.rotation.z = -0.15 - 0.85 * out; });
      for (let i = 0; i < 18; i++) { const right = i % 2 === 0, y = ((i * 1.5 + (right ? -shift : shift)) % 13.5 + 13.5) % 13.5 - 12.6; if (y > 0.9) knots.hide(i); else knots.set(i, right ? ropeR : -ropeR, y, 0, 1); } knots.done();
      jaw.position.x = lerp(0.75, ropeR - 0.62, smooth(tGrab - 0.06, tGrab + 0.02, t)); gSpark.forEach((b, i) => b.at(t - tGrab - i * 0.09, ropeR, -3.0 + i * 0.3, 0.6)); ctx.shake = t > tGrab && t < tGrab + 0.25 ? 0.09 : 0;
    }

    if (B.visible) {
      const tease = beat === 'tease', s0 = tease ? S('tease') - 0.06 : tB, tY = tB + 0.1, pull = tease ? 0 : smooth(tY, tY + 0.35, t), hot = tease ? 0 : smooth(tBite - 0.35, tBite, t) * (1 - 0.35 * smooth(tStop, tStop + 0.4, t)), tc = tY + 0.35 - s0, Td = Math.max(0.2, tStop - tY - 0.35), s = t - s0;
      const off = tease || s < tc ? 15 * s : 15 * tc + 15 * Td * ((x => x - x * x / 2)(clamp01((s - tc) / Td))); for (let i = 0; i < 12; i++) marks.set(i, 0, ((i * 2.4 + off) % 28.8 + 28.8) % 28.8 - 14, 0, 1); marks.done();
      wed.forEach(q => { q.g.position.set(q.s * 0.15 * (1 - pull), -0.9 * (1 - pull), 0.1); q.mat.emissiveIntensity = 0.9 * hot; }); lever.position.y = -2.75 - 0.9 * (1 - pull); link.forEach(m => { m.position.y = -2.4 - 0.9 * (1 - pull); }); ropeB.between([-3.4, lever.position.y, 0.6], [-3.4, 14, 0.6]);
      const on = !tease && pull > 0.95 && t < tStop; bSpark.forEach((b, i) => { const c = (t * 1.9 + i / 6) % 1; b.at(on ? c * 0.6 : 0, (i % 2 ? 1 : -1) * 0.34, -1.2 + (i % 3) * 1.1, 0.9); }); heat.forEach(h => h.k(0.7 * hot * (0.85 + 0.15 * Math.sin(t * 40)))); ctx.shake = on ? 0.05 : 0;
      tagWedge.show(tease ? 0 : smooth(tBite - 0.1, tBite + 0.15, t), 0.6, -2.9, 1.6); const no = tease ? pop(tNo, t) : 0; noBrake.visible = no > 0.01; noBrake.scale.setScalar(Math.max(0.01, no)); tagBrk.show(tease ? smooth(s0 + 0.12, s0 + 0.35, t) : 0, 0.3, -3.1, 1.6);
    }

    if (E.visible) {
      const k = clamp01((t - tWide - 0.02) / (tLived - tWide - 0.02)), e = 0.18 + 0.82 * k * k * (1.25 - 0.25 * k), r = rise ? smooth(tFive + 0.05, tTop + 0.05, t) : 0, y = wide ? lerp(9.4, -1.9, e) : rise ? lerp(-1.9, 9.4, r) : 9.4, hitD = wide ? t - tLived : -1;
      eCar.position.y = y; eGlow.k(0.5); eCab.visible = !wide; if (!wide) eCab.between([0, y + 1.06, 0.1], [0, 10.7, 0.1]);
      count.set(wide && t <= tLived ? String(Math.round(75 * (1 - e))) : rise ? String(Math.round(75 * r)) : ''); count.sprite.position.set(rise ? 3.7 : 2.7, Math.min(8.2, Math.max(1.0, y + 0.6)), 1.6); ctx.shake = hitD > 0 ? 0.3 * Math.exp(-hitD * 7) : 0;
      grey.visible = tow; fog.forEach((f, i) => { f.visible = tow; f.position.set(((i * 5.3 + t * 0.8) % 26) - 13, 4.5 + (i * 2.9) % 11, i % 3 ? 1.9 : -3.4); f.material.opacity = 0.62; });
      const p = tow ? clamp01((t - S('plane') + 0.06) / (tHit - S('plane') + 0.06)) : 0; plane.visible = tow; plane.position.set(lerp(-5.6, -3.0, p), lerp(12.4, 11.0, p), 2.2); plane.scale.setScalar(1.15); plane.rotation.set(0.25, 0, -0.18); props.forEach(q => { q.rotation.x = t * 41; });
      eDust.at(hitD, 0, 0.3, 1.2); const up = hitD > 0.02 ? pop(tLived + 0.04, t) : rise ? 1 : 0, dy2 = rise ? 0 : 1.4 * K.hop(tLived + 0.02, tLived + 0.5, t); eDuck.group.visible = up > 0.01 && wide; eDuck.group.position.set(-0.3, 0.1 + dy2, 1.6); eDuck.group.scale.setScalar(Math.max(0.01, 2.9 * up)); eDuck.group.rotation.set(0, -0.6, 0.25 * Math.sin(t * 16) * (wide ? 1 : 0));
      conf.forEach((b, i) => b.at(rise ? t - tTop + 0.06 * i - 0.05 : -1, 0, 10.2, 1.4));
      tagYear.show(tow ? smooth(S('plane') - 0.02, S('plane') + 0.25, t) : 0, 0, 1.0, 2.8); tagFive.show(rise ? smooth(tFive, tFive + 0.25, t) : 0, 0, 1.0, 2.8);
    }

    if (Q.visible) {
      const s = t - S('back') + 0.06; pat.group.position.set(-0.55, 1.78 + 0.05 * tBand.reduce((m, a) => m + K.hop(a, a + 0.25, t), 0), -0.5); pat.group.rotation.set(0, -0.35, 0.1 + 0.03 * Math.sin(t * 3)); pat.group.scale.setScalar(2.3);
      bands.forEach((g, i) => { const k = pop(tBand[i], t); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
      nurse.group.position.set(1.25 - 0.15 * smooth(0, 0.6, s), 0.1 * Math.abs(Math.sin(t * 5)) - 0.95, 1.7); nurse.group.rotation.set(0, PI + 0.5, 0); nurse.group.scale.setScalar(1.75);
      const g = [0, 0, 0, 0.05, 0.3, -0.22, 0.1, 0, 0, 0, 0, 0, 0], ph = (t * 1.3) % 1; beatL.forEach((r, i) => { const x = i2 => -0.66 + 0.11 * i2; r.between([x(i), g[i], 0.16], [x(i + 1), g[i + 1], 0.16]); }); beatD.position.set(-0.66 + 1.32 * ph, g[Math.round(ph * 12)], 0.2); beatD.k(0.9);
    }
  };
}
