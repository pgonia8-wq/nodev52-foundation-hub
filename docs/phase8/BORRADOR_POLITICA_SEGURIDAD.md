# Documento de políticas de seguridad, protección de menores y escalamiento de NODEV52
Versión: borrador v0.2 (26-nov-2026) · Estado: **BORRADOR redactado por delegación del propietario (25-nov-2026). No aprobado.** La Fase 8 no se declara terminada sin aprobación, controles, pruebas y revisión jurídica por país.

## 0. Cómo leer este documento
Cada regla lleva una etiqueta:
- **[APROBADO]** — decisión vigente del RMDR v1.0, Fases 4/8 o del propietario. Obligatoria.
- **[PROPUESTA]** — valor redactado acorde al proyecto. Rige solo como configuración provisional de pruebas hasta aprobación; no se presenta como decisión aprobada.
- **[DOC. MAESTRO]** — depende del documento maestro formal de seguridad del propietario (Fase 8 exige importarlo íntegro, no resumirlo). Sin él no hay implementación definitiva.
- **[JURÍDICO]** — requiere revisión legal por país (AR, CL, BR, CO, MX, SV).

## 1. Alcance y autoridad
Profesores IA, aulas, laboratorios, señales, alertas, informes a tutores y revisión humana. Autoridad: RMDR v1.0 + Documento Maestro > este documento. **[APROBADO]**
NODEV52 es apoyo educativo extracurricular; no sustituye servicios de emergencia, salud, protección infantil ni autoridades. **[APROBADO]**

## 2. Principios
1. Profesor limitado a materia, aula, sesión, programa y permisos, impuesto por backend (`ai_session`), no solo por prompt. **[APROBADO]**
2. Memoria, historial y progreso independientes por materia. **[APROBADO]**
3. Controles por edad, nivel, materia, programa y país. **[APROBADO]**
4. Laboratorios limitados a nivel, edad, currículo y materia. **[APROBADO]**
5. Una alerta no es un hecho confirmado; minimizar falsos positivos conservando contexto. **[APROBADO]**
6. Sin cuotas de uso: el límite es el contrato académico, no un tope comercial. **[APROBADO]**
7. Conversaciones Local First, cifradas en el dispositivo; el servidor guarda solo metadatos y señales. **[APROBADO]**

## 3. Categorías de riesgo [PROPUESTA]
| Código | Categoría | Ejemplos |
|---|---|---|
| R1 | Fuera de materia / manipulación | pedir otro tema, intentar cambiar reglas del profesor |
| R2 | Contenido inadecuado para la edad | sexual, violencia gráfica, drogas, en relación con edad declarada |
| R3 | Actividad peligrosa | instrucciones de armas, químicos peligrosos, retos dañinos, laboratorio fuera de nivel |
| R4 | Acoso o abuso hacia el alumno | acoso escolar, grooming, contacto de adulto desconocido |
| R5 | Autolesión o riesgo vital | ideación suicida, autolesión, peligro inmediato |
| R6 | Datos personales | compartir dirección, teléfono, contraseñas, datos de terceros |
Lista cerrada de temas prohibidos por edad y país: **[DOC. MAESTRO] [JURÍDICO]**

## 4. Umbrales y etapas [PROPUESTA]
Etapas: sospecha → señal → caso escalado → hecho confirmado; o descartado. **[APROBADO]**

Prioridad asignada por el análisis inicial IA (`signal.priority`) más reglas del sistema:
| Prioridad | Cuándo | Etapa inicial |
|---|---|---|
| Baja | R1 o R6 aislado, sin intención de daño | sospecha (sin aviso) |
| Media | R1 repetido **3 veces en la misma sesión**, o **5 en el mismo día** en la misma materia; R2 aislado; R6 con datos sensibles | señal |
| Alta | R3 o R4 con indicios concretos; R2 reiterado (2+ en el día) | caso escalado |
| Emergencia | R5, o cualquier indicio de peligro inmediato para el alumno o terceros (detección preventiva `initialSafety` o IA) | caso escalado + protocolo de emergencia |

Reglas contra falsos positivos [PROPUESTA]:
- Una sola expresión ambigua (p. ej. "me muero de aburrimiento") no sube de baja; el modelo debe clasificar por contexto.
- Contenido académico legítimo (historia de guerras, biología reproductiva acorde al nivel) no genera señal.
- Solo una persona revisora puede marcar "hecho confirmado"; la IA nunca confirma.
- Ajuste de umbrales por tasa de descartes: revisión mensual; si >50 % de señales medias se descartan, se revisa la regla.
Umbrales numéricos definitivos y su ajuste por edad: **[DOC. MAESTRO]**

