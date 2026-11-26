import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ArrowLeft, Plus, BookOpen, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { protoHead } from "@/components/proto/AppShell";
import { AcademicSubjectEditor } from "@/components/academia/AcademicSubjectEditor";
import { AcademicSourceEditor } from "@/components/academia/AcademicSourceEditor";
import { EditorVerification } from "@/components/academia/EditorVerification";
import { readEditorialCatalog } from "@/lib/academia/editorial-adapter";
import { requireAdminPage } from '@/lib/admin/access';
import { statusLabels, type EditorialStatus } from "../../../backend/curriculum/editorial";

export const Route = createFileRoute("/_authenticated/academia")({
  loader: () => requireAdminPage('academia'),
  head: () => protoHead("Academia editorial", "Revisión privada del catálogo, versiones, fuentes y denominaciones nacionales de NODEV52."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["editorial-catalog"], queryFn: readEditorialCatalog });
  const [verified, setVerified] = useState(false);
  const [tab, setTab] = useState<"subjects" | "sources">("subjects");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [level, setLevel] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [newSource, setNewSource] = useState(false);
  const saved = () => { void qc.invalidateQueries({ queryKey: ["editorial-catalog"] }); void qc.invalidateQueries({ queryKey: ["editorial-detail"] }); void qc.invalidateQueries({ queryKey: ["materias"] }); };
  const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const rows = q.data?.subjects.filter((s) => (!status || s.status === status) && (!level || s.level === level) && normalize(`${s.name} ${s.stable_key}`).includes(normalize(search))) ?? [];
  const subject = q.data?.subjects.find((s) => s.id === selected);
  const sources = q.data?.sources.filter((s) => normalize(s.title).includes(normalize(search))) ?? [];
  const source = q.data?.sources.find((s) => s.id === sourceId) ?? null;
  return <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-6">
    <header className="mb-5 flex items-start gap-3"><Button asChild size="icon" variant="outline" className="shrink-0"><Link to="/administracion" aria-label="Volver al panel"><ArrowLeft className="h-4 w-4" /></Link></Button><div><p className="text-xs text-muted-foreground">NODEV52 · Panel privado</p><h1 className="text-2xl font-semibold">Academia editorial</h1></div></header>
    {q.isLoading ? <p>Cargando…</p> : q.error ? <p role="alert" className="text-destructive">{q.error instanceof Error ? q.error.message : "No se pudo cargar el catálogo."}</p> : q.data && <>
      <EditorVerification onVerified={setVerified} />
      <div className="mt-5 flex gap-2" role="group" aria-label="Vista editorial"><Button variant={tab === "subjects" ? "default" : "outline"} onClick={() => { setTab("subjects"); setSearch(""); }}><BookOpen className="h-4 w-4" />Materias</Button><Button variant={tab === "sources" ? "default" : "outline"} onClick={() => { setTab("sources"); setSearch(""); }}><Library className="h-4 w-4" />Fuentes</Button></div>
      <div className="mt-4 flex flex-wrap items-center gap-2"><div className="relative basis-full sm:min-w-48 sm:flex-1 sm:basis-auto"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><input aria-label="Buscar en academia" placeholder={tab === "subjects" ? "Materia o código" : "Buscar fuente"} value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 w-full rounded-lg border bg-card pl-9 pr-3 text-sm" /></div>
        {tab === "subjects" ? <><select aria-label="Filtrar nivel" value={level} onChange={(e) => setLevel(e.target.value)} className="h-10 max-w-full rounded-lg border bg-card px-2 text-sm"><option value="">Todos los niveles</option><option value="primaria">Primaria</option><option value="secundaria">Secundaria</option><option value="universidad">Universidad</option></select><select aria-label="Filtrar estado" value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 max-w-full rounded-lg border bg-card px-2 text-sm"><option value="">Todos los estados</option>{(Object.keys(statusLabels) as EditorialStatus[]).map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></> : <Button variant="outline" onClick={() => { setNewSource(true); setSourceId(null); }}><Plus className="h-4 w-4" />Nueva fuente</Button>}
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="min-w-0"><p className="mb-3 text-xs text-muted-foreground">{tab === "subjects" ? `${rows.length} versiones` : `${sources.length} fuentes`}</p><ul className="max-h-[65vh] divide-y overflow-y-auto border-y">
          {tab === "subjects" ? rows.map((s) => <li key={s.id}><Button variant="ghost" onClick={() => setSelected(s.id)} className={`h-auto w-full justify-start whitespace-normal rounded-none px-2 py-3 text-left ${selected === s.id ? "bg-accent" : ""}`}><span className="min-w-0"><span className="block break-words">{s.name}</span><span className="mt-1 block break-all font-mono text-xs text-muted-foreground">{s.stable_key} · v{s.version} · {statusLabels[s.status]}</span></span></Button></li>) : sources.map((s) => <li key={s.id}><Button variant="ghost" onClick={() => { setSourceId(s.id); setNewSource(false); }} className={`h-auto w-full justify-start whitespace-normal rounded-none px-2 py-3 text-left ${sourceId === s.id ? "bg-accent" : ""}`}><span className="min-w-0"><span className="block break-words">{s.title}</span><span className="mt-1 block text-xs text-muted-foreground">{s.country ?? "Internacional"} · {s.reviewed_at ? "Revisada" : "Revisión pendiente"}</span></span></Button></li>)}
        </ul></section>
        <section className="min-w-0">{tab === "subjects" && subject ? <AcademicSubjectEditor key={subject.id} subject={subject} subjects={q.data.subjects} sources={q.data.sources} verified={verified} onSaved={saved} onPick={setSelected} /> : tab === "sources" && (source || newSource) ? <AcademicSourceEditor key={source?.id ?? "new"} source={source} verified={verified} onSaved={saved} /> : <p className="py-6 text-sm text-muted-foreground">{tab === "subjects" ? "Selecciona una materia" : "Selecciona una fuente"}</p>}</section>
      </div>
    </>}
  </main>;
}