/* What waits in DMs and texts, for the two phone updates. It reads the folder that brief.py reads, has no network
   in it, changes nothing and prints one fact a line. leadlib.js goes in front of this file, so it counts the way
   KBP HQ does:  cat leadlib.js msgs.js > run.js
     node run.js <folder>     A time like 2026-12-28T15:06 behind it pretends it's that moment in Pennsylvania, for tests. */
(() => {
'use strict';
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path'), L = globalThis.KBP_LIB, DAY = 864e5, [dir, at] = process.argv.slice(2), now = at ? new Date(at).getTime() : Date.now(), n = L.num;
const pad = x => String(x).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = ymd(new Date(now)), dayOf = t => ymd(new Date(n(t)));
const col = c => { const d = path.join(dir, c); return !fs.existsSync(d) ? {} : Object.fromEntries(fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), { ...JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), id: f.slice(0, -5) }])); };
const set = col('meta').settings || {}, me = L.PEOPLE[0], fb = { trades: [], where: '', near: [], ...(col('people')[me]?.fb || {}), niche: L.nicheOf(set.sellTo) }, low = e => String(e || '').trim().toLowerCase(), no = new Set(Object.values(col('suppress')).map(x => low(x.email)).filter(Boolean));
const docs = Object.values(col('leads')).filter(l => !l.gone), prep = Object.fromEntries(Object.entries(col('prep')).sort(([, x], [, y]) => String(y.day).localeCompare(String(x.day))).slice(0, 50));
const all = Object.values(L.withWorked(L.fromStock(col('stock'), set.skip).map, col('leads'), prep, set.skip));
const off = d => L.holiday(d) || { '12-24': 'Christmas Eve', '12-31': 'New Year\'s Eve' }[d.slice(5)] || '', weekend = d => new Date(d + 'T12:00:00').getDay() % 6 === 0;
let last = ''; for (let i = 1; i < 12 && !last; i++) { const d = ymd(new Date(new Date(today + 'T12:00:00').getTime() - i * DAY)); if (!off(d) && !weekend(d)) last = d; }
/* the same rules as groups.js and texts.js */
const OPEN = ['Not called', 'No answer', 'Emailed'], OVER = ['Not interested', 'Wrong number', 'Free trial', 'Sold'], meets = l => l.status === 'Booking call' && l.next && /^\d\d:\d\d$/.test(l.nextAt) && new Date(`${l.next}T${l.nextAt}:00`).getTime() > now;
const moved = l => !!l.txt?.ok && !l.txt.no, theirs = a => { const x = (a || []).at(-1); return !!x && !x.by; }, dms = docs.filter(l => l.fbg && !l.fbg.no), txs = docs.filter(l => l.txt?.ok), live = txs.filter(l => !l.txt.no && !OVER.includes(l.status));
const posts = dms.filter(l => !l.fbg.sent && OPEN.includes(l.status || 'Not called') && now - n(l.fbg.at) < 14 * DAY).sort((a, b) => n(b.fbg.fit) - n(a.fbg.fit) || n(b.fbg.at) - n(a.fbg.at));
const answered = dms.filter(l => !moved(l) && l.status === 'Replied' && ((l.fbg.talk || []).some(x => !x.by && x.t) || !n(l.repliedAt))), dmDue = dms.filter(l => !moved(l) && l.fbg.sent && l.status === 'Messaged' && l.next && l.next <= today && !l.fbg.nudge);
const ready = all.filter(l => L.fbReady(l, me, now) && L.fbFits(l, fb) && !moved(l) && !no.has(low(l.email))).sort((a, b) => L.fbNear(b, fb) - L.fbNear(a, fb) || a.fbp.at - b.fbp.at || a.fbp.i - b.fbp.i);
const yes = live.filter(l => !l.txt.sent && !(l.txt.talk || []).length && !meets(l)).sort((a, b) => n(b.txt.ok) - n(a.txt.ok)), back = live.filter(l => theirs(l.txt.talk)), txDue = live.filter(l => l.txt.sent && !theirs(l.txt.talk) && !l.txt.nudge && !meets(l) && l.next && l.next <= today);
const can = docs.filter(l => !l.txt?.ok && !l.txt?.no && !L.ahead(l, new Date(now)) && L.phoneKey(l.phone).length === 10 && (/^(Call back|Booking call)$/.test(l.status) || (l.status === 'Replied' && (l.log || []).some(x => L.answered(L.outcome(x.text))))));
const sent = (a, k, d) => a.filter(l => l[k].sent && dayOf(l[k].sent.at) === d).length, name = l => String(l.name || '').split(' | ')[0].trim().replace(/[,;]+$/, '') + (l.town ? ` in ${l.town}${l.state ? ' ' + l.state : ''}` : ''), some = (a, k = 5) => (a.length ? `: ${a.slice(0, k).map(name).join('; ')}${a.length > k ? ` and ${a.length - k} more` : ''}` : '');
const home = String(fb.area || '').replace(/,?\s*[A-Za-z]{2}\s*$/, '').trim(), near = ready.filter(l => L.fbNear(l, fb)).length, looks = Object.values(col('fbgroups')).filter(g => g.in), look = Math.max(0, ...looks.map(g => n(g.checked?.at)));
const quiet = off(today) || (weekend(today) ? 'the weekend' : '');
console.log([
  ...(quiet ? [`QUIET DAY (${quiet}): no first messages to strangers today`] : []),
  `FACEBOOK today: ${sent(dms, 'fbg', today)} of 10 new people messaged. Last workday (${last}): ${sent(dms, 'fbg', last)}. Ever: ${dms.filter(l => l.fbg.sent).length}`,
  `LOCAL POSTS: ${posts.length} owners from local posts wait for their first message${some(posts)}`,
  `LINED UP: ${ready.length} owners from the list have their message written${home ? `, ${near} of them near ${home}` : ''}${ready.length ? `. First: ${name(ready[0])}` : ''}`,
  `ANSWERED ON FACEBOOK, waiting for ${me}: ${answered.length}${some(answered)}`,
  `TEXTS today: ${sent(txs, 'txt', today)} sent. Last workday: ${sent(txs, 'txt', last)}. Ever: ${txs.filter(l => l.txt.sent).length}`,
  `SAID YES to a text and still waiting for it: ${yes.length}${some(yes)}`,
  `TEXTED BACK, waiting for ${me}: ${back.length}${some(back)}`,
  `FOLLOW-UPS due: ${dmDue.length} on Facebook, ${txDue.length} by text${some([...dmDue, ...txDue])}`,
  `MAY GET A TEXT, because ${me} talked with them on the phone: ${can.length}${some(can)}`,
  ...(looks.length ? [`LOCAL GROUPS: ${looks.length} on the list, last look in one: ${look ? dayOf(look) : 'never'}`] : [])
].join('\n'));
})();
