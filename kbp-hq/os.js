/* KBP HQ, the system around the screens: the two pages, the window everything else opens in, search and commands, the
   light that says how everything is doing, and how this device likes to see it.
   A module for app.js, loaded after the team. It changes no data. What it shows is counted or measured, never made up. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function os(K) {
'use strict';
const { S, LIB, $, $$, esc, num, plural, today, toast } = K, FL = K.floor, root = document.documentElement, MIN = 60e3;
const ic = (n, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`, lamp = s => `<i class="lamp" data-s="${s}" aria-hidden="true"></i>`;
const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), jv = () => FL.by('jarvis').name;
const took = ms => ms == null ? '' : ms < 950 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(ms < 9950 ? 1 : 0)} s`;
/* the way to find an element again after what's around it was drawn anew */
const keyOf = a => !a ? '' : a.id ? '#' + CSS.escape(a.id) : a.getAttribute('href') ? `[href="${CSS.escape(a.getAttribute('href'))}"]` : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '';
/* changes what's inside an element only when it differs, and gives the keyboard its place back */
const was = new WeakMap();
function put(el, html) {
  if (!el || (was.get(el) === html && el.firstChild)) return false;
  const k = el.contains(document.activeElement) ? keyOf(document.activeElement) : '';
  was.set(el, html); el.innerHTML = html; if (k) { try { el.querySelector(k)?.focus({ preventScroll: true }); } catch { /* gone */ } }
  return true;
}

/* ---------- two pages, and one window over them for everything else ----------
   The dashboard and "Needs you" stay on the page. Any other screen opens in the window, and closing it leads back to the
   page it was opened from. Screens that belong together are tabs of the same window. */
const PAGES = [['floor', 'Dashboard', 'dash'], ['needs', 'Needs you', 'needs']], isPage = v => PAGES.some(p => p[0] === v);
const SEC = [
  { id: 'jarvis', name: 'Jarvis', icon: 'jarvis', tabs: [['jarvis', 'Chat'], ['memory', 'Memory']] },
  { id: 'leads', name: 'Leads', icon: 'list', tabs: [['outbound', 'Call list'], ['leads', 'All leads'], ['find', 'Find more']] },
  { id: 'clients', name: 'Clients', icon: 'building', tabs: [['clients', 'Clients'], ['audit', 'Ad plans']] },
  { id: 'reach', name: 'Outreach', icon: 'mail', tabs: [['email', 'Email'], ['groups', 'Facebook'], ['texts', 'Texts'], ['inbox', 'Replies']] },
  { id: 'money', name: 'Money', icon: 'money', tabs: [['revenue', 'Revenue'], ['dashboard', 'Numbers'], ['engine', 'Results'], ['insights', 'Insights']] },
  { id: 'files', name: 'Files', icon: 'files', tabs: [['files', 'Files']] },
  { id: 'setup', name: 'Settings', icon: 'setup', tabs: [['setup', 'Settings'], ['automations', 'Automations']] }];
for (const s of SEC) for (const [v] of s.tabs) if (!K.VIEWS.includes(v)) K.VIEWS.push(v);
const secOf = v => SEC.find(s => s.tabs.some(t => t[0] === v)), kind = v => secOf(v)?.id || 'agent', nameOf = s => s.id === 'jarvis' ? jv() : s.name;
const titleOf = v => { const s = secOf(v); return !s ? FL.by(v)?.name || '' : s.tabs[0][0] === v ? nameOf(s) : s.tabs.find(t => t[0] === v)[1]; };
const badge = v => { try { return v === 'groups' ? K.groups?.onUs().length || 0 : v === 'texts' ? (K.texts?.onUs().length || 0) + (K.texts?.fresh().length || 0) : v === 'inbox' ? K.jv.replied().length : 0; } catch { return 0; } };

/* the way back inside the window, to a screen of another kind. Tabs and agents are one press apart, so those don't count */
const H = { past: [], jump: false };
function trail(from, to) {
  if (!from) return; // the first screen after opening the app came from nowhere
  if (isPage(from) || isPage(to)) { H.past = []; H.jump = false; } else if (H.jump) H.jump = false; else if (from !== to && kind(from) !== kind(to)) H.past = [...H.past, from].slice(-20);
}
let then = null; // what to do once the screen it belongs to is drawn
const go = (v, f) => { if (location.hash.slice(1) === v) { f?.(); return; } then = f ? { v, f } : null; location.hash = '#' + v; };
const shut = () => go(S.base);

