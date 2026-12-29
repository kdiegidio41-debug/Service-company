/* KBP HQ, page two: everything that needs a person, in the order to do it, and beside it what that person needs.
   People come first, each with their number and the result of the call one press away. When the team and the to-dos say
   the same thing twice, it's one line here. The page is built once and then changed in place.
   A module for app.js, loaded after center.js. Everything on it comes from what's saved. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function needs(K) {
'use strict';
const { S, LIB, $, esc, num, money, plural, today, fmtDate } = K, FL = K.floor, J = K.jv, { ic, lamp, put } = K.os, DAY = 864e5, SHOW = 6;
const count = n => n.toLocaleString('en-US'), day0 = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
/* whose result is being picked, who is getting a time, what was logged and ticked since the page opened, and which lines are unfolded */
const N = { log: '', book: '', done: {}, tick: {}, open: new Set() };

/* the short name of a line, and the rest of it. It ends at the first full stop, colon or bracket, or at a comma when
   that's still long. A few words before a colon ("With a parent: …") are no name yet, so that one has to come later */
function split(text) {
  const t = String(text || '').trim(), from = (n, re) => { re.lastIndex = n; const m = re.exec(t); return m ? m.index : 1e4; };
  let i = Math.min(from(8, /(?<!\b(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|vs|No|Inc|Co|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec))[.?!] /g), from(20, /: | \(/g));
  if (Math.min(i, t.length) > 70) i = Math.min(i, from(20, /, /g));
  if (i === 1e4) i = -1; else if (/[?!]/.test(t[i])) i++;
  if (i < 0) return [t.replace(/\.$/, ''), ''];
  const rest = t.slice(i).replace(/^[.:,]?\s+/, '').replace(/^\(([^)]*)\)/, '$1').replace(/^and\s+/i, ''); return [t.slice(0, i), rest.charAt(0).toUpperCase() + rest.slice(1)];
}

/* ---------- people to call or answer ---------- */
const CALL = /\b(call|ring|phone|meeting)\b/i;
/* the leads a to-do is about. Only ones somebody worked on, or a common word in a name would match half the list */
const named = text => Object.values(S.leadDocs).filter(l => !l.gone && (l.name || '').length > 5 && text.includes(l.name)).map(l => S.leads[l.id]).filter(Boolean);
/* true when a call with them was written down since then */
const said = (l, since) => (l.log || []).some(x => x.at >= since && (LIB.outcome(x.text) || /^(Meeting set|Booked)/.test(x.text)));
const forDay = l => l.next < today() ? `, was for ${fmtDate(l.next)}` : l.nextAt ? ` at ${J.clock12(l.nextAt)}` : ' today';
function people(tasks) {
  const out = [], seen = {}, add = (l, x) => { if (!l || seen[l.id] || N.done[l.id]) return; seen[l.id] = x; out.push(Object.assign(x, { id: l.id, l })); };
  for (const t of Object.values(S.tasks)) if (t.done && CALL.test(t.text) && Date.now() - num(t.doneAt) < 3 * DAY) for (const l of named(t.text)) if (!t.asked?.[l.id] && !said(l, day0(num(t.doneAt)))) add(l, { k: 'call', task: t, why: `You ticked this call off ${(w => /,/.test(w) ? w.replace(/^./, c => c.toLowerCase()).replace(',', ' at') : 'at ' + w)(FL.when(num(t.doneAt)))}. What happened?` });
  const soon = K.desks.meetings().filter(l => l.nextAt && K.callTime(l) - Date.now() < DAY); for (const l of soon) add(l, { k: 'meet', why: `Meeting ${K.out.spoken(l.next, l.nextAt)}` });
  const fb = K.groups?.onUs() || [], tx = K.texts?.onUs() || [], has = (a, l) => a.some(x => x.id === l.id);
  for (const l of J.replied()) add(l, has(tx, l) ? { k: 'answer', v: 'texts', why: 'Texted you back' } : has(fb, l) ? { k: 'answer', v: 'groups', why: 'Answered on Facebook' } : LIB.tries(l) ? { k: 'call', why: 'Wrote back, and you haven\'t reached them yet' } : { k: 'answer', v: 'brooke', why: 'Wrote back and waits for an answer' });
  for (const l of K.desks.noTime()) add(l, { k: 'call', why: 'Said yes to a meeting. No time set yet' });
  for (const l of K.texts?.fresh() || []) add(l, { k: 'text', v: 'texts', why: 'Said yes to a text, and it\'s written' });
  for (const t of tasks) if (CALL.test(t.text)) for (const l of named(t.text)) if (!said(l, day0())) add(l, { k: 'call', why: 'On your list for today' });
  for (const { l, how } of K.desks.dueNow()) if (how === 'call' && LIB.isWarm(l)) add(l, l.status === 'Booking call' && l.nextAt ? { k: 'after', why: `You had a meeting ${K.out.spoken(l.next, l.nextAt)}` } : { k: 'call', why: l.status === 'Call back' ? `Wants a call back${forDay(l)}` : l.status === 'Free trial' ? 'On a free trial, due for a call' : `Interested. Call them${forDay(l)}` });
  const due = J.dueLeads().filter(l => !K.groups?.due(l) && !K.texts?.due(l) && !N.done[l.id]), top = out.slice(0, SHOW), on = new Set(top.map(x => x.id));
  for (const [id, d] of Object.entries(N.done).sort((a, b) => a[1].i - b[1].i)) if (S.leads[id]) top.splice(Math.min(d.i, top.length), 0, { k: 'done', id, l: S.leads[id], why: d.t, d }); // what was just logged stays where it was
  return { top, more: due.filter(l => !on.has(l.id)).length };
}
/* the calls of today, as one line: how many to go, and how many can pick up right now */
function calling(more) {
  const open = K.out.queue().all.length, left = Math.max(0, J.target() - J.callsOn(today())); if (!open || !(left || more)) return null;
  return { t: left ? `${left} ${J.callsOn(today()) ? 'more ' : ''}${left === 1 ? 'call' : 'calls'} to make today` : `${plural(more, 'more follow-up')} due`, s: `${more ? `${plural(more, 'follow-up')} first. ` : ''}${count(open)} ${open === 1 ? 'business is' : 'businesses are'} open right now.` };
}

