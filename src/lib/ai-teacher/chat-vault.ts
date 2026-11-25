import type { TeacherTurn } from '../../../contracts/v1/ai-teacher';
import { deriveVaultKey, readEnvelope, writeEnvelope, type EncryptedEnvelope } from '@/lib/clients/vault';
import { emptyMemory, normalizeMemory, type LearningMemory } from '../../../backend/ai-teacher/memory';
/** Historial del aula cifrado solo en el dispositivo (Local First), uno por materia. */
const b64 = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(''));
const raw = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export type ChatRecord = { version: 1; sessionId: string | null; turns: TeacherTurn[]; memory: LearningMemory; pending: string | null };
export async function openChat(scope: string, password: string) {
  const env = await readEnvelope(scope); const salt = env?.salt ?? b64(crypto.getRandomValues(new Uint8Array(16)));
  const key = await deriveVaultKey(password, raw(salt));
  let record: ChatRecord = { version: 1, sessionId: null, turns: [], memory: emptyMemory(), pending: null };
  if (env) { const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(env.iv) as BufferSource }, key, raw(env.ciphertext) as BufferSource); const r = JSON.parse(new TextDecoder().decode(p)); if (r?.version !== 1 || !Array.isArray(r.turns)) throw new Error('Copia no válida'); record = { ...r, memory: normalizeMemory(r.memory), pending: typeof r.pending === 'string' ? r.pending : null }; }
  return { key, salt, record };
}
export async function saveChat(scope: string, key: CryptoKey, salt: string, record: ChatRecord) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(record)));
  const env: EncryptedEnvelope = { version: 1, salt, iv: b64(iv), ciphertext: b64(new Uint8Array(c)) };
  await writeEnvelope(scope, env);
}
