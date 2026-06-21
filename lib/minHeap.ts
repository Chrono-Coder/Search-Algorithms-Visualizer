// Binary min-heap used as the priority queue for Dijkstra / A* / Greedy.
//
// Entries are { value, priority }. Ties are broken by a monotonically
// increasing insertion sequence number so pop order is fully deterministic
// (important for reproducible `visitedOrder` in tests). We never implement
// decrease-key; callers push duplicates and skip stale entries on pop
// (lazy deletion), which is simpler and just as fast in practice.

interface HeapNode<T> {
	value: T
	priority: number
	order: number
}

export default class MinHeap<T> {
	private heap: HeapNode<T>[] = []
	private seq = 0

	get size(): number {
		return this.heap.length
	}

	isEmpty(): boolean {
		return this.heap.length === 0
	}

	push(value: T, priority: number): void {
		const node: HeapNode<T> = { value, priority, order: this.seq++ }
		this.heap.push(node)
		this.siftUp(this.heap.length - 1)
	}

	pop(): T | undefined {
		const { heap } = this
		if (heap.length === 0) return undefined
		const top = heap[0]
		const last = heap.pop() as HeapNode<T>
		if (heap.length > 0) {
			heap[0] = last
			this.siftDown(0)
		}
		return top.value
	}

	peek(): T | undefined {
		return this.heap.length ? this.heap[0].value : undefined
	}

	// Lower priority wins; on a tie the earlier-inserted node wins.
	private less(a: HeapNode<T>, b: HeapNode<T>): boolean {
		if (a.priority !== b.priority) return a.priority < b.priority
		return a.order < b.order
	}

	private siftUp(i: number): void {
		const { heap } = this
		while (i > 0) {
			const parent = (i - 1) >> 1
			if (this.less(heap[i], heap[parent])) {
				;[heap[i], heap[parent]] = [heap[parent], heap[i]]
				i = parent
			} else break
		}
	}

	private siftDown(i: number): void {
		const { heap } = this
		const n = heap.length
		while (true) {
			const left = 2 * i + 1
			const right = 2 * i + 2
			let smallest = i
			if (left < n && this.less(heap[left], heap[smallest])) smallest = left
			if (right < n && this.less(heap[right], heap[smallest])) smallest = right
			if (smallest === i) break
			;[heap[i], heap[smallest]] = [heap[smallest], heap[i]]
			i = smallest
		}
	}
}