/* ---------- everything, put together once for everybody who asks in the same moment ---------- */
const nick = c => (c.name || '').split(/\s+/)[0], about = (c, text) => text.includes(c.name) || (nick(c).length > 3 && new RegExp(`\\b${nick(c).replace(/[^\w]/g, '')}\\b`).test(text));
function build() {
  if (!FL.loaded()) return null;
  const tasks = J.myTasks(), dueT = tasks.filter(t => t.due <= today()), { top, more } = people(dueT), on = new Set(top.map(x => x.id)), alone = t => CALL.test(t.text) && (a => a.length > 0 && a.every(l => on.has(l.id)))(named(t.text)); // the people it names are on the page themselves
  const todo = [...dueT.filter(t => !alone(t)), ...Object.keys(N.tick).map(id => S.tasks[id]).filter(t => t?.done)].map(t => ({ task: t, t: split(t.text)[0], s: split(t.text)[1], due: t.due, at: `${t.due} ${t.time || '99'}` })).sort((a, b) => a.at.localeCompare(b.at)), check = [], firm = {};
  for (const x of FL.look().all) {
    if (x.task || x.now || x.label === 'Answer' || x.label === 'Text them' || (x.a === 'faye' && x.v === 'faye') || (x.a === 'cole' && x.v === 'cole')) continue; // those are the people, the to-dos and the calls above
    const [t, s] = split(x.text), c = S.clients[x.id];
    if (c) { const own = todo.find(y => y.task && !y.task.done && about(c, y.task.text)), y = own || firm[c.id]; if (y) { if (!y.go || x.tone === 'bad') Object.assign(y, { go: x, tone: x.tone }); if (y !== own) y.s = [y.s, x.text.replace(`${c.name}: `, '').replace(/^./, z => z.toUpperCase())].filter(Boolean).join(' '); continue; } todo.push(firm[c.id] = { go: x, tone: x.tone, a: x.a, t, s }); continue; }
    (x.act === 'jvGo' ? check : todo).push({ go: x, tone: x.tone, a: x.a, t, s });
  }
  return { people: top, call: calling(more), more, check, todo, later: tasks.filter(t => t.due > today() && !N.tick[t.id]) };
}
let memo; const all = () => { if (memo === undefined) { memo = build(); setTimeout(() => { memo = undefined; }); } return memo; };
const live = a => a ? [...a.people.filter(x => x.k !== 'done'), ...(a.call ? [a.call] : []), ...a.check, ...a.todo.filter(x => !x.task?.done)] : [];
const VERB = { answer: 'Answer', text: 'Text', meet: 'Get ready for' };
const first = () => { const x = live(all())[0]; return !x ? '' : !x.l ? x.t : x.task || x.k === 'after' ? `How did ${x.l.name} go?` : `${VERB[x.k] || 'Call'} ${x.l.name}`; };

