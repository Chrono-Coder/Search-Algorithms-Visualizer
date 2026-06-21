// Pure search algorithms. Every algorithm shares one signature:
//
//   run(grid, { algorithm, start, goal, heuristic, allowDiagonal, rng })
//     -> { found, path, visitedOrder, cost, stats }
//
//   path         : cell indices start..goal ([] if none)
//   visitedOrder : indices in the order they were expanded (drives the animation)
//   cost         : total weighted traversal cost of `path`
//
// No DOM access -- everything reads the plain grid model from ./grid. This is
// what makes the algorithms fast (heap + typed arrays + came-from maps instead
// of the old O(n^3) full-path frontier) and trivially unit-testable.

import MinHeap from './minHeap'
import { neighbors, indexToCoords } from './grid'
import { getHeuristic } from './heuristics'
import { DIAGONAL_COST } from './constants'
import type { AlgorithmId, Grid, HeuristicName, RunOptions, RunResult } from './types'

export interface AlgorithmInfo {
	id: AlgorithmId
	name: string
	informed: boolean
	weighted: boolean
	optimal: boolean
	desc: string
}

export const ALGORITHMS: AlgorithmInfo[] = [
	{ id: 'astar', name: 'A* Search', informed: true, weighted: true, optimal: true, desc: 'Weighted, optimal with an admissible heuristic.' },
	{ id: 'dijkstra', name: 'Dijkstra', informed: false, weighted: true, optimal: true, desc: 'Uniform-cost search. Optimal on weighted grids.' },
	{ id: 'greedy', name: 'Greedy Best-First', informed: true, weighted: false, optimal: false, desc: 'Follows the heuristic only. Fast but not optimal.' },
	{ id: 'bfs', name: 'Breadth-First (BFS)', informed: false, weighted: false, optimal: true, desc: 'Shortest path in steps (ignores weights).' },
	{ id: 'dfs', name: 'Depth-First (DFS)', informed: false, weighted: false, optimal: false, desc: 'Dives deep first. Finds a path, rarely the shortest.' },
	{ id: 'bidir', name: 'Bidirectional BFS', informed: false, weighted: false, optimal: true, desc: 'Searches from both ends until the frontiers meet.' },
]

export function getAlgorithm(id: AlgorithmId): AlgorithmInfo {
	return ALGORITHMS.find((a) => a.id === id) || ALGORITHMS[0]
}

// --- shared helpers ---

function reconstructPath(cameFrom: Int32Array, start: number, goal: number): number[] | null {
	if (goal === start) return [start]
	const path = [goal]
	let cur = goal
	let guard = cameFrom.length + 1
	while (cur !== start && guard-- > 0) {
		cur = cameFrom[cur]
		if (cur === -1) return null
		path.push(cur)
	}
	if (cur !== start) return null
	path.reverse()
	return path
}

function isDiagonalStep(a: number, b: number, numCols: number): boolean {
	const pa = indexToCoords(a, numCols)
	const pb = indexToCoords(b, numCols)
	return pa.row !== pb.row && pa.col !== pb.col
}

export function pathCost(grid: Grid, path: number[]): number {
	let total = 0
	for (let i = 1; i < path.length; i++) {
		const w = grid.cells[path[i]].weight
		total += isDiagonalStep(path[i - 1], path[i], grid.numCols) ? w * DIAGONAL_COST : w
	}
	return total
}

function emptyResult(): RunResult {
	return { found: false, path: [], visitedOrder: [], cost: 0, stats: { visited: 0, pathLength: 0 } }
}

function finalize(grid: Grid, cameFrom: Int32Array, visitedOrder: number[], start: number, goal: number, found: boolean): RunResult {
	if (!found) {
		return { found: false, path: [], visitedOrder, cost: 0, stats: { visited: visitedOrder.length, pathLength: 0 } }
	}
	const path = reconstructPath(cameFrom, start, goal) || []
	return {
		found: path.length > 0,
		path,
		visitedOrder,
		cost: pathCost(grid, path),
		stats: { visited: visitedOrder.length, pathLength: path.length },
	}
}

interface SearchArgs {
	start: number
	goal: number
	heuristic?: HeuristicName
	allowDiagonal?: boolean
}

// --- best-first family: Dijkstra (g), A* (g+h), Greedy (h) ---

function bestFirst(grid: Grid, { start, goal, mode, heuristic, allowDiagonal }: SearchArgs & { mode: 'dijkstra' | 'greedy' | 'astar' }): RunResult {
	const n = grid.cells.length
	const cameFrom = new Int32Array(n).fill(-1)
	const gScore = new Float64Array(n).fill(Infinity)
	const closed = new Uint8Array(n)
	const visitedOrder: number[] = []
	const h = getHeuristic(heuristic)

	const priority = (node: number, g: number): number => {
		if (mode === 'dijkstra') return g
		if (mode === 'greedy') return h(node, goal, grid)
		return g + h(node, goal, grid) // astar
	}

	const heap = new MinHeap<number>()
	gScore[start] = 0
	heap.push(start, priority(start, 0))

	let found = false
	while (!heap.isEmpty()) {
		const u = heap.pop() as number
		if (closed[u]) continue
		closed[u] = 1
		visitedOrder.push(u)
		if (u === goal) {
			found = true
			break
		}
		for (const { index: v, cost } of neighbors(grid, u, allowDiagonal)) {
			if (closed[v]) continue
			// Greedy ignores accumulated cost for ordering, but we still track g
			// so cameFrom follows the first/shortest discovery.
			const tentative = gScore[u] + cost
			if (tentative < gScore[v]) {
				gScore[v] = tentative
				cameFrom[v] = u
				heap.push(v, priority(v, tentative))
			}
		}
	}

	return finalize(grid, cameFrom, visitedOrder, start, goal, found)
}

