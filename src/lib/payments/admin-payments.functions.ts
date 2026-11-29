import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { includedFor, programCodes } from '../../../backend/commercial/pricing';
import type { ProgramCode } from '../../../contracts/v1/commercial';

const countries = ['AR', 'BR', 'CL', 'CO', 'MX', 'SV'] as const;
const reason = z.string().trim().min(5, 'Agrega una justificación de al menos 5 caracteres.').max(2000);
async function requireSubscriptions(db: { rpc: (fn: 'admin_require', args: { _permission: string }) => PromiseLike<{ error: unknown }> }) {
  const p = await db.rpc('admin_require', { _permission: 'subscriptions' });
  if (p.error) throw new Error('Acceso denegado: requiere permiso de suscripciones y MFA.');
}

export const adminPaymentProviders = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireSubscriptions(context.supabase);
  const r = await context.supabase.from('payment_providers').select('id,name,kind,instructions,mode,countries,enabled,is_default,updated_at').order('created_at');
  if (r.error) throw new Error(r.error.message);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const k = await supabaseAdmin.from('payment_provider_keys').select('provider_id');
  const withKey = new Set((k.data ?? []).map(x => x.provider_id));
  return (r.data ?? []).map(p => ({ ...p, hasKey: withKey.has(p.id) }));
});

export const adminPaymentProviderSave = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.uuid().nullable(), name: z.string().trim().min(2).max(120), kind: z.enum(['stripe', 'mercadopago','cash','spei']), instructions:z.string().trim().max(2000).optional(), mode: z.enum(['test', 'live']), countries: z.array(z.enum(countries)).max(6), apiKey: z.string().trim().max(400), enabled: z.boolean(), isDefault: z.boolean(), reason }).parse(i))
  .handler(async ({ data, context }) => {
    const { validateKey } = await import('./adapters.server');
    const manual = data.kind==='spei'||data.kind==='cash';
    if(manual && (data.apiKey || !data.instructions || data.instructions.length<5)) throw new Error('Indica instrucciones, no claves.');
    if(data.kind==='spei' && (data.countries.length!==1 || data.countries[0]!=='MX')) throw new Error('SPEI solo en México');
    if (data.apiKey && (data.kind==='stripe'||data.kind==='mercadopago')) validateKey(data.kind, data.mode, data.apiKey);
    const saved = await context.supabase.rpc('admin_payment_provider_save', { _id: data.id as string, _name: data.name, _kind: data.kind, _mode: data.mode, _countries: data.countries, _enabled: data.enabled, _is_default: data.isDefault, _reason: data.reason, ...(manual ? {_instructions:data.instructions!} : {}) });
    if (saved.error) throw new Error(saved.error.message);
    const id = saved.data as string; if(manual) return {id};
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if (data.apiKey) {
      const { encryptProviderKey } = await import('../ai-teacher/provider-keys.server');
      const w = await supabaseAdmin.from('payment_provider_keys').upsert({ provider_id: id, ciphertext: await encryptProviderKey(data.apiKey), updated_at: new Date().toISOString() });
      if (w.error) throw new Error('No se pudo guardar la clave cifrada.');
    } else {
      const k = await supabaseAdmin.from('payment_provider_keys').select('provider_id').eq('provider_id', id).maybeSingle();
      if (!k.data) throw new Error('Proveedor guardado, pero falta la clave. Edítalo y pega la clave.');
    }
    return { id };
  });

export const adminPaymentProviderDelete = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.uuid(), reason }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc('admin_payment_provider_delete', { _id: data.id, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const adminPaymentProviderTest = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    await requireSubscriptions(context.supabase);
    const p = await context.supabase.from('payment_providers').select('kind').eq('id', data.id).maybeSingle();
    if (p.error || !p.data) throw new Error('Proveedor no encontrado.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { loadPaymentKey } = await import('./confirm.server');
    const { testProviderKey } = await import('./adapters.server');
    try { return { ok: true, detail: await testProviderKey(p.data.kind as 'stripe' | 'mercadopago', await loadPaymentKey(supabaseAdmin, data.id)) }; }
    catch (e) { return { ok: false, detail: e instanceof Error ? e.message.slice(0, 300) : 'sin respuesta' }; }
  });

/** Tarifas vigentes del programa, precio adicional por materia y materias incluidas. */
export const adminCommercialConfig = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ country: z.enum(countries) }).parse(i))
  .handler(async ({ data, context }) => {
    await requireSubscriptions(context.supabase);
    const [t, a, b] = await Promise.all([
      context.supabase.rpc('tariff_current', { _country: data.country }),
      context.supabase.rpc('addon_price_current', { _country: data.country }),
      context.supabase.from('commercial_bundle_settings').select('included_by_program').eq('id', 1).maybeSingle(),
    ]);
    for (const r of [t, a, b]) if (r.error) throw new Error(r.error.message);
    return {
      tariffs: Object.fromEntries((t.data ?? []).map(x => [x.program_code, { amount: Number(x.amount_minor), currency: x.currency }])) as Record<string, { amount: number; currency: string }>,
      addons: Object.fromEntries((a.data ?? []).map(x => [x.program_code, Number(x.amount_minor)])) as Record<string, number>,
      included: Object.fromEntries(programCodes.map(c => [c, includedFor(c, b.data?.included_by_program as Record<string, unknown>)])) as Record<string, number>,
    };
  });

export const adminAddonPriceSave = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ country: z.enum(countries), program: z.enum(programCodes as [ProgramCode, ...ProgramCode[]]), amountMinor: z.number().int().positive().max(1e12), reason }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc('addon_price_save', { _country: data.country, _program: data.program, _amount: data.amountMinor, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const adminBundleSave = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ program: z.enum(programCodes as [ProgramCode, ...ProgramCode[]]), included: z.number().int().min(1).max(10), reason }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc('bundle_program_save', { _program: data.program, _included: data.included, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });
