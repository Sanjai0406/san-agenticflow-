// Data access layer. Screens import ONLY from here.
// Milestone 1: resolves demo fixtures with a short simulated delay so loading
// states are exercised. Later milestones swap each function body for a fetch
// to the Netlify Server API (e.g. GET /api/documents) without touching screens.
import * as fx from "./fixtures";
import { summarize } from "./derive";

const delay = <T,>(value: T, ms = 450): Promise<T> => new Promise((r) => setTimeout(() => r(value), ms));

export const api = {
  listDocuments: () => delay(fx.documents),
  getDashboard: () =>
    delay({
      summary: summarize(fx.documents, fx.dailyStats, fx.runs),
      daily: fx.dailyStats,
      runs: fx.runs,
      approvals: fx.approvals,
      failureNotes: fx.runFailureNote,
    }, 550),
  getDemoScenario: () =>
    delay({
      query: fx.DEMO_QUERY,
      plan: fx.executionPlan,
      events: fx.runEvents,
      findings: fx.findings,
      dropped: fx.droppedClaims,
      matrix: fx.evidenceMatrix,
      summary: fx.executiveSummary,
      limitations: fx.reportLimitations,
      documents: fx.documents.filter((d) => fx.DEMO_DOC_IDS.includes(d.id)),
    }, 350),
};

export { agents, modules, DEMO_COMPANY } from "./fixtures";
