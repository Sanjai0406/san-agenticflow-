import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FlaskConical,
  Hourglass,
  Loader2,
  Table2,
  Upload,
  XCircle,
} from "lucide-react";
import { api, agents } from "../data/api";
import { formatMs, formatNumber } from "../data/derive";
import type { RunStatus } from "../data/types";
import { useAsync } from "../lib/useAsync";
import { agentIcon } from "../lib/agents";
import { LatencyChart, RunsChart, StatTable } from "../charts/Charts";
import { Badge, Button, cx, DemoBadge, EmptyState, ErrorState, PageHeader, SectionTitle, Skeleton } from "../components/ui";

export const runStatusMeta: Record<RunStatus, { label: string; tone: "teal" | "rose" | "amber" | "accent"; icon: typeof CheckCircle2 }> = {
  succeeded: { label: "Succeeded", tone: "teal", icon: CheckCircle2 },
  failed: { label: "Failed", tone: "rose", icon: XCircle },
  awaiting_approval: { label: "Awaiting approval", tone: "amber", icon: Hourglass },
  running: { label: "Running", tone: "accent", icon: Loader2 },
};

const timeAgo = (iso: string) => {
  const now = new Date("2026-11-30T18:17:00Z").getTime();
  const m = Math.round((now - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
};

function ChartCard({ title, sub, legend, children, table }: { title: string; sub: string; legend?: ReactNode; children: ReactNode; table: ReactNode }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className="text-xs text-muted">{sub}</p>
        </div>
        <div className="flex rounded-lg border border-line p-0.5" role="tablist" aria-label={`${title} view`}>
          {(["chart", "table"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cx("rounded-md p-1.5 transition", view === v ? "bg-surface-3 text-ink" : "text-muted hover:text-ink")}
              aria-label={v === "chart" ? "Chart view" : "Table view"}
            >
              {v === "chart" ? <BarChart3 size={14} /> : <Table2 size={14} />}
            </button>
          ))}
        </div>
      </div>
      {view === "chart" ? (
        <>
          {legend}
          {children}
        </>
      ) : (
        table
      )}
    </section>
  );
}

function Kpi({ label, value, foot, accent, delay = 0 }: { label: string; value: string; foot: ReactNode; accent?: boolean; delay?: number }) {
  return (
    <div className={cx("card rise relative overflow-hidden p-4", accent && "sm:col-span-2")} style={{ animationDelay: `${delay}ms` }}>
      <div className="text-xs text-muted">{label}</div>
      <div className={cx("mt-1 font-serif tracking-tight text-ink tabular", accent ? "text-5xl" : "text-[32px]")}>{value}</div>
      <div className="mt-1.5 text-xs text-muted">{foot}</div>
      {accent && (
        <svg className="pointer-events-none absolute -right-6 -bottom-8 opacity-60" width="220" height="140" viewBox="0 0 220 140" aria-hidden>
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 10 }).map((_, c) => (
              <rect key={`${r}-${c}`} x={c * 22} y={r * 22} width="14" height="14" rx="3" fill="var(--accent)" opacity={((r * 10 + c) % 7 === 0 ? 0.35 : 0.07)} />
            )),
          )}
        </svg>
      )}
    </div>
  );
}

