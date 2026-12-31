/* Texts, the #texts tab, the second half of Mass outreach. An owner who said yes to a text gets one from the phone in
   your hand: somebody who answered on Facebook, said "text me" on a call, talked with you before, or texted you first.
   KBP HQ writes the words and opens the phone's own Messages app with them in it. A person presses send there. A page
   can't see that happen, so it asks afterwards and believes the answer.
   There is no way in here for an owner who hasn't said yes, on purpose. A sales text nobody agreed to is what people get
   sued over, and a court has let contractors do that over texts to their business cell.
   A module for app.js, loaded after groups.js, which lends it what the AI gets to know. outreach.js counts and books. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function texts(K) {
'use strict';
const { S, LIB, esc, num, plural, today, fmtDate, toast } = K, RC = K.reach, DAY = 864e5;
const T = S.txui = { edit: {}, form: {}, open: '', did: '', num: '', busy: '', show: 4 };
const NEW = { cache: false }; // so "Write it with AI" really writes something else the second time
const OVER = ['Not interested', 'Wrong number', 'Free trial', 'Sold']; // turned down, or a client already
const HOW = { call: 'Said “text me” on a call', dm: 'Said yes on Messenger', talked: 'You talked before', first: 'Texted you first', other: 'Said yes in person' };
const MARK = 'Sent. The words weren\'t saved.';
const me = () => S.me || '';
const line = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const para = (v, n) => String(v ?? '').trim().slice(0, n);
const dayOf = t => K.ymd(new Date(num(t) || 0));
const ago = t => { const d = dayOf(t); return d === today() ? 'today' : d === K.addDays(-1) ? 'yesterday' : fmtDate(num(t)); };
const nice = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const letGo = () => { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.blur(); }; // a field that keeps the focus holds the redraw back
const dash = p => { const d = LIB.phoneKey(p); return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : ''; };
const to = l => dash(l.txt?.to) || dash(l.phone); // the number their text goes to
const nameOf = l => l.fbg?.who || l.askFor || l.name;
const biz = l => String(l.name || '').split(' | ')[0].trim();

/* ---------- the people ----------
   `txt` on a lead is their yes and what came of it. ok: when they said it, how: where, note: what they said, to: another
   number than the one on the lead. sent: the first text, nudge: the one follow-up. In `talk` an entry without a name is
   theirs, so if that's the last one, it's our turn. no: they said stop. Saving merges, so every key goes in each time. */
const start = (how, note = '', phone = '') => ({ ok: Date.now(), how, note: line(note, 300), by: me(), to: phone, msg: '', again: '', sent: null, nudge: null, talk: [], ans: '', mood: '', no: false });
const every = () => Object.values(S.leadDocs).filter(l => !l.gone && l.txt?.ok);
const live = l => !!l?.txt?.ok && !l.txt.no && !OVER.includes(l.status);
const people = () => every().filter(live);
const talk = l => l.txt?.talk || [];
const ourTurn = l => { const x = talk(l).at(-1); return !!x && !x.by; };
const theirLast = l => [...talk(l)].reverse().find(x => !x.by)?.t || '';
const last = l => Math.max(num(l.txt.sent?.at) || 0, ...talk(l).map(x => num(x.at) || 0));
const onCal = l => K.callTime(l) > Date.now(); // a day and a time are set
const unsent = l => !l.txt.sent && !talk(l).length;
const fresh = () => people().filter(l => unsent(l) && !onCal(l)).sort((a, b) => b.txt.ok - a.txt.ok);
const onUs = () => people().filter(ourTurn).sort((a, b) => last(b) - last(a));
const isDue = l => !!l.txt.sent && !ourTurn(l) && !l.txt.nudge && !onCal(l) && !!l.next && l.next <= today(); // after the one follow-up, a day means a call
const onThem = () => people().filter(l => l.txt.sent && !ourTurn(l) && !onCal(l) && (l.next || Date.now() - last(l) < 21 * DAY)).sort((a, b) => isDue(b) - isDue(a) || last(b) - last(a));
/* the next step with them is a text, so they stay off the call list. After three days without one a call is better than nothing */
const holds = l => live(l) && !onCal(l) && (ourTurn(l) || unsent(l)) && Date.now() - Math.max(num(l.txt.ok) || 0, last(l)) < 3 * DAY;
/* talked on the phone before, nothing on the calendar, and never texted. Texting somebody who talked with you is fine */
const talked = () => Object.values(S.leadDocs).filter(l => !l.gone && !l.txt?.ok && !l.txt?.no && !LIB.ahead(l) && dash(l.phone) && (/^(Call back|Booking call)$/.test(l.status) || (l.status === 'Replied' && (l.log || []).some(x => LIB.answered(LIB.outcome(x.text)))))).sort((a, b) => (num(b.updatedAt) || 0) - (num(a.updatedAt) || 0));
/* every meeting that's coming, whatever got it: a reminder keeps people from forgetting */
const meetings = () => Object.values(S.leadDocs).filter(l => !l.gone && onCal(l) && to(l)).sort((a, b) => K.callTime(a) - K.callTime(b));
/* what a yes, or an answer, does to the lead. A meeting, or a day they picked that is still to come, stays what it is */
const turn = l => LIB.isClient(l) || LIB.ahead(l) || l.status === 'Booking call' ? {} : { status: 'Replied', next: '', nextAt: '' };
/* and what a text of ours does: quiet for n days, then they're due */
const after = (l, n) => LIB.isClient(l) || onCal(l) || (l.status === 'Call back' && LIB.ahead(l)) ? {} : { ...(/^(Booking call|Call back)$/.test(l.status) ? {} : { status: 'Messaged' }), next: LIB.workday(n), nextAt: '' };
const add = (l, x) => [...talk(l), { ...x, at: Date.now() }].slice(-14);

