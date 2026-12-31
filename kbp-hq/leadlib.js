/* KBP HQ lead helpers. No page, network or database code in here.
   Reads sheet and CSV rows into leads, works out each lead's time zone and business
   hours, says when it is OK to call, how well ads would fit them, and who to write to on
   Facebook next. The app and the runs that work while it's closed share this one copy. */
(root => {
'use strict';

const PEOPLE = ['Kris'], ME = PEOPLE[0]; // one person runs this. History can still name others, so names stay on what was logged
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
   after 8 PM where they are (several states end sales calls at 8). No hours listed: 8 to 5, and 8 to 7 for
   real estate agents, who work evenings. */
const LEGAL = [480, 1200], ESTATE = /real ?estate|realt(or|y)/i, isEstate = l => ESTATE.test(l?.trade || l?.name || '');
function windowOf(l) {
  const o = mins(l.open), c = mins(l.close);
  if (o === 'any' || c === 'any') return { from: LEGAL[0], to: LEGAL[1], any: true, cap: true };
  if (o == null || c == null) return { from: LEGAL[0], to: isEstate(l) ? 1140 : 1020, guess: true };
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
const HEARD = /^(Replied|Answered on Facebook|Answered by text|Texted you first|Said yes to a text|Booked|Moved their booked call|Meeting set|Status: Replied|Status set to (Replied|Booking call)|[^:]{1,24}: status (Replied|Call back|Booking call))/;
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
/* In California a caller who offers something below its regular price has to register with the state and post a bond first
   (Business and Professions Code 17511.1). So the free month stays out of a cold call there, and comes up when we meet */
const noFree = l => !!l && stateOf(l) === 'CA';
const askName = ask => { const s = String(ask || '').trim(); return NOT_NAMES.has(s.split(/[\s(,]/)[0].toLowerCase()) ? '' : s; };

/* who to ask for, as they'd be greeted: "Tommy (owner)" is Tommy, and "there" when nobody knows */
function firstName(l) {
  const f = String(l.askFor || l.ownerName || '').trim().split(/[\s(,]/)[0];
  return /^[A-Za-z][a-z'-]{1,}$/.test(f) ? f : 'there';
}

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
  let map = null, pa = false;
  const out = [];
  for (const raw of rows) {
    const r = raw.map(cellVal);
    const filled = r.filter(v => v != null && String(v).trim() !== '');
    if (!filled.length) continue;
    const lower = r.map(v => String(v ?? '').toLowerCase().replace(/[^a-z' ()-]/g, '').trim());
    if (lower.some(x => /^(business|business name|company)$/.test(x))) {
      map = {}; pa = lower.some(x => /^opens.*\(pa time\)/.test(x));
      lower.forEach((h, i) => { const hit = HEAD.find(([, re]) => re.test(h)); if (hit && !(hit[0] in map)) map[hit[0]] = i; });
      continue;
    }
    if (!map || map.name == null) continue;
    if (filled.length <= 2 && Object.keys(map).length > 2 && (filled.length === 1 || /\bleads?\b/i.test(String(filled[0])))) continue; // a heading between rows, such as "KRIS — 100 leads"
    const g = k => map[k] != null ? r[map[k]] : null, s = (k, n) => String(g(k) ?? '').trim().slice(0, n);
    const name = s('name', 120); if (!name) continue;
    let town = s('town', 60), state = s('state', 20);
    const tm = /^(?:(.*?),\s*)?([A-Z]{2})$/.exec(town);
    if (tm && STATE_ZONE[tm[2]]) { town = tm[1] || ''; state = tm[2]; }
    const mapsRaw = String(g('maps') ?? ''), mu = /\((https:\/\/[^)\s]+)\)/.exec(mapsRaw) || /(https:\/\/\S+)/.exec(mapsRaw);
    const l = {
      name, phone: s('phone', 30), status: STATUSES.includes(s('status', 30)) ? s('status', 30) : 'Not called', reviews: num(g('reviews')), rating: num(g('rating')), town, state,
      trade: s('trade', 60), why: s('why', 400), notes: s('notes', 2000), askFor: askName(s('askFor', 80)), maps: mu ? mu[1] : '',
      email: emailOk(g('email')) ? String(g('email')).trim() : '', website: safeUrl(String(g('website') ?? '')),
      owner: ME, source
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
  return doc.leads.filter(l => l && l.name).map(l => ({ ...l, askFor: askName(l.askFor), owner: ME, id: leadId(l), status: 'Not called', source: String(doc.label || 'Leads'), createdAt: num(doc.at) || 0, packed: id }));
}
/* Every lead, put together the same way everywhere. Untouched ones come out of the nightly batches in
   `stock`. The worked ones have their own document and win over the batch copy. */
/* The newest 14 nightly batches, and every small one: a weekday's research adds about 15 leads, and those must
   not push anybody out */
function fromStock(stock, skip) {
  const rules = parseSkip(skip), map = {}; let n = 0, big = 0;
  for (const p of Object.values(stock).sort((a, b) => String(b.day || '').localeCompare(String(a.day || ''))).filter(p => (p.leads || []).length <= 40 || big++ < 14).reverse())
    for (const l of unpack(p, p.id)) { if (skipped(l, rules)) n++; else map[l.id] = l; }
  return { map, n };
}
/* What the research run found (`prep`) fills in blanks: owner, email, website, what to say and the first
   line of an email. The booking agents also leave a whole email there, which waits for an OK. `owners`
   were looked up for Facebook: their page and a message for each (`fbp`). `none` have no page we could find.
   A batch of kind "mail" can also hold businesses that are new to us. Those become leads (`found`).
   A lead marked `first` goes ahead of the other researched ones until somebody has called it. */
function withWorked(map, worked, prep, skip) {
  const m = { ...map }, s = (v, n) => String(v ?? '').trim().slice(0, n), rules = parseSkip(skip);
  for (const [id, l] of Object.entries(worked)) { if (l.gone) delete m[id]; else m[id] = l; }
  for (const d of Object.values(prep).sort((a, b) => (num(a.at) || 0) - (num(b.at) || 0))) {
    const at = num(d.at) || 0, each = (list, f) => { for (const p of Array.isArray(list) ? list : []) { const id = p?.phone ? leadId(p) : '', l = m[id]; if (l) m[id] = { ...l, ...f(p, l) }; } };
    if (d.kind === 'mail') for (const p of Array.isArray(d.leads) ? d.leads : []) {
      const id = p?.name && p.phone ? leadId(p) : ''; if (!id || m[id] || worked[id] || !emailOk(p.email)) continue;
      const l = { id, name: s(p.name, 120), phone: s(p.phone, 30), trade: s(p.trade, 60), town: s(p.town, 60), state: s(p.state, 20), fb: fbPage(p.facebook), status: 'Not called', source: 'Found for email', createdAt: at, packed: d.id || 'mail', found: d.id || 'mail' };
      if (!skipped(l, rules)) m[id] = l;
    }
    each(d.leads, (p, l) => {
      const mail = s(p.subject, 160) && s(p.body, 3000) ? { subject: s(p.subject, 160), body: s(p.body, 3000), src: safeUrl(p.emailSource), at } : l.prep?.mail;
      return { askFor: l.askFor || askName(s(p.owner, 80)), website: l.website || safeUrl(p.website), email: l.email || (emailOk(p.email) ? s(p.email, 120) : ''), alive: l.alive || (['active', 'unclear', 'closed'].includes(p.alive) ? p.alive : ''),
        opener: l.opener || s(p.line, 300), prep: { at, facts: s(p.facts, 500), opener: s(p.opener, 500), ...(mail ? { mail } : {}), ...(p.first === true || l.prep?.first ? { first: true } : {}) } };
    });
    let i = 0;
    each(d.owners, (p, l) => {
      const url = fbPage(p.facebook); i++; if (!url || at <= (num(l.fbno) || 0) || at < (num(l.fbp?.at) || 0)) return {};
      return { fb: fbPage(l.fb) || url, ...(!l.email && emailOk(p.email) ? { email: s(p.email, 120) } : {}), fbp: { url, page: s(p.page, 100), match: p.match === 'phone' ? 'phone' : 'town', about: s(p.about, 160), msg: s(p.message, 900), again: s(p.again, 500), for: s(d.for, 20), at, i } };
    });
    each(d.none, (p, l) => ({ ...(at > (num(l.fbno) || 0) ? { fbno: at } : {}), ...(p.closed === true && !l.alive ? { alive: 'closed' } : {}) }));
  }
  return m;
}

/* ---------- how well Meta ads would fit them, 0 to 100 ----------
   Does one job pay for the ads, and will a stranger who sees the ad trust the reviews?
   Businesses with no reviews are the hard sell here. */
const HIGH = /roof|hvac|heat|cool|plumb|electric|remodel|kitchen|bath|landscap|lawn|tree|paint|pest|garage|fence|deck|pool|solar|concrete|paving|mason|siding|gutter|window|floor|clean|junk|pressure|power ?wash|handyman|contract|build|auto|detail|chiro|dent|spa|salon|barber|vet|groom|mov/i;
/* trades where one job is worth enough that a couple of sales can cover our fee and the ad budget */
const BIG = /roof|hvac|heating|cooling|furnace|plumb|electric|remodel|kitchen|bath|cabinet|landscap|hardscap|\btree|paint|fenc|\bdeck|patio|\bpool|solar|concrete|paving|asphalt|mason|siding|garage|epoxy|floor|foundation|waterproof|restor|insulat|build|construct|contractor|\bmov(er|ing)|junk|pest|extermin|wildlife|ceramic|coating|septic|\bdent(al|ist)|real ?estate|realt(or|y)/i;
const adTrade = l => BIG.test(`${l.trade || ''} ${l.name || ''}`);
/* Somebody who sells homes has another yardstick: how many a year (`sold`), because one more sale has to carry a fee and an ad
   budget. Around 30 to 100 is best. Above that they tend to have people for marketing, and under 15 it gets tight, unless the
   homes are expensive (`price`). A team can call a new name back while its leader shows a house, and somebody who mostly helps
   buyers (`buy`, `sell`) has the most room for more sellers */
const isTeam = l => /\b(team|group)\b/i.test(`${l.trade || ''} ${l.name || ''}`);
const soldPoints = l => { const n = num(l.sold), e = n * (num(l.price) >= 7e5 ? 1.5 : 1); return n == null ? 12 : e < 10 ? 2 : e < 15 ? 12 : e < 20 ? 22 : e < 30 ? 32 : e <= 100 ? 40 : e <= 150 ? 30 : e <= 200 ? 18 : 6; };
function score(l) {
  if (l.alive === 'closed') return 0;
  const r = num(l.reviews), g = num(l.rating), estate = isEstate(l);
  let s = estate ? soldPoints(l) + (isTeam(l) ? 14 : 5) + (num(l.sell) >= 5 && num(l.buy) >= num(l.sell) ? 6 : 0) : adTrade(l) ? 24 : HIGH.test(l.trade || '') ? 14 : 8;
  s += estate ? (r == null ? 8 : r < 10 ? 2 : r < 25 ? 7 : 14)
    : r == null ? 12 : r < 10 ? 4 : r < 25 ? 12 : r < 40 ? 18 : r < 150 ? 28 : r < 400 ? 22 : 10; // the very big ones have an agency
  s += g == null ? 7 : g >= 4.7 ? 16 : g >= 4.4 ? 12 : g >= 4 ? 5 : 0;
  s += l.alive === 'active' ? 12 : l.alive === 'unclear' ? 3 : 7;
  if (digits(l.phone).length >= 10) s += 6;
  if (emailOk(l.email)) s += 4;
  s += l.adSt === 'none' ? 8 : l.adSt === 'running' ? 5 : 3;
  return Math.min(estate && soldPoints(l) < 20 ? 65 : 100, Math.round(s)); // good reviews don't make up for sales that are too few, or that nobody knows
}

/* ---------- a business's Facebook page ---------- */
const FB_NOT = new Set('about ads business category dialog directory events friends gaming groups hashtag help home home.php l.php legal login login.php marketplace media messages notes pages people permalink.php photo photo.php photos plugins policies policy privacy profile.php public reel reels search settings share sharer sharer.php stories story.php terms video video.php videos watch'.split(' '));
/* the page's own address, out of a link to it or to something on it. '' when it isn't a page */
function fbPage(u) {
  let x; try { x = new URL(String(u || '').trim().replace(/^http:/i, 'https:')); } catch { return ''; }
  if (x.protocol !== 'https:' || !/^((www|m|web|mbasic|touch|[a-z]{2}-[a-z]{2})\.)?facebook\.com$/.test(x.hostname)) return '';
  const at = p => 'https://www.facebook.com/' + p, id = v => /^\d{8,20}$/.test(v || ''), p = x.pathname.split('/').filter(Boolean), ok = v => /^[\w.%-]{1,160}$/.test(v || '');
  if (p[0] === 'pg') p.shift();
  const a = (p[0] || '').toLowerCase();
  if (a === 'profile.php') return id(x.searchParams.get('id')) ? at('profile.php?id=' + x.searchParams.get('id')) : '';
  if (a === 'people') return id(p[2]) && ok(p[1]) ? at(`people/${p[1]}/${p[2]}`) : '';
  if (a === 'p') return ok(p[1]) && /-\d{8,20}$/.test(p[1]) ? at('p/' + p[1]) : '';
  if (a === 'pages') { const n = /(?:^|-)(\d{8,20})$/.exec(p[p.length - 1]); return n ? at(n[1]) : ''; }
  return !a || FB_NOT.has(a) || !/^[\w.-]{3,120}$/.test(p[0]) ? '' : at(p[0]);
}
/* the name Messenger knows them by: the page's short name, or its number when it never picked one */
function fbChat(u) {
  const p = fbPage(u); if (!p) return null;
  const n = /[=/-](\d{8,20})$/.exec(p);
  return n ? { id: n[1], num: true } : { id: p.slice(p.lastIndexOf('/') + 1), num: false };
}
/* Meta's own link to a page's chat, with the words already in the box. A person still presses send */
const fbLink = (u, text) => { const c = fbChat(u); return c ? `https://m.me/${c.id}${text ? '?text=' + encodeURIComponent(text) : ''}` : ''; };

/* ---------- who to write to on Facebook next ---------- */
const TRADE_SETS = [
  ['estate', 'Real estate agents', ESTATE],
  ['roof', 'Roofing and siding', /roof|siding/i], ['hvac', 'HVAC, plumbing, electric', /hvac|heating|cooling|air cond|furnace|plumb|electric/i],
  ['car', 'Detailing and coatings', /detail|ceramic|tint/i], ['clean', 'Cleaning and washing', /clean|wash/i],
  ['home', 'Remodeling and painting', /remodel|kitchen|bath|cabinet|paint|handyman|floor|epoxy|garage|chimney|concrete|mason|insulat|construct|contractor/i],
  ['yard', 'Trees, lawns, fences, pools', /tree|lawn|landscap|fenc|pool|snow|light|patio|deck|paving/i],
  ['haul', 'Junk removal and moving', /junk|haul|\bmov(er|ing)/i], ['pest', 'Pest control', /pest|extermin|wildlife/i], ['other', 'Everything else', /./]
];
const tradeSet = l => TRADE_SETS.find(([, , re]) => re.test(l.trade || l.name || '-'))[0];
/* "Who you sell to" in Settings, as the groups it names. None means everybody */
const nicheOf = t => TRADE_SETS.filter(([k, , re]) => k !== 'other' && re.test(String(t || ''))).map(([k]) => k);
const inNiche = (l, niche) => !niche?.length || niche.includes(tradeSet(l));
/* `niche` is who we sell to. The rest is what somebody set on the Facebook screen: trades (none means all) and a zone "Z:PT" or a state "S:OH" */
const fbFits = (l, set) => inNiche(l, set?.niche) && inNiche(l, set?.trades) && (!set?.where || (set.where[0] === 'Z' ? zoneOf(l) : stateOf(l)) === set.where.slice(2));
const FB_DAY = 864e5, FB_KEEP = 14 * FB_DAY; // a message that waited two weeks gets written again
/* Owners near the person who writes come first, and their message may say so. `set.near` holds the towns, saved with
   the Facebook settings as "springfield, OH" */
const townKey = (town, st) => `${String(town || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/ (township|twp|borough|boro)$/, '')}, ${String(st || '').toUpperCase()}`;
const fbNear = (l, set) => !!l?.town && Array.isArray(set?.near) && set.near.includes(townKey(l.town, stateOf(l)));
/* nobody is talking with them, nobody has written, and we don't know that they have no page */
const fbFree = (l, who, now) => /^(Not called|No answer)$/.test(l.status || 'Not called') && l.alive !== 'closed' && !l.fbg && !l.txt && !l.seq && !l.clientId && (!l.owner || !who || l.owner === who) && !(num(l.fbno) > now - 90 * FB_DAY);
const fbReady = (l, who, now = Date.now()) => !!l.fbp?.url && (!l.fbp.for || !who || l.fbp.for === who) && now - num(l.fbp.at) < FB_KEEP && fbFree(l, who, now);
/* The near ones first, then best fit for ads, with a head start for the ones who didn't pick up. Whoever was looked up for a
   call this week and hasn't been called yet stays with the calls. With `mail` on, whoever is about to get
   an email isn't written to on Facebook as well. */
function fbNext(leads, { who = '', set = {}, now = Date.now(), mail = false } = {}) {
  const calls = l => !tries(l) && !!l.prep?.opener && now - num(l.prep.at) < 6 * FB_DAY, taken = l => !!l.fbp?.url && now - num(l.fbp.at) < FB_KEEP;
  return leads.filter(l => (l.town || l.phone) && fbFree(l, who, now) && !taken(l) && !calls(l) && !(mail && mailWaits(l) && mailFree(l)) && fbFits(l, set)).map(l => ({ l, n: fbNear(l, set) ? 1 : 0, s: score(l) + (tries(l) ? 10 : 0) }))
    .sort((a, b) => b.n - a.n || b.s - a.s || (a.l.id < b.l.id ? -1 : 1)).map(x => x.l);
}
/* what may be said about them in a message, and nothing else */
function fbFacts(l, set) {
  const n = firstName(l), c = tries(l) && (l.log || []).find(x => outcome(x.text));
  return { business: l.name, first_name: n === 'there' ? '' : n, trade: l.trade || '', town: l.town || '', reviews: num(l.reviews) || '', stars: num(l.rating) || '', ...(fbNear(l, set) ? { local: true } : {}), ...(c ? { called: 'I called and missed you' } : {}) };
}
/* ---------- cold email ---------- */
/* Google's rules keep cold email off free Gmail accounts, and the other free ones say the same */
const FREE = /^(gmail|googlemail|yahoo|ymail|rocketmail|outlook|hotmail|live|msn|icloud|me|mac|aol|protonmail|zohomail|gmx|mail)\.com$|^(yahoo|hotmail|live|outlook|gmx)\.[a-z]{2,3}(\.[a-z]{2})?$|^proton\.me$/;
const freeMail = e => FREE.test(String(e || '').trim().toLowerCase().split('@')[1] || '');
/* nobody is talking with them, and we haven't written. Somebody who asked for a call back gets the call */
const mailFree = l => emailOk(l.email) && !l.seq && !l.bounced && !l.txt && !l.fbg?.sent && l.alive !== 'closed' && /^(Not called|No answer)$/.test(l.status || 'Not called');
/* an email a run wrote, which nobody sent or skipped yet */
const mailWaits = l => !!l.prep?.mail && l.mailSkip !== l.prep.mail.at;
/* towns to look in, by time zone, and trades where one job is worth enough to pay for ads. The first four are named the way the nightly leads name them */
const CITIES = {
  ET: ['Lancaster, PA', 'Allentown, PA', 'Wilmington, DE', 'Reading, PA', 'Harrisburg, PA', 'York, PA'],
  CT: ['Omaha, NE', 'Tulsa, OK', 'Des Moines, IA', 'Madison, WI', 'Springfield, MO', 'Lincoln, NE', 'Sioux Falls, SD', 'Waco, TX'],
  MT: ['Boise, ID', 'Fort Collins, CO', 'Billings, MT', 'Albuquerque, NM', 'Provo, UT', 'Colorado Springs, CO', 'Ogden, UT', 'Cheyenne, WY'],
  AZ: ['Tucson, AZ', 'Mesa, AZ', 'Prescott, AZ', 'Gilbert, AZ', 'Flagstaff, AZ'],
  PT: ['Spokane, WA', 'Eugene, OR', 'Reno, NV', 'Fresno, CA', 'Salem, OR', 'Bakersfield, CA', 'Tacoma, WA', 'Bend, OR', 'Modesto, CA', 'Yakima, WA'],
  AK: ['Anchorage, AK', 'Wasilla, AK', 'Fairbanks, AK'],
  HI: ['Honolulu, HI', 'Hilo, HI', 'Kahului, HI', 'Kailua-Kona, HI']
};
/* Where realtors are looked for: towns full of single homes, in states whose rules for sales calls are about calls to consumers or
   leave out calls to a business. The daily search has a longer list of the same kind in realtors.py */
const ESTATE_TOWNS = {
  ET: ['Naples, FL', 'Worcester, MA', 'Rochester, NY', 'Morristown, NJ', 'Raleigh, NC', 'Ann Arbor, MI', 'Lancaster, PA', 'Milford, CT', 'Pittsburgh, PA', 'Boca Raton, FL', 'Saratoga Springs, NY', 'Charlotte, NC'],
  CT: ['Madison, WI', 'Franklin, TN', 'Omaha, NE', 'St. Charles, MO', 'Green Bay, WI', 'Murfreesboro, TN', 'Lincoln, NE', 'Columbia, MO', 'Brookfield, WI', 'Hendersonville, TN'],
  PT: ['Sacramento, CA', 'San Diego, CA', 'Pasadena, CA', 'Fresno, CA', 'Walnut Creek, CA', 'Riverside, CA', 'Santa Rosa, CA', 'Long Beach, CA', 'Roseville, CA', 'Irvine, CA', 'Bakersfield, CA', 'Ventura, CA']
};
/* none for a zone where we don't look for them */
const townsIn = (zone, niche) => (niche?.includes('estate') ? ESTATE_TOWNS : CITIES)[zone] || [];
const LIKE = ['Roofing', 'HVAC', 'Plumbing', 'Remodeling', 'Landscaping', 'Tree service', 'House painting', 'Fencing', 'Pest control', 'Garage door repair', 'Epoxy garage floors', 'Deck builder', 'Junk removal'], LIKE_ESTATE = ['Real estate team', 'Real estate agent'];
/* what to search for when we only sell to some */
const likeFor = niche => { const a = !niche?.length ? LIKE : [...(niche.includes('estate') ? LIKE_ESTATE : []), ...LIKE.filter(trade => niche.includes(tradeSet({ trade })))]; return a.length ? a : LIKE; };
/* the next `n` searches in these zones, one a zone in turn: where we have the fewest leads, then in another order every day */
function searches(leads, zones, n, day, like = LIKE, niche = null) {
  const have = {}, out = [], few = like.length < n, key = (t, a) => `${t}|${a}`.toLowerCase();
  for (const l of leads) { const k = key(l.trade, `${l.town}, ${stateOf(l)}`); have[k] = (have[k] || 0) + 1; }
  const by = zones.map(z => townsIn(z, niche).flatMap(a => like.map(trade => ({ trade, area: a, n: have[key(trade, a)] || 0, o: hash(day + trade + a) }))).sort((a, b) => a.n - b.n || (a.o < b.o ? -1 : 1)));
  for (let i = 0; out.length < n && i < 60; i++) { const x = by[i % zones.length].find(o => !out.some(y => y.area === o.area || (!few && y.trade === o.trade))); if (x) out.push(x); }
  return out.map(({ trade, area }) => { const [town, st] = area.split(', '); return { trade, town, state: st }; });
}

const tabDay = (name, now = new Date()) => {
  const m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i.exec(String(name || '')); if (!m) return '';
  const mo = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3; let y = now.getFullYear();
  const d = new Date(y, mo, +m[2]); if (d - now > 180 * 864e5) y--; else if (now - d > 180 * 864e5) y++;
  return `${y}-${pad(mo + 1)}-${pad(+m[2])}`;
};

root.KBP_LIB = {
  PEOPLE, STATUSES, ZONES, ZONE, num, digits, hash, phoneKey, leadKey, leadId, stateOf, areaZone, zoneOf, zoneClock, gap, fmtMin, fmtSpan, mins, hhmm, windowOf, callState, closes, outcome, answered, REST, tries, retry, isWarm, isClient, onRetry, ahead, missed,
  holiday, noCalls, workday, parseSkip, skipped, noFree, askName, cellVal, rowsToLeads, slim, pack, unpack, tabDay, STATE_NAME,
  fromStock, withWorked, adTrade, isTeam, score, fbPage, fbChat, fbLink, TRADE_SETS, tradeSet, isEstate, nicheOf, inNiche, fbFits, fbReady, fbNext, fbNear, townKey, firstName, fbFacts,
  emailOk, freeMail, mailFree, mailWaits, CITIES, townsIn, LIKE, likeFor, searches
};
})(typeof window === 'undefined' ? globalThis : window);
