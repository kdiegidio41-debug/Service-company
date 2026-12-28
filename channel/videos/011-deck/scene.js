// 011 - Why decks fall off houses. One house and its deck cut open at z = 0, seen from the side: the wall on the left with the ledger on it, the posts on the right.
// DK is everything that moves with the deck (it turns around a point), PG the posts. Ledger, nails and bolt are about twice life size so they read on a phone. Keyed to script.json.
import {
  THREE, lerp, clamp01, smooth, rng, shapeOf, makeDuck, instanced, easeOutBack, mixColor,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, PI = Math.PI, S = b => tl.start(b), E = b => tl.end(b);
  ctx.camera.near = 0.5;
  scene.background = new THREE.Color('#9fd8f7');
  const V = p => new THREE.Vector3(p[0], p[1], p[2] ?? 0);
  const keys = ks => t => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth(ks[i - 1][0], ks[i][0], t)); return ks[ks.length - 1][1]; };
  const inOut = (a, b, t) => smooth(a, a + 0.18, t) * (1 - smooth(b - 0.14, b, t)), pop = (a, t) => (t < a ? 0 : easeOutBack(clamp01((t - a) / 0.32))), hit = (a, t) => (t < a ? 0 : Math.exp(-(t - a) * 9) * Math.sin((t - a) * 32));

  // =============== when things happen ===============
  const tRip = 0.5, tCrash = 0.92, tFine = W('tease', 'totally') - 0.05;
  const tOne = W('ledger', 'one') - 0.1, tHold = W('ledger', 'holds') - 0.1, tName = W('ledger', 'ledger') - 0.1;
  const tGreat = W('nails', 'great') - 0.1, tPull = W('nails', 'pulls') - 0.1, tSlide = W('nails', 'slide') - 0.1, tOut = W('nails', 'out') - 0.05;
  const tBolt = W('bolts', 'bolts') - 0.35, tFrame = W('bolts', 'frame') - 0.12, tBehind = W('rain', 'behind') - 0.25, tRot = W('rain', 'rots') - 0.1, tSee = W('rain', 'see');
  const tTuck = W('flash', 'tuck') - 0.1, tStrip = W('flash', 'metal') - 0.05, tRuns = W('flash', 'water') - 0.15;
  const tWin = W('frost', 'winter') - 0.15, tFrz = W('frost', 'freezes') - 0.15, tSwell = W('frost', 'swells') - 0.1, tShove = W('frost', 'shove') - 0.1, tAir = W('frost', 'air');
  const tDig = W('footing', 'dig') - 0.1, tPour = W('footing', 'pour') - 0.1, tLook = W('check', 'look') - 0.2, tNail = W('check', 'only') - 0.04, tHow = W('check', 'thats') - 0.12, END = tl.duration;

  // =============== shared looks ===============
  const wood = '#e0a866', dark = '#b97f45', dropM = basic({ color: '#4fb4ff', toneMapped: false }), red = basic({ color: '#ff3b30', toneMapped: false }), yel = basic({ color: '#ffd91f', toneMapped: false }), blu = basic({ color: '#2f8dff', toneMapped: false });
  const slab = (pts, d, z, mat, parent) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: d, bevelEnabled: false }), mat); m.position.z = z; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const arrow = (pts, r, m, parent) => { const g = K.group(0, 0, 0, parent), c = new THREE.CatmullRomCurve3(pts.map(V), false, 'catmullrom', 0.5), b = K.tube(pts, r, m, g, { segs: 60 }), h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.7, r * 4.6, 20), m); b.castShadow = false; g.add(h); g.visible = false; return k => { g.visible = k > 0.03; if (!g.visible) return; const u = clamp01(k), p = c.getPointAt(u), q = c.getTangentAt(u); b.grow(u); h.position.copy(p); h.rotation.z = Math.atan2(q.y, q.x) - PI / 2; }; };
  const check = (size, parent) => { const g = K.group(0, 0, 0, parent), pts = [[-0.72, 0.05], [-0.45, 0.32], [-0.12, -0.02], [0.62, 0.78], [0.9, 0.5], [-0.12, -0.58]], m = (c, k, z) => { const a = K.flat(pts.map(p => [p[0] * k, p[1] * k]), basic({ color: c, toneMapped: false, depthTest: false, transparent: true }), 0, 0, z, g); a.renderOrder = 11 + (z > 0 ? 1 : 0); }; m('#ffffff', 1.22, 0); m('#22c55e', 1, 0.01); g.userData.size = size; return g; };

  // =============== the backyard ===============
  K.studio('#1787e0', '#bfe8ff', scene, { w: 80, h: 46, y: 7, z: -16 });
  const grassM = lib.std({ color: '#7fc84e', roughness: 1 }), snowM = lib.std({ color: '#ffffff', roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.4 });
  K.box(34, 0.2, 16, grassM, 15.7, -0.1, -8.02);
  for (const [x, z, a, b, c] of [[-4, -14, 7, 2.2, '#6fbf5a'], [6, -14.5, 9, 2.7, '#7ecb62']]) K.ball(1, c, x, -0.3, z).scale.set(a, b, 2);
  { const f = instanced(ctx, new THREE.BoxGeometry(0.44, 1.5, 0.08), lib.std({ color: '#f6f8fb' }), 40); for (let i = 0; i < 40; i++) f.set(i, -6 + i * 0.5, 0.75 + 0.05 * (i % 2), -7); f.done(); for (const y of [0.45, 1.15]) K.box(20, 0.1, 0.08, '#dfe6ee', 3.75, y, -6.92); }
  for (const [x, z, s] of [[2.6, -8.6, 1.25], [4.9, -9.4, 1.5], [0.2, -9.8, 1.15]]) { K.cyl(0.16 * s, 0.22 * s, 2.4 * s, '#7a5230', x, 1.2 * s, z); for (const [a, b, c, r] of [[0, 2.7, 0, 1.0], [-0.62, 2.3, 0.2, 0.7], [0.66, 2.35, 0.1, 0.72]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), a ? lib.mat.leafA : lib.mat.leafB); m.position.set(x + a * s, b * s, z + c * s); m.castShadow = true; scene.add(m); } }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), lib.soil()); s.position.set(0, -4.2, -0.03); scene.add(s); }

  // =============== the house: foundation, frame, siding ===============
  const HD = 2.9, frameM = lib.std({ color: wood, emissive: '#ffb300', emissiveIntensity: 0 });
  K.box(0.36, 4.2, HD, lib.mat.concrete, -1.46, -0.74, -HD / 2); K.box(0.36, 0.09, HD, '#a9b86a', -1.46, 1.405, -HD / 2 + 0.004); K.box(0.22, 0.5, HD, frameM, -1.41, 1.7, -HD / 2 + 0.008);
  K.box(4, 0.44, 0.16, frameM, -3.52, 1.68, -0.08); K.box(4.24, 0.08, HD, '#edc88f', -3.42, 1.99, -HD / 2 + 0.006); K.box(0.22, 5, 0.16, frameM, -1.41, 4.53, -0.08); K.box(0.05, 5, HD, '#ffffff', -1.55, 4.53, -HD / 2);
  K.rect(4, 5.2, '#ffd9ad', -3.55, 4.6, -HD + 0.02); K.rect(4, 3.4, '#8f98a1', -3.6, -0.2, -HD + 0.02); K.box(0.05, 4.6, HD, '#efd19b', -1.285, 3.74, -HD / 2 + 0.002);
  const sidM = [lib.std({ color: '#a9cdea' }), lib.std({ color: '#b9d9f2' })], clap = Array.from({ length: 13 }, (_, i) => { const g = K.group(-1.26, 2.36 + i * 0.36, 0); slab([[0, -0.36], [0.085, -0.36], [0.03, 0.02], [0, 0.02]], HD, -HD + 0.004, sidM[i % 2], g); return g; });
  const hole = [1.8, 1.58].map(y => K.rect(0.4, 0.05, '#2a1608', -1.45, y, 0.018));

  // =============== the deck ===============
  const DK = K.group(), DD = 2.5, ledM = lib.std({ color: '#d9954f', emissive: '#ffb300', emissiveIntensity: 0 });
  const setDeck = (th, px, py, dx = 0, dy = 0) => { const c = Math.cos(th), s = Math.sin(th); DK.rotation.z = th; DK.position.set(px - (c * px - s * py) + dx, py - (s * px + c * py) + dy, 0); };
  K.box(0.2, 0.46, DD, ledM, -1.15, 1.69, -DD / 2, DK);
  for (const z of [-0.075, -0.86, -1.65, -2.42]) K.box(3.1, 0.36, 0.14, wood, 0.5, 1.7, z, DK); K.box(0.12, 0.38, DD, dark, 2.1, 1.7, -DD / 2 + 0.003, DK);
  for (let i = 0; i < 12; i++) K.box(0.258, 0.09, DD + 0.08, i % 2 ? '#d99f5f' : '#ecbb80', -0.9 + i * 0.27, 1.93, -DD / 2 - 0.03, DK);
  for (const x of [-0.9, 0, 0.9, 1.8]) { K.box(0.1, 0.95, 0.1, '#ffffff', x, 2.44, -2.46, DK); } K.box(3.1, 0.1, 0.12, '#ffffff', 0.55, 2.93, -2.46, DK); for (let i = 0; i < 13; i++) K.box(0.04, 0.8, 0.04, '#ffffff', -0.72 + i * 0.22, 2.42, -2.46, DK); K.box(0.1, 0.95, 0.1, '#ffffff', 2.1, 2.44, -2.46, DK); K.box(0.1, 0.1, 2.4, '#ffffff', 2.1, 2.93, -1.28, DK); for (let i = 0; i < 9; i++) K.box(0.04, 0.82, 0.04, '#ffffff', 2.1, 2.42, -0.2 - i * 0.26, DK); K.box(0.1, 0.95, 0.1, '#ffffff', 2.1, 2.44, -0.09, DK);
  const nailM = lib.std({ color: '#cfd8e0', roughness: 0.35, metalness: 0.3 }), nails = K.group(0, 0, 0, DK); for (const [y, z] of [[1.8, 0.03], [1.58, 0.03], [1.8, -0.8], [1.6, -1.5], [1.8, -2.2]]) { const n = K.group(0, y, z, nails); const a = K.cyl(0.026, 0.026, 0.52, nailM, -1.36, 0, 0, n, 12); a.rotation.z = PI / 2; const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.07, 12), nailM); tip.rotation.z = PI / 2; tip.position.set(-1.655, 0, 0); n.add(tip); const h = K.cyl(0.07, 0.07, 0.035, nailM, -1.035, 0, 0, n, 16); h.rotation.z = PI / 2; }
  const boltM = lib.std({ color: '#ffffff', roughness: 0.25, metalness: 0.35, emissive: '#9fc4e8', emissiveIntensity: 0.3 }), bolt = K.group(0, 1.69, 0.05, DK); { const a = K.cyl(0.055, 0.055, 0.78, boltM, -1.33, 0, 0, bolt, 18); a.rotation.z = PI / 2; const w = K.cyl(0.15, 0.15, 0.035, '#9aa7b4', -1.03, 0, 0, bolt, 24); w.rotation.z = PI / 2; const h = K.cyl(0.12, 0.12, 0.1, boltM, -0.965, 0, 0, bolt, 6); h.rotation.z = PI / 2; for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.009, 6, 18), nailM); r.rotation.y = PI / 2; r.position.x = -1.69 + i * 0.035; bolt.add(r); } }
  const nut = K.group(-1.6, 1.69, 0.05); { const w = K.cyl(0.15, 0.15, 0.035, '#9aa7b4', 0.05, 0, 0, nut, 24); w.rotation.z = PI / 2; const h = K.cyl(0.12, 0.12, 0.1, boltM, -0.02, 0, 0, nut, 6); h.rotation.z = PI / 2; }
  // rot at the back of the ledger, and the strip of metal over it
  const rotM = basic({ color: '#2e1a0c' }), rot = K.group(-1.25, 1.69, 0.012, DK); K.flat([[0, -0.23], [0.13, -0.23], [0.09, -0.14], [0.16, -0.07], [0.1, 0.01], [0.17, 0.09], [0.11, 0.16], [0.15, 0.23], [0, 0.23]], rotM, 0, 0, 0, rot); const rotW = K.group(-1.3, 1.69, 0.016); K.flat([[0, -0.24], [-0.1, -0.24], [-0.06, -0.12], [-0.14, -0.03], [-0.07, 0.08], [-0.12, 0.16], [-0.05, 0.24], [0, 0.24]], rotM, 0, 0, 0, rotW);
  const mush = K.group(0, 0, 0, DK); for (const [x, y, s] of [[-1.13, 1.5, 1], [-1.02, 1.62, 0.8], [-1.08, 1.8, 0.65]]) { const g = K.group(x, y, 0.05, mush); g.scale.setScalar(s); K.cyl(0.022, 0.028, 0.09, '#fff3da', 0, 0.02, 0, g, 10); const c = K.ball(0.07, '#ff6a4d', 0, 0.07, 0, g, 16); c.scale.y = 0.6; }
  const metM = lib.std({ color: '#f4faff', roughness: 0.2, emissive: '#7fc4ff', emissiveIntensity: 0.35 }), strip = K.group(); K.box(0.035, 0.42, DD, metM, -1.235, 2.13, -DD / 2 + 0.02, strip); K.box(0.31, 0.035, DD, metM, -1.1, 1.94, -DD / 2 + 0.022, strip); K.box(0.035, 0.17, DD, metM, -0.96, 1.87, -DD / 2 + 0.024, strip); const kick = K.box(0.1, 0.03, DD, metM, -0.925, 1.775, -DD / 2 + 0.026, strip); kick.rotation.z = -0.6;

  // on the deck: chair, grill, snow, the guests
  const chair = K.group(1.25, 1.98, -0.75, DK); for (let i = 0; i < 4; i++) K.box(0.17, 0.04, 0.62, i % 2 ? '#ffffff' : '#ff4d6d', -0.2 + i * 0.18, 0.26, 0, chair); for (let i = 0; i < 4; i++) { const b = K.box(0.04, 0.17, 0.62, i % 2 ? '#ffffff' : '#ff4d6d', -0.32 - i * 0.05, 0.36 + i * 0.16, 0, chair); b.rotation.z = 0.3; } for (const x of [-0.26, 0.38]) for (const z of [-0.27, 0.27]) K.box(0.04, 0.28, 0.04, '#dfe6ee', x, 0.13, z, chair);
  const grill = K.group(0, 0, 0, DK); K.lathe([[0, 0], [0.22, 0.05], [0.33, 0.2], [0.35, 0.32], [0, 0.32]], '#23262b', 0, 0.42, 0, grill); K.ball(0.35, '#e5322d', 0, 0.75, 0, grill).scale.y = 0.55; for (const a of [0, 2.1, 4.2]) K.cyl(0.025, 0.025, 0.45, '#8d99a6', 0.2 * Math.cos(a), 0.22, 0.2 * Math.sin(a), grill);
  const smk = K.smoke({ n: 14, color: '#ffffff', opacity: 0.5, parent: DK }), crowd = K.ducks(4, { hat: 'party', parent: DK }); ['#ff4d6d', '#2f8dff', '#22c55e', '#ff8a1f'].forEach((c, i) => crowd.hatColor(i, c));
  const snowD = K.group(0.55, 1.98, -DD / 2, DK); K.rbox(3.2, 0.09, DD, 0.04, snowM, 0, 0.04, 0, snowD);

  // =============== the other end: posts, frost, footing ===============
  const PG = K.group(), PX = 1.8; for (const z of [-0.13, -2.32]) K.box(0.2, 1.34, 0.2, dark, PX, 0.75, z, PG); K.box(0.24, 0.2, DD, '#a86f3a', PX, 1.42, -DD / 2 + 0.01, PG); const paver = K.group(0, 0, 0, PG); for (const z of [-0.13, -2.32]) K.box(0.44, 0.1, 0.4, '#c3cad1', PX, 0.05, z, paver); const foot = K.group(0, 0, 0, PG); for (const z of [-0.13, -2.32]) { K.box(0.3, 0.04, 0.26, '#eef4fa', PX, 0.06, z, foot); for (const s of [-1, 1]) K.box(0.035, 0.24, 0.22, '#eef4fa', PX + 0.12 * s, 0.17, z, foot); }
  const FD = 0.85, frM = basic({ color: '#4fb8ff', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), frost = K.rect(34, FD, frM, 15.7, 0, 0.004, scene, 'top'), frLine = K.box(34, 0.045, 0.02, basic({ color: '#e8fbff', toneMapped: false }), 15.7, -FD, 0.02), frR = rng(8), FC = Array.from({ length: 70 }, () => [-1.2 + 5.4 * frR(), -0.06 - 0.74 * frR(), 0.03 + 0.035 * frR(), frR() * 3]), cry = instanced(ctx, new THREE.OctahedronGeometry(1, 0), basic({ color: '#f2fdff', toneMapped: false }), 70);
  const snowL = K.box(34, 0.06, 15.9, snowM, 15.72, 0.02, -8.01);
  const N = 24, hump = Array.from({ length: N + 1 }, (_, i) => { const u = i / N * 2 - 1; return [u * 1.05, 0.5 + 0.5 * Math.cos(u * PI)]; }), bulge = K.group(PX, 0, 0); slab([[-1.05, -0.02], ...hump, [1.05, -0.02]], 2.9, -2.9, lib.std({ color: '#5b7f9f' }), bulge); const bulgeT = K.group(PX, 0.045, 0); slab([...hump, ...[...hump].reverse().map(p => [p[0], p[1] - 0.12])], 2.92, -2.91, snowM, bulgeT);
  const flR = rng(31), FL = Array.from({ length: 60 }, () => [flR(), flR(), flR(), 0.03 + 0.03 * flR(), flR() * 6]), flk = instanced(ctx, new THREE.SphereGeometry(1, 6, 5), basic({ color: '#ffffff' }), 60);
  const HB = -1.38, pit = K.rect(0.6, 1, '#2a1608', PX, 0.0, 0.012, scene, 'top'), pitF = K.rect(0.96, 0.32, '#2a1608', PX, HB, 0.013, scene, 'bottom'), conM = lib.std({ color: '#d3d9df', roughness: 0.8, emissive: '#ffffff', emissiveIntensity: 0.12 }), con = K.group(PX, HB, 0.02); { const a = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1, 0.04).translate(0, 0.5, 0), conM); con.add(a); con.userData.a = a; const b = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1, 0.045).translate(0, 0.5, 0), conM); con.add(b); con.userData.b = b; }
  const chute = K.group(PX + 0.78, 1.0, 0.25); { const c = K.box(0.9, 0.05, 0.34, '#ff8a1f', 0.2, 0.12, 0, chute); c.rotation.z = 0.55; const s1 = K.box(0.9, 0.14, 0.04, '#e8791a', 0.2, 0.18, 0.17, chute); s1.rotation.z = 0.55; } const stream = K.tube([[PX + 0.55, 0.92, 0.2], [PX + 0.25, 0.75, 0.16], [PX + 0.06, 0.3, 0.12], [PX, -0.5, 0.1], [PX, HB + 0.1, 0.1]], 0.07, conM);

  // =============== water ===============
  const rR = rng(5), RN = Array.from({ length: 90 }, () => [rR(), rR(), rR(), 0.8 + 0.5 * rR()]), rain = instanced(ctx, new THREE.BoxGeometry(0.018, 0.34, 0.018), basic({ color: '#a8dcff', transparent: true, opacity: 0.85 }), 90);
  const path = pts => new THREE.CatmullRomCurve3(pts.map(V), false, 'catmullrom', 0.1), badW = K.dots(path([[-1.17, 5.4, 0.06], [-1.17, 3.2, 0.06], [-1.165, 2.03, 0.06], [-1.25, 1.94, 0.06], [-1.25, 1.44, 0.06], [-1.25, 0.2, 0.06]]), 36, { r: 0.045, color: '#3aa8ff' }), goodW = K.dots(path([[-1.17, 5.4, 0.06], [-1.17, 3.2, 0.06], [-1.165, 2.02, 0.07], [-1.12, 1.99, 0.07], [-0.95, 1.98, 0.07], [-0.9, 1.75, 0.07], [-0.86, 0.9, 0.07], [-0.85, 0.05, 0.07]]), 36, { r: 0.045, color: '#3aa8ff' });
  const film = K.rect(0.035, 0.5, basic({ color: '#3aa8ff', toneMapped: false }), -1.252, 1.94, 0.05, scene, 'top');

  // =============== ducks, arrows, words ===============
  const hero = makeDuck(ctx), insp = makeDuck(ctx), put = (d, x, y, z, s, ry = 0, rz = 0, sy = 1) => { const g = d.group; g.visible = s > 0.02; g.position.set(x, y, z); g.scale.set(Math.max(s, 1e-3), Math.max(s, 1e-3) * sy, Math.max(s, 1e-3)); g.rotation.set(0, ry, rz); };
  DK.add(hero.group); const shades = K.group(0, 0, 0, hero.group); K.rbox(0.07, 0.12, 0.42, 0.03, '#15171c', 0.43, 0.77, 0, shades); const cup = K.group(0.42, 0.3, 0.32, hero.group); K.cyl(0.08, 0.06, 0.2, '#ff8a1f', 0, 0, 0, cup, 14); K.cyl(0.012, 0.012, 0.24, '#ffffff', 0.02, 0.16, 0, cup, 8).rotation.z = -0.3;
  const torch = K.group(0.42, 0.36, 0.3, insp.group); { const b = K.cyl(0.06, 0.06, 0.3, '#23262b', 0, 0, 0, torch, 14); b.rotation.z = PI / 2; const h = K.cyl(0.1, 0.065, 0.12, '#e5322d', 0.2, 0, 0, torch, 16); h.rotation.z = -PI / 2; } const beamM = basic({ color: '#ffe95a', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), beam = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1, 26, 1, true).translate(0, -0.5, 0), beamM); scene.add(beam);
  const aW = [-0.45, 0.45, 1.35].map(x => arrow([[x, 3.9, 0.3], [x, 3.4, 0.3], [x, 3.05, 0.3]], 0.075, red, scene)), aOut = arrow([[-1.1, 2.5, 0.35], [-0.8, 2.5, 0.35], [-0.42, 2.5, 0.35]], 0.06, red, scene), aDown = arrow([[-0.62, 2.95, 0.35], [-0.62, 2.7, 0.35], [-0.62, 2.35, 0.35]], 0.055, red, scene), aBolt = arrow([[-0.75, 2.42, 0.35], [-0.5, 2.42, 0.35], [-0.2, 2.42, 0.35]], 0.055, red, scene), aUp = [1.12, 2.48].map(x => arrow([[x, -0.75, 0.2], [x, -0.4, 0.2], [x, 0.12, 0.2]], 0.075, blu, scene));
  const tLed = K.tag('LEDGER', { h: 0.42, color: '#ffd91f' }), tFr = K.tag('FROZEN', { h: 0.4, color: '#7fd4ff' }), ok1 = check(0.34, scene), ok2 = check(0.2, scene), xNo = K.cross(0.9, -1.15, 1.7, 0.6);
  const dust = K.burst({ n: 34, color: '#f0d9b0', size: 0.13, speed: 3.0, g: 4, up: 0.5, life: 0.9, seed: 3 }), chips = K.burst({ n: 18, color: '#8a5a34', size: 0.05, speed: 2.2, g: 7, up: 0.4, life: 0.7, seed: 7 }), ping = K.burst({ n: 16, color: '#ffe14d', size: 0.035, speed: 2.0, g: 5, up: 0.3, life: 0.5, seed: 11 });

  // =============== camera ===============
  const P0 = [0.55, 3.55, 12.4], L0 = [0.36, 2.3, -0.8], PU = 0.015, back = P0.map((v, i) => L0[i] + (v - L0[i]) / (1 - PU));      // the last shot ends exactly where the first one starts
  ctx.shots([
    { at: 0, offset: 0, pos: P0, look: L0, push: 0.05 },
    { at: 'tease', offset: 0, blend: 0.01, pos: [0.75, 7.1, 9.4], look: [0.5, 2.55, -1.1], push: 0.06 },
    { at: 'ledger', offset: 0, blend: 0.01, pos: [-0.2, 2.9, 8.8], look: [-0.35, 2.2, -0.4], push: 0.05 },
    { at: tHold, offset: 0, blend: 0.5, pos: [0.3, 3.3, 10.6], look: [0.2, 2.45, -0.5], push: 0.03 },
    { at: tName - 0.15, offset: 0, blend: 0.45, pos: [-0.8, 2.6, 5.9], look: [-0.9, 2.08, -0.2], push: 0.04 },
    { at: 'nails', offset: 0, blend: 0.01, pos: [-0.85, 2.6, 5.5], look: [-0.92, 2.1, -0.1], push: 0.06 },
    { at: 'bolts', offset: 0, blend: 0.01, pos: [-1.05, 2.55, 5.3], look: [-1.1, 2.05, -0.1], push: 0.06 },
    { at: 'rain', offset: 0, blend: 0.01, pos: [-0.7, 2.75, 6.0], look: [-0.82, 2.15, -0.1], push: 0.08 },
    { at: 'flash', offset: 0, blend: 0.01, pos: [-0.8, 2.75, 5.5], look: [-0.88, 2.2, -0.1], push: 0.05 },
    { at: 'frost', offset: 0, blend: 0.01, pos: [0.95, 2.1, 11.6], look: [0.75, 0.92, -0.7], push: 0.05 },
    { at: 'footing', offset: 0, blend: 0.01, pos: [1.35, 1.9, 10.4], look: [1.25, 0.72, -0.6], push: 0.05 },
    { at: 'check', offset: 0, blend: 0.01, pos: [0.1, 1.5, 8.7], look: [-0.2, 1.02, -0.7], push: 0.06 },
    { at: tHow, offset: 0, blend: 0.01, pos: back, look: L0, push: PU },
  ]);

  const G4 = [[-0.35, -1.7, 0.62, 0.3], [0.2, -0.75, 0.66, -0.2], [0.55, -1.75, 0.6, 0.2], [-0.55, -0.7, 0.58, 0.1]];      // the four guests: x, z, size, turn
  const PILE = [[-0.62, -1.5, 2.3], [-0.2, -0.7, -1.9], [0.28, -1.6, 2.7], [-0.9, -0.75, 1.5]];                             // and where they land: x, z, roll
  return t => {
    const inn = b => t >= S(b) && t < E(b), last = t >= tHow, hk = t < S('tease'), te = inn('tease'), le = inn('ledger'), na = inn('nails'), bo = inn('bolts'), ra = inn('rain'), fl = inn('flash'), fr = inn('frost'), fo = inn('footing'), ck = t >= S('check') && !last;
    const wide = hk || last, winter = fr || fo;
    // ---- how the deck stands
    let th = 0, px = PX, py = 1.53, dx = 0, dy = 0, shake = 0; const crashed = hk && t >= tCrash;
    if (last) th = 0.13 * clamp01((t - tHow) / (END - tHow)) ** 1.5;
    if (hk) { th = t < tRip ? 0.13 + 0.09 * (t / tRip) : t < tCrash ? 0.22 + 0.265 * ((t - tRip) / (tCrash - tRip)) ** 2 : 0.485 + 0.05 * hit(tCrash, t); shake = t < tRip ? 0.012 : crashed ? 0.13 * Math.exp(-(t - tCrash) * 6) : 0.02; }
    if (le) dy = -0.02 * hit(tHold + 0.35, t);
    if (na) { dx = 0.09 * smooth(tPull, tPull + 0.3, t) + 0.015 * Math.sin(t * 40) * inOut(tPull, tSlide + 0.1, t) + 0.44 * smooth(tSlide, tOut + 0.05, t); px = PX; th = 0.055 * smooth(tOut, tOut + 0.22, t) + 0.02 * hit(tOut + 0.2, t); dy = -0.02 * Math.abs(hit(tGreat + 0.2, t)); shake = 0.03 * Math.abs(hit(tOut + 0.05, t)); }
    if (bo) dx = 0.03 * hit(tFrame + 0.35, t) * 0.5;
    const up = fr ? 0.16 * smooth(tSwell, tSwell + 0.4, t) + 0.5 * smooth(tShove, tAir + 0.15, t) + 0.03 * hit(tAir + 0.1, t) : 0;
    if (fr) { px = -1.15; py = 1.7; th = Math.asin(up / 2.95); shake = 0.05 * Math.abs(hit(tAir + 0.05, t)); }
    setDeck(th, px, py, dx, dy); PG.position.y = up; ctx.shake = shake;

    // ---- ledger, nails, bolt, rot, strip
    const ledK = le ? smooth(tOne, tOne + 0.2, t) * (0.75 + 0.25 * Math.sin(t * 9)) : 0; ledM.emissiveIntensity = 0.55 * ledK; frameM.emissiveIntensity = bo ? 0.4 * smooth(tFrame, tFrame + 0.2, t) : 0;
    const nailed = wide || te || le || na || ck; nails.visible = nailed; nailM.color.set(ck || wide ? '#c4622d' : '#dfe7ee'); hole.forEach(h => { h.visible = nailed; });
    const bk = bo ? clamp01((t - tBolt) / 0.5) : 1; bolt.visible = !nailed && bk > 0; bolt.position.x = 1.15 * (1 - smooth(0, 1, bk)); bolt.rotation.x = (1 - bk) * 9; nut.visible = !nailed && (!bo || t > tBolt + 0.5); nut.position.x = -1.6 - 0.35 * (bo ? 1 - smooth(tBolt + 0.5, tBolt + 0.72, t) : 0); nut.rotation.x = bo ? (1 - smooth(tBolt + 0.5, tBolt + 0.78, t)) * 7 : 0;
    const rk = ra ? smooth(tRot, tSee, t) : 0; rot.visible = rotW.visible = rk > 0.01; rot.scale.x = rotW.scale.x = Math.max(1e-3, rk * 1.1); mush.visible = ra; mush.children.forEach((m, i) => { const k = pop(tSee - 0.75 + i * 0.22, t); m.visible = k > 0.01; m.scale.setScalar(Math.max(1e-3, k * [1, 0.8, 0.65][i])); });
    const sk = fl ? smooth(tTuck, tStrip + 0.25, t) : 0; strip.visible = fl && sk > 0.01; strip.position.set(1.5 * (1 - sk), 0.12 * Math.sin(sk * PI), 0); strip.rotation.z = 0; clap[0].rotation.z = fl ? 0.32 * smooth(tTuck - 0.05, tTuck + 0.2, t) * (1 - smooth(tStrip + 0.15, tStrip + 0.4, t)) : 0;

    // ---- rain, and where the water goes
    const wet = (ra ? smooth(S('rain') - 0.01, S('rain') + 0.25, t) : 0) + (fl ? 1 : 0); rain.mesh.visible = wet > 0.02; if (wet > 0.02) { RN.forEach((r, i) => { const y = 6 - ((r[1] * 6 + t * 9 * r[3]) % 6); rain.set(i, -1.08 + 4.4 * r[0], y, -2.4 * r[2] + 0.2, y < 2.1 && r[2] > 0.1 ? 1e-3 : wet); }); rain.done(); }
    badW.flow(t * 2.3, 0, ra ? lerp(0.3, 1, smooth(tBehind - 0.3, tBehind + 0.55, t)) : 0, ra ? wet : 0); film.visible = ra && t > tBehind; film.scale.y = Math.max(1e-3, smooth(tBehind, tBehind + 0.5, t));
    goodW.flow(t * 2.6, 0, fl ? lerp(0.52, 1, smooth(tRuns, tRuns + 0.6, t)) : 0, fl ? smooth(tStrip + 0.05, tStrip + 0.3, t) : 0);

    // ---- winter: frost, snow, the bulge; then the hole and the concrete
    const fk = fr ? smooth(tFrz, tFrz + 0.7, t) : fo ? 1 : 0, sn = fr ? smooth(tWin, tWin + 0.7, t) : fo ? 1 : 0; frost.visible = frLine.visible = fk > 0.01; frost.scale.y = Math.max(1e-3, fk); frLine.position.y = -FD * fk; snowL.visible = sn > 0.01; snowL.position.y = -0.02 + 0.045 * sn; snowD.visible = winter && sn > 0.02; snowD.scale.y = Math.max(1e-3, sn);
    cry.mesh.visible = fk > 0.02; if (fk > 0.02) { FC.forEach((c, i) => cry.set(i, c[0], c[1], 0.03, (fo && t > tDig && Math.abs(c[0] - PX) < 0.4 ? 0 : c[2]) * clamp01((fk * FD + c[1]) * 8) * (0.85 + 0.15 * Math.sin(t * 5 + c[3])), c[3], c[3], 0)); cry.done(); }
    flk.mesh.visible = sn > 0.02; if (sn > 0.02) { FL.forEach((f, i) => flk.set(i, -1 + 6 * f[0] + 0.3 * Math.sin(t * 1.3 + f[4]), 6 - ((f[1] * 8 + t * 1.2) % 8) * 0.75, lerp(-5, 0.6, f[2]), f[3] * sn)); flk.done(); }
    bulge.visible = bulgeT.visible = up > 0.01; bulge.scale.y = Math.max(1e-3, up + 0.02); bulgeT.scale.y = Math.max(1e-3, up + 0.02); bulgeT.position.y = 0.045; paver.visible = !fo; foot.visible = fo && t > tPour + 0.95;
    const dk = fo ? smooth(tDig, tDig + 0.65, t) : 0, pk = fo ? smooth(tPour, tPour + 0.85, t) : 0; pit.visible = dk > 0.01; pit.scale.y = Math.max(1e-3, -HB * dk); pitF.visible = fo && t > tDig + 0.6; pitF.scale.y = Math.max(1e-3, smooth(tDig + 0.6, tDig + 0.8, t));
    con.visible = pk > 0.01; con.userData.a.scale.y = Math.max(1e-3, (-HB + 0.05) * pk); con.userData.b.scale.y = Math.max(1e-3, Math.min(0.28, (-HB + 0.05) * pk)); const chK = fo ? inOut(tPour - 0.3, tPour + 1.05, t) : 0; chute.visible = chK > 0.02; chute.scale.setScalar(Math.max(1e-3, chK)); if (fo) { const lo = 1 - 0.75 * pk; stream.range(smooth(tPour + 0.75, tPour + 0.95, t), smooth(tPour - 0.1, tPour + 0.12, t) * lo); } else stream.visible = false;
    if (fo) PG.position.y = 0.62 * (1 - smooth(tPour + 0.85, tPour + 1.1, t)) * smooth(S('footing') - 0.02, S('footing') + 0.01, t); if (fo) setDeck(Math.asin(PG.position.y / 2.95), -1.15, 1.7);

    // ---- who is up there
    const party = te || le || na || bo || ra || fl, fall = hk ? clamp01((t - tRip) / (tCrash - tRip)) : 0, fly = hk ? clamp01((t - tCrash) / 0.55) : 0; crowd.show(!fl && !ra && !bo);
    G4.forEach((g, i) => {
      const [x, z, s, ry] = g, p = PILE[i];
      if (wide) { const sl = last ? 0 : 0.18 * clamp01(t / tRip) + 0.5 * fall * fall, a = fly * fly * (3 - 2 * fly); crowd.set(i, lerp(x - sl, p[0], a), 1.98 + (0.55 + 0.25 * (i % 3)) * 4 * fly * (1 - fly) + 0.28 * a * (Math.abs(p[2]) > 1.8 ? 1.5 : 0.8), lerp(z, p[1], a), s, ry, last ? 0 : lerp(0.12 * Math.sin(t * 22 + i), p[2], a) + (fly >= 1 ? 0.12 * Math.sin(t * 14 + i * 2) : 0)); return; }
      const jump = te || ck ? 0.16 * Math.abs(Math.sin(t * 7 + i * 1.3)) : le ? 0.42 * K.hop(tHold - 0.15, tHold + 0.35, t) : na ? 0.3 * K.hop(tGreat - 0.25, tGreat + 0.2, t) : 0, slide = fr ? -0.55 * smooth(tShove + 0.1, tAir + 0.2, t) * (0.4 + 0.5 * i / 3 + (x > 0 ? 0.5 : 0)) : 0;
      crowd.set(i, Math.max(-0.98 + 0.3 * i, x + slide), 1.98 + jump, z, s, ry + (te || ck ? 0.5 * Math.sin(t * 3.5 + i) : 0), (na && t > tPull ? 0.08 * Math.sin(t * 26 + i) : 0) + (fr ? 0.25 * smooth(tShove, tAir, t) * Math.sin(t * 12 + i) : 0));
    }); crowd.done();
    { const a = hk ? fly : 0; grill.position.set(lerp(1.72 - (hk ? 0.55 * fall : 0), 0.55, a), 1.98 + 1.1 * a * (1 - a) * 4 * 0.5 + 0.25 * a, -1.95); grill.rotation.z = hk ? 0.1 * Math.sin(t * 20) * (1 - a) + 2.0 * a : 0; if (fr) grill.position.x = 1.72 - 0.8 * smooth(tShove + 0.15, tAir + 0.25, t); }
    smk.at(t, 1.72, 2.95, -1.95, { on: te || le || ck ? 1 : 0, rise: 1.6, spread: 0.3, size: 0.22, life: 1.5 });
    // the one in the chair: relaxed, then not
    chair.position.set(1.25, 1.98, -0.75); chair.rotation.z = 0; let hx = 1.27, hy = 2.24, hz = -0.75, hs = 0.8, hr = 0.12, hry = PI; shades.visible = true; cup.visible = !hk || t < tCrash;
    if (wide) { const sl = last ? 0 : 0.12 * clamp01(t / tRip) + 0.75 * fall * fall, a = fly; chair.position.x = lerp(1.25 - sl, 0.55, a * a); chair.position.y = 1.98 + 1.2 * a * (1 - a); chair.rotation.z = last ? 0 : 0.5 * a; hx = lerp(1.27 - sl, 0.1, a); hy = 2.24 + 4 * 1.15 * a * (1 - a) + 0.12 * a; hz = lerp(-0.75, -0.25, a); hr = last ? 0.12 : lerp(0.12 + 0.1 * Math.sin(t * 24), 6.0, a); hry = PI; }
    if (fr) { const sl = 1.35 * smooth(tShove + 0.05, tAir + 0.3, t); chair.position.x = 1.25 - sl; hx = 1.27 - sl; hr = 0.12 + 0.15 * Math.sin(t * 20) * smooth(tShove, tShove + 0.2, t); }
    if (bo || ra || fl) { chair.position.set(0.0, 1.98, -0.9); hx = 0.0; hz = -0.9; hry = ra ? PI + 0.9 * Math.sin((t - S('rain')) * 2.2) : PI; }
    put(hero, hx, hy, hz, hs, hry, -hr);
    // the inspector: walks in under the deck and shines a light at the ledger; gone before the crash
    const ix = ck ? lerp(1.9, 0.18, smooth(S('check'), tLook + 0.9, t)) : last ? 0.18 : 0.18 + 6.0 * clamp01((t - 0.12) / 0.75) ** 1.4, walk = ck ? 1 - smooth(tLook + 0.75, tLook + 0.95, t) : hk ? 1 : 0, look = last ? 0.42 : ck ? 0.42 * smooth(tLook + 0.7, tLook + 1.0, t) : 0;
    const iOn = ck || last || (hk && t < 0.9), iy = 0.02 + 0.06 * Math.abs(Math.sin(t * 13)) * walk, runs = hk && t > 0.1; put(insp, ix, iy, 0.42, iOn ? 0.85 : 0, runs ? 0 : PI, runs ? 0 : -look); torch.visible = !runs; torch.rotation.z = 0.22;
    const lit = ck ? smooth(tLook + 0.55, tLook + 0.75, t) : last || (hk && t < 0.1) ? 1 : 0; beam.visible = lit > 0.02; if (lit > 0.02) { const a = V([ix - 0.52, iy + 0.55, 0.62]), b = V([-1.12, 1.72, 0.3]), d = b.clone().sub(a), L = d.length(); beam.position.copy(a); beam.scale.set(1, L * lit, 1); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); beamM.opacity = 0.42 * lit; }

    // ---- arrows, words, marks, bits flying
    const aw = le ? inOut(tHold, tName - 0.12, t) : 0; aW.forEach((a, i) => a(aw * clamp01((t - tHold) / 0.3 - i * 0.12))); aDown(na ? inOut(tGreat, tPull - 0.05, t) : 0); aOut(na ? inOut(tPull, E('nails') - 0.05, t) : 0); aBolt(bo ? inOut(tFrame + 0.2, E('bolts') + 0.02, t) : 0); aUp.forEach(a => a(fr ? inOut(tSwell, E('frost') - 0.05, t) : fo ? inOut(tPour + 1.05, E('footing') + 0.05, t) : 0));
    tLed.show(le ? clamp01((t - tName) / 0.3) : 0, -0.8, 1.16, 0.6); tFr.show(fr ? clamp01((t - tFrz - 0.25) / 0.3) : fo ? 1 : 0, fo ? 0.52 : -0.35, -0.42, 0.4);
    const mark = (g, k, x, y, z) => { g.visible = k > 0.01; g.position.set(x, y, z); g.scale.setScalar(Math.max(1e-3, k * g.userData.size)); }; mark(ok1, te ? pop(tFine, t) : 0, 0.55, 4.05, 1.0); mark(ok2, na ? pop(tGreat + 0.2, t) * (1 - smooth(tPull - 0.12, tPull, t)) : fo ? 1.6 * pop(tPour + 1.1, t) : 0, na ? -1.55 : 0.95, na ? 1.15 : -0.95, 0.6);
    const xk = ck ? pop(tNail, t) : 0; xNo.visible = xk > 0.01; xNo.scale.setScalar(Math.max(1e-3, xk));
    dust.at(hk ? t - tCrash : -1, -0.9, 0.25, 0.3); chips.at(hk ? t - 0.02 : na ? t - tOut : -1, hk ? -1.2 : -1.2, 1.7, 0.3); ping.at(bo ? t - (tBolt + 0.5) : -1, -0.95, 1.69, 0.3);
  };
}
