// 017 - How a French drain fixes a soggy yard. The trench runs left to right (x TA..TB) through a soggy
// spot, and the cut at z = 0 runs down its middle, so the section shows the trench along its length:
// the sloped bottom, fabric, gravel, the pipe sliced open, and the riser to a pop-up emitter in the low
// corner of the yard. 1 unit is about a foot; depth, width and slope are exaggerated so they read on a phone.
import {
  THREE, lerp, clamp01, rng, easeOutBack, easeOutBounce, makeDuck, makeLabel, instanced, shapeOf,
} from '../../engine/engine.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(1717);
  const basic = o => new THREE.MeshBasicMaterial(o);
  const TA = -2.6, TB = 2.9, HW = 0.8, S = 0.08, D0 = -2.0, LOW = 0.8;   // trench ends, half width, slope, depth, low corner
  const H0 = 0.4, GT = 1.3, PR = 0.2, EX = 2.6;                       // gravel base, gravel top, pipe radius, riser x
  const RT = -4.6, SX0 = -16, SX1 = 16;
  const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const g = (x, z = 0) => -LOW * sm(0.5, 4.5, x) * (1 - sm(-5, -10, z));  // ground: dips toward the low corner, front right
  const bS = x => D0 - S * (x - TA);                                     // sloped trench bottom
  const yp = x => bS(x) + H0 + PR;                                       // pipe centre line
  const xs = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const band = (a, b, lo, hi, n = 24) => [...xs(a, b, n).map(x => [x, hi(x)]), ...xs(a, b, n).reverse().map(x => [x, lo(x)])];
  const flat = (pts, mat, z, parent = scene) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), mat); m.position.z = z; parent.add(m); return m; };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // a quad that follows the sloped bottom (offset off above it) from TA to TB, between z za and zb
  const slopedQuad = (off, za, zb, mat, parent = scene, x0 = TA, x1 = TB) => {
    const geo = new THREE.BufferGeometry();
    const P = [[x0, bS(x0) + off, za], [x1, bS(x1) + off, za], [x1, bS(x1) + off, zb], [x0, bS(x0) + off, zb]];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [p[0] * 1.5, p[2] * 1.5]), 2));
    geo.setIndex([0, 2, 1, 0, 3, 2]); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; parent.add(m); return m;
  };
  // ground surface patch with world-space uvs
  const terrain = (x0, x1, z0, z1, nx, nz, mat, lift = 0) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z0 - z1, nx, nz).rotateX(-Math.PI / 2);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, z = p.getZ(i) + (z0 + z1) / 2; p.setXYZ(i, x, g(x, z) + lift, z); uv.setXY(i, x, -z); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m); return m;
  };

  // ---------------- yard: keep buildYard's sky, fence, houses and rock; replace its flat lawn and cut face ----------------
  const n0 = scene.children.length;
  const yard = ctx.buildYard({ profile: [[TA, 0], [TA, -2.3], [TB, -2.3], [TB, 0]], depth: 0.01, rockTop: RT });
  scene.children.slice(n0).forEach((o, i) => {
    if (i === 0 || o.isInstancedMesh || o.material === lib.mat.grass || o.material === lib.mat.grassDark || o.material === yard.pitMat) o.visible = false;
  });
  const grassMap = lib.mat.grass.map;
  terrain(-30, 30, -HW, -40, 120, 40, lib.mat.grass);
  terrain(-30, TA, 0, -HW, 52, 1, lib.mat.grass);
  terrain(TB, 30, 0, -HW, 50, 1, lib.mat.grass);
  const digClip = new THREE.Plane(V(1, 0, 0), -(TA - 0.05));     // keep x >= c (undug ground ahead of the dig)
  const soilClip = new THREE.Plane(V(-1, 0, 0), TA - 0.05);      // keep x <= c (backfill behind the shovel)
  const sodClip = new THREE.Plane(V(-1, 0, 0), TA - 0.05);       // keep x <= c (sod rolled out)
  const cutClip = new THREE.Plane(V(0, 0, -1), 0);               // keep z <= 0
  terrain(TA, TB, 0, -HW, 40, 1, lib.std({ map: grassMap, clippingPlanes: [digClip] }));

  // ---------------- the cut face ----------------
  const clay = lib.soil({ color: '#ffd7ad' });
  const topCol = '#7a5a46';
  flat([...xs(SX0, TA, 46).map(x => [x, g(x)]), [TA, bS(TA)], [TB, bS(TB)], ...xs(TB, SX1, 44).map(x => [x, g(x)]), [SX1, RT], [SX0, RT]], clay, 0.0005);
  for (const [a, b] of [[SX0, TA], [TB, SX1]]) {
    flat(band(a, b, x => g(x) - 0.35, x => g(x) - 0.08, 30), basic({ color: topCol }), 0.0008);
    flat(band(a, b, x => g(x) - 0.08, g, 30), basic({ color: '#3f8a22' }), 0.0012);
  }
  const stoneMat = lib.std({ color: '#8d8378', roughness: 0.8, flatShading: true });
  for (let i = 0; i < 40; i++) {
    const x = SX0 + 1 + R() * (SX1 - SX0 - 2), y = RT + 0.25 + R() * (g(x) - 0.9 - RT - 0.25), r = 0.06 + R() ** 2 * 0.2;
    if (x > TA - 0.4 && x < TB + 0.4 && y > bS(x) - 0.35) continue;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), stoneMat); s.position.set(x, y, 0.001); s.rotation.z = R() * 6; s.scale.set(r * 1.4, r, 0.04); scene.add(s);
  }
  // the undug ground inside the trench, removed as the dig front passes
  flat(band(TA, TB, bS, x => g(x) - 0.35, 30), lib.soil({ color: '#ffd7ad', clippingPlanes: [digClip] }), 0.0015);
  flat(band(TA, TB, x => g(x) - 0.35, x => g(x) - 0.08, 30), basic({ color: topCol, clippingPlanes: [digClip] }), 0.0016);
  flat(band(TA, TB, x => g(x) - 0.08, g, 30), basic({ color: '#3f8a22', clippingPlanes: [digClip] }), 0.0017);
  // the wedge under a flat-bottomed trench, removed when the bottom is sloped
  const DROP = S * (TB - TA);
  const wedge = flat([[TA, D0], [TB, D0], [TB, D0 - DROP]], lib.soil({ color: '#ffd7ad' }), 0.0013);
  const wp = wedge.geometry.attributes.position;
  let wIdx = 0; for (let i = 0; i < wp.count; i++) if (Math.abs(wp.getX(i) - TB) < 1e-4 && Math.abs(wp.getY(i) - D0) < 1e-4) wIdx = i;

  // ---------------- the open trench behind the cut ----------------
  const clay3 = lib.soil({ color: '#a8785a', side: THREE.DoubleSide });
  flat(band(TA, TB, bS, g, 30), clay3, -HW);
  const endA = new THREE.Mesh(new THREE.PlaneGeometry(HW, g(TA) - bS(TA)).rotateY(Math.PI / 2), clay3); endA.position.set(TA, (g(TA) + bS(TA)) / 2, -HW / 2); scene.add(endA);
  const endB = new THREE.Mesh(new THREE.PlaneGeometry(HW, g(TB) - bS(TB)).rotateY(-Math.PI / 2), clay3); endB.position.set(TB, (g(TB) + bS(TB)) / 2, -HW / 2); scene.add(endB);
  const floorPivot = new THREE.Group(); floorPivot.position.set(TA, D0, -HW / 2); scene.add(floorPivot);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(TB - TA + 0.1, HW).rotateX(-Math.PI / 2), clay3); floor.position.x = (TB - TA) / 2; floor.receiveShadow = true; floorPivot.add(floor);
  // the spoil pile behind the trench
  const pile = xs(TA + 0.5, TB - 0.5, 8).map(x => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), lib.soil({ color: '#e9bf96' })); m.castShadow = true;
    m.position.set(x, g(x, -1.35), -1.35); m.scale.set(1.1, 0.5, 0.9); scene.add(m); return m;
  });

  // ---------------- fabric ----------------
  const fabMat = lib.std({ color: '#d6d0c2', roughness: 0.95, side: THREE.DoubleSide });
  const fabFace = basic({ color: '#f4f1ea' });
  const fabric = new THREE.Group(); scene.add(fabric);
  flat(band(TA, TB, bS, x => bS(x) + 0.05, 30), fabFace, 0.002, fabric);
  flat(rect(TA, bS(TA), TA + 0.05, bS(TA) + GT + 0.05), fabFace, 0.002, fabric);
  flat(rect(TB - 0.05, bS(TB), TB, bS(TB) + GT + 0.05), fabFace, 0.002, fabric);
  slopedQuad(0.02, 0, -HW, fabMat, fabric);
  flat(band(TA, TB, x => bS(x) + 0.02, x => bS(x) + GT + 0.06, 30), fabMat, -HW + 0.012, fabric);
  // folded over the top later
  const foldClip = new THREE.Plane(V(-1, 0, 0), TA - 0.05);
  const foldFace = flat(band(TA, TB, x => bS(x) + GT, x => bS(x) + GT + 0.05, 30), basic({ color: '#f4f1ea', clippingPlanes: [foldClip] }), 0.0042);
  const foldPivot = new THREE.Group(); foldPivot.position.z = -HW; scene.add(foldPivot);
  slopedQuad(GT + 0.03, 0, HW, lib.std({ color: '#ebe7de', roughness: 0.95, side: THREE.DoubleSide }), foldPivot);

  // ---------------- gravel ----------------
  const gravClip = new THREE.Plane();
  const setGrav = h => gravClip.setFromNormalAndCoplanarPoint(V(-S, -1, 0).normalize(), V(TA, D0 + h, 0));
  setGrav(0);
  flat(band(TA + 0.05, TB - 0.05, x => bS(x) + 0.05, x => bS(x) + GT, 30), basic({ color: '#8d8c86', clippingPlanes: [gravClip] }), 0.0024);
  const pebA = instanced(ctx, new THREE.CircleGeometry(1, 6), basic({ color: '#bdbcb5', clippingPlanes: [gravClip] }), 260);
  const pebB = instanced(ctx, new THREE.CircleGeometry(1, 6), basic({ color: '#62615c', clippingPlanes: [gravClip] }), 200);
  const pebFill = (pb, n) => { for (let i = 0; i < n; i++) { const x = TA + 0.1 + R() * (TB - TA - 0.2), y = bS(x) + 0.08 + R() * (GT - 0.1), r = 0.035 + R() * 0.035; pb.set(i, x, y, 0.0028, r, 0, 0, R() * 6, r * (0.7 + R() * 0.3)); } pb.done(); };
  pebFill(pebA, 260); pebFill(pebB, 200);
  const rockTex = lib.tex.rock.clone(); rockTex.needsUpdate = true;
  const gravTop = slopedQuad(0, 0, -HW, lib.std({ map: rockTex, color: '#cfccc4' }));
  const gravBack = flat(band(TA, TB, x => bS(x) + 0.05, x => bS(x) + GT, 30), lib.std({ map: rockTex, color: '#cfccc4', clippingPlanes: [gravClip] }), -HW + 0.02);
  const pourI = instanced(ctx, new THREE.DodecahedronGeometry(0.05, 0), lib.std({ color: '#a9a8a1', flatShading: true }), 40);
  const pourPos = Array.from({ length: 40 }, () => [TA + 0.3 + R() * (TB - TA - 0.6), -R() * HW, R()]);
  // the thin gravel layer on top that makes the ugly stripe
  const stripeClip = new THREE.Plane(V(1, 0, 0), 20);           // keep x >= c: the top gravel that the soil replaces
  const stripeFace = flat(band(TA + 0.05, TB - 0.05, x => bS(x) + GT + 0.05, x => bS(x) + GT + 0.17, 30), basic({ color: '#8d8c86' }), 0.0043);
  const stripeUp = flat(band(TA + 0.05, TB - 0.05, x => bS(x) + GT + 0.17, x => g(x) - 0.02, 30), basic({ color: '#8d8c86', clippingPlanes: [stripeClip] }), 0.0043);
  const stripePeb = instanced(ctx, new THREE.CircleGeometry(1, 6), basic({ color: '#bdbcb5', clippingPlanes: [stripeClip] }), 120);
  for (let i = 0; i < 120; i++) { const x = TA + 0.1 + R() * (TB - TA - 0.2), y = lerp(bS(x) + GT + 0.08, g(x) - 0.05, R()), r = 0.035 + R() * 0.035; stripePeb.set(i, x, y, 0.0046, r, 0, 0, R() * 6, r * 0.8); }
  stripePeb.done();
  const stripeTop = terrain(TA, TB, 0, -HW, 40, 1, lib.std({ map: rockTex, color: '#cfccc4', clippingPlanes: [stripeClip] }), -0.02);

  // ---------------- mud (what happens without fabric) ----------------
  const mudClip = new THREE.Plane();
  flat(band(TA + 0.02, TB - 0.02, bS, x => bS(x) + 0.4, 30), basic({ color: '#6b4a2e', clippingPlanes: [mudClip] }), 0.003);
  const mudTop = slopedQuad(0, 0, -HW, lib.std({ color: '#6b4a2e', roughness: 0.6 }));
  const mudI = instanced(ctx, new THREE.CircleGeometry(0.06, 8), basic({ color: '#5a3c24' }), 30);
  const mudPos = Array.from({ length: 30 }, () => [TA + 0.2 + R() * (TB - TA - 0.4), R()]);

  // ---------------- water ----------------
  const waterCol = '#3f8fe0';
  const puddleMat = lib.std({ color: '#4fa6e6', roughness: 0.08, transparent: true, opacity: 0, clippingPlanes: [cutClip] });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), puddleMat); puddle.scale.set(1.9, 1, 1.6); puddle.position.set(-1.3, 0.04, -1.2); scene.add(puddle);
  const puddleFace = flat(rect(-3.2, -0.01, 0.6, 0.08), basic({ color: waterCol, transparent: true, opacity: 0 }), 0.0045);
  const flatWaterFace = flat(rect(TA + 0.02, D0, TB - 0.02, D0 + 0.2), basic({ color: waterCol, transparent: true, opacity: 0 }), 0.003);
  const flatWater = new THREE.Mesh(new THREE.PlaneGeometry(TB - TA, HW).rotateX(-Math.PI / 2), lib.std({ color: '#4fa6e6', roughness: 0.1, transparent: true, opacity: 0 })); flatWater.position.set((TA + TB) / 2, D0 + 0.2, -HW / 2); scene.add(flatWater);
  // the trench filling up in a storm (before the pipe)
  const levelClip = new THREE.Plane(V(0, -1, 0), -10);
  flat(band(TA + 0.02, TB - 0.02, bS, x => Math.min(g(x), bS(x) + H0 + 0.6), 30), basic({ color: waterCol, transparent: true, opacity: 0.55, clippingPlanes: [levelClip] }), 0.0026);
  const stormWater = new THREE.Mesh(new THREE.PlaneGeometry(TB - TA, HW).rotateX(-Math.PI / 2), lib.std({ color: '#4fa6e6', roughness: 0.1, transparent: true, opacity: 0.85 })); stormWater.position.set((TA + TB) / 2, 0, -HW / 2); scene.add(stormWater);
  const outflow = terrain(EX + 0.15, 8, 0, -1.6, 30, 3, lib.std({ color: '#4fa6e6', roughness: 0.08, transparent: true, opacity: 0, clippingPlanes: [cutClip] }), 0.025);
  const dotGeo = new THREE.CircleGeometry(0.045, 10);
  const dots = instanced(ctx, dotGeo, basic({ color: '#2f7fd8' }), 150);
  const rainI = instanced(ctx, new THREE.BoxGeometry(0.012, 0.32, 0.012), basic({ color: '#bcd7f0', transparent: true, opacity: 0.8 }), 170);
  const rainPos = Array.from({ length: 170 }, () => [-4.5 + R() * 9.5, -5 + R() * 7, R() * 7]);

  // ---------------- the pipe (sliced open by the cut) ----------------
  const pipeCol = '#1f1f1f', pipeIn = '#62676c';
  const X0p = TA + 0.12, X1p = EX + PR;
  const pipe = new THREE.Group(); scene.add(pipe);
  flat(band(X0p, X1p, x => yp(x) - PR + 0.04, x => yp(x) + PR - 0.04, 4), basic({ color: pipeIn }), 0.004, pipe);
  flat(band(X0p, EX - PR, x => yp(x) + PR - 0.04, x => yp(x) + PR, 4), basic({ color: pipeCol }), 0.0045, pipe);
  const elbowTop = flat(band(EX - PR, X1p, x => yp(x) + PR - 0.04, x => yp(x) + PR, 2), basic({ color: pipeCol }), 0.0045, pipe);
  flat(rect(X1p - 0.04, yp(X1p) - PR, X1p, yp(X1p) + PR), basic({ color: pipeCol }), 0.0045, pipe);
  flat(rect(X0p, yp(X0p) - PR, X0p + 0.04, yp(X0p) + PR), basic({ color: pipeCol }), 0.0045, pipe);
  const holes = [];
  for (let x = X0p; x < X1p - 0.05; x += 0.44) {                // bottom wall with holes in it
    const x1 = Math.min(x + 0.3, X1p);
    flat(band(x, x1, x => yp(x) - PR, x => yp(x) - PR + 0.05, 1), basic({ color: pipeCol }), 0.0045, pipe);
    if (x1 + 0.14 < X1p) holes.push(x1 + 0.07);
  }
  const L3 = X1p - X0p, xc = (X0p + X1p) / 2;
  const pipe3 = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, L3, 18, 1, true, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2), lib.std({ color: '#2a2a2a', roughness: 0.6, side: THREE.DoubleSide }));
  pipe3.position.set(xc, yp(xc), 0); pipe3.rotation.z = -Math.atan(S); pipe3.castShadow = true; pipe.add(pipe3);
  const pipeLabel = makeLabel(ctx, { height: 0.26 });
  // water backing up inside the capped pipe
  const fillClip = new THREE.Plane(V(1, 0, 0), -20);
  const pipeWater = flat(band(X0p + 0.04, X1p - 0.04, x => yp(x) - PR + 0.04, x => yp(x) + PR - 0.04, 4), basic({ color: waterCol, transparent: true, opacity: 0.8, clippingPlanes: [fillClip] }), 0.0042);

  // ---------------- riser and pop-up emitter ----------------
  const GE = g(EX), riserTop = GE - 0.02;
  const riserClip = new THREE.Plane(V(0, -1, 0), -10);           // keep y <= c, grows the riser upward
  const riser = new THREE.Group(); scene.add(riser);
  const rm = c => basic({ color: c, clippingPlanes: [riserClip] });
  flat(rect(EX - PR + 0.04, yp(EX) - 0.02, EX + PR - 0.04, riserTop), rm(pipeIn), 0.0041, riser);
  flat(rect(EX - PR, yp(EX) + PR - 0.04, EX - PR + 0.04, riserTop), rm(pipeCol), 0.0046, riser);
  flat(rect(EX + PR - 0.04, yp(EX) - PR, EX + PR, riserTop), rm(pipeCol), 0.0046, riser);
  const riser3 = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, riserTop - yp(EX), 18, 1, true, Math.PI / 2, Math.PI), lib.std({ color: '#2a2a2a', roughness: 0.6, side: THREE.DoubleSide, clippingPlanes: [riserClip] }));
  riser3.position.set(EX, (riserTop + yp(EX)) / 2, 0); riser.add(riser3);
  const riserWaterClip = new THREE.Plane(V(0, -1, 0), -10);
  flat(rect(EX - PR + 0.04, yp(EX) - 0.02, EX + PR - 0.04, riserTop), basic({ color: waterCol, transparent: true, opacity: 0.8, clippingPlanes: [riserWaterClip] }), 0.0043, riser);
  const emitter = new THREE.Group(); scene.add(emitter);
  const green = lib.std({ color: '#3f8f45', roughness: 0.5, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 20, 1, false, Math.PI / 2, Math.PI), green); body.position.set(EX, GE + 0.0, 0); emitter.add(body);
  flat(rect(EX - 0.24, GE - 0.06, EX + 0.24, GE + 0.06), basic({ color: '#2f7a36' }), 0.0048, emitter);
  const cap = new THREE.Group(); emitter.add(cap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 20, 1, false, Math.PI / 2, Math.PI), lib.std({ color: '#58b25e', roughness: 0.45, side: THREE.DoubleSide })); capM.position.set(EX, GE + 0.085, 0); cap.add(capM);
  flat(rect(EX - 0.29, GE + 0.06, EX + 0.29, GE + 0.11), basic({ color: '#58b25e' }), 0.0049, cap);

  // ---------------- backfill and sod ----------------
  const backFace = flat(band(TA + 0.05, TB - 0.05, x => bS(x) + GT + 0.17, x => g(x) - 0.08, 30), basic({ color: topCol, clippingPlanes: [soilClip] }), 0.0044);
  terrain(TA, TB, 0, -HW, 40, 1, lib.soil({ color: '#b08a70', clippingPlanes: [soilClip] }), -0.03);
  flat(band(TA, TB, x => g(x) - 0.08, g, 30), basic({ color: '#3f8a22', clippingPlanes: [sodClip] }), 0.0044);
  terrain(TA, TB, 0, -HW, 40, 1, lib.std({ map: grassMap, clippingPlanes: [sodClip] }), 0.004);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, HW, 16).rotateX(Math.PI / 2), lib.std({ map: grassMap })); roll.castShadow = true; scene.add(roll);

  // ---------------- labels, gauge, duck ----------------
  const label = makeLabel(ctx, { height: 0.6 });
  const smallLabel = makeLabel(ctx, { height: 0.3 });
  const gauge = flat(rect(TA + 0.28, D0, TA + 0.4, 0), basic({ color: '#ffd21f' }), 0.006);
  const duck = makeDuck(ctx);

  // ---------------- camera ----------------
  const W = { pos: [0.15, 2.4, 14.5], look: [0.15, -1.0, -0.8], fov: 40 };
  const END = { pos: [2.0, 1.4, 9.8], look: [2.3, -0.6, -0.9], fov: 36 };
  ctx.shots([
    { at: 0, offset: 0, pos: [-1.3, 2.2, 9.5], look: [-1.3, 0.2, -1.4], push: 0.06 },
    { at: 'dig', ...W },
    { at: 'mud', pos: [-1.0, 0.3, 7.8], look: [-1.0, -0.9, -0.5] },
    { at: 'fabric', pos: [-0.5, 2.6, 9.0], look: [-0.5, -1.1, -0.8] },
    { at: 'gravel', pos: [-0.4, 0.4, 8.0], look: [-0.4, -0.95, -0.5] },
    { at: 'slow', pos: [0.0, 1.8, 11], look: [0.0, -0.7, -0.8] },
    { at: 'pipe', pos: [-0.3, 0.2, 7.6], look: [-0.3, -1.0, -0.5] },
    { at: 'cover', pos: [0.0, 1.0, 8.6], look: [0.0, -0.8, -0.6] },
    { at: 'ugly', pos: [0.2, 4.6, 8.5], look: [0.2, -0.5, -1.6], fov: 38 },
    { at: 'sod', pos: [0.2, 2.6, 11], look: [0.2, -0.6, -1.0], fov: 38 },
    { at: 'outlet', pos: [2.1, 0.3, 7.6], look: [2.1, -1.2, -0.5] },
    { at: 'rain', pos: [0.1, 2.0, 13], look: [0.1, -0.9, -0.8], fov: 40 },
    { at: tl.at('rain', 0.62), ...END },
  ]);

  const along = (u, a, b) => lerp(a, b, u);

  return t => {
    const storm = Math.max(tl.p('slow', 0.0, 0.2) * (1 - tl.p('pipe', 0.0, 0.2)), tl.p('rain', 0.0, 0.15) * (1 - tl.p('end', 0.3, 0.8)));
    ctx.setNight(0.3 * storm);

    // ---- the swamp
    const swamp = Math.max(1 - tl.p('dig', 0.0, 0.15), 0.85 * tl.p('slow', 0.55, 0.85) * (1 - tl.p('pipe', 0.0, 0.15)));
    puddleMat.opacity = 0.85 * swamp; puddle.visible = swamp > 0.01;
    puddleFace.material.opacity = 0.9 * (1 - tl.p('dig', 0.0, 0.15)); puddleFace.visible = puddleFace.material.opacity > 0.01;

    // ---- dig front
    const digX = lerp(TA - 0.05, TB + 0.05, tl.p('dig', 0.12, 0.8));
    digClip.constant = -digX;
    const fillBack = tl.p('sod', 0.05, 0.45);
    pile.forEach(m => { const k = clamp01((digX - m.position.x) / 0.8) * (1 - fillBack); m.visible = k > 0.01; m.scale.set(1.1 * k, 0.5 * k, 0.9 * k); });

    // ---- flat, then sloped
    const slopeK = tl.p('slope', 0.1, 0.45);
    wp.setY(wIdx, D0 - DROP * slopeK); wp.needsUpdate = true;
    wedge.visible = slopeK < 0.999;
    floorPivot.rotation.z = -Math.atan(S * slopeK);
    const flatW = tl.p('flat', 0.2, 0.4) * (1 - tl.p('slope', 0.3, 0.7));
    flatWaterFace.material.opacity = 0.85 * flatW; flatWater.material.opacity = 0.85 * flatW;
    flatWaterFace.visible = flatWater.visible = flatW > 0.01;

    // ---- mud
    const mudK = tl.p('mud', 0.2, 0.85) * (1 - tl.p('fabric', 0.0, 0.12));
    mudClip.setFromNormalAndCoplanarPoint(V(-S, -1, 0).normalize(), V(TA, D0 + 0.35 * mudK, 0));
    mudTop.visible = mudK > 0.01; mudTop.position.y = 0.35 * mudK;
    const fab = tl.p('fabric', 0.1, 0.35);
    fabric.visible = fab > 0.01; fabric.position.y = (1 - fab) * 1.6;

    // ---- gravel (base layer, then the cover)
    const h = Math.max(0.05, lerp(0.05, H0, tl.p('gravel', 0.08, 0.45)) + (GT - H0) * tl.p('cover', 0.05, 0.4));
    setGrav(tl.on('gravel') ? h : -1);
    gravTop.visible = tl.p('gravel', 0.08, 0.1) > 0; gravTop.position.y = h; gravBack.visible = gravTop.visible;
    const pourOn = Math.max(tl.p('gravel', 0.05, 0.1) * (1 - tl.p('gravel', 0.42, 0.5)), tl.p('cover', 0.02, 0.06) * (1 - tl.p('cover', 0.36, 0.42)), tl.p('ugly', 0.0, 0.04) * (1 - tl.p('ugly', 0.22, 0.28)));
    for (let i = 0; i < 40; i++) {
      if (pourOn < 0.05) { pourI.hide(i); continue; }
      const [x, z, ph] = pourPos[i], q = (t * 1.1 + ph) % 1, y0 = tl.on('ugly') ? g(x) - 0.02 : bS(x) + h;
      pourI.set(i, x, lerp(y0 + 1.8, y0, q * q), z, pourOn, ph * 6, q * 4, 0);
    }
    pourI.done();

    // ---- fold the fabric, the gravel stripe, soil and sod
    const foldK = tl.p('cover', 0.48, 0.85);
    foldClip.constant = lerp(TA - 0.05, TB + 0.05, foldK);
    foldPivot.visible = foldK > 0.01; foldPivot.scale.z = Math.max(0.001, foldK);
    const stripeK = tl.p('ugly', 0.0, 0.25);
    stripeFace.visible = stripeTop.visible = stripeK > 0.01; stripeTop.position.y = lerp(-0.5, 0, stripeK);
    stripeUp.visible = stripePeb.mesh.visible = stripeK > 0.6;
    const soilX = lerp(TA - 0.05, TB + 0.05, tl.p('sod', 0.05, 0.45));
    soilClip.constant = soilX;
    const sodX = lerp(TA - 0.05, TB + 0.05, tl.p('sod', 0.45, 0.95));
    sodClip.constant = sodX; stripeClip.constant = -soilX;
    roll.visible = tl.p('sod', 0.43, 0.45) > 0 && tl.p('sod', 0.95, 0.97) < 1;
    roll.position.set(sodX + 0.1, g(sodX + 0.1) + 0.16, -HW / 2); roll.rotation.z = -sodX / 0.16;

    // ---- pipe drops in, water backs up, riser and emitter
    const pd = tl.lin('pipe', 0.06, 0.26);
    pipe.visible = pd > 0; pipe.position.y = 2.2 * (1 - easeOutBounce(pd));
    pipeLabel.set(tl.p('pipe', 0.45, 0.5) > 0 && !tl.on('cover') ? 'holes down' : null);
    pipeLabel.sprite.position.set(-0.3, yp(-0.3) - 0.52, 0.3);
    const backUp = tl.p('outlet', 0.15, 0.8) * (1 - tl.p('emitter', 0.75, 0.9));
    fillClip.constant = -lerp(X1p + 0.1, X1p - 3.2, backUp); pipeWater.visible = backUp > 0.01;
    const riserK = tl.p('emitter', 0.05, 0.3);
    riserClip.constant = lerp(yp(EX) - PR, riserTop, riserK); riser.visible = riserK > 0.001;
    elbowTop.visible = riserK < 0.05;
    const emK = easeOutBack(tl.lin('emitter', 0.28, 0.42));
    emitter.visible = emK > 0.001; emitter.scale.setScalar(Math.max(0.001, emK)); emitter.position.set(EX * (1 - emK), GE * (1 - emK), 0);
    const riserFill = Math.max(tl.p('emitter', 0.62, 0.8) * (1 - tl.p('rain', 0.02, 0.1)), tl.p('rain', 0.62, 0.78));
    riserWaterClip.constant = lerp(yp(EX) - PR, riserTop, riserFill);
    const open = Math.max(tl.p('emitter', 0.8, 0.86) * (1 - tl.p('rain', 0.02, 0.1)), tl.p('rain', 0.78, 0.82) * (1 - tl.p('end', 0.7, 0.9)));
    cap.position.y = 0.16 * open + 0.02 * open * Math.sin(t * 22);
    const out = Math.max(tl.p('emitter', 0.84, 0.95) * (1 - tl.p('rain', 0.0, 0.15)), tl.p('rain', 0.8, 0.95));
    outflow.material.opacity = 0.75 * out; outflow.visible = out > 0.01;

    // ---- storm water rising in a pipe-less trench
    const lvl = tl.p('slow', 0.15, 0.9) * (1 - tl.p('pipe', 0.0, 0.15));
    const L = lerp(bS(TB) - 0.05, -0.8, lvl);
    levelClip.constant = L;
    stormWater.visible = lvl > 0.01; stormWater.position.y = L; stormWater.material.opacity = 0.85 * Math.min(1, lvl * 4);

    // ---- moving water dots (one shared pool, filled per phase)
    let n = 0;
    const put = (x, y, s = 1) => { if (n < 150) dots.set(n++, x, y, 0.0055, s); };
    if (t < tl.start('dig')) {                                    // rain soaking in, stopped by the clay
      const k = tl.p('hook', 0.35, 0.5);
      for (let i = 0; i < 14; i++) { const q = clamp01(((t * 0.35 + i / 14) % 1) * 1.6); put(-3.0 + i * 0.26, lerp(-0.02, -0.33, Math.min(q, 1)), k); }
    }
    if (tl.on('slope') && !tl.on('mud')) {                        // water running down the sloped bottom
      const k = tl.p('slope', 0.35, 0.45);
      for (let i = 0; i < 18; i++) { const u = (t * 0.22 + i / 18) % 1, x = along(u, TA + 0.2, TB - 0.2); put(x, bS(x) + 0.06, k * (1 - u * 0.3)); }
    }
    if (tl.on('gravel') && !tl.on('slow')) {                      // fast through gravel, slow through clay
      const k = tl.p('gravel', 0.5, 0.58);
      for (let i = 0; i < 10; i++) { const u = (t * 0.45 + i / 10) % 1, x = along(u, TA + 0.3, TB - 0.3); put(x, bS(x) + 0.17 + 0.06 * Math.sin(i * 2.1), k); }
      for (let i = 0; i < 6; i++) { const u = (t * 0.03 + i / 6) % 1; put(TA - 1.9 + u * 1.3, -0.8 - i * 0.14, k); }
    }
    if (tl.on('pipe') && !tl.on('cover')) {                       // seeping up through the holes
      const k = tl.p('pipe', 0.66, 0.72);
      holes.forEach((hx, i) => { if (i % 2) return; const q = (t * 0.6 + i * 0.37) % 1; put(hx, lerp(yp(hx) - PR - 0.25, yp(hx) - 0.03, q), k); });
    }
    if (tl.on('outlet') && !tl.on('rain')) {                      // running down to the capped end
      const k = tl.p('outlet', 0.05, 0.15) * (1 - tl.p('emitter', 0.85, 0.95));
      for (let i = 0; i < 12; i++) { const u = (t * 0.25 + i / 12) % 1, x = along(u, X1p - 3.6, X1p - 0.1); put(x, yp(x) - 0.06, k); }
    }
    if (tl.on('rain')) {
      const sink = tl.p('rain', 0.15, 0.25), run = tl.p('rain', 0.5, 0.58), up = tl.p('rain', 0.62, 0.7);
      for (let i = 0; i < 18; i++) { const x = TA + 0.25 + i * 0.29, q = (t * 0.5 + i * 0.29) % 1; put(x, lerp(g(x) - 0.05, yp(x) + PR + 0.05, q), sink); }
      for (let i = 0; i < 16; i++) { const u = (t * 0.2 + i / 16) % 1, x = along(u, X0p + 0.1, EX); put(x, yp(x) - 0.06, run); }
      for (let i = 0; i < 5; i++) { const q = (t * 0.8 + i / 5) % 1; put(EX, lerp(yp(EX), riserTop, q), up); }
    }
    if ((tl.on('emitter') && tl.p('emitter', 0.84, 0.86) > 0) || tl.p('rain', 0.8, 0.85) > 0) {   // spilling out and running downhill
      const k = Math.max(tl.on('rain') ? 0 : 1 - tl.p('rain', 0, 0.1), tl.p('rain', 0.8, 0.85));
      for (let i = 0; i < 20; i++) { const u = (t * 0.45 + i / 20) % 1, x = EX + 0.3 + u * 2.6; put(x, g(x) + 0.05 + (u < 0.1 ? 0.25 * Math.sin(Math.PI * u * 10) : 0), k); }
    }
    for (let i = n; i < 150; i++) dots.hide(i);
    dots.done();
    // mud dots falling in
    for (let i = 0; i < 30; i++) {
      const on = tl.p('mud', 0.05, 0.15) * (1 - tl.p('mud', 0.85, 1));
      if (on < 0.05) { mudI.hide(i); continue; }
      const [x, ph] = mudPos[i], q = (t * 0.7 + ph) % 1;
      mudI.set(i, x, lerp(g(x) - 0.1, bS(x) + 0.3 * mudK, q), 0.0052, on);
    }
    mudI.done();
    // rain
    for (let i = 0; i < 170; i++) {
      if (storm < 0.05) { rainI.hide(i); continue; }
      const [x, z, o] = rainPos[i];
      rainI.set(i, x, 5.5 - ((t * 7 + o) % 7), z, 1, 0, 0, 0.12);
    }
    rainI.done();

    // ---- labels and gauge
    let txt = null;
    if (tl.on('hook') && !tl.on('dig') && tl.p('hook', 0.68, 0.72) > 0) { txt = 'clay'; label.sprite.position.set(-1.3, -1.3, 0.4); label.sprite.scale.set(0.42 * 3.2, 0.42, 1); }
    if (tl.p('dig', 0.78, 0.82) > 0 && !tl.on('slope')) { txt = '18 inches'; label.sprite.position.set(TA + 1.75, D0 * 0.5, 0.4); label.sprite.scale.set(0.6 * 3.2, 0.6, 1); }
    if (tl.p('slope', 0.35, 0.4) > 0 && !tl.on('mud')) { txt = '1 in/8 ft'; label.sprite.position.set(0.15, D0 - 1.0, 0.4); label.sprite.scale.set(0.6 * 3.2, 0.6, 1); }
    label.set(txt);
    gauge.visible = txt === '18 inches';
    smallLabel.set(null);

    // ---- the duck
    const dk = duck.group;
    duck.tint('#7a5230', 0); dk.visible = false; dk.scale.setScalar(0.5);
    if (t < tl.start('dig')) {                                     // stuck in the swamp
      dk.visible = true; duck.tint('#7a5230', 0.35);
      dk.position.set(-0.9, -0.12 + 0.02 * Math.sin(t * 2.2), -1.1); dk.rotation.set(0, -0.5, 0.05 * Math.sin(t * 1.7));
    } else if (tl.on('rain')) {                                    // sitting on the emitter cap, then popped off
      dk.visible = true;
      const pop = tl.lin('rain', 0.8, 0.95);
      const x = EX + 0.6 * pop, base = lerp(GE + 0.12 + cap.position.y, g(EX + 0.6) + 0.01, pop);
      dk.position.set(x, base + 1.0 * Math.sin(Math.PI * pop), -0.2); dk.rotation.set(0, -0.4, -6.28 * pop);
      if (tl.on('end')) { dk.position.set(EX + 0.6, g(EX + 0.6) + 0.01 + 0.02 * Math.sin(t * 2.5), -0.2); dk.rotation.set(0, -0.4 + 0.1 * Math.sin(t), 0.05 * Math.sin(t * 2)); }
    }
  };
}
