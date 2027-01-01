# The KBP page and Jarvis's phone calls

- `public/` is the page for real estate teams: they see what an ad for their town looks like, see your open times and book a call.
- `google-script/Code.gs` runs inside your own Google account. It reads your calendar for open times, puts bookings on it, and rings your phone, also when a client's ad brings in a lead.

The page is online at <https://kbp-agency.pages.dev>. Until step 2 is done, it says that booking opens soon and shows a button to email you. It never shows a time nobody can book. The phone calls need step 3.

## 1. Where the page lives

It runs free on Cloudflare Pages, in the project `kbp-agency`. Every change to this branch goes live by itself within about a minute, and GitHub shows "Cloudflare Pages" next to the change when it did. If it says the build failed, the page stays as it was: open the project in Cloudflare and retry the deployment.

| Field in Cloudflare | What is in it |
| --- | --- |
| Production branch | `claude/eloquent-albattani-bpuffk` |
| Framework preset | None |
| Build command | empty |
| Build output directory | `kbp-site/public` |

Don't delete that branch: the page would stay up but stop updating. A real domain can be added under **Custom domains**. Then change the address in the top of `public/index.html` and in `google-script/Code.gs`.

Ad blockers hide whatever is labeled as an ad in the code, and the sample ads are the best part of this page. So no class, id or label in `public/` may use the word.

## 2. Connect your calendar (on a computer)

1. Sign in to KBP's own Google account, not your personal one. People you book with see this address on their confirmation.
2. Open <https://script.new>. Name the project `KBP booking`.
3. Delete what is in the box, paste in everything from `google-script/Code.gs`, and save.
4. Look at the settings at the top, mainly your hours. Put your clients' emails in `alwaysRing`, so theirs always ring you.
5. Next to **Run**, pick `setup`, then press **Run**.
6. Google asks for permission and warns that it hasn't checked this app. That is normal for a script you add yourself. Choose **Advanced**, then **Go to KBP booking**. If there are boxes to tick, tick all of them, then **Continue** or **Allow**. It asks for your calendar and email, and for Drive and Sheets so it can read your clients' lead sheets (step 4).
7. The log at the bottom should say `Booking is ready`, name your first open time, and list the calendars that can block a time. Is your personal calendar missing there? Share it with KBP's account (Google Calendar, its settings, **Share with specific people**, **See all event details**), accept it there, and run `setup` again. Otherwise people can book you while you're busy.
8. Press **Deploy**, **New deployment**. Next to "Select type" press the gear and choose **Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Google also offers "Anyone with Google account": not that one, or the page can't read your open times. Press **Deploy**.
9. Copy the web app link. It ends in `/exec`. Open it in a private window: you should see a line that starts with `{"ok":true`. Then send the link to Claude, who puts it in the page.
10. Book a test call yourself, from your phone, before you send the page to anybody. Check that it's on your calendar and that the email came.

That link only shows open times and takes bookings. It can't show anybody what is on your calendar.

## 3. Let Jarvis call you

Twilio places the calls. The account has to be opened and owned by an adult, 18 or older.

1. Sign up at <https://www.twilio.com/try-twilio> **with your cell as the number it checks**. On the free trial that is the only number it can call.
2. Get a phone number there when it offers one.
3. In the Google script press the gear on the left (**Project Settings**), go down to **Script Properties**, and add these four:

   | Property | Value |
   | --- | --- |
   | `TWILIO_SID` | Account SID, on the Twilio home page |
   | `TWILIO_TOKEN` | Auth Token, on the same page |
   | `TWILIO_FROM` | the Twilio phone number |
   | `MY_CELL` | your own cell |

4. Back in the editor pick `testCall` and press **Run**. Your phone should ring within a few seconds. On the trial a short Twilio message plays first and may ask you to press a key.
5. In KBP HQ, tick **Settings**, **On your phone**, **Jarvis can ring your phone**. Then "call me tomorrow at 4 about the Smith team" works in the chat.

Never paste the token into a chat, an email or the code. Script Properties is the only place it belongs.

Until this is done, alerts pop up from your calendar instead.

## 4. Hear about every lead your clients' ads bring in

This is for ads with a form. Ads that say "Call now" ring the owner directly, so they need nothing.

1. In KBP HQ open the client and follow the steps under **Form leads by name**. Facebook then adds everybody who fills in the form to a Google Sheet.
2. The sheet's name has to start with `KBP leads:`, like `KBP leads: The Smith Team`, and the Google account this script runs in has to be able to open it. The script finds it by that name. There is nothing to paste.
3. Send a test lead with Facebook's [testing tool](https://developers.facebook.com/tools/lead-ads-testing). Within about 5 minutes your phone should say it came through.
4. Worth doing: let the owner get each lead by email at the same moment, so nobody waits until you're free. At the top of the script, put them in `owners`, with the name exactly as in the sheet:

   ```js
   owners: { 'The Smith Team': 'owner@example.com' }
   ```

   Tell the owner first, so the emails don't come as a surprise. Save the script and it works from the next check.

Did you add the script before this step existed? Copy your settings from the top, paste the new version over the old one, put the settings back, run `setup` again and press **Allow**.

## Where bookings show up

- On your Google Calendar right away, as `KBP call: name, team`, with their phone, email, towns and which ad or link they came from.
- In KBP HQ the next time you open it, once your calendar is connected there. They become a lead with the status "Booking call", or move the lead you already had. Jarvis reminds you until their two ads are made.

## What rings you

| What happened | When it rings |
| --- | --- |
| Somebody books or moves a call | within about 5 minutes |
| A booked call is coming up | about 10 minutes before |
| A lead or client emails you back | within about 5 minutes, with the dollar amount if they wrote one |
| Stripe emails you about money | within about 5 minutes |
| Somebody fills in the form on a client's ad | within about 5 minutes, with their name and number |
| Anything on your calendar that starts with `Jarvis`, like `Jarvis: call The Smith Team` | at that time |

An email rings when it comes from somebody who booked on the page, or when KBP is mentioned anywhere in the conversation, like in your signature. To make a client ring every time, put their address in `alwaysRing` at the top of your copy of the script.

Weekdays it rings from 3 PM to 9 PM, weekends from 9 AM to 9 PM. Whatever happens outside that waits and comes in one call. Booked calls and `Jarvis` events ring at their own time.

It never calls or texts your leads. Calls to people with a computer voice need their written permission first, and the fines are per call.

## Day to day

- **Block a time:** put anything on your calendar.
- **Close a day:** add an all-day event called `Off`.
- **Move a booked call:** drag it on your calendar. They get an email with the new time.
- **Cancel one:** delete it and tell them yourself. Nothing is sent for you.
- **Change your hours:** edit the top of the script and save, then **Deploy**, **Manage deployments**, the pencil, Version: **New version**, **Deploy**. The link stays the same.

## Links with their town in them

Add a town to the address and the page shows it in the headline and in both ads: `?town=Springfield`. A team works too: `?town=West+Hartford&team=The+Smith+Team`.

For your own ads, add `&utm_source=facebook&utm_content=video-1`, with your own names. Each booking on your calendar then says which ad it came from.

## Settings in the page

They are at the top of `public/index.html`: `script` (the web app link), `pixel` (the Meta Pixel ID, numbers only) and `email` (a public KBP address). With a pixel, Meta is told about each visit and each booked call (`Schedule`), so the ad can be set to look for people who book.
