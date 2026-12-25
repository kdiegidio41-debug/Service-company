#!/usr/bin/env node
// Renders a video's frames in headless Chromium.
//   node tools/render.js <id>                    every frame -> out/<id>/frames
//   node tools/render.js <id> --times 1,5.5,20   just those moments -> out/<id>/stills (for checking)
//   node tools/render.js <id> --tags 1           no pictures: lists labels that are cut off, or cover the caption, the headline or each other
//                                                (add --times 3,9.5 to print where each label sits at those moments)
//   node tools/render.js <id> --flicker 1        no pictures: finds surfaces that flicker through each other, and names them
//   node tools/render.js <id> --pops 1           no pictures: finds things that blink in or out, or jump, in the middle of a shot
// Options: --w 720 --h 1280 --fps 30 --workers 3 --resume 1 (keep frames already rendered; only use if the scene hasn't changed)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };

function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(ROOT, path.normalize(rel));
      if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

function parseArgs() {
  const a = process.argv.slice(2);
  const opt = { id: a[0], w: 720, h: 1280, fps: 30, workers: 3, times: null, resume: 0, tags: 0, flicker: 0, pops: 0 };
  for (let i = 1; i < a.length; i += 2) {
    const k = a[i].replace(/^--/, ''), v = a[i + 1];
    if (k === 'times') opt.times = v.split(',').map(Number); else opt[k] = Number(v);
  }
  if (!opt.id) { console.error('usage: render.js <video-id> [--times 1,2,3] [--w 720 --h 1280 --fps 30 --workers 3]'); process.exit(2); }
  return opt;
}

async function worker(port, opt, frames, dir, k) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: opt.w, height: opt.h }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('[page error]', e.message));
    page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
    await page.goto(`http://127.0.0.1:${port}/engine/stage.html?video=${opt.id}&w=${opt.w}&h=${opt.h}`);
    await page.waitForFunction('window.ready === true || !!window.failed', null, { timeout: 180000 });
    const failed = await page.evaluate('window.failed');
    if (failed) throw new Error(failed);
    const t0 = Date.now();
    for (let n = 0; n < frames.length; n++) {
      const f = frames[n];
      await page.evaluate(t => window.renderAt(t), f.t);
      await page.screenshot({ path: path.join(dir, f.name), type: 'jpeg', quality: 93 });
      if (k === 0 && n > 0 && n % 120 === 0) {
        const per = (Date.now() - t0) / n;
        console.log(`  worker 0: ${n}/${frames.length} frames, about ${Math.round(per * (frames.length - n) / 60000 * 10) / 10} min left`);
      }
    }
  } finally {
    await browser.close();
  }
}