function bar(v) {
  const s = secOf(v), a = !s && FL.by(v), b = H.past[H.past.length - 1], st = a && FL.look().st;
  return `${b ? `<button type="button" class="ib" data-act="osBack" aria-label="Back to ${esc(titleOf(b))}" title="Back to ${esc(titleOf(b))}">${ic('back')}</button>` : ''}<h2 id="wintitle"${s?.tabs.length > 1 ? ` class="tabbed${s.tabs.some(t => t[1] === s.name) ? ' sr' : ''}"` : ''}>${esc(a ? a.name : nameOf(s))}</h2>${s?.tabs.length > 1 ? `<nav class="bartabs" aria-label="${esc(nameOf(s))}">${s.tabs.map(([k, t]) => { const n = badge(k); return `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${esc(t)}${n ? ` <b>${n}</b>` : ''}</a>`; }).join('')}</nav>` : ''}
    <div class="barend">${a ? `<nav class="dock" aria-label="Go to an agent">${FL.TEAM.map(x => `<a href="#${x.id}" title="${esc(x.name)}, ${esc(x.job.toLowerCase())}" aria-label="${esc(x.name)}" ${x.id === v ? 'aria-current="page"' : ''} style="--c:${x.c}">${ic(x.id)}<i class="lamp" data-s="${st[x.id].s}"></i></a>`).join('')}</nav>` : ''}<button type="button" class="ib" id="osclose" data-act="osClose" aria-label="Close" title="Close (Esc)">${ic('close')}</button></div>`;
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
/* ---------- everything around the screen, changed in place ---------- */
const P = { pop: '', by: null };
function pill() {
  const cur = $('#nav a[aria-current]'), p = $('#navpill'); if (!cur?.offsetWidth) return; const t = `translateX(${cur.offsetLeft}px)`, w = cur.offsetWidth + 'px'; if (p.style.transform === t && p.style.width === w) return;
  if (!p.style.transform) { p.style.transition = 'none'; requestAnimationFrame(() => { p.style.transition = ''; }); } p.style.transform = t; p.style.width = w;
}
function paint(v = S.view) {
  const hp = health(services()), n = K.needs?.count() || 0, b = $('#osstat'), s = hp.s !== 'work' ? hp.s : Object.keys(FL.F.run).length ? 'work' : 'ok';
  for (const a of $$('#nav a, #tabbar a')) { if (a.dataset.page === (v === 'jarvis' && a.closest('#tabbar') ? v : S.base)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  if (!isPage(v) && put($('#osbar'), bar(v))) { const t = $('.bartabs [aria-current]'); if (t) t.parentElement.scrollLeft = t.offsetLeft - 60; }
  if (b.dataset.t !== s + hp.t) { b.dataset.t = s + hp.t; b.innerHTML = `${lamp(s)}${hp.s === 'work' ? '' : `<span>${esc(hp.t)}</span>`}`; b.setAttribute('aria-label', `System status: ${hp.t}`); b.title = hp.t; } // it only speaks up when something is wrong
  for (const el of $$('.flcount')) { const t = n > 99 ? '99+' : String(n || ''); if (el.textContent !== t) el.textContent = t; el.hidden = !n; }
  pill(); put($('#osnote'), K.banner());
  for (const el of $$('.jvname')) if (el.textContent !== jv()) el.textContent = jv();
  for (const [q, t] of [['#osme b', (S.me || 'K')[0]], ['#mename', S.me], ['#meagency', S.settings.agency], ['.mewho>b', (S.me || 'K')[0]]]) { const el = $(q); if (el && el.textContent !== t) el.textContent = t; }
  if (P.pop === 'status') put($('#pop'), POP.status());
  K.shell?.paint(); hand(); boot();
}
/* the mark is a small clock: 24 hours, noon on top */
function hand() { const d = new Date(), a = `rotate(${((d.getHours() * 60 + d.getMinutes() - 720) / 4).toFixed(1)} 16 16)`; for (const h of $$('.emblem .hand')) if (h.getAttribute('transform') !== a) h.setAttribute('transform', a); const sky = (h => h < 5 || h > 20 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk')(d.getHours()); if (root.dataset.sky !== sky) root.dataset.sky = sky; }

/* ---------- two small panes: how everything is doing, and the menu under your letter ---------- */
const POP = {
  status: () => { const all = services(), hp = health(all); return `<h3>${esc(hp.t)}</h3><p class="popsub">Open since ${esc(clock(FL.F.up))}. Times are the usual wait for an answer, measured here.</p>${all.map(x => `<div class="svc">${lamp(x.s)}<b>${esc(x.name)}</b><span>${took(x.ms)}</span><small>${esc(x.t)}</small></div>`).join('')}<div class="popmenu"><button type="button" data-act="osCat" data-v="links">${ic('link')}<span>Connections</span></button><a href="#automations">${ic('auto')}<span>What runs by itself</span></a></div>`; }
};
function close(back) {
  if (!P.pop) return false; const el = P.pop === 'me' ? $('#mepop') : $('#pop'); el.hidden = true; if (P.pop !== 'me') { el.innerHTML = ''; was.delete(el); }
  P.by?.setAttribute('aria-expanded', 'false'); if (back) P.by?.focus({ preventScroll: true }); P.pop = ''; return true;
}
function pop(k, by) {
  if (P.pop === k) { close(true); return; } close();
  const el = k === 'me' ? $('#mepop') : $('#pop'); if (k !== 'me') { put(el, POP[k]()); el.setAttribute('aria-label', 'System status'); }
  el.style.right = `${Math.max(8, innerWidth - by.getBoundingClientRect().right)}px`; el.hidden = false; P.pop = k; P.by = by; by.setAttribute('aria-expanded', 'true');
}
document.addEventListener('pointerdown', e => { if (P.pop && !e.target.closest('.pop, #osstat, #osme, #modalwrap')) close(); });
document.addEventListener('click', e => { if (P.pop && e.target.closest('.pop a, .pop [data-act=osCat]')) setTimeout(close); });

/* ---------- search and commands ---------- */
const FIND = { list: [], i: 0, back: null, set: [] };
const acts = () => {
  const c = K.cap, A = (icon, t, run, more = '', words = '') => ({ icon, t, run, more, words }), at = (v, id) => () => go(v, () => $(id)?.focus());
  return [
    A('speak', `Brief me`, () => go('jarvis', () => K.acts.jvBrief()), jv(), 'morning update summary'),
    A('cole', 'Start calling', () => go('outbound'), 'Leads', 'dial outbound call list'),
    A('plus', 'Add a to-do', at('needs', '#tk_text'), 'Needs you', 'reminder task'), A('plus', 'Add a client', () => K.acts.newClient?.(), 'Clients', 'new'),
    A('milo', 'Check for replies', () => { go('inbox'); K.acts.checkReplies(); }, 'Gmail', 'email inbox'),
    ...FL.TEAM.filter(a => QUICK[a.id]).map(a => A(a.id, QUICK[a.id][1], () => begin(a.id), a.name, `run start ${a.job}`)),
    K.mailer?.on() ? A('pause', 'Stop sending cold email', () => K.acts.maOff(), 'Blake', 'pause') : A('play', 'Turn on cold email', () => go('blake'), 'Blake', 'start sending'),
    ...(c.dl ? [A('save', 'Download leads as CSV', () => K.exportCsv(), 'Files', 'export spreadsheet'), ...(K.acts.rvFile ? [A('sheet', 'Download revenue as Excel', () => K.acts.rvFile({}), 'Files', 'export books')] : [])] : []),
    ...CATS().map(([k, t, icon]) => A(icon, t, () => { K.sections.cat(k); go('setup'); }, 'Settings', 'setup options preferences')),
    A('full', document.fullscreenElement ? 'Leave full screen' : 'Full screen', () => K.acts.shFull(), 'View')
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
  const screens = [...PAGES.map(([v, t, i]) => ({ icon: i, t, more: 'Page', run: () => go(v), n: match(t, q) })), ...SEC.flatMap(s => s.tabs.map(([v, t], i) => ({ icon: s.icon, t: i ? t : v === 'jarvis' ? jv() : t, more: s.tabs.length > 1 && t !== s.name ? nameOf(s) : '', run: () => go(v), n: Math.max(match(t, q), match(s.name, q) - 1) })))];
  const team = [FL.by('jarvis'), ...FL.TEAM].map(a => ({ icon: a.id, t: a.name, more: a.job, run: () => go(a.id), n: Math.max(match(a.name, q), match(a.job, q) - 1, match(a.does, q) - 3) }));
  const todo = acts().map(a => ({ ...a, n: Math.max(match(a.t, q), match(a.more, q) - 2, match(a.words, q) - 2) }));
  if (!q) { group('Go to', [...PAGES.map(([v, t, i]) => ({ icon: i, t, more: '', run: () => go(v) })), ...SEC.map(s => ({ icon: s.icon, t: nameOf(s), more: s.tabs.length > 1 ? s.tabs.map(t => t[1]).filter(t => t !== s.name).join(', ') : '', run: () => go(s.tabs[0][0]) }))]); group('Do', acts().slice(0, 8)); return out; }
  const ask = { icon: 'jarvis', t: `Ask ${jv()}: ${raw.trim()}`, more: '', run: () => go('jarvis', () => K.acts.jvAsk({ q: raw.trim() })) }, talk = (/\s\S+\s/.test(q) || /\?$/.test(q)) && ![...screens, ...team, ...todo].some(x => x.n >= 7);
  group('Clients', top(Object.values(S.clients).map(c => ({ icon: 'building', t: c.name, more: c.status, run: () => K.openDrawer('client', c.id), n: match(c.name, q) + 1 })).filter(x => x.n > 1), 5));
  if (q.length > 1) { const d = q.replace(/\D/g, ''); group('Leads', top(K.leads().map(l => ({ icon: 'user', t: l.name, more: [l.town, l.status || 'Not called'].filter(Boolean).join(' · '), run: () => K.openDrawer('lead', l.id), n: Math.max(match(l.name, q), match(l.town, q) - 3, match(l.askFor, q) - 1, d.length > 3 && K.digits(l.phone).includes(d) ? 8 : 0) + (l.log?.length ? .5 : 0), sc: 0 })).filter(x => x.n >= 1), 7)); }
  group('Go to', top([...screens, ...team], 6)); group('Do', top(todo, 6));
  if (q.length > 1) group('Settings', top(FIND.set.map(x => ({ icon: 'setup', t: x.t, more: x.name, run: () => K.sections.show(x.k, x.t), n: match(x.t, q) })), 4));
  group('To-dos', top(K.jv.myTasks().map(t => ({ icon: 'check', t: t.text, more: K.fmtDate(t.due), run: () => go('needs'), n: match(t.text, q) })), 4));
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
  else if (e.altKey && /^Digit[12]$/.test(e.code)) { e.preventDefault(); go(PAGES[Number(e.code[5]) - 1][0]); }
}, true);
if (/Mac|iPhone|iPad/.test(navigator.platform)) $('#oskey').textContent = '⌘ K';

/* ---------- from one screen to the next ---------- */
const still = () => root.hasAttribute('data-still') || matchMedia('(prefers-reduced-motion:reduce)').matches, EASE = 'cubic-bezier(.2,.8,.2,1)';
const W = { on: false, back: '', at: null, out: null }; // the window: open or not, what had the keyboard before it, where the mouse called it, and its way out
let mouse = false, down = null;
document.addEventListener('click', e => { mouse = e.detail > 0; W.at = mouse ? [e.clientX, e.clientY] : null; }, true);
/* before a screen is drawn: the window opens first, so what goes in it can measure itself */
function frame(from, to) {
  const on = !isPage(to), wrap = $('#winwrap'), page = $('#page'), main = $('#main'), a = document.activeElement; trail(from, to); if (on === W.on) return;
  W.on = on; page.inert = on; // nothing behind the window can be reached
  if (on) { W.back = page.contains(a) ? keyOf(a) : ''; W.out?.cancel(); W.out = null; wrap.hidden = false; return; }
  const end = () => { W.out = null; wrap.hidden = true; main.innerHTML = ''; delete main.dataset.view; };
  if (still() || document.hidden || !wrap.animate) { end(); return; }
  W.out = wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }); $('#win').animate([{ transform: 'none' }, { transform: 'scale(.98)' }], { duration: 150, easing: 'ease-in' });
  W.out.onfinish = () => { const x = W.out; end(); x?.cancel(); };
}
/* after it: the keyboard goes along, and what's new comes in softly */
function enter(from, to) {
  const f = then?.v === to ? then.f : null, on = !isPage(to), opened = on && (!from || isPage(from)), back = !on && from && !isPage(from), box = on ? $('#main') : $('#page'); then = null;
  if (f) f(); else if (S.open || !from) { /* the details on top keep it */ } else if (back) (W.back && box.querySelector(W.back) || box).focus({ preventScroll: true }); else if (on || (mouse && from !== to)) box.focus({ preventScroll: true });
  if (!from || from === to || back || still() || document.hidden || !box.animate) return;
  if (opened) {
    const w = $('#win'), r = w.getBoundingClientRect(), o = W.at ? `${Math.round(W.at[0] - r.left)}px ${Math.round(W.at[1] - r.top)}px` : '50% 30%';
    w.animate([{ opacity: 0, transform: 'scale(.955)', transformOrigin: o }, { opacity: 1, transform: 'none', transformOrigin: o }], { duration: 280, easing: EASE }); $('#winwrap').animate([{ backgroundColor: 'transparent' }, {}], { duration: 220, easing: 'ease-out' }); return;
  }
  const s = secOf(to), i = v => on ? s ? s.tabs.findIndex(t => t[0] === v) : FL.TEAM.findIndex(a => a.id === v) : PAGES.findIndex(p => p[0] === v), same = !on || kind(from) === kind(to), d = i(to) > i(from) ? 1 : -1;
  let kids = [...(box.querySelector('.view')?.children || [])].filter(x => !x.classList.contains('sr')); if (kids.length === 1) kids = [...kids[0].children].filter(x => !x.classList.contains('sr'));
  kids.slice(0, 8).forEach((k, n) => { if (k.getBoundingClientRect().top < innerHeight) k.animate([{ opacity: 0, transform: same ? `translateX(${d * 16}px)` : 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: n * 24, easing: EASE, fill: 'backwards' }); });
}
/* a click beside the window closes it, and so does Escape, once it's out of the field somebody types in */
document.addEventListener('pointerdown', e => { down = e.target; }, true);
$('#winwrap').addEventListener('click', e => { if (e.target.id === 'winwrap' && down === e.target) shut(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || isPage(S.view) || S.open || !$('#modalwrap').hidden || !$('#jvparty').hidden) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && $('#main').contains(e.target)) { e.target.blur(); return; }
  e.preventDefault(); if (!K.jv.quiet()) shut(); // the first one lets Jarvis stop talking
});
/* the light follows the mouse over a plate */
let lit = null, move = null;
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || move) return; const t = e.target, x = e.clientX, y = e.clientY;
  move = requestAnimationFrame(() => { move = null; const c = t.closest?.('.card, .tk, .lit') || null; if (lit && lit !== c) { lit.style.removeProperty('--mx'); lit.style.removeProperty('--my'); } lit = c; if (!c || still()) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${Math.round(x - r.left)}px`); c.style.setProperty('--my', `${Math.round(y - r.top)}px`); });
}, { passive: true });

/* ---------- how this device likes it ---------- */
const LOOK = { fs: 1, amb: .7, dense: 1, still: false }, look = { ...LOOK, ...(() => { try { return JSON.parse(K.lsGet('kbp.look') || '{}'); } catch { return {}; } })() };
function set(k, v) {
  look[k] = v; K.lsSet('kbp.look', JSON.stringify(look));
  if (k === 'still') root.toggleAttribute('data-still', !!v); else root.style.setProperty('--' + k, v);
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
K.hotMods.os = { save: () => ({ past: H.past, base: S.base }), load: d => { if (Array.isArray(d.past)) H.past = d.past; if (isPage(d.base)) S.base = d.base; bootEl?.remove(); bootEl = null; } };

Object.assign(K.acts, {
  osFind: () => find(true), osPick: d => run(Number(d.i)), osPop: (d, b) => pop(d.v, b),
  osBack: () => { const v = H.past.pop(); if (v == null) return; H.jump = true; go(v); }, osClose: shut,
  osRun: d => begin(d.id), osCat: d => { K.sections.cat(d.v); if (S.view === 'setup') K.refresh(); else go('setup'); }
});
addEventListener('hashchange', () => close());
addEventListener('resize', pill); document.fonts?.ready.then(pill);
setInterval(() => { if (!document.hidden) paint(); }, 20e3); // clocks and lights
K.os = { SEC, PAGES, isPage, paint, frame, enter, close, shut, find, go, ic, lamp, put, took, clock, services, health, still, look, set, begin, QUICK, records, busy: () => !!P.pop || !$('#findwrap').hidden };
});
