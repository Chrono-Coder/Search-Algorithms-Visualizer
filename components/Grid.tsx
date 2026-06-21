import { CSSProperties, MouseEvent, RefObject } from 'react'
import Cell from './Cell'
import type { GridDims } from '../hooks/useGridModel'

interface GridProps {
	dims: GridDims
	registerCell: (i: number, el: HTMLDivElement | null) => void
	onCellDown: (e: MouseEvent<HTMLDivElement>, index: number) => void
	onCellEnter: (e: MouseEvent<HTMLDivElement>, index: number) => void
	onMouseUp: () => void
	boardRef: RefObject<HTMLElement | null>
}

// Renders the board as a CSS Grid of exactly numCols x numRows cells, so the
// layout always tiles perfectly (no ragged last row) and logical row/col match
// the visual position. `boardRef` measures the usable area for auto-fit.
export default function Grid({ dims, registerCell, onCellDown, onCellEnter, onMouseUp, boardRef }: GridProps) {
	const { numRows, numCols, cellSize } = dims
	const count = numRows * numCols

	const cells = []
	for (let i = 0; i < count; i++) {
		cells.push(<Cell key={i} index={i} register={registerCell} onDown={onCellDown} onEnter={onCellEnter} />)
	}

	const style = { '--num-cols': String(numCols), '--cell-size': `${cellSize}px` } as CSSProperties

	return (
		<main ref={boardRef} className="board-wrap" onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
			{count > 0 && (
				// Key on the dimensions so a grid-size change (or resize) remounts every
				// cell with a fresh DOM node, fully clearing stale walls/path classes.
				<div key={`${numRows}x${numCols}@${cellSize}`} className="board" data-testid="board" style={style}>
					{cells}
				</div>
			)}
		</main>
	)
}
