import { Link, useParams } from "react-router";
import { ArrowRight, Check, Map as MapIcon } from "lucide-react";
import { modules } from "../data/api";
import { NAV } from "../lib/nav";
import { Badge, Button, PageHeader } from "../components/ui";
import NotFound from "./NotFound";

/** A schematic, non-data illustration of the module's layout. */
function Wireframe({ slug }: { slug: string }) {
  const bar = "rounded bg-surface-3";
  if (slug === "workflows")
    return (
      <svg viewBox="0 0 520 220" className="h-auto w-full" aria-hidden>
        {[
          [20, 90, "Trigger"],
          [130, 40, "Ingest"],
          [130, 140, "Retrieve"],
          [250, 90, "Agent"],
          [360, 90, "Approve?"],
          [460, 40, "Report"],
          [460, 140, "Notify"],
        ].map(([x, y, l], i) => (
          <g key={i}>
            <rect x={x as number} y={y as number} width="80" height="40" rx="9" fill="var(--surface-2)" stroke="var(--line-strong)" />
            <text x={(x as number) + 40} y={(y as number) + 24} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[10px]">{l}</text>
          </g>
        ))}
        {[
          "M100 110 C115 110 115 60 130 60",
          "M100 110 C115 110 115 160 130 160",
          "M210 60 C230 60 230 110 250 110",
          "M210 160 C230 160 230 110 250 110",
          "M330 110 L360 110",
          "M440 110 C450 110 450 60 460 60",
          "M440 110 C450 110 450 160 460 160",
        ].map((d, i) => (
          <path key={i} d={d} fill="none" stroke="var(--accent)" strokeOpacity=".5" strokeWidth="1.5" className="flow-line" />
        ))}
      </svg>
    );
  return (
    <div className="grid grid-cols-12 gap-3" aria-hidden>
      <div className="col-span-4 space-y-2 rounded-lg border border-line p-3">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className={`${bar} h-3`} style={{ width: `${90 - i * 9}%` }} />)}
      </div>
      <div className="col-span-8 space-y-3 rounded-lg border border-line p-3">
        <div className={`${bar} h-4 w-1/3`} />
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-14 rounded-md bg-surface-2" />)}
        </div>
        <div className="flex h-24 items-end gap-1.5 rounded-md bg-surface-2 p-2">
          {[40, 62, 35, 78, 54, 66, 48, 82, 59, 71].map((h, i) => <div key={i} className="flex-1 rounded-t bg-accent/25" style={{ height: `${h}%` }} />)}
        </div>
      </div>
    </div>
  );
}

export default function ModulePreview() {
  const { module: slug } = useParams();
  const nav = NAV.find((n) => n.module === slug);
  const mod = modules.find((m) => m.slug === slug);
  if (!nav || !mod) return <NotFound inApp />;
  const Icon = nav.icon;

  return (
    <div className="space-y-8">
      <PageHeader title={mod.title} description={mod.blurb} badge={<Badge tone="accent"><MapIcon size={11} /> Roadmap · milestone {mod.milestone}</Badge>} />

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="card rise p-6 lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent"><Icon size={18} /></div>
            <div>
              <div className="text-sm font-semibold text-ink">What this module will do</div>
              <div className="text-xs text-muted">Scoped in the product roadmap</div>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5">
            {mod.capabilities.map((c) => (
              <li key={c} className="flex gap-2.5 text-sm text-ink-2">
                <Check size={15} className="mt-0.5 shrink-0 text-teal" /> {c}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/app/agents"><Button variant="primary">See agents in action <ArrowRight size={14} /></Button></Link>
            <Link to="/app/knowledge"><Button>Knowledge Base</Button></Link>
          </div>
        </section>

        <section className="card rise p-6 lg:col-span-7" style={{ animationDelay: "80ms" }}>
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-ink">Layout sketch</div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted">schematic · no data</span>
          </div>
          <Wireframe slug={mod.slug} />
        </section>
      </div>
    </div>
  );
}
