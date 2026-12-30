#!/usr/bin/env python3
"""Turns videos/<id>/script.json into narration (out/<id>/voice.wav) and a timeline of
when every line and word is spoken (out/<id>/timeline.json). The scene and the captions
are both driven by that timeline, so the pictures always land on the words."""
import json
import pathlib
import re
import sys

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "vox:vx-youtube-man"     # "voice 2", for everything recorded since Dec 27, 2026 (tools/natural.py lists the others; a script can set its own "voice").
SPEED = 1.22                     # where the first read starts; the pace below decides the final speed
SYLLABLES = 5.0                  # a second, pauses included (about 235 words a minute): lively but easy to follow
GAP = 0.12                       # the basic pause between lines, in seconds; rhythm() varies it
MIN_TOTAL = 40.0      # seconds. Growth phase (Dec 22, 2026): faster narration beats the 60 s Creator Rewards
                      # floor, which only pays after 10k followers anyway. Raise to 62.5 once the accounts get there.
SAY = {"detour": "dˈiːtˌʊɹ", "fifteen": "fˈɪftˈiːn"}   # words the voice blurs, spelled out in sounds (it said "deter");
                      # align.py lists suspects after each run. Check a suspect by cutting its line out of voice.wav: the speech
                      # model sometimes trips over a word in a long read that it hears fine on its own ("fifteen hundred").
MIN_SPEED = 0.9       # slower than this starts to sound sleepy
LEAD = 0.25           # silence before the first word


def syllables(word):
    w = re.sub(r"[^a-z]", "", word.lower())
    if not w:
        return 1
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1 and not w.endswith(("le", "ee")):
        n -= 1
    return max(1, n)


