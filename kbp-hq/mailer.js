/* Cold email that goes out by itself: the switch at the top of the #email tab and what's behind it.
   A module for app.js, which writes and sends the one email (K.mailOne). Who may be written to is outreach.js.
   It works while KBP HQ is open on a device of the person who turned it on. Then it only ever sends
   - from a mailbox on your own domain. Google's rules keep cold email off free Gmail accounts,
   - what a person approved, the follow-ups of those, and what the runs wrote. That last kind waits
     until the next workday, so there's time to read it, change it or skip it,
   - on workdays from 9 to 4:30 where the business is, minutes apart, 5 a day to begin with.
   It reads the mailbox first, so nobody who answered or bounced hears from us again. The database's own
   lock (`acquire`) lets one open copy send at a time. Each lead is marked before their email goes, and a
   mark that was never cleared gets looked up in the Sent folder, so nobody gets the same email twice. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function mailer(K) {
'use strict';
const { S, LIB, esc, num, plural, today, ymd, toast } = K, RC = K.reach, MIN = 60e3, DAY = 864e5;
const A = { tab: 'm' + K.rid(), busy: false, doing: '', hold: '', wait: 0, read: 0, look: 0, miss: 0, other: 0 };
const FROM = 540, TO = 990;            // 9:00 to 16:30 where they are
const OLD = 10 * MIN;                  // how old a look at the mailbox may be, and how long a mark counts as "still sending"
/* Gmail said no before anything was sent. A person has to fix these, so it waits and says which */
const NO = ['server_not_connected', 'needs_reauth', 'not_in_manifest', 'blocked_by_policy', 'approval_required', 'selection_required', 'held_export'];
/* Gmail looked at it and refused, so that lead gets no more email. After any other error nobody knows if it
   went out: the mark stays, and the Sent folder has the answer */
const REFUSED = ['tool_error', 'invalid_request', 'invalid_argument'];

const auto = () => S.settings.mailAuto || {}, on = () => auto().on === true, low = e => String(e || '').trim().toLowerCase();
const isWork = day => new Date(day + 'T12:00:00').getDay() % 6 !== 0 && !LIB.holiday(day) && !/-12-(24|31)$/.test(day);
/* the first workday after the day of this moment */
function after(ms) {
  const d = new Date(ms || 0); d.setHours(12, 0, 0, 0);
  for (let i = 0; i < 12; i++) { d.setDate(d.getDate() + 1); if (isWork(ymd(d))) break; }
  return ymd(d);
}

/* ---------- how many a day ----------
   A mailbox nobody knows yet that sends 25 on its first day looks like spam. So 5 a day, and 5 more for
   every 5 days it has sent, up to the limit in Settings. */
const sent = () => Object.values(S.sends).filter(x => x.mode === 'send');
function limit() {
  const box = RC.conn() || RC.want(), days = new Set();
  for (const x of sent()) if (x.campaignId && low(x.from) === box) days.add(ymd(new Date(x.at)));
  days.delete(today());
  return Math.min(num(S.settings.dailyCap) || 25, 25, 5 * (1 + Math.floor(days.size / 5)));
}
const doneToday = () => sent().filter(x => ymd(new Date(x.at)) === today()).length;

/* ---------- who is next, and when ---------- */
const lead = (step, c) => (step > 0 ? 2 : c ? 1 : 0); // follow-ups, then what a person approved, then what the runs wrote
function line() {
  const had = new Set(sent().map(x => low(x.to))), seen = new Set(), out = [];
  for (const c of RC.camps()) for (const { l, step } of K.dueList(c)) out.push({ l, step, c, day: today() });
  for (const l of RC.waiting()) out.push({ l, step: 0, c: null, day: after(Math.max(num(l.prep.mail.at) || 0, num(auto().at) || 0)) });
  return out.sort((x, y) => lead(y.step, y.c) - lead(x.step, x.c) || K.score(y.l) - K.score(x.l))
    .filter(x => { const e = low(x.l.email); return x.step > 0 || (!had.has(e) && !seen.has(e) && !!seen.add(e)); }); // two leads can share an address
}
const zone = l => { const z = LIB.zoneOf(l); return z ? { z, from: FROM } : { z: 'ET', from: 660 }; }; // no idea where they are: from 11 Eastern it's morning everywhere
function isOpen(l, at = new Date()) { const { z, from } = zone(l), c = LIB.zoneClock(z, at); return isWork(c.ymd) && c.min >= from && c.min < TO; }
/* the first moment from `at` on that it's 9 to 4:30 on a workday there */
function opens(l, at) {
  const { z, from } = zone(l);
  for (let i = 0; i < 12; i++) {
    const d = new Date(at.getTime() + i * DAY), c = LIB.zoneClock(z, d);
    if (!isWork(c.ymd) || (!i && c.min >= TO)) continue;
    return !i && c.min >= from ? at : new Date(d.getTime() + (from - c.min) * MIN);
  }
  return null;
}
function plan(at = new Date()) {
  const all = line(), max = limit(), n = doneToday(), left = Math.max(0, max - n), tomorrow = new Date(at); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(0, 5, 0, 0);
  const now = left ? all.find(x => x.day <= today() && isOpen(x.l, at)) || null : null;
  let next = null; // for the screen: the first one that will be allowed, and when
  for (const x of all.slice(0, 80)) {
    const from = new Date(Math.max(at, left ? num(S.mailer?.next) || 0 : tomorrow, x.day > today() ? new Date(x.day + 'T00:00:00') : 0)), t = opens(x.l, from);
    if (t && (!next || t < next.at)) next = { l: x.l, at: t };
  }
  return { all, now, next, max, n, left };
}

