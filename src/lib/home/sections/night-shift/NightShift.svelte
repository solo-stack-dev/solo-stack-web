<!--
	@component
	The desk at night, straight on: the screen is the only light, everything in front of it is ink. The screen is real text (`git log`
	over the owner's latest public commits, ./terminal.svelte.ts), the things on the desk are buttons with a word of their own; the
	bonsai turns to gold.

	- Commits: live feed at build time. If it comes back empty, the baked log of this site's own recent commits (./fallback-log.ts); both
	  pass the same subject filter (./log-filter.ts). A thin live feed is topped up from the baked log, newest first, no duplicates.
	- Positions and sizes: ./desk.ts. Typing runs only on screen, with the tab visible and motion allowed.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getRecentCommits } from '#lib/home/data/github.remote.ts';
	import { GITHUB_COMMIT_LIMIT } from '#lib/home/data/github.ts';
	import LazyMount from '#lib/home/shared/LazyMount.svelte';
	import { InView, RafLoop, pageVisibility, reducedMotion } from '#lib/home/shared/motion.svelte.ts';
	import { DESK, type Place, type SpotId } from './desk.ts';
	import { FALLBACK_LOG } from './fallback-log.ts';
	import { isPublicSubject } from './log-filter.ts';
	import { Terminal } from './terminal.svelte.ts';
	import bonsai from './assets/desk-bonsai.webp?w=480;320;200&enhanced';
	import dumbbell from './assets/desk-dumbbell.webp?w=360;240;160&enhanced';
	import handheld from './assets/desk-handheld.webp?w=360;240;160&enhanced';
	import lamp from './assets/desk-lamp.webp?w=520;360;240&enhanced';
	import manga from './assets/desk-manga.webp?w=360;240;160&enhanced';
	import mascot from './assets/desk-mascot-back.webp?w=830;600;400&enhanced';
	import mug from './assets/desk-mug.webp?w=240;160;100&enhanced';

	const COMMITS_PER_PAGE = 7;

	const fetched = $derived((await getRecentCommits()).filter((commit) => isPublicSubject(commit.message)));
	const commits = $derived(
		fetched.length >= COMMITS_PER_PAGE
			? fetched
			: [...fetched, ...FALLBACK_LOG.filter((entry) => !fetched.some((commit) => commit.hash === entry.hash))]
					.toSorted((a, b) => Date.parse(b.date) - Date.parse(a.date))
					.slice(0, GITHUB_COMMIT_LIMIT)
	);
	const terminal = $derived(new Terminal(commits, m.home_nightshift_monitor_empty(), COMMITS_PER_PAGE));
	const shownLines = $derived(terminal.visible());
	/** Index of the line being typed. */
	const cursorLine = $derived(shownLines.findLastIndex((line) => line !== null));

	const SPOTS: { id: SpotId; src: typeof mug; label: () => string }[] = [
		{ id: 'handheld', src: handheld, label: m.home_nightshift_spot_handheld },
		{ id: 'coffee', src: mug, label: m.home_nightshift_spot_coffee },
		{ id: 'manga', src: manga, label: m.home_nightshift_spot_manga },
		{ id: 'bonsai', src: bonsai, label: m.home_nightshift_spot_bonsai },
		{ id: 'dumbbells', src: dumbbell, label: m.home_nightshift_spot_dumbbells }
	];

	const place = ({ wide, tall }: { wide: Place; tall: Place }) =>
		`--x: ${wide.x}%; --y: ${wide.y}; --w: ${wide.w}%; --tx: ${tall.x}%; --ty: ${tall.y}; --tw: ${tall.w}%; z-index: ${10 + wide.y}`;
	const sizes = ({ wide, tall }: { wide: Place; tall: Place }) => `(min-width: 48rem) min(${wide.w}vw, ${(wide.w * 0.84).toFixed(1)}rem), ${tall.w}vw`;

	// ── Typing ─────────────────────────────────────────────────────────────────────────────────────────────
	const typing = new RafLoop((dt) => terminal.tick(dt), { paused: true });
	let started = false;
	$effect(() => {
		if (reducedMotion.current) {
			typing.paused = true;
			terminal.finish();
			started = false;
			return;
		}
		if (!started) {
			terminal.reset();
			started = true;
		}
		typing.paused = false;
	});

	const seen = new InView({ rootMargin: '10% 0px' });
	const live = $derived(seen.current && pageVisibility.current);

	// ── The things on the desk: hover, focus, or a tap that stays; Escape closes ───────────────────────────
	let open = $state<SpotId | null>(null);
	let goldenEver = $state(false);

	function show(id: SpotId | null) {
		open = id;
		if (id === 'bonsai') goldenEver = true;
	}
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && show(null)} />

