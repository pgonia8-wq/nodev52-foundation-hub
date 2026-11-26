import { describe, it, expect } from "vitest";
import { newRecoveryCode, sealWithCode, openWithCode } from "./recovery";
import { emptyLocalRecord } from "../../../backend/clients/experience";
describe("código de recuperación", () => {
  it("recupera con el código correcto y falla con otro", async () => {
    const code = newRecoveryCode(); expect(code).toMatch(/^([A-Z2-9]{4}-){4}[A-Z2-9]{4}$/);
    const env = await sealWithCode(emptyLocalRecord(), code);
    expect((await openWithCode(env, code)).version).toBe(1);
    await expect(openWithCode(env, newRecoveryCode())).rejects.toThrow();
  });
});