/* ---------- what keeps it from sending ---------- */
function blocks() {
  const w = RC.want();
  if (!w || RC.free(w)) return `It needs a mailbox on your own domain. ${w ? `${w} is a free one, and Google doesn't allow cold email from those.` : 'Put its address in in Milo\'s workspace.'}`;
  if (RC.wrong()) return `Claude is connected to ${RC.conn()}, not ${w}. Switch it in claude.ai under Customize, then Connectors.`;
  return S.settings.address ? '' : 'Your mailing address is missing. Milo has the place for it, and the law wants it in every cold email.';
}
const keep = patch => { S.mailer = { ...(S.mailer || {}), ...patch }; return K.put('meta/mailer', JSON.parse(JSON.stringify(S.mailer)), false); };
const stop = why => keep({ pause: { why, at: Date.now() } });

/* ---------- reading the mailbox before writing from it ---------- */
const gmail = (query, n = 25) => K.tool('Gmail', 'search_threads', { query, pageSize: n, view: 'THREAD_VIEW_SUMMARY' }).then(p => p?.threads || []);
const wrote = () => Object.values(S.leadDocs).filter(l => l.seq && !l.gone && K.emailOk(l.email));
/* "Address not found" and the like come from the mail system itself. One that says "will try again" isn't final */
async function bounces() {
  const open = wrote().filter(l => (l.seq.step ?? -1) >= 0 && !l.bounced && Date.now() - num(l.seq.lastAt) < 14 * DAY); if (!open.length) return;
  for (const t of await gmail('from:(mailer-daemon OR postmaster) newer_than:14d')) {
    const text = JSON.stringify(t); if (/\(delay\)|temporary problem|will (retry|try again)|still trying/i.test(text) && !/\(failure\)|not found|wasn't delivered|couldn't be delivered/i.test(text)) continue;
    const who = new Set(K.emailsIn(t));
    for (const l of open) if (t.id === l.seq.threadId || who.has(low(l.email))) {
      if (S.leads[l.id]?.bounced) continue;
      await K.logLead(l.id, 'Email bounced', { bounced: true, seq: { ...l.seq, stopped: true, sending: null }, ...(l.status === 'Emailed' ? { status: LIB.tries(l) ? 'No answer' : 'Not called' } : {}) }); // they never got it, so they're for calling again
    }
  }
  const last = sent().filter(x => x.auto && !x.step && num(x.at) > (num(S.mailer?.since) || 0)).sort((a, b) => b.at - a.at).slice(0, 20), bad = last.filter(x => S.leads[x.leadId]?.bounced).length;
  if (bad >= 3) await stop(`${bad} of the last ${last.length} emails bounced. Too many of those and Gmail treats you as spam. Check where the addresses came from before you start it again.`);
}
/* a page that closed, or a Gmail that went quiet, between "sending" and "sent" */
async function settle() {
  for (const l of wrote()) {
    if (!stuck(l)) continue;
    const m = l.seq.sending, t = (await gmail(`in:sent to:${l.email.trim()} newer_than:30d`, 10)).find(x => [x, ...(x.messages || [])].some(y => Date.parse(y.date) >= m.at - 2 * MIN)), c = S.campaigns[l.seq.campaignId];
    if (t && c) await K.mailed(c, l, m.step, 'send', { subject: K.buildEmail(c, l, m.step).subject, threadId: t.id, at: num(m.at), auto: true });
    else await K.saveDoc('leads', l.id, { seq: { ...l.seq, sending: null } }); // it never left, so it can go out again
  }
}

/* ---------- one email ---------- */
async function send(x) {
  let c = x.c; const seq = c ? x.l.seq : RC.seqFor(x.l, await RC.campId()); c = c || S.campaigns[seq.campaignId];
  if (!c || !(await K.saveDoc('leads', x.l.id, { email: x.l.email, seq: { ...seq, sending: { step: x.step, at: Date.now(), tab: A.tab } } }))) throw new Error('The database didn\'t save. Nothing was sent.');
  const l = S.leads[x.l.id]; A.doing = l.name; K.refresh();
  try {
    await K.mailOne(c, l, x.step, 'send', { auto: true }); A.miss = 0;
  } catch (e) {
    if (NO.includes(e.code)) await K.saveDoc('leads', l.id, { seq: { ...l.seq, sending: null } });
    if (!REFUSED.includes(e.code)) throw e; // the mark stays, see settle()
    A.miss++; await K.logLead(l.id, `Email not sent: ${String(e.message).slice(0, 160)}`, { seq: { ...l.seq, sending: null, stopped: true } });
    if (A.miss >= 3) { A.miss = 0; await stop(`Gmail turned down 3 emails in a row. It said: ${String(e.message).slice(0, 200)}`); }
  }
  await keep({ next: Date.now() + (4 + Math.random() * 4) * MIN, by: S.me, max: limit() }); // the weekday run writes two days' worth of `max`
}
const stuck = l => !!l.seq.sending && Date.now() - num(l.seq.sending.at) >= OLD;
async function work() {
  const open = wrote().some(stuck); if (!open && (Date.now() < (num(S.mailer?.next) || 0) || !plan().now)) return;
  const ref = K.cap.db.doc('meta/mailer'), mine = await ref.acquire({ holder: A.tab, ttlMs: 5 * MIN });
  if (!mine?.acquired) { A.other = Date.now(); return; }
  A.other = 0;
  const saved = await ref.get(), st = (saved.exists && saved.data()) || {}; if (st.pause) return;
  await K.g.askGmail(); if (blocks()) return;
  if (!RC.conn()) throw new Error(`Gmail didn't say which address it is, and it has to be ${RC.want()}.`);
  if (open) await settle();
  if (Date.now() < (num(st.next) || 0)) return; // another device sent one a moment ago
  if (Date.now() - A.read > OLD) {
    if (!(await K.jv.readMail())) throw new Error('Gmail didn\'t show the replies, so nothing goes out until it does.');
    await bounces(); A.read = Date.now();
  }
  if (S.mailer?.pause || !on()) return;
  const x = plan().now; if (!x) return;                    // looked up again: somebody may have answered just now
  const doc = await K.cap.db.doc('leads/' + x.l.id).get(), q = doc.exists ? doc.data().seq : null; // and the saved copy has the last word
  if (q ? (q.step ?? -1) + 1 !== x.step || q.sending || q.stopped : x.c) return;
  await send(x);
}
const COLS = ['leads', 'stock', 'prep', 'campaigns', 'sends', 'suppress', 'people'];
const HERE = new Set(['email', 'blake', 'milo', 'floor']); // the screens that show what it's doing
async function tick(now) {
  if (A.busy || !on() || auto().who !== S.me || !K.cap.db || !K.cap.mcp || S.mailer?.pause || S.mail.busy || !COLS.every(c => S.loaded[c]) || (!now && Date.now() < A.wait)) return;
  if (RC.wrong() && Date.now() > A.look) { A.look = Date.now() + 5 * MIN; try { await K.g.askGmail(); } catch { /* the next try says why */ } } // switched over by now?
  if (blocks()) { if (HERE.has(S.view)) K.refresh(); return; }
  A.busy = true; A.hold = '';
  try { await work(); }
  catch (e) { A.hold = e.message; A.wait = Date.now() + (NO.includes(e.code) ? 15 : 5) * MIN; }
  A.busy = false; A.doing = ''; if (HERE.has(S.view)) K.refresh();
}

