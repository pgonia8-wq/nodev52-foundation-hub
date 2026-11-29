import curriculum from './early-primary-v1.json';
import { lessonScene } from './primary-scenes';
export type VisualState = { lessonId: string; step: number; colors: Record<string, string>; selected: string[]; answer?: number; videoWatched?: boolean; modelExplored?: boolean };
export const crayons = ['primary', 'success', 'warning', 'destructive', 'chart-5'] as const;
export function primaryPath(subjectKey: string) {
  const normalized = subjectKey.replace(/-(\d)$/, '-0$1');
  return curriculum.paths.find(p => p.subjectKey === normalized) ?? null;
}
export function firstVisualLesson(subjectKey: string) { return primaryPath(subjectKey)?.weeks[0] ?? null; }
export function visualLesson(subjectKey: string, lessonId?: string) {
  const path = primaryPath(subjectKey);
  return (lessonId ? path?.weeks.find(w => w.id === lessonId) : path?.weeks[0]) ?? null;
}
export function normalizeVisual(value: unknown): VisualState | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v['lessonId'] !== 'string') return null;
  const lesson = curriculum.paths.flatMap(p => p.weeks).find(w => w.id === v['lessonId']);
  if (!lesson) return null;
  const ids = lessonScene(lesson.resource).map(r => r.id);
  const colors: Record<string, string> = {};
  if (v['colors'] && typeof v['colors'] === 'object') for (const [key, color] of Object.entries(v['colors'])) {
    if (ids.includes(key) && typeof color === 'string' && crayons.some(c => c === color)) colors[key] = color;
  }
  return {
    lessonId: lesson.id,
    step: typeof v['step'] === 'number' && Number.isFinite(v['step']) ? Math.max(0, Math.min(lesson.activities.length - 1, Math.floor(v['step']))) : 0,
    colors, selected: Array.isArray(v['selected']) ? [...new Set(v['selected'].filter((x): x is string => typeof x === 'string' && ids.includes(x)))] : [],
    ...(typeof v['answer'] === 'number' && Number.isSafeInteger(v['answer']) ? { answer: v['answer'] } : {}),
    ...(v['videoWatched'] === true ? { videoWatched: true } : {}),
    ...(v['modelExplored'] === true ? { modelExplored: true } : {}),
  };
}
export function activitySatisfied(subjectKey: string, state: VisualState): boolean {
  const lesson = visualLesson(subjectKey, state.lessonId);
  const activity = lesson?.activities[state.step];
  if (!activity || activity.kind === 'oral') return false;
  if (activity.kind === 'count') return state.answer === activity.answer;
  if (activity.kind === 'select' && state.selected.some(id => !activity.targets.includes(id))) return false;
  return activity.targets.length > 0 && activity.targets.every(target => activity.kind === 'paint' ? Boolean(state.colors[target]) : state.selected.includes(target));
}
/** Practice navigation is never a grade, mastery decision or entitlement. */
export function nextVisualLesson(subjectKey: string, value: VisualState): VisualState | null {
  const path = primaryPath(subjectKey); if (!path) return null;
  const i = path.weeks.findIndex(w => w.id === value.lessonId);
  const lesson = path.weeks[i];
  if (!lesson || value.step !== lesson.activities.length - 1) return null;
  const last = lesson.activities[value.step];
  if (last?.kind !== 'oral' && !activitySatisfied(subjectKey, value)) return null;
  const next = path.weeks[i + 1];
  return next ? { lessonId: next.id, step: 0, colors: {}, selected: [] } : null;
}
/** Server resolves by authorized subject; observations never count as assessment evidence. */
export function visualInstructions(subjectKey: string, value: unknown, locale: string): string {
  const state = normalizeVisual(value);
  const lesson = state ? visualLesson(subjectKey, state.lessonId) : null;
  if (!state || !lesson) return '';
  const activity = lesson.activities[state.step]; if (!activity) return '';
  const pt = locale === 'pt-BR';
  return `Actividad visual NODEV52: semana orientativa ${lesson.week}, ${lesson.title}. Objetivo: ${lesson.goal}. Etapa: ${lesson.stage}. Consigna visible: ${pt ? activity.promptPt : activity.prompt}. Escena: ${lessonScene(lesson.resource).map(r => pt ? r.pt : r.name).join(', ')}. Observación declarada por el dispositivo: ${JSON.stringify(state)}. No equivale a dominio ni nota. Usa una consigna oral corta cada vez, comprueba comprensión y ofrece pistas sin resolver. No presupongas lectura autónoma. Adapta los sonidos a ${pt ? 'portugués brasileño: P de pera o pássaro; cachorro empieza con /k/' : 'español: usa palabras y fonemas del idioma del alumno'}. Si cuenta con decenas o centenas, explica el valor de cada paquete antes de operar. La secuencia anual es orientativa y es un borrador pedagógico: el diagnóstico y la comprensión deciden, nunca el calendario ni pulsar Continuar. Repasa los prerrequisitos que falten. No afirmes haber visto imágenes ni oído audios que no recibiste. Los videos son recursos comunes; verlos no demuestra comprensión. Mantén todas las restricciones de materia, evaluación y seguridad.`;
}
