import { useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COUNTRIES } from "@/lib/identity/rules";
import { academicRpc, type AcademicSource } from "@/lib/academia/editorial-adapter";
import { sourceCountryCode } from "../../../backend/curriculum/source-country";

export function AcademicSourceEditor({ source, verified, onSaved }: { source: AcademicSource | null; verified: boolean; onSaved: () => void }) {
  const [title, setTitle] = useState(source?.title ?? "");
  const [url, setUrl] = useState(source?.url ?? "");
  const [publisher, setPublisher] = useState(source?.publisher ?? "");
  const [license, setLicense] = useState(source?.license ?? "");
  const [country, setCountry] = useState(sourceCountryCode(source?.country) ?? "");
  const [retrieved, setRetrieved] = useState(source?.retrieved_at ?? "");
  const [reviewed, setReviewed] = useState(source?.reviewed_at ?? "");
  const [busy, setBusy] = useState(false);
  const field = "mt-1 block w-full rounded-lg border bg-card px-3 py-2 text-sm";
  async function save() {
    setBusy(true);
    try {
      const originalCode = sourceCountryCode(source?.country);
      const preservedCountry = source?.country && country === (originalCode ?? "") ? source.country : country;
      await academicRpc("academic_source_form", { _fields: { id: source?.id ?? null, title, url, publisher, license, country: preservedCountry, retrieved, reviewed } });
      toast.success("Fuente guardada"); onSaved();
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  }
  return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
    <h2 className="text-lg font-semibold">{source ? "Revisión de fuente" : "Nueva fuente"}</h2>
    <label className="block text-sm">Título<input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
    <label className="block text-sm">Enlace<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className={field} /></label>
    <label className="block text-sm">Organismo o autor<input value={publisher} onChange={(e) => setPublisher(e.target.value)} className={field} /></label>
    <label className="block text-sm">Licencia o condiciones de uso<textarea required rows={3} value={license} onChange={(e) => setLicense(e.target.value)} className={field} /></label>
    <label className="block text-sm">País documentado<select value={country} onChange={(e) => setCountry(e.target.value)} className={field}><option value="">{source?.country && !sourceCountryCode(source.country) ? source.country : "Sin país exclusivo"}</option>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Fecha de consulta<input required type="date" value={retrieved} onChange={(e) => setRetrieved(e.target.value)} className={field} /></label><label className="text-sm">Fecha de revisión<input type="date" value={reviewed} onChange={(e) => setReviewed(e.target.value)} className={field} /></label></div>
    <Button type="submit" disabled={!verified || busy}><Save className="h-4 w-4" />Guardar fuente</Button>
  </form>;
}