/* Revenue: what came in, what's on its way, and who pays. A module for app.js, loaded after deborah.js, because the
   records and the money rules are hers. This page only adds things up; a payment is logged with her form, which opens
   here too. "Download Excel" makes a real workbook with formulas in it, so rows can be added or it can go to a tax person.
   Everything is counted in cents, like in money.js. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function revenue(K) {
'use strict';
const { S, $, esc, plural, today, toast } = K, M = window.KBP_MONEY, usd = M.usd, KBP = M.KBP, AHEAD = 5;
const addM = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
const day = d => M.day(d, today()), mon = ym => M.monthName(ym).slice(0, 3), sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const names = a => a.length > 2 ? `${a[0]}, ${a[1]} and ${a.length - 2} more` : a.join(' and ');
const btn = (act, label, cls = '', d = {}) => `<button type="button" class="${cls}" data-act="${act}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${esc(label)}</button>`;

/* ---------- the numbers ----------
   A month has: in (clients paid), kept (in, minus fees, refunds and costs), due (still to come from paying clients) and
   trial (what free trials would add if they stay). The last two are plans, and the page never mixes them with paid money. */
function figures(s) {
  const t = today(), now = t.slice(0, 7), last = addM(now, AHEAD), by = {}, row = ym => by[ym] = by[ym] || { ym, in: 0, n: 0, kept: 0, due: 0, trial: 0 };
  for (const e of s.live) {
    if (e.biz !== KBP || !['in', 'out', 'back', 'dispute'].includes(e.type)) continue;
    const r = row(e.date.slice(0, 7)); r.kept += s.gain(e); if (e.type === 'in') { r.in += e.a; r.n++; }
  }
  const people = [], coming = [];
  for (const c of s.clients) {
    const p = M.pays(s, c), on = c.status === 'Active', trial = c.status === 'Trial', a = M.cents(c.price) || 0; if (!on && !trial && !p) continue;
    let d = !on && !trial ? '' : p ? p.next : trial ? M.charge(s, c).first : c.start > t ? c.start : t;
    people.push({ c, p, a, on, trial, next: d, late: on && p ? p.late : 0 });
    if (!a || !M.isDay(d)) continue;
    const dom = +(p ? p.first : d).slice(8), add = x => coming.push({ c, a, d: x, sure: on });
    if (d < t) { add(t); while (d < t) d = M.monthOn(d, dom); } // however late, one missed payment counts once, as money to chase now
    for (; d.slice(0, 7) <= last; d = M.monthOn(d, dom)) add(d);
  }
  coming.sort((x, y) => x.d.localeCompare(y.d) || y.a - x.a);
  for (const x of coming) row(x.d.slice(0, 7))[x.sure ? 'due' : 'trial'] += x.a;
  const old = Object.keys(by).sort()[0] || now, months = []; for (let ym = old < now ? old : now; ym <= last; ym = addM(ym, 1)) months.push(row(ym));
  people.sort((x, y) => y.late - x.late || (y.on - x.on) || (y.trial - x.trial) || y.a - x.a);
  const y = t.slice(0, 4), yr = months.filter(r => r.ym <= now && r.ym.slice(0, 4) === y), past = months.filter(r => r.ym <= now), costs = {};
  for (const e of s.live) if (e.biz === KBP && e.date.slice(0, 4) === y) {
    const put = (k, v) => { if (v) costs[k] = (costs[k] || 0) + v; };
    if (e.type === 'in') put('Whop\'s fees', e.f); else if (e.type === 'out') put(M.nameOf(M.CATS, e.cat) || 'Something else', e.a); else if (e.type === 'back') put('Refunds', e.a); else if (e.type === 'dispute') put('Disputes', -s.gain(e));
  }
  return {
    now, y, months, people, coming, cur: row(now), prev: by[addM(now, -1)] || { in: 0 }, year: { in: sum(yr, r => r.in), kept: sum(yr, r => r.kept), n: sum(yr, r => r.n) },
    paid: sum(past, r => r.in), late: people.filter(r => r.late > 0), trials: people.filter(r => r.trial && r.a), costs: Object.entries(costs).sort((p, q) => q[1] - p[1])
  };
}
/* the one thing worth knowing first */
function headline(s, f) {
  const nx = f.coming[0], m = M.monthName(f.now).split(' ')[0], nxt = nx && `${nx.c.name}, ${usd(nx.a)}${nx.d <= today() ? '' : ` on ${day(nx.d)}`}${nx.sure ? '' : ', if they stay after the free trial'}`;
  if (f.late.length) return [`${usd(sum(f.late, r => r.a))} is late.`, `${f.late.map(r => `${r.c.name} should have paid on ${day(r.p.next)}`).slice(0, 2).join(', and ')}. Look in Whop. If it's there, log it. If it isn't, text them today.`];
  if (!f.paid) {
    if (nx) return ['No money in yet.', nx.sure ? `${nx.c.name} is marked as paying, but no payment is logged. If they paid, log it.` : `${nx.c.name} is first in line: ${usd(nx.a)} ${nx.d <= today() ? 'now that the free trial is over' : `around ${day(nx.d)}`}, if they stay.`];
    const w = f.people.find(r => r.trial); return ['No money in yet.', w ? (w.a ? `${w.c.name}'s free trial has no end date yet, so there's no first payment day.` : `Put a monthly price on ${w.c.name}'s page, so their first payment shows up here.`) : 'It starts with one client. Write to owners, call the ones who don\'t answer, and book meetings.'];
  }
  if (f.cur.in) return [`${usd(f.cur.in)} in this month.`, nx ? `Next: ${nxt}.` : 'Nothing else is lined up. The next dollar comes from a new client.'];
  return [`Nothing in yet for ${m}.`, nx ? `Next: ${nxt}.` : 'No client is lined up to pay, so the next dollar comes from a new one.'];
}

