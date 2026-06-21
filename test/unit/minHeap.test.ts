import { describe, it, expect } from 'vitest'
import MinHeap from '../../lib/minHeap'
import { mulberry32 } from './helpers'

describe('MinHeap', () => {
	it('pops values in ascending priority order', () => {
		const h = new MinHeap<string>()
		;[5, 1, 3, 2, 4].forEach((p) => h.push(`v${p}`, p))
		const out: string[] = []
		while (!h.isEmpty()) out.push(h.pop() as string)
		expect(out).toEqual(['v1', 'v2', 'v3', 'v4', 'v5'])
	})

	it('breaks ties by insertion order (stable, deterministic)', () => {
		const h = new MinHeap<string>()
		h.push('first', 1)
		h.push('second', 1)
		h.push('third', 1)
		expect([h.pop(), h.pop(), h.pop()]).toEqual(['first', 'second', 'third'])
	})

	it('maintains the heap property under random push/pop', () => {
		const rng = mulberry32(42)
		const h = new MinHeap<number>()
		const ref: number[] = []
		for (let i = 0; i < 500; i++) {
			const p = Math.floor(rng() * 1000)
			h.push(p, p)
			ref.push(p)
		}
		ref.sort((a, b) => a - b)
		const out: number[] = []
		while (!h.isEmpty()) out.push(h.pop() as number)
		expect(out).toEqual(ref)
	})

	it('reports size and handles empty pop', () => {
		const h = new MinHeap<string>()
		expect(h.isEmpty()).toBe(true)
		expect(h.pop()).toBeUndefined()
		h.push('a', 1)
		expect(h.size).toBe(1)
	})
})
