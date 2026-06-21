/** @type {import('tailwindcss').Config} */

module.exports = {
	content: ['./pages/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
	theme: {
		extend: {
			// Theme-aware tokens. The RGB triplets live in CSS variables that are
			// swapped per `data-theme` in globals.css, so utilities like `bg-panel/80`
			// keep working with opacity modifiers.
			colors: {
				board: 'rgb(var(--c-board) / <alpha-value>)',
				panel: 'rgb(var(--c-panel) / <alpha-value>)',
				'panel-2': 'rgb(var(--c-panel-2) / <alpha-value>)',
				accent: 'rgb(var(--c-accent) / <alpha-value>)',
				fg: 'rgb(var(--c-fg) / <alpha-value>)',
				muted: 'rgb(var(--c-muted) / <alpha-value>)',
			},
		},
	},
	plugins: [],
}
