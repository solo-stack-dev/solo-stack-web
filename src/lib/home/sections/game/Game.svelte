<!--
	@component
	Three small games for the break: heading, the three titles as plain text tabs (the selected one marked with the page's hand-drawn
	underline) with the chosen game's line and local record, and the game beside them. Code loads on click (GameFrame). The posters are
	real frames of the games (tools/capture-posters.mjs plays them headlessly and crops the frame), not painted art: what you see is what
	you play. Only the selected tab's frame is mounted, so switching tabs stops the previous game.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import DeferredArt from '#lib/home/shared/DeferredArt.svelte';
	import PaperGrain from '#lib/home/shared/PaperGrain.svelte';
	import posterConstellations from './assets/frame-constellations.webp?w=1664;1280;960;640&enhanced';
	import posterMoonPlanet from './assets/frame-moon-planet.webp?w=1664;1280;960;640&enhanced';
	import posterStackToMoon from './assets/frame-stack-to-moon.webp?w=1664;1280;960;640&enhanced';
	import { CANDIDATE_IDS, GAME_CANDIDATES, HOMEPAGE_DEFAULT_GAME, type CandidateId } from './candidates.ts';
	import GameFrame from './shared/GameFrame.svelte';
	import { loadHighScore } from './shared/highscore.ts';

	/** Poster per game (a captured frame of the game, tools/capture-posters.mjs); `focus` is the subject's x (object-position) for the 4:5 phone crop. */
	const POSTERS: Record<CandidateId, { src: typeof posterMoonPlanet; focus: string }> = {
		'moon-planet': { src: posterMoonPlanet, focus: '100%' },
		'stack-to-moon': { src: posterStackToMoon, focus: '88%' },
		constellations: { src: posterConstellations, focus: '95%' }
	};

	/** What you do and how you play, under the frame. */
	const INFO: Record<CandidateId, () => string> = {
		'moon-planet': m.home_game_moon_info,
		'stack-to-moon': m.home_game_stack_info,
		constellations: m.home_game_stars_info
	};

	let selected = $state<CandidateId>(HOMEPAGE_DEFAULT_GAME);
	const candidate = $derived(GAME_CANDIDATES[selected]);

	/** The selected game's local record (shown once there is one); GameFrame reports new records while playing. */
	let record = $state(0);
	$effect(() => {
		record = loadHighScore(selected);
	});
	const pad = (value: number) => String(Math.floor(value)).padStart(6, '0');

	/** Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation). */
	function onTabKeydown(event: KeyboardEvent) {
		const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
		const edge = event.key === 'Home' ? 0 : event.key === 'End' ? CANDIDATE_IDS.length - 1 : -1;
		if (!step && edge < 0) return;
		event.preventDefault();
		const index = CANDIDATE_IDS.indexOf(selected);
		selected = CANDIDATE_IDS[edge >= 0 ? edge : (index + step + CANDIDATE_IDS.length) % CANDIDATE_IDS.length]!;
		document.getElementById(`game-tab-${selected}`)?.focus();
	}
</script>