export default function Overview() {
  const { state, retry } = useAsync(api.getDashboard);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        badge={<DemoBadge />}
        description="Health of the knowledge pipeline, agent runs and approvals in the Corvane sample workspace. Every figure below is computed from the workspace's records."
        actions={
          <>
            <Link to="/app/knowledge">
              <Button>
                <Upload size={15} /> Add documents
              </Button>
            </Link>
            <Link to="/app/agents">
              <Button variant="primary">
                Open demo run <ArrowRight size={15} />
              </Button>
            </Link>
          </>
        }
      />

      {state.status === "loading" && (
        <div className="space-y-6" aria-busy>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            <Skeleton className="col-span-2 h-32" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="h-72 lg:col-span-7" />
            <Skeleton className="h-72 lg:col-span-5" />
          </div>
        </div>
      )}

      {state.status === "error" && <ErrorState message={state.error} onRetry={retry} />}

      {state.status === "ready" && (() => {
        const { summary: s, daily, runs, approvals, failureNotes } = state.data;
        const pending = approvals.filter((a) => a.status === "pending");
        return (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
              <Kpi
                accent
                label="Indexed documents"
                value={String(s.indexedDocuments)}
                foot={
                  <>
                    {formatNumber(s.indexedChunks)} chunks searchable · {s.processingDocuments} processing · {s.failedDocuments} failed
                  </>
                }
              />
              <Kpi delay={60} label="Agent runs · 14 d" value={String(s.totalRuns)} foot={<>{s.successRate != null ? `${(s.successRate * 100).toFixed(1)}% succeeded` : "No runs yet"}</>} />
              <Kpi delay={120} label="Failed runs" value={String(s.failedRuns)} foot={<>stopped safely, no output released</>} />
              <Kpi delay={180} label="Avg p50 latency" value={formatMs(s.avgLatencyMs)} foot="run-weighted, 14 days" />
              <Kpi delay={240} label="Active workflows" value="1" foot={<>{pending.length} approvals waiting</>} />
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <ChartCard
                  title="Agent runs per day"
                  sub="Succeeded vs failed, last 14 days"
                  table={<StatTable data={daily} />}
                  legend={
                    <div className="mb-2 flex gap-4 text-xs text-ink-2">
                      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--series-1)]" /> Succeeded</span>
                      <span className="flex items-center gap-1.5"><XCircle size={12} className="text-[var(--status-critical)]" /> Failed</span>
                    </div>
                  }
                >
                  <RunsChart data={daily} />
                </ChartCard>
              </div>
              <div className="lg:col-span-5">
                <ChartCard title="Median response latency" sub="p50 end-to-end run time per day" table={<StatTable data={daily} />}>
                  <LatencyChart data={daily} />
                </ChartCard>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <section className="card overflow-hidden lg:col-span-8">
                <div className="p-5 pb-3">
                  <SectionTitle eyebrow="Execution" title="Recent runs" action={<Link to="/app/logs" className="text-xs text-accent hover:underline">All logs</Link>} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-y border-line bg-surface-2 text-xs text-muted">
                      <tr>
                        <th className="px-5 py-2 font-medium">Run</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 text-right font-medium">Steps</th>
                        <th className="px-3 py-2 text-right font-medium">Tokens</th>
                        <th className="px-3 py-2 text-right font-medium">Duration</th>
                        <th className="px-5 py-2 text-right font-medium">Started</th>
                      </tr>
                    </thead>
                    <tbody>
                      {runs.map((r) => {
                        const m = runStatusMeta[r.status];
                        return (
                          <tr key={r.id} className="border-b border-line last:border-0 hover:bg-surface-2/60">
                            <td className="max-w-[320px] px-5 py-3">
                              <div className="truncate font-medium text-ink">{r.workflow}</div>
                              <div className="truncate text-xs text-muted" title={r.query}>{r.query}</div>
                              {failureNotes[r.id] && <div className="mt-1 text-xs text-rose">{failureNotes[r.id]}</div>}
                            </td>
                            <td className="px-3 py-3">
                              {r.id === "run_demo_cmp01" ? (
                                <Link to="/app/agents"><Badge tone={m.tone}><m.icon size={11} /> {m.label}</Badge></Link>
                              ) : (
                                <Badge tone={m.tone}><m.icon size={11} /> {m.label}</Badge>
                              )}
                              {r.retries > 0 && <div className="mt-1 text-[11px] text-muted">{r.retries} retr{r.retries === 1 ? "y" : "ies"}</div>}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular">{r.agentSteps}</td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular">{formatNumber(r.tokens)}</td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular">{formatMs(r.durationMs)}</td>
                            <td className="px-5 py-3 text-right text-xs whitespace-nowrap text-muted">{timeAgo(r.startedAt)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="space-y-4 lg:col-span-4">
                <section className="card p-5">
                  <SectionTitle eyebrow="Human-in-the-loop" title="Approval queue" />
                  <ul className="mt-4 space-y-3">
                    {approvals.map((a) => (
                      <li key={a.id} className="rounded-lg border border-line bg-surface-2/60 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[13px] leading-snug font-medium text-ink">{a.title}</div>
                          <Badge tone={a.status === "pending" ? "amber" : "teal"}>{a.status === "pending" ? "Pending" : "Approved"}</Badge>
                        </div>
                        <div className="mt-1 text-xs text-muted">{a.summary}</div>
                        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
                          <Badge tone={a.risk === "high" ? "rose" : a.risk === "medium" ? "amber" : "neutral"}>{a.risk} risk</Badge>
                          <Clock size={11} /> {timeAgo(a.requestedAt)}
                          {a.runId === "run_demo_cmp01" && a.status === "pending" && (
                            <Link to="/app/agents" className="ml-auto text-accent hover:underline">Review</Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="card p-5">
                  <SectionTitle eyebrow="Quality" title="Evaluation results" />
                  <div className="mt-4">
                    <EmptyState icon={<FlaskConical size={18} />} title="No evaluation runs yet">
                      Scores appear here only after a test dataset is executed in the Evaluation Lab. Nothing is estimated in the meantime.
                    </EmptyState>
                  </div>
                </section>
              </div>
            </div>

            <section className="card p-5">
              <SectionTitle eyebrow="Agents" title="Agent roster" action={<Link to="/app/agents" className="text-xs text-accent hover:underline">Open workspace</Link>} />
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {agents.map((a) => {
                  const Icon = agentIcon[a.id];
                  return (
                    <div key={a.id} className="rounded-lg border border-line p-3">
                      <div className="flex items-center gap-2">
                        <div className="grid size-7 place-items-center rounded-md bg-accent-soft text-accent"><Icon size={14} /></div>
                        <div className="text-[13px] font-medium text-ink">{a.name}</div>
                      </div>
                      <div className="mt-2 text-xs text-muted">{a.role}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        );
      })()}
    </div>
  );
}
