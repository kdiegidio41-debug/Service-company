# Cutaway channel: video kit

Short vertical videos that cut open everyday things and show how they work. Every day has two: a **home build** (35 to 47 seconds, one part of a house we're building)
and **one other 3D cutaway** (30 to 40 seconds). Both open on something going wrong, hold the answer back and loop back to their start; the next video is only named in the caption. The mascot is a rubber duck in a hard
hat. Videos post to **TikTok and Instagram Reels** through Buffer. How each one did is in `scoreboard.json`; `python3 tools/score.py` prints it.

This folder lives in the EverGlow website repo, but Netlify never publishes it: `netlify.toml`
copies only the site's own pages into `dist/`.

## Make a video

```bash
bash channel/make.sh 024-balldrop
```

That runs these steps; each can also run on its own:

1. `python3 tools/voice.py <id>` reads `videos/<id>/script.json` and writes the narration (`out/<id>/voice.wav`) and
   `out/<id>/timeline.json`, which records when every line and word is spoken. It finishes by running `tools/align.py`, where a small
   speech-to-text model listens to the narration and pins every word to the moment it's heard, so captions and animation land on
   the voice. It also lists words the voice may have blurred.
2. `node tools/render.js <id> --workers 3` renders every frame of `videos/<id>/scene.js` in headless Chromium (about 2 minutes
   for a new video). `--times 1,5,20` renders just those moments into `out/<id>/stills` for checking. `--tags 1` draws nothing and
   lists, in about 3 seconds, every label that is cut off, too low, or covering the caption, the headline or another label.
   `--flicker 1` finds surfaces that flicker through each other, which stills don't show (about 20 seconds). `--pops 1` plays the whole video small and lists
   everything that appears, vanishes or jumps within one frame (10 to 25 seconds).
   `--resume 1` keeps frames already rendered if the machine restarted.
3. `bash tools/mux.sh <id>` runs `tools/master.py` for the voice and `tools/mix.py` for the sound effects under it (−15.5 LUFS together), then encodes
   `out/<id>/final.mp4` (1080×1920) and `out/<id>/cover.jpg`. `mux.sh <id> --sound` replaces only the sound of a finished file, in seconds.
4. `python3 tools/heard.py <id>` listens to the finished file and says whether the captions sit on the voice and every word is clear.

**For a new video, use `bash tools/finish.sh <id>` once the voice and the stills are right.** It runs the label, flicker and pop checks first, renders only
if they're clean, then does steps 2 to 4 and makes a picture sheet, `out/<id>/sheet.jpg`, and pairs of every sudden change, `out/<id>/pops.jpg`. Two minutes for a short video, four for a home build.

`out/`, `.cache/` and `node_modules/` are not committed. `bash setup.sh` reinstalls them on a fresh
machine (the narration voice, about 12 GB, downloads from Hugging Face).

## Folder layout

| Path | What it is |
| --- | --- |
| `engine/engine.js` | The renderer: camera moves, captions, materials, the backyard world, the duck |
| `engine/kit.js` | Quick building blocks for scenes: shapes, tags, glows, sparks, smoke, fire, crowds of ducks, word timing |
| `engine/carve.js` | Rooms, tunnels and shafts cut out of a block of ground as one clean shape (see `videos/032-basementcity/scene.js`) |
| `engine/stage.html` | The page the renderer loads; it pulls in a video's scene |
| `videos/<id>/script.json` | Headline, captions, settings and the narration, split into beats. `*word*` turns a caption word yellow |
| `videos/<id>/scene.js` | That video's animation, keyed to the words |
| `videos/<id>/sounds.json` | That video's sound effects: which sound, when, how loud, keyed to the same words |
| `sounds/` | The sound library: 92 short recordings, `index.json` (what each one is, who made it) and a search list of 19,873 more |
| `tools/` | Voice, alignment, render, sound, encode and upload steps |
| `topics.md` | The ranked list of future videos |
| `buffer-posts.md` | What's queued in Buffer, when, and how to change it |
| `log.md` | What was made and posted, and how each post did |

## Narration voice

**The voice is "The YouTuber" (`vox:vx-youtube-man`)**, set once at the top of `tools/voice.py`, for everything recorded since Dec 27, 2026. In the logs it's "voice 2", its number on the owner's page
"Pick your voice" with fifteen voices ([how they were made](voice-samples/fifteen/how-made.md)). When the owner names another number, `PICKS` in `tools/natural.py` turns it into the name to put in `voice.py`.
It comes from VoxCPM2, an open model that runs locally, so narration costs nothing. The voice was made up from a written description, it's nobody's real voice. Videos built before Dec 27 have Aiden (`qwen:aiden`, "voice 3") and keep it.

**Why we changed.** The owner didn't like Aiden, and the reason was how we used it: told to act hyped, its breaths cut short, then played up to 30% faster. The voices on the page keep their own pace and their own pauses; only gaps over
0.36 seconds get shorter. Don't blame the voice for low views, though: the best post so far (the ant nest, 2,278 views on Instagram in three hours) has the old one.

How we got here: the owner wanted a read with rhythm, and sent a clip from another channel. We measured that clip's delivery and matched it; we did not copy its
narrator's voice, which belongs to someone else. From Dec 23, 2026 we used Kokoro (`am_michael/am_fenrir`, "voice 1"). On Dec 24 the owner said it still
didn't sound like the channels people watch, heard five samples, and then handed over the decision. Aiden won on the numbers below (its pitch moves as much as the
clip's does, where voice 1 moved about 15% less) and still wasn't liked, so numbers alone don't pick a voice.

These numbers are for voice 1, and the targets still hold for any voice:

| Measured in the finished files | The clip | Skyscraper before | The ten new ones, average |
| --- | --- | --- | --- |
| Pitch range, in semitones | 14.5 | 9.8 | 14.3 (14.0 to 14.7) |
| Loud against soft syllables | 15 dB | 9 dB, see below | 13 dB (12 to 14) |
| Words a minute | 236 | 197 | 233 (216 to 250) |
| Typical pause, longest pauses | 0.17 s, 0.26 s | 0.27 s, 0.46 s | 0.18 s, 0.29 s |
| Share of the time that is silence | 8% | 14% | 9% |

Three things make the rhythm:

1. **The writing.** Half of the clip's rhythm is one running chain of "but" and "so" instead of separate statements. The skill has the rule.
2. **The read.** The voice reads the whole script in one take, so each line runs into the next. It sets its own pace, which lands at about 230 to 245 words a minute. If it's slower than 215, cut words, don't speed it up.
3. **The sound.** Never put a compressor or `loudnorm` on the voice: ours squeezed loud and soft syllables from 12 dB apart to 9, which
   sounds flat. (That 9 is the new voice through the old step.) `tools/master.py` spreads them a little instead, and says FLAT under 12.

- **A word that comes out wrong:** change the word, or spell it the way it sounds, and record again. (`SAY` and `"pace"` only work with the old Kokoro voices;
  `"pause"` on a line works with both.)
- Earlier voices, all Kokoro: `am_michael/am_fenrir` from Dec 23, `am_michael` alone from Dec 22, `bm_george` before that, `af_heart` for the first posts.

### How the natural voice works

`bash setup.sh` installs the channel's voice (about 12 GB). The others: `bash setup.sh natural` for `qwen:` and `calm:` (11 GB), `bash setup.sh phonon` and `bash setup.sh supertonic` (small).
`tools/natural.py` reads the whole script in one take and checks it twice before cutting it into lines:

- **Is every word there?** A speech-to-text model listens. Under 95%, or with words that aren't in the script, it reads again with the next seed.
- **Is it still the same person?** This voice is made new for every video from its recording in `voice-samples/fifteen/originals/`, and it sometimes lands higher or lower (the elevator's first take: 1.9 semitones, which sounds
  like somebody else). A take more than 1.3 semitones off is read again. **Never delete that recording**: without it the voice is gone.

One take needs three to six minutes and up to 12 GB of memory, so never record while a video renders with three workers.

The first round of samples, from Dec 24:

| Sample | Setting | Pitch range, semitones | Pitch movement a second |
| --- | --- | --- | --- |
| The owner's clip | | 14.5 | 38.4 |
| 1, in use until Dec 24 | `am_michael/am_fenrir` | 13.8 | 32.8 |
| 2, Ryan | `qwen:ryan` | 17.3 | 43.3 |
| 3, Aiden, in use until Dec 27 | `qwen:aiden` | 14.3 | 38.6 |
| 4, "Bright" | made from a description | 13.5 | 34.8 |
| 5, "Deep" | made from a description | 11.5 | 34.0 |

Samples 1 to 5 read the same three sentences at the same pace. On a whole script (020-elevator) Aiden measured 16.8 and 46.0, against 14.1 and 33.7 for
voice 1.

## Sound effects

Every video since Dec 25, 2026 has them. Before that ours had only the voice, and that was the biggest measured difference from the owner's reference clip:

| Between the words, how far the sound sits below the voice | Middle | Loudest quarter | Loudest tenth |
| --- | --- | --- | --- |
| The clip | 23 dB | 20 dB | 16 dB |
| Ours, voice only (elevator, ant nest) | 42 and 48 dB, close to silence | | |
| Ours with effects, all ten | 22 to 25 dB | 18 to 20 dB | 15 to 18 dB |

The clip has effects under nearly every second and no music, so ours has no music either. We matched the level, not its sounds: nothing is taken from it.

- `tools/mix.py` puts each sound where `videos/<id>/sounds.json` says, lowers the effects a little while someone talks, keeps every word at least 7 dB above them,
  and sets the overall level to match the table.
- `tools/sounds.py` lists, finds, draws and adds sounds. The recordings come from [Freesound](https://freesound.org) through the FSD50K collection. Only the ones their makers
  released as CC0 (free for any use, no credit needed) are in the search list; that was checked against the collection's own license file. A few are made in code.
- `tools/cuts.py` lists every moment the picture changes in a finished video, so no change goes without a sound.
- `tools/ears.py` asks a sound-recognition model what the effects sound like. Nobody listens to a video before it goes out, so this is the safety net: it caught a door
  creak that sounded like a fart.
- Deep thumps disappear on a phone's speaker, so `sounds.py` adds overtones that a phone can play.

**What we don't know:** how much this helps. Effects are normal on these channels, but there's no solid public number for what they do to watch time. Compare the posts from
Dec 25 on with the ones before, and remember that voice 3 and the held-back answers started the same day.

## When and how often to post

Two a day on each account. Researched Dec 23, 2026, from search results (the studies' own pages are blocked from the build machine).

| Slot | TikTok | Instagram |
| --- | --- | --- |
| 1 | 4:00 PM ET | 6:00 PM ET |
| 2 | 7:00 PM ET | 9:00 PM ET |

**Why two a day**

- TikTok: in [Buffer's study of 11.4 million posts](https://buffer.com/resources/how-often-should-you-post-on-tiktok/), accounts posting 11 or more
  times a week got 34% more views per post than at one a week. The typical post didn't improve (489 views, then 459); the best 10% did
  (3,722 views, then 14,401). More posts buy more chances at a hit, not better posts.
- Instagram: in [Buffer's study of 2 million posts](https://buffer.com/resources/how-often-to-post-on-instagram/), 10 or more a week went with about 24% more
  reach per post than 1 or 2 a week, and a follower growth rate of 0.66% instead of 0.12%.
- Why not three: [Neil Patel's team](https://neilpatel.com/blog/content-length-posting-frequency-social-media/) says that more than two Instagram posts a day
  hurts the reach of the earlier ones (no method published), and a third good video a day isn't realistic.

**Why these hours**

- TikTok: [Virlo](https://virlo.ai/data/best-time-to-post-on-tiktok) compared 1.29 million US videos from Sep 15 to Nov 10, 2026 with the typical video of the same day:

  | 8 AM | 12 PM | 1 PM | 2 PM | 3 PM | 4 PM | 5 PM | 6 PM | 7 PM | 8 PM | 9 PM | 10 PM | 11 PM |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | −15% | −3% | −2% | +6% | +8% | **+14%** | +12% | +9% | **+4%** | +2% | −3% | −6% | −6% |

  7 PM is the second slot because it's still above average, three hours after the first, and inside the evening window that
  [Buffer](https://buffer.com/resources/best-time-to-post-on-tiktok/) (6 to 11 PM) and [Metricool](https://metricool.com/best-time-post-tiktok/) (late afternoon and evening) found.
- Instagram: in [Buffer's study of 9.6 million posts](https://buffer.com/resources/when-is-the-best-time-to-post-on-instagram/), Reels do best from 6 to 11 PM.
- The studies disagree: Buffer's 7.1 million TikTok posts put noon to 5 PM among the weaker hours. Virlo gets the deciding vote on slot 1 because it counts views
  (not likes and comments), on US videos, from this fall. All of these show what goes together, not what causes what.

**How much it matters:** the best hour is worth about 15%. What the apps say they rank on matters more. TikTok says
[finishing a video is a strong signal, and that follower count and past hits aren't direct factors](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you).
Instagram's head names [watch time, likes and sends](https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-for-2025/738034/).

**Our own test:** on Jan 6, 2027, compare slot 1 with slot 2 on each account by median views. If one is at least 25% behind, move it to the next best hour.
Smaller gaps are noise.

## Posting

Finished files are hosted on Higgsfield (free storage) and queued in Buffer for both accounts. Buffer publishes them on its
own. TikTok's and Instagram's "AI-generated content" labels stay on, because the narration voice is synthetic.
