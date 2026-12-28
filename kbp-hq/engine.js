/* Results: the #engine tab of Mass outreach. One dot for every business on the list, what came of the ones we
   contacted, how much went out each day, which trades they are, and what happened last.
   A module for app.js. outreach.js does the counting (K.reach.records), so a number here is the same one the
   other tabs show. It only reads: nothing here sends anything or changes any data. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function engine(K) {
'use strict';
const { S, LIB, $, esc, num, money, fmtDate, fmtWhen } = K, RC = K.reach, WEEK = 7 * 864e5;
const E = { ch: 'all', focus: '', dots: [], cols: 1, cell: 1, tapped: -1 };
const big = n => n.toLocaleString('en-US'), some = (n, w, p) => `${big(n)} ${n === 1 ? w : p || w + 's'}`, biz = n => some(n, 'business', 'businesses');
const KIND = {
  all: { tab: 'Everything', did: 'Businesses contacted', out: 'Messages and calls' },
  group: { tab: 'DMs', did: 'Owners messaged on Facebook', out: 'Facebook messages' },
  text: { tab: 'Texts', did: 'Owners texted', out: 'Texts' },
  call: { tab: 'Calls', did: 'Businesses called', out: 'Calls' },
  email: { tab: 'Email', did: 'Businesses emailed', out: 'Emails' }
};
const ONE = { group: 'Facebook message', text: 'text', call: 'call', email: 'email' };
/* how far a business got, each one counted once. The three bright colors were checked for color blindness on the
   dark band, and the dots nobody has contacted are smaller too, so color is never the only sign */
const STAGE = [['Not contacted yet', '#5a5a64'], ['Has an address, not emailed yet', '#cbcbd2'], ['Contacted, no answer', '#338ced'], ['Answered, no meeting', '#d28e05'], ['Meeting booked', '#ff2e7e']];
const mine = x => E.ch === 'all' || x.ch === E.ch;

/* ---------- numbers ---------- */
/* one row per business. With everything on, a business we called and emailed is still one */
function reached() {
  const m = new Map();
  for (const x of RC.records()) {
    if (!mine(x)) continue;
    const y = m.get(x.id);
    m.set(x.id, y ? { ...y, got: y.got || x.got, hot: y.hot || x.hot, booked: y.booked || x.booked, signed: y.signed || x.signed, mrr: Math.max(y.mrr, x.mrr), bad: y.bad || x.bad, stop: y.stop || x.stop, unsorted: y.unsorted || x.unsorted } : x);
  }
  return m;
}
/* every single Facebook message, text, call and email that went out */
function went() {
  const out = [], put = (ch, id, at) => { if (num(at)) out.push({ ch, id, at: num(at) }); };
  for (const x of Object.values(S.sends)) if (x.mode === 'send') put('email', x.leadId, x.at);
  for (const b of Object.values(S.batches)) for (const [id, g] of Object.entries(b.got || {})) if (g?.s) put('email', id, b.at); // a sending tool only tells us who, not when or how often
  for (const x of K.out.calls()) put('call', x.l.id, x.at);
  for (const l of K.groups.people()) { put('group', l.id, l.fbg.sent?.at); put('group', l.id, l.fbg.nudge?.at); }
  for (const l of K.texts.every()) { put('text', l.id, l.txt.sent?.at); put('text', l.id, l.txt.nudge?.at); }
  return out.filter(mine);
}
const stage = (x, l) => x ? (x.booked ? 4 : x.got ? 3 : 2) : E.ch === 'email' && LIB.emailOk(l.email) && !l.bounced ? 1 : 0;
/* a dot for each business on the list, and for the ones we contacted that aren't on it any more */
function everyone(m) {
  const all = K.leads(), on = new Set(all.map(l => l.id)), a = all.map(l => ({ l, s: stage(m.get(l.id), l) }));
  for (const [id, x] of m) if (!on.has(id)) a.push({ l: { ...x.l, id }, s: stage(x, x.l) });
  return a.sort((x, y) => y.s - x.s);
}
function days(out) {
  const n = {}; for (const x of out) { const d = K.ymd(new Date(x.at)); (n[d] = n[d] || {})[x.ch] = (n[d]?.[x.ch] || 0) + 1; }
  return Array.from({ length: 30 }, (_, i) => { const day = K.addDays(i - 29), by = n[day] || {}; return { day, by, n: K.sum(Object.values(by), v => v) }; });
}
const parts = by => Object.keys(ONE).filter(c => by[c]).map(c => some(by[c], ONE[c])).join(', ');

