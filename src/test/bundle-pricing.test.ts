import { describe, expect, it } from "vitest";
import { quoteBundle } from "../../backend/commercial/pricing";

const tariff = { id: "t1", country: "MX", currency: "MXN", program_code: "basic", amount_minor: 39900, available: true, effective_at: "2026-01-01" };

describe("precio de programa + materias adicionales", () => {
  it("la primera materia paga el programa y las demás el precio adicional del panel", () => {
    const q = quoteBundle({ country: "MX", subjects: ["A", "B", "C"], tariff, addonMinor: 19900, includedSubjects: 1, alreadyActive: 0 });
    expect(q.lines.map((l) => l.amountMinor)).toEqual([39900, 19900, 19900]);
    expect(q.totalMinor).toBe(79700);
  });
  it("si ya tiene materias activas, las nuevas se cobran como adicionales", () => {
    const q = quoteBundle({ country: "MX", subjects: ["D"], tariff, addonMinor: 19900, includedSubjects: 1, alreadyActive: 1 });
    expect(q.totalMinor).toBe(19900);
    expect(q.lines[0]?.addon).toBe(true);
  });
  it("sin precio adicional configurado cada materia paga la tarifa del programa", () => {
    expect(quoteBundle({ country: "MX", subjects: ["A", "B"], tariff, addonMinor: null, includedSubjects: 1, alreadyActive: 0 }).totalMinor).toBe(79800);
  });
  it("respeta cuántas materias incluye el programa", () => {
    const q = quoteBundle({ country: "MX", subjects: ["A", "B", "C"], tariff, addonMinor: 10000, includedSubjects: 2, alreadyActive: 0 });
    expect(q.lines.map((l) => l.amountMinor)).toEqual([39900, 39900, 10000]);
  });
  it("rechaza materias repetidas y tarifas de otro país", () => {
    expect(() => quoteBundle({ country: "MX", subjects: ["A", "A"], tariff, addonMinor: null, includedSubjects: 1, alreadyActive: 0 })).toThrow();
    expect(() => quoteBundle({ country: "AR", subjects: ["A"], tariff, addonMinor: null, includedSubjects: 1, alreadyActive: 0 })).toThrow();
  });
});

import { includedFor } from "../../backend/commercial/pricing";
describe("materias incluidas por hora de sesión", () => {
  it("1 h = 1 materia, 2 h diarias = 2, 3 h diarias = 3", () => {
    expect(includedFor("intensive_1", null)).toBe(1);
    expect(includedFor("intensive_2", null)).toBe(2);
    expect(includedFor("intensive_3", null)).toBe(3);
    expect(includedFor("intermediate_2", null)).toBe(2);
  });
  it("el valor del panel reemplaza al predeterminado", () => {
    expect(includedFor("intensive_2", { intensive_2: 4 })).toBe(4);
    expect(includedFor("intensive_2", { intensive_2: 0 })).toBe(2);
  });
  it("programa de 2 h diarias con 3 materias: 2 incluidas y 1 adicional", () => {
    const t = { id: "t", country: "MX", currency: "MXN", program_code: "intensive_2", amount_minor: 239900, available: true, effective_at: "" };
    const q = quoteBundle({ country: "MX", subjects: ["A", "B", "C"], tariff: t, addonMinor: 50000, includedSubjects: includedFor("intensive_2", null), alreadyActive: 0 });
    expect(q.totalMinor).toBe(239900 * 2 + 50000);
  });
});