/* ---------- the switch ---------- */
async function turnOn() {
  const w = RC.want(), n = RC.waiting().length;
  if (!(await K.ask('Let KBP HQ send your cold emails?', `You get a test at ${w} first. Then they go out from there by themselves, while KBP HQ is open here.${n ? ` ${plural(n, 'written email')} ${n === 1 ? 'starts' : 'start'} going out ${say(after(Date.now()))}, so read ${n === 1 ? 'it' : 'them'} before that and skip what you don't like.` : ''} Is the mailbox new? Then give it two weeks of normal mail first, so fewer of these land in spam.`, 'Turn it on'))) return;
  const bad = await RC.wrongBox() || blocks(); if (bad) { toast(bad, true); return; }
  try { await K.tool('Gmail', 'send_message', { to: [w], subject: 'Test from KBP HQ', body: `It works. Your cold emails go out from this address by themselves now, on workdays from 9 to 4:30 where the business is.\n\nThis is what stands under every one of them:${K.footer()}` }); }
  catch (e) { toast(e.message, true); return; }
  const from = await RC.wrongBox(); if (from) { toast(from, true); return; } // an empty mailbox only says who it is once there's something in it
  Object.assign(A, { hold: '', wait: 0, miss: 0 });
  await keep({ next: 0, pause: null, since: Date.now(), by: S.me, max: limit() });
  await K.saveSettings({ mailAuto: { on: true, who: S.me, at: Date.now() } });
  toast(`It's on. Your test is in ${w}.`);
}
Object.assign(K.acts, {
  maOn: turnOn,
  maOff: () => { K.saveSettings({ mailAuto: { ...auto(), on: false } }); toast('Off. Nothing goes out until you press send.'); },
  maGo: async () => { Object.assign(A, { hold: '', wait: 0, miss: 0 }); await keep({ pause: null, since: Date.now(), next: 0 }); K.refresh(); await tick(true); K.refresh(); }
});

/* ---------- the screen ---------- */
const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const say = d => d === today() ? 'today' : d === K.addDays(1) ? 'tomorrow' : day(d);
const when = t => `${say(ymd(t))} at ${LIB.fmtMin(t.getHours() * 60 + t.getMinutes())}`;
/* one line on what it's doing, for the screen and for Jarvis */
function status(p = plan()) {
  const a = auto(); if (!on()) return 'Off. No email goes out by itself.';
  if (S.mailer?.pause) return `Stopped. ${S.mailer.pause.why}`;
  const b = blocks(); if (b) return `On hold. ${b}`;
  if (a.who !== S.me) return `On for ${a.who}. It sends while ${a.who} has KBP HQ open.`;
  if (A.doing) return `Sending to ${A.doing} now.`;
  if (A.hold) return `On hold. ${A.hold}`;
  const more = p.next ? `${p.next.at - Date.now() < 2 * MIN ? 'The next one goes out in a minute or two' : `The next one goes out ${when(p.next.at)}`}, to ${p.next.l.name}.` : '';
  if (!p.all.length) return 'Nothing left to send. New ones get written every weekday afternoon.';
  return `${p.left ? '' : `That's all ${p.max} for today. `}${more}${A.other && Date.now() - A.other < 6 * MIN ? ' Another open copy of KBP HQ is doing the sending.' : ''}`.trim();
}
/* `todo` are the steps still open, as rows from outreach.js, and `find` the row for getting addresses */
function card({ todo, find }) {
  const p = plan(), bad = on() && (S.mailer?.pause || blocks() || A.hold), cap = Math.min(num(S.settings.dailyCap) || 25, 25);
  return `<section class="card rcready rcauto" aria-label="Sending on its own"><div class="spread"><h2>Blake sends the email</h2><span class="pill ${!on() ? '' : bad ? 'warn' : 'ok'}">${!on() ? 'Off' : S.mailer?.pause ? 'Stopped' : bad ? 'On hold' : `On · ${p.n} of ${p.max} today`}</span></div>
    ${on() ? `<p class="${bad ? 'note warn' : ''}" aria-live="polite">${esc(status(p))}</p>
      <p class="small mute">It sends while KBP HQ is open here, on workdays from 9 to 4:30 where the business is. ${p.max < cap ? `${p.max} a day now, and 5 more after every 5 days of sending, up to ${cap}.` : `Up to ${cap} a day.`} An answer stops the follow-ups.</p>`
    : `<p>Turn this on and Blake sends your cold emails while KBP HQ is open. Workdays from 9 to 4:30 where the business is, a few minutes apart. 5 a day at first, then more each week, up to ${cap}.</p>`}
    ${todo ? `<p class="small" style="margin:16px 0 8px"><b>${on() ? 'To get it going again' : 'Do this first'}</b></p>${todo}` : ''}
    <div class="row" style="margin:14px 0">${on() ? `${S.mailer?.pause || A.hold ? `<button class="go" data-act="maGo" ${A.busy ? 'disabled' : ''}>Start again</button>` : ''}<button data-act="maOff">Turn it off</button>` : `<button class="go" data-act="maOn" ${todo || !K.cap.mcp ? 'disabled' : ''}>Turn it on</button>`}</div>
    ${find || ''}</section>`;
}
/* when an email a run wrote goes out if nobody touches it, or '' */
const goesOn = l => on() && !blocks() && !S.mailer?.pause ? say([after(Math.max(num(l.prep?.mail?.at) || 0, num(auto().at) || 0)), isWork(today()) ? today() : after(Date.now())].sort()[1]) : '';
/* Jarvis says it once when the sending stopped by itself */
function news() { const x = S.mailer?.pause; return on() && x && auto().who === S.me && K.jv.once('mailstop:' + x.at) ? [`The cold emails stopped, ${K.jv.addr()}. ${x.why}`, 'The button to start again is in Blake\'s workspace.'] : null; }
const numbers = () => { const p = plan(); return { on: on(), for: auto().who || '', status: status(p), sent_today: p.n, limit_today: p.max, lined_up: p.all.length }; };
K.mailer = { tick, card, goesOn, news, numbers, on, status, plan, limit, after, opens };
});
