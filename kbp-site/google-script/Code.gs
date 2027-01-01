/*
  KBP Agency: booking and phone alerts.
  This runs inside your own Google account. It does three jobs:

  1. Shows the KBP page your open times and puts every booked call on your Google Calendar.
  2. Rings your phone when something needs you: a new booking, a booked call about to start, a lead or client
     who wrote back, money from Stripe, or anything on your calendar that starts with "Jarvis".
  3. Rings when somebody fills in the form on a client's Facebook ad. Facebook adds them to a Google Sheet, and
     this reads every sheet whose name starts with "KBP leads:". It never changes a sheet or any other file.

  It reads your inbox to spot replies. It never deletes, moves or answers your mail. The only emails it sends
  are the booking emails written further down, and new leads to the owners you list under "owners".
  The setup steps are in README.md, one folder up.
*/

const SETTINGS = {
  caller: 'Kris',            // the name leads see
  agency: 'KBP Agency',
  page: '',                  // the page's web address, once it has one
  zone: 'America/New_York',  // every time below is in this time zone

  // When people can book you. Delete a day to close it. Two windows in one day: ['12:00', '13:00', '16:00', '20:00']
  hours: {
    Mon: ['16:00', '20:00'], Tue: ['16:00', '20:00'], Wed: ['16:00', '20:00'], Thu: ['16:00', '20:00'], Fri: ['16:00', '20:00'],
    Sat: ['10:00', '16:00']
  },
  closed: ['12-24', '12-25', '01-01', '07-04'], // month-day, every year. To close any other day, add an all-day event called Off to your calendar
  minutes: 15,               // how long a call is
  every: 30,                 // a start time every 30 minutes
  notice: 2,                 // hours. Nobody can book closer than this
  days: 10,                  // how many days ahead people can see
  perDay: 8,                 // most booked calls in one day
  calendar: '',              // empty means your main calendar. Or the name of another one of yours

  // Jarvis only rings between these times. Whatever happens outside them waits and comes in one call
  ringWeekdays: ['15:00', '21:00'],
  ringWeekends: ['09:00', '21:00'],
  ringBefore: 10,            // minutes of warning before a booked call
  hello: 'Sir, it\'s Jarvis.',
  voice: 'Polly.Brian-Neural',
  neverRing: [],             // emails that should never ring you: ['one@example.com', 'two@example.com']
  alwaysRing: [],            // emails that should always ring you

  // Owners who get each new lead by email within minutes, even while your phone stays quiet. The name has to match
  // the sheet: a sheet called "KBP leads: The Smith Team" goes with 'The Smith Team': 'owner@example.com'
  owners: {}
};

/* ---------- the three things you can run from the menu ---------- */

/* Run this once. It starts the check that runs every five minutes */
function setup() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  props_().setProperty('MAIL_SINCE', String(Date.now()));
  GmailApp.search('in:inbox newer_than:1d', 0, 1);
  const open = openTimes_(read_());
  cache_().remove('times');
  console.log(open.length ? 'Booking is ready. ' + open.length + ' open times in the next ' + SETTINGS.days + ' days. The first is ' + when_(open[0], SETTINGS.zone) + '.'
    : 'Booking is ready, but there are no open times. Check the hours at the top, and what is already on your calendar.');
  console.log('Calendars that can block a time: ' + calendars_().map(c => c.getName()).join(', ') + '.');
  console.log(missing_() || 'The phone is set up too. Run testCall to hear it.');
  console.log('Next: Deploy, New deployment, Web app, Execute as Me, access Anyone. Then send Claude the web app link.');
}

/* Run this after the four phone settings are in. Your phone should ring within a few seconds */
function testCall() {
  const why = missing_() || call_(['Your phone alerts are working. I will ring you when somebody books a call or writes back.']);
  if (why) throw new Error(why);
  console.log('Calling you now.');
}

/* Runs by itself every five minutes */
function tick() {
  const lock = LockService.getUserLock();
  if (!lock.tryLock(500)) return; // the last check is still busy
  try {
    let events = [];
    step_('calendar', () => { events = read_(); cache_().put('times', JSON.stringify(openTimes_(events)), 600); });
    step_('booked calls', () => watchCalendar_(events));
    step_('email', watchMail_);
    step_('client leads', watchLeads_);
    step_('alerts', deliver_);
    step_('tidy up', tidy_);
  } finally { lock.releaseLock(); }
}
/* one part failing must not stop the others */
function step_(name, job) { try { job(); } catch (err) { console.error(name + ': ' + err); } }

