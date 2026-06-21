import { ReactNode } from 'react'
import { motion } from 'motion/react'
import { PlayIcon, PauseIcon, StopIcon, ChevronDoubleLeftIcon, ChevronDoubleRightIcon } from '@heroicons/react/24/solid'

const slideIn = { initial: { opacity: 0, x: -16 }, animate: { opacity: 1, x: 0 }, transition: { type: 'spring' as const, stiffness: 320, damping: 30 } }
const press = { whileHover: { scale: 1.03 }, whileTap: { scale: 0.96 } }
import Select from './Select'
import { ALGORITHMS, getAlgorithm } from '../lib/algorithms'
import { MAZES } from '../lib/mazes'
import { HEURISTICS, SPEEDS } from '../lib/constants'
import type { AnimationState } from '../lib/animationController'
import type { AlgorithmId } from '../lib/types'

const HEURISTIC_OPTS = Object.entries(HEURISTICS).map(([id, name]) => ({ id, label: name }))
const SPEED_OPTS = Object.entries(SPEEDS).map(([id, s]) => ({ id, label: s.label }))
const SIZE_OPTS = [
	{ id: 'small', label: 'S' },
	{ id: 'medium', label: 'M' },
	{ id: 'large', label: 'L' },
]

interface SegOption {
	id: string
	label: string
}

