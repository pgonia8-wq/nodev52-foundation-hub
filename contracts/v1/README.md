# Contratos v1
Fuente compartida para web, panel, móvil y servidor. Versionado: `/v1`; cambios incompatibles => `/v2`.
Errores: `{ "error": { "code": "ENTITLEMENT_REQUIRED", "message": "...", "requestId": "..." } }`.
Códigos iniciales: UNAUTHENTICATED, FORBIDDEN, ENTITLEMENT_REQUIRED, OFFLINE_NOT_ALLOWED, EVIDENCE_INSUFFICIENT, SYNC_CONFLICT, VALIDATION_FAILED, PROVIDER_UNAVAILABLE.
Eventos: `session.started`, `session.checkpoint`, `session.ended`, `evidence.recorded`, `assessment.completed`, `report.generated`, `sync.pending`, `sync.confirmed`, `sync.failed`, `entitlement.changed`, `audit.recorded`.
