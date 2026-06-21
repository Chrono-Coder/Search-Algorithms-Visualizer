// Pure maze / wall generators. Each returns a boolean[] of length numRows*numCols
// (true = wall) given { numRows, numCols, rng }. They never touch the DOM and
// accept an injectable rng so output is reproducible in tests.
//
// `ensureConnected` is the safety net that fulfils the project's original
// "maze gen that guarantees a path" goal: after generation it forces start/goal
// open and, if they are not reachable, carves a minimal L-corridor between them.

import type { MazeFn, MazeOptions } from './types'

const I = (r: number, c: number, numCols: number) => r * numCols + c

function choice<T>(arr: T[], rng: () => number): T {
	return arr[Math.floor(rng() * arr.length)]
}

// Randomized recursive backtracker -> a perfect maze on even-coordinate cells.
export const recursiveBacktracker: MazeFn = ({ numRows, numCols, rng = Math.random }) => {
	const isWall = new Array<boolean>(numRows * numCols).fill(true)
	const inB = (r: number, c: number) => r >= 0 && r < numRows && c >= 0 && c < numCols
	const dirs = [
		[-2, 0],
		[2, 0],
		[0, -2],
		[0, 2],
	]
	const stack: number[][] = [[0, 0]]
	isWall[I(0, 0, numCols)] = false

	while (stack.length) {
		const [r, c] = stack[stack.length - 1]
		const opts: number[][] = []
		for (const [dr, dc] of dirs) {
			const nr = r + dr
			const nc = c + dc
			if (inB(nr, nc) && isWall[I(nr, nc, numCols)]) opts.push([nr, nc, dr, dc])
		}
		if (opts.length === 0) {
			stack.pop()
			continue
		}
		const [nr, nc, dr, dc] = choice(opts, rng)
		isWall[I(r + dr / 2, c + dc / 2, numCols)] = false // knock down wall between
		isWall[I(nr, nc, numCols)] = false
		stack.push([nr, nc])
	}
	return isWall
}

// Randomized Prim's -> also a perfect maze, with a more "branchy" texture.
export const prims: MazeFn = ({ numRows, numCols, rng = Math.random }) => {
	const isWall = new Array<boolean>(numRows * numCols).fill(true)
	const inB = (r: number, c: number) => r >= 0 && r < numRows && c >= 0 && c < numCols
	const dirs = [
		[-2, 0],
		[2, 0],
		[0, -2],
		[0, 2],
	]
	const inFrontier = new Uint8Array(numRows * numCols)
	const frontier: number[][] = []
	const addFrontier = (r: number, c: number) => {
		for (const [dr, dc] of dirs) {
			const nr = r + dr
			const nc = c + dc
			if (inB(nr, nc) && isWall[I(nr, nc, numCols)] && !inFrontier[I(nr, nc, numCols)]) {
				inFrontier[I(nr, nc, numCols)] = 1
				frontier.push([nr, nc])
			}
		}
	}

	isWall[I(0, 0, numCols)] = false
	addFrontier(0, 0)

	while (frontier.length) {
		const fi = Math.floor(rng() * frontier.length)
		const [r, c] = frontier[fi]
		frontier.splice(fi, 1)
		const passages: number[][] = []
		for (const [dr, dc] of dirs) {
			const nr = r + dr
			const nc = c + dc
			if (inB(nr, nc) && !isWall[I(nr, nc, numCols)]) passages.push([dr, dc])
		}
		if (passages.length) {
			const [dr, dc] = choice(passages, rng)
			isWall[I(r, c, numCols)] = false
			isWall[I(r + dr / 2, c + dc / 2, numCols)] = false
			addFrontier(r, c)
		}
	}
	return isWall
}

