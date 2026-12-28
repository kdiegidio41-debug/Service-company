/* KBP HQ, Eddie's workspace: turns phone clips and photos into a finished ad, right here in the browser.
   Nothing is uploaded and nothing costs money. The clips stay on this device, the finished file is saved like a
   download, and Claude only sees a few small still pictures, and only when somebody asks Eddie to choose the words.
   A module for app.js, loaded after desks.js. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function editor(K) {
'use strict';
const { S, $, esc, num, plural, toast } = K, FL = K.floor, { F, sec } = FL;
/* name, width, height, how far down the first words sit, how far down the captions sit (clear of Facebook's own buttons) */
const SHAPES = { tall: ['Reels and Stories', 1080, 1920, .16, .6], feed: ['Feed', 1080, 1350, .08, .8], square: ['Square', 1080, 1080, .08, .8] };
const LOOKS = { plain: ['As filmed', ''], bright: ['Brighter', 'brightness(1.12) contrast(1.04) saturate(1.1)'], warm: ['Warmer', 'brightness(1.04) contrast(1.04) saturate(1.12) sepia(.16)'], punch: ['More punch', 'contrast(1.16) saturate(1.24)'] };
const CAPS = { yellow: ['Yellow', '#ffe14d'], white: ['White', '#ffffff'], bar: ['On a black bar', '#ffffff'] };
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc3,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
const LAG = .05, END = 2.6, HOOK = 3, PHOTO = 2.5, MAX = 8, HEAVY = 4e8, FACE = '"Inter Tight",Inter,"Helvetica Neue",Arial,sans-serif';
const E = { clips: [], shape: 'tall', look: 'bright', fit: 'fill', caps: 'yellow', hook: '', words: '', tight: true, end: true, who: null, name: '', line: '', phone: '', color: '#1457d9', music: null, loud: 30, tip: '', opening: '', out: null, at: 0, run: null };
const cv = document.createElement('canvas'), x = cv.getContext('2d', { alpha: false }), tiny = document.createElement('canvas'), tx = tiny.getContext('2d');
cv.id = 'edcv'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The video so far');
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, wait = ms => new Promise(r => setTimeout(r, ms)), canFilter = 'filter' in x;

/* ---------- opening a clip ---------- */
const seek = (v, t) => new Promise(r => { const ok = () => { clearTimeout(w); v.removeEventListener('seeked', ok); r(); }, w = setTimeout(ok, 5000); v.addEventListener('seeked', ok); v.currentTime = Math.max(0, Math.min(t, v.duration - .04)); });
async function open(file) {
  const base = { id: K.rid(), name: file.name || 'Clip', off: new Set(), x: 50 };
  if (/^image\//.test(file.type)) {
    let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error(`${base.name} didn't open. iPhone photos in HEIC don't work here: send it to yourself by text and use that copy.`); }
    return { ...base, kind: 'photo', img, w: img.width, h: img.height, dur: PHOTO, from: 0, to: PHOTO, talk: null };
  }
  const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(file);
  const bad = new Error(`${base.name} didn't open. New iPhones film in a format some browsers can't read. On the phone go to Settings, Camera, Formats and pick "Most Compatible", or send the clip to yourself by text and use that copy.`);
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(bad); setTimeout(() => no(bad), 30000); });
  if (!v.videoWidth) throw bad;
  if (!Number.isFinite(v.duration)) { v.currentTime = 1e7; await wait(400); await seek(v, 0); } // clips recorded in a browser don't say how long they are
  const dur = Number.isFinite(v.duration) ? v.duration : 60, talk = file.size < HEAVY ? await listen(file, dur) : null;
  return { ...base, kind: 'film', v, w: v.videoWidth, h: v.videoHeight, dur, from: 0, to: dur, talk };
}
/* when somebody is talking, from how loud it is: the quiet tenth of the clip is the room, the loud end is the voice */
async function listen(file, dur) {
  let d, rate; try { const b = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await file.arrayBuffer()); d = b.getChannelData(0); rate = b.sampleRate; } catch { return null; } // no sound in it
  const n = Math.round(rate * .02), db = []; for (let i = 0; i + n <= d.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) s += d[j] * d[j]; db.push(10 * Math.log10(s / n + 1e-10)); }
  const q = db.slice().sort((a, b) => a - b), room = q[Math.floor(q.length * .1)], loud = q[Math.floor(q.length * .95)]; if (!q.length || loud < -52 || loud - room < 9) return null; // music, a mower or nothing at all: no pauses to find
  const line = room + (loud - room) * .42, out = []; let a = -1;
  db.forEach((v, i) => { if (v > line) { if (a < 0) a = i; } else if (a >= 0) { out.push([a * .02, i * .02]); a = -1; } }); if (a >= 0) out.push([a * .02, db.length * .02]);
  const join = []; for (const [s, e] of out) { const p = join.at(-1); if (p && s - p[1] < .34) p[1] = e; else join.push([s, e]); }
  const talk = join.filter(([s, e]) => e - s > .14).map(([s, e]) => [s, Math.min(e, dur)]), said = talk.reduce((n, [s, e]) => n + e - s, 0); return said > 1.2 && said > dur * .1 ? talk : null; // a few bangs aren't somebody talking
}

