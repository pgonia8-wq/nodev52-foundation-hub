import { createFileRoute } from "@tanstack/react-router";
import { Target } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/evaluacion")({
  head: () => protoHead("Evaluación semanal", "Prototipo de evaluación semanal por competencias."),
  component: Page,
});

function Page() {
  return (
    <AppShell title="Evaluación semanal" back>
      <div className="rounded-3xl bg-sunrise p-5 text-primary-foreground shadow-float">
        <Target className="h-6 w-6" />
        <p className="mt-3 font-display text-lg font-semibold">Pregunta 3 de 8</p>
        <p className="text-sm opacity-90">Mide lo que retienes, no solo lo que viste</p>
      </div>
      <Card className="mt-5">
        <p className="font-semibold">¿Cuál es el mínimo común múltiplo de 6 y 9?</p>
        <div className="mt-4 grid gap-2">
          {["12", "18", "27", "54"].map((o) => (
            <button key={o} className="rounded-2xl border bg-background px-4 py-3 text-left text-sm font-medium hover:border-primary">{o}</button>
          ))}
        </div>
      </Card>
      <p className="mt-4 text-center text-xs text-muted-foreground">La nota se calcula aparte del profesor IA, solo con evidencias suficientes.</p>
    </AppShell>
  );
}
