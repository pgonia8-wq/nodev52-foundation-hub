# 009 — Confirmación automática de SPEI y efectivo
Sustituye la confirmación humana de 008. Cambios locales; no se recibió dinero.

## Backend
`src/routes/api/public/payments-webhook.ts` recibe POST `?channel=settlement` desde un adaptador bancario/PSP confiable. `src/lib/payments/settlement.server.ts` valida JSON y firma HMAC-SHA256 sobre timestamp Unix decimal, punto y bytes del cuerpo. Cabeceras `x-settlement-time`, `x-settlement-signature` (hex minúsculo); ventana ±300 s, máximo 4096 bytes. Cuerpo: provider y order (UUID), kind (spei/cash), mode (test/live), status (settled/pending/failed), amount (entero en unidad mínima), currency (ISO), receipt (ID estable de transacción). Configurar secreto aleatorio de 32 bytes hex por proveedor, modo y método: `SETTLEMENT_KEY_<UUID con _>_<modo>_<método>`; `SETTLEMENT_MODE` por entorno, predeterminado live. Un reintento lleva timestamp y firma nuevos, misma transacción. No configurar este secreto en clientes. El adaptador externo debe autenticar el origen bancario y notificar solo dinero acreditado, no comprobantes de usuarios. Reintentar errores de entrega y alertar conflictos persistentes. No hay adaptador bancario específico ni conciliación por sondeo en esta entrega.

## Supabase
Solo candidata local `0035_automatic_settlement.sql` tras 0034 y tipos TS. Elimina `manual_confirm`, limita la liquidación a service_role y coteja orden/proveedor/método/modo/moneda/importe. Contratos, estado y auditoría en una transacción. Repetir el mismo abono no duplica contratos. `settlement_channels` parte vacía; provisionar la fila (proveedor, modo, método) solo tras probar con el operador. Sin fila no se ofrecen ni se crean órdenes nuevas de ese método. Supabase remoto intacto.

## Lovable y clientes
Panel de órdenes solo lectura; textos actualizados en PaymentsManager, confirm.server, página de pago y Flutter. Ni push, ni despliegue, ni APK. No cambia el circuito de tarjeta. Efectivo sin red/caja integrada no admite confirmación automática.

## Pruebas y reversión
TypeScript; Vitest `src/test/settlement.test.ts`: firma inválida, caducidad, pendiente/fallido y acreditado. `tests/db/automatic-settlement.mjs` con PGlite y datos ficticios: bloqueo sin canal, importe/moneda/modo, permiso cliente y repetición para ambos métodos. Falta prueba de extremo a extremo con proveedor sandbox. Reversión de fuentes locales: copia `~/nodev52-backups/pre-009.tgz`; retirar los archivos nuevos de esta entrega. No rehabilitar confirmación humana en producción. No se migraron datos reales.
