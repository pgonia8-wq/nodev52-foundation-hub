import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MODALITIES, type Modality } from "@/lib/academia/scope";
import { ScopeNotice } from "@/components/academia/ScopeNotice";
import { requireAdminPage } from '@/lib/admin/access';

export const Route = createFileRoute("/_authenticated/alcance-materias")({
  loader: () => requireAdminPage('academia'),
  head: () => ({ meta: [
    { title: "Alcance por materia — Panel NODEV52" },
    { name: "description", content: "Configuración interna del aviso de alcance y modalidades formativas por materia." },
    { property: "og:title", content: "Alcance por materia — Panel NODEV52" },
    { property: "og:description", content: "Configuración interna de alcance formativo." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Page,
});

type Row = { id: string; name: string; cfg: Cfg | null };
type Cfg = { requires_warning: boolean; warning_text: string | null; modalities: string[]; external_practice_competencies: string | null; supervision_requirements: string | null; review_status: string; updated_at: string };

function Page() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Row | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data, error } = await supabase.from("subjects").select("id,name,subject_scope_config(*)").eq("level", "universidad").order("name");
    if (error) { setMsg(error.message); return; }
    setRows((data ?? []).map((s) => {
      const c = s.subject_scope_config as unknown;
      return { id: s.id, name: s.name, cfg: (Array.isArray(c) ? c[0] : c) as Cfg | null };
    }));
  };
  useEffect(() => { void load(); }, []);
  const list = useMemo(() => rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())), [rows, q]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Alcance formativo por materia</h1>
      <p className="text-sm text-muted-foreground">Independiente del contrato del profesor IA. Solo personal autorizado puede guardar; cada cambio queda registrado con fecha y responsable.</p>
      {msg && <p className="mt-3 rounded-xl bg-muted p-3 text-sm">{msg}</p>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar materia" className="mt-4 w-full rounded-xl border bg-card px-3 py-2 text-sm" />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <ul className="max-h-[70vh] divide-y overflow-auto rounded-2xl bg-card shadow-soft">
          {list.map((r) => (
            <li key={r.id}>
              <button onClick={() => { setSel(r); setMsg(null); }} className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm ${sel?.id === r.id ? "bg-accent" : ""}`}>
                <span className="min-w-0 truncate">{r.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{r.cfg ? (r.cfg.requires_warning ? "⚠️ " : "") + r.cfg.review_status : "sin configurar"}</span>
              </button>
            </li>
          ))}
        </ul>
        {sel && <Editor key={sel.id} row={sel} onSaved={(m) => { setMsg(m); void load(); }} />}
      </div>
    </div>
  );
}

function Editor({ row, onSaved }: { row: Row; onSaved: (m: string) => void }) {
  const c = row.cfg;
  const [warn, setWarn] = useState(c?.requires_warning ?? false);
  const [text, setText] = useState(c?.warning_text ?? "");
  const [mods, setMods] = useState<string[]>(c?.modalities ?? []);
  const [ext, setExt] = useState(c?.external_practice_competencies ?? "");
  const [sup, setSup] = useState(c?.supervision_requirements ?? "");
  const [status, setStatus] = useState(c?.review_status ?? "propuesta");
  const toggle = (m: string) => setMods((x) => x.includes(m) ? x.filter((y) => y !== m) : [...x, m]);
  const save = async () => {
    const { error } = await supabase.from("subject_scope_config").upsert({
      subject_id: row.id, requires_warning: warn, warning_text: text.trim() || null, modalities: mods,
      external_practice_competencies: ext.trim() || null, supervision_requirements: sup.trim() || null, review_status: status,
    });
    onSaved(error ? `No se guardó: ${error.message}` : `Guardado: ${row.name}`);
  };
  return (
    <div className="space-y-3 rounded-2xl bg-card p-4 text-sm shadow-soft">
      <h2 className="font-semibold">{row.name}</h2>
      <label className="flex items-center gap-2"><input type="checkbox" checked={warn} onChange={(e) => setWarn(e.target.checked)} /> Requiere aviso de alcance</label>
      <label className="block">Texto propio (vacío = texto aprobado general)
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border bg-background p-2" /></label>
      <fieldset><legend className="font-medium">Modalidades formativas</legend>
        {(Object.keys(MODALITIES) as Modality[]).map((m) => (
          <label key={m} className="flex items-center gap-2"><input type="checkbox" checked={mods.includes(m)} onChange={() => toggle(m)} /> {MODALITIES[m]}</label>
        ))}</fieldset>
      <label className="block">Competencias que requieren práctica externa
        <textarea value={ext} onChange={(e) => setExt(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border bg-background p-2" /></label>
      <label className="block">Requisitos de supervisión o validación externa
        <textarea value={sup} onChange={(e) => setSup(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border bg-background p-2" /></label>
      <label className="block">Estado de revisión
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-xl border bg-background p-2">
          <option value="propuesta">Propuesta</option><option value="aprobada">Aprobada</option></select></label>
      <p className="font-medium">Vista previa para estudiante y tutor:</p>
      <ScopeNotice config={{ requires_warning: warn, warning_text: text }} />
      <button onClick={save} className="w-full rounded-xl bg-primary py-2 font-medium text-primary-foreground">Guardar</button>
    </div>
  );
}