/* ---------- the cut ---------- */
function pieces(c) {
  if (c.kind === 'photo') return [{ c, a: 0, b: c.dur, k: 'all' }];
  const out = []; for (const [s, e] of E.tight && c.talk ? c.talk.map(([s, e]) => [Math.max(0, s - .12), Math.min(c.dur, e + .2)]) : [[0, c.dur]]) { const p = out.at(-1); if (p && s - p[1] < .12) p[1] = e; else out.push([s, e]); }
  return out.map(([s, e]) => ({ c, a: Math.max(s, c.from), b: Math.min(e, c.to), k: s.toFixed(1) })).filter(p => p.b - p.a > .25);
}
const reel = () => E.clips.flatMap(pieces).filter(p => !p.c.off.has(p.k)), body$ = () => reel().reduce((n, p) => n + p.b - p.a, 0), total = () => body$() + (E.end ? END : 0);
/* the words, a few at a time, spread over the moments somebody talks */
function lines() {
  const w = E.words.trim().split(/\s+/).filter(Boolean), parts = [], spans = []; if (!w.length) return [];
  let cur = []; for (const q of w) { cur.push(q); const t = cur.join(' '); if (cur.length > 3 || t.length > 16 || /[.!?,;:]$/.test(q)) { parts.push(t); cur = []; } } if (cur.length) parts.push(cur.join(' '));
  let t = 0; for (const p of reel()) { if (p.c.kind === 'film') for (const [s, e] of p.c.talk || [[p.a, p.b]]) { const a = Math.max(s, p.a), b = Math.min(e, p.b); if (b > a) spans.push([t + a - p.a, t + b - p.a]); } t += p.b - p.a; }
  if (!spans.length) spans.push([0, t]);
  const all = spans.reduce((n, [a, b]) => n + b - a, 0), weight = parts.map(p => p.replace(/[^\p{L}\p{N}]/gu, '').length + 2), sum = weight.reduce((a, b) => a + b, 0);
  const at = (share, end) => { let left = share * all; for (const [a, b] of spans) { if (end ? left <= b - a + .001 : left < b - a - .001) return a + left; left -= b - a; } return spans.at(-1)[1]; };
  let n = 0; return parts.map((p, i) => { const a = at(n / sum); n += weight[i]; return { t: p, a, b: at(n / sum, true) }; });
}

