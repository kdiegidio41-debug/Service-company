import json, glob, os, re, sys
from datetime import datetime
from urllib.parse import urlparse
from zoneinfo import ZoneInfo as Z
# New real estate teams for the call list. It has no network and no database in it: it reads a folder with KBP HQ's
# collections saved as <folder>/<collection>/<id>.json, checks what was found and writes the two documents to save.
#   python3 -I realtors.py <folder> areas             where to look today, and who is on the list already, as JSON
#   python3 -I realtors.py <folder> make found.json   what to fix, or which files to save
# A time like 2026-12-30T13:17 at the end pretends it is that moment in Pennsylvania, for tests.
args = sys.argv[1:]
D, ET = args.pop(0), Z('America/New_York')
now = datetime.fromisoformat(args.pop()).replace(tzinfo=ET) if args and re.match(r'\d{4}-\d\d-\d\dT', args[-1]) else datetime.now(ET)
day, at = now.strftime('%Y-%m-%d'), int(now.timestamp() * 1000)
rd = lambda c: {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(f'{D}/{c}/*.json'))}
s = lambda v: re.sub(r'\s+', ' ', str(v or '')).strip()
ten = lambda p: re.sub(r'\D', '', str(p or ''))[-10:]
words = lambda t: len(t.split())
ESTATE = re.compile(r'real ?estate|realt(or|y)', re.I)
key = lambda n: re.sub(r'[^a-z]', '', re.sub(r'\b(the|team|group|real estate|realty|realtors?|homes|of|at|and|with|co|llc|inc)\b', '', s(n).lower()))
# Two places a day in Florida and one further west, where it's still early in the evening. The ones we looked in least
# come first, and neighbors in this list are far apart
FLORIDA = ['Naples, FL', 'Boca Raton, FL', 'Tampa, FL', 'Melbourne, FL', 'Orlando, FL', 'Fort Lauderdale, FL', 'St. Petersburg, FL', 'Daytona Beach, FL', 'Punta Gorda, FL', 'Vero Beach, FL', 'Lakeland, FL', 'Coral Springs, FL', 'Venice, FL', 'Lake Mary, FL', 'Delray Beach, FL',
           'Gainesville, FL', 'Kissimmee, FL', 'Weston, FL', 'Wesley Chapel, FL', 'Destin, FL', 'Palm Coast, FL', 'Tallahassee, FL', 'Palm Harbor, FL', 'Palm Beach Gardens, FL', 'Winter Haven, FL', 'Ponte Vedra Beach, FL', 'Spring Hill, FL', 'Panama City Beach, FL', 'Lakewood Ranch, FL', 'Fleming Island, FL']
WEST = ['Boise, ID', 'Phoenix, AZ', 'Denver, CO', 'Salt Lake City, UT', 'Portland, OR', 'Sacramento, CA', 'Tucson, AZ', 'Colorado Springs, CO', 'Spokane, WA', 'Reno, NV', 'Kansas City, MO', 'Omaha, NE', 'San Antonio, TX', 'Nashville, TN', 'Albuquerque, NM', 'Fort Collins, CO']
STATES = set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split())
ZONE = {st: z for z, l in dict(CT='AL AR IA IL KS LA MN MO MS ND NE OK SD TN TX WI', MT='CO ID MT NM UT WY', AZ='AZ', PT='CA NV OR WA', AK='AK', HI='HI').items() for st in l.split()}
# the western end of Florida is an hour behind the rest of it
PANHANDLE = re.compile(r'pensacola|perdido|gulf breeze|navarre|milton|^pace$|cantonment|crestview|niceville|destin|shalimar|mary esther|fort walton|miramar beach|santa rosa beach|inlet beach|rosemary beach|freeport|defuniak|panama city|lynn haven|callaway|mexico beach|marianna|chipley|bonifay', re.I)
zone = lambda town, st: 'CT' if st == 'FL' and PANHANDLE.search(town) else ZONE.get(st, 'ET')
stock, prep, leads = rd('stock'), rd('prep'), rd('leads')
have = [l for d in stock.values() for l in d.get('leads') or []] + list(leads.values())
phones = {ten(l.get('phone')) for l in have} | {ten(l.get('phone')) for d in prep.values() for l in d.get('leads') or []}
agents = [l for l in have if ESTATE.search(s(l.get('trade') or l.get('name')))]
names = {key(l.get('name')): s(l.get('name')) for l in agents if key(l.get('name'))}
def out(x, code=0): print(x if isinstance(x, str) else json.dumps(x, indent=1, ensure_ascii=False)); sys.exit(code)

