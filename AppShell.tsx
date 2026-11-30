import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Menu, Moon, Sun, X } from "lucide-react";
import { NAV } from "../lib/nav";
import { useTheme } from "../lib/theme";
import { cx, DemoBadge, Logo } from "./ui";

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-2.5 px-4 pt-5 pb-4" onClick={onNavigate}>
        <Logo />
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-ink">SAN AgenticFlow</div>
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-muted">Agentic RAG</div>
        </div>
      </Link>

      <div className="mx-3 mb-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5">
        <div className="text-[11px] text-muted">Workspace</div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-ink">Corvane Freight</span>
          <DemoBadge label="Sample" />
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2" aria-label="Primary">
        {NAV.map((item, i) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/app"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx(
                "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition",
                isActive ? "bg-accent-soft font-medium text-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className="w-4 font-mono text-[10px] text-muted tabular">{String(i + 1).padStart(2, "0")}</span>
                <item.icon size={16} className={isActive ? "text-accent" : "text-muted group-hover:text-ink-2"} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.module && <span className="size-1.5 rounded-full bg-line-strong" title="On the roadmap" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-line p-3">
        <button
          onClick={toggle}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm text-ink-2 transition hover:bg-surface-2"
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          <span>{theme === "dark" ? "Dark" : "Light"} mode</span>
          {theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
        </button>
        <div className="flex items-center gap-2.5 px-2.5 py-1.5">
          <div className="grid size-7 place-items-center rounded-full bg-surface-3 text-[11px] font-semibold text-ink-2">MO</div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] text-ink">Mireille Okafor</div>
            <div className="text-[11px] text-muted">Compliance lead · sample user</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-bg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-bg-2 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/" className="flex items-center gap-2">
          <Logo size={24} />
          <span className="text-sm font-semibold">SAN AgenticFlow</span>
        </Link>
        <button onClick={() => setOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 hover:bg-surface-2">
          <Menu size={18} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-bg-2">
            <button onClick={() => setOpen(false)} aria-label="Close navigation" className="absolute top-4 right-3 rounded-lg p-2 hover:bg-surface-2">
              <X size={18} />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
