// 011 - How a deck is built. A side cutaway at z = 0 through the house wall and the deck:
// ledger bolted to the rim joist, flashing, footings below the frost line, post bases, beam,
// joists in hangers, deck boards (seen end-on) and the railing. The deck runs back along -z.
import {
  THREE, lerp, clamp01, rng, easeOutBack, easeOutBounce, mixColor, makeDuck, makeLabel, instanced, shapeOf,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1111);
  const add = (m, cast = false, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const basic = o => new THREE.MeshBasicMaterial(o);
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const flat = (pts, mat, z, parent = scene) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), mat); m.position.z = z; parent.add(m); return m; };
  // a box given by its x/y/z extents
  const slab = (x0, x1, y0, y1, z0, z1, mat, parent = scene, cast = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  };
  const ribbon = (P, w) => {
    const L = [], Rr = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      L.push([P[i][0] + nx * w / 2, P[i][1] + ny * w / 2]); Rr.push([P[i][0] - nx * w / 2, P[i][1] - ny * w / 2]);
    }
    return [...L, ...Rr.reverse()];
  };

  const D = 7, HOUSE_D = 14;
  const WALL = 2.93;                                   // outside face of the siding
  const LED0 = 2.905, LED1 = 2.965, LY0 = 2.04, LY1 = 2.42;  // ledger
  const JT = 2.42, JB = 2.12, BY0 = 1.74;               // joist top/bottom, beam bottom
  const BX0 = -1.02, BX1 = -0.895, RX0 = -1.12, RX1 = -1.06;
  const PX0 = -1.07, PX1 = -0.84, FX0 = -1.2, FX1 = -0.7, FTOP = 0.12, FBOT = -1.95, FROST = -1.6;
  const DECK = 2.48, RAIL = DECK + 1.5;
  const postZ = [0, -3.0, -6.0];

  // ---------------- yard, soil and sky ----------------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), basic({ map: lib.tex.skyDay, fog: false, depthWrite: false }));
  sky.position.set(0, 26, -90); scene.add(sky);
  const grassTex = lib.tex.grass.clone(); grassTex.repeat.set(1 / 4, 1 / 4); grassTex.needsUpdate = true;
  add(new THREE.Mesh(new THREE.PlaneGeometry(17, 42).rotateX(-Math.PI / 2), lib.std({ map: grassTex })), false, true).position.set(WALL - 8.5, 0, -19);
  flat(rect(-14, -3.2, 3.0, 0), lib.soil(), 0);
  flat(rect(-14, -0.08, 3.0, 0), lib.mat.grassDark, 0.001);
  flat(rect(-14, -3.25, 3.0, -3.2), basic({ color: '#e8dcc8' }), 0.001);
  const fence = add(new THREE.Mesh(new THREE.BoxGeometry(40, 1.6, 0.12), lib.std({ map: lib.tex.planks.clone() })), true, true);
  fence.material.map.repeat.set(40 / 3.2, 1); fence.material.map.needsUpdate = true; fence.position.set(-6, 0.8, -16);
  [[-7, -11, 1.3], [-11, -20, 1.5], [-3, -24, 1.6]].forEach(([x, z, s]) => {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 3.2 * s, 8), lib.mat.bark); tr.position.y = 1.6 * s; g.add(tr);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.85 + R() * 0.6) * s, 1), i % 2 ? lib.mat.leafA : lib.mat.leafB); b.position.set((R() - 0.5) * 2 * s, (3.1 + R() * 1.5) * s, (R() - 0.5) * 2 * s); g.add(b); }
    g.position.set(x, 0, z); scene.add(g);
  });

  // ---------------- the house wall, in section ----------------
  const conc = lib.std({ color: '#b3aea6', roughness: 0.9 });
  const wood = lib.std({ color: '#d9b27a' }), woodEnd = basic({ color: '#c08f52' });
  const sidTex = lib.tex.siding.clone(); sidTex.repeat.set(HOUSE_D / 2, 2); sidTex.needsUpdate = true;
  slab(3.0, 3.6, -1.9, 2.0, 0, -HOUSE_D, conc);
  slab(WALL, 3.21, 2.62, 6.2, 0, -HOUSE_D, lib.std({ map: sidTex }));
  const lowSiding = slab(WALL, 2.97, 2.05, 2.62, 0, -HOUSE_D, lib.std({ map: sidTex }));
  slab(2.965, 3.06, 2.05, 2.62, 0, -HOUSE_D, lib.std({ color: '#cdb48a' }));
  slab(2.6, 3.4, 6.2, 6.45, 0.3, -HOUSE_D, lib.std({ color: '#5b4c44' }));
  const doorZ0 = -1.6, doorZ1 = -3.6;
  slab(2.9, WALL, 2.52, 5.7, doorZ0, doorZ1, lib.mat.trim);
  slab(2.89, 2.91, 2.6, 5.6, doorZ0 - 0.08, doorZ1 + 0.08, lib.std({ color: '#7fb5d6', roughness: 0.1, metalness: 0.2 }));
  const faces = [
    [rect(3.0, -1.9, 3.6, 2.0), basic({ color: '#a19c94' })],
    [rect(3.0, 2.0, 3.6, 2.05), woodEnd],
    [rect(3.0, 2.05, 3.06, 2.43), woodEnd],
    [rect(3.06, 2.05, 6.5, 2.43), basic({ color: '#e2bf8a' })],
    [rect(3.0, 2.43, 6.5, 2.48), basic({ color: '#c8a46e' })],
    [rect(2.972, 2.05, 3.0, 6.2), basic({ color: '#d2b07a' })],
    [rect(3.0, 2.48, 3.18, 2.54), woodEnd],
    [rect(3.0, 2.54, 3.18, 6.0), basic({ color: '#f2a7b8' })],
    [rect(3.18, 2.48, 3.21, 6.0), basic({ color: '#f4f1ea' })],
    [rect(3.0, 6.0, 3.18, 6.12), woodEnd],
    [rect(2.965, 2.05, 2.972, 6.2), basic({ color: '#f7f7f7' })],
    [rect(WALL, 2.62, 2.965, 6.2), basic({ color: '#d8ccb6' })],
    [rect(3.21, 2.48, 7, 6.0), basic({ color: '#efe6d6' })],
  ];
  const faceMeshes = faces.map(([p, m], i) => flat(p, m, 0.001 + i * 0.0001));
  const rimFace = faceMeshes[2], rimMat = faces[2][1] = basic({ color: '#c08f52' }); rimFace.material = rimMat;
  const lowSidingFace = flat(rect(WALL, 2.05, 2.965, 2.62), basic({ color: '#d8ccb6' }), 0.0025);
  const interior = add(new THREE.Mesh(new THREE.PlaneGeometry(4, 3.5), basic({ color: '#e9dfcf' })), false, false); interior.position.set(5.2, 4.25, -3);

  // ---------------- ledger, bolts, flashing ----------------
  const ledgerMat = lib.std({ color: '#b98e55' });
  const ledger = slab(LED0, LED1, LY0, LY1, 0, -D, ledgerMat);
  const ledgerFace = flat(rect(LED0, LY0, LED1, LY1), basic({ color: '#a97d45' }), 0.003);
  const bolts = new THREE.Group(); scene.add(bolts);
  for (const y of [2.13, 2.33]) {
    flat(rect(2.885, y - 0.011, 3.075, y + 0.011), basic({ color: '#3a3d42' }), 0.004, bolts);
    flat(rect(2.885, y - 0.045, 2.9, y + 0.045), basic({ color: '#9aa1a8' }), 0.0042, bolts);
    flat(rect(3.06, y - 0.03, 3.08, y + 0.03), basic({ color: '#6c7178' }), 0.0042, bolts);
  }
  const boltHeads = instanced(ctx, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10).rotateZ(Math.PI / 2), lib.std({ color: '#9aa1a8', metalness: 0.6 }), 20);
  const flashPts = [[2.968, 2.7], [2.968, 2.427], [2.898, 2.427], [2.898, 2.36]];
  const flashing = new THREE.Group(); scene.add(flashing);
  flat(ribbon(flashPts, 0.022), basic({ color: '#eef3f6' }), 0.005, flashing);
  slab(2.898, 2.968, 2.42, 2.434, 0, -D, lib.std({ color: '#c9d0d6', metalness: 0.5, roughness: 0.3 }), flashing, false);
  const rotMat = basic({ color: '#3f3420', transparent: true, opacity: 0, depthWrite: false });
  const rot = flat(rect(2.9, 2.04, 3.06, 2.43), rotMat, 0.0045);

  // ---------------- footings, frost, posts, bases, beam ----------------
  const hole = flat(rect(FX0, FBOT, FX1, 0), basic({ color: '#3b2a1c' }), 0.0012);
  const holeClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 10); hole.material.clippingPlanes = [holeClip];
  const pourClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), -10);
  const footFaceMat = basic({ color: '#bdb8b0', clippingPlanes: [pourClip] });
  const footFace = flat(rect(FX0, FBOT, FX1, FTOP), footFaceMat, 0.0016);
  const footings = postZ.map(z => slab(FX0, FX1, FBOT, FTOP, Math.min(0, z + 0.135), z - 0.365, lib.std({ color: '#bdb8b0', clippingPlanes: [pourClip] })));
  const frost = flat(rect(-14, FROST, 3.0, -0.08), basic({ color: '#a8dcff', transparent: true, opacity: 0, depthWrite: false }), 0.0014);
  const frostLine = new THREE.Group(); scene.add(frostLine);
  for (let x = -6; x < 3; x += 0.25) flat(rect(x, FROST - 0.012, x + 0.14, FROST + 0.012), basic({ color: '#ffffff' }), 0.0018, frostLine);
  const frostLabel = makeLabel(ctx, { height: 0.3 }); frostLabel.sprite.position.set(-2.4, FROST + 0.22, 0.2);
  const crystalI = instanced(ctx, new THREE.PlaneGeometry(0.05, 0.05).rotateZ(Math.PI / 4), basic({ color: '#ffffff' }), 30);
  const crystals = Array.from({ length: 30 }, () => ({ x: -4.5 + R() * 6.8, y: FROST + 0.1 + R() * 1.35 }));
  const postMat = lib.std({ color: '#9b7a52' });
  const posts = postZ.map(z => slab(PX0, PX1, 0, 1.54, z, z - 0.23, postMat));
  const wick = postZ.map(z => slab(PX0 - 0.004, PX1 + 0.004, 0, 0.45, z + 0.004, z - 0.234, new THREE.MeshBasicMaterial({ color: '#3a2a16', transparent: true, opacity: 0, depthWrite: false }), scene, false));
  const steel = lib.std({ color: '#b7bec5', metalness: 0.6, roughness: 0.3 });
  const bases = postZ.map(z => {
    const g = new THREE.Group(); scene.add(g);
    slab(PX0 - 0.02, PX1 + 0.02, FTOP, FTOP + 0.02, z + 0.01, z - 0.24, steel, g);
    slab(PX0 - 0.02, PX0, FTOP, FTOP + 0.18, z + 0.01, z - 0.24, steel, g);
    slab(PX1, PX1 + 0.02, FTOP, FTOP + 0.18, z + 0.01, z - 0.24, steel, g);
    return g;
  });
  const beam = slab(BX0, BX1, BY0, JB, 0, -D, lib.std({ color: '#c59a5e' }));
  const beamSeam = flat(rect(-0.96, BY0, -0.955, JB), basic({ color: '#6e5232' }), 0.002);
  const rim = slab(RX0, RX1, JB, JT, 0, -D, lib.std({ color: '#c59a5e' }));

  // ---------------- joists, hangers, boards ----------------
  const JN = Math.floor(D / 0.667) + 1;
  const joistI = instanced(ctx, new THREE.BoxGeometry(LED0 - RX1, JT - JB, 0.06), lib.std({ color: '#d6ad72' }), JN);
  const hangerI = instanced(ctx, new THREE.BoxGeometry(0.12, JT - JB - 0.02, 0.075), steel, JN);
  const spacing = makeLabel(ctx, { height: 0.3 });
  const boardW = 0.23, gap = 0.028, BN = 15, bx0 = RX0 - 0.03;
  const boardI = instanced(ctx, new THREE.BoxGeometry(boardW, 0.06, D), lib.std({ color: '#b98252' }), BN);
  for (let i = 0; i < BN; i++) boardI.mesh.setColorAt(i, new THREE.Color(['#b98252', '#c48e5c', '#ad7948'][i % 3]));

  // ---------------- railing ----------------
  const railMat = lib.std({ color: '#f2efe8' });
  const railGroup = new THREE.Group(); scene.add(railGroup);
  [-0.08, -2.4, -4.7, -6.92].forEach(z => slab(-1.27, -1.12, 1.95, RAIL, z + 0.075, z - 0.075, railMat, railGroup));
  slab(-1.31, -1.08, RAIL, RAIL + 0.06, 0, -D, railMat, railGroup);
  slab(-1.24, -1.15, 2.56, 2.63, 0, -D, railMat, railGroup);
  for (let z = -0.25; z > -D + 0.1; z -= 0.21) slab(-1.225, -1.165, 2.63, RAIL, z + 0.03, z - 0.03, railMat, railGroup);
  slab(-1.2, 2.88, RAIL, RAIL + 0.06, -6.86, -7.0, railMat, railGroup);
  slab(-1.2, 2.88, 2.56, 2.63, -6.9, -6.96, railMat, railGroup);
  for (let x = -1.0; x < 2.85; x += 0.21) slab(x - 0.03, x + 0.03, 2.63, RAIL, -6.9, -6.96, railMat, railGroup);
  slab(2.75, 2.88, 2.4, RAIL, -6.86, -7.0, railMat, railGroup);

  // ---------------- the hook: a deck just nailed to the siding ----------------
  const hook = new THREE.Group(); scene.add(hook);
  const hookPivot = new THREE.Group(); hookPivot.position.set(-0.955, JB, 0); hook.add(hookPivot);
  const hk = new THREE.Group(); hk.position.set(0.955, -JB, 0); hookPivot.add(hk);
  for (let k = 0; k < JN; k++) slab(RX1, WALL - 0.01, JB, JT, -0.03 - k * 0.667 + 0.03, -0.03 - k * 0.667 - 0.03, lib.std({ color: '#d6ad72' }), hk);
  for (let i = 0; i < BN; i++) { const x = bx0 + i * (boardW + gap); slab(x, x + boardW, JT, JT + 0.06, 0, -D, lib.std({ color: ['#b98252', '#c48e5c', '#ad7948'][i % 3] }), hk); }
  slab(BX0, BX1, BY0, JB, 0, -D, lib.std({ color: '#c59a5e' }), hk);
  slab(RX0, RX1, JB, JT, 0, -D, lib.std({ color: '#c59a5e' }), hk);
  const hookPosts = postZ.map(z => slab(PX0, PX1, 0, BY0, z, z - 0.23, postMat, hook));
  const nailI = instanced(ctx, new THREE.SphereGeometry(0.02, 8, 6), basic({ color: '#2b2b2b' }), 12);

  // ghost of the deck for "the far end"
  const ghost = add(new THREE.Mesh(new THREE.BoxGeometry(LED0 - RX0, DECK - JB, D).translate(-(LED0 - RX0) / 2, (DECK - JB) / 2, -D / 2), basic({ color: '#bfe2ff', transparent: true, opacity: 0, depthWrite: false })), false, false);
  ghost.position.set(LED0, JB, 0);
  const ghostEdges = new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); ghost.add(ghostEdges);
  const askLabel = makeLabel(ctx, { height: 0.5 });
  askLabel.sprite.position.set(-0.6, 1.35, 0.4);

  // ---------------- weather and water ----------------
  const rainI = instanced(ctx, new THREE.BoxGeometry(0.012, 0.28, 0.012), basic({ color: '#d9efff', transparent: true, opacity: 0.7 }), 140);
  const rain = Array.from({ length: 140 }, () => ({ x: -3.0 + R() * 5.9, z: -4.5 + R() * 5.2, o: R() }));
  const wallWaterI = instanced(ctx, new THREE.CircleGeometry(0.018, 8), basic({ color: '#5fc6ff' }), 16);
  const wetDrop = instanced(ctx, new THREE.SphereGeometry(0.03, 8, 6), basic({ color: '#5fc6ff' }), 24);
  const sprayI = instanced(ctx, new THREE.SphereGeometry(0.025, 6, 5), basic({ color: '#5fc6ff' }), 10);

  const duck = makeDuck(ctx);

  // ---------------- camera ----------------
  ctx.shots([
    { at: 0, offset: 0, pos: [-3.0, 3.6, 8.4], look: [0.9, 1.5, -1.0], push: 0.05 },
    { at: 'ledger', pos: [2.05, 2.8, 2.7], look: [2.93, 2.35, 0] },
    { at: 'far', pos: [-2.2, 3.4, 8.6], look: [0.8, 1.5, -0.6] },
    { at: 'footing', pos: [-2.3, 0.4, 5.4], look: [-0.95, -0.7, 0] },
    { at: 'posts', pos: [-2.6, 1.1, 4.4], look: [-0.95, 0.45, -0.6] },
    { at: 'beam', pos: [-2.6, 2.6, 5.0], look: [-0.95, 1.75, -0.6] },
    { at: 'joists', pos: [-0.4, 8.6, 4.2], look: [0.9, 2.2, -3.0] },
    { at: 'boards', pos: [-0.6, 7.6, 5.4], look: [0.9, 2.3, -2.6] },
    { at: 'fall', pos: [-3.3, 3.3, 5.4], look: [-0.9, 2.7, -1.0] },
    { at: 'end', pos: [-3.8, 4.6, 11.2], look: [0.6, 2.0, -2.5], push: 0.06 },
  ]);

  return t => {
    ctx.shake = 0;
    // ---- hook: the nailed-on deck rips off the house and drops
    const rip = tl.lin('hook', 0.5, 0.78), drop = -0.5 * rip * rip, gone = 1 - tl.p('ledger', 0.0, 0.12);
    hook.visible = gone > 0.01; hook.scale.setScalar(Math.max(0.001, gone));
    hookPivot.rotation.z = drop;
    hookPosts.forEach(p => { p.rotation.z = 0.25 * rip * rip; });
    for (let i = 0; i < 12; i++) {
      const z = -0.3 - i * 0.55, pop = tl.p('hook', 0.42, 0.55);
      if (!hook.visible || pop > 0.98) { nailI.hide(i); continue; }
      nailI.set(i, WALL - 0.01 - 0.25 * pop * (1 + (i % 3) * 0.3), 2.3 + 0.3 * pop * pop, z, 1);
    }
    nailI.done();
    if (tl.on('hook') && !tl.on('ledger')) ctx.shake = 0.03 * tl.p('hook', 0.74, 0.78) * (1 - tl.p('hook', 0.85, 0.95));

    // ---- the ledger goes on: siding comes off, board, bolts
    const sidOff = tl.p('ledger', 0.05, 0.25);
    lowSiding.visible = lowSidingFace.visible = sidOff < 0.99;
    lowSiding.scale.y = lowSidingFace.scale.y = 1;
    lowSiding.position.x = (WALL + 2.97) / 2 - sidOff * 0.6; lowSidingFace.position.x = -sidOff * 0.6;
    const ledK = easeOutBack(tl.lin('ledger', 0.25, 0.5));
    [ledger, ledgerFace].forEach(m => { m.visible = ledK > 0; });
    ledger.position.x = (LED0 + LED1) / 2 - (1 - Math.min(1, ledK)) * 0.8; ledgerFace.position.x = -(1 - Math.min(1, ledK)) * 0.8;
    const boltK = tl.p('ledger', 0.55, 0.8);
    bolts.visible = boltK > 0.01; bolts.position.x = -(1 - boltK) * 0.4;
    for (let i = 0; i < 20; i++) {
      const z = -0.5 - (i >> 1) * 0.7, y = i % 2 ? 2.33 : 2.13;
      if (boltK < 0.01 || z < -D) { boltHeads.hide(i); continue; }
      boltHeads.set(i, LED0 - 0.01 - (1 - boltK) * 0.4, y, z, 1);
    }
    boltHeads.done();

    // ---- rain gets behind the ledger and rots the rim; flashing fixes it
    const wetRain = tl.p('wet', 0.0, 0.1) * (1 - tl.p('flash', 0.85, 1));
    const rotK = tl.p('wet', 0.4, 0.9) * (1 - tl.p('flash', 0.5, 0.9));
    rotMat.opacity = 0.45 * rotK; rot.visible = rotK > 0.01;
    rimMat.color.copy(mixColor('#c08f52', '#6e5433', rotK));
    ledgerMat.color.copy(mixColor('#b98e55', '#7d6342', rotK));
    const flK = tl.p('flash', 0.08, 0.4);
    flashing.visible = flK > 0.01; flashing.position.y = (1 - flK) * 0.6;
    for (let i = 0; i < 16; i++) {
      if (wetRain < 0.05) { wallWaterI.hide(i); continue; }
      const q = (t * 0.6 + i / 16) % 1;
      let x, y;
      if (!tl.on('flash') || flK < 0.9) {               // down the siding, then behind the ledger
        if (q < 0.5) { x = WALL - 0.006; y = lerp(3.6, 2.64, q / 0.5); } else { x = 2.968; y = lerp(2.6, 2.05, (q - 0.5) / 0.5); }
      } else {                                           // down the siding, over the flashing, off the drip edge
        if (q < 0.45) { x = WALL - 0.006; y = lerp(3.6, 2.72, q / 0.45); }
        else if (q < 0.6) { x = lerp(2.96, 2.9, (q - 0.45) / 0.15); y = 2.44; }
        else { x = 2.89; y = lerp(2.4, 0.05, (q - 0.6) / 0.4); }
      }
      wallWaterI.set(i, x, y, 0.008, wetRain);
    }
    wallWaterI.done();

    // ---- the far end: a ghost deck sags; then footings below the frost line
    const ghostK = tl.p('far', 0.05, 0.25) * (1 - tl.p('footing', 0.0, 0.2));
    ghost.visible = ghostK > 0.01; ghost.material.opacity = 0.45 * ghostK; ghostEdges.material.opacity = ghostK;
    ghost.rotation.z = 0.12 * tl.p('far', 0.2, 0.6) + 0.015 * Math.sin(t * 5) * ghostK;
    askLabel.set(ghostK > 0.5 && tl.p('far', 0.35, 0.4) > 0 ? '?' : null);
    const digK = tl.p('footing', 0.05, 0.3), pourK = tl.p('footing', 0.35, 0.6);
    holeClip.constant = -lerp(0.01, FBOT, digK); hole.visible = digK > 0.01;
    pourClip.constant = lerp(FBOT - 0.01, FTOP + 0.01, pourK);
    footFace.visible = pourK > 0.01; footings.forEach(f => { f.visible = pourK > 0.01; });
    const frostK = tl.p('footing', 0.45, 0.7) * (1 - tl.p('posts', 0.2, 0.5));
    frost.material.opacity = 0.35 * frostK; frost.visible = frostLine.visible = frostK > 0.01;
    frostLabel.set(frostK > 0.4 ? 'FROST LINE' : null);
    crystals.forEach((c, i) => { if (frostK < 0.05) crystalI.hide(i); else crystalI.set(i, c.x, c.y, 0.0019, frostK * (0.7 + 0.3 * Math.sin(t * 3 + i))); });
    crystalI.done();
    if (tl.on('footing') && !tl.on('posts')) ctx.shake = 0.01 * tl.p('footing', 0.75, 0.8) * (1 - tl.p('footing', 0.9, 0.95));

    // ---- posts: wet at the bottom, then lifted onto metal bases
    const postK = easeOutBounce(tl.lin('posts', 0.0, 0.25));
    const lift = 0.08 * tl.p('bases', 0.15, 0.45);
    posts.forEach(p => { p.visible = postK > 0; p.scale.y = 1; p.position.y = FTOP + 0.77 + (1 - postK) * 1.5 + lift; });
    const wickK = tl.p('posts', 0.35, 0.85) * (1 - tl.p('bases', 0.4, 0.8));
    wick.forEach(w => { w.visible = wickK > 0.01; w.material.opacity = 0.7 * wickK; w.position.y = FTOP + 0.225 + lift; });
    const baseK = tl.p('bases', 0.1, 0.4);
    bases.forEach(b => { b.visible = baseK > 0.01; b.scale.y = Math.max(0.001, baseK); });
    const postRain = tl.p('posts', 0.15, 0.3) * (1 - tl.p('bases', 0.3, 0.6));
    for (let i = 0; i < 24; i++) {
      if (postRain < 0.05) { wetDrop.hide(i); continue; }
      const q = (t * 0.7 + i / 24) % 1, z = postZ[i % 3] - 0.115 + 0.13;
      wetDrop.set(i, lerp(PX0 - 0.1, PX0 + 0.05, (i % 4) / 4), lerp(0.6, FTOP + 0.02, q), z, postRain);
    }
    wetDrop.done();

    // ---- beam, joists, boards
    const beamK = easeOutBounce(tl.lin('beam', 0.05, 0.35));
    beam.visible = rim.visible = beamSeam.visible = beamK > 0;
    beam.position.y = (BY0 + JB) / 2 + (1 - beamK) * 1.5; beamSeam.position.y = (1 - beamK) * 1.5;
    rim.visible = tl.p('joists', 0.7, 0.8) > 0; rim.position.y = (JB + JT) / 2 + (1 - tl.p('joists', 0.7, 0.85)) * 1.0;
    const jSeq = tl.lin('joists', 0.05, 0.6) * (JN + 1.5);
    for (let k = 0; k < JN; k++) {
      const s = easeOutBounce(clamp01((jSeq - k) / 1.5)), z = -0.03 - k * 0.667;
      if (s <= 0 || z < -D + 0.03) { joistI.hide(k); hangerI.hide(k); continue; }
      joistI.set(k, (RX1 + LED0) / 2, (JB + JT) / 2 + (1 - s) * 1.2, z);
      const hk2 = tl.p('joists', 0.0, 0.08);
      hangerI.set(k, LED0 - 0.06, (JB + JT) / 2, z, hk2);
    }
    joistI.done(); hangerI.done();
    spacing.sprite.position.set(0.9, JT + 0.35, -1.0);
    spacing.set(tl.p('joists', 0.65, 0.7) > 0 && !tl.on('boards') ? '16 inches' : null);
    const bSeq = tl.lin('boards', 0.03, 0.55) * (BN + 1);
    for (let i = 0; i < BN; i++) {
      const j = BN - 1 - i, s = easeOutBounce(clamp01((bSeq - i) / 1.2)), x = bx0 + j * (boardW + gap) + boardW / 2;
      if (s <= 0) { boardI.hide(j); continue; }
      boardI.set(j, x, JT + 0.03 + (1 - s) * 1.0, -D / 2);
    }
    boardI.done();

    // ---- rain: on the wall (wet), on the posts, and draining through the board gaps
    const rainK = Math.max(tl.p('hook', 0, 0.1) * (1 - tl.p('ledger', 0, 0.15)), wetRain, postRain, tl.p('boards', 0.55, 0.65) * (1 - tl.p('fall', 0.0, 0.3)));
    const deckOn = tl.p('boards', 0.55, 0.6) > 0;
    rain.forEach((r, i) => {
      if (rainK < 0.02) return rainI.hide(i);
      let bottom = 0;
      if (deckOn && r.x > RX0 && r.x < LED0 && i % 4) bottom = DECK;
      rainI.set(i, r.x, 6.8 - ((t * 9 + r.o * 20) % (6.8 - bottom)), r.z, rainK);
    });
    rainI.done();
    const drainK = tl.p('boards', 0.6, 0.7) * (1 - tl.p('fall', 0.0, 0.3));
    for (let i = 0; i < 10; i++) {
      if (drainK < 0.05) { sprayI.hide(i); continue; }
      const q = (t * 0.9 + i / 10) % 1, j = 2 + (i * 3) % 12, x = bx0 + j * (boardW + gap) - gap / 2;
      sprayI.set(i, x, lerp(DECK, 0.05, q * q), 0.03, drainK);
    }
    sprayI.done();

    // ---- railing rises
    const railK = tl.p('rail', 0.05, 0.35);
    railGroup.visible = railK > 0.01; railGroup.position.y = -(1 - railK) * 2.2;

    // ---- the duck
    const dk = duck.group, T = id => tl.start(id);
    duck.tint('#ffd21f', 0); dk.visible = true;
    if (t < T('ledger')) {
      const p = new THREE.Vector3(1.6 - 0.9 * rip * rip, DECK + 0.25 * Math.abs(Math.sin(t * 5)) * (1 - tl.p('hook', 0.45, 0.5)), -0.8);
      hk.updateWorldMatrix(true, false); hk.localToWorld(p);
      const land = tl.lin('hook', 0.78, 0.95);
      dk.position.set(p.x - 0.5 * land, lerp(p.y, 0, land) + 0.4 * Math.sin(Math.PI * land), p.z);
      dk.rotation.set(0, -0.5, drop - 2.5 * land); dk.scale.setScalar(0.55);
      duck.tint('#7a5a3a', 0.35 * land);
    } else if (t < tl.at('boards', 0.7)) {
      const k = easeOutBack(tl.lin('ledger', 0.1, 0.25));
      dk.visible = k > 0; dk.scale.setScalar(0.55 * Math.max(0.001, k));
      dk.position.set(-2.4, 0, 0.6); dk.rotation.set(0, 0.2, 0.04 * Math.sin(t * 3));
      duck.tint('#6fa8ff', 0.35 * Math.max(wetRain, postRain));
    } else if (t < T('end')) {
      const up = tl.lin('boards', 0.7, 0.9), walk = tl.p('fall', 0.1, 0.5), bonk = tl.p('rail', 0.3, 0.38) * (1 - tl.p('rail', 0.45, 0.6));
      const x = lerp(0.6, -0.86, walk) + 0.18 * bonk, y = up < 1 ? lerp(0, DECK, up) + 0.9 * Math.sin(Math.PI * up) : DECK;
      dk.scale.setScalar(0.55); dk.position.set(up < 1 ? lerp(-2.4, 0.6, up) : x, y, lerp(0.6, -0.9, Math.min(1, up)));
      const wobble = tl.p('fall', 0.5, 0.6) * (1 - tl.p('rail', 0.3, 0.4));
      dk.rotation.set(0, walk > 0 ? Math.PI : 0.2, 0.25 * wobble * Math.sin(t * 9) - 0.3 * bonk);
    } else {
      const hop = Math.abs(Math.sin(t * 4)) * tl.p('end', 0.2, 0.3);
      dk.scale.setScalar(0.55); dk.position.set(0.4, DECK + 0.15 * hop, -1.2); dk.rotation.set(0, -0.6, 0);
    }
  };
}
