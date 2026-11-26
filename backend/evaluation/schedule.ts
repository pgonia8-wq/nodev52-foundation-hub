/** Evaluaciones obligatorias (decisión del propietario 26-nov-2026). El alumno nunca elige si las hace ni cuál. */
export type AssessmentKind = 'diagnostic' | 'weekly' | 'monthly' | 'semester' | 'annual';
export type HistoryItem = { kind: AssessmentKind; status: string; scoredAt: string | null };
export const CADENCE_DAYS: Record<Exclude<AssessmentKind, 'diagnostic'>, number> = { weekly: 7, monthly: 30, semester: 182, annual: 365 };
/** Inicio aproximado del ciclo lectivo por país (calendario general; ajustable por personal). */
export const SCHOOL_YEAR_START: Record<string, [number, number]> = { AR: [3, 1], CL: [3, 1], BR: [2, 1], CO: [2, 1], MX: [9, 1], SV: [1, 15] };
export const MID_YEAR_DAYS = 60;
const DAY = 86400000;

/** Próxima evaluación obligatoria de una materia con suscripción vigente; null si no corresponde ninguna. */
export function requiredAssessment(eligible: boolean, history: HistoryItem[], now: Date): AssessmentKind | null {
  if (!eligible) return null;
  const scored = history.filter((h) => h.status === 'scored' && h.scoredAt);
  const diag = scored.filter((h) => h.kind === 'diagnostic').map((h) => Date.parse(h.scoredAt!));
  if (!diag.length) return 'diagnostic';
  const base = Math.min(...diag);
  for (const kind of ['annual', 'semester', 'monthly', 'weekly'] as const) {
    const days = CADENCE_DAYS[kind];
    if (now.getTime() - base < days * DAY) continue;
    const last = Math.max(base, ...scored.filter((h) => h.kind === kind).map((h) => Date.parse(h.scoredAt!)));
    if (now.getTime() - last >= days * DAY) return kind;
  }
  return null;
}

export function daysIntoSchoolYear(country: string, now: Date): number | null {
  const s = SCHOOL_YEAR_START[country]; if (!s) return null;
  let start = Date.UTC(now.getUTCFullYear(), s[0] - 1, s[1]);
  if (start > now.getTime()) start = Date.UTC(now.getUTCFullYear() - 1, s[0] - 1, s[1]);
  return Math.floor((now.getTime() - start) / DAY);
}

/** Diagnóstico: con más de 60 días del ciclo, solo repaso del propio año; si no, año anterior + actual. */
export function diagnosticScope(country: string, grade: number, now: Date): { grades: number[]; mode: 'repaso_propio_anio' | 'anterior_y_actual' } {
  const d = daysIntoSchoolYear(country, now);
  if (d === null || d > MID_YEAR_DAYS || grade <= 1) return { grades: [grade], mode: 'repaso_propio_anio' };
  return { grades: [grade - 1, grade], mode: 'anterior_y_actual' };
}