/* ---------- what the numbers say, in a sentence or two ---------- */
const span = w => w < 1.5 ? 'about a week' : w < 9 ? `${Math.round(w)} weeks` : w < 100 ? `${Math.round(w / 4.35)} months` : `${(w / 52).toFixed(1).replace('.0', '')} years`;
function say(m, out, total) {
  const n = m.size, t = k => [...m.values()].filter(x => x[k]).length, booked = t('booked');
  if (E.ch === 'email') {
    if (n) return RC.numbers().verdict;
    const have = K.leads().filter(l => LIB.emailOk(l.email)).length;
    return `No cold email has gone out yet. ${have ? `${big(have)} of your ${big(total)} businesses ${have === 1 ? 'has' : 'have'} an address to write to.` : 'None of your businesses has an address to write to.'}`;
  }
  if (E.ch === 'call') {
    const per = num(S.settings.callsPerMeeting) || 100;
    if (out.length < per) return `${out.length ? `${some(out.length, 'call')} logged so far` : 'No calls logged yet'}. You plan on ${per} for one meeting${out.length ? ', so it\'s too early to judge' : ''}.`;
    return `${big(out.length)} calls${booked ? `, one meeting per ${big(Math.round(out.length / booked))}` : ' and no meeting yet'}. You plan on one per ${per}.`;
  }
  if (E.ch === 'group') {
    const w = K.groups.ready().length;
    if (!n) return `Nobody written to on Facebook yet.${w ? ` ${some(w, 'message')} ${w === 1 ? 'is' : 'are'} written and waiting for you to send.` : ''}`;
    return `${big(t('got'))} of ${big(n)} answered.${n < 50 ? ' Give it 50 before you judge it.' : ''}`;
  }
  if (E.ch === 'text') {
    const w = K.texts.fresh().length;
    if (!n) return w ? `No texts sent yet. ${some(w, 'owner')} said yes to one, and ${w === 1 ? 'it\'s' : 'they\'re'} written.` : 'No texts sent yet. They start with a yes, on Messenger or on a call.';
    return `${big(t('got'))} of ${big(n)} answered.${n < 20 ? ' Give it 20 before you judge it.' : ''}`;
  }
  const left = total - n, first = {}; for (const x of out) first[x.id] = Math.min(first[x.id] || Infinity, x.at);
  const wk = Object.values(first).filter(at => at >= Date.now() - WEEK).length;
  if (!n) return `Nobody on your list of ${big(total)} has been contacted yet.`;
  if (left <= 0) return 'Everybody on your list has been contacted.';
  return wk ? `${big(wk)} new in the last 7 days. At that pace the other ${big(left)} take ${span(left / wk)}.` : `Nobody new in the last 7 days. ${big(left)} on your list still haven't heard from you.`;
}

