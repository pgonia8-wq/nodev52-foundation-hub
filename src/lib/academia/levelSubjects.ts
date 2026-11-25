// Muestra solo materias del nivel del estudiante; en primaria/secundaria su año exacto va primero.
export type EduLevel = "primaria" | "secundaria" | "universidad";
export interface LevelSubject { id: string; name: string; level: EduLevel }

export function searchSubjects(subjects: readonly LevelSubject[], query: string): LevelSubject[] {
  const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return subjects.filter((subject) => terms.every((term) => normalize(subject.name).includes(term)));
}

/** Extrae el número de año/grado de un texto declarado ("4.º", "2do") o del nombre ("— 1° Grado", "— Año 3"). */
export function gradeNumber(text: string | null | undefined, fromName = false): number | null {
  if (!text) return null;
  const src = fromName ? (text.split("—").pop() ?? "") : text;
  const m = src.match(/(?:Año\s*)?(\d{1,2})/i);
  return m ? Number(m[1]) : null;
}

export function groupForStudent(subjects: readonly LevelSubject[], level: EduLevel, declaredGrade: string) {
  const own = subjects.filter((s) => s.level === level).sort((a, b) => a.name.localeCompare(b.name, "es"));
  if (level === "universidad") return { current: [] as LevelSubject[], rest: own };
  const g = gradeNumber(declaredGrade);
  const current = g == null ? [] : own.filter((s) => gradeNumber(s.name, true) === g);
  const rest = own.filter((s) => !current.includes(s))
    .sort((a, b) => (gradeNumber(a.name, true) ?? 99) - (gradeNumber(b.name, true) ?? 99) || a.name.localeCompare(b.name, "es"));
  return { current, rest };
}
