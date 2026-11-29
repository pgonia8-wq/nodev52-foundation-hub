# Entrega integrada — 29-nov-2026
- [ ] Aplicar correcciones 0031–0035 juntas: bloqueado por contradicción en informes al cumplir 18; no desplegar estado intermedio.
- [ ] Configurar firma de evaluaciones sin exponer claves.
- [ ] Completar secuencias visuales de Lengua/Matemáticas de 1.º y 2.º, recursos multimedia y persistencia web/Flutter.
- [ ] Corregir import de voz Flutter y verificar pruebas.
- [ ] Verificar recorridos reales, compilar APK y documentar bloqueos externos sin cerrar G9.

# Aula visual infantil — solicitud 27-nov-2026
- [ ] Secuencia anual orientativa de Lengua y Matemáticas para primero y segundo; avance adaptado, no automático por calendario.
- [ ] Primera unidad interactiva en aula web y Flutter, con colores, ilustraciones y voz existente.
- [ ] Contexto de actividad conectado al profesor, persistencia cifrada y pruebas.
- [ ] Videos con selección/licencia verificada y pocas experiencias 3D — siguiente entrega, no incluidos en esta primera unidad.

# Solicitud 26-nov-2026 — superusuario, compra guiada y pagos
- [x] Acceso total de pruebas para pgonia8@gmail.com (cualquier materia/nivel, sin pago).
- [x] Primaria/secundaria: solo materias del año exacto (web, servidor).
- [ ] App Android: mismo filtro por año y acceso total.
- [x] Recorrido programa → materias → precio → pago tras el registro; inicio real.
- [x] Materias incluidas = 1 por hora de sesión (2 h diarias = 2 materias); extras pagan precio adicional configurable en el panel.
- [x] Panel: medios de pago Stripe / Mercado Pago por clave, cambiables sin código.
- [ ] Prueba de cobro real — bloqueado: el propietario debe cargar una clave de prueba en el panel.
- [ ] Recorrido de compra en la app Android.

# Roadmap — Fase 0 (Fundamentos)
## Integraciones de agentes — solicitud 26-nov-2026
- [x] MCP protegido con OAuth, consentimiento y lecturas limitadas a la cuenta del usuario; catálogo extraído con dos herramientas.
- [x] Herramientas de navegador para consultar métricas visibles y navegar por áreas autorizadas del panel; sin acciones administrativas.
- [x] 99 pruebas aprobadas; metadata 200, llamadas sin autorización y sesiones normales rechazadas (401); consentimiento sin sesión conserva retorno y solicitudes inválidas muestran error.
- [ ] Consentimiento positivo, aprobación/rechazo, errores de decisión y consultas con token OAuth — bloqueado en localhost: el proveedor exige el origen canónico autorizado; verificar en el sitio publicado sin alterar esa protección.
- [ ] Registro de herramientas de navegador en sesión administrativa MFA — pendiente: Chromium de prueba no tiene WebMCP y el entorno no permite la sesión MFA positiva; conserva limitación G7.
- [ ] Publicación — requiere autorización del propietario; no se publicó la app.
## Ajustes solicitados 25-nov-2026
- [x] Fuentes por país sin sustituciones extranjeras; conservar todas las referencias documentadas.
- [x] Búsqueda visible de materias por nombre, respetando nivel y año.
- [x] Permitir corregir el tipo de cuenta antes de registrar un estudiante; recorrido y protecciones probados con cuentas desechables (29 pruebas).
- [x] Revisado el documento de Fase 02: no incluye suscripciones; no se añaden (decisión del propietario).

- [x] 1. Inspección del estado real
- [x] 2. ADRs (backend aprobado; resto propuestos)
- [x] 3. Estructura de repositorio (carpetas por plataforma)
- [x] 4. Sistema visual v0.2 (pendiente aprobación)
- [x] 5. Prototipos: inicio, materias, aula, clase, evaluación, informe, sincronización, panel
- [x] 6. Contratos API/eventos v1 iniciales
- [ ] 7. Ambientes dev/staging/prod aislados — bloqueado: Lovable Cloud ofrece un solo entorno; requiere decisión del propietario
- [ ] Compilación base Flutter — bloqueado: verificar en el flujo Flutter del propietario (SDK no disponible en este entorno)
- [ ] Aprobación formal del propietario (puerta G0)

