import glob, json, os, re, sys
from collections import Counter
from datetime import datetime
from zoneinfo import ZoneInfo as Z
# KBP HQ nightly pack: checks a night's leads and puts them in the app's format.
#   python3 -I pack.py <folder> feedback
#       what the logged calls say about lead quality
#   python3 -I pack.py <folder> make rows.json 2026-12-23 <workbook slug> ["workbook title"]
#       writes checked.json (rows for the sheet) and stock-<day>.json (the document for KBP HQ)
# <folder> holds the app's stock, leads and meta documents as <collection>/<id>.json.
# rows.json is a list of {score, name, askFor, phone, trade, reviews, rating, city, state, open, close, maps}.
# open and close are the business's own local weekday hours: "07:00", "7:00 AM" or "24h".
# The script deals the leads by score. If every row has a "caller" instead, it keeps that split.
PEOPLE = ['Kris', 'Brody', 'Joey']
FIRST_BOOK = '8d61c065-c789-4f41-9e32-b52a1f33ec9d'
ZONES = {'ET': ('ET', 'America/New_York'), 'CT': ('CT', 'America/Chicago'), 'MT': ('MT', 'America/Denver'), 'AZ': ('MST', 'America/Phoenix'), 'PT': ('PT', 'America/Los_Angeles'), 'AK': ('AKT', 'America/Anchorage'), 'HI': ('HST', 'Pacific/Honolulu')}
TARGET = {'Eastern': 20, 'Central': 20, 'Mountain and Arizona': 20, 'Pacific': 30, 'Alaska and Hawaii': 10}
GROUP = {'ET': 'Eastern', 'CT': 'Central', 'MT': 'Mountain and Arizona', 'AZ': 'Mountain and Arizona', 'PT': 'Pacific', 'AK': 'Alaska and Hawaii', 'HI': 'Alaska and Hawaii'}
STATE = {s: z for z, l in dict(ET='CT DE DC FL GA IN KY MA MD ME MI NC NH NJ NY OH PA RI SC VT VA WV', CT='AL AR IA IL KS LA MN MO MS ND NE OK SD TN TX WI', MT='CO ID MT NM UT WY', AZ='AZ', PT='CA NV OR WA', AK='AK', HI='HI').items() for s in l.split()}
# states that keep two times: the towns that settle it, then an area code that sits in one half
SPLIT = {
    'TN': ({'ET': r'knoxville|chattanooga|maryville|johnson city|kingsport|bristol|oak ridge|morristown|cleveland|sevierville|pigeon forge|gatlinburg|greeneville|farragut|lenoir city|alcoa|elizabethton|athens|hixson|ooltewah|powell|clinton|jefferson city|newport|loudon|dayton|seymour|kodak|dandridge|rogersville|jonesborough|soddy|signal mountain|collegedale|harriman|sweetwater|strawberry plains'}, {'423': 'ET', '865': 'ET'}),
    'KY': ({'CT': r'bowling green|owensboro|paducah|hopkinsville|henderson|madisonville|murray|glasgow|mayfield|russellville|princeton', 'ET': r'elizabethtown|radcliff|campbellsville|vine grove|hodgenville|brandenburg'}, {'270': 'CT', '364': 'CT'}),
    'IN': ({'CT': r'gary|hammond|merrillville|valparaiso|crown point|michigan city|la ?porte|portage|chesterton|munster|schererville|highland|dyer|st\.? john|hobart|griffith|evansville|newburgh|princeton|mount vernon|boonville|tell city'}, {'219': 'CT'}),
    'FL': ({'CT': r'pensacola|destin|fort walton|panama city|crestview|navarre|gulf breeze|niceville|milton|santa rosa beach|miramar beach|^pace$|cantonment|lynn haven|marianna|defuniak|shalimar|mary esther|chipley', 'ET': r'tallahassee|quincy|crawfordville|monticello|apalachicola'}, {'850': 'CT', '448': 'CT'}),
    'TX': ({'MT': r'el paso|horizon city|socorro|canutillo'}, {'915': 'MT'}),
    'MI': ({'CT': r'iron mountain|ironwood|menominee|kingsford|iron river'}, {}),
    'ND': ({'MT': r'dickinson|bowman|hettinger|medora'}, {}),
    'SD': ({'MT': r'rapid city|spearfish|sturgis|black hawk|box elder|custer|hot springs|deadwood|^lead$|belle fourche|hill city|summerset|piedmont|rapid valley'}, {}),
    'NE': ({'MT': r'scottsbluff|gering|alliance|chadron|sidney|ogallala|kimball'}, {}),
    'KS': ({'MT': r'goodland|sharon springs|tribune'}, {}),
    'ID': ({'PT': r'coeur d|post falls|hayden|lewiston|moscow|sandpoint|rathdrum|kellogg|ponderay|bonners ferry|orofino|spirit lake'}, {}),
    'OR': ({'MT': r'^ontario$|nyssa|^vale$'}, {}),
    'NV': ({'MT': r'wendover|jackpot'}, {}),
}
NOT_NAMES = set('christmas everything everyone everybody someone somebody anyone nobody mount lego pats they their them these those this that there the our your his her have had has with when what where which from very really highly great good best super amazing awesome excellent fantastic wonderful professional quick fast thanks thank please owner manager scheduling service services team crew company business google yelp facebook house home yard lawn tree pool window windows truck garage car detail pressure power monday tuesday wednesday thursday friday saturday sunday january february march july september october november december thanksgiving halloween easter'.split())
OURS = re.compile(r'window|pressure|power ?wash|soft ?wash|exterior clean|exterior wash', re.I)  # Kris's own trade: never from PA
TOLL_FREE = {'800', '833', '844', '855', '866', '877', '888'}