// Recursive division -> walls on even lines, single odd-line gaps (perfect maze).
export const recursiveDivision: MazeFn = ({ numRows, numCols, rng = Math.random }) => {
	const isWall = new Array<boolean>(numRows * numCols).fill(false)
	for (let c = 0; c < numCols; c++) {
		isWall[I(0, c, numCols)] = true
		isWall[I(numRows - 1, c, numCols)] = true
	}
	for (let r = 0; r < numRows; r++) {
		isWall[I(r, 0, numCols)] = true
		isWall[I(r, numCols - 1, numCols)] = true
	}

	const even = (min: number, max: number) => {
		const out: number[] = []
		for (let v = min; v <= max; v++) if (v % 2 === 0) out.push(v)
		return out
	}
	const odd = (min: number, max: number) => {
		const out: number[] = []
		for (let v = min; v <= max; v++) if (v % 2 === 1) out.push(v)
		return out
	}

	const divide = (rMin: number, rMax: number, cMin: number, cMax: number): void => {
		const h = rMax - rMin
		const w = cMax - cMin
		if (h < 2 || w < 2) return
		const horizontal = h > w ? true : w > h ? false : rng() < 0.5
		if (horizontal) {
			const rows = even(rMin + 1, rMax - 1)
			const gaps = odd(cMin, cMax)
			if (!rows.length || !gaps.length) return
			const wr = choice(rows, rng)
			const gc = choice(gaps, rng)
			for (let c = cMin; c <= cMax; c++) if (c !== gc) isWall[I(wr, c, numCols)] = true
			divide(rMin, wr, cMin, cMax)
			divide(wr, rMax, cMin, cMax)
		} else {
			const cols = even(cMin + 1, cMax - 1)
			const gaps = odd(rMin, rMax)
			if (!cols.length || !gaps.length) return
			const wc = choice(cols, rng)
			const gr = choice(gaps, rng)
			for (let r = rMin; r <= rMax; r++) if (r !== gr) isWall[I(r, wc, numCols)] = true
			divide(rMin, rMax, cMin, wc)
			divide(rMin, rMax, wc, cMax)
		}
	}

	divide(0, numRows - 1, 0, numCols - 1)
	return isWall
}

// Scattered random walls at the given density.
export const randomWalls: MazeFn = ({ numRows, numCols, rng = Math.random, density = 0.3 }) => {
	const isWall = new Array<boolean>(numRows * numCols)
	for (let i = 0; i < isWall.length; i++) isWall[i] = rng() < density
	return isWall
}

// Guarantee a solution: open start/goal, and carve an L-corridor if unreachable.
export function ensureConnected(
	isWall: boolean[],
	{ numRows, numCols, start, goal }: { numRows: number; numCols: number; start: number | null; goal: number | null }
): boolean[] {
	if (start == null || goal == null) return isWall
	isWall[start] = false
	isWall[goal] = false
	if (isConnected(isWall, numRows, numCols, start, goal)) return isWall

	const sr = Math.floor(start / numCols)
	const sc = start % numCols
	const gr = Math.floor(goal / numCols)
	const gc = goal % numCols
	let r = sr
	let c = sc
	while (c !== gc) {
		isWall[I(r, c, numCols)] = false
		c += c < gc ? 1 : -1
	}
	while (r !== gr) {
		isWall[I(r, c, numCols)] = false
		r += r < gr ? 1 : -1
	}
	isWall[I(gr, gc, numCols)] = false
	return isWall
}

function isConnected(isWall: boolean[], numRows: number, numCols: number, start: number, goal: number): boolean {
	const seen = new Uint8Array(numRows * numCols)
	const queue = [start]
	seen[start] = 1
	let head = 0
	const dirs = [
		[-1, 0],
		[1, 0],
		[0, -1],
		[0, 1],
	]
	while (head < queue.length) {
		const u = queue[head++]
		if (u === goal) return true
		const r = Math.floor(u / numCols)
		const c = u % numCols
		for (const [dr, dc] of dirs) {
			const nr = r + dr
			const nc = c + dc
			if (nr < 0 || nr >= numRows || nc < 0 || nc >= numCols) continue
			const ni = I(nr, nc, numCols)
			if (seen[ni] || isWall[ni]) continue
			seen[ni] = 1
			queue.push(ni)
		}
	}
	return false
}

export interface MazeInfo {
	id: string
	name: string
	fn: MazeFn
}

export const MAZES: MazeInfo[] = [
	{ id: 'backtracker', name: 'Recursive Backtracker', fn: recursiveBacktracker },
	{ id: 'division', name: 'Recursive Division', fn: recursiveDivision },
	{ id: 'prims', name: "Prim's Algorithm", fn: prims },
	{ id: 'random', name: 'Random Walls', fn: randomWalls },
]

export function getMaze(id: string): MazeInfo {
	return MAZES.find((m) => m.id === id) || MAZES[0]
}

export type { MazeOptions }
