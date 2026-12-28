/* KBP HQ, the sections: every agent on one page, projects, automations, insights, memory, files and settings, and the
   work print and numbers at the head of each agent's workspace. The other screens keep their own files.
   A module for app.js, loaded after center.js. Everything here is counted from what's saved. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function sections(K) {
'use strict';
const { S, LIB, $, $$, esc, num, money, plural, today, sum, fmtDate, toast } = K, FL = K.floor, C = K.center, { ic, lamp, put } = K.os, DAY = 864e5;
const count = n => Math.round(n).toLocaleString('en-US'), J = K.jv, nm = () => FL.by('jarvis').name, day0 = () => new Date().setHours(0, 0, 0, 0);
const leadsOf = d => (Array.isArray(d.leads) ? d.leads : []).length, btn = (act, t, o = {}, cls = 'sm') => `<button type="button" class="${cls}" data-act="${act}" ${Object.entries(o).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${esc(t)}</button>`, link = (h, t, cls = 'btn sm') => `<a class="${cls}" href="#${h}">${esc(t)}</a>`;

/* ---------- an agent's print: when in the day their work gets done, over the last two weeks, noon on top ---------- */
const pt = (r, h) => { const a = (h - 12) / 12 * Math.PI; return `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`; };
function print(id, log = FL.lately(id)) {
  const h = Array(24).fill(0); for (const x of log) h[new Date(x.at).getHours()]++; const top = Math.max(1, ...h);
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pb" cx="50" cy="50" r="45"/>${h.map((n, i) => n ? `<path class="ps" d="M${pt(45, i + .08)}A45 45 0 0 1 ${pt(45, i + .92)}" opacity="${(.4 + .6 * n / top).toFixed(2)}"/>` : '').join('')}<use class="pg" href="#i-${id}" x="32" y="32" width="36" height="36"/></svg>`;
}
/* what each one is measured by. Every number is counted from the saved records, and one that can't be counted is left out */
const week = a => a.filter(x => num(x.at) > Date.now() - 7 * DAY), sends = () => Object.values(S.sends).filter(x => x.mode === 'send'), docsOf = (a, k) => Object.values(S.desk).filter(c => c.a === a && (!k || c.kind === k));
const NUMS = {
  skye: () => [['On your list', count(K.leads().length)], ['New this week', count(sum(week(Object.values(S.stock)), leadsOf))]],
  reese: () => { const p = K.leads().filter(l => l.prep), m = p.filter(l => K.emailOk(l.email)).length; return [['Looked up', count(p.length)], ['Email found', p.length ? `${Math.round(m / p.length * 100)}%` : '–']]; },
  wren: () => [['Written, not sent', count(K.reach.waiting().length)], ['Still to write', count(K.desks.toWrite().length)]],
  milo: () => { const s = K.desks.boxSteps(); return [['Setup', `${s.filter(x => x.ok).length} of ${s.length}`, 'steps'], ['Limit today', count(K.mailer.numbers().limit_today || 0), 'emails']]; },
  hunter: () => [['Ready to message', count(K.groups.ready().length)], ['Messaged', count(K.groups.people().filter(l => l.fbg?.sent).length)]],
  blake: () => { const n = K.mailer.numbers(); return [['Emails today', `${n.sent_today || 0} of ${n.limit_today || 0}`], ['Sent so far', count(sends().length)]]; },
  faye: () => [['Due now', count(K.desks.dueNow().length)], ['Waiting on them', count(K.groups.onThem().length + K.texts.onThem().length)]],
  ada: () => { const c = K.ads.clients(); return [['Ad accounts', count(c.filter(x => x.ad).length)], ['Spend a day', money(sum(c, K.ads.perDay))]]; },
  cleo: () => [['Ad plans made', count(Object.values(S.leadDocs).filter(l => !l.gone && K.planOf(l)).length)], ['Still need ads', count(K.desks.noAds().length)]],
  eddie: () => [['Ads finished', count(FL.lately('eddie').length)]],
  brooke: () => [['Meetings ahead', count(K.desks.meetings().filter(l => l.nextAt).length)], ['Need a time', count(K.desks.noTime().length)]],
  cole: () => { const t = K.out.tally(K.out.calls()); return [['Calls today', `${J.callsOn(today())} of ${J.target()}`], ['Pick up', t.calls ? `${Math.round(t.answered / t.calls * 100)}%` : '–', t.calls ? `of ${count(t.calls)}` : '']]; },
  sunny: () => [['Open requests', count(Object.values(S.tickets).filter(t => t.status !== 'Done').length)], ['Reports sent', count(sum(Object.values(S.clients), c => (c.reports || []).filter(r => r.how !== 'skip').length))]],
  mia: () => [['Posts made', count(sum(docsOf('mia', 'posts'), c => (c.posts || []).length))]],
  deborah: () => [['Paying clients', count(Object.values(S.clients).filter(c => c.status === 'Active').length)], ['A month', money(K.jv.mrr())]]
};
function nums(id) {
  const log = FL.lately(id), n = log.filter(x => x.at >= day0()).length; let more = []; try { more = NUMS[id]?.() || []; } catch (e) { console.error(e); }
  return [...more, ['Jobs today', count(n)], ['Last 14 days', count(log.length)], ['Last active', log[0] ? FL.when(log[0].at) : 'Not yet']];
}
K.team = { print, nums };

/* ---------- AI Agents ---------- */
function vAgents() {
  const { all, st } = FL.look(), log = FL.lately(), d0 = day0(), T = Object.values(st), n = s => T.filter(x => x.s === s).length, jt = all.length ? `${plural(all.length, 'thing')} waiting for you across the team.` : J.nextMove();
  const bits = [n('work') && `${n('work')} working now`, n('need') && `${n('need')} waiting for you`, n('off') && `${n('off')} switched off`].filter(Boolean);
  const cell = a => {
    const s = a.id === 'jarvis' ? { s: all.length ? 'need' : 'idle', t: jt } : st[a.id], mine = log.filter(x => x.a === a.id), t = mine.filter(x => x.at >= d0).length, q = K.os.QUICK[a.id], run = FL.F.run[a.id];
    return `<li class="ag lit" id="dk_${a.id}" data-s="${s.s}" style="--c:${a.c}"><a class="aga" href="#${a.id}"><span class="print">${print(a.id, mine)}</span><span class="agn"><b>${esc(a.name)}</b><small>${esc(a.job)}${a.room ? `, ${esc(FL.ROOMS.find(r => r.id === a.room).name.toLowerCase())}` : ''}</small></span></a>
      <p class="agt">${lamp(s.s)}<span>${esc(s.t)}</span></p>
      <div class="agm"><span title="Jobs done in the last two weeks">${C.columns(C.byDay(mine.map(x => [x.at, 1])), 92, 22)}</span><span><b class="num">${t}</b> today</span><span><b class="num">${mine.length}</b> in 14 days</span></div>
      <div class="agb">${link(a.id, 'Open')}${q ? `<button type="button" class="sm" data-act="osRun" data-id="${a.id}" ${run ? 'disabled' : ''}>${run ? '<span class="spin"></span> Working' : esc(q[0])}</button>` : a.id === 'jarvis' ? btn('jvBrief', 'Brief me', { go: 1 }) : ''}</div></li>`;
  };
  return `<header class="hd"><h1>${plural(FL.TEAM.length + 1, 'agent')}${bits.length ? `, ${bits.join(', ')}` : ', all standing by'}</h1><p class="mute">The ring shows the hours each one gets work done, with noon on top. Open one to see their work, talk to them or change how they do it.</p></header><ul class="roster">${[FL.by('jarvis'), ...FL.TEAM].map(cell).join('')}</ul>`;
}

