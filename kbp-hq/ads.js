/* KBP HQ: Facebook and Instagram ads for each client.
   Links a client to their Facebook Page and ad account, shows what the ads spent and brought in,
   and makes, turns on, pauses and budgets ads. Everything goes through the viewer's own Supermetrics
   connector, which holds their Facebook login, so no client password ever comes near this page.
   A new ad is always made paused, and nothing that can spend money happens without a yes first.
   A module for app.js (window.KBP_MODULES, see jarvis.js). jarvis.js and dashboard.js use K.ads. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function ads(K) {
'use strict';
const { S, LIB, $, esc, num, money, today, plural, fmtDate, fmtWhen, safeUrl, toast, ask } = K;

const SM = 'Supermetrics Marketing Analytics', DS = 'FA'; // FA is Supermetrics' name for Meta ads
const MANAGER = 'https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=';
const RUNS = new Set(['Trial', 'Active']); // the clients we owe ads to
const U = S.adsui = {};                    // what this person has open, per client
const ui = id => (U[id] = U[id] || { busy: '', err: '', ok: '', pick: null, form: null, days: 7, how: false, bud: null });
const clip = (t, n = 320) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const cash = (n, cur) => !cur || cur === 'USD' ? money(n) : `${Math.round(n || 0).toLocaleString('en-US')} ${cur}`;
const pause = ms => new Promise(r => setTimeout(r, ms));

/* redraw the open client without losing what someone is typing, or their place on the page */
function draw() {
  if (S.open?.kind !== 'client') return;
  const box = $('#drawer'), a = document.activeElement, inside = a && box.contains(a), field = inside && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (field && !a.dataset.adf) { K.refresh(); return; } // it waits until they leave the field
  const sel = !inside ? '' : a.dataset.adf ? `[data-adf="${a.dataset.adf}"]` : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '';
  let at = null; try { at = field ? [a.selectionStart, a.selectionEnd] : null; } catch { /* number fields have no cursor */ }
  const top = box.scrollTop;
  K.renderDrawer();
  box.scrollTop = top;
  const n = sel && box.querySelector(sel); if (!n) return;
  n.focus({ preventScroll: true });
  if (at?.[0] != null) { try { n.setSelectionRange(...at); } catch { /* same */ } }
}

/* ---------- asking Supermetrics ---------- */
/* the first value under a key, however deep: the answers are wrapped in one or two layers */
function dig(o, key, n = 0) {
  if (!o || typeof o !== 'object' || n > 7) return undefined;
  if (!Array.isArray(o) && o[key] != null) return o[key];
  for (const v of Object.values(o)) { const r = dig(v, key, n + 1); if (r !== undefined) return r; }
  return undefined;
}
const plain = x => clip(typeof x === 'string' ? x : x?.message || x?.detail || x?.reason || x?.error || '');
const texts = a => (Array.isArray(a) ? a : a ? [a] : []).map(plain).filter(Boolean);
async function sm(name, input) {
  let r; // a change that only needs an OK can come back dressed as an error, so look for the approval first
  try { r = await K.tool(SM, name, input); } catch (e) { if (dig(e.result, 'approval_ref')) return e.result; throw e; }
  if ((r?.success === false || r?.error) && !dig(r, 'approval_ref')) { const e = new Error(plain(r.error) || plain(r) || 'Supermetrics turned that down.'); e.code = 'refused'; throw e; }
  return r;
}
const get = (acct, type, params, max) => sm('campaign_and_resource_get', { ds_id: DS, account_id: acct, resource_type: type, ...(params ? { params } : {}), ...(max ? { max_rows: max } : {}) });
const list = r => { const a = r?.data?.data?.results ?? r?.data?.results; return Array.isArray(a) ? a : []; };
/* these mean the answer got lost, not that the change was refused */
const lost = e => ['server_unavailable', 'upstream_error', 'cancelled', 'response_too_large', 'timeout'].includes(e?.code);
/* what a change came back as: done, waiting for a yes at Supermetrics, partly done or refused */
function outcome(r) {
  const ref = dig(r, 'approval_ref'), ws = String(dig(r, 'write_status') || ''), why = [...texts(dig(r, 'failures')), ...texts(dig(r, 'refusals'))];
  if (ref) {
    const links = JSON.stringify(r).match(/https:\/\/[a-z0-9.-]*supermetrics\.com\/[^\s"'\\<>)]*/gi) || [];
    return { state: 'approval', ref: String(ref), url: links.find(u => /approv/i.test(u)) || links.find(u => !/purchase|\/\/docs\.|campaign-history/i.test(u)) || '' };
  }
  if (/partial/i.test(ws)) return { state: 'part', why, id: dig(r, 'campaign_id') };
  if (/fail|refus|reject/i.test(ws) || why.length) return { state: 'refused', why };
  return { state: 'done', id: dig(r, 'campaign_id') };
}

/* ---------- what is saved on the client ----------
   page and ad are {id, name}. ads holds the last look at the account. Every key is written each
   time, so an old value never lingers under a new one. */
const EMPTY = { at: 0, by: '', camps: [], res: null, ready: null, wait: null, since: '', week: '', cur: 'USD' };
const save = (id, patch) => { const c = S.clients[id]; return c ? K.setClient(id, { ads: { ...EMPTY, ...(c.ads || {}), ...patch } }) : null; };
const on = s => /^(enabled|active)$/i.test(s || '');
const live = k => k.on && !k.over;
const liveOf = c => (c.ads?.camps || []).filter(live);
const perDay = c => K.sum(liveOf(c), k => num(k.day) || 0);

function shapeCamp(x) {
  const p = x.platform_details || {};
  return { id: String(x.campaign_id), name: clip(x.name || 'Campaign', 120), on: on(x.status), over: p.schedule_status === 'ENDED', day: x.budget_type === 'DAILY' ? num(x.budget_amount) : null, own: !p.budget_level || p.budget_level === 'campaign', start: x.start_date || '', end: x.end_date || '', r: null };
}
function shapeReady(r) {
  const d = r?.data?.data || r?.data || {}, stops = d.blockers || [], all = [...stops, ...(d.warnings || [])], has = k => all.find(x => x?.reason === k);
  const hard = stops.find(x => !x?.approval_available), wr = has('WRITE_ACCESS_NOT_ENABLED');
  return { card: !has('FA_PAYMENT_METHOD_MISSING'), stop: hard ? plain(hard) : '', asks: !!wr, url: safeUrl(wr?.remediation_url) };
}

/* spend, leads and calls by day, from Facebook */
const FIELDS = ['Date', 'adcampaign_id', 'adcampaign_name', 'currency', 'cost', 'impressions', 'action_link_click', 'onsite_conversion.lead_grouped', 'offsite_conversions_fb_pixel_lead', 'click_to_call_call_confirm'];
async function results(acct) {
  let r = await sm('data_query', { ds_id: DS, ds_accounts: acct, fields: FIELDS.join(','), date_range_type: 'last_30_days_inc', max_rows: 1000 });
  for (let i = 0; i < 12 && r?.data?.schedule_id && !/^completed$/i.test(r.data.status || 'completed'); i++) {
    if (/fail|error/i.test(r.data.status)) throw new Error('Facebook\'s numbers didn\'t come back. Try again in a few minutes.');
    await pause(3000);
    r = await sm('get_async_query_results', { schedule_id: r.data.schedule_id });
  }
  let rows = r?.data?.data; if (typeof rows === 'string') { try { rows = JSON.parse(rows); } catch { rows = []; } }
  const ids = r?.data?.requested_field_ids || FIELDS, at = k => ids.indexOf(k), n = (x, k) => num(x[at(k)]) || 0;
  rows = (Array.isArray(rows) ? rows : []).filter(x => Array.isArray(x) && /^\d{4}-\d\d-\d\d/.test(String(x[at('Date')]))); // the first row is headings
  const add = list2 => list2.reduce((t, x) => ({ spend: t.spend + n(x, 'cost'), leads: t.leads + n(x, 'onsite_conversion.lead_grouped') + n(x, 'offsite_conversions_fb_pixel_lead'), calls: t.calls + n(x, 'click_to_call_call_confirm'), clicks: t.clicks + n(x, 'action_link_click'), views: t.views + n(x, 'impressions') }), { spend: 0, leads: 0, calls: 0, clicks: 0, views: 0 });
  const since = d => rows.filter(x => String(x[at('Date')]).slice(0, 10) >= d), d14 = since(K.addDays(-13)), by = {};
  for (const x of d14) (by[String(x[at('adcampaign_id')])] = by[String(x[at('adcampaign_id')])] || []).push(x);
  const from = (r?.notes || []).map(t => /results start from (\d{4}-\d\d-\d\d)/i.exec(t)?.[1]).find(Boolean) || '';
  return { res: { d7: add(since(K.addDays(-6))), d14: add(d14), mon: add(since(today().slice(0, 8) + '01')), from }, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, add(v)])), cur: rows.map(x => x[at('currency')]).find(Boolean) || '' };
}

