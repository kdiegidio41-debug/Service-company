/* What to bring to a cold call with a realtor: an ad for homeowners in their own town, with their name on it. "Can I text
   it to you?" is easier to say yes to than a meeting, it works when they're busy, and the meeting is then about something
   they have seen.
   No AI and no cost: three ads that were written once, filled in with the town and the name, and drawn here as one
   picture the way it would look in the feed. There's no number and no promise in it, because nobody has checked one.
   A module for app.js, loaded before outbound.js and texts.js, which show it on the call card and with the text. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function townad(K) {
'use strict';
const { S, LIB, esc, toast } = K;
const A = { big: '' }, memo = new Map();

/* the season an ad that starts in a few weeks would talk about */
const season = (m = new Date().getMonth()) => m < 3 || m > 9 ? 'this spring' : m < 6 ? 'this summer' : 'this fall';
const ADS = [
  { big: t => `What would your ${t}home sell for?`, foot: 'Find out for free',
    small: w => `A website guesses without ever seeing your kitchen. ${w} comes by, looks at the house and shows you what homes near you just sold for. It's free, and you don't have to sell.` },
  { big: t => `Thinking about selling your ${t}home ${season()}?`, foot: 'Get a free plan for your house',
    small: w => `The weeks before the sign goes up decide a lot: what to fix, what to leave alone, what to ask. ${w} walks through the house with you and writes you a plan. It's free, and you don't have to list.` },
  { big: t => t ? `See what ${t}homes are really selling for` : 'See what homes near you are really selling for', foot: 'Get the free list',
    small: w => `Which homes near you sold, what they went for and how long they took. ${w} puts the list together and sends it to you. It's free.` }
];
/* "Angela Pham, RE/MAX Action First" is Angela Pham and the brokerage. "Team TLC (Lisa Carroll)" is Team TLC. The person
   to ask for does the visit, unless that's two people or nobody we know */
function names(l) {
  const [name, ...rest] = String(l.name || '').replace(/\s*\([^)]*\)/g, '').trim().split(/\s*,\s*/), ask = String(l.askFor || '').replace(/\s*\([^)]*\)/g, '').trim();
  return { name, who: /^\p{L}[\p{L}'’.-]*(?: [\p{L}'’.-]+){1,3}$/u.test(ask) && !/ (or|and) /i.test(ask) ? ask : name, broker: String(l.broker || rest.join(', ')).trim().slice(0, 60) };
}
const has = l => !!l?.name && LIB.isEstate(l);
function ad(l) {
  const n = names(l), town = String(l.town || '').trim(), x = ADS[parseInt(LIB.hash(LIB.leadId(l)), 36) % ADS.length];
  return { ...n, town, big: x.big(town ? town + ' ' : ''), small: x.small(n.who), foot: x.foot };
}
/* what to say on the phone */
const ask = l => `I've got an ad ready for homeowners ${l.town ? `in ${l.town}` : 'where you sell'}, with your name on it. Can I text it to you?`;
const words = l => { const a = ad(l); return `${a.big} ${a.small}`; };

