import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { adminSections, type AdminIdentity, type AdminPage } from '../../../contracts/v1/admin';
import { adminCapabilities } from '../../../backend/admin/permissions';

const identitySchema = z.object({ role: z.enum(['owner', 'employee', 'none']), enabled: z.boolean(), aal: z.string(), permissions: z.array(z.enum(adminCapabilities)) });
export const adminIdentity = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }): Promise<AdminIdentity> => {
  const { data, error } = await context.supabase.rpc('admin_identity');
  if (error) throw new Error(error.message);
  return identitySchema.parse(data);
});

export const adminRead = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ section: z.enum(adminSections), offset: z.number().int().min(0).max(1000000).default(0), search: z.string().max(120).default('') }).parse(input))
  .handler(async ({ data, context }): Promise<AdminPage> => {
    const result = await context.supabase.rpc('admin_read', { _section: data.section, _offset: data.offset, _search: data.search });
    if (result.error) throw new Error(result.error.message);
    const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
    return z.object({ rows: z.array(z.record(z.string(), z.union([scalar, z.array(scalar)]))).optional(), total: z.number().optional(), offset: z.number().optional(), metrics: z.record(z.string(), z.number()).optional() }).parse(result.data) as AdminPage;
  });

const reason = z.string().trim().min(5, 'Agrega una justificación de al menos 5 caracteres.').max(2000);
const actions = z.discriminatedUnion('action', [
  z.object({ action: z.literal('staff'), email: z.email(), permissions: z.array(z.enum(adminCapabilities)).refine(p => !p.includes('staff')), enabled: z.boolean(), reason }),
  z.object({ action: z.literal('revokeStaff'), id: z.uuid(), reason }),
  z.object({ action: z.literal('provider'), kind: z.enum(['lovable', 'openai', 'openai_compatible']), model: z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9._:/@-]+$/), baseUrl: z.string().trim().max(500), deployment: z.string().trim().max(120).regex(/^[A-Za-z0-9._-]*$/), apiVersion: z.string().trim().max(40).regex(/^[A-Za-z0-9._-]*$/), enabled: z.boolean(), reason }),
  z.object({ action: z.literal('request'), kind: z.enum(['evaluation_review', 'export']), resource: z.string().min(1).max(120), reason }),
  z.object({ action: z.literal('decide'), id: z.uuid(), approved: z.boolean(), reason }),
  z.object({ action: z.literal('export'), id: z.uuid() }),
  z.object({ action: z.literal('revokeDevice'), id: z.uuid(), reason }),
  z.object({ action: z.literal('reviewSignal'), id: z.uuid(), stage: z.enum(['senal', 'escalado', 'confirmado', 'descartado']), reason }),
  z.object({ action: z.literal('resumeProvider') }),
  z.object({ action: z.literal('teacherSave'), id: z.uuid().nullable(), name: z.string().trim().min(2).max(120), persona: z.string().max(2000), instructions: z.string().max(8000), model: z.string().trim().max(120).regex(/^[A-Za-z0-9._:/@-]*$/), enabled: z.boolean(), reason }),
  z.object({ action: z.literal('teacherAssign'), agent: z.uuid(), subject: z.string().max(120), country: z.enum(['', 'AR', 'BR', 'CL', 'CO', 'MX', 'SV']), level: z.enum(['', 'primaria', 'secundaria', 'universidad']), priority: z.number().int().min(0).max(100), reason }),
  z.object({ action: z.literal('teacherUnassign'), id: z.uuid(), reason }),
  z.object({ action: z.literal('teacherProvider'), agent: z.uuid(), provider: z.uuid().nullable(), model: z.string().trim().max(120).regex(/^[A-Za-z0-9._:/@-]*$/), reason }),
  z.object({ action: z.literal('providerDelete'), id: z.uuid(), reason }),
]);
export type AdminAction = z.infer<typeof actions>;
export const adminAction = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => actions.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const result = await (async () => {
      switch (data.action) {
        case 'staff': return db.rpc('admin_staff_save', { _email: data.email, _permissions: data.permissions, _enabled: data.enabled, _reason: data.reason });
        case 'revokeStaff': return db.rpc('admin_revoke_staff', { _user: data.id, _reason: data.reason });
        case 'provider': return db.rpc('admin_provider_configure', { _kind: data.kind, _model: data.model, _base_url: data.baseUrl, _deployment: data.deployment, _api_version: data.apiVersion, _enabled: data.enabled, _reason: data.reason });
        case 'request': return db.rpc('admin_request', { _kind: data.kind, _resource: data.resource, _reason: data.reason });
        case 'decide': return db.rpc('admin_decide', { _id: data.id, _approved: data.approved, _note: data.reason });
        case 'export': return db.rpc('admin_export', { _request: data.id });
        case 'revokeDevice': return db.rpc('admin_device_revoke', { _id: data.id, _reason: data.reason });
        case 'reviewSignal': return db.rpc('safety_review', { _id: data.id, _stage: data.stage, _note: data.reason });
        case 'resumeProvider': return db.rpc('ai_provider_resume');
        case 'teacherSave': return db.rpc('admin_teacher_save', { _id: data.id as string, _name: data.name, _persona: data.persona, _instructions: data.instructions, _model: data.model, _enabled: data.enabled, _reason: data.reason });
        case 'teacherAssign': return db.rpc('admin_teacher_assign', { _agent: data.agent, _subject: data.subject, _country: data.country, _level: (data.level || null) as never, _priority: data.priority, _reason: data.reason });
        case 'teacherProvider': return db.rpc('admin_teacher_set_provider', { _agent: data.agent, _provider: data.provider as string, _model: data.model, _reason: data.reason });
        case 'providerDelete': return db.rpc('admin_ai_provider_delete', { _id: data.id, _reason: data.reason });
        case 'teacherUnassign': return db.rpc('admin_teacher_unassign', { _id: data.id, _reason: data.reason });
      }
    })();
    if (result.error) throw new Error(result.error.message);
    return { ok: true, result: result.data };
  });

