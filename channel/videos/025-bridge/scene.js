// 025 - How do you build a bridge in the middle of a river? One world: a river cut open at z = 0. The riverbed is y = 0, the surface is y = 5,
// and a box of steel sheets stands in the middle. Everything is driven by a few numbers: water level inside, sheets, braces, seal, pier, deck.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, shapeOf, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word;
  const WL = 5, BX = 2.1, BZ = -4.1, TOP = 6.0, SEAL = 0.95;
  const basic = K.basic;

  // ---------- sky, hills, riverbed ----------
  K.studio('#4aa8ec', '#d9f0ff', scene, { w: 1800, h: 420, y: 120, z: -190 }); scene.background = new THREE.Color('#d3ecfb');
  { const R = rng(3); for (let i = 0; i < 9; i++) { const w = 60 + R() * 50, h = 9 + R() * 12, p = []; for (let k = 0; k <= 16; k++) p.push([-w / 2 + w * k / 16, h * Math.sin(Math.PI * k / 16) ** 0.8]); K.flat(p, basic({ color: ['#8cc79a', '#76b588', '#9bd1a6'][i % 3], fog: false, side: THREE.DoubleSide }), (i - 4) * 38 + R() * 14, WL - 0.5, -150 - i * 1.5); }
    for (let i = 0; i < 26; i++) K.box(3 + R() * 3, 5 + R() * 13, 3, basic({ color: ['#f2ede2', '#c9d6e6', '#f3dcc2'][i % 3], fog: false }), -70 + i * 5.4 + R() * 3, WL + 3, -140, scene, false); }
  scene.add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf([[-140, 0], [260, 0], [260, -60], [-140, -60]])), lib.soil()));
  { const sand = new THREE.Mesh(new THREE.PlaneGeometry(140, 16), lib.std({ color: '#c9a873' })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0, -8); sand.receiveShadow = true; scene.add(sand); K.box(140, 0.14, 0.3, '#d8b881', 0, -0.05, -0.12, scene); }
  { const R = rng(9); for (let i = 0; i < 26; i++) { const s = 0.1 + R() * 0.22, x = (R() - 0.5) * 24; if (Math.abs(x) < BX + 0.35) continue; const m = K.ball(s, ['#9aa0a6', '#7f868d', '#b5a48c'][i % 3], x, s * 0.35, -0.3 - R() * 1.2, scene, 10); m.scale.y = 0.7; } }

  // ---------- water ----------
  const deep = K.canvasTex(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#58b6f0'); q.addColorStop(0.5, '#2f86cf'); q.addColorStop(1, '#1d5f9f'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const faceMat = basic({ map: deep, transparent: true, opacity: 0.8, depthWrite: false }), backMat = basic({ map: deep }), inMat = basic({ map: deep, transparent: true, opacity: 0.46, depthWrite: false });
  for (const s of [-1, 1]) { const m = K.rect(70 - BX, WL, faceMat, s * (BX + (70 - BX) / 2), WL / 2, 0.02); m.renderOrder = 2; }
  K.rect(160, WL, backMat, 0, WL / 2, -13);
  const surfMat = lib.std({ color: '#4fabe8', roughness: 0.35, side: THREE.DoubleSide }), surf = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z0 - z1), surfMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, WL, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m; };
  surf(-260, -BX, 0, -170); surf(BX, 260, 0, -170); surf(-BX, BX, BZ, -170);
  const plug = surf(-BX, BX, 0, BZ), inFace = K.rect(2 * BX, 1, inMat, 0, 0, 0.045, scene, 'bottom'); inFace.renderOrder = 2;
  const glints = instanced(ctx, new THREE.BoxGeometry(1, 0.02, 0.07), basic({ color: '#dff3ff', transparent: true, opacity: 0.75 }), 90), gR = rng(17), gP = Array.from({ length: 90 }, () => [(gR() - 0.5) * 60, -0.4 - gR() ** 1.6 * 46, 0.4 + gR() * 1.1, gR() * 6]);
  const foam = [-1, 1].map(s => K.box(60, 0.07, 0.08, basic({ color: '#e8f7ff' }), s * (BX + 30), WL + 0.01, 0.03, scene, false)), foamIn = K.box(2 * BX, 0.07, 0.08, basic({ color: '#e8f7ff' }), 0, WL, 0.04, scene, false);
  // fish, all outside the box
  const mkFish = c => { const g = K.group(), m = lib.std({ color: c, roughness: 0.5 }); const b = K.ball(0.2, m, 0, 0, 0, g, 16); b.scale.set(1.35, 0.8, 0.45); const tail = K.group(-0.24, 0, 0, g), q = K.add(new THREE.ConeGeometry(0.15, 0.24, 4), m, -0.09, 0, 0, tail); q.rotation.z = -Math.PI / 2; q.scale.z = 0.3; K.ball(0.045, '#ffffff', 0.15, 0.04, 0.075, g, 10); K.ball(0.024, '#111111', 0.17, 0.04, 0.11, g, 8); return { g, tail }; };
  const fish = [['#ff8a3c', -2.75, 2.1, 1], ['#ffd23f', 2.7, 1.5, -1], ['#ff6b8a', 2.95, 3.3, -1], ['#ff8a3c', -3.3, 3.6, 1], ['#ffd23f', -4.2, 1.0, 1], ['#ff6b8a', 4.4, 2.3, -1], ['#ff8a3c', 5.6, 3.7, -1], ['#ffd23f', -5.8, 2.6, 1], ['#ff8a3c', 8, 1.6, -1], ['#ff6b8a', -8.5, 3.2, 1]].map(q => ({ ...mkFish(q[0]), x: q[1], y: q[2], d: q[3] }));

  // ---------- the box of steel sheets ----------
  const rust = ['#b0653c', '#9a5430'], sheets = [];
  const nB = 10, wB = 2 * BX / nB; for (let i = 0; i < nB; i++) { const m = K.box(wB + 0.02, 7.8, 0.12, rust[i % 2], 0, 0, 0, scene); sheets.push({ m, x: -BX + wB * (i + 0.5), z: BZ + (i % 2 ? 0.16 : 0) }); }
  for (const s of [-1, 1]) { const g = K.group(); K.box(0.16, 7.8, -BZ, rust[1], 0, 0, 0, g); for (let k = 0; k < 5; k++) K.box(0.26, 7.8, 0.36, rust[0], 0, 0, -1.7 + k * 0.82, g); K.box(0.2, 7.8, 0.05, '#d9925f', 0, 0, -BZ / 2 + 0.03, g); sheets.push({ m: g, x: s * BX, z: BZ / 2, side: s }); }
  const order = [10, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11], SY = -1.8 + 3.9;       // sheets run from y -1.8 to 6.0
  const ghostF = K.box(2 * BX, 7.6, 0.06, lib.std({ color: '#e08a55', transparent: true, opacity: 0.35, depthWrite: false }), 0, SY, 0.062, scene, false); ghostF.renderOrder = 5;
  const hammer = K.group(); K.rbox(0.95, 0.62, 0.7, 0.08, '#ffc62e', 0, 0.36, 0, hammer); K.box(0.5, 0.2, 0.4, '#39415a', 0, 0.0, 0, hammer); const hRope = K.rod(0.035, '#20242c'), knock = [0, 1].map(i => K.burst({ n: 22, color: '#ffe27a', size: 0.06, speed: 4, life: 0.4, seed: 30 + i }));
  // the crane barge beside the box
  const barge = K.group(); K.box(6.4, 1.0, 3.6, '#39415a', 0, 0, 0, barge); K.box(6.5, 0.16, 3.7, '#ffc62e', 0, 0.52, 0, barge); K.rbox(1.7, 1.5, 1.7, 0.12, '#ffc62e', 0.6, 1.5, 0, barge); K.box(0.9, 0.7, 0.05, '#9fdcff', 0.4, 1.7, 0.87, barge); K.box(1.0, 0.9, 1.3, '#39415a', 1.8, 1.2, 0, barge);
  const tip = [0.0, 13.6, -2.4]; const boom = [-0.22, 0.22].map(dz => K.rod(0.07, '#ffc62e')), lace = Array.from({ length: 12 }, () => K.rod(0.035, '#ffc62e'));
  // ---------- braces ----------
  const or = lib.std({ color: '#ff9a1f', roughness: 0.5 }), brace = []; for (const y of [4.55, 2.75]) for (const z of [-0.45, -3.25]) { const g = K.group(); K.box(2 * BX - 0.16, 0.3, 0.3, or, 0, 0, 0, g); for (const s of [-1, 1]) K.box(0.14, 0.62, 0.62, '#39415a', s * (BX - 0.16), 0, 0, g); brace.push({ g, y, z }); }
  const push = Array.from({ length: 8 }, (_, i) => K.flat([[-0.42, 0.11], [0.06, 0.11], [0.06, 0.27], [0.42, 0], [0.06, -0.27], [0.06, -0.11], [-0.42, -0.11]], basic({ color: '#ffffff', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false }), 0, 0, 0.12)); push.forEach(m => { m.renderOrder = 6; });
  // ---------- seal, pumps, pier ----------
  const conc = lib.std({ map: lib.tex.concrete, color: '#eef0f2', roughness: 0.85 }), concS = conc.clone(), wetC = new THREE.Color('#87919a'), hardC = new THREE.Color('#eef0f2'), sealM = K.box(2 * BX - 0.1, 1, 4.1, concS, 0, 0, -1.96), mound = K.ball(1, concS, 0, 0, -0.5, scene, 24), pour = K.group(0, 0, 0.0); K.cyl(0.2, 0.2, 9, '#8b96a3', 0, 4.5, 0, pour, 20); K.cyl(0.75, 0.22, 0.8, '#ffc62e', 0, 7.0, 0, pour, 24);
  const upJ = instanced(ctx, new THREE.SphereGeometry(1, 10, 8), lib.std({ color: '#7cc8f7', roughness: 0.2, emissive: '#2f86cf', emissiveIntensity: 0.5 }), 120), upA = [-1.3, 0, 1.3].map(x => K.flat([[-0.13, -0.5], [-0.13, 0.05], [-0.32, 0.05], [0, 0.45], [0.32, 0.05], [0.13, 0.05], [0.13, -0.5]], basic({ color: '#7fd0ff', side: THREE.DoubleSide }), x, 0, 0.1)), noWay = K.cross(2.0, 0, 1.5, 0.6);
  const pumps = [-1, 1].map(s => { const g = K.group(s * 1.62, 0, -0.75); K.cyl(0.24, 0.24, 0.6, '#ffc62e', 0, 0.3, 0, g, 20); K.cyl(0.27, 0.27, 0.1, '#39415a', 0, 0.62, 0, g, 20); const hose = K.tube([[s * 1.62, 1.3, -0.75], [s * 1.62, 4, -0.75], [s * 1.66, 6.2, -0.75], [s * 2.0, 6.6, -0.75], [s * 2.36, 6.45, -0.75]], 0.09, '#2b3140', scene, { segs: 80 }); const jet = K.tube([[s * 2.36, 6.45, -0.75], [s * 2.62, 6.2, -0.75], [s * 2.82, 5.6, -0.75], [s * 2.9, 5.0, -0.75]], 0.11, basic({ color: '#a9dcff' }), scene, { segs: 40 }); const dots = K.dots(new THREE.CatmullRomCurve3([[s * 2.36, 6.45, -0.6], [s * 2.62, 6.2, -0.6], [s * 2.82, 5.6, -0.6], [s * 2.9, 5.0, -0.6]].map(p => new THREE.Vector3(...p))), 7, { r: 0.075, color: '#ffffff' }); return { g, hose, jet, dots }; });
  const PZ = -1.85, column = h => [h, 0][0];
  const pierAt = (x, parent) => { const g = K.group(x, 0, PZ, parent); K.box(2.9, 0.7, 2.6, conc, 0, SEAL + 0.35, 0, g); K.rbox(1.35, 6.0, 1.7, 0.2, conc, 0, SEAL + 0.7 + 2.9, 0, g); return g; };
  const foot = K.box(2.9, 0.7, 2.6, conc, 0, 0, PZ), col = K.box(1.35, 1, 1.7, conc, 0, 0, PZ), capM = K.group(0, 0, PZ), mkCap = p => { K.box(3.0, 0.42, 3.0, conc, 0, 0.55, 0, p); K.box(2.2, 0.42, 2.4, conc, 0, 0.14, 0, p); }; mkCap(capM);
  const bars = []; for (const x of [-0.52, -0.17, 0.17, 0.52]) for (const z of [-0.65, 0.65]) bars.push(K.cyl(0.035, 0.035, 1, '#c96a34', x, 0, PZ + z, scene, 8)); const ties = Array.from({ length: 12 }, () => K.box(1.16, 0.045, 1.42, '#c96a34', 0, 0, PZ));
  // ---------- the finished bridge ----------
  const SP = 9, XS = [-18, -9, 0, 9, 18, 27, 36, 45], CAPY = 6.9, ROAD = 8.35, others = XS.filter(x => x).map(x => { const g = pierAt(x, scene), c = K.group(0, CAPY, 0, g); mkCap(c); return { g, x }; });
  const segs = XS.map(x => { const g = K.group(x + SP / 2, 0, PZ); for (const z of [-1, 1]) K.box(SP, 0.62, 0.34, '#4a78b8', 0, 7.96, z * 0.95, g); K.box(SP, 0.22, 3.7, '#3a3f48', 0, 8.35, 0, g); for (const z of [-1, 1]) { K.box(SP, 0.5, 0.14, '#e8ebee', 0, 8.68, z * 1.82, g); } for (let k = 0; k < 4; k++) K.box(1.1, 0.03, 0.12, '#ffd84d', -3.4 + k * 2.25, 8.475, 0, g); return { g, x }; });
  const cars = [['#ff5a5a', 1], ['#ffd23f', -1], ['#4cc9f0', 1], ['#7ae582', -1], ['#ffffff', 1], ['#c77dff', -1]].map(([c, d], i) => { const g = K.group(); K.rbox(1.7, 0.46, 0.84, 0.14, c, 0, 0.42, 0, g); K.rbox(0.95, 0.42, 0.72, 0.13, '#d9f0ff', -0.08, 0.8, 0, g); K.rbox(0.8, 0.1, 0.74, 0.04, c, -0.08, 1.02, 0, g); for (const x of [-0.52, 0.52]) for (const z of [-0.4, 0.4]) { const w = K.cyl(0.19, 0.19, 0.12, '#1d2026', x, 0.2, z, g, 16); w.rotation.x = Math.PI / 2; } return { g, d, o: i * 6.1 }; });
  // ---------- crew ----------
  const crew = K.ducks(5, { hat: 'hard' }), boss = makeDuck(ctx); scene.add(boss.group);
  const tagSeal = K.tag('concrete', { h: 0.85, color: '#ffe14d' }), tagBed = K.tag('bottom of the river', { h: 0.4, color: '#7fd0ff' }), tagPier = K.tag('pier', { h: 0.85, color: '#ffe14d' }), splash = K.burst({ n: 46, color: '#bfe6ff', size: 0.08, speed: 3.2, g: 9, life: 1.1, up: 0.5, seed: 44 }), shower = K.spray({ n: 90, color: '#bfe6ff', seed: 6, spread: 0.7, floor: SEAL, len: 0.3, w: 0.05 });
  // a magnifying glass over the wet concrete: cement grains (grey) drink the water and grow crystals that lock together
  const LR = 1.25, lens = K.group(0, 1.08, 1.3), flatM = (color, o = {}) => basic({ color, depthTest: false, transparent: true, toneMapped: false, ...o }), lensAt = (m, order) => { m.renderOrder = order; return m; };
  const grains = [], needles = [], sips = []; { const R = rng(23); for (let n = 0; n < 4000 && grains.length < 15; n++) { const r = 0.13 + 0.17 * R(), a = R() * 6.283, d = Math.sqrt(R()) * (LR - r - 0.02), x = d * Math.cos(a), y = d * Math.sin(a); if (grains.every(g => Math.hypot(g.x - x, g.y - y) > g.r + r + 0.13)) grains.push({ x, y, r }); }
    grains.forEach(g => { for (let k = 0; k < 17; k++) { const a = (k + 0.7 * R()) / 17 * 6.283, L = 0.16 + 0.3 * R(), x = g.x + g.r * 0.9 * Math.cos(a), y = g.y + g.r * 0.9 * Math.sin(a), l = Math.min(L, Math.max(0, LR - 0.03 - Math.hypot(x, y)) + 0.0 * L); if (l > 0.05) needles.push({ x, y, a, l, d: R() }); } });
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * (LR - 0.1), x = d * Math.cos(a), y = d * Math.sin(a), g = grains.slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - p.r - Math.hypot(q.x - x, q.y - y) + q.r)[0]; if (Math.hypot(g.x - x, g.y - y) > g.r + 0.05) sips.push({ x, y, g, d: R(), ph: R() * 6 }); } }
  lens.add(lensAt(new THREE.Mesh(new THREE.CircleGeometry(LR, 64), flatM('#1f62ad')), 7));
  const needI = instanced(ctx, new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), flatM('#f4fbff'), needles.length), sipI = instanced(ctx, new THREE.CircleGeometry(1, 16), flatM('#6fd0ff'), sips.length), grainI = instanced(ctx, new THREE.CircleGeometry(1, 36), flatM('#8b95a0'), grains.length * 2); lens.add(needI.mesh, sipI.mesh, grainI.mesh); lensAt(needI.mesh, 8); lensAt(sipI.mesh, 8); lensAt(grainI.mesh, 9);
  lens.add(lensAt(new THREE.Mesh(new THREE.RingGeometry(LR - 0.02, LR + 0.13, 72), flatM('#ffc62e')), 10)); { const h = lensAt(new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.26), flatM('#ffc62e')), 10); h.position.set(-(LR + 0.52) * 0.707, -(LR + 0.52) * 0.707, 0); h.rotation.z = 0.785; lens.add(h); }
  const tagCry = K.tag('crystals', { h: 0.62, color: '#ffe14d' });

  // =============== timing and camera ===============
  const tWl = W('danger', 'walls') - 0.12, tFl = W('danger', 'its') - 0.02, S0 = tl.start('sheets') - 0.15, tAll = W('sheets', 'box') - 0.1, tLock = W('sheets', 'lock') - 0.12, tBr = W('brace', 'steel') - 0.15;
  const tTry = W('try', 'pump') - 0.1, tNope = W('try', 'nope') - 0.05, tUp = W('try', 'comes') - 0.3, tPour = W('seal', 'pour') - 0.1, tDry = W('hard', 'doesnt') - 0.25, tNow = W('pump', 'dry') - 0.3, tPump = W('pump', 'now') - 0.1, tLet = W('pier', 'let') - 0.05, D0 = tl.start('end') - 0.2, tRoad = W('end', 'road') - 0.45, tTop = W('end', 'top') - 0.15, tLoop = tl.duration - 0.36, SPLASH = 0.5;
  const pit = { pos: [1.3, 7.3, 16.6], look: [0, 2.45, -1], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, ...pit, blend: 0.01, push: 0.06 },
    { at: 'bottom', pos: [1.9, 3.4, 11.4], look: [0, 2.35, -1.1], fov: 34, blend: 0.55, push: 0.05 },
    { at: tFl, offset: 0, pos: [0.5, 2.3, 10.6], look: [0, 0.95, -0.8], fov: 34, blend: 0.22, push: 0.1 },
    { at: 'sheets', pos: [1.6, 9.0, 19.5], look: [0.2, 3.5, -1.5], fov: 34, blend: 0.01, push: 0.05 },
    { at: tLock, offset: 0, pos: [1.0, 7.6, 11.5], look: [0.5, 4.3, -3], fov: 34, blend: 0.4, push: 0.05 },
    { at: tAll, offset: 0, pos: [-6.4, 14.5, 14.5], look: [0, 3.0, -1.9], fov: 34, blend: 0.45, push: 0.05 },
    { at: 'brace', pos: [0.9, 6.8, 16.4], look: [0, 2.7, -1], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'try', pos: [0.9, 6.4, 17.4], look: [0, 2.5, -1], fov: 34, blend: 0.45, push: 0.03 },
    { at: tNope, offset: 0, pos: [0.6, 3.6, 12.6], look: [0, 1.75, -1], fov: 34, blend: 0.25, push: 0.06 },
    { at: 'seal', pos: [0.8, 5.6, 16.6], look: [0, 2.0, -1], fov: 34, blend: 0.4, push: 0.05 },
    { at: 'hard', pos: [0.5, 3.4, 11.5], look: [0, 1.9, -0.8], fov: 34, blend: 0.45, push: 0.05 },
    { at: 'pump', pos: [1.0, 7.0, 17.2], look: [0, 2.7, -1], fov: 34, blend: 0.01, push: 0.03 },
    { at: 'pier', pos: [1.7, 8.4, 19.0], look: [0, 3.5, -1], fov: 34, blend: 0.35, push: 0.02 },
    { at: 'end', pos: [-21, 15.5, 16.5], look: [8.5, 4.2, -3.2], fov: 40, blend: 0.8, push: 0.05 },
    { at: tTop + 0.35, offset: 0, pos: [-12.5, 12.4, 10.0], look: [2.4, 6.6, -2.4], fov: 38, blend: 0.8, push: 0.06 },
    { at: tLoop, offset: 0, ...pit, blend: 0.01, push: 0 },
  ]);

  // three jolts of the hammer: returns how far above its final spot a sheet is
  const drive = k => { if (k <= 0) return 12; if (k >= 1) return 0; if (k < 0.34) return lerp(10, 1.9, smooth(0, 1, k / 0.34)); const h = (k - 0.34) / 0.66 * 3, n = Math.floor(h), f = h - n; return 1.9 * (1 - (n + Math.min(1, Math.max(0, f - 0.55) / 0.12)) / 3); };

  return t => {
    if (t > tLoop) t -= tl.duration;                                               // the last frames are the opening again, so the replay has no seam
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook'), O = ['hook', 'bottom', 'danger', 'sheets', 'brace', 'try', 'seal', 'hard', 'pump', 'pier', 'end'], at = O.indexOf(beat), hook = beat === 'hook', pitNow = at < 3, late = beat === 'end'; ctx.shake = 0;

    // water level inside the box
    let L = WL; const dryL = SEAL + 0.02;
    if (pitNow) L = 0; if (beat === 'try') L = lerp(WL, 1.7, smooth(tTry, tNope - 0.05, t)) + 1.5 * smooth(tUp + 0.1, tl.end('try'), t); if (beat === 'seal') L = lerp(3.2, WL, smooth(tl.start('seal') - 0.2, tl.start('seal') + 0.25, t));
    if (beat === 'pump') { L = lerp(WL, dryL, smooth(tPump, tNow + 0.1, t)); if (t > tNow + 0.1) L = 0; } if (beat === 'pier') L = t < tLet ? 0 : lerp(dryL, WL, smooth(tLet, tLet + 0.6, t));
    const bob = 0.03 * Math.sin(t * 3); plug.visible = L > 0.1; plug.position.y = L + bob; inFace.visible = L > 0.1; inFace.scale.y = Math.max(0.01, L); foamIn.visible = L > 0.1; foamIn.position.y = L + bob; foam.forEach(f => { f.position.y = WL + bob; });
    glints.mesh.visible = true; gP.forEach((p, i) => { const x = ((p[0] + t * 0.8 + 90) % 60) - 30; if (Math.abs(x) < BX + 0.8 && p[1] > BZ - 0.3) { glints.hide(i); return; } glints.set(i, x, WL + 0.03, p[1], p[2] * (0.6 + 0.4 * Math.sin(t * 2 + p[3])), 0, 0, 0, 1, 1); }); glints.done();
    fish.forEach((f, i) => { const near = i < 4, x = near ? f.x + 0.16 * Math.sin(t * 1.1 + i) * f.d : ((f.x + f.d * t * 0.7 + 30) % 60 + 60) % 60 - 30; f.g.visible = near ? !late : Math.abs(x) > BX + 0.5 || late; f.g.position.set(x, f.y + 0.1 * Math.sin(t * 1.7 + i * 2), 0.22); f.g.rotation.y = f.d > 0 ? 0 : Math.PI; f.tail.rotation.y = 0.6 * Math.sin(t * 9 + i); f.g.scale.setScalar(near ? 1.15 : 1.4); });

    // sheets, hammer, barge
    const dt = (tAll - S0 - 0.45) / 12, dur = 0.95, hit = beat === 'sheets';
    let hx = 0, hz = BZ, hy = 30, hv = 0; sheets.forEach((q, i) => {
      const n = order.indexOf(i); let off = 0; if (hit) { const k = (t - S0 - n * dt) / dur; off = drive(k); if (k > 0.2 && k < 1) { hx = q.x; hz = q.z; hy = SY + 3.9 + off; hv = 1; } }
      if (beat === 'pier') off = 11 * smooth(tLet + 0.4 + n * 0.03, tLet + 1.0 + n * 0.03, t); if (late) off = 40;
      q.m.visible = off < 11.5; const sq = W('brace', 'squeezes'), squeeze = q.side && beat === 'brace' ? -q.side * 0.16 * (smooth(sq - 0.1, sq + 0.3, t) - smooth(tBr + 0.35, tBr + 0.55, t)) * (1 + 0.25 * Math.sin(t * 30)) : 0; q.m.position.set(q.x + squeeze, SY + off, q.z);
    });
    hammer.visible = hit && hv > 0; hRope.visible = hammer.visible; if (hammer.visible) { const j = 0.04 * Math.sin(t * 60); hammer.position.set(hx, hy + j, hz); hRope.between([hx, hy + 0.7, hz], tip); ctx.shake = 0.012; } knock.forEach((b, i) => b.at(hit && t < tAll ? (t - S0 + i * 0.13) % 0.27 : -1, hx, SY + 3.9 - 0.1, hz + 0.3));
    ghostF.visible = hit && t > tAll; ghostF.material.opacity = 0.45 * K.fade(tAll, tAll + 0.25, tl.end('sheets') - 0.3, tl.end('sheets') - 0.1, t);
    const bOn = at >= 3 && at <= 7, bx = 6.4; barge.visible = bOn; barge.position.set(bx, WL + 0.12 + bob, -3.2); const hv2 = bOn; boom.forEach((b, i) => { b.visible = hv2; if (hv2) b.between([bx - 0.3, WL + 1.6, -3.2 + (i ? 0.22 : -0.22)], [tip[0], tip[1], tip[2] + (i ? 0.1 : -0.1)]); }); lace.forEach((b, i) => { b.visible = hv2; if (hv2) { const a = i / 12, c = (i + 1) / 12, s = i % 2 ? 1 : -1, P = (k, z) => [lerp(bx - 0.3, tip[0], k), lerp(WL + 1.6, tip[1], k), lerp(-3.2, tip[2], k) + z * lerp(0.22, 0.1, k)]; b.between(P(a, s), P(c, -s)); } });
    // pressure arrows, braces
    const pk = beat === 'brace' ? smooth(W('brace', 'river') - 0.1, W('brace', 'river') + 0.15, t) : beat === 'danger' ? K.fade(tWl - 0.15, tWl + 0.05, tFl - 0.12, tFl, t) : 0; push.forEach((m, i) => { const s = i % 2 ? 1 : -1, y = 0.7 + Math.floor(i / 2) * 1.15; m.visible = pk > 0.02; m.position.set(s * (BX + (beat === 'danger' ? 0.1 : 0.62) - 0.14 * ((t * 2.2 + i * 0.1) % 1)), y, 0.14); m.scale.set(-s * pk, pk, 1); });
    brace.forEach((b, i) => { const a = tBr + i * 0.22; let y = b.y, v = beat !== 'sheets' && !late; if (beat === 'brace') { v = t > a - 0.02; y = b.y + 7 * (1 - smooth(a, a + 0.28, t)); } if (beat === 'pier') y = b.y + 10 * smooth(tLet - 0.25 + i * 0.05, tLet + 0.45, t); b.g.visible = v && y < b.y + 8; b.g.position.set(0, y, b.z); });
    // the river pushing up from below: against the finished floor, or straight through when there isn't one
    const fl = beat === 'danger' ? smooth(tFl, tFl + 0.15, t) : 0, plugK = beat === 'pump' ? K.fade(W('pump', 'plugs') - 0.1, W('pump', 'plugs') + 0.1, tPump + 0.1, tPump + 0.3, t) : 0, boil = beat === 'try' ? smooth(tUp, tUp + 0.25, t) : 0, upk = Math.max(fl, plugK, boil);
    upA.forEach((m, i) => { m.visible = upk > 0.02; m.position.y = boil > 0 ? -0.75 + 0.18 * Math.sin(t * 9 + i) : -0.42 + 0.16 * Math.abs(Math.sin(t * 8 + i * 0.6)); m.scale.setScalar(Math.max(0.01, upk) * 1.15); });
    for (let i = 0; i < 120; i++) { if (boil < 0.02 && (fl < 0.02 || i > 47)) { upJ.hide(i); continue; } const k = (t * 1.6 + (i * 0.618) % 1) % 1; if (fl > 0) { const s = i % 2 ? 1 : -1, w = 0.35 * ((i * 0.377) % 1); upJ.set(i, s * (1.93 - k * w), SEAL + 0.02 + (0.5 + 1.1 * ((i * 0.27) % 1)) * 4 * k * (1 - k) * 0.6, -0.1 - (i % 6) * 0.3, (0.035 + 0.045 * ((i * 7) % 5) / 5) * fl); continue; } const b = (i % 3) - 1; upJ.set(i, b * 1.3 + 0.5 * Math.sin(i * 2.4) * k, 0.05 + 2.7 * k * (1.25 - k), -0.5 - (i % 5) * 0.35 + 0.3, (0.05 + 0.08 * ((i * 7) % 5) / 5) * boil); } upJ.done(); noWay.visible = beat === 'try' && t > tNope; if (noWay.visible) noWay.scale.setScalar(1 + 0.5 * Math.exp(-(t - tNope) * 12)); noWay.position.y = 2.1;
    let sk = pitNow || at > 6 ? 1 : 0; const pEnd = tl.end('seal') - 0.12; if (beat === 'seal') sk = clamp01((t - tPour - 0.25) / (pEnd - tPour - 0.25)); sealM.visible = sk > 0.03; const sh = (SEAL + 0.3) * smooth(0, 1, sk); sealM.scale.y = Math.max(0.01, sh); sealM.position.y = -0.3 + sh / 2 + 0.025 * fl * Math.sin(t * 55); mound.visible = sk > 0 && sk < 0.985; mound.position.y = -0.3 + sh * 0.9; mound.scale.set(0.5 + 1.1 * Math.min(1, sk * 2), 0.3 * (1 - sk) + 0.12, 0.62); ctx.shake = Math.max(ctx.shake, 0.03 * fl * Math.exp(-Math.max(0, t - tFl) * 1.5));
    concS.color.copy(wetC).lerp(hardC, beat === 'seal' ? 0 : beat === 'hard' ? smooth(W('hard', 'hard') - 0.25, W('hard', 'hard') + 0.2, t) : 1);
    const pk2 = beat === 'seal' ? smooth(tl.start('seal') - 0.15, tPour + 0.12, t) : 0; pour.visible = pk2 > 0.01 && t < tl.end('seal'); pour.position.y = lerp(9, 0.35 + sh, pk2); tagSeal.show(beat === 'seal' ? smooth(W('seal', 'concrete') - 0.05, W('seal', 'concrete') + 0.2, t) : 0, 0, -1.2, 0.6);
    // the magnifying glass
    const lk = beat === 'hard' ? smooth(tDry - 0.15, tDry + 0.12, t) : 0; lens.visible = lk > 0.01; tagCry.show(beat === 'hard' ? smooth(W('hard', 'with') - 0.1, W('hard', 'with') + 0.12, t) : 0, 0, 0.3, 1.5);
    if (lens.visible) { lens.scale.setScalar(0.8 * lk * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, lk)))); const G0 = tDry + 0.15, G1 = tl.end('hard') - 0.35; grains.forEach((g, i) => { const k = 1 + 0.03 * Math.sin(t * 6 + i); grainI.set(2 * i, g.x, g.y, 0, g.r * k); grainI.set(2 * i + 1, g.x - g.r * 0.25, g.y + g.r * 0.25, 0.001, g.r * 0.3); }); needles.forEach((n, i) => { const a = G0 + n.d * (G1 - G0) * 0.7, k = smooth(a, a + 0.45, t); if (k < 0.01) { needI.hide(i); return; } needI.set(i, n.x, n.y, 0, n.l * k, 0, 0, n.a, 0.034, 1); }); sips.forEach((q, i) => { const a = G0 - 0.1 + q.d * (G1 - G0) * 0.75, k = smooth(a, a + 0.4, t), x = lerp(q.x, q.g.x, k) + 0.03 * Math.sin(t * 5 + q.ph) * (1 - k), y = lerp(q.y, q.g.y, k) + 0.03 * Math.cos(t * 4 + q.ph) * (1 - k); if (k > 0.98) sipI.hide(i); else sipI.set(i, x, y, 0, 0.052 * (1 - 0.4 * k)); }); grainI.done(); needI.done(); sipI.done(); }
    // pumps
    const on = pitNow ? 1 : beat === 'try' ? smooth(tTry - 0.3, tTry - 0.05, t) : beat === 'pump' ? smooth(tPump - 0.25, tPump, t) : beat === 'pier' ? 1 - smooth(tl.start('pier') + 0.3, tl.start('pier') + 0.5, t) : 0; pumps.forEach(p => { p.g.visible = p.hose.visible = on > 0.02; p.g.position.y = beat === 'try' ? 0.02 : SEAL; const j = on > 0.9 && (pitNow || beat === 'pump' || (beat === 'try' && t < tUp)); p.jet.visible = j; p.dots.flow(t * 5 + 9, 0, 1, j ? 1 : 0); });
    // the pier: steel first, concrete right behind it
    const PT = 7.05, k = pitNow ? 0.3 + 0.02 * t : beat === 'pier' ? 0.02 + 0.98 * smooth(tl.start('pier') - 0.2, tLet - 0.05, t) : late ? 1 : 0, h = (PT - SEAL - 0.7) * clamp01(k * 1.06 - 0.06), fk = clamp01(k * 9); foot.visible = k > 0.005; foot.scale.y = Math.max(0.01, fk); foot.position.y = SEAL + 0.35 * fk; col.visible = h > 0.02; col.scale.y = Math.max(0.01, h); col.position.y = SEAL + 0.7 + h / 2;
    const bt = Math.min(PT - 0.1, SEAL + 0.7 + h + 1.5 * clamp01(k * 6)), bv = k > 0.03 && k < 0.985; bars.forEach(b => { b.visible = bv; const len = Math.max(0.05, bt - SEAL - 0.5); b.scale.y = len; b.position.y = SEAL + 0.5 + len / 2; }); ties.forEach((m, i) => { const y = SEAL + 1.0 + i * 0.5; m.visible = bv && y < bt - 0.1 && y > SEAL + 0.7 + h; m.position.y = y; });
    const ck = beat === 'pier' ? smooth(tLet - 0.25, tLet + 0.1, t) : late ? 1 : 0; capM.visible = ck > 0.01; capM.position.y = CAPY + 3 * (1 - ck); tagPier.show(beat === 'pier' ? smooth(W('pier', 'pier') - 0.05, W('pier', 'pier') + 0.2, t) : 0, 0, 1.75, 0.7);
    // the rest of the bridge
    others.forEach((o, i) => { const a = D0 + 0.05 + i * 0.08, q = late ? smooth(a, a + 0.45, t) : 0; o.g.visible = q > 0.01; o.g.position.y = -9 * (1 - q); }); segs.forEach((s, i) => { const a = tRoad + i * 0.11, q = late ? smooth(a, a + 0.35, t) : 0; s.g.visible = q > 0.01; s.g.position.y = 9 * (1 - q); });
    cars.forEach((c, i) => { const v = late && t > tTop; c.g.visible = v; const x = (((c.d * (t * 6.5 + c.o)) % 40) + 40) % 40 - 17; c.g.position.set(x, ROAD + 0.11, PZ + (c.d > 0 ? 0.85 : -0.85)); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; c.g.scale.setScalar(1.15 * (v ? smooth(tTop, tTop + 0.25, t) : 0.01) + 0.001); });

    // the crew
    crew.show(true); const dry = pitNow || (beat === 'pump' && t > tNow - 0.15) || beat === 'pier', scare = 0.32 * K.hop(tFl + 0.02, tFl + 0.4, t), spots = [[-1.45, -2.9, 0.5], [1.5, -2.6, 2.6], [-0.95, -0.65, -0.4], [1.0, -0.55, 3.6], [1.55, -1.6, 2.2]];
    spots.forEach((p, i) => {
      if (dry) { const a = tNow - 0.1 + i * 0.08, fall = beat === 'pump' ? 1 - smooth(a, a + 0.4, t) : 0, out = beat === 'pier' ? smooth(tLet - 0.5 + i * 0.04, tLet - 0.05 + i * 0.04, t) : 0; crew.set(i, p[0], SEAL + 0.12 * Math.abs(Math.sin(t * 6 + i * 1.3)) + (beat === 'danger' ? scare * (0.8 + 0.15 * i) : 0) + 6 * fall + 7 * out, p[1], 0.82, p[2], 0.16 * Math.sin(t * 6 + i * 1.3)); } else if (bOn && i < 2) crew.set(i, bx - 2.4 + i * 0.95, WL + 0.72 + bob + 0.1 * Math.abs(Math.sin(t * 5 + i)), -2.2, 1.0, 3.3, 0); else crew.hide(i);
    }); crew.done();
    const wet = hook ? t - SPLASH : -1; splash.at(wet, -1.55, TOP - 0.1, -0.5); shower.at(t, -1.5, TOP, -0.6, hook && wet > 0 && wet < 1.1 ? 1 : 0, wet);
    boss.group.visible = dry; const jf = beat === 'pump' ? 1 - smooth(tNow - 0.1, tNow + 0.35, t) : 0, jo = beat === 'pier' ? smooth(tLet - 0.45, tLet, t) : 0; boss.group.position.set(pitNow ? -0.15 : beat === 'pump' ? 0 : -0.1, SEAL + 6 * jf + 7 * jo + (beat === 'danger' ? scare : 0) + 0.35 * (hook ? K.hop(SPLASH + 0.1, SPLASH + 0.5, t) : beat === 'bottom' ? K.hop(W('bottom', 'standing'), W('bottom', 'standing') + 0.35, t) : K.hop(tNow + 0.4, tNow + 0.7, t)), beat === 'pump' || pitNow ? -0.4 : -0.35); boss.group.rotation.set(0, hook ? (t < SPLASH ? -1.1 : -2.0) : beat === 'danger' && t > tFl ? -1.6 : -1.25, beat === 'danger' ? 0.12 * Math.sin(t * 30) * fl : 0); boss.group.scale.setScalar(beat === 'pump' ? 1.3 : 1.25);
    tagBed.show(beat === 'bottom' ? smooth(W('bottom', 'bottom') - 0.1, W('bottom', 'bottom') + 0.15, t) : 0, 0, 3.55, 0.8);
  };
}
