# Fase 2 — Academia: estado

## Estado vigente — 25 noviembre 2026

Consultar `CIERRE_G2.md`: A/C/D implementados y probados, E entregado; B (296 materias sin competencias) diferida por el propietario. 459 materias publicadas en catálogo abierto. G2 espera aprobación formal; fase 03 no iniciada. Los apartados siguientes son registros históricos y no sustituyen este estado ni reintroducen el candado 385/334.

Fuente: `docs/foundation/07_FASE_2_ACADEMIA.md`.

| Tarea | Estado |
|---|---|
| 1. Importar especificación internacional + 6 paquetes nacionales | **Archivo recibido y preparación portable realizada (25-nov-2026)**. Referencia parcial internacional + seis nacionales en borrador; no cargadas al catálogo operativo ni aprobadas como paquetes completos |
| 2. Modelo niveles/grados/materias/unidades/competencias/prerrequisitos/objetivos/versiones | Hecho |
| 3. Variantes de idioma y términos por país | Estructura hecha; denominaciones observadas conservadas en preparación. No importadas como alias/equivalencias oficiales; traducción nueva pt-BR pendiente |
| 4. Catálogo Primaria/Secundaria | **Bloqueado por cobertura incompleta**, ya no por ausencia de archivo: faltan fichas por país/grado/materia y referentes completos |
| 5. Catálogo universitario | 15 programas / 385 materias / 425 asignaciones vigentes sin alteración. Preparadas aparte 51 fichas y 51 contratos borrador; 334 fichas, revisión curricular y dependencias completas pendientes |
| 6. Fuente, licencia, procedencia, fecha, revisión, país/nivel | Hecho |
| 7. Flujo editorial borrador→revisión→aprobado→publicado→retirado + versiones | Hecho, con historial |

## Reglas demostradas (tests/db/fase2_catalogo_reglas.sql, se deshace solo)
No publicar carrera sin mapa completo revisado · transiciones editoriales inválidas bloqueadas · sin ciclos de prerrequisitos · sin duplicados de identificador+versión · materia publicada exige fuente y competencias · publicada es inmutable (se crea versión nueva) · retiro conserva historial.

## Pendiente
Carga operativa posterior a revisión curricular · comparación exhaustiva con fuentes oficiales · pantalla editorial interna · evidencias visuales. La preparación documental idempotente ya existe, pero no sustituye una importación en Lovable Cloud.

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
- Primaria y Secundaria: referencia internacional y seis referencias nacionales recibidas el 25-nov-2026; el propio documento declara que las fichas escolares y la cobertura completa aún no están desarrolladas.

## Corrección: alcance formativo y aviso desplegable (24-nov-2026)
- La clasificación "teórica/simulada" ya no se muestra; queda retirada en datos (`subjects.practice_mode`, DEPRECATED) sin borrarse.
- Nueva configuración por materia `subject_scope_config` (aviso sí/no, texto propio, modalidades, competencias con práctica externa, supervisión/validación, estado propuesta/aprobada), separada del contrato IA. Solo personal edita; historial en `subject_scope_events` (fecha, responsable, antes/después).
- 101 materias revisadas una por una: 45 con aviso, 56 sin aviso. Estado "propuesta" hasta aprobación del propietario. Competencias externas y supervisión se dejan vacías (no se inventan).
- Aviso: `src/components/academia/ScopeNotice.tsx` (web), `mobile/lib/widgets/scope_notice.dart` (Android/iOS, sin compilar: falta SDK). Panel: `/alcance-materias`.
- Pruebas: `src/test/academia-scope.test.ts`; `tests/db/aviso_alcance_regresion.sql` → importación repetida idéntica (15/385/425/385, huellas iguales), aviso no bloquea publicación, contrato incompleto bloqueado.

