/* Outbound: who to call right now, worked out by time zone.
   A module for app.js (window.KBP_MODULES, see jarvis.js). It keeps one queue of leads that are
   open for business this minute, deals them out one at a time with something to say, logs each
   call in one tap, and maps the rest of the day by zone so the calling moves west as the country
   closes. It never dials or emails anyone by itself: automated and AI-voice calls to prospects
   need their consent first (TCPA). Somebody who says "text me" gets their text from texts.js. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function outbound(K) {
'use strict';
const { REST, tries } = K.LIB;
const { S, LIB, $, esc, num, money, plural, today, fmtDate, fmtWhen, toast } = K;

const O = S.out = { zone: '', part: '', cur: '', skip: {}, form: '', f: { date: '', time: '' }, note: '', dialed: null, last: null, finding: '', wide: false };
const me = () => S.me || '';
const zname = k => LIB.ZONE[k]?.name || k;
const HOURS = { am: [8, 9, 10, 11, 12, 13, 14], pm: [15, 16, 17, 18, 19, 20, 21, 22] };
const LAST = 23; // the grid stops at 11 PM Eastern, when it's 8 PM in California
const THIN = 15; // fewer than this open and it's time to find more
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
const hour12 = h => `${h % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}`;
const list3 = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

/* ---------- who can be called ---------- */
const CALLABLE = new Set(['Not called', 'No answer', 'Call back', 'Replied', 'Booking call', 'Emailed', 'Messaged']);
const warm = l => LIB.isWarm(l) && CALLABLE.has(l.status);
/* Settings say who we sell to. A cold name from another trade stays off the list until somebody taps "Show everybody".
   Whoever we already talk with stays on it, and so does anybody who was typed in by hand */
const cold = l => /^(Not called|No answer)$/.test(l.status || 'Not called') && !warm(l) && !K.groups?.warm(l) && l.source !== 'Added by hand';
const aside = l => !O.wide && !LIB.inNiche(l, K.niche()) && cold(l);
function callable(l, day, hm) {
  const st = l.status || 'Not called';
  if (!CALLABLE.has(st) || l.alive === 'closed' || K.digits(l.phone).length < 10) return false;
  if (aside(l) || K.texts?.holds(l)) return false; // somebody we don't sell to, or the next step with them is a text
  if (/^(Emailed|Messaged|Booking call)$/.test(st) && !l.next) return false; // give what we wrote a chance first
  if (l.next && (l.next > day || (l.next === day && hm && l.nextAt && l.nextAt > hm))) return false;
  return true;
}
const hm = d => K.pad(d.getHours()) + ':' + K.pad(d.getMinutes());

const lastCall = l => (l.log || []).find(x => LIB.outcome(x.text)); // the history also holds things that weren't calls

/* they picked a time and it's here: call even if their listed hours say closed, 8 AM to 9 PM their time */
const isDue = (l, day, t) => /^(Call back|Booking call)$/.test(l.status) && l.next === day && !!l.nextAt && l.nextAt <= t;
/* The queue: people we're already talking with come first, on the day they're due, then the ones who went quiet after
   a text they said yes to, then owners from Facebook, spotted lately or messaged and quiet. Then the businesses
   marked to go first, whoever closes soonest, then leads the research run looked into this week, because knowing
   something about them gets more yeses. Then whoever closes soonest, best fit for ads first. Then the ones listed
   as open 24 hours, who'll still be there later, then the ones where it's already past 6 PM, and last anyone about
   to lock up. */
let memo = { key: '' };
function queue(at = new Date()) {
  const day = K.ymd(at), key = [S.rev, Math.floor(at / 60000), O.wide, S.settings.sellTo].join('|');
  if (memo.key === key) return memo.q;
  const off = LIB.noCalls(day), t = hm(at), all = [], zones = {};
  let later = 0;
  for (const l of K.leads()) {
    if (!callable(l, day, t)) continue;
    const w = warm(l), c = LIB.callState(l, at), due = isDue(l, day, t) && c.min >= 480 && c.min < 1260;
    if (!due && (off || !c.open)) { if (!off && c.opensIn != null) later++; continue; }
    const n = tries(l), lastMin = n ? LIB.zoneClock(c.z, new Date(lastCall(l).at)).min : null;
    const tx = l.status === 'Messaged' && !!l.txt?.sent && !l.txt.no, fb = !tx && !n && !!K.groups?.warm(l), studied = !n && !!l.prep?.opener && (l.prep.first || at - l.prep.at < 6 * 864e5) && c.left >= 15 && c.min < 1080;
    const bucket = studied ? (l.prep.first ? -5.5 + Math.min(c.left, 900) / 4000 : -5) : c.left < 15 ? 6 : c.min >= 1080 ? 5 : c.any ? 4 : c.left <= 60 ? 0 : c.left <= 120 ? 1 : c.left <= 240 ? 2 : 3;
    all.push({ l, c, n, warm: w, due, tx, fb, studied, rank: due ? -10 : w ? -9 : tx ? -8 : fb ? (l.fbg.sent ? -6 : -7) : bucket + (n ? 0.3 : 0) + (lastMin != null && Math.abs(lastMin - c.min) < 90 ? 0.6 : 0), sc: K.score(l) });
    zones[c.z] = (zones[c.z] || 0) + 1;
  }
  all.sort((a, b) => a.rank - b.rank || b.sc - a.sc);
  const q = { all, zones, off, later, day };
  memo = { key, q };
  return q;
}
const inPlay = q => {
  const a = O.zone ? q.all.filter(x => x.c.z === O.zone) : q.all;
  return [...a.filter(x => !O.skip[x.l.id]), ...a.filter(x => O.skip[x.l.id]).sort((x, y) => O.skip[x.l.id] - O.skip[y.l.id])];
};
K.callQueue = () => ({ list: queue().all.map(x => x.l) });