/* ---------- Projects ---------- */
const stage = l => K.groupOf(l.status || 'Not called').key, late = d => d && d < today();
const steps = (done, n) => `<span class="stp" role="img" aria-label="${done} of ${n} steps done">${Array.from({ length: n }, (_, i) => `<i${i < done ? ' class="on"' : ''}></i>`).join('')}</span>`;
function todos() {
  const open = J.myTasks(), done = Object.values(S.tasks).filter(t => t.done && t.doneAt && K.ymd(new Date(t.doneAt)) === today()).sort((a, b) => b.doneAt - a.doneAt).slice(0, 4);
  return `${open.length + done.length ? `<ul class="td">${[...open, ...done].map(t => `<li class="${t.done ? 'done' : ''}"><label class="check"><input type="checkbox" data-jtask="${esc(t.id)}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span></label><time class="${!t.done && late(t.due) ? 'late' : ''}">${t.due === today() ? 'Today' : esc(fmtDate(t.due))}${t.time ? `, ${esc(J.clock12(t.time))}` : ''}</time></li>`).join('')}</ul>` : '<p class="mute">No to-dos.</p>'}`;
}
function vProjects() {
  const all = K.leads(), cs = Object.values(S.clients).filter(c => c.status !== 'Cancelled').sort((a, b) => K.CLIENT_ST.indexOf(a.status) - K.CLIENT_ST.indexOf(b.status)), deals = all.filter(l => ['talking', 'trial'].includes(stage(l))).sort((a, b) => String(a.next || '9').localeCompare(String(b.next || '9'))), g = K.GROUPS.map(x => ({ ...x, n: all.filter(l => x.st.includes(l.status || 'Not called')).length }));
  const client = c => {
    const p = K.launch.before(c) || c.status === 'Trial' ? K.launch.progress(c) : null, t = Object.values(S.tickets).filter(x => x.clientId === c.id && x.status !== 'Done').length, live = K.ads.perDay(c), days = c.goLive ? Math.round((new Date(c.goLive + 'T12:00') - new Date(today() + 'T12:00')) / DAY) : null;
    return `<article class="pj lit"><header><h3><button class="linkbtn" data-act="openClient" data-id="${esc(c.id)}">${esc(c.name)}</button></h3><span class="pill">${esc(c.status)}</span><span class="mute">${esc([c.trade, c.town].filter(Boolean).join(', '))}</span></header>
      ${p && p.done < p.n ? `<div class="pjs">${steps(p.done, p.n)}<b class="num">${p.done} of ${p.n}</b></div><p><span class="mute">Next step:</span> ${esc(p.next)}</p>` : ''}
      <dl class="kv"><div><dt>Price</dt><dd>${money(num(c.price) || 0)} a month</dd></div><div><dt>Ads</dt><dd>${live ? `${money(live)} a day` : c.goLive ? `${esc(fmtDate(c.goLive))}${days > 0 ? `, in ${plural(days, 'day')}` : ''}` : 'Not on yet'}</dd></div><div><dt>Ad account</dt><dd>${c.ad ? esc(c.ad.name || 'Linked') : 'Not linked'}</dd></div><div><dt>Open requests</dt><dd>${t || 'None'}</dd></div></dl>
      <footer>${btn('openClient', 'Open', { id: c.id })}${link('ada', 'Set up their ads')}</footer></article>`;
  };
  const deal = l => `<tr class="click" data-act="openLead" data-id="${esc(l.id)}"><td><button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button><small>${esc([l.trade, l.town].filter(Boolean).join(', '))}</small></td><td>${K.stPill(l.status)}</td><td class="${late(l.next) ? 'late' : ''}">${l.next ? `${l.next === today() ? 'Today' : esc(fmtDate(l.next))}${l.nextAt ? `, ${esc(J.clock12(l.nextAt))}` : ''}${late(l.next) ? '<small>Overdue</small>' : ''}` : 'No date'}</td><td>${K.planOf(l) ? 'Made' : `<a href="#cleo">Have Cleo make it</a>`}</td></tr>`;
  const worth = deals.length * (num(S.settings.price) || 0);
  return `<header class="hd"><h1>${plural(cs.length, 'client')}${deals.length ? `, ${plural(deals.length, 'deal')} in motion` : ''}</h1>${worth ? `<p class="mute">If every open deal says yes, that adds ${money(worth)} a month.</p>` : ''}</header>
  <div class="two"><div class="col1">
    <section><div class="spread"><h2>Clients</h2>${btn('newClient', 'Add client')}</div>${cs.length ? `<div class="pjs1">${cs.map(client).join('')}</div>` : '<div class="empty"><h3>No clients yet</h3><p>When a lead says yes, open it and press “Make client”.</p></div>'}</section>
    <section><div class="spread"><h2>Deals in motion</h2>${link('leads', 'All leads')}</div>${deals.length ? `<div data-scroll class="scroll"><table class="stack dl"><thead><tr><th>Business</th><th>Stage</th><th>Next step on</th><th>Ad plan</th></tr></thead><tbody>${deals.slice(0, 12).map(deal).join('')}</tbody></table></div>` : '<div class="empty"><h3>Nobody is close yet</h3><p>Leads land here when they answer or agree to a call.</p></div>'}</section>
    <section><h2>Pipeline</h2><ol class="pipe">${g.map(x => `<li${x.n ? '' : ' class="nil"'}><b class="num">${count(x.n)}</b><span>${esc(x.label)}</span></li>`).join('')}</ol></section></div>
  <aside class="col2"><section class="card"><h2>To-dos</h2><div id="pjtodo">${todos()}</div>
    <form id="taskform" class="taskadd"><label class="sr" for="tk_text">New to-do</label><input id="tk_text" placeholder="New to-do" autocomplete="off"><label class="sr" for="tk_due">Day</label><input id="tk_due" type="date" value="${today()}"><label class="sr" for="tk_time">Time, optional</label><input id="tk_time" type="time"><button class="sm" type="submit">Add</button></form></section></aside></div>`;
}
K.data.push(c => { if (c === 'tasks' && S.view === 'projects') put($('#pjtodo'), todos()); });