/* ---------- drawing one moment of it ---------- */
const size = () => { const [, w, h] = SHAPES[E.shape], k = E.small || (navigator.hardwareConcurrency || 4) < 4 ? 2 / 3 : 1; if (cv.width !== w * k || cv.height !== h * k) { cv.width = w * k; cv.height = h * k; } };
const round = (a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); };
function wrap(t, s, w, weight) { x.font = `${weight} ${s}px ${FACE}`; const out = []; let l = ''; for (const q of String(t).split(/\s+/)) { const n = l ? l + ' ' + q : q; if (l && x.measureText(n).width > w) { out.push(l); l = q; } else l = n; } return l ? [...out, l] : out; }
function fitText(t, s, w, max, weight) { let l = wrap(t, s, w, weight); while (s > 28 && (l.length > max || l.some(q => x.measureText(q).width > w))) l = wrap(t, s = Math.round(s * .92), w, weight); return { l, s }; }
function says(t, y, big, style) {
  const W = cv.width, k = W / 1080, { l, s } = fitText(t, big * k, W * .84, 3, 800), h = s * 1.18; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  l.forEach((q, i) => {
    const cy = y + (i + .5) * h, w = x.measureText(q).width;
    if (style === 'hook') { x.fillStyle = '#fff'; round(W / 2 - w / 2 - s * .32, cy - h / 2 - 1, w + s * .64, h + 2, s * .18); x.fillStyle = '#0b0b0d'; x.fillText(q, W / 2, cy + s * .04); }
    else { if (style === 'bar') { x.fillStyle = 'rgba(0,0,0,.82)'; round(W / 2 - w / 2 - s * .32, cy - h / 2 - 1, w + s * .64, h + 2, s * .16); } else { x.strokeStyle = 'rgba(0,0,0,.88)'; x.lineWidth = s * .2; x.strokeText(q, W / 2, cy); } x.fillStyle = CAPS[style][1]; x.fillText(q, W / 2, cy); }
  });
}
function paint(p, into, t, caps) {
  size(); const W = cv.width, H = cv.height, c = p.c, src = c.v || c.img, cover = Math.max(W / c.w, H / c.h) * (c.kind === 'photo' ? 1 + .07 * into / c.dur : 1), fit = Math.min(W / c.w, H / c.h);
  x.save(); if (canFilter) x.filter = LOOKS[E.look][1] || 'none';
  try {
    if (E.fit === 'whole' && cover / fit > 1.12) { // all of the picture, on a soft dark copy of itself
      tiny.width = 40; tiny.height = Math.round(40 * H / W); const k = Math.max(tiny.width / c.w, tiny.height / c.h); tx.drawImage(src, (tiny.width - c.w * k) / 2, (tiny.height - c.h * k) / 2, c.w * k, c.h * k);
      x.imageSmoothingQuality = 'high'; x.drawImage(tiny, 0, 0, W, H); x.filter = 'none'; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W, H); if (canFilter) x.filter = LOOKS[E.look][1] || 'none';
      x.drawImage(src, (W - c.w * fit) / 2, (H - c.h * fit) / 2, c.w * fit, c.h * fit);
    } else x.drawImage(src, (W - c.w * cover) * c.x / 100, (H - c.h * cover) / 2, c.w * cover, c.h * cover);
  } catch { /* a frame that isn't there yet: the last one stays */ }
  x.restore();
  if (!canFilter && E.look !== 'plain') { x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = E.look === 'warm' ? 'rgba(255,190,110,.35)' : E.look === 'bright' ? 'rgba(255,255,255,.3)' : 'rgba(128,128,128,.5)'; x.fillRect(0, 0, W, H); x.restore(); }
  const [, , , top, low] = SHAPES[E.shape]; if (E.hook.trim() && t < HOOK) says(E.hook.trim(), H * top, 84, 'hook');
  const l = caps.find(q => t >= q.a && t < q.b); if (l) says(l.t, H * low, 78, E.caps);
}
const light = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) > 150; };
function endCard(t) {
  size(); const W = cv.width, H = cv.height, k = W / 1080, ink = light(E.color) ? '#0b0b0d' : '#fff', up = Math.min(1, t / .35), ease = 1 - (1 - up) ** 3; x.fillStyle = E.color; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = ease; x.translate(0, (1 - ease) * 40 * k);
  x.textAlign = 'center'; x.textBaseline = 'middle'; const n = fitText(E.name || 'Your business', 124 * k, W * .84, 3, 800), h = n.s * 1.08, ln = E.line.trim() && fitText(E.line.trim(), 64 * k, W * .84, 2, 600), ph = E.phone.trim() && fitText(E.phone.trim(), 112 * k, W * .74, 1, 800);
  const all = n.l.length * h + (ln ? 36 * k + ln.l.length * ln.s * 1.25 : 0) + (ph ? 64 * k + ph.s * 1.7 : 0); let y = (H - all) / 2;
  x.fillStyle = ink; x.font = `800 ${n.s}px ${FACE}`; for (const q of n.l) { x.fillText(q, W / 2, y + h / 2); y += h; }
  if (ln) { y += 36 * k; x.font = `600 ${ln.s}px ${FACE}`; for (const q of ln.l) { x.fillText(q, W / 2, y + ln.s * .62); y += ln.s * 1.25; } }
  if (ph) { y += 64 * k; x.font = `800 ${ph.s}px ${FACE}`; const w = x.measureText(ph.l[0]).width + ph.s * 1.1; x.fillStyle = ink; round((W - w) / 2, y, w, ph.s * 1.7, ph.s * .4); x.fillStyle = E.color; x.fillText(ph.l[0], W / 2, y + ph.s * .88); }
  x.restore();
}
/* the picture for one moment, while nothing plays */
let stillN = 0;
async function still(t = E.at) {
  if (E.run || !E.clips.length) return; const me = ++stillN, T = total(); E.at = Math.max(0, Math.min(t, Math.max(0, T - .05))); let left = E.at;
  for (const p of reel()) { const d = p.b - p.a; if (left < d) { if (p.c.v && Math.abs(p.c.v.currentTime - p.a - left) > .03) await seek(p.c.v, p.a + left); if (me === stillN && !E.run) paint(p, left, E.at, lines()); return bar(); } left -= d; }
  if (E.end) endCard(Math.max(.4, left)); else { size(); x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height); } bar();
}
function bar() { const r = $('#edrange'), n = $('#edtime'); if (r && document.activeElement !== r) { r.max = total(); r.value = E.at; } if (n) n.textContent = `${clock(E.at)} of ${clock(total())}`; }

/* ---------- playing it, and recording it ----------
   The file is recorded while the video plays once. The recorder stands still while the next piece gets ready, so a
   slow computer never leaves a gap in the ad. */