if args[:1] == ['areas']:
    been = [d['areas'] for d in sorted(stock.values(), key=lambda d: (str(d.get('day')), d.get('at') or 0)) if d.get('areas')]
    seen = [a for l in been for a in l]
    pick = lambda l, n: sorted(l, key=lambda a: (seen.count(a), l.index(a)))[:n]
    out({'day': day, 'areas': [{'area': a, 'want': 5} for a in pick(FLORIDA, 2) + pick(WEST, 1)], 'on_the_list_already': sorted(f"{s(l.get('name'))}, {s(l.get('town'))} {s(l.get('state'))}, {s(l.get('phone'))}" for l in agents)})

if args[:1] != ['make'] or len(args) != 2: out('Use: areas, or make found.json', 1)
found = json.load(open(args[1], encoding='utf-8')); rows, bad, used, said = found.get('leads') or [], [], set(), set()
if not 0 < len(rows) <= 25: out('FIX THESE:\n- "leads" needs 1 to 25 people', 1)
# lists and portals: a number shown there is often the portal's own
LISTS = re.compile(r'(^|\.)(realtor|zillow|homes|redfin|trulia|yelp|yellowpages|facebook|instagram|linkedin|google|homeguide|rateaplace|fastexpert|realtrends)\.com$', re.I)
def link(u):
    try: p = urlparse(s(u))
    except ValueError: return ''
    return s(u) if p.scheme == 'https' and '.' in (p.hostname or '') and not LISTS.search(p.hostname) else ''
NOTSAY = [(r'google', 'mentions Google'), (r'[$%]|\bprice|\bcosts?\b', 'talks about money'), (r'guarantee|promise|results|more closings', 'promises something'), (r"\b(we|we're|we'll|we've|our|ours)\b", 'says "we", and Kris is one person. Say "I"'), (r'[—–]', 'has a long dash'), (r"(aren't|not|never) (running|ran|run) (any )?(facebook |online )?ads|you(r|'re| are) (running )?ads", 'says something about their ads, and nobody checked'), (r'other (agents|teams|realtors)', 'hints at clients nobody has'),
          (r"\bI(?:'ve| have| was)?(?: just| also)? (?:read|reading|looked|looking|checked|checking|watched|watching|came across|browsed|browsing|went through|visited|found)\b", "says that Kris read or looked at something, and Kris hasn't. Say what it says instead, like \"Your site says\"")]