/* ---------- Automations ---------- */
const pc = t => { const d = new Date(t); return ((d.getHours() * 60 + d.getMinutes()) / 14.4).toFixed(2) + '%'; };
const hmAt = v => { const m = /^(\d\d):(\d\d)$/.exec(v || ''); return m ? new Date().setHours(+m[1], +m[2], 0, 0) : null; };
function vAuto() {
  const now = Date.now(), d = new Date(), wk = d.getDay() % 6 !== 0, p = J.prof(), m = K.mailer.numbers(), st = FL.look().st, mail = K.g?.mailOn(), cal = K.g?.on();
  const dots = a => a.map(t => `<i class="tm${t <= now ? ' past' : ''}" style="left:${pc(t)}" title="${esc(K.os.clock(t))}"></i>`).join(''), lane = (t, inner) => `<div class="ln"><span>${esc(t)}</span><div class="lt">${inner}</div></div>`;
  const lanes = [...S.auto.map(a => lane(a.name, dots(C.runsOn(a, d)))), lane('Check-ins', wk ? dots([hmAt(p.ci1), hmAt(p.ci2)].filter(Boolean)) : ''), lane('Cold email', m.on && wk ? `<i class="sp" style="left:${pc(d.setHours(9, 0))};right:calc(100% - ${pc(new Date().setHours(16, 30))})"></i>` : ''), lane('Agents\' own jobs', dots(FL.lately().filter(x => x.at >= day0()).map(x => x.at)))];
  const row = (s, t, sub, right = '') => `<li>${lamp(s)}<div><b>${t}</b><p>${sub}</p></div>${right}</li>`;
  const sched = S.auto.map(a => { const t = C.nextAt(a), l = C.lastOf(a.k); return row(t ? 'ok' : 'off', esc(a.name), `${esc(a.what || '')}${l ? ` Last time it ${esc(l.t)}, ${esc(FL.dayWord(K.ymd(new Date(l.at))))}.` : ''}`, `<span class="rt">${t ? `Next<b>${esc(C.word(t))}</b>` : 'Paused'}</span>`); });
  const open = [
    row(m.on ? S.mailer?.pause ? 'warn' : 'work' : 'off', 'Cold email', m.on ? `${esc(m.status || '')} ${m.sent_today} of ${m.limit_today} sent today.` : esc(K.mailer.status() || 'Off.'), m.on ? btn('maOff', 'Stop') : link('blake', 'Set up')),
    row(mail ? 'ok' : 'off', 'Reply check', mail ? `Looks for answers from leads and clients every 30 minutes.${S.inbox.checked ? ` Last look at ${esc(K.os.clock(S.inbox.checked))}.` : ''}` : 'Needs Gmail. It looks for answers from leads and clients every 30 minutes.', mail ? btn('checkReplies', 'Check now') : link('setup', 'Connect')),
    row(cal ? 'ok' : 'off', 'Calendar', cal ? 'Reads your meetings and saves the calls people book on your page.' : 'Needs Google Calendar. It reads your meetings and saves the calls people book.', cal ? btn('calNow', 'Check now') : link('setup', 'Connect')),
    row(p.ci1 || p.ci2 ? 'ok' : 'off', 'Check-ins', `${esc(nm())} tells you where the day stands${p.ci1 || p.ci2 ? ` at ${[p.ci1, p.ci2].filter(Boolean).map(J.clock12).join(' and ')} on weekdays` : ''}.`, btn('osCat', 'Change', { v: 'notify' }))];
  const own = FL.TEAM.filter(a => FL.SWITCH.has(a.id)).map(a => row(st[a.id].s, `<a href="#${a.id}">${esc(a.name)}</a>`, esc(typeof a.self === 'function' ? a.self() : a.self), `<input type="checkbox" class="sw" role="switch" id="fa_${a.id}" data-fa="${a.id}" ${FL.on(a.id) ? 'checked' : ''} aria-label="${esc(a.name)} works alone">`));
  const left = S.auto.map(a => C.nextAt(a)).filter(Boolean).length + open.filter(x => !/data-s="off"/.test(x)).length, alone = FL.TEAM.filter(a => FL.SWITCH.has(a.id) && FL.on(a.id)).length;
  return `<header class="hd"><h1>${plural(left, 'automation')} on</h1><p class="mute">${esc((n => n ? `Next: ${n.t}, ${n.when}.` : 'Nothing else is scheduled today.')(C.next()[0]))}${alone ? ` ${plural(alone, 'agent')} also ${alone === 1 ? 'starts' : 'start'} work alone.` : ''}</p></header>
  <section class="lanes" aria-label="Today, hour by hour" role="img"><div class="ln ax"><span></span><div class="lt">${[0, 6, 12, 18, 24].map(h => `<b style="left:${h / .24}%">${h % 24 === 0 ? '12 AM' : h === 12 ? '12 PM' : h % 12 + (h < 12 ? ' AM' : ' PM')}</b>`).join('')}</div></div>${lanes.join('')}<div class="ln nw" aria-hidden="true"><span></span><div class="lt"><i style="left:${pc(now)}"></i></div></div></section>
  <div class="three"><section><h2>On a schedule</h2><p class="mute small">These run in Claude, even when KBP HQ is closed. To change one, ask Claude in the chat where you built KBP HQ.</p><ul class="auts">${sched.join('') || '<li><p class="mute">None saved yet.</p></li>'}</ul></section>
  <section><h2>While KBP HQ is open</h2><p class="mute small">These stop when you close it, and catch up when you come back.</p><ul class="auts">${open.join('')}</ul></section>
  <section><h2>What the agents start alone</h2><p class="mute small">${FL.used()} of ${FL.limit()} AI jobs used today. <button type="button" class="linkbtn" data-act="osCat" data-v="agents">Change the limit</button></p><ul class="auts">${own.join('')}</ul></section></div>`;
}

