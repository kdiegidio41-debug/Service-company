/* KBP HQ — lead finder, pipeline, cold email, replies, ad plans and client desk.
   Runs as a Claude artifact: data lives in the artifact's shared db, AI comes from
   the `sample` capability, email from the viewer's Gmail connector.
   leadlib.js holds the lead, time zone and calling-hours logic. ads.js (Meta ads per client),
   jarvis.js, outbound.js and dashboard.js add their screens through the K object below. */
{
'use strict';

/* ---------- constants ---------- */
const LIB = window.KBP_LIB;
const { PEOPLE, STATUSES, num, digits, hash, leadId, rowsToLeads } = LIB;
const BOOK = { slug: '8d61c065-c789-4f41-9e32-b52a1f33ec9d', title: 'KBP Agency — leads' }; // the first leads workbook; later ones are listed in meta/books
const GROUPS = [
  { key: 'call', label: 'To call', st: ['Not called', 'No answer', 'Call back'] },
  { key: 'emailed', label: 'Emailed', st: ['Emailed'] },
  { key: 'talking', label: 'Talking', st: ['Replied', 'Booking call'] },
  { key: 'trial', label: 'Free trial', st: ['Free trial'] },
  { key: 'won', label: 'Won', st: ['Sold'] },
  { key: 'lost', label: 'Lost', st: ['Not interested', 'Wrong number'] }
];
const STOP = new Set(['Replied', 'Booking call', 'Free trial', 'Sold', 'Not interested', 'Wrong number']);
const HIGH = /roof|hvac|heat|cool|plumb|electric|remodel|kitchen|bath|landscap|lawn|tree|paint|pest|garage|fence|deck|pool|solar|concrete|paving|mason|siding|gutter|window|floor|clean|junk|pressure|power ?wash|handyman|contract|build|auto|detail|chiro|dent|spa|salon|barber|vet|groom|mov/i;
/* trades where one job is worth enough that a couple of sales can cover our fee and the ad budget */
const BIG = /roof|hvac|heating|cooling|furnace|plumb|electric|remodel|kitchen|bath|cabinet|landscap|hardscap|\btree|paint|fenc|\bdeck|patio|\bpool|solar|concrete|paving|asphalt|mason|siding|garage|epoxy|floor|foundation|waterproof|restor|insulat|build|construct|contractor|\bmov(er|ing)|junk|pest|extermin|wildlife|ceramic|coating|septic|\bdent(al|ist)/i;
const TRADES = ['Roofing', 'HVAC', 'Plumbing', 'Remodeling', 'Mobile detailing', 'Auto detailing', 'Ceramic coating', 'Lawn care', 'Landscaping', 'Tree service', 'House cleaning', 'Carpet cleaning', 'Window cleaning', 'Pressure washing', 'Gutter cleaning', 'Junk removal', 'Pest control', 'House painting', 'Garage door repair', 'Handyman', 'Fencing', 'Chimney sweep', 'Pool service', 'Epoxy garage floors', 'Cabinet refinishing', 'Moving company', 'Dog groomer', 'Barber shop', 'Hair salon', 'Chiropractor', 'Auto repair', 'Deck builder', 'Electrician'];
const CLIENT_ST = ['Trial', 'Active', 'Paused', 'Cancelled'];
const DELIVERABLES = ['Put 2 new ads live', 'Check the ads every Monday and turn off what isn\'t working', 'Make sure every new lead gets a call or text back within an hour', 'Ask which leads turned into jobs', 'Get new job photos or a short video from them', 'Send the monthly report: spend, leads and cost per lead'];
/* what we know about a lead's own Facebook ads, set by hand after a look in Facebook's ad library */
const AD_ST = [['', 'Not checked'], ['none', 'Nothing running'], ['running', 'Running ads']];
const DEF = {
  agency: 'KBP Agency',
  offer: 'Facebook and Instagram ads for local businesses. We make the ads, run them and report the leads, billed monthly',
  price: 300, goal: 2400, dailyCap: 25, mode: 'draft',
  address: '', phone: '', website: '', page: '', bizId: '', // bizId: our Meta business portfolio, so a client can give us access
  deliverables: DELIVERABLES.join('\n'),
  trialDays: 7, callsPerMeeting: 40, meetingsPerClient: 3, jvName: 'Jarvis',
  skip: '' // never-call rules, one per line, like "PA: window, pressure wash"
};
const NUMS = ['price', 'goal', 'dailyCap', 'trialDays', 'callsPerMeeting', 'meetingsPerClient'];
const VIEWS = ['jarvis', 'today', 'dashboard', 'outbound', 'find', 'leads', 'audit', 'email', 'inbox', 'clients', 'setup'];
const COLS = ['leads', 'clients', 'tickets', 'campaigns', 'sends', 'suppress', 'tasks', 'events', 'people', 'stock', 'prep'];
const NEWEST = { stock: 14, prep: 30 }; // batches kept on screen, newest first; a lead someone worked never drops out
const PAGE = 50;

/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = u => (typeof u === 'string' && /^https:\/\//i.test(u.trim())) ? u.trim() : '';
const money = n => '$' + Math.round(n || 0).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const monthKey = () => today().slice(0, 7);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
const plural = (n, w, p) => `${n} ${n === 1 ? w : (p || w + 's')}`;
const fmtDate = t => { if (!t) return ''; const d = typeof t === 'number' ? new Date(t) : new Date(String(t).length === 10 ? t + 'T12:00:00' : t); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const fmtWhen = t => { if (!t) return ''; const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clean = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'id' && typeof v === 'string' && v === o.id) ? undefined : v));
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const emailOk = e => /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(String(e || '').trim());

/* ---------- state ---------- */
const S = {
  leads: {}, clients: {}, tickets: {}, campaigns: {}, sends: {}, suppress: {}, tasks: {}, events: {}, people: {}, memory: [],
  rev: 0, leadDocs: {}, stock: {}, prep: {}, books: [], auto: [], skipN: 0, // S.leads is built from these by mergeLeads
  settings: { ...DEF }, loaded: {}, dbErr: '', noDb: false, slow: false,
  me: lsGet('kbp.me') || '',
  view: 'today',
  f: { q: '', status: 'active', owner: 'all', trade: '', sort: 'score', page: 0, layout: 'list' },
  open: null,
  find: { results: [], busy: false, err: '', sel: {} },
  imp: { sheets: null, busy: false, msg: '', csv: null },
  audit: { leadId: '', name: '', town: '', data: null, busy: false, err: '' },
  mail: { cid: '', busy: false, stop: false, msg: '', aiBusy: false },
  inbox: { threads: [], busy: false, err: '', open: null, thread: null, tri: null, triBusy: false, reply: '', checked: 0 },
  ai: {}
};
const cap = { db: null, mcp: null, sample: null, dl: null, web: false, tried: false };

/* ---------- toasts & dialogs ---------- */
function toast(msg, bad) {
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : '');
  el.textContent = msg;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), bad ? 6500 : 3200);
}
let modalResolve = null;
function ask(title, body, yes = 'Yes', no = 'Cancel') {
  const m = $('#modal');
  m.innerHTML = `<h3>${esc(title)}</h3><p class="mute">${esc(body)}</p><div class="row end"><button data-act="modalNo">${esc(no)}</button><button class="go" data-act="modalYes">${esc(yes)}</button></div>`;
  $('#modalwrap').hidden = false;
  m.querySelector('.go').focus();
  return new Promise(r => { modalResolve = r; });
}
function closeModal(v) { $('#modalwrap').hidden = true; if (modalResolve) { modalResolve(v); modalResolve = null; } }

/* ---------- capabilities ---------- */
async function boot() {
  const use = window.claude?.use;
  if (!use) { S.noDb = true; cap.tried = true; refresh(); return; }
  use('db').then(d => {
    cap.db = d;
    if (!d) { S.noDb = true; refresh(); return; }
    subscribe();
  }).catch(() => { S.noDb = true; refresh(); });
  use('sample').then(async s => {
    cap.sample = s;
    if (s) { try { cap.web = !!(await s.limits())?.webSearch; } catch { cap.web = false; } }
    cap.tried = true; refresh();
  }).catch(() => { cap.tried = true; refresh(); });
  use('mcp').then(m => { cap.mcp = m; catchUp(); refresh(); }).catch(() => {});
  use('downloads').then(d => { cap.dl = d; refresh(); }).catch(() => {});
}

function subscribe() {
  const timer = setTimeout(() => { if (!S.loaded.leads) { S.slow = true; refresh(); } }, 10000);
  for (const c of COLS) {
    const all = cap.db.collection(c), q = NEWEST[c] ? all.orderBy('day', 'desc').limit(NEWEST[c]) : all;
    q.onSnapshot(snap => {
      const m = {};
      for (const d of snap.docs) m[d.id] = { ...d.data(), id: d.id };
      S[c === 'leads' ? 'leadDocs' : c] = m;
      if (c === 'leads' || NEWEST[c]) mergeLeads();
      if (!snap.metadata.fromCache) { S.loaded[c] = true; if (c === 'leads') { clearTimeout(timer); S.slow = false; } }
      hook(c); catchUp();
      refresh();
    }, e => { S.dbErr = e?.code || 'error'; clearTimeout(timer); refresh(); });
  }
  cap.db.doc('meta/settings').onSnapshot(s => {
    S.settings = { ...DEF, ...(s.exists ? s.data() : {}) };
    mergeLeads();
    hook('settings');
    refresh();
  }, () => {});
  cap.db.doc('meta/memory').onSnapshot(s => {
    const f = s.exists ? s.data()?.facts : null;
    S.memory = Array.isArray(f) ? f : [];
    hook('memory');
    refresh();
  }, () => {});
  for (const k of ['books', 'auto']) cap.db.doc('meta/' + k).onSnapshot(s => {
    const list = s.exists ? s.data()?.list : null;
    S[k] = Array.isArray(list) ? list.filter(x => x && typeof x === 'object') : [];
    refresh();
  }, () => {});
}
/* S.leads is every lead: untouched ones from the nightly batches in `stock`, then the worked
   ones, which have their own document in `leads` and win over the batch copy. What the research
   run found (`prep`) fills in blanks: owner, email, website, what to say and the first line of an email. */
let packMemo = {};
function mergeLeads() {
  const skip = String(S.settings.skip || '');
  if (packMemo.src !== S.stock || packMemo.skip !== skip) {
    const rules = LIB.parseSkip(skip), map = {}; let n = 0;
    for (const p of Object.values(S.stock).sort((a, b) => String(a.day || '').localeCompare(String(b.day || ''))))
      for (const l of LIB.unpack(p, p.id)) { if (LIB.skipped(l, rules)) n++; else map[l.id] = l; }
    packMemo = { src: S.stock, skip, map }; S.skipN = n;
  }
  const m = { ...packMemo.map };
  for (const [id, l] of Object.entries(S.leadDocs)) { if (l.gone) delete m[id]; else m[id] = l; }
  for (const d of Object.values(S.prep).sort((a, b) => (num(a.at) || 0) - (num(b.at) || 0))) for (const p of Array.isArray(d.leads) ? d.leads : []) {
    const id = p?.phone ? leadId(p) : '', l = m[id]; if (!l) continue;
    const s = (v, n) => String(v ?? '').trim().slice(0, n);
    m[id] = { ...l, askFor: l.askFor || LIB.askName(s(p.owner, 80)), website: l.website || safeUrl(p.website), email: l.email || (emailOk(p.email) ? s(p.email, 120) : ''), alive: l.alive || (['active', 'unclear', 'closed'].includes(p.alive) ? p.alive : ''),
      opener: l.opener || s(p.line, 300), prep: { at: num(d.at) || 0, facts: s(p.facts, 500), opener: s(p.opener, 500) } };
  }
  S.leads = m; S.rev++;
}
const hook = c => { for (const f of K.data) { try { f(c); } catch (e) { console.error(e); } } };

/* one write at a time per document; returns true/false, never throws */
const wq = {};
function put(path, data, merge) {
  if (!cap.db) return Promise.resolve(false);
  const job = async () => {
    for (let i = 0; i < 4; i++) {
      try {
        const ref = cap.db.doc(path);
        if (merge) await ref.update(data); else await ref.set(data);
        return true;
      } catch (e) {
        if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') { await sleep(700 * (i + 1) + Math.random() * 700); continue; }
        if (e?.code === 'quota_exceeded') toast('The database is full. Delete old leads or sends to make room.', true);
        else toast('Not saved: ' + (e?.message || e?.code || 'error'), true);
        return false;
      }
    }
    toast('Not saved — the database is busy. Try again in a minute.', true);
    return false;
  };
  const p = (wq[path] || Promise.resolve()).then(job, job);
  wq[path] = p;
  return p;
}
const del = path => cap.db ? cap.db.doc(path).delete().then(() => true, e => { toast('Not deleted: ' + (e?.message || e?.code), true); return false; }) : Promise.resolve(false);

function saveDoc(col, id, patch, isNew) {
  const cur = S[col][id];
  const stamp = { updatedAt: Date.now(), updatedBy: S.me || '' };
  if (!cur || isNew || cur.packed) { // the first change to a lead from a batch gives it its own document
    const { packed, ...base } = cur || {};
    const full = { ...base, ...patch, ...stamp, createdAt: cur?.createdAt || Date.now() };
    S[col][id] = { ...full, id };
    if (col === 'leads') { S.leadDocs[id] = S[col][id]; S.rev++; }
    refresh();
    return put(`${col}/${id}`, clean({ ...full, id }), false);
  }
  S[col][id] = { ...cur, ...patch, ...stamp };
  if (col === 'leads') { S.leadDocs[id] = S[col][id]; S.rev++; }
  refresh();
  return put(`${col}/${id}`, clean({ ...patch, ...stamp, id }), true);
}
const saveLead = (id, patch) => saveDoc('leads', id, patch);
/* a lead that is also in a batch, or has a booked call on the calendar, needs a marker or it would come back */
function dropLead(id) {
  const booked = S.leads[id]?.booked, mark = { gone: true, ...(booked ? { booked } : {}) }, stays = !!packMemo.map?.[id] || !!booked;
  delete S.leads[id];
  if (stays) S.leadDocs[id] = { id, ...mark }; else delete S.leadDocs[id];
  S.rev++; refresh();
  return stays ? put('leads/' + id, { ...mark, updatedAt: Date.now(), updatedBy: S.me || '' }, false) : del('leads/' + id);
}
/* takes back the first change to a lead from a batch: its own document goes, the batch copy stays */
function unwork(id) {
  delete S.leadDocs[id];
  mergeLeads(); refresh();
  return (wq['leads/' + id] || Promise.resolve()).then(() => del('leads/' + id));
}
function logLead(id, text, extra = {}, redo = false) {
  const l = S.leads[id]; if (!l) return;
  const old = l.log || [];
  const log = [{ at: redo ? old[0].at : Date.now(), by: S.me || '', text }, ...old.slice(redo ? 1 : 0)].slice(0, 60);
  return saveLead(id, { log, ...extra });
}
/* A different answer within five minutes fixes the last one instead of adding to it, so one phone
   call never counts as two. An entry with a note stays. */
function isRedo(l, text) {
  const x = l.log?.[0];
  return !!x && x.text !== text && /^(Called|Status): /.test(x.text) && !x.text.includes(' — ') && (x.by || '') === (S.me || '') && Date.now() - x.at < 3e5;
}
/* The status menu brings people back on the same day the call buttons do. A day somebody picked stays. */
function setStatus(id, st) {
  const l = S.leads[id]; if (!l) return;
  const text = `Status: ${st}`, redo = isRedo(l, text), was = redo ? { ...l, log: l.log.slice(1) } : l;
  const auto = s => s === 'No answer' ? LIB.retry(was) : s === 'Call back' ? LIB.workday(1) : '';
  const picked = l.next && !(redo && l.next === auto(l.status)) ? l.next : '';
  const next = auto(st) ? (picked > today() ? picked : auto(st)) : st === 'Booking call' ? picked
    : /^(Not called|Not interested|Wrong number)$/.test(st) ? '' : l.next || '';
  const extra = { status: st };
  if (next !== (l.next || '')) { extra.next = next; extra.nextAt = ''; }
  if (!l.owner && S.me && LIB.outcome(text)) extra.owner = S.me;
  if (auto(st)) toast(`Back on your list ${fmtDate(next)}.`);
  return logLead(id, text, extra, redo);
}
function saveSettings(patch) {
  S.settings = { ...S.settings, ...patch };
  refresh();
  return put('meta/settings', clean(S.settings), false);
}

/* ---------- clients and recurring revenue ----------
   Every client change goes through setClient, so a change in monthly revenue is
   recorded as an event: Jarvis reports "+$300 this week" and celebrates it. */
const mrrOf = c => (c && c.status === 'Active' ? num(c.price) || 0 : 0);
const totalMrr = () => sum(Object.values(S.clients), mrrOf);
function mrrEvent(c, delta) {
  if (!delta || !c) return;
  const id = 'e' + rid();
  const ev = { type: 'mrr', delta, clientId: c.id || '', name: c.name || 'A client', status: c.status || '', mrr: totalMrr(), by: S.me || '', at: Date.now() };
  S.events[id] = { ...ev, id };
  put(`events/${id}`, ev, false);
  for (const f of K.mrr) { try { f({ ...ev, id }); } catch (e) { console.error(e); } }
}
function setClient(id, patch, isNew) {
  const was = mrrOf(S.clients[id]);
  const p = saveDoc('clients', id, patch, isNew);
  mrrEvent(S.clients[id], mrrOf(S.clients[id]) - was);
  return p;
}
function removeClient(id) {
  const c = S.clients[id]; if (!c) return Promise.resolve(false);
  const was = mrrOf(c);
  delete S.clients[id];
  if (was) mrrEvent({ ...c, status: 'Deleted' }, -was);
  for (const t of Object.values(S.tickets)) if (t.clientId === id) { delete S.tickets[t.id]; del('tickets/' + t.id); }
  refresh();
  return del('clients/' + id);
}

