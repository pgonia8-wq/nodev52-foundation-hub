# Fase 06 — Informe para cierre G6 (pendiente de aprobación)
## Entregado
- Base local cifrada versionada (AES-GCM + PBKDF2, IndexedDB); Flutter con Keychain/Keystore (fase 3).
- Cola de envío (backend/sync/outbox.ts): idempotencia, ACK con hash, reintento progresivo, checkpoints, fusión multidispositivo, integridad.
- Servidor guarda solo huellas (sync_checkpoints), nunca contenido: minimiza duplicados en nube propia.
- Dispositivos registrados y revocables (sync_devices); un dispositivo revocado no puede confirmar.
- Estado visible y botón «Finalizar sesión y sincronizar»: no se marca éxito sin ACK.
- Código de recuperación (sin puerta trasera: sin clave ni código no hay recuperación).
- Copia cifrada portable que guarda el alumno en su nube (iCloud/Drive vía compartir); restauración en otro dispositivo con clave o código; copia manipulada rechazada.
- Menores: el tutor puede guardar la copia en su nube; la copia lleva el alcance del estudiante (titularidad lógica del alumno).
## Pruebas
- Vitest 86: sin red, ACK íntegro, idempotencia, reintentos, archivo manipulado, conflicto multidispositivo, recuperación.
- SQL: registro, ACK idempotente, conflicto, revocación, acceso ajeno denegado (revertido).
- Revisión de registros: sin claves ni contenido en logs.
## Pendiente / límites
- Conexión directa a Google Drive (appDataFolder) por alumno: requiere acceso de Google del propietario.
- iCloud automático y cola equivalente en app nativa Flutter/Kotlin; compilación sin SDK aquí.
- Prueba en navegador con cuenta real y offline prolongado/interrupción en dispositivo físico.
