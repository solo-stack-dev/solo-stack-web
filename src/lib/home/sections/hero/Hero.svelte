<!--
	@component
	Moonrise. The painting scales with the hero, independently of the links. The moon, cloud seat and mascot
	share one square so the composition survives the switch from landscape to portrait.
-->
<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages.js';
	import { linkedSocials, YOUTUBE_CHANNEL_URL } from '#lib/home/data/socials.ts';
	import { SCENES } from '#lib/home/shared/SceneLabel.svelte';
	import BrandIcon from '#lib/home/sections/radio/BrandIcon.svelte';
	import LazyMount from '#lib/home/shared/LazyMount.svelte';
	import ShootingStars, { SHOOTING_STAR_EVENT } from '#lib/home/shared/ShootingStars.svelte';
	import StarField from '#lib/home/shared/StarField.svelte';
	import { lcpImage } from '#lib/home/shared/deferred.svelte.ts';
	import { InView, RafLoop, pageVisibility, reducedMotion } from '#lib/home/shared/motion.svelte.ts';
	import { ART_CROPS } from './art.ts';
	import landscape from '#lib/home/sections/cinema/assets/cinema-landscape.webp?w=1920;1440;1080;828&quality=48&enhanced';
	import landscapeMobile from '#lib/home/sections/cinema/assets/cinema-landscape-mobile.webp?w=1080;828;640&quality=48&enhanced';
	import clouds1 from './assets/hero-clouds-1.webp?w=1280;960;640&quality=48&enhanced';
	import clouds2 from './assets/hero-clouds-2.webp?w=960;640;420&quality=45&enhanced';
	import clouds3 from './assets/hero-clouds-3.webp?w=960;640;420&quality=45&enhanced';
	import moonDisc from './assets/hero-moon-disc.webp?w=1520;1200;900;640;420&quality=44&enhanced';
	import mascot from './assets/mascot-hero-moonrim.webp?w=640;480;320;240&quality=60&enhanced';
	import mascotGolden from './assets/mascot-golden.webp?w=640;480;320;240&quality=60&enhanced';
	import cloudSeat from './assets/hero-cloud-seat.webp?w=640;420;280&quality=50&enhanced';

	const profiles = linkedSocials().filter(({ id }) => ['github', 'instagram', 'tiktok', 'x'].includes(id));

	// --- Painted layer geometry (master px → layout), from the crop rects in art.ts -----------------------------

	/** The moon circle in the disc master (docs/art/hero/README.md): center (1024, 1024), radius 928 of 2048². */
	const DISC = { cx: 1024, cy: 1024, r: 928 };
	const discCrop = ART_CROPS['hero-moon-disc'].crop;
	/** The cropped disc image (it includes the painted halo) relative to the moon box (= the circle's square), in %. */
	const discBox = {
		left: (((discCrop.left - DISC.cx) / DISC.r + 1) / 2) * 100,
		top: (((discCrop.top - DISC.cy) / DISC.r + 1) / 2) * 100,
		size: (discCrop.width / DISC.r / 2) * 100
	};

	/** Seat contact in mascot master px (docs/art/mascot/README.md); mascotRig turns it into % of the cropped image. */
	const MASCOT_SEAT = { x: 740, y: 980 };
	const mascotCrop = ART_CROPS['mascot-hero-moonrim'].crop;
	const mascotRig = {
		aspect: mascotCrop.width / mascotCrop.height,
		sitX: ((MASCOT_SEAT.x - mascotCrop.left) / mascotCrop.width) * 100,
		sitY: ((MASCOT_SEAT.y - mascotCrop.top) / mascotCrop.height) * 100
	};

	/**
	 * The cloud the mascot sits on (docs/art/hero/README.md, cloud-seat registration): its dent (1164, 435) in cloud master px meets the
	 * mascot seat. CLOUD_SCALE = cloud master px per mascot master px, from the registration preview (758/2048 ÷ 594/1024).
	 */
	const CLOUD_DENT = { x: 1164, y: 435 };
	const CLOUD_SCALE = 0.638;
	const cloudCrop = ART_CROPS['hero-cloud-seat'].crop;
	const cloudRig = {
		/** % of the mascot box width */
		width: ((cloudCrop.width * CLOUD_SCALE) / mascotCrop.width) * 100,
		/** % of the cloud image itself */
		dentX: ((CLOUD_DENT.x - cloudCrop.left) / cloudCrop.width) * 100,
		dentY: ((CLOUD_DENT.y - cloudCrop.top) / cloudCrop.height) * 100
	};

	const pct = (value: number) => `${value.toFixed(3)}%`;

	// Mirror the moon square and its child layers in CSS. The cropped disc includes its painted halo.
	const sizes = (scale: number) => {
		const length = (w: number, h: number) => `min(${Math.ceil(w * scale)}vw, ${Math.ceil(h * scale)}vh)`;
		const tall = length(78, 40);
		return `(max-aspect-ratio: 1/1) ${tall}, (max-width: 35rem) ${tall}, ${length(39, 62)}`;
	};
	const mascotScale = 0.46;
	const mascotSize = sizes(mascotScale);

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

	// --- Parallax (pointer only: nothing in the hero moves with scroll, the owner found scroll-coupled layers laggy) ---------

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
		current.x += (target.x - current.x) * 0.08;
		current.y += (target.y - current.y) * 0.08;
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

	// --- Mascot: leans back and looks up when a shooting star passes --------------------------------------------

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
	style:--mascot-width={pct(mascotScale * 100)}
	{@attach visible.attach}
	{@attach parallax.attach}
