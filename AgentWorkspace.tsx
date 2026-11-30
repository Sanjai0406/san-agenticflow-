import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDashed,
  Download,
  FileText,
  Gauge,
  Hourglass,
  Loader2,
  MessageSquareWarning,
  Pause,
  Play,
  Printer,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  ThumbsDown,
  User,
  XCircle,
} from "lucide-react";
import { api } from "../data/api";
import { confidenceWithPasses, formatNumber } from "../data/derive";
import type { AgentId, EvidenceMatrixRow, Finding, MatrixStance, RunEvent } from "../data/types";
import { useAsync } from "../lib/useAsync";
import { agentIcon, agentLabel } from "../lib/agents";
import { buildMarkdown, buildPrintableHtml, type ReportInput } from "../lib/report";
import { Badge, Button, cx, DemoBadge, EmptyState, ErrorState, PageHeader, Skeleton } from "../components/ui";

type Phase = "idle" | "running" | "paused" | "awaiting_approval" | "finalizing" | "complete" | "rejected";
type NodeState = "idle" | "running" | "retrying" | "done" | "waiting" | "blocked";
type Scenario = Awaited<ReturnType<typeof api.getDemoScenario>>;

interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  note?: string;
}

const TICK = 100;

function agentState(id: AgentId, vis: RunEvent[]): NodeState {
  const evs = vis.filter((e) => e.agent === id);
  if (!evs.length) return "idle";
  const last = evs[evs.length - 1];
  if (id === "orchestrator") return evs.some((e) => e.kind === "plan") ? "done" : "running";
  if (last.kind === "output" || last.kind === "complete") return "done";
  if (last.kind === "error" || last.kind === "retry") return "retrying";
  return "running";
}

const nodeStyle: Record<NodeState, { ring: string; label: string; icon: typeof Check }> = {
  idle: { ring: "border-line text-muted", label: "Idle", icon: CircleDashed },
  running: { ring: "border-accent text-accent", label: "Running", icon: Loader2 },
  retrying: { ring: "border-amber text-amber", label: "Retrying", icon: RotateCw },
  done: { ring: "border-teal/60 text-teal", label: "Done", icon: CheckCircle2 },
  waiting: { ring: "border-amber text-amber", label: "Waiting for you", icon: Hourglass },
  blocked: { ring: "border-rose/60 text-rose", label: "Rejected", icon: XCircle },
};

function GraphNode({ title, sub, icon: Icon, state, highlight }: { title: string; sub: string; icon: typeof Check; state: NodeState; highlight?: boolean }) {
  const s = nodeStyle[state];
  const live = state === "running" || state === "waiting" || state === "retrying";
  return (
    <div className={cx("relative min-w-[132px] flex-1 rounded-xl border bg-surface p-3 transition-colors duration-300", s.ring, highlight && "shadow-[0_0_0_4px_var(--accent-soft)]")}>
      <div className="flex items-center justify-between">
        <div className={cx("relative grid size-8 place-items-center rounded-lg bg-surface-2", live && "pulse-ring")}>
          <Icon size={15} className={state === "idle" ? "text-muted" : "text-ink"} />
        </div>
        <s.icon size={14} className={cx(state === "running" && "animate-spin", state === "retrying" && "animate-spin [animation-duration:2s]")} />
      </div>
      <div className="mt-2 text-[13px] font-semibold text-ink">{title}</div>
      <div className="text-[11px] text-muted">{sub}</div>
      <div className={cx("mt-2 font-mono text-[10px] uppercase tracking-wider", state === "idle" ? "text-muted" : "")}>{s.label}</div>
    </div>
  );
}

function Connector({ active }: { active: boolean }) {
  return (
    <svg width="28" height="12" viewBox="0 0 28 12" className="hidden shrink-0 self-center md:block" aria-hidden>
      <line x1="0" y1="6" x2="22" y2="6" stroke={active ? "var(--accent)" : "var(--line-strong)"} strokeWidth="1.5" className={active ? "flow-line" : ""} />
      <path d="M21 2l5 4-5 4" fill="none" stroke={active ? "var(--accent)" : "var(--line-strong)"} strokeWidth="1.5" />
    </svg>
  );
}