function Segmented({
	options,
	value,
	onChange,
	testid,
	disabled,
}: {
	options: SegOption[]
	value: string
	onChange: (id: string) => void
	testid?: string
	disabled?: boolean
}) {
	return (
		<div className="flex gap-1 rounded-lg bg-panel-2/60 p-1 ring-1 ring-inset ring-white/10" data-testid={testid}>
			{options.map((o) => (
				<button
					key={o.id}
					type="button"
					disabled={disabled}
					data-testid={testid ? `${testid}-${o.id}` : undefined}
					onClick={() => onChange(o.id)}
					className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
						value === o.id ? 'bg-accent text-white shadow' : 'text-muted hover:bg-panel-2'
					}`}
				>
					{o.label}
				</button>
			))}
		</div>
	)
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div className="space-y-2">
			<h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h2>
			{children}
		</div>
	)
}

function Btn({
	children,
	onClick,
	variant = 'default',
	testid,
	disabled,
}: {
	children: ReactNode
	onClick: () => void
	variant?: 'default' | 'danger'
	testid?: string
	disabled?: boolean
}) {
	const styles: Record<'default' | 'danger', string> = {
		default: 'bg-panel-2 text-fg ring-1 ring-inset ring-white/10 hover:brightness-110',
		danger: 'bg-rose-900/40 text-rose-200 ring-1 ring-inset ring-rose-500/20 hover:bg-rose-900/60',
	}
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled}
			data-testid={testid}
			className={`rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]}`}
		>
			{children}
		</button>
	)
}

const LEGEND = [
	{ cssVar: '--c-start', label: 'Start' },
	{ cssVar: '--c-goal', label: 'Goal' },
	{ cssVar: '--c-wall', label: 'Wall' },
	{ cssVar: '--c-explored', label: 'Explored' },
	{ cssVar: '--c-path', label: 'Path' },
]

export interface SidebarProps {
	algorithm: string
	setAlgorithm: (id: string) => void
	heuristic: string
	setHeuristic: (id: string) => void
	allowDiagonal: boolean
	setAllowDiagonal: (val: boolean) => void
	speed: string
	setSpeed: (id: string) => void
	cellSizeKey: string
	setCellSizeKey: (id: string) => void
	mazeType: string
	setMazeType: (id: string) => void
	status: AnimationState
	canRun: boolean
	collapsed: boolean
	onToggleCollapse: () => void
	onStartPause: () => void
	onStop: () => void
	onReset: () => void
	onClearWalls: () => void
	onClearPath: () => void
	onGenerateMaze: () => void
	onRandomWeights: () => void
}

export default function Sidebar(props: SidebarProps) {
	const {
		algorithm,
		setAlgorithm,
		heuristic,
		setHeuristic,
		allowDiagonal,
		setAllowDiagonal,
		speed,
		setSpeed,
		cellSizeKey,
		setCellSizeKey,
		mazeType,
		setMazeType,
		status,
		canRun,
		collapsed,
		onToggleCollapse,
		onStartPause,
		onStop,
		onReset,
		onClearWalls,
		onClearPath,
		onGenerateMaze,
		onRandomWeights,
	} = props

	const algo = getAlgorithm(algorithm as AlgorithmId)
	const running = status === 'running'
	const paused = status === 'paused'
	const startLabel = running ? 'Pause' : paused ? 'Resume' : 'Start Search'
	const startDisabled = !canRun && !running && !paused

	// --- collapsed rail: just play/pause + stop + expand ---
	if (collapsed) {
		return (
			<motion.aside
				{...slideIn}
				className="absolute left-0 top-0 z-20 flex h-screen w-14 shrink-0 flex-col items-center gap-3 border-r border-white/10 bg-panel/70 py-4 text-fg shadow-2xl backdrop-blur-2xl"
			>
				<button
					type="button"
					onClick={onToggleCollapse}
					title="Expand panel"
					data-testid="expand-sidebar"
					className="rounded-lg p-2 text-muted transition hover:bg-panel-2 hover:text-fg"
				>
					<ChevronDoubleRightIcon className="h-5 w-5" />
				</button>
				<div className="my-1 h-px w-7 bg-white/10" />
				<motion.button
					{...press}
					type="button"
					onClick={onStartPause}
					disabled={startDisabled}
					title={startLabel}
					data-testid="start-pause"
					className="rounded-full bg-accent p-3 text-white shadow-lg shadow-accent/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-panel-2 disabled:text-muted disabled:shadow-none"
				>
					{running ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="h-5 w-5" />}
				</motion.button>
				<motion.button
					{...press}
					type="button"
					onClick={onStop}
					title="Stop"
					data-testid="stop"
					className="rounded-full bg-panel-2 p-3 text-fg ring-1 ring-inset ring-white/10 transition hover:brightness-110"
				>
					<StopIcon className="h-5 w-5" />
				</motion.button>
			</motion.aside>
		)
	}

	return (
		<motion.aside
			{...slideIn}
			className="absolute left-0 top-0 z-20 flex h-screen w-72 shrink-0 flex-col gap-5 overflow-y-auto border-r border-white/10 bg-panel/70 p-5 text-fg shadow-2xl backdrop-blur-2xl"
		>
			<header className="flex items-start justify-between gap-2">
				<div>
					<h1 className="text-lg font-bold tracking-tight">Pathfinding Visualizer</h1>
					<p className="mt-1 text-xs text-muted">Click to place start &amp; goal, then drag to draw walls.</p>
				</div>
				<button
					type="button"
					onClick={onToggleCollapse}
					title="Collapse panel"
					data-testid="collapse-sidebar"
					className="-mr-1 shrink-0 rounded-lg p-1.5 text-muted transition hover:bg-panel-2 hover:text-fg"
				>
					<ChevronDoubleLeftIcon className="h-5 w-5" />
				</button>
			</header>

			<motion.button
				{...press}
				type="button"
				onClick={onStartPause}
				disabled={startDisabled}
				data-testid="start-pause"
				className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-panel-2 disabled:text-muted disabled:shadow-none"
			>
				{startLabel}
			</motion.button>
			{!canRun && <p className="-mt-2 text-xs text-amber-400/80">Place a start and goal to begin.</p>}

			<Section title="Algorithm">
				<Select options={ALGORITHMS} value={algorithm} onChange={setAlgorithm} disabled={running} testid="algorithm-select" />
				<p className="text-xs text-muted">{algo.desc}</p>
			</Section>

			<Section title="Heuristic">
				<Segmented options={HEURISTIC_OPTS} value={heuristic} onChange={setHeuristic} testid="heuristic" disabled={running} />
				<label className="flex cursor-pointer items-center justify-between rounded-lg bg-panel-2/60 px-3 py-2 text-sm ring-1 ring-inset ring-white/10">
					<span>Allow diagonal moves</span>
					<input
						type="checkbox"
						checked={allowDiagonal}
						onChange={(e) => setAllowDiagonal(e.target.checked)}
						disabled={running}
						data-testid="diagonal-toggle"
						className="h-4 w-4 accent-accent"
					/>
				</label>
			</Section>

			<Section title="Speed">
				<Segmented options={SPEED_OPTS} value={speed} onChange={setSpeed} testid="speed" />
			</Section>

			<Section title="Grid size">
				<Segmented options={SIZE_OPTS} value={cellSizeKey} onChange={setCellSizeKey} testid="grid-size" disabled={running} />
			</Section>

			<Section title="Maze & walls">
				<Select options={MAZES} value={mazeType} onChange={setMazeType} disabled={running} testid="maze-select" />
				<div className="grid grid-cols-2 gap-2">
					<Btn onClick={onGenerateMaze} testid="generate-maze" disabled={running}>
						Generate
					</Btn>
					<Btn onClick={onRandomWeights} testid="random-weights" disabled={running}>
						Random weights
					</Btn>
				</div>
			</Section>

			<Section title="Actions">
				<div className="grid grid-cols-2 gap-2">
					<Btn onClick={onClearPath} testid="clear-path">
						Clear path
					</Btn>
					<Btn onClick={onClearWalls} testid="clear-walls">
						Clear walls
					</Btn>
					<Btn onClick={onReset} variant="danger" testid="reset">
						Reset all
					</Btn>
				</div>
			</Section>

			<Section title="Legend">
				<ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-fg/90">
					{LEGEND.map((l) => (
						<li key={l.label} className="flex items-center gap-2">
							<span className="inline-block h-3 w-3 rounded-sm ring-1 ring-white/15" style={{ background: `rgb(var(${l.cssVar}))` }} />
							{l.label}
						</li>
					))}
				</ul>
			</Section>
		</motion.aside>
	)
}
