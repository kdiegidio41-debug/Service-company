---
name: cutaway-video
description: Make, check and post the next video for the cutaway explainer channel (3D "how it's built" shorts for TikTok and Instagram Reels, built with the kit in channel/). Use for the daily video run, or whenever asked to make, fix, re-render or post one of these videos, add topics, or report how posts are doing.
---

# Cutaway video: the daily run

The kit lives in `channel/` on branch `claude/charming-ride-16utwi` of this repo. Read
`channel/README.md` first. One run makes at least one finished video and queues it, in six jobs done in
order: **topic → facts and script → scene → sound effects → check and render → host, queue and log.** Do them yourself in
this session; don't hand them to subagents, because each job needs the previous job's details.

The goal since Dec 22, 2026 is **10,000 followers on both accounts**, so every choice is about reach: a question
people actually have, a picture that stops the thumb, and no second that lets them leave.

## 0. Get set up

```bash
git fetch origin claude/charming-ride-16utwi && git checkout claude/charming-ride-16utwi && git pull
bash channel/setup.sh
```

Commit and push to that branch whenever a step finishes. The machine can restart mid-render,
and anything not pushed is lost. Never push to `main`.

## 1. Topic

Take the first unchecked line in `channel/topics.md` (it's ranked for reach; seasonal ones jump the queue). If
`videos/<id>/script.json` already exists, skip to step 3. Keep the list at least 15 deep.

## 2. Facts, then the script (`channel/videos/<id>/script.json`)

**Search the web for every number and claim before writing.** Soften or cut what two sources don't agree on. A wrong
fact in the comments costs more than the video gains. Keep the links for the owner.

Copy `videos/020-elevator/script.json` (it has all the settings and the newest script style) and follow the format:

- **105–135 words, 30–35 seconds.** On the first two fast videos (41 s and 66 s) people left after 12 to 21 seconds on average, whatever the length. Set `tail` 0.4 and `minTotal` 20. Leave `voice`, `speed` and `gap` out: the channel's voice is set once, at the
  top of `tools/voice.py`.
- **`hook`: the headline on screen for the first 3 seconds.** Under about 40 characters, one `*word*` turns yellow. It's
  what a muted viewer decides on: "What if the elevator cable *SNAPS*?", "Movies *lied* about fire sprinklers".
- **The first line is the question or the claim, said in under 2.5 seconds.** No intro, no greeting.
- **Hold the answer back** (since Dec 24, 2026). The second line must not answer the hook. It rules out the obvious answer or raises the stakes:
  "And what saved her wasn't the brakes", "but there's no computer in there, no sensor, not even a battery". The real answer lands around 60 to
  75% of the way through, and every step before it has to feel like it's leading there. Test: if someone could swipe away after line two
  knowing the answer, rewrite it. Examples: `020-elevator`, `022-clawmachine`, `026-gaspump`.
- **Still show something surprising by second 5**, just not the answer. Two or three jokes or gags per video; talk like a friend.
- **Write one running chain, not a list of facts.** Every line hands over to the next: "but" (a new problem), "so" (the fix), "because",
  "and". End a line with a comma when the next one carries on. "The claw isn't broken. It's weak. It closes with a coil." makes any voice
  sound flat; "because the claw isn't broken, it's weak, and a lot of the time, that's on purpose" doesn't.
- `voice.py` varies the pace and the pauses by itself: linked lines run together, and there's a beat before every "But". For the one line that
  should really land, set its own `"pace"` (0.9 is slower) or `"pause"` (seconds of silence after it).
- **The last line runs back into the first**, so the loop feels seamless ("So when everybody's counting down, ask
  them," → "How does the New Year's Eve ball actually drop?").
- Name a part when it appears, and wrap the name in `*asterisks*` so its caption turns yellow.
- Plain words a 12-year-old would follow. No "simply", no "basically", no "follow for more".
- One beat per line. Beat ids are short, lowercase and unique.
- `caption` (TikTok) and `captionIG`: the headline as a sentence with one emoji, then one line that makes the question bigger and **never
  answers it** ("It was built to float with four rooms flooded. So what went wrong?"), with words people search for, then one question people can answer, then `#howitsbuilt`, three topic tags and `#learnontiktok` (TikTok) or a fourth topic tag (Instagram).

Then run `python3 channel/tools/voice.py <id>`. It writes the narration and the timeline, then `tools/align.py` pins every
word to where a speech-to-text model hears it, so captions and pictures land on the voice. It names words that may sound blurred; add a clearer
pronunciation to `SAY` in `voice.py` if one really is wrong. Never run it while a render is going. It prints the words a minute: 215 to 250 is right.

## 3. Build the scene (`channel/videos/<id>/scene.js`)

Start from `videos/024-balldrop/scene.js` or `videos/026-gaspump/scene.js`. `build(ctx)` creates every object once and returns
`t => {...}`, which must be a **pure function of time** (frames render out of order).

- `const K = makeKit(ctx), W = K.word;` gives shapes (`box, rbox, cyl, ball, lathe, rect, flat, tube, rod`), `glow`, `tag`, `cross`,
  `burst`, `smoke`, `fire`, `spray`, `dots`, `ducks`, `studio` and `yard`. Read the top of `engine/kit.js` for the full list.
- **Time everything to words:** `W('beat', 'word')` (add a third argument for the 2nd use). Punctuation is stripped:
  "don't" is `'dont'`. `tl.start(b)`, `tl.end(b)`, `tl.duration` (a number; `tl.dur(b)` is one beat).
- Make 2–4 sets as `K.group()`s at the origin and switch them with `.visible`. A hard cut is `blend: 0.01`.
- **A new picture every 2–4 seconds.** Every noun and verb in the line should be on screen when it's said.
- **Frame 1 is the ad.** It shows the most striking picture of the video, already moving, under the headline.
- Cartoon physics sell the idea: fake crash then rewind, a giant X, a stamp, a duck reacting.

Framing (9:16). Visible height and width at distance D: fov 34 → 0.61 D and 0.34 D; fov 36 → 0.65 D and 0.37 D; fov 40 → 0.73 D and 0.41 D.
The headline covers 12–33% from the top for 3 s, captions sit at 44–50%, TikTok's buttons cover the bottom 20% and the right edge.
Put the subject between 50% and 80%.

## 4. Sound effects (`channel/videos/<id>/sounds.json`)

**No video goes out with only a voice.** Until Dec 25, 2026 ours did: between words there was close to silence, while the owner's reference clip has a
sound effect under nearly every second. Write this file as soon as the scene's timing is settled; it uses the same word anchors as the scene.

```json
[
 {"play": "wind", "at": 0, "until": "tease-0.17", "in": 0},
 {"play": "snap", "at": "hook:snaps", "db": 8},
 {"play": "rush", "at": "hook:snaps+0.1", "until": "hook:fell+0.2", "db": 6, "rise": 6, "bend": 5},
 {"play": "boom", "at": "hook:fell+0.2", "db": 10}
]
```

`python3 channel/tools/sounds.py list` shows the 92 sounds in the library; the top of `tools/mix.py` explains every setting. Good examples: `020-elevator`,
`027-igloo`, `024-balldrop`. What works:

- **50 to 100 cues for 30–35 seconds.**
- **One or two backgrounds at every moment,** from frame 1 to `"finish"`. They tell people where they are: sea, wind, crowd, rain, a motor humming. Change them
  exactly on each hard cut (usually 0.17 to 0.2 s before the first word of a line; take it from the scene's code).
- **Frame 1 is loud.** The first background starts with `"in": 0` and something hits within half a second.
- **Everything that moves makes its sound at the moment it moves:** a landing thuds, a cut snaps, a label pops, a counter ratchets, a camera swing
  whooshes, the big X gets `gavel` plus `buzzer`, a duck squeaks. Use the scene's own times, not the word next to it.
- **Build up to the reveal:** a background that grows (`rise`, `bend`) for a second or two, then the hit.
- **Close the loop:** end on the sounds the video opens with, `"until": "finish", "out": 0`.
- Real deaths get wind and sea, never a comic sound. No sirens: people watch in cars.
- Missing a sound? `sounds.py find "cement mixer"` searches 19,873 recordings nobody has to be paid or credited for, `look` draws them, `add` cuts one in. Only add from
  that search. Then run `python3 channel/tools/ears.py <name>`: you can't hear it, and one "creak" turned out to sound like a fart.

`python3 channel/tools/mix.py <id>` prints how it came out, and `mux.sh` runs it for you:

- "median 23 dB, loudest quarter 20, loudest tenth 16" is the target, measured in the owner's reference clip. It adjusts the overall level by itself.
- "SILENT under the voice" must never appear: add a background there.
- "turned down under: word" means a sound tried to cover that word. A few are fine. If it's more than five, move those sounds off the word or lower them.

After the first render, `python3 channel/tools/cuts.py <id>` lists every moment the picture changes; each one should have a sound. Fix the file, then
`bash channel/tools/mux.sh <id> --sound` swaps only the sound, in seconds.

## 5. Check, then render

First the stills (the third command below), until every picture is right. Then one command does all the rest in about two minutes, in the background:
`bash channel/tools/finish.sh <id>`. It runs both checks, renders only if they're clean, encodes, mixes the sound, makes the picture sheet
`out/<id>/sheet.jpg` (look at it), compares the captions with the voice and names what the effects sound like. Upload only after it says DONE, and never
after a CHECK. A line with "WRONG?" is a question: is that sound what the picture shows? The steps, one by one:

```bash
node channel/tools/render.js <id> --tags 1                               # 3 seconds: labels a viewer couldn't read
node channel/tools/render.js <id> --flicker 1                            # 20 seconds: surfaces that flicker through each other
node channel/tools/render.js <id> --times 0.02,1.2,3.1,… --workers 1     # stills take seconds
```

The first must come back "all readable": it finds labels that are cut off, too low, or covering the caption, the headline or each
other, including halfway through a camera move, which stills miss. The second must say "no flicker"; if not, it names the two surfaces:
move them apart, hide the covered one, or set `ctx.camera.near = 2` in a scene with only wide shots. Then tile the stills (include the
last moment of every line, where a fast read cuts animations short) and look at every one.
Fix anything on this list before the full render:

- A label that covers a face or the part it names. Labels are wider than they look; keep them near the middle.
- Black edges or gaps at the sides (make backdrops wide, set `scene.background`, use `fog: false` for far scenery).
- Pale things on a pale background, thin things that vanish on a phone, dark rooms (add a lamp or `ctx.setNight(0.3)`).
- Empty seconds: a line with no picture, or a picture that doesn't change for more than 4 s.
- Something showing before it exists, or left over from the last beat.

Then `node channel/tools/render.js <id> --workers 3`, `bash channel/tools/mux.sh <id>` and `python3 channel/tools/heard.py <id>`. `mux.sh`
prints how far apart loud and soft syllables are: under 12 dB it says FLAT. Never add a compressor to the voice; it causes exactly that. `heard.py`
says OK when the captions sit within a quarter second of the voice and nearly every word is clear.
`--resume 1` keeps frames that are already done. To fix a few seconds, delete only those files in `out/<id>/frames` (number = seconds × 30),
render with `--resume 1` and run `mux.sh` again. Never edit a scene while it's rendering: the render keeps the old version.

## 6. Host, queue and log

1. **Host (free):** Higgsfield `media_upload` (`files[]`, up to 20), then `bash channel/tools/upload.sh out/<id>/final.mp4 '<upload_url>'`
   (expect HTTP 200; a link takes one file, so upload only what's finished), then `media_confirm` (type `video`). Hosted files are the permanent copies; `out/` disappears with the machine.
2. **Buffer:** `upload_asset` with the hosted URL, then `create_post` (or `edit_post` to swap a queued post) on both channels. IDs, the
   exact settings and the current queue are in `channel/buffer-posts.md`. Two a day, America/New_York: slot 1 is
   TikTok 4:00 PM and Instagram 6:00 PM, slot 2 is TikTok 7:00 PM and Instagram 9:00 PM. The same video goes in the same slot on both, with
   the broader topic in slot 1. Up to 10 queued per channel on the free plan. Always keep the AI label on.
3. **Log:** `channel/log.md`, `channel/buffer-posts.md`, `channel/backlog-links.md`, tick `channel/topics.md`, commit and push.
4. **Learn:** 48 hours after each post, note views and average watch time in `log.md`. After ten posts, re-order `topics.md`
   toward what held viewers longest, make the one change the numbers point to, and tell the owner what you changed.
   - Change one thing at a time, and judge it on about six videos, never on one. (Voice 3, held-back answers and sound effects all started on Dec 25, 2026, so
     the numbers can't say which of the three did what.)
   - People leave in the first seconds: change the opening shot and the headline. They leave halfway: shorten the script and cut the slow
     part. They stay but few people see it: pick broader topics. Many shares or saves: make more like it.
   - Buffer only has the average watch time, not the second people leave. Work from the share of the video people watch. If the owner sends a
     screenshot of TikTok's retention graph, use it, but don't ask for one.
   - Stay about three days ahead, no more: every change means redoing what's already built. Once two or three videos clearly beat the rest, make
     a batch of that kind.

## Hard rules

- **You decide.** On Dec 24, 2026 the owner said: "You're in control of optimizing this. Stop giving me options from now on." Voice, scripts, topics, times,
  pace and format are yours. Never offer options and never end with a question: decide, do it, and report the result in plain words.
- The owner gave standing permission (Dec 21, 2026) to post through Buffer without asking. Spending money and opening another platform or account are
  still outside that.
- Never touch a post that has already gone out, and never change account settings.
- Free tools only. Never spend paid credits.
- Never copy another channel's look, name, catchphrase or mascot, and never clone a real person's voice unless they agreed to it.
- If a fact can't be verified, the line goes. If a scene can't be made to look right, don't post it: use a backlog video instead.
- Once the accounts pass 10,000 followers, TikTok's Creator Rewards only pays on videos over one minute. Test a few 61–75 s videos then, and keep them only
  if people still watch about as large a share.
