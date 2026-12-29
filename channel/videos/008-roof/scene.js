// 008 - Why big icicles mean trouble (ice dams). H: the house from the front, its bedroom cut open, icicles along the edge.
// X: the same house cut open from the side at z = 0: the roof's edge on the left, the warm room and the attic to the right. Keyed to script.json.
import {
  THREE, lerp, clamp01, smooth, rng, shapeOf, makeDuck, instanced, easeOutBack,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, PI = Math.PI, S = b => tl.start(b), E = b => tl.end(b);
  ctx.camera.near = 0.5;
  scene.background = new THREE.Color('#9fd8f7');
  const V = p => new THREE.Vector3(p[0], p[1], p[2] ?? 0);
  const keys = ks => t => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth(ks[i - 1][0], ks[i][0], t)); return ks[ks.length - 1][1]; };
  const inOut = (a, b, t) => smooth(a, a + 0.18, t) * (1 - smooth(b - 0.1, b, t)), pop = (a, t) => (t < a ? 0 : easeOutBack(clamp01((t - a) / 0.32))), hit = (a, t) => (t < a ? 0 : Math.exp(-(t - a) * 9) * Math.sin((t - a) * 32));

  // =============== when things happen ===============
  const tGrow = W('hook', 'grows'), tBed1 = W('hook', 'your', 1) - 0.04, tLeak = W('hook', 'leaking') - 0.05, tWeird = W('tease', 'weird'), tNoth = W('tease', 'nothing');
  const tSneak = W('heat', 'sneaks') - 0.1, tAttic = W('heat', 'into') - 0.25, tWarm = W('heat', 'warms') - 0.1, tMelt = W('melt', 'melts') - 0.15, tFrz = W('melt', 'freezing') - 0.1, tRun = W('melt', 'water') - 0.15;
  const tPast = W('edge', 'past') - 0.15, tNoH = W('edge', 'no') - 0.1, tIce = W('edge', 'freezes') - 0.1, tPile = W('dam', 'piling'), tUp = W('dam', 'up'), tWall = W('dam', 'wall'), tDam = W('dam', 'ice') - 0.1;
  const tHit = W('pond', 'hits') - 0.1, tSits = W('pond', 'sits'), tPond = W('pond', 'pond') - 0.35, tDown = W('under', 'runs') - 0.1, tBack = W('under', 'backs') - 0.1, tSlide = W('under', 'slides') - 0.1, tBed2 = W('under', 'now') - 0.04, tBed3 = W('under', 'bed') - 0.25;
  const h1 = W('smash', 'grab') + 0.1, h2 = W('smash', 'hammer') + 0.12, tNo = W('smash', 'no'), tBrk = W('smash', 'broken'), tF1 = W('fix', 'lights') - 0.05, tF2 = W('fix', 'pipes') - 0.05, tIns = W('fix', 'pile') - 0.1, tStay = W('fix', 'heat') - 0.15;
  const OLD = 1e3;   // the old ending with the "Next" card, cut off on Dec 28: it never comes
  const tCold = W('cold', 'cold') - 0.3, tDropI = W('cold', 'icicles') - 0.1, tSk = OLD - 0.1, tRink = OLD - 0.1;

  // =============== shared looks ===============
  const iceM = o => lib.std({ color: '#9adcff', roughness: 0.08, emissive: '#3fb0ff', emissiveIntensity: 0.34, transparent: true, opacity: 0.93, ...o }), snowM = lib.std({ color: '#ffffff', roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.42 });
  const blueM = basic({ color: '#1f9bff', toneMapped: false }), wood = '#d9a868', cone = () => new THREE.ConeGeometry(1, 1, 14).rotateX(PI).translate(0, -0.5, 0), dropM = basic({ color: '#7cc8ff', toneMapped: false });
  const slab = (pts, d, z, mat, parent) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: d, bevelEnabled: false }), mat); m.position.z = z; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const dR = rng(4), dS = Array.from({ length: 50 }, () => [dR(), dR() * 2 - 1, 1.6 + 2.2 * dR(), dR() - 0.5, 0.03 + 0.045 * dR()]), splI = instanced(ctx, new THREE.SphereGeometry(1, 8, 6), dropM, 50);
  const splash = (t, x, y, z, on, w = 1) => { splI.mesh.visible = on > 0.02; if (on <= 0.02) return; dS.forEach((d, i) => { const u = (t / 0.55 + d[0]) % 1, s = u * 0.55; splI.set(i, x + d[1] * 1.7 * w * s, y + d[2] * s - 6 * s * s, z + d[3] * 1.6 * s, d[4] * Math.min(1, on) * (1 - 0.4 * u)); }); splI.done(); };
  const dripI = instanced(ctx, new THREE.SphereGeometry(1, 10, 8), dropM, 9), drips = (t, x, y0, y1, z, on, n = 5, r = 0.05) => { dripI.mesh.visible = on > 0.02; if (on <= 0.02) return; const T = Math.sqrt((y0 - y1) / 5.5); for (let i = 0; i < 9; i++) { const u = ((t / (T + 0.12) + i / n) % 1) * (T + 0.12); if (i >= n || u > T) dripI.hide(i); else dripI.set(i, x, y0 - 5.5 * u * u, z, r * on, 0, 0, 0, r * on * 1.5, r * on); } dripI.done(); };
  const fR = rng(31), FL = Array.from({ length: 70 }, () => [fR(), fR(), fR(), 0.03 + 0.035 * fR(), fR() * 6]), flk = instanced(ctx, new THREE.SphereGeometry(1, 6, 5), basic({ color: '#ffffff' }), 70);
  const flakes = (t, z0, z1) => { FL.forEach((f, i) => flk.set(i, -8 + 16 * f[0] + 0.3 * Math.sin(t * 1.3 + f[4]), 9 - ((f[1] * 11 + t * 1.1) % 11), lerp(z0, z1, f[2]), f[3])); flk.done(); };
  const orange = basic({ color: '#ff8a1f', toneMapped: false }), yel = basic({ color: '#ffe14d', toneMapped: false });
  const arrow = (pts, r, m, parent) => { const g = K.group(0, 0, 0, parent), c = new THREE.CatmullRomCurve3(pts.map(V), false, 'catmullrom', 0.5), b = K.tube(pts, r, m, g, { segs: 90 }), h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.7, r * 4.6, 20), m); b.castShadow = false; g.add(h); g.visible = false; return k => { g.visible = k > 0.03; if (!g.visible) return; const u = clamp01(k), p = c.getPointAt(u), q = c.getTangentAt(u); b.grow(u); h.position.copy(p); h.rotation.z = Math.atan2(q.y, q.x) - PI / 2; }; };

  // =============== H: the front ===============
  const H = K.group(); K.studio('#1787e0', '#bfe8ff', H, { w: 80, h: 46, y: 7, z: -16 }); K.box(80, 0.4, 30, snowM, 0, -0.2, -3, H);
  const sid = lib.std({ map: lib.tex.siding, color: '#ffd98a' }), cut = lib.std({ color: wood });
  for (const [w, h, x, y] of [[0.5, 3.1, -2.4, 1.55], [0.5, 3.1, 2.4, 1.55], [4.3, 0.36, 0, 2.93], [4.3, 0.34, 0, 0.17]]) K.box(w, h, 0.24, sid, x, y, -0.12, H);
  for (const [w, h, x, y] of [[0.1, 2.52, -2.12, 1.55], [0.1, 2.52, 2.12, 1.55], [4.34, 0.1, 0, 2.77], [4.34, 0.1, 0, 0.33]]) K.box(w, h, 0.27, cut, x, y, -0.11, H);
  K.rect(4.3, 2.5, '#ffcf9f', 0, 1.55, -2.5, H); K.box(4.3, 0.08, 2.4, '#c98f57', 0, 0.32, -1.3, H); K.box(4.3, 0.08, 2.4, '#fff6e8', 0, 2.72, -1.3, H); for (const s of [-1, 1]) K.box(0.08, 2.5, 2.4, '#ffdcb5', s * 2.13, 1.55, -1.3, H);
  const roof = K.group(0, 3.2, 0.42, H); roof.rotation.x = 0.44; { const st = lib.tex.shingles.clone(); st.repeat.set(3, 1.4); st.needsUpdate = true; K.box(6, 0.2, 2.9, lib.std({ map: st }), 0, 0, -1.45, roof); }
  const snowH = K.group(0, 0, 0, roof); K.rbox(6.1, 0.46, 2.9, 0.2, snowM, 0, 0.3, -1.42, snowH); for (let i = 0; i < 9; i++) K.ball(0.3, snowM, -2.7 + i * 0.675, 0.26, -0.06 - 0.05 * (i % 2), snowH).scale.set(1.4, 0.72 + 0.2 * (i % 3), 0.8);
  K.box(6, 0.24, 0.1, '#ffffff', 0, 3.1, 0.45, H);
  const iR = rng(12), ICE = Array.from({ length: 21 }, (_, i) => { const x = -2.8 + i * 0.28, f = Math.abs(x) / 2.8; return [x, (f < 0.27 ? 0.5 : 0.85 + 1.85 * f) * (0.72 + 0.5 * iR()), 0.12 + 0.045 * iR() + 0.07 * f]; }), iceH = instanced(ctx, cone(), iceM(), ICE.length), iceL = instanced(ctx, cone(), basic({ color: '#f4fcff', toneMapped: false }), ICE.length); H.add(iceH.mesh); H.add(iceL.mesh); iceL.mesh.castShadow = false;
  // the bed, seen from its foot
  const bedH = K.group(0, 0, 0, H); K.box(1.9, 1.35, 0.12, '#8a5a34', 0, 1.02, -2.3, bedH); K.box(1.8, 0.3, 1.9, '#8a5a34', 0, 0.52, -1.3, bedH); K.rbox(1.74, 0.3, 1.86, 0.08, '#ffffff', 0, 0.76, -1.3, bedH); K.rbox(1.3, 0.6, 0.3, 0.13, '#ffffff', 0, 1.18, -2.02, bedH); const blk = K.rbox(1.86, 0.46, 1.15, 0.16, '#ff5145', 0, 0.86, -0.92, bedH);
  const stain = K.group(0, 2.67, -1.35, H); K.cyl(0.62, 0.62, 0.012, '#c79a62', 0, 0, 0, stain, 30); K.cyl(0.4, 0.4, 0.02, '#a87a45', 0.05, -0.004, 0, stain, 30); const strH = K.tube([[0, 2.68, -1.35], [0.01, 2.3, -1.35], [0, 1.9, -1.35], [0, 1.5, -1.35]], 0.085, dropM, H);
  const chunk = K.burst({ n: 16, color: '#fff6e8', size: 0.11, speed: 2.2, g: 10, up: 0.2, life: 0.8, seed: 3, parent: H });
  const lens = K.group(0, 0, 0, H); { const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 12, 36), lib.std({ color: '#2b3a52', roughness: 0.3 })); lens.add(t); const g = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), basic({ color: '#dff6ff', transparent: true, opacity: 0.35, depthWrite: false })); lens.add(g); const h = K.cyl(0.07, 0.07, 0.62, '#2b3a52', 0.52, -0.52, 0, lens); h.rotation.z = PI / 4; }
  const chk = K.group(0.72, 4.6, 1.1, H); { const m = basic({ color: '#22c55e', toneMapped: false }), w = basic({ color: '#ffffff', toneMapped: false }), pts = [[-0.72, 0.05], [-0.45, 0.32], [-0.12, -0.02], [0.62, 0.78], [0.9, 0.5], [-0.12, -0.58]], c = pts.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6], [0, 0]); K.flat(pts.map(p => [c[0] + (p[0] - c[0]) * 1.22, c[1] + (p[1] - c[1]) * 1.28]), w, 0, 0, 0, chk); K.flat(pts, m, 0, 0, 0.02, chk); }
  // the rink for the last line
  const rink = K.group(0, 0.02, 2.5, H); K.rbox(4.7, 0.05, 2.7, 0.02, iceM({ color: '#c9efff', opacity: 1 }), 0, 0.01, 0, rink); const shineR = [[-1.2, 0.3], [0.5, -0.4], [1.3, 0.5]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.09).rotateX(-PI / 2).rotateY(0.6), basic({ color: '#ffffff' })); m.position.set(x, 0.045, z); rink.add(m); return m; });
  const boards = [[4.9, 0.12, 0, 1.4], [4.9, 0.12, 0, -1.4], [0.12, 2.9, -2.42, 0], [0.12, 2.9, 2.42, 0]].map(([w, d, x, z]) => K.box(w, 0.34, d, '#e2b36f', x, 0.15, z, rink));

  // =============== X: cut open from the side ===============
  const X = K.group(), D = 3, m = 0.36, A = Math.atan(m), cA = Math.cos(A), sA = Math.sin(A), EX = -1.95, WO = -1.1, WI = -0.82, yb = x => 2.72 + (x - WO) * m, un = (u, n) => [EX + u * cA - n * sA, yb(EX) + u * sA + n * cA], uw = (WO - EX) / cA;
  K.studio('#1787e0', '#bfe8ff', X, { w: 80, h: 46, y: 7, z: -16 }); K.box(30, 0.5, 15, snowM, -16.1, -0.2, -7.2, X); { const s = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), lib.soil()); s.position.set(0, -2.7, -0.03); X.add(s); }
  for (const [x, z, h] of [[-3.6, -8, 2.7], [-5.2, -9, 3.4], [-2.4, -10.5, 2.2]]) { K.cyl(0.12, 0.16, 0.6, '#7a5230', x, 0.3, z, X); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i * 0.24, h * 0.42, 14), lib.std({ color: '#2f8f5b' })); c.position.set(x, 0.75 + i * h * 0.25, z); X.add(c); const w = new THREE.Mesh(new THREE.ConeGeometry(0.6 - i * 0.15, h * 0.2, 14), snowM); w.position.set(x, 0.75 + i * h * 0.25 + h * 0.13, z); X.add(w); } }
  K.box(12, 0.24, D, '#c98f57', 6 + WO, -0.12, -D / 2, X); K.rect(10, 2.55, '#ffcf9f', 5 + WI, 1.25, -D + 0.02, X); K.box(WI - WO, 2.96, D, lib.std({ color: '#ffe0a8' }), (WO + WI) / 2, 1.24, -D / 2 + 0.012, X); K.box(0.07, 2.96, D, '#ffc95c', WO - 0.02, 1.24, -D / 2 - 0.02, X); K.box(WI - WO + 0.05, 0.12, D, wood, (WO + WI) / 2, 2.66, -D / 2 + 0.016, X);
  K.box(10, 0.12, D, '#ffffff', 5 + WI, 2.56, -D / 2, X); const atticB = K.flat([[WI, 2.6], [9, 2.6], [9, yb(9)], [WI, yb(WI)]], '#a8753f', 0, 0, -D + 0.03, X); atticB.receiveShadow = true;
  const atG = basic({ color: '#ff7a1a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), atF = basic({ color: '#ff8a2a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); K.flat([[WI, 2.62], [9, 2.62], [9, yb(9)], [WI, yb(WI)]], atG, 0, 0, -D + 0.05, X); K.flat([[WI, 2.62], [9, 2.62], [9, yb(9)], [WI, yb(WI)]], atF, 0, 0, -0.35, X);
  const thin = K.box(9.5, 0.1, D - 0.1, lib.std({ color: '#f5a9bd', roughness: 1 }), 5.05, 2.67, -D / 2, X); thin.position.x = 5.05;
  // the light and the pipe: two holes in the ceiling
  const LX = 0.62, PX = 1.8, hole = basic({ color: '#ffb35c', toneMapped: false }); K.cyl(0.2, 0.2, 0.4, '#c9d2da', LX, 2.78, -0.35, X); K.cyl(0.26, 0.26, 0.05, '#ffffff', LX, 2.49, -0.35, X); K.ball(0.13, basic({ color: '#fff3b0' }), LX, 2.44, -0.35, X); K.glow('#ffd27a', 1.5, LX, 2.3, -0.3, X); K.cyl(0.1, 0.1, 4.2, '#f2f5f8', PX, 1.9, -0.4, X);
  const rings = [[LX, 0.35, 0.29], [PX, 0.4, 0.2]].map(([x, z, r]) => K.cyl(r, r, 0.135, hole, x, 2.56, -z, X, 26));
  // the bed, from the side
  K.box(0.1, 1.25, 1.4, '#8a5a34', -0.42, 0.62, -1.0, X); K.box(2.2, 0.28, 1.3, '#8a5a34', 0.7, 0.36, -1.0, X); K.rbox(2.15, 0.3, 1.26, 0.08, '#ffffff', 0.7, 0.6, -1.0, X); K.rbox(0.42, 0.3, 1.0, 0.12, '#ffffff', -0.1, 0.86, -1.05, X); K.rbox(1.35, 0.4, 1.38, 0.14, '#ff5145', 1.15, 0.76, -1.0, X);

  // the roof, laid out along the slope: u goes up from the edge, n stands off the boards
  const R = K.group(EX, yb(EX), 0, X); R.rotation.z = A; const LEN = 12;
  for (const z of [-0.08, -1.0, -1.9, -2.8]) K.box(LEN, 0.24, 0.13, wood, LEN / 2, -0.12, z, R); K.box(LEN, 0.12, D, '#edc88f', LEN / 2, 0.06, -D / 2, R); K.box(0.07, 0.42, D + 0.05, '#ffffff', -0.035, -0.06, -D / 2, R);
  const SH = Array.from({ length: 26 }, (_, i) => slab([[0, 0.07], [0, 0.145], [0.66, 0.075], [0.66, 0]], D, -D, lib.std({ color: i % 2 ? '#d9603f' : '#b9462b', roughness: 0.85 }), K.group(i * 0.46 - 0.08, 0.12, i % 2 ? 0.008 : 0, R)).parent);
  const tint = (a, b, c) => { const mt = basic({ color: c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); K.rect(b - a, 0.4, mt, (a + b) / 2, -0.04, 0.02, R); return mt; }, warmM = tint(uw, LEN, '#ff6a00'), coldM = tint(0, uw, '#2f8dff'), coldA = tint(uw, LEN, '#2f8dff');
  const snowX = K.group(0, 0.25, 0, R); slab([[0, 0], [-0.1, 0.18], [-0.07, 0.5], [0.14, 0.72], [0.5, 0.78], [LEN, 0.78], [LEN, 0]], D - 0.04, -D, snowM, snowX);
  const meltW = K.box(LEN, 0.1, D - 0.02, blueM, LEN / 2, 0.29, -D / 2, R); meltW.castShadow = false;
  const run = K.dots(new THREE.CatmullRomCurve3([[7, 0.3, 0.05], [5, 0.3, 0.05], [3, 0.3, 0.05], [1, 0.3, 0.05], [0.05, 0.3, 0.05]].map(V)), 46, { r: 0.062, color: '#8fd4ff', parent: R });
  const bead = instanced(ctx, new THREE.SphereGeometry(1, 10, 8), iceM({ opacity: 1 }), 16); R.add(bead.mesh);
  const dam = K.group(0.45, 0.2, 0, R); slab([[-0.5, -0.12], [-0.6, 0.2], [-0.5, 0.62], [-0.26, 0.84], [0.02, 0.86], [0.24, 0.7], [0.4, 0.42], [0.54, 0.06], [0.54, 0]], D + 0.04, -D, iceM(), dam);
  const coneM = iceM(), icX = [[-0.02, 0.0, 1.55, 0.16], [0.17, 0.02, 0.95, 0.12], [0.34, 0.02, 0.6, 0.1], [-0.02, -0.38, 1.2, 0.14], [0, -0.74, 1.7, 0.15], [-0.02, -1.1, 1.1, 0.13], [0, -1.46, 1.5, 0.14], [-0.02, -1.82, 1.2, 0.13], [0, -2.2, 1.65, 0.14], [0, -2.6, 1.2, 0.13]], cones = instanced(ctx, cone(), coneM, icX.length); X.add(cones.mesh);
  const pl = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.9), pondM = basic({ color: '#1f9bff', toneMapped: false, transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [pl] }), topM = basic({ color: '#a5dcff', toneMapped: false, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  K.flat([[0.5, 0.2], [0.5, 1.6], [6, 1.6], [6, 0.2]], pondM, 0, 0, -0.015, R); const pondT = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), topM); X.add(pondT);
  // the way in: under a shingle, over the boards, through a seam, onto the ceiling
  const cy = basic({ color: '#c9f3ff', toneMapped: false }), wayIn = K.tube([[1.5, 0.36, 0.03], [1.74, 0.245, 0.03], [1.88, 0.19, 0.03], [2.02, 0.15, 0.03], [2.12, 0.13, 0.03]], 0.045, cy, R), seam = un(2.13, 0), fall = K.tube([[seam[0] - 0.045, seam[1] + 0.11, 0.03], [seam[0], seam[1], 0.03], [seam[0] + 0.01, seam[1] - 0.2, 0.03], [seam[0] + 0.02, 2.66, 0.03]], 0.045, cy, X); K.rect(0.035, 0.13, '#5a3a1c', 2.13, 0.06, 0.012, R);
  const wet = K.group(seam[0] + 0.12, 2.545, 0.012, X); K.rect(0.95, 0.15, cy, 0, 0.02, 0, wet); for (const g of [wayIn, fall]) g.castShadow = false;
  const heat = [arrow([[LX - 0.35, 1.3, 0.1], [LX + 0.12, 1.65, 0.1], [LX - 0.1, 2.05, 0.1], [LX, 2.5, 0.1], [LX + 0.06, 2.85, 0.1], [LX - 0.12, 3.1, 0.1]], 0.055, orange, X), arrow([[PX + 0.35, 1.2, 0.1], [PX - 0.12, 1.65, 0.1], [PX + 0.12, 2.05, 0.1], [PX + 0.0, 2.5, 0.1], [PX - 0.06, 2.95, 0.1], [PX + 0.12, 3.35, 0.1]], 0.055, orange, X)];
  const bounce = [arrow([[LX - 0.45, 1.25, 0.15], [LX - 0.32, 1.8, 0.15], [LX - 0.05, 2.3, 0.15], [LX + 0.25, 1.9, 0.15], [LX + 0.32, 1.45, 0.15]], 0.06, orange, X), arrow([[PX - 0.38, 1.35, 0.15], [PX - 0.28, 1.85, 0.15], [PX, 2.32, 0.15], [PX + 0.3, 1.9, 0.15], [PX + 0.38, 1.45, 0.15]], 0.06, orange, X)], warmS = K.smoke({ n: 26, color: '#ffa24a', opacity: 0.5, seed: 9, parent: X });
  const aDown = arrow([[3.1, 0.62, 0.25], [2.6, 0.62, 0.25], [2.1, 0.62, 0.25], [1.62, 0.62, 0.25]], 0.05, yel, R), aUp = arrow([[0.95, 0.8, 0.25], [1.2, 0.86, 0.25], [1.45, 0.72, 0.25], [1.66, 0.42, 0.25]], 0.05, yel, R);
  const dash = K.group(WO, 0, 0.3, X); for (let i = 0; i < 9; i++) K.rect(0.05, 0.2, basic({ color: '#ffffff', toneMapped: false }), 0, 1.75 + i * 0.36, 0, dash);
  // the fix: foam in the holes, a thick blanket on top
  const foam = [[LX, -0.33, 0.3], [PX, -0.38, 0.24]].map(([x, z, r]) => { const g = K.group(x, 2.62, z, X), f = lib.std({ color: '#ffd45e', roughness: 0.7, emissive: '#ffb020', emissiveIntensity: 0.25 }); for (let i = 0; i < 9; i++) K.ball(0.155, f, r * Math.cos(i * 0.7), 0.05 + 0.05 * (i % 2), r * Math.sin(i * 0.7), g, 14); return g; });
  const pI = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), insM = lib.std({ color: '#ff8fb3', roughness: 1, emissive: '#ff6f9c', emissiveIntensity: 0.18, clippingPlanes: [pI] }), top = []; for (let i = 0; i <= 60; i++) { const x = -0.45 + i * 0.12; top.push([x, 2.62 + Math.min(0.62, Math.max(0.04, yb(x) - 0.3 - 2.62)) + 0.045 * Math.sin(i * 1.55)]); }
  const ins = slab([[-0.45, 2.6], ...top, [6.75, 2.6]], D - 0.4, -D, insM, X), insF = slab([[-0.45, 2.6], ...top, [6.75, 2.6]], 0.14, -0.2, insM, X), roll = K.cyl(0.4, 0.4, D - 0.3, lib.std({ color: '#ff8fb3', roughness: 1, emissive: '#ff6f9c', emissiveIntensity: 0.18 }), 0, 3, -D / 2, X, 30); roll.rotation.x = PI / 2; const curl = K.group(0, 3, 0.02, X); { const pts = []; for (let i = 0; i < 40; i++) pts.push([(0.36 - i * 0.0085) * Math.cos(i * 0.45), (0.36 - i * 0.0085) * Math.sin(i * 0.45), 0]); K.tube(pts, 0.022, basic({ color: '#d95f86' }), curl); }

  // things the duck uses
  const ring = K.group(0, 0, 0, X); { const a = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.13, 14, 34), lib.std({ color: '#ff4a36', roughness: 0.4 })); a.rotation.x = PI / 2; ring.add(a); for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.135, 14, 10, 0.55), lib.std({ color: '#ffffff', roughness: 0.4 })); w.rotation.x = PI / 2; w.rotation.z = i * PI / 2; ring.add(w); } }
  const ham = K.group(0, 0, 0, X); K.cyl(0.05, 0.055, 1.0, '#c98f57', -0.45, 0, 0, ham).rotation.z = PI / 2; K.rbox(0.28, 0.56, 0.28, 0.05, '#55606d', -0.95, 0, 0, ham);
  const umb = K.group(0, 0, 0, X); K.lathe([[0, 0.42], [0.3, 0.36], [0.62, 0.16], [0.74, 0], [0.7, 0], [0.58, 0.12], [0.28, 0.31], [0, 0.37]], lib.std({ color: '#2f6bff', roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0, umb); K.cyl(0.028, 0.028, 1.0, '#33302e', 0, -0.1, 0, umb);
  const shard = K.burst({ n: 26, color: '#d9603f', size: 0.13, speed: 4.6, g: 10, up: 0.9, life: 0.95, seed: 6, parent: X }), chip = K.burst({ n: 22, color: '#dff5ff', size: 0.075, speed: 3.6, g: 9, up: 0.8, life: 0.6, seed: 8, parent: X }), chip2 = K.burst({ n: 22, color: '#dff5ff', size: 0.075, speed: 3.6, g: 9, up: 0.8, life: 0.6, seed: 18, parent: X }), plop = K.burst({ n: 30, color: '#bfe6ff', size: 0.06, speed: 3.2, g: 10, up: 0.9, life: 0.7, seed: 12, parent: X }), xNo = K.cross(1.35, -1.0, 4.2, 0.9, X);
  const bits = [[1.0, 0.35, 0.4], [1.42, 0.42, -0.5], [1.75, 0.36, 0.9]].map(([u, n, r]) => { const b = K.box(0.34, 0.05, 0.5, '#d9603f', u, n, -0.35, R); b.rotation.z = r; return b; });
  const cold20 = K.tag('20°F', { h: 0.55, color: '#7fd4ff', parent: X }), damT = K.tag('ICE DAM', { h: 0.44, color: '#7fd4ff', parent: X }), noHeat = K.tag('no heat', { h: 0.36, color: '#7fd4ff', parent: X }), q1 = K.tag('?', { h: 0.95, color: '#ffe14d', parent: H });

  const duck = makeDuck(ctx), put = (x, y, z, s, ry = 0, rz = 0, sy = 1) => { duck.group.visible = s > 0.02; duck.group.position.set(x, y, z); duck.group.scale.set(Math.max(s, 1e-3), Math.max(s * sy, 1e-3), Math.max(s, 1e-3)); duck.group.rotation.set(0, ry, rz); };

  // =============== camera ===============
  ctx.shots([
    { at: 0, offset: 0, pos: [0.25, 3.0, 12.2], look: [0, 2.6, -0.5], push: 0.05 },
    { at: tBed1, offset: 0, blend: 0.01, pos: [0.35, 2.7, 7.6], look: [0, 2.0, -1.0], push: 0.08 },
    { at: 'tease', offset: 0, blend: 0.01, pos: [0.2, 6.7, 11], look: [0, 4.4, -0.6], push: 0.05 },
    { at: 'heat', offset: 0, blend: 0.01, pos: [-0.5, 3.4, 12.2], look: [0.5, 2.85, -0.8], push: 0.04 },
    { at: tAttic, offset: 0, blend: 1.0, pos: [-0.4, 4.2, 9.6], look: [0.6, 3.7, -0.8], push: 0.05 },
    { at: 'melt', offset: 0, blend: 0.01, pos: [-0.3, 4.9, 7.6], look: [0.25, 3.95, -0.4], push: 0.05 },
    { at: 'edge', offset: 0, blend: 0.9, pos: [-2.3, 4.1, 7.8], look: [-0.95, 3.35, -0.4], push: 0.05 },
    { at: 'dam', offset: 0, blend: 0.7, pos: [-2.8, 3.9, 7.4], look: [-1.2, 3.12, -0.5], push: 0.04 },
    { at: 'pond', offset: 0, blend: 0.8, pos: [-1.9, 4.8, 7.3], look: [-0.7, 3.9, -0.5], push: 0.05 },
    { at: 'under', offset: 0, blend: 0.01, pos: [-0.55, 4.1, 5.3], look: [-0.15, 3.62, -0.2], push: 0.05 },
    { at: tBed2, offset: 0, blend: 0.01, pos: [-0.1, 2.5, 8.0], look: [0.35, 1.95, -0.8], push: 0.06 },
    { at: 'smash', offset: 0, blend: 0.01, pos: [-1.8, 4.7, 8.0], look: [-0.85, 4.0, -0.4], push: 0.04 },
    { at: W('smash', 'now') - 0.1, offset: 0, blend: 0.6, pos: [-1.5, 4.7, 6.0], look: [-0.9, 3.68, -0.3], push: 0.06 },
    { at: 'fix', offset: 0, blend: 0.01, pos: [0.4, 3.9, 8.0], look: [1.15, 3.25, -0.8], push: 0.04 },
    { at: tStay, offset: 0, blend: 0.9, pos: [-0.1, 3.3, 10.4], look: [0.75, 2.6, -0.8], push: 0.04 },
    { at: 'cold', offset: 0, blend: 0.01, pos: [-1.3, 4.3, 11.6], look: [-0.15, 3.6, -0.8], push: 0.05 },
    { at: W('cold', 'and') - 0.2, offset: 0, blend: 0.7, pos: [-2.9, 3.3, 7.4], look: [-1.35, 2.55, -0.6], push: 0.05 },
  ]);

  // =============== how far things are ===============
  const edge = keys([[S('edge') + 0.3, 0], [tIce + 0.3, 0.98], [tHit, 1.0], [tSits + 0.3, 2.35], [S('cold') - 0.0005, 2.35], [S('cold'), 0]]), thick = keys([[tMelt, 1], [E('melt'), 0.86], [S('pond'), 0.8], [S('cold') - 0.0005, 0.72], [S('cold'), 1]]);
  const wl = keys([[tMelt, 0], [tMelt + 0.7, 1], [S('cold') - 0.0005, 1], [S('cold'), 0]]), lvl = keys([[tHit, 2.95], [tSits + 0.45, 3.4], [S('under') - 0.0005, 3.4], [S('under'), 2.9], [tBack, 2.95], [tBack + 0.75, 3.44], [tNo + 0.1, 3.4], [W('smash', 'got'), 2.9]]);
  const damK = t => (t >= S('cold') ? 0 : 0.34 * pop(tPile, t) + 0.33 * pop(tUp, t) + 0.33 * pop(tWall, t)), icL = keys([[tIce, 0.05], [tPile, 0.3], [tUp + 0.1, 0.55], [tWall + 0.35, 1], [S('cold') - 0.0005, 1], [S('cold'), 0.8]]);

  const pnk = K.pinkDuck(1.3, 3.19, -0.1, 0.44, Math.PI + 0.55);  // hides in the last shot; the caption says so
  return t => {
    pnk.at(t, t >= S('cold'));
    const inX = t >= S('heat') && t < OLD; X.visible = inX; H.visible = !inX; const end = t >= OLD, hk = t < S('tease'), ts = t >= S('tease') && t < S('heat');
    flakes(t, inX ? -9 : 1.2, inX ? -4 : 5); splI.mesh.visible = dripI.mesh.visible = false;

    // ---- the front of the house
    if (!inX) {
      const g = end ? 0.16 : lerp(0.8, 1, smooth(tGrow - 0.1, tGrow + 0.9, t)); ICE.forEach(([x, l, r], i) => { const q = r * lerp(0.75, 1, g); iceH.set(i, x, 3.0, 0.5, q, 0, 0, 0, l * g, q); iceL.set(i, x - 0.34 * q, 2.97, 0.5 + 0.86 * q, 0.13 * q, 0, 0, 0, 0.72 * l * g, 0.13 * q); }); iceH.done(); iceL.done();
      snowH.position.set(0, ts ? 7 * smooth(S('tease') + 0.15, S('tease') + 0.75, t) : 0, 0); snowH.visible = snowH.position.y < 6.9;
      const wetH = !end, big = smooth(tLeak, tLeak + 0.12, t); stain.visible = strH.visible = wetH; strH.scale.x = strH.scale.z = 1; if (wetH) { const w = 1 + 0.9 * big; strH.scale.set(w, 1, 1); strH.position.x = 0.012 * Math.sin(t * 40); }
      if (hk) { splash(t, 0, 2.02 - 0.16 * big, -1.25, 0.8 + 0.6 * big, 1 + 0.5 * big); put(0, 0.82 + 0.02 * Math.sin(t * 23), -1.42, 1.2, -PI / 2 + 0.25 * Math.sin(t * 9), 0.1 * Math.sin(t * 17), 1 - 0.22 * big + 0.12 * hit(tLeak, t)); }
      chunk.at(hk ? t - tLeak : -1, 0, 2.6, -1.3); q1.show(ts ? inOut(tWeird + 0.1, tNoth, t) : 0, 0.75, 5.0, 0.6, 1 + 0.06 * Math.sin(t * 9));
      lens.visible = ts; if (ts) { const u = smooth(S('tease') + 0.6, tNoth - 0.1, t), x = lerp(-2.3, -1.3, u); put(x, 3.72 + 0.06 * Math.abs(Math.sin(t * 9)) * (u < 1 ? 1 : 0), -0.5, 1.15 * pop(S('tease') + 0.45, t), -0.25, 0.05 * Math.sin(t * 9)); lens.position.set(x + 0.75, 4.1, 0.25); lens.scale.setScalar(Math.max(0.01, pop(S('tease') + 0.5, t))); lens.rotation.z = 0.12 * Math.sin(t * 5); }
      const ck = ts ? smooth(tNoth, tNoth + 0.1, t) : 0; chk.visible = ck > 0.01; chk.scale.setScalar(lerp(1.8, 0.85, ck));
      const rk = end ? easeOutBack(clamp01((t - tSk) / 0.55)) : 0; rink.visible = rk > 0.01; rink.scale.set(Math.max(0.01, rk), 1, Math.max(0.01, rk)); boards.forEach((b, i) => { const k = pop(tSk + 0.35 + i * 0.07, t); b.visible = k > 0.01; b.scale.y = Math.max(0.01, k); b.position.y = 0.17 * k; }); shineR.forEach((s, i) => { s.scale.x = 0.7 + 0.3 * Math.sin(t * 3 + i * 2); });
      if (end) { const u = clamp01((t - OLD) / Math.max(0.5, tl.duration - OLD)), a = tRink; if (t < a) put(-1.75, 0.02 + 0.5 * K.hop(tSk, tSk + 0.4, t), 2.7, 1.15, 0.1); else { const v = (t - a) * 1.75; put(-1.75 + Math.min(3.3, v), 0.07, 2.6 + 0.35 * Math.sin(v * 1.6), 1.15, -v * 2.6 + 0.1, 0.12 * Math.sin(v * 3)); } }
      ctx.shake = 0; return;
    }

    // ---- warm or cold
    const fixd = smooth(tIns + 0.5, tStay + 0.6, t), cl = t >= S('cold') ? smooth(tCold, tCold + 0.6, t) : 0, w = t >= S('cold') ? 1 - cl : smooth(tWarm, tWarm + 0.8, t), at = (t >= S('cold') ? 0 : smooth(tAttic + 0.5, tWarm + 0.5, t) * (1 - 0.92 * (t >= S('fix') ? fixd : 0)));
    warmM.opacity = 0.62 * w * (0.88 + 0.12 * Math.sin(t * 6)) * (t >= S('fix') && t < S('cold') ? 1 - 0.7 * fixd : 1); atG.opacity = 0.6 * at; atF.opacity = 0.2 * at; coldM.opacity = t >= S('edge') && t < S('fix') ? 0.6 * smooth(tNoH - 0.2, tNoH + 0.3, t) : 0.6 * cl; coldA.opacity = 0.6 * cl;
    const hOn = t < S('melt') ? [smooth(tSneak, tSneak + 1.0, t), smooth(tSneak + 0.25, tSneak + 1.25, t)] : [0, 0]; heat.forEach((a, i) => a(hOn[i])); const bn = t >= tStay && t < S('cold') ? 1 : 0; bounce.forEach((a, i) => a(bn * smooth(tStay + 0.2 + i * 0.15, tStay + 0.95 + i * 0.15, t)));
    const leakK = t < S('melt') ? smooth(tSneak + 0.7, tSneak + 1.3, t) : t >= S('fix') && t < tF2 ? 1 : 0; rings.forEach((r, i) => { r.visible = t < S('cold') && !(t >= S('fix') && t > (i ? tF2 : tF1)); });
    if (leakK > 0.01) warmS.at(t, t >= tF1 && t < S('cold') ? PX : t % 2 < 1 ? LX : LX, 2.65, -0.5, { on: leakK * 0.8, rise: 0.75, spread: 0.5, size: 0.17, life: 1.2, drift: 0.5 }); else warmS.mesh.visible = false;

    // ---- snow, meltwater, ice, pond
    const eu = edge(t), th = thick(t), L = lvl(t), wt = wl(t); snowX.position.x = eu; snowX.scale.y = th; snowX.position.y = 0.25 + 0.075 * wt; meltW.visible = wt > 0.01 && t < S('cold'); meltW.position.set(LEN / 2 + Math.max(eu - 0.02, 0.02), 0.25 + 0.0375 * wt, -D / 2); meltW.scale.y = Math.max(0.01, 0.75 * wt);
    const rn = t >= tRun && t < S('smash') && !(t >= tBed2) ? smooth(tRun, tRun + 0.5, t) : 0, stop = t < S('edge') ? 1 : t < S('pond') ? (7 - uw) / 6.95 : t < S('under') ? (7 - lerp(1.0, 1.9, smooth(tHit, tSits + 0.4, t))) / 6.95 : t < tBack ? (7 - 1.05) / 6.95 : (7 - 2.1) / 6.95; run.flow(t * 2.3, 0.02, lerp(0.99, stop, t < S('edge') ? 0 : smooth(S('edge') + 0.2, S('edge') + 0.9, t)), rn);
    const bk = t >= S('edge') && t < S('cold') ? 1 : 0; bead.mesh.visible = bk > 0; if (bk) { for (let i = 0; i < 16; i++) { const a = tIce - 0.35 + i * 0.05, k = pop(a, t) * (1 - smooth(tPile, tUp, t)); bead.set(i, 0.06 + 0.88 * ((i * 0.618) % 1), 0.27, 0.0 - 0.1 * (i % 3), 0.085 * k); } bead.done(); }
    ctx.shake = 0.05 * [tPile, tUp, tWall, h1, h2].reduce((q, b) => q + (t >= b && t < b + 0.3 ? 1 - (t - b) / 0.3 : 0), 0);
    const dk = damK(t); dam.visible = dk > 0.01; const db = 1 + 0.12 * Math.max(0, hit(W('smash', 'dam'), t)); dam.scale.set(lerp(0.82, 1, clamp01(dk)) * db, Math.max(0.01, dk) * db, 1);
    const il = icL(t), dr = t >= S('cold') ? smooth(tDropI, tDropI + 0.45, t) : 0; cones.mesh.visible = t >= tIce && dr < 1; if (cones.mesh.visible) { icX.forEach(([u, z, l, r], i) => { const p = un(u, -0.2), f = t >= S('cold') ? 0.5 * 18 * Math.max(0, t - tDropI - i * 0.03) ** 2 : 0; if (p[1] - f < -0.1) cones.hide(i); else cones.set(i, p[0], p[1] + 0.06 - f, z - 0.03, r * lerp(0.45, 1, il), 0, 0, 0, l * il, r * lerp(0.45, 1, il)); }); cones.done(); }
    pl.constant = L + 0.008 * Math.sin(t * 8); const xe = WO + (L - 2.72 - 0.28) / m, hasP = L > 2.96 && dk > 0.5; pondM.visible = hasP; pondT.visible = hasP && xe > -1.5; if (pondT.visible) { pondT.position.set((xe - 1.55) / 2, pl.constant, -D / 2 - 0.01); pondT.scale.set(xe + 1.55, 1, D - 0.04); }

    // ---- under the shingles, through the ceiling
    const inU = t >= S('under') && t < S('smash'); wayIn.visible = inU && t > tSlide; if (wayIn.visible) wayIn.grow(smooth(tSlide, tSlide + 0.6, t)); const fk = inU ? smooth(tSlide + 0.55, tSlide + 0.95, t) : 0; fall.visible = fk > 0.02; if (fall.visible) fall.grow(fk); wet.visible = fk > 0.9; wet.scale.x = Math.max(0.01, smooth(tSlide + 0.9, tBed2 + 0.4, t));
    const lf = inU ? smooth(tBack + 0.5, tSlide + 0.25, t) : 0; SH[4].position.y = 0.12 + 0.085 * lf; SH[4].rotation.z = -0.125 * lf;
    aDown(inU && t < tBack ? smooth(tDown, tDown + 0.5, t) : 0); aUp(inU && t < tBed2 ? smooth(tBack + 0.45, tSlide + 0.45, t) : 0);
    if (inU && t >= tBed2) { const uk = pop(tBed3, t), ty = uk > 0.5 ? 2.3 : 1.72; drips(t, 0.22, 2.5, ty, -0.85, 1, 5, 0.065); splash(t, 0.22, ty, -0.85, 0.75, 0.8); }

    // ---- the labels and the line where the house ends
    cold20.show(inOut(tFrz, S('edge') + 0.1, t), -0.45, 5.0, 0.3); dash.visible = t >= tPast && t < S('dam') + 0.3; dash.scale.y = Math.max(0.01, smooth(tPast, tPast + 0.35, t) * (1 - smooth(S('dam'), S('dam') + 0.3, t))); dash.position.y = 0; noHeat.show(inOut(tNoH, S('dam') + 0.05, t), -1.62, 4.1, 0.4); damT.show(inOut(tDam, S('pond') + 0.15, t), -1.3, 4.2, 0.6);

    // ---- the hammer
    const sm = t >= S('smash') && t < S('fix'), broke = sm && t >= h2; SH[2].visible = SH[3].visible = !broke; bits.forEach((b, i) => { b.visible = broke; b.rotation.z = [0.4, -0.5, 0.9][i] + 0.35 * hit(tBrk + i * 0.05, t); }); ham.visible = sm; if (sm) { const sw = (a, q) => (q < a ? smooth(a - 0.16, a, q) : 1 - smooth(a + 0.12, a + 0.4, q)), k = Math.max(sw(h1, t), sw(h2, t)); ham.position.set(-0.72, 3.98 + 0.05 * k, 0.05); ham.rotation.z = lerp(-1.25, 0.16, k); const d = t - W('smash', 'now') + 0.15; if (d > 0) { ham.position.x -= 0.1 * Math.min(1, d * 4); ham.position.y -= 7 * d * d; ham.rotation.z -= 3 * d; } ham.visible = d < 0.8; }
    chip.at(sm ? t - h1 : -1, -1.75, 3.6, 0.1); chip2.at(sm ? t - h2 : -1, -1.75, 3.6, 0.1); shard.at(sm ? t - h2 : -1, -0.95, 3.35, 0.1); const xk = sm ? smooth(tNo, tNo + 0.1, t) * (t < tBrk + 0.6 ? 1 : 0) : 0; xNo.visible = xk > 0.01 && t < W('smash', 'now') - 0.1; xNo.scale.setScalar(lerp(2.2, 1, xk));

    // ---- the fix
    foam.forEach((g, i) => { const k = t >= S('fix') ? pop(i ? tF2 : tF1, t) : 0; g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); }); const ik = t >= S('cold') ? 1 : t >= S('fix') ? smooth(tIns, tIns + 1.15, t) : 0, ix = lerp(-0.45, 5.2, ik); ins.visible = insF.visible = ik > 0.005; pI.constant = ix; const rr = lerp(1, 0.45, ik); roll.visible = curl.visible = ik > 0.005 && ik < 0.99; const ry = Math.max(3.0, 2.62 + 0.4 * rr + 0.25); roll.position.set(ix, ry, -D / 2); roll.scale.set(rr, 1, rr); curl.position.set(ix, ry, 0.02); curl.scale.setScalar(rr); curl.rotation.z = -ix * 2.6;

    // ---- the duck
    ring.visible = umb.visible = false;
    if (t >= tPond && t < S('under')) { const f = clamp01((t - tPond) / 0.4), y = lerp(6.4, L - 0.02, f * f) + (f >= 1 ? 0.035 * Math.sin(t * 5) + 0.12 * hit(tPond + 0.4, t) : 0); put(-0.72, y - 0.16, -0.55, 0.78, PI - 0.5 + 0.5 * Math.sin(t * 1.4), 0.07 * Math.sin(t * 4)); ring.visible = true; ring.position.set(-0.72, y, -0.55); ring.scale.setScalar(0.92); }
    else if (sm) { const k = Math.max(0, Math.sin((t - h1) * 6)); const lo = smooth(W('smash', 'got'), W('smash', 'dam'), t); put(-0.38, 3.34, -0.35, 0.95, PI + 0.35, 0.1 * k * (1 - lo) + 0.3 * lo + 0.08 * hit(h1, t) + 0.08 * hit(h2, t) + 0.1 * hit(tBrk, t)); }
    else if (t >= S('pond') && t < tPond || t >= S('under') && t < tBed2 || t >= S('melt') && t < S('pond')) put(0, -50, 0, 0);
    else { const wetD = inU && t >= tBed2, uk = wetD ? pop(tBed3, t) : 0, cold = t < S('melt') || wetD; put(0.22, 0.74, -0.95, 0.98, -0.45 + (wetD && uk < 0.5 ? 0.3 * Math.sin(t * 20) : 0.05 * Math.sin(t * 2)), cold ? 0.05 * Math.sin(t * 15) : 0.04 * Math.sin(t * 2.4)); if (uk > 0.02) { umb.visible = true; umb.position.set(0.24, 1.88, -0.72); umb.scale.setScalar(uk); umb.rotation.z = 0.06 * Math.sin(t * 5); } }
    plop.at(t >= tPond && t < S('under') ? t - tPond - 0.4 : -1, -0.72, 3.4, -0.4);
  };
}
