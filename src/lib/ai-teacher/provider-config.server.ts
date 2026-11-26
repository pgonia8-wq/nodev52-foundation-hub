import { createOpenAI } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createLovableAiGatewayRunIdFetch } from './run-id.server';

export type ProviderKind = 'lovable' | 'openai' | 'openai_compatible';
export type ProviderSettings = { kind: ProviderKind; model: string; baseUrl: string | null; deployment: string | null; apiVersion: string | null; enabled: boolean };
/** Nombre del secreto de servidor por tipo; la clave nunca vive en la base de datos. */
export const PROVIDER_SECRET: Record<ProviderKind, string> = { lovable: 'LOVABLE_API_KEY', openai: 'OPENAI_API_KEY', openai_compatible: 'OPENAI_COMPATIBLE_API_KEY' };
export const DEFAULT_SETTINGS: ProviderSettings = { kind: 'lovable', model: 'openai/gpt-6.1-sol', baseUrl: null, deployment: null, apiVersion: null, enabled: true };

export async function loadProviderSettings(db: SupabaseClient): Promise<ProviderSettings> {
  const { data, error } = await db.from('admin_provider_config').select('kind,teacher_model,base_url,deployment,api_version,enabled').eq('provider', 'lovable').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_SETTINGS;
  return { kind: data.kind as ProviderKind, model: data.teacher_model, baseUrl: data.base_url, deployment: data.deployment, apiVersion: data.api_version, enabled: data.enabled };
}

export function providerKey(s: ProviderSettings) { return process.env[PROVIDER_SECRET[s.kind]] ?? null; }

/** Construye URL base: OpenAI, compatible genérico o estilo Azure (deployment + api-version). */
export function resolveEndpoint(s: ProviderSettings) {
  if (s.kind === 'lovable') return { baseURL: 'https://ai.gateway.lovable.dev/v1', query: '' };
  if (s.kind === 'openai') return { baseURL: 'https://api.openai.com/v1', query: '' };
  const base = (s.baseUrl ?? '').replace(/\/+$/, '');
  const baseURL = s.deployment ? `${base}/openai/deployments/${encodeURIComponent(s.deployment)}` : base;
  return { baseURL, query: s.apiVersion ? `api-version=${encodeURIComponent(s.apiVersion)}` : '' };
}

/** Modelo listo para el SDK. `onResponse` permite al llamador inspeccionar estado HTTP. */
export function buildModel(s: ProviderSettings, key: string, model: string, onResponse?: (r: Response) => Promise<void> | void): { model: LanguageModel; runId: () => string | undefined; usesResponses: boolean } {
  const { baseURL, query } = resolveEndpoint(s);
  const correlation = createLovableAiGatewayRunIdFetch();
  const base: typeof fetch = s.kind === 'lovable' ? correlation.fetch : fetch;
  const wrapped = (async (input: RequestInfo | URL, init?: RequestInit) => {
    let url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (query) url += (url.includes('?') ? '&' : '?') + query;
    const r = await base(url, init); await onResponse?.(r); return r;
  }) as typeof fetch;
  const headers: Record<string, string> = s.kind === 'lovable' ? { 'Lovable-API-Key': key, 'X-Lovable-AIG-SDK': 'vercel-ai-sdk' } : s.deployment ? { 'api-key': key } : {};
  const p = createOpenAI({ baseURL, apiKey: key, headers, fetch: wrapped });
  const usesResponses = s.kind === 'lovable' && model.startsWith('openai/');
  return { model: usesResponses ? p.responses(model) : p.chat(s.kind === 'openai_compatible' && s.deployment ? s.deployment : model), runId: correlation.getRunId, usesResponses };
}

export type ResolvedProvider = { settings: ProviderSettings; key: string | null; providerId: string | null; name: string };
/**
 * Resuelve el proveedor real para una llamada: el del profesor (si tiene uno activo),
 * si no el predeterminado del panel y, por último, la configuración heredada con secreto del servidor.
 * El cambio de proveedor/modelo no toca la memoria del alumno (vive cifrada en su dispositivo por materia).
 */
export async function resolveProvider(db: SupabaseClient, preferredId: string | null = null, modelOverride: string | null = null): Promise<ResolvedProvider> {
  const q = db.from('ai_providers').select('id,name,kind,base_url,model,deployment,api_version,enabled,is_default').eq('enabled', true);
  const { data: rows, error } = await q;
  if (error) throw new Error(error.message);
  const own = preferredId ? rows?.find(r => r.id === preferredId) : undefined;
  const row = own ?? rows?.find(r => r.is_default);
  if (row) {
    // El modelo propio del profesor solo se aplica a su propio proveedor (o a Lovable AI).
    const useOverride = Boolean(modelOverride) && (Boolean(own) || row.kind === 'lovable');
    const settings: ProviderSettings = { kind: row.kind as ProviderKind, model: useOverride ? modelOverride! : row.model, baseUrl: row.base_url, deployment: row.deployment, apiVersion: row.api_version, enabled: true };
    let key: string | null = null;
    const k = await db.from('ai_provider_keys').select('ciphertext').eq('provider_id', row.id).maybeSingle();
    if (k.data?.ciphertext) { const { decryptProviderKey } = await import('./provider-keys.server'); key = await decryptProviderKey(k.data.ciphertext); }
    else if (row.kind === 'lovable') key = process.env['LOVABLE_API_KEY'] ?? null;
    return { settings, key, providerId: row.id, name: row.name };
  }
  const legacy = await loadProviderSettings(db);
  const settings = modelOverride && legacy.kind === 'lovable' ? { ...legacy, model: modelOverride } : legacy;
  return { settings, key: providerKey(legacy), providerId: null, name: legacy.kind };
}
