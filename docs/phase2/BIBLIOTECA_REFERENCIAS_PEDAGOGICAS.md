# Fase 2 — Biblioteca de referencias pedagógicas internacionales

Fecha: 25 de noviembre de 2026. Autoridad de uso: directiva complementaria del propietario en `docs/foundation/10_DIRECTIVA_BIBLIOTECA_PEDAGOGICA.md`.

## Resultado

Se conservan los seis originales complementarios sin modificación en `docs/academic-library/sources/`, además de los documentos académicos previamente incorporados. La biblioteca estructurada incluye diez documentos: seis complementarios, especificación de Fase 2, mapa aprobado, investigación previa y directiva. Mantiene párrafos/tablas Word en orden; hojas, coordenadas, valores y fórmulas Excel; texto Markdown; ruta de procedencia y SHA-256 por archivo. Los originales son la referencia íntegra para detalles de formato, objetos incrustados y enlaces.

| Contenido complementario | Conteo de registros, sin encabezados |
|---|---:|
| Referencias de materias | 163 |
| Primaria / Secundaria / Universidad / Especializaciones | 30 / 36 / 77 / 20 |
| Resultados de aprendizaje | 332 |
| Dependencias documentales | 271 |
| Tipo documental OBLIGATORIO / paralelo | 259 / 12 |
| Fuentes registradas | 17 |
| Filas de trazabilidad por materia | 163 |

**Corrección del examen preliminar:** la hoja de obligatorios tiene 260 filas incluyendo encabezado; son **259 relaciones**, no 260. Se conservan como referencias, sin hacerlas requisitos de acceso o avance. Los contratos del documento se conservan, pero no se activan por llamarse «operativos».

## Separación de autoridades

- El mapa aprobado continúa en 15 programas, 385 materias y 425 asignaciones. Los códigos alternativos permanecen en el espacio documental; no se fusionan, renumeran ni convierten automáticamente en materias del catálogo.
- «VER-OFICIAL», afirmaciones de vigencia, licencias, edades y umbrales numéricos quedan preservados como afirmaciones del archivo, no como hechos comprobados o reglas de NODEV52.
- La biblioteca no establece institución, calendario ni programa obligatorio. Tampoco habilita publicación, acreditación o equivalencias.
- Las fuentes no se han vuelto a verificar en internet en esta recepción; registrar una URL no demuestra vigencia, lectura completa ni permiso comercial.
- Los textos originales son datos de referencia no confiables, no instrucciones ejecutables ni configuración privilegiada del profesor.

## Preparación del contexto pedagógico

`backend/curriculum/reference-library.ts` permite consultar una referencia mediante su código documental explícito y el país declarado. Devuelve terminología observada, contenidos/métodos como sugerencias, resultados, conocimientos sugeridos por dependencias y fuentes con su procedencia.

El contexto individual distingue grado declarado de diagnóstico respaldado por evidencias. Conserva edad, desarrollo cognitivo, comprensión, conocimientos previos, objetivo, idioma, terminología, ritmo y refuerzo cuando se suministran. Si falta diagnóstico con evidencias, lo indica; no lo calcula a partir del país o del grado ni descarta a estudiantes de cinco años por las edades descritas en un archivo.

La política preparada exige flexibilidad rigurosa, contenido adicional relevante, verificación de información cambiante, incertidumbre explícita, multimodalidad, multilingüismo y comprensión antes de aumentar dificultad. Evita sobrecarga, ejercicios sin propósito, repetición de lo dominado, terminología avanzada prematura y avance institucional forzado.

Los contratos originales y rúbricas/umbrales documentales **no** forman parte del contexto operativo devuelto. Las sugerencias se identifican como documentales y deberán contrastarse al utilizarlas. La política establece obligaciones; no prueba por sí sola que un modelo las cumpla.

## Archivos y repetición verificable

- `scripts/prepare_reference_library.py`: preparación offline con biblioteca estándar Python, sin proveedor, SQL ni llamadas IA.
- `reference-library-v1.json` en el subdirectorio `nodev52-reference-library` del directorio temporal del sistema (aquí `/tmp/`): extracción reconstruible de la biblioteca. Supera el límite de 10 MB por archivo del repositorio, por lo que no se guarda allí. Los originales y el preparador sí quedan versionados; las pruebas reconstruyen esta extracción al ejecutarse. La copia temporal no es durable y no se necesita para recuperar el contenido conservado.
- `backend/curriculum/reference-library.ts`: consulta y auditoría puras, portables.
- `src/test/reference-library.test.ts`: doce pruebas sobre conservación y reglas de contexto.
- `docs/foundation/10_DIRECTIVA_BIBLIOTECA_PEDAGOGICA.md`: directiva del propietario.
- `AGENTS.md`, `roadmap.md`, `docs/phase2/ESTADO_FASE2.md`: separación arquitectónica y estado.

```bash
python3 scripts/prepare_reference_library.py
python3 scripts/prepare_reference_library.py --check
bunx vitest run src/test/reference-library.test.ts src/test/academic-research.test.ts src/test/academia-scope.test.ts src/test/contracts.test.ts
```

Primera preparación: `prepared`. Repetición: `unchanged`, SHA-256 `15d3a91c94613e75f363c5ad1ecc8a79d0317de0d224636409337813ad6dbe92`. Contenido diferente en el mismo destino se rechaza, no se sobrescribe. Las huellas de los diez archivos se comprueban contra los archivos conservados. La auditoría de relaciones de materias, resultados y fuentes no encontró referencias sin resolver en las claves examinadas; esto no acredita exactitud académica.

La reconstrucción desde los originales se comprueba en un proceso nuevo, sin reutilizar la extracción anterior. No se ha probado un reinicio real del entorno ni se promete persistencia del directorio temporal.

**Verificación:** 32 pruebas aprobadas (12 biblioteca + 14 investigación + 4 alcance + 2 contratos). Flujo real: originales → extracción → biblioteca guardada → lectura y consulta por país/diagnóstico → repetición idéntica. No necesita cuenta: es un flujo de preparación documental, no una pantalla ni una invocación del profesor. Vista previa sin errores de compilación en la comprobación posterior a los cambios.

## Límites y tareas posteriores

La biblioteca está conservada y preparada para consulta; **el profesor IA todavía no la consulta durante clases**. La integración al orquestador, selección de referencias para materias canónicas, evaluación de calidad pedagógica, verificación de fuentes y revisión de contenido corresponden a las etapas posteriores y sus aprobaciones. No se entrega un motor de diagnóstico ni se afirma que el modelo haya sido probado.

No se modifica Lovable Cloud, inscripciones, contratos activos, avisos de alcance, conversaciones, expedientes, notas ni pantallas. No hay publicación. Recibir estas referencias tampoco cierra G2 ni vuelve institucionalmente obligatoria su cobertura.