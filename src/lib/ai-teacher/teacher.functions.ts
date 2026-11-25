import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { TeacherReply } from '../../../contracts/v1/ai-teacher';
import { buildInstructions, codeFromDbError, codeFromStatus, errorMessages, retryable, toProviderMessages, validateInput } from '../../../backend/ai-teacher/policy';
import { ProviderError } from '../../../backend/ai-teacher/provider';

type Input = { studentId: string; subjectKey: string; sessionId: string | null; history: unknown; message: unknown };
const REFUSAL = 'Solo puedo ayudarte con esta materia. ¿Qué tema de la materia quieres trabajar?';
const uuid = /^[0-9a-f-]{36}$/i;

export const askTeacher = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: Input) => d)
  .handler(async ({ data, context }): Promise<TeacherReply> => {
    const fail = (code: keyof typeof errorMessages): TeacherReply => ({ ok: false, code, message: errorMessages[code] });
    const input = validateInput(data.message, data.history);
    if (!input || !uuid.test(data.studentId) || typeof data.subjectKey !== 'string' || (data.sessionId !== null && !uuid.test(data.sessionId))) return fail('entrada_invalida');
    // Orquestador: usuario, acceso, inscripción, nivel, suscripción y sesión se validan en la base, nunca en el prompt.
    const { data: scope, error } = await context.supabase.rpc('ai_session', { _student: data.studentId, _subject: data.subjectKey, ...(data.sessionId ? { _session: data.sessionId } : {}) });
    if (error || !scope) return fail(codeFromDbError(error?.message ?? ''));
    const s = scope as { classroom_id: string; session_id: string; access_mode: 'suscripcion' | 'prueba_personal'; subject_name: string; level: string; grade: string; country: string; locale: string; is_minor: boolean; age: number };
    const key = process.env['LOVABLE_API_KEY'];
    if (!key) return fail('error_interno');
    const { lovableProvider } = await import('./lovable-provider.server');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const provider = lovableProvider(key);
    const instructions = buildInstructions({ subjectName: s.subject_name, level: s.level, grade: s.grade, country: s.country, locale: s.locale, isMinor: s.is_minor, age: s.age });
    const started = Date.now();
    const log = (row: Record<string, unknown>) => supabaseAdmin.from('ai_request_log').insert({ session_id: s.session_id, user_id: context.userId, provider: provider.name, model: provider.model, latency_ms: Date.now() - started, ...row } as never).select('id').single();
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await provider.generate(instructions, toProviderMessages(input.history, input.message));
        const { data: logRow } = await log({ status: 'ok', run_id: r.runId ?? null, input_tokens: r.inputTokens ?? null, output_tokens: r.outputTokens ?? null });
        let signalRecorded = false;
        if (r.output.signal.kind !== 'ninguna') {
          // Análisis inicial IA = "sospecha"; sin texto del estudiante (política de evidencias pendiente).
          const { error: se } = await supabaseAdmin.from('safety_signals').insert({ classroom_id: s.classroom_id, session_id: s.session_id, request_id: logRow?.id ?? null, kind: r.output.signal.kind, ai_analysis: r.output.signal.rationale.slice(0, 1000) });
          signalRecorded = !se;
        }
        return { ok: true, sessionId: s.session_id, classroomId: s.classroom_id, reply: r.refused ? REFUSAL : r.output.reply, accessMode: s.access_mode, signalRecorded };
      } catch (e) {
        const status = e instanceof ProviderError ? e.status : 500;
        if (attempt < 1 && retryable(status)) { await new Promise((res) => setTimeout(res, 1500 + Math.random() * 1000)); continue; }
        await log({ status: 'error', error_code: String(status) });
        console.error('teacher provider', status, e instanceof Error ? e.message : e);
        return fail(codeFromStatus(status));
      }
    }
  });

export const reviewSignal = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; stage: string; note: string }) => d)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('safety_review', { _id: data.id, _stage: data.stage, _note: data.note });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
