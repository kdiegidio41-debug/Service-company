/* KBP HQ: from "they said yes" to "the ads are on", for each client.
   What to ask the owner, what has to be done before a dollar is spent, and whether the ads can pay for
   themselves at all. The answers go into the ad writer and Jarvis. So does the agency's own game plan, from Settings.
   Saved on the client as `launch`: { watch, a: {answers}, done: {step: when it was ticked} }. done.page holds
   the Page somebody looked at, so linking another one asks again. Cleared things are written back as '' or 0,
   because a save merges into what is there.
   A module for app.js, loaded after meta.js. It shows the steps meta.js would show until the ads are on. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function launch(K) {
'use strict';
const { S, LIB, $, esc, num, money, plural, safeUrl, toast } = K, A = K.ads;
const RUNS = new Set(['Trial', 'Active']);
const U = S.launchui = {}; // what this person has open, per client
const ui = id => (U[id] = U[id] || { ask: false, told: false });

/* ---------- what is saved ---------- */
const of = c => ({ watch: '', ...(c?.launch || {}), a: { ...(c?.launch?.a || {}) }, done: { ...(c?.launch?.done || {}) } });
function save(id, p) {
  const c = S.clients[id]; if (!c) return null;
  const l = of(c);
  return K.setClient(id, { launch: { ...l, ...p, a: { ...l.a, ...(p.a || {}) }, done: { ...l.done, ...(p.done || {}) } } });
}
/* their ads have never been on. After that the ads panel takes over, also when they are paused for a while */
const before = c => RUNS.has(c?.status) && !A.live(c).length && !c.ads?.since && !A.days(c).some(x => x.spend > 0);

/* ---------- what to ask the owner ----------
   must: no sensible ad without it. n: a number. ai: how it reads in a prompt, for the ones an ad is written from */
const QS = [
  { k: 'job', must: 1, q: 'Which job do you want more of?', ph: 'Example: monthly pest control for homes', ai: 'They want more of' },
  { k: 'area', must: 1, q: 'Which towns do you want, and which do you skip?', ph: 'Example: Lancaster and Lititz, but skip York', ai: 'Towns' },
  { k: 'who', must: 1, q: 'Who answers the phone, and when?', ph: 'Example: the owner, Monday to Friday, 8 to 5' },
  { k: 'day', must: 1, n: 500, q: 'How much a day do you want to spend on ads?', tip: 'Dollars. It goes to Meta, on their own card.', ph: 'Example: 20' },
  { k: 'gain', must: 1, n: 1e6, q: 'What do you make on one new customer, after costs?', tip: 'Dollars. Count the whole first year if they come back.', ph: 'Example: 250' },
  { k: 'close', must: 1, n: 10, q: 'Out of 10 people who ask for a price, how many hire you?', ph: 'Example: 5' },
  { k: 'cap', n: 1000, q: 'How many new customers can you take a week?', ph: 'Example: 5' },
  { k: 'offer', q: 'What can we offer new customers?', ph: 'Example: first visit for $49', ai: 'What new customers get' },
  { k: 'why', q: 'Why do people pick you?', ph: 'Example: veteran-owned, and some customers have stayed 10 years', ai: 'Why people pick them' },
  { k: 'lic', q: 'What\'s your license number, and what else has to be in your ads by law?', tip: 'Pennsylvania home improvement contractors have to show their PA number in every ad.', ph: 'Example: PA123456', ai: 'Has to be in the ad' },
  { k: 'no', q: 'What should we never say or show?', ph: 'Example: no prices, no photos of customers\' homes', ai: 'Never say or show' },
  { k: 'pics', q: 'Where are their photos and videos?', ph: 'A link, or who is sending them', team: 1 }
];
/* a real estate agent earns a lot on few people, and most of those move months later, so some questions change */
const RE = {
  job: { q: 'Do you want more sellers, more buyers or both?', ph: 'Example: people who want to sell their home' },
  who: { q: 'Who calls a new name back, and how fast?', ph: 'Example: the team leader, within 5 minutes' },
  gain: { q: 'What do you take home on one closing, after your brokerage and your team?', tip: 'Dollars, on average.', ph: 'Example: 6000' },
  close: { n: 100, q: 'Out of 100 people who leave their name online, how many close with you?', tip: 'If they don\'t know, count on 1.', ph: 'Example: 1' },
  offer: { q: 'What can people get from you for free?', ph: 'Example: a look at what their home is worth' },
  lic: { q: 'What are your brokerage\'s name and phone number, the way they have to show in an ad?', tip: 'Many states want both in every ad. Ask if the broker has to see it first.', ph: 'Example: ABC Realty, 555-0100' },
  no: { ph: 'Example: no prices, no photos of a home without the seller\'s OK' }
};
const asks = c => LIB.isEstate(c) ? QS.map(q => ({ ...q, ...RE[q.k] })) : QS;
const said = (c, k) => { const v = c?.launch?.a?.[k]; return v !== undefined && v !== null && String(v).trim() !== '' && v !== 0; };
const missing = c => asks(c).filter(q => q.must && !said(c, q.k));

