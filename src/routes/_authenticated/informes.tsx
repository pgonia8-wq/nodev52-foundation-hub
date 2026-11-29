import { localReport } from "@/lib/evaluation/local-client";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { supabase } from "@/integrations/supabase/client";
import type { SubjectResult } from "../../../backend/evaluation/scoring";

export const Route = createFileRoute("/_authenticated/informes")({
  head: () =>
    protoHead(
      "Informes de evaluación",
      "Notas por competencia y materia de NODEV52, con evidencia y evolución, sin conversaciones privadas.",
    ),
  component: Page,
});
const kinds: Record<string, string> = {
  diagnostic: "Diagnóstico",
  weekly: "Semanal",
  monthly: "Mensual",
  semester: "Semestral",
  annual: "Anual",
};

function Page() {
  const [key, setKey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const q = useQuery({
    queryKey: ["assessment-report-local", unlocked],
    enabled: unlocked,
    gcTime: 0,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assessments")
        .select(
          "id,student_id,subject_stable_key,kind,rubric_version,result,scored_at,student_profiles(display_name)",
        )
        .eq("status", "scored")
        .order("scored_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return Promise.all(
        data.map(async (r) => ({ ...r, result: r.result ?? (await localReport(r.id, r.student_id, key)) })),
      );
    },
  });
  const groups = new Map<string, NonNullable<typeof q.data>>();
  for (const a of q.data ?? []) {
    const k = `${a.student_id}|${a.subject_stable_key}`;
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  return (
    <AppShell title="Informes de evaluación" back prototype={false}>
      {!unlocked && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setUnlocked(true);
          }}
        >
          <label>
            Clave local{" "}
            <input
              type="password"
              minLength={12}
              required
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
          <button>Abrir informes</button>
        </form>
      )}
      {unlocked && (
        <button
          onClick={() => {
            setUnlocked(false);
            setKey("");
          }}
        >
          Bloquear / cambiar clave
        </button>
      )}
      {!unlocked ? null : q.isLoading ? (
        <p>Cargando…</p>
      ) : q.error ? (
        <p role="alert">No se pudieron cargar los informes.</p>
      ) : !groups.size ? (
        <p>Todavía no hay evaluaciones puntuadas.</p>
      ) : (
        <div className="space-y-4">
          {[...groups.values()].map((list) => {
            const last = list[list.length - 1]!;
            const r = last.result as unknown as SubjectResult | null;
            return (
              <Card key={last.id}>
                <h2 className="font-semibold">
                  {last.student_profiles?.display_name} · {last.subject_stable_key}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {kinds[last.kind]} · regla {last.rubric_version}
                </p>
                <p className="mt-2 text-lg font-semibold">
                  {r?.grade != null
                    ? `Nota ${r.grade} / 10`
                    : "Evidencia insuficiente: todavía no hay nota concluyente"}
                </p>
                {r && <><p>{r.review ? (r.review.mode === 'repeat' ? 'Dos lecturas del mismo destino de modelo' : 'Dos destinos de modelo configurados distintos') : 'Modalidad de corrección no registrada'}</p><button type="button" onClick={async () => {
                   if(!window.confirm('El PDF contiene notas y no está cifrado. ¿Descargar este informe?')) return;
                   const {reportPdf}=await import('@/lib/evaluation/report-pdf');
                   reportPdf(`${last.student_profiles?.display_name ?? ''} · ${last.subject_stable_key}`,kinds[last.kind] ?? last.kind,(last.scored_at ?? '').slice(0,10),r,list.map(a=>(a.result as unknown as SubjectResult|null)?.grade ?? 'sin nota').join(' / ')).save('informe-nodev52.pdf');
                }}>Descargar PDF de esta materia</button></>}
                <ul className="mt-2 space-y-1 text-sm">
                  {r?.competencies.map((c) => (
                    <li key={c.competency}>
                      {c.competency}: {c.score ?? "sin evidencia suficiente"}
                      {c.consolidated ? " · consolidado" : ""}
                      {c.needsRecovery ? " · repasar" : ""}{" "}
                      <span className="text-xs text-muted-foreground">
                        ({c.evidenceIds.length} evidencias)
                      </span>
                    </li>
                  ))}
                </ul>
                {r?.recovery.length ? (
                  <p className="mt-2 text-sm">Repaso puntual: {r.recovery.join(", ")}</p>
                ) : null}
                <p className="mt-3 text-xs text-muted-foreground">
                  Evolución:{" "}
                  {list
                    .map((a) => (a.result as unknown as SubjectResult | null)?.grade ?? "—")
                    .join(" → ")}
                </p>
              </Card>
            );
          })}
        </div>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        Apoyo educativo extracurricular. No es una calificación oficial ni incluye conversaciones
        privadas.
      </p>
    </AppShell>
  );
}
