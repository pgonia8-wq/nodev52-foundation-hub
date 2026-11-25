import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { parseCanonicalMap, prepareResearch } from "../../backend/curriculum/research";

const source = readFileSync("docs/foundation/09_DOCUMENTO_MAESTRO_ACADEMICO_v1.md", "utf8");
const approved = readFileSync("docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md", "utf8");
const canonical = parseCanonicalMap(approved);
const bundle = prepareResearch(source, canonical);

describe("Fase 2: preparación de investigación parcial", () => {
  it("conserva exactamente 15 programas, 385 materias y 425 asignaciones", () => {
    expect(bundle.summary.programs).toBe(15);
    expect(bundle.summary.subjects).toBe(385);
    expect(bundle.summary.assignments).toBe(425);
    expect(new Set(bundle.catalog_reference.subjects.map((s) => s["subject_id"])).size).toBe(385);
  });
  it("extrae 51 fichas de 28 campos, 215 unidades y 169 resultados, sin inventar las 334 fichas restantes", () => {
    expect(bundle.academic_sheets).toHaveLength(51);
    expect(bundle.academic_sheets.every((s) => Object.keys(s.fields).length === 28)).toBe(true);
    expect(bundle.summary.units).toBe(215);
    expect(bundle.summary.measurable_results).toBe(169);
    expect(bundle.summary.pending_sheets).toBe(334);
  });
  it("mantiene las seis referencias nacionales parciales y portugués brasileño para BR", () => {
    expect(bundle.national_references.map((p) => p.country)).toEqual(["AR", "CL", "BR", "CO", "SV", "MX"]);
    expect(bundle.national_references.find((p) => p.country === "BR")?.locale).toBe("pt-BR");
    expect(bundle.national_references.every((p) => p.status === "draft" && p.coverage === "partial"
      && !p.is_official_complete_package)).toBe(true);
    expect(bundle.international_reference.creates_school_subjects).toBe(false);
  });
  it("no autoriza publicación por tener campos presentes", () => {
    expect(bundle.publication_authorized).toBe(false);
    expect(bundle.live_catalog_modified).toBe(false);
    expect(bundle.summary.published).toBe(0);
    expect(bundle.academic_sheets.every((s) => s.status === "draft")).toBe(true);
  });
  it("conserva 51 contratos borrador de 25 claves y 218 referencias, sin convertir citas en licencia", () => {
    expect(bundle.contract_drafts).toHaveLength(51);
    expect(bundle.contract_drafts.every((c) => {
      const fields = c["fields"];
      return fields && typeof fields === "object" && Object.keys(fields).length === 25
        && c["status"] === "BORRADOR_INCOMPLETO_PARA_PUBLICACION";
    })).toBe(true);
    expect(bundle.source_references).toHaveLength(218);
    expect(bundle.source_references.every((s) => s["reuse_permission"] === "NO_SE_AFIRMA_AUTORIZACION_COMERCIAL")).toBe(true);
  });
  it("mantiene 69 esquemas de especialización y bloquea alias, correlatividades, puntuación y cambios de avisos", () => {
    expect(bundle.specialty_outlines).toHaveLength(69);
    expect(bundle.blocked_mappings).toEqual(["publication", "official_aliases", "mandatory_prerequisites",
      "numeric_grading", "scope_warning_changes", "school_subject_creation"]);
  });
  it("preparar dos veces produce contenido idéntico", () => {
    expect(prepareResearch(source, canonical)).toEqual(bundle);
  });
  it("rechaza cambio de nombre canónico", () => {
    const changed = source.replace('"canonical_name":"Cálculo"', '"canonical_name":"Cálculo modificado"');
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/identidad canónica alterada/);
  });
  it("rechaza publicación autorizada unilateralmente en el archivo", () => {
    const changed = source.replace('"publication_authorized":false', '"publication_authorized":true');
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/publicación no autorizada/);
  });
  it("rechaza referencias de contrato a otra materia que no existe", () => {
    const changed = source.replace('"sheet_ref":"sub-calculo"', '"sheet_ref":"sub-no-existe"');
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/referencia contractual rota/);
  });
  it("rechaza una ficha promovida a lista para publicación", () => {
    const changed = source.replace('"ready_for_publication":false', '"ready_for_publication":true');
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/no permanece en borrador/);
  });
  it("rechaza referencias contractuales que cruzan a otra materia existente", () => {
    const changed = source.replace('"sheet_ref":"sub-calculo"', '"sheet_ref":"sub-algebra-lineal"');
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/referencia contractual rota/);
  });
  it("rechaza cambios de etapa u orden en una ficha sin alterar el catálogo", () => {
    const original = '"program_id":"car-sistemas","subject_id":"sub-calculo","stage":"Fundamentos","position":2';
    const changed = source.replace(original, original.replace('"position":2', '"position":99'));
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/asignaciones de ficha alteradas/);
  });
  it("rechaza cambios de orden del mapa aprobado", () => {
    const original = '"program_id":"car-sistemas","subject_id":"sub-calculo","stage":"Fundamentos","position":2';
    const changed = source.replaceAll(original, original.replace('"position":2', '"position":99'));
    expect(changed).not.toBe(source);
    expect(() => prepareResearch(changed, canonical)).toThrow(/asignaciones no coinciden/);
  });
});