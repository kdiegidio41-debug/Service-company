// 021 - Movies lied about fire sprinklers. Two sets that swap at the origin:
// B: a three-floor office cut open (the movie version, then the real one), H: one giant sprinkler head cut open.
import {
  THREE, lerp, clamp01, smooth, rng, makeDuck, makeLabel, instanced,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx, K = makeKit(ctx), W = K.word;
  const red = '#d8352a', brass = lib.std({ color: '#e0b04a', roughness: 0.35 }), steel = lib.std({ color: '#c3ccd6', roughness: 0.4 });
  K.studio('#7fc4f2', '#e3f4ff', scene, { z: -24, y: 5 });

  // =============== B: the office building ===============
  const B = K.group(), FH = 3.05, HW = 2.4, HZ = -1.1;
  const walls = ['#f6d7a6', '#bfe5d8', '#d3d5f7'], floors = ['#b58a5e', '#8d9bb0', '#a98fc0'];
  for (let f = 0; f < 3; f++) {
    const y = f * FH;
    K.box(HW * 2, FH - 0.3, 0.12, walls[f], 0, y + (FH - 0.3) / 2, -2.3, B); K.box(HW * 2, 0.06, 2.4, floors[f], 0, y + 0.03, -1.1, B); K.box(HW * 2, 0.14, 0.05, '#ffffff', 0, y + 0.12, -2.22, B);
    K.box(HW * 2 + 0.5, 0.3, 2.6, '#b9b2a4', 0, y - 0.15, -1.1, B); for (const s of [-1, 1]) K.box(0.25, FH, 2.6, '#c9c2b4', s * (HW + 0.125), y + FH / 2 - 0.15, -1.1, B);
    K.box(1.5, 1.1, 0.05, '#9fdcff', f % 2 ? -1.35 : 1.35, y + 1.7, -2.22, B); K.box(0.07, 1.1, 0.07, '#ffffff', f % 2 ? -1.35 : 1.35, y + 1.7, -2.2, B); K.box(1.6, 0.07, 0.07, '#ffffff', f % 2 ? -1.35 : 1.35, y + 1.7, -2.2, B);
    { const p = K.cyl(0.075, 0.075, HW * 2, red, 0, y + FH - 0.42, HZ, B, 14); p.rotation.z = Math.PI / 2; }
  }
  K.box(HW * 2 + 0.9, 0.34, 3.0, '#8d877b', 0, 3 * FH - 0.13, -1.1, B); K.box(1.4, 0.8, 1.2, '#c3ccd6', 1.0, 3 * FH + 0.4, -1.2, B); K.cyl(0.1, 0.1, 3 * FH, red, -HW + 0.18, 1.5 * FH - 0.4, HZ - 0.5, B, 14);
  K.box(60, 0.5, 8, lib.mat.grass, 0, -0.55, -1, B); K.box(60, 5, 4, '#7a5a3c', 0, -3.3, -1.4, B);
  // six heads: [x, floor]
  const heads = [[-1.15, 0], [1.15, 0], [-1.15, 1], [1.15, 1], [-1.15, 2], [1.15, 2]].map(([x, f]) => {
    const y = f * FH + FH - 0.5, g = K.group(x, y, HZ, B); K.cyl(0.07, 0.07, 0.12, brass, 0, 0, 0, g, 12); for (const s of [-1, 1]) K.box(0.022, 0.2, 0.03, brass, s * 0.06, -0.14, 0, g); K.cyl(0.15, 0.15, 0.025, brass, 0, -0.26, 0, g, 16); const bulb = K.cyl(0.028, 0.028, 0.18, K.basic({ color: '#ff2d2d' }), 0, -0.14, 0, g, 10);
    return { x, f, y: y - 0.26, fl: f * FH + 0.06, g, bulb, spray: K.spray({ n: 90, color: '#8fcfff', seed: 7 + x * 3 + f * 5, spread: 1.35, floor: f * FH + 0.06, len: 0.34, w: 0.04, parent: B }), tag: K.tag('shut', { h: 0.42, color: '#7dffa0', parent: B }) };
  });
  const inky = K.spray({ n: 130, color: '#15110d', seed: 3, spread: 0.85, floor: FH + 0.06, len: 0.4, w: 0.06, parent: B }), inkPool = K.cyl(1.0, 1.0, 0.02, '#17120d', -1.15, FH + 0.075, HZ, B, 40);
  const pools = [0, 1, 2].map(f => K.box(HW * 2, 0.1, 2.3, lib.std({ color: '#6fc0ff', transparent: true, opacity: 0.6, roughness: 0.15 }), 0, f * FH + 0.1, -1.1, B));
  // furniture
  K.box(1.5, 0.08, 0.8, '#8a5a34', -1.0, 2 * FH + 0.82, -1.7, B); for (const s of [-1, 1]) K.box(0.08, 0.76, 0.7, '#6f4526', -1.0 + s * 0.68, 2 * FH + 0.42, -1.7, B); K.box(0.62, 0.42, 0.04, '#2b3140', -1.0, 2 * FH + 1.14, -1.75, B); K.box(0.54, 0.34, 0.02, '#8fe0ff', -1.0, 2 * FH + 1.14, -1.72, B);
  K.rbox(1.7, 0.42, 0.75, 0.12, '#e4576b', 1.15, 0.36, -1.75, B); K.rbox(1.7, 0.7, 0.22, 0.1, '#d1455a', 1.15, 0.75, -2.05, B); for (const s of [-1, 1]) K.rbox(0.22, 0.6, 0.75, 0.09, '#d1455a', 1.15 + s * 0.85, 0.45, -1.75, B);
  K.cyl(0.2, 0.15, 0.34, '#e8e2d2', -2.0, 0.23, -1.9, B, 18); for (let i = 0; i < 6; i++) { const l = K.ball(0.16, '#3f9a4a', -2.0 + Math.cos(i) * 0.13, 0.62 + (i % 3) * 0.2, -1.9 + Math.sin(i) * 0.12, B, 12); l.scale.set(0.6, 1.7, 0.6); }
  K.cyl(0.3, 0.24, 0.62, '#6b7684', 1.15, FH + 0.37, HZ, B, 22); K.cyl(0.33, 0.33, 0.05, '#8a95a3', 1.15, FH + 0.68, HZ, B, 22);
  const fire = K.fire(1.15, FH + 0.62, HZ, 0.62, B), fSmoke = K.smoke({ n: 16, color: '#6f7480', opacity: 0.4, seed: 5, parent: B }), steam = K.smoke({ n: 22, color: '#ffffff', opacity: 0.55, seed: 6, parent: B }), fireLight = K.glow('#ff8a2a', 3.4, 1.15, FH + 1.0, -0.8, B);
  // alarm pull station and strobes
  const pull = K.group(0.05, FH + 1.35, -2.18, B); K.rbox(0.62, 0.78, 0.12, 0.05, red, 0, 0, 0, pull); K.plate(0.5, 0.2, 0, 0.23, 0.07, pull, (g, w, h) => { g.fillStyle = red; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 ${h * 0.95}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FIRE', w / 2, h / 2 + 2); }, 320); const handle = K.group(0, 0.02, 0.09, pull); K.box(0.42, 0.12, 0.08, '#ffffff', 0, -0.06, 0, handle); K.box(0.08, 0.2, 0.06, '#ffffff', 0, 0.02, 0, handle);
  const strobes = [0, 1, 2].map(f => { K.rbox(0.3, 0.22, 0.12, 0.04, red, 0.05, f * FH + 2.25, -2.18, B); return K.glow('#ff3b30', 2.4, 0.05, f * FH + 2.25, -1.9, B); });
  const crew = K.ducks(5, { hat: 'none', parent: B, body: '#ffd21f' }), duck = makeDuck(ctx); B.add(duck.group); const eyes = K.group(0, 0, 0, B);
  const noB = K.cross(4.6, 0, FH * 1.45, 1.2, B), tagTwo = K.tag('1 or 2 heads', { h: 0.42, color: '#7dffa0', parent: B }), tagEw = K.tag('ewww', { h: 0.42, color: '#b8e04a', parent: B });
  const stink = [0, 1, 2].map(i => { const p = []; for (let k = 0; k <= 20; k++) p.push([Math.sin(k * 0.75) * 0.07, k * 0.045, 0]); return K.tube(p, 0.025, K.basic({ color: '#9bd13a' }), B, { segs: 40, radial: 6 }); });

  // =============== H: one head, cut open ===============
  const H = K.group();
  K.rect(60, 60, '#2f5d8f', 0, 0, -9, H); K.rect(40, 3.4, '#cfc6b4', 0, 6.1, -8.8, H);
  const pipeBack = K.add(new THREE.CylinderGeometry(1.0, 1.0, 14, 40, 1, true, Math.PI / 2, Math.PI), lib.std({ color: '#9c2219', side: THREE.DoubleSide }), 0, 3.5, 0, H); pipeBack.rotation.set(0, 0, Math.PI / 2); pipeBack.rotation.order = 'XYZ';
  K.box(14, 0.24, 0.3, red, 0, 4.5, 0, H); for (const s of [-1, 1]) K.box(6.4, 0.24, 0.3, red, s * 3.82, 2.5, 0, H);
  const waterMat = lib.std({ color: '#3fa4f0', roughness: 0.2, emissive: '#1c6fc0', emissiveIntensity: 0.45 }), wPipe = K.box(14, 1.8, 0.2, waterMat, 0, 3.5, -0.08, H, false), wCol = K.box(0.86, 1.1, 0.2, waterMat, 0, 2.05, -0.08, H, false);
  for (const s of [-1, 1]) { K.box(0.22, 1.35, 0.7, brass, s * 0.54, 1.98, -0.12, H); K.box(0.42, 0.62, 0.8, '#c8932f', s * 0.86, 1.98, -0.12, H); K.tube([[s * 0.6, 1.4], [s * 1.12, 0.95], [s * 1.2, 0.1], [s * 0.86, -0.85], [s * 0.2, -1.5]], 0.14, brass, H, { segs: 60 }); }
  K.cyl(0.32, 0.26, 0.36, brass, 0, -1.52, 0, H); const defl = K.group(0, -1.86, 0, H); K.cyl(0.95, 0.95, 0.09, brass, 0, 0, 0, defl, 40); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, q = K.box(0.42, 0.09, 0.2, brass, Math.cos(a) * 1.12, 0, Math.sin(a) * 1.12, defl); q.rotation.y = -a; }
  const plug = K.group(0, 1.36, 0, H); K.cyl(0.43, 0.43, 0.2, '#f4d27a', 0, 0, 0, plug); K.cyl(0.2, 0.26, 0.12, '#c8932f', 0, -0.15, 0, plug);
  const bulbG = K.group(0, 0, 0, H), prof = [[0.0, -1.32], [0.1, -1.3], [0.13, -1.12], [0.3, -0.85], [0.33, -0.3], [0.33, 0.5], [0.3, 0.82], [0.13, 1.05], [0.1, 1.18], [0, 1.2]];
  const liquid = lib.std({ color: '#ff2f2f', roughness: 0.15, emissive: '#ff1a1a', emissiveIntensity: 0.35 }); K.lathe(prof.map(p => [p[0] * 0.86, p[1] * 0.98]), liquid, 0, 0, 0, bulbG); K.lathe(prof.map(p => [p[0] * 1.1, p[1]]), lib.std({ color: '#ffd9d9', transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }), 0, 0, 0, bulbG);
  const shine = K.flat([[-0.2, -0.7], [-0.13, -0.75], [-0.13, 0.6], [-0.2, 0.55]], K.basic({ color: '#ffffff', transparent: true, opacity: 0.6, depthTest: false }), 0, 0, 0.36, bulbG); shine.renderOrder = 4; const bub = K.ball(0.13, K.basic({ color: '#ffe9e9' }), 0.02, 0.66, 0.24, bulbG, 16); bub.renderOrder = 3;
  const bGlow = K.glow('#ff5a3a', 3.4, 0, 0, 0.7, H), shards = K.burst({ n: 60, color: '#ff8f8f', size: 0.1, speed: 6, life: 0.9, seed: 12, parent: H }), shards2 = K.burst({ n: 30, color: '#ffffff', size: 0.07, speed: 7, life: 0.8, seed: 13, parent: H });
  const jet = K.cyl(0.38, 0.34, 3.1, lib.std({ color: '#8fd0ff', transparent: true, opacity: 0.85, roughness: 0.15, emissive: '#3a94e0', emissiveIntensity: 0.4 }), 0, -0.2, 0, H), big = K.spray({ n: 260, color: '#a9dcff', seed: 21, spread: 4.4, floor: -7.5, len: 0.7, w: 0.085, parent: H }), skirt = K.add(new THREE.ConeGeometry(2.6, 1.7, 40, 1, true), lib.std({ color: '#bfe6ff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), 0, -2.65, 0, H);
  const push = [0, 1, 2, 3].map(() => K.flat([[-0.16, 0.12], [0.16, 0.12], [0, -0.16]], K.basic({ color: '#ffffff', transparent: true, opacity: 0.9 }), 0, 0, 0.1, H)), crud = instanced(ctx, new THREE.SphereGeometry(1, 8, 6), lib.std({ color: '#0c0906' }), 60); H.add(crud.mesh); const cR = rng(8), cP = Array.from({ length: 60 }, () => [cR() * 14 - 7, 2.75 + cR() * 1.5, 0.05 + cR() * 0.1, 0.03 + cR() * 0.07]);
  const bigFire = K.fire(0, -4.6, 0.4, 2.0, H), hSmoke = K.smoke({ n: 34, color: '#8b919c', opacity: 0.55, seed: 19, parent: H });
  const station = K.group(-2.02, -0.55, 0.3, H); K.rbox(1.35, 1.7, 0.3, 0.1, red, 0, 0, 0, station); K.plate(1.1, 0.42, 0, 0.52, 0.17, station, (g, w, h) => { g.fillStyle = red; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 ${h * 0.95}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FIRE', w / 2, h / 2 + 3); }); const hnd = K.group(0, 0.05, 0.22, station); K.box(0.95, 0.24, 0.14, '#ffffff', 0, -0.1, 0, hnd); K.box(0.16, 0.4, 0.12, '#ffffff', 0, 0.05, 0, hnd); const stGlow = K.glow('#ff3b30', 4.5, -2.02, 0.2, 0.7, H), xAlarm = K.cross(1.9, -2.02, -0.55, 0.9, H), xSmoke = K.cross(1.9, 1.95, -0.55, 0.9, H);
  const temp = makeLabel(ctx, { height: 1.0, color: '#ffe14d' }); H.add(temp.sprite); const tagWater = K.tag('water', { h: 0.72, color: '#9fd9ff', parent: H }), tagBulb = K.tag('glass bulb', { h: 0.72, color: '#ff9d92', parent: H }), tagYears = K.tag('years old', { h: 0.85, color: '#b8e04a', parent: H });

  // =============== timing and camera ===============
  const tPull = W('movie', 'pulls'), tPour = W('movie', 'pours') - 0.12, tReal = W('movie', 'real') - 0.05, tNo = W('movie', 'dont') - 0.05, tHeat = W('smoke', 'only') - 0.05, tSmk = W('smoke', 'smoke') - 0.12, t155 = W('pop', '155') + 0.35, tBreak = W('pop', 'breaks') + 0.05, tOut = W('pop', 'water') - 0.05;
  const tGross = W('hook', 'and') - 0.08;                 // the hook flashes the black water, the end explains it
  const tInk = W('black', 'first') - 0.1, tPipe = W('black', 'because') - 0.08, wide = { pos: [0.5, 5.0, 15.4], look: [0, 4.25, -1.1], fov: 34 };
  ctx.shots([
    { at: 0, offset: 0, ...wide, blend: 0.01, push: 0.05 },
    { at: tGross, offset: 0, pos: [-0.8, 4.5, 5.6], look: [-1.1, 4.2, -1.1], fov: 34, blend: 0.01, push: 0.06 },
    { at: 'movie', pos: [0.9, 4.7, 5.4], look: [0.12, 4.2, -1.9], fov: 34, blend: 0.01, push: 0.08 },
    { at: tPour, offset: 0, ...wide, blend: 0.01, push: 0.05 },
    { at: 'bulb', pos: [0.6, 2.4, 17.4], look: [0, 1.1, 0], fov: 34, blend: 0.01, push: 0.12 },
    { at: 'smoke', pos: [0.4, 1.6, 17.2], look: [0, 0.75, 0], fov: 34, blend: 0.6, push: 0 },
    { at: 'pop', pos: [0.8, 1.4, 13.6], look: [0.1, 0.7, 0], fov: 34, blend: 0.8, push: 0.05 },
    { at: tOut, offset: 0.1, pos: [0.6, 1.4, 18.6], look: [0, 0.0, 0], fov: 34, blend: 0.5, push: 0 },
    { at: 'one', ...wide, blend: 0.01, push: 0.05 },
    { at: 'most', pos: [1.6, 4.9, 7.4], look: [0.75, 4.25, -1.1], fov: 34, blend: 0.7, push: 0.06 },
    { at: 'black', pos: [-0.8, 4.5, 5.6], look: [-1.1, 4.2, -1.1], fov: 34, blend: 0.01, push: 0.06 },
    { at: tPipe, offset: 0, pos: [-0.6, 3.6, 13.8], look: [0, 2.3, 0], fov: 34, blend: 0.01, push: 0.08 },
    { at: 'end', ...wide, blend: 0.01, push: 0 },
  ]);

  return now => {
    const t = now >= tGross && now < tl.start('movie') - 0.2 ? Math.min(tInk + now - tGross, tPipe - 0.05) : now;
    const beat = tl.lines.reduce((b, l) => (t >= l.start - 0.2 ? l.beat : b), 'hook');
    H.visible = ['bulb', 'smoke', 'pop'].includes(beat) || (beat === 'black' && t >= tPipe); B.visible = !H.visible; ctx.shake = 0;

    if (B.visible) {
      const rain = beat === 'hook' || beat === 'end' || (beat === 'movie' && t >= tPour && t < tNo), real = beat === 'one' || beat === 'most', panic = rain, since = beat === 'movie' ? t - tPour : 99, dryAt = tNo;
      heads.forEach((h, i) => {
        const hot = i === 3, on = rain || (real && hot); h.spray.at(t, h.x, h.y - 0.02, HZ, on ? 1 : 0, beat === 'movie' ? since : 99); h.bulb.visible = !on && !(beat === 'black' && i === 2);
        const k = beat === 'one' && !hot ? smooth(W('one', 'rest') - 0.1 + [0, 0.12, 0.24, 0, 0.36, 0.48][i], W('one', 'rest') + 0.1 + [0, 0.12, 0.24, 0, 0.36, 0.48][i], t) : 0; h.tag.show(k, h.x, h.y - 0.42, 0.2);
      });
      pools.forEach((p, f) => { p.visible = rain && (beat !== 'movie' || since > 0.3); p.scale.y = 1 + 0.25 * Math.sin(t * 7 + f); });
      const alarm = (beat === 'movie' && t > tPull && t < tNo) || beat === 'hook' || beat === 'end'; strobes.forEach((s, f) => s.k(alarm ? 0.9 * Math.max(0, Math.sin(t * 11 + f)) : 0)); handle.position.y = 0.02 - 0.2 * (beat === 'movie' ? smooth(tPull, tPull + 0.12, t) : beat === 'hook' || beat === 'end' ? 1 : 0);
      noB.visible = beat === 'movie' && t > tNo; if (noB.visible) noB.scale.setScalar(0.85 + 0.15 * smooth(tNo, tNo + 0.12, t));
      // the fire: only in the real version
      const fk = beat === 'one' ? 1 : beat === 'most' ? 1 - 0.99 * smooth(tl.start('most') + 0.5, W('most', 'control'), t) : 0; fire.at(t, fk); fire.group.scale.x = 0.25 + 0.75 * fk; fireLight.k(0.6 * fk); fSmoke.at(t, 1.15, FH + 1.2, HZ, { on: fk > 0.05 ? fk * 0.8 : 0, rise: 1.2, spread: 0.3, size: 0.26, life: 1.3 }); const st = beat === 'most' ? smooth(W('most', 'takes') - 0.6, W('most', 'takes'), t) : 0; steam.at(t, 1.15, FH + 0.7, HZ + 0.2, { on: st * 0.9, rise: 1.5, spread: 0.55, size: 0.3, life: 1.6 });
      // the crew
      const run = panic ? 1 : 0, P = [[-0.3, 0, -0.7, 0.4], [1.3, 0, -0.6, 2.1], [0.2, 2, -0.7, 1.2], [1.35, 2, -0.8, 3.3], [-1.5, 2, -0.75, 4.4]];
      P.forEach((p, i) => { const a = t * (run ? 3.2 : 0) + p[3], dx = run * 0.42 * Math.sin(a), dir = run ? (Math.cos(a) > 0 ? 0 : Math.PI) : -Math.PI / 2 + 0.5 * Math.sin(p[3]); crew.set(i, p[0] + dx, p[1] * FH + 0.06 + run * 0.2 * Math.abs(Math.sin(t * 13 + p[3])), p[2], 0.92, dir, run * 0.12 * Math.sin(t * 13 + p[3])); }); crew.done();
      const ink = beat === 'black' ? smooth(tInk, tInk + 0.12, t) : 0, dirty = beat === 'black' ? smooth(tInk + 0.1, tInk + 0.9, t) : 0; inky.at(t, -1.15, heads[2].y, HZ, ink, t - tInk); inkPool.visible = dirty > 0.02; inkPool.scale.set(Math.max(0.01, dirty), 1, Math.max(0.01, dirty)); duck.tint('#1c1712', 0.94 * dirty);
      let x = -0.6, y = FH + 0.06, z = -0.95, ry = 0, rz = 0, sc = 1.0;
      if (beat === 'movie' && t < tPour) { x = -0.5; z = -1.75; y += 0.55 * K.hop(tPull - 0.45, tPull + 0.25, t); ry = 0.25; sc = 1.05; } else if (panic) { const a = t * 3.2 + 0.4; x = -0.35 + 0.55 * Math.sin(a); ry = Math.cos(a) > 0 ? 0 : Math.PI; y += 0.22 * Math.abs(Math.sin(t * 13)); } else if (beat === 'one') { x = -0.25; ry = 0; y += 0.12 * Math.abs(Math.sin(t * 8)); } else if (beat === 'most') { x = -0.2; ry = -0.25; y += 0.3 * K.hop(W('most', 'control'), W('most', 'control') + 0.45, t); } else if (beat === 'black') { x = -1.15; z = HZ + 0.02; ry = -1.05; sc = 1.15; rz = 0.05 * Math.sin(t * 22) * dirty; } else { x = -0.6; ry = -1.0; }
      duck.group.position.set(x, y, z); duck.group.rotation.set(0, ry, rz); duck.group.scale.setScalar(sc);
      tagTwo.show(beat === 'most' ? smooth(W('most', 'one') - 0.1, W('most', 'one') + 0.15, t) : 0, 0.72, FH + 1.95, 0.6); tagEw.show(beat === 'black' ? smooth(W('black', 'stinky') - 0.1, W('black', 'stinky') + 0.12, t) : 0, -1.08, FH + 0.1, 0.6);
      stink.forEach((m, i) => { const k = beat === 'black' ? smooth(W('black', 'and', 1) - 0.05, W('black', 'and', 1) + 0.2, t) : 0; m.visible = k > 0.02; m.position.set(-1.62 + i * 0.46 + (i > 0 ? 0.12 * i : 0), FH + 0.75 + 0.18 * ((t * 1.3 + i * 0.33) % 1), HZ + 0.65); m.scale.set(1, Math.max(0.01, k), 1); });
    }

    if (H.visible) {
      const dirty = beat === 'black', open = beat === 'pop' && t >= tBreak, q = t - tBreak;
      waterMat.color.set(dirty ? '#2a2118' : '#3fa4f0'); waterMat.emissive.set(dirty ? '#0d0a06' : '#1c6fc0');
      cP.forEach((p, i) => { if (!dirty) crud.hide(i); else crud.set(i, ((p[0] + t * 0.25 + 7) % 14) - 7, p[1] + 0.05 * Math.sin(t * 2 + i), p[2], p[3]); }); crud.done();
      const heat = beat === 'smoke' ? smooth(tHeat, tHeat + 0.4, t) : beat === 'pop' ? 1 : 0, T = Math.round(lerp(72, 155, smooth(tHeat + 0.1, t155, t))), swell = beat === 'pop' ? smooth(t155, tBreak - 0.1, t) : 0, shake = open ? 0 : 0.03 * swell;
      bulbG.visible = !open; bulbG.position.x = shake * Math.sin(t * 70); bulbG.scale.set(1 + 0.12 * swell, 1, 1 + 0.12 * swell); bub.scale.setScalar(Math.max(0.01, 1 - swell)); liquid.emissiveIntensity = 0.35 + 0.8 * swell; bGlow.k(open ? 0 : 0.2 + 0.6 * swell);
      shards.at(q, 0, 0, 0.2); shards2.at(q, 0, 0.2, 0.3); plug.position.set(open ? 1.6 * q : 0, 1.36 - (open ? 7 * q * q : 0), open ? 1.5 * q : 0); plug.rotation.z = open ? -7 * q : 0; plug.visible = !open || q < 1.2;
      const flow = open ? smooth(0.02, 0.22, q) : 0; jet.visible = flow > 0.01; jet.scale.y = Math.max(0.01, flow); jet.position.y = 1.35 - 1.55 * flow; big.at(t, 0, -1.8, 0, flow > 0.95 ? 1 : 0, q - 0.2); skirt.visible = flow > 0.95; skirt.material.opacity = 0.26 + 0.05 * Math.sin(t * 30); defl.rotation.y = 0.12;
      push.forEach((m, i) => { const k = (t * 1.1 + i / 4) % 1; m.visible = beat === 'bulb' && t > W('bulb', 'holding') - 0.4; m.position.set(0, 3.9 - 2.2 * k, 0.12); m.material.opacity = Math.sin(k * Math.PI); });
      const fk = heat * (open ? 1 - 0.95 * smooth(0.3, 1.5, q) : 1); bigFire.at(t, fk); bigFire.group.scale.x = 0.2 + 0.8 * fk;
      const al = beat === 'smoke' && t < tSmk; station.visible = al; stGlow.k(al ? 0.85 * Math.max(0, Math.sin(t * 13)) : 0); hnd.position.y = 0.05 - 0.4 * smooth(W('smoke', 'alarm') - 0.05, W('smoke', 'alarm') + 0.1, t); xAlarm.visible = al && t > W('smoke', 'cant'); const sk = beat === 'smoke' ? K.fade(tSmk, tSmk + 0.15, tHeat - 0.05, tHeat + 0.25, t) : 0; hSmoke.at(t + 3, 0, -4.6, 0.6, { on: sk, rise: 7.4, spread: 1.5, size: 1.0, life: 2.0 }); xSmoke.visible = beat === 'smoke' && t > W('smoke', 'cant', 1) && t < tHeat;
      temp.set(heat > 0.3 && (!open || q < 0.8) ? `${T}°F` : ''); temp.sprite.position.set(beat === 'pop' ? 1.3 : 1.7, beat === 'pop' ? -1.35 : -1.0, 1.2); const hs = beat === 'pop' ? 0.86 : 1.1; temp.sprite.scale.set(3.2 * hs, hs, 1); ctx.shake = open && q < 0.3 ? 0.1 : 0;
      tagWater.show(beat === 'bulb' ? smooth(W('bulb', 'water') - 0.3, W('bulb', 'water') - 0.05, t) : 0, 1.7, 3.5, 0.6); tagBulb.show(beat === 'bulb' ? smooth(W('bulb', 'glass') - 0.1, W('bulb', 'glass') + 0.15, t) : 0, 0, -1.7, 1.0); tagYears.show(dirty ? smooth(W('black', 'years') - 0.35, W('black', 'years') - 0.1, t) : 0, 0, 3.5, 0.8);
    }
  };
}