# Who is a good fit: somebody who can pay for this, decides alone and has a hand free to call a new name back. That is
# 15 to 200 homes a year (10 are enough at $700,000 or more), a leader with a name, and at most 30 agents
FEW, MANY, DEAR, CROWD = 15, 200, 700000, 30
HOMES = r'\+?(?: [a-z-]+){0,2} (?:homes?|houses|sales|sides|deals|properties|transactions|listings)\b'
num = lambda v, top: v if isinstance(v, (int, float)) and not isinstance(v, bool) and 0 < v <= top else None
S, P = [], []
for i, x in enumerate(rows, 1):
    name, person, town, st, phone, why = s(x.get('name')), s(x.get('person')), s(x.get('town')), s(x.get('state')).upper(), ten(x.get('phone')), []
    facts, opener, line, site, src, mail = s(x.get('facts')), s(x.get('opener')), s(x.get('line')), link(x.get('website')), link(x.get('source')), s(x.get('email')).lower()
    if not 2 < len(name) <= 90: why.append('needs a name')
    elif key(name) in names or (key(name) and key(name) in {key(l['name']) for l in S}): why.append('is on the list already, leave it out')
    if not person: why.append('nobody known to ask for. Find who leads it, or leave them out')
    elif (not re.fullmatch(r"[^\W\d_][\w'’. -]{1,50}", person) or ESTATE.search(person)): why.append('person must be the name of the team leader or the agent')
    if len(phone) != 10 or phone[0] in '01': why.append('needs a 10-digit phone number')
    elif phone[:3] in ('800', '833', '844', '855', '866', '877', '888'): why.append('that number is toll-free, find their own')
    elif phone in phones or phone in used: why.append('that number is on the list already, leave it out')
    if not town or st not in STATES: why.append('needs a town and a state like PA')
    if not src: why.append('source must be the https page that shows the number: their own site, or their own page at the brokerage')
    if mail and not re.fullmatch(r'[^\s@]+@[^\s@]+\.[a-z]{2,}', mail): why.append('email is not an address, leave it empty')
    if x.get('alive') != 'active': why.append('alive must be active, with a sign of life from the last 12 months. Otherwise leave them out')
    if not 20 <= len(facts) <= 200: why.append(f'facts has {len(facts)} characters, not 20 to 200')
    sold, years, price = num(x.get('sold'), 20000), num(x.get('years'), 10) or 1, num(x.get('price'), 1e8) or 0
    a_year = sold / years if sold else 0
    if not sold: why.append('sold must be how many homes they sold, as a number. When nothing shows it, leave them out')
    elif not re.search(rf'\b{int(sold)}{HOMES}', facts.replace(',', ''), re.I): why.append(f'facts must say how many homes they sold and in which time, with the same number: {int(sold)}')
    elif a_year < (10 if price >= DEAR else FEW): why.append(f'sells about {a_year:.0f} homes a year, too few to carry this. Leave them out')
    elif a_year > MANY: why.append(f'sells about {a_year:.0f} homes a year, so they have people for marketing. Leave them out')
    if (num(x.get('agents'), 10000) or 1) > CROWD: why.append('too many agents, they have people for marketing. Leave them out')
    if not 12 <= words(opener) <= 45 or len(opener) > 300: why.append(f'opener has {words(opener)} words, not 12 to 45')
    if 'Kris with KBP Agency' not in opener: why.append('opener must say "Kris with KBP Agency"')
    if not opener.endswith('?'): why.append('opener must end with one easy question')
    if not 5 <= words(line) <= 25: why.append(f'line has {words(line)} words, not 5 to 25')
    given = set(re.findall(r'\d+(?:[.,]\d+)?', f'{facts} {name}')); odd = [n for n in re.findall(r'\d+(?:[.,]\d+)?', f'{opener} {line}') if n not in given]
    if odd: why.append(f"says a number that isn't in facts: {', '.join(odd)}")
    for r, t in NOTSAY:
        if re.search(r, f'{opener} {line}', re.I): why.append(t)
    if opener in said: why.append('has the same opener as another one')
    said.add(opener); used.add(phone)
    if why: bad.append(f"{i}. {name or 'no name'}: {'; '.join(why)}"); continue
    p, r, g = f'{phone[:3]}-{phone[3:6]}-{phone[6:]}', num(x.get('reviews'), 5000), num(x.get('rating'), 5)
    S.append({'name': name, 'askFor': person, 'phone': p, 'trade': 'Real estate team' if x.get('team') is True or re.search(r'\b(team|group)\b', name, re.I) else 'Real estate agent', 'town': town, 'state': st, 'tz': zone(town, st), 'sold': round(a_year), **({'price': int(price)} if price else {}), 'website': site, 'email': mail, 'owner': 'Kris',
              **({'reviews': int(r)} if r else {}), **({'rating': g} if r and g else {})})
    P.append({'phone': p, 'name': name, 'owner': person, 'website': site, 'email': mail, 'emailSource': src if mail else '', 'alive': x['alive'], 'facts': facts, 'opener': opener, 'line': line, **({'first': True} if x.get('first') is True else {})})
if bad: out('FIX THESE:\n- ' + '\n- '.join(bad), 1)
def free(id, col):
    n = 1
    while (id if n == 1 else f'{id}-{n}') in col: n += 1
    return id if n == 1 else f'{id}-{n}'
os.makedirs(f'{D}/out', exist_ok=True); done = []
for col, id, d in (('stock', free(f'{day}-estate', stock), {'day': day, 'at': at, 'by': 'Jarvis', 'label': f"Real estate, {now.strftime('%b')} {now.day}", 'areas': [s(a) for a in found.get('areas') or []], 'leads': S}), ('prep', free(day, prep), {'day': day, 'at': at, 'by': 'Jarvis', 'leads': P})):
    f = os.path.abspath(f'{D}/out/{col}-{id}.json'); json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); done.append(f'{col}  {id}  {f}')
out(f'OK, {len(S)} people. Save both, "stock" first. Collection, id, file:\n' + '\n'.join(done))
