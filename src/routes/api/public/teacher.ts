import { createFileRoute } from '@tanstack/react-router';
import { authenticateClassroom } from '@/lib/ai-teacher/request-auth.server';
import { runClassroom, type ClassroomInput } from '@/lib/ai-teacher/classroom.server';

export const Route = createFileRoute('/api/public/teacher')({
  server: { handlers: { POST: async ({ request }) => {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return Response.json({ message: 'Origen no autorizado.' }, { status: 403 });
    const context = await authenticateClassroom(request);
    if (!context) return Response.json({ message: 'Inicia sesión para usar el aula.' }, { status: 401 });
    const raw = await request.text();
    if (raw.length > 1_000_000) return Response.json({ message: 'La solicitud excede el tamaño técnico permitido.' }, { status: 413 });
    let data: ClassroomInput;
    try { data = JSON.parse(raw); if (!data || typeof data !== 'object') throw new Error(); } catch { return Response.json({ message: 'Solicitud no válida.' }, { status: 400 }); }
    const abort = new AbortController(); request.signal.addEventListener('abort', () => abort.abort(), { once: true });
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const emit = (value: unknown) => { if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(value) + '\n')); };
        emit({ type: 'status', message: 'Verificando aula' });
        void runClassroom(data, context, abort.signal, (reply) => emit({ type: 'partial', reply })).then((result) => { emit({ type: 'result', result }); if (!abort.signal.aborted) controller.close(); }).catch(() => { emit({ type: 'error', message: 'No se pudo completar la actividad. Tu trabajo se conserva.' }); if (!abort.signal.aborted) controller.close(); });
      }, cancel() { abort.abort(); },
    });
    return new Response(body, { headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } } },
});