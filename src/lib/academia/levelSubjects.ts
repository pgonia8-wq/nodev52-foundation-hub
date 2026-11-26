// Primaria/secundaria: solo materias del año exacto del estudiante. Universidad: todo su nivel.
// Acceso total (cuenta de pruebas del propietario): además ve el resto del catálogo de cualquier nivel.
export type EduLevel = "primaria" | "secundaria" | "universidad";
export interface LevelSubject { id: string; name: string; level: EduLevel; stable_key?: string }

export function searchSubjects<T extends LevelSubject>(subjects: readonly T[], query: string): T[] {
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

/** Año canónico de una materia escolar: sufijo del código (PRI-MAT-04) o, si falta, el nombre. Igual regla que el servidor. */
export function subjectGrade(s: LevelSubject): number | null {
  if (s.level === "universidad") return null;
  const m = s.stable_key?.match(/-(\d+)$/);
  return m ? Number(m[1]) : gradeNumber(s.name, true);
}

const levelOrder: Record<EduLevel, number> = { primaria: 0, secundaria: 1, universidad: 2 };

export function groupForStudent<T extends LevelSubject>(subjects: readonly T[], level: EduLevel, declaredGrade: string, fullAccess = false) {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "es");
  const own = subjects.filter((s) => s.level === level).sort(byName);
  const g = level === "universidad" ? null : gradeNumber(declaredGrade);
  // Materias escolares sin año (genéricas) se consideran del nivel completo.
  const current = level === "universidad" ? own : own.filter((s) => { const sg = subjectGrade(s); return sg === null || g === null || sg === g; });
  const rest = fullAccess
    ? subjects.filter((s) => !current.includes(s)).sort((a, b) => levelOrder[a.level] - levelOrder[b.level] || (subjectGrade(a) ?? 99) - (subjectGrade(b) ?? 99) || byName(a, b))
    : [];
  return level === "universidad" && !fullAccess ? { current: [] as T[], rest: current } : { current, rest };
}
