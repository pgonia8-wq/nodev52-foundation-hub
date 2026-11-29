# 005 — Verificación local de 0031

**Backend (VM):** en `/home/azureuser/nodev52` se añadió `tests/local-first/ack-isolation.mjs`. No se modificaron lógica de producción ni migración. SHA-256 de 0031: `77ba6cbf2e27675de0663fb736ed64427baf30eb19e2b2250ecae4b9d3bff7cb`.

**Pruebas:** desde la raíz, exportar `PGLITE_MODULE=/home/azureuser/lf-validation/node_modules/@electric-sql/pglite/dist/index.js` y ejecutar con Node 22.23.5 `tests/local-first/ack.mjs` y `tests/local-first/ack-isolation.mjs`. Ambas pasaron en PGlite en memoria con tablas mínimas y datos ficticios. Se verificaron reintentos, rechazo de padres incompatibles, secuencias independientes por alumno/materia, denegación de RPC a anon y authenticated, conservación de resultado histórico y ausencia de nuevas notas en estas operaciones. No verifica el esquema completo, permisos efectivos desplegados ni API de extremo a extremo.

**Supabase remoto:** sin conexiones ni cambios en esta entrega. Estado de 0031 remoto desconocido.

**Lovable:** sin cambios, push, despliegue ni sincronización. La carpeta procede del ZIP y carece de `.git`; para entregar más adelante trasladar cambios revisados a un checkout identificable sin incluir secretos o archivos de entorno.

**Reversión:** retirar la prueba añadida; ninguna reversión de datos. Siguiente línea local: consentimiento tutor/adulto y permisos del panel, con identidades sintéticas.