def trim(a, sr, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    return a[max(0, idx[0] - int(0.02 * sr)): min(len(a), idx[-1] + int(0.06 * sr))]


def style(kokoro, name):
    """'am_michael' is one voice. 'am_michael/am_fenrir' takes the sound from the first and the delivery (pitch, stress,
    timing) from the second: Kokoro keeps them in separate halves of each voice."""
    sound, _, delivery = name.partition("/")
    v = kokoro.voices[sound].copy()
    if delivery:
        v[..., 128:] = kokoro.voices[delivery][..., 128:]
    return v.astype(np.float32)


def sounds(kokoro, text, lang):
    """The line as phonemes, with the words in SAY swapped for their clearer version."""
    p = kokoro.tokenizer.phonemize(text, lang)
    for word, clear in SAY.items():
        if re.search(rf"\b{word}\b", text, flags=re.I):
            usual = kokoro.tokenizer.phonemize(word, lang).strip()
            if usual not in p:
                print(f'  note: "{word}" is said differently in this line, so SAY did not apply')
            p = p.replace(usual, clear)
    return p


def rhythm(lines):
    """Pace of each line and the pause after it (as a multiple of the gap), so the read isn't one flat speed: linked lines
    run together, there's a beat before every "But", short lines land slower and long ones move faster.
    A line can set its own with "pace" (1 = normal) and "pause" (seconds) in script.json."""
    out = []
    for i, ln in enumerate(lines):
        text = ln["text"].replace("*", "").strip()
        nxt = lines[i + 1]["text"].replace("*", "").strip().lower() if i + 1 < len(lines) else ""
        n = len(text.split())
        pace = 1.03 if i == 0 else 0.96 if n <= 7 else 1.05 if n >= 20 else 1.0
        if text.endswith("?"):
            rest = 2.0
        elif re.match(r"but\b", nxt):
            rest = 1.6
        elif text.endswith(",") or re.match(r"(so|and|because|which)\b", nxt):
            rest = 0.6
        else:
            rest = 1.1
        out.append((ln.get("pace", pace), ln.get("pause"), rest))
    return out


def main(vid):
    vdir, out = ROOT / "videos" / vid, ROOT / "out" / vid
    out.mkdir(parents=True, exist_ok=True)
    spec = json.loads((vdir / "script.json").read_text())
    lines = spec["lines"]
    voice = spec.get("voice", VOICE)
    lang = "en-gb" if voice.startswith("b") else "en-us"
    gap = spec.get("gap", GAP)
    beats = rhythm(lines)
    tail = spec.get("tail", 2.4)
    min_total = spec.get("minTotal", MIN_TOTAL)   # short, loopable videos set a lower floor in script.json
    clean = lambda s: s.replace("*", "")

    natural_voice, rests = ":" in voice, None            # "program:voice", one of the natural voices (tools/natural.py)
    if natural_voice:
        import natural
        take, take_sr, rests = natural.read(out, [clean(ln["text"]) for ln in lines], voice, trim, [spec["seed"]] if "seed" in spec else None)
    else:
        from kokoro_onnx import Kokoro
        kokoro = Kokoro(str(ROOT / ".cache/kokoro-v1.0.int8.onnx"), str(ROOT / ".cache/voices-v1.0.bin"))

    def synth(speed):
        if natural_voice:                         # already read once; "speed" is how much faster than the take it's played
            return natural.faster(take, take_sr, speed), take_sr
        clips, sr = [], 24000
        for ln, (pace, _, _) in zip(lines, beats):
            a, sr = kokoro.create(sounds(kokoro, clean(ln["text"]), lang), voice=sound, speed=speed * pace, lang=lang, is_phonemes=True)
            clips.append(trim(a, sr))
        return clips, sr

    def pauses(gap):
        if rests:                                 # this voice keeps the pauses it made itself
            return [own if fixed is None else fixed for own, (_, fixed, _) in zip(rests, beats)]
        return [gap * rest if fixed is None else fixed for _, fixed, rest in beats[:-1]]

    def total(clips, sr, gap):
        return LEAD + sum(len(c) / sr for c in clips) + sum(pauses(gap)) + tail

    sound = None if natural_voice else style(kokoro, voice)
    speed = spec.get("speed", 1.0 if natural_voice else SPEED)
    clips, sr = synth(speed)
    if "speed" not in spec:                       # short words make a script race and long ones make it drag, so even it out
        speech, count = sum(len(c) / sr for c in clips), sum(syllables(w) for ln in lines for w in ln["text"].split())
        rate = count / (speech + sum(pauses(gap)))
        if abs(rate / SYLLABLES - 1) > 0.04:
            speed = round(speed * speech / (count / SYLLABLES - sum(pauses(gap))), 3)
            if natural_voice:
                speed = min(max(1.0, speed), natural.fastest(voice))
            print(f"  {rate:.2f} syllables a second at the first read; " + (f"playing it at speed {speed}" if speed != 1 else "kept as it is"))
            clips, sr = synth(speed)
    if total(clips, sr, gap) < min_total:
        speech = sum(len(c) / sr for c in clips)
        need = min_total - LEAD - sum(pauses(gap)) - tail
        speed2 = max(MIN_SPEED, round(speed * speech / need - 0.005, 2))
        if speed2 < speed:
            print(f"  narration too short at speed {speed}; re-reading at speed {speed2}")
            speed = speed2
            clips, sr = synth(speed)
    while total(clips, sr, gap) < min_total and gap < 0.45:
        gap = round(gap + 0.02, 2)
    T = total(clips, sr, gap)
    if T < min_total:
        sys.exit(f"Script too short: {T:.1f}s even at speed {speed} with {gap}s pauses. "
                 f"Add about {int((min_total - T) * 3.4) + 1} words.")

    audio, timeline_lines, words = [np.zeros(int(LEAD * sr), dtype=np.float32)], [], []
    t = LEAD
    for i, (ln, clip) in enumerate(zip(lines, clips)):
        d = len(clip) / sr
        timeline_lines.append({"beat": ln["beat"], "text": clean(ln["text"]), "start": round(t, 3), "end": round(t + d, 3)})
        toks = ln["text"].split()
        weights = []
        for tok in toks:
            w = 0.35 + syllables(tok)
            if tok.rstrip("*").endswith((",", ";", ":")):
                w += 0.8
            weights.append(w)
        cum, tot = 0.0, sum(weights)
        for tok, w in zip(toks, weights):
            display = re.sub(r"[^\w'’-]", "", tok.replace("*", ""))
            if display:
                words.append({"w": display, "start": round(t + d * cum / tot, 3),
                              "end": round(t + d * (cum + w) / tot, 3), "hl": "*" in tok})
            cum += w
        audio.append(clip.astype(np.float32))
        t += d
        if i < len(lines) - 1:
            rest = pauses(gap)[i]
            audio.append(np.zeros(int(rest * sr), dtype=np.float32))
            t += rest
    audio.append(np.zeros(int(tail * sr), dtype=np.float32))
    pcm = np.concatenate(audio)
    sf.write(out / "voice.wav", pcm, sr)
    duration = round(len(pcm) / sr, 3)
    (out / "timeline.json").write_text(json.dumps(
        {"video": vid, "voice": voice, "speed": speed, "gap": gap, "duration": duration,
         "lines": timeline_lines, "words": words}, indent=1))
    print(f"  voice: {voice}, speed {speed}, pauses {min(pauses(gap)):.2f}-{max(pauses(gap)):.2f}s, {len(words)} words, "
          f"{duration:.1f}s total, {len(words) / duration * 60:.0f} words a minute")
    import align
    align.main(vid)          # lock the word times to the real pauses in the audio


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: voice.py <video-id>")
    main(sys.argv[1])
