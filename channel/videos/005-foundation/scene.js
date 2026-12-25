// 005 - How a house foundation is built. Each block below is keyed to a beat in script.json.
import {
  THREE, smooth, lerp, clamp01, rng, easeOutBack, easeOutBounce, mixColor,
  makeDuck, makeLabel, instanced, extrude, shapeOf, xSpanAt,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, W = makeKit(ctx).word;
  const R = rng(55);
  const D = 6;
  // two trenches joined by a shallow scrape across the middle
  const P = [[-3.7, 0], [-3.7, -1.8], [-2.2, -1.8], [-2.2, -0.3], [2.2, -0.3], [2.2, -1.8], [3.7, -1.8], [3.7, 0]];
  ctx.buildYard({ profile: P, depth: D, rockTop: -4.4 });
  const nextDoor = scene.children.find(o => o.isGroup && o.position.z === -30);      // the neighbor's house; hidden in the wide shots, where two red roofs get confusing
  const yardSoil = [...new Set(scene.children.filter(o => o.isMesh && o.material.map === lib.tex.soil).map(o => o.material))];
  const add = (m, cast = false, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const basic = o => new THREE.MeshBasicMaterial(o);
  const WX = 2.95, FROST = -1.2, WALL_TOP = 0.4, SILL_TOP = 0.57;
  const conc = lib.std({ map: lib.tex.concrete, roughness: 0.85 });
  const sides = [-1, 1];

  // ---------------- digging ----------------
  const digPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.02);
  const earth = add(new THREE.Mesh(extrude(P, D - 0.02), lib.soil({ side: THREE.DoubleSide, clippingPlanes: [digPlane] })));
  earth.position.z = -D + 0.01;
  const earthTop = add(new THREE.Mesh(new THREE.PlaneGeometry(1, D - 0.02), lib.soil({ color: '#9a6238' })));
  earthTop.rotation.x = -Math.PI / 2; earthTop.position.z = -D / 2;
  const lawnCover = add(new THREE.Mesh(new THREE.PlaneGeometry(7.4, D), lib.mat.grass), false, true);
  lawnCover.rotation.x = -Math.PI / 2; lawnCover.position.set(0, 0.024, -D / 2);

  // In the hook the house sinks into the ground, so its shape is cut out of the soil and the lawn. The planes are the house's own, moved along with it.
  const carveAt = [[0, -1, 0, 0], [1, 0, 0, -3.25], [-1, 0, 0, -3.25], [0, 0, -1, -D]].map(([x, y, z, c]) => new THREE.Plane(new THREE.Vector3(x, y, z), c));
  const carve = carveAt.map(q => q.clone());
  const hookEarth = add(new THREE.Mesh(extrude(P, D - 0.02), lib.soil({ side: THREE.DoubleSide, clippingPlanes: carve, clipIntersection: true })));
  hookEarth.position.z = -D + 0.012;
  const hookLawn = add(new THREE.Mesh(lawnCover.geometry, lib.mat.grass.clone()), false, true);
  hookLawn.material.clippingPlanes = carve; hookLawn.material.clipIntersection = true;
  hookLawn.rotation.x = -Math.PI / 2; hookLawn.position.copy(lawnCover.position);
  yardSoil.forEach(m => { m.clipIntersection = true; });

  // ---------------- arrows: the load spreading out, then squeezing and stretching the footing ----------------
  const arrowGeo = (len, w) => new THREE.ShapeGeometry(shapeOf([[-w * 0.2, 0], [-w * 0.2, -len * 0.5], [-w / 2, -len * 0.5], [0, -len], [w / 2, -len * 0.5], [w * 0.2, -len * 0.5], [w * 0.2, 0]]));
  const load = [-2, -1, 0, 1, 2].map(i => { const m = add(new THREE.Mesh(arrowGeo(0.75, 0.3), basic({ color: '#ffd23f' })), false, false); m.position.set(WX + i * 0.25, -0.62, 0.03); m.rotation.z = i * 0.27; return m; });
  const pushMat = basic({ color: '#ffffff', side: THREE.DoubleSide });
  const push = [0, 1].map(() => add(new THREE.Mesh(arrowGeo(1.35, 0.85).translate(0, 0.67, 0), pushMat), false, false));   // [near, far], lying on the footing

  // ---------------- footings: a shallow one that heaves, then deep ones with rebar ----------------
  const shallow = sides.map(s => add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, D), conc), true, true));
  shallow.forEach((m, i) => m.position.set(sides[i] * WX, -0.45, -D / 2 + 0.005));
  const deepGroups = sides.map(s => {
    const halves = [0, 1].map(h => {
      const pivot = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, D / 2), conc);
      m.castShadow = m.receiveShadow = true;
      m.position.set(0, 0.15, h ? D / 4 : -D / 4);           // the front half hangs back from its front end; the back half forward from its back end
      pivot.add(m);
      pivot.position.set(s * WX, -1.8, h ? -D : 0.005);
      scene.add(pivot);
      return pivot;
    });
    return halves;
  });
  const zig = Array.from({ length: 13 }, (_, i) => [-0.6 + i * 0.1, (i % 2 ? 0.11 : -0.09) + (R() - 0.5) * 0.08]);
  const bentCrack = add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf([...zig.map(([x, y]) => [x, y + 0.055]), ...zig.slice().reverse().map(([x, y]) => [x, y - 0.055])])), basic({ color: '#111111' })), false, false);
  bentCrack.rotation.x = -Math.PI / 2;
  const newFooting = sides.map(s => add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, D).translate(0, 0.15, 0), conc), true, true));
  newFooting.forEach((m, i) => m.position.set(sides[i] * WX, -1.8, -D / 2 + 0.006));
  const rebarMat = lib.std({ color: '#8a4a26', roughness: 0.5, metalness: 0.4 });
  const rods = [];
  sides.forEach(s => [-0.35, 0, 0.35].forEach(dx => { const r = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, D - 0.2, 8), rebarMat), true, false); r.rotation.x = Math.PI / 2; r.userData = { x: s * WX + dx }; rods.push(r); }));
  const rebarDots = [];
  sides.forEach(s => [-0.35, 0, 0.35].forEach(dx => { const d = add(new THREE.Mesh(new THREE.CircleGeometry(0.04, 12), basic({ color: '#b5602e' })), false, false); d.position.set(s * WX + dx, -1.66, 0.013); rebarDots.push(d); }));

  // ---------------- frost ----------------
  const frostMat = basic({ color: '#8fd0ff', transparent: true, opacity: 0, depthWrite: false });
  const frostBands = [[-30, -3.7, 0, FROST], [-2.2, 2.2, -0.3, FROST], [3.7, 30, 0, FROST]].map(([a, b, y0, y1]) => {
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, y0 - y1), frostMat), false, false); m.position.set((a + b) / 2, (y0 + y1) / 2, 0.004); return m;
  });
  const trenchFrost = sides.map(s => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), frostMat), false, false); m.position.set(s * 2.95, -0.9, 0.003); return m; });
  const lensI = instanced(ctx, new THREE.PlaneGeometry(0.5, 0.025), basic({ color: '#ffffff' }), 24);
  const lenses = Array.from({ length: 24 }, () => ({ x: (R() < 0.5 ? -1 : 1) * (2.4 + R() * 1.3), y: -0.65 - R() * 0.5, s: 0.5 + R() * 0.7 }));
  const dashI = instanced(ctx, new THREE.PlaneGeometry(0.22, 0.04), basic({ color: '#ffffff' }), 40);
  const frostLabel = makeLabel(ctx, { height: 0.36, color: '#bfe8ff' });
  const snowI = instanced(ctx, new THREE.SphereGeometry(0.035, 6, 5), basic({ color: '#ffffff' }), 110);
  const snow = Array.from({ length: 110 }, () => ({ x: -1 + R() * 8, z: -7 + R() * 7.5, o: R() * 7, w: R() * 6 }));

  // ---------------- forms and walls ----------------
  const plyMat = lib.std({ color: '#c8a06a', roughness: 0.8 });
  const forms = [];
  sides.forEach(s => [-0.23, 0.23].forEach(dx => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, D), plyMat), true, true); m.userData = { x: s * WX + dx }; forms.push(m); }));
  const walls = sides.map(s => add(new THREE.Mesh(new THREE.BoxGeometry(0.4, WALL_TOP + 1.5, D).translate(0, (WALL_TOP + 1.5) / 2, 0), conc), true, true));
  walls.forEach((m, i) => m.position.set(sides[i] * WX, -1.5, -D / 2 + 0.007));
  const wallBar = sides.map(s => add(new THREE.Mesh(new THREE.PlaneGeometry(0.035, 1.75), basic({ color: '#b5602e' })), false, false));
  wallBar.forEach((m, i) => m.position.set(sides[i] * WX, -0.6, 0.014));

  // ---------------- the sill: a bare board that rots, then treated wood on a foam gasket ----------------
  const bareMat = lib.std({ color: '#c79a5b', roughness: 0.8 });
  const bare = sides.map(s => add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, D), bareMat), true, true));
  bare.forEach((m, i) => m.position.set(sides[i] * WX, WALL_TOP + 0.07, -D / 2 + 0.008));
  const rotI = instanced(ctx, new THREE.CircleGeometry(0.04, 10), basic({ color: '#3f5a2a' }), 20);
  const rots = Array.from({ length: 20 }, () => ({ x: WX + (R() - 0.5) * 0.34, y: WALL_TOP + 0.02 + R() * 0.1, f: R() * 0.6 }));
  const wickI = instanced(ctx, new THREE.SphereGeometry(0.035, 8, 6), basic({ color: '#8fd6ff' }), 18);
  const wicks = Array.from({ length: 18 }, () => ({ x: WX + (R() - 0.5) * 0.3, ph: R() }));
  const gasket = sides.map(s => add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, D), lib.std({ color: '#ff8fb0', roughness: 0.6 })), false, true));
  gasket.forEach((m, i) => m.position.set(sides[i] * WX, WALL_TOP + 0.015, -D / 2 + 0.009));
  const ptMat = lib.std({ color: '#a8a86c', roughness: 0.75 });
  const sill = sides.map(s => add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, D), ptMat), true, true));
  sill.forEach((m, i) => m.position.set(sides[i] * WX, WALL_TOP + 0.03 + 0.07, -D / 2 + 0.01));

  // ---------------- anchor bolt (seen in the cut) ----------------
  const bolt = new THREE.Group();
  const steel = basic({ color: '#44566a' });
  const shank = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.95), steel); shank.position.set(0, -0.3, 0); bolt.add(shank);
  const hook = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.035), steel); hook.position.set(0.05, -0.76, 0); bolt.add(hook);
  const hookUp = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.1), steel); hookUp.position.set(0.105, -0.71, 0); bolt.add(hookUp);
  const washer = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.025), steel); washer.position.set(0, 0.185, 0); bolt.add(washer);
  const nut = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), basic({ color: '#2f3f50' })); nut.position.set(0, 0.23, 0); bolt.add(nut);
  bolt.position.set(WX, WALL_TOP, 0.02); scene.add(bolt);

  // ---------------- termites and the treated soil ----------------
  const tubeMat = basic({ color: '#6b4a2b' });
  const tube = add(new THREE.Mesh(new THREE.PlaneGeometry(0.07, 1).translate(0, 0.5, 0), tubeMat), false, false);
  tube.position.set(WX + 0.235, -0.9, 0.016);
  const termI = instanced(ctx, new THREE.CapsuleGeometry(0.034, 0.075, 4, 8), basic({ color: '#fff1d2' }), 16);
  const terms = Array.from({ length: 16 }, () => ({ ph: R(), wob: R() * 6 }));
  const treatMat = basic({ color: '#5fe07a', transparent: true, opacity: 0, depthWrite: false });
  [[3.2, 4.6], [1.0, 2.7]].forEach(([a, b]) => add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, 1.0), treatMat), false, false).position.set((a + b) / 2, a > 3 ? -0.5 : -0.8, 0.005));
  const gapArrow = new THREE.Group();
  const gLine = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.42), basic({ color: '#ffd23f' })); gLine.position.y = 0.23; gapArrow.add(gLine);
  for (const [y, r] of [[0.03, Math.PI], [0.44, 0]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 10), basic({ color: '#ffd23f' })); c.position.y = y; c.rotation.z = r; gapArrow.add(c); }
  gapArrow.position.set(WX + 0.45, 0, 0.05); scene.add(gapArrow);

  // ---------------- the house ----------------
  const house = new THREE.Group();
  const hp = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; house.add(m); return m; };
  const sid = lib.tex.siding.clone(); sid.repeat.set(3, 1.5); sid.needsUpdate = true;
  const sidMat = lib.std({ map: sid });
  hp(6.5, 0.2, D, 0, 0.1, -D / 2, lib.std({ color: '#b98b5a' }));
  hp(6.5, 2.6, 0.15, 0, 1.5, -D + 0.075, lib.std({ color: '#f0e4cf', emissive: '#f0e4cf', emissiveIntensity: 0.32 }));
  hp(0.15, 2.6, D, -3.18, 1.5, -D / 2, sidMat);
  hp(0.15, 2.6, D, 3.18, 1.5, -D / 2, sidMat);
  hp(1.6, 1.1, 0.06, 0.9, 1.6, -D + 0.18, lib.mat.trim);
  hp(1.4, 0.9, 0.07, 0.9, 1.6, -D + 0.2, lib.std({ color: '#30506f', roughness: 0.2 }));
  const sofa = [hp(2.2, 0.45, 0.9, -1.0, 0.43, -D + 0.7, lib.std({ color: '#3f7fd0' })), hp(2.2, 0.65, 0.25, -1.0, 0.75, -D + 0.3, lib.std({ color: '#3f7fd0' }))];
  const lamp = new THREE.Group(); lamp.position.set(-2.65, 0.2, -D + 1.1); house.add(lamp);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), lib.std({ color: '#5a4632' })); pole.position.y = 0.75; lamp.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.42, 20, 1, true), lib.std({ color: '#ffe2a0', emissive: '#ffc860', emissiveIntensity: 0.9, side: THREE.DoubleSide })); shade.position.y = 1.55; lamp.add(shade);
  const roofTex = lib.tex.shingles.clone(); roofTex.repeat.set(3, 2); roofTex.needsUpdate = true;
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf([[-3.75, 0], [3.75, 0], [0, 2.1]]), { depth: D + 0.4, bevelEnabled: false }), lib.std({ map: roofTex }));
  roof.position.set(0, 2.8, -D - 0.2); roof.castShadow = true; house.add(roof);
  // cracks grow across the back wall: each is a jagged strip, widest at its start
  const crackMat = basic({ color: '#2a211c', side: THREE.DoubleSide });
  const cracks = [
    [[1.7, 1.05], [1.95, 0.85], [1.88, 0.62], [2.25, 0.45], [2.2, 0.2]],
    [[0.1, 2.15], [-0.15, 2.32], [-0.08, 2.5], [-0.45, 2.62], [-0.5, 2.8]],
    [[1.7, 2.15], [2.05, 2.25], [2.15, 2.48], [2.5, 2.55], [2.62, 2.8]],
    [[-3.1, 2.3], [-2.75, 2.05], [-2.8, 1.8], [-2.3, 1.55], [-2.35, 1.3], [-1.95, 1.1]],
  ].map((pts, k) => {
    const pos = [], idx = [];
    pts.forEach(([x, y], i) => {
      const w = 0.075 * (1 - 0.8 * i / (pts.length - 1)), [px, py] = pts[Math.max(0, i - 1)], [nx, ny] = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(nx - px, ny - py) || 1, ox = -(ny - py) / l * w, oy = (nx - px) / l * w;
      pos.push(x + ox, y + oy, 0, x - ox, y - oy, 0);
      if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, crackMat); m.position.z = -D + 0.17; m.userData = { n: idx.length, from: k * 0.16 }; house.add(m); return m;
  });
  scene.add(house);

  // ---------------- the duck ----------------
  const duck = makeDuck(ctx);

  // ---------------- camera ----------------
  // the whole house fits in WIDE, and the opening and the ending share it: same view, one sinks, one doesn't
  const WIDE = { pos: [0.35, 4.2, 22.5], look: [0.2, 2.15, -1] };
  ctx.shots([
    { at: 0, offset: 0, ...WIDE, push: 0.08 },
    { at: 'footing', offset: -0.1, pos: [2.95, 1.4, 9.5], look: [3.15, -0.5, -1], blend: 0.01 },
    { at: 'frost', pos: [2.95, 0.8, 10], look: [3.15, -0.8, -1] },
    { at: 'frostline', pos: [2.95, 0.4, 10.5], look: [3.15, -1.0, -1] },
    { at: 'bend', pos: [2.9, 3.6, 5.5], look: [2.9, -1.6, -3.2] },
    { at: tl.at('rebar', 0.55), offset: 0, pos: [3.0, 0.0, 8.5], look: [3.15, -1.3, -0.5], blend: 0.9 },
    { at: 'forms', pos: [3.0, 0.8, 9.5], look: [3.15, -0.6, -1] },
    { at: 'wick', pos: [2.9, 0.9, 6.0], look: [3.05, 0.0, -0.5] },
    { at: 'frame', offset: 0, pos: [0.4, 4.2, 20.5], look: [0.1, 1.9, -1.5], blend: 0.01 },
    { at: 'bolts', offset: 0, pos: [2.9, 0.9, 6.0], look: [3.05, 0.15, -0.5], blend: 0.01 },
    { at: tl.at('bolts', 0.6), offset: 0, pos: [0.4, 4.2, 20.5], look: [0.1, 1.9, -1.5], blend: 0.6 },
    { at: 'termites', offset: 0, pos: [3.2, 0.5, 7], look: [3.25, -0.4, -0.5], blend: 0.01 },
    { at: 'end', offset: 0, pos: [0.35, 5.8, 22.5], look: [0.2, 4.2, -1], blend: 0.01, push: 0.05 },      // lower in the frame, so the duck stays clear of the end card
  ]);

  // the house goes down in three drops: it's already leaning in frame 1, then "sinks", then "crack"
  const sinks = W('hook', 'sinks'), cracksAt = W('hook', 'crack'), CUT = tl.start('footing') - 0.1;
  const drop = (t0, t) => easeOutBounce(clamp01((t - t0) / 0.55));
  const sunk = t => 0.32 + 0.1 * tl.p('hook', 0, 0.6) + 0.3 * drop(sinks - 0.05, t) + 0.28 * drop(cracksAt - 0.12, t);
  const roofY = x => 2.8 + 2.1 - 2.1 * Math.abs(x) / 3.75;
  return t => {
    ctx.shake = 0;
    const inHook = t < CUT, wide = inHook || (tl.on('frame') && !tl.on('bolts')) || (tl.on('bolts') && t > tl.at('bolts', 0.6)) && !tl.on('termites') || tl.on('end');
    nextDoor.visible = !wide;
    // ---- dig: shallow, then below the frost line, then backfill around the new walls
    let dig = 0.02;
    if (tl.on('footing')) dig = lerp(0.02, -0.6, tl.p('footing', 0.0, 0.2));
    if (tl.on('frostline')) dig = lerp(-0.6, -1.8, tl.p('frostline', 0.15, 0.55));
    if (tl.on('forms')) dig = lerp(-1.8, 0.02, tl.p('forms', 0.85, 1));
    if (tl.on('wick')) dig = 0.02;
    digPlane.constant = dig;
    earth.visible = dig > -1.78 && !inHook;
    hookEarth.visible = hookLawn.visible = inHook;
    yardSoil.forEach(m => { m.clippingPlanes = inHook ? carve : null; });
    const sp = xSpanAt(P, Math.min(dig, -0.0001)) || [-3.7, 3.7];
    earthTop.visible = dig > -1.78 && !inHook; earthTop.scale.x = sp[1] - sp[0]; earthTop.position.set((sp[0] + sp[1]) / 2, dig - 0.002, -D / 2);
    lawnCover.visible = false;
    if (tl.on('wick')) { lawnCover.visible = true; lawnCover.position.y = 0.024; }

    // ---- shallow footing, and frost heaving it
    const poured = W('footing', 'pour'), spread = W('footing', 'spreads');
    const sK = smooth(poured, W('footing', 'footing') + 0.1, t) * (1 - tl.p('frostline', 0.05, 0.25));
    load.forEach((m, i) => { const k = easeOutBack(clamp01((t - spread - 0.07 * Math.abs(i - 2)) / 0.35)) * (tl.on('frost') ? 0 : 1); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.001, k * (1 + 0.07 * Math.sin(t * 9)))); });
    const heave = tl.p('frost', 0.35, 0.85);
    shallow.forEach((m, i) => {
      m.visible = sK > 0.01;
      m.scale.y = Math.max(0.001, sK);
      m.position.y = -0.6 + 0.15 * sK + 0.2 * heave * (i ? 1 : 0.7);
      m.rotation.z = (i ? 0.06 : -0.04) * heave;
    });
    const frostK = tl.p('frost', 0.05, 0.4) * (1 - tl.p('bend', 0, 0.4));
    frostMat.opacity = 0.55 * frostK;
    trenchFrost.forEach(m => { m.visible = tl.on('frost') && !tl.on('frostline'); });
    lenses.forEach((l, i) => {
      const k = tl.p('frost', 0.3, 0.8) * (1 - tl.p('frostline', 0.0, 0.3));
      if (k < 0.01) return lensI.hide(i);
      lensI.set(i, l.x, l.y, 0.006, l.s * k, 0, 0, (i % 3 - 1) * 0.2);
    });
    lensI.done();
    const lineK = tl.p('frostline', 0.0, 0.25) * (1 - tl.p('bend', 0.0, 0.15));
    for (let i = 0; i < 40; i++) { if (lineK < 0.01) { dashI.hide(i); continue; } dashI.set(i, -1 + i * 0.36, FROST, 0.008, lineK); }
    dashI.done();
    frostLabel.set(lineK > 0.2 ? 'FROST LINE' : '');
    frostLabel.sprite.position.set(2.3, FROST + 0.25, 0.2);
    const snowK = tl.p('frost', 0, 0.2) * (1 - tl.p('bend', 0, 0.3));
    snow.forEach((s, i) => {
      if (snowK < 0.02) return snowI.hide(i);
      const y = 6 - ((t * 1.1 + s.o) % 6.5);
      snowI.set(i, s.x + 0.3 * Math.sin(t + s.w), y, s.z, snowK);
    });
    snowI.done();
    ctx.setNight(0.22 * snowK);

    // ---- deep footing, bending and cracking without steel
    const deepK = tl.p('frostline', 0.55, 0.85) * (1 - tl.p('rebar', 0.0, 0.08));
    const squeeze = W('bend', 'squeeze'), stretch = W('bend', 'stretch'), breaks = W('bend', 'cracks');
    const sag = 0.35 * smooth(stretch, breaks, t) + 0.65 * drop(breaks - 0.05, t);
    // two arrows on top of it: pushing in from both ends (nothing happens), then pulling out (it snaps)
    const pulling = t > stretch - 0.12, ak = easeOutBack(clamp01((t - (pulling ? stretch - 0.12 : squeeze - 0.25)) / 0.3)) * (tl.on('rebar') || !tl.on('bend') ? 0 : 1);
    pushMat.color.set(pulling ? '#ff4b3e' : '#2fd07a');
    push.forEach((m, i) => {
      const beat = pulling ? 0.35 * smooth(stretch, breaks, t) + 0.05 * Math.sin(t * 24) : 0.32 * Math.abs(Math.sin((t - squeeze) * 5));
      m.visible = ak > 0.01; m.scale.setScalar(Math.max(0.001, ak));
      m.rotation.set(-Math.PI / 2, 0, (i === 0) === pulling ? 0 : Math.PI);
      m.position.set(WX, -1.8 + 0.3 + 0.02, (i ? -4.75 : -1.3) + (i ? -1 : 1) * (pulling ? beat : -beat));
    });
    deepGroups.forEach((halves, si) => halves.forEach((pv, h) => {
      pv.visible = deepK > 0.01;
      pv.scale.y = Math.max(0.001, deepK);
      const a = si === 1 ? 0.045 * sag : 0;
      pv.rotation.x = h ? a : -a;
      pv.position.z = h ? -D : 0.005 + 0.07 * (si === 1 ? sag : 0);
    }));
    bentCrack.visible = t > breaks - 0.05 && deepK > 0.9;
    bentCrack.position.set(WX, -1.8 + 0.3 - 0.135 * sag + 0.012, -D / 2 + 0.03);
    bentCrack.scale.set(1, 1 + 0.9 * sag, 1);

    // ---- rebar, then the new footing poured around it
    rods.forEach((r, i) => {
      const k = tl.p('rebar', 0.1 + (i % 3) * 0.05, 0.3 + (i % 3) * 0.05);
      r.visible = k > 0.001;
      r.position.set(r.userData.x, -1.66 + (1 - k) * 1.6, -D / 2);
    });
    const pour = tl.p('rebar', 0.35, 0.6);
    newFooting.forEach(m => { m.visible = pour > 0.001; m.scale.y = Math.max(0.001, pour); });
    rebarDots.forEach(d => { d.visible = pour > 0.95; });

    // ---- forms, the walls, then the forms come off
    const fK = tl.p('forms', 0.0, 0.2), fOff = tl.p('forms', 0.8, 0.95);
    forms.forEach(m => { m.visible = fK > 0.001 && fOff < 0.999; m.position.set(m.userData.x, -0.5 + (1 - fK) * 3 + fOff * 3, -D / 2 + 0.02); });
    const wallK = tl.p('forms', 0.2, 0.75);
    walls.forEach(m => { m.visible = wallK > 0.001; m.scale.y = Math.max(0.001, wallK); });
    wallBar.forEach(m => { m.visible = wallK > 0.98; });

    // ---- a bare board soaks up water and rots
    const bareK = easeOutBounce(tl.lin('wick', 0.0, 0.2)), bareOff = tl.p('sill', 0.0, 0.2);
    bare.forEach(m => { m.visible = bareK > 0 && bareOff < 0.999; m.position.y = WALL_TOP + 0.07 + (1 - bareK) * 1.5 + bareOff * 2; });
    const rotK = tl.p('wick', 0.45, 0.95);
    bareMat.color.copy(mixColor('#c79a5b', '#5d4b33', rotK));
    rots.forEach((r, i) => {
      const k = clamp01((rotK - r.f) / 0.4) * (1 - bareOff);
      if (k < 0.01) return rotI.hide(i);
      rotI.set(i, r.x, r.y, 0.022, k);
    });
    rotI.done();
    const wickK = tl.p('wick', 0.2, 0.35) * (1 - tl.p('sill', 0, 0.2));
    wicks.forEach((w, i) => {
      if (wickK < 0.01) return wickI.hide(i);
      const q = (t * 0.5 + w.ph) % 1;
      wickI.set(i, w.x, lerp(-1.4, WALL_TOP + 0.08, q), 0.02, wickK);
    });
    wickI.done();

    // ---- foam gasket, then the treated sill plate
    const gK = tl.p('sill', 0.25, 0.4);
    gasket.forEach(m => { m.visible = gK > 0.001; m.scale.y = Math.max(0.001, gK); });
    const pK = easeOutBounce(tl.lin('sill', 0.45, 0.7));
    sill.forEach(m => { m.visible = pK > 0; m.position.y = WALL_TOP + 0.1 + (1 - pK) * 1.5; });

    // ---- the house: sinks in the hook, gets lifted away, comes back, slides off in the quake, gets bolted down
    let hy = 0, hx = 0, hrz = 0, hVis = true;
    if (inHook) {
      const k = sunk(t);
      hrz = -0.25 * k; hy = -SILL_TOP - 3.25 * Math.sin(-hrz);        // turns about its left corner, so only the right side goes down
      const jolt = t0 => clamp01(1 - (t - t0) / 0.45) * (t > t0 ? 1 : 0);
      ctx.shake = 0.03 + 0.16 * Math.max(jolt(0), jolt(sinks + 0.1), jolt(cracksAt + 0.05));
    } else if (!tl.on('frame')) hVis = false;
    else {
      hy = 9 * (1 - easeOutBounce(tl.lin('frame', 0.0, 0.7)));
      const slide = tl.on('bolts') ? 0 : tl.p('quake', 0.35, 0.9);
      hx = 1.1 * slide; hy -= 0.5 * slide * slide; hrz = -0.12 * slide;
      const shaking = tl.on('quake') && !tl.on('bolts') ? tl.p('quake', 0.1, 0.25) : 0;
      const shaking2 = tl.p('bolts', 0.7, 0.78) * (1 - tl.p('bolts', 0.95, 1));
      ctx.shake = 0.12 * Math.max(shaking, shaking2);
      hx += 0.04 * Math.sin(t * 45) * Math.max(shaking * (1 - slide), shaking2 * 0.3);
    }
    house.visible = hVis;
    house.position.set(hx, SILL_TOP + hy, 0);
    house.rotation.z = hrz;
    if (inHook) { house.updateMatrixWorld(); carve.forEach((q, i) => q.copy(carveAt[i]).applyMatrix4(house.matrixWorld)); }
    const tip = inHook ? smooth(sinks, sinks + 0.75, t) : tl.on('frame') && !tl.on('bolts') ? tl.p('quake', 0.5, 0.95) : 0;
    sofa.forEach(m => { m.position.x = -1.0 + 3.05 * tip * tip; });
    lamp.rotation.z = -1.35 * (inHook ? easeOutBounce(clamp01((t - sinks - 0.1) / 0.8)) : 0.8 * tip) - (inHook ? 0.25 * sunk(t) : 0);
    const crackK = inHook ? 0.35 + 0.4 * tl.p('hook', 0, 0.6) + 0.5 * smooth(cracksAt - 0.1, cracksAt + 0.2, t) : 0;
    cracks.forEach(m => { m.visible = inHook; m.geometry.setDrawRange(0, 6 * Math.round(m.userData.n / 6 * clamp01((crackK - m.userData.from) / 0.55))); });
    // the bolt slides up through the concrete and the board, then the washer and nut come down on "lock"
    const boltK = tl.p('bolts', 0.02, 0.22), nutK = tl.p('bolts', 0.42, 0.58);
    bolt.visible = boltK > 0.001;
    bolt.position.y = WALL_TOP - 0.75 * (1 - boltK);
    washer.visible = nut.visible = nutK > 0.001;
    washer.position.y = 0.185 + 0.5 * (1 - nutK); nut.position.y = 0.23 + 0.5 * (1 - nutK);

    // ---- termites climb a mud tube; treated soil stops them
    const tubeK = tl.p('termites', 0.1, 0.7) * (1 - tl.p('shield', 0.3, 0.9));
    tube.visible = tubeK > 0.01; tube.scale.y = Math.max(0.001, (WALL_TOP + 1.0) * tubeK);
    const tK = tl.p('termites', 0.05, 0.2) * (1 - tl.p('shield', 0.2, 0.6));
    terms.forEach((m, i) => {
      if (tK < 0.01) return termI.hide(i);
      const q = (t * 0.25 + m.ph) % 1, top = -0.9 + (WALL_TOP + 1.0) * tubeK;
      termI.set(i, WX + 0.235 + 0.01 * Math.sin(t * 9 + m.wob), lerp(-1.1, top, q), 0.03, tK);
    });
    termI.done();
    treatMat.opacity = 0.35 * tl.p('shield', 0.0, 0.3) * (tl.on('end') ? 0 : 1);
    const gapK = tl.p('shield', 0.5, 0.7) * (tl.on('end') ? 0 : 1);
    gapArrow.visible = gapK > 0.01; gapArrow.scale.set(1, Math.max(0.001, gapK), 1);

    // ---- the duck: slides down the tipping roof, watches the digging, rides the roof through the quake
    const dk = duck.group;
    dk.scale.setScalar(0.85); dk.visible = true;
    duck.tint('#ffffff', 0);
    if (wide) {
      let x = 0, up = 0, tilt = 0, turn = -0.7;
      if (inHook) {
        const s1 = clamp01(t / (sinks + 0.35));                                   // starts partway down the slope, stops at the gutter
        x = lerp(0.9, 2.55, s1 * s1); turn = -0.45;
        tilt = -0.51 + 0.16 * Math.sin(t * 13) * (0.35 + 0.65 * s1);
        up = 0.35 * Math.max(0, Math.sin(clamp01((t - cracksAt) / 0.4) * Math.PI));
      } else if (tl.on('end')) {
        const hop = [0.25, 0.95].map(d => clamp01((t - tl.start('end') - d) / 0.62));    // jumps on the roof twice; the house doesn't care
        up = 0.95 * Math.max(...hop.map(h => Math.sin(h * Math.PI)));
        tilt = 0.12 * Math.sin(t * 3) * tl.p('end', 0.4, 0.5);
      } else {
        const b = tl.on('bolts') ? tl.p('bolts', 0.7, 0.78) * 0.5 : tl.p('quake', 0.1, 0.25);
        up = 0.32 * Math.abs(Math.sin(t * 14)) * b; tilt = 0.4 * Math.sin(t * 11) * b;
        x = 1.6 * tl.p('quake', 0.5, 0.95) * (tl.on('bolts') ? 0 : 1);
        if (x > 0.05) tilt -= 0.4;
      }
      const c = Math.cos(hrz), n = Math.sin(hrz), y = roofY(x);
      dk.position.set(hx + x * c - y * n, SILL_TOP + hy + x * n + y * c + up - 0.04, -1.0);
      dk.rotation.set(0, turn, hrz + tilt);
    } else {
      const near = tl.on('wick') && !tl.on('termites');
      dk.position.set(near ? 3.68 : tl.on('termites') ? 4.05 : 4.18, 0.02, -1.2); dk.rotation.set(0, near ? -2.2 : -2.4, 0);
      if (tl.on('bend') && t < tl.at('rebar', 0.55)) { dk.position.set(1.95, -0.28, -2.3); dk.rotation.set(0, -0.5, 0); dk.position.y += 0.3 * Math.max(0, Math.sin(clamp01((t - breaks) / 0.35) * Math.PI)); }
      if (tl.on('footing') && !tl.on('frost')) dk.rotation.z = 0.12 * Math.sin(t * 16) * (1 - tl.p('footing', 0.15, 0.25));
      const cold = tl.p('frost', 0.1, 0.4) * (1 - tl.p('bend', 0, 0.01));
      if (cold > 0) { duck.body.color.lerp(new THREE.Color('#c4e8ff'), 0.6 * cold); dk.position.x += 0.02 * Math.sin(t * 70) * cold; }
    }
  };
}
