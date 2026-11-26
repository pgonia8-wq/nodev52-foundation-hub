// Código de recuperación: segunda copia cifrada con un código que solo tiene el alumno/tutor. Sin código ni clave no hay recuperación (sin puerta trasera).
import { deriveVaultKey, encryptRecord, decryptRecord, type EncryptedEnvelope } from "./vault";
import type { LocalRecord } from "../../../backend/clients/experience";
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newRecoveryCode() { const r = crypto.getRandomValues(new Uint8Array(20)); const s = Array.from(r, (b) => ALPHA[b % ALPHA.length]).join(""); return s.match(/.{4}/g)!.join("-"); }
const b64 = (u: Uint8Array) => btoa(Array.from(u, (b) => String.fromCharCode(b)).join(""));
export async function sealWithCode(record: LocalRecord, code: string): Promise<EncryptedEnvelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await deriveVaultKey(code.replace(/-/g, ""), salt);
  return encryptRecord(record, key, b64(salt));
}
export async function openWithCode(env: EncryptedEnvelope, code: string): Promise<LocalRecord> {
  const salt = Uint8Array.from(atob(env.salt), (c) => c.charCodeAt(0));
  return decryptRecord(env, await deriveVaultKey(code.replace(/-/g, "").toUpperCase(), salt));
}
