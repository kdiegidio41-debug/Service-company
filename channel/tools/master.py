#!/usr/bin/env python3
"""master.py <id>: the narration's final sound, out/<id>/voice.wav -> out/<id>/voice-final.wav.

A compressor makes every syllable equally loud, and that sounds flat. This does the opposite: stressed syllables come up a little,
throwaway ones go down a little, then one fixed gain sets the loudness and a limiter catches only the short peaks.
Measured Dec 23, 2026, loud to soft syllables: the owner's reference clip 15 dB; ours with a compressor 9 to 11; ours now 12 to 14."""
import json, pathlib, re, subprocess, sys
import numpy as np, soundfile as sf

LOUDNESS = -15.5   # LUFS, the same as the reference clip
PEAK = -1.1        # dBFS
PUNCH = 0.35       # how much further apart loud and soft syllables get at most
LIVELY = 12.0      # dB between loud and soft syllables. The voices that keep their own pace are left as recorded when they have this much
                   # (their own recordings do), and get only as much lift as they need when one take comes out flatter

def emphasis(x, sr, punch=PUNCH):
    hop, win = sr // 200, sr // 25                                   # every 5 ms, over 40 ms
    power = np.convolve(x ** 2, np.ones(win) / win, 'same')[::hop]
    db = 10 * np.log10(power + 1e-9)
    speech = db[db > np.percentile(db, 95) - 30]
    gain = np.clip((db - np.median(speech)) * punch, -2.5, 2.5)
    k = np.hanning(13); gain = np.convolve(np.pad(gain, 6, 'edge'), k / k.sum(), 'valid')   # smooth over about 30 ms, so it never clicks
    return x * 10 ** (np.interp(np.arange(len(x)), np.arange(len(gain)) * hop, gain) / 20)

def loudness(path):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])

def movement(x, sr):
    """Loud against soft syllables, in dB. The reference clip has 15; a compressed, flat-sounding read about 9."""
    n = int(sr * 0.12)
    db = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-9)
    db = db[db > np.percentile(db, 95) - 22]
    return np.percentile(db, 90) - np.percentile(db, 10)

if __name__ == '__main__':
    d = pathlib.Path(__file__).resolve().parent.parent / 'out' / sys.argv[1]
    x, sr = sf.read(d / 'voice.wav')
    tmp, out = d / 'voice-shaped.wav', d / 'voice-final.wav'
    voice = json.loads((d / 'timeline.json').read_text()).get('voice', '')
    x = x if x.ndim == 1 else x.mean(1)
    if voice.startswith('qwen:') or ':' not in voice:
        shaped = emphasis(x, sr)
    else:
        shaped = next((y for p in (0, 0.1, 0.2, PUNCH) for y in [emphasis(x, sr, p) if p else x] if movement(y, sr) >= LIVELY), None)
        shaped = emphasis(x, sr) if shaped is None else shaped
    sf.write(tmp, shaped * 0.5, sr, subtype='FLOAT')
    gain = LOUDNESS - loudness(tmp)
    for _ in range(2):                                              # the limiter takes a little loudness away; give it back once
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(tmp), '-af',
                        f'volume={gain:.2f}dB,aresample=192000,alimiter=limit={10 ** (PEAK / 20):.4f}:attack=4:release=40:level=0,aresample=48000',
                        '-c:a', 'pcm_s24le', str(out)], check=True)
        got = loudness(out); gain += LOUDNESS - got
        if abs(LOUDNESS - got) < 0.15: break
    tmp.unlink()
    m = movement(*sf.read(out))
    print(f'  sound: {got:.1f} LUFS, loud to soft {m:.1f} dB' + ('' if m >= LIVELY - 0.5 else '  <- FLAT: 12 or more is right'))
