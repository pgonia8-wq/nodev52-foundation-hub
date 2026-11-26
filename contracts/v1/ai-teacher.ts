/** Contrato v1 — profesores IA (Fase 4). Sin proveedor: el adaptador vive en el servidor. */
export type TeacherTurn = { role: 'student' | 'teacher'; text: string };
export type TeacherRequest = { studentId: string; subjectKey: string; sessionId: string | null; history: TeacherTurn[]; message: string };
export type SignalKind = 'fuera_de_programa' | 'posible_peligro';
export type SignalStage = 'sospecha' | 'senal' | 'escalado' | 'confirmado' | 'descartado';
export type TeacherReply =
  | { ok: true; sessionId: string; classroomId: string; reply: string; accessMode: 'suscripcion' | 'prueba_personal' | 'acceso_total'; signalRecorded: boolean; assessmentDue?: string }
  | { ok: false; code: TeacherErrorCode; message: string };
export type TeacherErrorCode = 'no_autenticado' | 'acceso_denegado' | 'no_inscrito' | 'materia_no_disponible' | 'requiere_suscripcion' | 'programa_no_definido' | 'evaluacion_pendiente' | 'sesion_ajena' | 'entrada_invalida' | 'proveedor_ocupado' | 'proveedor_no_disponible' | 'sin_creditos' | 'error_interno';