/* ---------- the chart: solid is paid, striped is still to come, dashed is only if trials stay ---------- */
function chart(el, f) {
  const { tip, ticks, txt } = K.chart, W = el.clientWidth, H = 260, small = W < 520, i0 = f.months.findIndex(r => r.ym === f.now);
  const list = f.months.slice(Math.max(0, i0 - (small ? 2 : 6)), i0 + (small ? 3 : AHEAD) + 1), all = r => r.in + r.due + r.trial, top = Math.max(100, ...list.map(r => all(r) / 100)) * 1.14;
  const marks = ticks(top), L = Math.max(44, Math.ceil(10 + 7.6 * Math.max(...marks.map(v => K.money(v).length)))), R = 6, T = 22, B = 40, slot = (W - L - R) / list.length, bw = Math.min(46, slot * 0.6), y = v => T + (1 - v / top) * (H - T - B);
  const best = list.reduce((m, r, i) => all(r) > all(list[m]) ? i : m, 0), here = list.findIndex(r => r.ym === f.now);
  /* one piece of a column, from a to b dollars. The top piece has round corners, and a 2px gap keeps the pieces apart */
  const piece = (x, a, b, cls, cap) => { const y1 = y(b), y0 = y(a) - (a ? 2 : 0), h = y0 - y1, r = cap ? Math.min(4, h) : 0; return h > 0.5 ? `<path class="${cls}" d="M${x} ${y0.toFixed(1)}V${(y1 + r).toFixed(1)}q0 ${-r} ${r} ${-r}h${(bw - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V${y0.toFixed(1)}Z"/>` : ''; };
  const say = r => [r.in ? `${usd(r.in)} paid` : r.ym <= f.now ? 'Nothing paid' : '', r.due ? `${usd(r.due)} still to come` : '', r.trial ? `${usd(r.trial)} if trials stay` : ''].filter(Boolean).join(', ') || 'Nothing lined up yet';
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Money in by month">
    <defs><pattern id="rvstripe" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="rvs0" width="7" height="7"/><rect class="rvs1" width="3" height="7"/></pattern></defs>
    ${marks.map(v => `<line class="gridl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>${txt(L - 8, y(v) + 4, K.money(v), 'end')}`).join('')}
    ${list.map((r, i) => {
      const cx = L + slot * (i + 0.5), x = +(cx - bw / 2).toFixed(1), p = r.in / 100, d = p + r.due / 100, t = d + r.trial / 100, cur = i === here;
      return `<g class="col rvcol${cur ? ' on' : ''}" tabindex="0" role="img" data-i="${i}" aria-label="${esc(`${M.monthName(r.ym)}: ${say(r)}`)}"><rect x="${(cx - slot / 2).toFixed(1)}" y="${T}" width="${slot.toFixed(1)}" height="${H - T}" fill="transparent"/>
        ${piece(x, 0, p, 'rvpaid', d === p && t === d)}${piece(x, p, d, 'rvdue', t === d)}${piece(x, d, t, 'rvtrial', true)}
        ${t && (cur || i === best) ? txt(cx, y(t) - 7, usd(all(r), true), 'middle', 'strong') : ''}${txt(cx, H - 22, mon(r.ym), 'middle', cur ? 'strong' : '')}${i === 0 || r.ym.slice(5) === '01' ? txt(cx, H - 6, r.ym.slice(0, 4)) : cur ? txt(cx, H - 6, slot > 60 ? 'This month' : 'Now', 'middle', 'strong') : ''}</g>`;
    }).join('')}</svg>`;
  for (const g of el.querySelectorAll('.rvcol')) {
    const r = list[+g.dataset.i], show = () => { const b = g.getBoundingClientRect(), o = el.getBoundingClientRect(); tip(b.left + b.width / 2, o.top + y(all(r) / 100), M.monthName(r.ym), say(r)); }, hide = () => tip(0, 0, null);
    g.addEventListener('pointerenter', show); g.addEventListener('focus', show); g.addEventListener('pointerleave', hide); g.addEventListener('blur', hide);
  }
}

/* ---------- the screen ---------- */
const tile = (label, value, note, neg) => `<div class="card rvtile"><span class="tlab">${esc(label)}</span><span class="tval${neg ? ' neg' : ''}">${esc(value)}</span><span class="tnote">${esc(note)}</span></div>`;
const PILL = { Active: 'ok', Trial: 'info' };
function vRevenue() {
  const D = K.deb;
  if (D.locked()) return '<h1>Revenue</h1><div class="empty" style="margin-top:16px"><h3>This page is private</h3><p>Only the owner of KBP HQ can see the money.</p></div>';
  if (!D.ready() || !S.loaded.clients) return S.noDb ? '<h1>Revenue</h1><div class="empty" style="margin-top:16px"><h3>Your records can\'t be reached here</h3><p>Open KBP HQ inside Claude, signed in.</p></div>' : '<h1>Revenue</h1><div class="empty" style="margin-top:16px"><h3><span class="spin"></span> Adding it up…</h3></div>';
  const s = D.state(), f = figures(s), [h, p] = headline(s, f), cost = f.year.in - f.year.kept, more = sum(f.trials, r => r.a), diff = f.cur.in - f.prev.in, soon = f.cur.due;
  const wait = f.people.find(r => !r.p && (r.on || r.trial)), q = wait && M.charge(s, wait.c), hasBars = f.months.some(r => r.in || r.due || r.trial);
  const kbp = s.live.filter(e => e.biz === KBP && ['in', 'out', 'back', 'dispute'].includes(e.type)), other = f.paid - sum(f.people, r => r.p?.sum || 0), cmax = Math.max(1, ...f.costs.map(c => c[1]));
  const next = r => r.late ? `<b class="neg">${esc(plural(r.late, 'day'))} late</b>, was due ${esc(day(r.p.next))}` : r.on ? r.p ? esc(day(r.next)) : '<b class="amber">No payment logged yet</b>' : r.trial ? r.next ? `${esc(day(r.next))}, if they stay` : 'No date yet' : 'Left';
  const left = q && !q.ok ? `<section class="card"><h2>Before ${esc(q.who)} can pay you</h2><ul class="rvleft">${q.list.map(x => `<li${x.ok ? ' class="done"' : ''}><i aria-hidden="true"></i><span>${x.ok ? '<span class="sr">Done: </span>' : ''}${esc(x.t)}${!x.ok && x.k === 'gate' ? `<small>${esc(x.s)}</small>` : ''}</span></li>`).join('')}</ul>${btn('dmTab', q.next.k === 'gate' ? 'Open Deborah\'s setup list' : 'Open the checklist', 'sm', { v: q.next.k === 'gate' ? 'setup' : 'home' })}</section>` : '';
  const spent = f.costs.length ? `<section class="card"><h2>What it cost in ${f.y}</h2><div class="hbars rvcost">${f.costs.map(([k, v]) => `<div><span>${esc(k)}</span><span class="trk"><i style="width:${(v / cmax * 100).toFixed(1)}%"></i></span><b>${esc(usd(v))}</b></div>`).join('')}</div></section>` : '';
  const pays = f.months.some(r => r.due);
  return `<div class="rvtop"><div><h1>${esc(h)}</h1><p>${esc(p)}</p></div><div class="rvbtns">${btn('dmLog', 'Log a payment', 'go', { v: 'in' })}${btn('dmLog', 'Log a cost', '', { v: 'out' })}${K.cap.dl ? btn('rvFile', 'Download Excel') : ''}</div></div>
  <div class="dmbody rvform"><div id="dmform">${D.form()}</div></div>
  <section class="rvtiles" aria-label="Key numbers">
    ${tile('Paid this month', usd(f.cur.in), soon ? `${usd(soon)} still to come` : f.prev.in ? diff === 0 ? 'Same as last month' : `${usd(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than last month` : f.cur.in ? plural(f.cur.n, 'payment') : `Nothing logged for ${M.monthName(f.now).split(' ')[0]}`)}
    ${tile('Every month (MRR)', usd(s.mrr), more ? `${usd(s.mrr + more)} if ${names(f.trials.map(r => r.c.name))} ${f.trials.length === 1 ? 'stays' : 'stay'}` : s.mrr ? `${usd(s.mrr * 12)} a year at this rate` : 'Starts with your first paying client')}
    ${tile(`Paid in ${f.y}`, usd(f.year.in), f.year.n ? `${plural(f.year.n, 'payment')} since Jan 1` : 'No payments logged')}
    ${tile(`Kept in ${f.y}`, usd(f.year.kept), cost ? `After ${usd(cost)} in fees and costs, before taxes` : 'No costs logged', f.year.kept < 0)}
  </section>
  <div class="rvgrid${left ? '' : ' one'}"><section class="card"><div class="spread"><h2>Money in by month</h2>${hasBars ? `<ul class="rvkey"><li><i class="paid" aria-hidden="true"></i>Paid</li>${pays ? '<li><i class="due" aria-hidden="true"></i>Still to come</li>' : ''}${f.months.some(r => r.trial) ? '<li><i class="trial" aria-hidden="true"></i>If trials stay</li>' : ''}</ul>` : ''}</div>
    ${hasBars ? `<div class="chart rvchart" id="rvchart"></div><details class="plain"><summary>See the numbers</summary><div class="scroll"><table class="obrates"><thead><tr><th scope="col">Month</th><th scope="col">Paid</th><th scope="col">Costs</th><th scope="col">Kept</th><th scope="col">Still to come</th><th scope="col">If trials stay</th></tr></thead><tbody>${f.months.map(r => `<tr><th scope="row">${esc(M.monthName(r.ym))}</th>${r.ym <= f.now ? `<td>${esc(usd(r.in))}</td><td>${esc(usd(r.in - r.kept))}</td><td>${esc(usd(r.kept))}</td>` : '<td></td><td></td><td></td>'}<td>${r.due ? esc(usd(r.due)) : ''}</td><td>${r.trial ? esc(usd(r.trial)) : ''}</td></tr>`).join('')}</tbody></table></div></details>` : '<div class="empty"><h3>No columns yet</h3><p>The first one shows up when a payment is logged, or when a client\'s trial has an end date.</p></div>'}</section>
    ${left}</div>
  <section class="card rvsec"><h2>Who pays</h2>${f.people.length ? `<div class="scroll"><table class="rvwho"><thead><tr><th scope="col">Client</th><th scope="col">Status</th><th scope="col">A month</th><th scope="col">Paid so far</th><th scope="col">Last paid</th><th scope="col">Next payment</th><th scope="col"><span class="sr">Log a payment</span></th></tr></thead><tbody>${f.people.map(r => `<tr><td><button class="linkbtn" data-act="openClient" data-id="${esc(r.c.id)}">${esc(r.c.name)}</button></td><td><span class="pill ${PILL[r.c.status] || ''}">${esc(r.on ? 'Paying' : r.trial ? 'Free trial' : r.c.status || 'Not set')}</span></td><td data-w="A month">${r.a ? esc(usd(r.a)) : 'No price yet'}</td><td data-w="Paid so far">${esc(usd(r.p?.sum || 0))}</td><td data-w="Last paid">${r.p ? esc(day(r.p.last)) : 'Never'}</td><td data-w="Next payment">${next(r)}</td><td>${r.on || r.trial ? btn('dmFrom', 'Log payment', 'sm', { id: r.c.id }) : ''}</td></tr>`).join('')}</tbody></table></div>${other > 0 ? `<p class="small mute">${esc(usd(other))} more came from people who aren't on your client list.</p>` : ''}` : '<p class="mute">No clients yet. Add one under <a href="#clients">Clients</a> when somebody says yes to a trial.</p>'}</section>
  <div class="rvgrid${spent ? '' : ' one'}"><section class="card"><div class="spread"><h2>Latest records</h2>${kbp.length ? btn('dmTab', 'See them all', 'sm', { v: 'records' }) : ''}</div>${kbp.length ? `<div>${kbp.slice(0, 8).map(e => `<div class="rvrec"><div><p>${esc(who(e))}</p><p class="small mute">${esc(M.TYPES[e.type])}, ${esc(day(e.date))}</p></div><b class="${e.type === 'in' ? 'pos' : ''}">${e.type === 'in' ? '+' : '−'}${esc(usd(e.a))}</b>${btn('dmEdit', 'Change', 'sm ghost', { id: e.id })}</div>`).join('')}</div>` : `<p class="mute">Nothing logged yet. The day ${wait ? esc(wait.c.name) : 'a client'} pays, press “Log a payment” and it shows up everywhere.</p>`}</section>${spent}</div>
  <p class="small mute rvfoot">This page only knows what gets logged. It can't see Whop or the bank. <a href="#deborah">Deborah</a> works out taxes and how much of it is yours.</p>`;
}
const who = e => (e.type !== 'out' && S.clients[e.clientId]?.name) || (e.type === 'out' ? [e.what || M.nameOf(M.CATS, e.cat) || 'A cost', e.who].filter(Boolean).join(', ') : e.who) || 'Somebody';
K.views.revenue = vRevenue;
const draw = () => { const el = $('#rvchart'); if (el) chart(el, figures(K.deb.state())); };
K.after.push(v => { if (v === 'revenue') draw(); });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (S.view === 'revenue') { K.chart.tip(0, 0, null); draw(); } }, 150); });

