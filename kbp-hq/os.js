/* KBP HQ, the system around the screens: the eight sections and their tabs, search and commands, the lights that say how
   everything is doing, the notes that wait, how this device likes to see it, and how one screen turns into the next.
   A module for app.js, loaded after the team. It changes no data. What it shows is counted or measured, never made up. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function os(K) {
'use strict';
const { S, LIB, $, $$, esc, num, plural, today, toast } = K, FL = K.floor, root = document.documentElement, MIN = 60e3;
const ic = (n, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`, lamp = s => `<i class="lamp" data-s="${s}" aria-hidden="true"></i>`;
const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), jv = () => FL.by('jarvis').name;
const took = ms => ms == null ? '' : ms < 950 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(ms < 9950 ? 1 : 0)} s`;
/* changes what's inside an element only when it differs, and gives the keyboard its place back */
const was = new WeakMap();
function put(el, html) {
  if (!el || (was.get(el) === html && el.firstChild)) return false;
  const a = el.contains(document.activeElement) ? document.activeElement : null, k = a && (a.id ? '#' + CSS.escape(a.id) : a.getAttribute('href') ? `[href="${CSS.escape(a.getAttribute('href'))}"]` : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '');
  was.set(el, html); el.innerHTML = html; if (k) { try { el.querySelector(k)?.focus({ preventScroll: true }); } catch { /* gone */ } }
  return true;
}

/* ---------- the sections ---------- */
const SEC = [
  { id: 'dash', name: 'Dashboard', icon: 'dash', tabs: [['floor', 'Command center'], ['needs', 'Needs you'], ['today', 'Today\'s work']] },
  { id: 'agents', name: 'AI Agents', icon: 'agents', tabs: [['agents', 'All agents']] },
  { id: 'projects', name: 'Projects', icon: 'projects', tabs: [['projects', 'Overview'], ['clients', 'Clients'], ['leads', 'Leads'], ['outbound', 'Call list'], ['find', 'Find leads'], ['inbox', 'Replies'], ['audit', 'Ad plans']] },
  { id: 'auto', name: 'Automations', icon: 'auto', tabs: [['automations', 'Overview'], ['email', 'Email'], ['groups', 'Facebook'], ['texts', 'Texts']] },
  { id: 'intel', name: 'Intelligence', icon: 'intel', tabs: [['jarvis', 'Jarvis'], ['insights', 'Insights'], ['memory', 'Memory']] },
  { id: 'numbers', name: 'Analytics', icon: 'numbers', tabs: [['dashboard', 'Overview'], ['revenue', 'Revenue'], ['engine', 'Outreach results']] },
  { id: 'files', name: 'Files', icon: 'files', tabs: [['files', 'Files']] },
  { id: 'setup', name: 'Settings', icon: 'setup', tabs: [['setup', 'Settings']] }];
const secOf = v => SEC.find(s => s.tabs.some(t => t[0] === v)) || (FL.by(v) ? SEC[1] : SEC[0]);
for (const s of SEC) for (const [v] of s.tabs) if (!K.VIEWS.includes(v)) K.VIEWS.push(v);
const badge = v => { try { return v === 'needs' ? FL.look().all.length : v === 'groups' ? K.groups?.onUs().length || 0 : v === 'texts' ? (K.texts?.onUs().length || 0) + (K.texts?.fresh().length || 0) : v === 'inbox' ? K.jv.replied().length : 0; } catch { return 0; } };

/* back and forward inside KBP HQ only, so it never takes the page around it along */
const H = { past: [], next: [], jump: false };
function leave(from, to) { if (from === to) return; if (H.jump) { H.jump = false; return; } H.past.push(from); H.past = H.past.slice(-60); H.next = []; }
let then = null; // what to do once the screen it belongs to is drawn
const go = (v, f) => { if (location.hash.slice(1) === v) { f?.(); return; } then = f ? { v, f } : null; location.hash = '#' + v; };
const hop = (a, b) => { const v = a.pop(); if (v == null) return; b.push(S.view); H.jump = true; go(v); };

