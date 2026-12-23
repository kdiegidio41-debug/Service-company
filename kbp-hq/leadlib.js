/* KBP HQ lead helpers. No page, network or database code in here.
   Reads sheet and CSV rows into leads, works out each lead's time zone and business
   hours, and says when it is OK to call. app.js and outbound.js share this one copy. */
(root => {
'use strict';

const PEOPLE = ['Kris', 'Brody', 'Joey'];
const STATUSES = ['Not called', 'No answer', 'Call back', 'Emailed', 'Messaged', 'Replied', 'Booking call', 'Free trial', 'Sold', 'Not interested', 'Wrong number'];

const num = v => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : null; };
const digits = s => String(s || '').replace(/\D/g, '');
const pad = n => String(n).padStart(2, '0');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const safeUrl = u => (typeof u === 'string' && /^https:\/\//i.test(u.trim())) ? u.trim() : '';
const emailOk = e => /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(String(e || '').trim());
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const phoneKey = p => digits(p).slice(-10);
const leadKey = l => phoneKey(l.phone) || `${l.name || ''}|${l.town || ''}`.toLowerCase().replace(/[^a-z0-9|]/g, '');
const leadId = l => 'l' + hash(leadKey(l));

/* ---------- time zones ---------- */
const ZONES = [
  { k: 'ET', name: 'Eastern', tz: 'America/New_York' },
  { k: 'CT', name: 'Central', tz: 'America/Chicago' },
  { k: 'MT', name: 'Mountain', tz: 'America/Denver' },
  { k: 'AZ', name: 'Arizona', tz: 'America/Phoenix' },
  { k: 'PT', name: 'Pacific', tz: 'America/Los_Angeles' },
  { k: 'AK', name: 'Alaska', tz: 'America/Anchorage' },
  { k: 'HI', name: 'Hawaii', tz: 'Pacific/Honolulu' }
];
const ZONE = Object.fromEntries(ZONES.map(z => [z.k, z]));
const STATE_ZONE = {};
for (const [z, s] of Object.entries({
  ET: 'CT DE DC FL GA IN KY MA MD ME MI NC NH NJ NY OH PA RI SC VT VA WV', CT: 'AL AR IA IL KS LA MN MO MS ND NE OK SD TN TX WI',
  MT: 'CO ID MT NM UT WY', AZ: 'AZ', PT: 'CA NV OR WA', AK: 'AK', HI: 'HI'
})) for (const st of s.split(' ')) STATE_ZONE[st] = z;
const STATE_NAME = Object.fromEntries('Alabama AL,Alaska AK,Arizona AZ,Arkansas AR,California CA,Colorado CO,Connecticut CT,Delaware DE,Florida FL,Georgia GA,Hawaii HI,Idaho ID,Illinois IL,Indiana IN,Iowa IA,Kansas KS,Kentucky KY,Louisiana LA,Maine ME,Maryland MD,Massachusetts MA,Michigan MI,Minnesota MN,Mississippi MS,Missouri MO,Montana MT,Nebraska NE,Nevada NV,New Hampshire NH,New Jersey NJ,New Mexico NM,New York NY,North Carolina NC,North Dakota ND,Ohio OH,Oklahoma OK,Oregon OR,Pennsylvania PA,Rhode Island RI,South Carolina SC,South Dakota SD,Tennessee TN,Texas TX,Utah UT,Vermont VT,Virginia VA,Washington WA,West Virginia WV,Wisconsin WI,Wyoming WY'
  .split(',').map(x => [x.slice(0, -3).toLowerCase(), x.slice(-2)]));
/* states that keep two times: the towns that settle it, then an area code that sits in one half, then the state's bigger half */
const SPLIT = {
  TN: { ET: /knoxville|chattanooga|maryville|johnson city|kingsport|bristol|oak ridge|morristown|cleveland|sevierville|pigeon forge|gatlinburg|greeneville|farragut|lenoir city|alcoa|elizabethton|athens|hixson|ooltewah|powell|clinton|jefferson city|newport|loudon|dayton|seymour|kodak|dandridge|rogersville|jonesborough|soddy|signal mountain|collegedale|harriman|sweetwater|strawberry plains/, codes: { 423: 'ET', 865: 'ET' } },
  KY: { CT: /bowling green|owensboro|paducah|hopkinsville|henderson|madisonville|murray|glasgow|mayfield|russellville|princeton/, ET: /elizabethtown|radcliff|campbellsville|vine grove|hodgenville|brandenburg/, codes: { 270: 'CT', 364: 'CT' } },
  IN: { CT: /gary|hammond|merrillville|valparaiso|crown point|michigan city|la ?porte|portage|chesterton|munster|schererville|highland|dyer|st\.? john|hobart|griffith|evansville|newburgh|princeton|mount vernon|boonville|tell city/, codes: { 219: 'CT' } },
  FL: { CT: /pensacola|destin|fort walton|panama city|crestview|navarre|gulf breeze|niceville|milton|santa rosa beach|miramar beach|^pace$|cantonment|lynn haven|marianna|defuniak|shalimar|mary esther|chipley/, ET: /tallahassee|quincy|crawfordville|monticello|apalachicola/, codes: { 850: 'CT', 448: 'CT' } },
  TX: { MT: /el paso|horizon city|socorro|canutillo/, codes: { 915: 'MT' } },
  MI: { CT: /iron mountain|ironwood|menominee|kingsford|iron river/ },
  ND: { MT: /dickinson|bowman|hettinger|medora/ },
  SD: { MT: /rapid city|spearfish|sturgis|black hawk|box elder|custer|hot springs|deadwood|^lead$|belle fourche|hill city|summerset|piedmont|rapid valley/ },
  NE: { MT: /scottsbluff|gering|alliance|chadron|sidney|ogallala|kimball/ },
  KS: { MT: /goodland|sharon springs|tribune/ },
  ID: { PT: /coeur d|post falls|hayden|lewiston|moscow|sandpoint|rathdrum|kellogg|ponderay|bonners ferry|orofino|spirit lake/ },
  OR: { MT: /^ontario$|nyssa|^vale$/ },
  NV: { MT: /wendover|jackpot/ }
};
const AREA = {};
for (const [z, s] of Object.entries({
  ET: '201 202 203 207 212 215 216 220 223 227 229 231 234 239 240 248 252 260 267 269 272 276 283 301 302 304 305 313 315 317 321 324 326 329 330 332 336 339 347 351 352 363 380 386 401 404 407 410 412 413 419 423 434 440 443 445 463 470 472 475 478 484 502 508 513 516 517 518 540 551 561 567 570 571 574 582 585 586 603 606 607 609 610 614 616 617 631 640 645 646 656 667 678 680 681 686 703 704 706 716 717 718 724 727 728 732 734 740 743 754 757 762 765 770 771 772 774 781 786 802 803 804 810 812 813 814 821 826 828 835 838 839 843 845 848 854 856 857 859 860 862 863 864 865 878 904 906 908 910 912 914 917 919 929 930 934 937 941 943 947 948 954 959 973 978 980 984 989',
  CT: '205 210 214 217 218 219 224 225 228 235 251 254 256 262 270 274 281 308 309 312 314 316 318 319 320 325 327 331 334 337 346 353 361 364 402 405 409 414 417 430 432 447 448 464 469 479 501 504 507 512 515 531 534 539 557 563 572 573 580 601 605 608 612 615 618 620 629 630 636 641 651 659 660 662 682 689 701 708 712 713 715 726 730 731 737 763 769 773 779 785 806 815 816 817 830 832 847 850 870 872 901 903 913 918 920 931 936 938 940 945 952 956 972 975 979 985',
  MT: '208 303 307 385 406 435 505 575 719 720 748 801 915 970 983 986', AZ: '480 520 602 623 928',
  PT: '206 209 213 253 279 310 323 341 350 360 369 408 415 424 425 442 458 503 509 510 530 541 559 562 564 619 626 628 650 657 661 669 702 707 714 725 738 747 760 775 805 818 820 831 840 858 909 916 925 949 951 971', AK: '907', HI: '808'
})) for (const a of s.split(' ')) AREA[a] = z;
const areaZone = phone => { const d = phoneKey(phone); return d.length === 10 ? AREA[d.slice(0, 3)] || '' : ''; };
function stateOf(l) {
  const s = String(l.state || '').trim();
  if (STATE_ZONE[s.toUpperCase()]) return s.toUpperCase();
  if (STATE_NAME[s.toLowerCase()]) return STATE_NAME[s.toLowerCase()];
  const m = /(?:^|,\s*)([A-Z]{2})$/.exec(String(l.town || '').trim());
  return m && STATE_ZONE[m[1]] ? m[1] : '';
}
function zoneOf(l) {
  if (ZONE[l.tz]) return l.tz;
  const st = stateOf(l);
  if (!st) return areaZone(l.phone);
  const { codes = {}, ...towns } = SPLIT[st] || {}, town = String(l.town || '').toLowerCase().split(',')[0].trim();
  for (const [z, re] of Object.entries(towns)) if (town && re.test(town)) return z;
  return codes[phoneKey(l.phone).slice(0, 3)] || STATE_ZONE[st];
}

/* ---------- clocks ---------- */
const fmts = {}, clocks = {};
function zoneClock(k, at = new Date()) {
  const stamp = Math.floor(at.getTime() / 60000), hit = clocks[k];
  if (hit && hit.stamp === stamp) return hit.v;
  const f = fmts[k] || (fmts[k] = new Intl.DateTimeFormat('en-US', { timeZone: ZONE[k].tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
  const p = {}; for (const x of f.formatToParts(at)) p[x.type] = x.value;
  const v = { min: (+p.hour % 24) * 60 + +p.minute, ymd: `${p.year}-${p.month}-${p.day}` };
  clocks[k] = { stamp, v };
  return v;
}
/* minutes to add to a time in that zone to get this device's time */
function gap(k, at = new Date()) {
  let g = at.getHours() * 60 + at.getMinutes() - zoneClock(k, at).min;
  if (g > 720) g -= 1440; else if (g <= -720) g += 1440;
  return g;
}
const fmtMin = m => { const x = ((Math.round(m) % 1440) + 1440) % 1440, h = Math.floor(x / 60), mm = x % 60; return `${h % 12 || 12}${mm ? ':' + pad(mm) : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const fmtSpan = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + m % 60 + ' min' : ''}`;

/* ---------- business hours and when to call ---------- */
/* "'8:00 AM", "08:00:00", "8am" -> minutes; "24h" -> 'any'; anything else -> null */
function mins(t) {
  const s = String(t ?? '').trim().replace(/^'+/, '').toLowerCase();
  if (!s) return null;
  if (/^(24 ?h|open 24)/.test(s)) return 'any';
  const m = /^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])?\.?m?\.?$/.exec(s);
  if (!m || (!m[3] && m[2] == null)) return null;
  let h = +m[1]; const mm = +(m[2] || 0);
  if (h > 24 || mm > 59) return null;
  if (m[3]) h = h % 12 + (m[3] === 'p' ? 12 : 0);
  return (h * 60 + mm) % 1440;
}
const hhmm = m => m === 'any' ? '24h' : m == null ? '' : `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
/* the part of their day when a cold call is OK: inside their own hours, and never before 8 AM or
   after 8 PM where they are (several states end sales calls at 8). No hours listed: 8 to 5. */
const LEGAL = [480, 1200];
function windowOf(l) {
  const o = mins(l.open), c = mins(l.close);
  if (o === 'any' || c === 'any') return { from: LEGAL[0], to: LEGAL[1], any: true, cap: true };
  if (o == null || c == null) return { from: LEGAL[0], to: 1020, guess: true };
  const end = c <= o ? 1440 : c;
  return { from: clamp(o, ...LEGAL), to: clamp(end, ...LEGAL), cap: end > LEGAL[1] };
}
const seen = new WeakMap();
function callState(l, at = new Date()) {
  let x = seen.get(l);
  if (!x) {
    const z = zoneOf(l), w = windowOf(l);
    // no idea where they are: only 11 to 5 Eastern, when all of the lower 48 is in business hours
    if (!z) Object.assign(w, { from: Math.max(w.from, 660), to: Math.min(w.to, 1020) });
    x = { z: z || 'ET', known: !!z, w }; seen.set(l, x);
  }
  const min = zoneClock(x.z, at).min, g = gap(x.z, at), { from, to, guess, any, cap } = x.w;
  return { z: x.z, known: x.known, min, open: min >= from && min < to, left: min >= from && min < to ? to - min : 0, opensIn: min < from ? from - min : null, from: from + g, to: to + g, guess: !!guess, any: !!any, cap: !!cap };
}
/* when they're open: how long that lasts. Past 8 PM their time it's my cutoff, not their closing time */
const closes = c => c.cap ? `call by ${fmtMin(c.to)}` : `closes in ${fmtSpan(c.left)}`;
const nth = (y, m, dow, n) => { const d = new Date(y, m, 1); d.setDate(1 + ((dow - d.getDay() + 7) % 7) + (n - 1) * 7); return d.getDate(); };
function holiday(ymd) {
  const [y, m, d] = ymd.split('-').map(Number), md = ymd.slice(5);
  if (md === '01-01') return 'New Year\'s Day';
  if (md === '07-04') return 'July 4th';
  if (md === '12-25') return 'Christmas';
  if (m === 11 && d === nth(y, 10, 4, 4)) return 'Thanksgiving';
  if (m === 9 && d === nth(y, 8, 1, 1)) return 'Labor Day';
  if (m === 5 && new Date(y, 4, d).getDay() === 1 && d > 24) return 'Memorial Day';
  return '';
}
/* '' when cold calls are fine that day, else the reason they aren't */
const noCalls = ymd => holiday(ymd) || (new Date(ymd + 'T12:00:00').getDay() === 0 ? 'Sunday' : '');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/* n days from now, moved to the next weekday that isn't a holiday */
function workday(n, from = new Date()) {
  const d = new Date(from); d.setDate(d.getDate() + n);
  for (let i = 0; i < 10; i++) {
    const s = ymd(d);
    if (d.getDay() % 6 && !holiday(s)) return s;
    d.setDate(d.getDate() + 1);
  }
}

/* ---------- what a history entry says about a call ---------- */
const OUTCOMES = [['none', /^(No answer|Left voicemail|Left a voicemail)/i], ['booked', /^Book(ed|ing call)/i], ['back', /^Call back/i], ['no', /^Not interested/i], ['wrong', /^Wrong number/i], ['talked', /^Talked/i]];
/* people we're already talking with. A call nobody answers never puts one of them back with the cold leads */
const WARM = ['Replied', 'Call back', 'Booking call', 'Free trial', 'Sold'];
const isWarm = l => WARM.includes(l?.status);
const isClient = l => /^(Free trial|Sold)$/.test(l?.status || '');
/* tries in a row nobody picked up, since we last heard from them. After REST of them a cold lead rests for a month and a warm one for a week */
const REST = 4;
const HEARD = /^(Replied|Answered on Facebook|Booked|Moved their booked call|Meeting set|Status: Replied|Status set to (Replied|Booking call)|[^:]{1,24}: status (Replied|Call back|Booking call))/;
function tries(l) {
  let n = 0;
  for (const x of l.log || []) { const o = outcome(x.text); if (o === 'none') n++; else if (o || HEARD.test(x.text)) break; }
  return n;
}
const retry = (l, voicemail) => workday(tries(l) + 1 >= REST ? (isWarm(l) ? 7 : 30) : voicemail ? 3 : 2);
/* true when a missed call set the day they come back, and nobody has picked another since */
function onRetry(l) {
  const x = (l.log || []).find(e => outcome(e.text));
  return !!x && !!l.next && !l.nextAt && outcome(x.text) === 'none' && [2, 3, 7, 30].some(n => workday(n, new Date(x.at)) === l.next);
}
/* the day they come back, or the time we agreed on, is still to come */
const ahead = (l, at = new Date()) => { const d = ymd(at); return !!l?.next && (l.next > d || (l.next === d && !!l.nextAt && l.nextAt > `${pad(at.getHours())}:${pad(at.getMinutes())}`)); };
/* what a call nobody answered does to a lead. A warm one stays what it is, and so does a day or a meeting still to come */
function missed(l, voicemail) {
  if (!isWarm(l)) return { status: 'No answer', next: retry(l, voicemail), nextAt: '' };
  const keep = ahead(l) || l.status === 'Sold'; // a paying client is followed up on their own page
  return { status: l.status, next: keep ? l.next || '' : retry(l, voicemail), nextAt: keep ? l.nextAt || '' : '' };
}
/* '' when it wasn't a call. "Called: …" comes from the call buttons, "Status: …" from someone changing the status by hand */
function outcome(text) {
  const m = /^(Called|Status): (.+)$/s.exec(String(text || '')); if (!m) return '';
  return OUTCOMES.find(([, re]) => re.test(m[2]))?.[0] || (m[1] === 'Called' ? 'talked' : '');
}
const answered = o => o === 'booked' || o === 'back' || o === 'no' || o === 'talked';

/* ---------- never-call rules ("PA: window, pressure wash" on the Setup tab, one per line) ---------- */
const parseSkip = text => String(text || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
  const m = /^([A-Za-z]{2}|\*|all)\s*:\s*(.*)$/i.exec(s), st = m && !/^(\*|all)$/i.test(m[1]) ? m[1].toUpperCase() : '';
  const words = (m ? m[2] : s).split(',').map(w => w.trim().toLowerCase()).filter(w => w && !/^(\*|all|everything)$/.test(w));
  return { st, words, all: !!st && !words.length }; // a state and nothing else: the whole state
}).filter(r => r.all || r.words.length);
function skipped(l, rules) {
  if (!rules.length) return false;
  const t = `${l.name || ''} ${l.trade || ''}`.toLowerCase().replace(/[-_]/g, ' '), st = stateOf(l);
  return rules.some(r => (!r.st || r.st === st) && (r.all || r.words.some(w => t.includes(w))));
}

/* The sheet's contact names were picked out of reviews by a script, and some aren't names:
   "Everything (in 2 reviews)". Better to ask for the owner than for Everything. */
const NOT_NAMES = new Set('christmas everything everyone everybody someone somebody anyone nobody mount lego pats they their them these those this that there the our your his her have had has with when what where which from very really highly great good best super amazing awesome excellent fantastic wonderful professional quick fast thanks thank please owner manager scheduling service services team crew company business google yelp facebook house home yard lawn tree pool window windows truck garage car detail pressure power monday tuesday wednesday thursday friday saturday sunday january february march july september october november december thanksgiving halloween easter'.split(' '));
const askName = ask => { const s = String(ask || '').trim(); return NOT_NAMES.has(s.split(/[\s(,]/)[0].toLowerCase()) ? '' : s; };

/* ---------- rows from the leads sheet or a CSV ---------- */
function cellVal(c) {
  if (c == null) return null;
  if (typeof c !== 'object') return c;
  if ('markdown' in c) return String(c.markdown);
  if ('number' in c) return c.number;
  if ('time' in c) return c.time;
  if ('date' in c) return c.date;
  if ('dateTime' in c) return c.dateTime;
  if ('value' in c) return cellVal(c.value);
  if ('name' in c) return c.name;
  return null;
}
const HEAD = [
  ['name', /^(business|business name|company|name)$/], ['phone', /^phone/], ['status', /^status/], ['reviews', /^(reviews|review count|google reviews)/],
  ['rating', /^(rating|stars)/], ['town', /^(town|location|city)/], ['state', /^state$/], ['trade', /^(trade|industry|category|type)/], ['why', /^why/],
  ['notes', /^notes/], ['askFor', /^(ask for|contact|owner name)/], ['maps', /^(maps|map|google maps)/], ['opens', /^opens/], ['closes', /^closes/],
  ['zone', /^(time ?zone|tz)$/], ['email', /^e-?mail/], ['website', /^(website|site|url)/], ['owner', /^(owner|assigned|rep)$/]
];
function rowsToLeads(rows, source) {
  let map = null, owner = '', pa = false;
  const out = [];
  for (const raw of rows) {
    const r = raw.map(cellVal);
    const filled = r.filter(v => v != null && String(v).trim() !== '');
    if (!filled.length) continue;
    const who = /^\s*(kris|brody|joey)\b/i.exec(String(filled[0]));
    if (who && filled.length <= 2) { owner = who[1][0].toUpperCase() + who[1].slice(1).toLowerCase(); continue; }
    const lower = r.map(v => String(v ?? '').toLowerCase().replace(/[^a-z' ()-]/g, '').trim());
    if (lower.some(x => /^(business|business name|company)$/.test(x))) {
      map = {}; pa = lower.some(x => /^opens.*\(pa time\)/.test(x));
      lower.forEach((h, i) => { const hit = HEAD.find(([, re]) => re.test(h)); if (hit && !(hit[0] in map)) map[hit[0]] = i; });
      continue;
    }
    if (!map || map.name == null) continue;
    const g = k => map[k] != null ? r[map[k]] : null, s = (k, n) => String(g(k) ?? '').trim().slice(0, n);
    const name = s('name', 120); if (!name) continue;
    let town = s('town', 60), state = s('state', 20);
    const tm = /^(?:(.*?),\s*)?([A-Z]{2})$/.exec(town);
    if (tm && STATE_ZONE[tm[2]]) { town = tm[1] || ''; state = tm[2]; }
    const mapsRaw = String(g('maps') ?? ''), mu = /\((https:\/\/[^)\s]+)\)/.exec(mapsRaw) || /(https:\/\/\S+)/.exec(mapsRaw);
    const o = s('owner', 20).toLowerCase();
    const l = {
      name, phone: s('phone', 30), status: STATUSES.includes(s('status', 30)) ? s('status', 30) : 'Not called', reviews: num(g('reviews')), rating: num(g('rating')), town, state,
      trade: s('trade', 60), why: s('why', 400), notes: s('notes', 2000), askFor: askName(s('askFor', 80)), maps: mu ? mu[1] : '',
      email: emailOk(g('email')) ? String(g('email')).trim() : '', website: safeUrl(String(g('website') ?? '')),
      owner: PEOPLE.find(p => p.toLowerCase() === o) || owner || '', source
    };
    l.tz = zoneOf(l);
    /* "(PA time)" columns were shifted by the sheet's own time zone label, so shift back by that same label */
    const back = /(\d+)\s*hrs?\b/i.exec(String(g('zone') ?? '')), off = pa && back ? +back[1] * 60 : 0;
    const local = v => { const m = mins(v); return typeof m === 'number' ? (m - off + 1440) % 1440 : m; };
    l.open = hhmm(local(g('opens'))); l.close = hhmm(local(g('closes')));
    out.push(l);
  }
  return out;
}

/* ---------- packs: a night's leads saved as one document ----------
   Hundreds of untouched leads arrive every night. Each batch is one document in `stock`;
   a lead only gets its own document in `leads` once someone works it. */
const KEEP = ['name', 'phone', 'askFor', 'trade', 'reviews', 'rating', 'town', 'state', 'tz', 'open', 'close', 'maps', 'owner', 'email', 'website', 'why', 'notes'];
const slim = l => Object.fromEntries(KEEP.filter(k => l[k] != null && l[k] !== '').map(k => [k, l[k]]));
function pack(list, meta, max = 200000) {
  const out = []; let cur = null, size = 0;
  for (const l of list) {
    const s = slim(l), n = JSON.stringify(s).length * 1.1;
    if (!cur || size + n > max) { cur = { ...meta, leads: [] }; out.push(cur); size = 0; }
    cur.leads.push(s); size += n;
  }
  return out;
}
function unpack(doc, id) {
  if (!Array.isArray(doc?.leads)) return [];
  return doc.leads.filter(l => l && l.name).map(l => ({ ...l, askFor: askName(l.askFor), id: leadId(l), status: 'Not called', source: String(doc.label || 'Leads'), createdAt: num(doc.at) || 0, packed: id }));
}
const tabDay = (name, now = new Date()) => {
  const m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i.exec(String(name || '')); if (!m) return '';
  const mo = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3; let y = now.getFullYear();
  const d = new Date(y, mo, +m[2]); if (d - now > 180 * 864e5) y--; else if (now - d > 180 * 864e5) y++;
  return `${y}-${pad(mo + 1)}-${pad(+m[2])}`;
};

root.KBP_LIB = {
  PEOPLE, STATUSES, ZONES, ZONE, num, digits, hash, phoneKey, leadKey, leadId, stateOf, areaZone, zoneOf, zoneClock, gap, fmtMin, fmtSpan, mins, hhmm, windowOf, callState, closes, outcome, answered, REST, tries, retry, isWarm, isClient, onRetry, ahead, missed,
  holiday, noCalls, workday, parseSkip, skipped, askName, cellVal, rowsToLeads, slim, pack, unpack, tabDay, STATE_NAME
};
})(typeof window === 'undefined' ? globalThis : window);
