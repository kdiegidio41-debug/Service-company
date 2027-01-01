# KBP Agency website

The animated site for home service businesses and detailers, live at <https://kbp-agency.pages.dev>.

**Don't delete this branch.** Cloudflare Pages publishes the live site from it.

- `kbp-website/public` is what visitors get. Every push to this branch goes live by itself, usually within a minute.
- `kbp-website/source` holds the finished page and the script that turns it into `public`. To change some words, edit them in `final-preview.html` and run `sh kbp-website/source/build.sh`.
- For bigger changes, use the full source: the `my-website` folder inside `KBP Website` on Kris's computer.

Booking times come straight from Google Calendar ("Call with KBP Agency"), so changing hours there needs no push here.

The page for real estate teams is a different site. It lives in `kbp-site` on `claude/eloquent-albattani-bpuffk`.
