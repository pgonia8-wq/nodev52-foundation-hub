import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, BookMarked, Cpu, ClipboardCheck, Library, CreditCard, ShieldCheck, Server, Settings, Gauge } from "lucide-react";
import { protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/panel")({
  head: () => protoHead("Panel privado", "Control privado y gestión editorial de NODEV52."),
  component: Page,
});

const mods = [
  { l: "Centro de control", I: Gauge }, { l: "Usuarios", I: Users }, { l: "Academia", I: BookMarked },
  { l: "Modelos IA", I: Cpu }, { l: "Evaluaciones", I: ClipboardCheck }, { l: "Biblioteca", I: Library },
  { l: "Suscripciones", I: CreditCard }, { l: "Seguridad", I: ShieldCheck }, { l: "Infraestructura", I: Server },
  { l: "Configuración", I: Settings },
];

function Page() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-5 py-8">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Panel privado · solo propietario</p>
            <h1 className="truncate text-2xl font-semibold">NODEV52 Control</h1>
          </div>
          <span className="shrink-0 rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-soft">Prototipo</span>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {mods.map(({ l, I }) => (
            <div key={l} className="rounded-3xl bg-card p-5 shadow-soft">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-accent text-accent-foreground"><I className="h-5 w-5" /></div>
              <p className="mt-4 font-semibold">{l}</p>
              {l === "Suscripciones" && <Link to="/tarifas" className="mt-3 inline-block text-sm font-semibold text-primary">Gestión de tarifas</Link>}
              {l === "Suscripciones" && <Link to="/alertas" className="mt-3 ml-3 inline-block text-sm font-semibold text-primary">Señales de seguridad IA</Link>}
              {l === "Academia" && <Link to="/academia" className="mt-3 inline-block text-sm font-semibold text-primary">Revisión editorial</Link>}
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">Acceso con MFA, permisos mínimos y auditoría de cada cambio sensible (ADR-004).</p>
      </div>
    </div>
  );
}