/* read everything again: what's running, whether it can run, what it brought in, and any OK we're waiting on */
async function check(id) {
  const c = S.clients[id], acct = c?.ad?.id, u = ui(id);
  if (!acct) return { err: 'No ad account is linked to this client yet.' };
  if (u.busy) return { err: 'Already working on it. Give it a minute.' };
  u.busy = 'check'; u.err = ''; draw();
  const ref = c.ads?.wait?.ref;
  const [camps, ready, res, ok] = await Promise.allSettled([get(acct, 'campaigns', null, 50), get(acct, 'write_readiness'), results(acct), ref ? get(acct, 'approval_status', { approval_ref: ref }) : null]);
  u.busy = '';
  if (camps.status === 'rejected') { u.err = camps.reason?.message || 'That didn\'t load.'; draw(); return { err: u.err }; }
  const was = S.clients[id]?.ads || EMPTY, r = res.status === 'fulfilled' ? res.value : null, raw = list(camps.value).filter(x => !/removed|deleted|archived/i.test(x.status || ''));
  const now = raw.map(shapeCamp).sort((a, b) => live(b) - live(a) || String(b.start).localeCompare(String(a.start))).slice(0, 12);
  for (const k of now) k.r = r ? r.by[k.id] || null : (was.camps || []).find(x => x.id === k.id)?.r || null;
  let wait = was.wait || null;
  if (wait && ok.status === 'fulfilled' && ok.value) {
    const st = String(dig(ok.value, 'status') || '');
    if (!/pend|wait|request|open/i.test(st)) { wait = null; u.ok = /expired|unknown|reject|declin|cancel|denied/i.test(st) ? 'That approval ran out or was turned down, so nothing changed. Make the change again if you still want it.' : 'That approval went through.'; }
  }
  if (res.status === 'rejected') u.err = `The campaigns loaded, but not the numbers: ${res.reason?.message || 'try again in a minute.'}`;
  const began = !was.since && was.at && !(was.camps || []).some(live) && now.some(live);
  await save(id, { at: Date.now(), by: S.me || '', camps: now, res: r ? r.res : was.res || null, ready: ready.status === 'fulfilled' ? shapeReady(ready.value) : was.ready || null, wait, since: began ? today() : was.since || '', cur: r?.cur || raw.map(x => x.account_currency).find(Boolean) || was.cur || 'USD' });
  draw();
  return { ads: S.clients[id].ads };
}

/* ---------- linking a client ---------- */
/* words half the businesses in town have in their name, so sharing one says nothing about who it is */
const COMMON = new Set(('the and llc inc company service services pro pros group ads agency page local best home homes county american family brothers bros sons north south east west '
  + 'pest control exterminating extermination exterminators wildlife tree trees lawn landscape landscaping landscapes outdoor roof roofing roofs siding gutter gutters window windows fence fencing deck decks patio pool pools '
  + 'plumbing plumber hvac heating cooling air electric electrical electrician solar paint painting painters concrete paving masonry construction contractor contractors contracting remodeling restoration design build builders kitchen bath floor floors flooring epoxy '
  + 'garage door doors junk removal hauling moving movers cleaning cleaners carpet pressure washing care repair handyman auto mobile detailing detail ceramic coating').split(' '));
const wordsOf = t => String(t || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !COMMON.has(w));
/* the one in the list that shares the most of this client's own name, or nothing; never one another client already has */
function closest(c, a, k) {
  const mine = new Set(wordsOf(c.name)); let top = 0, hit = '';
  for (const x of a) { const n = usedBy(c.id, k, x.id) ? 0 : wordsOf(x.name).filter(w => mine.has(w)).length; if (n > top) { top = n; hit = x.id; } }
  return hit;
}
const usedBy = (id, k, v) => v ? Object.values(S.clients).find(x => x.id !== id && x[k]?.id === v) : null;
async function look(id) {
  const c = S.clients[id], u = ui(id); if (!c || u.busy) return;
  u.busy = 'look'; u.err = ''; draw();
  try {
    const r = await sm('accounts_discovery', { ds_id: DS });
    const accts = (dig(r, 'accounts') || []).map(a => ({ id: String(a.account_id || ''), name: clip(a.account_name || a.account_id, 90) })).filter(a => /^act_\d+$/.test(a.id));
    const pages = accts.length ? list(await get(accts[0].id, 'pages', null, 200)).map(p => ({ id: String(p.id || ''), name: clip(p.name || p.id, 90) })).filter(p => p.id) : [];
    u.pick = { accts, pages, page: c.page?.id || closest(c, pages, 'page'), ad: c.ad?.id || closest(c, accts, 'ad') };
  } catch (e) { u.err = e.message; }
  u.busy = ''; draw();
}
async function link(id) {
  const c = S.clients[id], u = ui(id), p = u.pick; if (!c || !p) return;
  const page = p.pages.find(x => x.id === p.page) || null;
  // an ad account number pasted from Ads Manager works too, for one the list doesn't show yet
  const typed = /act[=_](\d{6,})/.exec(p.paste || '')?.[1] || /^\s*(\d{6,})\s*$/.exec(p.paste || '')?.[1];
  const ad = typed ? { id: 'act_' + typed, name: `Ad account ${typed}` } : p.accts.find(x => x.id === p.ad) || null;
  if (!page && !ad) { toast('Pick their Page or their ad account first.', true); return; }
  const other = usedBy(id, 'ad', ad?.id) || usedBy(id, 'page', page?.id);
  if (other && !(await ask('Use the same one twice?', `That's already linked to ${other.name}. Two clients on one ad account can't be told apart.`, 'Link it anyway'))) return;
  const moved = (ad?.id || '') !== (c.ad?.id || '');
  K.setClient(id, { page, ad, ...(moved ? { ads: { ...EMPTY } } : {}) });
  u.pick = null; u.err = ''; u.ok = '';
  toast(`Linked to ${c.name}.`);
  if (ad && moved) check(id); else draw();
}
/* what to send the owner, so we get in without anyone's password */
function accessText(c) {
  const st = S.settings, who = String(c.contact || '').trim().split(/\s+/)[0], biz = String(st.bizId || '').trim();
  return `Hi${who ? ' ' + who : ''}, here's how to let us run your ads. You stay the owner and you never give anyone your password. It takes about 5 minutes on a computer.

1. Go to business.facebook.com and sign in. Open Settings, then Users, then Partners.
2. Click Add, then "Give a partner access to your assets".
3. Paste our business ID: ${biz || '[add it in KBP HQ under Setup]'}
4. Pick your Facebook Page and turn on ads.
5. Pick your ad account and turn on managing campaigns. If you don't have an ad account yet, make one in the same Settings under Accounts, then Ad accounts.
6. In Billing and payments, put your own card on the ad account. Facebook charges you directly, so you always see what's spent.

Text me when it's done and I'll check it.${S.me ? `\n${S.me}, ${st.agency}` : ''}`;
}

