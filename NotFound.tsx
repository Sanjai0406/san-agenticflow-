import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Button, Logo } from "../components/ui";

export default function NotFound({ inApp = false }: { inApp?: boolean }) {
  return (
    <div className={inApp ? "py-24" : "grid min-h-dvh place-items-center bg-bg px-6"}>
      <div className="mx-auto max-w-md text-center">
        {!inApp && <div className="mb-6 flex justify-center"><Logo size={40} /></div>}
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-muted">404</div>
        <h1 className="mt-2 font-serif text-4xl text-ink">No page at this address</h1>
        <p className="mt-2 text-muted">The link may be outdated. Head back and pick a section from the navigation.</p>
        <Link to={inApp ? "/app" : "/"} className="mt-6 inline-block">
          <Button><ArrowLeft size={14} /> {inApp ? "Back to Overview" : "Back home"}</Button>
        </Link>
      </div>
    </div>
  );
}
