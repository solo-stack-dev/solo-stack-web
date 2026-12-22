<!--
	@component
	Homepage frame: one night on one sheet of ink paper (the site's own `--surface-mottle` tiles), stars, shooting stars, nav + phone
	menu overlay, paper grain. Sections render as children, in NIGHT_HOURS order, on a transparent ground: the paper behind them
	never changes, so there is no boundary to hide between two scenes. Only the sunrise paints its own sky over it.

	The wrapper carries `dark`: the homepage is always night and shares the dark tokens of the site pages.

	Layout helpers for every section (utilities in layout.css): `home-frame` (the one content column),
	`night-heading` (the one headline), `home-lead` (the quiet line under it).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import SiteNav from '#lib/components/site/SiteNav.svelte';
	import { SITE_LINKS, siteCurrent, siteHref } from '#lib/components/site/links.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Eggs from './eggs/Eggs.svelte';
	import PaperGrain from './shared/PaperGrain.svelte';
	import ShootingStars from './shared/ShootingStars.svelte';
	import StarField from './shared/StarField.svelte';
	import { inView } from './shared/motion.svelte.ts';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	/** Menu pages (phones; from 48rem they are inline in the bar): all but Start, the homepage itself. */
	const pages = SITE_LINKS.filter((link) => link.id !== 'home');

	let menu: HTMLDialogElement;
	let menuOpen = $state(false);
	/** The sunrise covers the sky: the stars behind it stop twinkling. */
	let dawn = $state(false);

	function openMenu() {
		menu.showModal();
		menuOpen = true;
	}

	function closeMenu() {
		menu.close();
	}
</script>

<div class="night-page dark" data-night-page>
	<div class="sky" aria-hidden="true">
		<StarField twinkle={!dawn} />
		<ShootingStars enabled={!dawn} />
	</div>

	<a class="skip-link" href="#main">{m.home_nav_skip()}</a>

	<SiteNav variant="night" wordmarkHref="#hero">
		{#snippet actions()}
			<button
				type="button"
				class={['menu-button swash-focus', menuOpen && 'is-open']}
				aria-haspopup="dialog"
				aria-expanded={menuOpen}
				aria-label={m.site_nav_menu_open()}
				onclick={openMenu}
			>
				<span class="menu-icon" aria-hidden="true"></span>
			</button>
		{/snippet}
	</SiteNav>

	<dialog bind:this={menu} class="menu" aria-label={m.site_nav_menu_title()} onclose={() => (menuOpen = false)}>
		<div class="menu-inner">
			<button type="button" class="menu-close swash-focus" aria-label={m.home_nav_menu_close()} onclick={closeMenu}>
				<span class="close-icon" aria-hidden="true"></span>
			</button>
			<div class="menu-body">
				<!-- The site pages, large like the subpage phone menu (MobileMenu). Start is left out: this is it. Phones only: from 48rem
				     the pages are inline in the bar and the menu button is hidden. -->
				<nav class="menu-pages" aria-label={m.site_nav_label()}>
					<ul>
						{#each pages as link, index (link.id)}
							<li style:--i={index}>
								<a href={siteHref(link)} aria-current={siteCurrent(link, page.url.pathname)} onclick={closeMenu}>{link.label()}</a>
							</li>
						{/each}
					</ul>
				</nav>
			</div>
		</div>
	</dialog>

	<main id="main" class="night-main">
		{@render children()}
		<!-- The last screen is the sunrise -->
		<span class="dawn-line" aria-hidden="true" {@attach inView((visible) => (dawn = visible))}></span>
	</main>

	<Eggs />

	<PaperGrain />
</div>

<style>
	.night-page {
		position: relative;
		isolation: isolate;
		color: var(--color-cream);
		--focus-ring: var(--color-butter);
	}

	/* Fixed, so the paper costs nothing while scrolling and the sections pass over one still sky */
	.sky {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background:
			var(--surface-mottle-a) 0 0 / 704px 704px,
			var(--surface-mottle-b) 37% 0 / 1088px 1088px,
			var(--background);
	}

	.night-main {
		position: relative;
		z-index: 1;
		/* `clip`, not `hidden`: no scroll container */
		overflow-x: clip;
	}

	.night-page > :global(.paper-grain) {
		z-index: 3;
	}

	/* Nav ------------------------------------------------------------------------------------------------------ */

	.night-page :global(.site-nav:not([data-scrolled])::before) {
		opacity: 0;
	}

	.night-page :global(.site-nav .dock::before) {
		display: none;
	}

	.night-page :global(.site-nav .dock) {
		background: transparent;
		box-shadow: none;
		backdrop-filter: none;
	}

	.night-page :global(.site-nav .wordmark) {
		gap: 0.7rem;
		font-size: clamp(1.1rem, 1.65vw, 1.5rem);
	}

	.night-page :global(.site-nav .moon) {
		width: 1.15em;
		height: 1.15em;
	}

	.night-page :global(.site-nav .moon::after) {
		content: '';
		position: absolute;
		top: 0.09em;
		right: 0.12em;
		width: 0.39em;
		aspect-ratio: 1;
		rotate: 20deg;
		background: var(--nav-moon);
		clip-path: polygon(50% 0, 62% 36%, 100% 50%, 62% 64%, 50% 100%, 38% 64%, 0 50%, 38% 36%);
	}

	.night-page :global(.site-nav .links a),
	.night-page :global(.site-nav .locale-trigger) {
		font-size: 0.875rem;
		font-weight: 650;
		letter-spacing: 0.025em;
	}

	@media (min-width: 48rem) {
		.night-page :global(.site-nav .links ul) {
			gap: clamp(0.25rem, 1.4vw, 1.75rem);
		}

		.night-page :global(.site-nav .locale) {
			margin-left: 1vw;
			padding-left: 1.55vw;
			background: linear-gradient(color-mix(in oklab, currentColor 30%, transparent) 0 0) left center / 1px 40% no-repeat;
		}
	}

	.dawn-line {
		position: absolute;
		bottom: 0;
		width: 1px;
		height: 60svh;
		pointer-events: none;
	}

	.skip-link {
		position: fixed;
		z-index: 5;
		top: 0.75rem;
		left: 50%;
		translate: -50% -200%;
		padding: 0.5rem 1rem;
		border-radius: 999px;
		background: var(--color-butter);
		color: var(--color-night);
		font-weight: 600;
	}

	.skip-link:focus-visible {
		translate: -50% 0;
	}

	.menu-button,
	.menu-close {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 999px;
		color: inherit;
		cursor: pointer;
	}

	.menu-button,
	.menu-close {
		transition: color var(--dur-hover) ease;
	}

	/* From 48rem the pages are inline in the bar, so the overlay (which only lists them) has no button */
	@media (min-width: 48rem) {
		.menu-button {
			display: none;
		}
	}

	.menu-button:hover,
	.menu-close:hover {
		color: var(--color-butter);
	}

	/* While the overlay is open its close button stands in this place: the trigger steps back (opacity, not visibility, so
	   the dialog can hand focus back to it on close) */
	.menu-button.is-open {
		opacity: 0;
	}

	.menu-icon,
	.menu-icon::after {
		display: block;
		width: 1.4rem;
		height: 2px;
		border-radius: 2px;
		background: currentColor;
	}

	.menu-icon {
		position: relative;
		translate: 0 -4px;
	}

	.menu-icon::after {
		content: '';
		position: absolute;
		width: 0.95rem;
		right: 0;
		top: 8px;
	}

	.close-icon {
		position: relative;
		width: 1.4rem;
		height: 1.4rem;
	}

	.close-icon::before,
	.close-icon::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 0;
		width: 100%;
		height: 2px;
		border-radius: 2px;
		background: currentColor;
		rotate: 45deg;
	}

	.close-icon::after {
		rotate: -45deg;
	}

	/* Menu overlay --------------------------------------------------------------------------------------------- */

	.menu {
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		/* Opaque night ink with a low dusk glow; the blur keeps any light that shows through from forming shapes */
		background:
			radial-gradient(110% 55% at 85% -10%, color-mix(in oklab, var(--color-dusk) 70%, transparent), transparent 70%),
			color-mix(in oklab, var(--color-ink) 97%, transparent);
		backdrop-filter: blur(1.25rem) saturate(0.7);
		color: var(--color-cream);
		--focus-halo: color-mix(in oklab, var(--color-butter) 55%, transparent);
	}

	.menu::backdrop {
		background: transparent;
	}

	.menu-inner {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: 100%;
		/* clear of the close button's row on top */
		padding: calc(2 * var(--nav-pad-y) + 2.75rem) clamp(var(--page-gutter), 8vw, 8rem) clamp(1.25rem, 4vh, 3rem);
	}

	/* Centered in the room left; auto margins never go negative, so on short screens it starts at the top and scrolls */
	.menu-body {
		margin-block: auto;
	}

	/* Exactly where the menu button sits in the nav bar */
	.menu-close {
		position: absolute;
		top: var(--nav-pad-y);
		right: var(--page-gutter);
	}

	/* Pages: the primary navigation, set like MobileMenu's (display face, large, the bar's swash under the current one) */
	.menu-pages ul {
		display: grid;
		gap: clamp(0rem, 1vh, 0.75rem);
	}

	.menu-pages a {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 3.5rem;
		font-family: var(--font-display);
		font-size: clamp(2.75rem, min(14vw, 10vh), 5.5rem);
		font-weight: 900;
		line-height: 1;
		letter-spacing: var(--tracking-wordmark);
		transition: color var(--dur-hover) ease;
	}

	.menu-pages a::after {
		content: '';
		position: absolute;
		left: -0.05em;
		right: -0.1em;
		bottom: -0.1em;
		height: 0.2em;
		background: var(--color-butter);
		mask: var(--ink-underline) center / 100% 100% no-repeat;
		scale: 0 1;
		transform-origin: left;
		transition: scale var(--dur-state) var(--ease-settle);
	}

	.menu-pages a[aria-current]::after {
		scale: 1 1;
	}

	.menu-pages a:hover {
		color: var(--color-butter);
	}

	/* Keyboard focus: the swash at full strength, heavier than the current page's, and a soft light, not a box */
	.menu-pages a:focus-visible {
		outline: none;
		color: var(--color-butter);
		filter: drop-shadow(0 0 0.5rem var(--focus-halo));
	}

	.menu-pages a:focus-visible::after {
		scale: 1 1;
		height: 0.26em;
	}

	@media (prefers-reduced-motion: no-preference) {
		.menu[open] {
			animation: menu-in var(--dur-state) var(--ease-settle);
		}

		/* the pages rise in one after another (as in MobileMenu) */
		.menu[open] li {
			animation: menu-rise var(--dur-reveal) var(--ease-settle) both;
			animation-delay: calc(60ms + var(--i) * 35ms);
		}
	}

	@keyframes menu-in {
		from {
			opacity: 0;
		}
	}

	@keyframes menu-rise {
		from {
			opacity: 0;
			translate: 0 0.75rem;
		}
	}
</style>
