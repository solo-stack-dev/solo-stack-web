<!--
	@component
	The radio: every key is one of the owner's profiles, every station plays its own song. An ink radio on one ground line; the dial
	glass is the light of the scene (RadioSet.svelte) and lights up the night behind it once a station is tuned. The horizon behind it is
	the music: a waveform that is quiet until a song plays.

	- Audio never autoplays. Tuning (key, dial release, keyboard step) is the gesture that calls `audio.unlock()` and starts the song.
	  `sound.ts` is a lazy chunk, prefetched near the viewport. One `<audio preload="none">` plays the tuned station, so a song downloads
	  only when tuned. Stations without a song are silent.
	- Leaving the viewport pauses; it never resumes on return (that would be autoplay).
	- `--radio-pulse` (0…1): loudness, written by the waveform; the light follows it. Never written when idle or under reduced motion.
	- Reduced motion: needle and knob jump, no pulse, static waveform frame.
	- Every station is also a plain link (StationList.svelte), the accessible and no-JS fallback.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { audio } from '#lib/home/shared/audio.svelte.ts';
	import { inView, reducedMotion } from '#lib/home/shared/motion.svelte.ts';
	import groundLine from '#lib/blog/assets/ink-ground.svg?url';
	import BrandIconSprite from './BrandIconSprite.svelte';
	import StationList from './StationList.svelte';
	import RadioSet from './RadioSet.svelte';
	import Waveform from './Waveform.svelte';
	import { RADIO_LAYOUT } from './layout.ts';
	import { DIAL_IDLE, STATIONS, dialValue, nearestStation, stationAt, type Station } from './stations.ts';
	import type { PlayerGraph } from './sound.ts';

	let section: HTMLElement;
	let player = $state<HTMLAudioElement>();

	let dial = $state(DIAL_IDLE);
	let dragging = $state(false);
	/** Station whose key is down (committed by a key, a keyboard step, or releasing the dial). */
	let selected = $state.raw<Station | null>(null);
	const tuned = $derived(stationAt(dial));

	let playing = $state(false);
	let volume = $state(0.8);
	let graph = $state.raw<PlayerGraph | null>(null);
	const reduced = $derived(reducedMotion.current);

	// Lazy Web Audio module (static burst, player graph)
	let soundModule: Promise<typeof import('./sound.ts')> | null = null;
	const loadSound = () => (soundModule ??= import('./sound.ts'));

	/** Short static burst. `audio.unlock()` runs synchronously inside the gesture handler that calls this. */
	function crackle() {
		const context = audio.unlock();
		void loadSound().then(({ playStatic }) => {
			if (audio.output) playStatic(context, audio.output);
		});
	}

	/** Commit a station (inside a user gesture): its song starts, any other song stops. */
	function select(station: Station) {
		const changed = station.id !== selected?.id;
		selected = station;
		if (!player) return;
		if (changed) {
			player.pause();
			if (station.track) player.src = station.track.src;
			else {
				player.removeAttribute('src');
				player.load();
			}
		}
		if (station.track && (changed || player.paused)) void start();
	}

	/** Start the loaded song. `audio.unlock()` runs synchronously in the gesture that called this. */
	async function start() {
		if (!player?.getAttribute('src')) return;
		const context = audio.unlock();
		const { connectPlayer } = await loadSound();
		if (!audio.output) return;
		graph = connectPlayer(player, context, audio.output, volume);
		try {
			await player.play();
		} catch {
			playing = false;
		}
	}

	function onpreset(station: Station) {
		if (selected?.id !== station.id) crackle();
		dial = dialValue(station);
		select(station);
	}

	let lastLive: Station | null = null;
	function ondialinput(value: number) {
		dragging = true;
		dial = value;
		const live = stationAt(value);
		if (live && live.id !== lastLive?.id) crackle();
		// Off the committed station: its song stops like a real radio losing the signal
		if (live?.id !== selected?.id && playing) player?.pause();
		lastLive = live;
	}

	function ondialcommit() {
		dragging = false;
		const station = nearestStation(dial);
		if (station.id !== tuned?.id) crackle();
		dial = dialValue(station);
		lastLive = station;
		select(station);
	}

	/** Keyboard: arrows/Page keys step station by station, Home/End jump to the ends. */
	function ondialkey(event: KeyboardEvent) {
		const current = STATIONS.findIndex((station) => station.id === selected?.id);
		let next: number | null = null;
		if (event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'PageUp') next = Math.min(STATIONS.length - 1, current + 1);
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'PageDown') next = Math.max(0, current < 0 ? 0 : current - 1);
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = STATIONS.length - 1;
		if (next === null) return;
		event.preventDefault();
		onpreset(STATIONS[next]);
	}

	function togglePlay() {
		if (playing) player?.pause();
		else void start();
	}

	function setVolume(value: number) {
		volume = value;
		graph?.setVolume(value);
	}

	function setPulse(level: number) {
		section?.style.setProperty('--radio-pulse', level.toFixed(3));
	}

	const wide = RADIO_LAYOUT.wide;
	const tall = RADIO_LAYOUT.tall;