/* ---------- Insights: what the saved numbers say, and the one thing to do about it ---------- */
const bar = (rows, top = Math.max(1, ...rows.map(r => r[1]))) => `<div class="hb">${rows.map(([t, n, s]) => `<div><span>${esc(t)}</span><i style="--w:${(n / top * 100).toFixed(1)}%"></i><b class="num">${esc(s ?? count(n))}</b></div>`).join('')}</div>`;
function found() {
  const out = [], all = K.leads(), p = J.plan(), price = num(S.settings.price) || 0, m = J.mrr(), g = J.goal(), warm = all.filter(l => ['talking', 'trial'].includes(stage(l))), wait = warm.filter(l => !l.next || l.next <= today()), calls = K.out.calls(), t = K.out.tally(calls), wk = K.out.tally(calls.filter(c => c.at > Date.now() - 7 * DAY)), N = K.dash.numbers();
  if (wait.length) { const old = Math.max(0, ...wait.map(l => l.next ? Math.round((new Date(today()) - new Date(l.next)) / DAY) : 0)); out.push({ v: money(wait.length * price), t: `a month is waiting on ${plural(wait.length, 'call')}`, s: `${wait.slice(0, 3).map(l => l.name).join(' and ')} already said they're interested.${old > 1 ? ` The oldest has waited ${old} days longer than planned.` : ''} Nothing else you can do today is worth as much.`, go: btn('openLead', `Open ${wait[0].name}`, { id: wait[0].id }, 'go sm'), hot: 1 }); }
  for (const c of Object.values(S.clients)) if (K.launch.before(c)) { const x = K.launch.progress(c), d = c.goLive ? Math.round((new Date(c.goLive) - new Date(today())) / DAY) : null; if (x.done < x.n) out.push({ v: `${x.n - x.done} steps`, t: `left before ${c.name}'s ads can go on${d == null ? '' : d > 0 ? `, and ${plural(d, 'day')} to do them` : ', and the day has come'}`, s: `Next: ${x.next}.`, g: steps(x.done, x.n), go: btn('openClient', 'Open the checklist', { id: c.id }) }); }
  out.push({ v: p.need ? count(p.need) : 'Reached', t: p.need ? `more ${p.need === 1 ? 'client' : 'clients'} to reach ${money(g)} a month` : `your goal of ${money(g)} a month`, s: p.need ? `You're at ${money(m)}. At ${money(price)} each, that takes about ${count(p.callsNeeded)} calls${p.cpmReal ? ', from your real numbers' : ', going by the guess in Settings'}.` : 'Raise it in Settings.', g: bar([['Now', m, money(m)], ['Goal', g, money(g)]], g), go: link('dashboard', 'See the plan') });
  { const days = C.lastDays(), v = C.byDay(calls.filter(c => c.at > Date.now() - 15 * DAY).map(c => [c.at, 1])), need = J.target() * 5; out.push({ v: count(wk.calls), t: `${wk.calls === 1 ? 'call' : 'calls'} in the last 7 days, where the plan needs ${count(need)}`, s: wk.calls < need / 2 ? 'Calls are still where your clients come from. This is the number that moves everything else.' : 'You\'re keeping the pace.', g: C.columns(v, 260, 54) + `<p class="ax2"><span>${esc(fmtDate(days[0]))}</span><span>Today</span></p>`, go: link('outbound', 'Start calling') }); }
  { const r = K.out.grid().rows, hrs = Array.from({ length: 14 }, (_, i) => i + 8), v = hrs.map(h => sum(Object.values(r), z => z[h] || 0)), top = Math.max(...v), h = hrs[v.indexOf(top)]; if (top) out.push({ v: K.out.hour12(h), t: `is when the most businesses are open to call, ${count(top)} at once`, s: `In your time. Later in the day it moves west: ${K.out.routeText() || 'nobody is left for today'}.`, g: C.columns(v, 260, 54) + '<p class="ax2"><span>8 AM</span><span>9 PM</span></p>', go: link('outbound', 'Open the call list') }); }
  if (t.calls >= 20) { const by = {}; for (const c of calls) { const h = new Date(c.at).getHours(), k = h < 12 ? 'Before noon' : h < 15 ? 'Noon to 3 PM' : h < 18 ? '3 to 6 PM' : 'After 6 PM'; (by[k] = by[k] || []).push(c); } const rows = ['Before noon', 'Noon to 3 PM', '3 to 6 PM', 'After 6 PM'].filter(k => by[k]?.length >= 5).map(k => { const x = K.out.tally(by[k]), q = Math.round(x.answered / x.calls * 100); return [k, q, `${q}% of ${x.calls}`]; }); out.push({ v: `${Math.round(t.answered / t.calls * 100)}%`, t: 'of your calls get picked up', s: `${count(t.answered)} of ${count(t.calls)} answered, ${plural(t.booked, 'meeting')} booked.`, g: rows.length > 1 ? bar(rows, 100) : '', go: link('engine', 'See the results') }); }
  if (all.length) { const q = f => all.filter(f).length, n = all.length, r = [['Phone', q(l => l.phone)], ['Owner\'s name', q(l => l.askFor)], ['Email', q(l => K.emailOk(l.email))]].map(([k, x]) => [k, x, `${count(x)}, ${Math.round(x / n * 100)}%`]); out.push({ v: `${Math.round(r[1][1] / n * 100)}%`, t: 'of your leads have the owner\'s name', s: 'Asking for the owner by name gets you past whoever picks up. Reese finds the name before you call.', g: bar(r, n), go: btn('osRun', 'Look up 5 more', { id: 'reese' }) }); }
  { const r = N.by.map(x => [x.n, x.week, `${count(x.week)}${x.answered ? `, ${x.answered} answered` : ''}`]); if (r.some(x => x[1])) out.push({ v: count(sum(r, x => x[1])), t: 'people reached in 7 days', s: N.met ? `${plural(N.met, 'meeting')} came out of it.` : 'No meeting came out of it yet.', g: bar(r), go: link('engine', 'Compare the channels') }); }
  { const by = {}; for (const l of all) if (stage(l) === 'call') by[l.trade || 'Other'] = (by[l.trade || 'Other'] || 0) + 1; const r = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6), n = sum(Object.values(by), x => x); if (r.length > 1) out.push({ v: count(n), t: `leads left to call, enough for ${count(n / Math.max(1, J.target()))} days at your pace`, s: 'More leads won\'t help right now. More calls will.', g: bar(r), go: link('leads', 'See the leads') }); }
  return out;
}
function vInsights() {
  if (!FL.loaded()) return '<p class="mute"><span class="spin"></span> Loading…</p>'; const a = found();
  return `<header class="hd"><h1>What your numbers say</h1><p class="mute">Counted from your own records just now, most urgent first.</p></header><div class="ins">${a.map(x => `<article class="in lit${x.hot ? ' hot' : ''}"><h2><b class="num">${esc(x.v)}</b> ${esc(x.t)}</h2><p>${esc(x.s)}</p>${x.g ? `<div class="ing">${x.g}</div>` : ''}<footer>${x.go}</footer></article>`).join('')}</div>`;
}

