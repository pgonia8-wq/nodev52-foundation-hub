import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { User, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { COUNTRIES, localeForCountry, type CountryCode } from "@/lib/identity/rules";
import { StudentForm } from "@/components/identity/StudentForm";
import { protoHead } from "@/components/proto/AppShell";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => protoHead("Configura tu cuenta", "Elige si eres estudiante adulto o tutor de un menor."),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const [type, setType] = useState<"adult" | "guardian" | null>(null);
  const [step, setStep] = useState<"account" | "student">("account");
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryCode>("MX");
  const [accepted, setAccepted] = useState(false);

  async function saveAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!type) return;
    const { error } = await supabase.rpc("complete_onboarding", { _type: type, _name: name, _country: country, _locale: localeForCountry(country) });
    if (error) { toast.error(error.message); return; }
    if (type === "adult") setStep("student"); else navigate({ to: "/cuenta" });
  }

  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <h1 className="text-3xl font-semibold">{step === "account" ? "¿Quién usará NODEV52?" : "Tu perfil de estudiante"}</h1>
      {step === "account" ? (
        <form onSubmit={saveAccount} className="mt-6 space-y-4">
          <div className="grid gap-3">
            {([["adult", User, "Soy estudiante de 18 años o más", "Controlo mi cuenta y mis informes."], ["guardian", Users, "Soy padre, madre o tutor", "Registro y gestiono a estudiantes menores de 18."]] as const).map(([v, I, t, d]) => (
              <button type="button" key={v} onClick={() => setType(v)} className={`flex items-center gap-4 rounded-3xl bg-card p-4 text-left shadow-soft ring-2 ${type === v ? "ring-primary" : "ring-transparent"}`}>
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><I className="h-5 w-5" /></div>
                <div><p className="font-semibold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
              </button>
            ))}
          </div>
          <div className="space-y-3 rounded-3xl bg-card p-5 shadow-soft">
            <label className="block text-sm font-medium">Tu nombre
              <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-2xl border bg-background px-4 py-3" />
            </label>
            <label className="block text-sm font-medium">País
              <select value={country} onChange={(e) => setCountry(e.target.value as CountryCode)} className="mt-1 w-full rounded-2xl border bg-background px-4 py-3">
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1" />
              Acepto los términos (v1). Entiendo que NODEV52 es apoyo educativo extracurricular y no acredita estudios.
            </label>
          </div>
          <button disabled={!type || !accepted} className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">Continuar</button>
        </form>
      ) : (
        <div className="mt-6">
          <StudentForm expect="adult" defaultCountry={country} submitLabel="Crear mi perfil" onSubmit={async (v) => {
            const { error } = await supabase.rpc("create_self_student", { _name: v.name, _country: v.country, _locale: v.locale, _birth_year: v.birthYear, _level: v.level, _grade: v.grade });
            if (error) { toast.error(error.message); return; }
            navigate({ to: "/cuenta" });
          }} />
        </div>
      )}
    </div>
  );
}
