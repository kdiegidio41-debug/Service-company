/* KBP HQ: Ada's campaign sheet. You hand her the photos and videos. She fills in everything Meta asks for: the goal, the
   budget, the days, the towns, the ages, where it shows and the words for each picture, each with a short reason.
   What a rule or an answer from the owner settles is worked out here, so it's never a guess. Claude looks at the pictures,
   picks what's left and writes. The sheet is a card on her desk (desk/{id}, kind 'camp'), so it's there on every device.
   "Put it in Meta" has Facebook check it first and then makes the whole campaign in one go, always switched off.
   A module for app.js, loaded after desks.js. meta.js has the link to Meta, and everything about ads that already exist. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function campaign(K) {
'use strict';
const { S, LIB, $, esc, num, money, today, plural, safeUrl, toast, ask } = K, FL = K.floor, { F, sec } = FL, A = K.ads, { sm, get, list, lost, dig, outcome } = A.api;
const cut = (v, n = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), para = (v, n) => String(v ?? '').trim().slice(0, n), low = v => cut(v).toLowerCase(), spin = t => `<span class="spin"></span> ${t}`;
const MOST = 5, MILES = [10, 15, 20, 25, 30, 40, 50], ROOM = 96e4; // one call to a connector takes 1 MiB, pictures and all
/* Facebook counts home repairs and real estate as "housing": the ad has to be marked, everyone 18 and up has to be able to see
   it, and the circle can't be smaller than 25 km. So 20 miles is the smallest choice here */
const REPAIR = /\b(roof|siding|gutter|hvac|heating|cooling|air condition|furnace|plumb|drains?\b|water heater|septic|electric|remodel|renovat|kitchen|bath(room|tub)?s?\b|basement|foundation|waterproof|restoration|water damage|mold|insulat|chimney|handyman|home (repair|improvement)|garage door|general contract|painting|painters?\b|real ?estate|realt(or|y))/i, WIDE = 20;
const WHERE = [['auto', 'Everywhere it\'s cheapest'], ['main', 'Only feeds, stories and reels']], MAIN = { platforms: ['facebook', 'instagram'], facebook_positions: ['feed', 'story', 'facebook_reels'], instagram_positions: ['stream', 'story', 'reels'] };
const NEW = { pics: [], vids: [] }, N = () => { const n = FL.form('ada'); for (const k in NEW) n[k] = Array.isArray(n[k]) ? n[k] : []; return n; }; // what's being handed to her now
const B = {}, W = {}, b = id => (B[id] = B[id] || { busy: '', bad: [], forms: null }); // per sheet: what's going on, and what's typed but not saved yet
const cur = k => W[k.id] ? { ...k, ...W[k.id] } : k, clientOf = k => S.clients[k?.clientId], sheets = st => Object.values(S.desk).filter(k => k.a === 'ada' && k.kind === 'camp' && k.status === st);
const most = () => Math.min(500, num(FL.doc('ada').max) || 50), cash = (c, n) => A.cash(n, c?.ads?.cur), ten = p => { const d = K.digits(p); return d.length === 11 && d[0] === '1' ? d.slice(1) : d; };
const tel = p => { const d = ten(p); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : cut(p, 40); }, bigDay = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const and = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0] || '', isDay = d => /^\d{4}-\d\d-\d\d$/.test(d || ''), ahead = d => isDay(d) && d > today() ? d : '';
function save(id, more = {}) { const w = W[id]; delete W[id]; return S.desk[id] && (w || Object.keys(more).length) ? K.saveDoc('desk', id, { ...(w || {}), ...more }) : Promise.resolve(false); }
const work = k => (W[k.id] = W[k.id] || structuredClone({ f: k.f, ads: k.ads, why: k.why || {}, geo: k.geo || [] }));

/* ---------- the photos ----------
   They're kept in this artifact's own file store, so they're there tomorrow too. In a view that doesn't have it they
   last as long as the page is open, and the sheet says so when one is gone. */
