import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Cpu, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { adminProviders, adminProviderSave, adminProviderTestOne, type AdminAction } from '@/lib/admin/admin.functions';

type Kind = 'lovable' | 'openai' | 'openai_compatible';
type Form = { id: string | null; name: string; kind: Kind; baseUrl: string; model: string; deployment: string; apiVersion: string; apiKey: string; enabled: boolean; isDefault: boolean; reason: string; hasKey: boolean };
const kindLabel: Record<Kind, string> = { lovable: 'Lovable AI (incluida)', openai: 'OpenAI', openai_compatible: 'Compatible con OpenAI (Azure, etc.)' };
const empty: Form = { id: null, name: '', kind: 'openai_compatible', baseUrl: '', model: '', deployment: '', apiVersion: '', apiKey: '', enabled: true, isDefault: false, reason: '', hasKey: false };

export function ProvidersManager({ onSave }: { onSave: (input: AdminAction) => Promise<void> }) {
  const list = useServerFn(adminProviders); const save = useServerFn(adminProviderSave); const test = useServerFn(adminProviderTestOne);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin-providers'], queryFn: () => list(), retry: false });
  const [f, setF] = useState<Form | null>(null); const [busy, setBusy] = useState(false); const [testing, setTesting] = useState<string | null>(null);
  const set = (p: Partial<Form>) => setF(cur => cur ? { ...cur, ...p } : cur);
  async function submit() {
    if (!f) return; setBusy(true);
    try { await save({ data: { id: f.id, name: f.name, kind: f.kind, baseUrl: f.kind === 'openai_compatible' ? f.baseUrl : '', model: f.model, deployment: f.deployment, apiVersion: f.apiVersion, apiKey: f.apiKey, enabled: f.enabled, isDefault: f.isDefault, reason: f.reason } }); toast.success('Proveedor guardado. La clave quedó cifrada en el servidor.'); setF(null); await qc.invalidateQueries({ queryKey: ['admin-providers'] }); await qc.invalidateQueries({ queryKey: ['admin-teachers'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setBusy(false); }
  }
  async function runTest(id: string) { setTesting(id); try { const r = await test({ data: { id } }); r.ok ? toast.success('Conexión verificada.') : toast.error(`Sin conexión: ${r.detail}`); } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo probar.'); } finally { setTesting(null); } }
  const providers = q.data?.providers ?? [];
  return <section className="mt-5 border-y py-5">
    <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Proveedores de IA</h2><Button size="sm" onClick={() => setF({ ...empty })}><Plus className="h-4 w-4" />Agregar proveedor</Button></div>
    <p className="mt-2 text-sm text-muted-foreground">Agrega todos los que quieras. El marcado como «predeterminado» atiende a los profesores sin proveedor propio; en Profesores IA puedes darle a cada profesor su proveedor y modelo. Cambiar de proveedor o modelo no borra la memoria del alumno.</p>
    {q.isPending ? <p className="mt-4 text-sm">Cargando…</p> : q.error ? <p className="mt-4 text-sm text-destructive">{q.error instanceof Error ? q.error.message : 'Error'}</p> :
    <ul className="mt-4 space-y-2">{providers.length === 0 && <li className="text-sm text-muted-foreground">Aún no agregaste proveedores; se usa Lovable AI incluida.</li>}
      {providers.map(p => <li key={p.id} className="rounded-xl border bg-card p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{p.name}{p.is_default && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">Predeterminado</span>}{!p.enabled && <span className="ml-2 text-xs text-muted-foreground">(desactivado)</span>}</p>
          <span className="flex gap-1"><Button size="sm" variant="outline" disabled={testing === p.id} onClick={() => void runTest(p.id)}><Cpu className="h-4 w-4" />{testing === p.id ? 'Probando…' : 'Probar'}</Button>
            <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setF({ id: p.id, name: p.name, kind: p.kind as Kind, baseUrl: p.base_url ?? '', model: p.model, deployment: p.deployment ?? '', apiVersion: p.api_version ?? '', apiKey: '', enabled: p.enabled, isDefault: p.is_default, reason: '', hasKey: p.hasKey })}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => { const reason = window.prompt('Justificación para eliminar el proveedor'); if (reason && reason.trim().length >= 5) void onSave({ action: 'providerDelete', id: p.id, reason }).then(() => qc.invalidateQueries({ queryKey: ['admin-providers'] })); }}><Trash2 className="h-4 w-4" /></Button></span></div>
        <p className="mt-1 text-xs text-muted-foreground">{kindLabel[p.kind as Kind]} · modelo {p.model}{p.deployment ? ` · deployment ${p.deployment}` : ''}{p.api_version ? ` · versión ${p.api_version}` : ''}{p.base_url ? ` · ${p.base_url}` : ''} · clave {p.hasKey ? 'guardada' : 'falta'}</p>
      </li>)}</ul>}
    <Dialog open={f !== null} onOpenChange={o => { if (!o) setF(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{f?.id ? 'Editar proveedor' : 'Nuevo proveedor'}</DialogTitle><DialogDescription>La clave se cifra en el servidor y nunca se vuelve a mostrar.</DialogDescription></DialogHeader>
      {f && <form className="space-y-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <label className="block text-sm">Nombre<Input className="mt-1" required minLength={2} value={f.name} onChange={e => set({ name: e.target.value })} placeholder="Azure producción" /></label>
        <label className="block text-sm">Tipo<select className="mt-1 h-10 w-full rounded-xl border bg-card px-3 text-sm" value={f.kind} onChange={e => set({ kind: e.target.value as Kind })}>{Object.entries(kindLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {f.kind === 'openai_compatible' && <label className="block text-sm">URL base<Input className="mt-1" required type="url" value={f.baseUrl} onChange={e => set({ baseUrl: e.target.value })} placeholder="https://mi-recurso.openai.azure.com" /></label>}
        {f.kind !== 'lovable' && <label className="block text-sm">Clave de API<Input className="mt-1" type="password" autoComplete="off" required={!f.id || !f.hasKey} value={f.apiKey} onChange={e => set({ apiKey: e.target.value })} placeholder={f.hasKey ? 'Guardada · escribe solo para reemplazarla' : 'sk-…'} /></label>}
        <label className="block text-sm">Modelo<Input className="mt-1" required value={f.model} onChange={e => set({ model: e.target.value })} placeholder={f.kind === 'lovable' ? 'openai/gpt-6-astra' : 'gpt-4o'} /></label>
        {f.kind === 'openai_compatible' && <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm">Deployment<Input className="mt-1" value={f.deployment} onChange={e => set({ deployment: e.target.value })} /></label><label className="block text-sm">Versión de API<Input className="mt-1" value={f.apiVersion} onChange={e => set({ apiVersion: e.target.value })} placeholder="2024-10-21" /></label></div>}
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.enabled} onCheckedChange={v => set({ enabled: v === true })} />Activo</label>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.isDefault} onCheckedChange={v => set({ isDefault: v === true })} />Predeterminado para profesores y evaluaciones</label>
        <label className="block text-sm">Justificación<Input className="mt-1" required minLength={5} value={f.reason} onChange={e => set({ reason: e.target.value })} /></label>
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setF(null)}>Cancelar</Button><Button disabled={busy || f.reason.trim().length < 5}>{busy ? 'Guardando…' : 'Guardar'}</Button></div>
      </form>}
    </DialogContent></Dialog>
  </section>;
}
