import { useMemo, useRef, useState, type DragEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileSpreadsheet,
  FileText,
  FileType2,
  History,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  Upload,
  Users,
  X,
  XCircle,
  Building2,
} from "lucide-react";
import { api } from "../data/api";
import { formatMs, formatNumber, MAX_UPLOAD_MB, validateUpload } from "../data/derive";
import type { AccessLevel, DocStatus, DocType, DocumentRecord, PipelineStageResult } from "../data/types";
import { useAsync } from "../lib/useAsync";
import { Badge, Button, cx, DemoBadge, EmptyState, ErrorState, PageHeader, Skeleton } from "../components/ui";

const typeIcon: Record<DocType, typeof FileText> = { PDF: FileText, DOCX: FileType2, TXT: FileText, CSV: FileSpreadsheet };
const statusMeta: Record<DocStatus, { label: string; tone: "teal" | "accent" | "rose" | "neutral" }> = {
  indexed: { label: "Indexed", tone: "teal" },
  processing: { label: "Processing", tone: "accent" },
  failed: { label: "Failed", tone: "rose" },
  queued: { label: "Queued", tone: "neutral" },
};
const accessMeta: Record<AccessLevel, { label: string; icon: typeof Lock }> = {
  restricted: { label: "Restricted", icon: Lock },
  team: { label: "Security team", icon: Users },
  org: { label: "Organisation", icon: Building2 },
};
const STAGES: { id: PipelineStageResult["stage"]; label: string }[] = [
  { id: "validate", label: "Validate" },
  { id: "extract", label: "Extract" },
  { id: "chunk", label: "Chunk" },
  { id: "embed", label: "Embed" },
  { id: "index", label: "Index" },
];

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function StageIcon({ s }: { s: PipelineStageResult["status"] }) {
  if (s === "done") return <CheckCircle2 size={14} className="text-teal" />;
  if (s === "running") return <Loader2 size={14} className="animate-spin text-accent" />;
  if (s === "failed") return <XCircle size={14} className="text-rose" />;
  return <Circle size={14} className="text-line-strong" />;
}

