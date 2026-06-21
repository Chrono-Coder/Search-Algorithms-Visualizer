# Search Algorithms Visualizer

An interactive grid pathfinding visualizer. Place a start and goal, draw walls and
weighted terrain, then watch a search algorithm explore the grid in real time and
trace the resulting path.

![solved maze](docs/preview.png)

## Features

- **Six algorithms:** A\*, Dijkstra, Greedy Best-First, BFS, DFS, and Bidirectional BFS.
- **Weighted grids & heuristics:** Manhattan / Euclidean / Octile, optional diagonal movement
  (√2 cost, no corner-cutting), and randomized terrain weights.
- **Four maze generators:** Recursive Backtracker, Recursive Division, Prim's, and Random Walls —
  all guaranteed solvable.
- **Real-time animation**: explored tiles flood-fill while the solution draws itself in as an
  SVG line, with Slow / Medium / Fast / Instant speeds and clean pause, resume, and cancel mid-search.
- **Clean auto-fitting grid** that always tiles perfectly, with Small / Medium / Large cell sizes.
- **Collapsible sidebar** that minimizes to a compact play/stop rail.
- **Hover metrics**: a corner pill shows the outcome and expands to a labelled breakdown —
  solve time, path length, path cost, and tiles explored.

## Architecture

The search logic is fully decoupled from React and the DOM, which keeps it fast and testable:

- `lib/` — pure, framework-free core: the grid model, a binary min-heap, heuristics,
  the algorithms (`run()` over a single shared signature), maze generators, and the
  animation controller.
- `hooks/` — `useGridModel` (mutable grid + O(1) cell class updates) and
  `useAnimationController` (React wrapper around the controller).
- `components/` — `Sidebar`, `Board`/`Cell`, `Select`, `StatsBox`.
- `pages/index.tsx` — thin orchestrator.

Algorithms read a plain grid model (never the DOM); the animation is driven by a single
cancellable controller, so cancelling mid-search stops instantly with no leftover timers.

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

## Testing

```bash
npm test             # Vitest unit tests for the pure core (algorithms, heap, grid, mazes, controller)
npm run test:e2e     # Playwright end-to-end tests (run, cancel mid-search, pause, mazes, reset)
```

The first Playwright run needs browsers: `npx playwright install chromium`.

## Tech

Next.js 16 (pages router) · React 19 · TypeScript · Tailwind CSS · Headless UI v2 · Vitest · Playwright.
