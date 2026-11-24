import { describe, it, expect } from "vitest";
import { canIssueScore, isSynced } from "../../contracts/v1/domain";

describe("reglas de contratos v1", () => {
  it("no emite nota con evidencia insuficiente", () => {
    expect(canIssueScore({ sufficiency: "insufficient" })).toBe(false);
    expect(canIssueScore({ sufficiency: "sufficient" })).toBe(true);
  });
  it("no declara sincronizado sin confirmación", () => {
    expect(isSynced({ state: "pending" })).toBe(false);
    expect(isSynced({ state: "confirmed" })).toBe(false);
    expect(isSynced({ state: "confirmed", confirmedAt: "2026-11-24T00:00:00Z" })).toBe(true);
  });
});
