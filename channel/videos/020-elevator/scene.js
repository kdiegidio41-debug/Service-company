// 020 - How a woman survived a 75-floor elevator fall (1945). Four sets that swap in and out at the origin:
// A: the shaft, cut open (the building slides past so the car can stay in frame), G: the governor wheel,
// B: the wedge brakes gripping the rail, E: 1945, a tall tower in fog with one car falling 75 floors.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word;
  const F = 3.4, N = 13, PIT = 2.6, TOP = PIT + N * F + 1.6;      // floor i lands at PIT + i * F
  const CX = -0.45, WX = 1.45, Y0 = PIT + 6 * F, SUM = 2 * Y0 + 0.1;  // car height + counterweight height never changes
  const steel = lib.std({ color: '#aeb7c2', roughness: 0.4 }), dark = lib.std({ color: '#2f3742', roughness: 0.6 });

  // =============== A: the shaft ===============
  const A = K.group();
  K.studio('#7fb9e6', '#d6ecf9', scene, { z: -30 });
  const H = TOP + 6;
  K.box(5.4, H, 0.2, lib.std({ color: '#33446a', roughness: 0.95 }), 0, H / 2 - 0.5, -2.75, A, false);
  const PAL = ['#f3d9b1', '#bfe0d2', '#f2c1b5', '#c9d4f0', '#e9e0a6', '#d8c4e8'];
  const slabMat = lib.std({ color: '#cdc6b8' }), cut = lib.std({ color: '#b9b2a4' });
  for (const s of [-1, 1]) K.box(0.5, H, 2.8, cut, s * 2.55, H / 2 - 0.5, -1.4, A);
  K.box(16, 7, 3, lib.std({ color: '#8d877b' }), 0, -3.5, -1.4, A);
  for (let i = 0; i <= N; i++) {
    const y = PIT + i * F;
    for (const s of [-1, 1]) {
      K.box(6, 0.32, 2.8, slabMat, s * 5.8, y - 0.16, -1.4, A);
      if (i === N) continue;
      K.box(6, F, 0.1, PAL[(i * 2 + (s > 0 ? 3 : 0)) % 6], s * 5.8, y + F / 2, -2.75, A);
      K.box(1.5, 1.4, 0.08, '#8fd0f7', s * 4.6, y + 1.85, -2.68, A); K.box(0.08, 1.4, 0.1, '#ffffff', s * 4.6, y + 1.85, -2.66, A);
    }
    K.box(5.0, 0.16, 0.12, '#6c7fa6', 0, y - 0.1, -2.62, A);
    if (i === N) continue;
    for (const s of [-1, 1]) K.box(0.86, 2.35, 0.08, s < 0 ? '#50628a' : '#485a80', CX + s * 0.44, y + 1.18, -2.62, A);
    K.plate(0.62, 0.5, 1.62, y + 2.3, -2.6, A, (g, w, h) => { g.fillStyle = '#22304a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd84d'; g.font = `700 ${h * 0.8}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), w / 2, h / 2 + 4); });
  }
  const rail = (x, w = 0.12) => K.box(w, H, 0.2, steel, x, H / 2, -1.2, A);
  rail(-1.78); rail(0.86); rail(1.02, 0.07); rail(1.88, 0.07);
  // the sheave: the big wheel at the top that the cables ride over
  const sheave = K.group(0.5, TOP + 0.6, -1.2, A);
  { const m = K.cyl(0.95, 0.95, 0.9, '#e0812a', 0, 0, 0, sheave, 40); m.rotation.x = Math.PI / 2; const c = K.cyl(0.3, 0.3, 1.0, dark, 0, 0, 0, sheave); c.rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const h = K.cyl(0.14, 0.14, 0.94, '#8a4a12', Math.cos(i * 1.257) * 0.6, Math.sin(i * 1.257) * 0.6, 0.01, sheave, 14); h.rotation.x = Math.PI / 2; } }

  // the car
  const car = K.group(CX, 0, 0, A), trim = lib.std({ color: '#ffb52e', roughness: 0.5 });
  K.box(2.36, 0.2, 2.1, '#4d5763', 0, -0.1, -1.2, car); K.box(2.36, 0.2, 2.1, '#4d5763', 0, 2.8, -1.2, car);
  K.box(2.2, 2.7, 0.08, '#e6bd7c', 0, 1.35, -2.2, car); for (const x of [-0.55, 0.55]) K.box(0.05, 2.6, 0.03, '#c99a55', x, 1.35, -2.14, car);
  for (const s of [-1, 1]) { K.box(0.08, 2.7, 2.1, '#d6dde5', s * 1.12, 1.35, -1.2, car); K.box(0.13, 3.0, 0.13, trim, s * 1.14, 1.35, -0.12, car); }
  K.box(2.4, 0.16, 0.13, trim, 0, 2.82, -0.12, car); K.box(2.4, 0.16, 0.13, trim, 0, -0.1, -0.12, car);
  { const h = K.cyl(0.04, 0.04, 2.0, steel, 0, 1.0, -2.05, car, 8); h.rotation.z = Math.PI / 2; }
  const lampMat = K.basic({ color: '#fff6d8', toneMapped: false }); K.box(1.5, 0.05, 0.9, lampMat, 0, 2.68, -1.2, car, false);
  K.glow('#ffe6a8', 3.6, 0, 1.7, -0.4, car).k(0.22);
  K.box(2.5, 0.26, 0.5, '#7b8694', 0, 3.12, -1.2, car); for (const s of [-1, 1]) K.box(0.16, 0.4, 0.4, '#7b8694', s * 1.1, 2.98, -1.2, car);
  K.box(1.15, 0.16, 0.6, dark, 0, 3.32, -1.2, car);
  const HITCH = 3.4;
  K.box(0.5, 0.14, 0.2, '#ff7a3c', -1.32, 3.1, -0.75, car);

  // the counterweight: a frame full of slabs
  const cw = K.group(WX, 0, -1.2, A);
  K.box(0.84, 0.18, 1.1, dark, 0, 0, 0, cw); K.box(0.84, 0.18, 1.1, dark, 0, 3.1, 0, cw);
  for (const s of [-1, 1]) K.box(0.08, 3.1, 1.1, dark, s * 0.4, 1.55, 0, cw);
  for (let i = 0; i < 8; i++) K.box(0.7, 0.33, 1.0, i % 2 ? '#77818e' : '#5b6470', 0, 0.28 + i * 0.35, 0, cw);

  // six cables, each can be whole, ghosted or snapped
  const fray = lib.std({ color: '#ff8a3c', emissive: '#ff6a1c', emissiveIntensity: 0.8 });
  const cabs = Array.from({ length: 6 }, (_, k) => {
    const mat = lib.std({ color: '#f4f7fb', roughness: 0.35, transparent: true, emissive: '#ffd84d', emissiveIntensity: 0 }), x = (k - 2.5) * 0.17;
    return { x, mat, side: k % 2 ? 1 : -1, main: K.rod(0.045, mat, A), low: K.rod(0.045, mat, A), up: K.rod(0.045, mat, A), cwr: K.rod(0.035, mat, A), fr: [0, 1, 2, 3].map(() => K.rod(0.024, fray, A)), fu: [0, 1, 2, 3].map(() => K.rod(0.024, fray, A)) };
  });
  const govMat = lib.std({ color: '#ff7a3c', roughness: 0.5, emissive: '#ff5a1c', emissiveIntensity: 0.15 });
  const gRope = K.rod(0.03, govMat, A), gLow = K.rod(0.03, govMat, A);
  const snapB = Array.from({ length: 6 }, (_, k) => K.burst({ n: 26, color: '#ffe27a', size: 0.05, speed: 4.5, life: 0.55, seed: 40 + k, parent: A }));
  const setCable = (c, k, carY, cwY, since, yB) => {
    const x = CX + c.x, z = -1.2, y1 = carY + HITCH, broken = since > 0, xs = WX + c.x * 0.5;
    c.main.visible = c.low.visible = c.up.visible = false; c.fr.concat(c.fu).forEach(m => { m.visible = false; });
    c.cwr.between([xs, cwY + 3.15, z], [xs, TOP + 0.6, z]); snapB[k].at(since, x, y1 + yB, z + 0.4);
    if (!broken) { c.main.between([x, y1, z], [x, TOP + 0.6, z]); return; }
    const w = Math.sin(since * 17) * Math.exp(-since * 2.2), out = c.side * (0.28 + 0.1 * k * 0.4) * Math.min(1, since * 6);
    const lo = [x + out + 0.3 * w, y1 + yB * 0.82, z + 0.25], hi = [x - out * 0.7 - 0.25 * w, y1 + yB + 0.55 + Math.min(1.1, since * 7), z + 0.2];
    c.low.between([x, y1, z], lo); c.up.between(hi, [x, Math.min(TOP + 0.6, hi[1] + 9), z]);
    c.fr.forEach((m, j) => m.between(lo, [lo[0] + (j - 1.5) * 0.15 + out * 0.2, lo[1] + 0.26, lo[2]]));
    c.fu.forEach((m, j) => m.between(hi, [hi[0] + (j - 1.5) * 0.14, hi[1] - 0.26, hi[2]]));
  };
  // pit buffer: a fat spring on an oil piston
  const buf = K.group(CX, 0, -1.2, A);
  K.cyl(0.85, 0.95, 0.3, '#3d4652', 0, 0.15, 0, buf); K.cyl(0.3, 0.3, 1.0, '#d9482f', 0, 0.7, 0, buf);
  const pst = K.cyl(0.19, 0.19, 1, steel, 0, 1.2, 0, buf);
  const hel = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 12; hel.push([Math.cos(a) * 0.62, i / 120, Math.sin(a) * 0.62]); }
  const spr = K.group(0, 0.32, 0, buf); K.tube(hel, 0.1, '#ffb52e', spr, { segs: 260, radial: 8 });
  const cap = K.cyl(0.8, 0.8, 0.16, '#3d4652', 0, 2, 0, buf);
  // the air under the falling car: soft blue layers that get squashed, and puffs that squirt out at the sides
  const airMat = Array.from({ length: 9 }, () => K.basic({ color: '#6fd3ff', transparent: true, opacity: 0.4, depthWrite: false }));
  const air = airMat.map(m => K.box(2.7, 1, 1.9, m, CX, 0, -1.2, A, false));
  const puffs = instanced(ctx, new THREE.SphereGeometry(0.13, 12, 10), K.basic({ color: '#dff5ff', transparent: true, opacity: 0.85 }), 18); A.add(puffs.mesh);
  const up = instanced(ctx, new THREE.ConeGeometry(0.17, 0.42, 14), K.basic({ color: '#ffffff', toneMapped: false }), 8); A.add(up.mesh);
  const cupMat = lib.std({ color: '#ffc52e', roughness: 0.3, metalness: 0.5, emissive: '#ff9a00', emissiveIntensity: 0.25 });
  const cup = K.group(CX + 0.62, 0, 0.35, A);
  K.lathe([[0, 0], [0.3, 0], [0.3, 0.1], [0.08, 0.2], [0.07, 0.42], [0.26, 0.56], [0.36, 0.98], [0.32, 0.98], [0.22, 0.6], [0, 0.54]], cupMat, 0, 0, 0, cup);
  for (const q of [-1, 1]) { const h = K.add(new THREE.TorusGeometry(0.15, 0.035, 10, 24), cupMat, q * 0.38, 0.78, 0, cup); h.castShadow = false; }
  const cupGlow = K.glow('#ffd84d', 2.6, CX + 0.62, 0, 0.1, A);
  const streaks = instanced(ctx, new THREE.BoxGeometry(0.035, 1, 0.035), K.basic({ color: '#ffffff', transparent: true, opacity: 0.55 }), 30); A.add(streaks.mesh);
  const duck = makeDuck(ctx); A.add(duck.group);

  // =============== G: the governor ===============
  const G = K.group();
  K.rect(40, 40, '#35507d', 0, 0, -4, G); for (let i = -4; i < 5; i++) K.box(0.12, 40, 0.1, '#2c456f', i * 2.4, 0, -3.9, G);
  const gw = K.group(0, 1.0, 0, G), or = lib.std({ color: '#ff9a2e', roughness: 0.5 });
  { const r = K.cyl(2.1, 2.1, 0.5, '#d97a1c', 0, 0, 0, gw, 48); r.rotation.x = Math.PI / 2; for (const z of [-0.3, 0.3]) { const q = K.add(new THREE.TorusGeometry(2.22, 0.12, 12, 60), or, 0, 0, z, gw); q.castShadow = true; } }
  for (let i = 0; i < 5; i++) { const h = K.cyl(0.36, 0.36, 0.56, '#7c430c', Math.cos(i * 1.257) * 1.35, Math.sin(i * 1.257) * 1.35, 0, gw, 24); h.rotation.x = Math.PI / 2; }
  { const h = K.cyl(0.4, 0.4, 0.9, steel, 0, 0, 0.1, gw); h.rotation.x = Math.PI / 2; }
  // fly weights: two arms that swing out as the wheel spins faster
  const fly = [0, 1].map(i => { const p = K.group(0, 0, 0.5, gw); p.rotation.z = i * Math.PI; const q = K.group(0.55, 0.0, 0, p); K.rbox(0.34, 1.7, 0.24, 0.1, '#e23b3b', 0, 0.7, 0, q); K.ball(0.36, '#ff5a4d', 0, 1.6, 0, q); return q; });
  const ropeR = 2.12, rope = lib.std({ color: '#e9edf2', roughness: 0.5 });
  { const arc = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * i / 30; arc.push([Math.cos(a) * ropeR, 1 + Math.sin(a) * ropeR, 0]); } K.tube([[ropeR, -12, 0], [ropeR, -4, 0], ...arc, [-ropeR, -4, 0], [-ropeR, -12, 0]], 0.1, rope, G, { segs: 200, tension: 0.1 }); }
  const knots = instanced(ctx, new THREE.CylinderGeometry(0.135, 0.135, 0.22, 10), lib.std({ color: '#ff5a3c' }), 18); G.add(knots.mesh);
  K.rbox(1.0, 1.5, 0.9, 0.08, '#48536a', ropeR + 0.72, -3.3, 0, G); const jaw = K.rbox(1.0, 1.3, 0.9, 0.08, '#e23b3b', 0, -3.3, 0, G); K.box(0.9, 0.24, 0.3, dark, 0.2, -3.3, 0, G);
  for (let i = 0; i < 5; i++) K.box(0.1, 0.1, 0.92, '#222831', ropeR + 0.24, -3.8 + i * 0.25, 0, G);
  const gSpark = [0, 1, 2].map(i => K.burst({ n: 24, color: '#ffe27a', size: 0.07, speed: 5, life: 0.5, seed: 60 + i, parent: G }));
  const tagGov = K.tag('governor', { h: 0.95, color: '#ffe14d', parent: G }), tagFast = K.tag('too fast!', { h: 0.95, color: '#ff7a6b', parent: G });

  // =============== B: the wedge brakes ===============
  const B = K.group();
  K.rect(40, 40, '#3c5380', 0, 0, -5, B); for (let i = -8; i < 9; i++) K.box(40, 0.1, 0.1, '#334870', 0, i * 2.2, -4.9, B);
  const railM = K.box(0.56, 40, 1.0, steel, 0, 0, 0, B); railM.castShadow = false;
  const marks = instanced(ctx, new THREE.BoxGeometry(0.58, 0.3, 1.04), lib.std({ color: '#6d7783' }), 12); B.add(marks.mesh);
  const solid = (pts, d, c, parent) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return K.add(g, c, 0, 0, 0, parent); };
  const wed = [-1, 1].map(s => {
    const f = p => p.map(([x, y]) => [x * s, y]); const ord = p => (s < 0 ? p.slice().reverse() : p);
    solid(ord(f([[1.72, -2.1], [3.3, -2.1], [3.3, 2.1], [1.02, 2.1]])), 1.7, '#ffb52e', B);
    const g = K.group(0, 0, 0, B), mat = lib.std({ color: '#e2412f', roughness: 0.5, emissive: '#ff6a1c', emissiveIntensity: 0 });
    solid(ord(f([[0.33, -2.0], [1.62, -2.0], [1.0, 1.75], [0.33, 1.75]])), 1.5, mat, g);
    for (let i = 0; i < 7; i++) K.box(0.08, 0.16, 1.5, '#8c1f14', s * 0.33, -1.6 + i * 0.5, 0.02, g);
    return { g, s, mat };
  });
  K.box(9, 0.7, 2.0, '#4d5763', 0, 2.85, 0, B); K.box(9, 0.14, 2.05, trim, 0, 3.25, 0, B);
  const lever = K.group(-3.9, -2.6, 0.6, B); K.box(7.8, 0.26, 0.3, '#8c98a6', 3.9, 0, 0, lever);
  const link = [-1, 1].map(s => K.box(0.18, 0.9, 0.2, '#8c98a6', s * 0.95, -2.3, 0.5, B)); const ropeB = K.rod(0.1, govMat, B);
  const bSpark = Array.from({ length: 6 }, (_, i) => K.burst({ n: 30, color: i % 2 ? '#ffd45a' : '#fff3c0', size: 0.075, speed: 7, life: 0.6, up: 0.9, seed: 80 + i, parent: B }));
  const heat = [-1, 1].map(s => K.glow('#ff8a2a', 3.4, s * 0.36, 0.2, 1.0, B)), tagWedge = K.tag('wedges', { h: 0.95, color: '#ffe14d', parent: B });
  const noBrake = K.cross(3.6, 0, -0.2, 2.4, B), tagBrk = K.tag('brakes', { h: 0.95, parent: B });

  // =============== E: 1945 ===============
  const E = K.group();
  K.studio('#8f99a6', '#e6e3da', E, { z: -20 });
  const stone = K.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9c9a8'; g.fillRect(0, 0, w, h); for (let x = 12; x < w; x += 32) { g.fillStyle = '#a3957b'; g.fillRect(x, 0, 14, h); g.fillStyle = '#6f6a62'; for (let y = 4; y < h; y += 16) g.fillRect(x + 2, y, 10, 9); } }, true);
  const tower = (w, h, d, y) => { const t = stone.clone(); t.repeat.set(w / 2, h / 2); t.needsUpdate = true; return K.box(w, h, d, lib.std({ map: t, roughness: 0.9 }), 0, y + h / 2, -d / 2, E); };
  tower(7.4, 1.8, 3.4, 0); tower(5.8, 1.5, 3.0, 1.8); tower(4.4, 8.0, 2.6, 3.3); tower(3.4, 1.0, 2.2, 11.3); tower(2.5, 0.7, 1.8, 12.3);
  K.cyl(0.42, 0.62, 1.7, '#cfd3d6', 0, 13.8, -0.9, E); K.cyl(0.03, 0.1, 1.8, '#9aa1a8', 0, 15.4, -0.9, E, 8);
  K.box(60, 14, 3, '#6b5540', 0, -7, -2.0, E); K.box(40, 0.12, 6, '#77787c', 0, 0.02, -1.5, E);
  for (const [x, w, h] of [[-7.4, 3.4, 5], [7.2, 3.6, 6.4], [-11, 3, 7.5], [11, 3.2, 4.4]]) K.box(w, h, 2, '#b4b2ae', x, h / 2, -5, E);
  K.rect(1.3, 12.6, '#232a36', 0, -1.9, 0.06, E, 'bottom'); for (let i = 0; i < 26; i++) K.rect(1.3, 0.03, '#3b4557', 0, -1.6 + i * 0.47, 0.065, E);
  const eCar = K.group(0, 0, 0.12, E); K.rect(0.96, 0.86, '#ffd84d', 0, 0.43, 0, eCar); K.rect(0.74, 0.62, '#fff4c4', 0, 0.43, 0.01, eCar); const eGlow = K.glow('#ffd84d', 2.6, 0, 0.45, 0.1, eCar);
  const eCab = [-0.22, 0, 0.22].map(() => K.rod(0.025, K.basic({ color: '#e4e8ee' }), E));
  const fog = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#f2f1ec', transparent: true, opacity: 0.55, depthWrite: false, fog: false })); s.scale.set(11, 5, 1); E.add(s); return s; });
  const count = makeLabel(ctx, { height: 1.7, color: '#ffe14d' }); E.add(count.sprite);
  const tagYear = K.tag('1945', { h: 1.9, color: '#ffe14d', parent: E }), tagLived = K.tag('she lived!', { h: 1.35, color: '#7dffa0', parent: E });
  // a warm film tint for the 1945 shots
  scene.add(ctx.camera); const tint = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), K.basic({ color: '#c08a3a', transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, fog: false })); tint.position.z = -1; tint.renderOrder = 9; ctx.camera.add(tint);

  const tagOne = K.tag('1 is enough', { h: 0.66, color: '#7dffa0', parent: A });
  const tagAir = K.tag('air', { h: 0.95, color: '#9fe6ff', parent: A }), tagRec = K.tag('still the record', { h: 0.5, color: '#ffe14d', parent: A });

  // =============== timing and camera ===============
  const tWide = W('hook', 'fell') - 0.12, tLived = W('hook', 'lived') - 0.05, tNo = W('tease', 'wasnt') - 0.05;
  const tAlone = W('cables', 'each') - 0.1, tAll = W('gov', 'snap') - 0.08, tG = W('gov', 'a') - 0.08;
  const tGrab = W('gov', 'grabs'), tYank = W('wedge', 'yanks'), tBite = W('wedge', 'rails'), tStop = tl.end('wedge') - 0.45;
  const tCut = W('story', 'cut') - 0.15, tSafe = W('story', 'even') + 0.35;
  const tPit = W('air', 'all') - 0.1, tSoft = W('air', 'giant') + 0.15, tCup = W('end', 'she') - 0.05, tLoop = tl.duration - 0.36;
  const HI = TOP - 8.6, REST = 1.25;
  const hook = { pos: [0.0, 4.0, 14.6], look: [-0.15, 3.35, -1.2], fov: 36 };
  ctx.shots([
    { at: 0, offset: 0, ...hook, blend: 0.01, push: 0.05 },
    { at: tWide, offset: 0, pos: [0, 6.2, 38], look: [0, 5.75, 0], fov: 34, blend: 0.01, push: 0.03 },
    { at: 'tease', pos: [1.6, 0.6, 18], look: [0, -0.4, 0], fov: 34, blend: 0.01, push: 0.1 },
    { at: 'cables', pos: [0.3, 5.6, 10.5], look: [-0.4, 4.25, -1.2], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'gov', pos: [0.2, 4.9, 12.6], look: [-0.3, 4.1, -1.2], fov: 35, blend: 0.3, push: 0 },
    { at: tG, offset: 0, pos: [1.2, -0.4, 21], look: [0.3, -0.6, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'wedge', pos: [1.6, 0.6, 18], look: [0, -0.4, 0], fov: 34, blend: 0.01, push: 0.12 },
    { at: 'story', pos: [0, 7.6, 33], look: [0, 7.0, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: tCut, offset: 0, pos: [0.3, 5.6, 11], look: [-0.5, 4.2, -1.2], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'air', ...hook, blend: 0.01, push: 0 },
    { at: tPit, offset: 0, pos: [0.6, 3.5, 14.5], look: [-0.2, 2.7, -1.2], fov: 35, blend: 0.01, push: 0.06 },
    { at: 'end', pos: [0.3, 3.3, 12.8], look: [-0.25, 2.75, -1.2], fov: 35, blend: 0.6, push: 0.04 },
    { at: tLoop, offset: 0, ...hook, blend: 0.01, push: 0 },
  ]);

  return t => {
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook');
    const old = beat === 'story' && t >= tCut;                  // the 1945 close-up reuses the shaft
    const wide = beat === 'hook' && t >= tWide, pit = beat === 'air' && t >= tPit, loop = t >= tLoop;
    E.visible = wide || (beat === 'story' && !old); G.visible = beat === 'gov' && t >= tG; B.visible = beat === 'tease' || beat === 'wedge';
    A.visible = !E.visible && !G.visible && !B.visible;
    tint.visible = E.visible || old; ctx.shake = 0;

    if (A.visible) {
      let carY = Y0, cam = Y0, all = -1, squash = 0;
      if (beat === 'hook') { const s = t + 0.06; all = s; carY = HI - Math.min(30, 5.5 * s * s); cam = carY + 0.5 * Math.min(1, s); ctx.shake = 0.05; }
      if (loop) { carY = HI; cam = HI; }
      if (beat === 'gov') { const s = Math.max(0, t - tAll); all = t - tAll; carY = Y0 - 9 * s * s; }
      if (old) all = t - W('story', 'every') + 0.05;
      if (beat === 'air' && !pit) { const s = t - tl.start('air') + 0.2; all = 1 + s; carY = HI - 4 * s - 5.5 * s * s; cam = carY + 0.5; ctx.shake = 0.05; }
      if (pit || (beat === 'end' && !loop)) {
        const k = clamp01((t - tPit) / (tSoft - tPit)), b = Math.max(0, t - tSoft);
        carY = lerp(9.4, REST, 1 - (1 - k) ** 2.3) + 0.14 * Math.sin(b * 8) * Math.exp(-b * 2.6); cam = 0.2; all = 9;
        squash = clamp01((3.4 - carY) / 2.0);
      }
      A.position.y = -cam;
      const cwY = SUM - carY, down = pit || (beat === 'end' && !loop);
      car.position.y = carY; cw.position.y = cwY; cw.visible = !down; sheave.rotation.z = (carY - Y0) / 0.95; buf.visible = !down;
      const ghost = beat === 'cables' ? smooth(tAlone, tAlone + 0.35, t) * (1 - smooth(tl.end('cables') - 0.35, tl.end('cables') - 0.2, t)) : 0;
      const ping = beat === 'cables' ? (t - W('cables', 'several') + 0.1) / 0.13 : -9;
      cabs.forEach((c, k) => {
        const since = all > -0.5 ? (down ? 9 : all - k * (old ? 0.13 : beat === 'hook' ? 0.004 : 0.03)) : -1;
        setCable(c, k, carY, cwY, since, 1.6 + (k % 3) * 0.35);
        if (down || (beat === 'air')) { c.up.visible = false; c.fu.forEach(m => { m.visible = false; }); }
        c.mat.opacity = k === 2 ? 1 : 1 - 0.88 * ghost; c.mat.emissiveIntensity = Math.max(k === 2 ? 0.8 * ghost : 0, ping >= k && ping < k + 1.6 ? 0.9 : 0);
        c.cwr.visible = !(beat === 'hook' || beat === 'air' || down) || loop;
      });
      const cutR = beat === 'hook' || beat === 'air' || down, gB = old ? t - tSafe : cutR ? 1.5 : -1, gx = -1.96;
      gRope.between([gx, gB > 0 ? carY + 5.4 + Math.min(1.4, gB * 7) : -0.2, -0.75], [gx + (gB > 0 ? 0.15 * Math.sin(gB * 15) * Math.exp(-gB * 2) : 0), TOP + 2, -0.75]);
      gLow.visible = gB > 0; if (gB > 0) gLow.between([gx, 0, -0.75], [gx + 0.35 * Math.min(1, gB * 5), carY + 4.6, -0.6]);
      if (down) gRope.visible = false;
      govMat.emissiveIntensity = old ? 0.5 + 0.4 * K.pulse(t, 9) : 0.15; snapB[5].mesh.visible = false; if (old && gB > 0) snapB[5].at(gB, gx, carY + 5.0, -0.5);
      // the air under the car: thick and thin at first, then squashed and bright
      const gap = carY - 0.34;
      air.forEach((m, i) => { m.visible = down; const h = gap / 9; m.scale.set(1 + 0.03 * Math.sin(t * 6 + i), h * 0.8, 1); m.position.y = 0.05 + (i + 0.5) * h; airMat[i].opacity = lerp(0.14, 0.62, squash); });
      for (let i = 0; i < 18; i++) {
        const c = (t * 1.5 + i / 18) % 1, on = pit ? squash * (1 - smooth(tSoft + 0.2, tSoft + 0.7, t)) : 0, d = i % 2 ? 1 : -1;
        if (on < 0.05) puffs.hide(i); else puffs.set(i, CX + d * (1.3 + 0.28 * c), 0.35 + gap * 0.4 + c * 3.0, 0.05 + (i % 3) * 0.15, (1.2 - c) * on);
      }
      puffs.done();
      for (let i = 0; i < 8; i++) {
        const on = pit ? smooth(tPit + 0.25, tPit + 0.5, t) * (1 - smooth(tSoft - 0.35, tSoft - 0.1, t)) : 0, c = (t * 1.7 + (i % 2) * 0.5) % 1;
        if (on < 0.05) up.hide(i); else up.set(i, CX - 0.93 + (i % 4) * 0.62, lerp(gap * 0.25, gap * 0.92, c), 0.1, on * Math.sin(Math.PI * c));
      }
      up.done();
      // the duck: floats while the car falls, settles when the air catches it, hops for the trophy
      duck.group.visible = !old;
      const fl = beat === 'hook' ? smooth(0.0, 0.55, all) : beat === 'air' ? 1 - 0.999 * smooth(0.45, 1, clamp01((t - tPit) / (tSoft - tPit))) : beat === 'gov' ? smooth(0, 0.5, all) : 0;
      const win = beat === 'end' && !loop ? smooth(tCup, tCup + 0.25, t) : 0, hop = win * 0.35 * Math.abs(Math.sin((t - tCup) * 7)) * Math.max(0, 1 - (t - tCup) / 1.4);
      duck.group.position.set(CX - 0.1 - 0.42 * win, carY + 0.02 + hop + fl * (1.15 + 0.12 * Math.sin(t * 9)), -0.95);
      duck.group.rotation.set(0, -1.0 + 0.25 * win, fl * (0.5 + 0.35 * Math.sin(t * 6)));
      duck.group.scale.setScalar(1.35);
      cup.visible = cupGlow.visible = win > 0.01; cup.position.set(CX + 0.62, carY + 0.02, -0.4); cup.scale.setScalar(Math.max(0.01, 1.25 * (win + 0.25 * Math.sin(Math.PI * win)))); cup.rotation.y = t * 1.6; cupGlow.position.set(CX + 0.62, carY + 0.75, -0.6); cupGlow.k(0.55 * win);
      const top = 2.0; spr.scale.y = top - 0.36; pst.scale.y = Math.max(0.05, top - 1.1); pst.position.y = (1.1 + top) / 2; cap.position.y = top;
      const fast = beat === 'hook' ? smooth(0.0, 0.5, all) : beat === 'air' ? (pit ? 1 - smooth(0.15, 0.7, (t - tPit) / (tSoft - tPit)) : 1) : 0;
      for (let i = 0; i < 30; i++) {
        if (fast < 0.02) { streaks.hide(i); continue; }
        const y = ((i * 3.7 + t * 26) % 15 + 15) % 15 - 5;
        streaks.set(i, (i % 2 ? 1 : -1) * (1.95 - (i % 5) * 0.06) + (i % 2 ? 0.1 : 0), cam + y, 0.1 + (i % 3) * 0.2, 1, 0, 0, 0, 1.6 * fast, 1);
      }
      streaks.done();
      tagOne.show(beat === 'cables' ? K.fade(tAlone + 0.2, tAlone + 0.45, tl.end('cables') - 0.4, tl.end('cables') - 0.2, t) : 0, 0.0, carY + 6.6, 0.4);
      const tA = W('air', 'air') - 0.06; tagAir.show(pit ? K.fade(tA, tA + 0.2, tSoft + 0.1, tSoft + 0.35, t) : 0, CX, Math.max(0.55, gap * 0.45), 0.9);
      tagRec.show(beat === 'end' && !loop ? smooth(W('end', 'still') - 0.05, W('end', 'still') + 0.2, t) : 0, CX + 0.25, 5.45, 0.6);
    }

    if (G.visible) {
      const s0 = tG, s = t - s0, sc = tGrab - s0, th = x => 4 * x + 2.6 * x * x, w = 4 + 5.2 * sc;
      const ang = s < sc ? th(s) : th(sc) + w * 0.05 * (1 - Math.exp(-(s - sc) / 0.05));
      gw.rotation.z = -ang; const out = smooth(0.4, sc - 0.2, s); fly.forEach(q => { q.rotation.z = -0.15 - 0.85 * out; });
      const shift = ang * ropeR;
      for (let i = 0; i < 18; i++) { const right = i % 2 === 0, y = ((i * 1.5 + (right ? -shift : shift)) % 13.5 + 13.5) % 13.5 - 12.6; if (y > 0.9) knots.hide(i); else knots.set(i, right ? ropeR : -ropeR, y, 0, 1); } knots.done();
      const grab = smooth(tGrab - 0.06, tGrab + 0.02, t); jaw.position.x = lerp(0.75, ropeR - 0.6, grab);
      gSpark.forEach((b, i) => b.at(t - tGrab - i * 0.09, ropeR, -3.0 + i * 0.3, 0.6)); ctx.shake = t > tGrab && t < tGrab + 0.25 ? 0.09 : 0;
      tagGov.show(K.fade(W('gov', 'governor') - 0.1, W('gov', 'governor') + 0.15, W('gov', 'too') - 0.3, W('gov', 'too') - 0.1, t), 0, -2.1, 1.2);
      tagFast.show(smooth(W('gov', 'too') - 0.05, W('gov', 'too') + 0.15, t), 0, -2.1, 1.2);
    }

    if (B.visible) {
      const tease = beat === 'tease', s0 = tl.start(beat) - 0.2, pull = tease ? 0 : smooth(tYank - 0.05, tYank + 0.4, t), hot = tease ? 0 : smooth(tBite - 0.5, tBite, t) * (1 - 0.35 * smooth(tStop, tStop + 0.4, t));
      const v0 = 15, tc = tYank + 0.4 - s0, Td = tStop - tYank - 0.4, s = t - s0;
      const off = tease || s < tc ? v0 * s : v0 * tc + v0 * Td * ((x => x - x * x / 2)(clamp01((s - tc) / Td)));
      for (let i = 0; i < 12; i++) marks.set(i, 0, ((i * 2.4 + off) % 28.8 + 28.8) % 28.8 - 14, 0, 1); marks.done();
      wed.forEach(q => { q.g.position.set(q.s * 0.15 * (1 - pull), -0.9 * (1 - pull), 0.1); q.mat.emissiveIntensity = 0.9 * hot; });
      lever.rotation.z = 0; lever.position.y = -2.75 - 0.9 * (1 - pull); link.forEach(m => { m.position.y = -2.4 - 0.9 * (1 - pull); }); ropeB.between([-3.4, lever.position.y, 0.6], [-3.4, 14, 0.6]);
      const on = !tease && pull > 0.95 && t < tStop; bSpark.forEach((b, i) => { const c = (t * 1.9 + i / 6) % 1; b.at(on ? c * 0.6 : 0, (i % 2 ? 1 : -1) * 0.34, -1.2 + (i % 3) * 1.1, 0.9); });
      heat.forEach(h => h.k(0.8 * hot * (0.85 + 0.15 * Math.sin(t * 40)))); ctx.shake = on ? 0.05 : 0;
      tagWedge.show(tease ? 0 : smooth(W('wedge', 'wedges') - 0.1, W('wedge', 'wedges') + 0.15, t), 0.6, -2.6, 1.4);
      const no = tease ? smooth(tNo, tNo + 0.16, t) : 0; noBrake.visible = no > 0.01; noBrake.scale.setScalar(Math.max(0.01, no + 0.25 * Math.sin(Math.PI * no)));
      tagBrk.show(tease ? smooth(s0 + 0.12, s0 + 0.35, t) : 0, 0.3, -3.1, 1.6);
    }

    if (E.visible) {
      const k = clamp01((t - tWide - 0.05) / (tLived - tWide - 0.05)), e = k * k * (1.25 - 0.25 * k);
      const y = wide ? lerp(9.4, -1.7, e) : 9.4; eCar.position.y = y; eGlow.k(0.55);
      eCab.forEach((r, i) => { const x = (i - 1) * 0.22; if (!wide) r.between([x, y + 0.86, 0.1], [x, 10.7, 0.1]); else r.visible = false; });
      count.set(wide && t <= tLived ? `${Math.round(75 * (1 - e))}` : ''); count.sprite.position.set(2.5, Math.min(7.6, Math.max(0.6, y + 0.5)), 1.2);
      fog.forEach((f, i) => { f.position.set(((i * 5.3 + t * 0.5) % 26) - 13, 5.5 + (i * 2.9) % 10, i % 3 ? 1.6 : -3.4); f.material.opacity = wide ? 0.22 : 0.5; });
      tagYear.show(!wide ? smooth(tl.start('story') - 0.05, tl.start('story') + 0.25, t) : 0, 0, 1.0, 2.4);
      tagLived.show(wide ? smooth(tLived, tLived + 0.2, t) : 0, 0, 1.2, 2.4);
    }
  };
}