/* ---------- Memory ---------- */
function facts() { const f = S.memory || []; return f.length ? `<ul class="mem">${f.map(x => `<li><p>${esc(x.text)}</p>${btn('jvForget', 'Forget', { id: x.id }, 'sm ghost')}</li>`).join('')}</ul>` : '<p class="mute">Nothing yet.</p>'; }
function vMemory() {
  const ord = FL.TEAM.filter(a => FL.orders(a.id)), know = [['Leads', K.leads().length], ['Clients', Object.keys(S.clients).length], ['Calls logged', K.out.calls().length], ['Emails sent', sends().length], ['Businesses looked up', K.leads().filter(l => l.prep).length], ['Things to do', J.myTasks().length]];
  return `<header class="hd"><h1>What ${esc(nm())} remembers</h1><p class="mute">He keeps these facts in mind in every answer. Say “remember…” in the chat, or add one here.</p></header>
  <div class="two"><div class="col1"><section class="card"><h2>Facts</h2><div id="memlist">${facts()}</div><form id="memform" class="row memadd"><label class="sr" for="mem_text">New fact</label><input id="mem_text" autocomplete="off" placeholder="I don't take meetings before 3:30"><button class="sm" type="submit">Add</button></form></section>
    <section class="card"><h2>Standing orders</h2><p class="mute">How you told each agent to do the job.</p>${ord.length ? `<ul class="mem">${ord.map(a => `<li>${FL.mark(a.id)}<p><b>${esc(a.name)}</b> ${esc(FL.orders(a.id))}</p>${link(a.id, 'Change')}</li>`).join('')}</ul>` : '<p>None yet. Open an agent and write them under “How you want it done”.</p>'}</section></div>
  <aside class="col2"><section class="card"><h2>What he can look up</h2><dl class="kv one">${know.map(([t, n]) => `<div><dt>${t}</dt><dd class="num">${count(n)}</dd></div>`).join('')}</dl><p class="mute small">He reads these live, so he never works from an old copy. He never sees passwords or cards, because they aren't in here.</p></section></aside></div>`;
}
K.data.push(() => { if (S.view === 'memory') put($('#memlist'), facts()); });

/* ---------- Files: everything the agents made and everything you can take out ---------- */
const FI = { dir: 'all', q: '' };
const DIRS = [['all', 'Everything', 'files'], ['plans', 'Ad plans', 'cleo'], ['camps', 'Campaigns', 'ada'], ['posts', 'Posts', 'image'], ['reports', 'Client reports', 'doc'], ['leads', 'Lead batches', 'list'], ['research', 'Research', 'reese'], ['books', 'Workbooks', 'sheet'], ['out', 'Downloads', 'save']];
function files() {
  const out = [], add = (d, t, k, when, size, go) => out.push({ d, t, k, at: num(when) || 0, size, go }), open = (act, o) => `data-act="${act}" ${Object.entries(o).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}`;
  for (const l of Object.values(S.leadDocs)) { const a = !l.gone && K.planOf(l); if (a) add('plans', `Ads for ${l.name}`, 'Ad plan', a.at || l.updatedAt, plural((a.ads || []).length || 1, 'ad'), open('openLead', { id: l.id })); }
  for (const c of Object.values(S.desk)) { if (c.kind === 'camp') add('camps', c.title || 'Campaign', 'Campaign setup', c.at, plural((c.ads || []).length, 'ad'), open('jvGo', { v: 'ada' })); if (c.kind === 'posts') add('posts', c.title || 'Posts', 'Posts', c.at, plural((c.posts || []).length, 'post'), open('jvGo', { v: 'mia' })); }
  for (const c of Object.values(S.clients)) { for (const r of c.reports || []) add('reports', `${c.name}, ${r.from ? `${fmtDate(r.from)} to ${fmtDate(r.to)}` : r.kind}`, r.kind === 'trial' ? 'Trial results' : 'Weekly report', r.at, plural(num(r.leads) || 0, 'lead'), open('openClient', { id: c.id })); if (c.launch?.a && Object.keys(c.launch.a).length) add('reports', `${c.name}, answers for the ads`, 'Questionnaire', c.launch.at || c.updatedAt, plural(Object.keys(c.launch.a).length, 'answer'), open('openClient', { id: c.id })); }
  for (const d of Object.values(S.stock)) add('leads', /^leads/i.test(d.label || '') ? d.label : `Leads, ${d.label || fmtDate(d.day)}`, 'Lead batch', d.at, count(leadsOf(d)), open('jvGo', { v: 'skye' }));
  for (const d of Object.values(S.prep)) { const n = leadsOf(d), o = (d.owners || []).length, on = fmtDate(d.day > today() && d.at ? K.ymd(new Date(d.at)) : d.day); add('research', d.kind === 'mail' ? `Cold emails, ${on}` : d.kind === 'fb' ? `Facebook owners, ${on}` : `Research, ${on}`, d.kind === 'mail' ? 'Emails' : d.kind === 'fb' ? 'Messages' : 'Research', d.at, plural(n + o, d.kind === 'mail' ? 'email' : d.kind === 'fb' ? 'owner' : 'business', d.kind ? undefined : 'businesses'), open('jvGo', { v: d.kind === 'mail' ? 'wren' : d.kind === 'fb' ? 'groups' : 'reese' })); }
  for (const b of S.books) if (/^[\w-]{6,}$/.test(b.slug || '')) add('books', b.title || 'Leads workbook', 'Workbook in Claude', 0, '', `href="https://claude.ai/artifact/${encodeURIComponent(b.slug)}" target="_blank" rel="noopener"`);
  if (K.cap.dl) { add('out', 'All leads', 'CSV download', 0, count(K.leads().length), open('exportCsv', {})); if (K.acts.rvFile) add('out', 'Revenue', 'Excel download', 0, '', open('rvFile', {})); }
  return out.sort((a, b) => (b.at || 9e15) - (a.at || 9e15));
}
function rows() {
  const q = FI.q.trim().toLowerCase(), a = files().filter(f => (FI.dir === 'all' || f.d === FI.dir) && (!q || `${f.t} ${f.k}`.toLowerCase().includes(q)));
  return a.length ? `<table class="fl"><thead><tr><th>Name</th><th>Kind</th><th>Size</th><th>Date</th></tr></thead><tbody>${a.slice(0, 200).map(f => { const tag = f.go.startsWith('href') ? 'a' : 'button type="button"', end = tag[0] === 'a' ? 'a' : 'button'; return `<tr><td><${tag} class="linkbtn" ${f.go}>${ic(DIRS.find(d => d[0] === f.d)[2])}<span>${esc(f.t)}</span></${end}></td><td>${esc(f.k)}</td><td class="num">${esc(f.size)}</td><td>${f.at ? esc(FL.dayWord(K.ymd(new Date(f.at))).replace(/^./, c => c.toUpperCase())) : ''}</td></tr>`; }).join('')}</tbody></table>${a.length > 200 ? `<p class="mute small">The newest 200 of ${count(a.length)}.</p>` : ''}` : `<div class="empty"><h3>${q ? 'Nothing with that name' : 'Nothing here yet'}</h3><p>${{ camps: 'Ada saves a campaign here when she fills one in from your photos and videos.', posts: 'Mia saves her posts here.', reports: 'Weekly reports show up here once a client\'s ads run.', plans: 'Cleo saves the ads she makes for a lead here.' }[FI.dir] || ''}</p></div>`;
}
function dirs() { const a = files(); return DIRS.map(([k, t, i]) => `<button type="button" data-act="fiDir" data-v="${k}" ${k === FI.dir ? 'aria-current="true"' : ''}>${ic(i)}<span>${t}</span><b class="num">${k === 'all' ? a.length : a.filter(f => f.d === k).length}</b></button>`).join(''); }
const vFiles = () => `<div class="split fi1"><nav class="pick" id="fidirs" data-scroll aria-label="Folders">${dirs()}</nav><div class="spane"><div class="spread"><h1>${esc(DIRS.find(d => d[0] === FI.dir)[1])}</h1><label class="sr" for="fiq">Search files</label><input id="fiq" type="search" placeholder="Search files" autocomplete="off" value="${esc(FI.q)}"></div><div id="firows">${rows()}</div></div></div>`;
document.addEventListener('input', e => { if (e.target.id === 'fiq') { FI.q = e.target.value; put($('#firows'), rows()); } });
K.acts.fiDir = d => { FI.dir = d.v; K.refresh(); };

