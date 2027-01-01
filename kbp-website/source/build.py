"""Turns the final preview of the KBP site into the files a normal web host serves.
Usage: python3 build.py preview.html public https://kbp-agency.pages.dev [--probe]"""
import base64, hashlib, json, pathlib, re, sys

src, out, site = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3].rstrip('/')
probe = '--probe' in sys.argv
s = src.read_text(encoding='utf-8')
css = s[s.index('<style>') + 7:s.index('</style>')]
a = s.index('<script type="module">') + len('<script type="module">')
js = s[a:s.rindex('</script>')]

def once(text, old, new, what):
    assert text.count(old) == 1, f'{what}: found {text.count(old)} times'
    return text.replace(old, new)

def between(text, start, end, new, what):
    assert text.count(start) == 1, f'{what}: start found {text.count(start)} times'
    i = text.index(start); j = text.index(end, i)
    return text[:i] + new + text[j:]

# 1. Styles: drop the preview's own block, which was added at the very end.
mark = css.index('.preview-bar{'); head = css.rfind('/*$vite$:1*/', 0, mark)
assert head > 0 and mark - head < 40, 'preview styles are not where expected'
css = css[:head] + '/*$vite$:1*/'
assert 'preview' not in css and '.calendar iframe' in css and '.calendar-spot' in css

# 2. The address of the site.
js = once(js, 'var ec=`https://kbp-agency.whop.site`', f'var ec=`{site}`', 'address')

# 3. The real booking parts, as in src/components/Booking.tsx of the finished site. Google's calendar is see-through,
#    so the waiting message goes away once it has loaded.
js = between(js, 'function hc({className:e=``}){', 'function _c(e){',
    'function hc({className:e=``}){return L.jsxs(L.Fragment,{children:[L.jsx(`a`,{href:nc.url,className:`btn ${e} on-phones`,children:`Book a call`}),'
    'L.jsx(Es,{to:`book`,className:`btn ${e} on-roomy`,children:`Book a call`})]})}'
    'var kbpRoomy=`(min-width: 48rem) and (min-height: 37.5rem)`,kbpWatch=e=>{let t=window.matchMedia(kbpRoomy);return t.addEventListener(`change`,e),()=>t.removeEventListener(`change`,e)};'
    'function gc(){let e=I.useSyncExternalStore(kbpWatch,()=>window.matchMedia(kbpRoomy).matches,()=>!1),[n,r]=I.useState(!1),'
    't=L.jsx(`a`,{href:nc.url,className:`btn btn-light calendar-button`,children:`See open times`});'
    'return nc.onPage?L.jsx(`div`,{className:`calendar-spot`,children:e?L.jsxs(`div`,{className:`calendar`,children:[n?null:L.jsx(`p`,{children:`Loading open times…`}),'
    'L.jsx(`iframe`,{loading:`lazy`,onLoad:()=>r(!0),src:`${nc.url}?gv=true`,title:`Pick a time for your call`})]}):t}):t}', 'booking')

# Ad blockers hide anything named "post-ad", which left the phone without its sample ad.
js = once(js, '`post post-ad`', '`post post-yours`', 'sample ad')
assert 'post-ad' not in js + css

# 4. The privacy page says who hosts the site, so it has to name Cloudflare.
js = once(js, '`Last updated December 25, 2026`', '`Last updated January 1, 2027`', 'privacy date')
js = once(js, '`Our website runs on Whop, which also records visits to it, such as the pages you open, the ad or link that brought you here, and your device, IP address and general location. It uses cookies to do that.`',
    '`Our website runs on Cloudflare. Like any web host, it sees the pages you open, the ad or link that brought you here, and your device, IP address and general location, and it may keep records of that. It may also set a cookie to keep the site secure.`', 'privacy host')
js = once(js, 'and those names show up in our visit records.`', 'and those names can show up in the web host\'s records.`', 'privacy names')
js = once(js, 'Whop, which hosts this site and records the visits to it.`', 'Cloudflare, which hosts this site and handles the visits to it.`', 'privacy who')
assert not re.search(r'\bWhop\b|whop\.', js), 'Whop is still mentioned'

# 5. A normal page start: no preview bar, real addresses in the address bar, the right title on each page.
js = between(js, 'function ff(){let[e,t]=I.useState(0)', 'var pf=window.claude?.hot', '', 'preview shell')
js = js[:js.index('var pf=window.claude?.hot')] + (
    'var kbpRouter=hs({routeTree:df,scrollRestoration:!0});'
    'kbpRouter.subscribe(`onResolved`,e=>{document.title=e.toLocation.pathname.startsWith(`/privacy`)?`Privacy | KBP Agency`:af});'
    + ('window.__kbp={ld:of,title:af,body:rc.body,big:rc.title.join(` `),contact:R,book:nc.url};' if probe else '') +
    'ws.createRoot(document.getElementById(`app`)).render(L.jsx(I.StrictMode,{children:L.jsx(vs,{router:kbpRouter})}));')
assert 'window.claude' not in js and 'preview-' not in js and 'This is a picture of your live calendar' not in js, 'preview parts are left'

# The picture of the calendar was only for the preview.
js, n = re.subn(r'pc=\[\],mc=`data:image/webp;base64,[A-Za-z0-9+/=]+`;', 'pc=[];', js); assert n == 1, 'calendar picture'

# 6. Fonts and pictures go in their own files, so the page itself stays small.
assets = out / 'assets'; assets.mkdir(parents=True, exist_ok=True)
for old in assets.iterdir(): old.unlink()
EXT = {'font/woff2': 'woff2', 'image/webp': 'webp'}
def save(data, name, ext):
    f = f'{name}-{hashlib.sha256(data).hexdigest()[:10]}.{ext}'; (assets / f).write_bytes(data); return f'/assets/{f}'
def pull(text, name):
    return re.sub(r'data:([a-z]+/[a-z0-9]+);base64,([A-Za-z0-9+/=]+)', lambda m: save(base64.b64decode(m[2]), name, EXT[m[1]]), text)
css, js = pull(css, 'font'), pull(js, 'pic')
assert 'base64,' not in css, 'something is still inside the styles'
css_url, js_url = save(css.encode(), 'site', 'css'), save(js.encode(), 'site', 'js')

(out / 'build.json').write_text(json.dumps({'css': css_url, 'js': js_url}))
for f in sorted(assets.iterdir()): print(f'{f.stat().st_size:>8} {f.name}')
print('left inside the code:', len(re.findall('base64,', js)))
