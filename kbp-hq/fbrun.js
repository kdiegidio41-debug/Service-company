/* The weekday Facebook run, for node. It has no network and no database in it. It reads a folder with
   KBP HQ's collections saved as <folder>/<collection>/<id>.json, says which owners to look up, then checks
   what was found and writes the documents to save. leadlib.js goes in front of this file, so the run picks
   people exactly the way the app does:  cat leadlib.js fbrun.js > run.js
     node run.js pick <folder>                 who to look up, as JSON. Also saved as <folder>/picks.json
     node run.js check <folder> <found.json>   what to fix, or which files to save
   A time like 2026-12-28T13:45:00-05:00 as the last word pretends it's that moment, for tests. */
(() => {
'use strict';
const fs = require('fs'), path = require('path'), L = globalThis.KBP_LIB, a = process.argv.slice(2);
const now = /^\d{4}-\d\d-\d\dT/.test(a[a.length - 1] || '') ? Date.parse(a.pop()) : Date.now(), [cmd, dir, file] = a;
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), done = (x, code = 0) => { console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 1)); process.exit(code); };
const col = c => { const d = path.join(dir, c); return !fs.existsSync(d) ? {} : Object.fromEntries(fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), { ...read(path.join(d, f)), id: f.slice(0, -5) }])); };
const off = L.holiday(day) || { '12-24': 'Christmas Eve', '12-31': 'New Year\'s Eve' }[day.slice(5)] || ([0, 6].includes(new Date(day + 'T12:00:00Z').getUTCDay()) ? 'the weekend' : '');

function leads() {
  const newest = Object.fromEntries(Object.entries(col('stock')).sort(([, x], [, y]) => String(y.day).localeCompare(String(x.day))).slice(0, 14)), no = new Set(Object.values(col('suppress')).map(x => x.email));
  return Object.values(L.withWorked(L.fromStock(newest, col('meta').settings?.skip).map, col('leads'), col('prep'))).filter(l => !no.has(String(l.email || '').toLowerCase().trim()));
}
function pick() {
  if (off) done(`STOP: it's ${off}.`);
  const all = leads(), people = col('people'), used = new Set(), out = { day, people: {} };
  for (const who of L.PEOPLE) {
    if (!people[who]) continue;
    const s = { trades: [], where: '', n: 10, on: true, ...(people[who].fb || {}) }, have = all.filter(l => L.fbReady(l, who, now) && L.fbFits(l, s)).length, need = (L.num(s.n) || 10) - have;
    if (!s.on || need < 1) { out.people[who] = { need: 0, why: s.on ? `${have} are lined up already` : 'switched off' }; continue; }
    const some = L.fbNext(all, { who, set: s, now }).filter(l => !used.has(l.id)).slice(0, Math.ceil(need * 1.7) + 1); // about one in three has no page
    for (const l of some) used.add(l.id);
    out.people[who] = { need, look_up: some.map(l => ({ id: l.id, ...L.fbFacts(l, who), state: l.state || '', phone: l.phone || '', ...(L.fbPage(l.fb) ? { known_page: L.fbPage(l.fb) } : {}) })) };
  }
  fs.writeFileSync(path.join(dir, 'picks.json'), JSON.stringify(out, null, 1));
  if (!Object.values(out.people).some(p => p.look_up?.length)) done('STOP: nobody to look up. ' + (Object.entries(out.people).map(([k, p]) => `${k}: ${p.why || 'nobody left who fits'}.`).join(' ') || 'Nobody has opened KBP HQ yet.'));
  done(out);
}

/* a message has to be short, true and theirs. Numbers in it must be ones we were given */
const NOTSAY = [[/https?:|www\.|\.com\b/i, 'has a link'], [/[$%]|\bprice|\bcost/i, 'talks about money'], [/google/i, 'mentions Google'], [/guarantee|promise|results|more leads/i, 'promises something'], [/[—–]/, 'has a long dash'], [/!.*!/s, 'has more than one exclamation mark'],
  [/your page|your facebook|your website|your ads|came across|stumbled|noticed|i saw/i, 'claims we looked at them'], [/hope this (finds|message)|reach(ing)? out|quick question|elevate|boost|unlock|take your .{0,20}to the next/i, 'sounds like a template']];
