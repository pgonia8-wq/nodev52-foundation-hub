import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { groupForStudent, type EduLevel, type LevelSubject } from "@/lib/academia/levelSubjects";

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
      const [st, sub] = await Promise.all([
        supabase.from("student_profiles").select("id, display_name, level, declared_grade").order("created_at"),
        supabase.from("subjects").select("id, name, level").neq("status", "retired"),
      ]);
      if (st.error) throw st.error;
      if (sub.error) throw sub.error;
      return { students: st.data ?? [], subjects: (sub.data ?? []) as LevelSubject[] };
    },
  });

  return (
    <AppShell title="Mis materias" back>
      {loading || q.isLoading ? <p className="text-muted-foreground">Cargando…</p>
        : !user ? <Card><p>Inicia sesión para ver tus materias.</p><Link to="/auth" search={{ next: "/materias" }} className="mt-3 inline-block font-semibold text-primary">Entrar</Link></Card>
        : q.error ? <p className="text-destructive">No se pudieron cargar las materias.</p>
        : <Content data={q.data!} studentId={studentId} onPick={setStudentId} />}
    </AppShell>
  );
}

function Content({ data, studentId, onPick }: {
  data: { students: { id: string; display_name: string; level: EduLevel; declared_grade: string }[]; subjects: LevelSubject[] };
  studentId: string | null; onPick: (id: string) => void;
}) {
  if (data.students.length === 0) return <Card><p>Aún no hay un estudiante registrado.</p><Link to="/cuenta" className="mt-3 inline-block font-semibold text-primary">Ir a mi cuenta</Link></Card>;
  const student = data.students.find((s) => s.id === studentId) ?? data.students[0]!;
  const { current, rest } = groupForStudent(data.subjects, student.level, student.declared_grade);
  const school = student.level !== "universidad";

  return (
    <>
      {data.students.length > 1 && (
        <div className="mb-4 flex gap-2 overflow-x-auto">
          {data.students.map((s) => (
            <button key={s.id} onClick={() => onPick(s.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm ${s.id === student.id ? "bg-primary text-primary-foreground" : "bg-card shadow-soft"}`}>{s.display_name}</button>
          ))}
        </div>
      )}
      <p className="text-sm text-muted-foreground">{LEVEL_LABEL[student.level]}{school ? ` · ${student.declared_grade} (declarado)` : ""}</p>
      {current.length + rest.length === 0 && <Card className="mt-3"><p className="text-sm text-muted-foreground">Las materias de {LEVEL_LABEL[student.level]} todavía están en revisión y aparecerán aquí cuando se publiquen.</p></Card>}
      {school && current.length > 0 && <Section title="Tu año" items={current} />}
      {rest.length > 0 && <Section title={school ? "Otros años de tu nivel (para repasar o avanzar)" : "Materias de universidad"} items={rest} />}
    </>
  );
}

function Section({ title, items }: { title: string; items: LevelSubject[] }) {
  return (
    <>
      <h2 className="mt-6 text-lg font-semibold">{title}</h2>
      <div className="mt-3 space-y-3">
        {items.map((s) => (
          <Link key={s.id} to="/aula" className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><BookOpen className="h-5 w-5" /></div>
            <p className="min-w-0 flex-1 font-semibold">{s.name}</p>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </>
  );
}
