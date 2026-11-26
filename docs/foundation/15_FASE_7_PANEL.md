# NODEV52 — Fase 7 — Panel administrativo privado

Documento independiente de construcción para agentes Lovable | Versión 1.0

Fuente: `originals/12_FASE_7_PANEL.docx`, recibido el 26-nov-2026. Transcripción del documento del propietario, sin cambios de alcance.

## Objetivo

Construir la consola administrativa completa, separada de las aplicaciones de usuario.

## Alcance y tareas obligatorias

1. Implementar acceso administrativo separado y MFA; no existe registro público.
2. Roles iniciales: propietario; roles de empleado configurables y con mínimo privilegio.
3. Centro de control con métricas agregadas y alertas operativas.
4. Gestión de usuarios, tutores, cuentas, consentimientos y suscripciones.
5. Gestión académica, currículos, materias, carreras, contenidos y versiones.
6. Administración de proveedores/modelos IA, secretos cifrados y pruebas de conexión; solo propietario puede administrar claves/modelos salvo delegación explícita.
7. Evaluaciones, informes, revisión de evidencias y correcciones auditadas.
8. Seguridad, alertas, revisión humana, infraestructura, sincronización y configuración.
9. Auditoría de acciones sensibles, aprobación, exportación controlada y revocación inmediata.

## Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases anteriores. Si un artefacto de dependencia no está disponible, detener el componente afectado y registrar el bloqueo; no reconstruirlo por suposición.

## Criterios de aceptación

Solo propietario y empleados designados acceden; permisos se aplican backend; toda operación sensible auditada; secretos no se muestran; no hay acceso administrativo para estudiante/tutor/profesor IA.

## Plan mínimo de pruebas

Pruebas RBAC; escalamiento de privilegios; MFA; revocación; auditoría; exportación; acceso directo API; aislamiento de datos; sesión expirada.

## Entregables exigidos

Código y configuración; mapa de archivos creados/modificados; pruebas y resultados; evidencias visuales de flujos; contratos/API actualizados; riesgos y limitaciones; deuda técnica; instrucciones de ejecución; lista de requisitos cubiertos; declaración de cambios de alcance (debe ser cero sin autorización).

## Puerta de salida

La fase solo puede declararse terminada cuando todos los criterios de aceptación están demostrados, las pruebas pasan, no hay secretos expuestos, la documentación está actualizada y el propietario o responsable delegado aprueba formalmente. La finalización de una fase no autoriza por sí sola despliegue productivo.