/* Dashboard: the business at a glance. MRR, ARR, clients this week, money on the way, what the
   calling produced, and everything that changed lately. A module for app.js, loaded after
   jarvis.js and outbound.js because it uses their numbers. It only reads; nothing here changes data. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function dashboard(K) {
'use strict';
const { S, LIB, $, esc, num, money, plural, today, fmtDate } = K, V = K.jv, OB = K.out;
const DAY = 864e5, week = () => Date.now() - 7 * DAY;

/* ---------- numbers (also what Jarvis reads) ---------- */
const clients = () => Object.values(S.clients);
const startedAt = c => c.start ? new Date(c.start + 'T23:59:00').getTime() : num(c.createdAt) || 0;
const first = (a, k) => (a || []).filter(l => l[k].sent).map(l => num(l[k].sent.at) || 0); // when the first message or text went out
const messaged = () => first(K.groups?.people(), 'fbg'), texted = () => first(K.texts?.every(), 'txt');
const wrote = (a, k, since) => (a || []).filter(l => (l[k].talk || []).some(x => !x.by && num(x.at) >= since)).length; // how many wrote back since then
const who = by => !by || by === S.me ? 'You' : by;
const mrrEvents = () => Object.values(S.events).filter(e => e.type === 'mrr' && num(e.at)).sort((a, b) => a.at - b.at);
function numbers() {
  const wk = week(), m = V.mrr(), cs = clients(), fresh = cs.filter(c => startedAt(c) >= wk && c.status !== 'Cancelled');
  const mine = OB.calls().filter(x => x.at >= wk), paid = new Set(mrrEvents().filter(e => e.at >= wk && num(e.delta) > 0 && e.status === 'Active').map(e => e.clientId));
  const page = Object.values(S.leadDocs).filter(l => !l.gone && l.booked && num(l.booked.made) >= wk), from = {};
  for (const l of page) { const k = l.booked.from || 'no source given'; from[k] = (from[k] || 0) + 1; }
  const mailed = K.reach?.bookedOn('email', wk) || [], onFb = K.reach?.bookedOn('group', wk) || [], byText = K.reach?.bookedOn('text', wk) || [], fbMsgs = messaged().filter(at => at >= wk).length, texts = texted().filter(at => at >= wk).length;
  const went = Object.values(S.sends).filter(x => x.mode === 'send'), sent = went.filter(x => num(x.at) >= wk).length, called = OB.tally(mine);
  return {
    mailed, onFb, byText, fbMsgs, texts, sent, page, met: called.booked + mailed.length + onFb.length + byText.length, from: Object.entries(from).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`),
    mrr: m, arr: m * 12, goal: V.goal(), gain: V.weekGain(), need: V.plan().need,
    paying: cs.filter(c => c.status === 'Active'), trials: V.trials(), fresh,
    week: called, started: cs.filter(c => startedAt(c) >= wk).length, paid: paid.size,
    by: [ // one row for each way of reaching people. `of` is how many a day, where there is a number for it
      { n: 'DMs', v: 'groups', today: K.groups?.sentOn(today()) || 0, of: K.groups?.CAP, week: fbMsgs, answered: wrote(K.groups?.people(), 'fbg', wk), booked: onFb.length },
      { n: 'Texts', v: 'texts', today: K.texts?.sentOn(today()) || 0, week: texts, answered: wrote(K.texts?.every(), 'txt', wk), booked: byText.length },
      { n: 'Calls', v: 'outbound', today: V.callsOn(today()), of: V.target(), week: called.calls, answered: called.answered, booked: called.booked },
      { n: 'Email', v: 'email', today: went.filter(x => K.ymd(new Date(num(x.at) || 0)) === today()).length, week: sent, answered: Object.values(S.leadDocs).filter(l => !l.gone && num(l.repliedAt) >= wk).length, booked: mailed.length }
    ],
    open: Object.values(S.tickets).filter(t => t.status !== 'Done')
  };
}
K.dash = { numbers };

/* ---------- what changed lately ---------- */
const came = g => [g.leads ? plural(g.leads, 'new lead') : '', g.calls ? plural(g.calls, 'call') : ''].filter(Boolean).join(' and ');
function updates(max = 14) {
  const out = [], from = Date.now() - 14 * DAY, add = (at, text, id, kind) => { if (num(at) >= from) out.push({ at: num(at), text, id, kind }); };
  const days = {};
  for (const c of OB.calls()) {
    if (c.at < from) break;
    const k = K.ymd(new Date(c.at)) + c.by; (days[k] = days[k] || { at: c.at, by: c.by, a: [] }).a.push(c);
    if (c.o === 'booked') add(c.at, `${who(c.by)} booked a meeting with ${c.l.name}`, c.l.id, 'lead');
  }
  for (const [how, words] of [['email', 'by email'], ['text', 'by text'], ['group', 'on Facebook']]) for (const { l, b } of K.reach?.bookedOn(how, from) || []) add(b.at, `${who(b.by)} booked a meeting with ${l.name} ${words}`, l.id, 'lead');
  for (const l of Object.values(S.leadDocs)) if (l.booked && !l.gone) add(l.booked.made, `${l.askFor ? `${l.askFor} from ` : ''}${l.name} booked a call on your page`, l.id, 'lead');
  for (const d of Object.values(days)) { const t = OB.tally(d.a); add(d.at, `${who(d.by)} made ${plural(t.calls, 'call')}${t.answered ? `, ${t.answered} answered` : ''}`); }
  for (const e of mrrEvents()) { const d = num(e.delta); add(e.at, d > 0 ? `${e.name}: +${money(d)} a month. MRR is ${money(num(e.mrr))}` : `${e.name}: −${money(-d)} a month. MRR is ${money(num(e.mrr))}`, S.clients[e.clientId] ? e.clientId : '', 'client'); }
  for (const c of clients()) {
    if (c.trialEnds && !(c.start > K.today())) add(!c.start || c.start === K.ymd(new Date(num(c.createdAt) || 0)) ? c.createdAt : Math.min(Date.now(), +new Date(c.start + 'T12:00:00')), `${c.name} started a free trial, ending ${fmtDate(c.trialEnds)}`, c.id, 'client');
    for (const g of c.ads?.got || []) add(g.at, `${c.name}'s ads: ${came(g)}`, c.id, 'client');
    for (const r of K.care?.sent(c) || []) add(r.at, `${who(r.by)} sent ${c.name} their ${r.kind === 'trial' ? 'trial results' : 'weekly report'}`, c.id, 'client');
  }
  for (const t of Object.values(S.tickets)) { const n = S.clients[t.clientId]?.name || 'A client'; if (/^Email: /.test(t.title || '')) continue; add(t.createdAt, `${n} asked for: ${t.title}`, t.clientId, 'client'); if (t.status === 'Done') add(t.updatedAt, `Done for ${n}: ${t.title}`, t.clientId, 'client'); }
  for (const p of Object.values(S.stock)) add(p.at, `${plural((p.leads || []).length, 'new lead')} came in (${p.label})`);
  for (const p of Object.values(S.prep)) {
    if ((p.leads || []).length) add(p.at, `${plural(p.leads.length, 'lead')} researched and ready to call`);
    if ((p.owners || []).length) add(p.at, `${plural(p.owners.length, 'owner')} lined up on Facebook`);
  }
  const mail = {};
  for (const s of Object.values(S.sends)) { const k = K.ymd(new Date(num(s.at) || 0)) + s.by + s.mode + (s.auto ? 'a' : ''); (mail[k] = mail[k] || { at: s.at, by: s.auto ? S.settings.jvName || 'Jarvis' : who(s.by), n: 0, d: s.mode === 'draft' }).n++; mail[k].at = Math.max(mail[k].at, s.at); }
  for (const x of Object.values(mail)) add(x.at, `${x.by} ${x.d ? 'drafted' : 'sent'} ${plural(x.n, 'cold email')}`);
  for (const [a, say] of [[messaged(), n => `You messaged ${plural(n, 'owner')} on Facebook`], [texted(), n => `You texted ${plural(n, 'owner')}`]]) {
    const on = {}; for (const at of a) { const x = on[K.ymd(new Date(at))] = on[K.ymd(new Date(at))] || { at, n: 0 }; x.at = Math.max(x.at, at); x.n++; }
    for (const x of Object.values(on)) add(x.at, say(x.n));
  }
  return out.sort((a, b) => b.at - a.at).slice(0, max);
}

