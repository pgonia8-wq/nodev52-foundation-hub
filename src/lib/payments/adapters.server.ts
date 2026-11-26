// Adaptadores de cobro (solo servidor). Las claves llegan descifradas desde payment_provider_keys y nunca salen del servidor.
import { currencyDigits } from '../../../backend/commercial/pricing';

export type PaymentKind = 'stripe' | 'mercadopago';
export type CheckoutRequest = { orderId: string; title: string; currency: string; totalMinor: number; payerEmail: string | null; successUrl: string; cancelUrl: string; notificationUrl: string };
export type PaymentCheck = { paid: boolean; paymentId: string | null; detail: string };

function form(data: Record<string, string | number>) { return new URLSearchParams(Object.entries(data).map(([k, v]) => [k, String(v)])).toString(); }
async function fail(r: Response, who: string): Promise<never> { const body = await r.text(); throw new Error(`${who} respondió ${r.status}: ${body.slice(0, 300)}`); }

export function validateKey(kind: PaymentKind, mode: 'test' | 'live', key: string) {
  if (kind === 'stripe') {
    if (!/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/.test(key)) throw new Error('La clave de Stripe debe ser una clave secreta (sk_… o rk_…).');
    if (mode === 'test' !== key.includes('_test_')) throw new Error('La clave de Stripe no coincide con el modo elegido (prueba/real).');
  } else if (!/^(APP_USR|TEST)-[A-Za-z0-9-]+$/.test(key)) throw new Error('El Access Token de Mercado Pago empieza con APP_USR- o TEST-.');
}

export async function createProviderCheckout(kind: PaymentKind, key: string, req: CheckoutRequest): Promise<{ url: string; ref: string }> {
  if (kind === 'stripe') {
    const body: Record<string, string | number> = {
      mode: 'payment', client_reference_id: req.orderId, 'metadata[order_id]': req.orderId,
      success_url: req.successUrl, cancel_url: req.cancelUrl,
      'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': req.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': req.totalMinor, 'line_items[0][price_data][product_data][name]': req.title.slice(0, 250),
    };
    if (req.payerEmail) body['customer_email'] = req.payerEmail;
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `order-${req.orderId}` }, body: form(body) });
    if (!r.ok) await fail(r, 'Stripe');
    const s = await r.json() as { id: string; url: string };
    return { url: s.url, ref: s.id };
  }
  const unit = req.totalMinor / 10 ** currencyDigits(req.currency);
  const r = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': `order-${req.orderId}` },
    body: JSON.stringify({ items: [{ title: req.title.slice(0, 250), quantity: 1, unit_price: unit, currency_id: req.currency }], external_reference: req.orderId, notification_url: req.notificationUrl, back_urls: { success: req.successUrl, pending: req.successUrl, failure: req.cancelUrl }, auto_return: 'approved', ...(req.payerEmail ? { payer: { email: req.payerEmail } } : {}) }),
  });
  if (!r.ok) await fail(r, 'Mercado Pago');
  const p = await r.json() as { id: string; init_point: string };
  return { url: p.init_point, ref: p.id };
}

/** Consulta el estado real en el proveedor; nunca se confía en parámetros de la URL de retorno. */
export async function checkProviderPayment(kind: PaymentKind, key: string, order: { id: string; currency: string; total_minor: number; provider_ref: string | null }): Promise<PaymentCheck> {
  if (kind === 'stripe') {
    if (!order.provider_ref) return { paid: false, paymentId: null, detail: 'sin sesión' };
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(order.provider_ref)}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) await fail(r, 'Stripe');
    const s = await r.json() as { id: string; payment_status: string; amount_total: number; currency: string; client_reference_id: string | null; payment_intent: string | null };
    const paid = s.payment_status === 'paid' && s.amount_total === order.total_minor && s.currency === order.currency.toLowerCase() && s.client_reference_id === order.id;
    return { paid, paymentId: paid ? (s.payment_intent ?? s.id) : null, detail: s.payment_status };
  }
  const r = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(order.id)}&sort=date_created&criteria=desc`, { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) await fail(r, 'Mercado Pago');
  const { results } = await r.json() as { results: { id: number; status: string; currency_id: string; transaction_amount: number; external_reference: string }[] };
  const digits = currencyDigits(order.currency);
  const ok = (results ?? []).find(p => p.status === 'approved' && p.external_reference === order.id && p.currency_id === order.currency && Math.round(p.transaction_amount * 10 ** digits) === order.total_minor);
  return { paid: Boolean(ok), paymentId: ok ? String(ok.id) : null, detail: results?.[0]?.status ?? 'sin pago' };
}

export async function testProviderKey(kind: PaymentKind, key: string): Promise<string> {
  const r = kind === 'stripe'
    ? await fetch('https://api.stripe.com/v1/balance', { headers: { Authorization: `Bearer ${key}` } })
    : await fetch('https://api.mercadopago.com/users/me', { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) await fail(r, kind === 'stripe' ? 'Stripe' : 'Mercado Pago');
  if (kind === 'mercadopago') { const u = await r.json() as { site_id?: string; nickname?: string }; return `cuenta ${u.nickname ?? ''} (${u.site_id ?? ''})`; }
  return 'clave válida';
}
