# Fase 07 — Implementación y cotejo

26-nov-2026. Estado: **CONSTRUIDA CON BLOQUEOS DE VALIDACIÓN Y DEPENDENCIAS; G7 ABIERTA**. No es un cierre ni autorización de publicación.

## Acceso

- `/panel`: entrada administrativa independiente, sin registro público; correo/contraseña existentes y MFA TOTP.
- `/administracion`: consola bajo el acceso autenticado, con comprobación adicional de designación, MFA y revocación en el servidor.
- Propietario designado por el usuario y registrado en auditoría. No se asigna propietario al visitante ni se autoriza por nombres o correo editable.
- Empleados: el propietario configura permisos por área, incluida delegación explícita de modelos; solo el propietario administra el equipo.
- Revocación: `admin_access.enabled=false` niega el siguiente acceso de servidor aunque el token anterior continúe vigente. El cliente revalida cada 15 segundos y al recuperar foco; no se presenta como invalidación universal de todas las sesiones del proveedor de identidad.

## Matriz de cobertura

| Requisito del documento | Construcción | Verificación / límite |
| --- | --- | --- |
| Entrada separada, sin registro público, MFA | Implementada | Entrada y rechazo de cuenta común probados en navegador; MFA positivo pendiente de sesión normal |
| Propietario y empleados configurables | Implementada; SQL exige permisos actuales y aal2 | 7 pruebas portables; escalamiento rechazado contra servidor; designación/revocación positiva con MFA pendiente |
| Centro de control | Métricas reales de cuentas, estudiantes, materias, contratos, señales, errores y solicitudes | No datos ficticios; lectura positiva con MFA pendiente |
| Cuentas y tutores | Consulta paginada de cuentas, estudiantes, vínculos y aceptaciones legales | No altera tutela por atajo ni sustituye consentimiento; cambios de titularidad requieren reglas del Documento Maestro |
| Suscripciones | Consulta de contratos e integración de tarifas versionadas | Precios aceptados inmutables; cobros/cancelaciones dependen de adaptador de pago pendiente desde fase 03 |
| Academia | Enlaces a editor real de materias, fuentes, alias, versiones y alcance; paquetes curriculares | Permisos académicos reforzados en SQL y lectura; creación/edición usa el editor existente |
| IA | Modelo docente configurable, pausa, reanudación y prueba de conexión; propietario o empleado delegado | Solo adaptador Lovable existente; credencial nunca vuelve al navegador; nuevos proveedores/claves requieren servicio y configuración disponibles |
| Evaluaciones e informes | Consulta de evaluaciones, evidencias numéricas y cierres diarios | No expone conversaciones, respuestas completas ni claves de corrección |
| Correcciones auditadas | Solicitud, decisión y nota de revisión anexas sin modificar resultado original | **Bloqueado el cambio de nota:** falta protocolo autorizado de corrección/recalificación; aprobación de solicitud no equivale a recalificar |
| Seguridad | Señales, etapas, justificación de revisión humana y guardia aprobada | Correo y dependencias jurídicas siguen pendientes de fase 04/08; no avisos automáticos a autoridades |
| Infraestructura/sync | Consulta paginada de dispositivos y hashes; revocación administrativa auditada | No lee expedientes locales ni administra infraestructura del proveedor; ambientes aislados siguen pendientes |
| Auditoría/aprobaciones/exportación | Auditoría inmutable; aprobación del propietario; exportación única de máximo 1000 eventos minimizados | Lectura privada y exportación no autorizadas rechazadas; recorrido positivo pendiente de MFA normal |

## Archivos y contratos

- `backend/admin/permissions.ts`: contrato portable de capacidades.
- `contracts/v1/admin.ts`: identidad, secciones y respuesta serializable sin datos arbitrarios.
- `src/lib/admin/admin.functions.ts`: validación de entradas, funciones autenticadas, lectura, mutaciones y comprobación de IA.
- `src/lib/admin/access.ts`: autorización de las pantallas editoriales, tarifas, alcance y señales; no sustituye los controles de cada operación en el servidor.
- `src/components/admin/AdminLogin.tsx`, `AdminWorkspace.tsx`: entrada y consola administrativa.
- `src/routes/panel.tsx`, `_authenticated/administracion.tsx`: superficies separadas; metadatos propios y noindex.
- `drizzle/migrations/0022_phase7_private_admin.sql`, `0023_phase7_scope_read_rules.sql`: permisos por área, consultas minimizadas, auditoría, solicitudes, configuración y protección de avisos. Cambios aplicados mediante la herramienta de Cloud; tipos regenerados.
- Integraciones modificadas: academia/editorial, tarifas, alertas, aula IA y elegibilidad de evaluación. El aula lee el modelo configurado y conserva alerta preventiva de emergencia incluso con servicio docente pausado.
- `AGENTS.md`: decisiones estructurales; `roadmap.md`: cobertura y bloqueos conservados.

