import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/reset-password")({
  head: () => protoHead("Nueva contraseña", "Define una nueva contraseña para tu cuenta NODEV52."),
  component: Page,
});

function Page() {
  const [pw, setPw] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal.data?.nextLevel === "aal2" && aal.data.currentLevel !== "aal2") {
        if (!needsCode || code.length !== 6) { setNeedsCode(true); toast.message("Escribe el código de 6 dígitos de tu app de verificación."); return; }
        const factors = await supabase.auth.mfa.listFactors();
        const factor = factors.data?.totp.find((f) => f.status === "verified");
        if (!factor) throw new Error("No se encontró tu verificación en dos pasos.");
        const v = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
        if (v.error) throw new Error("Código inválido o vencido.");
      }
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success("Contraseña actualizada");
      navigate({ to: "/cuenta" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
    } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <h1 className="text-3xl font-semibold">Nueva contraseña</h1>
      <form onSubmit={save} className="mt-6 space-y-3 rounded-3xl bg-card p-5 shadow-soft">
        <input required minLength={8} type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres" aria-label="Nueva contraseña" className="w-full rounded-2xl border bg-background px-4 py-3" />
        {needsCode && (
          <label className="block text-sm font-medium">Código de verificación (6 dígitos)
            <input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 tracking-widest" />
          </label>
        )}
        <button disabled={busy} className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{needsCode ? "Verificar y guardar" : "Guardar"}</button>
      </form>
    </div>
  );
}