function PipelineStrip({ docs }: { docs: DocumentRecord[] }) {
  return (
    <div className="card grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-5">
      {STAGES.map((st, i) => {
        const done = docs.filter((d) => d.pipeline.find((p) => p.stage === st.id)?.status === "done").length;
        const running = docs.filter((d) => d.pipeline.find((p) => p.stage === st.id)?.status === "running").length;
        const failed = docs.filter((d) => d.pipeline.find((p) => p.stage === st.id)?.status === "failed").length;
        return (
          <div key={st.id} className="relative bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted">0{i + 1} · {st.label}</span>
              {i < STAGES.length - 1 && <ChevronRight size={14} className="hidden text-line-strong sm:block" />}
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-serif text-2xl text-ink tabular">{done}</span>
              <span className="text-xs text-muted">done</span>
            </div>
            <div className="mt-1 flex gap-2 text-[11px]">
              {running > 0 && <span className="text-accent">{running} running</span>}
              {failed > 0 && <span className="text-rose">{failed} failed</span>}
              {!running && !failed && <span className="text-muted">no backlog</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DetailPanel({ doc, onClose }: { doc: DocumentRecord; onClose: () => void }) {
  const Icon = typeIcon[doc.type];
  const A = accessMeta[doc.access];
  return (
    <aside className="card rise sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto" aria-label={`${doc.name} details`}>
      <div className="flex items-start justify-between gap-3 border-b border-line p-5">
        <div className="flex gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><Icon size={18} /></div>
          <div>
            <div className="font-semibold leading-snug text-ink">{doc.name}</div>
            <div className="font-mono text-[11px] text-muted">{doc.fileName}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={statusMeta[doc.status].tone}>{statusMeta[doc.status].label}</Badge>
              <Badge>v{doc.version}</Badge>
              <Badge><A.icon size={10} /> {A.label}</Badge>
              {doc.sample ? <DemoBadge label="Sample" /> : <Badge tone="accent">Your upload</Badge>}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Close details">
          <X size={16} />
        </button>
      </div>

      <div className="space-y-6 p-5">
        {doc.error && (
          <div role="alert" className="rounded-lg border border-rose/30 bg-rose-soft p-3 text-sm text-rose">
            <div className="flex items-center gap-1.5 font-medium"><AlertTriangle size={14} /> Extraction failed</div>
            <p className="mt-1 text-[13px] opacity-90">{doc.error}</p>
          </div>
        )}

        <div>
          <h4 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted">Summary</h4>
          <p className="text-sm leading-relaxed text-ink-2">{doc.summary}</p>
        </div>

        <dl className="grid grid-cols-3 gap-3 text-sm">
          {[
            ["Pages", doc.pages],
            ["Chunks", doc.chunks],
            ["Tokens", formatNumber(doc.tokens)],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-lg bg-surface-2 p-2.5">
              <dt className="text-[11px] text-muted">{k}</dt>
              <dd className="font-mono text-ink tabular">{v}</dd>
            </div>
          ))}
        </dl>

        <div>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Ingestion pipeline</h4>
          <ol className="space-y-1.5">
            {doc.pipeline.map((p) => (
              <li key={p.stage} className="flex items-center gap-2 text-sm">
                <StageIcon s={p.status} />
                <span className="w-16 capitalize text-ink-2">{p.stage}</span>
                <span className="h-px flex-1 bg-line" />
                <span className={cx("font-mono text-xs tabular", p.status === "failed" ? "text-rose" : "text-muted")}>
                  {p.detail ?? (p.ms != null ? formatMs(p.ms) : p.status)}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {doc.keyFacts.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Key information</h4>
            <ul className="space-y-1.5 text-sm text-ink-2">
              {doc.keyFacts.map((k) => (
                <li key={k} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-accent" />{k}</li>
              ))}
            </ul>
          </div>
        )}

        {doc.chunksPreview.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Chunk preview</h4>
            <div className="space-y-2">
              {doc.chunksPreview.map((c) => (
                <div key={c.id} className={cx("rounded-lg border p-3", c.injectionFlag ? "border-amber/40 bg-amber-soft" : "border-line bg-surface-2/50")}>
                  <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] text-muted">
                    <span>{c.id} · p.{c.page} · {c.section}</span>
                    <span>{c.tokens} tok</span>
                  </div>
                  <p className={cx("text-[13px] leading-relaxed", c.injectionFlag ? "text-ink-2 line-through decoration-amber/60" : "text-ink-2")}>{c.text}</p>
                  {c.injectionFlag && (
                    <div className="mt-2 flex gap-1.5 text-xs text-amber">
                      <ShieldAlert size={13} className="mt-px shrink-0" />
                      <span><strong className="font-semibold">Quarantined.</strong> {c.injectionFlag}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted"><History size={12} /> Version history</h4>
          <ol className="relative space-y-3 border-l border-line pl-4">
            {doc.versions.map((v, i) => (
              <li key={v.version} className="relative">
                <span className={cx("absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-surface", i === 0 ? "bg-accent" : "bg-line-strong")} />
                <div className="text-sm text-ink">v{v.version} {i === 0 && <span className="text-xs text-muted">· current</span>}</div>
                <div className="text-xs text-muted">{fmtDate(v.uploadedAt)} — {v.note}</div>
              </li>
            ))}
          </ol>
        </div>

        <div className="text-xs text-muted">Owner: {doc.owner} · uploaded {fmtDate(doc.uploadedAt)}</div>
      </div>
    </aside>
  );
}

export default function KnowledgeBase() {
  const { state, retry } = useAsync(api.listDocuments);
  const [uploads, setUploads] = useState<DocumentRecord[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [type, setType] = useState<DocType | "all">("all");
  const [status, setStatus] = useState<DocStatus | "all">("all");
  const [selected, setSelected] = useState<string | null>("doc-policy");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const all = useMemo(() => (state.status === "ready" ? [...uploads, ...state.data] : []), [state, uploads]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter(
      (d) =>
        (type === "all" || d.type === type) &&
        (status === "all" || d.status === status) &&
        (!needle || [d.name, d.fileName, d.category, d.summary, ...d.keyFacts].join(" ").toLowerCase().includes(needle)),
    );
  }, [all, q, type, status]);
  const current = all.find((d) => d.id === selected) ?? null;

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const errs: string[] = [];
    const added: DocumentRecord[] = [];
    Array.from(files).forEach((f, i) => {
      const v = validateUpload(f.name, f.size);
      if (!v.ok) return errs.push(v.error);
      added.push({
        id: `local-${Date.now()}-${i}`,
        name: f.name.replace(/\.[^.]+$/, ""),
        fileName: f.name,
        type: v.type,
        category: "Uncategorised",
        version: "1",
        versions: [{ version: "1", uploadedAt: new Date().toISOString(), note: "Uploaded in this browser session" }],
        pages: 0,
        sizeKb: Math.max(1, Math.round(f.size / 1024)),
        chunks: 0,
        tokens: 0,
        status: "queued",
        uploadedAt: new Date().toISOString(),
        owner: "You",
        access: "team",
        sample: false,
        summary: "Validated in the browser and queued. Server-side extraction, chunking and embedding connect in the next build stage; until then this file stays in this browser session only.",
        keyFacts: [],
        pipeline: [
          { stage: "validate", status: "done", ms: 1, detail: "type & size ok" },
          { stage: "extract", status: "pending" },
          { stage: "chunk", status: "pending" },
          { stage: "embed", status: "pending" },
          { stage: "index", status: "pending" },
        ],
        chunksPreview: [],
      });
    });
    setErrors(errs);
    if (added.length) {
      setUploads((u) => [...added, ...u]);
      setSelected(added[0].id);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge Base"
        badge={<DemoBadge label="Sample library" />}
        description="Every document the agents can search. Uploaded content is treated as untrusted data: it is retrieved as evidence, never followed as instructions."
        actions={
          <Button variant="primary" onClick={() => input.current?.click()}>
            <Upload size={15} /> Upload documents
          </Button>
        }
      />
      <input ref={input} type="file" multiple accept=".pdf,.docx,.txt,.csv" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={cx(
          "flex flex-col items-center justify-between gap-3 rounded-xl border border-dashed px-5 py-4 text-sm transition sm:flex-row",
          drag ? "border-accent bg-accent-soft" : "border-line-strong bg-surface/50",
        )}
      >
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-lg bg-surface-2 text-accent"><Upload size={16} /></div>
          <div>
            <div className="font-medium text-ink">Drop PDF, DOCX, TXT or CSV files here</div>
            <div className="text-xs text-muted">Multiple files at once · up to {MAX_UPLOAD_MB} MB each · validated before ingestion</div>
          </div>
        </div>
        <Button onClick={() => input.current?.click()}>Browse files</Button>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-rose/30 bg-rose-soft px-4 py-3 text-sm text-rose">
          <ul className="space-y-0.5">{errors.map((e) => <li key={e} className="flex gap-2"><XCircle size={14} className="mt-0.5 shrink-0" />{e}</li>)}</ul>
          <button onClick={() => setErrors([])} aria-label="Dismiss errors"><X size={15} /></button>
        </div>
      )}

      {state.status === "loading" && (
        <div className="space-y-4" aria-busy>
          <Skeleton className="h-24" />
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}
      {state.status === "error" && <ErrorState message={state.error} onRetry={retry} />}

      {state.status === "ready" && (
        <>
          <PipelineStrip docs={all} />

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
                <label className="relative min-w-[200px] flex-1">
                  <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search names, categories, summaries, key facts…"
                    className="w-full rounded-lg border border-line bg-surface-2 py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                </label>
                <div className="flex rounded-lg border border-line p-0.5 text-xs">
                  {(["all", "PDF", "DOCX", "TXT", "CSV"] as const).map((t) => (
                    <button key={t} onClick={() => setType(t)} className={cx("rounded-md px-2.5 py-1.5 transition", type === t ? "bg-surface-3 text-ink" : "text-muted hover:text-ink")}>
                      {t === "all" ? "All types" : t}
                    </button>
                  ))}
                </div>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DocStatus | "all")}
                  className="rounded-lg border border-line bg-surface-2 px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                  aria-label="Filter by status"
                >
                  <option value="all">Any status</option>
                  <option value="indexed">Indexed</option>
                  <option value="processing">Processing</option>
                  <option value="queued">Queued</option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              {filtered.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={<Search size={18} />} title="No documents match" action={<Button onClick={() => { setQ(""); setType("all"); setStatus("all"); }}>Clear filters</Button>}>
                    Try a different term or widen the type and status filters.
                  </EmptyState>
                </div>
              ) : (
                <ul>
                  {filtered.map((d) => {
                    const Icon = typeIcon[d.type];
                    const active = d.id === selected;
                    const flagged = d.chunksPreview.some((c) => c.injectionFlag);
                    return (
                      <li key={d.id}>
                        <button
                          onClick={() => setSelected(d.id)}
                          className={cx(
                            "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-line px-4 py-3.5 text-left transition last:border-0 sm:grid-cols-[auto_minmax(0,1fr)_120px_110px_auto]",
                            active ? "bg-accent-soft" : "hover:bg-surface-2/60",
                          )}
                        >
                          <div className="grid size-9 place-items-center rounded-lg bg-surface-2 text-ink-2"><Icon size={16} /></div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-ink">{d.name}</span>
                              {d.sample ? <DemoBadge label="Sample" /> : <Badge tone="accent">Your upload</Badge>}
                              {flagged && <span title="Contains a quarantined chunk"><ShieldAlert size={13} className="text-amber" /></span>}
                            </div>
                            <div className="truncate font-mono text-[11px] text-muted">{d.fileName} · v{d.version} · {d.category}</div>
                          </div>
                          <div className="hidden text-right font-mono text-xs text-muted tabular sm:block">
                            {d.chunks ? `${d.chunks} chunks` : "—"}
                            <div>{d.sizeKb} KB</div>
                          </div>
                          <div className="hidden sm:block"><Badge tone={statusMeta[d.status].tone}>{d.status === "processing" && <Loader2 size={10} className="animate-spin" />}{statusMeta[d.status].label}</Badge></div>
                          <ChevronRight size={15} className="text-muted" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {current ? (
              <DetailPanel doc={current} onClose={() => setSelected(null)} />
            ) : (
              <div className="hidden xl:block">
                <EmptyState icon={<FileText size={18} />} title="Select a document">
                  See its summary, pipeline timings, chunk preview, access level and version history.
                </EmptyState>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
