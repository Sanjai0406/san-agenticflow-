# SAN AgenticFlow

**From documents to decisions — powered by intelligent AI agents.**

SAN AgenticFlow is a multi-agent Retrieval-Augmented Generation platform. It turns business
documents such as policies, SOPs and guidelines into verified, cited findings. Five specialised
agents do the work: an Orchestrator, a Retrieval agent, an Intelligence Analysis agent, a
Verification agent and a Report Generation agent. A person approves the result before anything
is released.

## What's in the app today

| Screen | Route | State |
| --- | --- | --- |
| Landing page | `/` | Live |
| Overview dashboard | `/app` | Live, with sample data |
| Knowledge Base | `/app/knowledge` | Live: upload validation, search, filters, document detail |
| AI Agent Workspace | `/app/agents` | Live replay of the recorded demo run, with approval gate and report export |
| Document Intelligence, Workflow Builder, RAG Playground, Prompt Studio, Evaluation Lab, Execution Logs, Settings | `/app/<module>` | Roadmap previews |

All sample content belongs to **Corvane Freight Systems**, a fictional company, and is labelled
"Sample" or "Demo data" in the UI. The data lives in `src/data/fixtures.ts`.

## Tech stack

- React 19, TypeScript, Vite, Tailwind CSS v4
- React Router
- lucide-react icons, hand-built SVG charts
- Vitest for unit tests
- Netlify hosting. Later milestones add a Netlify Server API, Netlify Database (Postgres), Netlify
  Blobs, Netlify Identity and Gemini through Netlify AI Gateway. See [PLAN.md](./PLAN.md).

## Run locally

```bash
npm install
npm run dev          # Vite dev server
# or, with Netlify emulation (needed once the server/API milestones land):
netlify dev --port 8889
npm test             # unit tests
npm run typecheck
```

Copy `.env.example` to `.env` if you need overrides. Milestone 1 needs no environment variables.
Never give a secret a `VITE_` prefix, because those values are bundled into the browser.

## Project layout

```
src/
  data/        types.ts, fixtures.ts (sample data), api.ts (data access), derive.ts (+ tests)
  components/  AppShell (navigation), ui primitives
  charts/      SVG charts with hover tooltips and table views
  lib/         theme store, nav config, agent metadata, report builders
  pages/       Landing, Overview, KnowledgeBase, AgentWorkspace, ModulePreview, NotFound
netlify.toml   build settings + SPA fallback scoped to /app/*
PLAN.md        product roadmap
```

## Roadmap

The full brief is split into milestones in [PLAN.md](./PLAN.md):

2. Server, auth and data model
3. Ingestion and hybrid RAG core, with the RAG Playground
4. Document Intelligence
5. Live multi-agent orchestration and Execution Logs
6. Human-in-the-loop queue and Workflow Builder
7. Prompt Engineering Studio
8. Evaluation Lab
9. Hardening and release