/* ---------- the day by zone ---------- */
/* today until 10 PM, then the next day cold calls are fine */
function gridDay(now = new Date()) {
  for (let i = now.getHours() >= LAST ? 1 : 0; i < 9; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    if (!LIB.noCalls(K.ymd(d))) return { d, i };
  }
}
let gmemo = { key: '' };
function grid(now = new Date()) {
  const { d, i } = gridDay(now), day = K.ymd(d), h0 = i ? -1 : now.getHours();
  const key = [S.rev, day, h0, O.wide, S.settings.sellTo].join('|');
  if (gmemo.key === key) return gmemo.g;
  const pool = K.leads().filter(l => callable(l, day, '')), rows = {};
  for (const z of LIB.ZONES) rows[z.k] = {};
  for (let h = 8; h < LAST; h++) {
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, h === h0 ? Math.max(30, now.getMinutes()) : 30);
    for (const l of pool) { const c = LIB.callState(l, at); if (c.open) rows[c.z][h] = (rows[c.z][h] || 0) + 1; }
  }
  const g = { rows, day, ahead: i, h0, pool: pool.length };
  gmemo = { key, g };
  return g;
}
const total = (g, h) => K.sum(LIB.ZONES, z => g.rows[z.k][h]);
/* "Eastern until 6 PM, Central until 7 PM…": how long each zone keeps at least half its best hour of the day */
function route(g = grid()) {
  const from = g.ahead ? 15 : Math.max(8, g.h0), out = [];
  for (const { k } of LIB.ZONES) {
    let best = 0, end = 0;
    for (let h = 8; h < LAST; h++) best = Math.max(best, g.rows[k][h] || 0);
    if (best < 3) continue;
    for (let h = from; h < LAST; h++) if ((g.rows[k][h] || 0) >= best / 2) end = h + 1;
    if (!end) continue;
    const same = out.find(x => x.end === end);
    if (same) same.z.push(k); else out.push({ z: [k], end });
  }
  return out.sort((a, b) => a.end - b.end);
}
const routeText = (g = grid()) => route(g).map(x => `${list3(x.z.map(zname))} until ${hour12(x.end)}`).join(', ');

/* ---------- calls already made ---------- */
let hmemo = { rev: -1 };
function calls() {
  if (hmemo.rev === S.rev) return hmemo.a;
  const a = [];
  for (const l of Object.values(S.leadDocs)) for (const x of l.log || []) { const o = LIB.outcome(x.text); if (o) a.push({ at: x.at, by: x.by || '', o, l }); }
  a.sort((x, y) => y.at - x.at);
  hmemo = { rev: S.rev, a };
  return a;
}
const midnight = () => new Date(today() + 'T00:00:00').getTime();
function tally(list) { return { calls: list.length, answered: list.filter(x => LIB.answered(x.o)).length, booked: list.filter(x => x.o === 'booked').length }; }

/* ---------- something true to say ---------- */
/* the KBP page, opened on their trade. The tags tell us later that this booking came from a call, and whose */
function bookLink(l) {
  try {
    const u = new URL(S.settings.page || ''); if (u.protocol !== 'https:') return '';
    const t = String(l.trade || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 24); if (t) u.searchParams.set('t', t);
    u.searchParams.set('utm_source', 'call'); if (me()) u.searchParams.set('utm_campaign', me().toLowerCase());
    return u.href;
  } catch { return ''; } // no address yet
}
/* the next two weekdays with room for a meeting, without holidays */
const twoDays = () => { const d = (K.reach?.openTimes(3) || []).map(x => new Date(x.day + 'T12:00:00')).filter(x => x.getDay() !== 6).slice(0, 2).map(x => x.toLocaleDateString('en-US', { weekday: 'long' })); return d.length > 1 ? `Is ${d[0]} good, or is ${d[1]} better?` : 'What day works for you?'; };
function say(l) {
  const re = LIB.isEstate(l), n = K.firstName(l), name = n === 'there' ? '' : n, st = S.settings;
  const who = me() || 'your name', price = money(num(st.price) || 300), free = num(st.trialDays) || 7, back = st.phone || 'this number', bring = K.townAd?.has(l) ? K.townAd.ask(l) : '';
  const hi = `${name ? `Hi, is this ${name}?` : `Hi, is the ${re ? 'team leader' : 'owner'} around?`} It's ${who} with ${st.agency}.`;
  // say what they run only when somebody looked it up; otherwise ask them
  const ads = l.adSt === 'none' ? 'I looked in Facebook\'s ad library and you\'ve got nothing running right now. Did you turn your ads off, or never try it?'
    : l.adSt === 'running' ? 'I saw you\'re running ads on Facebook. Are they bringing you calls, or mostly likes?'
    : 'Quick one: are you running any ads on Facebook or Instagram right now?';
  const fb = /^(Call back|Booking call)$/.test(l.status) || (l.fbg?.sent && l.repliedAt) ? '' : K.texts?.opener(l) || K.groups?.opener(l); // an answer by email, or a talk, is the newer thing
  // somebody who already knows us never gets the cold opener
  const again = fb || !warm(l) ? '' : l.status === 'Replied' ? '. Thanks for getting back to me about Facebook ads. Is now a good time?'
    : l.status === 'Call back' ? '. I said I\'d call you back about Facebook ads. Is now a good time?'
    : isDue(l, today(), hm(new Date())) ? '. We set up a call for now about your Facebook ads. Is this still a good time?'
    : ` again, about Facebook ads for ${l.name}. I'd like to show you the two I'd run for you. It takes 15 minutes. ${twoDays()}`;
  return {
    opener: again ? `Hi${name ? ' ' + name : ''}, it's ${who} with ${st.agency}${again}` : fb ? `${hi} ${fb}` : l.adSt ? `${hi} ${ads}` : l.prep?.opener || (l.script?.kind === 'ads' && l.script.opener) || `${hi} ${ads}`,
    pitch: re ? `I make and run Facebook and Instagram ads for homeowners ${l.town ? `around ${l.town}` : 'where you sell'} who wonder what their house is worth. When somebody answers one, their name and number come straight to you, and winning the listing is your part. It's ${price} a month${LIB.noFree(l) ? '' : `, and my work is free for the first ${free} days`}. The ad budget is separate and stays on your own card, so you control it.`
      : `We run Facebook and Instagram ads for local businesses. We make the ads, show them only to people ${l.town ? `around ${l.town}` : 'close enough to hire you'}, and the calls come straight to you. It's ${price} a month, and our work is free for the first ${free} days. The ad budget is separate and stays on your own card, so you control it.`,
    bring,
    close: `Can I ${bring ? 'walk you through the ad and how I\'d run it' : 'show you two ads I\'d run for you'}? It takes 15 minutes. Is tomorrow at 4 good, or is the day after better?`,
    busy: bring ? `No problem. ${bring}` : 'No problem. Can I text you two times, and you just pick one? Is this the best number for a text?',
    voicemail: `Hi${name ? ' ' + name : ''}, it's ${who} with ${st.agency}${again ? ` again. I'm calling about Facebook ads for ${l.name}.` : bring ? `. I've got an ad ready for homeowners ${l.town ? `in ${l.town}` : 'where you sell'}, with your name on it, and I'd like to send it to you.` : `. I've got two Facebook ads in mind for ${l.name} and I'd like to show you them.`} Call or text me back at ${back}. Again, ${who}, ${back}. Thanks.`
  };
}

