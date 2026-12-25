"""The natural voices (Qwen3-TTS, Apache 2.0, runs on this computer for free). voice.py calls read() when the voice name starts with "qwen:".
The whole script is read in one take so the lines flow into each other, a speech-to-text model checks that every word is there, and the
take is cut back into lines. The model reads slower than the channel's pace and takes long breaths, so pauses are shortened here and
voice.py speeds the lines up to the usual pace. A take needs about four seconds per second of sound; it's kept in out/<id>/take-*.wav."""
import difflib
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = ROOT / ".cache/qwen"                      # setup.sh puts the program and the voice model here
STYLE = ("Speak fast and lively, like telling a friend a secret they won't believe. Punch the key words, let the pitch jump up and down, "
         "and keep a quick, bouncy rhythm with short pauses.")
SEEDS = (7, 11, 23, 5)                           # a take that drops or adds words is thrown away and read again with the next one
NEED = 0.95                                      # share of the script's words the listener must hear
FASTEST = 1.3                                    # speeding a voice up more than this starts to sound squeezed

norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())


def generate(text, speaker, seed, wav):
    """Runs in the voice's own Python (.cache/qwen/venv), because it needs different packages from the rest of the kit."""
    if not (HOME / "venv/bin/python").exists() or not (HOME / "Qwen3-TTS-12Hz-1.7B-CustomVoice/model.safetensors").exists():
        sys.exit("natural.py: the natural voices aren't installed on this machine; run: bash setup.sh natural")
    job = {"text": text, "speaker": speaker, "seed": seed, "style": STYLE, "out": str(wav), "model": str(HOME / "Qwen3-TTS-12Hz-1.7B-CustomVoice")}
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(job, f)
    try:
        r = subprocess.run([str(HOME / "venv/bin/python"), "-I", str(pathlib.Path(__file__).resolve()), f.name], capture_output=True, text=True,
                           env={**os.environ, "HF_HUB_OFFLINE": "1"})
        if r.returncode or not pathlib.Path(wav).exists():
            sys.exit("natural.py: the voice didn't finish:\n" + r.stderr[-1500:])
    finally:
        os.unlink(f.name)


def match(tokens, heard):
    """When each script word is heard (None if it wasn't). Numbers are written differently ("18" / "eighteen"), so they don't count as missing."""
    m = difflib.SequenceMatcher(None, [norm(t) for t in tokens], [norm(h) for h, _ in heard], autojunk=False)
    at = [None] * len(tokens)
    for b in m.get_matching_blocks():
        for k in range(b.size):
            at[b.a + k] = heard[b.b + k][1]
    words = [i for i, t in enumerate(tokens) if not re.search(r"\d", t)]
    return at, sum(at[i] is not None for i in words) / max(1, len(words))


def loudness(a, sr, hop):
    n = len(a) // hop
    return 20 * np.log10(np.sqrt((a[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-6)


def split(a, sr, lines, at):
    """Cuts the take into one clip per line, at the quietest moment between the last word of a line and the first word of the next."""
    hop, cuts, i = int(0.01 * sr), [0], 0
    db = np.convolve(loudness(a, sr, hop), np.ones(5) / 5, mode="same")
    for ln in lines[:-1]:
        i += len(ln)
        before = next((at[k] for k in range(i - 1, -1, -1) if at[k] is not None), 0.0)
        after = next((at[k] for k in range(i, len(at)) if at[k] is not None), len(a) / sr)
        lo, hi = int(max(cuts[-1] / hop + 5, before * 100 + 8)), int(min(len(db) - 1, after * 100 + 6))
        cuts.append((lo + int(np.argmin(db[lo:hi]))) * hop if hi > lo + 1 else lo * hop)
    cuts.append(len(a))
    return [a[x:y] for x, y in zip(cuts, cuts[1:])]


def tighten(a, sr, keep=0.14, rest=0.22):
    """Shortens the breaths inside a line: a pause over 0.14 s keeps 0.14 s plus a fifth of what's left."""
    hop = int(0.01 * sr); db = loudness(a, sr, hop); quiet, n, out, i = db < np.percentile(db, 95) - 27, len(db), [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]:
            j += 1
        seg = a[i * hop:j * hop]
        if quiet[i] and i > 0 and j < n and (j - i) * 0.01 > keep:
            k = int((keep + rest * ((j - i) * 0.01 - keep)) * sr)
            seg = np.concatenate([seg[:k // 2], seg[len(seg) - (k - k // 2):]])
        out.append(seg); i = j
    return np.concatenate(out + [a[n * hop:]])


def faster(clips, sr, factor):
    """The same voice at the same pitch, read `factor` times faster."""
    if factor <= 1.01:
        return clips
    out = []
    for c in clips:
        r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", f"atempo={min(factor, FASTEST):.4f}",
                            "-f", "f32le", "-"], input=c.astype(np.float32).tobytes(), capture_output=True, check=True)
        out.append(np.frombuffer(r.stdout, dtype=np.float32).copy())
    return out


def read(out, lines, speaker, trim):
    """One clip per line of the script, plus the sample rate."""
    import align
    tokens = [[t for t in ln.split()] for ln in lines]
    text, flat, best = " ".join(lines), [t for ln in tokens for t in ln], None
    for seed in SEEDS:
        wav = out / f"take-{hashlib.sha1(f'{speaker}|{seed}|{STYLE}|{text}'.encode()).hexdigest()[:10]}.wav"
        if not wav.exists():
            generate(text, speaker, seed, wav)
        a, sr = sf.read(wav, dtype="float32")
        heard = align.hear(a, sr)
        if heard is None:
            sys.exit("natural.py: the speech model that checks the words is missing; run setup.sh")
        at, share = match(flat, heard)
        extra = len(heard) - len(flat)
        print(f"  take (seed {seed}): {len(a) / sr:.1f}s, {share:.0%} of the words heard")
        if best is None or share > best[0]:
            best = (share, a, sr, at)
        if share >= NEED and extra < 0.06 * len(flat) + 3:
            break
    share, a, sr, at = best
    if share < 0.9:
        sys.exit(f"natural.py: only {share:.0%} of the words were heard in the best take; change the wording or the seeds")
    a = a * (0.12 / max(1e-4, float(np.sqrt((a ** 2).mean()))))          # same level as the other voice
    return [tighten(trim(c, sr), sr) for c in split(a, sr, tokens, at)], sr


if __name__ == "__main__":                       # the part that runs in the voice's own Python
    job = json.load(open(sys.argv[1]))
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(os.cpu_count() or 4)
    torch.manual_seed(job["seed"])
    model = Qwen3TTSModel.from_pretrained(job["model"], device_map="cpu", dtype=torch.bfloat16)
    wavs, sr = model.generate_custom_voice(text=job["text"], speaker=job["speaker"], language="English", instruct=job["style"],
                                           max_new_tokens=int(len(job["text"].split()) * 9 + 120), temperature=0.9, top_k=50, top_p=1.0)
    sf.write(job["out"], np.asarray(wavs[0], dtype=np.float32), sr)
