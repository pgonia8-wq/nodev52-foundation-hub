// Cola de sincronización del navegador: el servidor solo recibe la huella (hash), nunca el contenido.
import { supabase } from "@/integrations/supabase/client";
import { enqueue, flush, visibleStatus, checkpoint, type OutboxItem, type SyncTarget } from "../../../backend/sync/outbox";
const KEY = "nodev52-outbox-v1";
export function deviceId() {
  let id = localStorage.getItem("nodev52-device-id");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("nodev52-device-id", id); }
  return id;
}
export function loadQueue(): OutboxItem[] { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as OutboxItem[]; } catch { return []; } }
function save(q: OutboxItem[]) {
  // Conserva confirmados solo como último checkpoint por alcance; pendientes nunca se descartan.
  const keep = q.filter((i) => i.state !== "confirmado" || i === [...q].filter((x) => x.scope === i.scope).sort((a, b) => b.seq - a.seq)[0]);
  localStorage.setItem(KEY, JSON.stringify(keep.map((i) => (i.state === "confirmado" ? { ...i, ciphertext: "" } : i))));
}
export function serverTarget(studentId: string): SyncTarget {
  return { put: async (item) => {
    const { data, error } = await supabase.rpc("sync_ack_checkpoint", { _student: studentId, _device: deviceId(), _scope: item.scope, _seq: item.seq, _hash: item.payloadHash });
    if (error) throw new Error(error.message);
    return { ackId: `${item.id}`, hash: String(data) };
  } };
}
export async function registerDevice(studentId: string) {
  const label = /iphone|ipad/i.test(navigator.userAgent) ? "iPhone/iPad" : /mac/i.test(navigator.userAgent) ? "Mac" : /android/i.test(navigator.userAgent) ? "Android" : "Navegador";
  await supabase.rpc("sync_register_device", { _student: studentId, _device: deviceId(), _label: label });
}
export async function queueAndSync(studentId: string, scope: string, ciphertext: string) {
  let q = await enqueue(loadQueue(), scope, ciphertext); save(q);
  if (navigator.onLine) { q = await flush(q, serverTarget(studentId)); save(q); }
  return { status: visibleStatus(q), checkpoint: checkpoint(q, scope) };
}
export async function retrySync(studentId: string, force = false) {
  let q = loadQueue(); if (force) q = q.map((i) => ({ ...i, nextAttemptAt: 0 }));
  if (navigator.onLine) { q = await flush(q, serverTarget(studentId)); save(q); }
  return visibleStatus(q);
}
export const currentStatus = () => visibleStatus(loadQueue());
