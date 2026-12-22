# Buffer posts

Organization "My organization": `6b29a93125fa1193e1dcb993`. Channels (account learnda1ly): TikTok `6b29a9a201be4a856ca4d5d4`,
Instagram `6b29a9d701be4a856ca4d7d4`. The free plan holds 10 scheduled posts per channel. Everything posts at 1:40 PM America/New_York.

**Owner's standing permission (Dec 21, 2026):** post every day without asking. The daily run queues, swaps and fixes posts on its own and only reports back.

Since Dec 22 every video gets the `am_michael` voice and the cold-open headline. A row marked `bm_george` or `am_puck` is an old
version: re-render it (`bash channel/make.sh <id>`), host it, and swap the asset and the caption (`caption` / `captionIG` from its script.json).

| Video | Date | TikTok post | Instagram post | Voice |
| --- | --- | --- | --- | --- |
| 001-pool | 2026-12-22 (sent) | 6b29ab76365ff22725460720 | 6b29abafcc5be11480f6d8b0 | bm_george (d9cfb30f) |
| 018-skyscraper | 2026-12-23 | 6b29ace9a5fa4d02e3a8b8bb | 6b29ad3f14f5e292b14e6c18 | am_michael + headline (e6b0b901) |
| 013-chimney | 2026-12-24 | 6b29acf50c4260396de0195a | 6b29ad43d0a54c3fadb3d518 | am_michael + headline (be2611f1) |
| 009-waterheater | 2026-12-25 | 6b29acf7a5fa4d02e3a8bbbb | 6b29ad4514f5e292b14e7137 | am_michael + headline (511aa079) |
| 006-toilet | 2026-12-26 | 6b29acf80c4260396de01b3c | 6b29ad4914f5e292b14e71be | am_michael + headline (e06bbb3f) |
| 002-septic | 2026-12-27 | 6b29acfccc5be11480f779da | 6b29ad4ba5fa4d02e3a8cd29 | bm_george (75e05a59) |
| 005-foundation | 2026-12-28 | 6b29acfe14f5e292b14e5097 | 6b29ad4da5fa4d02e3a8ce57 | bm_george (59f15861) |
| 008-roof | 2026-12-29 | 6b29ad00cc5be11480f77a09 | 6b29ad4e14f5e292b14e773a | bm_george (8066dfa0) |
| 003-basement | 2026-12-30 | 6b29ad29cb590a9c24eb2f63 | 6b29ad51d0a54c3fadb3dc71 | bm_george (a0c0b224) |
| 015-sewer | 2026-12-31 | 6b29ad38d0a54c3fadb3d302 | 6b29ad53d0a54c3fadb3dc7e | bm_george (55224ba9) |
| 004-driveway | 2027-01-01 | 6b2ac45b203a5e256673c04e | 6b2ac45c411dac8c342e99b8 | bm_george (3473f3c7) |

To swap in a re-rendered file:
1. Upload it to Higgsfield (media_upload, then `tools/upload.sh`, then media_confirm).
2. Run Buffer `upload_asset` with the resulting cloudfront URL.
3. Run `edit_post` on both posts with `assets: [{video: {id}}]` only.
