// Cifrado AES-GCM de claves de proveedores (solo servidor). La llave maestra vive en un secreto del servidor.
const enc = new TextEncoder();
async function masterKey() {
  const raw = process.env['PROVIDER_KEYS_ENCRYPTION_KEY'];
  if (!raw) throw new Error('Falta la llave de cifrado de proveedores en el servidor.');
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(raw));
  return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function encryptProviderKey(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await masterKey(), enc.encode(plain)));
  return `v1.${b64(iv)}.${b64(ct)}`;
}
export async function decryptProviderKey(token: string): Promise<string> {
  const [v, iv, ct] = token.split('.');
  if (v !== 'v1' || !iv || !ct) throw new Error('Formato de clave no válido');
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await masterKey(), unb64(ct));
  return new TextDecoder().decode(pt);
}
