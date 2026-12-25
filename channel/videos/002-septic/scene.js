// 002 - How a septic tank works. Each block below is keyed to a beat in script.json.
import {
  THREE, smooth, lerp, clamp01, rng, easeOutBack, easeOutBounce, mixColor,
  makePipe, makeDuck, makeLabel, instanced, extrude, wallGeometry, shapeOf,
} from '../../engine/engine.js';
import { makeKit } from '../../engine/kit.js';

export function build(ctx) {
  const { scene, tl, lib } = ctx;
  const R = rng(21);
  const D = 5;                                                        // excavation length, into the screen
  const P = [[-2.4, 0], [-2.4, -2.6], [2.4, -2.6], [2.4, 0]];          // the hole the tank goes in
  ctx.buildYard({ profile: P, depth: D, rockTop: -5.3 });
  const nextDoor = scene.children.find(o => o.isGroup && o.position.z === -30);      // the neighbor's house; off when there's a headline over it
  const add = (m, cast = false, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const basic = o => new THREE.MeshBasicMaterial(o);
  const Z = 0.07;
  const GW_TOP = -3.85, GW_BOT = -4.85;                                // groundwater band

  // ---------------- groundwater and the well ----------------
  const gwMat = basic({ color: '#2f8fe8', transparent: true, opacity: 0.62, depthWrite: false });
  add(new THREE.Mesh(new THREE.PlaneGeometry(60, GW_TOP - GW_BOT), gwMat), false, false).position.set(0, (GW_TOP + GW_BOT) / 2, 0.003);
  const gwLine = add(new THREE.Mesh(new THREE.PlaneGeometry(60, 0.04), basic({ color: '#bfe6ff' })), false, false);
  gwLine.position.set(0, GW_TOP, 0.004);
  const WX = 4.6;                                                      // it's gone before the drain field takes its place
  const well = new THREE.Group(); well.position.x = WX; scene.add(well);
  const wellPart = (geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; well.add(m); return m; };
  const stoneMat = lib.std({ color: '#a7a29a', flatShading: true }), postMat = lib.std({ color: '#7a5230' });
  wellPart(new THREE.PlaneGeometry(1.0, 4.8), basic({ color: '#241a12' }), 0, -2.4, 0.03, false);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) wellPart(new THREE.BoxGeometry(0.2 + 0.04 * (i % 2), 0.36, 0.06), stoneMat, s * 0.58, -0.2 - i * 0.4, 0.05, false);
  const wellWaterMat = basic({ color: '#4fb0f0' });
  wellPart(new THREE.PlaneGeometry(1.0, 1.25), wellWaterMat, 0, -4.17, 0.04, false);
  wellPart(new THREE.PlaneGeometry(1.0, 0.05), basic({ color: '#dff4ff' }), 0, -3.55, 0.045, false);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const an = (i + 0.5 * (r % 2)) / 12 * Math.PI * 2; const m = wellPart(new THREE.BoxGeometry(0.36, 0.25, 0.2), stoneMat, 0.68 * Math.cos(an), 0.13 + r * 0.26, -0.85 + 0.68 * Math.sin(an)); m.rotation.y = -an + Math.PI / 2; }
  for (const s of [-1, 1]) wellPart(new THREE.BoxGeometry(0.12, 2.0, 0.12), postMat, s * 0.62, 1.0, -0.85);
  wellPart(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 10), postMat, 0, 1.55, -0.85).rotation.z = Math.PI / 2;
  const wellRoof = wellPart(new THREE.ExtrudeGeometry(shapeOf([[-0.95, 0], [0.95, 0], [0, 0.62]]), { depth: 1.3, bevelEnabled: false }), lib.std({ color: '#8a4a30' }), 0, 1.95, -1.5);
  const rope = wellPart(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6), lib.std({ color: '#d8c79a' }), 0, 1.27, -0.75);
  const bucket = wellPart(new THREE.CylinderGeometry(0.17, 0.13, 0.27, 14), lib.std({ color: '#7d858c', metalness: 0.4 }), 0, 0.9, -0.75);

  // ---------------- the bathroom (a corner of the house) ----------------
  const room = new THREE.Group();
  const tile = lib.std({ color: '#d4e6f0', roughness: 0.5 });
  const floorMat = lib.std({ color: '#ebe4d6', roughness: 0.6 });
  const roomPart = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; room.add(m); return m; };
  roomPart(new THREE.BoxGeometry(2.9, 0.14, 2.7), floorMat, 0, 0.07, -1.35);
  roomPart(new THREE.BoxGeometry(2.9, 2.6, 0.12), tile, 0, 1.3, -2.64);
  roomPart(new THREE.BoxGeometry(0.12, 2.6, 2.7), tile, -1.39, 1.3, -1.35);
  roomPart(new THREE.BoxGeometry(2.9, 0.12, 2.7), lib.std({ color: '#f4f1ea' }), 0, 2.66, -1.35);
  roomPart(new THREE.BoxGeometry(0.12, 2.6, 2.7), tile, 1.39, 1.3, -1.35);
  const roofTex = lib.tex.shingles.clone(); roofTex.repeat.set(1.6, 1.4); roofTex.needsUpdate = true;
  roomPart(new THREE.ExtrudeGeometry(shapeOf([[-1.85, 0], [1.85, 0], [0, 1.15]]), { depth: 3.0, bevelEnabled: false }), lib.std({ map: roofTex }), 0, 2.72, -2.85);
  roomPart(new THREE.BoxGeometry(0.9, 0.8, 0.04), lib.mat.trim, 0.2, 1.7, -2.57);
  roomPart(new THREE.BoxGeometry(0.76, 0.66, 0.05), lib.mat.window, 0.2, 1.7, -2.55);
  const white = lib.std({ color: '#fbfbfb', roughness: 0.25 });
  const toilet = new THREE.Group();
  const tPart = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; toilet.add(m); return m; };
  tPart(new THREE.CylinderGeometry(0.17, 0.23, 0.42, 20), white, 0.05, 0.35, 0);
  const bowl = tPart(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white, 0.12, 0.66, 0);
  bowl.scale.set(1.3, 0.8, 1); bowl.material = white.clone(); bowl.material.side = THREE.DoubleSide;
  tPart(new THREE.TorusGeometry(0.3, 0.045, 10, 28), white, 0.12, 0.67, 0).rotation.x = Math.PI / 2;
  toilet.children[toilet.children.length - 1].scale.set(1.3, 1, 1);
  tPart(new THREE.BoxGeometry(0.24, 0.55, 0.58), white, -0.32, 0.98, 0);
  tPart(new THREE.BoxGeometry(0.28, 0.05, 0.62), white, -0.32, 1.28, 0);
  const handle = tPart(new THREE.BoxGeometry(0.14, 0.035, 0.035), lib.std({ color: '#c0c4c8', metalness: 0.7, roughness: 0.3 }), -0.18, 1.16, 0.27);
  const swirlTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#5ab8ee'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 9;
    for (let a = 0; a < 3; a++) { g.beginPath(); for (let k = 0; k < 120; k++) { const t = k / 120, r = 120 * t, th = a * 2.09 + t * 7; g[k ? 'lineTo' : 'moveTo'](128 + r * Math.cos(th), 128 + r * Math.sin(th)); } g.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  const bowlWaterMat = new THREE.MeshStandardMaterial({ map: swirlTex, roughness: 0.1 });
  const bowlWater = tPart(new THREE.CircleGeometry(0.26, 28), bowlWaterMat, 0.12, 0.55, 0);
  bowlWater.rotation.x = -Math.PI / 2; bowlWater.scale.set(1.3, 1, 1);
  toilet.position.set(-0.05, 0, -1.3); room.add(toilet);
  const puddleMat = basic({ color: '#6e5432', transparent: true, opacity: 0.9 });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 32), puddleMat);
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(0.2, 0.15, -1.2); room.add(puddle);
  const RX = -5.8;
  room.position.set(RX, 0, 0); scene.add(room);
  const TOILET_X = RX + 0.07;

  // ---------------- house drain, the pit, and the plume ----------------
  const sewer = makePipe(ctx, [[TOILET_X, 0.0, Z], [TOILET_X, -0.75, Z], [-2.3, -1.05, Z]], { r: 0.13, color: '#ffffff', opacity: 0.3, dots: 30, dotColor: '#4a2c10' });
  const pourI = instanced(ctx, new THREE.SphereGeometry(0.075, 8, 6), basic({ color: '#5a4a1c' }), 34);
  const spI = instanced(ctx, new THREE.SphereGeometry(0.042, 8, 6), basic({ color: '#6cc9ff' }), 26);
  const sp = Array.from({ length: 26 }, (_, i) => ({ ph: i / 26, a: R() * 6.28, v: 0.7 + R() * 0.6 }));
  const pour = Array.from({ length: 34 }, (_, i) => ({ ph: i / 34, y: (R() - 0.5) * 0.1, z: (R() - 0.5) * 0.12 }));
  const digPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.02);
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 100);      // once the tank is in, backfill only sits above it
  const earth = add(new THREE.Mesh(extrude(P, D - 0.02), lib.soil({ side: THREE.DoubleSide, clippingPlanes: [digPlane, floorPlane] })));
  earth.position.z = -D + 0.01;
  const earthTop = add(new THREE.Mesh(new THREE.PlaneGeometry(4.8, D - 0.02), lib.soil({ color: '#e0b48c' })));
  earthTop.rotation.x = -Math.PI / 2; earthTop.position.z = -D / 2;
  const fill = [-2.31, 2.31].map(x => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1), lib.soil()), false, true); m.position.set(x, -1.6, 0.002); return m; });
  const newLawn = add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf([[-2.4, 0], [2.4, 0], [2.4, D], [-2.4, D]])), lib.mat.grass), false, true);
  newLawn.rotation.x = -Math.PI / 2; newLawn.position.y = 0.022;
  const sewage = add(new THREE.Mesh(new THREE.BoxGeometry(4.78, 1, D - 0.1), lib.std({ color: '#6a5b25', roughness: 0.15 })), false, false);
  sewage.position.z = -D / 2;
  const stainPath = [[0, -2.0], [0.4, -2.8], [1.0, -3.5], [1.9, -4.0], [3.2, -4.2], [4.6, -4.25]];
  const along = u => { const seg = u * (stainPath.length - 1), i = Math.min(stainPath.length - 2, Math.floor(seg)), f = seg - i; return [lerp(stainPath[i][0], stainPath[i + 1][0], f), lerp(stainPath[i][1], stainPath[i + 1][1], f)]; };
  const plumeI = instanced(ctx, new THREE.CircleGeometry(1, 20), basic({ color: '#2e1f08', transparent: true, opacity: 0.58, depthWrite: false }), 44);
  const plume = Array.from({ length: 44 }, (_, i) => { const u = i / 43, [x, y] = along(u); return { u, x: x + (R() - 0.5) * 0.7, y: y + (R() - 0.5) * 0.5, r: 0.36 + R() * 0.38 }; });

  // ---------------- the tank ----------------
  const tank = new THREE.Group();
  const conc = lib.std({ map: lib.tex.concrete, roughness: 0.85 });
  const slab = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), conc); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; tank.add(m); return m; };
  const TL = 4.62, TZ = 0.02 - TL / 2;
  slab(4.4, 0.15, TL, 0, -0.775, TZ); slab(4.4, 0.15, TL, 0, -2.425, TZ);
  slab(0.15, 1.5, TL, -2.125, -1.6, TZ); slab(0.15, 1.5, TL, 2.125, -1.6, TZ);
  slab(4.1, 1.5, 0.15, 0, -1.6, 0.02 - TL + 0.075);
  const IN_X0 = -2.05, IN_X1 = 2.05, IN_Y0 = -2.35, IN_Y1 = -0.85, IN_D = TL - 0.17;
  const layer = (color, opacity = 1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(IN_X1 - IN_X0, 1, IN_D), new THREE.MeshStandardMaterial({ color, roughness: 0.4, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
    m.position.z = 0.01 - IN_D / 2; tank.add(m); return m;
  };
  const sludge = layer('#4e3418'), liquid = layer('#7a6a45', 0.85), scum = layer('#c9b25c');
  const setLayer = (m, y0, y1) => { const h = Math.max(0.001, y1 - y0); m.visible = y1 - y0 > 0.004; m.scale.y = h; m.position.y = (y0 + y1) / 2; };
  const inletTee = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 12), lib.std({ color: '#d3d8dd' }));
  inletTee.position.set(-1.88, -1.25, Z - 0.02); tank.add(inletTee);
  const baffle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.85, IN_D - 0.1), lib.std({ color: '#9aa0a6' }));
  baffle.position.set(1.72, -1.28, 0.01 - IN_D / 2); tank.add(baffle);
  const lids = [-1.3, 1.3].map(x => add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 24), lib.std({ color: '#2f7d3a', roughness: 0.6 })), true, true));
  lids.forEach((m, i) => m.position.set(i ? 1.3 : -1.3, 0.03, -1.7));
  scene.add(tank);
  const mixI = instanced(ctx, new THREE.DodecahedronGeometry(0.06, 0), lib.std({ color: '#5a3c1c' }), 30);
  const fatI = instanced(ctx, new THREE.SphereGeometry(0.05, 8, 6), lib.std({ color: '#e7cf6a', roughness: 0.3 }), 26);
  const mix = Array.from({ length: 30 }, () => ({ x: -1.8 + R() * 3.6, y: -2.1 + R() * 0.8, z: -0.08 - R() * 0.3, ph: R() * 6.28, f: R() * 0.6 }));
  const fat = Array.from({ length: 26 }, () => ({ x: -1.8 + R() * 3.4, y: -2.1 + R() * 0.8, z: -0.08 - R() * 0.3, ph: R() * 6.28, f: R() * 0.6 }));
  const bugI = instanced(ctx, new THREE.CapsuleGeometry(0.035, 0.07, 4, 8), basic({ color: '#ffffff' }), 24);
  for (let i = 0; i < 24; i++) bugI.mesh.setColorAt(i, new THREE.Color(i % 2 ? '#b863ff' : '#5fe07a'));
  const bugs = Array.from({ length: 24 }, () => ({ x: -1.9 + R() * 3.8, z: -0.06 - R() * 0.12, ph: R() * 6.28 }));
  const dayLabel = makeLabel(ctx, { height: 1.15 });
  const ask = makeLabel(ctx, { height: 1.0, color: '#ffd23f' }); ask.set('?'); ask.sprite.position.set(TOILET_X - 0.72, 1.75, -1.0);
  const tags = ['SCUM', 'LIQUID', 'SLUDGE'].map(text => { const l = makeLabel(ctx, { height: 0.42 }); l.set(text); l.sprite.visible = false; return l; });

  // ---------------- outlet, distribution box, drain field ----------------
  const outlet = makePipe(ctx, [[1.94, -1.62, Z], [1.94, -1.3, Z], [3.3, -1.3, Z]], { r: 0.11, color: '#ffffff', opacity: 0.32, dots: 10, dotColor: '#3f6f7c' });
  const dbox = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.6), conc), true, true);
  dbox.position.set(3.55, -1.3, -0.26);
  const gravelTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 520; i++) { g.fillStyle = `hsl(30, ${5 + R() * 10}%, ${40 + R() * 35}%)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 7, 3 + R() * 5, R() * 3, 0, 7); g.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(4, 1); return tx;
  })();
  const gravel = add(new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.8, 0.3), lib.std({ map: gravelTex })), false, true);
  gravel.position.set(5.95, -1.35, -0.13);
  const header = makePipe(ctx, [[3.8, -1.3, Z], [8.1, -1.3, Z]], { r: 0.11, color: '#ffffff', opacity: 0.5, dots: 18, dotColor: '#3f6f7c' });
  const holeI = instanced(ctx, new THREE.CircleGeometry(0.042, 12), basic({ color: '#1d1d1d' }), 16);
  for (let i = 0; i < 16; i++) holeI.set(i, 4.0 + i * 0.26, -1.35, Z + 0.113);
  holeI.done();
  const dropI = instanced(ctx, new THREE.SphereGeometry(0.07, 10, 8), basic({ color: '#a8935a' }), 40);
  const cleanI = instanced(ctx, new THREE.SphereGeometry(0.07, 10, 8), basic({ color: '#7fdcff' }), 40);
  const germI = instanced(ctx, new THREE.IcosahedronGeometry(0.095, 0), basic({ color: '#ff3d6e' }), 22);
  const drips = Array.from({ length: 40 }, () => ({ x: 4.0 + R() * 4.0, ph: R(), sway: (R() - 0.5) * 0.4 }));
  const germs = Array.from({ length: 22 }, () => ({ x: 4.0 + R() * 4.0, y: -1.85 - R() * 0.45, f: R() * 0.6 }));

  // ---------------- the greener grass ----------------
  const lushMat = lib.std({ color: '#62b53a' });
  const lush = add(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.6), lushMat), false, true);
  lush.rotation.x = -Math.PI / 2; lush.position.set(5.95, 0.012, -2.6);
  const tuftI = instanced(ctx, new THREE.ConeGeometry(0.07, 0.32, 5), lib.std({ color: '#2fb844', flatShading: true }), 70);
  tuftI.mesh.castShadow = true;
  const tufts = Array.from({ length: 70 }, () => ({ x: 3.9 + R() * 4.1, z: -0.4 - R() * 4.3, s: 0.7 + R() * 0.8, f: R() * 0.6 }));
  const stinkI = instanced(ctx, new THREE.TorusGeometry(0.12, 0.028, 6, 14, Math.PI), basic({ color: '#9fb83a', transparent: true, opacity: 0.85 }), 24);
  const sign = new THREE.Group(); sign.position.set(7.62, 0, -1.2); scene.add(sign);
  const signPart = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; sign.add(m); return m; };
  signPart(new THREE.BoxGeometry(0.09, 1.2, 0.06), lib.std({ color: '#8d959c' }), 0, 0.6, -0.04);
  signPart(new THREE.ExtrudeGeometry(shapeOf([[-0.62, 0], [0.62, 0], [0, 1.08]]), { depth: 0.05, bevelEnabled: false }), basic({ color: '#141414' }), 0, 0.95, 0);
  signPart(new THREE.ExtrudeGeometry(shapeOf([[-0.5, 0], [0.5, 0], [0, 0.87]]), { depth: 0.05, bevelEnabled: false }), basic({ color: '#ffd21f' }), 0, 1.02, 0.01);
  signPart(new THREE.ExtrudeGeometry(shapeOf([[-0.045, 0], [0.045, 0], [0.075, 0.34], [-0.075, 0.34]]), { depth: 0.02, bevelEnabled: false }), basic({ color: '#141414' }), 0, 1.27, 0.05);
  signPart(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), basic({ color: '#141414' }), 0, 1.17, 0.065).rotation.x = Math.PI / 2;

  // ---------------- the pump truck ----------------
  const truck = new THREE.Group();
  const tp = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; truck.add(m); return m; };
  tp(new THREE.BoxGeometry(3.4, 0.3, 1.2), lib.std({ color: '#3a3d42' }), 0.2, 0.55, 0);
  tp(new THREE.BoxGeometry(1.0, 1.02, 1.2), lib.std({ color: '#f1ede4' }), -1.05, 1.212, 0);      // ends just above the frame: overlapping front faces flicker
  tp(new THREE.BoxGeometry(0.04, 0.42, 1.0), lib.mat.window, -1.56, 1.38, 0);
  tp(new THREE.BoxGeometry(1.02, 0.12, 1.22), lib.std({ color: '#d1452c' }), -1.05, 0.88, 0);
  const tankBody = tp(new THREE.CylinderGeometry(0.58, 0.58, 2.2, 24), lib.std({ color: '#c9ced4', metalness: 0.5, roughness: 0.35 }), 0.75, 1.28, 0);
  tankBody.rotation.z = Math.PI / 2;
  for (const [x, z] of [[-1.0, 0.62], [-1.0, -0.62], [1.2, 0.62], [1.2, -0.62]]) {
    const w = tp(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16), lib.std({ color: '#151515' }), x, 0.3, z);
    w.rotation.x = Math.PI / 2;
  }
  scene.add(truck);
  const hose = makePipe(ctx, [[1.3, 0.08, -1.7], [1.5, 0.5, -1.9], [2.3, 0.72, -2.2], [3.4, 0.95, -2.35]], { r: 0.06, color: '#1c1c1c', opacity: 1, dots: 10, dotColor: '#6b4a2b' });

  // ---------------- the duck ----------------
  const duck = makeDuck(ctx);
  const shades = new THREE.Group();
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.12), basic({ color: '#0d0d0d' })); g.position.set(0.405, 0.77, 0.1 * s); shades.add(g); }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.1), basic({ color: '#0d0d0d' })); bridge.position.set(0.41, 0.79, 0); shades.add(bridge);
  duck.group.add(shades);

  // soggy ground over a failing drain field
  const bogMat = basic({ color: '#46521f', transparent: true, opacity: 0.85 });
  const bog = add(new THREE.Mesh(new THREE.CircleGeometry(1, 40), bogMat), false, false); bog.rotation.x = -Math.PI / 2; bog.position.set(6.1, 0.03, -1.3);
  const bogI = instanced(ctx, new THREE.SphereGeometry(0.07, 10, 8), basic({ color: '#7d8a3c' }), 12);

  // ---------------- camera ----------------
  const W = makeKit(ctx).word, NEXT = W('end', 'Next') - 0.12;
  const TANK = { pos: [0, 1.9, 13.6], look: [0, -0.62, -0.6] };        // the tank sits under the caption, not behind it
  const HOUSE = { pos: [-4.95, 3.0, 14.6], look: [-5.1, 1.4, -0.8] };
  ctx.shots([
    { at: 0, offset: 0, ...HOUSE, push: 0.06 },
    { at: tl.at('hook', 0.36), offset: 0, pos: [-4.25, 2.4, 14.6], look: [-4.4, 0.95, -0.8], blend: 1.1 },
    { at: 'pit', pos: [-0.5, 3.4, 15.6], look: [-0.3, -0.35, -1.2] },
    { at: 'poison', pos: [1.6, 3.0, 24.5], look: [1.65, -0.9, -1], blend: 0.8 },
    { at: 'tank', offset: 0, pos: [0, 4.4, 17], look: [0, -0.6, -1.5], blend: 0.01 },
    { at: 'still', offset: 0, ...TANK, blend: 0.01 },
    { at: 'full', pos: [-2.65, 3.4, 30], look: [-2.65, 0.6, -1.2] },
    { at: 'outlet', pos: [1.75, 1.9, 12.6], look: [1.85, -0.55, -0.5] },
    { at: 'field', pos: [5.7, 2.6, 15.6], look: [5.75, -0.35, -1.0] },
    { at: 'soil', pos: [5.8, 1.0, 13.6], look: [5.85, -0.95, -0.5] },
    { at: 'greener', pos: [6.0, 4.4, 13.5], look: [6.0, 1.2, -1.6] },
    { at: 'never', ...TANK },
    { at: 'pumpout', pos: [2.2, 4.6, 23], look: [2.1, 0.5, -2.0] },
    { at: 'end', offset: 0, pos: [-2.65, 4.4, 30], look: [-2.65, 2.2, -1.2], blend: 0.01, push: 0.06 },
    { at: NEXT, offset: 0, pos: [-5.1, 3.2, 14.0], look: [-5.25, 2.15, -0.8], blend: 0.01, push: 0.06 },
  ]);

  return t => {
    nextDoor.visible = false;      // off for the whole video: switching it inside a shot makes a house blink in the background
    well.visible = !tl.on('tank');
    // ---- hook: the flush
    handle.rotation.z = -0.5 * (1 - tl.p('hook', 0.12, 0.2));
    const flush = 1 - tl.p('hook', 0.4, 0.5) * (1 - tl.p('full', 0, 0.05)) - tl.p('outlet', 0, 0.05) * (1 - tl.p('end', 0, 0.05));
    bowlWater.rotation.z = -t * 14 * flush;
    const sewerOn = Math.max(0.999 * (t < tl.at('tank', 0.05)), tl.p('still', 0, 0.1) * (1 - tl.p('outlet', 0.3, 0.5)), tl.p('end', 0, 0.05));
    sewer.grow(1);
    sewer.flow(t, clamp01(sewerOn), 1.4);

    // ---- toilet backs up when the tank is full
    const backup = tl.p('full', 0.45, 0.85) * (1 - tl.p('outlet', 0.25, 0.5));
    bowlWaterMat.color.copy(mixColor('#ffffff', '#8a6a3a', backup));
    bowlWater.position.y = 0.55 + 0.1 * backup;
    puddle.visible = backup > 0.6;
    puddle.scale.setScalar(Math.max(0.001, (backup - 0.6) / 0.4 * 0.75));
    sewer.mat.color.copy(mixColor('#ffffff', '#6b4a1c', tl.p('full', 0.3, 0.7) * (1 - tl.p('outlet', 0.25, 0.5))));

    // ---- the pit, then the tank's excavation and backfill
    let dig = 0.02;
    if (tl.on('pit') && !tl.on('tank')) dig = lerp(0.02, -1.85, tl.p('pit', 0, 0.35));
    if (tl.on('tank')) {
      const back = tl.p('tank', 0.62, 0.95);
      dig = back > 0 ? lerp(-2.62, 0.02, back) : -2.62;
    }
    digPlane.constant = dig;
    const landed = tl.on('tank') && tl.p('tank', 0.6, 0.61) > 0;
    floorPlane.constant = landed ? 0.7 : 100;
    earth.visible = dig > -2.6;
    earthTop.visible = dig > -2.6 && (!landed || dig > -0.72);
    earthTop.position.y = dig - 0.002;
    const sewageLv = tl.on('tank') ? -2.6 : lerp(-2.6, -1.4, tl.p('pit', 0.4, 1));
    const showSewage = tl.on('pit') && sewageLv > -2.58;
    sewage.visible = showSewage;
    sewage.material.transparent = true; sewage.material.opacity = 0.92 * clamp01((sewageLv + 1.85) / 0.2);
    if (showSewage) { const lo = Math.max(-2.6, dig - 0.01); sewage.scale.y = Math.max(0.001, sewageLv - lo); sewage.position.y = (sewageLv + lo) / 2; }
    const spread = tl.lin('poison', 0.02, 0.66), fade = tl.on('tank') ? 0 : 1;
    plume.forEach((s, i) => {
      const k = clamp01((spread - s.u * 0.9) / 0.12) * fade;
      if (!tl.on('poison') || k < 0.01) return plumeI.hide(i);
      plumeI.set(i, s.x, s.y, 0.006, s.r * k, 0, 0, 0, s.r * k * 0.75);
    });
    plumeI.done();
    wellWaterMat.color.copy(mixColor('#4fb0f0', '#5d4422', tl.p('poison', 0.62, 0.8) * fade));

    // ---- the tank goes in
    const lower = tl.p('tank', 0.04, 0.62);
    tank.visible = tl.on('tank');
    tank.position.y = (1 - lower) * 3.6;
    lids.forEach(m => { m.visible = tl.p('tank', 0.9, 1) > 0; });
    fill.forEach(m => { const h = landed ? clamp01((dig + 2.6) / 1.9) * 1.9 : 0; m.visible = h > 0.02; m.scale.y = h; m.position.y = -2.6 + h / 2; });
    newLawn.visible = tl.on('still');
    if (tl.on('still')) earthTop.visible = false;

    // ---- what happens inside the tank
    let liqTop = IN_Y0;
    liqTop = lerp(liqTop, -1.35, tl.p('still', 0.0, 0.75));
    liqTop = lerp(liqTop, -0.88, tl.p('full', 0.15, 0.6));
    liqTop = lerp(liqTop, -1.35, tl.p('outlet', 0.35, 0.65));
    if (tl.on('pumpout')) liqTop = lerp(-1.35, IN_Y0 + 0.04, tl.p('pumpout', 0.45, 0.95));
    if (tl.on('end')) liqTop = -1.35;
    let sl = 0.42 * tl.p('sludge', 0.1, 0.9);
    sl = lerp(sl, 0.31, tl.p('bacteria', 0.2, 1));
    sl = lerp(sl, 0.62, tl.p('never', 0.1, 0.9));
    sl = lerp(sl, 0.03, tl.p('pumpout', 0.45, 0.95));
    let sc = 0.16 * tl.p('scum', 0.1, 0.9);
    sc = lerp(sc, 0, tl.p('pumpout', 0.45, 0.9));
    if (tl.on('end')) { sl = 0.3; sc = 0.12; }
    const sTop = IN_Y0 + sl;
    // a thin layer is see-through, so a new one fades in instead of recoloring the tank in one frame
    scum.material.transparent = sludge.material.transparent = true; scum.material.opacity = clamp01(sc / 0.09); sludge.material.opacity = clamp01(sl / 0.12);
    setLayer(sludge, IN_Y0, Math.min(sTop, liqTop));
    setLayer(liquid, Math.min(sTop, liqTop), liqTop - Math.min(sc, liqTop - sTop));
    setLayer(scum, liqTop - Math.min(sc, Math.max(0, liqTop - sTop)), liqTop);
    const pouring = tl.on('pit') && !tl.on('tank') ? tl.p('pit', 0.18, 0.3) : 0;
    const spray = Math.max(1 - tl.p('hook', 0.3, 0.38), tl.on('end') ? clamp01((t - NEXT) / 0.05) * (1 - clamp01((t - NEXT - 0.9) / 0.3)) : 0);
    sp.forEach((q, i) => {
      const u = (t * 1.5 + q.ph) % 1, r = 0.26 + 0.42 * u * q.v;
      if (spray < 0.01) return spI.hide(i);
      spI.set(i, TOILET_X + 0.12 + r * Math.cos(q.a), 0.74 + 1.9 * q.v * u * (1 - u) - 0.25 * u, -1.3 + r * Math.sin(q.a), spray * (1 - 0.5 * u));
    });
    spI.done();
    const inflow = tl.on('still') ? tl.p('still', 0, 0.06) * (1 - tl.p('sludge', 0, 0.1)) : 0;
    pour.forEach((q, i) => {
      if (inflow > 0.01) { const u = (t * 1.6 + q.ph) % 1, y = -1.5 - 0.85 * u; if (y < liqTop) pourI.hide(i); else pourI.set(i, -1.88 + q.y, y, Z + q.z, inflow * 0.9); return; }
      const u = (t * 1.3 + q.ph) % 1, x = -2.28 + 0.75 * u, y = -1.05 - 2.4 * u * u + q.y;
      if (pouring < 0.01 || y < Math.max(sewageLv, dig) - 0.05) return pourI.hide(i);
      pourI.set(i, x, y, Z + q.z, pouring);
    });
    pourI.done();
    const clearK = tl.p('middle', 0.05, 0.7) * (1 - 0.6 * tl.p('full', 0.2, 0.6) * (1 - tl.p('outlet', 0.4, 0.8)));
    liquid.material.color.copy(mixColor('#7a6a45', '#9db3a4', clearK));
    liquid.material.opacity = lerp(0.88, 0.7, clearK) * clamp01((liqTop - IN_Y0) / 0.15);
    const mixing = tl.on('still');
    mix.forEach((m, i) => {
      const sink = tl.p('sludge', m.f * 0.5, m.f * 0.5 + 0.45);
      if (!mixing || sink >= 1 || liqTop < IN_Y0 + 0.2) return mixI.hide(i);
      const y = Math.min(liqTop - 0.08, lerp(m.y + 0.08 * Math.sin(t * 1.7 + m.ph), IN_Y0 + 0.05, sink));
      mixI.set(i, m.x + 0.1 * Math.sin(t + m.ph), y, m.z, 1, t + m.ph, t * 0.6, 0);
    });
    mixI.done();
    fat.forEach((m, i) => {
      const rise = tl.p('scum', m.f * 0.5, m.f * 0.5 + 0.45);
      if (!mixing || rise >= 1 || liqTop < IN_Y0 + 0.2) return fatI.hide(i);
      const y = Math.min(liqTop - 0.05, lerp(m.y + 0.08 * Math.sin(t * 1.3 + m.ph), liqTop - 0.05, rise));
      fatI.set(i, m.x + 0.1 * Math.sin(t * 0.8 + m.ph), y, m.z, 1);
    });
    fatI.done();
    const bugK = tl.p('bacteria', 0, 0.2) * (1 - tl.p('full', 0, 0.3));
    bugs.forEach((b, i) => {
      if (bugK < 0.01) return bugI.hide(i);
      bugI.set(i, b.x + 0.12 * Math.sin(t * 3 + b.ph), sTop + 0.05 + 0.04 * Math.sin(t * 5 + b.ph), b.z, bugK, 0, 0, Math.sin(t * 4 + b.ph) * 0.8 + 1.57);
    });
    bugI.done();
    const fullK = tl.lin('full', 0.1, 0.75);
    dayLabel.set(tl.on('full') && !tl.on('outlet') && fullK > 0 ? `DAY ${Math.min(5, 1 + Math.floor(fullK * 5))}` : '');
    dayLabel.sprite.position.set(0, 0.95, 0.3);

    [[W('scum', 'scum'), liqTop + 0.12, -1.2], [tl.at('middle', 0.3), (sTop + liqTop - sc) / 2, 0.1], [W('sludge', 'sludge'), IN_Y0 + sl / 2, 0.1]].forEach(([t0, y, z], i) => {
      const on = t > t0 - 0.12 && (t < tl.start('full') - 0.2 || (i === 2 && tl.on('never') && t < tl.start('pumpout') - 0.2)), k = easeOutBack(clamp01((t - t0 + 0.12) / 0.25));
      tags[i].sprite.visible = on; tags[i].sprite.position.set(1.2, y, z); tags[i].sprite.scale.set(0.42 * 3.2 * k + 0.001, 0.42 * k + 0.001, 1);
    });

    const askK = easeOutBack(clamp01((t - W('end', 'hiding') + 0.1) / 0.3)); ask.sprite.visible = tl.on('end') && askK > 0; ask.sprite.scale.set(3.2 * Math.max(0.001, askK), Math.max(0.001, askK), 1);

    // ---- outlet and baffle
    const bK = clamp01(tl.lin('outlet', 0.08, 0.3));
    baffle.visible = bK > 0;
    baffle.position.y = -1.28 + (1 - easeOutBounce(bK)) * 1.6;
    outlet.grow(tl.p('outlet', 0.3, 0.55));
    const fieldFlow = tl.p('outlet', 0.55, 0.7);
    outlet.flow(t, fieldFlow, 0.9);
    const dK = easeOutBack(tl.lin('field', 0, 0.15));
    dbox.visible = dK > 0; dbox.scale.setScalar(Math.max(0.001, dK));
    const gK = tl.p('field', 0.1, 0.35);
    gravel.visible = gK > 0; gravel.scale.set(1, Math.max(0.001, gK), 1);
    header.grow(tl.p('field', 0.25, 0.6));
    header.flow(t, tl.p('field', 0.55, 0.7), 0.9);
    holeI.mesh.visible = tl.p('field', 0.55, 0.6) > 0;

    // ---- trickle down through the soil; germs get caught
    const trickle = tl.p('field', 0.7, 0.9);
    drips.forEach((d, i) => {
      const q = (t * 0.42 + d.ph) % 1, x = d.x + d.sway * q, up = tl.on('greener') && tl.lin('greener', 0.12, 0.45) > i / 40, y = up ? lerp(-1.2, 0.05, q) : lerp(-1.4, GW_TOP - 0.05, q);
      if (trickle < 0.01) { dropI.hide(i); cleanI.hide(i); return; }
      if (y > -2.15) { dropI.set(i, x, y, 0.05, trickle); cleanI.hide(i); } else { cleanI.set(i, x, y, 0.05, trickle); dropI.hide(i); }
    });
    dropI.done(); cleanI.done();
    germs.forEach((g, i) => {
      const k = tl.p('soil', 0.1 + g.f * 0.5, 0.25 + g.f * 0.5);
      if (k <= 0) return germI.hide(i);
      germI.set(i, g.x, lerp(-1.45, g.y, k), 0.06, 1 - 0.4 * tl.p('soil', 0.85, 1), t * 2, t, 0);
    });
    germI.done();
    gwMat.opacity = 0.62 + 0.12 * Math.sin(t * 2) * tl.p('soil', 0.3, 0.6);

    // ---- greener grass
    const lushK = tl.p('greener', 0.05, 0.6);
    lush.visible = lushK > 0.001;
    lushMat.color.copy(mixColor('#62b53a', '#36d94b', lushK));
    tufts.forEach((f, i) => {
      const k = easeOutBack(clamp01((tl.lin('greener', 0.05, 0.7) - f.f * 0.6) / 0.4));
      if (k <= 0) return tuftI.hide(i);
      tuftI.set(i, f.x, 0.16 * f.s * k, f.z, f.s * k, 0, i, 0);
    });
    tuftI.done();
    const smell = tl.p('greener', 0.4, 0.6) * (1 - tl.p('never', 0, 0.2));
    for (let i = 0; i < 24; i++) {
      const q = (t * 0.45 + i / 24) % 1, col = i % 4, x = 4.9 + col * 0.75;
      if (smell < 0.01) { stinkI.hide(i); continue; }
      stinkI.set(i, x + 0.08 * (Math.floor(i / 4) % 2 ? 1 : -1), 0.25 + 1.6 * q, -1.9 - 0.3 * col, smell * Math.sin(Math.PI * q) * 1.3, 0, 0, Math.floor(i / 4) % 2 ? -Math.PI / 2 : Math.PI / 2);
    }
    stinkI.done();
    const warn = easeOutBack(clamp01((t - W('greener', 'warning') + 0.18) / 0.3));
    sign.visible = tl.on('greener') && !tl.on('pumpout') && warn > 0; sign.scale.setScalar(Math.max(0.001, warn));

    // ---- pump-out truck
    const arrive = tl.p('pumpout', 0, 0.32);
    truck.visible = tl.on('pumpout') && !tl.on('end');
    truck.position.set(lerp(15, 3.75, arrive), 0, -2.6);
    hose.grow(tl.on('end') ? 0 : tl.p('pumpout', 0.3, 0.45));
    hose.flow(t, tl.on('end') ? 0 : tl.p('pumpout', 0.45, 0.55) * (1 - tl.p('pumpout', 0.95, 1)), 1.2);

    // ---- the duck: already going round in the first frame, rides the pipe, lands in the pit, floats in the tank,
    //      comes back up when the tank is full, then sunbathes on the drain field until the ground turns to soup
    const dk = duck.group, put = (x, y, z, k, rx = 0, ry = 0, rz = 0) => { dk.visible = k > 0.01; dk.scale.setScalar(Math.max(0.001, k)); dk.position.set(x, y, z); dk.rotation.set(rx, ry, rz); };
    shades.visible = tl.on('greener') && !tl.on('end');
    const swirl = tl.lin('hook', 0.0, 0.34), ride = tl.lin('hook', 0.38, 0.97), dy = 0.03 * Math.sin(t * 3);
    if (!tl.on('pit')) {
      if (swirl < 1) put(TOILET_X + 0.12 + 0.13 * (1 - swirl) * Math.cos(t * 13), 0.64 - 0.3 * swirl * swirl, -1.3 + 0.1 * (1 - swirl) * Math.sin(t * 13), 0.72 * (1 - swirl ** 4), 0, -0.8 - t * 13, 0.25);
      else {
        const a = clamp01(ride / 0.16), c = clamp01((ride - 0.16) / 0.84);
        put(lerp(TOILET_X, -2.55, c), lerp(lerp(0.0, -0.75, a), -1.05, c) + 0.1, 0.3, 0.42, 0, 0, a < 1 ? -1.3 : -0.12 + 0.12 * Math.sin(t * 16));
      }
    } else if (tl.on('tank') && !tl.on('still')) {      // rides the tank down, then the dirt up
      const hit = tl.lin('tank', 0.62, 0.72);
      put(1.82, Math.max(-0.7 + tank.position.y, dig) + 0.22 * Math.sin(Math.PI * hit), -0.9, 0.72, 0, -2.5 + 0.25 * Math.sin(t * 2.6), 0.07 * Math.sin(t * 6) * (1 - hit));
    } else if (!tl.on('still')) {
      const f = tl.lin('pit', 0.3, 0.5);
      if (f < 1) put(lerp(-2.5, -1.35, f), lerp(-1.0, -2.3, f * f) + 0.5 * Math.sin(Math.PI * f), -0.35, 0.55, 0, -0.4, -5 * f);
      else put(-1.35 + 0.1 * Math.sin(t), sewageLv - 0.1 + dy, -0.35, 0.55, 0, -0.4 + 0.2 * Math.sin(t * 0.8), 0.08 * Math.sin(t * 2.2));
    } else if (!tl.on('full')) {
      const f = tl.lin('still', 0.1, 0.45);
      put(lerp(-1.7, -0.9, f) + 0.12 * Math.sin(t * 0.7), lerp(-1.0, liqTop - 0.08, f * f) + dy * f, -0.32, 0.5 * tl.p('still', 0.05, 0.15), 0, -0.4 + 0.25 * Math.sin(t * 0.6), 0.07 * Math.sin(t * 2.1));
    } else if (!tl.on('greener')) {
      const up = tl.p('full', 0.4, 0.75);
      if (up <= 0) put(-0.9, Math.min(liqTop, -1.25) - 0.08, -0.32, 0.5 * (1 - tl.p('full', 0.0, 0.2)));
      else put(TOILET_X + 0.12, 0.42 + 0.24 * up + dy, -1.3, 0.72 * up * (tl.on('outlet') ? 0 : 1), 0, -0.7, 0.1 * Math.sin(t * 2.4));
    } else if (tl.on('end')) {
      const up = easeOutBack(clamp01((t - NEXT - 0.12) / 0.4)), hop = Math.abs(Math.sin(Math.PI * clamp01((t - NEXT - 1.1) / 0.5)));
      put(TOILET_X + 0.12, 0.3 + 0.36 * up + 0.35 * hop, -1.3, t > NEXT ? 0.75 * clamp01(up) : 0, 0, -1.0 + 0.3 * Math.sin(t * 2), 0.08 * Math.sin(t * 5));
    } else if (tl.on('pumpout')) {
      put(truck.position.x + 0.75, 1.84 + 0.05 * Math.abs(Math.sin(t * 9)) * (1 - arrive), -2.6, 0.8, 0, -2.6, 0.05 * Math.sin(t * 9) * (1 - arrive));
    } else {
      const pop = easeOutBack(tl.lin('greener', 0.12, 0.3)), wet = tl.p('greener', 0.42, 0.85);
      put(6.1, 0.05 - 0.14 * wet, -1.3, 0.85 * Math.max(0, pop), 0, -0.6, 0.42 * (1 - wet) + 0.04 * Math.sin(t * 1.5) + 0.12 * wet * Math.sin(t * 5));
    }
    const wet = tl.p('greener', 0.42, 0.85) * (1 - tl.p('never', 0.3, 1));
    bog.visible = wet > 0.01; bog.scale.setScalar(Math.max(0.001, 1.25 * wet));
    for (let i = 0; i < 12; i++) {
      const q = (t * 0.9 + i / 12) % 1, a = i * 2.4, r = 0.35 + 0.75 * ((i * 7) % 12) / 12;
      if (wet < 0.3) { bogI.hide(i); continue; }
      bogI.set(i, 6.1 + r * Math.cos(a), 0.03, -1.3 + r * Math.sin(a), wet * Math.sin(Math.PI * q) * 1.3);
    }
    bogI.done();
  };
}
