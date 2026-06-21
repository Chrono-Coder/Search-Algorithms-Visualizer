import { ClockIcon, MapPinIcon, ScaleIcon, MagnifyingGlassIcon, ChartBarIcon, ChevronUpIcon } from '@heroicons/react/24/outline'

export interface Stats {
	found: boolean
	cost: number
	time: number
	visited: number
	pathLength: number
	algorithm: string
}

// A compact corner pill (always shows the outcome) that expands to the full,
// labelled metrics breakdown on hover/focus.
export default function StatsBox({ stats }: { stats: Stats | null }) {
	if (!stats) return null
	const { found, cost, time, visited, pathLength, algorithm } = stats

	const rows = [
		{ Icon: ClockIcon, label: 'Solve time', value: time, unit: 'ms', desc: 'How long the algorithm took to run', testid: 'stat-time' },
		{ Icon: MapPinIcon, label: 'Path length', value: found ? pathLength : '—', unit: found ? 'tiles' : '', desc: 'Tiles from start to goal', testid: 'stat-path' },
		{ Icon: ScaleIcon, label: 'Path cost', value: found ? cost : '—', unit: '', desc: 'Total weight of tiles on the route', testid: 'stat-cost' },
		{ Icon: MagnifyingGlassIcon, label: 'Explored', value: visited, unit: 'tiles', desc: 'Tiles the search examined', testid: 'stat-visited' },
	]

	return (
		<div className="statsdock" data-testid="stats-dock" tabIndex={0}>
			<div className="statsbox" data-testid="statsbox" role="tooltip">
				<div className="statsbox__head">
					<span className="statsbox__algo">{algorithm}</span>
					<span className={`statsbox__badge ${found ? 'statsbox__badge--ok' : 'statsbox__badge--bad'}`}>{found ? 'Route found' : 'No route'}</span>
				</div>
				<ul className="statsbox__list">
					{rows.map(({ Icon, label, value, unit, desc, testid }) => (
						<li key={label} className="statsbox__metric">
							<Icon className="statsbox__icon" aria-hidden="true" />
							<div className="statsbox__text">
								<div className="statsbox__top">
									<span className="statsbox__label">{label}</span>
									<span className="statsbox__val">
										<b data-testid={testid}>{value}</b>
										{unit && <em>{unit}</em>}
									</span>
								</div>
								<span className="statsbox__desc">{desc}</span>
							</div>
						</li>
					))}
				</ul>
			</div>

			<button type="button" className="statspill" aria-label="Search metrics">
				<ChartBarIcon className="statspill__icon" aria-hidden="true" />
				{found ? (
					<span className="statspill__status statspill__status--ok">Route found</span>
				) : (
					<span className="statspill__status statspill__status--bad" data-testid="no-path">
						No route
					</span>
				)}
				<ChevronUpIcon className="statspill__chev" aria-hidden="true" />
			</button>
		</div>
	)
}