const stanceStyle: Record<MatrixStance, string> = {
  defines: "bg-accent-soft text-ink",
  conflicts: "bg-rose-soft text-rose",
  references: "bg-surface-2 text-ink-2",
  silent: "text-muted",
};

function Matrix({ rows, docs }: { rows: EvidenceMatrixRow[]; docs: Scenario["documents"] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-separate border-spacing-1 text-left text-xs">
        <thead>
          <tr>
            <th className="px-2 py-1.5 font-medium text-muted">Control topic</th>
            {docs.map((d) => (
              <th key={d.id} className="px-2 py-1.5 font-medium text-ink-2">{d.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.topic}>
              <th className="rounded-md bg-surface-2 px-2.5 py-2 align-top font-medium text-ink">
                {r.topic}
                {r.findingId && <div className="font-mono text-[10px] text-muted">{r.findingId}</div>}
              </th>
              {docs.map((d) => {
                const c = r.cells[d.id];
                return (
                  <td key={d.id} className={cx("rounded-md px-2.5 py-2 align-top", stanceStyle[c.stance], c.stance === "silent" && "border border-dashed border-line")}>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider opacity-80">{c.stance}</div>
                    <div>{c.text}</div>
                    {c.cite && <div className="mt-0.5 font-mono text-[10px] opacity-75">{c.cite}</div>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FindingCard({ f, docs, verified }: { f: Finding; docs: Scenario["documents"]; verified: boolean }) {
  const conf = confidenceWithPasses(f);
  return (
    <article className="rounded-xl border border-line bg-surface-2/40 p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[11px] text-muted">{f.id}</span>
        <Badge tone={f.kind === "conflict" ? "rose" : "amber"}>{f.kind === "conflict" ? "Conflict" : "Missing evidence"}</Badge>
        <Badge tone={f.severity === "high" ? "rose" : f.severity === "medium" ? "amber" : "neutral"}>{f.severity}</Badge>
        <span className="flex-1" />
        {verified ? (
          <>
            <Badge tone={f.verification === "supported" ? "teal" : "amber"}>
              {f.verification === "supported" ? <CheckCircle2 size={10} /> : <AlertTriangle size={10} />}
              {f.verification.replace("_", " ")}
            </Badge>
            <span title="Derived from verification outcome, number of corroborating documents and retrieval passes — not a model-reported probability">
              <Badge>
                <Gauge size={10} /> {conf} confidence
              </Badge>
            </span>
          </>
        ) : (
          <Badge>Draft · unverified</Badge>
        )}
      </div>
      <h4 className="mt-2 text-sm font-semibold text-ink">{f.topic}</h4>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{f.statement}</p>
      <ul className="mt-3 space-y-1.5">
        {f.citations.map((c, i) => (
          <li key={i} className="border-l-2 border-accent/50 pl-3 text-xs">
            <div className="font-mono text-[10.5px] text-muted">{docs.find((d) => d.id === c.docId)?.fileName} · p.{c.page} {c.section}</div>
            <div className="font-serif text-[13.5px] text-ink-2 italic">“{c.quote}”</div>
          </li>
        ))}
      </ul>
      {verified && (
        <div className="mt-3 flex gap-2 rounded-lg bg-surface p-2.5 text-xs text-ink-2">
          <ArrowRight size={13} className="mt-0.5 shrink-0 text-accent" />
          {f.recommendation}
        </div>
      )}
    </article>
  );
}

const fmtT = (ms: number) => `${(ms / 1000).toFixed(1).padStart(4, "0")}s`;

export default function AgentWorkspace() {
  const { state, retry } = useAsync(api.getDemoScenario);
  if (state.status === "loading")
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-24" />
        <Skeleton className="h-40" />
        <div className="grid gap-4 lg:grid-cols-12"><Skeleton className="h-96 lg:col-span-7" /><Skeleton className="h-96 lg:col-span-5" /></div>
      </div>
    );
  if (state.status === "error") return <ErrorState message={state.error} onRetry={retry} />;
  return <Workspace s={state.data} />;
}

function Workspace({ s }: { s: Scenario }) {
  const pre = useMemo(() => s.events.filter((e) => !e.afterApproval), [s]);
  const post = useMemo(() => s.events.filter((e) => e.afterApproval), [s]);
  const GATE = pre[pre.length - 1].at;
  const POST_END = post[post.length - 1].at;

  const [phase, setPhase] = useState<Phase>("idle");
  const [t, setT] = useState(0);
  const [t2, setT2] = useState(0);
  const [speed, setSpeed] = useState(2);
  const [tab, setTab] = useState<"findings" | "matrix" | "outputs" | "report">("findings");
  const [note, setNote] = useState("");
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [approvedAt, setApprovedAt] = useState<string | null>(null);
  const [revisionNotice, setRevisionNotice] = useState<string | null>(null);
  const logRef = useRef<HTMLOListElement>(null);

  const log = (action: string, actor = "Mireille Okafor", noteText?: string) =>
    setAudit((a) => [{ at: new Date().toISOString(), actor, action, note: noteText }, ...a]);

  // Recorded-timeline clock
  useEffect(() => {
    if (phase !== "running" && phase !== "finalizing") return;
    const id = setInterval(() => {
      if (phase === "running") setT((v) => Math.min(GATE, v + TICK * speed));
      else setT2((v) => Math.min(POST_END, v + TICK * speed));
    }, TICK);
    return () => clearInterval(id);
  }, [phase, speed, GATE, POST_END]);

  useEffect(() => {
    if (phase === "running" && t >= GATE) {
      setPhase("awaiting_approval");
      log("Approval requested (apr_301)", "Orchestrator agent");
    }
  }, [t, phase, GATE]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase === "finalizing" && t2 >= POST_END) {
      setPhase("complete");
      setTab("report");
      log("Report generated and released", "Report agent");
    }
  }, [t2, phase, POST_END]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = useMemo(() => {
    const v = pre.filter((e) => e.at <= t);
    if (phase === "finalizing" || phase === "complete") v.push(...post.filter((e) => e.at <= t2));
    return v;
  }, [pre, post, t, t2, phase]);

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [visible.length]);

  const has = (agent: string, kind: RunEvent["kind"]) => visible.some((e) => e.agent === agent && e.kind === kind);
  const analysed = has("analysis", "output");
  const verified = has("verification", "output");
  const reRetrieval = visible.some((e) => e.agent === "retrieval" && e.at >= 22000 && !e.afterApproval);
  const tokens = visible.reduce((sum, e) => sum + (e.tokens ?? 0), 0);
  const elapsed = t + t2;

  const approvalState: NodeState =
    phase === "awaiting_approval" ? "waiting" : phase === "rejected" ? "blocked" : phase === "finalizing" || phase === "complete" ? "done" : "idle";
  const states = {
    orchestrator: agentState("orchestrator", visible),
    retrieval: agentState("retrieval", visible),
    analysis: agentState("analysis", visible),
    verification: agentState("verification", visible),
    report: agentState("report", visible),
  };

  const start = () => {
    if (phase === "idle") log("Run started (recorded demo replay)");
    setPhase("running");
  };
  const reset = () => {
    setPhase("idle");
    setT(0);
    setT2(0);
    setApprovedAt(null);
    setRevisionNotice(null);
    setNote("");
    setTab("findings");
    setAudit([]);
  };
  const approve = () => {
    setApprovedAt(new Date().toISOString());
    log("Approved report release", "Mireille Okafor", note || undefined);
    setNote("");
    setRevisionNotice(null);
    setPhase("finalizing");
  };
  const reject = () => {
    log("Rejected report release", "Mireille Okafor", note || undefined);
    setNote("");
    setPhase("rejected");
  };
  const requestRevision = () => {
    if (!note.trim()) return;
    log("Requested revision", "Mireille Okafor", note.trim());
    setRevisionNotice(note.trim());
    setNote("");
  };

  const reportInput: ReportInput | null = approvedAt
    ? { summary: s.summary, findings: s.findings, dropped: s.dropped, matrix: s.matrix, limitations: s.limitations, documents: s.documents, approvedBy: "Mireille Okafor", approvedAt }
    : null;

  const downloadMd = () => {
    if (!reportInput) return;
    const blob = new Blob([buildMarkdown(reportInput)], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "corvane-compliance-review-SAMPLE.md";
    a.click();
    URL.revokeObjectURL(a.href);
    log("Downloaded report (Markdown)");
  };
  const printPdf = () => {
    if (!reportInput) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(buildPrintableHtml(reportInput));
    w.document.close();
    log("Exported report (PDF via print)");
  };

  const phaseBadge = {
    idle: <Badge>Ready</Badge>,
    running: <Badge tone="accent"><Loader2 size={10} className="animate-spin" /> Running</Badge>,
    paused: <Badge>Paused</Badge>,
    awaiting_approval: <Badge tone="amber"><Hourglass size={10} /> Awaiting approval</Badge>,
    finalizing: <Badge tone="accent"><Loader2 size={10} className="animate-spin" /> Generating report</Badge>,
    complete: <Badge tone="teal"><CheckCircle2 size={10} /> Complete</Badge>,
    rejected: <Badge tone="rose"><XCircle size={10} /> Rejected — nothing released</Badge>,
  }[phase];

  const outputs = visible.filter((e) => e.payload);
  const conflicts = s.findings.filter((f) => f.kind === "conflict");
  const gaps = s.findings.filter((f) => f.kind === "missing_evidence");

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Agent Workspace"
        badge={<DemoBadge label="Recorded demo run" />}
        description="Five agents working one request end to end, with a human approval gate before anything is released. This is a replay of a recorded run on three fictional Corvane documents; the timeline, outputs and token counts come from that recording."
      />

      {/* Request */}
      <section className="card rise overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="p-5">
            <div className="mb-2 flex items-center gap-2 text-xs text-muted">
              <User size={13} /> Request · Mireille Okafor
              <span className="ml-2">{phaseBadge}</span>
            </div>
            <p className="font-serif text-[21px] leading-snug text-ink">“{s.query}”</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.documents.map((d) => (
                <Badge key={d.id}><FileText size={10} /> {d.fileName}</Badge>
              ))}
            </div>
          </div>
          <div className="flex flex-row items-center gap-2 border-t border-line bg-surface-2/50 p-5 lg:flex-col lg:items-stretch lg:justify-center lg:border-t-0 lg:border-l">
            {(phase === "idle" || phase === "paused") && (
              <Button variant="primary" onClick={start}>
                <Play size={15} /> {phase === "idle" ? "Run demo replay" : "Resume"}
              </Button>
            )}
            {phase === "running" && (
              <Button onClick={() => setPhase("paused")}>
                <Pause size={15} /> Pause
              </Button>
            )}
            {phase !== "idle" && (
              <Button variant="ghost" onClick={reset}>
                <RotateCcw size={15} /> Reset
              </Button>
            )}
            <div className="flex items-center justify-center gap-1 text-xs text-muted">
              Speed
              {[1, 2, 4].map((x) => (
                <button key={x} onClick={() => setSpeed(x)} className={cx("rounded px-1.5 py-0.5 font-mono", speed === x ? "bg-surface-3 text-ink" : "hover:text-ink")}>
                  {x}×
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="h-1 bg-surface-2">
          <div className="h-full bg-accent transition-[width] duration-100" style={{ width: `${(elapsed / (GATE + POST_END)) * 100}%` }} />
        </div>
      </section>

      {/* Orchestration graph */}
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Orchestration</h3>
          <div className="flex gap-4 font-mono text-xs text-muted tabular">
            <span>t = {fmtT(elapsed)}</span>
            <span>{formatNumber(tokens)} tokens</span>
            <span>{visible.filter((e) => e.kind === "retry").length} retries</span>
          </div>
        </div>
        <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
          <GraphNode title="Orchestrator" sub="Intent · plan · routing" icon={agentIcon.orchestrator} state={states.orchestrator} />
          <Connector active={states.retrieval !== "idle"} />
          <GraphNode title="Retrieval" sub="Hybrid search · rerank" icon={agentIcon.retrieval} state={states.retrieval} highlight={reRetrieval && states.verification !== "done"} />
          <Connector active={states.analysis !== "idle"} />
          <GraphNode title="Analysis" sub="Conflicts · gaps" icon={agentIcon.analysis} state={states.analysis} />
          <Connector active={states.verification !== "idle"} />
          <GraphNode title="Verification" sub="Claims vs sources" icon={agentIcon.verification} state={states.verification} />
          <Connector active={approvalState !== "idle"} />
          <GraphNode title="Human approval" sub="Release gate" icon={User} state={approvalState} />
          <Connector active={states.report !== "idle"} />
          <GraphNode title="Report" sub="Summary · matrix · PDF" icon={agentIcon.report} state={states.report} />
        </div>
        <div className={cx("mt-3 flex items-center gap-2 text-xs transition-opacity", reRetrieval ? "text-accent opacity-100" : "text-muted opacity-60")}>
          <RotateCw size={12} />
          Verification → Retrieval feedback loop {reRetrieval ? "used: absence claims were re-checked with a wider search" : "(used when evidence is insufficient)"}
        </div>
      </section>

      {/* Approval gate */}
      {(phase === "awaiting_approval" || phase === "rejected") && (
        <section className={cx("rise rounded-xl border p-5", phase === "rejected" ? "border-rose/40 bg-rose-soft" : "border-amber/50 bg-amber-soft")} aria-live="polite">
          {phase === "rejected" ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-semibold text-rose"><XCircle size={16} /> Release rejected</div>
                <p className="mt-1 text-sm text-ink-2">The report agent did not run and nothing left the workspace. The decision is in the audit trail.</p>
              </div>
              <Button onClick={reset}><RotateCcw size={14} /> Start over</Button>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div>
                <div className="flex items-center gap-2 font-semibold text-ink"><Hourglass size={16} className="text-amber" /> Approval needed: release executive report</div>
                <p className="mt-1 text-sm text-ink-2">
                  Verification kept {s.findings.length} findings ({conflicts.length} conflicts, {gaps.length} evidence gaps) and removed {s.dropped.length} unsupported claim. Review them below before the report agent runs.
                </p>
                <ul className="mt-3 grid gap-1.5 text-[13px] text-ink-2 sm:grid-cols-2">
                  {s.findings.map((f) => (
                    <li key={f.id} className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted">{f.id}</span>
                      <span className="truncate">{f.topic}</span>
                      <Badge tone={f.severity === "high" ? "rose" : f.severity === "medium" ? "amber" : "neutral"} className="ml-auto">{f.severity}</Badge>
                    </li>
                  ))}
                </ul>
                {revisionNotice && (
                  <div className="mt-3 rounded-lg border border-line bg-surface p-3 text-xs text-ink-2">
                    <div className="font-medium text-ink">Revision request logged</div>
                    “{revisionNotice}” — recorded in the audit trail. In this recorded replay the findings stay as recorded; live runs re-plan from the orchestrator with your note.
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-ink-2" htmlFor="review-note">Reviewer note</label>
                <textarea
                  id="review-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  placeholder="Optional for approve/reject · required for a revision request"
                  className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onClick={approve}><Check size={15} /> Approve & generate</Button>
                  <Button onClick={requestRevision} disabled={!note.trim()} title={!note.trim() ? "Add a note describing the revision" : undefined}>
                    <MessageSquareWarning size={15} /> Request revision
                  </Button>
                  <Button variant="danger" onClick={reject}><ThumbsDown size={15} /> Reject</Button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-12">
        {/* Results */}
        <section className="card overflow-hidden lg:col-span-7">
          <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3" role="tablist">
            {([
              ["findings", "Findings", analysed ? s.findings.length + (verified ? 0 : 1) : 0],
              ["matrix", "Evidence matrix", verified ? s.matrix.length : 0],
              ["outputs", "Agent outputs", outputs.length],
              ["report", "Report", phase === "complete" ? 1 : 0],
            ] as const).map(([id, label, n]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cx("-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm whitespace-nowrap transition", tab === id ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink")}
              >
                {label}
                {n > 0 && <span className="rounded bg-surface-3 px-1.5 font-mono text-[10px] text-ink-2">{n}</span>}
              </button>
            ))}
          </div>

          <div className="p-5">
            {tab === "findings" &&
              (analysed ? (
                <div className="space-y-3">
                  {!verified && (
                    <div className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-xs text-ink-2">
                      <Loader2 size={12} className="animate-spin text-accent" /> Draft findings from the Analysis agent — verification in progress. Nothing here is final yet.
                    </div>
                  )}
                  {s.findings.map((f) => <FindingCard key={f.id} f={f} docs={s.documents} verified={verified} />)}
                  {!verified && (
                    <article className="rounded-xl border border-dashed border-line p-4 text-[13px] text-ink-2">
                      <span className="font-mono text-[11px] text-muted">G4 · draft</span> — {s.dropped[0].statement}
                    </article>
                  )}
                  {verified && s.dropped.map((d) => (
                    <article key={d.statement} className="rounded-xl border border-dashed border-rose/40 p-4">
                      <div className="flex items-center gap-2 text-xs font-medium text-rose"><XCircle size={13} /> Removed by Verification agent</div>
                      <p className="mt-1 text-[13px] text-ink-2 line-through decoration-rose/50">{d.statement}</p>
                      <p className="mt-1 text-xs text-muted">{d.reason}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState icon={<CircleDashed size={18} />} title="No findings yet">
                  Findings appear once the Analysis agent finishes. Start the replay to watch them arrive and get verified.
                </EmptyState>
              ))}

            {tab === "matrix" &&
              (verified ? (
                <>
                  <div className="mb-3 flex flex-wrap gap-3 text-[11px] text-muted">
                    <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-accent-soft ring-1 ring-accent/40" /> Defines requirement</span>
                    <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-rose-soft ring-1 ring-rose/40" /> Conflicts</span>
                    <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-surface-2 ring-1 ring-line-strong" /> References only</span>
                    <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm border border-dashed border-line-strong" /> Silent</span>
                  </div>
                  <Matrix rows={s.matrix} docs={s.documents} />
                </>
              ) : (
                <EmptyState icon={<CircleDashed size={18} />} title="Matrix builds after verification">
                  Only verified evidence goes into the matrix, so it fills in once the Verification agent signs off.
                </EmptyState>
              ))}

            {tab === "outputs" &&
              (outputs.length ? (
                <div className="space-y-3">
                  {outputs.map((e, i) => {
                    const Icon = agentIcon[e.agent];
                    return (
                      <details key={i} className="group rounded-lg border border-line" open={i === outputs.length - 1}>
                        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm">
                          <Icon size={14} className="text-accent" />
                          <span className="font-medium text-ink">{agentLabel[e.agent]}</span>
                          <span className="truncate text-muted">{e.message}</span>
                          {e.tokens && <span className="ml-auto shrink-0 font-mono text-[11px] text-muted">{formatNumber(e.tokens)} tok</span>}
                        </summary>
                        <pre className="max-h-72 overflow-auto border-t border-line bg-bg-2 p-3 font-mono text-[11.5px] leading-relaxed text-ink-2">{JSON.stringify(e.payload, null, 2)}</pre>
                      </details>
                    );
                  })}
                  <p className="text-xs text-muted">Agents exchange only schema-validated JSON like the payloads above; free text from documents never crosses into instructions.</p>
                </div>
              ) : (
                <EmptyState icon={<CircleDashed size={18} />} title="No agent outputs yet">
                  Each agent's structured JSON output appears here as it completes.
                </EmptyState>
              ))}

            {tab === "report" &&
              (phase === "complete" && reportInput ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2"><h3 className="font-serif text-2xl text-ink">Executive report</h3><DemoBadge label="Sample report" /></div>
                      <div className="text-xs text-muted">Approved by Mireille Okafor · {new Date(reportInput.approvedAt).toLocaleString()}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={downloadMd}><Download size={14} /> Markdown</Button>
                      <Button variant="primary" onClick={printPdf}><Printer size={14} /> Save as PDF</Button>
                    </div>
                  </div>
                  <p className="font-serif text-[16px] leading-relaxed text-ink-2">{s.summary}</p>
                  <div>
                    <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Recommendations</h4>
                    <ol className="space-y-2">
                      {[...s.findings].sort((a, b) => ["high", "medium", "low"].indexOf(a.severity) - ["high", "medium", "low"].indexOf(b.severity)).map((f, i) => (
                        <li key={f.id} className="flex gap-3 text-sm">
                          <span className="font-mono text-xs text-muted tabular">{String(i + 1).padStart(2, "0")}</span>
                          <span className="text-ink-2"><span className="font-medium text-ink">{f.topic}:</span> {f.recommendation} <span className="font-mono text-[10.5px] text-muted">[{f.id}]</span></span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2/50 p-4">
                    <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Limitations</h4>
                    <ul className="space-y-1.5 text-[13px] text-ink-2">
                      {s.limitations.map((l) => <li key={l} className="flex gap-2"><AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber" />{l}</li>)}
                    </ul>
                  </div>
                </div>
              ) : (
                <EmptyState icon={<FileText size={18} />} title={phase === "rejected" ? "Report not generated" : "Report locked until approval"}>
                  {phase === "rejected"
                    ? "The release was rejected, so the Report agent never ran."
                    : "The Report agent only runs after a person approves the verified findings."}
                </EmptyState>
              ))}
          </div>
        </section>

        {/* Timeline + audit */}
        <div className="space-y-4 lg:col-span-5">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h3 className="text-sm font-semibold text-ink">Execution timeline</h3>
              <span className="font-mono text-[11px] text-muted">{visible.length}/{s.events.length} events</span>
            </div>
            {visible.length === 0 ? (
              <div className="p-5"><EmptyState icon={<Play size={18} />} title="Waiting to start">Press “Run demo replay” to stream the recorded events.</EmptyState></div>
            ) : (
              <ol ref={logRef} className="max-h-[460px] space-y-0 overflow-y-auto p-2 font-mono text-[11.5px]">
                {visible.map((e, i) => {
                  const Icon = agentIcon[e.agent];
                  const tone =
                    e.kind === "error" ? "text-rose" : e.kind === "retry" ? "text-amber" : e.kind === "guard" ? "text-amber" : e.kind === "approval" ? "text-amber" : e.kind === "output" || e.kind === "complete" ? "text-teal" : "text-ink-2";
                  return (
                    <li key={i} className="rise flex gap-2 rounded-md px-2 py-1.5 hover:bg-surface-2" style={{ animationDuration: ".3s" }}>
                      <span className="w-12 shrink-0 text-muted tabular">{fmtT(e.afterApproval ? GATE + e.at : e.at)}</span>
                      {e.kind === "guard" ? <ShieldAlert size={13} className="mt-px shrink-0 text-amber" /> : <Icon size={13} className="mt-px shrink-0 text-muted" />}
                      <span className={cx("leading-snug", tone)}>
                        <span className="text-muted">{agentLabel[e.agent].toLowerCase()}·{e.kind}</span> {e.message}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="card p-4">
            <h3 className="text-sm font-semibold text-ink">Audit trail</h3>
            {audit.length === 0 ? (
              <p className="mt-2 text-xs text-muted">Decisions and releases are recorded here with actor and time.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {audit.map((a, i) => (
                  <li key={i} className="flex gap-3 text-xs">
                    <span className="w-16 shrink-0 font-mono text-muted tabular">{new Date(a.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                    <span className="text-ink-2">
                      <span className="font-medium text-ink">{a.actor}</span> — {a.action}
                      {a.note && <span className="block text-muted">“{a.note}”</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-4 text-xs text-ink-2">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ShieldAlert size={14} className="text-amber" /> Safety in this run</div>
            <ul className="space-y-1.5">
              <li>· Document text is passed to agents as quoted evidence, separate from system instructions.</li>
              <li>· 1 chunk with instructions aimed at AI tools was quarantined, not followed.</li>
              <li>· Citations are checked against the stored chunk text; 0 invalid citations.</li>
              <li>· No external action happens without an approval decision.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