/* ---------- what happened last, out of the history of each business ---------- */
const QUIET = /^(Emailed|Follow-up|Messaged|Texted$|Called, no answer)/; // it went out and nobody has answered
const CALL = { none: 'Called, no answer', booked: 'Booked a meeting on the phone', back: 'Called, wants a call back', no: 'Called, not interested', wrong: 'Called, wrong number', talked: 'Called and talked' };
const LOG = [
  [/^Sent (email 1:|an email from)/, 'email', 'Emailed'], [/^Sent email \d/, 'email', 'Follow-up emailed'], [/^Email bounced/, 'email', 'Email bounced'], [/^Email not sent/, 'email', 'Email not sent'],
  [/^Replied by email/, 'email', 'Answered by email'], [/^(Booked by email|Status set to Booking call from)/, 'email', 'Booked a meeting by email'], [/^Asked not to be emailed/, 'email', 'Asked for no more email'],
  [/^Messaged on Facebook/, 'group', 'Messaged on Facebook'], [/^Followed up on Facebook/, 'group', 'Follow-up on Facebook'], [/^Answered on Facebook/, 'group', 'Answered on Facebook'],
  [/^Booked on Facebook/, 'group', 'Booked a meeting on Facebook'], [/^Not interested.*on Facebook$/, 'group', 'Not interested, on Facebook'], [/^Meeting set for/, 'call', 'Meeting set'],
  [/^Said yes to a text/, 'text', 'Said yes to a text'], [/^Texted them/, 'text', 'Texted'], [/^Followed up by text/, 'text', 'Follow-up by text'], [/^Texted you first/, 'text', 'Texted you first'], [/^Answered by text/, 'text', 'Answered by text'],
  [/^Booked by text/, 'text', 'Booked a meeting by text'], [/^Not interested.*by text$/, 'text', 'Not interested, by text'], [/^Asked for no more texts/, 'text', 'Asked for no more texts'],
  [/^Became a client/, '', 'Became a client']
];
function event(text, l) {
  const o = LIB.outcome(text); if (o) return ['call', CALL[o]];
  const x = LOG.find(([re]) => re.test(text)); return x && [x[1] || RC.booking(l)?.how || '', x[2]];
}
/* the newest ones. Out of a day's worth of sending only the last three have their own line, so an answer never drowns in it */
function lately(max = 12) {
  const out = [], rows = [], n = {};
  for (const l of Object.values(S.leadDocs)) if (!l.gone) for (const x of l.log || []) { const e = event(String(x.text || ''), l); if (e && num(x.at) && mine({ ch: e[0] })) out.push({ at: num(x.at), l, ch: e[0], text: e[1] }); }
  for (const x of out.sort((a, b) => b.at - a.at)) {
    if (!QUIET.test(x.text)) { rows.push(x); continue; }
    const k = K.ymd(new Date(x.at)) + x.ch, i = (n[k] = n[k] || { i: 0 }).i++;
    if (i < 3) rows.push(x); else if (i === 3) rows.push(n[k].more = { at: x.at, ch: x.ch, more: 1 }); else n[k].more.more++;
  }
  return rows.slice(0, max);
}

