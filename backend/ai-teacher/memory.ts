/** Solo datos del aula local. No notas ni dominio inferido por el profesor. */
import { normalizeVisual, type VisualState } from '../curriculum/early-primary';
export type LearningMemory = { objective: string; lastTopic: string; completedActivities: number; updatedAt: string | null; visual?: VisualState | null };
export const emptyMemory = (): LearningMemory => ({ objective: '', lastTopic: '', completedActivities: 0, updatedAt: null });
export function normalizeMemory(value: unknown): LearningMemory {
  if (!value || typeof value !== 'object') return emptyMemory();
  const v = value as Record<string, unknown>;
  return {
    objective: typeof v['objective'] === 'string' ? v['objective'].slice(0, 500) : '',
    lastTopic: typeof v['lastTopic'] === 'string' ? v['lastTopic'].slice(0, 500) : '',
    completedActivities: typeof v['completedActivities'] === 'number' && Number.isInteger(v['completedActivities']) && v['completedActivities'] >= 0 ? v['completedActivities'] : 0,
    updatedAt: typeof v['updatedAt'] === 'string' ? v['updatedAt'] : null,
    visual: normalizeVisual(v['visual']),
  };
}
export function completeActivity(memory: LearningMemory, now: Date): LearningMemory {
  return { ...memory, completedActivities: memory.completedActivities + 1, updatedAt: now.toISOString() };
}