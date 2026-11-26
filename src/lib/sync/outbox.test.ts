import { describe, it, expect } from 'vitest';
import { enqueue, flush, checkpoint, visibleStatus, verifyIntegrity, mergeRecords, type SyncTarget } from '../../../backend/sync/outbox';
const ok: SyncTarget = { put: async i => ({ ackId: 'a', hash: i.payloadHash }) };
const down: SyncTarget = { put: async () => { throw new Error('sin red'); } };
describe('outbox', () => {
  it('sin red queda pendiente/error visible y no se pierde', async () => {
    let q = await enqueue([], 's', 'c1', 0); q = await flush(q, down, 0);
    expect(q).toHaveLength(1); expect(visibleStatus(q)).toBe('error'); expect(checkpoint(q, 's')?.confirmed).toBe(false);
  });
  it('confirma solo con ACK íntegro', async () => {
    const bad: SyncTarget = { put: async () => ({ ackId: 'a', hash: 'x' }) };
    let q = await enqueue([], 's', 'c1', 0); expect(visibleStatus(await flush(q, bad, 0))).toBe('error');
    q = await flush(q, ok, 0); expect(checkpoint(q, 's')?.confirmed).toBe(true);
  });
  it('idempotente: mismo contenido no se duplica', async () => {
    let q = await enqueue([], 's', 'c1', 0); q = await enqueue(q, 's', 'c1'); expect(q).toHaveLength(1);
  });
  it('reintento espera backoff', async () => {
    let q = await enqueue([], 's', 'c1', 0); q = await flush(q, down, 0);
    q = await flush(q, ok, 500); expect(q[0]!.state).toBe('error');
    q = await flush(q, ok, 5000); expect(q[0]!.state).toBe('confirmado');
  });
  it('detecta archivo manipulado', async () => {
    const q = await enqueue([], 's', 'c1', 0); expect(await verifyIntegrity('c1x', q[0]!.payloadHash)).toBe(false);
  });
  it('fusión multidispositivo conserva todo y marca conflictos', () => {
    const r = mergeRecords([{ id: '1', updatedAt: 't1', deviceId: 'A', value: 1 }], [{ id: '1', updatedAt: 't1', deviceId: 'B', value: 2 }, { id: '2', updatedAt: 't0', deviceId: 'B', value: 3 }]);
    expect(r.merged).toHaveLength(2); expect(r.conflicts).toEqual(['1']);
  });
});
