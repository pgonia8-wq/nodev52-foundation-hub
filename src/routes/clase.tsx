import { createFileRoute } from "@tanstack/react-router";
import { Send, Mic, ImagePlus, Sparkles } from "lucide-react";
import { AppShell, protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/clase")({
  head: () => protoHead("Clase en curso", "Prototipo de una clase con el profesor IA."),
  component: Page,
});

const steps = ["Activación", "Explicación", "Ejemplos", "Práctica guiada", "Práctica", "Comprobación", "Cierre"];

function Page() {
  return (
    <AppShell title="Clase · MCM" back>
      <div className="flex gap-1.5">
        {steps.map((s, i) => (
          <div key={s} title={s} className={`h-1.5 flex-1 rounded-full ${i < 2 ? "bg-signal" : "bg-muted"}`} />
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Paso 2 de 7 · Explicación</p>
      <div className="mt-6 space-y-3">
        <div className="flex gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-signal text-primary-foreground"><Sparkles className="h-4 w-4" /></div>
          <div className="rounded-3xl rounded-tl-md bg-card p-4 text-sm shadow-soft">
            El mínimo común múltiplo de 4 y 6 es el número más pequeño que aparece en las tablas de ambos. ¿Puedes listar los primeros múltiplos de 4?
          </div>
        </div>
        <div className="ml-auto max-w-[80%] rounded-3xl rounded-tr-md bg-primary p-4 text-sm text-primary-foreground">4, 8, 12, 16…</div>
      </div>
      <div className="fixed inset-x-0 bottom-24 mx-auto w-[calc(100%-2rem)] max-w-sm">
        <div className="flex items-center gap-2 rounded-full bg-card p-1.5 shadow-float">
          <button aria-label="Imagen" className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground"><ImagePlus className="h-5 w-5" /></button>
          <input placeholder="Escribe tu respuesta" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          <button aria-label="Voz" className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground"><Mic className="h-5 w-5" /></button>
          <button aria-label="Enviar" className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground"><Send className="h-4 w-4" /></button>
        </div>
      </div>
    </AppShell>
  );
}
