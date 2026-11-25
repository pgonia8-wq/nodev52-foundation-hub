import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Home, GraduationCap, BookOpenCheck, RefreshCw, ArrowLeft } from "lucide-react";

const nav = [
  { to: "/", l: "Inicio", I: Home },
  { to: "/materias", l: "Aulas", I: GraduationCap },
  { to: "/estudio", l: "Estudio", I: BookOpenCheck },
  { to: "/sincronizacion", l: "Sincronía", I: RefreshCw },
] as const;

export function AppShell({ title, back, children, prototype = true, locale = "es" }: { title?: string; back?: boolean; children: ReactNode; prototype?: boolean; locale?: string }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-md px-5 pb-32 pt-6">
        {title && (
          <header className="mb-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            {back ? (
              <Link to="/" aria-label={locale === "pt-BR" ? "Voltar" : "Volver"} className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            ) : <span />}
            <h1 className="truncate text-2xl font-semibold">{title}</h1>
          </header>
        )}
        {prototype && <p className="mb-4 inline-flex rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-soft">
          Prototipo · datos de ejemplo
        </p>}
        {children}
      </div>
      <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-4 z-10 mx-auto w-[calc(100%-2rem)] max-w-sm rounded-full bg-card/90 p-1.5 shadow-float backdrop-blur">
        <ul className="grid grid-cols-4">
          {nav.map(({ to, l, I }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: true }}
                className="flex w-full flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-medium text-muted-foreground"
                activeProps={{ className: "bg-accent text-accent-foreground" }}
              >
                <I className="h-5 w-5" />
                {locale === "pt-BR" ? (({ Inicio: "Início", Aulas: "Aulas", Estudio: "Estudo", Sincronía: "Sincronia" } as Record<string,string>)[l]) : l}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-card p-5 shadow-soft ${className}`}>{children}</div>;
}

export function protoHead(title: string, description: string) {
  return {
    meta: [
      { title: `NODEV52 — ${title}` },
      { name: "description", content: description },
      { property: "og:title", content: `NODEV52 — ${title}` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