/* ---------- AI and connectors ---------- */
function aiErr(e) {
  const c = e?.code;
  if (c === 'not_granted') return 'AI isn\'t allowed for this page. Open KBP HQ in Claude and allow it.';
  if (c === 'rate_limited') return 'AI is busy. Wait a minute, then try again.';
  return e?.message || String(c || e);
}
async function askJSON(prompt, web) {
  if (!cap.sample) throw new Error('AI isn\'t available here. Open KBP HQ inside Claude.');
  try { return await cap.sample.json(prompt, web ? { webSearch: true } : {}); } catch (e) { throw new Error(aiErr(e)); }
}
async function askText(prompt) {
  if (!cap.sample) throw new Error('AI isn\'t available here. Open KBP HQ inside Claude.');
  try { return (await cap.sample(prompt)).text; } catch (e) { throw new Error(aiErr(e)); }
}
function mcpErr(e, server) {
  switch (e?.code) {
    case 'server_not_connected': return `${server} isn't connected. Add it in claude.ai Settings → Connectors.`;
    case 'needs_reauth': return `Reconnect ${server} in claude.ai Settings → Connectors.`;
    case 'not_in_manifest': return `${server} was turned off for this page. Turn it back on from the page's connector menu.`;
    case 'approval_required': return `${server} needs your OK. Try again and click Allow.`;
    case 'blocked_by_policy': return `That ${server} action isn't available here.`;
    case 'selection_required': return `Choose which ${server} account to use, then try again.`;
    case 'held_export': return e.message || 'Connectors can\'t run on this copy of the page.';
    case 'server_unavailable': return `${server} didn't answer. Try again in a minute.`;
    case 'tool_error': { const p = payloadOf(e.result), m = p?.error?.message || p?.error || p?.message; return typeof m === 'string' && m ? m.slice(0, 400) : e.message || `${server} turned that down.`; }
    default: return e?.message || e?.code || 'Something went wrong';
  }
}
function payloadOf(r) {
  if (r && typeof r.payload === 'object' && r.payload) return r.payload;
  for (const b of r?.content || []) {
    if (b.type === 'text') { try { const j = JSON.parse(b.text); if (j && typeof j === 'object') return j; } catch { /* not json */ } }
  }
  return r?.payload ?? r;
}
async function tool(server, name, input) {
  if (!cap.mcp) throw new Error(`${server} isn't available here. Open KBP HQ inside Claude.`);
  try { return payloadOf(await cap.mcp.callTool(server, name, input)); } catch (e) { const err = new Error(mcpErr(e, server)); err.code = e?.code; err.result = e?.result && payloadOf(e.result); throw err; }
}
/* a Google Calendar event in the viewer's own time zone (local time, no offset). "free" keeps the time open for other things */
function calendarEvent({ title, date, time, minutes = 30, notes = '', reminders = [60], free = false }) {
  const start = new Date(`${date}T${time}:00`);
  if (isNaN(start)) return Promise.reject(new Error('That date or time isn\'t valid.'));
  const end = new Date(start.getTime() + minutes * 60000);
  const local = d => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
  const input = { summary: title, startTime: local(start), endTime: local(end), overrideReminders: reminders.map(m => ({ method: 'popup', minutes: m })) };
  if (notes) input.description = notes;
  if (free) input.availability = 'AVAILABILITY_FREE';
  return tool('Google Calendar', 'create_event', input);
}

