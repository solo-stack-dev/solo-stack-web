<!--
	@component
	The open air cinema: the latest full video is the only light of the scene, the mascot sits in the grass in front of it. Beside the
	screen the articles of the earlier videos, so the blog is one step away.

	- Facade: self-hosted thumbnail (./thumbnail.ts) + play button; no request to YouTube before the click.
	- First click: the consent panel (#lib/components/site/YouTubeConsent.svelte) over the thumbnail. Its button loads the
	  youtube-nocookie.com iframe with autoplay (the click is the user gesture); the light on the wall brightens.
	- No video (empty feed or offline build): the screen stays dark with the message and the channel link.
	- Dev only: `?cinema=demo` (public demo video), `?cinema=empty`.
-->
<script lang="ts">
	import { dev } from '$app/env';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, localizeHref } from '#lib/paraglide/runtime.js';
	import { formatDate, postHref, postsFor } from '#lib/blog/content.ts';
	import { getPosts } from '#lib/blog/posts.remote.ts';
	import groundLine from '#lib/blog/assets/ink-ground.svg?url';
	import YouTubeConsent from '#lib/components/site/YouTubeConsent.svelte';
	import { YOUTUBE_CHANNEL_URL } from '#lib/home/data/socials.ts';
	import type { LatestVideo } from '#lib/home/data/youtube.ts';
	import { getLatestVideo } from '#lib/home/data/youtube.remote.ts';
	import mascot from '#lib/stats/assets/stats-mascot-sitting.webp?w=700;460;300&quality=70&enhanced';
	import VideoThumbnail from './VideoThumbnail.svelte';

	/** Articles beside the screen. */
	const MORE = 3;

	const latest = $derived(await getLatestVideo());
	const posts = $derived(postsFor(await getPosts(), getLocale()));

	// Dev-only `?cinema=` preview (the feed may be empty in dev); tree-shaken from production.
	let preview = $state<string | null>(null);
	$effect(() => {
		if (dev) preview = new URLSearchParams(window.location.search).get('cinema');
	});
	const DEV_DEMO: LatestVideo = {
		id: 'jNQXAC9IVRw',
		title: 'Me at the zoo',
		url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
		publishedAt: '2005-04-24T03:31:52+00:00',
		thumbnail: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg'
	};
	const video = $derived(dev && preview === 'demo' ? DEV_DEMO : dev && preview === 'empty' ? null : latest);

	/** The article about the video on the screen, and the others. */
	const article = $derived(posts.find((post) => post.youtubeId === video?.id));
	const more = $derived(posts.filter((post) => post !== article).slice(0, MORE));

	let playing = $state(false);
	let asking = $state(false);
	let thumbnailFailed = $state(false);

	const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
</script>

<section
	id="cinema"
	data-night-hour
	class={['cinema home-frame', playing && 'is-playing']}
	aria-labelledby="home-cinema-title"
	style:--ground-line={`url("${groundLine}")`}