# Roadmap — Fase 1 (Identidad)
- [x] Esquema de identidad, tutores, consentimientos, derechos, auditoría
- [x] Incorporar Anexo de tutores v1.0 y matriz de requisitos
- [x] Registro adulto / tutor + menor, cuenta, recuperación, MFA
- [ ] Probar flujo completo con cuenta de prueba
- [ ] Correos transaccionales — bloqueado: dominio de correo
- [ ] Pagos sandbox — bloqueado: RMDR-081
- [ ] Puntos §8 del anexo — bloqueados: decisión del propietario

# Roadmap — Fase 2 (documento académico recibido)
- [x] A. Catálogo pt-BR y variantes nacionales, sin atribuir fuentes extranjeras.
- [x] C. Selección persistente de materias, sin pagos ni concesión de derechos comerciales.
- [x] D. Pantalla editorial protegida con revisión, publicación, versiones e historial.
- [x] E. Evidencias, pruebas y reporte G2 para aprobación del propietario.
- [ ] B. Competencias de las 296 materias restantes — diferidas expresamente por el propietario.
- [x] Aprobación formal G2 — propietario cierra fase 02 el 25-nov-2026 manteniendo B pendiente y autoriza iniciar fase 03.
- [x] Conservar los seis archivos complementarios como biblioteca estructurada, sin reemplazar el mapa aprobado.
- [x] Incorporar la directiva pedagógica y probar contexto nacional sin nivel automático ni requisitos institucionales impuestos.
- [x] Verificar conservación, referencias cruzadas e idempotencia; documentar límites de la biblioteca y conexión futura al profesor IA (32 pruebas aprobadas).
- [x] Conservar el documento del propietario y comprobarlo contra el mapa aprobado.
- [x] Preparar fichas, contratos y referencias nacionales como borradores portables, sin publicación ni alteración del catálogo vigente.
- [x] Probar integridad, referencias, estados y repetición de la preparación; actualizar la matriz de Fase 2 (20 pruebas aprobadas).
- [x] Catálogo abierto activado por el propietario; las cifras históricas 385/334 no son requisitos.

# Roadmap — Inicio de fase 3 (Clientes)
- [x] Registrar aprobación G2 con B pendiente; recibir y conservar la especificación de fase 03.
- [x] Contratos portables y pruebas de los programas de estudio ya aprobados — 5 pruebas nuevas y 37 de regresión G2 aprobadas; sin activar cobros ni IA.
- [x] Condiciones comerciales oficiales recibidas 25-nov-2026; incorporar documento definitivo.
- [x] Gestión de tarifas por país: edición, publicación, vigencia, disponibilidad e historial auditado.
- [x] Programa guardado por estudiante/materia y resumen de contratación sin conceder derechos de pago.
- [x] Experiencia web real: biblioteca, progreso sin notas ficticias, aulas, historial, tareas, calendario y notificaciones locales.
- [x] Experiencias por etapa, estado sin conexión y sesión recuperable; auditoría con lectores reales pendiente.
- [x] Cliente Flutter (código) conectado a identidad y catálogo, planificación y expediente local; configuración Android/iOS.
- [ ] Cobros de prueba — autorizados, pero el formulario de alta se canceló; reintentar cuando el propietario lo complete; cobros reales requieren verificación.
- [x] Pruebas web, evidencias y reporte G3 (57 pruebas; ver docs/phase3/CIERRE_G3.md).
- [ ] Verificación Android/iOS — bloqueado: SDK, configuraciones nativas y dispositivos; no declarar los tres clientes verificados.
- [x] Aprobación G3 — propietario cierra fase 03 el 25-nov-2026 con pendientes marcados.
- [ ] PENDIENTE G3: verificación con personal de la pantalla de tarifas y rechazo a no personal.
- [ ] PENDIENTE G3: Kotlin nativo Android, rotación y reinstalación en dispositivos.
- [ ] PENDIENTE G3: auditoría con lectores de pantalla reales; subtítulos dependen de aulas.