function bar(v) {
  const s = secOf(v), a = v !== 'jarvis' && FL.by(v), on = FL.HOME[v] && FL.HOME[v] !== 'jarvis' ? FL.by(FL.HOME[v]) : null;
  const hist = `<button type="button" class="ib hist" data-act="osBack" ${H.past.length ? '' : 'disabled'} aria-label="Back" title="Back">${ic('back')}</button><button type="button" class="ib hist fwd" data-act="osFwd" ${H.next.length ? '' : 'disabled'} aria-label="Forward" title="Forward">${ic('right')}</button>`;
  if (a) return `${hist}<h2><a href="#agents">AI Agents</a><span aria-hidden="true">/</span>${esc(a.name)}</h2><nav class="bartabs only" aria-label="AI Agents"><a href="#agents">All agents</a></nav>
    <nav class="barend dock" aria-label="Go to an agent">${FL.TEAM.map(x => `<a href="#${x.id}" title="${esc(x.name)}, ${esc(x.job.toLowerCase())}" aria-label="${esc(x.name)}" ${x.id === v ? 'aria-current="page"' : ''} style="--c:${x.c}">${ic(x.id)}<i class="lamp" data-s="${FL.look().st[x.id].s}"></i></a>`).join('')}</nav>`;
  return `${hist}<h2${s.tabs.length < 2 ? ' class="solo"' : ''}>${esc(s.name)}</h2>${s.tabs.length > 1 ? `<nav class="bartabs" aria-label="${esc(s.name)}">${s.tabs.map(([k, t]) => { const n = badge(k); return `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${esc(k === 'jarvis' ? jv() : t)}${n ? ` <b>${n}</b>` : ''}</a>`; }).join('')}</nav>` : ''}${on ? `<div class="barend"><a class="byline" href="#${on.id}" style="--c:${on.c}">${ic(on.id)}<span>${esc(on.name)} works here</span></a></div>` : ''}`;
}

