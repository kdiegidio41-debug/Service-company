#!/usr/bin/env python3
"""mix.py <id> [more ids]: puts the sound effects under the voice.
out/<id>/voice-final.wav + videos/<id>/sounds.json + sounds/ -> out/<id>/sound.wav, which mux.sh puts in the video.

sounds.json is a list of cues. The names in "play" are the recordings in sounds/index.json (tools/sounds.py list).
  {"play": "wind", "at": "hook", "until": "tease"}         a background: loops from `at` to `until`
  {"play": "thud", "at": "hook:fell+0.3", "db": -3}        a hit: the moment it gets loud lands exactly on `at`
`at` and `until` are a beat ("hook", "end"), a word in it ("hook:fell"; "hook:the:1" is the second "the"), a share of a beat ("pump@0.35", the
same moment as tl.p('pump', 0.35, ...) in the scene), "finish" (the video's last moment) or seconds, plus an offset like "+0.3".
Optional: db (louder or quieter than normal), rise (dB it grows by from start to end), speed (0.5 = half speed, an octave lower),
bend (semitones it glides by), from (seconds into the recording), in / out (fade seconds), pan (-1 left to 1 right).

All effects together are turned up (5 dB at most) or down until they are as loud between the words as in the owner's reference clip (AIM)."""
import json, pathlib, re, subprocess, sys
import numpy as np, soundfile as sf
from master import LOUDNESS, PEAK, loudness

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
BED, HIT = -35.0, -25.0       # LUFS of a background and of the loudest moment of a hit; the voice is at -15.5
DUCK = 4.0                    # dB the effects step back while someone is talking
AIM = -23.0, -20.0, -16.0     # between words, dB below the voice: the middle, the loudest quarter and the loudest tenth of the reference clip
CLEAR = 7.0                   # dB every word stays above the effects under it, however loud a cue is set
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())

def shape(x, response):
    """Filter by a frequency response (no phase shift, so nothing moves in time)."""
    n = len(x) + SR // 4; f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, n) * response(f), n)[:len(x)]

def k_weight(f):
    """How loud each frequency sounds to people (the K curve that LUFS is built on)."""
    z = np.exp(-2j * np.pi * f / SR)
    a = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z ** 2) / (1 - 1.69065929318241 * z + 0.73248077421585 * z ** 2)
    b = (1 - 2 * z + z ** 2) / (1 - 1.99004745483398 * z + 0.99007225036621 * z ** 2)
    return np.abs(a * b)

def phone(f):
    """A phone's own speaker: next to nothing below 380 Hz."""
    return 1 / np.sqrt(1 + (380 / np.maximum(f, 1)) ** 6)

