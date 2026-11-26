import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { protoHead } from "@/components/proto/AppShell";
import { EditorVerification } from "@/components/academia/EditorVerification";
import { supabase } from "@/integrations/supabase/client";
import { COUNTRIES } from "@/lib/identity/rules";
import { requireAdminPage } from '@/lib/admin/access';
import { currencies, currencyDigits, formatAmount, programCodes, programLabels } from "../../../backend/commercial/pricing";

export const Route = createFileRoute("/_authenticated/tarifas")({
  loader: () => requireAdminPage('subscriptions'),
  head: () => protoHead("Gestión de tarifas", "Administración privada del tarifario mensual de NODEV52 por país."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const [country, setCountry] = useState("MX");
  const [verified, setVerified] = useState(false);
  const q = useQuery({ queryKey: ["tariff-admin", country], queryFn: async () => {
    const permitted = await supabase.rpc('admin_can', { _permission: 'subscriptions' }); if (permitted.error || permitted.data !== true) throw new Error("forbidden");
    const [rows, history] = await Promise.all([
      supabase.from("commercial_tariffs").select("*").eq("country", country).order("effective_at", { ascending: false }),
      supabase.from("tariff_changes").select("*").eq("country", country).order("recorded_at", { ascending: false }).limit(60),
    ]);
    if (rows.error) throw rows.error; if (history.error) throw history.error;
    return { rows: rows.data, history: history.data };
  } });
  const currency = currencies[country] ?? "USD";
  const now = Date.now();
  return <main className="mx-auto min-h-screen max-w-5xl px-4 py-6">
    <header className="mb-5 flex items-center gap-3"><Button asChild size="icon" variant="outline"><Link to="/administracion" aria-label="Volver al panel"><ArrowLeft className="h-4 w-4" /></Link></Button><div><p className="text-xs text-muted-foreground">Panel privado</p><h1 className="text-2xl font-semibold">Gestión de tarifas</h1></div></header>
    <EditorVerification onVerified={setVerified} />
    <label className="mt-4 block text-sm font-medium">País<select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1 block h-10 rounded-lg border bg-card px-3">{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name} · {currencies[c.code]}</option>)}</select></label>
    {q.isLoading ? <p className="mt-4">Cargando…</p> : q.error ? <p role="alert" className="mt-4 text-destructive">Acceso reservado al personal autorizado.</p> : q.data && <>
      <div className="mt-5 space-y-3">{programCodes.map((code) => {
        const rows = q.data.rows.filter((r) => r.program_code === code);
        const current = rows.find((r) => r.status === "published" && Date.parse(r.effective_at) <= now);
        const drafts = rows.filter((r) => r.status === "draft" || Date.parse(r.effective_at) > now);
        return <TariffRow key={code} code={code} country={country} currency={currency} current={current} drafts={drafts} verified={verified} onSaved={() => { void qc.invalidateQueries({ queryKey: ["tariff-admin"] }); void qc.invalidateQueries({ queryKey: ["current-tariffs"] }); }} />;
      })}</div>
      <h2 className="mt-8 text-lg font-semibold">Historial</h2>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b"><th className="py-2">Fecha</th><th>Programa</th><th>Anterior</th><th>Nuevo</th><th>Vigencia</th><th>Acción</th><th>Responsable</th></tr></thead><tbody>{q.data.history.map((h) => <tr key={h.id} className="border-b"><td className="py-2">{new Date(h.recorded_at).toLocaleString("es")}</td><td>{programLabels[h.program_code as keyof typeof programLabels]}</td><td>{h.previous_amount_minor == null ? "—" : formatAmount(h.previous_amount_minor, h.currency)}</td><td>{formatAmount(h.new_amount_minor, h.currency)}</td><td>{new Date(h.effective_at).toLocaleString("es")}</td><td>{h.action}</td><td className="font-mono text-xs">{h.actor_id?.slice(0, 8) ?? "Documento v1"}</td></tr>)}</tbody></table></div>
    </>}
  </main>;
}

type Row = { id: string; amount_minor: number; available: boolean; effective_at: string; status: string };
function TariffRow({ code, country, currency, current, drafts, verified, onSaved }: { code: keyof typeof programLabels; country: string; currency: string; current: Row | undefined; drafts: Row[]; verified: boolean; onSaved: () => void }) {
  const d = currencyDigits(currency);
  const [amount, setAmount] = useState(current ? String(current.amount_minor / 10 ** d) : "");
  const [available, setAvailable] = useState(current?.available ?? true);
  const [effective, setEffective] = useState(() => new Date(Date.now() + 60000).toISOString().slice(0, 16));
  const [busy, setBusy] = useState(false);
  async function run(publishId?: string) {
    setBusy(true);
    try {
      if (publishId) { const { error } = await supabase.rpc("tariff_publish", { _id: publishId }); if (error) throw error; }
      else {
        const minor = Math.round(Number(amount.replace(",", ".")) * 10 ** d);
        if (!Number.isSafeInteger(minor) || minor <= 0) throw new Error("Importe no válido");
        const { error } = await supabase.rpc("tariff_save", { _id: null as unknown as string, _country: country, _currency: currency, _program: code, _amount: minor, _available: available, _effective: new Date(effective).toISOString() });
        if (error) throw error;
      }
      toast.success(publishId ? "Tarifa publicada" : "Borrador guardado"); onSaved();
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo guardar"); } finally { setBusy(false); }
  }
  return <section className="rounded-2xl border bg-card p-4">
    <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">{programLabels[code]}</h2><p className="text-sm">Vigente: <strong>{current ? formatAmount(current.amount_minor, currency) : "Sin tarifa"}</strong>{current && !current.available ? " · no disponible" : ""}</p></div>
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <label className="text-sm">Precio final ({currency})<input aria-label={`Precio ${programLabels[code]}`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 block h-10 w-36 rounded-lg border bg-background px-3" /></label>
      <label className="text-sm">Entrada en vigor<input type="datetime-local" value={effective} onChange={(e) => setEffective(e.target.value)} className="mt-1 block h-10 rounded-lg border bg-background px-3" /></label>
      <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />Disponible</label>
      <Button disabled={!verified || busy} onClick={() => void run()}>Guardar borrador</Button>
    </div>
    {drafts.map((r) => <div key={r.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-3 text-sm"><span>{r.status === "draft" ? "Borrador" : "Programada"}: {formatAmount(r.amount_minor, currency)} · desde {new Date(r.effective_at).toLocaleString("es")}{r.available ? "" : " · no disponible"}</span>{r.status === "draft" && <Button size="sm" disabled={!verified || busy} onClick={() => void run(r.id)}>Publicar</Button>}</div>)}
  </section>;
}