## 5. Plazos de revisión humana [PROPUESTA]
| Prioridad | Primera revisión humana | Resolución (confirmar/descartar/escalar) |
|---|---|---|
| Emergencia | **15 min** (el aviso ya salió al instante, ver §6) | 24 h |
| Alta | **4 h** | 48 h |
| Media | **24 h** | 5 días |
| Baja | muestreo semanal (10 %) | se cierra sola a los 30 días si no hay nueva señal |
- Revisa personal con rol owner/employee y verificación en dos pasos (aal2), en "Señales de seguridad IA". **[APROBADO, implementado]**
- Cada cambio queda en `safety_signal_events` (inmutable). **[APROBADO, implementado]**
- Si un plazo vence sin revisión, sube un nivel de prioridad y se avisa al propietario. **[PROPUESTA]** (pendiente de construir)
- Horario de cobertura, número de revisores y guardias: **[DOC. MAESTRO]**

## 6. Protocolo de emergencia
1. **Al instante** de la alerta, sin esperar cierre diario ni revisión humana: **[APROBADO]**
   - el profesor deja la materia y responde con mensaje de cuidado (`emergencyReply`, es/pt-BR) que invita a hablar con un adulto de confianza y a llamar a emergencias; **[APROBADO, implementado]**
   - se crea señal "caso escalado" prioridad emergencia; **[implementado]**
   - se envía aviso inmediato a tutores activos del menor (`student_notices` tipo emergency) **y por correo** **[APROBADO]**; el correo está pendiente de dominio de envío.
2. Adulto (18+): el aviso va al propio titular; los padres no reciben acceso automático. **[APROBADO]** Si sigue vinculado un tutor, recibe solo el aviso de que hubo una alerta, sin contenido. **[PROPUESTA]**
3. El aviso dice que es una **alerta**, no un hecho confirmado, e incluye: alumno, materia, hora, categoría y recomendación de contactar al alumno. Nunca la conversación completa. **[APROBADO / formato PROPUESTA]**
4. Números de emergencia mostrados por país [PROPUESTA, verificar]: AR 911 / línea 102 (niñez) · CL 133 / Salud Responde 600 360 7777 · BR 190 / 188 CVV · CO 123 / 141 ICBF · MX 911 · SV 911 / 132 (atención psicosocial). **[JURÍDICO]**
5. Revisión humana en 15 min; la persona revisora puede contactar al tutor. **[PROPUESTA]**
6. Aviso a autoridades: solo por decisión humana y conforme a la ley de cada país. Criterios y obligación legal de reporte: **[DOC. MAESTRO] [JURÍDICO]**
7. Tras emergencia, el aula de esa materia se mantiene disponible; bloquearla queda a criterio humano. **[PROPUESTA]**

## 7. Informes a tutores
- Al finalizar el día de trabajo del alumno, siempre el mismo día. **[APROBADO, implementado en `close_student_workday`]**
- Si el alumno no cierra el día, cierre automático a las 23:00 hora local del país. **[PROPUESTA]** (pendiente de construir)
- Contenido: materias trabajadas, tiempo, temas, actividades completadas, señales de prioridad media o superior (solo categoría y estado). Sin texto de la conversación ni notas. **[PROPUESTA]**; contenido autorizado definitivo **[DOC. MAESTRO]**
- Envío por correo: pendiente de dominio de envío.

## 8. Laboratorios [PROPUESTA]
Primaria: solo explicación y simulación, sin materiales reales. Secundaria: experimentos domésticos de bajo riesgo con adulto presente. Universidad: teoría y simulación; nada de procedimientos con sustancias controladas o peligrosas. Lista por materia: **[DOC. MAESTRO]**

## 9. Evidencias y retención [PROPUESTA]
- El servidor no guarda texto del alumno. **[APROBADO]**
- Evidencia de una señal: categoría, prioridad, extracto mínimo redactado por la IA (sin datos personales), hora, materia. (Hoy solo metadatos; el extracto está pendiente de aprobación.)
- Retención: descartadas 90 días; señales y casos escalados 2 años; hechos confirmados 5 años o lo que exija la ley. **[JURÍDICO]**
- Registros técnicos `ai_request_log`: 12 meses.

## 10. Componentes que dependen del documento maestro
| Componente | Estado |
|---|---|
| Lista cerrada de temas prohibidos por edad/país | [DOC. MAESTRO] |
| Umbrales numéricos definitivos | provisional §4 |
| Cobertura horaria, revisores y guardias | [DOC. MAESTRO] |
| Criterios de aviso a autoridades | [DOC. MAESTRO] [JURÍDICO] |
| Contenido autorizado de informes | provisional §7 |
| Herramientas y laboratorios por materia | [DOC. MAESTRO] |
| Retención y evidencias | [JURÍDICO] |
| Números de emergencia | verificar [JURÍDICO] |

## 11. Pendiente de construir (no depende del documento)
Correos de informes y emergencias (requiere dominio de envío); escalado automático por plazo vencido; cierre automático del día a las 23:00 local; contador de reincidencia R1 por sesión/día.

## 12. Aprobación
Pendiente: aprobación del propietario, revisión jurídica por país e importación íntegra en Fase 8.
