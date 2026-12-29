/* Draws both ad pictures again: node kbp-ads/source/make.cjs (needs Playwright, and Python with numpy and Pillow) */
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const here = __dirname, site = path.resolve(here, '../../kbp-site/public/fonts'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kbp-ads-'));
(async () => {
  execFileSync('python3', [path.join(here, 'wall.py')], { cwd: tmp });
  const data = f => `data:${f.endsWith('.png') ? 'image/png' : 'font/woff2'};base64,${fs.readFileSync(f).toString('base64')}`;
  const css = fs.readFileSync(path.join(here, 'ads.css'), 'utf8').replace(/url\(\.\.\/\.\.\/kbp-site\/public\/fonts\/([\w-]+\.woff2)\)/g, (m, f) => `url(${data(path.join(site, f))})`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const n of ['you-stopped', 'book-spring']) {
    const html = fs.readFileSync(path.join(here, n + '.html'), 'utf8').replace('<link rel="stylesheet" href="ads.css">', () => `<style>${css}</style>`).replace(/url\((color|shade|wear)\.png\)/g, (m, f) => `url(${data(path.join(tmp, f + '.png'))})`);
    await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(here, '..', n + '.jpg'), type: 'jpeg', quality: 93 });
  }
  await b.close();
})();
