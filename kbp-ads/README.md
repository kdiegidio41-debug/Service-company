# KBP Agency's own ads

A first draft of the ad that brings real estate teams to KBP's Messenger. Kris makes the final ads. Nothing here is live until Kris says so.

The offer: two ads made for their team, free, before they pay a cent. No results, reviews or client numbers are claimed, because there are none yet.

## The draft

| | |
|---|---|
| Picture | `you-stopped.jpg` |
| Headline | 2 free ads for your real estate team |
| Button | Send message |

**Words above the picture**

> I'll make two ads for your real estate team for free, and you see both before you pay a cent.
>
> Don't like them? You owe me nothing. Like them? Your broker signs off, and I run them for you on Facebook and Instagram. The first 7 days of my work are free. You only pay Meta for the ad budget, from your own account.
>
> Send me your town and how many agents are on your team, and I'll get started.
>
> Kris, KBP Agency

**First message they see in Messenger**

> Hi, it's Kris from KBP Agency. Tell me three things and I'll make your two ads: your town, how many agents are on your team, and the best number to reach you.

## The clip to film (25 to 30 seconds, phone upright, outside in daylight)

Words on screen first: **Spring listings start in January.**

> If you run a real estate team, the people who sell in spring are thinking about it right now. I'm Kris. I'll make two Facebook ads for your team, for free. If you don't like them, you owe me nothing. If you do, I run them for you, and the first seven days of my work are free. Send me your town and how many agents you have.

## Settings

- Who sees them: ages 25 to 65, in the US, who own a small business or run a business Page and follow real estate brokerage, real estate marketing or Realtor.com's tools for agents. Meta has no "realtor" job title to pick.
- Where: the Facebook feed. The clip adds Reels and Stories later.
- When and how much: set when the ads get made. The test in the game plan is $150 in total, which stops by itself.
- Make a team's two free ads only once a call is booked, and show them on that call.
- When half the money is spent and nobody has written, change the picture before spending the rest.

## The painter ad

`book-spring.jpg` was drawn for painting companies in December 2026, before KBP switched to real estate. It isn't used.

## Rules for the words

- Write "Facebook" and "Instagram" in full, in the same type as the words around them, and leave their names and logos out of the pictures.
- Say that the ad budget is paid to Meta. Only KBP's work is free.
- No promise of leads or closings.
- A client's own ads for homes or for selling homes count as housing on Facebook, with stricter rules. KBP HQ sets that by itself for a real estate client. The brokerage's name and phone number go in every one of those ads.

## Drawing the pictures again

Change the words in `source/you-stopped.html` or `source/book-spring.html`, then run:

```bash
node kbp-ads/source/make.cjs
```

The wall in the painter ad is drawn by `source/wall.py`. It isn't a photo of anybody's house.
