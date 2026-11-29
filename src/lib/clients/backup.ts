// Copia cifrada portable que el alumno guarda en SU nube (iCloud en iPhone/Mac, Google Drive, etc.).
import type { EncryptedEnvelope } from "./vault";
import { sha256 } from "../../../backend/sync/outbox";
export interface BackupFile { format: "nodev52-backup"; version: 1; scope: string; createdAt: string; hash: string; envelope: EncryptedEnvelope; recovery?: EncryptedEnvelope }
export async function buildBackup(scope: string, envelope: EncryptedEnvelope, createdAt = new Date().toISOString(), recovery?: EncryptedEnvelope): Promise<BackupFile> {
  const b: BackupFile = { format: "nodev52-backup", version: 1, scope, createdAt, hash: await sha256(JSON.stringify(envelope)), envelope };
  if (recovery) b.recovery = recovery;
  return b;
}
export async function parseBackup(text: string, expectedScope?: string): Promise<BackupFile> {
  const b = JSON.parse(text) as BackupFile;
  if (b?.format !== "nodev52-backup" || b.version !== 1 || !b.envelope) throw new Error("Archivo no válido");
  if ((await sha256(JSON.stringify(b.envelope))) !== b.hash) throw new Error("La copia fue modificada o está dañada");
  if (expectedScope !== undefined && b.scope !== expectedScope) throw new Error("La copia no corresponde a esta cuenta y estudiante");
  return b;
}
export async function shareBackup(b: BackupFile) {
  const file = new File([JSON.stringify(b)], `nodev52-copia-${b.createdAt.slice(0, 10)}.nodev52`, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Copia NODEV52" }); return "compartido"; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); URL.revokeObjectURL(a.href); return "descargado";
}
