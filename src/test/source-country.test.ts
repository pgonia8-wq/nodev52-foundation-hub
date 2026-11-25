import { describe, expect, it } from "vitest";
import { sourceMatchesCountry, sourceCountryCode } from "../../backend/curriculum/source-country";

describe("fuentes nacionales", () => {
  it("el editor conserva países escritos como nombre completo y no convierte multipaís", () => {
    expect(sourceCountryCode("Brasil")).toBe("BR");
    expect(sourceCountryCode("Argentina")).toBe("AR");
    expect(sourceCountryCode("Multi-país (ARG, CHL, BRA, COL, SLV, MEX)")).toBe(null);
  });
  it("no sustituye una fuente mexicana por una argentina", () => {
    expect(sourceMatchesCountry("Argentina", "MX")).toBe(false);
    expect(sourceMatchesCountry("México", "MX")).toBe(true);
  });
  it("deja sin fuente nacional las referencias internacionales, ambiguas o ausentes", () => {
    for (const scope of [null, undefined, "Internacional", "Multi-país (ARG, CHL, BRA, COL, SLV, MEX)"]) {
      expect(sourceMatchesCountry(scope, "CL")).toBe(false);
    }
  });
  it("reconoce los seis países explícitos sin cruce", () => {
    const scopes = { AR: "Argentina", CL: "Chile", BR: "Brasil", CO: "Colombia", SV: "El Salvador", MX: "México" } as const;
    for (const country of Object.keys(scopes) as (keyof typeof scopes)[]) {
      expect(sourceMatchesCountry(scopes[country], country)).toBe(true);
    }
  });
});