<!-- The icon and short name on a scene match its shortcut in the hero. -->
<script module lang="ts">
	import Clapperboard from '@lucide/svelte/icons/clapperboard';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import Laptop from '@lucide/svelte/icons/laptop';
	import Radio from '@lucide/svelte/icons/radio';
	import { m } from '#lib/paraglide/messages.js';
	import type { SectionId } from '#lib/home/night.ts';

	export const SCENES = [
		{ id: 'making', icon: Lightbulb, short: m.home_hero_making, label: m.home_nav_section_making },
		{ id: 'night-shift', icon: Laptop, short: m.home_hero_nightshift, label: m.home_nav_section_nightshift },
		{ id: 'radio', icon: Radio, short: m.home_hero_radio, label: m.home_nav_section_radio },
		{ id: 'game', icon: Gamepad2, short: m.home_hero_game, label: m.home_nav_section_game },
		{ id: 'cinema', icon: Clapperboard, short: m.home_hero_cinema, label: m.home_nav_section_cinema }
	] as const satisfies readonly { id: SectionId; icon: typeof Lightbulb; short: () => string; label: () => string }[];
</script>

<script lang="ts">
	let { id }: { id: (typeof SCENES)[number]['id'] } = $props();
	const scene = $derived(SCENES.find((entry) => entry.id === id)!);
</script>

<span class="scene-label label" aria-hidden="true">
	<scene.icon size={19} strokeWidth={1.8} />
	{scene.short()}
	<svg width="63" height="10" viewBox="0 0 63 10" fill="currentColor">
		<path d="M0 5h55" stroke="currentColor" opacity=".55" />
		<path d="M57 0Q57 5 62 5Q57 5 57 10Q57 5 52 5Q57 5 57 0" />
	</svg>
</span>

<style>
	.scene-label {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		margin-bottom: 0.65rem;
		font-weight: 650;
		color: var(--color-butter);
		text-shadow: var(--halo-ink);
	}

	.scene-label :global(svg) {
		filter: drop-shadow(0 1px 3px var(--color-ink));
	}
</style>
