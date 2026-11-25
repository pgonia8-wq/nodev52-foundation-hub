import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { TeacherReply } from '../../../contracts/v1/ai-teacher';

type Input = { studentId: string; subjectKey: string; sessionId: string | null; history: unknown; message: unknown };

export const askTeacher = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: Input) => d)
  .handler(async ({ data, context }): Promise<TeacherReply> => {
    const { runClassroom } = await import('./classroom.server');
    return runClassroom(data, context);
  });

export const closeWorkday = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { studentId: string; timezone: string }) => data)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc('close_student_workday', { _student: data.studentId, _timezone: data.timezone });
    if (error) throw new Error(error.message);
    return result;
  });

export const resumeAi = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { error } = await context.supabase.rpc('ai_provider_resume');
  if (error) throw new Error(error.message);
  return { ok: true };
});

export const reviewSignal = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; stage: string; note: string }) => d)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('safety_review', { _id: data.id, _stage: data.stage, _note: data.note });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
