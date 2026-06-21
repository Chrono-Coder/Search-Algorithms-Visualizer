import { describe, it, expect } from 'vitest'
import { MAZES, ensureConnected } from '../../lib/mazes'
import { run } from '../../lib/algorithms'
import { createGrid } from '../../lib/grid'
import { mulberry32 } from './helpers'
import type { MazeFn } from '../../lib/types'

const DIMS = { numRows: 21, numCols: 31 }

function applyWalls(isWall: boolean[], dims: { numRows: number; numCols: number }) {
	const grid = createGrid(dims)
	grid.cells.forEach((cell, i) => {
		cell.wall = isWall[i]
	})
	return grid
}

const CASES: [string, MazeFn][] = MAZES.map((m) => [m.id, m.fn])

describe('maze generators', () => {
	it.each(CASES)('%s produces walls within bounds', (_id, fn) => {
		const rng = mulberry32(7)
		const isWall = fn({ ...DIMS, rng })
		expect(isWall).toHaveLength(DIMS.numRows * DIMS.numCols)
		expect(isWall.some((w) => w === true)).toBe(true)
		expect(isWall.every((w) => typeof w === 'boolean')).toBe(true)
	})

	it.each(CASES)('%s is reproducible with a fixed seed', (_id, fn) => {
		const a = fn({ ...DIMS, rng: mulberry32(99) })
		const b = fn({ ...DIMS, rng: mulberry32(99) })
		expect(a).toEqual(b)
	})

	it.each(CASES)('%s leaves start and goal reachable after ensureConnected', (_id, fn) => {
		const rng = mulberry32(123)
		const isWall = fn({ ...DIMS, rng })
		const start = 0
		const goal = DIMS.numRows * DIMS.numCols - 1
		ensureConnected(isWall, { ...DIMS, start, goal })
		const grid = applyWalls(isWall, DIMS)
		grid.startIndex = start
		grid.goalIndex = goal
		const res = run(grid, { algorithm: 'bfs', start, goal })
		expect(res.found).toBe(true)
	})

	it('ensureConnected carves a corridor through a fully walled grid', () => {
		const n = DIMS.numRows * DIMS.numCols
		const isWall = new Array<boolean>(n).fill(true)
		const start = 0
		const goal = n - 1
		ensureConnected(isWall, { ...DIMS, start, goal })
		const grid = applyWalls(isWall, DIMS)
		expect(run(grid, { algorithm: 'astar', start, goal }).found).toBe(true)
	})
})
