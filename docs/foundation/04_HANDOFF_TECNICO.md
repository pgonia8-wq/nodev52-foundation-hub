**NODEV52 — Handoff Técnico y Operativo**

*Transferencia a agentes autónomos y equipo de construcción \| Versión
1.0*

# 1. Mandato

Construir NODEV52 de acuerdo con RMDR y Documento Maestro. Este handoff
no autoriza a reinterpretar ni cambiar decisiones aprobadas. Los agentes
deben trabajar por fase, entregar evidencia y detenerse ante
contradicciones o decisiones bloqueantes.

# 2. Stack aprobado

Móvil: Flutter Android/iOS. Android nativo: Kotlin para integraciones
específicas. iOS: integraciones nativas correspondientes. Web: React.
Backend y nube propios NODEV52. Proveedores IA: OpenAI y compatibles con
su interfaz. No sustituir por Flutter Web. No asumir Firebase/Supabase
como backend o base de chats.

# 3. Arquitectura lógica requerida

Cliente móvil/web; capa de identidad y autorización; gestión de
suscripciones; servicio de expediente educativo; servicio curricular;
orquestador de profesores IA; adaptadores de proveedores; motor
independiente de evaluación; servicio de informes; biblioteca de
contenidos; sincronización Local First/Drive; panel privado; auditoría y
seguridad. La arquitectura física, lenguajes backend, bases de datos,
colas y hosting requieren ADR antes de implementación.

# 4. Dominios y límites

Separar: identidad/cuenta; perfil educativo; consentimiento/tutor;
materias/aulas; currículo/competencias; sesión; tarea; evidencia;
evaluación/nota; informe; suscripción/entitlement; proveedor/modelo;
contenido/fuente; sincronización/versiones; laboratorio/alerta;
administración/auditoría. No mezclar expediente pedagógico con
credenciales de proveedor.

# 5. Contratos conceptuales mínimos

StudentProfile: identificador interno, país, idioma, fecha de
nacimiento/edad mínima necesaria, nivel y grado declarado, preferencias
accesibles.

GuardianRelationship: estudiante, tutor, alcance, consentimiento,
vigencia y revocación.

SubjectEnrollment: materia, plan, estado y fechas.

Classroom: materia, profesor IA, currículo, memoria y progreso.

LearningCompetency: código, descripción, nivel, prerrequisitos y
versión.

LearningSession: aula, objetivos, estado, tiempos, actividades y
checkpoint.

Evidence: competencia, instrumento, respuesta, ayudas, intentos,
dificultad, fecha, fuente y limitaciones.

Assessment: período, rúbrica, evidencias, puntuación y estado de
suficiencia.

Report: destinatario, versión, período, datos derivados y referencias a
evidencias.

Entitlement: plan, materias, programa, vigencia y estado de pago.

SyncRecord: dispositivo, versión, objeto, estado, integridad y
confirmación.

AuditEvent: actor, rol, acción, recurso, instante, motivo y resultado.

# 6. Reglas de IA

El orquestador valida identidad, suscripción, materia, aula, edad y
permisos antes de invocar un modelo. Solo entrega contexto pedagógico
mínimo. Los profesores no tienen acceso a otras aulas salvo consulta
auxiliar explícita y acotada. El proveedor es intercambiable; memoria y
expediente permanecen en NODEV52. Claves solo en backend/gestor de
secretos. Definir políticas de retención y tratamiento por proveedor
antes de producción.

# 7. Motor de evaluación

Separado del profesor IA. Recibe instrumentos, respuestas y evidencias
normalizadas. Aplica rúbricas versionadas, reglas de suficiencia y
cálculo reproducible. Genera nota 1–10 por competencia/materia y
explicación rastreable. No asigna nota si evidencia insuficiente. Debe
probar consistencia entre modelos, modalidades, ayudas, dificultad y
accesibilidad. La IA puede asistir en análisis, pero no ser autoridad
única no validada.

# 8. Local First y sincronización

La base local es fuente de disponibilidad inmediata para el estudiante.
Definir almacenamiento cifrado, esquema versionado, outbox de cambios,
idempotencia, control de conflictos y confirmación de servidor. Final de
sesión: generar checkpoint y sincronización; si falla, estado pendiente
y reintentos. Nunca mostrar sincronizado sin ACK verificable. Drive
appDataFolder y exportación cifrada; en menores, Drive del tutor. La
recuperación de claves y propiedad lógica del expediente requiere diseño
explícito sin puerta trasera.

# 9. Seguridad y privacidad

Mínimo privilegio, cifrado en tránsito y reposo, secretos gestionados,
auditoría, aislamiento de aulas, protección de menores, controles de
acceso por relación tutor-estudiante, minimización, retención y borrado.
No exponer conversaciones privadas a tutores. No afirmar que una
sospecha de seguridad sea hecho verificado. Completar matriz legal por
país antes de lanzamiento.

# 10. Panel privado

React Web independiente. Acceso propietario y empleados designados.
Módulos según RMDR-077. RBAC, MFA, sesiones seguras, auditoría,
aprobación de acciones sensibles y revocación inmediata. No crear
onboarding público de empleados. No permitir autoasignación de
privilegios.

# 11. Diseño UX/UI

No producir una interfaz tipo plantilla administrativa genérica ni
WordPress. Crear sistema visual propio, consistente, contemporáneo,
educativo y de alta calidad. Diseñar primero tokens, tipografía, grilla,
navegación, estados, componentes, accesibilidad y prototipos de flujos
críticos. Las pantallas deben responder a roles y etapas; evitar
saturación, paneles de métricas sin propósito y decoración infantil para
adolescentes/adultos. Validar con prototipos antes de codificar.

# 12. Reglas de Lovable y agentes

Cada agente recibe solo su fase y documentos dependientes. Debe
inspeccionar repositorio antes de editar, respetar convenciones, no
reescribir módulos ajenos, crear pruebas, documentar archivos tocados y
no subir secretos. No desplegar, comprar servicios, cambiar dominios,
enviar correos ni publicar sin autorización. No hacer push a
repositorios remotos sin permiso explícito.

# 13. Puertas de integración

G0: arquitectura y sistema visual aprobados.

G1: identidad/roles/consentimiento y contratos base.

G2: catálogo/inscripciones/entitlements.

G3: clientes y navegación funcional.

G4: aulas/profesores/orquestador.

G5: evaluación/informes.

G6: persistencia/sincronización/recuperación.

G7: panel.

G8: seguridad y validación.

G9: pruebas E2E, rendimiento y lanzamiento. Cada puerta exige pruebas,
evidencias, revisión y aprobación del propietario.

# 14. Entregables por agente

Plan de trabajo; mapa de archivos; implementación; pruebas unitarias e
integración; capturas o video de flujos; logs de pruebas; lista de
decisiones; riesgos; limitaciones; deuda técnica; instrucciones de
ejecución; confirmación de no haber alterado alcance. Declarar bloqueos,
no ocultarlos.

# 15. Condiciones de rechazo

Rechazar fase si faltan pruebas, hay secretos expuestos, se rompe
aislamiento, no se respeta Local First, se inventan
contenidos/currículos, se asignan notas sin evidencia, se exponen
conversaciones a tutores, se presenta NODEV52 como institución
acreditadora, se altera el stack aprobado o se declara sincronización
sin confirmación.
