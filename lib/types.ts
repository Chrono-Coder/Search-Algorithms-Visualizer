// Shared, framework-free types for the pathfinding core.

export interface Cell {
	index: number
	row: number
	col: number
	weight: number
	wall: boolean
}

export interface Grid {
	numRows: number
	numCols: number
	cellSize: number
	cells: Cell[]
	startIndex: number | null
	goalIndex: number | null
}

export interface Neighbor {
	index: number
	cost: number
}

export type RNG = () => number

export type HeuristicName = 'manhattan' | 'euclidean' | 'octile' | 'zero'
export type HeuristicFn = (a: number, b: number, grid: Grid) => number

export type AlgorithmId = 'astar' | 'dijkstra' | 'greedy' | 'bfs' | 'dfs' | 'bidir'

export interface RunOptions {
	algorithm?: AlgorithmId
	start: number | null
	goal: number | null
	heuristic?: HeuristicName
	allowDiagonal?: boolean
	rng?: RNG
}

export interface RunStats {
	visited: number
	pathLength: number
}

export interface RunResult {
	found: boolean
	path: number[]
	visitedOrder: number[]
	cost: number
	stats: RunStats
}

export interface MazeOptions {
	numRows: number
	numCols: number
	rng?: RNG
	density?: number
}

export type MazeFn = (opts: MazeOptions) => boolean[]

export type SpeedId = 'slow' | 'medium' | 'fast' | 'instant'
export interface Speed {
	label: string
	delay: number
	pathDelay: number
}

export type CellSizeKey = 'small' | 'medium' | 'large'

// Imperative drawing surface for the self-drawing solution line. The animation
// controller calls path() as it steps the final path; the Board owns the SVG.
export interface VizApi {
	path(index: number): void // extend the self-drawing solution line
	clear(): void // reset the line
}