/* ---------- the steps, in order ---------- */
const pageUrl = c => c.page?.id ? `https://www.facebook.com/${encodeURIComponent(c.page.id)}` : '';
const real = c => !!c.page?.id && of(c).done.page === c.page.id;
function steps(c) {
  const d = of(c).done, a = c.ads || {}, camps = a.camps || [], left = missing(c).length, deal = safeUrl(S.settings.agree);
  return [
    { k: 'agree', t: 'They agreed to your client agreement', s: 'Signed, or a reply that says “agreed”. An adult signs for KBP.', link: deal && [deal, 'Open the agreement'] },
    c.status === 'Trial' ? { k: 'pay', t: 'The free days and the price after them are in writing', s: `${num(c.price) ? `${money(num(c.price))} a month after the free days. ` : ''}A text is enough.` } : { k: 'pay', t: 'Their first payment went through', s: '' },
    { k: 'page', t: 'Their real Facebook Page is linked', ok: real(c), off: !c.page, s: c.page ? `“${c.page.name}” is linked. Open it and check it has their followers and reviews, then tick this.` : 'Link it below, once they give you access.', link: c.page && [pageUrl(c), 'Open that Page'] },
    { k: 'ad', auto: 1, ok: !!c.ad, t: 'Their own ad account is linked', s: c.ad?.name || 'Never run a client\'s ads from your own ad account.' },
    { k: 'card', auto: 1, ok: !!c.ad && a.ready?.card === true, t: 'Their own card is on the ad account', s: c.ad && a.at && a.ready?.card === false ? 'Not yet. Facebook won\'t show ads until they add one in Billing and payments.' : '' },
    { k: 'ask', auto: 1, ok: !left, t: 'The questions that matter are answered', s: left ? `${left} to go` : '' },
    { k: 'pics', t: '3 to 5 real photos or a short video are in', s: 'The owner or the crew at work. No stock photos.' },
    { k: 'made', auto: 1, ok: camps.length > 0, t: 'The first ad is made, switched off', s: '' },
    { k: 'yes', t: 'The owner said yes in writing', s: 'To the words, the photos and the daily budget. Keep a screenshot of the text.' },
    { k: 'ring', t: 'You tested it', s: 'Call the number in the ad and see who picks up. For a form, send a test lead and make sure it reaches the owner.' },
    { k: 'live', auto: 1, ok: camps.some(k => k.on && !k.over), t: 'The ads are on', s: '' }
  ].map(x => ({ ...x, ok: x.ok === undefined ? !!d[x.k] : x.ok }));
}
function progress(c) { const a = steps(c), i = a.findIndex(x => !x.ok); return { done: a.filter(x => x.ok).length, n: a.length, next: i < 0 ? '' : a[i].t }; }

/* ---------- does it pay for itself? ----------
   What the owner makes has to cover KBP's fee and the ad budget before anybody is better off. v: the answers on screen */
