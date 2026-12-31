/* The weekday run that finds owners on Facebook and writes cold emails, for node. It has no network and no
   database in it. It reads a folder with KBP HQ's collections saved as <folder>/<collection>/<id>.json, says
   who to look up and where to look for new ones, then checks what was found and writes the documents to save. leadlib.js goes in front of this file, so the run picks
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

const low = e => String(e || '').trim().toLowerCase(), set = () => col('meta').settings || {}, niche = L.nicheOf(set().sellTo), stopped = () => new Set(Object.values(col('suppress')).map(x => low(x.email)));
function leads() {
  const no = stopped(), skip = set().skip;
  return Object.values(L.withWorked(L.fromStock(col('stock'), skip).map, col('leads'), col('prep'), skip)).filter(l => !no.has(low(l.email)));
}
/* Cold emails only get written when KBP HQ can send them by itself, or they'd just lie there. Two days'
   worth of its limit is enough. New businesses, out West first: that's where the mailbox is still open
   when Pennsylvania's afternoon starts. */
const STATE = Object.fromEntries(Object.entries(L.STATE_NAME).map(([name, k]) => [k, name])), FREE = l => /^(Not called|No answer)$/.test(l.status || 'Not called') && !l.seq && !l.clientId && !L.mailWaits(l);
function emails(all) {
  const s = set(), m = col('meta').mailer || {}, a = s.mailAuto || {}, have = all.filter(l => L.mailWaits(l) && L.mailFree(l) && L.inNiche(l, niche)).length, need = Math.min(25, 2 * (L.num(m.max) || 5)) - have;
  const why = !a.on ? 'switched off' : m.pause ? 'stopped until somebody looks at it' : !L.emailOk(s.fromEmail) || L.freeMail(s.fromEmail) || !s.address ? 'not set up' : need < 3 ? `${have} are written already` : '';
  if (why) return { need: 0, why };
  return { need, sign: a.who || L.PEOPLE[0], searches: L.searches(all, ['PT', 'MT', 'CT', 'AZ'], Math.ceil(need / 4) + 2, day, L.likeFor(niche), niche).map(x => ({ ...x, search: `${x.trade.toLowerCase()}${L.isEstate(x) ? '' : ' company'} ${x.town} ${STATE[x.state]} small business page with email address and phone number`,
    leave_out: all.filter(l => String(l.town || '').toLowerCase() === x.town.toLowerCase() && L.stateOf(l) === x.state && L.inNiche(l, niche) && (l.email || !FREE(l))).map(l => l.name).slice(0, 25) })) };
}
function pick() {
  if (off) done(`STOP: it's ${off}.`);
  const all = leads(), people = col('people'), used = new Set(), mail = emails(all), out = { day, sells_to: set().sellTo || 'local service businesses', people: {}, emails: mail };
  for (const who of L.PEOPLE) {
    if (!people[who]) continue;
    const s = { trades: [], where: '', n: 10, on: true, ...(people[who].fb || {}), niche }, near = l => L.fbNear(l, s), ready = all.filter(l => L.fbReady(l, who, now) && L.fbFits(l, s));
    const next = L.fbNext(all, { who, set: s, now, mail: set().mailAuto?.on === true }).filter(l => !used.has(l.id)), have = (next.some(near) ? ready.filter(near) : ready).length, need = (L.num(s.n) || 10) - have; // local owners come first, so far ones that wait don't fill the day while there are local ones left
    if (!s.on || need < 1) { out.people[who] = { need: 0, why: s.on ? `${have} are lined up already` : 'switched off' }; continue; }
    const some = next.slice(0, Math.ceil(need * 1.7) + 1), home = String(s.area || '').replace(/,?\s*[A-Za-z]{2}\s*$/, '').trim(); // about one in three has no page
    for (const l of some) used.add(l.id);
    out.people[who] = { need, ...(home ? { home } : {}), look_up: some.map(l => ({ id: l.id, ...L.fbFacts(l, s), state: l.state || '', phone: l.phone || '', ...(L.fbPage(l.fb) ? { known_page: L.fbPage(l.fb) } : {}) })) };
  }
  fs.writeFileSync(path.join(dir, 'picks.json'), JSON.stringify(out, null, 1));
  if (!mail.need && !Object.values(out.people).some(p => p.look_up?.length)) done('STOP: nobody to look up. ' + (Object.entries(out.people).map(([k, p]) => `${k}: ${p.why || 'nobody left who fits'}.`).join(' ') || 'Nobody has opened KBP HQ yet.') + ` Emails: ${mail.why}.`);
  done(out);
}

