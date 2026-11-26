import { describe, it, expect } from "vitest";
import { buildBackup, parseBackup } from "./backup";
const env = { version: 1 as const, salt: "s", iv: "i", ciphertext: "c" };
describe("copia cifrada", () => {
  it("restaura una copia íntegra", async () => { const b = await buildBackup("x", env); expect((await parseBackup(JSON.stringify(b))).envelope).toEqual(env); });
  it("rechaza una copia manipulada", async () => { const b = await buildBackup("x", env); b.envelope.ciphertext = "otro"; await expect(parseBackup(JSON.stringify(b))).rejects.toThrow("modificada"); });
});