// --- BFS ---

function bfs(grid: Grid, { start, goal, allowDiagonal }: SearchArgs): RunResult {
	const n = grid.cells.length
	const cameFrom = new Int32Array(n).fill(-1)
	const discovered = new Uint8Array(n)
	const visitedOrder: number[] = []
	const queue = [start]
	let head = 0
	discovered[start] = 1

	let found = false
	while (head < queue.length) {
		const u = queue[head++]
		visitedOrder.push(u)
		if (u === goal) {
			found = true
			break
		}
		for (const { index: v } of neighbors(grid, u, allowDiagonal)) {
			if (discovered[v]) continue
			discovered[v] = 1
			cameFrom[v] = u
			queue.push(v)
		}
	}

	return finalize(grid, cameFrom, visitedOrder, start, goal, found)
}

// --- DFS ---

function dfs(grid: Grid, { start, goal, allowDiagonal }: SearchArgs): RunResult {
	const n = grid.cells.length
	const cameFrom = new Int32Array(n).fill(-1)
	const discovered = new Uint8Array(n)
	const closed = new Uint8Array(n)
	const visitedOrder: number[] = []
	const stack = [start]
	discovered[start] = 1

	let found = false
	while (stack.length) {
		const u = stack.pop() as number
		if (closed[u]) continue
		closed[u] = 1
		visitedOrder.push(u)
		if (u === goal) {
			found = true
			break
		}
		for (const { index: v } of neighbors(grid, u, allowDiagonal)) {
			if (discovered[v]) continue
			discovered[v] = 1
			cameFrom[v] = u
			stack.push(v)
		}
	}

	return finalize(grid, cameFrom, visitedOrder, start, goal, found)
}

// --- Bidirectional BFS ---

function bidirectional(grid: Grid, { start, goal, allowDiagonal }: SearchArgs): RunResult {
	const n = grid.cells.length
	if (start === goal) return finalize(grid, new Int32Array(n).fill(-1), [start], start, goal, true)

	const cameF = new Int32Array(n).fill(-1) // tree from start
	const cameB = new Int32Array(n).fill(-1) // tree from goal
	const seenF = new Uint8Array(n)
	const seenB = new Uint8Array(n)
	const visitedOrder: number[] = []

	let qF = [start]
	let qB = [goal]
	seenF[start] = 1
	seenB[goal] = 1
	let meet = -1

	// Expand one full BFS layer of the given side; returns a meeting node or -1.
	const expandLayer = (queue: number[], seenSelf: Uint8Array, seenOther: Uint8Array, cameSelf: Int32Array) => {
		const next: number[] = []
		for (const u of queue) {
			visitedOrder.push(u)
			if (seenOther[u]) return { meet: u, next }
			for (const { index: v } of neighbors(grid, u, allowDiagonal)) {
				if (seenSelf[v]) continue
				seenSelf[v] = 1
				cameSelf[v] = u
				if (seenOther[v]) return { meet: v, next }
				next.push(v)
			}
		}
		return { meet: -1, next }
	}

	while (qF.length && qB.length && meet === -1) {
		const resF = expandLayer(qF, seenF, seenB, cameF)
		qF = resF.next
		if (resF.meet !== -1) {
			meet = resF.meet
			break
		}
		const resB = expandLayer(qB, seenB, seenF, cameB)
		qB = resB.next
		if (resB.meet !== -1) {
			meet = resB.meet
			break
		}
	}

	if (meet === -1) {
		return { found: false, path: [], visitedOrder, cost: 0, stats: { visited: visitedOrder.length, pathLength: 0 } }
	}

	// Stitch: start -> meet (via cameF) + meet -> goal (via cameB).
	const front: number[] = []
	let cur = meet
	while (cur !== -1 && cur !== start) {
		front.push(cur)
		cur = cameF[cur]
	}
	front.push(start)
	front.reverse()

	const back: number[] = []
	cur = cameB[meet]
	while (cur !== -1 && cur !== goal) {
		back.push(cur)
		cur = cameB[cur]
	}
	if (meet !== goal) back.push(goal)

	const path = front.concat(back)
	return {
		found: true,
		path,
		visitedOrder,
		cost: pathCost(grid, path),
		stats: { visited: visitedOrder.length, pathLength: path.length },
	}
}

// --- dispatch ---

export function run(grid: Grid, opts: RunOptions): RunResult {
	const { algorithm = 'astar', start, goal, heuristic = 'manhattan', allowDiagonal = false } = opts
	if (start == null || goal == null) return emptyResult()
	if (grid.cells[start].wall || grid.cells[goal].wall) return emptyResult()
	if (start === goal) {
		const cameFrom = new Int32Array(grid.cells.length).fill(-1)
		return finalize(grid, cameFrom, [start], start, goal, true)
	}

	const args: SearchArgs = { start, goal, heuristic, allowDiagonal }
	switch (algorithm) {
		case 'dijkstra':
			return bestFirst(grid, { ...args, mode: 'dijkstra' })
		case 'greedy':
			return bestFirst(grid, { ...args, mode: 'greedy' })
		case 'bfs':
			return bfs(grid, args)
		case 'dfs':
			return dfs(grid, args)
		case 'bidir':
			return bidirectional(grid, args)
		case 'astar':
		default:
			return bestFirst(grid, { ...args, mode: 'astar' })
	}
}
