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

## Importación del mapa universitario (24-nov-2026)
Fuente: `docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md` (registrada como fuente, licencia interna).
- 15 programas (10 carreras + 5 especialidades) con propósito y límites especiales (§9).
- 385 materias únicas, 425 asignaciones carrera→materia con etapa y orden. Materias comunes (p. ej. Estadística, Epidemiología) existen una sola vez.
- 101 materias marcadas teórica/simulada (exclusivas de Medicina, Enfermería, Psicología, o “simulada” en el nombre).
- 385 contratos de profesor IA en borrador (solo identidad); no se publican hasta completar los 15 campos obligatorios.
- Script reproducible e idempotente: `scripts/import_university_map.py` / `scripts/import_university_map.sql`.

## Sigue pendiente (el documento no lo define, no se inventa)
- Prerrequisitos y competencias de cada materia; por eso ninguna carrera tiene el mapa completo y ninguna puede publicarse.
- Contenido de los contratos (resultados, unidades, rúbricas, fuentes por jurisdicción).
- Alias locales por país.
- Primaria y Secundaria: currículo internacional y 6 paquetes nacionales siguen sin recibirse.

## Corrección: alcance formativo y aviso desplegable (24-nov-2026)
- La clasificación "teórica/simulada" ya no se muestra; queda retirada en datos (`subjects.practice_mode`, DEPRECATED) sin borrarse.
- Nueva configuración por materia `subject_scope_config` (aviso sí/no, texto propio, modalidades, competencias con práctica externa, supervisión/validación, estado propuesta/aprobada), separada del contrato IA. Solo personal edita; historial en `subject_scope_events` (fecha, responsable, antes/después).
- 101 materias revisadas una por una: 45 con aviso, 56 sin aviso. Estado "propuesta" hasta aprobación del propietario. Competencias externas y supervisión se dejan vacías (no se inventan).
- Aviso: `src/components/academia/ScopeNotice.tsx` (web), `mobile/lib/widgets/scope_notice.dart` (Android/iOS, sin compilar: falta SDK). Panel: `/alcance-materias`.
- Pruebas: `src/test/academia-scope.test.ts`; `tests/db/aviso_alcance_regresion.sql` → importación repetida idéntica (15/385/425/385, huellas iguales), aviso no bloquea publicación, contrato incompleto bloqueado.