/* ---------- logging a call ---------- */
const clock12 = t => /^\d{2}:\d{2}$/.test(t || '') ? new Date(`2000-01-01T${t}:00`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
const dayName = d => d === today() ? 'today' : d === K.addDays(1) ? 'tomorrow' : new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const spoken = (d, t) => `${dayName(d)}${t ? ' at ' + clock12(t) : ''}`;
/* a field that keeps the focus would hold the redraw back, and the next name has to be on
   screen after a tap at the bottom of the card */
let jump = false;
function moveOn() {
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) a.blur();
  jump = true; K.refresh();
}
K.after.push(view => {
  if (view !== 'outbound' || !jump) return;
  jump = false;
  const el = $('.oblast') || $('.obcard'); if (!el) return;
  const box = $('#main'), over = el.getBoundingClientRect().top - box.getBoundingClientRect().top - 10;
  if (over < 0) box.scrollTo({ top: Math.max(0, box.scrollTop + over), behavior: K.os.still() ? 'auto' : 'smooth' });
});
function log(id, kind) {
  const l = S.leads[id]; if (!l) return;
  const note = O.note.trim().slice(0, 500), { date, time } = O.f, n = tries(l) + 1, p = { nextAt: '' };
  let text, done;
  if (kind === 'none' || kind === 'vm') {
    text = kind === 'vm' ? 'Left voicemail' : 'No answer';
    Object.assign(p, LIB.missed(l, kind === 'vm'));
    done = `${text}. ${n >= REST ? `That's ${n} tries, so they rest until ${fmtDate(p.next)}.` : `Back on your list ${fmtDate(p.next)}.`}`;
  } else if (kind === 'back' || kind === 'booked') {
    if (!date) { toast('Pick a day first.', true); return; }
    p.status = kind === 'back' ? 'Call back' : 'Booking call'; p.next = date; p.nextAt = time || '';
    text = `${kind === 'back' ? 'Call back' : 'Booked a meeting for'} ${spoken(date, time).replace('today', fmtDate(date)).replace('tomorrow', fmtDate(date))}`;
    done = `${kind === 'back' ? 'Call back' : 'Meeting booked'} ${spoken(date, time)}.`;
  } else if (kind === 'text') { // a yes to one text. A meeting that's already on the calendar stays where it is
    delete p.nextAt; Object.assign(p, K.texts.turn(l), { txt: K.texts.start('call', note) });
    text = 'Talked, they said to text them'; done = 'They said yes to a text, and it\'s ready below.';
  } else { p.status = kind === 'no' ? 'Not interested' : 'Wrong number'; p.next = ''; text = p.status; done = `${text}. Off your list for good.`; }
  if (note) p.notes = [l.notes, `${fmtDate(Date.now())}: ${note}`].filter(Boolean).join('\n');
  if (!l.owner && me()) p.owner = me();
  const own = !l.packed, was = JSON.parse(JSON.stringify({ status: l.status || 'Not called', next: l.next || '', nextAt: l.nextAt || '', notes: l.notes || '', owner: l.owner || '', txt: l.txt || null, log: l.log || [] }));
  K.logLead(id, `Called: ${text}${note ? ' — ' + note : ''}`, p);
  let task = '';
  if (time && (kind === 'back' || kind === 'booked')) { // so Jarvis speaks up when it's time
    task = 't' + K.rid();
    K.saveDoc('tasks', task, { text: `${kind === 'back' ? 'Call back' : 'Meeting with'} ${l.name}${l.phone ? ', ' + l.phone : ''}`, due: date, time, who: me(), done: false, by: me() }, true);
  }
  O.last = { id, name: l.name, kind, done, was, own, task, date, time, cal: '' };
  Object.assign(O, { cur: '', form: '', f: { date: '', time: '' }, note: '', dialed: null });
  delete O.skip[id];
  moveOn();
}
async function undo() {
  const x = O.last; if (!x) return;
  O.last = null; O.cur = x.id;
  if (x.task) { delete S.tasks[x.task]; K.del('tasks/' + x.task); }
  if (x.own) await K.saveDoc('leads', x.id, x.was); else await K.unwork(x.id);
  K.refresh();
}
async function addCal() {
  const x = O.last; if (!x || x.cal) return;
  const l = S.leads[x.id] || {};
  x.cal = 'busy'; K.refresh();
  try {
    await K.calendarEvent({ title: `KBP meeting: ${x.name}`, date: x.date, time: x.time || '16:00', minutes: 30, notes: [l.askFor && `Ask for ${l.askFor}`, l.phone, l.maps, l.notes].filter(Boolean).join('\n'), reminders: [60, 10] });
    x.cal = 'done';
  } catch (e) { x.cal = ''; toast(e.message, true); }
  K.refresh();
}

