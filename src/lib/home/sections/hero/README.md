# Hero (20:00) layers

Final painted art. Masters live in `docs/art/hero/` and `docs/art/mascot/` (see their READMEs); `tools/build-assets.mjs` turns them into the optimized copies in `assets/` and writes the crop rects of every cutout to `art.ts`, so the layout keeps working in master coordinates. After changing a master, rerun the tool (stop `pnpm dev` first on Windows: Vite's image pipeline keeps the asset files open).

```sh
node src/lib/home/sections/hero/tools/build-assets.mjs                 # all jobs: plates clouds moon mascot cloud-seat
node src/lib/home/sections/hero/tools/build-assets.mjs clouds --preview C:/tmp/fringe   # one job + before/after crops
```

| File (`assets/`)                                 | Master                            | Processing                                                                         | Slot in `Hero.svelte`               |
| ------------------------------------------------ | --------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------- |
| `hero-clouds-1.webp`, `-2`, `-3`                 | `hero-clouds-*.png` 2560×1024     | fringe clean-up, crop to alpha box, 0.8× (native 2048 canvas)                      | `.bank`, `.wisps` and `.front-bank` |
| `hero-moon-disc.webp`                            | `hero-moon-disc.png` 2048²        | crop to the halo (53, 53, 1942²), full resolution                                  | `.moon-img` (LCP, 2D fallback)      |
| `hero-moon-texture.webp`                         | `hero-moon-texture.png` 4096×2048 | 2048×1024 WebP, loaded as a URL by the lazy Threlte chunk                          | `MoonBody.svelte`                   |
| `mascot-hero-moonrim.webp`, `mascot-golden.webp` | `docs/art/mascot/…` 1024×1536     | one shared crop (93, 56, 840×1387) so the shiny swap stays registered, 640 px wide | `.mascot-normal`, `.mascot-golden`  |
| `hero-cloud-seat.webp`                           | `hero-cloud-seat.png` 2048×1152   | crop to alpha box (146, 256, 1762×736), 640 px wide (~21 kB AVIF at 640w)          | `.cloud-seat` (in the mascot rig)   |

## Geometry

- The sky and valley use the cinema landscape in `../cinema/assets/`, switching to the portrait painting at 3:4. The original hero sky plates remain available in the asset builder.
- `--diameter`, `--moon-x` and `--moon-y` place the square containing the moon, orbit, cloud banks and mascot. The wordmark and channel links sit alongside the painting on wide screens and above it in portrait.
- The master disc has center (1024, 1024) and radius 928. The crop includes a painted halo. `discBox` positions the larger image around the canvas. A painted mask lets the valley show through beneath the cloud bank.
- The mascot takes 46% of the square's width. Its seat contact point (740, 980 in master pixels) sits at (63%, 63%) of the square. `--sit-x` and `--sit-y` place the cropped cutout around that point.
- The cloud seat's dent (1164, 435) aligns to the same contact point using `--dent-x` and `--dent-y`. The cloud uses 0.638 cloud pixels per mascot pixel as measured in `hero-cloud-seat-preview.png`. The cloud moves with the figure but stays level when the figure leans back.

## Behaviour notes

- **Mascot:** figure and cloud bob together (`.mascot-bob`, transform only, ~3–4 px, 5.2 s alternate ease, off under reduced motion). Laptop light is a soft screen-blended glow that flickers (static under reduced motion); on a shooting star the whole figure leans back 5° around its seat. The blink of the placeholder rig was dropped: a convincing closed eye needs painted eyelid frames (`mascot-hero-moonrim-blink.png`, eye region only) from the art pipeline.
- **Shiny:** `.mascot` has `data-shiny-art`; under `[data-shiny]` the golden variant replaces the normal one (lazy + `display: none`, so nobody else downloads it).
- The full moon is decorative. The painted disc carries the `lcpImage` attachment that releases below-the-fold artwork.
- **3D material:** the texture is flat albedo; `MoonBody.svelte` adds the painted disc's pale outer ring and is lit from the viewer (full moon), so the 2D → 3D crossfade stays quiet.
- **Budgets:** each `?…&enhanced` import has an explicit width ladder that stops at the native detail, and an AVIF quality tuned for the ≤ 250 kB above-the-fold budget; the `sizes` function in the script mirrors the CSS widths.
