# 006 — Tutores, mayoría de edad y panel (VM)

**Backend (SQL local):** `drizzle/migrations/0032_guardian_majority.sql` sustituye `is_active_guardian`: exige relación vigente, no revocada y perfil menor con fecha válida anterior o igual al día actual y edad inferior al umbral. Se aplica al consultar, sin esperar `sync_majority`. Los avisos diarios y de emergencia usan la misma función y conservan el requisito de alcance `reports`. No se borran relaciones, notas ni avisos. No se otorga a un tutor la propiedad del expediente. Prevalece RMDR-064/065 para la falta de consentimiento adulto; la matriz histórica F1 contiene una afirmación contraria.

**Supabase remoto:** sin conexiones, cambios ni migraciones aplicadas. **Lovable:** sin cambios, push, sincronización ni despliegue.

**Pruebas:** `tests/identity/guardian-panel.mjs` (nueva) carga SQL del repositorio en PGlite con esquema mínimo y claims sintéticos. Desde la raíz: `PGLITE_MODULE=$HOME/lf-validation/node_modules/@electric-sql/pglite/dist/index.js $HOME/.local/opt/node-v22.23.5-linux-x64/bin/node tests/identity/guardian-panel.mjs`. Pasó: víspera y día de mayoría, revocación, vencimiento, fecha ausente, titular distinto del tutor; propietario aal1/aal2, empleado con acceso a academia pero no gestión de personal incluso con permiso staff listado, empleado deshabilitado. Vitest: `src/test/admin-permissions.test.ts` y `src/test/identity-rules.test.ts`: 12/12. Sin cambios al código del panel.

**Límites:** no prueba TOTP real, E2E, emisores de avisos en ejecución, privacidad de copias ya descargadas ni políticas completas. Antes de habilitar: definir entrega verificada del perfil creado sin titular, consentimiento adulto específico y revocable solo para informes; revisar todos los lectores y avisos pendientes (revalidar antes de enviar), y probar con roles/RLS integrados. No usar `can_access_student` para otorgar acceso general a un delegado de informes. Verificar registro de migraciones antes de cualquier entrega.

**Reversión local:** retirar la candidata 0032 y su prueba; no hay datos a revertir. Conservar este registro. G1/G7 no quedan cerradas.
