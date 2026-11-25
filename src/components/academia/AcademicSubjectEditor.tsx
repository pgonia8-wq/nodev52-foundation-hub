import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Save, Plus, X, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COUNTRIES } from "@/lib/identity/rules";
import { academicRpc, readEditorialDetail, type AcademicSubject, type AcademicSource } from "@/lib/academia/editorial-adapter";
import { editorialTransitions, statusLabels } from "../../../backend/curriculum/editorial";
import { catalogName } from "../../../backend/curriculum/localization";
import { sourceCountryCode } from "../../../backend/curriculum/source-country";

export function AcademicSubjectEditor({ subject, subjects, sources, verified, onSaved, onPick }: { subject: AcademicSubject; subjects: AcademicSubject[]; sources: AcademicSource[]; verified: boolean; onSaved: () => void; onPick: (id: string) => void }) {
  const detail = useQuery({ queryKey: ["editorial-detail", subject.id], queryFn: () => readEditorialDetail(subject) });
  const [note, setNote] = useState("");
  const [name, setName] = useState(subject.name);
  const [busy, setBusy] = useState(false);
  const [country, setCountry] = useState("BR");
  const [alias, setAlias] = useState("");
  const [sourceId, setSourceId] = useState("");
  const field = "mt-1 block w-full rounded-lg border bg-card px-3 py-2 text-sm";
  const versions = subjects.filter((s) => s.stable_key === subject.stable_key).sort((a, b) => b.version - a.version);
  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    try { await work(); toast.success("Cambio guardado"); onSaved(); await detail.refetch(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  }
  const disabled = !verified || busy;
  const currentAlias = catalogName(subject.stable_key, subject.name, country, detail.data?.aliases ?? []);
  return <div className="min-w-0 space-y-6">
    <header><p className="break-all font-mono text-xs text-muted-foreground">{subject.stable_key} · v{subject.version} · {statusLabels[subject.status]}</p><h2 className="mt-2 break-words text-xl font-semibold">{subject.name}</h2></header>
    <label className="block text-sm">Versión<select aria-label="Versión de materia" value={subject.id} onChange={(e) => onPick(e.target.value)} className={field}>{versions.map((s) => <option key={s.id} value={s.id}>v{s.version} · {statusLabels[s.status]}</option>)}</select></label>
    <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Revisión editorial</h3>
      <label className="block text-sm">Motivo del cambio<textarea aria-label="Motivo del cambio" value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={field} /></label>
      <div className="flex flex-wrap gap-2">{editorialTransitions[subject.status].map((status) => <Button key={status} variant={status === "retired" ? "outline" : "default"} size="sm" disabled={disabled || note.trim().length < 3} onClick={() => void run(() => academicRpc("academic_transition", { _id: subject.id, _status: status, _note: note }))}>{status === "retired" ? "Retirar" : status === "published" ? "Publicar" : status === "in_review" ? "Enviar a revisión" : status === "approved" ? "Aprobar" : "Volver a borrador"}</Button>)}</div>
      <label className="block text-sm">Nombre de la nueva versión<input aria-label="Nombre de nueva versión" value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
      <Button variant="outline" disabled={disabled || note.trim().length < 3 || name.trim().length < 2} onClick={() => void run(async () => { const id = await academicRpc("academic_new_version", { _id: subject.id, _name: name, _note: note }); if (typeof id === "string") onPick(id); })}><Copy className="h-4 w-4" />Crear nueva versión</Button>
    </section>
    <section className="border-t pt-4"><h3 className="font-semibold">Competencias ({detail.data?.competencies.length ?? 0})</h3>{detail.data?.competencies.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Pendientes de documentación · B diferida</p> : <ul className="mt-2 space-y-2 text-sm">{detail.data?.competencies.map((c) => <li key={c.id}>{c.description}</li>)}</ul>}</section>
    <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Denominación por país</h3><label className="block text-sm">País<select aria-label="País de denominación" value={country} onChange={(e) => { setCountry(e.target.value); setAlias(""); }} className={field}>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
      <p className="break-words text-sm text-muted-foreground">{currentAlias}</p><label className="block text-sm">Denominación<input aria-label="Denominación local" value={alias} onChange={(e) => setAlias(e.target.value)} className={field} /></label><Button variant="outline" disabled={disabled || alias.trim().length < 2} onClick={() => void run(() => academicRpc("academic_save_alias", { _subject: subject.stable_key, _country: country, _locale: country === "BR" ? "pt-BR" : "es", _label: alias }))}><Save className="h-4 w-4" />Guardar denominación</Button>
    </section>
    <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Fuentes documentadas</h3>
      {detail.data?.references.map((ref) => <div key={`${ref.source_id}-${ref.country}`} className="flex items-start gap-2 text-sm"><span className="min-w-0 flex-1 break-words">{sources.find((s) => s.id === ref.source_id)?.title} · {ref.country ?? "Sin país exclusivo"}</span><Button size="icon" variant="ghost" title="Desvincular fuente" aria-label="Desvincular fuente" disabled={disabled} onClick={() => void run(() => academicRpc("academic_reference_form", { _fields: { subject: subject.id, source: ref.source_id, country: ref.country, linked: false } }))}><X className="h-4 w-4" /></Button></div>)}
      <label className="block text-sm">Fuente<select aria-label="Fuente a vincular" value={sourceId} onChange={(e) => setSourceId(e.target.value)} className={field}><option value="">Seleccionar fuente</option>{sources.map((s) => <option key={s.id} value={s.id}>{s.title} · {s.country ?? "Internacional"}</option>)}</select></label><Button variant="outline" disabled={disabled || !sourceId} onClick={() => void run(() => { const s = sources.find((r) => r.id === sourceId); return academicRpc("academic_reference_form", { _fields: { subject: subject.id, source: sourceId, country: sourceCountryCode(s?.country), linked: true } }); })}><Plus className="h-4 w-4" />Vincular fuente</Button>
    </section>
    <section className="border-t pt-4"><h3 className="flex items-center gap-2 font-semibold"><History className="h-4 w-4" />Historial</h3>{detail.isLoading && <p className="text-sm">Cargando…</p>}{detail.error && <p role="alert" className="text-sm text-destructive">No se pudo cargar el historial.</p>}<ul className="mt-3 space-y-3 text-sm">{detail.data?.history.map((e) => <li key={e.id}><p>{statusLabels[e.to_status]} · {new Date(e.created_at).toLocaleString("es")}</p><p className="break-words text-muted-foreground">{e.note ?? "Cambio editorial registrado"}</p><p className="break-all font-mono text-xs text-muted-foreground">{e.actor_id ?? "Importación documentada"}</p></li>)}{detail.data?.changes.map((e, i) => <li key={`audit-${i}`} className="break-words text-muted-foreground">{e.action} · {new Date(e.created_at).toLocaleString("es")}<p>{e.reason}</p></li>)}</ul></section>
  </div>;
}