let ac = null, bus = null;
const sound = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); } ac.resume?.(); return ac; };
const chan = c => { if (!c.g) { c.g = ac.createGain(); ac.createMediaElementSource(c.v).connect(c.g).connect(bus); } return c.g.gain; };
const ramp = (g, v, s = .02) => { g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(v, ac.currentTime, s); };
const shown = v => new Promise(r => { const w = setTimeout(r, 700), ok = () => { clearTimeout(w); r(); }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(ok) : requestAnimationFrame(() => requestAnimationFrame(ok)); });
const best = () => window.MediaRecorder && cv.captureStream ? TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '' : '';
async function roll(record) {
  const list = reel(), caps = lines(), T = total(), run = E.run = { record, stop: false, hold: document.hidden, t: 0, n: 0 }; let rec = null, src = null, dest = null, late = null; const chunks = [];
  sound(); size(); bus.disconnect(); bus.connect(ac.destination);
  if (record) {
    dest = ac.createMediaStreamDestination(); late = ac.createDelay(1); late.delayTime.value = LAG; bus.connect(late); late.connect(dest); const type = best(), film = cv.captureStream(), secs = Math.max(4, T);
    rec = new MediaRecorder(new MediaStream([...film.getVideoTracks(), ...dest.stream.getAudioTracks()]), { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: Math.min(8e6, Math.round(23e6 * 8 / secs) - 16e4), audioBitsPerSecond: 128e3 });
    rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
  }
  const tune = on => { if (src) { try { src.stop(ac.currentTime + .05); } catch { /* it had ended */ } src = null; } if (!on || !E.music) return; const g = ac.createGain(); g.gain.value = E.loud / 100 * (list.some(p => p.c.talk) ? .45 : 1); if (record || run.t < T - 1.2) g.gain.setTargetAtTime(0, ac.currentTime + Math.max(0, T - run.t - 1), .3); src = ac.createBufferSource(); src.buffer = E.music.buf; src.loop = true; src.connect(g).connect(bus); src.start(0, run.t % E.music.buf.duration); };
  const go = () => { if (rec) { if (rec.state === 'inactive') rec.start(1000); else if (rec.state === 'paused') rec.resume(); } tune(true); }, hold = () => { if (rec?.state === 'recording') rec.pause(); tune(false); };
  /* one piece: `now` says how far into it we are */
  const piece = (d, now, show, on, off) => new Promise(done => {
    let held = false, drew = -1; const start = run.t, step = () => {
      if (run.stop) return done();
      if (run.hold !== held) { held = run.hold; if (held) { off?.(); hold(); } else { on?.(); go(); } }
      if (!held) { const t = now(); run.t = E.at = start + Math.min(t, d); if (t >= d) return done(); const n = performance.now(); if (n - drew > 28) { drew = n; run.n++; show(t); bar(); told(T); if (record && !E.small && run.t > 2 && run.n / run.t < 18) run.slow = run.stop = true; } } // too slow for a smooth picture at full size
      requestAnimationFrame(step);
    }; step();
  });
  const watch = () => { let t = 0, was = performance.now(); return () => { const n = performance.now(); t += Math.min(.1, (n - was) / 1000); was = n; return t; }; };
  try {
    while (run.hold && !run.stop) await wait(200);
    for (const p of list) {
      if (run.stop) break; const c = p.c, base = run.t;
      if (c.v) { const g = chan(c); g.value = 0; await seek(c.v, p.a); await c.v.play(); await shown(c.v); paint(p, 0, base, caps); go(); ramp(g, 1); await piece(p.b - p.a, () => c.v.ended ? 1e9 : Math.max(0, c.v.currentTime - p.a), t => paint(p, t, base + t, caps), () => c.v.play().catch(() => {}), () => c.v.pause()); ramp(g, 0, .008); hold(); c.v.pause(); }
      else { paint(p, 0, base, caps); go(); await piece(p.b - p.a, watch(), t => paint(p, t, base + t, caps)); hold(); }
      run.t = base + p.b - p.a;
    }
    if (E.end && !run.stop) { const base = run.t; endCard(0); go(); await piece(END, watch(), t => endCard(t)); run.t = base + END; }
    if (rec && !run.stop) { if (rec.state === 'paused') rec.resume(); await wait(120); const end = new Promise(r => { rec.onstop = r; }); rec.stop(); await end; return new Blob(chunks, { type: (rec.mimeType || chunks[0]?.type || 'video/mp4').split(';')[0] }); }
  } finally {
    tune(false); if (rec && rec.state !== 'inactive') rec.stop(); for (const p of list) p.c.v?.pause(); bus.disconnect(); const kind = rec?.mimeType || ''; run.kind = kind; E.last = run; E.run = null;
  }
  return null;
}
function told(T) { const t = E.run?.t || 0, p = $('#edprog'), say = `Making the video: ${Math.floor(t)} of ${Math.ceil(T)} seconds`; if (p) p.value = t / T; if (E.run?.record && F.run.eddie && F.run.eddie.t !== say) { F.run.eddie.t = say; FL.paint(); const n = $('#edsay'); if (n) n.textContent = say; } }
document.addEventListener('visibilitychange', () => { if (E.run) E.run.hold = document.hidden; });

