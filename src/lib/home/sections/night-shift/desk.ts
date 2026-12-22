/**
 * The things on the desk. Heights in % of the stage's width, so the props keep their real proportions to each other at every size
 * (docs/art/home/PROMPTS-B.md: mug 1.0, handheld 1.2, bonsai 3.2, manga 1.7, dumbbell 0.8, lamp 4.0, mascot 4.8).
 *
 * `x`: left edge in % of the stage; `y`: how far in front of the desk's back edge the prop stands, in % of the desk's depth.
 */
export type SpotId = 'coffee' | 'handheld' | 'manga' | 'bonsai' | 'dumbbells';

export interface Place {
	x: number;
	y: number;
	w: number;
}

export const DESK: Record<SpotId | 'lamp', { wide: Place; tall: Place }> = {
	lamp: { wide: { x: 0, y: 4, w: 17 }, tall: { x: -6, y: 4, w: 30 } },
	handheld: { wide: { x: 11.2, y: 40, w: 9.6 }, tall: { x: 1, y: 62, w: 24 } },
	coffee: { wide: { x: 3, y: 64, w: 5.2 }, tall: { x: 17, y: 12, w: 12 } },
	manga: { wide: { x: 79.5, y: 5, w: 9.6 }, tall: { x: 72, y: 4, w: 21 } },
	bonsai: { wide: { x: 87.4, y: 24, w: 12.6 }, tall: { x: 79, y: 34, w: 24 } },
	dumbbells: { wide: { x: 76.4, y: 70, w: 9.4 }, tall: { x: 68, y: 74, w: 22 } }
};
