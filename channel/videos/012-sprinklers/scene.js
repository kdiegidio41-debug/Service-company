// 012 - How a sprinkler system works. A lawn cut open along z = 0 so the section shows the
// supply line from the house, the backflow preventer, the valve box and zone A's pipe and heads.
// Zones B and C run further back in the lawn; their heads show from above.
import {
  THREE, lerp, clamp01, rng, easeOutBack, easeOutBounce, mixColor, makePipe, makeDuck, makeLabel, instanced, shapeOf,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1212);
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
  const along = (P, q) => {
    const seg = []; let total = 0;
    for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); total += l; }
    let d = clamp01(q) * total;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = clamp01(d / seg[i]); return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; } d -= seg[i]; }
  };

  const HX = 4.0;                                     // the house's wall
  // ---------------- yard, soil, house ----------------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), basic({ map: lib.tex.skyDay, fog: false, depthWrite: false }));
  sky.position.set(0, 26, -90); scene.add(sky);
  const grassTex = lib.tex.grass.clone(); grassTex.repeat.set(1 / 4, 1 / 4); grassTex.needsUpdate = true;
  const lawnMat = lib.std({ map: grassTex });
  add(new THREE.Mesh(new THREE.PlaneGeometry(HX + 14, 44).rotateX(-Math.PI / 2), lawnMat), false, true).position.set((HX - 14) / 2, 0, -21);
  flat(rect(-14, -2.4, HX, 0), lib.soil(), 0);
  flat(rect(-14, -0.08, HX, 0), lib.mat.grassDark, 0.001);
  flat(rect(-14, -2.45, 9, -2.4), basic({ color: '#e8dcc8' }), 0.001);
  flat(rect(HX, -2.4, 9, 0), basic({ color: '#9f9a92' }), 0.001);
  const sidTex = lib.tex.siding.clone(); sidTex.repeat.set(5, 2); sidTex.needsUpdate = true;
  slab(HX, 9, 0, 3.4, 0, -11, lib.std({ map: sidTex }));
  slab(HX - 0.4, 9.4, 3.4, 3.65, 0.4, -11.4, lib.std({ color: '#5b4c44' }));
  slab(HX - 0.02, HX, 0.1, 2.3, -3.0, -5.2, lib.std({ color: '#e9e6df' }));
  for (let y = 0.5; y < 2.3; y += 0.45) slab(HX - 0.03, HX - 0.02, y, y + 0.02, -3.0, -5.2, lib.std({ color: '#c9c5bd' }), scene, false);
  const fence = add(new THREE.Mesh(new THREE.BoxGeometry(40, 1.6, 0.12), lib.std({ map: lib.tex.planks.clone() })), true, true);
  fence.material.map.repeat.set(40 / 3.2, 1); fence.material.map.needsUpdate = true; fence.position.set(-6, 0.8, -12.5);
  [[-8, -15, 1.4], [-3, -18, 1.6], [2, -16, 1.3]].forEach(([x, z, s]) => {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 3.2 * s, 8), lib.mat.bark); tr.position.y = 1.6 * s; g.add(tr);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.85 + R() * 0.6) * s, 1), i % 2 ? lib.mat.leafA : lib.mat.leafB); b.position.set((R() - 0.5) * 2 * s, (3.1 + R() * 1.5) * s, (R() - 0.5) * 2 * s); g.add(b); }
    g.position.set(x, 0, z); scene.add(g);
  });
  const patches = Array.from({ length: 9 }, () => { const m = add(new THREE.Mesh(new THREE.CircleGeometry(0.4 + R() * 0.5, 20).rotateX(-Math.PI / 2), basic({ color: '#b39a55', transparent: true, opacity: 0, depthWrite: false })), false, false); m.position.set(-5 + R() * 7.5, 0.004, -0.8 - R() * 8); return m; });

  // ---------------- pipes in the section ----------------
  const pvc = basic({ color: '#f3f3ef' }), copper = basic({ color: '#c8794a' }), waterMat = basic({ color: '#4fa6e6' });
  const supply = [[HX, -0.9], [3.4, -0.9], [3.4, 0.0]];
  const main = [[3.0, 0.0], [3.0, -0.45], [1.9, -0.45]];
  const lateral = [[1.95, -0.45], [1.78, -0.35], [-5.6, -0.35]];
  const pipeClip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 20);
  const pipeMeshes = [];
  const pipeFace = (P, w, mat, z) => { const m = flat(ribbon(P, w), mat, z); m.material = m.material.clone(); m.material.clippingPlanes = [pipeClip]; pipeMeshes.push(m); return m; };
  pipeFace(supply, 0.13, copper, 0.004); pipeFace(main, 0.13, pvc, 0.004); pipeFace(lateral, 0.12, pvc, 0.004);
  const wet = [pipeFace(supply, 0.07, waterMat, 0.0045), pipeFace(main, 0.07, waterMat, 0.0045), pipeFace(lateral, 0.065, waterMat, 0.0045)];
  const loop = makePipe(ctx, [[3.4, -0.02, 0], [3.4, 0.56, 0], [3.0, 0.56, 0], [3.0, -0.02, 0]], { r: 0.04, color: '#c8794a', opacity: 1 });
  const brass = lib.std({ color: '#c9a646', metalness: 0.6, roughness: 0.35 });
  const preventer = new THREE.Group(); scene.add(preventer);
  slab(3.06, 3.34, 0.48, 0.66, 0.08, -0.08, brass, preventer);
  for (const [x, c] of [[3.36, '#2f6bd1'], [3.04, '#d13b2f']]) { const h = slab(x - 0.03, x + 0.03, 0.62, 0.66, 0.12, -0.02, lib.std({ color: c }), preventer); h.rotation.y = 0.2; }
  slab(3.16, 3.2, 0.66, 0.74, 0.03, -0.01, brass, preventer); slab(3.24, 3.28, 0.66, 0.74, 0.03, -0.01, brass, preventer);
  const blockX = new THREE.Group(); blockX.position.set(3.2, 0.92, 0.2); scene.add(blockX);
  for (const a of [0.785, -0.785]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.05), basic({ color: '#e53935', depthTest: false })); m.rotation.z = a; m.renderOrder = 6; blockX.add(m); }
  // the valve box
  const vbox = new THREE.Group(); scene.add(vbox);
  flat(rect(1.78, -0.78, 2.84, 0), basic({ color: '#2d2418' }), 0.002, vbox);
  flat(rect(1.78, -0.78, 2.84, -0.7), basic({ color: '#5d5148' }), 0.0025, vbox);
  for (const x of [1.78, 2.8]) flat(rect(x, -0.78, x + 0.04, 0), basic({ color: '#2f7d3a' }), 0.003, vbox);
  const lid = slab(1.76, 2.86, -0.01, 0.03, 0, -0.9, lib.std({ color: '#2f7d3a' }), vbox, false);
  const valveX = [2.62, 2.32, 2.02];
  const valves = valveX.map(x => {
    const g = new THREE.Group(); scene.add(g);
    flat(rect(x - 0.09, -0.53, x + 0.09, -0.39), basic({ color: '#1f4d2a' }), 0.006, g);
    flat(rect(x - 0.03, -0.39, x + 0.03, -0.27), basic({ color: '#151515' }), 0.006, g);
    flat(rect(x - 0.008, -0.27, x + 0.008, -0.12), basic({ color: '#d9a020' }), 0.006, g);
    return g;
  });
  const wirePath = [[HX - 0.04, 0.0], [3.6, -0.12], [2.62, -0.12]];
  const wire = flat(ribbon(wirePath, 0.018), basic({ color: '#d9a020' }), 0.005);
  // zone B and C pipes leave the box going back into the lawn
  slab(2.27, 2.37, -0.5, -0.4, -0.9, -4.0, lib.std({ color: '#f3f3ef' }), scene, false);

  // ---------------- heads ----------------
  const headX = [-4.6, -2.6, -0.6, 1.2], zoneZ = [-0.07, -4.0, -7.4];
  const heads = [];
  zoneZ.forEach((z, zi) => headX.forEach(x => heads.push({ x, z, zi })));
  const capI = instanced(ctx, new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16), lib.std({ color: '#1d1d1d' }), heads.length);
  const riserI = instanced(ctx, new THREE.CylinderGeometry(0.035, 0.035, 1, 12).translate(0, 0.5, 0), lib.std({ color: '#f2f2f2' }), heads.length);
  const fixedI = instanced(ctx, new THREE.CylinderGeometry(0.05, 0.05, 1, 12).translate(0, 0.5, 0), lib.std({ color: '#3a3a3a' }), heads.length);
  // zone A heads in the section: body, riser
  const bodies = headX.map(x => flat(rect(x - 0.07, -0.33, x + 0.07, -0.02), basic({ color: '#2a2a2a' }), 0.0048));
  const risers = headX.map(x => flat(rect(x - 0.028, 0, x + 0.028, 0.3), basic({ color: '#f2f2f2' }), 0.0052));
  const stems = headX.map(x => flat(rect(x - 0.02, -0.35, x + 0.02, -0.32), pvc, 0.0049));
  const SPR = 26;
  const sprayI = instanced(ctx, new THREE.SphereGeometry(0.042, 6, 5), basic({ color: '#cfeeff' }), heads.length * SPR);
  const zoneCol = ['#3ad1ff', '#ffd23f', '#ff7a59'];
  const tints = zoneZ.map((z, zi) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.2).rotateX(-Math.PI / 2), basic({ color: zoneCol[zi], transparent: true, opacity: 0, depthWrite: false })), false, false); m.position.set(-1.6, 0.006, [-1.55, -4.4, -7.6][zi]); return m; });
  const zoneLabels = zoneZ.map(() => makeLabel(ctx, { height: 0.38 }));

  // ---------------- controller, rain sensor, compressor ----------------
  const ctrl = new THREE.Group(); scene.add(ctrl);
  slab(HX - 0.08, HX, 1.2, 1.75, -0.12, -0.56, lib.std({ color: '#d7d9db' }), ctrl);
  const screen = slab(HX - 0.085, HX - 0.075, 1.48, 1.66, -0.2, -0.48, basic({ color: '#2b3a2f' }), ctrl, false);
  slab(HX - 0.03, HX - 0.01, 0.0, 1.2, -0.3, -0.33, lib.std({ color: '#d9a020' }), ctrl, false);
  const screenLabel = makeLabel(ctx, { height: 0.34, color: '#9fffb0', bg: 'rgba(20,40,26,0.92)' });
  screenLabel.sprite.position.set(3.2, 2.35, 0.2);
  const sensor = new THREE.Group(); scene.add(sensor);
  slab(HX - 0.3, HX, 2.95, 3.0, -0.3, -0.5, lib.std({ color: '#8d9399' }), sensor);
  const sensorCup = slab(HX - 0.28, HX - 0.08, 3.0, 3.14, -0.32, -0.48, lib.std({ color: '#c9ced3' }), sensor);
  const sensorWater = slab(HX - 0.27, HX - 0.09, 3.0, 3.13, -0.33, -0.47, basic({ color: '#4fa6e6' }), sensor, false);
  const compressor = new THREE.Group(); scene.add(compressor);
  slab(0.9, 1.6, 0, 0.45, 0.9, 0.4, lib.std({ color: '#d63c2e' }), compressor);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 16).rotateZ(Math.PI / 2), lib.std({ color: '#d63c2e' })); tank.position.set(1.25, 0.25, 0.65); compressor.add(tank);
  const airHose = makePipe(ctx, [[1.6, 0.15, 0.65], [2.0, 0.02, 0.4], [2.3, 0.02, 0.05]], { r: 0.025, color: '#2b2b2b', opacity: 1 });

  // ---------------- hook props: hose, mower ----------------
  const hose = makePipe(ctx, [[HX - 0.05, 0.45, -1.0], [HX - 0.4, 0.04, -0.9], [2.0, 0.04, 0.2], [0.0, 0.04, 0.6], [-1.2, 0.35, 0.6]], { r: 0.03, color: '#3c9a3c', opacity: 1 });
  const hoseI = instanced(ctx, new THREE.SphereGeometry(0.035, 6, 5), basic({ color: '#bfe6ff' }), 24);
  const mower = new THREE.Group(); scene.add(mower);
  slab(-0.32, 0.32, 0.12, 0.34, 0.24, -0.24, lib.std({ color: '#d23b2a' }), mower);
  slab(-0.12, 0.12, 0.34, 0.46, 0.1, -0.1, lib.std({ color: '#222' }), mower);
  for (const [x, z] of [[-0.24, 0.22], [0.24, 0.22], [-0.24, -0.22], [0.24, -0.22]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14).rotateX(Math.PI / 2), lib.std({ color: '#1a1a1a' })); w.position.set(x, 0.1, z); mower.add(w); }
  slab(0.3, 0.34, 0.3, 0.95, 0.2, -0.2, lib.std({ color: '#9aa1a8' }), mower);
  const shards = instanced(ctx, new THREE.BoxGeometry(0.05, 0.08, 0.05), lib.std({ color: '#3a3a3a' }), 12);

  // ---------------- water, rain, air ----------------
  const flowI = instanced(ctx, new THREE.CircleGeometry(0.022, 8), basic({ color: '#bfe6ff' }), 30);
  const dirtyI = instanced(ctx, new THREE.CircleGeometry(0.026, 8), basic({ color: '#8a6438' }), 22);
  const signalI = instanced(ctx, new THREE.SphereGeometry(0.03, 8, 6), basic({ color: '#ffe14d' }), 8);
  const airI = instanced(ctx, new THREE.ConeGeometry(0.05, 0.14, 8).rotateZ(Math.PI / 2), basic({ color: '#ffffff', depthTest: false }), 20);
  const mistI = instanced(ctx, new THREE.SphereGeometry(0.05, 8, 6), basic({ color: '#e8f6ff', transparent: true, opacity: 0.8 }), 24);
  const rainI = instanced(ctx, new THREE.BoxGeometry(0.012, 0.28, 0.012), basic({ color: '#d9efff', transparent: true, opacity: 0.7 }), 140);
  const rain = Array.from({ length: 140 }, () => ({ x: -5 + R() * 9, z: -6 + R() * 6.8, o: R() }));
  const frost = flat(rect(-14, -0.55, HX, -0.08), basic({ color: '#b6e3ff', transparent: true, opacity: 0, depthWrite: false }), 0.0015);
  const snowLawn = add(new THREE.Mesh(new THREE.PlaneGeometry(HX + 14, 44).rotateX(-Math.PI / 2), basic({ color: '#f4f8fb', transparent: true, opacity: 0, depthWrite: false })), false, false);
  snowLawn.position.set((HX - 14) / 2, 0.008, -21);
  const pressLabel = makeLabel(ctx, { height: 0.34 });
  pressLabel.sprite.position.set(3.2, 1.2, 0.3);

  const duck = makeDuck(ctx);

  // ---------------- camera ----------------
  const OV = { pos: [-1.2, 9.5, 8.5], look: [-0.9, 0.0, -4.4] };
  ctx.shots([
    { at: 0, offset: 0, pos: [-0.2, 3.4, 7.2], look: [-0.9, 0.2, -2.6], push: 0.05 },
    { at: 'pipe', pos: [2.9, 0.9, 5.4], look: [2.9, -0.35, -0.2] },
    { at: 'pipe', offset: 2.6, pos: [0.4, 0.8, 5.0], look: [0.3, -0.3, -0.2] },
    { at: 'backflow', pos: [3.1, 1.0, 5.6], look: [3.1, -0.1, -0.2] },
    { at: 'heads', pos: [-1.8, 2.2, 5.6], look: [-1.5, 0.1, -0.8] },
    { at: 'popup', pos: [-0.6, 0.65, 3.4], look: [-0.6, -0.02, -0.3] },
    { at: 'zones', ...OV },
    { at: 'valves', pos: [2.3, 0.7, 3.6], look: [2.3, -0.4, -0.2] },
    { at: 'valves', offset: 1.6, ...OV },
    { at: 'controller', pos: [2.4, 2.0, 3.4], look: [3.4, 1.1, -0.4] },
    { at: 'controller', offset: 2.2, ...OV },
    { at: 'rain', pos: [1.6, 3.2, 5.6], look: [3.0, 1.9, -0.6] },
    { at: 'winter', pos: [-0.6, 0.55, 3.6], look: [-0.6, -0.25, -0.3] },
    { at: 'end', pos: [-1.2, 5.4, 9.8], look: [-0.8, 0.3, -4.0], push: 0.06 },
  ]);

  return t => {
    ctx.shake = 0;
    // ---- which zones run, how high the heads pop and how far they throw
    const T = id => tl.start(id);
    const zoneState = zi => {
      let on = 0, reach = 1;
      if (tl.on('popup') && !tl.on('zones') && zi === 0) on = tl.p('popup', 0.35, 0.45) * (1 - tl.p('popup', 0.75, 0.85));
      if (tl.on('zones') && !tl.on('valves')) { on = tl.p('zones', 0.1, 0.2) * (1 - tl.p('zones', 0.85, 1)); reach = 0.25; }
      const cyc = [0.3, 0.55, 0.8];
      if (tl.on('controller') && !tl.on('early')) { const s = cyc[zi]; on = tl.p('controller', s, s + 0.04) * (1 - (zi < 2 ? tl.p('controller', cyc[zi + 1], cyc[zi + 1] + 0.04) : 0)); }
      if (tl.on('early') && !tl.on('sensor')) { const k = ((t - T('early')) / 2.4) % 3; on = Math.floor(k) === zi ? 1 : 0; if (zi === 2 && !tl.on('rain')) on = Math.max(on, 1 - tl.p('early', 0.0, 0.05)); }
      if (tl.on('sensor') && !tl.on('winter')) on = (zi === ((Math.floor((T('sensor') - T('early')) / 2.4)) % 3) ? 1 : 0) * (1 - tl.p('sensor', 0.45, 0.6));
      if (tl.on('end')) { const k = ((t - T('end')) / 1.8) % 3; on = zi === 0 ? tl.p('end', 0.05, 0.12) : (Math.floor(k) === zi ? tl.p('end', 0.3, 0.35) : 0); }
      return { on, reach };
    };
    const zs = [0, 1, 2].map(zoneState);
    const anyOn = Math.max(...zs.map(z => z.on));

    // ---- hook: the duck with a hose, dry patches everywhere
    const hookK = 1 - tl.p('pipe', 0.0, 0.15);
    patches.forEach(p => { p.material.opacity = 0.7 * hookK * tl.p('hook', 0.1, 0.4); p.visible = p.material.opacity > 0.01; });
    hose.grow(hookK > 0.02 ? 1 : 0);
    for (let i = 0; i < 24; i++) {
      if (hookK < 0.05) { hoseI.hide(i); continue; }
      const q = (t * 1.2 + i / 24) % 1, a = Math.sin(t * 1.3) * 0.6;
      hoseI.set(i, -1.3 - Math.cos(a) * 1.4 * q, 0.35 + 0.6 * q - 0.9 * q * q, 0.6 - Math.sin(a) * 1.4 * q, hookK);
    }
    hoseI.done();

    // ---- pipes dug in from the house; water fills them
    const dig = tl.p('pipe', 0.1, 0.75);
    pipeClip.constant = -lerp(HX + 0.1, -5.7, dig);
    loop.grow(tl.p('pipe', 0.15, 0.3));
    const full = tl.p('pipe', 0.75, 0.9) * (1 - tl.p('winter', 0.3, 0.7)) + tl.p('end', 0.0, 0.05);
    wet.forEach(m => { m.visible = full > 0.5; });
    vbox.visible = tl.p('pipe', 0.45, 0.5) > 0;
    // ---- backflow: pressure drops, dirty water creeps back; the preventer stops it
    const back = tl.p('backflow', 0.25, 0.4) * (1 - tl.p('preventer', 0.6, 0.8));
    const pvK = easeOutBack(tl.lin('preventer', 0.05, 0.25));
    preventer.visible = pvK > 0; preventer.scale.setScalar(Math.max(0.001, pvK));
    pressLabel.set(tl.on('backflow') && !tl.on('preventer') && tl.p('backflow', 0.1, 0.15) > 0 ? 'pressure drops' : null);
    const backPath = [...lateral].reverse().concat([[1.9, -0.45], [3.0, -0.45], [3.0, 0.56], [3.4, 0.56], [3.4, -0.9], [HX, -0.9]]);
    const stop = tl.on('preventer') && pvK > 0.9;
    for (let i = 0; i < 22; i++) {
      if (back < 0.05) { dirtyI.hide(i); continue; }
      let q = (t * 0.12 + i / 22) % 1;
      if (stop) q = Math.min(q, 0.585 + 0.01 * Math.sin(t * 9 + i));
      const [x, y] = along(backPath, q);
      dirtyI.set(i, x, y, 0.01, back);
    }
    dirtyI.done();
    blockX.visible = stop && back > 0.05;
    // ---- flow dots: out of the house to whichever zone is on
    const outFlow = Math.max(tl.p('preventer', 0.6, 0.7) * (1 - tl.p('heads', 0.0, 0.1)), anyOn);
    const outPath = [[HX, -0.9], [3.4, -0.9], [3.4, 0.56], [3.0, 0.56], [3.0, -0.45], ...lateral.slice(0)];
    for (let i = 0; i < 30; i++) {
      if (outFlow < 0.05) { flowI.hide(i); continue; }
      const q = (t * 0.18 + i / 30) % 1, [x, y] = along(outPath, q);
      flowI.set(i, x, y, 0.012, outFlow);
    }
    flowI.done();

    // ---- heads: tall fixed ones get mowed; pop-ups replace them
    const fixedK = easeOutBack(tl.lin('heads', 0.05, 0.25)) * (1 - tl.p('popup', 0.0, 0.1));
    const mowX = lerp(-6, 2.6, tl.lin('heads', 0.35, 0.95));
    const popIn = easeOutBack(tl.lin('popup', 0.05, 0.25));
    let si = 0;
    heads.forEach((h, i) => {
      const crushed = h.zi === 0 && tl.on('heads') && mowX > h.x;
      const st = zs[h.zi];
      const pop = popIn > 0 ? st.on : 0;
      if (fixedK > 0.01 && !crushed) fixedI.set(i, h.x, 0, h.z, 1, 0, 0, 0, 0.28 * fixedK, 1); else fixedI.hide(i);
      if (popIn > 0) { capI.set(i, h.x, 0.015 + 0.3 * pop, h.z, Math.max(0.001, popIn)); if (pop > 0.02) riserI.set(i, h.x, 0, h.z, 1, 0, 0, 0, 0.3 * pop, 1); else riserI.hide(i); }
      else { capI.hide(i); riserI.hide(i); }
      for (let d = 0; d < SPR; d++, si++) {
        const spray = pop * clamp01((pop - 0.6) / 0.4) * (h.zi === 0 && !tl.on('controller') ? 1 : 1);
        if (spray < 0.05) { sprayI.hide(si); continue; }
        const q = (t * 0.9 + d * 0.37 + i * 0.11) % 1, a = d / SPR * 6.283 + t * 0.6, Rr = 1.0 * st.reach;
        sprayI.set(si, h.x + Math.cos(a) * Rr * q, 0.32 + 0.55 * st.reach * Math.sin(Math.PI * q) - 0.3 * q, h.z + Math.sin(a) * Rr * q, spray);
      }
    });
    fixedI.done(); capI.done(); riserI.done(); sprayI.done();
    headX.forEach((x, k) => {
      const show = popIn > 0 || fixedK > 0.01; bodies[k].visible = stems[k].visible = show && dig > 0.95;
      const p = popIn > 0 ? zs[0].on : 0; risers[k].visible = show && dig > 0.95 && !(tl.on('heads') && !tl.on('popup') && mowX > x); risers[k].position.y = -0.31 + 0.3 * p + (popIn > 0 ? 0 : 0.29);
    });
    for (let i = 0; i < 12; i++) {
      const hx = headX[1 + (i % 2)], hit = tl.on('heads') && mowX > hx && !tl.on('popup'), k = clamp01((mowX - hx) / 1.2);
      if (!hit || k >= 1) { shards.hide(i); continue; }
      shards.set(i, hx - 0.3 * k * Math.cos(i), 0.1 + 0.6 * k - 0.9 * k * k + 0.1, -0.07 + 0.3 * k * Math.sin(i * 2), 1, i, i * 2, k * 6);
    }
    shards.done();
    mower.visible = tl.on('heads') && !tl.on('popup') && mowX > -5.9 && mowX < 2.5;
    mower.position.set(mowX, 0, -0.15);

    // ---- zones and valves, the controller and its signal
    const vK = tl.p('valves', 0.1, 0.4);
    valves.forEach((v, i) => { const k = easeOutBack(clamp01((tl.lin('valves', 0.05, 0.45) * 3 - i))); v.visible = k > 0; v.scale.setScalar(Math.max(0.001, k)); });
    const tintK = tl.p('valves', 0.5, 0.7) * (1 - tl.p('rain', 0.0, 0.3)) + tl.p('end', 0.4, 0.6) * 0;
    tints.forEach((m, zi) => { m.material.opacity = (0.12 + 0.2 * zs[zi].on) * tintK; m.visible = tintK > 0.01; });
    zoneLabels.forEach((l, zi) => { l.sprite.position.set(-4.9, 0.5, [-1.0, -4.0, -7.2][zi]); l.set(tintK > 0.5 ? `ZONE ${zi + 1}` : null); });
    wire.visible = vK > 0.5;
    const cK = easeOutBack(tl.lin('controller', 0.02, 0.15));
    ctrl.visible = cK > 0; ctrl.scale.setScalar(Math.max(0.001, cK));
    const active = zs.findIndex(z => z.on > 0.5);
    let scr = null;
    if (tl.on('controller') && !tl.on('early')) scr = active >= 0 ? `ZONE ${active + 1}` : (cK > 0.9 ? 'READY' : null);
    if (tl.on('early') && !tl.on('rain')) scr = '5:00 AM';
    if (tl.on('rain') && !tl.on('sensor')) scr = active >= 0 ? `ZONE ${active + 1}` : null;
    if (tl.on('sensor') && !tl.on('winter')) scr = tl.p('sensor', 0.4, 0.45) > 0 ? 'RAIN: SKIP' : `ZONE ${Math.max(active, 0) + 1}`;
    if (tl.on('winter') && !tl.on('end')) scr = 'OFF';
    screenLabel.set(scr);
    screen.material.color.copy(mixColor('#2b3a2f', '#3ddc6a', scr ? 0.6 : 0));
    const sig = tl.p('controller', 0.15, 0.25) * (1 - tl.p('controller', 0.95, 1.0));
    const sigPath = [[HX - 0.02, 1.2], [HX - 0.02, 0.0], ...wirePath.slice(1)];
    for (let i = 0; i < 8; i++) {
      if (sig < 0.05) { signalI.hide(i); continue; }
      const q = (t * 0.6 + i / 8) % 1, [x, y] = along(sigPath, q);
      signalI.set(i, x, y, y > 0 ? -0.3 : 0.012, sig);
    }
    signalI.done();
    // ---- dawn, rain, the rain sensor
    ctx.setNight(0.3 * tl.p('early', 0.0, 0.2) * (1 - tl.p('rain', 0.0, 0.3)) + 0.15 * tl.p('winter', 0.0, 0.2) * (1 - tl.p('end', 0, 0.2)));
    const rainK = tl.p('rain', 0.0, 0.15) * (1 - tl.p('winter', 0.0, 0.2));
    rain.forEach((r, i) => { if (rainK < 0.02) return rainI.hide(i); rainI.set(i, r.x, 6.5 - ((t * 9 + r.o * 20) % 6.5), r.z, rainK); });
    rainI.done();
    const sK = easeOutBack(tl.lin('sensor', 0.02, 0.2));
    sensor.visible = sK > 0; sensor.scale.setScalar(Math.max(0.001, sK));
    sensorWater.scale.y = Math.max(0.001, tl.p('sensor', 0.15, 0.4)); sensorWater.position.y = 3.0 + 0.065 * sensorWater.scale.y;

    // ---- winter: frost in the ground, compressed air pushes the water out
    const winK = tl.p('winter', 0.0, 0.25) * (1 - tl.p('end', 0.0, 0.2));
    frost.material.opacity = 0.4 * winK; frost.visible = winK > 0.01;
    snowLawn.material.opacity = 0.55 * winK; snowLawn.visible = winK > 0.01;
    const compK = easeOutBack(tl.lin('winter', 0.1, 0.25)) * (1 - tl.p('end', 0.0, 0.1));
    compressor.visible = compK > 0; compressor.scale.setScalar(Math.max(0.001, compK));
    airHose.grow(compK > 0.5 ? 1 : 0);
    const blow = tl.p('winter', 0.25, 0.35) * (1 - tl.p('winter', 0.8, 0.95));
    for (let i = 0; i < 20; i++) {
      if (blow < 0.05) { airI.hide(i); continue; }
      const q = (t * 0.25 + i / 20) % 1, [x, y] = along([[2.0, -0.45], ...lateral.slice(1)], q);
      airI.set(i, x, y, 0.014, blow, 0, 0, Math.PI);
    }
    airI.done();
    for (let i = 0; i < 24; i++) {
      if (blow < 0.05) { mistI.hide(i); continue; }
      const h = headX[i % 4], q = (t * 0.9 + i / 24) % 1;
      mistI.set(i, h + 0.15 * Math.sin(i * 3.1) * q, 0.3 + 0.9 * q, -0.07 + 0.15 * Math.cos(i * 2.3) * q, blow * (1 - q) * 1.5);
    }
    mistI.done();
    if (blow > 0.05) heads.forEach((h, i) => { if (h.zi === 0 && popIn > 0) capI.set(i, h.x, 0.015 + 0.3 * blow, h.z, 1); });
    capI.done();

    // ---- the duck
    const dk = duck.group;
    duck.tint('#ffd21f', 0); dk.visible = true; dk.scale.setScalar(0.5);
    if (t < T('pipe') + 0.4) { dk.position.set(-1.0, 0, 0.6); dk.rotation.set(0, Math.PI + Math.sin(t * 1.3) * 0.6, 0.03 * Math.sin(t * 7)); }
    else if (tl.on('heads') && !tl.on('popup')) {
      dk.visible = mower.visible; dk.position.set(mowX + 0.05, 0.44, -0.15); dk.rotation.set(0, Math.PI, 0.05 * Math.sin(t * 20));
    } else if (t < T('end')) {
      dk.position.set(-3.6, 0, 1.0); dk.rotation.set(0, 0.3, 0.03 * Math.sin(t * 3));
      duck.tint('#6fa8ff', 0.4 * rainK); duck.tint('#ffffff', 0.25 * winK);
    } else {
      const k = tl.p('end', 0.05, 0.2), hop = Math.abs(Math.sin(t * 5)) * 0.15;
      dk.position.set(lerp(-3.6, -1.0, k), hop * k, lerp(1.0, 0.25, k)); dk.rotation.set(0, -0.4, 0);
      duck.tint('#9fdcff', 0.3 * k);
    }
  };
}
