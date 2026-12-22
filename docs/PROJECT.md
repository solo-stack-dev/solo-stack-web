# Project: solo-stack.dev

The website for **Solo Stack**, a German YouTube channel by a software developer who builds his own apps and projects with heavy AI use. The channel covers project progress, hands-on AI model tests, AI news from a developer's perspective, and transparent insights into building a small business.

It is the home of the owner's personal brand and the hub for all social channels. The site has three jobs:

1. **Homepage (top priority):** a unique, flashy, slightly over the top showpiece that is unmistakably on brand. It must never look like a generic AI or template design. The concept is **"Eine Nacht im Studio"** (see below; code guide: [HOMEPAGE-DEV.md](HOMEPAGE-DEV.md)).
2. **Contact for business:** a page with a form for sponsorships, product placements, collaborations, and other business requests.
3. **Blog:** one article per YouTube video, generated with the latest GPT Sol (the `blog-post` skill). Each post explains what happens in the video, summarizes it, and includes the transcript. The goal is discoverability (SEO) and a permanent, searchable home for the content.

**Performance stance:** important, but not at the cost of the experience. Pages are prerendered. The homepage may use rich SVG animation, painted raster art, audio, and individual Threlte (Three.js for Svelte) scenes, as long as heavy parts load lazily when they come into view, pause off screen, and every section has a beautiful static fallback for `prefers-reduced-motion`. Never a walkable 3D world as the whole site (e.g. a Three.js apartment you click through).

Domains: `solo-stack.dev` (production), `staging.solo-stack.dev` (staging).

## Audience

- **Primary:** German speaking developers and tech people who want to build their own apps or side projects with AI.
- **Secondary:** people following solo development and the business side of indie software, even without reading every line of code.
- **Also:** brands and companies looking for sponsorships or collaborations (served by the contact page). No sales funnel.

## Brand

Full source of truth lives in the channel workspace, outside this repo: `D:\repos\Solo Stack\branding\` (start with `BRANDING.md`, `DESIGN-UND-THUMBNAILS.md`, and `final-branding-assets/`). Summary:

- **Colors:** warm **butter yellow** with **anthracite**; warm off white paper as support. Starting tokens sampled from the banner: butter `#FCD772`, night `#18191B`. They are Tailwind theme tokens in `src/routes/layout.css` (full list in [HOMEPAGE-DEV.md](HOMEPAGE-DEV.md#3b-system-tokens-lead)).
- **Material:** watercolor pigment paper, granulation, soft bleeding edges, ink linework. The "Nachtstudio" banner (yellow pigment paper fading into an anthracite night with a glowing moon, stars, and a laptop on a cliff) is the visual seed of the whole site.
- **Type:** bold geometric sans for the wordmark "SOLO STACK". The site uses **Geist** (variable, self hosted in `static/fonts/`); Geist Black for display, a monospace for clock labels and code.
- **Tagline in the banner:** "AI · CODE · SIDE PROJECTS · BUSINESS".
- **Reference feel:** the clarity of the "Doppelter Espresso mit Torben Platzer" podcast channel combined with Chris Raroque's build in public style, with a stronger developer angle.
- **Mood:** calm and premium at the core, cozier than the reference podcast. The homepage is allowed to be much flashier than the videos.
- **Person:** natural, professional expressions. No clickbait faces.
- **Mascot:** a painted chibi version of the owner (short dark hair, stubble, black tee, sometimes headphones). Approved style: the soft anime watercolor look of the "Nachtschicht" mockup, not the big head caricature of the first model sheet.

### Owner interests (for Easter eggs and brand texture)

Use as subtle nods with original artwork only, never copied characters, logos, or scenes.

- **Anime/manga:** Solo Leveling, Hunter x Hunter, Jujutsu Kaisen, Naruto Shippuden, Attack on Titan, One Punch Man, Bleach.
- **Games:** Elden Ring, Pokémon, Zelda, Monster Hunter, Black Myth: Wukong.
- **Other:** strength training, coffee, music (mostly sad rap) and podcasts.
- **Dev tools:** T3 Code, SvelteKit/Svelte, Drizzle ORM, Cloudflare, Postgres, AI models (a `/uses` page can grow from this).

### Voice and copy rules

All visitor facing text is generated with the latest GPT Sol model (see [AGENTS.md](../AGENTS.md)). This includes headlines like "Nachtschicht" or "Nachtradio" that appear in the mockups: they are placeholders until generated. Prompts should ask for:

- **German** as the main publishing language (the channel is German, `de` is the base locale at unprefixed URLs). English is optional and lives under `/en/…`.
- Personal, direct, and approachable: explain why a technical change matters before how. Opinions backed by observations. Transparent about setbacks.
- Natural phrasing **without hyphens or dashes** in public profile style texts (e.g. "AI testen" instead of "AI-Tests").
- No invented facts, numbers, release dates, or promises. Only state what the video or the owner actually says.

## Homepage: "Eine Nacht im Studio" (decided)

Scrolling the homepage is one night in the studio, from moonrise to sunrise. Since 2026-12-22 it is told in ink silhouettes like the site pages: one unbroken sheet of night paper, **one warm light per scene**, everything in front of it in ink, and large plain headlines. The earlier painted plates per hour were dropped because they made the page look like seven different websites. The page shows no clock times. How it is built: [HOMEPAGE-DEV.md](HOMEPAGE-DEV.md). Art masters and prompts: `docs/art/home/`. The older mockups in [docs/mockups/round-2/index.html](mockups/round-2/index.html) show the painted version.