# Roadmap — Fase 4 (Profesores IA y orquestación)
- [ ] Solicitud 25-nov-2026: completar G4, sin cuotas comerciales; política maestra redactada; informes al cierre del día y alerta inmediata; verificar aula real, memoria, cancelación, aislamiento y carga.
- [x] Conservar especificación (docs/foundation/12_FASE_4_IA.md) y abrir G4.
- [ ] Orquestador backend: valida usuario, suscripción, materia, aula, sesión, edad y permisos.
- [ ] Interfaz común de proveedores + adaptador OpenAI; claves solo en backend.
- [ ] Memoria pedagógica, objetivos, historial y progreso persistidos en NODEV52.
- [ ] Profesores aislados por materia/aula; contexto mínimo relevante.
- [ ] Streaming, cancelación, timeouts, reintentos, fallback y trazabilidad.
- [ ] Límites internos de uso/costo sin cobrar IA adicional.
- [ ] Filtros de seguridad y escalamiento — requiere políticas aprobadas.
- [ ] Pruebas G4 (aislamiento, adversariales, sustitución, timeout, secretos, memoria, carga) y aprobación.

## Fase 4 — Profesores IA
- [x] Orquestador, puerto/adaptador Lovable AI, aula cifrada local, señales y revisión humana
- [ ] Política maestra de seguridad (borrador listo, espera aprobación)
- [ ] Límites de uso/costo (valores pendientes del propietario)
- [ ] Memoria pedagógica/progreso, streaming, cancelación, adaptador OpenAI, carga, Flutter
- [ ] Aprobación G4

# PENDIENTES CONSOLIDADOS al abrir fase 05 (26-nov-2026)
Fase 4 cerrada por el propietario el 26-nov-2026 con estos pendientes:
## Fase 0
- [ ] Ambientes dev/staging/prod aislados (Lovable Cloud ofrece un solo entorno).
- [ ] Compilación base Flutter verificada.
## Fase 1
- [ ] Correos de cuenta y avisos — requiere dominio de correo propio.
- [ ] Puntos §8 del anexo de tutores — decisión del propietario.
## Fase 2
- [ ] B. Competencias de 296 materias universitarias.
## Fase 3
- [ ] Cobros de prueba con Paddle (formulario de alta pendiente).
- [ ] Verificar pantalla de tarifas con personal y rechazo a no personal.
- [ ] Kotlin nativo, compilación Android/iOS, rotación y reinstalación.
- [ ] Auditoría con lectores de pantalla reales.
## Fase 4
- [ ] Envío de alertas e informes a soporte@tramanetwork.lat y a tutores — requiere dominio de correo.
- [ ] Revisión jurídica por país (números de emergencia, retención, aviso a autoridades).
- [ ] Aprobar v1.1 de seguridad (horario, revisores, temas prohibidos, autoridades).
- [ ] Construir: escalado por plazo vencido, cierre automático del día 23:00, contador de reincidencia, rol responsable de seguridad.
- [ ] Aula completa y pantalla de señales probadas en navegador con cuenta de personal; pruebas de carga.
- [ ] Adaptador alternativo OpenAI; aula en la app móvil.
- [ ] Sin cobros activos, solo personal puede usar el aula.

# Roadmap — Fase 5
- [ ] Recibir el documento de fase 05 del propietario.
- [x] Documento de fase 05 recibido y conservado.
- [x] Motor de puntuación independiente (7 pruebas).
- [x] Rúbrica v1 aprobada 26-nov-2026 con repaso si retiene < 85 %.
- [x] Tablas de evaluaciones y evidencias; informe en app con PDF y evolución.
- [x] Preguntas generadas por el motor, corrección doble con dos modelos (acuerdo registrado), puntuación en servidor, pantalla Evaluación; prueba real punta a punta.
- [ ] Pruebas G5 restantes: retención diferida real (7+ días), modalidad accesible (voz), PDF con diseño propio, recorrido en navegador con cuenta de tutor; aprobación G5.

# Cierre G5 — aprobada por el propietario (26-nov-2026)
Pendientes de fase 05:
- [ ] Probar en navegador micrófono y lectura en voz alta.
- [ ] Probar evaluación completa con pista IA y casilla de adulto (tutor).
- [ ] Confirmar fechas de inicio del año escolar por país (AR/CL 1-mar, BR/CO 1-feb, MX 1-sep, SV 15-ene).
- [ ] Retención diferida real (7+ días) y PDF con diseño propio.