def level(x, win):
    """Loudness over time in LUFS, one value every 10 ms, averaged over `win` seconds."""
    p = np.concatenate([[0], np.cumsum(shape(x, k_weight) ** 2)]); n = int(win * SR); i = np.arange(0, len(x), SR // 100)
    lo, hi = np.clip(i - n // 2, 0, len(x)), np.clip(i + n // 2, 0, len(x))
    return -0.691 + 10 * np.log10((p[hi] - p[lo]) / n + 1e-10)

def loop(x):
    """A background that can repeat without a bump: its last half second is blended into its first."""
    n = min(SR // 2, len(x) // 4); u = np.linspace(0, np.pi / 2, n)
    return np.concatenate([x[:n] * np.sin(u) + x[-n:] * np.cos(u), x[n:-n]])

class Clock:
    """Turns "hook:fell+0.3" into seconds."""
    def __init__(self, tl):
        self.tl = tl
    def __call__(self, at):
        if not isinstance(at, str):
            return float(at)
        name, off = re.fullmatch(r'(.+?)([+-][\d.]+)?', at).groups(); beat, word, nth = (name.split(':') + ['', ''])[:3]
        off, nth = float(off or 0), int(nth or 0); beat, _, part = beat.partition('@')
        if beat == 'finish':
            return self.tl['duration'] + off
        line = next((l for l in self.tl['lines'] if l['beat'] == beat), None)
        if not line:
            sys.exit(f'{at}: no beat called {beat}')
        if part:                      # "pump@0.35": the scene's tl.p('pump', 0.35, ...), a share of the time until the next line starts
            i = self.tl['lines'].index(line); end = self.tl['lines'][i + 1]['start'] if i + 1 < len(self.tl['lines']) else self.tl['duration']
            return line['start'] + float(part) * (end - line['start']) + off
        if not word:
            return line['start'] + off
        said = [w['start'] for w in self.tl['words'] if line['start'] - 1e-3 <= w['start'] < line['end'] - 1e-3 and norm(w['w']) == norm(word)]
        if len(said) <= nth:
            sys.exit(f'{at}: "{word}" is said {len(said)} times in {beat}')
        return said[nth] + off

def build(vid):
    out, tl = ROOT / 'out' / vid, json.loads((ROOT / 'out' / vid / 'timeline.json').read_text())
    voice, sr = sf.read(out / 'voice-final.wav'); voice = voice if voice.ndim == 1 else voice.mean(1); assert sr == SR
    total = int(tl['duration'] * SR); voice = np.pad(voice, (0, max(0, total - len(voice))))[:total]
    path = ROOT / 'videos' / vid / 'sounds.json'
    if not path.exists():
        sf.write(out / 'sound.wav', voice, SR, subtype='PCM_24')
        print(f'  NO SOUND EFFECTS: {path.relative_to(ROOT)} is missing, so there is only the voice'); return False
    lib, when, bus, report = json.loads((ROOT / 'sounds' / 'index.json').read_text()), Clock(tl), np.zeros((total, 2)), []
    for c in json.loads(path.read_text()):
        s = lib.get(c['play']) or sys.exit(f"{c['play']}: not in sounds/index.json")
        x, sr = sf.read(ROOT / 'sounds' / s['file']); assert sr == SR and x.ndim == 1
        bed, at = s['kind'] == 'bed', when(c['at']); speed, bend = c.get('speed', 1.0), c.get('bend', 0.0)
        x = x[int(c.get('from', 0) * SR):]
        if bed:
            if 'until' not in c:
                sys.exit(f"{c['play']} at {c['at']}: a background needs \"until\"")
            y = loop(x); n = int((when(c['until']) - at) * SR); start = at
        else:
            hit = max(0.0, s.get('hit', 0) - c.get('from', 0)) / speed
            y = x; start = at - hit; n = int(len(x) / speed)
            if 'until' in c: n = min(n, int((when(c['until']) - start) * SR))
        if n <= 0:
            sys.exit(f"{c['play']} at {c['at']}: ends before it starts")
        if speed != 1 or bend or bed:
            pos = np.concatenate([[0], np.cumsum(np.full(n - 1, speed) * 2 ** (np.linspace(0, bend, n - 1) / 12))]) if n > 1 else np.zeros(1)
            if bed:
                grid = np.append(y, y[0]); a = np.interp(pos % len(y), np.arange(len(grid)), grid); b = np.interp((pos + len(y) / 2) % len(y), np.arange(len(grid)), grid)
                y = np.stack([a + 0.6 * b, a - 0.6 * b], 1) / np.sqrt(1.36)          # wide on headphones; on one speaker the second copy cancels out
            else:
                pos = pos[pos < len(y) - 1]; n = len(pos); y = np.interp(pos, np.arange(len(y)), y)
        else:
            y = y[:n].copy()
        db = (BED if bed else HIT) - s['lufs'] + c.get('db', 0)
        gain = np.full(n, 10 ** (db / 20)) * 10 ** (np.linspace(-c.get('rise', 0), 0, n) / 20)
        fi, fo = int(c.get('in', 0.12 if bed else 0.004) * SR), int(c.get('out', 0.2 if bed or 'until' in c else 0.03) * SR)
        for f, edge in ((min(fi, n), slice(None, min(fi, n))), (min(fo, n), slice(n - min(fo, n), None))):
            if f: gain[edge] *= np.sin(np.linspace(0, np.pi / 2, f))[::1 if edge.start is None else -1]
        if y.ndim == 1:
            p = (c.get('pan', 0) + 1) * np.pi / 4; y = np.stack([y * np.cos(p), y * np.sin(p)], 1) * np.sqrt(2)
        i = int(round(start * SR)); a, b = max(0, i), min(total, i + n)
        if b > a: bus[a:b] += (y * gain[:, None])[a - i:b - i]
        report.append((max(start, 0), c['play'], at))
    # below 45 Hz a phone plays nothing but still loses headroom; the dip at 2.6 kHz is where words get their clarity
    tone = lambda f: 1 / np.sqrt(1 + (45 / np.maximum(f, 1)) ** 6) * 10 ** (-3.0 * np.exp(-(np.log2(np.maximum(f, 1) / 2600) / 0.8) ** 2) / 20)
    bus = np.stack([shape(bus[:, k], tone) for k in (0, 1)], 1)
    # step back under each word: start 60 ms early, let go over a quarter of a second
    e = 20 * np.log10(np.sqrt(np.convolve(voice ** 2, np.ones(480) / 480, 'same')[::480]) + 1e-6); speech = np.percentile(e, 95)
    on = (e > speech - 24).astype(float); on = np.maximum.reduce([np.roll(on, -k) for k in range(7)]); g = np.empty_like(on); v = 0.0
    for k, o in enumerate(on):
        v = max(o, v - 0.04) if o < v else min(1.0, v + 0.2) if o > v else v; g[k] = v
    bus *= 10 ** (-DUCK * np.interp(np.arange(total), np.arange(len(g)) * 480, g) / 20)[:, None]
    lv, dry, trim = level(voice, 0.1), bus, 0.0
    for again in (True, True, False):
        # a sound that would still cover a word is turned down for just that word, so its first instant keeps its punch
        bus = dry * 10 ** (trim / 20); lf, less = level(bus.mean(1), 0.1), np.zeros(total // 480 + 2); moved = []
        for w in tl['words']:
            a, b = int(w['start'] * 100), max(int(w['end'] * 100), int(w['start'] * 100) + 5); said = np.percentile(lv[a:b], 80); over = CLEAR - (said - np.percentile(lf[a:b], 90))
            if over > 0 and said > LOUDNESS - 20:
                t = np.arange(len(less)); less = np.maximum(less, min(over, 14) * np.clip(np.minimum((t - a + 5) / 5, (b + 9 - t) / 9), 0, 1)); moved.append((over, w))
        bus = bus * 10 ** (-np.interp(np.arange(total), np.arange(len(less)) * 480, less) / 20)[:, None]
        # how it compares with the reference clip: only the moments where the voice itself is silent count
        m = bus.mean(1); fx = 20 * np.log10(np.sqrt(np.convolve(m ** 2, np.ones(480) / 480, 'same')[::480]) + 1e-7) - speech
        gap = (e < speech - 34)[:len(fx)]; q = np.percentile(fx[gap], [50, 75, 90])
        if again: trim = float(np.clip(trim + np.mean(np.array(AIM) - q), -9, 5))
    loud = [f"{w['w']} ({w['start']:.1f}s, by {o:.0f} dB)" for o, w in moved if o > 6]
    slow = np.convolve(10 ** (fx / 10), np.ones(100) / 100, 'same'); quiet, k = [], 0
    while k < len(slow):
        j = k
        while j < len(slow) and 10 * np.log10(slow[j] + 1e-9) < -42: j += 1
        if j - k > 80: quiet.append(f'{k / 100:.1f}-{j / 100:.1f}s')
        k = max(j, k + 1)
    sf.write(out / 'effects.wav', bus, SR, subtype='PCM_24')          # the effects alone, to listen to or check
    # the voice and effects together, at the same loudness and peak as before
    tmp, final = out / 'sound-mix.wav', out / 'sound.wav'; mix = voice[:, None] + bus; sf.write(tmp, mix * 0.5, SR, subtype='FLOAT'); gain = LOUDNESS - loudness(tmp)
    for _ in range(2):
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(tmp), '-af',
                        f'volume={gain:.2f}dB,aresample=192000,alimiter=limit={10 ** (PEAK / 20):.4f}:attack=4:release=40:level=0,aresample=48000', '-c:a', 'pcm_s24le', str(final)], check=True)
        got = loudness(final); gain += LOUDNESS - got
        if abs(LOUDNESS - got) < 0.15: break
    tmp.unlink()
    good = -27 <= q[0] <= -19 and not quiet
    print(f"  effects: {len(report)} cues, {got:.1f} LUFS. Between words, below the voice: median {-q[0]:.0f} dB, loudest quarter {-q[1]:.0f}, loudest tenth {-q[2]:.0f} (aim: 23, 20, 16; trimmed {trim:+.1f})"
          + (f"\n  <- SILENT under the voice: {', '.join(quiet)}" if quiet else '') + (f"\n  turned down under: {', '.join(loud)}" if loud else '')
          + ('' if -27 <= q[0] <= -19 else '\n  <- the backgrounds are too ' + ('quiet' if q[0] < -27 else 'loud')))
    return good

if __name__ == '__main__':
    ok = [build(v) for v in sys.argv[1:] or sys.exit(__doc__)]
    sys.exit(0)
