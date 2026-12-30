import json, glob, math, os, re, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo as Z
# KBP HQ briefing. python3 -I brief.py <folder>          the facts for a phone update
#                 python3 -I brief.py <folder> pick 15   today's leads to research, as JSON
# A time like 2026-12-22T15:05 at the end pretends it is that moment in Pennsylvania, for tests.
args = sys.argv[1:]
D, ME, ET = args.pop(0), 'Kris', Z('America/New_York')
now = datetime.fromisoformat(args.pop()).replace(tzinfo=ET) if args and 'T' in args[-1] else datetime.now(ET)
day, hm = now.strftime('%Y-%m-%d'), now.strftime('%H:%M')
rd = lambda c: {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(f'{D}/{c}/*.json'))}
ZONES = [('ET','Eastern','America/New_York'),('CT','Central','America/Chicago'),('MT','Mountain','America/Denver'),('AZ','Arizona','America/Phoenix'),('PT','Pacific','America/Los_Angeles'),('AK','Alaska','America/Anchorage'),('HI','Hawaii','Pacific/Honolulu')]
TZ = {k: Z(t) for k, _, t in ZONES}
STATE = {s: z for z, l in dict(CT='AL AR IA IL KS LA MN MO MS ND NE OK SD TN TX WI', MT='CO ID MT NM UT WY', AZ='AZ', PT='CA NV OR WA', AK='AK', HI='HI').items() for s in l.split()}
num = lambda v: float(v) if isinstance(v, (int, float)) else 0
ph = lambda l: re.sub(r'\D', '', str(l.get('phone') or ''))[-10:]
def lid(p):
    h, s = 2166136261, ''
    for c in p: h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    while h: h, r = divmod(h, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return 'l' + s
meta, people = rd('meta'), rd('people')
S, P = meta.get('settings', {}), people.get(ME, {})
rules = []
for line in str(S.get('skip') or '').split('\n'):
    m = re.match(r'\s*([A-Za-z]{2}|\*|all)\s*:(.*)$', line, re.I)
    st = m[1].upper() if m and len(m[1]) == 2 else ''
    words = [w.strip().lower() for w in (m[2] if m else line).split(',') if w.strip() and w.strip().lower() not in ('*', 'all', 'everything')]
    if words or st: rules.append((st, words))
def skipped(l):
    t = re.sub('[-_]', ' ', f"{l.get('name') or ''} {l.get('trade') or ''}".lower())
    return any((not st or st == l.get('state')) and (not w or any(x in t for x in w)) for st, w in rules)
# the newest 14 nightly batches, and every small one (a weekday's research adds about 15), like fromStock in leadlib.js
leads, stock, big = {}, [], 0
for b in sorted(rd('stock').values(), key=lambda b: str(b.get('day')), reverse=True):
    big += len(b.get('leads') or []) > 40
    if big <= 14 or len(b.get('leads') or []) <= 40: stock.insert(0, b)
for b in stock:
    for l in b.get('leads') or []:
        if not skipped(l): leads[lid(ph(l))] = l
worked = {i: l for i, l in rd('leads').items()}
for i, l in worked.items():
    if l.get('gone'): leads.pop(i, None)
    else: leads[i] = l
prep = {}
for b in rd('prep').values():
    for p in b.get('leads') or []: prep[lid(ph(p))] = {**p, 'at': num(b.get('at'))}
def outcome(t):
    m = re.match(r'(Called|Status): (.+)', t or '', re.S)
    if not m: return ''
    for k, r in (('none', 'No answer|Left'), ('booked', 'Book'), ('back', 'Call back'), ('no', 'Not interested'), ('wrong', 'Wrong number')):
        if re.match(r, m[2], re.I): return k
    return 'talked' if m[1] == 'Called' else ''
week = (now - timedelta(days=7)).timestamp() * 1000
calls = [(datetime.fromtimestamp(num(x.get('at')) / 1000, ET).strftime('%Y-%m-%d') + ('+' if num(x.get('at')) > week else ''), x.get('by') or '?', outcome(x.get('text'))) for l in worked.values() for x in l.get('log') or [] if outcome(x.get('text'))]
def tally(d1, who=None):
    a = [o for d, b, o in calls if (d.endswith('+') if d1 == 'week' else d[:10] == d1) and (not who or b == who)]
    return f"{len(a)} calls logged, {sum(o in ('booked', 'back', 'no', 'talked') for o in a)} answered, {a.count('booked')} booked"
back = lambda n: (now - timedelta(days=n)).strftime('%Y-%m-%d')
def holiday(d):
    w, n = d.weekday(), d.day
    return {'01-01': "New Year's Day", '07-04': 'July 4th', '12-25': 'Christmas'}.get(d.strftime('%m-%d')) or (d.month == 11 and w == 3 and 21 < n < 29 and 'Thanksgiving') or (d.month == 9 and w == 0 and n < 8 and 'Labor Day') or (d.month == 5 and w == 0 and n > 24 and 'Memorial Day') or ''
i = 1
while (now - timedelta(days=i)).weekday() > 4 or holiday(now - timedelta(days=i)): i += 1
last = back(i)
def callable_(i, l, at_hm):
    st, nx = l.get('status') or 'Not called', l.get('next') or ''
    if st not in ('Not called', 'No answer', 'Call back', 'Replied', 'Emailed') or len(ph(l)) < 10: return False
    if 'closed' in (l.get('alive'), prep.get(i, {}).get('alive')) or l.get('owner') not in (None, '', ME): return False
    return not (st == 'Emailed' and not nx) and not (nx > day or (nx == day and (l.get('nextAt') or '') > at_hm))
estate = lambda l: bool(re.search('real ?estate|realt(or|y)', str(l.get('trade') or l.get('name') or ''), re.I))
def window(l):
    o, c = l.get('open') or '', l.get('close') or ''
    if '24h' in (o, c): return 480, 1200
    if not re.match(r'\d\d:\d\d', o) or not re.match(r'\d\d:\d\d', c): return 480, 1140 if estate(l) else 1020
    a, b = (int(x[:2]) * 60 + int(x[3:5]) for x in (o, c))
    return max(a, 480), min(1440 if b <= a else b, 1200)
def left(l, t):
    n = t.astimezone(TZ[zone(l)]); m = n.hour * 60 + n.minute; a, b = window(l)
    return b - m if a <= m < b else 0
zone = lambda l: l.get('tz') if l.get('tz') in TZ else STATE.get(l.get('state'), 'ET')
# who we sell to, the way the app does it: other trades stay off the list, unless somebody already talked with them or typed them in
ONLY = estate({'trade': S.get('sellTo')})
cold = lambda l: (l.get('status') or 'Not called') in ('Not called', 'No answer') and l.get('source') != 'Added by hand' and not any(outcome(x.get('text')) in ('booked', 'back', 'talked') for x in l.get('log') or [])
mine = {i: l for i, l in leads.items() if callable_(i, l, '99') and not (ONLY and cold(l) and not estate(l))}
if args[:1] == ['pick']:
    # never called, not researched yet, and open from 3:30 until at least 6 PM Eastern, so they are callable whenever Kris starts. Mostly out west, best fit for Facebook ads first
    want, at330 = int(args[1]), now.replace(hour=15, minute=30, second=0, microsecond=0)
    band = lambda v, steps, top: next((p for lim, p in steps if v < lim), top)
    # the same idea as score() in app.js: jobs big enough to pay for ads, enough reviews to be trusted, a real owner to ask for
    BIG = r'roof|hvac|heating|cooling|furnace|plumb|electric|remodel|kitchen|bath|cabinet|landscap|hardscap|\btree|paint|fenc|\bdeck|patio|\bpool|solar|concrete|paving|asphalt|mason|siding|garage|epoxy|floor|foundation|waterproof|restor|insulat|build|construct|contractor|\bmov(er|ing)|junk|pest|extermin|wildlife|ceramic|coating|septic|\bdent(al|ist)|real ?estate|realt(or|y)'
    def score(l):
        r, g = l.get('reviews'), l.get('rating')
        return (24 if re.search(BIG, f"{l.get('trade') or ''} {l.get('name') or ''}", re.I) else 10) + (12 if r is None else band(r, ((10, 4), (25, 12), (40, 18), (150, 28), (400, 22)), 10)) + (7 if g is None else band(g, ((4, 0), (4.4, 5), (4.7, 12)), 16)) + (8 if l.get('askFor') else 0) - (12 if '24h' in (l.get('open'), l.get('close')) else 0)
    pool = sorted(((score(l), i, l) for i, l in mine.items() if i not in worked and i not in prep and left(l, at330) >= 150), key=lambda x: (-x[0], x[1]))
    group = lambda l: {'PT': 'W', 'AK': 'W', 'HI': 'W', 'MT': 'M', 'AZ': 'M'}.get(zone(l), 'E')
    quota, picks = {'W': round(want * .4), 'M': round(want * .33)}, []
    quota['E'] = want - quota['W'] - quota['M']
    for g in 'WME': picks += [x for x in pool if group(x[2]) == g][:quota[g]]
    picks += [x for x in pool if x not in picks][:want - len(picks)]
    print(json.dumps([{**{k: l[k] for k in ('name', 'phone', 'askFor', 'trade', 'reviews', 'rating', 'town', 'state', 'website') if l.get(k)}, 'closes_eastern': (at330 + timedelta(minutes=left(l, at330))).strftime('%H:%M')} for _, _, l in picks], indent=1, ensure_ascii=False))
    sys.exit()
at = lambda h, m=30: now.replace(hour=h, minute=m, second=0, microsecond=0)
count = lambda t: {k: sum(1 for l in mine.values() if zone(l) == k and left(l, t) > 0) for k, _, _ in ZONES}
h12 = lambda h: f"{h % 12 or 12} {'AM' if h % 24 < 12 else 'PM'}"
grid = {h: count(at(h)) for h in range(8, 23)}
start, route = max(8, now.hour if now.hour >= 12 else 15), []
for k, name, _ in ZONES:
    best = max(g[k] for g in grid.values()); ends = [h + 1 for h in grid if h >= start and best >= 3 and grid[h][k] >= best / 2]
    if ends: route.append((max(ends), name))
clients = rd('clients'); active = [c for c in clients.values() if c.get('status') == 'Active']; trials = [c for c in clients.values() if c.get('status') == 'Trial']
mrr = sum(num(c.get('price')) for c in active); goal = num(S.get('goal')) or 2400; price = num(S.get('price')) or 300
new = [c['name'] for c in clients.values() if num(c.get('createdAt')) > week]
gain = sum(num(e.get('delta')) for e in rd('events').values() if e.get('type') == 'mrr' and num(e.get('at')) > week)
def ends(d):
    if not d: return 'NO END DATE SET'
    n = (datetime.fromisoformat(d).date() - now.date()).days
    return f"{'ENDED' if n < 0 else 'ends'} {d} ({'today' if n == 0 else 'tomorrow' if n == 1 else f'in {n} days' if n > 0 else 'yesterday' if n == -1 else f'{-n} days ago'})"
print(f"NOW {now.strftime('%A %Y-%m-%d %H:%M')} Eastern. {holiday(now) and 'NO COLD CALLS TODAY, ' + holiday(now) + '. '}Address {ME} as: {P.get('address') or 'sir'}")
print(f"MONEY MRR ${mrr:,.0f} of the ${goal:,.0f} goal ({'+' if gain >= 0 else '-'}${abs(gain):,.0f} in the last 7 days), ARR ${mrr * 12:,.0f}. {len(active)} paying clients, {len(trials)} on a free trial, {len(clients)} clients in KBP HQ in total. New this week: {', '.join(new) or 'none'}")
# the same plan the app shows: measured from logged calls once there are enough, a guess from Setup before that
met = sum(1 for l in worked.values() if not l.get('gone') and (l.get('status') in ('Booking call', 'Free trial', 'Sold') or l.get('clientId'))) + sum(1 for c in clients.values() if not c.get('leadId'))
real = len(calls) >= 40 and met >= 1, met >= 4 and len(clients) >= 1
cpm = max(1, math.floor(len(calls) / met + .5)) if real[0] else num(S.get('callsPerMeeting')) or 40
mpc = max(1, math.floor(met / len(clients) * 10 + .5) / 10) if real[1] else num(S.get('meetingsPerClient')) or 3
need = max(0, math.ceil((goal - mrr) / price))
print(f"PLAN ${price:,.0f} a month per client, so {need} more clients reach the goal. {cpm:g} calls per meeting ({'measured' if real[0] else 'a guess from Setup'}) and {mpc:g} meeting{'' if mpc == 1 else 's'} per client ({'measured' if real[1] else 'a guess from Setup'}): about {math.ceil(need * mpc) * cpm:,.0f} calls")
print(f"SELLS {str(S.get('offer') or 'Meta ads (Facebook and Instagram) for local businesses').strip()}. TO: {str(S.get('sellTo') or 'any local business').strip()}")
for c in trials: print(f"TRIAL {c.get('name')}: {ends(c.get('trialEnds'))}, ${num(c.get('price')):,.0f} a month after, payment link {'saved' if c.get('stripe') else 'MISSING'}")
# what each client's ads were doing the last time somebody pressed Check now in KBP HQ
for c in active + trials:
    a = c.get('ads') or {}; camps = a.get('camps') or []; on = [k for k in camps if k.get('on') and not k.get('over')]; d = (a.get('res') or {}).get('d7') or {}
    n = lambda v: f"{num(v):,.0f}"
    say = "NO AD ACCOUNT LINKED in KBP HQ, so their ads can't be seen or run from there" if not c.get('ad') else 'linked, never checked' if not a.get('at') else f"{len(on)} on at ${sum(num(k.get('day')) for k in on):,.0f} a day" if on else 'ALL OFF' if camps else 'NO AD MADE YET'
    if a.get('at'): say += f", as of {datetime.fromtimestamp(num(a['at']) / 1000, ET).strftime('%A %Y-%m-%d %H:%M')}" + (f": ${n(d.get('spend'))} spent in 7 days, {n(d.get('leads'))} leads, {n(d.get('calls'))} calls (Facebook's estimate)" if num(d.get('spend')) else '')
    if a.get('at') and (a.get('ready') or {}).get('card') is False: say += '. NO CARD on the ad account'
    if a.get('wait'): say += f". WAITING FOR {ME.upper()}'S OK: {a['wait'].get('what')}"
    print(f"ADS {c.get('name')} ({c.get('status')}): {say}")
print(f"CALLS last workday ({(now - timedelta(days=i)).strftime('%A')} {last}): team {tally(last)}. By person: {', '.join(f'{w} {sum(b == w and d[:10] == last for d, b, _ in calls)}' for w in (ME, 'Brody', 'Joey'))}")
print(f"CALLS today: team {tally(day)}; {ME} {tally(day, ME)}. {ME}'s target today: {P.get('callGoal') or 30}")
print(f"CALLS last 7 days: team {tally('week')}. Ever logged: {len(calls)}")
due = sorted(((l.get('nextAt') or '', l) for l in worked.values() if not l.get('gone') and (l.get('next') or '9') <= day and l.get('status') in ('Call back', 'Booking call', 'Replied') and l.get('owner') in (None, '', ME)), key=lambda x: x[0])
for t, l in due[:8]: print(f"DUE {'MEETING' if l['status'] == 'Booking call' else 'CALL BACK'} {l.get('name')}, {l.get('town') or ''} {l.get('state') or ''}, {l.get('next')} {t or 'any time'} (Eastern)")
rep = [l.get('name') for l in worked.values() if l.get('status') == 'Replied']; print(f"REPLIES waiting for an answer: {len(rep)} {', '.join(map(str, rep[:5]))}")
for t in rd('tickets').values():
    if t.get('status') != 'Done': print(f"CLIENT REQUEST {clients.get(t.get('clientId'), {}).get('name', 'a client')}: {t.get('title')} ({t.get('status')})")
for t in sorted(rd('tasks').values(), key=lambda t: (t.get('due') or '', t.get('time') or '')):
    if not t.get('done') and (t.get('due') or '9') <= day and t.get('who') in (None, '', ME): print(f"REMINDER {t.get('text')} (due {t.get('due')} {t.get('time') or ''})")
g = count(now)
print(f"LEADS {len(mine)} left for {ME} to call{', only real estate agents and people already talked with' if ONLY else ''}. Open for business right now: {sum(g.values())} ({', '.join(f'{n} {g[k]}' for k, n, _ in ZONES if g[k]) or 'none'})")
print('OPEN LATER ' + ', '.join(f"{h12(h)}: {sum(grid[h].values())}" for h in range(max(start, now.hour + 1), 23)))
print('ROUTE ' + (', '.join(f"{' and '.join(n for e2, n in route if e2 == e)} until {h12(e)}" for e in sorted({e for e, _ in route})) or 'nothing open later today'))
fresh = sorted(((left(l, now), l, prep[i]) for i, l in mine.items() if i in prep and prep[i].get('opener') and prep[i]['at'] > (now - timedelta(days=6)).timestamp() * 1000 and i not in worked), key=lambda x: -x[0])
print(f"RESEARCHED and ready for {ME}: {len(fresh)}, open right now: {sum(x[0] > 0 for x in fresh)}")
for m, l, p in [x for x in fresh if x[0] > 60][:3]: print(f"  {l.get('name')}, {l.get('town')} {l.get('state')}: {p.get('facts')}")
b = max(rd('stock').values(), key=lambda b: str(b.get('day')), default=None); print('NEWEST LEADS ' + (f"{b.get('label')}: {len(b.get('leads') or [])}{'' if str(b.get('day')) >= day else ', so nothing new came in for today'}" if b else 'none'))
