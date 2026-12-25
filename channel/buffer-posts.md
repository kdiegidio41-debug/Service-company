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

Every video uses voice 3 (set in `tools/voice.py`) and a script that holds the answer back; since Dec 25, 2026 it also has sound effects
(`videos/<id>/sounds.json`). A row that's still scheduled and doesn't say "voice 3 + sound" is an old version: re-record and re-render it
(`bash channel/make.sh <id>`), host it, and swap the asset and the caption (`caption` / `captionIG` from its script.json).

| Video | Date | Slot | TikTok post | Instagram post | Version (hosted file) |
| --- | --- | --- | --- | --- | --- |
| 001-pool | 2026-12-22 (sent) | 1:40 PM, before slots | 6b29ab76365ff22725460720 | 6b29abafcc5be11480f6d8b0 | bm_george (d9cfb30f) |
| 018-skyscraper | 2026-12-23 (sent) | 1 | 6b29ace9a5fa4d02e3a8b8bb | 6b29ad3f14f5e292b14e6c18 | voice 1 (113c324e) |
| 019-xmaslights | 2026-12-23 (sent) | 2 | 6b29acf50c4260396de0195a | 6b29ad43d0a54c3fadb3d518 | voice 1 (4548be00) |
| 022-clawmachine | 2026-12-24 (sent) | 1 | 6b29acf7a5fa4d02e3a8bbbb | 6b29ad4514f5e292b14e7137 | voice 1 (e9a43909) |
| 013-chimney | 2026-12-24 (sent) | 2 | 6b2ac45b203a5e256673c04e | 6b2ac45c411dac8c342e99b8 | voice 1 (54c9994b) |
| 020-elevator | 2026-12-25 | 1 | 6b29acf80c4260396de01b3c | 6b29ad4914f5e292b14e71be | voice 3 + sound (38be2689) |
| 021-firesprinklers | 2026-12-25 | 2 | 6b29acfccc5be11480f779da | 6b29ad4ba5fa4d02e3a8cd29 | voice 3 + sound (277a6ea2) |
| 029-airplanetoilet | 2026-12-26 | 1 | 6b2df2229150bd720a1a3beb | 6b2df2229150bd720a1a3bff | voice 3 + sound (408c5700) |
| 030-antcolony | 2026-12-26 | 2 | 6b2df2231190b2fe8471a9c5 | 6b2df2246a8dfd2bf7a0c284 | voice 3 + sound (880871d6) |
| 028-titanic | 2026-12-27 | 1 | 6b2c8c30a67e7d5caa68e0dc | 6b2c8c3019ced2050a8aa368 | voice 3 + sound (127c53f5) |
| 027-igloo | 2026-12-27 | 2 | 6b2c8c102880381f192e2a6d | 6b2c8c1103970872cc97c5bb | voice 3 + sound (85706c21) |
| 026-gaspump | 2026-12-28 | 1 | 6b29ad00cc5be11480f77a09 | 6b29ad4e14f5e292b14e773a | voice 3 + sound (63a298a8) |
| 025-bridge | 2026-12-28 | 2 | 6b29acfe14f5e292b14e5097 | 6b29ad4da5fa4d02e3a8ce57 | voice 3 + sound (94b4b966) |
| 024-balldrop | 2026-12-30 | 2 | 6b29ad38d0a54c3fadb3d302 | 6b29ad53d0a54c3fadb3dc7e | voice 3 + sound (67ce9c62) |
| 023-fireworks | 2026-12-31 | 1 | 6b29ad29cb590a9c24eb2f63 | 6b29ad51d0a54c3fadb3dc71 | voice 3 + sound (ea225a2f) |

Open slots to fill next, in order: Dec 29 slot 1 (031-basementcity), Dec 29 slot 2 (016-icerink, see below), Dec 30 slot 1, Dec 31 slot 2, then Jan 1 onward. The ball drop goes out the
evening before New Year's Eve so it has a day to spread; the fireworks video says "at midnight", so it stays on Dec 31.

On Dec 24 the plane toilet and the ant nest went ahead of the gas pump and the bridge: they have the strongest openings, and that weekend is
when people fly home from Christmas.

**Test on Dec 29:** the backyard ice rink, rebuilt to today's rules (30 to 35 seconds, answer held back, voice 3, sound effects). On Instagram the pool, a backyard build, got
1,374 views; the next two posts got 134 and 142. On TikTok it did no better than the rest. One post proves nothing, so this is a second backyard build, in rink season. If it gets at
least twice the median Instagram views of that week's other posts after 48 hours, a backyard build goes out every third day. If not, the pool was a one-off.

**When numbers arrive:** Buffer refreshes them once a day, around 2:30 to 3:40 PM ET for TikTok and 4:45 to 5 PM ET for Instagram. A post that went out after
that shows zeros or nothing until the next day. Those zeros aren't results: check that `metricsUpdatedAt` is later than `sentAt` first.

To swap in a re-rendered file:
1. Upload it to Higgsfield (media_upload, then `tools/upload.sh`, then media_confirm).
2. Run Buffer `upload_asset` with the resulting cloudfront URL.
3. Run `edit_post` on both posts with `assets: [{video: {id}}]` only.
