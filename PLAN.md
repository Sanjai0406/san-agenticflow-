# SAN AgenticFlow — Product roadmap

> From documents to decisions — powered by intelligent AI agents.

SAN AgenticFlow is a multi-agent RAG platform. It is delivered in small, self-contained
milestones. Each milestone ships something usable and leaves the app deployable.

**Architecture target**

- **Frontend:** React + TypeScript + Tailwind (Vite SPA). Workspace at `/app/*`, landing at `/`.
- **Backend:** a TypeScript **Netlify Server** (Hono) at `netlify/server/index.ts`, serving `/api/*`.
  It takes the place of the FastAPI backend the brief allowed as an option: it deploys with the
  site, gets model credentials injected server-side, and keeps every secret out of the browser.
- **Long jobs:** Netlify Background Functions for document extraction/embedding and PDF rendering.
- **Data:** Netlify Database (managed Postgres + Drizzle ORM), which stands in for Supabase Postgres.
  Vectors go in pgvector *if the extension is available* (check this at the start of M3). If it
  isn't, store embeddings as `real[]`/bytea and score them in the server over a
  metadata-prefiltered candidate set from Postgres full-text search.
- **Files:** Netlify Blobs for original uploads and generated reports.
- **Models:** Gemini through Netlify AI Gateway (no keys to manage), behind a provider interface so
  other providers can be configured.
- **Auth:** Netlify Identity, with roles mapped to document-level access.

---

## Milestone 1 — Product surface ✅ (done)

The branded app with realistic, clearly labelled sample data from `src/data/fixtures.ts`.

- Landing page: architecture diagram, the 13-stage pipeline, the five agents, the demo scenario, safety.
- **Overview dashboard:** KPIs computed from records, runs chart and latency chart (each with a
  table view), recent runs, approval queue, an honest empty state for evaluation results, and the agent roster.
- **Knowledge Base:** multi-file upload with client-side validation, search, type and status
  filters, an ingestion pipeline strip, and a document detail panel (summary, timings, key facts,
  chunk preview with the quarantined injection, version history, access level).
- **AI Agent Workspace:** a replay of the recorded demo run. It shows the orchestration graph,
  the retry, the injection quarantine, the verification → retrieval loop, the removed claim, the
  evidence matrix, structured JSON outputs, and the human approval gate
  (approve / request revision / reject), followed by the report with a Markdown download and
  Save as PDF. Every decision goes into an audit trail.
- The other seven navigation items open roadmap previews that list each module's planned capabilities.
- Unit tests for the dashboard derivations, confidence labels and upload validation.

## Milestone 2 — Foundations: server, auth, data model

- Add `@netlify/server` + Hono at `netlify/server/index.ts` (`/api/*`). Keep the SPA rewrite scoped to `/app/*`.
- Add Netlify Identity sign-in and sign-up, protected `/app/*`, and roles (`admin`, `analyst`, `reviewer`). Run the Identity enable script.
- Write the Drizzle schema in `db/schema.ts`: `workspaces`, `members`, `documents`, `document_versions`,
  `chunks`, `runs`, `run_steps`, `approvals`, `audit_events`, `prompts`, `prompt_versions`,
  `eval_datasets`, `eval_cases`, `eval_runs`, `eval_results`, `workflows`.
- Point the `src/data/api.ts` functions at real endpoints. Seed the Corvane sample workspace, keeping it flagged as sample.
- Settings screen: workspace, members, model provider and default model, and retrieval defaults.

## Milestone 3 — Ingestion & hybrid RAG core

- Upload to Blobs → background function: validate, extract (PDF with page numbers, DOCX, TXT, CSV), and identify metadata.
- Semantic chunking with configurable size and overlap. Embeddings (confirm the embedding model is available through AI Gateway first).
- Index vectors plus a Postgres `tsvector` keyword index. Hybrid retrieval with reciprocal-rank
  fusion, metadata filters (document, category, version, access), and reranking.
- Context assembly with relevance thresholds. Grounded generation with citations (document + page), plus a citation check against the stored chunk text.
- Prompt-injection guard at ingestion (flag and quarantine) and at query time. Retrieved text
  goes into prompts as delimited, untrusted evidence.
- **RAG Playground:** ask questions, tune parameters, and watch every stage with real scores and timings.

## Milestone 4 — Document Intelligence

- Automatic summaries, categorisation and key-information extraction to structured fields.
- Document and version comparison, missing-information detection, and multi-document Q&A.
- Version tracking UI and a searchable knowledge library backed by hybrid search.

## Milestone 5 — Live multi-agent orchestration

- A LangGraph-style stateful graph in TypeScript on the server. Each node is an agent with a zod
  input/output schema. State is persisted per step in `run_steps`.
- Orchestrator (intent, plan, routing), Retrieval, Analysis, Verification (with re-retrieval on
  insufficient evidence; it never invents citations or confidence), and Report.
- Reliability: per-step timeouts, exponential-backoff retries, rate-limit handling, and token and cost tracking per step.
- Stream run events to the AI Agent Workspace over SSE. Replace the recorded replay with live runs
  on the seeded sample documents and on user documents.
- Persist the approval gate. Render the PDF report in a background function and store it in Blobs.
- **Execution Logs** screen: searchable timelines, JSON payloads, retries, guard decisions and an immutable audit log.

## Milestone 6 — Human-in-the-loop & Workflow Builder

- Approval queue screen: review, approve, reject, request revision (which re-plans the run), history, and audit log.
- Node-based **Workflow Builder** (trigger, ingestion, retrieval, agent, condition, approval and
  report nodes), saved as a versioned graph and run by the M5 engine, with status, logs, retries and failure paths.

## Milestone 7 — Prompt Engineering Studio

- System and agent prompt templates, version history, rollback, and few-shot example management.
- A playground with input/output diff, structured-output validation against agent schemas, and
  prompt-version runs against an evaluation dataset.

## Milestone 8 — Evaluation Lab

- Test datasets (starting with the Corvane golden set) and configurable judge prompts.
- Metrics computed only from executed runs: retrieval precision and recall, context relevance,
  faithfulness, answer relevance, hallucination indicators, citation correctness, agent task completion, latency and tokens.
- Regression suites, side-by-side model and prompt comparison, and real numbers on the dashboard's evaluation card.

## Milestone 9 — Hardening & release

- PII detection and redaction, document-level access tests, rate limits, and cost budgets.
- Integration tests with `@netlify/dev` against the server, end-to-end tests for the demo flow, and load checks on retrieval.
- Final architecture README and runbook.