/* ---------- finding more where it's still open ---------- */
const towns = z => LIB.townsIn(z, K.niche());
/* the furthest west that still has over an hour of business left; tomorrow's safest bet if nowhere does */
const bestZone = () => ['PT', 'AZ', 'MT', 'CT', 'ET', 'AK', 'HI'].find(k => { const m = LIB.zoneClock(k).min; return towns(k).length && m >= 480 && m <= 945; }) || 'PT';
const zoneFor = z => towns(z).length ? z : bestZone();
function nextSearch(zone) {
  const z = zoneFor(zone), have = {};
  for (const l of K.leads()) { const k = `${l.trade}|${l.town}`.toLowerCase(); have[k] = (have[k] || 0) + 1; }
  const opts = []; // spread out: fewest leads we already have, then in a different order each day
  for (const area of towns(z)) for (const trade of LIB.likeFor(K.niche())) opts.push({ trade, area, z, n: have[`${trade}|${area.split(',')[0]}`.toLowerCase()] || 0, o: K.hash(today() + trade + area) });
  return opts.sort((a, b) => a.n - b.n || a.o.localeCompare(b.o))[0];
}
async function findMore(zone) {
  if (O.finding) return;
  if (!K.cap.web) { toast('Web search isn\'t available in this view. Open KBP HQ in Claude.', true); return; }
  const { trade, area } = nextSearch(zone);
  O.finding = `Looking for ${K.bizWords(trade)} in ${area}. This takes about a minute.`; K.refresh();
  try {
    const found = (await K.findBusinesses({ trade, area, n: 10, min: 10, email: true })).filter(b => b.alive !== 'closed' && K.digits(b.phone).length >= 10);
    const n = K.addBusinesses(found, 'Outbound (AI finder)').length;
    toast(n ? `Added ${plural(n, 'lead')} in ${area}. Look each one up before you call.` : `Nothing new in ${area}. Try again for a different town.`);
  } catch (e) { toast(e.message, true); }
  O.finding = ''; K.refresh();
}

