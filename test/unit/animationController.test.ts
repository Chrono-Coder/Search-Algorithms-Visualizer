import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createAnimationController } from '../../lib/animationController'

function makeController(delay = 10) {
	const visits: number[] = []
	const paths: number[] = []
	const done: { cancelled: boolean }[] = []
	const ctrl = createAnimationController({
		onVisit: (i) => visits.push(i),
		onPath: (i) => paths.push(i),
		onDone: (info) => done.push(info),
		getDelay: () => delay,
	})
	return { ctrl, visits, paths, done }
}

describe('animationController', () => {
	beforeEach(() => vi.useFakeTimers())
	afterEach(() => vi.useRealTimers())

	it('steps through the explored wave then the path', () => {
		const { ctrl, visits, paths, done } = makeController(10)
		ctrl.load({ visitedOrder: [0, 1, 2], path: [0, 2] }).start()
		vi.advanceTimersByTime(200)
		expect(visits).toEqual([0, 1, 2])
		expect(paths).toEqual([0, 2])
		expect(done).toEqual([{ cancelled: false }])
		expect(ctrl.getState()).toBe('done')
	})

	it('stops cleanly on cancel mid-run and never fires again', () => {
		const { ctrl, visits, done } = makeController(10)
		ctrl.load({ visitedOrder: [0, 1, 2, 3, 4, 5, 6, 7], path: [0, 7] }).start()
		vi.advanceTimersByTime(25)
		const countAtCancel = visits.length
		expect(countAtCancel).toBeGreaterThan(0)
		expect(countAtCancel).toBeLessThan(8)
		ctrl.cancel()
		vi.advanceTimersByTime(1000)
		expect(visits.length).toBe(countAtCancel) // frozen -- this is the jank fix
		expect(done).toContainEqual({ cancelled: true })
		expect(ctrl.getState()).toBe('idle')
	})

	it('pause keeps the cursor and resume continues', () => {
		const { ctrl, visits } = makeController(10)
		ctrl.load({ visitedOrder: [0, 1, 2, 3, 4], path: [] }).start()
		vi.advanceTimersByTime(25)
		const atPause = visits.length
		ctrl.pause()
		vi.advanceTimersByTime(500)
		expect(visits.length).toBe(atPause)
		ctrl.resume()
		vi.advanceTimersByTime(500)
		expect(visits).toEqual([0, 1, 2, 3, 4])
	})

	it('never runs two timers at once when start is called repeatedly', () => {
		const { ctrl, visits } = makeController(10)
		ctrl.load({ visitedOrder: [0, 1, 2, 3], path: [] }).start()
		ctrl.start()
		ctrl.start()
		vi.advanceTimersByTime(500)
		expect(visits).toEqual([0, 1, 2, 3])
	})

	it('flushes everything synchronously at zero delay (instant)', () => {
		const { ctrl, visits, paths, done } = makeController(0)
		ctrl.load({ visitedOrder: [0, 1, 2, 3], path: [0, 3] }).start()
		expect(visits).toEqual([0, 1, 2, 3])
		expect(paths).toEqual([0, 3])
		expect(done).toEqual([{ cancelled: false }])
	})

	it('handles an empty script', () => {
		const { ctrl, done } = makeController(10)
		ctrl.load({ visitedOrder: [], path: [] }).start()
		vi.advanceTimersByTime(50)
		expect(done).toEqual([{ cancelled: false }])
	})
})