/* ---------- changing a campaign ----------
   A change is a plan first, so a person (or a card from Jarvis) can show it and get a yes. */
function planChange(id, kind, campId, day) {
  const c = S.clients[id], k = (c?.ads?.camps || []).find(x => x.id === campId), cur = c?.ads?.cur;
  if (!c?.ad) return { err: 'No ad account is linked to this client yet.' };
  if (!k) return { err: 'That campaign isn\'t in the last check. Check their ads again first.' };
  const p = { clientId: id, campId, kind, client: c.name, name: k.name };
  if (kind === 'pause') return k.on ? { ...p, title: `Pause “${k.name}”?`, text: `${c.name}'s ad stops showing and stops spending. You can turn it back on any time.`, yes: 'Pause it' } : { err: 'That one is already off.' };
  if (kind === 'on') {
    if (live(k)) return { err: 'That one is already on.' };
    if (k.over) return { err: `That campaign ended ${k.end ? fmtDate(k.end) : 'already'}. Change its end date in Ads Manager, or make a new ad here.` };
    return { ...p, day: k.day, title: `Turn on “${k.name}”?`, text: `It starts spending real money: ${k.day ? `about ${cash(k.day, cur)} a day` : 'the budget set inside it'}, charged by Facebook to the card on “${c.ad.name}”. Facebook reviews a new ad first, usually within a day.${c.ads?.ready?.card === false ? ' There\'s no card on that ad account yet, so it won\'t show until they add one.' : ''}`, yes: 'Turn it on' };
  }
  const d = Math.round(num(day) || 0);
  if (!k.own) return { err: 'The budget for that one sits inside its ad sets. Change it in Ads Manager.' };
  if (d < 5 || d > 500) return { err: 'Pick a daily budget from $5 to $500.' };
  if (d === k.day) return { err: `It's already ${cash(d, cur)} a day.` };
  return { ...p, day: d, was: k.day, title: `Change the budget to ${cash(d, cur)} a day?`, text: `“${k.name}” goes from ${k.day ? cash(k.day, cur) : 'its current budget'} to ${cash(d, cur)} a day, about ${cash(d * 7, cur)} a week, on ${c.name}'s card.${k.day && (d > k.day * 1.5 || d < k.day / 2) ? ' That\'s a big jump, so Facebook will start learning who to show it to again.' : ''}`, yes: `Make it ${cash(d, cur)} a day` };
}
const did = { on: 'It\'s on.', pause: 'It\'s paused.', budget: 'The budget is changed.' };
async function apply(p) {
  const c = S.clients[p.clientId], acct = c?.ad?.id, k = (c?.ads?.camps || []).find(x => x.id === p.campId);
  if (!acct || !k) return { state: 'refused', text: 'That campaign isn\'t on this client any more. Check their ads and try again.' };
  const body = { ds_id: DS, account_id: acct, campaign_id: k.id }, no = text => ({ state: 'refused', text });
  let o;
  try {
    if (p.kind === 'pause') body.status = 'PAUSED';
    else if (p.kind === 'budget') Object.assign(body, { budget_amount: p.day, budget_type: 'DAILY' });
    else {
      // an ad only shows when its ad set and the ad itself are on too. Never switch on one of several that somebody paused.
      const sets = list(await get(acct, 'campaigns', { campaign_id: k.id, campaign_detail_level: 'full' }))[0]?.ad_groups || [], inside = sets.flatMap(s => s.ads || []);
      if (!inside.length) return no('There\'s no ad inside that campaign yet. Make one first.');
      if (!sets.some(s => on(s.status) && (s.ads || []).some(a => on(a.status)))) {
        if (sets.length > 1 || inside.length > 1) return no('The ads inside that campaign are paused one by one. Open Ads Manager and turn on the one you want.');
        body.ad_groups = [{ id: String(sets[0].ad_group_id || sets[0].id), status: 'ENABLED', ads: [{ id: String(inside[0].id || inside[0].ad_id), status: 'ENABLED' }] }];
      }
      body.status = 'ENABLED';
    }
    o = outcome(await sm('manage_campaign', body));
  } catch (e) {
    if (lost(e)) return { state: 'unsure', text: 'Supermetrics didn\'t finish answering, so it may have gone through. Check their ads before you try again.' };
    return no(e.message);
  }
  if (o.state === 'approval') {
    await save(c.id, { wait: { ref: o.ref, what: p.title.replace(/\?$/, ''), url: o.url, at: Date.now() } });
    return { state: 'approval', url: o.url, text: 'Supermetrics wants your OK before it happens. Open the approval, say yes, then check again here.' };
  }
  if (o.state !== 'done') return { state: o.state === 'part' ? 'unsure' : 'refused', text: o.why[0] || 'Facebook turned that down. Open Ads Manager to see why.' };
  const a = S.clients[c.id]?.ads || EMPTY, first = p.kind === 'on' && !a.since && !(a.camps || []).some(live);
  await save(c.id, { camps: (a.camps || []).map(x => x.id !== k.id ? x : { ...x, ...(p.kind === 'budget' ? { day: p.day } : { on: p.kind === 'on' }) }), ...(first ? { since: today() } : {}) });
  return { state: 'done', text: did[p.kind] };
}
async function change(id, kind, campId, day) {
  const u = ui(id), p = planChange(id, kind, campId, day);
  if (p.err) { toast(p.err, true); return; }
  if (u.busy || !(await ask(p.title, p.text, p.yes))) return;
  u.busy = 'change'; u.err = ''; u.ok = ''; u.bud = null; draw();
  const o = await apply(p);
  u.busy = '';
  if (o.state === 'done') u.ok = o.text; else if (o.state !== 'approval') u.err = o.text;
  draw();
}

/* ---------- making a new ad ---------- */
const MILES = [10, 15, 20, 25, 30, 40, 50];
/* Facebook counts home repairs as "housing": the ad has to be marked, everyone 18 and up has to be able to see
   it, and the circle can't be smaller than 25 km. So 20 miles is the smallest choice here */
