/* oxlint-disable no-console -- CLI tool that reports what it wrote */
// Builds the hero's moon from the masters in docs/art/hero (../README.md). The silhouettes have their own tool
// (src/lib/home/shared/tools/build-silhouettes.mjs).
//
// - Disc (LCP image): cropped to its painted halo at master resolution. The crop is MOON_ART in ../art.ts; change both together.
// - Texture: 2048×1024 WebP for the Threlte sphere (plain URL).
//
// Run: node src/lib/home/sections/hero/tools/build-assets.mjs
// `sharp` comes from pnpm's virtual store (ships with @sveltejs/enhanced-img; no new dependency). Files are written from a buffer: a
// running dev server keeps served images open on Windows.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { MOON_ART } from '../art.ts';

const root = fileURLToPath(new URL('../../../../../../', import.meta.url));
const sharp = createRequire(`${root}node_modules/.pnpm/node_modules/`)('sharp');
const master = (name) => `${root}docs/art/hero/${name}`;

async function write(name, image) {
	const file = await image.toBuffer();
	writeFileSync(fileURLToPath(new URL(`../assets/${name}`, import.meta.url)), file);
	console.log(`${name}: ${Math.round(file.length / 1024)} kB`);
}

const { left, top, size } = MOON_ART.crop;
await write(
	'hero-moon-disc.webp',
	// lossy, high enough that enhanced-img's second encode adds no visible loss
	sharp(master('hero-moon-disc.png')).extract({ left, top, width: size, height: size }).webp({ quality: 92, alphaQuality: 100, effort: 6, smartSubsample: true })
);
await write('hero-moon-texture.webp', sharp(master('hero-moon-texture.png')).resize(2048, 1024, { kernel: 'lanczos3' }).webp({ quality: 88, effort: 6 }));
