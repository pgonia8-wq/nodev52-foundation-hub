import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Check, ChevronLeft, CreditCard, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { workspaceOptions } from "@/lib/clients/data";
import { checkoutOptions, createCheckout } from "@/lib/payments/checkout.functions";
import { groupForStudent, type EduLevel } from "@/lib/academia/levelSubjects";
import { catalogName } from "../../../backend/curriculum/localization";
import { formatAmount, programCodes, programLabels, programLabelsPt, quoteBundle } from "../../../backend/commercial/pricing";
import type { CommercialTariff, ProgramCode } from "../../../contracts/v1/commercial";

type Search = { cancelado?: number };
export const Route = createFileRoute("/_authenticated/contratar")({
  validateSearch: (s: Record<string, unknown>): Search => (s["cancelado"] ? { cancelado: 1 } : {}),
  head: () => protoHead("Elegir programa y materias", "Elige programa, materias y paga tu mes de apoyo educativo NODEV52."),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  const ws = useQuery({ ...workspaceOptions(user?.id ?? ""), enabled: !!user });
  const [studentId, setStudentId] = useState<string | null>(null);
  const student = ws.data?.students.find((s) => s.id === studentId) ?? ws.data?.students[0];
  const { cancelado } = Route.useSearch();
  return <AppShell title="Empezar a aprender" back prototype={false} locale={student?.country === "BR" ? "pt-BR" : "es"}>
    {cancelado && <p role="status" className="mb-4 rounded-2xl bg-accent p-3 text-sm">El pago se canceló. No se cobró nada; puedes intentarlo de nuevo.</p>}
    {ws.isLoading || !user ? <p>Cargando…</p> : ws.error ? <p role="alert" className="text-destructive">No se pudo cargar. Revisa la conexión.</p>
      : !student ? <Card><p>Primero registra al estudiante.</p><Link to="/cuenta" className="mt-3 inline-block font-semibold text-primary">Ir a mi cuenta</Link></Card>
      : <>
        {ws.data!.students.length > 1 && <div className="mb-4 flex gap-2 overflow-x-auto">{ws.data!.students.map((s) => <Button key={s.id} variant={s.id === student.id ? "default" : "secondary"} className="shrink-0 rounded-full" onClick={() => setStudentId(s.id)}>{s.display_name}</Button>)}</div>}
        <Wizard key={student.id} studentId={student.id} userId={user.id} />
      </>}
  </AppShell>;
}

function Wizard({ studentId, userId }: { studentId: string; userId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const ws = useQuery(workspaceOptions(userId)).data!;
  const student = ws.students.find((s) => s.id === studentId)!;
  const optionsFn = useServerFn(checkoutOptions);
  const checkout = useServerFn(createCheckout);
  const opts = useQuery({ queryKey: ["checkout-options", studentId], queryFn: () => optionsFn({ data: { studentId } }) });
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [program, setProgram] = useState<ProgramCode | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [provider, setProvider] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pt = student.country === "BR";
  const loc = pt ? "pt-BR" : "es";
  const labels = pt ? programLabelsPt : programLabels;
  const o = opts.data;
  const activeKeys = new Set((o?.active ?? []).map((a) => a.subject));
  const groups = useMemo(() => groupForStudent(ws.subjects.map((s) => ({ ...s, level: s.level as EduLevel })), student.level as EduLevel, student.declared_grade, o?.superuser ?? false), [ws.subjects, student, o?.superuser]);
  const name = (key: string, original: string) => catalogName(key, original, student.country, ws.aliases);
  const tariffOf = (code: ProgramCode) => o?.tariffs.find((t) => t.program_code === code && t.available);
  const quote = useMemo(() => {
    if (!o || !program || picked.length === 0) return null;
    const t = tariffOf(program); if (!t) return null;
    try { return quoteBundle({ country: o.country, subjects: picked, tariff: { ...t, country: o.country, effective_at: "" } as CommercialTariff, addonMinor: o.addons[program] ?? null, includedSubjects: o.includedByProgram[program], alreadyActive: activeKeys.size }); } catch { return null; }
  }, [o, program, picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosenProvider = provider ?? o?.providers[0]?.id ?? null;

  if (opts.isLoading) return <p>Cargando precios…</p>;
  if (opts.error || !o) return <p role="alert" className="text-destructive">{opts.error instanceof Error ? opts.error.message : "No se pudieron cargar los precios."}</p>;

  async function pay() {
    if (!program || picked.length === 0) return;
    setBusy(true);
    try {
      const r = await checkout({ data: { studentId, programCode: program, subjects: picked, providerId: o!.superuser ? null : chosenProvider, origin: window.location.origin } });
      await qc.invalidateQueries({ queryKey: ["student-workspace"] });
      if(!r.superuser && !r.url){void navigate({to:"/pago",search:{order:r.orderId!}});return;}
      if (r.superuser || !r.url) { toast.success("Materias activadas con acceso total."); void navigate({ to: "/estudio" }); return; }
      // Desde la vista previa (dentro de un marco) se abre una pestaña; en la app publicada se va directo.
      if (window.top !== window.self) { window.open(r.url, "_blank", "noopener"); void navigate({ to: "/pago", search: { order: r.orderId! } }); }
      else window.location.assign(r.url);
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo iniciar el pago."); }
    finally { setBusy(false); }
  }

  const Steps = <ol className="mb-5 grid grid-cols-3 gap-2 text-center text-xs font-medium">{["Programa", "Materias", "Pagar"].map((l, i) => <li key={l} className={`rounded-full py-2 ${step === i + 1 ? "bg-primary text-primary-foreground" : step > i + 1 ? "bg-accent text-accent-foreground" : "bg-card text-muted-foreground shadow-soft"}`}>{i + 1}. {l}</li>)}</ol>;
  const Back = (to: 1 | 2) => <Button variant="ghost" className="mb-3" onClick={() => setStep(to)}><ChevronLeft className="h-4 w-4" />Atrás</Button>;

  if (step === 1) return <div>{Steps}
    {o.superuser && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-accent p-3 text-sm"><Sparkles className="h-4 w-4" />Acceso total de pruebas: no se te cobrará.</p>}
    <h2 className="text-lg font-semibold">¿Cuánto tiempo quieres estudiar?</h2>
    <p className="mt-1 text-sm text-muted-foreground">Precio mensual final, impuestos e IA incluidos. Cada hora de sesión incluye una materia (puedes repetir la misma); las materias extra tienen precio adicional.</p>
    <div className="mt-4 space-y-3">{programCodes.map((code) => { const t = tariffOf(code); const addon = o.addons[code] ?? t?.amount_minor; return <button key={code} type="button" disabled={!t} onClick={() => { setProgram(code); setStep(2); }} className={`w-full rounded-3xl bg-card p-4 text-left shadow-soft ring-2 transition ${program === code ? "ring-primary" : "ring-transparent"} disabled:opacity-50`}>
      <p className="font-semibold">{labels[code]}</p>
      {t ? <p className="mt-1 text-2xl font-semibold">{formatAmount(t.amount_minor, t.currency, loc)}<span className="text-sm font-normal text-muted-foreground"> /mes</span></p> : <p className="mt-1 text-sm text-muted-foreground">No disponible en tu país</p>}
      {t && <p className="text-sm text-primary">Incluye {o.includedByProgram[code]} materia{o.includedByProgram[code] === 1 ? "" : "s"}</p>}
      {t && addon && <p className="text-xs text-muted-foreground">Materia adicional: {formatAmount(addon, t.currency, loc)} /mes</p>}
    </button>; })}</div>
  </div>;

  const allowed = [...groups.current, ...groups.rest];
  if (step === 2) return <div>{Steps}{Back(1)}
    <h2 className="text-lg font-semibold">Elige tus materias</h2>
    <p className="mt-1 text-sm text-muted-foreground">{student.level === "universidad" ? "Materias de universidad." : `Solo materias de tu año (${student.declared_grade}).`}</p>
    <div className="mt-4 space-y-2">{allowed.length === 0 && <p className="text-sm text-muted-foreground">No hay materias publicadas para tu año todavía.</p>}
      {allowed.map((s) => { const on = picked.includes(s.stable_key); const active = activeKeys.has(s.stable_key); const other = groups.rest.includes(s);
        return <button key={s.stable_key} type="button" disabled={active} aria-pressed={on} onClick={() => setPicked((p) => on ? p.filter((x) => x !== s.stable_key) : [...p, s.stable_key])} className={`flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left text-sm shadow-soft ring-2 ${on ? "ring-primary" : "ring-transparent"} disabled:opacity-60`}>
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${on || active ? "border-primary bg-primary text-primary-foreground" : ""}`}>{(on || active) && <Check className="h-4 w-4" />}</span>
          <span className="min-w-0 flex-1">{name(s.stable_key, s.name)}{other && <span className="ml-1 text-xs text-muted-foreground">(acceso total)</span>}</span>
          {active && <span className="text-xs text-primary">Activa</span>}
        </button>; })}</div>
    <Button className="sticky bottom-24 mt-5 h-12 w-full rounded-2xl" disabled={picked.length === 0} onClick={() => setStep(3)}>Continuar con {picked.length} materia(s)</Button>
  </div>;

  return <div>{Steps}{Back(2)}
    <h2 className="text-lg font-semibold">Resumen</h2>
    <Card className="mt-3">
      <p className="text-sm text-muted-foreground">{program && labels[program]}</p>
      <ul className="mt-3 space-y-2 text-sm">{(quote?.lines ?? picked.map((k) => ({ subjectKey: k, amountMinor: 0, addon: false }))).map((l) => { const s = ws.subjects.find((x) => x.stable_key === l.subjectKey); return <li key={l.subjectKey} className="flex justify-between gap-3"><span className="min-w-0">{s ? name(s.stable_key, s.name) : l.subjectKey}{l.addon && <span className="block text-xs text-muted-foreground">Materia adicional</span>}</span><span className="shrink-0 font-medium">{o.superuser ? "Incluida" : quote ? formatAmount(l.amountMinor, quote.currency, loc) : "—"}</span></li>; })}</ul>
      <div className="mt-4 flex items-end justify-between border-t pt-3"><span className="text-sm">Total del mes</span><span className="text-2xl font-semibold">{o.superuser ? formatAmount(0, quote?.currency ?? "USD", loc) : quote ? formatAmount(quote.totalMinor, quote.currency, loc) : "—"}</span></div>
      <p className="mt-1 text-xs text-muted-foreground">Pago de 1 mes. Precio final con impuestos e IA incluidos. Al terminar el mes, renuevas desde aquí.</p>
    </Card>
    {!o.superuser && <section className="mt-4"><h3 className="text-sm font-semibold">Medio de pago</h3>
      {o.providers.length === 0 ? <p className="mt-2 rounded-2xl bg-accent p-3 text-sm">Los pagos en línea todavía no están habilitados para tu país. Vuelve pronto.</p>
        : <div className="mt-2 space-y-2">{o.providers.map((p) => <label key={p.id} className={`flex items-center gap-3 rounded-2xl bg-card p-3 text-sm shadow-soft ring-2 ${chosenProvider === p.id ? "ring-primary" : "ring-transparent"}`}><input type="radio" name="provider" checked={chosenProvider === p.id} onChange={() => setProvider(p.id)} />{p.name}{p.mode === "test" && <span className="ml-auto text-xs text-muted-foreground">modo prueba</span>}</label>)}</div>}
    </section>}
    <Button className="mt-5 h-12 w-full rounded-2xl shadow-glow" disabled={busy || (!o.superuser && (!quote || !chosenProvider))} onClick={() => void pay()}>
      {o.superuser ? <><Sparkles className="h-4 w-4" />{busy ? "Activando…" : "Activar y empezar"}</> : <><CreditCard className="h-4 w-4" />{busy ? "Abriendo pago…" : quote ? `Pagar ${formatAmount(quote.totalMinor, quote.currency, loc)}` : "Pagar"}</>}
    </Button>
  </div>;
}
