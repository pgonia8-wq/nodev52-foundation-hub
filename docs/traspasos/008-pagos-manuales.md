# 008 — Pagos manuales SPEI y efectivo (cierre local)

## Backend y datos
Candidata `drizzle/migrations/0034_manual_checkout.sql` sobre 0030–0033. Reutiliza `payment_providers` y `checkout_orders`. `manual_order` toma alumno, materias, programa y proveedor, nunca precio. Bloquea la fila del alumno, valida su acceso, método, país y selección, cotiza según la tarifa vigente y congela líneas, moneda, importe e instrucciones. Reutiliza la orden pendiente equivalente. No concede contratos por solicitar instrucciones. `manual_confirm` exige `admin_require('subscriptions')` (MFA y permiso); referencia de banco/caja, orden bloqueada, control de solapamiento y unicidad de comprobante por método/modo. Confirmación, contratos por 30 días y auditoría comparten transacción. Una repetición con la misma referencia no agrega contratos ni eventos. Los conflictos requieren conciliación humana, no se resuelven aceptando dos veces. SPEI solo México. El modo test requiere `nodev52.manual_sandbox=on` en el PostgreSQL aislado para activar contratos ficticios; no configurar en producción.

## Web y Flutter
`src/lib/payments/{checkout.functions,admin-payments.functions,confirm.server}.ts`, `src/integrations/supabase/types.ts`, `src/components/admin/{ManualOrders,PaymentsManager}.tsx`, `src/routes/_authenticated/{contratar,pago}.tsx`. Las instrucciones manuales no requieren una API key. El webhook y el botón del alumno no confirman pagos manuales. Panel: primeras 100 órdenes pendientes por antigüedad. Verificar movimiento real, importe y moneda antes de confirmar; el software no concilia contra bancos ni verifica la autenticidad de un recibo. No introducir PAN/CVV.

`mobile/lib/screens/{subjects_screen,manual_payment}.dart`: desde Materias se elige método manual y programa, se solicita cotización/orden y se consultan referencia, instrucciones y estado del servidor. No es checkout nativo de tarjetas ni tokenización recurrente.

## Supabase
Solo SQL candidato y tipos en la VM. Sin acceso a Supabase remoto, sin migraciones aplicadas allí. Antes de publicar, revisar el esquema real y permisos y probar con identidades reales de staging; verificar backups. No ejecutar la candidata por esta entrega.

## Lovable / GitHub
Sin push, sincronización ni despliegue. No se actualizaron claves, APK, servicios ni ambientes remotos.

## Pruebas reproducibles
En la raíz con Node 22.23.5: `PGLITE_MODULE=$HOME/lf-validation/node_modules/@electric-sql/pglite/dist/index.js node tests/db/manual-payments.mjs`. PostgreSQL en memoria, datos sintéticos; usa 0034 y las funciones admin reales, con identidad, currículo y fuentes de tarifa de prueba. Verifica dos métodos, precio del servidor, orden repetida, ausencia de contratos antes de confirmar, MFA, permisos, aislamiento del modo prueba, rechazo de solapamiento, recibo repetido, atomicidad y auditoría. No prueba concurrencia real entre conexiones, ni RLS de un despliegue completo. `node_modules/.bin/tsc --noEmit`; `TZ=UTC node_modules/.bin/vitest run --exclude '**/*-live.test.ts'` (25 suites/123 pruebas); `npm run build`. Flutter 3.41.9: `flutter test --no-pub --reporter expanded` y `flutter build bundle --no-pub --debug --target-platform linux-x64` con los paths del traspaso 003. Sin dinero, proveedores externos ni pruebas físicas. Pendientes antes de operar: recorrido E2E de estudiante/administrador en ambiente aislado, usuarios con MFA real y validación física final. No cierra toda G3/G7 ni F8.

## Reversión local
Restaurar archivos previos desde `~/nodev52-backups/pre-008.tgz` en la raíz. Retirar la candidata 0034, ManualOrders.tsx, manual_payment.dart y tests/db/manual-payments.mjs (nuevos); reconstruir clientes. Conservar este traspaso. No revertir datos remotos.
