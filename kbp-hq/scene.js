/* KBP HQ, the scene: the trading floor as a drawing. Six rooms around Jarvis, one for each team, and the people in them.
   Nothing in here knows what anybody is doing. floor.js says that, and hands it over as a state for each person:
   work, need, idle or off.
   Everything is drawn in floor units: x runs down to the right, y runs down to the left, z goes up. The light comes
   from the upper left. A mirrored room (m) has its people looking to the right, toward the middle of the floor.
   A module for app.js, loaded before floor.js. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function scene(K) {
'use strict';
const { esc } = K, C = 0.866, r1 = v => Math.round(v * 10) / 10;
const SIZE = 264, WALL = 84, STEP = 324; // a room, its walls, and how far apart two rooms are

/* ---------- the people ----------
   One drawing for everybody: an orb for a head, the way Jarvis has one, a hat and something on the desk that say what
   they do. */
const LENS = '<g class="l"><circle cx="70" cy="51" r="8.500"/><circle cx="90" cy="51" r="8.500"/><path d="M78.500 50.500h3M61.500 49.500l-5-2M98.500 49.500l5-2"/></g>';
const HAT = {
  cap: '<path class="w" d="M56 45a24 24 0 0 1 47-6l14 3a3 3 0 0 1 0 6l-15-.500z"/><path class="g" d="M56 45q22-8 46 2.500l-.400-4Q79 35 57 41z"/>',
  specs: LENS,
  pencil: '<g transform="translate(5 3) rotate(-24 100 36)"><path class="y" d="M84 32h26v7H84z"/><path class="w" d="m84 32-7 3.500 7 3.500z"/><path class="p" d="M110 32h5v7h-5z"/></g>',
  post: '<path class="w" d="M55 36q25-22 50 0l-3 8q-22-7-44 0z"/><path class="g" d="M58 44q22-7 44 0l3 5q-25-8-50 0z"/><circle class="p" cx="80" cy="33" r="4"/>',
  brim: '<path class="w" d="M61 37q3-19 19-17 16-2 19 17z"/><path class="p" d="M60.500 33h39l.500 5H60z"/><ellipse class="w" cx="80" cy="39.500" rx="35" ry="5"/>',
  beanie: '<path class="w" d="M56 43q1-24 24-24t24 24z"/><path class="g" d="M54.500 38h51a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-51a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z"/><circle class="w" cx="80" cy="17" r="5"/>',
  bow: '<path class="w" d="M80 27 62 17v18zM80 27l18-10v18z"/><circle class="p" cx="80" cy="26.500" r="4.500"/>',
  visor: '<path class="g" d="M56 40q24-12 48 0l-1 5q-23-10-46 0z"/><path class="w" d="M55 42q25-12 50 0 5 6 8 7-33-12-66 0 3-1 8-7z"/>',
  beret: '<path class="w" d="M54 36q4-19 30-18 26 2 25 13-1 6-25 5-22-1-30 0z"/><path class="g" d="M58 36q24-5 47-1l-1 4q-22-4-45 0z"/><path class="w" d="m84 18 3-6 3 1-2 6z"/>',
  phones: '<path class="lw" d="M55 50a25 25 0 0 1 50 0"/><rect class="p" x="49" y="44" width="10" height="17" rx="5"/><rect class="p" x="101" y="44" width="10" height="17" rx="5"/>',
  bun: '<circle class="w" cx="80" cy="19" r="9"/><path class="w" d="M56.500 45Q58 26 80 26t23.500 19Q92 33 80 34t-23.500 11z"/><path class="p" d="M72 25h16v4H72z"/>',
  quiff: '<path class="w" d="M56 43Q53 24 73 23q20-10 32 4-8 0-9 5 8 3 8 11-8-9-24-9t-24 9z"/>',
  headset: '<path class="lw" d="M56 49a24 24 0 0 1 48 0"/><rect class="p" x="51" y="45" width="8" height="14" rx="4"/><rect class="p" x="101" y="45" width="8" height="14" rx="4"/><path class="l" d="M105 58q0 11-14 11"/><circle class="w" cx="90" cy="69" r="3"/>',
  shades: '<path class="k" d="M59 45h42q1 14-9 14-8 0-10-9h-4q-2 9-10 9-10 0-9-14z"/><path class="hl" d="m65 48-3 7M89 48l-3 7"/>',
  chief: '<path class="lw" d="M50 62a32 32 0 0 1 9-36M110 38a32 32 0 0 1-9 36"/>',
  pearl: LENS + '<circle class="w" cx="80" cy="20" r="8"/><path class="w" d="M57 43Q60 26 80 26t23 17Q92 33 80 34t-23 9z"/>'
};
const PROP = {
  scope: '<path class="g" d="M20 95h9l3-9h7l3 9h1v9H20z"/><circle class="s" cx="25" cy="98" r="4"/><circle class="s" cx="38" cy="98" r="4"/>',
  books: '<rect class="p" x="18" y="98" width="27" height="6" rx="1"/><rect class="w" x="21" y="92" width="22" height="6" rx="1"/><rect class="c" x="19" y="86" width="24" height="6" rx="1"/>',
  paper: '<path class="w" d="M19 104V84h16l6 6v14z"/><path class="ln" d="M23 91h9M23 95h13M23 99h13"/>',
  mail: '<rect class="g" x="17" y="100" width="28" height="4" rx="1"/><rect class="w" x="19" y="86" width="24" height="14" rx="2"/><path class="ln" d="m20 88 11 7 11-7"/>',
  radar: '<path class="g" d="M29 92h4v12h-4zM23 101h16v3H23z"/><path class="w" d="M19 81a13 13 0 0 0 22 11z"/><path class="lp" d="M36 80a6 6 0 0 1 6 6M37 74a11 11 0 0 1 11 11"/>',
  horn: '<path class="w" d="M20 90h7l13-8v20l-13-7h-7z"/><path class="g" d="M23 95h6l2 9h-6z"/><path class="lp" d="M44 87q4 5 0 10"/>',
  clock: '<circle class="w" cx="31" cy="92" r="11"/><path class="ln" d="M31 85v7l5 3"/><path class="p" d="m21 82 5-4 2 3-5 4zM41 82l-5-4-2 3 5 4z"/>',
  chart: '<rect class="g" x="17" y="80" width="29" height="24" rx="2"/><path class="lp" d="m21 98 6-6 5 3 9-10"/>',
  brush: '<path class="w" d="M22 90h18l-2 14H24z"/><path class="p" d="M26 90l-3-12 3-1 3 13z"/><path class="y" d="M31 90l1-15h3v15z"/><path class="c" d="M36 90l5-10 3 2-5 8z"/>',
  clap: '<rect class="g" x="17" y="88" width="29" height="16" rx="2"/><path class="w" d="m17 86 28-7 1 5-28 7z"/><path class="k" d="m23 84 5 4 3-1-5-4zM33 82l5 4 3-1-5-4z"/>',
  cal: '<rect class="w" x="18" y="82" width="27" height="22" rx="2"/><path class="p" d="M18 84a2 2 0 0 1 2-2h23a2 2 0 0 1 2 2v5H18z"/><path class="ln" d="M23 94h4M30 94h4M37 94h4M23 99h4M30 99h4"/>',
  phone: '<path class="g" d="M18 97h28l2 7H16z"/><path class="w" d="M16 90q15-9 32 0v5h-8v-3q-8-3-16 0v3h-8z"/>',
  mug: '<path class="w" d="M20 90h17v11a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3z"/><path class="l" d="M37 93q7 0 6 4-1 4-6 4"/><path class="p" d="M28.500 101l-4-4a2.500 2.500 0 0 1 4-3 2.500 2.500 0 0 1 4 3z"/>',
  star: '<path class="y" d="m31 76 4.500 9 10 1.400-7.200 7 1.700 10-9-4.700-9 4.700 1.700-10-7.200-7L26.500 85z"/>',
  plant: '<path class="w" d="M22 94h17l-2 10H24z"/><path class="v" d="M30 94q-11-3-11-14 11 1 11 14zM31 94q0-13 11-16 1 13-11 16z"/>',
  safe: '<rect class="g" x="17" y="82" width="29" height="22" rx="3"/><circle class="l" cx="31" cy="93" r="6"/><path class="l" d="M31 87v4M31 95v4M25 93h4M33 93h4"/>'
};
/* `look` turns the face to one side: the eyes and glasses move, the hat stays where it is */
const onFace = new Set(['specs', 'shades', 'pearl']);
const head = (a, s, look = 0) => {
  const eyes = s === 'off' ? '<path class="es" d="M65 52q5 4 10 0M85 52q5 4 10 0"/>' : `<g class="ey"><rect x="67.500" y="46" width="5" height="10" rx="2.500"/><rect x="87.500" y="46" width="5" height="10" rx="2.500"/></g>`;
  const mouth = s === 'need' ? '<ellipse class="mo" cx="80" cy="62" rx="3.500" ry="3"/>' : '<path class="ms" d="M76 61.500q4 2.500 8 0"/>', hat = HAT[a.hat] || '', turn = x => look ? `<g transform="translate(${look} 0)">${x}</g>` : x;
  return `<g class="hb"><circle class="hd" cx="80" cy="50" r="24"/><path class="hs" d="M97 33a24 24 0 0 1-31 36 26 26 0 0 0 31-36z"/><ellipse class="hl2" cx="71" cy="38" rx="8" ry="4.500" transform="rotate(-30 71 38)"/>${turn(eyes + mouth + (onFace.has(a.hat) ? hat : ''))}${onFace.has(a.hat) ? '' : hat}</g>`;
};
const face = (a, s = 'work') => `<svg class="fig face ${s}" viewBox="44 8 72 72" style="--c:${a.c}" aria-hidden="true" focusable="false">${head(a, s)}</svg>`;
/* one person at a desk, seen from the front: the top of a desk on a small screen */
const fig = (a, s = 'idle') => `<svg class="fig ${s}" viewBox="0 0 160 136" style="--c:${a.c}" aria-hidden="true" focusable="false">${s === 'work' ? '<path class="lamp" d="M66 0h28l34 104H32z"/>' : ''}
  <ellipse class="sh" cx="80" cy="131" rx="70" ry="5"/><rect class="ch" x="58" y="68" width="44" height="40" rx="10"/><path class="bd" d="M48 106q0-29 32-29t32 29z"/><path class="bs" d="M80 77q32 0 32 29H92q2-19-12-29z"/>${a.tie ? '<path class="w" d="m72 79 8 5 8-5v9l-8-4-8 4z"/>' : ''}
  ${s === 'need' ? '<path class="arm" d="M106 98q17-6 20-34"/><g class="hand"><circle class="hd" cx="126" cy="59" r="7"/></g>' : ''}${head(a, s)}
  <path class="dk" d="M8 104h144a3 3 0 0 1 3 3v5H5v-5a3 3 0 0 1 3-3z"/><path class="df" d="M14 112h132v19H14z"/><path class="de" d="M8 104h144a3 3 0 0 1 3 3H5a3 3 0 0 1 3-3z"/>${PROP[a.prop] || ''}
  ${s === 'off' ? '<path class="lid" d="M56 100h48v4H56z"/>' : `<path class="lid" d="M60 82h40a4 4 0 0 1 4 4v18H56V86a4 4 0 0 1 4-4z"/><path class="le" d="M53 102h54v2.500H53z"/><svg class="li" x="72" y="85.500" width="16" height="16" viewBox="0 0 24 24"><use href="#i-${a.icon}"/></svg>`}
  ${s === 'work' ? '<circle class="hd t1" cx="54" cy="101" r="5.500"/><circle class="hd t2" cx="106" cy="101" r="5.500"/>' : s === 'need' ? '<circle class="hd" cx="54" cy="101" r="5.500"/>' : ''}</svg>`;

