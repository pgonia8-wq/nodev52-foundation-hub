# Fase 2 — Recepción y preparación del documento académico

Fecha: 25 de noviembre de 2026. Petición: incorporar a Fase 2 lo que corresponda del documento entregado por el propietario.

## Qué se incorporó

El documento se conserva íntegro y se transforma en un paquete de investigación portable **separado del catálogo operativo**. No se considera aprobado por contener 28 campos. El propio documento declara cobertura parcial y pendientes.

| Requisito | Resultado de esta recepción | Falta para activación |
|---|---|---|
| Archivo internacional y nacional | Archivo recibido; núcleo internacional y seis referencias nacionales conservados en borrador | Cobertura íntegra y revisión curricular |
| Primaria/Secundaria | Contenidos, progresiones y referentes nacionales originales conservados | Fichas individuales por país/grado/materia; planes territoriales, OA/PDA/BNCC/estándares completos |
| Universidad | 51 fichas preparadas, 215 unidades, 169 resultados; mapa 15/385/425 igual al aprobado | 334 fichas, revisión, localizaciones y bibliografía |
| Especializaciones | 69 esquemas conservados con sus materias canónicas | Fichas completas, contratos y revisión; no repartir Ruta unilateralmente en cuatro etapas |
| Contratos IA | 51 borradores de 25 claves, referencias resueltas a su propia ficha | Revisión, política de puntuación, traducción pt-BR y configuración operativa |
| Fuentes | 218 referencias y metadatos originales, incluidos null y fallos de acceso | Vigencia, licencias y revisión por documento; no tratar cita como licencia o lectura completa |
| Prerrequisitos | Relaciones institucionales documentales preservadas | Red validada por carrera/ruta; no convertirlas en requisitos universales |
| Alcance formativo | Configuración y texto aprobados existentes intactos | No se reclasifican materias mediante esta recepción |

## Archivos

- `docs/foundation/09_DOCUMENTO_MAESTRO_ACADEMICO_v1.md`: fuente del propietario, sin reescritura.
- `backend/curriculum/research.ts`: análisis y validación sin dependencia de proveedor ni acceso a base de datos.
- `backend/curriculum/research/nodev52-academic-v1.json`: investigación estructurada con procedencia y estados pendientes.
- `scripts/import_academic_research.ts`: preparación offline; nunca ejecuta SQL ni modifica el catálogo de Lovable Cloud.
- `src/test/academic-research.test.ts`: integridad, estados, referencias, rechazo de alteraciones e idempotencia.
- `docs/phase2/ESTADO_FASE2.md`, `roadmap.md`, `AGENTS.md`: estado, tareas y regla de separación de investigación/aprobación.

## Flujo reproducible

```bash
bun scripts/import_academic_research.ts docs/foundation/09_DOCUMENTO_MAESTRO_ACADEMICO_v1.md --check
bun scripts/import_academic_research.ts docs/foundation/09_DOCUMENTO_MAESTRO_ACADEMICO_v1.md
bunx vitest run src/test/academic-research.test.ts src/test/academia-scope.test.ts
```

Primera preparación: `prepared`. Segunda con contenido idéntico: `unchanged`, sin duplicación. Si cambia el documento para el mismo destino, el comando se detiene y exige preservar e inspeccionar la versión. Nunca promover automáticamente ninguno de estos datos a revisión/aprobación/publicación.

## Verificación

- Archivo idéntico al adjunto mediante SHA-256 `34d4c8366096c67801e1d4ed90c204200925c18d3953fe04da7f7f7837281a14`.
- Conjunto de nombres/IDs y asignaciones comparado con el mapa aprobado y, de manera independiente, con `scripts/import_university_map.py`.
- Lectura del documento real → extracción → paquete guardado → lectura posterior y repetición del comando. Sin cuenta de prueba: el flujo es preparación de archivos y no requiere sesión.
- Fichas y contratos siguen en borrador; se rechazan cambios de nombres, orden/etapas y referencias a otras materias, además de autorizaciones de publicación añadidas en el archivo.
- Pruebas ejecutadas: `academic-research.test.ts` (14), `academia-scope.test.ts` (4) y `contracts.test.ts` (2): **20 pruebas aprobadas**. Segunda preparación: `unchanged`, con el mismo SHA-256 y los mismos conteos. Vista previa: `build OK`. No se atribuyen pruebas de importación SQL, pantalla editorial ni publicación que no se han ejecutado.

## Límite explícito

Esta recepción **no carga fichas/unidades/competencias/contratos al catálogo operativo** ni cambia los registros existentes en Lovable Cloud. Primero debe cerrarse la revisión académica y la correspondencia con el esquema operativo, manteniendo los contratos y requisitos de publicación existentes. No se crean materias escolares a partir de familias internacionales genéricas; no se infieren equivalencias, notas ni habilitaciones.