/* ---------- charts, drawn at the size of their box ---------- */
let tipEl = null;
function tip(x, y, value, label) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.setAttribute('role', 'status'); document.body.append(tipEl); }
  if (value == null) { tipEl.hidden = true; return; }
  tipEl.textContent = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = value; s.textContent = label; tipEl.append(b, s); tipEl.hidden = false;
  const r = tipEl.getBoundingClientRect(); tipEl.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; tipEl.style.top = Math.max(8, y - r.height - 12) + 'px';
}
const txt = (x, y, t, a = 'middle', cls = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" class="${cls}">${esc(t)}</text>`;
function ticks(top) { const raw = top / 4, p = 10 ** Math.floor(Math.log10(raw || 1)), step = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw && k % 1 === 0) || Math.max(1, Math.ceil(raw)); const a = []; for (let v = 0; v <= top; v += step) a.push(v); return a; }
K.chart = { tip, txt, ticks };
function mrrChart(el) {
  const ev = mrrEvents(); if (!ev.length) return;
  const now = Date.now(), goal = V.goal(), top = Math.max(goal, ...ev.map(e => num(e.mrr) || 0)) * 1.06;
  const W = el.clientWidth, H = 230, L = Math.max(50, Math.ceil(8 + 7.6 * Math.max(...ticks(top).map(v => money(v).length)))), R = 16, T = 24, B = 26; // room for the longest amount
  const t0 = Math.min(ev[0].at - 2 * DAY, now - 14 * DAY);
  const x = t => L + (t - t0) / (now - t0) * (W - L - R), y = v => T + (1 - v / top) * (H - T - B);
  const pts = [{ at: t0, v: Math.max(0, (num(ev[0].mrr) || 0) - (num(ev[0].delta) || 0)) }, ...ev.map(e => ({ at: e.at, v: num(e.mrr) || 0 }))], end = pts[pts.length - 1];
  let d = `M${x(t0).toFixed(1)} ${y(pts[0].v).toFixed(1)}`; for (const p of pts.slice(1)) d += `H${x(p.at).toFixed(1)}V${y(p.v).toFixed(1)}`; d += `H${x(now).toFixed(1)}`;
  const n = W < 420 ? 2 : 4, dates = Array.from({ length: n + 1 }, (_, i) => t0 + (now - t0) * i / n), close = Math.abs(y(end.v) - y(goal)) < 22;
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="MRR over time, now ${esc(money(end.v))} against a goal of ${esc(money(goal))}">
    ${ticks(top).map(v => `<line class="gridl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>${txt(L - 8, y(v) + 4, money(v), 'end')}`).join('')}
    <line class="refl" x1="${L}" x2="${W - R}" y1="${y(goal)}" y2="${y(goal)}"/>${close ? txt(L + 4, y(goal) - 7, `Goal ${money(goal)}`, 'start', 'strong') : txt(W - R, y(goal) - 7, `Goal ${money(goal)}`, 'end', 'strong')}
    ${dates.map((t, i) => txt(x(t), H - 6, i === n ? 'Today' : fmtDate(t), i === 0 ? 'start' : i === n ? 'end' : 'middle')).join('')}
    <path class="wash" d="${d}V${y(0)}H${x(t0)}Z"/><path class="line" d="${d}"/>
    <line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}" hidden/>
    <circle class="dot" cx="${x(now)}" cy="${y(end.v)}" r="5"/>${txt(x(now), y(end.v) - 12, money(end.v), 'end', 'strong')}</svg>`;
  const svg = el.firstElementChild, cross = svg.querySelector('.cross');
  const at = t => { const p = [...pts].reverse().find(q => q.at <= t) || pts[0], r = svg.getBoundingClientRect(); cross.setAttribute('x1', x(t)); cross.setAttribute('x2', x(t)); cross.removeAttribute('hidden'); tip(r.left + x(t), r.top + y(p.v), `${money(p.v)} a month`, fmtDate(t)); };
  const off = () => { cross.setAttribute('hidden', ''); tip(0, 0, null); };
  svg.addEventListener('pointermove', e => { const px = e.clientX - svg.getBoundingClientRect().left; at(Math.max(t0, Math.min(now, t0 + (px - L) / (W - L - R) * (now - t0)))); });
  svg.addEventListener('pointerleave', off); svg.addEventListener('focus', () => at(now)); svg.addEventListener('blur', off);
}
/* the last 10 weekdays, plus any weekend day someone worked */
function callDays() {
  const by = {}; for (const c of OB.calls()) { const d = K.ymd(new Date(c.at)); by[d] = (by[d] || 0) + 1; }
  const out = []; let i = 0, wd = 0;
  while (wd < 10 && i < 21) { const day = K.addDays(-i), dow = new Date(day + 'T12:00:00').getDay(), n = by[day] || 0; if (dow % 6) wd++; if (dow % 6 || n) out.push({ day, n }); i++; }
  return out.reverse();
}
function callChart(el) {
  const a = callDays(), goal = V.target(), W = el.clientWidth, H = 230, L = 34, R = 8, T = 24, B = 40;
  const top = Math.max(goal, ...a.map(d => d.n)) * 1.08, slot = (W - L - R) / a.length, bw = Math.min(24, slot * 0.62), y = v => T + (1 - v / top) * (H - T - B), best = a.reduce((m, d, i) => d.n && d.n >= (a[m]?.n || 0) ? i : m, -1);
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Calls logged per day">
    ${ticks(top).map(v => `<line class="gridl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>${txt(L - 6, y(v) + 4, String(v), 'end')}`).join('')}
    ${a.map((d, i) => {
      const cx = L + slot * (i + 0.5), h = y(0) - y(d.n), r = Math.min(4, h), x0 = cx - bw / 2, now = d.day === today(), dt = new Date(d.day + 'T12:00:00');
      return `<g class="col${now ? ' on' : ''}" tabindex="0" role="img" data-i="${i}" aria-label="${esc(`${dt.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}: ${plural(d.n, 'call')}`)}"><rect x="${cx - slot / 2}" y="${T}" width="${slot}" height="${H - T}" fill="transparent"/>
        ${d.n ? `<path d="M${x0} ${y(0)}V${y(d.n) + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z"/>` : ''}
        ${d.n && (now || i === best) ? txt(cx, y(d.n) - 6, String(d.n), 'middle', 'strong') : ''}${txt(cx, H - 22, now && slot > 34 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: slot < 30 ? 'narrow' : 'short' }), 'middle', now ? 'strong' : '')}${txt(cx, H - 7, String(dt.getDate()))}</g>`;
    }).join('')}
    <line class="refl" x1="${L}" x2="${W - R}" y1="${y(goal)}" y2="${y(goal)}"/>${txt(L + 4, y(goal) - 7, `Goal ${goal}`, 'start', 'strong')}</svg>`;
  for (const g of el.querySelectorAll('.col')) {
    const d = a[+g.dataset.i], show = () => { const r = g.getBoundingClientRect(), b = el.getBoundingClientRect(); tip(r.left + r.width / 2, b.top + y(d.n), plural(d.n, 'call'), fmtDate(d.day)); };
    g.addEventListener('pointerenter', show); g.addEventListener('focus', show); g.addEventListener('pointerleave', () => tip(0, 0, null)); g.addEventListener('blur', () => tip(0, 0, null));
  }
}
function draw() { const a = $('#dbmrr'), b = $('#dbcalls'); tip(0, 0, null); if (a) mrrChart(a); if (b) callChart(b); }

/* ---------- screen ---------- */
const dayName = at => { const d = K.ymd(new Date(at)); return d === today() ? 'Today' : d === K.addDays(-1) ? 'Yesterday' : new Date(at).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }); };
const clock = at => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function feed(up) {
  const days = []; for (const u of up) { const d = dayName(u.at); if (days[days.length - 1]?.d !== d) days.push({ d, a: [] }); days[days.length - 1].a.push(u); }
  return days.map(({ d, a }) => `<h4 class="fday">${esc(d)}</h4><ul class="feed">${a.map(u => `<li><span>${u.id ? `<button class="linkbtn" data-act="${u.kind === 'client' ? 'openClient' : 'openLead'}" data-id="${esc(u.id)}">${esc(u.text)}</button>` : esc(u.text)}</span><time class="mute small">${esc(clock(u.at))}</time></li>`).join('')}</ul>`).join('');
}
const tile = (label, value, note, href) => `<a class="card tile" href="${href}"><span class="tlab">${esc(label)}</span><span class="tval">${esc(value)}</span><span class="tnote">${note}</span></a>`;
const names = a => a.length > 2 ? `${esc(a[0])}, ${esc(a[1])} and ${a.length - 2} more` : a.map(esc).join(' and ');
/* every client we owe ads to: is something running, and what did it bring in this week */
function adsCard() {
  const A = K.ads, a = A?.clients() || []; if (!a.length) return '';
  const row = c => {
    const r = c.ads?.res?.d7, got = r ? r.leads + r.calls : 0, cur = c.ads?.cur, now = (c.ads?.got || []).filter(g => K.ymd(new Date(g.at)) === today()).reduce((a, g) => ({ leads: a.leads + g.leads, calls: a.calls + g.calls }), { leads: 0, calls: 0 });
    const note = r?.spend ? `${A.cash(r.spend, cur)} spent in 7 days, ${plural(r.leads, 'lead')}, ${plural(r.calls, 'call')}` : c.ads?.at ? 'Nothing spent in the last 7 days' : '';
    return `<div class="dbrow"><div><button class="linkbtn" data-act="openClient" data-id="${esc(c.id)}">${esc(c.name)}</button><p class="small mute">${esc(A.line(c).replace(/^Ads: ./, t => t.slice(5).toUpperCase()))}</p>${note ? `<p class="small mute">${esc(note)}</p>` : ''}${came(now) ? `<p class="small"><b>Today: ${esc(came(now))}</b></p>` : ''}</div>${got ? `<div class="dbeach"><b>${esc(A.cash(r.spend / got, cur))}</b><span class="small mute">a lead or call</span></div>` : ''}</div>`;
  };
  return `<section class="card dbo9"><div class="spread"><h3 style="margin:0">Client ads</h3>${a.some(c => c.ad) ? `<button class="sm" data-act="adAll" ${Object.values(S.adsui || {}).some(u => u.busy) ? 'disabled' : ''}>Check them all</button>` : ''}</div>${a.map(row).join('')}</section>`;
}
function vDashboard() {
  if (K.cap.db && !(S.loaded.clients && S.loaded.events && S.loaded.leads)) return '<h1>Your numbers</h1><div class="empty" style="margin-top:16px"><h3><span class="spin"></span> Loading your numbers…</h3></div>';
  const n = numbers(), pct = Math.min(100, n.goal ? n.mrr / n.goal * 100 : 0), next = n.trials[0];
  const coming = K.sum(n.trials, t => num(t.c.price) || 0), ev = mrrEvents(), rate = n.week.calls ? Math.round(n.week.answered / n.week.calls * 100) : 0;
  const fun = [['DMs sent', n.fbMsgs], ['Texts sent', n.texts], ['Calls made', n.week.calls], ['Calls answered', n.week.answered], ...(n.sent ? [['Emails sent', n.sent]] : []), ['Meetings booked', n.met], ...(n.page.length ? [['Booked on your page', n.page.length]] : []), ['Trials started', n.started], ['Started paying', n.paid]], fmax = Math.max(1, ...fun.map(f => f[1]));
  const need = [...V.alerts().filter(a => a.tone !== 'info' || a.act !== 'openClient'), ...V.myTasks().filter(t => t.due <= today()).slice(0, 4).map(t => ({ tone: t.due < today() ? 'bad' : 'info', text: `${t.text}${t.time ? `, ${V.clock12(t.time)}` : ''}${t.due < today() ? ' (overdue)' : ''}`, act: 'jvGo', v: 'jarvis', label: 'Open' }))];
  const up = updates(), pipe = K.GROUPS.map(g => ({ l: g.label, n: K.leads().filter(l => g.st.includes(l.status || 'Not called')).length, hot: g.key === 'won' })), pmax = Math.max(1, ...pipe.map(p => p.n));
  const bars = (rows, max) => `<div class="hbars">${rows.map(r => `<div><span>${esc(r[0])}</span><span class="trk"><i style="width:${(r[1] / max * 100).toFixed(1)}%"${r[1] ? '' : ' hidden'}></i></span><b>${r[1].toLocaleString('en-US')}</b></div>`).join('')}</div>`;
  return `<h1 class="dbh1">Your numbers</h1>
  <section class="dbtop">
    <div class="card dbmrr"><p class="tlab">MRR, monthly recurring revenue</p><p class="dbbig">${esc(money(n.mrr))}</p>
      <p class="dbgain">${n.gain > 0 ? `<b class="pos">+${esc(money(n.gain))}</b> in the last 7 days` : n.gain < 0 ? `<b class="neg">−${esc(money(-n.gain))}</b> in the last 7 days` : 'No change in the last 7 days'}</p>
      <div class="meter" role="img" aria-label="${Math.round(pct)}% of the goal"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p class="mute small" style="margin-bottom:0">${n.need ? `${Math.round(pct)}% of ${esc(money(n.goal))}. ${esc(plural(n.need, 'more client'))} to go.` : `Goal of ${esc(money(n.goal))} reached. Raise it in <a href="#setup">Settings</a>.`}</p></div>
    <div class="dbtiles">
      ${tile('ARR, a year at this rate', money(n.arr), n.arr ? '12 × MRR' : 'Starts with your first paying client', '#revenue')}
      ${tile('Clients this week', n.fresh.length, n.fresh.length ? names(n.fresh.map(c => c.name)) : 'None in the last 7 days', '#clients')}
      ${tile('Paying clients', n.paying.length, n.need ? `${n.paying.length + n.need} gets you to ${esc(money(n.goal))}` : 'Goal reached', '#clients')}
      ${tile('Free trials', n.trials.length, next ? `${next.c.trialEnds ? `Next one ends ${esc(fmtDate(next.c.trialEnds))}` : K.ads?.waits(next.c) ? `Starts when their ads go on${K.ads.day(next.c) ? `, planned for ${esc(K.ads.day(next.c))}` : ''}` : 'Add an end date'}` : 'None running', '#clients')}
    </div>
  </section>
  <div class="dbcols"><div>
    <section class="card dbo3"><h3>MRR over time</h3>${ev.length ? `<div class="chart" id="dbmrr"></div><details class="plain"><summary>See the numbers</summary><table class="obrates"><thead><tr><th scope="col">When</th><th scope="col">What</th><th scope="col">Change</th><th scope="col">MRR</th></tr></thead><tbody>${[...ev].reverse().slice(0, 40).map(e => `<tr><td>${esc(fmtDate(e.at))}</td><td>${esc(e.name)}</td><td>${num(e.delta) > 0 ? '+' : '−'}${esc(money(Math.abs(num(e.delta))))}</td><td>${esc(money(num(e.mrr)))}</td></tr>`).join('')}</tbody></table></details>` : `<div class="empty">Your line starts here the day a client pays. Mark a client Active and it draws itself.</div>`}</section>
    <section class="card dbo4"><h3>Calls per day</h3><div class="chart" id="dbcalls"></div></section>
    <section class="card dbo7"><h3>Latest updates</h3>${up.length ? feed(up) : '<p class="mute" style="margin:0">Calls, bookings, new clients and revenue changes show up here as they happen.</p>'}</section>
  </div><div>
    <section class="card dbo1"><h3>Needs you</h3>${need.length ? need.slice(0, 7).map(a => `<div class="dbneed ${a.tone}"><i aria-hidden="true"></i><span>${esc(a.text)}</span><button class="sm" data-act="${a.act}" data-id="${esc(a.id || '')}" data-v="${esc(a.v || '')}">${esc(a.label)}</button></div>`).join('') : '<p class="mute" style="margin:0">Nothing is waiting on you.</p>'}</section>
    <section class="card dbo2"><h3>Money on the way</h3>${n.trials.length ? `${n.trials.map(({ c, left }) => `<div class="dbrow"><div><button class="linkbtn" data-act="openClient" data-id="${esc(c.id)}">${esc(c.name)}</button><p class="small mute">${left == null ? K.ads?.waits(c) ? `Trial starts when their ads go on${K.ads.day(c) ? `, planned for ${esc(K.ads.day(c))}` : ''}` : 'No end date on the trial. Set one.' : left < 0 ? `Trial ended ${plural(-left, 'day')} ago. ${esc(K.deb?.hold(c) || 'Charge them or have the talk.')}` : left === 0 ? `Trial ends today. ${esc(K.deb?.hold(c) || 'Send the payment link.')}` : `Trial ends ${esc(fmtDate(c.trialEnds))}, ${plural(left, 'day')} left`}${c.stripe ? '' : ' · <b>no payment link saved</b>'}</p></div><b>+${esc(money(num(c.price)))}</b></div>`).join('')}<p style="margin-bottom:0">${n.trials.length > 1 ? 'If they all stay' : 'If they stay'}, MRR goes to <b>${esc(money(n.mrr + coming))}</b> and ARR to <b>${esc(money((n.mrr + coming) * 12))}</b>.</p>` : `<div class="empty">No free trials running. ${clients().length ? 'The next one comes out of the next meeting you book.' : 'If you have one going, add them under <a href="#clients">Clients</a>, so the countdown shows here.'}</div>`}</section>
    ${K.g?.dashCard() || ''}
    ${adsCard()}
    <section class="card dbo5"><h3>Last 7 days</h3>${bars(fun, fmax)}<p class="small mute" style="margin-bottom:0">${n.week.calls ? `${rate}% of calls got answered.${n.week.booked ? ` One meeting per ${Math.round(n.week.calls / n.week.booked)} calls.` : ' No meeting from a call yet.'}` : 'No calls logged in the last 7 days. Write to owners under <a href="#groups">DMs</a>, then <a href="#outbound">call</a> the ones who stay quiet.'}</p>${n.page.length ? `<p class="small mute" style="margin-bottom:0">Page bookings came from: ${esc(n.from.slice(0, 5).join(', '))}.</p>` : ''}</section>
    <section class="card dbo6"><h3>What each one brings</h3><table class="obrates"><thead><tr><th scope="col"><span class="sr">Kind</span></th><th scope="col">Today</th><th scope="col">7 days</th><th scope="col">Answered</th><th scope="col">Booked</th></tr></thead><tbody>${n.by.map(p => `<tr><th scope="row"><a href="#${p.v}">${esc(p.n)}</a></th><td>${p.today}${p.of ? ` of ${p.of}` : ''}</td><td>${p.week}</td><td>${p.answered}</td><td>${p.booked}</td></tr>`).join('')}</tbody></table></section>
    <section class="card dbo8"><h3>Pipeline</h3>${bars(pipe.map(p => [p.l, p.n]), pmax)}</section>
  </div></div>`;
}
K.views.dashboard = vDashboard;
K.after.push(v => { if (v === 'dashboard') draw(); else if (tipEl) tipEl.hidden = true; });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (S.view === 'dashboard') draw(); }, 150); });
});
