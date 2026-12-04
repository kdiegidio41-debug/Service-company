// 016 - How a backyard ice rink is built. A rink in the yard, cut across at z = 0 so the section shows
// the ground, the liner, the water and the ice growing from the top down. Rink runs x -3..3, z 0..-8.
// Heights are exaggerated (boards, water and ice about 3x life) so the layers read on a phone.
import {
  THREE, lerp, clamp01, rng, easeOutBack, easeOutBounce, mixColor, makeDuck, makeLabel, makePipe, instanced, shapeOf, extrude,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1616);
  const add = (m, cast = false, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const basic = o => new THREE.MeshBasicMaterial(o);
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const flat = (pts, mat, z, parent = scene) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), mat); m.position.z = z; parent.add(m); return m; };
  const slab = (x0, x1, y0, y1, z0, z1, mat, parent = scene, cast = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  };
  const X0 = -3, X1 = 3, Z1 = -8, BH = 0.85, W = 0.5;   // rink edges, board height, water depth
  const ZM = Z1 / 2;

  // ---------------- yard: level ground (a hole too small to see), frosty winter lawn ----------------
  ctx.buildYard({ profile: [[-0.01, 0], [-0.01, -0.002], [0.01, -0.002], [0.01, 0]], depth: 0.01, rockTop: -2.6 });
  lib.mat.grass.color.set('#e4eddc'); lib.mat.grass.emissive.set('#ffffff'); lib.mat.grass.emissiveIntensity = 0;

  // ---------------- the hook: lumpy ice on grass ----------------
  const lumps = new THREE.Group(); scene.add(lumps);
  const lumpMat = lib.std({ color: '#d8f1ff', roughness: 0.15, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25 + R() * 0.35, 10, 6), lumpMat); m.scale.y = 0.2; m.position.set(-3 + R() * 6, 0.02, -0.4 - R() * 7); lumps.add(m); }
  const blades = instanced(ctx, new THREE.ConeGeometry(0.025, 0.22, 4), lib.std({ color: '#3f8a22' }), 70);
  const bladePos = Array.from({ length: 70 }, () => [-3 + R() * 6, -0.4 - R() * 7.2]);

  // ---------------- level: a sloped spot, water runs to the low end, then it's levelled ----------------
  const SL = 0.8, PL = 0.3, PX = X1 - PL * (X1 - X0) / SL;              // slope height, pool level, where the pool starts
  const soilMat = lib.soil();
  const wedge = add(new THREE.Mesh(extrude([[X0, 0], [X1, 0], [X0, SL]], -Z1), soilMat), true, true); wedge.position.z = Z1;
  const wedgeFace = flat([[X0, 0], [X1, 0], [X0, SL]], soilMat, 0.001);
  const poolMat = basic({ color: '#4fa6e6', transparent: true, opacity: 0.85 });
  const pool = flat([[PX, PL], [X1, PL], [X1, 0]], poolMat, 0.003);
  const poolTop = add(new THREE.Mesh(new THREE.PlaneGeometry(X1 - PX, -Z1).rotateX(-Math.PI / 2), lib.std({ color: '#4fa6e6', roughness: 0.1, transparent: true, opacity: 0.85 })));
  poolTop.position.set((PX + X1) / 2, PL, ZM);

  // ---------------- frame and stakes ----------------
  const boardMat = lib.std({ color: '#d9b27a' }), endGrain = basic({ color: '#b98448' });
  const frame = new THREE.Group(); scene.add(frame);
  slab(X0 - 0.1, X0, 0, BH, 0, Z1, boardMat, frame); slab(X1, X1 + 0.1, 0, BH, 0, Z1, boardMat, frame);
  slab(X0 - 0.1, X1 + 0.1, 0, BH, Z1, Z1 - 0.1, boardMat, frame);
  flat(rect(X0 - 0.1, 0, X0, BH), endGrain, 0.002, frame); flat(rect(X1, 0, X1 + 0.1, BH), endGrain, 0.002, frame);
  const stakes = new THREE.Group(); scene.add(stakes);
  const stakeMat = lib.std({ color: '#8c4a2a', metalness: 0.4, roughness: 0.55 });
  const stakeXs = [X0 - 0.16, X1 + 0.16];
  for (const z of [-0.8, -2.8, -4.8, -6.8]) for (const x of stakeXs) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.5, 8), stakeMat); s.position.set(x, 0.1, z); s.castShadow = true; stakes.add(s); }
  for (const x of stakeXs) flat(rect(x - 0.055, -0.65, x + 0.055, 0.85), basic({ color: '#8c4a2a' }), 0.002, stakes);

  // ---------------- soak: water straight on the ground drains away ----------------
  const puddleMat = lib.std({ color: '#4fa6e6', roughness: 0.1, transparent: true, opacity: 0 });
  const puddle = add(new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 - 0.1, -Z1 - 0.1).rotateX(-Math.PI / 2), puddleMat)); puddle.position.set(0, 0.015, ZM);
  const soakI = instanced(ctx, new THREE.CircleGeometry(0.045, 8), basic({ color: '#3f8fe0' }), 28);

  // ---------------- liner (white, with a dark-plastic aside) ----------------
  const linerMat = lib.std({ color: '#f4f6f8', roughness: 0.6, side: THREE.DoubleSide });
  const linerFaceMat = basic({ color: '#ffffff' });
  const liner = new THREE.Group(); scene.add(liner);
  const lf = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, -Z1).rotateX(-Math.PI / 2), linerMat); lf.position.set(0, 0.006, ZM); lf.receiveShadow = true; liner.add(lf);
  for (const x of [X0 + 0.004, X1 - 0.004]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(-Z1, BH).rotateY(Math.PI / 2), linerMat); w.position.set(x, BH / 2, ZM); liner.add(w); }
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, BH), linerMat); lb.position.set(0, BH / 2, Z1 + 0.004); liner.add(lb);
  for (const x of [X0 - 0.05, X1 + 0.05]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.14, -Z1).rotateX(-Math.PI / 2), linerMat); d.position.set(x, BH + 0.004, ZM); liner.add(d); }
  flat([[X0 - 0.12, BH], [X0 - 0.12, BH + 0.03], [X0 + 0.03, BH + 0.03], [X0 + 0.03, 0.03], [X1 - 0.03, 0.03], [X1 - 0.03, BH + 0.03], [X1 + 0.12, BH + 0.03], [X1 + 0.12, BH], [X1, BH], [X1, 0], [X0, 0], [X0, BH]], linerFaceMat, 0.003, liner);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#ffcf4a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
  sun.scale.set(3.2, 3.2, 1); sun.position.set(2.4, 3.6, -10); sun.renderOrder = 5; scene.add(sun);
  const heatI = instanced(ctx, new THREE.SphereGeometry(0.09, 8, 6), basic({ color: '#ff8a3c' }), 30);
  const heatPos = Array.from({ length: 30 }, () => [X0 + 0.3 + R() * 5.4, -0.5 - R() * 7, R()]);

  // ---------------- hose (cold water for the fill, hot for the flood) ----------------
  const hosePts = [[-5.2, 0.05, -2.4], [-3.4, 0.05, -2.4], [-3.15, BH + 0.2, -2.4], [-2.7, BH + 0.2, -2.3], [-1.0, W + 0.45, -2.2], [-0.25, W + 0.12, -2.2]];
  const hoseCold = makePipe(ctx, hosePts, { r: 0.06, color: '#2f8a3a', opacity: 0.7, dots: 16, dotColor: '#bfe6ff' });
  const hoseHot = makePipe(ctx, hosePts, { r: 0.06, color: '#2f8a3a', opacity: 0.7, dots: 16, dotColor: '#ff7a45' });
  const pourI = instanced(ctx, new THREE.SphereGeometry(0.035, 6, 5), basic({ color: '#bfe6ff' }), 8);

  // ---------------- water, ice, surface ----------------
  const waterFace = flat(rect(X0 + 0.03, 0, X1 - 0.03, 1), basic({ color: '#3f8fe0' }), 0.0035);
  const iceFace = flat(rect(X0 + 0.03, 0, X1 - 0.03, 1), basic({ color: '#d4f0ff' }), 0.0038);
  const iceEdge = flat(rect(X0 + 0.03, -0.012, X1 - 0.03, 0.012), basic({ color: '#ffffff' }), 0.0039);
  const layerMat = basic({ color: '#f6fcff' });
  const layers = [0, 1, 2].map(() => flat(rect(X0 + 0.03, -0.012, X1 - 0.03, 0.012), layerMat, 0.0041));
  const SEG = 48;
  const surfGeo = new THREE.PlaneGeometry(X1 - X0 - 0.06, -Z1 - 0.06, SEG, SEG).rotateX(-Math.PI / 2);
  const flatP = surfGeo.attributes.position;
  const bumpH = new Float32Array(flatP.count);
  for (let i = 0; i < bumpH.length; i++) { const x = flatP.getX(i), z = flatP.getZ(i); bumpH[i] = 0.5 + 0.5 * Math.sin(x * 3.1 + Math.cos(z * 2.3) * 2) * Math.cos(z * 2.7 + x); }
  const surfMat = new THREE.MeshStandardMaterial({ color: '#4fa6e6', roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.88 });
  const surface = add(new THREE.Mesh(surfGeo, surfMat), false, true); surface.position.set(0, W, ZM);
  const bumpPts = [...Array(33)].map((_, i) => { const x = X0 + 0.03 + (i / 32) * (X1 - X0 - 0.06); return [x, 0.5 + 0.5 * Math.sin(x * 3.1 + 2)]; });
  const bumpLine = flat(bumpPts.concat([[X1 - 0.03, -0.03], [X0 + 0.03, -0.03]]), basic({ color: '#cdeeff' }), 0.0042);
  const steam = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return { s, ph: R(), x: X0 + 0.4 + R() * 5.2, z: -0.6 - R() * 5 }; });
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glint.scale.set(1.4, 0.5, 1); scene.add(glint);

  // thin ice: crack and a hole for the duck
  const crackG = new THREE.Group(); scene.add(crackG);
  const crackMat = basic({ color: '#264766' });
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.6).rotateX(-Math.PI / 2), crackMat); m.rotation.y = i * 0.7; m.position.set(Math.sin(i * 0.7) * 0.42, W + 0.006, Math.cos(i * 0.7) * 0.42); crackG.add(m); }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20).rotateX(-Math.PI / 2), basic({ color: '#1d4f86' })); hole.position.set(0, W + 0.005, 0); crackG.add(hole);
  crackG.position.set(1.0, 0, -1.6);
  const label = makeLabel(ctx, { height: 0.3 });
  const gaugeLabel = makeLabel(ctx, { height: 0.2 }); gaugeLabel.sprite.position.set(0.75, W - 0.22, 0.3);
  const gauge = flat(rect(1.3, 0, 1.38, 1), basic({ color: '#ffd21f' }), 0.0045);

  // ---------------- snow, shovel, nets, lights ----------------
  const snowClip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);
  const snowMat = lib.std({ color: '#ffffff', roughness: 1, clippingPlanes: [snowClip] });
  const snowTop = add(new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 - 0.06, -Z1 - 0.06).rotateX(-Math.PI / 2), snowMat), false, true);
  const snowFace = flat(rect(X0 + 0.03, 0, X1 - 0.03, 1), basic({ color: '#ffffff', clippingPlanes: [snowClip] }), 0.0044);
  const flakeI = instanced(ctx, new THREE.SphereGeometry(0.04, 6, 5), basic({ color: '#ffffff' }), 110);
  const flakes = Array.from({ length: 110 }, () => ({ x: -4.5 + R() * 9, z: -7.5 + R() * 9, o: R() * 6 }));
  const shovel = new THREE.Group(); scene.add(shovel);
  slab(-0.025, 0.025, 0.05, 0.9, 0.025, -0.025, lib.std({ color: '#8a5a32' }), shovel).rotation.z = 0.5;
  slab(-0.45, -0.37, 0.0, 0.28, 0.32, -0.32, lib.std({ color: '#d63c2e' }), shovel);
  const nets = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g);
    const red = lib.std({ color: '#d6302a' });
    slab(-0.04, 0.04, 0, 0.6, 0.5, 0.42, red, g); slab(-0.04, 0.04, 0, 0.6, -0.42, -0.5, red, g); slab(-0.04, 0.04, 0.56, 0.64, 0.5, -0.5, red, g);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.92), basic({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.7 }));
    mesh.position.set(s * 0.22, 0.3, 0); g.add(mesh);
    g.rotation.y = Math.PI / 2; g.position.set(0, W, ZM + s * 3.1); nets.push(g);
  }
  const lights = [];
  for (const [x, z] of [[X0 - 0.45, -4.8], [X1 + 0.45, -4.8], [X0 + 0.4, Z1 - 0.5], [X1 - 0.4, Z1 - 0.5]]) {
    const g = new THREE.Group(); scene.add(g);
    slab(-0.04, 0.04, 0, 2.4, 0.04, -0.04, lib.std({ color: '#2b2b2b' }), g);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), basic({ color: '#fff3c4' })); bulb.position.y = 2.45; g.add(bulb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#ffe8a8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(1.8, 1.8, 1); halo.position.y = 2.45; g.add(halo);
    const pl = new THREE.PointLight('#ffe2a8', 0, 10, 1.3); pl.position.y = 2.3; g.add(pl);
    g.position.set(x, 0, z); lights.push({ g, halo, pl });
  }
  const duck = makeDuck(ctx);
  const stick = new THREE.Group(); scene.add(stick);
  slab(-0.018, 0.018, 0.0, 0.75, 0.018, -0.018, lib.std({ color: '#2b2b2b' }), stick).rotation.z = 0.45;
  slab(-0.42, -0.2, 0.0, 0.05, 0.03, -0.03, lib.std({ color: '#2b2b2b' }), stick);

  // ---------------- camera ----------------
  const WIDE = { pos: [0.2, 5.0, 15.5], look: [0.2, 0.0, -3.2], fov: 38 };
  const SEC = { pos: [0.9, 1.1, 4.4], look: [0.85, 0.5, -0.6] };
  ctx.shots([
    { at: 0, offset: 0, pos: [0.9, 3.0, 8.0], look: [0.4, 0.75, -2.2], push: 0.06 },
    { at: 'level', ...WIDE },
    { at: tl.at('frame', 0.48), pos: [2.7, 2.2, 6.6], look: [2.5, 0.4, -1.4] },
    { at: 'soak', pos: [1.2, 1.5, 6.2], look: [1.1, -0.1, -0.5] },
    { at: 'liner', ...WIDE },
    { at: 'fill', pos: [0.6, 2.8, 7.8], look: [0.4, 0.6, -1.6] },
    { at: 'freeze', ...SEC },
    { at: 'thin', pos: [1.2, 2.4, 4.8], look: [0.9, 1.25, -1.5] },
    { at: 'thick', ...SEC },
    { at: 'bumpy', pos: [0.6, 2.1, 6.0], look: [0.5, 0.8, -1.4] },
    { at: 'snow', pos: [0.3, 3.4, 10.5], look: [0.2, 0.5, -2.6] },
    { at: 'nets', pos: [0.0, 5.2, 16.5], look: [0.0, 0.5, -4.0], fov: 42, push: 0.06 },
  ]);

  return t => {
    // ---- night: the freezing nights, then the lights at the end
    const night = Math.max(0.6 * tl.p('fill', 0.7, 0.95) * (1 - tl.p('thin', 0.0, 0.25)), 0.8 * tl.p('nets', 0.4, 0.8));
    ctx.setNight(night);
    lib.mat.grass.emissiveIntensity = 0.5 * tl.p('snow', 0.05, 0.35) * (1 - 0.8 * night);

    // ---- hook
    const hookK = 1 - tl.p('level', 0.0, 0.15);
    lumps.visible = hookK > 0.01; lumps.scale.set(1, Math.max(0.001, hookK), 1);
    for (let i = 0; i < 70; i++) { if (hookK < 0.02) { blades.hide(i); continue; } blades.set(i, bladePos[i][0], 0.08, bladePos[i][1], hookK); }
    blades.done();

    // ---- level
    const slopeK = tl.p('level', 0.05, 0.2) * (1 - tl.p('level', 0.6, 0.9));
    wedge.visible = wedgeFace.visible = slopeK > 0.01; wedge.scale.y = wedgeFace.scale.y = Math.max(0.001, slopeK);
    const poolK = tl.p('level', 0.22, 0.4) * (1 - tl.p('level', 0.55, 0.65));
    pool.visible = poolTop.visible = poolK > 0.01;
    poolMat.opacity = 0.85 * poolK; poolTop.material.opacity = 0.85 * poolK;
    pool.scale.y = Math.max(0.001, slopeK); poolTop.position.y = PL * slopeK + 0.01;

    // ---- frame and stakes
    const frK = easeOutBack(tl.lin('frame', 0.04, 0.3));
    frame.visible = frK > 0.001; frame.scale.y = Math.max(0.001, frK);
    const stK = tl.lin('frame', 0.5, 0.66);
    stakes.visible = stK > 0; stakes.position.y = 1.6 * (1 - easeOutBounce(stK));

    // ---- soak
    const soakOn = tl.p('soak', 0.0, 0.15) * (1 - tl.p('liner', 0.0, 0.1));
    puddleMat.opacity = 0.8 * tl.p('soak', 0.0, 0.12) * (1 - tl.p('soak', 0.25, 0.9)); puddle.visible = puddleMat.opacity > 0.01;
    for (let i = 0; i < 28; i++) {
      if (soakOn < 0.05) { soakI.hide(i); continue; }
      const q = (t * 0.45 + i / 28 * 3) % 1;
      soakI.set(i, -0.3 + (i % 7) * 0.45 + 0.1 * Math.sin(i * 1.7 + q * 4), lerp(0.0, -1.8, q), 0.006, soakOn * (1 - q * 0.5));
    }
    soakI.done();

    // ---- liner: drops in, turns dark for "dark plastic soaks up the sun", back to white
    const linK = tl.p('liner', 0.06, 0.24);
    liner.visible = linK > 0.01; liner.position.y = (1 - linK) * 1.6;
    const darkK = tl.p('liner', 0.58, 0.64) * (1 - tl.p('liner', 0.93, 0.99));
    linerMat.color.copy(mixColor('#f4f6f8', '#2b2d31', darkK)); linerFaceMat.color.copy(mixColor('#ffffff', '#2b2d31', darkK));
    const sunK = darkK * tl.p('liner', 0.7, 0.78);
    sun.visible = sunK > 0.01; sun.material.opacity = sunK; sun.scale.setScalar(3.2 + 0.25 * Math.sin(t * 5));
    for (let i = 0; i < 30; i++) {
      const h = sunK * tl.p('liner', 0.78, 0.84);
      if (h < 0.05) { heatI.hide(i); continue; }
      const [x, z, ph] = heatPos[i], q = (t * 0.6 + ph) % 1;
      heatI.set(i, x + 0.08 * Math.sin(t * 4 + i), 0.03 + q * 1.0, z, h * Math.sin(Math.PI * q));
    }
    heatI.done();

    // ---- hose: fills in "fill", floods hot water in "flood"
    const coldK = tl.p('fill', 0.0, 0.14) * (1 - tl.p('fill', 0.6, 0.72));
    const hotK = tl.p('flood', 0.08, 0.2) * (1 - tl.p('flood', 0.8, 0.9));
    hoseCold.grow(coldK); hoseCold.flow(t, tl.p('fill', 0.1, 0.15) * (1 - tl.p('fill', 0.55, 0.6)));
    hoseHot.grow(hotK); hoseHot.flow(t, tl.p('flood', 0.18, 0.22) * (1 - tl.p('flood', 0.75, 0.8)));
    const pourOn = Math.max(tl.p('fill', 0.12, 0.16) * (1 - tl.p('fill', 0.55, 0.6)), tl.p('flood', 0.2, 0.24) * (1 - tl.p('flood', 0.75, 0.8)));
    pourI.mesh.material.color.set(tl.on('flood') ? '#ff7a45' : '#bfe6ff');
    for (let i = 0; i < 8; i++) {
      if (pourOn < 0.05) { pourI.hide(i); continue; }
      const q = (t * 2.2 + i / 8) % 1;
      pourI.set(i, -0.2 + 0.08 * q, lerp(W + 0.1, 0.04, q * q), -2.2, pourOn);
    }
    pourI.done();

    // ---- water, freezing from the top, thickness, bumps, hot floods
    const fillK = tl.p('fill', 0.12, 0.6);
    const level = W * fillK;
    waterFace.visible = fillK > 0.01; waterFace.scale.y = Math.max(0.001, level);
    let iceTh = 0.15 * tl.p('freeze', 0.1, 0.85);
    if (tl.on('thick')) iceTh = lerp(0.15, W - 0.04, tl.p('thick', 0.05, 0.5));
    iceFace.visible = iceEdge.visible = iceTh > 0.003; iceFace.scale.y = Math.max(0.001, iceTh); iceFace.position.y = W - iceTh; iceEdge.position.y = W - iceTh;
    const frozen = clamp01(iceTh / 0.06);
    surfMat.color.copy(mixColor('#4fa6e6', '#b9e3fa', frozen)); surfMat.opacity = lerp(0.85, 0.98, frozen);
    const smoothK = tl.p('flood', 0.5, 0.85);
    surfMat.roughness = lerp(0.12, 0.25, frozen) * (1 - 0.8 * smoothK); surfMat.metalness = 0.15 * smoothK;
    surface.visible = fillK > 0.01; surface.position.y = level;
    const bump = tl.p('bumpy', 0.05, 0.35) * (1 - tl.p('flood', 0.45, 0.85));
    for (let i = 0; i < flatP.count; i++) flatP.setY(i, 0.07 * bump * bumpH[i]);
    flatP.needsUpdate = true; surfGeo.computeVertexNormals();
    bumpLine.visible = bump > 0.02; bumpLine.scale.y = Math.max(0.001, 0.07 * bump); bumpLine.position.y = W;
    layers.forEach((m, i) => { const k = tl.p('flood', 0.3 + i * 0.12, 0.36 + i * 0.12); m.visible = k > 0.01; m.scale.y = Math.max(0.001, k); m.position.y = W - 0.04 - i * 0.05; });
    steam.forEach(({ s, ph, x, z }) => {
      const k = (t * 0.25 + ph) % 1, on = tl.p('flood', 0.22, 0.3) * (1 - tl.p('flood', 0.75, 0.9));
      s.visible = on > 0.02; if (!s.visible) return;
      s.position.set(x, W + 0.1 + k * 0.9, z); s.scale.setScalar(0.5 + k * 0.7); s.material.opacity = 0.45 * on * Math.sin(Math.PI * k);
    });
    const gk = tl.lin('flood', 0.78, 0.95);
    glint.visible = gk > 0 && gk < 1; glint.position.set(lerp(-2.6, 2.6, gk), W + 0.03, -1.0); glint.material.opacity = 0.9 * Math.sin(Math.PI * gk);

    // ---- thin ice cracks, thick ice gets a gauge
    const crackK = tl.p('thin', 0.32, 0.4);
    crackG.visible = crackK > 0.01 && !tl.on('thick'); crackG.scale.set(Math.max(0.001, crackK), 1, Math.max(0.001, crackK));
    const gaugeOn = tl.on('thick') && !tl.on('bumpy');
    gauge.visible = gaugeOn; gauge.scale.y = Math.max(0.001, iceTh); gauge.position.y = W - iceTh;
    let text = null;
    if (night > 0.3 && t < tl.at('freeze', 0.7)) { text = 'freezing'; label.sprite.position.set(0.85, 1.9, -1.5); }
    label.set(text);
    gaugeLabel.set(gaugeOn && tl.p('thick', 0.45, 0.5) > 0 ? '3 inches' : null);

    // ---- snow, shovelled off
    const snowK = tl.p('snow', 0.03, 0.25);
    const cleared = tl.p('snow', 0.28, 0.75);
    snowClip.constant = lerp(X1 + 0.1, X0 - 0.1, cleared);
    snowTop.visible = snowFace.visible = snowK > 0.01 && cleared < 0.99 && !tl.on('nets');
    snowTop.position.set(0, W + 0.08 * snowK, ZM); snowFace.scale.y = Math.max(0.001, 0.08 * snowK); snowFace.position.y = W;
    const flakeOn = tl.p('snow', 0.0, 0.08) * (1 - tl.p('snow', 0.3, 0.45));
    for (let i = 0; i < 110; i++) {
      if (flakeOn < 0.05) { flakeI.hide(i); continue; }
      const f = flakes[i]; flakeI.set(i, f.x + 0.2 * Math.sin(t + i), 5.0 - ((t * 0.9 + f.o) % 5.0), f.z, flakeOn);
    }
    flakeI.done();
    const shovelOn = tl.on('snow') && !tl.on('nets') && tl.p('snow', 0.2, 0.25) > 0 && cleared < 0.999;
    shovel.visible = shovelOn;
    shovel.position.set(lerp(X1 + 0.1, X0 - 0.1, cleared) + 0.42, W + 0.02, -1.3);

    // ---- nets and lights
    const netK = easeOutBack(tl.lin('nets', 0.05, 0.28));
    nets.forEach(g => { g.visible = netK > 0.001; g.scale.setScalar(Math.max(0.001, netK)); });
    const litK = tl.p('nets', 0.3, 0.36);
    lights.forEach(({ g, halo, pl }) => { g.visible = litK > 0; g.scale.setScalar(Math.max(0.001, litK)); halo.material.opacity = night; pl.intensity = 6 * night; });

    // ---- the duck
    const dk = duck.group;
    duck.tint('#6fa8ff', 0); dk.visible = true; dk.scale.setScalar(0.5); stick.visible = false;
    if (t < tl.start('level')) {                                  // slips on the lumpy lawn ice
      const k = tl.p('hook', 0.45, 0.7);
      dk.position.set(0.1 + 0.7 * k, 0.06, -1.2); dk.rotation.set(0, -0.5, -1.25 * k + 0.12 * Math.sin(t * 9) * (1 - k));
    } else if (t < tl.at('thin', 0.04)) {
      dk.visible = false;
    } else if (t < tl.start('thick')) {                            // skates onto thin ice and goes through
      const step = tl.p('thin', 0.05, 0.32), sink = tl.p('thin', 0.36, 0.48);
      dk.position.set(lerp(-1.8, 1.0, step), W - 0.22 * sink + 0.01, -1.6); dk.rotation.set(0, -0.15, 0.25 * sink + 0.05 * Math.sin(t * 7) * (1 - sink));
      duck.tint('#6fa8ff', 0.55 * sink);
    } else if (t < tl.start('snow')) {
      if (t < tl.at('thick', 0.55)) dk.visible = false;
      const k = tl.p('thick', 0.55, 0.9), wob = tl.on('bumpy') && !tl.on('flood') ? bump : 0;
      const x = tl.on('bumpy') ? 0.5 * Math.sin(t * 0.7) : lerp(-1.6, 0.2, k);
      dk.position.set(x, W + 0.035 * wob, -1.6); dk.rotation.set(0.25 * wob * Math.sin(t * 7), -0.2 + 0.25 * Math.sin(t * 1.3), 0.06 * Math.sin(t * 2.6) + 0.3 * wob * Math.sin(t * 9));
      if (tl.on('flood')) dk.position.set(-1.9, W, -3.2);
    } else if (t < tl.start('nets')) {                             // shovelling
      dk.position.set(shovelOn ? shovel.position.x + 0.3 : (cleared >= 0.999 ? X0 + 0.5 : X1 - 0.3), W, -1.3);
      dk.rotation.set(0, Math.PI, 0.06 * Math.sin(t * 7));
    } else {                                                       // skating with a stick under the lights
      const a = t * 0.9;
      dk.position.set(1.3 * Math.cos(a), W, ZM + 1.6 * Math.sin(a)); dk.rotation.set(0, -a - Math.PI / 2, 0.08);
      stick.visible = true; stick.position.set(dk.position.x, W, dk.position.z); stick.rotation.y = -a - Math.PI / 2;
    }
  };
}
