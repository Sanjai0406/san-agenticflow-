import type { ButtonHTMLAttributes, ReactNode } from "react";
import { AlertTriangle, FlaskConical, RotateCcw } from "lucide-react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Tone = "neutral" | "accent" | "teal" | "amber" | "rose";
const toneClass: Record<Tone, string> = {
  neutral: "bg-surface-2 text-ink-2 border-line",
  accent: "bg-accent-soft text-accent-strong border-transparent",
  teal: "bg-teal-soft text-teal border-transparent",
  amber: "bg-amber-soft text-amber border-transparent",
  rose: "bg-rose-soft text-rose border-transparent",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap", toneClass[tone], className)}>
      {children}
    </span>
  );
}

/** Marks fictional data. Required wherever sample records are displayed. */
export function DemoBadge({ label = "Demo data" }: { label?: string }) {
  return (
    <span
      title="Fictional sample data used to demonstrate the product. Not produced by a live system."
      className="inline-flex items-center gap-1 rounded-md border border-dashed border-amber/50 bg-amber-soft px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider text-amber"
    >
      <FlaskConical size={11} strokeWidth={2.2} />
      {label}
    </span>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
const variantClass: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong shadow-[0_6px_20px_-8px_var(--accent)]",
  secondary: "bg-surface-2 text-ink border border-line hover:border-line-strong hover:bg-surface-3",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
  danger: "bg-rose-soft text-rose hover:bg-rose hover:text-white",
};

export function Button({ variant = "secondary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...p}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45",
        variantClass[variant],
        className,
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton", className)} aria-hidden />;
}

export function SectionTitle({ eyebrow, title, action, children }: { eyebrow?: string; title: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{eyebrow}</div>}
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {children && <p className="mt-0.5 text-sm text-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, actions, badge }: { title: string; description: ReactNode; actions?: ReactNode; badge?: ReactNode }) {
  return (
    <header className="rise flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
      <div className="max-w-2xl">
        <div className="flex items-center gap-2">
          <h1 className="font-serif text-[34px] leading-tight tracking-tight text-ink">{title}</h1>
          {badge}
        </div>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-start gap-3 p-6">
      <div className="flex items-center gap-2 text-rose">
        <AlertTriangle size={18} />
        <span className="font-medium">Couldn't load this view</span>
      </div>
      <p className="text-sm text-muted">{message}</p>
      {onRetry && (
        <Button onClick={onRetry}>
          <RotateCcw size={14} /> Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
      <div className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">{icon}</div>
      <div className="font-medium text-ink">{title}</div>
      <p className="max-w-sm text-sm text-muted">{children}</p>
      {action}
    </div>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0b1b3a" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="none" stroke="rgba(121,175,255,.35)" />
      <path d="M8 21c4 0 4-10 8-10s4 10 8 10" fill="none" stroke="#5aa2ff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="8" cy="21" r="2.4" fill="#e8eefc" />
      <circle cx="16" cy="11" r="2.4" fill="#e8eefc" />
      <circle cx="24" cy="21" r="2.4" fill="#e8eefc" />
    </svg>
  );
}
