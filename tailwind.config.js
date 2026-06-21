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
				cell: 'rgb(var(--c-cell) / <alpha-value>)',
				panel: 'rgb(var(--c-panel) / <alpha-value>)',
				'panel-2': 'rgb(var(--c-panel-2) / <alpha-value>)',
				accent: 'rgb(var(--c-accent) / <alpha-value>)',
				fg: 'rgb(var(--c-fg) / <alpha-value>)',
				muted: 'rgb(var(--c-muted) / <alpha-value>)',
			},
			keyframes: {
				quickScale: {
					'0%': { transform: 'scale(1)' },
					'25%': { transform: 'scale(1.1)' },
					'50%': { transform: 'scale(1.2)' },
					'75%': { transform: 'scale(1.1)' },
					'100%': { transform: 'scale(1)' },
				},
			},
			animation: {
				scale: 'quickScale 0.3s linear',
			},
		},
	},
	plugins: [],
}