/* ---------- screen ---------- */
/* "35% of 200 calls", or "one per 135" when it's rare. Under 20 there's no rate, because a handful would only mislead */
const rate = (a, n, w, p) => !a ? 'none yet' : n < 20 ? `of ${some(n, w, p)}` : a / n < 0.1 ? `one per ${some(Math.round(n / a), w, p)}` : `${Math.round(a / n * 100)}% of ${some(n, w, p)}`;
/* the switch and what's missing are on the Email tab. This is the one line about it */
function auto() {
  const m = E.ch === 'email' && K.mailer?.numbers(); if (!m) return '';
  const st = m.status, w = /^(Off|On hold|Stopped)\. /.exec(st)?.[1] || 'On';
  return `<div class="engauto"><span class="pill ${w === 'On' ? 'ok' : m.on ? 'warn' : ''}">Automatic email: ${w === 'On' ? `on, ${m.sent_today} of ${m.limit_today} today` : w.toLowerCase()}</span><p>${esc(w === 'On' ? st : st.slice(w.length + 2))}</p><a href="#email">${w === 'On' ? 'See what\'s next' : w === 'Off' ? 'Set it up' : 'Fix it'}</a></div>`;
}
function tiles(m, out) {
  const a = [...m.values()], c = k => a.filter(x => x[k]).length, n = a.length, got = c('got'), hot = c('hot'), raw = c('unsorted'), booked = c('booked'), signed = c('signed'), mrr = K.sum(a, x => x.mrr);
  const cell = (label, v, note) => `<div><span class="tlab">${label}</span><span class="tval">${big(v)}</span><span class="tnote">${note}</span></div>`;
  const by = {}; for (const x of out) by[x.ch] = (by[x.ch] || 0) + 1;
  const first = E.ch === 'all' && Object.keys(by).length > 1 ? parts(by) : [`to ${biz(n)}`, E.ch === 'email' && c('bad') && `${big(c('bad'))} bounced`, E.ch === 'email' && c('stop') && `${big(c('stop'))} asked to stop`].filter(Boolean).join(', ');
  return `<section class="card engnums" aria-label="From the first message to a client">
    ${cell(E.ch === 'call' ? 'Calls made' : `${KIND[E.ch].out}${E.ch === 'all' ? '' : ' sent'}`, out.length, out.length ? first : 'none yet')}
    ${cell('Answered', got, E.ch === 'email' && got && n >= 20 ? `one per ${big(Math.round(n / got))}, typical is ${RC.typ}` : rate(got, n, 'business', 'businesses'))}
    ${cell('Interested', hot, raw ? `${hot ? `of ${some(got, 'answer')}, ` : ''}<a href="#inbox">${some(raw, 'reply', 'replies')} to sort</a>` : rate(hot, got, 'answer'))}
    ${cell('Meetings', booked, rate(booked, n, 'business', 'businesses'))}
    ${cell('Clients', signed, mrr ? `${esc(money(mrr))} a month` : signed ? '' : 'none yet')}</section>`;
}
function trades(a) {
  const m = {}; for (const d of a) { const k = d.l.trade || 'No trade saved', x = m[k] = m[k] || { k, n: 0, c: 0, got: 0 }; x.n++; if (d.s > 1) x.c++; if (d.s > 2) x.got++; }
  const all = Object.values(m).sort((x, y) => y.n - x.n), top = all.slice(0, 8), rest = all.slice(8), max = top[0]?.n || 1, w = v => (v / max * 100).toFixed(2);
  const row = (name, n, c, got, bar) => `<li><span>${esc(name)}</span><b>${big(c)} of ${big(n)}${got ? `, ${big(got)} answered` : ''}</b>${bar ? `<span class="engbar" aria-hidden="true"><i style="width:${w(n)}%"></i>${c ? `<i class="on" style="width:${w(c)}%"></i>` : ''}</span>` : ''}</li>`;
  return `<section class="card engo3"><h3>Your list by trade</h3><p class="small mute">The blue part is who you contacted.</p><ul class="engtr">${top.map(x => row(x.k, x.n, x.c, x.got, true)).join('')}${rest.length ? row(`${rest.length} more ${rest.length === 1 ? 'trade' : 'trades'}`, K.sum(rest, x => x.n), K.sum(rest, x => x.c), K.sum(rest, x => x.got), false) : ''}</ul></section>`;
}
function perDay(d) {
  const all = E.ch === 'all', on = d.filter(x => x.n).reverse(), kinds = all ? Object.keys(ONE) : [E.ch];
  const table = `<details class="plain"><summary>See the numbers</summary><table class="obrates"><thead><tr><th scope="col">Day</th>${kinds.map(k => `<th scope="col">${KIND[k].tab}</th>`).join('')}</tr></thead><tbody>${on.map(x => `<tr><th scope="row">${esc(fmtDate(x.day))}</th>${kinds.map(k => `<td>${x.by[k] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
  return `<section class="card engo1"><h3>${KIND[E.ch].out} per day</h3>${on.length ? `<div class="chart eng" id="engday"></div>${table}` : '<div class="empty">Nothing in the last 30 days. Every day something goes out gets a bar here.</div>'}</section>`;
}
function feed(a) {
  return `<section class="card engo2"><h3>What happened last</h3>${a.length ? `<ul class="feed engfeed">${a.map(x => x.more ? `<li class="mute"><span class="small">and ${some(x.more, `more ${ONE[x.ch]}`)}${x.ch === 'call' ? ' without an answer' : ''}</span><time class="small">${esc(fmtDate(x.at))}</time></li>` : `<li><span><button class="linkbtn" data-act="openLead" data-id="${esc(x.l.id)}">${esc(x.l.name || 'No name')}</button><br><span class="small">${esc(x.text)}</span></span><time class="mute small">${esc(fmtWhen(x.at))}</time></li>`).join('')}</ul>` : '<p class="mute" style="margin:0">Every message, text, call, answer and booking shows up here the moment it\'s saved.</p>'}</section>`;
}
const rules = () => `<details class="sec"><summary>How this is counted</summary><ul>
  <li>The numbers count businesses, not messages. Three follow-ups to one owner are one business. Only the chart by day counts each message and call.</li>
  <li>A meeting goes to whatever got it: the DM, the text, the call or the email. If a DM came first, it keeps the meeting, even when they said yes on the phone or by text.</li>
  <li>Rates start at 20 businesses. Below that they would mislead you. The typical reply rate for cold email comes from Smartlead, out of 850 million emails.</li>${Object.keys(S.batches).length ? `
  <li>A business you handed to a sending tool counts as one email, on the day you handed it over.</li>` : ''}
  <li>Opened emails aren't here. Gmail can't count them, and Apple's Mail app reports opens that never happened.</li></ul></details>`;
K.views.engine = () => {
  const top = `<h1>Outreach results</h1>`;
  if (K.cap.db && !['leads', 'stock', 'sends'].every(c => S.loaded[c])) return `${top}<div class="empty" style="margin-top:16px"><h3><span class="spin"></span> Loading your results…</h3></div>`;
  const m = reached(), a = E.dots = everyone(m), out = went();
  if (!a.length) return `${top}<div class="empty" style="margin-top:16px"><h3>No businesses yet</h3><p>Every business on your list gets a dot here, and you see what came of it.</p><a class="btn" href="#find">Find leads</a></div>`;
  const by = STAGE.map((x, s) => a.filter(d => d.s === s).length), name = s => s === 0 && E.ch === 'email' ? 'No email address' : STAGE[s][0];
  const key = [4, 3, 2, 1, 0].filter(s => s !== 1 || E.ch === 'email');
  E.name = name;
  return `${top}<div class="engpick" role="group" aria-label="Which outreach to show">${Object.entries(KIND).map(([k, x]) => `<button aria-pressed="${E.ch === k}" data-act="enCh" data-k="${k}">${x.tab}</button>`).join('')}</div>
    <section class="rcband" aria-label="${KIND[E.ch].did}"><div><p class="tlab">${KIND[E.ch].did}</p><p class="rcbig">${big(m.size)}</p><p class="rcsay">${esc(say(m, out, a.length))}</p>${auto()}</div>
      <figure class="engfig"><div class="engdots" id="engdots"><canvas role="img" aria-label="${esc(`One dot for each of your ${big(a.length)} businesses. ${key.map(s => `${name(s)}: ${big(by[s])}`).join('. ')}.`)}"></canvas><i hidden></i></div>
      <figcaption><p class="sr">What the colors mean</p><ul class="engkey">${key.map(s => `<li><i style="background:${STAGE[s][1]}"></i>${name(s)} <b>${big(by[s])}</b></li>`).join('')}</ul></figcaption></figure></section>
    ${tiles(m, out)}<div class="dbcols engcols"><div>${perDay(E.days = days(out))}${trades(a)}</div><div>${feed(lately())}</div></div>${rules()}`;
};

/* ---------- drawing, at the size of the box ---------- */
let tipEl = null;
function tip(x, y, head, text) {
  if (!tipEl) { if (head == null) return; tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.setAttribute('role', 'status'); document.body.append(tipEl); }
  tipEl.hidden = head == null; if (tipEl.hidden) return;
  const b = document.createElement('b'), s = document.createElement('span'); b.textContent = head; s.textContent = text; tipEl.replaceChildren(b, s);
  const r = tipEl.getBoundingClientRect(); tipEl.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; tipEl.style.top = (y - r.height - 12 > 8 ? y - r.height - 12 : y + 16) + 'px';
}
const hide = () => { tip(0, 0, null); E.tapped = -1; const r = $('#engdots i'); if (r) r.hidden = true; };
function drawDots(el) {
  const W = el.clientWidth, a = E.dots, cv = el.firstElementChild, ring = el.lastElementChild, dpr = Math.min(3, devicePixelRatio || 1); if (!W || !a.length) return;
  const cell = E.cell = Math.min(16, Math.max(3, Math.floor(Math.sqrt(W * (W < 420 ? 250 : 300) / a.length) * dpr) / dpr)), cols = E.cols = Math.floor(W / cell), rows = Math.ceil(a.length / cols);
  cv.width = Math.round(cols * cell * dpr); cv.height = Math.round(rows * cell * dpr); cv.style.width = cols * cell + 'px'; cv.style.height = rows * cell + 'px';
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  STAGE.forEach(([, color], s) => {
    const r = cell * (s ? 0.42 : 0.28); g.fillStyle = color; g.beginPath();
    a.forEach((d, i) => { if (d.s !== s) return; const x = (i % cols + 0.5) * cell, y = (Math.floor(i / cols) + 0.5) * cell; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); });
    g.fill();
  });
  const at = e => { const b = cv.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / cell), i = Math.floor((e.clientY - b.top) / cell) * cols + c; return c >= 0 && c < cols && a[i] ? i : -1; };
  const show = i => {
    if (i < 0) { hide(); return; }
    const b = cv.getBoundingClientRect(), x = (i % cols + 0.5) * cell, y = (Math.floor(i / cols) + 0.5) * cell, d = a[i], l = d.l, z = cell + 6;
    ring.hidden = false; ring.style.cssText = `left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px`;
    tip(b.left + x, b.top + y, l.name || 'No name', [E.name(d.s), l.trade, [l.town, l.state].filter(Boolean).join(', ')].filter(Boolean).join(' · '));
  };
  let touch = false;
  cv.onpointerdown = e => { touch = e.pointerType === 'touch'; };
  cv.onpointermove = e => { if (e.pointerType !== 'touch') show(at(e)); };
  cv.onpointerleave = e => { if (e.pointerType !== 'touch') hide(); };
  cv.onclick = e => { const i = at(e); if (touch && E.tapped !== i) { show(i); E.tapped = i; return; } hide(); if (i >= 0 && S.leads[a[i].l.id]) K.openDrawer('lead', a[i].l.id); }; // on a phone the first tap says who it is, the second opens them
}
function drawDays(el) {
  const a = E.days, W = el.clientWidth, H = 220, L = 34, R = 6, T = 22, B = 26; if (!W) return;
  const top = Math.max(4, ...a.map(d => d.n)), step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000].find(s => top / s <= 4.5) || top, y = v => T + (1 - v / (top * 1.06)) * (H - T - B);
  const slot = (W - L - R) / a.length, bw = Math.max(3, Math.min(20, slot * 0.7)), cx = i => L + slot * (i + 0.5), best = a.reduce((m, d, i) => d.n && d.n >= (a[m]?.n || 0) ? i : m, -1), last = a.length - 1;
  const txt = (x, yy, t, anchor = 'middle', cls = '') => `<text x="${x.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="${anchor}" class="${cls}">${esc(t)}</text>`, grid = []; for (let v = 0; v <= top; v += step) grid.push(v);
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${esc(`${KIND[E.ch].out} per day, the last 30 days. ${big(K.sum(a, d => d.n))} in all, the most on ${fmtDate(a[best].day)} with ${a[best].n}.`)}">
    ${grid.map(v => `<line class="gridl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>${txt(L - 7, y(v) + 4, big(v), 'end')}`).join('')}
    ${a.map((d, i) => { if (!d.n) return ''; const h = y(0) - y(d.n), r = Math.min(3, h, bw / 2); return `<g class="col"><path data-i="${i}" d="M${cx(i) - bw / 2} ${y(0)}V${y(d.n) + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z"/></g>`; }).join('')}
    ${txt(cx(best), y(a[best].n) - 7, big(a[best].n), 'middle', 'strong')}
    ${txt(cx(0), H - 7, fmtDate(a[0].day), 'start')}${txt(cx(15), H - 7, fmtDate(a[15].day))}${txt(W - R, H - 7, 'Today', 'end', 'strong')}</svg>`;
  const svg = el.firstElementChild; let cur = last;
  const show = i => {
    cur = Math.max(0, Math.min(last, i)); const d = a[cur], b = svg.getBoundingClientRect();
    for (const p of svg.querySelectorAll('path[data-i]')) p.classList.toggle('hit', +p.dataset.i === cur);
    tip(b.left + cx(cur), b.top + y(d.n), d.n ? parts(d.by) : 'Nothing', new Date(d.day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }));
  };
  const off = () => { hide(); for (const p of svg.querySelectorAll('.hit')) p.classList.remove('hit'); };
  svg.addEventListener('pointermove', e => show(Math.floor((e.clientX - svg.getBoundingClientRect().left - L) / slot)));
  svg.addEventListener('pointerdown', e => show(Math.floor((e.clientX - svg.getBoundingClientRect().left - L) / slot)));
  svg.addEventListener('pointerleave', off); svg.addEventListener('blur', off); svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) show(last); });
  svg.addEventListener('keydown', e => { const to = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: last }[e.key]; if (to != null) { e.preventDefault(); show(to); } });
}
function draw() { const a = $('#engdots'), b = $('#engday'); hide(); if (a) drawDots(a); if (b) drawDays(b); }
K.after.push(v => {
  if (v !== 'engine') { hide(); return; }
  draw();
  if (E.focus) { $(`[data-act="enCh"][data-k="${E.focus}"]`)?.focus({ preventScroll: true }); E.focus = ''; } // the buttons were redrawn, so the keyboard keeps its place
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (S.view === 'engine') draw(); }, 150); });
document.addEventListener('scroll', () => { if (S.view === 'engine') hide(); }, { passive: true, capture: true });

K.acts.enCh = d => { E.ch = KIND[d.k] ? d.k : 'all'; E.focus = E.ch; K.refresh(); };
K.hotMods.engine = { save: () => ({ ch: E.ch }), load: d => { if (KIND[d.ch]) E.ch = d.ch; } };
});
