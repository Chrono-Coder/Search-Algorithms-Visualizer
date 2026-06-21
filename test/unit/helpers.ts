import { createGrid } from '../../lib/grid'
import type { Grid } from '../../lib/types'

// Deterministic PRNG so seeded tests are reproducible.
export function mulberry32(seed: number): () => number {
	let a = seed >>> 0
	return function () {
		a |= 0
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

// Build a grid from an ASCII map.
//   '#' wall, 'S' start, 'G' goal, '.' open, digit -> weight
export function gridFromAscii(rows: string[]): Grid {
	const numRows = rows.length
	const numCols = rows[0].length
	const grid = createGrid({ numRows, numCols })
	rows.forEach((line, r) => {
		;[...line].forEach((ch, c) => {
			const i = r * numCols + c
			if (ch === '#') grid.cells[i].wall = true
			else if (ch === 'S') grid.startIndex = i
			else if (ch === 'G') grid.goalIndex = i
			else if (/[0-9]/.test(ch)) grid.cells[i].weight = Number(ch)
		})
	})
	return grid
}

// Assert a path is start..goal, contiguous, and never crosses a wall.
export function isValidPath(grid: Grid, path: number[], start: number, goal: number, allowDiagonal = false): boolean {
	if (path.length === 0) return false
	if (path[0] !== start || path[path.length - 1] !== goal) return false
	for (let i = 0; i < path.length; i++) {
		if (grid.cells[path[i]].wall) return false
		if (i > 0) {
			const a = path[i - 1]
			const b = path[i]
			const ar = Math.floor(a / grid.numCols)
			const ac = a % grid.numCols
			const br = Math.floor(b / grid.numCols)
			const bc = b % grid.numCols
			const dr = Math.abs(ar - br)
			const dc = Math.abs(ac - bc)
			const ortho = dr + dc === 1
			const diag = allowDiagonal && dr === 1 && dc === 1
			if (!ortho && !diag) return false
		}
	}
	return true
}
