import { authenticateClassroom } from '@/lib/ai-teacher/request-auth.server';
import { voiceFor } from './accent';
const GW = 'https://ai.gateway.lovable.dev/v1';
export const TTS_MODEL = 'google/gemini-2.5-flash-tts';
export const STT_MODEL = 'openai/gpt-transcribe';

/** Verifica sesión, origen y acceso del usuario al estudiante (RLS); devuelve el país. */
export async function voiceContext(request: Request, studentId: string | null) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return { error: Response.json({ message: 'Origen no autorizado.' }, { status: 403 }) };
  const ctx = await authenticateClassroom(request);
  if (!ctx) return { error: Response.json({ message: 'Inicia sesión.' }, { status: 401 }) };
  if (!studentId || !/^[0-9a-f-]{36}$/i.test(studentId)) return { error: Response.json({ message: 'Estudiante no válido.' }, { status: 400 }) };
  const { data } = await ctx.supabase.from('student_profiles').select('country').eq('id', studentId).maybeSingle();
  if (!data) return { error: Response.json({ message: 'No tienes acceso a este estudiante.' }, { status: 403 }) };
  const key = process.env['LOVABLE_API_KEY'];
  if (!key) return { error: Response.json({ message: 'La voz no está configurada.' }, { status: 500 }) };
  return { key, voice: voiceFor(data.country) };
}

export async function speak(key: string, text: string, instructions: string, signal: AbortSignal) {
  return fetch(`${GW}/audio/speech`, { method: 'POST', signal,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'X-Lovable-AIG-SDK': 'fetch' },
    body: JSON.stringify({ model: TTS_MODEL, contents: [{ role: 'user', parts: [{ text: `${instructions}\n\n${text}` }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } } }) });
}

/** Transcribe con streaming SSE y devuelve el texto final. */
export async function transcribe(key: string, file: File, lang: string, signal: AbortSignal) {
  const form = new FormData();
  form.append('model', STT_MODEL); form.append('file', file, file.name || 'audio.wav'); form.append('response_format', 'json'); form.append('stream', 'true'); form.append('languages', lang);
  const res = await fetch(`${GW}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form, signal });
  if (!res.ok || !res.body) return { status: res.status, message: (await res.text()).slice(0, 300) };
  const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = ''; let text = ''; let done = '';
  for (;;) { const r = await reader.read(); if (r.done) break; buf += dec.decode(r.value, { stream: true });
    let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue; const p = line.slice(5).trim(); if (p === '[DONE]') continue;
      try { const e = JSON.parse(p); if (e.type === 'transcript.text.delta') text += e.delta ?? ''; if (e.type === 'transcript.text.done') done = e.text ?? ''; } catch { /* evento parcial */ } } }
  return { status: 200, text: (done || text).trim() };
}
