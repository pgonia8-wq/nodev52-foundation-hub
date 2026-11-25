# BORRADOR — Documento maestro de políticas de seguridad, protección de menores y escalamiento de NODEV52
Estado: BORRADOR para revisión del propietario. NO aprobado. Nada marcado [DEFINIR] puede implementarse como decisión.

## 1. Alcance y autoridad
Aplica a profesores IA, aulas, laboratorios, alertas e informes. Autoridad: RMDR v1.0 > este documento (una vez aprobado). Fase 8 exige importarlo íntegro.

## 2. Principios aprobados (RMDR / Fases 4 y 8)
Ver `docs/phase4/SEGURIDAD_DECISIONES_APROBADAS.md` (8 decisiones). Controles en arquitectura, no solo en prompt.

## 3. Limitación del profesor IA (aprobado; implementado en Fase 4)
Materia, aula, sesión, programa y permisos validados en backend (`ai_session`). [DEFINIR] lista de herramientas por materia; reglas de laboratorio por edad.

## 4. Protección de menores
Aprobado: tutores reciben informes educativos autorizados, no conversaciones; adultos sin acceso automático de padres.
[DEFINIR] contenido y frecuencia de informes; qué temas nunca se tratan por edad; diferencias por país (ver especificación legal multipaís).

## 5. Detección y clasificación de señales
Etapas aprobadas: sospecha → señal → caso escalado → hecho confirmado (más "descartado" para cerrar falsos positivos).
[DEFINIR] categorías detalladas de riesgo; umbrales; qué evidencia se conserva y por cuánto tiempo (hoy no se guarda texto del estudiante); minimización de falsos positivos.

## 6. Escalamiento
Aprobado: análisis inicial IA + revisión humana cuando corresponda.
[DEFINIR] quién revisa, plazos, cuándo se avisa a tutores, cuándo a autoridades por país, protocolo de emergencia y contactos, horario de cobertura.

## 7. Registro y auditoría
Trazabilidad técnica sin contenido (`ai_request_log`); historial inmutable de revisiones (`safety_signal_events`). [DEFINIR] retención.

## 8. Aprobación
Pendiente firma del propietario y revisión jurídica por país.
