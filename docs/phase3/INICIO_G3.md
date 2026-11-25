# NODEV52 — Inicio de fase 03 / G3

Fecha: 25 noviembre 2026. **Estado: iniciada, no terminada ni aprobada G3.**

## Autorización y fundamento

El propietario cerró fase 02 y autorizó iniciar fase 03. **B de fase 02 sigue pendiente: competencias documentadas de 296 materias**, cifra del informe G2, no límite del catálogo. No se inventará contenido para cubrirla.

Especificación recibida: `docs/foundation/11_FASE_3_CLIENTES.md`.
Original preservado: `docs/foundation/originals/08_FASE_3_CLIENTES.docx`.
SHA-256: `e7ee68dd9d1e12a9aaf85c6f911a34e4b27a00e70bc69707626954c7cabae0fc`.

Dependencias consultadas: RMDR, Documento Maestro, Handoff, ADR-003 y salida G2 aceptada. Se mantiene la autoridad de las decisiones posteriores del propietario sobre correcciones de catálogo y tutores.

## Primer incremento: programas de estudio

Preparar un contrato y cálculo portable de los ritmos **ya aprobados** (Maestro §8), sin precios ni pago:

- Intensivo: 1/2/3 horas diarias, lunes–viernes, sábado opcional.
- Intermedio: tres sesiones por semana, 1/2 horas por sesión.
- Básico: dos horas totales por semana, distribuidas en uno/dos días. No se inventa un reparto necesariamente igual entre días.
- La duración total no equivale a enseñanza continua: la planificación posterior debe incluir práctica, evaluación y pausas, adaptadas a edad/grado/materia.
- Configurar un ritmo no selecciona materias, no cobra, no activa IA ni concede derechos comerciales.

Este incremento no es todavía una pantalla ni una elección persistida; prepara su lógica compartida y sus pruebas sin anticipar decisiones comerciales.

## Matriz inicial del alcance completo

| Requisito | Estado real al inicio | Dependencia / siguiente entrega |
|---|---|---|
| Android/iOS Flutter + adaptadores nativos | Base Flutter mínima; sin carpetas nativas ni ejecución demostrada | Configuración de proyectos nativos, SDK y pruebas en dispositivos |
| Web React | Aplicación existente; selección y editorial reales, experiencias de aprendizaje aún prototipos | Sustituir por experiencias con datos reales o estados vacíos, sin IA simulada |
| Onboarding, país/nivel/grado | Implementado en web en fase 01 | Integración y pruebas equivalentes en móvil |
| Materias | Catálogo abierto y selección persistente web, probados G2 | Cliente móvil y recorrido integrado |
| Suscripción | Fuera de fase 02, ahora dentro de fase 03; condiciones comerciales no definidas | RMDR-081: documento aprobado de precios, monedas, pagos, períodos, impuestos y cancelaciones; se pidió al propietario |
| Programa | Primer incremento portable, sin activar suscripción | Conectar al flujo aprobado de suscripción cuando exista su definición |
| Biblioteca, historial, tareas y calendario | No son funcionalidades reales completas todavía | Almacenamiento local cifrado y contratos de contenido; no almacenar expediente/chats en Cloud |
| Progreso, aulas y notificaciones | Prototipos, no evidencias reales de aprendizaje | Clientes con estados vacíos y conexión futura a G4/G5; no mostrar notas sin evidencia |
| UX por cuatro grupos | Diseño general aprobado; cuatro experiencias aún no implementadas | Primaria temprana/avanzada, secundaria y universidad; no inventar fronteras nacionales de grados |
| Offline, sincronización, recuperación | Autenticación web existente; sincronización es prototipo | ADR-003, políticas de claves y G6; conectado no significa sincronizado |
| Accesibilidad | No validación integral G3 | Lectores, teclado, contraste, texto ampliado y alternativas multimodales |

## Dependencias bloqueadas y límites

1. **Comercial:** RMDR-081 sigue pendiente; no se escoge pasarela, precio, moneda, período, límite de materias ni política de reembolso por suposición. Se avanza solo en lo independiente.
2. **Plataformas:** `flutter` y `dart` no están disponibles en el entorno inspeccionado; tampoco hay proyectos nativos Android/iOS en la base actual. La generación de código no equivale a verificar instalación, rotación, reinstalación o reanudación en dispositivos. La limitación es del entorno de prueba, no una prohibición de Flutter/Kotlin en el proyecto.
3. **Local First:** ADR-003 mantiene propuestas de cifrado y recuperación de claves pendiente. No introducir expedientes sin cifrado ni sustituirlos por almacenamiento en Cloud.
4. **Dependencias funcionales:** clientes de aulas/progreso pueden construirse sin simular enseñanza, evaluación ni confirmaciones de sincronización. Motores reales pertenecen a G4/G5/G6; G3 no los da por implementados.
5. **Producción:** ninguna aprobación de fase autoriza publicar; no se publica ni se activan cobros.

## Pruebas, archivos y continuidad

- Contrato: `contracts/v1/study-program.ts`.
- Dominio sin proveedor ni efectos secundarios: `backend/clients/study-program.ts`.
- Pruebas: `src/test/study-program.test.ts`; verificar límites concretos de Maestro §8 y rechazo de elecciones fuera de ellos.
- Regresión G2: conservar las seis suites del informe anterior.
- Resultado del 25-nov-2026: `bunx vitest run src/test/study-program.test.ts src/test/phase2-completion.test.ts src/test/level-subjects.test.ts src/test/source-country.test.ts src/test/reference-library.test.ts src/test/catalog.test.ts src/test/academia-scope.test.ts` — **42 pruebas aprobadas en 7 archivos** (5 nuevas + 37 de regresión G2). Registro de compilación: `build OK`. Original y copia tienen el mismo SHA-256. No hay nuevas evidencias visuales porque no cambia pantallas; no se afirma verificación de flujos de cliente G3.

Para salida G3 se exige demostrar todos los flujos en Android, iOS y web, pruebas de conectividad/accesibilidad/reanudación y dispositivos, contratos, mapa de cambios, evidencias, riesgos, deuda técnica y aprobación formal. **No solicitar cierre G3 con esta entrega de inicio.**

Cambios de alcance: cero; se documenta un primer incremento del alcance recibido, no una reducción de sus criterios de aceptación.