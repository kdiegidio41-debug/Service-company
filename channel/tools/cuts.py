#!/usr/bin/env python3
"""cuts.py <id>: every moment the picture changes at once in out/<id>/final.mp4, and the nearest spoken word, so a sound can start exactly there.
Prints lines like "4.23  tease-0.09", which go straight into "at" or "until" in sounds.json."""
import json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent

def cuts(vid):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / 'out' / vid / 'final.mp4'), '-vf', 'crop=iw:ih*0.45:0:ih*0.48,scale=54:48', '-an', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
                         check=True, capture_output=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, 48, 54, 3).astype(np.float32); d = np.abs(np.diff(f, axis=0)).mean((1, 2, 3))
    near = np.array([np.median(np.r_[d[max(0, i - 6):i], d[i + 1:i + 7]]) for i in range(len(d))])
    return [(i + 1) / 30 for i in range(len(d)) if d[i] > 9 and d[i] > 3.5 * near[i] and d[i] == d[max(0, i - 3):i + 4].max()]

if __name__ == '__main__':
    for vid in sys.argv[1:] or sys.exit(__doc__):
        tl = json.loads((ROOT / 'out' / vid / 'timeline.json').read_text()); print(f"{vid} ({tl['duration']:.1f}s)")
        spots = [(l['start'], l['beat']) for l in tl['lines']]
        for t in cuts(vid):
            s, name = min(spots, key=lambda p: abs(p[0] - t))
            if abs(s - t) > 0.35:
                w = min(tl['words'], key=lambda w: abs(w['start'] - t)); beat = next(l for l in tl['lines'] if l['start'] - 1e-3 <= w['start'] < l['end'])
                k = lambda x: x.lower().strip('.,?!"\u201d\u201c'); same = [x for x in tl['words'] if beat['start'] - 1e-3 <= x['start'] < beat['end'] and k(x['w']) == k(w['w'])]
                s, name = w['start'], f"{beat['beat']}:{k(w['w'])}" + (f':{same.index(w)}' if len(same) > 1 else '')
            print(f'  {t:5.2f}  {name}{t - s:+.2f}')
