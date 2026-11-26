import { createFileRoute } from '@tanstack/react-router';
import { voiceContext, transcribe } from '@/lib/voice/voice.server';
const MAX = 20 * 1024 * 1024;

export const Route = createFileRoute('/api/public/voice-transcribe')({
  server: { handlers: { POST: async ({ request }) => {
    const len = Number(request.headers.get('content-length') ?? 0);
    if (len > MAX) return Response.json({ message: 'La grabación es demasiado larga.' }, { status: 413 });
    let form: FormData; try { form = await request.formData(); } catch { return Response.json({ message: 'Solicitud no válida.' }, { status: 400 }); }
    const ctx = await voiceContext(request, String(form.get('studentId') ?? ''));
    if ('error' in ctx) return ctx.error;
    const file = form.get('file');
    if (!(file instanceof File) || !file.size || file.size > MAX || !file.type.startsWith('audio/')) return Response.json({ message: 'Grabación no válida.' }, { status: 400 });
    const r = await transcribe(ctx.key, file, ctx.voice.lang, request.signal);
    if (r.status !== 200) return Response.json({ message: 'No se pudo entender la grabación. Intenta de nuevo.' }, { status: r.status === 429 || r.status === 402 ? r.status : 502 });
    return Response.json({ text: r.text });
  } } },
});