/* a message has to be short, true and theirs. Numbers in it must be ones we were given */
const NOTSAY = [[/https?:|www\.|\.com\b/i, 'has a link'], [/[$%]|\bprice|\bcost/i, 'talks about money'], [/google/i, 'mentions Google'], [/guarantee|promise|results|more leads/i, 'promises something'], [/[—–]/, 'has a long dash'], [/!.*!/s, 'has more than one exclamation mark'],
  [/your page|your facebook|your website|your ads|came across|stumbled|noticed|i saw/i, 'claims we looked at them'], [/hope this (finds|message)|reach(ing)? out|quick question|elevate|boost|unlock|take your .{0,20}to the next/i, 'sounds like a template'],
  [/\b(we|we're|we'll|we've|our|ours)\b/i, 'says "we", and one person writes this. Say "I"']];
function wrong(x, f, who, seen) {
  const t = String(x.message || '').trim(), g = String(x.again || '').trim(), n = s => s.split(/\s+/).filter(Boolean).length, bad = [];
  if (!L.fbPage(x.facebook)) bad.push('facebook is not a link to a page'); else if (seen.has(L.fbPage(x.facebook).toLowerCase())) bad.push('that page is already used for another business');
  if (!/^(phone|town)$/.test(x.match || '')) bad.push('match must be "phone" or "town"');
  if (n(t) < 20 || n(t) > 55) bad.push(`message has ${n(t)} words, not 20 to 55`);
  if (!new RegExp(`^Hi${f.first_name ? ' ' + f.first_name : ''}[,.!]`).test(t)) bad.push(`message must start with "Hi${f.first_name ? ' ' + f.first_name : ''},"`);
  if (!t.includes(who) || !t.includes('KBP Agency')) bad.push(`message must say that it's ${who} with KBP Agency`);
  if (!t.endsWith('?')) bad.push('message must end with one easy question');
  if (!f.called && /\bcalled\b|missed you|tried you/i.test(t + g)) bad.push('says we called, and nobody did');
  if (!f.local && /\b(local|nearby|close by|around here) too\b|\bI('?m| am) (also )?(local|nearby|close by|around here|just down)|\b(your|fellow) neighbor\b/i.test(t + ' ' + g)) bad.push('says that we are local, and "local" isn\'t given');
  if (n(g) < 6 || n(g) > 40) bad.push(`again has ${n(g)} words, not 6 to 40`);
  const given = new Set([f.reviews, f.stars, 2, ...String(f.business + ' ' + (x.about || '')).match(/\d+(\.\d+)?/g) || []].map(String)), odd = (t + ' ' + g).match(/\d+(\.\d+)?/g)?.filter(d => !given.has(d));
  if (odd?.length) bad.push(`has a number nobody gave you: ${odd.join(', ')}`);
  for (const [re, why] of NOTSAY) if (re.test(t) || re.test(g)) bad.push(why);
  return bad;
}
/* the same for an email, and the business has to be one we may write to */
function wrongMail(x, sign, { by, mine, no, rules }, seen) {
  const s = v => String(v ?? '').trim(), n = t => t.split(/\s+/).filter(Boolean).length, bad = [], b = s(x.body), t = s(x.subject), mail = low(x.email), l = by[x.id], hi = `Hi ${s(x.owner) || 'there'},`;
  if (!s(x.business) || L.digits(x.phone).length < 10) bad.push('needs a name and a phone number');
  if (!s(x.trade) || !s(x.town) || !STATE[s(x.state)]) bad.push('needs a trade, a town and a state like OR');
  if (!L.inNiche({ name: x.business, trade: x.trade }, niche)) bad.push(`the agency sells to ${set().sellTo} now, leave this one out`);
  if (!L.fbPage(x.page)) bad.push('page is not a link to a page on Facebook');
  if (!L.emailOk(mail)) bad.push('that isn\'t an email address'); else if (no.has(mail)) bad.push('they asked for no more email, leave them out'); else if ((mine[mail] || x.id) !== x.id || seen.has(mail)) bad.push('that address belongs to another business already');
  if (l && !FREE(l)) bad.push('somebody is on this one already, leave it out');
  if (L.skipped({ name: x.business, trade: x.trade, town: x.town, state: x.state }, rules)) bad.push('the agency leaves that kind of business alone, leave it out');
  if (s(x.owner) && !/^[\p{L}'.-]{2,20}$/u.test(s(x.owner))) bad.push('owner must be a first name only, or empty');
  if (n(s(x.facts)) < 3 || s(x.facts).length > 300) bad.push('facts must say in one or two lines what the search showed about them');
  if (n(t) < 2 || n(t) > 8 || /^(re|fwd?)\s*:|[!$%]|\bfree\b|\bdeal\b|\boffer\b|urgent/i.test(t)) bad.push('subject must be 2 to 8 plain words about their work, nothing that sounds like an ad');
  if (!b.startsWith(hi)) bad.push(`body must start with "${hi}"`);
  if (!b.endsWith('\n' + sign)) bad.push(`body must end with ${sign} on a line of its own`);
  if (!b.includes('KBP Agency')) bad.push('body must say who writes: KBP Agency');
  if (n(b) < 40 || n(b) > 95) bad.push(`body has ${n(b)} words, not 40 to 95`);
  if (!b.slice(0, -sign.length).trim().endsWith('?')) bad.push('the last line before the name must be one easy question');
  const given = new Set(['2', ...(s(x.business) + ' ' + s(x.facts)).match(/\d+(\.\d+)?/g) || []]), odd = (t + ' ' + b).match(/\d+(\.\d+)?/g)?.filter(d => !given.has(d));
  if (odd?.length) bad.push(`has a number that isn't in facts: ${odd.join(', ')}`);
  for (const [re, why] of NOTSAY) if (re.test(t) || re.test(b)) bad.push(why);
  return bad;
}
function check() {
  const picks = read(path.join(dir, 'picks.json')), { emails: mails, ...found } = read(file), have = col('prep'), problems = [], files = [], out = path.join(dir, 'out'), all = leads();
  const name = id => { let k = 1; while (have[k > 1 ? `${id}-${k}` : id]) k++; return k > 1 ? `${id}-${k}` : id; };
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
      owners.push({ phone: f.phone, name: f.business, ...(L.emailOk(x.email) ? { email: low(x.email) } : {}), facebook: L.fbPage(x.facebook), page: String(x.page || '').slice(0, 100), match: x.match, about: String(x.about || '').slice(0, 160), message: x.message.trim(), again: x.again.trim() });
    }
    if (!owners.length) { problems.push(`${who}: no owner with a page yet`); continue; }
    files.push([name(`${picks.day}-fb-${who.toLowerCase()}`), { day: picks.day, at: now, by: 'Jarvis', for: who, kind: 'fb', owners, none }]);
  }
  if (mails?.length && !picks.emails?.need) problems.push('no emails are needed today, take them out');
  else if (mails?.length) {
    const know = { by: Object.fromEntries(all.map(l => [L.leadId(l), l])), mine: Object.fromEntries(all.filter(l => l.email).map(l => [low(l.email), L.leadId(l)])), no: stopped(), rules: L.parseSkip(set().skip) }, used = new Set(), ids = new Set(), rows = [];
    for (const x of mails) {
      x.id = L.leadId({ name: x.business, phone: x.phone, town: x.town });
      const bad = wrongMail(x, picks.emails.sign, know, used); if (ids.has(x.id)) bad.push('listed twice'); if (said.has(x.body) || said.has(low(x.subject))) bad.push('the same words as another email');
      ids.add(x.id); used.add(low(x.email)); said.add(x.body); said.add(low(x.subject));
      if (bad.length) { problems.push(`Email to ${x.business || 'a business without a name'}: ${bad.join('; ')}`); continue; }
      rows.push({ name: x.business.trim(), phone: x.phone, trade: x.trade, town: x.town, state: x.state, owner: String(x.owner || '').trim(), email: low(x.email), emailSource: L.fbPage(x.page), facebook: L.fbPage(x.page), facts: x.facts.trim(), subject: x.subject.trim(), body: x.body.trim() });
    }
    if (rows.length) files.push([name(`${picks.day}-mail`), { day: picks.day, at: now, by: 'Jarvis', for: picks.emails.sign, kind: 'mail', leads: rows }]);
  }
  if (problems.length) done('FIX THESE:\n- ' + problems.join('\n- '), 1);
  fs.mkdirSync(out, { recursive: true });
  for (const [id, d] of files) fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(d, null, 1));
  done('OK. Save each one in the collection "prep":\n' + files.map(([id, d]) => `${id}  ${path.resolve(out, id + '.json')}  (${d.leads ? `${d.leads.length} emails written` : `${d.for}: ${d.owners.length} lined up, ${d.none.length} without a page`})`).join('\n'));
}
({ pick, check }[cmd] || (() => done('Use: pick <folder>, or check <folder> <found.json>', 1)))();
})();
