#!/usr/bin/env python3
"""The scoreboard: what every post did, and what the winners share.
  python3 tools/score.py                         the table, then each trait compared (Instagram has the skip rate, so it leads)
  python3 tools/score.py add <id> <instagram|tiktok> "<posted, ET>" views=1427 reach=1157 skip=28.3 watch=25 likes=37 comments=0 shares=1 saves=2
      at="2026-12-25 13:39" if the numbers are older than now (Buffer's metricsUpdatedAt, in ET); without it, the time is now
  python3 tools/score.py followers instagram=12 tiktok=30
Numbers go into scoreboard.json. A new video also needs a line under "videos": kind (home | other), open (what the first frame is: "day, cut open" ...),
lines (of headline), len (seconds), voice, sound, next (true = the "Follow for" card, "plain" = only "Next:", false = none). skip = the share who swipe away in the first seconds."""
import json, sys, pathlib, datetime, statistics as st
from zoneinfo import ZoneInfo
P = pathlib.Path(__file__).resolve().parent.parent / 'scoreboard.json'; D = json.loads(P.read_text()); ET = ZoneInfo('America/New_York')
now = datetime.datetime.now(ET).replace(tzinfo=None); stamp = now.strftime('%Y-%m-%d %H:%M')

def save():
    j = json.dumps; rows = lambda items: ',\n'.join(items)
    P.write_text('{\n  "videos": {\n' + rows(f'    {j(k)}: {j(v)}' for k, v in D['videos'].items()) + '\n  },\n  "posts": [\n'
        + rows('    {' + ', '.join(f'{j(k)}: {j(v)}' for k, v in p.items() if k != 'checks') + ', "checks": [\n' + rows('      ' + j(c) for c in p['checks']) + '\n    ]}' for p in D['posts'])
        + '\n  ],\n  "followers": [\n' + rows('    ' + j(f) for f in D['followers']) + '\n  ]\n}\n')

def pairs(args):
    return {k: v if k == 'at' else float(v) if '.' in v else int(v) for k, v in (a.split('=') for a in args)}

def rho(a, b):
    """How strongly two lists go up and down together, by rank: 1 = always, 0 = nothing to do with each other, -1 = one goes up when the other goes down."""
    rank = lambda x: [sum(v < u for v in x) + sum(v == u for v in x) / 2 for u in x]
    a, b = rank(a), rank(b)
    return st.correlation(a, b) if len(set(a)) > 1 and len(set(b)) > 1 else 0

SIZES = ((28, 'under 28 s'), (42, '28 to 42 s'), (50, '42 to 50 s'), (60, '50 to 60 s'), (1e9, 'over a minute'))

def show():
    rows = []
    for p in D['posts']:
        v, c = D['videos'][p['id']], p['checks'][-1]; age = (datetime.datetime.fromisoformat(c['at']) - datetime.datetime.fromisoformat(p['posted'])).total_seconds() / 3600
        rows.append(dict(v, id=p['id'], on=p['on'], posted=p['posted'], age=age, size=next(n for top, n in SIZES if v['len'] <= top), pink=bool(v.get('duck')), share=100 * c['watch'] / v['len'], **c))
    for on in ('instagram', 'tiktok'):
        R = sorted((r for r in rows if r['on'] == on), key=lambda r: -r['views'])
        if not R: continue
        print(f"\n{on.upper()}\n{'video':20}{'posted':>13}{'after':>7}{'views':>7}{'skip':>7}{'watch':>12}{'likes':>7}{'sends':>7}{'saves':>7}  what it is")
        for r in R:
            print(f"{r['id']:20}{r['posted'][5:]:>13}{r['age']:>6.0f}h{r['views']:>7}{(str(r['skip']) + '%') if 'skip' in r else '-':>7}{r['watch']:>6}s {100 * r['watch'] / r['len']:>3.0f}%{r['likes']:>7}{r.get('shares', 0):>7}{r.get('saves', 0):>7}"
                  f"  {r['kind']}; {r['open']}; {r['lines']}-line headline; {r['len']:.0f}s; {r['voice']}{'; sound' if r['sound'] else ''}{'; follow card' if r['next'] is True else '; next card' if r['next'] else ''}")
        print('  what goes with it (middle value; few posts, so a lead and not proof):')
        for trait, name in (('kind', 'topic'), ('open', 'first frame'), ('lines', 'headline lines'), ('size', 'length'), ('voice', 'voice'), ('sound', 'sound effects'), ('next', 'follow card'), ('pink', 'pink duck')):
            G = {}
            for r in R: G.setdefault(r[trait], []).append(r)
            if len(G) > 1:
                cell = lambda k, g: f"{k}: {st.median(r['views'] for r in g):.0f} views" + (f", {st.median(r['skip'] for r in g if 'skip' in r):.0f}% skip" if any('skip' in r for r in g) else '') + f", {st.median(r['share'] for r in g):.0f}% watched ({len(g)})"
                print(f"    {name:15}" + '   |   '.join(cell(k, g) for k, g in sorted(G.items(), key=lambda kg: -st.median(r['views'] for r in kg[1]))))
        old = [r for r in R if r['age'] >= 12]
        if len(old) > 4:
            views = [r['views'] for r in old]
            print('    views follow   ' + '   |   '.join(f"{name} {rho([r[k] for r in old], views):+.2f}" for k, name in (('share', 'share watched'), ('watch', 'seconds watched'), ('len', 'length'), ('skip', 'swiped away'))
                  if all(k in r for r in old)) + '     (+1 = always together, 0 = nothing to do with each other, -1 = the opposite)')
        bad = [r['id'] for r in R if r.get('skip', 0) > 55]
        if bad: print(f"  opening failed (over 55% swiped away): {', '.join(bad)}. Don't repeat that kind of first second.")
        good = [r['id'] for r in R if r['views'] >= 1000]
        if good: print(f"  winners (1,000+ views): {', '.join(good)}. Make two more of that kind within three days.")
    print('\nfollowers: ' + '; '.join(', '.join(f'{k} {v}' for k, v in f.items() if k != 'at') + f" ({f['at']})" for f in D['followers'][-5:]))
    waiting = [i for i in D['videos'] if not any(p['id'] == i for p in D['posts'])]
    if waiting: print('no numbers yet: ' + ', '.join(waiting))

a = sys.argv[1:]
if a[:1] == ['add']:
    i, on, posted = a[1:4]
    if i not in D['videos'] or on not in ('instagram', 'tiktok'): sys.exit(f'{i} needs a line under "videos" in scoreboard.json, and the place is instagram or tiktok')
    p = next((p for p in D['posts'] if p['id'] == i and p['on'] == on), None)
    if not p: p = dict(id=i, on=on, posted=posted, checks=[]); D['posts'].append(p)
    p['checks'].append({'at': stamp, **pairs(a[4:])}); save(); print('added', i, on, p['checks'][-1])
elif a[:1] == ['followers']:
    D['followers'].append({'at': stamp, **pairs(a[1:])}); save(); print('added', D['followers'][-1])
elif a: sys.exit(__doc__)
else: show()