>
	<header class="head">
		<h2 id="home-cinema-title" class="night-heading">{m.home_cinema_title()}</h2>
		<p class="home-lead">{m.home_cinema_intro()}</p>
	</header>

	<div class="stage">
		<div class="screen">
			{#if video && playing}
				<iframe
					class="player"
					src={embedUrl(video.id)}
					title={video.title}
					allow="autoplay; encrypted-media; fullscreen; picture-in-picture; web-share"
					referrerpolicy="strict-origin-when-cross-origin"
					{@attach (element) => element.focus()}
				></iframe>
			{:else if video}
				<button type="button" class="facade" aria-label={m.home_cinema_play_label({ title: video.title })} inert={asking} onclick={() => (asking = true)}>
					{#if !thumbnailFailed}
						<VideoThumbnail id={video.id} class="thumbnail" sizes="(min-width: 64rem) min(64vw, 56rem), 94vw" loading="lazy" onerror={() => (thumbnailFailed = true)} />
					{/if}
					<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.2 5.2v13.6L19 12z" fill="currentColor" /></svg></span>
				</button>
				{#if asking}
					<YouTubeConsent onaccept={() => (playing = true)} />
				{/if}
			{:else}
				<div class="empty">
					<p>{m.home_cinema_empty()}</p>
					<a class="text-link" href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener">
						{m.home_cinema_channel_link()}<span class="sr-only"> ({m.home_cinema_new_tab()})</span>
					</a>
				</div>
			{/if}
		</div>

		<div class="ground" aria-hidden="true"></div>
		<div class="mascot" aria-hidden="true">
			<enhanced:img src={mascot} alt="" sizes="(min-width: 64rem) 17rem, 34vw" loading="lazy" decoding="async" />
		</div>

		{#if video}
			<div class="caption">
				<p class="title">{video.title}</p>
				<p class="links">
					{#if article}
						<a class="text-link" href={postHref(article)} lang={article.lang === getLocale() ? undefined : article.lang}>{m.home_cinema_article_link()}</a>
					{/if}
					<a class="text-link" href={video.url} target="_blank" rel="noopener">
						{m.home_cinema_watch_link()}<span class="sr-only"> ({m.home_cinema_new_tab()})</span>
					</a>
				</p>
			</div>
		{/if}
	</div>

	{#if more.length}
		<aside class="more" aria-labelledby="home-cinema-more">
			<h3 id="home-cinema-more">{m.home_cinema_more_title()}</h3>
			<ul>
				{#each more as post (post.slug)}
					<li>
						<a href={postHref(post)} lang={post.lang === getLocale() ? undefined : post.lang}>
							<span class="post-title">{post.title}</span>
							<span class="post-meta">{formatDate(post.publishedAt)} · {m.blog_reading_time({ minutes: post.readingMinutes })}</span>
						</a>
					</li>
				{/each}
			</ul>
			<a class="text-link" href={localizeHref('/blog')}>{m.home_cinema_all_link()}</a>
		</aside>
	{/if}
</section>

<style>
	.cinema {
		position: relative;
		display: grid;
		gap: clamp(2.5rem, 5vw, 4.5rem) clamp(2rem, 4.5vw, 5rem);
		padding-block: var(--scene-air);
	}

	/* The screen's light on the night around it: the one light of this scene */
	.stage {
		position: relative;
		min-width: 0;
		isolation: isolate;
	}

	.stage::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -30% -28% 0;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-butter) 26%, transparent) 38%,
			color-mix(in oklab, var(--color-ochre) 12%, transparent) 62%,
			transparent
		);
		opacity: 0.8;
		pointer-events: none;
		transition: opacity 900ms ease;
	}

	.is-playing .stage::before {
		opacity: 1;
	}

	.screen {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: clamp(0.5rem, 1vw, 0.875rem);
		background: var(--color-ink);
	}

	.facade {
		position: absolute;
		inset: 0;
		width: 100%;
		cursor: pointer;
	}

	.facade :global(.thumbnail),
	.player {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		object-fit: cover;
	}

	.play {
		position: absolute;
		inset: 0;
		margin: auto;
		display: grid;
		place-items: center;
		width: clamp(4rem, 7.5vw, 6.5rem);
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--color-butter);
		color: var(--color-ink);
		box-shadow:
			0 0 0 0.4rem color-mix(in oklab, var(--color-ink) 45%, transparent),
			var(--glow-lg);
		transition:
			background-color var(--dur-hover),
			scale var(--dur-state) var(--ease-settle);
	}

	.play svg {
		width: 46%;
	}

	.facade:hover .play {
		background: var(--color-cream);
		scale: 1.06;
	}

	.facade:focus-visible {
		outline: 3px solid var(--color-butter);
		outline-offset: -3px;
	}

	.empty {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.75rem;
		font-size: 1.25rem;
	}

	/* The mascot sits on the ground line in front of the screen's corner, looking up at the picture */
	.mascot {
		position: absolute;
		left: -2.5%;
		bottom: 0;
		width: clamp(7.5rem, 27%, 16.5rem);
		pointer-events: none;
	}

	.mascot :global(img) {
		display: block;
		width: 100%;
		height: auto;
	}

	.caption {
		padding-left: calc(clamp(7.5rem, 27%, 16.5rem) + 0.5rem);
		padding-top: clamp(1.25rem, 2.4vw, 2rem);
		min-height: clamp(6rem, 11vw, 9rem);
	}

	.title {
		font-size: clamp(1.1875rem, 1.9vw, 1.75rem);
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
		margin-top: 0.35rem;
	}

	.text-link {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 600;
		color: var(--color-butter);
		text-decoration: underline;
		text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.32em;
		transition: text-decoration-color var(--dur-hover);
	}

	.text-link:hover {
		text-decoration-color: currentColor;
	}

	.cinema a:focus-visible {
		outline: 2px solid var(--color-butter);
		outline-offset: 4px;
		border-radius: 0.3em;
	}

	.ground {
		position: absolute;
		left: -4%;
		right: 0;
		bottom: 0.55rem;
		height: 0.7rem;
		background: linear-gradient(90deg, var(--color-ochre), color-mix(in oklab, var(--color-ochre) 25%, transparent) 55%, transparent 80%);
		mask: var(--ground-line) center / 100% 100% no-repeat;
		scale: -1 1;
		opacity: 0.8;
	}

	/* Articles: words on paper, no cards */
	.more h3 {
		font-size: 1rem;
		font-weight: 600;
		color: var(--muted-foreground);
	}

	.more ul {
		margin-block: 0.5rem 0.75rem;
	}

	.more li {
		border-bottom: 1px solid var(--border);
	}

	.more li a {
		display: block;
		padding-block: 1.15rem;
	}

	.post-title {
		display: block;
		font-size: clamp(1.125rem, 1.45vw, 1.3125rem);
		font-weight: 650;
		line-height: 1.25;
		letter-spacing: -0.015em;
		text-wrap: balance;
		transition: color var(--dur-hover);
	}

	.more li a:hover .post-title {
		color: var(--color-butter);
	}

	.post-meta {
		display: block;
		margin-top: 0.45rem;
		font-size: 0.9375rem;
		color: var(--muted-foreground);
	}

	@media (min-width: 64rem) {
		.cinema {
			grid-template-columns: minmax(0, 1fr) minmax(0, 21rem);
			column-gap: clamp(2.5rem, 4.5vw, 5rem);
		}

		/* heading over the screen, its line over the articles */
		.head {
			grid-column: 1 / -1;
			display: grid;
			grid-template-columns: subgrid;
			align-items: end;
		}
	}

	@media (max-width: 40rem) {
		.screen {
			/* edge to edge: the picture is as large as the phone allows */
			margin-inline: calc(var(--page-gutter) * -1);
			border-radius: 0;
		}

		.mascot {
			left: -4%;
		}
	}
</style>