/* ---------- the page talks to these two ---------- */

function doGet() {
  try { return json_({ ok: true, minutes: SETTINGS.minutes, times: times_() }); }
  catch (err) { console.error(err); return json_({ ok: false, code: 'error', message: 'The calendar did not load. Please try again.' }); }
}

function doPost(e) {
  let sent;
  try { sent = JSON.parse(e.postData.contents); } catch (err) { sent = null; }
  if (!sent || typeof sent !== 'object') return json_({ ok: false, code: 'bad', message: 'That did not go through. Please try again.' });
  const lock = LockService.getScriptLock(); // one booking at a time, so nobody gets the same slot
  if (!lock.tryLock(20000)) return json_({ ok: false, code: 'busy', message: 'Somebody else is booking right now. Please press the button again.' });
  try { return json_(book_(sent)); }
  catch (err) { console.error(err); return json_({ ok: false, code: 'error', message: 'Something went wrong on my side. Please try again in a minute.' }); }
  finally { lock.releaseLock(); }
}

/* ---------- open times ---------- */

const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const WEEK = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const NOT_MINE = /#(holiday|weather|contacts|birthday)|addressbook#|@import\.calendar\.google\.com$/i; // holidays, birthdays and feeds
const CLOSED = /^\s*(day off|off|away|vacation|closed|busy|out of (office|town)|no calls)\b/i;             // an all-day event that starts with one of these closes the day

