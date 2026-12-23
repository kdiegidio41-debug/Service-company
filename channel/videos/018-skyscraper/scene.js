// 018 - How a skyscraper is built. A 28-floor tower on a city block, cut open at z = 0. The left half shows
// the section (core, steel, floors, damper); the right half keeps its glass. Underground, the cut shows the
// piles running down to bedrock under the concrete mat. Tower x -3..3, z 0..-6, floors 0.8 tall.
import {
  THREE, lerp, clamp01, smooth, rng, easeOutBack, mixColor, makeDuck, makeLabel, makePipe, instanced, shapeOf,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1818);
  const basic = o => new THREE.MeshBasicMaterial(o);
  const N = 28, FH = 0.8, HT = N * FH, ZC = -3, ROCK = -6, MAT = 1.2, PD = -ROCK + 0.5;
  const plane = (w, h, mat, anchor) => {
    const g = new THREE.PlaneGeometry(w, h);
    if (anchor === 'top') g.translate(0, -h / 2, 0);
    if (anchor === 'bottom') g.translate(0, h / 2, 0);
    return new THREE.Mesh(g, mat);
  };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const scaleUV = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };

  // ---------------- city block: the yard's soil, rock and sky, with a grey plaza and no houses ----------------
  const before = scene.children.length;
  ctx.buildYard({ profile: [[-0.01, 0], [-0.01, -0.002], [0.01, -0.002], [0.01, 0]], depth: 0.01, rockTop: ROCK });
  scene.children.slice(before).forEach(o => { if (o.position.z < -10 && o.position.z > -100) o.visible = false; });
  ctx.camera.near = 2;      // finer depth, so thin layers far away don't flicker
  lib.mat.grass.map = null; lib.mat.grass.color.set('#b3b0a8'); lib.mat.grass.needsUpdate = true;
  lib.mat.grassDark.map = null; lib.mat.grassDark.color.set('#8f8c86'); lib.mat.grassDark.needsUpdate = true;
  scene.fog.near = 90; scene.fog.far = 240;

  // background towers, with windows that light up at night
  const winDay = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a7d93';
    for (let y = 10; y < h; y += 32) for (let x = 10; x < w; x += 32) g.fillRect(x, y, 18, 18);
  });
  const winNight = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#000000'; g.fillRect(0, 0, w, h); const r = rng(7);
    for (let y = 10; y < h; y += 32) for (let x = 10; x < w; x += 32) { g.fillStyle = r() < 0.6 ? '#ffd9a0' : '#1a1a1a'; g.fillRect(x, y, 18, 18); }
  });
  const cityMats = ['#c9cdd3', '#a9b6c4', '#d6cbb8'].map(c => lib.std({ color: c, map: winDay, emissive: '#ffcf8a', emissiveMap: winNight, emissiveIntensity: 0, roughness: 0.8 }));
  for (let i = 0; i < 16; i++) {
    const x = -44 + i * 5.9 + (R() - 0.5) * 2, w = 5 + R() * 4, h = 7 + R() * 20, d = 5 + R() * 4;
    if (Math.abs(x) < 7 && h > 16) continue;
    const b = new THREE.Mesh(scaleUV(new THREE.BoxGeometry(w, h, d), w / 4, h / 4), cityMats[i % 3]);
    b.position.set(x, h / 2, -38 - R() * 28); b.receiveShadow = true; scene.add(b);
  }

  // ---------------- the hook: a tower stacked on plain dirt, sinking and tipping ----------------
  const fail = new THREE.Group(); fail.position.set(0, 0, -3.2); scene.add(fail);
  const failBody = new THREE.Mesh(scaleUV(new THREE.BoxGeometry(5.6, 9.6, 5.6), 1.4, 2.4), lib.std({ color: '#8fc2e6', map: winDay }));
  failBody.position.y = 4.8; failBody.castShadow = true; fail.add(failBody);

  // ---------------- piles, drawn on the cut face, and the drill rig ----------------
  const PX = [-2.4, -1.2, 0, 1.2, 2.4];
  const piles = PX.map(x => {
    const m = plane(0.4, 1, basic({ color: '#3a2a1f' }), 'top'); m.position.set(x, 0, 0.004); scene.add(m);
    const bars = [-0.11, 0.11].map(dx => { const b = plane(0.04, 1, basic({ color: '#7a3d22' }), 'top'); b.position.set(x + dx, 0, 0.005); scene.add(b); return b; });
    return { m, bars };
  });
  const rig = new THREE.Group(); scene.add(rig);
  const rigMat = lib.std({ color: '#f2b51d' });
  const rigBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 0.9), rigMat); rigBase.position.set(0.75, 0.28, -0.7); rig.add(rigBase);
  const rigMast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), rigMat); rigMast.position.set(0, 1.8, -0.45); rig.add(rigMast);
  const auger = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), lib.std({ color: '#8b9096', metalness: 0.6 })); auger.position.set(0, 1.7, -0.3); rig.add(auger);
  rig.children.forEach(m => { m.castShadow = true; });

  // ---------------- the mat: a pit, then concrete filling it from the bottom ----------------
  const concCol = '#bdb8ae';
  const pit = plane(7, MAT, basic({ color: '#3a2a1f' }), 'bottom'); pit.position.set(0, -MAT, 0.0055); scene.add(pit);
  const mat = plane(7, MAT, basic({ color: '#aeaaa1' }), 'bottom'); mat.position.set(0, -MAT, 0.006); scene.add(mat);
  const matTop = new THREE.Mesh(new THREE.BoxGeometry(7, 0.05, 6.6), lib.std({ color: concCol })); matTop.position.set(0, 0.02, -3.2); matTop.receiveShadow = true; scene.add(matTop);

  // ---------------- the tower group (it sways in the wind) ----------------
  const T = new THREE.Group(); scene.add(T);
  const concMat = lib.std({ color: concCol, roughness: 0.85 });
  const coreG = new THREE.BoxGeometry(2, 1, 2.4); coreG.translate(0, 0.5, 0);
  const core = new THREE.Mesh(coreG, concMat); core.position.set(0, 0, ZC); core.castShadow = core.receiveShadow = true; T.add(core);
  const shaft = plane(0.8, 1, basic({ color: '#77736b' }), 'bottom'); shaft.position.set(0, 0, ZC + 1.202); T.add(shaft);
  const car = plane(0.78, 0.7, basic({ color: '#ffe066' })); car.position.set(0, 0.4, ZC + 1.206); T.add(car);
  const form = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 2.9), lib.std({ color: '#f08a24', roughness: 0.6 })); form.position.z = ZC; form.castShadow = true; T.add(form);
  const deckPlat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 3.8), lib.std({ color: '#6f6f6f' })); deckPlat.position.z = ZC; T.add(deckPlat);

  // steel frame
  const steelMat = lib.std({ color: '#c0532e', roughness: 0.55, metalness: 0.3 });
  const colG = new THREE.BoxGeometry(0.16, FH, 0.16); colG.translate(0, FH / 2, 0);
  const CX = [-2.85, -1.0, 1.0, 2.85], CZ = [-0.15, -5.85];
  const cols = instanced(ctx, colG, steelMat, N * 8); T.add(cols.mesh);
  const beamX = instanced(ctx, new THREE.BoxGeometry(5.86, 0.14, 0.14), steelMat, N * 2); T.add(beamX.mesh);
  const beamZ = instanced(ctx, new THREE.BoxGeometry(0.14, 0.14, 5.7), steelMat, N * 2); T.add(beamZ.mesh);

  // floors: wavy steel deck (its cut edge drawn as a zigzag), then a concrete slab on top
  const zigPts = [];
  for (let i = 0; i <= 40; i++) zigPts.push([-3 + i * 0.15, i % 2 ? 0 : -0.07]);
  for (let i = 40; i >= 0; i--) zigPts.push([-3 + i * 0.15, (i % 2 ? 0 : -0.07) - 0.03]);
  const decks = instanced(ctx, new THREE.BoxGeometry(6, 0.03, 6), lib.std({ color: '#b3bcc4', metalness: 0.4, roughness: 0.45 }), N); T.add(decks.mesh);
  const zig = instanced(ctx, new THREE.ShapeGeometry(shapeOf(zigPts)), basic({ color: '#5f6871' }), N); T.add(zig.mesh);
  const slabs = instanced(ctx, new THREE.BoxGeometry(6, 0.14, 6), lib.std({ color: '#c8c3b9', roughness: 0.9 }), N); T.add(slabs.mesh);
  const crown = i => i >= N - 4 && i <= N - 2;   // the top floors stay open: that's where the damper hangs

  // curtain wall: glass on the right half of the front, both sides and the back
  const glassTex = canvasTex(256, 96, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b8e2f8'); gr.addColorStop(1, '#5d9dcc');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#2c3a48'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.lineWidth = 4; for (const x of [w / 3, 2 * w / 3]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  });
  glassTex.wrapS = glassTex.wrapT = THREE.ClampToEdgeWrapping;
  const glassMat = lib.std({ map: glassTex, roughness: 0.18, metalness: 0.3, emissive: '#9cc8ff', emissiveIntensity: 0 });
  const backMat = lib.std({ color: '#7f98ad', map: glassTex, roughness: 0.3 });
  const gFront = instanced(ctx, new THREE.PlaneGeometry(2.72, FH - 0.04), glassMat, N); T.add(gFront.mesh);
  const gSide = instanced(ctx, new THREE.PlaneGeometry(6, FH - 0.04), glassMat, N); T.add(gSide.mesh);
  const gSideL = instanced(ctx, new THREE.PlaneGeometry(6, FH - 0.04), glassMat, N); T.add(gSideL.mesh);
  const gBack = instanced(ctx, new THREE.PlaneGeometry(6, FH - 0.04), backMat, N); T.add(gBack.mesh);
  const lightsMat = basic({ color: '#ffd28a', transparent: true, opacity: 0 });
  const lamps = instanced(ctx, new THREE.PlaneGeometry(2.6, FH * 0.5), lightsMat, N); T.add(lamps.mesh);

  // the damper: a heavy ball on cables, hanging from the roof in the open top floors
  const D = new THREE.Group(); D.position.set(-1.75, HT - 0.1, -1.05); T.add(D);
  const cableMat = lib.std({ color: '#3b3b3b', metalness: 0.6 });
  for (const dx of [-0.28, 0.28]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), cableMat); c.position.set(dx, -0.7, 0); D.add(c); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 18), lib.std({ color: '#d9a53a', metalness: 0.75, roughness: 0.3 }));
  ball.position.y = -1.95; ball.castShadow = true; D.add(ball);

  // ---------------- the tower crane, which climbs with the building ----------------
  const latTex = canvasTex(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#f2b51d'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8);
    g.lineWidth = 5; g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h / 2); g.lineTo(4, h - 4); g.stroke();
  });
  latTex.wrapS = latTex.wrapT = THREE.ClampToEdgeWrapping;
  const latMat = new THREE.MeshStandardMaterial({ map: latTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
  const C = new THREE.Group(); C.position.set(5.4, 0, -2.4); scene.add(C);
  const SEC = 2, NS = 15;
  const secs = Array.from({ length: NS }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, SEC, 0.7), latMat); m.position.y = SEC * i + SEC / 2; C.add(m); return m; });
  const yel = lib.std({ color: '#f2b51d', roughness: 0.5 });
  const top = new THREE.Group(); C.add(top);
  const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; top.add(o); return o; };
  part(new THREE.BoxGeometry(11.5, 0.42, 0.42), yel, -5.4, 0.45, 0);
  part(new THREE.BoxGeometry(3.6, 0.38, 0.5), yel, 1.9, 0.45, 0);
  part(new THREE.BoxGeometry(1.0, 1.1, 0.9), lib.std({ color: '#9b978f' }), 3.3, 0.0, 0);
  part(new THREE.BoxGeometry(0.85, 0.75, 0.8), lib.std({ color: '#eeeeee' }), -0.55, -0.1, 0.6);
  part(new THREE.BoxGeometry(0.3, 1.7, 0.3), yel, 0, 1.5, 0);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.3, 1.05), lib.std({ color: '#e0701e', transparent: true, opacity: 0.85 })); C.add(sleeve);
  const cableG = new THREE.CylinderGeometry(0.025, 0.025, 1, 6); cableG.translate(0, -0.5, 0);
  const cable = new THREE.Mesh(cableG, cableMat); C.add(cable);
  const hookBeam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.16), steelMat); hookBeam.castShadow = true; C.add(hookBeam);

  // ---------------- concrete pump: a truck and a pipe up the outside ----------------
  const truck = new THREE.Group(); truck.position.set(-7.2, 0, 0.9); scene.add(truck);
  const tb = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lib.std({ color: c })); m.position.set(x, y, z); m.castShadow = true; truck.add(m); };
  tb(2.6, 1.1, 1.2, '#e8e8e8', 0, 0.85, 0); tb(0.9, 0.9, 1.15, '#d9462f', -1.8, 0.75, 0);
  for (const x of [-1.6, 0.9]) for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), lib.std({ color: '#222' })); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); truck.add(w); }
  const pipe = makePipe(ctx, [[-5.9, 0.5, 0.9], [-3.45, 0.5, 0.9], [-3.45, HT + 0.5, 0.9]], { r: 0.12, color: '#d4d4d4', opacity: 1, dots: 34, dotColor: '#8a857c' });

  // ---------------- wind streaks ----------------
  const streaks = instanced(ctx, new THREE.BoxGeometry(1.9, 0.05, 0.05), basic({ color: '#5f87a8', transparent: true, opacity: 0.6 }), 24);

  // ---------------- duck and label ----------------
  const duck = makeDuck(ctx);
  const label = makeLabel(ctx, { height: 1.4 });

  // ---------------- camera ----------------
  ctx.shots([
    { at: 'hook', offset: 0, pos: [0, 7.5, 36], look: [0, 8.5, -3], fov: 38, blend: 0.01 },
    { at: 'piles', pos: [0, -2.4, 17.5], look: [0, -1.7, -1], fov: 38 },
    { at: 'raft', pos: [0, -1.0, 16], look: [0, -0.9, -1], fov: 38 },
    { at: 'core', pos: [0, 5.5, 27], look: [0, 6, -3], fov: 38 },
    { at: 'forms', pos: [0, 13.5, 43], look: [0, 13.5, -3], fov: 40 },
    { at: 'steel', pos: [4, 8, 31], look: [0.5, 8.5, -3], fov: 38 },
    { at: 'crane', pos: [7, 12, 32], look: [2.8, 12.5, -3], fov: 38 },
    { at: 'climb', pos: [6, 16, 47], look: [2, 16, -3], fov: 40 },
    { at: 'floors', pos: [-3, 11, 37], look: [-0.8, 11, -3], fov: 40 },
    { at: 'glass', pos: [8, 12, 43], look: [0.6, 12, -3], fov: 40 },
    { at: 'wind', pos: [2.5, 21.5, 24], look: [0, 21.8, -3], fov: 38 },
    { at: 'damper', pos: [-1.2, 20.8, 14], look: [-1.3, 21.2, -2], fov: 38 },
    { at: 'elevator', pos: [2.5, 12.5, 38], look: [0, 12.5, -3], fov: 40 },
    { at: 'end', pos: [8, 9, 52], look: [0, 15, -3], fov: 42, blend: 1.4 },
  ]);

  // core height: up the middle in the core beat, then in jumps as the forms climb
  const stepped = (k, n) => { if (k >= 1) return 1; const s = clamp01(k) * n, i = Math.min(n - 1, Math.floor(s)); return (i + smooth(0, 0.45, s - i)) / n; };
  const coreH = () => 6 * tl.p('core', 0.1, 0.85) + (HT + 1.2 - 6) * stepped(tl.lin('forms', 0.05, 0.92), 9);

  return t => {
    // hook
    const failOn = tl.t < tl.end('hook');
    fail.visible = failOn;
    fail.position.y = -2.4 * tl.p('hook', 0.35, 0.95);
    fail.rotation.z = -0.3 * tl.p('hook', 0.5, 1);

    // piles
    const drillK = tl.lin('piles', 0.04, 0.68), fillK = tl.p('piles', 0.62, 0.95);
    piles.forEach((pl, k) => {
      const d = smooth(0, 1, drillK * 5 - k);
      pl.m.visible = d > 0.001; pl.m.scale.y = Math.max(1e-3, d * PD);
      pl.m.material.color.copy(mixColor('#3a2a1f', '#a9a59c', fillK));
      pl.bars.forEach(b => { b.visible = fillK > 0.01; b.scale.y = Math.max(1e-3, fillK * PD); });
    });
    const rigOn = tl.on('piles') && !tl.on('raft');
    rig.visible = rigOn;
    if (rigOn) {
      const k = Math.min(4, Math.floor(clamp01(drillK) * 5));
      const dig = clamp01(drillK * 5 - k);
      rig.position.x = PX[k]; auger.position.y = 1.7 - 1.2 * Math.sin(Math.PI * dig);
      auger.rotation.y = t * 9;
    }

    // mat
    const mk = tl.p('raft', 0.25, 0.85);
    pit.visible = tl.on('raft') && mk < 0.99;      // gone once the concrete covers it, or the two flicker through each other in wide shots
    mat.visible = mk > 0.001; mat.scale.y = Math.max(1e-3, mk);
    matTop.visible = mk > 0.98;

    // core and climbing forms
    const ch = coreH();
    core.visible = shaft.visible = ch > 0.02;
    core.scale.y = shaft.scale.y = Math.max(1e-3, ch);
    const formOn = tl.on('core') && !tl.on('steel') && ch > 0.3;
    form.visible = deckPlat.visible = formOn;
    form.position.y = ch - 0.35; deckPlat.position.y = ch - 1.0;

    // steel goes up 14 floors, stalls while the crane is too short, then finishes as the crane climbs
    const sF = 14 * tl.p('steel', 0.05, 0.95) + (N - 14) * tl.lin('climb', 0.1, 0.95);
    for (let i = 0; i < N; i++) {
      const k = clamp01(sF - i);
      for (let c = 0; c < 8; c++) {
        const idx = i * 8 + c;
        if (k <= 0) cols.hide(idx); else cols.set(idx, CX[c % 4], i * FH, CZ[c >> 2], 1, 0, 0, 0, k, 1);
      }
      for (let b = 0; b < 2; b++) {
        const idx = i * 2 + b;
        if (k < 0.85) { beamX.hide(idx); beamZ.hide(idx); } else {
          beamX.set(idx, 0, (i + 1) * FH - 0.07, CZ[b]);
          beamZ.set(idx, b ? 2.85 : -2.85, (i + 1) * FH - 0.07, -3);
        }
      }
    }
    cols.done(); beamX.done(); beamZ.done();

    // decks follow the steel; concrete fills them in the floors beat
    const dF = Math.max(0, sF - 1.5), cF = N * tl.p('floors', 0.06, 0.9);
    for (let i = 0; i < N; i++) {
      const yF = (i + 1) * FH, open = crown(i);
      if (!open && dF - i > 0.5) { decks.set(i, 0, yF - 0.155, -3); zig.set(i, 0, yF - 0.14, 0.006); } else { decks.hide(i); zig.hide(i); }
      if (!open && cF - i > 0.5) slabs.set(i, 0, yF - 0.07, -3); else slabs.hide(i);
    }
    decks.done(); zig.done(); slabs.done();

    // pump
    const pumpOn = tl.on('floors') && !tl.on('glass');
    truck.visible = pumpOn;
    const reach = pumpOn ? clamp01((2.45 + Math.min(HT, Math.ceil(cF) * FH) + 0.3) / pipe.len) : 0;
    pipe.grow(reach); pipe.flow(t, pumpOn ? 1 : 0, 3.2, reach);

    // curtain wall, bottom to top
    const gF = N * tl.p('glass', 0.05, 0.85);
    for (let i = 0; i < N; i++) {
      const y = i * FH + FH / 2;
      if (gF - i > 0.5) {
        gFront.set(i, 1.64, y, 0.03); gSide.set(i, 3.03, y, -3, 1, 0, Math.PI / 2, 0); gSideL.set(i, -3.03, y, -3, 1, 0, -Math.PI / 2, 0);
        gBack.set(i, 0, y, -5.97); lamps.set(i, -1.6, y + 0.04, -5.9);
      } else { gFront.hide(i); gSide.hide(i); gSideL.hide(i); gBack.hide(i); lamps.hide(i); }
    }
    gFront.done(); gSide.done(); gSideL.done(); gBack.done(); lamps.done();

    // crane: pops in with the core, climbs in seven jumps, gone once the tower is done
    const craneOn = tl.on('core') && !tl.on('elevator');
    C.visible = craneOn;
    const cH = 12 + 14 * stepped(tl.lin('climb', 0.05, 0.9), 7);
    if (craneOn) {
      C.scale.setScalar(Math.max(1e-3, easeOutBack(tl.p('core', 0, 0.3))));
      secs.forEach((s, i) => { s.visible = i * SEC < cH - 0.05; });
      top.position.y = cH;
      sleeve.visible = tl.on('climb') && !tl.on('floors'); sleeve.position.y = cH - 1.15;
      const hookOn = tl.on('steel') && !tl.on('floors');
      cable.visible = hookBeam.visible = hookOn;
      if (hookOn) {
        const steelTop = Math.floor(sF) * FH, hy = Math.min(cH - 0.7, steelTop + 1.4), tx = -6.3 + 0.7 * Math.sin(tl.t * 0.8);
        cable.position.set(tx, cH + 0.25, 0); cable.scale.y = Math.max(0.05, cH + 0.25 - hy);
        hookBeam.position.set(tx, hy - 0.08, 0);
      }
    }

    // wind, sway and the damper
    const windOn = tl.p('wind', 0, 0.25) * (1 - tl.p('damper', 0.55, 1));
    for (let i = 0; i < 24; i++) {
      if (windOn < 0.01) { streaks.hide(i); continue; }
      const x = -12 + ((i * 7.3 + t * 11) % 24);
      streaks.set(i, x, 15.5 + (i * 3.7) % 9.5, 0.8 + (i % 3) * 0.9, windOn, 0, 0, 0, windOn, windOn);
    }
    streaks.done();
    const A = 0.03 * tl.p('wind', 0.15, 0.6) * (1 - 0.8 * tl.p('damper', 0.35, 0.95));
    const sw = Math.sin(t * 3.3);
    T.rotation.z = -A * sw;
    D.visible = tl.on('damper');
    D.scale.setScalar(Math.max(1e-3, easeOutBack(tl.p('damper', 0, 0.3))));
    D.rotation.z = 9 * A * sw;

    // elevator car racing up the core
    const liftOn = tl.on('elevator') && !tl.on('end');
    car.visible = liftOn;
    const carY = lerp(0.4, HT - 0.6, tl.p('elevator', 0.08, 0.85));
    car.position.y = carY;

    // duck: watches from the plaza, then rides out the wind on the roof
    duck.group.visible = tl.on('piles');
    if (tl.on('wind')) {
      const lx = 1.9 + 0.3 * Math.sin(t * 5) * windOn, ly = HT, a = T.rotation.z;
      duck.group.position.set(lx * Math.cos(a) - ly * Math.sin(a), lx * Math.sin(a) + ly * Math.cos(a), -0.9);
      duck.group.rotation.set(0, -0.5, a + 0.45 * Math.sin(t * 6.2) * windOn);
      duck.group.scale.setScalar(0.95);
    } else {
      duck.group.position.set(-3.9, 0, 1.6); duck.group.rotation.set(0, -0.35, 0); duck.group.scale.setScalar(1.1);
    }

    // labels
    let text = '', pos = null, h = 1.4;
    if (tl.on('slow') && !tl.on('forms')) { text = 'too slow!'; pos = [0, ch + 1.7, ZC + 1.6]; h = 1.6; }
    else if (tl.on('crane') && !tl.on('climb')) { text = 'too short!'; pos = [1.8, 14.4, -1]; h = 1.5; }
    else if (liftOn && t > tl.start('elevator') + 0.75) { text = '~1 minute'; pos = [-3.5, 5.0, 1.0]; h = 2.0; }
    label.set(text);
    if (pos) { label.sprite.position.set(...pos); label.sprite.scale.set(h * 3.2, h, 1); }

    // night falls on the finished tower
    const night = tl.p('end', 0.0, 0.55);
    ctx.setNight(night);
    cityMats.forEach(m => { m.emissiveIntensity = 1.3 * night; });
    glassMat.emissiveIntensity = 0.22 * night;
    // the hook's tower stands on bare dirt; the plaza goes grey once the real foundation starts
    lib.mat.grass.color.copy(mixColor('#b3b0a8', '#8a6a4a', failOn ? 1 : 0));
    lightsMat.opacity = 0.9 * night;
  };
}