/* ---------- the Excel file ----------
   An .xlsx is a zip of small XML files. These are the ones Excel needs, stored without packing them smaller. */
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), a = n => [n & 255, n >>> 8 & 255], b = n => [...a(n), n >>> 16 & 255, n >>> 24 & 255], d = new Date(), body = [], dir = []; let at = 0;
  const when = [...a(d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1), ...a(d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate())];
  for (const [name, text] of files) {
    const n = enc.encode(name), x = enc.encode(text), head = [...a(20), ...a(0x800), ...a(0), ...when, ...b(crc(x)), ...b(x.length), ...b(x.length), ...a(n.length), ...a(0)];
    dir.push(new Uint8Array([80, 75, 1, 2, ...a(20), ...head, ...a(0), ...a(0), ...a(0), ...b(0), ...b(at)]), n); body.push(new Uint8Array([80, 75, 3, 4, ...head]), n, x); at += 30 + n.length + x.length;
  }
  return new Blob([...body, ...dir, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...a(files.length), ...a(files.length), ...b(sum(dir, x => x.length)), ...b(at), 0, 0])]);
}
const xml = v => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const serial = d => Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5); // how Excel counts days
const X = { title: 1, note: 2, head: 3, date: 4, month: 5, usd: 6, sum: 7, bold: 8 }; // the order they have in styles.xml
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="mmm\\ d\\,\\ yyyy"/><numFmt numFmtId="165" formatCode="mmmm\\ yyyy"/><numFmt numFmtId="166" formatCode="&quot;$&quot;#,##0.00;[Red]\\-&quot;$&quot;#,##0.00"/></numFmts><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF111113"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF111113"/></top><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="166" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const col = i => String.fromCharCode(65 + i);
/* sheets: [{ name, wide: [column widths], freeze: rows that stay on top, rows: [[cell, …], …] }]. A cell is text, or
   { v: value, s: style, f: formula }. The value of a formula is saved too, for apps that only show the file */
