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
  const navigate = useNavigate();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error(error.message); return; }
    toast.success("Contraseña actualizada");
    navigate({ to: "/cuenta" });
  }
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <h1 className="text-3xl font-semibold">Nueva contraseña</h1>
      <form onSubmit={save} className="mt-6 space-y-3 rounded-3xl bg-card p-5 shadow-soft">
        <input required minLength={8} type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres" className="w-full rounded-2xl border bg-background px-4 py-3" />
        <button className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground">Guardar</button>
      </form>
    </div>
  );
}