const mem = new Map(), local = p => String(p).startsWith('mem-'), src = p => !p ? '' : local(p) ? mem.get(p)?.url || '' : '/_blob/' + p; let store = null;
window.claude?.use?.('assets').then(s => { store = s; }).catch(() => {});
async function keepPic(blob) {
  for (let n = 0; store && n < 2; n++) {
    try { return (await store.upload(blob)).id; } catch (e) { if (n || e?.code !== 'store_unavailable') { console.warn(e); toast('That photo couldn\'t be saved, so it only stays while this page is open.', true); break; } }
  }
  const id = 'mem-' + K.rid(); mem.set(id, { blob, url: URL.createObjectURL(blob) }); return id;
}
/* somebody took this photo out. It goes for good, unless another sheet still has it */
function forget(p) {
  if (!p || N().pics.includes(p) || Object.values(S.desk).some(k => k.kind === 'camp' && (cur(k).ads || []).some(a => a.pic === p))) return;
  if (local(p)) { URL.revokeObjectURL(mem.get(p)?.url || ''); mem.delete(p); } else store?.delete(p).catch(() => {});
}
async function load(p) { const im = new Image(); im.src = src(p); try { if (!im.src) throw 0; await im.decode(); } catch { throw new Error('One of the photos isn\'t here any more. Add it again.'); } return im; }
function paint(im, w, h, x = 0, y = 0, sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, x, y, sw, sh, 0, 0, cv.width, cv.height); return cv;
}
const jpg = (cv, q) => new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('That photo couldn\'t be read.')), 'image/jpeg', q));
/* a photo as a feed shows it: trimmed only if it's taller than 4:5 or wider than 1.91:1, and no bigger than Facebook uses */
async function shrink(file) {
  let im;
  try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error(/hei[cf]/i.test(`${file.type} ${file.name}`) ? 'That\'s an iPhone HEIC photo, which Facebook can\'t take. Save it as a JPG first, or text it to yourself and use that copy.' : 'That file didn\'t open as a picture. Use a JPG or PNG.'); }
  const w = im.width, h = im.height; if (Math.min(w, h) < 500) throw new Error('That picture is too small and would look blurry. Use one at least 500 pixels wide.');
  const cw = w / h > 1.91 ? Math.round(h * 1.91) : w, ch = w / h < 0.8 ? Math.round(w / 0.8) : h, k = Math.min(1, 1080 / cw, 1350 / ch), out = await jpg(paint(im, cw * k, ch * k, (w - cw) / 2, (h - ch) / 2, cw, ch), 0.88);
  im.close?.(); return out;
}
/* small enough for Claude to look at, and as big as fits for Facebook */
async function glance(p) { const im = await load(p), k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)); return jpg(paint(im, im.naturalWidth * k, im.naturalHeight * k), 0.8); }
async function heavy(p, room) {
  const im = await load(p);
  for (const [k, q] of [[1, .88], [1, .78], [1, .68], [1, .56], [.8, .66], [.8, .5], [.6, .5]]) { const u = paint(im, im.naturalWidth * k, im.naturalHeight * k).toDataURL('image/jpeg', q), s = u.slice(u.indexOf(',') + 1); if (s.length <= room) return s; }
  throw new Error('One of the photos is too heavy to send, even shrunk. Use another one.');
}
/* Facebook fetches a video by itself, so it needs a link that opens for anybody */
function clip(v) {
  const u = safeUrl(v); if (!u) return { err: 'Paste the whole link, starting with https.' };
  if (/\/folders\//i.test(u)) return { err: 'That link opens a folder. Open the one video, press Share, set it to “Anyone with the link”, and copy that link.' };
  return /^https:\/\/drive\.google\.com\/(file\/d\/|open\?|uc\?)/i.test(u) || /\.(mp4|mov|m4v)(\?|$)/i.test(u) ? { url: u } : { err: 'Use a Google Drive link to one video, shared with “Anyone with the link”.' };
}

/* ---------- filling it in ---------- */
const fit = f => { if (f.housing) { f.min = 18; f.max = 65; f.miles = Math.max(WIDE, f.miles); } return f; }, dollars = n => Math.max(5, Math.min(most(), Math.round(n)));
/* what's settled before Claude is asked anything: what the owner said, what Facebook wants for this trade, and the limits */
function base(c, pre = {}) {
  const told = num(c.launch?.a?.day) || 0, plan = num(K.planOf(S.leads[c.leadId])?.daily_budget) || 0, day = told || num(pre.day) || plan || 20, housing = REPAIR.test(c.trade || c.name || ''), start = ahead(c.goLive), goal = pre.goal === 'form' ? 'form' : 'calls';
  return { told, f: fit({ name: '', goal, phone: tel(c.phone || ''), formId: '', policy: '', housing, day: dollars(day), start, end: '', towns: c.town || '', miles: 15, min: 25, max: 65, where: 'auto' }), why: {
    goal: goal === 'form' ? 'They leave a number, and the owner calls back.' : 'Their phone rings right away, with nothing to fill in.',
    day: dollars(day) < day ? `${money(most())} is your most for one client.` : told ? 'What the owner agreed to.' : num(pre.day) ? '' : plan ? 'From the plan you showed them.' : 'A normal start. Under $15 a day it takes Facebook long to learn.',
    start: start ? 'The day you planned with them.' : '', towns: 'Around their own town.', ages: housing ? '' : 'Old enough to have a home of their own.', where: 'Facebook tries them all and puts the money where leads cost least.' } };
}
const towns = f => [...new Set(String(f.towns || '').replace(/(,\s*[a-z]{2})\s*,\s*/gi, '$1\n').split(/[\n;]+/).map(t => cut(t, 60)).filter(Boolean))], wanted = f => towns(f).slice(0, 5); // "Dayton, OH, Troy, OH" is two towns
async function fill(c, { pics = [], vids = [], note = '', pre = {} } = {}) {
  const { f, why, told } = base(c, pre), rows = [...pics.map(pic => ({ pic })), ...vids.map(v => ({ video: v.url, show: v.show }))].slice(0, MOST), images = [], seen = [], l = c.launch?.a || {};
  if (!rows.length) rows.push(...(pre.text ? [{}] : [{}, {}]));
  for (const x of rows) if (x.pic && K.cap.img && images.length < num(K.cap.img.maxCount)) try { images.push(await glance(x.pic)); seen.push(x); } catch (e) { console.warn(e); }
  const what = rows.map((x, i) => `${i + 1}. ${x.pic ? seen.includes(x) ? `A photo: attached picture ${seen.indexOf(x) + 1}` : 'A photo you can\'t see here' : x.video ? `A video. It shows: ${cut(x.show, 300) || 'their work'}` : 'Nothing yet, so say in "photo" what the owner should take'}`).join('\n');
  let r = null, err = '';
  try {
    r = await K.askJSON(`${FL.brain('ada')}

Fill in one Facebook and Instagram campaign for ${c.name}, a ${c.trade || 'local business'}${c.town ? ` in ${c.town}` : ''}. ${S.me} checks every line before it goes into Meta, and it goes in switched off.${note ? `\nWhat ${S.me} says about this one: ${cut(note, 600)}` : ''}${K.launch?.facts(c) || ''}${cut(l.who) ? `\nWho answers their phone: ${cut(l.who, 300)}` : ''}${c.notes ? `\nNotes about them: ${cut(c.notes, 500)}` : ''}

What there is to show, one ad for each, in this order:
${what}

Rules for the words:
${K.adRules(c)}
- Write about what is really in that photo or video, not about something nobody sees. Each ad starts from another idea: a problem the customer has, proof of good work, or how easy it is to get them out there.
- "line" is the small line under the headline, under 27 characters: the town, or an offer they really have.
- "warn" is empty, or one short sentence when something in a photo shouldn't be in an ad: a customer's face, a house number, a license plate, another company's logo, too dark, blurry.
- "photo" is empty when there is a photo or a video. Otherwise: one picture the owner can take with a phone this week.
Rules for the settings:
- "goal": "calls" when somebody picks up most of the day, "form" when they can't. If you don't know, "calls".
- "towns": 1 to 5 towns they want, each as "Town, ST". "miles": 10 to 50 around each one, small enough to stay out of the towns they skip.${f.housing ? `\n- Facebook counts ${LIB.isEstate(c) ? 'real estate as housing' : 'this trade as home repairs'}: everybody from 18 up sees it, and at least 20 miles around. So leave "ages" empty.` : '\n- "ages": [youngest, oldest], between 18 and 65, for who hires a business like this.'}
- "day": whole dollars a day. ${told ? `The owner agreed to ${told}, so that's it.` : `If how ${S.me} wants it done names a budget, use that. Otherwise ${f.day}.`} Never over ${most()}.
- "name": what the campaign pushes, 2 to 5 words.
- "why": one reason for each setting, under 14 words, said plainly to ${S.me}.
Return JSON only: {"name":"","goal":"calls","towns":["Town, ST"],"miles":15,"ages":[25,65],"day":20,"why":{"goal":"","towns":"","ages":"","day":""},"ads":[${rows.map((_, i) => `{"n":${i + 1},"headline":"","text":"","line":"","warn":"","photo":""}`).join(',')}]}`, false, { ...(images.length ? { images } : {}), cache: false });
  } catch (e) { err = e.message; } // the settings that follow from rules and answers are still worth having
  if (r) {
    const y = r.why || {}, say = (k, v) => { if (cut(v)) why[k] = cut(v, 130); }, t = (Array.isArray(r.towns) ? r.towns : []).map(x => cut(x, 60)).filter(x => /^[^,]{2,},\s*[a-z]{2}$/i.test(x)).slice(0, 5), g = (Array.isArray(r.ages) ? r.ages : []).map(x => Math.round(num(x)));
    f.name = cut(r.name, 50);
    if (!pre.goal && /^(calls|form)$/.test(r.goal)) { f.goal = r.goal; say('goal', y.goal); }
    if (t.length) { f.towns = t.join('\n'); say('towns', y.towns); }
    if (num(r.miles)) f.miles = MILES.reduce((p, n) => Math.abs(n - r.miles) < Math.abs(p - r.miles) ? n : p);
    if (!f.housing && g[0] >= 18 && g[1] <= 65 && g[0] < g[1]) { [f.min, f.max] = g; say('ages', y.ages); }
    if (!told && !num(pre.day) && /\d/.test(`${FL.doc('ada').orders || ''} ${note}`) && num(r.day) >= 5 && dollars(num(r.day)) !== f.day) { f.day = dollars(num(r.day)); say('day', y.day); } // only when a number was named somewhere
    fit(f);
  }
  const a = Array.isArray(r?.ads) ? r.ads : [], ads = rows.map((x, i) => { const y = a.find(z => num(z?.n) === i + 1) || a[i] || {}; return { id: K.rid(), pic: '', video: '', show: '', ...x, headline: cut(y.headline, 60), text: para(y.text, 400), line: cut(y.line, 40), warn: x.pic ? cut(y.warn, 200) : '', hint: x.pic || x.video ? '' : cut(y.photo, 200) }; });
  if (pre.text) Object.assign(ads[0], { headline: cut(pre.headline, 60), text: para(pre.text, 400), ...(ads[0].pic || ads[0].video ? {} : { hint: cut(pre.hint, 200) || ads[0].hint }) });
  const id = 'd' + K.rid();
  await FL.addCard('ada', 'camp', { clientId: c.id, title: c.name, f, why, ads, geo: [], note: cut(note, 600), err: cut(err, 300), key: K.rid() + K.rid() }, id);
  if (c.ad) await findTowns(id).catch(e => console.warn(e)); // it's looked up again before it goes in
  if (f.goal === 'form') await forms(id);
  return id;
}
/* the same words, said another way */
async function words(id, n) {
  const k = S.desk[id], c = clientOf(k), a = cur(k).ads.find(x => x.id === n); if (!c || !a) return;
  let images = []; if (a.pic && K.cap.img) images = [await glance(a.pic)];
  const r = await K.askJSON(`${FL.brain('ada')}

Write one Facebook and Instagram ad for ${c.name}, a ${c.trade || 'local business'}${c.town ? ` in ${c.town}` : ''}. People who see it ${cur(k).f.goal === 'form' ? 'fill in a short form' : 'tap a button to call'}.${k.note ? `\nWhat ${S.me} says about this campaign: ${k.note}` : ''}${K.launch?.facts(c) || ''}
It shows ${images.length ? 'the attached photo. Write about what is really in it' : a.show || a.hint || 'a photo of their work'}.
Rules:
${K.adRules(c)}
- "line" is the small line under the headline, under 27 characters.
- Start from another idea than these: ${JSON.stringify(cur(k).ads.map(x => x.headline).filter(Boolean))}
Return JSON only: {"headline":"","text":"","line":""}`, false, { ...(images.length ? { images } : {}), cache: false });
  if (!cut(r?.text)) throw new Error('That came back empty. Try again.');
  Object.assign(work(k).ads.find(x => x.id === n) || {}, { headline: cut(r.headline, 60), text: para(r.text, 400), line: cut(r.line, 40) }); await save(id);
}

/* ---------- the towns, as Facebook knows them ----------
   geo: [{ t: what's written, key, name, region }], or { t, some: [...] } when a person has to say which one */
const placed = k => wanted(k.f).map(t => ({ t, p: (k.geo || []).find(g => g.t === low(t)) }));
async function findTowns(id) {
  const k = S.desk[id], c = clientOf(k); if (!c?.ad) return;
  const geo = [...(cur(k).geo || [])], code = r => LIB.STATE_NAME[low(r)] || '';
  for (const t of wanted(cur(k).f)) {
    if (geo.some(g => g.t === low(t))) continue;
    const [city, st] = t.split(',').map(x => x.trim()), want = low(st), all = list(await get(c.ad.id, 'targeting_search', { query: city, type: 'city' }, 25)).filter(x => x.type === 'city' && x.country_code === 'US').map(x => ({ key: String(x.key), name: String(x.name), region: String(x.region || '') }));
    const same = want ? all.filter(x => low(code(x.region)) === want || low(x.region) === want) : [], a = same.length ? same : all, exact = a.filter(x => low(x.name) === low(city)), one = (same.length || !want) && (exact.length === 1 ? exact[0] : a.length === 1 ? a[0] : null);
    geo.push(one ? { t: low(t), ...one } : { t: low(t), key: '', some: (exact.length ? exact : a).slice(0, 6) });
  }
  if (W[id]) W[id].geo = geo; const done = save(id, { geo }), el = document.getElementById('shg_' + id); if (el) el.innerHTML = spots(cur(S.desk[id])); // shown right away, also while the next field has the cursor
  await done;
}

/* ---------- into Meta ---------- */
function missing(c, k) {
  const { f, ads } = cur(k), out = [], say = (t, act = '', label = '') => out.push({ t, act, label });
  if (!c.ad) say('Their ad account isn\'t linked. The owner has to let you in first.', 'openClient', 'Link it');
  if (!c.page) say('Their Facebook Page isn\'t linked.', 'openClient', 'Link it');
  else if (K.launch?.unsure(c)) say(`Make sure “${c.page.name}” is their real Facebook Page, with their followers and reviews on it. Then tick that step.`, 'openClient', 'Open their steps');
  if (f.goal === 'calls' && ten(f.phone).length !== 10) say('Add the 10-digit number the ad should call.');
  if (f.goal === 'form' && !f.formId) say('Pick the form people fill in, or have her make one.');
  if (!(f.day >= 5 && f.day <= 500)) say('Pick a budget from $5 to $500 a day.'); else if (f.day > most()) say(`${money(f.day)} a day is over your most for one client, ${money(most())}. Lower it, or raise that number under “How far she may go”.`);
  if (!(f.min >= 18 && f.max <= 65 && f.min < f.max)) say('Ages go from 18 to 65, youngest first.');
  if (f.end && f.end <= (ahead(f.start) || today())) say('The last day has to come after the first.');
  if (!wanted(f).length) say('Write at least one town.');
  else if (towns(f).length > 5) say('Five towns is the most for one campaign. Take some out, or go more miles around the ones you keep.');
  else for (const { t, p } of placed(cur(k))) if (p && !p.key) say(p.some?.length ? `Say which ${t} you mean, under Towns.` : `Facebook doesn't know a town called ${t}. Try the biggest town near it.`);
  if (!ads.length) say('Add a photo or a video.');
  ads.forEach((a, i) => {
    const n = ads.length > 1 ? `Ad ${i + 1}: ` : '', at = t => say(n ? n + t : t.replace(/^./, x => x.toUpperCase()));
    if (!a.pic && !a.video) at('add a photo.'); else if (a.pic && !src(a.pic)) at('that photo is gone. Add it again.');
    if (!cut(a.headline)) at('write a headline.'); if (!cut(a.text)) at('write the words above the picture.');
  });
  return out;
}
const monthly = () => new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
async function payload(c, k) {
  const { f, ads } = k, call = f.goal === 'calls', page = { page_id: c.page.id }, room = Math.floor(ROOM / Math.max(1, ads.filter(a => a.pic).length)), spots = placed(k).map(x => x.p), rows = [];
  for (const [i, a] of ads.entries()) rows.push({
    name: cut(`${i + 1}. ${a.headline}`, 80), status: 'ENABLED', platform_settings: { ...page, multi_advertiser_ads: 'OPT_OUT' },
    creative: { headlines: [cut(a.headline, 60)], descriptions: [para(a.text, 400)], ...(cut(a.line) ? { link_descriptions: [cut(a.line, 40)] } : {}), call_to_action: call ? 'CALL_NOW' : LIB.isEstate(c) ? 'LEARN_MORE' : 'GET_QUOTE', ...(call ? { phone_number: '+1' + ten(f.phone) } : { lead_gen_form_id: f.formId }),
      ...(a.pic ? { asset_type: 'image', asset_data: await heavy(a.pic, room) } : { asset_type: 'video', asset_url: a.video, video_title: cut(`${c.name}: ${a.show || a.headline}`, 80) }) }
  });
  return {
    ds_id: 'FA', account_id: c.ad.id, name: `${cut(f.name, 50) || cut(ads[0].headline, 50)} (${call ? 'calls' : 'form'}, ${monthly()})`, status: 'PAUSED', budget_amount: f.day, budget_type: 'DAILY',
    platform_settings: { objective: 'OUTCOME_LEADS', campaign_budget_optimization: true, ...(f.housing ? { special_ad_categories: ['HOUSING'], special_ad_category_country: ['US'] } : {}) },
    // the ad set and the ads are ready to go; the paused campaign around them is what keeps it off
    ad_groups: [{
      name: cut(`${and(spots.map(p => p.name))}, ${f.miles} miles, ${f.min} to ${f.max}`, 120), status: 'ENABLED',
      platform_settings: { ...page, destination_type: call ? 'PHONE_CALL' : 'ON_AD', optimization_goal: call ? 'QUALITY_CALL' : 'LEAD_GENERATION', ...(ahead(f.start) ? { start_date: f.start } : {}), ...(isDay(f.end) ? { end_date: f.end } : {}) },
      targeting: { location_details: spots.map(p => ({ type: 'city', key: p.key, name: p.name, country: 'US', radius: f.miles, distance_unit: 'mile' })), age_min: f.min, age_max: f.max, advantage_audience: false, ...(f.where === 'main' ? MAIN : {}) }, ads: rows
    }]
  };
}
/* what's really in there now. null when it can't be read */
async function readBack(acct, camp) {
  if (!camp) return null;
  try { const a = (list(await get(acct, 'campaigns', { campaign_id: String(camp), campaign_detail_level: 'full' }))[0]?.ad_groups || []).flatMap(g => g.ads || []); return { n: a.length, shared: a.some(x => /IN$/.test(String(dig(x, 'multi_advertiser_ads') || ''))) }; } catch { return null; }
}
const bad = (id, a) => { b(id).bad = a.map(t => typeof t === 'string' ? { t } : t); };
async function make(id) {
  const c = clientOf(S.desk[id]); if (!c || F.run.ada) return;
  await save(id); bad(id, []);
  let left = missing(c, S.desk[id]), body = null; if (left.length) { bad(id, left); show(id, 'bad'); return; }
  await FL.start('ada', `Checking ${c.name}'s campaign with Facebook`, async () => {
    try {
      await findTowns(id); left = missing(c, S.desk[id]); if (left.length) { bad(id, left); return ''; }
      const p = await payload(c, S.desk[id]), d = (await sm('manage_campaign', { ...p, validate_only: true }))?.data?.data || {}, no = (Array.isArray(d.refusals) ? d.refusals : []).map(x => cut(x?.message || x?.reason || x, 320)).filter(Boolean);
      if (no.length || /fail|refus|block/i.test(d.status || '')) bad(id, no.length ? no : ['Facebook wouldn\'t take this as it is. Change the words or the photo and try again.']); else body = p;
    } catch (e) { bad(id, [e.message]); }
    return '';
  });
  if (!body) { show(id, 'bad'); return; }
  const k = S.desk[id], n = k.ads.length;
  if (!(await ask(`Put ${c.name}'s campaign in Meta?`, `It passed the first checks. ${n === 1 ? 'One ad goes' : `${n} ads go`} into “${c.ad.name}”, switched off, so nothing is spent yet. The budget is ${cash(c, k.f.day)} a day once you turn it on.`, 'Put it in, switched off'))) return;
  await FL.start('ada', `Putting ${c.name}'s campaign in Meta`, async () => {
    let o; const again = () => K.saveDoc('desk', id, { key: K.rid() + K.rid() }); // the last key would only bring the same answer back
    try { o = outcome(await sm('manage_campaign', { ...body, idempotency_key: k.key })); }
    catch (e) { bad(id, [lost(e) ? 'Supermetrics didn\'t finish answering, so the campaign may already be there. Press “Check all now” further down. If it isn\'t in there, press the button again: the same sheet never goes in twice.' : e.message]); return ''; }
    if (o.state === 'refused') { bad(id, o.why.length ? o.why : ['Facebook turned this campaign down.']); await again(); return ''; }
    if (o.state === 'approval') { await A.api.save(c.id, { wait: { ref: o.ref, what: `New campaign: ${cut(body.name, 80)}`, url: o.url, at: Date.now() } }); await FL.shut(id, 'done', { ref: o.ref, cname: body.name }); return `Sent ${c.name}'s campaign to Supermetrics, where it waits for your OK`; }
    const in1 = await readBack(c.ad.id, o.id); // Facebook only looks at the ads themselves while they're being made
    if (o.state === 'part' && in1 && !in1.n) { bad(id, [...(o.why.length ? o.why : ['Facebook made the campaign but turned down every ad.']), 'Fix that and press the button again. The empty campaign it left behind is off, and you can delete it in Ads Manager.']); await again(); await A.check(c.id); return ''; }
    const got = in1?.n || n, said = [got < n ? `Only ${got} of the ${n} ads went in. ${o.why[0] || ''}` : o.state === 'part' ? `Not everything went in: ${o.why[0] || 'look at it in Ads Manager.'}` : '', in1?.shared ? 'Facebook left “Multi-advertiser ads” on. Switch it off in Ads Manager, on each ad.' : ''].filter(Boolean).join(' ');
    await FL.shut(id, 'done', { camp: String(o.id || ''), cname: body.name, said: cut(said, 500) }); await A.check(c.id);
    // after a lost answer the first try may be what's in there, with the numbers it had then
    const day = (S.clients[c.id]?.ads?.camps || []).find(x => x.id === String(o.id))?.day || k.f.day; if (day !== k.f.day) await K.saveDoc('desk', id, { said: cut(`It's in Meta at ${cash(c, day)} a day, from the first try, not ${cash(c, k.f.day)}. You can change that on their page. ${said}`, 500) });
    return `Put ${c.name}'s campaign in Meta, switched off: ${plural(got, 'ad')} at ${cash(c, day)} a day`;
  });
  if (S.desk[id]?.status === 'wait') show(id, 'bad'); else show('shmade');
}
/* ---------- the form, for ads that ask people to leave their number ---------- */
const formsOf = r => list(r).map(x => ({ id: String(x.id || x.lead_gen_form_id || x.form_id || ''), name: cut(x.name || 'Lead form', 80) })).filter(x => x.id);
async function forms(id, fresh) {
  const k = S.desk[id], c = clientOf(k), u = b(id); if (!c?.ad || !c.page || u.busy || (u.forms && !fresh)) return;
  u.busy = 'forms'; FL.draw(); K.refresh();
  try { u.forms = formsOf(await get(c.ad.id, 'lead_forms', { page_id: c.page.id }, 50)); if (!cur(k).f.formId && u.forms.length) { work(k).f.formId = u.forms[0].id; await save(id); } } catch (e) { bad(id, [e.message]); }
  u.busy = ''; K.refresh();
}
async function makeForm(id) {
  const k = S.desk[id], c = clientOf(k), url = safeUrl(cur(k).f.policy), u = b(id); if (!c?.ad || !c.page) return toast('Link their Page and ad account first.', true);
  if (!url) return toast('Facebook wants a link to their privacy policy. Paste it first.', true);
  if (u.busy || !(await ask('Make a form on their Page?', `It asks for a name, a phone number and what they need help with. Nobody sees it until an ad uses it.`, 'Make the form'))) return;
  const re = LIB.isEstate(c), name = `${c.name} ${re ? 'form' : 'quote'}, ${monthly()} ${K.rid().slice(-3)}`, one = phone => sm('manage_campaign', { ds_id: 'FA', account_id: c.ad.id, lead_form: { name, page_id: c.page.id, privacy_policy_url: url, headline: re ? `Talk to ${c.name}` : `Get a quote from ${c.name}`, description: `Leave your name and number, and ${c.name} calls you back.`, fields: ['FULL_NAME', phone], custom_questions: [{ question: re ? 'Are you thinking about buying, selling or both?' : 'What do you need help with?', required: false }], thank_you_message: `Thanks! ${c.name} will call you soon.` } });
  u.busy = 'form'; K.refresh();
  try {
    let o; try { o = outcome(await one('PHONE')); } catch (e) { if (!/phone/i.test(e.message)) throw e; o = { state: 'refused', why: [e.message] }; }
    if (o.state === 'refused' && /phone/i.test(o.why.join(' '))) o = outcome(await one('PHONE_NUMBER')); // Facebook's own word for it, and the other one Supermetrics may want
    if (o.state === 'approval') { toast('Supermetrics wants your OK for the form first. Approve it there, then press “Look again”.', true); } else if (o.state !== 'done') bad(id, o.why.length ? o.why : ['Facebook turned the form down.']);
    else { u.forms = formsOf(await get(c.ad.id, 'lead_forms', { page_id: c.page.id }, 50)); const x = u.forms.find(y => y.name === name) || u.forms[0]; if (x) { work(k).f.formId = x.id; await save(id); } toast('The form is made.'); }
  } catch (e) { bad(id, [e.message]); }
  u.busy = ''; K.refresh();
}

/* ---------- on the screen ---------- */
/* what the owner has to say yes to, in words you can text them */
function letter(c, k) {
  const { f, ads } = cur(k), who = cut(c.contact).split(/[\s(,]/)[0];
  return `Hi${who ? ` ${who}` : ''}, your ads are ready. Here's everything before I turn them on.

Budget: ${cash(c, f.day)} a day, about ${cash(c, f.day * 7)} a week. Meta charges your own card.
Who sees them: people from ${f.min} ${f.max >= 65 ? 'up' : `to ${f.max}`}, within ${f.miles} miles of ${and(wanted(f))}.
When they tap: ${f.goal === 'calls' ? `it calls ${tel(f.phone)}` : 'they leave their name and number, and you call them back'}.
Start: ${ahead(f.start) ? bigDay(f.start) : 'as soon as you say yes'}.

${ads.map((a, i) => `${ads.length > 1 ? `Ad ${i + 1}` : 'The ad'}${a.video ? ' (video)' : ''}: ${cut(a.headline)}\n${para(a.text, 400)}`).join('\n\n')}

Is everything right? Text me "yes" and I'll turn them on. If something is off, tell me what to change.`;
}
const opts = (a, v) => a.map(([x, t]) => `<option value="${esc(x)}" ${String(x) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const mock = (c, k, a) => K.adMock({ page: c.page?.name || c.name, text: a.text || 'The words show up here.', headline: a.headline || 'The headline', line: a.line, button: cur(k).f.goal === 'calls' ? 'Call now' : LIB.isEstate(c) ? 'Learn more' : 'Get quote', kind: a.video ? 'Video' : 'Photo', photo: a.show || a.hint || 'A real photo of their work', img: a.pic ? src(a.pic) : '' });
const costs = (c, f) => `About ${cash(c, (num(f.day) || 0) * 7)} a week, on ${c.name}'s own card.${num(f.day) < 15 ? ' Under $15 a day it takes Facebook long to find the right people.' : ''}`;
const drop = (id, text, slim) => `<label class="shdrop ${slim ? 'slim' : ''}" data-to="${id}"><input type="file" accept="image/jpeg,image/png,image/webp,video/*" multiple data-shp="${id}" ${B.take ? 'disabled' : ''}><b>${B.take ? spin('Adding…') : text}</b><span>JPG or PNG, up to ${MOST}</span></label>`;
const video = (id, k) => { const v = N(); return `<details class="plain" id="shv_${id}"><summary>Add a video</summary><div class="dkform"><label>Google Drive link to one video<input data-ff="vid" data-id="ada" type="url" value="${esc(v.vid || '')}" placeholder="https://drive.google.com/file/d/…"></label><label>What it shows<input data-ff="show" data-id="ada" value="${esc(v.show || '')}" maxlength="200" placeholder="${esc(k || 'The owner treating a kitchen for ants')}"></label></div><p class="small mute">In Google Drive: Share, then “Anyone with the link”, then copy the link. Facebook fetches the video from there.</p><button type="button" data-act="shVid" data-id="${id}">Add the video</button></details>`; };
function setup() {
  const all = A.clients(), n = N(), has = x => sheets('wait').some(k => k.clientId === x.id), c = all.find(x => x.id === n.who) || all.find(x => !has(x)) || all[0], busy = F.run.ada || B.take, began = n.who || n.pics.length || n.vids.length || n.note;
  if (!c) return sec('Set up a client\'s ads', '<p>No clients yet. The day somebody starts their free trial, hand her their photos here.</p>');
  const box = `<div id="shnew">${sec(all.length > 1 ? 'Set up a client\'s ads' : `Set up ads for ${esc(c.name)}`, `<p>Give her the photos and videos. She fills in every setting, from the budget to the towns, and writes the words. You check it, and she puts it in their Meta account, switched off.</p>
    ${all.length > 1 ? `<div class="dkform"><label>Which client<select id="ff_ada_who" data-ff="who" data-id="ada" data-draw="1">${opts(all.map(x => [x.id, x.name]), c.id)}</select></label></div>` : ''}
    ${n.pics.length ? `<div class="shpics">${n.pics.map((p, i) => `<figure><img src="${esc(src(p))}" alt="Photo ${i + 1}"><button type="button" data-act="shPicNo" data-v="${esc(p)}" aria-label="Take photo ${i + 1} out"><svg aria-hidden="true"><use href="#i-close"/></svg></button></figure>`).join('')}</div>` : ''}
    ${n.pics.length + n.vids.length < MOST ? drop('', n.pics.length ? 'Add another photo' : `Drop ${esc(c.name)}'s photos here, or press to pick them`, n.pics.length) : ''}
    ${n.vids.map((v, i) => `<div class="rcrow"><div><b>Video</b><p class="small mute">${esc(v.show || v.url)}</p></div><button type="button" class="sm" data-act="shVidNo" data-v="${i}">Take it out</button></div>`).join('')}
    ${n.pics.length + n.vids.length < MOST ? video('') : ''}
    <div class="dkform one"><label>Anything she should know? You can leave this empty<textarea id="ff_ada_note" data-ff="note" data-id="ada" rows="2" maxlength="600" placeholder="Push the first visit for $49. Skip York.">${esc(n.note || '')}</textarea></label></div>
    <div class="row"><button type="button" class="go" data-act="shFill" data-id="${esc(c.id)}" ${busy ? 'disabled' : ''}>${F.run.ada ? spin('Working…') : 'Fill it in'}</button></div>${n.pics.length + n.vids.length ? '' : '<p class="small mute">No photos yet? She can fill in the rest and tell you which ones to ask for.</p>'}`)}</div>`;
  return has(c) && !began ? `<details class="plain shmore"><summary>Set up another campaign</summary>${box}</details>` : box;
}
function made() {
  const a = sheets('done').map(k => ({ k, c: clientOf(k), x: (clientOf(k)?.ads?.camps || []).find(y => k.camp ? y.id === k.camp : y.name === k.cname) })).filter(({ x }) => x && !x.on && !x.over && !x.r?.spend); if (!a.length) return '';
  return `<div id="shmade">${sec('In Meta, switched off', a.map(({ k, c, x }) => `<div class="rcrow"><div><b>${esc(x.name)}</b><p class="small mute">${esc([c.name, x.day && `${cash(c, x.day)} a day`, plural(k.ads.length, 'ad'), ahead(k.f.start) && `set to start ${bigDay(k.f.start)}`].filter(Boolean).join(' · '))}</p></div><div class="row"><button type="button" class="go" data-act="shOn" data-id="${esc(c.id)}" data-v="${esc(x.id)}" ${F.run.ada ? 'disabled' : ''}>Turn it on</button><a class="btn" href="https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${esc(K.digits(c.ad?.id))}" target="_blank" rel="noopener">Ads Manager</a></div>${k.said ? `<p class="note warn rcmore">${esc(k.said)}</p>` : ''}</div>`).join('') + '<p class="small mute">Before you turn one on: a yes from the owner in writing, their own card on the ad account, and one test call to the number.</p>')}</div>`;
}
/* what Facebook makes of each town on the sheet */
const spots = k => placed(k).map(({ t, p }) => !p ? '' : p.key ? `<p class="shok">${esc(p.name)}, ${esc(p.region)}</p>` : p.some?.length ? `<fieldset class="shpick"><legend>Which ${esc(t)}?</legend>${p.some.map((s, i) => `<label class="check"><input type="radio" name="sht_${esc(k.id)}_${esc(p.t)}" data-sht="${esc(p.t)}" data-id="${esc(k.id)}" value="${i}"> ${esc(s.name)}, ${esc(s.region)}</label>`).join('')}</fieldset>` : `<p class="shno">Facebook doesn't know a town called ${esc(t)}.</p>`).join('');
const row = (label, why, control, id = '') => `<div class="shset"><div>${id ? `<label for="${id}">${label}</label>` : `<b>${label}</b>`}${why ? `<p>${esc(why)}</p>` : ''}</div><div>${control}</div></div>`;
FL.KINDS.camp = card => {
  const k = cur(card), c = clientOf(k), id = esc(k.id), u = b(k.id), { f, ads, why = {} } = k, busy = F.run.ada ? 'disabled' : '';
  if (!c) return `<article class="dkcard"><b>${esc(k.title)}</b><p>This client isn't in KBP HQ any more.</p><div class="row"><button type="button" data-act="shDrop" data-id="${id}">Throw it away</button></div></article>`;
  const inp = (n, type = 'text', more = '') => `<input id="sh_${id}_${n}" type="${type}" data-sh="${n}" data-id="${id}" value="${esc(f[n] ?? '')}" ${more}>`, at = n => `sh_${id}_${n}`, tabs = (n, a) => `<div class="tabs" role="group">${a.map(([v, t]) => `<button type="button" class="sm" data-act="shSet" data-id="${id}" data-k="${n}" data-v="${v}" aria-pressed="${f[n] === v}">${t}</button>`).join('')}</div>`;
  const form = u.busy === 'forms' ? `<p>${spin('Looking for their forms…')}</p>` : `${u.forms?.length ? `<select id="${at('formId')}" data-sh="formId" data-id="${id}">${opts([['', 'Pick a form'], ...u.forms.map(x => [x.id, x.name])], f.formId)}</select>` : `<p class="small mute">${!c.ad || !c.page ? 'Their forms show up here once their Page and ad account are linked.' : u.forms ? 'There is no form on their Page yet.' : f.formId ? 'A form is picked.' : ''}</p>`}
      ${c.ad && c.page ? `<details class="plain" id="shf_${id}"><summary>Make a new form</summary><p class="small">It asks for a name, a phone number and what they need.</p><label class="small">Link to their privacy policy${inp('policy', 'url', 'placeholder="https://"')}</label><button type="button" data-act="shForm" data-id="${id}" ${u.busy ? 'disabled' : ''}>${u.busy === 'form' ? spin('Making it…') : 'Make the form'}</button><p class="small mute">The Page's owner accepts <a href="https://www.facebook.com/ads/leadgen/tos" target="_blank" rel="noopener">Facebook's lead ad terms</a> once. Without a privacy page on their website, use “Call them”.</p></details><button type="button" class="linkbtn" data-act="shForms" data-id="${id}">${u.forms ? 'Look again' : 'Show their forms'}</button>` : ''}`;
  const one = (a, i) => { const x = (n, max) => `data-sh="${n}" data-id="${id}" data-n="${esc(a.id)}" id="sh_${esc(a.id)}_${n}" maxlength="${max}"`; return `<section class="shad" aria-label="Ad ${i + 1}"><div id="shp_${esc(a.id)}">${mock(c, k, a)}</div><div class="shwords">
      ${a.warn ? `<p class="note warn">${esc(a.warn)}</p>` : ''}
      <label>Headline<input ${x('headline', 60)} value="${esc(a.headline)}"></label><label>Words above the ${a.video ? 'video' : 'picture'}<textarea ${x('text', 400)} rows="4">${esc(a.text)}</textarea></label><label>Small line under the headline<input ${x('line', 40)} value="${esc(a.line)}"></label>
      <div class="row"><label class="btn pickfile">${a.pic ? 'Change the photo' : a.video ? 'Use a photo instead' : 'Add the photo'}<input type="file" accept="image/jpeg,image/png,image/webp" data-shp="${id}" data-n="${esc(a.id)}"></label><button type="button" data-act="shWords" data-id="${id}" data-v="${esc(a.id)}" ${busy || (K.cap.sample ? '' : 'disabled')}>Other words</button><button type="button" class="ghost" data-act="shOut" data-id="${id}" data-v="${esc(a.id)}">Take it out</button></div></div></section>`; };
  return `<article class="dkcard shcard" id="sheet_${id}"><header><h3>${esc(c.name)}</h3><p class="mute">Filled in, not in Meta yet.</p>${c.launch?.watch ? `<p class="note bad"><b>Heads-up:</b> ${esc(c.launch.watch)}</p>` : ''}${k.err ? `<p class="note warn">She filled in the settings, but not the words: ${esc(k.err)} Press “Other words” on an ad, or type them.</p>` : ''}</header>
    <section class="shsec"><h4>Campaign</h4>
      ${row('Name', '', inp('name', 'text', 'maxlength="50" placeholder="Only you see this"'), at('name'))}
      ${row('Goal', why.goal, tabs('goal', [['calls', 'Call them'], ['form', 'Fill in a form']]))}
      ${f.goal === 'calls' ? row('Number it calls', '', inp('phone', 'tel', 'autocomplete="off"'), at('phone')) : row('The form', '', form)}
      ${row('Budget a day', why.day, `<div class="shcash"><span aria-hidden="true">$</span>${inp('day', 'number', 'min="5" max="500" step="1" inputmode="numeric"')}</div><p class="small mute" id="shc_${id}">${esc(costs(c, f))}</p>`, at('day'))}
      ${row('First day', ahead(f.start) ? why.start : '', `${inp('start', 'date', `min="${today()}"`)}<p class="small mute">${ahead(f.start) ? 'You still turn it on. Then it waits for this day.' : 'Empty means the moment you turn it on.'}</p>`, at('start'))}
      ${row('Last day', '', `${inp('end', 'date', `min="${today()}"`)}<p class="small mute">Empty means it runs until you stop it.</p>`, at('end'))}
      ${row('Special category', f.housing ? `Facebook counts ${LIB.isEstate(c) ? 'real estate' : 'home repairs'} as housing: everybody from 18 up sees it, at least 20 miles around.` : '', `<label class="check"><input type="checkbox" data-sh="housing" data-id="${id}" ${f.housing ? 'checked' : ''}> Housing, for ${LIB.isEstate(c) ? 'real estate' : 'home repairs'}</label><p class="small mute">${LIB.isEstate(c) ? 'Every ad about homes, buying or selling needs this, or Facebook turns it down.' : `Roofing, heating and air, plumbing, electrical, remodeling. Facebook can turn those down when they aren't marked. It doesn't say whether painting counts, so she marks that too.`}</p>`)}
      ${row('Bidding', '', 'As many leads as the budget gets')}</section>
    <section class="shsec"><h4>Who sees it</h4>
      ${row('Towns, one on each line', why.towns, `<textarea id="${at('towns')}" data-sh="towns" data-id="${id}" rows="2" placeholder="Springfield, OH">${esc(f.towns)}</textarea><div id="shg_${id}" aria-live="polite">${spots(k)}</div>`, at('towns'))}
      ${row('Miles around each', '', `<select id="${at('miles')}" data-sh="miles" data-id="${id}">${opts(MILES.filter(m => !f.housing || m >= WIDE).map(m => [m, `${m} miles`]), f.miles)}</select>`, at('miles'))}
      ${row('Ages', f.housing ? '' : why.ages, f.housing ? 'Everybody from 18 up' : `<div class="shages">${inp('min', 'number', 'min="18" max="64" aria-label="Youngest"')}<span>to</span>${inp('max', 'number', 'min="19" max="65" aria-label="Oldest"')}</div>${f.max >= 65 ? '<p class="small mute">65 means 65 and up.</p>' : ''}`)}
      ${row('Where it shows', f.where === 'auto' ? why.where : '', `<select id="${at('where')}" data-sh="where" data-id="${id}">${opts(WHERE, f.where)}</select>`, at('where'))}
      ${row('Hours', 'With a small budget Facebook needs every hour to learn.', 'All day, every day')}
      ${row('Other companies next to the ad', '', 'Off')}</section>
    <section class="shsec"><h4>${ads.length === 1 ? 'The ad' : `The ${ads.length} ads`}</h4>${ads.map(one).join('')}
      ${ads.length < MOST ? `${drop(id, 'Add a photo', true)}${video(id)}` : ''}</section>
    ${u.bad.length ? `<div class="note bad" role="alert" id="bad_${id}"><b>Fix this first</b><ul>${u.bad.map(x => `<li>${esc(x.t)}${x.act ? ` <button type="button" class="linkbtn" data-act="${x.act}" data-id="${esc(c.id)}">${esc(x.label)}</button>` : ''}</li>`).join('')}</ul></div>` : ''}
    <footer><div class="row"><button type="button" class="go" data-act="shMake" data-id="${id}" ${busy}>${F.run.ada ? spin(esc(F.run.ada.t)) : 'Put it in Meta, switched off'}</button><button type="button" data-act="shCopy" data-id="${id}">Copy it for the owner's OK</button><button type="button" class="ghost" data-act="shDrop" data-id="${id}">Throw it away</button></div></footer></article>`;
};
/* to a sheet, or the box where a new one starts */
function show(id, part) { FL.draw(); K.refresh(); setTimeout(() => (document.getElementById(part ? `${part}_${id}` : id) || document.getElementById(id) || document.getElementById('sheet_' + id))?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), 420); }
async function take(files, id = '', n = '') {
  const k = S.desk[id], n0 = N(), full = () => (k ? cur(k).ads.length : n0.pics.length + n0.vids.length) >= MOST; if (B.take || !files.length) return;
  if (files.some(f => /^video\//.test(f.type))) toast('Videos go in as a link. Put it on Google Drive, then use “Add a video”.', true);
  B.take = true; K.refresh(); let got = 0;
  for (const file of files.filter(f => !/^video\//.test(f.type)).slice(0, n ? 1 : 99)) {
    if (!n && full()) { toast(`${MOST} is the most for one campaign. With a small budget, 2 or 3 is better.`, true); break; }
    try {
      const p = await keepPic(await shrink(file)); got++;
      if (!k) n0.pics.push(p); else if (n) { const a = work(k).ads.find(x => x.id === n), was = a?.pic; if (a) Object.assign(a, { pic: p, video: '', warn: '' }); await save(id); forget(was); } else { work(k).ads.push({ id: K.rid(), pic: p, video: '', show: '', headline: '', text: '', line: '', warn: '', hint: '' }); await save(id); }
    } catch (e) { toast(e.message, true); }
  }
  B.take = false; if (k && got && !n) toast('Added. Press “Other words” and she writes that ad.'); if (k) b(id).bad = []; K.refresh();
}

/* ---------- clicks and typing ---------- */
Object.assign(K.acts, {
  shFill: async d => {
    const c = S.clients[d.id], n = N(), o = { pics: [...n.pics], vids: [...n.vids], note: n.note || '', pre: n.pre || {} }; if (!c) return; let id = '';
    if (n.vid && !o.vids.some(v => v.url === n.vid)) { const v = clip(n.vid); if (v.err) return toast(v.err, true); o.vids.push({ url: v.url, show: cut(n.show, 200) }); } // typed, but "Add the video" wasn't pressed
    if (await FL.start('ada', `Filling in ${c.name}'s campaign`, async () => { id = await fill(c, o); Object.assign(n, { pics: [], vids: [], note: '', vid: '', show: '', pre: null, who: '' }); const k = S.desk[id]; return `Filled in ${c.name}'s campaign: ${plural(k.ads.length, 'ad')} at ${cash(c, k.f.day)} a day`; })) show(id);
  },
  shPicNo: d => { const n = N(); n.pics = n.pics.filter(p => p !== d.v); forget(d.v); K.refresh(); },
  shVid: d => {
    const n = N(), v = clip(n.vid); if (v.err) return toast(v.err, true); const x = { url: v.url, show: cut(n.show, 200) }, k = S.desk[d.id];
    if (k) { work(k).ads.push({ id: K.rid(), pic: '', video: x.url, show: x.show, headline: '', text: '', line: '', warn: '', hint: '' }); save(d.id); } else n.vids.push(x);
    n.vid = ''; n.show = ''; K.refresh(); toast('Added.');
  },
  shVidNo: d => { N().vids.splice(num(d.v), 1); K.refresh(); },
  shSet: d => { const k = S.desk[d.id]; if (!k) return; const w = work(k); w.f[d.k] = d.v; w.why = { ...w.why, [d.k]: '' }; b(d.id).bad = []; save(d.id); K.refresh(); if (d.k === 'goal' && d.v === 'form') return forms(d.id); },
  shWords: d => FL.start('ada', 'Writing other words for an ad', async () => { await words(d.id, d.v); return ''; }),
  shOut: d => { const k = S.desk[d.id]; if (!k) return; const w = work(k), a = w.ads.find(x => x.id === d.v); w.ads = w.ads.filter(x => x.id !== d.v); save(d.id); forget(a?.pic); K.refresh(); },
  shForms: d => forms(d.id, true), shForm: d => makeForm(d.id), shMake: d => make(d.id),
  shCopy: async d => { const k = S.desk[d.id], c = clientOf(k); if (!c) return; try { await navigator.clipboard.writeText(letter(c, k)); toast('Copied. Text it to the owner, with the photos.'); } catch { toast('Copy was blocked. Allow it, or read it out to them.', true); } },
  shDrop: async d => { const k = S.desk[d.id]; if (!k || !(await ask('Throw this sheet away?', 'The settings and the words go. Nothing changes in Meta.', 'Throw it away', 'Keep it'))) return; const p = k.ads.map(a => a.pic); delete W[d.id]; await FL.shut(d.id, 'skip', { ads: [] }); p.forEach(forget); FL.draw(); },
  shOn: async d => {
    const p = A.plan(d.id, 'on', d.v); if (p.err) return toast(p.err, true);
    if (!(await ask(p.title, p.text, p.yes))) return;
    await FL.start('ada', `Turning on ${p.client}'s ads`, async () => { const o = await A.apply(p); toast(o.text, !/^(done|approval)$/.test(o.state)); if (o.state === 'done') { for (const k of sheets('done')) if (k.clientId === d.id && (k.camp === d.v || k.cname === p.name)) K.saveDoc('desk', k.id, { status: 'live' }); return `Turned on ${p.client}'s ads`; } return ''; });
  }
});
const NUMF = new Set(['day', 'miles', 'min', 'max']);
/* only the preview changes while somebody types, so the cursor stays where it is */
function typed(el) {
  const { sh, id, n } = el.dataset, k = S.desk[id], c = clientOf(k); if (!c) return;
  const w = work(k), v = el.type === 'checkbox' ? el.checked : el.value;
  if (n) { const a = w.ads.find(x => x.id === n), p = document.getElementById('shp_' + n); if (a) { a[sh] = v; if (p) p.innerHTML = mock(c, k, a); } return; }
  w.f[sh] = NUMF.has(sh) ? Math.round(num(v) || 0) : v; if (sh === 'housing' && !v) w.f.min = 25; fit(w.f);
  w.why = { ...w.why, [{ min: 'ages', max: 'ages' }[sh] || sh]: '' }; // the reason was for her pick, not for this one
  const m = document.getElementById('shc_' + id); if (m && sh === 'day') m.textContent = costs(c, w.f);
}
document.addEventListener('input', e => { if (e.target.dataset?.sh) typed(e.target); });
K.change.push(el => {
  const d = el.dataset || {};
  if (d.shp != null) { const a = [...(el.files || [])]; el.value = ''; el.blur(); take(a, d.shp, d.n); return true; }
  if (d.sht) { const k = S.desk[d.id]; if (!k) return true; const w = work(k), g = w.geo.find(x => x.t === d.sht), s = g?.some?.[num(el.value)]; if (s) w.geo = w.geo.map(x => x === g ? { t: g.t, ...s } : x); b(d.id).bad = []; el.blur(); save(d.id); return true; }
  if (!d.sh) return false;
  typed(el); b(d.id).bad = []; if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date') el.blur(); // what hangs on it changes right away
  save(d.id); if (d.sh === 'towns' && clientOf(S.desk[d.id])?.ad) findTowns(d.id).catch(e => console.warn(e)); return true;
});
for (const t of ['dragover', 'dragleave', 'drop']) document.addEventListener(t, e => { const d = e.target.closest?.('.shdrop'); if (!d) return; e.preventDefault(); d.toggleAttribute('data-over', t === 'dragover'); if (t === 'drop') take([...e.dataTransfer.files], d.dataset.to); });
addEventListener('pagehide', () => { for (const id of Object.keys(W)) save(id); });
K.hotMods.campaign = { save: () => structuredClone(W), load: d => { for (const [id, w] of Object.entries(d || {})) W[id] = w; } };

/* ---------- what the rest of KBP HQ calls ----------
   openBuilder is what a client's page, Cleo, Jarvis and the launch steps use for "make an ad": with words it fills in a
   sheet right away, without them it opens the box where the photos go */
A.openBuilder = (id, pre = {}) => {
  const c = S.clients[id], n = N(); if (!c) return false; if (S.open) K.closeDrawer();
  const o = sheets('wait').find(k => k.clientId === id); let to = 'shnew';
  if (pre.text && o && o.ads.length < MOST) { work(o).ads.push({ id: K.rid(), pic: '', video: '', show: '', headline: cut(pre.headline, 60), text: para(pre.text, 400), line: '', warn: '', hint: cut(pre.hint, 200) }); save(o.id); to = 'sheet_' + o.id; toast('Added to the sheet Ada already has for them.'); }
  else if (pre.text) {
    const x = base(c, pre); to = 'd' + K.rid();
    FL.addCard('ada', 'camp', { clientId: id, title: c.name, f: x.f, why: x.why, geo: [], note: '', err: '', key: K.rid() + K.rid(), ads: [{ id: K.rid(), pic: '', video: '', show: '', headline: cut(pre.headline, 60), text: para(pre.text, 400), line: '', warn: '', hint: cut(pre.hint, 200) }] }, to); if (c.ad) findTowns(to).catch(e => console.warn(e)); to = 'sheet_' + to;
  } else { n.who = id; if (pre.push) n.note = cut(pre.push, 600); n.pre = pre.day || pre.goal ? { day: pre.day, goal: pre.goal } : null; }
  location.hash = '#ada'; show(to); return true;
};
const about = k => { const c = clientOf(k); return c ? c.ad && c.page ? `${c.name}'s campaign is filled in. Check it, then put it in Meta.` : `${c.name}'s campaign is filled in. It can go in once their ${c.ad ? 'Page' : 'ad account'} is linked.` : 'A sheet is left from a client who isn\'t here any more.'; };
K.camp = {
  desk: () => made() + setup(), asks: w => w.length === 1 ? about(w[0]) : `${w.length} campaigns are filled in. Check them, then put them in Meta.`,
  /* for Jarvis: fill one in with what's there */
  begin: c => ({ t: `filling in ${c.name}'s campaign`, run: () => { const n = N(); if (n.who !== c.id) n.pre = null; n.who = c.id; return K.acts.shFill({ id: c.id }); } }),
  facts: () => sheets('wait').map(cur).map(k => `${k.title}: ${k.f.goal}, $${k.f.day} a day, ${wanted(k.f).join(' and ')} plus ${k.f.miles} miles, ages ${k.f.min} to ${k.f.max}, ${k.ads.map(a => `"${a.headline}" ${a.text}`).join(' / ')}`).join(' | ').slice(0, 2500) || 'none'
};
});
