// Shared domain types for SAN AgenticFlow.
// These mirror the shapes the backend will return in later milestones (see PLAN.md),
// so screens written against them keep working when fixtures are swapped for real APIs.

export type DocType = "PDF" | "DOCX" | "TXT" | "CSV";
export type DocStatus = "indexed" | "processing" | "failed" | "queued";
export type AccessLevel = "restricted" | "team" | "org";

export type PipelineStageId =
  | "validate"
  | "extract"
  | "chunk"
  | "embed"
  | "index";

export interface PipelineStageResult {
  stage: PipelineStageId;
  status: "done" | "running" | "failed" | "pending";
  ms?: number;
  detail?: string;
}

export interface DocumentVersion {
  version: string;
  uploadedAt: string;
  note: string;
}

export interface ChunkPreview {
  id: string;
  page: number;
  section: string;
  tokens: number;
  text: string;
  /** Set when the injection guard matched instruction-like text inside the chunk. */
  injectionFlag?: string;
}

export interface DocumentRecord {
  id: string;
  name: string;
  fileName: string;
  type: DocType;
  category: string;
  version: string;
  versions: DocumentVersion[];
  pages: number;
  sizeKb: number;
  chunks: number;
  tokens: number;
  status: DocStatus;
  uploadedAt: string;
  owner: string;
  access: AccessLevel;
  /** Sample/demo documents are always labelled as such in the UI. */
  sample: boolean;
  summary: string;
  keyFacts: string[];
  pipeline: PipelineStageResult[];
  chunksPreview: ChunkPreview[];
  error?: string;
}

export type RunStatus = "succeeded" | "failed" | "awaiting_approval" | "running";

export interface RunRecord {
  id: string;
  workflow: string;
  query: string;
  status: RunStatus;
  startedAt: string;
  durationMs: number;
  tokens: number;
  agentSteps: number;
  retries: number;
}

export interface DailyStat {
  date: string; // ISO date
  succeeded: number;
  failed: number;
  p50LatencyMs: number;
}

export interface ApprovalItem {
  id: string;
  title: string;
  kind: "report_release" | "external_message" | "publish";
  requestedBy: AgentId;
  runId: string;
  requestedAt: string;
  risk: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "revision_requested";
  summary: string;
}

export type AgentId =
  | "orchestrator"
  | "retrieval"
  | "analysis"
  | "verification"
  | "report";

export interface AgentProfile {
  id: AgentId;
  name: string;
  role: string;
  responsibilities: string[];
}

export interface Citation {
  docId: string;
  page: number;
  section: string;
  quote: string;
}

export type FindingKind = "conflict" | "missing_evidence";
export type VerificationStatus = "supported" | "partially_supported" | "unsupported";

export interface Finding {
  id: string;
  kind: FindingKind;
  topic: string;
  severity: "high" | "medium" | "low";
  statement: string;
  citations: Citation[];
  verification: VerificationStatus;
  /** How many retrieval passes the verification agent needed before it was satisfied. */
  retrievalPasses: number;
  recommendation: string;
}

export type MatrixStance = "defines" | "conflicts" | "references" | "silent";

export interface EvidenceMatrixRow {
  topic: string;
  findingId?: string;
  cells: Record<string, { stance: MatrixStance; text: string; cite?: string }>;
}

export type EventKind =
  | "plan"
  | "start"
  | "tool"
  | "output"
  | "retry"
  | "guard"
  | "complete"
  | "approval"
  | "error";

export interface RunEvent {
  at: number; // ms offset from run start (recorded)
  agent: AgentId | "system";
  kind: EventKind;
  message: string;
  payload?: unknown;
  tokens?: number;
  /** Events after the approval gate only play once a human approves. */
  afterApproval?: boolean;
}

export interface DroppedClaim {
  statement: string;
  reason: string;
}
