import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Kind } from './engine.server';

export const startAssessmentFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { studentId: string; subjectKey: string; kind: Kind }) => {
    if (!['diagnostic', 'weekly', 'monthly', 'semester', 'annual'].includes(d.kind)) throw new Error('tipo_invalido');
    return d;
  })
  .handler(async ({ data, context }) => { const m = await import('./engine.server'); return m.startAssessment(context.supabase, data); });

export const submitAssessmentFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { assessmentId: string; answers: string[]; aided: boolean[] }) => {
    if (!Array.isArray(d.answers) || d.answers.length > 20) throw new Error('respuestas_invalidas');
    return { ...d, answers: d.answers.map((x) => String(x).slice(0, 2000)) };
  })
  .handler(async ({ data, context }) => { const m = await import('./engine.server'); return m.submitAssessment(context.supabase, data); });