<section
	id="night-shift"
	data-night-hour
	class="night-shift"
	aria-labelledby="home-nightshift-title"
	data-live={live ? '' : undefined}
	{@attach typing.attach}
	{@attach seen.attach}
>
	<header class="home-frame">
		<h2 id="home-nightshift-title" class="night-heading">{m.home_nightshift_title()}</h2>
		<p class="home-lead">{m.home_nightshift_intro()}</p>
	</header>

	<div class="sr-only" role="region" aria-label={m.home_nightshift_monitor_label()}>
		{#if commits.length}
			<ol>
				{#each commits as commit (commit.hash + commit.repo)}
					<li>{commit.hash} {commit.message}</li>
				{/each}
			</ol>
		{:else}
			<p>{m.home_nightshift_monitor_empty()}</p>
		{/if}
	</div>

	<div class="room">
		<div class="desk" aria-hidden="true"></div>
		<div class="stage">
			<div class="monitor" role="img" aria-label={m.home_nightshift_scene_alt()}>
				<div class="screen font-mono" aria-hidden="true">
					{#each terminal.lines as line, index (index)}
						{@const text = shownLines[index]}
						<p class={['line', line.kind]}>
							{#if text !== null && text !== undefined}
								{#if line.kind === 'command'}<span class="prompt">$</span>{text}{:else if line.hash}<b>{text.slice(0, line.hash.length)}</b>{text.slice(
										line.hash.length
									)}{:else}{text}{/if}{#if index === cursorLine}<span class="cursor"></span>{/if}
							{/if}
						</p>
					{/each}
				</div>
			</div>
			<span class="stand" aria-hidden="true"></span>

			<div class="prop" aria-hidden="true" style={place(DESK.lamp)}>
				<enhanced:img src={lamp} alt="" sizes={sizes(DESK.lamp)} loading="lazy" decoding="async" />
			</div>

			<div class="spots" role="group" aria-label={m.home_nightshift_spots_label()}>
				{#each SPOTS as spot (spot.id)}
					<button
						type="button"
						class={['prop spot', open === spot.id && 'is-open']}
						data-spot={spot.id}
						style={place(DESK[spot.id])}
						onpointerenter={(event) => event.pointerType === 'mouse' && show(spot.id)}
						onpointerleave={(event) => event.pointerType === 'mouse' && show(null)}
						onfocus={() => show(spot.id)}
						onblur={() => show(null)}
						onclick={() => show(spot.id)}
					>
						<enhanced:img src={spot.src} alt="" sizes={sizes(DESK[spot.id])} loading="lazy" decoding="async" />
						<span class="tip">{spot.label()}</span>
						{#if spot.id === 'coffee'}
							<svg class="steam" viewBox="0 0 60 120" aria-hidden="true">
								<path d="M24 120 C 12 98, 38 86, 25 62 S 14 28, 28 4" />
								<path d="M38 120 C 50 100, 26 84, 39 58 S 50 26, 36 8" />
							</svg>
						{/if}
					</button>
				{/each}
			</div>

			{#if goldenEver && !reducedMotion.current}
				<div class="prop motes" style={place(DESK.bonsai)}>
					<LazyMount
						load={() => import('./GoldenParticles.svelte')}
						props={{ active: open === 'bonsai', origin: { x: 45, y: 62 } }}
						class="motes-slot"
						rootMargin="0px"
					/>
				</div>
			{/if}

			<div class="mascot" aria-hidden="true">
				<enhanced:img src={mascot} alt="" sizes="(min-width: 48rem) min(21vw, 18rem), 44vw" loading="lazy" decoding="async" />
			</div>
		</div>
	</div>
</section>

<style>
	.night-shift {
		position: relative;
		padding-block: var(--scene-air) calc(var(--scene-air) * 0.4);
	}

	/*
	 * The room is as wide as the page (desk edge, light on the wall); the stage is the content column. Everything is measured in the
	 * stage's own width: `--desk-h` is the visible depth of the desk.
	 */
	.room {
		position: relative;
		margin-top: clamp(2rem, 4vw, 3.5rem);
		overflow-x: clip;
	}

	.stage {
		--desk-h: 9cqw;
		position: relative;
		width: min(100% - 2 * var(--page-gutter), var(--home-max));
		margin-inline: auto;
		container-type: inline-size;
	}

	.stage::before {
		content: '';
		display: block;
		aspect-ratio: 100 / 53;
	}

	/* Desk: a dark plane whose back edge catches the screen's light and that ends in the paper */
	.desk {
		--desk: calc(min(100vw - 2 * var(--page-gutter), var(--home-max)) * 0.09);
		position: absolute;
		inset: auto 0 0;
		height: var(--desk);
		background:
			radial-gradient(42% 100% at 50% 0, color-mix(in oklab, var(--color-ochre) 34%, transparent), transparent),
			linear-gradient(to bottom, var(--color-ink), color-mix(in oklab, var(--color-ink) 70%, transparent) 60%, transparent);
	}

	.desk::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 2px;
		background: linear-gradient(
			90deg,
			transparent 4%,
			color-mix(in oklab, var(--color-ochre) 45%, transparent) 24%,
			var(--color-moonlight) 50%,
			color-mix(in oklab, var(--color-ochre) 45%, transparent) 76%,
			transparent 96%
		);
	}

	/* Screen ----------------------------------------------------------------------------------------------- */

	.monitor {
		position: absolute;
		left: 21.5%;
		top: 0;
		width: 56%;
		bottom: 16cqw;
		border-radius: 1cqw;
		background: var(--color-ink);
		padding: 0.55cqw;
	}

	/* its light on the wall */
	.monitor::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -52% -46%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-butter) 34%, transparent) 34%,
			color-mix(in oklab, var(--color-ochre) 17%, transparent) 58%,
			transparent
		);
		pointer-events: none;
	}

	.screen {
		height: 100%;
		padding: 2.4cqw 2.8cqw;
		border-radius: 0.6cqw;
		overflow: hidden;
		background: radial-gradient(120% 130% at 38% 20%, #ffe9ae, var(--color-butter) 46%, var(--color-ochre) 120%);
		color: #1c1810;
		font-size: 1.62cqw;
		font-weight: 500;
		line-height: 1.86;
		letter-spacing: -0.01em;
	}

	.line {
		min-height: 1.86em;
		white-space: nowrap;
	}

	.line b {
		font-weight: 500;
		color: #7a4a0b;
	}

	.prompt {
		margin-right: 0.6em;
		color: #7a4a0b;
	}

	.cursor {
		display: inline-block;
		width: 0.62em;
		height: 1.15em;
		margin-left: 0.12em;
		vertical-align: -0.2em;
		background: currentColor;
	}

	.stand {
		position: absolute;
		left: 45%;
		bottom: 8.4cqw;
		width: 9%;
		height: 8cqw;
		background: var(--color-ink);
	}

	/* Mascot ----------------------------------------------------------------------------------------------- */

	/* Sits at the desk, right of the lines it types; its cut edge ends in the dark below the desk */
	.mascot {
		position: absolute;
		z-index: 200;
		left: 57%;
		bottom: -1px;
		width: 19.5%;
		pointer-events: none;
		mask: linear-gradient(#000 76%, transparent 99%);
	}

	.mascot :global(img),
	.prop :global(img) {
		display: block;
		width: 100%;
		height: auto;
	}

	/* Things ------------------------------------------------------------------------------------------------ */

	.prop {
		position: absolute;
		left: var(--x);
		bottom: calc(var(--desk-h) * (1 - var(--y) / 100));
		width: var(--w);
	}

	.spot {
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	/* At least a thumb wide, however small the thing is */
	.spot::before {
		content: '';
		position: absolute;
		inset: 50% 0 auto;
		height: max(100%, 2.75rem);
		translate: 0 -50%;
	}

	.spot :global(img) {
		transition:
			filter var(--dur-state) ease,
			translate var(--dur-state) var(--ease-settle);
	}

	.spot.is-open :global(img) {
		filter: brightness(1.5) drop-shadow(0 0 0.5rem color-mix(in oklab, var(--color-butter) 70%, transparent));
		translate: 0 -3%;
	}

	/* The bonsai turns to gold */
	.spot[data-spot='bonsai'].is-open :global(img) {
		filter: brightness(0) invert(0.74) sepia(1) saturate(4.2) hue-rotate(-6deg) drop-shadow(0 0 0.9rem color-mix(in oklab, var(--color-butter) 65%, transparent));
	}

	.spot:focus-visible {
		outline: 2px solid var(--color-butter);
		outline-offset: 4px;
		border-radius: 0.5rem;
	}

	.tip {
		position: absolute;
		z-index: 2;
		left: 50%;
		bottom: calc(100% + 0.9rem);
		width: max-content;
		max-width: 13rem;
		padding: 0.45rem 0.85rem;
		border-radius: 999px;
		background: var(--color-cream);
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 600;
		line-height: 1.3;
		opacity: 0;
		translate: -50% 0.4rem;
		pointer-events: none;
		transition:
			opacity var(--dur-hover) ease,
			translate var(--dur-state) var(--ease-settle);
	}

	.is-open .tip {
		opacity: 1;
		translate: -50% 0;
	}

	.spot[data-spot='bonsai'] .tip {
		left: auto;
		right: 0;
		translate: 0 0.4rem;
	}

	.spot[data-spot='bonsai'].is-open .tip {
		translate: 0 0;
	}

	.spot[data-spot='coffee'] .tip {
		left: 0;
		translate: 0 0.4rem;
		bottom: calc(100% + 2.6rem);
	}

	.spot[data-spot='coffee'].is-open .tip {
		translate: 0 0;
	}

	.steam {
		position: absolute;
		left: 28%;
		bottom: 96%;
		width: 60%;
		fill: none;
		stroke: color-mix(in oklab, var(--color-moonlight) 55%, transparent);
		stroke-width: 3.5;
		stroke-linecap: round;
		mask: linear-gradient(transparent, #000 45%, #000 80%, transparent);
	}

	/* on the bonsai, a little larger: the motes rise above its crown */
	.motes {
		aspect-ratio: 0.62;
		scale: 1.3 1;
		pointer-events: none;
	}

	.motes :global(.motes-slot) {
		width: 100%;
		height: 100%;
	}

	@media (prefers-reduced-motion: no-preference) {
		.cursor {
			animation: blink 1.1s steps(1) infinite;
		}

		.steam path {
			stroke-dasharray: 46 26;
			animation: steam 5s linear infinite;
		}

		.steam path:last-child {
			animation-duration: 6.4s;
		}

		.night-shift:not([data-live]) :is(.cursor, .steam path) {
			animation-play-state: paused;
		}
	}

	@keyframes blink {
		50% {
			opacity: 0;
		}
	}

	@keyframes steam {
		to {
			stroke-dashoffset: -72;
		}
	}

	/* Phones: the screen across the column, the desk below it with the mascot in the middle */
	@media (max-width: 47.99rem) {
		.stage {
			--desk-h: 26cqw;
		}

		.stage::before {
			aspect-ratio: 100 / 138;
		}

		.desk {
			--desk: calc((100vw - 2 * var(--page-gutter)) * 0.26);
		}

		.monitor {
			left: -2%;
			width: 104%;
			bottom: 62cqw;
			border-radius: 2.4cqw;
			padding: 1.4cqw;
		}

		.screen {
			padding: 4.4cqw;
			border-radius: 1.4cqw;
			font-size: max(3.35cqw, 0.6875rem);
			line-height: 1.95;
		}

		.stand {
			left: 41%;
			width: 18%;
			bottom: 25cqw;
			height: 40cqw;
		}

		.mascot {
			left: 27%;
			width: 46%;
		}

		.prop {
			left: var(--tx);
			width: var(--tw);
			bottom: calc(var(--desk-h) * (1 - var(--ty) / 100));
		}
	}
</style>
