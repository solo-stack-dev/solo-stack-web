<!--
	@component
	Moonrise. The wordmark stands across the whole valley and the moon rises behind STACK: outside the moon the letters are cream
	paper, inside it they are ink, so the word turns from light to dark as the moon comes up. The mascot sits on the word with the
	laptop: solo, on the stack.

	How the split works: the word is set twice on the same spot. The ink copy lives in a round window that is exactly the moon's
	circle; the window moves with the moon and its content moves back by the same amount (two transforms, compositor only), so the
	letters stay still while the light passes through them. Same for the pointer parallax.

	Nothing here moves with scroll (the owner found scroll-coupled layers laggy). Reduced motion: the moon is up.
-->
<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages.js';
	import { linkedSocials, YOUTUBE_CHANNEL_URL } from '#lib/home/data/socials.ts';
	import type { SectionId } from '#lib/home/night.ts';
	import BrandIcon from '#lib/home/sections/radio/BrandIcon.svelte';
	import LazyMount from '#lib/home/shared/LazyMount.svelte';
	import { SHOOTING_STAR_EVENT } from '#lib/home/shared/ShootingStars.svelte';
	import { lcpImage } from '#lib/home/shared/deferred.svelte.ts';
	import { InView, RafLoop, pageVisibility, reducedMotion } from '#lib/home/shared/motion.svelte.ts';
	import { MOON_ART } from './art.ts';
	import moonDisc from './assets/hero-moon-disc.webp?w=1520;1200;900;640;420&quality=44&enhanced';
	import mascot from './assets/hero-mascot-stack.webp?w=640;480;320;200&quality=70&enhanced';
	import ridgeNear from './assets/hero-ridge-near.webp?w=2172;1600;1080&quality=60&enhanced';
	import ridgeFar from './assets/hero-ridge-far.webp?w=2172;1600;1080&quality=55&enhanced';

	const profiles = linkedSocials().filter(({ id }) => ['github', 'instagram', 'tiktok', 'x'].includes(id));

	const scenes: { id: SectionId; label: () => string }[] = [
		{ id: 'cinema', label: m.home_hero_cinema },
		{ id: 'making', label: m.home_hero_making },
		{ id: 'night-shift', label: m.home_hero_nightshift },
		{ id: 'radio', label: m.home_hero_radio },
		{ id: 'game', label: m.home_hero_game }
	];

	/** The painted disc (with its halo) relative to the moon's circle, in % of the circle's box. */
	const discBox = {
		left: ((MOON_ART.crop.left - MOON_ART.cx) / MOON_ART.r + 1) * 50,
		top: ((MOON_ART.crop.top - MOON_ART.cy) / MOON_ART.r + 1) * 50,
		size: (MOON_ART.crop.size / MOON_ART.r) * 50
	};
	const pct = (value: number) => `${value.toFixed(3)}%`;

	// --- 3D moon (lazy) -----------------------------------------------------------------------------------------

	const narrow = new MediaQuery('(max-width: 47.99rem), (max-aspect-ratio: 1/1)', false);
	let capable = $state(false);
	let threeFailed = $state(false);
	let threeReady = $state(false);

	$effect(() => {
		// Phones and reduced motion never use 3D: skip the WebGL probe (re-runs if either changes).
		if (narrow.current || reducedMotion.current) return;
		const nav = navigator as Navigator & { deviceMemory?: number };
		const lowEnd = (nav.hardwareConcurrency ?? 8) < 4 || (nav.deviceMemory ?? 8) < 4;
		let webgl = false;
		try {
			// Hardware WebGL only. Software renderers (no GPU, blocklisted driver, VM, Lighthouse/PageSpeed) draw the moon on the
			// CPU at 30 fps and keep the main thread blocked for seconds; those visitors keep the painted moon. The caveat flag catches
			// most of them, the renderer name the rest (SwiftShader enabled explicitly reports no caveat).
			const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
			const info = context?.getExtension('WEBGL_debug_renderer_info');
			const renderer = info ? String(context?.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
			webgl = !!context && !/swiftshader|llvmpipe|lavapipe|softpipe|basic render|software/i.test(renderer);
			context?.getExtension('WEBGL_lose_context')?.loseContext();
		} catch {
			webgl = false;
		}
		capable = webgl && !lowEnd;
	});

	const use3D = $derived(capable && !threeFailed && !narrow.current && !reducedMotion.current);

	$effect(() => {
		if (!use3D) threeReady = false;
	});

	// --- Parallax (pointer only) --------------------------------------------------------------------------------

	let hero: HTMLElement;
	const visible = new InView();
	const live = $derived(visible.current && pageVisibility.current && !reducedMotion.current);
	const target = { x: 0, y: 0 };
	const current = { x: 0, y: 0 };

	// Idle once settled (always, on touch screens): a running loop requests a frame on every vsync, which keeps the main thread busy.
	// The next pointermove wakes it.
	const parallax = new RafLoop(() => {
		if (Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001) {
			parallax.paused = true;
			return;
		}
		current.x += (target.x - current.x) * 0.06;
		current.y += (target.y - current.y) * 0.06;
		hero.style.setProperty('--px', current.x.toFixed(3));
		hero.style.setProperty('--py', current.y.toFixed(3));
	});

	$effect(() => {
		parallax.paused = !live;
		if (reducedMotion.current) {
			for (const name of ['--px', '--py']) hero.style.removeProperty(name);
			return;
		}
		if (!live || !matchMedia('(pointer: fine)').matches) return;
		return on(
			window,
			'pointermove',
			(event) => {
				target.x = (event.clientX / window.innerWidth) * 2 - 1;
				target.y = (event.clientY / window.innerHeight) * 2 - 1;
				parallax.paused = false;
			},
			{ passive: true }
		);
	});

	// --- Mascot: leans back when a shooting star passes ---------------------------------------------------------

	let looking = $state(false);

	$effect(() => {
		let timer: ReturnType<typeof setTimeout>;
		const off = on(window, SHOOTING_STAR_EVENT, () => {
			if (!live) return;
			looking = true;
			clearTimeout(timer);
			timer = setTimeout(() => (looking = false), 1900);
		});
		return () => {
			off();
			clearTimeout(timer);
		};
	});
</script>

{#snippet word()}<span>SOLO</span> <span>STACK</span>{/snippet}

<section
	bind:this={hero}
	id="hero"
	data-night-hour
	class="hero"
	aria-labelledby="home-hero-title"
	data-live={live ? '' : undefined}
	style:--disc-left={pct(discBox.left)}
	style:--disc-top={pct(discBox.top)}
	style:--disc-size={pct(discBox.size)}
	{@attach visible.attach}
	{@attach parallax.attach}
>
	<div class="moon-box" aria-hidden="true">
		<div class="rising">
			<div class={['moon', threeReady && 'is-3d']} {@attach lcpImage}>
				<enhanced:img class="moon-img" src={moonDisc} alt="" sizes="(max-aspect-ratio: 1/1) min(108vw, 60vh), min(50vw, 78vh)" fetchpriority="high" />
				{#if use3D}
					<LazyMount load={() => import('./MoonScene.svelte')} props={{ onready: () => (threeReady = true), onlost: () => (threeFailed = true) }} idle class="moon-3d" />
				{/if}
			</div>
		</div>
	</div>

	<div class="far" aria-hidden="true">
		<enhanced:img src={ridgeFar} alt="" sizes="max(100vw, 150vh)" fetchpriority="low" />
	</div>

	<h1 id="home-hero-title" class="word">{@render word()}</h1>
	<div class="moon-box" aria-hidden="true">
		<div class="rising window">
			<div class="still"><div class="word is-ink">{@render word()}</div></div>
		</div>
	</div>

	<div class={['mascot', { looking }]} aria-hidden="true">
		<span class="laptop-glow"></span>
		<enhanced:img class="mascot-art" src={mascot} alt="" sizes="(max-aspect-ratio: 1/1) 36vw, 17vw" />
	</div>

	<div class="near" aria-hidden="true">
		<enhanced:img src={ridgeNear} alt="" sizes="max(100vw, 150vh)" fetchpriority="low" />
	</div>

	<div class="intro">
		<p class="lead">{m.home_hero_intro()}</p>
		<div class="actions">
			<a class="channel" href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener">
				<BrandIcon id="youtube" />
				{m.home_cinema_channel_link()}
				<ArrowUpRight size={18} strokeWidth={2.25} aria-hidden="true" />
				<span class="sr-only">({m.home_cinema_new_tab()})</span>
			</a>
			<ul class="profiles" aria-label={m.home_radio_socials_label()}>
				{#each profiles as profile (profile.id)}
					<li>
						<a href={profile.url} target="_blank" rel="noopener" aria-label={m.home_sunrise_social_link({ name: profile.name })} title={profile.name}>
							<BrandIcon id={profile.id} />
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<nav class="scenes" aria-label={m.home_hero_sections()}>
		<ul>
			{#each scenes as scene (scene.id)}
				<li><a href="#{scene.id}">{scene.label()}</a></li>
			{/each}
		</ul>
	</nav>
</section>

<style>
	/*
	 * One composition, measured in the wordmark's own size. `--word-w`: width of the set word in em (Geist 900, wordmark
	 * tracking); `--cap`: its cap height. `--moon-at`: the moon's centre on the word, in em from its left edge.
	 */
	.hero {
		position: relative;
		height: 100svh;
		min-height: 38rem;
		max-height: 80rem;
		container-type: size;
		overflow: clip;
		--word-w: 5.954;
		--cap: 0.71em;
		--type: min((100cqw - 2 * var(--page-gutter)) / var(--word-w), 32cqh);
		--word-x: calc(50cqw - var(--type) * var(--word-w) / 2);
		--word-y: 50cqh;
		--d: min(52cqw, 76cqh);
		--moon-at: 4.32;
		--moon-x: calc(var(--word-x) + var(--type) * var(--moon-at));
		--moon-y: 47cqh;
		/* how far below its place the moon starts */
		--rise: 46cqh;
		--ink: #121314;
	}

	/* Moon ----------------------------------------------------------------------------------------------------- */

	.moon-box {
		position: absolute;
		left: calc(var(--moon-x) - var(--d) / 2);
		top: calc(var(--moon-y) - var(--d) / 2);
		width: var(--d);
		height: var(--d);
		translate: calc(var(--px, 0) * 12px) calc(var(--py, 0) * 9px);
		pointer-events: none;
	}

	.rising {
		position: absolute;
		inset: 0;
	}

	/* The light around the moon, wide and soft on the ink paper */
	.moon::before {
		content: '';
		position: absolute;
		inset: -46%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-butter) 48%, transparent) 48%,
			color-mix(in oklab, var(--color-ochre) 24%, transparent) 57%,
			color-mix(in oklab, var(--color-ochre) 7%, transparent) 77%,
			transparent
		);
	}

	/* Flat butter disc until the painted image has loaded */
	.moon::after {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0;
		border-radius: 50%;
		background: radial-gradient(closest-side, var(--color-butter) 85%, var(--color-ochre));
	}

	.moon {
		position: absolute;
		inset: 0;
		isolation: isolate;
	}

	/* The painted disc includes its halo: the image box is larger than the moon circle (geometry from art.ts) */
	.moon :global(.moon-img) {
		position: absolute;
		left: var(--disc-left);
		top: var(--disc-top);
		width: var(--disc-size);
		height: var(--disc-size);
		max-width: none;
		transition: opacity var(--dur-reveal) ease;
	}

	.moon :global(.moon-3d) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	/* The painted image stays in the DOM (LCP element, instant fallback); it only fades out under the 3D moon */
	.is-3d :global(.moon-img) {
		opacity: 0;
	}

	/* Word ----------------------------------------------------------------------------------------------------- */

	.word {
		position: absolute;
		left: var(--word-x);
		top: var(--word-y);
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--type);
		font-weight: 900;
		line-height: 0.71;
		letter-spacing: var(--tracking-wordmark);
		white-space: nowrap;
		text-box: trim-both cap alphabetic;
		/* trims the S's side bearing: the letter starts on the line of the copy below */
		text-indent: -0.045em;
		color: var(--color-cream);
	}

	.window {
		border-radius: 50%;
		overflow: clip;
	}

	/* Undoes the window's movement, so the ink copy stands exactly on the cream one */
	.still {
		position: absolute;
		inset: 0;
		translate: calc(var(--px, 0) * -12px) calc(var(--py, 0) * -9px);
	}

	.word.is-ink {
		left: calc(var(--word-x) - var(--moon-x) + var(--d) / 2);
		top: calc(var(--word-y) - var(--moon-y) + var(--d) / 2);
		color: var(--ink);
	}

	/* Mascot --------------------------------------------------------------------------------------------------- */

	/* Sits on the letters: the bottom of the art is its seat */
	.mascot {
		position: absolute;
		left: calc(var(--word-x) + var(--type) * 4.3);
		top: calc(var(--word-y) + var(--type) * 0.008);
		width: calc(var(--type) * 1.2);
		/* seat at 58.3 % of the art's width */
		translate: -58.3% -100%;
		transform-origin: 58.3% 100%;
		transition: rotate 900ms cubic-bezier(0.3, 0.7, 0.3, 1);
		pointer-events: none;
	}

	.looking {
		rotate: 3deg;
	}

	.mascot :global(img) {
		position: relative;
		display: block;
		width: 100%;
		height: auto;
	}

	.laptop-glow {
		position: absolute;
		left: 38%;
		top: 57%;
		width: 58%;
		aspect-ratio: 1;
		translate: -50% -50%;
		background: radial-gradient(closest-side, var(--color-moonlight), color-mix(in oklab, var(--color-moonlight) 40%, transparent) 45%, transparent);
		opacity: 0.8;
	}

	/* Land ----------------------------------------------------------------------------------------------------- */

	.far,
	.near {
		position: absolute;
		left: 50%;
		bottom: 0;
		width: max(100cqw + 4rem, 150cqh);
		aspect-ratio: 3;
		pointer-events: none;
	}

	/* Far hills: the same ink, thinned by the air between */
	.far {
		bottom: 1.5cqh;
		translate: calc(-50% + var(--px, 0) * 5px) 0;
		mask: linear-gradient(#000 78%, transparent);
	}

	/* The near ridge carries the copy; its ink dissolves into the paper, so the hero has no bottom edge */
	.near {
		translate: calc(-50% + var(--px, 0) * -8px) 0;
		mask: linear-gradient(#000 72%, transparent 99%);
	}

	.far :global(img),
	.near :global(img) {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Copy ----------------------------------------------------------------------------------------------------- */

	.intro {
		position: absolute;
		left: var(--word-x);
		top: calc(var(--word-y) + var(--type) * 0.71 + clamp(1.5rem, 4.6cqh, 3.5rem));
		width: min(32rem, 44cqw);
	}

	.lead {
		font-size: clamp(1.0625rem, min(1.5cqw, 2.5cqh), 1.4375rem);
		font-weight: 450;
		line-height: 1.42;
		text-wrap: pretty;
	}

	.actions,
	.profiles,
	.channel,
	.scenes ul {
		display: flex;
		align-items: center;
	}

	.actions {
		margin-top: clamp(1.1rem, 3cqh, 2rem);
		gap: clamp(0.75rem, 1.6cqw, 1.75rem);
	}

	.channel {
		gap: 0.7rem;
		min-height: 3.25rem;
		padding-inline: 1.3rem;
		border-radius: 999px;
		background: var(--color-butter);
		color: var(--color-ink);
		font-weight: 700;
		letter-spacing: -0.015em;
		white-space: nowrap;
		transition: background-color var(--dur-hover);
	}

	.channel :global(svg:first-child) {
		width: 1.45rem;
		height: 1.45rem;
	}

	.channel:hover {
		background: var(--color-cream);
	}

	.profiles a {
		display: grid;
		width: 2.75rem;
		height: 2.75rem;
		place-items: center;
		transition: color var(--dur-hover);
	}

	.profiles :global(svg) {
		width: 1.2rem;
		height: 1.2rem;
	}

	.profiles a:hover {
		color: var(--color-butter);
	}

	/* The night's programme, in plain words */
	.scenes {
		position: absolute;
		right: calc(var(--word-x) - 0.6rem);
		bottom: clamp(1rem, 4cqh, 2.5rem);
	}

	.scenes ul {
		gap: clamp(0.1rem, 0.7cqw, 0.75rem);
	}

	.scenes a {
		position: relative;
		display: grid;
		place-items: center;
		min-height: 2.75rem;
		padding-inline: 0.6rem;
		font-size: 0.9375rem;
		font-weight: 550;
		color: color-mix(in oklab, var(--color-cream) 80%, transparent);
		transition: color var(--dur-hover);
	}

	.scenes a:hover,
	.scenes a:focus-visible {
		color: var(--color-butter);
	}

	.hero a:focus-visible {
		outline: 2px solid var(--color-cream);
		outline-offset: 4px;
	}

	/* Tablets in landscape and small windows: the index moves under nothing, the copy keeps its column */
	@media (max-width: 60rem) and (min-aspect-ratio: 1/1) {
		.profiles li:nth-child(n + 3) {
			display: none;
		}
	}

	/* Portrait: the word stacks (SOLO on STACK), the mascot sits on SOLO, the moon stands behind both */
	@media (max-aspect-ratio: 1/1), (max-width: 35rem) {
		.hero {
			min-height: 41rem;
			--word-w: 3.02;
			--type: min((100cqw - 2 * var(--page-gutter)) / var(--word-w), 17cqh);
			--word-y: 28cqh;
			--d: min(112cqw, 50cqh);
			--moon-at: 1.9;
			--moon-y: 33cqh;
			--rise: 34cqh;
			--land: max(200cqw, 100cqh);
			/* where the ground starts: just under STACK, so the letters keep the moon behind them */
			--horizon: calc(var(--word-y) + var(--type) * 1.76);
		}

		.word {
			line-height: 0.82;
			text-box: normal;
			margin-top: -0.055em;
		}

		.word > span {
			display: block;
		}

		.mascot {
			left: calc(var(--word-x) + var(--type) * 1.75);
			width: calc(var(--type) * 1.1);
		}

		/* The moon fills the width: no room for far hills */
		.far {
			display: none;
		}

		.near {
			left: 28%;
			top: calc(var(--horizon) - var(--land) * 0.183);
			bottom: auto;
			width: var(--land);
			mask: none;
		}

		/* The ground goes on under the copy and hides the moon's glow */
		.near::after {
			content: '';
			position: absolute;
			inset: 99% 0 auto;
			height: 34cqh;
			background: linear-gradient(#0d0d0d 20%, transparent);
		}

		.intro {
			top: calc(var(--horizon) + clamp(1.5rem, 4cqh, 3rem));
			width: calc(100cqw - 2 * var(--word-x));
			max-width: 34rem;
		}

		.actions {
			flex-wrap: wrap;
			gap: 0.5rem 0.75rem;
		}

		/* the glyphs, not their hit areas, start on the column */
		.profiles {
			margin-left: -0.75rem;
		}

		.scenes {
			left: calc(var(--word-x) - 0.6rem);
			bottom: 0.6rem;
		}

		.scenes ul {
			justify-content: space-between;
		}
	}

	/* Short landscape phones */
	@media (min-width: 35.01rem) and (max-height: 34rem) {
		.hero {
			min-height: 24rem;
			--word-y: 34cqh;
		}

		.scenes {
			display: none;
		}
	}

	/* Motion --------------------------------------------------------------------------------------------------- */

	@media (prefers-reduced-motion: no-preference) {
		.rising {
			animation: rise 2.4s cubic-bezier(0.16, 0.72, 0.18, 1) backwards;
		}

		.still {
			animation: hold 2.4s cubic-bezier(0.16, 0.72, 0.18, 1) backwards;
		}

		.laptop-glow {
			animation: flicker 4.1s infinite;
		}

		.hero:not([data-live]) .laptop-glow {
			animation-play-state: paused;
		}
	}

	@keyframes rise {
		from {
			transform: translateY(var(--rise));
		}
	}

	@keyframes hold {
		from {
			transform: translateY(calc(var(--rise) * -1));
		}
	}

	@keyframes flicker {
		0%,
		100% {
			opacity: 0.8;
		}
		12% {
			opacity: 0.66;
		}
		14% {
			opacity: 0.88;
		}
		47% {
			opacity: 0.74;
		}
		52% {
			opacity: 0.92;
		}
		80% {
			opacity: 0.7;
		}
	}
</style>