/* ---------- the pen ----------
   Boxes, walls and words in floor units. A box shows three sides: the top, the one in the light and the one in the shade. */
function pen(m) {
  const at = (x, y, z = 0) => m ? [r1((y - x) * C), r1((x + y) / 2 - z)] : [r1((x - y) * C), r1((x + y) / 2 - z)];
  const poly = (cls, ...p) => `<path class="${cls}" d="M${p.map(q => at(...q).join(' ')).join('L')}z"/>`;
  const line = (cls, ...p) => `<path class="${cls}" d="M${p.map(q => at(...q).join(' ')).join('L')}"/>`;
  const [front, side] = m ? ['s', 'l'] : ['l', 's']; // which side the light falls on
  const box = (mat, x, y, z, w, d, h) => poly(mat + 't', [x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]) + poly(mat + front, [x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]) + poly(mat + side, [x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]);
  /* a flat drawing or words on a side that faces the front (x) or on one that faces the other way (y). Never mirrored */
  const slope = d => ((d === 'x') !== !!m) ? 1 : -1;
  const on = (d, x, y, z, inner, len = 0) => { const [e, f] = m && len ? at(x + len, y, z) : at(x, y, z); return `<g transform="matrix(${C} ${slope(d) / 2} 0 1 ${e} ${f})">${inner}</g>`; }; // len: how long the side is, so a mirrored one is read from its other end
  const put = (x, y, z, k, inner) => { const [e, f] = at(x, y, z); return `<g transform="translate(${e} ${f})${k === 1 ? '' : ` scale(${k})`}">${inner}</g>`; };
  const round = (cls, x, y, z, r) => { const [e, f] = at(x, y, z); return `<ellipse class="${cls}" cx="${e}" cy="${f}" rx="${r1(r * 1.2247)}" ry="${r1(r * 0.7071)}"/>`; };
  /* a round thing that stands up: a pot, a coin, a podium */
  const can = (mat, x, y, z, r, h) => { const [e, f] = at(x, y, z), a = r1(r * 1.2247), b = r1(r * 0.7071); return `<path class="${mat}l" d="M${r1(e - a)} ${f}V${r1(f - h)}A${a} ${b} 0 0 0 ${r1(e + a)} ${r1(f - h)}V${f}A${a} ${b} 0 0 1 ${r1(e - a)} ${f}z"/><path class="${mat}s" d="M${r1(e + a * 0.25)} ${r1(f + b * 0.968)}V${r1(f + b * 0.968 - h)}A${a} ${b} 0 0 0 ${r1(e + a)} ${r1(f - h)}V${f}A${a} ${b} 0 0 1 ${r1(e + a * 0.25)} ${r1(f + b * 0.968)}z"/><ellipse class="${mat}t" cx="${e}" cy="${r1(f - h)}" rx="${a}" ry="${b}"/>`; };
  return { m, at, poly, line, box, on, put, round, can };
}