// Walks through the whole video without drawing it and lists every label that a viewer couldn't read.
async function checkTags(port, opt) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: opt.w, height: opt.h }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('[page error]', e.message));
    await page.goto(`http://127.0.0.1:${port}/engine/stage.html?video=${opt.id}&w=${opt.w}&h=${opt.h}`);
    await page.waitForFunction('window.ready === true || !!window.failed', null, { timeout: 180000 });
    const failed = await page.evaluate('window.failed'); if (failed) throw new Error(failed);
    if (opt.times) {  // just say where each label is at those moments
      for (const t of opt.times) for (const g of await page.evaluate(t => window.tagsAt(t), t)) console.log(`    ${t.toFixed(1)}s  "${g.text}"  across ${Math.round(g.l * 100)}-${Math.round(g.r * 100)}%  down ${Math.round(g.t * 100)}-${Math.round(g.b * 100)}%`);
      return;
    }
    const { steps, hookUntil, nextFrom } = await page.evaluate(() => {
      const steps = []; for (let i = 0; i / 10 < window.duration; i++) steps.push({ t: i / 10, tags: window.tagsAt(i / 10) });
      return { steps, hookUntil: window.hookUntil, nextFrom: window.nextFrom };
    });
    const found = new Map(), hit = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const add = (t, tag, issue, amount) => {
      const key = `${tag.text}|${issue}`, list = found.get(key) || [], last = list[list.length - 1];
      if (last && t - last.to < 0.25) { last.to = t; last.amount = Math.max(last.amount, amount); } else list.push({ from: t, to: t, amount });
      found.set(key, list);
    };
    let seen = new Set();
    for (const { t, tags } of steps) for (const g of tags) {
      seen.add(g.text);
      const area = (g.r - g.l) * (g.b - g.t), inside = hit(g, { l: 0, r: 1, t: 0, b: 1 });
      if (inside < area * 0.985) add(t, g, 'is cut off', 1 - inside / area);  // 100% = fully off screen
      const cap = hit(g, { l: 0.36, r: 0.64, t: 0.45, b: 0.5 }) / area; if (cap > 0.12) add(t, g, 'covers the caption', cap);
      const head = t < hookUntil - 0.2 || t > nextFrom ? hit(g, { l: 0.08, r: 0.92, t: 0.13, b: 0.32 }) / area : 0; if (head > 0.12) add(t, g, t > nextFrom ? 'is behind the end card' : 'is behind the headline', head);
      if (g.t > 0.84 && inside > area * 0.5) add(t, g, 'is low, under TikTok\'s text', 1);
      for (const o of tags) if (o !== g && o.text < g.text) { const k = hit(g, o) / Math.min(area, (o.r - o.l) * (o.b - o.t)); if (k > 0.12) add(t, g, `overlaps "${o.text}"`, k); }
    }
    const rows = [...found].flatMap(([key, list]) => { const [text, issue] = key.split('|'); return list.filter(x => x.to - x.from >= 0.15).map(x => ({ text, issue, ...x })); }).sort((a, b) => a.from - b.from);
    console.log(`  ${opt.id}: ${seen.size} labels, ${rows.length ? rows.length + ' to look at' : 'all readable'}`);
    for (const r of rows) console.log(`    ${r.from.toFixed(1)}-${r.to.toFixed(1)}s  "${r.text}" ${r.issue} (${Math.round(r.amount * 100)}%)`);
  } finally { await browser.close(); }
}

// Looks for surfaces that flicker through each other, four times a second through the whole video.
async function checkFlicker(port, opt) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('[page error]', e.message));
    await page.goto(`http://127.0.0.1:${port}/engine/stage.html?video=${opt.id}&w=360&h=640`);
    await page.waitForFunction('window.ready === true || !!window.failed', null, { timeout: 180000 });
    const failed = await page.evaluate('window.failed'); if (failed) throw new Error(failed);
    const total = await page.evaluate('window.duration'), runs = [];
    for (const t of opt.times || Array.from({ length: Math.floor(total * 4) }, (_, i) => i / 4 + 0.05)) {
      const f = await page.evaluate(t => window.fightsAt(t), t); if (!f) continue;
      const r = runs[runs.length - 1];
      if (r && t - r.to < 0.6 && Math.hypot(r.x - f.x, r.y - f.y) < 0.25) { r.to = t; if (f.share > r.share) Object.assign(r, f); } else runs.push({ from: t, to: t, ...f });
    }
    console.log(`  ${opt.id}: ${runs.length ? runs.length + ' places flicker' : 'no flicker'}`);
    for (const r of runs) console.log(`    ${r.from.toFixed(1)}-${r.to.toFixed(1)}s  ${(r.share * 100).toFixed(2)}% of the picture, ${Math.round(r.x * 100)}% across, ${Math.round(r.y * 100)}% down: ${r.what}`);
  } finally { await browser.close(); }
}