/* ---------- how everything is doing ---------- */
/* one line for each thing KBP HQ needs. s: ok, warn, bad, off (never set up, so no trouble) or info (still starting) */
function services() {
  const cap = K.cap, c = S.cal || {}, p = K.perf, on = K.g?.on(), mail = K.g?.mailOn(), ready = FL.loaded(), ads = K.ads?.clients() || [], linked = ads.filter(x => x.ad), last = Math.max(0, ...linked.map(x => num(x.ads?.at) || 0)), META = 'Supermetrics Marketing Analytics';
  const starting = !cap.tried && !S.noDb, err = Object.entries(FL.F.err).find(([, e]) => Date.now() - e.at < 30 * MIN), full = FL.F.full && Date.now() < FL.F.wait;
  return [
    { k: 'db', name: 'Saved data', ...(S.noDb ? { s: 'bad', t: 'Saving is off in this view' } : S.dbErr ? { s: 'bad', t: 'Lost the connection. Reload the page.' } : S.slow ? { s: 'warn', t: 'Taking a while to load' } : ready ? { s: 'ok', t: `${records().toLocaleString('en-US')} records in memory` } : { s: 'info', t: 'Loading' }), ms: p.mid('db') ?? p.mid('load') },
    { k: 'ai', name: 'Claude', ...(cap.sample ? full ? { s: 'warn', t: `At your plan's limit. The agents try again ${clock(FL.F.wait)}` } : { s: 'ok', t: `${cap.web ? 'Can search the web' : 'No web search in this view'}. ${FL.used()} of ${FL.limit()} own jobs today` } : starting ? { s: 'info', t: 'Connecting' } : { s: 'bad', t: 'Not available in this view' }), ms: p.mid('ai') ?? p.mid('web') },
    { k: 'gmail', name: 'Gmail', ...(!cap.mcp ? { s: 'off', t: 'Not available in this view' } : mail ? c.mailErr ? { s: 'warn', t: c.mailErr } : { s: 'ok', t: S.inbox.checked ? `Checked for answers ${clock(S.inbox.checked)}` : 'Connected' } : { s: 'off', t: 'Not connected yet' }), ms: p.mid('Gmail') },
    { k: 'cal', name: 'Google Calendar', ...(!cap.mcp ? { s: 'off', t: 'Not available in this view' } : on ? c.err ? { s: 'warn', t: c.err } : { s: c.at ? 'ok' : 'info', t: c.at ? `Read ${clock(c.at)}` : 'Reading' } : { s: 'off', t: 'Not connected yet' }), ms: p.mid('Google Calendar') },
    { k: 'meta', name: 'Meta ads', ...(linked.length ? { s: 'ok', t: `${plural(linked.length, 'ad account')} linked${last ? `, read ${K.ymd(new Date(last)) === today() ? clock(last) : K.fmtDate(last)}` : ''}` } : { s: 'off', t: 'No client ad account linked yet' }), ms: p.mid(META) },
    { k: 'team', name: 'Agents', ...(err ? { s: 'warn', t: `${FL.by(err[0])?.name || 'An agent'}: ${err[1].t}` } : S.mailer?.pause && K.mailer?.on() ? { s: 'warn', t: `Cold email stopped. ${S.mailer.pause.why}` } : { s: ready ? 'ok' : 'info', t: ready ? `${plural(FL.TEAM.length + 1, 'agent')} on duty` : 'Starting' }) }];
}
const records = () => K.leads().length + ['clients', 'tasks', 'tickets', 'sends', 'events', 'desk', 'floor', 'prep', 'stock', 'campaigns', 'suppress'].reduce((n, c) => n + Object.keys(S[c] || {}).length, 0);
function health(all = services()) {
  const bad = all.filter(x => x.s === 'bad'), warn = all.filter(x => x.s === 'warn'), wait = all.some(x => x.s === 'info' && x.k !== 'cal');
  return bad.length ? { s: 'bad', t: bad.length > 1 ? `${bad.length} services down` : `${bad[0].name} is down` } : warn.length ? { s: 'warn', t: warn.length > 1 ? `${warn.length} things to check` : `Check ${warn[0].k === 'team' ? 'the agents' : warn[0].name}` } : wait ? { s: 'info', t: 'Starting' } : { s: 'work', t: 'All systems normal' };
}
/* the four time zones most leads are in, and whether a call is fine there this minute */
function zones() {
  const off = LIB.noCalls(today()), q = K.out?.queue().zones || {};
  return ['ET', 'CT', 'MT', 'PT'].map(k => { const m = LIB.zoneClock(k).min, ok = !off && m >= 480 && m < 1200 && q[k] > 0; return { k, t: LIB.fmtMin(m), ok, n: q[k] || 0, why: ok ? `${plural(q[k], 'business', 'businesses')} open to call in ${LIB.ZONE[k].name} time` : off ? `No cold calls today: ${off}` : `Nobody open to call in ${LIB.ZONE[k].name} time` }; });
}
function line(all, hp) {
  const sv = k => all.find(x => x.k === k), one = (k, name) => { const x = sv(k), t = k === 'db' || k === 'ai' ? took(x.ms) : x.s === 'ok' && /\d/.test(x.t) ? /\d+:\d\d [AP]M/.exec(x.t)?.[0] || '' : x.s === 'off' ? 'off' : ''; return `<button type="button" data-act="osPop" data-v="status" title="${esc(x.name)}: ${esc(x.t)}">${lamp(x.s === 'work' ? 'ok' : x.s)}${name}${t ? ` <time>${t}</time>` : ''}</button>`; };
  return `${one('db', 'Data')}${one('ai', 'Claude')}${one('gmail', 'Gmail')}${one('cal', 'Calendar')}${one('meta', 'Meta')}<span class="far">${esc(plural(FL.used(), 'AI job'))} of ${FL.limit()} today</span>
    <div class="zones" aria-label="Time where your leads are">${zones().map(z => `<span title="${esc(z.why)}">${lamp(z.ok ? 'ok' : 'off')}${z.k} <time>${z.t}</time></span>`).join('')}</div>`;
}
/* the block under the sections: a light for everybody, and what's going on in a sentence */
function fleet(st, all) {
  const run = Object.entries(FL.F.run), up = K.center?.next()?.[0], boss = all.length ? 'need' : 'idle', n = Object.values(st).filter(x => x.s === 'work').length;
  const say = run.length ? `<b>${esc(FL.by(run[0][0]).name)}</b> ${esc(run[0][1].t)}${run.length > 1 ? `, and ${run.length - 1} more` : ''}` : !FL.loaded() ? 'Starting up' : up ? `<b>Next, ${esc(up.when)}</b> ${esc(up.t)}` : 'Nothing else planned today';
  return `<span class="fleetdots" role="img" aria-label="${n ? plural(n, 'agent') + ' working' : 'No agent is working'}">${[boss, ...FL.TEAM.map(a => st[a.id].s)].map(s => `<i data-s="${s}"></i>`).join('')}</span><p>${say}</p>`;
}

