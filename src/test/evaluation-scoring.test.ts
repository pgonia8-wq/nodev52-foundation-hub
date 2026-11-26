import { describe, it, expect } from "vitest";
import { scoreCompetency, scoreSubject, diagnosticGrades, type Evidence } from "../../backend/evaluation/scoring";
const e = (id: string, p: Partial<Evidence>): Evidence => ({ id, competency: "c1", kind: "demonstrated", score: 1, aided: false, novel: false, delayedDays: 0, ...p });
describe("motor de evaluación", () => {
  it("una respuesta aislada no da nota ni consolidación", () => {
    const r = scoreCompetency("c1", [e("a", {})]);
    expect(r.score).toBeNull(); expect(r.consolidated).toBe(false);
  });
  it("lo enseñado y practicado no cuenta como evidencia", () => {
    const r = scoreCompetency("c1", [e("a", { kind: "taught" }), e("b", { kind: "practiced" }), e("c", { kind: "practiced" })]);
    expect(r.evidenceIds).toEqual([]); expect(r.sufficient).toBe(false);
  });
  it("con retención diferida emite nota 1-10 enlazada a evidencia", () => {
    const ev = [e("a", { score: 0.8 }), e("b", { score: 0.6, aided: true }), e("c", { kind: "retained", delayedDays: 7, score: 0.9 })];
    const r = scoreCompetency("c1", ev);
    expect(r.score).toBe(8.2); expect(r.evidenceIds).toEqual(["a", "b", "c"]); expect(r.consolidated).toBe(true);
  });
  it("es reproducible", () => {
    const ev = [e("a", { score: 0.5 }), e("b", {}), e("c", { kind: "applied", novel: true })];
    expect(scoreSubject(["c1"], ev)).toEqual(scoreSubject(["c1"], ev));
  });
  it("evidencia insuficiente no emite nota de materia", () => {
    const r = scoreSubject(["c1", "c2", "c3"], [e("a", {}), e("b", {}), e("c", { kind: "retained", delayedDays: 9 })]);
    expect(r.status).toBe("insufficient_evidence"); expect(r.grade).toBeNull();
  });
  it("recuperación puntual solo de lo olvidado", () => {
    const ev = [e("a", {}), e("b", {}), e("c", { kind: "retained", delayedDays: 10, score: 0.3 }),
      e("d", { competency: "c2" }), e("f", { competency: "c2" }), e("g", { competency: "c2", kind: "retained", delayedDays: 10 })];
    expect(scoreSubject(["c1", "c2"], ev).recovery).toEqual(["c1"]);
  });
  it("repasa si recuerda menos del 85 % (regla del propietario)", () => {
    const base = [e("a", {}), e("b", {})];
    expect(scoreCompetency("c1", [...base, e("c", { kind: "retained", delayedDays: 7, score: 0.84 })]).needsRecovery).toBe(true);
    expect(scoreCompetency("c1", [...base, e("c", { kind: "retained", delayedDays: 7, score: 0.85 })]).needsRecovery).toBe(false);
  });
  it("diagnóstico: grado anterior y actual, no siguiente", () => {
    expect(diagnosticGrades(4)).toEqual([3, 4]); expect(diagnosticGrades(1)).toEqual([1]);
  });
});
