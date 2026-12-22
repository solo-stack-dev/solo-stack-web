# Hero layers

One night, one light: the moon stands behind the word, everything in front of it is ink.

| File (`assets/`)                                                        | Master                            | Processing                                                | Slot in `Hero.svelte`                                        |
| ----------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------ |
| `hero-moon-disc.webp`                                                   | `hero-moon-disc.png` 2048²        | crop to the halo (53, 53, 1942²), full resolution         | `.moon-img` (LCP, 2D fallback)                               |
| `hero-moon-texture.webp`                                                | `hero-moon-texture.png` 4096×2048 | 2048×1024 WebP, loaded as a URL by the lazy Threlte chunk | `MoonBody.svelte`                                            |
| `hero-mascot-stack.webp`, `hero-ridge-near.webp`, `hero-ridge-far.webp` | `docs/art/home/`                  | `node src/lib/home/shared/tools/build-silhouettes.mjs`    | `.mascot`, `.near`, `.far` (the sunrise mirrors both ridges) |

The moon files come from `node src/lib/home/sections/hero/tools/build-assets.mjs moon`.

## Geometry

- `--type` is the font size, `--word-w` the word's width in em. Everything else hangs from the word: `--moon-at` (moon center along the word, in em), `--d` (moon diameter), the mascot's seat, the copy.
- The master disc has center (1024, 1024) and radius 928. The crop includes a painted halo. `MOON_ART` in `art.ts` positions the larger image around the canvas.
- The bottom of the mascot art is its seat, at 58.3% of its width.
- Portrait: the word stacks, `--horizon` puts the ground just under STACK, the far hills are left out.

## Behaviour

- The word is set twice, cream outside and ink inside the round `.window`. The window moves with the moon (rise, pointer parallax), `.still` moves back by the same amount, so the letters never move.
- The full moon is decorative. The painted disc carries the `lcpImage` attachment that releases below-the-fold artwork; the 3D moon fades in over it later.
- `MoonBody.svelte` adds the painted disc's pale outer ring and is lit from the viewer, so the 2D → 3D crossfade stays quiet.
- Reduced motion: no rise, no parallax, no flicker, no 3D.
