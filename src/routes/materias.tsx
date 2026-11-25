import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpen, ChevronRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COUNTRIES, type CountryCode } from "@/lib/identity/rules";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { groupForStudent, searchSubjects, type EduLevel, type LevelSubject } from "@/lib/academia/levelSubjects";

export const Route = createFileRoute("/materias")({
  head: () => protoHead("Mis materias", "Materias de NODEV52 según tu nivel educativo y año."),
  component: Page,
});

const LEVEL_LABEL: Record<EduLevel, string> = { primaria: "Primaria", secundaria: "Secundaria", universidad: "Universidad" };

function Page() {
  const { user, loading } = useAuth();
  const [studentId, setStudentId] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["materias", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [st, sub, refs] = await Promise.all([
        supabase.from("student_profiles").select("id, display_name, level, declared_grade, country").order("created_at"),
        supabase.from("subjects").select("id, name, level").neq("status", "retired"),
        supabase.from("subject_source_references").select("subject_id, country, content_sources(title, url)"),
      ]);
      if (st.error) throw st.error;
      if (sub.error) throw sub.error;
      if (refs.error) throw refs.error;
      return { students: st.data ?? [], subjects: (sub.data ?? []) as LevelSubject[], references: refs.data ?? [] };
    },
  });

  return (
    <AppShell title="Mis materias" back prototype={false}>
      {loading || q.isLoading ? <p className="text-muted-foreground">Cargando…</p>
        : !user ? <Card><p>Inicia sesión para ver tus materias.</p><Link to="/auth" search={{ next: "/materias" }} className="mt-3 inline-block font-semibold text-primary">Entrar</Link></Card>
        : q.error ? <p className="text-destructive">No se pudieron cargar las materias.</p>
        : q.data ? <Content data={q.data} studentId={studentId} onPick={setStudentId} /> : null}
    </AppShell>
  );
}

function Content({ data, studentId, onPick }: {
  data: { students: { id: string; display_name: string; level: EduLevel; declared_grade: string; country: string }[]; subjects: LevelSubject[]; references: SourceReference[] };
  studentId: string | null; onPick: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const student = data.students.find((s) => s.id === studentId) ?? data.students[0];
  if (!student) return <Card><p>Aún no hay un estudiante registrado.</p><Link to="/cuenta" className="mt-3 inline-block font-semibold text-primary">Ir a mi cuenta</Link></Card>;
  const { current, rest } = groupForStudent(data.subjects, student.level, student.declared_grade);
  const filteredCurrent = searchSubjects(current, search);
  const filteredRest = searchSubjects(rest, search);
  const references = data.references.filter((ref) => ref.country === student.country);
  const countryName = COUNTRIES.find((country) => country.code === student.country as CountryCode)?.name ?? student.country;
  const school = student.level !== "universidad";

  return (
    <>
      {data.students.length > 1 && (
        <div className="mb-4 flex gap-2 overflow-x-auto">
          {data.students.map((s) => (
            <Button key={s.id} variant={s.id === student.id ? "default" : "secondary"} onClick={() => { onPick(s.id); setSearch(""); setDraftSearch(""); }} className="shrink-0 rounded-full">{s.display_name}</Button>
          ))}
        </div>
      )}
      <p className="text-sm text-muted-foreground">{LEVEL_LABEL[student.level]}{school ? ` · ${student.declared_grade} (declarado)` : ""}</p>
      <form role="search" className="mt-4 flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); setSearch(draftSearch); }}>
        <div className="relative min-w-0 flex-1">
          <input type="search" aria-label="Buscar materias" placeholder="Buscar materias por nombre" value={draftSearch} onChange={(event) => { setDraftSearch(event.target.value); if (!event.target.value) setSearch(""); }} className="h-11 w-full rounded-2xl border bg-card px-3 text-sm outline-none focus:border-primary" />
        </div>
        <Button type="submit" size="icon" aria-label="Buscar" title="Buscar" className="h-11 w-11 shrink-0 rounded-2xl"><Search /></Button>
        {search && <Button type="button" size="icon" variant="ghost" aria-label="Limpiar búsqueda" title="Limpiar búsqueda" onClick={() => { setSearch(""); setDraftSearch(""); }}><X /></Button>}
      </form>
      {current.length + rest.length === 0 && <Card className="mt-3"><p className="text-sm text-muted-foreground">Las materias de {LEVEL_LABEL[student.level]} todavía están en revisión y aparecerán aquí cuando se publiquen.</p></Card>}
      {search && filteredCurrent.length + filteredRest.length === 0 && <p className="mt-6 text-sm text-muted-foreground">No se encontraron materias con ese nombre en tu nivel.</p>}
      {school && filteredCurrent.length > 0 && <Section title="Tu año" items={filteredCurrent} references={references} countryName={countryName} />}
      {filteredRest.length > 0 && <Section title={school ? "Otros años de tu nivel (para repasar o avanzar)" : "Materias de universidad"} items={filteredRest} references={references} countryName={countryName} />}
    </>
  );
}

type SourceReference = { subject_id: string; country: string | null; content_sources: { title: string; url: string | null } | null };

function Section({ title, items, references, countryName }: { title: string; items: LevelSubject[]; references: SourceReference[]; countryName: string }) {
  return (
    <>
      <h2 className="mt-6 text-lg font-semibold">{title}</h2>
      <div className="mt-3 space-y-3">
        {items.map((s) => (
          <div key={s.id} className="rounded-3xl bg-card p-4 shadow-soft">
          <Link to="/aula" className="flex items-center gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><BookOpen className="h-5 w-5" /></div>
            <p className="min-w-0 flex-1 font-semibold">{s.name}</p>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </Link>
          {references.some((ref) => ref.subject_id === s.id && ref.content_sources) && <details className="mt-3 border-t pt-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer">Fuentes de {countryName}</summary>
            {references.filter((ref) => ref.subject_id === s.id).map((ref, index) => ref.content_sources && <p key={index} className="mt-2 break-words">
              {ref.content_sources.url && /^https?:\/\//.test(ref.content_sources.url) ? <a href={ref.content_sources.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{ref.content_sources.title}</a> : ref.content_sources.title}
            </p>)}
          </details>}
          </div>
        ))}
      </div>
    </>
  );
}