/* ---------- Claude picks the words and the look ---------- */
async function stills(max) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), out = [], films = E.clips.filter(q => q.v).length, each = Math.max(1, Math.floor((max - (E.clips.length - films)) / Math.max(1, films)));
  for (const [i, q] of E.clips.entries()) for (let n = 0; n < (q.v ? each : 1) && out.length < max; n++) {
    const t = q.v ? q.from + (q.to - q.from) * (n + .5) / each : 0; if (q.v) await seek(q.v, t); const k = Math.min(1, 768 / Math.max(q.w, q.h)); c.width = q.w * k; c.height = q.h * k; g.drawImage(q.v || q.img, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); if (b) out.push({ i, t, f: new File([b], `clip${i + 1}-${n + 1}.jpg`, { type: 'image/jpeg' }) });
  }
  return out;
}
const choose = () => FL.start('eddie', 'Looking at your clip', async () => {
  const pics = K.cap.img ? await stills(Math.min(6, num(K.cap.img.maxCount) || 1)) : [], c = S.clients[E.who];
  const r = await K.askJSON(`${FL.brain('eddie')}

This is for an ad for ${E.name || 'a local business'}${c ? ` (${[c.trade, c.town].filter(Boolean).join(', ')})` : ''}. ${pics.length ? `The pictures are stills from it, in order: ${pics.map(p => `clip ${p.i + 1}${E.clips[p.i].v ? ` at ${clock(p.t)}` : ', a photo'}`).join('; ')}.` : 'There are no pictures to look at.'}
${E.words.trim() ? `What's said in it: """${E.words.trim().slice(0, 1500)}"""` : 'Nobody wrote down what is said in it.'}${FL.form('eddie').idea ? `\nWhat ${S.me} wants from it: ${FL.form('eddie').idea}` : ''}
Choose:
- "hook": the words on screen for the first 3 seconds, 3 to 8 words. They stop the right person: the problem, the job or the town. Only what the pictures or the words show to be true.
- "look": "plain", "bright", "warm" or "punch", whichever the pictures need.
- "sides": for each clip, in order, where the thing to watch is from left to right, 0 to 100. The sides get cut off when a wide clip becomes a tall ad.
- "line": what the last screen asks people to do, 3 to 6 words. No promises, and "free" only if it was said.
- "tip": one honest sentence on what would make this better the next time they film, or "" if it's good.
Return JSON only: {"hook":"","look":"bright","sides":[50],"line":"","tip":""}`, false, { ...(pics.length ? { images: pics.map(p => p.f) } : {}), cache: false });
  const hook = String(r?.hook || '').trim().slice(0, 80); if (!hook) throw new Error('That came back empty. Try again.');
  E.hook = hook; if (LOOKS[r.look]) E.look = r.look; (Array.isArray(r.sides) ? r.sides : []).forEach((n, i) => { if (E.clips[i] && num(n) != null) E.clips[i].x = Math.max(0, Math.min(100, num(n))); }); if (String(r.line || '').trim()) E.line = String(r.line).trim().slice(0, 60); E.tip = String(r.tip || '').trim().slice(0, 240); E.at = 0;
  return `Picked the first words and the look for ${E.name || 'your clip'}`;
}).then(() => still(0));

/* ---------- the desk ---------- */
const FEW = 'accept="video/*,image/*" multiple', drop = (big, id) => `<label class="${big ? 'eddrop' : 'btn'}" ${big ? 'id="eddrop"' : ''}><input type="file" class="sr" id="${id}" data-edfile="1" ${FEW} ${E.opening || E.run ? 'disabled' : ''}>${big ? `<b>${E.opening ? `<span class="spin"></span> ${esc(E.opening)}` : 'Choose clips or photos'}</b><span class="small mute">Or drop them here. They stay on this device.</span>` : E.opening ? `<span class="spin"></span> ${esc(E.opening)}` : 'Add more'}</label>`;
const tabs = (k, all, name) => `<div class="tabs" role="group" aria-label="${name}">${Object.entries(all).map(([v, q]) => `<button class="sm" data-act="edSet" data-k="${k}" data-v="${v}" aria-pressed="${E[k] === v}" ${E.run?.record ? 'disabled' : ''}>${q[0]}</button>`).join('')}</div>`;
const inp = (k, label, more = '') => `<label>${label}<input data-ed="${k}" id="ed_${k}" value="${esc(E[k])}" ${E.run?.record ? 'disabled' : ''} ${more}></label>`;
function clipRow(c, i) {
  const all = c.v ? pieces(c) : [], wide = c.w / c.h > SHAPES[E.shape][1] / SHAPES[E.shape][2] * 1.12;
  return `<li><div class="spread"><b>${i + 1}. ${esc(c.name.slice(0, 40))}</b><span class="row">${i ? `<button class="sm ghost" data-act="edUp" data-id="${c.id}">Move up</button>` : ''}<button class="sm ghost" data-act="edOut" data-id="${c.id}">Remove</button></span></div>
    ${c.v ? `<p class="small mute">${clock(c.dur)} long.${c.talk ? '' : ' No clear pauses in the sound, so it plays in one go. Set the start and end yourself.'}</p><div class="dkform"><label>Start at <span id="edf_${c.id}">${clock(c.from)}</span><input type="range" min="0" max="${c.dur}" step="0.1" value="${c.from}" data-edc="from" data-id="${c.id}"></label><label>End at <span id="edo_${c.id}">${clock(c.to)}</span><input type="range" min="0" max="${c.dur}" step="0.1" value="${c.to}" data-edc="to" data-id="${c.id}"></label></div>${all.length > 1 ? `<p class="small mute">Tap a piece to leave it out.</p><div class="jvchips edpieces">${all.map(p => `<button class="chip" data-act="edPiece" data-id="${c.id}" data-k="${p.k}" aria-pressed="${!c.off.has(p.k)}">${clock(p.a)} to ${clock(p.b)}</button>`).join('')}</div>` : ''}` : '<p class="small mute">A photo. It shows for 2.5 seconds with a slow zoom.</p>'}
    ${wide && E.fit === 'fill' ? `<label>What to keep in the picture, left to right<input type="range" min="0" max="100" value="${c.x}" data-edc="x" data-id="${c.id}"></label>` : ''}</li>`;
}
function desk() {
  if (!E.clips.length) return sec('Give him a clip', `${drop(true, 'edfile')}<ul class="edtips"><li>Hold the phone upright and stand close.</li><li>Best first shot: the worst "before", or the best "after".</li><li>Before and after photos work too. He turns them into a video.</li></ul>`);
  const T = total(), rec = E.run?.record, films = E.clips.some(c => c.talk), type = best(), cs = Object.values(S.clients), long = T > 31;
  return `<section class="dksec edwrap"><div class="edview"><div id="edstage" data-shape="${E.shape}"></div>
      <label class="sr" for="edrange">Where in the video</label><input type="range" id="edrange" min="0" max="${T}" step="0.05" value="${E.at}" ${E.run ? 'disabled' : ''}>
      <div class="row"><button data-act="${E.run ? 'edStop' : 'edPlay'}" ${E.opening ? 'disabled' : ''}>${E.run ? 'Stop' : 'Play it'}</button><span class="small mute" id="edtime">${clock(E.at)} of ${clock(T)}</span></div>
      ${rec ? `<progress id="edprog" max="1" value="0"></progress><p class="small" id="edsay" aria-live="polite">Making the video…</p><p class="small mute">Keep this tab in front. It takes as long as the video is.</p>` : `<button class="go" data-act="edMake" ${!type || !reel().length || E.opening || F.run.eddie ? 'disabled' : ''}>Make the video (${Math.round(T)} seconds)</button>${type ? '' : '<p class="note warn">This browser can\'t record video. Open KBP HQ in Chrome or Safari on a computer.</p>'}${long ? `<p class="note warn">${Math.round(T)} seconds is long. Under 30 gets watched. Leave out a piece or two.</p>` : ''}`}
      ${E.out && !rec ? `<div class="edout"><b>Your video is ready.</b><video controls playsinline src="${E.out.url}"></video><p class="small mute">${E.out.mb} MB, ${clock(E.out.secs)}</p>${E.out.ok ? '' : `<p class="note warn">This browser made a ${esc(E.out.ext.toUpperCase())} file that Facebook may turn down. Chrome or Safari on a Mac or Windows computer makes the right kind.</p>`}<button class="go" data-act="edSave" ${K.cap.dl ? '' : 'disabled'}>Save the video</button><p class="small mute">Then pick it in Meta Ads Manager as the video of a new ad.</p></div>` : ''}</div>
    <div class="edset"><fieldset ${rec ? 'disabled' : ''}>
      <label>Whose ad is it?<select data-ed="who" id="ed_who">${cs.map(c => `<option value="${esc(c.id)}" ${E.who === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="" ${E.who === '' ? 'selected' : ''}>${esc(S.settings.agency)} (our own)</option><option value="-" ${E.who === '-' ? 'selected' : ''}>Somebody else</option></select></label>
      <label>What do they say in it?<textarea data-ed="words" id="ed_words" rows="3" placeholder="Type the words. They become the captions.">${esc(E.words)}</textarea></label>
      ${E.words.trim() ? '' : '<p class="small mute">Most people watch with the sound off, so don\'t skip this one.</p>'}
      ${inp('hook', 'First words on the screen', 'maxlength="80" placeholder="Roof leaking again?"')}
      <div class="row"><button data-act="edChoose" ${F.run.eddie || E.run || !K.cap.sample ? 'disabled' : ''}>${F.run.eddie && !rec ? '<span class="spin"></span> Looking…' : 'Let Eddie pick the words and look'}</button></div>${E.tip ? `<p class="note"><b>Next time:</b> ${esc(E.tip)}</p>` : ''}
      <p class="edl">Where it runs</p>${tabs('shape', SHAPES, 'Where it runs')}
      <details class="plain" data-edd="cut" ${F.form.eddie?.cut ? 'open' : ''}><summary>Clips and cuts</summary>${films ? `<label class="check"><input type="checkbox" data-ed="tight" ${E.tight ? 'checked' : ''}> Cut the pauses</label>` : ''}<ol class="edclips">${E.clips.map(clipRow).join('')}</ol>${E.clips.length < MAX ? drop(false, 'edmore') : ''}</details>
      <details class="plain" data-edd="look" ${F.form.eddie?.look ? 'open' : ''}><summary>Look and captions</summary><p class="edl">Picture</p>${tabs('look', LOOKS, 'Picture')}<p class="edl">Captions</p>${tabs('caps', CAPS, 'Captions')}<p class="edl">When the clip is wider than the ad</p>${tabs('fit', { fill: ['Fill the screen'], whole: ['Show all of it'] }, 'Fit')}</details>
      <details class="plain" data-edd="end" ${F.form.eddie?.end ? 'open' : ''}><summary>Last screen</summary><label class="check"><input type="checkbox" data-ed="end" ${E.end ? 'checked' : ''}> End on a screen with the name and number</label><div class="dkform">${inp('name', 'Name', 'maxlength="60"')}${inp('line', 'What to do', 'maxlength="60"')}${inp('phone', 'Phone', 'maxlength="30"')}<label>Their color<input type="color" data-ed="color" value="${esc(E.color)}"></label></div></details>
      <details class="plain" data-edd="music" ${F.form.eddie?.music ? 'open' : ''}><summary>Music</summary><div class="row"><label class="btn"><input type="file" class="sr" id="edmusic" accept="audio/*">${E.music ? 'Change it' : 'Choose a song'}</label>${E.music ? `<span class="small">${esc(E.music.name.slice(0, 40))}</span><button class="sm ghost" data-act="edQuiet">Remove</button>` : ''}</div>${E.music ? `<label>How loud<input type="range" min="5" max="100" value="${E.loud}" data-ed="loud"></label>` : ''}<p class="small mute">Only songs you may use in an ad. <a href="https://www.facebook.com/sound/collection/" target="_blank" rel="noopener">Facebook's sound collection</a> is free.</p></details>
    </fieldset></div></section>`;
}
Object.assign(FL.by('eddie'), {
  skill: `- The first two seconds decide. Open on the worst "before" or the best "after", never on a logo.
- Cut every pause. 15 to 30 seconds is plenty.
- Captions, always. Most people watch with the sound off.
- Fill the screen: tall for Reels and Stories, 4 by 5 for the feed.
- End on one thing to do, with the phone number big.
- Real footage only. Light and color can change. Nobody's face, words or work gets changed.`,
  tips: ['What should I film at a job tomorrow?', 'Give me a 20 second script for a roofer'], can: 'the buttons in your workspace do the cutting.',
  state() { return E.clips.length ? E.out ? { s: 'idle', t: `Your ${Math.round(E.out.secs)}-second video is ready to save.` } : { s: 'idle', t: `Has ${plural(E.clips.length, 'clip')} open, ${Math.round(total())} seconds cut.` } : { s: 'idle', t: 'Hand him a clip from your phone.' }; },
  body: desk,
  facts() { return E.clips.length ? `Open now: ${E.clips.map(c => `${c.name}, ${c.kind}, ${Math.round(c.dur)} seconds`).join('; ')}. The cut is ${Math.round(total())} seconds for ${SHAPES[E.shape][0]}. For ${E.name}. First words: "${E.hook}". Said in it: "${E.words.slice(0, 900)}". Last screen: ${E.line}, ${E.phone}` : 'No clip is open.'; }
});

/* ---------- buttons ---------- */
function whose(id) { const c = S.clients[id]; E.who = id; Object.assign(E, c ? { name: c.name, phone: c.phone || '', line: 'Call for a quote', color: '#1457d9' } : id === '' ? { name: S.settings.agency, phone: S.settings.phone || '', line: 'Book a free call', color: '#d81560' } : { name: '', phone: '', line: 'Call for a quote', color: '#1457d9' }); }
async function add(files) {
  const all = [...files].filter(f => /^(video|image)\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name)).slice(0, MAX - E.clips.length); if (!all.length || E.opening || E.run) { if (!all.length) toast('Choose a video or a photo.', true); return; }
  if (E.who === null) whose(Object.keys(S.clients)[0] || '');
  for (const [i, f] of all.entries()) { E.opening = `Opening ${all.length > 1 ? `${i + 1} of ${all.length}` : 'it'}…`; K.refresh(); try { E.clips.push(await open(f)); } catch (e) { toast(e.message, true); } }
  E.opening = ''; clean(); K.refresh();
}
const clean = () => { if (E.out) { URL.revokeObjectURL(E.out.url); E.out = null; } }, find = id => E.clips.find(c => c.id === id), redraw = () => { clean(); K.refresh(); };
Object.assign(K.acts, {
  edPlay: async () => { if (E.run || !reel().length) return; sound(); const p = roll(false); K.refresh(); try { await p; } catch (e) { toast('It stopped: ' + (e?.message || e), true); } E.at = 0; K.refresh(); },
  edStop: () => { if (E.run) E.run.stop = true; },
  edMake: () => {
    if (E.run || !reel().length) return; sound(); clean(); const secs = total(), who = E.name || 'your clip';
    return FL.start('eddie', 'Making the video', async () => {
      await document.fonts.load(`800 80px "Inter Tight"`).catch(() => {}); let p = roll(true); K.refresh(); let b = await p; if (!b && E.last?.slow) { E.small = true; p = roll(true); K.refresh(); b = await p; } if (!b) return '';
      if (b.size < 2000) throw new Error('The recording came out empty. Keep this tab in front and try again.');
      const ext = /mp4/.test(b.type) ? 'mp4' : 'webm'; E.out = { blob: b, url: URL.createObjectURL(b), ext, secs, mb: (b.size / 1e6).toFixed(1), ok: ext === 'mp4' && !/vp0?9|av01/.test(E.last?.kind || '') }; E.at = 0;
      return `Made a ${Math.round(secs)}-second video for ${who}`;
    }).then(() => K.refresh());
  },
  edSave: async () => { const o = E.out; if (!o || !K.cap.dl) return; try { await K.cap.dl.save({ filename: `${(E.name || 'ad').replace(/[^\w &'-]+/g, '')} ${E.shape === 'tall' ? 'reel' : E.shape}.${o.ext}`, data: o.blob }); toast('Saved. Look in your downloads.'); } catch (e) { if (e?.code !== 'declined') toast('Couldn\'t save it: ' + (e?.message || e?.code), true); } },
  edChoose: choose, edQuiet: () => { E.music = null; redraw(); },
  edSet: d => { if (E.run?.record) return; E[d.k] = d.v; redraw(); },
  edPiece: d => { const c = find(d.id); if (!c) return; if (!c.off.delete(d.k)) c.off.add(d.k); redraw(); },
  edUp: d => { const i = E.clips.findIndex(c => c.id === d.id); if (i > 0) { E.clips.splice(i - 1, 0, E.clips.splice(i, 1)[0]); redraw(); } },
  edOut: d => { const c = find(d.id); if (!c || E.run) return; E.clips = E.clips.filter(q => q !== c); if (c.v) { c.v.pause(); URL.revokeObjectURL(c.v.src); } c.img?.close?.(); E.at = 0; redraw(); }
});
let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(() => still(), 120); };
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset || {};
  if (el.id === 'edrange') { still(num(el.value) || 0); return; }
  if (d.ed && !/^(who|tight|end)$/.test(d.ed)) { E[d.ed] = d.ed === 'loud' ? num(el.value) : el.value; clean(); later(); }
  if (d.edc) { const c = find(d.id), v = num(el.value) || 0; if (!c) return; if (d.edc === 'from') c.from = Math.min(v, c.to - .5); else if (d.edc === 'to') c.to = Math.max(v, c.from + .5); else c.x = v; const n = $(`#ed${d.edc === 'from' ? 'f' : 'o'}_${c.id}`); if (n && d.edc !== 'x') n.textContent = clock(c[d.edc]); clean(); later(); }
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.edd; if (k) FL.form('eddie')[k] = e.target.open; }, true);
for (const t of ['dragover', 'drop']) document.addEventListener(t, e => { if (S.view !== 'eddie' || !e.dataTransfer?.types?.includes('Files')) return; e.preventDefault(); if (t === 'drop') add(e.dataTransfer.files); });
K.change.push(el => {
  const d = el.dataset || {};
  if (d.edfile) { add(el.files); el.value = ''; return true; }
  if (el.id === 'edmusic') { const f = el.files[0]; if (f) f.arrayBuffer().then(b => sound().decodeAudioData(b)).then(buf => { E.music = { name: f.name, buf }; redraw(); }, () => toast('That song didn\'t open. Use an MP3.', true)); el.value = ''; return true; }
  if (d.ed === 'who') { whose(el.value); redraw(); return true; }
  if (d.ed === 'tight' || d.ed === 'end') { E[d.ed] = el.checked; redraw(); return true; }
  if (d.ed || d.edc || el.id === 'edrange') { if (el.id !== 'edrange' && el.type !== 'text' && el.tagName !== 'TEXTAREA') redraw(); return true; }
  return false;
});
/* the picture itself outlives every redraw of the page around it */
K.after.push(v => { if (v !== 'eddie') { if (E.run && !E.run.record) E.run.stop = true; return; } const s = $('#edstage'); if (s) { s.replaceChildren(cv); if (!E.run) document.fonts.load('800 80px "Inter Tight"').then(() => still(), () => still()); } });
K.editor = { E, add, reel, total, lines, pieces, listen, roll, still, best };
});