function payback(c, v = of(c).a) {
  const gain = num(v.gain), close = num(v.close), day = num(v.day), cap = num(v.cap), fee = num(c.price) || 0, re = LIB.isEstate(c), of10 = re ? 100 : 10, mon = re ? 12 : 1; // one closing pays for months, so theirs is counted over a year
  if (!(gain > 0 && close > 0 && close <= of10 && day > 0)) return null;
  const spend = day * 30, need = Math.ceil((fee + spend) * mon / gain), leads = Math.ceil(need * of10 / close);
  return { fee, spend, need, leads, each: Math.floor(spend * mon / leads), close, of10, mon, room: cap > 0 ? Math.floor(cap * 52 / 12 * mon) : 0 };
}
function math(c, v) {
  const p = payback(c, v);
  if (!p) return '<span class="mute">Fill in what they make on a customer, how many hire them, and the daily budget. Then you see what these ads have to do to pay for themselves.</span>';
  const tight = p.room && p.need > p.room;
  if (p.mon > 1) return `<b>${plural(p.need, 'closing')} a year, or this loses them money.</b> That covers ${p.fee ? `${money(p.fee)} a month for KBP and ` : ''}${money(p.spend)} a month of ads. With ${p.close} in ${p.of10} closing, it takes about ${plural(p.leads, 'name')} a year, at ${money(p.each)} each or less. Most of them move months later, so judge the first month by calls and appointments.`;
  return `<b>${plural(p.need, 'new customer')} a month, or this loses them money.</b> That covers ${p.fee ? `${money(p.fee)} for KBP and ` : ''}${money(p.spend)} of ads. With ${p.close} in 10 saying yes, it takes about ${plural(p.leads, 'person', 'people')} asking for a price, at ${money(p.each)} each or less.${tight ? ` <b>They said they can only take about ${p.room} a month, so this can't work as it is.</b> Push a bigger job, or don't take them on.` : ''}`;
}

