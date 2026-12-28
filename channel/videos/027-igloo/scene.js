// 027 - How an igloo keeps you warm, and why melting makes it stronger. Set A: an igloo in a blizzard, cut open at z = 0 (outside is blue, inside is orange). The dome is made of
// real spiral blocks; a clipping plane cuts it in half, and moving that plane away gives the whole igloo for the outside shots.
// Set B: a block of snow up close, then the puffy coat.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, shapeOf, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';
import { mergeGeometries } from '../../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, PI = Math.PI;
  const R0 = 2.5, R1 = 3.05, BY = 0.62, FY = -0.15, PIT = -1.15, D2 = PI / 14, PH = 0.13;   // dome radii, bench, floor, bottom of the entrance, one turn's climb, half the vent
  const A = K.group(), B = K.group(); ctx.camera.near = 1;
  ctx.lights.hemi.groundColor.set('#b9d3f2'); ctx.lights.hemi.color.set('#ffffff'); ctx.lights.sun.color.set('#fff3dd');

  // ---------- a bright winter sky and mountains (it was night until Dec 27, 2026: dark openings lost over half of the viewers) ----------
  K.studio('#1579ec', '#a5dcff', A, { w: 900, h: 92, y: 26, z: -190 }); scene.background = new THREE.Color('#a5dcff'); scene.fog.color.set('#c4e6fb'); scene.fog.near = 70; scene.fog.far = 420;
  { const R = rng(5), st = instanced(ctx, new THREE.CircleGeometry(1, 8), basic({ color: '#ffffff', fog: false }), 130); A.add(st.mesh); st.mesh.visible = false; for (let i = 0; i < 130; i++) st.set(i, (R() - 0.5) * 130, 26 + R() * 80, -186, 0.12 + 0.26 * R() ** 2); st.done(); }
  const auTex = K.canvasTex(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,0.3)'); q.addColorStop(0.88, 'rgba(255,255,255,0.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const aurora = [['#2df59a', 50, 34, -178, 0, 0], ['#7a5cff', 64, 30, -180, 2, 0], ['#24b8ff', 40, 18, -176, 4, 0]].map(([c, y, h, z, ph, o]) => { const g = new THREE.PlaneGeometry(190, h, 90, 1), m = new THREE.Mesh(g, basic({ map: auTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(0, y, z); A.add(m); return { g, base: g.attributes.position.array.slice(), ph }; });
  { const R = rng(8); for (let i = 0; i < 11; i++) { const w = 34 + R() * 34, h = 9 + R() * 11, x = (i - 5) * 21 + R() * 10, z = -140 - i * 1.5; K.flat([[-w / 2, 0], [-w * 0.24, h * 0.55], [-w * 0.12, h * 0.6], [0, h], [w * 0.16, h * 0.58], [w * 0.27, h * 0.44], [w / 2, 0]], basic({ color: ['#84b2e2', '#95bfe9', '#78a7da'][i % 3], fog: false, side: THREE.DoubleSide }), x, -1, z, A); K.flat([[-w * 0.06, h * 0.8], [0, h], [w * 0.08, h * 0.79], [w * 0.03, h * 0.7], [-w * 0.02, h * 0.75]], basic({ color: '#a9c2f2', fog: false, side: THREE.DoubleSide }), x, -1, z + 0.3, A); } }

  // ---------- snow ground, cut at z = 0 ----------
  const snow = lib.std({ color: '#e6efff', roughness: 0.95 }), G = (x0, x1, y1, z0, z1, m = snow, parent = A, y0 = -6) => K.box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
  G(-90, 90, 0, -180, -2.5); G(-90, 0.35, 0, -2.5, 0); G(0.35, 1.35, FY, -2.5, 0); G(1.35, 2.5, FY, -2.5, -0.7); G(2.5, 5.05, 0, -2.5, -0.7); G(1.35, 4.55, PIT, -0.7, 0); G(4.55, 5.05, -0.55, -0.7, 0); G(5.05, 90, 0, -2.5, 0);
  const inMat = lib.std({ color: '#e6efff', roughness: 0.95, emissive: '#ff8a3a', emissiveIntensity: 0 });
  const benchG = (() => { const p = [[0.35, 0], [0.35, Math.sqrt(R0 * R0 - 0.1225)]], a0 = Math.acos(0.35 / R0); for (let k = 1; k <= 16; k++) { const a = lerp(a0, PI, k / 16); p.push([R0 * Math.cos(a), R0 * Math.sin(a)]); } const g = new THREE.ExtrudeGeometry(shapeOf(p), { depth: BY, bevelEnabled: false }); g.rotateX(-PI / 2); return K.add(g, inMat, 0, 0, 0, A); })();
  const faceTex = K.canvasTex(256, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffffff'); q.addColorStop(0.03, '#dff1ff'); q.addColorStop(0.08, '#a9d8ff'); q.addColorStop(0.15, '#74bdfb'); q.addColorStop(0.5, '#4a9ff0'); q.addColorStop(1, '#2f7fdc'); g.fillStyle = q; g.fillRect(0, 0, w, h); const R = rng(4); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '120,155,215'},0.16)`; g.fillRect(0, 30 + i * 13 + R() * 7, w, 2 + R() * 3); } for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(R() * w, R() * h, 0.8 + R() * 1.6, 0, 7); g.fill(); } }, true);
  faceTex.repeat.set(1 / 6, 1 / 14.62); faceTex.offset.set(0, 14 / 14.62);
  const C = K.group(0, 0, 0, A), faceMat = basic({ map: faceTex });
  K.flat([[-40, 0], [-R0, 0], [-R0, BY], [0.35, BY], [0.35, FY], [1.35, FY], [1.35, PIT], [4.55, PIT], [4.55, -0.55], [5.05, -0.55], [5.05, 0], [40, 0], [40, -14], [-40, -14]], faceMat, 0, 0, 0.012, C);
  const seaTex = K.canvasTex(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3cc4f7'); q.addColorStop(0.3, '#1787dd'); q.addColorStop(1, '#0a479f'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const sea = K.group(0, 0, 0, C), SEA = -1.95, wavy = x => SEA + 0.07 * Math.sin(x * 1.7) + 0.05 * Math.sin(x * 3.9 + 1), T0 = tl.duration, lap = (x0, n, t) => ((x0 + 9 + n * 18 * t / T0) % 18 + 18) % 18 - 9;
  { const top = []; for (let i = 0; i <= 120; i++) top.push([-15 + i * 0.25, wavy(-15 + i * 0.25)]); K.flat([...top.map(([x, y]) => [x, y + 0.1]), [15, -3], [-15, -3]], basic({ color: '#e9f8ff' }), 0, 0, 0.018, sea); const pts = [...top, [15, -8], [-15, -8]], g = K.flat(pts, basic({ map: seaTex }), 0, 0, 0.024, sea).geometry, a = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < a.count; i++) uv.setXY(i, 0.5, clamp01((a.getY(i) + 5.4) / (SEA + 5.4))); }
  const rays = [-4.4, -1.6, 2.2, 4.9].map((x, i) => { const w = 0.35 + 0.2 * (i % 2); return K.flat([[x, SEA], [x + w, SEA], [x + w - 1.1, -6], [x - 1.5, -6]], basic({ color: '#ffffff', transparent: true, opacity: 0.13, depthWrite: false }), 0, 0, 0.03, sea); });
  const fishP = []; for (let i = 0; i <= 14; i++) { const a = 0.5 + (2 * PI - 1.0) * i / 14; fishP.push([0.5 * Math.cos(a) * -1, 0.27 * Math.sin(a)]); }
  const fish = Array.from({ length: 13 }, (_, i) => { const g = K.group(0, 0, 0, sea), c = ['#ffb021', '#ff6a4a', '#ffe14d', '#ff86b8'][i % 4]; K.flat([...fishP, [-0.82, 0.26], [-0.7, 0], [-0.82, -0.26]].map(([x, y]) => [x, y]), basic({ color: c, side: THREE.DoubleSide }), 0, 0, 0, g); K.add(new THREE.CircleGeometry(0.055, 12), basic({ color: '#10131c', side: THREE.DoubleSide }), 0.27, 0.07, 0.01, g); K.add(new THREE.CircleGeometry(0.055, 12), basic({ color: '#10131c', side: THREE.DoubleSide }), 0.27, 0.07, -0.01, g); return { g, x: -9 + i * 1.385, y: -2.5 - 2.6 * ((i * 0.618) % 1), n: (i % 3 ? 1 : -1) * (2 + i % 2), s: 0.5 + 0.35 * ((i * 0.37) % 1), z: 0.05 + 0.02 * i }; });
  const seal = K.group(0, 0, 0.75, sea), sk = lib.std({ color: '#8496ad', roughness: 0.45 }), belly = lib.std({ color: '#e3ebf4', roughness: 0.5 }), dark = '#10131c';
  { const e = (r, c, x, y, z, a, b, d, rz = 0) => { const m = K.ball(r, c, x, y, z, seal, 26); m.scale.set(a, b, d); m.rotation.z = rz; return m; }; e(1, sk, 0, 0, 0, 1.0, 0.43, 0.44); e(1, belly, 0.12, -0.1, 0.03, 0.82, 0.36, 0.42); e(0.36, sk, 0.98, 0.13, 0, 1, 1, 1); e(0.19, belly, 1.24, 0.03, 0, 1, 0.85, 1.25); e(0.07, dark, 1.41, 0.1, 0, 1, 0.8, 1.2); for (const q of [-1, 1]) e(0.07, dark, 1.16, 0.25, 0.2 * q, 1, 1, 1); for (const [x, y, r] of [[-0.3, 0.2, 0.1], [0.15, 0.27, 0.07], [-0.55, 0.12, 0.07]]) e(r, '#6a7c94', x, y, 0.36, 1.2, 0.8, 0.3); }
  const flips = [[0.45, -0.3, 0.3, 0.42, 0.13], [-1.12, 0.05, 0.1, 0.4, 0.12], [-1.1, -0.08, -0.1, 0.36, 0.11]].map(([x, y, z, a, b], i) => { const g = K.group(x, y, z, seal), m = K.ball(1, i ? sk : '#6a7c94', i ? -a * 0.7 : -a * 0.6, i ? 0 : -0.12, 0, g, 18); m.scale.set(a, b, 0.16); return g; });
  const bub = instanced(ctx, new THREE.CircleGeometry(1, 14), basic({ color: '#d6f5ff', transparent: true, opacity: 0.8, depthWrite: false }), 16); sea.add(bub.mesh);
  const sealAt = t => [lap(-1.9, 2, t), -3.35 + 0.32 * Math.sin(2 * PI * 6 * t / T0 + 0.5)];
  const swim = t => {
    fish.forEach((f, i) => { const x = lap(f.x, f.n, t); f.g.position.set(x, f.y + 0.1 * Math.sin(2 * PI * (9 + i % 4) * t / T0 + i), f.z); f.g.scale.set(f.s * (f.n < 0 ? -1 : 1), f.s, 1); f.g.rotation.z = 0.1 * Math.sin(2 * PI * 30 * t / T0 + i * 2); });
    const [x, y] = sealAt(t), w = Math.sin(2 * PI * 36 * t / T0); seal.position.set(x, y, 0.75); seal.scale.setScalar(0.78); seal.rotation.set(0, -0.12, 0.14 * Math.cos(2 * PI * 6 * t / T0 + 0.5) + 0.05 * w); flips.forEach((f, i) => { f.rotation.z = i ? 0.35 * w * (i === 1 ? 1 : 0.8) : 0.5 + 0.35 * w; });
    for (let i = 0; i < 16; i++) { const u = (t * 30 / T0 * 0.6 + i / 16) % 1, [bx, by] = sealAt(t - u * T0 / 18), yy = by + 0.2 + 1.25 * u; if (yy > SEA - 0.05) { bub.hide(i); continue; } bub.set(i, bx + 1.1 + 0.07 * Math.sin(i * 3 + u * 9), yy, 0.9, 0.035 + 0.05 * ((i * 0.37) % 1)); } bub.done();
  };
  // the snow that gets dug out of the entrance: clipped at the height the digging has reached
  const digP = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), fill = K.group(0, 0, 0, C); K.flat([[1.35, PIT], [1.35, FY], [2.5, FY], [2.5, 0], [5.05, 0], [5.05, -0.55], [4.55, -0.55], [4.55, PIT]], basic({ map: faceTex, clippingPlanes: [digP] }), 0, 0, 0.013, fill);
  const lids = [[1.36, 2.5, FY], [2.5, 4.54, 0], [4.56, 5.04, 0]].map(([a, b, top]) => ({ m: K.box(b - a, 0.05, 0.68, snow, (a + b) / 2, 0, -0.345, fill), top, b }));

  // ---------- the dome: one long spiral of blocks ----------
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), clip = { side: THREE.DoubleSide, clippingPlanes: [cut], clipShadows: true };
  const snowD = lib.std({ color: '#eaf2ff', roughness: 0.95, ...clip }), innerM = lib.std({ color: '#dbe6ff', roughness: 0.9, emissive: '#ff8230', emissiveIntensity: 0, ...clip }), shellM = lib.std({ color: '#8fadde', roughness: 1, ...clip });
  const P3 = (a, e, r) => [r * Math.cos(e) * Math.cos(a), r * Math.sin(e), r * Math.cos(e) * Math.sin(a)], turn = a => D2 * a / (2 * PI);
  const geoOf = (a0, a1, lo, hi, nu, parts) => {
    const nv = 3, pos = [], ix = [], at = (u, v, r) => { const a = lerp(a0, a1, u); return P3(a, lerp(lo(a), hi(a), v), r); };
    const grid = f => { const b = pos.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = b + i * (nv + 1) + j; ix.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); } };
    if (parts === 'in') grid((u, v) => at(u, v, R0)); else { grid((u, v) => at(u, v, R1)); for (const e of [0, 1]) { grid((u, v) => at(u, e, lerp(R0, R1, v))); grid((u, v) => at(e, u, lerp(R0, R1, v))); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const gap = 0.011, spec = []; { let a = 0.3; while (turn(a) < 1.34) { const c = Math.cos(Math.max(0, turn(a) - D2 / 2)), w = Math.min(1.3, 1.02 / (R1 * Math.max(0.16, c))), g = gap / Math.max(0.2, c); spec.push([a + g, a + w - g, q => Math.max(0, turn(q) - D2) + gap, q => Math.max(turn(q) - gap, Math.max(0, turn(q) - D2) + gap + 0.01), a + w / 2]); a += w; } spec.last = a; }
  const aE = spec.last, capS = [aE - 2 * PI + 0.02, aE - 0.02, q => turn(q) + gap, () => PI / 2 - PH, 0], all = [...spec, capS];
  const domeG = K.group(0, 0, 0, A), mesh = (g, m, p) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  mesh(mergeGeometries(all.map((s, i) => geoOf(s[0], s[1], s[2], s[3], i === spec.length ? 40 : 6, 'out'))), snowD, domeG); mesh(mergeGeometries(all.map((s, i) => geoOf(s[0], s[1], s[2], s[3], i === spec.length ? 40 : 6, 'in'))), innerM, domeG);
  const shell = mesh(new THREE.SphereGeometry(R1 - 0.12, 56, 18, 0, 2 * PI, PH, PI / 2 - PH), shellM, domeG); shell.castShadow = false;
  // the round plug in the top (it comes out for the vent)
  const plug = K.group(0, 0, 0, A); mesh(geoOf(0, 2 * PI, () => PI / 2 - PH + 0.004, () => PI / 2, 30, 'out'), snowD, plug); mesh(geoOf(0, 2 * PI, () => PI / 2 - PH + 0.004, () => PI / 2, 30, 'in'), innerM, plug);
  // the cut edge of the wall, block by block
  const sect = (e0, e1, r0, r1, c, z, parent = C, n = 8) => { const p = []; for (let k = 0; k <= n; k++) { const e = lerp(e0, e1, k / n); p.push([r1 * Math.cos(e), r1 * Math.sin(e)]); } for (let k = n; k >= 0; k--) { const e = lerp(e0, e1, k / n); p.push([r0 * Math.cos(e), r0 * Math.sin(e)]); } return K.flat(p, c, 0, 0, z, parent); };
  const edge = basic({ color: '#f4f8ff', side: THREE.DoubleSide }), seam = basic({ color: '#8fb0e4', side: THREE.DoubleSide }), topR = PI / 2 - PH;
  sect(0, topR, R0, R1, seam, 0.010, C, 40); sect(PI - topR, PI, R0, R1, seam, 0.010, C, 40);
  { const r = [0, 1, 2, 3, 4, 5].map(n => n * D2).concat(topR), l = [0].concat([0.5, 1.5, 2.5, 3.5, 4.5, 5.5].map(n => n * D2), topR); for (let i = 0; i + 1 < r.length; i++) sect(r[i] + 0.008, r[i + 1] - 0.008, R0 + 0.02, R1 - 0.02, edge, 0.018); for (let i = 0; i + 1 < l.length; i++) sect(PI - l[i + 1] + 0.008, PI - l[i] - 0.008, R0 + 0.02, R1 - 0.02, edge, 0.018); }
  const plugF = K.group(0, 0, 0, plug); sect(topR + 0.006, PI - topR - 0.006, R0, R1, edge, 0.018, plugF);

  // ---------- the tunnel ----------
  const tun = [0, 1, 2].map(k => { const g = K.group(0, 0, 0, A), x0 = 2.96 + k * 0.63, s = new THREE.Shape(); s.absarc(0, 0, 0.98, 0, PI, false); s.lineTo(-0.68, 0); s.absarc(0, 0, 0.68, PI, 0, true); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 20 }); e.rotateY(PI / 2); mesh(e, snowD, g).position.x = x0; const f = K.flat(k ? [[x0, 0.68], [x0 + 0.6, 0.68], [x0 + 0.6, 0.98], [x0, 0.98]] : [[2.99, 0.68], [x0 + 0.6, 0.68], [x0 + 0.6, 0.98], [2.905, 0.98]], edge, 0, 0, 0.018, g); return { g, f }; });

  // ---------- the front half of the ground, for the outside shots ----------
  const F = K.group(0, 0, 0, A); G(-90, 90, 0, 0, 60, snow, F); G(1.2, 5.06, 0, -0.71, 0, snow, F, -0.3); const flr = G(0.35, 2.52, -0.002, -2.5, -0.7, snow, F, -0.3); K.box(2.2, 0.12, 0.9, '#5f86cc', 5.4, 0.0, 0, F).visible = false;

  // ---------- ducks ----------
  const wrap = (parent, coatC = '#12a866', hatC = '#2f7bff') => {
    const d = makeDuck(ctx), g = d.group; g.children.slice(-3).forEach(m => { m.visible = false; }); parent.add(g);
    const hat = K.group(0.2, 0.845, 0, g); hat.scale.setScalar(0.9); K.add(new THREE.SphereGeometry(0.24, 26, 12, 0, 2 * PI, 0, PI / 2), hatC, 0, 0, 0, hat); const rim = K.add(new THREE.TorusGeometry(0.222, 0.055, 10, 30), '#ffffff', 0, 0.02, 0, hat); rim.rotation.x = PI / 2; K.ball(0.09, '#ffffff', 0, 0.28, 0, hat, 14);
    const coat = K.group(0, 0, 0, g), cm = lib.std({ color: coatC, roughness: 0.5 }); for (const [y, r, x] of [[0.1, 0.25, 0], [0.235, 0.3, 0], [0.37, 0.27, 0]]) { const m = K.add(new THREE.TorusGeometry(r, 0.1, 14, 34), cm, x, y, 0, coat); m.rotation.x = PI / 2; m.scale.set(1.25, 1, 1); } const fur = K.add(new THREE.TorusGeometry(0.17, 0.06, 10, 26), '#ffffff', 0.16, 0.5, 0, coat); fur.rotation.x = PI / 2;
    const shades = K.group(0, 0, 0, g); for (const s of [-1, 1]) K.rbox(0.05, 0.12, 0.16, 0.02, '#14161c', 0.43, 0.78, 0.1 * s, shades); K.box(0.04, 0.035, 0.12, '#14161c', 0.44, 0.8, 0, shades); shades.visible = false;
    return { ...d, g, hat, coat, shades };
  };
  const duck = wrap(A), mug = K.group(0.66, 0.36, 0.12, duck.g); K.cyl(0.12, 0.1, 0.22, '#ff3f6c', 0, 0, 0, mug, 20); K.cyl(0.1, 0.1, 0.02, '#6b3f22', 0, 0.105, 0, mug, 20); const steam = K.smoke({ n: 9, color: '#ffffff', opacity: 0.6, seed: 5, parent: A });
  const spade = K.group(0.62, 0.42, 0.18, duck.g); K.cyl(0.03, 0.03, 0.95, '#8a5a34', 0, 0.1, 0, spade, 10); K.rbox(0.3, 0.36, 0.05, 0.03, '#c3ccd8', 0, -0.5, 0, spade).rotation.y = PI / 2;
  const out = makeDuck(ctx), lean = K.group(0, 0, 0, A); out.group.children.slice(-3).forEach(m => { m.visible = false; }); lean.add(out.group); { const s = K.add(new THREE.TorusGeometry(0.17, 0.06, 10, 26), '#ff3f55', 0.18, 0.56, 0, out.group); s.rotation.x = PI / 2; K.box(0.1, 0.3, 0.05, '#ff3f55', 0.24, 0.4, 0.2, out.group); }
  const ice = K.group(0.03, 0, 0, out.group), iceM = lib.std({ color: '#3fb6ff', transparent: true, opacity: 0.5, roughness: 0.06, emissive: '#4fb8ff', emissiveIntensity: 0.35, depthWrite: false }); { const m = K.rbox(1.32, 1.28, 1.0, 0.09, iceM, 0, 0.6, 0, ice); m.renderOrder = 3; for (const [x, w, r] of [[-0.38, 0.1, 0.5], [-0.2, 0.05, 0.5], [0.42, 0.07, 0.5]]) { const q = K.rect(w, 0.85, basic({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), x, 0.6, 0.52, ice); q.rotation.z = -r; q.renderOrder = 4; } for (let i = 0; i < 6; i++) { const c = K.add(new THREE.ConeGeometry(0.055, 0.2 + 0.08 * (i % 3), 8), '#dff6ff', -0.5 + i * 0.2, -0.02, 0.44, ice); c.rotation.x = PI; c.position.y = 0.0; c.visible = false; } }
  const crack = K.burst({ n: 34, color: '#d9f4ff', size: 0.07, speed: 3, g: 5, life: 0.7, seed: 8, parent: A }), quest = K.tag('?', { h: 0.95, color: '#ffe14d', parent: A });

  // ---------- air, water, ice ----------
  const glowW = K.glow('#ff8f35', 4.6, -0.35, 1.35, 0.05, A), rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), basic({ color: '#ffc27a', transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 5; A.add(m); return m; });
  const poolC = K.rect(3.2, 1, basic({ color: '#2f8cff', transparent: true, opacity: 0.5, depthWrite: false }), 2.95, PIT, 0.07, C, 'bottom'); poolC.renderOrder = 3;
  const NC = 110, coldI = instanced(ctx, new THREE.SphereGeometry(1, 12, 9), basic({ color: '#a9dcff', transparent: true, opacity: 0.82, depthWrite: false }), NC), cR = rng(12), cP = []; A.add(coldI.mesh); coldI.mesh.renderOrder = 4;
  while (cP.length < NC) { const x = (cR() - 0.5) * 4.6, y = -0.05 + cR() * 2.4; if (Math.hypot(x, y) > 2.25 || (x < 0.4 && y < BY + 0.1)) continue; const fl = (x < 0.35 ? BY : FY) + 0.1 + 0.28 * cR() ** 2, tx = 1.5 + cR() * 2.9, ty = PIT + 0.1 + cR() * 0.82; cP.push({ p: [[x, y], [x, fl]], q: (x < 0.35 ? [[x, fl], [0.42, BY + 0.12], [0.5, FY + 0.15], [1.42, FY + 0.12], [1.6, ty + 0.1], [tx, ty]] : x < 1.35 ? [[x, fl], [1.42, FY + 0.12], [1.6, ty + 0.1], [tx, ty]] : [[x, fl], [x, ty + 0.1], [tx, ty]]), s: 0.05 + 0.075 * cR(), d: cR() * 0.5, ph: cR() * 6 }); }
  const along = (P, k) => { let L = 0; const l = []; for (let i = 0; i + 1 < P.length; i++) { const d = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); l.push(d); L += d; } let s = clamp01(k) * L; for (let i = 0; i < l.length; i++) { if (s <= l[i] || i === l.length - 1) { const f = l[i] ? Math.min(1, s / l[i]) : 1; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; } s -= l[i]; } return P[P.length - 1]; };
  const NW = 80, warmI = instanced(ctx, new THREE.SphereGeometry(1, 12, 9), basic({ color: '#ffb054', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), NW), wR = rng(21), wP = []; A.add(warmI.mesh); warmI.mesh.renderOrder = 4;
  while (wP.length < NW) { const x = (wR() - 0.5) * 4.2, y = 1.15 + wR() * 1.2; if (Math.hypot(x, y) > 2.18) continue; wP.push({ x, y, x0: -1.9 + wR() * 3.6, y0: BY + 0.1 + wR() * 0.4, s: 0.05 + 0.075 * wR(), d: wR() * 0.7, ph: wR() * 6 }); }
  const NDR = 30, dropI = instanced(ctx, new THREE.SphereGeometry(1, 12, 9), lib.std({ color: '#7fd0ff', roughness: 0.1, emissive: '#4fb0ff', emissiveIntensity: 0.6 }), NDR); A.add(dropI.mesh);
  const iceR = Array.from({ length: 36 }, (_, i) => { const m = sect(i / 36 * PI, (i + 1) / 36 * PI + 0.002, R0 - 0.13, R0 + 0.01, basic({ color: '#59d3ff', side: THREE.DoubleSide, toneMapped: false }), 0.022, C, 3); return { m, k: Math.abs((i + 0.5) / 18 - 1) }; }), iceS = mesh(new THREE.SphereGeometry(R0 - 0.03, 48, 16, 0, 2 * PI, PH, PI / 2 - PH), lib.std({ color: '#8fe0ff', roughness: 0.08, transparent: true, opacity: 0, emissive: '#3fb4ff', emissiveIntensity: 0.4, depthWrite: false, ...clip }), A); iceS.castShadow = false;
  const spark = K.glows(16, '#ffffff', A);
  const airShape = [[1.35, PIT], [4.55, PIT], [4.55, -0.55], [5.05, -0.55], [5.05, 0], [4.8, 0], [4.8, 0.68], [2.98, 0.68], [3.04, 0], [R0, 0]]; for (let k = 1; k <= 30; k++) { const e = lerp(0, PI - Math.asin(BY / R0), k / 30); airShape.push([(R0 - 0.01) * Math.cos(e), (R0 - 0.01) * Math.sin(e)]); } airShape.push([0.35, BY], [0.35, FY], [1.35, FY]);
  const haze = K.flat(airShape, basic({ color: '#6d5a86', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0.9, C); haze.renderOrder = 5; const stale = K.smoke({ n: 26, color: '#8d7aa8', opacity: 0.55, seed: 14, parent: A }), fresh = K.dots(new THREE.CatmullRomCurve3([[5.6, 0.5, 0.3], [4.75, 0.05, 0.3], [3.8, -0.5, 0.3], [2.4, -0.6, 0.3], [1.6, 0.0, 0.3], [0.9, 0.9, 0.3], [0.2, 1.7, 0.3], [0, 2.4, 0.3]].map(p => new THREE.Vector3(...p))), 26, { r: 0.075, color: '#bff0ff', parent: A });
  const pole = K.rod(0.05, '#8a5a34', A), pop = K.burst({ n: 40, color: '#ffffff', size: 0.1, speed: 4, g: 9, life: 0.9, up: 0.9, seed: 31, parent: A }), clods = [0, 1, 2].map(i => K.burst({ n: 22, color: '#ffffff', size: 0.11, speed: 3.6, g: 10, life: 0.6, up: 1.0, seed: 60 + i, parent: A })), thud = [0, 1].map(i => K.burst({ n: 40, color: '#ffffff', size: 0.1, speed: 3.4, g: 7, life: 0.8, up: 0.35, flat: 1, seed: 70 + i, parent: A })), dust = K.burst({ n: 40, color: '#ffffff', size: 0.06, speed: 1.2, g: 3, life: 0.9, up: 0, flat: 1, seed: 90, parent: A });
  // blizzard
  const NF = 190, flk = instanced(ctx, new THREE.BoxGeometry(1, 1, 1), basic({ color: '#ffffff', transparent: true, opacity: 0.92 }), NF), fR = rng(33), fP = Array.from({ length: NF }, () => [fR() * 26, fR() * 14, -16 + fR() * 18, 6 + fR() * 7, 0.022 + 0.02 * fR(), fR() * 6]); A.add(flk.mesh);
  // thermometers
  const thermo = (x, y, c) => { const g = K.group(x, y, 0.35, A); K.rbox(0.42, 1.55, 0.1, 0.18, '#ffffff', 0, 0.55, 0, g); K.rect(0.13, 1.15, '#d5dce8', 0, 0.62, 0.06, g); const q = basic({ color: c, toneMapped: false }), col = K.rect(0.13, 1.15, q, 0, 0.045, 0.065, g, 'bottom'); const b = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), q); b.position.set(0, 0.0, 0.07); g.add(b); return { g, col, q }; };
  const tOut = thermo(-3.45, 1.7, '#2f8cff'), tIn = thermo(1.0, 0.35, '#ff3f3f'), lOut = makeLabel(ctx, { height: 0.72, color: '#9fdcff' }), lIn = makeLabel(ctx, { height: 0.78, color: '#ffc06a' }), tagW = K.tag('100° warmer', { h: 1.05, color: '#ffe14d', parent: A });
  const T = (s, h, color = '#ffe14d') => K.tag(s, { h, color, parent: A }), tagEnt = T('door', 0.72), tagIce = T('ice', 0.8, '#8fe6ff'), tagHole = T('hole', 0.72);
  // the little stone lamp on the bench
  const lamp = K.group(0.02, BY, -0.1, A); K.lathe([[0, 0], [0.2, 0], [0.3, 0.1], [0.32, 0.16], [0.27, 0.16], [0.22, 0.09], [0, 0.08]], '#6a7180', 0, 0, 0, lamp); K.cyl(0.23, 0.23, 0.02, '#f3c96b', 0, 0.12, 0, lamp, 24); const flame = K.fire(0, 0.12, 0, 0.3, lamp);

  // ---------- set B: snow up close, and the puffy coat ----------
  K.studio('#1f55c4', '#8fc4ff', B, { z: -9, y: 0 });
  const blk = K.group(0, -0.42, 0, B); K.rbox(3.5, 2.05, 1.3, 0.2, lib.std({ color: '#f1f6ff', roughness: 0.9 }), 0, 0, -0.66, blk);
  const pk = []; { const R = rng(17); for (let n = 0; n < 9000 && pk.length < 150; n++) { const r = n < 60 ? 0.24 + R() * 0.08 : n < 900 ? 0.13 + R() * 0.07 : n < 3500 ? 0.075 + R() * 0.04 : 0.045 + R() * 0.02, x = (R() - 0.5) * (3.14 - 2 * r), y = (R() - 0.5) * (1.7 - 2 * r); if (pk.every(q => Math.hypot(q.x - x, q.y - y) > q.r + r + 0.022)) pk.push({ x, y, r, d: Math.abs(x) / 1.6 * 0.25 + R() * 0.2, ph: R() * 6 }); } }
  const pkI = instanced(ctx, new THREE.CircleGeometry(1, 30), basic({ color: '#3f97f2' }), pk.length), pkD = instanced(ctx, new THREE.CircleGeometry(1, 14), basic({ color: '#d8f1ff', toneMapped: false }), pk.length * 2); blk.add(pkI.mesh, pkD.mesh);
  const flTex = K.canvasTex(128, 128, g => { g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = 'round'; g.translate(64, 64); for (let k = 0; k < 6; k++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -54); g.moveTo(0, -34); g.lineTo(15, -48); g.moveTo(0, -34); g.lineTo(-15, -48); g.stroke(); } });
  const bigF = Array.from({ length: 24 }, (_, i) => { const m = K.rect(1, 1, basic({ map: flTex, transparent: true, opacity: 0.55 + 0.4 * ((i * 0.37) % 1), depthWrite: false }), 0, 0, -3 - (i % 5) * 0.5, B); m.scale.setScalar(0.45 + 0.75 * ((i * 0.618) % 1)); return m; });
  const tagAir = K.tag('trapped air', { h: 0.62, color: '#ffe14d', parent: B }), bigD = wrap(B), feath = K.burst({ n: 46, color: '#ffffff', size: 0.075, speed: 3.6, g: 3, life: 1.1, up: 0.3, seed: 41, parent: B });

  const cosy = K.glow('#ff9a3c', 6.5, 0, -0.7, -0.9, B);

  // =============== timing and camera ===============
  const OX = 3.95, TOP = 1.0, tFall = 0.36, tTr = W('air', 'mostly') - 0.1, tCoat = W('air', 'like') - 0.12, tPuff = W('air', 'puffy') - 0.02, tKeep = W('air', 'heat') - 0.1, tOnly = W('temp', 'only') - 0.15, tStg = W('strong', 'its') - 0.1, tHeat = W('temp', 'heat') - 0.1, tLamp = W('temp', 'little') - 0.05, tDig = W('door', 'door') - 0.25, tDug = W('door', 'floor') - 0.1, tCold = W('door', 'so') - 0.1, tSink = W('door', 'sinks') - 0.15, tPool = W('door', 'there') - 0.25;
  const tDrip = W('but', 'melt') + 0.02, tDoes = W('does', 'thats') - 0.05, t60 = W('warm', 'hundred') - 0.08, tWall = W('warm', 'walls') - 0.12, tMelt = W('warm', 'melt') - 0.1, tBlue = W('ice', 'behind') - 0.05, tFrz = W('ice', 'all') - 0.05, tStr = W('ice', 'ice'), tLand = W('strong', 'person') + 0.02, tLand2 = W('strong', 'roof') + 0.02, tPoke = W('vent', 'hole') - 0.02, tFrost = W('end', 'asks') + 0.12;
  const wide = { pos: [1.6, 3.4, 22.2], look: [0.85, 1.75, -0.5], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, ...wide, blend: 0.01, push: 0.16 },
    { at: 'but', pos: [0.0, 3.4, 16.2], look: [-0.25, 2.45, 0], fov: 34, blend: 0.5, push: 0.06 },
    { at: 'does', pos: [-0.5, 2.9, 11.6], look: [-0.55, 2.25, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'temp', pos: [0.0, 4.2, 24.4], look: [-0.5, 2.25, 0], fov: 34, blend: 0.01, push: 0.04 },
    { at: tOnly, offset: 0, pos: [0.5, 2.9, 14.6], look: [0.3, 2.05, 0], fov: 34, blend: 0.4, push: 0.06 },
    { at: 'air', pos: [0, 0.7, 14], look: [0, 0.62, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'door', pos: [1.9, 2.6, 18.8], look: [1.35, 1.2, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'warm', pos: [0.0, 4.2, 24.0], look: [-0.5, 2.25, 0], fov: 34, blend: 0.45, push: 0.04 },
    { at: tWall, offset: 0, pos: [0.1, 3.3, 16.8], look: [-0.05, 2.6, 0], fov: 34, blend: 0.4, push: 0.06 },
    { at: 'ice', pos: [-1.2, 3.8, 11.8], look: [-1.05, 2.85, 0], fov: 34, blend: 0.45, push: 0.03 },
    { at: tFrz + 0.1, offset: 0, pos: [0.1, 3.3, 17.0], look: [-0.05, 2.6, 0], fov: 34, blend: 0.6, push: 0.05 },
    { at: tStg, offset: 0, pos: [4.4, 5.4, 16.4], look: [0.1, 4.95, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'vent', pos: [0.5, 5.0, 17.8], look: [0.1, 4.05, 0], fov: 34, blend: 0.01, push: 0.04 },
    { at: 'end', ...wide, blend: 0.01, push: 0 },
  ]);
  const icy = new THREE.Color('#8fc4ff'), cosyC = new THREE.Color('#ffe9d2'), coldW = new THREE.Color('#bcd4ff'), warmW = new THREE.Color('#ff8a3d'), warmB = new THREE.Color('#ffc27e'), cream = new THREE.Color('#ffd9a6');

  return t => {
    const beat = tl.lines.reduce((b, l) => (t >= (l.beat === 'strong' ? tStg : l.start - 0.2) ? l.beat : b), 'hook'), is = (...q) => q.includes(beat), hook = is('hook'), end = is('end'), whole = is('strong'), early = is('but', 'does'), cosyIn = hook || end || early; ctx.shake = 0;
    B.visible = is('air'); A.visible = !B.visible; cut.constant = whole ? 100 : 0; C.visible = !whole; F.visible = whole; snow.color.set(whole ? '#7fb2ec' : '#a9d2f8');
    ctx.lights.hemi.intensity = B.visible ? 2.1 : 1.7; ctx.lights.sun.intensity = B.visible ? 3.2 : 2.5; ctx.lights.fill.intensity = B.visible ? 1.0 : 0.7;

    if (B.visible) {
      bigF.forEach((m, i) => { const u = (i * 0.618) % 1, w = (i * 0.414 + 0.13) % 1; m.position.x = (u - 0.5) * 8 + 0.3 * Math.sin(t * 1.4 + i); m.position.y = 6.5 - ((w * 13 + t * (0.8 + 0.7 * u)) % 13); m.rotation.z = t * (u - 0.5) * 2 + i; });
      const off = smooth(tCoat, tCoat + 0.28, t); blk.position.set(0, -0.42 + 7 * off * off, 0); blk.rotation.set(0, 0.16 * Math.sin(t * 1.3), 0.03 * Math.sin(t * 2.1)); blk.scale.setScalar(1);
      pk.forEach((p, i) => { const a = tl.start('air') + 0.05 + p.d * 1.3, k = smooth(a, a + 0.3, t), pulse = 1 + 0.05 * Math.sin(t * 5 + p.ph); if (k < 0.01) { pkI.hide(i); pkD.hide(2 * i); pkD.hide(2 * i + 1); return; } pkI.set(i, p.x, p.y, 0.02, p.r * k * pulse); for (let j = 0; j < 2; j++) { const q = p.r * 0.55, w = 5 + 3 * ((i * 7 + j * 3) % 5) / 5; pkD.set(2 * i + j, p.x + q * Math.sin(t * w + p.ph + j * 2.1), p.y + q * Math.sin(t * w * 0.83 + p.ph * 2 + j), 0.03, k * Math.min(0.045, p.r * 0.3)); } }); pkI.done(); pkD.done();
      tagAir.show(K.fade(tTr + 0.15, tTr + 0.35, tCoat, tCoat + 0.12, t), 0, -1.78, 0.8);
      const up = smooth(tCoat + 0.05, tCoat + 0.36, t), pf = smooth(tPuff, tPuff + 0.16, t), q = t - tPuff, kp = smooth(tKeep, tKeep + 0.25, t); bigD.g.visible = up > 0.01; bigD.g.position.set(0, lerp(-7, -1.95, up) + 0.12 * K.hop(tPuff, tPuff + 0.3, t) + 0.1 * kp * Math.abs(Math.sin((t - tKeep) * 9)), 0); bigD.g.rotation.set(0, -1.0 + 0.25 * Math.sin((t - tCoat) * 3), 0.05 * Math.sin(t * 9)); bigD.g.scale.setScalar(2.35);
      bigD.coat.visible = t > tPuff - 0.35; bigD.coat.scale.set(lerp(0.8, 1.06, pf) * (1 + 0.1 * Math.exp(-Math.max(0, q) * 7) * Math.sin(Math.max(0, q) * 28)), lerp(0.86, 1.02, pf), lerp(0.8, 1.1, pf) * (1 + 0.1 * Math.exp(-Math.max(0, q) * 7) * Math.sin(Math.max(0, q) * 28))); feath.at(q, 0, -1.1, 0.6); cosy.k(kp * (0.75 + 0.15 * Math.sin(t * 8)));
      lOut.set(''); lIn.set(''); return;
    }

    // ---------- sky and snowstorm ----------
    aurora.forEach(a => { const p = a.g.attributes.position; for (let i = 0; i < p.count; i++) { const x = a.base[i * 3]; p.array[i * 3 + 1] = a.base[i * 3 + 1] + 5 * Math.sin(x * 0.06 + t * 0.9 + a.ph) + 2.4 * Math.sin(x * 0.15 - t * 1.4 + a.ph * 2); } p.needsUpdate = true; });
    const wind = hook || end ? 1 : is('ice') || early ? 0.35 : 0.6; fP.forEach((f, i) => { const x = 13 - ((f[0] + t * f[3] * 1.5) % 26), y = f[1] - ((t * 1.1 + f[5]) % 2) * 0.4 + 0.3 * Math.sin(t * 2 + f[5]), z = f[2], near = z > -3.4; if ((i / NF) > wind || y < 0.12 || (near && Math.hypot(x, y) < 3.35 + (whole ? 0.3 : 0)) || (near && x > 2.6 && x < 5.2 && y < 1.2)) { flk.hide(i); return; } flk.set(i, x, y, z, 0.2 + 0.045 * f[3], 0, 0, 0.12, f[4], f[4]); }); flk.done();

    // ---------- the igloo itself ----------
    domeG.visible = benchG.visible = true; flr.visible = false; tun.forEach(q => { q.f.visible = !whole; });
    const pq = is('vent') ? t - tPoke : end || hook || early ? 9 : -1; plug.visible = !(pq > 1.2); plug.position.set(pq > 0 ? 1.5 * pq : 0, pq > 0 ? 5.2 * pq - 7 * pq * pq : 0, 0); plug.rotation.z = 0; plugF.visible = !whole; pop.at(is('vent') ? pq : -1, 0, R1, 0.2);

    // ---------- digging the door ----------
    const digK = is('door') ? smooth(tDig, tDug, t) : 1, h = lerp(0, PIT, digK); fill.visible = is('door') && digK < 0.999; digP.constant = h; lids.forEach((q, i) => { q.m.visible = !(i === 2 && h < -0.55); q.m.position.y = Math.min(q.top, h) - 0.026; });
    clods.forEach((c, i) => { const s = tDig + i * 0.3, q = t - s; c.at(is('door') && t < tDug + 0.5 ? q : -1, 1.9 + 0.7 * i, Math.min(FY, h) + 0.2, 0.2); });
    tun.forEach((q, k) => { const a = tDug - 0.35 + k * 0.12, e = is('door') ? smooth(a, a + 0.22, t) : 1; q.g.visible = e > 0.01; q.g.position.y = 3.2 * (1 - e); });

    // ---------- heat and cold ----------
    const lit = is('temp') ? smooth(tLamp, tLamp + 0.12, t) : 1; lamp.visible = !whole; flame.at(t, lit);
    const warm = cosyIn ? 0.95 + 0.05 * Math.sin(t * 6) : is('temp') ? 0.45 * smooth(tHeat, tHeat + 0.6, t) + 0.35 * lit : is('door') ? 0.55 * (1 - 0.5 * smooth(tCold, tSink, t)) + 0.35 * smooth(tPool, tPool + 0.6, t) : is('warm') ? lerp(0.85, 1, smooth(t60, t60 + 0.4, t)) : is('ice') ? 1 - 0.45 * smooth(tFrz, tFrz + 0.6, t) : is('vent') ? 0.7 : 0;
    const back = is('ice') ? smooth(tBlue, tBlue + 0.45, t) : 0; { const k = warm * (1 - 0.6 * back); innerM.color.copy(k < 0.45 ? coldW : cream).lerp(k < 0.45 ? cream : warmW, k < 0.45 ? k / 0.45 : (k - 0.45) / 0.55); innerM.emissiveIntensity = 0.22 * k; inMat.color.copy(coldW).lerp(warmB, warm); inMat.emissiveIntensity = 0.15 * warm; } if (C.visible) swim(t); glowW.k(whole ? 0 : 0.5 * warm); edge.color.set('#f4f8ff').lerp(cosyC, 0.75 * warm).lerp(icy, 0.9 * back * (0.88 + 0.12 * Math.sin(t * 9)));
    const lvl = cosyIn ? 0.85 : is('temp') ? 0.8 : is('door') ? smooth(tPool, tPool + 0.8, t) : is('warm', 'ice') ? 0.95 : 0.55; poolC.visible = lvl > 0.02; poolC.scale.y = Math.max(0.01, lvl * (1 + 0.03 * Math.sin(t * 4)));
    const heat = is('temp') && t > tHeat ? 1 : 0; rings.forEach((m, i) => { const k = ((t - tHeat) * 0.75 + i / 3) % 1; m.visible = heat > 0 && t - tHeat > i * 0.4; m.position.set(-0.95, 1.3, 0.5); m.scale.setScalar(0.65 + 0.95 * k); m.material.opacity = 0.9 * (1 - k); });
    cP.forEach((c, i) => { const on = is('door') ? smooth(tCold + c.d * 0.3, tCold + 0.15 + c.d * 0.3, t) : whole || is('vent') ? 0 : 1; if (on < 0.01) { coldI.hide(i); return; } let p; if (is('door')) { const a = smooth(tSink + c.d * 0.4, tSink + 0.35 + c.d * 0.4, t), b = smooth(tPool - 0.3 + c.d * 0.8, tPool + 0.4 + c.d * 0.8, t); p = b > 0 ? along(c.q, b) : along(c.p, a); if (b <= 0 && p[0] > 1.35 && a > 0.6) p[1] = Math.min(p[1], h + 0.12 + 0.5 * c.d); } else { p = c.q[c.q.length - 1].slice(); if (i % (hook || end || is('temp') ? 2 : 1)) { coldI.hide(i); return; } } const j = 0.05; coldI.set(i, p[0] + j * Math.sin(t * 1.7 + c.ph), p[1] + j * Math.sin(t * 2.1 + c.ph * 2), 0.25, c.s * on); }); coldI.done();
    wP.forEach((c, i) => { const s0 = tl.start('warm') - 0.2, k = is('warm') ? smooth(s0 + c.d * 0.5, s0 + 0.6 + c.d * 0.5, t) : is('ice') || cosyIn ? 1 : 0; if (k < 0.01 || (!is('warm') && i % 2)) { warmI.hide(i); return; } const u = 0.06 * Math.sin(t * 1.9 + c.ph); warmI.set(i, lerp(c.x0, c.x, k) + u, lerp(c.y0, c.y, k) + 0.05 * Math.sin(t * 2.3 + c.ph), -0.95, c.s * Math.min(1, k * 3) * (is('ice') || early ? 0.55 : 1)); }); warmI.done();

    // ---------- melting, then ice ----------
    // the drops: beads that run down the inside of the wall, and drips that fall (one of them lands on the duck)
    const dA = early ? tDrip : tMelt, wet = early ? smooth(tl.start('but') + 0.1, tDrip - 0.15, t) : is('warm') ? smooth(tWall - 0.1, tMelt, t) : is('ice') ? 1 - smooth(tFrz, tFrz + 0.35, t) : 0;
    for (let i = 0; i < NDR; i++) { if (wet < 0.02) { dropI.hide(i); continue; } if (i < 22) { const s = i % 2 ? 1 : -1, u = ((i * 0.618) % 1 + t * (0.18 + 0.1 * ((i * 3) % 4) / 4)) % 1, e = PI / 2 + s * (0.1 + 1.05 * u), r = R0 - 0.07, g = wet * Math.min(1, u * 12, (1 - u) * 12); dropI.set(i, r * Math.cos(e), r * Math.sin(e), 0.06, 0.085 * g, 0, 0, 0, 0.12 * g, 0.07); } else { const j = i - 22, x = [-0.6, 0.9, -1.6, 0.3, -1.95, 1.5, -1.1, 0.62][j], y0 = Math.sqrt(R0 * R0 - x * x) - 0.1, s = dA - 0.36 + [0, 0.12, 0.2, 0.34, 0.5, 0.62, 0.7, 0.85][j], q = t > s ? (t - s) % 1.15 : -1, land = j === 0 ? 2.05 : x < 0.35 ? BY : FY, y = y0 - 6 * q * q; if (q < 0 || y < land || (is('ice') && t - q > tFrz - 0.05)) dropI.hide(i); else dropI.set(i, x, y, 0.35, 0.075, 0, 0, 0, 0.12, 0.075); } } dropI.done();
    const ik = is('ice') ? smooth(tFrz, tFrz + 0.7, t) : is('vent') ? 1 : 0; iceR.forEach(q => { q.m.visible = ik > 0 && q.k <= ik; if (is('ice') && t > tStr - 0.05) { const b = 1 + 0.02 * Math.max(0, Math.sin((t - tStr) * 14)) * Math.exp(-(t - tStr) * 3); q.m.scale.set(b, b, 1); } else q.m.scale.set(1, 1, 1); }); iceS.visible = ik > 0 && !whole; iceS.material.opacity = 0.34 * ik * (is('ice') ? 1 : 0.45);
    const tw0 = is('does') ? smooth(W('does', 'trick') - 0.15, W('does', 'trick') + 0.05, t) * 0.8 : is('ice') ? ik : 0; for (let i = 0; i < 16; i++) { const e = PI * (0.08 + 0.84 * ((i * 0.618) % 1)), tw = Math.max(0, Math.sin(t * 7 + i * 2.4)); if (tw0 > 0.3) spark.set(i, (R0 - 0.06) * Math.cos(e), (R0 - 0.06) * Math.sin(e), 0.12, 0.62 * tw * tw0); else spark.hide(i); } spark.done(); tagIce.show(is('ice') ? smooth(tStr - 0.15, tStr + 0.05, t) : 0, 1.35, 1.5, 0.7, 1.35);

    // ---------- running out of air, and the hole ----------
    const vn = is('vent'), bad = vn ? 1 - smooth(tPoke + 0.1, tPoke + 0.85, t) : 0; haze.visible = bad > 0.01; haze.material.opacity = 0.5 * bad; stale.at(t, 0, R1 - 0.2, 0.2, { on: vn && t > tPoke ? 1 - smooth(tPoke + 0.75, tPoke + 1.05, t) * 0.6 : 0, rise: 3.6, spread: 0.32, size: 0.4, life: 1.1 }); fresh.flow(t * 4, 0, 1, vn ? smooth(tPoke + 0.15, tPoke + 0.4, t) : 0);
    pole.visible = vn && t > tPoke - 0.35 && t < tl.end('vent'); if (pole.visible) { const u = smooth(tPoke - 0.3, tPoke, t), y = lerp(1.2, R1 + 0.55, u) - 0.5 * smooth(tPoke + 0.15, tPoke + 0.4, t); pole.between([0.12, y - 2.1, 0.5], [0, y, 0.15]); }

    // ---------- the duck ----------
    const g = duck.g; g.visible = true; duck.shades.visible = mug.visible = cosyIn; steam.at(t, 0.12, BY + 1.15, 0.4, { on: hook || end ? 1 : 0, rise: 0.75, spread: 0.08, size: 0.1, life: 1.1 }); spade.visible = is('door') && t > tDig - 0.25 && t < tDug + 0.15; let cold = 0;
    if (cosyIn) { const b = t - tDrip, look = early ? smooth(tDrip + 0.15, tDrip + 0.4, t) : 0; g.position.set(-0.85, BY + 0.02 + 0.03 * Math.sin(t * 5) + (early ? 0.3 * K.hop(tDrip, tDrip + 0.32, t) + 0.16 * K.hop(tDoes, tDoes + 0.3, t) : 0), -0.35); g.rotation.set(0, -0.62 + 0.08 * Math.sin(t * 2.2) - 0.25 * look, 0.1 + 0.05 * Math.sin(t * 5) + 0.14 * look + (early && b > 0 && b < 0.4 ? 0.1 * Math.sin(b * 60) : 0)); g.scale.setScalar(1.45); }
    if (is('temp')) { const j = t < tHeat + 0.3 ? 0.035 * Math.sin(t * 46) : 0; g.position.set(-0.95 + j, BY + 0.28 * K.hop(tLamp, tLamp + 0.35, t), -0.3); g.rotation.set(0, -1.05, 0.05 * Math.sin(t * 5)); g.scale.setScalar(1.45); cold = 0.55 * (1 - smooth(tHeat, tLamp + 0.4, t)); }
    if (is('door')) { const dg = t > tDig - 0.1 && t < tDug ? 1 : 0, shv = smooth(tPool + 0.2, tPool + 0.5, t), y = Math.min(FY, h); g.position.set(1.95 + 0.03 * shv * Math.sin(t * 50), y + 0.1 * dg * Math.abs(Math.sin(t * 13)), -0.3); g.rotation.set(0, -0.9, dg * 0.14 * Math.sin(t * 13) + 0.03 * Math.sin(t * 4)); g.scale.setScalar(1.05); spade.rotation.set(0, 0, 0.5 + 0.5 * dg * Math.sin(t * 13)); cold = 0.75 * smooth(tPool, tPool + 0.7, t) + 0.3 * smooth(tCold, tSink, t) * (1 - dg); }
    if (is('warm', 'ice')) { const hit = t - tMelt; g.position.set(-0.85, BY + 0.3 * K.hop(t60, t60 + 0.4, t) + 0.24 * K.hop(tMelt, tMelt + 0.32, t), -0.3); g.rotation.set(0, -1.05 + 0.25 * smooth(tFrz, tFrz + 0.3, t), 0.05 * Math.sin(t * 5) + 0.16 * smooth(tWall, tMelt - 0.1, t) * (1 - smooth(tFrz, tFrz + 0.3, t)) + (hit > 0 && hit < 0.4 ? 0.1 * Math.sin(hit * 60) : 0)); g.scale.setScalar(1.45); }
    if (is('strong')) { const f1 = clamp01((t - tLand + 0.42) / 0.42), y = t < tLand ? lerp(R1 + 6.5, R1, f1 * f1) : R1 + 1.0 * K.hop(tLand2 - 0.42, tLand2, t), q1 = t - tLand, q2 = t - tLand2, sq = q2 > 0 ? Math.exp(-q2 * 10) : q1 > 0 ? Math.exp(-q1 * 10) : 0; g.visible = t > tLand - 0.42; g.position.set(0, y - 0.03, 0.1); g.rotation.set(0, -1.0 + 0.2 * Math.sin(t * 4), 0); g.scale.set(1.75 * (1 + 0.22 * sq), 1.75 * (1 - 0.32 * sq), 1.75 * (1 + 0.22 * sq)); ctx.shake = 0.09 * sq; }
    thud[0].at(is('strong') ? t - tLand : -1, 0, R1, 0.2); thud[1].at(is('strong') ? t - tLand2 : -1, 0, R1, 0.2); dust.at(is('strong') ? t - tLand : -1, 0, 1.4, 2.6);
    if (vn) { const woozy = bad, u = K.hop(tPoke - 0.2, tPoke + 0.25, t); g.position.set(-0.62 + 0.05 * woozy * Math.sin(t * 2.5), BY + 0.32 * u - 0.1 * woozy, -0.3); g.rotation.set(0, -0.95 + 0.35 * smooth(tPoke - 0.4, tPoke - 0.1, t), 0.22 * woozy * Math.sin(t * 3.2)); g.scale.setScalar(1.4); }
    duck.tint(vn ? '#8f7fb8' : '#6fb4ff', vn ? 0.7 * bad : cold); duck.coat.scale.set(1, 1, 1);

    // the duck outside: frozen in the opening, and freezing again on the last word
    const o = out.group; o.visible = hook || end; ice.visible = hook || t > tFrost;
    if (hook) { const u = clamp01((t + 0.12) / (tFall + 0.12)), q = t - tFall, th = 0.72 * (u * u) + (q > 0 ? 0.13 * Math.exp(-q * 6) * Math.abs(Math.sin(q * 15)) * -1 : 0), px = OX - 0.76, L = 0.76; o.rotation.set(0, -2.45, 0); lean.rotation.z = th; lean.position.set(px, TOP, 0); o.position.set(L, 0, 0.15); if (q > 0 && q < 0.25) ctx.shake = 0.05 * (1 - q / 0.25); }
    if (end) { lean.rotation.z = 0; lean.position.set(0, 0, 0); const s0 = tl.start('end') - 0.15, k = clamp01((t - s0) / 0.55), j = clamp01((t - s0 - 0.55) / 0.35), st = t > tFrost ? 0 : 1; o.position.set(j > 0 ? lerp(5.35, OX, j) : lerp(6.8, 5.35, k), (j > 0 ? lerp(0.05, TOP, j) + 0.75 * 4 * j * (1 - j) : 0.05 + 0.16 * Math.abs(Math.sin(t * 13))), 0.15); o.rotation.set(0, -2.45, 0.06 * Math.sin(t * 9) * st); }
    const e = end ? t - tFrost : -1; ice.scale.setScalar(e > 0 ? 1 + 0.25 * Math.exp(-e * 9) : 1); o.scale.setScalar(1.15); out.tint('#7fd0ff', hook ? 0.12 : 0.12 * smooth(tFrost - 0.1, tFrost, t)); if (hook) crack.at(t - tFall, 2.3, 2.15, 0.8); else crack.at(e, OX, TOP + 0.7, 0.8); quest.show(end ? smooth(W('end', 'anybody') - 0.05, W('end', 'anybody') + 0.12, t) * (t < tFrost + 0.1 ? 1 : 0) : 0, OX - 0.1, TOP + 1.75, 0.8);

    // ---------- numbers and labels ----------
    const tp = is('temp') || (is('warm') && t < tWall); const tpO = tp && !(is('temp') && t > tOnly + 0.04) && !(is('warm') && t < tl.start('warm') + 0.18); tOut.g.visible = tpO; tIn.g.visible = tp; tOut.col.scale.y = 0.16; const v = is('temp') ? lerp(-40, -8, smooth(tHeat, tl.end('temp'), t)) : lerp(-8, 60, smooth(tl.start('warm') - 0.1, t60 + 0.3, t)); tIn.col.scale.y = lerp(0.16, 0.92, (v + 40) / 100); tIn.q.color.set('#2f8cff').lerp(new THREE.Color('#ff3f3f'), clamp01((v + 40) / 72)); const deg = x => `${x < 0 ? '−' : ''}${Math.abs(Math.round(x))}°F`; lOut.set(tpO ? deg(-40) : ''); lOut.sprite.position.set(-3.4, 1.2, 0.9); lIn.set(tp ? deg(v) : ''); lIn.sprite.position.set(1.0, -0.42, 0.9); tagW.show(is('warm') ? K.fade(t60, t60 + 0.2, tWall + 0.1, tWall + 0.25, t) : 0, 0.1, -1.3, 0.9);
    tagEnt.show(is('door') ? smooth(tDug - 0.1, tDug + 0.1, t) : 0, 2.6, -1.52, 0.8); tagHole.show(vn ? smooth(tPoke - 0.05, tPoke + 0.15, t) : 0, 1.35, 3.5, 0.8);
  };
}
