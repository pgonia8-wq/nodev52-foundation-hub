import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function EditorVerification({ onVerified }: { onVerified: (value: boolean) => void }) {
  const [verified, setVerified] = useState(false);
  const [factor, setFactor] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void Promise.all([supabase.auth.mfa.getAuthenticatorAssuranceLevel(), supabase.auth.mfa.listFactors()]).then(([aal, factors]) => {
      const ok = aal.data?.currentLevel === "aal2";
      setVerified(ok); onVerified(ok);
      setFactor(factors.data?.totp.find((f) => f.status === "verified")?.id ?? null);
    });
  }, [onVerified]);
  async function verify() {
    if (!factor) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code });
    setBusy(false);
    if (error) { setMessage("Código inválido o vencido."); return; }
    setVerified(true); onVerified(true); setCode(""); setMessage("");
  }
  if (verified) return <p className="flex items-center gap-2 text-sm text-primary"><ShieldCheck className="h-4 w-4" />Cuenta verificada</p>;
  return <div className="border-y py-4">
    {factor ? <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void verify(); }}><label className="text-sm">Código de verificación<input aria-label="Código editorial" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 block h-10 w-40 rounded-lg border bg-card px-3" /></label><Button disabled={busy || code.length !== 6} type="submit">Verificar cuenta</Button></form> : <Link to="/cuenta" className="text-sm font-medium text-primary">Activar verificación adicional en mi cuenta</Link>}
    {message && <p role="alert" className="mt-2 text-sm text-destructive">{message}</p>}
  </div>;
}