export const adminProviderStatus = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const permission = await context.supabase.rpc('admin_require', { _permission: 'providers' });
  if (permission.error) throw new Error('Acceso denegado');
  const { loadProviderSettings, PROVIDER_SECRET } = await import('../ai-teacher/provider-config.server');
  const s = await loadProviderSettings(context.supabase);
  const keys = Object.fromEntries(Object.entries(PROVIDER_SECRET).map(([k, name]) => [k, Boolean(process.env[name])])) as Record<string, boolean>;
  return { ...s, configured: keys[s.kind] ?? false, keys };
});

export const adminTestProvider = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const permission = await context.supabase.rpc('admin_require', { _permission: 'providers' });
  if (permission.error) throw new Error('Acceso denegado');
  const { loadProviderSettings, providerKey } = await import('../ai-teacher/provider-config.server');
  const settings = await loadProviderSettings(context.supabase);
  const key = providerKey(settings);
  if (!key) throw new Error('Falta la clave de API de este proveedor en el servidor.');
  const { lovableProvider } = await import('../ai-teacher/lovable-provider.server');
  let ok = false; let detail = '';
  try {
    const result = await lovableProvider(key, settings.model, settings).generate('Prueba técnica de conexión sin datos personales. Devuelve reply="OK" y signal sin riesgo.', [{ role: 'user', content: 'Prueba de conexión.' }], AbortSignal.timeout(30000));
    ok = Boolean(result.output.reply);
  } catch (e) { const st = (e as { status?: number }).status; detail = st ? `código ${st}` : 'sin respuesta'; }
  const logged = await context.supabase.rpc('audit', { _action: 'provider_connection_test', _resource: settings.kind, _reason: ok ? 'Conexión verificada' : 'Conexión fallida o agotó tiempo' });
  if (logged.error) throw new Error('No se pudo registrar la prueba');
  return { ok, detail };
});
// Profesores IA, asignaciones y contratos por materia (lectura con RLS del personal autorizado).
export const adminTeachers = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const permission = await context.supabase.rpc('admin_require', { _permission: 'providers' });
  if (permission.error) throw new Error('Acceso denegado');
  const [agents, assignments, subjects] = await Promise.all([
    context.supabase.from('ai_teacher_agents').select('id,name,persona,instructions,model,enabled,provider_id,updated_at').order('name'),
    context.supabase.from('ai_teacher_assignments').select('id,agent_id,subject_stable_key,country,level,priority').order('created_at'),
    context.supabase.from('subjects').select('stable_key,name,level,grade').eq('status', 'published').order('name').range(0, 1999),
  ]);
  const err = agents.error ?? assignments.error ?? subjects.error;
  if (err) throw new Error(err.message);
  return { agents: agents.data ?? [], assignments: assignments.data ?? [], subjects: subjects.data ?? [] };
});

