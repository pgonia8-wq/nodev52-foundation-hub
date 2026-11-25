import { describe, expect, it } from "vitest";
import { catalogName } from "../../backend/curriculum/localization";
import labels from "../../backend/curriculum/localization/catalog-labels-v1.json";
import { groupForStudent } from "@/lib/academia/levelSubjects";
import { editorialTransitions } from "../../backend/curriculum/editorial";
import { selectSubject } from "../../backend/curriculum/enrollment";
import { readAll } from "@/lib/academia/read-all";

describe("phase 02 completion rules", () => {
  it("Brazil receives Brazilian Portuguese, never an Argentine alias", () => {
    expect(catalogName("UNI-006", "Bioquímica básica", "BR", [{ subject_stable_key: "UNI-006", country: "AR", locale: "es", alias: "Argentina" }])).toBe("Bioquímica básica");
    const key = labels.find((r) => r.es === "Bases de datos")?.key;
    expect(key).toBeDefined();
    expect(catalogName(key ?? "", "Bases de datos", "BR")).toBe("Bancos de dados");
  });
  it("each current label has a non-empty translation and a unique stable key", () => {
    expect(new Set(labels.map((r) => r.key)).size).toBe(labels.length);
    expect(labels.every((r) => r.pt.trim().length > 0)).toBe(true);
    // Current fixture coverage is not an upper limit on the open-ended catalog.
    expect(labels.length).toBe(459);
  });
  it("Mexican terminology does not change the canonical school year", () => {
    const name = catalogName("PRI-MAT-04", "Matemática Primaria — 4° Grado", "MX");
    expect(name).toBe("Matemáticas Primaria — 4° Grado");
    expect(groupForStudent([{ id: "4", name: "Matemática Primaria — 4° Grado", level: "primaria" }, { id: "u", name: "Cálculo", level: "universidad" }], "primaria", "4").current.map((s) => s.id)).toEqual(["4"]);
  });
  it("choosing a subject calls selection only, with no plan or payment data", async () => {
    const calls: unknown[] = [];
    await selectSubject({ setSelection: async (...args) => { calls.push(args); } }, "student", "PRI-MAT-04", true);
    expect(calls).toEqual([["student", "PRI-MAT-04", true]]);
  });
  it("published subjects can only be retired; restoring requires a new version", () => {
    expect(editorialTransitions.published).toEqual(["retired"]);
    expect(editorialTransitions.retired).toEqual([]);
    expect(editorialTransitions.draft).toContain("published");
  });
  it("pagination includes subjects beyond the first 1000 rows", async () => {
    const all = Array.from({ length: 1001 }, (_, i) => ({ id: i }));
    const result = await readAll(async (a, b) => ({ data: all.slice(a, b + 1), error: null }));
    expect(result.length).toBe(1001);
    expect(result.at(-1)?.id).toBe(1000);
  });
});