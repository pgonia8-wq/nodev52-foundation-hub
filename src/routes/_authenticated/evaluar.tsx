import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { AppShell, Card, protoHead } from '@/components/proto/AppShell';
import { supabase } from '@/integrations/supabase/client';
import { startAssessmentFn, submitAssessmentFn } from '@/lib/evaluation/evaluation.functions';

export const Route = createFileRoute('/_authenticated/evaluar')({
  head: () => protoHead('Evaluación por materia', 'Diagnóstico y evaluaciones periódicas de NODEV52 corregidas por un motor independiente del profesor.'),
  component: Page,
});
type Kind = 'diagnostic' | 'weekly' | 'monthly' | 'semester' | 'annual';
const kinds: [Kind, string][] = [['diagnostic', 'Diagnóstico'], ['weekly', 'Semanal'], ['monthly', 'Mensual'], ['semester', 'Semestral'], ['annual', 'Anual']];
type Q = { competency: string; prompt: string };

function Page() {
  const enr = useQuery({ queryKey: ['eval-enrollments'], queryFn: async () => {
    const { data, error } = await supabase.from('subject_enrollments').select('student_id,subject_stable_key,student_profiles(display_name)');
    if (error) throw error; return data;
  } });
  const [pick, setPick] = useState(''); const [kind, setKind] = useState<Kind>('diagnostic');
  const [a, setA] = useState<{ id: string; questions: Q[] } | null>(null);
  const [answers, setAnswers] = useState<string[]>([]); const [aided, setAided] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState<{ grade: number | null; recovery: string[] } | null>(null);
  async function start() {
    const [studentId, subjectKey] = pick.split('|'); if (!studentId || !subjectKey) return;
    setBusy(true); setErr(''); setDone(null);
    try { const r = await startAssessmentFn({ data: { studentId, subjectKey, kind } }); const qs = (r.instrument as { questions: Q[] }).questions; setA({ id: r.id, questions: qs }); setAnswers(qs.map(() => '')); setAided(qs.map(() => false)); }
    catch (e) { setErr(e instanceof Error ? e.message : 'error'); } finally { setBusy(false); }
  }
  async function submit() {
    if (!a) return; setBusy(true); setErr('');
    try { const r = await submitAssessmentFn({ data: { assessmentId: a.id, answers, aided } }); setDone({ grade: r.result.grade, recovery: r.result.recovery }); setA(null); }
    catch (e) { setErr(e instanceof Error ? e.message : 'error'); } finally { setBusy(false); }
  }
  return <AppShell title="Evaluación" back prototype={false}>
    {!a && <Card>
      <label className="block text-sm">Materia<select className="mt-1 w-full rounded-lg border p-2" value={pick} onChange={(e) => setPick(e.target.value)}>
        <option value="">Elige una materia inscrita</option>
        {enr.data?.map((x) => <option key={x.student_id + x.subject_stable_key} value={`${x.student_id}|${x.subject_stable_key}`}>{x.student_profiles?.display_name} · {x.subject_stable_key}</option>)}
      </select></label>
      <label className="mt-3 block text-sm">Tipo<select className="mt-1 w-full rounded-lg border p-2" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{kinds.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <button disabled={!pick || busy} onClick={start} className="mt-4 w-full rounded-full bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{busy ? 'Preparando preguntas…' : 'Comenzar'}</button>
    </Card>}
    {a && <div className="space-y-3">{a.questions.map((q, i) => <Card key={i}>
      <p className="text-sm font-medium">{i + 1}. {q.prompt}</p>
      <textarea aria-label={`Respuesta ${i + 1}`} className="mt-2 w-full rounded-lg border p-2 text-sm" rows={3} value={answers[i]} onChange={(e) => setAnswers(answers.map((v, j) => j === i ? e.target.value : v))} />
      <label className="mt-1 flex items-center gap-2 text-xs"><input type="checkbox" checked={aided[i]} onChange={(e) => setAided(aided.map((v, j) => j === i ? e.target.checked : v))} />Usé ayuda</label>
    </Card>)}
      <button disabled={busy} onClick={submit} className="w-full rounded-full bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{busy ? 'Corrigiendo…' : 'Entregar'}</button></div>}
    {done && <Card><p className="font-semibold">{done.grade != null ? `Nota ${done.grade} / 10` : 'Evaluación guardada. Aún no hay evidencia suficiente para una nota concluyente.'}</p>
      {done.recovery.length ? <p className="mt-2 text-sm">Repaso puntual: {done.recovery.join(', ')}</p> : null}
      <Link to="/informes" className="mt-3 inline-block text-sm underline">Ver informes</Link></Card>}
    {err && <p role="alert" className="mt-3 text-sm text-destructive">No se pudo completar ({err}).</p>}
  </AppShell>;
}
