import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/proto/AppShell";
import {
  Bell, Menu, ArrowRight, Sparkles, Calculator, BookOpen, FlaskConical, Globe2,
  Target,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NODEV52 — Prototipo de inicio (Fase 0)" },
      { name: "description", content: "Prototipo visual de la pantalla de inicio del estudiante en NODEV52." },
      { property: "og:title", content: "NODEV52 — Prototipo de inicio" },
      { property: "og:description", content: "Propuesta visual moderna para la app de apoyo educativo NODEV52." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// Contenido de EJEMPLO para el prototipo visual — no son datos reales.
const subjects = [
  { name: "Matemáticas", icon: Calculator, pct: 64, tone: "text-primary" },
  { name: "Lengua", icon: BookOpen, pct: 48, tone: "text-success" },
  { name: "Ciencias", icon: FlaskConical, pct: 30, tone: "text-warning" },
  { name: "Historia", icon: Globe2, pct: 72, tone: "text-destructive" },
];

function Index() {
  return (
    <AppShell>
        <header className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-signal font-display text-sm font-bold text-primary-foreground">
              N
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Hola de nuevo,</p>
              <p className="truncate font-semibold">Estudiante</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button aria-label="Notificaciones" className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft">
              <Bell className="h-4 w-4" />
            </button>
            <button aria-label="Menú" className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft">
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>


        <Link to="/estudio" className="mb-4 flex items-center justify-between rounded-3xl bg-card p-5 font-semibold shadow-soft">Abrir mi estudio real <ArrowRight className="h-5 w-5" /></Link>
        <section className="mt-6 space-y-3">
          <Link to="/aula" className="flex w-full items-center gap-4 rounded-3xl bg-ocean p-5 text-left text-primary-foreground shadow-float transition-transform active:scale-[0.98]">
            <Sparkles className="h-7 w-7 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-semibold">Continuar clase</p>
              <p className="text-sm opacity-90">Matemáticas · Fracciones equivalentes</p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0" />
          </Link>
          <Link to="/evaluacion" className="flex w-full items-center gap-4 rounded-3xl bg-sunrise p-5 text-left text-primary-foreground shadow-float transition-transform active:scale-[0.98]">
            <Target className="h-7 w-7 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-semibold">Evaluación semanal</p>
              <p className="text-sm opacity-90">Comprueba lo que ya dominas</p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0" />
          </Link>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Tu enfoque de hoy</h2>
          <div className="mt-3 rounded-3xl bg-card p-5 shadow-soft">
            <span className="inline-flex rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
              Recuperación puntual
            </span>
            <p className="mt-3 font-display text-lg font-semibold">Repasar mínimo común múltiplo</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Es el prerrequisito que falta para avanzar en fracciones. Solo 15 minutos.
            </p>
            <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-medium text-primary-foreground shadow-glow">
              Empezar ahora <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Mis aulas</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {subjects.map(({ name, icon: Icon, pct, tone }) => (
              <div key={name} className="rounded-3xl bg-card p-4 shadow-soft">
                <Icon className={`h-5 w-5 ${tone}`} />
                <p className="mt-3 font-semibold">{name}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-signal" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Progreso de ejemplo</p>
              </div>
            ))}
          </div>
        </section>
    </AppShell>
  );
}
