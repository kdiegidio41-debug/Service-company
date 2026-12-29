// 006 - Why a bucket of water flushes a toilet. T: a bathroom with the toilet and its tank sliced open at z = 0 (tank left, bowl right).
// H: the front of a house, once full of sewer smell and once in winter for the last line. Keyed to script.json.
import {
  THREE, lerp, clamp01, smooth, rng, shapeOf, makeDuck, instanced, easeOutBack, mixColor,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, PI = Math.PI, S = b => tl.start(b), E = b => tl.end(b);
  ctx.camera.near = 1;
  scene.background = new THREE.Color('#cdf3f1');
  const V = p => new THREE.Vector3(p[0], p[1], p[2] ?? 0), rev = a => [...a].reverse();
  const sm = (pts, n = 12) => new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal').getPoints(pts.length * n).map(p => [p.x, p.y]);
  const keys = ks => t => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth(ks[i - 1][0], ks[i][0], t)); return ks[ks.length - 1][1]; };
  const inOut = (a, b, t) => smooth(a, a + 0.18, t) * (1 - smooth(b - 0.1, b, t));

  // =============== when things happen ===============
  const tF = W('hook', 'flushes'), tHandle = W('tease', 'handle'), tMotor = W('tease', 'motor'), tWhat = W('tease', 'what');
  const tPop1 = W('hole', 'bowl') - 0.05, tHouse = W('hole', 'your') - 0.04, tPop2 = W('trap', 'bends'), tUp = W('trap', 'up'), tFill = W('trap', 'water') - 0.1, tBlock = W('trap', 'blocks');
  const tPlop = W('stuck', 'nothing') + 0.1, tCup = W('cup', 'one'), tTrick = W('cup', 'trickles') - 0.1, tEls = W('cup', 'everything') - 0.1, tLook = W('cup', 'looking');
  const tBuck = W('rush', 'whole'), tFast = W('rush', 'fast') - 0.15, tFills = W('rush', 'fills'), tDown = W('siphon', 'falling') - 0.1, tPull = W('siphon', 'pulls'), tSi = W('siphon', 'siphon'), tDry = W('siphon', 'dry');
  const tSave = W('tank', 'tank'), tFull = W('tank', 'worth') + 0.05, tCut = W('tank', 'and') - 0.05, tH = W('tank', 'handle') + 0.12;
  const OLD = 1e3;   // the old ending with the "Next" card, cut off on Dec 28: it never comes
  const tDrop = W('dye', 'food') + 0.1, tWait = W('dye', 'wait'), tBowl = W('dye', 'if', 1) - 0.1, tPink = W('dye', 'pink'), tLeak = W('dye', 'leaking'), tIce = OLD, tFall = OLD - 0.1;

  // =============== T: the bathroom ===============
  const T = K.group(), D = 0.9;
  const tile = K.canvasTex(256, 256, g => { g.fillStyle = '#27b9c2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#7fdcdf'; g.lineWidth = 8; g.strokeRect(0, 0, 256, 256); }, true); tile.repeat.set(16, 5.4);
  K.rect(16, 5.4, lib.std({ map: tile, roughness: 0.5 }), 0, 2.7, -2.6, T).receiveShadow = true;
  K.rect(16, 7, basic({ color: '#d3f4f1', toneMapped: false }), 0, 8.9, -2.6, T); K.box(16, 0.16, 0.12, '#ffffff', 0, 5.44, -2.54, T);
  K.box(16, 0.3, 1.7, '#f6eddc', 0, -0.15, -1.76, T); { const s = new THREE.Mesh(new THREE.PlaneGeometry(16, 5), lib.soil()); s.position.set(0, -2.8, -0.93); T.add(s); }
  K.box(0.45, 10, 2.6, '#f7ead0', -3.02, 4.4, -1.3, T);
  const pipeC = lib.std({ color: '#f2f5f8', roughness: 0.5 }), HOL = '#9fbdd2', chrome = lib.std({ color: '#cfd8e0', roughness: 0.25, metalness: 0.55 });
  K.box(16, 0.12, D, pipeC, 0, -2.16, -D / 2, T); K.rect(16, 0.8, '#7f9468', 0, -1.76, -D + 0.02, T); K.rect(16, 0.34, '#8f8a35', 0, -1.95, -0.04, T);

  // the toilet: the hollow runs from the bowl, up over the weir and down the back. lo is its lower wall, hi its upper one
  const front = sm([[2.5, 2.65], [2.52, 2.42], [2.36, 2.15], [2.22, 1.75], [1.95, 1.22], [1.62, 0.8], [1.5, 0.42], [1.64, 0]]), back = sm([[-1.9, 2.65], [-1.9, 2.1], [-1.82, 1.4], [-1.8, 0.6], [-1.88, 0]], 6);
  const lo = sm([[2.22, 2.65], [2.1, 2.1], [1.75, 1.5], [1.25, 1.0], [0.75, 0.68], [0.3, 0.52], [-0.05, 0.62], [-0.3, 0.95], [-0.5, 1.3], [-0.74, 1.47], [-0.97, 1.32], [-1.04, 1.0], [-1.04, 0.5], [-1.04, 0]]);
  const hi = sm([[-0.12, 2.65], [0.02, 2.2], [0.1, 1.7], [0.15, 1.32], [0.12, 1.12], [0.0, 1.15], [-0.2, 1.46], [-0.42, 1.82], [-0.76, 2.02], [-1.18, 1.9], [-1.46, 1.5], [-1.5, 1.0], [-1.5, 0.5], [-1.5, 0]]);
  const lo2 = sm([[2.22, 2.65], [2.1, 2.1], [1.75, 1.5], [1.25, 1.05], [0.82, 0.82], [0.6, 0.6], [0.56, 0.3], [0.56, 0]]), hi2 = sm([[-0.12, 2.65], [-0.05, 2.1], [0.0, 1.6], [0.05, 1.1], [0.1, 0.7], [0.1, 0.3], [0.1, 0]]);
  const cap = lib.std({ color: '#ffffff', roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.22 }), side = lib.std({ color: '#d5e2ec', roughness: 0.35 });
  const slab = (pts, d, z, parent) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: d, bevelEnabled: false }), [cap, side]); m.position.z = z; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const toilet = (l, h) => { const g = K.group(0, 0, 0, T); slab([...l, ...rev(front)], D, -D, g); slab([...h, ...rev(back)], D, -D, g); slab([...back, ...rev(front)], 0.7, -D - 0.7, g); K.flat([...l, ...rev(h)], HOL, 0, 0, -D + 0.01, g); return g; };
  const under = (a, b) => {
    const g = K.group(0, 0, 0, T), fl = '#f6eddc'; K.box(a - 0.1 + 8, 0.3, D, fl, (a - 0.1 - 8) / 2, -0.15, -D / 2, g); K.box(8 - b - 0.1, 0.3, D, fl, (b + 0.1 + 8) / 2, -0.15, -D / 2, g);
    for (const x of [a - 0.05, b + 0.05]) K.box(0.1, 1.08, D, pipeC, x, -0.84, -D / 2, g); K.rect(b - a, 1.4, HOL, (a + b) / 2, -0.7, -D + 0.015, g);
    K.box(a + 8, 0.12, D, pipeC, (a - 8) / 2, -1.4, -D / 2, g); K.box(8 - b, 0.12, D, pipeC, (b + 8) / 2, -1.4, -D / 2, g); return g;
  };
  const T1 = toilet(lo, hi), U1 = under(-1.5, -1.04), T2 = toilet(lo2, hi2), U2 = under(0.1, 0.56);

  // water in the bowl and the way up (one level), and in the way down
  const iw = lo.reduce((b, p, i) => (p[0] < -0.4 && p[0] > -0.95 && p[1] > (b < 0 ? -9 : lo[b][1]) ? i : b), -1), it = hi.reduce((b, p, i) => (p[0] < -0.4 && p[1] > (b < 0 ? -9 : hi[b][1]) ? i : b), -1);
  const ih = hi.reduce((b, p, i) => (i < it && p[0] < 0.3 && p[1] < hi[b][1] ? i : b), 0), ib = lo.reduce((b, p, i) => (i < iw && Math.abs(p[0] - hi[ih][0] - 0.06) < Math.abs(lo[b][0] - hi[ih][0] - 0.06) ? i : b), 0);
  const R1 = [...lo.slice(0, iw + 1), ...rev(hi.slice(0, it + 1))], Rb = [...lo.slice(0, ib + 1), ...rev(hi.slice(0, ih + 1))], Ru = [...lo.slice(ib, iw + 1), ...rev(hi.slice(ih, it + 1))], R2 = [...lo.slice(iw), [-1.04, -1.5], [-1.5, -1.5], ...rev(hi.slice(it))];
  const water = o => basic({ color: '#1f9bff', toneMapped: false, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, ...o }), topM = basic({ color: '#a5dcff', toneMapped: false, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  const pl = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.47), pT = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2), pB = new THREE.Plane(new THREE.Vector3(0, 1, 0), 2), pU = new THREE.Plane(new THREE.Vector3(0, -1, 0), 9), pV = new THREE.Plane(new THREE.Vector3(0, 1, 0), 9);
  const bowlM = water({ clippingPlanes: [pl] }), upM = water({ clippingPlanes: [pU, pV] }), legM = water({ clippingPlanes: [pT, pB] });
  const bowlW = K.flat(Rb, bowlM, 0, 0, -0.03, T), upW = K.flat(Ru, upM, 0, 0, -0.03, T), legW = K.flat(R2, legM, 0, 0, -0.03, T);
  const tops = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), topM); T.add(m); return m; });
  const spans = (y, R) => { const xs = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } xs.sort((p, q) => p - q); const r = []; for (let i = 0; i + 1 < xs.length; i += 2) r.push([xs[i], xs[i + 1]]); return r; };
  const over = K.tube(lo.slice(iw - 8).filter((p, i) => i % 3 === 0).map(p => [p[0] - 0.045, p[1] + 0.05, -0.2]).concat([[-1.09, -0.7, -0.2], [-1.09, -1.6, -0.2]]), 0.05, basic({ color: '#45b1ff', toneMapped: false }), T);
  const way = new THREE.CatmullRomCurve3([[1.0, 1.35], [0.62, 0.95], [0.2, 0.82], [-0.12, 0.98], [-0.35, 1.42], [-0.74, 1.76], [-1.13, 1.6], [-1.27, 1.1], [-1.27, 0.3], [-1.27, -1.4]].map(p => new THREE.Vector3(p[0], p[1], 0.03)), false, 'centripetal');
  const dip = Array.from({ length: 41 }, (_, i) => [i / 160, way.getPointAt(i / 160).y]), flow = K.dots(way, 30, { r: 0.045, color: '#ffffff', parent: T });

  // the tank, cut open the same way
  const TK = K.group(0, 0, 0, T); slab([[-2.3, 4.75], [-2.3, 2.65], [-0.6, 2.65], [-0.6, 4.75], [-0.75, 4.75], [-0.75, 2.83], [-2.15, 2.83], [-2.15, 4.75]], D, -D, TK); slab([[-2.3, 4.75], [-2.3, 2.65], [-0.6, 2.65], [-0.6, 4.75]], 0.7, -D - 0.7, TK);
  K.rect(1.4, 1.92, HOL, -1.45, 3.79, -D + 0.01, TK); const lid = K.rbox(1.92, 0.2, 1.8, 0.07, cap, -1.45, 4.86, -0.75, TK); K.rect(0.3, 0.19, '#5f7f98', -1.1, 2.74, 0.008, TK);
  const tankM = water({}), tankW = K.rect(1.4, 1, tankM, -1.45, 2.83, -0.03, TK, 'bottom'), tankT = new THREE.Mesh(new THREE.PlaneGeometry(1.4, D - 0.04).rotateX(-PI / 2), topM.clone()); TK.add(tankT);
  const flap = K.group(-1.32, 2.88, -0.28, TK); K.rbox(0.44, 0.11, 0.46, 0.05, '#ff3b30', 0.22, 0.02, 0, flap); K.cyl(0.06, 0.06, 1.25, '#eef3f7', -0.88, 3.46, -0.6, TK);
  K.cyl(0.055, 0.055, 1.6, '#51627a', -1.95, 3.63, -0.42, TK); K.rbox(0.3, 0.18, 0.3, 0.05, '#2c3a50', -1.95, 4.5, -0.42, TK); const flo = K.cyl(0.14, 0.14, 0.26, '#ffb020', -1.95, 4, -0.42, TK);
  const lever = K.group(-0.67, 4.32, -0.25, TK); K.rbox(0.62, 0.15, 0.24, 0.07, chrome, 0.4, 0, 0, lever); K.box(0.5, 0.05, 0.05, chrome, -0.27, 0, 0, lever); const chain = K.rod(0.014, '#51627a', TK);
  const pass = sm([[-1.1, 2.66], [-1.1, 2.5], [-0.97, 2.37], [-0.5, 2.31], [0.02, 2.22]], 6), band = (h, c, z) => { const a = [], b = []; pass.forEach((p, i) => { const q = pass[Math.min(i + 1, pass.length - 1)], o = pass[Math.max(i - 1, 0)], L = Math.hypot(q[0] - o[0], q[1] - o[1]), nx = -(q[1] - o[1]) / L, ny = (q[0] - o[0]) / L; a.push([p[0] + nx * h, p[1] + ny * h]); b.push([p[0] - nx * h, p[1] - ny * h]); }); return K.flat([...a, ...rev(b)], c, 0, 0, z, T); };
  const passH = band(0.1, '#5f7f98', 0.008), passM = basic({ color: '#45b1ff', toneMapped: false, side: THREE.DoubleSide }), passW = band(0.085, passM, 0.016), passL = band(0.03, passM, 0.016);
  const inlet = K.tube([[-1.83, 4.42, -0.2], [-1.76, 4.36, -0.2], [-1.74, 4.1, -0.2], [-1.74, 3.4, -0.2], [-1.74, 2.85, -0.2]], 0.03, basic({ color: '#d9f1ff' }), TK), leakS = K.tube([[0.0, 2.24, -0.15], [0.1, 2.12, -0.15], [0.17, 1.85, -0.15], [0.19, 1.4, -0.15]], 0.04, passM, T);
  const supM = lib.std({ color: '#cfd8e0', roughness: 0.3, metalness: 0.4, emissive: '#ffb020', emissiveIntensity: 0 }), supply = K.tube([[-2.82, 2.2, -0.25], [-2.3, 2.2, -0.25], [-2.05, 2.24, -0.25], [-1.97, 2.42, -0.25], [-1.95, 2.68, -0.25]], 0.075, supM, T);
  K.cyl(0.17, 0.17, 0.08, chrome, -2.76, 2.2, -0.25, T).rotation.z = PI / 2;
  K.rbox(2.76, 0.13, 0.72, 0.05, cap, 1.16, 2.73, -1.26, TK); { const l = K.rbox(0.12, 1.25, 1.5, 0.05, cap, -0.4, 3.36, -0.85, TK); l.rotation.z = 0.06; }

  // what gets poured, and what won't leave
  const red = lib.std({ color: '#ff4a36', roughness: 0.4, side: THREE.DoubleSide }), pail = K.group(0, 0, 0, T); K.lathe([[0, 0], [0.4, 0], [0.53, 0.88], [0.58, 0.88], [0.58, 0.96], [0.5, 0.96], [0.37, 0.06], [0, 0.06]], red, 0, 0, 0, pail);
  { const h = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.028, 8, 30, PI), chrome); h.position.y = 0.9; pail.add(h); }
  const cup = K.group(0, 0, 0, T); K.lathe([[0, 0], [0.15, 0], [0.23, 0.56], [0.25, 0.56], [0.25, 0.6], [0.21, 0.6], [0.13, 0.05], [0, 0.05]], red, 0, 0, 0, cup); K.cyl(0.262, 0.262, 0.05, '#ffffff', 0, 0.585, 0, cup);
  const strM = basic({ color: '#45b1ff', toneMapped: false }), stream = K.tube([[1.62, 4.2, -0.42], [1.32, 4.02, -0.42], [1.14, 3.4, -0.42], [1.07, 2.5, -0.42], [1.04, 1.35, -0.42]], 0.21, strM, T), shine = K.tube([[1.6, 4.28, -0.24], [1.3, 4.05, -0.24], [1.1, 3.4, -0.24], [1.03, 2.5, -0.24], [1.0, 1.35, -0.24]], 0.05, basic({ color: '#e6f7ff' }), T);
  const thin = K.tube([[1.33, 3.02, -0.3], [1.22, 2.96, -0.3], [1.15, 2.7, -0.3], [1.13, 2.1, -0.3], [1.13, 1.35, -0.3]], 0.055, strM, T); for (const m of [stream, shine, thin, over, inlet, leakS]) m.castShadow = false;
  const dR = rng(4), dS = Array.from({ length: 46 }, () => [dR(), dR() * 2 - 1, 2.2 + 2.6 * dR(), dR() - 0.5, 0.045 + 0.055 * dR()]), dropI = instanced(ctx, new THREE.SphereGeometry(1, 8, 6), basic({ color: '#effaff', toneMapped: false }), 46); T.add(dropI.mesh);
  const splash = (t, x, y, on) => { dropI.mesh.visible = on > 0.02; if (on <= 0.02) return; dS.forEach((d, i) => { const u = (t / 0.62 + d[0]) % 1, s = u * 0.62; dropI.set(i, x + d[1] * 1.5 * s, y + d[2] * s - 5.5 * s * s, -0.4 + d[3] * s, d[4] * Math.min(1, on) * (1 - 0.4 * u)); }); dropI.done(); };
  const plop = K.burst({ n: 34, color: '#d5f0ff', size: 0.07, speed: 4.2, g: 11, up: 0.9, life: 0.75, flat: 0.25, seed: 12, parent: T });
  const bub = instanced(ctx, new THREE.SphereGeometry(0.06, 10, 8), basic({ color: '#ffffff' }), 14); T.add(bub.mesh);

  const poo = K.group(0, 0, 0, T), br = lib.std({ color: '#8d5527', roughness: 0.5 }); for (const [r, q, y] of [[0.24, 0.17, 0.15], [0.16, 0.14, 0.37], [0.075, 0.105, 0.55]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, q, 14, 30), br); m.rotation.x = PI / 2; m.position.y = y; m.castShadow = true; poo.add(m); }
  K.ball(0.3, br, 0, 0.16, 0, poo).scale.y = 0.5; { const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 14), br); c.position.set(0.02, 0.72, 0); c.rotation.z = -0.25; poo.add(c); }
  const eyes = [-0.14, 0.14].map(x => { const g = K.group(x, 0.42, 0.27, poo); K.ball(0.125, basic({ color: '#ffffff' }), 0, 0, 0, g); return [g, K.ball(0.062, basic({ color: '#101010' }), 0, 0, 0.082, g)]; }), mouth = K.ball(0.1, basic({ color: '#2a1206' }), 0, 0.16, 0.37, poo);

  // helpers that explain: arrows, crosses, labels, a motor that isn't there, a clock, a ghost bucket
  const yel = basic({ color: '#ffe14d', toneMapped: false });
  const arrow = (pts, r) => { const g = K.group(0, 0, 0, T), c = new THREE.CatmullRomCurve3(pts.map(V), false, 'catmullrom', 0.5), b = K.tube(pts, r, yel, g, { segs: 90 }), h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.7, r * 4.6, 20), yel); b.castShadow = false; g.add(h); g.visible = false; return k => { g.visible = k > 0.03; if (!g.visible) return; const u = clamp01(k), p = c.getPointAt(u), q = c.getTangentAt(u); b.grow(u); h.position.copy(p); h.rotation.z = Math.atan2(q.y, q.x) - PI / 2; }; };
  const aOver = arrow([[0.36, 0.8, 0.2], [0.02, 0.86, 0.2], [-0.24, 1.2, 0.2], [-0.46, 1.62, 0.2], [-0.78, 1.76, 0.2], [-1.12, 1.6, 0.2], [-1.27, 1.2, 0.2], [-1.27, 0.55, 0.2]], 0.06), aDown = arrow([[-1.27, 1.45, 0.2], [-1.27, 0.9, 0.2], [-1.27, 0.2, 0.2], [-1.27, -0.55, 0.2]], 0.085), aPull = arrow([[1.15, 1.75, 0.2], [0.75, 1.0, 0.2], [0.25, 0.8, 0.2], [-0.12, 1.0, 0.2], [-0.38, 1.5, 0.2], [-0.74, 1.76, 0.2]], 0.085);
  const xH = K.cross(1.0, -0.3, 4.3, 0.5, T), xM = K.cross(1.1, 0.95, 0.62, 0.9, T), xS = K.cross(0.62, -1.27, 0.95, 0.3, T);
  const motor = K.group(0.95, 0.58, 0.35, T), grey = lib.std({ color: '#6f7f90', roughness: 0.4, metalness: 0.3 }); K.cyl(0.36, 0.36, 0.86, grey, 0, 0, 0, motor).rotation.z = PI / 2; for (let i = 0; i < 5; i++) K.cyl(0.4, 0.4, 0.06, '#93a3b3', -0.32 + i * 0.16, 0, 0, motor).rotation.z = PI / 2;
  K.box(0.7, 0.1, 0.6, '#46525f', 0, -0.42, 0, motor); K.cyl(0.05, 0.05, 0.3, '#d9e1e8', -0.56, 0, 0, motor).rotation.z = PI / 2; const fan = K.group(-0.68, 0, 0, motor); for (let i = 0; i < 4; i++) { const b = K.box(0.05, 0.42, 0.16, '#ffb020', 0, 0, 0, K.group(0, 0, 0, fan)); b.position.y = 0.2; b.parent.rotation.x = i * PI / 2; }
  const q1 = K.tag('?', { h: 1.05, color: '#ffe14d', parent: T }), siph = K.tag('SIPHON', { h: 0.62, color: '#ffe14d', parent: T }), one = K.tag('1 bucket', { h: 0.42, parent: T }), slow = K.tag('too slow', { h: 0.42, color: '#ff8a7a', parent: T }), ten = K.tag('10 min', { h: 0.42, parent: T }), leak = K.tag('leaking!', { h: 0.5, color: '#ff8ac6', parent: T });
  const clock = K.group(0, 0, 0, T); { const r = K.cyl(0.52, 0.52, 0.12, '#1d2a44', 0, 0, 0, clock, 40); r.rotation.x = PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(0.44, 40), basic({ color: '#ffffff' })); f.position.z = 0.08; clock.add(f); for (let i = 0; i < 12; i++) { const g = K.group(0, 0, 0.09, clock); g.rotation.z = i * PI / 6; K.rect(0.03, 0.08, '#1d2a44', 0, 0.36, 0, g); } }
  const hands = [[0.06, 0.24, '#1d2a44'], [0.045, 0.36, '#ff3b30']].map(([w, l, c], i) => { const g = K.group(0, 0, 0.1 + i * 0.01, clock); K.rect(w, l, c, 0, -0.04, 0, g, 'bottom'); return g; });
  const ghost = K.group(-1.38, 2.98, 0.03, T); { const m = basic({ color: '#ff4a36', toneMapped: false, transparent: true, opacity: 0.62, depthWrite: false }), l = basic({ color: '#ffffff' }); K.flat([[-0.33, 0], [0.33, 0], [0.46, 1.06], [-0.46, 1.06]], m, 0, 0, 0, ghost); for (const s of [-1, 1]) { const b = K.rect(0.045, 1.07, l, s * 0.395, 0.53, 0.01, ghost); b.rotation.z = -s * 0.122; } K.rect(0.68, 0.045, l, 0, 0.01, 0.01, ghost); K.rect(1.0, 0.07, l, 0, 1.06, 0.01, ghost); }
  const bottle = K.group(0, 0, 0, T); K.cyl(0.21, 0.21, 0.56, lib.std({ color: '#ff4fa3', roughness: 0.3 }), 0, 0, 0, bottle); K.cyl(0.08, 0.17, 0.2, '#ff4fa3', 0, 0.38, 0, bottle); K.cyl(0.085, 0.085, 0.16, '#ffffff', 0, 0.54, 0, bottle); K.cyl(0.215, 0.215, 0.24, '#ffffff', 0, -0.03, 0, bottle);
  const pinkD = Array.from({ length: 5 }, () => K.ball(0.055, basic({ color: '#ff3f9b' }), 0, 0, 0, T, 12)), cloud = K.smoke({ n: 16, color: '#ff4fa3', opacity: 0.55, seed: 21, parent: T });
  const smell = K.smoke({ n: 34, color: '#8ccf3c', opacity: 0.62, seed: 5, parent: T }), haze = K.rect(16, 16, basic({ color: '#8ccf3c', transparent: true, opacity: 0, depthWrite: false }), 0, 3, 2.2, T);

  // =============== H: the house from outside ===============
  const H = K.group(); K.studio('#4fb3ee', '#dff4ff', H, { w: 80, h: 46, y: 7, z: -16 });
  const lawn = K.box(80, 0.4, 30, '#79cf56', 0, -0.2, -3, H), snowG = K.box(80, 0.4, 30, '#f4faff', 0, -0.2, -3, H);
  K.box(5.2, 3.25, 2.6, lib.std({ map: lib.tex.siding, color: '#ffd98a' }), 0, 1.62, -1.35, H); K.box(5.3, 0.34, 2.7, '#9aa5b1', 0, 0.12, -1.35, H);
  const roof = K.group(0, 3.2, 0.42, H); roof.rotation.x = 0.66; { const st = lib.tex.shingles.clone(); st.repeat.set(3, 1.4); st.needsUpdate = true; K.box(6, 0.2, 2.9, lib.std({ map: st }), 0, 0, -1.45, roof); } const snow = K.group(0, 0, 0, roof); K.rbox(6.1, 0.46, 2.9, 0.2, '#ffffff', 0, 0.3, -1.42, snow); for (let i = 0; i < 9; i++) K.ball(0.3, '#ffffff', -2.7 + i * 0.675, 0.26, -0.06 - 0.05 * (i % 2), snow).scale.set(1.4, 0.72 + 0.2 * (i % 3), 0.8);
  K.box(6, 0.24, 0.1, '#ffffff', 0, 3.1, 0.45, H); K.box(0.66, 1.7, 0.66, '#c15a3f', 1.75, 4.85, -1.5, H); K.box(0.8, 0.16, 0.8, '#8f3f2b', 1.75, 5.72, -1.5, H);
  for (const x of [-1.62, 1.62]) { K.box(1.24, 1.34, 0.1, '#ffffff', x, 1.8, -0.02, H); K.rect(1.02, 1.12, '#8fd8ff', x, 1.8, 0.04, H); K.box(0.06, 1.12, 0.04, '#ffffff', x, 1.8, 0.06, H); K.box(1.02, 0.06, 0.04, '#ffffff', x, 1.8, 0.06, H); }
  K.box(1.16, 2.2, 0.1, '#ffffff', 0, 1.2, -0.02, H); K.box(0.94, 2.06, 0.08, '#e8463a', 0, 1.14, 0.03, H); K.ball(0.06, '#ffd23f', 0.33, 1.1, 0.1, H); K.box(1.5, 0.16, 0.7, '#b9c3cd', 0, 0.06, 0.3, H);
  const puffs = [[-1.62, 1.5, 0.2, 2.6], [1.62, 1.5, 0.2, 2.6], [0, 1.3, 0.2, 2.8], [1.75, 5.6, -1.5, 2.2]].map((p, i) => [K.smoke({ n: 15, color: '#8ccf3c', opacity: 0.72, seed: 40 + i, parent: H }), p]);
  const iR = rng(77), ICE = Array.from({ length: 19 }, (_, i) => [-2.78 + i * 0.309, i === 13 ? 1.85 : 0.6 + 0.95 * iR(), 0.1 + 0.04 * iR()]), ice = instanced(ctx, new THREE.ConeGeometry(1, 1, 12).rotateX(PI).translate(0, -0.5, 0), lib.std({ color: '#c4ecff', roughness: 0.08, emissive: '#7fc8f0', emissiveIntensity: 0.25 }), ICE.length); H.add(ice.mesh);
  const chips = K.burst({ n: 24, color: '#e8f8ff', size: 0.07, speed: 3.4, g: 9, up: 0.8, life: 0.6, seed: 8, parent: H });

  const duck = makeDuck(ctx), put = (x, y, z, s, ry = 0, rz = 0) => { duck.group.visible = s > 0.02; duck.group.position.set(x, y, z); duck.group.scale.setScalar(Math.max(s, 1e-3)); duck.group.rotation.set(0, ry, rz); };

  // =============== camera ===============
  const WIDE = { pos: [0.1, 4.25, 15.4], look: [0.1, 2.78, -0.4] };
  ctx.shots([
    { at: 0, offset: 0, ...WIDE, push: 0.05 },
    { at: 'tease', offset: 0, blend: 0.01, pos: [-0.35, 4.2, 8.5], look: [-0.5, 3.72, -0.4], push: 0.06 },
    { at: tMotor - 0.42, offset: 0, blend: 0.01, pos: [0.85, 2.2, 9.2], look: [0.75, 1.25, -0.2], push: 0.06 },
    { at: tWhat - 0.28, offset: 0, blend: 0.5, pos: [-0.35, 2.9, 9], look: [-0.45, 2.1, -0.3], push: 0.1 },
    { at: 'hole', offset: 0, blend: 0.01, ...WIDE, push: 0.05 },
    { at: tHouse, offset: 0, blend: 0.01, pos: [0.4, 3.7, 17.2], look: [0, 3.15, -0.6], push: 0.07 },
    { at: 'trap', offset: 0, blend: 0.01, pos: [0.15, 3.3, 12], look: [0.15, 2.02, -0.4], push: 0.05 },
    { at: 'cup', offset: 0, blend: 0.01, pos: [0.3, 3.3, 11.6], look: [0.25, 2.0, -0.4], push: 0.04 },
    { at: tEls, offset: 0, blend: 1.1, pos: [0.85, 2.15, 6.6], look: [0.82, 1.72, -0.3], push: 0.12 },
    { at: 'rush', offset: 0, blend: 0.01, ...WIDE, push: 0.03 },
    { at: 'siphon', offset: 0, blend: 0.7, pos: [0.0, 3.1, 11.8], look: [0.0, 1.95, -0.4], push: 0.05 },
    { at: 'tank', offset: 0, blend: 0.01, pos: [-1.3, 4.6, 9.9], look: [-1.32, 3.95, -0.4], push: 0.05 },
    { at: tCut, offset: 0, blend: 0.01, ...WIDE, push: 0.04 },
    { at: 'dye', offset: 0, blend: 0.01, pos: [-0.75, 4.7, 10.9], look: [-0.7, 3.85, -0.4], push: 0.04 },
    { at: tBowl, offset: 0, blend: 0.6, pos: [0.75, 3.6, 10.6], look: [0.72, 2.25, -0.4], push: 0.05 },
  ]);

  // =============== levels ===============
  const flushes = [[tF - 0.42, tF - 0.05, tF + 0.68, tF + 1.2], [tFills - 0.05, W('rush', 'bend') + 0.1, tDry - 0.12, S('tank') - 0.02], [tH + 0.55, tH + 0.85, 98, 99]];
  const lvl = keys([[0, 1.8], [tF - 0.3, 2.32], [tF + 0.02, 2.3], [tF + 0.68, 1.1], [tF + 0.9, 0.5], [S('trap'), 0.5], [tFill, 0.5], [W('trap', 'bend') + 0.15, 1.47], [tCup + 0.2, 1.47], [tTrick + 0.25, 1.58], [tEls + 0.6, 1.49], [tFast + 0.05, 1.49], [tFills + 0.1, 2.34], [tPull, 2.34], [tDry - 0.12, 1.1], [tDry + 0.14, 0.5],
    [S('tank') - 0.0005, 0.5], [S('tank'), 1.47], [tH + 0.15, 1.47], [tH + 0.75, 2.28], [tH + 0.95, 2.28], [E('tank'), 1.2], [S('dye') + 0.001, 1.49]]);
  const tkL = keys([[S('tank') - 0.0005, 4.2], [S('tank'), 2.98], [tSave - 0.1, 3.2], [tFull, 4.2], [tH + 0.05, 4.2], [tH + 0.95, 2.95], [S('dye'), 2.95], [S('dye') + 0.001, 4.12]]);
  const blink = (t, a) => 1 - 0.92 * (1 - clamp01(Math.abs(t - a) / 0.09));

  const pnk = K.pinkDuck(0.92, 5.42, -2.5, 0.36, Math.PI + 0.5);  // hides in the last shot; the caption says so
  return t => {
    pnk.at(t, t >= S('dye'));
    const inH = (t >= tHouse && t < S('trap')) || t >= OLD; T.visible = !inH; H.visible = inH;

    // ---- which toilet, and the pop between them
    const straight = t >= tPop1 && t < tPop2, sq = tp => (t < tp ? lerp(1, 0.4, smooth(tp - 0.1, tp, t)) : 0.4 + 0.6 * easeOutBack(clamp01((t - tp) / 0.3))), s = Math.abs(t - tPop1) < 0.4 ? sq(tPop1) : Math.abs(t - tPop2) < 0.4 ? sq(tPop2) : 1;
    T1.visible = U1.visible = !straight; T2.visible = U2.visible = straight; T1.scale.y = T2.scale.y = s; TK.position.y = -2.65 * (1 - s);
    const still = !straight && Math.abs(s - 1) < 1e-3; passH.visible = still;

    // ---- water: bowl and way up share one level, the way down fills and empties
    const L = lvl(t), dry = t >= S('hole') && t < tFill, pk = smooth(tBowl + 0.1, tPink + 0.35, t) * (t >= S('dye') ? 1 : 0), blue = new THREE.Color('#1f9bff'), pinkC = new THREE.Color('#ff3f9b');
    pl.constant = L + 0.012 * Math.sin(t * 9); bowlW.visible = still && !dry && L > 0.53; bowlM.color.copy(blue).lerp(pinkC, pk); upM.color.copy(bowlM.color); topM.color.copy(mixColor('#a5dcff', '#ffb3d9', pk));
    const f = t < S('dye') ? flushes.find(q => t >= q[0] && t < q[3]) : null, sip = f && t > f[0] + 0.12; upW.visible = still && !dry && (sip || L > 0.53); pU.constant = sip ? 9 : pl.constant; pV.constant = sip ? -lerp(0.35, 2.1, smooth(f[2], f[2] + 0.28, t)) : 9;
    const sp = bowlW.visible ? spans(Math.min(L, 2.6), sip ? Rb : R1) : []; tops.forEach((m, i) => { const q = sp[i]; m.visible = !!q; if (q) { m.position.set((q[0] + q[1]) / 2, pl.constant, -D / 2 - 0.02); m.scale.set(q[1] - q[0], 1, D - 0.05); } });
    legW.visible = !!f && still; let run = 0;
    if (f) { pB.constant = -lerp(2.05, -1.5, smooth(f[0], f[1], t)); pT.constant = lerp(2.05, -1.5, smooth(f[2] + 0.2, f[3], t)); run = smooth(f[1] - 0.1, f[1] + 0.05, t) * (1 - smooth(f[2] - 0.15, f[2] + 0.1, t)); }
    flow.flow(t * 5.2, Math.max(0.02, (dip.find(d => d[1] < L - 0.06) ?? dip[40])[0]), 0.98, still ? run : 0);
    const tr = t < tF - 0.1 ? 1 : t >= tTrick && t < tFills ? smooth(tTrick, tTrick + 0.7, t) : t >= S('dye') && t < OLD ? 1 : 0; over.visible = still && tr > 0.01; if (over.visible) over.range(0, t >= tTrick && t < tFills ? tr : 1);
    bub.mesh.visible = !!f && t < f[1] + 0.5; if (bub.mesh.visible) { for (let i = 0; i < 14; i++) { const u = clamp01((t - f[0] - i * 0.03) / 0.45); if (u <= 0 || u >= 1) bub.hide(i); else bub.set(i, -1.27 + 0.15 * Math.sin(i * 2.4 + t * 20), lerp(1.7, -1.5, u), 0.02, 0.7 + 0.8 * ((i * 0.37) % 1)); } bub.done(); }

    // ---- the tank
    const lv = tkL(t), dyeK = t >= S('dye') ? smooth(tDrop + 0.25, tWait + 0.4, t) : 0; tankW.scale.y = lv - 2.83; tankT.position.set(-1.45, lv, -D / 2 - 0.01); tankM.color.copy(blue).lerp(pinkC, dyeK); tankT.material.color.copy(mixColor('#a5dcff', '#ffb3d9', dyeK)); flo.position.y = lv + 0.02;
    const push = t >= S('tank') && t < S('dye') ? smooth(tH - 0.06, tH + 0.06, t) : 0, wig = t >= S('tease') && t < tMotor - 0.42 ? 0.22 * Math.sin((t - S('tease')) * 26) * (1 - smooth(tHandle + 0.05, tHandle + 0.4, t)) : 0; lever.rotation.z = -0.55 * push + wig; flap.rotation.z = 1.05 * smooth(tH, tH + 0.12, t) * push + (t >= S('dye') ? 0.09 : 0);
    const la = lever.rotation.z, fr = flap.rotation.z; chain.between([-0.67 - 0.5 * Math.cos(la), 4.32 - 0.5 * Math.sin(la), -0.25], [-1.32 + 0.4 * Math.cos(fr), 2.94 + 0.4 * Math.sin(fr), -0.25]);
    const inT = t >= S('tank') && t < tCut; inlet.visible = inT || (t >= S('dye') && t < OLD); if (inlet.visible) inlet.range(0, clamp01((4.45 - lv) / 1.6)); supM.emissiveIntensity = inT ? 0.9 * inOut(W('tank', 'pipe') - 0.1, W('tank', 'slow') + 0.2, t) * (0.6 + 0.4 * Math.sin(t * 14)) : 0;
    const gush = push * (1 - smooth(tH + 0.85, tH + 1.05, t)), inD = t >= S('dye') && t < OLD; passW.visible = still && gush > 0.1; passL.visible = leakS.visible = inD; passM.color.copy(mixColor('#45b1ff', '#ff3f9b', inD ? smooth(tWait - 0.1, tWait + 0.4, t) : 0)); if (inD) leakS.range(0, 1);
    lid.visible = !inD || t >= tBowl + 0.7; if (inD) lid.visible = false;

    // ---- the bucket and the cup
    const b2 = t >= S('rush') && t < tl.start('siphon') + 0.5, p0 = t < tF + 0.4, out = p0 ? smooth(tF - 0.55, tF - 0.05, t) : smooth(tFills + 0.1, tFills + 0.55, t); pail.visible = p0 || b2;
    if (pail.visible) { const tilt = p0 ? 1.95 + 0.06 * Math.sin(t * 13) : lerp(0, 1.95, smooth(tFast - 0.12, tFast + 0.12, t)), inn = p0 ? 1 : easeOutBack(clamp01((t - S('rush') - 0.05) / 0.45)); pail.position.set(lerp(3.9, 2.24, inn) + 2.4 * out, 4.97 + 0.03 * Math.sin(t * 17) + 1.1 * out, -0.42); pail.rotation.z = tilt - 0.7 * out; }
    const a0 = p0 ? 1 : smooth(tFast + 0.02, tFast + 0.26, t), a1 = p0 ? smooth(tF - 0.55, tF - 0.25, t) : smooth(tFills + 0.05, tFills + 0.35, t), pour = (p0 || b2) && a0 > a1 + 0.01; stream.visible = shine.visible = pour; if (pour) { stream.range(a1, a0); shine.range(a1, a0); stream.scale.x = 1 + 0.02 * Math.sin(t * 34); }
    const c = t >= S('cup') && t < tEls + 0.9; cup.visible = c; if (c) { const i = easeOutBack(clamp01((t - S('cup') - 0.05) / 0.4)), o = smooth(tTrick + 0.75, tTrick + 1.15, t); cup.position.set(lerp(3.2, 1.72, i) + 2 * o, 3.36 + 0.02 * Math.sin(t * 8), -0.3); cup.rotation.z = lerp(0.1, 1.95, smooth(tCup, tCup + 0.3, t)) - 0.8 * o; }
    const c0 = smooth(tCup + 0.22, tCup + 0.5, t), c1 = smooth(tTrick + 0.35, tTrick + 0.65, t); thin.visible = c && c0 > c1 + 0.01; if (thin.visible) thin.range(c1, c0);
    const wash = passW.visible && t > tH + 0.12 ? 1 : 0; splash(t, wash ? 0.25 : thin.visible ? 1.13 : 1.04, Math.min(L, 2.5) + 0.03, still ? (pour && a0 > 0.8 ? 1 - 0.7 * smooth(0.6, 1, a1) : wash ? 0.8 : thin.visible && c0 > 0.8 ? 0.45 : 0) : 0);

    // ---- the one that won't leave
    const go = clamp01((t - tPull - 0.1) / Math.max(0.6, tSi - tPull - 0.05)), pv = t >= tPlop - 0.36 && t < S('tank') && go < 1; poo.visible = pv;
    if (pv) {
      const land = clamp01((t - tPlop + 0.36) / 0.36), sc = 0.92, rest = [0.86, L - 0.4 + 0.035 * Math.sin(t * 3.1), -0.36], shut = [tLook + 0.45, tEls + 0.35, S('cup') + 0.7].reduce((m, q) => Math.min(m, blink(t, q)), 1), scream = smooth(tDown + 0.1, tPull, t), look = t > tLook - 0.1 ? 0 : 0.045 * Math.sin(t * 5);
      if (go > 0) { const p = way.getPointAt(go * go * (3 - 2 * go)), k = lerp(sc, 0.5, smooth(0, 0.3, go)), a = go * 9, c = 0.38 * k; poo.position.set(p.x + c * Math.sin(a), p.y - c * Math.cos(a), lerp(-0.3, 0.2, smooth(0, 0.12, go))); poo.scale.setScalar(k); poo.rotation.set(0, 0, a); }
      else { poo.position.set(rest[0], lerp(5.6, rest[1], land * land), rest[2]); const w = land >= 1 ? 1 + 0.25 * Math.exp(-(t - tPlop) * 7) * Math.sin((t - tPlop) * 30) : 1; poo.scale.set(sc / w, sc * w, sc / w); poo.rotation.set(0, 0.12 * Math.sin(t * 1.7), 0.07 * Math.sin(t * 2.3)); }
      eyes.forEach(([g, p]) => { g.scale.set(1 + 0.35 * scream, shut * (1 + 0.35 * scream), 1); p.position.x = look; }); mouth.scale.set(1 + 0.4 * scream, 0.16 + 1.5 * scream, 0.5);
    }
    plop.at(t - tPlop, 0.86, 1.5, -0.3);

    // ---- smell
    const sIn = t < S('trap') ? smooth(tPop1 + 0.15, tPop1 + 0.6, t) : 1, sm1 = straight && T.visible, sm2 = t >= tPop2 + 0.15 && t < S('stuck');
    if (sm1) smell.at(t, 0.33, -1.1, -0.3, { on: sIn, rise: 5.4, spread: 0.42, size: 0.34, life: 1.5 }); else if (sm2) smell.at(t, -1.27, -1.2, -0.35, { on: 1, rise: 2.75, spread: 0.1, size: 0.2, life: 1.3 }); else smell.mesh.visible = false;
    haze.material.opacity = sm1 ? 0.1 * sIn : 0; haze.visible = sm1;

    // ---- arrows, crosses, labels
    aOver(t < S('stuck') && t >= tUp - 0.05 ? smooth(tUp - 0.05, W('trap', 'over') + 0.25, t) * (t < tBlock - 0.15 ? 1 : 0) : 0);
    aDown(t >= S('siphon') && t < tSi - 0.1 ? smooth(tDown, tDown + 0.4, t) : 0); aPull(t >= S('siphon') && t < tSi - 0.1 ? smooth(tPull, tPull + 0.4, t) : 0);
    const xs = (g, a, b) => { const k = t >= a && t < b ? smooth(a, a + 0.1, t) : 0; g.visible = k > 0.01; g.scale.setScalar(lerp(2.2, 1, k)); }; xs(xH, tHandle + 0.12, tMotor - 0.42); xs(xM, tMotor + 0.12, tWhat - 0.05); xs(xS, tBlock, S('stuck'));
    motor.visible = t >= tMotor - 0.42 && t < tWhat - 0.05; if (motor.visible) { motor.scale.setScalar(Math.max(0.01, easeOutBack(clamp01((t - tMotor + 0.36) / 0.3)))); fan.rotation.x = t * 22; motor.position.y = 0.58 + 0.012 * Math.sin(t * 60); }
    q1.show(inOut(tWhat, S('hole'), t), -0.2, 1.25, 0.5, 1 + 0.06 * Math.sin(t * 9)); siph.show(inOut(tSi - 0.06, S('tank'), t), 0.75, 2.95, 0.6);
    const g1 = t >= S('tank') && t < tCut ? smooth(tSave, tSave + 0.25, t) : 0; ghost.visible = g1 > 0.01; ghost.scale.setScalar(Math.max(0.01, 0.92 * easeOutBack(g1))); one.show(inOut(W('tank', 'buckets') - 0.1, tCut, t) * (t < tCut ? 1 : 0), -1.38, 3.32, 0.4);
    slow.show(inOut(W('tank', 'slow') - 0.15, tSave + 0.1, t), -2.0, 2.72, 0.5); ten.show(inOut(tWait - 0.32, tBowl + 0.12, t), 0.5, 4.38, 0.4); leak.show(inOut(tLeak - 0.08, OLD, t), 0.95, 1.05, 0.5);
    const ck = inT || (inD && t >= tWait - 0.35 && t < tBowl + 0.6); clock.visible = ck; if (ck) { clock.position.set(inT ? -0.3 : 0.5, inT ? 5.62 : 5.2, -0.6); const cs = inT ? 1 : easeOutBack(clamp01((t - tWait + 0.35) / 0.3)); clock.scale.setScalar(Math.max(0.01, cs * 1.05)); const m = inT ? (t - S('tank')) * 9 : 2 * PI / 6 * smooth(tWait - 0.05, tWait + 0.55, t); hands[1].rotation.z = -m; hands[0].rotation.z = -0.9 - m / 12; }

    // ---- food coloring
    bottle.visible = inD && t < tBowl + 0.5; if (bottle.visible) { const i = easeOutBack(clamp01((t - W('dye', 'put') + 0.1) / 0.4)), o = smooth(tWait - 0.2, tWait + 0.25, t); bottle.position.set(-0.95 + 0.6 * o, lerp(8.2, 5.72, i) + 2.6 * o, -0.4); bottle.rotation.z = 2.35 * smooth(tDrop - 0.35, tDrop - 0.05, t) * (1 - 0.6 * o); bottle.visible = i > 0.01; }
    pinkD.forEach((d, i) => { const u = inD ? (t - tDrop - i * 0.17) / 0.34 : -1; d.visible = u > 0 && u < 1; if (d.visible) d.position.set(-1.37, lerp(5.28, lv, u * u), -0.35); });
    if (inD && dyeK > 0.01 && t < tBowl) cloud.at(t, -1.4, 4.05, -0.4, { on: (1 - smooth(tWait, tWait + 0.4, t)) * smooth(0, 0.2, dyeK), rise: -0.95, spread: 0.5, size: 0.24, life: 1.1 }); else cloud.mesh.visible = false;

    // ---- the house
    lawn.visible = t < S('trap'); snowG.visible = snow.visible = !lawn.visible; const wnt = t >= OLD;
    puffs.forEach(([q, p], i) => { if (inH && !wnt) q.at(t + i * 0.4, p[0], p[1], p[2], { on: smooth(tHouse - 0.5, tHouse + 0.35, t), rise: p[3], spread: 0.6, size: 0.42, life: 1.5, drift: 0.3 }); else q.mesh.visible = false; });
    ice.mesh.visible = wnt; if (wnt) { const gr = lerp(0.25, 1, smooth(OLD - 0.2, tIce + 0.35, t)); ICE.forEach(([x, l, r], i) => { const fall = i === 13 && t > tFall ? Math.min(1.42, 0.5 * 26 * (t - tFall) ** 2) : 0; ice.set(i, x, 3.0 - fall, 0.52 + (i === 13 ? 0.12 : 0), r * (i === 13 ? 1.5 : 1), 0, 0, i === 13 && t < tFall ? 0.05 * Math.sin(t * 40) * smooth(tFall - 0.35, tFall, t) : 0, l * gr, r * (i === 13 ? 1.5 : 1)); }); ice.done(); }
    const tL = tFall + Math.sqrt(2 * 1.42 / 26); chips.at(wnt ? t - tL : -1, ICE[13][0], 0.15, 0.7);

    // ---- the duck
    duck.tint('#7fbf3a', inH && !wnt ? smooth(W('hole', 'smell') - 0.1, W('hole', 'smell') + 0.35, t) : 0);
    if (t < tF + 1.1) {
      const u = clamp01((t - tF) / 0.95);
      if (u <= 0) put(1.08 + 0.42 * Math.cos(t * 7), L - 0.16 + 0.05 * Math.sin(t * 15), -0.42 + 0.12 * Math.sin(t * 7), 0.95, -t * 9, 0.22 * Math.sin(t * 11));
      else { const p = way.getPointAt(u * u * (3 - 2 * u)), k = lerp(0.95, 0.46, smooth(0, 0.3, u)), a = -u * 11, c = 0.5 * k; put(p.x + c * Math.sin(a), p.y - c * Math.cos(a) + 0.9 * (1 - smooth(0, 0.2, u)), lerp(-0.4, 0.25, smooth(0, 0.15, u)), u < 1 ? k : 0, 0, a); }
    } else if (t >= S('hole') && t < tHouse) { const lean = smooth(tPop1 + 0.35, tPop1 + 0.7, t); put(1.62 + 0.12 * lean, 0, 1.3, 1.02, PI - 0.35, -0.3 * lean); } else if (inH && !wnt) { const k = smooth(W('hole', 'sewer') - 0.05, W('hole', 'sewer') + 0.22, t); put(0.95, 0.02 + 0.3 * k, 1.7, 1.25, -0.6, 1.5 * k + 0.05 * Math.sin(t * 14) * (1 - k)); } else if (t >= tCut && t < S('dye')) { const u = clamp01((t - tH + 0.42) / 0.42); put(-0.2, lerp(7.6, 4.42 - 0.26 * push, u * u), -0.15, t > tH - 0.42 ? 0.72 : 0, PI, 0.12 * push); } else if (t >= tBowl && t < OLD) { put(1.92, 2.78 + 0.1 * Math.abs(Math.sin((t - tPink) * 9)) * inOut(tPink, tPink + 0.7, t), -0.75, 0.82 * smooth(tBowl, tBowl + 0.02, t), PI + 0.25, 0.32 * smooth(tBowl + 0.2, tBowl + 0.5, t)); } else if (wnt) { const h = K.hop(tL, tL + 0.42, t); put(0.35 - 0.35 * smooth(tL, tL + 0.42, t), 0.02 + 0.75 * h, 1.1, 1.2, 0.25, 0.2 * h); } else put(0, -50, 0, 0);
  };
}