</script>

<section
	bind:this={section}
	id="radio"
	data-night-hour
	class={['radio', tuned && 'is-lit']}
	aria-labelledby="home-radio-title"
	style:--ground-line={`url("${groundLine}")`}
	style:--aspect-wide={wide.size.h / wide.size.w}
	style:--aspect-tall={tall.size.h / tall.size.w}
	{@attach inView((visible) => {
		if (visible) return;
		if (playing) player?.pause();
		// The next tuning gesture resumes it through `audio.unlock()`.
		void audio.suspend();
	})}
	{@attach inView((near) => near && void loadSound(), { rootMargin: '50% 0px', once: true })}
>
	<BrandIconSprite stations={STATIONS} />

	<header class="home-frame">
		<h2 id="home-radio-title" class="night-heading">{m.home_radio_title()}</h2>
		<p class="home-lead">{m.home_radio_intro()}</p>
	</header>

	<div class="scene">
		<div class="horizon" aria-hidden="true">
			<Waveform analyser={graph?.analyser ?? null} {playing} {reduced} onlevel={setPulse} />
		</div>
		<div class="ground" aria-hidden="true"></div>

		<div class="radio-wrap">
			<div class="variant variant-wide">
				<RadioSet
					variant="wide"
					stations={STATIONS}
					{dial}
					{tuned}
					{selected}
					{dragging}
					{reduced}
					{volume}
					{playing}
					{onpreset}
					{ondialinput}
					{ondialcommit}
					{ondialkey}
					strip={stripContent}
					song={songControls}
				/>
			</div>
			<div class="variant variant-tall">
				<RadioSet
					variant="tall"
					stations={STATIONS}
					{dial}
					{tuned}
					{selected}
					{dragging}
					{reduced}
					{volume}
					{playing}
					{onpreset}
					{ondialinput}
					{ondialcommit}
					{ondialkey}
					strip={stripContent}
					song={songControls}
				/>
			</div>
		</div>

		<StationList stations={STATIONS} />
	</div>

	<p class="sr-only" role="status">{selected ? m.home_radio_tuned_status({ name: selected.name }) : ''}</p>

	<!-- `select()` sets src, so nothing downloads before a station with a song is tuned -->
	<audio
		bind:this={player}
		preload="none"
		loop
		crossorigin="anonymous"
		onplay={() => (playing = true)}
		onpause={() => (playing = false)}
		onended={() => (playing = false)}
	></audio>
</section>

