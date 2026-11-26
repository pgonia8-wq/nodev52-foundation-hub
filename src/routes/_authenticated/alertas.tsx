import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { reviewSignal } from "@/lib/ai-teacher/teacher.functions";
import { EditorVerification } from "@/components/academia/EditorVerification";
import { requireAdminPage } from '@/lib/admin/access';

export const Route = createFileRoute("/_authenticated/alertas")({
  loader: () => requireAdminPage('safety'),
  head: () => protoHead("Señales de seguridad", "Revisión humana de señales detectadas por los profesores IA de NODEV52."),
  component: Page,
});

const stageLabel: Record<string, string> = { sospecha: "Sospecha (análisis IA)", senal: "Señal", escalado: "Caso escalado", confirmado: "Hecho confirmado", descartado: "Descartado" };

function Page() {
  const qc = useQueryClient();
  const review = useServerFn(reviewSignal);
  const q = useQuery({ queryKey: ["safety-signals"], queryFn: async () => { const { data, error } = await supabase.from("safety_signals").select("*").order("created_at", { ascending: false }).limit(200); if (error) throw error; return data; } });
  const [notes, setNotes] = useState<Record<string, string>>({});
  return <AppShell title="Señales de seguridad" back prototype={false}>
    <p className="mb-3 rounded-2xl bg-accent p-3 text-xs">Política v1.0 aprobada · guardia NODEV52 24 h. Correo operativo y revisión jurídica pendientes. Una señal no constituye un hecho confirmado.</p>
    <EditorVerification onVerified={() => {}} />
    {q.isLoading ? <p>Cargando…</p> : q.error ? <p role="alert">Sin acceso.</p> : (q.data ?? []).length === 0 ? <Card><p className="text-sm">No hay señales.</p></Card> :
      <div className="space-y-3">{(q.data ?? []).map((s) => <Card key={s.id}>
        <p className="font-semibold">{s.kind === "posible_peligro" ? "Posible peligro" : "Fuera de programa"} · {stageLabel[s.stage]}</p>
        <p className="mt-1 text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString("es")}</p>
        <p className="mt-2 text-sm">{s.ai_analysis}</p>
        {!["confirmado", "descartado"].includes(s.stage) && <>
          <textarea aria-label="Nota de revisión" value={notes[s.id] ?? ""} onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })} className="mt-2 w-full rounded-2xl border bg-background p-2 text-sm" placeholder="Nota de revisión" />
          <div className="mt-2 flex flex-wrap gap-2">{(["senal", "escalado", "confirmado", "descartado"] as const).map((st) => <Button key={st} size="sm" variant="secondary" onClick={async () => { try { await review({ data: { id: s.id, stage: st, note: notes[s.id] ?? "" } }); await qc.invalidateQueries({ queryKey: ["safety-signals"] }); toast.success("Revisión guardada"); } catch (e) { toast.error(e instanceof Error ? e.message : "Error"); } }}>{stageLabel[st]}</Button>)}</div>
        </>}
      </Card>)}</div>}
  </AppShell>;
}
