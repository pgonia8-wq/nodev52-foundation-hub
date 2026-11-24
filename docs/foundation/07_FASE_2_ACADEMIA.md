**NODEV52 — Fase 2 — Currículo, materias, carreras y contenidos**

*Documento independiente de construcción para agentes Lovable \| Versión
1.0*

# Objetivo

Implementar el catálogo académico y el motor de estructura curricular
sin inventar los mapas ya aprobados.

# Alcance y tareas obligatorias

1.  Importar la especificación curricular internacional vigente y sus
    seis paquetes nacionales desde la fuente del propietario.

2.  Modelar niveles, grados, materias, unidades, competencias,
    prerrequisitos, objetivos y versiones.

3.  Registrar variantes de idioma y terminología por país.

4.  Construir catálogo de materias de Primaria y Secundaria según el
    currículo aprobado.

5.  Construir catálogo universitario: 10 carreras y 5 especialidades
    propuestas; completar materias y prerrequisitos mediante validación
    curricular.

6.  Relacionar contenido con fuente, licencia, procedencia, fecha,
    revisión y país/nivel.

7.  Crear workflow editorial: borrador, revisión, aprobación,
    publicación, retirada y versionado.

# Dependencias

RMDR v1.0, Documento Maestro, Handoff Técnico y salida aceptada de fases
anteriores. Si un artefacto de dependencia no está disponible, detener
el componente afectado y registrar el bloqueo; no reconstruirlo por
suposición.

# Criterios de aceptación

- Cada materia tiene identificador estable, competencias y versión;
  paquetes nacionales seleccionables; fuente/licencia trazables; no se
  publica carrera sin mapa completo revisado; importación no duplica ni
  altera contenido vigente.

# Plan mínimo de pruebas

- Pruebas de integridad referencial; cobertura de grados/materias;
  validación de prerrequisitos; comparación con fuentes oficiales;
  pruebas de versionado y rollback.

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
