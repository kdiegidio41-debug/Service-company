// 013 - How a fireplace pulls smoke out. A living room with the fireplace and chimney cut down the
// middle at z = 0: firebox, lintel, damper, smoke shelf, smoke chamber, flue, liner and cap.
// The tall, narrow section suits the vertical frame.
import {
  THREE, lerp, clamp01, rng, easeOutBack, easeOutBounce, mixColor, makeDuck, makeLabel, instanced, shapeOf, extrude,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1313);
  const add = (m, cast = false, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const basic = o => new THREE.MeshBasicMaterial(o);
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const flat = (pts, mat, z, parent = scene) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), mat); m.position.z = z; parent.add(m); return m; };
  const slab = (x0, x1, y0, y1, z0, z1, mat, parent = scene, cast = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  };
  const along = (P, q) => {
    const seg = []; let total = 0;
    for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); total += l; }
    let d = clamp01(q) * total;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = clamp01(d / seg[i]); return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; } d -= seg[i]; }
  };
  const brickTex = (base, rx, ry) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#d8cdbf'; g.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { g.fillStyle = `hsl(${base + R() * 10},52%,${33 + R() * 10}%)`; g.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
  };

  const DZ = 1.5, TOPY = 6.0;
  // ---------------- the room ----------------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), basic({ map: lib.tex.skyDay, fog: false, depthWrite: false }));
  sky.position.set(0, 20, -60); scene.add(sky);
  slab(-6, 3, -0.12, 0, 0, -4.2, lib.std({ map: lib.tex.planks.clone(), color: '#c89a6a' }));
  slab(-6, 0.6, 0, 3.0, -4.0, -4.2, lib.std({ color: '#e9dcc6' }));
  slab(0.58, 0.6, 0, 3.0, -1.6, -4.0, lib.std({ color: '#e9dcc6' }));
  slab(-6, 1.95, 3.0, 3.14, 0, -4.2, lib.std({ color: '#f3efe8' }));
  flat(rect(-6, 3.0, 1.95, 3.14), basic({ color: '#c9a26b' }), 0.001);
  const roofPts = [[-6, 3.3], [2.6, 3.3 + 0.28 * 8.6], [2.6, 3.3 + 0.28 * 8.6 + 0.2], [-6, 3.5]];
  const roof = add(new THREE.Mesh(extrude(roofPts, 4.2), lib.std({ map: lib.tex.shingles.clone() })), true, true); roof.position.z = -4.2;
  flat(roofPts, basic({ color: '#7a4a32' }), 0.001);
  flat(rect(-6, -0.12, 3, 0), basic({ color: '#9b7350' }), 0.001);
  const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6).rotateX(-Math.PI / 2), lib.std({ color: '#a13d3d' })), false, true); rug.position.set(-0.8, 0.005, -1.4);
  const chair = new THREE.Group(); scene.add(chair);
  const fabric = lib.std({ color: '#4a6fa5' });
  slab(-2.3, -1.4, 0.2, 0.55, -0.9, -1.8, fabric, chair); slab(-2.4, -2.2, 0.2, 1.3, -0.9, -1.8, fabric, chair);
  slab(-2.3, -1.4, 0.2, 0.8, -0.8, -0.95, fabric, chair); slab(-2.3, -1.4, 0.2, 0.8, -1.75, -1.9, fabric, chair);
  slab(-1.2, -0.3, 1.5, 2.2, -3.97, -4.0, lib.mat.trim); slab(-1.12, -0.38, 1.58, 2.12, -3.96, -3.97, lib.std({ color: '#6aa0c8' }));

  // ---------------- fireplace and chimney, in section ----------------
  const brick = lib.std({ map: brickTex(10, 1, 4) });
  const fireBrick = lib.std({ map: brickTex(30, 2, 2) });
  const frontPts = [[0.6, 1.0], [0.85, 1.0], [0.85, 1.25], [0.95, 2.4], [0.95, TOPY], [0.75, TOPY], [0.75, 2.6], [0.6, 2.2]];
  const backPts = [[0.6, 0], [1.9, 0], [1.9, 2.2], [1.45, 2.6], [1.45, TOPY], [1.25, TOPY], [1.25, 2.4], [1.55, 1.25], [1.25, 1.25], [1.25, 1.15], [1.55, 0.55], [1.55, 0.05], [0.6, 0.05]];
  const outerPts = [[0.6, 0], [1.9, 0], [1.9, 2.2], [1.45, 2.6], [1.45, TOPY], [0.75, TOPY], [0.75, 2.6], [0.6, 2.2]];
  const voidPts = [[0.6, 0.05], [1.55, 0.05], [1.55, 0.55], [1.25, 1.15], [1.25, 1.25], [1.55, 1.25], [1.25, 2.4], [1.25, TOPY], [0.95, TOPY], [0.95, 2.4], [0.85, 1.25], [0.85, 1.0], [0.6, 1.0]];
  const stackClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.3);
  const mkBrick = m => { const c = m.clone(); c.clippingPlanes = [stackClip]; return c; };
  const front = add(new THREE.Mesh(extrude(frontPts, DZ), mkBrick(brick)), true, true); front.position.z = -DZ;
  const back = add(new THREE.Mesh(extrude(backPts, DZ), mkBrick(brick)), true, true); back.position.z = -DZ;
  const sideMat = mkBrick(fireBrick); sideMat.color.set('#6e5446');
  const side = add(new THREE.Mesh(extrude(outerPts, 0.15), sideMat), true, true); side.position.z = -DZ - 0.15;
  const brickFace = basic({ map: brickTex(10, 1.4, 6), clippingPlanes: [stackClip] });
  const frontFace = flat(frontPts, brickFace, 0.002), backFace = flat(backPts, brickFace, 0.002);
  void voidPts;
  const glowMat = basic({ color: '#ff4a1a', transparent: true, opacity: 0, depthWrite: false });
  const glow = flat(rect(0.6, 0.6, 1.9, 3.4), glowMat, 0.0025);
  const cracks = new THREE.Group(); scene.add(cracks);
  [[1.32, 2.9, 0.6], [1.36, 3.6, -0.5], [0.85, 3.2, 0.4], [0.82, 3.9, -0.6], [1.6, 1.6, 0.8]].forEach(([x, y, a]) => {
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.16), basic({ color: '#1a1410' })); m.position.set(x + k * 0.03 * Math.sign(a), y + k * 0.13, 0.0035); m.rotation.z = a * (k % 2 ? -1 : 1); cracks.add(m); }
  });
  // the damper: a hinged plate in the throat
  const damperPivot = new THREE.Group(); damperPivot.position.set(1.25, 1.2, 0.004); scene.add(damperPivot);
  const damperPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.03).translate(-0.21, 0, 0), basic({ color: '#3d4247' })); damperPivot.add(damperPlate);
  const shelfHi = flat(rect(1.25, 1.22, 1.55, 1.29), basic({ color: '#ffe14d', transparent: true, opacity: 0, depthTest: false }), 0.005);
  // the liner and creosote inside the flue
  const linerMat = basic({ color: '#d08a5a' });
  const liner = new THREE.Group(); scene.add(liner);
  for (let y = 2.4, i = 0; y < TOPY - 0.01; y += 0.3, i++) {
    const g = new THREE.Group(); g.userData.y = y; liner.add(g);
    flat(rect(0.95, 0, 0.99, 0.29), linerMat, 0.003, g); flat(rect(1.21, 0, 1.25, 0.29), linerMat, 0.003, g);
    flat(rect(0.95, 0.29, 1.25, 0.3), basic({ color: '#8f5a3a' }), 0.003, g);
    g.position.y = y;
  }
  const creoMat = basic({ color: '#141210' });
  const creosote = [flat(rect(0.99, 2.4, 1.01, TOPY), creoMat, 0.0034), flat(rect(1.19, 2.4, 1.21, TOPY), creoMat, 0.0034)];
  // the cap
  const capG = new THREE.Group(); scene.add(capG);
  const metal = lib.std({ color: '#9aa1a8', metalness: 0.6, roughness: 0.3 });
  slab(0.68, 1.52, TOPY + 0.42, TOPY + 0.47, 0.08, -1.58, metal, capG);
  for (const x of [0.78, 1.42]) slab(x - 0.02, x + 0.02, TOPY, TOPY + 0.42, 0.02, -1.52, metal, capG);
  const mesh = add(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42).translate(0, 0.21, 0), basic({ color: '#5b6066', transparent: true, opacity: 0.55, depthWrite: false })), false, false);
  capG.add(mesh); mesh.position.set(1.1, TOPY, 0.03);
  flat(rect(0.68, TOPY + 0.42, 1.52, TOPY + 0.47), basic({ color: '#7d848b' }), 0.006, capG);

  // ---------------- fire ----------------
  const logs = new THREE.Group(); scene.add(logs);
  for (const [r, z] of [[0.3, -0.4], [-0.3, -0.9]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.6, 10).rotateZ(Math.PI / 2), lib.std({ color: '#5a3a22' })); l.rotation.y = r; l.position.set(0, 0.11, z); l.castShadow = true; logs.add(l); }
  const flameO = instanced(ctx, new THREE.ConeGeometry(0.07, 1, 10).translate(0, 0.5, 0), basic({ color: '#ff8a1f', transparent: true, opacity: 0.9 }), 10);
  const flameY = instanced(ctx, new THREE.ConeGeometry(0.04, 1, 10).translate(0, 0.5, 0), basic({ color: '#ffe066' }), 10);
  const fireLight = new THREE.PointLight('#ff9a4a', 0, 6, 1.4); scene.add(fireLight);
  const heatArc = instanced(ctx, new THREE.RingGeometry(0.14, 0.17, 20, 1, -0.9, 1.8), basic({ color: '#ff8a3a', transparent: true, opacity: 0.8, side: THREE.DoubleSide }), 8);

  // ---------------- smoke, air, weather ----------------
  const smoke = Array.from({ length: 34 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#b5b5b5', transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return { s, ph: R(), dx: R() - 0.5, dz: R() }; });
  const roomSmoke = flat(rect(-6, 0, 0.6, 3.0), basic({ color: '#8f8f8f', transparent: true, opacity: 0, depthWrite: false }), 0.008);
  const airI = instanced(ctx, new THREE.ConeGeometry(0.05, 0.15, 10).rotateZ(-Math.PI / 2), basic({ color: '#7fd0ff', depthTest: false }), 12);
  const downI = instanced(ctx, new THREE.ConeGeometry(0.05, 0.15, 10).rotateZ(Math.PI), basic({ color: '#ffffff', depthTest: false }), 12);
  const windI = instanced(ctx, new THREE.PlaneGeometry(0.6, 0.025), basic({ color: '#ffffff', transparent: true, opacity: 0.8 }), 10);
  const sparkI = instanced(ctx, new THREE.SphereGeometry(0.025, 6, 5), basic({ color: '#ffb02e' }), 14);
  const rainI = instanced(ctx, new THREE.BoxGeometry(0.012, 0.22, 0.012), basic({ color: '#bfe6ff' }), 30);
  const warmI = instanced(ctx, new THREE.SphereGeometry(0.03, 8, 6), basic({ color: '#ffb36b' }), 14);
  const bird = new THREE.Group(); scene.add(bird);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), lib.std({ color: '#6b4a3a' })); b.scale.set(1.3, 1, 1); bird.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), lib.std({ color: '#6b4a3a' })); h.position.set(0.09, 0.06, 0); bird.add(h); const k = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 6).rotateZ(-Math.PI / 2), lib.std({ color: '#e0a020' })); k.position.set(0.15, 0.06, 0); bird.add(k); }
  const brush = new THREE.Group(); scene.add(brush);
  slab(1.09, 1.11, 0, 2.5, -0.6, -0.62, lib.std({ color: '#c8b48a' }), brush);
  const bristle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 16), lib.std({ color: '#222', roughness: 1 })); bristle.position.set(1.1, 0, -0.61); brush.add(bristle);
  const yearLabel = makeLabel(ctx, { height: 0.34 });
  yearLabel.sprite.position.set(0.3, 4.1, 0.4);

  const duck = makeDuck(ctx);

  // ---------------- camera ----------------
  const TALL = { pos: [0.1, 3.3, 11.5], look: [0.95, 3.1, -0.5] };
  const TOP = { pos: [0.4, 6.0, 4.4], look: [1.1, 5.6, -0.4] };
  ctx.shots([
    { at: 0, offset: 0, pos: [-1.0, 2.1, 6.4], look: [-0.9, 1.1, -1.4], push: 0.05 },
    { at: 'box', pos: [-0.2, 1.3, 4.6], look: [0.9, 0.7, -0.6] },
    { at: 'chimney', ...TALL },
    { at: 'draft', pos: [-0.2, 2.0, 6.6], look: [0.8, 1.5, -0.4] },
    { at: 'wind', ...TOP },
    { at: 'wind', offset: 2.0, pos: [-0.2, 2.0, 6.6], look: [0.8, 1.5, -0.4] },
    { at: 'shelf', pos: [0.4, 1.6, 3.8], look: [1.15, 1.35, -0.3] },
    { at: 'heat', pos: [0.1, 2.9, 6.4], look: [1.0, 2.7, -0.4] },
    { at: 'liner', ...TALL },
    { at: 'rain', ...TOP },
    { at: 'damper', pos: [0.4, 1.6, 3.8], look: [1.15, 1.3, -0.3] },
    { at: 'end', pos: [-1.9, 3.2, 12.6], look: [0.2, 2.75, -1.2], push: 0.06 },
  ]);

  const T = id => tl.start(id);
  const upPath = [[1.1, 0.35], [1.05, 1.2], [1.1, 1.9], [1.1, 2.6], [1.1, TOPY + 0.2], [1.5, TOPY + 1.2]];

  return t => {
    ctx.shake = 0;
    // ---- where the fire is and how strong
    const inBox = tl.on('box') && tl.p('box', 0.2, 0.4) > 0;
    const fx = inBox ? 1.15 : -0.9, fz = inBox ? -0.6 : -1.3;
    let fire = 1;
    if (tl.on('box') && !inBox) fire = 1 - tl.p('box', 0.0, 0.2);
    fire *= 1 - tl.p('damper', 0.05, 0.25) * (1 - tl.p('end', 0.0, 0.15));
    const roar = 1 + 0.5 * tl.p('heat', 0.05, 0.25) * (1 - tl.p('liner', 0, 0.2)) + 0.6 * tl.p('soot', 0.7, 0.8) * (1 - tl.p('sweep', 0.0, 0.2));
    logs.position.set(fx, 0, fz + 0.65); logs.visible = fire > 0.05;
    for (let i = 0; i < 10; i++) {
      if (fire < 0.05) { flameO.hide(i); flameY.hide(i); continue; }
      const x = fx - 0.22 + (i % 5) * 0.11, z = fz + (i < 5 ? 0.1 : -0.1), f = (0.7 + 0.3 * Math.sin(t * 17 + i * 2.1)) * fire * roar;
      flameO.set(i, x, 0.14, z, 1.3, 0, 0, 0, 0.55 * f, 1.3); flameY.set(i, x, 0.14, z + 0.01, 1.3, 0, 0, 0, 0.32 * f, 1.3);
    }
    flameO.done(); flameY.done();
    fireLight.position.set(fx - 0.2, 0.5, fz + 0.5); fireLight.intensity = 6 * fire * (0.85 + 0.15 * Math.sin(t * 13));

    // ---- the firebox rises, heat bounces back into the room
    const boxK = easeOutBack(tl.lin('box', 0.05, 0.3));
    const stackTop = lerp(2.6, TOPY + 0.05, tl.p('chimney', 0.05, 0.6));
    stackClip.constant = tl.on('chimney') ? stackTop : (boxK > 0 ? 2.65 * Math.min(1, boxK) : -1);
    [front, back, side, frontFace, backFace].forEach(m => { m.visible = boxK > 0; });
    for (let i = 0; i < 8; i++) {
      const on = tl.p('box', 0.45, 0.55) * (1 - tl.p('smoke', 0.0, 0.3));
      if (on < 0.05) { heatArc.hide(i); continue; }
      const q = (t * 0.7 + i / 8) % 1;
      heatArc.set(i, lerp(1.45, -0.6, q), 0.4 + (i % 3) * 0.2, 0.02, (0.8 + q) * on, 0, 0, Math.PI);
    }
    heatArc.done();

    // ---- smoke: fills the room, then piles up in the box, then goes up the chimney
    let roomFill = tl.p('hook', 0.25, 0.9) * (1 - tl.p('box', 0.0, 0.4));
    const puffBack = tl.p('wind', 0.45, 0.6) * (1 - tl.p('shelf', 0.3, 0.6));
    roomFill = Math.max(roomFill, 0.35 * puffBack);
    roomSmoke.material.opacity = 0.55 * roomFill; roomSmoke.visible = roomFill > 0.01;
    const drawing = tl.on('chimney') && tl.p('chimney', 0.5, 0.6) > 0;
    const smokeK = fire * (tl.on('damper') ? 1 - tl.p('damper', 0.0, 0.2) : 1) + (tl.on('end') ? tl.p('end', 0.0, 0.15) : 0);
    smoke.forEach(({ s, ph, dx, dz }, i) => {
      const k = (t * (drawing ? 0.22 : 0.12) + ph) % 1;
      s.visible = smokeK > 0.02;
      if (!s.visible) return;
      let x, y, z = -0.4 - dz * 0.8, op = 0.6;
      if (!inBox) { x = fx + dx * 2.6 * k; y = 0.3 + k * 2.6; z = fz + dz; op = 0.55; }
      else if (!drawing) { const kk = Math.min(1, k * 1.3); x = 1.1 + dx * 0.4 * kk; y = lerp(0.35, 1.15, kk); op = 0.7; }
      else if (puffBack > 0.05 && i % 3 === 0) { x = lerp(1.0, -0.6, k); y = 0.9 + 0.6 * k; z = -0.5; op = 0.6 * puffBack; }
      else { [x, y] = along(upPath, k); x += dx * 0.12; }
      s.position.set(x, y, z); s.scale.setScalar(0.35 + 0.6 * k);
      s.material.opacity = op * smokeK * Math.sin(Math.PI * Math.min(1, k * 1.05));
    });
    // ---- draft: cold room air pulled into the fire
    const draftK = tl.p('draft', 0.35, 0.5) * (1 - tl.p('wind', 0.0, 0.2)) + 0.6 * tl.p('end', 0.2, 0.3);
    for (let i = 0; i < 12; i++) {
      if (draftK < 0.05) { airI.hide(i); continue; }
      const q = (t * 0.45 + i / 12) % 1;
      airI.set(i, lerp(-1.8, 0.95, q), 0.15 + (i % 3) * 0.12 + 0.25 * Math.max(0, q - 0.8), -0.2 - (i % 4) * 0.3, draftK);
    }
    airI.done();
    // ---- wind pushes smoke down; the smoke shelf turns it back up
    const windK = tl.p('wind', 0.05, 0.2) * (1 - tl.p('heat', 0.0, 0.2));
    for (let i = 0; i < 10; i++) {
      if (windK < 0.05) { windI.hide(i); continue; }
      const q = (t * 1.1 + i / 10) % 1;
      windI.set(i, lerp(-0.6, 2.8, q), TOPY + 0.15 + (i % 4) * 0.12, -0.2 - (i % 3) * 0.4, windK);
    }
    windI.done();
    const downK = tl.p('wind', 0.2, 0.35) * (1 - tl.p('heat', 0.0, 0.2));
    const shelfOn = tl.on('shelf') && tl.p('shelf', 0.2, 0.3) > 0;
    for (let i = 0; i < 12; i++) {
      if (downK < 0.05) { downI.hide(i); continue; }
      const q = (t * 0.4 + i / 12) % 1;
      let x = 1.1 + 0.06 * Math.sin(i), y = lerp(TOPY - 0.1, 1.3, q), rz = 0;
      if (shelfOn && q > 0.8) { const k = (q - 0.8) / 0.2; x = lerp(1.25, 1.35, k); y = 1.32 + 0.4 * k; rz = Math.PI * k; }
      else if (!shelfOn && q > 0.85) { x = lerp(1.1, 0.7, (q - 0.85) / 0.15); y = lerp(1.3, 0.9, (q - 0.85) / 0.15); }
      downI.set(i, x, y, 0.02, downK, 0, 0, rz);
    }
    downI.done();
    shelfHi.material.opacity = 0.9 * tl.p('shelf', 0.1, 0.25) * (1 - tl.p('shelf', 0.85, 1.0)) * (0.7 + 0.3 * Math.sin(t * 6)); shelfHi.visible = shelfHi.material.opacity > 0.01;

    // ---- heat cracks the bricks; sparks head for the framing; the liner goes in
    const hot = tl.p('heat', 0.05, 0.35) * (1 - tl.p('liner', 0.3, 0.7));
    glowMat.opacity = 0.35 * hot; glow.visible = hot > 0.01;
    cracks.visible = tl.p('heat', 0.3, 0.35) > 0 && !tl.on('soot');
    for (let i = 0; i < 14; i++) {
      const on = tl.p('heat', 0.45, 0.55) * (1 - tl.p('liner', 0.2, 0.4));
      if (on < 0.05) { sparkI.hide(i); continue; }
      const q = (t * 0.7 + i / 14) % 1, s = i % 2 ? 1 : -1;
      sparkI.set(i, lerp(1.1, s > 0 ? 1.75 : 0.45, q), lerp(2.6 + (i % 4) * 0.25, 3.05, q), 0.02, on * (1 - q * 0.5));
    }
    sparkI.done();
    const lin = tl.lin('liner', 0.08, 0.7) * liner.children.length;
    liner.children.forEach((g, i) => { const s = easeOutBounce(clamp01((lin - i) / 1.2)); g.visible = s > 0; g.position.y = g.userData.y + (1 - s) * 2.5; });
    // ---- creosote builds, a flare-up, then the sweep's brush
    const creo = tl.p('soot', 0.1, 0.65) * (1 - tl.p('sweep', 0.2, 0.75));
    creosote.forEach(m => { m.visible = creo > 0.01; });
    creoMat.color.copy(mixColor('#5a4a3a', '#100c0a', creo));
    const brushK = tl.p('sweep', 0.15, 0.8);
    brush.visible = tl.on('sweep') && !tl.on('rain'); brush.position.y = lerp(TOPY + 0.4, 2.5, Math.sin(Math.PI * brushK) * 0.5 + brushK * 0.5);
    yearLabel.set(tl.on('sweep') && !tl.on('rain') && tl.p('sweep', 0.1, 0.15) > 0 ? 'every year' : null);

    // ---- rain and a bird drop in; the cap stops them
    const rainK = tl.p('rain', 0.0, 0.15) * (1 - tl.p('damper', 0.0, 0.2));
    const capK = easeOutBack(tl.lin('cap', 0.05, 0.3));
    capG.visible = capK > 0; capG.position.y = (1 - Math.min(1, capK)) * 1.2;
    for (let i = 0; i < 30; i++) {
      if (rainK < 0.05) { rainI.hide(i); continue; }
      const q = (t * 1.3 + i / 30) % 1, x = 0.6 + (i % 10) * 0.1, inside = x > 0.97 && x < 1.23;
      let y = lerp(TOPY + 1.6, inside && capK <= 0 ? 1.3 : TOPY + 0.5, q);
      if (!inside && x > 0.74 && x < 1.46) y = Math.max(y, TOPY + (capK > 0 ? 0.5 : 0.02));
      rainI.set(i, x, y, -0.2 - (i % 3) * 0.4, rainK);
    }
    rainI.done();
    const birdK = tl.p('rain', 0.4, 0.95);
    bird.visible = tl.on('rain') && !tl.on('damper');
    if (capK <= 0) bird.position.set(lerp(1.9, 1.1, Math.min(1, birdK * 1.4)), birdK < 0.7 ? TOPY + 0.6 - 0.4 * birdK : lerp(TOPY + 0.32, 3.2, (birdK - 0.7) / 0.3), -0.5);
    else bird.position.set(lerp(1.15, 1.8, tl.p('cap', 0.3, 0.7)), TOPY + 0.53 + 0.2 * tl.p('cap', 0.3, 0.7), -0.5);
    bird.rotation.z = capK <= 0 && birdK > 0.7 ? -1.2 : 0;
    // ---- the damper: open while burning, closed when the fire is out
    const shut = tl.p('damper', 0.35, 0.6) * (1 - tl.p('end', 0.0, 0.15));
    damperPlate.visible = boxK > 0.5;
    damperPivot.rotation.z = lerp(-1.35, 0, shut);
    const leak = tl.p('damper', 0.15, 0.3) * (1 - tl.p('damper', 0.5, 0.65));
    for (let i = 0; i < 14; i++) {
      if (leak < 0.05) { warmI.hide(i); continue; }
      const q = (t * 0.4 + i / 14) % 1, [x, y] = along([[-0.8, 2.2], [0.7, 0.8], [1.05, 1.2], [1.1, 2.6], [1.1, TOPY]], q);
      warmI.set(i, x, y, 0.02, leak);
    }
    warmI.done();

    // ---- the duck: coughing in the smoky room, cosy by the fire at the end
    const dk = duck.group;
    duck.tint('#ffd21f', 0); dk.visible = true; dk.scale.setScalar(0.55);
    dk.position.set(-1.85, 0.55, -1.35); dk.rotation.set(0, -0.2, 0.05 * Math.sin(t * 22) * Math.max(roomFill, puffBack));
    duck.tint('#8a8a8a', 0.5 * Math.max(roomFill, puffBack * 0.6));
    if (tl.on('damper') && !tl.on('end')) duck.tint('#bfe6ff', 0.25 * leak);
  };
}
