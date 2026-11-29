import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell, Card, protoHead } from "@/components/proto/AppShell";
import { confirmCheckout } from "@/lib/payments/checkout.functions";
import { formatAmount } from "../../../backend/commercial/pricing";

type Search = { order: string };
export const Route = createFileRoute("/_authenticated/pago")({
  validateSearch: (s: Record<string, unknown>): Search => ({ order: String(s["order"] ?? "") }),
  head: () => protoHead("Confirmación de pago", "Confirmación del pago de tu mes de apoyo educativo NODEV52."),
  component: Page,
});

function Page() {
  const { order } = Route.useSearch();
  const confirm = useServerFn(confirmCheckout);
  const qc = useQueryClient();
  const [state, setState] = useState<{ status: string; totalMinor?: number; currency?: string; detail?:string; mode?:string; error?: string }>({ status: "checking" });
  const tries = useRef(0);
  async function check() {
    try { const r = await confirm({ data: { orderId: order } }); setState(r); if (r.status === "paid") await qc.invalidateQueries({ queryKey: ["student-workspace"] }); return r.status; }
    catch (e) { setState({ status: "error", error: e instanceof Error ? e.message : "No se pudo comprobar el pago." }); return "error"; }
  }
  useEffect(() => {
    let stop = false;
    const loop = async () => { while (!stop && tries.current < 40) { tries.current++; const s = await check(); if (s !== "pending" && s !== "checking") return; await new Promise((r) => setTimeout(r, 4000)); } };
    void loop(); return () => { stop = true; };
  }, [order]); // eslint-disable-line react-hooks/exhaustive-deps
  return <AppShell title="Pago" back prototype={false}>
    {state.status === "paid" ? <Card><CheckCircle2 className="h-10 w-10 text-success" /><p className="mt-3 text-xl font-semibold">¡Pago confirmado!</p>{state.totalMinor && state.currency && <p className="mt-1 text-sm text-muted-foreground">{formatAmount(state.totalMinor, state.currency)} · 1 mes</p>}<p className="mt-2 text-sm">Tus materias ya están activas. Ya puedes entrar al aula con tu profesor IA.</p><Button asChild className="mt-4 h-12 w-full rounded-2xl"><Link to="/estudio">Ir a mis materias</Link></Button></Card>
      : state.mode ? <Card><h2>Esperando acreditación automática</h2><p>{state.mode==='test'?'PRUEBA: no envíes dinero.':''}</p><p>{formatAmount(state.totalMinor!,state.currency!)} · referencia: {order}</p><p className="whitespace-pre-wrap">{state.detail}</p><Button onClick={()=>void check()}>Consultar estado</Button></Card>
      : state.status === "error" ? <Card><p role="alert" className="text-destructive">{state.error}</p><Button className="mt-3 w-full" onClick={() => void check()}>Volver a comprobar</Button></Card>
      : <Card><p className="flex items-center gap-2 font-semibold"><Loader2 className="h-5 w-5 animate-spin" />Esperando la confirmación del pago…</p><p className="mt-2 text-sm text-muted-foreground">Completa el pago en la ventana del proveedor. Esta página se actualiza sola.</p><Button variant="outline" className="mt-4 w-full" onClick={() => void check()}>Ya pagué, comprobar ahora</Button><Link to="/contratar" className="mt-3 inline-block text-sm text-primary">Volver a elegir</Link></Card>}
  </AppShell>;
}
