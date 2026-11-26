/** Real backend negative tests. Never grants roles or changes a person's account. */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';
const file = process.env['NODEV52_TEST_SESSION_FILE'];
let testClient: ReturnType<typeof createClient<Database>> | undefined;
function caller() {
  if (testClient) return testClient;
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!file || !url || !key) throw new Error('Explicit disposable session and backend required');
  const saved = JSON.parse(readFileSync(file, 'utf8')) as { email: string; session: { access_token: string } };
  if (!saved.email.startsWith('agent-test+') || !saved.email.endsWith('@example.com')) throw new Error('Only disposable test accounts allowed');
  testClient = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${saved.session.access_token}` } } });
  return testClient;
}
describe.skipIf(!file)('Fase 07: cuenta de prueba sin privilegios contra el servidor real', () => {
  it('no lee ninguna sección privada por API directa', async () => {
    const db = caller();
    for (const section of ['control','users','students','guardians','consents','subscriptions','curriculum','evaluations','evidence','reports','safety','devices','checkpoints','requests','audit','staff','providers']) {
      const result = await db.rpc('admin_read', { _section: section });
      expect(['42501', 'P0001'], section).toContain(result.error?.code);
      expect(result.data, section).toBeNull();
    }
  });
  it('no se eleva ni designa empleados', async () => {
    const result = await caller().rpc('admin_staff_save', { _email: 'agent-test+no-escalation@example.com', _permissions: ['providers','staff'], _enabled: true, _reason: 'Prueba de escalamiento prohibido' });
    expect(result.error?.code).toBe('42501');
  });
  it('no exporta sin acceso y aprobación', async () => {
    const result = await caller().rpc('admin_export', { _request: '00000000-0000-4000-8000-000000000007' });
    expect(result.error?.code).toBe('42501');
    expect(result.data).toBeNull();
  });
  it('no modifica modelos ni pausa el servicio', async () => {
    const result = await caller().rpc('admin_provider_save', { _model: 'openai/gpt-6.1-sol', _enabled: false, _reason: 'Prueba de cambio no autorizado' });
    expect(result.error?.code).toBe('42501');
  });
  it('no revoca dispositivos ajenos', async () => {
    const result = await caller().rpc('admin_device_revoke', { _id: '00000000-0000-4000-8000-000000000007', _reason: 'Prueba de revocación no autorizada' });
    expect(result.error?.code).toBe('42501');
  });
});