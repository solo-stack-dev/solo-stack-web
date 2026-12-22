/**
 * Builds the homepage's ink silhouettes from the masters in docs/art/home/ (prompts: PROMPTS-A.md, PROMPTS-B.md).
 * Run: node src/lib/home/shared/tools/build-silhouettes.mjs (on Windows with the dev server stopped: it keeps the served files open)
 */
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = new URL('../../../../../', import.meta.url);
const file = (path) => fileURLToPath(new URL(path, root));
const sections = 'src/lib/home/sections';

/** `trim`: crop to the visible ink, for props placed by their box. */
const ART = [
	{ from: 'hero-ridge-near', to: `${sections}/hero/assets/hero-ridge-near.webp`, width: 2172 },
	{ from: 'hero-ridge-far', to: `${sections}/hero/assets/hero-ridge-far.webp`, width: 2172 },
	{ from: 'hero-mascot-stack', to: `${sections}/hero/assets/hero-mascot-stack.webp`, width: 960 },
	{ from: 'dawn-still', to: `${sections}/sunrise/assets/dawn-still.webp`, width: 1200 },
	{ from: 'desk-mascot-back', to: `${sections}/night-shift/assets/desk-mascot-back.webp`, width: 1000, trim: true },
	{ from: 'desk-mug', to: `${sections}/night-shift/assets/desk-mug.webp`, width: 360, trim: true },
	{ from: 'desk-handheld', to: `${sections}/night-shift/assets/desk-handheld.webp`, width: 420, trim: true },
	{ from: 'desk-bonsai', to: `${sections}/night-shift/assets/desk-bonsai.webp`, width: 640, trim: true },
	{ from: 'desk-manga', to: `${sections}/night-shift/assets/desk-manga.webp`, width: 480, trim: true },
	{ from: 'desk-dumbbell', to: `${sections}/night-shift/assets/desk-dumbbell.webp`, width: 480, trim: true },
	{ from: 'desk-lamp', to: `${sections}/night-shift/assets/desk-lamp.webp`, width: 640, trim: true }
];

await Promise.all(
	ART.map(async ({ from, to, width, trim }) => {
		const master = file(`docs/art/home/${from}.png`);
		if (!existsSync(master)) return console.warn(`missing master: ${from}`);
		let image = sharp(master).ensureAlpha();
		if (trim) image = sharp(await image.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).toBuffer());
		const { data, info } = await image
			.resize({ width, withoutEnlargement: true })
			.webp({ quality: 84, alphaQuality: 90, effort: 6 })
			.toBuffer({ resolveWithObject: true });
		await writeFile(file(to), data);
		console.log(`${to.split('/').at(-1)} ${info.width}x${info.height} ${Math.round(info.size / 1024)} kB`);
	})
);
