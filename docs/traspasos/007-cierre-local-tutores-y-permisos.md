# 007 — Cierre local: tutores, mayoría y permisos de panel

**Alcance:** construcción en `/home/azureuser/nodev52`. Complementa 006; no cierra G1/G7 completas ni acredita el despliegue. No se usaron usuarios reales.

## Backend
- Candidata `drizzle/migrations/0033_adult_control.sql`, posterior a 0032. Un único perfil por titular; antes de aplicar, comprobar duplicados. Sin asignaciones por fecha de nacimiento o correo: el propietario con MFA registra una oferta de 24 horas vinculada a cuenta, expediente y referencia de verificación independiente. El estudiante acepta desde su cuenta adulta; no se transfieren claves. No autorizar sin verificación humana; la referencia no verifica por sí sola la identidad.
- Autorización adulta expresa y revocable de 30 días para **resúmenes diarios**; proyección limitada a estudiante, fecha, número de sesiones y materias. No amplía `can_access_student`, no comparte notas Local First, chats, alertas ni claves. No recupera copias descargadas. Ventanas operativas del cambio local, no plazos legales.
- RLS de resúmenes y avisos verifica relación y alcance actual. `notice_delivery_allowed` solo para servicio: un futuro emisor debe revalidar antes de entregar; no se habilitó correo. Escritura genérica de auditoría no invocable directamente por clientes. El motor `src/lib/evaluation/engine.server.ts` consulta `is_active_guardian` también para ayuda del tutor.
- Web: `src/components/identity/AdultControl.tsx`, `src/components/admin/AdminWorkspace.tsx`, `src/routes/_authenticated/{onboarding,cuenta}.tsx`, `src/integrations/supabase/types.ts`. Oferta en panel → Cuentas y tutores; aceptación en onboarding adulto antes de crear perfil; permisos y consulta compartida en Mi cuenta. Sin cambios Flutter.

## Supabase y Lovable
Supabase: SQL candidato **solo local**, sin consultas ni escrituras remotas. Lovable: sin cambios, publicación, sincronización ni push a GitHub.

## Pruebas y límites
Desde la raíz, con Node 22.23.5 en PATH y `PGLITE_MODULE=$HOME/lf-validation/node_modules/@electric-sql/pglite/dist/index.js` exportado: `node tests/identity/guardian-panel.mjs` y `node tests/identity/adult-control.mjs`. PostgreSQL en memoria, esquema mínimo, roles/claims sintéticos: edad, vigencia, revocación, MFA/empleado, cuenta designada, oferta caducada, repetición, alcance, RLS, avisos y revocación de informes. TypeScript y build web aprobados. Suite Vitest no live: 25 suites, 123 pruebas. No es TOTP real, E2E del panel, prueba en dispositivo, ni certificación jurídica. No hay uso de servicios reales. Validar procedimiento de identidad, plazos y entrega controlada antes de operar con personas.

## Reversión local
Restaurar los cinco archivos existentes desde `~/nodev52-backups/pre-007-files.tgz` en la raíz y retirar la candidata 0033, AdultControl.tsx y tests/identity/adult-control.mjs. Reconstruir la web. Conservar este registro. No aplicar rollback SQL remoto. Siguiente bloque: confirmación de pagos manuales sin dinero real.
