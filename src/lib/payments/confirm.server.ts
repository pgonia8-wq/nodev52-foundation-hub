// Confirmación única de una orden; la llaman la página de retorno y el aviso del proveedor.
import type { SupabaseClient } from '@supabase/supabase-js';
import { checkProviderPayment, type PaymentKind } from './adapters.server';

const PERIOD_DAYS = 30;
type Line = { subjectKey: string; tariffId: string; amountMinor: number; addon: boolean };

export async function loadPaymentKey(admin: SupabaseClient, providerId: string): Promise<string> {
  const k = await admin.from('payment_provider_keys').select('ciphertext').eq('provider_id', providerId).maybeSingle();
  if (k.error) throw new Error(k.error.message);
  if (!k.data?.ciphertext) throw new Error('El proveedor de pago no tiene clave guardada.');
  const { decryptProviderKey } = await import('../ai-teacher/provider-keys.server');
  return decryptProviderKey(k.data.ciphertext);
}

export async function confirmOrder(admin: SupabaseClient, orderId: string): Promise<{ status: string; detail: string }> {
  const o = await admin.from('checkout_orders').select('*').eq('id', orderId).maybeSingle();
  if (o.error) throw new Error(o.error.message);
  const order = o.data as { id: string; status: string; provider_id: string | null; provider_kind: PaymentKind; currency: string; country: string; total_minor: number; provider_ref: string | null; lines: Line[]; student_id: string; created_by: string } | null;
  if (!order) return { status: 'unknown', detail: 'orden inexistente' };
  if (order.status !== 'pending') return { status: order.status, detail: '' };
  if (['spei','cash'].includes(order.provider_kind)) return {status:'pending',detail:'Esperando acreditación del proveedor'};
  if (!order.provider_id) return { status: 'pending', detail: 'proveedor eliminado' };
  const key = await loadPaymentKey(admin, order.provider_id);
  const check = await checkProviderPayment(order.provider_kind, key, order);
  if (!check.paid || !check.paymentId) return { status: 'pending', detail: check.detail };
  const now = new Date();
  // Actualización protegida: solo una llamada concurrente activa las materias.
  const upd = await admin.from('checkout_orders').update({ status: 'paid', provider_payment_id: check.paymentId, paid_at: now.toISOString() }).eq('id', order.id).eq('status', 'pending').select('id');
  if (upd.error) throw new Error(upd.error.message);
  if (!upd.data?.length) return { status: 'paid', detail: '' };
  const end = new Date(now.getTime() + PERIOD_DAYS * 86400000).toISOString();
  const rows = order.lines.map(l => ({ student_id: order.student_id, subject_stable_key: l.subjectKey, tariff_id: l.tariffId, country: order.country, currency: order.currency, accepted_amount_minor: l.amountMinor, accepted_by: order.created_by, accepted_at: now.toISOString(), provider: order.provider_kind, provider_subscription_id: `${check.paymentId}:${l.subjectKey}`, status: 'active', period_start: now.toISOString(), period_end: end }));
  const ins = await admin.from('subscription_contracts').insert(rows);
  if (ins.error) throw new Error(ins.error.message);
  await admin.from('audit_events').insert({ actor_id: order.created_by, action: 'checkout_paid', resource: order.id, reason: `${order.provider_kind}:${check.paymentId}` });
  return { status: 'paid', detail: '' };
}
