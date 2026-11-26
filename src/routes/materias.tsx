import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpen, Search, X, Plus, Check, Minus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { COUNTRIES } from "@/lib/identity/rules";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { groupForStudent, searchSubjects, type EduLevel } from "@/lib/academia/levelSubjects";
import { catalogName, catalogCopy, catalogLocale, type SubjectAlias } from "../../backend/curriculum/localization";
import { selectSubject } from "../../backend/curriculum/enrollment";
import { enrollmentAdapter } from "@/lib/academia/enrollment-adapter";
import { readAll } from "@/lib/academia/read-all";

export const Route = createFileRoute("/materias")({
  head: () => protoHead("Mis materias", "Catálogo y selección de materias NODEV52 según tu nivel, año y país."),
  component: Page,
});

type Subject = { id: string; stable_key: string; name: string; level: EduLevel; version: number };
type Student = { id: string; display_name: string; level: EduLevel; declared_grade: string; country: string };
type SourceReference = { subject_id: string; country: string | null; content_sources: { title: string; url: string | null } | null };
type Selection = { student_id: string; subject_stable_key: string };
type Data = { students: Student[]; subjects: Subject[]; references: SourceReference[]; aliases: SubjectAlias[]; selections: Selection[]; superuser: boolean };

function Page() {
  const { user, loading } = useAuth();
  const [studentId, setStudentId] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["materias", user?.id], enabled: !!user,
    queryFn: async (): Promise<Data> => {
      const [students, subjects, references, aliases, selections, su] = await Promise.all([
        readAll((a, b) => supabase.from("student_profiles").select("id, display_name, level, declared_grade, country").order("created_at").range(a, b)),
        readAll((a, b) => supabase.from("subjects").select("id, stable_key, name, level, version").eq("status", "published").order("stable_key").range(a, b)),
        readAll((a, b) => supabase.from("subject_source_references").select("subject_id, country, content_sources(title, url)").order("subject_id").order("source_id").range(a, b)),
        readAll((a, b) => supabase.from("subject_aliases").select("subject_stable_key,country,locale,alias").order("id").range(a, b)),
        readAll((a, b) => supabase.from("subject_enrollments").select("student_id,subject_stable_key").order("student_id").order("subject_stable_key").range(a, b)),
        supabase.from("superuser_access").select("user_id").maybeSingle(),
      ]);
      const latest = new Map<string, Subject>();
      for (const s of subjects) if ((latest.get(s.stable_key)?.version ?? 0) < s.version) latest.set(s.stable_key, s);
      return { students, subjects: [...latest.values()], references, aliases, selections, superuser: Boolean(su.data) };
    },
  });
  const student = q.data?.students.find((s) => s.id === studentId) ?? q.data?.students[0];
  const locale = catalogLocale(student?.country ?? "");
  const copy = catalogCopy[locale];
  return <AppShell title={copy.title} back prototype={false} locale={locale}>
    {loading || q.isLoading ? <p className="text-muted-foreground">{copy.loading}</p>
      : !user ? <Card><p>Inicia sesión para ver tus materias.</p><Link to="/auth" search={{ next: "/materias" }} className="mt-3 inline-block font-semibold text-primary">Entrar</Link></Card>
      : q.error ? <p role="alert" className="text-destructive">No se pudieron cargar las materias.</p>
      : q.data ? <Content data={q.data} studentId={studentId} onPick={setStudentId} /> : null}
  </AppShell>;
}