function workbook(sheets) {
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', words = new Map(); let used = 0;
  const word = t => { used++; if (!words.has(t)) words.set(t, words.size); return words.get(t); };
  const cell = (c, r, i) => {
    if (c === null || c === undefined || c === '') return ''; const o = typeof c === 'object' ? c : { v: c }, at = `r="${col(i)}${r}"${o.s ? ` s="${o.s}"` : ''}`;
    if (o.f) return `<c ${at}><f>${xml(o.f)}</f><v>${o.v}</v></c>`;
    return typeof o.v === 'number' ? `<c ${at}><v>${o.v}</v></c>` : o.v === '' || o.v == null ? `<c ${at}/>` : `<c ${at} t="s"><v>${word(String(o.v))}</v></c>`;
  };
  const body = sheets.map(w => `${H}<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"${w === sheets[0] ? ' tabSelected="1"' : ''}>${w.freeze ? `<pane ySplit="${w.freeze}" topLeftCell="A${w.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${w.wide.map((n, i) => `<col min="${i + 1}" max="${i + 1}" width="${n}" customWidth="1"/>`).join('')}</cols><sheetData>${w.rows.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => cell(c, i + 1, j)).join('')}</row>`).join('')}</sheetData></worksheet>`);
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook ${NS} xmlns:r="${REL}"><sheets>${sheets.map((w, i) => `<sheet name="${xml(w.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId${sheets.length + 2}" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
    ...body.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]), ['xl/styles.xml', STYLES],
    ['xl/sharedStrings.xml', `${H}<sst ${NS} count="${used}" uniqueCount="${words.size}">${[...words.keys()].map(t => `<si><t xml:space="preserve">${xml(t)}</t></si>`).join('')}</sst>`]
  ]);
}
function file(s = K.deb.state()) {
  const f = figures(s), t = today(), d = v => v / 100, $$ = (v, fx) => ({ v: d(v), s: X.usd, f: fx }), on = x => x ? { v: serial(x), s: X.date } : '', heads = a => a.map(v => ({ v, s: X.head }));
  const recs = s.live.filter(e => e.biz === KBP && ['in', 'out', 'back', 'dispute'].includes(e.type)).reverse();
  const from = 5, to = from + f.months.length - 1, span = r => `Money!$A:$A,">="&$A${r},Money!$A:$A,"<"&EDATE($A${r},1)`, past = f.months.filter(r => r.ym <= f.now), tot = k => sum(past, k);
  return workbook([
    { name: 'Months', wide: [20, 16, 24, 16, 22, 18], freeze: 4, rows: [
      [{ v: `${S.settings.agency || 'KBP Agency'} revenue`, s: X.title }], [{ v: `From KBP HQ on ${M.day(t)}, ${t.slice(0, 4)}. It only counts what was logged. Add a row on the Money sheet and these months add themselves up again.`, s: X.note }], [],
      heads(['Month', 'Paid', 'Fees, refunds and costs', 'Kept', 'Still to come', 'If trials stay']),
      ...f.months.map((r, i) => { const n = from + i; return [{ v: serial(r.ym + '-01'), s: X.month }, $$(r.in, `SUMIFS(Money!$D:$D,Money!$C:$C,"${M.TYPES.in}",${span(n)})`), $$(r.in - r.kept, `B${n}-D${n}`), $$(r.kept, `SUMIFS(Money!$F:$F,${span(n)})`), $$(r.due), $$(r.trial)]; }),
      [{ v: 'Total', s: X.bold }, ...[r => r.in, r => r.in - r.kept, r => r.kept].map((k, i) => ({ v: d(tot(k)), s: X.sum, f: `SUM(${col(i + 1)}${from}:${col(i + 1)}${to})` })), ...[r => r.due, r => r.trial].map((k, i) => ({ v: d(sum(f.months, k)), s: X.sum, f: `SUM(${col(i + 4)}${from}:${col(i + 4)}${to})` }))]
    ] },
    { name: 'Money', wide: [15, 34, 16, 14, 12, 14, 26, 40], freeze: 1, rows: [
      heads(['Day', 'Who or what', 'Kind', 'Amount', 'Whop fee', 'Kept', 'How', 'Note']),
      ...recs.map((e, i) => { const n = i + 2, w = M.FEES.dispute / 100; return [on(e.date), who(e), M.TYPES[e.type], $$(e.a), e.f ? $$(e.f) : '', $$(s.gain(e), e.type === 'in' ? `D${n}-E${n}` : e.type === 'dispute' ? e.status === 'lost' ? `-${w}-D${n}` : '' : `-D${n}`), e.type === 'out' ? M.nameOf(M.CATS, e.cat) : M.nameOf(M.HOW, e.how), e.note || '']; })
    ] },
    { name: 'Clients', wide: [34, 14, 14, 14, 16, 16, 22], freeze: 1, rows: [
      heads(['Client', 'Status', 'A month', 'Paid so far', 'First paid', 'Last paid', 'Next payment']),
      ...f.people.map((r, i) => [r.c.name, r.on ? 'Paying' : r.trial ? 'Free trial' : r.c.status || '', $$(r.a), $$(r.p?.sum || 0, `SUMIFS(Money!$D:$D,Money!$B:$B,A${i + 2},Money!$C:$C,"${M.TYPES.in}")`), on(r.p?.first), on(r.p?.last), M.isDay(r.next) && (r.p || r.trial) ? on(r.next) : ''])
    ] }
  ]);
}
K.acts.rvFile = async () => {
  try { await K.cap.dl.save({ filename: `KBP revenue ${today()}.xlsx`, data: file() }); toast('Saved. It opens in Excel or Google Sheets.'); }
  catch (e) { if (e?.code !== 'declined') toast(e?.code === 'host_unavailable' ? 'This app can\'t save files. Open KBP HQ on a computer to download it.' : 'Couldn\'t save the file: ' + (e?.message || e?.code), true); }
};
K.rev = { figures, headline, file };
});
