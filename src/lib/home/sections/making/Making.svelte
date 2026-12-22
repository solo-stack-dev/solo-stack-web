<!--
	@component
	What the channel is made of, in four large words. One ink line leaves the chosen word, becomes its drawing (./line.ts) and runs off
	the page. The words change on their own while nobody points at them; a pause button stops that for good.

	Reduced motion: no change on its own, drawings switch without the turn.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { InView, RafLoop, pageVisibility, reducedMotion } from '#lib/home/shared/motion.svelte.ts';
	import type { MakingStateId } from './paths.ts';
	import { BOX, drawLine, morph, toPathData, type Point } from './line.ts';

	const PILLARS: { shape: MakingStateId; word: () => string; text: () => string }[] = [
		{ shape: 'ai', word: m.home_making_pillar_ai, text: m.home_making_ai_text },
		{ shape: 'code', word: m.home_making_pillar_code, text: m.home_making_code_text },
		{ shape: 'phone', word: m.home_making_pillar_projects, text: m.home_making_projects_text },
		{ shape: 'chart', word: m.home_making_pillar_business, text: m.home_making_business_text }
	];

	/** Seconds a word stays before the next one. */
	const HOLD = 5;
	/** Seconds one drawing takes to become the next. */
	const TURN = 1.1;
	/** Start of the line where it cannot be measured (server, phones): from the left edge of the page. */
	const EDGE: Point = { x: -1100, y: 210 };

	let active = $state(0);
	let paused = $state(false);
	/** Pointer or keyboard focus on the list: the visitor is reading. */
	let held = $state(false);

	let words: HTMLElement;
	let drawing: SVGSVGElement;

	let line = drawLine(PILLARS[0]!.shape, EDGE);
	let from = line;
	let to = line;
	let path = $state(toPathData(line));

	/** Just right of the chosen word on wide screens, in the drawing's own units. */
	function startOf(index: number): Point {
		const word = words.querySelectorAll('.word')[index];
		const box = drawing.getBoundingClientRect();
		const rect = word?.getBoundingClientRect();
		if (!rect || !box.width || rect.right > box.left) return EDGE;
		const unit = (2 * BOX) / box.width;
		return { x: (rect.right + 18 - box.left) * unit - BOX, y: (rect.top + rect.height * 0.55 - box.top) * unit - BOX };
	}

	let time = 0;
	const turn = new RafLoop(
		(dt) => {
			time = Math.min(TURN, time + dt);
			line = morph(from, to, time / TURN);
			path = toPathData(line);
			if (time >= TURN) turn.paused = true;
		},
		{ paused: true }
	);

	function draw(index: number, instant = false) {
		from = line;
		to = drawLine(PILLARS[index]!.shape, startOf(index));
		if (instant || reducedMotion.current) {
			line = to;
			path = toPathData(line);
			turn.paused = true;
			return;
		}
		time = 0;
		turn.paused = false;
	}

	function choose(index: number) {
		if (index === active) return;
		active = index;
		draw(index);
	}

	// The line starts at the word, so it follows the layout (web font, resize, opening sentence).
	$effect(() => {
		const observer = new ResizeObserver(() => turn.paused && draw(active, true));
		observer.observe(words);
		observer.observe(drawing);
		return () => observer.disconnect();
	});

	const visible = new InView({ rootMargin: '-25% 0px' });
	const running = $derived(visible.current && pageVisibility.current && !paused && !held && !reducedMotion.current);

	$effect(() => {
		if (!running) return;
		const timer = setInterval(() => choose((active + 1) % PILLARS.length), HOLD * 1000);
		return () => clearInterval(timer);
	});
</script>

