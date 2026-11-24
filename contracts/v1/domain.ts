// NODEV52 — contratos conceptuales v1 (Handoff §5). Sin dependencias de proveedor.
export type Country = "AR" | "CL" | "BR" | "CO" | "SV" | "MX";
export type Level = "primaria" | "secundaria" | "universidad";

export interface StudentProfile { id: string; country: Country; locale: "es" | "pt-BR"; birthYear: number; level: Level; declaredGrade: string; gradeVerified: false; accessibility: string[] }
export interface GuardianRelationship { studentId: string; guardianId: string; scope: "reports"; consentAt: string; validUntil?: string; revokedAt?: string }
export interface SubjectEnrollment { id: string; studentId: string; subjectCode: string; program: "intensivo" | "intermedio" | "basico"; status: "active" | "paused" | "ended"; startedAt: string }
export interface Classroom { id: string; enrollmentId: string; subjectCode: string; curriculumVersion: string }
export interface LearningCompetency { code: string; description: string; level: Level; prerequisites: string[]; version: string }
export interface LearningSession { id: string; classroomId: string; objectives: string[]; status: "active" | "interrupted" | "ended"; startedAt: string; endedAt?: string; checkpoint?: string }
export interface Evidence { id: string; competencyCode: string; instrument: string; response: string; aids: number; attempts: number; difficulty: 1 | 2 | 3 | 4 | 5; at: string; source: "text" | "voice" | "image" | "document" | "interactive"; limitations?: string }
export type AssessmentPeriod = "diagnostic" | "weekly" | "monthly" | "semester" | "annual";
export interface Assessment { id: string; period: AssessmentPeriod; rubricVersion: string; evidenceIds: string[]; score: number | null; sufficiency: "sufficient" | "insufficient" }
export interface Report { id: string; recipientId: string; version: number; period: AssessmentPeriod; evidenceRefs: string[] }
export interface Entitlement { userId: string; plan: string; subjects: string[]; program: SubjectEnrollment["program"]; validUntil: string; paymentStatus: "active" | "past_due" | "canceled" }
export type SyncState = "pending" | "syncing" | "confirmed" | "failed";
export interface SyncRecord { deviceId: string; objectId: string; version: number; state: SyncState; integrityHash: string; confirmedAt?: string }
export interface AuditEvent { actorId: string; role: string; action: string; resource: string; at: string; reason?: string; result: "ok" | "denied" | "error" }

/** Nota 1–10 solo si hay evidencia suficiente (RMDR-034). */
export function canIssueScore(a: Pick<Assessment, "sufficiency">): boolean { return a.sufficiency === "sufficient"; }
/** Nunca declarar sincronizado sin confirmación del servidor (RMDR-054). */
export function isSynced(r: Pick<SyncRecord, "state" | "confirmedAt">): boolean { return r.state === "confirmed" && !!r.confirmedAt; }
