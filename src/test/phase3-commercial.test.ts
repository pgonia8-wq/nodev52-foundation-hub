import { describe, expect, it } from "vitest";
import { choiceForCode, codeForChoice, formatAmount, quoteSubjects } from "../../backend/commercial/pricing";
import { completeTask, emptyLocalRecord, experienceFor } from "../../backend/clients/experience";
import { decryptRecord, deriveVaultKey, encryptRecord } from "@/lib/clients/vault";
const t = (amount: number, available = true) => ({ id: "t", country: "MX", currency: "MXN", program_code: "intermediate_1", amount_minor: amount, available, effective_at: "2026-11-25" });
describe("política comercial v1", () => {
  it("suma tres materias intermedias en México: MXN 2.397", () => { expect(quoteSubjects(["a", "b", "c"].map((k) => ({ studentId: "s", subjectKey: k, tariff: t(79900) })), "MX").totalMinor).toBe(239700); });
  it("no aplica descuento ni acepta tarifas no disponibles", () => { expect(() => quoteSubjects([{ studentId: "s", subjectKey: "a", tariff: t(79900, false) }], "MX")).toThrow(); });
  it("rechaza moneda de otro país", () => { expect(() => quoteSubjects([{ studentId: "s", subjectKey: "a", tariff: { ...t(79900), currency: "USD" } }], "MX")).toThrow(); });
  it("El Salvador cobra US$19,90 en dólares", () => { expect(formatAmount(1990, "USD", "es-SV")).toContain("19.90"); });
  it("mapea las seis intensidades", () => { for (const c of ["basic", "intermediate_1", "intermediate_2", "intensive_1", "intensive_2", "intensive_3"]) expect(codeForChoice(choiceForCode(c))).toBe(c); });
});
describe("experiencia y expediente local", () => {
  it("separa primaria temprana de avanzada", () => { expect(experienceFor("primaria", "3.º")).toBe("primary_early"); expect(experienceFor("primaria", "4.º")).toBe("primary_advanced"); });
  it("cifra y recupera tareas; clave incorrecta falla", async () => {
    const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await deriveVaultKey("clave-segura-123", salt);
    const record = completeTask({ ...emptyLocalRecord(), tasks: [{ id: "1", subjectKey: "x", title: "Leer", note: "", due: "2026-11-26", done: false, createdAt: "now" }] }, "1", "now");
    const env = await encryptRecord(record, key, btoa(String.fromCharCode(...salt)));
    expect(env.ciphertext).not.toContain("Leer"); expect((await decryptRecord(env, key)).tasks[0]?.done).toBe(true);
    await expect(decryptRecord(env, await deriveVaultKey("otra-clave-segura", salt))).rejects.toThrow();
  });
});