<section id="making" data-night-hour class="making home-frame" aria-labelledby="home-making-title" {@attach visible.attach}>
	<h2 id="home-making-title" class="sr-only">{m.home_making_title()}</h2>

	<div
		class="words"
		role="group"
		aria-label={m.home_making_pillars_label()}
		bind:this={words}
		onpointerenter={(event) => (held = event.pointerType === 'mouse')}
		onpointerleave={() => (held = false)}
		onfocusin={() => (held = true)}
		onfocusout={() => (held = false)}
	>
		{#each PILLARS as pillar, index (pillar.shape)}
			<div class={['pillar', index === active && 'is-active']}>
				<button type="button" aria-pressed={index === active} onclick={() => choose(index)} onpointerenter={(event) => event.pointerType === 'mouse' && choose(index)}>
					<span class="word">{pillar.word()}</span>
				</button>
				<div class="text"><p>{pillar.text()}</p></div>
			</div>
		{/each}
	</div>

	<svg
		bind:this={drawing}
		class="drawing"
		viewBox="{-BOX} {-BOX} {2 * BOX} {2 * BOX}"
		fill="none"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
		{@attach turn.attach}
	>
		<path class="glow" d={path} />
		<path class="halo" d={path} />
		<path class="ink" d={path} />
	</svg>

	<button type="button" class="pause" aria-label={paused ? m.home_making_play() : m.home_making_pause()} onclick={() => (paused = !paused)}>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			{#if paused}
				<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
			{:else}
				<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
			{/if}
		</svg>
	</button>
</section>

<style>
	.making {
		position: relative;
		display: grid;
		align-items: center;
		gap: 2rem;
		padding-block: var(--scene-air);
	}

	.words {
		position: relative;
		z-index: 1;
		display: grid;
	}

	.pillar button {
		display: block;
		width: 100%;
		padding-block: clamp(0.35rem, 0.7vw, 0.6rem);
		text-align: left;
		cursor: pointer;
	}

	/* The words are the picture: as large as the longest one allows */
	.word {
		display: inline-block;
		font-family: var(--font-display);
		font-size: clamp(2.6rem, min(12.2vw, 6.6vw + 1rem), 6.5rem);
		font-weight: 900;
		line-height: 1;
		letter-spacing: var(--tracking-wordmark);
		white-space: nowrap;
		color: color-mix(in oklab, var(--color-cream) 42%, var(--color-night));
		transition: color var(--dur-state) ease;
	}

	button:hover .word {
		color: color-mix(in oklab, var(--color-cream) 72%, var(--color-night));
	}

	.is-active .word,
	.is-active button:hover .word {
		color: var(--color-butter);
	}

	.pillar button:focus-visible {
		outline: 2px solid var(--color-butter);
		outline-offset: 4px;
		border-radius: 0.3em;
	}

	/* The sentence opens under its word */
	.text {
		display: grid;
		grid-template-rows: 0fr;
		opacity: 0;
		transition:
			grid-template-rows var(--dur-reveal) var(--ease-settle),
			opacity var(--dur-state) ease;
	}

	.text p {
		overflow: hidden;
		max-width: 30rem;
		font-size: clamp(1.0625rem, 1.35vw, 1.25rem);
		line-height: 1.5;
		text-wrap: pretty;
	}

	.is-active .text {
		grid-template-rows: 1fr;
		opacity: 1;
	}

	.is-active .text p {
		padding-block: 0.15rem 1rem;
	}

	/* The line runs past its box on both sides; the page clips it at the viewport */
	.drawing {
		width: 100%;
		height: auto;
		overflow: visible;
		pointer-events: none;
	}

	.ink {
		stroke: var(--color-butter);
		stroke-width: 5.5;
	}

	.halo {
		stroke: var(--color-butter);
		stroke-width: 18;
		opacity: 0.12;
	}

	.glow {
		stroke: var(--color-ochre);
		stroke-width: 54;
		opacity: 0.06;
	}

	.pause {
		position: absolute;
		right: calc(var(--page-gutter) - 0.5rem);
		bottom: calc(var(--scene-air) * 0.45);
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		color: var(--muted-foreground);
		cursor: pointer;
		transition: color var(--dur-hover);
	}

	.pause svg {
		width: 1.35rem;
	}

	.pause:hover {
		color: var(--color-butter);
	}

	.pause:focus-visible {
		outline: 2px solid var(--color-butter);
	}

	@media (prefers-reduced-motion: reduce) {
		.pause {
			display: none;
		}
	}

	@media (min-width: 64rem) {
		.making {
			grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
			gap: clamp(3rem, 7vw, 8rem);
		}

		/* room for the open sentence, so the column does not jump between one and two lines */
		.words {
			min-height: calc(4 * clamp(2.6rem, 6.6vw + 1rem, 6.5rem) + 11rem);
			align-content: center;
		}
	}

	@media (max-width: 63.99rem) {
		.drawing {
			max-width: 24rem;
			margin-inline: auto;
			order: -1;
		}
	}
</style>
