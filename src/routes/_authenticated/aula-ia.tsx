import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { Lock, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { askTeacher } from "@/lib/ai-teacher/teacher.functions";
import { openChat, saveChat, type ChatRecord } from "@/lib/ai-teacher/chat-vault";

type Search = { student: string; subject: string };
export const Route = createFileRoute("/_authenticated/aula-ia")({
  validateSearch: (s: Record<string, unknown>): Search => ({ student: String(s["student"] ?? ""), subject: String(s["subject"] ?? "") }),
  head: () => protoHead("Aula con profesor IA", "Aula individual por materia con profesor IA limitado a su materia en NODEV52."),
  component: Page,
});

function Page() {
  const { student, subject } = Route.useSearch();
  const ask = useServerFn(askTeacher);
  const scope = `chat:${student}:${subject}`;
  const [vault, setVault] = useState<{ key: CryptoKey; salt: string; record: ChatRecord } | null>(null);
  const [password, setPassword] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  if (!vault) return <AppShell title="Aula" back prototype={false}><Card><form onSubmit={async (e) => { e.preventDefault(); try { setVault(await openChat(scope, password)); setPassword(""); } catch (err) { toast.error(err instanceof Error && err.message.includes("12") ? err.message : "Clave incorrecta o copia dañada"); } }}>
    <p className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4" />Conversación privada de esta materia</p>
    <p className="mt-2 text-sm text-muted-foreground">Se guarda cifrada solo en este dispositivo. NODEV52 no guarda el texto en la nube.</p>
    <label className="mt-3 block text-sm">Clave del expediente local<input type="password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border bg-background px-3" /></label>
    <Button className="mt-3 w-full">Abrir aula</Button></form></Card></AppShell>;

  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const message = text.trim(); if (!message || busy) return;
    setBusy(true); setError(null);
    const r = await ask({ data: { studentId: student, subjectKey: subject, sessionId: vault.record.sessionId, history: vault.record.turns, message } }).catch(() => null);
    setBusy(false);
    if (!r) { setError("Sin conexión con el servidor. Tu conversación se conserva."); return; }
    if (!r.ok) { setError(r.message); return; }
    setMode(r.accessMode);
    const record: ChatRecord = { version: 1, sessionId: r.sessionId, turns: [...vault.record.turns, { role: "student", text: message }, { role: "teacher", text: r.reply }] };
    await saveChat(scope, vault.key, vault.salt, record);
    setVault({ ...vault, record }); setText("");
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
  };

  return <AppShell title="Aula" back prototype={false}>
    {mode === "prueba_personal" && <p role="status" className="mb-3 rounded-2xl bg-accent p-3 text-xs">Modo prueba de personal: sin suscripción activa.</p>}
    <div className="space-y-3" aria-live="polite">
      {vault.record.turns.length === 0 && <Card><p className="text-sm">Pregúntale a tu profesor sobre esta materia. Solo puede ayudarte con ella.</p></Card>}
      {vault.record.turns.map((t, i) => <div key={i} className={t.role === "student" ? "ml-8 rounded-2xl bg-primary p-3 text-sm text-primary-foreground" : "mr-8 whitespace-pre-wrap rounded-2xl bg-card p-3 text-sm shadow-soft"}>{t.text}</div>)}
      {busy && <p className="text-sm text-muted-foreground">El profesor está escribiendo…</p>}
      <div ref={endRef} />
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <form onSubmit={send} className="sticky bottom-24 mt-4 flex gap-2">
      <label className="sr-only" htmlFor="msg">Mensaje</label>
      <input id="msg" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu pregunta" className="h-11 min-w-0 flex-1 rounded-2xl border bg-background px-3" />
      <Button type="submit" disabled={busy || !text.trim()} aria-label="Enviar"><Send className="h-4 w-4" /></Button>
    </form>
    <Link to="/estudio" className="mt-3 inline-block text-sm text-primary">Volver a mi estudio</Link>
  </AppShell>;
}
