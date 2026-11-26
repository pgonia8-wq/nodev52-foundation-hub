import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { FileText, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { adminTeachers, adminTeacherContract, adminProviders, type AdminAction } from '@/lib/admin/admin.functions';

const countries = { '': 'Todos los países', AR: 'Argentina', BR: 'Brasil', CL: 'Chile', CO: 'Colombia', MX: 'México', SV: 'El Salvador' } as const;
const levels = { '': 'Todos los niveles', primaria: 'Primaria', secundaria: 'Secundaria', universidad: 'Universidad' } as const;
const sel = 'mt-1 h-10 w-full rounded-xl border bg-card px-3 text-sm';
type Agent = { id: string; name: string; persona: string; instructions: string; model: string | null; enabled: boolean; provider_id?: string | null };
type Prov = { id: string; name: string; model: string; enabled: boolean };

export function TeachersEditor({ onSave, busy }: { onSave: (input: AdminAction) => Promise<void>; busy: boolean }) {
  const qc = useQueryClient();
  const load = useServerFn(adminTeachers); const contractFn = useServerFn(adminTeacherContract);
  const q = useQuery({ queryKey: ['admin-teachers'], queryFn: () => load(), retry: false });
  const listProviders = useServerFn(adminProviders);
  const pq = useQuery({ queryKey: ['admin-providers'], queryFn: () => listProviders(), retry: false });
  const providers: Prov[] = pq.data?.providers ?? [];
  const provName = new Map(providers.map(p => [p.id, p.name]));
  const [edit, setEdit] = useState<Agent | null>(null);
  const [assignFor, setAssignFor] = useState<Agent | null>(null);
  const [contract, setContract] = useState<{ name: string; items: { version: number; status: string; fields: string }[] } | null>(null);
  const [subjectSearch, setSubjectSearch] = useState('');
  const subjects = q.data?.subjects ?? [];
  const subjectName = useMemo(() => new Map(subjects.map(s => [s.stable_key, s.name])), [subjects]);
  const save = async (input: AdminAction) => { await onSave(input); await qc.invalidateQueries({ queryKey: ['admin-teachers'] }); };
  async function openContract(key: string) { const r = await contractFn({ data: { subject: key } }); setContract({ name: subjectName.get(key) ?? key, items: r.contracts }); }
  if (q.isPending) return <p className="py-8" role="status">Cargando profesores…</p>;
  if (q.error) return <p role="alert" className="py-8 text-sm text-destructive">{q.error instanceof Error ? q.error.message : 'No se pudo cargar.'}</p>;
  const filtered = subjects.filter(s => !subjectSearch || s.name.toLowerCase().includes(subjectSearch.toLowerCase())).slice(0, 60);
  return <div className="mt-5 space-y-8">
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-semibold">Profesores IA</h2><p className="text-sm text-muted-foreground">Crea agentes y asígnalos por materia, país y nivel. La asignación más específica gana.</p></div><Button onClick={() => setEdit({ id: '', name: '', persona: '', instructions: '', model: null, enabled: true })}><Plus className="h-4 w-4" />Nuevo profesor</Button></div>
      {q.data.agents.length === 0 ? <p className="mt-4 border-y py-6 text-sm text-muted-foreground">Aún no hay profesores. Sin asignación, cada materia usa el profesor general.</p> :
      <div className="mt-4 grid gap-4 lg:grid-cols-2">{q.data.agents.map(a => { const mine = q.data.assignments.filter(x => x.agent_id === a.id); return <article key={a.id} className="rounded-2xl border bg-card p-5 shadow-soft">
        <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><GraduationCap className="h-5 w-5" /></div><div><h3 className="font-semibold">{a.name}</h3><p className="text-xs text-muted-foreground">{a.enabled ? 'Activo' : 'Desactivado'} · {a.provider_id ? provName.get(a.provider_id) ?? 'Proveedor' : 'Proveedor predeterminado'} · {a.model ?? 'modelo del proveedor'}</p></div></div><Button size="sm" variant="outline" onClick={() => setEdit(a as Agent)}>Configurar</Button></div>
        {a.persona && <p className="mt-3 text-sm text-muted-foreground">{a.persona}</p>}
        <h4 className="mt-4 text-xs font-medium text-muted-foreground">Asignaciones</h4>
        <ul className="mt-2 space-y-2">{mine.length === 0 && <li className="text-sm text-muted-foreground">Sin asignar</li>}{mine.map(x => <li key={x.id} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-sm"><span>{x.subject_stable_key ? subjectName.get(x.subject_stable_key) ?? x.subject_stable_key : 'Todas las materias'} · {countries[(x.country ?? '') as keyof typeof countries]} · {levels[(x.level ?? '') as keyof typeof levels]}{x.priority ? ` · prioridad ${x.priority}` : ''}</span><span className="flex gap-1">{x.subject_stable_key && <Button size="icon" variant="ghost" aria-label="Ver contrato" title="Ver contrato" onClick={() => void openContract(x.subject_stable_key!)}><FileText className="h-4 w-4" /></Button>}<Button size="icon" variant="ghost" aria-label="Quitar asignación" title="Quitar asignación" disabled={busy} onClick={() => { const reason = window.prompt('Justificación para quitar la asignación'); if (reason && reason.trim().length >= 5) void save({ action: 'teacherUnassign', id: x.id, reason }); }}><Trash2 className="h-4 w-4" /></Button></span></li>)}</ul>
        <Button className="mt-3" size="sm" variant="secondary" onClick={() => setAssignFor(a as Agent)}><Plus className="h-4 w-4" />Asignar</Button>
      </article>; })}</div>}
    </section>
    <section>
      <h2 className="text-base font-semibold">Contratos por materia</h2>
      <Input className="mt-3 max-w-md" placeholder="Buscar materia" value={subjectSearch} onChange={e => setSubjectSearch(e.target.value)} />
      <ul className="mt-3 divide-y border-y">{filtered.map(s => <li key={s.stable_key} className="flex items-center justify-between gap-2 py-2 text-sm"><span>{s.name} <span className="text-muted-foreground">· {levels[s.level as keyof typeof levels] ?? s.level}{s.grade ? ` ${s.grade}` : ''}</span></span><Button size="sm" variant="ghost" onClick={() => void openContract(s.stable_key)}><FileText className="h-4 w-4" />Contrato</Button></li>)}</ul>
    </section>
    <AgentDialog agent={edit} providers={providers} busy={busy} onClose={() => setEdit(null)} onSave={async input => { await save(input); setEdit(null); }} />
    <AssignDialog agent={assignFor} subjects={subjects} busy={busy} onClose={() => setAssignFor(null)} onSave={async input => { await save(input); setAssignFor(null); }} />
    <Dialog open={contract !== null} onOpenChange={o => { if (!o) setContract(null); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>Contrato · {contract?.name}</DialogTitle><DialogDescription>Versiones del contrato del profesor IA para esta materia.</DialogDescription></DialogHeader>{contract?.items.length === 0 ? <p className="text-sm text-muted-foreground">Esta materia aún no tiene contrato cargado.</p> : contract?.items.map(c => <div key={c.version}><p className="text-sm font-medium">Versión {c.version} · {c.status}</p><pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs">{c.fields}</pre></div>)}</DialogContent></Dialog>
  </div>;
}

function AgentDialog({ agent, providers, busy, onClose, onSave }: { agent: Agent | null; providers: Prov[]; busy: boolean; onClose: () => void; onSave: (i: AdminAction) => Promise<void> }) {
  const [f, setF] = useState<Agent | null>(null); const [reason, setReason] = useState('');
  const cur = f && agent && f.id === agent.id ? f : agent;
  if (!cur) return null;
  const set = (p: Partial<Agent>) => setF({ ...cur, ...p });
  return <Dialog open onOpenChange={o => { if (!o) { setF(null); onClose(); } }}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{cur.id ? 'Configurar profesor' : 'Nuevo profesor IA'}</DialogTitle><DialogDescription>Las reglas de seguridad y de materia de NODEV52 siempre prevalecen.</DialogDescription></DialogHeader>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); void (async () => { await onSave({ action: 'teacherSave', id: cur.id || null, name: cur.name, persona: cur.persona, instructions: cur.instructions, model: cur.model ?? '', enabled: cur.enabled, reason }); if (cur.id && (cur.provider_id ?? null) !== (agent?.provider_id ?? null)) await onSave({ action: 'teacherProvider', agent: cur.id, provider: cur.provider_id ?? null, model: cur.model ?? '', reason }); setF(null); setReason(''); })(); }}>
      <label className="block text-sm">Nombre<Input className="mt-1" required minLength={2} maxLength={120} value={cur.name} onChange={e => set({ name: e.target.value })} /></label>
      <label className="block text-sm">Personalidad y estilo<Textarea className="mt-1" maxLength={2000} value={cur.persona} onChange={e => set({ persona: e.target.value })} placeholder="Ej.: paciente, usa ejemplos cotidianos" /></label>
      <label className="block text-sm">Indicaciones pedagógicas<Textarea className="mt-1 min-h-32" maxLength={8000} value={cur.instructions} onChange={e => set({ instructions: e.target.value })} /></label>
      <label className="block text-sm">Proveedor de IA<select className={sel} disabled={!cur.id} value={cur.provider_id ?? ''} onChange={e => set({ provider_id: e.target.value || null })}><option value="">Proveedor predeterminado</option>{providers.filter(p => p.enabled).map(p => <option key={p.id} value={p.id}>{p.name} ({p.model})</option>)}</select>{!cur.id && <span className="text-xs text-muted-foreground">Guarda el profesor primero para elegir su proveedor.</span>}</label>
      <label className="block text-sm">Modelo (opcional)<Input className="mt-1" maxLength={120} value={cur.model ?? ''} onChange={e => set({ model: e.target.value || null })} placeholder="Vacío = modelo del proveedor" /></label>
      <p className="text-xs text-muted-foreground">Puedes cambiar proveedor o modelo cuando quieras: la memoria del alumno en cada materia se conserva.</p>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={cur.enabled} onCheckedChange={v => set({ enabled: v === true })} />Profesor activo</label>
      <label className="block text-sm">Justificación<Input className="mt-1" required minLength={5} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => { setF(null); onClose(); }}>Cancelar</Button><Button disabled={busy || reason.trim().length < 5}>Guardar</Button></div>
    </form></DialogContent></Dialog>;
}

function AssignDialog({ agent, subjects, busy, onClose, onSave }: { agent: Agent | null; subjects: { stable_key: string; name: string; level: string; grade: string | null }[]; busy: boolean; onClose: () => void; onSave: (i: AdminAction) => Promise<void> }) {
  const [level, setLevel] = useState<keyof typeof levels>(''); const [country, setCountry] = useState<keyof typeof countries>(''); const [subject, setSubject] = useState(''); const [priority, setPriority] = useState(0); const [reason, setReason] = useState('');
  if (!agent) return null;
  const options = subjects.filter(s => !level || s.level === level);
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}><DialogContent><DialogHeader><DialogTitle>Asignar «{agent.name}»</DialogTitle><DialogDescription>Deja un campo en «Todos» para aplicarlo de forma general.</DialogDescription></DialogHeader>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); void onSave({ action: 'teacherAssign', agent: agent.id, subject, country, level, priority, reason }).then(() => setReason('')); }}>
      <label className="block text-sm">Nivel<select className={sel} value={level} onChange={e => { setLevel(e.target.value as keyof typeof levels); setSubject(''); }}>{Object.entries(levels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="block text-sm">Materia<select className={sel} value={subject} onChange={e => setSubject(e.target.value)}><option value="">Todas las materias</option>{options.map(s => <option key={s.stable_key} value={s.stable_key}>{s.name}{s.grade ? ` · ${s.grade}` : ''}</option>)}</select></label>
      <label className="block text-sm">País<select className={sel} value={country} onChange={e => setCountry(e.target.value as keyof typeof countries)}>{Object.entries(countries).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="block text-sm">Prioridad (0–100, desempata)<Input className="mt-1" type="number" min={0} max={100} value={priority} onChange={e => setPriority(Number(e.target.value) || 0)} /></label>
      <label className="block text-sm">Justificación<Input className="mt-1" required minLength={5} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button disabled={busy || reason.trim().length < 5}>Asignar</Button></div>
    </form></DialogContent></Dialog>;
}
