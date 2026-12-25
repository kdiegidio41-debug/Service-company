#!/usr/bin/env python3
"""sounds.py: the sound library in sounds/, which tools/mix.py puts under the voice.
  list [word]                                  what's in it
  find "cement mixer" [more searches]          search 19,873 more recordings by title, tags and labels
  look ID [ID ...]                             draw them (.cache/sounds/look.jpg): loudness over time, to choose where to cut
  add NAME ID bed|hit FROM-TO "what it is"     cut that piece out of recording ID and add it (seconds; add a number after it to cut lows below that many Hz)
  make [NAME ...]                              (re)make the sounds that are made in code (rush, cabin, hum, patter, whoomp, suck)

A bed is a background that loops. A hit lands: mix.py puts the moment it gets loud exactly where the cue says.
The recordings come from FSD50K (freesound.org). Only the ones their makers put in the public domain (CC0 1.0: any use, no credit needed) are in the
search list, checked one by one against FSD50K's own license file on Dec 24, 2026. sounds/index.json still records who made each one."""
import gzip, io, json, pathlib, re, subprocess, sys, urllib.request
import numpy as np, soundfile as sf
from mix import ROOT, SR, level, phone, shape

LIB, CACHE, INDEX = ROOT / 'sounds', ROOT / '.cache' / 'sounds', ROOT / 'sounds' / 'index.json'
DATA = 'https://huggingface.co/datasets/Atotti/fsd50k-cc0-Qwen3-Omni-captioned/resolve/main/data/train-0000{}-of-00003.parquet'
search = lambda: [dict(zip(('id', 'file', 'group', 'row', 'sec', 'title', 'words', 'by'), r)) for r in json.loads(gzip.decompress((LIB / 'search.json.gz').read_bytes()))]

class Remote(io.RawIOBase):
    """Reads parts of a big file on the web, so one recording doesn't mean downloading 400 MB."""
    def __init__(self, url):
        self.url, self.at = url, 0; self.size = int(self.get(0, 0)[1])
    def get(self, a, b):
        for k in range(5):
            try:
                with urllib.request.urlopen(urllib.request.Request(self.url, headers={'Range': f'bytes={a}-{b}'}), timeout=60) as r:
                    return r.read(), r.headers['Content-Range'].split('/')[-1]
            except OSError as e:
                err = e
        sys.exit(f'could not download: {err}')
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at
    def seek(self, off, whence=0):
        self.at = off + (0, self.at, self.size)[whence]; return self.at
    def read(self, n=-1):
        n = self.size - self.at if n is None or n < 0 else min(n, self.size - self.at)
        if n <= 0: return b''
        data = self.get(self.at, self.at + n - 1)[0]; self.at += len(data); return data
    def readinto(self, b):
        d = self.read(len(b)); b[:len(d)] = d; return len(d)

def recording(rid):
    """The whole original recording, mono, 48 kHz."""
    f = CACHE / f'{rid}.ogg'
    if not f.exists():
        r = next((r for r in search() if r['id'] == rid), None) or sys.exit(f'{rid} is not in the search list')
        sys.path.append(str(CACHE / 'pyarrow'))
        try:
            import pyarrow.parquet as pq
        except ImportError:
            subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--target', str(CACHE / 'pyarrow'), 'pyarrow'], check=True)
            import pyarrow.parquet as pq
        row = pq.ParquetFile(Remote(DATA.format(r['file']))).read_row_group(r['group'], columns=['audio', 'name']).slice(r['row'], 1).to_pylist()[0]
        assert str(row['name']).split('.')[0] == rid
        CACHE.mkdir(parents=True, exist_ok=True); f.write_bytes(row['audio']['bytes'])
    x, sr = sf.read(f, always_2d=True); m = x.mean(1); assert sr == SR
    return x[:, 0] if (m ** 2).mean() < 0.02 * (x ** 2).mean() else m       # some have left and right upside down: together they'd cancel out