<section id="game" data-night-hour class="game-section home-frame" aria-labelledby="home-game-title">
	<header class="head">
		<h2 id="home-game-title" class="night-heading">{m.home_game_title()}</h2>
		<p class="home-lead">{m.home_game_intro()}</p>
	</header>

	<div class="side">
		<!-- The current game is marked in butter with the hand-drawn underline. -->
		<div class="tabs" role="tablist" aria-label={m.home_game_tabs_label()}>
			{#each CANDIDATE_IDS as id (id)}
				<button
					type="button"
					role="tab"
					class="game-tab"
					id="game-tab-{id}"
					aria-controls="game-panel"
					aria-selected={selected === id}
					tabindex={selected === id ? 0 : -1}
					onclick={() => (selected = id)}
					onkeydown={onTabKeydown}
				>
					<span>{GAME_CANDIDATES[id].title()}</span>
				</button>
			{/each}
		</div>
		<div class="info">
			<p>{INFO[selected]()}</p>
			{#if record > 0}
				<p class="record">{m.home_game_highscore()} <b>{pad(record)}</b></p>
			{/if}
		</div>
	</div>

	<div role="tabpanel" id="game-panel" class="panel" aria-labelledby="game-tab-{selected}">
		{#key selected}
			<GameFrame gameId={selected} load={candidate.load} label={candidate.title()} title={candidate.title()} onrecord={(value) => (record = value)}>
				{#snippet poster()}
					<div class="poster" aria-hidden="true" style:--poster-focus={POSTERS[selected].focus}>
						<DeferredArt rest>
							<enhanced:img
								src={POSTERS[selected].src}
								alt=""
								class="poster-art"
								sizes="(min-width: 64rem) min(64vw, 58rem), (min-width: 40rem) 92vw, 200vw"
								loading="lazy"
								decoding="async"
							/>
						</DeferredArt>
						<PaperGrain fixed={false} opacity={0.06} />
					</div>
				{/snippet}
			</GameFrame>
		{/key}
	</div>
</section>

<style>
	.game-section {
		position: relative;
		display: grid;
		gap: clamp(2rem, 4vw, 3.5rem) clamp(2.5rem, 4.5vw, 5rem);
		padding-block: var(--scene-air);
	}

	.panel {
		position: relative;
		min-width: 0;
	}

	/* The game is the light of this scene */
	.panel::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -26% -22%;
		background: radial-gradient(closest-side, color-mix(in oklab, var(--color-ochre) 20%, transparent) 40%, transparent);
		pointer-events: none;
	}

	.tabs {
		display: grid;
		justify-items: start;
	}

	.game-tab {
		min-height: 2.75rem;
		padding-block: 0.4rem;
		text-align: left;
		font-size: clamp(1.25rem, 1.9vw, 1.6875rem);
		font-weight: 750;
		line-height: 1.15;
		letter-spacing: -0.03em;
		color: color-mix(in oklab, var(--color-cream) 62%, var(--color-night));
		cursor: pointer;
		transition: color var(--dur-hover);
	}

	.game-tab span {
		position: relative;
		display: inline-block;
	}

	/* the page's selection mark */
	.game-tab span::after {
		content: '';
		position: absolute;
		inset-inline: 0;
		bottom: -0.32em;
		height: 0.3em;
		background: var(--color-butter);
		mask: var(--ink-underline) center / 100% 100% no-repeat;
		scale: 0 1;
		transform-origin: left;
		transition: scale var(--dur-state) var(--ease-settle);
	}

	.game-tab:hover {
		color: var(--color-cream);
	}

	.game-tab[aria-selected='true'] {
		color: var(--color-butter);
	}

	.game-tab[aria-selected='true'] span::after,
	.game-tab:focus-visible span::after {
		scale: 1 1;
	}

	/* Keyboard focus in the page's idiom: the underline draws in and the label takes a soft light, no box */
	.game-tab:focus-visible {
		outline: none;
		color: var(--color-butter);
		filter: drop-shadow(0 0 0.45rem color-mix(in oklab, var(--color-butter) 55%, transparent));
	}

	.info {
		margin-top: 1.5rem;
		line-height: 1.55;
		text-wrap: pretty;
		color: var(--muted-foreground);
	}

	.record {
		margin-top: 0.9rem;
		font-variant-numeric: tabular-nums;
	}

	.record b {
		margin-left: 0.4em;
		font-weight: 650;
		color: var(--color-cream);
	}

	@media (min-width: 64rem) {
		.game-section {
			grid-template-columns: minmax(0, 19rem) minmax(0, 1fr);
			align-items: center;
		}

		.head {
			grid-column: 1 / -1;
		}
	}

	/* Poster, full 16:9 (its lower-left third is calm for the title and play button). Phones crop it to the 4:5 stage around the
	   subject. */
	.poster {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--color-ink);
	}

	.poster :global(.poster-art) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--poster-focus, 50%) 50%;
		user-select: none;
	}
</style>
