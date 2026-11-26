// Aviso de pago (Mercado Pago u otros). Sin firma: solo dispara la verificación contra el proveedor con la clave guardada.
import { createFileRoute } from '@tanstack/react-router';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function handle(request: Request) {
  const order = new URL(request.url).searchParams.get('order') ?? '';
  if (!uuid.test(order)) return new Response('ok', { status: 200 });
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { confirmOrder } = await import('@/lib/payments/confirm.server');
    await confirmOrder(supabaseAdmin, order);
    return new Response('ok', { status: 200 });
  } catch (e) {
    console.error('payments-webhook', e instanceof Error ? e.message : e);
    return new Response('retry', { status: 500 });
  }
}
export const Route = createFileRoute('/api/public/payments-webhook')({
  server: { handlers: { POST: ({ request }) => handle(request), GET: ({ request }) => handle(request) } },
});
