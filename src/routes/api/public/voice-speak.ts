import { createFileRoute } from '@tanstack/react-router';
import { voiceContext, speak } from '@/lib/voice/voice.server';

export const Route = createFileRoute('/api/public/voice-speak')({
  server: { handlers: { POST: async ({ request }) => {
    let body: { studentId?: string; text?: string };
    try { body = await request.json(); } catch { return Response.json({ message: 'Solicitud no válida.' }, { status: 400 }); }
    const ctx = await voiceContext(request, body.studentId ?? null);
    if ('error' in ctx) return ctx.error;
    const text = String(body.text ?? '').trim().slice(0, 4000);
    if (!text) return Response.json({ message: 'Texto vacío.' }, { status: 400 });
    const res = await speak(ctx.key, text, ctx.voice.instructions, request.signal);
    if (!res.ok || !res.body) { const status = res.status === 402 || res.status === 403 || res.status === 429 ? res.status : 502; return Response.json({ message: status === 402 ? 'No hay créditos de IA disponibles.' : status === 429 ? 'La voz está ocupada; intenta en unos segundos.' : 'No se pudo generar la voz.' }, { status }); }
    return new Response(res.body, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' } });
  } } },
});
