/* KBP HQ, the command center: the day on a 24-hour dial, the numbers that matter with their last two weeks, a line to
   Jarvis, the work in progress, what needs a person, every agent, what got done, what runs by itself and how fast
   everything answers. It is built once and then changed in place, so nothing jumps while somebody reads or types.
   A module for app.js, loaded after os.js. It changes no data. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function center(K) {
'use strict';
const { S, LIB, $, $$, esc, num, money, plural, today, sum } = K, FL = K.floor, { ic, lamp, put, took, clock } = K.os, MIN = 60e3, DAY = 864e5, N = 14;
const day0 = (d = new Date()) => { const t = new Date(d); t.setHours(0, 0, 0, 0); return +t; };
const at = (h, m, d = new Date()) => { const t = new Date(d); t.setHours(h, m, 0, 0); return +t; };
const nm = () => FL.by('jarvis').name, count = n => n.toLocaleString('en-US');

/* ---------- when things run ---------- */
/* the times a scheduled run goes off, from the words saved with it: "weekdays, 6:40 AM and 3:06 PM" */
const timesOf = a => [...String(a?.when || '').matchAll(/(\d{1,2}):(\d\d)\s*([ap])?m?/gi)].map(m => [Number(m[1]) % 12 + (/p/i.test(m[3] || '') || (!m[3] && /night/i.test(a.when)) ? 12 : 0), Number(m[2])]);
const runsOn = (a, d) => /weekday/i.test(a?.when || '') && d.getDay() % 6 === 0 ? [] : timesOf(a).map(([h, m]) => at(h, m, d)).sort((x, y) => x - y);
const nextAt = a => { const d = new Date(); for (let i = 0; i < 8; i++) { const t = runsOn(a, d).find(x => x > Date.now()); if (t) return t; d.setDate(d.getDate() + 1); } return 0; };
const word = t => { const k = K.ymd(new Date(t)); return `${k === today() ? '' : k === K.addDays(1) ? 'tomorrow ' : new Date(t).toLocaleDateString('en-US', { weekday: 'long' }) + ' '}${clock(t)}`; };
/* everything with a time today: the runs and check-ins, meetings, and reminders */
function onClock() {
  const d = new Date(), out = [], p = K.jv.prof(), hm = v => /^(\d\d):(\d\d)$/.exec(v || '');
  for (const a of S.auto) for (const t of runsOn(a, d)) out.push({ at: t, t: a.name, kind: 'run', go: 'automations' });
  if (d.getDay() % 6) for (const [v, t] of [[p.ci1, 'Afternoon check-in'], [p.ci2, 'Evening recap']]) { const m = hm(v); if (m) out.push({ at: at(+m[1], +m[2]), t, kind: 'run', go: 'jarvis' }); }
  for (const e of S.cal?.ev || []) if (!e.day && !e.free && K.ymd(new Date(e.s)) === today()) out.push({ at: +new Date(e.s), t: e.call ? `Call with ${e.call.name || e.call.business || e.title}` : e.title, kind: 'meet', go: 'brooke' });
  for (const t of K.jv.myTasks()) { const m = t.due === today() && hm(t.time); if (m) out.push({ at: at(+m[1], +m[2]), t: t.text, kind: 'todo', go: 'today' }); }
  return out.sort((a, b) => a.at - b.at);
}
function next() {
  const a = onClock().filter(x => x.at > Date.now()); if (a.length) return a.map(x => ({ ...x, when: clock(x.at) }));
  return S.auto.map(x => ({ at: nextAt(x), t: x.name, kind: 'run', go: 'automations' })).filter(x => x.at).sort((x, y) => x.at - y.at).map(x => ({ ...x, when: word(x.at) }));
}