/* ---------- the lines ---------- */
const btn = (act, t, o = {}, cls = 'sm') => `<button type="button" class="${cls}" data-act="${act}" ${Object.entries(o).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${esc(t)}</button>`;
function person(x) {
  const l = x.l, id = l.id, tel = K.digits(l.phone).slice(-10), w = tel.length === 10 && /^(call|after)$/.test(x.k) && !x.task ? K.when(l) : null, open = x.task || N.log === id || x.k === 'after';
  const name = `<button type="button" class="npn" id="np_${esc(id)}" data-act="openLead" data-id="${esc(id)}">${esc(l.name)}</button>`;
  if (x.k === 'done') return `<li class="np done"><div class="npt">${name}<span>${ic('check')}${esc(x.why)}</span></div>${x.d.was ? btn('ndUndo', 'Undo', { id }, 'sm ghost') : ''}</li>`;
  const go = x.k === 'answer' ? `<a class="btn go sm" href="#${x.v}">Answer</a>` : x.k === 'text' ? '<a class="btn go sm" href="#texts">Text them</a>' : x.k === 'meet' ? '<a class="btn go sm" href="#cole">Read the brief</a>' : '', dial = tel.length === 10 ? `<a class="btn sm${go || (w && !w.open) || x.task ? '' : ' go'}" href="tel:+1${tel}" data-ncall="${esc(id)}">${esc(l.phone)}</a>` : '';
  const res = open ? `<div class="npr" role="group" aria-label="What happened with ${esc(l.name)}">${x.k === 'after' ? btn('makeClient', 'They\'re in', { id }) : ''}${btn('ndRes', 'No answer', { id, v: 'none' })}${btn('ndRes', 'Call back', { id, v: 'back' })}${btn('ndRes', 'Booked a time', { id, v: 'booked' })}${btn('ndRes', 'Not interested', { id, v: 'no' })}${x.task ? btn('ndRes', 'Didn\'t call', { id, v: 'not' }, 'sm ghost') : ''}</div>` : '';
  return `<li class="np"${x.task ? ' data-tone="warn"' : ''}><div class="npt">${name}<span>${esc(x.why)}${w ? `<em class="${w.open ? 'on' : ''}">${esc(w.text)}</em>` : ''}</span></div><div class="npb">${go}${dial}${open || go ? '' : `<button type="button" class="sm ghost" data-act="ndLog" data-id="${esc(id)}" aria-expanded="false">Log it</button>`}</div>${res}${N.book === id ? K.reach.bookBox(l, 'call') : ''}</li>`;
}
/* what an agent has ready: who it's from, what it is, and the button that opens it */
const button = x => `<button type="button" class="sm" data-act="${esc(x.act)}" data-id="${esc(x.id || '')}" data-v="${esc(x.v || '')}">${esc(x.label || 'Open')}</button>`;
const line = x => `<li class="nr" data-tone="${esc(x.tone || '')}">${FL.mark(x.a)}<p><b>${esc(x.t)}</b><small><a href="#${esc(x.a)}">${esc(FL.by(x.a)?.name || '')}</a>${x.s ? ` ${esc(x.s)}` : ''}</small></p>${button(x.go)}</li>`;
/* a to-do: its short name, the rest one press away, and the day it's for */
function item(x) {
  const t = x.task, id = esc(t.id), late = t.due < today(), day = t.done ? 'Done' : t.due === today() ? t.time ? J.clock12(t.time) : 'Today' : `${late ? 'Was for ' : ''}${fmtDate(t.due)}`, c = x.go && S.clients[x.go.id];
  return `<li class="nt${t.done ? ' done' : ''}" ${x.tone === 'bad' ? 'data-tone="bad"' : ''}><input type="checkbox" id="nt_${id}" data-ntask="${id}" ${t.done ? 'checked' : ''} aria-label="Done: ${esc(x.t)}">${x.s ? `<details data-det="${id}" ${N.open.has(t.id) ? 'open' : ''}><summary id="ns_${id}">${esc(x.t)}&#8288;</summary><p>${esc(x.s)}</p></details>` : `<label for="nt_${id}">${esc(x.t)}</label>`}${x.go && !t.done ? `<button type="button" class="sm" data-act="${esc(x.go.act)}" data-id="${esc(x.go.id)}" data-v="">Open ${esc(nick(c))}</button>` : ''}<time class="${late && !t.done ? 'late' : ''}">${esc(day)}</time></li>`;
}
/* what a person needs: the few places work gets done, each with what's in it now */
function places() {
  const q = K.out.queue().all.length, due = J.dueLeads().length, cs = Object.values(S.clients).filter(c => /^(Active|Trial)$/.test(c.status)).length, sent = (K.groups?.sentOn(today()) || 0) + (K.texts?.sentOn(today()) || 0) + K.sentToday(), P = [
    ['outbound', 'cole', 'Call list', q ? `${count(q)} open now` : due ? `${count(due)} follow-ups` : 'Nobody open now'], ['leads', 'list', 'Leads', count(K.leads().length)], ['clients', 'building', 'Clients', cs ? count(cs) : 'None yet'],
    ['email', 'mail', 'Outreach', sent ? `${count(sent)} sent today` : 'Nothing sent today'], ['revenue', 'money', 'Money', `${money(J.mrr())} a month`], ['files', 'files', 'Files', '']];
  return P.map(([v, i, t, s]) => `<li><a href="#${v}">${ic(i)}<b>${t}</b><span class="num">${esc(s)}</span></a></li>`).join('');
}

