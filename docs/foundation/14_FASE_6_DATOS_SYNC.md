**NODEV52 — Fase 6 — Local First, Google Drive, nube y recuperación**

*Documento independiente de construcción para agentes Lovable \| Versión
1.0*

# Objetivo

Construir persistencia local y sincronización confiable sin pérdida de
expediente.

# Alcance y tareas obligatorias

1.  Definir base local cifrada y esquema versionado para expediente,
    clases, tareas, resultados y contenidos disponibles.

2.  Definir almacenamiento seguro de claves con Android Keystore/iOS
    Keychain/Secure Enclave según capacidades.

3.  Implementar Google Drive appDataFolder y exportación cifrada
    portable bajo solicitud.

4.  En menores, vincular Drive del tutor sin confundir titularidad de
    Drive con titularidad lógica del expediente.

5.  Implementar outbox, idempotencia, ACK, reintentos, checkpoints,
    resolución de conflictos y estado visible.

6.  Al finalizar cada sesión, generar checkpoint y sincronizar; no
    marcar éxito sin confirmación.

7.  Definir recuperación de claves, migración de dispositivo,
    revocación, pérdida de cuenta y continuidad sin puerta trasera.

8.  Minimizar datos duplicados en nube propia; nube propia conserva
    servicios centrales.

# Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases
anteriores. Si un artefacto de dependencia no está disponible, detener
el componente afectado y registrar el bloqueo; no reconstruirlo por
suposición.

# Criterios de aceptación

- Pruebas demuestran que una sesión no se pierde al cerrar app, perder
  red o fallar Drive; estado pendiente visible; integridad verificada;
  restauración probada; no hay claves ni datos sin cifrar en logs.

# Plan mínimo de pruebas

- Pruebas offline prolongado; interrupción durante escritura; conflicto
  multidispositivo; archivo manipulado; token Drive revocado;
  dispositivo perdido; restauración y migración.

# Entregables exigidos

Código y configuración; mapa de archivos creados/modificados; pruebas y
resultados; evidencias visuales de flujos; contratos/API actualizados;
riesgos y limitaciones; deuda técnica; instrucciones de ejecución; lista
de requisitos cubiertos; declaración de cambios de alcance (debe ser
cero sin autorización).

# Puerta de salida

La fase solo puede declararse terminada cuando todos los criterios de
aceptación están demostrados, las pruebas pasan, no hay secretos
expuestos, la documentación está actualizada y el propietario o
responsable delegado aprueba formalmente. La finalización de una fase no
autoriza por sí sola despliegue productivo.
