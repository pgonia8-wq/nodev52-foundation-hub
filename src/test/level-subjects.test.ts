import { describe, expect, it } from "vitest";
import { groupForStudent, searchSubjects, subjectGrade, type LevelSubject } from "@/lib/academia/levelSubjects";

const s = (id: string, name: string, level: LevelSubject["level"], stable_key?: string): LevelSubject => ({ id, name, level, ...(stable_key ? { stable_key } : {}) });
const all = [
  s("1", "Matemáticas — 4° Grado", "primaria"), s("2", "Lengua — 3° Grado", "primaria"),
  s("3", "Ciencias Naturales — Año 2 (8° Escolar)", "secundaria"), s("4", "Cálculo", "universidad"),
  s("5", "Inglés — Marco MCER A1 a B2 — Año 1 (7° Escolar)", "secundaria", "SEC-ING-01"),
  s("6", "Inglés — Marco MCER A1 a B2 — Año 3 (9° Escolar)", "secundaria", "SEC-ING-03"),
];

describe("materias por nivel y año", () => {
  it("primaria solo ve las materias de su año exacto, ninguna de otros años", () => {
    const r = groupForStudent(all, "primaria", "4.º");
    expect(r.current.map((x) => x.id)).toEqual(["1"]);
    expect(r.rest).toEqual([]);
  });
  it("secundaria de 3.er año no ve Inglés de 1.er año", () => {
    const r = groupForStudent(all, "secundaria", "3");
    expect([...r.current, ...r.rest].map((x) => x.id)).toEqual(["6"]);
  });
  it("el año sale del código de la materia, como en el servidor", () => {
    expect(subjectGrade(all[4]!)).toBe(1);
    expect(subjectGrade(all[2]!)).toBe(2);
  });
  it("universidad no ve materias escolares", () => {
    const r = groupForStudent(all, "universidad", "");
    expect([...r.current, ...r.rest].map((x) => x.id)).toEqual(["4"]);
  });
  it("acceso total ve su año primero y después todo el catálogo", () => {
    const r = groupForStudent(all, "secundaria", "3", true);
    expect(r.current.map((x) => x.id)).toEqual(["6"]);
    expect(r.rest.map((x) => x.id).sort()).toEqual(["1", "2", "3", "4", "5"]);
  });
  it("la búsqueda por nombre ignora acentos y no añade otros niveles", () => {
    const groups = groupForStudent(all, "primaria", "4.º");
    expect(searchSubjects(groups.current, "matematicas").map((x) => x.id)).toEqual(["1"]);
    expect(searchSubjects([...groups.current, ...groups.rest], "calculo")).toEqual([]);
  });
});
