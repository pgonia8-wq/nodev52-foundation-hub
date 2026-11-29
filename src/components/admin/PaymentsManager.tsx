import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { CreditCard, Pencil, Plug, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { adminAddonPriceSave, adminBundleSave, adminCommercialConfig, adminPaymentProviderDelete, adminPaymentProviders, adminPaymentProviderSave, adminPaymentProviderTest } from '@/lib/payments/admin-payments.functions';
import { currencyDigits, formatAmount, programCodes, programLabels } from '../../../backend/commercial/pricing';

type Kind = 'stripe' | 'mercadopago' | 'spei' | 'cash';
const manual=(k:string)=>k==='spei'||k==='cash';
import { ManualOrders } from './ManualOrders';
const COUNTRIES = [['AR', 'Argentina'], ['BR', 'Brasil'], ['CL', 'Chile'], ['CO', 'Colombia'], ['MX', 'México'], ['SV', 'El Salvador']] as const;
type Country = typeof COUNTRIES[number][0];
const kindLabel: Record<Kind, string> = { stripe: 'Stripe', mercadopago: 'Mercado Pago', spei:'Transferencia SPEI',cash:'Efectivo' };
const keyHelp: Partial<Record<Kind, string>> = { stripe: 'Clave secreta: Stripe → Desarrolladores → Claves de API (sk_test_… o sk_live_…).', mercadopago: 'Access Token: Mercado Pago → Tus integraciones → Credenciales (APP_USR-… o TEST-…).' };
type Form = { instructions?:string; id: string | null; name: string; kind: Kind; mode: 'test' | 'live'; countries: Country[]; apiKey: string; enabled: boolean; isDefault: boolean; reason: string; hasKey: boolean };
const empty: Form = { id: null, name: '', kind: 'stripe', mode: 'test', countries: [], apiKey: '', enabled: true, isDefault: true, reason: '', hasKey: false };

export function PaymentsManager() {
  return <div className="mt-5 space-y-6"><ProvidersBlock /><ManualOrders /><PricesBlock /></div>;
}

function ProvidersBlock() {
  const list = useServerFn(adminPaymentProviders); const save = useServerFn(adminPaymentProviderSave); const del = useServerFn(adminPaymentProviderDelete); const test = useServerFn(adminPaymentProviderTest);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin-payment-providers'], queryFn: () => list(), retry: false });
  const [f, setF] = useState<Form | null>(null); const [busy, setBusy] = useState(false); const [testing, setTesting] = useState<string | null>(null);
  const set = (p: Partial<Form>) => setF(cur => cur ? { ...cur, ...p } : cur);
  async function submit() {
    if (!f) return; setBusy(true);
    try { await save({ data: { id: f.id, name: f.name, kind: f.kind, mode: f.mode, countries: f.countries, instructions:f.instructions, apiKey:manual(f.kind)?'':f.apiKey, enabled: f.enabled, isDefault: f.isDefault, reason: f.reason } }); toast.success('Medio de pago guardado.'); setF(null); await qc.invalidateQueries({ queryKey: ['admin-payment-providers'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setBusy(false); }
  }
  async function runTest(id: string) { setTesting(id); try { const r = await test({ data: { id } }); r.ok ? toast.success(`Conexión correcta: ${r.detail}`) : toast.error(`Sin conexión: ${r.detail}`); } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo probar.'); } finally { setTesting(null); } }
  async function remove(id: string) { const reason = window.prompt('Justificación para eliminar este medio de pago'); if (!reason || reason.trim().length < 5) return; try { await del({ data: { id, reason } }); await qc.invalidateQueries({ queryKey: ['admin-payment-providers'] }); toast.success('Medio de pago eliminado.'); } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo eliminar.'); } }
  const providers = q.data ?? [];
  return <section className="rounded-2xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><CreditCard className="h-4 w-4" />Medios de pago</h2><Button size="sm" onClick={() => setF({ ...empty, isDefault: providers.length === 0 })}><Plus className="h-4 w-4" />Agregar medio de pago</Button></div>
    <p className="mt-2 text-sm text-muted-foreground">Conecta Stripe o Mercado Pago pegando su clave. Puedes tener varios, limitarlos por país y cambiar el predeterminado cuando quieras, sin tocar código. Las familias ven al pagar solo los activos de su país.</p>
    {q.isPending ? <p className="mt-3 text-sm">Cargando…</p> : q.error ? <p className="mt-3 text-sm text-destructive">{q.error instanceof Error ? q.error.message : 'Error'}</p> :
    <ul className="mt-3 space-y-2">{providers.length === 0 && <li className="text-sm text-muted-foreground">Aún no hay medios de pago. Sin uno activo, las familias no pueden pagar.</li>}
      {providers.map(p => <li key={p.id} className="rounded-xl border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{p.name}{p.is_default && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">Predeterminado</span>}{!p.enabled && <span className="ml-2 text-xs text-muted-foreground">(desactivado)</span>}</p>
          <span className="flex gap-1"><Button size="sm" variant="outline" disabled={manual(p.kind)||testing === p.id} onClick={() => void runTest(p.id)}><Plug className="h-4 w-4" />{testing === p.id ? 'Probando…' : 'Probar'}</Button>
            <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setF({ id: p.id, instructions:p.instructions??'', name: p.name, kind: p.kind as Kind, mode: p.mode as 'test' | 'live', countries: p.countries as Country[], apiKey: '', enabled: p.enabled, isDefault: p.is_default, reason: '', hasKey: p.hasKey })}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => void remove(p.id)}><Trash2 className="h-4 w-4" /></Button></span></div>
        <p className="mt-1 text-xs text-muted-foreground">{kindLabel[p.kind as Kind]} · {p.mode === 'test' ? 'modo prueba (sin dinero real)' : 'modo real'} · {p.countries.length ? p.countries.join(', ') : 'todos los países'} · {manual(p.kind)?'requiere conector de confirmación automática':p.hasKey?'clave guardada':'falta'}</p>
      </li>)}</ul>}
    <Dialog open={f !== null} onOpenChange={o => { if (!o) setF(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{f?.id ? 'Editar medio de pago' : 'Nuevo medio de pago'}</DialogTitle><DialogDescription>La clave se cifra en el servidor y nunca se vuelve a mostrar.</DialogDescription></DialogHeader>
      {f && <form className="space-y-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <label className="block text-sm">Proveedor<select className="mt-1 h-10 w-full rounded-xl border bg-card px-3 text-sm" value={f.kind} onChange={e => set({ kind: e.target.value as Kind, countries:e.target.value==='spei'?['MX']:f.countries })}>{Object.entries(kindLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="block text-sm">Nombre<Input className="mt-1" required minLength={2} value={f.name} onChange={e => set({ name: e.target.value })} placeholder={f.kind === 'stripe' ? 'Stripe internacional' : 'Mercado Pago México'} /></label>
        <label className="block text-sm">Modo<select className="mt-1 h-10 w-full rounded-xl border bg-card px-3 text-sm" value={f.mode} onChange={e => set({ mode: e.target.value as 'test' | 'live' })}><option value="test">Prueba (sin dinero real)</option><option value="live">Real (cobra dinero)</option></select></label>
        {manual(f.kind)?<label className="block text-sm">{f.kind==='spei'?'CLABE, banco y beneficiario':'Punto de cobro e instrucciones'}<textarea required minLength={5} maxLength={2000} value={f.instructions??''} onChange={e=>set({instructions:e.target.value})}/></label>:<label className="block text-sm">Clave<Input className="mt-1" type="password" autoComplete="off" required={!f.hasKey} value={f.apiKey} onChange={e => set({ apiKey: e.target.value })} placeholder={f.hasKey ? 'Guardada · escribe solo para reemplazarla' : f.kind === 'stripe' ? 'sk_test_…' : 'APP_USR-…'} /><span className="mt-1 block text-xs text-muted-foreground">{keyHelp[f.kind]}</span></label>}
        <fieldset className="text-sm"><legend>Países (ninguno marcado = todos)</legend><div className="mt-1 grid grid-cols-2 gap-2">{COUNTRIES.map(([c, n]) => <label key={c} className="flex items-center gap-2"><Checkbox checked={f.countries.includes(c)} onCheckedChange={v => set({ countries: v === true ? [...f.countries, c] : f.countries.filter(x => x !== c) })} />{n}</label>)}</div></fieldset>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.enabled} onCheckedChange={v => set({ enabled: v === true })} />Activo</label>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.isDefault} onCheckedChange={v => set({ isDefault: v === true })} />Predeterminado (aparece primero)</label>
        <label className="block text-sm">Justificación<Input className="mt-1" required minLength={5} value={f.reason} onChange={e => set({ reason: e.target.value })} /></label>
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setF(null)}>Cancelar</Button><Button disabled={busy || f.reason.trim().length < 5}>{busy ? 'Guardando…' : 'Guardar'}</Button></div>
      </form>}
    </DialogContent></Dialog>
  </section>;
}

function PricesBlock() {
  const load = useServerFn(adminCommercialConfig); const saveAddon = useServerFn(adminAddonPriceSave); const saveBundle = useServerFn(adminBundleSave);
  const qc = useQueryClient();
  const [country, setCountry] = useState<Country>('MX');
  const q = useQuery({ queryKey: ['admin-commercial', country], queryFn: () => load({ data: { country } }), retry: false });
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [incDraft, setIncDraft] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const currency = Object.values(q.data?.tariffs ?? {})[0]?.currency ?? '';
  const digits = currency ? currencyDigits(currency) : 2;
  async function saveRow(program: string) {
    const value = Number((draft[program] ?? '').replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) { toast.error('Escribe un importe mayor que cero.'); return; }
    if (reason.trim().length < 5) { toast.error('Escribe una justificación (mín. 5 caracteres).'); return; }
    setBusy(true);
    try { await saveAddon({ data: { country, program: program as never, amountMinor: Math.round(value * 10 ** digits), reason } }); toast.success('Precio adicional guardado.'); setDraft(d => ({ ...d, [program]: '' })); await qc.invalidateQueries({ queryKey: ['admin-commercial'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setBusy(false); }
  }
  async function saveIncluded(program: string) {
    const n = Number(incDraft[program]);
    if (!Number.isInteger(n) || n < 1 || n > 10) { toast.error('Entre 1 y 10 materias.'); return; }
    if (reason.trim().length < 5) { toast.error('Escribe una justificación (mín. 5 caracteres).'); return; }
    setBusy(true);
    try { await saveBundle({ data: { program: program as never, included: n, reason } }); toast.success('Materias incluidas actualizadas.'); setIncDraft(d => ({ ...d, [program]: '' })); await qc.invalidateQueries({ queryKey: ['admin-commercial'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setBusy(false); }
  }
  return <section className="rounded-2xl border bg-card p-4">
    <h2 className="font-semibold">Precio por materia adicional</h2>
    <p className="mt-2 text-sm text-muted-foreground">El precio del programa cubre las materias incluidas (por defecto 1 por hora de sesión: 2 h diarias = 2 materias; puede repetir la misma materia en ambas horas). Cada materia extra paga el precio adicional que pongas aquí. Si no pones uno, se cobra la tarifa del programa. Cada cambio queda en el historial y solo vale para compras nuevas.</p>
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <label className="text-sm">País<select className="mt-1 block h-10 rounded-xl border bg-background px-3 text-sm" value={country} onChange={e => { setCountry(e.target.value as Country); setDraft({}); }}>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
      <label className="min-w-56 flex-1 text-sm">Justificación del cambio<Input className="mt-1" value={reason} onChange={e => setReason(e.target.value)} placeholder="Ej.: nueva política de precios" /></label>
    </div>
    {q.isPending ? <p className="mt-3 text-sm">Cargando…</p> : q.error ? <p className="mt-3 text-sm text-destructive">{q.error instanceof Error ? q.error.message : 'Error'}</p> :
    <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2">Programa</th><th>Precio del programa</th><th>Materias incluidas</th><th>Adicional vigente</th><th>Nuevo adicional ({currency})</th><th /></tr></thead><tbody>
      {programCodes.map(code => { const t = q.data.tariffs[code]; const a = q.data.addons[code]; return <tr key={code} className="border-t"><td className="py-2 pr-2">{programLabels[code]}</td><td>{t ? formatAmount(t.amount, t.currency) : '—'}</td><td className="pr-2"><div className="flex items-center gap-1"><Input className="h-9 w-16" type="number" min={1} max={10} placeholder={String(q.data.included[code] ?? 1)} value={incDraft[code] ?? ''} onChange={e => setIncDraft(d => ({ ...d, [code]: e.target.value }))} /><Button size="sm" variant="outline" disabled={busy || !incDraft[code]} onClick={() => void saveIncluded(code)}>OK</Button></div></td><td>{a && currency ? formatAmount(a, currency) : <span className="text-muted-foreground">igual al programa</span>}</td>
        <td className="pr-2"><Input className="h-9 w-32" inputMode="decimal" value={draft[code] ?? ''} onChange={e => setDraft(d => ({ ...d, [code]: e.target.value }))} /></td><td><Button size="sm" disabled={busy || !draft[code]} onClick={() => void saveRow(code)}>Guardar</Button></td></tr>; })}
    </tbody></table></div>}
  </section>;
}
