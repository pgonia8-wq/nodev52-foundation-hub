import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { choiceForCode, includedFor, programCodes, programLabels, quoteBundle } from '../../../backend/commercial/pricing';
import type { CommercialTariff, ProgramCode } from '../../../contracts/v1/commercial';

const PROJECT = '155332bb-12a8-49d2-8bda-74876302718b';
const PUBLISHED = `https://project--${PROJECT}.lovable.app`;
const DEV = `https://project--${PROJECT}-dev.lovable.app`;
const PREVIEW = `https://id-preview--${PROJECT}.lovable.app`;
/** Retorno al mismo sitio desde donde se pagó, solo si es un origen propio de la app. */
function returnOrigin(origin: string, forMercadoPago: boolean) {
  const own = [PUBLISHED, DEV, PREVIEW, ...(process.env['APP_PUBLIC_ORIGINS'] ?? '').split(',').map(s => s.trim()).filter(Boolean)];
  const local = /^http:\/\/localhost:\d+$/.test(origin);
  if (forMercadoPago) return own.includes(origin) && !origin.includes('--') ? origin : PUBLISHED;
  return own.includes(origin) || local ? origin : PUBLISHED;
}
const isPreview = (origin: string) => origin === PREVIEW || origin === DEV || origin.startsWith('http://localhost');

/** Opciones visibles para la familia: precios vigentes, precio adicional, materias incluidas y proveedores activos. */
export const checkoutOptions = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ studentId: z.uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const st = await context.supabase.from('student_profiles').select('id,country').eq('id', data.studentId).maybeSingle();
    if (st.error || !st.data) throw new Error('No tienes acceso a este estudiante.');
    const country = st.data.country;
    const [tariffs, addons, bundle, providers, su, active] = await Promise.all([
      context.supabase.rpc('tariff_current', { _country: country }),
      context.supabase.rpc('addon_price_current', { _country: country }),
      context.supabase.from('commercial_bundle_settings').select('included_by_program').eq('id', 1).maybeSingle(),
      context.supabase.rpc('payment_options', { _country: country }),
      context.supabase.rpc('is_superuser', { _user: context.userId }),
      context.supabase.from('subscription_contracts').select('subject_stable_key,period_end').eq('student_id', data.studentId).eq('status', 'active').gt('period_end', new Date().toISOString()),
    ]);
    for (const r of [tariffs, addons, bundle, providers, su, active]) if (r.error) throw new Error(r.error.message);
    return {
      country,
      tariffs: (tariffs.data ?? []).map(t => ({ id: t.id, program_code: t.program_code, amount_minor: Number(t.amount_minor), currency: t.currency, available: t.available })),
      addons: Object.fromEntries((addons.data ?? []).map(a => [a.program_code, Number(a.amount_minor)])) as Record<string, number>,
      includedByProgram: Object.fromEntries(programCodes.map(c => [c, includedFor(c, bundle.data?.included_by_program as Record<string, unknown>)])) as Record<ProgramCode, number>,
      providers: (providers.data ?? []).map(p => ({ id: p.id, name: p.name, kind: p.kind, mode: p.mode })),
      superuser: su.data === true,
      active: (active.data ?? []).map(a => ({ subject: a.subject_stable_key, until: a.period_end })),
    };
  });