/* ---------- everything around the screen, changed in place ---------- */
const P = { pop: '', by: null, zones: 0 };
function paint(v = S.view) {
  const { all, st } = FL.look(), s = secOf(v), sv = services(), hp = health(sv), n = all.length, b = $('#osstat');
  for (const a of $$('#nav a, #tabbar a')) { const on = a.dataset.sec === s.id || (a.dataset.sec === 'intel' && v === 'jarvis'); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  const cur = $('#nav a[aria-current]'), pill = $('#navpill'); if (cur && pill) { const y = `translateY(${cur.offsetTop}px)`; if (pill.style.transform !== y) { if (!pill.style.transform) { pill.style.transition = 'none'; requestAnimationFrame(() => { pill.style.transition = ''; }); } pill.style.transform = y; } }
  if (put($('#osbar'), bar(v))) { const t = $('.bartabs [aria-current]'); if (t) t.parentElement.scrollLeft = t.offsetLeft - 60; }
  if (b.dataset.t !== hp.s + hp.t) { b.dataset.t = hp.s + hp.t; b.innerHTML = `${lamp(hp.s)}<span>${esc(hp.t)}</span>`; b.setAttribute('aria-label', `System status: ${hp.t}`); }
  for (const el of $$('.flcount')) { const t = n > 99 ? '99+' : String(n || ''); if (el.textContent !== t) el.textContent = t; el.hidden = !n; }
  $('#osbell').setAttribute('aria-label', n ? `Notifications, ${n} waiting` : 'Notifications, none waiting');
  put($('#osline'), line(sv, hp)); put($('#fleet'), fleet(st, all));
  for (const el of $$('.jvname')) if (el.textContent !== jv()) el.textContent = jv();
  for (const [q, t] of [['#osme b', (S.me || 'K')[0]], ['#osme span', S.me], ['#mename', S.me], ['#meagency', S.settings.agency], ['.mewho>b', (S.me || 'K')[0]]]) { const el = $(q); if (el && el.textContent !== t) el.textContent = t; }
  if (P.pop === 'status' || P.pop === 'needs') put($('#pop'), POP[P.pop]());
  hand(); boot();
}
/* the mark is a small clock: 24 hours, noon on top */
function hand() { const d = new Date(), a = `rotate(${((d.getHours() * 60 + d.getMinutes() - 720) / 4).toFixed(1)} 16 16)`; for (const h of $$('.emblem .hand')) if (h.getAttribute('transform') !== a) h.setAttribute('transform', a); const sky = (h => h < 5 || h > 20 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk')(d.getHours()); if (root.dataset.sky !== sky) root.dataset.sky = sky; }

/* ---------- small windows: status, notifications, profile ---------- */
const POP = {
  status: () => { const all = services(), hp = health(all); return `<h3>${esc(hp.t)}</h3><p class="popsub">Open since ${esc(clock(FL.F.up))}. Times are the usual wait for an answer, measured here.</p>${all.map(x => `<div class="svc">${lamp(x.s)}<b>${esc(x.name)}</b><span>${took(x.ms)}</span><small>${esc(x.t)}</small></div>`).join('')}<div class="popmenu"><a href="#setup" data-act="osCat" data-v="links">${ic('link')}<span>Connections</span></a></div>`; },
  needs: () => { const all = FL.look().all; return `<h3>${all.length ? `${plural(all.length, 'thing')} ${all.length === 1 ? 'needs' : 'need'} you` : 'Nothing needs you'}</h3>${all.length ? `<ul class="nlist slim">${all.slice(0, 5).map(FL.needRow).join('')}</ul><div class="popmenu"><a href="#needs">${ic('list')}<span>See ${all.length > 5 ? `all ${all.length}` : 'the list'}</span></a></div>` : `<p class="popsub">${esc(K.jv.nextMove())}</p>`}`; }
};
function close(back) {
  if (!P.pop) return false; const el = P.pop === 'me' ? $('#mepop') : $('#pop'); el.hidden = true; if (P.pop !== 'me') { el.innerHTML = ''; was.delete(el); }
  P.by?.setAttribute('aria-expanded', 'false'); if (back) P.by?.focus({ preventScroll: true }); P.pop = ''; return true;
}
function pop(k, by) {
  if (P.pop === k) { close(true); return; } close();
  const el = k === 'me' ? $('#mepop') : $('#pop'); if (k !== 'me') { put(el, POP[k]()); el.setAttribute('aria-label', k === 'needs' ? 'Notifications' : 'System status'); }
  el.style.right = `${Math.max(8, innerWidth - by.getBoundingClientRect().right - (k === 'me' ? 0 : 60))}px`; el.hidden = false; P.pop = k; P.by = by; by.setAttribute('aria-expanded', 'true');
}
document.addEventListener('pointerdown', e => { if (P.pop && !e.target.closest('.pop, #osstat, #osbell, #osme, .osline, #modalwrap')) close(); });
document.addEventListener('click', e => { if (P.pop && e.target.closest('.pop a, .pop [data-act=jvGo]')) setTimeout(close); });

/* ---------- search and commands ---------- */
const FIND = { list: [], i: 0, back: null, set: [] };
const acts = () => {
  const c = K.cap, A = (icon, t, run, more = '', words = '') => ({ icon, t, run, more, words }), at = (v, id) => () => go(v, () => $(id)?.focus());
  return [
    A('speak', `Brief me`, () => go('jarvis', () => K.acts.jvBrief()), jv(), 'morning update summary'),
    A('cole', 'Start calling', () => go('outbound'), 'Call list', 'dial outbound'),
    A('plus', 'Add a to-do', at('projects', '#tk_text'), 'Projects', 'reminder task'), A('plus', 'Add a client', () => K.acts.newClient?.(), 'Projects', 'new'),
    A('milo', 'Check for replies', () => { go('inbox'); K.acts.checkReplies(); }, 'Gmail', 'email inbox'),
    ...FL.TEAM.filter(a => QUICK[a.id]).map(a => A(a.id, QUICK[a.id][1], () => begin(a.id), a.name, `run start ${a.job}`)),
    K.mailer?.on() ? A('pause', 'Stop sending cold email', () => K.acts.maOff(), 'Blake', 'pause') : A('play', 'Turn on cold email', () => go('blake'), 'Blake', 'start sending'),
    ...(c.dl ? [A('save', 'Download leads as CSV', () => K.exportCsv(), 'Files', 'export spreadsheet'), ...(K.acts.rvFile ? [A('sheet', 'Download revenue as Excel', () => K.acts.rvFile({}), 'Files', 'export books')] : [])] : []),
    ...CATS().map(([k, t, icon]) => A(icon, t, () => { K.sections.cat(k); go('setup'); }, 'Settings', 'setup options preferences')),
    A('full', document.fullscreenElement ? 'Leave full screen' : 'Full screen', () => K.acts.shFull(), 'View'), A('rail', root.hasAttribute('data-rail') ? 'Show the whole sidebar' : 'Collapse the sidebar', () => K.acts.osRail(), 'View')
  ];
};
const CATS = () => K.sections?.CATS || [];
/* a job somebody can start with one press, and what the button says */
const QUICK = { skye: ['Find 10', 'Find 10 businesses'], reese: ['Look up 5', 'Look up the next 5 leads'], wren: ['Write 5', 'Write 5 cold emails'], hunter: ['Search now', 'Search for owners asking for help'], cleo: ['Make 2 ads', 'Make two ads for the next lead'], ada: ['Check ads', 'Check every client\'s ads'], sunny: ['Write update', 'Write a client update'], mia: ['Make 3 posts', 'Make three posts'] };
function begin(id) {
  const a = FL.by(id); if (FL.F.run[id]) { toast(`${a.name} is busy: ${FL.F.run[id].t}`); return; }
  const j = K.desks.begin(id, ''); if (!j || j.err) { toast(j?.err || `${a.name} has nothing to start right now.`, true); return; }
  Promise.resolve(j.run()).catch(e => { console.error(e); toast(e?.message || 'That didn\'t work.', true); });
}
const match = (t, q) => { const s = String(t || '').toLowerCase(); if (!q) return 1; if (s === q) return 9; if (s.startsWith(q)) return 7; if (s.includes(' ' + q)) return 5; if (q.length > 1 && s.includes(q)) return 3; const w = q.split(/\s+/); return w.length > 1 && w.every(x => s.includes(x)) ? 2 : 0; };
function results(raw) {
  const q = raw.trim().toLowerCase(), out = [], top = (a, n) => a.filter(x => x.n > 0).sort((x, y) => y.n - x.n).slice(0, n), group = (g, a) => { if (a.length) out.push({ g, a, n: Math.max(...a.map(x => x.n || 0)) }); };
  const screens = SEC.flatMap(s => s.tabs.map(([v, t]) => ({ icon: s.icon, t: s.tabs.length > 1 ? (v === 'jarvis' ? jv() : t) : s.name, more: s.tabs.length > 1 ? s.name : 'Section', run: () => go(v), n: Math.max(match(t, q), match(s.name, q) - 1) })));
  const team = [FL.by('jarvis'), ...FL.TEAM].map(a => ({ icon: a.id, t: a.name, more: a.job, run: () => go(a.id), n: Math.max(match(a.name, q), match(a.job, q) - 1, match(a.does, q) - 3) }));
  const todo = acts().map(a => ({ ...a, n: Math.max(match(a.t, q), match(a.more, q) - 2, match(a.words, q) - 2) }));
  if (!q) { group('Go to', SEC.map(s => ({ icon: s.icon, t: s.name, more: '', run: () => go(s.tabs[0][0]) }))); group('Do', acts().slice(0, 8)); return out; }
  const ask = { icon: 'jarvis', t: `Ask ${jv()}: ${raw.trim()}`, more: '', run: () => go('jarvis', () => K.acts.jvAsk({ q: raw.trim() })) }, talk = (/\s\S+\s/.test(q) || /\?$/.test(q)) && ![...screens, ...team, ...todo].some(x => x.n >= 7);
  group('Clients', top(Object.values(S.clients).map(c => ({ icon: 'projects', t: c.name, more: c.status, run: () => K.openDrawer('client', c.id), n: match(c.name, q) + 1 })).filter(x => x.n > 1), 5));
  if (q.length > 1) { const d = q.replace(/\D/g, ''); group('Leads', top(K.leads().map(l => ({ icon: 'user', t: l.name, more: [l.town, l.status || 'Not called'].filter(Boolean).join(' · '), run: () => K.openDrawer('lead', l.id), n: Math.max(match(l.name, q), match(l.town, q) - 3, match(l.askFor, q) - 1, d.length > 3 && K.digits(l.phone).includes(d) ? 8 : 0) + (l.log?.length ? .5 : 0), sc: 0 })).filter(x => x.n >= 1), 7)); }
  group('Go to', top([...screens, ...team], 6)); group('Do', top(todo, 6));
  if (q.length > 1) group('Settings', top(FIND.set.map(x => ({ icon: 'setup', t: x.t, more: x.name, run: () => K.sections.show(x.k, x.t), n: match(x.t, q) })), 4));
  group('To-dos', top(K.jv.myTasks().map(t => ({ icon: 'check', t: t.text, more: K.fmtDate(t.due), run: () => go('projects'), n: match(t.text, q) })), 4));
  out.sort((a, b) => b.n - a.n); // what fits best comes first, whatever kind of thing it is
  out[talk ? 'unshift' : 'push']({ g: jv(), a: [ask] }); return out;
}
function drawFind() {
  const groups = results($('#findin').value); let i = 0; FIND.list = groups.flatMap(g => g.a); FIND.i = Math.min(FIND.i, Math.max(0, FIND.list.length - 1));
  $('#finds').innerHTML = groups.map(g => `<p>${esc(g.g)}</p>${g.a.map(x => { const n = i++; return `<button type="button" class="fi" role="option" id="fi${n}" data-act="osPick" data-i="${n}" tabindex="-1" aria-selected="${n === FIND.i}">${ic(x.icon, '')}<span>${esc(x.t)}</span><small>${esc(x.more || '')}</small></button>`; }).join('')}`).join('');
  $('#findin').setAttribute('aria-activedescendant', 'fi' + FIND.i);
}
function pick(i) { FIND.i = i; for (const b of $$('.fi')) b.setAttribute('aria-selected', b.id === 'fi' + i); $('#fi' + i)?.scrollIntoView({ block: 'nearest' }); $('#findin').setAttribute('aria-activedescendant', 'fi' + i); }
function find(on = true) {
  const w = $('#findwrap'); if (on === !w.hidden) return; close();
  if (on) { FIND.back = document.activeElement; FIND.i = 0; FIND.set = K.sections?.every() || []; $('#findin').value = ''; w.hidden = false; drawFind(); $('#findin').focus(); } else { w.hidden = true; $('#finds').innerHTML = ''; if (FIND.back?.isConnected && FIND.back !== document.body) FIND.back.focus({ preventScroll: true }); }
}
const run = i => { const x = FIND.list[i]; if (!x) return; find(false); x.run(); };
document.addEventListener('input', e => { if (e.target.id === 'findin') { FIND.i = 0; drawFind(); } });
$('#findwrap').addEventListener('pointerdown', e => { if (e.target.id === 'findwrap') { e.preventDefault(); find(false); } });
document.addEventListener('pointermove', e => { if (!$('#findwrap').hidden && e.pointerType === 'mouse' && (e.movementX || e.movementY)) { const b = e.target.closest?.('.fi'); if (b && Number(b.dataset.i) !== FIND.i) { FIND.i = Number(b.dataset.i); for (const x of $$('.fi')) x.setAttribute('aria-selected', x === b); } } }, { passive: true });
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName), openFind = !$('#findwrap').hidden;
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if ($('#modalwrap').hidden) find(!openFind); return; }
  if (openFind) {
    const n = FIND.list.length, to = { ArrowDown: (FIND.i + 1) % n, ArrowUp: (FIND.i - 1 + n) % n }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); find(false); } else if (to != null && n) { e.preventDefault(); pick(to); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); run(FIND.i); } else if (e.key === 'Tab') e.preventDefault();
    return;
  }
  if (e.key === 'Escape' && P.pop) { e.preventDefault(); e.stopImmediatePropagation(); close(true); return; }
  if (typing || S.open || !$('#modalwrap').hidden) return;
  if (e.key === '/' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); find(); }
  else if (e.altKey && /^Digit[1-8]$/.test(e.code)) { e.preventDefault(); go(SEC[Number(e.code[5]) - 1].tabs[0][0]); }
}, true);
if (/Mac|iPhone|iPad/.test(navigator.platform)) $('#oskey').textContent = '⌘ K';

