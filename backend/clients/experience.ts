import { gradeNumber } from '../../src/lib/academia/levelSubjects';
export type Experience = 'primary_early' | 'primary_advanced' | 'secondary' | 'university';
/** Presentation only. Never assigns real knowledge, curriculum or diagnostic results. */
export function experienceFor(level: string, grade: string): Experience {
  if (level === 'universidad') return 'university';
  if (level === 'secundaria') return 'secondary';
  const n = gradeNumber(grade); return n !== null && n <= 3 ? 'primary_early' : 'primary_advanced';
}
export interface LocalTask { id: string; subjectKey: string; title: string; note: string; due: string; done: boolean; createdAt: string }
export interface LocalEvent { id: string; kind: 'task_created' | 'task_completed' | 'task_reopened'; subjectKey: string; title: string; at: string }
export interface LocalRecord { version: 1; tasks: LocalTask[]; events: LocalEvent[] }
export const emptyLocalRecord = (): LocalRecord => ({ version: 1, tasks: [], events: [] });
export function completeTask(record: LocalRecord, id: string, at: string): LocalRecord {
  const task = record.tasks.find(t => t.id === id); if (!task) throw new Error('Tarea no encontrada');
  return { ...record, tasks: record.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t), events: [...record.events, { id: `${id}:${at}`, kind: task.done ? 'task_reopened' : 'task_completed', subjectKey: task.subjectKey, title: task.title, at }] };
}
