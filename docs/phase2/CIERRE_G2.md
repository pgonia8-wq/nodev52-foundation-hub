# NODEV52 — Informe de salida G2

Fecha: 25 noviembre 2026. Alcance autorizado: A, C, D, E juntos; B pendiente.

## Resultado y aprobación del propietario

A, C y D implementados y probados; E documentado en este informe. **G2 aprobada y fase 02 cerrada por el propietario el 25 de noviembre de 2026**, mediante: «Fase 02 cerrada, marcar pendiente B de fase 02. Iniciamos fase 03». B permanece pendiente; el cierre no declara resueltas sus competencias. La fase 03 queda autorizada para iniciar según el documento recibido. No se ha publicado el sitio.

| Punto | Entrega |
|---|---|
| A | 459 denominaciones pt-BR portables y versionadas; 330 alias escolares para AR/CL/CO/SV/MX; búsqueda tanto por nombre original como localizado; interfaz de materias y navegación en portugués para Brasil |
| C | Seleccionar/quitar varias materias por estudiante, vista de seleccionadas y persistencia tras recarga; solo estudiante titular o tutor activo; comprobación de nivel y publicación en servidor |
| D | `/academia`, accesible desde panel: filtros, todas las versiones, revisión/aprobación/publicación/retirada, nueva versión, recuperación desde una anterior, competencias documentadas, alias nacionales, fuentes y su revisión/vinculación, historial con actor y motivo |
| E | Este informe, contratos y evidencias; pruebas automatizadas y recorridos reales con cuenta desechable |
| B | **Pendiente por decisión expresa del propietario: 296 materias sin competencias documentadas. No se han inventado ni generado competencias** |

### Estado comprobado del catálogo

- 459 materias publicadas: 30 primaria, 36 secundaria, 393 universidad (incluye especializaciones).
- 163 materias con competencias; 296 pendientes. Catálogo abierto: estos conteos son una fotografía, no límites.
- 18 fuentes conservadas: documento universitario histórico + 17 referencias de matrices. Licencias y vigencia no se declaran jurídicamente validadas por mostrar una fecha.
- Fuentes nacionales visibles solo para el país explícito del estudiante. Internacional/multipaís no se muestra como fuente nacional. Traducciones y variantes son **denominaciones editoriales**, no nombres oficiales ni equivalencias de sistemas educativos.
- La clasificación se mantiene en los tres niveles existentes; no se remapea automáticamente el año brasileño al sistema nacional.

### Selección no es suscripción

La inscripción de apoyo guarda la elección académica. No cobra, no establece plan, duración o precio y no crea derechos comerciales. Se mantiene la validación de derechos existente; seleccionar una materia no activa clases IA. Esto respeta la decisión previa de dejar suscripciones fuera de fase 02. Las aulas siguen siendo prototipos de fase 0.

### Seguridad y versionado

- Escrituras editoriales verifican rol protegido owner/employee y sesión aal2 en cada operación, no solo en pantalla.
- El nombre publicado no se sobrescribe: una revisión crea un borrador con versión siguiente y copia competencias, unidades, objetivos, referencias, prerrequisitos y aviso de alcance. Publicar la nueva versión retira la anterior en la misma operación.
- Recuperación: elegir una versión anterior y crear una nueva a partir de ella, sin borrar historial. Selecciones vinculadas al identificador estable sobreviven al reemplazo.
- Las selecciones tienen permisos de lectura por titular/tutor; escritura solo por operación validada. Sin conversaciones ni expedientes en nube.
- El diagnóstico de seguridad no encontró tablas nuevas sin protección. Señaló advertencias heredadas de funciones y avisos esperados de funciones autenticadas con privilegios; no se afirma auditoría de seguridad global concluida.

## Pruebas y evidencias

37 pruebas Vitest aprobadas en seis archivos: `phase2-completion`, `level-subjects`, `source-country`, `reference-library`, `catalog`, `academia-scope`.

Recorridos Chromium con datos reales de cuenta desechable:

1. Tutor brasileño registra menor de primaria, año 4; catálogo portugués con su año primero, búsqueda, selección, recarga, vista seleccionadas, eliminación. 360×627 sin desbordamiento.
2. Usuario sin rol: panel editorial rechazado. Personal sin MFA: cambios deshabilitados. Personal con TOTP verificado: revisión → aprobación → publicación.
3. Nueva versión v2 publicada y v1 retirada; recuperación del contenido de v1 en v3 publicada; alias persistente; historial con responsables.
4. Crear fuente, guardar revisión, recargar y leer la fecha; vincular/desvincular y leer resultado.
5. Rechazo de selección fuera del nivel, de estudiante ajeno y de atribución argentina como brasileña; ningún derecho comercial creado.
6. Materias de prueba retiradas, fuente de prueba eliminada; cero materias de prueba publicadas. Historial conservado.

Evidencias visuales versionadas en `docs/phase2/evidence/`: catálogo brasileño móvil, panel editorial escritorio/móvil y fuente revisada. No contienen tokens, claves, QR de MFA ni credenciales.

La repetición de la biblioteca documental está cubierta por sus pruebas de idempotencia existentes. No se reejecutó el importador universitario histórico deprecado, porque alteraría el catálogo corregido. Los alias escolares se cargaron con unicidad y operación sin duplicación; la selección repetida tampoco duplica filas.

## Archivos y ejecución

- Dominio portable: `backend/curriculum/{localization,editorial,enrollment,source-country}.ts` y `localization/catalog-labels-v1.json`.
- Adaptadores: `src/lib/academia/{editorial-adapter,enrollment-adapter,read-all}.ts`.
- Pantallas: `/materias`, `/academia`, enlace en `/panel`; componentes de edición de materias/fuentes/verificación; AppShell localizado.
- Cambios estructurales aplicados: migraciones 0011–0013 y tipos regenerados por herramienta.
- Contrato adicional: `contracts/v1/academia.md`.
- Ejecutar pruebas: `bunx vitest run src/test/phase2-completion.test.ts src/test/level-subjects.test.ts src/test/source-country.test.ts src/test/reference-library.test.ts src/test/catalog.test.ts src/test/academia-scope.test.ts`.

## Límites y aprobación

**B pendiente** hasta recibir/documentar las competencias restantes. No se declara cumplimiento de ese criterio original: el propietario autorizó diferirlo. Fuentes sin revisión jurídica y licencias no confirmadas siguen explícitas; no se certifica un currículo nacional exhaustivo. Traducciones son del catálogo/navegación, no contratos IA ni contenido de clases. Flutter y aislamiento de ambientes son pendientes anteriores, fuera del alcance A/C/D/E.

**Aprobación registrada:** el propietario acepta el cierre G2 manteniendo B pendiente y autoriza iniciar fase 03. Se recibió `08_FASE_3_CLIENTES.docx`; su incorporación y el estado inicial se documentan en `docs/phase3/INICIO_G3.md`. Esta aprobación no autoriza despliegue productivo.