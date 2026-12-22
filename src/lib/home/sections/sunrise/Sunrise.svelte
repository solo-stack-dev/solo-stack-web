<!--
	@component
	The morning after, the hero's valley mirrored: the sky runs from the page's night down to butter, the sun stands behind the same
	hills, the laptop is closed. Everything that was cream on ink is now ink on butter. The near ridge runs into the page's last ground
	with the legal pages and all profiles.

	The sky starts transparent, so the night above has no edge. The top of the last screen stays dark enough for the nav's cream ink.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { localizeHref } from '#lib/paraglide/runtime.js';
	import { linkedSocials } from '#lib/home/data/socials.ts';
	import ridgeFar from '#lib/home/sections/hero/assets/hero-ridge-far.webp?w=2172;1600;1080&quality=55&enhanced';
	import ridgeNear from '#lib/home/sections/hero/assets/hero-ridge-near.webp?w=2172;1600;1080&quality=60&enhanced';
	import { InView } from '#lib/home/shared/motion.svelte.ts';
	import { SOCIAL_ICON_PATHS } from './icons.ts';
	import { LEGAL_LINKS } from './layout.ts';
	import portrait from './assets/sunrise-portrait.webp?w=420;320;240&enhanced';
	import still from './assets/dawn-still.webp?w=1200;840;560&quality=70&enhanced';

	const socials = linkedSocials();
	const legalLabels = {
		imprint: m.home_sunrise_legal_imprint,
		privacy: m.home_sunrise_legal_privacy,
		contact: m.home_sunrise_legal_contact
	};

	const near = new InView();
</script>

