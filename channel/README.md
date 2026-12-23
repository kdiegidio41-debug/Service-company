# Cutaway channel: video kit

Short vertical videos that cut open everyday things and show how they work. Since Dec 22, 2026 each one is a
**30–48 second 3D cutaway** that opens on a question, pays it off with a surprise, and loops back to the start. (Videos
001–018 are the older 60–75 second "you just built a ___" format.) The mascot is a rubber duck in a hard hat. Videos post to
**TikTok and Instagram Reels**, one a day, through Buffer.

This folder lives in the EverGlow website repo, but Netlify never publishes it: `netlify.toml`
copies only the site's own pages into `dist/`.

## Make a video

```bash
bash channel/make.sh 024-balldrop
```

That runs these steps; each can also run on its own:

1. `python3 tools/voice.py <id>` reads `videos/<id>/script.json` and writes the narration (`out/<id>/voice.wav`) and
   `out/<id>/timeline.json`, which records when every line and word is spoken. It finishes by running `tools/align.py`, which locks
   the words to the real pauses in the audio, so captions and animation land on the voice.
2. `node tools/render.js <id> --workers 3` renders every frame of `videos/<id>/scene.js` in headless Chromium (about 2 minutes
   for a new video). `--times 1,5,20` renders just those moments into `out/<id>/stills` for checking. `--tags 1` draws nothing and
   lists, in about 3 seconds, every label that is cut off, too low, or covering the caption, the headline or another label.
   `--resume 1` keeps frames already rendered if the machine restarted.
3. `bash tools/mux.sh <id>` encodes `out/<id>/final.mp4` (1080×1920, loudness −14 LUFS) and `out/<id>/cover.jpg`.

`out/`, `.cache/` and `node_modules/` are not committed. `bash setup.sh` reinstalls them on a fresh
machine (the narration voice downloads from GitHub).

## Folder layout

| Path | What it is |
| --- | --- |
| `engine/engine.js` | The renderer: camera moves, captions, materials, the backyard world, the duck |
| `engine/kit.js` | Quick building blocks for scenes: shapes, tags, glows, sparks, smoke, fire, crowds of ducks, word timing |
| `engine/stage.html` | The page the renderer loads; it pulls in a video's scene |
| `videos/<id>/script.json` | Headline, captions, settings and the narration, split into beats. `*word*` turns a caption word yellow |
| `videos/<id>/scene.js` | That video's animation, keyed to the words |
| `tools/` | Voice, alignment, render, encode and upload steps |
| `topics.md` | The ranked list of future videos |
| `buffer-posts.md` | What's queued in Buffer, when, and how to change it |
| `log.md` | What was made and posted, and how each post did |

## Narration voice

Kokoro (`am_michael` at speed 1.2 since Dec 22, 2026, the owner's pick; before that `bm_george`, and the first posts used
`af_heart`), an open model under the Apache 2.0 license, which allows commercial use. It runs locally, so narration costs
nothing. To try another voice, set `"voice"` in a script.

## Posting

Finished files are hosted on Higgsfield (free storage) and queued in Buffer for both accounts. Buffer publishes them on its
own. TikTok's and Instagram's "AI-generated content" labels stay on, because the narration voice is synthetic.