/* ---------- put together ---------- */
function view() {
  const t = J.tk();
  return `<div class="nd" id="nd"><div class="ndl"><h1 id="nd_h" aria-live="polite"></h1><div id="nd_new"></div>
    <section class="ng" id="nd_1" hidden><h2>Call or answer</h2><ul class="nl" id="nd_people"></ul></section>
    <section class="ng" id="nd_2" hidden><h2>Check and send</h2><ul class="nl" id="nd_check"></ul></section>
    <section class="ng" id="nd_3"><h2>To do</h2><ul class="nl" id="nd_todo"></ul>
      <form id="taskform" class="ntadd">${ic('plus')}<label class="sr" for="tk_text">New to-do</label><input id="tk_text" placeholder="Add a to-do" autocomplete="off" value="${esc(t.text)}"><span class="ntw"><label class="sr" for="tk_due">Day</label><input id="tk_due" type="date" value="${esc(t.due || today())}"><label class="sr" for="tk_time">Time, if there is one</label><input id="tk_time" type="time" value="${esc(t.time)}"><button class="sm" type="submit">Add</button></span></form>
      <div id="nd_later"></div></section></div>
    <aside class="ndr"><section class="ng" aria-labelledby="nd_gh"><h2 id="nd_gh">What you need</h2><ul class="npl" id="nd_go"></ul></section><div id="nd_cal"></div></aside></div>`;
}
/* a list with a field somebody is typing in waits until they're done */
let wait = false;
const typing = el => { const a = document.activeElement; return el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox'; };
function part(sel, html) { const el = $(sel); if (typing(el)) wait = true; else put(el, html); }
function paint() {
  if (!$('#nd')) return false; const a = all(), n = live(a).length;
  if (N.book && (l => l?.nextAt && l.status === 'Booking call' && LIB.ahead(l))(S.leads[N.book])) { const l = S.leads[N.book]; N.done[l.id] = { t: `Meeting set for ${K.out.spoken(l.next, l.nextAt)}`, i: Math.max(0, a.people.findIndex(x => x.id === l.id)), tasks: [] }; settle(l.id); N.book = N.log = ''; memo = undefined; return paint(); }
  put($('#nd_h'), !a ? 'Starting up' : n ? `${plural(n, 'thing')} ${n === 1 ? 'needs' : 'need'} you` : 'Nothing needs you');
  put($('#nd_new'), !a ? '<p class="mute"><span class="spin"></span> Loading your list</p>' : J.onboarding() || (n ? '' : `<p class="mute">${esc(J.nextMove())}</p>`));
  if (a) {
    $('#nd_1').hidden = !(a.people.length || a.call); $('#nd_2').hidden = !a.check.length;
    part('#nd_people', a.people.map(person).join('') + (a.call ? `<li class="np"><div class="npt"><b>${esc(a.call.t)}</b><span>${esc(a.call.s)}</span></div><div class="npb"><a class="btn sm${a.people.some(x => x.k !== 'done') ? '' : ' go'}" href="#outbound">Start calling</a></div></li>` : ''));
    part('#nd_check', a.check.map(line).join('')); part('#nd_todo', a.todo.map(x => x.task ? item(x) : line(x)).join(''));
    part('#nd_later', a.later.length ? `<details class="nlater" data-det="later" ${N.open.has('later') ? 'open' : ''}><summary id="ns_later">${a.later.length} later</summary><ul class="nl">${a.later.map(t => item({ task: t, t: split(t.text)[0], s: split(t.text)[1] })).join('')}</ul></details>` : '');
    part('#nd_go', places()); part('#nd_cal', K.g?.hudCard() || '');
  }
  return true;
}
const again = () => { memo = undefined; FL.draw(); };

/* ---------- what happened on a call. It's saved like everywhere else, and one press takes it back ---------- */
const RES = { none: 'No answer', back: 'Call back', no: 'Not interested' };
/* a to-do that asked for these calls is done once everybody on it has a result */
function settle(id) {
  for (const t of J.myTasks()) if (t.due <= today() && CALL.test(t.text)) { const a = named(t.text); if (a.some(l => l.id === id) && a.every(l => said(l, day0()))) { K.saveDoc('tasks', t.id, { done: true, doneAt: Date.now(), doneBy: S.me }); N.done[id].tasks.push(t.id); } }
}
const mark = (id, k) => { for (const t of Object.values(S.tasks)) if (t.done && Date.now() - num(t.doneAt) < 3 * DAY && CALL.test(t.text) && named(t.text).some(l => l.id === id)) K.saveDoc('tasks', t.id, { asked: { ...t.asked, [id]: k } }); };
function result(id, k) {
  const l = S.leads[id], i = all()?.people.findIndex(x => x.id === id); if (!l || i < 0) return;
  if (k === 'booked') { N.book = N.book === id ? '' : id; N.log = id; again(); if (N.book) $(`#rcb_day_${CSS.escape(id)}`)?.focus({ preventScroll: true }); return; }
  if (k === 'not') { mark(id, 'no call'); N.log = ''; again(); return; }
  const own = !l.packed, was = JSON.parse(JSON.stringify({ status: l.status || 'Not called', next: l.next || '', nextAt: l.nextAt || '', notes: l.notes || '', owner: l.owner || '', txt: l.txt || null, log: l.log || [] }));
  K.acts.quickLog({ id, t: RES[k], st: RES[k], quiet: true }); const now = S.leads[id];
  N.done[id] = { i, own, was, tasks: [], t: `${RES[k]}. ${k === 'no' ? 'Off your list' : now.next ? `Back on your list ${K.out.spoken(now.next, now.nextAt)}` : 'Saved'}` }; N.log = N.book = ''; settle(id); again();
}
async function undo(id) {
  const x = N.done[id]; if (!x?.was) return; delete N.done[id]; N.log = id;
  for (const t of x.tasks) K.saveDoc('tasks', t, { done: false, doneAt: 0, doneBy: '' });
  const p = x.own ? K.saveDoc('leads', id, x.was) : K.unwork(id); again(); await p;
}
Object.assign(K.acts, { ndRes: d => result(d.id, d.v), ndUndo: d => undo(d.id), ndLog: d => { N.log = d.id; again(); $('.npr button')?.focus({ preventScroll: true }); } });
document.addEventListener('click', e => { const a = e.target.closest?.('a[data-ncall]'); if (a) { N.log = a.dataset.ncall; setTimeout(again); } }); // after dialing, the results are right there
K.change.push(el => {
  const id = el.dataset?.ntask, t = S.tasks[id]; if (!id) return false;
  if (t) { if (el.checked) N.tick[id] = true; else delete N.tick[id]; K.saveDoc('tasks', id, { done: el.checked, doneAt: Date.now(), doneBy: S.me }); again(); } return true;
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.det; if (k) { if (e.target.open) N.open.add(k); else N.open.delete(k); } }, true);
document.addEventListener('focusout', () => setTimeout(() => { if (wait) { wait = false; paint(); } }, 300));

K.views.needs = view;
K.after.push(v => { if (v === 'floor') Object.assign(N, { log: '', book: '', done: {}, tick: {} }); }); // back on the dashboard, what was done is gone from the list
K.hotMods.needs = { save: () => ({ log: N.log, book: N.book }), load: d => { N.log = d.log || ''; N.book = d.book || ''; } };
K.needs = { view, paint, split, all, first, count: () => live(all()).length };
});