/* ---------- two weeks in a few strokes ---------- */
const lastDays = () => Array.from({ length: N }, (_, i) => K.addDays(i - N + 1));
const byDay = list => { const m = new Map(lastDays().map((d, i) => [d, i])), v = Array(N).fill(0); for (const [t, n] of list) { const i = m.get(typeof t === 'string' ? t : K.ymd(new Date(num(t) || 0))); if (i != null) v[i] += n ?? 1; } return v; };
const columns = (v, w = 84, h = 26) => { const top = Math.max(1, ...v), s = w / v.length; return `<svg class="tr" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">${v.map((n, i) => { const k = n ? Math.max(3, n / top * h) : 1.5; return `<rect x="${(i * s + .5).toFixed(1)}" y="${(h - k).toFixed(1)}" width="${(s - 1.8).toFixed(1)}" height="${k.toFixed(1)}" rx="1" class="${i === v.length - 1 ? 'now' : n ? '' : 'nil'}"/>`; }).join('')}</svg>`; };
const curve = (v, w = 84, h = 26) => { const lo = Math.min(...v), hi = Math.max(...v), f = hi - lo || 1, y = n => hi === lo ? h - 2 : h - 2 - (n - lo) / f * (h - 5), p = v.map((n, i) => `${(i / (v.length - 1 || 1) * (w - 4) + 1).toFixed(1)} ${y(n).toFixed(1)}`); return `<svg class="tr" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="M${p.join('L')}V${h}H1Z"/><path class="ln" d="M${p.join('L')}"/><circle cx="${w - 3}" cy="${y(v[v.length - 1]).toFixed(1)}" r="2"/></svg>`; };