/* ---------- from one screen to the next ---------- */
const still = () => root.hasAttribute('data-still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
const order = v => { const s = secOf(v); return SEC.indexOf(s) * 100 + Math.max(0, s.tabs.findIndex(t => t[0] === v)) + (FL.by(v) ? 1 + FL.TEAM.findIndex(a => a.id === v) : 0); };
let from = null, mouse = false; // where the ring of the agent that was pressed stood
document.addEventListener('click', e => { mouse = e.detail > 0; const a = e.target.closest?.('a[href^="#"]'), r = a?.closest('.ag')?.querySelector('.print') || a?.querySelector('.print'); from = r ? r.getBoundingClientRect() : null; }, true);
function enter(a, v) {
  const f = then?.v === v ? then.f : null; then = null; if (f) f(); else if (mouse && a !== v && !S.open) $('#main').focus({ preventScroll: true }); // so the arrow and page keys scroll what was just opened
  if (a === v || still() || document.hidden) { from = null; return; }
  const box = $('#main .view'); if (!box?.animate) return; let kids = [...box.children].filter(x => !x.classList.contains('sr')); if (kids.length === 1) kids = [...kids[0].children];
  const same = secOf(a) === secOf(v), d = order(v) > order(a) ? 1 : -1, h = innerHeight, ring = $('#agprint'), r = from && ring?.getBoundingClientRect(), EASE = 'cubic-bezier(.2,.8,.2,1)';
  if (r?.width) { // the ring that was pressed grows into the head of the workspace, and the rest follows
    ring.animate([{ transformOrigin: '0 0', transform: `translate(${from.left - r.left}px,${from.top - r.top}px) scale(${from.width / r.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 480, easing: EASE });
    kids = [...kids[0].children].filter(x => x !== ring).concat(kids.slice(1));
  }
  from = null;
  kids.slice(0, 14).forEach((k, i) => { if (k.getBoundingClientRect().top < h) k.animate([{ opacity: 0, transform: same ? `translateX(${d * 18}px)` : 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: i * 26, easing: EASE, fill: 'backwards' }); });
}
/* the light follows the mouse over a plate */
let lit = null, move = null;
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || move) return; const t = e.target, x = e.clientX, y = e.clientY;
  move = requestAnimationFrame(() => { move = null; const c = t.closest?.('.card, .ag, .tk, .lit') || null; if (lit && lit !== c) { lit.style.removeProperty('--mx'); lit.style.removeProperty('--my'); } lit = c; if (!c || still()) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${Math.round(x - r.left)}px`); c.style.setProperty('--my', `${Math.round(y - r.top)}px`); });
}, { passive: true });

/* ---------- how this device likes it ---------- */
const LOOK = { fs: 1, amb: .7, dense: 1, still: false, rail: false }, look = { ...LOOK, ...(() => { try { return JSON.parse(K.lsGet('kbp.look') || '{}'); } catch { return {}; } })() };
function set(k, v) {
  look[k] = v; K.lsSet('kbp.look', JSON.stringify(look));
  if (k === 'still' || k === 'rail') root.toggleAttribute('data-' + k, !!v); else root.style.setProperty('--' + k, v);
}
/* a little grain, so the soft light has no bands in it */
try { const c = document.createElement('canvas'), n = c.width = c.height = 96, x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0, r = 7; i < d.data.length; i += 4) { r = (r * 16807) % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = r % 256; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); root.style.setProperty('--grain', `url(${c.toDataURL()})`); } catch { /* without it */ }

