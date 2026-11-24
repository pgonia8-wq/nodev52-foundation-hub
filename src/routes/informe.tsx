import { createFileRoute } from "@tanstack/react-router";
import { FileDown } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/informe")({
  head: () => protoHead("Informe de progreso", "Prototipo de informe con notas 1–10 por competencia."),
  component: Page,
});

const comps = [
  { c: "Números naturales", n: 8 },
  { c: "Mínimo común múltiplo", n: 5 },
  { c: "Fracciones equivalentes", n: null },
];

function Page() {
  return (
    <AppShell title="Informe semanal" back>
      <Card className="flex items-center gap-5">
        <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-signal font-display text-3xl font-bold text-primary-foreground">6.5</div>
        <div>
          <p className="font-semibold">Matemáticas · nota general</p>
          <p className="text-sm text-muted-foreground">Escala 1–10 · ejemplo</p>
        </div>
      </Card>
      <h2 className="mt-8 text-lg font-semibold">Por competencia</h2>
      <Card className="mt-3 space-y-4">
        {comps.map(({ c, n }) => (
          <div key={c}>
            <div className="flex justify-between text-sm"><span>{c}</span><span className="font-mono font-medium">{n ?? "—"}</span></div>
            {n !== null ? (
              <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-signal" style={{ width: `${n * 10}%` }} /></div>
            ) : (
              <p className="mt-1 text-xs text-warning">Evidencia insuficiente: aún no hay nota concluyente</p>
            )}
          </div>
        ))}
      </Card>
      <button className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-medium text-primary-foreground shadow-glow">
        <FileDown className="h-4 w-4" /> Descargar PDF
      </button>
    </AppShell>
  );
}
