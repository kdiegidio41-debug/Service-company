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

Since Dec 22 every video gets the `am_michael` voice and the cold-open headline. A row marked `bm_george` or `am_puck` is an old
version: re-render it (`bash channel/make.sh <id>`), host it, and swap the asset and the caption (`caption` / `captionIG` from its script.json).

| Video | Date | Slot | TikTok post | Instagram post | Voice |
| --- | --- | --- | --- | --- | --- |
| 001-pool | 2026-12-22 (sent) | 1:40 PM, before slots | 6b29ab76365ff22725460720 | 6b29abafcc5be11480f6d8b0 | bm_george (d9cfb30f) |
| 018-skyscraper | 2026-12-23 | 1 | 6b29ace9a5fa4d02e3a8b8bb | 6b29ad3f14f5e292b14e6c18 | am_michael + headline (977b56ec) |
| 019-xmaslights | 2026-12-23 | 2 | 6b29acf50c4260396de0195a | 6b29ad43d0a54c3fadb3d518 | new format, am_michael (228e7d97) |
| 022-clawmachine | 2026-12-24 | 1 | 6b29acf7a5fa4d02e3a8bbbb | 6b29ad4514f5e292b14e7137 | new format, am_michael (d169e40c) |
| 013-chimney | 2026-12-24 | 2 | 6b2ac45b203a5e256673c04e | 6b2ac45c411dac8c342e99b8 | am_michael + headline (be2611f1) |
| 020-elevator | 2026-12-25 | 1 | 6b29acf80c4260396de01b3c | 6b29ad4914f5e292b14e71be | new format, am_michael (d029afd0) |
| 021-firesprinklers | 2026-12-25 | 2 | 6b29acfccc5be11480f779da | 6b29ad4ba5fa4d02e3a8cd29 | new format, am_michael (f7b4a56e) |
| 026-gaspump | 2026-12-26 | 1 | 6b29ad00cc5be11480f77a09 | 6b29ad4e14f5e292b14e773a | new format, am_michael (5f583d61) |
| 025-bridge | 2026-12-26 | 2 | 6b29acfe14f5e292b14e5097 | 6b29ad4da5fa4d02e3a8ce57 | new format, am_michael (6d70663d) |
| 024-balldrop | 2026-12-30 | 2 | 6b29ad38d0a54c3fadb3d302 | 6b29ad53d0a54c3fadb3dc7e | new format, am_michael (10c7fe39) |
| 023-fireworks | 2026-12-31 | 1 | 6b29ad29cb590a9c24eb2f63 | 6b29ad51d0a54c3fadb3dc71 | new format, am_michael (84025808) |

Open slots to fill next, in order: Dec 27, 28 and 29 (both slots), Dec 30 slot 1, Dec 31 slot 2, then Jan 1 onward. The ball drop goes out the
evening before New Year's Eve so it has a day to spread; the fireworks video says "at midnight", so it stays on Dec 31.

To swap in a re-rendered file:
1. Upload it to Higgsfield (media_upload, then `tools/upload.sh`, then media_confirm).
2. Run Buffer `upload_asset` with the resulting cloudfront URL.
3. Run `edit_post` on both posts with `assets: [{video: {id}}]` only.
