/**
 * The one ink line of the making section: it leaves the chosen word, becomes that word's drawing and runs off the right edge of the page.
 * Every line has the same number of points, so one drawing turns into the next point by point.
 */
import { SHAPES, type MakingStateId } from './paths.ts';

const LEAD_IN = 28;
const LEAD_OUT = 36;
/** Half the drawing box: the svg's viewBox is ±BOX. */
export const BOX = 330;
/** Where the line leaves the page, far outside any viewport. */
const EXIT = { x: 1500, y: 60 };

export interface Point {
	x: number;
	y: number;
}

/** Cubic Bézier from `a` to `b` that leaves and arrives horizontally, `count` points without the last one. */
function lead(a: Point, b: Point, count: number, bow: number): number[] {
	const reach = (b.x - a.x) * bow;
	const out: number[] = [];
	for (let i = 0; i < count; i++) {
		const t = i / count;
		const u = 1 - t;
		const x = u ** 3 * a.x + 3 * u * u * t * (a.x + reach) + 3 * u * t * t * (b.x - reach) + t ** 3 * b.x;
		const y = u ** 3 * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t ** 3 * b.y;
		out.push(x, y);
	}
	return out;
}

/** The whole line for one drawing, starting at `start` (viewBox units). */
export function drawLine(shape: MakingStateId, start: Point): number[] {
	const points = SHAPES[shape];
	const first = { x: points[0]!, y: points[1]! };
	const last = { x: points.at(-2)!, y: points.at(-1)! };
	return [...lead(start, first, LEAD_IN, 0.5), ...points, ...lead(last, EXIT, LEAD_OUT, 0.4), EXIT.x, EXIT.y];
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** How much the change runs along the line: its start turns first, its end last. */
const SWEEP = 0.5;

/** The line between two drawings at `t` (0…1). */
export function morph(from: readonly number[], to: readonly number[], t: number): number[] {
	const count = to.length / 2;
	const out = Array.from<number>({ length: to.length });
	for (let i = 0; i < count; i++) {
		const local = smooth(Math.min(1, Math.max(0, t * (1 + SWEEP) - (i / count) * SWEEP)));
		out[i * 2] = from[i * 2]! + (to[i * 2]! - from[i * 2]!) * local;
		out[i * 2 + 1] = from[i * 2 + 1]! + (to[i * 2 + 1]! - from[i * 2 + 1]!) * local;
	}
	return out;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** Smooth path through the points (quadratic segments between midpoints). */
export function toPathData(points: readonly number[]): string {
	const count = points.length / 2;
	let d = `M${round(points[0]!)} ${round(points[1]!)}`;
	for (let i = 1; i < count - 1; i++) {
		const x = points[i * 2]!;
		const y = points[i * 2 + 1]!;
		d += `Q${round(x)} ${round(y)} ${round((x + points[i * 2 + 2]!) / 2)} ${round((y + points[i * 2 + 3]!) / 2)}`;
	}
	return `${d}L${round(points[count * 2 - 2]!)} ${round(points[count * 2 - 1]!)}`;
}
