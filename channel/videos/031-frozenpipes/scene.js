// Why frozen pipes burst where there's no ice. One set: a house in the snow, cut open, with a pipe that runs from the street
// main through the outside wall to a bathtub. Ice plugs it in the wall; the water between the ice and the shut faucet has nowhere to go.
import { THREE, lerp, clamp01, smooth, rng, easeOutBack, instanced, makeLabel, makeDuck } from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, S = b => tl.start(b), PI = Math.PI, END = tl.duration, LEAD = 0.3;
  const pop = (a, t) => (t <= a ? 0 : easeOutBack(clamp01((t - a) / 0.24)));
  const FL = -4.2, GL = -3.4, PY = -0.9, PX = -1.98, BX = 0.95, FX = 2.45;      // floor, snow, the pipe's two directions, where it breaks, the faucet

  // =============== outside: sky, snow, the street with the water main under it ===============
  K.studio('#58b2ee', '#e9f6fd', scene, { z: -24, w: 130, h: 90 });
  const soil = lib.std({ color: '#96653f', roughness: 0.95 }), snow = lib.std({ color: '#ffffff', roughness: 0.9 }), steel = lib.std({ color: '#c9d3dc', roughness: 0.3, metalness: 0.2 });
  K.box(30, 14, 8, soil, -17.6, GL - 7.35, -4, scene); K.box(30, 14, 7.9, soil, 12.4, FL - 7.9, -4.05, scene);
  K.box(30, 0.4, 8.1, snow, -17.6, GL - 0.2, -4, scene);
  K.box(5.4, 0.5, 8.3, '#4d5661', -10.6, GL - 0.18, -4, scene); for (let i = 0; i < 3; i++) K.box(0.9, 0.02, 0.3, '#ffe14d', -10.6, GL + 0.08, -1.2 - i * 2.4, scene);
  for (const [x, r] of [[-13.9, 1.2], [-7.3, 0.9], [-4.6, 0.6]]) { const b = K.ball(r, snow, x, GL - 0.1, -1.6, scene); b.scale.set(1.5, 0.6, 1); }
  for (const [x, z, r] of [[-20, -16, 9], [-8, -17, 7], [4, -18, 9], [18, -17, 8]]) { const b = K.ball(r, snow, x, GL - 2, z, scene); b.scale.set(1.5, 0.75, 0.5); }
  for (const [x, z, h] of [[-14.6, -5, 5.2], [-5.6, -6, 4.4], [-17.5, -8, 6]]) { K.cyl(0.2, 0.26, 1, '#7a4f30', x, GL + 0.4, z, scene, 10); for (let i = 0; i < 3; i++) { const c = K.cyl(0.02, (1.5 - i * 0.36) * h / 5, h * 0.42, '#2f8a57', x, GL + 0.9 + h * (0.2 + i * 0.25), z, scene, 14); const w = K.cyl(0.02, (0.95 - i * 0.24) * h / 5, h * 0.24, snow, x, c.position.y + h * 0.1, z + 0.02, scene, 14); w.castShadow = false; } }
  { const h = K.group(-6.3, GL, -0.9, scene); K.cyl(0.26, 0.3, 0.9, '#ff3f34', 0, 0.45, 0, h); K.ball(0.27, '#ff3f34', 0, 0.92, 0, h); for (const s of [-1, 1]) { const c = K.cyl(0.12, 0.12, 0.2, '#ffd84d', s * 0.32, 0.6, 0, h, 14); c.rotation.z = PI / 2; } const c = K.ball(0.28, snow, 0, 1.05, 0, h); c.scale.y = 0.5; }
  { const m = K.cyl(1.15, 1.15, 0.9, '#5c7d9c', -10.6, -8.2, -0.3, scene, 40); m.rotation.x = PI / 2; const w = K.cyl(0.9, 0.9, 0.96, lib.std({ color: '#2fa8f5', emissive: '#1d7fd0', emissiveIntensity: 0.45 }), -10.6, -8.2, -0.28, scene, 40); w.rotation.x = PI / 2; }
  const flakes = instanced(ctx, new THREE.SphereGeometry(0.075, 8, 6), K.basic({ color: '#ffffff' }), 110), fR = rng(4), FK = Array.from({ length: 110 }, () => [-2.9 - fR() * 13.5, fR(), -2.6 + fR() * 3.4, 0.7 + 0.6 * fR(), fR() * 6]);
  const sun = K.glow('#ffd84d', 7, -8.4, 7.6, -6, scene);

  // =============== the house: an outside wall you can see into, and a pink bathroom ===============
  const wallTop = 6.4, H = wallTop - FL;
  for (let y = FL - 0.2; y < wallTop; y += 0.5) { const b = K.box(0.15, 0.56, 3.6, '#5b9bd8', -2.63, y + 0.25, -1.82, scene); b.rotation.z = -0.07; }
  K.box(0.1, H + 0.4, 3.6, '#d9a866', -2.5, FL + H / 2, -1.8, scene); K.box(0.13, H + 0.2, 3.6, '#ffffff', -1.46, FL + H / 2, -1.8, scene);
  for (let i = 0; i < 18; i++) { const b = K.rbox(0.9, 0.62, 2.9, 0.16, i % 2 ? '#ffd66b' : '#ffcb4f', -1.98, FL + 0.32 + i * 0.6, -1.95, scene); b.scale.x = 1 + 0.04 * Math.sin(i * 2.1); }
  K.box(1.35, 4.2, 3.6, '#b4bcc4', -1.98, FL - 2.13, -1.85, scene); K.box(1.9, 0.6, 3.6, '#a3acb5', -1.98, FL - 4.4, -1.85, scene);
  const tile = K.canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8fa6'; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 8); g.fill(); }, true); tile.repeat.set(14, 6);
  K.box(9.8, 4.3, 0.2, lib.std({ map: tile, roughness: 0.5 }), 3.4, FL + 2.15, -3.0, scene); K.box(9.8, 6.4, 0.18, '#fff0cf', 3.4, FL + 7.5, -3.02, scene); K.box(9.8, 0.22, 0.4, '#ffffff', 3.4, FL + 4.36, -2.9, scene);
  K.box(9.8, 0.3, 3.3, '#e9edf2', 3.4, FL - 0.15, -1.65, scene); K.box(9.8, 0.45, 3.2, '#c08a50', 3.4, FL - 0.52, -1.7, scene);
  K.box(10.4, 0.35, 3.6, '#ffffff', 3.1, wallTop, -1.8, scene);
  { const r = K.group(-3.7, wallTop - 0.35, -1.8, scene); r.rotation.z = 0.52; K.box(11, 0.35, 3.9, '#8a5a3c', 5.2, 0, 0, r); K.box(11.1, 0.5, 4.0, snow, 5.2, 0.4, 0, r); }

  // a window with snow outside, so the bathroom always shows that it's freezing out
  const win = K.group(2.3, 1.36, -2.9, scene), pane = K.basic({ color: '#8fd2f7' }), white = K.basic({ color: '#ffffff' }); K.box(2.2, 1.9, 0.1, '#ffffff', 0, 0, 0, win); K.box(1.94, 1.64, 0.02, pane, 0, 0, 0.06, win).castShadow = false; K.flat([[-0.97, -0.82], [0.97, -0.82], [0.97, -0.46], [0.45, -0.6], [-0.15, -0.42], [-0.6, -0.55], [-0.97, -0.5]], white, 0, 0, 0.078, win);
  K.box(0.1, 1.64, 0.05, '#ffffff', 0, 0, 0.1, win); K.box(1.94, 0.1, 0.05, '#ffffff', 0, 0, 0.1, win); K.box(2.44, 0.14, 0.32, '#ffffff', 0, -0.98, 0.12, win);
  const wf = instanced(ctx, new THREE.SphereGeometry(0.05, 8, 6), white, 22), wR = rng(12), WF = Array.from({ length: 22 }, () => [(wR() - 0.5) * 1.8, wR(), 0.7 + 0.5 * wR(), wR() * 6]); win.add(wf.mesh); wf.mesh.castShadow = false;

  // the tub, open at the front, with foam and a duck in a shower cap
  const TX = 2.35, tub = K.group(TX, FL + 0.32, -0.9, scene); K.rbox(3.3, 0.16, 1.9, 0.07, '#ffffff', 0, 0, 0, tub); K.box(3.2, 1.35, 0.12, '#ffffff', 0, 0.7, -0.9, tub); for (const s of [-1, 1]) { K.box(0.14, 1.35, 1.9, '#ffffff', s * 1.62, 0.7, 0, tub); K.ball(0.17, '#ffc21f', s * 1.25, -0.17, 0.6, tub); }
  { const r = K.cyl(0.11, 0.11, 3.5, '#ffffff', 0, 1.38, -0.9, tub, 14); r.rotation.z = PI / 2; for (const s of [-1, 1]) { const e = K.cyl(0.11, 0.11, 1.95, '#ffffff', s * 1.62, 1.38, 0, tub, 14); e.rotation.x = PI / 2; } }
  const wet = lib.std({ color: '#3fb2f7', emissive: '#1d86d8', emissiveIntensity: 0.3, transparent: true, opacity: 0.72, roughness: 0.15 }); const bath = K.box(3.08, 1, 1.75, wet, 0, 0.5, 0, tub); bath.castShadow = false;
  const foam = K.group(0, 0, 0, tub), fmR = rng(8); for (let i = 0; i < 26; i++) K.ball(0.1 + 0.15 * fmR(), snow, -1.4 + 2.8 * fmR(), 1.04 + 0.12 * fmR(), -0.6 + 1.35 * fmR(), foam, 12);
  const bather = makeDuck(ctx); scene.add(bather.group); bather.group.children.slice(-3).forEach(m => { m.visible = false; });
  { const c = K.group(0.2, 0.84, 0, bather.group); c.rotation.z = 0.12; const d = K.ball(0.26, '#38b6ff', 0, 0.03, 0, c, 24); d.scale.y = 0.72; const f = K.add(new THREE.TorusGeometry(0.235, 0.045, 10, 26), '#ffffff', 0, -0.03, 0, c); f.rotation.x = PI / 2; const q = rng(3); for (let i = 0; i < 12; i++) { const a = q() * 6.28, e = 0.35 + q() * 0.9; K.ball(0.035, '#ffffff', 0.25 * Math.cos(a) * Math.cos(e), 0.03 + 0.185 * Math.sin(e), 0.25 * Math.sin(a) * Math.cos(e), c, 8); } }
  const guests = K.ducks(5, { hat: 'none' });
  const flood = K.box(9.6, 1, 3.1, wet, 3.35, FL, -1.46, scene); flood.castShadow = false;

  // =============== the pipe ===============
  const pts = [], line = (a, b) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.22)); for (let i = 0; i < n; i++) pts.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); }, bend = (cx, cy, r, a0, a1) => { for (let i = 0; i < 7; i++) { const a = lerp(a0, a1, i / 7); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  line([-9.7, -8.2], [PX - 0.6, -8.2]); bend(PX - 0.6, -7.6, 0.6, -PI / 2, 0); line([PX, -7.6], [PX, PY - 0.6]); bend(PX + 0.6, PY - 0.6, 0.6, PI, PI / 2); line([PX + 0.6, PY], [FX - 0.1, PY]); pts.push([FX - 0.1, PY]);
  const at3 = z => pts.map(p => [p[0], p[1], z]), curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0.42)), false, 'catmullrom', 0.5), sp = curve.getSpacedPoints(1200);
  const u = (x, y) => { let b = 0, d = 1e9; sp.forEach((p, i) => { const e = (p.x - x) ** 2 + (p.y - y) ** 2; if (e < d) { d = e; b = i; } }); return b / 1200; }, xy = v => sp[Math.round(clamp01(v) * 1200)];
  const copper = lib.std({ color: '#c8713a', roughness: 0.32, metalness: 0.15 }), OPT = { segs: 620, radial: 16 };
  const shellA = K.tube(at3(0), 0.3, copper, scene, OPT), shellB = K.tube(at3(0), 0.3, copper, scene, OPT); shellA.range(0, u(BX - 0.34, PY)); shellB.range(u(BX + 0.34, PY), 1);
  const blueM = lib.std({ color: '#2fa8f5', emissive: '#1d7fd0', emissiveIntensity: 0.45, roughness: 0.3 }), trapM = lib.std({ color: '#2fa8f5', emissive: '#1d7fd0', emissiveIntensity: 0.45, roughness: 0.3 }), iceM = lib.std({ color: '#f2fcff', emissive: '#a8e6ff', emissiveIntensity: 0.55, roughness: 0.25 });
  const watA = K.tube(at3(0.17), 0.2, blueM, scene, OPT), watB = K.tube(at3(0.17), 0.2, trapM, scene, OPT), iceT = K.tube(at3(0.19), 0.215, iceM, scene, OPT);
  for (const [x, y, r] of [[PX, -6.2, 0], [PX + 0.75, PY, 1], [FX - 0.45, PY, 1]]) { const c = K.cyl(0.38, 0.38, 0.22, '#a85a2b', x, y, -0.04, scene, 24); if (r) c.rotation.z = PI / 2; }
  const lump = instanced(ctx, new THREE.IcosahedronGeometry(1, 0), iceM, 90), lR = rng(17), U = { a: u(PX, -3.15), b: u(PX, -1.9), A: u(PX, -4.75), B: u(PX, -1.35) }, LP = Array.from({ length: 90 }, () => [lerp(U.A, U.B, lR()), lR() * 2 - 1, 0.07 + 0.12 * lR(), lR() * 3, lR() * 3]); scene.add(lump.mesh);
  const frost = K.glow('#bfefff', 4.2, PX, -2.5, 0.9, scene);

  // where it breaks: a copper sleeve that swells, then a torn hole
  const bulgeM = lib.std({ color: '#c8713a', roughness: 0.32, metalness: 0.15, emissive: '#ff3a1c', emissiveIntensity: 0 }), bulge = K.ball(1, bulgeM, BX, PY, 0, scene, 36), sleeve = K.cyl(0.3, 0.3, 0.72, copper, BX, PY, 0, scene, 24); sleeve.rotation.z = PI / 2;
  const torn = K.group(BX, PY, 0, scene); { const hole = K.ball(0.27, K.basic({ color: '#0e4a86' }), 0, -0.05, 0.12, torn, 20); hole.scale.set(1.25, 0.8, 0.8); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + 0.3, g = K.group(0.3 * Math.cos(a), 0.2 * Math.sin(a) - 0.04, 0.27, torn); g.rotation.z = a - PI / 2; const f = K.add(new THREE.ConeGeometry(0.13, 0.36, 3), copper, 0, 0.12, 0.06, g); f.rotation.x = 0.7; f.scale.z = 0.35; } }
  const chips = [0, 1].map(i => K.burst({ n: 26, color: i ? '#ffffff' : '#ffb27a', size: 0.09, speed: 9, g: 12, life: 0.7, up: 0.3, seed: 40 + i }));
  const NJ = 190, jR = rng(23), J = Array.from({ length: NJ }, () => [jR(), 0.75 + 0.5 * jR(), jR() - 0.5, jR() - 0.5, 0.05 + 0.07 * jR(), 0.8 + 0.4 * jR()]);
  const jet = instanced(ctx, new THREE.SphereGeometry(1, 8, 6), K.basic({ color: '#d9f3ff', transparent: true, opacity: 0.95, toneMapped: false }), NJ); scene.add(jet.mesh);
  const core = K.flat([[0, 0.12], [2.1, 0.62], [2.1, -0.62], [0, -0.12]], K.basic({ color: '#7fd0ff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, scene);
  // water under pressure: drops fly along one direction and fall; s = seconds since it started
  const squirt = (s, on, ang, speed, spread) => {
    jet.mesh.visible = core.visible = on > 0.02 && s > 0; if (!jet.mesh.visible) return; const L = 0.62;
    J.forEach((q, i) => { const c = s / (L * q[5]) + q[0], k = c - Math.floor(c), tau = k * L * q[5]; if (tau > s || i > NJ * on) { jet.hide(i); return; } const a = ang + q[2] * spread, v = speed * q[1], vx = v * Math.cos(a), vy = v * Math.sin(a) - 15 * tau; const x = BX + vx * tau, y = PY - 0.05 + v * Math.sin(a) * tau - 7.5 * tau * tau; if (y < FL + 0.05) { jet.hide(i); return; } jet.set(i, x, y, 0.45 + q[3] * 1.4 * k, q[4] * 2.4, 0, 0, Math.atan2(vy, vx), q[4], q[4]); }); jet.done();
    core.position.set(BX, PY - 0.05, 0.5); core.rotation.z = ang; core.scale.set((0.8 + 0.08 * Math.sin(s * 47)) * Math.min(1, s * 14) * lerp(0.5, 1, on), (0.85 + 0.12 * Math.sin(s * 61)) * on, 1);
  };
  const hits = [0, 1, 2].map(i => K.burst({ n: 20, color: '#eaf8ff', size: 0.1, speed: 5, g: 12, life: 0.55, up: 0.7, seed: 50 + i }));

  // the faucet: a wheel you can shut, a spout that can drip
  const fau = K.group(FX, PY, 0, scene); { const b = K.cyl(0.36, 0.36, 0.6, steel, 0, 0, 0, fau, 28); b.rotation.z = PI / 2; K.cyl(0.24, 0.24, 0.75, steel, 0.08, -0.45, 0.05, fau, 24); K.cyl(0.3, 0.27, 0.16, steel, 0.08, -0.86, 0.05, fau, 24); }
  const wheel = K.group(0.02, 0, 0.5, fau); K.add(new THREE.TorusGeometry(0.42, 0.085, 12, 36), '#ff3f34', 0, 0, 0, wheel); for (const a of [0, PI / 3, 2 * PI / 3]) { const s = K.box(0.8, 0.09, 0.07, '#ff3f34', 0, 0, 0, wheel); s.rotation.z = a; } K.ball(0.11, '#ffffff', 0, 0, 0.05, wheel, 16);
  const drop = K.ball(0.13, lib.std({ color: '#4fc0ff', emissive: '#2b9be8', emissiveIntensity: 0.5, roughness: 0.1 }), 0, 0, 0.1, scene, 18), ring = K.add(new THREE.TorusGeometry(0.3, 0.03, 8, 30), '#ffffff', 0, 0, 0, scene); ring.rotation.x = PI / 2; ring.castShadow = false;
  const outlet = new THREE.LineCurve3(new THREE.Vector3(-1.2, PY, 0.45), new THREE.Vector3(FX, PY, 0.45)), relief = K.dots(outlet, 11, { r: 0.085, color: '#ffffff' }), back = K.dots(curve, 34, { r: 0.12, color: '#ffffff' });

  // the gauge
  const gau = K.group(-0.5, -2.1, 0.1, scene); K.cyl(0.1, 0.1, 0.7, steel, 0, 0.85, 0, gau, 14); { const r = K.cyl(0.78, 0.78, 0.26, '#2b3948', 0, 0, 0, gau, 44); r.rotation.x = PI / 2; }
  const face = K.canvasTex(320, 320, (g, w) => { const c = w / 2; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w); g.lineWidth = 34; [['#35c46a', 0.75, 1.25], ['#ffd23c', 1.25, 1.75], ['#ff3b30', 1.75, 2.25]].forEach(([q, a, b]) => { g.strokeStyle = q; g.beginPath(); g.arc(c, c, 118, a * PI, b * PI); g.stroke(); }); g.strokeStyle = '#1b2430'; g.lineWidth = 7; for (let i = 0; i <= 8; i++) { const a = (0.75 + 1.5 * i / 8) * PI; g.beginPath(); g.moveTo(c + 92 * Math.cos(a), c + 92 * Math.sin(a)); g.lineTo(c + 134 * Math.cos(a), c + 134 * Math.sin(a)); g.stroke(); } });
  { const f = new THREE.Mesh(new THREE.CircleGeometry(0.68, 48), K.basic({ map: face, toneMapped: false })); f.position.z = 0.14; gau.add(f); } const needle = K.group(0, 0, 0.18, gau); K.box(0.52, 0.075, 0.03, '#1b2430', 0.2, 0, 0, needle); K.ball(0.09, '#1b2430', 0, 0, 0, needle, 14);
  const psi = makeLabel(ctx, { height: 0.95, color: '#ffffff' }); scene.add(psi.sprite); const gal = makeLabel(ctx, { height: 1.5, color: '#8fdcff' }); scene.add(gal.sprite);

  // stickers and arrows
  const T = { ice: K.tag('ice', { h: 0.72, color: '#9fe6ff' }), none: K.tag('no ice', { h: 0.72, color: '#ffe14d' }), cold: K.tag('10°F', { h: 2.1, color: '#9fe6ff' }), plug: K.tag('plug', { h: 0.62, color: '#9fe6ff' }), inch: K.tag('1/8 inch', { h: 0.42, color: '#ffe14d' }), day: K.tag('gallons a day', { h: 0.7, color: '#8fdcff' }) };
  const lock = K.group(BX, PY - 0.02, 1.0, scene); { K.rbox(1.05, 0.86, 0.34, 0.12, '#ffc928', 0, -0.2, 0, lock); K.add(new THREE.TorusGeometry(0.3, 0.09, 12, 28, PI), steel, 0, 0.2, 0, lock); const h = K.cyl(0.11, 0.11, 0.06, '#2b3948', 0, -0.13, 0.17, lock, 18); h.rotation.x = PI / 2; K.box(0.09, 0.28, 0.05, '#2b3948', 0, -0.3, 0.17, lock); }
  const X = K.cross(2.1, -1.72, -2.5, 1.4, scene), arrow = c => K.flat([[-0.62, 0.17], [0.1, 0.17], [0.1, 0.42], [0.68, 0], [0.1, -0.42], [0.1, -0.17], [-0.62, -0.17]], K.basic({ color: c, side: THREE.DoubleSide, toneMapped: false, depthTest: false, transparent: true }), 0, 0, 1.3, scene);
  const push = [arrow('#ff3b30'), arrow('#ff3b30')], point = arrow('#ff3b30'); [...push, point].forEach(m => { m.renderOrder = 10; });
  const check = K.group(0, 0, 1.4, scene); for (const [w, x, y, a] of [[0.55, -0.32, -0.12, -0.8], [1.15, 0.22, 0.1, 0.85]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.24), K.basic({ color: '#2ecc55', toneMapped: false, depthTest: false, transparent: true })); m.position.set(x, y, 0); m.rotation.z = a; m.renderOrder = 11; check.add(m); }
  const ruler = K.group(BX, PY - 0.62, 0.55, scene); K.box(1.5, 0.3, 0.04, '#ffe14d', 0, 0, 0, ruler); for (let i = 0; i <= 12; i++) K.box(0.018, i % 4 ? 0.1 : 0.18, 0.01, '#1b2430', -0.72 + i * 0.12, 0.15 - (i % 4 ? 0.05 : 0.09), 0.025, ruler);

  // =============== when things happen, and the camera ===============
  const tIsnt = W('hook', 'isnt') - 0.04, tEven = W('tease', 'even') - 0.05, tThis = W('cold', 'this') - 0.08, tPlug = W('cold', 'plugged') - 0.1, tShove = W('street', 'just') - 0.05, tNoth = W('street', 'nothing') + 0.05;
  const tShut = W('trap', 'shut') - 0.25, tTrap = W('trap', 'so') - 0.06, tTrapped = W('trap', 'trapped') - 0.05, tWont = W('squeeze', 'the', 1) - 0.06, tPress = W('squeeze', 'pressure') - 0.14, tFifty = W('squeeze', 'fifty'), tThou = W('squeeze', 'thousand') + 0.1;
  const tPop = W('burst', 'pops') + 0.02, tOver = W('burst', 'over') - 0.05, tNoIce = W('burst', 'no') - 0.05, tStill = W('sneaky', 'because') - 0.05, tMelt = W('flood', 'melts') - 0.3, tThen = W('flood', 'then') - 0.05, tDump = W('flood', 'dump') - 0.2, tTwo = W('flood', 'two') - 0.05;
  const tCan = W('fix', 'it') - 0.06, tBut = W('fix', 'but') - 0.06, tOut = W('fix', 'out') - 0.1, tLet = W('end', 'let') - 0.06, tAnd = W('end', 'and') - 0.05, tB = END - LEAD;
  const HK = { pos: [1.15, 0.5, 18.6], look: [0.4, -0.1, 0], fov: 34 }, WALL = { pos: [-0.9, -1.55, 12.6], look: [-1.75, -1.6, 0], fov: 34 }, WIDE = { pos: [-3.2, 1.6, 46], look: [-3.9, -0.6, 0], fov: 34 }, TAP = { pos: [2.9, -1.55, 11.4], look: [2.05, -1.9, 0], fov: 34 }, MID = { pos: [0.9, 0.4, 15.5], look: [0.35, -0.15, 0], fov: 34 };
  const cut = (at, shot, more = {}) => ({ at, offset: 0, ...shot, blend: 0.01, push: 0.06, ...more });
  ctx.shots([
    cut(0, HK), cut(S('tease') - 0.06, { pos: [1.9, 0.1, 9.8], look: [1.1, -0.35, 0], fov: 34 }), cut(S('cold') - 0.06, WIDE), cut(tThis, WALL), cut(tShove, { pos: [-5.2, -2.4, 40], look: [-5.4, -3.6, 0], fov: 34 }),
    cut(S('trap') - 0.06, TAP), cut(tTrap, MID), cut(S('squeeze') - 0.06, WALL), cut(tWont, MID), cut(tPress, { pos: [0.6, -1.3, 10.6], look: [0.12, -1.55, 0], fov: 34 }, { push: 0.1 }),
    cut(S('burst') - 0.06, { pos: [1.5, 0.3, 13.2], look: [0.75, -0.25, 0], fov: 34 }), cut(tOver, { pos: [0.9, -1.7, 17.4], look: [0.3, -2.2, 0], fov: 34 }), cut(S('sneaky') - 0.06, { pos: [2.5, -1.6, 13.4], look: [1.9, -1.9, 0], fov: 34 }), cut(tStill, WALL),
    cut(S('flood') - 0.06, WALL, { push: 0.03 }), cut(tThen, { pos: [1.5, -0.35, 5.6], look: [0.98, -0.5, 0], fov: 34 }, { push: 0.1 }), cut(tDump, HK), cut(S('fix') - 0.06, TAP), cut(tCan, WALL), cut(tBut, { pos: [0.9, 0.5, 17.4], look: [0.45, -0.05, 0], fov: 34 }),
    cut(S('end') - 0.06, WIDE), cut(tLet, TAP), cut(tAnd, HK, { push: 0 }),
  ]);

  return t => {
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.06 ? l.beat : b), 'hook'), hook = beat === 'hook' || beat === 'tease', loopEnd = beat === 'end' && t >= tAnd, is = (...b) => b.includes(beat);
    const s = hook ? t + LEAD : t - tB;                                                       // seconds since the burst that runs from the end into the start
    ctx.shake = 0;

    // the ice: none, a plug, a longer plug, melting
    const melt = beat === 'flood' ? smooth(S('flood') - 0.02, tThen, t) : 0;
    const big = hook || is('burst', 'sneaky') ? 1 : beat === 'squeeze' ? smooth(S('squeeze'), tThou, t) : beat === 'flood' ? 1 - melt : beat === 'end' ? 0.6 + 0.4 * smooth(tAnd, tB, t) : beat === 'fix' ? 0.6 * smooth(tCan, tCan + 0.9, t) : 0;
    const has = beat === 'cold' ? smooth(tPlug, W('cold', 'ice') + 0.25, t) : beat === 'flood' ? (melt < 1 ? 1 - melt * 0.9 : 0) : beat === 'fix' ? smooth(tCan - 0.12, tCan + 0.35, t) * (t >= tCan ? 1 : 0) : 1;
    const mid = lerp(U.a, U.b, 0.5), ia = lerp(mid, lerp(U.a, U.A, big), has), ib = lerp(mid, lerp(U.b, U.B, big), has), on = has > 0.02;
    iceT.visible = on; if (on) iceT.range(ia, ib); watA.range(0, on ? ia + 0.002 : 1); watB.visible = on; if (on) watB.range(ib - 0.002, 1);
    LP.forEach((q, i) => { const k = on ? smooth(0, 0.012, Math.min(q[0] - ia, ib - q[0])) : 0; if (k < 0.03) { lump.hide(i); return; } const p = xy(q[0]); lump.set(i, p.x + q[1] * 0.33, p.y, 0.33 * Math.sqrt(1 - q[1] * q[1]) + 0.02, q[2] * k, q[3], q[4], 0); }); lump.done();
    frost.k(on ? 0.35 + (beat === 'sneaky' && t >= tStill ? 0.35 * K.pulse(t, 9) : 0) : 0);

    // pressure: 0 is fifty pounds, 1 is four thousand
    const P = hook ? 0.05 : beat === 'squeeze' ? 0.03 + 0.97 * smooth(tFifty + 0.25, tThou, t) ** 1.6 : beat === 'burst' ? (t < tPop ? 1 : 0) : loopEnd ? (s < 0 ? smooth(tAnd, tB, t) : 0.05) : 0.03;
    trapM.color.set('#2fa8f5').lerp(new THREE.Color('#ff3b52'), clamp01(P * 1.15)); trapM.emissive.set('#1d7fd0').lerp(new THREE.Color('#d8142c'), clamp01(P * 1.15)); trapM.emissiveIntensity = 0.45 + (beat === 'trap' && t >= tTrap ? 0.45 * K.pulse(t, 10) : 0);
    needle.rotation.z = lerp(1.25, -0.25, clamp01(P)) * PI + (P > 0.2 ? 0.05 * Math.sin(t * 60) * P : 0); gau.position.x = -0.5 + 0.02 * Math.sin(t * 70) * (P > 0.5 ? P : 0);
    psi.set(beat === 'squeeze' && t >= tPress ? (P > 0.99 ? '4,000' : String(Math.round(lerp(50, 4000, clamp01((P - 0.03) / 0.97)) / 10) * 10)) : ''); psi.sprite.position.set(0.12, 0.5, 0.9);

    // the broken spot
    const since = hook ? s : beat === 'burst' ? t - tPop : is('sneaky', 'flood') ? 9 : loopEnd ? s : -1, broke = since > 0;
    const swell = broke ? 0 : clamp01((P - 0.15) / 0.85), wob = 1 + 0.05 * Math.sin(t * 40) * swell;
    bulge.visible = !broke && swell > 0.01; bulge.scale.set(0.3 + 0.32 * swell, (0.28 + 0.42 * swell) * wob, (0.28 + 0.36 * swell) * wob); bulgeM.emissiveIntensity = 0.55 * swell; sleeve.visible = !broke; torn.visible = broke;
    chips.forEach((b, i) => b.at(broke && since < 1 ? since : -1, BX, PY, 0.5));
    const blast = hook ? 1 : beat === 'burst' ? (since > 0 ? 1 - smooth(0.32, 0.75, since) : 0) : beat === 'flood' ? smooth(tThen, tThen + 0.2, t) : loopEnd ? 1 : 0, fs = beat === 'flood' ? t - tThen : since;
    squirt(fs, blast, hook || loopEnd || beat === 'flood' ? -0.62 + 0.05 * Math.sin(fs * 9) : -0.8, 9.5, 0.5);
    ctx.shake = hook ? 0.05 * Math.exp(-s * 0.5) : beat === 'burst' && since > 0 ? 0.3 * Math.exp(-since * 6) : loopEnd && s > 0 ? 0.12 : beat === 'squeeze' ? 0.05 * P : 0;

    // the bather, the bath and the flood
    const level = beat === 'flood' && t >= tDump ? 0.05 + 0.95 * smooth(tDump, S('fix'), t) : 0, fy = FL + 0.02 + 2.15 * level; flood.visible = level > 0.01; flood.scale.y = Math.max(0.01, fy - FL); flood.position.y = (fy + FL) / 2;
    const bl = 0.98; bath.scale.y = bl; bath.position.y = 0.08 + bl / 2; const hitK = blast * clamp01((fs - 0.12) * 5), top = FL + 0.32 + 0.08 + bl;
    const by = Math.max(top, fy) - 0.42 + 0.05 * Math.sin((hook ? s : t) * 3), q = hook || loopEnd ? s : t; foam.position.y = Math.max(0, fy - top + 0.1); foam.visible = level < 0.75;
    bather.group.position.set((hook || loopEnd || is('burst', 'flood') ? 1.58 : 2.75) + 0.2 * hitK + 0.06 * hitK * Math.sin(q * 17), by + 0.2 * hitK * Math.abs(Math.sin(q * 8)), -0.55); bather.group.scale.setScalar(1.75);
    const calm = beat === 'sneaky'; bather.group.rotation.set(0, calm ? -0.5 : PI + 0.45 - (hook ? 0 : 0), hitK > 0.01 ? -0.42 * hitK + 0.16 * hitK * Math.sin(q * 15) : 0.06 * Math.sin(q * 2.2));
    hits.forEach((b, i) => { const c = (q * 2.6 + i / 3) % 1; b.at(hitK > 0.3 ? c * 0.55 : -1, 2.35, by + 0.75, 0.3); });
    for (let i = 0; i < 5; i++) { const k = smooth(0.15 + i * 0.1, 0.4 + i * 0.1, level); if (k < 0.01) guests.hide(i); else guests.set(i, [-0.75, 0.25, -0.2, 3.7, 2.95][i] + 0.1 * Math.sin(t * 2 + i), fy - 0.35 * k + 0.07 * Math.sin(t * 5 + i * 2), [0.1, -1.4, -0.5, 0.3, 0.35][i] - 0.4, 1.15 * k, i % 2 ? PI - 0.4 : -0.4, 0.1 * Math.sin(t * 5 + i)); } guests.done();

    // the faucet
    const drip = beat === 'fix' || (beat === 'end' && t < tAnd + 0.2); wheel.rotation.z = beat === 'trap' ? -4.5 * (1 - smooth(S('trap') + 0.1, tShut + 0.2, t)) : drip ? 0.5 : beat === 'end' ? 0.5 - 2.2 * smooth(tAnd, tAnd + 0.35, t) : 0;
    const pour = beat === 'trap' && t < tShut + 0.15 ? 1 : 0, y0 = PY - 1.0, y1 = top, ph = ((t - (beat === 'fix' ? S('fix') : tLet)) / 0.62 % 1 + 1) % 1; drop.visible = drip || pour > 0; ring.visible = drip && ph > 0.62;
    if (pour) { drop.position.set(FX + 0.08, (y0 + y1) / 2, 0.05); drop.scale.set(0.75, (y0 - y1) / 0.26, 0.75); } else if (drip) { const k = clamp01((ph - 0.28) / 0.34), g = smooth(0, 0.28, ph); drop.position.set(FX + 0.08, ph < 0.28 ? y0 - 0.1 * g : lerp(y0 - 0.1, y1, k * k), 0.05); drop.scale.set(g, g * (ph < 0.28 ? 1 : 1.35), g); if (ph > 0.62) drop.visible = false; ring.position.set(FX + 0.08, y1 + 0.03, 0.05); ring.scale.setScalar(0.3 + 2.4 * (ph - 0.62)); }
    const flow = beat === 'fix' && t >= tBut ? smooth(tBut, tBut + 0.2, t) : 0; relief.flow(t * 2.6, 0, 1, flow); const rev = beat === 'street' && t >= tShove - 0.01 ? 1 : 0; back.flow(-t * 5.5, 0.02, ia - 0.01, rev * (1 + 0.15 * Math.sin(t * 8)));

    // snow, stickers, arrows
    WF.forEach((q2, i) => { const k = ((q2[1] - t * 0.33 * q2[2]) % 1 + 1) % 1, a = Math.min(1, k * 7, (1 - k) * 7); wf.set(i, q2[0] + 0.05 * Math.sin(t * 1.6 + q2[3]), lerp(-0.6, 0.78, k), 0.082, a); }); wf.done();
    FK.forEach((q2, i) => { const y = GL + ((q2[1] * 13 - t * 1.9 * q2[3]) % 13 + 13) % 13; flakes.set(i, q2[0] + 0.35 * Math.sin(t * 1.3 + q2[4]), y, q2[2], 1); }); flakes.done(); sun.k(beat === 'flood' ? 0.9 * melt : 0);
    const xk = beat === 'hook' ? pop(tIsnt, t) : 0; X.visible = xk > 0.01; X.scale.setScalar(Math.max(0.01, 0.66 * xk));
    T.none.show(beat === 'tease' ? smooth(tEven, tEven + 0.22, t) : beat === 'burst' ? smooth(tNoIce, tNoIce + 0.22, t) : 0, beat === 'tease' ? 0.75 : 0.5, beat === 'tease' ? 0.75 : 1.75, 1.6, beat === 'tease' ? 0.85 : 1.1);
    T.ice.show(beat === 'burst' ? smooth(tOver, tOver + 0.22, t) : 0, -1.45, -3.6, 1.6, 1.1); T.cold.show(beat === 'cold' && t < tThis ? smooth(S('cold') + 0.15, S('cold') + 0.4, t) : beat === 'end' && t < tLet ? smooth(S('end') + 0.2, S('end') + 0.45, t) : 0, -7.2, -6.3, 2);
    { const k = beat === 'trap' ? pop(tTrapped, t) : 0, q = t - tTrapped; lock.visible = k > 0.01; lock.scale.setScalar(Math.max(0.01, k)); lock.rotation.z = q > 0 ? 0.22 * Math.exp(-q * 7) * Math.sin(q * 34) : 0; }
    T.plug.show(beat === 'sneaky' ? smooth(tStill + 0.25, tStill + 0.45, t) : 0, -0.72, -3.45, 1.6); T.inch.show(beat === 'flood' && t < tDump ? smooth(tThen + 0.3, tThen + 0.5, t) : 0, 0.98, 0.18, 1.4, 0.72);
    ruler.visible = beat === 'flood' && t >= tThen && t < tDump;
    const g250 = beat === 'flood' && t >= tTwo ? Math.round(250 * clamp01((t - tTwo) / 0.9)) : 0; gal.set(g250 ? String(g250) : ''); gal.sprite.position.set(-0.55, 2.95, 1.2); T.day.show(beat === 'flood' ? smooth(tTwo + 0.1, tTwo + 0.35, t) : 0, -0.55, 1.75, 1.6);
    const sq = beat === 'squeeze' && t >= tWont && t < tPress ? smooth(tWont, tWont + 0.2, t) * (1 + 0.12 * Math.sin(t * 14)) : 0; push.forEach((m, i) => { m.visible = sq > 0.01; m.scale.setScalar(Math.max(0.01, sq)); m.position.set(i ? 1.75 : -0.75, PY, 1.3); m.rotation.z = i ? PI : 0; });
    const pk = beat === 'burst' ? smooth(tOver, tOver + 0.2, t) : 0; point.visible = pk > 0.01; point.scale.setScalar(Math.max(0.01, 1.25 * pk)); point.position.set(BX, PY + 1.15 + 0.12 * Math.sin(t * 9), 1.3); point.rotation.z = -PI / 2;
    const ck = beat === 'street' ? pop(tNoth, t) * (t < tShove ? 1 : 0) : beat === 'fix' ? pop(tOut, t) : 0; check.visible = ck > 0.01; check.scale.setScalar(Math.max(0.01, 1.15 * ck)); if (beat === 'street') check.position.set(-0.6, -3.7, 1.4); else check.position.set(BX, PY - 1.35, 1.4);
  };
}
