// Pure grid model -- the single source of truth for walls, weights and the
// start/goal positions. No DOM access anywhere; the algorithms read only this.
//
// A grid is a flat array of cells indexed by `index` (0..n-1):
//   cell = { index, row, col, weight, wall }
// start/goal are kept as top-level indices (null when unplaced) so we never
// have to scan the grid to find them.

import { DIAGONAL_COST, MAX_CELLS } from './constants'
import type { Cell, Grid, Neighbor } from './types'

export function indexToCoords(index: number, numCols: number) {
	return { row: Math.floor(index / numCols), col: index % numCols }
}

export function coordsToIndex(row: number, col: number, numCols: number): number {
	return row * numCols + col
}

export function inBounds(row: number, col: number, numRows: number, numCols: number): boolean {
	return row >= 0 && row < numRows && col >= 0 && col < numCols
}

// Build a fresh grid of the given dimensions: all cells weight 1, no walls.
export function createGrid({ numRows, numCols, cellSize = 26 }: { numRows: number; numCols: number; cellSize?: number }): Grid {
	const cells: Cell[] = new Array(numRows * numCols)
	for (let i = 0; i < cells.length; i++) {
		cells[i] = {
			index: i,
			row: Math.floor(i / numCols),
			col: i % numCols,
			weight: 1,
			wall: false,
		}
	}
	return { numRows, numCols, cellSize, cells, startIndex: null, goalIndex: null }
}

// Clean auto-fit: derive columns/rows from the usable board area so the grid is
// ALWAYS a perfect rectangle (no ragged last row), capped at MAX_CELLS.
export function fitDimensions(boardWidth: number, boardHeight: number, cellSize: number) {
	let numCols = Math.max(1, Math.floor(boardWidth / cellSize))
	let numRows = Math.max(1, Math.floor(boardHeight / cellSize))
	while (numCols * numRows > MAX_CELLS && numRows > 1) numRows--
	while (numCols * numRows > MAX_CELLS && numCols > 1) numCols--
	return { numCols, numRows }
}

// The eight directions, in a fixed order for deterministic expansion.
const ORTHO = [
	{ dr: -1, dc: 0 }, // up
	{ dr: 0, dc: 1 }, // right
	{ dr: 1, dc: 0 }, // down
	{ dr: 0, dc: -1 }, // left
]
const DIAGONALS = [
	{ dr: -1, dc: 1 }, // up-right
	{ dr: 1, dc: 1 }, // down-right
	{ dr: 1, dc: -1 }, // down-left
	{ dr: -1, dc: -1 }, // up-left
]

// Valid, non-wall neighbours of `index`, each with the cost of stepping into it
// (destination weight, ×√2 for diagonals). Respects grid boundaries per-row
// (fixes the old `index±1` row-wrap bug) and prevents diagonal corner-cutting
// through walls.
export function neighbors(grid: Grid, index: number, allowDiagonal = false): Neighbor[] {
	const { numRows, numCols, cells } = grid
	const { row, col } = indexToCoords(index, numCols)
	const result: Neighbor[] = []

	for (const { dr, dc } of ORTHO) {
		const r = row + dr
		const c = col + dc
		if (!inBounds(r, c, numRows, numCols)) continue
		const ni = coordsToIndex(r, c, numCols)
		if (cells[ni].wall) continue
		result.push({ index: ni, cost: cells[ni].weight })
	}

	if (!allowDiagonal) return result

	for (const { dr, dc } of DIAGONALS) {
		const r = row + dr
		const c = col + dc
		if (!inBounds(r, c, numRows, numCols)) continue
		const ni = coordsToIndex(r, c, numCols)
		if (cells[ni].wall) continue
		// No corner-cutting: both flanking orthogonal cells must be open.
		const sideA = cells[coordsToIndex(row, col + dc, numCols)]
		const sideB = cells[coordsToIndex(row + dr, col, numCols)]
		if (sideA.wall || sideB.wall) continue
		result.push({ index: ni, cost: cells[ni].weight * DIAGONAL_COST })
	}

	return result
}

// --- mutation helpers (used by the React hook on a working copy) ---

export function clearWalls(grid: Grid): void {
	for (const cell of grid.cells) cell.wall = false
}

export function clearWeights(grid: Grid): void {
	for (const cell of grid.cells) cell.weight = 1
}

export function resetGrid(grid: Grid): void {
	clearWalls(grid)
	clearWeights(grid)
	grid.startIndex = null
	grid.goalIndex = null
}
