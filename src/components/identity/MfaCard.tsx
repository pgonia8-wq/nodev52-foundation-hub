import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// MFA (TOTP) obligatorio para propietario y empleados (Fase 1, tarea 4).
export function MfaCard() {
  const [enrolled, setEnrolled] = useState<boolean | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");

  useEffect(() => { supabase.auth.mfa.listFactors().then(({ data }) => setEnrolled((data?.totp ?? []).some((f) => f.status === "verified"))); }, []);

  async function start() {
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
    if (error) { toast.error(error.message); return; }
    setQr(data.totp.qr_code); setFactorId(data.id);
  }
  async function verify() {
    if (!factorId) return;
    const { data: ch, error: e1 } = await supabase.auth.mfa.challenge({ factorId });
    if (e1) { toast.error(e1.message); return; }
    const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: ch.id, code });
    if (error) { toast.error("Código incorrecto"); return; }
    toast.success("Verificación en dos pasos activada"); setEnrolled(true); setQr(null);
  }

  return (
    <div className="mt-3 rounded-3xl bg-card p-5 text-sm shadow-soft">
      {enrolled ? <p className="text-success">Verificación en dos pasos activa.</p> : qr ? (
        <div className="space-y-3">
          <img src={qr} alt="Código QR para tu app de autenticación" className="mx-auto h-44 w-44" />
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" placeholder="Código de 6 dígitos" className="w-full rounded-2xl border bg-background px-4 py-3" />
          <button onClick={verify} className="w-full rounded-2xl bg-primary py-3 font-semibold text-primary-foreground">Verificar</button>
        </div>
      ) : (
        <><p className="text-muted-foreground">Las cuentas de administración deben usar verificación en dos pasos.</p>
        <button onClick={start} className="mt-3 w-full rounded-2xl bg-primary py-3 font-semibold text-primary-foreground">Activar</button></>
      )}
    </div>
  );
}