/* ---------- somebody at a desk ----------
   They sit behind it and look out over it. Their name is on the front, the sign of their job on the back of the screen */
const DESK = { w: 112, d: 34, h: 42 }, UP = '<g class="up"><path class="arm" d="M19 -40Q35 -50 35 -84"/><circle class="hd" cx="35" cy="-90" r="7.500"/></g>'; // UP: a hand in the air
function person(p, a, s, x, y, k = 0.9) {
  const look = p.m ? 4 : -4;
  return p.put(x, y, 0, k, `<ellipse class="psh" cx="0" cy="0" rx="24" ry="13"/><path class="bd" d="M-22 -4Q-25 -52 0 -53 25 -52 22 -4 0 11 -22 -4z"/><path class="bs" d="M3 -53Q25 -52 22 -4 17 1 9 3 17 -34 3 -53z"/>${a.tie ? '<path class="w" d="m-8 -54 8 5 8-5v9l-8-4-8 4z"/>' : ''}${s === 'need' ? p.m ? UP : `<g transform="scale(-1 1)">${UP}</g>` : ''}<g transform="translate(-80 -128)">${head(a, s, look)}</g>${s === 'work' ? '<g class="say"><path d="M27 -139h32a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8H36l-9 8 1-9a8 8 0 0 1-9-7v-8a8 8 0 0 1 8-8z"/><circle cx="33" cy="-127" r="3"/><circle cx="43" cy="-127" r="3"/><circle cx="53" cy="-127" r="3"/></g>' : ''}`);
}
function seat(p, a, s, x, y, label) {
  const { w, d, h } = DESK, on = s !== 'off';
  return `<g class="fig ${s}">${p.poly('hit', [x - 6, y - 40], [x + w + 6, y - 40], [x + w + 6, y + d + 8], [x - 6, y + d + 8])}
    ${person(p, a, s, x + 66, y - 14)}
    ${p.box('d', x, y, 0, w, d, h)}${p.line('dlight', [x, y + d, h], [x + w, y + d, h])}
    ${p.box('n', x + 8, y + 15, h, 46, 4, 31)}${p.on('x', x + 8, y + 19, h + 31, `<rect class="mon" x="2.500" y="2.500" width="41" height="26" rx="2"/>${on ? `<svg class="mi" x="13" y="5.500" width="20" height="20" viewBox="0 0 24 24"><use href="#i-${a.icon}"/></svg>` : ''}`, 46)}
    ${p.put(x + 96, y + 20, h, 0.78, `<g transform="translate(-31 -104)">${PROP[a.prop] || ''}</g>`)}
    ${s === 'work' ? p.put(x + 66, y + 9, h, 1, `<circle class="hd t1" cx="-10" cy="${p.m ? 4 : -4}" r="5"/><circle class="hd t2" cx="10" cy="${p.m ? -4 : 4}" r="5"/>`) : ''}
    ${p.on('x', x, y + d, h, `<text class="nm" x="11" y="19">${esc(a.name)}</text><text class="jb" x="11" y="36">${esc(label || a.tag || a.job)}</text><circle class="lt" cx="${w - 12}" cy="12.500" r="4.500"/>`, w)}</g>`;
}

