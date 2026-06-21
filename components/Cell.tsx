import { memo, MouseEvent } from 'react'

interface CellProps {
	index: number
	register: (i: number, el: HTMLDivElement | null) => void
	onDown: (e: MouseEvent<HTMLDivElement>, index: number) => void
	onEnter: (e: MouseEvent<HTMLDivElement>, index: number) => void
}

// A single grid cell. Memoised and given stable props so it renders exactly
// once -- all subsequent visual changes happen via classList on its DOM node
// (registered through the ref), never through React re-renders.
function Cell({ index, register, onDown, onEnter }: CellProps) {
	return (
		<div
			className="cell"
			data-cell
			data-index={index}
			ref={(el) => register(index, el)}
			onMouseDown={(e) => onDown(e, index)}
			onMouseEnter={(e) => onEnter(e, index)}
		/>
	)
}

export default memo(Cell)
