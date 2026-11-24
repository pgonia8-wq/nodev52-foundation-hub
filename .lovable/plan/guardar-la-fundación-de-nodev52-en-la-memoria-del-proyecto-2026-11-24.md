# Guardar la fundación de NODEV52 en la memoria del proyecto

Leí los 5 documentos completos (Índice, RMDR 001–085, Documento Maestro, Dossier y Handoff). Al aprobar este plan los dejaré guardados de forma permanente para que cualquier sesión futura los respete.

## Qué se guardará

1. **Memoria del proyecto (reglas que se aplican siempre)**
   - Núcleo: NODEV52 es apoyo educativo extracurricular con IA, no institución oficial; nunca acredita ni gradúa.
   - Jerarquía de autoridad: RMDR + Documento Maestro > Handoff > Dossier. Ante contradicción: detener, registrar y preguntar; nunca improvisar.
   - Estados: APROBADO / DISEÑO PROPUESTO / PENDIENTE TÉCNICO / NO DEFINIDO (no inventar).
   - Prohibiciones: no Firebase/Supabase como sustituto de Local First ni para chats; no claves en cliente ni al modelo; no datos ficticios como reales; no publicar/desplegar sin autorización; no marcar tareas terminadas sin pruebas.
   - Construcción por fases con aceptación formal antes de la siguiente (puertas G0–G9).
2. **Archivos de memoria detallados**: constitución y alcance (países, edades 5–99, niveles), currículo y catálogo, diagnóstico/evaluación/calificación 1–10, programas, profesores IA y proveedores, Local First + Google Drive, tutores/privacidad/informes, laboratorios/seguridad, stack y panel, comercial, pendientes críticos, contratos conceptuales (StudentProfile, Evidence, etc.) y condiciones de rechazo.
3. **Copia de referencia de los documentos** en una carpeta de documentación del proyecto (texto íntegro), para consulta literal futura.

## Observaciones que necesito que conozcas antes de la Fase 0

- **Faltan los documentos de fase 05–14**, incluido el de la Fase 0. Necesitaré ese documento para construir sin inventar alcance.
- **Stack**: se respeta el stack aprobado completo: Flutter (Android/iOS) con Kotlin para integraciones nativas Android, Web en React y panel privado en React. Queda registrado en memoria como regla.
- **Backend**: el backend integrado de Lovable funciona sobre una base que el paquete excluye para chats/Local First. Habrá que decidir en la ADR de Fase 0 qué servicios centrales (autenticación, suscripciones, orquestación) pueden vivir ahí, o si se usa una nube externa propia.
- Los anexos de currículo, seguridad, contenidos y reglas de tutores "ya aprobados" no vienen en el paquete; quedan marcados como pendientes de importar.

## Detalles técnicos

- Memoria en `mem://index.md` (Core) + `mem://nodev52/*.md`.
- Textos fuente en `docs/foundation/00–04.md` (convertidos de .docx).
- Decisiones de arquitectura irán a `AGENTS.md` solo cuando se aprueben las ADR.
- Sin cambios de código ni de la app en este paso.
