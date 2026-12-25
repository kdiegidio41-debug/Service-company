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

Since Dec 23, 2026 every video gets the new voice (set in `tools/voice.py`) and the cold-open headline. A row that doesn't say "new voice" is an
old version: re-render it (`bash channel/make.sh <id>`), host it, and swap the asset and the caption (`caption` / `captionIG` from its script.json).

| Video | Date | Slot | TikTok post | Instagram post | Voice |
| --- | --- | --- | --- | --- | --- |
| 001-pool | 2026-12-22 (sent) | 1:40 PM, before slots | 6b29ab76365ff22725460720 | 6b29abafcc5be11480f6d8b0 | bm_george (d9cfb30f) |
| 018-skyscraper | 2026-12-23 (sent) | 1 | 6b29ace9a5fa4d02e3a8b8bb | 6b29ad3f14f5e292b14e6c18 | new voice (113c324e) |
| 019-xmaslights | 2026-12-23 (sent) | 2 | 6b29acf50c4260396de0195a | 6b29ad43d0a54c3fadb3d518 | new voice (4548be00) |
| 022-clawmachine | 2026-12-24 (sent) | 1 | 6b29acf7a5fa4d02e3a8bbbb | 6b29ad4514f5e292b14e7137 | new voice (e9a43909) |
| 013-chimney | 2026-12-24 | 2 | 6b2ac45b203a5e256673c04e | 6b2ac45c411dac8c342e99b8 | new voice (54c9994b) |
| 020-elevator | 2026-12-25 | 1 | 6b29acf80c4260396de01b3c | 6b29ad4914f5e292b14e71be | new voice (9b8dddb7) |
| 021-firesprinklers | 2026-12-25 | 2 | 6b29acfccc5be11480f779da | 6b29ad4ba5fa4d02e3a8cd29 | new voice (b2709e85) |
| 026-gaspump | 2026-12-26 | 1 | 6b29ad00cc5be11480f77a09 | 6b29ad4e14f5e292b14e773a | new voice (4d45c8a1) |
| 025-bridge | 2026-12-26 | 2 | 6b29acfe14f5e292b14e5097 | 6b29ad4da5fa4d02e3a8ce57 | new voice (751cee96) |
| 028-titanic | 2026-12-27 | 1 | 6b2c8c30a67e7d5caa68e0dc | 6b2c8c3019ced2050a8aa368 | new voice (b8fa4e2c) |
| 027-igloo | 2026-12-27 | 2 | 6b2c8c102880381f192e2a6d | 6b2c8c1103970872cc97c5bb | new voice (8785ef28) |
| 024-balldrop | 2026-12-30 | 2 | 6b29ad38d0a54c3fadb3d302 | 6b29ad53d0a54c3fadb3dc7e | new voice (57ec43fa) |
| 023-fireworks | 2026-12-31 | 1 | 6b29ad29cb590a9c24eb2f63 | 6b29ad51d0a54c3fadb3dc71 | new voice (6da0c22a) |

Open slots to fill next, in order: Dec 28 and 29 (both slots), Dec 30 slot 1, Dec 31 slot 2, then Jan 1 onward. The ball drop goes out the
evening before New Year's Eve so it has a day to spread; the fireworks video says "at midnight", so it stays on Dec 31.

**Promised to the owner:**
- Thursday Dec 24 run: report the first numbers for 018-skyscraper and 019-xmaslights on both accounts, next to 001-pool.
- Friday Dec 25 run: ask for screenshots of TikTok's retention graph for the best and the worst new video.
- Rewrite the scripts that still give the answer away early, before they go out: 025-bridge (Dec 26), 027-igloo (Dec 27), 024-balldrop (Dec 30),
  023-fireworks (Dec 31). Titanic is fine. Elevator, sprinklers and gas pump are done and in the queue. New videos: 30 to 35 seconds, with the answer held back.

**When numbers arrive:** Buffer refreshes them once a day, around 2:30 to 3:40 PM ET for TikTok and 4:45 to 5 PM ET for Instagram. A post that went out after
that shows zeros or nothing until the next day. Those zeros aren't results: check that `metricsUpdatedAt` is later than `sentAt` first.

To swap in a re-rendered file:
1. Upload it to Higgsfield (media_upload, then `tools/upload.sh`, then media_confirm).
2. Run Buffer `upload_asset` with the resulting cloudfront URL.
3. Run `edit_post` on both posts with `assets: [{video: {id}}]` only.
