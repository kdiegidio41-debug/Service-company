"""The natural voices, all free and run on this computer. voice.py calls read() with a name like "vox:vx-youtube-man" (program:voice).
The whole script is read in one take so the lines flow into each other, a speech-to-text model checks that every word is there, a take that
sits higher or lower than the voice's own recording is read again, and the take is cut back into lines. A take needs about four seconds per second of sound; it's kept in out/<id>/take-*.wav.

"qwen:aiden" is the voice of Dec 24 to 27, 2026: told to act lively, breaths cut short, then played up to 1.3 times faster. The owner didn't like
it. All the others keep their own pace and their own pauses (only gaps over 0.36 s get shorter), which is how they sound on the page with the
fifteen voices. PICKS below turns the number on that page into a name."""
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
HOME = ROOT / ".cache/qwen"                      # setup.sh puts the programs and the voice models here
MORE = ROOT / ".cache/voices"
MADE = ROOT / "voice-samples/fifteen/originals"  # recordings of the voices that were made up from a description: the reference that keeps them the same
PICKS = {1: "vox:vy-warm", 2: "vox:vx-youtube-man", 3: "vox:vy-hype", 4: "phonon:Easton", 5: "vox:vy-deep", 6: "vox:qd-dry-man", 7: "supertonic:M3",
         8: "phonon:Reuben", 9: "vox:qd-south-grandpa", 10: "vox:vx-tiktok-woman", 11: "vox:vx-demo-woman", 12: "phonon:Zoey", 13: "phonon:Lottie",
         14: "phonon:Captain Silas Blackwater", 15: "calm:aiden"}
PYTHON = {"qwen": HOME / "venv/bin/python", "calm": HOME / "venv/bin/python", "vox": MORE / "c/bin/python", "phonon": MORE / "a/bin/python",
          "supertonic": MORE / "a/bin/python"}   # each program needs its own set of packages
MODEL = {"qwen": HOME / "Qwen3-TTS-12Hz-1.7B-CustomVoice", "calm": HOME / "Qwen3-TTS-12Hz-1.7B-CustomVoice", "vox": MORE / "voxcpm2",
         "phonon": MORE / "phonon", "supertonic": MORE / "supertonic"}
STYLE = ("Speak fast and lively, like telling a friend a secret they won't believe. Punch the key words, let the pitch jump up and down, "
         "and keep a quick, bouncy rhythm with short pauses.")
CALM = "Relaxed, warm and natural, like explaining something interesting to a friend at the kitchen table. No rush."
SEEDS = (7, 11, 23, 5)                           # a take that drops or adds words is thrown away and read again with the next one
NEED = 0.95                                      # share of the script's words the listener must hear
FASTEST = 1.3                                    # speeding a voice up more than this starts to sound squeezed
LONGEST = 0.36                                   # seconds: the longest gap the unstretched voices keep
DRIFT = 1.3                                      # semitones: a take further than this from the voice's recording sounds like somebody else

norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())


def fastest(voice):
    """How much faster than recorded a voice may be played. Only the old one gets sped up at all."""
    return FASTEST if voice.startswith("qwen:") else 1.0


def generate(text, voice, seed, wav):
    """Runs in the voice's own Python, because each program needs different packages from the rest of the kit."""
    program, _, name = voice.partition(":")
    if program not in PYTHON:
        sys.exit(f'natural.py: unknown voice "{voice}"; the programs are {", ".join(PYTHON)}')
    if not PYTHON[program].exists() or not MODEL[program].exists():
        sys.exit(f"natural.py: {program} isn't installed on this machine; run: bash setup.sh {program}")
    job = {"program": program, "text": text, "voice": name, "seed": seed, "out": str(wav), "model": str(MODEL[program])}
    if program in ("qwen", "calm"):
        job["style"] = STYLE if program == "qwen" else CALM
    if program == "vox":
        job["reference"] = str(MADE / f"{name}.flac")
        if not pathlib.Path(job["reference"]).exists():
            sys.exit(f"natural.py: no recording of the voice {name} in {MADE}")
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(job, f)
    try:
        r = subprocess.run([str(PYTHON[program]), "-I", str(pathlib.Path(__file__).resolve()), f.name], capture_output=True, text=True,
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


def pitch(a, sr):
    """The low, middle and high of a voice's pitch in Hz (a quarter, half and three quarters of the voiced moments), by autocorrelation."""
    n, hop, lo, hi, out = int(0.04 * sr), int(0.01 * sr), int(sr / 400), int(sr / 70), []
    level = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, hop)])
    for k in np.where(level > 0.25 * np.percentile(level, 95))[0]:
        f = np.fft.rfft(a[k * hop:k * hop + n] * np.hanning(n), 4 * n)
        c = np.fft.irfft(np.abs(f) ** 2)[:hi + 1]
        j = lo + int(np.argmax(c[lo:hi]))
        if c[j] > 0.45 * c[0]:
            out.append(sr / j)
    return np.percentile(out, [25, 50, 75]) if out else None


def drift(a, sr, voice):
    """How many semitones a take sits above (+) or below (-) the recording of its voice; 0 for voices without one."""
    program, _, name = voice.partition(":")
    if program != "vox":
        return 0.0
    ref, rate = sf.read(MADE / f"{name}.flac", dtype="float32")
    x, y = pitch(a, sr), pitch(ref if ref.ndim == 1 else ref.mean(1), rate)
    return 0.0 if x is None or y is None else float((12 * np.log2(x / y)).mean())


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