D, mode, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
rd = lambda c: {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(f'{D}/{c}/*.json'))}
ph = lambda v: re.sub(r'\D', '', str(v or ''))[-10:]
key = lambda n: re.sub(r'[^a-z0-9]', '', re.sub(r'\b(llc|inc|co|corp|ltd)\b\.?', '', str(n or '').lower()))

def zone_of(state, city, phone):
    towns, codes = SPLIT.get(state, ({}, {}))
    town = str(city or '').lower().split(',')[0].strip()
    for z, r in towns.items():
        if town and re.search(r, town): return z
    return codes.get(phone[:3]) or STATE[state]

def mins(t):  # "07:00", "7:00 AM", "7 pm" -> minutes; "24h" -> 'any'; anything else -> None
    s = str(t or '').strip().lower()
    if re.match(r'(24 ?h|open 24)', s): return 'any'
    m = re.fullmatch(r'(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?', s)
    if not m or not (m[2] or m[3]): return None
    h, mm = int(m[1]), int(m[2] or 0)
    if h > 24 or mm > 59: return None
    if m[3]: h = h % 12 + (12 if m[3] == 'p' else 0)
    return (h * 60 + mm) % 1440

hhmm = lambda m: '24h' if m == 'any' else f'{m // 60:02d}:{m % 60:02d}'
clock = lambda m: f"{m // 60 % 12 or 12}:{m % 60:02d} {'AM' if m < 720 else 'PM'}"

if mode == 'feedback':
    def outcome(t):
        m = re.match(r'(Called|Status): (.+)', t or '', re.S)
        return '' if not m else 'wrong' if re.match('Wrong number', m[2], re.I) else 'call' if m[1] == 'Called' or re.match('No answer|Left|Book|Call back|Not interested', m[2], re.I) else ''
    seen = []
    for l in rd('leads').values():
        o = {outcome(x.get('text')) for x in l.get('log') or []} - {''}
        if o: seen.append((l, 'wrong' in o))
    if not seen: print('No calls are logged in KBP HQ yet, so there is nothing to learn from it tonight.'); sys.exit()
    bad = sum(w for _, w in seen)
    print(f'CALLED {len(seen)} businesses logged in KBP HQ, {bad} wrong numbers ({bad * 100 // len(seen)}%)')
    band = lambda l: (lambda n: 'under 10' if n < 10 else '10 to 40' if n <= 40 else '41 to 80' if n <= 80 else '81 and up')(float(l.get('reviews') or 0))
    for name, f in (('TRADE', lambda l: l.get('trade') or '?'), ('STATE', lambda l: l.get('state') or '?'), ('REVIEWS', band)):
        n, w = Counter(f(l) for l, _ in seen), Counter(f(l) for l, x in seen if x)
        for k, c in n.most_common():
            if w[k]: print(f'WRONG BY {name} {k}: {w[k]} of {c} ({w[k] * 100 // c}%)' + (' CUT BACK TONIGHT' if c >= 8 and w[k] * 4 > c and name != 'STATE' else ''))
    sys.exit()