function Content({ data, studentId, onPick }: { data: Data; studentId: string | null; onPick: (id: string) => void }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const student = data.students.find((s) => s.id === studentId) ?? data.students[0];
  if (!student) return <Card><p>Aún no hay un estudiante registrado.</p><Link to="/cuenta" className="mt-3 inline-block font-semibold text-primary">Ir a mi cuenta</Link></Card>;
  const copy = catalogCopy[catalogLocale(student.country)];
  const activeStudentId = student.id;
  const selected = new Set(data.selections.filter((s) => s.student_id === student.id).map((s) => s.subject_stable_key));
  // Group by the canonical school year before translating names: language cannot change a student's level or year.
  const groups = groupForStudent(data.subjects, student.level, student.declared_grade, data.superuser);
  const display = (items: typeof groups.current) => items.flatMap((s) => {
    const original = data.subjects.find((r) => r.id === s.id);
    if (!original || (onlySelected && !selected.has(original.stable_key))) return [];
    const name = catalogName(original.stable_key, original.name, student.country, data.aliases);
    if (searchSubjects([{ ...original, name: `${name} ${original.name}` }], search).length === 0) return [];
    return [{ ...original, name }];
  });
  const current = display(groups.current), rest = display(groups.rest);
  const references = data.references.filter((ref) => ref.country === student.country);
  const countryName = COUNTRIES.find((c) => c.code === student.country)?.name ?? student.country;
  const school = student.level !== "universidad";
  const levelName = student.level === "primaria" ? copy.primary : school ? copy.secondary : copy.university;
  async function toggle(s: Subject) {
    if (busy) return;
    setBusy(s.stable_key);
    try {
      await selectSubject(enrollmentAdapter, activeStudentId, s.stable_key, !selected.has(s.stable_key));
      await qc.invalidateQueries({ queryKey: ["materias"] });
      toast.success(selected.has(s.stable_key) ? copy.removed : copy.saved);
    } catch { toast.error(copy.error); }
    finally { setBusy(null); }
  }
  return <div lang={catalogLocale(student.country)}>
    {data.students.length > 1 && <div className="mb-4 flex gap-2 overflow-x-auto">{data.students.map((s) => <Button key={s.id} variant={s.id === student.id ? "default" : "secondary"} onClick={() => { onPick(s.id); setSearch(""); setDraftSearch(""); setOnlySelected(false); }} className="shrink-0 rounded-full">{s.display_name}</Button>)}</div>}
    <p className="text-sm text-muted-foreground">{levelName}{school ? ` · ${student.declared_grade} (${copy.declared})` : ""}</p>
    <form role="search" className="mt-4 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(draftSearch); }}>
      <input type="search" aria-label={copy.search} placeholder={copy.search} value={draftSearch} onChange={(e) => { setDraftSearch(e.target.value); if (!e.target.value) setSearch(""); }} className="h-11 min-w-0 flex-1 rounded-2xl border bg-card px-3 text-sm outline-none focus:border-primary" />
      <Button type="submit" size="icon" aria-label={copy.find} title={copy.find} className="h-11 w-11 shrink-0 rounded-2xl"><Search /></Button>
      {search && <Button type="button" size="icon" variant="ghost" aria-label={copy.clear} title={copy.clear} onClick={() => { setSearch(""); setDraftSearch(""); }}><X /></Button>}
    </form>
    <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={copy.selected}>
      <Button size="sm" variant={!onlySelected ? "default" : "outline"} aria-pressed={!onlySelected} onClick={() => setOnlySelected(false)}>{copy.all}</Button>
      <Button size="sm" variant={onlySelected ? "default" : "outline"} aria-pressed={onlySelected} onClick={() => setOnlySelected(true)}><Check className="h-4 w-4" />{copy.selected} ({selected.size})</Button>
    </div>
    {current.length + rest.length === 0 && <p className="mt-6 text-sm text-muted-foreground">{copy.noMatch}</p>}
    {current.length > 0 && <Section title={school ? copy.year : copy.university} items={current} references={references} countryName={countryName} copy={copy} selected={selected} busy={busy} onToggle={toggle} />}
    {data.superuser && <p role="status" className="mt-4 rounded-2xl bg-accent p-3 text-xs">Acceso total de pruebas: puedes elegir cualquier materia de cualquier nivel sin pagar.</p>}
    {rest.length > 0 && <Section title={data.superuser ? "Acceso total · otros años y niveles" : copy.university} items={rest} references={references} countryName={countryName} copy={copy} selected={selected} busy={busy} onToggle={toggle} />}
  </div>;
}

type Copy = typeof catalogCopy[keyof typeof catalogCopy];
function Section({ title, items, references, countryName, copy, selected, busy, onToggle }: { title: string; items: Subject[]; references: SourceReference[]; countryName: string; copy: Copy; selected: Set<string>; busy: string | null; onToggle: (s: Subject) => Promise<void> }) {
  return <><h2 className="mt-6 text-lg font-semibold">{title}</h2><div className="mt-3 space-y-3">{items.map((s) => <div key={s.id} className="rounded-3xl bg-card p-4 shadow-soft">
    <div className="flex items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><BookOpen className="h-5 w-5" /></div><p className="min-w-0 flex-1 break-words font-semibold">{s.name}</p>
      <Button size="icon" variant={selected.has(s.stable_key) ? "secondary" : "outline"} aria-label={`${selected.has(s.stable_key) ? copy.remove : copy.select}: ${s.name}`} title={selected.has(s.stable_key) ? copy.remove : copy.select} aria-pressed={selected.has(s.stable_key)} disabled={busy !== null} onClick={() => void onToggle(s)} className="h-10 w-10 shrink-0 rounded-full">{busy === s.stable_key ? <span className="animate-pulse">…</span> : selected.has(s.stable_key) ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</Button>
    </div>
    {selected.has(s.stable_key) && <p className="mt-2 flex items-center gap-1 text-xs text-primary"><Check className="h-3 w-3" />{copy.saved}</p>}
    {references.some((ref) => ref.subject_id === s.id && ref.content_sources) && <details className="mt-3 border-t pt-3 text-xs text-muted-foreground"><summary className="cursor-pointer">{copy.sources} {countryName}</summary>{references.filter((ref) => ref.subject_id === s.id).map((ref, i) => ref.content_sources && <p key={i} className="mt-2 break-words">{ref.content_sources.url && /^https?:\/\//.test(ref.content_sources.url) ? <a href={ref.content_sources.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{ref.content_sources.title}</a> : ref.content_sources.title}</p>)}</details>}
  </div>)}</div></>;
}
