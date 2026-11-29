import { createHash, createHmac, timingSafeEqual, randomBytes } from "node:crypto";
export const digest = (body: string) => createHash("sha256").update(body, "utf8").digest("hex");
export const nonce = () => randomBytes(32).toString("hex");
function tag(id: string, parent: string | null, hash: string) {
  const k = process.env["ASSESSMENT_RECEIPT_KEY"];
  if (!k || !/^[a-f0-9]{64}$/i.test(k)) throw new Error("firma_evaluacion_no_configurada");
  return createHmac("sha256", Buffer.from(k, "hex"))
    .update(JSON.stringify(["lf1", id, parent, hash]))
    .digest("hex");
}
export function ticket(id: string, parent: string | null, body: string) {
  const hash = digest(body);
  return { id, parent, hash, proof: tag(id, parent, hash) };
}
export type Ticket = ReturnType<typeof ticket>;
export function verify(t: Ticket) {
  if (
    !t ||
    typeof t.id !== "string" ||
    !/^[a-f0-9]{64}$/.test(t.hash) ||
    !(t.parent === null || /^[a-f0-9]{64}$/.test(t.parent)) ||
    !/^[a-f0-9]{64}$/.test(t.proof) ||
    !timingSafeEqual(Buffer.from(tag(t.id, t.parent, t.hash), "hex"), Buffer.from(t.proof, "hex"))
  )
    throw new Error("recibo_invalido");
}
