<!--
	@component
	The radio, one variant (`wide` | `tall`, geometry in layout.ts). Radio.svelte renders both and CSS shows one (no hydration
	shift); the hidden one is `display: none`: out of tab order and a11y tree.

	An ink body (RadioBody.svelte) whose dial glass is the light of the scene: a low ember until a station is tuned, then it lights up
	butter with ink print on it. Layers, back to front: body → glass → slide-rule scale with one mark per station (SVG, body px) →
	needle → station on the glass → dial (transparent range input) → display strip (snippet) → preset keys → knobs.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import BrandIcon from './BrandIcon.svelte';
	import RadioBody from './RadioBody.svelte';
	import StationContent from './StationContent.svelte';
	import { RADIO_LAYOUT, keySlots, toPercent, type Knob, type RadioLayout, type Rect } from './layout.ts';
	import { DIAL_MAX, type Station } from './stations.ts';

	interface Props {
		variant: 'wide' | 'tall';
		stations: readonly Station[];
		/** Dial value 0…DIAL_MAX. */
		dial: number;
		/** Station under the needle right now (live while dragging). */
		tuned: Station | null;
		/** Committed station (pressed key). */
		selected: Station | null;
		/** Needle follows the pointer without easing. */
		dragging: boolean;
		reduced: boolean;
		/** Music volume 0…1 (turns the left knob). */
		volume: number;
		/** The selected station's song is playing. */
		playing: boolean;
		onpreset: (station: Station) => void;
		ondialinput: (value: number) => void;
		ondialcommit: () => void;
		ondialkey: (event: KeyboardEvent) => void;
		strip: Snippet<['wide' | 'tall']>;
		/** Song controls, shown next to the song title on the glass. */
		song: Snippet<[Station]>;
	}

	let { variant, stations, dial, tuned, selected, dragging, reduced, volume, playing, onpreset, ondialinput, ondialcommit, ondialkey, strip, song }: Props = $props();

	const layout: RadioLayout = $derived(RADIO_LAYOUT[variant]);
	const slots = $derived(keySlots(layout, stations.length));
	const pct = (rect: Rect) => toPercent(layout, rect);

	const xAt = (position: number) => layout.needle.x0 + position * (layout.needle.x1 - layout.needle.x0);

	/** The needle box at dial 0; it slides by a transform (percent of its own width), never by layout. */
	const needleBox = $derived(pct({ x: layout.needle.x0 - layout.needle.w / 2, y: layout.needle.top, w: layout.needle.w, h: layout.needle.h }));
	const needleShift = $derived(((dial / DIAL_MAX) * (layout.needle.x1 - layout.needle.x0) * 100) / layout.needle.w);

	/** Printed rule with a minor tick every 2 % of the dial, a longer one every 10 %. */
	const scale = $derived.by(() => {
		const { rule, minorTick } = layout.scale;
		const ticks: string[] = [];
		for (let step = 0; step <= 50; step++) {
			const x = xAt(step / 50).toFixed(1);
			ticks.push(`M${x} ${rule - (step % 5 === 0 ? minorTick * 1.7 : minorTick)}V${rule}`);
		}
		return { ticks: ticks.join(''), rule: `M${layout.needle.x0 - 30} ${rule}H${layout.needle.x1 + 30}` };
	});

	const stationMarks = $derived(
		stations.map((station) => {
			const x = xAt(station.position);
			const { rule, markTop } = layout.scale;
			return { station, tick: `M${x} ${markTop}V${rule + 8}` };
		})
	);

	const knobs = $derived([
		{ id: 'volume', knob: layout.knobs.volume, angle: volume * 300 - 150 },
		{ id: 'tuning', knob: layout.knobs.tuning, angle: (dial / DIAL_MAX) * 300 - 150 }
	]);
	const knobBox = (knob: Knob) => pct({ x: knob.cx - knob.r, y: knob.cy - knob.r, w: knob.r * 2, h: knob.r * 2 });
</script>

