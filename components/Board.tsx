import { CSSProperties, MouseEvent, RefObject, useEffect, useRef } from 'react'
import Cell from './Cell'
import type { GridDims } from '../hooks/useGridModel'
import type { VizApi } from '../lib/types'

interface BoardProps {
	dims: GridDims
	registerCell: (i: number, el: HTMLDivElement | null) => void
	onCellDown: (e: MouseEvent<HTMLDivElement>, index: number) => void
	onCellEnter: (e: MouseEvent<HTMLDivElement>, index: number) => void
	onMouseUp: () => void
	boardRef: RefObject<HTMLElement | null>
	vizRef: RefObject<VizApi | null>
}

// Renders the interactive cell grid (walls / start / goal / explored flood) plus
// a pointer-events-none SVG overlay aligned over it, whose <path> draws the
// solution line in as the animation steps. Exposes an imperative VizApi.
export default function Board({ dims, registerCell, onCellDown, onCellEnter, onMouseUp, boardRef, vizRef }: BoardProps) {
	const { numRows, numCols, cellSize } = dims
	const count = numRows * numCols
	const pathRef = useRef<SVGPathElement>(null)
	const boardW = numCols * cellSize
	const boardH = numRows * cellSize

	// (Re)build the VizApi whenever the grid is rebuilt.
	useEffect(() => {
		const svgPath = pathRef.current
		if (!svgPath || count === 0) return
		const cx = (i: number) => ((i % numCols) + 0.5) * cellSize
		const cy = (i: number) => (Math.floor(i / numCols) + 0.5) * cellSize
		let d = ''
		const api: VizApi = {
			path(i) {
				d += `${d ? 'L' : 'M'}${cx(i).toFixed(1)} ${cy(i).toFixed(1)}`
				svgPath.setAttribute('d', d)
			},
			clear() {
				d = ''
				svgPath.setAttribute('d', '')
			},
		}
		vizRef.current = api
		return () => {
			if (vizRef.current === api) vizRef.current = null
		}
	}, [numCols, numRows, cellSize, count, vizRef])

	const cells = []
	for (let i = 0; i < count; i++) {
		cells.push(<Cell key={i} index={i} register={registerCell} onDown={onCellDown} onEnter={onCellEnter} />)
	}
	const style = { '--num-cols': String(numCols), '--cell-size': `${cellSize}px` } as CSSProperties

	return (
		<main ref={boardRef} className="board-wrap" onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
			{count > 0 && (
				<div className="board-stack" style={{ position: 'relative', width: boardW, height: boardH }}>
					<div key={`${numRows}x${numCols}@${cellSize}`} className="board" data-testid="board" style={style}>
						{cells}
					</div>
					<svg
						className="viz-path"
						style={{ position: 'absolute', left: 0, top: 0, width: boardW, height: boardH, pointerEvents: 'none', zIndex: 2 }}
						width={boardW}
						height={boardH}
					>
						<defs>
							<filter id="pathglow" x="-20%" y="-20%" width="140%" height="140%">
								<feGaussianBlur stdDeviation="1.6" result="b" />
								<feMerge>
									<feMergeNode in="b" />
									<feMergeNode in="SourceGraphic" />
								</feMerge>
							</filter>
						</defs>
						<path
							ref={pathRef}
							data-testid="viz-path"
							d=""
							fill="none"
							stroke="rgb(var(--c-path))"
							strokeWidth="4"
							strokeLinecap="round"
							strokeLinejoin="round"
							filter="url(#pathglow)"
						/>
					</svg>
				</div>
			)}
		</main>
	)
}
