#!/usr/bin/env python3
"""ears.py <what> [more]: names what the sound effects sound like to a listener, because the person making them can't hear them.
  020-elevator        a video: its effects alone, in pieces of 3.2 seconds, next to the cues that play in each piece
  creak               one sound from the library in sounds/
  273466:4.3-6.0      a piece of a recording from tools/sounds.py (seconds; add @0.8 to hear it at that speed)
A piece that sounds like something embarrassing or upsetting (a fart, a baby crying, a scream, a gunshot) is marked "<- WRONG?". Change that sound,
unless it's what the picture shows. The other names are hints: the model often says "Music" or "Speech" for short, quiet effects.

The model is MIT's Audio Spectrogram Transformer (BSD-3), trained to name 527 kinds of sound. It downloads once, 350 MB, into .cache/ears."""
import json, os, pathlib, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
try:
    import numpy as np, soundfile as sf, torch
    from transformers import ASTFeatureExtractor, ASTForAudioClassification
except ImportError:                                        # torch lives with the natural voice (setup.sh natural)
    py = ROOT / '.cache' / 'qwen' / 'venv' / 'bin' / 'python'
    if not py.exists() or os.environ.get('EARS'):
        sys.exit('ears: skipped, run "bash setup.sh natural" first')
    os.environ['EARS'] = '1'; os.execv(py, [str(py), *sys.argv])

MODEL, WEB = ROOT / '.cache' / 'ears', 'https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593/resolve/main/'
BAD = {'Fart', 'Burping, eructation', 'Baby cry, infant cry', 'Crying, sobbing', 'Screaming', 'Whimper', 'Wail, moan', 'Groan', 'Gunshot, gunfire', 'Machine gun', 'Fusillade',
       'Artillery fire', 'Snoring', 'Hiccup', 'Retching', 'Throat clearing', 'Civil defense siren', 'Police car (siren)', 'Ambulance (siren)', 'Fire engine, fire truck (siren)'}
PIECE = 3.2

def load():
    MODEL.mkdir(parents=True, exist_ok=True)
    for f in ('config.json', 'preprocessor_config.json', 'model.safetensors'):
        if not (MODEL / f).exists():
            part = MODEL / (f + '.part'); urllib.request.urlretrieve(WEB + f, part); part.rename(MODEL / f)
    torch.set_num_threads(3)
    return ASTForAudioClassification.from_pretrained(MODEL).eval(), ASTFeatureExtractor.from_pretrained(MODEL)

def clip(path, a=0.0, b=None, speed=1.0):
    x, sr = sf.read(path); x = x if x.ndim == 1 else x.mean(1); x = x[int(a * sr):int(b * sr) if b else None]
    low = np.fft.rfft(x); low[np.fft.rfftfreq(len(x), 1 / sr) > 7600 / max(speed, 1)] = 0; x = np.fft.irfft(low, len(x))      # nothing above what 16 kHz can hold
    return np.interp(np.arange(0, len(x) - 1, sr * speed / 16000), np.arange(len(x)), x).astype(np.float32)

def name(model, clips):
    net, prep = model; out = []
    for k in range(0, len(clips), 4):
        with torch.no_grad():
            x = [c / max(1e-6, abs(c).max()) * 0.7 for c in clips[k:k + 4]]
            out += list(torch.sigmoid(net(**prep(x, sampling_rate=16000, return_tensors='pt')).logits).numpy())
    return out

def show(p, labels):
    top = [k for k in np.argsort(-p)[:5] if p[k] > 0.05]; wrong = [k for k in range(len(p)) if labels[k] in BAD and p[k] > 0.2]
    return ', '.join(f'{labels[k]} {p[k]:.2f}' for k in top) or 'nothing clear', ', '.join(f'{labels[k]} {p[k]:.2f}' for k in wrong)

def main(args):
    model = load(); labels = model[0].config.id2label; bad = 0
    for a in args:
        if (ROOT / 'videos' / a).is_dir():
            from mix import Clock
            tl = json.loads((ROOT / 'out' / a / 'timeline.json').read_text()); when = Clock(tl); lib = json.loads((ROOT / 'sounds' / 'index.json').read_text())
            spans = []
            for c in json.loads((ROOT / 'videos' / a / 'sounds.json').read_text()):
                t = when(c['at']); s = lib[c['play']]; spans.append((t, when(c['until']) if 'until' in c else t + s['sec'] / c.get('speed', 1), c['play']))
            x = clip(ROOT / 'out' / a / 'effects.wav'); n = int(PIECE * 16000); starts = range(0, max(1, len(x) - 16000), n); print(a)
            for i, p in zip(starts, name(model, [x[i:i + n] for i in starts])):
                t = i / 16000; what, wrong = show(p, labels); bad += bool(wrong)
                print(f"  {t:4.1f}s  {what}" + (f"   <- WRONG? {wrong}. Playing: {', '.join(sorted({n for f, u, n in spans if f < t + PIECE and u > t}))}" if wrong else ''))
        else:
            piece, _, speed = a.partition('@'); rid, _, span = piece.partition(':'); f, _, t = span.partition('-')
            path = ROOT / '.cache' / 'sounds' / f'{rid}.ogg' if rid.isdigit() else ROOT / 'sounds' / f'{rid}.ogg'
            if not path.exists():
                sys.exit(f'{a}: no such video or sound' + (' here yet: run "python3 tools/sounds.py look ' + rid + '" first' if rid.isdigit() else ''))
            what, wrong = show(name(model, [clip(path, float(f or 0), float(t) if t else None, float(speed or 1))])[0], labels); bad += bool(wrong)
            print(f'  {a:26} {what}' + (f'   <- WRONG? {wrong}' if wrong else ''))
    return bad

if __name__ == '__main__':
    sys.exit(1 if main(sys.argv[1:] or sys.exit(__doc__)) else 0)
