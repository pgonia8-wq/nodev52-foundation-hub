# 018 — Candidato selectivo. No publicado
Base origin/main 912b493b21037b45018f324335f70fc80da6a920. Worktree separado, sin commit ni push. G9 abierta.

Backend: evaluaciones Local First, comprobantes, revisión y PDF local, tutela, control adulto, permisos y pagos con acreditación firmada; copias, clientes y localización de acceso web. Traspasos 001–013 históricos; 009 sustituye 008. No se aprueba calibración humana. No se incluyen cambios del aula infantil ni medios. En 0032 se separó la redefinición de safety_notice_now; no se elimina el control existente. Los manifiestos Flutter se tomaron de la copia anterior al aula multimedia (pdf/image, no video_player).

Supabase: solo archivos SQL candidatos 0031–0035, no ejecutados en Supabase remoto. 0034 depende de ser seguida por 0035, que retira confirmación humana. No desplegar intermedio.

Lovable: sin despliegue ni push; no sincronizado. No se incorporó el .env de la VM.

Pruebas: TypeScript y compilación web; 127/27 Vitest sin live; cinco PGlite sintéticas; Chromium recuperación/PDF y acceso es/pt-BR; intercambio de respaldos Chromium–Flutter en ambos sentidos; 10 tests Flutter. Flutter bundle debug no compila: referencia a playSpeech no importada en el widget que se conservó idéntico a main. Pendiente para Lovable. Sin pruebas físicas ni cierre G9.

Reversión: el checkout original y main no cambiaron; no utilizar esta carpeta para desplegar mientras esté bloqueada. Inventario de archivos candidatos (incluido este informe):
 M backend/evaluation/scoring.ts
 M bun.lock
 M mobile/lib/screens/assessment_screen.dart
 M mobile/lib/screens/reports_screen.dart
 M mobile/lib/screens/study_screen.dart
 M mobile/lib/screens/subjects_screen.dart
 M mobile/lib/src/vault.dart
 M mobile/pubspec.lock
 M mobile/pubspec.yaml
 M mobile/test/core_test.dart
 M package.json
 M src/components/admin/AdminWorkspace.tsx
 M src/components/admin/PaymentsManager.tsx
 M src/integrations/supabase/types.ts
 M src/lib/clients/backup.test.ts
 M src/lib/clients/backup.ts
 M src/lib/clients/vault.ts
 M src/lib/evaluation/engine.server.ts
 M src/lib/evaluation/evaluation.functions.ts
 M src/lib/payments/admin-payments.functions.ts
 M src/lib/payments/checkout.functions.ts
 M src/lib/payments/confirm.server.ts
 M src/routes/__root.tsx
 M src/routes/_authenticated/contratar.tsx
 M src/routes/_authenticated/cuenta.tsx
 M src/routes/_authenticated/estudio.tsx
 M src/routes/_authenticated/evaluar.tsx
 M src/routes/_authenticated/informes.tsx
 M src/routes/_authenticated/onboarding.tsx
 M src/routes/_authenticated/pago.tsx
 M src/routes/api/public/mobile.ts
 M src/routes/api/public/payments-webhook.ts
 M src/routes/auth.tsx
 M src/routes/reset-password.tsx
?? backend/evaluation/review.ts
?? docs/phase5/ADR_LOCAL_FIRST_EVALUACION.md
?? docs/traspasos/001-aislamiento-evaluaciones.md
?? docs/traspasos/002-respaldo-evaluaciones-web.md
?? docs/traspasos/003-cierre-bloque-1.md
?? docs/traspasos/004-verificacion-remota-0031.md
?? docs/traspasos/005-verificacion-local-0031.md
?? docs/traspasos/006-tutores-y-panel.md
?? docs/traspasos/007-cierre-local-tutores-y-permisos.md
?? docs/traspasos/008-pagos-manuales.md
?? docs/traspasos/009-confirmacion-automatica.md
?? docs/traspasos/010-evaluacion-e-informes.md
?? docs/traspasos/011-fase9-integracion-local.md
?? docs/traspasos/012-g9.md
?? docs/traspasos/013-localizacion-acceso-web.md
?? docs/traspasos/018-candidato-selectivo.md
?? drizzle/migrations/0031_local_first_assessment.sql
?? drizzle/migrations/0032_guardian_majority.sql
?? drizzle/migrations/0033_adult_control.sql
?? drizzle/migrations/0034_manual_checkout.sql
?? drizzle/migrations/0035_automatic_settlement.sql
?? mobile/lib/screens/manual_payment.dart
?? mobile/lib/src/assessment_backup.dart
?? mobile/lib/src/local_assessment.dart
?? mobile/lib/src/report_pdf.dart
?? mobile/test/assessment_store_test.dart
?? mobile/test/report_pdf_test.dart
?? src/components/admin/ManualOrders.tsx
?? src/components/identity/AdultControl.tsx
?? src/lib/access-copy.ts
?? src/lib/access-language.ts
?? src/lib/clients/assessment-backup.ts
?? src/lib/evaluation/local-client.ts
?? src/lib/evaluation/local-protocol.server.ts
?? src/lib/evaluation/report-pdf.ts
?? src/lib/payments/settlement.server.ts
?? src/test/grading-report.test.ts
?? src/test/local-assessment-delivery.test.ts
?? src/test/local-assessment.test.ts
?? src/test/settlement.test.ts
?? tests/block1/browser.cjs
?? tests/db/automatic-settlement.mjs
?? tests/db/manual-payments.mjs
?? tests/identity/adult-control.mjs
?? tests/identity/guardian-panel.mjs
?? tests/local-first/ack-isolation.mjs
?? tests/local-first/ack.mjs
?? tests/phase9/access-language.cjs
?? tests/phase9/report-recovery.cjs
