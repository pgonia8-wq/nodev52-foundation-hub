import { createFileRoute, Link } from "@tanstack/react-router";
import { Calculator, BookOpen, FlaskConical, Globe2, Languages, Palette, Plus, ChevronRight } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { ScopeNotice } from "@/components/academia/ScopeNotice";

export const Route = createFileRoute("/materias")({
  head: () => protoHead("Mis aulas", "Prototipo de selección de materia y aulas del estudiante."),
  component: Page,
});

const active = [
  { n: "Matemáticas", I: Calculator, s: "Diagnóstico completado" },
  { n: "Lengua", I: BookOpen, s: "Diagnóstico pendiente" },
];
const available = [
  { n: "Ciencias", I: FlaskConical }, { n: "Historia", I: Globe2 },
  { n: "Inglés", I: Languages }, { n: "Artes", I: Palette },
];

function Page() {
  return (
    <AppShell title="Mis aulas" back>
      <h2 className="text-lg font-semibold">Habilitadas en tu plan</h2>
      <div className="mt-3 space-y-3">
        {active.map(({ n, I, s }) => (
          <Link key={n} to="/aula" className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><I className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{n}</p>
              <p className="text-sm text-muted-foreground">{s}</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
      <h2 className="mt-8 text-lg font-semibold">Universidad (ejemplo)</h2>
      <div className="mt-3 space-y-3">
        <Card className="space-y-3">
          <p className="font-semibold">Semiología: fundamentos</p>
          <ScopeNotice config={{ requires_warning: true, warning_text: null }} />
        </Card>
        <Card><p className="font-semibold">Bioquímica</p></Card>
      </div>
      <h2 className="mt-8 text-lg font-semibold">Añadir materia</h2>
      <p className="text-sm text-muted-foreground">Cada materia nueva empieza con un diagnóstico propio.</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {available.map(({ n, I }) => (
          <Card key={n} className="flex flex-col gap-3">
            <I className="h-5 w-5 text-primary" />
            <p className="font-semibold">{n}</p>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary"><Plus className="h-3.5 w-3.5" /> Habilitar</span>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
