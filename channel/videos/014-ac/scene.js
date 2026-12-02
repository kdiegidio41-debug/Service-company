// 014 - How air conditioning moves heat outside. A house cut open at z = 0: the indoor air handler
// (filter, blower, evaporator coil, drain pan) on the left, the refrigerant lines through the wall,
// and the outdoor unit (compressor, condenser coil, fan) on the right. Refrigerant dots are colored by
// temperature as they go round the loop.
import {
  THREE, lerp, clamp01, rng, easeOutBack, mixColor, makeDuck, makeLabel, instanced, shapeOf,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1414);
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

  // ---------------- house and yard ----------------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(220, 100), basic({ map: lib.tex.skyDay, fog: false, depthWrite: false }));
  sky.position.set(0, 22, -70); scene.add(sky);
  const grassTex = lib.tex.grass.clone(); grassTex.repeat.set(1 / 4, 1 / 4); grassTex.needsUpdate = true;
  add(new THREE.Mesh(new THREE.PlaneGeometry(14, 40).rotateX(-Math.PI / 2), lib.std({ map: grassTex })), false, true).position.set(7.5, 0, -18);
  flat(rect(-7, -1.6, 14, 0), lib.soil(), 0);
  const floorMat = lib.std({ map: lib.tex.planks.clone(), color: '#c89a6a' });
  slab(-6, 0.5, 0, 0.1, 0, -3.2, floorMat);
  slab(-6, 0.3, 0.1, 3.2, -3.0, -3.2, lib.std({ color: '#e7dcc8' }));
  slab(-6, 0.5, 3.2, 3.32, 0, -3.2, lib.std({ color: '#f3efe8' }));
  slab(-6.3, 0.9, 3.32, 3.55, 0.3, -3.5, lib.std({ map: lib.tex.shingles.clone() }));
  slab(0.3, 0.5, 0.1, 3.2, 0, -3.2, lib.std({ map: lib.tex.siding }));
  flat(rect(0.3, 0.1, 0.5, 3.2), basic({ color: '#f2a7b8' }), 0.001);
  flat(rect(0.3, 0.1, 0.33, 3.2), basic({ color: '#f4f1ea' }), 0.0012);
  flat(rect(0.47, 0.1, 0.5, 3.2), basic({ color: '#d8ccb6' }), 0.0012);
  flat(rect(-6, 3.2, 0.5, 3.32), basic({ color: '#d9cfbf' }), 0.001);
  flat(rect(-6.3, 3.32, 0.9, 3.55), basic({ color: '#7a4a32' }), 0.001);
  flat(rect(-6, 0, 0.5, 0.1), basic({ color: '#9b7350' }), 0.001);
  const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6).rotateX(-Math.PI / 2), lib.std({ color: '#4a7f6a' })), false, true); rug.position.set(-2.4, 0.105, -1.4);
  const sofaMat = lib.std({ color: '#b5563d' });
  slab(-3.1, -1.65, 0.1, 0.55, -1.9, -2.7, sofaMat); slab(-3.1, -1.65, 0.1, 1.15, -2.55, -2.9, sofaMat);
  slab(-1.9, -1.0, 1.4, 2.2, -2.99, -3.0, lib.mat.trim); slab(-1.84, -1.06, 1.46, 2.14, -2.985, -2.99, lib.std({ color: '#6aa0c8' }));

  // ---------------- the indoor air handler, in section ----------------
  const UX0 = -1.45, UX1 = -0.2, UY1 = 2.4;
  const cab = lib.std({ color: '#d7d9db', roughness: 0.6 });
  slab(UX0, UX1, 0.1, UY1, -0.2, -1.1, cab);
  flat(rect(UX0, 0.1, UX1, UY1), basic({ color: '#2a2e33' }), 0.002);
  for (const x of [UX0, UX1 - 0.04]) flat(rect(x, 0.1, x + 0.04, UY1), basic({ color: '#b9bec4' }), 0.0025);
  flat(rect(UX0 - 0.03, 0.15, UX0 + 0.01, 0.9), basic({ color: '#9aa1a8' }), 0.003);
  const filter = flat(rect(UX0 + 0.05, 0.98, UX1 - 0.05, 1.06), basic({ color: '#f2f2ec' }), 0.0035);
  const filterDirt = flat(rect(UX0 + 0.05, 0.98, UX1 - 0.05, 1.06), basic({ color: '#6b5a48', transparent: true, opacity: 0 }), 0.0036);
  const blower = new THREE.Group(); blower.position.set(-0.82, 0.55, 0.004); scene.add(blower);
  blower.add(new THREE.Mesh(new THREE.RingGeometry(0.28, 0.32, 32), basic({ color: '#9aa1a8' })));
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.025), basic({ color: '#c3c8cd' })); const a = i / 12 * 6.283; b.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0); b.rotation.z = a + 0.5; blower.add(b); }
  const coilMat = basic({ color: '#c8794a' });
  const coil = new THREE.Group(); scene.add(coil);
  const legL = [[-1.3, 1.3], [-0.83, 2.15]], legR = [[-0.83, 2.15], [-0.36, 1.3]];
  flat(ribbon(legL, 0.1), coilMat, 0.004, coil); flat(ribbon(legR, 0.1), coilMat, 0.004, coil);
  for (let k = 0.08; k < 1; k += 0.09) for (const leg of [legL, legR]) { const [x, y] = along(leg, k); flat(rect(x - 0.06, y - 0.006, x + 0.06, y + 0.006), basic({ color: '#e0a070' }), 0.0045, coil); }
  const coilCold = flat(ribbon(legL, 0.12), basic({ color: '#7fd0ff', transparent: true, opacity: 0, depthWrite: false }), 0.0047, coil);
  const coilCold2 = flat(ribbon(legR, 0.12), coilCold.material, 0.0047, coil);
  const dustCoat = [flat(ribbon(legL, 0.13), basic({ color: '#7a6e62', transparent: true, opacity: 0, depthWrite: false }), 0.0048), flat(ribbon(legR, 0.13), basic({ color: '#7a6e62', transparent: true, opacity: 0, depthWrite: false }), 0.0048)];
  const pan = flat([[-1.4, 1.18], [-0.25, 1.18], [-0.25, 1.26], [-0.29, 1.26], [-0.29, 1.21], [-1.36, 1.21], [-1.36, 1.26], [-1.4, 1.26]], basic({ color: '#2f6bd1' }), 0.005);
  const drainLine = [[-0.27, 1.2], [0.6, 1.12], [0.7, 0.9]];
  const drain = flat(ribbon(drainLine, 0.05), basic({ color: '#f2f2ec' }), 0.005);
  const valve = slab(-0.36, -0.24, 1.08, 1.2, 0.06, -0.06, lib.std({ color: '#c9a646', metalness: 0.6, roughness: 0.3 }), scene, false);
  // supply duct and ceiling vent
  flat(rect(UX0, UY1, UX1, 3.2), basic({ color: '#b9bec4' }), 0.002);
  flat(rect(UX0 + 0.04, UY1, UX1 - 0.04, 3.16), basic({ color: '#3a3f45' }), 0.0022);
  flat(rect(-3.7, 2.85, UX0, 3.2), basic({ color: '#b9bec4' }), 0.002);
  flat(rect(-3.66, 2.89, UX0 + 0.04, 3.16), basic({ color: '#3a3f45' }), 0.0022);
  slab(-3.7, UX0, 2.85, 3.2, -0.2, -1.1, cab);
  slab(-3.3, -2.8, 2.82, 2.85, -0.3, -1.0, lib.std({ color: '#f2f2f2' }));
  // thermostat on the back wall
  const thermo = new THREE.Group(); scene.add(thermo);
  slab(-2.7, -2.3, 1.3, 1.62, -2.96, -3.0, lib.std({ color: '#f7f7f2' }), thermo);
  const thermoScreen = slab(-2.66, -2.34, 1.36, 1.56, -2.955, -2.962, basic({ color: '#2b3a2f' }), thermo, false);
  const thermoLabel = makeLabel(ctx, { height: 0.32, color: '#9fffb0', bg: 'rgba(20,40,26,0.92)' });
  thermoLabel.sprite.position.set(-2.5, 1.95, -2.7);

  // ---------------- refrigerant lines and the outdoor unit ----------------
  const OX0 = 1.25, OX1 = 2.65, OY1 = 1.45;
  slab(OX0 - 0.1, OX1 + 0.1, 0, 0.08, 0.1, -1.4, lib.mat.concrete);
  const outCab = lib.std({ color: '#c8ccd0', roughness: 0.5 });
  slab(OX0, OX1, 0.08, OY1, 0, -1.3, outCab);
  flat(rect(OX0, 0.08, OX1, OY1), basic({ color: '#2a2e33' }), 0.002);
  const finMat = basic({ color: '#9aa1a8' });
  for (const x of [OX0, OX1 - 0.1]) { flat(rect(x, 0.12, x + 0.1, OY1 - 0.08), basic({ color: '#c8794a' }), 0.003); for (let y = 0.16; y < OY1 - 0.1; y += 0.06) flat(rect(x, y, x + 0.1, y + 0.012), finMat, 0.0032); }
  const condGlow = [OX0, OX1 - 0.1].map(x => flat(rect(x, 0.12, x + 0.1, OY1 - 0.08), basic({ color: '#ff4a2a', transparent: true, opacity: 0, depthWrite: false }), 0.0034));
  const comp = new THREE.Group(); comp.position.set(1.95, 0.08, 0); scene.add(comp);
  flat([[-0.22, 0], [0.22, 0], [0.22, 0.42], [0.15, 0.55], [-0.15, 0.55], [-0.22, 0.42]], basic({ color: '#1d1f22' }), 0.004, comp);
  const compGlow = flat([[-0.22, 0], [0.22, 0], [0.22, 0.42], [0.15, 0.55], [-0.15, 0.55], [-0.22, 0.42]], basic({ color: '#ff3a1a', transparent: true, opacity: 0, depthWrite: false }), 0.0042, comp);
  const fan = new THREE.Group(); fan.position.set((OX0 + OX1) / 2, OY1 + 0.02, -0.65); scene.add(fan);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.16), lib.std({ color: '#2b2b2b' })); b.position.x = 0.28; const g = new THREE.Group(); g.rotation.y = i * 2.094; g.add(b); b.rotation.x = 0.3; fan.add(g); }
  slab(OX0, OX1, OY1, OY1 + 0.04, 0, -1.3, lib.std({ color: '#5b6066', transparent: true, opacity: 0.6 }), scene, false);
  const suction = [[-0.3, 1.35], [-0.18, 0.95], [OX0 + 0.25, 0.95], [1.95, 0.6]];
  const hotGas = [[1.95, 0.6], [2.6, 0.25], [2.6, 1.3], [1.3, 1.3], [1.3, 0.25]];
  const liquid = [[1.3, 0.25], [1.15, 0.78], [-0.1, 0.78], [-0.3, 1.14]];
  const evapPath = [[-0.3, 1.14], [-1.3, 1.3], [-0.83, 2.15], [-0.36, 1.3], [-0.3, 1.35]];
  const lineMat = basic({ color: '#c8794a' }), insul = basic({ color: '#1f1f1f' });
  const lines = [flat(ribbon(suction, 0.1), insul, 0.0038), flat(ribbon(liquid, 0.06), lineMat, 0.0038)];
  const linesClip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 10); lines.forEach(m => { m.material = m.material.clone(); m.material.clippingPlanes = [linesClip]; });
  const loop = [...evapPath, ...suction.slice(1), ...hotGas.slice(1), ...liquid.slice(1)];
  const L = pathLen(loop), sEvap = pathLen(evapPath), sSuc = sEvap + pathLen(suction), sHot = sSuc + pathLen(hotGas);
  const refI = instanced(ctx, new THREE.CircleGeometry(1, 12), basic({ color: '#ffffff' }), 44);
  const tmpC = new THREE.Color();
  const cold = new THREE.Color('#3aa8ff'), coolGas = new THREE.Color('#9fd8ff'), hot = new THREE.Color('#ff3a2a'), warm = new THREE.Color('#ffa94a');

  // ---------------- air, heat, water, dust ----------------
  const airI = instanced(ctx, new THREE.ConeGeometry(0.06, 0.17, 10), basic({ color: '#ffffff', depthTest: false }), 30);
  const heatI = instanced(ctx, new THREE.PlaneGeometry(0.3, 0.035), basic({ color: '#ff8a3a', transparent: true, opacity: 0.85 }), 20);
  const sun = new THREE.Group(); scene.add(sun);
  sun.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), basic({ color: '#ffe066', fog: false })));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lib.tex.glow, color: '#ffcf40', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.set(4, 4, 1); sun.add(halo);
  sun.position.set(4.5, 6.2, -6);
  const roomWarm = flat(rect(-6, 0.1, 0.3, 3.2), basic({ color: '#ff8a3a', transparent: true, opacity: 0, depthWrite: false }), 0.006);
  const roomCool = flat(rect(-6, 0.1, 0.3, 3.2), basic({ color: '#7fd0ff', transparent: true, opacity: 0, depthWrite: false }), 0.0061);
  const dropI = instanced(ctx, new THREE.CircleGeometry(0.022, 8), basic({ color: '#5fc6ff' }), 20);
  const dustI = instanced(ctx, new THREE.CircleGeometry(0.02, 6), basic({ color: '#6b5a48' }), 24);
  const trapped = makeLabel(ctx, { height: 0.3 });
  const duck = makeDuck(ctx);

  // ---------------- camera ----------------
  const WIDE = { pos: [-1.0, 2.2, 10.6], look: [-0.4, 1.5, -1.0] };
  const UNIT = { pos: [-0.8, 1.6, 4.4], look: [-0.8, 1.4, -0.3] };
  const OUT = { pos: [1.95, 1.3, 4.4], look: [1.95, 0.8, -0.3] };
  const LOOP = { pos: [0.65, 1.5, 9.0], look: [0.6, 1.1, -0.3] };
  ctx.shots([
    { at: 0, offset: 0, ...WIDE, push: 0.05 },
    { at: 'coil', ...UNIT },
    { at: 'pipe', ...LOOP },
    { at: 'compressor', ...OUT },
    { at: 'warm', ...LOOP },
    { at: 'water', pos: [-0.4, 1.5, 4.0], look: [-0.3, 1.2, -0.3] },
    { at: 'filter', pos: [-0.85, 1.0, 3.8], look: [-0.8, 0.8, -0.3] },
    { at: 'thermo', pos: [-2.3, 1.75, 0.9], look: [-2.5, 1.55, -3.0] },
    { at: 'end', ...WIDE, push: 0.06 },
  ]);


  return t => {
    // ---- how far the system is built, and whether it runs
    const coilK = tl.p('coil', 0.05, 0.3);
    coil.visible = coilK > 0.01; coil.scale.setScalar(Math.max(0.001, coilK)); coil.position.set(-0.83 * (1 - coilK), 1.7 * (1 - coilK), 0);
    const linesK = tl.p('pipe', 0.05, 0.5);
    lines.forEach(m => { m.visible = linesK > 0.01; });
    linesClip.normal.set(-1, 0, 0); linesClip.constant = lerp(-0.4, OX1 + 0.1, linesK);
    const compK = easeOutBack(tl.lin('compressor', 0.02, 0.2));
    comp.visible = compK > 0; comp.scale.setScalar(Math.max(0.001, compK));
    const valveK = easeOutBack(tl.lin('valve', 0.05, 0.25));
    valve.visible = valveK > 0; valve.scale.setScalar(Math.max(0.001, valveK));
    const loopOn = tl.on('loop') || (tl.on('valve') && tl.p('valve', 0.3, 0.35) > 0);
    const off = tl.p('thermo', 0.0, 0.1) * (1 - tl.p('thermo', 0.45, 0.55));
    const running = loopOn ? 1 - off : 0;
    // fan spins from the condenser beat
    const fanOn = Math.max(tl.p('condenser', 0.1, 0.25), running) * (1 - off * 0.9);
    fan.rotation.y = t * 9 * fanOn;
    blower.rotation.z = -t * 8 * Math.max(tl.p('coil', 0.2, 0.3), running);

    // ---- refrigerant dots: built up beat by beat, then the full loop
    let reach = 0;                                             // how much of the loop is filled (in path length)
    if (tl.on('coil')) reach = sEvap * tl.p('coil', 0.3, 0.6);
    if (tl.on('pipe')) reach = lerp(sEvap, sSuc, tl.p('pipe', 0.2, 0.8));
    if (tl.on('compressor')) reach = lerp(sSuc, sSuc + 0.75, tl.p('compressor', 0.2, 0.6));
    if (tl.on('condenser')) reach = lerp(sSuc + 0.75, sHot, tl.p('condenser', 0.15, 0.7));
    if (tl.on('warm')) reach = lerp(sHot, L - 0.25, tl.p('warm', 0.0, 0.9));
    if (loopOn) reach = L;
    for (let i = 0; i < 44; i++) {
      const speed = loopOn ? running : 0.6;
      let s = ((t * 0.5 * speed + i / 44 * L) % L + L) % L;
      if (!loopOn) s = (i / 44) * L + (t * 0.3) % (L / 44);
      if (s > reach || reach <= 0) { refI.hide(i); continue; }
      const [x, y] = along(loop, s / L);
      let c, r = 0.035;
      if (s < sEvap) c = tmpC.copy(cold).lerp(coolGas, s / sEvap);
      else if (s < sSuc) { c = tmpC.copy(coolGas); r = 0.028; }
      else if (s < sHot) { const k = (s - sSuc) / (sHot - sSuc); c = tmpC.copy(hot).lerp(warm, clamp01((k - 0.3) / 0.7)); r = k < 0.5 ? 0.028 : 0.038; }
      else c = tmpC.copy(warm).lerp(cold, clamp01((s - (L - 0.3)) / 0.3));
      refI.mesh.setColorAt(i, c);
      refI.set(i, x, y, 0.006, r);
    }
    refI.done(); if (refI.mesh.instanceColor) refI.mesh.instanceColor.needsUpdate = true;
    const coldK = Math.max(tl.p('coil', 0.4, 0.6) * (1 - tl.p('stuck', 0.3, 0.6)), running * 0.8);
    coilCold.material.opacity = 0.45 * coldK;
    const hotK = tl.p('compressor', 0.4, 0.7) * (1 - tl.p('condenser', 0.6, 1)) + 0.4 * running;
    compGlow.material.opacity = 0.5 * hotK;
    condGlow.forEach(m => { m.material.opacity = 0.35 * Math.max(tl.p('condenser', 0.2, 0.5) * (1 - tl.p('warm', 0, 0.5)), 0.6 * running); });
    trapped.sprite.position.set(-0.85, 2.55, 0.2);
    trapped.set(tl.on('stuck') && !tl.on('pipe') && tl.p('stuck', 0.2, 0.25) > 0 ? 'heat stuck' : null);

    // ---- air: room air in, cold air out; outdoor air through the coil and up
    const roomAir = Math.max(tl.p('coil', 0.3, 0.45) * (1 - tl.p('stuck', 0.5, 0.8)), running);
    for (let i = 0; i < 30; i++) {
      const q = (t * 0.35 + (i % 10) / 10) % 1, grp = Math.floor(i / 10);
      if (grp < 2 && roomAir < 0.05) { airI.hide(i); continue; }
      if (grp === 2 && fanOn < 0.05) { airI.hide(i); continue; }
      let x, y, rz, col;
      if (grp === 0) {                                  // warm room air into the return, up through the coil
        [x, y] = along([[-3.0, 0.5], [UX0 - 0.05, 0.5], [-0.82, 0.55], [-0.82, 1.6], [-0.82, 2.7]], q);
        rz = q < 0.38 ? -Math.PI / 2 : 0; col = q < 0.55 ? '#ff9a4a' : '#7fd0ff';
      } else if (grp === 1) {                           // cold air along the duct and out the vent
        [x, y] = along([[-0.82, 3.0], [-3.05, 3.0], [-3.05, 2.6], [-3.05, 1.4]], q);
        rz = q < 0.6 ? Math.PI / 2 : Math.PI; col = '#7fd0ff';
      } else {                                          // outdoor air in the coil sides and up out the fan
        const side = i % 2 ? 1 : -1;
        [x, y] = along([[1.95 + side * 1.1, 0.7], [1.95 + side * 0.5, 0.75], [1.95, 1.2], [1.95, 2.6]], q);
        rz = q < 0.4 ? side * Math.PI / 2 : 0; col = q < 0.35 ? '#9fd8ff' : '#ff6a3a';
      }
      airI.mesh.setColorAt(i, tmpC.set(col));
      airI.set(i, x, y, 0.02, grp === 2 ? fanOn : roomAir, 0, 0, rz);
    }
    airI.done(); if (airI.mesh.instanceColor) airI.mesh.instanceColor.needsUpdate = true;

    // ---- the hot day, and the room cooling down
    const sunK = 1 - tl.p('coil', 0.0, 0.3) * 0.6;
    halo.material.opacity = sunK;
    for (let i = 0; i < 20; i++) {
      const on = tl.p('hook', 0.15, 0.3) * (1 - tl.p('coil', 0.0, 0.3));
      if (on < 0.05) { heatI.hide(i); continue; }
      const q = (t * 0.6 + i / 20) % 1;
      const x = i % 2 ? lerp(3.8, 0.6, q) : -4.5 + (i % 7) * 0.7, y = i % 2 ? lerp(4.5, 1.8, q) : lerp(5.0, 3.3, q);
      heatI.set(i, x, y, 0.3, on * (1 - q * 0.4), 0, 0, i % 2 ? 0.7 : 1.57);
    }
    heatI.done();
    const warmRoom = tl.p('hook', 0.2, 0.7) * (1 - tl.p('loop', 0.0, 0.9)) + 0.5 * off * tl.p('thermo', 0.1, 0.3);
    roomWarm.material.opacity = 0.22 * warmRoom; roomWarm.visible = warmRoom > 0.01;
    const coolRoom = tl.p('loop', 0.2, 0.9) * (1 - 0.7 * off);
    roomCool.material.opacity = 0.12 * coolRoom; roomCool.visible = coolRoom > 0.01;

    // ---- condensation drips into the pan and out the drain line
    const wetK = tl.p('water', 0.2, 0.45) * (1 - off);
    const drainK = easeOutBack(tl.lin('drain', 0.05, 0.3));
    pan.visible = drainK > 0; drain.visible = tl.p('drain', 0.3, 0.45) > 0;
    for (let i = 0; i < 20; i++) {
      if (wetK < 0.05) { dropI.hide(i); continue; }
      const q = (t * 0.7 + i / 20) % 1;
      if (i < 12) {
        const leg = i % 2 ? legL : legR, [x, y] = along(leg, (i * 0.37) % 1);
        const fallTo = drainK > 0 ? 1.24 : 0.12;
        dropI.set(i, x + 0.07, lerp(y, fallTo, q * q), 0.0065, wetK);
      } else {
        if (!drain.visible) { dropI.hide(i); continue; }
        const [x, y] = along([...drainLine, [0.7, 0.05]], q);
        dropI.set(i, x, y, 0.0066, wetK);
      }
    }
    dropI.done();

    // ---- dust: clogs the coil, then the filter catches it
    const dustK = tl.p('filter', 0.0, 0.1) * (1 - tl.p('filter', 0.9, 1));
    const filterK = tl.p('filter', 0.4, 0.55);
    filter.visible = filterK > 0.01; filter.scale.x = Math.max(0.001, filterK); filter.position.x = (UX0 + UX1) / 2 * (1 - filterK);
    filterDirt.material.opacity = 0.7 * tl.p('filter', 0.6, 0.95); filterDirt.visible = filterK > 0.5;
    const clog = tl.p('filter', 0.1, 0.4) * (1 - tl.p('filter', 0.5, 0.7));
    dustCoat.forEach(m => { m.material.opacity = 0.75 * clog; m.visible = clog > 0.01; });
    for (let i = 0; i < 24; i++) {
      if (dustK < 0.05) { dustI.hide(i); continue; }
      const q = (t * 0.4 + i / 24) % 1, stop = filterK > 0.9 ? 0.55 : 1;
      const [x, y] = along([[-2.6, 0.45 + (i % 4) * 0.08], [UX0 - 0.05, 0.5], [-0.82 + (i % 5 - 2) * 0.1, 0.9], [-0.82 + (i % 5 - 2) * 0.12, 1.7]], Math.min(q, stop));
      dustI.set(i, x, y, 0.0068, dustK);
    }
    dustI.done();

    // ---- the thermostat
    const tK = easeOutBack(tl.lin('thermo', 0.02, 0.15));
    thermo.visible = tK > 0; thermo.scale.setScalar(Math.max(0.001, tK));
    let tempText = null;
    if (tl.on('thermo') && !tl.on('end')) tempText = tl.p('thermo', 0.7, 0.72) > 0 ? '72°' : tl.p('thermo', 0.45, 0.47) > 0 ? 'COOL ON' : '78°';
    if (tl.on('end')) tempText = '72°';
    thermoLabel.set(tempText);
    thermoScreen.material.color.copy(mixColor('#2b3a2f', '#3ddc6a', tempText ? 0.6 : 0));

    // ---- the duck: sweating in the heat, then cool on the sofa
    const dk = duck.group;
    duck.tint('#ffd21f', 0); dk.visible = true; dk.scale.setScalar(0.6);
    dk.position.set(-2.15, 0.55, -2.1); dk.rotation.set(0, -0.4, 0.05 * Math.sin(t * 10) * warmRoom);
    duck.tint('#ff6a4a', 0.5 * warmRoom);
    if (coolRoom > 0.3 && warmRoom < 0.2) duck.tint('#bfe6ff', 0.15 * coolRoom);
  };
}