export const adminTeacherContract = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ subject: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const permission = await context.supabase.rpc('admin_require', { _permission: 'providers' });
    if (permission.error) throw new Error('Acceso denegado');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const r = await supabaseAdmin.from('subject_contracts').select('version,status,fields,created_at').eq('subject_stable_key', data.subject).order('version', { ascending: false });
    if (r.error) throw new Error(r.error.message);
    return { contracts: r.data.map(c => ({ ...c, fields: JSON.stringify(c.fields, null, 2) })) };
  });

// Proveedores de IA administrables: la clave se escribe en el panel, se cifra en el servidor y nunca vuelve al navegador.
const providerInput = z.object({ id: z.uuid().nullable(), name: z.string().trim().min(2).max(80), kind: z.enum(['lovable', 'openai', 'openai_compatible']), baseUrl: z.string().trim().max(500).refine(v => v === '' || /^https:\/\/\S+$/.test(v), 'La URL base debe empezar con https://'), model: z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9._:/@-]+$/), deployment: z.string().trim().max(120).regex(/^[A-Za-z0-9._-]*$/), apiVersion: z.string().trim().max(40).regex(/^[A-Za-z0-9._-]*$/), apiKey: z.string().trim().max(4000), enabled: z.boolean(), isDefault: z.boolean(), reason });
export const adminProviders = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const permission = await context.supabase.rpc('admin_require', { _permission: 'providers' });
  if (permission.error) throw new Error('Acceso denegado');
  const r = await context.supabase.from('ai_providers').select('id,name,kind,base_url,model,deployment,api_version,enabled,is_default,updated_at').order('created_at');
  if (r.error) throw new Error(r.error.message);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const k = await supabaseAdmin.from('ai_provider_keys').select('provider_id');
  const withKey = new Set((k.data ?? []).map(x => x.provider_id));
  return { providers: (r.data ?? []).map(p => ({ ...p, hasKey: withKey.has(p.id) || (p.kind === 'lovable' && Boolean(process.env['LOVABLE_API_KEY'])) })) };
});
export const adminProviderSave = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => providerInput.parse(input))
  .handler(async ({ data, context }) => {
    if (data.kind === 'openai_compatible' && !data.baseUrl) throw new Error('La URL base es obligatoria para un proveedor compatible.');
    const saved = await context.supabase.rpc('admin_ai_provider_save', { _id: data.id as string, _name: data.name, _kind: data.kind, _base_url: data.baseUrl, _model: data.model, _deployment: data.deployment, _api_version: data.apiVersion, _enabled: data.enabled, _is_default: data.isDefault, _reason: data.reason });
    if (saved.error) throw new Error(saved.error.message);
    const id = saved.data as string;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if (data.apiKey) {
      const { encryptProviderKey } = await import('../ai-teacher/provider-keys.server');
      const w = await supabaseAdmin.from('ai_provider_keys').upsert({ provider_id: id, ciphertext: await encryptProviderKey(data.apiKey), updated_at: new Date().toISOString() });
      if (w.error) throw new Error('No se pudo guardar la clave cifrada.');
    } else if (data.kind !== 'lovable') {
      const k = await supabaseAdmin.from('ai_provider_keys').select('provider_id').eq('provider_id', id).maybeSingle();
      if (!k.data) throw new Error('Proveedor guardado, pero falta la clave de API.');
    }
    return { id };
  });
export const adminProviderTestOne = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const permission = await context.supabase.rpc('admin_require', { _permission: 'providers' });
    if (permission.error) throw new Error('Acceso denegado');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { resolveProvider } = await import('../ai-teacher/provider-config.server');
    const p = await resolveProvider(supabaseAdmin, data.id);
    if (p.providerId !== data.id) return { ok: false, detail: 'proveedor desactivado' };
    if (!p.key) return { ok: false, detail: 'falta la clave' };
    const { lovableProvider } = await import('../ai-teacher/lovable-provider.server');
    try {
      const r = await lovableProvider(p.key, p.settings.model, p.settings).generate('Prueba técnica de conexión sin datos personales. Devuelve reply="OK" y signal sin riesgo.', [{ role: 'user', content: 'Prueba de conexión.' }], AbortSignal.timeout(30000));
      return { ok: Boolean(r.output.reply), detail: '' };
    } catch (e) { const st = (e as { status?: number }).status; return { ok: false, detail: (st ? `código ${st}: ` : '') + (e instanceof Error ? e.message.slice(0, 200) : '') }; }
  });
