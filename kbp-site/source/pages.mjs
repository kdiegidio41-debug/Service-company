// Writes the pages around the site's code: node pages.mjs ../public https://kbp-agency.pages.dev
import { readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
const [out, site] = [process.argv[2], process.argv[3].replace(/\/$/, '')];
const { css, js } = JSON.parse(readFileSync(`${out}/build.json`, 'utf8')); const { k, logo } = JSON.parse(readFileSync(new URL('words.json', import.meta.url), 'utf8'));
const e = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ld = JSON.stringify(k.ld).replaceAll('http://localhost:4180', site).replace(/</g, '\\u003c');
const code = readFileSync(out + js, 'utf8'); const styles = readFileSync(out + css, 'utf8');
const hero = code.match(/src:`(\/assets\/pic-[0-9a-f]+\.webp)`,alt:``,width:1200,height:880/)[1];
const font = n => styles.match(new RegExp(`font-family:${n};src:url\\((/assets/[^)]+)\\)`))[1];
const page = ({ title, about, path, big = title, share = { file: 'og.jpg', says: k.big }, more = '', body = '' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(about)}">
<link rel="canonical" href="${site}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="KBP Agency">
<meta property="og:url" content="${site}${path}">
<meta property="og:title" content="${e(big)}">
<meta property="og:description" content="${e(about)}">
<meta property="og:image" content="${site}/${share.file}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${e(share.says)} KBP Agency.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b1b3a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/touch-icon.png">
<link rel="preload" href="${font('Libre Franklin Variable')}" as="font" type="font/woff2" crossorigin>
${more}<link rel="stylesheet" href="${css}">
<script type="module" src="${js}"></script>
</head>
<body id="top">
<div id="app"></div>
<noscript>${body}</noscript>
</body>
</html>
`;
const reach = `<p><a href="${e(k.book)}">Book a call</a>, text or call <a href="tel:${k.contact.phoneE164}">${k.contact.phone}</a>, or email <a href="mailto:${k.contact.email}">${k.contact.email}</a>.</p>`;
writeFileSync(`${out}/index.html`, page({ title: k.title, about: k.body, path: '/', big: k.big, more: `<link rel="preload" href="${hero}" as="image" type="image/webp" fetchpriority="high">\n<script type="application/ld+json">${ld}</script>\n`, body: `<main class="wrap privacy"><h1>${e(k.big)}</h1><p>${e(k.body)}</p>${reach}</main>` }));
const realtors = { title: 'Facebook ads for real estate teams | KBP Agency', big: 'Meet homeowners near you before they list.', about: 'Facebook and Instagram ads for real estate teams, anywhere in the U.S. See two sample ads with your town and your team on them, then pick a time for a call.' };
if (!code.includes(realtors.title)) throw Error('the realtor page has another title in realtors.js');
writeFileSync(`${out}/realtors.html`, page({ ...realtors, path: '/realtors', share: { file: 'og-realtors.jpg', says: realtors.big }, body: `<main class="wrap privacy"><h1>${e(realtors.big)}</h1><p>${e(realtors.about)}</p>${reach}</main>` }));
writeFileSync(`${out}/_redirects`, ['realtor', 'realestate', 'real-estate', 'agents'].map(x => `/${x} /realtors 301`).join('\n') + '\n');
writeFileSync(`${out}/privacy.html`, page({ title: 'Privacy | KBP Agency', about: 'What KBP Agency collects on this site, what we use it for, and how to have it deleted.', path: '/privacy', body: `<main class="wrap privacy"><h1>Privacy</h1><p>Turn on JavaScript to read this page, or email <a href="mailto:${k.contact.email}">${k.contact.email}</a> and we'll send it to you.</p></main>` }));
writeFileSync(`${out}/404.html`, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found | KBP Agency</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${css}">
<style>body{min-height:100vh;display:grid;place-content:center;gap:1.25rem;padding:1.5rem;background:#0b1b3a;color:#fff;text-align:center}h1{font-size:2.25rem;font-weight:800;line-height:1.1}</style>
</head>
<body>
<h1>That page isn't here.</h1>
<p><a class="btn" href="/">Go to KBP Agency</a></p>
</body>
</html>
`);
// The round mark out of the logo.
const mark = logo.match(/<circle[^>]*><\/circle><g[\s\S]*?<\/g>/)[0];
writeFileSync(`${out}/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44">${mark}</svg>\n`);
writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\n`);
writeFileSync(`${out}/_headers`, `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none'
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`);
rmSync(`${out}/build.json`);
console.log(readdirSync(out).join('  '));
