# Fase 2 — Academia: estado

Fuente: `docs/foundation/07_FASE_2_ACADEMIA.md`.

| Tarea | Estado |
|---|---|
| 1. Importar especificación internacional + 6 paquetes nacionales | **Bloqueado**: falta el archivo del propietario |
| 2. Modelo niveles/grados/materias/unidades/competencias/prerrequisitos/objetivos/versiones | Hecho |
| 3. Variantes de idioma y términos por país | Estructura hecha; contenido bloqueado por (1) |
| 4. Catálogo Primaria/Secundaria | **Bloqueado** por (1) |
| 5. Catálogo universitario | 10 carreras + 5 especialidades cargadas como borrador (RMDR-019/020); materias y prerrequisitos bloqueados por RMDR-021 |
| 6. Fuente, licencia, procedencia, fecha, revisión, país/nivel | Hecho |
| 7. Flujo editorial borrador→revisión→aprobado→publicado→retirado + versiones | Hecho, con historial |

## Reglas demostradas (tests/db/fase2_catalogo_reglas.sql, se deshace solo)
No publicar carrera sin mapa completo revisado · transiciones editoriales inválidas bloqueadas · sin ciclos de prerrequisitos · sin duplicados de identificador+versión · materia publicada exige fuente y competencias · publicada es inmutable (se crea versión nueva) · retiro conserva historial.

## Pendiente
Importador (depende del formato del archivo curricular) · comparación con fuentes oficiales · pantalla editorial interna · evidencias visuales.