/* ---------- the picture, 4:5 like a post in the feed ---------- */
const HEAD = '"Inter Tight",Inter,sans-serif', BODY = 'Inter,sans-serif';
function wrap(x, text, font, w) {
  x.font = font; const out = []; let l = '';
  for (const q of text.split(' ')) { const n = l ? `${l} ${q}` : q; if (l && x.measureText(n).width > w) { out.push(l); l = q; } else l = n; }
  return [...out, l];
}
/* one line that always fits: smaller first, and cut off only after that */
function fit(x, text, font, size, min, w) {
  let s = size; x.font = font(s); while (s > min && x.measureText(text).width > w) x.font = font(s -= 2);
  let t = text; while (t.length > 3 && x.measureText(t).width > w) t = `${t.slice(0, -2).trimEnd()}…`;
  return t;
}
function paint(l) {
  const a = ad(l), cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), P = 56, ink = '#15181a', soft = '#5f6668';
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
  // who it's from
  x.fillStyle = '#12211c'; x.beginPath(); x.arc(P + 50, 102, 50, 0, 7); x.fill();
  x.fillStyle = '#f6f1e6'; x.font = `700 40px ${HEAD}`; x.textAlign = 'center';
  x.fillText(a.name.replace(/^(the|team) /i, '').split(/[\s&+]+/).filter(q => /^\p{L}/u.test(q)).slice(0, 2).map(q => q[0].toUpperCase()).join('') || 'A', P + 50, 116);
  x.textAlign = 'left'; x.fillStyle = ink; x.fillText(fit(x, a.name, s => `700 ${s}px ${BODY}`, 40, 30, W - 2 * P - 128), P + 128, 94);
  x.fillStyle = soft; x.font = `400 31px ${BODY}`; x.fillText('Sponsored', P + 128, 138);
  // what it says
  const body = wrap(x, a.small, `400 37px ${BODY}`, W - 2 * P); x.fillStyle = ink; body.forEach((t, i) => x.fillText(t, P, 224 + i * 53));
  // the picture in it, with one quiet roof line
  const top = 224 + (body.length - 1) * 53 + 44, foot = H - 176, h = foot - top;
  x.save(); x.beginPath(); x.rect(0, top, W, h); x.clip(); x.fillStyle = '#12211c'; x.fillRect(0, top, W, h);
  x.fillStyle = '#1a2f27'; x.beginPath(); x.moveTo(-40, foot); x.lineTo(-40, foot - h * .2); x.lineTo(W * .58, foot - h * .74); x.lineTo(W + 260, foot - h * .1); x.lineTo(W + 260, foot); x.closePath(); x.fill(); x.restore();
  const line = a.town && a.town.length < 17 ? a.big.replace(a.town, a.town.replace(/ /g, '\u00a0')) : a.big; // San Diego stays on one line
  let s = 148, big = wrap(x, line, `700 ${s}px ${HEAD}`, W - 2 * P - 40); const tall = () => big.length * s * 1.06;
  while (s > 60 && (big.length > 5 || tall() > h - 120 || big.some(t => x.measureText(t).width > W - 2 * P - 40))) big = wrap(x, line, `700 ${s -= 4}px ${HEAD}`, W - 2 * P - 40);
  x.fillStyle = '#f6f1e6'; big.forEach((t, i) => x.fillText(t, P, top + (h - tall()) / 2 + s * .82 + i * s * 1.06));
  // the line under it. Most states want the brokerage in the ad, so its place is there from the start
  x.fillStyle = '#eff2f1'; x.fillRect(0, foot, W, H - foot); const bw = 262, room = W - 2 * P - bw - 32;
  x.fillStyle = soft; x.fillText(fit(x, a.broker || 'Your brokerage\'s name and number', s2 => `400 ${s2}px ${BODY}`, 30, 26, room), P, foot + 74);
  x.fillStyle = ink; x.fillText(fit(x, a.foot, s2 => `700 ${s2}px ${BODY}`, 38, 30, room), P, foot + 122);
  x.fillStyle = '#d9dfdc'; x.beginPath(); x.roundRect ? x.roundRect(W - P - bw, foot + 44, bw, 88, 16) : x.rect(W - P - bw, foot + 44, bw, 88); x.fill();
  x.fillStyle = ink; x.font = `700 34px ${BODY}`; x.textAlign = 'center'; x.fillText('Learn more', W - P - bw / 2, foot + 100);
  return cv;
}
/* The same picture stays the same address, so a redraw of the page doesn't make it flicker */
function pic(l) {
  const a = ad(l), k = [a.name, a.who, a.broker, a.big].join('|');
  if (!memo.has(k)) { if (memo.size > 40) memo.delete(memo.keys().next().value); memo.set(k, paint(l).toDataURL('image/jpeg', .9)); }
  return memo.get(k);
}
/* '' when this browser can't draw it. The card has to work either way */
const img = l => { let src = ''; try { src = pic(l); } catch (e) { console.warn('The ad could not be drawn.', e); } const a = ad(l); return src && `<img src="${src}" width="1080" height="1350" decoding="sync" alt="${esc(`The ad for ${a.name}: ${a.big} ${a.small}`)}">`; };

/* ---------- on the call card ---------- */
function give(l) {
  const on = A.big === l.id, im = img(l);
  return `<div class="obsay givepic${on || !im ? ' big' : ''}">${im && `<button class="townpic" data-act="taBig" data-id="${esc(l.id)}" aria-expanded="${on}" aria-label="${on ? 'Make the ad smaller' : 'See the ad bigger'}">${im}</button>`}
    <div><p class="jclab">Bring this</p><p>“${esc(ask(l))}”</p><p class="small">Also when they're busy. ${!im ? `The ad says: ${esc(words(l))}` : on ? 'Tap the ad to make it small again.' : 'Tap the ad to read it.'}</p></div></div>`;
}
/* ---------- with the text, once they said yes ---------- */
const attach = l => !img(l) ? '' : `<div class="withpic"><div class="townpic">${img(l)}</div><div><p><b>Send the picture with it</b></p><p class="small mute">Hold it to copy it, then paste it into the text. Or save it and add it there.</p><button class="sm" data-act="taSave" data-id="${esc(l.id)}" ${K.cap.dl ? '' : 'disabled'}>Save picture</button></div></div>`;

Object.assign(K.acts, {
  taBig: d => { A.big = A.big === d.id ? '' : d.id; K.refresh(); },
  taSave: async d => {
    const l = S.leads[d.id]; if (!l || !K.cap.dl) return;
    try { await K.cap.dl.save({ filename: `Ad for ${ad(l).name.replace(/[^\p{L}\d .&-]/gu, '').slice(0, 60)}.jpg`, data: await new Promise(r => paint(l).toBlob(r, 'image/jpeg', .92)) }); toast('Saved.'); }
    catch (e) { if (e?.code !== 'declined') toast('Couldn\'t save it: ' + (e?.message || e?.code), true); }
  }
});
/* drawn again once the real typefaces are there */
Promise.all([`700 100px "Inter Tight"`, '700 40px Inter', '400 37px Inter'].map(f => document.fonts.load(f))).then(() => { memo.clear(); K.refresh(); }, () => {});
K.townAd = { has, ask, words, give, attach, ad };
});
