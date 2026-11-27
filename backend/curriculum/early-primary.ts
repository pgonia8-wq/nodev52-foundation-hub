import curriculum from './early-primary-v1.json';
export type VisualState = { lessonId: string; step: number; colors: Record<string, string>; selected: string[] };
export const crayons = ['primary', 'success', 'warning', 'destructive', 'chart-5'] as const;
export function primaryPath(subjectKey: string) {
  const normalized = subjectKey.replace(/-(\d)$/, '-0$1');
  return curriculum.paths.find(p => p.subjectKey === normalized) ?? null;
}
export function firstVisualLesson(subjectKey: string) { return primaryPath(subjectKey)?.weeks[0] ?? null; }
export function normalizeVisual(value: unknown): VisualState | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v['lessonId'] !== 'string' || !curriculum.paths.some(p => p.weeks[0]?.id === v['lessonId'])) return null;
  const colors: Record<string, string> = {};
  if (v['colors'] && typeof v['colors'] === 'object') for (const [key, color] of Object.entries(v['colors'])) {
    if (typeof color === 'string' && crayons.some(c => c === color)) colors[key] = color;
  }
  return { lessonId: v['lessonId'], step: typeof v['step'] === 'number' ? Math.max(0, Math.min(2, Math.floor(v['step']))) : 0, colors,
    selected: Array.isArray(v['selected']) ? v['selected'].filter((x): x is string => typeof x === 'string').slice(0, 12) : [] };
}
export function activitySatisfied(subjectKey: string, state: VisualState): boolean {
  const lesson = firstVisualLesson(subjectKey);
  if (lesson?.id !== state.lessonId) return false;
  const activity = lesson.activities[state.step];
  if (!activity || activity.kind === 'oral') return false;
  return activity.targets.every(target => activity.kind === 'paint' ? Boolean(state.colors[target]) : state.selected.includes(target));
}
/** Server resolves by authorized subject; client state is an observation, not assessment evidence. */
export function visualInstructions(subjectKey: string, value: unknown, locale: string): string {
  const state = normalizeVisual(value); const lesson = firstVisualLesson(subjectKey);
  if (!state || !lesson || state.lessonId !== lesson.id) return '';
  const activity = lesson.activities[state.step]; if (!activity) return '';
  return `Actividad visual NODEV52: ${lesson.title}. Objetivo: ${lesson.goal}. Consigna visible: ${locale === 'pt-BR' ? activity.promptPt : activity.prompt}. Escena: patio con casa, perro, plantas, dos árboles, sol y tres pájaros. Observación declarada por el dispositivo: ${JSON.stringify(state)}. No equivale a dominio ni nota. Usa una consigna oral corta cada vez, comprueba comprensión y ofrece pistas sin resolver. No presupongas lectura autónoma. La secuencia anual es orientativa: el diagnóstico y la comprensión deciden, nunca el calendario. No afirmes haber visto imágenes ni oído audios que no recibiste. Mantén todas las restricciones de materia, evaluación y seguridad.`;
}