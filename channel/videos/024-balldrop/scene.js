// 024 - Why we drop a ball on New Year's Eve. N: the top of the tower at night with the pole, the ball and a cut-open
// winch room, B: the ball and an elephant on a scale, C: the ball up close, D: a harbor with a ship and a time ball on shore.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, mixColor, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word, basic = K.basic, V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.background = new THREE.Color('#0c1236');
  K.studio('#0d1444', '#6b2f86', scene, { w: 220, h: 110, y: 6, z: -50 });
  { const R = rng(2), s = instanced(ctx, new THREE.PlaneGeometry(1, 1), basic({ color: '#dfe6ff', transparent: true, opacity: 0.7, fog: false }), 260); for (let i = 0; i < 260; i++) s.set(i, (R() - 0.5) * 100, 8 + R() * 48, -49, 0.1 + R() * 0.16, 0, 0, 0.78); s.done(); }

  // ---------- the ball: a dark core, a light in every spot, and a crystal over every light ----------
  const makeBall = (R, n, parent) => {
    const g = K.group(0, 0, 0, parent), dirs = Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); return V(Math.cos(a) * r, y, Math.sin(a) * r); });
    const core = K.ball(R * 0.97, basic({ color: '#141a3c' }), 0, 0, 0, g, 48), sp = Math.sqrt(12.566 / n) * R, size = dirs.map((_, i) => sp * [0.56, 0.47, 0.38][i % 3]);
    const led = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16), basic({ color: '#ffffff', toneMapped: false }), n), gemG = new THREE.CylinderGeometry(0.42, 1, 0.55, 8); gemG.rotateX(Math.PI / 2);
    const gem = new THREE.InstancedMesh(gemG, new THREE.MeshStandardMaterial({ color: '#eaf4ff', transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, flatShading: true, depthWrite: false }), n); [led, gem].forEach(m => { m.frustumCulled = false; g.add(m); }); gem.renderOrder = 2;
    const q = dirs.map(d => new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d)), M4 = new THREE.Matrix4(), P = V(0, 0, 0), S = V(1, 1, 1), c = new THREE.Color(), rnd = rng(n), ph = dirs.map(() => rnd() * 6.283);
    dirs.forEach((d, i) => { P.copy(d).multiplyScalar(R * 0.985); S.setScalar(size[i]); led.setMatrixAt(i, M4.compose(P, q[i], S)); });
    const halo = K.glow('#c99bff', R * 5, 0, 0, -R * 0.6, g), P1 = ['#ff3f9f', '#7a5cff', '#28c8ff', '#ffd23f'].map(x => new THREE.Color(x)), white = new THREE.Color('#ffffff'), black = new THREE.Color('#1b2142'); let ex = -1;
    return {
      g, R, halo, core,
      lift(e) { if (e === ex) return; ex = e; dirs.forEach((d, i) => { const k = typeof e === 'function' ? e(d, i) : e; P.copy(d).multiplyScalar(R * (1.0 + k)); S.setScalar(size[i] * 1.02); gem.setMatrixAt(i, M4.compose(P, q[i], S)); }); gem.instanceMatrix.needsUpdate = true; if (typeof e === 'function') ex = -1; },
      paint(t, on = 1, sparkle = 1) {
        dirs.forEach((d, i) => { const v = (d.y * 1.3 + Math.atan2(d.x, d.z) * 0.32 + t * 0.55) % 4, u = (v + 8) % 4, a = Math.floor(u), f = smooth(0.25, 0.75, u - a); c.copy(P1[a % 4]).lerp(P1[(a + 1) % 4], f); const tw = Math.max(0, Math.sin(t * 5 + ph[i] * 3)) ** 10; c.lerp(white, Math.min(1, 0.12 + 0.88 * tw * sparkle)); if (on < 1) c.lerp(black, 1 - on); led.setColorAt(i, c); }); led.instanceColor.needsUpdate = true;
        halo.k(0.75 * on, R * (4.8 + 0.3 * Math.sin(t * 3))); halo.material.color.copy(mixColor('#ff5fb0', '#5aa8ff', 0.5 + 0.5 * Math.sin(t * 1.4)));
      },
    };
  };

  // ---------- skyline: dark blocks and a lot of little windows that can go dark ----------
  const sky = K.group(), wins = []; { const R = rng(7); for (let L = 0; L < 2; L++) for (let i = 0; i < 15; i++) { const w = 3.2 + R() * 2.2, x = (i - 7) * 4.1 + (R() - 0.5) * 1.4 + L * 2, h = 15 + R() * 13 - L * 5, z = -24 + L * 7; K.rect(w, h + 14, basic({ color: L ? '#141b4a' : '#222c70', fog: false }), x, -26, z, sky, 'bottom'); if (R() > 0.55) K.rect(0.16, 3, basic({ color: '#222c70', fog: false }), x, h - 12, z, sky, 'bottom'); for (let a = -w / 2 + 0.55; a < w / 2 - 0.3; a += 0.72) for (let b = -25; b < h - 13; b += 1.0) if (R() > 0.42) wins.push([x + a, b, z + 0.05, R(), R()]); } }
  const winI = instanced(ctx, new THREE.PlaneGeometry(0.36, 0.52), basic({ color: '#ffffff', fog: false }), wins.length); sky.add(winI.mesh); { const cs = ['#ffd98a', '#ffe9b8', '#9fd0ff', '#ffb36b'].map(x => new THREE.Color(x)); wins.forEach((w, i) => winI.mesh.setColorAt(i, cs[Math.floor(w[4] * 4)])); } let litNow = -1; const cityLit = k => { if (Math.abs(k - litNow) < 0.004) return; litNow = k; wins.forEach((w, i) => { if (w[3] < k) winI.set(i, w[0], w[1], w[2]); else winI.hide(i); }); winI.done(); };

  // =============== N: the top of the tower ===============
  const N = K.group(), wall = lib.std({ color: '#8d9bbf', roughness: 0.8 }), wall2 = lib.std({ color: '#6d7ba3', roughness: 0.9 }), TOP = 10.4;
  K.box(7.6, 0.32, 4.4, '#cfd7ea', 0, -0.16, 0, N); for (const s of [-1, 1]) { K.box(0.3, 4.1, 4.2, wall, s * 3.55, -2.35, 0, N); K.box(0.16, 0.34, 4.4, '#cfd7ea', s * 3.72, 0.16, 0, N); } K.box(7.1, 4.1, 0.2, '#6f86d6', 0, -2.35, -2.0, N); K.box(7.6, 0.32, 4.4, '#cfd7ea', 0, -4.5, 0, N); K.box(7.4, 40, 4.2, wall2, 0, -24.6, 0, N);
  const scr = (w, h, x, y, a, b, icon) => { const tx = K.canvasTex(256, Math.round(256 * h / w), (g, W2, H2) => { const G = g.createLinearGradient(0, 0, W2, H2); G.addColorStop(0, a); G.addColorStop(1, b); g.fillStyle = G; g.fillRect(0, 0, W2, H2); g.fillStyle = 'rgba(255,255,255,0.92)'; if (icon === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.38, q = i / 10 * 6.283 - 1.571; g.lineTo(W2 / 2 + Math.cos(q) * r * Math.min(W2, H2), H2 / 2 + Math.sin(q) * r * Math.min(W2, H2)); } g.fill(); } else if (icon === 'wave') { for (let i = 0; i < 9; i++) { const hh = H2 * (0.25 + 0.5 * Math.abs(Math.sin(i * 1.3))); g.fillRect(W2 * (0.1 + i * 0.09), H2 - hh, W2 * 0.055, hh); } } else { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W2 * (0.15 + 0.175 * i), H2 / 2, Math.min(W2, H2) * 0.11, 0, 7); g.fill(); } } }); return K.rect(w, h, basic({ map: tx, toneMapped: false }), x, y, 2.16, N); };
  const screens = [scr(6.2, 3.4, 0, -7.0, '#ff2f7d', '#ff9a3c', 'star'), scr(2.9, 5.2, -1.65, -12.0, '#20c4ff', '#3b4dff', 'wave'), scr(2.9, 5.2, 1.65, -12.0, '#7dff6a', '#0fb98a', 'dots'), scr(6.2, 4.2, 0, -17.4, '#a24dff', '#ff4fae', 'star')];
  // pole, pulley, cable
  K.cyl(0.13, 0.16, TOP, '#e6ecf7', 0, TOP / 2, 0, N, 20); K.ball(0.2, '#ffd84d', 0, TOP + 0.36, 0, N); const pul = K.group(0, TOP - 0.02, 0.24, N); K.cyl(0.42, 0.42, 0.12, '#ffb02e', 0, 0, 0, pul, 28).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) K.box(0.1, 0.7, 0.14, '#b06d10', 0, 0, 0, pul).rotation.z = i * 1.047; K.box(0.2, 0.7, 0.2, '#8b96ad', 0, TOP - 0.1, 0.05, N);
  const cabM = lib.std({ color: '#2a3350', roughness: 0.5 }), ball = makeBall(1.55, 760, N), sag = K.rod(0.055, cabM, N); K.rod(0.055, cabM, N).between([0.55, -2.6, 0.24], [0.42, TOP, 0.24]); const cabDots = K.dots(new THREE.CatmullRomCurve3([V(0.55, -2.6, 0.32), V(0.52, 0, 0.32), V(0.47, 5, 0.32), V(0.42, TOP, 0.32)]), 46, { r: 0.075, color: '#ffe14d', parent: N });
  // winch room
  const WX = -0.45, WY = -2.6, drum = K.group(WX, WY, 0.24, N), teeth = []; { const g1 = []; for (let i = 0; i < 96; i++) { const a = i / 96 * 6.283, r = Math.floor(i / 2) % 2 ? 1.22 : 1.08; g1.push([Math.cos(a) * r, Math.sin(a) * r]); } K.flat(g1, '#ffb02e', 0, 0, -0.1, drum); K.cyl(1.0, 1.0, 0.3, '#39476f', 0, 0, 0.08, drum, 48).rotation.x = Math.PI / 2; for (let i = 0; i < 7; i++) K.add(new THREE.TorusGeometry(0.96 - i * 0.075, 0.034, 8, 48), cabM, 0, 0, 0.25, drum); K.cyl(0.44, 0.44, 0.4, '#ffd98a', 0, 0, 0.12, drum, 32).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) K.box(0.8, 0.1, 0.06, '#b06d10', 0, 0, 0.34, drum).rotation.z = i * 1.047; }
  const pin = K.group(WX - 1.62, WY - 0.05, 0.24, N); { const g2 = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = Math.floor(i / 2) % 2 ? 0.46 : 0.33; g2.push([Math.cos(a) * r, Math.sin(a) * r]); } K.flat(g2, '#ff5a3c', 0, 0, 0, pin); K.cyl(0.13, 0.13, 0.16, '#ffe9c0', 0, 0, 0.06, pin, 16).rotation.x = Math.PI / 2; } K.rbox(1.5, 1.35, 1.1, 0.12, '#2fa866', WX - 1.85, WY - 0.05, -0.75, N); for (let i = 0; i < 5; i++) K.box(0.05, 1.0, 0.06, '#1d7a48', WX - 2.45 + i * 0.13, WY - 0.05, -0.18, N); K.box(1.7, 0.75, 1.0, '#5b6790', WX - 1.8, -3.98, -0.6, N); K.box(1.0, 0.5, 0.8, '#5b6790', WX, -4.1, -0.6, N); K.box(0.36, 1.3, 0.3, '#5b6790', WX, -3.6, -0.5, N);
  const desk = K.group(2.35, -4.34, 0.2, N); K.box(1.7, 0.12, 1.0, '#c98a4a', 0, 0.95, 0, desk); for (const s of [-1, 1]) K.box(0.12, 0.95, 0.9, '#9a6530', s * 0.76, 0.47, 0, desk); K.rbox(1.5, 1.08, 0.14, 0.07, '#1b2130', -0.02, 1.78, -0.1, desk); K.box(0.2, 0.3, 0.12, '#1b2130', 0, 1.14, -0.1, desk);
  const scrTex = K.canvasTex(300, 210, (g, w, h) => { g.fillStyle = '#0d2b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f5a70'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * 50, 0); g.lineTo(i * 50, h); g.moveTo(0, i * 42); g.lineTo(w, i * 42); g.stroke(); } g.strokeStyle = '#7dffb0'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 34); g.lineTo(270, 176); g.stroke(); }); K.rect(1.36, 0.94, basic({ map: scrTex, toneMapped: false }), 2.33, -2.56, 0.18, N); const lamp = [-1.9, 0.9].map(x => { K.box(1.1, 0.1, 0.5, basic({ color: '#fff3cf', toneMapped: false }), x, -0.4, 0.3, N); return K.glow('#ffe9b0', 4.2, x, -0.7, 0.4, N); }), dotS = K.glow('#ffffff', 0.5, 2, -2.5, 0.3, N);
  const wireP = [[1.6, -2.9, 0.1], [1.3, -3.4, 0.1], [0.9, -4.24, 0.1], [-0.6, -4.26, 0.1], [-1.5, -4.24, 0.1], [-2.3, -3.9, 0.1], [-2.3, -3.2, 0.1]]; K.tube(wireP, 0.055, '#222a44', N, { segs: 120 }); const wireL = K.tube(wireP, 0.075, basic({ color: '#7dffb0', toneMapped: false }), N, { segs: 120 });
  const op = K.ducks(4, { hat: 'hard', parent: N }), roofD = K.ducks(4, { hat: 'party', parent: N });
  // the sign, the clock board and the parties
  const digits = (fill, dot) => K.canvasTex(900, 260, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `700 ${h * 1.12}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#10163a'; g.strokeText('2027', w / 2, h * 0.56); g.fillStyle = fill; g.fillText('2027', w / 2, h * 0.56); g.globalCompositeOperation = 'source-atop'; g.fillStyle = dot; for (let i = 0; i < 46; i++) for (let j = 0; j < 14; j++) { g.beginPath(); g.arc(i * 20 + 6, j * 20 + 6, 5, 0, 7); g.fill(); } });
  const sOff = K.rect(5.2, 1.5, basic({ map: digits('#5a648f', '#454e78'), transparent: true }), 0, 0.82, 1.9, N), sOn = K.rect(5.2, 1.5, basic({ map: digits('#ffd21f', '#fff6c8'), transparent: true, toneMapped: false }), 0, 0.82, 1.92, N), sGl = K.glow('#ffc83a', 9, 0, 0.8, 1.6, N);
  const bd = K.group(0, -1.5, 2.3, N); K.rbox(6.9, 2.1, 0.2, 0.16, '#10142b', 0, 0, 0, bd); const bulbs = []; for (let i = 0; i < 40; i++) { const a = i / 40, p = a * 17.4, x = p < 6.6 ? -3.3 + p : p < 8.7 ? 3.3 : p < 15.3 ? 3.3 - (p - 8.7) : -3.3, y = p < 6.6 ? 0.92 : p < 8.7 ? 0.92 - (p - 6.6) * 0.88 : p < 15.3 ? -0.92 : -0.92 + (p - 15.3) * 0.88; bulbs.push(K.ball(0.075, basic({ color: '#ffd84d', toneMapped: false }), x, y, 0.13, bd, 10)); }
  const clock = makeLabel(ctx, { height: 2.0, color: '#ffe14d', bg: 'rgba(0,0,0,0)' }); bd.add(clock.sprite); clock.sprite.position.set(0, 0, 0.3); clock.sprite.material.depthTest = false;
  const conf = ['#ff4f9a', '#ffd84d', '#4fd0ff', '#8dff7a'].map((c, i) => K.burst({ n: 60, color: c, size: 0.13, speed: 9, g: 5, life: 2.2, up: 0.7, seed: 70 + i, parent: N })), pops = ['#ff6bd6', '#ffd24a', '#6fd0ff'].map((c, i) => K.burst({ n: 60, color: c, size: 0.2, speed: 9, g: 1.4, life: 1.4, seed: 90 + i, parent: N })), snow = instanced(ctx, new THREE.PlaneGeometry(0.13, 0.2), basic({ color: '#ffffff', side: THREE.DoubleSide, fog: false }), 90); N.add(snow.mesh); { const cs = ['#ff4f9a', '#ffd84d', '#4fd0ff', '#8dff7a', '#ffffff'].map(x => new THREE.Color(x)); for (let i = 0; i < 90; i++) snow.mesh.setColorAt(i, cs[i % 5]); } const sR = rng(8), sP = Array.from({ length: 90 }, () => [(sR() - 0.5) * 11, sR() * 16, (sR() - 0.4) * 6, sR() * 6]);
  const shards = K.burst({ n: 70, color: '#d9f0ff', size: 0.14, speed: 8, g: 13, life: 1.0, up: 0.5, seed: 11, parent: N }), dust = K.burst({ n: 40, color: '#ff8fd0', size: 0.12, speed: 7, g: 9, life: 0.9, up: 0.8, seed: 12, parent: N }), xNo = K.cross(3.6, 0, 2.2, 3.2, N), crackM = [[-1.1, 0.02], [0.2, 0.05], [1.3, -0.02]].map(([x, r]) => { const m = K.flat([[x - 0.5, 0.02], [x - 0.12, 0.1], [x + 0.1, 0.0], [x + 0.55, 0.12], [x + 0.16, -0.12], [x - 0.1, -0.02]], '#26304f', 0, -0.12, 2.24, N); return m; });
  // the first ball, from 1907
  const old = K.group(0, 0, 0, N); { const iron = lib.std({ color: '#5b4636', roughness: 0.7 }); K.ball(0.98, lib.std({ color: '#3a2c22' }), 0, 0, 0, old, 30); for (let i = 0; i < 6; i++) { K.add(new THREE.TorusGeometry(1.05, 0.05, 8, 48), iron, 0, 0, 0, old).rotation.y = i * Math.PI / 6; } for (const y of [-0.6, 0, 0.6]) { K.add(new THREE.TorusGeometry(Math.sqrt(1.1 - y * y), 0.05, 8, 48), iron, 0, y, 0, old).rotation.x = Math.PI / 2; } }
  const oldP = Array.from({ length: 100 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 100, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r * 1.1, y * 1.1, Math.sin(a) * r * 1.1]; }), oldB = instanced(ctx, new THREE.SphereGeometry(0.085, 10, 8), basic({ color: '#ffe3a0', toneMapped: false }), 100), oldG = K.glows(100, '#ffb347', old), oldH = K.glow('#ffb347', 6, 0, 0, -0.5, old); old.add(oldB.mesh); oldP.forEach((p, i) => { oldB.set(i, ...p); oldG.set(i, p[0] * 1.03, p[1] * 1.03, p[2] * 1.03, 0.42); }); oldB.done(); oldG.done();
  const yr = makeLabel(ctx, { height: 2.3, color: '#ffe14d' }); N.add(yr.sprite);
  const nums = ['3', '2', '1'].map(s => { const tx = K.canvasTex(300, 300, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `700 ${h * 0.95}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#2a1050'; g.strokeText(s, w / 2, h * 0.55); g.fillStyle = '#ffe14d'; g.fillText(s, w / 2, h * 0.55); }); const m = K.rect(5, 5, basic({ map: tx, transparent: true, toneMapped: false, depthTest: false }), 0, 0, 5, N); m.renderOrder = 6; return m; }), crowd = K.ducks(9, { hat: 'party', parent: N }); { const cs = ['#ff4f9a', '#ffd84d', '#4fd0ff', '#8dff7a', '#ff8a2a']; for (let i = 0; i < 9; i++) crowd.hatColor(i, cs[i % 5]); for (let i = 0; i < 4; i++) roofD.hatColor(i, cs[i]); }

  // =============== B: how big, how heavy ===============
  const B = K.group(); K.studio('#4a2f9a', '#ff8fb0', B, { z: -14, y: 4 }); K.box(60, 0.3, 14, '#6a3f9e', 0, -0.55, -2, B); K.cyl(0.2, 0.3, 7.2, '#ffd84d', 0, 3.2, -0.7, B, 24); K.cyl(1.2, 1.5, 0.35, '#e0a81c', 0, -0.25, -0.7, B, 36); const beam = K.group(0, 6.7, -0.7, B); K.rbox(5.9, 0.26, 0.26, 0.1, '#ffd84d', 0, 0, 0, beam); K.ball(0.34, '#e0a81c', 0, 0, 0.1, beam);
  const pans = [-1, 1].map(s => { const p = K.group(0, 0, 0, B); K.cyl(1.72, 1.45, 0.22, '#f0c23a', 0, 0, 0, p, 44); return { p, s, ropes: [0, 1, 2].map(() => K.rod(0.035, '#fff3c4', B)) }; }); const bB = makeBall(1.45, 620, pans[0].p); bB.g.position.y = 1.56;
  const el = K.group(0, 0.12, 0, pans[1].p); { const G = lib.std({ color: '#98a6ba', roughness: 0.9 }), G2 = lib.std({ color: '#b9a3b4', roughness: 0.9 }), b = K.ball(1.0, G, 0.2, 1.78, 0, el, 36); b.scale.set(1.2, 1.0, 0.82); for (const [x, z] of [[-0.45, 0.4], [0.85, 0.4], [-0.45, -0.4], [0.85, -0.4]]) { K.cyl(0.27, 0.31, 1.1, G, x, 0.55, z, el, 22); for (const a of [-0.13, 0.05, 0.2]) K.ball(0.07, '#f3ead8', x - 0.12 + a, 0.07, z + 0.26, el, 8); } const h = K.group(-1.12, 2.3, 0.1, el); K.ball(0.66, G, 0, 0, 0, h, 30); for (const s of [-1, 1]) { const e = K.ball(0.62, G, 0.34, 0.06, s * 0.62, h, 26); e.scale.set(0.82, 1.05, 0.16); e.rotation.y = s * 0.45; const e2 = K.ball(0.48, G2, 0.34, 0.04, s * 0.69, h, 22); e2.scale.set(0.8, 1.02, 0.12); e2.rotation.y = s * 0.45; } K.ball(0.085, '#15171f', -0.42, 0.16, 0.46, h, 12); K.ball(0.03, '#ffffff', -0.45, 0.19, 0.53, h, 8); K.tube([[-0.5, -0.05, 0.1], [-0.86, -0.4, 0.12], [-0.94, -0.95, 0.12], [-1.0, -1.35, 0.12], [-1.24, -1.42, 0.12], [-1.36, -1.22, 0.12]], 0.17, G, h, { segs: 60 }); for (const s of [0.36, -0.16]) K.tube([[-0.42, -0.3, s], [-0.68, -0.55, s], [-0.95, -0.52, s]], 0.07, '#fff6e0', h, { segs: 24 }); K.tube([[1.36, 2.1, 0], [1.62, 1.8, 0], [1.64, 1.35, 0]], 0.05, G, el, { segs: 24 }); }
  const tagTon = K.tag('6 tons', { h: 0.95, color: '#ffe14d', parent: B }), helper = K.ducks(2, { hat: 'hard', parent: B });

  // =============== C: up close ===============
  const C = K.group(); K.studio('#16104a', '#54208a', C, { z: -14, y: 0 }); const bC = makeBall(2.5, 640, C), count = makeLabel(ctx, { height: 1.15, color: '#ffe14d' }); C.add(count.sprite);

  // =============== 1904: fireworks off the roof, and the ash that came down ===============
  const tubes = [-2.0, 0.75, 2.1].map(x => { const g = K.group(x, 0, 0.9, N); K.cyl(0.2, 0.2, 1.0, '#c8452f', 0, 0.5, 0, g, 20); K.cyl(0.21, 0.21, 0.12, '#ffd84d', 0, 0.86, 0, g, 20); return g; });
  const FW = [['#ff5f6d', -2.0, -1.5, 5.4], ['#ffd24a', 0.75, 1.3, 6.4], ['#6fd0ff', 2.1, 0.1, 4.3], ['#ff8ae0', -2.0, -0.3, 6.9]].map(([c, x0, x1, y1], i) => ({ b: K.burst({ n: 110, color: c, size: 0.19, speed: 6.5, g: 1.6, life: 1.15, up: 0.12, flat: 0.6, seed: 120 + i, parent: N }), gl: K.glow(c, 9, x1, y1, -1, N), up: K.glow('#ffd98a', 1.1, 0, 0, 1, N), x0, x1, y1 }));
  const ash = K.glows(95, '#ff7a22', N), ashC = instanced(ctx, new THREE.BoxGeometry(0.09, 0.05, 0.09), basic({ color: '#ffb057', toneMapped: false }), 95); N.add(ashC.mesh); const aR = rng(19), aP = Array.from({ length: 95 }, () => [(aR() - 0.5) * 7.5, aR() * 8, 4.2 + aR() * 3.6, aR() * 6, 1.6 + aR() * 1.6]); const singe = [0, 1, 2].map(i => K.smoke({ n: 12, color: '#6b6f80', opacity: 0.6, seed: 50 + i, parent: N }));
  const tagBan = K.tag('banned', { h: 1.5, color: '#ff7468', parent: N }), tagWhat = K.tag('?', { h: 2.0, color: '#ffe14d', parent: N }), tagShip = K.tag("ship's clock", { h: 0.8, color: '#ffe14d', parent: N });
  // a captain's hat: for the sailor, and for the ball at the end
  const capHat = parent => { const h = K.group(0, 0, 0, parent); K.cyl(0.3, 0.22, 0.17, '#ffffff', 0, 0.13, 0, h, 30); K.cyl(0.225, 0.225, 0.11, '#1c2a57', 0, 0, 0, h, 30); const v = K.cyl(0.2, 0.2, 0.03, '#11151f', 0.12, -0.05, 0, h, 24); v.scale.set(1, 1, 0.95); K.ball(0.05, '#ffd24a', 0.225, 0.02, 0, h, 10); return h; };
  const ballHat = capHat(N); ballHat.scale.setScalar(4.2);

  // =============== D: the harbor ===============
  const D = K.group(); K.studio('#3f9fe8', '#dcf2ff', D, { z: -42, y: 9, w: 150, h: 84 }); K.box(150, 6, 46, lib.std({ color: '#2f8ad2', roughness: 0.4 }), 0, -3, -17, D);
  { const R = rng(3); for (let i = 0; i < 7; i++) { const c = K.group((i - 3) * 9 + R() * 4, 13 + R() * 9, -38, D); for (let k = 0; k < 4; k++) K.ball(1.5 + R() * 1.1, basic({ color: '#ffffff', fog: false }), (k - 1.5) * 1.7, R() * 0.8, 0, c, 18).castShadow = false; } }
  const glint = instanced(ctx, new THREE.BoxGeometry(1, 0.02, 0.09), basic({ color: '#cfeaff' }), 80), gL = rng(14), gP = Array.from({ length: 80 }, () => [(gL() - 0.5) * 44, 5.5 - gL() * 36, 0.5 + gL() * 1.2, gL() * 6]); D.add(glint.mesh);
  // the ship, seen from the side, with the captain and a clock on deck
  const ship = K.group(-1.0, 0, 0.6, D), hull = new THREE.Shape([[-3.0, 1.55], [-2.75, 0.3], [-2.2, -0.6], [1.9, -0.6], [2.8, 0.5], [3.35, 1.7], [2.5, 1.25], [-2.3, 1.2]].map(q => new THREE.Vector2(...q))); { const g = new THREE.ExtrudeGeometry(hull, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); g.translate(0, 0, -0.75); K.add(g, '#8a4c28', 0, 0, 0, ship); K.box(4.75, 0.16, 1.7, '#ffd23f', 0.05, 0.82, 0, ship); for (let i = 0; i < 4; i++) { const p = K.cyl(0.13, 0.13, 0.08, '#3a2415', -1.5 + i * 1.0, 0.42, 0.83, ship, 16); p.rotation.x = Math.PI / 2; } }
  K.cyl(0.08, 0.1, 5.6, '#6d4526', -1.75, 3.9, -0.35, ship, 14); K.cyl(0.07, 0.09, 4.6, '#6d4526', 2.05, 3.4, -0.35, ship, 14); const sail = lib.std({ color: '#fff4dc', roughness: 0.9, side: THREE.DoubleSide }), sails = [[[0, 0.3], [0, 4.6], [2.5, 0.55]], [[0, 0.3], [0, 3.6], [1.5, 0.5]]].map((p, i) => { const g = K.group(i ? 2.12 : -1.66, 1.75, -0.35, ship); K.flat(p, sail, 0, 0, 0, g); return g; }), flag = K.flat([[0, 0], [0, 0.5], [0.95, 0.25]], lib.std({ color: '#e8392f', side: THREE.DoubleSide }), -1.75, 6.25, -0.35, ship);
  const cap = makeDuck(ctx); cap.group.children.slice(-3).forEach(m => { m.visible = false; }); ship.add(cap.group); const cHat = capHat(cap.group); cHat.position.set(0.22, 0.9, 0);
  const clk = K.group(0.95, 2.72, 0.5, ship); { const r = K.cyl(0.98, 0.98, 0.24, '#d79a26', 0, 0, 0, clk, 48); r.rotation.x = Math.PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), basic({ color: '#fffdf4' })); f.position.z = 0.13; clk.add(f); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, m = K.rect(i % 3 ? 0.05 : 0.09, i % 3 ? 0.13 : 0.2, '#1c2a57', Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.14, clk); m.rotation.z = -a; } K.box(0.22, 0.9, 0.2, '#6d4526', 0, -1.25, -0.05, clk); }
  const hand = (w, l, c, z) => { const g = K.group(0, 0, z, clk); K.rect(w, l, c, 0, -0.06, 0, g, 'bottom'); return g; }, hH = hand(0.11, 0.46, '#1c2a57', 0.15), hM = hand(0.075, 0.68, '#e8392f', 0.16); { const b = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), basic({ color: '#1c2a57' })); b.position.z = 0.17; clk.add(b); }
  const tagQ = K.tag('what time is it?', { h: 0.62, color: '#ffe14d', parent: D }), tagOne = K.tag("1:00, exactly", { h: 0.6, color: '#8dffb8', parent: D }), ding = K.burst({ n: 34, color: '#ffe27a', size: 0.08, speed: 4.5, g: 6, life: 0.7, seed: 77, parent: D });
  // the shore: a brick house on a cliff, with a red ball on a pole
  const SX = 13, SY = 2.4; K.box(12, 5, 12, '#96734d', SX + 2.6, SY - 2.6, -8, D); K.box(12.2, 0.4, 12.2, lib.mat.grass, SX + 2.6, SY - 0.1, -8, D); K.box(3.0, 3.0, 2.6, '#c9614a', SX, SY + 1.5, -5, D); for (const y of [0.95, 1.95]) K.box(3.04, 0.1, 2.64, '#a84c38', SX, SY + y, -5, D); K.box(3.5, 0.3, 3.1, '#f6ecd8', SX, SY + 3.12, -5, D); K.box(0.75, 1.4, 0.1, '#33497e', SX, SY + 0.7, -3.66, D); for (const x of [-0.98, 0.98]) K.box(0.56, 0.76, 0.1, '#bfe6ff', SX + x, SY + 1.9, -3.66, D);
  const PB = SY + 3.3, PT = PB + 5.6; K.cyl(0.1, 0.12, 5.9, '#eef2f8', SX, PB + 2.95, -5, D, 16); K.box(1.7, 0.1, 0.1, '#eef2f8', SX, PT + 0.05, -5, D); K.box(0.1, 0.1, 1.7, '#eef2f8', SX, PT + 0.05, -5, D); K.ball(0.16, '#ffd24a', SX, PT + 0.42, -5, D, 14); const red = K.ball(0.85, lib.std({ color: '#ea2f2a', roughness: 0.35 }), SX, PB + 1, -5, D, 36), dropLines = [-0.62, -0.2, 0.2, 0.62].map(x => K.rect(0.07, 1, basic({ color: '#ffffff', transparent: true, opacity: 0.8, fog: false }), SX + x, 0, -4.4, D, 'bottom')), far = K.ducks(2, { hat: 'hard', parent: D });

  // =============== timing and camera ===============
  const HI = 8.45, LO = 3.1, tFall = W('hook', 'drop') - 0.05, tHit = W('hook', 'ball') + 0.08, tBan = W('banned', 'banned') - 0.1, S1 = tl.start('today') - 0.2, tTon = W('today', 'ton') + 0.04, tCry = W('today', 'covered') - 0.1, tCount = W('today', 'five') - 0.1, tLift = W('today', 'crystals') - 0.05, tLow = W('today', 'and') - 0.08, tGo = W('today', 'lowers') - 0.05, tSec = W('today', 'seconds') + 0.2;
  const F0 = tl.start('fire') - 0.2, tAsh = W('fire', 'and') - 0.1, tCity = W('fire', 'so') - 0.1, tBan2 = W('fire', 'banned') - 0.1, tSail = W('need', 'they', 1) - 0.1, tDay = W('ship', 'so') - 0.1, tDrop = W('ship', 'dropped') - 0.08, tCap = W('ship', 'and') - 0.1, tSet = W('ship', 'set') - 0.05, tCov = W('bulbs', 'covered') - 0.2, tBulb = W('bulbs', 'bulbs') + 0.05, tDn = W('bulbs', 'and') - 0.05, tMid = W('bulbs', 'midnight') + 0.02, E0 = tl.start('end') - 0.2, tHat = W('end', 'watching') - 0.1, tShip = W('end', 'ships') - 0.05, tLoop = tl.duration - 0.36;
  const hookCam = { pos: [0.9, 8.5, 14.6], look: [0, 9.35, 0], fov: 36 }, tall = { pos: [0.9, 2.6, 25], look: [0, 2.1, 0], fov: 36 };
  ctx.shots([
    { at: 0, offset: 0, ...hookCam, blend: 0.01, push: 0.05 },
    { at: tFall + 0.1, offset: 0, pos: [0.9, 2.8, 17.5], look: [0, 3.0, 0], fov: 36, blend: 0.35, push: 0 },
    { at: 'banned', pos: [0.9, 4.4, 23], look: [0, 4.4, 0], fov: 36, blend: 0.01, push: 0.05 },
    { at: 'today', pos: [0.3, 3.6, 20.5], look: [0, 3.55, 0], fov: 36, blend: 0.01, push: 0.05 },
    { at: tCry, offset: 0, pos: [0.6, 0.5, 13.0], look: [0, 0.7, 0], fov: 36, blend: 0.01, push: 0.16 },
    { at: tLow, offset: 0, ...tall, blend: 0.01, push: 0.04 },
    { at: 'fire', pos: [0.9, 3.8, 21], look: [0, 3.9, 0], fov: 36, blend: 0.01, push: 0.06 },
    { at: tAsh, offset: 0, pos: [0.3, 0.9, 19.5], look: [0, 0.3, 6], fov: 36, blend: 0.01, push: 0.08 },
    { at: tCity, offset: 0, pos: [-0.8, 4.4, 22], look: [0, 4.2, 0], fov: 36, blend: 0.01, push: 0.05 },
    { at: 'need', pos: [0.9, 4.0, 19], look: [0, 3.9, 0], fov: 36, blend: 0.01, push: 0.07 },
    { at: tSail, offset: 0, pos: [-0.2, 3.8, 21.5], look: [-0.9, 3.6, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'ship', pos: [0.2, 3.3, 13.2], look: [-0.45, 3.0, 0.8], fov: 34, blend: 0.45, push: 0.05 },
    { at: tDay, offset: 0, pos: [SX - 2.4, 8.6, 14.5], look: [SX, 8.55, -5], fov: 34, blend: 0.01, push: 0.05 },
    { at: tCap, offset: 0, pos: [0.4, 3.2, 11.6], look: [-0.35, 3.0, 0.8], fov: 34, blend: 0.01, push: 0.07 },
    { at: 'bulbs', pos: [0.6, 6.7, 10.6], look: [0, 6.75, 0], fov: 36, blend: 0.01, push: 0.05 },
    { at: tDn, offset: 0, pos: [0.9, 4.2, 22], look: [0, 3.9, 0], fov: 36, blend: 0.4, push: 0.03 },
    { at: 'end', pos: [0.4, 4.4, 25], look: [0, 4.9, 0], fov: 36, blend: 0.01, push: 0.05 },
    { at: tHat, offset: 0, pos: [0.7, 6.0, 14.2], look: [0, 6.3, 0], fov: 36, blend: 0.45, push: 0.05 },
    { at: tLoop, offset: 0, ...hookCam, blend: 0.01, push: 0 },
  ]);

  return t => {
    if (t > tLoop) t -= tl.duration;                                               // the last frames are the opening again
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook'), is = q => beat === q;
    B.visible = is('today') && t < tCry; C.visible = is('today') && t >= tCry && t < tLow; D.visible = is('ship') || (is('need') && t >= tSail); N.visible = !B.visible && !C.visible && !D.visible; sky.visible = N.visible; ctx.shake = 0;
    ctx.setNight(B.visible ? 0.1 : C.visible ? 0.3 : D.visible ? 0 : 0.35);

    if (N.visible) {
      const old04 = is('banned') || is('fire') || is('need'), old07 = is('bulbs'), past = old04 || old07; cityLit(past ? 0.45 : 1); screens.forEach(s => { s.visible = !past; });
      // where the ball is
      let y = HI, tilt = 0;
      if (is('hook')) { const q = clamp01((t - tFall) / (tHit - tFall)); y = lerp(HI, 1.55, q * q); if (t < tFall) tilt = 0.05 * Math.sin(t * 34) * smooth(tFall - 0.8, tFall, t); if (t > tHit) y = 1.42 + 0.35 * K.hop(tHit, tHit + 0.22, t); }
      if (is('today')) y = lerp(HI - 0.3, LO, clamp01((t - tGo) / (tSec - tGo)));
      if (old07) y = t < tDn ? 6.3 : lerp(6.3, LO + 0.25, clamp01((t - tDn) / (tMid - tDn)));
      if (is('end')) y = t < tHat ? HI - 0.3 : lerp(HI - 0.3, 5.5, smooth(tHat, tHat + 0.45, t));
      const crash = is('hook') && t > tHit ? t - tHit : -1;
      ball.g.visible = !past; old.visible = old07; ball.g.position.set(tilt, y, 0); ball.g.rotation.set(0, t * 0.25, tilt); ball.g.scale.setScalar(crash > 0 ? 1 + 0.05 * Math.exp(-crash * 9) * Math.sin(crash * 60) : 1); old.position.set(0, y, 0); old.scale.setScalar(1.35); old.rotation.y = t * 0.45;
      if (old07) { const k = clamp01((t - tCov) / (tBulb - tCov)); oldP.forEach((p, i) => { const s = smooth(0, 1, clamp01(k * 112 - i)); if (s <= 0) { oldB.hide(i); oldG.hide(i); } else { oldB.set(i, p[0], p[1], p[2], s); oldG.set(i, p[0] * 1.03, p[1] * 1.03, p[2] * 1.03, 0.42 * s * (0.85 + 0.15 * Math.sin(t * 9 + i))); } }); oldB.done(); oldG.done(); oldH.k(0.6 * k, 6); } else oldH.k(0);
      if (ball.g.visible) { ball.paint(t, crash > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 31)) * (Math.sin(t * 17) > 0 ? 1 : 0.3) : 1); ball.lift(0.005); }
      const hasBall = !old04, topOf = y + (old07 ? 1.45 : 1.5), slack = is('hook') && t > tFall ? smooth(tFall, tFall + 0.1, t) : 0; sag.between([-0.42, Math.min(TOP - 0.2, topOf), 0.24], [-0.42, TOP, 0.24]); sag.visible = hasBall && slack < 0.5 && crash < 0;
      const mv = (is('today') && t > tGo) || (old07 && t > tDn && t < tMid), roll = is('hook') && t > tFall ? -14 * (Math.min(t, tHit) - tFall) : mv ? -2.2 * t : 0; drum.rotation.z = roll; pin.rotation.z = -roll * 2.7 + 0.08; pul.rotation.z = roll * 2.3; cabDots.flow(0, 0, 1, 0);
      shards.at(crash, 0, 0.8, 1.2); dust.at(crash, 0, 0.6, 1.0); crackM.forEach(m => { m.visible = crash > 0; }); ctx.shake = crash > 0 && crash < 0.4 ? 0.2 * (1 - crash / 0.4) : 0;
      // 1904
      const show = is('banned') || (is('fire') && t < tAsh) || (is('fire') && t >= tCity), f0 = is('banned') ? tl.start('banned') - 0.75 : is('fire') && t >= tCity ? tCity - 0.9 : F0 - 0.35, xk = is('banned') ? tBan : tBan2; tubes.forEach(g => { g.visible = old04; });
      FW.forEach((f, i) => { const u = t - f0 - i * 0.34, c = ((u % 1.36) + 1.36) % 1.36, live = show && u > 0, bx = f.x1, by = f.y1 - 1.2; f.b.at(live && c > 0.36 ? c - 0.36 + (u > 1.36 ? 0 : 0) : -1, bx, by, 0.4); f.gl.position.set(bx, by, -1); f.gl.k(live && c > 0.36 ? 0.75 * Math.exp(-(c - 0.36) * 6) : 0); const r = clamp01(c / 0.36); f.up.position.set(lerp(f.x0, bx, r), lerp(1.0, by, r), 1); f.up.k(live && c < 0.36 ? 0.95 : 0); });
      const xb = (is('banned') && t > tBan) || (is('fire') && t > tBan2); xNo.visible = xb; xNo.position.set(0, 4.0, 4); if (xb) xNo.scale.setScalar(1.35 * (1 + 0.7 * Math.exp(-(t - xk) * 13))); tagBan.show(xb ? smooth(xk + 0.05, xk + 0.2, t) : 0, 0, 1.7, 4.4);
      const raining = is('fire') && t >= tAsh && t < tCity; ash.mesh.visible = ashC.mesh.visible = raining; if (raining) { aP.forEach((p, i) => { const yy = 7 - ((p[1] + (t - tAsh + 3) * p[4]) % 8.6), x = p[0] + 0.25 * Math.sin(t * 2 + p[3]); ash.set(i, x, yy, p[2], 0.5 * (0.75 + 0.25 * Math.sin(t * 15 + p[3] * 3))); ashC.set(i, x, yy, p[2], 1, t * 3 + p[3], p[3], t * 2); }); ash.done(); ashC.done(); }
      yr.set(is('fire') && t < tAsh ? '1904' : old07 && t > tDn + 0.1 ? '1907' : ''); yr.sprite.position.set(0, is('fire') ? 2.0 : 0.95, 3.5); { const yh = old07 ? 1.6 : 2.3; yr.sprite.scale.set(yh * 3.2, yh, 1); } tagWhat.show(is('need') ? smooth(W('need', 'something') - 0.1, W('need', 'something') + 0.12, t) : 0, 0, 2.5 + 0.12 * Math.sin(t * 5), 1.5);
      // the sign, the board and the parties
      const midn = old07 && t >= tMid, q = t - tMid, board = is('today'); sOn.visible = false; sOff.visible = is('hook') && crash < 0; sGl.k(0); bd.visible = board; bulbs.forEach((b, i) => { b.visible = (i + Math.floor(t * 8)) % 3 !== 0; }); if (board) clock.set(`${Math.round(60 * clamp01((t - tGo) / (tSec - tGo)))} sec`);
      conf.forEach((b, i) => b.at(midn ? q : -1, [-3.2, -1.2, 1.2, 3.2][i], 1.4, 2.6)); pops.forEach(b => b.at(-1, 0, 0, 0));
      const fall = is('hook') || is('end') || midn; snow.mesh.visible = fall; if (fall) { sP.forEach((p, i) => snow.set(i, p[0] + 0.4 * Math.sin(t * 1.5 + p[3]), 15.5 - ((p[1] + (t + 20) * 2.2) % 16), p[2] + 1, 1, t * 3 + p[3], t * 2 + p[3], p[3], 1, 1)); snow.done(); }
      const jump = i => (crash > 0 && crash < 0.5 ? 0.9 * K.hop(0, 0.5, crash) : midn || (is('banned') && t < tBan) || (is('fire') && t < tAsh) ? 0.6 * Math.abs(Math.sin(t * 9 + i)) : 0.06 * Math.abs(Math.sin(t * 4 + i))); [[-3.05, 1.0], [3.05, 1.0], [-2.5, -0.9], [2.6, -0.8]].forEach((p, i) => roofD.set(i, p[0], 0.06 + jump(i), p[1], 0.78, i % 2 ? Math.PI + 0.7 : -0.7, 0)); roofD.done(); roofD.show(true);
      op.set(0, 1.05, -4.24, 0.95, 0.95, 0.35, 0); op.set(1, -3.0, -4.3, 1.4, 0.8, -0.5, 0); op.hide(2); op.hide(3); op.done(); wireL.grow(0); dotS.k(0);
      // the crowd: under the ash in 1904, and counting down today
      const ec = is('end') && t < tHat ? Math.floor((t - E0) / 0.8) : -1; nums.forEach((m, i) => { const u = (t - E0) - i * 0.8; m.visible = ec === i || (i === 2 && ec > 2); if (m.visible) { m.position.set(0, 1.9, 4); m.scale.setScalar(1.25 - 0.35 * smooth(0, 0.2, u)); } }); const crowdOn = is('end') || raining; crowd.show(crowdOn);
      if (crowdOn) { for (let i = 0; i < 9; i++) { const back = i % 2, x = (i - 4) * 0.98; crowd.set(i, x + (raining ? 0.12 * Math.sin(t * 23 + i * 2) : 0), -1.75 + back * 0.55 + (raining ? 0.5 * Math.abs(Math.sin(t * 11 + i * 1.3)) : 0.45 * Math.abs(Math.sin((t - E0) / 0.8 * Math.PI + (i % 3) * 0.12))), 6.5 - back * 1.3, 1.35, raining ? -Math.PI / 2 + 1.1 * Math.sin(t * 5 + i * 2.1) : -Math.PI / 2 + 0.25 * Math.sin(i * 2.1), 0); } crowd.done(); }
      singe.forEach((s, i) => s.at(t, (i * 3 - 3) * 0.98, 0.1, 6.6, { on: raining ? smooth(tAsh + 0.3, tAsh + 0.8, t) : 0, rise: 1.8, spread: 0.25, size: 0.26, life: 1.0 }));
      // the captain's hat lands on the ball
      const hk = is('end') ? clamp01((t - tShip + 0.3) / 0.3) : 0; ballHat.visible = hk > 0; ballHat.position.set(0, y + 1.72 + 5 * (1 - hk * hk), 0.2); ballHat.rotation.set(0.12, -1.15, 0.05 * Math.sin(t * 6)); const land = t - tShip; if (hk >= 1) ballHat.scale.set(4.2, 4.2 * (1 - 0.3 * Math.exp(-land * 12)), 4.2); else ballHat.scale.setScalar(4.2); tagShip.show(is('end') ? smooth(tShip, tShip + 0.18, t) : 0, 0, 4.25, 2);
    }

    if (B.visible) {
      const tEle = S1 + 0.1, land = tTon, sway = t > land ? 0.16 * Math.exp(-(t - land) * 2.2) * Math.cos((t - land) * 7) : 0, a = t < land ? 0.16 : sway; beam.rotation.z = a; const e = t < land ? 1 - (clamp01((t - tEle) / (land - tEle))) ** 2 : 0;
      pans.forEach(({ p, s, ropes }) => { const bx = s * 2.05 * Math.cos(a), by = 6.7 + s * 2.05 * Math.sin(a), py = by - 6.35; p.position.set(bx, py, 0); [[-1.5, 0.4], [1.5, 0.4], [0, -1.5]].forEach((r, i) => ropes[i].between([bx + r[0], py, r[1]], [bx, by, -0.7])); });
      el.position.y = 0.12 + 8 * e; el.visible = t > tEle; bB.paint(t); bB.lift(0.005); bB.g.rotation.y = t * 0.3; tagTon.show(smooth(land - 0.05, land + 0.12, t), 0, 0.65, 2.6); ctx.shake = t > land && t < land + 0.25 ? 0.12 : 0; helper.set(0, -3.5, -0.28 + 0.1 * Math.abs(Math.sin(t * 5)), 1.9, 0.9, 0.5, 0); helper.set(1, 3.6, -0.28 + 0.1 * Math.abs(Math.sin(t * 5 + 1)), 1.9, 0.9, Math.PI - 0.5, 0); helper.done();
    }

    if (C.visible) {
      bC.paint(t, 1, 1.2); bC.g.rotation.y = 0.16 * t; const lk = smooth(tLift, tLift + 0.7, t); bC.lift(lk <= 0 ? 0.004 : (d, i) => 0.004 + 0.5 * smooth(0, 1, clamp01(lk * 1.6 - 0.6 * (1 - d.y) / 2)) * (0.85 + 0.15 * Math.sin(t * 3 + i))); bC.g.position.y = -0.35;
      const ck = smooth(tCount, tLift, t); count.set(t > tCount ? `${Math.round(5280 * ck).toLocaleString('en-US')}` : ''); count.sprite.position.set(0, -0.5, 4);
    } else count.set('');

    if (D.visible) {
      const s = 0.05 * Math.sin(t * 1.7), set = is('ship') ? smooth(tSet, tSet + 0.3, t) : 0, hopK = 0.35 * K.hop(tSet + 0.2, tSet + 0.6, t); ship.rotation.z = s; ship.position.y = 0.12 * Math.sin(t * 1.3); sails.forEach((q, i) => { q.rotation.y = 0.22 * Math.sin(t * 1.9 + i); }); flag.rotation.y = 0.5 * Math.sin(t * 7);
      gP.forEach((p, i) => glint.set(i, ((p[0] + t * 0.9 + 66) % 44) - 22, 0.02, p[1], p[2] * (0.6 + 0.4 * Math.sin(t * 2 + p[3])), 0, 0, 0, 1, 1)); glint.done();
      cap.group.position.set(-0.75, 1.22 + hopK + 0.05 * Math.abs(Math.sin(t * 5)), 0.55); cap.group.scale.setScalar(1.75); cap.group.rotation.set(0, lerp(-0.75, -0.35, 0.5 + 0.5 * Math.sin(t * 1.7)), 0.06 * Math.sin(t * 5)); cHat.rotation.z = 0.08 * Math.sin(t * 5);
      // before the ball drops nobody knows the time, so the hands wander; then they snap to one o'clock
      const wm = 2.6 + 0.9 * Math.sin(t * 2.6), wh = 4.0 + 0.5 * Math.sin(t * 1.9); hM.rotation.z = -lerp(wm, 6.2832, set); hH.rotation.z = -lerp(wh, 6.2832 + 0.5236, set); clk.scale.setScalar(1 + 0.14 * K.hop(tSet + 0.15, tSet + 0.5, t));
      tagQ.show(is('ship') && t < tDay ? smooth(W('ship', 'exact') - 0.25, W('ship', 'exact') - 0.05, t) : 0, -0.4, 1.38, 2.4); tagOne.show(set >= 1 ? smooth(tSet + 0.28, tSet + 0.45, t) : 0, -0.25, 1.6, 2.4); ding.at(is('ship') ? t - tSet - 0.28 : -1, ship.position.x + 0.95, 2.75, 1.4);
      const up = smooth(tDay + 0.05, tDrop - 0.25, t), dn = clamp01((t - tDrop) / 0.34), yb = t < tDrop ? lerp(PB + 1.0, PT - 0.95, up) : lerp(PT - 0.95, PB + 0.9, dn * dn) + 0.4 * K.hop(tDrop + 0.34, tDrop + 0.6, t); red.position.y = yb; const lk = t > tDrop && t < tDrop + 0.5 ? 1 - clamp01((t - tDrop - 0.3) / 0.2) : 0; dropLines.forEach((m, i) => { m.visible = lk > 0.02; m.position.y = yb + 0.7; m.scale.y = Math.max(0.01, (PT - 0.3 - yb) * lk * (i % 2 ? 0.8 : 1)); });
      far.set(0, SX - 2.6, SY + 0.12 + 0.12 * Math.abs(Math.sin(t * 6)), -3.4, 1.1, -0.8, 0); far.set(1, SX + 2.5, SY + 0.12 + 0.12 * Math.abs(Math.sin(t * 6 + 1.2)), -3.2, 1.1, Math.PI + 0.8, 0); far.done(); ctx.shake = t > tDrop + 0.34 && t < tDrop + 0.5 ? 0.06 : 0;
    } else { tagQ.show(0); tagOne.show(0); ding.at(-1, 0, 0, 0); }
  };
}
