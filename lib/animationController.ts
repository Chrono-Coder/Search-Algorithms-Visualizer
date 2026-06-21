// Framework-free animation controller -- the single owner of the replay timer.
//
// This replaces the old tangle of `isAnimating ∈ {0,1,2,-1,-2}` + a render-reset
// `let counter` + multiple uncleaned setIntervals that made cancelling mid-search
// janky. Guarantees:
//   * exactly one timer is ever live (every (re)start clears the previous one),
//   * a monotonically increasing runToken neutralises any in-flight callback
//     after pause/cancel/load, so a cancel reliably stops everything,
//   * pause keeps the cursor; resume continues; cancel resets it.
//
// It steps through `visitedOrder` (the explored wave) then `path`, invoking the
// injected onVisit/onPath/onDone callbacks. Visual updates live in those
// callbacks (the React layer toggles classes via refs) -- the controller itself
// knows nothing about the DOM.

export type AnimationState = 'idle' | 'running' | 'paused' | 'done'
type Phase = 'explore' | 'path'

export interface ControllerOptions {
	onVisit?: (index: number) => void
	onPath?: (index: number) => void
	onDone?: (info: { cancelled: boolean }) => void
	getDelay?: (phase: Phase) => number
}

export interface AnimationController {
	load(script: { visitedOrder?: number[]; path?: number[] }): AnimationController
	start(): AnimationController
	resume(): AnimationController
	pause(): AnimationController
	cancel(): AnimationController
	reset(): AnimationController
	getState(): AnimationState
	isRunning(): boolean
	isPaused(): boolean
}

export function createAnimationController({ onVisit, onPath, onDone, getDelay }: ControllerOptions): AnimationController {
	let visitedOrder: number[] = []
	let path: number[] = []
	let cursor = 0
	let phase: Phase = 'explore'
	let state: AnimationState = 'idle'
	let timerId: ReturnType<typeof setTimeout> | null = null
	let runToken = 0

	const clearTimer = () => {
		if (timerId !== null) {
			clearTimeout(timerId)
			timerId = null
		}
	}

	// Advance one unit; returns true when the whole script is finished.
	const step = (): boolean => {
		if (phase === 'explore') {
			if (cursor < visitedOrder.length) {
				onVisit?.(visitedOrder[cursor++])
				return false
			}
			phase = 'path'
			cursor = 0
		}
		if (phase === 'path') {
			if (cursor < path.length) {
				onPath?.(path[cursor++])
				return false
			}
			return true
		}
		return true
	}

	const finish = (cancelled: boolean) => {
		clearTimer()
		state = cancelled ? 'idle' : 'done'
		onDone?.({ cancelled })
	}

	const delayFor = () => (getDelay ? getDelay(phase) : 16)

	const schedule = (token: number) => {
		const delay = delayFor()
		if (delay <= 0) {
			// Instant: flush everything now, still honouring the token guard.
			let done = false
			while (!done) {
				if (token !== runToken) return
				done = step()
			}
			finish(false)
			return
		}
		timerId = setTimeout(() => tick(token), delay)
	}

	const tick = (token: number) => {
		if (token !== runToken) return // stale callback after pause/cancel/load
		const done = step()
		if (done) {
			finish(false)
			return
		}
		schedule(token)
	}

	const controller: AnimationController = {
		load({ visitedOrder: vo = [], path: p = [] }) {
			clearTimer()
			runToken++
			visitedOrder = vo
			path = p
			cursor = 0
			phase = 'explore'
			state = 'idle'
			return controller
		},

		start() {
			if (state === 'running' || state === 'done') return controller
			state = 'running'
			runToken++
			schedule(runToken)
			return controller
		},

		resume() {
			return controller.start()
		},

		pause() {
			if (state !== 'running') return controller
			clearTimer()
			runToken++ // invalidate any scheduled tick
			state = 'paused'
			return controller
		},

		cancel() {
			clearTimer()
			runToken++
			const wasActive = state === 'running' || state === 'paused'
			cursor = 0
			phase = 'explore'
			state = 'idle'
			if (wasActive) onDone?.({ cancelled: true })
			return controller
		},

		reset() {
			clearTimer()
			runToken++
			visitedOrder = []
			path = []
			cursor = 0
			phase = 'explore'
			state = 'idle'
			return controller
		},

		getState: () => state,
		isRunning: () => state === 'running',
		isPaused: () => state === 'paused',
	}

	return controller
}
