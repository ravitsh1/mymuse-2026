---
name: mymuse-site
description: Working on the new MyMuse website (Ravit's own studio site, replacing the WordPress site at mymuse.co.il) — Next.js 16 + Payload 3, Hebrew only, scroll-driven motion and "next project" transitions. Use for ANY request about the new MyMuse site / "האתר החדש של MyMuse": page or motion changes (desktop/mobile), admin (Payload) fields, projects/media, migrations, SEO, legacy redirects, deploys and production checks. Built on the same setup as threebears-2026 (see the threebears-site skill for the long list of pitfalls).
---

# MyMuse site

Ravit's own studio site. **She edits all content in the admin.** Replies to Ravit in Hebrew, short, with what was checked and how. One question at a time, only when a decision is really hers.

## Where things are

| What | Where |
| --- | --- |
| Code | this repo (Next.js 16.4 + Payload 3.92 in one app) |
| Production | Vercel (Neon Postgres + Vercel Blob integrations), build = `npm run ci` (= `payload migrate && next build`) |
| Domain | `mymuse.co.il` — today the old WordPress site. Until it points here, everything else is noindex |
| Admin | `/admin` (Hebrew UI, dashboard cards in `components/admin/Dashboard.tsx`) |
| DB | Postgres (`DATABASE_URL`). Local: PGlite on port 5433 (`npm run db:local`, scripts need `LOCAL_PGLITE=1`) |
| Media | Vercel Blob in production (`BLOB_READ_WRITE_TOKEN`), `/media` on disk locally |
| Prototype | `docs/prototype.html` — the approved scroll/motion prototype this site was ported from |
| Roadmap | `docs/ROADMAP.md` — open work, in order |

## Stack in one paragraph

Same base as threebears-2026, minus localization and leads: `payload.config.ts` derives `PAYLOAD_SECRET` from `DATABASE_URL` and the server URL from `VERCEL_PROJECT_PRODUCTION_URL`, `push: false` (migrations only), Vercel Blob with `clientUploads`, live preview with mobile/tablet/desktop sizes. `src/proxy.ts` holds the 301 map from the old WordPress URLs (Hebrew slugs like `/portfolio/jullius-יוליוס/`) and strips trailing slashes **with a fresh `new URL()`** — `req.nextUrl.clone()` re-adds the slash and loops (threebears-2026 still has the clone version).

## Code map

- `src/collections/` Categories (orderable; the home index filter buttons — יין ואוכל, עסקים וטכנולוגיה, תרבות וקהילה, עיצוב ספרים ואופנה, אפליקציות ומערכות; `components/CategoryFilter.tsx` hides rows by `data-cat`; under "הכל" it shows 10 and portals a "עוד פרויקטים" button into `[data-more]` that adds 10 and focuses the first new row; without JS every row shows; "הכל" moves the `<li>`s into a random order per visit, categories restore the admin order — move nodes, never CSS `order`, so tab order matches), Projects (tabs: תוכן / מדיה / צבעים / קידום; sidebar: category, featured, hidden; `orderable` → drag order = "next project" chain), Pages (`/<slug>`: accessibility, privacy), Media (alt, focal point, **0-byte Blob upload fix**), Users.
- `src/collections/Stories.ts` + `app/(frontend)/stories/[slug]`: case studies and articles (Lexical body with blocks: stats, decision box, images, quote; unpublished = visible only when logged in; a published story linked to a project shows a card on the project page). Lobby at `app/(frontend)/stories/page.tsx` (published for everyone, drafts too when logged in). Menu link "מהסטודיו"; home section `#stories` (first 3 in admin order, `StoryCard`) shows only with 3+ published stories, its BrandLabel numbers shift testimonials/contact.
- **CMS data cache (2026-12-14, to let Neon sleep)**: every read in `lib/data.ts` and the sitemap goes through `unstable_cache` with tag `cms` (`hooks/revalidate.ts`: `CMS_TAG`, `CMS_KEY` = per deployment, `CMS_TTL` = 1 hour). Any admin save (collections, globals, media) calls `refresh()` → `revalidateTag('cms', { expire: 0 })`, so edits show at once. A data migration bypasses that: on production it shows within an hour, or at once after any save in the admin, so verify migrations accordingly. `isEditor()` calls Payload auth only when a `*-token` cookie exists; visitors never wake the DB. Never call `payload()` directly in a public page; add a `cms(...)` reader instead.
- `src/globals/` Home (Passion words + colours, work title, service cards, about, clients, contact title), Settings (email, phone, social, home texts, service tags, brief assistant, colours tab: accent word + the four hero brush strokes as `--b-word` / `--brush-N` on `<html>` via `brandColorVars`, GA id, Search Console code, meta description, share image, cookie text).
- `src/fields/` color.ts (hex text + validation), seo.ts (`metaDescriptionField`).
- `src/components/` Menu (hamburger: full-screen panel with /#work, /#services, /#about, /#contact; page behind is `inert`, Escape closes), Visual (+ `MediaEl`: video / img for GIF-SVG / next/image), NextFrame, Motion (all client motion), Header, Footer, Interactive (marquee with pause, copy buttons), JsonLd, LivePreviewRefresh, admin/ (Dashboard, Brand).
- `src/lib/` data.ts (`getProjects` = visible, `_order`), media.ts (`mediaUrl` strips own origin), seo.ts (`SITE_URL`, `pageMetadata`, `shareImageOf`), site.ts (`LIVE_HOSTS`).
- `src/app/(frontend)/` `page.tsx` (home), `portfolio/[slug]`, `[slug]` (text pages), `styles.css`. `src/app/robots.ts`, `sitemap.ts` (must stay at app root, not inside the route group).
- `src/seed.ts` sample projects + placeholder legal pages — local only.

## How the motion works (keep these contracts)

- Server renders complete, readable HTML; `Motion.tsx` only enhances it via `data-*` hooks: `data-site` (palette vars + base colours), `data-ph`/`data-wcol`/`data-tick` (Passion words), `data-rows` + `data-visual-for` (home index, hover peek, fly-in), `data-reveal`, `data-speed` / `data-h` (parallax), `data-next` + `data-nframe` + `data-ring`/`data-pct` (next-project frame).
- The same `<Visual>` markup is the hero, the next frame, the peek and the fly-in — that is what makes the hand-over seamless. Change it in one place.
- Next frame: the centred name/ring/button sink and fade out between 80% and 95% of the scroll (the colour band clears from 80%), so the hero arrives with its title at the bottom and nothing jumps. Keep that hand-off if you touch either.
- Next-project commit: progress ≥ 99.5% held 250 ms → `router.push`; scrolling back cancels. The `מעבר ל…` link is the keyboard/reduced-motion path.
- `prefers-reduced-motion`: CSS turns sticky/scrubbed sections static, JS skips everything except the progress bar. Never put content behind an animation.
- Colours come only from the CMS as `--p-*` / `--v-*` / `--c-*` custom properties.

## Run locally

```bash
npm run db:local                                   # PGlite :5433 (keep it running)
cp .env.example .env
LOCAL_PGLITE=1 npm run payload -- migrate
LOCAL_PGLITE=1 npm run seed                         # first time only
npm run dev                                         # http://localhost:3030
```
One-off scripts: write `./_x.tmp.ts`, run `LOCAL_PGLITE=1 npm run payload -- run ./_x.tmp.ts`, delete it.
Stopping a test server: `fuser -k <port>/tcp`. **Never `pkill -f "next start"`** from a shell whose own command line contains that text — it kills the shell and leaves the old server answering later tests.

## Making a change — the checklist

1. Read the relevant file(s) first; match the surrounding style (English comments explain *why*).
2. Schema change → `npm run generate:types` → `yes '' | LOCAL_PGLITE=1 npm run payload -- migrate:create <name>` → for production tables with data, first statement prod-only: `SET LOCAL lock_timeout='30s'; LOCK TABLE "<every table it touches>" IN ACCESS EXCLUSIVE MODE;` → `LOCAL_PGLITE=1 npm run payload -- migrate`.
3. Data migrations touch only rows still in the exact wrong state — never overwrite Ravit's edits.
   A data migration that goes through the Payload API (`payload.find/update`) must sort **after** the schema migration of any field added in the same PR: Payload selects every configured column, so an earlier one fails with `column … does not exist` on production (locally it may pass if the schema already ran).
4. New admin fields: Hebrew label + a description that says what an empty value does; defaults keep today's look.
5. `npx tsc --noEmit`, then `npm run build` (Next refuses to build on a version with a known vulnerability — bump `next` when that happens).
   **Vercel preview builds of a PR run `payload migrate` against the production database** (it is shared): a migration is live in the data as soon as the PR is pushed, before merge. Data migrations must be safe for the old code on `main` too.
6. Commit (Co-Authored-By line from the system reminder), push, wait for the Vercel deploy, verify on production (curl the page, `/api/projects`, `/api/globals/home`; browser at 390×844 and ~1366 wide).

## Project images (Ravit's rule, 2026-10-25)

Every project gets:
1. **A main mockup** (the hero): the site inside a screen or screens (laptop + phone), designed in **the project's own brand
   language** — its colours, textures and motifs (e.g. Our Kitchen: paper cream, dark-brown band, polaroids with honey tape, red dot).
   Keep the composition well inside the frame (scale ~72–74%, centred): the hero crops wide screens top/bottom and moves on scroll.
   Sources live in `media-import/mockup/` (HTML device frames + `render.js`, 1200×675 at 2x → 2400×1350 JPG).
2. **Two more images from the live site**, preferably **landscape** (desktop at 1440×900, deviceScaleFactor 1.5 → 2160×1350).
   Dismiss cookie bars, hide custom cursors/floating widgets, and reach sections through the site's own scroller if it has one.
Generator for site projects: `media-import/mockup/remake/` (capture → frames → `mockup.js` with four layouts; see its
README). Vary the layout between projects (Ravit does not want them all to look the same), keep the phone content
below the camera island, never show staff portraits where a project frame fits, and send Ravit a review page before
anything is uploaded. Apps use Ravit's own screenshots (demo data); she may supply a finished mockup herself.
The **second image** (first in the gallery, the large one in the band) is a photo mockup: Ravit's licensed stock photo with the site on its screen, made by `media-import/mockup/photo` (see its README; the stock photos are not in the repo). No team portraits on the screen.
Every project also gets a **portrait mobile hero** (`heroMobile`, 1080×1920, `PORTRAIT=1` in the generator): `Visual`
renders a `<picture>` (getImageProps, so still next/image) that switches to it under `(orientation: portrait)`, and
`heroFitPortrait` is ignored while it is set. Keep the device clear of the bottom ~30% (the title sits there).
Heroes are transparent WebP where the brand colour was (`TRANSPARENT=1` in the generator; `Visual` marks opaque ones `data-opaque`). The project's `bg` is the exact brand-colour band at the bottom of its hero images (sample the mobile hero's
bottom rows), so the title band and the page are one colour; pick `ink` for 4.5:1 on it (dark #1b1030 on bright bands,
black on Studio Gur's red, #fff7ea on Firon's blue). Accents keep their look; text/focus use `--p-acc-sm/-lg`.
Upload through a migration (`media-import/<project>/` + `payload.create({ filePath })`, Blob-token guard, guarded on the current state)
— there are no production admin credentials here.

## Launch day

Connect `mymuse.co.il` + `www` in Vercel → confirm `robots.txt` allows and `X-Robots-Tag` is gone → spot-check the legacy 301s (`/portfolio/<old-hebrew-slug>/`, `/about-us/`, `/הצהרת-נגישות/`) → submit the sitemap. Projects not migrated yet redirect to `/#work`; when one is added, put its new slug in `LEGACY_PROJECTS`.

## Open items

- **The 2026 look (`lib/brand.ts`)**: the design trials (palettes Neon/Mist/Viola, the Passion heroes, `PaletteToggle`, `HeroCycle`) were removed on 2026-11-11; the brand book of 2026-10-29 (palette A) is the only look. `brandSettings`/`brandHome`/`brandProject` in `data.ts` put the brand colours over the CMS colour fields (site colours, service-card colours, project colours), which stay in the DB but are hidden in the admin, like Home → `words` and Settings → `showSwatches`/`heroShade`/`nextMode`/`showTrials`. Its styles sit under `html[data-brand]` (set in the layout; same specificity as the old `html[data-trial="b26"]`), `body[data-shade="none"]` always. Never drop those columns while an older deployment can read them.
- Real images/videos and texts for the projects (sample texts are placeholders).
- Project service tags (`services`, select hasMany, fixed list `SERVICE_TAGS` in collections/Projects.ts) show as pills in the facts list; first set prefilled by migration project_services (2026-11-01).
- Testimonials (2026-11-01, empty for Ravit to fill): Home → המלצות (`testimonials` array: quote, name, role, company, optional project link; section `#testimonials` after the services, hidden while empty) and Projects → `testimonial` group (shown after the statement while it has a quote; empty company = project title).
- End of a project page: always `NextCard` (a next-project card with a button + "לכל הפרויקטים"; a click grows the card's picture to full screen in Motion via `[data-fly]`, then navigates). `NextFrame` (scroll to enter) is no longer rendered (Settings → `nextMode` hidden, decided "card" on 2026-11-11). The home page no longer ends with a frame into the first project (removed 2026-11-03: visitors didn't get it).
- Brief assistant (2026-11-03): `components/BriefAssistant.tsx` in the home contact section → `POST /brief` (`app/brief/route.ts`, outside the route group) → Claude (`claude-opus-5-5`, effort low, JSON schema output, `fallbacks: "default"`; prompt + limits in `lib/brief.ts`, client-safe constants in `lib/brief-shared.ts`). On send: saved in the `briefs` collection (admin → פניות, API read needs login), then mailed via Resend to Settings → email. Since 2026-12-03 it is also posted to MyBase as a lead (`toMyBase` in the route; contact + follow-up task + alert there) when `MYBASE_LEAD_URL` is set in Vercel: the address comes from MyBase → הגדרות המרחב → קליטת לידים, holds a secret key, and is never logged. Best effort, after the save and the mail. Shows only when Settings → `briefAssistant` is on **and** `ANTHROPIC_API_KEY` is set in Vercel; mail needs `RESEND_API_KEY` (from defaults to `onboarding@resend.dev`, which delivers only to the Resend account's own address; set `BRIEF_FROM` once mymuse.co.il is verified in Resend). Local test without a key: a mock server + `ANTHROPIC_BASE_URL`.
- Accessibility statement and privacy policy: fill the `[להשלמה]` parts.
- Palette (2026-11-18, `lib/brand.ts` + `styles.css`): off-white #f8f6f3, eggplant ink #1b0d2d, slate blue #3f546e (menu, card 04), burgundy #9e3a64 (small accent text, links, card 02), pink #c94f86 (accent word, marks: large text only), lime #e1f450 (primary buttons, card 05, DEV; never on the off-white without ink). Accent word + hero strokes + about-word colours are data (Settings → צבעים, Home), set by Ravit in the admin. Earlier palettes (Neon Sunset 2026-10-25, Electric Contrast 2026-10-29) are history.
- Display font: Karantina (Google Fonts). Body text is Talent FS (bought 2026-10/11; embedding allowed, publishing the files not; web weights Regular `fonts/talent-regular.woff2` for 100–500 and Demibold `fonts/talent-demibold.woff2` for 600–900, both in the Blob store; Bold and Black were bought for desktop only, not for the web) — keep font files out of this public repo. (OS Aran `fonts/aran-*.woff2` and Tel Aviv Modernist, licence #04791, are still in the Blob store.) **Tel Aviv (Fontef) is an available font option** — the whole family was bought under licence #04791 (2026-10-24): Modernist Regular/Bold, Brutalist Light/Regular/Bold, Eclectic Hebrew No.1/No.2, Eclectic Latin No.1/No.2, Eclectic Arabic No.1/No.2 (file names `telaviv-modernistregular.woff2`, `telaviv-brutalistlight.woff2`, `telaviv-eclectichebrewno.1.woff2` …, woff2 + otf). Licence scope: a *site* licence for mymuse.co.il only (up to 10,000 page views a month) plus a *studio* licence for one designer — so Ravit may design and mock up with it, but a client site that goes live with Tel Aviv needs its own Fontef site licence. The files (woff2 + otf, the licence PDF and a README) are kept with her brand kit in the private repository `ravitsh1/mymuse-docs`, folder `_brand/fonts/tel-aviv/` (= `C:\Sites\MyMuse Docs\_brand\fonts\tel-aviv\` on her computer; added 2026-11-13 on branch `ccr-fc73c4be-pv7fib`, until it is merged look there). To use a style on a site, take the woff2 from there and upload it to that site's Blob store under `fonts/`; only Modernist is known to be in this site's store. Never commit the files to this public repo. Logo: `components/Logo.tsx` (traced SVG, currentColor) + `app/icon.svg`.
- Remaining old projects → new pages + `LEGACY_PROJECTS` slugs.
