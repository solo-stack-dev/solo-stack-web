/**
 * Single source of truth for the homepage's section order and anchor ids (also the scene links of the error pages). The page runs from
 * night to sunrise, but no clock times are shown anywhere (owner decision, 2026-11-20).
 *
 * The order must match src/routes/+page.svelte.
 */
export const NIGHT_HOURS = [
	{ id: 'hero' },
	{ id: 'cinema' },
	{ id: 'making' },
	{ id: 'night-shift' },
	{ id: 'radio' },
	{ id: 'game' },
	{ id: 'sunrise' }
] as const satisfies readonly { id: string }[];

export type SectionId = (typeof NIGHT_HOURS)[number]['id'];
