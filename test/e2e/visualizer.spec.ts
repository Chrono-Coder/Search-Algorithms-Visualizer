import { test, expect, Page } from '@playwright/test'

// Click a cell by its flat index.
const cell = (page: Page, i: number) => page.locator(`[data-index="${i}"]`)

async function gridInfo(page: Page) {
	await page.waitForSelector('[data-testid="board"] .cell')
	const total = await page.locator('[data-cell]').count()
	const numCols = await page.evaluate(() =>
		Number(getComputedStyle(document.querySelector('[data-testid="board"]') as HTMLElement).getPropertyValue('--num-cols'))
	)
	return { total, numCols, numRows: total / numCols }
}

// The grid spans the whole viewport with the sidebar floating over the left
// edge, so tests must interact with cells well clear of it.
const visibleStart = (numCols: number) => 3 * numCols + Math.floor(numCols * 0.55)
const visibleGoal = (total: number, numCols: number) => total - 2 * numCols - 4

async function placeStartAndGoal(page: Page) {
	const { total, numCols } = await gridInfo(page)
	const start = visibleStart(numCols)
	const goal = visibleGoal(total, numCols)
	await cell(page, start).click()
	await expect(cell(page, start)).toHaveClass(/start/)
	await cell(page, goal).click()
	await expect(cell(page, goal)).toHaveClass(/goal/)
	return { total, numCols, start, goal }
}

async function selectAlgorithm(page: Page, id: string): Promise<void> {
	await page.getByTestId('algorithm-select').click()
	await page.getByTestId(`algorithm-select-${id}`).click()
}

// Explored cells flood-fill (.cell.explored); the solution draws as an SVG line
// whose [data-testid=viz-path] gets a non-empty `d`.
const exploredCount = (page: Page) => page.locator('.cell.explored').count()
const expectPathDrawn = (page: Page) => expect(page.getByTestId('viz-path')).toHaveAttribute('d', /.+/)

test.describe('Pathfinding Visualizer', () => {
	test('loads with a perfectly-tiled grid and no console errors', async ({ page }) => {
		const errors: string[] = []
		page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
		page.on('pageerror', (e) => errors.push(e.message))

		await page.goto('/')
		await expect(page.getByRole('heading', { name: 'Pathfinding Visualizer' })).toBeVisible()
		const { total, numCols } = await gridInfo(page)
		expect(total).toBeGreaterThan(100)
		// Perfect rectangle: total must be divisible by the rendered column count.
		expect(numCols).toBeGreaterThan(0)
		expect(total % numCols).toBe(0)
		expect(errors).toEqual([])
	})

	test('runs A* and draws a path with stats', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await selectAlgorithm(page, 'astar')
		await page.getByTestId('speed-instant').click()
		await page.getByTestId('start-pause').click()

		await expectPathDrawn(page)
		// Metrics live in a corner pill that expands on hover.
		await expect(page.getByTestId('stats-dock')).toBeVisible()
		await page.getByTestId('stats-dock').hover()
		await expect(page.getByTestId('statsbox')).toBeVisible()
		expect(Number(await page.getByTestId('stat-visited').textContent())).toBeGreaterThan(0)
		await expect(page.getByTestId('no-path')).toHaveCount(0)
	})

	test('reports no path when the start is walled in', async ({ page }) => {
		await page.goto('/')
		const { total, numCols } = await gridInfo(page)
		const start = visibleStart(numCols)
		const goal = visibleGoal(total, numCols)
		await cell(page, start).click()
		await cell(page, goal).click()
		// Wall all four orthogonal neighbours to trap the start.
		for (const n of [start - numCols, start + numCols, start - 1, start + 1]) {
			await cell(page, n).click()
		}
		await expect(cell(page, start - 1)).toHaveClass(/wall/)
		await page.getByTestId('speed-instant').click()
		await page.getByTestId('start-pause').click()
		await expect(page.getByTestId('no-path')).toBeVisible()
	})

	test('cancels a search mid-run cleanly and can run again', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await selectAlgorithm(page, 'dijkstra') // broad explored wave
		await page.getByTestId('speed-slow').click()
		await page.getByTestId('start-pause').click()

		await expect.poll(() => exploredCount(page)).toBeGreaterThan(0)
		await page.waitForTimeout(500)
		expect(await exploredCount(page)).toBeGreaterThan(0)

		await page.getByTestId('clear-path').click()
		// Field reset and STAYS reset -- no leftover timer keeps drawing.
		await expect(page.locator('.cell.explored')).toHaveCount(0)
		await page.waitForTimeout(700)
		await expect(page.locator('.cell.explored')).toHaveCount(0)

		await page.getByTestId('speed-instant').click()
		await page.getByTestId('start-pause').click()
		await expectPathDrawn(page)
	})

	test('pauses and resumes', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await selectAlgorithm(page, 'dijkstra')
		await page.getByTestId('speed-slow').click()

		await page.getByTestId('start-pause').click()
		await expect(page.getByTestId('start-pause')).toHaveText('Pause')
		await page.waitForTimeout(500)
		await page.getByTestId('start-pause').click() // pause
		await expect(page.getByTestId('start-pause')).toHaveText('Resume')

		const a = await exploredCount(page)
		await page.waitForTimeout(600)
		const b = await exploredCount(page)
		expect(b).toBe(a) // frozen while paused

		await page.getByTestId('speed-instant').click()
		await page.getByTestId('start-pause').click() // resume
		await expectPathDrawn(page)
	})

	test('generates a solvable maze', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await page.getByTestId('generate-maze').click()
		await expect.poll(() => page.locator('.cell.wall').count()).toBeGreaterThan(20)

		await page.getByTestId('speed-instant').click()
		await page.getByTestId('start-pause').click()
		await expectPathDrawn(page)
		await expect(page.getByTestId('no-path')).toHaveCount(0)
	})

	test('reset clears the whole board', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await page.getByTestId('generate-maze').click()
		await page.getByTestId('reset').click()
		await expect(page.locator('.cell.start')).toHaveCount(0)
		await expect(page.locator('.cell.goal')).toHaveCount(0)
		await expect(page.locator('.cell.wall')).toHaveCount(0)
	})

	test('changing grid size resets the board', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await page.getByTestId('generate-maze').click()
		await expect.poll(() => page.locator('.cell.wall').count()).toBeGreaterThan(20)

		await page.getByTestId('grid-size-small').click()
		// Board is rebuilt fresh: no start/goal/walls survive the size change.
		await expect(page.locator('.cell.start')).toHaveCount(0)
		await expect(page.locator('.cell.goal')).toHaveCount(0)
		await expect(page.locator('.cell.wall')).toHaveCount(0)
	})

	test('collapses to a play/stop rail and expands again', async ({ page }) => {
		await page.goto('/')
		await placeStartAndGoal(page)
		await page.getByTestId('speed-instant').click()

		await page.getByTestId('collapse-sidebar').click()
		await expect(page.getByTestId('expand-sidebar')).toBeVisible()
		await expect(page.getByTestId('algorithm-select')).toHaveCount(0) // full controls hidden

		// Run and stop from the rail.
		await page.getByTestId('start-pause').click()
		await expectPathDrawn(page)
		await page.getByTestId('stop').click()
		await expect(page.locator('.cell.explored')).toHaveCount(0)

		await page.getByTestId('expand-sidebar').click()
		await expect(page.getByTestId('algorithm-select')).toBeVisible()
	})
})
