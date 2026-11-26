# Fase 5 — Inicio (26-nov-2026)
Especificación: docs/foundation/13_FASE_5_EVALUACION.md (original en originals/).
## Hecho
- Motor de puntuación puro e independiente del profesor IA: backend/evaluation/scoring.ts (7 pruebas).
  Nota 1–10 por competencia y materia, enlazada a evidencia; solo cuenta lo demostrado, retenido o aplicado; sin nota con evidencia insuficiente; consolidación exige retención diferida; recuperación puntual; diagnóstico solo del grado anterior y el actual.
## Rúbrica v1 APROBADA
Mínimo 3 evidencias por competencia, con al menos una de retención (7 días o más) o de un problema nuevo; las respuestas con ayuda pesan la mitad; recuperación si la retención queda por debajo del 85 % (aprobado 26-nov-2026); nota de materia solo con evidencia suficiente en al menos la mitad de las competencias.
## Por construir
Tablas de instrumentos, rúbricas, evidencias e intentos; evaluaciones semanal, mensual, semestral y anual; informes en la app y en PDF para tutor o adulto; evolución en el tiempo; pruebas de calibración y consistencia.
## Avance 26-nov-2026
- Pantalla «Evaluación»: el motor genera las preguntas (el diagnóstico cubre el grado anterior y el actual) y guarda los criterios de corrección sin dar acceso al usuario.
- Dos modelos de proveedores distintos corrigen cada respuesta (openai/gpt-6-astra y google/gemini-3.8-flash); la nota usa el promedio y se guarda cuánto coinciden.
- Evidencia: demostrado; retenido si la competencia se evaluó hace 7 días o más; aplicado si el problema es nuevo. Evaluación puntuada inmutable.
- Prueba real: 4 preguntas generadas, respuestas «No sé» → nota 1, coincidencia 1.0; registro de prueba borrado.