{#snippet stripContent(variant: 'wide' | 'tall')}
	<!-- Wide radio: one row in the long window. Tall radio: two short rows. -->
	<div class={['strip-body', `strip-${variant}`, !(tuned ?? selected) && 'strip-idle']}>
		{@render stripRows()}
	</div>
{/snippet}

{#snippet stripRows()}
	{@const station = tuned ?? selected}
	{#if !station}
		<div class="strip-row strip-dash-row">
			<span class="strip-dash font-mono" aria-hidden="true">— — —</span>
		</div>
		<div class="strip-row strip-sub">
			<span class="strip-hint font-mono">{m.home_radio_strip_idle()}</span>
		</div>
	{:else}
		<!-- The lower display says the handle only (the glass above shows the station's glyph); a station without a handle shows
		     its name instead. The follow disc is the primary action idiom. -->
		<p class="strip-station">
			{#if station.handle}<span class="strip-handle font-mono">{station.handle}</span>{:else}<span class="strip-name">{station.name}</span>{/if}
		</p>
		<a class="strip-follow" href={station.url} rel="me noopener" target="_blank">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h10v10M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /></svg>
			<span class="sr-only">{m.home_radio_follow_label({ platform: station.name })} {m.home_radio_opens_new_tab()}</span>
		</a>
	{/if}
{/snippet}

{#snippet songControls(station: Station)}
	<!-- Play/pause and volume on the glass, only for the committed station -->
	{#if station.id === selected?.id}
		<button type="button" class="song-button" onclick={togglePlay} aria-label={playing ? m.home_radio_pause() : m.home_radio_play()}>
			{#if playing}
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
			{:else}
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
			{/if}
		</button>
		<label class="song-volume">
			<span class="sr-only">{m.home_radio_volume()}</span>
			<input type="range" min="0" max="1" step="0.05" value={volume} oninput={(event) => setVolume(event.currentTarget.valueAsNumber)} />
		</label>
	{/if}
{/snippet}

<style>
	.radio {
		--radio-pulse: 0;
		--radio-aspect: var(--aspect-wide);
		--radio-w: min(66rem, 100cqw - 2 * var(--page-gutter), (100svh - 7rem) / var(--radio-aspect));
		position: relative;
		container-type: inline-size;
		padding-block: var(--scene-air);
	}

	.scene {
		position: relative;
		display: grid;
		justify-items: center;
		margin-top: clamp(2.5rem, 5vw, 4.5rem);
	}

	.radio-wrap {
		position: relative;
		width: var(--radio-w);
	}

	/* The dial's light on the night behind the radio: an ember, then the full light once a station is tuned */
	.radio-wrap::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -42% -34% -8%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-butter) 34%, transparent) 30%,
			color-mix(in oklab, var(--color-ochre) 16%, transparent) 60%,
			transparent
		);
		opacity: 0.42;
		transition: opacity 600ms ease;
		pointer-events: none;
	}

	.is-lit .radio-wrap::before {
		opacity: calc(0.78 + var(--radio-pulse) * 0.22);
	}

	/* The horizon of this scene is the music, from edge to edge behind the radio */
	.horizon {
		position: absolute;
		inset-inline: 0;
		top: calc(var(--radio-w) * var(--radio-aspect) * 0.2);
		height: calc(var(--radio-w) * 0.26);
		opacity: calc(0.6 + var(--radio-pulse) * 0.4);
		mask: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
		pointer-events: none;
	}

	.ground {
		position: absolute;
		left: 50%;
		bottom: -0.35rem;
		width: min(100cqw - 2 * var(--page-gutter), var(--radio-w) * 1.22);
		height: 0.8rem;
		translate: -50% 0;
		background: linear-gradient(90deg, transparent, var(--color-ochre) 30%, var(--color-ochre) 70%, transparent);
		mask: var(--ground-line) center / 100% 100% no-repeat;
		opacity: 0.75;
	}

	.variant-tall {
		display: none;
	}

	/* Station strip: idle = dashes + hint; tuned = the handle (truncates) and the follow disc at the right, one row on both radios */
	.strip-body {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		min-width: 0;
	}

	/* the follow disc sits close to the window's right end, the text gets the room */
	.strip-wide:not(.strip-idle) {
		margin-right: -1.2cqw;
	}

	.strip-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
		min-width: 0;
	}

	.strip-sub {
		justify-content: flex-end;
		font-size: 0.78rem;
		line-height: 1;
		color: color-mix(in oklab, var(--color-cream) 85%, transparent);
	}

	.strip-wide > .strip-sub {
		flex: 1 1 auto;
	}

	/* Idle on the tall radio: one centered line (no room for two) */
	.strip-tall.strip-idle {
		justify-content: center;
	}

	.strip-tall.strip-idle .strip-dash-row {
		display: none;
	}

	/* idle: cream, not butter (butter only once a station is tuned) */
	.strip-dash {
		color: color-mix(in oklab, var(--color-cream) 55%, transparent);
	}

	.strip-hint {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1;
		padding-block: 0.1em;
	}

	.strip-station {
		display: flex;
		align-items: baseline;
		flex: 1 1 auto;
		min-width: 0;
		margin: 0;
		line-height: 1.2;
		white-space: nowrap;
		animation: tune-strip 0.45s ease-out;
	}

	.strip-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		font-weight: 700;
		font-size: 0.9rem;
		color: var(--color-butter);
	}

	.strip-handle {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: 0.8rem;
		color: var(--color-cream);
	}

	/* the tall radio's short window: the handle takes the whole row up to the disc, at the 12px floor */
	.strip-tall .strip-handle {
		font-size: 0.75rem;
	}

	.strip-tall:not(.strip-idle) {
		gap: 0.375rem;
	}

	/* Follow: the butter disc (same idiom as play), 1.75rem = 28px target */
	.strip-follow {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 999px;
		background: var(--color-butter);
		color: var(--color-night);
	}

	.strip-follow:hover {
		background: var(--color-cream);
	}

	.strip-follow:focus-visible {
		outline: 2px solid var(--color-butter);
		outline-offset: 2px;
	}

	.strip-follow svg {
		width: 0.95rem;
		height: 0.95rem;
	}

	@keyframes tune-strip {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.strip-station {
			animation: none;
		}
	}

	/* Song controls on the lit glass (snippet rendered by RadioSet): ink on butter */
	.song-button {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: 2em;
		height: 2em;
		border-radius: 999px;
		background: var(--color-ink);
		color: var(--color-butter);
		cursor: pointer;
		transition: color var(--dur-hover) ease;
	}

	.song-button:hover {
		color: var(--color-cream);
	}

	.song-button:focus-visible {
		outline: 2px solid var(--color-ink);
		outline-offset: 2px;
	}

	.song-button svg {
		width: 60%;
		height: 60%;
	}

	.song-volume {
		display: flex;
		flex: none;
	}

	.song-volume input {
		width: 5rem;
		accent-color: var(--color-ink);
	}

	/* Phones: tall radio */
	@media (max-width: 39.99rem) {
		.radio {
			--radio-aspect: var(--aspect-tall);
			--radio-w: min(100cqw - 1.5rem, 26rem);
		}

		/* shorter slider on the tall glass, so the song title keeps room to show or ellipsize */
		.song-volume input {
			width: 3.5rem;
		}

		.variant-wide {
			display: none;
		}

		.variant-tall {
			display: block;
		}
	}
</style>
