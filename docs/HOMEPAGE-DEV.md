# Homepage development guide

Read this before touching `src/lib/home/`. It describes the foundation every section builds on: who owns which folder, the contracts between sections and the page, the shared component APIs, message key rules, and asset conventions. The concept is in [PROJECT.md](PROJECT.md#homepage-eine-nacht-im-studio-decided) (the original build brief, `docs/HANDOFF-HOMEPAGE.md`, was removed on 2026-11-20 and is in git history); stack-wide conventions are in [ARCHITECTURE.md](ARCHITECTURE.md) and [AGENTS.md](../AGENTS.md).

> **Silhouette redesign 2026-12-22: one night, one light.** The page now speaks the language of the site pages: one unbroken sheet of ink paper, no painted plates, no seams between sections, one warm light per scene (moon, screen, glowing line, monitor, radio dial, game poster, sun) and everything in front of it an ink silhouette. Order: hero → cinema → making → night shift → radio → game → sunrise. The scroll driven sky (`--night`, `--dawn`), mists, dawn bank, feather masks and wipes are no longer used. No clock times anywhere (owner decision, 2026-11-20).

**Copy rule, again:** you never write visitor facing text. Every string a visitor can read or hear (headings, labels, `aria-label`, `alt`, button text, `<title>`, meta) is a Paraglide message whose value is `TODO(copy): <intent>`. Allowed literals: proper names (SOLO STACK, YouTube, GitHub, Svelte…), clock labels (`22:00`), and live data (video titles, commit messages, handles).

## 1. Map and ownership

```
src/routes/+page.svelte            composes <NightPage> + 7 sections (lead)
src/routes/+layout.ts              prerender = true for the whole site (lead)
src/lib/home/
  night.ts                         NIGHT_HOURS: section order and ids (lead)
  NightPage.svelte                 ink paper, stars, grain, nav (SiteNav night variant), phone menu (lead)
  shared/                          shared components and helpers (lead; see §6)
  data/                            socials.ts, youtube(.remote).ts, github(.remote).ts (lead)
  sections/
    hero/          Hero.svelte, MoonScene.svelte (Threlte): the word split by the moon, mascot on the letters, hills
    cinema/        Cinema.svelte: newest long video, its article, earlier articles
    making/        Making.svelte, line.ts: four words, one ink line that redraws itself
    night-shift/   NightShift.svelte, desk.ts: monitor with real commits, desk props as buttons, golden bonsai
    radio/         Radio.svelte, RadioBody.svelte (SVG), RadioSet.svelte, StationContent.svelte
    game/          Game.svelte, candidates.ts, shared/, moon-planet/, stack-to-moon/, constellations/
    sunrise/       Sunrise.svelte: footer of the homepage, the hero's hills mirrored in the morning
messages/de.json, messages/en.json  one contiguous key block per section (§7)
```

Rules:

- Touch only your folder and your message block. Anything else (shared components, `night.ts`, `NightPage.svelte`, `layout.css`, `package.json`) is the lead's. If you truly need a shared change, keep it minimal and additive (a new optional prop, a new helper), and list it under "shared changes" in your final report.
- Inside your folder, import siblings relatively (`./MoonScene.svelte`). Everything else via `#lib/...` with the file extension (`#lib/home/shared/motion.svelte.ts`).
- New dependencies: ask first. Threlte (`@threlte/core` 8, `@threlte/extras` 9) and `three` 0.186 are installed.
- Candidate agents never edit `game/shared/` or `candidates.ts`; the contract in §5 is fixed.

## 2. Section anatomy

Every section component renders one root element with:

| Requirement                                  | Why                                                                                                  |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `id="<section id>"` from `NIGHT_HOURS`       | Menu and rail anchors (`#hero`, `#making`, `#game`, `#night-shift`, `#radio`, `#cinema`, `#sunrise`) |
| `data-night-hour` (no value)                 | Marks a scene (error pages, QA screenshots and eggs look for it)                                     |
| `position: relative`                         | Headings and art are positioned inside it                                                            |
| a heading with `aria-labelledby` on the root | Landmark and outline. Hero owns the only `<h1>` (the wordmark); others use `<h2>`                    |
| transparent background                       | The ink paper shows through; never paint your own sky                                                |

No section pins or scrubs by scroll. Heights follow the content: `--scene-air` above and below, nothing overlaps a neighbor.

## 3. The night and the light

- **The paper.** `NightPage` draws one fixed sheet (the site pages' mottle tiles, stars, shooting stars) and carries the class `dark`, so sections use the dark theme tokens (`--muted-foreground`, …). It never changes while scrolling, so there is no boundary to hide.
- **One light per scene.** A scene has exactly one butter light source with a soft radial glow around it. Everything in front of the light is ink with a thin warm rim. If a new element glows too, one of the two is wrong.
- **Silhouettes** come from `docs/art/home/` (prompts in `PROMPTS-A.md`, `PROMPTS-B.md`), built by `node src/lib/home/shared/tools/build-silhouettes.mjs`.
- **The sunrise** is the only section with its own sky. It starts transparent, so the night above it has no edge.
- **Hero word.** The word is set twice: cream behind the moon's window, ink inside it. The round `.window` moves with the moon while `.still` moves back by the same amount, so the letters stand still and only the split travels. Keep the two transforms opposite. In portrait the word stacks and `--horizon` places the ground just under it.
- **Asset URLs in inline styles** need quotes (``style:--x={`url("${file}")`}``): small SVGs are inlined as data URIs, and an unquoted one drops the whole style attribute.

## 3b. System tokens (lead)

Defined in `src/routes/layout.css`. Use them instead of local values so every section lines up.

| Token                                                                          | Use                                                                                                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `--page-gutter`, `--home-max`                                                  | Left/right edge of all copy, chrome and controls; widest content column (use the `home-frame` utility)                   |
| `--scene-air`                                                                  | Plain night above and below a scene's content                                                                            |
| `--nav-pad-y`                                                                  | Vertical padding of the nav bar (the menu close button sits on it too)                                                   |
| `--color-butter/ochre/cream/moonlight/night/ink/dusk`                          | The only colors. Alpha via `color-mix(in oklab, var(--color-butter) 40%, transparent)`, never raw `rgb()`                |
| `--halo-ink`, `--halo-butter`                                                  | Text halo for cream on pigment / anthracite on paper                                                                     |
| `--glow-sm/md/lg`                                                              | Butter light (works as `text-shadow` and `box-shadow`)                                                                   |
| `--ink-underline`                                                              | The selection/link mark: a hand-drawn stroke as a mask on an `::after` (`mask: var(--ink-underline) center / 100% 100%`) |
| `--ease-settle`, `--dur-hover/state/reveal/entrance`                           | Motion (160 / 300 / 600 / 1100 ms)                                                                                       |
| utilities `home-frame`, `night-heading` (h2), `home-lead`, `label`, `label-sm` | Content column, the one headline (cream warming to butter), the quiet line under it, mono label scale (Geist Mono)       |

Interaction idioms, two only: the hand-drawn underline for every selection or navigation state (nav current page, making pillars, game tabs, links), and the solid butter disc/button for primary actions (play, follow). No pills or glass chips.

## 4. Data

Remote functions, prerendered at build time (no request at runtime; results are inlined into the HTML):

| Import                                                    | Returns                                                                                                                 | Fallback                               |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `getLatestVideo` from `#lib/home/data/youtube.remote.ts`  | `LatestVideo \| null`: `{ id, title, url, publishedAt, thumbnail }`: the newest video that is not a Short (channel RSS) | `null` → link to `YOUTUBE_CHANNEL_URL` |
| `getRecentCommits` from `#lib/home/data/github.remote.ts` | `Commit[]`: `{ hash (7), message (first line), repo, date, url }`, newest first, ≤ 12                                   | `[]` → empty state, never invented     |

Use them with top level `await` (Svelte experimental async):

```svelte
<script lang="ts">
	import { getRecentCommits } from '#lib/home/data/github.remote.ts';
	const commits = $derived(await getRecentCommits());
</script>
```

Socials: `SOCIALS` / `linkedSocials()` / `getSocial(id)` from `#lib/home/data/socials.ts` (`{ id, name, url, handle, icon }`, `icon` is the Simple Icons slug). Discord has `url: null` until the owner provides a permanent invite, so always render `linkedSocials()`.

## 5. Game contract

A candidate is a folder with `index.ts` exporting the `GameModule` shape from `game/shared/types.ts`:

```ts
// sections/game/stack-to-moon/index.ts
export { default } from './StackToMoon.svelte'; // Component<GameProps>
export const tuning: TuningDef[] = [{ key: 'gravity', min: 0.5, max: 6, step: 0.1, default: 2.4 }];
export const controls: GameButton[] = ['left', 'right', 'action']; // optional, on-screen touch buttons
```

```ts
interface GameProps {
	paused: boolean; // pause button, frame < 25 % on screen, or hidden tab: stop your loop
	tuning: Record<string, number>; // the defaults of your tuning defs
	input: GameInput; // keyboard + touch, already wired
	reducedMotion: boolean; // offer a calmer mode (less shake, no flashes)
	onScore?: (score: number) => void; // absolute score; the frame stores the local high score
	onGameOver?: (score: number) => void; // end of round; restart remounts your component
	onRestart?: () => void; // you started a new round yourself (tap/jump after game over): the frame clears its game-over state
}
```

- `GameInput`: `isDown(button)`, `consume(button)` (true once per press), `axisX`, `axisY`, `held` (reactive). Buttons: `left` (←, A), `right` (→, D), `up` (↑, W), `down` (↓, S), `action` (Space). Uses `KeyboardEvent.code`, so WASD works on QWERTZ.
- Restart by the game itself: if your game restarts without the frame (e.g. jump or tap after game over), call `onRestart?.()` at that moment. GameFrame then resets the shown score and drops the restart highlight. The frame's own restart (button, R) remounts you and needs no call.
- `GameFrame` owns: poster + play button, lazy load on click, focus on the game surface, pause (button, P, Escape, off screen, hidden tab), restart (button or R, remounts the game), score and high score in mono, touch buttons (coarse pointers). High scores: `localStorage` key `solostack:game:<id>:highscore`.
- Fill your canvas/scene to the parent box. The stage is 16:9 (4:5 below 40 rem); override with `--game-aspect` / `--game-aspect-mobile` on the frame if your game needs it (tell the lead).
- Drive your loop with `RafLoop` and set `loop.paused = paused` in an `$effect`. Keep a round between 30 and 90 seconds, instant restart, no network.
- Each candidate folder holds its own game; the placeholder stub they started from is gone.
- Message keys: `home_game_moon_*` (A), `home_game_stack_*` (B), `home_game_stars_*` (C). Each already has a `_title` key.
- The game section shows one large poster; the three games are plain text tabs (hand-drawn underline) beside it, above it on phones. `HOMEPAGE_DEFAULT_GAME` in `candidates.ts` picks the tab selected first (`moon-planet`). Only the selected tab's frame is mounted.

## 6. Shared components and helpers (`src/lib/home/shared/`)

### 6.1 `NightClock.svelte` (removed)

Removed 2026-11-20 together with every clock label.

### 6.2 `PaperGrain.svelte`

Repeating grain tile (decoded once). Default: the painted grain from `docs/art/shared/` as a two-tone cream/ink alpha tile (`assets/paper-grain.webp`, 10 kB lossless, 256 px), so it works with `normal` blending on night and on paper. NightPage already renders one fixed grain for the whole page. Props: `opacity` (0.07), `fixed` (true; `false` = absolute in a positioned parent), `texture` (`'painted'` default, `'generated'` = the old SVG `feTurbulence` noise), `src` (any other tile URL), `size` (native tile size), `blend` (`'normal'`), `class`.

### 6.3 `StarField.svelte`

One canvas, fills its positioned parent, deterministic per seed, twinkle at ≤ 20 fps, paused off screen and in hidden tabs, static under reduced motion. The canvas is sized in a ResizeObserver callback (no forced layout during hydration) and allocated only once it comes within a screen of the viewport, or at idle. The few bright stars (~3 %) are drawn with the painted star sprites once decoded. Props: `density` (1 ≈ one star per 7000 px²), `brightness` (1), `seed` (7), `twinkle` (true), `sprites` (true), `class`. The global sky already has one; add your own only for a denser local sky.

### 6.4 `ShootingStars.svelte`

Random streaks every `minDelay`…`maxDelay` ms (8000…20000), in the top `maxY` (0.6) of the parent, drawn with the painted streak sprite (`sprite={false}`: generated SVG streak); off under reduced motion and while `enabled` is false (no streaks, no events). Each streak dispatches a `window` event `SHOOTING_STAR_EVENT` (`'night:shooting-star'`, detail `{ x, y, angle, duration }`), e.g. for the hero mascot to look up:

```ts
import { SHOOTING_STAR_EVENT, type ShootingStarDetail } from '#lib/home/shared/ShootingStars.svelte';
$effect(() => on(window, SHOOTING_STAR_EVENT, (event) => lookAt((event as CustomEvent<ShootingStarDetail>).detail)));
```

### 6.5 Section transitions (removed)

Since 2026-12-22 every scene stands on the same paper, so nothing needs a transition. The painted plates, mists, dawn bank, feather masks and their tools were deleted (git history has them); their masters stay in `docs/art/`.

### 6.5b `materials.ts` (lead)

`materials.ts` exports the optimized shared materials: `PAPER_GRAIN`, `STAR_SPRITES`, `SHOOTING_STAR_SPRITE`. Regenerate the files after the masters change: `node src/lib/home/shared/tools/optimize-materials.mjs` (uses `sharp` from pnpm's store, no new dependency).

QA screenshots: `node src/lib/home/shared/tools/scroll-screens.mjs <dev url> docs/screens/integration --prefix desktop-1440 [--width 390 --height 844] [--reduced] [--sheet] [--seams]` (headless Chrome on a random free port, one WebP per half viewport, reports console errors; `--seams` centers every section boundary).

### 6.6 `LazyMount.svelte`

Mounts a heavy component from a dynamic import when its box comes within `rootMargin` (one viewport) of the screen. The import becomes its own chunk.

```svelte
<LazyMount load={() => import('./MoonScene.svelte')} props={{ onready }} when={webgl && !reducedMotion.current} idle class="moon-slot">
	{#snippet fallback()}<enhanced:img src={moonDisc} alt="" />{/snippet}
	{#snippet failed()}<enhanced:img src={moonDisc} alt="" />{/snippet}
</LazyMount>
```

Props: `load` (required), `props`, `rootMargin` (`'100% 0px'`), `when` (true; extra condition), `idle` (false; also wait for `requestIdleCallback`), `fallback`, `failed` (snippet, gets the error), `onloaded`, `class`. The wrapper is a `div`: give it the final size via `class` so nothing shifts when the component replaces the fallback.

### 6.7 `DeferredArt.svelte` and `deferred.svelte.ts`

Below-the-fold art waits for the hero moon (the LCP image), so it never shares a slow link with it (docs/perf/AUDIT-2026-11.md #7). `DeferredArt` keeps its children out of the DOM until its tier of the `belowFold` gate opens; without JS they render from a `<noscript>` (made `display: contents` under `@media (scripting: none)`, so the images sit in the parent as usual). Keep `loading="lazy"` on the images inside as the backstop, and only wrap images that do not size their box (absolutely positioned or filling a sized box), so nothing shifts.

```svelte
<DeferredArt><enhanced:img src={plate} alt="" loading="lazy" onload={belowFold.settle} /></DeferredArt>
<DeferredArt rest><enhanced:img src={poster} alt="" loading="lazy" /></DeferredArt>
```

- `belowFold.ready` (first tier) opens when the moon's bytes have arrived (resource timing; the hero marks the moon with `{@attach lcpImage}`), when it loaded or failed, on the first scroll, or at window `load`.
- `belowFold.rest` (`<DeferredArt rest>`: art further down, today the game posters) opens after `belowFold.settle`, on the first scroll, or 4 s after `ready`.

### 6.8 `motion.svelte.ts`

```ts
import { reducedMotion, pageVisibility, inView, InView, ScrollProgress, RafLoop } from '#lib/home/shared/motion.svelte.ts';
```

- `reducedMotion.current`: reactive `prefers-reduced-motion: reduce` (`false` during SSR).
- `pageVisibility.current`: reactive tab visibility.
- `inView(callback, { rootMargin, threshold, once })`: attachment, `callback(visible, entry)`. Usage: `<div {@attach inView((v) => (near = v))}>`.
- `new InView(options)`: reactive `.current`, attach with `{@attach seen.attach}`.
- `new ScrollProgress({ mode, cssVar })`: reactive `.current` 0…1, attach to the element. Modes: `through` (enter bottom → leave top), `enter` (top at viewport bottom → top at viewport top). `cssVar: '--progress'` also writes the value to the element, which is cheaper than reactive markup for per-frame styling. Only measures while near the viewport.
- `new RafLoop(tick, { fps, paused })`: `tick(dtSeconds, time)`; runs only while attached element is on screen, tab visible, and `!paused`. `.paused` (get/set), `.running` (reactive). dt is clamped to 0.1 s. With `fps`, it waits on a timer between ticks instead of requesting every display frame (an empty rAF still costs a main-thread frame and restyles every running CSS animation); ticks keep the same vsync cadence. A loop without `fps` requests every frame while it runs, so pause it once it has nothing to do (hero and night-shift parallax; Making sleeps between morphs and wakes on the frame its drawing would change).

```svelte
<script lang="ts">
	const loop = new RafLoop((dt) => step(dt), { fps: 30 });
	$effect(() => {
		loop.paused = reducedMotion.current;
		if (reducedMotion.current) drawStaticFrame();
	});
</script>

<canvas {@attach loop.attach}></canvas>
```

### 6.9 `audio.svelte.ts`

One shared `AudioContext`, created only on a user gesture.

```ts
import { audio } from '#lib/home/shared/audio.svelte.ts';

function onclick() {
	const context = audio.unlock(); // synchronously in the gesture handler; creates or resumes
	const source = context.createBufferSource();
	source.connect(audio.output!); // shared master gain
}
```

API: `audio.unlock(): AudioContext`, `audio.context`, `audio.output` (master `GainNode`), `audio.state` (reactive: `'idle'` before unlock, then the context state), `audio.volume` (reactive), `audio.setVolume(0…1)`, `audio.suspend()`, `audio.resume()`. Never autoplay; never create your own `AudioContext`.

## 7. Messages

- Files: `messages/de.json` (base locale) and `messages/en.json`. **Both files always get the same keys.** Values are `TODO(copy): <intent>` until the lead generates copy with the latest GPT Sol in Phase 3. The intent is a brief for the copywriter model: what the text is, where it appears, length, tone hints. No draft copy.
- Prefixes: `home_meta_*`, `home_nav_*` (lead), `home_hero_*`, `home_making_*`, `home_game_*` (shell), `home_game_moon_*`, `home_game_stack_*`, `home_game_stars_*` (candidates), `home_nightshift_*`, `home_radio_*`, `home_cinema_*`, `home_sunrise_*`, later `error_*`, `egg_*`.
- Naming: `<prefix>_<thing>[_<variant>]` in snake case, e.g. `home_radio_preset_label`, `home_cinema_play_label`. Parameters use Paraglide inputs: `"home_radio_station_label": "TODO(copy): … {name} …"` → `m.home_radio_station_label({ name })`.
- **Merge rule:** the files are ordered in one contiguous block per owner. Add your keys **inside your own block, right after its last existing key**, never at the end of the file and never inside another block. That keeps parallel branches from touching the same lines, so merges are conflict free.
- Use: `import { m } from '#lib/paraglide/messages.js';` then `{m.home_radio_title()}`. `src/lib/paraglide/` is generated (`pnpm check` or the Vite plugin recompiles); never edit it.

Phase 0 keys: `home_meta_title`, `home_meta_description`; `home_nav_skip`, `home_nav_menu_close`, `home_nav_menu_title`, `home_nav_rail_label`, `home_nav_section_{hero,making,game,nightshift,radio,cinema,sunrise}`; `home_making_title`; `home_game_{title,play,pause,resume,restart,score,highscore,loading,load_error,controls_label}`, `home_game_touch_{left,right,up,down,action}`; `home_game_moon_title`, `home_game_stack_title`, `home_game_stars_title`; `home_nightshift_{title,monitor_label,monitor_empty}`; `home_radio_{title,socials_label}`; `home_cinema_{title,watch_link,channel_link}`; `home_sunrise_{title,footer_label}`; `lab_games_{title,tabs_label,debug_title,debug_reset,touch_toggle}`.

## 8. Assets

- **Masters** (full-size PNGs from the art agents) go to `docs/art/<section>/` with `PROMPTS.md` and `README.md` (layer list, intended position, size, z order). Never into `static/`.
- **Optimized imports** live in `src/lib/home/sections/<section>/assets/`, consumed with `@sveltejs/enhanced-img` (`<enhanced:img src={layer} alt="" sizes="…" />` or `import layer from './assets/x.png?enhanced'`), which emits AVIF/WebP in responsive sizes. Downscale before copying if the master is far larger than the largest rendered size (2× of the max CSS width).
- Naming: `<section>-<layer>[-mobile][@frame].png`, e.g. `hero-moon-disc.png`, `nightshift-mascot-typing@2.png`. Mascot frames: one sprite sheet per animation.
- Budgets: hero above the fold ≤ ~250 kB AVIF (desktop); each section's initial images ≤ ~400 kB; `loading="lazy"` below the fold, and `DeferredArt` (§6.7) for art that Chrome's wide lazy margin would otherwise fetch alongside the moon; `fetchpriority="high"` only on the hero image; explicit sizes (no CLS).
- Decorative art: `alt=""`. Meaningful images get an `alt` message key.

## 9. Before you commit

`pnpm check`, `pnpm lint`, `pnpm format`, `pnpm build` green; `pnpm dev` without console errors at `/`; reduced motion checked (DevTools → Rendering → `prefers-reduced-motion`); heavy parts lazy (three only in a lazy chunk: the prerendered `index.html` must not modulepreload it). `docs/mockups/` is excluded from oxfmt and oxlint (design artifacts).

## 11. Easter eggs (`src/lib/home/eggs/`)

`NightPage` mounts `<Eggs />` once. `Eggs.svelte` is the only egg code in the initial bundle (a few window listeners and dice rolls); every effect is its own lazy chunk, loaded on its trigger, rendered as a fixed `pointer-events: none` overlay (z-index 2: over the content, under the paper grain and the nav), and unmounted when done. Escape removes running eggs. Copy keys: `egg_*`.

| Egg          | Trigger                                                                                                               | Folder         |
| ------------ | --------------------------------------------------------------------------------------------------------------------- | -------------- |
| ARISE        | Konami code (ignored while typing in inputs, textareas, contenteditable), `arise()` in the console, `night:egg-arise` | `arise/`       |
| Three stars  | 1 in 6 page views after 30–90 s without input while a night section is centered, or `night:egg-three-stars`           | `three-stars/` |
| Shiny mascot | 1 in 4096 sessions (12-bit draw, cached in `sessionStorage`), `?shiny=1` forces it, `?shiny=0` forces it off          | `shiny/`       |
| Console      | idle after load (production too): ASCII moon + message once per session, defines `window.arise()`                     | `console/`     |

Reduced motion: eggs that would move render a calm opacity-only variant (`fade.ts`, Web Animations, because the global guard in `layout.css` collapses CSS animations).

**Triggering from your section.** Import the event names from `#lib/home/eggs/events.ts` (tiny, no egg code):

```ts
import { THREE_STARS_EVENT } from '#lib/home/eggs/events.ts';
window.dispatchEvent(new CustomEvent(THREE_STARS_EVENT)); // e.g. a game milestone
```

**Shiny mascot.** While the visitor rolled shiny, `[data-night-page]` has `data-shiny`. Every element with class `mascot` then turns from ink to gold (a CSS filter: the mascots are silhouettes) and gets a tiny sparkle (`::after`, so the `.mascot` element must be positioned and must not use `::after` itself). A mascot with its own golden art opts out with `data-shiny-art`.

Test with `?shiny=1`.
