import { accessCopy } from "@/lib/access-copy";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/reset-password")({
  headers: () => ({ Vary: "Accept-Language" }),
  head: ({ match }) => protoHead(accessCopy(match.context.accessLang)("Nueva contraseña"), accessCopy(match.context.accessLang)("Define una nueva contraseña para tu cuenta NODEV52.")),
  component: Page,
});

function Page() {
  const { accessLang } = Route.useRouteContext();
  const t = accessCopy(accessLang);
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
        if (!needsCode || code.length !== 6) { setNeedsCode(true); toast.message(t("Escribe el código de 6 dígitos de tu app de verificación.")); return; }
        const factors = await supabase.auth.mfa.listFactors();
        const factor = factors.data?.totp.find((f) => f.status === "verified");
        if (!factor) throw new Error(t("No se encontró tu verificación en dos pasos."));
        const v = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
        if (v.error) throw new Error(t("Código inválido o vencido."));
      }
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw new Error(accessLang === "pt-BR" ? t("No se pudo guardar") : error.message);
      toast.success(t("Contraseña actualizada"));
      navigate({ to: "/cuenta" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("No se pudo guardar"));
    } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <h1 className="text-3xl font-semibold">{t("Nueva contraseña")}</h1>
      <form onSubmit={save} className="mt-6 space-y-3 rounded-3xl bg-card p-5 shadow-soft">
        <input required minLength={8} type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={t("Mínimo 8 caracteres")} aria-label={t("Nueva contraseña")} className="w-full rounded-2xl border bg-background px-4 py-3" />
        {needsCode && (
          <label className="block text-sm font-medium">{t("Código de verificación (6 dígitos)")}
            <input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 tracking-widest" />
          </label>
        )}
        <button disabled={busy} className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{needsCode ? t("Verificar y guardar") : t("Guardar")}</button>
      </form>
    </div>
  );
}
