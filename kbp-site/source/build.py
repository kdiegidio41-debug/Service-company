"""Turns the final preview of the KBP site into the files a normal web host serves, and adds the realtor side
(realtors.js and realtors.css, next to this file).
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
    'kbpRouter.subscribe(`onResolved`,e=>{let t=e.toLocation.pathname;document.title=t.startsWith(`/privacy`)?`Privacy | KBP Agency`:t.startsWith(`/realtors`)?kbpRealtorTitle:af});'
    + ('window.__kbp={ld:of,title:af,body:rc.body,big:rc.title.join(` `),contact:R,book:nc.url};' if probe else '') +
    'ws.createRoot(document.getElementById(`app`)).render(L.jsx(I.StrictMode,{children:L.jsx(vs,{router:kbpRouter})}));')
assert 'window.claude' not in js and 'preview-' not in js and 'This is a picture of your live calendar' not in js, 'preview parts are left'

# The picture of the calendar was only for the preview.
js, n = re.subn(r'pc=\[\],mc=`data:image/webp;base64,[A-Za-z0-9+/=]+`;', 'pc=[];', js); assert n == 1, 'calendar picture'

# 6. The realtor side. The home page's own parts take other words when they are on /realtors, and both pages get the switch.
here = pathlib.Path(__file__).parent
side = lambda f: (here / f).read_text(encoding='utf-8')
mine = '\n'.join(x for x in side('realtors.js').splitlines() if x.strip() and not x.startswith('//'))
for old, new, what in [
    # links to a section, the logo and the menu stay on the page they are on
    ('function Es({to:e,className:t,children:n}){return L.jsx(To,{to:`/`,hash:e,', 'function Es({to:e,className:t,children:n}){let kbpAt=I.useContext(KbpSide);return L.jsx(To,{to:kbpAt,hash:e,', 'section link'),
    ('function sl(){let e=I.useRef(null);', 'function sl({menu:kbpMenu=tc}){let kbpAt=I.useContext(KbpSide),e=I.useRef(null);', 'header'),
    ('L.jsx(To,{to:`/`,className:`header-logo`', 'L.jsx(To,{to:kbpAt,className:`header-logo`', 'logo'),
    ('children:tc.map(e=>L.jsx(Es,', 'children:kbpMenu.map(e=>L.jsx(Es,', 'menu'),
    ('L.jsx(`li`,{children:L.jsx(To,{to:`/privacy`,children:`Privacy`})})', 'L.jsx(`li`,{children:L.jsx(KbpOther,{})}),L.jsx(`li`,{children:L.jsx(To,{to:`/privacy`,children:`Privacy`})})', 'footer'),
    ('className:`wrap hero-grid`,children:[', 'className:`wrap hero-grid`,children:[L.jsx(KbpSwitch,{}),', 'hero'),
    # the scroll story
    ('function rf(){let{trade:e,setTrade:t}=ul(),', 'function rf({steps:kbpSteps=ac,end:kbpEnd}){let{trade:e,setTrade:t}=ul(),', 'story'),
    ('children:ac.map((n,r)=>L.jsxs(`li`', 'children:kbpSteps.map((n,r)=>L.jsxs(`li`', 'story steps'),
    ('children:ac.map((e,t)=>L.jsx(`button`', 'children:kbpSteps.map((e,t)=>L.jsx(`button`', 'story tabs'),
    ('r===0?L.jsxs(`div`,{className:`work`', 'r===0&&!kbpEnd?L.jsxs(`div`,{className:`work`', 'what do you do'),
    ('sc.map(n=>L.jsxs(`label`', 'kbpWork(n=>L.jsxs(`label`', 'real estate in the list'),
    ('L.jsx(sd,{className:`story-check`})', 'kbpEnd??L.jsx(sd,{className:`story-check`})', 'end of the story'),
    # the phone
    ('let{called:e,trade:t}=ul(),n=sc.find(e=>e.name===t),r=bl[t][0].memo;', 'let{called:e,trade:t,own:kbpOwn}=ul(),n=kbpOwn??sc.find(e=>e.name===t),r=n.memo??bl[t][0].memo;', 'phone'),
    ('children:[...e][0].toUpperCase()', 'children:n.initial??[...e][0].toUpperCase()', 'phone initial'),
    ('className:`post-go`,children:`Get a quote`', 'className:`post-go`,children:n.go??`Get a quote`', 'phone button'),
    ('L.jsxs(`strong`,{children:[`Get a quote from `,e]})', 'L.jsx(`strong`,{children:n.ask??`Get a quote from ${e}`})', 'phone form'),
    ('children:`What do you need done?`', 'children:n.question??`What do you need done?`', 'phone question'),
    ('oc.name,` wants a quote: `,r.charAt(0).toLowerCase()+r.slice(1),`.`', 'oc.name,n.notice??` wants a quote: ${r.charAt(0).toLowerCase()+r.slice(1)}.`', 'phone message'),
    # the pad, the questions and the calendar
    ('function bc(){', 'function bc({words:kbpPad=uc}){', 'pad'),
    ('L.jsx(`h2`,{children:uc.title}),uc.body.map(', 'L.jsx(`h2`,{children:kbpPad.title}),kbpPad.body.map(', 'pad words'),
    ('children:uc.list.map(', 'children:kbpPad.list.map(', 'pad list'),
    ('children:uc.note}', 'children:kbpPad.note}', 'pad note'),
    ('function tl(){', 'function tl({title:kbpTitle=dc,list:kbpList=fc,own:kbpOwn=[`Text Kris`,`and he\'ll answer you himself.`]}){', 'questions'),
    ('L.jsx(`h2`,{children:dc}),L.jsx(`dl`,{ref:e,children:fc.map(', 'L.jsx(`h2`,{children:kbpTitle}),L.jsx(`dl`,{ref:e,children:kbpList.map(', 'questions list'),
    ('children:`Text Kris`}),` `,`and he\'ll answer you himself.`', 'children:kbpOwn[0]}),` `,kbpOwn[1]', 'own question'),
    ('function cf(){', 'function cf({title:kbpTitle=nc.title,text:kbpText=nc.text}){', 'booking part'),
    ('L.jsx(`h2`,{children:nc.title}),L.jsx(`p`,{className:`book-lead`,children:nc.text})', 'L.jsx(`h2`,{children:kbpTitle}),L.jsx(`p`,{className:`book-lead`,children:kbpText})', 'booking words'),
    # the page itself
    (',uf=function(e){return new ts(e)}({component:ds}),df=uf.addChildren([', ';\n' + mine + '\nvar uf=function(e){return new ts(e)}({component:ds}),df=uf.addChildren([es({getParentRoute:()=>uf,path:`/realtors`,component:KbpRealtors}),', 'pages'),
    # the privacy page covers both
    ('The sample checks, the sample ad and the calculator work', 'The sample checks, the sample ads and the calculator work', 'privacy samples'),
    ('Some links we send already have a business\'s name in them so the page can show it,', 'Some links we send already have a business\'s name or town in them so the page can show it,', 'privacy links'),
]: js = once(js, old, new, what)
css += '\n@layer components{' + re.sub(r'\n\s*', '', re.sub(r'/\*.*?\*/', '', side('realtors.css'), flags=re.S)) + '}'
for name in re.findall(r'(?:className|id|role): ?[`\'"]([^`\'"]+)', mine): assert not re.search(r'\b(ad|ads|advert\w*|sponsor\w*|banner)\b', name), f'an ad blocker would hide "{name}"'

# 7. Fonts and pictures go in their own files, so the page itself stays small.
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