const REPAIR = /\b(roof|siding|gutter|hvac|heating|cooling|air condition|furnace|plumb|drains?\b|water heater|septic|electric|remodel|renovat|kitchen|bath(room|tub)?s?\b|basement|foundation|waterproof|restoration|water damage|mold|insulat|chimney|handyman|home (repair|improvement)|garage door|general contract)/i, WIDE = 20;
const fit = f => { if (f.housing) { f.min = 18; f.max = 65; f.miles = Math.max(WIDE, f.miles); } return f; };
function blank(c) {
  const pl = K.planOf(S.leads[c.leadId]), a = pl?.ads?.[0] || {}, d = num(pl?.daily_budget);
  return fit({ housing: REPAIR.test(c.trade || c.name || ''), goal: 'calls', push: '', headline: clip(a.headline || '', 60), text: String(a.text || '').slice(0, 400), hint: clip(a.photo || '', 160), photo: null, phone: c.phone || '', forms: null, formId: '', town: c.town || '', places: null, place: null, miles: 15, min: 25, max: 65, day: d ? Math.max(5, Math.min(100, Math.round(d))) : 20, key: K.rid() + K.rid(), bad: [] });
}
function openBuilder(id, pre = {}) {
  const c = S.clients[id]; if (!c) return false;
  const u = ui(id), f = u.form || blank(c);
  for (const [k, v] of Object.entries(pre)) if (v != null && v !== '') f[k] = v;
  u.form = fit(f); u.ok = '';
  K.openDrawer('client', id);
  setTimeout(() => $('#adform')?.scrollIntoView({ block: 'start' }), 80);
  return true;
}
const tenOf = p => { const d = K.digits(p); return d.length === 11 && d[0] === '1' ? d.slice(1) : d; };
function missing(c, f) {
  const out = [];
  if (!c.page) out.push('Link their Facebook Page first.');
  if (!c.ad) out.push('Link their ad account first.');
  if (!f.headline.trim()) out.push('Add a headline.'); else if (f.headline.length > 60) out.push('Shorten the headline. Under 40 characters is best.');
  if (!f.text.trim()) out.push('Add the words above the photo.');
  if (!f.photo) out.push('Add a photo of their work.');
  if (f.goal === 'calls' && tenOf(f.phone).length !== 10) out.push('Add the 10-digit number the ad should call.');
  if (f.goal === 'form' && !f.formId) out.push('Pick the lead form people fill in.');
  if (!f.place) out.push('Find their town and pick it.');
  if (!(f.day >= 5 && f.day <= 500)) out.push('Pick a daily budget from $5 to $500.');
  if (!(f.min >= 18 && f.max <= 65 && f.min < f.max)) out.push('Ages go from 18 to 65, youngest first.');
  return out;
}
function payload(c, f, dry) {
  const call = f.goal === 'calls', page = { page_id: c.page.id }, month = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  return {
    ds_id: DS, account_id: c.ad.id, ...(dry ? { validate_only: true } : { idempotency_key: f.key }),
    name: `${clip(f.headline, 60)} (${call ? 'calls' : 'form'}, ${month})`, status: 'PAUSED', budget_amount: f.day, budget_type: 'DAILY',
    platform_settings: { objective: 'OUTCOME_LEADS', campaign_budget_optimization: true, ...(f.housing ? { special_ad_categories: ['HOUSING'], special_ad_category_country: ['US'] } : {}) },
    // the ad set and the ad are ready to go; the paused campaign around them is what keeps it off
    ad_groups: [{
      name: `${f.place.name}, ${f.miles} miles, ${f.min} to ${f.max}`, status: 'ENABLED',
      platform_settings: { ...page, destination_type: call ? 'PHONE_CALL' : 'ON_AD', optimization_goal: call ? 'QUALITY_CALL' : 'LEAD_GENERATION' },
      targeting: { location_details: [{ type: 'city', key: f.place.key, name: f.place.name, country: 'US', radius: f.miles, distance_unit: 'mile' }], age_min: f.min, age_max: f.max, advantage_audience: false },
      ads: [{ name: clip(f.headline, 60), status: 'ENABLED', platform_settings: page, creative: { headlines: [f.headline.trim()], descriptions: [f.text.trim()], call_to_action: call ? 'CALL_NOW' : 'GET_QUOTE', ...(call ? { phone_number: '+1' + tenOf(f.phone) } : { lead_gen_form_id: f.formId }), asset_type: 'image', asset_data: f.photo.b64 } }]
    }]
  };
}
async function hasAd(acct, camp) {
  if (!camp) return true; // can't tell, so don't invite a second one
  try { return (list(await get(acct, 'campaigns', { campaign_id: String(camp), campaign_detail_level: 'full' }))[0]?.ad_groups || []).some(s => (s.ads || []).length); }
  catch { return true; }
}
async function make(id) {
  const c = S.clients[id], u = ui(id), f = u.form; if (!c || !f || u.busy) return;
  f.bad = missing(c, f); if (f.bad.length) { draw(); return; }
  u.busy = 'dry'; u.err = ''; u.ok = ''; draw();
  try {
    const d = (await sm('manage_campaign', payload(c, f, true)))?.data?.data || {}, no = texts(d.refusals);
    if (no.length || /fail|refus|block/i.test(d.status || '')) f.bad = no.length ? no : ['Facebook wouldn\'t take this ad as it is. Change the words or the photo and try again.'];
  } catch (e) { f.bad = [e.message]; }
  u.busy = ''; draw();
  if (f.bad.length) return;
  if (!(await ask('Make this ad?', `It passed the first checks. It's made switched off in “${c.ad.name}”, so nothing is spent until you turn it on. Once it's on, the budget is ${cash(f.day, c.ads?.cur)} a day.`, 'Make it, switched off'))) return;
  u.busy = 'make'; draw();
  let o;
  try { o = outcome(await sm('manage_campaign', payload(c, f, false))); }
  catch (e) {
    u.busy = '';
    // the same ad carries the same key, so sending it twice can't make two
    f.bad = [lost(e) ? 'Supermetrics didn\'t finish answering, so the ad may already be there. Tap “Check now” above. If it isn\'t in the list, press the button again.' : e.message];
    draw(); return;
  }
  u.busy = '';
  if (o.state === 'refused') { f.bad = o.why.length ? o.why : ['Facebook turned this ad down.']; f.key = K.rid() + K.rid(); draw(); return; }
  // Facebook only looks at the ad itself while it's being made, so the campaign can exist without it
  if (o.state === 'part' && !(await hasAd(c.ad.id, o.id))) {
    f.key = K.rid() + K.rid(); // the last key would only bring the same answer back
    f.bad = [...(o.why.length ? o.why : ['Facebook made the campaign but turned down the ad.']), 'Fix that and press the button again. The empty campaign it left behind is off, and you can delete it in Ads Manager.'];
    await check(id); return;
  }
  u.form = null;
  if (o.state === 'approval') { await save(id, { wait: { ref: o.ref, what: `New ad: ${clip(f.headline, 60)}`, url: o.url, at: Date.now() } }); draw(); return; }
  await check(id);
  u.ok = o.state === 'part' ? `The ad was made, but not all of it: ${o.why[0] || 'look at it in Ads Manager.'}` : 'The ad is made and switched off. Read it over, then turn it on.';
  draw();
}

