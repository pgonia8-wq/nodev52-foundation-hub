import {exportAssessments,restoreAssessments} from "@/lib/clients/assessment-backup";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { BookOpen, Bell, CalendarDays, CheckCircle2, Circle, History, Lock, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { saveProgram, tariffOptions, workspaceOptions } from "@/lib/clients/data";
import { unlockVault, encryptRecord, writeEnvelope, readEnvelope, decryptRecord } from "@/lib/clients/vault";
import { buildBackup, parseBackup, shareBackup } from "@/lib/clients/backup";
import { newRecoveryCode, sealWithCode, openWithCode } from "@/lib/clients/recovery";
import { queueAndSync, retrySync, currentStatus, registerDevice, deviceId } from "@/lib/sync/client";
import { supabase } from "@/integrations/supabase/client";
import type { EncryptedEnvelope } from "@/lib/clients/vault";
import { subjectGrade, gradeNumber, type EduLevel } from "@/lib/academia/levelSubjects";
import { catalogName } from "../../../backend/curriculum/localization";
import { choiceForCode, codeForChoice, formatAmount, programCodes, programLabels, programLabelsPt, quoteSubjects } from "../../../backend/commercial/pricing";
import { summarizeStudyProgram } from "../../../backend/clients/study-program";
import { completeTask, experienceFor, type LocalRecord } from "../../../backend/clients/experience";

export const Route = createFileRoute("/_authenticated/estudio")({
  head: () => protoHead("Mi estudio", "Biblioteca personal, programas, tareas, calendario e historial de NODEV52."),
  component: Page,
});

const experienceCopy = { primary_early: "Primaria inicial: pasos cortos y lectura acompañada", primary_advanced: "Primaria avanzada: metas breves y práctica guiada", secondary: "Secundaria: autonomía y organización semanal", university: "Universidad: planificación densa y foco por materia" } as const;

function Page() {
  const { user } = useAuth();
  const [online, setOnline] = useState(true);
  useEffect(() => { const f = () => setOnline(navigator.onLine); f(); addEventListener("online", f); addEventListener("offline", f); return () => { removeEventListener("online", f); removeEventListener("offline", f); }; }, []);
  const q = useQuery({ ...workspaceOptions(user?.id ?? ""), enabled: !!user });
  const [studentId, setStudentId] = useState<string | null>(null);
  const student = q.data?.students.find((s) => s.id === studentId) ?? q.data?.students[0];
  return <AppShell title="Mi estudio" back prototype={false} locale={student?.country === "BR" ? "pt-BR" : "es"}>
    {!online && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-accent p-3 text-sm"><WifiOff className="h-4 w-4" />Sin conexión: puedes consultar y trabajar tareas guardadas en este dispositivo.</p>}
    {q.isLoading ? <p>Cargando…</p> : q.error ? <p role="alert" className="text-destructive">No se pudo cargar tu estudio. Revisa la conexión e inténtalo de nuevo.</p> : !student ? <Card><p>Aún no hay estudiante registrado.</p><Link to="/cuenta" className="mt-3 inline-block font-semibold text-primary">Ir a mi cuenta</Link></Card> : <>
      {q.data!.students.length > 1 && <div className="mb-4 flex gap-2 overflow-x-auto">{q.data!.students.map((s) => <Button key={s.id} variant={s.id === student.id ? "default" : "secondary"} onClick={() => setStudentId(s.id)}>{s.display_name}</Button>)}</div>}
      <p className="rounded-2xl bg-card p-3 text-sm shadow-soft">{experienceCopy[experienceFor(student.level, student.declared_grade)]}</p>
      <Workspace key={student.id} studentId={student.id} userId={user!.id} online={online} />
    </>}
  </AppShell>;
}

function Workspace({ studentId, userId, online }: { studentId: string; userId: string; online: boolean }) {
  const qc = useQueryClient();
  const data = useQuery(workspaceOptions(userId)).data!;
  const student = data.students.find((s) => s.id === studentId)!;
  const tariffs = useQuery({ ...tariffOptions(student.country), enabled: online });
  const pt = student.country === "BR";
  const superuser = useQuery({ queryKey: ["superuser", userId], queryFn: async () => Boolean((await supabase.from("superuser_access").select("user_id").maybeSingle()).data) }).data ?? false;
  const g = gradeNumber(student.declared_grade);
  // Mismas reglas que el servidor: solo materias del nivel y año del estudiante (salvo acceso total).
  const fits = (s: { stable_key: string; name: string; level: string }) => superuser || (s.level === student.level && (() => { const sg = subjectGrade({ id: "", name: s.name, level: s.level as EduLevel, stable_key: s.stable_key }); return sg === null || g === null || sg === g; })());
  const selected = data.selections.filter((s) => s.student_id === studentId).map((s) => ({ key: s.subject_stable_key, subject: data.subjects.find((x) => x.stable_key === s.subject_stable_key) })).filter((s) => s.subject && fits(s.subject));
  const now = Date.now();
  const activeUntil = new Map(data.contracts.filter((c) => c.student_id === studentId && c.status === "active" && (!c.period_end || Date.parse(c.period_end) > now)).map((c) => [c.subject_stable_key, c.period_end]));
  const plans = new Map(data.plans.filter((p) => p.student_id === studentId).map((p) => [p.subject_stable_key, p.choice]));
  const lines = selected.flatMap((s) => { const choice = plans.get(s.key); const t = choice && tariffs.data?.find((x) => x.program_code === codeForChoice(choice) && x.available); return t ? [{ studentId, subjectKey: s.key, tariff: t }] : []; });
  let quote: ReturnType<typeof quoteSubjects> | null = null; try { quote = lines.length ? quoteSubjects(lines, student.country) : null; } catch { quote = null; }
  return <div className="mt-6 space-y-8">
    <section><h2 className="flex items-center gap-2 text-lg font-semibold"><BookOpen className="h-5 w-5" />Biblioteca personal</h2>
      {selected.length === 0 ? <Card className="mt-3"><p>No hay materias seleccionadas.</p><Button asChild className="mt-3 w-full"><Link to="/contratar">Elegir programa y materias</Link></Button></Card> :
      <div className="mt-3 space-y-3">{selected.map(({ key, subject }) => { const choice = plans.get(key); const code = choice ? codeForChoice(choice) : ""; const saturday = choice?.program === "intensivo" ? choice.saturday : choice?.program === "basico" ? choice.daysPerWeek === 2 : false; const summary = choice ? summarizeStudyProgram(choice) : null; const t = tariffs.data?.find((x) => x.program_code === code);
        return <Card key={key}><p className="font-semibold">{catalogName(key, subject!.name, student.country, data.aliases)}</p>
          <label className="mt-3 block text-sm">Programa<select aria-label={`Programa ${subject!.name}`} disabled={!online} value={code} onChange={async (e) => { if (!e.target.value) return; try { await saveProgram(studentId, key, choiceForCode(e.target.value, saturday)); await qc.invalidateQueries({ queryKey: ["student-workspace"] }); toast.success("Programa guardado"); } catch { toast.error("No se pudo guardar el programa"); } }} className="mt-1 h-11 w-full rounded-2xl border bg-background px-3"><option value="">Elegir programa</option>{programCodes.map((c) => { const tariff = tariffs.data?.find((x) => x.program_code === c); return <option key={c} value={c} disabled={!tariff?.available}>{(pt ? programLabelsPt : programLabels)[c]}{tariff ? ` · ${formatAmount(tariff.amount_minor, tariff.currency, pt ? "pt-BR" : "es")}` : " · no disponible"}</option>; })}</select></label>
          {choice && (choice.program !== "intermedio") && <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" disabled={!online} checked={saturday} onChange={async (e) => { try { await saveProgram(studentId, key, choiceForCode(code, e.target.checked)); await qc.invalidateQueries({ queryKey: ["student-workspace"] }); } catch { toast.error("No se pudo guardar"); } }} />{choice.program === "basico" ? "Repartir en 2 días" : "Incluir sábado opcional"}</label>}
          {summary && <p className="mt-2 text-xs text-muted-foreground">{summary.sessionsPerWeek} sesiones · {summary.weeklyMinutes / 60} h semanales{t ? ` · ${formatAmount(t.amount_minor, t.currency, pt ? "pt-BR" : "es")} al mes` : ""}</p>}
          <Link to="/aula-ia" search={{ student: studentId, subject: key }} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary"><Lock className="h-3 w-3" />Abrir aula con profesor IA</Link>{superuser ? <p className="mt-1 text-xs text-primary">Acceso total de pruebas</p> : activeUntil.has(key) ? <p className="mt-1 text-xs text-primary">Activa{activeUntil.get(key) ? ` hasta ${new Date(activeUntil.get(key)!).toLocaleDateString("es")}` : ""}</p> : <Link to="/contratar" className="mt-1 block text-xs font-semibold text-primary">Sin pagar · Contratar esta materia</Link>}
        </Card>; })}</div>}
      {quote && <Card className="mt-3"><p className="text-sm text-muted-foreground">Total mensual final, impuestos incluidos</p><p className="text-2xl font-semibold">{formatAmount(quote.totalMinor, quote.currency, pt ? "pt-BR" : "es")}</p><p className="mt-1 text-xs text-muted-foreground">Referencia por materia, sin cargos por uso de IA. El precio final con materias incluidas se calcula al contratar.</p><Button asChild className="mt-3 w-full"><Link to="/contratar">Elegir programa y pagar</Link></Button></Card>}
    </section>
    <section><h2 className="text-lg font-semibold">Progreso</h2><Card className="mt-3"><p className="text-sm">Aún no hay evaluaciones con evidencia suficiente. NODEV52 no muestra notas sin evidencia.</p></Card></section>
    <LocalWork studentId={studentId} scope={`${userId}:${studentId}`} subjects={selected.map((s) => ({ key: s.key, name: catalogName(s.key, s.subject!.name, student.country, data.aliases) }))} />
  </div>;
}

function LocalWork({ studentId, scope, subjects }: { studentId: string; scope: string; subjects: { key: string; name: string }[] }) {
  const [password, setPassword] = useState("");
  const [vault, setVault] = useState<{ key: CryptoKey; salt: string; record: LocalRecord } | null>(null);
  const [title, setTitle] = useState(""); const [due, setDue] = useState(""); const [subject, setSubject] = useState(subjects[0]?.key ?? "");
  const [permission, setPermission] = useState<string>(typeof Notification === "undefined" ? "unsupported" : "default");
  useEffect(() => { if (typeof Notification !== "undefined") setPermission(Notification.permission); }, []);
  useEffect(() => { if (!vault || permission !== "granted") return; const today = new Date().toISOString().slice(0, 10); const pending = vault.record.tasks.filter((t) => !t.done && t.due <= today); if (pending.length) new Notification("NODEV52", { body: `${pending.length} tarea(s) para hoy o vencidas` }); }, [vault, permission]);
  const [sync, setSync] = useState<string>("confirmado");
  const [devices, setDevices] = useState<{ device_id: string; label: string; revoked_at: string | null }[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [recoverCode, setRecoverCode] = useState(""); const [newPass, setNewPass] = useState("");
  async function loadDevices() { const { data } = await supabase.from("sync_devices").select("device_id,label,revoked_at").eq("student_id", studentId).order("created_at"); setDevices(data ?? []); }
  useEffect(() => { setSync(currentStatus()); void registerDevice(studentId).then(loadDevices).then(() => retrySync(studentId).then(setSync)).catch(() => {}); const on = () => void retrySync(studentId, true).then(setSync); addEventListener("online", on); return () => removeEventListener("online", on); }, [studentId]);
  async function persist(record: LocalRecord) { if (!vault) return; const env = await encryptRecord(record, vault.key, vault.salt); await writeEnvelope(scope, env); setVault({ ...vault, record }); setSync("pendiente"); try { setSync((await queueAndSync(studentId, scope, JSON.stringify(env))).status); } catch { setSync("error"); } }
  async function endSession() { if (!vault) return; await persist({ ...vault.record }); const s = await retrySync(studentId, true); setSync(s); toast[s === "confirmado" ? "success" : "warning"](s === "confirmado" ? "Sesión guardada y confirmada" : "Sesión guardada en el dispositivo; se enviará al recuperar conexión"); }
  async function createRecovery() { if (!vault) return; const c = newRecoveryCode(); await writeEnvelope(`${scope}:recovery`, await sealWithCode(vault.record, c)); setCode(c); }
  async function recover(e: React.FormEvent) { e.preventDefault(); try { const env = (await (await import("@/lib/clients/vault")).readEnvelope(`${scope}:recovery`)) as EncryptedEnvelope | undefined; if (!env) throw new Error("No hay código de recuperación en este dispositivo; usa una copia guardada"); const record = await openWithCode(env, recoverCode); const u = await unlockVaultNew(newPass); await writeEnvelope(scope, await encryptRecord(record, u.key, u.salt)); setVault({ ...u, record }); setRecoverCode(""); setNewPass(""); toast.success("Expediente recuperado con nueva clave"); } catch (err) { toast.error(err instanceof Error ? err.message : "Código incorrecto"); } }
  async function unlockVaultNew(pass: string) { const saltBytes = crypto.getRandomValues(new Uint8Array(16)); const salt = btoa(String.fromCharCode(...saltBytes)); const { deriveVaultKey } = await import("@/lib/clients/vault"); return { key: await deriveVaultKey(pass, saltBytes), salt }; }
  async function revoke(d: string) { await supabase.rpc("sync_revoke_device", { _student: studentId, _device: d }); await loadDevices(); toast.success("Dispositivo revocado"); }
  const syncLabel = { confirmado: "Todo enviado y confirmado", pendiente: "Pendiente de envío", enviando: "Enviando…", error: "Error de envío: se reintentará" }[sync] ?? sync;
  if (!vault) return <section><h2 className="flex items-center gap-2 text-lg font-semibold"><Lock className="h-5 w-5" />Tareas, calendario e historial</h2><Card className="mt-3"><form onSubmit={async (e) => { e.preventDefault(); try { setVault(await unlockVault(scope, password)); setPassword(""); } catch (err) { toast.error(err instanceof Error && err.message.includes("12") ? err.message : "Clave incorrecta o copia dañada"); } }}><p className="text-sm">Se guardan cifrados solo en este dispositivo. Si olvidas la clave no podremos recuperarlos.</p><label className="mt-3 block text-sm">Clave del expediente local<input type="password" autoComplete="current-password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border bg-background px-3" /></label><Button className="mt-3 w-full">Abrir expediente local</Button></form><details className="mt-4 text-sm"><summary className="cursor-pointer font-medium">Olvidé mi clave</summary><form className="mt-2 grid gap-2" onSubmit={recover}><input aria-label="Código de recuperación" required value={recoverCode} onChange={(e) => setRecoverCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" className="h-11 rounded-2xl border bg-background px-3" /><input aria-label="Nueva clave" type="password" minLength={12} required value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Nueva clave (12+ caracteres)" className="h-11 rounded-2xl border bg-background px-3" /><Button variant="outline">Recuperar</Button><p className="text-xs text-muted-foreground">Sin clave ni código, NODEV52 no puede abrir tu expediente.</p></form></details></Card></section>;
  const tasks = [...vault.record.tasks].sort((a, b) => a.due.localeCompare(b.due));
  async function exportBackup() { const env = await readEnvelope(scope); if (!env) { toast.error("Aún no hay datos para copiar"); return; } try { const rec = await readEnvelope(`${scope}:recovery`); await shareBackup(await buildBackup(scope, env, undefined, rec)); toast.success("Copia cifrada lista: guárdala en iCloud, Google Drive o donde prefieras"); } catch { toast.error("No se pudo crear la copia"); } }
  async function importBackup(file: File) { if (!vault) return; try { const b = await parseBackup(await file.text(), scope); const secret = prompt("Clave con la que se creó la copia, o tu código de recuperación") ?? ""; const { deriveVaultKey } = await import("@/lib/clients/vault"); let record: LocalRecord; try { record = await decryptRecord(b.envelope, await deriveVaultKey(secret, Uint8Array.from(atob(b.envelope.salt), (c) => c.charCodeAt(0)))); } catch { if (!b.recovery) throw new Error("Clave incorrecta"); record = await openWithCode(b.recovery, secret); } await persist(record); toast.success("Copia restaurada"); } catch (err) { toast.error(err instanceof Error ? err.message : "No se pudo restaurar"); } }
  return <>
    <section><h2 className="text-lg font-semibold">Sincronización</h2><Card className="mt-3"><p role="status" className="text-sm font-medium">{syncLabel}</p><p className="mt-1 text-xs text-muted-foreground">Solo se envía una huella para confirmar; tu expediente sigue cifrado en este dispositivo.</p><Button type="button" className="mt-3 w-full" onClick={() => void endSession()}>Finalizar sesión y sincronizar</Button>
      <h3 className="mt-4 text-sm font-semibold">Dispositivos</h3><ul className="mt-2 space-y-2 text-sm">{devices.map((d) => <li key={d.device_id} className="flex items-center justify-between gap-2"><span>{d.label}{d.device_id === deviceId() ? " (este)" : ""}{d.revoked_at ? " · revocado" : ""}</span>{!d.revoked_at && <Button size="sm" variant="outline" onClick={() => void revoke(d.device_id)}>Revocar</Button>}</li>)}</ul>
      <h3 className="mt-4 text-sm font-semibold">Código de recuperación</h3>{code ? <p className="mt-1 break-all font-mono text-sm">{code}</p> : <Button size="sm" variant="outline" className="mt-2" onClick={() => void createRecovery()}>Crear código</Button>}<p className="mt-1 text-xs text-muted-foreground">Anótalo en un lugar seguro. Se incluye cifrado en tus copias; sin él y sin tu clave nadie puede recuperar el expediente.</p></Card></section>
    <section><h2>Copia de evaluaciones (Web)</h2><Card><p>Archivo separado del respaldo de tareas. Conserva las claves originales de tus evaluaciones y la clave de esta copia. Selecciona el mismo estudiante al restaurar.</p><Button onClick={async()=>{const p=prompt("Elige una clave para esta copia (mínimo 12 caracteres)");if(!p)return;try{const text=await exportAssessments(scope,p);const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="evaluaciones.nodev52-eval";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){toast.error(e instanceof Error?e.message:"No se pudo exportar");}}}>Guardar evaluaciones</Button><label>Restaurar evaluaciones<input type="file" accept=".nodev52-eval" onChange={async e=>{const f=e.target.files?.[0];e.target.value="";if(!f)return;const p=prompt("Clave de la copia de evaluaciones");if(!p)return;try{const n=await restoreAssessments(scope,p,await f.text());toast.success(`Evaluaciones restauradas o ya presentes: ${n}`);}catch(err){toast.error(err instanceof Error && err.name!=="OperationError"?err.message:"Comprueba la clave, el estudiante y la integridad del archivo");}}}/></label></Card></section>
    <section><h2 className="text-lg font-semibold">Copia de tareas e historial</h2><Card className="mt-3"><p className="text-sm">Guarda una copia cifrada en tu propia nube: iCloud en iPhone o Mac, Google Drive u otra. Sin tu clave nadie puede leerla.</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><Button type="button" onClick={exportBackup}>Guardar copia</Button><label className="flex h-11 cursor-pointer items-center justify-center rounded-2xl border text-sm font-medium">Restaurar copia<input type="file" accept=".nodev52,application/json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.target.value = ""; }} /></label></div></Card></section>
    <section><h2 className="text-lg font-semibold">Tareas</h2><Card className="mt-3">
      <form className="grid min-w-0 gap-2" onSubmit={async (e) => { e.preventDefault(); if (!subject) return; const at = new Date().toISOString(); const id = crypto.randomUUID(); await persist({ ...vault.record, tasks: [...vault.record.tasks, { id, subjectKey: subject, title, note: "", due, done: false, createdAt: at }], events: [...vault.record.events, { id: `${id}:created`, kind: "task_created", subjectKey: subject, title, at }] }); setTitle(""); setDue(""); }}>
        <select aria-label="Materia de la tarea" value={subject} onChange={(e) => setSubject(e.target.value)} className="h-11 w-full min-w-0 rounded-2xl border bg-background px-3">{subjects.length === 0 && <option value="">Selecciona materias primero</option>}{subjects.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select>
        <input aria-label="Título de la tarea" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tarea" className="h-11 w-full min-w-0 rounded-2xl border bg-background px-3" />
        <input aria-label="Fecha de entrega" type="date" required value={due} onChange={(e) => setDue(e.target.value)} className="h-11 w-full min-w-0 rounded-2xl border bg-background px-3" />
        <Button disabled={!subject}>Agregar tarea</Button>
      </form>
      {tasks.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No hay tareas guardadas.</p> : <ul className="mt-4 space-y-2">{tasks.map((t) => <li key={t.id}><Button variant="ghost" className="h-auto w-full justify-start whitespace-normal text-left" aria-pressed={t.done} onClick={() => void persist(completeTask(vault.record, t.id, new Date().toISOString()))}>{t.done ? <CheckCircle2 className="text-success" /> : <Circle />}<span className={t.done ? "line-through" : ""}>{t.title} · {t.due}</span></Button></li>)}</ul>}
    </Card></section>
    <section><h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays className="h-5 w-5" />Calendario</h2><Card className="mt-3">{tasks.filter((t) => !t.done).length === 0 ? <p className="text-sm text-muted-foreground">Sin entregas pendientes.</p> : [...new Set(tasks.filter((t) => !t.done).map((t) => t.due))].map((d) => <p key={d} className="text-sm"><strong>{d}</strong>: {tasks.filter((t) => !t.done && t.due === d).map((t) => t.title).join(", ")}</p>)}</Card></section>
    <section><h2 className="flex items-center gap-2 text-lg font-semibold"><Bell className="h-5 w-5" />Notificaciones</h2><Card className="mt-3">{permission === "unsupported" ? <p className="text-sm">Este navegador no admite avisos.</p> : permission === "granted" ? <p className="text-sm">Avisos activos para tareas de hoy o vencidas al abrir el expediente.</p> : <Button variant="outline" onClick={async () => setPermission(await Notification.requestPermission())}>Activar avisos de tareas</Button>}</Card></section>
    <section><h2 className="flex items-center gap-2 text-lg font-semibold"><History className="h-5 w-5" />Historial</h2><Card className="mt-3">{vault.record.events.length === 0 ? <p className="text-sm text-muted-foreground">Sin actividad local.</p> : <ol className="space-y-2 text-sm">{[...vault.record.events].reverse().map((e) => <li key={e.id}>{new Date(e.at).toLocaleString("es")} · {e.kind === "task_created" ? "Creada" : e.kind === "task_completed" ? "Completada" : "Reabierta"}: {e.title}</li>)}</ol>}<p className="mt-3 text-xs text-muted-foreground">Estado: guardado cifrado en este dispositivo · sin copia en la nube.</p></Card></section>
  </>;
}