# Roadmap — Fase 6
- [ ] Recibir el documento de fase 06 del propietario.
- [x] Documento de fase 06 recibido y conservado (docs/foundation/14_FASE_6_DATOS_SYNC.md).
- [x] Núcleo de sincronización: cola, idempotencia, ACK íntegro, reintentos, checkpoints, conflictos, integridad (backend/sync).
- [x] Integrar cola en estudio/aula con estado visible y checkpoint al cerrar sesión.
- [ ] Google Drive appDataFolder + exportación cifrada (bloqueado: credenciales de Google del propietario).
- [x] Drive del tutor para menores; recuperación de claves, migración, revocación.
- [ ] Pruebas G6 completas y aprobación.
- [x] Copia cifrada portable del alumno (guardar/restaurar; iCloud o Drive vía menú compartir).
- [ ] Conexión directa al Google Drive de cada alumno (bloqueado: el propietario rechazó configurar el acceso de Google por ahora).
- [ ] iCloud automático desde la app nativa iPhone/Mac.
- [ ] Cola de sincronización en app nativa Flutter/Kotlin.
- [ ] Prueba en navegador/dispositivo con cuenta real (offline prolongado, interrupción).

## App Android (fases 0–6) — 26-nov-2026
- [x] App Flutter Android completa: registro/onboarding, cuenta y tutores, materias por nivel, estudio (programas, precios, tareas cifradas, sincronización, dispositivos, recuperación, copias), aula IA con voz, evaluaciones obligatorias, avisos, informes y panel del equipo (MFA). APK release compilada.
- [ ] Probar la APK en un teléfono real con cuentas reales.
- [ ] Firma de publicación propia para Google Play (la APK actual usa firma de depuración).
- [ ] Compilar iOS (requiere Mac).

# Cierre G6 y apertura G7 — 26-nov-2026
- [x] Formalizar la aceptación G6 solicitada por el propietario, conservando pendientes y sin declarar nuevas pruebas ejecutadas.
- [x] Recibir, analizar y preservar el documento original de fase 07 y su transcripción.
- [x] Registrar alcance, dependencias y matriz inicial de aceptación en docs/phase7/INICIO_G7.md.
- [x] G7: cotejar código y dependencias contra cada requisito; matriz en docs/phase7/IMPLEMENTACION_G7.md.
- [ ] Solicitud vigente: construir fase 07 completa y verificar consola privada, permisos, datos reales y acciones auditadas; no cerrar G7 sin aprobación.
- [x] Designar como propietario la cuenta pgonia8@gmail.com autorizada expresamente por el usuario; designación auditada, MFA obligatorio.
- [x] G7 código: acceso separado, MFA obligatorio, propietario, empleados configurables y permisos por área en servidor.
- [x] G7 código: centro de control y consulta real de cuentas, tutores, aceptaciones y contratos; edición de tutela/pagos limitada a reglas/adaptadores existentes.
- [x] G7 código: gestión académica y versiones integradas; modelos, pausa, prueba de conexión y delegación explícita sin exponer claves.
- [x] G7 código: evaluaciones, evidencias numéricas, informes y solicitudes/decisiones de revisión, sin conversaciones ni cambios de nota.
- [x] G7 código: seguridad, revisión humana, dispositivos, hashes, revocación y configuración del servicio IA.
- [x] G7 código: auditoría inmutable, solicitudes aprobadas y exportación minimizada de una sola entrega.
- [ ] G7: modificar notas — bloqueado: protocolo de recalificación no definido en Documento Maestro; conservar resultados originales.
- [ ] G7: gestión de cobros/correo/nuevos proveedores/infraestructura externa — bloqueado por integraciones y configuración pendientes de fases anteriores.
- [ ] G7: pruebas RBAC, escalamiento, MFA, revocación, auditoría, exportación, API directa, aislamiento y sesión expirada; evidencias y aprobación del propietario.
- [x] G7 pruebas ejecutadas: 93 de regresión/contratos + 5 contra servidor; entrada sin registro, rechazo de cuenta común, propietario sin MFA, API directa y cinco pantallas privadas probados en navegador.
- [ ] G7 prueba positiva MFA — bloqueado: la sesión desechable del entorno no admite alta TOTP; requiere sesión normal del propietario/empleado. No se rebajó MFA ni se falsificó autenticación.
