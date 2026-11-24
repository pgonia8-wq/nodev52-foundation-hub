**NODEV52 — Fase 1 — Identidad, registro, tutores y suscripciones**

*Documento independiente de construcción para agentes Lovable \| Versión
1.0*

# Objetivo

Construir identidad, registro y autorización con tratamiento
diferenciado de menores y adultos.

# Alcance y tareas obligatorias

1.  Registro adulto y flujo de menor bajo padre/madre/tutor conforme a
    reglas vigentes.

2.  Capturar país, idioma, edad mínima necesaria, nivel y grado
    declarado; dejar explícito que el grado no se verifica
    institucionalmente.

3.  Relación tutor-estudiante con alcance, consentimiento, vigencia y
    revocación.

4.  Autenticación, recuperación de cuenta, sesiones y MFA para
    administradores.

5.  Modelo de suscripción y derechos: materias, programa, vigencia,
    estado y ampliación.

6.  Backend como autoridad de entitlements; no confiar en flags locales.

7.  Notificaciones transaccionales y comunicaciones conforme a
    preferencias/consentimientos.

# Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases
anteriores. Si un artefacto de dependencia no está disponible, detener
el componente afectado y registrar el bloqueo; no reconstruirlo por
suposición.

# Criterios de aceptación

- No existe acceso de menor sin flujo de responsable aprobado; tutor
  solo accede a sus estudiantes y permisos; adulto no tiene acceso
  parental automático; derechos de suscripción se validan en backend;
  consentimiento auditable.

# Plan mínimo de pruebas

- Pruebas por edad/rol; pruebas de acceso horizontal; expiración y
  revocación; recuperación; pagos sandbox; manipulación de estado local;
  pruebas de consentimiento.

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
