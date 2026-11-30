# AGENTS.md — guide for AI coding sessions

**Start here:** read [PLAN.md](./PLAN.md). Milestone 1 (the product surface) is done. Continue
with the next unchecked milestone and keep each milestone small and deployable.

## Architecture

- **Vite + React 19 + TypeScript SPA**, styled with Tailwind v4. There is no full-stack framework on purpose:
  the backend will be a **Netlify Server** at `netlify/server/index.ts` handling `/api/*`. Full-stack
  framework adapters claim every path and would stop the server from receiving traffic.
- `netlify.toml` rewrites only `/app/*` to `index.html`. **Do not add a global `/*` rewrite.** It
  would swallow `/api/*` before the server sees it.
- Routes (`src/main.tsx`): `/` Landing · `/app` Overview · `/app/knowledge` · `/app/agents` ·
  `/app/:module` (roadmap previews driven by `modules` in fixtures and `NAV` in `src/lib/nav.ts`).

## Key directories

- `src/data/types.ts`: domain types. These match the shapes the API should return.
- `src/data/fixtures.ts`: **all sample data, in one place**. The company "Corvane Freight Systems" is fictional.
- `src/data/api.ts`: the **only** module screens import data from. Swap each function body for a
  `fetch('/api/...')` when the backend lands, and leave the screens alone.
- `src/data/derive.ts`: pure functions (dashboard summary, confidence labels, upload validation), with Vitest tests next to them.
- `src/lib/report.ts`: builds the Markdown and printable-HTML report.
- `src/components/ui.tsx`: Button, Badge, `DemoBadge`, Skeleton, EmptyState, ErrorState, PageHeader.
- `src/charts/Charts.tsx`: SVG charts. Follow the data-viz rules: one axis, a legend for 2 or more series, hover tooltips, a table view.

## Conventions

- Theme tokens live in `src/index.css` (`--bg`, `--surface*`, `--ink*`, `--muted`, `--accent`, …),
  exposed to Tailwind as `bg-surface`, `text-ink`, `border-line`, and so on. Dark is the default. Light is `data-theme="light"`,
  managed by the shared store in `src/lib/theme.ts`.
- Fonts: Newsreader (serif display), Hanken Grotesk (UI), JetBrains Mono (data/code).
- Every screen handles loading (skeletons), error (`ErrorState` with retry) and empty (`EmptyState`) states.
- **Honesty rules (product requirement):**
  - Anything from fixtures is labelled with `DemoBadge` or "Sample".
  - Dashboard numbers are computed from records through `derive.ts`, never typed in as literals.
  - Confidence is *derived* from verification status, evidence breadth and retrieval passes, never reported by a model.
  - The evaluation card shows an empty state until real eval runs exist. Never show invented metrics.
- Uploaded document text is **untrusted data**. It must never be concatenated into system
  instructions. Pass it as delimited evidence and run the injection guard on it.
- Secrets stay server-side. Never use a `VITE_` prefix for keys.

## Non-obvious decisions

- The AI Agent Workspace is a **recorded replay**: `runEvents` in fixtures, with `at` offsets in ms.
  Events marked `afterApproval` only play after a human approves. Milestone 5 replaces the replay with
  SSE-streamed live events in the same `RunEvent` shape.
- The PDF export opens a print-ready HTML window (Save as PDF). Server-side PDF rendering is planned for Milestone 5.
- Uploads in the Knowledge Base are validated in the browser and kept in component state only.
  Real ingestion arrives in Milestone 3.
