/* oxlint-disable no-console -- CLI tool that reports what it wrote */
// Builds the footer's ink print of the owner (../assets/sunrise-portrait.webp). The source is the owner photo outside the repo.
//
// Crop head and shoulders, key out the butter backdrop, luminance → ink density (dark mids), then print as a duotone: snap to a few flat
// levels, the light ones in ochre and burnt ochre, the darkest in anthracite, dither with the shared paper grain, and end the bust in the
// shared painted wash edge, so the fade dissolves into ink specks instead of a grey gradient.
//
// Run: node src/lib/home/sections/sunrise/tools/build-assets.mjs
// Uses `sharp` from pnpm's virtual store (ships with @sveltejs/enhanced-img; no new dependency).
import { createRequire } from 'node:module';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../../../', import.meta.url));
const sharp = createRequire(`${root}node_modules/.pnpm/node_modules/`)('sharp');
const assets = (name) => fileURLToPath(new URL(`../assets/${name}`, import.meta.url));
const shared = (name) => fileURLToPath(new URL(`../../../shared/assets/${name}`, import.meta.url));

/** The owner's photo (outside the repo, 1254²). */
const PORTRAIT_SOURCE = 'D:/repos/Solo Stack/branding/final-branding-assets/profil-buttergelb.png';

const PORTRAIT = {
	/** Head and shoulders in source px. */
	crop: { left: 200, top: 40, width: 854, height: 1110 },
	/** Output width: covers the largest render (~8.5rem wide) at 3×. */
	width: 420,
	/** Backdrop key on G − B (butter ≈ 70–110, skin ≈ −10–5, hair/shirt ≈ 0): fully paper above `to`. */
	key: { from: 22, to: 48 },
	/** Luminance → ink: L ≤ black is full ink, L ≥ paper is no ink; `gamma` > 1 keeps the skin tones light, like a print. */
	tone: { black: 30, paper: 214, gamma: 1.45 },
	/** Pushes the mid densities toward the anthracite (> 1 = darker mids; the hair and shirt print as solid ink). */
	mids: 1.8,
	/** The printed ink densities (alpha), lightest to darkest; a pixel snaps to the nearest one (or paper). */
	levels: [0.32, 0.62, 0.9],
	/** Extra headroom before the lightest level prints, so the lit skin stays clean paper. */
	paper: 0.08,
	/** Grain dither amplitude (in density units): how far the paper grain moves a pixel across a level boundary. */
	dither: 0.2,
	/** Bottom edge: wash tile repeated `repeat` times across at its painted aspect, offset by `shift` px; `side`: side ramps (fraction of width). */
	feather: { repeat: 2, shift: 57, side: 0.12 },
	/** Duotone: one ink (and its alpha) per level, lightest first: ochre (--color-ochre), burnt ochre, anthracite (--color-ink). */
	inks: [
		[226, 169, 59],
		[150, 88, 22],
		[14, 15, 16]
	],
	alphas: [0.85, 0.92, 0.97]
};

const smoothstep = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** One channel of an image as 0…1 floats, resized to width × height. */
async function channel(file, index, width, height, extract) {
	let image = sharp(file).ensureAlpha();
	if (extract) image = image.extract(extract);
	const data = await image.resize(width, height, { fit: 'fill', kernel: 'lanczos3' }).extractChannel(index).raw().toBuffer();
	return Float32Array.from(data, (value) => value / 255);
}

async function portrait() {
	if (!existsSync(PORTRAIT_SOURCE)) return console.warn('portrait source not found, skipped:', PORTRAIT_SOURCE);
	const { width, height } = { width: PORTRAIT.width, height: Math.round((PORTRAIT.crop.height * PORTRAIT.width) / PORTRAIT.crop.width) };
	const data = await sharp(PORTRAIT_SOURCE).removeAlpha().extract(PORTRAIT.crop).resize(width, height, { kernel: 'lanczos3' }).raw().toBuffer();

	// Dither noise: the painted paper grain's alpha, rank-normalized to an even 0…1 spread (the tile is bimodal).
	const grainFile = shared('paper-grain.webp');
	const grainInfo = await sharp(grainFile).metadata();
	const grainRaw = await channel(grainFile, 3, grainInfo.width, grainInfo.height);
	const order = Array.from(grainRaw.keys()).toSorted((a, b) => grainRaw[a] - grainRaw[b]);
	const grain = new Float32Array(grainRaw.length);
	order.forEach((index, rank) => (grain[index] = rank / (order.length - 1)));

	// Bottom edge: the ramp rows of the shared drying wash (opaque above, transparent below; also the sunrise night's front),
	// tiled across the bust at their painted aspect so the blooms and tide lines keep their shape.
	const featherFile = shared('transitions/wash-dry.webp');
	const featherInfo = await sharp(featherFile).metadata();
	const ramp = { top: Math.round(featherInfo.height * 0.18), bottom: Math.round(featherInfo.height * 0.82) };
	const tileWidth = Math.round(width / PORTRAIT.feather.repeat);
	const bandHeight = Math.round((tileWidth * (ramp.bottom - ramp.top)) / featherInfo.width);
	const feather = await channel(featherFile, 3, tileWidth, bandHeight, { left: 0, top: ramp.top, width: featherInfo.width, height: ramp.bottom - ramp.top });

	const out = Buffer.alloc(width * height * 4);
	const { key, tone, levels } = PORTRAIT;
	for (let y = 0; y < height; y++) {
		const band = y - (height - bandHeight);
		for (let x = 0; x < width; x++) {
			const fx = x / (width - 1);
			const side = smoothstep(0, PORTRAIT.feather.side, fx) * smoothstep(0, PORTRAIT.feather.side, 1 - fx);
			const bottom = band < 0 ? 1 : feather[band * tileWidth + ((x + PORTRAIT.feather.shift) % tileWidth)];
			const i = (y * width + x) * 3;
			const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
			const backdrop = smoothstep(key.from, key.to, g - b);
			const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
			const ink = Math.pow(1 - smoothstep(tone.black, tone.paper, lum), tone.gamma);
			const dark = 1 - Math.pow(1 - ink, PORTRAIT.mids);
			const noise = grain[(y % grainInfo.height) * grainInfo.width + (x % grainInfo.width)] - 0.5;
			const value = dark * (1 - backdrop) * bottom * side + noise * PORTRAIT.dither;
			// print: snap to the nearest ink level (or paper)
			let level = -1;
			levels.forEach((step, index) => {
				if (value >= (step + (levels[index - 1] ?? 0)) / 2 + (index === 0 ? PORTRAIT.paper : 0)) level = index;
			});
			const o = (y * width + x) * 4;
			if (level < 0) continue;
			out.set(PORTRAIT.inks[level], o);
			out[o + 3] = Math.round(PORTRAIT.alphas[level] * 255);
		}
	}
	// flat ink levels compress well losslessly (and must not get lossy ringing); via a buffer, since a running dev
	// server may hold the old file open on Windows
	const webp = await sharp(out, { raw: { width, height, channels: 4 } })
		.webp({ lossless: true, effort: 6 })
		.toBuffer();
	writeFileSync(assets('sunrise-portrait.webp'), webp);
	console.log(`${'sunrise-portrait.webp'.padEnd(28)} ${width}×${height}  ${(webp.length / 1024).toFixed(0).padStart(5)} kB`);
}

await portrait();
