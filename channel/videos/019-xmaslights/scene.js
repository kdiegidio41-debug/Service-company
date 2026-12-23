// 019 - Why one dead bulb kills a string of Christmas lights. Three sets that swap in and out at the origin:
// T: the tree at night (hook and loop point), S: a string laid out as a snake of nine big bulbs,
// H: one giant bulb cut open, showing the filament and the shunt wound around its wires.
import {
  THREE, lerp, clamp01, smooth, rng, easeOutBounce, mixColor, makeDuck, instanced, roundedPath,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), R = rng(1919);
  const COL = ['#ff3535', '#ffd029', '#2fe06a', '#3a9dff', '#ff6fd8', '#ff9226'];
  const TAU = Math.PI * 2;

  // =============== T: the tree ===============
  lib.mat.grass.map = null; lib.mat.grass.color.set('#eef3ff'); lib.mat.grassDark.color.set('#f4f7ff');
  lib.mat.leafA.color.set('#e8eefb'); lib.mat.leafB.color.set('#3c7250');
  const yard = K.yard();
  const T = K.group(0, 0, -3);
  K.cyl(0.4, 0.5, 1.4, '#5b3a22', 0, 0.6, 0, T);
  const tiers = [0, 1, 2, 3, 4].map(i => ({ y: 0.9 + i * 1.25, r: 3.0 - i * 0.55, h: 2.45 }));
  tiers.forEach((q, i) => { const m = K.cyl(0.02, q.r, q.h, lib.std({ color: i % 2 ? '#1f7a40' : '#19693a', flatShading: true }), 0, q.y + q.h / 2, 0, T, 18); m.rotation.y = i * 0.6; });
  const bulbs = [];
  tiers.forEach((q, i) => {
    for (const dy of [0.06, 0.92]) {
      const r = q.r * (1 - dy / q.h) + 0.07, n = Math.max(6, Math.round(TAU * r / 0.7)), ring = [];
      for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU; ring.push([Math.cos(a) * r, q.y + dy + 0.1 * Math.sin(a * 2 + i), Math.sin(a) * r]); }
      K.tube(ring, 0.022, '#0d3d20', T, { segs: 96, radial: 6 });
      for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.7 + dy; bulbs.push({ x: Math.cos(a) * r, y: q.y + dy + 0.1 * Math.sin(a * 2 + i), z: Math.sin(a) * r }); }
    }
  });
  const DEAD = [0.15, 3.15, 2.35];   // the bulb that pops, front and center
  bulbs.forEach((b, i) => { b.c = new THREE.Color(COL[(i * 5) % 6]); b.d = Math.hypot(b.x - DEAD[0], b.y - DEAD[1], (b.z - DEAD[2]) * 0.6); b.tw = R() * 6; });
  const dMax = Math.max(...bulbs.map(b => b.d));
  const tb = instanced(ctx, new THREE.SphereGeometry(1, 10, 8), K.basic({ color: '#ffffff', toneMapped: false }), bulbs.length); T.add(tb.mesh);
  const tg = K.glows(bulbs.length, '#ffffff', T);
  bulbs.forEach((b, i) => { tb.set(i, b.x, b.y - 0.06, b.z, 0.085, 0, 0, 0, 0.13, 0.085); tb.mesh.setColorAt(i, b.c); tg.mesh.setColorAt(i, b.c); });
  tb.done();
  const starPts = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.26 : 0.62; starPts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const starMat = K.basic({ color: '#ffe066', toneMapped: false }); K.flat(starPts, starMat, 0, 8.75, 0.1, T);
  const starGlow = K.glow('#ffd76a', 3.4, 0, 8.75, 0.2, T);
  // the dead bulb, bigger than the rest
  const dead = K.group(...DEAD, T);
  K.cyl(0.13, 0.13, 0.22, '#1d7a3f', 0, 0.36, 0, dead);
  const deadMat = lib.std({ color: '#ff3030', emissive: '#ff2020', emissiveIntensity: 1.6, roughness: 0.25 });
  K.lathe([[0.001, 0.3], [0.17, 0.26], [0.26, 0], [0.2, -0.32], [0.001, -0.56]], deadMat, 0, 0, 0, dead);
  const deadGlow = K.glow('#ff4a3a', 2.4, 0, -0.1, 0.35, dead), popGlow = K.glow('#ffffff', 5, 0, -0.1, 0.4, dead);
  const popSparks = K.burst({ n: 60, color: '#ffe27a', size: 0.075, speed: 6.5, life: 0.9, parent: T });
  const popSmoke = K.smoke({ n: 12, color: '#9aa0b5', opacity: 0.5, parent: T });
  // presents and the glow the tree throws on the snow
  for (const [x, z, w, h, c, r] of [[-1.9, 2.2, 1.2, 0.9, '#d8343f', '#ffe27a'], [-0.7, 2.9, 0.9, 0.65, '#2f7ddb', '#ffffff'], [1.5, 2.7, 1.0, 1.15, '#8a45c9', '#ffd23a']]) {
    K.rbox(w, h, w, 0.06, c, x, h / 2, z, T); K.box(w * 1.02, h * 1.02, w * 0.18, r, x, h / 2, z, T); K.box(w * 0.18, h * 1.02, w * 1.02, r, x, h / 2, z, T);
  }
  const flakes = instanced(ctx, new THREE.SphereGeometry(0.05, 6, 5), K.basic({ color: '#ffffff' }), 110);
  const flk = Array.from({ length: 110 }, () => [(R() - 0.5) * 16, R() * 15, -5 + R() * 9, 0.7 + R() * 0.8, R() * 6]);
  const duck = makeDuck(ctx);

  // =============== S: the string, a snake of nine bulbs ===============
  const S = K.group();
  K.studio('#0d1333', '#3a4c9c', S);
  const bok = K.glows(26, '#ffffff', S);
  for (let i = 0; i < 26; i++) { bok.set(i, (R() - 0.5) * 26, (R() - 0.5) * 30, -13, 1.5 + R() * 2.5); bok.mesh.setColorAt(i, new THREE.Color(COL[i % 6]).multiplyScalar(0.16)); }
  bok.done();
  const cells = [];
  [3.0, -1.0, -5.0].forEach((y, r) => { const dir = r % 2 ? -1 : 1; [-2.2, 0, 2.2].forEach((x, c) => cells.push({ x: x * dir, y, dir, i: r * 3 + c })); });
  const wireMat = lib.std({ color: '#1f8a49', roughness: 0.5 });
  const green = lib.std({ color: '#176b38', roughness: 0.55 }), postMat = lib.std({ color: '#c9ced6', roughness: 0.4 });
  const glassPts = [[0.001, 0.62], [0.3, 0.62], [0.44, 0.95], [0.5, 1.45], [0.44, 2.0], [0.26, 2.5], [0.08, 2.85], [0.001, 2.95]];
  cells.forEach(c => {
    c.color = COL[(c.i * 5 + 1) % 6];
    const g = K.group(c.x, c.y, 0, S);
    K.cyl(0.42, 0.34, 0.8, green, 0, 0.3, 0, g); K.cyl(0.46, 0.46, 0.12, green, 0, 0.66, 0, g);
    c.b = K.group(0, 0, 0, g);
    K.cyl(0.27, 0.27, 0.5, '#e9edf2', 0, 0.48, 0, c.b);
    for (const s of [-1, 1]) K.cyl(0.025, 0.025, 1.0, postMat, s * 0.17, 1.12, 0, c.b, 8);
    c.fil = K.tube([[-0.17, 1.6], [-0.1, 1.8], [0, 1.88], [0.1, 1.8], [0.17, 1.6]], 0.03, K.basic({ color: '#fff3b0', toneMapped: false }), c.b, { segs: 24, radial: 6 });
    c.glass = lib.std({ color: c.color, emissive: c.color, emissiveIntensity: 0, transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false });
    const m = K.lathe(glassPts, c.glass, 0, 0, 0, c.b); m.castShadow = false;
    const hi = K.flat([[-0.27, 1.05], [-0.2, 1.05], [-0.16, 1.9], [-0.22, 2.0], [-0.3, 1.6]], K.basic({ color: '#ffffff', transparent: true, opacity: 0.55 }), 0, 0, 0.5, c.b); hi.renderOrder = 3;
    c.glow = K.glow(c.color, 3.6, 0, 1.6, 0.6, c.b); c.core = K.glow('#fff6d0', 1.4, 0, 1.75, 0.62, c.b);
  });
  // outlet at the top, wire snaking through every socket and back to the wall
  K.rbox(1.5, 1.7, 0.2, 0.12, '#f4f2ea', 0, 7.3, -0.3, S);
  for (const y of [7.65, 6.95]) { for (const x of [-0.17, 0.17]) K.box(0.07, 0.24, 0.05, '#333333', x, y, -0.19, S); }
  K.rbox(0.62, 0.5, 0.4, 0.08, '#176b38', 0, 6.95, 0.02, S);
  const seg = pts => { const m = new THREE.Mesh(new THREE.TubeGeometry(roundedPath(pts, 0.22), Math.max(20, pts.length * 26), 0.075, 8, false), wireMat); S.add(m); };
  const wy = 0.2, last = cells[8];
  seg([[-0.2, 6.75], [-0.2, 6.35], [-3.4, 6.35], [-3.4, 3 + wy], [-2.5, 3 + wy]]);
  cells.forEach((c, i) => {
    if (i === 8) return; const n = cells[i + 1];
    if (n.y === c.y) seg([[c.x + c.dir * 0.36, c.y + wy], [n.x - c.dir * 0.36, n.y + wy]]);
    else seg([[c.x + c.dir * 0.36, c.y + wy], [c.x + c.dir * 1.15, c.y + wy], [c.x + c.dir * 1.15, n.y + wy], [n.x + c.dir * 0.36, n.y + wy]]);
  });
  seg([[last.x + 0.36, last.y + wy], [3.9, last.y + wy], [3.9, 6.35], [0.2, 6.35], [0.2, 6.75]]);
  const through = (c, top) => [[c.x - c.dir * 0.36, c.y + wy], [c.x - c.dir * 0.17, c.y + wy], ...top.map(([dx, dy]) => [c.x + c.dir * dx, c.y + dy]), [c.x + c.dir * 0.17, c.y + wy], [c.x + c.dir * 0.36, c.y + wy]];
  const fullPath = detour => {
    const p = [[-0.2, 6.75], [-0.2, 6.35], [-3.4, 6.35], [-3.4, 3 + wy]];
    cells.forEach((c, i) => {
      p.push(...through(c, i === detour ? [[-0.17, 0.98], [0.17, 0.98]] : [[-0.17, 1.6], [0, 1.88], [0.17, 1.6]]));
      if (i < 8 && cells[i + 1].y !== c.y) p.push([c.x + c.dir * 1.15, c.y + wy], [c.x + c.dir * 1.15, cells[i + 1].y + wy]);
    });
    p.push([3.9, last.y + wy], [3.9, 6.35], [0.2, 6.35], [0.2, 6.75]);
    return roundedPath(p.map(q => [q[0], q[1], 0.62]), 0.12);
  };
  const dA = K.dots(fullPath(-1), 130, { r: 0.085, parent: S }), dB = K.dots(fullPath(4), 130, { r: 0.085, parent: S });
  // where along the path each bulb's filament sits
  cells.forEach(c => { let best = 9; for (let k = 0; k <= 1600; k++) { const q = dA.at(k / 1600), d = Math.hypot(q.x - c.x, q.y - c.y - 1.85); if (d < best) { best = d; c.u = k / 1600; } } });
  const tag120 = K.tag('120 volts', { h: 1.15, color: '#ffe14d', parent: S }), tagV = cells.map(() => K.tag('2.5V', { h: 0.78, color: '#ffffff', parent: S }));
  const deadSmoke = K.smoke({ n: 12, color: '#aab0c4', opacity: 0.45, seed: 4, parent: S });
  const fixSparks = K.burst({ n: 40, color: '#fff2a0', size: 0.08, speed: 5, life: 0.7, seed: 8, parent: S });

  // =============== H: one giant bulb, cut open ===============
  const H = K.group();
  K.studio('#10183c', '#4058ac', H);
  const PX = 0.62, FY = 3.5;
  const wall = '#2a9a55';
  K.flat([[-2.1, -4.6], [-1.75, -4.6], [-1.45, -1.3], [-1.95, -1.3]], wall, 0, 0, 0.02, H); K.flat([[2.1, -4.6], [1.75, -4.6], [1.45, -1.3], [1.95, -1.3]], wall, 0, 0, 0.02, H);
  K.rect(3.5, 3.3, '#0f3b22', 0, -2.95, -0.7, H);
  K.rect(2.9, 1.5, '#dfe5ec', 0, -2.0, -0.6, H);
  const gp = [[1.5, -1.3], [1.72, -0.2], [1.8, 1.4], [1.66, 3.0], [1.25, 4.6], [0.6, 5.9], [0.001, 6.5]];
  K.lathe([[0.001, -1.3], ...gp], lib.std({ color: '#cfe6ff', transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, H).castShadow = false;
  const rim = lib.std({ color: '#e6f3ff', emissive: '#9fc4ff', emissiveIntensity: 0.35, roughness: 0.2 });
  for (const s of [-1, 1]) K.tube(gp.map(([x, y]) => [x * s, y, 0]), 0.055, rim, H, { segs: 60, radial: 8 });
  const glare = K.flat([[-1.35, 0.6], [-1.15, 0.6], [-1.0, 3.2], [-1.2, 3.6], [-1.42, 2.2]], K.basic({ color: '#ffffff', transparent: true, opacity: 0.35 }), 0, 0, 0.9, H); glare.renderOrder = 4;
  const metal = lib.std({ color: '#d5dbe4', roughness: 0.35 });
  const lead = s => { const m = new THREE.Mesh(new THREE.TubeGeometry(roundedPath([[s * 6, -3.7], [s * PX, -3.7], [s * PX, FY]], 0.3), 120, 0.11, 10, false), metal); m.castShadow = true; H.add(m); };
  lead(-1); lead(1);
  K.ball(0.5, lib.std({ color: '#9fd0ff', transparent: true, opacity: 0.75, roughness: 0.15 }), 0, 1.55, 0, H).scale.set(2.0, 0.62, 0.9);
  // filament: a coil in two halves that swing apart when it breaks
  const coil = (a, b, pivot) => {
    const g = K.group(pivot, FY, 0, H), pts = [];
    for (let i = 0; i <= 150; i++) { const s = lerp(a, b, i / 150), w = s * 44 * Math.PI; pts.push([lerp(-PX, PX, s) - pivot + 0.03 * Math.sin(w), 0.62 * Math.sin(Math.PI * s) + 0.13 * Math.cos(w), 0.13 * Math.sin(w)]); }
    const mat = lib.std({ color: '#8a8f98', emissive: '#ffb347', emissiveIntensity: 0, roughness: 0.4 });
    K.tube(pts, 0.034, mat, g, { segs: 420, radial: 6 }); return { g, mat };
  };
  const fL = coil(0, 0.5, -PX), fR = coil(0.5, 1, PX);
  const fGlow = K.glow('#ffb84d', 6, 0, FY + 0.45, 0.6, H), fCore = K.glow('#fff4cc', 2.4, 0, FY + 0.5, 0.7, H);
  // shunt: bare wire wound around both posts, with a coating over it
  const wind = (pad) => { const p = []; for (let i = 0; i <= 260; i++) { const s = i / 260, w = s * 5 * TAU + Math.PI; p.push([Math.cos(w) * (PX + 0.17 + pad * 0.2), lerp(-0.62, 0.62, s), Math.sin(w) * 0.27]); } return p; };
  const shuntMat = lib.std({ color: '#e08a3c', emissive: '#ff9a3c', emissiveIntensity: 0.1, roughness: 0.35 });
  K.tube(wind(0), 0.06, shuntMat, H, { segs: 420, radial: 8 });
  const coatMat = lib.std({ color: '#37c7e8', emissive: '#19b4e0', emissiveIntensity: 0.25, roughness: 0.4 });
  const coat = K.tube(wind(0), 0.115, coatMat, H, { segs: 420, radial: 8 });
  const sGlow = K.glow('#58d8ff', 5, 0, 0, 0.7, H), zGlow = K.glow('#ffffff', 6.5, 0, 0, 0.8, H);
  const hA = K.dots(roundedPath([[-6, -3.7, 0.4], [-PX, -3.7, 0.4], [-PX, FY, 0.4], [-0.3, FY + 0.55, 0.4], [0.3, FY + 0.55, 0.4], [PX, FY, 0.4], [PX, -3.7, 0.4], [6, -3.7, 0.4]], 0.3), 46, { r: 0.14, parent: H });
  const hB = K.dots(roundedPath([[-6, -3.7, 0.45], [-PX, -3.7, 0.45], [-PX, -0.1, 0.45], [PX, 0.1, 0.45], [PX, -3.7, 0.45], [6, -3.7, 0.45]], 0.3), 36, { r: 0.14, parent: H });
  const snap = K.burst({ n: 50, color: '#ffe9a0', size: 0.09, speed: 6, life: 0.8, seed: 12, parent: H });
  const hSmoke = K.smoke({ n: 12, color: '#b9c0d6', opacity: 0.4, seed: 14, parent: H });
  const burn = K.burst({ n: 46, color: '#8fe9ff', size: 0.08, speed: 4.5, life: 0.6, seed: 21, parent: H });
  const bolts = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), K.basic({ color: '#ffffff', toneMapped: false })); H.add(m); return m; });
  const tagShunt = K.tag('shunt', { h: 0.72, color: '#ffe14d', parent: H }), tagZap = K.tag('120 volts!', { h: 0.72, color: '#ffe14d', parent: H }), tagBlock = K.tag('blocked', { h: 0.8, color: '#ff6b5e', parent: H });

  // =============== camera ===============
  const W = K.word, cutGrid = W('break', 'line') - 0.1, cutTree = W('fix', 'because') - 0.12, tPop = W('hook', 'bulb') + 0.12;
  const tSnap = W('break', 'burns') + 0.1, tZap = W('zap', 'filament') + 0.35, tHit = W('zap', 'volts'), tBurn = W('zap', 'burn'), tDet = W('zap', 'takes');
  const tLoose = W('loose', 'loose') - 0.1, tFail = W('loose', 'fail'), tPush = W('fix', 'push') + 0.12;
  const tree = { pos: [0, 5.2, 21], look: [0, 5.7, -3], fov: 36 }, grid = { pos: [0, 1.4, 27], look: [0, 1.0, 0], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, ...tree, blend: 0.01, push: 0.1 },
    { at: 'line', ...grid, blend: 0.01, push: 0.03 },
    { at: 'volts', pos: [-0.6, 2.6, 21], look: [-0.3, 2.6, 0], fov: 34, blend: 0.9 },
    { at: 'break', pos: [0, 2.4, 17.5], look: [0, 2.0, 0], fov: 36, blend: 0.01, push: 0.12 },
    { at: cutGrid, offset: 0, ...grid, blend: 0.01, push: 0.03 },
    { at: 'shunt', pos: [0, 2.3, 16], look: [0, 1.7, 0], fov: 34, blend: 0.01 },
    { at: 'shunt', offset: 0.7, pos: [1.6, 1.6, 9.4], look: [0, 0.75, 0], fov: 34, blend: 1.3, push: 0.08 },
    { at: 'coat', pos: [0, 1.9, 15.5], look: [0, 1.5, 0], fov: 34, blend: 0.9 },
    { at: tHit, offset: -0.25, pos: [0.6, 1.3, 10.2], look: [0, 0.7, 0], fov: 34, blend: 0.45 },
    { at: tDet, offset: -0.2, pos: [0, 0.6, 14.5], look: [0, 0.2, 0], fov: 34, blend: 0.7 },
    { at: 'back', ...grid, blend: 0.01, push: 0.05 },
    { at: 'loose', pos: [-0.5, 0.9, 21.5], look: [-0.5, 0.7, 0], fov: 34, blend: 0.8 },
    { at: 'fix', ...grid, blend: 0.6, push: 0.02 },
    { at: cutTree, offset: 0, ...tree, blend: 0.01, push: 0 },
  ]);

  const flick = (t, a) => 0.55 + 0.45 * Math.sign(Math.sin(t * 47 + a) + 0.3);
  return t => {
    const inTree = t < tl.start('line') - 0.2 || t >= cutTree;
    const inH = !inTree && ((tl.on('break') && t < cutGrid) || (t >= tl.start('shunt') - 0.2 && t < tl.start('back') - 0.2)) || (t >= tl.start('break') - 0.2 && t < cutGrid);
    const inS = !inTree && !inH;
    T.visible = yard.visible = flakes.mesh.visible = inTree; H.visible = inH; S.visible = inS;
    ctx.setNight(inTree ? 0.8 : 0.35);

    // ---- tree
    if (inTree) {
      const tt = t >= cutTree ? 0 : t;   // the last seconds match the first frame, so the video loops
      const gone = tt - tPop;
      bulbs.forEach((b, i) => {
        const off = tPop + 0.18 + 0.75 * b.d / dMax; let on = 1;
        if (tt > off) on = tt < off + 0.16 ? flick(tt, b.tw) : 0;
        const tw = 0.82 + 0.18 * Math.sin(t * 3 + b.tw), v = on * tw;
        tb.mesh.setColorAt(i, new THREE.Color(b.c).multiplyScalar(0.1 + 0.95 * v)); tg.mesh.setColorAt(i, new THREE.Color(b.c).multiplyScalar(0.75 * v));
        tg.set(i, b.x, b.y - 0.06, b.z + 0.12, 0.95);
      });
      tb.mesh.instanceColor.needsUpdate = tg.mesh.instanceColor.needsUpdate = true; tg.done();
      const st = gone < 0.95 ? 1 : 0.12; starMat.color.set('#ffe066').multiplyScalar(st); starGlow.k(0.75 * st);
      const lit = gone < 0 ? 1 : 0;
      deadMat.emissiveIntensity = lit ? 1.5 : 0; deadMat.color.set(lit ? '#ff3030' : '#26211f');
      deadGlow.k(lit ? 0.9 + 0.1 * Math.sin(t * 20) : 0); popGlow.k(gone > 0 ? 1 - gone / 0.35 : 0, 6);
      popSparks.at(gone, ...DEAD); popSmoke.at(t, DEAD[0], DEAD[1], DEAD[2] + 0.3, { on: smooth(0.1, 0.5, gone), rise: 2.2, spread: 0.35, size: 0.28 });
      flk.forEach((f, i) => flakes.set(i, f[0] + 0.5 * Math.sin(t * 0.9 + f[4]), ((f[1] - t * f[3]) % 15 + 15) % 15, f[2], 1)); flakes.done();
      const jump = K.hop(0.05, 0.5, gone) * 0.8;
      duck.group.visible = true; duck.group.position.set(2.55, jump, 0.9); duck.group.rotation.set(0, Math.PI + 0.75, gone > 0.5 && gone < 1.6 ? 0.12 * Math.sin(t * 26) : 0); duck.group.scale.setScalar(1.55);
    }

    // ---- the string
    if (inS) {
      const front = tl.lin('line', 0.04, 0.8), done = smooth(0.985, 1, front);
      const breakOff = tl.on('break') && !tl.on('back') ? 1 : 0;
      const isBack = tl.on('back'), looseK = isBack ? smooth(tLoose, tLoose + 0.25, t) * (1 - smooth(tPush, tPush + 0.12, t)) : 0;
      const failing = t > tFail - 0.15 && t < tFail + 0.35;
      let power = tl.on('line') && !breakOff ? 1 : 0;
      if (breakOff) power = 1 - smooth(cutGrid + 0.12, cutGrid + 0.2, t);
      if (isBack) power = looseK > 0.25 ? 0 : failing ? flick(t, 0) : 1;
      const deadCell = breakOff || isBack;
      cells.forEach((c, i) => {
        let v = tl.on('volts') ? power : front > c.u ? 0.5 + 0.5 * done : 0;
        if (i === 4 && deadCell) v = 0;
        c.glass.emissiveIntensity = 0.75 * v; c.glass.opacity = 0.42 + 0.2 * v; c.glow.k(0.62 * v); c.core.k(0.95 * v);
        c.glass.color.set(i === 4 && deadCell ? '#3a3533' : c.color); c.fil.material.color.set(v > 0.05 ? '#fff3b0' : '#4a4d55');
        c.fil.visible = !(i === 4 && deadCell);
        c.b.position.y = i === 5 ? 1.15 * looseK * (0.94 + 0.06 * Math.sin(t * 9)) : 0; c.b.rotation.z = i === 5 ? 0.22 * looseK : 0;
      });
      const onA = tl.on('line') && !deadCell || (breakOff && power > 0);
      dA.flow(t * 7, 0, tl.on('volts') ? 1 : front, onA ? 1 : 0); dB.flow(t * 7, 0, 1, isBack && power > 0.5 ? 1 : 0);
      tag120.show(tl.on('volts') && !tl.on('break') ? smooth(W('volts', 'wall') - 0.15, W('volts', 'wall') + 0.15, t) : 0, 0, 6.2, 1.2);
      const v0 = W('volts', 'two') - 0.55;
      tagV.forEach((g, i) => g.show(i < 6 && tl.on('volts') && !tl.on('break') ? smooth(v0 + i * 0.1, v0 + i * 0.1 + 0.2, t) : 0, cells[i].x, cells[i].y + 1.0, 1.0));
      deadSmoke.at(t, cells[4].x, cells[4].y + 2.4, 0.5, { on: breakOff ? smooth(cutGrid, cutGrid + 0.3, t) : 0, rise: 2.2, size: 0.32 });
      fixSparks.at(t - tPush - 0.05, cells[5].x, cells[5].y + 0.8, 0.8);
      // the duck lands on the loose bulb and pushes it home
      const drop = clamp01((t - tl.start('fix') - 0.25) / (tPush - tl.start('fix') - 0.25));
      duck.group.visible = tl.on('fix') && drop > 0;
      const topY = cells[5].y + 2.85 + 1.15 * looseK;
      duck.group.position.set(cells[5].x + 0.1, lerp(9, topY, drop * drop) + (t > tPush ? 0.25 * K.hop(tPush + 0.15, tPush + 0.5, t) : 0), 0.4);
      duck.group.rotation.set(0, -0.6, 0); duck.group.scale.setScalar(1.5);
    }

    // ---- the giant bulb
    if (inH) {
      const beat = tl.on('zap') ? 'zap' : tl.on('coat') ? 'coat' : tl.on('shunt') ? 'shunt' : 'break';
      let snapT = 99;
      if (beat === 'break') snapT = t - tSnap; else if (beat === 'shunt') snapT = 9; else if (beat === 'coat') snapT = -9; else snapT = t - tZap;
      const lit = snapT < 0 ? 1 : 0, surge = beat === 'break' || beat === 'zap' ? smooth(-0.5, 0, snapT) * lit : 0;
      const op = snapT > 0 ? smooth(0, 0.3, snapT) : 0;
      fL.g.rotation.z = 0.55 * op; fR.g.rotation.z = -0.75 * op;
      [fL, fR].forEach(f => { f.mat.emissiveIntensity = lit * (1.6 + 2 * surge); f.mat.color.set(lit ? '#ffcf7a' : '#5b5f68'); });
      fGlow.k(lit * (0.75 + 0.25 * surge) * (0.95 + 0.05 * Math.sin(t * 40)), 6 + 2 * surge); fCore.k(lit + (snapT > 0 && snapT < 0.18 ? 1 : 0), snapT > 0 ? 6 : 2.4);
      snap.at(beat === 'shunt' ? 0 : snapT, 0, FY + 0.6, 0.3); hSmoke.at(t, 0, FY + 0.6, 0.3, { on: snapT > 0 ? smooth(0.05, 0.5, snapT) * (beat === 'shunt' ? 0.4 : 1) : 0, rise: 1.7, spread: 0.3, size: 0.26 });
      const burnK = beat === 'zap' ? smooth(tBurn - 0.15, tBurn + 0.75, t) : 0, detour = beat === 'zap' ? smooth(tDet - 0.15, tDet + 0.7, t) : 0;
      hA.flow(t * 6, 0, 1, lit); hB.flow(t * 6, 0, detour, detour > 0 ? 1 : 0);
      // the coating burns off from one end to the other
      coat.range(burnK, 1); coatMat.emissiveIntensity = 0.25 + (beat === 'shunt' || beat === 'coat' ? 0.35 * K.pulse(t, 7) : 0);
      coat.position.x = 0; const by = lerp(-0.62, 0.62, burnK);
      burn.at(burnK > 0 && burnK < 1 ? ((t * 2.2) % 0.6) : 0, 0, by, 0.4);
      shuntMat.emissiveIntensity = 0.1 + 1.1 * burnK; sGlow.k(beat === 'shunt' ? 0.3 + 0.2 * K.pulse(t, 7) : 0.5 * detour, 5); sGlow.material.color.set(detour > 0 ? '#ffb45a' : '#58d8ff');
      const arc = beat === 'zap' && t > tHit - 0.15 && t < tBurn + 0.75 ? 1 : 0;
      zGlow.k(arc * (0.35 + 0.35 * Math.abs(Math.sin(t * 31)))); ctx.shake = arc ? 0.05 : 0;
      bolts.forEach((b, i) => {
        b.visible = arc > 0; if (!arc) return;
        const q = rng(Math.floor(t * 24) * 7 + i * 131 + 1), pts = [];
        for (let k = 0; k <= 8; k++) pts.push(new THREE.Vector3(lerp(-PX, PX, k / 8) + (k % 8 ? (q() - 0.5) * 0.2 : 0), (i - 1) * 0.45 + (k % 8 ? (q() - 0.5) * 0.55 : 0), 0.45));
        b.geometry.dispose(); b.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 32, 0.035, 5, false);
      });
      tagShunt.show(beat === 'shunt' ? smooth(W('shunt', 'shunt') - 0.1, W('shunt', 'shunt') + 0.1, t) : 0, 0.1, -0.42, 1.4);
      tagBlock.show(beat === 'coat' ? smooth(W('coat', 'blocks') - 0.05, W('coat', 'blocks') + 0.2, t) : 0, 0, -1.25, 1.4);
      tagZap.show(beat === 'zap' ? K.fade(tHit - 0.35, tHit - 0.1, tBurn + 0.5, tBurn + 0.8, t) : 0, 0, -1.3, 1.4);
      duck.group.visible = false;
    } else ctx.shake = inTree && t > tPop && t < tPop + 0.25 ? 0.06 : 0;
  };
}
