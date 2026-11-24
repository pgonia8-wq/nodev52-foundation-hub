import { createFileRoute } from "@tanstack/react-router";
import { CloudCheck, CloudOff, RefreshCw, HardDrive } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/sincronizacion")({
  head: () => protoHead("Sincronización", "Prototipo del estado de sincronización Local First."),
  component: Page,
});

const items = [
  { t: "Clase de Matemáticas · hoy", s: "Confirmada por el servidor", I: CloudCheck, c: "text-success" },
  { t: "Tarea de Lengua", s: "Pendiente · reintentando", I: RefreshCw, c: "text-warning" },
  { t: "Evaluación semanal", s: "Sin conexión · guardada en el dispositivo", I: CloudOff, c: "text-muted-foreground" },
];

function Page() {
  return (
    <AppShell title="Sincronización" back>
      <div className="rounded-3xl bg-mint p-5 text-primary-foreground shadow-float">
        <HardDrive className="h-6 w-6" />
        <p className="mt-3 font-display text-lg font-semibold">Tu expediente vive en tu dispositivo</p>
        <p className="text-sm opacity-90">Copia cifrada en Google Drive del titular</p>
      </div>
      <Card className="mt-5 space-y-4">
        {items.map(({ t, s, I, c }) => (
          <div key={t} className="flex items-center gap-3">
            <I className={`h-5 w-5 shrink-0 ${c}`} />
            <div className="min-w-0"><p className="truncate font-medium">{t}</p><p className="text-xs text-muted-foreground">{s}</p></div>
          </div>
        ))}
      </Card>
      <p className="mt-4 text-center text-xs text-muted-foreground">Nunca se marca "sincronizado" sin confirmación del servidor.</p>
    </AppShell>
  );
}