function props_() { return PropertiesService.getScriptProperties(); }
function cache_() { return CacheService.getScriptCache(); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function format_(t, pattern, zone) { return Utilities.formatDate(new Date(t), zone || SETTINGS.zone, pattern); }
function at_(day, time) { return Utilities.parseDate(day + ' ' + time, SETTINGS.zone, 'yyyy-MM-dd HH:mm').getTime(); }
function weekday_(day) { return WEEK[Number(format_(at_(day, '12:00'), 'u'))]; }
/* today and the days after it. Counted from noon, so a clock change can't skip or repeat a day */
function days_(from) {
  const noon = at_(format_(Date.now(), 'yyyy-MM-dd'), '12:00'), out = [];
  for (let d = from; d <= SETTINGS.days; d++) out.push(format_(noon + d * DAY, 'yyyy-MM-dd'));
  return out;
}
function calendars_() { return CalendarApp.getAllCalendars().filter(c => !NOT_MINE.test(c.getId()) && !c.isHidden()); }
function calendar_() { return (SETTINGS.calendar && CalendarApp.getCalendarsByName(SETTINGS.calendar)[0]) || CalendarApp.getDefaultCalendar(); }
/* everything on your calendars from yesterday to the last day people can book */
function read_() {
  const days = days_(-1), from = new Date(at_(days[0], '00:00')), to = new Date(at_(days[days.length - 1], '23:59'));
  return calendars_().reduce((all, c) => all.concat(c.getEvents(from, to)), []);
}
function isBooking_(e) { return /^KBP call:/.test(e.getTitle()) && e.getTag('kbp') === 'booking'; }
function isFree_(e) { try { return e.getTransparency() === CalendarApp.EventTransparency.TRANSPARENT; } catch (err) { return false; } }

function openTimes_(events, slack) {
  const S = SETTINGS, length = S.minutes * MIN, first = Date.now() + S.notice * HOUR - (slack || 0), busy = [], closed = {}, booked = {};
  events.forEach(e => {
    if (e.isAllDayEvent()) {
      if (!CLOSED.test(e.getTitle())) return;
      const zone = Session.getScriptTimeZone(), end = format_(e.getAllDayEndDate(), 'yyyy-MM-dd', zone);
      let t = e.getAllDayStartDate().getTime() + 12 * HOUR, n = 0;
      do { closed[format_(t, 'yyyy-MM-dd', zone)] = true; t += DAY; n++; } while (format_(t, 'yyyy-MM-dd', zone) < end && n < 60);
      return;
    }
    if (isFree_(e) || /^\s*jarvis\b/i.test(e.getTitle()) || e.getMyStatus() === CalendarApp.GuestStatus.NO) return; // a reminder isn't a meeting
    const start = e.getStartTime().getTime(), day = format_(start, 'yyyy-MM-dd');
    busy.push([start, e.getEndTime().getTime()]);
    if (/^KBP call:/.test(e.getTitle())) booked[day] = (booked[day] || 0) + 1;
  });
  const open = [];
  days_(0).forEach(day => {
    const span = S.hours[weekday_(day)] || [];
    if (closed[day] || S.closed.indexOf(day.slice(5)) >= 0 || booked[day] >= S.perDay) return;
    for (let i = 0; i + 1 < span.length; i += 2) {
      const end = at_(day, span[i + 1]);
      for (let t = at_(day, span[i]); t + length <= end; t += S.every * MIN) {
        if (t >= first && !busy.some(b => b[0] < t + length && b[1] > t)) open.push(t);
      }
    }
  });
  return open;
}
/* the page asks often, so the answer is kept for a few minutes. A booking always checks the real calendar */
function times_() {
  const first = Date.now() + SETTINGS.notice * HOUR;
  let open;
  try { open = JSON.parse(cache_().get('times')); } catch (err) { open = null; }
  if (!Array.isArray(open)) { open = openTimes_(read_()); cache_().put('times', JSON.stringify(open), 600); }
  return open.filter(t => t >= first);
}

/* ---------- booking ---------- */

const EMAIL = /^[^\s@<>"',;:()]+@[^\s@<>"',;:()]+\.[a-z]{2,}$/i;
const ZONES = {
  'America/New_York': 'Eastern', 'America/Detroit': 'Eastern', 'America/Toronto': 'Eastern', 'America/Indiana/Indianapolis': 'Eastern', 'America/Kentucky/Louisville': 'Eastern',
  'America/Chicago': 'Central', 'America/Winnipeg': 'Central', 'America/Denver': 'Mountain', 'America/Boise': 'Mountain', 'America/Edmonton': 'Mountain', 'America/Phoenix': 'Arizona time',
  'America/Los_Angeles': 'Pacific', 'America/Vancouver': 'Pacific', 'America/Anchorage': 'Alaska time', 'America/Juneau': 'Alaska time', 'Pacific/Honolulu': 'Hawaii time'
};
/* "Wednesday, December 23 at 1:00 PM Pacific", in the lead's own time zone when we know it */
function when_(t, zone, short) {
  const z = ZONES[zone] ? zone : SETTINGS.zone;
  return format_(t, short ? 'EEE, MMM d' : 'EEEE, MMMM d', z) + ' at ' + format_(t, 'h:mm a', z) + ' ' + (ZONES[z] || '');
}
function clean_(v, max) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f\u007f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function phone_(digits) { return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6); }
function firstName_(name) { return String(name).split(' ')[0]; }

function book_(sent) {
  const S = SETTINGS, now = Date.now(), link = /https?:|www\./i, no = (field, message) => ({ ok: false, code: 'field', field: field, message: message });
  const p = {
    slot: Number(sent.slot), name: clean_(sent.name, 60), business: clean_(sent.business, 80), email: clean_(sent.email, 120).toLowerCase(),
    phone: String(sent.phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), trade: clean_(sent.trade, 40), note: clean_(sent.note, 400), from: clean_(sent.from, 200), zone: clean_(sent.zone, 40)
  };
  if (clean_(sent.extra, 5)) return { ok: false, code: 'bad', message: 'That did not go through. Please reload the page and try again.' }; // a box people can't see, so only robots fill it in
  if (p.name.length < 2 || link.test(p.name)) return no('name', 'Please add your name.');
  if (p.business.length < 2 || link.test(p.business)) return no('business', 'Please add your team or brokerage.');
  if (!/^[2-9]\d\d[2-9]\d{6}$/.test(p.phone)) return no('phone', 'Please enter a 10-digit US phone number.');
  if (!EMAIL.test(p.email)) return no('email', 'Please check your email address.');

  const events = read_(), P = props_(), count = 'N_' + format_(now, 'yyyy-MM-dd');
  /* the same person again: a double press, an answer that got lost on the way, or a change of mind */
  const before = events.filter(e => isBooking_(e) && e.getStartTime().getTime() > now && (e.getTag('phone') === p.phone || e.getTag('email') === p.email))[0];
  if (before && before.getStartTime().getTime() === p.slot) return { ok: true, slot: p.slot, minutes: S.minutes };
  const others = events.filter(e => e !== before);
  if (openTimes_(others, 30 * MIN).indexOf(p.slot) < 0) {
    cache_().remove('times');
    return { ok: false, code: 'taken', message: 'That time was just taken. Here are the ones still open.', times: openTimes_(events) };
  }
  if (Number(P.getProperty(count)) >= 20) return { ok: false, code: 'full', message: 'I can\'t take more bookings today. Please try again tomorrow.' };

  const theirs = when_(p.slot, p.zone), mine = when_(p.slot, S.zone);
  const facts = [
    'Phone: ' + phone_(p.phone), 'Email: ' + p.email, 'Name: ' + p.name, 'Business: ' + p.business, p.trade && 'Trade: ' + p.trade, theirs !== mine && 'Their time: ' + theirs,
    p.note && 'Note: ' + p.note, p.from && 'Came from: ' + p.from, 'Call with: ' + S.caller, 'Booked on the KBP page ' + when_(now, S.zone, true)
  ].filter(Boolean);
  const e = calendar_().createEvent('KBP call: ' + p.name + ', ' + p.business, new Date(p.slot), new Date(p.slot + S.minutes * MIN), {
    description: facts.concat(['', 'Before the call: make their two ads in KBP HQ (Ad plan) and email them over.']).join('\n')
  });
  try {
    const tags = { kbp: 'booking', phone: p.phone, email: p.email, name: p.name, business: p.business, zone: p.zone || S.zone, start: String(p.slot), made: String(now), reminded: 'no' };
    Object.keys(tags).forEach(k => e.setTag(k, tags[k]));
  } catch (err) { e.deleteEvent(); throw err; } // half a booking is worse than none
  /* the call is booked from here on. Nothing below may turn that into an error for them */
  step_('reminders', () => { e.removeAllReminders(); e.addPopupReminder(60); e.addPopupReminder(Math.max(5, S.ringBefore)); });
  if (before) step_('old time', () => before.deleteEvent()); // only our own earlier booking for the same person
  step_('count', () => { P.setProperty(count, String((Number(P.getProperty(count)) || 0) + 1)); remember_(p.email, p.name); });
  step_('open times', () => cache_().put('times', JSON.stringify(openTimes_(others).filter(t => t !== p.slot)), 600));

  let emailed = false;
  step_('confirmation email', () => {
    mail_(p.email, 'You\'re booked: ' + when_(p.slot, p.zone, true), [
      'Hi ' + firstName_(p.name) + ',', '',
      'You\'re booked. I\'ll call you at ' + phone_(p.phone) + ' on ' + theirs + '.', '',
      'Before we talk I\'ll make two ads for ' + p.business + ', so you have something real to look at. The call takes about ' + S.minutes + ' minutes and costs nothing.', '',
      'Want your headshot and logo on them? Reply with both, and with your brokerage\'s name and phone number.', '',
      'Need another time? Just reply' + (S.page ? ', or pick a new one here: ' + S.page : '') + '.'
    ], invite_(p, e.getId()));
    emailed = true;
  });
  step_('alert', () => tell_('b' + e.getId(), (before ? 'Booking moved. ' : 'New booking. ') + p.name + ' from ' + p.business + ', ' + mine + '.' + (p.note ? ' ' + p.note.slice(0, 90) + '.' : '') + ' Make their two ads before the call.'
    + (emailed ? '' : ' Their confirmation email did not go out, so text them.')));
  return { ok: true, slot: p.slot, minutes: S.minutes, moved: !!before, emailed: emailed };
}
function mail_(to, subject, lines, file) {
  const body = lines.concat(['', SETTINGS.caller, SETTINGS.agency]).join('\n');
  MailApp.sendEmail(Object.assign({ to: to, subject: subject, body: body, name: SETTINGS.caller + ' at ' + SETTINGS.agency }, file ? { attachments: [file] } : {}));
}
/* a small calendar file, so the call lands on their calendar too */
function invite_(p, id) {
  const stamp = t => format_(t, 'yyyyMMdd\'T\'HHmmss\'Z\'', 'UTC');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KBP Agency//Booking//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + id, 'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(p.slot), 'DTEND:' + stamp(p.slot + SETTINGS.minutes * MIN),
    'SUMMARY:Call with ' + SETTINGS.caller + ' at ' + SETTINGS.agency, 'DESCRIPTION:' + SETTINGS.caller + ' will call you at ' + phone_(p.phone) + '.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Call with ' + SETTINGS.agency, 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return Utilities.newBlob(lines.join('\r\n'), 'text/calendar', 'kbp-call.ics');
}
/* people who booked. When one of them emails you, Jarvis rings */
function people_() { try { return JSON.parse(props_().getProperty('PEOPLE')) || {}; } catch (err) { return {}; } }
function remember_(email, name) {
  const all = people_();
  delete all[email]; all[email] = name;
  while (JSON.stringify(all).length > 8000) delete all[Object.keys(all)[0]]; // the oldest go first
  props_().setProperty('PEOPLE', JSON.stringify(all));
}

/* ---------- what is worth ringing about ---------- */

function watchCalendar_(events) {
  const now = Date.now(), S = SETTINGS;
  events.forEach(e => {
    if (e.isAllDayEvent()) return;
    const title = e.getTitle(), at = e.getStartTime().getTime(), id = e.getId() + at;
    /* anything you or KBP HQ put on the calendar as "Jarvis: call The Smith Team" rings at that time, day or night */
    if (/^\s*jarvis\b/i.test(title)) {
      if (at <= now + 2.5 * MIN && at > now - 10 * MIN) tell_('j' + id, 'You asked me to remind you: ' + (title.replace(/^\s*jarvis\s*[:,.-]*\s*/i, '') || 'it is time') + '.', { asked: true, until: at + HOUR });
      return;
    }
    if (/^KBP alert:/.test(title)) { if (e.getEndTime().getTime() < now - 6 * HOUR && e.getTag('kbp') === 'note') e.deleteEvent(); return; } // our own pop-ups, cleared once they are old
    if (!isBooking_(e) || at <= now) return;
    const zone = e.getTag('zone'), email = e.getTag('email'), name = e.getTag('name') || '', number = phone_(e.getTag('phone') || '');
    if (e.getTag('start') !== String(at)) { // you moved it on your calendar, so they need to know
      e.setTag('start', String(at)); e.setTag('reminded', 'no');
      mail_(email, 'New time for our call: ' + when_(at, zone, true), ['Hi ' + firstName_(name) + ',', '', 'I had to move our call. I\'ll now call you at ' + number + ' on ' + when_(at, zone) + '.', '', 'If that doesn\'t work, just reply and we\'ll find another time.']);
    }
    const left = at - now;
    if (left <= 62 * MIN && left > 20 * MIN && e.getTag('reminded') !== 'yes' && at - Number(e.getTag('made')) > 3 * HOUR) {
      e.setTag('reminded', 'yes');
      mail_(email, 'Today: your call with ' + S.agency, ['Hi ' + firstName_(name) + ',', '', 'I\'ll call you in about an hour, on ' + when_(at, zone) + ', at ' + number + '.', '', 'If something came up, just reply and we\'ll find another time.']);
    }
    if (left <= (S.ringBefore + 2.5) * MIN) tell_('s' + id, 'Your call with ' + name + ' from ' + e.getTag('business') + ' is in about ' + Math.max(1, Math.round(left / MIN)) + ' minutes. The number is on your calendar. Have their two ads open.', { asked: true, until: at });
  });
}

const ROBOT = /no-?reply|do-?not-?reply|notifications?@|mailer-daemon|postmaster|newsletter|^(news|updates?|alerts?|marketing|billing|info-?mail)@/i;
const OURS = /\bKBP(?!s\b)/i;
function address_(from) { return ((/<([^<>]+@[^<>]+)>\s*$/.exec(from) || [])[1] || from || '').trim().toLowerCase(); }
/* what they wrote themselves, without the older message under it */
function top_(body) { return String(body || '').replace(/\r/g, '').split(/\n(?:On [^\n]{5,200}(?:\n[^\n]{0,120})?wrote:|-{2,} ?Original Message|_{10,}|From: .+\nSent: )/)[0].split('\n').filter(l => !/^\s*>/.test(l)).join('\n').trim(); }

function watchMail_() {
  const P = props_(), S = SETTINGS, now = Date.now(), since = Math.max(Number(P.getProperty('MAIL_SINCE')) || now - 10 * MIN, now - DAY);
  const me = Session.getEffectiveUser().getEmail().toLowerCase(), people = people_(), listed = (list, a) => list.some(x => String(x).trim().toLowerCase() === a);
  GmailApp.search('in:inbox -from:me after:' + Math.floor(since / 1000), 0, 20).forEach(thread => {
    const all = thread.getMessages();
    all.filter(m => m.getDate().getTime() >= since - MIN).forEach(m => {
      const from = m.getFrom(), a = address_(from), subject = m.getSubject() || '', body = m.getPlainBody() || '';
      if (!a || a === me || listed(S.neverRing, a)) return;
      if (/@([\w-]+\.)*stripe\.com$/.test(a)) { if (/\$\s?\d|payment|paid|payout/i.test(subject)) tell_('m' + m.getId(), 'Stripe wrote: ' + subject + '.'); return; }
      const known = listed(S.alwaysRing, a) || people[a];
      if (!known) {
        if (ROBOT.test(a) || m.getHeader('List-Unsubscribe')) return;
        if (!OURS.test(subject) && !OURS.test(body) && !all.some(x => address_(x.getFrom()) === me && (OURS.test(x.getSubject()) || OURS.test(x.getPlainBody())))) return;
      }
      const text = top_(body), money = (/\$\s?\d[\d,]*(?:\.\d+)?(?:\s?k\b)?/i.exec(text) || [])[0], name = people[a] || clean_(from.replace(/<[^<>]*>\s*$/, '').replace(/"/g, ''), 60) || a;
      tell_('m' + m.getId(), name + (all.length > 1 ? ' emailed you back.' : ' emailed you.') + (money ? ' They mention ' + money + '.' : '') + (text ? ' It says: ' + text.replace(/\s+/g, ' ').slice(0, 220) : ' There is no text, so have a look at it.'));
    });
  });
  P.setProperty('MAIL_SINCE', String(now - 3 * MIN)); // a little overlap. Nothing is told twice
}

/* People who filled in the form on a client's ad. Facebook names the columns itself, and every question on the form
   is a column too, so headings are matched loosely. KBP HQ reads the same sheets the same way, in care.js */
const HEADS = {
  id: /^(lead )?id$/,
  at: /^(created( time| at| date)?|time( created| submitted)?|submitted( at| on)?|date( created| submitted)?|timestamp)$/,
  name: /^(your )?(full )?name$|^first (and )?last name$|^nombre( completo)?$/,
  first: /^first( name)?$/,
  last: /^last( name)?$|^surname$|^apellidos?$/,
  phone: /^(your )?(work |mobile |cell |home )?(phone|telephone|mobile|cell|telefono)( number| no| numero)?$/,
  email: /^(your )?(work )?(e ?mail|correo electronico)( address)?$/
};
const NOT_ASKED = /^(ad|ad ?set|campaign|form|page|leadgen|partner|platform|vehicle)( (id|name))?$|^is organic$|^inbox( url)?$|^(lead )?status$/;
function head_(t) { return clean_(t, 200).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function bare_(v) { return clean_(v, 300).replace(/^[a-z]{1,2}:(?=\+?\d)/i, ''); } // Facebook writes p:+16105550142, so a sheet leaves the number alone
/* the rows of one sheet, oldest first */
function leads_(rows) {
  let at = {}, top = -1, best = 1, names = [];
  rows.slice(0, 5).forEach((r, i) => {
    const h = r.map(head_), found = {};
    Object.keys(HEADS).forEach(k => { const n = h.findIndex(t => HEADS[k].test(t)); if (n >= 0) found[k] = n; });
    if (Object.keys(found).length > best) { best = Object.keys(found).length; at = found; top = i; names = h; }
  });
  if (top < 0) return [];
  const used = Object.keys(at).map(k => at[k]);
  return rows.slice(top + 1).map(r => {
    const get = k => at[k] === undefined ? '' : bare_(r[at[k]]), asked = r.map(bare_).map((v, i) => names[i] && v && used.indexOf(i) < 0 && !NOT_ASKED.test(names[i]) ? { q: clean_(rows[top][i], 120).replace(/_+/g, ' '), a: / /.test(v) ? v : v.replace(/_+/g, ' ') } : null).filter(Boolean);
    const when = get('at').replace(/(\d:\d\d(?::\d\d)?(?:\.\d+)?) ?([+-]\d\d)(\d\d)$/, '$1$2:$3'), t = Date.parse(when);
    const digits = (get('phone') || (asked.filter(x => /^\+?[\d ().-]{10,20}$/.test(x.a))[0] || {}).a || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    const name = get('name') || get('first'), last = get('last');
    const x = { name: clean_(name.toLowerCase().indexOf(last.toLowerCase()) >= 0 ? name : name + ' ' + last, 48), phone: digits.length === 10 ? phone_(digits) : digits, email: get('email'), asked: asked, at: t || 0, sure: t > 0 && /\d:\d\d.*(Z|[+-]\d\d:?\d\d)$/.test(when) };
    x.test = r.some(v => /<\s*test lead/i.test(v)) || /^test@(fb|meta|facebook)\.com$/i.test(x.email);
    x.key = get('id') || when + x.name + digits + x.email;
    return x;
  }).filter(x => x.name || x.phone || x.email || x.asked.length);
}
function watchLeads_() {
  const P = props_(), now = Date.now(), S = SETTINGS, files = DriveApp.searchFiles('title contains "KBP leads" and mimeType = "application/vnd.google-apps.spreadsheet" and trashed = false');
  for (let i = 0; i < 40 && files.hasNext(); i++) {
    const f = files.next(), client = clean_((/^\s*KBP leads\s*:(.+)$/i.exec(f.getName()) || [])[1], 60), key = 'L_' + f.getId(), changed = f.getLastUpdated().getTime();
    let was;
    try { was = JSON.parse(P.getProperty(key)); } catch (err) { was = null; }
    /* a sheet nothing happened to stays closed. Google can be slow to say that one changed, so it gets another look for a while, and once an hour */
    if (!client || (was && was.changed >= changed && now - changed > 20 * MIN && now - was.read < HOUR)) continue;
    step_('leads for ' + client, () => {
      const all = leads_(SpreadsheetApp.openById(f.getId()).getSheets()[0].getDataRange().getDisplayValues()), first = was ? was.first : now;
      const to = Object.keys(S.owners || {}).filter(k => k.trim().toLowerCase() === client.toLowerCase()).map(k => String(S.owners[k]).trim())[0];
      P.setProperty(key, JSON.stringify({ changed: changed, read: now, count: all.length, first: first }));
      all.forEach((x, n) => {
        if (x.sure ? x.at < Math.max(first - 30 * MIN, now - 2 * DAY) : !was || n < was.count) return; // it was there before this started watching, or it's old news
        const id = 'l' + f.getId().slice(0, 10) + x.key, who = [x.name || 'No name', x.phone || x.email].filter(Boolean).join(', ');
        if (x.test) { tell_(id, 'The test lead for ' + client + ' came through. Real ones will ring you.'); return; }
        const isNew = tell_(id, 'New lead for ' + client + (x.sure ? ' at ' + format_(x.at, 'h:mm a') : '') + ': ' + who + '. ' + (x.asked.length ? x.asked.map(a => a.a).join(', ').slice(0, 90) + '. ' : '') + (to ? 'The owner gets it by email too.' : 'Get it to the owner now.'));
        if (!isNew || !to) return;
        try {
          mail_(to, 'New lead from your ad' + (x.name ? ': ' + x.name : ''), ['You have a new lead from your Facebook ad.', ''].concat([x.name, x.phone, x.email].filter(Boolean), x.asked.slice(0, 10).map(a => a.q + ': ' + a.a), ['', 'Can you call them now, while it\'s fresh?']));
        } catch (err) { tell_('x' + id, 'I could not email ' + client + ' their new lead, so text it to them.'); throw err; }
      });
    });
  }
}

/* ---------- ringing you ---------- */

let told = 0; // keeps alerts from the same moment in order
/* saves an alert once, and says whether it was new. "asked" means it has its own time, so it doesn't wait for the ringing hours */
function tell_(key, text, more) {
  const P = props_(), id = 'S_' + key.replace(/\W/g, '').slice(-140), o = more || {};
  if (P.getProperty(id)) return;
  P.setProperty(id, String(Date.now()));
  P.setProperty('Q_' + Date.now() + '_' + (1000 + told++) + Math.random().toString(36).slice(2, 7), JSON.stringify({ text: speak_(text), asked: !!o.asked, until: o.until || Date.now() + 2 * DAY }));
  return true;
}
function speak_(t) { return String(t).replace(/https?:\/\/\S+/g, 'a link').replace(/[^\x20-\x7e\u00a1-\u024f\u2018-\u201d\u2013\u2014]/g, ' ').replace(/\s+/g, ' ').replace(/([.!?])\s*\.(?=\s|$)/g, '$1').trim().slice(0, 320); }
function ringing_() {
  const span = (Number(format_(Date.now(), 'u')) > 5 ? SETTINGS.ringWeekends : SETTINGS.ringWeekdays).map(t => ('0' + t).slice(-5)), now = format_(Date.now(), 'HH:mm');
  return now >= span[0] && now < span[1];
}
function deliver_() {
  const P = props_(), all = P.getProperties(), now = Date.now(), open = ringing_();
  const waiting = Object.keys(all).filter(k => k.indexOf('Q_') === 0).sort().map(k => { let x; try { x = JSON.parse(all[k]); } catch (err) { x = { until: 0 }; } x.key = k; return x; });
  waiting.filter(x => !(x.until > now)).forEach(x => P.deleteProperty(x.key));
  const go = waiting.filter(x => x.until > now && (open || x.asked)).slice(0, 5); // five in one call is plenty. The rest come next time
  if (!go.length) return;
  const why = missing_() || call_(go.map(x => x.text));
  if (why) { console.warn(why); go.filter(x => !x.asked).forEach(x => popup_(x.text)); } // things with their own time already pop up from the calendar
  go.forEach(x => P.deleteProperty(x.key));
}
function missing_() {
  const all = props_().getProperties(), need = ['TWILIO_SID', 'TWILIO_TOKEN', 'TWILIO_FROM', 'MY_CELL'].filter(k => !String(all[k] || '').trim());
  return need.length ? 'Phone calls are not set up yet, so alerts pop up from your calendar. Still needed under Project Settings, Script Properties: ' + need.join(', ') + '.' : '';
}
function plus_(n) { const d = String(n).replace(/\D/g, ''); return '+' + (d.length === 10 ? '1' + d : d); }
function xml_(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
/* rings your cell and reads the alerts out, twice. Gives back nothing when it worked, or the reason it didn't */
function call_(items) {
  const all = props_().getProperties(), sid = all.TWILIO_SID.trim(), token = all.TWILIO_TOKEN.trim();
  let words = (items.length > 1 ? items.length + ' things. ' : '') + items.join(' Next. ');
  while (xml_(words).length > 3000) words = words.slice(0, -100); // Twilio takes 4,000 characters
  const say = t => '<Say voice="' + SETTINGS.voice + '" language="en-GB">' + xml_(t) + '</Say>';
  const twice = xml_(words).length < 1700 ? '<Pause length="1"/>' + say('Once more. ' + words) : '';
  let code = 0, said = '';
  try {
    const answer = UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + encodeURIComponent(sid) + '/Calls.json', {
      method: 'post', muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + token) },
      payload: { To: plus_(all.MY_CELL), From: plus_(all.TWILIO_FROM), Twiml: '<Response><Pause length="1"/>' + say(SETTINGS.hello + ' ' + words) + twice + '</Response>' }
    });
    code = answer.getResponseCode();
    if (code >= 200 && code < 300) return '';
    try { said = JSON.parse(answer.getContentText()).message || ''; } catch (err) { said = ''; }
  } catch (err) { said = 'It could not be reached.'; }
  return 'Twilio did not place the call' + (code ? ' (' + code + ')' : '') + '. ' + (code === 401 ? 'The SID or the token is wrong.' : said);
}
/* until the phone number exists, or if a call can't be placed: a calendar pop-up on your phone within a few minutes */
function popup_(text) {
  const at = Date.now() + 7 * MIN, e = calendar_().createEvent('KBP alert: ' + text.slice(0, 110), new Date(at), new Date(at + 5 * MIN), { description: text });
  e.setTag('kbp', 'note');
  step_('pop-up', () => { e.setTransparency(CalendarApp.EventTransparency.TRANSPARENT); e.removeAllReminders(); e.addPopupReminder(5); });
}
/* forgets what it already told you after two weeks */
function tidy_() {
  if (Number(format_(Date.now(), 'mm')) >= 5) return;
  const P = props_(), all = P.getProperties(), now = Date.now(), today = 'N_' + format_(now, 'yyyy-MM-dd');
  Object.keys(all).forEach(k => { if ((k.indexOf('S_') === 0 && Number(all[k]) < now - 14 * DAY) || (k.indexOf('N_') === 0 && k < today)) P.deleteProperty(k); });
}
