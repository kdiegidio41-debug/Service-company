# KBP Agency's own ads

Two ads that bring owners of painting companies to KBP's Messenger. Nothing here is live until Kris says so.

The offer is the one on the booking page (`kbp-site/`): two ads made for their business, free, before they pay a cent. No results, reviews or client numbers are claimed, because there are none yet.

## The two ads

| | Ad 1 | Ad 2 |
|---|---|---|
| Picture | `you-stopped.jpg` | `book-spring.jpg` |
| Headline | 2 free ads for your painting company | See your first 2 ads free |
| Button | Send message | Send message |

**Ad 1, words above the picture**

> I'll make two ads for your painting company for free, and you see both before you pay a cent.
>
> Don't like them? You owe me nothing. Like them? I run them for you on Facebook and Instagram, and the first 7 days of my work are free. You only pay Meta for the ad budget, from your own account.
>
> Send me your town and how many painters you have, and I'll get started.
>
> Kris, KBP Agency

**Ad 2, words above the picture**

> If January is slow, use it to fill April.
>
> I make Facebook and Instagram ads for painting companies. Your first two are free, so you can see exactly what homeowners in your town would see before you pay a cent.
>
> Send me your town and how many painters you have, and I'll make them.
>
> Kris, KBP Agency

**First message they see in Messenger**

> Hi, it's Kris from KBP Agency. Tell me three things and I'll make your two ads: your town, how many painters you have, and the best number to reach you.

## The clip to film (25 to 30 seconds, phone upright, outside in daylight)

Words on screen first: **Slow January?**

> If you run a painting company and January is slow, now is when you fill your spring. I'm Kris. I'll make two Facebook ads for your company, for free. If you don't like them, you owe me nothing. If you do, I run them for you, and the first seven days of my work are free. Send me your town and how many painters you have.

## Settings

- Who sees them: ages 25 to 65, in the US, who own a small business or run a business Page, work in construction or in installation and repair, and follow house painting, spray painting or Sherwin-Williams. Meta counts about 24,000 to 28,500 of them on Facebook.
- Where: the Facebook feed. The clip adds Reels and Stories later.
- When: January 4 to 13, 2027, from 3 PM to 9 PM.
- Budget: $150 in total for the 10 days, about $15 a day. It stops by itself.
- Make an owner's two free ads only once a call is booked, and show them on that call.
- When half the money is spent and nobody has written, change the picture before spending the rest.

## Rules for the words

- Write "Facebook" and "Instagram" in full, in the same type as the words around them, and leave their names and logos out of the pictures.
- Say that the ad budget is paid to Meta. Only KBP's work is free.
- No promise of leads or jobs.

## Drawing the pictures again

Change the words in `source/you-stopped.html` or `source/book-spring.html`, then run:

```bash
node kbp-ads/source/make.cjs
```

The wall in ad 2 is drawn by `source/wall.py`. It isn't a photo of anybody's house.
