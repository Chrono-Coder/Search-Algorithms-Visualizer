// React wrapper around the framework-free animation controller. Its step
// callbacks flood-fill explored cells (via the cell ref registry) and draw the
// solution line (via the VizApi), and it mirrors controller state into React.

import { RefObject, useEffect, useState } from 'react'
import { createAnimationController, AnimationController, AnimationState } from '../lib/animationController'
import { CLS } from './useGridModel'
import type { Grid, Speed, VizApi } from '../lib/types'

type CellNode = HTMLDivElement | null

interface Params {
	cellRefs: RefObject<CellNode[]>
	modelRef: RefObject<Grid>
	vizRef: RefObject<VizApi | null>
	getSpeedRef: RefObject<() => Speed>
}

export function useAnimationController({ cellRefs, modelRef, vizRef, getSpeedRef }: Params) {
	const [status, setStatus] = useState<AnimationState>('idle')

	// Create the controller exactly once. Callbacks read refs only when a step
	// fires (after render), so this is strict-mode safe.
	// eslint-disable-next-line react-hooks/refs -- refs read only inside step/delay callbacks, not during render
	const [controller] = useState<AnimationController>(() =>
		createAnimationController({
			onVisit: (i) => {
				const m = modelRef.current
				if (i === m.startIndex || i === m.goalIndex) return
				cellRefs.current[i]?.classList.add(CLS.explored)
			},
			onPath: (i) => vizRef.current?.path(i),
			onDone: ({ cancelled }) => setStatus(cancelled ? 'idle' : 'done'),
			getDelay: (phase) => {
				const speed = getSpeedRef.current()
				return phase === 'path' ? speed.pathDelay : speed.delay
			},
		})
	)

	// Always cancel on unmount (idempotent + token-guarded).
	useEffect(
		() => () => {
			controller.cancel()
		},
		[controller]
	)

	return { controller, status, setStatus }
}