/* ---------- what each team has in its room ---------- */
const PIECE = {
  /* a mast that calls out */
  reach: p => `${p.can('w', 44, 44, 0, 17, 6)}${p.put(44, 44, 6, 1, `<path class="mast" d="M-8 0 -2.500 -104h5L8 0M-6.500 -26 5.500 -46M6.500 -26-5.500 -46M-5 -52 4 -72M5 -52-4 -72"/><circle class="p" cx="0" cy="-107" r="5"/><g class="sig"><path d="M-10 -97a14 14 0 0 1 0 -20M10 -97a14 14 0 0 0 0 -20"/><path d="M-17 -90a24 24 0 0 1 0 -34M17 -90a24 24 0 0 0 0 -34"/></g>`)}`,
  /* an ad on a billboard */
  ads: p => `${p.box('n', 24, 40, 0, 5, 5, 22)}${p.box('n', 76, 40, 0, 5, 5, 22)}${p.box('w', 14, 38, 22, 78, 6, 82)}${p.on('x', 14, 44, 104, '<rect class="ab" x="5" y="5" width="68" height="46"/><circle class="y" cx="59" cy="17" r="6"/><path class="ah" d="M5 51V38l15-9 15 9v13z"/><path class="ah2" d="M27 51V33l20-13 26 16v15z"/><path class="ln2" d="M7 59h44M7 66h30"/><rect class="p" x="42" y="62" width="31" height="13" rx="3"/>', 78)}`,
  /* the bell that rings when somebody signs */
  sales: p => `${p.box('n', 22, 40, 0, 6, 6, 84)}${p.box('n', 84, 40, 0, 6, 6, 84)}${p.box('n', 18, 40, 84, 76, 6, 6)}${p.on('x', 56, 45, 44, '<path class="wire" d="M-15 -40v22M15 -40v22"/><circle class="gs" cx="2" cy="1" r="27"/><circle class="gt" r="27"/><circle class="gl" r="19"/><circle class="gt" r="8"/>')}`,
  /* somewhere to sit down */
  front: p => `${p.box('c', 20, 26, 0, 92, 34, 18)}${p.box('c', 20, 18, 0, 92, 12, 40)}${p.box('c', 12, 18, 0, 10, 42, 28)}${p.box('c', 110, 18, 0, 10, 42, 28)}`,
  /* the vault, and a pile that grows with what comes in every month */
  money: (p, x) => {
    const n = Math.max(0, Math.min(36, x.coins || 0)), pile = [];
    for (let i = 0; i < 3; i++) { const h = Math.min(12, Math.max(0, n - i * 12)), cx = 150 + i * 34, cy = 44; pile.push(h ? Array.from({ length: h }, (_, j) => p.can('g', cx, cy, j * 5, 12, 5)).join('') : p.round('ring', cx, cy, 0, 12)); }
    return `${p.box('n', 20, 20, 0, 88, 62, 88)}${p.on('x', 64, 82, 44, '<circle class="vd" r="33"/><circle class="vr" r="26"/><path class="vs" d="M0 -18V18M-18 0H18M-13 -13 13 13M13 -13-13 13"/><circle class="gt" r="7"/>')}${pile.join('')}`;
  }
};
/* where people sit: four at a time in two rows, fewer with the team's own piece in the corner. The front row is a
   little further along, so nobody's head is in front of a name */