| Section        | Light            | What happens                                                                                                                                                                        |
| -------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero           | Full moon        | The moon rises behind the giant word SOLO STACK, which is cream on night and ink on the moon. The mascot sits on the letters with a laptop. Channel button and links to each scene. |
| Cinema         | The screen       | Newest long video (YouTube loads after consent), its article, earlier articles. The mascot watches.                                                                                 |
| What I make    | One glowing line | Four huge words. The line starts at the active word and redraws itself into its drawing.                                                                                            |
| Night shift    | The monitor      | The mascot from behind, real git commits on the screen, desk props that answer a tap, golden bonsai egg.                                                                            |
| Night radio    | The dial         | An ink radio. Every key is a social profile with its own song, the horizon is the waveform.                                                                                         |
| Game           | The poster       | Three playable games as tabs: moon planet, stack to the moon, constellations (`HOMEPAGE_DEFAULT_GAME` picks the first).                                                             |
| Sunrise footer | The sun          | The hero's hills in the morning, coffee on the closed laptop's rock, the owner's portrait, legal links and all profiles.                                                            |

**Easter eggs (decided, build after the main sections):** Konami code "ARISE" ink shadows, golden bonsai, three stars forming triangles, a 1 in 4096 shiny golden mascot, a site wide DevTools console egg (SOLO STACK block letters and a Solo Leveling style System window with a daily quest, plus `arise()`), 404 as a Hunter x Hunter World Tree homage (climb it to meet the wanderer at sunrise, Hunter License sticker), 500 with a giant peeking over a wall (knock three times and it opens an eye), and later a hidden radio station. Mockups in `round-2/01-mascot-easter-eggs/`.

**Star signs / zodiac:** the owner likes the idea of the tools as constellations (Svelte as the signature sign) and wants it somewhere on the site even if the constellation game does not win, e.g. hidden constellations in the night sky, a zodiac wheel on `/uses`, or a dev horoscope.

**Rejected or parked:** round 1 HTML concepts (too generic), paper cut lightbox hero and "moon tear" hero (parked; the moon tear could return as a transition), isometric room, anime "next episode" video card (parked), automatic site wide theme switching by time of day (dropped in favor of the fixed night journey).

## Links

Public profiles, verified by the owner on 2026-10-31 (source: `D:\repos\Solo Stack\produktion\SOCIAL-MEDIA-EINRICHTUNG-2026-10-27.md` and `PROFILPRUEFUNG-2026-10-31.md`). Code reads them from `src/lib/home/data/socials.ts`.

| Platform  | URL                                                    | Handle                  |
| --------- | ------------------------------------------------------ | ----------------------- |
| YouTube   | https://www.youtube.com/@solostack_dev                 | @solostack_dev          |
| GitHub    | https://github.com/solo-stack-dev                      | solo-stack-dev          |
| Instagram | https://www.instagram.com/solostack.dev/               | solostack.dev           |
| TikTok    | https://www.tiktok.com/@solo_stack                     | @solo_stack             |
| X         | https://x.com/solostack_dev                            | @solostack_dev          |
| Bluesky   | https://bsky.app/profile/solo-stack.bsky.social        | @solo-stack.bsky.social |
| Threads   | https://www.threads.com/@solostack.dev                 | @solostack.dev          |
| Twitch    | https://www.twitch.tv/solo_stack                       | solo_stack              |
| Facebook  | https://www.facebook.com/profile.php?id=61596358996939 | (profile, no handle)    |
| Discord   | open: needs a permanent invite from the owner          |                         |

YouTube channel ID: `UCv6ihOMjTq6zdJC7IbCdpKQ` (feed: `https://www.youtube.com/feeds/videos.xml?channel_id=UCv6ihOMjTq6zdJC7IbCdpKQ`). Not listed: Spotify (show has no cover and no episode yet), LinkedIn (deferred).

## Pages

All built; how each works is in [ARCHITECTURE.md](ARCHITECTURE.md).

- `/` Homepage as above.
- `/kontakt` Business contact: remote `form` function with valibot validation, Cloudflare Turnstile, delivery by email. Header art: the night owl messenger.
- `/blog` List of video posts, newest first, filterable by format (project progress, AI test, AI news, business).
- `/blog/[slug]` Video post: embedded video, summary, chapters, key takeaways, full transcript, links mentioned in the video.
- `/stats` The numbers of all social profiles, collected daily by a separate Worker.
- Custom 404 and 500 pages (see Easter eggs).
- Legal pages required in Germany (`/impressum`, `/datenschutz`). Content comes from the owner, not from a model.
- `sitemap.xml`, `robots.txt`, RSS feeds, `llms.txt`.

The subpages leave the homepage's moon behind: each has its own landmark of the same night in ink silhouette (blog: the reading hill, stats: the growth tree, contact: the owl), and they share the silhouette horizon footer.

## Ideas for later

**Blog**

- Chapters with timestamp links that seek the embedded player.
- "Mentioned in this video" link list extracted from the transcript and description.
- Series pages that group videos about the same project.
- An English translation per post (also generated with the latest GPT Sol).
- Page transitions with the View Transitions API, e.g. a video thumbnail morphing into the blog post header.

**Site**

- A `/uses` page with the owner's tools, maybe as a constellation map that reuses the 22:00 section.
- A "dev horoscope" for the tech constellations (pre generated with the latest GPT Sol, never at request time).
- Merch, Discord emojis, and thumbnail stickers from the mascot model sheet.

## Open decisions

- Whether the wordmark gets its own SVG logo instead of Geist Black.
- Where the star signs appear on the site beyond the constellation game, with which tools besides Svelte and how strictly official logos may be used.
- The hidden radio station Easter egg.
- A permanent Discord invite (the Discord station has no link until then).
- Whether an animation library (e.g. GSAP) may be added; the default is CSS plus small custom code.
