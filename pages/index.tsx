import Head from 'next/head'
import { MouseEvent, useEffect, useRef, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Grid from '../components/Grid'
import StatsBox, { Stats } from '../components/StatsBox'
import { useGridModel } from '../hooks/useGridModel'
import { useAnimationController } from '../hooks/useAnimationController'
import { run } from '../lib/algorithms'
import { getMaze } from '../lib/mazes'
import { SPEEDS, DEFAULT_SPEED, DEFAULT_HEURISTIC, DEFAULT_CELL_SIZE, DEFAULT_THEME } from '../lib/constants'
import type { AlgorithmId, CellSizeKey, HeuristicName, Speed, SpeedId, ThemeId } from '../lib/types'

const round = (n: number, p = 1000) => Math.round(n * p) / p

export default function Home() {
	const [algorithm, setAlgorithm] = useState<AlgorithmId>('astar')
	const [heuristic, setHeuristic] = useState<HeuristicName>(DEFAULT_HEURISTIC)
	const [allowDiagonal, setAllowDiagonal] = useState(false)
	const [speed, setSpeed] = useState<SpeedId>(DEFAULT_SPEED)
	const [cellSizeKey, setCellSizeKey] = useState<CellSizeKey>(DEFAULT_CELL_SIZE)
	const [mazeType, setMazeType] = useState('backtracker')
	const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME)
	const [collapsed, setCollapsed] = useState(false)
	const [stats, setStats] = useState<Stats | null>(null)

	// Restore + persist theme and collapsed state across visits. Restoring in an
	// effect (not a lazy initializer) keeps SSR and the first client render
	// identical, avoiding a hydration mismatch.
	useEffect(() => {
		/* eslint-disable react-hooks/set-state-in-effect -- one-time restore of persisted prefs after mount */
		const t = localStorage.getItem('savv-theme') as ThemeId | null
		if (t) setTheme(t)
		setCollapsed(localStorage.getItem('savv-collapsed') === '1')
		/* eslint-enable react-hooks/set-state-in-effect */
	}, [])
	useEffect(() => {
		localStorage.setItem('savv-theme', theme)
	}, [theme])
	useEffect(() => {
		localStorage.setItem('savv-collapsed', collapsed ? '1' : '0')
	}, [collapsed])

	const boardRef = useRef<HTMLElement>(null)
	const grid = useGridModel({ boardRef, cellSizeKey })

	// Always-current speed accessor for the controller's live delay.
	const speedRef = useRef<() => Speed>(() => SPEEDS.medium)
	useEffect(() => {
		speedRef.current = () => SPEEDS[speed] || SPEEDS.medium
	}, [speed])

	const { controller, status, setStatus } = useAnimationController({
		cellRefs: grid.cellRefs,
		modelRef: grid.modelRef,
		getSpeedRef: speedRef,
	})

	const model = grid.modelRef.current
	const canRun = model.startIndex != null && model.goalIndex != null

	// --- interactions: place start/goal, then drag to paint walls ---
	const mouseDown = useRef(false)
	const paintAdd = useRef(true)

	function stopAndClearPath() {
		controller.cancel()
		grid.clearPathClasses()
		setStatus('idle')
	}

	function onCellDown(e: MouseEvent<HTMLDivElement>, index: number) {
		e.preventDefault()
		const m = grid.modelRef.current
		if (m.startIndex == null) return grid.setStart(index)
		if (m.goalIndex == null && index !== m.startIndex) return grid.setGoal(index)
		if (index === m.startIndex || index === m.goalIndex) return
		mouseDown.current = true
		paintAdd.current = !m.cells[index].wall
		stopAndClearPath()
		grid.paintWall(index, paintAdd.current)
	}

	function onCellEnter(_e: MouseEvent<HTMLDivElement>, index: number) {
		if (!mouseDown.current) return
		const m = grid.modelRef.current
		if (index === m.startIndex || index === m.goalIndex) return
		grid.paintWall(index, paintAdd.current)
	}

	function onMouseUp() {
		mouseDown.current = false
	}

	// --- run / pause / resume ---
	function onStartPause() {
		const st = controller.getState()
		if (st === 'running') {
			controller.pause()
			setStatus('paused')
			return
		}
		if (st === 'paused') {
			controller.resume()
			setStatus('running')
			return
		}
		const m = grid.modelRef.current
		if (m.startIndex == null || m.goalIndex == null) return
		controller.cancel()
		grid.clearPathClasses()

		const t0 = performance.now()
		const result = run(m, { algorithm, start: m.startIndex, goal: m.goalIndex, heuristic, allowDiagonal })
		const elapsed = performance.now() - t0

		setStats({
			found: result.found,
			cost: round(result.cost),
			time: round(elapsed),
			visited: result.stats.visited,
			pathLength: result.stats.pathLength,
		})
		controller.load({ visitedOrder: result.visitedOrder, path: result.found ? result.path : [] })
		setStatus('running')
		controller.start() // for "instant", this finishes synchronously -> onDone sets 'done'
	}

	// --- actions (each cancels any running animation first) ---
	function onReset() {
		controller.cancel()
		grid.resetGridState()
		setStatus('idle')
		setStats(null)
	}
	function onClearWalls() {
		controller.cancel()
		grid.clearWalls()
		grid.clearPathClasses()
		setStatus('idle')
	}
	function onClearPath() {
		stopAndClearPath()
	}
	function onGenerateMaze() {
		controller.cancel()
		grid.clearPathClasses()
		const m = grid.modelRef.current
		const isWall = getMaze(mazeType).fn({ numRows: m.numRows, numCols: m.numCols, rng: Math.random })
		grid.applyWalls(isWall)
		setStatus('idle')
		setStats(null)
	}
	function onRandomWeights() {
		controller.cancel()
		grid.clearPathClasses()
		grid.randomizeWeights()
		setStatus('idle')
	}

	// Changing how the search behaves invalidates a shown result.
	const onAlgorithm = (id: string) => {
		stopAndClearPath()
		setAlgorithm(id as AlgorithmId)
	}
	const onHeuristic = (id: string) => {
		stopAndClearPath()
		setHeuristic(id as HeuristicName)
	}
	const onDiagonal = (val: boolean) => {
		stopAndClearPath()
		setAllowDiagonal(val)
	}
	const onCellSize = (key: string) => {
		controller.cancel()
		setStatus('idle')
		setStats(null)
		setCellSizeKey(key as CellSizeKey) // triggers a grid rebuild in the hook
	}

	return (
		<>
			<Head>
				<title>Search Algorithm Visualizer</title>
				<meta name="viewport" content="width=device-width, initial-scale=1" />
			</Head>
			{/* The grid fills the whole viewport; the sidebar floats on top, so the
			    cells under the menu always exist and are simply revealed when it
			    collapses (no rebuild, no wiped maze). */}
			<div data-theme={theme} className="relative h-screen w-screen overflow-hidden bg-board" onMouseUp={onMouseUp}>
				<Grid
					dims={grid.dims}
					registerCell={grid.registerCell}
					onCellDown={onCellDown}
					onCellEnter={onCellEnter}
					onMouseUp={onMouseUp}
					boardRef={boardRef}
				/>
				<StatsBox stats={stats} />
				<Sidebar
					algorithm={algorithm}
					setAlgorithm={onAlgorithm}
					heuristic={heuristic}
					setHeuristic={onHeuristic}
					allowDiagonal={allowDiagonal}
					setAllowDiagonal={onDiagonal}
					speed={speed}
					setSpeed={(id) => setSpeed(id as SpeedId)}
					cellSizeKey={cellSizeKey}
					setCellSizeKey={onCellSize}
					mazeType={mazeType}
					setMazeType={setMazeType}
					theme={theme}
					setTheme={(id) => setTheme(id as ThemeId)}
					status={status}
					canRun={canRun}
					collapsed={collapsed}
					onToggleCollapse={() => setCollapsed((c) => !c)}
					onStartPause={onStartPause}
					onStop={onClearPath}
					onReset={onReset}
					onClearWalls={onClearWalls}
					onClearPath={onClearPath}
					onGenerateMaze={onGenerateMaze}
					onRandomWeights={onRandomWeights}
				/>
			</div>
		</>
	)
}