const SPOT = { 4: [[14, 78], [146, 78], [4, 206], [132, 206]], 3: [[146, 78], [4, 206], [132, 206]], 2: [[142, 88], [36, 204]], 1: [[92, 180]] };
const LEFT = new Set(['email', 'reach', 'sales']);

/* one room: a platform, a sign with the team's name and one number that's true right now, and the people.
   `st` is a state for each of them. `x` is { big, small, coins } for the sign and the vault */
function room(r, team, st, x = {}) {
  const m = LEFT.has(r.id), p = pen(m), s = SIZE, w = WALL, spots = SPOT[team.length] || SPOT[4];
  const tiles = [1, 2, 3].map(i => p.line('tile', [s * i / 4, 0], [s * i / 4, s]) + p.line('tile', [0, s * i / 4], [s, s * i / 4])).join('');
  /* the sign hangs on the outer wall, where nobody sits close to it. The other wall has the team's own mark on it */
  const wall = (left, n, z, inner) => { const alongX = left === !!m; return p.on(alongX ? 'x' : 'y', ...(alongX ? [m ? s - n : n, 0] : [0, left ? s - n : n]), z, inner); };
  return `<svg class="iso" viewBox="${r1(-s * C - 8)} ${-w - 26} ${r1(2 * s * C + 16)} ${s + w + 48}" style="--c:${r.c}" role="group" aria-label="${esc(r.name)}" focusable="false">
    <g aria-hidden="true">${p.poly('glow', [-20, -20], [s + 26, -20], [s + 26, s + 26], [-20, s + 26])}${p.box('f', 0, 0, -14, s, s, 14)}${tiles}${p.line('edge', [0, s, -2], [s, s, -2], [s, 0, -2])}
    ${p.poly(m ? 'wb' : 'wa', [0, 0], [s, 0], [s, 0, w], [0, 0, w])}${p.poly(m ? 'wa' : 'wb', [0, 0], [0, s], [0, s, w], [0, 0, w])}${p.line('top', [0, s, w], [0, 0, w], [s, 0, w])}
    ${wall(!m, m ? 128 : 74, 77, `<svg class="mural" width="70" height="70" viewBox="0 0 24 24"><use href="#i-${r.icon}"/></svg>`)}
    ${wall(m, m ? 15 : 106, w, `<text class="rn" y="26">${esc(r.name)}</text><g id="scr_${r.id}">${screen(x)}</g>`)}
    <g ${r.id === 'money' ? 'id="flvault"' : ''}>${PIECE[r.id]?.(p, x) || ''}</g></g>
    ${team.map((a, i) => `<a class="seat" id="dk_${a.id}" href="#${a.id}" data-s="${st[a.id]?.s || 'idle'}" aria-label="${esc(says(a, st[a.id]))}">${seat(p, a, st[a.id]?.s || 'idle', ...spots[i])}</a>`).join('')}</svg>`;
}
const screen = x => `<text class="rs" y="45"><tspan class="rb">${esc(x.big ?? '')}</tspan> ${esc(x.small || '')}</text>`;
const SAYS = { work: 'Working', need: 'Needs you', idle: 'Resting', off: 'Switched off' };
const says = (a, x) => `${a.name}, ${a.job}. ${x?.s === 'off' ? '' : (SAYS[x?.s || 'idle']) + '. '}${x?.t || ''}`.trim();
/* what's inside one seat, and what the vault holds, for when only that changed */
const seatOf = (r, team, a, s) => seat(pen(LEFT.has(r.id)), a, s, ...(SPOT[team.length] || SPOT[4])[team.indexOf(a)]);
const vault = x => PIECE.money(pen(LEFT.has('money')), x);