/* a photo small enough to send, trimmed only if it's taller or wider than a feed shows */
async function shrink(file) {
  let b;
  try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error(/hei[cf]/i.test(`${file.type} ${file.name}`) ? 'That\'s an iPhone HEIC photo, which Facebook can\'t take from here. Save it as a JPG first, or send it to yourself by text and use that copy.' : 'That file didn\'t open as a picture. Use a JPG or PNG.'); }
  const w = b.width, h = b.height;
  if (Math.min(w, h) < 500) throw new Error('That picture is too small and would look blurry. Use one at least 500 pixels wide.');
  const cw = w / h > 1.91 ? Math.round(h * 1.91) : w, ch = w / h < 0.8 ? Math.round(w / 0.8) : h, k = Math.min(1, 1080 / Math.max(cw, ch));
  const cv = document.createElement('canvas'); cv.width = Math.round(cw * k); cv.height = Math.round(ch * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(b, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cv.width, cv.height); b.close?.();
  for (const q of [0.86, 0.74, 0.62, 0.5, 0.4]) {
    const url = cv.toDataURL('image/jpeg', q), b64 = url.slice(url.indexOf(',') + 1);
    if (b64.length < 450000) return { url, b64, cut: cw !== w || ch !== h };
  }
  throw new Error('That photo is too heavy to send, even shrunk. Try another one.');
}
async function findTown(id) {
  const u = ui(id), f = u.form; if (!f || u.busy) return;
  const [city, st] = f.town.split(',').map(x => x.trim()); if (!city || !S.clients[id]?.ad) { toast(city ? 'Link their ad account first.' : 'Type a town.', true); return; }
  u.busy = 'town'; draw();
  try {
    const want = String(st || '').toLowerCase(), code = r => LIB.STATE_NAME[String(r || '').toLowerCase()] || '';
    const all = list(await get(S.clients[id].ad.id, 'targeting_search', { query: city, type: 'city' }, 25)).filter(x => x.type === 'city' && x.country_code === 'US').map(x => ({ key: String(x.key), name: String(x.name), region: String(x.region || '') }));
    const same = want ? all.filter(x => code(x.region).toLowerCase() === want || x.region.toLowerCase() === want) : [];
    f.places = (same.length ? same : all).slice(0, 6); f.place = f.places.length === 1 ? f.places[0] : null;
    f.bad = f.places.length ? [] : [`Facebook doesn't know a town called ${city}. Try the biggest town near them.`];
  } catch (e) { f.bad = [e.message]; }
  u.busy = ''; draw();
}
async function loadForms(id) {
  const u = ui(id), f = u.form, c = S.clients[id]; if (!f || f.forms || !c?.ad || u.busy) return;
  u.busy = 'forms'; draw();
  try { f.forms = list(await get(c.ad.id, 'lead_forms', c.page ? { page_id: c.page.id } : null, 50)).map(x => ({ id: String(x.id || x.lead_gen_form_id || x.form_id || ''), name: clip(x.name || 'Lead form', 80) })).filter(x => x.id); f.formId = f.forms[0]?.id || ''; }
  catch (e) { f.forms = null; f.bad = [e.message]; }
  u.busy = ''; draw();
}
async function write(id) {
  const c = S.clients[id], u = ui(id), f = u.form; if (!c || !f || u.busy) return;
  u.busy = 'words'; draw();
  try {
    const r = await K.askJSON(`Write one Facebook and Instagram ad for ${c.name}, a ${c.trade || 'local business'}${c.town ? ` in ${c.town}` : ''}. ${f.push ? `What it should push: ${f.push}.` : 'Pick the service most people in this trade call about.'} People who see it ${f.goal === 'calls' ? 'tap a button to call' : 'fill in a short form for a quote'}.
Rules:
${K.AD_RULES}
- "photo" is one picture the owner could take with a phone this week.
Return JSON: {"headline":"","text":"","photo":""}`);
    if (!r?.text) throw new Error('AI came back empty. Try again.');
    f.headline = clip(r.headline || '', 60); f.text = String(r.text).trim().slice(0, 400); f.hint = clip(r.photo || '', 160);
  } catch (e) { toast(e.message, true); }
  u.busy = ''; draw();
}

