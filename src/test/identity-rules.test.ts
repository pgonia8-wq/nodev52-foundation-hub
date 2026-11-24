import { describe, it, expect } from "vitest";
import { classifyAge, ageFromBirthYear, ageFromBirthDate, localeForCountry } from "@/lib/identity/rules";

describe("reglas de edad", () => {
  it("rechaza menores de 5 y mayores de 99", () => {
    expect(classifyAge(4)).toBe("too_young");
    expect(classifyAge(100)).toBe("too_old");
  });
  it("menor de 18 requiere tutor; 18 es adulto", () => {
    expect(classifyAge(5)).toBe("minor");
    expect(classifyAge(17)).toBe("minor");
    expect(classifyAge(18)).toBe("adult");
    expect(classifyAge(99)).toBe("adult");
  });
  it("calcula edad por año", () => {
    expect(ageFromBirthYear(2010, new Date("2026-06-01"))).toBe(16);
  });
  it("cumple 18 exactamente en su fecha de nacimiento", () => {
    expect(ageFromBirthDate("2008-11-25", new Date(2026, 10, 24))).toBe(17);
    expect(ageFromBirthDate("2008-11-25", new Date(2026, 10, 25))).toBe(18);
  });
  it("Brasil usa portugués brasileño", () => {
    expect(localeForCountry("BR")).toBe("pt-BR");
    expect(localeForCountry("MX")).toBe("es");
  });
});
