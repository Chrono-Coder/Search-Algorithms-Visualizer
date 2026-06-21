import next from 'eslint-config-next/core-web-vitals'

const config = [
	{ ignores: ['.next/**', 'node_modules/**', 'test-results/**', 'playwright-report/**'] },
	...next,
]

export default config
