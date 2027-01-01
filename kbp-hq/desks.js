/* KBP HQ, the desks: what each agent on the floor goes by, has in front of them, and picks up by themselves.
   A module for app.js, loaded after floor.js. Eddie's workspace is in editor.js. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function desks(K) {
'use strict';
const { S, LIB, $, $$, esc, num, money, plural, today, fmtDate, toast, emailOk, safeUrl } = K, FL = K.floor, { F, sec, AUTO, KINDS } = FL, DAY = 864e5, MIN = 60e3, NEW = { cache: false };
const agent = (id, x) => Object.assign(FL.TEAM.find(a => a.id === id), x);
/* cut is for what gets saved. clip is for the screen: whole words and three dots. tail keeps the end, because the newest note is last */
const cut = (v, n = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), clip = (v, n) => { const t = cut(v, 1e4); return t.length <= n ? t : t.slice(0, n + 1).replace(/\s+\S*$/, '').replace(/[\s.,;:]+$/, '') + '…'; }, tail = (v, n) => { const t = cut(v, 1e4); return t.length <= n ? t : '…' + t.slice(-n).replace(/^\S*\s+/, ''); }, para = (v, n = 2500) => String(v ?? '').trim().slice(0, n), biz = n => plural(n, 'business', 'businesses');
const town = l => [l.town, l.state].filter(Boolean).join(', '), spin = t => `<span class="spin"></span> ${t}`, small = t => `<p class="small mute">${t}</p>`;
const open = l => `<button class="linkbtn" data-act="openLead" data-id="${esc(l.id)}">${esc(l.name)}</button>`, openC = c => `<button class="linkbtn" data-act="openClient" data-id="${esc(c.id)}">${esc(c.name)}</button>`;
const row = (head, sub, btn = '', more = '') => `<div class="rcrow"><div>${head}<p class="small mute">${esc(sub)}</p></div>${btn || '<span></span>'}${more ? `<div class="rcmore">${more}</div>` : ''}</div>`;
const away = (href, text, cls = 'btn sm') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
const btn = (a, act, label, cls = 'go', more = '', off = false) => `<button class="${cls}" data-act="${act}" ${F.run[a] || off || !K.cap.sample ? 'disabled' : ''} ${more}>${F.run[a] ? spin('Working…') : label}</button>`;
const field = (id, k, label, v = '', more = '') => `<label>${label}<input id="ff_${id}_${k}" data-ff="${k}" data-id="${id}" value="${esc(FL.form(id)[k] ?? v)}" ${more}></label>`;
const area = (id, k, label, rows, hint) => `<label>${label}<textarea id="ff_${id}_${k}" data-ff="${k}" data-id="${id}" rows="${rows}" placeholder="${esc(hint)}">${esc(FL.form(id)[k] || '')}</textarea></label>`;
const pick = (id, k, label, list, v) => `<label>${label}<select id="ff_${id}_${k}" data-ff="${k}" data-id="${id}">${list.map(([x, t]) => `<option value="${esc(x)}" ${x === (FL.form(id)[k] ?? v ?? list[0]?.[0]) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const wantWeb = () => K.cap.web || !K.cap.tried ? '' : '<p class="note warn">This needs AI web search, and that isn\'t on in this view. Open KBP HQ in Claude.</p>';
const last = (docs, f = () => true) => Object.values(docs).filter(f).sort((a, b) => (num(b.at) || 0) - (num(a.at) || 0))[0], count = d => (Array.isArray(d?.leads) ? d.leads : []).length, dayOf = t => K.ymd(new Date(num(t) || 0));
/* when one of the scheduled runs is due next, from the times saved with them: "today at 1:17 PM" */
function nextRun(k) {
  const a = S.auto.find(x => x.k === k), m = /(\d{1,2}):(\d\d)\s*([ap])?m?/i.exec(a?.when || ''); if (!m) return '';
  const night = /night/i.test(a.when), t = new Date(); t.setHours(Number(m[1]) % 12 + (/p/i.test(m[3] || '') || (night && !m[3]) ? 12 : 0), Number(m[2]), 0, 0);
  while (t <= new Date() || (/weekday/i.test(a.when) && t.getDay() % 6 === 0)) t.setDate(t.getDate() + 1);
  const d = K.ymd(t);
  return `${d === today() ? (night ? 'tonight' : 'today') : d === K.addDays(1) ? 'tomorrow' : t.toLocaleDateString('en-US', { weekday: 'long' })} at ${t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}
/* picking a business by typing its name */
const label = x => `${x.name} (${x.town || 'no town'})`, some = () => [...K.clientsNow(), ...Object.values(S.leadDocs).filter(l => !l.gone && l.name), ...K.leads().filter(l => l.packed).sort((a, b) => K.score(b) - K.score(a)).slice(0, 700)];
const names = () => `<datalist id="dknames">${[...new Set(some().map(label))].map(t => `<option value="${esc(t)}">`).join('')}</datalist>`;
const who = v => { const t = String(v || '').trim(); if (!t) return null; const c = Object.values(S.clients).find(x => label(x) === t || x.name === t); if (c) return { kind: 'client', id: c.id, x: c }; const l = K.leads().find(x => label(x) === t) || K.leads().find(x => x.name === t); return l ? { kind: 'lead', id: l.id, x: l } : null; };
const sign = t => String(t || '').replaceAll('[ME]', S.me).replaceAll('[AGENCY]', S.settings.agency);
/* what the team finds out goes in with what the daily runs find, one document for each piece of work */
async function addPrep(by, got) {
  const at = Date.now(), odd = ({ l }) => S.leadDocs[l.id] && K.leadId(l) !== l.id, rest = got.filter(x => !odd(x)); // one whose name or number was changed later can't be found by it, so theirs goes on their own record
  for (const { l, ...p } of got.filter(odd)) await K.saveDoc('leads', l.id, { askFor: l.askFor || p.owner || '', website: l.website || p.website || '', email: l.email || p.email || '', alive: l.alive || p.alive || '', opener: l.opener || p.line || '', prep: { at, facts: p.facts || '', opener: p.opener || '', ...(p.subject ? { mail: { subject: p.subject, body: p.body, src: p.emailSource || '', at } } : l.prep?.mail ? { mail: l.prep.mail } : {}) } });
  if (rest.length) await K.saveDoc('prep', `${today()}-${by}-${K.rid().slice(-6)}`, { day: today(), at, by: FL.by(by).name, from: 'floor', leads: rest.map(({ l, ...p }) => ({ name: l.name, phone: l.phone, ...p })) }, true);
}

/* ======================================================================
   EMAIL TEAM
   ====================================================================== */
const batch = () => last(S.stock), best = () => { const b = batch(); return b ? K.leads().filter(l => l.packed === b.id).sort((x, y) => K.score(y) - K.score(x)).slice(0, 5) : []; };
const scout = o => FL.start('skye', `Looking for ${K.bizWords(o.trade)} in ${o.area}`, async () => {
  const got = (await K.findBusinesses({ trade: o.trade, area: o.area, n: 10, min: 10, email: o.mail ? 'must' : true, wants: FL.orders('skye') })).filter(b => b.alive !== 'closed' && (!o.mail || emailOk(b.email))), ids = K.addBusinesses(got, 'Skye');
  F.out.skye = { ids, what: `${o.trade} in ${o.area}` };
  return ids.length ? `Found ${biz(ids.length)} in ${o.area}` : `Looked in ${o.area} and found nothing new`;
});
agent('skye', {
  skill: () => K.estate() ? `- The best fit is a team of two or more agents, or one agent who sells about 15 homes a year or more. They can pay for ads, and one closing covers them.
- They run their own website or Facebook page and publish a number of their own, not only the brokerage's front desk.
- Agents work evenings and weekends, but call them on weekdays like everybody else.
- Skip whole brokerages, property managers, lenders, builders, teams of more than 20, and anybody new with only a few sales.
- A team that is hiring agents needs more people to talk to. That's a good sign.`
    : `- The best fit is an owner who still does the work, with 10 to 300 reviews at 4.3 stars or better. People like them already, so an ad has something to show.
- One job has to be worth real money: roofing, tree work, fencing, HVAC, plumbing, remodeling, painting, landscaping, floors, coatings.
- Work you can photograph beats work you can't.
- Skip franchises, chains, places marked closed, and anybody whose owner can't be reached.
- A business that is hiring or just added a truck has room for more jobs. One that's full for months doesn't need ads.`,
  tips: ['Who should I go after first?', 'Where should I look next?'], can: 'the form in your workspace starts a search.',
  state() { const b = batch(), n = nextRun('stock'); return { s: 'idle', t: b ? `Added ${count(b)} ${FL.dayWord(dayOf(b.at))}.${n ? ` More ${n}.` : ''}` : 'Ready. Tell her who to look for.' }; },
  body() {
    const f = FL.form('skye'), d = K.out.nextSearch(''), r = F.out.skye, list = (r?.ids || []).map(id => S.leads[id]).filter(Boolean), b = best();
    return sec('Find 10 more now', `<div class="dkform">${field('skye', 'trade', 'Kind of business', d.trade)}${field('skye', 'area', 'Where', d.area)}</div>
      <label class="check"><input type="checkbox" data-ff="mail" data-id="skye" ${f.mail === false ? '' : 'checked'}> Only ones with an email address, for Wren</label>
      <div class="row">${btn('skye', 'skFind', 'Find 10', 'go', '', !K.cap.web)}</div>${wantWeb()}${list.length ? `<div class="dklist">${list.map(l => row(open(l), [town(l), l.reviews != null && plural(l.reviews, 'review'), l.email || l.phone].filter(Boolean).join(', '))).join('')}</div>` : r ? small(`${esc(r.what)}: nothing new. Try the next town over.`) : ''}`)
      + (b.length ? sec('Best of the last batch', b.map(l => row(open(l), [town(l), l.trade, l.reviews != null && `${plural(l.reviews, 'review')} at ${l.rating}`].filter(Boolean).join(', '), `<span class="score ${K.scoreClass(K.score(l))}" title="How well Meta ads fit them, 0 to 100">${K.score(l)}</span>`)).join('')) : '');
  },
  facts() { const by = {}; for (const l of K.leads()) by[l.trade || 'other'] = (by[l.trade || 'other'] || 0) + 1; return `Leads on the list: ${K.leads().length}. By trade: ${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ${n}`).join(', ')}. With an email address: ${K.leads().filter(l => emailOk(l.email)).length}. Never call: ${S.settings.skip || 'no rules'}. Last batch: ${count(batch())} businesses.`; }
});

const studied = () => last(S.prep, d => !d.kind && count(d) && !/^Wren/.test(d.by || '')), lookNext = () => K.out.queue().all.map(x => x.l).concat(K.leads().filter(l => LIB.inNiche(l, K.niche()))).filter((l, i, a) => l.phone && !l.prep && l.alive !== 'closed' && !LIB.isWarm(l) && a.indexOf(l) === i).slice(0, 3);
const research = list => FL.start('reese', `Looking up ${list.length === 1 ? list[0].name : `${list.length} businesses`}`, async () => {
  const r = await K.askJSON(`${FL.brain('reese', true)}

Look these up with web search, one after the other:
${list.map((l, i) => `${i + 1}. ${l.name}${l.trade ? `, ${l.trade}` : ''}, ${town(l)}${l.phone ? `, ${l.phone}` : ''}${l.website ? `, ${l.website}` : ''}`).join('\n')}
For each one:
- "owner": the owner's name, or "" when you can't tell.
- "facts": what you found, at most 45 words, and how sure you are of the owner.${list.some(LIB.isEstate) ? ' For real estate, always how many homes they sold in the last 12 months, or that you found no count.' : ''}
- "opener": what to say when they pick up the phone, 2 or 3 short sentences. Greet them by name if you have it, then "it's [ME] with [AGENCY]", then one true detail about them, then one easy question about getting more business like that. Write [ME] and [AGENCY] exactly like that. Say what their site shows ("Your site says ..."), never that [ME] read or watched it, because [ME] hasn't.
- "line": one true sentence about them that could start an email, under 25 words.
- "email": only one they publish themselves, with the https page it's on in "email_source". Otherwise "".
- "alive": "active", "unclear" or "closed".
Return JSON only: {"businesses":[{"n":1,"owner":"","website":"","email":"","email_source":"","alive":"active","facts":"","opener":"","line":""}]}`, true, NEW);
  const got = (Array.isArray(r?.businesses) ? r.businesses : []).map(b => ({ b, l: list[num(b?.n) - 1] })).filter(x => x.l && cut(x.b.facts)); if (!got.length) throw new Error('She found nothing she could stand behind. Try another business.');
  await addPrep('reese', got.map(({ b, l }) => ({ l, owner: cut(b.owner, 80), website: safeUrl(b.website), email: emailOk(b.email) ? cut(b.email, 120) : '', emailSource: safeUrl(b.email_source), alive: b.alive, facts: cut(b.facts, 500), opener: cut(sign(b.opener), 500), line: cut(b.line, 300) })));
  F.out.reese = got.map(x => x.l.id);
  return `Looked up ${got.length === 1 ? got[0].l.name : biz(got.length)}`;
});
agent('reese', {
  skill: `- Start with the owner's name: their own site, a license lookup, or reviews that name them. A name found only in reviews may be a worker, so say that.
- Find one true thing worth saying: the year they started, a job they're proud of, what reviews keep praising, a town they cover.
- Check that they're alive: a review, a post, a listing or listed hours from the last six months.
- Take an email only from a page they run themselves. Never guess one from a pattern.
- When sources disagree, say so.`,
  tips: ['Who are my three best calls today, and why?', 'What should I open with?'], can: 'the button in your workspace looks up more businesses.',
  state() { const d = studied(), n = nextRun('prep'); return { s: 'idle', t: d ? `Looked up ${count(d)} ${FL.dayWord(dayOf(d.at))}.${n ? ` Next: ${n}.` : ''}` : 'Ready to look somebody up.' }; },
  body() {
    const up = lookNext(), recent = K.leads().filter(l => l.prep?.facts && !LIB.isWarm(l) && (l.status || 'Not called') === 'Not called').sort((a, b) => b.prep.at - a.prep.at || K.score(b) - K.score(a)).slice(0, 6);
    return sec('Look somebody up', `<div class="dkform">${field('reese', 'who', 'A business on your list', '', 'list="dknames" placeholder="Start typing a name"')}</div>${names()}<div class="row">${btn('reese', 'reOne', 'Look them up', 'go', '', !K.cap.web)}${up.length ? btn('reese', 'reNext', `Or your next ${up.length}`, '', '', !K.cap.web) : ''}</div>${up.length ? small(`Next up: ${esc(up.map(l => l.name).join(', '))}.`) : ''}${wantWeb()}`)
      + (recent.length ? sec('Ready to call', recent.map(l => row(open(l), l.prep.facts, '', l.prep.opener ? `<details class="plain"><summary>What to open with</summary><p>${esc(l.prep.opener)}</p></details>` : '')).join('')) : '');
  },
  facts() { return `Newest research: ${K.leads().filter(l => l.prep?.facts).sort((a, b) => b.prep.at - a.prep.at).slice(0, 14).map(l => `${l.name} (${l.trade}, ${town(l)}, score ${K.score(l)}, ${l.status || 'Not called'}): ${l.prep.facts}`).join(' | ') || 'none yet'}`; }
});

/* a business Wren can write to: an address, something true to say, and nothing written yet */
const saidOf = l => l.prep?.facts || [l.evidence, l.why].filter(Boolean).join(' ');
const toWrite = () => K.leads().filter(l => LIB.mailFree(l) && LIB.inNiche(l, K.niche()) && l.phone && !K.suppressed(l.email) && !l.prep?.mail && saidOf(l)).sort((a, b) => K.score(b) - K.score(a));
const writeMail = (list, auto) => (auto ? f => f() : f => FL.start('wren', `Writing ${plural(list.length, 'email')}`, f))(async () => {
  const r = await K.askJSON(`${FL.brain('wren')}

Write a first email to each of these owners. They have never heard of ${S.me}.
${list.map((l, i) => `${i + 1}. ${l.name}, ${l.trade || ''}, ${town(l)}${l.askFor ? `. Owner or contact: ${l.askFor}` : ''}${l.reviews != null ? `. ${plural(l.reviews, 'review')} at ${l.rating}` : ''}. ${cut(saidOf(l), 420)}`).join('\n')}
Each email:
- Starts with "Hi" and the first name, or "Hi there," without one. Blank lines between paragraphs.
- Says in one sentence that ${S.settings.agency} makes and runs Facebook and Instagram ads for ${K.sells()}, and offers to make two sample ads for them, free.
- Ends with one easy question, then a blank line and "${S.me}". Nothing after that: the address and the way to say stop are added later.
- Doesn't say whether they run ads now. Nobody checked.
- Comes from one person: "I", never "we", "us" or "our". It says what their site or reviews show ("Your site has ..."), never that ${S.me} saw or read it.
- The three to five emails don't sound like the same letter with the name changed.
Return JSON only: {"emails":[{"n":1,"subject":"","body":""}]}`, false, NEW);
  const got = (Array.isArray(r?.emails) ? r.emails : []).map(e => ({ s: cut(e?.subject, 120), b: para(e?.body), l: list[num(e?.n) - 1] })).filter(x => x.l && x.s && x.b.split(/\s+/).length > 15 && x.b.split(/\s+/).length < 140 && !/[\[\]{}]|https?:|www\./.test(x.b)); if (!got.length) throw new Error('Those came back wrong. Press the button again.');
  await addPrep('wren', got.map(({ s, b, l }) => ({ l, owner: l.askFor || '', email: l.email, emailSource: l.prep?.mail?.src || (l.sources || []).find(safeUrl) || '', facts: saidOf(l).slice(0, 500), opener: l.prep?.opener || '', line: l.opener || '', subject: s, body: b })));
  return `Wrote ${plural(got.length, 'cold email')}: ${got.map(x => x.l.name).join(', ')}`;
});
agent('wren', {
  skill: `- Under 75 words. One idea, and one easy question at the end.
- The first line is about them: one true detail that shows somebody looked.
- The subject is 2 to 5 plain words about their work, like a note from a neighbor.
- Offer something small and real: two sample ads, free, so they can judge.
- No links, no attachments and no price in a first email.
- A follow-up brings something new. It never says "just checking in".`,
  tips: ['Write me a shorter version of the best one', 'Give me five subject lines'], can: 'the button in your workspace writes the next batch.',
  state() { const n = K.reach.waiting().length; return { s: 'idle', t: n ? `${plural(n, 'email')} written${K.mailer.on() && !K.reach.todo().todo ? ' and next to go out' : ', waiting for the mailbox'}.` : 'Nothing to write. She needs businesses with an email.' }; },
  body() {
    const a = toWrite(), n = Math.min(5, a.length);
    return sec('Write more', a.length ? `<p>${biz(a.length)} ${a.length === 1 ? 'has' : 'have'} an email address and no letter yet.</p><div class="row">${btn('wren', 'wrGo', `Write ${n === 1 ? 'it' : `the next ${n}`}`)}</div>` : `<p>Everybody with an email address has a letter already. Skye can find more.</p><div class="row"><a class="btn" href="#skye">Go to Skye</a></div>`) + `<div class="rccols dkone">${K.reach.approvals()}</div>`;
  },
  facts() { const w = K.reach.waiting(); return `Written and waiting: ${w.length}. Results so far: ${JSON.stringify(K.reach.numbers()).slice(0, 900)}. Three of the waiting ones: ${w.slice(0, 3).map(l => { const t = K.reach.textOf(l); return `to ${l.name}: "${t.subject}" ${cut(t.body, 420)}`; }).join(' | ') || 'none'}`; }
});

/* the way from no mailbox to 25 a day, in order. Two steps can't be seen from here, so a person ticks them */
function boxSteps() {
  const w = K.reach.want(), own = !!w && !K.reach.free(w), m = FL.doc('milo'), linked = own && !!K.reach.conn() && !K.reach.wrong(), day = m.since ? Math.max(0, Math.round((new Date(today() + 'T12:00:00') - new Date(m.since + 'T12:00:00')) / DAY)) : -1;
  return [
    { k: 'box', ok: own, t: 'A mailbox on its own domain', s: own ? w : 'Somebody 18 or older has to pay: about $8 a month, and $20 a year for the domain.', more: own ? '' : `${K.reach.HOW}<div class="dkform">${field('milo', 'mail', 'Its address, once you have it', '', 'type="email" placeholder="you@yournewdomain.com"')}</div><div class="row"><button class="go" data-act="miMail">Save it</button></div>` },
    { k: 'link', ok: linked, t: 'Connect it to Claude', s: linked ? 'Connected.' : K.reach.conn() && own ? `Claude uses ${K.reach.conn()} here. In claude.ai open Customize, Connectors, Gmail, and choose "Add another account". Then pick it for KBP HQ.` : 'After the mailbox exists.', more: own && !linked ? '<div class="row"><button class="sm" data-act="rcBox">Check again</button></div>' : '' },
    { k: 'dkim', tick: 1, ok: !!m.dkim, t: 'Sign its mail (DKIM)', s: 'About a day after Gmail is on: admin.google.com, Apps, Google Workspace, Gmail, Authenticate email, Start authentication.' },
    { k: 'dmarc', tick: 1, ok: !!m.dmarc, t: 'Add the DMARC line', s: 'A TXT record on the domain, named _dmarc.', more: m.dmarc || !own ? '' : `<div class="dkcopy"><code>v=DMARC1; p=none; rua=mailto:${esc(w)}</code><button class="sm" data-act="flCopy" data-v="v=DMARC1; p=none; rua=mailto:${esc(w)}">Copy</button></div>` },
    { k: 'addr', ok: !!S.settings.address, t: 'A mailing address', s: S.settings.address ? 'Saved.' : 'The law wants one in every cold email. A PO box works. Don\'t use your home.', more: S.settings.address ? '' : `<div class="dkform">${field('milo', 'addr', 'The address', '', 'autocomplete="off"')}</div><div class="row"><button data-act="miAddr">Save it</button></div>` },
    { k: 'warm', ok: day >= 14, day, t: 'Two weeks of normal email', s: day >= 14 ? 'Done.' : day >= 0 ? `Day ${day} of 14. Send a few real emails a day and get answers: family, clients, your other accounts.` : 'Real emails, sent and answered, before the first cold one. Skip this and it lands in spam.', more: own && day < 0 ? '<div class="row"><button data-act="miWarm">Start counting today</button></div>' : '' },
    { k: 'on', ok: K.mailer.on(), t: 'Turn the sending on', s: K.mailer.on() ? K.mailer.status() : 'Blake starts at 5 a day and adds 5 after every 5 days of sending, up to 25.' }
  ];
}
const boxNext = () => boxSteps().find(x => !x.ok);
agent('milo', {
  skill: `- Cold email never leaves from a personal Gmail. One bad week and the account is gone, with everything in it.
- Use a separate domain, so a spam mark never touches the main one.
- DKIM and DMARC go on before the first cold email.
- Two weeks of normal email first. Then 5 a day, and 5 more after every 5 days of sending.
- 25 a day from one mailbox is the most. More volume means more mailboxes, never more from one.
- If mail bounces or gets marked as spam, stop and find out why before sending more.
- Every email carries a real mailing address and an easy way to say stop.`,
  tips: ['What do I do first?', 'Do I need more than one mailbox?', 'Why can\'t I just use my Gmail?'], can: 'the steps in your workspace do that.',
  state() {
    const x = boxNext(), a = boxSteps(), n = a.filter(y => y.ok).length;
    if (!x) return { s: 'idle', t: `Mailbox is healthy. ${K.mailer.limit()} a day now.` };
    return x.k === 'warm' && x.day >= 0 ? { s: 'idle', t: `Warming up: day ${x.day} of 14.` } : { s: 'need', t: `Next: ${x.t[0].toLowerCase()}${x.t.slice(1)}. ${n} of ${a.length} done.` };
  },
  body() {
    const a = boxSteps(), i = a.findIndex(x => !x.ok), a25 = Math.round(25 * 20 / 3);
    return sec('From no mailbox to 25 a day', `<ol class="dksteps">${a.map((x, j) => `<li data-ok="${x.ok}" ${j === i ? 'aria-current="step"' : ''}><div>${x.tick ? `<label class="check"><input type="checkbox" data-mi="${x.k}" ${x.ok ? 'checked' : ''}> <b>${esc(x.t)}</b></label>` : `<b>${esc(x.t)}</b>`}${j <= i || x.ok || x.k === 'on' ? small(esc(x.s)) : ''}${!x.ok && (j === i || x.k === 'addr') ? x.more || '' : ''}</div></li>`).join('')}</ol>${i === 6 ? '<div class="row"><button class="go" data-act="maOn">Turn it on</button></div>' : ''}`)
      + sec('What one mailbox gets you', `<p>At 25 a day, with two follow-ups each, it reaches about ${a25} new businesses a month. A typical sender gets one answer for every ${K.reach.typ} (<a href="https://www.smartlead.ai/benchmarks/average-cold-email-reply-rate" target="_blank" rel="noopener">Smartlead's numbers</a>), so count on one or two answers a month. It works for you in the background. It doesn't replace calling.</p><p>Add a second mailbox when this one sends 25 a day and gets answers. Two that nobody answers cost twice as much.</p>`);
  },
  facts() { return `Steps: ${boxSteps().map(x => `${x.t}: ${x.ok ? 'done' : `not done. ${x.s}`}`).join(' | ')}. Sending: ${K.mailer.status()}`; }
});

/* ======================================================================
   OUTREACH
   ====================================================================== */
const ASK = () => K.estate() ? ['realtor facebook ads help', 'real estate agent needs leads', 'how do realtors get leads', 'recommend someone for real estate ads', 'real estate team hiring marketing'] : ['need help with facebook ads', 'looking for a marketing company', 'who does your marketing', 'how do I get more customers', 'recommend someone to run my ads'];
const SPOTS = [['Facebook', q => `https://www.facebook.com/search/posts/?q=${q}`], ['Reddit', q => `https://www.reddit.com/search/?q=${q}&sort=new`], ['X', q => `https://x.com/search?q=${q}&f=live`], ['Threads', q => `https://www.threads.net/search?q=${q}`], ['LinkedIn', q => `https://www.linkedin.com/search/results/content/?keywords=${q}&sortBy=%22date_posted%22`], ['Nextdoor', q => `https://nextdoor.com/search/?query=${q}`]];
const seen = () => Object.values(S.desk).filter(c => c.a === 'hunter' && c.url).map(c => c.url);
const once = async (id, k, v, fn) => { const was = FL.doc(id)[k] || ''; FL.keep(id, { [k]: v }); try { return await fn(); } catch (e) { FL.keep(id, { [k]: was }); throw e; } }; // marked before it starts, so a second open copy leaves it alone, and put back when it fails
const hunt = () => once('hunter', 'last', today(), async () => {
  const old = seen(), r = await K.askJSON(`${FL.brain('hunter', true)}

Find ${K.sells('owners of local service businesses')} in the United States who are asking for help with ads or marketing right now. Search the web at least five times, in different words. What tends to show up: projects on Freelancer.com, gigs on Craigslist, public job posts for a marketing person, ${K.estate() ? 'posts by agents on forums (Reddit, ActiveRain, BiggerPockets), real estate teams hiring a marketing person' : 'posts on trade forums (roofing, landscaping, tree work, HVAC, plumbing, painting, cleaning, detailing, junk removal, pest control)'}, and "marketing help wanted" pages.
Good: ${K.estate() ? 'an agent, a team leader' : 'an owner'}, or somebody hiring for one, who wants Facebook or Instagram ads, more leads, or a person to do the marketing.
Not good: agencies and freelancers selling their own service, online shops, software companies, anything outside the United States, anything older than 60 days.
For each good one, search again to find out which business it is and its public phone number. Use null when you can't tell. Never guess.${K.estate() ? '\n- "trade": "Real estate agent" or "Real estate team".' : ''}
- "said": their own words from the post, at most 40.
- "posted": the date or age shown, or null.
- "url": the https address of the post itself.
- "why": one plain sentence on why this is worth a call or an answer.
- "say": what to say or write to them, under 60 words, starting with what they asked for. It comes from "[ME] with [AGENCY]", written exactly like that, and ends with one question.
${old.length ? `Skip these, they've been seen: ${old.slice(-40).join(' ')}\n` : ''}Return JSON only, best first, at most 6: {"found":[{"business":null,"person":null,"trade":"","town":null,"state":null,"phone":null,"website":null,"site":"where it was posted","said":"","posted":null,"url":"https://","why":"","say":""}]}`, true, NEW);
  const got = (Array.isArray(r?.found) ? r.found : []).filter(x => safeUrl(x?.url) && cut(x.said) && !old.includes(safeUrl(x.url))).slice(0, 6);
  for (const x of got) FL.addCard('hunter', 'lead', { title: cut(x.business, 120), who: cut(x.person, 60), trade: cut(x.trade, 60), town: cut(x.town, 60), state: cut(x.state, 20), phone: LIB.phoneKey(cut(x.phone, 30)).length === 10 ? cut(x.phone, 30) : '', web: safeUrl(x.website), site: cut(x.site, 40), said: cut(x.said, 400), posted: cut(x.posted, 40), url: safeUrl(x.url), why: cut(x.why, 240), body: para(sign(x.say), 700) }, 'h' + K.hash(safeUrl(x.url)));
  return got.length ? `Found ${plural(got.length, 'person', 'people')} asking for help with ads` : 'Looked for people asking for help. Nothing new today';
});
const answerPost = text => FL.start('hunter', 'Writing your answer', async () => {
  const r = await K.askJSON(`${FL.brain('hunter')}

${S.me} found this online and pasted it here:
"""${text.slice(0, 4000)}"""
If it's from somebody who might want help with ads or marketing, write ${S.me}'s answer: under 60 words, about what they asked, one useful thing they can use today, then one question. If it's from somebody selling the same service, or it isn't about a business, say so in "no".
Return JSON only: {"business":"","person":"","trade":"","town":"","state":"","phone":"","said":"what they want, at most 30 of their own words","why":"","say":"","no":""}`, false, NEW);
  if (cut(r?.no) || !cut(r?.say)) throw new Error(cut(r?.no, 240) || 'There was nothing in there to answer.');
  FL.addCard('hunter', 'lead', { title: cut(r.business, 120), who: cut(r.person, 60), trade: cut(r.trade, 60), town: cut(r.town, 60), state: cut(r.state, 20), phone: LIB.phoneKey(cut(r.phone, 30)).length === 10 ? cut(r.phone, 30) : '', site: 'You found it', said: cut(r.said, 400), why: cut(r.why, 240), body: para(r.say, 700) });
  FL.form('hunter').post = ''; return `Wrote an answer to ${cut(r.person, 40) || cut(r.business, 60) || 'a post'}`;
});
KINDS.lead = c => {
  const name = c.title || c.who || 'Somebody', id = esc(c.id), known = c.title && c.phone;
  return `<article class="dkcard"><div class="spread"><div><b>${esc(name)}</b><p class="small mute">${esc([c.title && c.who, c.trade, [c.town, c.state].filter(Boolean).join(', ')].filter(Boolean).join(', '))}</p></div><span class="pill">${esc(c.site || 'Online')}</span></div>
    <blockquote class="fgsaid">“${esc(c.said)}”${c.posted ? `<span>${esc(c.posted)}</span>` : ''}</blockquote>${c.why ? `<p class="small">${esc(c.why)}</p>` : ''}
    ${c.phone ? `<p>Call <a href="tel:${esc(LIB.phoneKey(c.phone))}">${esc(c.phone)}</a>. A call beats joining a pile of bids.</p>` : c.url ? small('He couldn\'t tell which business this is, so answer where they posted.') : ''}
    <label class="sr" for="dc_${id}">What to say</label><textarea id="dc_${id}" rows="4" data-fe="body" data-id="${id}">${esc(FL.val(c, 'body'))}</textarea>
    <div class="row">${c.url ? away(c.url, 'Open the post') : ''}<button data-act="flCopy" data-id="${id}">Copy the words</button>${known ? `<button class="go" data-act="huAdd" data-id="${id}">Add to my leads</button>` : `<button class="go" data-act="huDone" data-id="${id}">I wrote to them</button>`}<button class="ghost" data-act="flSkip" data-id="${id}">Not for us</button></div></article>`;
};
agent('hunter', {
  skill: `- Newest first. Somebody who asked yesterday is still choosing. Somebody from last month has chosen.
- An owner asking for help is worth more than any cold lead. An agency or a freelancer selling the same thing is not a lead.
- Answer what they asked before saying what we do: one useful sentence, then one question.
- Find the business behind the post, so a person can call instead of joining a pile of bids. If it isn't clear which one it is, say so.
- People send every message by hand. Bots on Facebook get accounts banned, and that account reaches clients' ads.`,
  tips: ['What do I write under a post like that?', 'Which Facebook groups should I join?'], can: 'the button in your workspace starts a search.', asks: w => `${plural(w.length, 'person', 'people')} asked for help with ads. Answer them today.`,
  state() { const n = K.groups.hot().length + K.groups.onUs().length; if (n) return { s: 'need', t: K.groups.onUs().length ? `${plural(K.groups.onUs().length, 'owner')} answered on Facebook.` : `${plural(n, 'owner')} asked for help in a Facebook group.` }; const r = K.groups.ready().length; return { s: 'idle', t: FL.doc('hunter').last === today() ? `Looked today. ${r ? `${plural(r, 'owner')} ready to message.` : 'Again tomorrow.'}` : r ? `${plural(r, 'owner')} ready to message on Facebook.` : 'Looks once a day while this is open.' }; },
  body() {
    const q = FL.form('hunter').q || ASK()[0], e = encodeURIComponent(q), ready = K.groups.ready().length, ans = K.groups.onUs().length;
    return sec('Look now', `<p>He searches job boards, gigs and public posts for owners who want help with ads. It takes a minute or two.</p><div class="row">${btn('hunter', 'huGo', 'Look now', 'go', '', !K.cap.web)}</div>${wantWeb()}`)
      + sec('Look where he can\'t', `<p>Facebook, Reddit and the others don't let AI search them. You can, in one tap. Pick what to search, then the place.</p><div class="jvchips">${ASK().map(t => `<button class="chip" data-act="huQ" data-q="${esc(t)}" aria-pressed="${t === q}">${esc(t)}</button>`).join('')}</div><div class="row dkspots">${SPOTS.map(([n, u]) => away(u(e), n)).join('')}</div>
        <div class="dkform one">${area('hunter', 'post', 'Found one? Paste it here', 4, 'Paste the post')}</div><div class="row">${btn('hunter', 'huPost', 'Write my answer', '')}</div>`)
      + sec('Owners on Facebook', row(`<b>${ans ? `${plural(ans, 'owner')} answered you` : ready ? `${plural(ready, 'owner')} with a message written` : 'Nobody lined up'}</b>`, ans ? 'Answer them first.' : ready ? 'You open the chat and press send. 10 a day at most, so your account stays safe.' : `He finds more ${nextRun('fb') || 'every weekday afternoon'}.`, '<a class="btn" href="#groups">Open</a>'));
  },
  facts() { return `Waiting on the desk: ${FL.cards('hunter').map(c => `${c.title || c.who} (${c.trade}, ${c.town}): ${cut(c.said, 160)}`).join(' | ') || 'nothing'}. Facebook: ${JSON.stringify(K.groups.numbers()).slice(0, 900)}`; }
});

const mailSays = () => K.mailer.on() ? K.mailer.status() : 'Off until the mailbox is ready.';
agent('blake', {
  skill: `- Email is for people we've never met. Texts are for people who said yes to one.
- No cold text blasts. The law lets people sue for $500 to $1,500 for each text they never agreed to.
- Send when they're at work, where they are. Never at night, on Sundays or on holidays.
- A text is under 40 words, says who it is, and asks one thing.
- "Stop" means stop, right away and for good.
- A small list that answers beats a big one that marks you as spam.`,
  tips: ['Write a text for somebody who said "text me"', 'How do I get more people to say yes to a text?'], can: 'the buttons in your workspace do that.',
  state() {
    const u = K.texts.onUs().length, f = K.texts.fresh().length, t = mailSays();
    if (/^Sending/.test(t)) return { s: 'work', t };
    if (u) return { s: 'need', t: `${plural(u, 'person', 'people')} texted back.` };
    if (f) return { s: 'need', t: `${plural(f, 'text')} written. You press send.` };
    if (K.mailer.on() && S.mailer?.pause) return { s: 'need', t };
    return { s: 'idle', t: K.mailer.on() ? t : 'Waiting for Milo\'s mailbox. No texts to send.' };
  },
  extra: () => K.mailer.on() && S.mailer?.pause ? [{ tone: 'bad', text: `the email blast stopped. ${S.mailer.pause.why}` }] : [],
  body() {
    const x = K.reach.todo();
    return `<div class="rccols dkone">${K.texts.box()}</div><div class="rccols dkone">${K.mailer.card({ todo: x.todo ? row('<b>Finish the mailbox</b>', `Milo has the steps. ${boxNext() ? `Next: ${boxNext().t}.` : ''}`, '<a class="btn" href="#milo">Go to Milo</a>') : '', find: '' })}</div>`
      + sec('Why not blast texts at everybody?', `<p>People can sue for <a href="https://simpletexting.com/sms-compliance/violations-fines-penalties/" target="_blank" rel="noopener">$500 to $1,500 for every text</a> they never agreed to. 500 cold texts could cost more than the agency makes in years. So get the yes first: on a call, ask "can I text you two times?"</p>`);
  },
  facts() { return `Email: ${JSON.stringify(K.mailer.numbers())}. Texts: ${JSON.stringify(K.texts.numbers()).slice(0, 900)}`; }
});

const HOWTO = { text: 'By text', fb: 'On Facebook', call: 'Call' };
function dueNow() {
  const rank = l => /^(Replied|Booking call)$/.test(l.status) ? 0 : l.status === 'Call back' ? 1 : 2;
  return K.jv.dueLeads().map(l => ({ l, how: K.texts.due(l) ? 'text' : K.groups.due(l) ? 'fb' : 'call' })).sort((a, b) => rank(a.l) - rank(b.l) || String(a.l.next).localeCompare(String(b.l.next)));
}
const soonest = () => K.leads().filter(l => l.next > today() && !['won', 'lost'].includes(K.groupOf(l.status).key)).map(l => l.next).sort()[0];
agent('faye', {
  skill: `- One missed call means nothing. Keep going, politely, until they answer or say stop.
- Change the way before you change the words: a call, then a text or a message, then an email.
- Every follow-up brings one new thing: an idea for their ad, a time, an answer to something they said.
- Use what they said last time. "You said spring is your busy season" beats "just following up".
- Somebody who asked for a call back gets it at the time they asked for.
- After four tries, leave them alone for a month.`,
  tips: ['Write a voicemail for somebody I\'ve called twice', 'They said "call me next month". What do I say?'], can: 'the list in your workspace opens each person.',
  state() { const a = dueNow(), n = soonest(); return a.length ? { s: 'need', t: `${plural(a.length, 'person', 'people')} due. First: ${a[0].l.name}.` } : { s: 'idle', t: n ? `Nobody is due today. Next: ${n === K.addDays(1) ? 'tomorrow' : fmtDate(n)}.` : 'Nobody to chase right now.' }; },
  body() {
    const a = dueNow(), n = F.out.fayeAll ? a.length : 8;
    const one = ({ l, how }) => {
      const h = (l.log || []).at(-1) || (l.log || [])[0], x = (l.log || []).slice().sort((p, q) => q.at - p.at)[0] || h, say = how === 'call' ? K.out.say(l) : null, k = LIB.zoneOf(l);
      return row(open(l), [l.status, x && `${clip(x.text, 70)}, ${FL.dayWord(dayOf(x.at))}`, how === 'call' && l.phone, how === 'call' && k && `${LIB.fmtMin(LIB.zoneClock(k).min)} there`].filter(Boolean).join(' · '), how === 'call' ? `<button data-act="openLead" data-id="${esc(l.id)}">Call</button>` : `<a class="btn" href="#${how === 'fb' ? 'groups' : 'texts'}">${HOWTO[how]}</a>`,
        say ? `<details class="plain"><summary>What to say</summary><p>${esc(say.opener)}</p>${small('If it goes to voicemail:')}<p>${esc(say.voicemail)}</p></details>` : '');
    };
    return sec(a.length ? `${plural(a.length, 'person', 'people')} due` : 'Nobody is due today', a.length ? `${a.slice(0, n).map(one).join('')}${a.length > n ? `<button data-act="faAll">Show all ${a.length}</button>` : ''}` : '<p>Everybody you talked to is waiting for their day. New people come from Hunter and from your calls.</p>', a.some(x => x.how === 'call') ? '<a class="btn sm" href="#outbound">Call them one by one</a>' : '');
  },
  facts() { return `Due now: ${dueNow().slice(0, 14).map(({ l, how }) => `${l.name} (${l.trade}, ${town(l)}, ${l.status}, ${how}, ${plural(LIB.tries(l), 'try', 'tries')}${l.notes ? `, notes: ${tail(l.notes, 160)}` : ''})`).join(' | ') || 'nobody'}`; }
});

/* ======================================================================
   CLIENT ADS
   ====================================================================== */
const cashOf = (c, n) => K.ads.cash(n, c.ads?.cur), target = c => num(K.launch?.payback(c)?.each) || num(FL.doc('ada').goal) || 0, most = () => num(FL.doc('ada').max) || 50;
/* what she would change, worked out from the last check and nothing else */
function proposals() {
  const out = [], no = FL.doc('ada').no || {};
  for (const c of K.ads.clients()) {
    const a = c.ads, t = target(c); if (!c.ad || !t || !a?.at || Date.now() - a.at > 2 * DAY) continue;
    for (const k of a.camps || []) {
      if (!k.on || k.over || !k.r) continue;
      const got = (k.r.leads || 0) + (k.r.calls || 0), each = got ? k.r.spend / got : 0; let p = null;
      if (!got && k.r.spend >= 2 * t) p = { kind: 'pause', why: `${cashOf(c, k.r.spend)} spent in 14 days and nobody reached out. One lead may cost ${cashOf(c, t)}, so it had its chance.` };
      else if (got >= 2 && each > 1.5 * t) p = { kind: 'new', why: `Each lead costs ${cashOf(c, each)} and may cost ${cashOf(c, t)}. Run a new ad next to it, with another first line and photo, then turn the worse one off.` };
      else if (got >= 3 && each <= 0.7 * t && k.own && k.day) { const day = Math.min(most(), Math.max(k.day + 1, Math.round(k.day * 1.2))); if (day > k.day) p = { kind: 'budget', day, why: `${plural(got, 'lead')} in 14 days at ${cashOf(c, each)} each, well under ${cashOf(c, t)}. Raise it a fifth at a time, so it keeps working.` }; }
      const key = p && `${c.id}:${k.id}:${p.kind}`; if (!p || no[key] > K.addDays(-7)) continue;
      const plan = p.kind === 'new' ? null : K.ads.plan(c.id, p.kind, k.id, p.day); if (plan?.err) continue;
      out.push({ ...p, key, c, k, plan, title: p.kind === 'new' ? `Make a new ad for ${c.name}` : `${c.name}: ${plan.title.replace(/\?$/, '')}`, yes: p.kind === 'new' ? 'Have Cleo write it' : plan.yes });
    }
  }
  return out;
}
agent('ada', {
  skill: `- Judge an ad on what a lead costs and on the jobs that came from it. Never on likes or clicks.
- Give a new ad about a week before you judge it. Changing it every day starts it over.
- If it has spent twice what a lead may cost and nobody came, turn it off.
- When one works, raise the budget about a fifth at a time.
- When the same people keep seeing it, it needs a new picture, not more money.
- A new campaign starts small and simple: one group of people, 2 or 3 ads, every hour of the day. A small budget can't teach Facebook more than that.
- Everything goes into Meta switched off. It goes on after the owner said yes in writing and a test call went through.
- Leads have to be called back within minutes. Slow callbacks make a good ad look bad.
- The budget is the client's money. Never raise it without a yes.`,
  tips: ['How are my clients\' ads doing?', 'What should I test next?', 'What photos should I ask for?'], can: 'the box in your workspace fills in a client\'s campaign, and the cards there change the ads, once the user presses them.',
  asks: w => K.camp.asks(w),
  extra: () => { const n = proposals().length; return n ? [{ text: `wants to change ${plural(n, 'ad')}. Read why, then say yes or no.`, label: 'Look' }] : []; },
  state() {
    const p = proposals(), al = K.ads.alerts(), a = K.ads.clients(), at = Math.max(0, ...a.map(c => num(c.ads?.at) || 0));
    if (p.length) return { s: 'need', t: `${plural(p.length, 'change')} for you to approve.` };
    if (al.length) return { s: 'need', t: cut(al[0].text.split(/[.,;] /)[0], 90).replace(/\.?$/, '.') };
    return { s: 'idle', t: !a.length ? 'No clients with ads yet.' : at ? `Checked ${Date.now() - at < 90 * MIN ? `${Math.max(1, Math.round((Date.now() - at) / MIN))} minutes ago` : FL.dayWord(dayOf(at))}. Nothing to change.` : 'Ready.' };
  },
  body() {
    const p = proposals(), a = K.ads.clients();
    const one = c => { const x = c.ads || {}, r = x.res?.d7, got = r ? r.leads + r.calls : 0; return row(openC(c), [K.ads.line(c).replace('Ads: ', '').replace(/^./, s => s.toUpperCase()), r && `last 7 days: ${cashOf(c, r.spend)} spent, ${plural(got, 'lead')}${got ? `, ${cashOf(c, r.spend / got)} each` : ''}`, target(c) && `a lead may cost ${cashOf(c, target(c))}`, K.ads.waits(c) && K.ads.day(c) && `ads planned for ${K.ads.day(c)}`].filter(Boolean).join(' · '), `<button data-act="adaNew" data-id="${esc(c.id)}">New ads</button>`); };
    return K.camp.desk() + (p.length ? sec('What she would change', `<div class="cards">${p.map(x => `<article class="dkcard"><b>${esc(x.title)}</b><p>${esc(x.why)}</p>${x.plan ? small(esc(x.plan.text)) : ''}<div class="row"><button class="go" data-act="adaYes" data-id="${esc(x.key)}" ${F.run.ada || F.run.cleo ? 'disabled' : ''}>${esc(x.yes)}</button><button data-act="adaNo" data-id="${esc(x.key)}">Leave it</button></div></article>`).join('')}</div>`) : '')
      + sec('Clients', a.length ? a.map(one).join('') : '<p>No clients yet. The first one shows up here the day they start their free trial.</p>', a.some(c => c.ad) ? '<button class="sm" data-act="adAll">Check all now</button>' : '')
      + sec('How far she may go', `<div class="dkform"><label>A lead may cost ($)<input type="number" min="1" max="500" data-ada="goal" id="ada_goal" value="${esc(FL.doc('ada').goal ?? '')}" placeholder="40"></label><label>Most a day for one client ($)<input type="number" min="5" max="500" data-ada="max" id="ada_max" value="${esc(FL.doc('ada').max ?? '')}" placeholder="50"></label></div>${small('She suggests changes from these two numbers, and no campaign she fills in goes over the second one. When a client told you what a customer is worth, she uses that instead of the first. Without a number she only watches.')}`);
  },
  facts() { return `Filled in and waiting for a yes: ${K.camp.facts()}. A lead may cost: ${num(FL.doc('ada').goal) ? '$' + FL.doc('ada').goal : 'not set'}. Clients: ${K.ads.clients().map(c => `${c.name} (${c.status}, ${c.trade || ''}): ${JSON.stringify(K.ads.brief(c))}${K.launch?.facts(c) || ''}`).join(' | ').slice(0, 5000) || 'none'}. Changes she suggests: ${proposals().map(x => `${x.title}: ${x.why}`).join(' | ') || 'none'}`; }
});

const kept = () => Object.values(S.desk).filter(c => c.a === 'cleo' && c.kind === 'ads').sort((a, b) => b.at - a.at);
/* two ads and a clip to film, for a client. For a lead it's the whole plan to show in the meeting (K.adPlan) */
async function adsFor(c, idea) {
  const before = kept().filter(x => x.clientId === c.id).slice(0, 3).flatMap(x => x.ads.map(a => a.headline));
  const r = await K.askJSON(`${FL.brain('cleo')}

Make two Facebook and Instagram ads and one short clip to film for ${c.name}, a ${c.trade || 'local business'}${c.town ? ` in ${c.town}` : ''}. ${idea ? `What to push: ${idea}.` : LIB.isEstate(c) ? 'Pick what people in this town want most from an agent at this time of year.' : 'Pick the job people in this trade call about most at this time of year.'}${K.launch?.facts(c) || ''}${c.notes ? `\nNotes about them: ${cut(c.notes, 600)}` : ''}
Rules for the words:
${K.adRules(c)}
- The two ads start from different ideas: one from a problem the customer has, the other from proof of good work.
- "button" is ${LIB.isEstate(c) ? '"Learn more" or "Call now"' : '"Call now" or "Get quote"'}. "photo" is one picture the owner can take with a phone this week.
- "film" is a clip of 15 to 25 seconds the owner can film on a phone. "hook": the words on screen in the first two seconds, under 8 words. "shots": 3 to 5 things to film, in order. "say": what they say, under 50 words.
${before.length ? `- Not these headlines again: ${JSON.stringify(before)}\n` : ''}Return JSON only: {"ads":[{"headline":"","text":"","button":"Call now","photo":""},{"headline":"","text":"","button":"Call now","photo":""}],"film":{"hook":"","shots":[""],"say":""}}`, false, NEW);
  const ads = (Array.isArray(r?.ads) ? r.ads : []).filter(a => cut(a?.text)).slice(0, 2).map(a => ({ headline: cut(a.headline, 60), text: para(a.text, 400), button: /quote/i.test(a.button) ? 'Get quote' : /learn/i.test(a.button) ? 'Learn more' : 'Call now', photo: cut(a.photo, 160) })); if (!ads.length) throw new Error('That came back empty. Try again.');
  const film = { hook: cut(r.film?.hook, 80), shots: (Array.isArray(r.film?.shots) ? r.film.shots : []).map(x => cut(x, 140)).filter(Boolean).slice(0, 5), say: para(r.film?.say, 400) };
  FL.addCard('cleo', 'ads', { status: 'kept', clientId: c.id, title: c.name, ads, film });
  return `Made two ads for ${c.name}`;
}
async function planFor(l) {
  const d = await K.adPlan({ name: l.name, town: town(l), trade: l.trade, phone: l.phone, website: l.website, fb: l.fb, wants: FL.orders('cleo') });
  await K.logLead(l.id, 'Built an ad plan', { audit: d });
  return `Made two ads for ${l.name}`;
}
/* everybody who said yes to a meeting, with a time or without one */
const meetings = () => Object.values(S.leadDocs).filter(l => !l.gone && l.status === 'Booking call' && (K.callTime(l) > Date.now() - 36e5 || !l.nextAt)).sort((a, b) => (K.callTime(a) || 9e15) - (K.callTime(b) || 9e15));
const noAds = () => meetings().filter(l => !K.planOf(l)), noTime = () => meetings().filter(l => !l.nextAt && (!l.next || l.next <= today())), list3 = a => a.length > 3 ? `${a.slice(0, 2).join(', ')} and ${a.length - 2} more` : a.join(', ').replace(/, ([^,]*)$/, ' and $1');
agent('cleo', {
  skill: `- The first line has to stop the right person: name the problem, the job or the town.
- One ad, one thing to do: call, or leave a name and number.
- Real photos of real work, taken with a phone, beat stock photos.
- Show proof they really have: a before and after, what reviews say, how long they've been at it.
- Say what it is and where. "Roof leaks in Dayton" beats "quality roofing services".
- Give a true reason to act now: a season, a slow week, a free check. Never an invented deadline.
- Two ads differ in the idea, not in a few words. Otherwise you learn nothing.`,
  tips: ['Give me five first lines for an ad', 'What photo works best?'], can: 'the button in your workspace makes the ads.',
  state() { const n = noAds(), k = kept()[0]; return n.length ? { s: 'idle', t: `Next: two ads for ${n[0].name}.` } : { s: 'idle', t: k ? `Last made: two ads for ${k.title}.` : 'Tell her who needs an ad.' }; },
  body() {
    const n = noAds(), a = kept().slice(0, 3), plans = Object.values(S.leadDocs).filter(l => !l.gone && K.planOf(l) && meetings().includes(l)).slice(0, 4), c1 = K.clientsNow()[0];
    const one = c => `<article class="dkcard"><div class="spread"><b>${esc(c.title)}</b><span class="small mute">${esc(FL.dayWord(dayOf(c.at)))}</span></div><div class="dkpair">${c.ads.map((x, i) => `<div>${K.adMock({ page: c.title, ...x })}<div class="row"><button data-act="clUse" data-id="${esc(c.id)}" data-i="${i}" ${S.clients[c.clientId] ? '' : 'disabled'}>Use this one</button><button class="ghost" data-act="flCopy" data-v="${esc(`${x.headline}\n\n${x.text}`)}">Copy</button></div></div>`).join('')}</div>
      ${c.film?.hook ? `<details class="plain"><summary>The clip to film: “${esc(c.film.hook)}”</summary><ol>${c.film.shots.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${c.film.say ? `<p>They say: “${esc(c.film.say)}”</p>` : ''}${small('Film it on a phone, held upright. Then give it to <a href="#eddie">Eddie</a>.')}</details>` : ''}</article>`;
    return sec('Make two ads', `<div class="dkform">${field('cleo', 'who', 'For which business', c1 ? label(c1) : '', 'list="dknames" placeholder="Start typing a name"')}${field('cleo', 'idea', 'What to push (you can leave this empty)', '', `placeholder="${K.estate() ? 'Selling your home this spring?' : 'Spring cleanups, booking now'}"`)}</div>${names()}<div class="row">${btn('cleo', 'clGo', 'Make them')}</div>`)
      + (n.length || plans.length ? sec('For your meetings', n.map(l => row(open(l), 'No ads made yet. She does this by herself while the page is open.', btn('cleo', 'clPlan', 'Make them now', '', `data-id="${esc(l.id)}"`, !K.cap.web))).join('') + plans.map(l => row(open(l), 'Two ads and a plan, ready to show.', `<button data-act="auditFor" data-id="${esc(l.id)}">Open</button>`)).join('')) : '')
      + (a.length ? sec('Made lately', `<div class="cards">${a.map(one).join('')}</div>`) : '');
  },
  facts() { return `Clients: ${K.clientsNow().map(c => `${c.name}, ${c.trade || ''}, ${c.town || ''}${K.launch?.facts(c) || ''}`).join(' | ').slice(0, 3000) || 'none'}. Made lately: ${kept().slice(0, 3).map(c => `${c.title}: ${c.ads.map(a => `"${a.headline}" ${a.text}`).join(' / ')}`).join(' | ') || 'nothing'}`; }
});

/* ======================================================================
   ANSWERS A PERSON SIGNS OFF ON (Brooke's leads, Sunny's clients)
   ====================================================================== */
const keyOf = t => 'm' + K.hash(`${t.id}:${t.date}`);
const mailFrom = kind => S.inbox.threads.filter(t => t.theirs && t.who?.kind === kind && emailOk(t.from) && !K.suppressed(t.from) && Date.now() - new Date(t.date) < 14 * DAY && !S.desk[keyOf(t)]);
async function answerMail(a, t) {
  const th = await K.tool('Gmail', 'get_thread', { threadId: t.id, messageFormat: 'PLAIN_TEXT' }), end = (th.messages || []).at(-1); if (!end?.id) throw new Error('That conversation couldn\'t be read.');
  const r = await K.answerFor(th, t.who, `How ${FL.by(a).name} goes about it:\n${FL.by(a).skill}\n${FL.orders(a) ? `How ${S.me} wants it done:\n${FL.orders(a)}\n` : ''}`), cat = cut(r?.category, 20), base = { how: 'email', title: t.who.name, [t.who.kind === 'client' ? 'clientId' : 'leadId']: t.who.id, thread: t.id };
  if (cat === 'unsubscribe') await K.addSuppress(t.from, 'Replied stop');
  if (/out_of_office|unsubscribe/.test(cat) || !para(r?.reply)) { FL.addCard(a, 'reply', { ...base, status: 'skip', cat }, keyOf(t)); return cat === 'unsubscribe' ? `${t.who.name} asked to stop, so they're off the list` : `Read ${t.who.name}'s email. It needs no answer`; }
  FL.addCard(a, 'reply', { ...base, to: t.from, subject: /^re:/i.test(t.subject || '') ? cut(t.subject, 160) : `Re: ${cut(t.subject, 150) || 'your email'}`, said: para(end.plaintextBody || end.snippet, 900).split(/\n(?:On .+wrote:|>)/)[0].trim(), sum: cut(r.summary, 240), cat, body: para(r.reply), replyTo: end.id }, keyOf(t));
  return `Wrote an answer to ${t.who.name}`;
}
/* words that came in somewhere this page can't read: a text, Messenger, a call */
const answerPaste = (a, w, name, said, via) => FL.start(a, 'Writing your answer', async () => {
  const c = w?.kind === 'client' ? w.x : null, l = w?.kind === 'lead' ? w.x : null, mail = via === 'Email', offer = !c && K.reach.offer(l || {});
  const r = await K.askJSON(`${FL.brain(a)}

${name || 'Somebody'}, ${c ? `a client (${c.trade || ''}, ${c.town || ''}, ${c.status})` : `an owner ${S.me} is talking to${l ? ` (${l.trade || ''}, ${town(l)})` : ''}`}, sent this by ${via === 'Email' ? 'email' : via === 'Text' ? 'text' : via === 'Facebook' ? 'Facebook message' : 'phone'}:
"""${said.slice(0, 4000)}"""
${c ? `What's true about them: ${JSON.stringify(K.ads.brief(c))}. ${c.trialEnds ? `Free trial ends ${c.trialEnds}. ` : ''}Open requests: ${tickets(c.id).map(t => t.title).join('; ') || 'none'}.` : l ? `What we know: ${cut(saidOf(l), 400)}. History: ${(l.log || []).slice(-5).map(x => x.text).join('; ')}` : ''}
Write ${S.me}'s answer. ${mail ? 'Plain text, under 110 words, starting with "Hi" and their first name.' : 'Under 45 words, like a text from a person, with no sign-off.'} ${offer ? `If they're open to talking, offer ${offer}.` : ''}
Return JSON only: {"reply":"","summary":"what they want, one short sentence","flag":"one short sentence if ${S.me} has to decide something before this goes out, like money, a refund or ending things. Otherwise empty"}`, false, NEW);
  if (!para(r?.reply)) throw new Error('That came back empty. Try again.');
  FL.addCard(a, 'reply', { how: mail && emailOk(w?.x.email) ? 'email' : 'text', via, title: name || 'Somebody', ...(c ? { clientId: c.id } : l ? { leadId: l.id } : {}), to: w?.x.email || '', phone: w?.x.phone || '', subject: 'Re: your message', said: para(said, 900), sum: cut(r.summary, 240), flag: cut(r.flag, 240), body: para(r.reply) });
  FL.form(a).said = ''; return `Wrote an answer to ${name || 'a message'}`;
});
const CATS = { interested: ['Interested', 'ok'], question: ['Asked something', 'pink'], not_now: ['Not now', 'warn'], not_interested: ['Not interested', 'bad'], client_request: ['Request', 'pink'] };
KINDS.reply = c => {
  const id = esc(c.id), st = F.mail?.[c.id]?.state, who = S.clients[c.clientId] ? openC(S.clients[c.clientId]) : S.leads[c.leadId] ? open(S.leads[c.leadId]) : `<b>${esc(c.title)}</b>`, cat = CATS[c.cat], v = FL.val(c, 'body'), busy = st === 'busy';
  return `<article class="dkcard"><div class="spread"><div>${who}<p class="small mute">${esc(c.how === 'email' ? `To ${c.to}` : `${c.via === 'Facebook' ? 'On Facebook' : c.via === 'Call' ? 'For a call' : 'By text'}${c.phone && c.via !== 'Facebook' ? `, ${c.phone}` : ''}`)}</p></div>${cat ? `<span class="pill ${cat[1]}">${cat[0]}</span>` : ''}</div>
    ${c.said ? `<blockquote class="fgsaid">“${esc(clip(c.said, 420))}”</blockquote>` : ''}${c.flag ? `<p class="note warn">${esc(c.flag)}</p>` : ''}
    ${c.fresh && c.how === 'email' ? `<label>Subject<input data-fe="subject" data-id="${id}" id="ds_${id}" value="${esc(FL.val(c, 'subject'))}"></label>` : ''}<label class="sr" for="dc_${id}">The answer</label><textarea id="dc_${id}" rows="${Math.min(12, Math.max(4, Math.ceil(v.length / 60) + 2))}" data-fe="body" data-id="${id}">${esc(v)}</textarea>
    ${st === 'unknown' ? '<p class="note warn">Gmail didn\'t say if it went out. Look in your Sent folder before you press again.</p>' : ''}
    <div class="row">${c.how === 'email' ? `<button class="go" data-act="dkSend" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? spin('Sending…') : 'Send it'}</button><button data-act="dkDraft" data-id="${id}" ${busy ? 'disabled' : ''}>Save as a draft</button>` : `<button class="go" data-act="flCopy" data-id="${id}">Copy it</button><button data-act="dkSent" data-id="${id}">I sent it</button>`}<button class="ghost" data-act="flSkip" data-id="${id}">Skip</button></div>
    ${c.leadId && c.cat !== 'not_interested' && S.leads[c.leadId] ? `<details class="plain"><summary>They said yes to a time? Book it</summary>${K.reach.bookBox(S.leads[c.leadId], c.how === 'email' ? 'email' : c.via === 'Facebook' ? 'group' : 'text')}</details>` : ''}</article>`;
};
async function sendCard(id, asDraft) {
  const c = S.desk[id], body = c && FL.val(c, 'body').trim(); if (!c || c.status !== 'wait' || !body) return;
  const x = (F.mail = F.mail || {})[id] = { id, type: 'email', to: c.to, subject: FL.val(c, 'subject') || 'Re: your message', body, leadId: c.leadId || '', clientId: c.clientId || '', replyTo: c.replyTo || '', state: 'waiting' };
  await K.jv.mailOut(x, asDraft, K.refresh);
  if (!/^(sent|drafted)$/.test(x.state)) return;
  await finish(c, body, asDraft ? 'Saved a draft of your answer to' : 'Sent your answer to');
}
async function finish(c, body, did) {
  if (c.ticket && S.tickets[c.ticket]) K.saveDoc('tickets', c.ticket, { status: 'Done', reply: body, updatedAt: Date.now() });
  else if (c.clientId && c.how !== 'email') K.saveDoc('tickets', 't' + K.rid(), { clientId: c.clientId, title: `${c.via || 'Text'}: ${cut(c.sum || c.said || 'an update', 80)}`, detail: c.said || '', channel: c.via === 'Facebook' ? 'Text' : c.via || 'Text', status: 'Done', reply: body, by: S.me }, true);
  if (c.leadId && c.how !== 'email') K.logLead(c.leadId, `Answered ${c.via === 'Facebook' ? 'on Facebook' : 'by text'}`);
  await FL.shut(c.id, 'done', { body }); FL.log(c.a, `${did} ${c.title}`);
}
/* answered from Gmail itself? Then the card here has done its job */
K.replies.push(threads => { for (const t of threads) if (!t.theirs) for (const c of Object.values(S.desk)) if (c.status === 'wait' && c.thread === t.id) FL.shut(c.id); });

/* ======================================================================
   SALES
   ====================================================================== */
const VIA = [['Facebook', 'Facebook'], ['Text', 'Text'], ['Email', 'Email'], ['Call', 'On a call']], whenIs = l => K.out.spoken(l.next, l.nextAt);
agent('brooke', {
  skill: `- Offer two exact times. "Whenever works" gets no answer.
- Answer their question in one sentence first, then the times.
- Always in their time zone.
- Ask for the best number to reach them.
- The day before, confirm it with one line on what they'll get to see.
- If they say not now, ask when, and put that day on the list.
- If they say stop, say thanks and stop.`,
  extra: () => { const a = noTime(); return a.length ? [{ now: 1, text: `${list3(a.map(l => l.name))} said yes to a meeting. Call ${a.length === 1 ? 'them' : a.length === 2 ? 'both' : 'them all'} today and set a time.` }] : []; },
  tips: ['Write a reminder for tomorrow\'s meeting', 'They keep dodging a time. What do I say?'], can: 'the buttons in your workspace do that.', asks: w => `${plural(w.length, 'answer')} ready. Read ${w.length === 1 ? 'it' : 'them'} and press send.`,
  state() {
    const r = K.jv.replied(), m = meetings(), set = m.filter(l => l.nextAt), none = m.filter(l => !l.nextAt);
    if (r.length) return { s: 'need', t: `${plural(r.length, 'lead')} waiting for an answer.` };
    if (set[0]) return { s: 'idle', t: `Next meeting: ${set[0].name}, ${whenIs(set[0])}.` };
    const now = noTime(), more = a => a.length === 1 ? `${a[0].name} said yes` : `${a.length} said yes`;
    return now.length ? { s: 'need', t: `${more(now)}, but no time is set.` } : none.length ? { s: 'idle', t: `${more(none)}. Back on your list ${FL.dayWord(none.map(l => l.next).sort()[0])}.` } : { s: 'idle', t: 'No meetings yet. She answers the first lead who writes back.' };
  },
  body() {
    const m = meetings(), r = K.jv.replied().filter(l => !FL.cards('brooke').some(c => c.leadId === l.id)), t = K.reach.openTimes(4);
    const one = l => row(open(l), l.nextAt ? `${whenIs(l)}${l.phone ? `, ${l.phone}` : ''}. ${K.planOf(l) ? 'Their two ads are ready.' : 'Cleo still has to make their ads.'}` : `Said yes to a meeting, and no time is set.${l.phone ? ` ${l.phone}` : ''}`, `<button data-act="brSet" data-id="${esc(l.id)}">${l.nextAt ? 'Change it' : 'Set a time'}</button>`, F.out.brooke === l.id ? K.reach.bookBox(l.nextAt ? { ...l, status: 'Replied' } : l, 'call') : '');
    return (r.length ? sec('Waiting for an answer', r.slice(0, 6).map(l => row(open(l), `${l.status}. ${clip((l.log || []).slice().sort((a, b) => b.at - a.at)[0]?.text, 90)}`, `<button data-act="openLead" data-id="${esc(l.id)}">Open</button>`)).join(''), '<a class="btn sm" href="#inbox">Check Gmail</a>') : '')
      + sec('Meetings', m.length ? m.map(one).join('') : '<p>None booked. The fastest way to one is a call to somebody who already picked up once.</p>')
      + sec('They wrote you somewhere else?', `<div class="dkform">${field('brooke', 'who', 'Who', '', 'list="dknames" placeholder="A name or a business"')}${pick('brooke', 'via', 'Where', VIA)}</div>${names()}<div class="dkform one">${area('brooke', 'said', 'What they wrote', 3, 'Paste it here')}</div><div class="row">${btn('brooke', 'brGo', 'Write my answer')}</div>`)
      + (t.length ? sec('Times she offers', `<p>${t.map(x => esc(`${new Date(x.day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} at ${K.jv.clock12(x.t)}`)).join('<br>')}</p>${small(K.g?.on() ? 'All open on your Google Calendar.' : 'Connect your Google Calendar in Settings, so she doesn\'t offer a time you\'re busy.')}`) : '');
  },
  facts() { return `Meetings: ${meetings().map(l => `${l.name} (${l.trade}, ${town(l)}): ${l.nextAt ? whenIs(l) : 'no time set'}${l.notes ? `, notes: ${tail(l.notes, 220)}` : ''}`).join(' | ') || 'none'}. Waiting for an answer: ${K.jv.replied().map(l => l.name).join(', ') || 'nobody'}. Open times: ${K.reach.openTimes(4).map(x => `${x.day} ${x.t}`).join(', ')}`; }
});

const OWNERS = { busy: ['Friendly but busy', 'You like people but you are in the middle of work right now and only have two minutes. You will book a time if the caller is quick and gives you a clear reason.'], burned: ['Burned by ads before', 'You paid somebody $900 for Facebook ads last year and nobody who called was serious. You think it is all a scam. You soften only if the caller asks what happened and doesn\'t get defensive.'], price: ['Only asks about price', 'You want the price in the first ten seconds, and it is too much whatever it is. You come around if the caller gets you talking about what one new customer is worth to you.'], word: ['Lives on word of mouth', 'You have been in business 20 years, all referrals, and you are proud of it. You admit winters are slow only if you are asked about it.'] };
const G = () => F.out.cole = F.out.cole || { who: '', msgs: [], note: '' };
const play = async text => {
  const g = G(); if (!g.who || F.asking) return; if (text) g.msgs.push({ r: 'me', t: text.slice(0, 600) }); F.asking = 'practice'; paintPlay();
  const pushy = OWNERS[g.who], how = `You are playing ${LIB.isEstate(g) ? 'a real estate agent who leads a small team. A customer to you is somebody who buys or sells a home with you' : `the owner of a small ${g.trade || 'roofing'} business`}. Somebody is cold calling you to sell Facebook and Instagram ads. ${pushy[1]}
Stay in character the whole time. Talk like a real person on the phone: one to three short sentences, no stage directions, no lists. Don't help the caller, don't coach, and don't agree to anything they haven't earned. If they do well, warm up a little. If they agree on an exact day and time with you, say goodbye.${text ? '' : '\nYou just picked up the phone. Say only what you say when you answer.'}`;
  try { g.msgs.push({ r: 'ai', t: para(await K.askText([{ role: 'user', content: how }, ...g.msgs.slice(-16).map(m => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t }))]), 800) || '…' }); } catch (e) { g.msgs.push({ r: 'ai', t: `(${e.message})` }); }
  F.asking = ''; paintPlay();
};
async function grade() {
  const g = G(); if (F.asking || g.msgs.filter(m => m.r === 'me').length < 2) { toast('Talk with them a little longer first.'); return; }
  F.asking = 'practice'; paintPlay();
  try { g.note = para(await K.askText(`${FL.brain('cole')}

${S.me} just practiced a cold call. The owner was played by AI: ${OWNERS[g.who][0].toLowerCase()}.
${g.msgs.map(m => `${m.r === 'me' ? S.me.toUpperCase() : 'OWNER'}: ${m.t}`).join('\n')}

Tell ${S.me} how it went. Three short bullets starting with "- ": the best thing they did, with their words; the moment it slipped, with their words; and the exact sentence to say there next time. Then one line: would this owner have booked, yes or no, and why. Don't flatter.`), 1600); FL.log('cole', `Practiced a call with ${S.me}`); } catch (e) { toast(e.message, true); }
  F.asking = ''; paintPlay();
}
const playHtml = () => { const g = G(), busy = F.asking === 'practice'; return `${g.msgs.map(m => `<div class="msg ${m.r === 'me' ? 'me' : 'ai'}"><div class="txt">${esc(m.t)}</div></div>`).join('')}${busy ? '<div class="msg ai"><div class="think"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span></div></div>' : ''}${g.note ? `<div class="note">${K.jv.fmt(g.note)}</div>` : ''}`; };
function paintPlay() { const el = $('#clplay'); if (!el) return; el.innerHTML = playHtml(); el.scrollTop = el.scrollHeight; }
const briefOf = l => {
  const d = K.planOf(l), li = (a, n) => (Array.isArray(a) ? a : []).slice(0, n).map(x => `<li>${esc(x)}</li>`).join(''), say = K.out.say(l);
  return `<article class="dkcard"><div class="spread"><div>${open(l)}<p class="small mute">${esc([l.askFor && `Ask for ${l.askFor}`, l.trade, town(l), l.phone].filter(Boolean).join(' · '))}</p></div><span class="pill ${l.nextAt ? 'pink' : 'warn'}">${esc(l.nextAt ? whenIs(l) : 'No time set')}</span></div>
    ${saidOf(l) ? `<p>${esc(clip(saidOf(l), 420))}</p>` : ''}${l.notes ? `<p class="small">Your notes: ${esc(tail(l.notes, 700))}</p>` : ''}<p><b>Open with:</b> ${esc(say.opener)}</p>
    ${d ? `<details class="plain"><summary>What to say and ask</summary><b class="small">Say</b><ul>${li(d.talking_points, 4)}</ul><b class="small">Ask</b><ul>${li(d.questions_to_ask, 4)}</ul></details><details class="plain"><summary>If they push back</summary>${(d.objections || []).slice(0, 5).map(o => `<p><b>“${esc(o.they_say)}”</b><br>${esc(o.you_say)}</p>`).join('')}</details><div class="row"><button data-act="auditFor" data-id="${esc(l.id)}">Show their two ads</button></div>` : small('The rest of the brief comes with their two ads. Cleo makes those before the call.')}</article>`;
};
agent('cole', {
  skill: `- Talk less than they do. Ask, then wait.
- Find out what one good job, or one closing, is worth to them before you say a price.
- Say the price once, plainly, and stop talking.
- An objection is a question. Agree with the part that's true, then ask what's behind it.
- Show the two ads early. People buy what they can see.
- Always end with the next step and a time for it.
- Never promise leads or results. Promise what's true: they see every dollar and every lead, and they can stop any time.
- If it isn't right for them, say so. They'll send you somebody it is right for.
- When it's about something an owner said, give the exact words to say back, then one line on why.`,
  extra: () => { const l = meetings().find(x => x.nextAt && K.callTime(x) - Date.now() < DAY); return l ? [{ text: `Your call with ${l.name} is ${whenIs(l)}. Read the brief first.` }] : []; },
  ph: 'What did they say?', tips: ['"We tried ads and they didn\'t work"', '"Just send me an email"', '"I need to talk to my wife"'], can: 'you only talk and prepare.',
  state() {
    const m = meetings(), n = m.find(l => l.nextAt), none = m.filter(l => !l.nextAt);
    if (n && K.callTime(n) - Date.now() < DAY) return { s: 'need', t: `${n.name} ${whenIs(n)}. Read the brief first.` };
    return { s: 'idle', t: n ? `Brief ready for ${n.name}, ${whenIs(n)}.` : none.length ? `Brief ready for ${none[0].name}${none.length > 1 ? ` and ${none.length - 1} more` : ''}.` : 'Practice a call on him before the next real one.' };
  },
  body() { const m = meetings(); return m.length ? sec('Your next talks', `<div class="cards">${m.slice(0, 3).map(briefOf).join('')}</div>`) : ''; },
  talk() {
    const g = G(), a = FL.by('cole');
    return FL.askBox(a) + sec('Practice on him', g.who ? `<p>He's playing an owner: ${esc(OWNERS[g.who][0].toLowerCase())}. Talk like it's a real call.</p><div class="chat dkchat" id="clplay" aria-live="polite">${playHtml()}</div>
      <form class="askbox" id="clform"><label class="sr" for="clin">What you say</label><textarea id="clin" rows="1" placeholder="What you say…"></textarea><button type="submit" class="send" aria-label="Say it"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form><div class="row"><button data-act="clGrade">How did I do?</button><button class="ghost" data-act="clStop">Start over</button></div>`
      : `<p>He plays the owner and doesn't go easy on you. Then he tells you where it slipped.</p><div class="row">${Object.entries(OWNERS).map(([k, x]) => `<button data-act="clPlay" data-v="${k}" ${K.cap.sample ? '' : 'disabled'}>${x[0]}</button>`).join('')}</div>`)
      + sec('What they always say', K.pushback().map(([q, t]) => `<details class="plain"><summary>“${esc(q)}”</summary><p>${esc(t)}</p></details>`).join(''));
  },
  facts() { return `Next talks: ${meetings().slice(0, 4).map(l => `${l.name} (${l.askFor || 'owner unknown'}, ${l.trade}, ${town(l)}), ${l.nextAt ? whenIs(l) : 'no time set'}. ${cut(saidOf(l), 260)} ${l.notes ? `Notes: ${tail(l.notes, 400)}` : ''}`).join(' | ') || 'none'}. Answers that work: ${K.pushback().map(([q, t]) => `"${q}" -> ${t}`).join(' | ').slice(0, 3500)}`; }
});

/* ======================================================================
   FRONT OFFICE
   ====================================================================== */
const tickets = id => Object.values(S.tickets).filter(t => t.status === 'Open' && (!id || t.clientId === id)).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)), toAnswer = () => tickets().filter(t => !t.reply && S.clients[t.clientId] && !Object.values(S.desk).some(c => c.ticket === t.id));
const factsOf = c => `${c.name}, ${c.trade || ''}, ${c.town || ''}. Contact: ${c.contact || 'unknown'}. ${c.status}${c.trialEnds ? `, free trial ends ${c.trialEnds}` : K.ads.waits(c) ? `, the free trial starts the day their ads go on${K.ads.day(c) ? ` (planned for ${K.ads.day(c)})` : ''}` : ''}. Ads: ${JSON.stringify(K.ads.brief(c))}. ${K.launch?.before(c) ? `Getting ready: ${JSON.stringify(K.launch.out(c)).slice(0, 700)}. ` : ''}Lately: ${Object.values(S.tickets).filter(t => t.clientId === c.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 5).map(t => `${fmtDate(t.createdAt)} ${t.title} (${t.status})${t.reply ? `, answered: ${cut(t.reply, 120)}` : ''}`).join('; ') || 'nothing logged'}.${c.notes ? ` Notes: ${cut(c.notes, 400)}` : ''}`;
async function writeFor(c, what, o = {}) {
  const mail = emailOk(c.email) && o.via !== 'Text', r = await K.askJSON(`${FL.brain('sunny')}

What's true about this client. Use only this:
${factsOf(c)}

${what}
${mail ? 'It goes out by email: plain text, under 120 words, starting with "Hi" and the first name, signed "' + S.me + '".' : 'It goes out as a text: under 50 words, no sign-off.'}
Return JSON only: {"subject":"2 to 6 plain words","message":"","flag":"one short sentence if ${S.me} has to decide or check something before this goes out. Otherwise empty"}`, false, NEW);
  if (!para(r?.message)) throw new Error('That came back empty. Try again.');
  FL.addCard('sunny', 'reply', { how: mail ? 'email' : 'text', via: mail ? 'Email' : 'Text', fresh: 1, clientId: c.id, title: c.name, to: c.email || '', phone: c.phone || '', subject: cut(r.subject, 120) || `An update from ${S.settings.agency}`, flag: cut(r.flag, 240), body: para(r.message), sum: o.sum || 'an update', ...(o.said ? { said: o.said } : {}), ...(o.ticket ? { ticket: o.ticket } : {}) });
  return o.did || `Wrote an update for ${c.name}`;
}
const answerTicket = t => { const c = S.clients[t.clientId]; return writeFor(c, `They asked (${t.channel || 'by phone'}, ${fmtDate(t.createdAt)}): "${t.title}. ${cut(t.detail, 900)}". Write ${S.me}'s answer. Say what happens next. If it isn't decided yet when it will be done, say when they'll hear back, tomorrow at the latest.`, { said: `${t.title}${t.detail ? `. ${t.detail}` : ''}`, ticket: t.id, sum: t.title, did: `Wrote an answer to ${c.name}`, via: t.channel === 'Email' ? 'Email' : 'Text' }); };
agent('sunny', {
  skill: `- Answer the question in the first sentence.
- Say what happens next and by when. Only promise what was agreed.
- Bad news goes out early and plainly, with what we're doing about it.
- Numbers come from the report. If there's no number yet, say when there will be one.
- Nobody should have to ask twice. If something is open, bring it up before they do.
- With an upset client: own what's ours, skip the excuses, offer a call today.
- Money, refunds and ending things are never yours to decide. Flag them.`,
  tips: ['A client says the ads aren\'t working. What do I say?', 'How do I ask for a review?'], can: 'the buttons in your workspace write to a client.', asks: w => `${plural(w.length, 'answer')} ready for you to sign off on.`,
  state() { const al = K.care.alerts(), t = tickets(), n = K.ads.clients().length; if (al.length) return { s: 'need', t: cut(al[0].text.split('. ')[0], 90).replace(/\.?$/, '.') }; if (t.length) return { s: 'need', t: `${plural(t.length, 'request')} still open.` }; return { s: 'idle', t: n ? 'Every client has an answer.' : 'No clients to look after yet.' }; },
  body() {
    const t = tickets(), cs = Object.values(S.clients).filter(c => /^(Active|Trial|Paused)$/.test(c.status)), rep = K.ads.clients().filter(c => K.care.due(c));
    const heard = c => { const x = Object.values(S.tickets).filter(y => y.clientId === c.id).sort((a, b) => b.createdAt - a.createdAt)[0]; return x ? `Last contact ${FL.dayWord(dayOf(x.createdAt))}: ${clip(x.title, 60)}` : 'No contact logged yet'; };
    return (rep.length ? sec('Reports to send', rep.map(c => row(openC(c), `${K.care.range(K.care.due(c))}. Written from Facebook's own numbers.`, `<button class="go" data-act="careOpen" data-id="${esc(c.id)}">Read it</button>`)).join('')) : '')
      + (t.length ? sec('Open requests', t.map(x => row(`<b>${esc(S.clients[x.clientId]?.name || 'A client')}</b>`, `${x.title}${x.detail ? `. ${clip(x.detail, 160)}` : ''} (${fmtDate(x.createdAt)})`, `<button data-act="suDone" data-id="${esc(x.id)}">Done</button>`)).join('')) : '')
      + sec('Clients', cs.length ? cs.map(c => row(openC(c), heard(c), btn('sunny', 'suUp', 'Write an update', '', `data-id="${esc(c.id)}"`))).join('') : '<p>Clients show up here when you sign them.</p>')
      + (cs.length ? sec('A client sent you something?', `<div class="dkform">${pick('sunny', 'who', 'Who', cs.map(c => [c.id, c.name]))}${pick('sunny', 'via', 'Where', [['Text', 'Text'], ['Facebook', 'Facebook'], ['Email', 'Email'], ['Call', 'On a call']])}</div><div class="dkform one">${area('sunny', 'said', 'What they said', 3, 'Paste it, or type what they asked')}</div><div class="row">${btn('sunny', 'suGo', 'Write my answer')}</div>`) : '');
  },
  facts() { return Object.values(S.clients).map(factsOf).join('\n').slice(0, 6000) || 'No clients yet.'; }
});

