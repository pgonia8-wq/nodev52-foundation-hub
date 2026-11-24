import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NODEV52 — Sistema visual (Fase 0)" },
      { name: "description", content: "Sistema visual de NODEV52: colores, tipografía y componentes base en revisión." },
      { property: "og:title", content: "NODEV52 — Sistema visual" },
      { property: "og:description", content: "Propuesta de sistema visual moderno y tecnológico para NODEV52." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const colors = [
  ["Fondo", "bg-background border"],
  ["Superficie", "bg-card"],
  ["Señal", "bg-primary"],
  ["Brillo", "bg-primary-glow"],
  ["Acento", "bg-accent"],
  ["Éxito", "bg-success"],
  ["Aviso", "bg-warning"],
  ["Error", "bg-destructive"],
] as const;

function Index() {
  return (
    <main className="min-h-screen bg-grid">
      <div className="mx-auto max-w-5xl px-5 py-12 md:py-20">
        <header className="flex items-center justify-between">
          <span className="font-display text-xl font-bold tracking-tight">
            NODE<span className="text-signal">V52</span>
          </span>
          <Badge variant="outline" className="font-mono text-xs">FASE 0 · BORRADOR</Badge>
        </header>

        <section className="mt-16 md:mt-24">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Sistema visual</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight md:text-6xl">
            Aprender, <span className="text-signal">demostrado.</span>
          </h1>
          <p className="mt-5 max-w-xl text-muted-foreground">
            Propuesta de colores, tipografía y componentes base para revisión del propietario. Ningún contenido de esta página es dato real.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button className="shadow-glow">Acción principal</Button>
            <Button variant="secondary">Secundaria</Button>
            <Button variant="outline">Contorno</Button>
          </div>
        </section>

        <section className="mt-20">
          <h2 className="text-2xl font-semibold">Color</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {colors.map(([name, cls]) => (
              <div key={name} className="rounded-lg border bg-card p-3">
                <div className={`h-14 rounded-md ${cls}`} />
                <p className="mt-2 text-sm">{name}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20 grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border bg-card p-6">
            <h2 className="text-2xl font-semibold">Tipografía</h2>
            <p className="mt-4 font-display text-3xl font-semibold">Sora — títulos</p>
            <p className="mt-2">Geist — texto de lectura, claro a cualquier edad.</p>
            <p className="mt-2 font-mono text-sm text-muted-foreground">Geist Mono — datos · 7.8 / 10</p>
          </div>
          <div className="rounded-lg border bg-card p-6">
            <h2 className="text-2xl font-semibold">Estados</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge>Sincronizado</Badge>
              <Badge variant="secondary">Pendiente de sincronizar</Badge>
              <Badge variant="destructive">Sin conexión</Badge>
              <Badge variant="outline">Evidencia insuficiente</Badge>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">Indicador de progreso (ejemplo)</p>
            <Progress value={62} className="mt-2" />
          </div>
        </section>
      </div>
    </main>
  );
}