/* Jarvis in the middle, where he can see everybody */
function podium(a, s) {
  const p = pen(false), k = 1.32;
  const arc = (rx, ry, z, a0, a1) => { const q = t => [r1(Math.cos(t) * rx), r1(Math.sin(t) * ry - z)]; return [q(a0), q(a1)]; };
  const band = (rx, ry, z0, z1, cls) => { const [l1, r2] = arc(rx, ry, z1, Math.PI * 0.94, Math.PI * 0.06), [r3, l4] = arc(rx, ry, z0, Math.PI * 0.06, Math.PI * 0.94); return `<path class="${cls}" d="M${l1.join(' ')}A${rx} ${ry} 0 0 0 ${r2.join(' ')}L${r3.join(' ')}A${rx} ${ry} 0 0 1 ${l4.join(' ')}z"/>`; };
  return `<svg class="iso" viewBox="-150 -196 300 300" style="--c:${a.c}" focusable="false"><g aria-hidden="true"><ellipse class="jglow" cx="0" cy="8" rx="148" ry="88"/>${p.can('f', 0, 0, 0, 100, 14)}<ellipse class="jring" cx="0" cy="-14" rx="112" ry="64.500"/>${p.can('f', 0, 0, 14, 78, 10)}<ellipse class="jring2" cx="0" cy="-24" rx="86" ry="49.500"/></g>
  <a class="seat boss" id="dk_jarvis" href="#jarvis" data-s="${s}" aria-label="${esc(a.name)}, your manager. Talk to him"><g class="fig ${s}"><ellipse class="hit" cx="0" cy="-60" rx="112" ry="112"/>${`<g transform="translate(0 -30) scale(${k})"><ellipse class="psh" cx="0" cy="0" rx="24" ry="13"/><path class="bd" d="M-22 -4Q-25 -52 0 -53 25 -52 22 -4 0 11 -22 -4z"/><path class="bs" d="M3 -53Q25 -52 22 -4 17 1 9 3 17 -34 3 -53z"/><path class="w" d="m-8 -54 8 5 8-5v9l-8-4-8 4z"/>${s === 'need' ? UP : ''}<g transform="translate(-80 -128)">${head(a, s)}</g></g>`}
  ${band(80, 46, 24, 66, 'dl')}<path class="dt" d="M${arc(80, 46, 66, Math.PI * 0.94, 0)[0].join(' ')}A80 46 0 0 0 ${arc(80, 46, 66, 0, Math.PI * 0.06)[1].join(' ')}L${arc(60, 32, 66, 0, Math.PI * 0.06)[1].join(' ')}A60 32 0 0 1 ${arc(60, 32, 66, Math.PI * 0.94, 0)[0].join(' ')}z"/><path class="dlight" d="M${arc(80, 46, 66, Math.PI * 0.94, 0)[0].join(' ')}A80 46 0 0 0 ${arc(80, 46, 66, 0, Math.PI * 0.06)[1].join(' ')}"/>
  <text class="nm big" x="0" y="11" text-anchor="middle">${esc(a.name)}</text></g></a></svg>`;
}
/* the floor under everything: a grid, a lane from Jarvis to each room, and the board that hangs over it all.
   Where each room stands is in floor units from the middle, the same in the page's styles */