/* ---------- starting up: what really happens, and gone the moment it's done ---------- */
let bootEl = $('#boot');
function boot() {
  if (!bootEl) return; const n = ['leads', 'stock', 'prep', 'clients', 'desk', 'agents', 'tasks', 'people', 'events'], got = n.filter(c => S.loaded[c]).length, over = S.noDb || S.dbErr || S.slow || FL.loaded() && got === n.length;
  put($('#bootlist'), [['Saved data', got / n.length], ['Agents', S.loaded.agents && S.loaded.desk ? 1 : 0], ['Claude', K.cap.tried ? 1 : 0]].map(([t, p]) => `<li ${p >= 1 ? 'class="ok"' : ''}><span>${t}</span><i style="--p:${Math.round(p * 100)}%"></i></li>`).join(''));
  if (!over) return; const el = bootEl; bootEl = null;
  if (still() || !el.animate) { el.remove(); return; }
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-out', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
  $('#os').animate([{ transform: 'scale(.988)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
K.hotMods.os = { save: () => ({ past: H.past, next: H.next }), load: d => { if (Array.isArray(d.past)) H.past = d.past; if (Array.isArray(d.next)) H.next = d.next; bootEl?.remove(); bootEl = null; } };

Object.assign(K.acts, {
  osFind: () => find(true), osPick: d => run(Number(d.i)), osPop: (d, b) => pop(d.v, b.closest('.osline') ? $('#osstat') : b),
  osBack: () => hop(H.past, H.next), osFwd: () => hop(H.next, H.past),
  osRail: () => { set('rail', !look.rail); const b = $('#shrail'), t = look.rail ? 'Show the whole sidebar' : 'Collapse the sidebar'; b.setAttribute('aria-label', t); b.title = t; paint(); },
  osRun: d => begin(d.id), osCat: d => { K.sections.cat(d.v); go('setup'); }
});
addEventListener('hashchange', () => close());
addEventListener('resize', () => { const c = $('#nav a[aria-current]'); if (c) $('#navpill').style.transform = `translateY(${c.offsetTop}px)`; });
setInterval(() => { if (!document.hidden) paint(); }, 20e3); // clocks and lights
K.os = { SEC, secOf, paint, leave, enter, close, find, go, ic, lamp, put, took, clock, services, health, zones, still, look, set, begin, QUICK, records, busy: () => !!P.pop || !$('#findwrap').hidden };
});