/* ---------- lead logic ---------- */
const leads = () => Object.values(S.leads);
const groupOf = st => GROUPS.find(g => g.st.includes(st)) || GROUPS[0];
function firstName(l) {
  const raw = String(l.askFor || l.ownerName || '').trim();
  const f = raw.split(/[\s(,]/)[0];
  return /^[A-Za-z][a-z'-]{1,}$/.test(f) ? f : 'there';
}
/* how well Meta ads would fit them, 0 to 100: does one job pay for the ads, and will a stranger
   who sees the ad trust the reviews? Businesses with no reviews are the hard sell here. */
const adTrade = l => BIG.test(`${l.trade || ''} ${l.name || ''}`);
function score(l) {
  if (l.alive === 'closed') return 0;
  let s = adTrade(l) ? 24 : HIGH.test(l.trade || '') ? 14 : 8;
  const r = num(l.reviews), g = num(l.rating);
  s += r == null ? 12 : r < 10 ? 4 : r < 25 ? 12 : r < 40 ? 18 : r < 150 ? 28 : r < 400 ? 22 : 10; // the very big ones have an agency
  s += g == null ? 7 : g >= 4.7 ? 16 : g >= 4.4 ? 12 : g >= 4 ? 5 : 0;
  s += l.alive === 'active' ? 12 : l.alive === 'unclear' ? 3 : 7;
  if (digits(l.phone).length >= 10) s += 6;
  if (emailOk(l.email)) s += 4;
  s += l.adSt === 'none' ? 8 : l.adSt === 'running' ? 5 : 3;
  return Math.min(100, Math.round(s));
}
function reasons(l) {
  const out = [], r = num(l.reviews), g = num(l.rating);
  if (l.adSt === 'none') out.push('No Facebook ads running');
  if (l.adSt === 'running') out.push('Already runs Facebook ads');
  if (adTrade(l)) out.push('Bigger jobs, so one sale can cover the ads');
  if (r != null && r >= 40) out.push(`${r} reviews, so strangers will trust the ad`);
  else if (r === 0) out.push('No reviews yet, a harder sell');
  else if (r != null && r < 10) out.push(`Only ${plural(r, 'review')}, a harder sell`);
  if (g != null && r && g < 4.3) out.push(`${g}★, so ads will work less well`);
  if (l.alive === 'active') out.push('Recently active');
  if (l.alive === 'unclear') out.push('Activity unclear, check before calling');
  return out;
}
/* Facebook's public ad library: every ad a business is running right now */
const adLib = (name, pageId) => 'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&' + (pageId ? `view_all_page_id=${encodeURIComponent(pageId)}` : `q=${encodeURIComponent(name || '')}&search_type=keyword_unordered`);
const adWords = l => l.adSt === 'none' ? 'checked, nothing running' : l.adSt === 'running' ? 'running ads now' : 'not checked';
const adToggle = l => `<div class="row adst"><span class="small" style="font-weight:600">Facebook ads now</span><div class="tabs" role="group" aria-label="Facebook ads now">${AD_ST.map(([v, t]) => `<button aria-pressed="${(l.adSt || '') === v}" data-act="adMark" data-id="${esc(l.id)}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
/* is anyone there right now? In their time, with what that means for you */
function when(l) {
  const c = LIB.callState(l), there = `${LIB.fmtMin(c.min)} there`;
  if (c.open) return { open: true, text: `Open, ${LIB.closes(c)}`, there, c };
  if (c.opensIn != null) return { open: false, text: `Opens in ${LIB.fmtSpan(c.opensIn)}`, there, c };
  return { open: false, text: 'Closed for the day', there, c };
}
const whenPill = l => { const w = when(l); return `<span class="pill ${w.open ? 'ok' : ''}">${esc(w.text)} · ${esc(w.there)}</span>`; };
function scoreClass(n) { return n >= 70 ? 'hi' : n >= 50 ? 'mid' : ''; }
function stPill(st) {
  const g = groupOf(st).key;
  const c = { call: '', emailed: 'info', talking: 'pink', trial: 'warn', won: 'ok', lost: 'bad' }[g];
  return `<span class="pill ${c}">${esc(st || 'Not called')}</span>`;
}
let supMemo = { src: null, set: new Set() };
function suppressed(email) {
  if (supMemo.src !== S.suppress) { supMemo = { src: S.suppress, set: new Set(Object.values(S.suppress).map(x => String(x.email || '').toLowerCase())) }; }
  return supMemo.set.has(String(email || '').toLowerCase().trim());
}

/* ---------- rendering control ---------- */
let rq = 0, last = 0, pendMain = false, pendDrawer = false;
const fieldFocused = root => { const a = document.activeElement; return !!(a && root && root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
function refresh() {
  if (rq) return;
  const wait = Math.max(0, 220 - (Date.now() - last));
  rq = setTimeout(() => requestAnimationFrame(flush), wait);
}
function flush() {
  rq = 0; last = Date.now();
  if (fieldFocused($('#main'))) pendMain = true; else { pendMain = false; renderMain(); }
  if (S.open) { if (fieldFocused($('#drawer'))) pendDrawer = true; else { pendDrawer = false; renderDrawer(); } }
  renderNav();
}
document.addEventListener('focusout', () => setTimeout(() => { if ((pendMain || pendDrawer)) refresh(); }, 350));

function renderNav() {
  const cur = S.view === 'today' ? 'jarvis' : S.view;
  for (const a of $$('#nav a')) {
    const v = a.getAttribute('href').slice(1);
    if (v === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const jl = $('#nav a[href="#jarvis"]'), nm = String(S.settings.jvName || '').trim().slice(0, 24) || 'Jarvis';
  if (jl && jl.textContent !== nm) jl.textContent = nm;
  const me = $('#me'); if (me && me.value !== S.me) me.value = S.me;
}
function route() {
  const h = location.hash.slice(1), home = K.views.jarvis ? 'jarvis' : 'today';
  S.view = h === 'today' || h === 'jarvis' ? home : VIEWS.includes(h) ? h : home;
  renderNav();
  $('#nav a[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  renderMain(true);
  window.scrollTo(0, 0);
}
function banner() {
  const out = [];
  if (S.noDb) out.push(`<div class="note warn"><b>Saving is off in this view.</b> Open KBP HQ inside Claude, signed in, so leads and clients save and Brody, Joey and Kris all see the same data.</div>`);
  else if (S.dbErr) out.push(`<div class="note bad"><b>Lost the connection to saved data</b> (${esc(S.dbErr)}). Reload the page.</div>`);
  else if (S.slow) out.push(`<div class="note warn">Saved data is taking a while to load. What you see may be out of date.</div>`);
  if (!S.me) out.push(`<div class="note"><b>Who's using this?</b> Pick your name at the top right, so calls, emails and the daily email limit are logged to you.</div>`);
  return out.length ? `<div class="grid" style="margin-bottom:18px">${out.join('')}</div>` : '';
}
function renderMain(force) {
  // Jarvis patches its chat and numbers in place, so never rebuild it under someone typing
  if (!force && S.view === 'jarvis' && fieldFocused($('#main'))) { pendMain = true; return; }
  pendMain = false;
  const v = { today: vToday, find: vFind, leads: vLeads, audit: vAudit, email: vEmail, inbox: vInbox, clients: vClients, setup: vSetup, ...K.views }[S.view] || vToday;
  let html;
  try { html = (S.view === 'jarvis' ? '' : banner()) + v(); }
  catch (e) { console.error(e); html = `<div class="note bad"><b>This screen hit an error:</b> ${esc(e?.message || e)}. The other tabs still work.</div>`; }
  $('#main').innerHTML = html;
  if (S.view === 'leads') renderLeadRows();
  for (const f of K.after) { try { f(S.view); } catch (e) { console.error(e); } }
}

/* ======================================================================
   TODAY
   ====================================================================== */
function vToday() {
  const st = S.settings, cl = Object.values(S.clients);
  const active = cl.filter(c => c.status === 'Active'), trials = cl.filter(c => c.status === 'Trial');
  const mrr = totalMrr(), goal = num(st.goal) || 2400, price = num(st.price) || 300;
  const need = Math.max(0, Math.ceil((goal - mrr) / price));
  const pct = Math.min(100, goal ? mrr / goal * 100 : 0);
  const all = leads();
  const title = mrr >= goal ? `${money(mrr)} a month. Goal hit.` : `${money(mrr)} a month. ${plural(need, 'more client')} to reach ${money(goal)}.`;
  const counts = GROUPS.map(g => ({ ...g, n: all.filter(l => g.st.includes(l.status || 'Not called')).length }));
  const maxN = Math.max(1, ...counts.map(c => c.n));

  if (!all.length && !cl.length && cap.db && !S.loaded.leads) return loadingCard();
  if (!all.length && !cl.length) {
    return `<div class="hero"><div><h1>Let's get your leads in here.</h1><p class="mute" style="font-size:18px;max-width:60ch">KBP HQ keeps every lead, call, email and client in one place that Kris, Brody and Joey all see. Start with the leads you already have, then let AI find more.</p></div></div>
    <div class="grid g2"><div class="card"><h3>Bring in your leads sheet</h3><p class="mute">Pulls every lead from your “KBP Agency — leads” sheet: names, phones, reviews, ratings, who owns them and their call status.</p><a href="#find" class="pill pink" style="text-decoration:none;font-size:15px;padding:8px 14px">Go to Import →</a></div>
    <div class="card"><h3>Find new businesses with AI</h3><p class="mute">Pick a trade and a town. AI searches the web for businesses that are open, well liked and worth running Facebook ads for.</p><a href="#find" class="pill pink" style="text-decoration:none;font-size:15px;padding:8px 14px">Find leads →</a></div></div>`;
  }

  return `
  <section class="hero">
    <div>
      <p class="mute" style="font-weight:600;margin-bottom:8px">${esc(st.agency)} · monthly recurring revenue</p>
      <h1>${esc(title)}</h1>
      <div class="meter" style="margin-top:16px" role="img" aria-label="${Math.round(pct)}% of goal"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p class="mute small" style="margin-top:8px">${plural(active.length, 'active client')} · ${plural(trials.length, 'free trial')} · ${money(price)} per client</p>
    </div>
    <div class="card">
      <h3>Pipeline</h3>
      <div class="bars">${counts.map(c => `<div class="bar${c.key === 'won' ? ' hot' : ''}"><span>${esc(c.label)}</span><span><i style="width:${(c.n / maxN * 100).toFixed(1)}%"></i></span><b>${c.n}</b></div>`).join('')}</div>
    </div>
  </section>
  ${todayBody()}`;
}
/* the working lists: who to call, follow-ups, client work (also shown under Jarvis) */
function todayBody() {
  const st = S.settings, cl = Object.values(S.clients), all = leads();
  if (!all.length && !cl.length) return cap.db && !S.loaded.leads ? loadingCard() : '';
  const callNext = (K.callQueue ? K.callQueue().list : all.filter(l => groupOf(l.status || 'Not called').key === 'call' && (!l.next || l.next <= today()))
    .filter(l => !S.me || !l.owner || l.owner === S.me)
    .sort((a, b) => score(b) - score(a))).slice(0, 8);
  const due = all.filter(l => l.next && l.next <= today() && !['won', 'lost'].includes(groupOf(l.status).key)).sort((a, b) => (a.next > b.next ? 1 : -1)).slice(0, 8);
  const emailDue = Object.values(S.campaigns).reduce((t, c) => t + dueList(c).length, 0);
  const sentToday = Object.values(S.sends).filter(x => x.by === S.me && ymd(new Date(x.at)) === today()).length;
  const mk = monthKey(), dl = delivList();
  const clientWork = cl.filter(c => c.status === 'Active' || c.status === 'Trial').map(c => {
    const done = Object.values(c.checks?.[mk] || {}).filter(Boolean).length;
    return { c, done, of: dl.length, open: Object.values(S.tickets).filter(t => t.clientId === c.id && t.status !== 'Done').length };
  });
  return `
  <div class="grid g4" style="margin-bottom:8px">
    ${stat('Calls to make', all.filter(l => groupOf(l.status || 'Not called').key === 'call' && (!l.next || l.next <= today())).length.toLocaleString('en-US'), '#leads')}
    ${stat('Follow-ups due', due.length, '#leads')}
    ${stat('Emails ready to send', emailDue, '#email')}
    ${stat(`Emails sent today${S.me ? ' by ' + S.me : ''}`, `${sentToday} / ${num(st.dailyCap) || 25}`, '#email')}
  </div>
  <div class="grid g2 sec">
    <div>
      <div class="spread" style="margin-bottom:10px"><h2>Open now, call these next</h2><a href="#outbound" class="small">Start calling →</a></div>
      ${callNext.length ? `<div class="list">${callNext.map(leadItem).join('')}</div>` : `<div class="empty"><h3>Nobody to call this minute</h3><p>${all.length ? 'Everyone left on your list is closed right now. The Outbound tab shows when the next ones open.' : 'Import leads or find new ones with AI.'}</p></div>`}
    </div>
    <div>
      <div class="spread" style="margin-bottom:10px"><h2>Follow-ups due</h2></div>
      ${due.length ? `<div class="list">${due.map(leadItem).join('')}</div>` : `<div class="empty"><h3>No follow-ups due</h3><p>Set a “Next follow-up” date on a lead and it shows up here on that day.</p></div>`}
      <div class="spread" style="margin:22px 0 10px"><h2>Client work · ${esc(new Date().toLocaleDateString('en-US', { month: 'long' }))}</h2><a href="#clients" class="small">Clients →</a></div>
      ${clientWork.length ? `<div class="list">${clientWork.map(w => `<div class="item"><span class="score ${w.done >= w.of ? 'hi' : ''}">${w.done}/${w.of}</span><div><button class="linkbtn" data-act="openClient" data-id="${esc(w.c.id)}">${esc(w.c.name)}</button><div class="s">${esc(w.c.status)} · ${money(num(w.c.price))}/mo${w.open ? ` · <b style="color:var(--bad)">${plural(w.open, 'open request')}</b>` : ''}</div></div><span></span></div>`).join('')}</div>` : `<div class="empty"><h3>No clients yet</h3><p>When a lead says yes, open it and click “Make client”.</p></div>`}
    </div>
  </div>`;
}
const loadingCard = () => `<div class="empty"><h3><span class="spin"></span> Loading your leads and clients…</h3></div>`;
const stat = (label, val, href) => `<a class="card" href="${href}" style="text-decoration:none;color:inherit;display:grid;gap:6px"><span class="mute small" style="font-weight:600">${esc(label)}</span><span class="big">${esc(val)}</span></a>`;
function leadItem(l) {
  const sc = score(l), ph = l.phone ? `<a href="tel:${esc(digits(l.phone))}">${esc(l.phone)}</a>` : '';
  return `<div class="item"><span class="score ${scoreClass(sc)}" title="How well Meta ads fit them, 0 to 100">${sc}</span>
    <div><button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button>
    <div class="s">${[esc(l.town), esc(l.trade), l.reviews != null ? esc(l.reviews) + ' reviews' : '', l.rating != null ? esc(l.rating) + '★' : ''].filter(Boolean).join(' · ')}${l.owner ? ' · ' + esc(l.owner) : ''}</div>
    <div class="s">${[ph, esc(when(l).text), l.next ? `next: ${esc(fmtDate(l.next))}` : ''].filter(Boolean).join(' · ')}</div></div>
    <div class="acts">${stPill(l.status || 'Not called')}</div></div>`;
}

/* ======================================================================
   FIND LEADS (AI) + IMPORT
   ====================================================================== */
function vFind() {
  const F = S.find, I = S.imp;
  const aiNote = !cap.tried ? '' : !cap.sample ? `<div class="note warn">AI isn't available in this view. Open KBP HQ inside Claude to use the lead finder.</div>`
    : !cap.web ? `<div class="note warn"><b>Web search is off for your account here,</b> so AI can only answer from memory. That's not reliable for real phone numbers and review counts, so the finder stays off. Use Import below, or open KBP HQ in claude.ai on a computer.</div>` : '';
  const res = F.results;
  return `
  <div class="spread" style="margin-bottom:18px"><div><h1>Find leads</h1><p class="mute" style="max-width:68ch">AI searches the web for local businesses that are <b>still operating</b> and <b>worth running Facebook ads for</b>: owner-run, good reviews, and jobs big enough that one sale can pay for the ads.</p></div></div>
  <div class="grid g2">
    <div class="card">
      <h3>AI lead finder</h3>
      ${aiNote}
      <div class="grid" style="margin-top:10px">
        <div class="grid g2" style="gap:10px">
          <label>Trade<input id="f_trade" list="tradelist" placeholder="Mobile detailing" value="${esc(F.trade || '')}"></label>
          <label>Town, county or zip<input id="f_area" placeholder="Tucson, AZ" value="${esc(F.area || '')}"></label>
        </div>
        <datalist id="tradelist">${TRADES.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
        <div class="grid g2" style="gap:10px">
          <label>How many<select id="f_n">${[5, 10, 15].map(n => `<option ${String(F.n || 10) === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Reviews<select id="f_min">${[[0, 'Any'], [10, '10 or more'], [40, '40 or more']].map(([v, t]) => `<option value="${v}" ${String(F.min ?? 10) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
        <label class="check"><input type="checkbox" id="f_email" ${F.email !== false ? 'checked' : ''}> Look for a public email address too (for cold email)</label>
        <div class="row"><button class="go" data-act="runFind" ${F.busy || !cap.sample || !cap.web ? 'disabled' : ''}>${F.busy ? '<span class="spin"></span> Searching the web… (30–90 s)' : 'Find businesses'}</button></div>
        ${F.err ? `<div class="note bad">${esc(F.err)}</div>` : ''}
        <p class="small mute">Reviews matter because people check them after they see an ad. AI reads public listings and websites and can get a number wrong, so check before you call.</p>
      </div>
    </div>
    <div class="card">
      <h3>Import leads you already have</h3>
      <p class="mute small">From your “KBP Agency — leads” sheet, a CSV file, or one at a time. Leads already in KBP HQ (same phone, or same name and town) are never doubled. Import a tab again to bring over results someone typed in the sheet.</p>
      <div class="row" style="margin:10px 0 14px">
        <button class="dark" data-act="loadSheets" ${I.busy ? 'disabled' : ''}>${I.busy && !I.sheets ? '<span class="spin"></span> Reading the sheet…' : 'Import from my leads sheet'}</button>
        <button data-act="pickCsv">Import a CSV</button><input type="file" id="csvfile" accept=".csv,text/csv" hidden>
        <button data-act="newLead">Add one lead</button>
      </div>
      ${I.sheets ? `<div class="grid" style="gap:8px">${I.sheets.map((s, i) => `<label class="check"><input type="checkbox" data-ch="impSheet" data-i="${i}" ${s.on ? 'checked' : ''}> ${esc(s.name)} <span class="mute small">(${esc(s.rows)} rows${s.hidden ? ', hidden' : ''}${s.have ? ', already here' : ''}${S.books.length ? `, ${esc(s.title)}` : ''})</span></label>`).join('')}
        <div class="row"><button class="go" data-act="runImport" ${I.busy ? 'disabled' : ''}>${I.busy ? '<span class="spin"></span> Importing…' : 'Import checked tabs'}</button></div></div>` : ''}
      ${I.csv ? `<div class="row"><span>${esc(I.csv.name)}: ${plural(I.csv.leads.length, 'lead')} found.</span><button class="go" data-act="runCsv" ${I.busy ? 'disabled' : ''}>Import them</button></div>` : ''}
      ${I.msg ? `<p class="note" style="margin-top:10px">${esc(I.msg)}</p>` : ''}
      <details style="margin-top:12px"><summary>Connect another leads sheet</summary><label style="margin-top:8px">Link to the sheet in Claude<input id="booklink" type="url" placeholder="https://claude.ai/artifact/…" autocomplete="off"></label><button class="sm" data-act="addBook" style="margin-top:8px" ${I.busy ? 'disabled' : ''}>Connect it</button></details>
    </div>
  </div>
  ${res.length ? `<section class="sec"><div class="spread" style="margin-bottom:10px"><h2>${plural(res.length, 'business', 'businesses')} found</h2>
    <div class="row"><button data-act="findAll">Select all new</button><button class="go" data-act="addFound">Add ${Object.values(F.sel).filter(Boolean).length} to leads</button></div></div>
    <div class="list">${res.map((b, i) => foundItem(b, i)).join('')}</div></section>` : ''}`;
}
function foundItem(b, i) {
  const have = !!S.leads[leadId(b)];
  const alive = b.alive === 'active' ? '<span class="pill ok">Active</span>' : b.alive === 'closed' ? '<span class="pill bad">Closed</span>' : '<span class="pill warn">Activity unclear</span>';
  const src = (b.sources || []).map(safeUrl).filter(Boolean).slice(0, 3);
  return `<div class="item">
    <input type="checkbox" aria-label="Select ${esc(b.name)}" data-ch="findSel" data-i="${i}" ${S.find.sel[i] ? 'checked' : ''} ${have ? 'disabled' : ''} style="width:22px;height:22px;min-height:0;accent-color:var(--pink)">
    <div><div class="t">${esc(b.name)} ${have ? '<span class="pill">Already a lead</span>' : ''}</div>
      <div class="s">${[b.town, b.state].filter(Boolean).map(esc).join(', ')} · ${esc(b.trade || '')}${b.reviews != null ? ' · ' + esc(b.reviews) + ' reviews' : ''}${b.rating != null ? ' · ' + esc(b.rating) + '★' : ''}</div>
      <div class="s">${b.phone ? esc(b.phone) : 'no phone found'}${b.email ? ' · ' + esc(b.email) : ''}${safeUrl(b.website) ? ` · <a href="${esc(safeUrl(b.website))}" target="_blank" rel="noopener">website</a>` : ''}${b.fb ? ` · <a href="${esc(b.fb)}" target="_blank" rel="noopener">Facebook page</a>` : ''} · <a href="${esc(adLib(b.name))}" target="_blank" rel="noopener">see their ads</a></div>
      ${b.why ? `<div class="s"><b style="color:var(--ink)">Why:</b> ${esc(b.why)}</div>` : ''}
      ${b.evidence ? `<div class="s">Activity: ${esc(b.evidence)}</div>` : ''}
      ${src.length ? `<div class="s">Sources: ${src.map((u, k) => `<a href="${esc(u)}" target="_blank" rel="noopener">${k + 1}</a>`).join(' ')}</div>` : ''}
    </div>
    <div class="acts">${alive}<span class="score ${scoreClass(score(b))}">${score(b)}</span></div></div>`;
}
async function runFind() {
  const F = S.find;
  F.trade = $('#f_trade').value.trim(); F.area = $('#f_area').value.trim();
  F.n = num($('#f_n').value) || 10; F.min = num($('#f_min').value) ?? 10; F.email = $('#f_email').checked;
  if (!F.trade || !F.area) { toast('Add a trade and a town first.', true); return; }
  F.busy = true; F.err = ''; F.results = []; F.sel = {}; renderMain();
  try {
    F.results = await findBusinesses({ trade: F.trade, area: F.area, n: F.n, min: F.min, email: F.email });
    F.results.forEach((b, i) => { F.sel[i] = !S.leads[leadId(b)] && b.alive !== 'closed'; });
    if (!F.results.length) F.err = 'AI came back with nothing. Try a bigger area or a different trade.';
  } catch (e) { F.err = e.message; }
  F.busy = false; renderMain();
}
/* web search for real, operating businesses that Meta ads could pay off for (also used by Jarvis) */
async function findBusinesses({ trade, area, n = 10, min = 10, email = true }) {
  const known = leads().filter(l => (l.town || '').toLowerCase().includes(area.split(',')[0].toLowerCase().trim())).map(l => l.name).slice(0, 80);
  // search terms can reach outside search providers, so nothing about the agency goes in here
  const prompt = `You research leads for a small agency that runs Facebook and Instagram ads for local businesses.
Find ${n} real local businesses that are operating today.
Trade: ${trade}
Area: ${area}
Look for owner-run businesses that ads could pay off for: ${min ? `${min} or more public reviews, ` : ''}a rating of 4.3 or better, and jobs where one new customer is worth real money.
Rules:
- Use web search. Include only businesses you actually found in search results. Never invent a business, phone number, email, review count or rating.
- Use null for anything you did not find.${email ? ' Include an email only if it is published on their own website or an official listing.' : ' Set email to null.'}
- "alive": "active" only if you saw evidence of activity in the last 6 months (a recent review, a recent social post, a current website, listed hours). "closed" if a listing says permanently closed. Otherwise "unclear". Put that evidence in "evidence".
- "facebook": the full address of their Facebook page, only if you found it.
- Skip national chains and franchises.${known.length ? `\n- Skip these, we already have them (never search for this list): ${known.join('; ')}.` : ''}
- "why": one plain sentence on why ads could pay off for them, from what you found (the jobs they do, their reviews, the area they cover). Never say whether they already run ads. You can't see that.
Return JSON only, in this shape:
{"businesses":[{"name":"","trade":"","town":"","state":"","phone":null,"email":null,"website":null,"facebook":null,"owner_name":null,"reviews":null,"rating":null,"alive":"active","evidence":"","why":"","sources":["https://"]}]}`;
  const out = await askJSON(prompt, true);
  const list = Array.isArray(out?.businesses) ? out.businesses : Array.isArray(out) ? out : [];
  return list.filter(b => b && b.name).map(b => ({
    name: String(b.name).slice(0, 120), trade: String(b.trade || trade).slice(0, 60), town: String(b.town || '').slice(0, 60), state: String(b.state || '').slice(0, 20),
    phone: b.phone ? String(b.phone).slice(0, 30) : '', email: emailOk(b.email) ? String(b.email).trim() : '', website: safeUrl(b.website), fb: safeUrl(b.facebook),
    ownerName: b.owner_name ? String(b.owner_name).slice(0, 60) : '', reviews: num(b.reviews), rating: num(b.rating),
    alive: ['active', 'unclear', 'closed'].includes(b.alive) ? b.alive : 'unclear', evidence: String(b.evidence || '').slice(0, 300), why: String(b.why || '').slice(0, 300),
    sources: Array.isArray(b.sources) ? b.sources.map(String).slice(0, 5) : []
  }));
}
/* adds businesses AI found as leads; returns the ids it added */
function addBusinesses(list, source) {
  const rules = LIB.parseSkip(S.settings.skip), made = [];
  for (const b of list) {
    const id = leadId(b); if (S.leads[id] || LIB.skipped(b, rules)) continue;
    saveDoc('leads', id, { name: b.name, trade: b.trade, town: b.town, state: b.state, phone: b.phone, email: b.email, website: b.website, ownerName: b.ownerName, askFor: b.ownerName, reviews: b.reviews, rating: b.rating, alive: b.alive, evidence: b.evidence, fb: b.fb, why: b.why, sources: b.sources.map(safeUrl).filter(Boolean), status: 'Not called', owner: S.me || '', source }, true);
    made.push(id);
  }
  return made;
}
function addFound() {
  const F = S.find, made = addBusinesses(F.results.filter((b, i) => F.sel[i]), 'AI finder');
  F.sel = {}; toast(`Added ${plural(made.length, 'lead')}.`); renderMain();
}

/* ----- import: the KBP leads workbooks (Claude Docs connector) and CSV ----- */
const docsRead = input => tool('Claude Docs', 'read', input);
const books = () => [BOOK, ...S.books.filter(b => b.slug && b.slug !== BOOK.slug)];
async function openBook(ref) {
  const p = await docsRead({ ref: { object: 'project', id: ref } });
  const node = (p?.files || p?.value?.files || [])[0]?.content?.id, slug = String(p?.frame?.slug || ref);
  if (!node) throw new Error('Couldn\'t open it. Make sure you can open that sheet in Claude.');
  let sheets = p?.workbook?.readSheets?.sheets;
  if (!sheets) {
    const r = await docsRead({ ref: { object: 'node', id: node }, container: { kind: 'project', id: slug }, engine: 'workbook', payload: { kind: 'readSheets' } });
    sheets = (r?.value || r)?.sheets || [];
  }
  return { slug, node, sheets, title: String(p?.value?.name || BOOK.title).slice(0, 120) };
}
async function loadSheets() {
  const I = S.imp, tabs = [], errs = []; I.busy = true; I.msg = ''; renderMain();
  const here = new Set(Object.values(S.stock).map(p => p.label));
  for (const b of books()) {
    try {
      const k = await openBook(b.slug);
      for (const s of k.sheets) {
        if (!s.filledRange) continue;
        const m = /:([A-Z]+)(\d+)$/.exec(s.filledRange), have = here.has(s.name);
        tabs.push({ book: k.slug, node: k.node, title: k.title, name: s.name, lastCol: m ? m[1] : 'N', rows: m ? +m[2] : 0, hidden: !!s.isHidden, have, on: !s.isHidden && !have && !/old|do not call/i.test(s.name) });
      }
    } catch (e) { errs.push(`${b.title || 'A leads sheet'}: ${e.message}`); }
  }
  I.sheets = tabs.length ? tabs : null;
  I.msg = errs.join(' ') || (tabs.length ? '' : 'The sheet has no filled tabs.');
  I.busy = false; renderMain();
}
async function addBook() {
  const ref = $('#booklink')?.value.trim(); if (!ref) { toast('Paste the sheet\'s link first.', true); return; }
  const I = S.imp; I.busy = true; renderMain();
  try {
    const k = await openBook(ref);
    if (books().some(b => b.slug === k.slug)) { I.msg = 'That sheet is already connected.'; I.busy = false; renderMain(); return; }
    S.books = [...S.books, { slug: k.slug, title: k.title }];
    await put('meta/books', { list: S.books });
  } catch (e) { I.msg = e.message; I.busy = false; renderMain(); return; }
  await loadSheets();
}
async function readSheetRows(tab) {
  const rows = [], step = 150;
  for (let start = 1; start <= tab.rows; start += step) {
    const end = Math.min(tab.rows, start + step - 1);
    const r = await docsRead({ ref: { object: 'node', id: tab.node }, container: { kind: 'project', id: tab.book }, engine: 'workbook', payload: { kind: 'readCells', sheet: tab.name, range: `A${start}:${tab.lastCol}${end}` } });
    const obj = (r?.value || r)?.rows || {};
    for (let i = start; i <= end; i++) rows.push(obj[String(i)] || []);
  }
  return rows;
}
/* saves one tab or file as a batch in `stock`, plus a document in `leads` for each row that already
   has a result. Safe to repeat: the batch is replaced, and leads someone worked here are left alone. */
async function saveBatch(rows, { label, day, key, book = '' }) {
  const rules = LIB.parseSkip(S.settings.skip), seen = new Set(), fresh = [], worked = [], n = { added: 0, had: 0, left: 0, failed: 0 };
  for (const l of rows) {
    const id = leadId(l);
    if (seen.has(id)) continue;
    seen.add(id);
    if (LIB.skipped(l, rules)) { n.left++; continue; }
    if (S.leads[id] || S.leadDocs[id]) n.had++; else n.added++;
    if (l.status === 'Not called' && !l.notes) fresh.push(l); else if (!S.leadDocs[id]) worked.push([id, l]);
  }
  for (const [i, p] of LIB.pack(fresh, { label, day, book, at: Date.now(), by: S.me || '' }).entries()) {
    const id = key + (i ? '-' + (i + 1) : '');
    if (!(await put('stock/' + id, clean(p), false))) { n.failed++; continue; }
    S.stock = { ...S.stock, [id]: { ...p, id } };
  }
  mergeLeads(); refresh();
  const at = day < today() ? new Date(day + 'T12:00:00').getTime() : Date.now();
  for (const [id, l] of worked) {
    const log = [{ at, by: l.owner || '', text: `From the sheet: ${l.status}${l.notes ? ' — ' + l.notes.slice(0, 300) : ''}` }];
    if (!(await saveDoc('leads', id, { ...l, log, next: l.status === 'No answer' ? LIB.workday(1) : '' }, true))) n.failed++;
  }
  return n;
}
const doneMsg = n => `${n.failed ? 'Some of it didn\'t save. Try again. ' : ''}Added ${plural(n.added, 'new lead')}${n.had ? `; ${n.had} ${n.had === 1 ? 'was' : 'were'} already here` : ''}${n.left ? `; ${n.left} left out by your never-call rules` : ''}.`;
async function runImport() {
  const I = S.imp, picks = (I.sheets || []).filter(s => s.on);
  if (!picks.length) { toast('Check at least one tab.', true); return; }
  I.busy = true; synced = true; renderMain(); // an import by hand is this visit's catch-up
  const t = { added: 0, had: 0, left: 0, failed: 0 };
  try {
    for (const s of picks) {
      I.msg = `Reading “${s.name}”…`; renderMain();
      const day = LIB.tabDay(s.name), n = await saveBatch(rowsToLeads(await readSheetRows(s), s.name), { label: s.name, day: day || today(), key: day || 'tab-' + hash(s.book + s.name), book: s.title });
      for (const k in t) t[k] += n[k];
    }
    I.msg = doneMsg(t); I.sheets = null; lsSet('kbp.sheet', '1');
  } catch (e) { I.msg = e.message; }
  I.busy = false; renderMain();
}
/* The nightly run saves its list here itself. If today's never arrived, get it from the sheet, once
   per visit, and only in a browser where someone has already imported by hand. */
let synced = false;
async function catchUp() {
  if (synced || !cap.mcp || !S.loaded.stock || !S.loaded.leads || S.imp.busy || lsGet('kbp.sheet') !== '1') return;
  synced = true;
  if (Object.values(S.stock).some(p => String(p.day) >= today())) return;
  await loadSheets();
  if ((S.imp.sheets || []).some(s => s.on)) { for (const s of S.imp.sheets) if (LIB.tabDay(s.name) < today()) s.on = false; }
  if ((S.imp.sheets || []).some(s => s.on)) { await runImport(); toast(S.imp.msg); } else S.imp.sheets = null;
}
function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(v => v === '' ? null : v));
}
async function onCsv(file) {
  if (!file) return;
  const text = await file.text();
  const list = rowsToLeads(parseCSV(text), 'CSV: ' + file.name);
  S.imp.csv = { name: file.name, leads: list };
  S.imp.msg = list.length ? '' : 'No leads found. The file needs a header row with a “Business” column.';
  renderMain();
}
async function runCsv() {
  const I = S.imp; if (!I.csv) return;
  I.busy = true; renderMain();
  I.msg = doneMsg(await saveBatch(I.csv.leads, { label: 'CSV: ' + I.csv.name, day: today(), key: 'csv-' + hash(I.csv.name + I.csv.leads.length) }));
  I.csv = null; I.busy = false; renderMain();
}

/* ======================================================================
   LEADS
   ====================================================================== */
function filtered() {
  const f = S.f, q = f.q.toLowerCase().trim();
  let a = leads();
  if (f.status === 'active') a = a.filter(l => !['won', 'lost'].includes(groupOf(l.status || 'Not called').key));
  else if (f.status.startsWith('g:')) { const g = GROUPS.find(x => x.key === f.status.slice(2)); a = a.filter(l => g.st.includes(l.status || 'Not called')); }
  else if (f.status !== 'all') a = a.filter(l => (l.status || 'Not called') === f.status);
  if (f.owner === 'none') a = a.filter(l => !l.owner); else if (f.owner !== 'all') a = a.filter(l => l.owner === f.owner);
  if (f.trade) a = a.filter(l => (l.trade || '').toLowerCase() === f.trade.toLowerCase());
  if (q) a = a.filter(l => [l.name, l.town, l.trade, l.phone, l.email, l.notes].join(' ').toLowerCase().includes(q));
  const s = f.sort;
  a.sort(s === 'reviews' ? (x, y) => (num(y.reviews) ?? -1) - (num(x.reviews) ?? -1)
    : s === 'new' ? (x, y) => (y.createdAt || 0) - (x.createdAt || 0)
    : s === 'name' ? (x, y) => String(x.name).localeCompare(String(y.name))
    : s === 'next' ? (x, y) => String(x.next || '9999').localeCompare(String(y.next || '9999'))
    : (x, y) => score(y) - score(x));
  return a;
}
function vLeads() {
  const f = S.f, trades = [...new Set(leads().map(l => (l.trade || '').trim()).filter(Boolean))].sort();
  return `
  <div class="spread" style="margin-bottom:16px"><h1>Leads</h1>
    <div class="row"><div class="tabs" role="group" aria-label="Layout"><button aria-pressed="${f.layout === 'list'}" data-act="layout" data-v="list">List</button><button aria-pressed="${f.layout === 'board'}" data-act="layout" data-v="board">Board</button></div>
    <button class="go" data-act="newLead">Add lead</button></div></div>
  <div class="grid g4" style="gap:10px;margin-bottom:14px">
    <label>Search<input id="lq" data-in="q" placeholder="Name, town, phone…" value="${esc(f.q)}"></label>
    <label>Status<select data-ch="fstatus"><option value="active">Open pipeline</option><option value="all">Everything</option>${GROUPS.map(g => `<option value="g:${g.key}">${esc(g.label)}</option>`).join('')}${STATUSES.map(s => `<option value="${esc(s)}">· ${esc(s)}</option>`).join('')}</select></label>
    <label>Owner<select data-ch="fowner"><option value="all">Everyone</option>${PEOPLE.map(p => `<option>${p}</option>`).join('')}<option value="none">Unassigned</option></select></label>
    <label>Trade<select data-ch="ftrade"><option value="">All trades</option>${trades.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
    <label>Sort<select data-ch="fsort"><option value="score">Best fit for ads</option><option value="reviews">Most reviews</option><option value="next">Next follow-up</option><option value="new">Newest</option><option value="name">Name</option></select></label>
  </div>
  <div id="leadrows"></div>`;
}
function renderLeadRows() {
  const box = $('#leadrows'); if (!box) return;
  for (const [k, sel] of [['status', '[data-ch=fstatus]'], ['owner', '[data-ch=fowner]'], ['trade', '[data-ch=ftrade]'], ['sort', '[data-ch=fsort]']]) { const el = $(sel); if (el) el.value = S.f[k]; }
  const a = filtered(), f = S.f;
  if (!leads().length && cap.db && !S.loaded.leads) { box.innerHTML = loadingCard(); return; }
  if (!leads().length) { box.innerHTML = `<div class="empty"><h3>No leads yet</h3><p>Import your sheet or find new ones on the Find leads tab.</p><a href="#find">Find leads →</a></div>`; return; }
  if (f.layout === 'board') {
    box.innerHTML = `<div class="board">${GROUPS.map(g => { const c = a.filter(l => g.st.includes(l.status || 'Not called')); return `<div class="col"><h3><span>${esc(g.label)}</span><span class="mute">${c.length}</span></h3>${c.slice(0, 25).map(l => `<button class="bcard" data-act="openLead" data-id="${esc(l.id)}"><span class="row" style="gap:8px;justify-content:space-between"><b>${esc(l.name)}</b><span class="score ${scoreClass(score(l))}" style="width:32px;height:32px;font-size:13px">${score(l)}</span></span><span class="small mute">${esc(l.town || '')}${l.reviews != null ? ' · ' + esc(l.reviews) + ' reviews' : ''}</span><span class="small">${esc(l.status || 'Not called')}${l.owner ? ' · ' + esc(l.owner) : ''}</span></button>`).join('')}${c.length > 25 ? `<p class="small mute">+${c.length - 25} more in List view</p>` : ''}</div>`; }).join('')}</div>`;
    return;
  }
  const pages = Math.max(1, Math.ceil(a.length / PAGE)); f.page = Math.min(f.page, pages - 1);
  const rows = a.slice(f.page * PAGE, f.page * PAGE + PAGE);
  box.innerHTML = `<p class="small mute" style="margin:0 0 8px">${plural(a.length, 'lead')}${pages > 1 ? ` · page ${f.page + 1} of ${pages}` : ''}</p>
  <div class="scroll"><table class="stack" id="leadtable"><thead><tr><th>Score</th><th>Business</th><th>Phone</th><th>Reviews</th><th>Status</th><th>Owner</th><th>Next</th></tr></thead><tbody>
  ${rows.map(l => `<tr class="click"><td><span class="score ${scoreClass(score(l))}">${score(l)}</span></td>
    <td><button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button><div class="small mute">${esc([l.town, l.trade].filter(Boolean).join(' · '))}</div></td>
    <td>${l.phone ? `<a href="tel:${esc(digits(l.phone))}">${esc(l.phone)}</a>` : ''}</td>
    <td>${l.reviews != null ? esc(l.reviews) : '–'}${l.rating != null ? ` · ${esc(l.rating)}★` : ''}</td>
    <td><select aria-label="Status for ${esc(l.name)}" data-ch="rowStatus" data-id="${esc(l.id)}">${STATUSES.map(s => `<option ${s === (l.status || 'Not called') ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></td>
    <td><select aria-label="Owner for ${esc(l.name)}" data-ch="rowOwner" data-id="${esc(l.id)}"><option value="">–</option>${PEOPLE.map(p => `<option ${p === l.owner ? 'selected' : ''}>${p}</option>`).join('')}</select></td>
    <td>${l.next ? `<span class="${l.next <= today() ? 'pill pink' : ''}">${esc(fmtDate(l.next))}</span>` : ''}</td></tr>`).join('')}
  </tbody></table></div>
  ${pages > 1 ? `<div class="row" style="margin-top:12px"><button data-act="page" data-v="-1" ${f.page === 0 ? 'disabled' : ''}>← Previous</button><button data-act="page" data-v="1" ${f.page >= pages - 1 ? 'disabled' : ''}>Next →</button></div>` : ''}`;
}
addEventListener('claude:export', e => {
  if (S.view !== 'leads') return;
  e.detail.setRows('#leadtable', filtered().map(l => ({ Score: String(score(l)), Business: l.name, Town: l.town || '', Trade: l.trade || '', Phone: l.phone || '', Email: l.email || '', Reviews: String(l.reviews ?? ''), Rating: String(l.rating ?? ''), Status: l.status || '', Owner: l.owner || '', Next: l.next || '', Notes: l.notes || '' })));
});

/* ----- lead drawer ----- */
let lastFocus = null;
function openDrawer(kind, id) {
  lastFocus = document.activeElement;
  S.open = { kind, id };
  $('#drawerwrap').hidden = false;
  renderDrawer();
  $('#drawer').focus?.();
  const first = $('#drawer button, #drawer input'); first?.focus();
}
function closeDrawer() { S.open = null; $('#drawerwrap').hidden = true; $('#drawer').innerHTML = ''; lastFocus?.focus?.(); refresh(); }
function renderDrawer() {
  if (!S.open) return;
  const html = S.open.kind === 'lead' ? dLead(S.open.id) : S.open.kind === 'client' ? dClient(S.open.id) : '';
  $('#drawer').innerHTML = html || '<p>Not found. It may have been deleted.</p><button data-act="closeDrawer">Close</button>';
}
const OBJ = () => {
  const p = money(num(S.settings.price) || 300), free = num(S.settings.trialDays) || 7;
  return [
    ['We tried Facebook ads. They didn’t work.', 'That happens a lot. What were you running, and what happened when somebody clicked? Often it was a boosted post, or people reached out and nobody got back to them that day. I’d want to see what you ran before I say we’d do better.'],
    ['I already boost my posts.', 'A boost usually gets you likes. What we set up asks for one thing, a call or a quote request, and only from people close enough to hire you. Want to see the difference with your own photos?'],
    ['How much is it?', `${p} a month for us, and our work is free for the first ${free} days. The ad budget is separate. It goes on your own card, straight to Facebook, and I’d start around $20 to $30 a day. You can stop it any time.`],
    ['That’s a lot.', 'It can be. What’s one good job worth to you? If a couple of extra jobs a month wouldn’t cover it, I’ll tell you not to do it.'],
    ['We get all our work from word of mouth.', 'That means people like you, and that’s who ads work best for. You can’t turn word of mouth up in a slow month. You can with ads.'],
    ['I’m already too busy.', 'Good problem to have. Are they the jobs you want? We can run ads for just the bigger ones, and turn them off any week you’re full.'],
    ['I already have someone for marketing.', 'Fair. Do they tell you every month what you spent and how many calls came from it? If yes, keep them. If not, let me show you two ads and you can compare.'],
    ['Can you guarantee me leads?', 'No, and I’d be careful with anyone who does. What I can promise is you’ll see every dollar spent and every lead that came in, and you can stop whenever you want.'],
    ['How old are you guys?', 'We’re young, yes. That’s why we’re affordable and quick to answer. Give us a month; if you don’t like what you see, cancel.'],
    ['Just send me an email.', 'Happy to. What’s the best address? I’ll send two ads I’d run for you, so there’s something real to look at. When’s a good time to call after you’ve seen them?'],
    ['I’m busy right now.', 'No problem. Is later today or tomorrow morning better? It takes five minutes.']
  ];
};
function dLead(id) {
  const l = S.leads[id]; if (!l) return '';
  const sc = score(l), rs = reasons(l), camps = Object.values(S.campaigns);
  const seq = l.seq && S.campaigns[l.seq.campaignId];
  const sp = S.ai['script:' + id] || (l.script?.kind === 'ads' ? l.script : null); // older scripts sold something else
  const field = (k, label, type = 'text', extra = '') => `<label>${label}<input type="${type}" data-lf="${k}" data-id="${esc(id)}" value="${esc(l[k] ?? '')}" ${extra}></label>`;
  return `
  <div class="head"><div class="row" style="gap:12px;align-items:flex-start"><span class="score ${scoreClass(sc)}" style="width:52px;height:52px;font-size:20px" title="How well Meta ads fit them, 0 to 100">${sc}</span>
    <div><h2>${esc(l.name)}</h2><p class="mute" style="margin:4px 0 0">${esc([[l.town, l.state].filter(Boolean).join(', '), l.trade, l.source && 'from ' + l.source].filter(Boolean).join(' · '))}</p></div></div>
    <button class="ghost" data-act="closeDrawer" aria-label="Close">Close</button></div>
  ${callTime(l) && l.next >= today() && K.out ? `<div class="card flat spread" style="margin-bottom:14px"><div><b>Booked call: ${esc(K.out.spoken(l.next, l.nextAt))}</b>${l.booked ? `<br><span class="small mute">They picked it on your page${l.booked.from ? `. Came from ${esc(l.booked.from)}` : ''}</span>` : ''}</div>${planOf(l) ? '' : `<a class="pill pink" style="font-size:15px;padding:8px 14px;text-decoration:none" href="#audit" data-act="auditFor" data-id="${esc(id)}">Make their two ads</a>`}</div>` : ''}
  <div class="row" style="margin-bottom:14px">
    ${l.phone ? `<a class="pill pink" style="font-size:16px;padding:8px 14px;text-decoration:none" href="tel:${esc(digits(l.phone))}">Call ${esc(l.phone)}</a>` : ''}
    <a class="pill" href="${esc(adLib(l.name))}" target="_blank" rel="noopener">See their ads</a>
    ${safeUrl(l.fb) ? `<a class="pill" href="${esc(safeUrl(l.fb))}" target="_blank" rel="noopener">Facebook page</a>` : ''}
    ${safeUrl(l.maps) ? `<a class="pill" href="${esc(safeUrl(l.maps))}" target="_blank" rel="noopener">Map</a>` : ''}
    ${safeUrl(l.website) ? `<a class="pill" href="${esc(safeUrl(l.website))}" target="_blank" rel="noopener">Website</a>` : ''}
    ${whenPill(l)}${l.open && l.close ? `<span class="pill">${l.open === '24h' || l.close === '24h' ? 'Listed as open 24 hours' : `Hours ${esc(LIB.fmtMin(LIB.mins(l.open)))}–${esc(LIB.fmtMin(LIB.mins(l.close)))}, their time`}</span>` : ''}
  </div>
  ${adToggle(l)}
  ${rs.length || l.why ? `<div class="card flat" style="margin-bottom:14px">${l.why ? `<p style="margin-top:0"><b>Why call:</b> ${esc(l.why)}</p>` : ''}<div class="chips">${rs.map(r => `<span class="chip">${esc(r)}</span>`).join('')}</div>${l.evidence ? `<p class="small mute" style="margin-bottom:0">Activity seen: ${esc(l.evidence)}</p>` : ''}</div>` : ''}
  ${l.prep?.opener || l.prep?.facts ? `<div class="card flat" style="margin-bottom:14px"><b>Researched for you</b>${l.prep.facts ? `<p>${esc(l.prep.facts)}</p>` : ''}${l.prep.opener ? `<p style="margin-bottom:0"><b>Open with:</b> “${esc(l.prep.opener)}”</p>` : ''}</div>` : ''}
  <div class="kv" style="margin-bottom:14px">
    <label>Status<select data-lf="status" data-id="${esc(id)}">${STATUSES.map(s => `<option ${s === (l.status || 'Not called') ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
    <label>Owner<select data-lf="owner" data-id="${esc(id)}"><option value="">Unassigned</option>${PEOPLE.map(p => `<option ${p === l.owner ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    ${field('next', 'Next follow-up', 'date')}
  </div>
  <h3>Log a call</h3>
  <div class="row" style="margin:8px 0 16px">${[['No answer', 'No answer', 2], ['Call back', 'Call back', 1], ['Booked a meeting', 'Booking call', null], ['Not interested', 'Not interested', null], ['Wrong number', 'Wrong number', null]].map(([t, st, d]) => `<button class="sm" data-act="quickLog" data-id="${esc(id)}" data-st="${esc(st)}" data-d="${d ?? ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <label>Notes<textarea data-lf="notes" data-id="${esc(id)}" placeholder="What they said, who to ask for, best time to call…">${esc(l.notes || '')}</textarea></label>
  <details style="margin-top:14px"><summary>Contact details</summary><div class="kv" style="margin-top:10px">
    ${field('name', 'Business name')}${field('askFor', 'Ask for')}${field('phone', 'Phone', 'tel')}${field('email', 'Email', 'email')}${field('website', 'Website', 'url')}${field('fb', 'Facebook page', 'url')}${field('town', 'Town')}${field('state', 'State')}${field('trade', 'Trade')}${field('reviews', 'Reviews', 'number', 'min="0"')}${field('rating', 'Rating', 'number', 'min="0" max="5" step="0.1"')}
  </div></details>
  <section class="sec"><div class="spread"><h3>Call script</h3><button class="sm" data-act="aiScript" data-id="${esc(id)}" ${S.ai['busy:' + id] || !cap.sample ? 'disabled' : ''}>${S.ai['busy:' + id] ? '<span class="spin"></span> Writing…' : sp ? 'Rewrite with AI' : 'Write with AI'}</button></div>
    ${sp ? `<div class="grid" style="gap:10px;margin-top:10px">
      <div class="card"><b>Open with</b><p>${esc(sp.opener)}</p></div>
      <div class="card"><b>The pitch</b><p>${esc(sp.pitch)}</p></div>
      ${Array.isArray(sp.questions) && sp.questions.length ? `<div class="card"><b>Ask</b><ul>${sp.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
      <div class="card"><b>Close</b><p>${esc(sp.close)}</p></div>
      <div class="card"><b>Voicemail (under 20 seconds)</b><p>${esc(sp.voicemail)}</p></div></div>` : `<p class="mute small">AI writes an opener from what we know about this lead, plus a voicemail.</p>`}
    <details style="margin-top:10px"><summary>Answers to common pushback</summary>${OBJ().map(([q, a]) => `<p><b>“${esc(q)}”</b><br>${esc(a)}</p>`).join('')}
      <div class="row" style="margin-top:8px"><input id="objq" placeholder="They said something else? Type it"><button class="sm" data-act="aiObj" data-id="${esc(id)}" ${cap.sample ? '' : 'disabled'}>Ask AI</button></div>
      ${S.ai['obj:' + id] ? `<p class="pre" style="margin-top:8px">${esc(S.ai['obj:' + id])}</p>` : ''}</details>
  </section>
  <section class="sec"><h3>Cold email</h3>
    ${!emailOk(l.email) ? '<p class="mute small">Add an email under Contact details to put this lead in a sequence.</p>'
      : suppressed(l.email) ? '<p class="note bad">This address asked not to be emailed. It stays off every campaign.</p>'
      : seq ? `<p>In <b>${esc(seq.name)}</b> · ${l.seq.step >= 0 ? `sent step ${l.seq.step + 1} of ${seq.steps.length} on ${esc(fmtDate(l.seq.lastAt))}` : 'waiting for the first email'}${l.seq.stopped ? ' · <b>stopped</b>' : ''}</p><button class="sm" data-act="stopSeq" data-id="${esc(id)}">${l.seq.stopped ? 'Remove from sequence' : 'Stop emails'}</button>`
      : camps.length ? `<div class="row"><select id="enrollc" style="width:auto">${camps.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select><button class="sm" data-act="enrollOne" data-id="${esc(id)}">Add to campaign</button></div>` : '<p class="mute small">Make a campaign on the Cold email tab first.</p>'}
  </section>
  <section class="sec"><div class="row"><a class="pill pink" style="font-size:15px;padding:8px 14px;text-decoration:none" href="#audit" data-act="auditFor" data-id="${esc(id)}">Build their ad plan for a meeting</a>
    ${l.clientId && S.clients[l.clientId] ? `<button data-act="openClient" data-id="${esc(l.clientId)}">Open client</button>` : `<button class="go" data-act="makeClient" data-id="${esc(id)}">Make client</button>`}</div></section>
  <section class="sec"><h3>History</h3><div class="log" style="margin-top:8px">${(l.log || []).map(x => `<div><b>${esc(x.by || 'Someone')}</b> · ${esc(fmtWhen(x.at))}<br>${esc(x.text)}</div>`).join('') || '<p class="mute small">Nothing logged yet.</p>'}</div>
    <div class="row" style="margin-top:20px"><button class="sm ghost" data-act="delLead" data-id="${esc(id)}" style="color:var(--bad)">Delete lead</button></div></section>`;
}
async function aiScript(id) {
  const l = S.leads[id]; if (!l) return;
  S.ai['busy:' + id] = true; renderDrawer();
  const st = S.settings;
  const prompt = `Write a short cold-call script for ${S.me || 'a caller'} from ${st.agency}. We sell: ${st.offer}, ${money(num(st.price) || 300)} a month. Our work is free for the first ${num(st.trialDays) || 7} days. The ad budget is separate: it goes on the client's own card, paid straight to Meta.
Business: ${l.name}. Trade: ${l.trade || 'local service'}. Town: ${l.town || ''}. Reviews: ${l.reviews ?? 'unknown'}. Rating: ${l.rating ?? 'unknown'}. Ask for: ${l.askFor || 'the owner'}.
Their Facebook ads: ${adWords(l)}.
What we know: ${[l.why, ...reasons(l), l.notes].filter(Boolean).join('. ')}
Rules: sound like a real person, plain words, no hype. Use only the facts above. Never promise leads, sales or a result. Say whether they run ads only if it was checked; if it wasn't, ask them. The opener is under 25 words and about their own business.
Return JSON: {"opener":"","pitch":"2-3 sentences","questions":["3 short discovery questions"],"close":"ask for a 15-minute meeting where we show two ads we'd run for them","voicemail":"under 20 seconds"}`;
  try { const r = { ...await askJSON(prompt), kind: 'ads' }; S.ai['script:' + id] = r; await saveLead(id, { script: r }); } catch (e) { toast(e.message, true); }
  S.ai['busy:' + id] = false; renderDrawer();
}
async function aiObj(id) {
  const q = $('#objq')?.value.trim(); if (!q) return;
  const l = S.leads[id]; S.ai['obj:' + id] = 'Thinking…'; renderDrawer();
  try { S.ai['obj:' + id] = await askText(`I'm on a cold call selling ${S.settings.offer} at ${money(num(S.settings.price) || 300)}/month to ${l.name}, a ${l.trade || 'local business'} in ${l.town || 'town'}. They just said: "${q}". Give me one calm, honest answer I can say out loud (2-3 sentences), then one question that keeps the conversation going. The ad budget is separate and goes on their own card, paid to Meta. No hype, and never promise a number of leads.`); } catch (e) { S.ai['obj:' + id] = e.message; }
  renderDrawer();
}
async function makeClient(id) {
  const l = S.leads[id]; if (!l) return;
  const cid = 'c' + hash(id), days = num(S.settings.trialDays) || 7;
  await setClient(cid, { name: l.name, contact: l.askFor || l.ownerName || '', phone: l.phone || '', email: l.email || '', town: l.town || '', trade: l.trade || '', price: num(S.settings.price) || 300, status: 'Trial', start: today(), trialEnds: addDays(days), leadId: id, checks: {}, notes: '' }, true);
  await logLead(id, 'Became a client', { status: 'Sold', clientId: cid, seq: l.seq ? { ...l.seq, stopped: true } : null });
  toast(`${l.name} is now a client on a ${days}-day free trial. Check the price and trial end date.`);
  openDrawer('client', cid);
}

/* ======================================================================
   AD PLAN (one page for meetings: two ads we'd run, who sees them, what it costs)
   ====================================================================== */
const planOf = l => (l?.audit?.kind === 'ads' ? l.audit : null); // older one-pagers were about something else
/* when their booked call is, or 0. A date without a time is only a follow-up, even on a lead marked "Booking call" */
const callTime = l => (l?.status === 'Booking call' && l.next && /^\d\d:\d\d$/.test(l.nextAt) ? new Date(`${l.next}T${l.nextAt}:00`).getTime() || 0 : 0);
function vAudit() {
  const A = S.audit, l = S.leads[A.leadId];
  const d = A.data || planOf(l);
  return `
  <div class="spread" style="margin-bottom:16px"><div><h1>Ad plan</h1><p class="mute" style="max-width:66ch">Bring this to a meeting. AI looks up the business and writes two ads you'd run for them, who would see them, what to spend and what happens in the first week. Download it and print it, or show it on your phone.</p></div></div>
  <div class="card" style="margin-bottom:20px"><div class="grid g3" style="gap:10px;align-items:end">
    <label>Pick a lead<input id="a_lead" list="leadnames" placeholder="Start typing a business…" value="${esc(l ? `${l.name} — ${l.town || ''}` : '')}"></label>
    <label>Or business name<input id="a_name" value="${esc(l ? '' : A.name)}" placeholder="Deluca Painting"></label>
    <label>Town<input id="a_town" value="${esc(l ? '' : A.town)}" placeholder="Warminster, PA"></label>
  </div>
  <datalist id="leadnames">${leads().slice(0, 1200).map(x => `<option value="${esc(`${x.name} — ${x.town || ''}`)}">`).join('')}</datalist>
  <div class="row" style="margin-top:12px"><button class="go" data-act="runAudit" ${A.busy || !cap.sample || !cap.web ? 'disabled' : ''}>${A.busy ? '<span class="spin"></span> Writing the ads… (about a minute)' : d ? 'Write it again' : 'Build the ad plan'}</button>
    ${d ? `<button class="dark" data-act="dlAudit" ${cap.dl ? '' : 'disabled'}>Download to print</button><button data-act="copyAudit">Copy as text</button>` : ''}</div>
  ${!cap.web && cap.tried ? '<p class="note warn" style="margin-top:10px">This needs AI web search, which isn\'t on in this view. Open KBP HQ in claude.ai.</p>' : ''}
  ${A.err ? `<p class="note bad" style="margin-top:10px">${esc(A.err)}</p>` : ''}</div>
  ${d ? auditPaper(d) + auditPrep(d) : `<div class="empty"><h3>No ad plan yet</h3><p>Pick the business you're meeting and click “Build the ad plan”.</p></div>`}`;
}
const planBudget = d => Math.max(5, Math.min(200, Math.round(num(d.daily_budget) || 20)));
/* how one ad looks in someone's feed; also used by the new-ad form in ads.js */
function adMock({ page, text, headline, button, photo, img }) {
  return `<div class="admock"><div class="adtop"><span class="adava" aria-hidden="true">${esc(String(page || '?').trim().slice(0, 1).toUpperCase())}</span><div><b>${esc(page)}</b><span>Sponsored</span></div></div>
    <p class="adtext">${esc(text)}</p>
    ${img ? `<img src="${esc(img)}" alt="The photo in this ad">` : `<div class="adpic"><span><b>Photo</b>${esc(photo || 'A real photo of their work')}</span></div>`}
    <div class="adfoot"><b>${esc(headline)}</b><span class="adbtn">${esc(button || 'Call now')}</span></div></div>`;
}
function auditPaper(d) {
  const st = S.settings, price = money(num(st.price) || 300), free = num(st.trialDays) || 7, day = planBudget(d);
  const li = (a, n) => (Array.isArray(a) ? a : []).slice(0, n);
  const cost = [['Ad budget', `$${day} a day`, `About ${money(day * 30)} a month, paid to Meta on your own card. Change it or stop it any time.`], ['Our work', `${price} a month`, `Free for the first ${free} days. We make the ads, watch them and report every lead.`]];
  return `<article class="paper" id="paper">
    <div style="margin-bottom:20px"><p class="mute" style="margin:0 0 6px;font-weight:600">Facebook and Instagram ad plan · ${esc(fmtDate(Date.now()))}, ${new Date().getFullYear()}</p><h2 style="font-size:clamp(26px,3.4vw,36px)">${esc(d.business)}</h2><p class="mute" style="margin:4px 0 0">${esc([d.town, d.what_they_do].filter(Boolean).join(' · '))}</p></div>
    <h3 style="margin-bottom:10px">Two ads we'd start with</h3>
    <div class="grid g2" style="gap:16px;margin-bottom:24px">${li(d.ads, 2).map(a => adMock({ page: d.business, text: a.text, headline: a.headline, button: a.button, photo: a.photo })).join('')}</div>
    <div class="grid g2" style="gap:22px">
      <div><h3 style="margin-bottom:8px">Who sees them</h3><ul style="margin:0;padding-left:20px">${li(d.who_sees_them, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <h3 style="margin:18px 0 8px">What it costs</h3>${cost.map(([k, v, t]) => `<div style="background:#f1f8fb;border-radius:10px;padding:10px 12px;margin-bottom:8px"><div class="spread"><span class="mute" style="font-weight:600">${esc(k)}</span><b style="font-size:18px">${esc(v)}</b></div><div class="mute" style="font-size:14px">${esc(t)}</div></div>`).join('')}</div>
      <div><h3 style="margin-bottom:8px">Your first ${free} days</h3><ol class="steps">${li(d.first_7_days, 6).map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol>
        ${li(d.need_from_them, 5).length ? `<h3 style="margin:18px 0 8px">What we need from you</h3><ul style="margin:0;padding-left:20px">${li(d.need_from_them, 5).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
    </div>
    <div style="margin-top:22px;background:#06222e;color:#e4f3f8;border-radius:12px;padding:16px"><div style="font-family:var(--head);font-size:22px;font-weight:700">${esc(st.agency)}</div><p style="margin:6px 0 0;color:#cfe6ee">${esc([S.me, st.phone, st.website].filter(Boolean).join(' · '))}</p></div>
    <p class="mute" style="font-size:13px;margin-top:16px">Nobody can promise how many leads ads will bring. You'll see every dollar spent and every lead that comes in.</p>
  </article>`;
}
function auditPrep(d) {
  const src = (d.sources || []).map(safeUrl).filter(Boolean).slice(0, 8);
  return `<section class="sec grid g2">
    <div class="card"><h3>Talking points (just for you)</h3><ul>${(d.talking_points || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3 style="margin-top:14px">Questions to ask them</h3><ul>${(d.questions_to_ask || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h3>If they push back</h3>${(d.objections || []).map(o => `<p><b>“${esc(o.they_say)}”</b><br>${esc(o.you_say)}</p>`).join('')}
      <p class="small mute">${src.length ? `Where AI looked: ${src.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${i + 1}</a>`).join(' ')}. ` : ''}Read both ads before you show them. AI can get a service or a town wrong.</p></div></section>`;
}
function pickAuditLead() {
  const v = $('#a_lead')?.value.trim() || '';
  const l = leads().find(x => `${x.name} — ${x.town || ''}` === v);
  S.audit.leadId = l ? l.id : '';
  S.audit.name = $('#a_name')?.value.trim() || ''; S.audit.town = $('#a_town')?.value.trim() || '';
  return l;
}
/* what an ad may and may not say; shared by every prompt that writes one */
const AD_RULES = `- Use only facts you were given or found. Never invent a price, discount, guarantee, license, award, review or years in business.
- Plain words, spoken to one customer. The first line of "text" has to make sense on its own. "text" is under 45 words, "headline" is under 40 characters.
- No emoji, no hashtags, no all caps, and nothing that points at something personal about the reader (age, health, money, religion, family). Meta rejects those.`;
async function runAudit() {
  const A = S.audit, l = pickAuditLead();
  const name = l ? l.name : A.name, town = l ? [l.town, l.state].filter(Boolean).join(', ') : A.town;
  if (!name) { toast('Pick a lead or type a business name.', true); return; }
  A.busy = true; A.err = ''; A.data = null; renderMain();
  const prompt = `Plan Facebook and Instagram ads for this local business, for a first meeting with the owner.
Business: ${name}
Town: ${town || 'unknown'}
Trade: ${l?.trade || 'unknown'}${l?.phone ? `\nPhone: ${l.phone}` : ''}${l?.website ? `\nWebsite: ${l.website}` : ''}${l?.fb ? `\nFacebook page: ${l.fb}` : ''}
Use web search to learn what they really do: their services, the towns they cover, what their reviews praise, any offer on their site.
Rules for the two ads:
${AD_RULES}
- Make the two ads different: one leads with a problem the customer has, the other with proof of good work.
- "button" is "Call now" or "Get quote". "photo" is one picture the owner could take with a phone this week.
Rules for the rest:
- "daily_budget": whole dollars from 15 to 50, higher when one job in this trade is worth more.
- Never predict calls, leads, sales or a cost per lead, and never say whether they already run ads. You can't see that.
Return JSON only:
{"business":"","town":"","what_they_do":"under 12 words","ads":[{"headline":"","text":"","button":"Call now","photo":""},{"headline":"","text":"","button":"Call now","photo":""}],"who_sees_them":["3 short lines: where, how far out, what ages"],"daily_budget":25,"need_from_them":["3 or 4 short things, like access to their Facebook Page and 5 job photos"],"first_7_days":["5 short steps"],"talking_points":["4 points"],"questions_to_ask":["4 questions, one about what a good job is worth"],"objections":[{"they_say":"","you_say":""}],"sources":["https://"]}`;
  try {
    const d = await askJSON(prompt, true);
    if (!d || typeof d !== 'object' || !Array.isArray(d.ads) || !d.ads.some(a => a?.text)) throw new Error('AI didn\'t return a usable ad plan. Try again.');
    A.data = { ...d, business: d.business || name, town: d.town || town, kind: 'ads' };
    if (l) await logLead(l.id, 'Built an ad plan', { audit: A.data });
  } catch (e) { A.err = e.message; }
  A.busy = false; renderMain();
}
function auditText(d) {
  const st = S.settings, day = planBudget(d), list = a => (Array.isArray(a) ? a : []);
  return [`Facebook and Instagram ad plan: ${d.business}${d.town ? ` (${d.town})` : ''}`, '', ...list(d.ads).slice(0, 2).flatMap((a, i) => [`Ad ${i + 1}: ${a.headline}`, a.text, `Button: ${a.button || 'Call now'}`, `Photo: ${a.photo || ''}`, '']), 'Who sees them:', ...list(d.who_sees_them).map(x => `- ${x}`), '', `Ad budget: $${day} a day, about ${money(day * 30)} a month, paid to Meta on your own card.`, `Our work: ${money(num(st.price) || 300)} a month, free for the first ${num(st.trialDays) || 7} days.`, '', 'First week:', ...list(d.first_7_days).map((x, i) => `${i + 1}. ${x}`), '', st.agency].join('\n');
}
async function dlAudit() {
  const d = S.audit.data || planOf(S.leads[S.audit.leadId]); if (!d || !cap.dl) return;
  const css = [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ad plan: ${esc(d.business)}</title><style>${css.replace(/<\/style/gi, '')}\nbody{background:#fff;color:#0d1b22;padding:24px;color-scheme:light}.paper{box-shadow:none;max-width:900px;margin:0 auto}@media print{body{padding:0}.hint{display:none}}</style></head><body><p class="hint" style="max-width:900px;margin:0 auto 12px;color:#4a6470;font:14px Inter,sans-serif">To print or save as PDF: press Ctrl+P (Cmd+P on a Mac).</p>${$('#paper')?.outerHTML || ''}</body></html>`;
  try { await cap.dl.save({ filename: `Ad plan - ${String(d.business).replace(/[^\w .-]/g, '').slice(0, 60)}.html`, data: html }); toast('Saved. Open the file and print it.'); }
  catch (e) { if (e?.code !== 'declined') toast('Couldn\'t save the file: ' + (e?.message || e?.code), true); }
}

/* ======================================================================
   COLD EMAIL
   ====================================================================== */
const TPL = () => ({
  name: 'Facebook ads intro',
  steps: [
    { wait: 0, subject: 'two ads for {{business}}', body: `Hi {{first_name}},\n\n{{opener}}\n\nAt {{agency}} we run Facebook and Instagram ads for local businesses. We make the ads, show them only to people around {{town}}, and the calls come straight to you.\n\nIt's {{price}} a month, and our work is free for the first {{free_days}} days. The ad budget is separate and stays on your own card, so you control it.\n\nWant to see two ads I'd run for {{business}}? No call needed. Just reply "yes".\n\n{{sender}}` },
    { wait: 3, subject: '', body: `Hi {{first_name}}, floating this back up. I can send two ads written for {{business}}, so you can see exactly what people around {{town}} would see. Want them?\n\n{{sender}}` },
    { wait: 5, subject: '', body: `Hi {{first_name}}, I haven't heard back, so I'll guess now isn't the right time. If you want more calls coming in later on, reply "ads" and I'll send the two I'd start with.\n\n{{sender}}` }
  ]
});
function fillTpl(t, l) {
  const st = S.settings;
  const map = { first_name: firstName(l), business: l.name || '', town: l.town || 'you', trade: (l.trade || 'business').toLowerCase(), reviews: l.reviews ?? 'a few', rating: l.rating ?? '', opener: l.opener || defaultOpener(l), sender: S.me || 'The KBP team', agency: st.agency, price: money(num(st.price) || 300), free_days: num(st.trialDays) || 7 };
  return String(t || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (k in map ? String(map[k]) : m));
}
function defaultOpener(l) {
  const r = num(l.reviews), g = num(l.rating), town = l.town || 'your area';
  if (l.adSt === 'none') return `I looked up ${l.name} in Facebook's ad library and didn't see any ads running right now.`;
  if (l.adSt === 'running') return `I saw that ${l.name} is running ads on Facebook, and I had an idea for getting more calls out of them.`;
  if (r != null && r >= 40 && g != null && g >= 4.5) return `I looked up ${l.name} and saw ${r} reviews at ${g} stars. That's the kind of business ads work well for.`;
  return `I came across ${l.name} while looking at ${(l.trade || 'local businesses').toLowerCase()} in ${town}.`;
}
function footer() {
  const st = S.settings;
  return `\n\n--\n${[S.me, st.agency].filter(Boolean).join(' · ')}${st.phone ? '\n' + st.phone : ''}\n${st.address}\nNot interested? Reply "stop" and we won't email you again.`;
}
function buildEmail(c, l, step) {
  const s = c.steps[step], s0 = c.steps[0];
  const subject = step === 0 ? fillTpl(s0.subject, l) : (s.subject ? fillTpl(s.subject, l) : 'Re: ' + fillTpl(s0.subject, l));
  return { subject, body: fillTpl(s.body, l) + footer() };
}
function dueList(c) {
  if (!c?.steps?.length) return [];
  const now = Date.now(), out = [];
  for (const l of leads()) {
    const q = l.seq;
    if (!q || q.campaignId !== c.id || q.stopped) continue;
    if (!emailOk(l.email) || suppressed(l.email) || STOP.has(l.status)) continue;
    const next = (q.step ?? -1) + 1;
    if (next >= c.steps.length) continue;
    if (next === 0 || now - (q.lastAt || 0) >= (num(c.steps[next].wait) || 3) * 864e5) out.push({ l, step: next });
  }
  return out.sort((a, b) => a.step - b.step || score(b.l) - score(a.l));
}
const sentToday = () => Object.values(S.sends).filter(x => x.by === S.me && ymd(new Date(x.at)) === today()).length;
function vEmail() {
  const st = S.settings, camps = Object.values(S.campaigns).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const M = S.mail; if (!S.campaigns[M.cid]) M.cid = camps[0]?.id || '';
  const c = S.campaigns[M.cid];
  const cap_ = num(st.dailyCap) || 25, left = Math.max(0, cap_ - sentToday());
  const due = c ? dueList(c) : [];
  const enrolled = c ? leads().filter(l => l.seq?.campaignId === c.id) : [];
  const needOpener = enrolled.filter(l => !l.opener && !l.seq.stopped).length;
  const sends = c ? Object.values(S.sends).filter(x => x.campaignId === c.id).sort((a, b) => b.at - a.at).slice(0, 25) : [];
  const blocked = !st.address ? 'Add your mailing address on the Setup tab first. US law (CAN-SPAM) requires a real postal address in every cold email.' : !S.me ? 'Pick your name at the top right first.' : '';
  const prev = due[0] ? buildEmail(c, due[0].l, due[0].step) : null;
  return `
  <div class="spread" style="margin-bottom:12px"><div><h1>Cold email</h1><p class="mute" style="max-width:70ch">Short, personal emails in small daily batches, with two polite follow-ups. They stop on their own when someone replies, books, or says stop.</p></div>
    <button class="go" data-act="newCamp">New campaign</button></div>
  <details style="margin-bottom:18px"><summary>The rules this follows, and why “blasting” gets you blocked</summary>
    <ul><li><b>Small batches:</b> ${cap_} a day per person. Gmail flags new accounts that send hundreds of near-identical emails, and once you land in spam, every email after that does too.</li>
    <li><b>Every email names something real about their business</b> (the AI opener). Generic blasts get 0–1% replies; specific ones get several times that.</li>
    <li><b>CAN-SPAM:</b> a true subject line, your real postal address, and a working way to say stop are in every email. Fines run over $50,000 per email. Anyone who says stop goes on the do-not-email list for good.</li>
    <li><b>Send from a KBP Gmail account,</b> never one somebody else manages, and ideally not the address you use for client billing.</li>
    <li><b>“Drafts” mode</b> puts each email in Gmail Drafts so you can read it and hit send yourself. Switch to “Send” on the Setup tab once you trust the output.</li></ul></details>
  ${blocked ? `<div class="note warn" style="margin-bottom:16px">${esc(blocked)}</div>` : ''}
  ${!camps.length ? `<div class="empty"><h3>No campaigns yet</h3><p>Start one with a tested 3-email sequence you can edit.</p><button class="go" data-act="newCamp">New campaign</button></div>` : `
  <div class="tabs" style="margin-bottom:16px">${camps.map(x => `<button aria-pressed="${x.id === M.cid}" data-act="pickCamp" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>
  <div class="grid g2">
    <div class="card"><div class="spread"><h3>Send queue</h3><span class="pill ${left ? 'ok' : 'warn'}">${esc(S.me || 'You')}: ${cap_ - left}/${cap_} today</span></div>
      <p class="big" style="margin:10px 0 4px">${due.length}</p><p class="mute" style="margin:0 0 12px">${plural(due.length, 'email')} ready · ${plural(enrolled.length, 'lead')} in this campaign · mode: <b>${st.mode === 'send' ? 'Send' : 'Gmail drafts'}</b></p>
      <div class="row"><button class="go" data-act="sendBatch" ${M.busy || blocked || !due.length || !left ? 'disabled' : ''}>${M.busy ? '<span class="spin"></span> Working…' : `${st.mode === 'send' ? 'Send' : 'Draft'} next ${Math.min(left, due.length)}`}</button>
        ${M.busy ? '<button data-act="stopBatch">Stop</button>' : ''}
        <button data-act="aiOpeners" ${M.aiBusy || !needOpener || !cap.sample ? 'disabled' : ''}>${M.aiBusy ? '<span class="spin"></span> Writing openers…' : `Write ${needOpener} AI openers`}</button></div>
      ${M.msg ? `<p class="note" style="margin-top:12px">${esc(M.msg)}</p>` : ''}
      ${prev ? `<h3 style="margin-top:18px">Next email (to ${esc(due[0].l.name)})</h3><div class="pre" style="margin-top:8px"><b>${esc(prev.subject)}</b>\n\n${esc(prev.body)}</div>` : ''}
    </div>
    <div class="card"><h3>Add leads to “${esc(c.name)}”</h3>
      <div class="grid g2" style="gap:10px;margin-top:8px">
        <label>Status<select id="e_grp"><option value="call">To call (not reached yet)</option><option value="any">Any open lead</option></select></label>
        <label>Owner<select id="e_owner"><option value="all">Everyone</option>${PEOPLE.map(p => `<option ${p === S.me ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
        <label>Trade<select id="e_trade"><option value="">All trades</option>${[...new Set(leads().map(l => l.trade).filter(Boolean))].sort().map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
        <label>How many<select id="e_n">${[10, 25, 50, 100].map(n => `<option>${n}</option>`).join('')}</select></label>
      </div>
      <p class="small mute">Only leads with an email, not on the do-not-email list, and not already in a campaign. Best scores first.</p>
      <button class="dark" data-act="enrollMany">Add leads</button>
    </div>
  </div>
  <section class="sec"><h2>Emails in this campaign</h2>
    <p class="mute small">Merge fields: ${['first_name', 'business', 'town', 'trade', 'reviews', 'opener', 'price', 'free_days', 'sender', 'agency'].map(t => `<span class="tag">{{${t}}}</span>`).join(' ')}. The address and stop line are added to every email.</p>
    <label style="max-width:420px;margin-bottom:12px">Campaign name<input data-cf="name" value="${esc(c.name)}"></label>
    <div class="grid g3">${c.steps.map((s, i) => `<div class="card"><h3>${i === 0 ? 'Email 1' : `Follow-up ${i}`}</h3>
      ${i ? `<label>Days after the last email<input type="number" min="1" max="30" data-cs="wait" data-i="${i}" value="${esc(s.wait)}"></label>` : ''}
      <label style="margin-top:8px">Subject${i ? ' (blank = reply in the same thread)' : ''}<input data-cs="subject" data-i="${i}" value="${esc(s.subject)}"></label>
      <label style="margin-top:8px">Body<textarea rows="10" data-cs="body" data-i="${i}">${esc(s.body)}</textarea></label></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="sm ghost" data-act="delCamp" data-id="${esc(c.id)}" style="color:var(--bad)">Delete campaign</button></div>
  </section>
  <section class="sec"><h2>Recent sends</h2>${sends.length ? `<div class="scroll"><table class="stack"><thead><tr><th>When</th><th>To</th><th>Step</th><th>By</th><th>How</th></tr></thead><tbody>${sends.map(x => `<tr><td>${esc(fmtWhen(x.at))}</td><td>${esc(S.leads[x.leadId]?.name || x.to)}</td><td>${x.step + 1}</td><td>${esc(x.by)}</td><td>${x.mode === 'send' ? 'Sent' : 'Drafted'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">Nothing sent yet.</p>'}</section>`}`;
}
async function newCamp() {
  const id = 'k' + rid();
  await saveDoc('campaigns', id, TPL(), true);
  S.mail.cid = id; renderMain();
}
function saveCampField(el) {
  const c = S.campaigns[S.mail.cid]; if (!c) return;
  if (el.dataset.cf) { saveDoc('campaigns', c.id, { name: el.value.trim() || 'Untitled' }); return; }
  const steps = c.steps.map(s => ({ ...s })); const i = +el.dataset.i;
  steps[i][el.dataset.cs] = el.dataset.cs === 'wait' ? Math.max(1, num(el.value) || 3) : el.value;
  saveDoc('campaigns', c.id, { steps });
}
async function enrollMany() {
  const c = S.campaigns[S.mail.cid]; if (!c) return;
  const grp = $('#e_grp').value, owner = $('#e_owner').value, trade = $('#e_trade').value, n = num($('#e_n').value) || 25;
  const pick = leads().filter(l => emailOk(l.email) && !suppressed(l.email) && !(l.seq && !l.seq.stopped) && !STOP.has(l.status))
    .filter(l => grp === 'any' || groupOf(l.status || 'Not called').key === 'call')
    .filter(l => owner === 'all' || l.owner === owner).filter(l => !trade || l.trade === trade)
    .sort((a, b) => score(b) - score(a)).slice(0, n);
  if (!pick.length) { toast('No leads match. Leads need an email address first.', true); return; }
  for (const l of pick) await saveLead(l.id, { seq: { campaignId: c.id, step: -1, enrolledAt: Date.now(), stopped: false } });
  toast(`Added ${plural(pick.length, 'lead')}.`);
}
async function aiOpeners() {
  const c = S.campaigns[S.mail.cid]; if (!c) return;
  const M = S.mail; M.aiBusy = true; renderMain();
  const todo = leads().filter(l => l.seq?.campaignId === c.id && !l.seq.stopped && !l.opener).slice(0, 60);
  try {
    for (let i = 0; i < todo.length; i += 12) {
      const batch = todo.slice(i, i + 12);
      const data = batch.map(l => ({ id: l.id, business: l.name, trade: l.trade, town: l.town, reviews: l.reviews, rating: l.rating, facebook_ads: adWords(l), notes: [l.why, l.evidence].filter(Boolean).join(' ') }));
      const out = await askJSON(`Write the first line of a cold email to each local business below, from a small agency that runs Facebook and Instagram ads for local businesses.
Each line: one sentence, under 28 words, about something specific and true from the data given (the work they do, the town, good reviews, or their Facebook ads if they were checked). Friendly, plain, no flattery, no exclamation marks, no claims beyond the data. Never bring up a low rating. Don't mention the agency.
Data: ${JSON.stringify(data)}
Return JSON: {"openers":{"<id>":"sentence"}}`);
      const o = out?.openers || {};
      for (const l of batch) if (typeof o[l.id] === 'string' && o[l.id].trim()) await saveLead(l.id, { opener: o[l.id].trim().slice(0, 300) });
      M.msg = `Openers written for ${Math.min(i + 12, todo.length)} of ${todo.length}.`; renderMain();
    }
  } catch (e) { toast(e.message, true); }
  M.aiBusy = false; renderMain();
}
async function sendBatch() {
  const c = S.campaigns[S.mail.cid], st = S.settings, M = S.mail;
  if (!c || !st.address || !S.me) return;
  const left = Math.max(0, (num(st.dailyCap) || 25) - sentToday());
  const list = dueList(c).slice(0, left);
  if (!list.length) return;
  const mode = st.mode === 'send' ? 'send' : 'draft';
  if (mode === 'send' && !(await ask(`Send ${plural(list.length, 'email')} now?`, `They go out from your connected Gmail, one every 10–20 seconds. Keep this page open until it finishes.`, 'Send them'))) return;
  M.busy = true; M.stop = false; M.msg = ''; renderMain();
  let ok = 0;
  for (const { l, step } of list) {
    if (M.stop) break;
    const fresh = S.leads[l.id];
    if (!fresh || suppressed(fresh.email) || STOP.has(fresh.status) || fresh.seq?.stopped) continue;
    const { subject, body } = buildEmail(c, fresh, step);
    try {
      let r;
      if (mode === 'send') {
        const input = { to: [fresh.email.trim()], subject, body };
        if (step > 0 && fresh.seq?.threadId) input.replyThreadId = fresh.seq.threadId;
        r = await tool('Gmail', 'send_message', input);
      } else {
        r = await tool('Gmail', 'create_draft', { to: [fresh.email.trim()], subject, body });
      }
      const sid = 's' + rid();
      await saveDoc('sends', sid, { leadId: l.id, campaignId: c.id, step, to: fresh.email.trim(), subject, at: Date.now(), by: S.me, mode, threadId: r?.threadId || '' }, true);
      const seq = { ...fresh.seq, step, lastAt: Date.now(), threadId: (step === 0 ? r?.threadId : fresh.seq?.threadId) || fresh.seq?.threadId || '' };
      const patch = { seq };
      if (groupOf(fresh.status || 'Not called').key === 'call') patch.status = 'Emailed';
      await logLead(l.id, `${mode === 'send' ? 'Sent' : 'Drafted'} email ${step + 1}: “${subject}”`, patch);
      ok++;
      M.msg = `${mode === 'send' ? 'Sent' : 'Drafted'} ${ok} of ${list.length}…`; renderMain();
      if (mode === 'send') await sleep(10000 + Math.random() * 10000);
    } catch (e) {
      M.msg = `Stopped after ${ok}: ${e.message}`;
      if (['server_not_connected', 'needs_reauth', 'not_in_manifest', 'blocked_by_policy', 'approval_required'].includes(e.code)) break;
      if (e.code === 'server_unavailable' || e.code === 'upstream_error') break; // outcome unknown: never resend automatically
    }
  }
  M.busy = false;
  if (!M.msg.startsWith('Stopped')) M.msg = mode === 'send' ? `Done. Sent ${plural(ok, 'email')}.` : `Done. ${plural(ok, 'draft')} waiting in Gmail → Drafts. Open each one, read it, and hit Send.`;
  renderMain();
}

/* ======================================================================
   REPLIES (Gmail)
   ====================================================================== */
function contactIndex() {
  const m = new Map();
  for (const l of leads()) if (emailOk(l.email)) m.set(l.email.trim().toLowerCase(), { kind: 'lead', id: l.id, name: l.name });
  for (const c of Object.values(S.clients)) if (emailOk(c.email)) m.set(c.email.trim().toLowerCase(), { kind: 'client', id: c.id, name: c.name });
  return m;
}
const emailsIn = v => (JSON.stringify(v ?? '').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map(x => x.toLowerCase());
function vInbox() {
  const I = S.inbox, idx = contactIndex();
  return `
  <div class="spread" style="margin-bottom:12px"><div><h1>Replies</h1><p class="mute" style="max-width:66ch">Finds email from your leads and clients only. AI sorts each reply, suggests the next step, and drafts an answer you can edit. The rest of your inbox is only searched when you ask ${esc(S.settings.jvName || 'Jarvis')} to.</p></div>
    <button class="go" data-act="checkReplies" ${I.busy ? 'disabled' : ''}>${I.busy ? '<span class="spin"></span> Checking Gmail…' : 'Check for replies'}</button></div>
  ${I.err ? `<div class="note bad" style="margin-bottom:14px">${esc(I.err)}</div>` : ''}
  ${!idx.size ? `<div class="empty"><h3>No email addresses yet</h3><p>Replies show up here once your leads or clients have emails on file.</p></div>`
    : !I.threads.length ? `<div class="empty"><h3>${I.checked ? 'No replies in the last 60 days' : 'Check Gmail for replies'}</h3><p>Looks at ${plural(idx.size, 'address', 'addresses')} from your leads and clients.</p></div>`
    : `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:16px" id="inboxgrid">
      <div class="list" style="align-self:start">${I.threads.map(t => `<div class="item" style="grid-template-columns:minmax(0,1fr) auto;${I.open === t.id ? 'background:var(--pinksoft)' : ''}"><div><button class="linkbtn" data-act="openThread" data-id="${esc(t.id)}">${esc(t.who?.name || t.from)}</button><div class="s">${esc(t.subject || '(no subject)')}</div><div class="s">${esc((t.snippet || '').slice(0, 120))}</div></div><div class="acts"><span class="pill ${t.who?.kind === 'client' ? 'ok' : 'info'}">${t.who?.kind === 'client' ? 'Client' : 'Lead'}</span><span class="small mute">${esc(t.date ? fmtDate(t.date) : '')}</span></div></div>`).join('')}</div>
      <div>${threadPane()}</div></div>`}`;
}
function threadPane() {
  const I = S.inbox;
  if (!I.open) return '<div class="empty"><p>Pick a conversation.</p></div>';
  if (!I.thread) return '<div class="card"><span class="spin"></span> Loading the conversation…</div>';
  const t = I.thread, who = I.threads.find(x => x.id === I.open)?.who, tri = I.tri;
  const msgs = (t.messages || []).slice(-6);
  return `<div class="card"><div class="spread"><h3>${esc(who?.name || '')}</h3>${safeUrl(t.viewUrl) ? `<a href="${esc(safeUrl(t.viewUrl))}" target="_blank" rel="noopener" class="small">Open in Gmail</a>` : ''}</div>
    <div class="grid" style="gap:10px;margin-top:10px">${msgs.map(m => `<div><div class="small mute">${esc(typeof m.sender === 'string' ? m.sender : emailsIn(m.sender)[0] || '')} · ${esc(fmtWhen(m.date))}</div><div class="pre" style="max-height:260px;overflow:auto">${esc((m.plaintextBody || m.snippet || '').slice(0, 4000))}</div></div>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="dark" data-act="triage" ${I.triBusy || !cap.sample ? 'disabled' : ''}>${I.triBusy ? '<span class="spin"></span> Reading…' : tri ? 'Ask AI again' : 'Sort and draft a reply with AI'}</button></div>
    ${tri ? `<div class="grid" style="gap:10px;margin-top:14px"><div class="row"><span class="pill pink">${esc(tri.category)}</span>${tri.suggested_status ? `<span class="pill">Suggested status: ${esc(tri.suggested_status)}</span>` : ''}</div><p style="margin:0">${esc(tri.summary || '')}</p>
      <label>Reply<textarea id="replytext" rows="9">${esc(I.reply)}</textarea></label>
      <div class="row"><button class="go" data-act="sendReply">Send reply</button><button data-act="draftReply">Save as Gmail draft</button>
      ${who?.kind === 'lead' && tri.suggested_status && STATUSES.includes(tri.suggested_status) ? `<button data-act="applyStatus">Set lead to “${esc(tri.suggested_status)}”</button>` : ''}
      ${tri.category === 'unsubscribe' ? '<button data-act="unsubThread" style="color:var(--bad)">Add to do-not-email list</button>' : ''}</div></div>` : ''}</div>`;
}
let mailJob = null;
async function checkReplies(o) {
  const quiet = o?.quiet === true; // Jarvis's background check: no toast, no spinner, no error banner
  if (mailJob) { const ok = await mailJob; if (ok || quiet) return ok; }
  mailJob = readReplies(quiet);
  try { return await mailJob; } finally { mailJob = null; }
}
/* Gmail's previews can drop the dots before the @, so addresses are compared without them */
const undot = e => String(e).toLowerCase().replace(/\.(?=[^@]*@)/g, '');
/* Gmail snippets arrive HTML-escaped */
const plain = s => { const t = String(s || ''); return /[&<]/.test(t) ? new DOMParser().parseFromString(t, 'text/html').documentElement.textContent : t; };
async function readReplies(quiet) {
  const I = S.inbox, idx = contactIndex();
  I.busy = true; if (!quiet) { I.err = ''; refresh(); }
  const addrs = [...idx.keys()], found = new Map(), known = new Map(addrs.map(e => [undot(e), e])), contact = v => emailsIn(v).map(e => known.get(undot(e))).find(Boolean) || '';
  try {
    for (let i = 0; i < addrs.length; i += 15) {
      const chunk = addrs.slice(i, i + 15);
      const p = await tool('Gmail', 'search_threads', { query: `from:(${chunk.join(' OR ')}) newer_than:60d`, pageSize: 25, view: 'THREAD_VIEW_SUMMARY' });
      for (const t of p?.threads || []) {
        const m = (t.messages || [])[t.messages?.length - 1] || {};
        const from = contact(m.sender) || contact(t);
        if (!found.has(t.id)) found.set(t.id, { id: t.id, subject: plain(m.subject || t.subject), snippet: plain(m.snippet || t.snippet), date: m.date || t.date || '', from, theirs: !!contact(m.sender), who: idx.get(from) || null });
      }
    }
    const t0 = x => { const n = new Date(x.date).getTime(); return Number.isFinite(n) ? n : 0; };
    I.threads = [...found.values()].sort((a, b) => t0(b) - t0(a));
    // a reply stops that lead's sequence and moves them to "Replied"
    let moved = 0;
    for (const t of I.threads) {
      if (t.who?.kind !== 'lead') continue;
      const l = S.leads[t.who.id];
      if (l && (l.status === 'Emailed' || (l.seq && !l.seq.stopped && !STOP.has(l.status)))) { await logLead(l.id, 'Replied by email', { status: 'Replied', seq: l.seq ? { ...l.seq, stopped: true } : null }); moved++; }
    }
    if (moved && !quiet) toast(`${plural(moved, 'lead')} replied — moved to “Replied” and their follow-ups stopped.`);
    I.err = ''; I.checked = Date.now();
    return true;
  } catch (e) { if (quiet) return false; I.err = e.message; }
  finally { I.busy = false; refresh(); }
  return false;
}
async function openThread(id) {
  const I = S.inbox; I.open = id; I.thread = null; I.tri = null; I.reply = ''; renderMain();
  try { I.thread = await tool('Gmail', 'get_thread', { threadId: id, messageFormat: 'PLAIN_TEXT' }); } catch (e) { I.err = e.message; I.open = null; }
  renderMain();
  $('#inboxgrid')?.scrollIntoView({ block: 'start' });
}
async function triage() {
  const I = S.inbox, t = I.thread; if (!t) return;
  const who = I.threads.find(x => x.id === I.open)?.who;
  const rec = who ? (who.kind === 'lead' ? S.leads[who.id] : S.clients[who.id]) : null;
  I.triBusy = true; renderMain();
  const convo = (t.messages || []).slice(-5).map(m => `FROM: ${emailsIn(m.sender)[0] || ''}\n${(m.plaintextBody || m.snippet || '').slice(0, 2500)}`).join('\n---\n');
  const st = S.settings;
  try {
    const r = await askJSON(`You help ${st.agency} (${st.offer}, ${money(num(st.price) || 300)}/month) answer email. This ${who?.kind === 'client' ? 'is a paying client' : 'is a sales lead we cold-emailed'}: ${rec?.name || ''} (${rec?.trade || ''}, ${rec?.town || ''}).
Conversation, oldest first:
${convo}
Classify the latest message from them and draft our reply from ${S.me || 'the team'}.
Categories: interested, question, not_now, not_interested, unsubscribe, out_of_office, client_request, other.
Reply rules: short, warm, plain text, no hype, answer what they asked. If interested, offer two specific times for a 15-minute call this week. If they say stop or not interested, a one-line polite sign-off and confirm we won't email again. The ad budget is separate and goes on their own card, paid to Meta. Never promise results or a number of leads.
${who?.kind === 'lead' ? 'suggested_status must be one of: ' + STATUSES.join(', ') + '.' : 'suggested_status: null.'}
Return JSON: {"category":"","summary":"one sentence","suggested_status":null,"reply":""}`);
    I.tri = r; I.reply = r?.reply || '';
  } catch (e) { toast(e.message, true); }
  I.triBusy = false; renderMain();
}
async function replyOut(asDraft) {
  const I = S.inbox, t = I.thread; if (!t) return;
  const text = $('#replytext')?.value.trim(); if (!text) return;
  const lastMsg = (t.messages || [])[t.messages.length - 1];
  if (!lastMsg?.id) { toast('Couldn\'t find the message to reply to.', true); return; }
  const to = [I.threads.find(x => x.id === I.open)?.from].filter(Boolean); // the lead or client, even when the last message is our own
  try {
    if (asDraft) await tool('Gmail', 'create_draft', { replyToMessageId: lastMsg.id, body: text, to });
    else {
      if (!(await ask(`Send this reply${to[0] ? ` to ${to[0]}` : ''}?`, text.slice(0, 220) + (text.length > 220 ? '…' : ''), 'Send'))) return;
      await tool('Gmail', 'reply', { messageId: lastMsg.id, body: text, ...(to[0] ? { to } : {}) });
    }
    toast(asDraft ? 'Saved in Gmail Drafts.' : 'Reply sent.');
    const who = I.threads.find(x => x.id === I.open)?.who;
    if (who?.kind === 'lead') logLead(who.id, asDraft ? 'Drafted an email reply' : 'Sent an email reply');
    if (who?.kind === 'client') saveDoc('tickets', 't' + rid(), { clientId: who.id, title: 'Email: ' + (lastMsg.subject || 'reply'), detail: (lastMsg.plaintextBody || lastMsg.snippet || '').slice(0, 1500), channel: 'Email', status: 'Done', reply: text, by: S.me }, true);
  } catch (e) { toast(e.message, true); }
}
async function applyStatus() {
  const I = S.inbox, who = I.threads.find(x => x.id === I.open)?.who, st = I.tri?.suggested_status;
  if (who?.kind !== 'lead' || !STATUSES.includes(st)) return;
  await logLead(who.id, `Status set to ${st} from an email reply`, { status: st });
  toast(`Lead set to ${st}.`);
}
async function addSuppress(email, reason) {
  const e = String(email || '').trim().toLowerCase(); if (!emailOk(e)) return;
  await saveDoc('suppress', 'x' + hash(e), { email: e, reason, at: Date.now(), by: S.me }, true);
  for (const l of leads()) if ((l.email || '').toLowerCase().trim() === e) await logLead(l.id, 'Asked not to be emailed', { status: 'Not interested', seq: l.seq ? { ...l.seq, stopped: true } : null });
}

/* ======================================================================
   CLIENTS (customer service)
   ====================================================================== */
const delivList = () => String(S.settings.deliverables || '').split('\n').map(s => s.trim()).filter(Boolean);
function vClients() {
  const cl = Object.values(S.clients).sort((a, b) => CLIENT_ST.indexOf(a.status) - CLIENT_ST.indexOf(b.status) || String(a.name).localeCompare(String(b.name)));
  const active = cl.filter(c => c.status === 'Active'), mrr = sum(active, c => num(c.price));
  const open = Object.values(S.tickets).filter(t => t.status !== 'Done');
  const mk = monthKey(), dl = delivList();
  return `
  <div class="spread" style="margin-bottom:16px"><div><h1>Clients</h1><p class="mute">${money(mrr)}/month from ${plural(active.length, 'active client')} · ${plural(open.length, 'open request')}</p></div>
    <button class="go" data-act="newClient">Add client</button></div>
  ${!cl.length ? `<div class="empty"><h3>No clients yet</h3><p>Open a lead and click “Make client” when they say yes, or add one here.</p></div>` : `
  <div class="grid g3">${cl.map(c => {
    const done = Object.values(c.checks?.[mk] || {}).filter(Boolean).length, op = open.filter(t => t.clientId === c.id).length;
    const tone = { Active: 'ok', Trial: 'warn', Paused: '', Cancelled: 'bad' }[c.status] || '';
    return `<button class="card bcard" data-act="openClient" data-id="${esc(c.id)}" style="gap:10px;padding:18px">
      <span class="spread"><b style="font-size:18px">${esc(c.name)}</b><span class="pill ${tone}">${esc(c.status)}</span></span>
      <span class="mute small">${esc([c.trade, c.town].filter(Boolean).join(' · '))} · ${money(num(c.price))}/mo${c.trialEnds && c.status === 'Trial' ? ' · trial ends ' + esc(fmtDate(c.trialEnds)) : K.ads?.waits(c) ? ' · trial starts when their ads go on' : ''}</span>
      <span class="meter" style="height:12px" role="img" aria-label="${done} of ${dl.length} done this month"><i style="width:${dl.length ? (done / dl.length * 100).toFixed(1) : 0}%"></i></span>
      <span class="small">${done}/${dl.length} done this month${op ? ` · <b style="color:var(--bad)">${plural(op, 'open request')}</b>` : ''}</span>${K.ads?.line(c) ? `<span class="small">${esc(K.ads.line(c))}</span>` : ''}</button>`;
  }).join('')}</div>`}
  ${open.length ? `<section class="sec"><h2>Open requests</h2><div class="list">${open.sort((a, b) => a.createdAt - b.createdAt).map(t => `<div class="item"><span class="pill ${t.status === 'Open' ? 'bad' : 'warn'}">${esc(t.status)}</span><div><button class="linkbtn" data-act="openClient" data-id="${esc(t.clientId)}">${esc(S.clients[t.clientId]?.name || 'Client')}: ${esc(t.title)}</button><div class="s">${esc(t.channel || '')} · ${esc(fmtWhen(t.createdAt))} · ${esc(t.by || '')}</div></div><span></span></div>`).join('')}</div></section>` : ''}`;
}
function dClient(id) {
  const c = S.clients[id]; if (!c) return '';
  const mk = monthKey(), dl = delivList(), ch = c.checks?.[mk] || {};
  const tickets = Object.values(S.tickets).filter(t => t.clientId === id).sort((a, b) => b.createdAt - a.createdAt);
  const f = (k, label, type = 'text', extra = '') => `<label>${label}<input type="${type}" data-cl="${k}" data-id="${esc(id)}" value="${esc(c[k] ?? '')}" ${extra}></label>`;
  const out = S.ai['ct:' + id];
  return `
  <div class="head"><div><h2>${esc(c.name)}</h2><p class="mute" style="margin:4px 0 0">${esc([c.trade, c.town].filter(Boolean).join(' · '))}</p></div><button class="ghost" data-act="closeDrawer">Close</button></div>
  <div class="row" style="margin-bottom:14px">${c.phone ? `<a class="pill pink" style="font-size:16px;padding:8px 14px;text-decoration:none" href="tel:${esc(digits(c.phone))}">Call ${esc(c.phone)}</a>` : ''}${safeUrl(c.stripe) ? `<a class="pill" href="${esc(safeUrl(c.stripe))}" target="_blank" rel="noopener">Payment link</a>` : ''}</div>
  ${K.clientTop.map(f => { try { return f(c); } catch (e) { console.error(e); return ''; } }).join('')}
  <div class="kv">
    <label>Status<select data-cl="status" data-id="${esc(id)}">${CLIENT_ST.map(s => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    ${f('price', 'Price per month ($)', 'number', 'min="0"')}${f('start', 'Started', 'date')}${f('trialEnds', 'Trial ends', 'date')}
    ${f('name', 'Business name')}${f('trade', 'Trade')}${f('town', 'Town')}${f('contact', 'Contact name')}${f('phone', 'Phone', 'tel')}${f('email', 'Email', 'email')}${f('stripe', 'Stripe payment link', 'url')}
  </div>
  <label style="margin-top:10px">Notes<textarea data-cl="notes" data-id="${esc(id)}" placeholder="Which jobs they want more of, what they care about, what to avoid…">${esc(c.notes || '')}</textarea></label>
  <section class="sec"><h3>${esc(new Date().toLocaleDateString('en-US', { month: 'long' }))} checklist</h3><div class="grid" style="gap:6px;margin-top:8px">${dl.map((d, i) => `<label class="check"><input type="checkbox" data-ch="clientCheck" data-id="${esc(id)}" data-i="${i}" ${ch[i] ? 'checked' : ''}> ${esc(d)}</label>`).join('')}</div></section>
  <section class="sec"><h3>Requests and service log</h3>
    <div class="grid g2" style="gap:8px;margin-top:8px"><label>What they asked<input id="t_title" placeholder="Wants the ads paused for the holidays"></label><label>How<select id="t_ch"><option>Call</option><option>Text</option><option>Email</option><option>In person</option></select></label></div>
    <label style="margin-top:8px">Details<textarea id="t_detail" rows="3"></textarea></label>
    <div class="row" style="margin-top:8px"><button class="dark" data-act="addTicket" data-id="${esc(id)}">Log request</button></div>
    <div class="log" style="margin-top:12px">${tickets.map(t => `<div><div class="spread"><b>${esc(t.title)}</b><select aria-label="Request status" data-ch="ticketSt" data-id="${esc(t.id)}" style="width:auto;min-height:34px;padding:2px 8px;font-size:14px">${['Open', 'Waiting on client', 'Done'].map(s => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div><span class="mute">${esc(t.channel || '')} · ${esc(fmtWhen(t.createdAt))} · ${esc(t.by || '')}</span>${t.detail ? `<div class="pre" style="margin-top:6px;font-size:14px">${esc(t.detail)}</div>` : ''}${t.reply ? `<div class="small" style="margin-top:6px"><b>Our reply:</b> ${esc(t.reply)}</div>` : ''}<div class="row" style="margin-top:6px"><button class="sm" data-act="aiTicket" data-id="${esc(t.id)}" ${cap.sample ? '' : 'disabled'}>Draft a reply with AI</button></div></div>`).join('') || '<p class="mute small">No requests yet.</p>'}</div>
  </section>
  <section class="sec"><h3>AI helpers for this client</h3>
    <div class="tabs" style="margin:8px 0">${[['ad', 'Write an ad'], ['lead', 'Text back a new lead'], ['report', 'Monthly report email']].map(([k, t]) => `<button aria-pressed="${(S.ai['ctab:' + id] || 'ad') === k}" data-act="ctab" data-id="${esc(id)}" data-v="${k}">${t}</button>`).join('')}</div>
    ${clientTool(id, S.ai['ctab:' + id] || 'ad')}
    ${out ? `<div class="pre" style="margin-top:10px">${esc(out)}</div><div class="row" style="margin-top:8px"><button class="sm" data-act="copyAi" data-id="${esc(id)}">Copy</button></div>` : ''}
  </section>
  <div class="row" style="margin-top:24px"><button class="sm ghost" data-act="delClient" data-id="${esc(id)}" style="color:var(--bad)">Delete client</button></div>`;
}
function clientTool(id, k) {
  const busy = S.ai['cbusy:' + id];
  const btn = label => `<button class="dark" data-act="runClientAi" data-id="${esc(id)}" data-v="${k}" ${busy || !cap.sample ? 'disabled' : ''}>${busy ? '<span class="spin"></span> Writing…' : label}</button>`;
  if (k === 'ad') return `<div class="grid" style="gap:8px"><label>What should the ad push?<input id="ca_text" placeholder="Spring roof inspections, booking now"></label>${btn('Write 2 versions')}</div>`;
  if (k === 'lead') return `<div class="grid" style="gap:8px"><label>What did the new lead ask for?<textarea id="ca_text" rows="3" placeholder="Wants a price for a 3-bedroom, found us on Facebook"></textarea></label>${btn('Write the text')}<p class="small mute">Send it to ${esc(S.clients[id]?.contact || 'the owner')} so they can text the lead back right away. A lead that waits a day is usually gone.</p></div>`;
  const r = K.ads?.reportNums?.(id) || {};
  return `<div class="grid g2" style="gap:8px">${[['ca_spend', 'Ad spend ($)', r.spend], ['ca_leads', 'Leads', r.leads], ['ca_calls', 'Calls from the ads', r.calls], ['ca_jobs', 'Jobs they booked from it', null]].map(([i, t, v]) => `<label>${t}<input id="${i}" type="number" min="0" value="${v ?? ''}"></label>`).join('')}</div><label style="margin-top:8px">Anything else to mention<input id="ca_text"></label><div style="margin-top:8px">${btn('Write the report')}</div><p class="small mute">${r.note ? esc(r.note) : 'Check their ads above and the first three fill in. Ask the owner how many jobs they booked.'}</p>`;
}
async function runClientAi(id, k) {
  const c = S.clients[id]; if (!c) return;
  const v = i => $('#' + i)?.value?.trim() || '';
  let prompt;
  const who = `${c.name}, a ${c.trade || 'local business'} in ${c.town || 'town'}`;
  if (k === 'ad') { if (!v('ca_text')) { toast('Say what the ad should push.', true); return; } prompt = `Write 2 versions of a Facebook and Instagram ad for ${who}. What it should push: ${v('ca_text')}.
Rules:
${AD_RULES}
For each version give four lines: Headline, Text, Button (Call now or Get quote), Photo (what the picture should show). Label them Version 1 and Version 2.`; }
  else if (k === 'lead') { if (!v('ca_text')) { toast('Say what the lead asked for.', true); return; } prompt = `Write the text message the owner of ${who} should send right now to a new lead from their Facebook ad. The lead asked: "${v('ca_text')}". Rules: under 45 words, friendly, says who it's from, one question that moves it to a visit or a call, no invented prices or times, no emoji. Then write a second text for the next day if they don't answer, under 30 words. Label them First text and Next day.`; }
  else prompt = `Write a short, friendly monthly report email from ${S.me || 'the team'} at ${S.settings.agency} to ${c.contact || 'the owner'} at ${c.name} for ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}. Numbers this month from their Facebook and Instagram ads: ad spend ${v('ca_spend') ? '$' + v('ca_spend') : 'n/a'}, leads ${v('ca_leads') || 'n/a'}, calls ${v('ca_calls') || 'n/a'}, jobs booked ${v('ca_jobs') || 'n/a'}. Extra notes: ${v('ca_text') || 'none'}. Rules: plain text, under 160 words, start with the number the owner cares about most, give a cost per lead only if both spend and leads are given, say it plainly if a number is bad, say what we'll do next month, don't invent numbers or comparisons, include a subject line at the top.`;
  S.ai['cbusy:' + id] = true; renderDrawer();
  try { S.ai['ct:' + id] = await askText(prompt); } catch (e) { toast(e.message, true); }
  S.ai['cbusy:' + id] = false; renderDrawer();
}
async function aiTicket(tid) {
  const t = S.tickets[tid], c = S.clients[t?.clientId]; if (!t || !c) return;
  S.ai['ct:' + c.id] = 'Writing…'; renderDrawer();
  try { S.ai['ct:' + c.id] = await askText(`Draft a short, friendly reply from ${S.me || 'the team'} at ${S.settings.agency} to our client ${c.contact || ''} at ${c.name}. They asked (by ${t.channel}): "${t.title}. ${t.detail || ''}". Say what we'll do and by when (suggest a realistic time, e.g. within 2 days). Plain text, under 90 words, no promises about results.`); } catch (e) { S.ai['ct:' + c.id] = e.message; }
  renderDrawer();
}

/* ======================================================================
   SETUP
   ====================================================================== */
function vSetup() {
  const s = S.settings, sup = Object.values(S.suppress).sort((a, b) => b.at - a.at);
  const f = (k, label, type = 'text', extra = '', hint = '') => `<label>${label}<input type="${type}" data-sf="${k}" value="${esc(s[k] ?? '')}" ${extra}>${hint ? `<span class="small mute" style="font-weight:400">${hint}</span>` : ''}</label>`;
  return `
  <h1>Setup</h1>
  <div class="setcols">
    <div class="card"><h3>Your agency</h3><div class="grid" style="gap:10px">
      ${f('agency', 'Agency name')}
      <label>What you sell (AI uses this in every script and email)<textarea data-sf="offer" rows="3">${esc(s.offer)}</textarea></label>
      <div class="grid g2" style="gap:10px">${f('price', 'Price per client per month ($)', 'number', 'min="0"')}${f('goal', 'Monthly revenue goal ($)', 'number', 'min="0"')}</div>
      ${f('phone', 'Agency phone (shown on ad plans and emails)', 'tel')}${f('website', 'Website or Instagram link')}
      ${f('page', 'Your booking page', 'url', 'placeholder="https://"', 'Where people pick a time on your calendar. Once it\'s here, Outbound gives you a text with the link to send after a call.')}
      ${f('bizId', 'Your Meta business portfolio ID', 'text', 'inputmode="numeric" placeholder="Numbers only"', 'Clients need it to give you access to their Page and ads. It\'s in Meta Business Suite: Settings, then Business portfolio info.')}
    </div></div>
    <div class="card"><h3>Cold email</h3><div class="grid" style="gap:10px">
      ${f('address', 'Mailing address (required by law in every cold email)', 'text', 'placeholder="PO Box 123, Newtown, PA 18940"', 'A PO box or a virtual mailbox works, so you don\'t put a home address in hundreds of emails.')}
      ${f('dailyCap', 'Most emails per person per day', 'number', 'min="1" max="60"', '25 is safe for a newer Gmail account. Raise it slowly, a few a week.')}
      <label>Mode<select data-sf="mode"><option value="draft" ${s.mode !== 'send' ? 'selected' : ''}>Put them in Gmail Drafts (you press send)</option><option value="send" ${s.mode === 'send' ? 'selected' : ''}>Send right away</option></select></label>
      <p class="small mute">Emails go out from whichever Gmail is connected to Claude for the person clicking. Connect a KBP Gmail, never an account somebody else manages.</p>
    </div></div>
    <div class="card"><h3>Monthly client checklist</h3><label>One item per line<textarea data-sf="deliverables" rows="7">${esc(s.deliverables)}</textarea></label></div>
    <div class="card"><h3>Your data</h3><p class="mute small">${plural(leads().length, 'lead')} · ${plural(Object.keys(S.clients).length, 'client')} · ${plural(Object.keys(S.sends).length, 'email')} logged. Everyone you share KBP HQ with sees the same data.</p>
      <div class="row"><button data-act="exportCsv" ${cap.dl ? '' : 'disabled'}>Download leads as CSV</button></div>
      <h3 style="margin-top:18px">Do-not-email list (${sup.length})</h3>
      <div class="row" style="margin:8px 0"><input id="supadd" type="email" placeholder="name@business.com" style="flex:1 1 220px;width:auto"><button data-act="addSup">Add</button></div>
      <div class="log">${sup.slice(0, 30).map(x => `<div>${esc(x.email)} <span class="mute">· ${esc(x.reason || '')} · ${esc(fmtDate(x.at))}</span></div>`).join('') || '<p class="mute small">Nobody yet.</p>'}</div>
    </div>
    ${K.setup.map(f => { try { return f(); } catch (e) { console.error(e); return ''; } }).join('')}
  </div>`;
}
async function exportCsv() {
  if (!cap.dl) return;
  const cols = ['name', 'phone', 'email', 'town', 'state', 'trade', 'reviews', 'rating', 'status', 'owner', 'next', 'askFor', 'website', 'notes'];
  const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [['Business', 'Phone', 'Email', 'Town', 'State', 'Trade', 'Reviews', 'Rating', 'Status', 'Owner', 'Next', 'Ask for', 'Website', 'Notes', 'Score'].join(','), ...leads().map(l => [...cols.map(k => q(l[k])), score(l)].join(','))].join('\n');
  try { await cap.dl.save({ filename: `kbp-leads-${today()}.csv`, data: csv }); } catch (e) { if (e?.code !== 'declined') toast('Couldn\'t save: ' + (e?.message || e?.code), true); }
}

/* ======================================================================
   EVENTS
   ====================================================================== */
const ACT = {
  modalYes: () => closeModal(true), modalNo: () => closeModal(false),
  closeDrawer, openLead: d => openDrawer('lead', d.id), openClient: d => openDrawer('client', d.id),
  layout: d => { S.f.layout = d.v; renderMain(); }, page: d => { S.f.page += +d.v; renderLeadRows(); $('#leadrows')?.scrollIntoView({ block: 'start' }); },
  runFind, addFound, findAll: () => { S.find.results.forEach((b, i) => { S.find.sel[i] = !S.leads[leadId(b)] && b.alive !== 'closed'; }); renderMain(); },
  loadSheets, runImport, runCsv, addBook, pickCsv: () => $('#csvfile')?.click(),
  newLead: async () => {
    const id = 'l' + rid();
    await saveDoc('leads', id, { name: 'New lead', status: 'Not called', owner: S.me || '', source: 'Added by hand' }, true);
    openDrawer('lead', id);
    setTimeout(() => { const n = $('#drawer details'); if (n) n.open = true; }, 0);
  },
  quickLog: d => {
    const l = S.leads[d.id] || {}, text = `Called: ${d.t}`, redo = isRedo(l, text), was = redo ? { ...l, log: l.log.slice(1) } : l;
    const extra = { status: d.st, nextAt: '', next: d.d === '' ? '' : d.st === 'No answer' ? LIB.retry(was) : LIB.workday(+d.d) };
    if (!l.owner && S.me) extra.owner = S.me;
    logLead(d.id, text, extra, redo);
  },
  adMark: d => { const l = S.leads[d.id]; if (l) saveLead(d.id, { adSt: (l.adSt || '') === d.v ? '' : d.v }); },
  aiScript: d => aiScript(d.id), aiObj: d => aiObj(d.id), makeClient: d => makeClient(d.id),
  auditFor: d => { S.audit = { ...S.audit, leadId: d.id, data: null, err: '' }; closeDrawer(); location.hash = '#audit'; },
  delLead: async d => { if (await ask('Delete this lead?', 'Its notes and history go too. This can\'t be undone.', 'Delete')) { closeDrawer(); dropLead(d.id); } },
  stopSeq: d => { const l = S.leads[d.id]; if (!l?.seq) return; logLead(d.id, l.seq.stopped ? 'Removed from email sequence' : 'Stopped emails', { seq: l.seq.stopped ? null : { ...l.seq, stopped: true } }); },
  enrollOne: d => { const cid = $('#enrollc')?.value; if (!cid) return; logLead(d.id, `Added to campaign “${S.campaigns[cid]?.name}”`, { seq: { campaignId: cid, step: -1, enrolledAt: Date.now(), stopped: false } }); },
  runAudit, dlAudit,
  copyAudit: async () => { const d = S.audit.data || planOf(S.leads[S.audit.leadId]); if (!d) return; try { await navigator.clipboard.writeText(auditText(d)); toast('Copied.'); } catch { toast('Copy was blocked. Select the text and copy it instead.', true); } },
  newCamp, pickCamp: d => { S.mail.cid = d.id; renderMain(); }, enrollMany, aiOpeners, sendBatch, stopBatch: () => { S.mail.stop = true; toast('Stopping after this email…'); },
  delCamp: async d => { if (!(await ask('Delete this campaign?', 'Leads in it stop getting its emails. The send log stays.', 'Delete'))) return; for (const l of leads()) if (l.seq?.campaignId === d.id) await saveLead(l.id, { seq: null }); delete S.campaigns[d.id]; del('campaigns/' + d.id); S.mail.cid = ''; refresh(); },
  checkReplies, openThread: d => openThread(d.id), triage, sendReply: () => replyOut(false), draftReply: () => replyOut(true), applyStatus,
  unsubThread: async () => { const t = S.inbox.threads.find(x => x.id === S.inbox.open); if (t?.from) { await addSuppress(t.from, 'Replied stop'); toast('Added to the do-not-email list.'); } },
  newClient: async () => { const id = 'c' + rid(); await setClient(id, { name: 'New client', status: 'Trial', price: num(S.settings.price) || 300, start: today(), trialEnds: addDays(num(S.settings.trialDays) || 7), checks: {} }, true); openDrawer('client', id); },
  addTicket: d => { const title = $('#t_title')?.value.trim(); if (!title) { toast('Say what they asked for.', true); return; } saveDoc('tickets', 't' + rid(), { clientId: d.id, title, detail: $('#t_detail')?.value.trim() || '', channel: $('#t_ch')?.value || 'Call', status: 'Open', by: S.me }, true); },
  aiTicket: d => aiTicket(d.id),
  ctab: d => { S.ai['ctab:' + d.id] = d.v; S.ai['ct:' + d.id] = ''; renderDrawer(); },
  runClientAi: d => runClientAi(d.id, d.v),
  copyAi: async d => { try { await navigator.clipboard.writeText(S.ai['ct:' + d.id] || ''); toast('Copied.'); } catch { toast('Copy was blocked. Select the text and copy it instead.', true); } },
  delClient: async d => { if (await ask('Delete this client?', 'Their checklist and requests go too.', 'Delete')) { closeDrawer(); removeClient(d.id); } },
  exportCsv,
  addSup: async () => { const v = $('#supadd')?.value; if (!emailOk(v)) { toast('That doesn\'t look like an email address.', true); return; } await addSuppress(v, 'Added by hand'); $('#supadd').value = ''; }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.disabled) return;
  const fn = ACT[b.dataset.act]; if (!fn) return;
  if (b.tagName === 'A' && b.dataset.act !== 'auditFor') return;
  e.preventDefault();
  Promise.resolve(fn({ ...b.dataset }, b)).catch(err => toast(err?.message || String(err), true));
});
$('#drawerwrap').addEventListener('click', e => { if (e.target.id === 'drawerwrap') closeDrawer(); });
// preventDefault on an Escape that closes something, so it doesn't also stop a reading aloud
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modalwrap').hidden) { e.preventDefault(); closeModal(false); } else if (S.open) { e.preventDefault(); closeDrawer(); } } });

const CH = {
  fstatus: el => { S.f.status = el.value; S.f.page = 0; renderLeadRows(); },
  fowner: el => { S.f.owner = el.value; S.f.page = 0; renderLeadRows(); },
  ftrade: el => { S.f.trade = el.value; S.f.page = 0; renderLeadRows(); },
  fsort: el => { S.f.sort = el.value; S.f.page = 0; renderLeadRows(); },
  rowStatus: el => setStatus(el.dataset.id, el.value),
  rowOwner: el => saveLead(el.dataset.id, { owner: el.value }),
  findSel: el => { S.find.sel[el.dataset.i] = el.checked; const b = $('[data-act=addFound]'); if (b) b.textContent = `Add ${Object.values(S.find.sel).filter(Boolean).length} to leads`; },
  impSheet: el => { S.imp.sheets[+el.dataset.i].on = el.checked; },
  clientCheck: el => { const c = S.clients[el.dataset.id]; if (!c) return; const mk = monthKey(); const checks = { ...(c.checks || {}) }; checks[mk] = { ...(checks[mk] || {}), [el.dataset.i]: el.checked }; saveDoc('clients', c.id, { checks }); },
  ticketSt: el => saveDoc('tickets', el.dataset.id, { status: el.value })
};
document.addEventListener('change', e => {
  const el = e.target;
  for (const f of K.change) { try { if (f(el)) return; } catch (err) { console.error(err); } }
  if (el.id === 'me') { S.me = el.value; lsSet('kbp.me', S.me); refresh(); return; }
  if (el.id === 'csvfile') { onCsv(el.files?.[0]); el.value = ''; return; }
  if (el.id === 'a_lead') { pickAuditLead(); S.audit.data = null; renderMain(); return; }
  if (el.dataset.ch && CH[el.dataset.ch]) { CH[el.dataset.ch](el); return; }
  if (el.dataset.lf) {
    const k = el.dataset.lf, id = el.dataset.id, l = S.leads[id]; if (!l) return;
    let v = el.value;
    if (k === 'reviews' || k === 'rating') v = num(v);
    if (k === 'website' || k === 'fb') v = safeUrl(v) || (v ? 'https://' + v.replace(/^\w+:\/\//, '') : '');
    if (k === 'email') v = v.trim();
    if (k === 'status') { setStatus(id, v); return; }
    saveLead(id, k === 'next' ? { next: v, nextAt: '' } : { [k]: v }); return; // a new day drops the old call-back time
  }
  if (el.dataset.cl) {
    const k = el.dataset.cl; let v = el.value;
    if (k === 'price') v = num(v) || 0;
    if (k === 'stripe') v = v ? (safeUrl(v) || 'https://' + v.replace(/^\w+:\/\//, '')) : '';
    setClient(el.dataset.id, { [k]: v }); return;
  }
  if (el.dataset.sf) { const k = el.dataset.sf; let v = el.value; if (NUMS.includes(k)) v = num(v) || DEF[k]; if (k === 'bizId') v = v.replace(/\D/g, ''); if (k === 'page' && v.trim()) v = 'https://' + v.trim().replace(/^\w+:\/\//, ''); saveSettings({ [k]: v }); return; }
  if (el.dataset.cf || el.dataset.cs) { saveCampField(el); return; }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.in === 'q') { S.f.q = el.value; S.f.page = 0; renderLeadRows(); }
});

/* ---------- modules: what ads.js, jarvis.js, outbound.js and dashboard.js may use and hook into ---------- */
const K = {
  S, LIB, cap, $, $$, esc, num, money, pad, ymd, today, monthKey, plural, fmtDate, fmtWhen, addDays, hash, rid, sum, lsGet, lsSet, emailOk, safeUrl,
  PEOPLE, STATUSES, GROUPS, CLIENT_ST, VIEWS,
  toast, ask, refresh, banner, todayBody, openDrawer, closeDrawer, renderDrawer,
  put, del, saveDoc, logLead, dropLead, unwork, saveSettings, setClient, removeClient, mrrOf, totalMrr,
  leads, leadId, groupOf, score, scoreClass, reasons, firstName, digits, when, leadItem, stPill, pushback: OBJ, suppressed, delivList, adLib, adWords, adToggle, adMock, planOf, callTime, AD_RULES, footer, contactIndex,
  tool, askJSON, calendarEvent, findBusinesses, addBusinesses, loadSheets, runImport, checkReplies, sentToday, plain, emailsIn,
  views: {},     // view name -> render function
  acts: ACT,     // data-act click handlers
  change: [],    // el => true when handled
  data: [],      // collection name, after a database update
  mrr: [],       // a monthly-revenue change made in this view
  after: [],     // view name, after the main area renders
  setup: [],     // () => extra Setup cards
  clientTop: [], // client => a panel at the top of that client's details
  hotMods: {}    // name -> { save, load } across hot reloads
};

/* hot reload: keep where the person was */
function snapshotState() {
  const mods = {};
  for (const [k, m] of Object.entries(K.hotMods)) { try { mods[k] = m.save(); } catch (e) { console.error(e); } }
  return { view: S.view, f: S.f, open: S.open, mailCid: S.mail.cid, auditLead: S.audit.leadId, mods };
}
function start(d) {
  for (const mod of window.KBP_MODULES || []) { try { mod(K); } catch (e) { console.error('A KBP HQ module failed to load', e); } }
  if (d && typeof d === 'object') {
    if (d.f) S.f = { ...S.f, ...d.f };
    if (d.mailCid) S.mail.cid = d.mailCid;
    if (d.auditLead) S.audit.leadId = d.auditLead;
    for (const [k, m] of Object.entries(K.hotMods)) if (d.mods?.[k]) { try { m.load(d.mods[k]); } catch (e) { console.error(e); } }
    if (d.view && !location.hash) location.hash = '#' + d.view;
  }
  window.claude?.hot?.snapshot?.(snapshotState);
  addEventListener('hashchange', route);
  route();
  boot();
  if (d?.open) setTimeout(() => { if (S[d.open.kind === 'lead' ? 'leads' : 'clients'][d.open.id]) openDrawer(d.open.kind, d.open.id); }, 1500);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
