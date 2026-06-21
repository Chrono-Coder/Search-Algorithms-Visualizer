// React wrapper around the framework-free animation controller. Wires its
// step callbacks to the cell ref registry (O(1) classList writes, no re-render)
// and mirrors the controller state into React so buttons can relabel.

import { RefObject, useEffect, useState } from 'react'
import { createAnimationController, AnimationController, AnimationState } from '../lib/animationController'
import { CLS } from './useGridModel'
import type { Grid, Speed } from '../lib/types'

type CellNode = HTMLDivElement | null

interface Params {
	cellRefs: RefObject<CellNode[]>
	modelRef: RefObject<Grid>
	getSpeedRef: RefObject<() => Speed>
}

export function useAnimationController({ cellRefs, modelRef, getSpeedRef }: Params) {
	const [status, setStatus] = useState<AnimationState>('idle')

	// Create the controller exactly once. The callbacks read refs only when a
	// step actually fires (never during render), so this is strict-mode safe.
	// eslint-disable-next-line react-hooks/refs -- refs are read only inside step/delay callbacks (post-render), not during render
	const [controller] = useState<AnimationController>(() => {
		const paint = (i: number, cls: string, pulse: boolean) => {
			const m = modelRef.current
			if (i === m.startIndex || i === m.goalIndex) return
			const n = cellRefs.current[i]
			if (!n) return
			if (cls === CLS.path) n.classList.remove(CLS.explored)
			n.classList.add(cls)
			if (pulse) {
				n.classList.remove(CLS.pulse)
				void n.offsetWidth // restart the keyframe
				n.classList.add(CLS.pulse)
			}
		}
		return createAnimationController({
			onVisit: (i) => paint(i, CLS.explored, false),
			onPath: (i) => paint(i, CLS.path, true),
			onDone: ({ cancelled }) => setStatus(cancelled ? 'idle' : 'done'),
			getDelay: (phase) => {
				const speed = getSpeedRef.current()
				return phase === 'path' ? speed.pathDelay : speed.delay
			},
		})
	})

	// Always cancel on unmount (idempotent + token-guarded).
	useEffect(
		() => () => {
			controller.cancel()
		},
		[controller]
	)

	return { controller, status, setStatus }
}
