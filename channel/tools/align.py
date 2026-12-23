#!/usr/bin/env python3
"""Re-times the words in out/<id>/timeline.json to the real pauses in out/<id>/voice.wav.
voice.py only estimates word times from syllables; numbers ("1945") and full stops in the middle of
a line threw that off by up to a second. This finds the silences in each line, matches them to the
punctuation, and spreads the words over the speech in between. Runs automatically after voice.py."""
import itertools
import json
import pathlib
import re
import sys

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
ONES = [0, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 3, 1, 2, 2, 2, 2, 3, 2, 2]     # one=1 ... nineteen=2
TENS = [0, 0, 2, 2, 2, 2, 2, 3, 2, 2]


def number_syllables(s):
    n = int(s)
    if 1100 <= n <= 1999 and len(s) == 4:                             # spoken as a year
        a, b = divmod(n, 100)
        return number_syllables(str(a)) + (2 if b == 0 else (1 + ONES[b] if b < 10 else number_syllables(str(b))))
    out = 0
    if n >= 1000:
        out += number_syllables(str(n // 1000)) + 2; n %= 1000
    if n >= 100:
        out += ONES[n // 100] + 2; n %= 100
    if n >= 20:
        out += TENS[n // 10]; n %= 10
    return max(1, out + ONES[n])


def syllables(tok):
    w = tok.lower().replace(",", "") if re.search(r"\d", tok) else tok.lower()
    total = sum(number_syllables(m) for m in re.findall(r"\d+", w))
    w = re.sub(r"[^a-z]", "", w)
    if not w:
        return max(1, total)
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1 and not w.endswith(("le", "ee")):
        n -= 1
    if w.endswith("ed") and n > 1 and not w.endswith(("ted", "ded")):
        n -= 1
    return total + max(1, n)


def silences(clip, sr, floor=0.045, shortest=0.07):
    hop = int(sr * 0.005)
    n = len(clip) // hop
    env = np.sqrt(np.mean(clip[: n * hop].reshape(n, hop) ** 2, axis=1))
    env = np.convolve(env, np.ones(3) / 3, mode="same")
    limit, out, start = floor * np.percentile(env, 95), [], None
    for i, v in enumerate(env):
        if v < limit and start is None:
            start = i
        if start is not None and (v >= limit or i == n - 1):
            a, b = start * 0.005, i * 0.005
            if b - a >= shortest and a > 0.08 and b < len(clip) / sr - 0.08:
                out.append((a, b))
            start = None
    return out


def align_line(tokens, clip, sr):
    """Start and end of every token, in seconds from the start of the clip."""
    dur, w = len(clip) / sr, [0.35 + syllables(t) for t in tokens]
    stops = [i for i, t in enumerate(tokens[:-1]) if re.search(r"[.,?!;:]\*?[\"']?$", t)]
    quiet, best = silences(clip, sr), None
    options = [None] + list(range(len(quiet)))
    for pick in itertools.product(options, repeat=len(stops)):
        used = [p for p in pick if p is not None]
        if any(b <= a for a, b in zip(used, used[1:])):
            continue
        cuts = [(s, quiet[p]) for s, p in zip(stops, pick) if p is not None]
        edges, t0, i0 = [], 0.0, 0
        for s, (a, b) in cuts:
            edges.append((i0, s + 1, t0, a)); t0, i0 = b, s + 1
        edges.append((i0, len(tokens), t0, dur))
        speech = sum(b - a for _, _, a, b in edges)
        rate = speech / sum(w)
        cost = sum((b - a - rate * sum(w[i:j])) ** 2 / (0.03 * sum(w[i:j])) for i, j, a, b in edges)
        for s, p in zip(stops, pick):
            full = re.search(r"[.?!]", tokens[s])
            cost += (1.2 if full else 0.25) if p is None else -min(0.4, quiet[p][1] - quiet[p][0]) * (3 if full else 2)
        cost += sum(max(0, b - a - 0.1) * 6 for k, (a, b) in enumerate(quiet) if k not in used)   # a long pause belongs to a comma or full stop
        if best is None or cost < best[0]:
            best = (cost, edges)
    times = []
    for i, j, a, b in best[1]:
        tot, cum = sum(w[i:j]), 0.0
        for k in range(i, j):
            times.append((a + (b - a) * cum / tot, a + (b - a) * (cum + w[k]) / tot)); cum += w[k]
    return times


def main(vid):
    out = ROOT / "out" / vid
    spec, tl = json.loads((ROOT / "videos" / vid / "script.json").read_text()), json.loads((out / "timeline.json").read_text())
    audio, sr = sf.read(out / "voice.wav")
    words, moved = [], []
    for ln, src in zip(tl["lines"], spec["lines"]):
        tokens = src["text"].split()
        clip = audio[int(ln["start"] * sr): int(ln["end"] * sr)]
        for tok, (a, b) in zip(tokens, align_line(tokens, clip, sr)):
            display = re.sub(r"[^\w'’-]", "", tok.replace("*", ""))
            if display:
                words.append({"w": display, "start": round(ln["start"] + a, 3), "end": round(ln["start"] + b, 3), "hl": "*" in tok})
    if len(words) != len(tl["words"]):
        sys.exit(f"align: {vid} has {len(words)} words in the script but {len(tl['words'])} in the timeline; run voice.py again")
    moved = [abs(a["start"] - b["start"]) for a, b in zip(words, tl["words"])]
    tl["words"], tl["aligned"] = words, True
    (out / "timeline.json").write_text(json.dumps(tl, indent=1))
    print(f"  aligned {vid}: words moved {np.mean(moved):.2f}s on average, {max(moved):.2f}s at most")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: align.py <video-id> [more ids]")
    for v in sys.argv[1:]:
        main(v)
