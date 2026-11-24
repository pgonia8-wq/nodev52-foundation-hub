# Fase 1 — Matriz de requisitos (v1, con Anexo de tutores v1.0)

| # | Requisito | Fuente | Estado |
|---|---|---|---|
| 1 | Registro adulto (≥18) con cuenta propia | F1-1, RMDR-064, Anexo §5 | HECHO |
| 2 | Menor solo registrado por padre/madre/tutor; sin acceso de menor sin responsable | F1-1, RMDR-062, Anexo §2.1 | HECHO (servidor valida rol tutor y edad 5–17) |
| 3 | Mayoría de edad 18 en los 6 países | Decisión propietario | HECHO (configurable en un solo punto) |
| 4 | País, idioma, año nacimiento, nivel, grado declarado "no verificado" | F1-2, RMDR-011/012 | HECHO (columna bloqueada a "no verificado") |
| 5 | Relación identificable estudiante‑responsable con consentimiento y vigencia | F1-3, Anexo §2.3 | HECHO |
| 6 | Tutor solo ve estudiantes con autorización válida | Anexo §3.5 | HECHO (reglas en base de datos) |
| 7 | Adulto sin acceso parental automático | Anexo §5.2/5.5 | HECHO (no existe vía para vincular tutor a adulto) |
| 8 | Tutor recibe informes, nunca conversaciones privadas | Anexo §3.3, §7 | HECHO a nivel de diseño; se aplica al construir aulas/informes (Fases G4/G5) |
| 9 | Consentimiento auditable (solo se añade) | F1 aceptación | HECHO |
| 10 | Inicio de sesión, recuperación de cuenta, sesiones | F1-4 | HECHO (correo y Google) |
| 11 | Verificación en dos pasos para administración | F1-4 | HECHO (pantalla); asignar propietario pendiente de tu cuenta |
| 12 | Modelo de suscripción: materias, programa, vigencia, estado | F1-5 | HECHO (estructura) |
| 13 | Servidor como autoridad de derechos | F1-6, RMDR-080 | HECHO (solo servidor escribe; validación de materia en servidor) |
| 14 | Preferencias de comunicación | F1-7 | HECHO (avisos de cuenta siempre; novedades opcional) |
| 15 | Correos transaccionales al responsable | F1-7, Anexo §2.4 | BLOQUEADO: requiere dominio de correo verificado |
| 16 | Pagos (sandbox) y ampliación de plan | F1-5 | BLOQUEADO: precios, monedas y pasarela pendientes (RMDR-081) |
| 17 | Drive del menor pertenece al tutor | Anexo §2.5, §6 | DIFERIDO a Fase de sincronización (G6) |

## Bloqueado por decisiones pendientes (Anexo §8 — no implementado)
1. Facultades diferenciadas padre/madre/tutor legal/otros → todos registran con el mismo alcance mínimo (informes + suscripción).
2. Más de un tutor → la base de datos permite **un solo responsable activo** por estudiante.
3. Cambio de tutor → sin vía disponible.
4. Revocación → función desactivada hasta aprobación.
5. Consentimiento por edad y país → se registra un consentimiento general versionado ("tutor-v1").
6. Transición a mayoría de edad → el estudiante sigue marcado como menor; sin cambio automático.
7. Adulto autoriza a terceros → no existe.
8. Permisos y titularidad lógica de Drive → pendiente (RMDR-061).
9. Comunicaciones extraordinarias a responsables → no existen.

La relación usa un campo de alcance ampliable, de modo que estas reglas se añaden sin rediseñar.

## Decisiones resueltas (24-nov-2026, segunda tanda)
| Punto | Decisión | Estado |
|---|---|---|
| Mayoría de edad | Sin autorización del tutor; informes siguen al tutor | Implementado (la tutela no se corta al cumplir 18) |
| Cambio de tutor | Solo desde la cuenta del tutor | Implementado (agregar/revocar exige sesión de tutor activo) |
| Terceros autorizados | No existen | Cerrado, no se construye |
| Comunicaciones extraordinarias | También al correo del tutor | Pendiente de dominio de correo verificado |
| Consentimientos por país | — | Pendiente de aclaración del propietario |