/* ---------- words for other people and other screens ---------- */
const gamePlan = () => String(S.settings.adPlan || '').trim().slice(0, 6000);
/* for whoever writes an ad: meta.js and app.js put this in their prompts */
function facts(c) {
  const a = of(c).a, lines = QS.filter(q => q.ai && said(c, q.k)).map(q => `- ${q.ai}: ${String(a[q.k]).trim()}`), p = gamePlan();
  return `${lines.length ? `\nWhat the owner told us. These are facts you may use:\n${lines.join('\n')}` : ''}${p ? `\nThe agency's game plan for ads. Follow it wherever it doesn't break a rule below:\n${p}` : ''}`;
}
/* for Jarvis */
function out(c) {
  const l = of(c), p = progress(c), a = Object.fromEntries(QS.filter(q => said(c, q.k)).map(q => [q.k, l.a[q.k]])), m = payback(c);
  return { ...(l.watch ? { heads_up: l.watch } : {}), ...(before(c) ? { before_launch: { steps_done: `${p.done} of ${p.n}`, next_step: p.next, still_to_ask_the_owner: missing(c).map(q => q.q) } } : {}), ...(Object.keys(a).length ? { owner_told_us: a } : {}), ...(m ? { to_pay_for_itself: { new_customers_a_month: m.need, people_asking_for_a_price: m.leads, most_each_may_cost_in_ads: m.each } } : {}) };
}
/* only what they haven't answered yet */
function letter(c) {
  const name = String(c.contact || '').trim().split(/[\s(,]/)[0], a = asks(c).filter(q => !q.team && !said(c, q.k));
  return `Hi${name ? ` ${name}` : ''}, a few questions so your ads bring in the right ${LIB.isEstate(c) ? 'people' : 'jobs'}. Text me the answers, or we'll go through them on a call.

${a.map((q, i) => `${i + 1}. ${q.q}${q.k === 'gain' ? LIB.isEstate(c) ? '' : ' Count the whole first year if they come back.' : q.k === 'day' ? ' It goes to Meta, on your own card.' : ''}`).join('\n')}

Please also send 3 to 5 real photos or a short video of ${LIB.isEstate(c) ? 'you, your team or homes you sold' : 'you or your crew at work'}.${S.me ? `\n\n${S.me}, ${S.settings.agency}` : ''}`;
}

/* ---------- on the client's page ---------- */
const btn = (act, id, label, cls = '', extra = '') => `<button class="${cls}" data-act="${act}" data-id="${esc(id)}" ${extra}>${label}</button>`;
function step(c, x, next) {
  const id = `ln_${x.k}`, mark = x.auto ? '<i class="lndot" aria-hidden="true"></i>' : `<input type="checkbox" id="${id}" data-ln="do" data-id="${esc(c.id)}" data-v="${x.k}" ${x.ok ? 'checked' : ''} ${x.off ? 'disabled' : ''}>`;
  return `<li class="${x.ok ? 'ok' : next ? 'next' : ''}">${mark}<span>${x.auto ? `<b>${esc(x.t)}</b>` : `<label for="${id}">${esc(x.t)}</label>`}${x.s && !(x.ok && x.auto && x.k !== 'ad') ? `<span class="small mute">${esc(x.s)}</span>` : ''}${x.link ? `<a class="small" href="${esc(x.link[0])}" target="_blank" rel="noopener">${esc(x.link[1])}</a>` : ''}</span><span class="small">${x.ok ? 'Done' : next ? 'Next' : ''}</span></li>`;
}
function field(c, q) {
  const v = of(c).a[q.k] ?? '', at = `data-ln="a" data-id="${esc(c.id)}" data-v="${q.k}" placeholder="${esc(q.ph || '')}"`;
  return `<label>${esc(q.q)}${q.n ? `<input type="number" min="0" max="${q.n}" step="any" inputmode="decimal" ${at} value="${esc(v || '')}">` : `<textarea rows="2" maxlength="600" ${at}>${esc(v)}</textarea>`}${q.tip ? `<span class="small mute lntip">${esc(q.tip)}</span>` : ''}</label>`;
}
const questions = c => `<div class="lnask" id="lnask">
    <p class="flab">Before you build an ad</p><div class="cptwo">${asks(c).filter(q => q.must).map(q => field(c, q)).join('')}</div>
    <p class="note lnmath" id="lnmath" aria-live="polite">${math(c)}</p>
    <p class="flab">Makes the ad better</p><div class="cptwo">${asks(c).filter(q => !q.must).map(q => field(c, q)).join('')}</div>
    <label>Heads-up<textarea rows="2" maxlength="600" data-ln="watch" data-id="${esc(c.id)}" placeholder="Anything to know before you touch this client">${esc(of(c).watch)}</textarea></label></div>`;
const askBtn = (c, open, label) => btn('lnAsk', c.id, open ? 'Hide the questions' : label, open ? 'ghost' : 'dark', `aria-expanded="${open}" aria-controls="lnask"`);
function panel(c) {
  if (!before(c)) return '';
  const l = of(c), u = ui(c.id), a = steps(c), p = progress(c), next = a.findIndex(x => !x.ok), left = missing(c).length;
  return `<section class="cppanel" id="launch" aria-label="Before the ads go on">
    <div class="spread"><h3>Before the ads go on</h3><span class="pill ${p.done === p.n - 1 ? 'ok' : 'pink'}">${p.done} of ${p.n} done</span></div>
    ${l.watch ? `<p class="note bad lnwatch"><b>Heads-up:</b> ${esc(l.watch)}</p>` : ''}
    <ol class="lnsteps">${a.map((x, i) => step(c, x, i === next)).join('')}</ol>
    <div class="row">${askBtn(c, u.ask, left ? 'Go through the questions' : 'See the answers')}${btn('lnCopy', c.id, 'Copy them for the owner')}${said(c, 'job') ? btn('lnAd', c.id, 'Set up their ads', c.ad && real(c) ? 'go' : '') : ''}</div>
    ${u.ask ? questions(c) : ''}</section>`;
}
/* once the ads are on, the answers stay a tap away */
function told(c) {
  if (!RUNS.has(c.status) || before(c)) return '';
  const l = of(c), u = ui(c.id);
  return `<section class="cppanel" aria-label="What the owner told us"><div class="spread"><h3>What the owner told us</h3>${askBtn(c, u.told, 'Show the answers')}</div>
    ${l.watch ? `<p class="note bad lnwatch"><b>Heads-up:</b> ${esc(l.watch)}</p>` : ''}${u.told ? questions(c) : ''}</section>`;
}
K.clientTop.unshift(panel);
K.clientTop.push(told);

/* ---------- clicks and typing ---------- */
/* shows a change right away, with the focus and the place on the page kept */
function redraw() {
  if (S.open?.kind !== 'client') return;
  const box = $('#drawer'), a = document.activeElement, d = a && box.contains(a) ? a.dataset : {}, k = ['ln', 'act'].find(x => d[x]), top = box.scrollTop;
  K.renderDrawer(); box.scrollTop = top;
  if (k) box.querySelector(`[data-${k}="${d[k]}"]${d.v ? `[data-v="${d.v}"]` : ''}`)?.focus({ preventScroll: true });
}
const clean = (q, v) => q?.n ? Math.max(0, Math.min(q.n, num(v) || 0)) : String(v || '').trim().slice(0, 600);
let wait = 0, pending = null;
const flush = () => { clearTimeout(wait); const p = pending; pending = null; if (p) p(); };
/* saved a moment after the last key, so an answer typed during a call is never lost with the page */
function typed(el) {
  const { ln, id, v } = el.dataset, c = S.clients[id]; if (!c) return;
  const q = asks(c).find(x => x.k === v), val = ln === 'watch' ? String(el.value).trim().slice(0, 600) : clean(q, el.value);
  if (ln === 'watch' ? val !== of(c).watch : val !== (of(c).a[v] ?? (q?.n ? 0 : ''))) save(id, ln === 'watch' ? { watch: val } : { a: { [v]: val } });
}
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset?.ln; if (k !== 'a' && k !== 'watch') return;
  const c = S.clients[el.dataset.id], m = $('#lnmath');
  if (c && m && k === 'a') m.innerHTML = math(c, { ...of(c).a, ...Object.fromEntries([...document.querySelectorAll('#lnask input[data-ln=a]')].map(x => [x.dataset.v, x.value])) });
  clearTimeout(wait); pending = () => typed(el); wait = setTimeout(flush, 900);
});
K.change.push(el => {
  const { ln, id, v } = el.dataset; if (!ln) return false;
  else if (ln === 'do') {
    const c = S.clients[id]; if (!c) return true;
    save(id, { done: { [v]: v === 'page' ? (el.checked ? c.page?.id || '' : '') : el.checked ? Date.now() : 0 } }); redraw();
  } else { clearTimeout(wait); pending = null; typed(el); }
  return true;
});
addEventListener('pagehide', flush);
Object.assign(K.acts, {
  lnAsk: d => { flush(); const u = ui(d.id), k = before(S.clients[d.id]) ? 'ask' : 'told'; u[k] = !u[k]; redraw(); if (u[k]) $('#lnask')?.scrollIntoView({ block: 'nearest' }); },
  lnCopy: async d => {
    flush(); const c = S.clients[d.id]; if (!QS.some(q => !q.team && !said(c, q.k))) { toast('They answered everything already.'); return; }
    try { await navigator.clipboard.writeText(letter(c)); toast('Copied. Text or email it to the owner.'); } catch { toast('Copy was blocked. Open the questions and read them out instead.', true); }
  },
  lnAd: d => { flush(); A.openBuilder(d.id); } // Ada reads these answers herself
});

/* ---------- what the rest of KBP HQ shows ---------- */
const line = A.line, alerts = A.alerts;
A.line = c => { const t = line(c); if (!t || !before(c)) return t; const p = progress(c); return `${t}. ${p.done} of ${p.n} steps done before launch`; };
A.alerts = () => [...alerts(), ...A.clients().filter(c => before(c) && c.page && !real(c)).map(c => ({ tone: 'bad', act: 'openClient', id: c.id, v: '', label: 'Open', text: `${c.name}: check that the linked Page, “${c.page.name}”, is their real one before anybody makes an ad.` }))];
K.launch = { unsure: c => before(c) && !!c.page && !real(c), before, facts, out, plan: gamePlan, progress, payback, letter };
K.hotMods.launch = { save: () => U, load: d => { for (const [k, x] of Object.entries(d || {})) Object.assign(ui(k), x); } };
});
