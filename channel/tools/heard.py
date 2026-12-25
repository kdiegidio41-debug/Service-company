#!/usr/bin/env python3
"""Listens to the finished file and compares it with its captions:  python3 tools/heard.py <id> [more ids]
Captions should be off by less than 0.25 s, and nearly every word should be heard. Uses the same small speech-to-text
model as align.py. Don't run it during a render."""
import difflib
import json
import re
import subprocess
import sys

import numpy as np

from align import ROOT, hear

norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
bad = False
for vid in sys.argv[1:] or sys.exit("usage: heard.py <video-id> [more ids]"):
    raw = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(ROOT / "out" / vid / "final.mp4"), "-vn", "-ac", "1", "-ar", "24000", "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    words, got = json.loads((ROOT / "out" / vid / "timeline.json").read_text())["words"], hear(np.frombuffer(raw, dtype=np.float32), 24000)
    if got is None:
        sys.exit("no speech model in .cache/asr; run setup.sh")
    pairs = [(m.a + k, m.b + k) for m in difflib.SequenceMatcher(None, [norm(w["w"]) for w in words], [norm(h) for h, _ in got], autojunk=False).get_matching_blocks() for k in range(m.size)]
    lag = np.array([words[a]["start"] - got[b][1] for a, b in pairs])
    off = float(np.abs(lag - np.median(lag)).max()) if len(lag) else 9.9        # the model is early or late by the same amount all the way through
    missed = sorted({words[i]["w"] for i in range(len(words))} - {words[a]["w"] for a, _ in pairs})
    ok = off < 0.25 and len(pairs) > 0.93 * len(words)
    bad |= not ok
    print(f"{'OK   ' if ok else 'CHECK'} {vid}: {len(pairs)} of {len(words)} words heard, captions off by {off:.2f}s at worst" + (f"; not heard: {', '.join(missed)}" if missed else ""))
sys.exit(bad)
