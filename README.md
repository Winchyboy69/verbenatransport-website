# Verbena Transport Ltd. — Company Website

Marketing site for [Verbena Transport Ltd.](https://verbenatransport.com), a specialized equipment transport company based in British Columbia, Canada.

**Positioning (updated 2026-07-30):** Verbena runs a **hydraulic roll-off deck** and specializes in generators, light towers, skid-mounted gear, and compact machines — loads that larger heavy haulers turn down. Ground-level loading, no ramps or crane required.

- **Legal payload ceiling: 3,600 kg (7,900 lb)** under NSC GVW restrictions. Advertise this figure. The deck's 10,000 lb *lift* capacity is not a haul capacity and must not appear on the site.
- **Service area:** Metro Vancouver, Fraser Valley, Sea-to-Sky, Southern Interior.
- **Do not reintroduce:** oversize/overweight loads, flatbed or lowboy hauling, long-distance heavy haul, route planning, pilot cars. Verbena does not offer these.

**Live site:** https://verbenatransport.com

## Stack

Plain HTML, CSS, and vanilla JavaScript — no frameworks, no build step. Hosted on **Netlify** with automatic deploys from the `main` branch of this repo.

| File | Purpose |
|---|---|
| `index.html` | Single-page site: hero, services, how-it-works, about, quote form |
| `style.css` | All styling (Space Grotesk / Inter type, orange `#F97316` + navy `#1E3A5F` palette) |
| `main.js` | Header scroll state, mobile menu, scroll-reveal animations, form submit |
| `favicon.svg` | SVG petal logo mark |
| `assets/` | Logo and web-optimized photos (EXIF stripped, multiple sizes for `srcset`) |
| `robots.txt` / `sitemap.xml` | Search engine crawling config |
| `RALPH_PRD.md` | Original build spec (historical) |

## Editing the site

Every push to `main` deploys to production automatically — there is no staging site. To make changes:

1. Edit the files (all copy lives directly in `index.html`).
2. Preview locally (see below) before pushing.
3. Commit and push to `main`; Netlify deploys in under a minute.

### Local preview

Any static file server works, e.g.:

```sh
python -m http.server 8000
# then open http://localhost:8000
```

### Adding photos

Don't commit photos straight off a phone — resize to ~1920px wide max and strip EXIF metadata first (location/device data would otherwise be published). Provide a smaller variant too and wire both into `srcset` like the existing images.

## Contact form

The quote form uses **Netlify Forms** (form name: `contact`). Requirements for it to keep working:

- The `<form>` must keep `data-netlify="true"` and the hidden `form-name` input.
- The AJAX submit in `main.js` must POST **URL-encoded** data (Netlify rejects multipart).
- Submission notifications (email to sraw@verbenatransport.com) are configured in the Netlify dashboard under **Forms → Form notifications**, not in this repo.

## Domain / DNS

- Registrar & DNS: GoDaddy (`domaincontrol.com` nameservers)
- Apex `verbenatransport.com` → A record `104.198.14.52` (Netlify load balancer)
- `www` requires a CNAME at GoDaddy pointing to the Netlify site address, plus the alias added in Netlify's Domain management

## Content guidelines

Only claim credentials the company actually holds and can document (e.g., NSC certification, insurance). No invented testimonials, stats, or service claims. Do not claim oversize permits, flatbed/lowboy capability, or long-haul service — Verbena does not offer them.

## Lead alerts (Telegram)

`netlify/functions/submission-created.mjs` runs automatically after every Netlify Forms submission
and pushes the lead to Telegram, with a rough weight check against the 3,600 kg payload. It needs two
environment variables set in the Netlify UI (Site configuration → Environment variables) - **never
commit them, this repo is public**:

- `TELEGRAM_BOT_TOKEN` - the bot's HTTP API token
- `TELEGRAM_CHAT_ID` - the numeric chat id to notify

If alerts stop arriving, check the function's log in Netlify (Logs → Functions → submission-created).