/* ---------- the words ---------- */
const mins = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const theirTime = (l, t) => LIB.fmtMin(mins(t) - (LIB.zoneOf(l) ? LIB.gap(LIB.zoneOf(l)) : 0));
const weekday = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', ...(d > K.addDays(6) ? { month: 'short', day: 'numeric' } : {}) });
/* "Monday at 4 PM or Tuesday at 5:30 PM", two gaps in the calendar, in their own time */
function two(l) {
  const a = RC.openTimes(2).map(x => `${weekday(x.day)} at ${theirTime(l, x.t)}`), z = LIB.zoneOf(l);
  return a.length > 1 ? `Does ${a[0]} or ${a[1]}${z && LIB.gap(z) ? ' your time' : ''} work?` : 'What day works for you?';
}
const hey = l => { const n = K.firstName(l); return `Hi${n === 'there' ? '' : ' ' + n}`; };
/* a realtor gets the ad itself, as a picture. Its headline is in the words too, in case the picture doesn't go along */
const adFor = l => K.townAd?.has(l) ? K.townAd.ad(l) : null;
const whose = a => `for ${a.town ? a.town + ' homeowners' : 'homeowners near you'}`;
function first(l) {
  const a = adFor(l), hi = `${hey(l)}, it's ${me()} with ${S.settings.agency}`, t = l.txt || {}, d = dayOf(t.ok), show = a ? `Here's the ad I've got ready ${whose(a)}, with your name on it: “${a.big}” Can I walk you through it in 15 minutes? ${two(l)}` : `I'd like to show you the two Facebook ads I'd run for ${biz(l)}. It takes 15 minutes. ${two(l)}`;
  if (t.how === 'talked') return `${hi}. We talked about Facebook ads for ${biz(l)}. ${a ? show : `I'd still like to show you the two I'd run. It takes 15 minutes. ${two(l)}`}`;
  if (t.how === 'dm') return `${hi}, from Facebook. ${show}`;
  if (t.how === 'first') return `${hi}. Thanks for the text. ${show}`;
  if (t.how === 'call') return `${hi}. ${d === today() ? 'Thanks for picking up just now.' : d === K.addDays(-1) ? 'We talked on the phone yesterday.' : `We talked on the phone on ${fmtDate(num(t.ok))}.`} ${show}`;
  return `${hi}. You said a text is fine. ${show}`;
}
function follow(l) {
  const a = adFor(l), got = a && String(l.txt?.msg || '').includes(a.big); // only when it really went out
  return `${hey(l)}, ${me()} again. ${got ? `What did you think of the ad ${whose(a)}? I can walk you through it in 15 minutes.` : `I can still show you the two ads for ${biz(l)}.`} ${two(l)} A no is fine too.`;
}
const val = (l, k) => T.edit[l.id]?.[k] ?? (l.txt?.[k] || (k === 'msg' ? first(l) : k === 'again' ? follow(l) : ''));
/* for a meeting that's set: what to text so they remember it */
function remind(l) {
  const hi = `${hey(l)}, it's ${me()} with ${S.settings.agency}`, z = LIB.zoneOf(l), t = `${theirTime(l, l.nextAt)}${z && LIB.gap(z) ? ' your time' : ''}`;
  return l.next === today() ? `${hi}. Still good for ${t} today? I'll call you at this number.` : l.next === K.addDays(1) ? `${hi}. Still good for tomorrow at ${t}? I'll call you at this number.`
    : `${hi}. You're set for ${weekday(l.next)} at ${t}. I'll call you at this number and show you the two ads. Text me if something comes up.`;
}