const week = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return K.ymd(d); };
const ourFacts = () => { const st = S.settings, n = Object.values(S.clients).filter(c => c.status === 'Active').length; return `${st.agency} is one person, ${S.me}. ${st.offer}. It sells to ${K.sells()}. ${money(num(st.price))} a month, free for the first ${num(st.trialDays) || 7} days, the ad budget is separate and goes on the owner's own card. ${n ? `${plural(n, 'client')} paying.` : 'The agency is new and has no results to show yet. Never hint at any.'}${/^https:/.test(st.page || '') ? ` People can book a call at ${st.page}` : ''}`; };
async function posts(topic, weekly) {
  if (weekly) return once('mia', 'week', week(), () => posts(topic));
  const old = Object.values(S.desk).filter(c => c.a === 'mia').sort((a, b) => b.at - a.at).slice(0, 4).flatMap(c => c.posts.map(p => p.big));
  const r = await K.askJSON(`${FL.brain('mia')}

Write three posts for ${S.settings.agency}'s own Facebook and Instagram, and one short clip ${S.me} can film. The people who read them are ${K.sells('owners of local service businesses')}.${topic ? ` This time about: ${topic}.` : ''}
What's true: ${ourFacts()}
- One teaches one thing an owner can do today about photos, answering leads or their Facebook page.
- One shows the craft: take a dull ad line that ${K.estate() ? 'most agents' : 'businesses in one trade'} use, and show a better one next to it. Say it's an example.
- One asks owners a question they like to answer, or says what ${S.me} is doing this week to get better at this.
- "text": 35 to 80 words. The first line has to make sense alone. Written as "I".
- "big": the words on the picture, 3 to 8 words. "small": one line under it, up to 10 words, or "".
- "film": "hook" is the first thing ${S.me} says, under 10 words. "say" is the rest, under 70 words, spoken. "show" is what's in the picture.
${old.length ? `Not about these again: ${JSON.stringify(old)}\n` : ''}Return JSON only: {"posts":[{"text":"","big":"","small":""},{"text":"","big":"","small":""},{"text":"","big":"","small":""}],"film":{"hook":"","say":"","show":""}}`, false, NEW);
  const got = (Array.isArray(r?.posts) ? r.posts : []).filter(p => para(p?.text) && cut(p.big)).slice(0, 3).map(p => ({ text: para(p.text, 900), big: cut(p.big, 70), small: cut(p.small, 80) })); if (!got.length) throw new Error('That came back empty. Try again.');
  FL.addCard('mia', 'posts', { title: topic ? topic[0].toUpperCase() + topic.slice(1) : 'Three posts', posts: got, film: { hook: cut(r.film?.hook, 120), say: para(r.film?.say, 700), show: cut(r.film?.show, 240) } });
  FL.form('mia').topic = ''; return `Made ${plural(got.length, 'post')}${topic ? ` about ${topic}` : ''}`;
}
/* the picture of a post, drawn here so it costs nothing and always looks like the agency's own */
const LOOKS = [['#0b0b0d', '#ffffff', '#ff2e7e'], ['#ff2e7e', '#1a020c', '#ffffff'], ['#f6f2ee', '#121214', '#e4166a']];
function paintPost(cv, p, i) {
  const [bg, ink, hot] = LOOKS[i % 3], W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), pad = 96, face = '"Inter Tight",Inter,sans-serif';
  x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = hot;
  if (i % 3 === 0) { const g = x.createRadialGradient(930, 210, 20, 930, 210, 420); g.addColorStop(0, '#ff8db9'); g.addColorStop(.25, hot); g.addColorStop(1, 'rgba(228,22,106,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); } else if (i % 3 === 1) { x.beginPath(); x.arc(W, H, 430, 0, 7); x.fill(); } else x.fillRect(pad, pad, 150, 26);
  const wrap = (t, s, w) => { x.font = `700 ${s}px ${face}`; const out = []; let l = ''; for (const q of t.split(' ')) { const n = l ? l + ' ' + q : q; if (x.measureText(n).width > w && l) { out.push(l); l = q; } else l = n; } return [...out, l]; };
  let s = 176, l = wrap(p.big, s, W - 2 * pad); while (s > 72 && (l.length > 5 || l.length * s * 1.04 > 760 || l.some(t => x.measureText(t).width > W - 2 * pad))) l = wrap(p.big, s -= 8, W - 2 * pad);
  x.fillStyle = ink; x.textBaseline = 'alphabetic'; let y = H * .5 - l.length * s * 1.04 / 2 + s * .85; for (const t of l) { x.fillText(t, pad, y); y += s * 1.04; }
  if (p.small) { x.font = `500 46px Inter,sans-serif`; x.globalAlpha = .82; const m = wrap(p.small, 46, W - 2 * pad); x.font = '500 46px Inter,sans-serif'; m.slice(0, 2).forEach((t, k) => x.fillText(t, pad, y - s * .5 + 40 + k * 58)); x.globalAlpha = 1; }
  x.font = `700 40px ${face}`; x.fillText(S.settings.agency, pad, H - pad);
}
KINDS.posts = c => `<article class="dkcard"><b>${esc(c.title)}</b><div class="dkposts">${c.posts.map((p, i) => `<div><canvas data-mia="${esc(c.id)}" data-i="${i}" width="1080" height="1350" role="img" aria-label="Picture with the words: ${esc(p.big)}. ${esc(p.small)}"></canvas><p class="small">${esc(p.text)}</p><div class="row"><button data-act="miSave" data-id="${esc(c.id)}" data-i="${i}" ${K.cap.dl ? '' : 'disabled'}>Save picture</button><button data-act="flCopy" data-v="${esc(p.text)}">Copy words</button></div></div>`).join('')}</div>
  ${c.film?.say ? `<details class="plain"><summary>A clip to film yourself: “${esc(c.film.hook)}”</summary><p>${esc(c.film.say)}</p>${c.film.show ? small(esc(c.film.show)) : ''}</details>` : ''}<div class="row"><button class="go" data-act="miDone" data-id="${esc(c.id)}">All posted</button><button class="ghost" data-act="flSkip" data-id="${esc(c.id)}">Skip these</button></div></article>`;
agent('mia', {
  soft: true, skill: `- Talk to one kind of person. "Roofers" or "real estate agents" beats "businesses".
- Teach one small thing they can use today. People remember who helped.
- Show the craft: a weak line and a better one, and why.
- Never hint at results we don't have. New and honest beats big and fake.
- Three good posts every week beat ten in one day and then nothing.
- End with a question that's easy to answer. Answer every comment the same day.`,
  tips: ['What should my page say about me?', 'Give me an idea for a clip I can film today'], can: 'the button in your workspace makes posts. You can\'t post on Facebook yourself.', asks: w => `${plural(w.reduce((n, c) => n + c.posts.length, 0), 'post')} ready. Save the picture, copy the words, post.`,
  state() { return { s: 'idle', t: FL.doc('mia').week === week() ? 'This week\'s posts are done. More on Monday.' : 'Makes three posts for you every week.' }; },
  body() { const c = last(S.desk, x => x.a === 'mia' && x.status === 'done'); return sec('Make three more', `<div class="dkform one">${field('mia', 'topic', 'About what? (you can leave this empty)', '', 'placeholder="Why a new lead needs a call within 5 minutes"')}</div><div class="row">${btn('mia', 'miGo', 'Make three posts')}</div>`) + (c ? sec('Posted last', c.posts.map(p => row(`<b>${esc(p.big)}</b>`, clip(p.text, 140))).join('')) : ''); },
  facts() { return `${ourFacts()} Last posts: ${Object.values(S.desk).filter(c => c.a === 'mia').slice(-3).flatMap(c => c.posts.map(p => p.big)).join('; ') || 'none yet'}`; }
});

/* ======================================================================
   MONEY
   ====================================================================== */
/* Her records and everything on her desk are in deborah.js, which only the owner's copy has */
agent('deborah', {
  state() { return { s: 'idle', t: `${money(K.jv.mrr())} a month now. The goal is ${money(K.jv.goal())}.` }; },
  body: () => K.deb?.desk() || '<p>Her records aren\'t in this copy of KBP HQ.</p>', talk: () => K.deb?.ask() || ''
});

/* ---------- what they pick up by themselves, most urgent first ---------- */
AUTO.push(
  { id: 'client', a: 'sunny', pick: () => mailFrom('client').map(t => ({ id: keyOf(t), t }))[0], say: x => `Answering ${x.t.who.name}'s email`, run: x => answerMail('sunny', x.t) },
  { id: 'lead', a: 'brooke', pick: () => mailFrom('lead').map(t => ({ id: keyOf(t), t }))[0], say: x => `Answering ${x.t.who.name}`, run: x => answerMail('brooke', x.t) },
  { id: 'ticket', a: 'sunny', pick: () => toAnswer()[0], say: t => `Answering ${S.clients[t.clientId].name}`, run: answerTicket },
  { id: 'plan', a: 'cleo', pick: () => K.cap.web && noAds()[0], say: l => `Making two ads for ${l.name}`, run: planFor },
  { id: 'mail', a: 'wren', pick: () => { const a = K.reach.waiting().length < 15 ? toWrite().slice(0, 5) : []; return a.length ? { id: a.map(l => l.id).join(), a } : null; }, say: x => `Writing ${plural(x.a.length, 'email')}`, run: x => writeMail(x.a, true) },
  { id: 'hunt', a: 'hunter', pick: () => K.cap.web && FL.doc('hunter').last !== today() ? { id: today() } : null, say: () => 'Looking for owners who asked for help with ads', run: hunt },
  { id: 'posts', a: 'mia', pick: () => FL.doc('mia').week !== week() && !FL.cards('mia').length ? { id: week() } : null, say: () => 'Making three posts for this week', run: () => posts('', true) });

/* ---------- what Jarvis can have them start: what it is in words, and the work itself ---------- */
const closest = v => { const t = String(v || '').trim().toLowerCase(), hit = x => String(x.name || '').toLowerCase().includes(t); if (!t) return null; const c = Object.values(S.clients).find(hit); if (c) return who(c.name); const l = K.leads().find(hit); return l ? { kind: 'lead', id: l.id, x: l } : null; };
const noWeb = 'Web search is off in this view. Open KBP HQ in Claude.';
const BEGIN = {
  skye: t => { const m = /^(.+?)\s+(?:in|near|around)\s+(.+)$/i.exec(t), d = K.out.nextSearch(''), o = { trade: cut(m ? m[1] : t || d.trade, 60), area: cut(m ? m[2] : d.area, 80), mail: false }; return K.cap.web ? { t: `looking for ${K.bizWords(o.trade)} in ${o.area}`, run: () => scout(o) } : { err: noWeb }; },
  reese: t => { const w = t && (who(t) || closest(t)), a = w?.kind === 'lead' ? [w.x] : t ? [] : lookNext(); return !K.cap.web ? { err: noWeb } : a.length ? { t: `looking up ${a.map(l => l.name).join(', ')}`, run: () => research(a) } : { err: t ? 'That business isn\'t on the list of leads.' : 'Everybody at the front of the list has been looked up.' }; },
  wren: () => { const a = toWrite().slice(0, 5); return a.length ? { t: `writing ${plural(a.length, 'cold email')}`, run: () => writeMail(a) } : { err: 'Every business with an email address has a letter already. Skye can find more.' }; },
  hunter: () => K.cap.web ? { t: 'looking for owners who asked for help with ads', run: () => K.acts.huGo() } : { err: noWeb },
  cleo: t => { const w = who(t) || closest(t) || (noAds()[0] ? { kind: 'lead', x: noAds()[0] } : null); return !w ? { err: 'Say which client or lead the ads are for.' } : w.kind === 'lead' && !K.cap.web ? { err: noWeb } : { t: `making two ads for ${w.x.name}`, run: () => FL.start('cleo', `Making two ads for ${w.x.name}`, () => w.kind === 'client' ? adsFor(w.x, '') : planFor(w.x)) }; },
  ada: t => { // a client's name means fill in their campaign, nothing means look at the numbers
    const w = t && (who(t) || closest(t)), a = K.ads.clients(), c = w?.kind === 'client' ? w.x : /\b(set ?up|fill|campaign|new ads?)\b/i.test(t) && a.length === 1 ? a[0] : null; if (c) return K.camp.begin(c);
    if (t && !/\b(check|numbers?|all|every)/i.test(t)) return { err: 'Say which client.' };
    return a.some(x => x.ad) ? { t: 'checking every client\'s ads', run: () => K.acts.adAll() } : { err: 'No client has an ad account linked yet, so there are no numbers to check.' };
  },
  sunny: t => { const w = who(t) || closest(t), a = K.clientsNow(), c = w?.kind === 'client' ? w.x : a.length === 1 ? a[0] : null; return c ? { t: `writing an update for ${c.name}`, run: () => K.acts.suUp({ id: c.id }) } : { err: 'Say which client.' }; },
  mia: t => ({ t: t ? `making three posts about ${cut(t, 80)}` : 'making three posts', run: () => FL.start('mia', 'Making three posts', () => posts(cut(t, 160))) })
};

/* ---------- buttons ---------- */
const val = (id, k) => String($(`#ff_${id}_${k}`)?.value ?? FL.form(id)[k] ?? '').trim(), say = t => { toast(t, true); return false; };
const prop = key => proposals().find(x => x.key === key), aDay = l => { const id = LIB.leadId(l); return S.leads[id] ? id : ''; };
Object.assign(K.acts, {
  skFind: () => { const trade = val('skye', 'trade'), where = val('skye', 'area'); return trade && where ? scout({ trade, area: where, mail: FL.form('skye').mail !== false }) : say('Tell her what kind of business, and where.'); },
  reOne: () => { const w = who(val('reese', 'who')); if (w?.kind !== 'lead') return say('Pick a business from your list first.'); FL.form('reese').who = ''; return research([w.x]); },
  reNext: () => { const a = lookNext(); return a.length ? research(a) : say('Everybody at the front of your list has been looked up.'); },
  wrGo: () => { const a = toWrite().slice(0, 5); if (a.length) return writeMail(a); },
  miMail: () => { const v = val('milo', 'mail').toLowerCase(); if (!emailOk(v)) return say('That isn\'t a full email address.'); if (K.reach.free(v)) return say('That\'s a free mailbox. This one has to be on a domain of its own.'); delete FL.form('milo').mail; K.saveSettings({ fromEmail: v }); FL.keep('milo', { since: FL.doc('milo').since || today() }); FL.log('milo', `Saved the new mailbox, ${v}`); toast('Saved. The two weeks of normal email start today.'); },
  miAddr: () => { const v = val('milo', 'addr'); if (v.length < 8) return say('Write the whole address, with the town and ZIP code.'); delete FL.form('milo').addr; K.saveSettings({ address: v }); toast('Saved. It goes under every cold email.'); },
  miWarm: () => { FL.keep('milo', { since: today() }); toast('Day 0 of 14. Send a few real emails from it today.'); },
  huGo: () => FL.start('hunter', 'Looking for owners who asked for help with ads', hunt),
  huQ: d => { FL.form('hunter').q = d.q; K.refresh(); },
  huPost: () => { const t = val('hunter', 'post'); return t.length > 20 ? answerPost(t) : say('Paste the post first.'); },
  huDone: d => { const c = S.desk[d.id]; FL.shut(d.id); FL.log('hunter', `You wrote to ${c?.title || c?.who || 'somebody who asked for help'}`); toast('Good. If they answer, paste it in Brooke\'s workspace.'); },
  huAdd: d => {
    const c = S.desk[d.id]; if (!c) return;
    const b = { name: c.title, trade: c.trade, town: c.town, state: c.state, phone: c.phone, email: '', website: c.web || '', ownerName: c.who, reviews: null, rating: null, alive: 'active', evidence: `Asked for help with ads${c.posted ? ` (${c.posted})` : ''}: "${c.said}"`, fb: '', why: c.why, sources: [c.url].filter(Boolean) }, id = K.addBusinesses([b], 'Hunter')[0] || aDay(b); if (!id) return say('That one is on your never-call list.');
    K.logLead(id, `Asked for help online: ${cut(c.said, 160)}`, { next: today(), notes: [S.leads[id].notes, `Say this: ${FL.val(c, 'body')}`].filter(Boolean).join('\n') });
    FL.shut(d.id); FL.log('hunter', `Put ${c.title} on your list`); K.openDrawer('lead', id);
  },
  faAll: () => { F.out.fayeAll = true; K.refresh(); },
  adaYes: async d => {
    const p = prop(d.id); if (!p) return say('Their numbers changed. Look again.');
    if (p.kind === 'new') { if (await FL.start('cleo', `Making two ads for ${p.c.name}`, () => adsFor(p.c, ''))) location.hash = '#cleo'; return; }
    await FL.start('ada', `Changing ${p.c.name}'s ad`, async () => { const o = await K.ads.apply(p.plan); toast(o.text, !/^(done|approval)$/.test(o.state)); return o.state === 'done' ? `${p.kind === 'pause' ? 'Paused' : 'Raised the budget of'} an ad for ${p.c.name}` : o.state === 'approval' ? `Asked Facebook's side for ${p.c.name}'s change. It waits for your OK in Supermetrics` : ''; });
  },
  adaNo: d => { FL.keep('ada', { no: { ...(FL.doc('ada').no || {}), [d.id]: today() } }); toast('She\'ll leave it alone for a week.'); },
  adaNew: d => K.ads.openBuilder(d.id),
  clGo: () => { const w = who(val('cleo', 'who')), idea = val('cleo', 'idea'); if (!w) return say('Pick a business from your list first.'); if (w.kind === 'lead' && !K.cap.web) return say('She needs web search for a business that isn\'t a client.'); return FL.start('cleo', `Making two ads for ${w.x.name}`, () => w.kind === 'client' ? adsFor(w.x, idea) : planFor(w.x)).then(ok => { if (ok && w.kind === 'lead') K.acts.auditFor({ id: w.id }); }); },
  clPlan: d => { const l = S.leads[d.id]; if (l) return FL.start('cleo', `Making two ads for ${l.name}`, () => planFor(l)); },
  clUse: d => { const c = S.desk[d.id], a = c?.ads?.[num(d.i)]; if (a && S.clients[c.clientId]) K.ads.openBuilder(c.clientId, { headline: a.headline, text: a.text, hint: a.photo, ...(a.button === 'Call now' ? { goal: 'calls' } : {}) }); },
  dkSend: d => sendCard(d.id), dkDraft: d => sendCard(d.id, true),
  dkSent: d => { const c = S.desk[d.id]; if (c) return finish(c, FL.val(c, 'body').trim(), 'You sent the answer to'); },
  brSet: d => { F.out.brooke = F.out.brooke === d.id ? '' : d.id; K.refresh(); },
  brGo: () => { const t = val('brooke', 'who'), said = val('brooke', 'said'); return said.length > 3 ? answerPaste('brooke', who(t), t.replace(/ \([^)]*\)$/, ''), said, FL.form('brooke').via || 'Facebook') : say('Paste what they wrote first.'); },
  suGo: () => { const c = S.clients[FL.form('sunny').who] || Object.values(S.clients).find(x => /^(Active|Trial|Paused)$/.test(x.status)), said = val('sunny', 'said'); return c && said.length > 3 ? answerPaste('sunny', { kind: 'client', id: c.id, x: c }, c.name, said, FL.form('sunny').via || 'Text') : say('Paste what they said first.'); },
  suUp: d => { const c = S.clients[d.id]; if (c) return FL.start('sunny', `Writing to ${c.name}`, () => writeFor(c, `Write a short update from ${S.me} to this client: what was done, what their numbers say if there are any, what happens next, and the one thing ${S.me} needs from them, if anything. If nothing has started yet, say what comes first and when.`)); },
  suDone: d => { const t = S.tickets[d.id]; if (t) { K.saveDoc('tickets', d.id, { status: 'Done' }); FL.log('sunny', `Closed: ${cut(t.title, 80)}`); toast('Closed.'); } },
  clPlay: d => { const m = meetings()[0]; F.out.cole = { who: d.v, trade: String(m?.trade || (K.estate() ? 'real estate team' : 'roofing')).toLowerCase(), msgs: [], note: '' }; K.refresh(); setTimeout(() => play(''), 260); },
  clStop: () => { F.out.cole = null; K.refresh(); }, clGrade: grade,
  miGo: () => FL.start('mia', 'Making three posts', () => posts(val('mia', 'topic'))),
  miDone: d => { const c = S.desk[d.id]; FL.shut(d.id); FL.log('mia', `${plural(c?.posts.length || 3, 'post')} went up`); toast('Good. Answer every comment today.'); },
  miSave: async d => { const cv = $(`canvas[data-mia="${d.id}"][data-i="${d.i}"]`); if (!cv) return; try { await K.cap.dl.save({ filename: `${S.settings.agency} post ${num(d.i) + 1}.png`, data: await new Promise(r => cv.toBlob(r, 'image/png')) }); toast('Saved.'); } catch (e) { if (e?.code !== 'declined') toast('Couldn\'t save it: ' + (e?.message || e?.code), true); } }
});
document.addEventListener('submit', e => { if (e.target.id === 'clform') { e.preventDefault(); const t = $('#clin').value.trim(); if (t && !F.asking) { $('#clin').value = ''; play(t); } } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'clin') { e.preventDefault(); e.target.form.requestSubmit(); } });
K.change.push(el => {
  const d = el.dataset || {};
  if (d.mi) { FL.keep('milo', { [d.mi]: el.checked }); return true; }
  if (d.ada) { const n = num(el.value); FL.keep('ada', { [d.ada]: n && n > 0 ? Math.round(n) : null }); toast('Saved.'); if (document.activeElement === el) el.blur(); return true; }
  return false;
});
K.after.push(() => { const a = $$('canvas[data-mia]'); if (!a.length) return; const go = () => { for (const cv of a) { const p = S.desk[cv.dataset.mia]?.posts?.[num(cv.dataset.i)]; if (p && cv.isConnected) paintPost(cv, p, num(cv.dataset.i)); } }; go(); Promise.all(['700 100px "Inter Tight"', '500 46px Inter'].map(f => document.fonts.load(f))).then(go, () => {}); });
K.desks = { begin: (id, t) => BEGIN[id]?.(String(t || '').trim()), proposals, noTime, boxSteps, toWrite, dueNow, meetings, noAds, who, names, label, scout, research, writeMail, hunt, adsFor, planFor, posts, writeFor };
});
