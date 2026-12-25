// 029 - What happens if you flush a plane toilet while you're sitting on it? L: the lavatory, with the toilet cut open (or whole, for the
// seat shots), P: a chubby plane cut open, flying through thin air. The plane's nose points right, so its tank is on the left.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, PI = Math.PI;
  scene.background = new THREE.Color('#9fd2f4');
  const steel = lib.std({ color: '#c3ccd6', roughness: 0.28, metalness: 0.55, side: THREE.DoubleSide }), white = lib.std({ color: '#f7f9fc', roughness: 0.45, side: THREE.DoubleSide });
  const half = (pts, mat, parent, cut = true, seg = 44) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg, cut ? PI / 2 : 0, cut ? PI : 2 * PI), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // =============== L: the lavatory ===============
  const L = K.group(), RIM = 1.75;
  K.box(9, 11, 0.3, '#dfe7ef', 0, 5.5, -2.1, L); K.box(9, 0.3, 4.2, '#5b6b80', 0, -0.15, -0.2, L); K.box(9, 0.16, 0.5, '#f6b73c', 0, -0.32, 1.72, L);
  for (const x of [-2.55, 2.55]) K.box(0.07, 11, 0.06, '#b9c6d4', x, 5.5, -1.93, L); K.box(9, 0.09, 0.07, '#b9c6d4', 0, 4.1, -1.93, L);
  { const w = K.group(-1.55, 5.75, -1.92, L); K.rbox(1.35, 1.8, 0.14, 0.5, '#ffffff', 0, 0, 0, w); K.rbox(1.05, 1.5, 0.16, 0.42, basic({ color: '#63b6f2' }), 0, 0, 0.02, w); for (const [x, y, r] of [[-0.25, -0.35, 0.2], [0.02, -0.28, 0.27], [0.28, -0.38, 0.17]]) K.ball(r, basic({ color: '#ffffff' }), x, y, 0.1, w, 14).scale.z = 0.1; }
  const clock = K.group(1.5, 5.8, -1.85, L); { K.cyl(0.78, 0.78, 0.12, '#1d2a44', 0, 0, 0, clock, 40).rotation.x = PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(0.67, 40), basic({ color: '#ffffff' })); f.position.z = 0.08; clock.add(f); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; K.rect(0.06, 0.14, '#1d2a44', Math.sin(a) * 0.55, Math.cos(a) * 0.55, 0.09, clock).rotation.z = -a; } }
  const hands = [[0.09, 0.34, '#1d2a44'], [0.06, 0.54, '#e8392f']].map(([w, l, c], i) => { const g = K.group(0, 0, 0.1 + i * 0.01, clock); K.rect(w, l, c, 0, -0.05, 0, g, 'bottom'); return g; });
  // under the floor: the pipe to the tail
  K.box(9, 3.4, 0.2, '#2c3a50', 0, -1.95, -1.4, L); for (let i = -2; i <= 2; i++) K.box(0.16, 3.2, 0.3, '#41536e', i * 1.9 + 0.95, -1.9, -1.2, L);
  const PY = -1.35, pipePts = [[0, 0.52, 0], [0, -0.35, 0], [-0.12, -0.95, 0], [-0.75, PY, 0], [-2.2, PY, 0], [-6, PY, 0]], pipe = K.tube(pipePts, 0.27, lib.std({ color: '#9fd8ff', transparent: true, opacity: 0.38, roughness: 0.2, depthWrite: false }), L, { radial: 18 }), pipeC = new THREE.CatmullRomCurve3(pipePts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5); pipe.renderOrder = 3;
  for (const x of [-1.5, -3.3]) K.cyl(0.33, 0.33, 0.16, steel, x, PY, 0, L, 24).rotation.z = PI / 2;
  // the toilet: a cut one and a whole one share the same shapes
  const inner = [[0.24, 0.55], [0.3, 0.6], [0.55, 0.78], [0.82, 1.15], [0.94, 1.55], [0.98, RIM]], outer = [[0.98, RIM], [1.14, RIM], [1.16, 1.5], [1.05, 0.95], [0.86, 0.45], [0.8, 0]];
  const mk = cut => { const g = K.group(0, 0, 0, L); half(inner, steel, g, cut); half(outer, white, g, cut); if (cut) for (const s of [-1, 1]) { const sh = new THREE.Shape([...inner, ...outer, [0.24, 0]].map(p => new THREE.Vector2(p[0] * s, p[1]))); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), basic({ color: '#8d9bab', side: THREE.DoubleSide })); m.position.z = 0.002; g.add(m); } return g; };
  const cutT = mk(true), fullT = mk(false); const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.075, 14, 60), basic({ color: '#ff3b30', toneMapped: false })); rimGlow.rotation.x = PI / 2; rimGlow.position.y = RIM + 0.03; L.add(rimGlow);
  // the seat: a horseshoe on four little feet, hinged at the back
  const hinge = K.group(0, RIM + 0.2, -1.02, L), seatG = K.group(0, 0, 1.02, hinge); { const a0 = -PI / 2 + 0.42, a1 = 1.5 * PI - 0.42, sh = new THREE.Shape(); sh.absarc(0, 0, 1.2, a0, a1, false); sh.absarc(0, 0, 0.72, a1, a0, true); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 40 }); const m = new THREE.Mesh(g, lib.std({ color: '#38b6c9', roughness: 0.35 })); m.rotation.x = -PI / 2; m.position.y = 0; m.castShadow = true; seatG.add(m); for (const [x, z] of [[-0.95, 0.45], [0.95, 0.45], [-0.75, -0.7], [0.75, -0.7]]) K.cyl(0.08, 0.08, 0.16, '#22303f', x, -0.12, z, seatG, 12); }
  K.cyl(0.07, 0.07, 1.5, '#8d9bab', 0, RIM + 0.2, -1.08, L, 12).rotation.z = PI / 2;
  const valve = K.group(0, 0.5, 0, L); K.cyl(0.31, 0.31, 0.09, '#ff8a1c', 0, 0, 0, valve, 26); K.box(0.6, 0.07, 0.2, '#c96a10', 0.55, 0, 0, valve);
  const btn = K.group(1.72, 2.75, -1.85, L); K.rbox(0.95, 0.95, 0.14, 0.2, '#ffffff', 0, 0, 0, btn); const btnTop = K.cyl(0.32, 0.32, 0.16, lib.std({ color: '#2a7bff', roughness: 0.4 }), 0, 0, 0.12, btn, 30); btnTop.rotation.x = PI / 2; const btnGl = K.glow('#6fb4ff', 2.6, 1.72, 2.75, -1.5, L);
  // paper on a roll, pulled into the bowl
  const roll = K.group(2.0, 3.95, -1.5, L); K.cyl(0.36, 0.36, 0.62, '#ffffff', 0, 0, 0, roll, 30).rotation.x = PI / 2; K.cyl(0.13, 0.13, 0.64, '#b98a5a', 0, 0, 0.01, roll, 20).rotation.x = PI / 2;
  const NP = 64, paper = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), lib.std({ color: '#ffffff', roughness: 0.9 }), NP); L.add(paper.mesh);
  const setPaper = (t, k, x1 = 0, y1 = 1.0) => { paper.mesh.visible = k > 0.01; if (k <= 0.01) return; const f = u => { const w = 0.16 * Math.sin(u * 15 - t * 26) * Math.sin(PI * u); return [lerp(1.72, x1, u) + 0.55 * Math.sin(PI * u) * (1 - u) + w * 0.5, lerp(3.75, y1, u ** 1.35) + 0.5 * Math.sin(PI * u) + w, lerp(-1.4, 0.3, u)]; }; for (let i = 0; i < NP; i++) { const u = i / NP * k, a = f(u), b = f(u + k / NP), dx = b[0] - a[0], dy = b[1] - a[1]; paper.set(i, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], Math.hypot(dx, dy) * 1.15, 0, 0, Math.atan2(dy, dx), 0.025, 0.5); } paper.done(); };
  // air: streaks that rush into the bowl, and dots that go down the pipe
  const NA = 90, air = instanced(ctx, new THREE.BoxGeometry(1, 0.045, 0.045), basic({ color: '#ffffff', transparent: true, opacity: 0.8, toneMapped: false }), NA), aR = rng(8), aS = Array.from({ length: NA }, () => { const a = aR() * PI * 1.1 - 0.05 * PI, r = 3.4 + aR() * 2.6; return [Math.cos(a) * r, RIM + 0.5 + Math.sin(a) * r, -0.8 + aR() * 2.4, aR(), 0.8 + 0.5 * aR()]; }); L.add(air.mesh);
  const setAir = (t, k, { y1 = RIM - 0.1, sp = 2.1, spread = 0.75 } = {}) => { air.mesh.visible = k > 0.01; if (k <= 0.01) return; aS.forEach((s, i) => { const u = (t * sp * s[4] + s[3]) % 1, q = u * u, q2 = Math.min(1, (u + 0.07) ** 2), ex = s[0] / 6 * spread, x = lerp(s[0], ex, q), y = lerp(s[1], y1, q), x2 = lerp(s[0], ex, q2), y2 = lerp(s[1], y1, q2); if (i / NA > k) { air.hide(i); return; } air.set(i, x, y, lerp(s[2], 0.25, q), Math.max(0.08, Math.hypot(x2 - x, y2 - y)) * Math.min(1, u * 6), 0, 0, Math.atan2(y2 - y, x2 - x), Math.min(1, u * 5), 1); }); air.done(); };
  const pDots = K.dots(pipeC, 34, { r: 0.085, color: '#ffffff', parent: L }), blobs = instanced(ctx, new THREE.SphereGeometry(1, 14, 10), basic({ color: '#2f8bff', toneMapped: false }), 14); L.add(blobs.mesh);
  // gap arrows (air slipping in under the seat), the plunger, tags, helpers
  const arrows = instanced(ctx, new THREE.ConeGeometry(0.5, 1, 4), basic({ color: '#3dff8f', toneMapped: false }), 8), tails = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), basic({ color: '#3dff8f', toneMapped: false }), 8); L.add(arrows.mesh); L.add(tails.mesh);
  const T = (s, h, color) => K.tag(s, { h, color, parent: L }), t2h = T('stuck for 2 hours', 0.64, '#ffe14d'), tAir = T('air', 0.75, '#8df0ff'), tDoor = T('little door', 0.42, '#ffc46b'), tFlush = T('flush', 0.6, '#ffffff'), tGap = T('gap', 0.55, '#7dffb0'), tFake = T('FAKE', 1.25, '#ff6a5e'), tUp = T('seat up', 0.66, '#ff8a7e'), tDown = T('seat down', 0.62, '#7dffb0'), tSeal = T('sealed', 0.66, '#ff8a7e');
  const duck = makeDuck(ctx); duck.group.children.slice(-3).forEach(m => { m.visible = false; }); L.add(duck.group); const brow = [-1, 1].map(s => { const b = K.box(0.05, 0.03, 0.13, '#5a3a00', 0.42, 0.875, 0.1 * s, duck.group); return b; });
  const crew = K.ducks(3, { hat: 'hard', parent: L }), rope = K.rod(0.06, '#c8925a', L), pow = K.burst({ n: 44, color: '#ffe14d', size: 0.12, speed: 6, g: 7, life: 0.7, seed: 12, parent: L }), pow2 = K.burst({ n: 44, color: '#ff5a4d', size: 0.13, speed: 6.5, g: 7, life: 0.75, seed: 15, parent: L }), cross = K.cross(3.6, 0, 3.2, 3, L);
  const plung = K.group(0, 0, 0, L); { const m = new THREE.Mesh(new THREE.LatheGeometry([[0.95, 0], [1.0, 0.1], [0.9, 0.5], [0.55, 0.85], [0.2, 0.98], [0, 1.0]].map(p => new THREE.Vector2(...p)), 40), lib.std({ color: '#e2452f', roughness: 0.45, side: THREE.DoubleSide })); m.castShadow = true; plung.add(m); K.cyl(0.1, 0.1, 2.9, '#d6a261', 0, 2.4, 0, plung, 16); }

  // =============== P: the plane ===============
  const P = K.group(); K.studio('#2f7fd8', '#bfe4fb', P, { z: -46, w: 170, h: 100, y: 6 });
  const cl = instanced(ctx, new THREE.SphereGeometry(1, 16, 12), basic({ color: '#ffffff', fog: false }), 60), cR = rng(6), cP = []; for (let c = 0; c < 10; c++) { const x = cR() * 60, y = -13 + (c % 5) * 5.6 + cR() * 2, z = -30 + cR() * 12, s = 1 + cR() * 0.9; for (let k = 0; k < 6; k++) cP.push([x + (k - 2.5) * 1.25 * s, y + cR() * 0.8, z, s * (1 - Math.abs(k - 2.5) * 0.2)]); } P.add(cl.mesh);
  const pl = K.group(0, 0, 0, P), shell = K.group(0, 0, 0, pl), R0 = 1.75, prof = [[0.03, -5.2], [0.4, -4.7], [0.85, -3.8], [1.35, -2.6], [R0, -1.2], [R0, 2.2], [1.6, 3.0], [1.25, 3.7], [0.7, 4.2], [0.03, 4.4]];
  { const m = half(prof, lib.std({ color: '#ffffff', roughness: 0.4, side: THREE.DoubleSide }), shell, true, 60); m.rotation.z = -PI / 2; const edge = new THREE.Shape([...prof.map(p => [p[1], p[0]]), ...prof.slice().reverse().map(p => [p[1], -p[0]])].map(p => new THREE.Vector2(...p))), hole = new THREE.Path([...prof.map(p => [p[1] * 0.965, p[0] * 0.93]), ...prof.slice().reverse().map(p => [p[1] * 0.965, -p[0] * 0.93])].map(p => new THREE.Vector2(...p))); edge.holes.push(hole); const e = new THREE.Mesh(new THREE.ShapeGeometry(edge), basic({ color: '#ff8a1c', side: THREE.DoubleSide })); e.position.z = 0.01; shell.add(e);
    for (let i = 0; i < 6; i++) K.rbox(0.42, 0.56, 0.1, 0.18, basic({ color: '#7cc6f7' }), -1.0 + i * 0.78, 0.55, -R0 * 0.93, shell); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), basic({ color: '#e8eef5' })); back.visible = false; pl.add(back);
  K.box(6.7, 0.12, 2.4, '#5b6b80', 0.1, -0.62, -0.9, pl); { const f = new THREE.Shape([[-5.15, 0.15], [-5.5, 2.75], [-4.5, 2.75], [-3.0, 1.15]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }); K.add(g, '#ff8a1c', 0, 0, -0.3, pl); const w = new THREE.Shape([[-0.6, 0], [1.6, 0], [-0.9, 3.4], [-1.9, 3.4]].map(p => new THREE.Vector2(...p))), wg = new THREE.ExtrudeGeometry(w, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), wm = K.add(wg, '#dfe7ef', 0.4, -0.55, -1.6, pl); wm.rotation.x = -PI / 2 + 0.25; }
  const seats = K.ducks(4, { hat: 'none', parent: pl }); [1.05, 1.85, 2.65].forEach(x => { K.rbox(0.18, 0.95, 0.9, 0.08, '#2f6fd6', x - 0.42, -0.1, -0.55, pl); K.rbox(0.6, 0.18, 0.9, 0.07, '#2f6fd6', x - 0.1, -0.45, -0.55, pl); });
  // its toilet, pipe and tank
  K.box(0.1, 2.0, 1.4, '#b9c6d4', 0.1, 0.42, -0.95, pl); K.box(0.1, 2.0, 1.4, '#b9c6d4', -1.65, 0.42, -0.95, pl); const mt = K.group(-0.78, -0.56, -0.35, pl); mt.scale.setScalar(0.42); half(inner, steel, mt, true); half(outer, white, mt, true); K.cyl(1.2, 1.2, 0.12, '#38b6c9', 0, RIM + 0.12, -0.2, mt, 30).scale.z = 0.8;
  const pp = [[-0.78, -0.35, -0.35], [-0.78, -0.75, -0.2], [-0.95, -1.05, -0.1], [-1.5, -1.05, -0.05], [-2.4, -0.72, -0.05], [-3.0, -0.45, -0.05]], pPipe = K.tube(pp, 0.13, lib.std({ color: '#9fd8ff', transparent: true, opacity: 0.5, depthWrite: false }), pl, { radial: 14 }), pC = new THREE.CatmullRomCurve3(pp.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5); pPipe.renderOrder = 3;
  const tank = K.group(-3.45, -0.25, -0.1, pl); { const m = K.cyl(0.55, 0.55, 1.05, lib.std({ color: '#7f95ad', roughness: 0.35, transparent: true, opacity: 0.55 }), 0, 0, 0, tank, 30); m.rotation.z = PI / 2; m.renderOrder = 4; } const tankFill = K.ball(0.46, basic({ color: '#2f8bff' }), 0, 0, -0.02, tank, 20), tankGl = K.glow('#6fb4ff', 3, -3.45, -0.25, 0.6, pl), pBlob = Array.from({ length: 5 }, (_, i) => K.ball(0.14 - i * 0.012, basic({ color: '#2f8bff', toneMapped: false }), 0, 0, 0, pl, 14)), pAir = K.dots(pC, 16, { r: 0.05, color: '#ffffff', parent: pl });
  // thin air outside, thick air inside
  const oR = rng(21), out = instanced(ctx, new THREE.SphereGeometry(0.11, 10, 8), basic({ color: '#ffffff', toneMapped: false }), 22), oP = Array.from({ length: 22 }, (_, i) => { let y = -7 + oR() * 15; if (Math.abs(y) < 3.4) y = (y < 0 ? -3.6 : 3.8) - (y < 0 ? 1 : -1) * oR() * 3; return [oR() * 16, y, 0.4 + oR()]; }); P.add(out.mesh);
  const ins = instanced(ctx, new THREE.SphereGeometry(0.075, 10, 8), basic({ color: '#23a7ff', toneMapped: false }), 110), iP = Array.from({ length: 110 }, () => [-2.2 + oR() * 5.4, -0.45 + oR() * 1.85, 0.12 + oR() * 0.3, oR() * 6]); pl.add(ins.mesh);
  const TP = (s, h, color) => K.tag(s, { h, color, parent: P }), tThin = TP('thin air', 1.15, '#ffffff'), tFull = TP('full of air', 1.05, '#8df0ff'), tTank = TP('tank', 1.05, '#8df0ff');

  // =============== timing and camera ===============
  const S2 = tl.start('story') - 0.2, tStuck = W('story', 'stuck') - 0.05, tTwo = W('story', 'two') - 0.1, tAirW = W('air', 'flushes') - 0.05, B0 = tl.start('balloon') - 0.2, tThinW = W('balloon', 'thin') - 0.1, tBlow = W('balloon', 'blow') - 0.1, tBal = W('balloon', 'balloon') - 0.1;
  const D0 = tl.start('door') - 0.2, tHit = W('door', 'flush') - 0.05, tOpen = W('door', 'opens') - 0.12, tLit = W('door', 'little') - 0.12, tAll = W('door', 'all') - 0.1, tOut = W('door', 'toilet') - 0.1, T0 = tl.start('tank') - 0.2, tDrag = W('tank', 'drags') - 0.05, tTankW = W('tank', 'tank') - 0.05, SE = tl.start('seal') - 0.2, tSealW = W('seal', 'seal') - 0.12, tSeat = W('seal', 'seat') - 0.25, tGaps = W('seal', 'gaps') - 0.1, tSlip = W('seal', 'slips') - 0.15;
  const F0 = tl.start('fake') - 0.2, tFk = W('fake', 'fake') - 0.08, U0 = tl.start('up') - 0.2, tHurt = W('up', 'hurt') - 0.05, tSat = W('up', 'sat') - 0.1, tUpW = W('up', 'seat') - 0.12, E0 = tl.start('end') - 0.2, tDn = W('end', 'down') - 0.12, tLoop = tl.duration - 0.36;
  const hookCam = { pos: [0.5, 3.5, 13.2], look: [0, 3.05, 0], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, ...hookCam, blend: 0.01, push: 0.07 },
    { at: 'story', pos: [-0.9, 3.9, 16.4], look: [-0.45, 3.55, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'air', pos: [0.8, 2.7, 10.4], look: [0.1, 2.35, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'balloon', pos: [0, 1.4, 30], look: [-0.4, 1.0, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'door', pos: [0.7, 2.6, 12.6], look: [0.25, 2.2, 0], fov: 34, blend: 0.01, push: 0.03 },
    { at: tLit, offset: 0, pos: [0.3, 1.25, 8.4], look: [0, 0.95, 0], fov: 34, blend: 0.35, push: 0.05 },
    { at: tAll + 0.15, offset: 0, pos: [0.6, 2.2, 13.4], look: [0, 1.9, 0], fov: 34, blend: 0.4, push: 0.05 },
    { at: 'tank', pos: [-1.9, 0.9, 20], look: [-1.9, 0.65, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'seal', pos: [0.6, 3.6, 13.2], look: [0, 3.0, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: tSeat, offset: 0, pos: [0.9, 6.2, 8.2], look: [0, 2.05, -0.1], fov: 34, blend: 0.01, push: 0.05 },
    { at: tSlip - 0.1, offset: 0, pos: [0.6, 3.1, 11.6], look: [0, 2.8, 0], fov: 34, blend: 0.4, push: 0.05 },
    { at: 'fake', pos: [-0.9, 3.9, 16.4], look: [-0.45, 3.55, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'up', pos: [2.4, 4.0, 12.8], look: [0, 3.0, -0.2], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'end', pos: [2.2, 3.9, 12.8], look: [0, 3.0, -0.2], fov: 34, blend: 0.01, push: 0.04 },
    { at: tDn + 0.75, offset: 0, pos: [0.9, 3.6, 14.6], look: [0, 3.15, 0], fov: 34, blend: 0.6, push: 0.04 },
    { at: tLoop, offset: 0, ...hookCam, blend: 0.01, push: 0 },
  ]);

  const SIT = RIM + 0.2, DS = 2.35;
  return t => {
    if (t > tLoop) t -= tl.duration;                                               // the last frames are the opening again
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook'), is = q => beat === q;
    P.visible = is('balloon') || is('tank'); L.visible = !P.visible; ctx.shake = 0; ctx.setNight(0);

    if (L.visible) {
      const whole = is('seal') || is('up') || is('end') || is('fake') || is('story'); fullT.visible = whole; cutT.visible = !whole; valve.visible = pipe.visible = true;
      const jit = f => Math.sin(t * f) * 0.5 + Math.sin(t * f * 1.7 + 1) * 0.5;
      // ----- the duck -----
      let y = SIT - 0.12, x = 0, z = 0, sx = 1, sy = 1, rz = 0, ry = -0.55, show = true, worry = 1;
      if (is('hook')) { const q = 0.5 + 0.5 * Math.sin(t * 5.2); y = SIT - 0.62 - 0.24 * q + 0.035 * jit(47); sx = 1.05 + 0.05 * q; sy = 0.95 - 0.1 * q; rz = 0.07 * jit(31); ctx.shake = 0.035; }
      if (is('story')) { const pull = 0.5 + 0.5 * Math.sin((t - S2) * 8.5); y = SIT - 0.42 + 0.2 * pull; sy = 0.92 + 0.22 * pull; sx = 1.05 - 0.07 * pull; rz = 0.16 * pull; ry = -0.35; }
      if (is('air')) show = false;
      if (is('door')) { show = t < tOpen - 0.15; worry = 0; y = SIT - 0.1; }
      if (is('seal')) { show = t >= tSlip - 0.15; worry = 0; y = SIT - 0.1 + 0.9 * (1 - smooth(tSlip - 0.15, tSlip + 0.12, t)); sy = 1 - 0.12 * K.hop(tSlip + 0.1, tSlip + 0.35, t); }
      if (is('fake')) { const k = smooth(tFk - 0.05, tFk + 0.18, t); y = lerp(SIT - 0.4, SIT + 0.02, k) + 1.15 * K.hop(tFk, tFk + 0.5, t); worry = 1 - k; ry = -0.35; }
      if (is('up') || (is('end') && t < tDn + 0.42)) { const inn = is('up') ? smooth(tSat, tSat + 0.22, t) : 1, away = is('up') ? 1 - inn : 1, hurt = is('up') && t > tUpW - 0.02; if (is('up')) { x = lerp(-1.75, 0, inn); y = lerp(0.02, RIM - 0.62, inn) + 1.8 * K.hop(tSat, tSat + 0.22, t); z = lerp(1.2, 0, inn); if (inn >= 1) { y += 0.04 * jit(53) - 0.12 * smooth(tSat + 0.2, tUpW, t); sy = 0.9; sx = 1.07; rz = 0.06 * jit(37); } if (hurt) { const q = clamp01((t - tUpW + 0.02) / 0.45); y = lerp(RIM - 0.7, 3.2, 1 - (1 - q) ** 2); rz = 0.5 * Math.sin(q * 9); sy = 1.12; sx = 0.95; } worry = inn > 0.5 || t > tHurt ? 1 : 0; } else { x = -1.75; y = 0.02 + 0.1 * Math.abs(Math.sin(t * 7)); z = 1.2; worry = 0; } void away; }
      if (is('end') && t >= tDn + 0.42) { const k = smooth(tDn + 0.42, tDn + 0.75, t); x = lerp(-1.75, 0, k); z = lerp(1.2, 0, k); y = lerp(0.02, SIT - 0.1, k) + 1.5 * K.hop(tDn + 0.42, tDn + 0.75, t) + (k >= 1 ? 0.06 * Math.abs(Math.sin(t * 6)) : 0); worry = 0; }
      duck.group.visible = show; duck.group.position.set(x, y, z); duck.group.scale.set(DS * sx, DS * sy, DS * sx); duck.group.rotation.set(0, ry, rz); brow.forEach((b, i) => { b.visible = worry > 0.5; b.rotation.x = (i ? -1 : 1) * 0.5; });
      // ----- the seat, the ring, the valve, the button -----
      const upK = is('up') ? 1 : is('end') ? 1 - smooth(tDn - 0.12, tDn + 0.12, t) ** 2 : 0; hinge.rotation.x = -1.72 * upK; if (is('end') && t > tDn + 0.1 && t < tDn + 0.25) ctx.shake = 0.07;
      const sealed = is('up') && t > tSat + 0.2 && t < tUpW; rimGlow.visible = sealed; rimGlow.material.color.set(Math.sin(t * 26) > 0 ? '#ff3b30' : '#ff8a6a');
      const open = is('hook') || is('air') ? 1 : is('door') ? smooth(tOpen, tOpen + 0.16, t) : 0; valve.position.x = 0.62 * open; const press = is('door') ? K.fade(tHit - 0.08, tHit, tHit + 0.35, tHit + 0.5, t) : is('hook') ? 1 : 0; btnTop.position.z = 0.12 - 0.09 * press; btnGl.k(0.25 + 0.6 * press);
      // ----- air, paper, pipe -----
      const rush = is('hook') ? 1 : is('air') ? 1 : is('door') ? smooth(tOpen + 0.05, tAll + 0.2, t) : 0, slip = is('seal') && t > tSlip ? smooth(tSlip, tSlip + 0.3, t) : 0; setAir(t, rush, is('door') ? { y1: 0.7, sp: 2.3, spread: 0.22 } : {});
      setPaper(t, is('air') ? 1 : is('hook') ? 1 : 0, is('hook') ? 0.85 : 0, is('hook') ? RIM + 0.1 : 0.8); roll.rotation.z = paper.mesh.visible ? -t * 14 : 0; roll.visible = !is('fake') && !is('story');
      pDots.flow(t * 9, 0, 1, rush > 0.4 ? 1 : 0); const bl = is('door') && t > tAll ? (t - tAll) * 1.15 : is('air') || is('hook') ? (t * 0.9) % 1.4 : -1; for (let i = 0; i < 14; i++) { const u = bl - 0.12 - i * 0.028; if (bl < 0 || u < 0 || u > 0.98) blobs.hide(i); else { const p = pipeC.getPoint(u); blobs.set(i, p.x + 0.05 * Math.sin(i * 2 + t * 20), p.y + 0.05 * Math.cos(i * 3), p.z, 0.2 - i * 0.008); } } blobs.done();
      // ----- the rescue, the clock, the stamp -----
      const resc = is('story') || is('fake'), fk = is('fake') && t > tFk, pull = 0.5 + 0.5 * Math.sin((t - S2) * 8.5); clock.visible = is('story'); hands[1].rotation.z = -(t - S2) * 16; hands[0].rotation.z = -(t - S2) * 1.45 - 0.6; crew.show(resc);
      if (resc) { for (let i = 0; i < 2; i++) { const fall = fk ? smooth(tFk, tFk + 0.25, t) : 0; crew.set(i, -1.85 - i * 0.8 - 0.18 * pull * (1 - fall) - 0.35 * fall, 0.02 + 0.06 * Math.abs(Math.sin(t * 9 + i)) * (1 - fall) + 0.2 * fall, 0.75 + i * 0.35, 1.5, 0.15, (0.2 + 0.12 * pull) * (1 - fall) + 1.35 * fall); } crew.hide(2); crew.done(); }
      rope.visible = resc && !fk; if (rope.visible) rope.between([-3.1 - 0.18 * pull, 1.0, 1.0], [-0.55, y + 0.95, 0.55]);
      t2h.show(is('story') ? smooth(tTwo, tTwo + 0.18, t) : 0, -0.6, 1.4, 3); tFake.show(fk ? smooth(tFk, tFk + 0.14, t) : 0, -0.4, 2.1, 4); pow.at(is('fake') ? t - tFk : -1, 0, 2.6, 1); cross.visible = false;
      tAir.show(is('air') ? smooth(tAirW, tAirW + 0.16, t) : 0, 0, 3.8, 1.0); tFlush.show(is('door') && t < tLit ? smooth(tHit - 0.05, tHit + 0.1, t) : 0, 1.2, 1.35, 1.3, 1); tDoor.show(is('door') ? K.fade(tLit + 0.25, tLit + 0.4, tAll + 0.1, tAll + 0.25, t) : 0, 0.3, 0.02, 1.5);
      // ----- the plunger, then the gaps -----
      plung.visible = is('seal') && t < tSeat; if (plung.visible) { const dn = smooth(SE + 0.35, tSealW, t), pl2 = t > tSealW + 0.1 ? Math.abs(Math.sin((t - tSealW) * 13)) : 0; plung.position.set(0, lerp(4.6, SIT + 0.14, dn * dn) + 0.13 * pl2, 0); plung.scale.set(1 - 0.05 * pl2, 1 + 0.12 * pl2, 1 - 0.05 * pl2); } tSeal.show(is('seal') && t < tSeat ? smooth(tSealW, tSealW + 0.15, t) : 0, 0, 1.55, 2.5);
      const ga = is('seal') && t > tGaps ? smooth(tGaps, tGaps + 0.2, t) : 0, low = t > tSlip - 0.1; tGap.show(is('seal') && !low ? ga : 0, 0, SIT + 0.15, 2.0); arrows.mesh.visible = tails.mesh.visible = ga > 0; if (ga > 0) { for (let i = 0; i < 8; i++) { const a = low ? (i < 4 ? PI + 0.5 - i * 0.12 : -0.5 + (i - 4) * 0.12) : (i / 8) * 2 * PI + 0.39, q = (t * 1.9 + i * 0.37) % 1, r = lerp(2.5, 1.12, q), k = ga * Math.min(1, q * 4) * Math.min(1, (1 - q) * 4); const yy = low ? RIM + 0.12 + (i % 4) * 0.02 : RIM + 0.12, X = Math.cos(a) * r, Z = Math.sin(a) * r * (low ? 0.5 : 1); arrows.set(i, X, yy, Z, 0.32 * k + 1e-3, 0, -a, PI / 2, 0.42 * k + 1e-3, 0.32 * k + 1e-3); tails.set(i, X + Math.cos(a) * 0.42, yy, Z + Math.sin(a) * 0.42 * (low ? 0.5 : 1), 0.5 * k + 1e-3, 0, -a, 0, 0.1 * k + 1e-3, 0.12 * k + 1e-3); } arrows.done(); tails.done(); }
      if (slip > 0) setAir(t, 0.25 * slip, { y1: RIM + 0.12, sp: 1.3, spread: 1.6 });
      // ----- the true one -----
      pow2.at(is('up') ? t - tUpW : -1, 0, 2.0, 0.6); if (is('up') && t > tUpW && t < tUpW + 0.3) ctx.shake = 0.15; tUp.show(is('up') ? smooth(tSat, tSat + 0.15, t) : 0, 0.4, 1.7, 2.6); tDown.show(is('end') ? smooth(tDn + 0.05, tDn + 0.22, t) * (1 - smooth(tDn + 1.5, tDn + 1.7, t)) : 0, 0.4, 1.7, 2.6);
    }

    if (P.visible) {
      const bl = is('balloon') ? smooth(tBlow, tBal + 0.15, t) : 1, wob = is('balloon') && t > tBlow ? 0.035 * Math.sin((t - tBlow) * 19) * Math.exp(-(t - tBal) * (t > tBal ? 5 : 0)) : 0, fat = 0.26 * bl + wob; const sh = is('balloon') ? fat : 0; shell.scale.set(1 + 0.03 * sh, 1 + sh, 1 + sh * 0.6);
      pl.position.set(0, 0.35 * Math.sin(t * 1.6), 0); pl.rotation.z = 0.04 * Math.sin(t * 1.3) + 0.03; cP.forEach((p, i) => cl.set(i, ((p[0] - t * 6.5) % 60 + 60) % 60 - 30, p[1], p[2], p[3], 0, 0, 0, p[3] * 0.72)); cl.done();
      oP.forEach((p, i) => { const s = is('balloon') ? 0.8 + 0.5 * K.fade(tThinW - 0.1, tThinW + 0.1, tThinW + 0.6, tThinW + 0.9, t) : 1; out.set(i, ((p[0] - t * 7) % 16 + 16) % 16 - 8, p[1] + 0.2 * Math.sin(t * 2 + i), p[2], s); }); out.done(); out.mesh.visible = is('balloon');
      const n = is('balloon') ? 14 + 96 * smooth(tBlow, tBal, t) : 110; iP.forEach((p, i) => { if (i > n) { ins.hide(i); return; } const k = Math.min(1, n - i), dr = is('tank') ? clamp01(((t - T0) * 0.35 + i / 110) % 1) : 0; ins.set(i, p[0] + 0.12 * Math.sin(t * 3 + p[3]), (p[1] + 0.08 * Math.sin(t * 4 + p[3] * 2)) * (1 + sh * 0.7), p[2], k * (is('tank') ? 0.7 : 1)); void dr; }); ins.done();
      [1.05, 1.85, 2.65].forEach((x, i) => seats.set(i, x, -0.36 + 0.05 * Math.abs(Math.sin(t * 5 + i)), -0.45, 0.95, 0.0, 0)); seats.set(3, -0.78, 0.2 + 0.03 * Math.sin(t * 8), -0.35, 1.0, -0.3, 0); seats.done();
      const tk = is('tank'), go = tk ? clamp01((t - tDrag + 0.05) / Math.max(0.3, tTankW - tDrag + 0.05)) : -1; pBlob.forEach((b, i) => { const u = go - i * 0.035; b.visible = tk && u > 0 && go < 1; if (b.visible) b.position.copy(pC.getPoint(clamp01(u))); }); pAir.flow(t * 5, 0, 1, tk ? 1 : 0); tankFill.scale.setScalar(tk && go >= 1 ? 1 + 0.18 * Math.exp(-(t - tTankW) * 6) * Math.sin((t - tTankW) * 24) : 0.72); tankGl.k(tk && go >= 1 ? 0.9 * Math.exp(-(t - tTankW) * 2) : 0); tank.scale.setScalar(tk && go >= 1 ? 1 + 0.12 * Math.exp(-(t - tTankW) * 7) : 1);
      tThin.show(is('balloon') ? K.fade(tThinW, tThinW + 0.15, tBlow, tBlow + 0.15, t) : 0, 0, -3.6, 2); tFull.show(is('balloon') ? smooth(tBlow + 0.25, tBlow + 0.43, t) : 0, 0, -3.7, 2); tTank.show(tk ? smooth(tTankW, tTankW + 0.15, t) : 0, -3.3, -1.75, 2);
    }
  };
}