## Pruebas y evidencia

- `bunx vitest run`: 93 pruebas aprobadas; 7 opt-in omitidas en ese comando (5 administrativas ejecutadas aparte y 2 previas de registro sin ejecutar).
- `src/test/admin-permissions.test.ts`: propietario, empleado delegado/no delegado, tutor/estudiante, MFA, revocación, elevación y permisos desconocidos.
- `src/test/admin-live.test.ts`: **5 pruebas aprobadas contra servidor real**, cubriendo las 17 secciones, escalamiento, exportación, modelos y revocación ajena. Se ejecutaron con `NODEV52_TEST_SESSION_FILE` apuntando a una sesión desechable. Nunca imprime tokens ni cambia roles. Total de pruebas distintas aprobadas en este trabajo: **98**.
- Playwright a 434×747: entrada real, sin alta pública, cuenta de prueba autenticada rechazada, API directa denegada (`42501`) y `/administracion` redirigida a `/panel`. Capturas de entrada/rechazo conservadas en `docs/phase7/evidence/`.
- Playwright con rol propietario temporal pero sin MFA: formulario TOTP mostrado y lectura privada denegada; las cinco pantallas `/administracion`, `/academia`, `/tarifas`, `/alertas` y `/alcance-materias` redirigen a `/panel`. Sin desbordamiento de página a 434×747; captura `mfa-obligatorio-434x747.png`.
- La cuenta desechable tuvo temporalmente rol de propietario solo para intentar MFA; el rol se retiró después. No se tocaron factores ni contraseña del propietario.
- **No se logró el recorrido positivo:** la sesión emitida por el entorno para la cuenta desechable no tiene referencia de sesión normal; MFA respondió que requiere sesión válida y usuario registrado, tanto en navegador como contra servidor normal. El intento de preparar contraseña temporal tampoco funcionó. No se falsificó aal2 ni se rebajó MFA para completar pruebas.
- La conexión SQL de pruebas no permite asumir el rol authenticated ni ejecutar los RPC privados; no se ampliaron permisos del entorno para evadirlo.
- Compilación automática: `build OK` tras los cambios. Escaneo de Cloud posterior a la corrección de alcance: 0 errores, 4 avisos informativos sobre contenido académico compartido intencionalmente.

## Cómo verificar el recorrido pendiente

1. Entrar en `/panel` con la cuenta propietaria designada.
2. Activar TOTP si no existe y verificar los seis dígitos para obtener una sesión normal aal2.
3. Abrir centro de control y todas las áreas; comprobar datos y paginación.
4. Designar una cuenta de empleado solo para academia; confirmar rechazo de usuarios, modelos y API directa.
5. Revocar empleado y dispositivo de prueba; verificar denegación con el token anterior.
6. Solicitar exportación, aprobarla y descargarla una vez; verificar campos minimizados y rechazo de segunda descarga.
7. Probar conexión de IA; cambiar solo una configuración de prueba autorizada y restaurarla.
8. Ejecutar pruebas de sesión expirada, aislamiento, auditoría inmutable y revisar los resultados con el propietario.

## Pendientes que impiden declarar G7 terminada

- Recorrido positivo real con MFA: acceso propietario/empleado, configuración, revocación, exportación y prueba de proveedor.
- Protocolo de modificación de notas y gestión sensible de cuentas/tutela: dependencia del Documento Maestro; no improvisar.
- Pago y correo operativos, nuevos proveedores y acceso a infraestructura administrada: servicios externos/configuración aún pendientes.
- Aprobación formal G7 del propietario después de la demostración de criterios.

La consola administrativa es React separada, como exige el documento de fase 07; no sustituye ni envuelve la app Flutter/Kotlin y no modifica su carácter nativo. No se ha publicado. Cambios de alcance no autorizados: **cero**; se detuvieron los componentes sin dependencia disponible.