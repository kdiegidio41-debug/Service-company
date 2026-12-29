/* KBP HQ, the dashboard: the four numbers that matter, and under them the whole team around a live 24-hour dial. Every
   agent says what they're doing, what they need or what they did last, and the line to Jarvis is in the middle.
   It is built once and then changed in place, so nothing jumps while somebody reads or types.
   A module for app.js, loaded after os.js. It changes no data. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function center(K) {
'use strict';
const { S, LIB, $, $$, esc, num, money, plural, today, sum } = K, FL = K.floor, { ic, lamp, put, clock } = K.os, MIN = 60e3, DAY = 864e5, N = 14;
const day0 = (d = new Date()) => { const t = new Date(d); t.setHours(0, 0, 0, 0); return +t; };
const at = (h, m, d = new Date()) => { const t = new Date(d); t.setHours(h, m, 0, 0); return +t; };
const nm = () => FL.by('jarvis').name, count = n => n.toLocaleString('en-US'), WEEK = 7 * DAY;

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
  for (const t of K.jv.myTasks()) { const m = t.due === today() && hm(t.time); if (m) out.push({ at: at(+m[1], +m[2]), t: t.text, kind: 'todo', go: 'needs' }); }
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

/* ---------- the four numbers on top. Each opens what it counts ---------- */
function tiles() {
  const J = K.jv, m = J.mrr(), g = J.goal(), cs = Object.values(S.clients), paying = cs.filter(c => c.status === 'Active').length, trial = cs.filter(c => c.status === 'Trial').length, wk = Date.now() - WEEK;
  const came = sum(Object.values(S.stock).filter(d => num(d.at) > wk), d => (d.leads || []).length) + Object.values(S.leadDocs).filter(l => !l.gone && !l.packed && num(l.createdAt) > wk).length, calls = K.out.calls().filter(c => c.at > wk).length, need = J.target() * 5;
  return [
    { k: 'mrr', href: 'revenue', t: 'Monthly revenue', v: m, f: money, s: `of ${money(g)}`, p: g ? m / g : 0 },
    { k: 'cl', href: 'clients', t: 'Clients', v: paying + trial, s: !trial ? paying ? 'paying' : 'none yet' : paying ? `${paying} paying, ${trial} on trial` : 'on a free trial' },
    { k: 'ca', href: 'outbound', t: 'Calls in the last 7 days', v: calls, s: `of ${count(need)}`, p: need ? calls / need : 0 },
    { k: 'ld', href: 'leads', t: 'Leads', v: K.leads().length, s: came ? `${count(came)} new in 7 days` : 'none new in 7 days' }];
}
/* a number that changed counts over to the new one */
const seen = {};
function roll(el, k, v, f) {
  const from = seen[k]; seen[k] = v; if (from === v || from == null || K.os.still() || document.hidden) { if (el.textContent !== f(v)) el.textContent = f(v); return; }
  const t0 = performance.now(), go = t => { const p = Math.min(1, (t - t0) / 650), e = 1 - (1 - p) ** 3; if (!el.isConnected || seen[k] !== v) return; el.textContent = f(p < 1 ? Math.round(from + (v - from) * e) : v); if (p < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
}
function drawTiles() {
  const box = $('#cctape'), a = tiles(), ok = FL.loaded(); if (!box.children.length) box.innerHTML = a.map(x => `<a class="tk lit" href="#${x.href}" data-k="${x.k}"><span class="tkt">${x.t}</span><b class="num"></b><small></small>${x.p == null ? '' : '<i class="tkp"></i>'}</a>`).join('');
  for (const x of a) { const el = box.querySelector(`[data-k=${x.k}]`), b = el.children[1]; if (ok) roll(b, x.k, x.v, x.f || count); else if (!b.firstChild) b.textContent = '–'; put(el.children[2], ok ? esc(x.s) : ''); el.children[3]?.style.setProperty('--p', ok ? Math.min(1, x.p).toFixed(3) : 0); }
}

/* ---------- the day, noon on top: when the most businesses are open to call, what's planned, and now ---------- */
const pt = (r, h) => { const a = (h - 12) / 12 * Math.PI; return `${(200 + r * Math.sin(a)).toFixed(1)} ${(200 - r * Math.cos(a)).toFixed(1)}`; };
const hourOf = t => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
let D = null;
function dial() {
  const g = K.out.grid(), now = hourOf(Date.now()), open = Array.from({ length: 24 }, (_, h) => sum(Object.values(g.rows), z => z[h] || 0)), top = Math.max(1, ...open); D = { g, open, ev: onClock() };
  const past = h => !g.ahead && h + 1 <= now, tick = f => Array.from({ length: 24 }, (_, h) => f(h) ? `M${pt(h % 6 ? 189 : 184, h)}L${pt(196, h)}` : '').join('');
  const ring = open.map((n, h) => n ? `<path d="M${pt(160, h + .07)}A160 160 0 0 1 ${pt(160, h + .93)}" opacity="${((past(h) ? .14 : .26) + (past(h) ? .16 : .66) * n / top).toFixed(2)}"/>` : '').join('');
  const marks = D.ev.map(e => { const [x, y] = pt(132, hourOf(e.at)).split(' '), old = e.at <= Date.now() ? 'past' : ''; return e.kind === 'run' ? `<circle cx="${x}" cy="${y}" r="4.6" class="${old}"/>` : `<path d="M${x} ${y - 6.500}l6.500 6.500-6.500 6.500-6.500-6.500z" class="${old}"/>`; }).join('');
  const lab = [[12, '12 PM'], [18, '6'], [0, '12 AM'], [6, '6']].map(([h, t]) => { const [x, y] = pt(h % 12 ? 106 : 104, h).split(' '); return `<text x="${x}" y="${Number(y) + 5.500}">${t}</text>`; }).join('');
  return `<svg viewBox="0 0 400 400" aria-hidden="true"><path class="t2" d="${tick(h => h > now)}"/><path class="t1" d="${tick(h => h <= now)}"/><circle class="or" cx="200" cy="200" r="132"/><g class="zn">${ring}</g><g class="lab">${lab}</g><g class="mk">${marks}</g><path class="nowh" d="M${pt(122, now)}L${pt(197, now)}"/></svg>`;
}
const place = $('#page'), noTip = () => { if (place.dataset.tip) { delete place.dataset.tip; K.chart.tip(0, 0, null); $('.dial .hov')?.remove(); } };
place.addEventListener('pointermove', e => {
  const box = e.target.closest?.('.dial'); if (!box || !D) { noTip(); return; }
  const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 400 - 200, y = (e.clientY - r.top) / r.height * 400 - 200, q = Math.hypot(x, y); if (q < 88 || q > 200) { noTip(); return; }
  const h = Math.floor((Math.atan2(x, -y) / Math.PI * 12 + 36) % 24), n = D.open[h], bits = [n ? `${count(n)} open to call${D.g.ahead ? ` on ${K.fmtDate(D.g.day)}` : ''}` : '', ...D.ev.filter(v => Math.floor(hourOf(v.at)) === h).map(v => `${v.t} at ${clock(v.at)}`)].filter(Boolean);
  place.dataset.tip = '1'; K.chart.tip(e.clientX, e.clientY, K.out.hour12(h), bits.join('. ') || 'Nothing planned');
  let s = $('.dial .hov'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('class', 'hov'); $('.dial svg').prepend(s); } s.setAttribute('d', `M${pt(122, h)}L${pt(197, h)}A197 197 0 0 1 ${pt(197, h + 1)}L${pt(122, h + 1)}A122 122 0 0 0 ${pt(122, h)}Z`);
}, { passive: true });
place.addEventListener('pointerleave', noTip);

/* ---------- the team: six groups around the dial, a line for each agent ---------- */
const SIDES = [['email', 'reach', 'sales'], ['ads', 'front', 'money']];
const group = id => { const r = FL.ROOMS.find(x => x.id === id); return `<section class="crew lit" data-room="${id}" style="--c:${r.c}" aria-label="${esc(r.name)}"><h2>${esc(r.name)}</h2><ul id="crew_${id}"></ul></section>`; };
/* what the line says: the job they're on, what they need from you, or the last thing they finished */
function crew(id, st, last) {
  return FL.TEAM.filter(a => a.room === id).map(a => {
    const s = st[a.id], run = FL.F.run[a.id], x = last[a.id], t = run ? run.t : s.s === 'need' ? K.needs.split(s.t)[0] : s.s === 'off' ? 'Switched off' : x ? `${x.t}, ${K.ymd(new Date(x.at)) === today() ? clock(x.at) : FL.dayWord(K.ymd(new Date(x.at)))}` : K.needs.split(s.t)[0];
    return `<li id="dk_${a.id}" data-s="${s.s}"><a class="ar" href="#${a.id}" title="${esc(s.t)}">${ic(a.id)}<span class="arn"><b>${esc(a.name)}</b> <small>${esc(a.job)}</small></span>${run ? `<time data-since="${run.at}">${since(run.at)}</time>` : ''}${lamp(s.s)}<span class="arl">${esc(t)}</span></a></li>`;
  }).join('');
}
/* a fine line from every group to the dial. It lights up under the mouse, while somebody there works, and for a moment
   each time KBP HQ looks whether there is something for them to do */
let drawn = '';
function wires() {
  const eco = $('#eco'), svg = $('#ccwires'), E = eco.getBoundingClientRect(), d = $('#ccdial').getBoundingClientRect(), all = $$('.crew'), side = all[0].getBoundingClientRect().right < d.left; if (!E.width) return;
  const key = side ? [E.width, E.height, d.left, d.top, d.width, ...all.map(t => t.getBoundingClientRect()).flatMap(r => [r.top - E.top, r.height])].map(Math.round).join() : 'none'; if (key === drawn && svg.firstChild) return; drawn = key;
  if (!side) { svg.innerHTML = '<g></g>'; return; }
  const cx = d.left + d.width / 2 - E.left, cy = d.top + d.height / 2 - E.top, R = d.width / 2 * .985; svg.setAttribute('viewBox', `0 0 ${E.width.toFixed(0)} ${E.height.toFixed(0)}`);
  svg.innerHTML = all.map(t => {
    const r = t.getBoundingClientRect(), left = r.right < d.left, x = (left ? r.right : r.left) - E.left, y = r.top + r.height / 2 - E.top, b = Math.atan2(y - cy, Math.abs(x - cx)), a = (z => left ? Math.PI - z : z)(Math.max(-.5, Math.min(.5, b * .8))), ex = cx + R * Math.cos(a), ey = cy + R * Math.sin(a), k = (ex - x) * .55, p = `M${x.toFixed(1)} ${y.toFixed(1)}C${(x + k).toFixed(1)} ${y.toFixed(1)} ${(ex + 34 * Math.cos(a)).toFixed(1)} ${(ey + 34 * Math.sin(a)).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    return `<g data-w="${t.dataset.room}" style="--c:${t.style.getPropertyValue('--c')}"><path d="${p}"/><path class="pulse" d="${p}" pathLength="100"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="2.6"/></g>`;
  }).join('');
}
new ResizeObserver(() => { if ($('#eco')) wires(); }).observe(place);
const check = () => { if (here() && !K.os.still()) for (const p of $$('#ccwires .pulse')) p.animate([{ strokeDashoffset: 100, opacity: .7 }, { strokeDashoffset: 8, opacity: .7 }], { duration: 1500, easing: 'cubic-bezier(.4,.1,.3,1)' }); };

/* ---------- in the middle, under the dial ---------- */
const since = t => { const s = Math.max(0, Math.floor((Date.now() - t) / 1000)); return s < 3600 ? `${Math.floor(s / 60)}:${K.pad(s % 60)}` : `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`; };
function waiting() {
  if (!FL.loaded()) return '<b>Starting up</b><span>Loading your leads, clients and agents</span>';
  const n = K.needs.count(), f = K.needs.first(); return n ? `<b><em class="num">${n}</em> ${n === 1 ? 'thing needs' : 'things need'} you</b><span>First: ${esc(f)}</span>${ic('go')}` : `<b>Nothing needs you</b><span>${esc(K.jv.nextMove())}</span>`;
}
/* who's at work this minute. With nobody at work: what comes next by itself, or why nothing does */
function now() {
  const run = Object.entries(FL.F.run), up = next()[0]; if (!FL.loaded()) return '';
  if (run.length) { const [id, r] = run[0]; return `${lamp('work')}<span><a href="#${id}">${esc(FL.by(id).name)}</a> ${esc(r.t)}${run.length > 1 ? `, and ${run.length - 1} more at work` : ''}</span>`; }
  if (!K.cap.sample) return K.cap.tried ? `${lamp('warn')}<span>Claude isn't available in this view, so the agents can't start anything.</span>` : '';
  if (Date.now() < FL.F.wait && FL.F.full) return `${lamp('warn')}<span>Your Claude plan is at its limit. The agents try again at ${clock(FL.F.wait)}.</span>`;
  return up ? `<span>Runs next: <a href="#${up.go}">${esc(up.t)}</a>, ${esc(up.when)}</span>` : '';
}
const lastOf = k => { const d = k === 'stock' ? Object.values(S.stock) : k === 'prep' ? Object.values(S.prep).filter(x => !x.kind && x.from !== 'floor') : k === 'fb' ? Object.values(S.prep).filter(x => x.kind === 'fb' || x.kind === 'mail') : []; const x = d.sort((a, b) => (num(b.at) || 0) - (num(a.at) || 0))[0]; if (!x) return null; const n = (x.leads || []).length + (x.owners || []).length; return { at: num(x.at), t: k === 'stock' ? `added ${count(n)}` : k === 'prep' ? `looked up ${n}` : x.kind === 'fb' ? `found ${n} on Facebook` : `wrote ${plural(n, 'email')}` }; };

/* ---------- put together ---------- */
function view() {
  return `<div class="cc" id="cc"><h1 class="sr">Dashboard</h1><section class="tape" id="cctape" aria-label="Key numbers"></section>
  <section class="eco" id="eco" aria-label="Your agents"><svg class="wires" id="ccwires" aria-hidden="true"></svg>
    <div class="ecs">${SIDES[0].map(group).join('')}</div>
    <div class="ecm"><div class="dial" id="ccdial"><i class="beam" aria-hidden="true"></i><div id="ccface"></div><i class="sweep" aria-hidden="true"></i><div class="dmid"><b class="num" id="cctime"></b><span id="ccdate"></span></div></div>
      <a class="ccneed" id="ccneed" href="#needs"></a>
      <form class="cmdl" id="fltell">${ic('jarvis')}<label class="sr" for="flin">Tell ${esc(nm())} what you want done</label><input id="flin" autocomplete="off" placeholder="Tell ${esc(nm())} what you want done" value="${esc(FL.F.tell || '')}"><button type="submit" class="go sm" aria-label="Send">${ic('up')}</button></form>
      <p class="ccnow" id="ccnow" role="status"></p></div>
    <div class="ecs">${SIDES[1].map(group).join('')}</div></section></div>`;
}
let asked = false, newest = 0;
function fill() {
  const { all, st } = FL.look(), d = new Date(), log = FL.lately(), last = {}; for (const x of log) last[x.a] = last[x.a] || x;
  drawTiles(); put($('#ccface'), dial()); $('#ccdial').style.setProperty('--now', `${((hourOf(d) - 12) * 15).toFixed(1)}deg`);
  const t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ .*/, ''), el = $('#cctime'); if (el.textContent !== t) el.textContent = t; put($('#ccdate'), esc(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })));
  for (const r of FL.ROOMS) { put($('#crew_' + r.id), FL.loaded() ? crew(r.id, st, last) : FL.TEAM.filter(a => a.room === r.id).map(a => `<li><a class="ar" href="#${a.id}">${ic(a.id)}<span class="arn"><b>${a.name}</b> <small>${a.job}</small></span></a></li>`).join('')); $(`#ccwires [data-w=${r.id}]`)?.toggleAttribute('data-on', FL.TEAM.some(a => a.room === r.id && FL.F.run[a.id])); }
  put($('#ccneed'), waiting()); $('#ccneed').toggleAttribute('data-some', !!all.length); put($('#ccnow'), now()); wires(); beat();
  if (FL.loaded()) { if (newest && log[0]?.at > newest) $('#dk_' + log[0].a)?.classList.add('fresh'); newest = log[0]?.at || 1; if (!asked) { asked = true; setTimeout(ask, 400); } } // work that just came in lights up once
}
function paint() { if (!$('#cc')) return false; try { fill(); } catch (e) { console.error(e); return false; } return true; }

/* the clock turns with the minute, and then the saved data is asked how fast it is. A job's own time runs every second, but only while there is a job */
const here = () => !document.hidden && S.view === 'floor' && !!$('#cc');
const ask = () => { const doc = K.cap.db?.doc('meta/settings'); return doc?.get ? K.timed('db', Promise.resolve(doc.get())).then(() => K.os.paint(), () => {}) : null; };
const minute = () => setTimeout(() => { minute(); if (document.hidden) return; paint(); ask(); }, 60040 - Date.now() % 60e3); minute();
let timer = 0;
const beat = () => { const on = Object.keys(FL.F.run).length > 0 && here(); if (on && !timer) timer = setInterval(() => { for (const t of $$('[data-since]')) t.textContent = since(Number(t.dataset.since)); if (!Object.keys(FL.F.run).length || !here()) { clearInterval(timer); timer = 0; } }, 1000); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
K.views.floor = view;
K.after.push(v => { if (v === 'floor') { const s = $('.dial .sweep'); if (s) s.style.animationDelay = `-${new Date().getSeconds()}s`; } });
K.center = { view, paint, check, next, nextAt, runsOn, timesOf, word, onClock, lastOf, byDay, lastDays, columns, curve, since };
});
