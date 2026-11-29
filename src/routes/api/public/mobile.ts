import { createFileRoute } from "@tanstack/react-router";
import { authenticateClassroom } from "@/lib/ai-teacher/request-auth.server";

/** API para la app nativa (Android/iOS): mismas reglas que las funciones web; la sesión se verifica con el token del usuario y RLS aplica como él. */
export const Route = createFileRoute("/api/public/mobile")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ctx = await authenticateClassroom(request);
        if (!ctx) return Response.json({ message: "Inicia sesión." }, { status: 401 });
        let body: Record<string, unknown>;
        try {
          const raw = await request.text();
          if (raw.length > 4_000_000) throw new Error();
          body = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          return Response.json({ message: "Solicitud no válida." }, { status: 400 });
        }
        try {
          const m = await import("@/lib/evaluation/engine.server");
          switch (body["action"]) {
            case "due":
              return Response.json(await m.dueAssessments(ctx.supabase, ctx.userId));
            case "start":
              return Response.json(
                await m.startAssessment(ctx.supabase, ctx.userId, {
                  studentId: String(body["studentId"]),
                  subjectKey: String(body["subjectKey"]),
                }),
              );
            case "hint":
              return Response.json(
                await m.assessmentHint(ctx.supabase, {
                  assessmentId: String(body["assessmentId"]),
                  index: Math.max(0, Math.floor(Number(body["index"]))),
                  partial: String(body["partial"] ?? ""),
                }),
              );
            case "ack":
              return Response.json(
                await m.acknowledge(
                  ctx.supabase,
                  body["ticket"] as import("@/lib/evaluation/local-protocol.server").Ticket,
                ),
              );
            case "submit": {
              const answers = body["answers"];
              if (!Array.isArray(answers) || answers.length > 20)
                throw new Error("respuestas_invalidas");
              const adult = Array.isArray(body["adultAided"])
                ? (body["adultAided"] as unknown[]).map(Boolean)
                : [];
              return Response.json(
                await m.submitAssessment(ctx.supabase, ctx.userId, {
                  assessmentId: String(body["assessmentId"]),
                  answers: answers.map((x) => String(x).slice(0, 2000)),
                  adultAided: adult,
                  protocol: Number(body["protocol"]),
                  previous: typeof body["previous"] === "string" ? body["previous"] : null,
                }),
                { headers: { "Cache-Control": "no-store" } },
              );
            }
            case "close_workday": {
              const { data, error } = await ctx.supabase.rpc("close_student_workday", {
                _student: String(body["studentId"]),
                _timezone: String(body["timezone"] ?? "UTC"),
              });
              if (error) throw new Error(error.message);
              return Response.json(data);
            }
            case "safety_review": {
              const { error } = await ctx.supabase.rpc("safety_review", {
                _id: String(body["id"]),
                _stage: String(body["stage"]) as never,
                _note: String(body["note"] ?? ""),
              });
              if (error) throw new Error(error.message);
              return Response.json({ ok: true });
            }
            default:
              return Response.json({ message: "Acción desconocida." }, { status: 400 });
          }
        } catch (e) {
          return Response.json(
            { message: e instanceof Error ? e.message : "error" },
            { status: 422 },
          );
        }
      },
    },
  },
});
