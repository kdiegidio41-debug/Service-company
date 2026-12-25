// 022 - The claw machine already knows if you'll win. Sets that swap in and out at the origin:
// M: the machine, C: the claw cut open to show its coil, P: the owner's settings screen and the 18 plays, Q: the money goal.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word;
  const chrome = lib.std({ color: '#d5dce5', roughness: 0.3 }), hot = '#ff3f6e';
  const PAL = ['#ff6b8a', '#4cc9f0', '#7ae582', '#ffd166', '#c77dff', '#ff924c', '#ffffff'];
  K.studio('#4a2a96', '#170c3a', scene, { z: -18 });
  { const R = rng(4); for (let i = 0; i < 16; i++) K.glow(PAL[i % 6], 2.5 + R() * 3, (R() - 0.5) * 18, R() * 16 - 5, -14).k(0.22 + 0.2 * R()); }

  const FACE = -Math.PI / 2;
  // a three-finger claw; set(o): 0 closed .. 1 open
  const makeClaw = parent => {
    const g = K.group(0, 0, 0, parent);
    K.cyl(0.36, 0.42, 0.5, chrome, 0, 0, 0, g); K.cyl(0.45, 0.45, 0.13, hot, 0, -0.05, 0, g); K.cyl(0.13, 0.34, 0.22, chrome, 0, 0.36, 0, g);
    const piv = [-0.35, Math.PI + 0.35, Math.PI / 2].map(a => {
      const r = K.group(0, -0.16, 0, g); r.rotation.y = a; const p = K.group(0.33, 0, 0, r);
      K.tube([[0, 0], [0.24, -0.2], [0.32, -0.75], [0.12, -1.24], [-0.1, -1.4]], 0.075, chrome, p, { segs: 48 }); K.ball(0.11, hot, 0, 0, 0, p, 14); K.ball(0.095, hot, -0.1, -1.4, 0, p, 12);
      return p;
    });
    return { g, set(o) { piv.forEach(p => { p.rotation.z = o * 0.62; }); } };
  };

  // =============== M: the machine ===============
  const M = K.group();
  const wall = K.canvasTex(512, 768, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7b3ff2'); gr.addColorStop(1, '#ff5fa2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.16)'; for (let i = -3; i < 9; i++) { g.beginPath(); g.moveTo(i * 90, h); g.lineTo(i * 90 + 45, h); g.lineTo(i * 90 + 245, 0); g.lineTo(i * 90 + 200, 0); g.fill(); }
    const R = rng(8); g.fillStyle = 'rgba(255,240,150,0.8)'; for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, r = 5 + R() * 9; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); }
  });
  K.box(4.6, 7.0, 0.1, lib.std({ map: wall, roughness: 0.8 }), 0, 3.4, -3.35, M);
  K.box(4.6, 0.2, 3.5, '#3b2a7d', 0, -0.1, -1.65, M);
  for (const s of [-1, 1]) for (const z of [0.02, -3.25]) K.box(0.24, 7.2, 0.24, hot, s * 2.28, 3.5, z, M);
  K.box(4.8, 0.3, 3.6, hot, 0, 7.05, -1.65, M); K.box(4.8, 1.5, 0.5, '#2b1d5c', 0, 7.9, -0.05, M); K.box(5.0, 0.16, 0.6, '#ffd84d', 0, 8.7, -0.05, M);
  K.plate(4.5, 1.3, 0, 7.9, 0.22, M, (g, w, h) => { g.fillStyle = '#ffd84d'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6204e'; g.font = `700 ${h * 0.52}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WIN A DUCK!', w / 2, h / 2 + 8); });
  K.box(4.8, 4.5, 3.7, hot, 0, -2.45, -1.7, M); K.box(4.82, 0.14, 3.72, '#ffd84d', 0, -0.28, -1.7, M); K.box(4.84, 0.5, 3.74, '#2b1d5c', 0, -4.5, -1.7, M);
  K.rbox(4.3, 0.4, 1.2, 0.1, '#2b1d5c', 0, -1.55, 0.6, M);
  const stick = K.group(0.7, -1.35, 0.7, M); K.cyl(0.07, 0.07, 0.6, chrome, 0, 0.3, 0, stick); K.ball(0.24, '#ff2d2d', 0, 0.7, 0, stick); K.cyl(0.24, 0.26, 0.16, '#3ee07a', 1.55, -1.28, 0.75, M);
  K.box(1.4, 1.3, 0.06, '#1b1140', -1.35, -3.2, 0.18, M); K.plate(1.0, 0.34, -1.35, -2.95, 0.23, M, (g, w, h) => { g.fillStyle = '#1b1140'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd84d'; g.font = `700 ${h * 0.8}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PRIZE', w / 2, h / 2 + 3); });
  K.box(0.7, 1.0, 0.06, '#c9d2dc', 1.35, -3.1, 0.18, M); K.box(0.08, 0.36, 0.08, '#1b1140', 1.35, -2.95, 0.2, M);
  K.box(60, 0.2, 26, '#2c1a5e', 0, -4.85, -4, M); for (const s of [-1, 1]) { K.box(4.4, 11, 3, '#2a1a5c', s * 7.0, 0.8, -5.5, M); K.box(3.6, 4.6, 0.1, '#5a37b5', s * 7.0, 3.0, -3.95, M); K.glow(s > 0 ? '#4cc9f0' : '#ffd166', 5, s * 7.0, 3.2, -3.6, M).k(0.4); }
  // gantry and trolley
  for (const z of [-0.5, -1.95]) K.box(4.4, 0.12, 0.12, chrome, 0, 6.35, z, M);
  const trolley = K.group(0, 6.45, -1.2, M); K.rbox(0.95, 0.42, 1.75, 0.08, '#39415a', 0, 0, 0, trolley); K.cyl(0.16, 0.16, 0.6, hot, 0, -0.2, 0, trolley);
  const cable = K.rod(0.04, '#f1f5fa', M), claw = makeClaw(M);
  // the prize chute: a hole with a clear wall around it
  K.box(1.15, 0.03, 1.75, '#0b0718', -1.55, 0.02, -1.0, M); const gl = lib.std({ color: '#9fe3ff', transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
  K.box(0.05, 1.0, 1.85, gl, -0.95, 0.5, -1.0, M); K.box(1.2, 1.0, 0.05, gl, -1.55, 0.5, -1.92, M); K.box(0.1, 0.09, 1.9, '#ffd84d', -0.95, 1.02, -1.0, M); K.box(1.25, 0.09, 0.1, '#ffd84d', -1.55, 1.02, -1.92, M);
  // glare on the front glass
  { const m = K.basic({ color: '#ffffff', transparent: true, opacity: 0.075, depthWrite: false, side: THREE.DoubleSide }); K.flat([[-2.1, 1.4], [-2.1, 3.4], [1.0, 6.8], [2.1, 6.8], [2.1, 6.4]], m, 0, 0, 0.03, M); }
  // chase lights around the frame
  const lampP = []; for (let i = 0; i < 17; i++) for (const s of [-1, 1]) lampP.push([s * 2.28, 0.15 + i * 0.42]); for (let i = 0; i < 10; i++) lampP.push([-1.95 + i * 0.433, 7.05]);
  const lampA = instanced(ctx, new THREE.SphereGeometry(0.085, 10, 8), K.basic({ color: '#fff3b0', toneMapped: false }), lampP.length); M.add(lampA.mesh);
  const lampG = K.glows(lampP.length, '#ffd45a', M);
  // the pile of prizes
  const spots = []; { const R = rng(21); for (let z = -0.5; z > -3.1; z -= 0.6) for (let x = -1.95; x < 2.1; x += 0.6) { if (x < -0.7 && z > -2.15) continue; spots.push([x + (R() - 0.5) * 0.24, -0.12 + R() * 0.2, z + (R() - 0.5) * 0.2, 0.8 + 0.12 * R(), R() * 6.28, (R() - 0.5) * 0.6, (R() - 0.5) * 0.5, Math.floor(R() * 7)]); } }
  const pile = K.ducks(spots.length, { hat: 'none', parent: M }); spots.forEach((s, i) => { pile.set(i, s[0], s[1], s[2], s[3], s[4], s[5], s[6]); pile.tint(i, PAL[s[7]]); }); pile.done();
  const hero = makeDuck(ctx); M.add(hero.group);
  const conf = PAL.slice(0, 6).map((c, i) => K.burst({ n: 46, color: c, size: 0.09, speed: 7.5, g: 6, life: 2.0, up: 0.8, seed: 70 + i, parent: M })), poof = K.burst({ n: 30, color: '#ffffff', size: 0.07, speed: 3, life: 0.5, seed: 9, parent: M });
  const winGlow = K.glow('#ffe27a', 7, -0.3, 3.2, -2.6, M);
  // grip meter that rides along above the claw
  const meter = K.group(0, 0, 0.5, M); K.rect(2.0, 0.44, '#15101f', 0, 0, 0, meter); K.rect(1.86, 0.3, '#3a3350', 0, 0, 0.01, meter); const mBar = K.rect(1.86, 0.3, K.basic({ color: '#3ee07a', toneMapped: false }), -0.93, 0, 0.02, meter, 'left'); const tagGrip = K.tag('grip', { h: 0.62, parent: meter });
  // the owner: a duck in a top hat, and the player
  const makeBoss = parent => { const g = K.group(0, 0, 0, parent), d = K.ducks(1, { hat: 'none', parent: g, body: '#ffd21f' }); d.set(0, 0, 0, 0, 1); d.done(); K.cyl(0.17, 0.17, 0.36, '#17171c', 0.21, 1.06, 0, g, 20); K.cyl(0.3, 0.3, 0.035, '#17171c', 0.21, 0.88, 0, g, 24); K.cyl(0.176, 0.176, 0.08, '#e23b3b', 0.21, 0.94, 0, g, 20); for (const s of [-1, 1]) { const b = K.add(new THREE.ConeGeometry(0.07, 0.14, 10), '#e23b3b', 0.42, 0.5, s * 0.07, g); b.rotation.x = s * -Math.PI / 2; } return g; };
  const boss = makeBoss(M), player = makeDuck(ctx); M.add(player.group); K.cyl(0.8, 0.9, 1.4, '#39415a', -0.1, -4.05, 2.4, M);
  const bills = [0, 1, 2, 3].map(i => { const b = K.box(0.95, 0.5, 0.03, '#5fbf6a', 0, 0, 0, M); K.box(0.4, 0.4, 0.035, '#a9e6ae', 0, 0, 0, b); return b; });
  const tagAim = K.tag('your aim', { h: 0.95, parent: M }), xAim = K.cross(2.0, 0.1, 4.05, 1.4, M), tagSkill = K.tag('skill', { h: 0.95, parent: M }), xSkill = K.cross(2.6, 0.1, 5.0, 1.2, M), tagTurn = K.tag('your turn!', { h: 0.95, color: '#ffe14d', parent: M });

  // =============== C: the claw cut open ===============
  const C = K.group();
  const shell = (pts, c) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 48, 1.32, Math.PI * 2 - 2.64); return K.add(g, lib.std({ color: c, side: THREE.DoubleSide, roughness: 0.55 }), 0, 0, 0, C); };
  shell([[1.36, 0], [1.36, 2.95]], hot); shell([[1.2, 0], [1.2, 2.95]], '#5b4a8a'); for (const s of [-1, 1]) K.box(0.17, 2.95, 0.05, '#ff9db5', s * 1.24, 1.475, 0.32, C);
  K.cyl(1.4, 1.4, 0.2, '#c72a54', 0, 3.02, 0, C, 48); K.cyl(1.4, 1.4, 0.2, '#c72a54', 0, -0.06, 0, C, 48); K.cyl(0.3, 0.5, 0.4, chrome, 0, 3.3, 0, C);
  const hx = []; for (let i = 0; i <= 330; i++) { const a = i / 330 * Math.PI * 2 * 14; hx.push([Math.sin(a) * 0.82, 0.38 + i / 330 * 2.2, Math.cos(a) * 0.82]); }
  const copper = lib.std({ color: '#d9822f', roughness: 0.35, emissive: '#ff7a1c', emissiveIntensity: 0 }); K.tube(hx, 0.074, copper, C, { segs: 900, radial: 8 });
  for (const y of [0.24, 2.72]) K.cyl(0.98, 0.98, 0.08, '#241a3d', 0, y, 0, C, 40);
  const plunger = K.group(0, 0, 0, C); K.cyl(0.36, 0.36, 2.0, '#aab4c0', 0, 1.1, 0, plunger); K.cyl(0.12, 0.12, 1.5, '#8b96a3', 0, -0.4, 0, plunger); K.cyl(0.46, 0.46, 0.2, '#ffd84d', 0, -1.0, 0, plunger);
  const fing = [1, -1].map(s => { const p = K.group(s * 1.02, -0.4, 0, C), q = K.group(0, 0, 0, p); q.scale.x = s; K.tube([[0, 0], [0.68, -0.55], [0.86, -1.7], [0.34, -2.75], [-0.3, -3.1]], 0.15, chrome, q, { segs: 60, radial: 12 }); K.ball(0.22, hot, 0, 0, 0, p, 18); K.ball(0.19, hot, -0.3, -3.1, 0, q, 16); return { p, s, link: K.rod(0.085, '#ffd84d', C) }; });
  const back = K.group(0, -0.4, -1.0, C); K.tube([[0, 0], [0, -0.6, -0.6], [0, -1.8, -0.8], [0, -3.0, 0.1]], 0.14, '#9aa5b2', back, { segs: 40 });
  const cGlow = K.glow('#ff9a3a', 6.5, 0, 1.5, 1.0, C), cDuck = makeDuck(ctx); C.add(cDuck.group);
  const wires = [-0.16, 0.16].map((x, i) => { K.tube([[x, 7], [x + (i ? 0.25 : -0.25), 5.2], [x, 3.4]], 0.07, i ? '#e23b3b' : '#20242c', C, { segs: 40 }); return K.dots(new THREE.CatmullRomCurve3([[x, 7, 0.1], [x + (i ? 0.25 : -0.25), 5.2, 0.1], [x, 3.4, 0.1]].map(p => new THREE.Vector3(...p))), 14, { r: 0.075, parent: C }); });
  const pm = K.group(2.08, 0.2, 0.6, C); K.rect(0.62, 3.0, '#120c22', 0, 1.4, 0, pm); K.rect(0.44, 2.8, '#3a3350', 0, 0, 0.01, pm, 'bottom'); const pBar = K.rect(0.44, 2.8, K.basic({ color: '#3ee07a', toneMapped: false }), 0, 0, 0.02, pm, 'bottom'); const tagPow = K.tag('power', { h: 0.52, parent: C });
  const zap = K.burst({ n: 40, color: '#ffe27a', size: 0.08, speed: 6, life: 0.6, seed: 15, parent: C });

  // =============== P: the owner's screen, then the 18 plays ===============
  const P = K.group(), screen = K.group(0, 0, 0, P), grid = K.group(0, 0, 0, P);
  K.rbox(4.7, 4.0, 0.5, 0.22, '#c9d2dc', 0, 2.35, -0.35, screen); K.rbox(4.4, 3.7, 0.3, 0.15, '#1a2233', 0, 2.35, -0.16, screen);
  K.plate(4.1, 3.4, 0, 2.35, 0.02, screen, (g, w, h) => {
    g.fillStyle = '#0c2a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#8dffcf'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#0c2a2c'; g.font = `700 ${h * 0.125}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OWNER SETTINGS', w / 2, h * 0.105);
    g.font = `600 ${h * 0.1}px Fredoka`; g.fillStyle = '#5fb99a'; g.textAlign = 'left'; g.fillText('Price per play', w * 0.06, h * 0.32); g.textAlign = 'right'; g.fillText('$1', w * 0.94, h * 0.32);
    g.fillStyle = 'rgba(255,225,77,0.2)'; g.fillRect(w * 0.03, h * 0.43, w * 0.94, h * 0.36); g.strokeStyle = '#ffe14d'; g.lineWidth = 6; g.strokeRect(w * 0.03, h * 0.43, w * 0.94, h * 0.36); g.fillStyle = '#ffe14d'; g.textAlign = 'center'; g.fillText('Full power grab', w / 2, h * 0.495);
    g.fillStyle = '#5fb99a'; g.textAlign = 'left'; g.fillText('Prize value', w * 0.06, h * 0.9); g.textAlign = 'right'; g.fillText('$5', w * 0.94, h * 0.9);
  });
  const val = makeLabel(ctx, { height: 1.0, color: '#ffe14d', bg: 'rgba(0,0,0,0)' }); screen.add(val.sprite); val.sprite.position.set(0, 1.74, 0.3);
  K.rbox(3.0, 0.7, 1.8, 0.15, '#39415a', 0, -3.6, 0, screen); K.cyl(0.95, 0.95, 0.24, '#222a3d', 0, -3.2, 0, screen); const btn = K.cyl(0.8, 0.86, 0.36, '#ff2d2d', 0, -2.95, 0, screen); K.plate(1.9, 0.44, 0, -3.62, 0.92, screen, (g, w, h) => { g.fillStyle = '#39415a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = `700 ${h * 0.8}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHANGE', w / 2, h / 2 + 4); });
  const boss2 = makeBoss(screen);
  const GOLD = 13;
  const tileTex = (i, gold) => K.canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = gold ? '#ffd84d' : '#6b2440'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 34); g.fill(); g.lineWidth = 10; g.strokeStyle = gold ? '#fff7cf' : '#a63a5e'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = gold ? '#8a4a00' : '#ffb3c6'; g.font = '700 46px Fredoka'; g.fillText(`play ${i}`, w / 2, 50); g.font = `700 ${gold ? 64 : 72}px Fredoka`; g.fillStyle = gold ? '#d6204e' : '#ff6b8a'; g.fillText(gold ? 'STRONG' : 'weak', w / 2, 128);
  });
  const tiles = Array.from({ length: 18 }, (_, i) => { const m = K.rect(1.5, 1.08, K.basic({ map: tileTex(i + 1, i === GOLD), transparent: true, toneMapped: false }), (i % 3 - 1) * 1.6, [3.55, 2.4, 1.25, -0.72, -1.87, -3.02][Math.floor(i / 3)], 0, grid); return m; });
  const gGlow = K.glow('#ffe27a', 4.6, 0, -1.87, -0.3, grid);

  // =============== Q: the money goal ===============
  const Q = K.group();
  const qClaw = makeClaw(Q), qCab = K.rod(0.06, '#f1f5fa', Q), qGlow = K.glow('#7dffa0', 6, 0, 2.6, -0.6, Q), qDuck = makeDuck(ctx); Q.add(qDuck.group);
  K.cyl(0.14, 0.14, 1.5, '#c9d2dc', 0, 0.45, -0.2, Q); K.cyl(0.66, 0.72, 0.16, '#ffd84d', 0, 1.16, -0.05, Q);
  const coinTex = K.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#b9820f'; g.fillRect(0, 0, w, h); const R = rng(77); for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h, a = R() * 3; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ['#ffd84d', '#f5c02e', '#ffe58a'][i % 3]; g.strokeStyle = '#a06f0a'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 27, 10 + 16 * R(), 0, 0, 7); g.fill(); g.stroke(); g.restore(); } });
  const gold = K.box(3.5, 3.4, 1.3, lib.std({ map: coinTex, roughness: 0.5 }), 0, -5, -0.2, Q);
  const glass = lib.std({ color: '#bfeaff', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false }); K.box(3.8, 3.7, 1.7, glass, 0, -2.15, -0.2, Q, false); for (const s of [-1, 1]) K.box(0.12, 3.8, 0.12, '#c9d2dc', s * 1.92, -2.15, 0.66, Q); K.box(4.0, 0.22, 1.9, hot, 0, -0.3, -0.2, Q); K.box(0.9, 0.1, 0.3, '#1b1140', 0, -0.17, 0.3, Q); K.box(4.4, 2.2, 2.4, hot, 0, -5.05, 0, Q);
  const coins = instanced(ctx, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), lib.std({ color: '#ffd84d', roughness: 0.35, emissive: '#ffb000', emissiveIntensity: 0.25 }), 34); Q.add(coins.mesh); const top = instanced(ctx, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), lib.std({ color: '#ffd84d', roughness: 0.4 }), 60); Q.add(top.mesh); const qR = rng(5), topP = Array.from({ length: 60 }, () => [(qR() - 0.5) * 3.2, qR() * 0.12, -0.75 + qR() * 1.1, (qR() - 0.5) * 0.7, (qR() - 0.5) * 0.7]);
  const goal = K.basic({ color: '#ff3b30', toneMapped: false }); for (let i = 0; i < 9; i++) K.rect(0.28, 0.09, goal, -1.7 + i * 0.425, -1.2, 0.72, Q);
  const tagGoal = K.tag("owner's goal", { h: 0.72, color: '#ff9d92', parent: Q }), tagMet = K.tag('goal met!', { h: 0.72, color: '#7dffa0', parent: Q });

  // =============== timing and camera ===============
  const u0 = tl.duration, tSlip = W('hook', 'already') - 0.1, REST = 0.4, HANG = 1.53, GX = 0.5, GY = REST + HANG;
  const tAim = W('tease', 'aim') - 0.1, tNum = W('tease', 'its', 1) - 0.08, tMore = W('coil', 'more') - 0.05, tLess = W('coil', 'less') - 0.05, tButter = W('coil', 'butterfingers') + 0.12;
  const tGrid = W('ratio', 'one', 1) - 0.12, tGrab = W('drop', 'grabs'), tLift = W('drop', 'lifts') - 0.05, tCheer = W('drop', 'youre') - 0.1, tBack = W('drop', 'and') - 0.08, tFalls = W('drop', 'it', 2) - 0.05, tHome = W('end', 'dollar') + 0.1, tEnough = W('profit', 'enough') + 0.1, tWin = W('win', 'win') - 0.3, tProud = W('win', 'it') - 0.05;
  const hookCam = { pos: [0.55, 3.2, 10.9], look: [0.12, 2.95, -1.2], fov: 36 };
  ctx.shots([
    { at: 0, offset: 0, ...hookCam, blend: 0.01, push: 0.05 },
    { at: 'tease', pos: [1.7, 0.6, 18.4], look: [0.15, 0.55, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: tNum, offset: 0, pos: [0.4, 0.8, 14.8], look: [0, 0.35, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'coil', pos: [1.0, 0.6, 15.6], look: [0.05, -0.35, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'menu', pos: [0.5, 0.4, 15.4], look: [0, 0.05, 0], fov: 34, blend: 0.01, push: 0.06 },
    { at: tGrid, offset: 0, pos: [0, 0.1, 15.6], look: [0, 0.05, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'drop', pos: [0.2, 3.0, 11.4], look: [-0.05, 2.75, -1.2], fov: 36, blend: 0.01, push: 0.05 },
    { at: tCheer, offset: 0, pos: [1.0, -0.2, 12.2], look: [-0.05, -0.75, 2.4], fov: 34, blend: 0.01, push: 0.05 },
    { at: tBack, offset: 0, pos: [-0.2, 3.0, 9.8], look: [-0.5, 2.55, -1.2], fov: 36, blend: 0.01, push: 0.06 },
    { at: 'profit', offset: -0.02, pos: [0.5, 0.4, 15.4], look: [0, 0.05, 0], fov: 34, blend: 0.01, push: 0.05 },
    { at: 'win', pos: [-0.3, 3.0, 11.0], look: [-0.7, 2.75, -1.2], fov: 36, blend: 0.01, push: 0.05 },
    { at: tProud, offset: 0, pos: [1.6, 1.8, 25], look: [0.35, 1.7, -1.2], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'end', pos: [5.2, -1.1, 9.4], look: [0.6, -1.95, 0.7], fov: 34, blend: 0.01, push: 0.05 },
    { at: tHome, offset: 0, ...hookCam, blend: 0.01, push: 0 },
  ]);

  // where a dropped duck is, s seconds after it slips: falls, bounces once, settles
  const drop = (s, x0, y0, x1, yl, h = 0.45) => {
    const T = Math.sqrt(2 * Math.max(0.01, y0 - yl) / 11), k = clamp01(s / (T + 0.5)), b = (s - T) / 0.46;
    return { x: lerp(x0, x1, k), y: s < T ? y0 - 5.5 * s * s : yl + (b < 1 ? h * 4 * b * (1 - b) : 0.06 * Math.max(0, Math.sin((b - 1) * 14)) * Math.exp(-(b - 1) * 3)), rz: Math.sin(Math.min(1, k) * Math.PI) * 0.9 };
  };
  const PLAY = { x: 0, y: 3.4, o: 1, hx: GX, hy: REST, hz: -1.2, rz: 0, ry: FACE };

  return t => {
    const beat = tl.lines.reduce((b, l) => (t >= l.start - (l.beat === 'profit' ? 0.02 : 0.2) ? l.beat : b), 'hook');
    const steer = beat === 'tease' && t < tNum, cheer = beat === 'drop' && t >= tCheer && t < tBack, pay = beat === 'end' && t < tHome;
    M.visible = steer || ['hook', 'drop', 'win', 'end'].includes(beat); C.visible = beat === 'coil'; Q.visible = beat === 'profit';
    P.visible = beat === 'menu' || beat === 'ratio' || (beat === 'tease' && !steer); screen.visible = P.visible && t < tGrid; grid.visible = P.visible && t >= tGrid; ctx.shake = 0;

    if (M.visible) {
      const s = { ...PLAY }; let grip = -1, sway = 0, winK = 0;
      if (beat === 'hook' || beat === 'end') {
        const u = beat === 'end' ? t - u0 : t, v = 1.15;
        s.x = GX;
        if (u < 0) {
          s.y = u < -0.75 ? lerp(3.5, GY, smooth(-2.1, -1.2, u)) : GY + 0.5 * (v / 0.75) * (u + 0.75) ** 2; s.o = lerp(1, 0.1, smooth(-1.2, -0.9, u)); s.hy = u < -0.75 ? REST : s.y - HANG;
        } else if (u < tSlip) { s.y = GY + 0.5 * v * 0.75 + v * u; const sag = smooth(tSlip - 0.35, tSlip, u); s.hy = s.y - HANG - 0.1 * sag; s.o = 0.1 + 0.16 * sag; s.rz = 0.12 * Math.sin(u * 16) * sag; } else {
          const q = u - tSlip, yS = GY + 0.5 * v * 0.75 + v * tSlip; s.y = yS + 0.45 * (1 - Math.exp(-3 * q)); s.o = q < 0.16 ? lerp(0.26, 0.55, q / 0.16) : lerp(0.55, 0, smooth(0.16, 0.42, q)); sway = 0.1 * Math.sin(q * 9) * Math.exp(-q * 1.2);
          const d = drop(q, GX, yS - HANG - 0.1, GX + 0.25, REST); s.hx = d.x; s.hy = d.y; s.rz = -d.rz * 0.8 + 0.25 * smooth(0.5, 1, q); poof.at(q - 0.45, d.x, REST + 0.4, -0.6);
        }
        if (u < tSlip) poof.at(-1, 0, 0, 0);
      } else if (steer) {
        s.y = 3.3; s.x = 0.15 + 1.15 * Math.sin((t - tl.start('tease')) * 4.2); sway = 0.07 * Math.cos((t - tl.start('tease')) * 4.2); s.hx = GX; s.y = 2.7; poof.at(-1, 0, 0, 0);
      } else if (beat === 'drop') {
        const a = tl.start('drop') - 0.2, y = 2.5, x0 = 0.95, x1 = -0.62, up = smooth(tLift, tLift + 0.35, t); grip = t < tFalls ? lerp(1, 0.14, smooth(tBack + 0.05, tFalls - 0.2, t)) : 0.05;
        s.y = lerp(lerp(3.1, GY, smooth(a, tGrab - 0.06, t)), y, up); s.x = lerp(x0, x1, smooth(tLift + 0.3, tFalls - 0.05, t)); const sag = 1 - grip; s.o = t < tGrab + 0.25 ? lerp(1, 0.1, smooth(tGrab - 0.08, tGrab + 0.12, t)) : 0.1 + 0.22 * sag;
        s.hx = s.x; s.hy = up > 0 ? s.y - HANG - 0.2 * sag : REST; s.rz = 0.1 * Math.sin(t * 13) * sag * sag; sway = 0.05 * Math.sin(t * 5) * up;
        if (t >= tFalls) { const q = t - tFalls; s.x = x1 - 0.9 * smooth(0.1, 0.8, q); s.o = q < 0.15 ? 0.32 + 2 * q : lerp(0.62, 0, smooth(0.15, 0.45, q)); const k = clamp01(q / 0.6); s.hx = lerp(x1, 0.35, k); s.hy = q < 0.6 ? lerp(y - HANG - 0.2, REST, k) + 1.0 * 4 * k * (1 - k) * 0.8 : REST; s.rz = -6.28 * smooth(0, 0.6, q); poof.at(q - 0.02, -0.85, 1.05, -0.5); } else poof.at(-1, 0, 0, 0);
      } else {
        const a = tl.start('win') - 0.2, y = 2.55; s.y = y; s.x = lerp(0.35, -1.55, smooth(a, tWin - 0.25, t)); s.o = 0.08; s.hx = s.x; s.hy = y - HANG; grip = 1; winK = smooth(tWin, tWin + 0.12, t);
        if (t >= tWin) { const q = t - tWin; s.o = lerp(0.08, 1, smooth(0, 0.12, q)); s.hy = y - HANG - 5.5 * q * q; s.hx = -1.55; if (s.hy < -1.6) s.hy = -50; }
        poof.at(-1, 0, 0, 0);
      }
      const wide = beat === 'win' && t >= tProud;
      claw.g.position.set(s.x, s.y, -1.2); claw.g.rotation.z = sway; claw.set(s.o); trolley.position.x = s.x; cable.between([s.x, 6.3, -1.2], [s.x - sway * 0.4, s.y + 0.42, -1.2]);
      hero.group.visible = s.hy > -10; hero.group.position.set(s.hx, s.hy, s.hz); hero.group.rotation.set(0, s.ry + 0.12 * Math.sin(t * 2), s.rz); hero.group.scale.setScalar(wide && beat === 'win' ? 1.6 : 1.22);
      stick.rotation.z = steer ? -0.45 * Math.cos((t - tl.start('tease')) * 4.2) : beat === 'drop' && t < tFalls ? 0.3 : beat === 'win' && t < tWin ? 0.3 : 0;
      // lights chase around the frame, and all flash on a win
      const sp = winK ? 14 : 5; lampP.forEach((p, i) => { const on = winK ? (Math.floor(t * 9) + Math.floor(i / 2)) % 2 : 0.35 + 0.65 * ((Math.floor(t * sp) + Math.floor(i / 2)) % 3 === 0 ? 1 : 0.1); lampA.set(i, p[0], p[1], 0.18, 0.75 + 0.35 * on); lampG.set(i, p[0], p[1], 0.3, 0.2 + 0.75 * on); }); lampA.done(); lampG.done();
      conf.forEach((b, i) => b.at(winK ? ((t - tWin + 0.12 * i) % 2.0) + 0.01 : -1, [-1.5, 0.9, -0.2, 1.5, -0.9, 0.3][i], 1.8 + (i % 3) * 0.5, 0.6)); winGlow.k(0.35 * winK * (0.7 + 0.3 * Math.sin(t * 16)));
      meter.visible = beat === 'drop' && !cheer && t < tFalls + 1.2; if (meter.visible) { meter.position.set(Math.max(-0.75, Math.min(0.4, s.x)), 3.95, 0.5); mBar.scale.x = Math.max(0.02, grip); mBar.material.color.set(grip > 0.6 ? '#3ee07a' : grip > 0.3 ? '#ffc53a' : '#ff3b30'); tagGrip.show(1, 0, 0.52, 0.1); }
      tagAim.show(steer ? smooth(tAim - 0.12, tAim + 0.08, t) : 0, 0.1, 4.05, 1.1, 1.0); xAim.visible = steer && t > tAim + 0.12;
      const kS = beat === 'win' ? K.fade(W('win', 'skill') - 0.35, W('win', 'skill') - 0.1, W('win', 'turn') - 0.35, W('win', 'turn') - 0.2, t) : 0; tagSkill.show(kS, 0.1, 5.0, 1.2, 1.7); xSkill.visible = kS > 0.5 && t > W('win', 'skill'); tagTurn.show(beat === 'win' ? smooth(W('win', 'turn') - 0.15, W('win', 'turn') + 0.1, t) : 0, 0.1, 5.0, 1.2, 1.7);
      // wide shot: the player on a stool, the owner on the side with the cash
      boss.visible = wide; player.group.visible = wide || steer || cheer || pay; bills.forEach((b, i) => { b.visible = pay && !i; });
      if (steer) { player.group.scale.setScalar(2.1); player.group.position.set(-0.1, -3.35, 2.4); player.group.rotation.set(0, 1.75 + 0.12 * Math.sin(t * 4.2), 0.09 * Math.cos((t - tl.start('tease')) * 4.2)); }
      if (cheer) { const j = Math.abs(Math.sin((t - tCheer) * 8)); player.group.scale.setScalar(2.1); player.group.position.set(-0.1, -3.35 + 0.85 * j, 2.4); player.group.rotation.set(0, -1.75 + 0.35 * Math.sin(t * 8), 0.1 * Math.sin(t * 16)); }
      if (pay) { // the dollar slides into the slot, watched by the player
        const k = smooth(W('end', 'put') - 0.55, W('end', 'dollar') + 0.05, t); bills[0].position.set(1.35, -2.95 + 0.05 * Math.sin(t * 9) * (1 - k), lerp(3.0, -0.75, k)); bills[0].rotation.set(0, Math.PI / 2, 0.12 * Math.sin(t * 7) * (1 - k)); bills[0].scale.setScalar(1.5);
        player.group.scale.setScalar(1.9); player.group.position.set(0.0, -3.35, 1.5); player.group.rotation.set(0, 0.2, 0.05 * Math.sin(t * 6));
      }
      if (wide) {
        const h = Math.abs(Math.sin(t * 5)); boss.scale.setScalar(2.7); boss.position.set(3.15, -4.75 + 0.25 * h, 1.6); boss.rotation.set(0, -2.1, 0); player.group.scale.setScalar(2.1); player.group.position.set(-0.1, -3.35, 2.4); player.group.rotation.set(0, 2.0, 0.08 * Math.sin(t * 6));
        if (beat === 'win') { const j = Math.abs(Math.sin((t - tProud) * 7)); player.group.position.y += 0.9 * j; player.group.rotation.y = -1.9; hero.group.visible = true; hero.group.position.set(-0.1, player.group.position.y + 2.2, 2.4); hero.group.rotation.set(0, FACE, 0.2 * Math.sin(t * 9)); boss.position.y = -4.75; boss.rotation.set(0, -1.75, 0.06 * Math.sin(t * 20)); }
      }
    }

    if (C.visible) {
      const tc = W('coil', 'closes'), lvl = t < tMore ? 0.55 * smooth(tc - 0.1, tc + 0.35, t) : t < tLess ? lerp(0.55, 1, smooth(tMore, tMore + 0.25, t)) : lerp(1, 0.12, smooth(tLess, tLess + 0.3, t));
      const pull = t < tLess ? smooth(tc - 0.05, tc + 0.4, t) : lerp(1, 0.3, smooth(tLess + 0.1, tButter, t)), hard = smooth(tMore, tMore + 0.2, t) * (1 - smooth(tLess, tLess + 0.2, t));
      copper.emissiveIntensity = 1.5 * lvl; cGlow.k(0.75 * lvl * (0.9 + 0.1 * Math.sin(t * 34)), 5.5 + 2 * hard); wires.forEach(w => w.flow(t * (1 + 6 * lvl), 0, 1, 0.3 + lvl));
      plunger.position.y = 0.55 * pull; const cy = -1.0 + 0.55 * pull, phi = lerp(0.42, 0, pull); fing.forEach(f => { f.p.rotation.z = f.s * phi; f.link.between([f.s * 1.02, -0.4, 0], [f.s * 0.4, cy, 0]); });
      const q = t - tButter, sq = 1 - 0.1 * hard; cDuck.group.visible = q < 1.2; cDuck.group.position.set(0.02 * hard * Math.sin(t * 50), (pull > 0.95 || t >= tc ? -3.95 : -3.95) - (q > 0 ? 6 * q * q : 0) - 0.12 * smooth(tLess, tButter, t), 0.1); cDuck.group.rotation.set(0, -0.95, q > 0 ? -1.4 * q : 0.05 * Math.sin(t * 15) * smooth(tLess, tButter, t)); cDuck.group.scale.set(2.45 * sq, 2.45 * (2 - sq), 2.45 * sq);
      pBar.scale.y = Math.max(0.01, lvl); pBar.material.color.set(lvl > 0.75 ? '#3ee07a' : lvl > 0.35 ? '#ffc53a' : '#ff3b30'); tagPow.show(1, 1.8, 3.62, 0.6); zap.at(t - tMore - 0.1, 0, 1.5, 1.0); ctx.shake = hard * 0.03;

    }

    if (screen.visible) {
      const steps = [[0, '1 in ?'], [tl.start('menu') - 0.2, '1 in 3'], [W('menu', 'owner') + 0.1, '1 in 6'], [W('menu', 'picks') + 0.2, '1 in 9'], [W('menu', 'often') + 0.1, '1 in 12'], [W('menu', 'full') + 0.25, '1 in 15'], [W('ratio', 'eighteen') - 0.05, '1 in 18']];
      let cur = steps[0]; steps.forEach(q => { if (t >= q[0]) cur = q; }); val.set(cur[1]); const pop = Math.exp(-(t - cur[0]) * 7); val.sprite.scale.set(3.2 * 1.25 * (1 + 0.2 * pop), 1.25 * (1 + 0.2 * pop), 1);
      let hopY = 0, press = 0; steps.slice(2).forEach(q => { hopY += K.hop(q[0] - 0.42, q[0], t) * 0.85; press = Math.max(press, t >= q[0] ? Math.exp(-(t - q[0]) * 9) : 0); });
      btn.position.y = -2.95 - 0.16 * press; boss2.position.set(-0.1, -2.78 - 0.16 * press + hopY, 0); boss2.scale.setScalar(1.75); boss2.rotation.set(0, -1.15, 0);
      if (beat === 'tease') { const k = smooth(W('tease', 'hidden') - 0.15, W('tease', 'settings') - 0.05, t); boss2.position.set(lerp(3.6, -0.1, k), -2.78 + 1.3 * Math.sin(Math.PI * k), 0); boss2.rotation.y = lerp(-2.6, -1.15, k); val.sprite.scale.multiplyScalar(1 + 0.08 * Math.sin(t * 11)); }
    }
    if (grid.visible) {
      const tG = W('ratio', 'strong') - 0.15, a = W('ratio', 'then') - 0.05, b = W('ratio', 'weak') + 0.1;
      tiles.forEach((m, i) => { const on = i === GOLD ? tG : lerp(a, b, (i > GOLD ? i - 1 : i) / 16), k = clamp01((t - on) / 0.22), e = k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; m.visible = k > 0; m.scale.setScalar(Math.max(1e-3, e) * (i === GOLD ? 1.12 + 0.05 * Math.sin(t * 9) : 1)); m.position.z = i === GOLD ? 0.2 : 0; m.renderOrder = i === GOLD ? 2 : 1; });
      gGlow.k(0.9 * smooth(tG, tG + 0.2, t));
    }

    if (Q.visible) {
      const a = tl.start('profit') - 0.2, f = clamp01((t - a) / (tEnough - a)), met = t >= tEnough, k = smooth(tEnough, tEnough + 0.12, t), lev = -3.75 + 2.6 * f;
      gold.position.y = lev - 1.7; topP.forEach((p, i) => top.set(i, p[0], lev + p[1], p[2], 1, p[3], 0, p[4])); top.done();
      for (let i = 0; i < 34; i++) { const c = (t * 1.5 + i / 34) % 1, y = -0.35 - 5.5 * (c * 0.8) ** 2 * 1.4; if (met || y < lev) coins.hide(i); else coins.set(i, ((i * 7) % 9 - 4) * 0.3 * c, y, 0.25 - (i % 3) * 0.2, 1, t * 9 + i, 0, i); } coins.done();
      goal.color.set(met ? '#3ee07a' : '#ff3b30'); tagGoal.show(met ? 0 : smooth(a + 0.2, a + 0.45, t), 0.55, -0.85, 1.2); tagMet.show(k, 0.7, -0.85, 1.2);
      const lift = 0.55 * smooth(tEnough + 0.2, tEnough + 0.8, t), y = 3.3 + lift, sw = met ? 0 : 0.12 * Math.sin(t * 3.4); qClaw.g.scale.setScalar(1.3); qClaw.g.position.set(sw, y, 0); qClaw.g.rotation.z = -sw * 0.6; qClaw.set(met ? lerp(0.75, 0.05, k) : 0.62 + 0.12 * Math.sin(t * 7)); qCab.between([0, 8, 0], [sw, y + 0.5, 0]); qGlow.k(0.8 * k * (0.85 + 0.15 * Math.sin(t * 18)));
      qDuck.group.position.set(0, 1.25 + lift, 0); qDuck.group.scale.setScalar(1.5); qDuck.group.rotation.set(0, FACE, 0); ctx.shake = met && t < tEnough + 0.2 ? 0.06 : 0;
    }
  };
}