const PLACE = { email: [-1, 0], ads: [0, -1], sales: [0, 1], front: [1, 0], reach: [-1, 1], money: [1, -1] };
function ground(rooms, busy) {
  const p = pen(false), n = STEP * 2.4, grid = []; for (let i = -7; i <= 7; i++) { const v = i * STEP / 3; grid.push([v, -n], [v, n], [-n, v], [n, v]); }
  const lines = grid.reduce((o, q, i) => i % 2 ? o : `${o}M${p.at(...grid[i]).join(' ')}L${p.at(...grid[i + 1]).join(' ')}`, '');
  const lane = r => { const [i, j] = PLACE[r.id], far = i && j, a = far ? 80 : 104, b = far ? 192 : 194, off = far ? [0] : [-13, 0, 13]; return `<g class="lane" data-r="${r.id}" ${busy.has(r.id) ? 'data-on' : ''} style="--c:${r.c}">${off.map(o => p.line('ln3', [i * a + (i ? 0 : o), j * a + (j ? 0 : o)], [i * b + (i ? 0 : o), j * b + (j ? 0 : o)])).join('')}</g>`; };
  return `<svg class="iso ground" viewBox="-800 -400 1600 720" aria-hidden="true" focusable="false"><defs><radialGradient id="flfade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="800" gradientTransform="scale(1 .56)"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="flmask" maskUnits="userSpaceOnUse" x="-800" y="-440" width="1600" height="880"><rect x="-800" y="-440" width="1600" height="880" fill="url(#flfade)"/></mask></defs>
    <g mask="url(#flmask)"><path class="grid" d="${lines}"/></g>${rooms.map(lane).join('')}</svg>`;
}
const board = (big, small, part) => `<svg class="iso" viewBox="-156 -56 312 116" focusable="false" aria-hidden="true"><path class="wire" d="M-120 -40V-56M120 -40V-56"/><rect class="bb" x="-150" y="-40" width="300" height="92" rx="10"/><rect class="bf" x="-143" y="-33" width="286" height="78" rx="5"/><text class="bn" y="4" text-anchor="middle">${esc(big)}</text><text class="bs2" y="25" text-anchor="middle">${esc(small)}</text><rect class="bt" x="-128" y="33" width="256" height="5" rx="2.500"/>${part > 0 ? `<rect class="p" x="-128" y="33" width="${r1(Math.max(5, Math.min(1, part) * 256))}" height="5" rx="2.500"/>` : ''}</svg>`;
K.scene = { face, fig, room, seatOf, screen, says, vault, podium, ground, board, SAYS };
});
