// Alcance formativo por materia. Nunca se muestra como etiqueta ("simulada", etc.); solo como aviso desplegable.
export const SCOPE_WARNING_TITLE = "Información importante sobre el alcance de esta formación";
export const SCOPE_WARNING_DEFAULT = [
  "NODEV52 ofrece formación académica mediante explicaciones, ejercicios, análisis de casos, resolución de problemas y actividades prácticas de aprendizaje, según la naturaleza de cada materia.",
  "Algunas competencias profesionales requieren, además, prácticas presenciales, supervisión especializada o intervención en instituciones y entornos profesionales habilitados.",
  "Las actividades desarrolladas dentro de NODEV52 no sustituyen esas prácticas ni constituyen por sí mismas una habilitación, certificación profesional o acreditación de experiencia real.",
  "Cuando una competencia requiera reconocimiento profesional o validación de práctica real, deberá obtenerse mediante la institución o el entorno profesional habilitado que corresponda.",
].join("\n\n");

export const MODALITIES = {
  conceptual: "Formación conceptual y teórica",
  ejercicios: "Resolución de ejercicios y problemas",
  casos: "Análisis de casos",
  practicas_aprendizaje: "Actividades prácticas de aprendizaje",
  interactivos: "Ejercicios interactivos y escenarios de aprendizaje",
  practica_presencial: "Competencias que requieren práctica presencial o supervisada",
  validacion_externa: "Competencias que requieren validación externa",
} as const;
export type Modality = keyof typeof MODALITIES;

export type ScopeConfig = { requires_warning: boolean; warning_text: string | null } | null | undefined;

/** Devuelve el texto del aviso o null si la materia no lo necesita. */
export function scopeWarningText(cfg: ScopeConfig): string | null {
  if (!cfg?.requires_warning) return null;
  return cfg.warning_text?.trim() || SCOPE_WARNING_DEFAULT;
}

const FORBIDDEN_LABELS = /simulad|te[oó]rica\/simulada/i;
/** Etiquetas visibles de modalidad: nunca contienen calificativos como "simulada". */
export function visibleModalityLabels(mods: string[]): string[] {
  return mods.filter((m): m is Modality => m in MODALITIES).map((m) => MODALITIES[m]).filter((l) => !FORBIDDEN_LABELS.test(l));
}
