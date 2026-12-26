# The fifteen voices of Dec 26, 2026

The owner asked for about fifteen to choose from. All read the same lines, none is sped up or stretched; only gaps longer than 0.4 s are cut to 0.36 s.
`index.html` is the listening page (also a private page on claude.ai, "Pick your voice"), `voice-NN.mp3` the sounds, `originals/` the untouched
recordings of the voices that were made up from a description. **A made-up voice can't be made twice: keep its original**, it is the reference for every later video.

| No. | Name | Program | How |
| --- | --- | --- | --- |
| 1 | The app demo guy | VoxCPM2 | "Adult male voice, 35 years old, low pitch, warm, friendly, relaxed, American accent", seed 3, then the full lines with that audition as reference, seed 5 |
| 2 | The YouTuber | VoxCPM2 | "An energetic American man in his twenties, quick, curious and expressive, like a popular YouTube science explainer.", seed 7 |
| 3 | The hype guy | VoxCPM2 | "Adult male voice, 25 years old, low pitch, loud, excited, fast, American accent", seeds 3 and 5 as in 1 |
| 4 | The punchy one | Phonon 31M English | voice `Easton` |
| 5 | The movie trailer guy | VoxCPM2 | "Adult male voice, 50 years old, very low pitch, deep, dramatic movie trailer narrator", seeds 3 and 5 as in 1 |
| 6 | The deadpan guy | Qwen3-TTS VoiceDesign | "A young American man with a dry sense of humor. Low energy on purpose, slightly raspy, deadpan, natural pauses, sounds quietly amused.", seed 11 |
| 7 | The fast talker | Supertonic 3 | voice `M3`, speed 1.1, 16 steps |
| 8 | The British guy | Phonon 31M English | voice `Reuben` |
| 9 | The Southern grandpa | Qwen3-TTS VoiceDesign | "An older man with a warm, gravelly Southern American accent, a natural storyteller, slow smile, unhurried but lively.", seed 11 |
| 10 | The best friend | VoxCPM2 | "A lively young American woman, quick, playful and a little shocked, like telling a friend unbelievable gossip.", seed 7 |
| 11 | The app demo woman | VoxCPM2 | "A friendly American woman in her late twenties with a bright, warm, confident voice. Natural and clear, like a product demo.", seed 7 |
| 12 | Zoey | Phonon 31M English | voice `Zoey` |
| 13 | The British girl | Phonon 31M English | voice `Lottie` |
| 14 | The pirate | Phonon 31M English | voice `Captain Silas Blackwater` |
| 15 | Our voice now, relaxed | Qwen3-TTS CustomVoice | `aiden`, "Relaxed, warm and natural, like explaining something interesting to a friend at the kitchen table. No rush.", seed 11 |

## The programs, all free for commercial use

- **VoxCPM2** ([page](https://huggingface.co/openbmb/VoxCPM2), Apache 2.0, 48 kHz): about 4.5 s of work per second of sound. `pip install voxcpm` in its own venv with
  torch 2.16; that torch has no `torch.jit.script`, so set `torch.jit.script = lambda f, *a, **k: f` before the import. Load with `load_denoiser=False, optimize=False, device="cpu",
  local_files_only=True`. Short, comma-separated descriptions work ("Adult male voice, 35 years old, low pitch, …"); long sentences gave a "deep" man at 174 Hz and a "dad" who
  measured as a woman. To keep a voice, pass its recording as `reference_wav_path`: the voice stays (121 Hz against 123 Hz in the audition).
- **Phonon 31M English** ([model](https://huggingface.co/gradium/phonon-31m-en), [voices](https://huggingface.co/gradium/phonon-voices), Apache 2.0, 24 kHz): 42 fixed voices, 3 s of work for 15 s of sound.
  `pip install ptts`; `TTS(model_dir, lang="en", quant="q8", voice_catalog="voices.jsonl").save(path, text, voice="Easton")`.
- **Supertonic 3** ([page](https://huggingface.co/Supertone/supertonic-3), OpenRAIL-M, 44.1 kHz): ten fixed voices, 6 s of work for 15 s of sound. Pass `intra_op_num_threads=4`, or it hangs here.
- **Qwen3-TTS** (Apache 2.0, 24 kHz): see "Narration voice" in the README.

The model files come with `curl` from huggingface.co (their own downloaders use a host that is blocked here); after a 429 wait a few seconds and go on.
Tried and dropped: ZONOS3-Mini (needs a version of `transformers` that isn't released yet), Caramel-2 (made for Macs, far too slow on this machine).

## What we learned about the old sound

Every video with Aiden was sped up by 10 to 30% after recording, and he was told to over-act. That made the numbers match the owner's example clip, and the owner still
didn't like it. **So: pick a voice that is fast by itself, and don't stretch it.** For comparison, words a minute as recorded: 2 219, 4 217, 7 239; the owner's clip 236.
