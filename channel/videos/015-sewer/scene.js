// 015 - Where your toilet goes in a city. One long cut through the ground at z = 0, read left to right
// like a side-scroller: house and lateral, street and sewer main, a manhole, a lift station, the
// treatment plant and the river. The camera travels along it beat by beat.
import {
  THREE, lerp, clamp01, rng, easeOutBack, mixColor, makeDuck, makeLabel, instanced, shapeOf,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1515);
  const add = (m, cast = false, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const basic = o => new THREE.MeshBasicMaterial(o);
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const flat = (pts, mat, z, parent = scene) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), mat); m.position.z = z; parent.add(m); return m; };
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
  const pathLen = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
  const along = (P, q) => {
    const seg = []; let total = 0;
    for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); total += l; }
    let d = clamp01(q) * total;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = clamp01(d / seg[i]); return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; } d -= seg[i]; }
  };
  const mainY = x => lerp(-1.6, -3.4, (x - 7.9) / (24.3 - 7.9));

  // ---------------- ground, street, river ----------------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(320, 120), basic({ map: lib.tex.skyDay, fog: false, depthWrite: false }));
  sky.position.set(25, 26, -90); scene.add(sky);
  const grassTex = lib.tex.grass.clone(); grassTex.repeat.set(1 / 4, 1 / 4); grassTex.needsUpdate = true;
  const grass = lib.std({ map: grassTex });
  for (const [a, b] of [[-4, 7], [11.6, 34], [46.4, 47.2]]) add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, 30).rotateX(-Math.PI / 2), grass), false, true).position.set((a + b) / 2, 0, -15);
  slab(7, 11.6, -0.06, 0.0, 0, -30, lib.std({ color: '#3b3d40', roughness: 0.9 }));
  slab(34, 46.4, -0.04, 0.0, 0, -30, lib.mat.concrete);
  flat(rect(-4, -5.2, 47.2, 0), lib.soil(), 0);
  flat(rect(-4, -5.3, 56, -5.2), basic({ color: '#e8dcc8' }), 0.001);
  flat(rect(-4, -0.08, 47.2, 0), lib.mat.grassDark, 0.0011);
  flat(rect(7, -0.08, 11.6, 0), basic({ color: '#2f3134' }), 0.0012);
  flat(rect(-4, -4.6, 47.2, -4.4), basic({ color: '#8d8378' }), 0.0011);
  flat([[47.2, 0], [48.0, -0.6], [49.0, -2.2], [56, -2.2], [56, -5.2], [47.2, -5.2]], lib.soil(), 0.0005);
  const river = add(new THREE.Mesh(new THREE.PlaneGeometry(9, 30).rotateX(-Math.PI / 2), lib.std({ color: '#3d8fd0', roughness: 0.08, transparent: true, opacity: 0.9 })), false, false);
  river.position.set(52, -0.5, -15);
  flat([[47.6, -0.5], [56, -0.5], [56, -2.2], [49.0, -2.2], [48.0, -0.6]], basic({ color: '#3d8fd0', transparent: true, opacity: 0.75 }), 0.002);
  [[4, -8, 1.2], [18, -9, 1.4], [30, -7, 1.3], [-2, -12, 1.5], [50, -9, 1.6]].forEach(([x, z, s]) => {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 3.2 * s, 8), lib.mat.bark); tr.position.y = 1.6 * s; g.add(tr);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.8 + R() * 0.6) * s, 1), i % 2 ? lib.mat.leafA : lib.mat.leafB); b.position.set((R() - 0.5) * 2 * s, (3.1 + R() * 1.5) * s, (R() - 0.5) * 2 * s); g.add(b); }
    g.position.set(x, 0, z); scene.add(g);
  });

  // ---------------- the house and its bathroom ----------------
  const sidTex = lib.tex.siding.clone(); sidTex.repeat.set(2, 1.5); sidTex.needsUpdate = true;
  slab(0, 3, 0, 2.6, -0.2, -4, lib.std({ map: sidTex }));
  const roof = add(new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf([[-0.3, 2.6], [3.3, 2.6], [1.5, 3.8]]), { depth: 4.4, bevelEnabled: false }), lib.std({ map: lib.tex.shingles.clone() })), true, true); roof.position.z = -4.2;
  flat(rect(0.12, 0.25, 2.88, 2.6), basic({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#8fb8cc'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#6f98ad'; g.lineWidth = 3; for (let p = 0; p <= 128; p += 32) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 128); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(128, p); g.stroke(); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1.5, 1.5); return tx; })() }), 0.002);
  flat(rect(0, 0, 3, 0.25), basic({ color: '#a19c94' }), 0.002);
  const porcelain = basic({ color: '#fbfbf8' });
  flat([[0.95, 0.25], [1.45, 0.25], [1.5, 0.5], [1.65, 0.62], [0.9, 0.62], [0.85, 0.5]], porcelain, 0.003);
  flat(rect(1.5, 0.62, 1.78, 1.15), porcelain, 0.003);
  const handle = flat(rect(1.5, 1.05, 1.62, 1.09), basic({ color: '#9aa1a8' }), 0.004);

  // ---------------- pipes ----------------
  const drain = [[1.25, 0.3], [1.25, -0.45], [7.9, -1.6]];
  const main = [[7.9, -1.6], [24.3, -3.4]];
  const force = [[25.9, -3.8], [25.9, -0.9], [28.0, -0.9]];
  const main2 = [[28.0, -0.9], [34.4, -1.5], [34.8, 0.75]];
  const pvc = basic({ color: '#e8e8e2' }), conc = basic({ color: '#9b958c' }), pipeIn = basic({ color: '#3a2e24' });
  const lateralG = new THREE.Group(); scene.add(lateralG);
  flat(ribbon(drain, 0.16), pvc, 0.003, lateralG); flat(ribbon(drain, 0.1), pipeIn, 0.0032, lateralG);
  const mainG = new THREE.Group(); scene.add(mainG);
  flat(ribbon(main, 0.5), conc, 0.003, mainG); flat(ribbon(main, 0.36), pipeIn, 0.0032, mainG);
  const pipeClip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 100);
  [...lateralG.children, ...mainG.children].forEach(m => { m.material = m.material.clone(); m.material.clippingPlanes = [pipeClip]; });
  // a flat pipe for the "doesn't flow downhill" beat
  const flatPipe = flat(ribbon([[1.25, -0.45], [7.9, -0.45]], 0.16), basic({ color: '#e8e8e2', transparent: true, opacity: 0 }), 0.0035);
  const slopeLabel = makeLabel(ctx, { height: 0.34 });
  slopeLabel.sprite.position.set(4.6, -0.2, 0.4);
  // manhole
  const MH0 = 13.6, MH1 = 14.4, mhBot = mainY(14) + 0.2;
  const manhole = new THREE.Group(); scene.add(manhole);
  flat(rect(MH0, mhBot, MH1, 0), basic({ color: '#3a3430' }), 0.0034, manhole);
  for (const x of [MH0, MH1 - 0.09]) flat(rect(x, mhBot, x + 0.09, 0), conc, 0.0036, manhole);
  for (let y = mhBot + 0.2; y < -0.1; y += 0.25) flat(rect(MH0 + 0.12, y, MH0 + 0.4, y + 0.035), basic({ color: '#c9a646' }), 0.0038, manhole);
  const cover = add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 28), lib.std({ color: '#4a4a4a', metalness: 0.4 })), true, true);
  const clog = flat([...Array(14)].map((_, i) => { const a = i / 14 * 6.283; return [12.2 + 0.36 * Math.cos(a), mainY(12.2) + 0.16 * Math.sin(a)]; }), basic({ color: '#6b4a2b' }), 0.0045);
  // lift station: wet well, pump, force main
  const lift = new THREE.Group(); scene.add(lift);
  flat(rect(24.2, -4.2, 26.6, 0), basic({ color: '#2c2724' }), 0.0034, lift);
  for (const [x0, x1] of [[24.2, 24.35], [26.45, 26.6]]) flat(rect(x0, -4.2, x1, 0), conc, 0.0036, lift);
  flat(rect(24.2, -4.35, 26.6, -4.2), conc, 0.0036, lift);
  const wellLevel = flat(rect(24.35, 0, 26.45, 1), basic({ color: '#6b5036', transparent: true, opacity: 0.85 }), 0.0037, lift);
  const pump = flat(rect(25.6, -4.2, 26.2, -3.65), basic({ color: '#2f6bd1' }), 0.0039, lift);
  flat(ribbon(force, 0.2), basic({ color: '#5d6b7a' }), 0.0035, lift); flat(ribbon(force, 0.12), pipeIn, 0.0036, lift);
  slab(24.0, 26.8, 0, 1.3, -0.1, -2.6, lib.std({ color: '#c9b79c' }), lift);
  slab(23.8, 27.0, 1.3, 1.45, 0.1, -2.8, lib.std({ color: '#5b4c44' }), lift);
  const main2G = new THREE.Group(); scene.add(main2G);
  flat(ribbon(main2, 0.4), conc, 0.003, main2G); flat(ribbon(main2, 0.28), pipeIn, 0.0032, main2G);
  const ghost = flat(ribbon([[24.3, -3.4], [30, -4.9]], 0.4), basic({ color: '#ffffff', transparent: true, opacity: 0 }), 0.004);
  const askLabel = makeLabel(ctx, { height: 0.4 }); askLabel.sprite.position.set(27.5, -3.6, 0.4);

  // ---------------- treatment plant ----------------
  const plant = new THREE.Group(); scene.add(plant);
  const tankWall = lib.std({ color: '#b9b4ab' });
  const tanks = [[35.7, 38.8], [39.2, 42.6], [43.0, 45.6]];
  tanks.forEach(([a, b]) => {
    slab(a, a + 0.15, -0.6, 1.25, 0, -3.2, tankWall, plant); slab(b - 0.15, b, -0.6, 1.25, 0, -3.2, tankWall, plant);
    slab(a, b, -0.6, -0.45, 0, -3.2, tankWall, plant); slab(a, b, -0.6, 1.25, -3.05, -3.2, tankWall, plant);
    flat(rect(a, -0.6, b, 1.25), basic({ color: '#a8a39a' }), 0.003, plant);
    flat(rect(a + 0.15, -0.45, b - 0.15, 1.25), basic({ color: '#e9e6df' }), 0.0032, plant);
  });
  const waterMats = tanks.map(() => basic({ color: '#7a5a3a', transparent: true, opacity: 0.88 }));
  const waterFaces = tanks.map(([a, b], i) => flat(rect(a + 0.15, -0.45, b - 0.15, 1.0), waterMats[i], 0.0034, plant));
  const surfMats = tanks.map(() => lib.std({ color: '#7a5a3a', roughness: 0.1, transparent: true, opacity: 0.9 }));
  tanks.forEach(([a, b], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a - 0.3, 2.9).rotateX(-Math.PI / 2), surfMats[i]); m.position.set((a + b) / 2, 1.0, -1.6); plant.add(m); });
  const sludge = flat(rect(35.85, -0.45, 38.65, -0.1), basic({ color: '#4a3220' }), 0.0036, plant);
  const screen = new THREE.Group(); plant.add(screen);
  flat(rect(34.7, 0.6, 35.7, 1.05), basic({ color: '#7a5a3a' }), 0.0034, screen);
  for (let x = 35.0; x < 35.5; x += 0.08) flat(rect(x, 0.55, x + 0.025, 1.25), basic({ color: '#9aa1a8' }), 0.0038, screen);
  const uv = new THREE.Group(); plant.add(uv);
  for (let i = 0; i < 3; i++) flat(rect(44.9 + i * 0.22, 0.1, 44.96 + i * 0.22, 0.95), basic({ color: '#b07aff' }), 0.0038, uv);
  const outfall = [[45.6, 0.8], [46.6, 0.8], [47.7, -0.45]];
  flat(ribbon(outfall, 0.22), conc, 0.003, plant);
  // storm drain: inlet in the street, its own pipe
  const storm = new THREE.Group(); scene.add(storm);
  const stormPath = [[10.6, 0], [10.6, -0.65], [13.3, -0.65]];
  flat(ribbon(stormPath, 0.2), basic({ color: '#4c8a4c' }), 0.0034, storm); flat(ribbon(stormPath, 0.12), basic({ color: '#1f2a1f' }), 0.0035, storm);
  slab(10.3, 10.9, -0.01, 0.01, 0, -0.6, lib.std({ color: '#222' }), storm, false);
  const stormLabel = makeLabel(ctx, { height: 0.32 }); stormLabel.sprite.position.set(11.7, -1.05, 0.4);

  // ---------------- flow ----------------
  const flowPath = [...drain, ...main.slice(1), [25.3, -3.7], ...force, ...main2.slice(1), [35.6, 0.8], [38.7, 0.8], [39.3, 0.8], [42.5, 0.8], [43.1, 0.8], [45.5, 0.8], ...outfall.slice(1), [50.0, -0.6]];
  const FL = pathLen(flowPath);
  const sAt = x => { let best = 0, bd = 1e9; for (let s = 0; s <= FL; s += 0.1) { const [px] = along(flowPath, s / FL); const d = Math.abs(px - x); if (d < bd) { bd = d; best = s; } } return best; };
  const sMain = pathLen(drain), sLift = sMain + pathLen(main), sPlant = sAt(34.8), sAer = sAt(39.3), sFinal = sAt(43.1), s12 = sAt(12.0);
  const dotI = instanced(ctx, new THREE.CircleGeometry(0.06, 10), basic({ color: '#ffffff' }), 70);
  const tmpC = new THREE.Color(), brown = new THREE.Color('#7a5230'), murky = new THREE.Color('#8a8a6a'), clear = new THREE.Color('#7fd0ff');
  const bubbleI = instanced(ctx, new THREE.RingGeometry(0.035, 0.055, 12), basic({ color: '#ffffff' }), 30);
  const rainI = instanced(ctx, new THREE.BoxGeometry(0.014, 0.3, 0.014), basic({ color: '#d9efff', transparent: true, opacity: 0.7 }), 90);
  const stormI = instanced(ctx, new THREE.CircleGeometry(0.05, 10), basic({ color: '#7fd0ff' }), 14);
  const trashI = instanced(ctx, new THREE.BoxGeometry(0.1, 0.06, 0.02), basic({ color: '#e8e2c8' }), 8);
  const duck = makeDuck(ctx);
  const tube = add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 12, 24).rotateX(Math.PI / 2), lib.std({ color: '#ff5a3c' })), true, false);

  // ---------------- camera ----------------
  ctx.shots([
    { at: 0, offset: 0, pos: [1.4, 1.4, 4.2], look: [1.4, 0.7, -0.6], push: 0.05 },
    { at: 'lateral', pos: [4.4, 0.4, 7.6], look: [4.4, -0.7, -0.4] },
    { at: 'flat', pos: [4.6, -0.3, 4.6], look: [4.6, -0.8, 0] },
    { at: 'main', pos: [9.8, 0.6, 7.6], look: [9.6, -1.0, -0.5] },
    { at: 'clog', pos: [13.2, -0.2, 6.8], look: [13.2, -1.3, -0.2] },
    { at: 'deep', pos: [22.0, -1.2, 9.0], look: [22.5, -2.8, 0] },
    { at: 'lift', pos: [26.2, -0.9, 9.6], look: [26.2, -1.9, 0] },
    { at: 'plant', pos: [40.4, 4.6, 15.5], look: [40.4, 0.4, -1.5] },
    { at: 'settle', pos: [37.0, 2.0, 6.6], look: [37.0, 0.4, -0.6] },
    { at: 'bugs', pos: [40.9, 2.0, 6.6], look: [40.9, 0.4, -0.6] },
    { at: 'clean', pos: [45.8, 1.6, 7.4], look: [46.2, 0.2, -0.6] },
    { at: 'rain', pos: [10.9, 1.0, 6.6], look: [11.2, -0.45, -0.3] },
    { at: 'end', pos: [47.8, 1.5, 6.4], look: [48.6, 0.0, -0.8], push: 0.06 },
  ]);

  return t => {
    const T = id => tl.start(id);
    // ---- how far the pipes and the flow have got
    const latK = tl.p('lateral', 0.1, 0.8);
    pipeClip.constant = lerp(1.0, 8.0, latK) + (tl.on('main') ? lerp(0, 16.5, tl.p('main', 0.05, 0.6)) : 0);
    lateralG.visible = mainG.visible = tl.on('lateral');
    const flatK = tl.p('flat', 0.05, 0.25) * (1 - tl.p('slope', 0.1, 0.4));
    flatPipe.material.opacity = flatK; flatPipe.visible = flatK > 0.01;
    lateralG.children.forEach(m => { m.material.opacity = 1; });
    lateralG.visible = tl.on('lateral') && (!tl.on('flat') || tl.on('slope'));
    slopeLabel.set(tl.on('slope') && !tl.on('main') && tl.p('slope', 0.35, 0.4) > 0 ? '1/4 in/ft' : null);
    const mhK = easeOutBack(tl.lin('manhole', 0.02, 0.2));
    manhole.visible = mhK > 0; manhole.scale.y = Math.max(0.001, Math.min(1, mhK)); cover.visible = mhK > 0;
    cover.position.set(14.0, 0.03, -0.45);
    const clogK = tl.p('clog', 0.15, 0.4) * (1 - tl.p('manhole', 0.55, 0.85));
    clog.visible = clogK > 0.01; clog.scale.setScalar(1); clog.scale.x = Math.max(0.001, clogK); clog.position.x = 12.2 * (1 - clogK);
    const ghostK = tl.p('deep', 0.3, 0.5) * (1 - tl.p('lift', 0.0, 0.2));
    ghost.material.opacity = 0.5 * ghostK; ghost.visible = ghostK > 0.01;
    askLabel.set(ghostK > 0.5 ? '?' : null);
    const liftK = easeOutBack(tl.lin('lift', 0.02, 0.2));
    lift.visible = liftK > 0; lift.scale.y = Math.max(0.001, Math.min(1, liftK)); lift.position.y = 0;
    main2G.visible = tl.p('lift', 0.5, 0.55) > 0;
    const level = lerp(-3.9, -3.0, 0.5 + 0.5 * Math.sin(t * 0.8)) * (tl.on('lift') ? 1 : 0);
    wellLevel.position.y = -4.2; wellLevel.scale.y = Math.max(0.001, level ? level + 4.2 : 0.001);
    pump.material.color.copy(mixColor('#2f6bd1', '#5fa0ff', 0.5 + 0.5 * Math.sin(t * 12) * (tl.p('lift', 0.4, 0.5))));
    const plantK = easeOutBack(tl.lin('plant', 0.0, 0.35));
    plant.visible = plantK > 0; plant.scale.y = Math.max(0.001, Math.min(1, plantK));

    let reach = 0;
    if (tl.on('hook')) reach = sMain * 0.15 * tl.p('hook', 0.35, 0.7);
    if (tl.on('lateral')) reach = sMain * latK;
    if (tl.on('flat')) reach = tl.on('slope') ? sMain : sMain * 0.3;
    if (tl.on('main')) reach = lerp(sMain, sLift - 1.0, tl.p('main', 0.05, 0.7));
    if (tl.on('lift')) reach = lerp(sLift, sPlant, tl.p('lift', 0.3, 0.95));
    if (tl.on('plant')) reach = lerp(sPlant, sAer, tl.p('plant', 0.3, 1));
    if (tl.on('settle')) reach = lerp(sAer, sAer + 1, tl.p('settle', 0, 1));
    if (tl.on('bugs')) reach = lerp(sAer + 1, sFinal, tl.p('bugs', 0, 1));
    if (tl.on('clean')) reach = lerp(sFinal, FL, tl.p('clean', 0, 0.8));
    const stalled = tl.on('flat') && !tl.on('slope');
    const blocked = tl.on('clog') && clogK > 0.3;
    for (let i = 0; i < 70; i++) {
      let s = ((t * 1.3 + i / 70 * FL) % FL);
      if (stalled) s = (i / 70) * sMain * 0.3;
      if (s > reach) { dotI.hide(i); continue; }
      if (blocked && s > s12 && s < sLift) { dotI.hide(i); continue; }
      let x, y;
      if (stalled) { x = lerp(1.25, 3.2, i / 70); y = -0.45; } else [x, y] = along(flowPath, s / FL);
      let c;
      if (s < sAer) c = brown; else if (s < sFinal) c = tmpC.copy(brown).lerp(murky, (s - sAer) / (sFinal - sAer)); else c = tmpC.copy(murky).lerp(clear, clamp01((s - sFinal) / 1.5));
      dotI.mesh.setColorAt(i, c);
      dotI.set(i, x, y, 0.006, 1);
    }
    dotI.done(); if (dotI.mesh.instanceColor) dotI.mesh.instanceColor.needsUpdate = true;

    // ---- the plant: sludge settles, air and bacteria, then clean water and UV
    const sl = tl.p('settle', 0.4, 0.9);
    sludge.scale.y = Math.max(0.001, sl); sludge.position.y = -0.45 * (1 - sl); sludge.visible = sl > 0.01;
    for (let i = 0; i < 8; i++) {
      const on = tl.p('settle', 0.05, 0.15) * (1 - tl.p('bugs', 0, 0.2));
      if (on < 0.05) { trashI.hide(i); continue; }
      const q = (t * 0.5 + i / 8) % 1;
      trashI.set(i, lerp(34.75, 35.0, Math.min(1, q * 2)), 0.85 + 0.05 * Math.sin(i), 0.007, on, 0, 0, i);
    }
    trashI.done();
    waterMats[0].color.copy(mixColor('#7a5a3a', '#8f7a5a', sl));
    waterMats[1].color.copy(mixColor('#7a5a3a', '#9a9a78', tl.p('bugs', 0.3, 1)));
    waterMats[2].color.copy(mixColor('#7a5a3a', '#6fc3ff', tl.p('clean', 0.1, 0.6)));
    surfMats.forEach((m, i) => m.color.copy(waterMats[i].color));
    uv.visible = tl.p('clean', 0.4, 0.45) > 0;
    const air = tl.p('bugs', 0.05, 0.2);
    for (let i = 0; i < 30; i++) {
      if (air < 0.05) { bubbleI.hide(i); continue; }
      const q = (t * 0.6 + i / 30) % 1;
      bubbleI.set(i, 39.45 + (i % 10) * 0.31, lerp(-0.4, 0.98, q), 0.0045, air * (0.7 + 0.3 * Math.sin(i)));
    }
    bubbleI.done();

    // ---- rain and the storm drain
    const rainK = tl.p('rain', 0.05, 0.2) * (1 - tl.p('end', 0.0, 0.2));
    for (let i = 0; i < 90; i++) {
      if (rainK < 0.02) { rainI.hide(i); continue; }
      const x = 8.4 + (i % 30) * 0.18, z = -0.2 - Math.floor(i / 30) * 1.2;
      rainI.set(i, x, 5 - ((t * 9 + i * 0.37) % 5), z, rainK);
    }
    rainI.done();
    storm.visible = tl.p('rain', 0.15, 0.2) > 0;
    for (let i = 0; i < 14; i++) {
      if (!storm.visible) { stormI.hide(i); continue; }
      const q = (t * 0.6 + i / 14) % 1, [x, y] = along(stormPath, q);
      stormI.set(i, x, y, 0.0062, 1);
    }
    stormI.done();
    stormLabel.set(storm.visible && tl.on('rain') && !tl.on('end') ? 'to river' : null);

    // ---- the duck: flushes, goes down the manhole, ends floating in the clean river
    const dk = duck.group;
    duck.tint('#ffd21f', 0); dk.visible = true; tube.visible = false;
    handle.rotation.z = 0;
    if (t < T('lateral')) {
      dk.scale.setScalar(0.5); dk.position.set(1.92, 0.25, 0.3); dk.rotation.set(0, Math.PI - 0.4, 0.05 * Math.sin(t * 6) * tl.p('hook', 0.4, 0.6));
    } else if (t >= T('clog') && t < T('deep')) {
      const down = tl.p('manhole', 0.15, 0.45), up = tl.p('manhole', 0.75, 0.98), hop = tl.lin('clog', 0.5, 0.7);
      dk.scale.setScalar(0.4);
      if (!tl.on('manhole')) { dk.position.set(lerp(11.6, 13.4, hop), 0, 0.3); dk.rotation.set(0, 0.3, 0); dk.visible = hop > 0; }
      else { const bot = mhBot + 0.05, y = up > 0 ? lerp(bot, 0.1, up) : lerp(0.1, bot, down); dk.position.set(13.9 - 0.9 * tl.p('manhole', 0.45, 0.55) * (1 - up), y, 0.06); dk.rotation.set(0, Math.PI, 0); }
      duck.tint('#7a5a3a', 0.3 * tl.p('manhole', 0.5, 0.7));
    } else if (t >= T('end')) {
      dk.scale.setScalar(0.5); dk.position.set(49.6, -0.48 + 0.04 * Math.sin(t * 2), -1.0); dk.rotation.set(0, -0.6, 0.06 * Math.sin(t * 1.5));
      tube.visible = true; tube.position.set(49.6, -0.48 + 0.04 * Math.sin(t * 2), -1.0);
    } else dk.visible = false;
  };
}