def overtones(x):
    """A deep thump is gone on a phone speaker. Bending its wave adds higher overtones of the same thump, just enough to hear it there too."""
    lost = lambda y: level(y, 0.1).max() - level(shape(y, phone), 0.1).max()
    if lost(x) <= 6: return x
    up = shape(np.tanh(6 * x / abs(x).max()), lambda f: 1 / np.sqrt((1 + (320 / np.maximum(f, 1)) ** 6) * (1 + (f / 3000) ** 6))); up *= abs(x).max() / abs(up).max()
    return next(y for db in range(-40, 21) if lost(y := x + up * 10 ** (db / 20)) <= 6 or db == 20)

def save(name, x, kind, what, source, low=40, hit=None):
    x = shape(x, lambda f: 1 / np.sqrt(1 + (low / np.maximum(f, 1)) ** 8)); n = min(192, len(x) // 8)
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); x = overtones(x); x *= 0.8 / abs(x).max()
    sf.write(LIB / f'{name}.ogg', x, SR, format='OGG', subtype='VORBIS'); x = sf.read(LIB / f'{name}.ogg')[0]
    info = dict(file=f'{name}.ogg', kind=kind, sec=round(len(x) / SR, 2), what=what)
    if kind == 'hit':
        e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')[::48])                 # where it lands: the first moment nearly as loud as its loudest
        info['hit'] = hit or round(int(np.argmax(e > e.max() * 0.4)) / 1000, 3)
    info['lufs'] = round(float(level(x, 0.2).max() if kind == 'hit' else np.percentile(level(x, 0.4), 75)), 1); info['source'] = source
    lib = json.loads(INDEX.read_text()) if INDEX.exists() else {}; lib[name] = info
    INDEX.write_text('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(lib[k], ensure_ascii=False)}' for k in sorted(lib)) + '\n}\n')
    print(f"  {name}: {kind}, {info['sec']}s" + (f", hit at {info['hit']}s" if 'hit' in info else ''))

def add(name, rid, kind, span, what, low=40):
    r = next((r for r in search() if r['id'] == rid), None) or sys.exit(f'{rid} is not in the search list')
    a, b = map(float, span.split('-')); x = recording(rid)[int(a * SR):int(b * SR)]
    save(name, x, kind, what, f"freesound.org sound {rid}, \"{r['title']}\" by {r['by']}, CC0 1.0, {span}s", float(low))

# ---- sounds made in code ----
def noise(sec, lo, hi, seed, soft=2):
    x = np.random.default_rng(seed).standard_normal(int(sec * SR))
    return shape(x, lambda f: (np.maximum(f, 1) / lo) ** -0.5 / np.sqrt((1 + (lo / np.maximum(f, 1)) ** (2 * soft)) * (1 + (f / hi) ** (2 * soft))))
def sway(sec, rate, depth, seed):
    """Slow random ups and downs, as a gain."""
    k = max(4, int(sec * rate)); p = np.random.default_rng(seed).uniform(-depth, depth, k); p[-1] = p[0]
    return 10 ** (np.interp(np.linspace(0, k - 1, int(sec * SR)), np.arange(k), p) / 20)
def rush():
    return noise(9, 260, 1700, 1) * sway(9, 3, 2.5, 2) + 0.5 * noise(9, 700, 900, 3, 4) * sway(9, 2, 6, 4), 'bed', 'air rushing past something falling'
def cabin():
    t = np.arange(9 * SR) / SR; return noise(9, 120, 2600, 5) + 0.05 * np.sin(2 * np.pi * 118 * t) * sway(9, 1, 2, 6), 'bed', 'inside a flying jet'
def hum():
    t = np.arange(8 * SR) / SR; r = np.random.default_rng(8)
    x = sum(a * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) for f, a in ((100, .5), (200, 1), (201, .5), (300, .6), (400, .5), (602, .25), (800, .15), (1200, .06)))
    return x * sway(8, 4, 1, 9) / 3 + 0.25 * noise(8, 300, 1500, 10), 'bed', 'a big electric motor humming'