/* ---------- Settings ---------- */
const CATS = [['general', 'General', 'building'], ['look', 'Appearance', 'palette'], ['jarvis', 'Jarvis', 'jarvis'], ['agents', 'Agents', 'agents'], ['outreach', 'Outreach', 'blake'], ['money', 'Goals and pricing', 'target'], ['ads', 'Client ads', 'ada'], ['links', 'Connections', 'link'], ['notify', 'Notifications', 'needs'], ['data', 'Data and privacy', 'shield']];
const ST = { cat: 'general', q: '' };
const line = (id, t, hint, ctl, wide) => ({ t, hint, html: `<div class="st${wide ? ' wide' : ''}"><div class="stl"><label${id ? ` for="${id}"` : ''}>${esc(t)}</label>${hint ? `<p>${hint}</p>` : ''}</div><div class="stc">${ctl}</div></div>` });
const says = (t, hint, ctl = '') => ({ t, hint, html: `<div class="st"><div class="stl"><b>${esc(t)}</b>${hint ? `<p>${hint}</p>` : ''}</div><div class="stc">${ctl}</div></div>` });
const F = (k, t, hint = '', type = 'text', more = '') => line('sf_' + k, t, hint, `<input id="sf_${k}" data-sf="${k}" type="${type}" value="${esc(S.settings[k] ?? '')}" ${more}>`);
const A = (k, t, hint, r, more = '') => line('sf_' + k, t, hint, `<textarea id="sf_${k}" data-sf="${k}" rows="${r}" ${more}>${esc(S.settings[k] || '')}</textarea>`, true);
const P = (k, t, hint, type, more = '') => line('pf_' + k, t, hint, `<input id="pf_${k}" data-pf="${k}" type="${type}" value="${esc(J.prof()[k] ?? '')}" ${more}>`);
const SW = (id, attr, on, t, hint, off) => line(id, t, hint, `<input type="checkbox" class="sw" role="switch" id="${id}" ${attr} ${on ? 'checked' : ''} ${off ? 'disabled' : ''}>`);
const fill = (v, a, b) => `--v:${((v - a) / (b - a) * 100).toFixed(1)}%`;
const R = (id, attr, v, a, b, step, t, hint, say) => line(id, t, hint, `<span class="rg"><input type="range" id="${id}" ${attr} min="${a}" max="${b}" step="${step}" value="${v}" style="${fill(v, a, b)}"><output for="${id}">${esc(say(v))}</output></span>`);
const SEL = (id, attr, v, list, t, hint) => line(id, t, hint, `<select id="${id}" ${attr}>${list.map(([x, n]) => `<option value="${esc(x)}" ${String(x) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`);
const SAY = { teamJobs: v => Number(v) ? `${v} a day` : 'None', dailyCap: v => `${v} a day`, fs: v => `${Math.round(v * 100)}%`, amb: v => Number(v) ? `${Math.round(v * 100)}%` : 'Off' };
/* what each category holds: groups of rows, or a piece of its own */
const PANE = {
  general: () => [['Your agency', [F('agency', 'Agency name'), F('phone', 'Business number', 'Goes on ad plans, emails and texts.', 'tel'), F('website', 'Website or Instagram link'), F('page', 'Booking page', 'Where people pick a time on your calendar. The call list gives you a text with this link to send after a call.', 'url', 'placeholder="https://"')]],
    ['What you sell', [A('offer', 'Your offer', 'Every script, email and ad the agents write starts from this.', 3)]]],
  look: () => { const l = K.os.look, set = matchMedia('(prefers-reduced-motion:reduce)').matches; return [['On this device', [
    R('lk_fs', 'data-lk="fs"', l.fs, .9, 1.25, .05, 'Text size', '', SAY.fs), R('lk_amb', 'data-lk="amb"', l.amb, 0, 1, .1, 'Background light', 'The soft light behind the window. It changes with the time of day.', SAY.amb),
    SEL('lk_dense', 'data-lk="dense"', l.dense, [[1, 'Comfortable'], [.72, 'Compact']], 'Spacing', ''), SW('lk_move', 'data-lk="still"', !l.still && !set, 'Animations', set ? 'Your computer is set to reduce motion, so they stay off.' : 'Turn them off if you want it as quiet as possible.', set), SW('lk_rail', 'data-lk="rail"', l.rail, 'Small sidebar', 'Only the symbols.')]],
    ['The window', [says('Full screen', 'Hides everything but KBP HQ.', document.fullscreenEnabled ? btn('shFull', document.fullscreenElement ? 'Leave full screen' : 'Go full screen') : '<span class="mute">Blocked here</span>')]]]; },
  jarvis: () => { const v = K.cap.tts; return [['Who he is', [F('jvName', 'Name'), P('address', 'What he calls you', '', 'text')]],
    ['Voice', v ? [line('pf_voice', 'Voice', '', `<span class="row"><select id="pf_voice" data-pf="voice">${J.voices.map(([x, t]) => `<option value="${x}" ${x === (J.prof().voice || '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${btn('jvTestVoice', 'Test')}</span>`), SW('pf_speak', 'data-pf="speak"', J.prof().speak, 'Read answers out loud', '')] : [says('Voice', 'This view has no speech. Open KBP HQ in Claude to hear him.')]],
    ['Chat', [says('Memory', `${plural((S.memory || []).length, 'fact')} he keeps in mind.`, link('memory', 'Open')), says('This conversation', 'Kept on this device only.', btn('jvClear', 'Clear the chat'))]]]; },
  agents: () => [['How much they do alone', [R('sf_teamJobs', 'data-sf="teamJobs"', FL.limit(), 0, 40, 1, 'AI jobs a day', `Each job uses your own Claude plan. ${FL.used()} used today. Jobs you start yourself don't count.`, SAY.teamJobs)]],
    ['Who works alone', FL.TEAM.filter(a => FL.SWITCH.has(a.id)).map(a => SW('fa_' + a.id, `data-fa="${a.id}"`, FL.on(a.id), a.name, esc(typeof a.self === 'function' ? a.self() : a.self)))],
    ['Standing orders', FL.TEAM.map(a => says(a.name, esc(FL.orders(a.id) || `${a.job}. No orders yet.`), link(a.id, 'Change')))]],
  outreach: () => { const sup = Object.values(S.suppress).sort((a, b) => b.at - a.at); return [['Cold email', [
    F('address', 'Mailing address', 'The law wants one in every cold email. Use a PO box or a virtual mailbox, never your home.', 'text', 'placeholder="PO Box 123, Newtown, PA 18940"'),
    F('fromEmail', 'Send from', 'A mailbox on your own domain. Google doesn\'t allow cold email from a free Gmail and can close it. Sending stops if a different Gmail is connected.', 'email', 'placeholder="you@yourdomain.com"'),
    R('sf_dailyCap', 'data-sf="dailyCap"', num(S.settings.dailyCap) || 25, 1, 60, 1, 'Most emails a day', '25 is plenty for one mailbox. It starts at 5 a day and works up to this.', SAY.dailyCap),
    SEL('sf_mode', 'data-sf="mode"', S.settings.mode === 'send' ? 'send' : 'draft', [['draft', 'Save it in Gmail Drafts'], ['send', 'Send it right away']], 'When you press send', '')]],
    ['Who not to contact', [A('skip', 'Never call these', `One rule per line: a state, a colon, then words in the name or trade. Leave the state off to block it everywhere, or the words off to block the whole state.${S.skipN ? ` Hiding ${plural(S.skipN, 'lead')} right now.` : ''}`, 3, 'placeholder="PA: window, pressure wash"'),
      line('supadd', 'Do-not-email list', `${plural(sup.length, 'address', 'addresses')}. Anybody who asks to stop lands here by themselves.`, `<span class="row"><input id="supadd" type="email" placeholder="name@business.com">${btn('addSup', 'Add')}</span>${sup.length ? `<div class="log">${sup.slice(0, 30).map(x => `<div>${esc(x.email)} <span class="mute">${esc([x.reason, fmtDate(x.at)].filter(Boolean).join(', '))}</span></div>`).join('')}</div>` : ''}`, true)]],
    ['Calling hours', [says('8 AM to 8 PM, their time', 'Never on a Sunday or a major holiday. After 4 tries with no answer a cold lead rests for a month. Somebody you\'re already talking with never drops back in with the cold leads: they come back in two days, or in a week after 4 tries.', '<span class="mute">Always on</span>')]]]; },
  money: () => [['Goal', [F('goal', 'Monthly revenue goal ($)', '', 'number', 'min="0"'), F('price', 'Price per client a month ($)', '', 'number', 'min="0"'), F('trialDays', 'Free trial (days)', '', 'number', 'min="1" max="60"')]],
    ['The plan', [P('callGoal', 'Calls a day', `Leave it empty and it follows the plan: ${J.target()} right now.`, 'number', `min="0" placeholder="Auto: ${J.target()}"`), F('callsPerMeeting', 'Calls it takes to get a meeting', 'A guess, until you\'ve logged 40 calls and a meeting. Then it uses your real numbers.', 'number', 'min="1"'), F('meetingsPerClient', 'Meetings it takes to get a client', '', 'number', 'min="1" step="0.5"')]]],
  ads: () => [['How you run ads', [A('adPlan', 'Your game plan', `${esc(nm())} and the ad writers follow this for every client.`, 9, 'maxlength="6000" placeholder="How you pick the offer, what every ad needs, how long you test, when you turn one off…"')]],
    ['Taking on a client', [F('bizId', 'Meta business portfolio ID', 'Clients need it to give you access to their Page and ads. It\'s in Meta Business Suite: Settings, then Business portfolio info.', 'text', 'inputmode="numeric" placeholder="Numbers only"'), F('agree', 'Link to your client agreement', '', 'url', 'placeholder="https://"'), A('deliverables', 'Monthly checklist', 'What every client gets each month, one per line.', 6)]]],
  links: () => [['Services', K.os.services().filter(x => !['gmail', 'cal', 'team'].includes(x.k)).map(x => says(x.name, esc(x.t), `<span class="sv">${lamp(x.s)}${x.s === 'ok' ? 'On' : x.s === 'off' ? 'Off' : x.s === 'info' ? 'Starting' : 'Check'}</span>`))],
    ['Google', [...(K.g?.rows?.() || []).map(x => says(x.t, x.hint, x.ctl)), says('Which account', 'Both use the Google account connected to your Claude. To add or switch one, go to claude.ai, then Customize, then Connectors. KBP HQ keeps no copy of your calendar or inbox, with two exceptions: a call booked on your page is saved as a lead, and an answer you send a client from here goes on their history. Nothing is sent or added without your click, except cold email once you turn that on yourself.')]]],
  notify: () => { const p = J.prof(), push = S.auto.find(a => a.k === 'push'), desk = J.desktop?.() || ''; return [['On your phone', [SW('pf_ring', 'data-pf="ring"', p.ring, `${nm()} can ring your phone`, 'Turn this on once the script\'s test call has reached you. Until then, phone reminders pop up from Google Calendar.'), says('Phone updates', push ? `${esc(push.when.charAt(0).toUpperCase() + push.when.slice(1))}. They come from Claude, also when KBP HQ is closed.` : 'Not set up.')]],
    ['While KBP HQ is open', [P('ci1', 'Afternoon check-in', 'On weekdays. Clear the time to turn it off.', 'time'), P('ci2', 'Evening recap', '', 'time')]], ...(desk ? [['On this computer', [{ t: 'Desktop extras', hint: 'notifications', html: `<div class="stx">${desk}</div>` }]]] : [])]; },
  data: () => [['What\'s saved', [['Leads', K.leads().length], ['Clients', Object.keys(S.clients).length], ['To-dos', Object.keys(S.tasks).length], ['Emails logged', Object.keys(S.sends).length], ['Things the agents made', Object.keys(S.desk).length]].map(([t, n]) => says(t, '', `<span class="num">${count(n)}</span>`))],
    ['Take it with you', [says('Leads', 'Every lead with its status, notes and history.', `<button type="button" class="sm" data-act="exportCsv" ${K.cap.dl ? '' : 'disabled'}>Download leads as CSV</button>`), ...(K.acts.rvFile ? [says('Revenue', 'Payments, costs and what\'s due.', `<button type="button" class="sm" data-act="rvFile" ${K.cap.dl ? '' : 'disabled'}>Download as Excel</button>`)] : [])]],
    ['Privacy', [says('Who can see this', 'Only you, unless you share KBP HQ yourself. Anybody you share it with sees the same leads and clients. Deborah\'s records stay yours alone.')]]]
};
const groups = (a, q) => a.map(([g, r]) => [g, q ? r.filter(x => `${x.t} ${x.hint || ''}`.toLowerCase().includes(q)) : r]).filter(x => x[1].length).map(([g, r]) => `<section class="sg"><h3>${esc(g)}</h3><div class="sb">${r.map(x => x.html).join('')}</div></section>`).join('');
function pane() {
  const q = ST.q.trim().toLowerCase(), safe = k => { try { return PANE[k](); } catch (e) { console.error(e); return []; } }; if (!q) return `<h1>${esc(CATS.find(c => c[0] === ST.cat)[1])}</h1>${groups(safe(ST.cat))}`;
  const a = CATS.map(([k, t]) => [t, groups(safe(k), q)]).filter(x => x[1]); return `<h1>Results for “${esc(ST.q.trim())}”</h1>${a.length ? a.map(([t, h]) => `<h2>${esc(t)}</h2>${h}`).join('') : '<p class="mute">No setting with that word.</p>'}`;
}
const cats = () => CATS.map(([k, t, i]) => `<button type="button" data-act="stCat" data-v="${k}" ${k === ST.cat && !ST.q ? 'aria-current="true"' : ''}>${ic(i)}<span>${k === 'jarvis' ? esc(nm()) : t}</span></button>`).join('');
const vSetup = () => `<div class="split set1"><div class="sleft"><label class="sr" for="stq">Search settings</label><input id="stq" type="search" placeholder="Search settings" autocomplete="off" value="${esc(ST.q)}"><nav class="pick" id="stcats" data-scroll aria-label="Settings">${cats()}</nav></div><div class="spane" id="stpane">${pane()}</div></div>`;
const cat = k => { if (CATS.some(c => c[0] === k)) { ST.cat = k; ST.q = ''; } };
/* every setting by its name, for the search on top, and the way to one of them */
const every = () => CATS.flatMap(([k, name]) => { try { return PANE[k]().flatMap(([, r]) => r.map(x => ({ k, t: x.t, name: k === 'jarvis' ? nm() : name }))); } catch (e) { console.error(e); return []; } });
const light = t => { const el = [...document.querySelectorAll('#stpane .st')].find(x => x.querySelector('label, b')?.textContent === t); if (!el) return; el.scrollIntoView({ block: 'center' }); el.classList.add('fresh'); el.querySelector('input, textarea, select, button')?.focus({ preventScroll: true }); };
const show = (k, t) => { document.activeElement?.blur?.(); cat(k); if (S.view !== 'setup') { K.os.go('setup', () => light(t)); return; } $('#stq').value = ''; put($('#stcats'), cats()); put($('#stpane'), pane()); light(t); };
K.acts.stCat = d => { cat(d.v); K.refresh(); if (innerWidth >= 800) $('#main').scrollTop = 0; if (!K.os.still()) $('#stpane')?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'stq') { ST.q = t.value; put($('#stpane'), pane()); put($('#stcats'), cats()); return; }
  if (t.type !== 'range') return; const say = SAY[t.dataset.lk || t.dataset.sf]; t.style.setProperty('--v', ((t.value - t.min) / (t.max - t.min) * 100).toFixed(1) + '%'); if (say) t.nextElementSibling.textContent = say(t.value);
  if (t.dataset.lk === 'amb') K.os.set('amb', Number(t.value));
});
K.change.push(el => { const k = el.dataset?.lk; if (!k) return false; K.os.set(k, k === 'still' ? !el.checked : k === 'rail' ? el.checked : Number(el.value)); K.os.paint(); return true; });
K.after.push(v => { if (v === 'setup' || v === 'files') { const c = $('.pick [aria-current]'); if (c && c.parentElement.scrollWidth > c.parentElement.clientWidth) c.parentElement.scrollLeft = c.offsetLeft - 40; } });

/* ---------- Today's work: the call list, the follow-ups and the clients' checklists ---------- */
Object.assign(K.views, { agents: vAgents, projects: vProjects, automations: vAuto, insights: vInsights, memory: vMemory, files: vFiles, setup: vSetup });
K.hotMods.sections = { save: () => ({ cat: ST.cat, dir: FI.dir }), load: d => { cat(d.cat); if (DIRS.some(x => x[0] === d.dir)) FI.dir = d.dir; } };
K.sections = { CATS, cat, every, show, print, nums };
});
