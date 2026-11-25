**NODEV52 — Fase 4 — Profesores IA y orquestación**

*Documento independiente de construcción para agentes Lovable \| Versión
1.0*

# Objetivo

Construir aulas independientes por materia y una capa de proveedores
intercambiable.

# Alcance y tareas obligatorias

1.  Implementar orquestador backend que valida usuario, suscripción,
    materia, aula, sesión, edad y permisos.

2.  Crear adaptador OpenAI y adaptadores compatibles con interfaz común;
    claves exclusivamente en backend.

3.  Persistir memoria pedagógica, objetivos, historial y progreso en
    NODEV52, no en proveedor.

4.  Separar profesores por materia; limitar herramientas, contexto y
    acceso a otras aulas.

5.  Recuperar contexto mínimo relevante; no enviar expediente completo
    en cada interacción.

6.  Implementar streaming, cancelación, timeouts, reintentos, fallback y
    trazabilidad.

7.  Definir límites internos de uso/costos sin cobrar IA adicional al
    estudiante.

8.  Implementar filtros de seguridad y rutas de escalamiento según
    políticas aprobadas.

# Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases
anteriores. Si un artefacto de dependencia no está disponible, detener
el componente afectado y registrar el bloqueo; no reconstruirlo por
suposición.

# Criterios de aceptación

- Un profesor no puede operar fuera de su aula; cambio de proveedor
  conserva continuidad; claves nunca llegan a cliente; cada solicitud
  tiene trazabilidad; fallos de proveedor se manejan sin pérdida de
  sesión.

# Plan mínimo de pruebas

- Pruebas de aislamiento entre aulas; pruebas adversariales de
  prompt/tool; sustitución de proveedor; timeout/retry; filtración de
  secretos; continuidad de memoria; pruebas de carga.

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
