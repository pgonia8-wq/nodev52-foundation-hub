import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const dueAssessmentsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const m = await import("./engine.server");
    return m.dueAssessments(context.supabase, context.userId);
  });

/** El tipo lo decide el servidor según el calendario obligatorio; el alumno no elige. */
export const startAssessmentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { studentId: string; subjectKey: string }) => ({
    studentId: String(d.studentId),
    subjectKey: String(d.subjectKey),
  }))
  .handler(async ({ data, context }) => {
    const m = await import("./engine.server");
    return m.startAssessment(context.supabase, context.userId, data);
  });

export const hintFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { assessmentId: string; index: number; partial: string }) => ({
    assessmentId: String(d.assessmentId),
    index: Math.max(0, Math.floor(Number(d.index))),
    partial: String(d.partial ?? ""),
  }))
  .handler(async ({ data, context }) => {
    const m = await import("./engine.server");
    return m.assessmentHint(context.supabase, data);
  });

/** La ayuda de la IA la marca el servidor; la de un adulto solo cuenta si la marca un tutor desde su cuenta. */
export const submitAssessmentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      assessmentId: string;
      answers: string[];
      adultAided: boolean[];
      previous: string | null;
      protocol: number;
    }) => {
      if (!Array.isArray(d.answers) || d.answers.length > 20)
        throw new Error("respuestas_invalidas");
      return {
        previous: d.previous,
        protocol: d.protocol,
        assessmentId: String(d.assessmentId),
        answers: d.answers.map((x) => String(x).slice(0, 2000)),
        adultAided: (d.adultAided ?? []).map(Boolean),
      };
    },
  )
  .handler(async ({ data, context }) => {
    const m = await import("./engine.server");
    return m.submitAssessment(context.supabase, context.userId, data);
  });

export const ackFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((t: import("./local-protocol.server").Ticket) => t)
  .handler(async ({ data, context }) =>
    (await import("./engine.server")).acknowledge(context.supabase, data),
  );
