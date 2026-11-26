import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { AppShell, Card, protoHead } from '@/components/proto/AppShell';
import { supabase } from '@/integrations/supabase/client';
export const Route = createFileRoute('/_authenticated/avisos')({ head: () => protoHead('Avisos e informes del día', 'Informes diarios y alertas preventivas privadas de NODEV52, sin conversaciones.'), component: Page });
function Page() {
  const query = useQuery({ queryKey: ['student-notices'], queryFn: async () => {
    const { data, error } = await supabase.from('student_notices').select('*,student_workday_reports(work_date,session_count,subjects,closed_at)').order('created_at', { ascending: false }).limit(100);
    if (error) throw error; return data;
  } });
  return <AppShell title="Avisos del día" back prototype={false}>
    <a href="/informes" className="mb-3 mr-4 inline-block text-sm underline">Ver informes de evaluación</a><a href="/evaluar" className="mb-3 inline-block text-sm underline">Hacer una evaluación</a>
    {query.isLoading ? <p>Cargando…</p> : query.error ? <p role="alert">No se pudieron cargar los avisos.</p> : !query.data?.length ? <p>No hay avisos.</p> : <div className="space-y-3">{query.data.map((notice) => <Card key={notice.id}>
      <h2 className="font-semibold">{notice.kind === 'emergency' ? 'Alerta preventiva inmediata' : 'Informe del día'}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{new Date(notice.created_at).toLocaleString('es')}</p>
      {notice.kind === 'emergency' ? <p className="mt-3 text-sm">Se detectó un posible peligro. No es un hecho confirmado ni un diagnóstico. Comprueba la seguridad del estudiante ahora; si existe peligro inmediato, contacta al servicio local de emergencias.</p> : <p className="mt-3 text-sm">{notice.student_workday_reports?.work_date} · {notice.student_workday_reports?.session_count ?? 0} sesiones con actividad registrada. No constituye una evaluación ni incluye notas.</p>}
      <p className="mt-3 text-xs text-muted-foreground">{notice.email_status === 'sent' ? 'Correo enviado' : 'Correo no enviado: configuración o entrega pendiente.'}</p>
    </Card>)}</div>}
  </AppShell>;
}