// Plays the whole video at a tiny size and lists the moments when part of the picture changes in a single frame without a cut.
async function checkPops(port, opt) {
  const P = Math.max(1, opt.workers), parts = await Promise.all(Array.from({ length: P }, async (_, k) => {
    const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    try {
      const page = await browser.newPage({ viewport: { width: 108, height: 192 }, deviceScaleFactor: 1 });
      page.on('pageerror', e => console.error('[page error]', e.message));
      await page.goto(`http://127.0.0.1:${port}/engine/stage.html?video=${opt.id}&w=108&h=192`);
      await page.waitForFunction('window.ready === true || !!window.failed', null, { timeout: 180000 });
      const failed = await page.evaluate('window.failed'); if (failed) throw new Error(failed);
      const n = Math.ceil(await page.evaluate('window.duration') * opt.fps), a = Math.floor(k * n / P), b = Math.floor((k + 1) * n / P);
      const rows = await page.evaluate(([a, b, f]) => window.popsIn(a, b, f), [Math.max(0, a - 4), Math.min(n - 1, b + 4), opt.fps]);
      return rows.filter(r => r.i > a && r.i <= b);
    } finally { await browser.close(); }
  }));
  const rows = parts.flat().sort((a, b) => a.i - b.i), hits = rows.filter((r, k) => {
    const near = [k - 2, k - 1, k + 1, k + 2].map(j => rows[j]).filter(q => q && !q.cut).map(q => q.share).sort((a, b) => b - a);
    r.late = rows.slice(Math.max(0, k - 10), k).some(q => q.cut);
    r.bad = r.late && (!!r.what || r.share > 0.04);      // something switched on or off right after a cut: the scene changed later than the camera
    return !r.cut && r.share > (r.late ? 0.012 : 0.025) && r.share > 3 * (near[1] ?? 0);
  });
  console.log(`  ${opt.id}: ${rows.filter(r => r.cut).length} cuts, ${hits.length ? hits.length + ' pops to look at' : 'nothing pops'}`);
  for (const r of hits) console.log(`    ${(r.i / opt.fps).toFixed(2)}s  ${(r.share * 100).toFixed(1)}% of the picture, ${Math.round(r.x * 100)}% across, ${Math.round(r.y * 100)}% down${r.what ? ': ' + r.what : ''}${r.bad ? '  <- RIGHT AFTER A CUT: give that cut offset: 0' : ''}`);
}

(async () => {
  const opt = parseArgs();
  if (opt.pops) { const srv = await serve(); try { await checkPops(srv.address().port, opt); } finally { srv.close(); } return; }
  if (opt.flicker) { const srv = await serve(); try { await checkFlicker(srv.address().port, opt); } finally { srv.close(); } return; }
  if (opt.tags) { const srv = await serve(); try { await checkTags(srv.address().port, opt); } finally { srv.close(); } return; }
  const out = path.join(ROOT, 'out', opt.id);
  const timeline = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json'), 'utf8'));
  let frames, dir;
  if (opt.times) {
    dir = path.join(out, 'stills');
    frames = opt.times.map((t, i) => ({ t, name: `s${String(i).padStart(2, '0')}_${t.toFixed(2)}.jpg` }));
  } else {
    dir = path.join(out, 'frames');
    const total = Math.ceil(timeline.duration * opt.fps);
    frames = Array.from({ length: total }, (_, i) => ({ t: i / opt.fps, name: `f${String(i).padStart(5, '0')}.jpg` }));
  }
  if (opt.resume && !opt.times && fs.existsSync(dir)) {
    const before = frames.length;
    frames = frames.filter(f => { const p = path.join(dir, f.name); return !(fs.existsSync(p) && fs.statSync(p).size > 0); });
    console.log(`  resuming: ${before - frames.length} frames already done, ${frames.length} to go`);
  } else {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
  const srv = await serve();
  const port = srv.address().port;
  const P = Math.max(1, Math.min(opt.workers, frames.length));
  const t0 = Date.now();
  try {
    await Promise.all(Array.from({ length: P }, (_, k) => worker(port, opt, frames.filter((_, i) => i % P === k), dir, k)));
  } finally {
    srv.close();
  }
  console.log(`  rendered ${frames.length} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${path.relative(ROOT, dir)}`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
