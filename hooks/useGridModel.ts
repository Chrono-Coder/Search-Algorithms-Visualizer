// Owns the mutable grid model + the cell-DOM ref registry, and exposes edit
// operations that update the model AND the cell's class in O(1) -- so drawing
// walls never re-renders the (potentially thousands of) cells. React state is
// only bumped (`version`) for structural changes so the rest of the UI can react.

import { RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { createGrid, fitDimensions, clearWalls as modelClearWalls, clearWeights as modelClearWeights } from '../lib/grid'
import { ensureConnected } from '../lib/mazes'
import { CELL_SIZES } from '../lib/constants'
import type { CellSizeKey, Grid } from '../lib/types'

export const CLS = {
	wall: 'wall',
	start: 'start',
	goal: 'goal',
	explored: 'explored',
	path: 'path',
	weighted: 'weighted',
	pulse: 'animate-scale',
} as const

export interface GridDims {
	numRows: number
	numCols: number
	cellSize: number
}

type CellNode = HTMLDivElement | null

export interface GridModel {
	modelRef: RefObject<Grid>
	cellRefs: RefObject<CellNode[]>
	dims: GridDims
	version: number
	registerCell: (i: number, el: CellNode) => void
	setStart: (i: number) => void
	setGoal: (i: number) => void
	paintWall: (i: number, value: boolean) => void
	clearWalls: () => void
	clearWeights: () => void
	randomizeWeights: () => void
	applyWalls: (isWall: boolean[]) => void
	clearPathClasses: () => void
	resetGridState: () => void
}

export function useGridModel({ boardRef, cellSizeKey }: { boardRef: RefObject<HTMLElement | null>; cellSizeKey: CellSizeKey }): GridModel {
	const modelRef = useRef<Grid>(createGrid({ numRows: 1, numCols: 1 }))
	const cellRefs = useRef<CellNode[]>([])
	const [dims, setDims] = useState<GridDims>({ numRows: 0, numCols: 0, cellSize: CELL_SIZES[cellSizeKey] || 26 })
	const [version, setVersion] = useState(0)

	const setClass = useCallback((i: number, cls: string, on: boolean) => {
		const n = cellRefs.current[i]
		if (n) n.classList.toggle(cls, on)
	}, [])
	const registerCell = useCallback((i: number, el: CellNode) => {
		cellRefs.current[i] = el
	}, [])

	// Build a fresh grid sized to the board area and the chosen cell size.
	const rebuild = useCallback(
		(sizeKey: CellSizeKey) => {
			const el = boardRef.current
			if (!el) return
			const cellSize = CELL_SIZES[sizeKey] || CELL_SIZES.medium
			const { numCols, numRows } = fitDimensions(el.clientWidth, el.clientHeight, cellSize)
			modelRef.current = createGrid({ numRows, numCols, cellSize })
			cellRefs.current = new Array(numRows * numCols)
			setDims({ numRows, numCols, cellSize })
			setVersion((v) => v + 1)
		},
		[boardRef]
	)

	// Initial build + debounced rebuild on resize / cell-size change.
	useEffect(() => {
		rebuild(cellSizeKey)
		let t: ReturnType<typeof setTimeout>
		const onResize = () => {
			clearTimeout(t)
			t = setTimeout(() => rebuild(cellSizeKey), 120)
		}
		window.addEventListener('resize', onResize)
		return () => {
			clearTimeout(t)
			window.removeEventListener('resize', onResize)
		}
	}, [cellSizeKey, rebuild])

	// --- visual class sweeps ---
	const forEachCell = (fn: (n: HTMLDivElement) => void) => cellRefs.current.forEach((n) => n && fn(n))
	const clearPathClasses = useCallback(() => {
		forEachCell((n) => {
			n.classList.remove(CLS.explored, CLS.path, CLS.pulse)
		})
	}, [])

	// --- edit operations (model + class, no re-render) ---
	const setStart = useCallback((i: number) => {
		const m = modelRef.current
		if (m.cells[i].wall) return
		if (m.startIndex != null) setClass(m.startIndex, CLS.start, false)
		m.startIndex = i
		setClass(i, CLS.start, true)
		setVersion((v) => v + 1)
	}, [setClass])

	const setGoal = useCallback((i: number) => {
		const m = modelRef.current
		if (m.cells[i].wall || i === m.startIndex) return
		if (m.goalIndex != null) setClass(m.goalIndex, CLS.goal, false)
		m.goalIndex = i
		setClass(i, CLS.goal, true)
		setVersion((v) => v + 1)
	}, [setClass])

	const paintWall = useCallback((i: number, value: boolean) => {
		const m = modelRef.current
		if (i === m.startIndex || i === m.goalIndex) return
		m.cells[i].wall = value
		setClass(i, CLS.wall, value)
		if (value) setClass(i, CLS.weighted, false)
	}, [setClass])

	const clearWalls = useCallback(() => {
		modelClearWalls(modelRef.current)
		forEachCell((n) => n.classList.remove(CLS.wall))
	}, [])

	const randomizeWeights = useCallback(() => {
		const m = modelRef.current
		modelClearWeights(m)
		m.cells.forEach((cell, i) => {
			if (cell.wall || i === m.startIndex || i === m.goalIndex) return
			if (Math.random() < 0.35) {
				cell.weight = 2 + Math.floor(Math.random() * 8)
				setClass(i, CLS.weighted, true)
			} else {
				setClass(i, CLS.weighted, false)
			}
		})
		setVersion((v) => v + 1)
	}, [setClass])

	const clearWeights = useCallback(() => {
		modelClearWeights(modelRef.current)
		forEachCell((n) => n.classList.remove(CLS.weighted))
	}, [])

	const applyWalls = useCallback((isWall: boolean[]) => {
		const m = modelRef.current
		ensureConnected(isWall, { numRows: m.numRows, numCols: m.numCols, start: m.startIndex, goal: m.goalIndex })
		m.cells.forEach((cell, i) => {
			const w = !!isWall[i] && i !== m.startIndex && i !== m.goalIndex
			cell.wall = w
			setClass(i, CLS.wall, w)
			if (w) setClass(i, CLS.weighted, false)
		})
		setVersion((v) => v + 1)
	}, [setClass])

	const resetGridState = useCallback(() => {
		const m = modelRef.current
		m.cells.forEach((c) => {
			c.wall = false
			c.weight = 1
		})
		m.startIndex = null
		m.goalIndex = null
		forEachCell((n) => n.classList.remove(CLS.wall, CLS.start, CLS.goal, CLS.explored, CLS.path, CLS.weighted, CLS.pulse))
		setVersion((v) => v + 1)
	}, [])

	return {
		modelRef,
		cellRefs,
		dims,
		version,
		registerCell,
		setStart,
		setGoal,
		paintWall,
		clearWalls,
		clearWeights,
		randomizeWeights,
		applyWalls,
		clearPathClasses,
		resetGridState,
	}
}
