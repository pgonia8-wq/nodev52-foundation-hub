import { AdultControl } from "@/components/identity/AdultControl";
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link, useNavigate } from '@tanstack/react-router';
import { Activity, BookOpen, Check, ChevronLeft, ChevronRight, ClipboardCheck, Cpu, CreditCard, Download, FileCheck, Gauge, LogOut, RefreshCw, Search, Server, ShieldCheck, UserCog, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { adminAction, adminIdentity, adminRead, adminProviderStatus, adminTestProvider, type AdminAction } from '@/lib/admin/admin.functions';
import { canAdmin, adminCapabilities, type AdminCapability } from '../../../backend/admin/permissions';
import type { AdminIdentity, AdminSection } from '../../../contracts/v1/admin';
import { TeachersEditor } from './TeachersEditor';
import { ProvidersManager } from './ProvidersManager';
import { PaymentsManager } from './PaymentsManager';
import { GraduationCap } from 'lucide-react';
import { useWebMCP } from 'use-webmcp-tool';
import { runWebMCPTool } from '@/lib/webmcp-telemetry';

const areas = [
  { key: 'control', title: 'Centro de control', icon: Gauge, cap: 'control', sections: ['control', 'requests'] },
  { key: 'users', title: 'Cuentas y tutores', icon: Users, cap: 'users', sections: ['users', 'students', 'guardians', 'consents'] },
  { key: 'academia', title: 'Academia', icon: BookOpen, cap: 'academia', sections: ['curriculum'] },
  { key: 'subscriptions', title: 'Suscripciones y pagos', icon: CreditCard, cap: 'subscriptions', sections: ['subscriptions'] },
  { key: 'evaluations', title: 'Evaluaciones', icon: ClipboardCheck, cap: 'evaluations', sections: ['evaluations', 'evidence', 'reports', 'requests'] },
  { key: 'teachers', title: 'Profesores IA', icon: GraduationCap, cap: 'providers', sections: ['providers'] },
  { key: 'providers', title: 'Proveedores IA', icon: Cpu, cap: 'providers', sections: ['providers'] },
  { key: 'safety', title: 'Seguridad', icon: ShieldCheck, cap: 'safety', sections: ['safety'] },
  { key: 'infrastructure', title: 'Infraestructura', icon: Server, cap: 'infrastructure', sections: ['devices', 'checkpoints'] },
  { key: 'audit', title: 'Auditoría', icon: FileCheck, cap: 'audit', sections: ['audit', 'requests'] },
  { key: 'staff', title: 'Equipo y permisos', icon: UserCog, cap: 'staff', sections: ['staff', 'requests'] },
] satisfies { key: string; title: string; icon: typeof Gauge; cap: AdminCapability; sections: AdminSection[] }[];
const sectionLabels: Record<AdminSection, string> = { control: 'Resumen', users: 'Cuentas', students: 'Estudiantes', guardians: 'Tutores', consents: 'Aceptaciones legales', subscriptions: 'Contratos', curriculum: 'Paquetes curriculares', evaluations: 'Evaluaciones', evidence: 'Evidencias', reports: 'Informes diarios', safety: 'Señales', devices: 'Dispositivos', checkpoints: 'Checkpoints', requests: 'Solicitudes', audit: 'Registro de acciones', staff: 'Miembros del equipo', providers: 'Configuración IA' };
const fieldLabels: Record<string, string> = { id: 'Identificador', display_name: 'Nombre', country: 'País', locale: 'Idioma', account_type: 'Cuenta', onboarded: 'Registro completo', created_at: 'Fecha', level: 'Nivel', declared_grade: 'Año declarado', is_minor: 'Menor', student: 'Estudiante', guardian: 'Tutor', guardian_id: 'Cuenta de tutor', consent_version: 'Versión aceptada', consent_at: 'Aceptación', valid_until: 'Válido hasta', revoked_at: 'Revocación', user_id: 'Cuenta', student_id: 'Estudiante', purpose: 'Finalidad', accepted: 'Aceptado', kind: 'Tipo', version: 'Versión', subject_stable_key: 'Materia', currency: 'Moneda', accepted_amount_minor: 'Importe aceptado (unidad menor)', status: 'Estado', provider: 'Proveedor', period_start: 'Inicio', period_end: 'Final', accepted_at: 'Aceptación', code: 'Código', scope: 'Ámbito', rubric_version: 'Rúbrica', mandatory: 'Obligatoria', grader_agreement: 'Acuerdo de correctores', scored_at: 'Corrección', assessment_id: 'Evaluación', competency: 'Competencia', score: 'Puntuación', aided: 'Con ayuda', aid_source: 'Origen de ayuda', novel: 'Problema nuevo', delayed_days: 'Días diferidos', modality: 'Modalidad', work_date: 'Día de trabajo', timezone: 'Zona horaria', session_count: 'Sesiones', subjects: 'Materias', closed_at: 'Cierre', stage: 'Etapa', priority: 'Prioridad', policy_version: 'Política', ai_analysis: 'Análisis preventivo IA', device_id: 'Dispositivo', label: 'Nombre', seq: 'Secuencia', payload_hash: 'Hash cifrado', resource: 'Recurso', reason: 'Justificación', requested_by: 'Solicitante', decided_by: 'Responsable', decision_note: 'Decisión', actor_id: 'Responsable', action: 'Acción', role: 'Rol', enabled: 'Activo', permissions: 'Permisos', updated_at: 'Actualizado', teacher_model: 'Modelo docente' };
const valueLabels: Record<string, string> = { owner: 'Propietario', employee: 'Empleado', guardian: 'Tutor', adult: 'Adulto', diagnostic: 'Diagnóstico', weekly: 'Semanal', monthly: 'Mensual', semester: 'Semestral', annual: 'Anual', scored: 'Corregida', open: 'Abierta', pending: 'Pendiente', approved: 'Aprobada', rejected: 'Rechazada', fulfilled: 'Entregada', sospecha: 'Sospecha', senal: 'Señal', escalado: 'Escalado', confirmado: 'Confirmado', descartado: 'Descartado', published: 'Publicada', draft: 'Borrador', evaluation_review: 'Revisión de evaluación', export: 'Exportación' };
const metricLabels: Record<string, string> = { accounts: 'Cuentas registradas', students: 'Estudiantes', publishedSubjects: 'Materias publicadas', activeSubscriptions: 'Suscripciones activas', openSignals: 'Señales abiertas', pendingReviews: 'Revisiones pendientes', requestErrors24h: 'Errores IA · últimas 24 h' };
const permissionLabels: Record<AdminCapability, string> = { control: 'Centro de control', users: 'Cuentas y tutores', academia: 'Academia', subscriptions: 'Suscripciones y tarifas', evaluations: 'Evaluaciones', safety: 'Seguridad', infrastructure: 'Infraestructura', audit: 'Auditoría', export: 'Solicitar exportaciones', providers: 'Modelos IA (delegación explícita)', staff: 'Administrar equipo' };
function renderValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.map(renderValue).join(', ') || '—';
  if (typeof value === 'object') return JSON.stringify(value);
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return new Date(text).toLocaleString('es');
  return valueLabels[text] ?? text;
}
type Operation = { type: 'revokeStaff' | 'revokeDevice' | 'reviewSignal' | 'review' | 'decide' | 'export'; id: string; approved?: boolean; stage?: 'senal' | 'escalado' | 'confirmado' | 'descartado' };
const emptyToolSchema = { type: 'object', properties: {}, additionalProperties: false };
const areaToolSchema = { type: 'object', properties: { area: { type: 'string', description: 'Clave del área autorizada indicada por read_admin_view.' } }, required: ['area'], additionalProperties: false };
const readToolAnnotations = { readOnlyHint: true };