/* ---------- screen ---------- */
function theirs(date, time, c) {
  if (!time || !c || !c.known) return '';
  const [h, m] = time.split(':').map(Number);
  return `That's ${LIB.fmtMin(h * 60 + m - LIB.gap(c.z))} their time.`;
}
const outBtn = (k, t, cls = '') => `<button class="${cls}" data-act="obLog" data-k="${k}" ${O.form && (k === 'back' || k === 'booked') ? `aria-expanded="${O.form === k}"` : ''}>${t}</button>`;
function whenForm(c) {
  const b = O.form === 'booked';
  if (!O.f.date) O.f = { date: LIB.workday(1), time: b ? '16:00' : '' };
  return `<div class="obform"><div class="obwhen"><label>Day<input type="date" data-ob="date" min="${today()}" value="${esc(O.f.date)}"></label><label>Your time${b ? '' : ' (optional)'}<input type="time" data-ob="time" value="${esc(O.f.time)}"></label></div>
    <p class="small" id="obtheirs">${esc(theirs(O.f.date, O.f.time, c))}</p>
    <p class="small obclash" id="obclash" aria-live="polite">${esc(K.g?.clash(O.f.date, O.f.time) || '')}</p>
    <div class="row"><button class="go" data-act="obSave" data-k="${O.form}">${b ? 'Save the meeting' : 'Save the call back'}</button><button class="ghost" data-act="obForm" data-k="">Cancel</button></div></div>`;
}
/* why somebody we're already talking with is on the card. After a missed call the day is our retry, not one they picked */
function warmLine(l, missedCalls, fb) {
  if (l.status === 'Replied') return fb || `${l.repliedAt ? 'They replied to your email' : 'They got back to you'}${missedCalls ? ', and you haven\'t reached them yet' : '. Call while it\'s fresh'}.`;
  if (l.status === 'Call back') return missedCalls ? 'They asked for a call back, and you haven\'t reached them yet.' : `They asked for a call back${l.next ? ` ${spoken(l.next, l.nextAt)}` : ''}.`;
  return !l.nextAt ? 'They\'re open to a meeting, but no time is set. Get one on this call.'
    : l.next === today() ? `Your call with them is set for ${spoken(l.next, l.nextAt)}.` : `Your call was set for ${spoken(l.next, l.nextAt)}, and nothing is saved about how it went.`;
}
function card(q) {
  const play = inPlay(q);
  // hold the same card while someone is on the phone, even if that lead just closed or the order changed
  const held = S.leads[O.cur], keep = held && (O.dialed?.id === O.cur || O.form);
  let x = play.find(y => y.l.id === O.cur);
  if (!x && keep) x = { l: held, c: LIB.callState(held), n: tries(held), warm: warm(held), due: false };
  if (!x) { x = play[0]; O.cur = x ? x.l.id : ''; if (x) { O.form = ''; O.note = ''; } }
  if (!x) return shut(q);
  const { l, c, n } = x, w = say(l), prev = n ? lastCall(l) : null;
  const fb = K.texts?.why(l) || (l.repliedAt ? '' : K.groups?.why(l)), why = [l.town && l.state ? `${l.town}, ${l.state}` : l.town || l.state, l.trade, l.reviews != null ? plural(num(l.reviews), 'review') : '', l.rating != null ? `${l.rating}★` : ''].filter(Boolean).join(' · ');
  const told = x.warm ? esc(String(l.notes || '').trim().split('\n').filter(Boolean).slice(-3).join('\n').slice(-400)).replace(/\n/g, '<br>') : '';
  const hours = !c.known ? 'I don\'t know their time zone, so check before you dial.' : c.guess ? `No hours listed. I'm assuming 8 to ${LIB.isEstate(l) ? 7 : 5}.` : c.any ? 'Listed as open 24 hours. Fine to call until 8 PM their time.' : c.min >= 1080 ? `It's ${LIB.fmtMin(c.min)} there, so you may reach them at home. Keep it short.` : '';
  const quiet = LIB.isEstate(l) && LIB.noFree(l) ? 'California: don\'t mention the free month on a cold call. Callers who offer a price below their regular one have to register there first.' : '';
  return `<section class="obcard" aria-label="Call this one now">
    <div class="spread"><span class="obzone">${esc(zname(c.z))} · ${esc(LIB.fmtMin(c.min))} there</span><span class="obleft${c.left < 30 && !x.due ? ' soon' : ''}">${x.due ? 'They picked this time' : c.open ? esc(cap1(LIB.closes(c))) : 'Closed now'}</span></div>
    <div><h2>${esc(l.name)}</h2><p class="obsub">${esc(why)}</p></div>
    ${x.warm ? `<p class="obwarm">${esc(warmLine(l, n, fb))}</p>${told ? `<p class="obtold"><b>Your notes</b><br>${told}</p>` : ''}` : fb ? `<p class="obwarm">${esc(fb)}</p>` : ''}
    <p class="obask">${l.askFor ? `Ask for <b>${esc(l.askFor)}</b>` : `Ask for the ${LIB.isEstate(l) ? 'team leader' : 'owner'}`}${prev ? ` · tried ${plural(n, 'time')}, last ${esc(fmtWhen(prev.at))}` : ''}</p>
    <a class="obcall" data-dial="${esc(l.id)}" href="tel:+1${esc(K.digits(l.phone).slice(-10))}">Call ${esc(l.phone)}</a>
    <div class="row obtools"><button class="sm" data-act="obCopy" data-v="${esc(l.phone)}">Copy number</button><a class="btn sm" href="${esc(K.adLib(l.name))}" target="_blank" rel="noopener">See their ads</a><button class="sm" data-act="openLead" data-id="${esc(l.id)}">Full details</button><button class="sm" data-act="obSkip" data-id="${esc(l.id)}">Skip for now</button></div>
    ${K.adToggle(l)}
    <div class="obsay"><p class="jclab">Say this</p><p>“${esc(w.opener)}”</p>${l.prep?.facts ? `<p class="small">${esc(l.prep.facts)}</p>` : ''}${w.bring ? '' : `<p class="small"><b>If they're busy:</b> “${esc(w.busy)}”</p>`}</div>
    ${w.bring ? K.townAd.give(l) : ''}
    ${hours || quiet ? `<p class="small obhint">${esc([hours, quiet].filter(Boolean).join(' '))}</p>` : ''}
    <div class="obout"><p class="obhow">${O.dialed?.id === l.id ? 'How did it go?' : 'After the call, tap what happened'}</p>
      <label class="sr" for="obnote">Note about the call</label><input id="obnote" data-ob="note" placeholder="Note: what they said (optional)" autocomplete="off" value="${esc(O.note)}">
      <div class="obbtns">${outBtn('none', 'No answer')}${outBtn('vm', 'Left voicemail')}${outBtn('back', 'Call back')}${outBtn('text', 'They said “text me”')}${outBtn('no', 'Not interested')}${outBtn('wrong', 'Wrong number')}${outBtn('booked', 'Booked a meeting', 'go')}</div>
      ${O.form ? whenForm(c) : ''}</div>
    <details><summary>Pitch, voicemail and answers to pushback</summary><p><b>If they say go ahead</b><br>${esc(w.pitch)}</p><p><b>Ask for the meeting</b><br>${esc(w.close)}</p><p><b>Voicemail</b><br>${esc(w.voicemail)}</p>${K.pushback(l).map(([a, b]) => `<p><b>“${esc(a)}”</b><br>${esc(b)}</p>`).join('')}</details>
  </section>`;
}
const longDay = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });
const isSat = d => new Date(d + 'T12:00:00').getDay() === 6;
function shut(q) {
  const g = grid(), day = !g.ahead ? 'Today' : g.ahead === 1 ? 'Tomorrow' : longDay(g.day);
  let h = g.ahead ? (isSat(g.day) ? 10 : 15) : g.h0 + 1; if (!g.ahead) while (h < LAST && !total(g, h)) h++;
  const n = h < LAST ? total(g, h) : 0;
  const t = O.zone && q.all.length ? [`Nobody in ${zname(O.zone)} is open right now`, `${plural(q.all.length, 'business', 'businesses')} in other time zones ${q.all.length === 1 ? 'is' : 'are'}.`]
    : !g.pool && only() ? [`No ${only()} left to call`, 'Find 10 more, or show everybody else on your list.']
    : !g.pool ? ['Nobody left to call', 'Find more below, or bring in a list on Skye\'s “Find leads” screen.']
    : n ? [`${day} at ${hour12(h)}, ${n} on your list ${n === 1 ? 'is' : 'are'} open`, 'Until then, build the ad plans for your meetings or find more leads out west.']
    : ['No more calls today', 'Build the ad plans for your meetings, or find more leads out west.'];
  return `<section class="obcard obshut"><h2>${esc(t[0])}</h2><p class="obsub">${esc(t[1])}</p><div class="row">${O.zone ? '<button class="go" data-act="obZone" data-k="">Show every time zone</button>' : ''}${findBtn(O.zone)}${!g.pool && only() ? '<button data-act="obWide">Show everybody</button>' : ''}</div></section>`;
}
/* who the list is cut down to, in words. '' when it shows everybody */
const only = () => O.wide ? '' : LIB.TRADE_SETS.filter(([k]) => K.niche().includes(k)).map(x => x[1].toLowerCase()).join(', ');
function onlyLine() {
  if (!K.niche().length) return '';
  return `<p class="small mute obonly">${O.wide ? 'Showing everybody on your list.' : `Only ${esc(only())}, plus anybody you already talk with.`} <button class="linkbtn" data-act="obWide">${O.wide ? `Only ${esc(LIB.TRADE_SETS.filter(([k]) => K.niche().includes(k)).map(x => x[1].toLowerCase()).join(', '))}` : 'Show everybody'}</button></p>`;
}
const findBtn = (z, cls = '') => K.cap.web ? `<button class="${cls}" data-act="obFind" data-k="${esc(z || '')}" ${O.finding ? 'disabled' : ''}>${O.finding ? '<span class="spin"></span> Searching…' : `Find 10 more in ${esc(zname(zoneFor(z)))}`}</button>` : '';
function lastLine() {
  const x = O.last; if (!x) return '';
  const cal = x.kind === 'booked' ? (x.cal === 'done' ? '<span class="small">On your calendar.</span>' : `<button class="sm" data-act="obCal" ${x.cal ? 'disabled' : ''}>${x.cal ? '<span class="spin"></span> Adding…' : 'Add to Google Calendar'}</button><button class="sm" data-act="obAudit" data-id="${esc(x.id)}">Build their ad plan</button>`) : '';
  const l = x.kind === 'text' && S.leads[x.id], text = l?.txt && !l.txt.sent ? `<section class="card txnow" aria-label="Their text">${K.texts.card(l)}</section>` : '';
  return `<div class="oblast" role="status"><span><b>${esc(x.name)}</b>: ${esc(x.done)}</span><span class="row">${cal}<button class="sm" data-act="obUndo">Undo</button></span></div>${text}`;
}
/* leads per time zone and hour, from now on. A zone with no leads offers to go find some */
function heat() {
  const g = grid(), two = g.ahead || g.h0 < 15, part = two ? O.part || (g.ahead ? (isSat(g.day) ? 'am' : 'pm') : 'am') : 'pm', hs = HOURS[part].filter(h => h >= g.h0);
  const max = Math.max(1, ...LIB.ZONES.flatMap(z => hs.map(h => g.rows[z.k][h] || 0))), have = {};
  for (const l of K.leads()) { if (aside(l) || (!O.wide && !LIB.inNiche(l, K.niche()) && !CALLABLE.has(l.status))) continue; const z = LIB.zoneOf(l); have[z] = (have[z] || 0) + 1; }
  const day = !g.ahead ? 'The rest of today' : g.ahead === 1 ? 'Tomorrow' : longDay(g.day);
  const cell = (z, h) => { const n = g.rows[z][h] || 0; return `<td class="${n ? '' : 'zero'}" style="--v:${n ? (0.12 + 0.5 * n / max).toFixed(2) : 0}">${n || '<span aria-hidden="true">·</span><span class="sr">0</span>'}</td>`; };
  const row = z => have[z.k] || !K.cap.web ? hs.map(h => cell(z.k, h)).join('') : `<td class="none" colspan="${hs.length}">No leads yet. <button class="linkbtn" data-act="obFind" data-k="${z.k}" ${O.finding ? 'disabled' : ''}>Find 10</button></td>`;
  return `<section class="card obheat"><div class="spread" style="margin-bottom:10px"><h3 style="margin:0">${esc(day)}</h3>${two ? `<div class="tabs" role="group" aria-label="Part of the day"><button class="sm" aria-pressed="${part === 'am'}" data-act="obPart" data-k="am">Before 3 PM</button><button class="sm" aria-pressed="${part === 'pm'}" data-act="obPart" data-k="pm">After 3 PM</button></div>` : ''}</div>
    <table class="heat" style="max-width:${84 + hs.length * 74}px"><caption class="sr">Businesses on your list that are open, by their time zone and the hour in your time</caption><thead><tr><th scope="col"><span class="sr">Time zone</span></th>${hs.map(h => h === g.h0 ? '<th scope="col" class="now">Now</th>' : `<th scope="col">${h % 12 || 12}<small>${h < 12 ? 'AM' : 'PM'}</small></th>`).join('')}</tr></thead>
    <tbody>${LIB.ZONES.filter(z => have[z.k] || towns(z.k).length).map(z => `<tr><th scope="row"><button data-act="obZone" data-k="${z.k}" aria-pressed="${O.zone === z.k}">${z.name}</button></th>${row(z)}</tr>`).join('')}
    <tr class="tot"><th scope="row">All</th>${hs.map(h => `<td>${total(g, h) || 0}</td>`).join('')}</tr></tbody></table>
    <p class="small mute" style="margin-bottom:0">How many are open, by the hour in your time. ${O.zone ? `Now showing only ${esc(zname(O.zone))}. <button class="linkbtn" data-act="obZone" data-k="">Show all</button>` : 'Tap a time zone to call only there.'}${isSat(g.day) ? ' It\'s a Saturday, so some of these will be closed or answer from the job.' : ''}</p></section>`;
}
function upNext(q) {
  const a = inPlay(q).filter(x => x.l.id !== O.cur).slice(0, 5);
  if (!a.length) return '';
  return `<section class="card obnext"><div class="spread"><h3 style="margin:0">Up next</h3>${findBtn(O.zone, 'sm')}</div>
    ${a.map(({ l, c, sc, due, tx, fb, studied }) => `<div class="item"><span class="score ${K.scoreClass(sc)}" title="How well Meta ads fit them, 0 to 100">${sc}</span><div><div class="t">${esc(l.name)}</div><div class="s">${esc([l.town && l.state ? `${l.town}, ${l.state}` : l.town || l.state, l.trade].filter(Boolean).join(' · '))}</div><div class="s">${esc(LIB.fmtMin(c.min))} there · ${due ? 'they picked this time' : esc(LIB.closes(c))}${tx ? ' · quiet since your text' : fb ? ' · from Facebook' : studied ? ' · researched' : ''}</div></div><div class="acts"><button class="sm" data-act="obPick" data-id="${esc(l.id)}">Call this one</button></div></div>`).join('')}</section>`;
}
/* what the scheduled runs do, from meta/auto, with the last thing each one left here */
function autopilot() {
  const newest = (o, f = x => x) => Object.values(o).filter(f).sort((a, b) => (num(b.at) || 0) - (num(a.at) || 0))[0], st = newest(S.stock), pr = newest(S.prep, p => p.leads && !p.kind), fb = newest(S.prep, p => p.owners);
  const n = (o, x) => K.sum(Object.values(o).filter(y => y.day === x.day && y.leads && !y.kind), y => y.leads.length); // the search saves one batch for each time zone
  const last = {
    stock: st && `Last: ${st.label}, ${plural(n(S.stock, st), 'lead')}, saved ${fmtWhen(st.at)}.${String(st.day) < today() ? ' Nothing for today yet.' : ''}`,
    prep: pr && `Last: ${plural(n(S.prep, pr), 'lead')}, ${fmtWhen(pr.at)}.`,
    fb: fb && `Last: ${plural(fb.owners.length, 'owner')}, ${fmtWhen(fb.at)}.`
  };
  const mail = K.reach?.waiting().length || 0, on = !!K.mailer?.on();
  const rows = S.auto.map(a => `<div class="obauto"><b>${esc(a.name)}</b><span class="mute">${esc(a.when)}</span><p>${esc(a.what)}${last[a.k] ? ` <span class="mute">${esc(last[a.k])}</span>` : ''}</p></div>`);
  rows.push(`<div class="obauto"><b>Cold email</b><span class="mute">${on ? 'on' : 'not on yet'}</span><p>${on ? 'Blake sends these on workdays.' : 'Blake\'s job, once he has a mailbox to send from.'}${mail ? ` ${plural(mail, 'email')} ${mail === 1 ? 'is' : 'are'} written.` : ''} <a href="#email">${on ? 'See what goes out next' : 'See what\'s missing'}</a>.${S.settings.address ? '' : ' Emails stay blocked until your <a href="#setup">mailing address</a> is in Settings. That\'s the law, and a PO box works.'}</p></div>`);
  return `<section class="card obself"><h3>Working without you</h3>${rows.join('')}<p class="small mute" style="margin-bottom:0">The calls themselves are yours. Robocalls and AI voice calls to prospects are illegal without their OK, and a real person closes better.</p></section>`;
}
function working() {
  const a = calls(), t = tally(a);
  if (a.length < 30) return `<section class="card" style="margin-top:16px"><h3>What's working</h3><p class="mute" style="margin:0">After 30 logged calls, this shows which time zones, hours and trades pick up, so you can spend your time there. ${a.length ? `${a.length} so far.` : 'None logged yet.'}</p></section>`;
  const by = f => { const m = {}; for (const x of a) { const k = f(x); if (k) (m[k] = m[k] || []).push(x); } return Object.entries(m).map(([k, v]) => ({ k, ...tally(v) })).filter(x => x.calls >= 5).sort((x, y) => y.answered / y.calls - x.answered / x.calls); };
  const part = x => { const h = LIB.zoneClock(LIB.zoneOf(x.l) || 'ET', new Date(x.at)).min / 60; return h < 11 ? '8 to 11 AM' : h < 14 ? '11 AM to 2 PM' : h < 17 ? '2 to 5 PM' : 'After 5 PM'; };
  const z = by(x => zname(LIB.zoneOf(x.l))), hi = z.find(x => x.calls >= 15), lo = [...z].reverse().find(x => x.calls >= 15);
  const pct = x => Math.round(x.answered / x.calls * 100);
  const tip = hi && lo && hi !== lo && pct(hi) >= pct(lo) + 8 ? `${hi.k} picks up ${pct(hi)}% of the time, ${lo.k} ${pct(lo)}%. ${Math.min(hi.calls, lo.calls) >= 60 ? `Spend more of your calls on ${hi.k}.` : 'That\'s from few calls so far, so treat it as a hint.'}` : `${pct(t)}% of calls get answered so far.`;
  const tb = (label, rows) => rows.length ? `<table class="obrates"><thead><tr><th scope="col">${label}</th><th scope="col">Calls</th><th scope="col">Answered</th><th scope="col">Booked</th></tr></thead><tbody>${rows.slice(0, 6).map(x => `<tr><th scope="row">${esc(x.k)}</th><td>${x.calls}</td><td>${pct(x)}%</td><td>${x.booked}</td></tr>`).join('')}</tbody></table>` : '';
  return `<section class="card" style="margin-top:16px"><h3>What's working</h3><p>${esc(tip)}</p><div class="obthree">${tb('Time zone', z)}${tb('Their time', by(part))}${tb('Trade', by(x => x.l.trade))}</div></section>`;
}
function progress() {
  const t = K.jv?.target?.() || 10, d = tally(calls().filter(x => x.at >= midnight()));
  return `<div class="obprog"><div class="spread"><b>${d.calls} of ${t} calls today</b><span class="mute small">${d.calls ? `${d.answered} answered · ${d.booked} booked` : grid().ahead || !grid().pool ? 'Tap Call to start' : `${grid().pool} lined up. Tap Call to start`}</span></div><div class="meter" role="img" aria-label="${d.calls} of ${t} calls"><i style="width:${Math.min(100, d.calls / t * 100).toFixed(1)}%"></i></div></div>`;
}
function vOutbound() {
  if (!K.leads().length) return `<h1>Outbound</h1>${K.cap.db && !S.loaded.stock ? '<div class="empty" style="margin-top:16px"><h3><span class="spin"></span> Loading your leads…</h3></div>' : `<div class="empty" style="margin-top:16px"><h3>No leads yet</h3><p>Bring in your leads sheet and this turns into your call list, sorted by who's open.</p><a href="#find">Import leads</a></div>`}`;
  const q = queue(), n = q.all.length, g = grid(), rt = routeText(g);
  const h1 = q.off ? (n ? `${plural(n, 'call back')} due` : 'No cold calls today') : n ? `${n} open right now` : 'Everyone\'s closed';
  const sub = q.off ? `It's ${q.off}. ${n ? 'They picked today, so call.' : 'Your list opens again '+ (g.ahead === 1 ? 'tomorrow' : longDay(g.day)) + '.'}`
    : n && g.ahead ? 'That\'s it for tonight. Anyone still open picks up at home by now.'
    : n && rt ? `Work your way west: ${rt}.`
    : n && q.all.filter(x => x.c.min >= 1080).length > n / 2 ? 'It\'s past 6 PM for most of these, so expect more voicemails.'
    : n ? `Open now: ${LIB.ZONES.filter(z => q.zones[z.k]).map(z => `${q.zones[z.k]} ${z.name}`).join(', ')}.`
    : rt ? `${g.ahead ? `${g.ahead === 1 ? 'Tomorrow' : longDay(g.day)} after 3` : 'Still to come'}: ${rt}.` : '';
  return `<div class="spread obhead"><div><h1>${esc(h1)}</h1>${sub ? `<p class="mute">${esc(sub)}</p>` : ''}${onlyLine()}</div></div>
    ${progress()}
    ${O.finding ? `<p class="note"><span class="spin"></span> ${esc(O.finding)}</p>` : n && n < THIN && !O.zone && K.cap.web ? `<div class="note warn spread"><span>Only ${n} on your list ${n === 1 ? 'is' : 'are'} still open.</span>${findBtn('')}</div>` : ''}
    <div class="obgrid"><div>${lastLine()}${card(q)}${autopilot()}</div><div>${heat()}${upNext(q)}</div></div>
    ${working()}`;
}
K.views.outbound = vOutbound;

