import { defineConfig, devices } from '@playwright/test'

const PORT = 3139
const baseURL = `http://localhost:${PORT}`

export default defineConfig({
	testDir: './test/e2e',
	timeout: 60000, // generous so a cold Next dev compile can't cause a false failure
	expect: { timeout: 10000 },
	fullyParallel: false,
	workers: 1,
	retries: 0,
	use: {
		baseURL,
		trace: 'on-first-retry',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: `npm run dev -- -p ${PORT}`,
		url: baseURL,
		reuseExistingServer: !process.env.CI,
		timeout: 120000,
	},
})