<footer id="sunrise" data-night-hour class={['sunrise', near.current && 'is-near']} aria-labelledby="home-sunrise-title" {@attach near.attach}>
	<div class="morning">
		<div class="sun" aria-hidden="true"></div>
		<div class="ridge far" aria-hidden="true">
			<enhanced:img src={ridgeFar} alt="" sizes="max(100vw, 60rem)" loading="lazy" decoding="async" />
		</div>
		<div class="ridge near" aria-hidden="true">
			<enhanced:img src={ridgeNear} alt="" sizes="max(100vw, 60rem)" loading="lazy" decoding="async" />
		</div>
		<div class="still" aria-hidden="true">
			<svg class="steam" viewBox="0 0 60 120">
				<path d="M24 120 C 12 98, 38 86, 25 62 S 14 28, 28 4" />
				<path d="M38 120 C 50 100, 26 84, 39 58 S 50 26, 36 8" />
			</svg>
			<enhanced:img src={still} alt="" sizes="(min-width: 48rem) 34rem, 80vw" loading="lazy" decoding="async" />
		</div>

		<div class="farewell home-frame">
			<enhanced:img class="portrait" src={portrait} alt={m.home_sunrise_portrait_alt()} sizes="(min-width: 48rem) 15rem, 8rem" loading="lazy" decoding="async" />
			<h2 id="home-sunrise-title">{m.home_sunrise_title()}</h2>
		</div>
	</div>

	<div class="ground">
		<div class="bar home-frame">
			<nav class="legal" aria-label={m.home_sunrise_footer_label()}>
				<ul>
					{#each LEGAL_LINKS as link (link.id)}
						<li><a href={localizeHref(link.path)}>{legalLabels[link.id]()}</a></li>
					{/each}
				</ul>
			</nav>
			<nav class="socials" aria-label={m.home_sunrise_socials_label()}>
				<ul>
					{#each socials as social (social.id)}
						<li>
							<a href={social.url} target="_blank" rel="me noopener" aria-label={m.home_sunrise_social_link({ name: social.name })} title={social.name}>
								<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={SOCIAL_ICON_PATHS[social.icon]} /></svg>
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</div>
	</div>
</footer>

<style>
	/* `--land`: width of the ridge art (3:1). `--ink`: the ridge's own ink, so ridge and ground are one shape. */
	.sunrise {
		--land: max(100vw, 60rem);
		--ink: #0d0d0d;
		position: relative;
		overflow: clip;
	}

	.morning {
		position: relative;
		isolation: isolate;
		height: clamp(50rem, 128svh, 82rem);
		background: linear-gradient(
			in oklab to bottom,
			transparent,
			rgb(44 34 24 / 0.75) 14%,
			#553817 26%,
			#99641f 37%,
			#d99f3c 47%,
			var(--color-butter) 57%,
			#fee6a4 74%,
			#fff1c9 84%
		);
	}

	/* The hero's moon was cut by the same hills */
	.sun {
		position: absolute;
		left: 74%;
		bottom: calc(var(--land) * 0.115);
		width: calc(var(--land) * 0.17);
		aspect-ratio: 1;
		translate: -50% 0;
		border-radius: 50%;
		background: #fffaf0;
		box-shadow:
			0 0 calc(var(--land) * 0.03) calc(var(--land) * 0.01) #fff6dc,
			0 0 calc(var(--land) * 0.12) calc(var(--land) * 0.05) rgb(255 246 220 / 0.55);
	}

	.ridge {
		position: absolute;
		left: 50%;
		bottom: 0;
		width: var(--land);
		aspect-ratio: 3;
		translate: -50% 0;
		pointer-events: none;
	}

	.ridge :global(img),
	.still :global(img) {
		display: block;
		width: 100%;
		height: auto;
		scale: -1 1;
	}

	/* Hills in the morning haze */
	.far {
		bottom: calc(var(--land) * -0.03);
		opacity: 0.82;
		filter: invert(0.2) sepia(1) saturate(1.4);
	}

	.near {
		bottom: calc(var(--land) * -0.075);
	}

	.still {
		position: absolute;
		right: max(var(--page-gutter), (100vw - var(--home-max)) / 2);
		bottom: calc(var(--land) * 0.012);
		width: min(34rem, 37vw);
	}

	/* the rock sinks into the ground */
	.still :global(img) {
		mask: linear-gradient(#000 62%, transparent 96%);
	}

	.steam {
		position: absolute;
		left: 22%;
		bottom: 97%;
		width: 11%;
		fill: none;
		stroke: rgb(255 255 255 / 0.75);
		stroke-width: 3.5;
		stroke-linecap: round;
		mask: linear-gradient(transparent, #000 45%, #000 80%, transparent);
	}

	.farewell {
		position: absolute;
		inset: 47% 0 auto;
		display: flex;
		align-items: center;
		gap: clamp(1.25rem, 2.6vw, 2.75rem);
	}

	.farewell :global(.portrait) {
		width: clamp(7rem, 14vw, 13rem);
		height: auto;
		flex: none;
	}

	h2 {
		max-width: 9.5em;
		font-family: var(--font-display);
		font-size: clamp(2.25rem, 5.6vw, 5.25rem);
		font-weight: 900;
		line-height: 0.98;
		letter-spacing: var(--tracking-wordmark);
		text-wrap: balance;
		color: var(--ink);
	}

	/* The last ground */
	.ground {
		position: relative;
		background: var(--ink);
		color: color-mix(in oklab, var(--color-cream) 82%, transparent);
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		padding-block: 1rem clamp(1.25rem, 3vh, 2.25rem);
	}

	.legal ul,
	.socials ul {
		display: flex;
		flex-wrap: wrap;
	}

	.legal ul {
		column-gap: 1.75rem;
	}

	.legal a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: 0.9375rem;
		font-weight: 500;
		transition: color var(--dur-hover) ease;
	}

	/* the glyphs end on the column's edge */
	.socials ul {
		margin-inline: -0.8rem;
	}

	.socials a {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		transition: color var(--dur-hover) ease;
	}

	.socials svg {
		width: 1.15rem;
		height: 1.15rem;
		fill: currentColor;
	}

	.ground a:hover {
		color: var(--color-butter);
	}

	.ground a:focus-visible {
		outline: 2px solid var(--color-butter);
		outline-offset: 2px;
		border-radius: 0.3em;
	}

	@media (prefers-reduced-motion: no-preference) {
		.steam path {
			stroke-dasharray: 46 26;
			animation: steam 6s linear infinite;
		}

		.steam path:last-child {
			animation-duration: 7.6s;
		}

		.sunrise:not(.is-near) .steam path {
			animation-play-state: paused;
		}
	}

	@keyframes steam {
		to {
			stroke-dashoffset: -72;
		}
	}

	/* Phones: portrait above the line, the still in the middle of the ground */
	@media (max-width: 47.99rem) {
		.sunrise {
			--land: 60rem;
		}

		.morning {
			height: clamp(48rem, 122svh, 64rem);
		}

		.farewell {
			top: 45%;
			flex-direction: column;
			align-items: flex-start;
			gap: 0.75rem;
		}

		.sun {
			left: 78%;
		}

		.still {
			right: 50%;
			translate: 50% 0;
			width: min(80vw, 24rem);
		}

		.bar {
			flex-direction: column;
			align-items: flex-start;
		}

		.socials ul {
			display: grid;
			grid-template-columns: repeat(5, 3.25rem);
			margin-inline: -1.05rem 0;
		}

		.socials a {
			width: 3.25rem;
		}
	}
</style>
