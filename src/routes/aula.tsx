import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight, CheckCircle2, Circle, ClipboardList } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/aula")({
  head: () => protoHead("Aula de Matemáticas", "Prototipo del aula de una materia con su profesor IA."),
  component: Page,
});

const plan = [
  { t: "Números naturales", done: true },
  { t: "Mínimo común múltiplo", done: false, focus: true },
  { t: "Fracciones equivalentes", done: false },
];

function Page() {
  return (
    <AppShell title="Matemáticas" back>
      <div className="rounded-3xl bg-ocean p-5 text-primary-foreground shadow-float">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-card/20"><Sparkles className="h-6 w-6" /></div>
          <div>
            <p className="font-display text-lg font-semibold">Profesor IA de Matemáticas</p>
            <p className="text-sm opacity-90">Solo enseña esta materia</p>
          </div>
        </div>
        <Link to="/clase" className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-card py-3 text-sm font-semibold text-primary">
          Entrar a clase <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <h2 className="mt-8 text-lg font-semibold">Plan según tu diagnóstico</h2>
      <Card className="mt-3 space-y-4">
        {plan.map(({ t, done, focus }) => (
          <div key={t} className="flex items-center gap-3">
            {done ? <CheckCircle2 className="h-5 w-5 text-success" /> : <Circle className={`h-5 w-5 ${focus ? "text-primary" : "text-muted-foreground"}`} />}
            <p className={focus ? "font-semibold" : ""}>{t}</p>
            {focus && <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">Siguiente</span>}
          </div>
        ))}
      </Card>
      <Link to="/evaluacion" className="mt-4 flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <ClipboardList className="h-5 w-5 text-warning" />
        <p className="flex-1 font-medium">Tarea asignada · disponible sin conexión</p>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </AppShell>
  );
}
