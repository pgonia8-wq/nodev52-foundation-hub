# Avance G4 — Profesores IA y orquestación (25-nov-2026)
## Construido
- Orquestador `ai_session` (SQL): usuario, titular/tutor, materia inscrita, publicada y del nivel, suscripción activa; personal (owner/employee) entra en "prueba_personal" mientras no hay cobros. Sesión ligada al aula; otra aula → `sesion_ajena`.
- Puerto de proveedor `backend/ai-teacher/provider.ts` + adaptador Lovable AI (`src/lib/ai-teacher/lovable-provider.server.ts`), clave solo en servidor.
- Política pura `backend/ai-teacher/policy.ts`: instrucciones por materia/edad/nivel/país, contexto mínimo (12 turnos), validación anti-manipulación de historial, reintento único solo 429/5xx.
- Rechazos del filtro del proveedor: respuesta fija de redirección + señal "fuera_de_programa", sin reintento.
- Trazabilidad `ai_request_log` (sin texto). Señales `safety_signals` (inicial = sospecha) y revisión humana `/alertas` con MFA e historial inmutable.
- Aula `/aula-ia`: conversación cifrada solo en el dispositivo por materia (Local First); falla del proveedor no borra la sesión.
## Pruebas
6 nuevas Vitest (63 total). Llamada real: respuesta en materia ok; intento de salir de la materia → rechazo + señal. SQL: titular sin suscripción → requiere_suscripcion; estudiante ajeno → acceso_denegado; materia no inscrita → no_inscrito.
## Pendiente / bloqueado
- Política maestra de seguridad (borrador en `docs/phase8/`), umbrales y escalamiento: bloqueados.
- Cobros reales: sin ellos ningún estudiante accede (solo personal en prueba).
- Límites internos de uso/costo: valores no definidos por el propietario.
- Memoria pedagógica y progreso por materia más allá del historial local; streaming en pantalla; cancelación; segundo adaptador (OpenAI); pruebas de carga; versión Flutter.
- Prueba de punta a punta con cuenta de personal en el navegador.
