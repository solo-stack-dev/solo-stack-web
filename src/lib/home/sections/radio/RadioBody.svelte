<!--
	@component
	The radio's body as ink: one dark shape with a thin rim of light, drawn from the geometry in ./layout.ts (body px). A slight
	displacement gives the lines a dry brush edge like the painted silhouettes. Static, no images.
-->
<script lang="ts">
	import { RADIO_LAYOUT, type Rect } from './layout.ts';

	let { variant }: { variant: 'wide' | 'tall' } = $props();

	const layout = $derived(RADIO_LAYOUT[variant]);
	const w = $derived(layout.size.w);
	const h = $derived(layout.size.h);
	/** Bottom of the case; the feet stand below it. */
	const floor = $derived(h - 56);

	const shell = $derived(
		`M8 150 Q8 48 128 34 Q${w / 2} ${variant === 'wide' ? -14 : 0} ${w - 128} 34 Q${w - 8} 48 ${w - 8} 150 L${w - 8} ${floor - 120} Q${w - 10} ${floor - 6} ${w - 130} ${floor} L130 ${floor} Q10 ${floor - 6} 8 ${floor - 120} Z`
	);
	const feet = $derived([w * 0.08, w * 0.92 - 130]);

	const GRILLE: Rect = { x: 104, y: 122, w: 392, h: 574 };
	const frames = $derived([
		{ rect: layout.dialGlass, gap: 20, r: 34 },
		{ rect: layout.displayStrip, gap: 12, r: 20 },
		{ rect: layout.keyBank, gap: 12, r: 26 }
	]);
</script>

<svg class="body" viewBox="0 0 {w} {h}" aria-hidden="true">
	<defs>
		<linearGradient id="radio-ink-{variant}" x2="0" y2="1">
			<stop offset="0" stop-color="#221f1a" />
			<stop offset="0.35" stop-color="#161513" />
			<stop offset="1" stop-color="#0e0f10" />
		</linearGradient>
		<linearGradient id="radio-rim-{variant}" x2="0.25" y2="1">
			<stop offset="0" stop-color="#fcd772" />
			<stop offset="0.3" stop-color="#e2a93b" stop-opacity="0.9" />
			<stop offset="0.7" stop-color="#e2a93b" stop-opacity="0.35" />
			<stop offset="1" stop-color="#e2a93b" stop-opacity="0.6" />
		</linearGradient>
		<pattern id="radio-grille-{variant}" width="22" height="22" patternUnits="userSpaceOnUse">
			<circle cx="6" cy="6" r="4.2" fill="#070707" />
			<circle cx="17" cy="17" r="4.2" fill="#070707" />
			<path d="M3.4 9.2A4.2 4.2 0 0 0 9.4 8.4M14.4 20.2A4.2 4.2 0 0 0 20.4 19.4" fill="none" stroke="#e2a93b" stroke-width="1.4" opacity="0.6" />
		</pattern>
		<filter id="radio-brush-{variant}" x="-2%" y="-2%" width="104%" height="104%">
			<feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="2" seed="6" />
			<feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" />
		</filter>
	</defs>
	<g filter="url(#radio-brush-{variant})">
		{#each feet as x (x)}
			<path d="M{x} {floor - 10}h130l-14 62h-102z" fill="#0b0b0c" />
		{/each}
		<path d={shell} fill="url(#radio-ink-{variant})" stroke="url(#radio-rim-{variant})" stroke-width="5" />
		{#if variant === 'wide'}
			<rect
				x={GRILLE.x}
				y={GRILLE.y}
				width={GRILLE.w}
				height={GRILLE.h}
				rx="56"
				fill="url(#radio-grille-{variant})"
				stroke="url(#radio-rim-{variant})"
				stroke-width="3"
			/>
		{/if}
		{#each frames as { rect, gap, r } (rect)}
			<rect
				x={rect.x - gap}
				y={rect.y - gap}
				width={rect.w + 2 * gap}
				height={rect.h + 2 * gap}
				rx={r}
				fill="#0a0a0b"
				stroke="url(#radio-rim-{variant})"
				stroke-width="3"
			/>
		{/each}
	</g>
</svg>

<style>
	.body {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
