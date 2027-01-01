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

Run `python3 channel/tools/score.py` first. It shows what every post did and what the winners have in common; that picks the topic, not taste.

**One home build and one other video every day** (since Dec 25, 2026). **What twelve Instagram posts say (Dec 28, 2026):**

- **Instagram shows every Reel to about 120 people first.** Six of twelve stopped there. The other six reached 1,168 to 1,526 people, and none got further yet.
- **All six winners are bright, cut open and have no card at the end: 1,378 to 2,306 views.** The three bright ones with a "Follow for" card stopped at about 150, the three dark or neon ones at 128 to 144. So: no card, no "Follow for", no spoken "Next", in any video.
- **All six were skipped by less than 35%** and watched for at least 17 seconds. Dark or cluttered openings lost 54 to 76% of people in the first seconds. The basement and the foundation were bright and still lost 39 to 40%: nobody had ever asked their question.
- **The wall we're at now: people watch, but they don't pass it on.** In the first week 8,541 people were reached and there were 4 sends, 6 saves, no comment and no new follower. So the first question for a topic is: **who would they tell, and
  why?** A warning somebody can check at home tonight (a dripping valve on the water heater), or something everybody has believed since they were little (quicksand). A video that's only interesting stops at 1,500 people.

- **The home builds are one story: we're building a whole house, one part at a time.** Added up, the first six posts reached about 4,050 people on Instagram and one followed. The likely reason: nothing told them there was
  more. So every caption ends with "Next: ...", and it names the video in the very next slot. (Until Dec 28 the longer ones also said it and showed it on a card; that's gone.) They go out in the order they promise. The order is in `channel/topics.md`.
- **Before writing, picture the first frame.** Can it be bright, with the subject cut open and something going wrong in it? If not, take another topic.
- The other video comes from the second list in `channel/topics.md`. Its first frame follows the same rule as a home build's: "Frame 1 is the ad" below.

If the video's folder already has a `sounds.json`, the script is new; skip to step 3. Keep each list at least two weeks deep.

## 2. Facts, then the script (`channel/videos/<id>/script.json`)

**Search the web for every number and claim before writing,** also for the old home scripts: the septic one said the greenest grass is a good sign, and the EPA lists it as a
sign the system is failing. Soften or cut what two sources don't agree on. A wrong fact in the comments costs more than the video gains. Keep the links for the owner.

Copy the script.json of `videos/036-heateddriveway` (short) or `videos/034-secretroom` (normal length), and follow the format:

- **Length: 105 to 150 words, 30 to 40 seconds, for home builds too.** The ice rink with 46 seconds had the smallest share watched of any winner (35%): people stay 16 to 18 seconds however long the video is, and the views follow the share they watch. Three lengths of home builds are compared on Jan 6.
  **Short test, out on Jan 2: the heated driveway (036) and the plane door (038) have 80 to 95 words and 22 to 26 seconds.** One twist instead of three, the answer at about 15 seconds, 12 or 13 pictures. Passed if both are watched to 65% or more and one gets past 340 views on TikTok: then every new video gets that length. Length alone hasn't decided anything so far: people watched the 54-second chimney for 25
  seconds and the 35-second claw machine for 5. Leave `voice`, `speed` and `gap` out: the channel's voice is set once, at the top of `tools/voice.py`.
  The same video with another voice (only for a test): a folder with the number plus 900, such as `videos/936-heateddriveway`, with the same script.json plus `"voice"`, and a scene.js that only says `export { build } from '../036-heateddriveway/scene.js';`. Times in the scene and in sounds.json hang on words, so both follow by themselves; look at the sheet again all the same.
- **`hook`: the headline on screen for the first 3 seconds, on two lines at most** (about 16 characters fit on a line). One `*word*` turns yellow. It asks something people have really wondered about, or claims something they won't believe (26 to 34% skipped), not something nobody ever asked ("Why your house doesn't sink", 40%). It's what a muted viewer decides on: "Why fireplace smoke
  goes *UP*", "Why isn't your basement *a pool?*". Both three-line headlines did badly, and a third line covers the picture. Look at the first still: wide words wrap sooner than you think.
- **The first line says the headline's claim, in under 3 seconds,** and the picture shows it: "This pond cleans itself, and it runs on fish poop." No intro, no greeting. "If you ..." isn't a winner by itself: the pool and the
  chimney start that way and got through, the basement and the foundation do too and 40% skipped them. Never tell part of the audience it isn't about them ("If your house isn't on the city sewer").
- **Hold the answer back.** The second line must not answer the hook. It rules out the obvious answer or raises the stakes:
  "And what saved her wasn't the brakes", "but there's no computer in there, no sensor, not even a battery". The real answer lands around 60 to
  75% of the way through, and every step before it has to feel like it's leading there. In a home build each fix causes the next problem: walls, but water comes through them, so a coating, but
  now the water piles up. Test: if someone could swipe away after line two knowing the answer, rewrite it. And no more than two
  lines of explaining in a row: every line needs its own small surprise. The plane toilet had the best opening of all, then four lines about air pressure, and people left after 13 seconds.
- **Still show something surprising by second 5**, just not the answer. Two or three jokes or gags per video; talk like a friend.
- **Write one running chain, not a list of facts.** Every line hands over to the next: "but" (a new problem), "so" (the fix), "because",
  "and". End a line with a comma when the next one carries on. "The claw isn't broken. It's weak. It closes with a coil." makes any voice
  sound flat; "because the claw isn't broken, it's weak, and a lot of the time, that's on purpose" doesn't.
- `voice.py` varies the pace and the pauses by itself: linked lines run together, and there's a beat before every "But". For the one line that
  should really land, set its own `"pace"` (0.9 is slower) or `"pause"` (seconds of silence after it).
- **The ending runs back into the first line, so the video starts over without a seam.** `"tail": 0.25` to `0.4`, `"minTotal": 20`, the last camera position is the first one, and a movement carries over (in `007-pond` a fish is in
  the air when it restarts). "and that's how," runs into "This pond cleans itself". No "Next, ..." in the voice and no card, in any video: leave `next`, `nextLabel` and `nextAt` out of `script.json`.
- **No "Follow for ..." on screen or in the voice** (since Dec 27, 2026). Instagram says it won't recommend videos that openly ask for engagement
  ([Social Media Today](https://www.socialmediatoday.com/news/instagram-clarifies-advice-single-word-ctas-longer-reels/718151/)). The first three videos with a follow card all stopped at 150 views; every bright, cut-open one without it got past 1,300.
  The card brought no followers either. To change the last seconds of a finished video, delete the frames from there on, then `render.js <id> --resume 1 --workers 3` and `mux.sh`: no new voice needed.
- **A small pink duck hides once in every new video** (a test since Dec 29, 2026; not in a video about real deaths): somewhere a second look finds it, for 1.5 to 3 seconds, in the middle of the video. `K.pinkDuck(x, y, z, size, turn, parent)` and `.at(t, on)`. The caption
  says it as a plain fact ("And there's a pink duck hiding in this one 👀"), and never asks anybody to comment. It's meant to bring comments and second views; before it there was 1 comment on both accounts together. `"duck": true` in `scoreboard.json` marks the videos that have one.
- Name a part when it appears, and wrap the name in `*asterisks*` so its caption turns yellow.
- Plain words a 12-year-old would follow. No "simply", no "basically".
- One beat per line. Beat ids are short, lowercase and unique.
- `caption` (TikTok) and `captionIG`: the headline as a sentence with one emoji, then one line that makes the question bigger and **never
  answers it** ("It was built to float with four rooms flooded. So what went wrong?"), with words people search for, then one question people can answer, then "Next: why your house doesn't
  sink.", then `#howitsbuilt`, three topic tags and `#learnontiktok` (TikTok) or a fourth topic tag (Instagram).

Then run `python3 channel/tools/voice.py <id>`. It writes the narration and the timeline, then `tools/align.py` pins every
word to where a speech-to-text model hears it, so captions and pictures land on the voice. It names words that may sound blurred; add a clearer
pronunciation to `SAY` in `voice.py` if one really is wrong. A recording takes 3 to 6 minutes and up to 12 GB of memory, so never run it during a full render. It prints the words a minute: 215 to 250 is right. Every take it read stays in `out/<id>/take-*.wav`. When the one it picked drags (the lake: 204 words a minute),
  another may be just as clear: `"seed": 7`, `11`, `23` or `5` in script.json uses that take, and running voice.py again then takes seconds. The last words of a looping script never count as heard; check them with the start of the video joined on.
It also reads again by itself when the voice comes out higher or lower than its own recording. **Before recording, do the sum on every number that stands next to another one** (the igloo script had 40 below plus 60 degrees melting ice).

## 3. Build the scene (`channel/videos/<id>/scene.js`)

Start from `videos/003-basement/scene.js` (home build, one cutaway that grows), `videos/024-balldrop/scene.js` (several sets) or `videos/032-basementcity/scene.js` (rooms and tunnels under the ground, cut out with `engine/carve.js`). `build(ctx)` creates every object once and returns
`t => {...}`, which must be a **pure function of time** (frames render out of order).

- `const K = makeKit(ctx), W = K.word;` gives shapes (`box, rbox, cyl, ball, lathe, rect, flat, tube, rod`), `glow`, `tag`, `cross`,
  `burst`, `smoke`, `fire`, `spray`, `dots`, `ducks`, `studio` and `yard`. Read the top of `engine/kit.js` for the full list.
- **Time everything to words:** `W('beat', 'word')` (add a third argument for the 2nd use). Punctuation is stripped:
  "don't" is `'dont'`. `tl.start(b)`, `tl.end(b)`, `tl.duration` (a number; `tl.dur(b)` is one beat).
- Make 2–4 sets as `K.group()`s at the origin and switch them with `.visible`. A hard cut is `blend: 0.01` **and `offset: 0`**. Without the offset the camera cuts 0.2 seconds before the
  scene changes, and the old picture flashes up in the new shot. That put a second house into the foundation video for six frames, and nobody would have known why it looked cheap.
- **Nothing in the background may switch on or off inside a shot** (a neighbor's house blinked in and out of the pond). If something doesn't belong in one shot, leave it out of the whole
  video. A layer or a sheet of water that appears fades or grows in.
- **A new picture every 2–4 seconds.** Every noun and verb in the line should be on screen when it's said.
- **Frame 1 is the ad.** All three winners have a bright background, the thing already cut open, big in the picture, and a small duck. Dark
  scenes lost over half of the people in the first seconds, and a wall of toys lost three quarters. On top of that, something has to be going wrong, and moving, in the very first frame:
  a flooding basement, a house tipping over, a duck going round in the toilet. A subject that belongs to the night still opens bright: the Titanic in daylight, the ball drop at sunset, the firework as a cut-open shell
  on blue with its fuse burning, and only then the night sky. Three ways to do it in `script.json`:
  - nothing: the first 1.6 seconds show the finished build (the moment after the last line), moving, and then cut to the story;
  - `"openAt": 1000`: the scene draws an opening picture of its own when `t >= 1000` (see `003-basement` and `007-pond`);
  - `"coldOpen": 0`: the story itself starts with the disaster (see `005-foundation` and `002-septic`).
- Cartoon physics sell the idea: fake crash then rewind, a giant X, a stamp, a duck reacting.
- **Things that look like mistakes on a phone:**
  - Two surfaces in the same plane shimmer. Keep them 0.03 apart. Two blocks of ground on top of each other: let them overlap and set the upper one 0.003 back, or a dotted line shows where they meet.
  - A hole in a ground plate (`shape.holes`) needs its points in the opposite direction of the outline, or the wall of the hole is drawn black.
  - A dark sheet over a room (lights off) needs `depthTest: false`, or some of the ducks stay bright.
  - Something that sinks or falls has to be on screen when its word is said: time the end of the fall to the word, not the start.
  - Small things in the color of the sky look like holes in whatever is behind them.
  - A label that belongs to one shot goes away before the camera leaves it, or it slides under the captions.

Framing (9:16). Visible height and width at distance D: fov 34 → 0.61 D and 0.34 D; fov 36 → 0.65 D and 0.37 D; fov 40 → 0.73 D and 0.41 D.
The headline covers 12–33% from the top for 3 s, captions sit at 44–50%, TikTok's buttons cover the bottom 20% and the right edge.
Put the subject between 50% and 80%.

## 4. Sound effects (`channel/videos/<id>/sounds.json`)

**No video goes out with only a voice.** Until Dec 25, 2026 ours did: between words there was close to silence, while the owner's reference clip has a
sound effect under nearly every second. Write this file as soon as the scene's timing is settled; it uses the same
anchors as the scene: a word (`"hook:snaps+0.1"`), or a share of a line (`"pump@0.35"` is the moment `tl.p('pump', 0.35, ...)` starts).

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

- **About two cues a second:** 50 to 100 for 30 to 35 seconds, 110 to 130 for a home build.
- **One or two backgrounds at every moment,** from frame 1 to `"finish"`. They tell people where they are: sea, wind, crowd, rain, a motor humming. Change them
  exactly on each hard cut (usually 0.17 to 0.2 s before the first word of a line; take it from the scene's code).
- **Frame 1 is loud.** The first background starts with `"in": 0` and something hits within half a second.
- **Everything that moves makes its sound at the moment it moves:** a landing thuds, a cut snaps, a label pops, a counter ratchets, a camera swing
  whooshes, the big X gets `gavel` plus `buzzer`, a duck squeaks. Use the scene's own times, not the word next to it.
- **Build up to the reveal:** a background that grows (`rise`, `bend`) for a second or two, then the hit.
- **Close the loop:** end on the sounds the video opens with, `"until": "finish", "out": 0`.
- **Keep the last line quiet:** at most two backgrounds and no hit on its key words.
- **A bang swallows the word it lands on.** Put the hit 0.3 s behind the key word (`"hot:glass+0.32"`), or let the thing happen a moment before it: the water heater took off on "Up" and nobody could hear the "Up"; now it takes off on the word before. The very first
  words need the same care, under the loudest second of the video. `heard.py` names the words that got lost. It also lists a year like "2001" when it only wrote it out as words; that's fine.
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

First the stills (the last command below), until every picture is right. Then one command does all the rest, in the background:
`bash channel/tools/finish.sh <id>` (two minutes for a short video, four for a home build). It runs three checks, renders only if they're clean, encodes, mixes the sound, makes the picture sheet
`out/<id>/sheet.jpg` (look at it), compares the captions with the voice and names what the effects sound like. Upload only after it says DONE, and never
after a CHECK. A line with "WRONG?" is a question: is that sound what the picture shows? "LOOK at pops.jpg" means the same for the picture: it shows every sudden change as a pair, the frame before
and the frame of the change. An X slamming in or an explosion is fine. An object that comes from nowhere, or a second house, is not: fix it. The steps, one by one:

```bash
node channel/tools/render.js <id> --tags 1                               # 3 seconds: labels a viewer couldn't read
node channel/tools/render.js <id> --flicker 1                            # 20 seconds: surfaces that flicker through each other
node channel/tools/render.js <id> --pops 1 --workers 2                   # 10 to 25 seconds: things that appear, vanish or jump in one frame
node channel/tools/render.js <id> --times 0.02,1.2,3.1,… --workers 1     # stills take seconds
```

The first must come back "all readable": it finds labels that are cut off, too low, or covering the caption, the headline or each
other, including halfway through a camera move, which stills miss. The second must say "no flicker"; if not, it names the two surfaces:
move them apart, hide the covered one, or set `ctx.camera.near = 2` in a scene with only wide shots. The third marks what changes RIGHT AFTER A CUT, and that stops the render: give
the cut `offset: 0`. If the pair in question is a real explosion or a label, or the camera shake of a crash, run `FORCE=1 bash channel/tools/finish.sh <id>`. Then tile the stills (include the
last moment of every line, where a fast read cuts animations short) and look at every one.
Fix anything on this list before the full render:

- A label that covers a face or the part it names. Labels are wider than they look; keep them near the middle.
- Arrows, water and snow that blink out in one frame: let them pull back or fade over 0.2 s (`* (1 - smooth(end - 0.2, end, t))`).
- Water that keeps waving under ice, a lid or a floor: it pokes through several times a second, and stills don't show it. Stop the wave once something solid lies on top.
- After any fix that moves a surface, run all three checks and look at the whole sheet again: the roof's flicker fix pushed a beam through the shingles.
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

1. **Host (free):** look at `sheet.jpg` and `pops.jpg` first; a mistake found after this step costs a new link and two more edits. Higgsfield `media_upload` (`files[]`, up to 20), then `bash channel/tools/upload.sh out/<id>/final.mp4 '<upload_url>'`
   (expect HTTP 200; a link takes one file, so upload only what's finished. HTTP 400 means the link is a few hours old: ask for a new one), then `media_confirm` (type `video`). Hosted files are the permanent copies; `out/` disappears with the machine.
2. **Buffer:** `upload_asset` with the hosted URL (the size it reports must equal the local file's), then `create_post` (or `edit_post` to swap a queued post) on both channels. IDs, the
   exact settings and the current queue are in `channel/buffer-posts.md`. Two a day, America/New_York: slot 1 is
   TikTok 4:00 PM and Instagram 6:00 PM, slot 2 is TikTok 7:00 PM and Instagram 9:00 PM. The same video goes in the same slot on both. The home build swaps slots
   every day, so the times can be compared. Up to 10 queued per channel on the free plan. Always keep the AI label on.
3. **Log:** `channel/log.md`, `channel/buffer-posts.md` (queue and plan), `python3 channel/tools/links.py <id>=<media_id>` for `channel/backlog-links.md`, a line in `channel/scoreboard.json`, tick
   `channel/topics.md`, commit and push. If the next home build isn't built yet, leave its script and a `plan.md` with the pictures in its folder: the next run can start building straight away.
4. **Learn from every post, every day.** All of it goes into `channel/scoreboard.json`:
   - **Instagram** (free, with the numbers that matter most): Supermetrics `data_query`, `ds_id` IGI, `ds_accounts` 17841442493313153, fields `timestamp,media_permalink,media_views,media_reach,
     media_reel_avg_watch_time,media_reels_skip_rate,media_like_count,media_comments_count,media_shares,media_saved`, `date_range_type` last_7_days_inc, settings `{"report_type": "AccountMediaVideo"}`, timezone
     America/New_York, compress true. Followers: fields `username,followers_count`. The free allowance starts over at about 7 PM ET. No paid plan. Profile visits
     and follows per post come back empty for Reels, so don't spend the allowance on them: followers per 1,000 people reached is the measure.
   - **TikTok:** Buffer `list_posts` with `includeMetrics`, after about 3:40 PM ET. It has no skip rate, only views and average watch time.
   - Enter them with `python3 channel/tools/score.py add <id> <instagram|tiktok> "<posted>" views=… skip=… watch=…`, and followers with `score.py followers instagram=… tiktok=…`.
     Then run it with nothing behind it, and read the table and the comparisons.
   - **What the numbers mean.** Over 55% skipped: the first second failed, so change the first frame and the headline of every coming video that opens that way. Under 35% skipped but under 19 seconds
     watched: people like the opening and get bored, so cut the middle. 35 to 45% skipped: the headline and the first line don't promise enough, or not to everyone. Watched less than 40% of a home build: shorten it and cut the slow part. Many sends or saves: make more like it.
   - **TikTok is different so far.** The first five all got 203 to 280 views, whatever they were about, and hardly grew after the first day. So compare the share watched there, not the views. The three under a
     minute held 36 to 43%, the two over a minute 20 and 32%: stay under a minute. "Behind on TikTok" means at least 25% behind; smaller gaps are noise. The first video that passes 1,000 views
     there is the one to copy.
   - **Act on it before the next post goes out.** 1,000 views or more: two more of that kind within three days. The same weakness twice in a row: fix it in everything that's still queued. Write
     what changed, and why, at the top of `log.md`, and tell the owner.
   - Say honestly what can't be known: voice 3, held-back answers, sound effects and follow cards all started on Dec 25, 2026, so the numbers can't say which of them did what. The follow cards ended on Dec 27.
   - Stay about three days ahead, no more: every change means redoing what's already built.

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
