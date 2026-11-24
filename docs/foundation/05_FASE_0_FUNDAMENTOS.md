**NODEV52 — Fase 0 — Fundamentos, arquitectura y sistema visual**

*Documento independiente de construcción para agentes Lovable \| Versión
1.0*

# Objetivo

Preparar repositorios, entornos, convenciones, arquitectura, contratos
iniciales y sistema de diseño antes de implementar funciones de negocio.

# Alcance y tareas obligatorias

1.  Inspeccionar el estado real de repositorios y herramientas;
    documentar hallazgos sin sobrescribir trabajo existente.

2.  Crear arquitectura lógica y ADRs para backend, base de datos,
    cifrado local, base servidor, hosting, autenticación, observabilidad
    y despliegue.

3.  Definir estructura de repositorios/proyectos para Flutter, React y
    backend; estrategia de ramas y versionado.

4.  Definir sistema visual: tokens, tipografía, espaciado, grilla,
    iconografía, componentes, estados, responsive y accesibilidad.

5.  Prototipar flujos: inicio, selección de materia, aula, clase,
    evaluación, informe, sincronización y panel.

6.  Definir contratos API y esquemas de eventos iniciales; versionado y
    manejo de errores.

7.  Crear ambientes desarrollo, staging y producción aislados; gestión
    de secretos fuera del código.

# Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases
anteriores. Si un artefacto de dependencia no está disponible, detener
el componente afectado y registrar el bloqueo; no reconstruirlo por
suposición.

# Criterios de aceptación

- Documento de arquitectura aprobado; ADRs firmados; prototipos
  revisados; estructura ejecutable; pipeline de pruebas; convenciones y
  README; cero secretos en repositorio.

# Plan mínimo de pruebas

- Revisión de arquitectura; compilación base Flutter y React; pruebas de
  lint/build; escaneo de secretos; revisión de accesibilidad de
  componentes; verificación de separación de ambientes.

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
