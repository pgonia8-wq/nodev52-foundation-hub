import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { AppShell, Card, protoHead } from '@/components/proto/AppShell';
import { supabase } from '@/integrations/supabase/client';
import type { SubjectResult } from '../../../backend/evaluation/scoring';

export const Route = createFileRoute('/_authenticated/informes')({
  head: () => protoHead('Informes de evaluación', 'Notas por competencia y materia de NODEV52, con evidencia y evolución, sin conversaciones privadas.'),
  component: Page,
});
const kinds: Record<string, string> = { diagnostic: 'Diagnóstico', weekly: 'Semanal', monthly: 'Mensual', semester: 'Semestral', annual: 'Anual' };

function Page() {
  const q = useQuery({ queryKey: ['assessments'], queryFn: async () => {
    const { data, error } = await supabase.from('assessments').select('id,student_id,subject_stable_key,kind,rubric_version,result,scored_at,student_profiles(display_name)').eq('status', 'scored').order('scored_at', { ascending: true }).limit(500);
    if (error) throw error; return data;
  } });
  const groups = new Map<string, NonNullable<typeof q.data>>();
  for (const a of q.data ?? []) { const k = `${a.student_id}|${a.subject_stable_key}`; groups.set(k, [...(groups.get(k) ?? []), a]); }
  return <AppShell title="Informes de evaluación" back prototype={false}>
    <button onClick={() => window.print()} className="mb-4 rounded-full border px-4 py-2 text-sm print:hidden">Descargar PDF</button>
    {q.isLoading ? <p>Cargando…</p> : q.error ? <p role="alert">No se pudieron cargar los informes.</p> : !groups.size ? <p>Todavía no hay evaluaciones puntuadas.</p> :
      <div className="space-y-4">{[...groups.values()].map((list) => { const last = list[list.length - 1]!; const r = last.result as unknown as SubjectResult | null; return <Card key={last.id}>
        <h2 className="font-semibold">{last.student_profiles?.display_name} · {last.subject_stable_key}</h2>
        <p className="text-xs text-muted-foreground">{kinds[last.kind]} · regla {last.rubric_version}</p>
        <p className="mt-2 text-lg font-semibold">{r?.grade != null ? `Nota ${r.grade} / 10` : 'Evidencia insuficiente: todavía no hay nota concluyente'}</p>
        <ul className="mt-2 space-y-1 text-sm">{r?.competencies.map((c) => <li key={c.competency}>{c.competency}: {c.score ?? 'sin evidencia suficiente'}{c.consolidated ? ' · consolidado' : ''}{c.needsRecovery ? ' · repasar' : ''} <span className="text-xs text-muted-foreground">({c.evidenceIds.length} evidencias)</span></li>)}</ul>
        {r?.recovery.length ? <p className="mt-2 text-sm">Repaso puntual: {r.recovery.join(', ')}</p> : null}
        <p className="mt-3 text-xs text-muted-foreground">Evolución: {list.map((a) => (a.result as unknown as SubjectResult | null)?.grade ?? '—').join(' → ')}</p>
      </Card>; })}</div>}
    <p className="mt-4 text-xs text-muted-foreground">Apoyo educativo extracurricular. No es una calificación oficial ni incluye conversaciones privadas.</p>
  </AppShell>;
}
