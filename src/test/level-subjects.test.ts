import { describe, expect, it } from "vitest";
import { groupForStudent, searchSubjects, type LevelSubject } from "@/lib/academia/levelSubjects";

const s = (id: string, name: string, level: LevelSubject["level"]): LevelSubject => ({ id, name, level });
const all = [
  s("1", "Matemáticas — 4° Grado", "primaria"), s("2", "Lengua — 3° Grado", "primaria"),
  s("3", "Ciencias Naturales — Año 2 (8° Escolar)", "secundaria"), s("4", "Cálculo", "universidad"),
];

describe("materias por nivel", () => {
  it("primaria solo ve primaria y su año exacto primero", () => {
    const r = groupForStudent(all, "primaria", "4.º");
    expect(r.current.map((x) => x.id)).toEqual(["1"]);
    expect(r.rest.map((x) => x.id)).toEqual(["2"]);
  });
  it("secundaria usa el número de Año, no el escolar", () => {
    expect(groupForStudent(all, "secundaria", "2").current.map((x) => x.id)).toEqual(["3"]);
  });
  it("universidad no ve materias escolares", () => {
    const r = groupForStudent(all, "universidad", "");
    expect([...r.current, ...r.rest].map((x) => x.id)).toEqual(["4"]);
  });
  it("la búsqueda por nombre ignora acentos y no añade otros niveles", () => {
    const groups = groupForStudent(all, "primaria", "4.º");
    expect(searchSubjects(groups.current, "matematicas").map((x) => x.id)).toEqual(["1"]);
    expect(searchSubjects([...groups.current, ...groups.rest], "calculo")).toEqual([]);
  });
  it("búsqueda vacía conserva el orden del año", () => {
    expect(searchSubjects(all, " ").map((x) => x.id)).toEqual(["1", "2", "3", "4"]);
  });
});
