import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { SCOPE_WARNING_TITLE, scopeWarningText, type ScopeConfig } from "@/lib/academia/scope";

/** Aviso desplegable de alcance. No se renderiza si la materia no lo requiere. */
export function ScopeNotice({ config }: { config: ScopeConfig }) {
  const [open, setOpen] = useState(false);
  const text = scopeWarningText(config);
  if (!text) return null;
  return (
    <div className="rounded-2xl border border-warning/40 bg-warning/10 text-sm">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="flex w-full items-start gap-2 p-3 text-left">
        <span aria-hidden>⚠️</span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{SCOPE_WARNING_TITLE}</span>
          <span className="text-xs text-muted-foreground">{open ? "Ocultar información" : "Consultar información"}</span>
        </span>
        <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3 text-muted-foreground">
          {text.split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}
        </div>
      )}
    </div>
  );
}