>
	<div class="painting" aria-hidden="true">
		<picture>
			{#each Object.entries(landscapeMobile.sources) as [format, srcset] (format)}
				<source media="(max-aspect-ratio: 3/4)" type="image/{format}" {srcset} sizes="100vw" />
			{/each}
			{#each Object.entries(landscape.sources) as [format, srcset] (format)}
				<source type="image/{format}" {srcset} sizes="max(100vw, 178vh)" />
			{/each}
			<img class="valley" src={landscape.img.src} width={landscape.img.w} height={landscape.img.h} alt="" decoding="async" />
		</picture>
		<div class="sky">
			<StarField density={1.35} brightness={1.2} seed={2000} />
			<ShootingStars maxY={0.45} enabled={live} />
		</div>

		<div class={['moon-rig', threeReady && 'is-3d']}>
			<!-- Fine arcs and a few bright points, registered to the disc even as the moon rises. -->
			<svg class="orbit" viewBox="0 0 600 600" fill="none" stroke="currentColor">
				<defs>
					<path id="hero-star" d="M0 -19 Q1 -2 14 0 Q1 1 0 19 Q-1 1 -14 0 Q-1 -2 0 -19" fill="currentColor" stroke="none" />
				</defs>
				<g stroke-width="1" opacity=".58">
					<path d="M-25 354 A330 330 0 0 1 454 8 M490 30 A330 330 0 0 1 604 428" />
					<path d="M-42 252 A345 345 0 0 1 120 6 M541 52 A345 345 0 0 1 645 300" stroke-dasharray="1 9" stroke-linecap="round" stroke-width="2.2" />
				</g>
				<circle cx="454" cy="8" r="3" fill="currentColor" />
				<circle cx="-24" cy="237" r="3" fill="currentColor" />
				<use href="#hero-star" x="48" y="87" />
				<use href="#hero-star" transform="translate(594 150) scale(.8)" />
				<use href="#hero-star" transform="translate(632 119) scale(.42)" />
			</svg>
			<div class="moon" {@attach lcpImage}>
				<enhanced:img class="moon-img" src={moonDisc} alt="" sizes={sizes(discBox.size / 100)} fetchpriority="high" />
				{#if use3D}
					<LazyMount load={() => import('./MoonScene.svelte')} props={{ onready: () => (threeReady = true), onlost: () => (threeFailed = true) }} idle class="moon-3d" />
				{/if}
			</div>
			<div class="clouds">
				<enhanced:img class="cloud wisps" src={clouds2} alt="" sizes={sizes(0.82)} fetchpriority="low" />
				<enhanced:img class="cloud bank" src={clouds1} alt="" sizes={sizes(1.65)} fetchpriority="low" />
				<enhanced:img class="cloud front-bank" src={clouds3} alt="" sizes={sizes(0.98)} fetchpriority="low" />
			</div>
			<div
				class={['mascot', { looking }]}
				data-shiny-art
				aria-hidden="true"
				style:--mascot-aspect={mascotRig.aspect.toFixed(4)}
				style:--sit-x={pct(mascotRig.sitX)}
				style:--sit-y={pct(mascotRig.sitY)}
				style:--cloud-w={pct(cloudRig.width)}
				style:--dent-x={pct(cloudRig.dentX)}
				style:--dent-y={pct(cloudRig.dentY)}
			>
				<div class="mascot-bob">
					<enhanced:img class="cloud-seat" src={cloudSeat} alt="" sizes={sizes((mascotScale * cloudRig.width) / 100)} />
					<div class="mascot-figure">
						<enhanced:img class="mascot-art mascot-normal" src={mascot} alt="" sizes={mascotSize} />
						<!-- Shiny variant (1 in 4096): lazy and display:none, so the other visitors never download it -->
						<enhanced:img class="mascot-art mascot-golden" src={mascotGolden} alt="" sizes={mascotSize} loading="lazy" />
						<span class="laptop-glow"></span>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="intro">
		<h1 id="home-hero-title">
			<span class="solo">
				SOLO<svg class="sparks" viewBox="0 0 80 80" aria-hidden="true">
					<use href="#hero-star" transform="translate(30 42) scale(1.55)" />
					<use href="#hero-star" transform="translate(58 15) scale(.62)" />
					<use href="#hero-star" transform="translate(65 61) scale(.42)" />
				</svg>
			</span>
			<span class="stack">STACK</span>
		</h1>
		<p class="tagline label">{m.home_hero_tagline()}</p>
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
			{#each SCENES as scene (scene.id)}
				<li>
					<a href="#{scene.id}">
						<scene.icon size={21} strokeWidth={1.8} aria-hidden="true" />
						<span class="full">{scene.label()}</span>
						<span class="short">{scene.short()}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</section>

<style>
	.hero {
		position: relative;
		height: 100svh;
		min-height: 34rem;
		container-type: size;
		overflow: clip;
		color: var(--color-cream);
		background: var(--color-ink);
		--diameter: min(39cqw, 62cqh);
		--moon-x: min(73%, 50% + 40cqh);
		--moon-y: 48%;
		--type-size: min(12.15cqw, 20.5cqh);
	}

	/* A single painted backdrop. Leave the low lights in the valley visible below the cloud bank. */
	.painting,
	.painting::after,
	.sky {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.painting {
		isolation: isolate;
	}

	.valley {
		position: absolute;
		bottom: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 60% 72%;
	}

	.painting::before {
		content: '';
		position: absolute;
		z-index: 1;
		inset: 0;
		background:
			radial-gradient(ellipse 43% 55% at 22% 60%, color-mix(in oklab, var(--color-ink) 85%, transparent) 16%, transparent),
			linear-gradient(to right, color-mix(in oklab, var(--color-ink) 46%, transparent), transparent 62%);
	}

	.painting::after {
		content: '';
		z-index: 3;
		top: 78%;
		background: linear-gradient(transparent, var(--color-ink));
	}

	.sky {
		z-index: 1;
		bottom: 23%;
		translate: calc(var(--px, 0) * -5px) calc(var(--py, 0) * -3px);
	}

	.moon-rig {
		position: absolute;
		z-index: 2;
		left: var(--moon-x);
		top: var(--moon-y);
		width: var(--diameter);
		aspect-ratio: 1;
		translate: calc(-50% + var(--px, 0) * 9px) calc(-50% + var(--py, 0) * 6px);
	}

	.orbit {
		position: absolute;
		inset: 0;
		width: 100%;
		overflow: visible;
		color: var(--color-butter);
	}

	/* Keep the halo outside the moon's mask so the light extends past the disc on every side. */
	.moon-rig::before {
		content: '';
		position: absolute;
		inset: -40%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-butter) 54%, transparent) 55%,
			color-mix(in oklab, var(--color-ochre) 24%, transparent) 61%,
			transparent 93%
		);
		mask-image: linear-gradient(black 58%, transparent 72%);
	}

	.moon {
		position: absolute;
		inset: 0;
		/* The valley's lit ridges show through at the bottom, behind the painted clouds. */
		mask:
			linear-gradient(black 0 0) top / 100% 70% no-repeat,
			var(--feather-down) bottom / 100% 30.25% no-repeat;
	}

	.moon :global(.moon-3d) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	/* Flat butter disc until the painted image has loaded */
	.moon::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: radial-gradient(closest-side, var(--color-butter) 85%, var(--color-ochre));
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

	/* The painted image stays in the DOM (LCP element, instant fallback); it only fades out under the 3D moon */
	.is-3d :global(.moon-img),
	.is-3d .moon::before {
		opacity: 0;
	}

	/* Clouds move only a little so the brightest edges always catch the moonlight. */
	.clouds {
		position: absolute;
		inset: 0;
		translate: calc(var(--px, 0) * -17px) calc(var(--py, 0) * -10px);
	}

	.clouds :global(.cloud) {
		position: absolute;
		max-width: none;
		height: auto;
	}

	.clouds :global(.wisps) {
		width: 82%;
		left: 70%;
		top: 24%;
		opacity: 0.83;
	}

	.clouds :global(.bank) {
		width: 165%;
		left: -25%;
		top: 55%;
	}

	.clouds :global(.front-bank) {
		width: 98%;
		left: 32%;
		top: 60%;
	}

	/* The cloud and figure stay registered on the measured seat contact point. */
	.mascot {
		/* laptop light, fractions of the cropped image (between the lid, the hands and the face) */
		--glow-x: 40%;
		--glow-y: 45%;

		position: absolute;
		left: 63%;
		top: 63%;
		width: var(--mascot-width);
		aspect-ratio: var(--mascot-aspect);
		translate: calc(var(--sit-x) * -1) calc(var(--sit-y) * -1);
		rotate: 3deg;
		transform-origin: var(--sit-x) var(--sit-y);
		pointer-events: none;
	}

	.mascot-bob {
		position: absolute;
		inset: 0;
	}

	/* Behind the figure (legs dangle in front), above the moon; dent on the seat point */
	.mascot :global(.cloud-seat) {
		position: absolute;
		left: var(--sit-x);
		top: var(--sit-y);
		width: var(--cloud-w);
		height: auto;
		max-width: none;
		translate: calc(var(--dent-x) * -1) calc(var(--dent-y) * -1);
	}

	@media (prefers-reduced-motion: no-preference) {
		.mascot-bob {
			animation: bob 5.2s ease-in-out infinite alternate;
		}
	}

	.mascot-figure {
		position: absolute;
		inset: 0;
		transform-origin: var(--sit-x) var(--sit-y);
		transition: rotate 900ms cubic-bezier(0.3, 0.7, 0.3, 1);
	}

	.looking .mascot-figure {
		rotate: 5deg;
	}

	.mascot :global(.mascot-art) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		filter: drop-shadow(0 0 0.35rem color-mix(in oklab, var(--color-butter) 22%, transparent));
	}

	.mascot :global(.mascot-golden) {
		display: none;
	}

	:global([data-shiny]) .mascot :global(.mascot-golden) {
		display: block;
	}

	:global([data-shiny]) .mascot :global(.mascot-normal) {
		display: none;
	}

	.laptop-glow {
		position: absolute;
		left: var(--glow-x);
		top: var(--glow-y);
		width: 62%;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-butter) 42%, transparent),
			color-mix(in oklab, var(--color-butter) 12%, transparent) 55%,
			transparent
		);
		mix-blend-mode: screen;
		opacity: 0.75;
	}

	@media (prefers-reduced-motion: no-preference) {
		.laptop-glow {
			animation: flicker 4.1s infinite;
		}
	}

	/* Title and channel links ---------------------------------------------------------------------------- */

	.intro {
		position: absolute;
		z-index: 2;
		left: clamp(8%, 50% - 72cqh, 15%);
		top: 48%;
		translate: 0 -50%;
	}

	h1 {
		font-family: var(--font-display);
		font-size: var(--type-size);
		font-weight: 900;
		line-height: 0.84;
		letter-spacing: -0.034em;
		margin-left: -0.043em;
	}

	h1 span {
		display: block;
		width: fit-content;
	}

	.solo {
		position: relative;
	}

	.sparks {
		position: absolute;
		width: 0.47em;
		top: 0.02em;
		left: calc(100% + 0.085em);
		color: var(--color-butter);
	}

	.stack {
		color: var(--color-butter);
	}

	.stack::first-letter {
		letter-spacing: -0.008em;
	}

	.tagline {
		margin-top: clamp(1.25rem, 3cqh, 2.25rem);
		font-size: clamp(0.75rem, 1.12cqw, 1.2rem);
		letter-spacing: 0.13em;
		word-spacing: 0.09em;
		text-shadow: var(--halo-ink);
	}

	.actions,
	.profiles,
	.channel,
	.scenes ul,
	.scenes a {
		display: flex;
		align-items: center;
	}

	.actions {
		margin-top: clamp(1.5rem, 4.5cqh, 3rem);
		gap: clamp(1rem, 2vw, 2rem);
	}

	.channel {
		gap: 0.7rem;
		background: var(--color-butter);
		color: var(--color-ink);
		padding: 0 1.35rem;
		border-radius: 0.65rem;
		min-height: 3.5rem;
		font-weight: 750;
		letter-spacing: -0.02em;
		white-space: nowrap;
		box-shadow: 0 0.6rem 2rem -1rem color-mix(in oklab, var(--color-ochre) 70%, transparent);
		transition:
			background-color var(--dur-hover),
			translate var(--dur-hover);
	}

	.channel :global(svg:first-child) {
		width: 1.55rem;
		height: 1.55rem;
	}

	.channel:hover {
		background: var(--color-cream);
		translate: 0 -2px;
	}

	.profiles a {
		display: grid;
		width: 2.75rem;
		height: 2.75rem;
		place-items: center;
		color: var(--color-cream);
		transition:
			color var(--dur-hover),
			translate var(--dur-hover);
	}

	.profiles :global(svg) {
		width: 1.25rem;
		height: 1.25rem;
		filter: drop-shadow(0 1px 3px var(--color-ink));
	}

	.profiles a:hover {
		color: var(--color-butter);
		translate: 0 -2px;
	}

	/* One index for the scenes. Above the painted wash at the start of Making. */
	.scenes {
		position: absolute;
		z-index: 3;
		inset: auto var(--page-gutter) clamp(1.1rem, 3.75cqh, 3rem);
	}

	.scenes ul {
		justify-content: space-between;
		max-width: 77rem;
		margin-inline: auto;
	}

	.scenes a {
		position: relative;
		justify-content: center;
		gap: clamp(0.5rem, 0.8cqw, 0.875rem);
		min-height: 2.75rem;
		padding-inline: 0.5rem;
		font-size: clamp(0.8125rem, 1.05cqw, 1rem);
		font-weight: 550;
		letter-spacing: 0.005em;
		transition: color var(--dur-hover);
	}

	.scenes :global(svg) {
		color: var(--color-butter);
		transition: translate var(--dur-hover);
	}

	.scenes a:hover,
	.scenes a:focus-visible {
		color: var(--color-butter);
	}

	.scenes a:hover :global(svg) {
		translate: 0 -2px;
	}

	.hero a:focus-visible {
		outline: 2px solid var(--color-cream);
		outline-offset: 4px;
	}

	@media (max-width: 66rem) {
		.intro {
			left: 6%;
		}

		.actions {
			gap: 0.6rem;
		}

		.channel {
			min-height: 3rem;
			padding-inline: 1rem;
			font-size: 0.9rem;
		}

		.profiles a {
			width: 2.25rem;
		}
	}

	.short {
		display: none;
	}

	@media (max-width: 59rem) {
		.full {
			display: none;
		}

		.short {
			display: inline;
		}

		.scenes a {
			flex-direction: column;
			font-size: 0.75rem;
			gap: 0.35rem;
		}
	}

	/* Portrait stacks the type and illustration. The landscape is anchored on the lights across the lake. */
	@media (max-aspect-ratio: 1/1), (max-width: 35rem) {
		.hero {
			min-height: 41rem;
			--diameter: min(78cqw, 40cqh);
			--moon-x: 50%;
			--moon-y: 68.5%;
			--type-size: min(24cqw, 11.45cqh);
		}

		.intro {
			top: max(28%, 4.875rem + 17cqh);
			left: 50%;
			translate: -50% -50%;
			text-align: center;
		}

		h1 {
			margin: 0;
			padding-right: 0.055em;
		}

		h1 span {
			margin-inline: auto;
		}

		.tagline {
			margin-top: 1.8cqh;
			font-size: min(2.87cqw, 0.875rem);
			letter-spacing: 0.095em;
			white-space: nowrap;
		}

		.actions {
			margin-top: 2.4cqh;
			justify-content: center;
			gap: 0.75rem;
		}

		.channel {
			min-height: 2.75rem;
			padding-inline: 0.875rem;
			font-size: clamp(0.8125rem, 3.55cqw, 0.9375rem);
			gap: 0.5rem;
		}

		.channel :global(svg:first-child) {
			width: 1.25rem;
		}

		.profiles a {
			width: 2.15rem;
		}

		.profiles :global(svg) {
			width: 1.1rem;
			height: 1.1rem;
		}
	}

	/* Short landscape phones keep both the mascot and the channel link above the scene index. */
	@media (min-width: 35.01rem) and (max-height: 34rem) {
		.hero {
			min-height: 23rem;
			--type-size: min(12cqw, 18cqh);
			--diameter: min(39cqw, 55cqh);
			--moon-y: 51%;
		}

		.intro {
			top: 50%;
		}

		.tagline {
			font-size: min(1.48cqw, 0.75rem);
			margin-top: 0.75rem;
		}

		.actions {
			margin-top: 1rem;
		}

		.scenes {
			bottom: 0.75rem;
		}
	}

	@media (min-aspect-ratio: 1/1) and (min-width: 35.01rem) and (max-width: 55rem) {
		.tagline {
			font-size: min(1.48cqw, 0.75rem);
		}

		.profiles li:nth-child(n + 3),
		.channel :global(svg:last-of-type) {
			display: none;
		}
	}

	@media (min-aspect-ratio: 1/1) and (min-width: 35.01rem) and (max-width: 40rem) {
		.profiles {
			display: none;
		}
	}

	@media (max-width: 47.99rem) {
		.scenes ul {
			max-width: 27rem;
		}

		.scenes a {
			width: 2.75rem;
		}

		.scenes :global(svg) {
			width: 1.5rem;
			height: 1.5rem;
		}
	}

	@media (max-width: 28rem) {
		.channel :global(svg:last-of-type) {
			display: none;
		}

		.profiles li:last-child {
			display: none;
		}
	}

	@media (max-width: 23rem) {
		.profiles li:nth-child(3) {
			display: none;
		}
	}

	@media (max-width: 20.5rem) {
		.profiles {
			display: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.moon-rig {
			animation: moonrise var(--dur-entrance) var(--ease-settle) backwards;
		}

		.clouds :global(.cloud) {
			animation: drift 25s ease-in-out infinite alternate;
		}

		.clouds :global(.wisps) {
			animation-direction: alternate-reverse;
		}

		.intro {
			animation: settle var(--dur-reveal) var(--ease-settle) backwards;
		}

		.hero:not([data-live]) .clouds :global(.cloud),
		.hero:not([data-live]) .mascot-bob,
		.hero:not([data-live]) .laptop-glow {
			animation-play-state: paused;
		}
	}

	@keyframes moonrise {
		from {
			transform: translateY(9%);
		}
	}

	@keyframes drift {
		from {
			transform: translateX(-3%);
		}
		to {
			transform: translateX(3%);
		}
	}

	/* Never from 0: the wordmark is an LCP candidate and must paint in the first frame */
	@keyframes settle {
		from {
			opacity: 0.3;
			transform: translateY(0.08em);
		}
	}

	@keyframes flicker {
		0%,
		100% {
			opacity: 0.75;
		}
		12% {
			opacity: 0.6;
		}
		14% {
			opacity: 0.85;
		}
		47% {
			opacity: 0.7;
		}
		52% {
			opacity: 0.9;
		}
		80% {
			opacity: 0.65;
		}
	}

	/* ~3–4 px (1.2 % of the figure's height) up and back, compositor only */
	@keyframes bob {
		from {
			transform: translateY(0.3%);
		}
		to {
			transform: translateY(-0.9%);
		}
	}
</style>
