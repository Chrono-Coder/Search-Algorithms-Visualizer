// Shared, framework-free constants for the visualizer.

import type { CellSizeKey, HeuristicName, Speed, SpeedId, ThemeId } from './types'

// Cell-size presets (px) for the Small / Medium / Large grid control.
export const CELL_SIZES: Record<CellSizeKey, number> = {
	small: 18,
	medium: 26,
	large: 36,
}

export const DEFAULT_CELL_SIZE: CellSizeKey = 'medium'

// Animation speed presets. `delay` is ms between steps of the explored wave;
// the final path is drawn at `pathDelay` so the solution always reads clearly.
export const SPEEDS: Record<SpeedId, Speed> = {
	slow: { label: 'Slow', delay: 45, pathDelay: 90 },
	medium: { label: 'Medium', delay: 14, pathDelay: 45 },
	fast: { label: 'Fast', delay: 4, pathDelay: 20 },
	instant: { label: 'Instant', delay: 0, pathDelay: 0 },
}

export const DEFAULT_SPEED: SpeedId = 'medium'

export const HEURISTICS: Record<Exclude<HeuristicName, 'zero'>, string> = {
	manhattan: 'Manhattan',
	euclidean: 'Euclidean',
	octile: 'Octile',
}

export const DEFAULT_HEURISTIC: HeuristicName = 'manhattan'

export const THEMES: { id: ThemeId; name: string }[] = [
	{ id: 'midnight', name: 'Midnight' },
	{ id: 'light', name: 'Light' },
	{ id: 'neon', name: 'Neon' },
	{ id: 'forest', name: 'Forest' },
]

export const DEFAULT_THEME: ThemeId = 'midnight'

// Cost of a diagonal step relative to an orthogonal one.
export const DIAGONAL_COST = Math.SQRT2

// Upper bound on cells so a tiny cell size on a huge monitor can't lock up the UI.
export const MAX_CELLS = 12000
