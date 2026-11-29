import { AdultControl, SharedReports } from "@/components/identity/AdultControl";
import { createFileRoute, useNavigate, Navigate, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { LogOut, UserPlus, ShieldCheck, BadgeCheck, Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMyEntitlements } from "@/lib/identity/entitlements.functions";
import { StudentForm } from "@/components/identity/StudentForm";
import { protoHead } from "@/components/proto/AppShell";
import { MfaCard } from "@/components/identity/MfaCard";

export const Route = createFileRoute("/_authenticated/cuenta")({
  head: () => protoHead("Mi cuenta", "Cuenta, estudiantes, tutores y suscripción en NODEV52."),
  component: Page,
});

const CONSENT_VERSION = "tutor-v1";

function Page() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchEnt = useServerFn(getMyEntitlements);
  const [adding, setAdding] = useState(false);

  const data = useQuery({
    queryKey: ["account"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      const [p, r, s, g, n] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid!).maybeSingle(),
        supabase.from("user_roles").select("role"),
        supabase.from("student_profiles").select("*").order("created_at"),
        supabase.from("guardian_relationships").select("*"),
        supabase.from("notification_prefs").select("*").maybeSingle(),
      ]);
      return { profile: p.data, roles: (r.data ?? []).map((x) => x.role), students: s.data ?? [], rels: g.data ?? [], prefs: n.data };
    },
  });
  const ent = useQuery({ queryKey: ["entitlements"], queryFn: () => fetchEnt() });

  if (data.isLoading) return <p className="p-10 text-center text-muted-foreground">Cargando…</p>;
  if (data.data && !data.data.profile?.onboarded) return <Navigate to="/onboarding" />;
  const d = data.data!;
  const isGuardian = d.roles.includes("guardian");
  const isStaff = d.roles.includes("owner") || d.roles.includes("employee");

  async function togglePref(key: "product_updates", value: boolean) {
    const { error } = await supabase.from("notification_prefs").update({ [key]: value, updated_at: new Date().toISOString() }).eq("user_id", d.profile!.id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["account"] });
  }

  return (
    <div className="mx-auto max-w-md px-5 pb-16 pt-8">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{isGuardian ? "Cuenta de tutor" : "Cuenta de estudiante adulto"}</p>
          <h1 className="truncate text-2xl font-semibold">{d.profile?.display_name}</h1>
        </div>
        <button aria-label="Salir" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/auth", search: { next: undefined } }); }} className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft"><LogOut className="h-4 w-4" /></button>
      </header>

      <h2 className="mt-8 text-lg font-semibold">{isGuardian ? "Mis estudiantes" : "Mi perfil de estudiante"}</h2>
      <div className="mt-3 space-y-3">
        {d.students.length === 0 && <p className="rounded-3xl bg-card p-5 text-sm text-muted-foreground shadow-soft">Aún no hay estudiantes registrados.</p>}
        {d.students.map((s) => {
          const e = ent.data?.find((x) => x.student_id === s.id && x.active);
          return (
            <div key={s.id} className="rounded-3xl bg-card p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.display_name}</p>
                  <p className="text-sm text-muted-foreground">{s.level} · {s.declared_grade} (declarado, no verificado) · {s.country}</p>
                </div>
                {s.is_minor && <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs text-accent-foreground">Menor</span>}
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm">
                <BadgeCheck className={`h-4 w-4 ${e ? "text-success" : "text-muted-foreground"}`} />
                {e ? `Plan ${e.plan} · ${e.program} · hasta ${new Date(e.valid_until).toLocaleDateString()}` : "Sin suscripción activa"}
              </div>
              {s.owner_user_id===d.profile?.id && <AdultControl mode="permission" student={s.id} />}
              {s.is_minor && <p className="mt-3 text-xs text-muted-foreground">Recibirás informes educativos de este estudiante, no sus conversaciones privadas.</p>}
              {isGuardian && d.rels.some((r) => r.student_id === s.id && !r.revoked_at) && <GuardianActions studentId={s.id} onDone={() => qc.invalidateQueries({ queryKey: ["account"] })} />}
            </div>
          );
        })}
      </div>

      {!isGuardian && d.students.length === 0 && <Button asChild className="mt-4 h-12 w-full rounded-2xl"><Link to="/onboarding">Completar o corregir mi registro</Link></Button>}

      {isGuardian && (
        adding ? (
          <div className="mt-4">
            <StudentForm expect="minor" defaultCountry={(d.profile?.country ?? "MX") as never} submitLabel="Registrar estudiante"
              extra={<label className="flex items-start gap-2 text-sm"><input type="checkbox" required className="mt-1" />Declaro ser padre, madre o tutor legal y doy mi consentimiento ({CONSENT_VERSION}). Recibiré informes educativos, no las conversaciones privadas del estudiante.</label>}
              onSubmit={async (v) => {
                const { error } = await supabase.rpc("create_minor_student", { _name: v.name, _country: v.country, _locale: v.locale, _birth_date: v.birthDate, _level: v.level, _grade: v.grade, _consent_version: CONSENT_VERSION });
                if (error) { toast.error(error.message); return; }
                toast.success("Estudiante registrado"); setAdding(false); qc.invalidateQueries({ queryKey: ["account"] });
              }} />
          </div>
        ) : (
          <button onClick={() => setAdding(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-glow"><UserPlus className="h-4 w-4" /> Registrar estudiante menor</button>
        )
      )}

      <p>Mi ID de cuenta: <code>{d.profile?.id}</code></p>{d.profile && <SharedReports key={d.profile.id} user={d.profile.id} />}
      <h2 className="mt-8 text-lg font-semibold">Comunicaciones</h2>
      <div className="mt-3 space-y-3 rounded-3xl bg-card p-5 text-sm shadow-soft">
        <div className="flex items-center gap-3"><Bell className="h-4 w-4 text-primary" /><span className="flex-1">Avisos de cuenta y seguridad</span><span className="text-muted-foreground">Siempre</span></div>
        <label className="flex items-center gap-3"><Bell className="h-4 w-4 text-muted-foreground" /><span className="flex-1">Novedades del producto</span>
          <input type="checkbox" checked={!!d.prefs?.product_updates} onChange={(e) => togglePref("product_updates", e.target.checked)} /></label>
      </div>

      {isStaff && (<><h2 className="mt-8 flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="h-5 w-5" /> Seguridad de administrador</h2><MfaCard /><Button asChild className="mt-4 w-full"><Link to="/panel">Abrir centro de control</Link></Button></>)}
    </div>
  );
}

function GuardianActions({ studentId, onDone }: { studentId: string; onDone: () => void }) {
  const [email, setEmail] = useState("");
  return (
    <div className="mt-4 space-y-2 border-t pt-4">
      <p className="text-xs text-muted-foreground">Máximo 2 tutores, con las mismas facultades. El segundo tutor necesita su propia cuenta de tutor.</p>
      <form className="flex gap-2" onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.rpc("add_co_guardian", { _student: studentId, _email: email, _consent_version: CONSENT_VERSION });
        if (error) { toast.error(error.message); return; }
        toast.success("Segundo tutor agregado"); setEmail(""); onDone();
      }}>
        <input required type="email" aria-label="Correo del segundo tutor" placeholder="Correo del segundo tutor" value={email} onChange={(e) => setEmail(e.target.value)} className="min-w-0 flex-1 rounded-2xl border bg-background px-3 py-2 text-sm" />
        <button className="rounded-2xl bg-primary px-3 text-sm font-semibold text-primary-foreground">Agregar</button>
      </form>
      <button className="text-xs text-destructive underline" onClick={async () => {
        if (!confirm("¿Dejar de ser tutor de este estudiante?")) return;
        const { error } = await supabase.rpc("revoke_guardianship", { _student: studentId, _reason: "self" });
        if (error) { toast.error(error.message); return; }
        toast.success("Tutela revocada"); onDone();
      }}>Revocar mi tutela</button>
    </div>
  );
}
