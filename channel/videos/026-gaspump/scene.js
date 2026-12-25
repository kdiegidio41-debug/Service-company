// 026 - How the gas pump knows you're full. Two sets that swap at the origin:
// A: a car cut open at the pump, with its tank, N: the nozzle cut open (drawn in layers: housing, channels, fluids, moving parts).
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, shapeOf, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word;
  const GAS = '#ff8c1a', steel = lib.std({ color: '#c9d1da', roughness: 0.4 }), dark = '#141f2e', basic = K.basic;
  const round = (pts, r) => { const out = []; pts.forEach((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], q = (u) => { const d = Math.hypot(u[0] - p[0], u[1] - p[1]), k = Math.min(0.5, r / d); return [lerp(p[0], u[0], k), lerp(p[1], u[1], k)]; }, s = q(a), e = q(b); for (let k = 0; k <= 6; k++) { const t = k / 6; out.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * p[1] + t * t * e[1]]); } }); return out; };
  // a solid slab whose front face is at z = front
  const slab = (pts, c, depth, front, parent, hole) => { const s = shapeOf(pts); if (hole) s.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], p[1])))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth); return K.add(g, c, 0, 0, front, parent); };

  // =============== A: at the pump ===============
  const A = K.group();
  K.studio('#6cc0f5', '#e6f6ff', A, { z: -26, y: 6 });
  K.box(80, 0.4, 24, '#a9afb6', 0, -0.2, -4, A); K.box(80, 4, 4, '#7a5a3c', 0, -2.4, -0.4, A); K.box(80, 0.12, 0.1, '#ffd84d', 0, 0.0, 1.55, A);
  K.box(16, 0.9, 7, '#f5f6f8', 1.5, 8.4, -5, A); K.box(16.1, 0.34, 7.1, '#ff4d5e', 1.5, 8.35, -5, A); for (const x of [-3.6, 4.6]) K.box(0.4, 8.4, 0.4, '#dfe4ea', x, 4.2, -6, A);
  // the pump
  const pump = K.group(2.55, 0, -2.2, A); K.rbox(1.9, 5.0, 1.2, 0.16, '#ff4d5e', 0, 2.5, 0, pump); K.rbox(1.6, 2.0, 0.2, 0.1, '#ffffff', 0, 3.6, 0.55, pump);
  const screen = K.canvasTex(256, 160, g => { g.fillStyle = '#16323a'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#8dffcf'; g.font = '700 74px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$42', 128, 86); }); K.rect(1.25, 0.8, basic({ map: screen }), 0, 4.0, 0.67, pump); for (let i = 0; i < 3; i++) K.box(0.34, 0.26, 0.08, ['#4cc9f0', '#7ae582', '#ffd166'][i], -0.44 + i * 0.44, 3.1, 0.66, pump);
  // the car from behind, cut open
  const cx = -0.8, car = K.group(cx, 0, 0, A), body = round([[-1.78, 0.62], [-1.86, 2.3], [-1.6, 2.85], [-1.25, 4.45], [1.25, 4.45], [1.6, 2.85], [1.86, 2.3], [1.78, 0.62]], 0.34);
  for (const s of [-1, 1]) { K.rbox(0.58, 1.36, 1.3, 0.16, '#22262d', s * 1.5, 0.68, -1.0, car); K.box(0.6, 0.6, 0.5, '#aeb7c2', s * 1.5, 0.68, -1.0, car); }
  slab(body, '#ff5a3c', 2.6, 0, car); K.flat(round([[-1.62, 0.76], [-1.7, 2.3], [-1.45, 2.85], [-1.13, 4.3], [1.13, 4.3], [1.45, 2.85], [1.7, 2.3], [1.62, 0.76]], 0.3), '#8fa9c4', 0, 0, 0.02, car); K.flat(round([[-1.3, 3.05], [-1.02, 4.12], [1.02, 4.12], [1.3, 3.05]], 0.14), '#d3efff', 0, 0, 0.03, car); K.box(3.2, 0.14, 0.3, '#5b6470', 0, 2.72, 0.05, car);
  const kids = K.ducks(1, { hat: 'none', parent: car }); K.box(0.9, 0.24, 0.3, '#a4583f', 0.55, 2.9, 0.12, car);
  // the tank
  const TK = { x0: -1.42, x1: 1.02, y0: 0.86, y1: 2.42 }, tkO = round([[TK.x0 - 0.12, TK.y0 - 0.12], [TK.x0 - 0.12, TK.y1 + 0.12], [TK.x1 + 0.12, TK.y1 + 0.12], [TK.x1 + 0.12, TK.y0 - 0.12]], 0.3), tkI = round([[TK.x0, TK.y0], [TK.x0, TK.y1], [TK.x1, TK.y1], [TK.x1, TK.y0]], 0.22);
  K.flat(tkO, '#39465a', 0, 0, 0.08, car); const gasT = K.rect(TK.x1 - TK.x0, 1, basic({ color: GAS }), (TK.x0 + TK.x1) / 2, TK.y0, 0.1, car, 'bottom'), gasL = K.rect(TK.x1 - TK.x0, 0.06, basic({ color: '#ffe3a0' }), (TK.x0 + TK.x1) / 2, 0, 0.11, car); slab(tkO, steel, 0.4, 0.56, car, tkI.slice().reverse());
  const sailor = makeDuck(ctx); car.add(sailor.group); const gasF = K.rect(TK.x1 - TK.x0, 1, basic({ color: GAS, transparent: true, opacity: 0.72, depthWrite: false }), (TK.x0 + TK.x1) / 2, TK.y0, 0.52, car, 'bottom'); gasF.renderOrder = 3;
  // filler neck and stream
  const neckP = [[1.72, 3.08, 0.5], [1.42, 2.86, 0.5], [1.1, 2.62, 0.5], [0.86, 2.42, 0.5], [0.8, 2.26, 0.5]]; K.tube(neckP, 0.2, '#8f9baa', car, { segs: 60 }); K.tube(neckP, 0.135, dark, car, { segs: 60 }).position.z = 0.1; const neckG = K.tube(neckP, 0.1, basic({ color: GAS }), car, { segs: 60 }); neckG.position.z = 0.17; const fall = K.rect(0.22, 1, basic({ color: '#ffd27a' }), 0.8, 2.3, 0.5, car, 'top'), plop = K.burst({ n: 24, color: '#ffd98a', size: 0.05, speed: 1.6, life: 0.45, seed: 4, parent: car });
  // the fumes line and its filter
  const vP = [[-1.0, 2.5, 0.14], [-1.0, 2.75, 0.14], [-1.02, 3.0, 0.14], [-1.02, 3.2, 0.14]]; K.tube(vP, 0.1, '#8f9baa', car, { segs: 40 }); const vG = K.tube(vP, 0.06, basic({ color: GAS }), car, { segs: 40 }); vG.position.z = 0.1; K.rbox(0.86, 1.02, 0.3, 0.1, '#5b6470', -0.86, 3.66, 0.1, car); K.rect(0.68, 0.82, '#23272e', -0.86, 3.66, 0.27, car); { const R = rng(14); for (let i = 0; i < 46; i++) K.ball(0.045 + R() * 0.03, ['#3d434d', '#555d69', '#2f343c'][i % 3], -0.86 + (R() - 0.5) * 0.6, 3.66 + (R() - 0.5) * 0.72, 0.28, car, 8); } const canG = K.rect(0.7, 0.84, basic({ color: GAS, transparent: true, opacity: 0.86 }), -0.86, 3.24, 0.36, car, 'bottom'); const fumes = K.smoke({ n: 12, color: '#ffffff', opacity: 0.75, seed: 3, parent: car });
  // the hand nozzle, and the duck on a crate
  const noz = K.group(1.0, 3.12, 0.3, A); noz.rotation.z = 0.62; { const sp = K.cyl(0.095, 0.095, 0.9, steel, -0.1, 0, 0, noz, 20); sp.rotation.z = Math.PI / 2; K.rbox(0.95, 0.4, 0.34, 0.13, '#25a35a', 0.72, 0.04, 0, noz); const gd = K.tube([[0.4, -0.12], [0.5, -0.46], [0.85, -0.52], [1.12, -0.3], [1.15, -0.05]], 0.05, '#1f2733', noz, { segs: 40 }); gd.position.z = 0; K.cyl(0.13, 0.13, 0.3, '#1f2733', 1.28, 0.05, 0, noz, 16).rotation.z = Math.PI / 2; } const trig = K.group(0.5, -0.12, 0, noz); K.box(0.5, 0.07, 0.14, '#e8edf2', 0.24, -0.1, 0, trig);
  K.tube([[2.05, 3.95, 0.3], [2.35, 4.15, 0.2], [2.7, 3.7, -0.2], [2.75, 2.4, -0.7], [2.6, 1.3, -1.2], [2.55, 1.0, -1.6]], 0.085, '#1f2733', A, { segs: 90 }); K.box(1.15, 1.5, 1.0, '#c98a4a', 2.02, 0.75, 0.1, A); for (const y of [0.25, 0.75, 1.25]) K.box(1.17, 0.05, 1.02, '#9a6530', 2.02, y, 0.1, A);
  const duck = makeDuck(ctx); A.add(duck.group);
  const click = K.tag('CLICK!', { h: 0.95, color: '#ffe14d', parent: A }), xTop = K.cross(1.5, 1.35, 3.35, 1.3, A), tagFume = K.tag('fumes only', { h: 0.4, color: '#7dffa0', parent: A }), xCan = K.cross(1.0, cx - 0.86, 3.66, 1.0, A);

  // =============== N: the nozzle, cut open ===============
  const N = K.group();
  K.rect(60, 60, '#3d639c', 0, 0, -6, N); for (let i = -6; i < 7; i++) K.rect(0.06, 60, '#375a90', i * 1.6, 0, -5.9, N);
  slab([[-0.7, -2.45], [-0.7, 1.0], [0.7, 1.0], [0.7, -2.45]], steel, 1.0, -0.02, N);
  slab(round([[-1.7, 7.5], [2.85, 7.5], [2.85, 0.8], [0.95, 0.42], [-0.95, 0.42], [-1.7, 1.7]], 0.4), '#25a35a', 1.3, 0, N); slab(round([[-1.7, 7.5], [2.85, 7.5], [2.85, 5.4], [-1.7, 5.4]], 0.1), '#1d8449', 1.32, 0.01, N);
  const chan = [[-0.75, 7.5], [0.75, 7.5], [0.75, 3.1], [0.45, 2.75], [0.45, 2.3], [0.24, 1.95], [0.24, 1.6], [0.48, 1.15], [0.48, -2.46], [-0.48, -2.46], [-0.48, 1.15], [-0.24, 1.6], [-0.24, 1.95], [-0.45, 2.3], [-0.45, 2.75], [-0.75, 3.1]], cav = (p, z = 0.03) => K.flat(p, dark, 0, 0, z, N), R4 = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  cav(chan); cav(R4(0.7, 2.5, 2.98, 4.2)); cav(R4(1.68, 1.92, 2.4, 3.02)); cav(R4(1.05, 2.55, 1.12, 2.5)); cav(R4(0.2, 1.08, 1.7, 1.9));
  K.flat([[-0.71, 7.5], [0.71, 7.5], [0.71, 3.12], [0.41, 2.76], [-0.41, 2.76], [-0.71, 3.12]], GAS, 0, 0, 0.05, N); const lowG = K.flat([[-0.41, 2.78], [0.41, 2.78], [0.41, 2.32], [0.2, 1.95], [0.2, 1.6], [0.44, 1.13], [0.44, -2.46], [-0.44, -2.46], [-0.44, 1.13], [-0.2, 1.6], [-0.2, 1.95], [-0.41, 2.32]], basic({ color: GAS, transparent: true }), 0, 0, 0.05, N);
  const gasDots = K.dots(new THREE.CatmullRomCurve3([[0, 7.4, 0.12], [0, 3, 0.12], [0, 0, 0.12], [0, -3, 0.12], [0, -6, 0.12]].map(p => new THREE.Vector3(...p))), 70, { r: 0.07, color: '#fff0c0', parent: N }), gasDots2 = [-0.24, 0.12].map((x, i) => K.dots(new THREE.CatmullRomCurve3([[x * 2, 7.2, 0.12], [x * 2, 3.3, 0.12], [x * 0.5, 1.8, 0.12], [x, 0.9, 0.12], [x, -6, 0.12]].map(p => new THREE.Vector3(...p))), 46, { r: 0.05, color: i ? '#ffe08a' : '#fff0c0', parent: N }));
  // the thin air tube
  const HOLE = [0.7, -1.8], tubeP = [[0.66, -1.8, 0.14], [0.4, -1.62, 0.14], [0.33, -1.3, 0.14], [0.33, 0.1, 0.14], [0.5, 0.6, 0.14], [0.95, 0.74, 0.14], [1.32, 0.86, 0.14], [1.38, 1.16, 0.14]]; K.tube(tubeP, 0.115, '#5f7a94', N, { segs: 160 }); const tubeLit = K.tube(tubeP, 0.125, basic({ color: '#9ff0ff' }), N, { segs: 160 }); tubeLit.position.z = 0.02; K.tube(tubeP, 0.07, dark, N, { segs: 160 }).position.z = 0.09;
  const airP = new THREE.CatmullRomCurve3([[1.9, -1.35, 0.32], [1.25, -1.62, 0.32], [0.66, -1.8, 0.32], [0.4, -1.62, 0.32], [0.33, -1.3, 0.32], [0.33, 0.1, 0.32], [0.5, 0.6, 0.32], [0.95, 0.74, 0.32], [1.32, 0.86, 0.32], [1.38, 1.2, 0.32], [1.25, 1.62, 0.32], [0.9, 1.8, 0.32], [0.25, 1.8, 0.32], [0.08, 1.4, 0.32], [0.05, 0.6, 0.32]].map(p => new THREE.Vector3(...p))), air = K.dots(airP, 34, { r: 0.062, color: '#c8f7ff', parent: N }), airOut = K.dots(new THREE.CatmullRomCurve3([[2.2, -2.2, 0.32], [1.5, -2.2, 0.32], [1.0, -1.95, 0.32], [0.66, -1.8, 0.32]].map(p => new THREE.Vector3(...p))), 8, { r: 0.055, color: '#c8f7ff', parent: N });
  const ring = K.add(new THREE.TorusGeometry(0.2, 0.05, 10, 30), basic({ color: '#9ff0ff' }), HOLE[0], HOLE[1], 0.3, N, false); K.add(new THREE.CircleGeometry(0.12, 24), basic({ color: '#0a1018' }), HOLE[0], HOLE[1], 0.27, N, false); const xHole = K.cross(0.9, 1.26, -1.8, 0.8, N);
  // moving parts: valve, arm, pin, diaphragm, spring
  const plug = K.group(0, 0, 0, N); slab([[-0.45, 0], [0.45, 0], [0.73, 0.36], [0.73, 0.5], [-0.73, 0.5], [-0.73, 0.36]], '#e8edf2', 0.2, 0.3, plug); slab(R4(-0.1, 0.1, 0.5, 0.95), '#aeb7c2', 0.16, 0.28, plug); slab(R4(-0.1, 2.05, 0.66, 0.84), '#ff7a3c', 0.18, 0.34, plug);
  const pin = K.group(1.8, 0, 0, N); slab(R4(-0.09, 0.09, 0, 1.72), '#ffd84d', 0.16, 0.3, pin); slab(R4(-0.22, 0.22, 1.6, 1.72), '#ffd84d', 0.16, 0.3, pin); const rub = lib.std({ color: '#ff3f55', roughness: 0.6, emissive: '#ff2a44', emissiveIntensity: 0.25 }), mem = Array.from({ length: 14 }, () => K.rod(0.075, rub, N));
  const sH = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 12; sH.push([Math.cos(a) * 0.34, i / 90, 0.25 + Math.sin(a) * 0.1]); } const spring = K.group(0, 0, 0, N); K.tube(sH, 0.05, '#8b96a3', spring, { segs: 220, radial: 8 }); K.box(1.4, 0.12, 0.3, '#8b96a3', 0, 5.3, 0.25, N);
  const suckA = [0, 1, 2].map(i => K.flat([[-0.13, 0.1], [0.13, 0.1], [0, -0.16]], basic({ color: '#c8f7ff' }), 1.4 + i * 0.4, 0, 0.36, N)), slam = K.burst({ n: 40, color: '#ffe27a', size: 0.07, speed: 5, life: 0.5, seed: 14, parent: N });
  // gas below the tip, and the duck floating on it
  const tankB = K.rect(16, 12, basic({ color: '#e0740c' }), 0, 0, -1.2, N, 'top'), tankF = K.rect(16, 12, basic({ color: GAS, transparent: true, opacity: 0.62, depthWrite: false }), 0, 0, 0.42, N, 'top'), tankL = K.rect(16, 0.09, basic({ color: '#fff0c0' }), 0, 0, 0.44, N), drip = K.rect(0.86, 1, basic({ color: GAS }), 0, -2.45, 0.05, N, 'top'), floaty = makeDuck(ctx); tankF.renderOrder = 3; tankL.renderOrder = 4; N.add(floaty.group);
  const spl = [0, 1, 2, 3].map(i => K.burst({ n: 26, color: i % 2 ? '#ffd98a' : GAS, size: 0.1, speed: 4.4, g: 9, life: 0.95, up: 1.5, seed: 50 + i, parent: N })), glob = K.ball(0.34, basic({ color: '#ffc04a' }), HOLE[0] + 0.12, HOLE[1], 0.45, N), globs = K.burst({ n: 34, color: '#ffd98a', size: 0.09, speed: 3.2, g: 8, life: 0.7, seed: 77, parent: N }), neckW = [-1, 1].map(s => slab(R4(s * 1.75 - 0.16, s * 1.75 + 0.16, -12, 1.2), '#8f9baa', 1.0, -0.1, N));
  const chip = K.group(1.75, 1.9, 0.7, N); K.box(1.5, 1.5, 0.12, '#2fa866', 0, 0, 0, chip); K.box(0.86, 0.86, 0.16, '#1b1f27', 0, 0, 0.08, chip); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { K.box(0.3, 0.07, 0.05, '#ffd84d', s * 0.56, -0.3 + i * 0.2, 0.08, chip); K.box(0.07, 0.3, 0.05, '#ffd84d', -0.3 + i * 0.2, s * 0.56, 0.08, chip); } chip.scale.setScalar(1.3); const xChip = K.cross(1.9, 1.75, 1.9, 1.2, N);
  // the other two things people expect in there: a sensor and a battery
  const lens = K.group(1.75, -0.3, 0.7, N); { const c = K.cyl(0.62, 0.62, 0.3, '#3a4456', 0, 0, 0, lens, 36); c.rotation.x = Math.PI / 2; const r = K.cyl(0.46, 0.46, 0.34, '#1b1f27', 0, 0, 0.02, lens, 36); r.rotation.x = Math.PI / 2; K.ball(0.34, lib.std({ color: '#ff4a4a', roughness: 0.2, emissive: '#ff2020', emissiveIntensity: 0.5 }), 0, 0, 0.14, lens); K.ball(0.09, basic({ color: '#ffffff' }), -0.12, 0.13, 0.46, lens); }
  const cell = K.group(1.75, -2.35, 0.7, N); { const b = K.cyl(0.42, 0.42, 1.0, '#1b1f27', -0.28, 0, 0, cell, 30); b.rotation.z = Math.PI / 2; const c = K.cyl(0.425, 0.425, 0.5, '#e8a33a', 0.47, 0, 0, cell, 30); c.rotation.z = Math.PI / 2; const n = K.cyl(0.15, 0.15, 0.16, '#cfd6de', 0.8, 0, 0, cell, 20); n.rotation.z = Math.PI / 2; }
  const nots = [{ g: chip, x: xChip, at: W('none', 'computer'), y: 1.9, s: 1.3 }, { g: lens, x: K.cross(1.6, 1.75, -0.3, 1.4, N), at: W('none', 'sensor'), y: -0.3, s: 1.15 }, { g: cell, x: K.cross(1.6, 1.75, -2.35, 1.4, N), at: W('none', 'battery'), y: -2.35, s: 1.15 }];
  const T = (s, o) => K.tag(s, { parent: N, ...o }), tagHole = T('tiny hole', { h: 0.5, color: '#9ff0ff' }), tagTube = T('thin tube', { h: 0.48, color: '#9ff0ff' }), tagAir = T('air', { h: 0.62, color: '#9ff0ff' }), tagDia = T('diaphragm', { h: 0.55, color: '#ff9aa6' }), tagValve = T('valve', { h: 0.55 }), tagClick = T('CLICK!', { h: 1.0, color: '#ffe14d' });

  // =============== timing and camera ===============
  const tFull = W('hook', 'tank') + 0.12, tOff = tl.start('hole') - 0.2, tHole = W('hole', 'tiny') - 0.1, tTube = W('hole', 'thin') - 0.1, tHandle = W('hole', 'handle') + 0.1, tFillA = tl.start('cover') - 0.2, tCov = W('cover', 'covers') + 0.1, tYank = W('trip', 'yanks'), tTrip = W('trip', 'trips') + 0.05, tSlam = W('trip', 'slams') + 0.02, tSpl = W('early', 'thats') - 0.05, tExtra = W('top', 'the') - 0.08, tEndC = W('end', 'clicks');
  const wide = { pos: [0.8, 3.2, 14.8], look: [-0.1, 2.55, 0], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, pos: [0.15, -0.2, 13.0], look: [-0.25, -0.35, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'none', pos: [1.0, 1.2, 17.6], look: [0.5, 1.05, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'hole', pos: [1.3, -1.2, 9.4], look: [0.45, -1.35, 0], fov: 34, blend: 0.6, push: 0.04 },
    { at: tTube + 0.45, offset: 0, pos: [1.1, 0.6, 12.4], look: [0.6, 0.35, 0], fov: 34, blend: 1.3, push: 0 },
    { at: 'suck', pos: [0.9, 0.2, 13.6], look: [0.42, 0.0, 0], fov: 34, blend: 0.5, push: 0.05 },
    { at: 'cover', pos: [0.1, -0.9, 12.0], look: [-0.18, -1.0, 0], fov: 34, blend: 0.6, push: 0.04 },
    { at: 'trip', pos: [1.2, 3.4, 12.2], look: [0.75, 3.35, 0], fov: 34, blend: 0.6, push: 0.08 },
    { at: 'early', pos: [0.7, -1.0, 11.6], look: [0.1, -1.1, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'top', ...wide, blend: 0.01, push: 0.04 },
    { at: tExtra, offset: 0, pos: [-1.3, 3.5, 8.2], look: [-1.3, 2.95, 0], fov: 34, blend: 0.5, push: 0.05 },
    { at: 'end', ...wide, blend: 0.01, push: 0 },
  ]);

  return t => {
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook');
    A.visible = ['top', 'end'].includes(beat); N.visible = !A.visible; ctx.shake = 0;

    if (A.visible) {
      const tc = beat === 'hook' ? tFull : beat === 'end' ? tEndC : tl.start('top') - 9, flow = beat === 'hook' ? t < tFull : beat === 'end' ? t < tEndC : t > W('top', 'top') - 0.1 && t < tl.end('top') - 0.3, q = t - tc;
      const lv = beat === 'hook' ? lerp(0.76, 0.97, clamp01(t / tFull)) : beat === 'end' ? lerp(0.93, 0.97, smooth(tl.start('end') - 0.2, tEndC, t)) : lerp(0.97, 1.0, smooth(W('top', 'top') - 0.1, tExtra + 0.3, t)), top = TK.y0 + (TK.y1 - TK.y0) * lv, wob = flow ? 0.012 * Math.sin(t * 22) : 0;
      gasT.scale.y = top - TK.y0 + wob; gasF.scale.y = top - TK.y0 + wob; { const room = TK.y1 - top, sq = clamp01((room + 0.42) / 0.62); sailor.group.position.set(-0.45 + 0.12 * Math.sin(t * 1.6), top - 0.2 - 0.1 * (1 - sq) + 0.015 * Math.sin(t * 9), 0.36); sailor.group.scale.set(0.62 * (1.25 - 0.25 * sq), 0.62 * Math.max(0.55, sq), 0.3); sailor.group.rotation.set(0, -0.75, 0.05 * Math.sin(t * 5)); } gasL.position.y = top + wob; gasL.visible = lv < 0.995; neckG.visible = fall.visible = flow; fall.scale.y = Math.max(0.02, 2.32 - top); plop.at(flow ? t % 0.3 : -1, 0.8, top, 0.62);
      const jolt = q > 0 && q < 0.5 ? Math.exp(-q * 9) * Math.sin(q * 60) : 0; noz.position.set(1.0 + 0.05 * jolt, 3.12 + 0.09 * jolt, 0.3); noz.rotation.z = 0.62 + 0.09 * jolt + (flow ? 0.006 * Math.sin(t * 40) : 0); trig.rotation.z = flow ? 0.16 : -0.18;
      const away = beat === 'end' ? smooth(W('end', 'stop') - 0.05, W('end', 'stop') + 0.3, t) : 0, hop = q > 0 && beat !== 'top' ? 0.35 * K.hop(0, 0.4, q) : 0, eager = beat === 'top' && flow ? 0.06 * Math.abs(Math.sin(t * 14)) : 0; duck.group.position.set(2.12 + 0.12 * away, 1.5 + hop + eager, 0.15); duck.group.rotation.set(0, Math.PI + 0.55 - 0.5 * away, 0.05 * Math.sin(t * 3)); duck.group.scale.setScalar(1.5);
      kids.set(0, 0.55, 3.02 + 0.03 * Math.sin(t * 4), 0.2, 0.78, -1.0 + 0.25 * Math.sin(t * 1.7), 0); kids.done();
      click.show(beat !== 'top' ? K.fade(tc - 0.02, tc + 0.1, tc + 1.6, tc + 1.8, t) : 0, 0.95, 4.35, 1.4); xTop.visible = beat === 'top' && t > W('top', 'dont') && t < tExtra; if (xTop.visible) xTop.scale.setScalar(0.85 + 0.2 * smooth(W('top', 'dont'), W('top', 'dont') + 0.12, t));
      const ex = beat === 'top' ? smooth(tExtra + 0.35, W('top', 'flood') + 0.1, t) : 0, fl = beat === 'top' ? smooth(W('top', 'flood') - 0.05, W('top', 'made') + 0.1, t) : 0; vG.grow(ex); canG.visible = fl > 0.01; canG.scale.y = Math.max(0.01, fl); fumes.at(t, -0.98, 2.5, 0.4, { on: beat === 'top' && ex > 0.1 ? 0 : 0.9, rise: 0.9, spread: 0.05, size: 0.1, life: 1.3 });
      tagFume.show(beat === 'top' ? smooth(W('top', 'only') - 0.1, W('top', 'only') + 0.12, t) : 0, cx - 0.62, 4.48, 1.0); xCan.visible = beat === 'top' && t > W('top', 'fumes');
    }

    if (N.visible) {
      const shut = beat === 'trip' ? smooth(tSlam - 0.05, tSlam + 0.03, t) : beat === 'early' ? smooth(tSpl + 1.0, tSpl + 1.06, t) : beat === 'hook' ? smooth(tFull, tFull + 0.06, t) : 0, idle = beat === 'none' || beat === 'hole' ? 0 : 1, open = beat === 'none' || beat === 'hole' ? smooth(tl.start('none') - 1, tl.start('none') - 0.9, t) : 1 - shut, on = idle * (1 - shut), q = beat === 'trip' ? t - tSlam : beat === 'early' ? t - tSpl - 1.0 : beat === 'hook' ? t - tFull : -1;
      const pull = beat === 'trip' ? 0.35 * smooth(tYank - 0.35, tYank, t) * (1 + 0.2 * Math.sin(t * 45)) * (t < tTrip ? 1 : 0) + (t >= tTrip ? 0.42 + 0.58 * smooth(tTrip, tSlam, t) : 0) : beat === 'early' ? smooth(tSpl + 0.8, tSpl + 1.0, t) : beat === 'hook' ? smooth(tFull - 0.12, tFull, t) : beat === 'cover' ? 0.18 * smooth(tCov, tCov + 0.5, t) : 0.03 * on * Math.sin(t * 16);
      const ym = 2.0 - 0.58 * pull; pin.position.y = ym + 0.05; const armRest = ym + 0.05 + 1.72, yPlug = Math.max(2.76, Math.min(3.17, armRest - 0.6)) * 1; plug.position.y = shut > 0 ? lerp(3.17, 2.76, shut) : 3.17; if (shut > 0 && q < 0.25) plug.position.y += 0.05 * Math.exp(-q * 14) * Math.sin(q * 70);
      mem.forEach((m, i) => { const a = i / 14, b = (i + 1) / 14, f = x => [1.05 + 1.5 * x, 2.0 - 0.58 * pull * (1 - (2 * x - 1) ** 4), 0.3]; m.between(f(a), f(b)); }); rub.emissiveIntensity = 0.25 + 0.7 * clamp01(pull); spring.position.y = plug.position.y + 0.95; spring.scale.y = 5.25 - plug.position.y - 0.95;
      lowG.material.opacity = on; lowG.visible = on > 0.01; gasDots.flow(t * 5.5, 0, 1, on); gasDots2.forEach((g, i) => g.flow(t * (5 + i)), 0, 1, on); gasDots2.forEach((g, i) => { g.mesh.visible = on > 0.01; });
      // gas level under the tip
      let L = -9; if (beat === 'hook') L = lerp(-3.75, -1.3, clamp01(t / tFull)); if (beat === 'suck') L = -4.6; if (beat === 'cover') L = lerp(-4.2, -1.35, smooth(tFillA, tCov, t)); if (beat === 'trip') L = -1.35; if (beat === 'early') L = -3.75; const bob = 0.04 * Math.sin(t * 5); [tankB, tankF, tankL].forEach(m => { m.visible = L > -8; m.position.y = L + bob; }); drip.visible = on > 0.5 && L > -8; drip.scale.y = Math.max(0.02, -2.45 - L); if (L > -2.4) drip.visible = false;
      floaty.group.visible = beat === 'cover' || beat === 'hook'; floaty.group.position.set(-1.58, L - 0.22 + bob + (beat === 'hook' ? 0.5 * K.hop(tFull, tFull + 0.4, t) : 0), 0.55); floaty.group.rotation.set(0, -0.8 + 0.2 * Math.sin(t * 1.3), 0.08 * Math.sin(t * 4)); floaty.group.scale.setScalar(1.35);
      // air through the thin tube
      const airOn = beat === 'hook' ? 1 - smooth(tFull - 0.2, tFull - 0.1, t) : beat === 'suck' ? smooth(W('suck', 'sucks') - 0.25, W('suck', 'sucks'), t) : beat === 'cover' ? 1 - smooth(tCov - 0.15, tCov, t) : beat === 'early' ? 1 - smooth(tSpl + 0.6, tSpl + 0.75, t) : 0; air.flow(t * 3.4, 0, 1, airOn); airOut.flow(t * 2.6, 0, 1, airOn);
      tubeLit.grow(beat === 'hole' ? smooth(tTube, tHandle, t) : ['hook', 'suck', 'cover', 'early', 'none'].includes(beat) ? airOn : 0); const rk = beat === 'hole' ? smooth(tHole, tHole + 0.2, t) : beat === 'suck' || beat === 'cover' || beat === 'early' || beat === 'hook' ? 1 : 0; ring.visible = rk > 0; ring.scale.setScalar(Math.max(0.01, rk) * (1 + (beat === 'hole' ? 0.28 * K.pulse(t, 9) : 0.08 * K.pulse(t, 9)))); xHole.visible = (beat === 'cover' && t > W('cover', 'no') - 0.05); suckA.forEach((m, i) => { m.visible = beat === 'trip' && t > tl.start('trip') && t < tSlam; m.position.y = 1.72 - 0.35 * ((t * 2 + i * 0.3) % 1); });
      slam.at(q, 0, 2.95, 0.6); ctx.shake = q > 0 && q < 0.22 ? 0.12 : beat === 'trip' && t > tYank && t < tTrip ? 0.02 : 0;
      // a splash that jumps back up over the hole
      neckW.forEach(m => { m.visible = beat === 'early'; }); spl.forEach((b, i) => b.at(beat === 'early' && q < 0.5 ? (t * 1.25 + i * 0.25) % 1 * 0.85 : -1, (i - 1.5) * 0.7, L, 0.7));
      const gk = beat === 'early' ? smooth(tSpl + 0.62, tSpl + 0.74, t) * (1 - smooth(tSpl + 1.5, tSpl + 2.0, t)) : 0; glob.visible = gk > 0.01; glob.scale.set(Math.max(0.01, gk) * 0.9, Math.max(0.01, gk) * (1.2 + 0.1 * Math.sin(t * 30)), 0.5); globs.at(beat === 'early' ? t - tSpl - 0.66 : -1, HOLE[0] + 0.15, HOLE[1], 0.6);
      const gone = 1 - smooth(tOff, tOff + 0.2, t);
      nots.forEach(q => { const k = beat === 'none' || beat === 'hole' ? smooth(q.at - 0.12, q.at + 0.08, t) * gone : 0; q.g.visible = k > 0.01; q.g.position.set(1.75, q.y, 0.7); q.g.scale.setScalar(Math.max(0.01, q.s * (k + 0.2 * Math.sin(Math.PI * k)))); q.x.visible = k > 0.01 && t > q.at + 0.2; q.x.scale.setScalar(Math.max(0.01, gone)); });
      tagHole.show(beat === 'hole' ? K.fade(tHole, tHole + 0.2, tTube + 0.3, tTube + 0.5, t) : 0, 1.05, -2.45, 1.0); tagTube.show(beat === 'hole' ? smooth(tTube + 1.05, tTube + 1.25, t) : 0, 1.5, -0.55, 1.0); tagAir.show(beat === 'suck' ? smooth(W('suck', 'air') - 0.1, W('suck', 'air') + 0.1, t) : 0, beat === 'suck' ? 1.68 : 1.95, beat === 'suck' ? -0.85 : -2.75, 1.0);
      tagDia.show(beat === 'trip' ? smooth(W('trip', 'rubber') - 0.1, W('trip', 'rubber') + 0.12, t) * (t < tTrip ? 1 : 0) : 0, 1.5, 0.95, 1.0); tagValve.show(beat === 'trip' ? smooth(W('trip', 'valve') - 0.12, W('trip', 'valve') + 0.1, t) * (t < tSlam ? 1 : 0) : 0, -0.28, 2.3, 1.0); tagClick.show(q > 0 ? smooth(0, 0.1, q) : 0, beat === 'trip' ? 0.75 : beat === 'hook' ? 0.35 : 0.1, beat === 'trip' ? 1.5 : beat === 'hook' ? -2.55 : 0.35, 1.4);
    }
  };
}
