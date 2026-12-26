# Buffer posts

Organization "My organization": `6b29a93125fa1193e1dcb993`. Channels (account learnda1ly): TikTok `6b29a9a201be4a856ca4d5d4`,
Instagram `6b29a9d701be4a856ca4d7d4`. The free plan holds 10 scheduled posts per channel.

**Two posts a day on each account** (the owner's choice, Dec 23, 2026). The same video goes in the same slot on both. Times are America/New_York;
the reasons are in `README.md` under "When and how often to post".

| Slot | TikTok | Instagram |
| --- | --- | --- |
| 1 | 4:00 PM | 6:00 PM |
| 2 | 7:00 PM | 9:00 PM |

**Owner's standing permission (Dec 21, 2026):** post every day without asking. The daily run queues, swaps and fixes posts on its own and only reports back.

Every video uses voice 3 (set in `tools/voice.py`), a script that holds the answer back, and sound effects (`videos/<id>/sounds.json`). The files below are the current ones.

| Video | Date | Slot | TikTok post | Instagram post | Version (hosted file) |
| --- | --- | --- | --- | --- | --- |
| 001-pool | 2026-12-22 (sent) | 1:40 PM, before slots | 6b29ab76365ff22725460720 | 6b29abafcc5be11480f6d8b0 | bm_george (d9cfb30f) |
| 018-skyscraper | 2026-12-23 (sent) | 1 | 6b29ace9a5fa4d02e3a8b8bb | 6b29ad3f14f5e292b14e6c18 | voice 1 (113c324e) |
| 019-xmaslights | 2026-12-23 (sent) | 2 | 6b29acf50c4260396de0195a | 6b29ad43d0a54c3fadb3d518 | voice 1 (4548be00) |
| 022-clawmachine | 2026-12-24 (sent) | 1 | 6b29acf7a5fa4d02e3a8bbbb | 6b29ad4514f5e292b14e7137 | voice 1 (e9a43909) |
| 013-chimney | 2026-12-24 (sent) | 2 | 6b2ac45b203a5e256673c04e | 6b2ac45c411dac8c342e99b8 | voice 1 (54c9994b) |
| 021-firesprinklers | 2026-12-25 (sent) | 1 | 6b29acfccc5be11480f779da | 6b29ad4ba5fa4d02e3a8cd29 | 277a6ea2 |
| 003-basement (home) | 2026-12-25 (sent) | 2 | 6b29acf80c4260396de01b3c | 6b29ad4914f5e292b14e71be | ff70309e |
| 005-foundation (home) | 2026-12-26 | 1 | 6b2c8c102880381f192e2a6d | 6b2c8c1103970872cc97c5bb | d6e889bb |
| 029-airplanetoilet | 2026-12-26 | 2 | 6b2df2229150bd720a1a3beb | 6b2df2229150bd720a1a3bff | cdfb501e |
| 030-antcolony | 2026-12-27 | 1 | 6b2df2231190b2fe8471a9c5 | 6b2df2246a8dfd2bf7a0c284 | 6322ecbd |
| 007-pond (home) | 2026-12-27 | 2 | 6b29ad00cc5be11480f77a09 | 6b29ad4e14f5e292b14e773a | 55e3bf71 |
| 002-septic (home) | 2026-12-28 | 1 | 6b2efa589150bd720a71227d | 6b2efa582b0a87107403bf22 | 66c48d86 |
| 025-bridge | 2026-12-28 | 2 | 6b29acfe14f5e292b14e5097 | 6b29ad4da5fa4d02e3a8ce57 | c4053d89 |
| 028-titanic | 2026-12-29 | 1 | 6b2c8c30a67e7d5caa68e0dc | 6b2c8c3019ced2050a8aa368 | 41f8cc72 |
| 006-toilet (home) | 2026-12-29 | 2 | 6b2f49b86a8dfd2bf711cbc4 | 6b2f49b9b240e18b87caeb85 | 44678329 |
| 024-balldrop | 2026-12-30 | 2 | 6b29ad38d0a54c3fadb3d302 | 6b29ad53d0a54c3fadb3dc7e | 43f58549 |
| 023-fireworks | 2026-12-31 | 1 | 6b29ad29cb590a9c24eb2f63 | 6b29ad51d0a54c3fadb3dc71 | aa05ba7f |

## The plan for the coming days

One home build and one other video a day; the home build changes slots every day. A home build may only go out after the one that promises it. Every other video names the one in the next slot on its end card and
in its caption, so **swapping two slots means changing the card and the caption of the video before each of them:** plane toilet → ant nest → pond, bridge → Titanic → toilet, ball drop → fireworks → ice rink.

| Date | Slot 1 (4 PM / 6 PM) | Slot 2 (7 PM / 9 PM) | Still to do |
| --- | --- | --- | --- |
| Fri Dec 25 | fire sprinklers | **basement** | |
| Sat Dec 26 | **foundation** | plane toilet | |
| Sun Dec 27 | ant nest | **pond** | |
| Mon Dec 28 | **septic** | bridge | |
| Tue Dec 29 | Titanic (daylight opening since Dec 25) | **toilet** (006), 47 s: the first shorter home build | |
| Wed Dec 30 | **roof and ice dams** (008), 48 s | ball drop (sunset opening) | roof: finished, only create_post is left (below) |
| Thu Dec 31 | fireworks (opens on the cut-open shell) | **ice rink** (016), 49 s | rink: finished, only create_post is left (below) |
| Fri Jan 1 | **deck** (011), promised as "why decks fall off houses" | elevator (020) | deck: voice and scene (script and `videos/011-deck/plan.md` are ready). Elevator: a new first frame |
| Sat Jan 2 on | next home build in `topics.md` | igloo (027), gas pump (026), then the second list | igloo and gas pump: a new first frame each |

**Finished and already stored in Buffer, but not scheduled yet:** both channels hold their 10 posts, and Saturday's four posts make room. Queue these two first in Saturday night's run, before anything else. Captions are in each `script.json`.

| Video | Asset in Buffer | Size (must match) | TikTok dueAt | Instagram dueAt |
| --- | --- | --- | --- | --- |
| 008-roof (b3d8bc0d) | 6b2f508c065091f2aaffcd79 | 25,081,776 | 2026-12-30T21:00:00Z | 2026-12-30T23:00:00Z |
| 016-icerink (3b137eff) | 6b2f5277514d5c2662e43cc7 | 26,858,707 | 2027-01-01T00:00:00Z | 2027-01-01T02:00:00Z |

The ball drop goes out the evening before New Year's Eve so it has a day to spread; the fireworks video says "at midnight", so it stays on Dec 31. The elevator, the igloo and the gas pump
are finished (hosted files 38be2689, 85706c21, 63a298a8), but they open dark or without anything going wrong, the way the videos that lost over half of their viewers did. So they wait until
their first frame is better.

**When numbers arrive:** Buffer refreshes them once a day, around 2:30 to 3:40 PM ET for TikTok and 4:45 to 5 PM ET for Instagram. A post that went out after
that shows zeros or nothing until the next day. Those zeros aren't results: check that `metricsUpdatedAt` is later than `sentAt` first.

To swap in a re-rendered file:
1. Upload it to Higgsfield (media_upload, then `tools/upload.sh`, then media_confirm).
2. Run Buffer `upload_asset` with the resulting cloudfront URL.
3. Run `edit_post` on both posts with `assets: [{video: {id}}]` only.
