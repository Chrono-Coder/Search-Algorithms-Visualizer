export interface Stats {
	found: boolean
	cost: number
	time: number
	visited: number
	pathLength: number
}

// Compact results readout floating over the board.
export default function StatsBox({ stats }: { stats: Stats | null }) {
	if (!stats) return null
	const { found, cost, time, visited, pathLength } = stats
	return (
		<div className="statsbox" data-testid="statsbox">
			{!found && (
				<span className="statsbox__nopath" data-testid="no-path">
					No path found
				</span>
			)}
			<div className="statsbox__row">
				<span>Time</span>
				<b data-testid="stat-time">{time} ms</b>
			</div>
			<div className="statsbox__row">
				<span>Cost</span>
				<b data-testid="stat-cost">{found ? cost : '—'}</b>
			</div>
			<div className="statsbox__row">
				<span>Visited</span>
				<b data-testid="stat-visited">{visited}</b>
			</div>
			<div className="statsbox__row">
				<span>Path</span>
				<b data-testid="stat-path">{found ? pathLength : '—'}</b>
			</div>
		</div>
	)
}
