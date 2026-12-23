#!/usr/bin/env python3
"""Re-times the words in out/<id>/timeline.json to the real pauses in out/<id>/voice.wav.
voice.py only estimates word times from syllables; numbers ("1945") and full stops in the middle of
a line threw that off by up to a second. This finds the silences in each line, matches them to the
punctuation, and spreads the words over the speech in between. Then a small speech-to-text model listens to the
narration and pins every word to the moment it's heard (without the model it keeps the pause timing).
Runs automatically after voice.py."""
import difflib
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


def hear(audio, sr):
    """The narration as a speech-to-text model hears it: [(word, seconds)], or None if the model isn't installed."""
    model = ROOT / ".cache/asr/model.int8.onnx"
    try:
        import sherpa_onnx
    except ImportError:
        return None
    if not model.exists():
        return None
    rec = sherpa_onnx.OfflineRecognizer.from_nemo_ctc(model=str(model), tokens=str(model.with_name("tokens.txt")), num_threads=2)
    s, n = rec.create_stream(), int(len(audio) * 16000 / sr)      # the model listens at 16 kHz
    s.accept_waveform(16000, np.interp(np.arange(n) * sr / 16000, np.arange(len(audio)), audio).astype(np.float32))
    rec.decode_stream(s)
    out = []
    for tok, t in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith((" ", "\u2581")) or not out:
            out.append([tok.replace("\u2581", "").strip(), t])
        else:
            out[-1][0] += tok
    return out


def pin(words, first, heard):
    """Moves each word to where it was heard. `first` holds the index of the first word of every line (the audio is cut there, so
    those times are exact). Words the model wrote differently ("18" / "eighteen") are spread between their neighbours."""
    norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
    pairs = [(m.a + k, heard[m.b + k][1]) for m in difflib.SequenceMatcher(None, [norm(w["w"]) for w in words], [norm(h) for h, _ in heard],
             autojunk=False).get_matching_blocks() for k in range(m.size)]
    if len(pairs) < 0.6 * len(words):
        return None
    lag = float(np.median([words[i]["start"] - t for i, t in pairs]))      # the model reports words slightly early or late, always by the same amount
    at = {i: words[i]["start"] for i in first}
    for i, t in pairs:
        if i not in at and abs(t + lag - words[i]["start"]) < 0.9:
            at[i] = t + lag
    keep, last = {}, -1.0
    for i in sorted(at):                                                  # times must run forward; a line's first word always wins
        while i in first and keep and max(keep) not in first and at[i] <= keep[max(keep)] + 0.04:
            del keep[max(keep)]
        last = keep[max(keep)] if keep else -1.0
        if at[i] > last + 0.04 or i in first:
            keep[i] = at[i]
    idx, starts = sorted(keep), [w["start"] for w in words]
    line_of = [max(f for f in first if f <= i) for i in range(len(words))]
    for a, b in zip(idx, idx[1:] + [None]):
        run = list(range(a, b if b is not None else len(words)))
        if b is not None and line_of[b] != line_of[a]:                    # up to the end of this line, not into the pause after it
            stop = words[run[-1]]["end"]
        else:
            stop = keep[b] if b is not None else words[-1]["end"]
        w = [0.35 + syllables(words[i]["w"]) for i in run]
        for k, i in enumerate(run):
            starts[i] = keep[a] + (stop - keep[a]) * sum(w[:k]) / sum(w)
    for i, w in enumerate(words):
        nxt = starts[i + 1] if i + 1 < len(words) and line_of[i + 1] == line_of[i] else w["end"]
        w["start"], w["end"] = round(starts[i], 3), round(max(starts[i] + 0.05, min(nxt, max(w["end"], starts[i] + 0.12)) if nxt > starts[i] else starts[i] + 0.05), 3)
    return lag


def main(vid):
    out = ROOT / "out" / vid
    spec, tl = json.loads((ROOT / "videos" / vid / "script.json").read_text()), json.loads((out / "timeline.json").read_text())
    audio, sr = sf.read(out / "voice.wav")
    words, first = [], []
    for ln, src in zip(tl["lines"], spec["lines"]):
        tokens = src["text"].split()
        first.append(len(words))
        clip = audio[int(ln["start"] * sr): int(ln["end"] * sr)]
        for tok, (a, b) in zip(tokens, align_line(tokens, clip, sr)):
            display = re.sub(r"[^\w'’-]", "", tok.replace("*", ""))
            if display:
                words.append({"w": display, "start": round(ln["start"] + a, 3), "end": round(ln["start"] + b, 3), "hl": "*" in tok})
    if len(words) != len(tl["words"]):
        sys.exit(f"align: {vid} has {len(words)} words in the script but {len(tl['words'])} in the timeline; run voice.py again")
    by_pause, heard = [w["start"] for w in words], hear(audio, sr)
    pinned = heard is not None and pin(words, set(first), heard) is not None
    moved = [abs(a["start"] - b) for a, b in zip(words, by_pause)]
    tl["words"], tl["aligned"] = words, "heard" if pinned else "pauses"
    (out / "timeline.json").write_text(json.dumps(tl, indent=1))
    if pinned:
        norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
        said, got = [norm(w["w"]) for w in words], {norm(h) for h, _ in heard}
        like = lambda n: any(difflib.SequenceMatcher(None, n, g).ratio() > 0.78 for g in got)      # a small spelling slip isn't a blurred word
        miss = sorted({w["w"] for w, n in zip(words, said) if n not in got and not re.search(r"\d", n) and not like(n)})
        print(f"  aligned {vid}: every word pinned to where it's heard (moved {np.mean(moved):.2f}s on average, {max(moved):.2f}s at most)"
              + (f"; check how these sound: {', '.join(miss)}" if miss else "; every word is clear"))
    else:
        print(f"  aligned {vid} to its pauses only (no speech model in .cache/asr; run setup.sh)")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: align.py <video-id> [more ids]")
    for v in sys.argv[1:]:
        main(v)