/* ---------- buttons and fields ---------- */
Object.assign(K.acts, {
  obLog: d => { if (!O.cur) return; if (d.k === 'back' || d.k === 'booked') { O.form = O.form === d.k ? '' : d.k; O.f = { date: '', time: '' }; K.refresh(); return; } log(O.cur, d.k); },
  obSave: d => { if (O.cur) log(O.cur, d.k); },
  obForm: () => { O.form = ''; K.refresh(); },
  obSkip: d => { O.skip[d.id] = Date.now(); Object.assign(O, { cur: '', form: '', note: '', dialed: null, last: null }); moveOn(); },
  obPick: d => { Object.assign(O, { cur: d.id, form: '', note: '', dialed: null }); delete O.skip[d.id]; K.refresh(); $('#main').scrollTo({ top: 0, behavior: K.os.still() ? 'auto' : 'smooth' }); },
  obZone: d => { O.zone = O.zone === d.k ? '' : d.k; if (!O.dialed) O.cur = ''; K.refresh(); },
  obPart: d => { O.part = d.k; K.refresh(); },
  obWide: () => { O.wide = !O.wide; if (!O.dialed) O.cur = ''; K.refresh(); },
  obCopy: async d => { try { await navigator.clipboard.writeText(d.v); toast('Number copied.'); } catch { toast(`Copying was blocked. The number is ${d.v}.`, true); } if (O.cur) O.dialed = { id: O.cur, at: Date.now() }; K.refresh(); },
  obUndo: undo, obCal: addCal,
  obAudit: d => { S.audit = { ...S.audit, leadId: d.id, data: null, err: '' }; location.hash = '#audit'; },
  obFind: d => findMore(d.k)
});
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[data-dial]'); if (!a) return;
  O.dialed = { id: a.dataset.dial, at: Date.now() }; // the dialer opens first, then the card asks how it went
  setTimeout(K.refresh, 600);
});
K.change.push(el => { const k = el.dataset?.ob; if (!k) return false; if (k === 'note') O.note = el.value; else O.f[k] = el.value; return true; });
document.addEventListener('input', e => {
  const k = e.target.dataset?.ob; if (!k) return;
  if (k === 'note') O.note = e.target.value; else O.f[k] = e.target.value;
  const t = $('#obtheirs'), l = S.leads[O.cur]; if (t && l) t.textContent = theirs(O.f.date, O.f.time, LIB.callState(l));
  const w = $('#obclash'); if (w) w.textContent = K.g?.clash(O.f.date, O.f.time) || '';
});
setInterval(() => { if (S.view === 'outbound') K.refresh(); }, 60e3); // the clock moves even when nothing else does
K.hotMods.outbound = { save: () => ({ zone: O.zone, part: O.part, cur: O.cur, skip: O.skip, form: O.form, f: O.f, note: O.note, dialed: O.dialed, last: O.last, wide: O.wide }), load: d => { for (const k of ['zone', 'part', 'cur', 'skip', 'form', 'f', 'note', 'dialed', 'last', 'wide']) if (d[k] != null) O[k] = d[k]; } };

/* ---------- for Jarvis and the dashboard ---------- */
K.out = { say, queue, grid, route, routeText, calls, tally, zname, hour12, spoken, nextSearch, bookLink, aside };
});