/* ---------- the numbers on top ---------- */
function tiles() {
  const days = lastDays(), J = K.jv, m = J.mrr(), g = J.goal(), cs = Object.values(S.clients), paying = cs.filter(c => c.status === 'Active').length, trial = cs.filter(c => c.status === 'Trial').length;
  const ends = days.map(d => +new Date(d + 'T23:59:59')), ev = Object.values(S.events).filter(e => e.type === 'mrr'), mr = ends.map(t => m - sum(ev.filter(e => num(e.at) > t), e => num(e.delta) || 0));
  const leads = K.leads().length, came = byDay([...Object.values(S.stock).map(d => [d.at, (d.leads || []).length]), ...Object.values(S.leadDocs).filter(l => !l.gone && l.createdAt && !l.packed).map(l => [l.createdAt, 1])]), wk = sum(came.slice(-7), x => x);
  const calls = byDay(K.out.calls().filter(c => c.at > Date.now() - 15 * DAY).map(c => [c.at, 1])), sent = days.map(d => (K.groups?.sentOn(d) || 0) + (K.texts?.sentOn(d) || 0)), mail = byDay(Object.values(S.sends).filter(x => x.mode === 'send').map(x => [x.at, 1])), out = sent.map((n, i) => n + mail[i]);
  const work = byDay(FL.lately().map(x => [x.at, 1])), spend = sum(K.ads.clients(), K.ads.perDay), got = work[N - 1];
  return [
    { k: 'mrr', href: 'revenue', t: 'Monthly revenue', v: m, f: money, s: `${Math.round(Math.min(100, g ? m / g * 100 : 0))}% of ${money(g)}`, g: curve(mr) },
    { k: 'cl', href: 'clients', t: 'Clients', v: paying, s: [trial ? `${trial} on trial` : 'paying', spend ? `${money(spend)} a day in ads` : ''].filter(Boolean).join(', '), g: curve(ends.map(t => cs.filter(c => (num(c.createdAt) || 0) <= t && c.status !== 'Cancelled').length)) },
    { k: 'ld', href: 'leads', t: 'Leads', v: leads, s: wk ? `${count(wk)} this week` : 'none new this week', g: columns(came) },
    { k: 'ca', href: 'outbound', t: 'Calls today', v: calls[N - 1], s: `of ${J.target()}`, g: columns(calls) },
    { k: 'se', href: 'engine', t: 'Messages today', v: out[N - 1], s: `${count(sum(out, x => x))} in two weeks`, g: columns(out) },
    { k: 'wo', href: 'agents', t: 'Agent jobs today', v: got, s: `${count(sum(work, x => x))} in two weeks`, g: columns(work) }];
}
/* a number that changed counts over to the new one */
const seen = {};
function roll(el, k, v, f) {
  const from = seen[k]; seen[k] = v; if (from === v || from == null || K.os.still() || document.hidden) { if (el.textContent !== f(v)) el.textContent = f(v); return; }
  const t0 = performance.now(), go = t => { const p = Math.min(1, (t - t0) / 650), e = 1 - (1 - p) ** 3; if (!el.isConnected || seen[k] !== v) return; el.textContent = f(p < 1 ? Math.round(from + (v - from) * e) : v); if (p < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
}
function drawTiles() {
  const box = $('#cctape'), a = tiles(), ok = FL.loaded(); if (!box.children.length) box.innerHTML = a.map(x => `<a class="tk lit" href="#${x.href}" data-k="${x.k}"><span class="tkt">${x.t}</span><b class="num"></b><small></small><span class="tkg"></span></a>`).join('');
  for (const x of a) { const el = box.querySelector(`[data-k=${x.k}]`), b = el.children[1]; if (ok) roll(b, x.k, x.v, x.f || count); else if (!b.firstChild) b.textContent = '–'; put(el.children[2], ok ? esc(x.s) : ''); put(el.children[3], ok ? x.g : ''); }
}

/* ---------- the day, noon on top ---------- */
const pt = (r, h) => { const a = (h - 12) / 12 * Math.PI; return `${(200 + r * Math.sin(a)).toFixed(1)} ${(200 - r * Math.cos(a)).toFixed(1)}`; };
const arc = (r, a, b) => `M${pt(r, a)}A${r} ${r} 0 ${b - a > 12 ? 1 : 0} 1 ${pt(r, b)}`, hourOf = t => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
const RING = { ET: 153, CT: 145, MT: 137, PT: 129 };
function dialData() { const g = K.out.grid(), done = Array(24).fill(0); for (const x of FL.lately()) if (x.at >= day0()) done[new Date(x.at).getHours()]++; return { g, done, ev: onClock() }; }
let D = null;
function dial() {
  D = dialData(); const now = hourOf(Date.now()), max = Math.max(1, ...Object.values(D.g.rows).flatMap(r => Object.values(r))), most = Math.max(1, ...D.done), ticks = [[], [], [], []];
  for (let i = 0; i < 96; i++) { const h = i / 4, big = i % 4 === 0; ticks[(h <= now ? 0 : 1) + (big ? 0 : 2)].push(`M${pt(big ? 185 : 190, h)}L${pt(196, h)}`); }
  const zone = Object.entries(RING).map(([z, r]) => Object.entries(D.g.rows[z] || {}).filter(([, n]) => n > 0).map(([h, n]) => `<path d="${arc(r, Number(h) + .06, Number(h) + .94)}" opacity="${((Number(h) + 1 <= now ? .16 : .3) + (Number(h) + 1 <= now ? .2 : .65) * n / max).toFixed(2)}"/>`).join('')).join('');
  const bars = D.done.map((n, h) => n ? `<path d="M${pt(82, h + .5)}L${pt(85 + 17 * n / most, h + .5)}"/>` : '').join('');
  const marks = D.ev.map(e => { const h = hourOf(e.at), [x, y] = pt(113, h).split(' '), past = e.at <= Date.now(); return e.kind === 'run' ? `<circle cx="${x}" cy="${y}" r="4.6" class="${past ? 'past' : ''}"/>` : `<path d="M${x} ${y - 6}l6 6-6 6-6-6z" class="mt ${past ? 'past' : ''}"/>`; }).join('');
  const lab = [[12, '12 PM'], [15, '3'], [18, '6'], [21, '9'], [0, '12 AM'], [3, '3'], [6, '6'], [9, '9']].map(([h, t]) => { const [x, y] = pt(170, h).split(' '); return `<text x="${x}" y="${Number(y) + 5.5}">${t}</text>`; }).join('');
  return `<svg viewBox="0 0 400 400" aria-hidden="true"><path class="t2" d="${ticks[1].join('')}"/><path class="t1" d="${ticks[0].join('')}"/><path class="t4" d="${ticks[3].join('')}"/><path class="t3" d="${ticks[2].join('')}"/>
    <g class="lab">${lab}</g><g class="zn">${zone}</g><circle class="or" cx="200" cy="200" r="113"/><g class="wk">${bars}</g><g class="mk">${marks}</g><circle class="or" cx="200" cy="200" r="78"/><path class="nowh" d="M${pt(80, now)}L${pt(197, now)}"/></svg>`;
}
/* the words next to it: they say the same as the drawing */
const mostOpen = g => { let m = 0; for (let h = Math.max(8, g?.h0 ?? 24); h < 24; h++) m = Math.max(m, sum(LIB.ZONES, z => g.rows[z.k]?.[h] || 0)); return m; };
function upNext() {
  const a = next().slice(0, 4), off = LIB.noCalls(today()), rt = off ? '' : K.out.routeText(D?.g), few = rt || off || D?.g?.ahead ? 0 : mostOpen(D?.g);
  return `<h2>${a.length && a[0].at < day0() + DAY ? 'Still to come today' : 'Coming up'}</h2>${a.length ? `<ol class="soon">${a.map(x => `<li><time>${esc(x.when)}</time><a href="#${x.go}">${esc(x.t)}</a></li>`).join('')}</ol>` : '<p class="mute">Nothing is scheduled.</p>'}
    <p class="ccrt">${off ? `No cold calls today: ${esc(off)}.` : rt ? `Best order to call${D.g.ahead ? ` on ${esc(K.fmtDate(D.g.day))}` : ''}: ${esc(rt)}.` : few ? `Only ${few} open to call for the rest of today. <a href="#find">Find more</a>` : 'Nobody is open to call for the rest of today.'}</p>`;
}
const place = $('#main');
place.addEventListener('pointermove', e => {
  const box = e.target.closest?.('.dial'); if (!box || !D) { if (place.dataset.tip) { delete place.dataset.tip; K.chart.tip(0, 0, null); $('.dial .hov')?.remove(); } return; }
  const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 400 - 200, y = (e.clientY - r.top) / r.height * 400 - 200, q = Math.hypot(x, y); if (q < 74 || q > 200) { K.chart.tip(0, 0, null); $('.dial .hov')?.remove(); return; }
  const h = Math.floor((Math.atan2(x, -y) / Math.PI * 12 + 36) % 24), open = sum(Object.values(D.g.rows), z => z[h] || 0), ev = D.ev.filter(v => Math.floor(hourOf(v.at)) === h), dn = D.done[h], bits = [open ? `${count(open)} open to call` : '', dn ? `${plural(dn, 'agent job')} done` : '', ...ev.map(v => `${v.t} at ${clock(v.at)}`)].filter(Boolean);
  place.dataset.tip = '1'; K.chart.tip(e.clientX, e.clientY, K.out.hour12(h), bits.join('. ') || 'Nothing planned');
  let s = $('.dial .hov'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('class', 'hov'); $('.dial svg').prepend(s); } s.setAttribute('d', `M${pt(80, h)}L${pt(197, h)}A197 197 0 0 1 ${pt(197, h + 1)}L${pt(80, h + 1)}A80 80 0 0 0 ${pt(80, h)}Z`);
}, { passive: true });
place.addEventListener('pointerleave', () => { if (place.dataset.tip) { delete place.dataset.tip; K.chart.tip(0, 0, null); $('.dial .hov')?.remove(); } });

/* ---------- in the middle: where things stand, a line to Jarvis, and what's being worked on ---------- */
const since = t => { const s = Math.max(0, Math.floor((Date.now() - t) / 1000)); return s < 3600 ? `${Math.floor(s / 60)}:${K.pad(s % 60)}` : `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`; };
function working() {
  const run = Object.entries(FL.F.run), n = FL.loaded() && !run.length ? FL.next() : null, used = FL.used(), lim = FL.limit(), wait = Date.now() < FL.F.wait, ai = K.cap.sample;
  const then = !ai ? K.cap.tried ? 'Claude isn\'t available in this view, so the agents can\'t start anything.' : 'Connecting to Claude.' : used >= lim ? lim ? 'They used all of today\'s own jobs. You can still start any of them yourself.' : 'They don\'t start anything by themselves. You set that to 0.' : wait ? `They try again at ${clock(FL.F.wait)}.` : n ? '' : 'Nothing in line. The next job starts when there is something to do.';
  return `<div class="cchead"><h2>In progress</h2><a href="#setup" data-act="osCat" data-v="agents" class="cells" title="AI jobs the agents started by themselves today" aria-label="${used} of ${lim} AI jobs used today">${lim && lim <= 24 ? `<span aria-hidden="true">${Array.from({ length: lim }, (_, i) => `<i${i < used ? ' class="on"' : ''}></i>`).join('')}</span>` : ''}<b class="num">${used}</b> of ${lim} own jobs today</a></div>
    ${run.length ? `<ul class="runs">${run.map(([id, r]) => { const a = FL.by(id); return `<li>${FL.mark(id)}<p><a href="#${id}">${esc(a.name)}</a> ${esc(r.t)}</p><time data-since="${r.at}">${since(r.at)}</time><i class="flow" aria-hidden="true"></i></li>`; }).join('')}</ul>` : n && !then ? `<ul class="runs"><li class="q">${FL.mark(n.j.a)}<p><a href="#${n.j.a}">${esc(FL.by(n.j.a).name)}</a> ${esc(n.j.say(n.x))}</p><span>Next in line</span></li></ul>` : `<p class="mute ccidle">${esc(then)}</p>`}`;
}
const chips = () => (K.jv.suggestions?.() || []).filter(t => !/everybody doing/.test(t)).slice(0, 3).map(t => `<button type="button" class="chip" data-act="jvAsk" data-go="1" data-q="${esc(t)}">${esc(t)}</button>`).join('');

/* ---------- every agent, a line each ---------- */
function watch() {
  const { all, st } = FL.look(), log = FL.lately(), d0 = day0(), boss = { s: all.length ? 'need' : 'idle', t: all.length ? `${plural(all.length, 'thing')} for you, first from ${FL.by(all[0].a)?.name || nm()}.` : 'Nothing needs you.' };
  return [FL.by('jarvis'), ...FL.TEAM].map(a => {
    const s = a.id === 'jarvis' ? boss : st[a.id], mine = log.filter(x => x.a === a.id), n = mine.filter(x => x.at >= d0).length, q = K.os.QUICK[a.id];
    return `<li class="wl lit" id="dk_${a.id}" data-s="${s.s}" style="--c:${a.c}"><a href="#${a.id}">${lamp(s.s)}${ic(a.id)}<span><b>${esc(a.name)}</b> <small>${esc(a.job)}</small></span></a><p title="${esc(s.t)}">${esc(s.t)}</p><span class="wlg" title="Jobs done in the last two weeks">${columns(byDay(mine.map(x => [x.at, 1])), 70, 18)}</span><b class="num" title="Done today">${n}</b>${q ? `<button class="sm ghost" data-act="osRun" data-id="${a.id}" ${FL.F.run[a.id] ? 'disabled' : ''}>${esc(q[0])}</button>` : '<i></i>'}</li>`;
  }).join('');
}

/* ---------- along the bottom ---------- */
const did = () => { const a = FL.lately().slice(0, 5); return a.length ? `<ul class="did">${FL.did(a, true)}</ul>` : `<p class="mute">${FL.loaded() ? 'Nothing yet. The first jobs start a minute after you open KBP HQ.' : 'Loading…'}</p>`; };
const lastOf = k => { const d = k === 'stock' ? Object.values(S.stock) : k === 'prep' ? Object.values(S.prep).filter(x => !x.kind && x.from !== 'floor') : k === 'fb' ? Object.values(S.prep).filter(x => x.kind === 'fb' || x.kind === 'mail') : []; const x = d.sort((a, b) => (num(b.at) || 0) - (num(a.at) || 0))[0]; if (!x) return null; const n = (x.leads || []).length + (x.owners || []).length; return { at: num(x.at), t: k === 'stock' ? `added ${count(n)}` : k === 'prep' ? `looked up ${n}` : x.kind === 'fb' ? `found ${n} on Facebook` : `wrote ${plural(n, 'email')}` }; };
function autos() {
  const m = K.mailer, rows = S.auto.map(a => { const t = nextAt(a), l = lastOf(a.k); return `<li>${lamp(t ? 'ok' : 'off')}<p><b>${esc(a.name)}</b> <small>${t ? `Next ${esc(word(t))}` : 'Paused'}${l ? `. Last ${esc(l.t)}, ${esc(FL.dayWord(K.ymd(new Date(l.at))))}` : ''}</small></p></li>`; });
  if (m) { const x = m.numbers(); rows.push(`<li>${lamp(x.on ? S.mailer?.pause ? 'warn' : 'work' : 'off')}<p><b>Cold email</b> <small>${x.on ? `${x.sent_today} of ${x.limit_today} sent today` : 'Off. It waits for the mailbox'}</small></p></li>`); }
  if (K.g?.mailOn()) rows.push(`<li>${lamp('ok')}<p><b>Reply check</b> <small>Every 30 minutes${S.inbox.checked ? `. Last ${clock(S.inbox.checked)}` : ''}</small></p></li>`);
  return rows.length ? `<ul class="au">${rows.join('')}</ul>` : '<p class="mute">Loading…</p>';
}
const SVC = [['db', 'Saved data'], ['ai', 'Claude'], ['web', 'Web research'], ['Gmail', 'Gmail'], ['Google Calendar', 'Calendar'], ['Supermetrics Marketing Analytics', 'Meta ads'], ['Google Sheets', 'Google Sheets']];
function perf() {
  const p = K.perf, up = Date.now() - FL.F.up, h = Math.floor(up / 36e5), mem = performance.memory?.usedJSHeapSize, load = p.mid('load'), rows = SVC.filter(([k], i) => i < 2 || p.all[k]?.n).map(([k, t]) => { const x = p.all[k], ms = p.mid(k); return `<div><dt>${t}</dt><dd>${x?.ms.length > 1 ? curve(x.ms, 96, 20) : '<i></i>'}<b class="num">${ms == null ? 'not used yet' : took(ms)}</b></dd></div>`; });
  const bad = sum(Object.values(p.all), x => x.bad), n = sum(Object.values(p.all), x => x.n);
  return `<dl class="pf">${rows.join('')}</dl><p class="mute small">${[load == null ? '' : `Loaded in ${took(load)}`, `${count(K.os.records())} records in memory`, mem ? `${Math.round(mem / 1048576)} MB used` : '', up < MIN ? 'opened just now' : `open for ${h ? `${h} h ` : ''}${Math.floor(up / MIN) % 60} min`, bad ? `${bad} of ${count(n)} requests failed` : ''].filter(Boolean).join(', ')}.</p>`;
}

/* ---------- put together ---------- */
/* as many as fit next to the dial, by how many lines each one takes */
const fits = all => { let room = 580; const i = all.findIndex(x => (room -= 20 + 20 * Math.ceil((x.text.length + 8) / 31) + (x.sub ? 20 : 0)) < 0); return i < 0 ? all.length : Math.max(3, i); };
function needs() { const { all } = FL.look(), NEEDN = fits(all); return !FL.loaded() ? '<p class="mute"><span class="spin"></span> Loading…</p>' : all.length ? `<ul class="nlist slim">${all.slice(0, NEEDN).map(FL.needRow).join('')}</ul>${all.length > NEEDN ? `<a class="ccmore" href="#needs">See all ${all.length}</a>` : ''}` : '<p class="mute">Nothing. You\'re caught up.</p>'; }
function view() {
  return `<div class="cc" id="cc"><h1 class="sr">Command center</h1>
  <section class="tape" id="cctape" aria-label="Key numbers"></section>
  <section class="pane ccday" aria-label="Your day"><div class="dial" id="ccdial"><i class="beam" aria-hidden="true"></i><div id="ccface"></div><i class="sweep" aria-hidden="true"></i><div class="dmid"><b class="num" id="cctime"></b><span id="ccdate"></span></div></div><div id="ccsoon"></div></section>
  <section class="pane cccore" aria-label="Now"><div class="ccnow"><p class="cchi" id="cchead" aria-live="polite"></p><p id="ccsay"></p></div>
    <form class="cmdl" id="fltell">${ic('jarvis')}<label class="sr" for="flin">Tell ${esc(nm())} what you want done</label><input id="flin" autocomplete="off" placeholder="Tell ${esc(nm())} what you want done" value="${esc(FL.F.tell || '')}"><button type="submit" class="go sm" aria-label="Send">${ic('up')}</button></form><div class="ccchips" id="ccchips"></div>
    <div id="ccwork"></div><div class="cchead"><h2>Recent activity</h2></div><div id="ccdid"></div></section>
  <section class="pane ccneed"><div class="cchead"><h2>Needs you</h2><a href="#today">Today's work</a></div><div id="ccneeds"></div></section>
  <section class="pane ccteam"><div class="cchead"><h2>Agents</h2><a href="#agents">All agents</a></div><ul class="wls" id="ccwatch"></ul></section>
  <section class="pane ccauto"><div class="cchead"><h2>Automations</h2><a href="#automations">All automations</a></div><div id="ccauto"></div></section>
  <section class="pane ccperf"><div class="cchead"><h2>System performance</h2><button type="button" class="linkbtn" data-act="osPop" data-v="status">Status</button></div><div id="ccperf"></div></section></div>`;
}
function fill() {
  const { all, st } = FL.look(), d = new Date();
  drawTiles(); put($('#ccface'), dial()); $('#ccdial').style.setProperty('--now', `${((hourOf(d) - 12) * 15).toFixed(1)}deg`); put($('#ccsoon'), upNext());
  const t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ .*/, ''), el = $('#cctime'); if (el.textContent !== t) el.textContent = t; put($('#ccdate'), esc(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })));
  put($('#cchead'), esc(FL.headline(st, all.length))); put($('#ccsay'), FL.loaded() ? esc(K.jv.nextMove()) : ''); put($('#ccchips'), chips());
  put($('#ccwork'), working()); put($('#ccneeds'), needs()); put($('#ccwatch'), watch()); if (put($('#ccdid'), did())) news(); put($('#ccauto'), autos()); put($('#ccperf'), perf()); pulse(); if (!asked && FL.loaded()) { asked = true; setTimeout(ask, 400); }
}
let asked = false;
/* a line that just came in lights up once */
let newest = 0;
function news() { const x = FL.loaded() && FL.lately()[0]; if (!x) return; if (newest && x.at > newest) $('#ccdid li')?.classList.add('fresh'); newest = x.at; }
function paint() { if (!$('#cc')) return false; try { fill(); } catch (e) { console.error(e); return false; } return true; }
K.after.push(v => { if (v === 'floor' && $('#cc')) { fill(); $('.dial .sweep').style.animationDelay = `-${new Date().getSeconds()}s`; } });

/* the clock turns with the minute, and then the saved data is asked how fast it is. A job's own time runs every second, but only while there is a job */
const here = () => !document.hidden && S.view === 'floor' && $('#cc');
const ask = () => { const doc = K.cap.db?.doc('meta/settings'); return doc?.get ? K.timed('db', Promise.resolve(doc.get())).then(paint, () => {}) : null; };
const minute = () => setTimeout(() => { minute(); if (!here()) return; paint(); ask(); }, 60040 - Date.now() % 60e3); minute();
let beat = 0;
const pulse = () => { const on = Object.keys(FL.F.run).length > 0 && here(); if (on && !beat) beat = setInterval(() => { for (const t of $$('[data-since]')) t.textContent = since(Number(t.dataset.since)); if (!Object.keys(FL.F.run).length || !here()) { clearInterval(beat); beat = 0; } }, 1000); };
document.addEventListener('visibilitychange', () => { if (here()) paint(); });
K.center = { view, paint, next, nextAt, runsOn, timesOf, word, onClock, lastOf, byDay, lastDays, columns, curve, since };
});
