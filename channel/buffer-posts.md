# Buffer posts

Organization "My organization": `6b29a93125fa1193e1dcb993`. Channels (account learnda1ly): TikTok `6b29a9a201be4a856ca4d5d4`,
Instagram `6b29a9d701be4a856ca4d7d4`. The free plan holds 10 scheduled posts per channel. Everything posts at 1:40 PM America/New_York.

**Owner's standing permission (Dec 21, 2026):** post every day without asking. The daily run queues, swaps and fixes posts on its own and only reports back.

| Video | Date | TikTok post | Instagram post | Voice |
| --- | --- | --- | --- | --- |
| 001-pool | 2026-12-22 | 6b29ab76365ff22725460720 | 6b29abafcc5be11480f6d8b0 | bm_george (d9cfb30f) |
| 016-icerink | 2026-12-23 | 6b29ace9a5fa4d02e3a8b8bb | 6b29ad3f14f5e292b14e6c18 | bm_george (a4f98945) |
| 013-chimney | 2026-12-24 | 6b29acf50c4260396de0195a | 6b29ad43d0a54c3fadb3d518 | bm_george (986fb9f0) |
| 009-waterheater | 2026-12-25 | 6b29acf7a5fa4d02e3a8bbbb | 6b29ad4514f5e292b14e7137 | bm_george (186b9b8f) |
| 006-toilet | 2026-12-26 | 6b29acf80c4260396de01b3c | 6b29ad4914f5e292b14e71be | af_heart, swapping to George |
| 002-septic | 2026-12-27 | 6b29acfccc5be11480f779da | 6b29ad4ba5fa4d02e3a8cd29 | af_heart, swapping to George |
| 005-foundation | 2026-12-28 | 6b29acfe14f5e292b14e5097 | 6b29ad4da5fa4d02e3a8ce57 | af_heart, swapping to George |
| 008-roof | 2026-12-29 | 6b29ad00cc5be11480f77a09 | 6b29ad4e14f5e292b14e773a | af_heart, swapping to George |
| 003-basement | 2026-12-30 | 6b29ad29cb590a9c24eb2f63 | 6b29ad51d0a54c3fadb3dc71 | af_heart, swapping to George |
| 015-sewer | 2026-12-31 | 6b29ad38d0a54c3fadb3d302 | 6b29ad53d0a54c3fadb3dc7e | af_heart, swapping to George |

To swap in a re-rendered file:
1. Upload it to Higgsfield (media_upload, then `tools/upload.sh`, then media_confirm).
2. Run Buffer `upload_asset` with the resulting cloudfront URL.
3. Run `edit_post` on both posts with `assets: [{video: {id}}]` only.
