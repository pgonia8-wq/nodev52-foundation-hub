**NODEV52 — Fase 5 — Diagnóstico, evaluación, puntuación e informes**

*Documento independiente de construcción para agentes Lovable \| Versión
1.0*

# Objetivo

Implementar diagnóstico y medición longitudinal con motor independiente
del profesor IA.

# Alcance y tareas obligatorias

1.  Modelar instrumentos, rúbricas versionadas, evidencias, ayudas,
    intentos, dificultad, modalidad y competencia.

2.  Crear diagnóstico por materia para grado declarado: grado anterior y
    actual, no siguiente.

3.  Crear evaluaciones semanal, mensual, semestral y anual.

4.  Implementar puntuación 1–10 por competencia/contenido y materia;
    nota general con reglas reproducibles.

5.  Calcular suficiencia de evidencia; si es insuficiente, no emitir
    nota concluyente.

6.  Separar evidencia de contenido enseñado, practicado, demostrado,
    retenido y aplicado.

7.  Implementar recuperación puntual del contenido olvidado/no
    aprendido; no reiniciar toda materia.

8.  Generar informes para estudiante adulto o tutor autorizado, con
    lenguaje adaptado y sin conversaciones privadas.

9.  PDF y vista de aplicación; evolución longitudinal y trazabilidad a
    evidencia.

# Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases
anteriores. Si un artefacto de dependencia no está disponible, detener
el componente afectado y registrar el bloqueo; no reconstruirlo por
suposición.

# Criterios de aceptación

- Toda nota enlaza evidencia; motor independiente; se puede reproducir
  cálculo con versión de rúbrica; informes respetan destinatario;
  recuperación puntual; ninguna respuesta aislada marca consolidación.

# Plan mínimo de pruebas

- Pruebas de calibración; consistencia entre evaluadores/modelos;
  pruebas de retención diferida; problemas nuevos; modalidad accesible;
  nota insuficiente; autorización de informes; PDF.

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
