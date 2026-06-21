import { describe, it, expect } from 'vitest'
import { createGrid, fitDimensions, neighbors, indexToCoords, coordsToIndex } from '../../lib/grid'
import { MAX_CELLS } from '../../lib/constants'

describe('grid model', () => {
	it('creates a perfect rectangle of cells', () => {
		const g = createGrid({ numRows: 4, numCols: 6 })
		expect(g.cells).toHaveLength(24)
		expect(g.cells[0]).toMatchObject({ index: 0, row: 0, col: 0, weight: 1, wall: false })
		expect(g.cells[23]).toMatchObject({ index: 23, row: 3, col: 5 })
	})

	it('round-trips index <-> coords', () => {
		const numCols = 7
		for (const i of [0, 6, 7, 20, 41]) {
			const { row, col } = indexToCoords(i, numCols)
			expect(coordsToIndex(row, col, numCols)).toBe(i)
		}
	})

	describe('fitDimensions', () => {
		it('derives a perfect rectangle from the board area', () => {
			const { numCols, numRows } = fitDimensions(800, 600, 26)
			expect(numCols).toBe(Math.floor(800 / 26))
			expect(numRows).toBe(Math.floor(600 / 26))
		})

		it('never returns zero dimensions', () => {
			const { numCols, numRows } = fitDimensions(5, 5, 26)
			expect(numCols).toBeGreaterThanOrEqual(1)
			expect(numRows).toBeGreaterThanOrEqual(1)
		})

		it('caps total cells at MAX_CELLS', () => {
			const { numCols, numRows } = fitDimensions(100000, 100000, 1)
			expect(numCols * numRows).toBeLessThanOrEqual(MAX_CELLS)
		})
	})

	describe('neighbors', () => {
		it('respects the column boundary (no row-wrap on col 0)', () => {
			const g = createGrid({ numRows: 3, numCols: 3 })
			const ns = neighbors(g, 3)
				.map((n) => n.index)
				.sort((a, b) => a - b)
			expect(ns).toEqual([0, 4, 6])
		})

		it('returns 4 orthogonal neighbors for an interior cell', () => {
			const g = createGrid({ numRows: 3, numCols: 3 })
			const ns = neighbors(g, 4)
				.map((n) => n.index)
				.sort((a, b) => a - b)
			expect(ns).toEqual([1, 3, 5, 7])
		})

		it('adds diagonals when allowDiagonal is true', () => {
			const g = createGrid({ numRows: 3, numCols: 3 })
			const ns = neighbors(g, 4, true)
			expect(ns).toHaveLength(8)
		})

		it('excludes walls', () => {
			const g = createGrid({ numRows: 3, numCols: 3 })
			g.cells[1].wall = true
			const ns = neighbors(g, 4).map((n) => n.index)
			expect(ns).not.toContain(1)
		})

		it('prevents diagonal corner-cutting through walls', () => {
			const g = createGrid({ numRows: 3, numCols: 3 })
			g.cells[1].wall = true // up
			g.cells[5].wall = true // right
			const ns = neighbors(g, 4, true).map((n) => n.index)
			expect(ns).not.toContain(2)
		})

		it('weights diagonal steps by sqrt(2)', () => {
			const g = createGrid({ numRows: 3, numCols: 3 })
			const ns = neighbors(g, 4, true)
			const diag = ns.find((n) => n.index === 0) // up-left
			expect(diag?.cost).toBeCloseTo(Math.SQRT2)
		})
	})
})