def edges(a, sr, thr=0.012):
    """Where the speech in a clip starts and ends, with a little air around it (the same rule as trim() in voice.py)."""
    idx = np.where(np.abs(a) > thr)[0]
    return (0, len(a)) if len(idx) == 0 else (max(0, idx[0] - int(0.02 * sr)), min(len(a), idx[-1] + int(0.06 * sr)))


def soften(a, sr):
    """A 6 ms fade at both ends, so a cut never clicks."""
    n = min(len(a) // 2, int(0.006 * sr)); a = a.copy()
    if n:
        a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    return a


def read(out, lines, voice, trim, seeds=None):
    """One clip per line of the script, the sample rate, and the voice's own pauses between the lines (None for the old voice: voice.py sets them)."""
    import align
    program, _, name = voice.partition(":")
    tokens = [[t for t in ln.split()] for ln in lines]
    text, flat, best = " ".join(lines), [t for ln in tokens for t in ln], None
    for seed in seeds or SEEDS:
        key = f"{name}|{seed}|{STYLE}|{text}" if program == "qwen" else f"{voice}|{seed}|{text}"
        wav = out / f"take-{hashlib.sha1(key.encode()).hexdigest()[:10]}.wav"
        if not wav.exists():
            generate(text, voice, seed, wav)
        a, sr = sf.read(wav, dtype="float32")
        heard = align.hear(a, sr)
        if heard is None:
            sys.exit("natural.py: the speech model that checks the words is missing; run setup.sh")
        at, share = match(flat, heard)
        extra, off = len(heard) - len(flat), drift(a, sr, voice)
        print(f"  take (seed {seed}): {len(a) / sr:.1f}s, {share:.0%} of the words heard" + (f", {off:+.1f} semitones from its recording" if off else ""), flush=True)
        good = share - 0.03 * max(0.0, abs(off) - DRIFT)                 # a semitone too far weighs as much as three words in a hundred
        if best is None or good > best[0]:
            best = (good, share, a, sr, at)
        if share >= NEED and extra < 0.06 * len(flat) + 3 and abs(off) <= DRIFT:
            break
    _, share, a, sr, at = best
    if share < 0.9:
        sys.exit(f"natural.py: only {share:.0%} of the words were heard in the best take; change the wording or the seeds")
    a = a * (0.12 / max(1e-4, float(np.sqrt((a ** 2).mean()))))          # same level as the other voice
    clips = split(a, sr, tokens, at)
    if program == "qwen":
        return [tighten(trim(c, sr), sr) for c in clips], sr, None
    ends = [edges(c, sr) for c in clips]
    rests = [min(LONGEST, max(0.05, (len(c) - e[1] + f[0]) / sr)) for c, e, f in zip(clips, ends, ends[1:])]
    return [soften(tighten(c[x:y], sr, keep=LONGEST, rest=0.0), sr) for c, (x, y) in zip(clips, ends)], sr, [round(r, 3) for r in rests]


if __name__ == "__main__":                       # the part that runs in the voice's own Python
    job = json.load(open(sys.argv[1]))
    if job["program"] in ("qwen", "calm"):
        import torch
        from qwen_tts import Qwen3TTSModel
        torch.set_num_threads(os.cpu_count() or 4)
        torch.manual_seed(job["seed"])
        model = Qwen3TTSModel.from_pretrained(job["model"], device_map="cpu", dtype=torch.bfloat16)
        wavs, sr = model.generate_custom_voice(text=job["text"], speaker=job["voice"], language="English", instruct=job["style"],
                                               max_new_tokens=int(len(job["text"].split()) * 9 + 120), temperature=0.9, top_k=50, top_p=1.0)
        sf.write(job["out"], np.asarray(wavs[0], dtype=np.float32), sr)
    elif job["program"] == "vox":
        import torch
        torch.jit.script = lambda f, *a, **k: f                          # gone from this version of torch, and only used to go faster
        from voxcpm import VoxCPM
        torch.set_num_threads(os.cpu_count() or 4)
        torch.manual_seed(job["seed"])
        model = VoxCPM.from_pretrained(job["model"], load_denoiser=False, optimize=False, device="cpu", local_files_only=True)
        a = model.generate(text=job["text"], reference_wav_path=job["reference"], cfg_value=2.0, inference_timesteps=10)
        sf.write(job["out"], np.asarray(a, dtype=np.float32), model.tts_model.sample_rate)
    elif job["program"] == "phonon":
        import ptts
        ptts.TTS(job["model"] + "/model", lang="en", quant="q8", voice_catalog=job["model"] + "/voices.jsonl").save(job["out"], job["text"], voice=job["voice"])
    elif job["program"] == "supertonic":
        from supertonic import TTS
        t = TTS(model_dir=job["model"], auto_download=False, intra_op_num_threads=4, inter_op_num_threads=1)      # without the 4 it hangs here
        w, _ = t.synthesize(job["text"], voice_style=t.get_voice_style(voice_name=job["voice"]), lang="en", total_steps=16, speed=1.1)
        t.save_audio(w, job["out"])