/* ---------- the panel at the top of a client ---------- */
const btn = (act, id, label, cls = 'sm', extra = '') => `<button class="${cls}" data-act="${act}" data-id="${esc(id)}" ${extra}>${label}</button>`;
const spin = t => `<span class="spin"></span> ${t}`;
const out = (href, label) => `<a class="btn sm" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
function steps(c) {
  const a = c.ads || {}, camps = a.camps || [];
  const s = [['Their Facebook Page is linked', !!c.page, c.page?.name], ['Their ad account is linked', !!c.ad, c.ad?.name], ['Their own card is on the ad account', !!c.ad && a.ready?.card === true, c.ad && a.at && a.ready?.card === false ? 'Not yet. Facebook won\'t show ads until they add one in Billing and payments.' : ''], ['The first ad is made', camps.length > 0, ''], ['The ads are on', camps.some(live), '']];
  if (s.every(x => x[1])) return '';
  const next = s.findIndex(x => !x[1]);
  return `<ol class="adsteps">${s.map(([t, ok, v], i) => `<li class="${ok ? 'ok' : i === next ? 'next' : ''}"><span><b>${t}</b>${v ? `<span class="small mute">${esc(v)}</span>` : ''}</span><span class="small">${ok ? 'Done' : i === next ? 'Next' : ''}</span></li>`).join('')}</ol>`;
}
function picker(c, u) {
  const p = u.pick, id = esc(c.id), sel = (k, label, a, none) => a.length ? `<label>${label}<select data-adp="${k}" data-id="${id}"><option value="">${none}</option>${a.map(x => `<option value="${esc(x.id)}" ${x.id === p[k] ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : '';
  return `<div class="grid" style="gap:12px">${p.accts.length || p.pages.length ? `<p class="small mute" style="margin:0">These are what your Facebook login can open. If theirs isn't here, they haven't given you access yet.</p>` : '<p class="note warn" style="margin:0">Your Facebook login can\'t open any ad accounts yet. Send them the steps below first.</p>'}
    <div class="adtwo">${sel('page', 'Their Facebook Page', p.pages, 'Not in this list')}${sel('ad', 'Their ad account', p.accts, 'Not in this list')}</div>
    <label>Or paste their Ads Manager link<input data-adp="paste" data-id="${id}" value="${esc(p.paste || '')}" placeholder="https://adsmanager.facebook.com/…act=…" autocomplete="off"></label>
    <div class="row">${btn('adLink', c.id, 'Link to this client', 'go')}${btn('adPickNo', c.id, 'Cancel', 'ghost')}</div></div>`;
}
function howTo(c, u) {
  return `<div>${btn('adHow', c.id, u.how ? 'Hide the steps' : 'They need to give you access', 'sm', `aria-expanded="${u.how}"`)}
    ${u.how ? `<div class="grid" style="gap:10px;margin-top:10px"><p class="small" style="margin:0">Send this to the owner. Never take their password: sharing a login can get the account locked, and you don't need it.</p>${String(S.settings.bizId || '').trim() ? '' : '<p class="note warn" style="margin:0">Add your Meta business portfolio ID in <a href="#setup">Setup</a> first. They need it in step 3.</p>'}<div class="pre">${esc(accessText(c))}</div><div class="row">${btn('adCopy', c.id, 'Copy the message')}</div><p class="small mute" style="margin:0">After they accept, open your own Meta Business settings and add yourself to their Page and ad account. Then look for them here.</p></div>` : ''}</div>`;
}
function tiles(c, u) {
  const a = c.ads, r = a.res?.[u.days === 14 ? 'd14' : 'd7']; if (!r) return '';
  const got = r.leads + r.calls, t = [['Spent', cash(r.spend, a.cur)], ['Leads', r.leads.toLocaleString('en-US')], ['Calls', r.calls.toLocaleString('en-US')], ['Each one cost', got ? cash(r.spend / got, a.cur) : r.spend ? 'None yet' : '–']];
  return `<div><div class="spread" style="margin-bottom:8px"><div class="tabs" role="group" aria-label="How far back">${[7, 14].map(n => `<button class="sm" data-act="adDays" data-id="${esc(c.id)}" data-v="${n}" aria-pressed="${u.days === n}">Last ${n} days</button>`).join('')}</div></div>
    <div class="adnums">${t.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <p class="small mute">Calls are Facebook's own estimate, so ask the owner how many real ones came in.${r.spend && !got ? ' Give a new ad about a week before you judge it.' : ''}${a.res.from && a.res.from > K.addDays(-13) ? ` Numbers go back to ${esc(fmtDate(a.res.from))}.` : ''}</p></div>`;
}
function campRow(c, k, u) {
  const cur = c.ads.cur, busy = u.busy ? 'disabled' : '', r = k.r, id = c.id, v = `data-v="${esc(k.id)}" ${busy}`;
  const what = [k.over ? `Ended${k.end ? ` ${fmtDate(k.end)}` : ''}` : k.on ? 'On' : 'Off', k.day ? `${cash(k.day, cur)} a day` : '', r?.spend ? `${cash(r.spend, cur)} spent in 14 days, ${plural(r.leads, 'lead')}, ${plural(r.calls, 'call')}` : ''].filter(Boolean).join(' · ');
  return `<div class="adcamp"><div><b>${esc(k.name)}</b><p class="small mute">${live(k) ? '<i class="addot" aria-hidden="true"></i>' : ''}${esc(what)}</p></div>
    <div class="row">${k.over ? '' : live(k) ? btn('adPause', id, 'Pause', 'sm', v) : btn('adOn', id, 'Turn on', 'sm', v)}${k.own && !k.over ? btn('adBud', id, 'Budget', 'sm', `${v} aria-expanded="${u.bud?.id === k.id}"`) : ''}</div>
    ${u.bud?.id === k.id ? `<div class="adbud"><label>Dollars a day<input type="number" min="5" max="500" step="1" inputmode="numeric" data-adf="bud" data-id="${esc(id)}" value="${esc(u.bud.v)}"></label>${btn('adBudOk', id, 'Change it', 'dark', busy)}${btn('adBud', id, 'Cancel', 'ghost', v)}</div>` : ''}</div>`;
}
const countOf = (t, n) => `${t.length} of ${n} characters`;
const adOf = (c, f) => K.adMock({ page: c.page?.name || c.name, text: f.text || 'Your words show up here.', headline: f.headline || 'Your headline', button: f.goal === 'calls' ? 'Call now' : 'Get quote', photo: f.hint || 'A real photo of their work', img: f.photo?.url });
function costOf(c, f) {
  const cur = c.ads?.cur, d = num(f.day) || 0;
  return `${cash(d, cur)} a day is about ${cash(d * 7, cur)} a week, on ${esc(c.name)}'s own card.${d < 15 ? ' Under $15 a day, it takes Facebook a long time to find the right people.' : ''}`;
}
function builder(c, u) {
  const f = u.form, id = esc(c.id), busy = u.busy ? 'disabled' : '', can = c.page && c.ad;
  const inp = (k, label, type = 'text', extra = '') => `<label>${label}<input type="${type}" data-adf="${k}" data-id="${id}" value="${esc(f[k] ?? '')}" ${extra}></label>`;
  const pick = (k, label, a) => `<label>${label}<select data-adf="${k}" data-id="${id}">${a.map(([v, t]) => `<option value="${esc(v)}" ${String(f[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<section class="adform" id="adform" aria-label="New ad"><div class="spread"><h3>New ad</h3>${btn('adClose', c.id, 'Close', 'sm ghost')}</div>
    ${can ? '' : '<p class="note warn" style="margin:0">Link their Page and ad account above before this can be made. What you type here is kept while this is open.</p>'}
    <div class="adtwo"><div class="grid" style="gap:12px">
      <div><span class="flab">When someone taps the ad, they should</span><div class="tabs" role="group" aria-label="What the ad asks for">${[['calls', 'Call them'], ['form', 'Fill in a form']].map(([v, t]) => `<button class="sm" data-act="adGoal" data-id="${id}" data-v="${v}" aria-pressed="${f.goal === v}">${t}</button>`).join('')}</div></div>
      ${inp('push', 'What should it push?', 'text', 'placeholder="Ant treatment, same-week visits"')}
      <div>${btn('adWrite', c.id, u.busy === 'words' ? spin('Writing…') : 'Write it with AI', 'sm', K.cap.sample ? busy : 'disabled')}</div>
      <div>${inp('headline', 'Headline', 'text', 'maxlength="60"')}<span class="small mute" id="adhc">${countOf(f.headline, 40)}</span></div>
      <label>Words above the photo<textarea data-adf="text" data-id="${id}" rows="4" maxlength="400">${esc(f.text)}</textarea></label>
      <div><span class="flab">Photo of their work</span><label class="btn sm adfile">${f.photo ? 'Change the photo' : 'Choose a photo'}<input type="file" accept="image/jpeg,image/png,image/webp" data-adf="photo" data-id="${id}"></label>
        <p class="small mute" style="margin:6px 0 0">${f.photo ? (f.photo.cut ? 'Added, and trimmed a little to fit the feed. Check the preview.' : 'Added. Check the preview.') : `A real photo beats a stock one. JPG or PNG.${f.hint ? ` Good one for this ad: ${esc(f.hint)}` : ''}`}</p></div>
      ${f.goal === 'calls' ? inp('phone', 'Number the ad calls', 'tel') : u.busy === 'forms' ? `<p class="small" style="margin:0">${spin('Looking for their lead forms…')}</p>` : f.forms?.length ? pick('formId', 'Which lead form', f.forms.map(x => [x.id, x.name])) : `<p class="note warn" style="margin:0">${f.forms ? 'There are no lead forms on this Page yet. Make one in Ads Manager under Instant forms, or use “Call them”.' : 'Link their Page and ad account to see their lead forms.'}</p>`}
    </div><div class="grid" style="gap:12px;align-content:start">
      <div id="adprev">${adOf(c, f)}</div>
      <div><div class="adfind">${inp('town', 'Town to show it around', 'text', 'placeholder="Valdosta, GA"')}${btn('adTown', c.id, u.busy === 'town' ? spin('') : 'Find', '', busy)}</div>
        ${f.places?.length ? `<div class="grid" style="gap:6px;margin-top:8px" role="radiogroup" aria-label="Pick the town">${f.places.map((p, i) => `<label class="check"><input type="radio" name="adplace" data-adf="place" data-id="${id}" value="${i}" ${f.place?.key === p.key ? 'checked' : ''}> ${esc(p.name)}, ${esc(p.region)}</label>`).join('')}</div>` : ''}</div>
      <div class="adthree">${pick('miles', 'Miles around it', MILES.filter(m => !f.housing || m >= WIDE).map(m => [m, `${m} miles`]))}${f.housing ? '<p class="small mute adages">Everyone 18 and up. Facebook doesn\'t allow ages to be picked for these.</p>' : inp('min', 'Youngest', 'number', 'min="18" max="64"') + inp('max', 'Oldest', 'number', 'min="19" max="65"')}</div>
      <div><label class="check"><input type="checkbox" data-adf="housing" data-id="${id}" ${f.housing ? 'checked' : ''}> This ad is for home repairs</label>
        <p class="small mute" style="margin:4px 0 0">${f.housing ? 'It will be marked as a housing ad, which is how Facebook wants repair work labeled: roofing, heating and air, plumbing, electrical, remodeling.' : 'Tick this for roofing, heating and air, plumbing, electrical or remodeling. Facebook can turn those down when they aren\'t marked.'}</p></div>
      <div>${inp('day', 'Dollars a day', 'number', 'min="5" max="500" step="1" inputmode="numeric"')}<p class="small mute" id="adcost" style="margin:6px 0 0">${costOf(c, f)}</p></div>
    </div></div>
    ${f.bad.length ? `<div class="note bad" role="alert"><b>Fix this first</b><ul style="margin:6px 0 0;padding-left:20px">${f.bad.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    <div class="row">${btn('adMake', c.id, u.busy === 'dry' ? spin('Checking it with Facebook…') : u.busy === 'make' ? spin('Making it…') : 'Check it, then make it switched off', 'go', busy)}</div>
    <p class="small mute" style="margin:0">Get the owner's OK on the words and the photo. Ads for jobs, loans, politics, or homes for sale or rent have their own rules at Facebook, so build those in Ads Manager.${f.goal === 'form' ? ' The Page owner also has to accept Facebook\'s <a href="https://www.facebook.com/ads/leadgen/tos" target="_blank" rel="noopener">lead ad terms</a> once.' : ' Calls can come at any hour, so tell them to check for missed calls each morning.'}</p>
  </section>`;
}
function panel(c) {
  const u = ui(c.id), a = c.ads || EMPTY, camps = a.camps || [], id = c.id, busy = u.busy ? 'disabled' : '', parts = [];
  const week = c.status === 'Trial' && a.since && a.week !== 'no' && String(c.start || '') < a.since;
  if (a.wait) parts.push(`<div class="note warn"><b>Waiting for your OK: ${esc(a.wait.what)}</b><p style="margin:4px 0 10px">Supermetrics holds changes to ads until you approve them there. Nothing has happened yet.</p><div class="row">${safeUrl(a.wait.url) ? `<a class="btn sm" href="${esc(safeUrl(a.wait.url))}" target="_blank" rel="noopener">Open the approval</a>` : ''}${btn('adCheck', id, u.busy === 'check' ? spin('Checking…') : 'I approved it, check again', 'sm', busy)}${btn('adForget', id, 'Forget it', 'sm ghost', busy)}</div></div>`);
  if (u.ok) parts.push(`<p class="note adok" role="status">${esc(u.ok)}</p>`);
  if (u.err) parts.push(`<p class="note bad" role="alert">${esc(u.err)}</p>`);
  if (week) parts.push(`<div class="note"><b>Their ads went on ${a.since === today() ? 'today' : esc(fmtDate(a.since))}.</b><p style="margin:4px 0 10px">Their free trial started ${c.start ? esc(fmtDate(c.start)) : 'before that'}, when nothing was running. Restart it so they get the full ${num(S.settings.trialDays) || 7} days of ads?</p><div class="row">${btn('adWeek', id, 'Restart their free trial', 'dark')}${btn('adWeekNo', id, 'Leave it', 'ghost')}</div></div>`);
  parts.push(steps(c));
  if (u.pick) parts.push(picker(c, u));
  else if (!c.ad || !c.page) parts.push(`<div class="grid" style="gap:12px">${c.ad || c.page ? '' : '<p style="margin:0">Link their Facebook Page and ad account. Then you and Jarvis can make their ads, turn them on and off, and see what they bring in, all from here.</p>'}<div class="row">${btn('adLook', id, u.busy === 'look' ? spin('Looking…') : c.ad ? 'Find their Page' : c.page ? 'Find their ad account' : 'Find their Page and ad account', 'go', busy)}</div></div>`);
  if (c.ad && a.at) parts.push(tiles(c, u));
  if (camps.length) parts.push(`<div class="adcamps">${camps.slice(0, 6).map(k => campRow(c, k, u)).join('')}${camps.length > 6 ? `<p class="small mute">And ${camps.length - 6} older ones in Ads Manager.</p>` : ''}</div>`);
  if (c.ad && a.ready?.stop) parts.push(`<p class="note warn">${esc(a.ready.stop)}</p>`);
  else if (c.ad && a.ready?.asks && !a.wait) parts.push(`<p class="small mute">Each change needs a quick OK at Supermetrics.${a.ready.url ? ` To skip that, <a href="${esc(a.ready.url)}" target="_blank" rel="noopener">turn on write access</a> for this ad account.` : ''}</p>`);
  if (c.ad && !u.form) parts.push(`<div class="row">${btn('adNew', id, 'New ad', camps.length ? 'dark' : 'go', busy)}${out(MANAGER + c.ad.id.replace(/\D/g, ''), 'Ads Manager')}${c.page ? out(K.adLib('', c.page.id), 'Their live ads') + out(`https://www.facebook.com/${encodeURIComponent(c.page.id)}`, 'Their Page') : ''}${btn('adLook', id, 'Change the link', 'sm ghost', busy)}</div>`);
  if (u.form) parts.push(builder(c, u));
  if (!c.ad || !c.page) parts.push(howTo(c, u));
  return `<section class="adpanel" aria-label="Meta ads"><div class="spread"><h3>${c.ad ? 'Meta ads' : 'Meta ad link'}</h3>${c.ad ? `<span class="row" style="gap:8px"><span class="small mute">${a.at ? `Checked ${esc(fmtWhen(a.at))}` : 'Not checked yet'}</span>${btn('adCheck', id, u.busy === 'check' ? spin('Checking…') : 'Check now', 'sm', busy)}</span>` : ''}</div>${parts.filter(Boolean).join('')}</section>`;
}
K.clientTop.push(panel);

/* ---------- clicks and typing ---------- */
Object.assign(K.acts, {
  adLook: d => look(d.id), adPickNo: d => { ui(d.id).pick = null; draw(); }, adLink: d => link(d.id),
  adHow: d => { const u = ui(d.id); u.how = !u.how; draw(); },
  adCopy: async d => { try { await navigator.clipboard.writeText(accessText(S.clients[d.id])); toast('Copied. Text or email it to them.'); } catch { toast('Copy was blocked. Select the text and copy it instead.', true); } },
  adCheck: d => { ui(d.id).ok = ''; return check(d.id); },
  adForget: async d => { if (await ask('Forget this change?', 'It comes off this page. If you already approved it at Supermetrics, it still happens.', 'Forget it')) { await save(d.id, { wait: null }); draw(); } },
  adDays: d => { ui(d.id).days = +d.v; draw(); },
  adOn: d => change(d.id, 'on', d.v), adPause: d => change(d.id, 'pause', d.v),
  adBud: d => { const u = ui(d.id), k = (S.clients[d.id]?.ads?.camps || []).find(x => x.id === d.v); u.bud = u.bud?.id === d.v ? null : { id: d.v, v: k?.day || 20 }; draw(); $('#drawer [data-adf="bud"]')?.select?.(); },
  adBudOk: d => { const b = ui(d.id).bud; return b && change(d.id, 'budget', b.id, b.v); },
  adWeek: d => { const n = num(S.settings.trialDays) || 7, since = S.clients[d.id].ads.since, end = new Date(since + 'T12:00:00'); end.setDate(end.getDate() + n); K.setClient(d.id, { start: since, trialEnds: K.ymd(end) }); toast(`Their free trial now ends ${fmtDate(K.ymd(end))}.`); draw(); },
  adWeekNo: async d => { await save(d.id, { week: 'no' }); draw(); },
  adNew: d => { ui(d.id).form = blank(S.clients[d.id]); ui(d.id).ok = ''; draw(); $('#adform')?.scrollIntoView({ block: 'start' }); if (S.clients[d.id].town) findTown(d.id); },
  adClose: async d => { const u = ui(d.id), f = u.form; if ((f?.photo || f?.push) && !(await ask('Close this ad?', 'What you wrote here is lost.', 'Close it', 'Keep writing'))) return; u.form = null; draw(); },
  adGoal: d => { const f = ui(d.id).form; if (!f) return; f.goal = d.v; f.bad = []; draw(); if (d.v === 'form') loadForms(d.id); },
  adWrite: d => write(d.id), adTown: d => findTown(d.id), adMake: d => make(d.id),
  adAll: async () => { for (const c of Object.values(S.clients)) if (RUNS.has(c.status) && c.ad) { const r = await check(c.id); if (r.err) { toast(`${c.name}: ${r.err}`, true); if (!r.ads) break; } } K.refresh(); }
});
const NUMF = new Set(['miles', 'min', 'max', 'day']);
function typed(el) {
  const k = el.dataset.adf, u = ui(el.dataset.id), c = S.clients[el.dataset.id], f = u.form;
  if (k === 'bud') { if (u.bud) u.bud.v = el.value; return true; }
  if (!f || !c) return true;
  if (k === 'photo') return true;
  if (k === 'place') { f.place = f.places?.[+el.value] || null; return true; }
  if (k === 'housing') { if (f.housing !== el.checked) { f.housing = el.checked; if (!f.housing) f.min = 25; fit(f); draw(); } return true; }
  f[k] = NUMF.has(k) ? Math.round(num(el.value) || 0) : el.value;
  if (k === 'town') f.place = null; // a different town has to be found again
  // only the preview changes while someone types, so the cursor stays where it is
  const p = $('#adprev'), n = $('#adhc'), m = $('#adcost');
  if (p && (k === 'headline' || k === 'text')) p.innerHTML = adOf(c, f);
  if (n && k === 'headline') n.textContent = countOf(f.headline, 40);
  if (m && k === 'day') m.innerHTML = costOf(c, f);
  return true;
}
document.addEventListener('input', e => { if (e.target.dataset?.adf) typed(e.target); });
K.change.push(el => {
  if (el.dataset.adp) { const p = ui(el.dataset.id).pick; if (p) p[el.dataset.adp] = el.value; return true; }
  if (!el.dataset.adf) return false;
  if (el.dataset.adf === 'photo') {
    const file = el.files?.[0], u = ui(el.dataset.id); if (!file || !u.form) return true;
    shrink(file).then(p => { if (u.form) { u.form.photo = p; u.form.bad = []; } draw(); }, e => { toast(e.message, true); });
    return true;
  }
  return typed(el);
});

/* ---------- what the rest of KBP HQ reads ---------- */
const mine = () => Object.values(S.clients).filter(c => RUNS.has(c.status));
/* one short line for a client card */
function line(c) {
  if (!RUNS.has(c.status) && !c.ad) return '';
  const a = c.ads || EMPTY, n = liveOf(c).length, d = perDay(c);
  if (a.wait) return 'Ads: waiting for your OK';
  if (!c.ad) return 'Ads: no ad account linked';
  if (!a.at) return 'Ads: linked, not checked yet';
  if (n) return `Ads: ${n === 1 ? 'on' : `${n} on`}${d ? `, ${cash(d, a.cur)} a day` : ''}`;
  return (a.camps || []).length ? 'Ads: all off' : 'Ads: none made yet';
}
/* at most one thing per client that stands between them and running ads */
function alerts() {
  const list3 = [];
  for (const c of mine()) {
    const a = c.ads || EMPTY, camps = a.camps || [];
    const say = !c.ad ? ['bad', 'no ad account linked yet, so their ads can\'t be seen or run from here.'] : a.wait ? ['bad', 'an ad change is waiting for your OK.'] : !a.at ? ['warn', 'their ads are linked but nobody has checked them.']
      : a.ready?.card === false ? ['bad', 'no card on their ad account, so ads won\'t show.'] : !camps.length ? ['bad', 'no ad made yet.'] : !camps.some(live) ? ['bad', 'their ads are all off.']
      : Date.now() - a.at > 3 * 864e5 ? ['warn', `nobody has checked their ads since ${fmtDate(a.at)}.`] : null;
    if (say) list3.push({ tone: say[0], text: `${c.name}: ${say[1]}`, act: 'openClient', id: c.id, v: '', label: 'Open' });
  }
  return list3;
}
/* what Jarvis knows about a client's ads */
function brief(c) {
  const a = c.ads || EMPTY, n = r => r ? { spent: Math.round(r.spend * 100) / 100, leads: r.leads, calls_estimate: r.calls } : null;
  return { facebook_page: c.page?.name || 'not linked', ad_account: c.ad?.name || 'not linked', last_checked: a.at ? fmtWhen(a.at) : 'never', card_on_ad_account: a.ready ? a.ready.card : 'unknown', waiting_for_your_ok: a.wait?.what || null, last_7_days: n(a.res?.d7), last_14_days: n(a.res?.d14),
    campaigns: (a.camps || []).slice(0, 6).map(k => ({ name: k.name, state: k.over ? 'ended' : k.on ? 'on' : 'off', dollars_a_day: k.day, last_14_days: n(k.r) })) };
}
/* this month so far, for the report email */
function reportNums(id) {
  const c = S.clients[id], a = c?.ads, r = a?.res?.mon; if (!r) return {};
  const first = today().slice(0, 8) + '01', late = a.res.from && a.res.from > first;
  return { spend: Math.round(r.spend), leads: r.leads, calls: r.calls, note: `${late ? `These only go back to ${fmtDate(a.res.from)}, so add anything earlier from Ads Manager.` : `These run from ${fmtDate(first)} to ${fmtWhen(a.at)}.`} Ask the owner how many jobs they booked.` };
}
K.ads = {
  alerts, brief, line, reportNums, check, openBuilder, plan: planChange, apply,
  clients: mine, live: liveOf, perDay, cash,
  /* a campaign by the words someone used for it; the only one if there's just one */
  find: (c, t) => { const a = c?.ads?.camps || [], q = String(t || '').trim().toLowerCase(); return a.find(k => k.name.toLowerCase() === q) || (q && a.find(k => k.name.toLowerCase().includes(q))) || (a.length === 1 ? a[0] : null); }
};
K.hotMods.ads = {
  save: () => Object.fromEntries(Object.entries(U).filter(([, u]) => u.form).map(([k, u]) => [k, { ...u.form, photo: null }])),
  load: d => { for (const [k, f] of Object.entries(d || {})) ui(k).form = f; }
};
});
