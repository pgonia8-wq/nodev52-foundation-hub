import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { CheckCheck, Lock, Send, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { closeWorkday } from "@/lib/ai-teacher/teacher.functions";
import { openChat, saveChat, type ChatRecord } from "@/lib/ai-teacher/chat-vault";
import { streamClassroom } from "@/lib/ai-teacher/stream-client";
import { completeActivity } from "../../../backend/ai-teacher/memory";
import { useAuth } from "@/hooks/useAuth";
import { MicButton, SpeakButton, playSpeech } from "@/lib/voice/VoiceControls";
import { PrimaryLesson } from '@/components/learning/PrimaryLesson';

type Search = { student: string; subject: string };
export const Route = createFileRoute("/_authenticated/aula-ia")({
  validateSearch: (s: Record<string, unknown>): Search => ({ student: String(s["student"] ?? ""), subject: String(s["subject"] ?? "") }),
  head: () => protoHead("Aula con profesor IA", "Aula individual por materia con profesor IA limitado a su materia en NODEV52."),
  component: Page,
});

function Page() {
  const { student, subject } = Route.useSearch();
  const closeDay = useServerFn(closeWorkday);
  const { user } = useAuth();
  const scope = `chat:${user?.id ?? ""}:${student}:${subject}`;
  const [vault, setVault] = useState<{ key: CryptoKey; salt: string; record: ChatRecord } | null>(null);
  const [password, setPassword] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAssessment, setNeedsAssessment] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [dueNotice, setDueNotice] = useState<string | null>(null);
  const [needsPlan, setNeedsPlan] = useState(false);
  const [partial, setPartial] = useState("");
  const [autoVoice, setAutoVoice] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const latestVault = useRef(vault); latestVault.current = vault;
  useEffect(() => () => controller.current?.abort(), []);
  const endRef = useRef<HTMLDivElement>(null);

  if (!vault) return <AppShell title="Aula" back prototype={false}><Card><form onSubmit={async (e) => { e.preventDefault(); try { setVault(await openChat(scope, password)); setPassword(""); } catch (err) { toast.error(err instanceof Error && err.message.includes("12") ? err.message : "Clave incorrecta o copia dañada"); } }}>
    <p className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4" />Conversación privada de esta materia</p>
    <p className="mt-2 text-sm text-muted-foreground">Se guarda cifrada solo en este dispositivo. NODEV52 no guarda el texto en la nube.</p>
    <label className="mt-3 block text-sm">Clave del expediente local<input type="password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border bg-background px-3" /></label>
    <Button disabled={!user} className="mt-3 w-full">Abrir aula</Button></form></Card></AppShell>;

  const persist = async (record: ChatRecord) => { const v = latestVault.current; if (!v) return; await saveChat(scope, v.key, v.salt, record); setVault({ ...v, record }); latestVault.current = { ...v, record }; };

  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const message = (text || vault.record.pending || "").trim(); if (!message || busy) return;
    setBusy(true); setError(null); setNeedsAssessment(false); setPartial("");
    controller.current = new AbortController();
    try {
      await persist({ ...vault.record, pending: message });
      let result: import("../../../contracts/v1/ai-teacher").TeacherReply | null = null;
      await streamClassroom({ studentId: student, subjectKey: subject, sessionId: vault.record.sessionId, history: vault.record.turns, message, memory: vault.record.memory }, controller.current.signal, (event) => {
        if (event.type === "partial") setPartial(event.reply);
        if (event.type === "result") result = event.result;
        if (event.type === "error") setError(event.message);
      });
      const r = result as import("../../../contracts/v1/ai-teacher").TeacherReply | null;
      if (!r) { setError("El profesor no respondió. Tu pregunta se conserva; vuelve a enviarla."); return; }
      if (!r.ok) { setError(r.message); setNeedsAssessment(r.code === "evaluacion_pendiente"); setNeedsPlan(r.code === "requiere_suscripcion" || r.code === "programa_no_definido"); return; }
      setMode(r.accessMode); setDueNotice(r.assessmentDue ?? null);
      await persist({ ...vault.record, sessionId: r.sessionId, pending: null, turns: [...vault.record.turns, { role: "student", text: message }, { role: "teacher", text: r.reply }] });
      if (autoVoice) void playSpeech(student, r.reply).catch(() => toast.error("No se pudo reproducir la voz del profesor."));
      setText("");
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
    } catch (err) { setError(controller.current?.signal.aborted ? "Actividad detenida. Tu pregunta se conserva; no se reenviará automáticamente." : err instanceof Error ? err.message : "Sin conexión. Tu trabajo se conserva."); }
    finally { setBusy(false); setPartial(""); controller.current = null; }
  };

  return <AppShell title="Aula" back prototype={false}>
    <PrimaryLesson subjectKey={subject} studentId={student} state={vault.record.memory.visual} disabled={busy} onChange={visual => void persist({...vault.record, memory: {...vault.record.memory, visual}})} onTell={prompt => { setText(prompt); document.getElementById('msg')?.focus(); }} />
    <section className="mb-5 space-y-3">
      <label className="block text-sm font-medium">Objetivo de esta materia<input aria-label="Objetivo de esta materia" disabled={busy} value={vault.record.memory.objective} maxLength={500} onChange={(e) => void persist({ ...vault.record, memory: { ...vault.record.memory, objective: e.target.value } })} className="mt-1 h-11 w-full rounded-2xl border bg-background px-3" /></label>
      <label className="block text-sm">Tema actual<input aria-label="Tema actual" disabled={busy} value={vault.record.memory.lastTopic} maxLength={500} onChange={(e) => void persist({ ...vault.record, memory: { ...vault.record.memory, lastTopic: e.target.value } })} className="mt-1 h-11 w-full rounded-2xl border bg-background px-3" /></label>
      <div className="flex flex-wrap items-center gap-2"><span className="text-sm">Actividades completadas: {vault.record.memory.completedActivities}</span><Button variant="outline" size="sm" disabled={busy} onClick={() => void persist({ ...vault.record, memory: completeActivity(vault.record.memory, new Date()) })}><CheckCheck className="h-4 w-4" />Completar actividad</Button></div>
    </section>
    {mode === "acceso_total" && <p role="status" className="mb-3 rounded-2xl bg-accent p-3 text-xs">Acceso total de pruebas: sin pago. {dueNotice ? "Hay una evaluación obligatoria pendiente; a un alumno normal le bloquearía el aula." : ""}</p>}
    {dueNotice && <Button asChild variant="outline" size="sm" className="mb-3"><Link to="/evaluar">Hacer la evaluación pendiente</Link></Button>}
    {mode === "prueba_personal" && <p role="status" className="mb-3 rounded-2xl bg-accent p-3 text-xs">Modo prueba de personal: sin suscripción activa.</p>}
    <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={autoVoice} onChange={(e) => setAutoVoice(e.target.checked)} />El profesor habla en voz alta (idioma y acento de tu país)</label>
    <div className="space-y-3" aria-live="polite">
      {vault.record.turns.length === 0 && <Card><p className="text-sm">Pregúntale a tu profesor sobre esta materia. Solo puede ayudarte con ella.</p></Card>}
      {vault.record.turns.map((t, i) => <div key={i} className={t.role === "student" ? "ml-8 rounded-2xl bg-primary p-3 text-sm text-primary-foreground" : "mr-8 whitespace-pre-wrap rounded-2xl bg-card p-3 text-sm shadow-soft"}>{t.text}{t.role !== "student" && <div className="mt-1"><SpeakButton studentId={student} text={t.text} label="Escuchar al profesor" /></div>}</div>)}
      {busy && (partial ? <div className="mr-8 whitespace-pre-wrap rounded-2xl bg-card p-3 text-sm shadow-soft">{partial}</div> : <p className="text-sm text-muted-foreground">El profesor está preparando la actividad…</p>)}
      <div ref={endRef} />
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    {needsPlan && <Button asChild className="mt-2 w-full"><Link to="/contratar">Elegir programa y pagar</Link></Button>}
    {needsAssessment && <Button asChild className="mt-2 w-full"><Link to="/evaluar">Hacer la evaluación obligatoria ahora</Link></Button>}
    <form onSubmit={send} className="sticky bottom-24 mt-4 flex gap-2">
      <label className="sr-only" htmlFor="msg">Mensaje</label>
      <input id="msg" disabled={busy} value={text || (vault.record.pending ?? "")} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Escribe o responde con voz" className="h-11 min-w-0 flex-1 rounded-2xl border bg-background px-3" />
      <MicButton studentId={student} disabled={busy} onText={(t) => setText((v) => (v ? v + " " : "") + t)} />
      {busy ? <Button type="button" variant="destructive" aria-label="Detener" title="Detener" onClick={() => controller.current?.abort()}><Square className="h-4 w-4" /></Button> : <Button type="submit" disabled={!text.trim() && !vault.record.pending} aria-label="Enviar"><Send className="h-4 w-4" /></Button>}
    </form>
    <Link to="/estudio" className="mt-3 inline-block text-sm text-primary">Volver a mi estudio</Link>
    <Button variant="outline" className="mt-4 w-full" disabled={busy} onClick={async () => { try { await closeDay({ data: { studentId: student, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } }); toast.success("Informe del día disponible en Avisos. El correo espera la configuración del dominio."); } catch (err) { toast.error(err instanceof Error ? err.message : "No se pudo cerrar el día"); } }}>Finalizar día de trabajo</Button>
    <Link to="/avisos" className="mt-3 inline-block text-sm text-primary">Ver avisos e informes del día</Link>
  </AppShell>;
}