export function AdminWorkspace({ initialIdentity }: { initialIdentity: AdminIdentity }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const read = useServerFn(adminRead);
  const action = useServerFn(adminAction);
  const identityFn = useServerFn(adminIdentity);
  const identityQ = useQuery({ queryKey: ['admin-identity'], queryFn: () => identityFn(), initialData: initialIdentity, refetchInterval: 15000, refetchOnWindowFocus: 'always', retry: false });
  const identity = identityQ.data;
  const authorized = identity.enabled && identity.aal === 'aal2' && identity.role !== 'none';
  const permitted = (cap: AdminCapability) => canAdmin(identity.role, identity.enabled, identity.aal, identity.permissions, cap);
  const available = areas.filter(a => permitted(a.cap));
  const [areaKey, setAreaKey] = useState(available[0]?.key ?? 'control');
  const area = available.find(a => a.key === areaKey) ?? available[0];
  const [section, setSection] = useState<AdminSection>(area?.sections[0] ?? 'control');
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [operation, setOperation] = useState<Operation | null>(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ['admin-data', section, offset, filter], queryFn: () => read({ data: { section, offset, search: filter } }), enabled: authorized && Boolean(area), retry: false, refetchOnWindowFocus: true });
  useEffect(() => { if (identityQ.error || !authorized) { void qc.cancelQueries({ queryKey: ['admin-data'] }); qc.removeQueries({ queryKey: ['admin-data'] }); void navigate({ to: '/panel', replace: true }); } }, [identityQ.error, authorized, qc, navigate]);
  async function perform(input: AdminAction) {
    setBusy(true); setMessage('');
    try {
      const result = await action({ data: input });
      if (input.action === 'export') {
        const blob = new Blob([JSON.stringify(result.result, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'NODEV52-auditoria-minimizada.json'; a.click(); URL.revokeObjectURL(url);
      }
      setMessage(input.action === 'request' ? 'Solicitud registrada para aprobación.' : 'Operación registrada en la auditoría.');
      setOperation(null); setReason(''); await qc.invalidateQueries({ queryKey: ['admin-data'] });
    } catch (e) { setMessage(e instanceof Error ? e.message : 'No se pudo completar.'); }
    finally { setBusy(false); }
  }
  async function confirmOperation() {
    if (!operation) return;
    switch (operation.type) {
      case 'revokeStaff': return perform({ action: 'revokeStaff', id: operation.id, reason });
      case 'revokeDevice': return perform({ action: 'revokeDevice', id: operation.id, reason });
      case 'reviewSignal': if (operation.stage) return perform({ action: 'reviewSignal', id: operation.id, stage: operation.stage, reason }); return;
      case 'review': return perform({ action: 'request', kind: 'evaluation_review', resource: operation.id, reason });
      case 'decide': return perform({ action: 'decide', id: operation.id, approved: operation.approved ?? false, reason });
      case 'export': return perform({ action: 'request', kind: 'export', resource: 'audit', reason });
    }
  }
  async function logout() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); await navigate({ to: '/panel', replace: true });
  }
  function pick(nextArea: typeof areas[number]) { setAreaKey(nextArea.key); setSection(nextArea.sections[0] ?? 'control'); setOffset(0); setSearch(''); setFilter(''); setMessage(''); }
  useWebMCP({
    name: 'read_admin_view', description: 'Consulta el área abierta, métricas visibles y áreas autorizadas sin revelar registros personales.',
    inputSchema: emptyToolSchema, annotations: readToolAnnotations, enabled: authorized,
    execute: () => runWebMCPTool('read_admin_view', () => {
      if (!authorized || identityQ.error) throw new Error('El acceso administrativo ya no está disponible.');
      const navigation = available.map(a => `${a.key}: ${a.title}`).join('; ');
      if (q.isPending) return `Cargando datos. Áreas autorizadas: ${navigation}`;
      if (q.error) throw new Error('No se pudieron cargar los datos del área.');
      const metrics = section === 'control' ? Object.entries(q.data?.metrics ?? {}).map(([key, value]) => `${metricLabels[key] ?? key}: ${value}`).join('; ') : `${q.data?.rows?.length ?? 0} registros visibles de ${q.data?.total ?? 0}.`;
      return `Área: ${area?.title ?? 'Sin área'}. Sección: ${sectionLabels[section]}. ${metrics} Áreas autorizadas: ${navigation}`;
    }),
  });
  useWebMCP<{ area: string }>({
    name: 'open_admin_area', description: 'Abre un área autorizada del panel, sin modificar datos ni ejecutar operaciones administrativas.',
    inputSchema: areaToolSchema, enabled: authorized,
    execute: ({ area: key }) => runWebMCPTool('open_admin_area', () => {
      if (!authorized || identityQ.error) throw new Error('El acceso administrativo ya no está disponible.');
      if (typeof key !== 'string') throw new Error('El área debe ser una clave de texto.');
      const target = available.find(a => a.key === key);
      if (!target) throw new Error('El área no existe o no tienes permiso para abrirla.');
      pick(target);
      return `Área abierta: ${target.title}.`;
    }),
  });
  const rows = q.data?.rows ?? [];
  const columns = rows[0] ? Object.keys(rows[0]) : [];
  const total = q.data?.total ?? 0;
  const open = (op: Operation) => { setReason(''); setMessage(''); setOperation(op); };
  if (!authorized) return null;
  return <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
    <aside className="border-b bg-sidebar px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
      <div className="mb-5 flex items-center gap-3 px-2"><div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Activity className="h-5 w-5" /></div><div><p className="font-display text-lg font-bold">NODEV52</p><p className="text-xs text-muted-foreground">Administración privada</p></div></div>
      <nav aria-label="Áreas administrativas" className="flex gap-1 overflow-x-auto lg:flex-col">{available.map(a => <Button key={a.key} variant={area?.key === a.key ? 'secondary' : 'ghost'} onClick={() => pick(a)} className="justify-start gap-3 whitespace-nowrap lg:w-full"><a.icon className="h-4 w-4 shrink-0" />{a.title}</Button>)}</nav>
      <div className="mt-6 border-t px-2 pt-4"><p className="flex items-center gap-2 text-xs text-success"><ShieldCheck className="h-4 w-4" />MFA · {renderValue(identity.role)}</p><Button variant="ghost" className="mt-2 w-full justify-start" onClick={() => void logout()}><LogOut className="h-4 w-4" />Cerrar sesión</Button></div>
    </aside>
    <main className="min-w-0 px-4 py-6 sm:px-7 lg:px-9">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-5"><div><p className="mb-1 text-xs text-muted-foreground">NODEV52 / Control privado</p><h1 className="text-2xl font-semibold">{area?.title ?? 'Sin permisos asignados'}</h1></div><Button variant="outline" size="icon" title="Actualizar datos" aria-label="Actualizar datos" onClick={() => void qc.invalidateQueries({ queryKey: ['admin-data'] })}><RefreshCw className={`h-4 w-4 ${q.isFetching ? 'animate-spin' : ''}`} /></Button></header>
      {!area ? <p className="py-8 text-sm text-muted-foreground">Tu cuenta está designada, pero aún no tiene permisos por área.</p> : area.key === 'teachers' ? <TeachersEditor onSave={perform} busy={busy} /> : <>
        <div className="mt-5 flex flex-wrap items-center gap-2">{area.sections.filter(s => s !== 'requests' || permitted('staff') || permitted('evaluations') || permitted('export')).map(s => <Button key={s} variant={section === s ? 'default' : 'outline'} size="sm" onClick={() => { setSection(s); setOffset(0); setSearch(''); setFilter(''); }}>{sectionLabels[s]}</Button>)}</div>
        {area.key === 'academia' && <div className="mt-5 flex flex-wrap gap-2"><Button asChild><Link to="/academia"><BookOpen className="h-4 w-4" />Materias, fuentes y versiones</Link></Button><Button asChild variant="outline"><Link to="/alcance-materias">Alcance formativo</Link></Button></div>}
        {area.key === 'subscriptions' && <div className="mt-5 flex flex-wrap items-center gap-3"><Button asChild variant="outline"><Link to="/tarifas"><CreditCard className="h-4 w-4" />Gestionar tarifas</Link></Button></div>}
        {area.key === 'users' && permitted('staff') && <AdultControl mode="offer" />}
        {area.key === 'subscriptions' && <PaymentsManager />}
        {area.key === 'safety' && <p className="mt-5 text-sm text-muted-foreground">Guardia NODEV52 · 24 h · soporte@tramanetwork.lat · envío de correo pendiente</p>}
        {area.key === 'providers' && <><ProvidersManager onSave={perform} /><details className="mt-4"><summary className="cursor-pointer text-sm text-muted-foreground">Pausa general del servicio y configuración anterior</summary><ProviderEditor onSave={perform} busy={busy} /></details></>}
        {area.key === 'staff' && section === 'staff' && <StaffEditor onSave={perform} busy={busy} />}
        {section === 'audit' && permitted('export') && <Button className="mt-5" variant="outline" disabled={busy} onClick={() => open({ type: 'export', id: 'audit' })}><Download className="h-4 w-4" />Solicitar exportación</Button>}
        {section === 'requests' && <p className="mt-4 text-sm text-muted-foreground">Las revisiones conservan el resultado original; una aprobación no cambia la nota.</p>}
        {['users', 'students', 'evaluations', 'evidence'].includes(section) && <form className="mt-5 flex max-w-xl gap-2" onSubmit={e => { e.preventDefault(); setFilter(search); setOffset(0); }}><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" aria-label="Buscar registros" placeholder={section === 'evidence' ? 'Identificador de evaluación' : 'Nombre, identificador o materia'} value={search} onChange={e => setSearch(e.target.value)} maxLength={120} /></div><Button type="submit" size="icon" aria-label="Buscar"><Search className="h-4 w-4" /></Button></form>}
        {message && <p role="status" className="mt-4 border-l-2 border-primary py-2 pl-3 text-sm">{message}</p>}
        {q.isPending ? <p className="py-8" role="status">Cargando datos…</p> : q.error ? <div className="py-8"><p role="alert" className="text-sm text-destructive">{q.error instanceof Error ? q.error.message : 'No se pudo cargar.'}</p><Button className="mt-3" variant="outline" onClick={() => void q.refetch()}>Reintentar</Button></div> : section === 'control' ? <>
          <section aria-label="Métricas" className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">{Object.entries(q.data?.metrics ?? {}).map(([key, value]) => <div key={key} className="rounded-2xl border bg-card p-5 shadow-soft"><p className={`font-mono text-3xl font-semibold ${key === 'openSignals' && value > 0 ? 'text-destructive' : key === 'publishedSubjects' ? 'text-success' : 'text-foreground'}`}>{value.toLocaleString('es')}</p><p className="mt-2 text-sm text-muted-foreground">{metricLabels[key] ?? key}</p></div>)}</section>
          <section className="mt-8 border-y py-5"><h2 className="text-base font-semibold">Estado operativo</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-sm text-muted-foreground">Expedientes y conversaciones</dt><dd className="mt-1 text-sm font-medium">Cifrados en el dispositivo · fuera del panel</dd></div><div><dt className="text-sm text-muted-foreground">Sincronización</dt><dd className="mt-1 text-sm font-medium">Checkpoints de integridad · sin contenido</dd></div><div><dt className="text-sm text-muted-foreground">Correo y cobros</dt><dd className="mt-1 text-sm font-medium text-warning">Configuración externa pendiente</dd></div><div><dt className="text-sm text-muted-foreground">Ambientes aislados</dt><dd className="mt-1 text-sm font-medium text-warning">Pendiente de fase 00</dd></div></dl></section>
        </> : rows.length === 0 ? <div className="border-b py-10"><p className="font-medium">Sin registros</p><p className="mt-1 text-sm text-muted-foreground">{filter ? 'No hay coincidencias para esta búsqueda.' : 'No hay datos registrados en esta sección.'}</p></div> : <div className="mt-5 max-w-full overflow-x-auto border-y"><table className="w-full text-left text-sm"><thead className="bg-muted"><tr>{columns.map(c => <th key={c} className="whitespace-nowrap px-3 py-3 text-xs font-medium text-muted-foreground">{fieldLabels[c] ?? c}</th>)}{['staff', 'devices', 'safety', 'evaluations', 'requests'].includes(section) && <th className="px-3 py-3 text-xs">Acciones</th>}</tr></thead><tbody className="divide-y">{rows.map((row, index) => { const id = typeof row['id'] === 'string' ? row['id'] : ''; return <tr key={id || index} className="bg-card hover:bg-muted/50">{columns.map(c => <td key={c} className={`max-w-72 px-3 py-3 align-top ${c === 'id' || c.endsWith('_id') || c === 'payload_hash' ? 'min-w-36 break-all font-mono text-xs text-muted-foreground' : 'min-w-28 break-words'}`}>{renderValue(row[c])}</td>)}{['staff', 'devices', 'safety', 'evaluations', 'requests'].includes(section) && <td className="px-3 py-3 align-top"><div className="flex min-w-32 flex-wrap gap-2">
          {section === 'staff' && row['role'] === 'employee' && row['enabled'] === true && <Button size="sm" variant="outline" disabled={busy} onClick={() => open({ type: 'revokeStaff', id })}>Revocar</Button>}
          {section === 'devices' && !row['revoked_at'] && <Button size="sm" variant="outline" disabled={busy} onClick={() => open({ type: 'revokeDevice', id })}>Revocar</Button>}
          {section === 'evaluations' && <><Button size="sm" variant="outline" onClick={() => { setSection('evidence'); setSearch(id); setFilter(id); setOffset(0); }}>Evidencias</Button>{row['status'] === 'scored' && <Button size="sm" variant="outline" onClick={() => open({ type: 'review', id })}>Solicitar revisión</Button>}</>}
          {section === 'safety' && !['confirmado', 'descartado'].includes(String(row['stage'])) && (['senal', 'escalado', 'confirmado', 'descartado'] as const).map(stage => <Button key={stage} size="sm" variant="outline" disabled={busy} onClick={() => open({ type: 'reviewSignal', id, stage })}>{valueLabels[stage]}</Button>)}
          {section === 'requests' && row['status'] === 'pending' && permitted('staff') && <><Button size="icon" variant="outline" aria-label="Aprobar solicitud" title="Aprobar solicitud" onClick={() => open({ type: 'decide', id, approved: true })}><Check className="h-4 w-4" /></Button><Button size="icon" variant="outline" aria-label="Rechazar solicitud" title="Rechazar solicitud" onClick={() => open({ type: 'decide', id, approved: false })}><X className="h-4 w-4" /></Button></>}
          {section === 'requests' && row['kind'] === 'export' && row['status'] === 'approved' && permitted('export') && permitted('audit') && <Button size="icon" variant="outline" aria-label="Descargar exportación aprobada" title="Descargar exportación aprobada" onClick={() => void perform({ action: 'export', id })}><Download className="h-4 w-4" /></Button>}
        </div></td>}</tr>; })}</tbody></table></div>}
        {section !== 'control' && <div className="mt-4 flex items-center justify-between gap-2 text-xs text-muted-foreground"><p>{total === 0 ? '0 registros' : `${offset + 1}–${Math.min(offset + 50, total)} de ${total}`}</p><div className="flex gap-2"><Button variant="outline" size="icon" disabled={offset === 0 || q.isFetching} onClick={() => setOffset(Math.max(0, offset - 50))} aria-label="Página anterior"><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" disabled={offset + 50 >= total || q.isFetching} onClick={() => setOffset(offset + 50)} aria-label="Página siguiente"><ChevronRight className="h-4 w-4" /></Button></div></div>}
      </>}
      <Dialog open={operation !== null} onOpenChange={open => { if (!open) setOperation(null); }}><DialogContent><DialogHeader><DialogTitle>Confirmar operación administrativa</DialogTitle><DialogDescription>La justificación y el responsable quedarán registrados.</DialogDescription></DialogHeader><form onSubmit={e => { e.preventDefault(); void confirmOperation(); }} className="space-y-4"><label className="block text-sm font-medium">Justificación<Textarea className="mt-2" aria-label="Justificación" required minLength={5} maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} /></label><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOperation(null)}>Cancelar</Button><Button disabled={busy || reason.trim().length < 5}>Confirmar</Button></div></form></DialogContent></Dialog>
    </main>
  </div>;
}