<div class={['set', `set-${variant}`, tuned && 'is-lit']} style:aspect-ratio="{layout.size.w} / {layout.size.h}">
	<RadioBody {variant} />
	<div
		class="light"
		style:left={pct(layout.dialGlass).left}
		style:top={pct(layout.dialGlass).top}
		style:width={pct(layout.dialGlass).width}
		style:height={pct(layout.dialGlass).height}
	></div>

	<!-- Printed slide-rule scale on the glass -->
	<svg class="layer scale" viewBox="0 0 {layout.size.w} {layout.size.h}" aria-hidden="true">
		<path d={scale.rule} class="scale-rule" />
		<path d={scale.ticks} class="scale-ticks" />
		{#each stationMarks as mark (mark.station.id)}
			<g class={['mark', tuned?.id === mark.station.id && 'on']}>
				<path d={mark.tick} class="mark-tick" />
			</g>
		{/each}
	</svg>

	<!-- Needle -->
	<div
		class={['needle', (dragging || reduced) && 'instant']}
		style:left={needleBox.left}
		style:top={needleBox.top}
		style:width={needleBox.width}
		style:height={needleBox.height}
		style:translate="{needleShift}% 0"
	></div>

	<!-- Big station glyph, song, live content on the glass. The name is said once, by the glyph (sr-only text here); the handle
	     is on the display strip below. -->
	<div
		class="glass"
		style:left={pct(layout.glassContent).left}
		style:top={pct(layout.glassContent).top}
		style:width={pct(layout.glassContent).width}
		style:height={pct(layout.glassContent).height}
	>
		{#if tuned}
			{#key tuned.id}
				<div class="glass-station">
					<BrandIcon id={tuned.id} class="glass-logo" />
					<div class="glass-text">
						<p class="sr-only">{tuned.name}</p>
						{#if tuned.track}
							<div class={['glass-song', playing && tuned.id === selected?.id && 'on']}>
								{@render song(tuned)}
								<span class="glass-song-title"><span class="glass-note" aria-hidden="true">♪</span> {tuned.track.title}</span>
							</div>
						{/if}
						{#if tuned.id === 'youtube' || tuned.id === 'github'}
							<p class="glass-content">
								<svelte:boundary>
									<StationContent kind={tuned.id} />
									{#snippet pending()}<span class="font-mono" aria-hidden="true">· · ·</span>{/snippet}
									{#snippet failed()}{/snippet}
								</svelte:boundary>
							</p>
						{/if}
					</div>
				</div>
			{/key}
		{:else}
			<p class="glass-idle font-mono">{m.home_radio_glass_idle()}</p>
		{/if}
	</div>

	<!-- Tuning dial: a real slider over the glass; its focus ring is drawn around the glass -->
	<input
		type="range"
		class="dial"
		min="0"
		max={DIAL_MAX}
		step="1"
		value={dial}
		aria-label={m.home_radio_dial_label()}
		aria-valuetext={tuned ? `${tuned.name} ${tuned.frequency}` : m.home_radio_dial_static()}
		style:left={pct(layout.dialGlass).left}
		style:top={pct(layout.dialGlass).top}
		style:width={pct(layout.dialGlass).width}
		style:height={pct(layout.dialGlass).height}
		oninput={(event) => ondialinput(event.currentTarget.valueAsNumber)}
		onchange={ondialcommit}
		onkeydown={ondialkey}
	/>
	<div
		class="glass-focus"
		style:left={pct(layout.dialGlass).left}
		style:top={pct(layout.dialGlass).top}
		style:width={pct(layout.dialGlass).width}
		style:height={pct(layout.dialGlass).height}
	></div>

	<!-- Display strip -->
	<div
		class="strip"
		style:left={pct(layout.displayStrip).left}
		style:top={pct(layout.displayStrip).top}
		style:width={pct(layout.displayStrip).width}
		style:height={pct(layout.displayStrip).height}
	>
		{@render strip(variant)}
	</div>

	<!-- Preset keys -->
	<div class="keys" role="group" aria-label={m.home_radio_presets_label()}>
		{#each stations as station, index (station.id)}
			{@const slot = pct(slots[index])}
			{@const down = selected?.id === station.id}
			<button
				type="button"
				class={['key', down && 'down']}
				style:left={slot.left}
				style:top={slot.top}
				style:width={slot.width}
				style:height={slot.height}
				aria-pressed={down}
				aria-label={m.home_radio_preset_label({ name: station.name })}
				onclick={() => onpreset(station)}
			>
				<span class="key-face">
					<BrandIcon id={station.id} class="key-logo" />
					<span class="key-name" aria-hidden="true">{station.name}</span>
				</span>
			</button>
		{/each}
	</div>

	{#each knobs as { id, knob, angle } (id)}
		{@const box = knobBox(knob)}
		<div
			class={['knob', (dragging || reduced) && 'instant']}
			style:left={box.left}
			style:top={box.top}
			style:width={box.width}
			style:height={box.height}
			style:rotate="{angle}deg"
			aria-hidden="true"
		>
			<svg viewBox="0 0 100 100">
				<circle cx="50" cy="50" r="48" fill="#0b0b0c" stroke="var(--color-ochre)" stroke-width="2" stroke-dasharray="3 3.03" opacity="0.8" />
				<circle cx="50" cy="50" r="39" fill="#1b1916" stroke="var(--color-ochre)" stroke-width="1.6" />
				<path d="M50 15v17" stroke="var(--color-butter)" stroke-width="5" stroke-linecap="round" />
			</svg>
		</div>
	{/each}
</div>

<style>
	.set {
		position: relative;
		width: 100%;
		container: radio / inline-size;
		--print: var(--color-cream);
		/* Glass type in cqw; the tall radio is drawn ~2.3× smaller, hence larger factors */
		--logo: 8.4cqw;
		/* supporting glass labels never below 12px */
		--small: max(0.75rem, 1.35cqw);
	}

	.set-tall {
		--logo: 13cqw;
		--small: max(0.75rem, 2.9cqw);
	}

	/* Lit glass: everything printed on it turns to ink */
	.is-lit {
		--print: #1c1810;
	}

	.light {
		position: absolute;
		border-radius: 1.1cqw;
		overflow: hidden;
		background: radial-gradient(90% 120% at 50% 100%, color-mix(in oklab, var(--color-ochre) 30%, var(--color-ink)), var(--color-ink));
	}

	.light::before {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(120% 140% at 42% 12%, #ffe9ae, var(--color-butter) 48%, var(--color-ochre) 118%);
		opacity: 0;
		transition: opacity 0.45s ease;
	}

	.is-lit .light::before {
		opacity: 1;
	}

	/* The tall glass content box runs under the painted bezel on its right: keep the song row (and its ellipsis) inside the glass */
	.set-tall .glass {
		padding-inline: 0.25rem 0.9rem;
	}

	.layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	/* Slide-rule scale printed on the glass */
	.scale {
		color: var(--print);
		transition: color 0.45s ease;
	}

	.scale-rule,
	.scale-ticks,
	.mark-tick {
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
	}

	.scale-rule {
		stroke-width: 2;
		opacity: 0.4;
	}

	.scale-ticks {
		stroke-width: 1.6;
		opacity: 0.3;
	}

	.mark {
		opacity: 0.55;
		transition: opacity 0.3s;
	}

	.mark-tick {
		stroke-width: 3;
	}

	.mark.on {
		opacity: 1;
	}

	/* Needle: eased slide with a small overshoot, instant while dragging or under reduced motion */
	.needle {
		position: absolute;
		pointer-events: none;
		border-radius: 1cqw;
		background: linear-gradient(90deg, transparent 30%, #b3321c 30% 70%, transparent 70%);
		transition: translate 0.75s cubic-bezier(0.34, 1.45, 0.52, 1);
	}

	.knob {
		position: absolute;
		pointer-events: none;
		transition: rotate 0.75s cubic-bezier(0.34, 1.45, 0.52, 1);
	}

	.instant {
		transition: none;
	}

	/* Above the dial slider but pointer-transparent, except for its links and controls */
	.glass {
		position: absolute;
		z-index: 1;
		display: grid;
		/* one column the size of the glass, so a long song title ellipsizes inside it instead of growing the track */
		grid-template-columns: minmax(0, 1fr);
		place-items: center;
		pointer-events: none;
		color: var(--print);
	}

	.glass-station {
		display: flex;
		align-items: center;
		gap: calc(var(--logo) * 0.3);
		max-width: 100%;
		animation: tune-in 0.45s ease-out;
	}

	.glass :global(.glass-logo) {
		flex: none;
		width: var(--logo);
		height: var(--logo);
	}

	.glass-text {
		display: grid;
		gap: 0.15em;
		min-width: 0;
	}

	/* Clickable over the dial */
	.glass-song {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		margin: 0.15em 0 0;
		font-size: var(--small);
		color: inherit;
		pointer-events: auto;
	}

	/* the inline-end padding keeps the italic overhang of the last letter inside the clip box */
	.glass-song-title {
		min-width: 0;
		padding-inline-end: 0.2em;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-style: italic;
	}

	.glass-note {
		display: inline-block;
		font-style: normal;
		opacity: 0.6;
		transition: opacity 0.3s;
	}

	.glass-song.on .glass-note {
		opacity: 1;
	}

	/* StationContent; links stay clickable over the dial */
	.glass-content {
		display: flex;
		align-items: baseline;
		gap: 0.45rem;
		min-width: 0;
		margin: 0.2em 0 0;
		font-size: var(--small);
		color: inherit;
		pointer-events: auto;
	}

	.glass-idle {
		margin: 0;
		max-width: 80%;
		font-size: var(--small);
		letter-spacing: 0.12em;
		text-align: center;
		color: color-mix(in oklab, var(--color-cream) 88%, transparent);
	}

	@keyframes tune-in {
		0% {
			opacity: 0;
		}
		35% {
			opacity: 0.6;
		}
		50% {
			opacity: 0.25;
		}
		100% {
			opacity: 1;
		}
	}

	/* Invisible but focusable */
	.dial {
		position: absolute;
		margin: 0;
		appearance: none;
		background: transparent;
		opacity: 0;
		cursor: ew-resize;
		touch-action: pan-y;
	}

	.dial::-webkit-slider-thumb {
		appearance: none;
		width: 2rem;
		height: 100%;
	}

	.dial::-moz-range-thumb {
		width: 2rem;
		height: 100%;
		border: 0;
		background: transparent;
	}

	.glass-focus {
		position: absolute;
		pointer-events: none;
		border-radius: 1.6cqw;
	}

	.set:has(.dial:focus-visible) .glass-focus {
		outline: 2px solid var(--color-butter);
		outline-offset: 3px;
	}

	/* Display strip: the handle ellipsizes ~12px inside the painted window */
	.strip {
		position: absolute;
		display: grid;
		align-content: center;
		padding: 0 0.75rem;
		color: var(--color-cream);
	}

	/* Preset keys: dark keys with a rim of light; the pressed one is lit from inside */
	.key {
		position: absolute;
		container: key / inline-size;
		color: var(--color-cream);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.key-face {
		position: absolute;
		inset: 4% 3% 8%;
		display: grid;
		place-items: center;
		align-content: center;
		gap: 6%;
		border-radius: 14%;
		background: linear-gradient(to bottom, #2b2721, #191714);
		box-shadow:
			inset 0 0 0 1px color-mix(in oklab, var(--color-ochre) 42%, transparent),
			0 0.35cqw 0 0 #060606,
			0 0.6cqw 0 0 color-mix(in oklab, var(--color-ochre) 24%, var(--color-ink));
		transition:
			translate 0.12s ease-out,
			background-color var(--dur-hover) ease,
			color var(--dur-hover) ease;
	}

	.key:hover:not(.down) {
		color: var(--color-butter);
	}

	.key:active .key-face {
		translate: 0 4%;
	}

	.key.down .key-face {
		translate: 0 5%;
		background: radial-gradient(110% 120% at 50% 20%, #ffe9ae, var(--color-butter) 60%, var(--color-ochre) 130%);
		color: var(--color-ink);
		box-shadow: 0 0 2.4rem color-mix(in oklab, var(--color-butter) 45%, transparent);
	}

	.key:focus-visible {
		outline: 2px solid var(--color-butter);
		outline-offset: 2px;
		border-radius: 14%;
	}

	.key :global(.key-logo) {
		width: min(46cqw, 3rem);
		height: min(46cqw, 3rem);
	}

	.key-name {
		display: none;
		font-size: 0.75rem;
		font-weight: 650;
		line-height: 1;
		white-space: nowrap;
	}

	@container key (min-width: 5.5rem) {
		.key :global(.key-logo) {
			width: 36cqw;
			height: 36cqw;
		}

		.key-name {
			display: block;
		}
	}
</style>
