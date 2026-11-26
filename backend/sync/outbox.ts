// Fase 6 — núcleo portable de sincronización Local First (sin proveedor).
export type SyncState = 'pendiente' | 'enviando' | 'confirmado' | 'error';
export interface OutboxItem { id: string; scope: string; seq: number; payloadHash: string; ciphertext: string; state: SyncState; attempts: number; nextAttemptAt: number; lastError?: string }
export interface Checkpoint { scope: string; seq: number; hash: string; at: string; confirmed: boolean }
export interface SyncTarget { put(item: OutboxItem): Promise<{ ackId: string; hash: string }> }

export async function sha256(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
}
// Id determinista por alcance+secuencia: reintentos idempotentes.
export function itemId(scope: string, seq: number) { return `${scope}:${seq}`; }

export async function enqueue(queue: OutboxItem[], scope: string, ciphertext: string, now = Date.now()): Promise<OutboxItem[]> {
  const seq = Math.max(0, ...queue.filter(i => i.scope === scope).map(i => i.seq)) + 1;
  const payloadHash = await sha256(ciphertext);
  if (queue.some(i => i.scope === scope && i.payloadHash === payloadHash && i.state !== 'confirmado')) return queue;
  return [...queue, { id: itemId(scope, seq), scope, seq, payloadHash, ciphertext, state: 'pendiente', attempts: 0, nextAttemptAt: now }];
}
export function backoff(attempts: number) { return Math.min(30 * 60_000, 2 ** attempts * 1000); }

// Solo se marca confirmado si el destino devuelve ACK con el mismo hash.
export async function flush(queue: OutboxItem[], target: SyncTarget, now = Date.now()): Promise<OutboxItem[]> {
  const out: OutboxItem[] = [];
  for (const item of [...queue].sort((a, b) => a.seq - b.seq)) {
    if (item.state === 'confirmado' || item.nextAttemptAt > now) { out.push(item); continue; }
    try {
      const ack = await target.put(item);
      if (!ack.ackId || ack.hash !== item.payloadHash) throw new Error('ACK sin integridad');
      { const { lastError: _e, ...rest } = item; void _e; out.push({ ...rest, state: 'confirmado' }); }
    } catch (e) {
      const attempts = item.attempts + 1;
      out.push({ ...item, state: 'error', attempts, nextAttemptAt: now + backoff(attempts), lastError: e instanceof Error ? e.message : 'fallo' });
    }
  }
  return out;
}
export function checkpoint(queue: OutboxItem[], scope: string, at = new Date().toISOString()): Checkpoint | null {
  const last = queue.filter(i => i.scope === scope).sort((a, b) => b.seq - a.seq)[0];
  return last ? { scope, seq: last.seq, hash: last.payloadHash, at, confirmed: last.state === 'confirmado' } : null;
}
export function visibleStatus(queue: OutboxItem[]): SyncState {
  if (queue.some(i => i.state === 'error')) return 'error';
  if (queue.some(i => i.state !== 'confirmado')) return 'pendiente';
  return 'confirmado';
}
export async function verifyIntegrity(ciphertext: string, expectedHash: string) { return (await sha256(ciphertext)) === expectedHash; }

// Conflictos multidispositivo: fusión por id de evento (append-only), nunca se pierde un evento.
export interface Versioned<T> { id: string; updatedAt: string; deviceId: string; value: T }
export function mergeRecords<T>(local: Versioned<T>[], remote: Versioned<T>[]): { merged: Versioned<T>[]; conflicts: string[] } {
  const map = new Map<string, Versioned<T>>(); const conflicts: string[] = [];
  for (const r of [...local, ...remote]) {
    const prev = map.get(r.id);
    if (!prev) { map.set(r.id, r); continue; }
    if (prev.updatedAt === r.updatedAt && prev.deviceId !== r.deviceId && JSON.stringify(prev.value) !== JSON.stringify(r.value)) conflicts.push(r.id);
    const win = r.updatedAt > prev.updatedAt || (r.updatedAt === prev.updatedAt && r.deviceId > prev.deviceId) ? r : prev;
    map.set(r.id, win);
  }
  return { merged: [...map.values()].sort((a, b) => a.id.localeCompare(b.id)), conflicts };
}