function StaffEditor({ onSave, busy }: { onSave: (input: AdminAction) => Promise<void>; busy: boolean }) {
  const [email, setEmail] = useState(''); const [permissions, setPermissions] = useState<AdminCapability[]>([]); const [reason, setReason] = useState('');
  return <form className="mt-5 border-y py-5" onSubmit={e => { e.preventDefault(); void onSave({ action: 'staff', email, permissions, enabled: true, reason }); }}><h2 className="text-base font-semibold">Designar empleado o actualizar permisos</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm">Correo de una cuenta existente<Input className="mt-2" required type="email" value={email} onChange={e => setEmail(e.target.value)} /></label><label className="text-sm">Justificación<Input className="mt-2" required minLength={5} maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} /></label></div><div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{adminCapabilities.filter(p => p !== 'staff').map(p => <label key={p} className="flex items-center gap-2 text-sm"><Checkbox checked={permissions.includes(p)} onCheckedChange={value => setPermissions(value === true ? [...permissions.filter(x => x !== p), p] : permissions.filter(x => x !== p))} />{permissionLabels[p]}</label>)}</div><Button disabled={busy || reason.trim().length < 5}><UserCog className="h-4 w-4" />Guardar permisos</Button></form>;
}

function ProviderEditor({ onSave, busy }: { onSave: (input: AdminAction) => Promise<void>; busy: boolean }) {
  const status = useServerFn(adminProviderStatus); const test = useServerFn(adminTestProvider); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin-provider-status'], queryFn: () => status(), retry: false });
  const [kind, setKind] = useState<'lovable' | 'openai' | 'openai_compatible'>('lovable');
  const [model, setModel] = useState('openai/gpt-6.1-sol'); const [baseUrl, setBaseUrl] = useState(''); const [deployment, setDeployment] = useState(''); const [apiVersion, setApiVersion] = useState('');
  const [enabled, setEnabled] = useState(true); const [reason, setReason] = useState(''); const [testing, setTesting] = useState(false); const [result, setResult] = useState('');
  useEffect(() => { if (q.data) { setKind(q.data.kind); setModel(q.data.model); setBaseUrl(q.data.baseUrl ?? ''); setDeployment(q.data.deployment ?? ''); setApiVersion(q.data.apiVersion ?? ''); setEnabled(q.data.enabled); } }, [q.data]);
  const secretName = { lovable: 'LOVABLE_API_KEY', openai: 'OPENAI_API_KEY', openai_compatible: 'OPENAI_COMPATIBLE_API_KEY' }[kind];
  const hasKey = q.data?.keys?.[kind];
  async function runTest() { setTesting(true); setResult(''); try { const r = await test(); setResult(r.ok ? 'Conexión verificada.' : `La conexión no respondió correctamente (${r.detail}). Guarda primero la configuración y revisa URL, deployment, versión y clave.`); } catch (e) { setResult(e instanceof Error ? e.message : 'No se pudo verificar.'); } finally { setTesting(false); } }
  function pickKind(k: typeof kind) { setKind(k); if (k === 'lovable') setModel('openai/gpt-6.1-sol'); else if (model.startsWith('openai/')) setModel('gpt-4o'); }
  return <section className="mt-5 border-y py-5"><h2 className="font-semibold">Proveedor de IA de profesores y evaluaciones</h2>
    <p className="mt-2 text-sm text-muted-foreground">Clave de API ({secretName}): {q.isPending ? 'comprobando…' : q.error ? 'no se pudo comprobar' : hasKey ? 'guardada y protegida en el servidor' : 'falta cargarla en el servidor'}. La clave nunca se escribe en esta pantalla ni en la base de datos.</p>
    <form className="mt-4 space-y-4" onSubmit={e => { e.preventDefault(); void onSave({ action: 'provider', kind, model, baseUrl, deployment, apiVersion, enabled, reason }).then(() => qc.invalidateQueries({ queryKey: ['admin-provider-status'] })); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">Tipo de proveedor<select className="mt-2 h-10 w-full rounded-xl border bg-card px-3" value={kind} onChange={e => pickKind(e.target.value as typeof kind)}><option value="lovable">Lovable AI (incluida)</option><option value="openai">OpenAI</option><option value="openai_compatible">Compatible con OpenAI (Azure u otro)</option></select></label>
        {kind === 'lovable' ? <label className="text-sm">Modelo docente<select className="mt-2 h-10 w-full rounded-xl border bg-card px-3" value={model} onChange={e => setModel(e.target.value)}><option value="openai/gpt-6.1-sol">openai/gpt-6.1-sol</option><option value="openai/gpt-6-astra">openai/gpt-6-astra</option></select></label>
          : <label className="text-sm">Modelo<Input className="mt-2" required maxLength={120} value={model} onChange={e => setModel(e.target.value)} placeholder="gpt-4o" /></label>}
        {kind === 'openai_compatible' && <><label className="text-sm sm:col-span-2">URL base<Input className="mt-2" required type="url" pattern="https://.*" maxLength={500} value={baseUrl} onChange={e => setBaseUrl(e.target.value)} placeholder="https://mi-recurso.openai.azure.com" /></label>
          <label className="text-sm">Deployment (opcional)<Input className="mt-2" maxLength={120} value={deployment} onChange={e => setDeployment(e.target.value)} placeholder="gpt4o-produccion" /></label>
          <label className="text-sm">Versión de API (opcional)<Input className="mt-2" maxLength={40} value={apiVersion} onChange={e => setApiVersion(e.target.value)} placeholder="2024-10-21" /></label></>}
        <label className="text-sm sm:col-span-2">Justificación<Input className="mt-2" required minLength={5} maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} /></label>
      </div>
      {kind === 'openai_compatible' && <p className="text-xs text-muted-foreground">Con deployment se usa el formato Azure (URL base/openai/deployments/deployment?api-version=versión). Sin deployment se llama URL base/chat/completions.</p>}
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={enabled} onCheckedChange={value => setEnabled(value === true)} />Servicio docente activo</label>
      <div className="flex flex-wrap gap-2"><Button disabled={busy || reason.trim().length < 5}>Guardar configuración</Button><Button type="button" variant="outline" disabled={testing || busy} onClick={() => void runTest()}><Cpu className="h-4 w-4" />{testing ? 'Comprobando…' : 'Probar conexión'}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => void onSave({ action: 'resumeProvider' })}>Reanudar proveedor</Button></div>
    </form>{result && <p className="mt-3 text-sm" role="status">{result}</p>}</section>;
}
