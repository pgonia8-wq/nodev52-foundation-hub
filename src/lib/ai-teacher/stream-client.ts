import { supabase } from '@/integrations/supabase/client';
import type { TeacherReply } from '../../../contracts/v1/ai-teacher';
export type ClassroomEvent = { type: 'partial'; reply: string } | { type: 'result'; result: TeacherReply } | { type: 'error'; message: string };
export async function streamClassroom(data: unknown, signal: AbortSignal, onEvent: (event: ClassroomEvent) => void) {
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) throw new Error('Inicia sesión para usar el aula.');
  const response = await fetch('/api/public/teacher', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.session.access_token}` }, body: JSON.stringify(data), signal });
  if (!response.ok || !response.body) {
    const error = await response.json().catch(() => ({ message: 'El profesor no está disponible.' }));
    throw new Error(error.message ?? 'El profesor no está disponible.');
  }
  const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; let terminal = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index: number;
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index); buffer = buffer.slice(index + 1);
        if (!line.trim()) continue;
        const event = JSON.parse(line) as ClassroomEvent;
        if (event.type === 'result' || event.type === 'error') terminal = true;
        onEvent(event);
      }
    }
    if (!terminal) throw new Error('La conexión se interrumpió. Tu trabajo se conserva; no se reenviará automáticamente.');
  } finally { reader.releaseLock(); }
}