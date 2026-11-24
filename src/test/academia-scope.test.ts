import { describe, it, expect } from "vitest";
import { scopeWarningText, visibleModalityLabels, SCOPE_WARNING_DEFAULT } from "@/lib/academia/scope";

describe("alcance formativo", () => {
  it("no muestra aviso si la materia no lo requiere", () => {
    expect(scopeWarningText({ requires_warning: false, warning_text: "x" })).toBeNull();
    expect(scopeWarningText(null)).toBeNull();
  });
  it("usa el texto aprobado por defecto", () => {
    expect(scopeWarningText({ requires_warning: true, warning_text: null })).toBe(SCOPE_WARNING_DEFAULT);
    expect(SCOPE_WARNING_DEFAULT).toContain("no sustituyen esas prácticas");
  });
  it("usa el texto propio de la materia si existe", () => {
    expect(scopeWarningText({ requires_warning: true, warning_text: "Propio" })).toBe("Propio");
  });
  it("ninguna etiqueta visible dice simulada", () => {
    const l = visibleModalityLabels(["conceptual", "casos", "practica_presencial", "theoretical_simulated"]);
    expect(l).toHaveLength(3);
    expect(l.join(" ")).not.toMatch(/simulad/i);
  });
});
