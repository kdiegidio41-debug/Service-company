// 023 - How a firework makes a shape. Three sets: S: one shell cut in half, T: the launch tube cut open in the ground,
// and the night sky, where the bursts are drawn as hundreds of small lights with trails.
import {
  THREE, lerp, clamp01, smooth, rng, makeLabel, shapeOf, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic;
  const COL = ['#ff4b4b', '#4dff88', '#4fb4ff', '#ffd24a', '#ff7be0'];
  scene.background = new THREE.Color('#0a1030');
  K.studio('#0b1238', '#2b2f6e', scene, { w: 260, h: 150, y: 48, z: -60 }); const dayBack = K.studio('#1c8df0', '#a9e4ff', scene, { w: 120, h: 46, y: 0, z: -20 }); // bright behind the cut-open shell: dark first frames were scrolled past
  const dots = instanced(ctx, new THREE.PlaneGeometry(1, 1), basic({ color: '#dfe6ff', transparent: true, opacity: 0.8, fog: false }), 420); { const R = rng(2), s = dots; for (let i = 0; i < 420; i++) s.set(i, (R() - 0.5) * 110, R() * 118 - 8, -58, 0.09 + R() * 0.16, 0, 0, 0.78); s.done(); }

  // ---------- a burst: directions flying out from a point, each with a trail ----------
  const sphereDirs = (n, seed) => { const R = rng(seed), out = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), q = 0.86 + 0.14 * R(); out.push([Math.cos(a) * r * q, y * q, Math.sin(a) * r * q]); } return out; };
  const boom = (dirs, color, { trail = 11, seed = 1, flash = '#ffffff' } = {}) => {
    const n = dirs.length, I = K.glows(n * trail, color, scene), core = K.glows(n, '#ffffff', scene), fl = K.glow(flash, 6, 0, 0, 0, scene), R = rng(seed), tw = dirs.map(() => R() * 6.28);
    return {
      at(tau, x, y, z, { R: rad = 4.4, k = 2.3, g = 0.42, hold = 1.5, fade = 1.0, size = 0.34, lag = 0.045, rot = 0 } = {}) { const cr = Math.cos(rot), sr = Math.sin(rot);
        const on = tau > 0 && tau < hold + fade; I.mesh.visible = core.mesh.visible = on; fl.k(on ? Math.exp(-tau * 7) : 0, rad * 2.2); fl.position.set(x, y, z); if (!on) return;
        const life = 1 - smooth(hold, hold + fade, tau);
        for (let i = 0; i < n; i++) for (let j = 0; j < trail; j++) {
          const s = tau - j * lag * (0.5 + 0.5 * Math.min(1, tau)); if (s <= 0) { I.hide(i * trail + j); if (!j) core.hide(i); continue; }
          const e = 1 - Math.exp(-k * s), d = dirs[i], f = 1 - j / trail, tk = tau > hold * 0.7 ? 0.65 + 0.35 * Math.sin(t0 * 26 + tw[i]) : 1, px = x + (d[0] * cr + d[2] * sr) * rad * e, py = y + d[1] * rad * e - g * s * s, pz = z + (d[2] * cr - d[0] * sr) * rad * e, w = size * (0.35 + 0.65 * f) * life * tk * (j ? 0.85 : 1.25);
          I.set(i * trail + j, px, py, pz, Math.max(1e-3, w)); if (!j) core.set(i, px, py, pz + 0.02, Math.max(1e-3, w * 0.62));
        }
        I.done(); core.done();
      },
    };
  };
  let t0 = 0;

  // =============== S: the shell, cut in half ===============
  const S = K.group(); const halves = [0, 1].map(i => { const g = K.group(0, 0, 0, S); const paper = lib.std({ color: '#d9893f', side: THREE.DoubleSide, roughness: 0.8 }), start = i ? Math.PI * 1.5 : Math.PI; K.add(new THREE.SphereGeometry(2.05, 40, 36, start, Math.PI / 2), paper, 0, 0, 0, g); K.add(new THREE.SphereGeometry(1.86, 40, 36, start, Math.PI / 2), lib.std({ color: '#6e3f1f', side: THREE.DoubleSide }), 0, 0, 0, g); const r = K.add(new THREE.RingGeometry(1.86, 2.06, 60, 1, i ? -Math.PI / 2 : Math.PI / 2, Math.PI), basic({ color: '#f0b06a', side: THREE.DoubleSide }), 0, 0, 0.012, g, false); r.castShadow = false; return g; });
  // stars packed in two tidy layers inside the bowl
  const pack = (r, b) => { const out = []; for (let a = Math.PI / 2; a > 0.02; a -= b / r) { const n = Math.max(1, Math.floor(2 * Math.PI * r * Math.sin(a) / b)); for (let i = 0; i < n; i++) { const p = i / n * 6.283 + a * 3; out.push([Math.cos(p) * Math.sin(a) * r, Math.sin(p) * Math.sin(a) * r, -Math.cos(a) * r - 0.03]); } } return out; };
  const stars = [...pack(1.63, 0.43), ...pack(1.2, 0.41)], sR = rng(33), sC = stars.map((_, i) => Math.floor(sR() * 5)), glowM = COL.map(c => lib.std({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.45 })), balls = COL.map((c, k) => { const ix = stars.map((_, i) => i).filter(i => sC[i] === k), I = instanced(ctx, new THREE.SphereGeometry(0.2, 18, 14), glowM[k], ix.length); S.add(I.mesh); return { I, ix }; });
  // a heart as points spread evenly along its outline
  const heartPts = (n, r) => { const f = a => [16 * Math.sin(a) ** 3 / 17 * r, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.2) / 17 * r], P = Array.from({ length: 721 }, (_, i) => f(i / 720 * 6.28319)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: n }, (_, i) => P[L.findIndex(q => q >= i / n * L[720])]); };
  const NH = 22, pinkM = lib.std({ color: '#ff4f7d', emissive: '#ff2f66', emissiveIntensity: 0.6, roughness: 0.4 }), heartP = heartPts(NH, 1.52).map(p => [p[0], p[1], 0.02]), heartB = instanced(ctx, new THREE.SphereGeometry(0.21, 18, 14), pinkM, NH); S.add(heartB.mesh); const fillR = rng(12), filler = instanced(ctx, new THREE.SphereGeometry(0.13, 10, 8), lib.std({ color: '#5a4a44' }), 170); S.add(filler.mesh); const fillP = Array.from({ length: 170 }, () => { const a = fillR() * 6.283, r = Math.sqrt(fillR()) * 1.34; return [Math.cos(a) * r, Math.sin(a) * r, -0.15 - fillR() * 0.6]; });
  // the burst charge in the middle and the fuse that leads to it
  const gR = rng(6), charge = instanced(ctx, new THREE.SphereGeometry(0.12, 10, 8), lib.std({ color: '#3a3f4c', roughness: 0.7 }), 110); S.add(charge.mesh); const cP = Array.from({ length: 110 }, () => { const a = gR() * 6.283, u = gR() * 2 - 1, r = 0.72 * Math.cbrt(gR()), q = Math.sqrt(1 - u * u); return [Math.cos(a) * q * r, u * r, -Math.abs(Math.sin(a) * q * r) * 0.8 - 0.02]; });
  const fuse = K.group(0, 0, 0.1, S); K.cyl(0.15, 0.15, 2.35, '#e9dcc0', 0, -1.35, 0, fuse, 18); const wick = K.rect(0.13, 2.3, '#4a3b30', 0, -2.5, 0.16, fuse, 'bottom'), burnt = K.rect(0.15, 1, basic({ color: '#ff8a2a', toneMapped: false }), 0, -2.5, 0.17, fuse, 'bottom');
  const spark = K.glow('#ffb347', 1.7, 0, 0, 0.6, S), sparkC = K.glow('#ffffff', 0.6, 0, 0, 0.65, S), sparkle = [0, 1, 2].map(i => K.burst({ n: 16, color: '#ffe27a', size: 0.045, speed: 2.4, life: 0.4, seed: 60 + i, parent: S })), heart = K.glow('#ffb347', 5, 0, 0, 0.5, S), white = K.glow('#ffffff', 16, 0, 0, 2.5, S);
  const pouch = K.group(0, -2.62, 0, S); K.lathe([[0, -0.62], [0.72, -0.56], [0.86, -0.1], [0.7, 0.34], [0.2, 0.56], [0, 0.56]], '#d64545', 0, 0, -0.1, pouch);
  const sTag = (s, o) => K.tag(s, { parent: S, ...o }), tagFuse = sTag('slow fuse', { h: 0.5, color: '#ffd98a' }), rush = instanced(ctx, new THREE.BoxGeometry(0.03, 1, 0.03), basic({ color: '#ffffff', transparent: true, opacity: 0.75, fog: false }), 26); S.add(rush.mesh);

  // =============== T: the tube in the ground ===============
  const T = K.group(); { const soil = shapeOf([[-14, 0], [-1.28, 0], [-1.28, -5.0], [1.28, -5.0], [1.28, 0], [14, 0], [14, -12], [-14, -12]]); T.add(new THREE.Mesh(new THREE.ShapeGeometry(soil), lib.soil())); for (const s of [-1, 1]) K.box(12.6, 0.16, 8, lib.mat.grass, s * 7.6, -0.02, -4.02, T); K.box(2.6, 0.16, 6.4, lib.mat.grass, 0, -0.02, -4.8, T); }
  { const g = new THREE.CylinderGeometry(1.2, 1.2, 5.7, 48, 1, true, Math.PI / 2, Math.PI), g2 = new THREE.CylinderGeometry(1.04, 1.04, 5.7, 48, 1, true, Math.PI / 2, Math.PI); K.add(g, lib.std({ color: '#3f6fd0', side: THREE.DoubleSide }), 0, -2.1, 0, T); K.add(g2, lib.std({ color: '#5f8cf0', side: THREE.DoubleSide }), 0, -2.1, 0, T); for (const s of [-1, 1]) K.box(0.17, 5.7, 0.05, '#9dbbff', s * 1.12, -2.1, 0.01, T); K.box(2.4, 0.2, 1.2, '#2c4c94', 0, -4.98, -0.55, T); }
  const mini = K.group(0, 0, -0.1, T), mk = [0, 1].map(i => { const st = i ? Math.PI * 1.5 : Math.PI; K.add(new THREE.SphereGeometry(0.94, 30, 24, st, Math.PI / 2), lib.std({ color: '#d9893f', side: THREE.DoubleSide }), 0, 0, 0, mini); return 0; }); K.add(new THREE.RingGeometry(0.85, 0.95, 50), basic({ color: '#f0b06a', side: THREE.DoubleSide }), 0, 0, 0.01, mini, false); const mStars = [...pack(0.74, 0.2), ...pack(0.53, 0.2)], mB = COL.map((c, k) => { const ix = mStars.map((_, i) => i).filter(i => (i * 7) % 5 === k), I = instanced(ctx, new THREE.SphereGeometry(0.092, 12, 9), glowM[k], ix.length); mini.add(I.mesh); ix.forEach((q, j) => I.set(j, ...mStars[q], 1)); I.done(); return I; }); K.ball(0.32, '#3a3f4c', 0, 0, -0.1, mini); K.cyl(0.06, 0.06, 1.0, '#e9dcc0', 0, -0.5, 0.08, mini, 12);
  const lift = K.group(0, -4.32, -0.1, T); K.lathe([[0, -0.5], [0.72, -0.48], [0.82, -0.05], [0.6, 0.28], [0, 0.32]], '#d64545', 0, 0, -0.05, lift); { const R = rng(9), I = instanced(ctx, new THREE.SphereGeometry(0.07, 8, 6), lib.std({ color: '#16181f' }), 90); lift.add(I.mesh); for (let i = 0; i < 90; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 0.56; I.set(i, Math.cos(a) * r, Math.sin(a) * r * 0.52 - 0.12, 0.72 - Math.abs(r) * 0.5, 1); } I.done(); }
  const lead = K.tube([[1.0, 1.4, 0.05], [0.98, 0.4, 0.05], [0.95, -3.0, 0.05], [0.88, -3.9, 0.05], [0.55, -4.25, 0.3]], 0.045, '#f0e2b8', T, { segs: 120 }), blast = K.glow('#ffb347', 6, 0, -3.8, 0.8, T), blastW = K.glow('#ffffff', 3, 0, -3.8, 0.9, T), tubeFire = K.fire(0, -4.6, 0.2, 1.6, T), puff = K.smoke({ n: 26, color: '#c9cde0', opacity: 0.5, seed: 8, parent: T });
  const tagLift = K.tag('gunpowder', { h: 0.58, color: '#ffe14d', parent: T }), crew = K.ducks(3, { hat: 'hard', parent: T });

  // =============== the sky ===============
  const Y = 60, Q = K.group(), land = K.group(0, 0, 0, Q); const hill = (y, c, z, a, f, p) => { const pts = [[-60, -30]]; for (let i = 0; i <= 60; i++) { const x = -60 + i * 2; pts.push([x, y + a * Math.sin(x * f + p) + a * 0.5 * Math.sin(x * f * 2.3 + p)]); } pts.push([60, -30]); K.flat(pts, basic({ color: c, fog: false, side: THREE.DoubleSide }), 0, 0, z, land); }; hill(2.5, '#141c4a', -40, 2.2, 0.11, 1); hill(0.2, '#0e1538', -30, 1.4, 0.16, 2);
  { const R = rng(5), I = instanced(ctx, new THREE.PlaneGeometry(1, 1), basic({ color: '#ffd98a', fog: false }), 160); land.add(I.mesh); for (let i = 0; i < 160; i++) { const x = (R() - 0.5) * 46; I.set(i, x, 0.1 + R() * 1.6 + Math.sin(x * 0.16 + 2) * 1.2, -29.5, 0.1 + R() * 0.12); } I.done(); }
  const rocket = K.group(0, 0, 0, Q); K.ball(0.55, '#d9893f', 0, 0, 0, rocket); K.cyl(0.565, 0.565, 0.2, '#d64545', 0, 0, 0, rocket); const tail = K.glows(46, '#ffb347', Q), tailC = K.glow('#ffd98a', 2.6, 0, 0, 0.3, Q), alt = makeLabel(ctx, { height: 2.0, color: '#ffe14d' }); alt.sprite.renderOrder = 9; Q.add(alt.sprite);
  const big = [0, 1, 2].map(i => boom(sphereDirs(58, 5 + i), ['#ffcf4a', '#ff6bd6', '#6fd0ff'][i], { seed: 3 + i, trail: 12 }));
  // a duck, drawn in fireworks
  const duckDirs = (() => { const p = [], arc = (cx, cy, rx, ry, a, b, n) => { for (let i = 0; i < n; i++) { const q = lerp(a, b, i / (n - 1)); p.push([cx + Math.cos(q) * rx, cy + Math.sin(q) * ry, 0]); } }; arc(-0.15, -0.35, 0.92, 0.52, 2.75, 6.75, 30); arc(0.42, 0.42, 0.37, 0.37, -0.95, 3.75, 22); [[0.8, 0.5], [0.95, 0.43], [1.08, 0.36], [0.95, 0.29], [0.8, 0.25]].forEach(q => p.push([...q, 0])); [[-1.12, 0.12], [-1.0, -0.02], [-0.85, -0.12], [-0.6, -0.08], [-0.3, 0.02], [0.0, 0.08]].forEach(q => p.push([...q, 0])); arc(-0.2, -0.3, 0.4, 0.22, 3.3, 6.1, 9); return p; })(), duckB = boom(duckDirs, '#ffd21f', { trail: 5, seed: 8 }), eyeB = boom([[0.54, 0.52, 0]], '#6fd0ff', { trail: 2, seed: 9 });
  // hearts: one for the opening and the answer, three at once for the last part
  const hDirs = heartPts(38, 1).map(p => [p[0], p[1], 0]), heartS = boom(hDirs, '#ff5f8f', { trail: 7, seed: 7, flash: '#ff9ab8' }), hearts = ['#ff5f8f', '#ffcf4a', '#6fd0ff'].map((c, k) => boom(hDirs, c, { trail: 6, seed: 40 + k, flash: c })), tagLine = K.tag('from the side', { h: 1.05, color: '#ffe14d', parent: Q }), tagStars = K.tag('stars', { h: 1.35, color: '#ffe14d', parent: Q });
  const crowd = K.ducks(13, { hat: 'party', parent: Q }), knoll = K.ball(1, basic({ color: '#0b1130' }), 0, Y - 13.1, -0.5, Q, 40); knoll.scale.set(26, 6.6, 5); { const R = rng(4); for (let i = 0; i < 13; i++) crowd.hatColor(i, COL[i % 5]); }

  // what a firework doesn't have: a chip and a steering wheel
  const chip = K.group(-0.98, -0.35, 2.4, S); K.rbox(1.0, 1.0, 0.16, 0.08, '#1f9d63', 0, 0, 0, chip); K.rbox(0.56, 0.56, 0.12, 0.05, '#10231c', 0, 0, 0.12, chip); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { K.box(0.1, 0.16, 0.06, '#ffd84d', -0.33 + i * 0.22, s * 0.56, 0, chip); K.box(0.16, 0.1, 0.06, '#ffd84d', s * 0.56, -0.33 + i * 0.22, 0, chip); }
  const wheel = K.group(0.86, -0.35, 2.4, S); K.add(new THREE.TorusGeometry(0.56, 0.1, 14, 44), '#2a3146', 0, 0, 0, wheel); K.ball(0.17, '#ff5a4d', 0, 0, 0.04, wheel, 18); for (const a of [0.5, 2.64, 4.71]) { const b = K.box(0.52, 0.12, 0.08, '#4a5470', Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, wheel); b.rotation.z = a; }
  const noChip = K.cross(1.35, -0.98, -0.35, 2.75, S), noWheel = K.cross(1.35, 0.86, -0.35, 2.75, S);

  // =============== timing and camera ===============
  const tCut = W('hook', 'know') - 0.06, tChip = W('nobody', 'computer') - 0.12, tWheel = W('nobody', 'steering') - 0.12, tSit = W('sit', 'ball') - 0.2, tGun = W('sit', 'gunpowder') - 0.12, tBlow = W('lift', 'blows') - 0.02, tSky = tBlow + 0.5, tTop = W('lift', 'thousand') + 0.35, tF0 = W('lift', 'lights') - 0.22, tMid = W('burst', 'middle') + 0.02, tRip = W('burst', 'rips') - 0.05, tGo = lerp(tMid, tRip, 0.4), tOut = W('burst', 'out') - 0.1, tPack = W('trick', 'shape') - 0.25, tFull = W('trick', 'pack') - 0.1, tHeart = W('trick', 'get') - 0.12, tFew = W('spin', 'so') - 0.1, tSide = W('spin', 'because') - 0.1, tEdge = W('spin', 'side') + 0.12, E0 = tl.start('end') - 0.2;
  const shellCam = { pos: [0.5, 1.1, 13.4], look: [0, 0.92, 0], fov: 34 }, skyCam = { pos: [0, Y - 1.5, 27], look: [0, Y - 0.6, 0], fov: 36 };
  ctx.shots([
    { at: 0, offset: 0, pos: [0.5, 0.95, 12.6], look: [0, 0.72, 0], fov: 34, blend: 0.01, push: 0.12 },
    { at: tCut, offset: 0, ...skyCam, blend: 0.01, push: 0.06 },
    { at: 'nobody', ...shellCam, blend: 0.01, push: 0.06 },
    { at: 'sit', pos: [0.6, -0.6, 15.0], look: [0, -2.35, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'lift', pos: [0.5, -1.0, 13.8], look: [0, -2.5, 0], fov: 34, blend: 0.3, push: 0.03 },
    { at: tSky, offset: 0, pos: [0, 3, 26], look: [0, 4, 0], fov: 38, blend: 0.01, push: 0 },
    { at: tF0, offset: 0, pos: [0.6, 0.7, 14.4], look: [0, 0.35, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'burst', pos: [0.4, 0.8, 12.4], look: [0, 0.8, 0], fov: 34, blend: 0.4, push: 0.05 },
    { at: tOut, offset: 0, ...skyCam, blend: 0.01, push: 0.05 },
    { at: 'trick', pos: [0.5, 1.1, 12.6], look: [0, 0.92, 0], fov: 34, blend: 0.01, push: 0.1 },
    { at: tHeart, offset: 0, ...skyCam, blend: 0.01, push: 0.05 },
    { at: 'spin', pos: [0, 3, 21], look: [0, 4.6, 0], fov: 38, blend: 0.01, push: 0.05 },
    { at: tFew, offset: 0, pos: [0, Y - 1.5, 30], look: [0, Y - 0.4, 0], fov: 36, blend: 0.01, push: 0.03 },
    { at: tSide, offset: 0, ...skyCam, blend: 0.01, push: 0.05 },
    { at: 'end', pos: [0, Y - 5.6, 25], look: [0, Y - 1.8, 0], fov: 38, blend: 0.01, push: 0.03 },
  ]);

  return t => {
    t0 = t; const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook'), is = q => beat === q;
    const open = is('hook') && t < tCut, fuseOn = is('lift') && t >= tF0, inside = is('trick') && t < tHeart, climb = (is('lift') && t >= tSky && t < tF0) || (is('spin') && t < tFew);
    S.visible = open || is('nobody') || fuseOn || (is('burst') && t < tOut) || inside; T.visible = is('sit') || (is('lift') && t < tSky); Q.visible = !S.visible && !T.visible;
    dayBack.visible = S.visible || T.visible; dots.mesh.visible = !dayBack.visible; ctx.setNight(dayBack.visible ? 0 : is('end') ? 0.25 : 0.75); ctx.shake = 0; const off = b => b.at(-1, 0, 0, 0);

    // bursts: a heart and a duck to open, round ones when the shell rips, and the crowd's show at the end
    big.forEach((b, i) => {
      if (is('hook') && !open) b.at((t + 0.75 + i * 0.6) % 2.3, [-3.4, 3.5, -2.6][i], Y + [4.4, 3.2, -5.4][i], -9, { R: 2.6, size: 0.3, g: 0.5 }); else if (is('burst') && t >= tOut) b.at(t - tOut + 0.22 - i * 0.05, 0, Y - 1.2, 0, { R: 3.4 + i * 1.05, hold: 2.6, size: 0.46, g: 0.3 }); else if (is('end')) b.at(((t - E0 + 0.55 + i * 0.75) % 2.5), [-3.1, 3.1, 0][i], Y + [0.1, -0.7, -3.6][i], -3, { R: 2.7, size: 0.4 }); else off(b);
    });
    const du = is('hook') && !open ? t - tCut + 0.14 : -1, dk = { R: 3.7, k: 4.5, g: 0.1, hold: 2.4, lag: 0.03 }; duckB.at(du, 0, Y - 1.5, 0, { ...dk, size: 0.62 }); eyeB.at(du, 0, Y - 1.5, 0, { ...dk, size: 0.9 });
    const hk = { R: 3.9, k: 4.2, g: 0.08, size: 0.6, lag: 0.035 };
    if (is('trick') && t >= tHeart) heartS.at(t - tHeart + 0.12, 0, Y - 1.4, 0, { ...hk, hold: 3 }); else if (is('spin') && t >= tSide) heartS.at(t - tSide + 0.9, 0, Y - 0.4, 0, { ...hk, R: 3.4, hold: 9, rot: Math.PI / 2 * 0.985 * smooth(tSide + 0.1, tEdge, t) }); else if (is('end')) heartS.at((t - E0 + 0.2) % 2.6, 0, Y - 0.7, -2, { ...hk, R: 2.6, size: 0.5, hold: 1.7, fade: 0.8 }); else off(heartS);
    hearts.forEach((b, i) => b.at(is('spin') && t >= tFew && t < tSide ? t - tFew + 0.15 - i * 0.07 : -1, [-2.3, 2.2, -0.2][i], Y + [2.0, 0.2, -4.6][i], 0, { ...hk, R: 2.5, size: 0.46, hold: 3, rot: [0.25, 1.1, -0.65][i] }));
    tagLine.show(is('spin') ? smooth(tEdge - 0.05, tEdge + 0.12, t) : 0, 0, Y - 4.75, 4); tagStars.show(is('burst') && t >= tOut ? smooth(W('burst', 'stars') - 0.1, W('burst', 'stars') + 0.12, t) : 0, 0, Y - 4.2, 4);

    if (S.visible) {
      const fly = is('burst') ? Math.max(0, t - tRip) : 0, swell = is('burst') ? smooth(tGo, tRip, t) : open ? smooth(tCut - 0.4, tCut, t) : 0, up = open || fuseOn || is('burst'); S.rotation.y = 0.12 * Math.sin(t * 0.9); S.position.y = up ? 0.03 * Math.sin(t * 31) : 0; S.scale.setScalar(1 + 0.05 * swell);
      halves.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * 5.5 * fly, 1.2 * fly, 0); h.rotation.z = -s * 1.6 * fly; });
      balls.forEach(({ I, ix }) => { I.mesh.visible = !inside; ix.forEach((q, j) => { const p = stars[q], e = 1 + 4.2 * fly, tw = open || is('nobody') ? 1 + 0.07 * Math.sin(t * 7 + q) : 1; I.set(j, p[0] * e, p[1] * e, p[2] + (p[2] + 2.0) * 3.4 * fly, tw * (1 + 0.6 * fly)); }); I.done(); }); glowM.forEach((m, i) => { m.emissiveIntensity = 0.42 + (is('nobody') ? 0.3 * K.pulse(t + i * 0.35, 5) : 0) + 1.6 * Math.min(1, fly * 6); });
      // packing the heart, star by star, in a bed of filler
      heartB.mesh.visible = filler.mesh.visible = inside; if (inside) { const k = clamp01((t - tPack) / Math.max(0.3, tFull - 0.15 - tPack)), beatK = t > tFull ? 0.1 * Math.abs(Math.sin((t - tFull) * 7)) : 0; heartP.forEach((p, i) => { const s = smooth(0, 1, clamp01(k * (NH + 2) - i)); if (s <= 0) heartB.hide(i); else heartB.set(i, p[0], p[1], p[2] + (1 - s) * 2, s * (1 + beatK)); }); heartB.done(); pinkM.emissiveIntensity = 0.55 + 5 * beatK; fillP.forEach((p, i) => filler.set(i, p[0] * 1.18, p[1] * 1.18, p[2], 1)); filler.done(); }
      charge.mesh.visible = fly <= 0.02 && !inside; cP.forEach((p, i) => charge.set(i, p[0] * (1 + 0.3 * swell), p[1] * (1 + 0.3 * swell), p[2], 1)); charge.done();
      const fk = open ? lerp(0.42, 1, clamp01(t / (tCut - 0.12))) : fuseOn ? 0.75 * smooth(0, 1, (t - tF0) / (tl.end('lift') - tF0)) : is('burst') ? lerp(0.75, 1, smooth(tl.start('burst') - 0.2, tMid, t)) : 0, lit = open || fuseOn || (is('burst') && t < tGo), sy = -2.5 + 2.3 * fk; fuse.visible = fly <= 0 && !inside; burnt.visible = fk > 0; burnt.scale.y = Math.max(0.01, 2.3 * fk); wick.visible = true; const j = 0.85 + 0.15 * Math.sin(t * 47); spark.k(lit ? 0.95 * j : 0); sparkC.k(lit ? 1 : 0); spark.position.y = sparkC.position.y = sy; sparkle.forEach((b, i) => b.at(lit ? (t * 2.6 + i / 3) % 1 * 0.42 : -1, 0, sy, 0.5));
      heart.k(is('burst') ? 0.95 * smooth(tMid, tRip, t) * (1 - smooth(0.2, 0.8, fly)) : open ? 0.95 * smooth(tCut - 0.35, tCut, t) : 0, 2.2 + 7 * swell); white.k(fly > 0 ? Math.exp(-fly * 5) : 0, 13); pouch.visible = is('nobody'); ctx.shake = is('burst') ? (fly > 0 && fly < 0.5 ? 0.12 : 0.03 * swell) : 0;
      for (let i = 0; i < 26; i++) { if (!(fuseOn || (is('burst') && t < tGo))) { rush.hide(i); continue; } const y = 7 - ((t * (fuseOn ? 9 : 5) + i * 1.37) % 15); rush.set(i, ((i * 0.618) % 1 - 0.5) * 7, y, -3 - (i % 4), 1, 0, 0, 0, 1.3, 1); } rush.done();
      tagFuse.show(fuseOn ? smooth(W('lift', 'fuse') - 0.1, W('lift', 'fuse') + 0.12, t) : 0, 0.95, -1.5, 1);
      const pop = a => { const k = is('nobody') ? smooth(a, a + 0.16, t) : 0; return k * (1 + 0.25 * Math.sin(Math.PI * k)); }, c1 = pop(tChip), c2 = pop(tWheel); chip.visible = c1 > 0.01; chip.scale.setScalar(Math.max(0.01, c1)); chip.rotation.y = 0.3 * Math.sin(t * 3); wheel.visible = c2 > 0.01; wheel.scale.setScalar(Math.max(0.01, c2)); wheel.rotation.z = 0.7 * Math.sin(t * 6); noChip.visible = is('nobody') && t > tChip + 0.32; noWheel.visible = is('nobody') && t > tWheel + 0.32;
    } else { heartB.mesh.visible = false; }

    if (T.visible) {
      const s0 = is('sit') ? Math.max(0, t - tSit) : 9, fallT = Math.sqrt(2 * 5.6 / 12), y = s0 < fallT ? 2.6 - 6 * s0 * s0 : -3.02 + (s0 < fallT + 0.3 ? 0.3 * K.hop(fallT, fallT + 0.3, s0) : 0), q = t - tBlow, up = is('lift') && q > 0 ? 26 * q * q : 0; mini.position.y = (is('sit') && t < tSit ? 2.6 + 0.08 * Math.sin(t * 5) : y) + up; mini.rotation.z = 0; glowM.forEach(m => { m.emissiveIntensity = 0.4; });
      lift.visible = !(is('lift') && q > 0); const pl = is('sit') ? smooth(tGun, tGun + 0.2, t) * (0.5 + 0.5 * Math.sin(t * 10)) : 0; lift.scale.setScalar(1 + 0.08 * pl); lead.visible = !(is('lift') && q > 0);
      tagLift.show(is('sit') ? smooth(tGun, tGun + 0.2, t) : 0, 0, -4.25, 1); const f = is('lift') ? clamp01(q / 0.05) : 0; blast.k(f * Math.exp(-Math.max(0, q) * 1.5), 7 + 9 * Math.max(0, q)); blastW.k(f * Math.exp(-Math.max(0, q) * 5), 5); tubeFire.at(t, f * 1.6); puff.at(t, 0, 0.4, 0, { on: f, rise: 4, spread: 1.0, size: 0.8, life: 1.0 }); ctx.shake = q > 0 && is('lift') ? 0.14 * Math.exp(-q * 3) : 0;
      const pre = is('lift') ? smooth(tl.start('lift') - 0.15, tBlow, t) : 0; if (pre > 0 && q < 0) { blast.k(0.35 * pre, 2.5); blast.position.set(lerp(1.0, 0.6, pre), lerp(1.4, -4.2, pre), 0.5); } else blast.position.set(0, -3.8 + Math.min(4, up), 0.8);
      [[-2.35, -1.2, 0.2], [2.35, -1.6, 2.9], [-3.1, -2.6, 0.5]].forEach((p, i) => crew.set(i, p[0], 0.06 + (q > 0 && is('lift') ? 0.6 * K.hop(0, 0.4, q) : 0.05 * Math.abs(Math.sin(t * 4 + i))), p[1], 0.95, p[2], 0)); crew.done();
    }

    // the climb: with the height counting up the first time, and tumbling the second time
    const again = is('spin'), c0 = again ? tl.start('spin') - 0.2 : tSky, ck = climb ? (again ? 0.35 + 0.3 * clamp01((t - c0) / 1.5) : clamp01((t - tSky) / (tTop - tSky))) : 0, ry = climb ? 2 + 38 * (1 - (1 - ck) ** 1.7) + (again ? 0 : 1.2 * Math.max(0, t - tTop)) : 0;
    rocket.visible = climb; tailC.k(climb ? 0.9 : 0); tail.mesh.visible = climb; alt.set(climb && !again ? `${(Math.round(1000 * (1 - (1 - ck) ** 1.7) / 10) * 10).toLocaleString('en-US')} ft` : ''); land.position.y = climb ? 2.4 - ry * 0.75 : 0; if (climb) { const yy = lerp(-4, again ? 3.6 : 7.2, again ? 1 : smooth(tSky - 0.05, tSky + 0.4, t)) + 0.12 * Math.sin(t * 9); rocket.position.set(0, yy, 0); rocket.scale.setScalar(again ? 2.5 : 1.5); rocket.rotation.set(again ? 0.5 : 0, t * (again ? 13 : 9), again ? t * 7 : 0); tailC.position.set(0, yy - 1.0, 0.3); alt.sprite.position.set(0, 0.05, 2); for (let i = 0; i < 46; i++) { const k = ((i / 46 + t * 2.3) % 1); tail.set(i, 0.5 * k * Math.sin(i * 7.7 + t * 9), rocket.position.y - 0.9 - 13 * k, 0, 1.6 * (1 - k)); } tail.done(); }
    // the crowd looks up
    const party = is('end'); crowd.show(party); knoll.visible = party; if (party) { for (let i = 0; i < 13; i++) { const x = (i - 6) * 1.02 + 0.3 * Math.sin(i * 5), back = i % 2; crowd.set(i, x, Y - 6.9 - 0.018 * x * x - back * 0.75 + 0.35 * Math.abs(Math.sin(t * 6 + i * 1.7)), 3.4 + back * 1.4, 1.75, 1.57 + 0.35 * Math.sin(i * 3), 0, 0); } crowd.done(); }
  };
}