/** Crea la orden con importes calculados en el servidor y devuelve la página de pago del proveedor. */
export const createCheckout = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ studentId: z.uuid(), programCode: z.enum(programCodes as [ProgramCode, ...ProgramCode[]]), subjects: z.array(z.string().min(3).max(120)).min(1).max(20), providerId: z.uuid().nullable(), origin: z.string().max(200) }).parse(i))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const st = await db.from('student_profiles').select('id,country,display_name').eq('id', data.studentId).maybeSingle();
    if (st.error || !st.data) throw new Error('No tienes acceso a este estudiante.');
    if(data.providerId){
      const methods=await db.rpc('payment_options',{_country:st.data.country}); if(methods.error) throw new Error(methods.error.message);
      const method=methods.data?.find(x=>x.id===data.providerId); if(!method) throw new Error('Medio no disponible');
      if(method.kind==='spei'||method.kind==='cash') {const r=await db.rpc('manual_order',{_student:data.studentId,_subjects:data.subjects,_provider:data.providerId,_program:data.programCode}); if(r.error)throw new Error(r.error.message);return {superuser:false as const,url:null,orderId:r.data};}
    }
    // Selección y programa: el servidor valida nivel y año del estudiante.
    for (const subject of data.subjects) {
      const sel = await db.rpc('select_student_subject', { _student: data.studentId, _subject: subject, _selected: true });
      if (sel.error) throw new Error(sel.error.message.includes('año') ? 'Una materia no corresponde al año del estudiante.' : sel.error.message);
      const plan = await db.rpc('study_plan_save', { _student: data.studentId, _subject: subject, _choice: { ...choiceForCode(data.programCode) } });
      if (plan.error) throw new Error(plan.error.message);
    }
    const su = await db.rpc('is_superuser', { _user: context.userId });
    if (su.data === true) return { superuser: true as const, url: null, orderId: null };
    if (!data.providerId) throw new Error('Elige un medio de pago.');
    const country = st.data.country;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const [tariffs, addons, bundle, active, provider] = await Promise.all([
      db.rpc('tariff_current', { _country: country }),
      db.rpc('addon_price_current', { _country: country }),
      db.from('commercial_bundle_settings').select('included_by_program').eq('id', 1).maybeSingle(),
      supabaseAdmin.from('subscription_contracts').select('subject_stable_key').eq('student_id', data.studentId).eq('status', 'active').gt('period_end', new Date().toISOString()),
      supabaseAdmin.from('payment_providers').select('id,kind,mode,countries,enabled,name').eq('id', data.providerId).maybeSingle(),
    ]);
    for (const r of [tariffs, addons, bundle, active, provider]) if (r.error) throw new Error(r.error.message);
    const p = provider.data;
    if (!p || !p.enabled || (p.countries.length > 0 && !p.countries.includes(country))) throw new Error('Este medio de pago no está disponible.');
    const activeKeys = new Set((active.data ?? []).map(a => a.subject_stable_key));
    const fresh = data.subjects.filter(s => !activeKeys.has(s));
    if (fresh.length === 0) throw new Error('Esas materias ya están activas.');
    const t = (tariffs.data ?? []).find(x => x.program_code === data.programCode);
    if (!t) throw new Error('Este programa no tiene precio vigente en tu país.');
    const addon = (addons.data ?? []).find(a => a.program_code === data.programCode);
    const quote = quoteBundle({ country, subjects: fresh, tariff: { ...t, amount_minor: Number(t.amount_minor) } as CommercialTariff, addonMinor: addon ? Number(addon.amount_minor) : null, includedSubjects: includedFor(data.programCode, bundle.data?.included_by_program as Record<string, unknown>), alreadyActive: activeKeys.size });
    const order = await supabaseAdmin.from('checkout_orders').insert({ student_id: data.studentId, created_by: context.userId, provider_id: p.id, provider_kind: p.kind, provider_mode: p.mode, country, currency: quote.currency, program_code: quote.programCode, lines: quote.lines as unknown as import('@/integrations/supabase/types').Json, total_minor: quote.totalMinor }).select('id').single();
    if (order.error) throw new Error(order.error.message);
    const { loadPaymentKey } = await import('./confirm.server');
    const { createProviderCheckout } = await import('./adapters.server');
    const key = await loadPaymentKey(supabaseAdmin, p.id);
    const kind = p.kind as 'stripe' | 'mercadopago';
    const base = returnOrigin(data.origin, kind === 'mercadopago');
    const notify = `${isPreview(data.origin) ? DEV : PUBLISHED}/api/public/payments-webhook?order=${order.data.id}`;
    const email = (context.claims as { email?: string } | undefined)?.email ?? null;
    const session = await createProviderCheckout(kind, key, { orderId: order.data.id, title: `NODEV52 · ${programLabels[quote.programCode]} · ${fresh.length} materia(s) · 1 mes`, currency: quote.currency, totalMinor: quote.totalMinor, payerEmail: email, successUrl: `${base}/pago?order=${order.data.id}`, cancelUrl: `${base}/contratar?cancelado=1`, notificationUrl: notify });
    const upd = await supabaseAdmin.from('checkout_orders').update({ provider_ref: session.ref }).eq('id', order.data.id);
    if (upd.error) throw new Error(upd.error.message);
    return { superuser: false as const, url: session.url, orderId: order.data.id };
  });

/** Página de retorno y botón "Ya pagué": verifica en el proveedor, nunca por la URL. */
export const confirmCheckout = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ orderId: z.uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const own = await context.supabase.from('checkout_orders').select('id,status,total_minor,currency,lines,created_at,manual_instructions,provider_mode').eq('id', data.orderId).maybeSingle();
    if (own.error || !own.data) throw new Error('Orden no encontrada.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if(own.data.manual_instructions) return {status:own.data.status,detail:own.data.manual_instructions,mode:own.data.provider_mode,totalMinor:Number(own.data.total_minor),currency:own.data.currency};
    const { confirmOrder } = await import('./confirm.server');
    const r = await confirmOrder(supabaseAdmin, data.orderId);
    return { ...r, totalMinor: Number(own.data.total_minor), currency: own.data.currency, subjects: (own.data.lines as { subjectKey: string }[]).map(l => l.subjectKey) };
  });
