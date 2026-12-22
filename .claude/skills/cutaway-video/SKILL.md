---
name: cutaway-video
description: Make, check and post the next video for the cutaway explainer channel (3D "how it's built" shorts for TikTok and Instagram Reels, built with the kit in channel/). Use for the daily video run, or whenever asked to make, fix, re-render or post one of these videos, add topics, or report how posts are doing.
---

# Cutaway video: the daily run

The kit lives in `channel/` on branch `claude/charming-ride-16utwi` of this repo. Read
`channel/README.md` first. One run makes **one** finished video and queues it for posting, in four
jobs done in order: **topic → script → build and check → post and log.** Do them yourself in
this session; don't hand them to subagents, because each job needs the previous job's details.

## 0. Get set up

```bash
git fetch origin claude/charming-ride-16utwi && git checkout claude/charming-ride-16utwi && git pull
bash channel/setup.sh
```

Commit and push to that branch whenever a step finishes. The machine can restart mid-render,
and anything not pushed is lost. Never push to `main`.

## 1. Topic

Take the first unchecked line in `channel/topics.md`. If `videos/<id>/script.json` already exists,
skip to step 3. Keep the backlog at least 10 topics deep; add ideas that follow its rules.

## 2. Script (`channel/videos/<id>/script.json`)

Copy the shape of `videos/001-pool/script.json`. The format rules come from what made the reference
videos work:

- **205–245 words.** Since Dec 22, 2026 the voice is `am_michael` (the owner's pick) at speed 1.2 with 0.15 s pauses and a 1.4 s tail
  (the owner found George too slow). That reads about 4 words a second, so a video runs 50–66 s. The old
  60-second floor is off for the growth phase: Creator Rewards only pays after 10k followers, and a tighter
  video holds more of its viewers. Raise `MIN_TOTAL` in `voice.py` back to 62.5 once the accounts pass 10k.
- **`hook`: the headline on screen for the first 3 seconds.** The video opens on the finished build (the
  moment just after the last line) under this headline for 1.6 s, then flashes back to the start. Write a
  claim or question the video pays off, true to the script, under about 40 characters, with one `*word*`
  that turns yellow: "Why backyard rinks need a *WHITE* tarp", "Your toilet is secretly a *siphon*".
  This is what a muted viewer decides on, so make it the most surprising true thing in the script.
- **The first line is the hook,** about the viewer's own house or yard, with no intro. Example: "If your house
  isn't on a city sewer, every time you flush, it goes into your backyard."
- **A chain of 8–12 problems:** "But [problem]. So you [fix]." Each fix causes the next problem.
- Name each part **after** it appears, and wrap its name in `*asterisks*` so the caption turns yellow.
- **The last line is always** "Congratulations, you just built a *___*."
- One beat per line. Beat ids are short, lowercase and unique (`dig`, `rebar`, `seep`…).
- Plain words a 12-year-old would follow. Don't use "simply" or "basically", and don't add a call to
  action or a "follow for more".
- **Facts:** check every number and claim with a web search before building. Soften claims you can't
  pin down ("often", "about"). A wrong fact in the comments costs more than the video gains.
- Also fill in `title`, `caption` (TikTok) and `captionIG` (Instagram): the headline as a sentence with one
  emoji, then "How a ___ is built/works:" with the searchable part names, then one genuine question viewers can
  answer ("Is your house on septic or sewer?"), then `#howitsbuilt`, two topic tags, `#howitworks`, and
  `#learnontiktok` on TikTok or `#diy` on Instagram. Captions are search text: name the thing the way people
  type it. `cover` is only used for `cover.jpg` now. The cold open shows the scene at `openAt` seconds
  (default: just after the last line). After rendering, look at the real first frame
  (`ffmpeg -ss 0.4 -i final.mp4 -frames:v 1`), not a contact-sheet tile, which starts after the flash. It must
  show the whole finished build, with the thing the headline names in view. If it shows a close-up or a side
  scene, set `openAt` to a better moment (a wide shot late in the build) and re-render frames 0–52 with
  `--resume 1`.
- The narration still has no call to action or "follow for more"; the caption question is the only ask.

Then run `python3 channel/tools/voice.py <id>` and read the line timings it prints. Beats under
about 1.2 s need a visual change that reads instantly.

## 3. Build and check (`channel/videos/<id>/scene.js`)

Start from `videos/001-pool/scene.js`; it uses every engine feature. `build(ctx)` creates all the objects
once and returns `update(t)`. **`update(t)` must be a pure function of time:** no state carried
between frames, because frames render out of order across several workers.

The engine (`engine/engine.js`) gives you:

- `ctx.buildYard({ profile, depth, rockTop })`: the lawn, a cut-away bank of earth with a hole shaped
  like `profile` (a polyline from top-left, down and around, to top-right, with y ≤ 0), plus the fence,
  houses, trees and sky. Use `rockTop` to bring bedrock into frame so the bottom third isn't empty.
- `ctx.tl`: the timeline. `tl.p(beat, a, b)` gives an eased 0→1 over fractions of a beat,
  `tl.ps(beat, secA, secB)` the same over seconds, `tl.lin` a linear version, and `tl.on(beat)`, `tl.at(beat, f)`,
  `tl.start` / `tl.end`.
- `ctx.shots([...])`: camera keyframes, one per beat or more:
  `{ at: 'beat', pos: [x,y,z], look: [x,y,z], fov, blend, push, offset }`.
- `ctx.setNight(k)` fades to night (house windows light up).
- Geometry helpers: `insetProfile`, `xSpanAt`, `bottomAt`, `samplePolyline`, `extrude`, `wallGeometry`, `shapeOf`,
  `roundedPath`. Builders: `makePipe(ctx, points, { dots })` (`.grow(p)` and `.flow(t, on)`), `instanced(ctx, geo, mat, n)`
  for particles, and `makeDuck(ctx)` for the mascot (`.tint(color, k)`).
- Reveal techniques that work: a clipping plane swept along x (spraying, coating), a clipping plane
  lowered or raised in y (digging, water filling), a color lerp (water going green, concrete curing), a scale
  with `easeOutBack` (equipment popping in), and `easeOutBounce` drops (blocks, lids).

**Check stills before the full render.** It takes seconds:

```bash
node channel/tools/render.js <id> --times <one time per beat, mid-beat> --workers 3
```

Tile them (`ffmpeg -pattern_type glob -i 'channel/out/<id>/stills/*.jpg' -vf "scale=270:480,tile=5x4" sheet.jpg`) and
look at every frame. Fix anything on this list before rendering it all:

- **Every beat shows a visible change** that matches its words. Each word should have a picture.
- **Fill the frame.** Shoot from above and in front (camera y about 4–6) so the build fills the
  middle. A low, straight-on camera leaves the bottom half as empty dirt.
- **Nothing shows up before it exists** (that's how the pool light ended up on bare dirt in v1),
  and nothing important sits under the caption at 44% height or in TikTok's right-hand button column.
- **The duck has one small gag per video** (falls in, gets dirty, shivers, floats). In a flat 2D cutaway
  (shapes drawn on the z = 0 cut), keep the duck at z > 0, or the flat panels hide it (that happened in 006).
- **Indoor topics don't need `buildYard`.** 006-toilet shows how to build a room, flat cutaway shapes, ribbons
  along curves (`stripGeo`, grown with drawRange), and water levels done with clipping planes.
- **Make thin layers 3–4× thicker than life.** On a phone, real proportions turn a layer stack into
  one line (008-roof: the shingles, underlayment and ice shield only read once they were exaggerated). Keep
  big structural pieces such as rafters behind the cut, so they don't fill the cut face.
- **When the subject is a house, hide `buildYard`'s neighbour houses**: they sit right behind and read as
  the subject. 008-roof hides them after `buildYard` runs.
- **Point the camera at the cut face** (no more than about 25 degrees off square). In 010 and 011 the first
  shots looked along the length of the build, so the section slid off to one edge and stopped reading.
- **Keep `makeLabel` text to about 10 characters** ("16 inches", "pressure ↓"): the label canvas clips anything
  longer, and the sprite needs room inside a phone-width frame. Put labels near the middle of the shot, not at its edge.
- **Frame for portrait.** At the default fov 34 a 9:16 frame is only about 0.35 × distance wide, so a build
  6 units across needs the camera about 18 units away (or `fov: 38–42` on the wide shots). The caption sits
  just above the middle, so aim `look` a little *above* the subject: then the subject lands below the caption.
  For builds on flat ground (016-icerink), call `buildYard` with a tiny profile
  (`[[-0.01,0],[-0.01,-0.002],[0.01,-0.002],[0.01,0]]`, depth 0.01). That gives the night sky, lit windows and bedrock with no visible hole.
- **To fix part of a finished render**, delete those frames from `out/<id>/frames` and re-run with `--resume 1`.
- Text stays readable, and nothing flickers or pops between neighboring stills.

Then render it all: `bash channel/make.sh <id>` (or `node channel/tools/render.js <id> --workers 4` then
`bash channel/tools/mux.sh <id>`). Run it in the background. If the machine restarts, re-run with `--resume 1`.
Check the result: `ffprobe` says over 61 s, 1080×1920 and 30 fps, plus a contact sheet of one frame per second.

## 4. Post and log

Post any videos `log.md` lists as "built, not posted" first, oldest first, using the hosted file URL in the log.

**Buffer comes first (owner's choice, Dec 21, 2026).** Run ToolSearch for "buffer". If the Buffer connector is there,
schedule posts with it on both TikTok and Instagram: one a day at 1:40 PM America/New_York, at most 10 queued per channel
on the free plan. Use the hosted URL and the caption from `channel/backlog-links.md` (on Instagram, swap #learnontiktok
for #diy). Log each one as "scheduled in Buffer for <date>", and as "posted <date>" once it has gone out. Top the queue up on each
run. Use the TikTok form and manual upload steps below only while Buffer isn't connected.

1. Upload `channel/out/<id>/final.mp4` to Higgsfield: `media_upload` with `filename: <id>-final.mp4` and `video/mp4`,
   then `bash channel/tools/upload.sh channel/out/<id>/final.mp4 '<upload_url>'` (it sends the `If-None-Match: *`
   header the signed URL needs), then `media_confirm` (type `video`). Put the hosted URL in `log.md`. It's the
   permanent copy, since `out/` disappears with the machine.
2. **TikTok:** `tiktok_accounts`. If there's an active account, `tiktok_prepare_publish` with `mode: DIRECT_POST`,
   `media_type: VIDEO`, the hosted `video_url`, the script's `caption` as **`title`** (that's the field TikTok shows as the
   caption; `description` is dropped) and `is_aigc: true`. The owner confirms in the form it opens; don't try to post
   without them. The form session expires about 2 hours after it opens. If two accounts are listed, use the one the
   owner named (until they do, the most recently connected) and tell them to check the account name on the form.
   Log the TikTok column as "form sent <date>, awaiting owner" until the form returns a `publish_id`, then "posted <date>".
   Post **one** backlog video a day, not the whole backlog at once. If there's no account, skip this and say so.
3. **Instagram:** Supermetrics `manage_social_media`, `action: publish`, `ds_id: IGI`, `content_type: VIDEO`, `media_url`
   set to the hosted URL, and `caption`. Run `validate_only: true` first. If it returns an approval link, pass it to
   the owner. If Instagram isn't connected, skip it and say so. **As of Dec 5, 2026 this fails:** the Supermetrics
   team's trial expired, and publishing needs a paid plan. Until the owner buys one, send them the day's
   `final.mp4` with SendUserFile, plus its caption, and they post it as a Reel themselves. If `out/` is gone, send the hosted link from the log instead.
4. Add a row to `channel/log.md`, tick the topic in `topics.md`, then commit and push.
5. Fill in the 48-hour numbers for earlier posts: Supermetrics IGI for Instagram; TikTok numbers come
   from the owner until a TikTok analytics source is connected. After ten videos, re-order `topics.md`
   toward whatever held viewers longest.

## Hard rules

- Never post anything the owner hasn't confirmed, and never change account settings.
- Never copy another channel's look, name, catchphrase or mascot.
- If a fact can't be verified, the line goes. If a build can't be made to look right, ship the
  stills to the owner and ask, rather than posting a weak video.
