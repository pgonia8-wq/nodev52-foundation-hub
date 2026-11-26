import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CreditCard, GraduationCap, Sparkles, Target } from "lucide-react";
import { AppShell, Card } from "@/components/proto/AppShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { workspaceOptions } from "@/lib/clients/data";
import { catalogName } from "../../backend/curriculum/localization";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NODEV52 — Apoyo educativo con profesores IA" },
      { name: "description", content: "Elige programa y materias de tu año, paga tu mes y aprende con profesores IA limitados a cada materia." },
      { property: "og:title", content: "NODEV52 — Apoyo educativo con profesores IA" },
      { property: "og:description", content: "Programa, materias de tu año y profesor IA por materia. Apoyo extracurricular, no acredita estudios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  const ws = useQuery({ ...workspaceOptions(user?.id ?? ""), enabled: !!user });
  const su = useQuery({ queryKey: ["superuser", user?.id], enabled: !!user, queryFn: async () => Boolean((await supabase.from("superuser_access").select("user_id").maybeSingle()).data) });
  if (loading) return <AppShell prototype={false}><p>Cargando…</p></AppShell>;
  if (!user) return <AppShell prototype={false}>
    <div className="pt-6"><div className="grid h-12 w-12 place-items-center rounded-full bg-signal font-display font-bold text-primary-foreground">N</div>
      <h1 className="mt-5 text-3xl font-semibold">Aprende con un profesor IA para cada materia</h1>
      <p className="mt-3 text-muted-foreground">Elige tu programa, las materias de tu año y empieza hoy. Apoyo educativo extracurricular: no acredita ni reemplaza a tu escuela.</p>
      <ol className="mt-6 space-y-2 text-sm">{["Regístrate", "Elige programa y materias", "Paga tu mes y entra al aula"].map((t, i) => <li key={t} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-soft"><span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>{t}</li>)}</ol>
      <Button asChild className="mt-6 h-12 w-full rounded-2xl shadow-glow"><Link to="/auth" search={{ next: "/contratar" }}>Empezar</Link></Button>
    </div></AppShell>;
  const d = ws.data;
  const student = d?.students[0];
  const now = Date.now();
  const active = (d?.contracts ?? []).filter((c) => c.student_id === student?.id && c.status === "active" && (!c.period_end || Date.parse(c.period_end) > now));
  const activeKeys = new Set(active.map((c) => c.subject_stable_key));
  const selected = (d?.selections ?? []).filter((s) => s.student_id === student?.id).map((s) => s.subject_stable_key);
  const usable = su.data ? selected : selected.filter((k) => activeKeys.has(k));
  const subjectName = (k: string) => { const s = d?.subjects.find((x) => x.stable_key === k); return s && student ? catalogName(k, s.name, student.country, d!.aliases) : k; };
  return <AppShell prototype={false} locale={student?.country === "BR" ? "pt-BR" : "es"}>
    <header className="mb-5 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-full bg-signal font-display text-sm font-bold text-primary-foreground">N</div><div className="min-w-0"><p className="text-sm text-muted-foreground">Hola,</p><p className="truncate font-semibold">{student?.display_name ?? user.email}</p></div></header>
    {su.data && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-accent p-3 text-sm"><Sparkles className="h-4 w-4" />Acceso total de pruebas activo: todas las materias, sin pagar.</p>}
    {ws.isLoading ? <p>Cargando…</p> : !student ? <Card><p>Completa tu registro para empezar.</p><Button asChild className="mt-3 w-full"><Link to="/onboarding">Completar registro</Link></Button></Card> : <>
      {usable.length === 0 ? <Link to="/contratar" className="flex items-center gap-4 rounded-3xl bg-ocean p-5 text-primary-foreground shadow-float"><CreditCard className="h-7 w-7 shrink-0" /><div className="min-w-0 flex-1"><p className="font-display text-lg font-semibold">Elige programa y materias</p><p className="text-sm opacity-90">Ve el precio y empieza hoy</p></div><ArrowRight className="h-5 w-5" /></Link>
        : <section><h2 className="text-xl font-semibold">Mis aulas</h2><div className="mt-3 space-y-3">{usable.map((k) => <Link key={k} to="/aula-ia" search={{ student: student.id, subject: k }} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft"><GraduationCap className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 flex-1 font-semibold">{subjectName(k)}</span><ArrowRight className="h-4 w-4" /></Link>)}</div>
          <Link to="/contratar" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Agregar materias <ArrowRight className="h-4 w-4" /></Link></section>}
      <Link to="/evaluar" className="mt-4 flex items-center gap-4 rounded-3xl bg-sunrise p-5 text-primary-foreground shadow-float"><Target className="h-7 w-7 shrink-0" /><div className="min-w-0 flex-1"><p className="font-display text-lg font-semibold">Evaluaciones</p><p className="text-sm opacity-90">Las obligatorias aparecen aquí</p></div><ArrowRight className="h-5 w-5" /></Link>
      <Link to="/estudio" className="mt-4 flex items-center justify-between rounded-3xl bg-card p-5 font-semibold shadow-soft">Mi estudio, tareas y copias <ArrowRight className="h-5 w-5" /></Link>
    </>}
  </AppShell>;
}