rows, day, slug = json.load(open(rest[0], encoding='utf-8')), rest[1], rest[2]
title = rest[3] if len(rest) > 3 else 'KBP Agency leads'
noon = datetime.fromisoformat(day + 'T12:00').replace(tzinfo=Z('America/New_York'))
behind = {z: round((noon.utcoffset() - noon.astimezone(Z(t)).utcoffset()).total_seconds() / 60) for z, (_, t) in ZONES.items()}
label = {z: f'{n} — ' + (f"{behind[z] // 60} hr{'s' if behind[z] > 60 else ''} behind PA" if behind[z] else 'same as PA') for z, (n, _) in ZONES.items()}
stock, worked = rd('stock'), rd('leads')
known = {ph(l.get('phone')) for b in stock.values() for l in b.get('leads') or []} | {ph(l.get('phone')) for l in worked.values()}
mine = {ph(r.get('phone')) for r in rows}
if day in stock and sum(ph(l.get('phone')) in mine for l in stock[day].get('leads') or []) * 2 > len(mine):
    print(f'ALREADY SAVED: stock/{day} holds this list. Do not save it again.'); sys.exit()

dealt = all(r.get('caller') for r in rows)
good, why, seen, names = [], [], set(), set()
for r in rows:
    r = {k: v.strip() if isinstance(v, str) else v for k, v in r.items()}
    p, st, name = ph(r.get('phone')), str(r.get('state') or '').upper(), str(r.get('name') or '')
    who = next((x for x in PEOPLE if str(r.get('caller') or '').lower().startswith(x.lower())), '')
    o, c = mins(r.get('open')), mins(r.get('close'))
    try: reviews, rating = int(float(r.get('reviews'))), float(r.get('rating') or 0)
    except (TypeError, ValueError): reviews, rating = -1, 0
    try: score = float(r.get('score'))
    except (TypeError, ValueError): score = None
    bad = ('no caller' if dealt and not who else 'no score' if not dealt and score is None else 'no name' if not name else 'bad phone number' if not re.fullmatch(r'[2-9]\d\d[2-9]\d{6}', p) else 'toll-free number' if p[:3] in TOLL_FREE
           else 'no state' if st not in STATE else 'no hours' if o is None or c is None else 'under 8 or over 149 reviews' if not 8 <= reviews < 150
           else 'window or pressure washing in PA' if st == 'PA' and OURS.search(re.sub('[-_]', ' ', f"{name} {r.get('trade')}"))
           else 'twice in this list' if p in seen or key(name) in names else 'already in KBP HQ' if p in known else '')
    if bad: why.append((bad, name)); continue
    seen.add(p); names.add(key(name))
    if o == 'any' or c == 'any' or o == c: o = c = 'any'
    ask = str(r.get('askFor') or '')
    if re.split(r'[\s(,]', ask)[0].lower() in NOT_NAMES: ask = ''
    z = zone_of(st, r.get('city'), p)
    end = 1200 if c == 'any' else min(1200, 1440 if c <= o else c)  # calls stop at 8 PM where they are
    good.append({**r, 'caller': who, 'score': score, 'phone': f'{p[:3]}-{p[3:6]}-{p[6:]}', 'askFor': ask, 'state': st, 'reviews': reviews, 'rating': rating, 'tz': z, 'o': o, 'c': c, 'last': end + behind[z]})