## Recepción del documento maestro académico (25-nov-2026)
- Original íntegro: `docs/foundation/09_DOCUMENTO_MAESTRO_ACADEMICO_v1.md`.
- SHA-256 del archivo recibido: `34d4c8366096c67801e1d4ed90c204200925c18d3953fe04da7f7f7837281a14`.
- Preparación portable: `backend/curriculum/research/nodev52-academic-v1.json`; validador `backend/curriculum/research.ts`; comando `scripts/import_academic_research.ts`.
- Conserva el mapa aprobado exactamente, comprobado también con el importador Python anterior: 15 programas, 385 materias únicas, 425 asignaciones.
- Extrae 51 fichas de 28 campos, 215 unidades, 169 resultados observables, 51 contratos de 25 claves, 218 referencias y 69 esquemas de especialización. Son **borradores de investigación**, no contenidos aprobados ni contratos operativos.
- Referencia internacional y AR/CL/BR/CO/SV/MX separadas; idioma BR `pt-BR`. Los apartados nacionales originales se preservan sin convertir síntesis por ciclo en materias anuales o equivalencias.
- Las 218 referencias incluyen citas/intentos/documentos internos; no significan 218 fuentes íntegramente revisadas, vigentes o con licencia comercial.
- Prerrequisitos institucionales quedan como referencias documentales, no aristas obligatorias globales. No se asignan notas mínimas, ponderaciones ni homologaciones.
- No se cambian datos de Lovable Cloud, contratos operativos, avisos, tutores, expedientes, conversaciones, pantallas ni publicación. La preparación debe revisarse antes de diseñar una carga operativa en el esquema existente.
- La preparación repetida devuelve `unchanged`; cambios del mismo borrador se rechazan en lugar de sobrescribirlo. No confundir esta comprobación de archivos con una importación repetida en la base de datos.
- Evidencia y comandos: `docs/phase2/RECEPCION_DOCUMENTO_ACADEMICO.md`.
- **G2 sigue abierta:** recibir un archivo parcial no cumple los criterios de cobertura, revisión, publicación ni aceptación final de la fase.

## Biblioteca pedagógica complementaria (25-nov-2026)
- Directiva del propietario conservada en `docs/foundation/10_DIRECTIVA_BIBLIOTECA_PEDAGOGICA.md`: referencias nacionales orientativas, diagnóstico individual y calidad del aprendizaje; no programa institucional obligatorio.
- Seis originales Word/Excel íntegros y versionados en `docs/academic-library/sources/`; biblioteca portable de diez documentos reconstruible por `scripts/prepare_reference_library.py`, con extracción estructurada y SHA-256. La extracción supera 10 MB y se genera en el directorio temporal del sistema; no es durable, pero se reconstruye desde los originales versionados y al ejecutar las pruebas.
- Conservadas 163 referencias (30 Primaria, 36 Secundaria, 77 Universidad, 20 Especializaciones), 332 resultados, 271 dependencias y 17 fuentes. Son 259 relaciones de tipo documental «OBLIGATORIO» más 12 paralelas; ninguna se transforma en requisito de acceso/avance.
- Consulta portable por código documental y país, contexto individual y política pedagógica en `backend/curriculum/reference-library.ts`; sin equivalencias automáticas, nivel inferido por país/grado, umbrales documentales ni activación de contratos originales.
- Mapa canónico 15/385/425 intacto. Repetición `unchanged`; 32 pruebas aprobadas. Las referencias cruzadas examinadas se resuelven; exactitud, vigencia y licencias no se dan por verificadas.
- La biblioteca no limita los contenidos enseñables. Los pendientes de cobertura anteriores describen preparación/revisión del catálogo, no un programa obligatorio para cada alumno.
- Integración durante clases aún no realizada: pertenece al orquestador de profesores IA y requiere revisión, selección trazable y pruebas de calidad; no se afirma uso en vivo ni se cierra G2.
- Evidencias, comandos y límites: `docs/phase2/BIBLIOTECA_REFERENCIAS_PEDAGOGICAS.md`.

## Corrección del propietario (25-nov-2026)
- La cifra 15/385/425 fue un desvío y deja de ser un candado. El catálogo base son las 163 materias de la biblioteca (30 primaria, 36 secundaria, 77 universidad, 20 especialización).
- El catálogo queda abierto: se pueden añadir materias en cualquier momento con código único (`backend/curriculum/catalog.ts`). Las referencias anteriores a 385/334 en esta página son históricas.
- Fusión aplicada en la base de datos: 163 nuevas + 251 anteriores no repetidas activas; 134 repetidas retiradas con historial. Detalle: `docs/phase2/FUSION_CATALOGO.md`.
