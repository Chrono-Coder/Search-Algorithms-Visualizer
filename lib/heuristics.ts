// Distance heuristics for informed search (A*, Greedy).
//
// Each takes two cell indices plus the grid (for numCols) and returns an
// estimated distance to the goal. They operate on indices only -- no DOM.

import { DIAGONAL_COST } from './constants'
import type { Grid, HeuristicFn, HeuristicName } from './types'

function coords(index: number, numCols: number) {
	return { row: Math.floor(index / numCols), col: index % numCols }
}

export const manhattan: HeuristicFn = (a, b, grid) => {
	const pa = coords(a, grid.numCols)
	const pb = coords(b, grid.numCols)
	return Math.abs(pa.row - pb.row) + Math.abs(pa.col - pb.col)
}

export const euclidean: HeuristicFn = (a, b, grid) => {
	const pa = coords(a, grid.numCols)
	const pb = coords(b, grid.numCols)
	const dr = pa.row - pb.row
	const dc = pa.col - pb.col
	return Math.sqrt(dr * dr + dc * dc)
}

// Admissible heuristic when diagonal movement is allowed (cost = √2 diagonal).
export const octile: HeuristicFn = (a, b, grid) => {
	const pa = coords(a, grid.numCols)
	const pb = coords(b, grid.numCols)
	const dr = Math.abs(pa.row - pb.row)
	const dc = Math.abs(pa.col - pb.col)
	return Math.max(dr, dc) + (DIAGONAL_COST - 1) * Math.min(dr, dc)
}

// Turns A* into Dijkstra; handy for tests and as a baseline.
export const zero: HeuristicFn = () => 0

export const HEURISTIC_FNS: Record<HeuristicName, HeuristicFn> = {
	manhattan,
	euclidean,
	octile,
	zero,
}

export function getHeuristic(name: HeuristicName | undefined): HeuristicFn {
	return (name && HEURISTIC_FNS[name]) || manhattan
}
