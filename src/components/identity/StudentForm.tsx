import { useState } from "react";
import { COUNTRIES, ageFromBirthDate, classifyAge, localeForCountry, type CountryCode } from "@/lib/identity/rules";

export interface StudentInput { name: string; country: CountryCode; birthDate: string; level: "primaria" | "secundaria" | "universidad"; grade: string; locale: "es" | "pt-BR" }

const field = "mt-1 w-full rounded-2xl border bg-background px-4 py-3 outline-none focus:border-primary";

export function StudentForm({ expect, defaultCountry, onSubmit, submitLabel, extra }: {
  expect: "minor" | "adult"; defaultCountry?: CountryCode; submitLabel: string;
  onSubmit: (v: StudentInput) => Promise<void>; extra?: React.ReactNode;
}) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryCode>(defaultCountry ?? "MX");
  const [birthDate, setBirthDate] = useState("");
  const [level, setLevel] = useState<StudentInput["level"]>("primaria");
  const [grade, setGrade] = useState("");
  const [busy, setBusy] = useState(false);
  const age = birthDate ? classifyAge(ageFromBirthDate(birthDate)) : null;
  const ageError =
    age === "too_young" ? "La edad mínima es 5 años." :
    age === "too_old" ? "La edad máxima es 99 años." :
    age && age !== expect ? (expect === "minor" ? "Esta persona tiene 18 años o más: debe crear su propia cuenta." : "Eres menor de 18: tu padre, madre o tutor debe registrarte.") : null;

  return (
    <form
      className="space-y-3 rounded-3xl bg-card p-5 shadow-soft"
      onSubmit={async (e) => {
        e.preventDefault();
        if (ageError || !birthDate) return;
        setBusy(true);
        try { await onSubmit({ name, country, birthDate, level, grade, locale: localeForCountry(country) }); } finally { setBusy(false); }
      }}
    >
      <label className="block text-sm font-medium">Nombre del estudiante
        <input required value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">País
          <select value={country} onChange={(e) => setCountry(e.target.value as CountryCode)} className={field}>
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Fecha de nacimiento
          <input required type="date" max={new Date().toISOString().slice(0, 10)} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={field} />
        </label>
      </div>
      {ageError && <p className="text-sm text-destructive">{ageError}</p>}
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">Nivel
          <select value={level} onChange={(e) => setLevel(e.target.value as StudentInput["level"])} className={field}>
            <option value="primaria">Primaria</option><option value="secundaria">Secundaria</option><option value="universidad">Universidad</option>
          </select>
        </label>
        <label className="block text-sm font-medium">Año/grado para empezar
          <input required value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Ej. 4.º" className={field} />
        </label>
      </div>
      <p className="rounded-2xl bg-accent px-4 py-3 text-xs text-accent-foreground">
        El año o grado lo declaras tú. NODEV52 no lo verifica con ninguna escuela y no es una institución educativa oficial.
      </p>
      {extra}
      <button disabled={busy || !!ageError} className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">{submitLabel}</button>
    </form>
  );
}