/* ---------- what happened ---------- */
/* the yes itself. Without one, nobody gets in here */
async function allow(id, how, { note = '', phone = '', said = '', make = null } = {}) {
  const l = S.leads[id] || make; if (!l) return false;
  const typed = dash(phone), own = dash(l.phone);
  if (phone && !typed) { toast('That phone number is missing digits.', true); return false; }
  if (!typed && !own) { toast('Add their number first.', true); return false; }
  if (l.txt?.no && !(await K.ask(`Text ${l.name} again?`, 'They told you to stop. Only go on if they said yes again since then.', 'They said yes again'))) return false;
  const words = para(said || note, 600), own2 = how === 'first' && words, txt = { ...start(how, note, typed && own && typed !== own ? typed : ''), ...(own2 ? { talk: [{ by: '', t: words, at: Date.now() }] } : {}) };
  delete T.edit[id]; delete T.form[id]; T.did = T.open = '';
  const text = own2 ? `Texted you first: “${line(words, 160)}”` : `Said yes to a text${how === 'dm' ? ', on Messenger' : how === 'talked' ? '. You talked before' : ''}`, p = { ...turn(l), owner: l.owner || me(), txt, ...(own ? {} : { phone: typed }) };
  if (l === make) K.saveDoc('leads', id, { ...make, ...p, log: [{ at: Date.now(), by: me(), text, was: { status: 'Not called', next: '', nextAt: '' } }] }, true); // somebody new is saved in one go: a second save right behind the first could be hidden by it for a moment
  else K.logLead(id, text, p);
  return true;
}
/* tapped by mistake: as if they had never said it */
function takeBack(id) {
  const l = S.leads[id], x = l?.log?.[0]; if (!l?.txt) return;
  delete T.edit[id]; T.did = '';
  K.saveDoc('leads', id, { txt: null, ...(/^Said yes to a text/.test(x?.text || '') ? { ...x.was, log: l.log.slice(1) } : {}) });
  toast(`${l.name} is off this list.`);
}
function sent(id) {
  const l = S.leads[id]; if (!l?.txt?.ok || l.txt.sent) return;
  const t = val(l, 'msg').trim(); if (!t) { toast('Write the text first.', true); return; }
  const p = after(l, 2), was = { status: l.status || 'Not called', next: l.next || '', nextAt: l.nextAt || '' };
  delete T.edit[id]; T.did = '';
  K.logLead(id, 'Texted them', { ...p, txt: { ...l.txt, msg: t, sent: { at: Date.now(), by: me(), was }, talk: add(l, { by: me(), t }) } });
  toast(p.next ? `Saved. If they don't answer, they're back here ${nice(p.next)}.` : 'Saved.');
}
function unsend(id) {
  const l = S.leads[id], x = l?.txt?.sent; if (!x) return;
  K.saveDoc('leads', id, { ...x.was, txt: { ...l.txt, sent: null, talk: [] }, log: (l.log || []).filter(y => y.text !== 'Texted them' || y.at < x.at - 5e3) });
}
/* one follow-up, and after that a call */
function nudged(id) {
  const l = S.leads[id]; if (!l?.txt?.sent) return;
  const t = val(l, 'again').trim(), p = after(l, 2); delete T.edit[id]; T.did = '';
  K.logLead(id, 'Followed up by text', { ...p, txt: { ...l.txt, again: t, nudge: { at: Date.now(), by: me() }, talk: add(l, { by: me(), t }) } });
  toast(p.next ? `Saved. If they stay quiet, they're on your call list ${nice(p.next)}.` : 'Saved.');
}
/* a meeting or a stop ends it. Nobody who said stop is offered here again, unless they say yes again themselves */
const STOP = /^\W*(stop|unsubscribe|remove me|opt ?out|quit|end|cancel)\W*$|\b(don'?t|do not|stop|quit) (text|message|messag|contact|texting|messaging|contacting)/i;
function stop(id, said = '') {
  const l = S.leads[id]; if (!l?.txt) return;
  delete T.edit[id]; T.open = T.did = '';
  K.logLead(id, 'Asked for no more texts', { status: LIB.isClient(l) ? l.status : 'Not interested', next: '', nextAt: '', txt: { ...l.txt, no: true, ans: '', mood: 'not_interested', talk: said ? add(l, { by: '', t: said }) : talk(l) } });
  toast(`${l.name} won't get another text.`);
}
function no(id) {
  const l = S.leads[id]; if (!l?.txt) return;
  delete T.edit[id]; T.open = T.did = '';
  K.logLead(id, 'Not interested, by text', { status: 'Not interested', next: '', nextAt: '', txt: { ...l.txt, mood: 'not_interested' } });
}
/* what the AI gets to know: the talk on Messenger first, then this one, and what was noted about them */
function brief(l) {
  const a = adFor(l), t = l.txt, notes = String(l.notes || '').trim().slice(-700), why = { call: `They said on the phone that ${me()} can text them.`, dm: 'They said on Messenger that a text is fine.', talked: `${me()} talked with them on the phone before.`, first: `They texted ${me()} first.`, other: 'They said that a text is fine.' }[t.how] || '';
  return K.groups.about(l, { how: 'by text message', talk: [...(l.fbg && !l.fbg.no ? l.fbg.talk || [] : []), ...talk(l)], more: `${why}${t.note ? ` What they said: ${JSON.stringify(t.note)}.` : ''}${notes ? `\n${me()}'s notes about them, the newest last: ${JSON.stringify(notes)}` : ''}${a ? `\n${me()} has an ad ready ${whose(a)} with their name on it, and sends it as a picture with the first text. Its headline: ${JSON.stringify(a.big)}` : ''}` });
}
const LATER = 'If the notes or their words name a better time, like after a holiday, go by that and ask which day then works, instead of offering those two.';
async function write(id, k) {
  const l = S.leads[id]; if (!l?.txt || T.busy) return;
  T.busy = k + id; K.refresh();
  try {
    const r = await K.askJSON(`${brief(l)}

${k === 'msg' ? `Write the first text to them, 45 words at most. Start with "Hi"${K.firstName(l) === 'there' ? '' : ' and their first name'} and say who it is: ${me()} with ${S.settings.agency}. Say in a few words where they know ${me()} from.${adFor(l) ? ' Say that the ad is here, with its headline word for word.' : ''}` : 'They went quiet. Write one short follow-up text, two sentences at most, that picks up where the talk stopped and is easy to say no to.'} Offer ${RC.offer(l) || 'two times for a 15-minute call'}, and ask which one works. ${LATER} No link and no price.
${K.groups.HOW}
Return JSON: {"text":""}`, false, NEW);
    if (!para(r?.text, 900)) throw new Error('That came back empty. Try again.');
    T.edit[id] = { ...(T.edit[id] || {}), [k]: para(r.text, 900) };
  } catch (e) { toast(e.message, true); }
  T.busy = ''; K.refresh();
}
const MOOD = ['interested', 'question', 'not_now', 'not_interested', 'other'];
/* saves what they wrote before asking for a draft, so it's never lost */
async function answer(id) {
  const l = S.leads[id]; if (!l?.txt || T.busy) return;
  const said = para(T.edit[id]?.said, 1500);
  if (!said && !ourTurn(l)) { toast('Paste what they wrote first.', true); return; }
  if (said && STOP.test(said)) { stop(id, said); return; }
  if (said) {
    delete T.edit[id]; T.open = T.did = '';
    K.logLead(id, `Answered by text: “${line(said, 160)}”`, { ...turn(l), txt: { ...l.txt, ans: '', mood: '', talk: add(l, { by: '', t: said }) } });
  }
  T.busy = 'ans' + id; K.refresh();
  try {
    const x = S.leads[id], r = await K.askJSON(`${brief(x)}

Write the next text, 45 words at most. If they sound interested or ask something, answer it in one sentence, then offer ${RC.offer(x) || 'two times for a 15-minute call'}, and ask which one works. ${LATER} If it's not the right time, be kind and ask if you may check back in a month. If they don't want it, thank them and stop there. If they say yes to a time, confirm it in one sentence.
${K.groups.HOW}
Also sort what they meant: interested, question, not_now, not_interested or other.
Return JSON: {"kind":"","answer":""}`, false, NEW);
    await K.saveDoc('leads', id, { txt: { ...S.leads[id].txt, ans: para(r?.answer, 900), mood: MOOD.includes(r?.kind) ? r.kind : 'other' } });
    delete T.edit[id];
  } catch (e) { toast(`${e.message} What they wrote is saved.`, true); }
  T.busy = ''; K.refresh();
}
function answered(id) {
  const l = S.leads[id]; if (!l?.txt) return;
  const t = val(l, 'ans').trim(), over = l.txt.mood === 'not_interested', at = Date.now(); if (!t) { toast('Write your answer first.', true); return; }
  const was = { status: l.status || 'Not called', next: l.next || '', nextAt: l.nextAt || '' };
  delete T.edit[id]; T.did = '';
  K.logLead(id, over ? 'Not interested. Thanked them by text' : 'Answered them by text', { ...(over ? { status: 'Not interested', next: '', nextAt: '' } : after(l, l.txt.mood === 'not_now' ? 30 : 2)), txt: { ...l.txt, sent: l.txt.sent || { at, by: me(), was }, ans: '', again: '', nudge: null, talk: add(l, { by: me(), t }) } });
  toast(over ? 'Closed. They won\'t come up again.' : 'Saved. When they say yes to a time, tap “They answered” and book it.');
}
async function copy(text, n) {
  try { await navigator.clipboard.writeText(text); toast(n ? `Copied. Paste it into a text to ${n}.` : 'Copied.'); } catch { toast('Copying was blocked. Hold on the words to select and copy them.', true); }
}

/* ---------- screen ---------- */
const spin = t => `<span class="spin"></span> ${t}`;
const rows = v => Math.min(10, Math.max(3, Math.ceil(v.length / (innerWidth < 600 ? 34 : 60)) + 1));
const quote = (t, tail) => t ? `<blockquote class="fgsaid">“${esc(t)}”${tail ? `<span>${esc(tail)}</span>` : ''}</blockquote>` : '';
const box = (l, k, label) => { const id = esc(l.id), v = val(l, k); return `<div class="fgbox"><div class="spread"><label for="tx_${k}_${id}">${label}</label><button class="sm" data-act="txCopy" data-id="${id}" data-k="${k}">Copy</button></div><textarea id="tx_${k}_${id}" rows="${rows(v)}" data-txe="${k}" data-id="${id}">${esc(v)}</textarea></div>`; };
const head = (l, pill) => { const who = nameOf(l); return `<div class="spread"><div><button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button><p class="small mute">${esc([who !== l.name && who, l.trade, [l.town, l.state].filter(Boolean).join(', ')].filter(Boolean).join(' · '))}</p></div>${pill}</div>`; };
/* Android and iPhone both take this form. The words go in the box, and a person sends them */
const sms = (l, words) => `sms:+1${LIB.phoneKey(to(l))}?&body=${encodeURIComponent(words)}`;
const link = (l, k, cls, text = 'Open Messages') => `<a class="${cls}" href="${esc(sms(l, k === 'mind' ? remind(l) : val(l, k)))}" data-txm data-id="${esc(l.id)}" data-k="${k}">${text}</a>`;
/* the same clock as for calls: 8 AM to 8 PM where they are */
function hours(l) {
  const now = l.txt?.how === 'call' && dayOf(l.txt.ok) === today(); // they picked up today and want it, holiday or not
  const q = now ? '' : K.groups.quiet(today()), m = LIB.zoneClock(LIB.zoneOf(l) || 'ET').min;
  const t = q ? `It's ${q}. Let people have the day, and text them on the next workday.` : m < 480 || m >= 1200 ? `It's ${LIB.fmtMin(m)} there. Text them after 8 in the morning, their time.` : '';
  return t ? `<p class="note">${esc(t)}</p>` : '';
}
/* the number, the way into Messages, and then the question whether it went out */
function send(l, k, act) {
  const id = esc(l.id), n = to(l), on = T.did === k + l.id;
  if (T.num === l.id) return `<div class="txyes"><label>Text this number<input type="tel" id="tx_to_${id}" data-txf="phone" data-id="${id}" value="${esc(T.form[l.id]?.phone ?? n)}" autocomplete="off"></label><button data-act="txNumSave" data-id="${id}">Save the number</button></div>`;
  if (on) return `<div class="fgdid"><p><b>Did you press send?</b></p><div class="row"><button class="go" data-act="${act}" data-id="${id}">I sent it</button>${link(l, k, 'btn sm')}</div></div>`;
  return `<p class="small">To <b>${esc(n)}</b> <button class="linkbtn txnum" data-act="txNum" data-id="${id}">Another number</button></p><div class="row">${link(l, k, 'btn fggo')}</div>
    <p class="small mute">Messages opens with the words in it, and you press send there. On a computer, or if the box is empty: paste them into a text to ${esc(n)}. They're copied when you tap this.</p>`;
}
const ai = (l, k) => `<button class="ghost sm" data-act="txWrite" data-id="${esc(l.id)}" data-k="${k}" ${T.busy || !K.cap.sample ? 'disabled' : ''}>Write it with AI</button>`;
/* one owner who said yes, with the text written. Also shown on the calling tab, right after "They said text me" */
function card(l) {
  if (!l?.txt) return '';
  const id = esc(l.id);
  return `<article class="rcmail fgown">${head(l, `<span class="pill ok">${esc(HOW[l.txt.how] || HOW.other)}</span>`)}${quote(l.txt.note)}
    ${T.busy === 'msg' + l.id ? `<p class="mute">${spin('Writing…')}</p>` : box(l, 'msg', 'The text')}${adFor(l) ? K.townAd.attach(l) : ''}${hours(l)}${send(l, 'msg', 'txSent')}
    <div class="row fgmin">${ai(l, 'msg')}<button class="ghost sm" data-act="txBack" data-id="${id}">They didn't say yes</button></div></article>`;
}
const saidBox = l => { const id = esc(l.id); return `<div class="fgbox"><label for="tx_said_${id}">What did they write?</label><textarea id="tx_said_${id}" rows="3" data-txe="said" data-id="${id}" placeholder="Paste or type their text">${esc(T.edit[l.id]?.said || '')}</textarea><div class="row"><button class="go" data-act="txAnswer" data-id="${id}" ${T.busy ? 'disabled' : ''}>Write my answer</button><button class="ghost" data-act="txNo" data-id="${id}">Not interested</button><button class="ghost" data-act="txStop" data-id="${id}">They said stop</button></div></div>`; };
const MOODS = { interested: ['Interested', 'ok'], question: ['Asked something', 'pink'], not_now: ['Not now', 'warn'], not_interested: ['Not interested', 'bad'] };
function theyAnswered() {
  const a = onUs(); if (!a.length) return '';
  const row = l => {
    const id = esc(l.id), busy = T.busy === 'ans' + l.id, m = MOODS[l.txt.mood], over = l.txt.mood === 'not_interested';
    return `<article class="rcmail">${head(l, m ? `<span class="pill ${m[1]}">${m[0]}</span>` : '')}${quote(theirLast(l), ago(last(l)))}
      ${busy ? `<p class="mute">${spin('Writing your answer…')}</p>` : `${box(l, 'ans', 'Your answer')}${val(l, 'ans') ? hours(l) + send(l, 'ans', 'txAnswered') : ''}
      <div class="row fgmin"><button class="ghost sm" data-act="txAnswer" data-id="${id}" ${T.busy || !K.cap.sample ? 'disabled' : ''}>${val(l, 'ans') ? 'Write it again' : 'Write it with AI'}</button>${over ? '' : `<button class="ghost sm" data-act="txNo" data-id="${id}">Not interested</button>`}<button class="ghost sm" data-act="txStop" data-id="${id}">They said stop</button></div>`}
      ${over ? '' : RC.bookBox(l, 'text')}</article>`;
  };
  return `<section class="card rco1"><h2>${a.length === 1 ? 'Somebody texted back' : `${a.length} people texted back`}</h2>${a.map(row).join('')}</section>`;
}
function toSend() {
  const a = fresh(), b = talked(), more = a.length - T.show;
  const old = l => { const why = String(l.notes || '').trim().split('\n').filter(Boolean).at(-1) || ''; return `<div class="rcrow"><div><button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button><p class="small mute">${esc(line(why, 170) || l.status)}</p></div><button data-act="txTalked" data-id="${esc(l.id)}">Write a text</button></div>`; };
  return `<section class="card rco2" id="txnow"><h2>${a.length ? `${plural(a.length, 'text')} to send` : 'Texts to send'}</h2>
    ${a.length ? `<p class="small mute">They said yes, so do it today, while they remember you.</p>${a.slice(0, T.show).map(card).join('')}${more > 0 ? `<button data-act="txMore">Show ${Math.min(more, 6)} more</button>` : ''}`
    : `<p class="mute">Nobody is waiting for one. An owner lands here when they say yes:</p><ul class="txways"><li>On Messenger. Ask “what's the best number to text?” <a href="#groups">Write to owners</a></li><li>On a call. Ask “can I text you two times?” and tap “They said text me”. <a href="#outbound">Call owners</a></li><li>When they text you first.</li></ul>`}
    ${b.length ? `<h3 class="txsub">You already talked with ${b.length === 1 ? 'this one' : 'these'}</h3><p class="small mute">They know you, so a text is fine.</p>${b.slice(0, 6).map(old).join('')}` : ''}</section>`;
}
function waiting() {
  const a = onThem(); if (!a.length) return '';
  const due = a.filter(isDue).length;
  const row = l => {
    const t = l.txt, id = esc(l.id), d = isDue(l), called = LIB.tries(l) && (l.log || []).find(x => LIB.outcome(x.text));
    const next = !l.next || d ? '' : t.nudge || l.status === 'No answer' ? (l.next <= today() ? 'time to call' : `call ${nice(l.next)}`) : `next ${nice(l.next)}`;
    const st = [`Texted ${ago(t.sent.at)}`, called && called.at > t.sent.at && `called ${ago(called.at)}, no answer`, t.nudge && `followed up ${ago(t.nudge.at)}`, theirLast(l) && 'they answered before', next].filter(Boolean).join(', ');
    const more = T.open === l.id ? saidBox(l) + RC.bookBox(l, 'text') : !d ? '' : T.busy === 'again' + l.id ? `<p class="mute">${spin('Writing…')}</p>` : `${box(l, 'again', 'Your follow-up')}${send(l, 'again', 'txNudged')}<div class="row fgmin">${ai(l, 'again')}</div>`;
    return `<div class="fgwait"><div class="rcrow"><div><button class="linkbtn" data-act="openLead" data-id="${id}">${esc(l.name)}</button><p class="small mute">${esc(st)}.</p></div><button class="sm" aria-expanded="${T.open === l.id}" data-act="txOpen" data-id="${id}">They answered</button></div>${more}
      ${dayOf(t.sent.at) === today() && talk(l).length < 2 && T.open !== l.id ? `<button class="linkbtn fgback" data-act="txUnsend" data-id="${id}">I didn't send this one</button>` : ''}</div>`;
  };
  return `<section class="card rco4"><h2>Waiting for an answer</h2><p class="small mute">Answers come in on your phone, and KBP HQ can't see them there. When somebody texts back, tap “They answered” and put it in.</p>${due ? `<p class="note">${due === 1 ? 'One is' : `${due} are`} due a follow-up. Send one, then call.</p>` : ''}${a.slice(0, 40).map(row).join('')}</section>`;
}
function coming() {
  const a = meetings(); if (!a.length) return '';
  return `<section class="card rco3"><h2>Meetings coming up</h2><p class="small mute">Text them a reminder, the day before or that morning, so nobody forgets.</p>${a.slice(0, 8).map(l => `<div class="rcrow txmeet"><div><button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button><p class="small mute">${esc(K.out.spoken(l.next, l.nextAt).replace(/^t/, 'T'))}, ${esc(to(l))}${K.planOf(l) ? '' : `. <a href="#audit" data-act="auditFor" data-id="${esc(l.id)}">Make their two ads</a>`}</p></div><div class="row">${link(l, 'mind', 'btn sm', 'Text a reminder')}<button class="sm" data-act="txCopy" data-id="${esc(l.id)}" data-k="mind">Copy</button></div></div>`).join('')}</section>`;
}
/* their number and how they said yes. Under an answer on Messenger the "how" is known, on a lead's own page it's asked */
function yesForm(l, how) {
  const id = esc(l.id), f = T.form[l.id] || {}, said = (l.fbg?.talk || []).filter(x => !x.by).map(x => x.t).join(' '), got = how === 'dm' ? dash([...K.groups.phonesIn(said)][0]) : '';
  return { got, html: `<div class="txyes">${how ? '' : `<label>How did they say it?<select data-txf="how" data-id="${id}">${Object.entries(HOW).map(([k, t]) => `<option value="${k}" ${k === (f.how || 'call') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}<label>Their number<input type="tel" data-txf="phone" data-id="${id}" value="${esc(f.phone ?? (got || dash(l.phone)))}" autocomplete="off"></label><button data-act="txAllow" data-id="${id}" data-how="${how}">Write the text</button></div>` };
}
function askBox(l, how = '') {
  if (live(l) || OVER.includes(l.status)) return '';
  const { got, html } = yesForm(l, how), on = T.form[l.id]?.on ?? !!got;
  return `<details class="plain txask" data-txd="${esc(l.id)}" ${on ? 'open' : ''}><summary>${got ? 'They gave you a number. Move it to a text' : 'They said yes to a text'}</summary>${html}</details>`;
}
/* somebody who isn't on a screen yet: met in person, or texted first */
function adder() {
  const f = T.form.new || {}, names = Object.values(S.leadDocs).filter(l => !l.gone && l.name).map(l => l.name).slice(0, 300);
  return `<section class="card rco5"><h2>Somebody else said yes?</h2><p class="small mute">Add an owner who texted you first, or said yes in person.</p>
    <div class="fgbox"><label>Business<input id="tx_nn" list="txnames" data-txf="name" data-id="new" value="${esc(f.name || '')}" autocomplete="off"></label><datalist id="txnames">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <label>Their number<input id="tx_np" type="tel" data-txf="phone" data-id="new" value="${esc(f.phone || '')}" autocomplete="off"></label>
      <label>How did they say it?<select id="tx_nh" data-txf="how" data-id="new">${['first', 'other', 'call', 'dm'].map(k => `<option value="${k}" ${k === (f.how || 'first') ? 'selected' : ''}>${HOW[k]}</option>`).join('')}</select></label>
      <label>What they said<textarea id="tx_ns" rows="2" data-txf="note" data-id="new" placeholder="Their text, or what they told you">${esc(f.note || '')}</textarea></label>
      <div class="row"><button class="go" data-act="txAdd">Write the text</button></div></div></section>`;
}
async function addNew() {
  const f = T.form.new || {}, name = line(f.name, 100), phone = dash(f.phone), how = f.how || 'first', note = para(f.note, 600);
  if (!name) { toast('Type the name of the business.', true); return; }
  if (!phone) { toast('Type their number, all ten digits.', true); return; }
  if (how === 'first' && !note) { toast('Put in what they texted you, so the answer fits.', true); return; }
  const same = Object.values(S.leadDocs).find(l => !l.gone && l.name === name && (!dash(l.phone) || dash(l.phone) === phone)), id = same?.id || K.leadId({ name, phone });
  if (LIB.isClient(S.leads[id])) { toast(`${name} is a client already. Text them like any client.`, true); return; }
  if (!(await allow(id, how, { phone, note, said: note, make: S.leads[id] ? null : { name, phone, status: 'Not called', owner: me(), source: 'Texts' } }))) return;
  delete T.form.new; K.refresh();
  if (how === 'first' && K.cap.sample) answer(id); // they wrote, so the first text is an answer
}
/* people who text first have said yes by doing it */
function inbound() {
  const n = dash(S.settings.phone), where = (K.groups.area() || '').replace(/,?\s*[A-Za-z]{2}\s*$/, '').trim();
  const say = [['Your Facebook profile', `I run Facebook ads for ${K.sells('local service businesses')}${where ? ` around ${where}` : ''}. Want to see two made for yours, free? Text me your business name: ${n}`], ['Under a post, where promotion is allowed', `Text me your business name at ${n} and I'll show you two ads I'd run for it, free.`], ['Your voicemail', `Hi, this is ${me()} with ${S.settings.agency}. Text me your name and your business, and I'll get right back to you.`]];
  return `<section class="card rco6"><h2>Get owners to text you first</h2><p class="mute">Somebody who texts you has said yes by doing it. So put your number where owners see it.</p>
    ${n ? `${say.map(([t, w], i) => `<div class="rcrow"><div><b>${t}</b><p class="small">${esc(w)}</p></div><button class="sm" data-act="txLine" data-i="${i}">Copy</button></div>`).join('')}<p class="small mute">With two lines on one phone, check at the top of the text which number it goes out from.</p>`
    : '<p>First you need a number that\'s only for the business. Not your own cell, because it will be out in public. The simplest is a second line on your phone, set up with a parent. Put it in Settings, and the words to post show up here.</p><div class="row"><a class="btn sm" href="#setup">Open Settings</a></div>'}</section>`;
}
const WHY = `<details class="sec"><summary>Why only people who said yes</summary><ul>
  <li><b>A number in a post isn't a yes.</b> It's there for customers. Message the owner or call them, and ask if a text is fine. That takes one sentence.</li>
  <li><b>Owners can sue over sales texts.</b> In 2022 a federal court <a href="https://www.consumerfinancialserviceslawmonitor.com/2022/10/ninth-circuit-reverses-dismissal-of-lawsuit-challenging-unwanted-business-texts-holding-tcpa-protection-extends-to-business-entities/" target="_blank" rel="noopener">let contractors go ahead</a> against a company that texted business numbers it had collected. Washington bans sales texts to a cell phone without a yes, however they're sent.</li>
  <li><b>You press send.</b> KBP HQ has no texting software in it. Every text is written for one person, from your own phone.</li>
  <li><b>Stop means stop.</b> Tap “They said stop” and KBP HQ never offers to text them again.</li>
  <li><b>One follow-up, then a call.</b> Between 8 in the morning and 8 at night, their time.</li></ul></details>`;
K.views.texts = () => {
  const top = `<h1>Texts</h1>`;
  if (K.cap.db && !S.loaded.leads) return `${top}<div class="empty" style="margin-top:16px"><h3><span class="spin"></span> Loading your texts…</h3></div>`;
  return `${top}<p class="mute rcsub">Owners who said yes get a text from your own phone. KBP HQ writes it, you press send.</p>
    <div class="rccols"><div>${theyAnswered()}${toSend()}${waiting()}</div><div>${coming()}${adder()}${inbound()}</div></div>
    <div style="margin-top:16px">${RC.band('texts')}</div>${WHY}`;
};

/* ---------- buttons and fields ---------- */
const ACTS = {
  txSent: d => sent(d.id), txUnsend: d => unsend(d.id), txNudged: d => nudged(d.id), txAnswer: d => answer(d.id), txAnswered: d => answered(d.id), txNo: d => no(d.id), txStop: d => stop(d.id), txBack: d => takeBack(d.id),
  txWrite: d => write(d.id, d.k),
  txCopy: d => { const l = S.leads[d.id]; if (l) return copy(d.k === 'mind' ? remind(l) : val(l, d.k).trim(), to(l)); },
  txOpen: d => { T.open = T.open === d.id ? '' : d.id; K.refresh(); },
  txMore: () => { T.show += 6; K.refresh(); },
  txNum: d => { T.num = d.id; K.refresh(); },
  txNumSave: d => { const l = S.leads[d.id], p = dash(T.form[d.id]?.phone ?? to(l)); if (!p) { toast('That number is missing digits.', true); return; } T.num = ''; delete T.form[d.id]; K.saveDoc('leads', d.id, dash(l.phone) ? { txt: { ...l.txt, to: p === dash(l.phone) ? '' : p } } : { phone: p, txt: { ...l.txt, to: '' } }); },
  txTalked: async d => { if (await allow(d.id, 'talked') && K.cap.sample) write(d.id, 'msg'); }, // the notes say what was talked about, and only the AI reads those
  txAllow: async d => { const f = T.form[d.id] || {}, l = S.leads[d.id]; if (!l) return; const how = d.how || f.how || 'call'; if (await allow(d.id, how, { phone: f.phone ?? (how === 'dm' ? [...K.groups.phonesIn((l.fbg?.talk || []).filter(x => !x.by).map(x => x.t).join(' '))][0] || '' : '') })) { K.closeDrawer(); location.hash = '#texts'; } },
  txAdd: addNew,
  txLine: d => { const x = document.querySelectorAll('[data-act="txLine"]')[num(d.i)]?.closest('.rcrow')?.querySelector('p')?.textContent; if (x) return copy(x); }
};
for (const [k, f] of Object.entries(ACTS)) K.acts[k] = d => { letGo(); return f(d); };
const field = el => { const d = el.dataset || {}; if (d.txe) T.edit[d.id] = { ...(T.edit[d.id] || {}), [d.txe]: el.value }; else if (d.txf) T.form[d.id] = { ...(T.form[d.id] || {}), [d.txf]: el.value }; else return false; return true; };
K.change.push(field);
document.addEventListener('input', e => {
  if (!field(e.target)) return;
  const d = e.target.dataset; if (d.txe) for (const a of document.querySelectorAll('a[data-txm]')) if (a.dataset.id === d.id && a.dataset.k === d.txe) a.href = sms(S.leads[d.id], e.target.value.trim());
});
document.addEventListener('click', e => {
  const s = e.target.closest?.('summary'), id = s?.parentElement.dataset.txd; if (id) T.form[id] = { ...(T.form[id] || {}), on: !s.parentElement.open };
  if (e.target.closest?.('a[data-txback]')) K.closeDrawer();
  const a = e.target.closest?.('a[data-txm]'), l = a && S.leads[a.dataset.id]; if (!l) return;
  const k = a.dataset.k, t = k === 'mind' ? remind(l) : val(l, k).trim(); a.href = sms(l, t); K.groups.copyNow(t); // the words as they are now, and on the clipboard in case the box comes up empty
  if (k !== 'mind') { T.did = k + l.id; setTimeout(() => { letGo(); K.refresh(); }, 600); }
});
/* the lead's own page: what was said by text, or the way in for somebody who said yes */
K.leadTop.push(l => {
  if (!l.txt?.ok) return LIB.isClient(l) || OVER.includes(l.status) ? '' : `<div class="card flat txlead">${askBox(l)}</div>`;
  const t = l.txt, bits = [`${HOW[t.how] || HOW.other}, ${ago(t.ok)}`, t.sent && `texted ${ago(t.sent.at)}`, t.nudge && `followed up ${ago(t.nudge.at)}`, t.no && 'said stop, so no more texts'].filter(Boolean).join(', ');
  return `<div class="card flat txlead"><b>Texts</b><p class="small mute">${esc(bits)}.</p>${talk(l).length ? `<div class="log">${talk(l).map(x => `<div><b>${esc(x.by || nameOf(l))}</b> · ${esc(K.fmtWhen(x.at))}<br>${esc(x.t)}</div>`).join('')}</div>` : ''}${live(l) ? '<div class="row" style="margin-top:8px"><a class="btn sm" href="#texts" data-txback>Open Texts</a></div>' : ''}</div>`;
});
const KEPT = ['edit', 'form', 'open', 'did', 'num'];
K.hotMods.texts = { save: () => Object.fromEntries(KEPT.map(k => [k, T[k]])), load: d => { for (const k of KEPT) if (d[k] != null) T[k] = d[k]; } };

/* ---------- for app.js, Jarvis, the calling tab and the dashboard ---------- */
/* somebody says they texted a lead: from the status menu, or told to Jarvis. `unmark` takes that back */
const mark = l => ({ ...l.txt, sent: l.txt.sent || { at: Date.now(), by: me(), was: { status: l.status || 'Not called', next: l.next || '', nextAt: l.nextAt || '' } }, talk: add(l, { by: me(), t: MARK }) });
const marked = l => talk(l).at(-1)?.t === MARK;
const unmark = l => { const a = talk(l).slice(0, -1); return { ...l.txt, sent: a.some(x => x.by) ? l.txt.sent : null, talk: a }; };
/* for the calling tab: what they said yes to, and the first thing to say after hello */
function why(l) {
  if (!live(l)) return '';
  if (ourTurn(l)) return `They texted you back ${ago(last(l))}: “${line(theirLast(l), 120)}”`;
  return l.txt.sent ? `You texted them ${ago(l.txt.sent.at)}${l.txt.nudge ? ` and followed up ${ago(l.txt.nudge.at)}` : ''}.${theirLast(l) ? '' : ' No answer yet.'}` : `They said yes to a text ${ago(l.txt.ok)}, and it hasn't gone out.`;
}
function opener(l) {
  if (!live(l) || (!l.txt.sent && !talk(l).length)) return '';
  return ourTurn(l) ? 'Thanks for texting me back. Is now a good time?' : `I texted you about the two Facebook ads for ${biz(l)}. Did you see it?`;
}
function alerts() {
  const f = fresh(), d = onThem().filter(isDue), go = { act: 'jvGo', v: 'texts' }, out = [];
  if (f.length) out.push({ ...go, tone: 'warn', label: 'Text them', text: `${f.length === 1 ? `${nameOf(f[0])} said` : `${f.length} owners said`} yes to a text, and it's written. Send it while they remember you.` });
  if (d.length) out.push({ ...go, tone: 'info', label: 'Follow up', text: `${plural(d.length, 'person', 'people')} you texted ${d.length === 1 ? 'is' : 'are'} due a follow-up.` });
  return out;
}
const sentOn = day => every().filter(l => l.txt.sent && dayOf(l.txt.sent.at) === day).length;
function numbers() {
  const w = onThem(), all = every();
  return { said_yes_and_waiting_for_a_text: fresh().map(l => l.name), answered_and_waiting_for_you: onUs().map(l => l.name), follow_ups_due: w.filter(isDue).map(l => l.name), waiting_for_their_answer: w.length, texted_today: sentOn(today()), texted_ever: all.filter(l => l.txt.sent).length, answered_ever: all.filter(l => talk(l).some(x => !x.by)).length, talked_before_and_could_get_a_text: talked().map(l => l.name) };
}
K.texts = { box: () => theyAnswered() + toSend(), start, turn, allow, holds, live, mark, marked, unmark, card, askBox, every, people, fresh, onUs, onThem, talked, meetings, due: l => live(l) && isDue(l), why, opener, alerts, numbers, sentOn, to };
});