drops = Counter(b for b, _ in why)
if why: print(f"DROPPED {len(why)}: " + ', '.join(f'{k} {n}' for k, n in drops.most_common()))
if not good or len(why) > max(10, len(rows) * .2):
    for b, n in why[:12]: print(f'  {b}: {n}')
    print(f'STOP: too many rows failed ({len(why)} of {len(rows)}). Nothing was written. Check the field names in rows.json, or replace those leads, then run this again.'); sys.exit(1)

if not dealt:  # inside every zone group: the best third to Kris, the next to Brody, the rest to Joey, so each of them has someone open at any hour
    total = Counter()
    for g in TARGET:
        pool = sorted((r for r in good if GROUP[r['tz']] == g), key=lambda r: (-r['score'], r['reviews'], r['name']))
        each, spare = divmod(len(pool), 3)
        more = sorted(PEOPLE, key=lambda p: total[p])[:spare]
        for p in PEOPLE:
            n = each + (p in more)
            for r in pool[:n]: r['caller'] = p
            pool = pool[n:]; total[p] += n
good.sort(key=lambda r: (PEOPLE.index(r['caller']), r['last'], r['c'] == 'any'))
pa = lambda m, z: '24h' if m == 'any' else clock((m + behind[z]) % 1440)
json.dump([{'caller': r['caller'], 'name': r['name'], 'askFor': r['askFor'], 'phone': r['phone'], 'trade': r.get('trade') or '', 'reviews': r['reviews'], 'rating': r['rating'], 'location': f"{r.get('city') or ''}, {r['state']}".strip(', '),
            'zone': label[r['tz']], 'opens_pa': pa(r['o'], r['tz']), 'closes_pa': pa(r['c'], r['tz']), 'maps': r.get('maps') or ''} for r in good], open('checked.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

def slim(r):
    maps = str(r.get('maps') or '')
    l = {'name': r['name'][:120], 'phone': r['phone'], 'askFor': r['askFor'][:80], 'trade': str(r.get('trade') or '')[:60], 'reviews': r['reviews'], 'rating': int(r['rating']) if r['rating'] == int(r['rating']) else r['rating'], 'town': str(r.get('city') or '')[:60], 'state': r['state'],
         'tz': r['tz'], 'open': hhmm(r['o']), 'close': hhmm(r['c']), 'maps': maps if maps.startswith('https://') else '', 'owner': r['caller']}
    return {k: v for k, v in l.items() if v not in ('', None)}
tab = 'Leads ' + noon.strftime('%b ') + str(noon.day)
parts, size = [[]], 0
for l in map(slim, good):
    n = len(json.dumps(l, ensure_ascii=False).encode())
    if size + n > 200000: parts.append([]); size = 0
    parts[-1].append(l); size += n
i = 1
for leads in parts:
    while (doc := day if i == 1 else f'{day}-{i}') in stock: i += 1
    i += 1
    json.dump({'label': tab, 'day': day, 'book': slug, 'at': round(datetime.now().timestamp() * 1000), 'by': 'Sheet', 'leads': leads}, open(f'stock-{doc}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'SAVE stock-{doc}.json as stock/{doc}: {len(leads)} leads')
mix = Counter(GROUP[r['tz']] for r in good)
print('SHEET ' + tab)
print('BLOCKS ' + ', '.join(f"{p} {sum(r['caller'] == p for r in good)}" for p in PEOPLE))
print('ZONES ' + ', '.join(f'{g} {mix[g]} ({mix[g] * 100 // len(good)}%, target {t}%)' for g, t in TARGET.items()))
print('LATE ' + ', '.join(f"{sum(r['last'] > h * 60 for r in good)} still open after {h - 12} PM in PA" for h in (18, 19, 20)))
print(f"PA {sum(r['state'] == 'PA' for r in good)} from Pennsylvania")
books = (rd('meta').get('books') or {}).get('list') or []
if slug != FIRST_BOOK and all(b.get('slug') != slug for b in books):
    json.dump({'list': books + [{'slug': slug, 'title': title}]}, open('books.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print('SAVE books.json as meta/books' + (' (it exists, so send its version)' if books else ''))