def patter():
    r = np.random.default_rng(11); x = np.zeros(8 * SR + 4800); t = 0.0
    while t < 7.95:
        n = int(r.uniform(.010, .022) * SR); u = np.arange(n) / SR; f = r.uniform(900, 2600)
        x[int(t * SR):int(t * SR) + n] += r.uniform(.3, 1) * np.exp(-u * r.uniform(250, 420)) * (np.sin(2 * np.pi * f * u) + 0.5 * r.standard_normal(n)); t += r.exponential(1 / 34)
    return shape(x[:8 * SR], lambda f: 1 / np.sqrt(1 + (f / 6000) ** 4)), 'bed', 'hundreds of tiny feet'
def whoomp():
    t = np.arange(int(1.1 * SR)) / SR; f = 58 + 130 * np.exp(-t * 9)
    x = np.tanh(3.2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.2)) + 1.4 * noise(1.1, 180, 700, 12) / 3 * np.exp(-t * 7)
    return x * np.minimum(1, t / 0.012), 'hit', 'a big soft burst of trapped air'
def suck():
    n = int(0.9 * SR); u = np.arange(n) / n; w = 2048; x = np.zeros(n + w); z = np.random.default_rng(13).standard_normal(n + w); f = np.fft.rfftfreq(w, 1 / SR); h = np.hanning(w)
    for i in range(0, n, w // 4):
        c = 350 * 2 ** (3.2 * i / n); x[i:i + w] += np.fft.irfft(np.fft.rfft(z[i:i + w] * h) * np.exp(-(np.log2(np.maximum(f, 1) / c) / 0.7) ** 2)) * h
    return np.pad(x[:n] * 10 ** (26 * (u - 1) / 20) * np.minimum(1, (1 - u) / 0.02), (0, 960)), 'hit', 'air being sucked in, faster and faster, then stopping', 0.88
MADE = dict(rush=rush, cabin=cabin, hum=hum, patter=patter, whoomp=whoomp, suck=suck)

if __name__ == '__main__':
    cmd, args = (sys.argv[1], sys.argv[2:]) if len(sys.argv) > 1 else sys.exit(__doc__)
    if cmd == 'list':
        for k, s in json.loads(INDEX.read_text()).items():
            if not args or args[0].lower() in (k + ' ' + s['what']).lower(): print(f"{s['kind']}  {k:16} {s['sec']:5.1f}s  {s['what']}")
    elif cmd == 'find':
        every = search()
        for q in args:
            w = q.lower().split(); hits = [(sum(3 * (p in r['title'].lower()) + (p in r['words'].lower()) for p in w), r) for r in every if all(p in (r['title'] + ' ' + r['words']).lower() for p in w)]
            print(f'## {q}: {len(hits)}')
            for _, r in sorted(hits, key=lambda h: -h[0])[:12]: print(f"  {r['id']:>6} {r['sec']:5.1f}s  {r['title'][:50]:50}  {r['words'][:70]}")
    elif cmd == 'look':
        from PIL import Image, ImageDraw
        pic = Image.new('RGB', (1200, 130 * len(args)), (16, 18, 34)); d = ImageDraw.Draw(pic)
        for k, i in enumerate(args):
            x = recording(i); n = max(1, len(x) // 1200); e = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-6); e = np.clip((e - e.max() + 55) / 55, 0, 1) * 90
            for c, v in enumerate(e[:1200]): d.line((c, 130 * k + 125, c, 130 * k + 125 - v), fill=(255, 200, 60))
            sec = len(x) / SR; step = max(0.25, round(sec / 12 * 4) / 4); d.text((4, 130 * k + 2), f'{i}  {sec:.2f}s', fill=(255, 255, 255))
            for s in np.arange(0, sec, step): d.text((s / sec * 1200 + 2, 130 * k + 16), f'{s:.2f}', fill=(170, 255, 170)); d.line((s / sec * 1200, 130 * k + 16, s / sec * 1200, 130 * k + 126), fill=(80, 90, 130))
        CACHE.mkdir(parents=True, exist_ok=True); pic.save(CACHE / 'look.jpg'); print(CACHE / 'look.jpg')
    elif cmd == 'add' and len(args) >= 5:
        add(*args[:6])
    elif cmd == 'make':
        for k in args or MADE:
            x, kind, what, *hit = MADE[k](); save(k, x, kind, what, 'made in code for this channel (tools/sounds.py)', hit=hit[0] if hit else None)
    else:
        sys.exit(__doc__)
