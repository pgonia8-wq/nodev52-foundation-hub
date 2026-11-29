# 011 — Fase 9: evaluación, recuperación e informe

Estado: integración parcial aprobada en la VM; G9 abierta. Base: F9 v1.0 (E2E y recuperación), RMDR-031/053–055, Documento Maestro §§10–14 y 21–23, Handoff §§7–9 y 13. Sin cambio de alcance.

## Qué se ejecutó
- Node 22.23.5, Vitest local excluyendo suites live: 27 suites, 127 pruebas aprobadas.
- Cinco scripts SQL con bases PGlite desechables: ACK, aislamiento por alumno/materia, transición a adulto y revocación, tutela/panel y acreditación automática. Son pruebas independientes, no un único recorrido de registro a renovación.
- Nuevo caso Chromium con cliente real, IndexedDB, Web Crypto, cálculo de nota y PDF. Sesión y RPC simulados. Se interrumpe la respuesta del ACK, se exporta el respaldo, se cierra el contexto y se abre otro vacío. Este no puede leer el informe antes de restaurar ni importar la copia como otro estudiante. Al restaurar en el expediente correcto hay 1 registro; se reenvía el mismo comprobante (2 intentos, 1 corrección) y el PDF contiene 10/10. Datos sintéticos; no se ejercitó interfaz visual, proveedor ni Drive.

## Reproducir desde la raíz de la VM
```bash
export PATH="$HOME/.local/opt/node-v22.23.5-linux-x64/bin:$PATH" TZ=UTC
node node_modules/vitest/vitest.mjs run --exclude '**/*-live.test.ts'
export PGLITE_MODULE="$HOME/lf-validation/node_modules/@electric-sql/pglite/dist/index.js"
for f in tests/local-first/{ack,ack-isolation}.mjs tests/identity/{adult-control,guardian-panel}.mjs tests/db/automatic-settlement.mjs; do node "$f" || exit 1; done
export NODE_PATH="$HOME/block1-tools/node_modules" LD_LIBRARY_PATH="$HOME/block1-tools/libs/usr/lib/x86_64-linux-gnu"
node tests/phase9/report-recovery.cjs
```
## Mapa, impacto y reversión
Nuevos: `tests/phase9/report-recovery.cjs`, `docs/phase9/evidence/011-baseline.log`, `docs/phase9/evidence/011-browser.log` y este Markdown. Backend: sin cambios de servicio, contratos ni migraciones. Supabase: sin conexión ni cambios remotos. Lovable: sin cambios ni despliegue. Sin push. Para revertir esta entrega basta retirar esos cuatro archivos; no hay datos que revertir.

## Puerta G9
Siguiente evidencia: recorrido de interfaz registro → suscripción → aula con profesor IA → evaluación → informe → sincronización → renovación, con servicios locales aislados y límites de simulación identificados. Pendientes independientes: Drive real, proveedores/pagos de prueba, MFA real, validación curricular y lingüística de Argentina, Chile, Brasil (pt-BR), Colombia, El Salvador y México, pruebas físicas y accesibilidad, carga/costo/disponibilidad, observabilidad y alertas técnicas, auditoría final, ensayo de rollback y estado de aceptación de dependencias. Sin staging ni piloto en esta entrega; consentimiento y políticas publicados y autorización formal siguen siendo requisitos de salida. No habilitar producción. No incluye vigilancia de incidentes personales ni docentes humanos.
