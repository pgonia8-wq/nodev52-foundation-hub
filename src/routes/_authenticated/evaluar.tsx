import { deliver } from "@/lib/evaluation/local-client";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { Button } from "@/components/ui/button";
import { dueAssessmentsFn, startAssessmentFn, hintFn } from "@/lib/evaluation/evaluation.functions";
import { MicButton, SpeakButton } from "@/lib/voice/VoiceControls";

export const Route = createFileRoute("/_authenticated/evaluar")({
  head: () =>
    protoHead(
      "Evaluaciones obligatorias",
      "Diagnóstico y evaluaciones periódicas obligatorias de NODEV52, por materia, corregidas por un motor independiente del profesor.",
    ),
  component: Page,
});
const kindLabel: Record<string, string> = {
  diagnostic: "Diagnóstico",
  weekly: "Semanal",
  monthly: "Mensual",
  semester: "Semestral",
  annual: "Anual",
};
type Q = { competency: string; prompt: string };
type Active = {
  id: string;
  kind: string;
  studentId: string;
  subjectKey: string;
  questions: Q[];
  adultCanMark: boolean;
};

function Page() {
  const [key, setKey] = useState("");
  const due = useQuery({ queryKey: ["due-assessments"], queryFn: () => dueAssessmentsFn() });
  const [a, setA] = useState<Active | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [adult, setAdult] = useState<boolean[]>([]);
  const [hints, setHints] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ grade: number | null; recovery: string[] } | null>(null);
  async function start(studentId: string, subjectKey: string) {
    setBusy(true);
    setErr("");
    setDone(null);
    try {
      const r = await startAssessmentFn({ data: { studentId, subjectKey } });
      const qs = (r.instrument as { questions: Q[] }).questions;
      setA({
        id: r.id,
        kind: r.kind,
        studentId,
        subjectKey,
        questions: qs,
        adultCanMark: r.adultCanMark,
      });
      setAnswers(qs.map(() => ""));
      setAdult(qs.map(() => false));
      setHints({});
    } catch (e) {
      setErr(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  async function hint(i: number) {
    if (!a) return;
    setBusy(true);
    try {
      const r = await hintFn({ data: { assessmentId: a.id, index: i, partial: answers[i] ?? "" } });
      setHints({ ...hints, [i]: r.hint });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!a) return;
    setBusy(true);
    setErr("");
    try {
      const r = {
        result: await deliver(
          { assessmentId: a.id, answers, adultAided: adult },
          a.studentId,
          a.subjectKey,
          key,
        ),
      };
      setDone({ grade: r.result.grade, recovery: r.result.recovery });
      setA(null);
      void due.refetch();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AppShell title="Evaluaciones" back prototype={false}>
      {!a && (
        <Card>
          <h2 className="font-semibold">Evaluaciones obligatorias</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            El diagnóstico se hace al comenzar cada materia contratada; luego las semanales,
            mensuales, semestrales y anuales llegan solas según el calendario. Mientras haya una
            pendiente, el aula de esa materia queda en espera.
          </p>
          {due.isLoading && <p className="mt-3 text-sm">Revisando calendario…</p>}
          {due.data?.length === 0 && (
            <p className="mt-3 text-sm">No tienes evaluaciones pendientes.</p>
          )}
          <ul className="mt-3 space-y-2">
            {due.data?.map((d) => (
              <li
                key={d.studentId + d.subjectKey}
                className="flex items-center justify-between gap-2 rounded-2xl border p-3 text-sm"
              >
                <span>
                  <strong>{kindLabel[d.kind]}</strong> · {d.studentName} · {d.subjectKey}
                </span>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => void start(d.studentId, d.subjectKey)}
                >
                  {d.openId ? "Continuar" : "Comenzar"}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {a && (
        <div className="space-y-3">
          <p className="text-sm font-semibold">{kindLabel[a.kind]} (obligatoria)</p>
          {a.questions.map((q, i) => (
            <Card key={i}>
              <div className="flex items-start gap-2">
                <p className="flex-1 text-sm font-medium">
                  {i + 1}. {q.prompt}
                </p>
                <SpeakButton studentId={a.studentId} text={q.prompt} label="Escuchar pregunta" />
              </div>
              <textarea
                aria-label={`Respuesta ${i + 1}`}
                className="mt-2 w-full rounded-lg border p-2 text-sm"
                rows={3}
                value={answers[i]}
                onChange={(e) => setAnswers(answers.map((v, j) => (j === i ? e.target.value : v)))}
              />
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <MicButton
                  studentId={a.studentId}
                  disabled={busy}
                  onText={(t) =>
                    setAnswers(answers.map((v, j) => (j === i ? (v ? v + " " : "") + t : v)))
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => void hint(i)}
                >
                  <Lightbulb className="h-4 w-4" />
                  Pedir pista
                </Button>
              </div>
              {hints[i] && (
                <p role="status" className="mt-2 rounded-xl bg-accent p-2 text-xs">
                  Pista de la IA: {hints[i]}{" "}
                  <span className="block text-muted-foreground">
                    Esta pregunta queda marcada con ayuda de la IA y vale la mitad.
                  </span>
                </p>
              )}
              {a.adultCanMark && (
                <label className="mt-2 flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={adult[i]}
                    onChange={(e) =>
                      setAdult(adult.map((v, j) => (j === i ? e.target.checked : v)))
                    }
                  />
                  Como adulto responsable, declaro que ayudé en esta pregunta (vale la mitad)
                </label>
              )}
            </Card>
          ))}
          <label>
            Clave local del expediente (mínimo 12 caracteres)
            <input type="password" value={key} onChange={(e) => setKey(e.target.value)} />
          </label>
          <button
            disabled={busy || key.length < 12}
            onClick={submit}
            className="w-full rounded-full bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
          >
            {busy ? "Procesando…" : "Entregar"}
          </button>
        </div>
      )}
      {done && (
        <Card>
          <p className="font-semibold">
            {done.grade != null
              ? `Nota ${done.grade} / 10`
              : "Evaluación guardada. Aún no hay evidencia suficiente para una nota concluyente."}
          </p>
          {done.recovery.length ? (
            <p className="mt-2 text-sm">Repaso puntual: {done.recovery.join(", ")}</p>
          ) : null}
          <Link to="/informes" className="mt-3 inline-block text-sm underline">
            Ver informes
          </Link>
        </Card>
      )}
      {err && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          No se pudo completar ({err}).
        </p>
      )}
    </AppShell>
  );
}
