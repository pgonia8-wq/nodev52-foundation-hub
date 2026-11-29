// Motor de evaluación NODEV52 — independiente del profesor IA (Fase 5).
// Puro y reproducible: mismo input + misma versión de rúbrica => misma nota.
export type EvidenceKind = "taught" | "practiced" | "demonstrated" | "retained" | "applied";
export interface Evidence {
  id: string;
  competency: string;
  kind: EvidenceKind;
  score: number; // 0..1 según rúbrica
  aided: boolean; // hubo ayudas
  novel: boolean; // problema nuevo, no visto
  delayedDays: number; // días desde la enseñanza
}
export interface Rubric {
  version: string;
  minEvidence: number;
  aidedWeight: number;
  retentionDays: number;
  recoveryBelow: number;
  minSufficientShare: number;
}
// Rúbrica v1 aprobada por el propietario 26-nov-2026 (repaso si retiene < 85 %).
export const RUBRIC_V1: Rubric = {
  version: "v1-aprobada-2026-11-26", minEvidence: 3, aidedWeight: 0.5,
  retentionDays: 7, recoveryBelow: 0.85, minSufficientShare: 0.5,
};
const GRADED: EvidenceKind[] = ["demonstrated", "retained", "applied"];
const r1 = (n: number) => Math.round(n * 10) / 10;
const toScale = (x: number) => r1(1 + 9 * Math.min(1, Math.max(0, x)));

export interface CompetencyResult {
  competency: string; sufficient: boolean; score: number | null;
  evidenceIds: string[]; consolidated: boolean; needsRecovery: boolean;
}
export function scoreCompetency(competency: string, all: Evidence[], rubric = RUBRIC_V1): CompetencyResult {
  const ev = all.filter((e) => e.competency === competency && GRADED.includes(e.kind));
  const retained = ev.filter((e) => e.kind === "retained" && e.delayedDays >= rubric.retentionDays);
  const transfer = ev.filter((e) => e.kind === "applied" && e.novel);
  const sufficient = ev.length >= rubric.minEvidence && retained.length + transfer.length > 0;
  let w = 0, s = 0;
  for (const e of ev) { const k = e.aided ? rubric.aidedWeight : 1; w += k; s += k * e.score; }
  const mean = w ? s / w : 0;
  const retainedMean = retained.length ? retained.reduce((a, e) => a + e.score, 0) / retained.length : null;
  return {
    competency, sufficient, score: sufficient ? toScale(mean) : null,
    evidenceIds: ev.map((e) => e.id),
    consolidated: sufficient && retained.length > 0 && (retainedMean ?? 0) >= rubric.recoveryBelow,
    needsRecovery: retainedMean !== null && retainedMean < rubric.recoveryBelow,
  };
}
export interface SubjectResult {
  review?: {targets:string[];mode:string;agreement:number};
  rubricVersion: string; competencies: CompetencyResult[];
  grade: number | null; status: "conclusive" | "insufficient_evidence"; recovery: string[];
}
export function scoreSubject(competencies: string[], evidence: Evidence[], rubric = RUBRIC_V1): SubjectResult {
  const results = competencies.map((c) => scoreCompetency(c, evidence, rubric));
  const ok = results.filter((r) => r.sufficient);
  const conclusive = competencies.length > 0 && ok.length / competencies.length >= rubric.minSufficientShare;
  return {
    rubricVersion: rubric.version, competencies: results,
    grade: conclusive ? r1(ok.reduce((a, r) => a + (r.score ?? 0), 0) / ok.length) : null,
    status: conclusive ? "conclusive" : "insufficient_evidence",
    recovery: results.filter((r) => r.needsRecovery).map((r) => r.competency),
  };
}
/** Diagnóstico: grado anterior y actual, nunca el siguiente. */
export function diagnosticGrades(declared: number): number[] {
  return declared > 1 ? [declared - 1, declared] : [declared];
}
export const EVALUATION_CADENCES = ["weekly", "monthly", "semester", "annual"] as const;
