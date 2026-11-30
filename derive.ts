// Pure, testable derivations. Dashboard numbers and confidence labels are
// *computed* from records — never hard-coded — so the same functions keep
// working when fixtures are replaced by real data.
import type { DailyStat, DocumentRecord, Finding, RunRecord } from "./types";

export interface DashboardSummary {
  indexedDocuments: number;
  indexedChunks: number;
  processingDocuments: number;
  failedDocuments: number;
  totalRuns: number;
  succeededRuns: number;
  failedRuns: number;
  successRate: number | null;
  avgLatencyMs: number | null;
  agentSteps: number;
}

export function summarize(docs: DocumentRecord[], stats: DailyStat[], runs: RunRecord[]): DashboardSummary {
  const indexed = docs.filter((d) => d.status === "indexed");
  const succeeded = stats.reduce((s, d) => s + d.succeeded, 0);
  const failed = stats.reduce((s, d) => s + d.failed, 0);
  const total = succeeded + failed;
  // Run-weighted mean of daily p50 latency.
  const weighted = stats.reduce((s, d) => s + d.p50LatencyMs * (d.succeeded + d.failed), 0);
  return {
    indexedDocuments: indexed.length,
    indexedChunks: indexed.reduce((s, d) => s + d.chunks, 0),
    processingDocuments: docs.filter((d) => d.status === "processing" || d.status === "queued").length,
    failedDocuments: docs.filter((d) => d.status === "failed").length,
    totalRuns: total,
    succeededRuns: succeeded,
    failedRuns: failed,
    successRate: total ? succeeded / total : null,
    avgLatencyMs: total ? Math.round(weighted / total) : null,
    agentSteps: runs.reduce((s, r) => s + r.agentSteps, 0),
  };
}

export type ConfidenceLevel = "high" | "medium" | "low";

/**
 * Confidence is derived from verification outcome and evidence breadth only.
 * It is a label, not a probability, and is never produced by the model itself.
 */
export function deriveConfidence(f: Pick<Finding, "verification" | "citations" | "kind">): ConfidenceLevel {
  if (f.verification === "unsupported") return "low";
  const distinctDocs = new Set(f.citations.map((c) => c.docId)).size;
  if (f.verification === "partially_supported") return "medium";
  if (f.kind === "conflict") return distinctDocs >= 2 ? "high" : "medium";
  // Absence claims are capped at medium unless confirmed by a second retrieval pass.
  return "medium";
}

export function confidenceWithPasses(f: Finding): ConfidenceLevel {
  const base = deriveConfidence(f);
  if (f.kind === "missing_evidence" && f.verification === "supported" && f.retrievalPasses >= 2) return "high";
  return base;
}

export function formatMs(ms: number | null): string {
  if (ms == null) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

const ACCEPTED = { pdf: "PDF", docx: "DOCX", txt: "TXT", csv: "CSV" } as const;
export const MAX_UPLOAD_MB = 25;

export function validateUpload(name: string, sizeBytes: number): { ok: true; type: "PDF" | "DOCX" | "TXT" | "CSV" } | { ok: false; error: string } {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const type = (ACCEPTED as Record<string, "PDF" | "DOCX" | "TXT" | "CSV">)[ext];
  if (!type) return { ok: false, error: `${name}: unsupported type .${ext || "?"} — use PDF, DOCX, TXT or CSV.` };
  if (sizeBytes === 0) return { ok: false, error: `${name}: file is empty.` };
  if (sizeBytes > MAX_UPLOAD_MB * 1024 * 1024) return { ok: false, error: `${name}: larger than ${MAX_UPLOAD_MB} MB.` };
  return { ok: true, type };
}
