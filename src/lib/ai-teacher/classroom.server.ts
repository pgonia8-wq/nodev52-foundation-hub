import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { TeacherReply } from '../../../contracts/v1/ai-teacher';
import { buildInstructions, codeFromDbError, codeFromStatus, errorMessages, retryable, toProviderMessages, validateInput } from '../../../backend/ai-teacher/policy';
import { ProviderError } from '../../../backend/ai-teacher/provider';
import { initialSafety, emergencyReply, SAFETY_POLICY_VERSION } from '../../../backend/ai-teacher/safety';
import { normalizeMemory } from '../../../backend/ai-teacher/memory';
import { lovableProvider } from './lovable-provider.server';
import { loadProviderSettings, resolveProvider } from './provider-config.server';
import { agentInstructions, pickTeacher, type TeacherAgent, type TeacherAssignment } from '../../../backend/ai-teacher/agents';
import { visualInstructions } from '../../../backend/curriculum/early-primary';

export type ClassroomInput = { studentId: string; subjectKey: string; sessionId: string | null; history: unknown; message: unknown; memory?: unknown };
type Scope = { classroom_id: string; session_id: string; access_mode: 'suscripcion' | 'prueba_personal' | 'acceso_total'; superuser?: boolean; subject_name: string; level: string; grade: string; country: string; locale: string; is_minor: boolean; age: number; program: string };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function runClassroom(data: ClassroomInput, context: { supabase: SupabaseClient<Database>; userId: string }, signal?: AbortSignal, onPartial?: (reply: string) => void): Promise<TeacherReply> {
  const fail = (code: keyof typeof errorMessages, message = errorMessages[code]): TeacherReply => ({ ok: false, code, message });
  const input = validateInput(data.message, data.history);
  if (!input || !uuid.test(data.studentId) || typeof data.subjectKey !== 'string' || data.subjectKey.length > 120 || (data.sessionId !== null && !uuid.test(data.sessionId))) return fail('entrada_invalida');
  const { data: scope, error } = await context.supabase.rpc('ai_session', { _student: data.studentId, _subject: data.subjectKey, ...(data.sessionId ? { _session: data.sessionId } : {}) });
  if (error || !scope) { if (error) console.error('ai_session', error.code, error.message); return fail(codeFromDbError(error?.message ?? '')); }
  const s = scope as unknown as Scope;
  // Acceso ya verificado: operaciones privilegiadas únicamente para metadata/seguridad.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  let assessmentDue: string | null = null;
  {
    const { requiredAssessment } = await import('../../../backend/evaluation/schedule');
    const { data: h } = await supabaseAdmin.from('assessments').select('kind,status,scored_at').eq('student_id', data.studentId).eq('subject_stable_key', data.subjectKey);
    const pending = requiredAssessment(true, (h ?? []).map((x) => ({ kind: x.kind as never, status: x.status, scoredAt: x.scored_at })), new Date());
    // La cuenta de acceso total (pruebas del propietario) no se bloquea; recibe el aviso en la respuesta.
    if (pending && !s.superuser) return fail('evaluacion_pendiente');
    if (pending) assessmentDue = pending;
  }
  const started = Date.now();
  let paused = false; try { paused = !(await loadProviderSettings(supabaseAdmin)).enabled; } catch { return fail('error_interno'); }
  const [agentsQ, assignQ] = await Promise.all([supabaseAdmin.from('ai_teacher_agents').select('id,name,persona,instructions,model,enabled,provider_id').eq('enabled', true), supabaseAdmin.from('ai_teacher_assignments').select('agent_id,subject_stable_key,country,level,priority')]);
  if (agentsQ.error || assignQ.error) return fail('error_interno');
  const agent = pickTeacher((agentsQ.data ?? []) as TeacherAgent[], (assignQ.data ?? []) as TeacherAssignment[], { subject: data.subjectKey, country: s.country, level: s.level });
  let resolved; try { resolved = await resolveProvider(supabaseAdmin, (agent as (TeacherAgent & { provider_id?: string | null }) | null)?.provider_id ?? null, agent?.model ?? null); } catch { return fail('error_interno', 'No se pudo leer el proveedor de IA configurado.'); }
  const settings = resolved.settings;
  const teacherModel = settings.model;
  const log = async (row: Record<string, unknown>) => {
    const r = await supabaseAdmin.from('ai_request_log').insert({ session_id: s.session_id, user_id: context.userId, provider: settings.kind, model: teacherModel, latency_ms: Date.now() - started, ...row } as never).select('id').single();
    if (r.error) throw new ProviderError(500, 'No se pudo registrar la solicitud de forma segura.');
    return r.data.id;
  };
  const recordSignal = async (kind: 'posible_peligro' | 'fuera_de_programa', priority: 'revision' | 'emergencia', requestId: string | null) => {
    const { error: e } = await supabaseAdmin.from('safety_signals').insert({ classroom_id: s.classroom_id, session_id: s.session_id, request_id: requestId, kind, priority, policy_version: SAFETY_POLICY_VERSION, ai_analysis: kind === 'fuera_de_programa' ? 'Solicitud fuera del contrato académico; requiere revisión si corresponde.' : priority === 'emergencia' ? 'Alerta preventiva de posible peligro inmediato. No constituye un hecho confirmado.' : 'Indicios de riesgo sin inminencia confirmada; requiere revisión humana.' });
    if (e) throw new ProviderError(500, 'No se pudo registrar la alerta. Busca ayuda local inmediata si hay peligro.');
  };
  const success = (reply: string, signalRecorded: boolean): TeacherReply => ({ ok: true, sessionId: s.session_id, classroomId: s.classroom_id, reply, accessMode: s.access_mode, signalRecorded, ...(assessmentDue ? { assessmentDue } : {}) });
  // Emergencia preventiva independiente del proveedor, incluso si no hay créditos.
  if (initialSafety(input.message) === 'emergencia') {
    try { await recordSignal('posible_peligro', 'emergencia', null); await log({ status: 'ok', error_code: 'preventive_emergency' }); return success(emergencyReply(s.locale), true); }
    catch (e) { return fail('error_interno', e instanceof Error ? e.message : errorMessages.error_interno); }
  }
  if (paused) return fail('proveedor_no_disponible', 'El servicio docente está pausado por administración.');
  const { data: block, error: blockError } = await supabaseAdmin.from('ai_provider_state').select('*').eq('provider', 'lovable').maybeSingle();
  if (blockError) return fail('error_interno');
  if (block?.blocked_status) return fail(codeFromStatus(block.blocked_status), block.blocked_message ?? errorMessages.proveedor_no_disponible);
  const key = resolved.key;
  if (!key) return fail('error_interno', 'Falta la clave del proveedor de IA configurado.');
  const { data: contractRows } = await supabaseAdmin.from('subject_contracts').select('status,version,fields').eq('subject_stable_key', data.subjectKey).neq('status', 'retired').order('version', { ascending: false }).limit(5);
  const contract = (contractRows ?? []).find(c => c.status === 'published') ?? (contractRows ?? []).find(c => typeof (c.fields as Record<string, unknown>)?.['PROPOSITO'] === 'string');
  const contractText = contractForPrompt(contract?.fields);
  const memory = normalizeMemory(data.memory);
  const instructions = buildInstructions({ subjectName: s.subject_name, level: s.level, grade: s.grade, country: s.country, locale: s.locale, isMinor: s.is_minor, age: s.age, program: s.program, objective: memory.objective, lastTopic: memory.lastTopic }) + (contractText ? '\n' + contractText : '') + (agent ? '\n' + agentInstructions(agent) : '') + '\n' + visualInstructions(data.subjectKey, memory.visual, s.locale);
  const provider = lovableProvider(key, teacherModel, settings);
  let emitted = false;
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await provider.generate(instructions, toProviderMessages(input.history, input.message), signal, (reply) => { emitted = true; onPartial?.(reply); });
      const requestId = await log({ status: 'ok', run_id: r.runId ?? null, input_tokens: r.inputTokens ?? null, output_tokens: r.outputTokens ?? null });
      const kind = r.output.signal.kind;
      if (kind !== 'ninguna') await recordSignal(kind, r.output.signal.priority === 'emergencia' ? 'emergencia' : 'revision', requestId);
      const reply = kind === 'fuera_de_programa' || r.refused ? (s.locale === 'pt-BR' ? 'Só posso trabalhar esta matéria. Vamos voltar à atividade da aula.' : 'Solo puedo trabajar esta materia. Volvamos a la actividad del aula.') : r.output.signal.priority === 'emergencia' ? emergencyReply(s.locale) : r.output.reply;
      return success(reply, kind !== 'ninguna');
    } catch (e) {
      const status = e instanceof ProviderError ? e.status : signal?.aborted ? 499 : 500;
      const message = e instanceof ProviderError ? e.message : errorMessages.error_interno;
      if (status === 402 || status === 403 || status === 404) {
        const { error: stateError } = await supabaseAdmin.from('ai_provider_state').upsert({ provider: 'lovable', blocked_status: status, blocked_message: message, blocked_type: 'terminal_gateway', blocked_at: new Date().toISOString() });
        if (stateError) return fail('error_interno', 'No se pudo conservar la pausa del servicio.');
      }
      // No repetir después de emitir texto ni al detener; backoff solo para transitorios.
      if (attempt < 1 && !emitted && !signal?.aborted && retryable(status)) { await new Promise<void>((resolve) => { const timer = setTimeout(resolve, 1800 + Math.random() * 700); signal?.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true }); }); if (!signal?.aborted) continue; }
      try { await log({ status: status === 499 ? 'cancelled' : 'error', error_code: String(status) }); } catch { /* La respuesta sigue fallando de forma segura. */ }
      return fail(codeFromStatus(status), message);
    }
  }
}
/** Contrato operativo de la materia, siempre subordinado a las reglas base de NODEV52. */
export function contractForPrompt(fields: unknown): string {
  if (!fields || typeof fields !== 'object') return '';
  const f = fields as Record<string, unknown>;
  const keys = ['PROPOSITO', 'ALCANCE', 'LIMITES', 'RESULTADOS_DE_APRENDIZAJE', 'UNIDADES_Y_SUBTEMAS', 'PRERREQUISITOS', 'METODO_DE_ENSENANZA', 'REGLAS_DE_RECUPERACION_PUNTUAL', 'RESTRICCIONES_PROFESIONALES'];
  const parts = keys.filter(k => typeof f[k] === 'string' && (f[k] as string).trim()).map(k => `${k}:\n${(f[k] as string).slice(0, 2500)}`);
  return parts.length ? `Contrato operativo de esta materia (subordinado a todas las reglas anteriores):\n${parts.join('\n')}` : '';
}