function wrong(x, f, who, seen) {
  const t = String(x.message || '').trim(), g = String(x.again || '').trim(), n = s => s.split(/\s+/).filter(Boolean).length, bad = [];
  if (!L.fbPage(x.facebook)) bad.push('facebook is not a link to a page'); else if (seen.has(L.fbPage(x.facebook).toLowerCase())) bad.push('that page is already used for another business');
  if (!/^(phone|town)$/.test(x.match || '')) bad.push('match must be "phone" or "town"');
  if (n(t) < 20 || n(t) > 55) bad.push(`message has ${n(t)} words, not 20 to 55`);
  if (!new RegExp(`^Hi${f.first_name ? ' ' + f.first_name : ''}[,.!]`).test(t)) bad.push(`message must start with "Hi${f.first_name ? ' ' + f.first_name : ''},"`);
  if (!t.includes(who) || !t.includes('KBP Agency')) bad.push(`message must say that it's ${who} with KBP Agency`);
  if (!t.endsWith('?')) bad.push('message must end with one easy question');
  if (!f.called && /\bcalled\b|missed you|tried you/i.test(t + g)) bad.push('says we called, and nobody did');
  if (n(g) < 6 || n(g) > 40) bad.push(`again has ${n(g)} words, not 6 to 40`);
  const given = new Set([f.reviews, f.stars, 2, ...String(f.business + ' ' + (x.about || '')).match(/\d+(\.\d+)?/g) || []].map(String)), odd = (t + ' ' + g).match(/\d+(\.\d+)?/g)?.filter(d => !given.has(d));
  if (odd?.length) bad.push(`has a number nobody gave you: ${odd.join(', ')}`);
  for (const [re, why] of NOTSAY) if (re.test(t) || re.test(g)) bad.push(why);
  return bad;
}
function check() {
  const picks = read(path.join(dir, 'picks.json')), found = read(file), have = col('prep'), problems = [], files = [], out = path.join(dir, 'out'), all = leads();
  const seen = new Set(all.map(l => l.fbg?.url || l.fbp?.url).filter(Boolean).map(u => u.toLowerCase())), said = new Set();
  for (const [who, list] of Object.entries(found)) {
    const p = picks.people[who]; if (!p?.look_up) { problems.push(`${who} is not in picks.json`); continue; }
    const by = Object.fromEntries(p.look_up.map(x => [x.id, x])), ids = new Set(), owners = [], none = [];
    for (const x of list) {
      const f = by[x.id], name = `${who}, ${f?.business || x.id}`; if (!f) { problems.push(`${name}: that id is not in picks.json`); continue; }
      if (ids.has(x.id)) { problems.push(`${name}: listed twice`); continue; } ids.add(x.id);
      if (!x.facebook) { none.push({ phone: f.phone, name: f.business, ...(x.closed === true ? { closed: true } : {}) }); continue; }
      const bad = wrong(x, f, who, seen); if (said.has(x.message)) bad.push('the same words as another message');
      if (bad.length) { problems.push(`${name}: ${bad.join('; ')}`); continue; }
      seen.add(L.fbPage(x.facebook).toLowerCase()); said.add(x.message);
      owners.push({ phone: f.phone, name: f.business, facebook: L.fbPage(x.facebook), page: String(x.page || '').slice(0, 100), match: x.match, about: String(x.about || '').slice(0, 160), message: x.message.trim(), again: x.again.trim() });
    }
    if (!owners.length) { problems.push(`${who}: no owner with a page yet`); continue; }
    let k = 1, id = `${picks.day}-fb-${who.toLowerCase()}`; while (have[k > 1 ? `${id}-${k}` : id]) k++;
    files.push([k > 1 ? `${id}-${k}` : id, { day: picks.day, at: now, by: 'Jarvis', for: who, kind: 'fb', owners, none }]);
  }
  if (problems.length) done('FIX THESE:\n- ' + problems.join('\n- '), 1);
  fs.mkdirSync(out, { recursive: true });
  for (const [id, d] of files) fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(d, null, 1));
  done('OK. Save each one in the collection "prep":\n' + files.map(([id, d]) => `${id}  ${path.resolve(out, id + '.json')}  (${d.for}: ${d.owners.length} lined up, ${d.none.length} without a page)`).join('\n'));
}
({ pick, check }[cmd] || (() => done('Use: pick <folder>, or check <folder> <found.json>', 1)))();
})();
