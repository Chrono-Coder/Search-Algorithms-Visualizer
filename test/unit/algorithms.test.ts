import { describe, it, expect } from 'vitest'
import { run, ALGORITHMS, pathCost } from '../../lib/algorithms'
import { gridFromAscii, isValidPath } from './helpers'
import type { AlgorithmId } from '../../lib/types'

const ALL: AlgorithmId[] = ALGORITHMS.map((a) => a.id)

describe('algorithms', () => {
	describe('every algorithm', () => {
		const open = gridFromAscii(['S....', '.....', '.....', '....G'])
		const start = open.startIndex as number
		const goal = open.goalIndex as number

		it.each(ALL)('%s finds a valid path on an open grid', (algorithm) => {
			const res = run(open, { algorithm, start, goal })
			expect(res.found).toBe(true)
			expect(isValidPath(open, res.path, start, goal)).toBe(true)
		})

		it.each(ALL)('%s reports no path when the goal is walled off', (algorithm) => {
			const blocked = gridFromAscii(['S.#..', '..#..', '..#..', '..#.G'])
			const res = run(blocked, { algorithm, start: blocked.startIndex, goal: blocked.goalIndex })
			expect(res.found).toBe(false)
			expect(res.path).toEqual([])
		})

		it.each(ALL)('%s threads a single gap in a wall', (algorithm) => {
			const gap = gridFromAscii(['S.#..', '..#..', '.....', '..#..', '..#.G'])
			const s = gap.startIndex as number
			const g = gap.goalIndex as number
			const res = run(gap, { algorithm, start: s, goal: g })
			expect(res.found).toBe(true)
			expect(isValidPath(gap, res.path, s, g)).toBe(true)
		})
	})

	it('returns start-only path when start === goal', () => {
		const g = gridFromAscii(['S....'])
		const res = run(g, { algorithm: 'astar', start: 0, goal: 0 })
		expect(res.found).toBe(true)
		expect(res.path).toEqual([0])
		expect(res.cost).toBe(0)
	})

	it('returns empty when start/goal unset or on a wall', () => {
		const g = gridFromAscii(['S.#.G'])
		expect(run(g, { algorithm: 'astar', start: null, goal: 4 }).found).toBe(false)
		expect(run(g, { algorithm: 'astar', start: 0, goal: 2 }).found).toBe(false) // goal on wall
	})

	describe('optimality', () => {
		const weighted = gridFromAscii(['S1991', '19911', '11111', '99991', '1111G'])
		const start = weighted.startIndex as number
		const goal = weighted.goalIndex as number

		it('Dijkstra and A* return the same minimal cost', () => {
			const d = run(weighted, { algorithm: 'dijkstra', start, goal })
			const a = run(weighted, { algorithm: 'astar', start, goal, heuristic: 'manhattan' })
			expect(d.found && a.found).toBe(true)
			expect(a.cost).toBeCloseTo(d.cost)
		})

		it('A* expands no more nodes than Dijkstra', () => {
			const d = run(weighted, { algorithm: 'dijkstra', start, goal })
			const a = run(weighted, { algorithm: 'astar', start, goal, heuristic: 'manhattan' })
			expect(a.stats.visited).toBeLessThanOrEqual(d.stats.visited)
		})

		it('A* with the zero heuristic is identical to Dijkstra', () => {
			const d = run(weighted, { algorithm: 'dijkstra', start, goal })
			const a = run(weighted, { algorithm: 'astar', start, goal, heuristic: 'zero' })
			expect(a.visitedOrder).toEqual(d.visitedOrder)
			expect(a.path).toEqual(d.path)
		})

		it('BFS finds the shortest path in steps on a uniform grid', () => {
			const g = gridFromAscii(['S....', '.....', '....G'])
			const res = run(g, { algorithm: 'bfs', start: g.startIndex, goal: g.goalIndex })
			expect(res.path).toHaveLength(7)
		})
	})

	describe('algorithm character', () => {
		const g = gridFromAscii(['S.....', '......', '......', '......', '.....G'])
		const start = g.startIndex as number
		const goal = g.goalIndex as number

		it('DFS finds a valid path (not necessarily shortest)', () => {
			const res = run(g, { algorithm: 'dfs', start, goal })
			expect(res.found).toBe(true)
			expect(isValidPath(g, res.path, start, goal)).toBe(true)
		})

		it('Bidirectional BFS finds a shortest-length path while visiting fewer nodes than BFS', () => {
			const bidir = run(g, { algorithm: 'bidir', start, goal })
			const bfs = run(g, { algorithm: 'bfs', start, goal })
			expect(bidir.found).toBe(true)
			expect(isValidPath(g, bidir.path, start, goal)).toBe(true)
			expect(bidir.path.length).toBe(bfs.path.length)
			expect(bidir.stats.visited).toBeLessThanOrEqual(bfs.stats.visited)
		})
	})

	describe('diagonal movement', () => {
		it('takes a diagonal shortcut when allowed', () => {
			const g = gridFromAscii(['S....', '.....', '....G'])
			const s = g.startIndex as number
			const gl = g.goalIndex as number
			const ortho = run(g, { algorithm: 'astar', start: s, goal: gl, allowDiagonal: false })
			const diag = run(g, { algorithm: 'astar', start: s, goal: gl, allowDiagonal: true, heuristic: 'octile' })
			expect(diag.path.length).toBeLessThan(ortho.path.length)
			expect(isValidPath(g, diag.path, s, gl, true)).toBe(true)
		})
	})

	it('is deterministic across repeated runs', () => {
		const g = gridFromAscii(['S....', '..#..', '..#..', '....G'])
		const a = run(g, { algorithm: 'astar', start: g.startIndex, goal: g.goalIndex })
		const b = run(g, { algorithm: 'astar', start: g.startIndex, goal: g.goalIndex })
		expect(a.visitedOrder).toEqual(b.visitedOrder)
	})

	it('pathCost sums weights along the path', () => {
		const g = gridFromAscii(['S23G'])
		const res = run(g, { algorithm: 'dijkstra', start: 0, goal: 3 })
		expect(res.cost).toBe(pathCost(g, res.path))
		expect(res.cost).toBe(6)
	})
})
