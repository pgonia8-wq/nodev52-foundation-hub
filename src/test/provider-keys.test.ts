import { describe, expect, it, beforeAll } from 'vitest';
import { encryptProviderKey, decryptProviderKey } from '@/lib/ai-teacher/provider-keys.server';

describe('claves de proveedores cifradas', () => {
  beforeAll(() => { process.env['PROVIDER_KEYS_ENCRYPTION_KEY'] = 'llave-de-prueba-solo-para-tests-0123456789'; });
  it('la clave guardada no contiene el texto original y se recupera igual', async () => {
    const token = await encryptProviderKey('sk-ejemplo-123');
    expect(token).not.toContain('sk-ejemplo-123');
    expect(await decryptProviderKey(token)).toBe('sk-ejemplo-123');
  });
  it('con otra llave maestra no se puede descifrar', async () => {
    const token = await encryptProviderKey('sk-ejemplo-123');
    process.env['PROVIDER_KEYS_ENCRYPTION_KEY'] = 'otra-llave-distinta-9876543210';
    await expect(decryptProviderKey(token)).rejects.toThrow();
  });
});
