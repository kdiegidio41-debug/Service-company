# The KBP site and Jarvis's phone calls

- `public/` is the website: one site with two sides. `/` is for home service businesses, `/realtors` is for real estate teams. A switch at the top of both pages goes from one to the other.
- `source/` is what the site is built from.
- `google-script/Code.gs` is optional. It can ring your phone when somebody emails back or when a client's ad brings in a lead. Booking works without it.

The site is online at <https://kbp-agency.pages.dev>. The link for realtors is <https://kbp-agency.pages.dev/realtors>.

## 1. Where the site lives

It runs free on Cloudflare Pages, in the project `kbp-agency`. Every change to this branch goes live by itself within about a minute, and GitHub shows "Cloudflare Pages" next to the change when it did. If it says the build failed, the site stays as it was: open the project in Cloudflare and retry the deployment.

| Field in Cloudflare | What is in it |
| --- | --- |
| Production branch | `claude/eloquent-albattani-bpuffk` |
| Framework preset | None |
| Build command | empty |
| Build output directory | `kbp-site/public` |

Don't delete that branch: the site would stay up but stop updating. The home page first came from the branch `kbp-website`. That branch is not live anymore, so a change there doesn't show up on the site.

A real domain can be added under **Custom domains**. Then change the address in `source/build.sh` and run it.

## 2. Change something on the site

Don't edit the files in `public/`: the next build writes over them. Change the source, then run this. It needs python3 and node.

```bash
sh kbp-site/source/build.sh
```

| What | Where |
| --- | --- |
| Words and sample ads on the realtor page | the top of `source/realtors.js` |
| Look of the realtor page and the switch | `source/realtors.css` |
| Words on the home page, phone number, email, booking link | `source/final-preview.html` |
| Title, description and picture of a shared link | `source/pages.mjs`, `public/og.jpg`, `public/og-realtors.jpg` |

The realtor page uses the home page's own parts with other words. If the home page changes so much that a part can't be found, the build stops and says which one.

Ad blockers hide whatever is labeled as an ad in the code, and the sample ads are the best part of this site. So no class, id or file name may use the word.

## 3. Booking

Times come straight from Google Calendar, from the appointment page "Call with KBP Agency". On a computer the calendar is on the page. On a phone, **Book a call** opens it. To change your hours or the questions it asks, click the appointment page in Google Calendar and edit it there. The site needs no change for that.

Make sure the appointment page looks at every calendar you use, your personal one too. Otherwise people can book you while you're busy.

KBP HQ doesn't turn these bookings into leads yet.

## 4. Links with their town in them

Add a town to the realtor link and the page shows it in the headline, in both sample ads and on the sign: `/realtors?town=Springfield`. A team works too: `/realtors?town=West+Hartford&team=The+Smith+Team`. On the home page, `/?for=Smith+Painting` writes a business on the check.

`/realtor`, `/realestate`, `/real-estate` and `/agents` lead to the realtor page as well.

## 5. Optional: phone calls from Jarvis

This is a script in your own Google account. Skip it unless you want your phone to ring.

### Put the script in (on a computer)

1. Sign in to KBP's own Google account, not your personal one.
2. Open <https://script.new>. Name the project `KBP booking`.
3. Delete what is in the box, paste in everything from `google-script/Code.gs`, and save.
4. Look at the settings at the top. Put your clients' emails in `alwaysRing`, so theirs always ring you.
5. Next to **Run**, pick `setup`, then press **Run**.
6. Google asks for permission and warns that it hasn't checked this app. That is normal for a script you add yourself. Choose **Advanced**, then **Go to KBP booking**. If there are boxes to tick, tick all of them, then **Continue** or **Allow**. It asks for your calendar and email, and for Drive and Sheets so it can read your clients' lead sheets (below).
7. The log at the bottom should say `Booking is ready`. You can skip the part about the web app link: the site doesn't use it.

### Let it call your phone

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

### Hear about every lead your clients' ads bring in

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

### What rings you

| What happened | When it rings |
| --- | --- |
| A lead or client emails you back | within about 5 minutes, with the dollar amount if they wrote one |
| Stripe emails you about money | within about 5 minutes |
| Somebody fills in the form on a client's ad | within about 5 minutes, with their name and number |
| Anything on your calendar that starts with `Jarvis`, like `Jarvis: call The Smith Team` | at that time |

Calls booked on the site don't ring: the script only knows bookings it made itself. Google emails you about those.

An email rings when KBP is mentioned anywhere in the conversation, like in your signature. To make a client ring every time, put their address in `alwaysRing` at the top of your copy of the script.

Weekdays it rings from 3 PM to 9 PM, weekends from 9 AM to 9 PM. Whatever happens outside that waits and comes in one call. `Jarvis` events ring at their own time.

It never calls or texts your leads. Calls to people with a computer voice need their written permission first, and the fines are per call.
