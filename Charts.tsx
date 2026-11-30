import { useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { DailyStat } from "../data/types";
import { formatMs } from "../data/derive";

const W = 640;
const H = 220;
const PAD = { t: 14, r: 12, b: 28, l: 36 };

const dayLabel = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function niceMax(v: number) {
  if (v <= 5) return 5;
  const step = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / step) * step;
}

function Tooltip({ x, children }: { x: number; children: ReactNode }) {
  // x as percent of width; flip side past the midpoint so it never overflows
  const right = x > 60;
  return (
    <div
      className="pointer-events-none absolute top-2 z-10 min-w-[140px] rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
      style={right ? { right: `${100 - x + 2}%` } : { left: `${x + 2}%` }}
    >
      {children}
    </div>
  );
}

export function RunsChart({ data }: { data: DailyStat[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.succeeded + d.failed), 1));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const slot = iw / data.length;
  const bw = Math.min(22, slot * 0.56);
  const y = (v: number) => (v / max) * ih;
  const ticks = [0, max / 2, max];

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Agent runs per day, succeeded and failed">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + ih - y(t)} y2={PAD.t + ih - y(t)} stroke="var(--grid)" />
            <text x={PAD.l - 8} y={PAD.t + ih - y(t) + 4} textAnchor="end" className="fill-[var(--muted)] font-mono text-[10px]">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = PAD.l + slot * i + slot / 2;
          const hs = y(d.succeeded);
          const hf = y(d.failed);
          const base = PAD.t + ih;
          const active = hover === i;
          return (
            <g key={d.date} opacity={hover == null || active ? 1 : 0.45} style={{ transition: "opacity .15s" }}>
              {/* succeeded: anchored to baseline */}
              {d.succeeded > 0 && (
                <path
                  d={`M${cx - bw / 2},${base} v${-(hs - (d.failed ? 0 : 4))} ${d.failed ? `h${bw}` : `q0,-4 4,-4 h${bw - 8} q4,0 4,4`} V${base} Z`}
                  fill="var(--series-1)"
                />
              )}
              {/* failed: stacked with 2px surface gap, rounded data-end */}
              {d.failed > 0 && (
                <path
                  d={`M${cx - bw / 2},${base - hs - 2} v${-(hf - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${hf - 4} Z`}
                  fill="var(--status-critical)"
                />
              )}
              {(i % 2 === 0 || data.length <= 8) && (
                <text x={cx} y={H - 8} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[10px]">
                  {dayLabel(d.date)}
                </text>
              )}
              <rect x={cx - slot / 2} y={PAD.t} width={slot} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <Tooltip x={((PAD.l + slot * hover + slot / 2) / W) * 100}>
          <div className="mb-1 font-medium text-ink">{dayLabel(data[hover].date)}</div>
          <Row swatch="var(--series-1)" label="Succeeded" value={data[hover].succeeded} />
          <Row swatch="var(--status-critical)" label="Failed" value={data[hover].failed} />
        </Tooltip>
      )}
    </div>
  );
}

function Row({ swatch, label, value }: { swatch: string; label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between gap-4 text-ink-2">
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-sm" style={{ background: swatch }} />
        {label}
      </span>
      <span className="font-mono text-ink tabular">{value}</span>
    </div>
  );
}

export function LatencyChart({ data }: { data: DailyStat[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const vals = data.map((d) => d.p50LatencyMs / 1000);
  const lo = Math.floor(Math.min(...vals) - 0.5);
  const hi = Math.ceil(Math.max(...vals) + 0.5);
  const x = (i: number) => PAD.l + (iw * i) / Math.max(data.length - 1, 1);
  const y = (v: number) => PAD.t + ih - ((v - lo) / (hi - lo)) * ih;
  const path = useMemo(() => vals.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" "), [vals]); // eslint-disable-line
  const area = `${path} L${x(data.length - 1)},${PAD.t + ih} L${x(0)},${PAD.t + ih} Z`;
  const ticks = [lo, (lo + hi) / 2, hi];

  const onMove = (e: MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PAD.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Median run latency per day"
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="lat-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--series-3)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--series-3)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
            <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="fill-[var(--muted)] font-mono text-[10px]">
              {t.toFixed(1)}s
            </text>
          </g>
        ))}
        <path d={area} fill="url(#lat-fill)" />
        <path d={path} fill="none" stroke="var(--series-3)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) =>
          i % 2 === 0 ? (
            <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[10px]">
              {dayLabel(d.date)}
            </text>
          ) : null,
        )}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--line-strong)" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(vals[hover])} r={5} fill="var(--series-3)" stroke="var(--surface)" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hover != null && (
        <Tooltip x={(x(hover) / W) * 100}>
          <div className="mb-1 font-medium text-ink">{dayLabel(data[hover].date)}</div>
          <Row swatch="var(--series-3)" label="p50 latency" value={formatMs(data[hover].p50LatencyMs)} />
          <Row swatch="transparent" label="Runs" value={data[hover].succeeded + data[hover].failed} />
        </Tooltip>
      )}
    </div>
  );
}

export function StatTable({ data }: { data: DailyStat[] }) {
  return (
    <div className="max-h-[230px] overflow-auto rounded-lg border border-line">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-surface-2 text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">Date</th>
            <th className="px-3 py-2 text-right font-medium">Succeeded</th>
            <th className="px-3 py-2 text-right font-medium">Failed</th>
            <th className="px-3 py-2 text-right font-medium">p50 latency</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular">
          {data.map((d) => (
            <tr key={d.date} className="border-t border-line">
              <td className="px-3 py-1.5 font-sans text-ink-2">{dayLabel(d.date)}</td>
              <td className="px-3 py-1.5 text-right">{d.succeeded}</td>
              <td className="px-3 py-1.5 text-right">{d.failed}</td>
              <td className="px-3 py-1.5 text-right">{formatMs(d.p50LatencyMs)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
